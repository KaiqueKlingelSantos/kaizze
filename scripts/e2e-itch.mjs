/* global document, window */
/**
 * Teste do lançador do itch.io (pasta itch/, gerado por scripts/build-itch.mjs).
 *
 * O itch.io mostra jogos de navegador dentro de um iframe de outro domínio.
 * O site oficial proíbe ser aberto dentro de outra página (frame-ancestors
 * 'none'), então o pacote do itch é só um lançador que abre o jogo numa aba
 * nova. Este teste simula o itch: serve o pacote num endereço e o coloca num
 * iframe com sandbox dentro de uma página de outro endereço. Confere:
 *  - o zip tem index.html na raiz, poucos arquivos e é pequeno;
 *  - "Criar sala" abre https://kaizze.vercel.app/jogar numa aba nova;
 *  - o código digitado com espaço/minúscula vira /sala/ABC234;
 *  - código inválido mostra erro e não abre nada;
 *  - se o sandbox bloquear abas novas, aparece o endereço para abrir à mão;
 *  - cabe em 360×640 e 640×360 sem rolagem lateral e com o botão à vista;
 *  - não pede nada a outro servidor (o site oficial é simulado: nenhum
 *    acesso à produção) e não tem erro no console nem violação grave do axe.
 *
 *   node scripts/e2e-itch.mjs
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');

const ROOT = new URL('..', import.meta.url).pathname;
const PKG = join(ROOT, 'dist-itch', 'kaizze-itch');
const ZIP = join(ROOT, 'dist-itch', 'kaizze-itch.zip');
const SITE = 'https://kaizze.vercel.app';
const step = (msg) => console.log(`  ✓ ${msg}`);
const problems = [];
const check = (ok, msg) => (ok ? step(msg) : problems.push(msg));

execFileSync(process.execPath, [join(ROOT, 'scripts', 'build-itch.mjs')], { stdio: 'inherit' });

// 1. O pacote
const listing = execFileSync('unzip', ['-Z1', ZIP], { encoding: 'utf8' }).trim().split('\n');
check(listing.includes('index.html'), `zip com index.html na raiz (${listing.join(', ')})`);
check(listing.length <= 5, `zip com poucos arquivos (${listing.length})`);
const zipKb = Math.round(statSync(ZIP).size / 1024);
check(zipKb < 300, `zip pequeno (${zipKb} KB)`);

// 2. Dois servidores locais: o "itch" (página externa) e o "cdn" (o pacote)
const TYPES = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const cdn = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(PKG, path === '/' ? 'index.html' : path.slice(1));
  try {
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404).end();
  }
});
const outer = createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const sandbox = u.searchParams.get('sandbox');
  const w = u.searchParams.get('w') ?? '360';
  const h = u.searchParams.get('h') ?? '640';
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(`<!doctype html><body style="margin:0;background:#222">
    <iframe id="game" src="http://127.0.0.1:${cdn.address().port}/index.html"
      width="${w}" height="${h}" style="border:0;display:block" sandbox="${sandbox}"></iframe></body>`);
});
await new Promise((r) => cdn.listen(0, '127.0.0.1', r));
await new Promise((r) => outer.listen(0, 'localhost', r));
const OUTER = `http://localhost:${outer.address().port}`;
const CDN = `http://127.0.0.1:${cdn.address().port}`;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 800, height: 700 } });
const foreign = [];
const consoleErrors = [];
context.on('request', (r) => {
  const u = r.url();
  if (!u.startsWith(OUTER) && !u.startsWith(CDN) && !u.startsWith(SITE) && !u.startsWith('about:')) foreign.push(u);
});
// O site oficial é simulado: o teste nunca acessa a produção.
await context.route(`${SITE}/**`, (route) =>
  route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>KAIZZE (simulado)</title>' }),
);

const ITCH_SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-forms';

// Aviso do próprio Chromium quando o sandbox bloqueia a aba: esperado só no cenário 8.
const POPUP_BLOCKED = /allow-popups' permission is not set/;

async function open(sandbox, w, h) {
  const page = await context.newPage();
  const expectBlocked = !sandbox.includes('allow-popups');
  page.on('console', (m) => {
    if (m.type() !== 'error' || (expectBlocked && POPUP_BLOCKED.test(m.text()))) return;
    consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(`${OUTER}/?sandbox=${encodeURIComponent(sandbox)}&w=${w}&h=${h}`);
  const frame = page.frameLocator('#game');
  await frame.getByRole('button', { name: 'Criar sala' }).waitFor();
  return { page, frame };
}

try {
  // 3. Criar sala abre o site oficial em aba nova
  {
    const { page, frame } = await open(ITCH_SANDBOX, 360, 640);
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      frame.getByRole('button', { name: 'Criar sala' }).click(),
    ]);
    await popup.waitForLoadState();
    check(popup.url() === `${SITE}/jogar`, `Criar sala abre ${popup.url()}`);
    await popup.close();

    // 4. Código com espaço e minúscula
    await frame.getByLabel('Código da sala').fill(' ab c234 ');
    const [popup2] = await Promise.all([
      context.waitForEvent('page'),
      frame.getByRole('button', { name: 'Entrar' }).click(),
    ]);
    await popup2.waitForLoadState();
    check(popup2.url() === `${SITE}/sala/ABC234`, `código normalizado abre ${popup2.url()}`);
    await popup2.close();

    // 5. Código inválido: erro e nenhuma aba
    let opened = false;
    const onPage = () => (opened = true);
    context.on('page', onPage);
    await frame.getByLabel('Código da sala').fill('ABC');
    await frame.getByRole('button', { name: 'Entrar' }).click();
    const err = frame.locator('#code-error');
    await err.waitFor({ state: 'visible' });
    check((await err.textContent()).includes('6'), `erro do código: "${(await err.textContent()).trim()}"`);
    check((await frame.getByLabel('Código da sala').getAttribute('aria-invalid')) === 'true', 'campo marcado como inválido');
    await page.waitForTimeout(300);
    context.off('page', onPage);
    check(!opened, 'código inválido não abre aba');

    // 6. Cabe no celular em pé
    const fit = await page.frames()[1].evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Criar sala');
      const r = b.getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bottom: r.bottom, vh: window.innerHeight };
    });
    check(fit.sw <= fit.cw, `360×640 sem rolagem lateral (${fit.sw} ≤ ${fit.cw})`);
    check(fit.bottom <= fit.vh, `360×640 com Criar sala à vista (${Math.round(fit.bottom)} ≤ ${fit.vh})`);
    await page.close();
  }

  // 7. Deitado (tamanho comum de jogo embutido)
  {
    const { page } = await open(ITCH_SANDBOX, 640, 360);
    const fit = await page.frames()[1].evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Criar sala');
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bottom: b.getBoundingClientRect().bottom, vh: window.innerHeight };
    });
    check(fit.sw <= fit.cw, `640×360 sem rolagem lateral (${fit.sw} ≤ ${fit.cw})`);
    check(fit.bottom <= fit.vh, `640×360 com Criar sala à vista (${Math.round(fit.bottom)} ≤ ${fit.vh})`);
    await page.close();
  }

  // 8. Sandbox que bloqueia abas novas: mostra o endereço
  {
    const { page, frame } = await open('allow-scripts allow-same-origin allow-forms', 360, 640);
    await frame.getByRole('button', { name: 'Criar sala' }).click();
    const fb = frame.locator('#fallback');
    await fb.waitFor({ state: 'visible' });
    const link = fb.getByRole('link');
    check((await link.getAttribute('href')) === `${SITE}/jogar`, `aba bloqueada: mostra o link ${await link.getAttribute('href')}`);
    check((await fb.textContent()).includes('kaizze.vercel.app/jogar'), 'aba bloqueada: endereço legível na tela');
    await page.close();
  }

  // 9. Acessibilidade (página do pacote aberta direto)
  {
    const page = await context.newPage();
    page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(`${CDN}/index.html`);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    check(bad.length === 0, `axe sem violações graves${bad.length ? ': ' + bad.map((v) => v.id).join(', ') : ''}`);
    await page.close();
  }

  check(foreign.length === 0, `nenhum pedido a outros servidores${foreign.length ? ': ' + foreign.join(', ') : ''}`);
  check(consoleErrors.length === 0, `console sem erros${consoleErrors.length ? ': ' + consoleErrors.join(' | ') : ''}`);
} finally {
  await browser.close();
  cdn.close();
  outer.close();
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} problema(s):\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}
console.log('\nLançador do itch.io: tudo certo.');

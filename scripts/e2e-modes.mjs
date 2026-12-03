/**
 * Teste ponta a ponta dos outros modos + acessibilidade (axe):
 *  1. Modo texto com locais da sala: pergunta escrita entra no histórico e o
 *     espião acerta o local (espiões vencem).
 *  2. Campeão secreto: o espião arrisca um campeão errado (investigadores vencem).
 * Cada tela principal passa pelo axe; violações graves ou críticas reprovam.
 *
 *   APP_URL=http://localhost:5173 node scripts/e2e-modes.mjs
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');

const APP = process.env.APP_URL ?? 'http://localhost:5173';
const OUT = new URL('./.screens/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const step = (msg) => console.log(`  ✓ ${msg}`);
const problems = [];

async function axe(page, label) {
  await page.waitForTimeout(900);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  for (const v of bad) problems.push(`${label}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target.join(' ')}`);
  step(`acessibilidade: ${label} (${bad.length} problemas graves)`);
}

const browser = await chromium.launch();
async function player() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem('kaizze.tutorial.v1', '1'));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`erro de página: ${e.message}`));
  return page;
}

/** Cria a sala com três jogadores e devolve [anfitrião, ...convidados]. */
async function room(names, configure) {
  const ps = [];
  for (const _ of names) ps.push(await player());
  const [host] = ps;
  await host.goto(`${APP}/jogar`);
  await host.getByLabel('Apelido').fill(names[0]);
  await host.getByRole('button', { name: /Criar sala/ }).last().click();
  await host.waitForURL(/\/sala\/[A-Z2-9]{6}$/);
  const code = host.url().split('/').pop();
  await configure(host);
  for (let i = 1; i < names.length; i++) {
    await ps[i].goto(`${APP}/sala/${code}`);
    await ps[i].getByLabel('Apelido').fill(names[i]);
    await ps[i].getByRole('button', { name: 'Entrar na sala' }).click();
    await ps[i].getByText('Código da sala').waitFor();
  }
  return ps;
}

/** Revela os papéis; devolve o espião e o segredo visto por um investigador. */
async function reveal(ps) {
  let spy = null;
  let secret = null;
  for (const p of ps) {
    await p.getByRole('button', { name: 'Revelar meu papel' }).first().click();
    await p.waitForTimeout(700);
    if (await p.getByText('Você é o infiltrado').count()) spy = p;
    else secret ??= (await p.getByTestId('location-name').first().innerText()).trim();
  }
  for (const p of ps) await p.getByRole('button', { name: 'Estou pronto' }).click();
  // Cada navegador termina a transição de fase no seu ritmo: espera todos.
  for (const p of ps) await p.getByRole('timer').first().waitFor();
  if (!spy || !secret) throw new Error('papéis não distribuídos');
  return { spy, secret };
}

async function spyGuess(spy, name) {
  await spy.getByRole('button', { name: `Arriscar ${name}` }).click();
  await spy.getByRole('button', { name: 'Confirmar palpite' }).click();
}

try {
  // ── 0. Página inicial: espião da carta e pergunta da vez ──
  const home = await player();
  await home.goto(APP);
  await axe(home, 'página inicial (investigador)');
  await home.getByRole('button', { name: 'Espião', exact: true }).click();
  if ((await home.locator('[data-out="true"]').count()) !== 1) problems.push('espião não saiu de trás da carta');
  await axe(home, 'página inicial (espião)');
  const strip = home.getByRole('region', { name: 'Pergunta da vez' });
  const before = await strip.innerText();
  await strip.getByRole('button', { name: 'Próxima pergunta' }).click();
  await home.waitForTimeout(500);
  if ((await strip.innerText()) === before) problems.push('pergunta da vez não avançou');
  else step('pergunta da vez avança no botão');
  await home.context().close();

  // ── 1. Modo texto + locais da sala ──
  const custom = ['Casa da vó', 'Bar do Seu Jorge', 'Quadra do condomínio', 'Firma do Kaique', 'Sítio do tio'];
  const ps1 = await room(['Ana', 'Bruno', 'Carla'], async (host) => {
    await host.getByRole('switch', { name: 'Modo texto' }).click();
    for (const n of custom) {
      await host.getByLabel('Novo local da sala').fill(n);
      await host.getByRole('button', { name: 'Adicionar' }).click();
      await host.getByRole('button', { name: `Remover ${n}` }).waitFor();
    }
  });
  await ps1[0].getByText('3/8 agentes').waitFor();
  await axe(ps1[0], 'sala de espera');
  step('sala com modo texto e 5 locais da sala');
  await ps1[0].getByRole('button', { name: 'Iniciar partida' }).click();
  const r1 = await reveal(ps1);
  await axe(ps1[0], 'investigação (modo texto)');

  const question = 'Você costuma vir aqui no fim de semana?';
  let asker = null;
  for (let t = 0; !asker && t < 30; t++) {
    for (const p of ps1) if (await p.getByText('Sua vez de perguntar!').count()) asker = p;
    if (!asker) await ps1[0].waitForTimeout(200);
  }
  const target = ps1.find((p) => p !== asker);
  const targetName = ['Ana', 'Bruno', 'Carla'][ps1.indexOf(target)];
  await asker.getByRole('button', { name: `Perguntar para ${targetName}` }).click();
  await asker.getByPlaceholder('Ex.: Que cheiro você sente aqui?').fill(question);
  await asker.getByRole('button', { name: 'Perguntar', exact: true }).click();
  await target.getByPlaceholder('Responda sem entregar o local…').fill('Quase sempre, é bem tranquilo.');
  await target.getByRole('button', { name: 'Responder', exact: true }).click();
  await ps1[0].getByText(`“${question}”`).first().waitFor();
  step('pergunta escrita respondida e registrada no histórico');

  await spyGuess(r1.spy, r1.secret);
  for (const p of ps1) await p.getByText('Caso encerrado').waitFor();
  if (!(await ps1[0].getByText(/espião venceu|espiões venceram/i).count())) throw new Error('o espião acertou mas não venceu');
  await ps1[0].waitForTimeout(2500);
  await axe(ps1[0], 'resultado');
  step(`espião acertou "${r1.secret}" e venceu`);

  // ── 2. Campeão secreto ──
  const ps2 = await room(['Dani', 'Edu', 'Fê'], async (host) => {
    await host.getByRole('tab', { name: 'Campeão secreto' }).click();
  });
  await ps2[0].getByRole('button', { name: 'Iniciar partida' }).click();
  const r2 = await reveal(ps2);
  await r2.spy.locator('text=Campeões possíveis >> visible=true').first().waitFor({ timeout: 10000 });
  await axe(r2.spy, 'investigação (espião, campeões)');
  const options = await r2.spy.getByRole('button', { name: /^Arriscar / }).all();
  let wrong = null;
  for (const o of options) {
    const label = (await o.getAttribute('aria-label')).replace('Arriscar ', '');
    if (label !== r2.secret) { wrong = label; break; }
  }
  await spyGuess(r2.spy, wrong);
  for (const p of ps2) await p.getByText('Caso encerrado').waitFor();
  await ps2[0].getByText('O campeão secreto era').waitFor();
  if (!(await ps2[0].getByText(/Investigadores/).count())) throw new Error('espião errou mas investigadores não venceram');
  await ps2[0].screenshot({ path: `${OUT}e2e-modos-campeao-resultado.png` });
  step(`Campeão secreto: espião arriscou "${wrong}", era "${r2.secret}"`);

  if (problems.length) throw new Error(`problemas encontrados:\n${problems.join('\n')}`);
  console.log('\nE2E OK — modo texto, locais da sala, Campeão secreto e acessibilidade');
} catch (err) {
  console.error('\nE2E FALHOU:', err.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}

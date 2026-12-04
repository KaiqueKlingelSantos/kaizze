/* global document, window, location */
/**
 * Teste ponta a ponta dos dois jeitos de jogar com League of Legends:
 *  1. Modo clássico só com os locais de LoL (categoria "League of Legends (fã)"):
 *     o segredo é um dos 12 locais de LoL, a função do investigador é do local,
 *     o espião não vê o local na carta e acerta o palpite (espião vence).
 *  2. Campeão secreto: votação acusa o espião, a última chance pergunta
 *     "quem vocês são?" e o espião acerta o campeão (vira o jogo).
 * Em cada modo: aviso de conteúdo de fã, só imagens do próprio site (sem arte
 * da Riot), sem rolagem lateral no celular (375px) e axe sem violações graves.
 *
 *   APP_URL=http://localhost:5173 node scripts/e2e-lol.mjs
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');

const APP = process.env.APP_URL ?? 'http://localhost:5173';
const OUT = new URL('./.screens/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const step = (msg) => console.log(`  ✓ ${msg}`);
const problems = [];

/** Os 12 locais de LoL e suas funções (mesma lista de shared/src/locations/catalog.ts). */
const LOL = {
  "Summoner's Rift": 'Topo|Caçador|Meio|Atirador|Suporte|Arauto do Rift',
  'Abismo Uivante': 'Poro|Jogador do ARAM|Atirador|Mago|Tanque|Suporte',
  Piltover: 'Jayce|Vi|Caitlyn|Heimerdinger|Camille|Ezreal|Orianna|Seraphine',
  Zaun: 'Jinx|Ekko|Singed|Viktor|Warwick|Twitch|Zac|Dr. Mundo',
  Demacia: 'Garen|Lux|Jarvan IV|Galio|Fiora|Quinn|Shyvana|Xin Zhao',
  Noxus: 'Darius|Draven|Katarina|Swain|LeBlanc|Talon|Sion|Samira',
  Ionia: 'Ahri|Yasuo|Irelia|Shen|Zed|Karma|Master Yi|Lee Sin',
  'Águas de Sentina': 'Miss Fortune|Gangplank|Twisted Fate|Graves|Pyke|Nautilus|Illaoi|Nilah',
  Freljord: 'Ashe|Sejuani|Lissandra|Braum|Tryndamere|Olaf|Anivia|Volibear',
  'Ilha das Sombras': 'Thresh|Hecarim|Kalista|Viego|Yorick|Karthus|Gwen|Maokai',
  Shurima: "Azir|Nasus|Renekton|Sivir|Xerath|Amumu|Rammus|K'Sante",
  Bandópolis: 'Teemo|Tristana|Lulu|Veigar|Corki|Rumble|Ziggs|Kennen',
};
/** Elenco completo do modo Campeão secreto, lido do catálogo (fonte única). */
const catalogSrc = readFileSync(new URL('../shared/src/locations/catalog.ts', import.meta.url), 'utf8');
const roster = catalogSrc.slice(catalogSrc.indexOf('const CHAMPION_ROSTER'), catalogSrc.indexOf('export const CHAMPIONS'));
const CHAMPIONS = [...roster.matchAll(/champions:\s*(['"])(.+?)\1/gs)].flatMap((m) => m[2].split('|'));
if (CHAMPIONS.length < 170) throw new Error(`elenco de campeões não lido do catálogo (${CHAMPIONS.length})`);
const DISCLAIMER = 'não afiliado nem endossado pela Riot Games';

async function axe(page, label) {
  await page.waitForTimeout(900);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  for (const v of bad) problems.push(`${label}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target.join(' ')}`);
  step(`acessibilidade: ${label} (${bad.length} problemas graves)`);
}

/** Sem arte de terceiros: toda <img> vem do próprio site ou de data:. */
async function onlyOwnImages(page, label) {
  const foreign = await page.evaluate(() =>
    [...document.images].map((i) => i.currentSrc || i.src).filter((s) => s && !s.startsWith(location.origin) && !s.startsWith('data:')),
  );
  if (foreign.length) problems.push(`${label}: imagem de fora do site: ${foreign.join(', ')}`);
}

/** Abre a mesma sala num celular (375px) e confere que nada cria rolagem lateral. */
async function noSideScroll(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 1) problems.push(`${label}: rolagem lateral de ${overflow}px`);
}

const browser = await chromium.launch();
async function player(mobile = false) {
  const ctx = await browser.newContext(mobile ? { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem('kaizze.tutorial.v1', '1'));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`erro de página: ${e.message}`));
  return page;
}

/** Cria a sala; o último jogador entra pelo celular. Devolve [{page, name}]. */
async function room(names, configure) {
  const ps = [];
  for (let i = 0; i < names.length; i++) ps.push({ name: names[i], page: await player(i === names.length - 1) });
  const host = ps[0].page;
  await host.goto(`${APP}/jogar`);
  await host.getByLabel('Apelido').fill(names[0]);
  await host.getByRole('button', { name: /Criar sala/ }).last().click();
  await host.waitForURL(/\/sala\/[A-Z2-9]{6}$/);
  const code = host.url().split('/').pop();
  await configure(host);
  for (let i = 1; i < ps.length; i++) {
    const p = ps[i].page;
    await p.goto(`${APP}/sala/${code}`);
    await p.getByLabel('Apelido').fill(names[i]);
    await p.getByRole('button', { name: 'Entrar na sala' }).click();
    await p.getByText('Código da sala').waitFor();
  }
  await host.getByText(`${names.length}/8 agentes`).waitFor();
  return ps;
}

/** Revela os papéis e marca quem é o espião; devolve { spy, investigators, secret, cards }. */
async function reveal(ps) {
  for (const p of ps) {
    await p.page.getByRole('button', { name: 'Revelar meu papel' }).first().click();
    await p.page.waitForTimeout(700);
    p.isSpy = (await p.page.getByText('Você é o infiltrado').count()) > 0;
    if (!p.isSpy) {
      p.secret = (await p.page.getByTestId('location-name').first().innerText()).trim();
      p.card = await p.page.locator('.doc').first().innerText();
    }
  }
  const spy = ps.find((p) => p.isSpy);
  const investigators = ps.filter((p) => !p.isSpy);
  if (!spy || investigators.length !== ps.length - 1) throw new Error('distribuição de papéis inesperada');
  const secret = investigators[0].secret;
  if (investigators.some((p) => p.secret !== secret)) throw new Error('investigadores viram segredos diferentes');
  // Sigilo: a carta do espião não tem o segredo, nem em texto nem em atributo.
  if (await spy.page.getByTestId('location-name').count()) throw new Error('o espião recebeu a carta com o segredo');
  if ((await spy.page.content()).includes(secret)) throw new Error(`"${secret}" apareceu na tela do espião na revelação`);
  return { spy, investigators, secret };
}

/** No celular a lista fica numa aba: abre "Locais (N)" ou "Campeões (N)" se existir. */
async function openList(page) {
  const tab = page.locator('[role="tab"] >> visible=true').filter({ hasText: /^(Locais|Campeões)/ });
  if (await tab.count()) await tab.first().click();
}

async function ready(ps) {
  for (const p of ps) await p.page.getByRole('button', { name: 'Estou pronto' }).click();
  for (const p of ps) await p.page.getByRole('timer').first().waitFor();
}

/** Um turno de pergunta e resposta (modo falado). */
async function oneTurn(ps) {
  let asker = null;
  for (let t = 0; !asker && t < 30; t++) {
    for (const p of ps) if (await p.page.getByText('Sua vez de perguntar!').count()) asker = p;
    if (!asker) await ps[0].page.waitForTimeout(200);
  }
  if (!asker) throw new Error('ninguém está com a vez');
  const target = ps.find((p) => p !== asker);
  await asker.page.getByRole('button', { name: `Perguntar para ${target.name}` }).click();
  await target.page.getByRole('button', { name: /Respondi/ }).click();
  await target.page.getByText('Sua vez de perguntar!').waitFor();
  return `${asker.name} → ${target.name}`;
}

try {
  // ── 1. Modo clássico só com os locais de LoL ──
  console.log('Modo clássico com locais de League of Legends');
  const ps1 = await room(['Ana', 'Bruno', 'Carla', 'Davi'], async (host) => {
    const panel = host
      .locator('div')
      .filter({ has: host.getByText('Categorias', { exact: true }) })
      .filter({ has: host.getByRole('button', { name: /League of Legends/ }) })
      .last();
    await panel.getByRole('button', { name: /League of Legends/ }).click();
    await host.getByText(DISCLAIMER).waitFor();
    // Desliga as outras categorias: sobra só LoL.
    for (;;) {
      const others = panel.locator('button[aria-pressed="true"]').filter({ hasNotText: 'League of Legends' });
      if (!(await others.count())) break;
      await others.first().click();
      await host.waitForTimeout(150);
    }
    await panel.getByText('12 locais').waitFor();
  });
  step('sala com só a categoria League of Legends (12 locais) e aviso de fã visível');
  await axe(ps1[0].page, 'sala de espera (LoL)');

  await ps1[0].page.getByRole('button', { name: 'Iniciar partida' }).click();
  const r1 = await reveal(ps1);
  if (!LOL[r1.secret]) throw new Error(`segredo "${r1.secret}" não é um local de LoL`);
  for (const inv of r1.investigators) {
    const roles = LOL[r1.secret].split('|');
    if (!roles.some((role) => inv.card.includes(role))) problems.push(`${inv.name}: função na carta não é de ${r1.secret}`);
  }
  step(`local sorteado "${r1.secret}"; funções dos investigadores são do local; espião sem o local na carta`);
  await ps1[0].page.screenshot({ path: `${OUT}e2e-lol-revelacao-investigador.png` });
  await r1.spy.page.screenshot({ path: `${OUT}e2e-lol-revelacao-espiao.png` });

  await ready(ps1);
  const mobile1 = ps1[ps1.length - 1].page;
  await ps1[0].page.locator('text=12/12 >> visible=true').first().waitFor();
  const shown = await ps1[0].page.locator('ul li >> visible=true').allInnerTexts();
  const missing = Object.keys(LOL).filter((n) => !shown.some((t) => t.includes(n)));
  if (missing.length) problems.push(`locais de LoL ausentes do painel: ${missing.join(', ')}`);
  step('painel de locais mostra os 12 locais de LoL (12/12)');
  step(`turno: ${await oneTurn(ps1)}`);
  await axe(ps1[0].page, 'investigação (LoL)');
  await noSideScroll(mobile1, 'investigação no celular (LoL)');
  await axe(mobile1, 'investigação no celular (LoL)');
  await mobile1.screenshot({ path: `${OUT}e2e-lol-investigacao-celular.png` });
  for (const p of ps1) await onlyOwnImages(p.page, `investigação (${p.name})`);

  await openList(r1.spy.page);
  await r1.spy.page.getByRole('button', { name: `Arriscar ${r1.secret}` }).click();
  await r1.spy.page.getByRole('button', { name: 'Confirmar palpite' }).click();
  for (const p of ps1) await p.page.getByText('Caso encerrado').waitFor();
  if (!(await ps1[0].page.getByText(/espião venceu/i).count())) throw new Error('o espião acertou o local mas não venceu');
  await ps1[0].page.waitForTimeout(2600);
  if (!(await ps1[0].page.getByText(r1.secret).count())) throw new Error('o resultado não mostra o local');
  await axe(ps1[0].page, 'resultado (LoL)');
  await noSideScroll(mobile1, 'resultado no celular (LoL)');
  await ps1[0].page.screenshot({ path: `${OUT}e2e-lol-resultado.png` });
  await mobile1.screenshot({ path: `${OUT}e2e-lol-resultado-celular.png` });
  step(`espião (${r1.spy.name}) acertou "${r1.secret}" e venceu`);

  // ── 2. Campeão secreto: votação e última chance ──
  console.log('Campeão secreto');
  const ps2 = await room(['Edu', 'Fê', 'Gabi', 'Hugo'], async (host) => {
    await host.getByRole('tab', { name: 'Campeão secreto' }).click();
    await host.getByText(DISCLAIMER).waitFor();
    const size = (await host.getByTestId('champion-pool-size').first().innerText()).trim();
    if (size !== '24') throw new Error(`regras mostram ${size} campeões na lista, esperado 24`);
  });
  step('sala no modo Campeão secreto com aviso de fã visível e 24 campeões na lista');
  await ps2[0].page.getByRole('button', { name: 'Iniciar partida' }).click();
  const r2 = await reveal(ps2);
  if (!CHAMPIONS.includes(r2.secret)) throw new Error(`segredo "${r2.secret}" não é um campeão`);
  step(`campeão sorteado "${r2.secret}"; espião sem o campeão na carta`);
  await ps2[0].page.screenshot({ path: `${OUT}e2e-campeao-revelacao-investigador.png` });

  await ready(ps2);
  const mobile2 = ps2[ps2.length - 1].page;
  await openList(r2.spy.page);
  await r2.spy.page.locator('text=Campeões possíveis >> visible=true').first().waitFor({ timeout: 10000 });
  // A partida mostra 24 opções: o campeão secreto e mais 23 sorteados.
  await r2.spy.page.locator('text=24/24 >> visible=true').first().waitFor();
  const offered = [];
  for (const b of await r2.spy.page.locator('[aria-label^="Arriscar "] >> visible=true').all()) {
    offered.push((await b.getAttribute('aria-label')).replace('Arriscar ', ''));
  }
  const notChampion = offered.filter((n) => !CHAMPIONS.includes(n));
  if (offered.length !== 24 || notChampion.length || !offered.includes(r2.secret)) {
    throw new Error(`lista do espião: ${offered.length} nomes, fora da lista: ${notChampion.join(', ') || 'nenhum'}, tem o segredo: ${offered.includes(r2.secret)}`);
  }
  step('espião vê 24 campeões possíveis (todos campeões de verdade, incluindo o secreto)');
  step(`turno: ${await oneTurn(ps2)}`);
  await axe(r2.spy.page, 'investigação (espião, campeões)');
  await noSideScroll(mobile2, 'investigação no celular (campeões)');
  await mobile2.screenshot({ path: `${OUT}e2e-campeao-investigacao-celular.png` });
  for (const p of ps2) await onlyOwnImages(p.page, `investigação (${p.name})`);

  const caller = r2.investigators[0];
  await caller.page.getByRole('button', { name: 'Convocar votação' }).click();
  await caller.page.getByRole('button', { name: 'Convocar agora' }).click();
  await ps2[0].page.getByText('Quem é o').waitFor();
  for (const p of ps2) {
    const accused = p.isSpy ? r2.investigators[0].name : r2.spy.name;
    await p.page.getByRole('button', { name: `Acusar ${accused}` }).click();
    await p.page.getByRole('button', { name: 'Confirmar voto' }).click();
  }
  step(`votação: ${r2.investigators.length} votos em ${r2.spy.name}`);

  await r2.spy.page.getByText('Última chance: quem vocês são?').waitFor();
  await noSideScroll(mobile2, 'última chance no celular (campeões)');
  await r2.spy.page.screenshot({ path: `${OUT}e2e-campeao-ultima-chance.png` });
  const pick = r2.spy.page.locator('div.grid button').filter({ hasText: new RegExp(`^${r2.secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) });
  await pick.first().click();
  await r2.spy.page.getByRole('button', { name: 'Confirmar palpite' }).click();
  step(`última chance: espião arriscou "${r2.secret}"`);

  for (const p of ps2) await p.page.getByText('Caso encerrado').waitFor();
  await ps2[0].page.getByText('O campeão secreto era').waitFor();
  if (!(await ps2[0].page.getByText(/espião venceu/i).count())) throw new Error('o espião acertou na última chance mas não venceu');
  await ps2[0].page.waitForTimeout(2600);
  // A vinheta da última chance não pode ficar presa por cima do resultado.
  for (const p of ps2) {
    if (await p.page.getByText('Espião descoberto!').isVisible()) problems.push(`${p.name}: vinheta "Espião descoberto!" presa no resultado`);
  }
  await axe(ps2[0].page, 'resultado (campeões)');
  await noSideScroll(mobile2, 'resultado no celular (campeões)');
  await ps2[0].page.screenshot({ path: `${OUT}e2e-campeao-resultado.png` });
  await mobile2.screenshot({ path: `${OUT}e2e-campeao-resultado-celular.png` });
  step(`espião (${r2.spy.name}) foi descoberto, acertou "${r2.secret}" e virou o jogo`);

  if (problems.length) throw new Error(`problemas encontrados:\n${problems.join('\n')}`);
  console.log('\nE2E OK — League of Legends: locais no modo clássico e Campeão secreto');
} catch (err) {
  console.error('\nE2E FALHOU:', err.message);
  if (problems.length) console.error(problems.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
}

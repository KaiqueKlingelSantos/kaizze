/* global document */
/**
 * Gera a imagem de prévia dos links (WhatsApp, Discord, redes sociais) a
 * partir da própria página inicial: sem menu, botões e o contador "online".
 *
 *   APP_URL=http://localhost:5173 node scripts/og-image.mjs
 *
 * Saída: frontend/public/og.jpg (1200×630).
 *
 * Outro tamanho/arquivo (ex.: capa do itch.io, 630×500 em dobro):
 *   OG_WIDTH=1260 OG_HEIGHT=1000 OG_ZOOM=1.2 OG_OUT=docs/lancamento/imagens/capa-itch.jpg node scripts/og-image.mjs
 * OG_ZOOM amplia a página (letras maiores na capa, que o itch mostra pequena).
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const APP = process.env.APP_URL ?? 'http://localhost:5173';
const ROOT = new URL('..', import.meta.url).pathname;
const OUT = process.env.OG_OUT ? new URL(process.env.OG_OUT, `file://${ROOT}`).pathname : `${ROOT}frontend/public/og.jpg`;
const WIDTH = Number(process.env.OG_WIDTH ?? 1200);
const HEIGHT = Number(process.env.OG_HEIGHT ?? 630);
const ZOOM = Number(process.env.OG_ZOOM ?? 1);

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
await p.goto(`${APP}/`);
await p.waitForTimeout(2500);
await p.evaluate((zoom) => {
  if (zoom !== 1) document.documentElement.style.zoom = String(zoom);
  const hide = (el) => el && (el.style.visibility = 'hidden');
  const header = document.querySelector('header');
  header?.querySelectorAll('nav, a[href="/jogar"], button').forEach(hide);
  // Botões do herói, alternância de papel e selos (o "online agora" muda a cada instante)
  const main = document.querySelector('main') ?? document.body;
  for (const el of main.querySelectorAll('a, [role="group"]')) if (/Criar sala|Entrar com código|Investigador/.test(el.textContent)) hide(el);
  for (const el of main.querySelectorAll('p')) if (el.textContent.startsWith('Troque o papel')) hide(el);
  document.querySelectorAll('.kz-ufo').forEach(hide); // a nave cruza o título em alguns quadros
  const chips = [...main.querySelectorAll('ul')].find((e) => e.textContent.includes('Sem cadastro'));
  hide(chips);
  // Tudo abaixo do herói (faixa "Pergunta da vez" etc.) fica fora da imagem.
  [...main.children].slice(1).forEach(hide);
  // No lugar dos botões: onde jogar.
  const lead = [...main.querySelectorAll('p')].find((e) => e.textContent.startsWith('Todos recebem'));
  if (lead) {
    const url = document.createElement('p');
    url.textContent = 'Grátis, direto no navegador: kaizze.vercel.app';
    url.style.cssText = 'margin-top:28px;font-size:22px;font-weight:700;color:#edf0fb';
    lead.after(url);
  }
}, ZOOM);
await p.waitForTimeout(300);
await p.screenshot({ path: OUT, type: 'jpeg', quality: 86 });
await b.close();
console.log(`imagem salva em ${OUT}`);

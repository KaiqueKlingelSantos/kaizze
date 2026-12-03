/* global document */
/**
 * Gera a imagem de prévia dos links (WhatsApp, Discord, redes sociais) a
 * partir da própria página inicial: sem menu, botões e o contador "online".
 *
 *   APP_URL=http://localhost:5173 node scripts/og-image.mjs
 *
 * Saída: frontend/public/og.jpg (1200×630).
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const APP = process.env.APP_URL ?? 'http://localhost:5173';
const OUT = new URL('../frontend/public/og.jpg', import.meta.url).pathname;

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(`${APP}/`);
await p.waitForTimeout(2500);
await p.evaluate(() => {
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
  // No lugar dos botões: onde jogar.
  const lead = [...main.querySelectorAll('p')].find((e) => e.textContent.startsWith('Todos recebem'));
  if (lead) {
    const url = document.createElement('p');
    url.textContent = 'Grátis, direto no navegador: kaizze.vercel.app';
    url.style.cssText = 'margin-top:28px;font-size:22px;font-weight:700;color:#ece4d3';
    lead.after(url);
  }
});
await p.waitForTimeout(300);
await p.screenshot({ path: OUT, type: 'jpeg', quality: 86 });
await b.close();
console.log(`imagem salva em ${OUT}`);

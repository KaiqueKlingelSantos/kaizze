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
  // Botões do herói e a faixa de números (o "online agora" muda a cada instante)
  const main = document.querySelector('main') ?? document.body;
  for (const el of main.querySelectorAll('a, button')) if (/Jogar agora|Como jogar/.test(el.textContent)) hide(el);
  const rows = [...document.querySelectorAll('div, dl, ul, section')].filter((e) => e.textContent.includes('Online agora') && e.textContent.includes('Cadastro'));
  rows.sort((a, b) => a.textContent.length - b.textContent.length);
  hide(rows[0]);
  // No lugar dos botões: onde jogar.
  const lead = [...main.querySelectorAll('p')].find((e) => e.textContent.startsWith('KAIZZE é um jogo'));
  if (lead) {
    const url = document.createElement('p');
    url.textContent = 'Grátis, direto no navegador · kaizze.vercel.app';
    url.style.cssText = 'margin-top:44px;font-size:22px;font-weight:600;color:#e8ebf7;letter-spacing:-0.01em';
    lead.after(url);
  }
});
await p.waitForTimeout(300);
await p.screenshot({ path: OUT, type: 'jpeg', quality: 86 });
await b.close();
console.log(`imagem salva em ${OUT}`);

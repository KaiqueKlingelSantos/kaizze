/**
 * Gera os ícones PNG do app (192 e 512) a partir do símbolo K.
 *   node scripts/icons.mjs
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'frontend', 'public');
// Ícone "maskable": fundo cheio e o K dentro da zona segura (80% central).
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0C1433"/><g transform="translate(19.12 15.2) scale(1.4)"><path d="M0 0h4.6v24H0z" fill="#ECE4D3"/><path d="M9.4 10.4 18.4 24H13L6.6 13.9z" fill="#ECE4D3"/><path d="M4.6 10.2 12.8 0h5.4L9.4 10.4 6.6 13.9 4.6 16.3z" fill="#FFC547"/></g></svg>`;

const browser = await chromium.launch();
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: join(out, `icon-${size}.png`) });
  await page.close();
}
await browser.close();
console.log('ícones gerados em', out);

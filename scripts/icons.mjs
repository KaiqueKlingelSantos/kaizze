/**
 * Gera o favicon e os ícones PNG do app (192 e 512) a partir do símbolo
 * "Infiltrado" (Noite). Os nomes levam versão (k2) para navegadores e
 * atalhos instalados não ficarem presos no ícone antigo em cache.
 *   node scripts/icons.mjs
 * Geometria e cores iguais a frontend/src/components/brand/mark.ts.
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(join(dirname(fileURLToPath(import.meta.url)), '..', 'frontend', 'package.json'));
const { chromium } = require('playwright');

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'frontend', 'public');
const C = { bg: '#0c1433', front: '#edf0fb', back: '#6a58ee' };
const K = '<g transform="translate(18.9 17.6) scale(1.2)"><path d="M0 0h6v9.6L13.6 0h7.6l-9 11 9.6 13h-7.6L7.4 15.2 6 16.9V24H0z"/></g>';
const defs =
  '<defs><clipPath id="a"><rect width="64" height="27"/></clipPath><clipPath id="b"><rect y="27" width="64" height="7"/></clipPath><clipPath id="c"><rect y="34" width="64" height="30"/></clipPath></defs>';
const art =
  `<g fill="${C.back}" transform="translate(3.2 2.6)">${K}</g>` +
  `<g fill="${C.front}"><g clip-path="url(#a)">${K}</g><g clip-path="url(#b)" transform="translate(4.5 0)">${K}</g><g clip-path="url(#c)">${K}</g></g>`;

// Favicon: quadro arredondado, como no site.
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${defs}<rect width="64" height="64" rx="14" fill="${C.bg}"/><rect x="1" y="1" width="62" height="62" rx="13" fill="none" stroke="${C.back}" stroke-opacity="0.55" stroke-width="2"/>${art}</svg>\n`;
writeFileSync(join(out, 'favicon-k2.svg'), favicon);

// Ícone "maskable": fundo cheio e o símbolo dentro da zona segura (80% central).
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${defs}<rect width="64" height="64" fill="${C.bg}"/><g transform="translate(6.4 6.4) scale(0.8)">${art}</g></svg>`;

const browser = await chromium.launch();
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${maskable}`);
  await page.screenshot({ path: join(out, `icon-k2-${size}.png`) });
  await page.close();
}
await browser.close();
console.log('favicon e ícones gerados em', out);

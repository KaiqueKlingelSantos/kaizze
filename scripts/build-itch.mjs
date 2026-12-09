/**
 * Monta o pacote do itch.io: dist-itch/kaizze-itch/ e dist-itch/kaizze-itch.zip.
 *
 * O pacote é só o lançador (itch/index.html), a fonte do site e uma imagem do
 * espião. O formato do código de sala vem de shared/src/constants.ts, para
 * nunca ficar diferente do jogo. O endereço do site pode mudar com
 * KAIZZE_SITE_URL (ex.: quando houver domínio próprio).
 *
 *   npm run build:itch
 *   KAIZZE_SITE_URL=https://kaizze.com.br npm run build:itch
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = join(ROOT, 'dist-itch');
const PKG = join(OUT, 'kaizze-itch');
const ZIP = join(OUT, 'kaizze-itch.zip');

const site = new URL(process.env.KAIZZE_SITE_URL ?? 'https://kaizze.vercel.app');
if (site.protocol !== 'https:' || site.pathname !== '/' || site.search || site.hash) {
  throw new Error(`KAIZZE_SITE_URL precisa ser só https://domínio (recebido: ${site.href})`);
}
const SITE = site.origin;
const LABEL = site.host;

const constants = readFileSync(join(ROOT, 'shared/src/constants.ts'), 'utf8');
const alphabet = constants.match(/ROOM_CODE_ALPHABET = '([A-Z0-9]+)'/)?.[1];
const length = constants.match(/ROOM_CODE_LENGTH = (\d+)/)?.[1];
if (!alphabet || !length) throw new Error('Não achei ROOM_CODE_ALPHABET/ROOM_CODE_LENGTH em shared/src/constants.ts');

const html = readFileSync(join(ROOT, 'itch/index.html'), 'utf8')
  .replaceAll('__SITE_LABEL__', LABEL)
  .replaceAll('__SITE__', SITE)
  .replaceAll('__ALPHABET__', alphabet)
  .replaceAll('__LENGTH__', length);
const left = html.match(/__[A-Z_]+__/);
if (left) throw new Error(`Marcador sem valor no lançador: ${left[0]}`);

const require = createRequire(join(ROOT, 'frontend/package.json'));
const fontDir = join(dirname(require.resolve('@fontsource-variable/archivo/package.json')), 'files');

rmSync(OUT, { recursive: true, force: true });
mkdirSync(PKG, { recursive: true });
writeFileSync(join(PKG, 'index.html'), html);
copyFileSync(join(fontDir, 'archivo-latin-wdth-normal.woff2'), join(PKG, 'archivo.woff2'));
copyFileSync(join(ROOT, 'frontend/public/espiao/espiao-v2-0.webp'), join(PKG, 'espiao.webp'));

// -X: sem metadados extras; a partir da pasta, para o index.html ficar na raiz do zip.
execFileSync('zip', ['-q', '-X', '-r', ZIP, '.'], { cwd: PKG });
console.log(`Pacote do itch.io: ${ZIP} (site: ${SITE})`);

// Bundles the client. `node tools/build.mjs --single` also writes dist/solo.html, one self-contained offline page.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const R = new URL('../', import.meta.url), P = (p) => new URL(p, R);
const o = { entryPoints: [P('client/src/main.js').pathname], bundle: true, format: 'esm', target: 'es2022', minify: true, legalComments: 'none' };
await build({ ...o, outfile: P('public/game.js').pathname, sourcemap: true });
if (process.argv.includes('--single')) {
  const js = (await build({ ...o, write: false, define: { 'globalThis.SOLO_BUILD': 'true' } })).outputFiles[0].text;
  mkdirSync(P('dist/'), { recursive: true });
  const b64 = (f) => readFileSync(P('public/' + f)).toString('base64');
  const data = {}; for (const f of ['models.bin', 'onis.bin', 'last.mp3', ...['lobby', 'apartment', 'home', 'house', 'onilobby', 'survlobby'].map((p) => `light-${p}.bin`)]) data[f] = b64(f);
  let html = readFileSync(P('public/index.html'), 'utf8');
  html = html.replace("url('font.woff2')", () => `url(data:font/woff2;base64,${b64('font.woff2')})`).replace(/<script type="module" src="game\.js[^"]*"><\/script>/, () => `<script>globalThis.ASSETS=${JSON.stringify(data)}</script>\n<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>`);
  writeFileSync(P('dist/solo.html'), html); console.log('dist/solo.html', (html.length / 1e6).toFixed(1), 'MB');
}
console.log('public/game.js', (readFileSync(P('public/game.js')).length / 1024).toFixed(0), 'KB');

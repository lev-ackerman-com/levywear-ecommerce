/* LEVY Wear build -> ./dist   (your source files are NOT touched)
     npm install      (once)
     npm run build    (every time before you deploy)

   FULLY AUTOMATIC, para sa LAHAT ng .html sa root (index, about, collection, contact, gallery, documentation):
     - bawat <script src="js/..."> ng page  -> pinagsama (same order) sa ISANG minified + obfuscated + base64 file  assets/m-<hash>.js
     - bawat <link rel="stylesheet" href="css/..."> -> pinagsama sa ISANG minified file  assets/s-<hash>.css
     - ang HTML ay minified, tapos naka-base64; ang lalabas na .html ay maliit na shell lang na nagde-decode nito
     - ang <title> at favicon ay nilalagay din sa shell, kaya tama ang tab title/icon kahit bago pa ma-decode
     - favicon.svg / favicon.png sa root ay automatic na nilalagay sa bawat page (kung nandoon ang file)
     - WALANG sourcemaps; hindi na lumalabas ang js/ at css/ folders sa dist
     - hash = content hash, kaya nagpapalit ng pangalan ang file kapag nagbago ang laman (cache-safe)
   Ang iba (src/pictures, favicon, atbp.) ay kinokopya as is. */
import { transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { minify } from 'html-minifier-terser';
import JavaScriptObfuscator from 'javascript-obfuscator';

const ROOT = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(ROOT, 'dist');
const SKIP = new Set(['dist', 'node_modules', 'tools', 'build.mjs', 'package.json', 'package-lock.json', 'README.md', '.git', '.gitignore', '.DS_Store', '.vscode']);
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 8);
const read = (r) => readFile(path.join(ROOT, r), 'utf8');
const exists = (r) => access(path.join(ROOT, r)).then(() => true, () => false);
const JS = { loader: 'js', minify: true, target: 'es2020', legalComments: 'none' };

const obfuscateJs = (code) =>
  JavaScriptObfuscator.obfuscate(code, {
    compact: true,
    controlFlowFlattening: false,
    deadCodeInjection: false,
    renameGlobals: false,
    stringArray: true,
    stringArrayThreshold: 1,
    stringArrayEncoding: ['base64'],
    selfDefending: false
  }).getObfuscatedCode();

const encodeJs = (code) => {
  const encoded = Buffer.from(code, 'utf8').toString('base64');
  return `(() => {
    const binary = atob("${encoded}");
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    (0, eval)(new TextDecoder().decode(bytes));
  })();`;
};

async function walk(dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    e.isDirectory() ? await walk(p, out) : out.push(path.relative(ROOT, p).split(path.sep).join('/'));
  }
  return out;
}

await rm(OUT, { recursive: true, force: true });
await mkdir(path.join(OUT, 'assets'), { recursive: true });
const put = async (prefix, ext, code) => {
  const name = `assets/${prefix}-${hash(code)}.${ext}`;
  await writeFile(path.join(OUT, name), code);
  return name;
};

/* css: lumilipat ang file mula css/*.css papuntang assets/, kaya kailangang i-rebase ang relative url(...) */
const rebaseCss = (src, fromRel, toDir = 'assets') =>
  src.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, target) => {
    if (/^(data:|https?:\/\/|\/\/|#|\/)/.test(target)) return m;
    const fromRoot = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), target));
    return `url(${q}${path.posix.relative(toDir, fromRoot)}${q})`;
  });
const cssMin = async (src) => (await transform(src, { loader: 'css', minify: true, legalComments: 'none' })).code;

/* favicon (automatic kung nasa root) */
const hasSvg = await exists('favicon.svg'), hasPng = await exists('favicon.png');
const iconTags = [
  hasSvg ? '<link rel="icon" type="image/svg+xml" href="favicon.svg">' : '',
  hasPng ? '<link rel="icon" type="image/png" href="favicon.png"><link rel="apple-touch-icon" href="favicon.png">' : ''
].join('');

const files = await walk(ROOT);
const pages = files.filter((f) => !f.includes('/') && f.endsWith('.html'));
const usedAssets = new Set(), built = [];

for (const page of pages) {
  let html = await read(page);

  const scripts = [...html.matchAll(/<script\b[^>]*?\bsrc="(js\/[^"?]+)"[^>]*>\s*<\/script>/g)].map((m) => m[1]);
  const styles = [...html.matchAll(/<link\b[^>]*>/g)].map((m) => m[0])
    .filter((t) => /rel="stylesheet"/.test(t))
    .map((t) => (t.match(/href="(css\/[^"?]+)"/) || [])[1]).filter(Boolean);
  scripts.forEach((f) => usedAssets.add(f)); styles.forEach((f) => usedAssets.add(f));
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [, 'LEVY Wear'])[1].trim();

  /* js: join -> minify -> obfuscate -> base64 */
  let mName = null;
  if (scripts.length) {
    const joined = (await Promise.all(scripts.map(read))).join('\n;\n');
    const min = (await transform(joined, JS)).code;
    mName = await put('m', 'js', encodeJs(obfuscateJs(min)));
  }

  /* css: join -> minify */
  let sName = null;
  if (styles.length) {
    const joined = (await Promise.all(styles.map(async (r) => rebaseCss(await read(r), r)))).join('\n');
    sName = await put('s', 'css', await cssMin(joined));
  }

  /* html: tanggalin ang lumang tags, ilagay ang bundle + favicon */
  html = html.replace(/[ \t]*<script\b[^>]*?\bsrc="js\/[^"]+"[^>]*>\s*<\/script>[ \t]*\n?/g, '');
  html = html.replace(/[ \t]*<link\b(?=[^>]*rel="stylesheet")(?=[^>]*href="css\/)[^>]*>[ \t]*\n?/g, '');
  html = html.replace('</head>', `${iconTags}${sName ? `<link rel="stylesheet" href="${sName}">` : ''}\n</head>`);
  if (mName) html = html.replace('</body>', `<script src="${mName}"></script>\n</body>`);
  if (/(?:src|href)="(?:js|css)\//.test(html)) throw new Error(`${page}: may natira pang tag na tumuturo sa js/ o css/. Hindi nakilala ang isang tag.`);

  html = await minify(html, {
    collapseWhitespace: true,
    removeComments: true,
    removeRedundantAttributes: true,
    removeEmptyAttributes: true,
    minifyCSS: true,
    minifyJS: false
  });

  /* html encoding: shell lang ang makikita sa View Source */
  const encoded = Buffer.from(html, 'utf8').toString('base64');
  const packedHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${iconTags}
</head>
<body>
<script>
const binary = atob("${encoded}");
const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
document.open();
document.write(new TextDecoder().decode(bytes));
document.close();
</script>
</body>
</html>`;
  await writeFile(path.join(OUT, page), packedHtml);
  built.push(`${page}${mName ? ' (' + mName + ')' : ''}`);
}

/* lahat ng iba: as is (images, favicon, ...). Hindi kinokopya ang js/ at css/ source at ang mga page (na-build na) */
for (const r of files) {
  if (pages.includes(r) || /^(js|css)\//.test(r)) continue;
  await mkdir(path.dirname(path.join(OUT, r)), { recursive: true });
  await cp(path.join(ROOT, r), path.join(OUT, r));
}

for (const r of files.filter((f) => /^(js|css)\/.+\.(js|css)$/.test(f))) {
  if (!usedAssets.has(r)) console.warn(`note: ${r} ay hindi ginagamit ng kahit anong page, kaya wala ito sa dist.`);
}
console.log(`dist ready: ${pages.length} page(s)\n  ${built.join('\n  ')}\nNo sourcemaps.`);

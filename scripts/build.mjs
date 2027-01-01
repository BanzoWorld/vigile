// Assemble : dist/vigile.html (un seul fichier), dist/site/ (page en ligne), dist/desktop/, dist/extension/,
// dist/vigile-artifact.html. Aucun outil externe.
import { readFileSync, writeFileSync, mkdirSync, existsSync, cpSync, rmSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => readFileSync(resolve(root, p), 'utf8');

/** Mini-assembleur : chaque module devient une fonction ; on ne gère que ce que ce projet utilise. */
export function bundle(entry) {
  const mods = new Map();
  const visit = (file) => {
    if (mods.has(file)) return;
    mods.set(file, '');
    const names = [];
    const id = (p) => JSON.stringify(relative(root, p).replace(/\\/g, '/'));
    let s = readFileSync(file, 'utf8');
    s = s.replace(/^import\s*\{([^}]+)\}\s*from\s*'([^']+)';?/gm, (_, n, p) => {
      const f = resolve(dirname(file), p);
      visit(f);
      return `const {${n.replace(/(\w+)\s+as\s+(\w+)/g, '$1: $2')}} = __req(${id(f)});`;
    });
    s = s.replace(/^export\s+(const|let|class|function|async function)\s+(\w+)/gm, (_, k, n) => {
      names.push(n);
      return `${k} ${n}`;
    });
    if (/^(?:import|export)\b/m.test(s)) throw new Error('syntaxe de module non gérée dans ' + file);
    mods.set(file, `${id(file)}: function () {\n${s}\nreturn { ${names.join(', ')} };\n}`);
  };
  visit(resolve(root, entry));
  const main = JSON.stringify(entry);
  return `(() => {\n'use strict';\nconst __c = {}; const __req = (i) => __c[i] || (__c[i] = __m[i]());\nconst __m = {\n${[...mods.values()].join(',\n')}\n};\n__req(${main});\n})();\n`;
}
const inline = (s) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = bundle('web/app.js'),
    eng = bundle('web/engine.js');
  const fonts = existsSync(resolve(root, 'web/fonts.css')) ? rd('web/fonts.css') : '';
  const css = fonts + rd('web/style.css');
  const ex = existsSync(resolve(root, 'web/examples.json')) ? rd('web/examples.json') : '[]';
  const tp = resolve(root, 'src/data/threats.bin');
  const th = existsSync(tp) ? { b: readFileSync(tp), d: JSON.parse(rd('src/data/threats.json')).date } : null;
  const page = (mode, head = '') =>
    rd('web/index.html')
      .replace('<!--HEAD-->', head)
      .replace('<html lang="fr">', `<html lang="fr" data-mode="${mode}">`)
      .replace('<!--STYLE-->', () => `<style>${css}</style>`)
      .replace(
        '<!--SCRIPTS-->',
        () =>
          `${th ? `<script type="text/plain" id="threats" data-date="${th.d}">${th.b.toString('base64')}</script>\n` : ''}<script type="application/json" id="examples">${ex.replace(/</g, '\\u003c')}</script>\n<script type="text/plain" id="engine">${inline(eng)}</script>\n<script>${inline(app)}</script>`,
      );
  mkdirSync(resolve(root, 'dist'), { recursive: true });
  writeFileSync(resolve(root, 'dist/vigile.html'), page('web'));
  writeFileSync(resolve(root, 'dist/vigile-artifact.html'), page('artifact'));
  const site = resolve(root, 'dist/site');
  rmSync(site, { recursive: true, force: true });
  cpSync(resolve(root, 'web/site'), site, { recursive: true });
  cpSync(resolve(root, 'docs/social.png'), site + '/social.png');
  writeFileSync(
    site + '/index.html',
    page('web', rd('web/site/head.html')).replace(/\n\s*<meta\s+name="description"[^>]*>/, ''),
  );
  rmSync(site + '/head.html');
  mkdirSync(resolve(root, 'dist/desktop'), { recursive: true });
  writeFileSync(resolve(root, 'dist/desktop/index.html'), page('desktop'));
  const x = resolve(root, 'dist/extension');
  rmSync(x, { recursive: true, force: true });
  cpSync(resolve(root, 'extension'), x, { recursive: true });
  writeFileSync(
    x + '/app.html',
    rd('web/index.html')
      .replace('<!--HEAD-->', '')
      .replace('<html lang="fr">', '<html lang="fr" data-mode="extension">')
      .replace('<!--STYLE-->', '<link rel="stylesheet" href="app.css">')
      .replace(
        '<!--SCRIPTS-->',
        () =>
          `<script type="application/json" id="examples">${ex.replace(/</g, '\\u003c')}</script><script src="app.js"></script>`,
      ),
  );
  writeFileSync(x + '/app.css', css);
  writeFileSync(x + '/app.js', app);
  writeFileSync(x + '/engine.js', eng);
  if (th) {
    writeFileSync(x + '/threats.bin', th.b);
    writeFileSync(x + '/threats.json', JSON.stringify({ date: th.d }));
  }
  console.log(
    'dist/vigile.html',
    Math.round(page('web').length / 1024),
    'Ko',
    th ? '' : '(sans base des paquets piégés)',
  );
}

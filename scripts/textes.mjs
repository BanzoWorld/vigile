// Liste les textes français affichés qui n'ont pas de traduction anglaise. Utilisé par les tests.
import { readFileSync, readdirSync } from 'node:fs';
import { EN } from '../src/i18n/en.js';
import { msg } from '../src/i18n/index.js';
const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const dir = (d) =>
  readdirSync(new URL(d, root))
    .filter((f) => f.endsWith('.js'))
    .map((f) => d + f);
const unquote = (s) => Function(`return ${s}`)(); // nos propres fichiers, jamais ceux d'un projet analysé

/** Découpe les modèles `…${…}…` en tenant compte des imbrications. */
function templates(src, tag) {
  const out = [];
  for (let i = src.indexOf(tag + '`'); i >= 0; i = src.indexOf(tag + '`', i + 1)) {
    if (/[\w$.]/.test(src[i - 1] || '')) continue;
    let p = i + tag.length + 1;
    let text = '';
    const parts = [];
    for (; src[p] !== '`'; p++) {
      if (src[p] === '\\') text += unquote(`"\\${src[++p]}"`);
      else if (src[p] === '$' && src[p + 1] === '{') {
        parts.push(text);
        text = '';
        let depth = 1;
        for (p += 2; depth; p++) {
          if (src[p] === '`')
            for (p++; src[p] !== '`'; p++)
              if (src[p] === '\\') p++;
              else if (src[p] === '$' && src[p + 1] === '{') {
                let d = 1;
                for (p += 2; d; p++) d += src[p] === '{' ? 1 : src[p] === '}' ? -1 : 0;
                p--;
              }
          if (src[p] === '{') depth++;
          if (src[p] === '}') depth--;
        }
        p--;
      } else text += src[p];
    }
    parts.push(text);
    out.push(msg(parts).k);
  }
  return out;
}

export function texts() {
  const found = new Map();
  const add = (k, where) => k.trim() && !found.has(k) && found.set(k, where);
  for (const f of [
    ...dir('src/engine/'),
    'src/sources/remote.js',
    'src/sources/local.js',
    'web/engine.js',
    'web/app.js',
    'bin/vigile.js',
    'scripts/exemples.mjs',
  ]) {
    let src;
    try {
      src = read(f);
    } catch {
      continue;
    }
    for (const k of templates(src, 'msg')) add(k, f);
    const plain = src.replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, '');
    for (const [s] of plain.matchAll(/'(?:\\.|[^'\\\n])*'/g)) {
      const k = unquote(s);
      if (
        (/[éèêàùçôîûœ’«»]/.test(k) ||
          (/ /.test(k) &&
            /(?:^|\s)(?:le|la|les|un|une|de|des|du|ton|ta|tes|te|ce|et|en|au|aux|pour|dans|quand|par|sans|que|aucun|aucune|connu|paquet|pas|dont|plus)(?=\s|$)/i.test(
              k,
            ))) &&
        k.length < 400 &&
        !/[\\|^$]{1}.*[\\|(]/.test(k) &&
        !k.includes('`') &&
        !k.includes('${') &&
        !/^[\s—·●○↓…«»›→│]+$/.test(k)
      )
        add(k, f);
    }
    for (const [, s] of src.matchAll(/\bt\(\s*('(?:\\.|[^'\\\n])*')/g)) add(unquote(s), f);
    for (const [, a, b] of src.matchAll(
      /\bpl\([^()]*(?:\([^()]*\)[^()]*)*?,\s*('(?:\\.|[^'\\\n])*')(?:,\s*('(?:\\.|[^'\\\n])*'))?\s*,?\s*\)/g,
    )) {
      add(unquote(a), f);
      if (b) add(unquote(b), f);
      else if (!/ /.test(unquote(a))) add(unquote(a) + 's', f);
    }
  }
  const page = read('web/index.html');
  for (const [, names, text] of page.matchAll(/<\w+[^<>]*\bdata-t(?:="([^"]*)")?[^<>]*>([^<]*)/g))
    if (names === undefined) add(text.trim().replace(/\s+/g, ' '), 'web/index.html');
  for (const [tag, names] of page.matchAll(/<\w+[^<>]*\bdata-t="([^"]*)"[^<>]*>/g))
    for (const n of names.split(' ')) add(new RegExp(`\\b${n}="([^"]*)"`).exec(tag)[1], 'web/index.html');
  return found;
}
export const missing = () => [...texts()].filter(([k]) => !Object.hasOwn(EN, k));
if (process.argv[1]?.endsWith('textes.mjs'))
  for (const [k, f] of missing()) console.log(`${f}\t${JSON.stringify(k)}`);

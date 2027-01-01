// Traduction. Les textes sont écrits en français dans le code ; l'anglais est dans en.js, rangé par texte français.
// Un message à trous s'écrit msg`Ce code contacte ${adresse}.` : il reste un objet jusqu'à l'affichage,
// donc un rapport peut changer de langue sans refaire l'analyse.
import { EN } from './en.js';

/** Message à trous : msg`… ${x} …` devient { k: '… {0} …', v: [x] }. */
export const msg = (parts, ...v) => ({ k: parts.reduce((s, p, i) => `${s}{${i - 1}}${p}`), v });
/** Nombre affiché selon la langue, avec d décimales. */
export const num = (n, d = 0) => ({ n, d });
/** Énumération : « a, b et c », ou avec un séparateur fixe. */
export const list = (items, sep) => ({ list: [...items], sep });

const fmt = {};
const number = (n, d, lang) =>
  (fmt[lang + d] ||= new Intl.NumberFormat(lang, {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  })).format(n);

/** Rend un message dans une langue. Un texte simple est cherché tel quel dans la traduction. */
export function tr(x, lang = 'fr') {
  if (x === null || x === undefined) return '';
  if (typeof x === 'string') return lang === 'en' && Object.hasOwn(EN, x) ? EN[x] : x;
  if (typeof x !== 'object') return String(x);
  if (Array.isArray(x)) return x.map((y) => tr(y, lang)).join('');
  if ('n' in x) return number(x.n, x.d, lang);
  if ('list' in x) {
    const a = x.list.map((y) => tr(y, lang));
    if (x.sep) return a.join(x.sep);
    return a.length < 2
      ? a.join('')
      : `${a.slice(0, -1).join(', ')}${lang === 'en' ? ' and ' : ' et '}${a.at(-1)}`;
  }
  return tr(x.k, lang).replace(/\{(\d+)\}/g, (_, i) => tr(x.v[i], lang));
}

/** Copie d'un rapport où tous les messages sont devenus du texte (export, terminal). */
export function inLanguage(report, lang) {
  const text = (x) => tr(x, lang);
  return {
    ...report,
    autoruns: report.autoruns.map((a) => ({ ...a, how: text(a.how), when: text(a.when) })),
    findings: report.findings.map((f) => ({
      ...f,
      title: text(f.title),
      why: text(f.why),
      auto: f.auto && { when: text(f.auto.when), how: text(f.auto.how) },
      ...(f.link && { link: { ...f.link, label: text(f.link.label) } }),
      decoded: f.decoded?.map?.(text) ?? f.decoded,
      places: f.places.map((p) => ({ ...p, decoded: p.decoded?.map(text) ?? null })),
    })),
  };
}

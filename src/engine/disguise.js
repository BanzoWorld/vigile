// Tromperies visuelles : code poussé hors de l'écran, caractères invisibles, charabia généré.
import { msg } from '../i18n/index.js';
const PUA = /[\u{FE00}-\u{FE0F}\u{E0100}-\u{E01EF}]{8,}/u;
const TAGS = /[\u{E0020}-\u{E007F}]{6,}/u;

export function disguise(text, lang) {
  const out = [];
  let m = PUA.exec(text);
  if (m)
    out.push({
      id: 'invisible',
      sev: 'critique',
      title: 'Code écrit en caractères invisibles',
      why: 'Ce fichier contient des caractères que ton écran n’affiche pas, mais que le programme lit. C’est la technique du ver GlassWorm.',
      at: m.index,
    });
  m = TAGS.exec(text);
  if (m) {
    const t = [...m[0]].map((ch) => String.fromCharCode(ch.codePointAt(0) - 0xe0000)).join('');
    if (!/^(?:gb)?(?:eng|sct|wls)/.test(t))
      out.push({
        id: 'invisible-ia',
        sev: 'eleve',
        title: 'Message invisible adressé à une IA',
        why: msg`Un texte caché, que toi tu ne vois pas, dit : « ${t.slice(0, 160)} ».`,
        at: m.index,
      });
  }
  if (
    lang !== 'md' &&
    (m = /[\u202D\u202E\u2066\u2067]/.exec(text)) &&
    !/[\u0590-\u08FF]/.test(text.slice(Math.max(0, m.index - 200), m.index + 200))
  )
    out.push({
      id: 'bidi',
      sev: m[0] === '\u202E' ? 'eleve' : 'moyen',
      title: 'Code affiché dans le désordre',
      why: 'Des caractères spéciaux inversent l’affichage : ce que tu lis n’est pas ce qui s’exécute (attaque « Trojan Source »).',
      at: m.index,
    });
  if (/^(?:js|py|sh|ps|bat|src|cfg|php)$/.test(lang)) {
    const re = /[ \t]{150,}(?=(\S[^\n]{12,}))/g;
    let k = 50;
    while ((m = re.exec(text)) && k-- > 0) {
      const tail = m[1];
      const bol = text.lastIndexOf('\n', m.index) + 1;
      if (!text.slice(bol, m.index).trim()) {
        if (bol === m.index && m[0].length < 400) continue;
      }
      if (!/[;({=]/.test(tail) || /^(?:\/\/|#|\*|\|)/.test(tail)) continue;
      if (/require|eval|import|exec|fetch|global|atob|function|_0x|http|System|base64/.test(tail)) {
        out.push({
          id: 'hors-ecran',
          sev: 'critique',
          title: 'Code caché hors de l’écran',
          why: 'Du code est repoussé très loin à droite avec des centaines d’espaces, pour que tu ne le voies pas en lisant le fichier. Personne ne fait ça par accident.',
          at: m.index + m[0].length,
          hit: tail.slice(0, 160),
        });
        break;
      }
    }
  }
  return out;
}

/** Détecte le charabia produit par un brouilleur, à ne pas confondre avec du code simplement compressé. */
export function obfuscation(text, lang) {
  let m;
  if (lang === 'js') {
    const s = text.length > 1.5e6 ? text.slice(0, 1.5e6) : text;
    const ids = s.match(/\b_0x[0-9a-f]{4,6}\b/g);
    if (ids && ids.length > 25)
      return {
        sev: 'eleve',
        why: 'Le code est passé dans un brouilleur : noms et textes sont rendus illisibles exprès. Un projet ouvert n’a aucune raison de cacher son code.',
        at: s.indexOf(ids[0]),
      };
    const calc = s.match(/-?0x[0-9a-f]+\*-?0x[0-9a-f]+\+/gi);
    if (calc && calc.length > 12)
      return {
        sev: 'eleve',
        why: 'Le code est passé dans un brouilleur : même les nombres sont cachés derrière des calculs absurdes.',
        at: s.indexOf(calc[0]),
      };
    if ((m = /\beval\(\s*["']\(function\s+\w+\(/.exec(s)))
      return {
        sev: 'eleve',
        why: 'Tout le programme est caché dans un texte qui se décode et s’exécute lui-même.',
        at: m.index,
      };
    if (/\[\]\[\(!\[\]\+\[\]\)|\(!\[\]\+\[\]\)\[\+/.test(s))
      return {
        sev: 'critique',
        why: 'Le code est écrit uniquement avec des symboles comme []()!+ : impossible à lire, mais ça s’exécute.',
        at: s.search(/\[\]\[\(|\(!\[\]/),
      };
    const esc = s.match(/\\x[0-9a-f]{2}/gi);
    if (esc && esc.length > 200 && esc.length * 4 > s.length * 0.25)
      return {
        sev: 'eleve',
        why: 'Les textes du code sont remplacés par des codes illisibles (\\x68\\x74…).',
        at: s.search(/\\x[0-9a-f]{2}/i),
      };
    if ((m = /\beval\(function\(p,a,c,k,e,[dr]\)/.exec(s)))
      return {
        sev: 'moyen',
        why: 'Le code est compacté avec un vieil outil qui le rend illisible.',
        at: m.index,
      };
  }
  if (lang === 'py') {
    if (
      (m = /pyobfuscate|obfuscate\s*=\s*dict\(\s*map\(|Obfuscated (?:by|with)|=eval\(\s*["']\\x/i.exec(
        text,
      )) &&
      /\b(?:exec|eval|lambda|dict\(map)\b/.test(text)
    )
      return {
        sev: 'critique',
        why: 'Le script est passé dans un brouilleur Python : impossible de lire ce qu’il fait.',
        at: m.index,
      };
    if ((m = /__pyarmor__|pyarmor_runtime|from\s+pytransform/.exec(text)))
      return {
        sev: 'eleve',
        why: 'Le script est chiffré avec PyArmor : impossible de savoir ce qu’il fait.',
        at: m.index,
      };
    if (
      (m =
        /exec\(\s*(?:['"]{2}\.join\(|\(?_+\)?\(|\(?lambda\s+__|marshal|zlib|base64|__import__\(['"](?:zlib|base64|marshal))/.exec(
          text,
        ))
    )
      return {
        sev: 'critique',
        why: 'Le script est compressé puis lancé sans jamais être montré.',
        at: m.index,
      };
    const w = text.match(/\b(?:[Il1]{8,}|[oO0]{8,}|_{5,}|[Xx]{9,})\b(?=\s*[=(,)])/g);
    if (w && w.length > 30)
      return {
        sev: 'eleve',
        why: 'Les noms sont remplacés par des suites comme IIllIlIl : un brouilleur est passé par là.',
        at: text.indexOf(w[0]),
      };
  }
  if (lang === 'lua' && (text.match(/\\\d{3}/g) || []).length > 300)
    return {
      sev: 'eleve',
      why: 'Le script Lua est brouillé : ses textes sont remplacés par des codes.',
      at: 0,
    };
  if (lang === 'bat' && (text.match(/%[^%\n]{1,40}:~\d+,\d+%/g) || []).length > 25)
    return {
      sev: 'critique',
      why: 'Le script Windows est découpé lettre par lettre pour le rendre illisible.',
      at: 0,
    };
  return null;
}

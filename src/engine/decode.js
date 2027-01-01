// Épluche les couches cachées : base64, hexadécimal, codes de caractères, texte à l'envers, zlib, XOR simple…
// On décode des données, on n'exécute jamais rien.
import { latin1, fromLatin1, printableRatio, inflateAny, startsWith, toText, indexOfBytes } from './bytes.js';

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const mk = (a) => {
  const t = new Int16Array(128).fill(-1);
  for (let i = 0; i < 64; i++) t[a.charCodeAt(i)] = i;
  return t;
};
const STD = mk(B64);
STD[45] = 62;
STD[95] = 63;
const SWAP = mk(B64.slice(26, 52) + B64.slice(0, 26) + B64.slice(52)); // alphabet de javascript-obfuscator

export function unb64(s, table = STD) {
  const out = new Uint8Array((s.length * 3) >> 2);
  let n = 0,
    acc = 0,
    bits = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 61) break;
    const v = c < 128 ? table[c] : -1;
    if (v < 0) {
      if (c === 10 || c === 13 || c === 32 || c === 92) continue;
      return null;
    }
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[n++] = (acc >> bits) & 255;
    }
  }
  return out.subarray(0, n);
}
const unhex = (s) => {
  const b = new Uint8Array(s.length >> 1);
  for (let i = 0; i < b.length; i++) b[i] = parseInt(s.substr(i * 2, 2), 16);
  return b;
};

// Un décodage n'est retenu que s'il ressemble à du code, à une commande ou à une adresse.
const MEANING =
  /https?:\/\/|require\(|import |process\.env|child_process|powershell|cmd(?:\.exe)? |\/bin\/|eval\(|exec\(|subprocess|function|=>|\$\(|curl |wget |AppData|os\.environ|base64|iwr |iex|Invoke-|\.(?:exe|ps1|bat|vbs|dll|sh|onion)\b|api\.telegram|discord|webhook/i;

async function interpret(b) {
  if (!b || b.length < 8) return null;
  if (b[0] === 0x4d && b[1] === 0x5a && b.length > 400 && indexOfBytes(b, 'PE\0\0', 0, 2048) > 0)
    return { exe: true, bytes: b };
  if (startsWith(b, 0x7f, 0x45, 0x4c, 0x46) && b.length > 200) return { exe: true, bytes: b };
  const inf = await inflateAny(b, 4e6).catch(() => null);
  if (inf?.length) {
    const r = await interpret(inf);
    return r
      ? { ...r, via: ['zlib', ...(r.via || [])] }
      : printableRatio(latin1(inf, 0, 4000)) > 0.85
        ? { text: toText(inf), via: ['zlib'] }
        : null;
  }
  const t = latin1(b);
  if (printableRatio(t) > 0.92) return { text: toText(b) };
  // UTF-16 (PowerShell -EncodedCommand)
  let z = 0;
  const n = Math.min(b.length, 400);
  for (let i = 1; i < n; i += 2) if (b[i] === 0) z++;
  if (z > n * 0.4) {
    const u = new TextDecoder('utf-16le').decode(b);
    if (printableRatio(u) > 0.9) return { text: u };
  }
  return null;
}

/** Cherche une clé XOR d'un octet qui révèle une adresse web ou du code. */
function xorCrack(b) {
  if (b.length < 24 || b.length > 400000) return null;
  const s = b.subarray(0, 30000);
  for (let k = 1; k < 256; k++) {
    let good = 0;
    const probe = Math.min(s.length, 64);
    for (let i = 0; i < probe; i++) {
      const c = s[i] ^ k;
      if ((c > 31 && c < 127) || c === 10 || c === 13 || c === 9) good++;
    }
    if (good < probe * 0.97) continue;
    const t = latin1(b.map((x) => x ^ k));
    if (printableRatio(t) > 0.95 && MEANING.test(t)) return { text: t, via: ['xor'] };
  }
  return null;
}

const ESC = /(?:\\x[0-9a-fA-F]{2}|\\u00[0-9a-fA-F]{2}|\\[0-3]?[0-7]{2}){6,}/g;
const unesc = (s) =>
  s.replace(/\\x([0-9a-fA-F]{2})|\\u00([0-9a-fA-F]{2})|\\([0-3]?[0-7]{2})(?![0-9])/g, (_, a, b, c) =>
    String.fromCharCode(c ? parseInt(c, 8) : parseInt(a || b, 16)),
  );

/** Renvoie [{text|exe, at, how}] pour une unité de texte. */
export async function peelOnce(src, lang) {
  const out = [];
  const seen = new Set();
  let budget = 400;
  const push = (r, at, how, strict = true) => {
    if (!r) return;
    if (r.exe) {
      out.push({ exe: r.bytes, at, how: [how, ...(r.via || [])] });
      return;
    }
    const t = r.text;
    if (!t || t.length < 8 || seen.has(t)) return;
    if (strict && !MEANING.test(t)) return;
    seen.add(t);
    out.push({ text: t, at, how: [how, ...(r.via || [])] });
  };
  let m;
  // base64, y compris une chaîne découpée avec des +
  const folded =
    /['"`]\s*\+\s*['"`]/.test(src) && src.length < 3e6 ? src.replace(/(['"`])\s*\+\s*\1/g, '') : src;
  const re = /[A-Za-z0-9+/_-]{20,}={0,2}/g;
  while ((m = re.exec(folded)) && budget > 0) {
    const s = m[0];
    if (/^[0-9a-fA-F]+$/.test(s)) {
      if (s.length >= 24 && s.length % 2 === 0) {
        const b = unhex(s);
        budget--;
        push((await interpret(b)) || (s.length > 120 ? xorCrack(b) : null), m.index, 'hexadécimal');
      }
      continue;
    }
    if (/^[a-z]+$|^[A-Z_]+$|^[a-z]+(?:[A-Z][a-z]+)+$|^[\w-]*[-_/][a-z]+[-_/]/.test(s) && s.length < 80)
      continue;
    budget--;
    const b = unb64(s);
    if (!b) continue;
    push((await interpret(b)) || (s.length > 200 ? xorCrack(b) : null), m.index, 'base64');
    // base64 écrit à l'envers
    if (s.length > 60 && /reverse|\[::\s*-1\]/.test(src)) {
      const r = unb64([...s].reverse().join('').replace(/^=+/, ''));
      if (r) push(await interpret(r), m.index, 'base64 à l’envers');
    }
  }
  if (/\[::\s*-1\]|\.reverse\(\)|StrReverse|strrev/.test(src)) {
    const rs = /(['"`])([^'"`\n]{10,4000})\1/g;
    let k = 300;
    while ((m = rs.exec(src)) && k-- > 0) {
      const r = [...m[2]].reverse().join('');
      if (/https?:\/\/|powershell|require|exec|import/.test(r) && !/https?:\/\/|require|import/.test(m[2]))
        push({ text: r }, m.index, 'texte à l’envers');
    }
  }
  ESC.lastIndex = 0;
  let k = 200;
  while ((m = ESC.exec(src)) && k-- > 0) {
    const t = unesc(m[0]);
    push(printableRatio(t) > 0.9 ? { text: t } : await interpret(fromLatin1(t)), m.index, 'échappement \\x');
  }
  // Chaînes JS entièrement échappées mêlées à du texte : on reconstruit tout le fichier une fois.
  if (
    (src.match(/\\x[0-9a-f]{2}|\\1[0-7]{2}/gi) || []).length > 20 &&
    /\\x[0-9a-f]{2}|\\1[0-7]{2}/i.test(src) &&
    src.length < 2e6
  ) {
    const whole = unesc(src);
    if (whole !== src) out.push({ text: whole, at: 0, how: ['échappement \\x'], whole: true });
  }
  // Listes de nombres : fromCharCode(…), [104,116,…], bytes([…]), chr(1)+chr(2)
  const nums = /(?:\b(?:0x[0-9a-f]{1,2}|\d{1,3})\s*,\s*){15,}(?:0x[0-9a-f]{1,2}|\d{1,3})/gi;
  k = 120;
  while ((m = nums.exec(src)) && k-- > 0) {
    const a = m[0].split(',').map((x) => Number(x.trim()));
    if (a.some((x) => !(x < 256))) continue;
    const b = Uint8Array.from(a);
    push((await interpret(b)) || xorCrack(b), m.index, 'liste de nombres');
  }
  const chr =
    /(?:(?:chr|String\.fromCharCode|\[char\])\s*\(?\s*(?:0x[0-9a-f]+|\d{1,3})\s*\)?\s*[+.&,]\s*){6,}(?:chr|String\.fromCharCode|\[char\])\s*\(?\s*(?:0x[0-9a-f]+|\d{1,3})\)?/gi;
  k = 60;
  while ((m = chr.exec(src)) && k-- > 0)
    push(
      {
        text: [...m[0].matchAll(/0x[0-9a-f]+|\d{1,3}/gi)]
          .map((x) => String.fromCharCode(Number(x[0])))
          .join(''),
      },
      m.index,
      'codes de caractères',
    );
  // Mots découpés : 'chi'+'ld_pro'+'cess'
  if (folded !== src && folded.length < src.length - 30)
    out.push({ text: folded, at: 0, how: ['mots découpés'], whole: true });
  // javascript-obfuscator : tableau de chaînes, souvent en base64 maison
  if (lang === 'js' && /_0x[0-9a-f]{4,6}/.test(src)) {
    const lits = [...src.matchAll(/(['"])((?:(?!\1)[^\\\n]|\\.){3,400})\1/g)]
      .slice(0, 20000)
      .map((x) => x[2]);
    const words = [];
    let b64ok = 0;
    for (const s of lits) {
      if (!/^[A-Za-z0-9+/=]{4,}$/.test(s)) {
        words.push(unesc(s));
        continue;
      }
      const b = unb64(s, SWAP);
      const t = b && toText(b);
      if (t && printableRatio(t) > 0.97) {
        b64ok++;
        words.push(t);
      } else words.push(s);
    }
    if (b64ok > 8) out.push({ text: words.join('\n'), at: 0, how: ['tableau brouillé'], whole: true });
  }
  // Commandes Windows truffées de ^ ou de `
  if ((lang === 'bat' || lang === 'ps') && /\w[\^`]\w[\^`]\w/.test(src))
    out.push({ text: src.replace(/[\^`](?=\w)/g, ''), at: 0, how: ['caractères parasites'], whole: true });
  if (lang === 'bat') {
    // set a=pow & %a%ershell
    const v = {};
    for (const x of src.matchAll(/^\s*@?set\s+"?([\w#$@]+)=([^"\r\n]*)"?/gim)) v[x[1].toLowerCase()] = x[2];
    if (Object.keys(v).length > 8) {
      const t = src.replace(/%([\w#$@]+)%/g, (a, n) => v[n.toLowerCase()] ?? a);
      if (t !== src) out.push({ text: t, at: 0, how: ['variables éclatées'], whole: true });
    }
  }
  return out;
}

/** Épluche récursivement. Chaque couche garde la position du texte d'origine et la recette du décodage. */
export async function peel(src, lang, maxDepth = 5) {
  const layers = [];
  let queue = [{ text: src, at: 0, how: [] }];
  let total = 0;
  for (let d = 0; d < maxDepth && queue.length; d++) {
    const next = [];
    for (const u of queue)
      for (const r of await peelOnce(u.text, lang)) {
        const at = d === 0 ? r.at : u.at;
        const how = [...u.how, ...r.how];
        if (r.exe) {
          layers.push({ exe: r.exe, at, how });
          continue;
        }
        total += r.text.length;
        if (total > 12e6 || layers.length > 400) return layers;
        if (layers.some((l) => l.text === r.text)) continue;
        const l = { text: r.text, at, how, whole: r.whole && u.at === 0, depth: d + 1 };
        layers.push(l);
        next.push(l);
      }
    queue = next;
  }
  return layers;
}

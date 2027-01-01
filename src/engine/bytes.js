// Petites briques communes : octets, texte, décompression. Aucune dépendance, marche dans Node et dans un navigateur.

export const latin1 = (b, s = 0, e = b.length) => {
  let out = '';
  for (let i = s; i < e; i += 8192)
    out += String.fromCharCode.apply(null, b.subarray(i, Math.min(e, i + 8192)));
  return out;
};
export const fromLatin1 = (s) => {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
};
export const u16 = (b, o) => b[o] | (b[o + 1] << 8);
export const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
export const u32be = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
export const startsWith = (b, ...sig) => sig.every((v, i) => b[i] === v);

export function indexOfBytes(b, needle, from = 0, to = b.length) {
  const n = typeof needle === 'string' ? fromLatin1(needle) : needle;
  outer: for (let i = b.indexOf(n[0], from); i !== -1 && i <= to - n.length; i = b.indexOf(n[0], i + 1)) {
    for (let j = 1; j < n.length; j++) if (b[i + j] !== n[j]) continue outer;
    return i;
  }
  return -1;
}

export function looksBinary(b) {
  const n = Math.min(b.length, 4096);
  if (startsWith(b, 0xff, 0xfe) || startsWith(b, 0xfe, 0xff)) return false;
  let bad = 0;
  for (let i = 0; i < n; i++) {
    const c = b[i];
    if (c === 0) return true;
    if (c < 7 || (c > 13 && c < 27)) bad++;
  }
  return n > 0 && bad / n > 0.1;
}

export function toText(b) {
  if (startsWith(b, 0xff, 0xfe)) return new TextDecoder('utf-16le').decode(b);
  if (startsWith(b, 0xfe, 0xff)) return new TextDecoder('utf-16be').decode(b);
  return new TextDecoder('utf-8').decode(b);
}

/** Part de caractères lisibles, pour savoir si un décodage a donné du vrai texte. */
export function printableRatio(s) {
  if (!s.length) return 0;
  const n = Math.min(s.length, 4000);
  let ok = 0;
  for (let i = 0; i < n; i++) {
    const c = s.charCodeAt(i);
    if ((c > 31 && c < 127) || c === 9 || c === 10 || c === 13) ok++;
  }
  return ok / n;
}

/** Décompresse en gardant ce qui a pu être lu si le flux est abîmé, avec un plafond contre les bombes de décompression. */
export async function inflate(bytes, format, max = 24e6) {
  const ds = new DecompressionStream(format);
  const w = ds.writable.getWriter();
  const r = ds.readable.getReader();
  w.write(bytes).catch(() => {});
  w.close().catch(() => {});
  const parts = [];
  let n = 0;
  let error = null;
  let truncated = false;
  try {
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      parts.push(value);
      n += value.length;
      if (n >= max) {
        truncated = true;
        r.cancel().catch(() => {});
        break;
      }
    }
  } catch (e) {
    error = e;
  }
  if (error && !n) throw error;
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  out.truncated = truncated || !!error;
  return out;
}

export async function inflateAny(b, max) {
  if (startsWith(b, 0x1f, 0x8b)) return inflate(b, 'gzip', max);
  if (b[0] === 0x78 && ((b[0] << 8) | b[1]) % 31 === 0) return inflate(b, 'deflate', max);
  return null;
}

export async function sha256(b) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  return [...h].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Empreinte 40 bits d'un nom (cyrb53 tronqué) : sert à embarquer 200 000 noms piégés dans peu de place. */
export function nameHash(str) {
  let h1 = 0xdeadbeef,
    h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 24) * 4294967296 + (h1 >>> 0);
}

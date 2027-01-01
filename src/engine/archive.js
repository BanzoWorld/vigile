// Lecteurs d'archives : ZIP (et dérivés), TAR, ASAR. On lit l'index et les octets, on n'extrait jamais rien sur le disque.
import { u16, u32, latin1, inflate, startsWith, toText } from './bytes.js';

export const isZip = (b) => startsWith(b, 0x50, 0x4b, 3, 4) || startsWith(b, 0x50, 0x4b, 5, 6);

/** Lit l'index d'un ZIP via une fonction read(début, fin), ce qui permet de ne télécharger que des morceaux. */
export async function zipIndex(read, size) {
  const tailLen = Math.min(size, 66000);
  const tail = await read(size - tailLen, size);
  let e = -1;
  for (let i = tail.length - 22; i >= 0; i--)
    if (tail[i] === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 5 && tail[i + 3] === 6) {
      e = i;
      break;
    }
  if (e < 0) throw new Error('index ZIP introuvable');
  let n = u16(tail, e + 10),
    cdSize = u32(tail, e + 12),
    cdOff = u32(tail, e + 16);
  if (cdOff === 0xffffffff || n === 0xffff || cdSize === 0xffffffff) {
    const loc = e - 20;
    if (loc >= 0 && u32(tail, loc) === 0x07064b50) {
      const off64 = u32(tail, loc + 8) + u32(tail, loc + 12) * 4294967296;
      const z = await read(off64, off64 + 56);
      n = u32(z, 32);
      cdSize = u32(z, 40) + u32(z, 44) * 4294967296;
      cdOff = u32(z, 48) + u32(z, 52) * 4294967296;
    }
  }
  // Un exécutable peut avoir une archive collée derrière : on recale le décalage.
  const eocdAbs = size - tailLen + e;
  let shift = 0;
  if (cdOff + cdSize < eocdAbs && u32(tail, Math.max(0, e - 20)) !== 0x07064b50)
    shift = eocdAbs - cdSize - cdOff;
  const cd = await read(cdOff + shift, cdOff + shift + cdSize);
  const out = [];
  let p = 0;
  while (p + 46 <= cd.length && u32(cd, p) === 0x02014b50 && out.length < 60000) {
    const nl = u16(cd, p + 28),
      xl = u16(cd, p + 30),
      cl = u16(cd, p + 32);
    const nameB = cd.subarray(p + 46, p + 46 + nl);
    const f = {
      path: (u16(cd, p + 8) & 0x800 ? toText(nameB) : latin1(nameB)).replace(/\\/g, '/'),
      flags: u16(cd, p + 8),
      method: u16(cd, p + 10),
      csize: u32(cd, p + 20),
      size: u32(cd, p + 24),
      off: u32(cd, p + 42),
    };
    let q = p + 46 + nl;
    const xe = q + xl;
    while (q + 4 <= xe) {
      const id = u16(cd, q),
        sz = u16(cd, q + 2);
      if (id === 1) {
        let r = q + 4;
        for (const k of ['size', 'csize', 'off'])
          if (f[k] === 0xffffffff) {
            f[k] = u32(cd, r) + u32(cd, r + 4) * 4294967296;
            r += 8;
          }
      }
      q += 4 + sz;
    }
    f.off += shift;
    f.encrypted = !!(f.flags & 1);
    f.dir = f.path.endsWith('/');
    out.push(f);
    p += 46 + nl + xl + cl;
  }
  return out;
}

export async function zipRead(read, f, max = 24e6) {
  const h = await read(f.off, f.off + 30);
  const s = f.off + 30 + u16(h, 26) + u16(h, 28);
  const raw = await read(s, s + Math.min(f.csize, max));
  if (f.method === 0) return raw;
  if (f.method === 8) return inflate(raw, 'deflate-raw', max);
  throw new Error('compression non gérée');
}

export const memReader = (b) => async (s, e) => b.subarray(s, e);

export async function zipFiles(b) {
  const read = memReader(b);
  return (await zipIndex(read, b.length))
    .filter((f) => !f.dir)
    .map((f) => ({
      path: f.path,
      size: f.size,
      encrypted: f.encrypted,
      read: (max) => zipRead(read, f, max),
    }));
}

export function tarFiles(b) {
  const out = [];
  let p = 0,
    longName = null;
  const str = (o, n) => {
    let e = o;
    while (e < o + n && b[e]) e++;
    return toText(b.subarray(o, e));
  };
  while (p + 512 <= b.length && b[p]) {
    const size = parseInt(str(p + 124, 12).trim() || '0', 8) || 0;
    const type = String.fromCharCode(b[p + 156]);
    let name = str(p, 100);
    const prefix = latin1(b, p + 257, p + 262) === 'ustar' ? str(p + 345, 155) : '';
    if (prefix && !/^\d+$/.test(prefix.trim())) name = prefix + '/' + name;
    const s = p + 512;
    if (type === 'L') longName = toText(b.subarray(s, s + size)).replace(/\0+$/, '');
    else if (type === 'x') {
      const m = /\d+ path=([^\n]+)\n/.exec(toText(b.subarray(s, s + size)));
      if (m) longName = m[1];
    } else {
      if (type === '0' || type === '\0' || type === '7')
        out.push({
          path: longName || name,
          size,
          read: async (max = Infinity) => b.subarray(s, s + Math.min(size, max)),
        });
      longName = null;
    }
    p = s + Math.ceil(size / 512) * 512;
  }
  return out;
}

export function asarFiles(b) {
  const hs = u32(b, 12);
  const base = 8 + u32(b, 4);
  const head = JSON.parse(toText(b.subarray(16, 16 + hs)));
  const out = [];
  (function walk(n, pre) {
    for (const [k, v] of Object.entries(n.files || {})) {
      if (v.files) walk(v, pre + k + '/');
      else if (v.offset !== undefined) {
        const o = base + Number(v.offset);
        out.push({
          path: pre + k,
          size: v.size,
          read: async (max = Infinity) => b.subarray(o, o + Math.min(v.size, max)),
        });
      }
    }
  })(head, '');
  return out;
}

/** Enlève le dossier racine commun (« repo-main/ », « package/ »). */
export function stripRoot(files) {
  if (!files.length) return files;
  const i = files[0].path.indexOf('/');
  if (i < 0) return files;
  const root = files[0].path.slice(0, i + 1);
  return files.every((f) => f.path.startsWith(root))
    ? files.map((f) => ({ ...f, path: f.path.slice(root.length) }))
    : files;
}

// Regarde dans les fichiers binaires : type réel, signature, compression suspecte, textes lisibles, scripts Python emballés.
import { latin1, u16, u32, u32be, startsWith, indexOfBytes, inflate } from './bytes.js';

export function sniff(b) {
  if (startsWith(b, 0x4d, 0x5a)) {
    const pe = u32(b, 0x3c);
    if (pe + 4 < b.length && latin1(b, pe, pe + 4) === 'PE\0\0') return 'exe';
    return b.length > 64 && b[2] < 0x90 && b[3] < 4 ? 'exe' : null;
  }
  if (startsWith(b, 0x7f, 0x45, 0x4c, 0x46)) return 'elf';
  const m = u32be(b, 0);
  if (m === 0xfeedface || m === 0xfeedfacf || m === 0xcffaedfe || m === 0xcefaedfe) return 'macho';
  if (m === 0xcafebabe) return u32be(b, 4) < 20 ? 'macho' : 'class';
  if (startsWith(b, 0x50, 0x4b, 3, 4)) return 'zip';
  if (startsWith(b, 0x37, 0x7a, 0xbc, 0xaf)) return '7z';
  if (latin1(b, 0, 4) === 'Rar!') return 'rar';
  if (startsWith(b, 0x1f, 0x8b)) return 'gz';
  if (startsWith(b, 0xd0, 0xcf, 0x11, 0xe0)) return 'ole';
  if (startsWith(b, 0x4c, 0, 0, 0, 1, 0x14, 2, 0)) return 'lnk';
  if (startsWith(b, 0x1b, 0x4c, 0x4a)) return 'luajit';
  if (startsWith(b, 0x1b, 0x4c, 0x75, 0x61)) return 'luac';
  if (latin1(b, 0, 4) === 'GGUF') return 'gguf';
  if (latin1(b, 257, 262) === 'ustar') return 'tar';
  if (startsWith(b, 0x89, 0x48, 0x44, 0x46)) return 'hdf5';
  return null;
}

/** Textes lisibles (ASCII et UTF-16) d'un binaire. */
export function strings(b, min = 6, max = 4e6) {
  const out = [];
  let n = 0;
  let s = -1;
  for (let i = 0; i <= b.length && n < max; i++) {
    const c = b[i];
    if (c > 31 && c < 127) {
      if (s < 0) s = i;
    } else {
      if (s >= 0 && i - s >= min) {
        const t = latin1(b, s, i);
        out.push(t);
        n += t.length;
      }
      s = -1;
    }
  }
  s = -1;
  for (let i = 0; i + 1 <= b.length && n < max; i += 1) {
    if (b[i] > 31 && b[i] < 127 && b[i + 1] === 0) {
      if (s < 0) s = i;
      i++;
      continue;
    }
    if (s >= 0) {
      if ((i - s) / 2 >= min) {
        let t = '';
        for (let j = s; j < i; j += 2) t += String.fromCharCode(b[j]);
        out.push(t);
        n += t.length;
      }
      s = -1;
    }
  }
  return out.join('\n');
}

export function entropy(b, s = 0, e = b.length) {
  const f = new Uint32Array(256);
  for (let i = s; i < e; i++) f[b[i]]++;
  let h = 0;
  const n = e - s;
  if (!n) return 0;
  for (const c of f)
    if (c) {
      const p = c / n;
      h -= p * Math.log2(p);
    }
  return h;
}

export function readPE(b) {
  const pe = u32(b, 0x3c);
  if (latin1(b, pe, pe + 4) !== 'PE\0\0') return null;
  const ns = u16(b, pe + 6),
    os = u16(b, pe + 20),
    opt = pe + 24,
    plus = u16(b, opt) === 0x20b;
  const dir = opt + (plus ? 112 : 96);
  const r = { sections: [], dll: !!(u16(b, pe + 22) & 0x2000) };
  r.signed = u32(b, dir + 36) > 0;
  r.dotnet = u32(b, dir + 14 * 8) > 0;
  let end = 0;
  for (let i = 0; i < Math.min(ns, 40); i++) {
    const o = opt + os + i * 40;
    const sz = u32(b, o + 16),
      ptr = u32(b, o + 20);
    const name = latin1(b, o, o + 8).replace(/\0.*$/, '');
    r.sections.push({
      name,
      size: sz,
      entropy: sz > 2048 && ptr + sz <= b.length ? entropy(b, ptr, ptr + sz) : 0,
    });
    end = Math.max(end, ptr + sz);
  }
  const names = r.sections.map((s) => s.name).join(' ');
  r.packer = /UPX[01]/.test(names)
    ? 'UPX'
    : /\.themida|\.winlice/i.test(names)
      ? 'Themida'
      : /\.vmp\d/i.test(names)
        ? 'VMProtect'
        : /\.enigma/i.test(names)
          ? 'Enigma'
          : /\.MPRESS/i.test(names)
            ? 'MPRESS'
            : null;
  return r;
}

const MEI = [0x4d, 0x45, 0x49, 0x0c, 0x0b, 0x0a, 0x0b, 0x0e];
/** Ouvre un .exe fabriqué avec PyInstaller et sort les textes des scripts Python principaux. */
export async function pyInstaller(b) {
  let c = -1;
  for (let i = Math.max(0, b.length - 20000); ;) {
    const k = indexOfBytes(b, MEI, i);
    if (k < 0) break;
    c = k;
    i = k + 1;
  }
  if (c < 0) return null;
  const len = u32be(b, c + 8),
    toc = u32be(b, c + 12),
    tl = u32be(b, c + 16);
  const cook = b.length - c >= 88 ? 88 : 24;
  const base = c + cook - len;
  if (base < 0) return { scripts: [] };
  const scripts = [];
  let p = base + toc;
  const e = p + tl;
  let guard = 0;
  while (p + 18 <= e && guard++ < 5000) {
    const sz = u32be(b, p);
    if (sz < 18) break;
    const off = u32be(b, p + 4),
      cl = u32be(b, p + 8),
      z = b[p + 16],
      ty = String.fromCharCode(b[p + 17]);
    const name = latin1(b, p + 18, p + sz).replace(/\0+$/, '');
    if (ty === 's' && !/^pyi(?:boot|_rth|mod)/.test(name)) {
      let d = b.subarray(base + off, base + off + cl);
      if (z) d = await inflate(d, 'deflate').catch(() => new Uint8Array());
      scripts.push({ name, text: strings(d, 4) });
    }
    p += sz;
  }
  return { scripts };
}

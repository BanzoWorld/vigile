// Dossier, .zip, .tgz, .whl… présents sur le disque (Node uniquement pour les dossiers).
import { isZip, zipFiles, tarFiles, stripRoot } from '../engine/archive.js';
import { inflate } from '../engine/bytes.js';

export async function openArchive(bytes, name) {
  let files;
  if (isZip(bytes)) files = await zipFiles(bytes);
  else if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const t = await inflate(bytes, 'gzip', 600e6);
    files = tarFiles(t);
    if (!files.length) throw new Error('archive vide ou illisible');
  } else
    files = [
      {
        path: name,
        size: bytes.length,
        read: async (m = Infinity) => bytes.subarray(0, Math.min(m, bytes.length)),
      },
    ];
  return { kind: 'fichier', name, files: files.length > 1 ? stripRoot(files) : files };
}
export async function openFolder(dir) {
  const { readdir, stat, open, readFile } = await import('node:fs/promises');
  const { join, basename, resolve } = await import('node:path');
  const files = [];
  for (const e of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const full = join(e.parentPath, e.name);
    const path = full.slice(join(dir, '/').length).replace(/\\/g, '/');
    if (/(?:^|\/)\.git\//.test(path)) continue;
    const range = async (s, t) => {
      const h = await open(full);
      try {
        const b = Buffer.alloc(t - s);
        const { bytesRead } = await h.read(b, 0, t - s, s);
        return new Uint8Array(b.buffer, b.byteOffset, bytesRead);
      } finally {
        await h.close();
      }
    };
    const size = (await stat(full)).size;
    files.push({
      path,
      size,
      range,
      read: async (m = Infinity) => (m < size ? range(0, m) : new Uint8Array(await readFile(full))),
    });
  }
  return { kind: 'dossier', name: basename(resolve(dir)), files };
}

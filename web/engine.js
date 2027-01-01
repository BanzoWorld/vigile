// Tourne dans un fil séparé pour ne jamais figer la fenêtre. Reste ouvert après l'analyse pour servir les fichiers à l'inspecteur.
import { msg, num } from '../src/i18n/index.js';
import { analyze } from '../src/engine/analyze.js';
import { loadThreats } from '../src/engine/deps.js';
import { unb64 } from '../src/engine/decode.js';
import { openArchive } from '../src/sources/local.js';
import { openRemote } from '../src/sources/remote.js';
import { looksBinary, toText, sha256 } from '../src/engine/bytes.js';
import { sniff } from '../src/engine/binary.js';

const post = (type, o) => self.postMessage({ type, ...o });
const keep = new Map();
let bundle = null;
let split = { path: null, lines: [] };
let buf = [],
  last = 0;
const flush = () => {
  if (buf.length) post('log', { rows: buf });
  buf = [];
  last = Date.now();
};
const log = (l, m) => {
  buf.push({ t: Date.now(), l, m: typeof m === 'string' ? m.slice(0, 600) : m });
  if (Date.now() - last > 80) flush();
};

/** Coupe les lignes interminables (code compressé) autour de l'endroit signalé. */
export function clip(s, col = 0, max = 400) {
  if (s.length <= max) return { s, a: 0 };
  const a = Math.max(0, Math.min(col - 80, s.length - max));
  return { s: s.slice(a, a + max), a, b: s.length - a - max };
}
function hex(b) {
  const out = [];
  for (let i = 0; i < b.length; i += 16) {
    const r = [...b.subarray(i, i + 16)];
    out.push({
      n: i.toString(16).padStart(6, '0'),
      s:
        r
          .map((x) => x.toString(16).padStart(2, '0'))
          .join(' ')
          .padEnd(49) + r.map((x) => (x > 31 && x < 127 ? String.fromCharCode(x) : '.')).join(''),
    });
  }
  return out;
}

async function view({ path, line, from, marks = {}, req }) {
  const N = 500;
  let t = keep.get(path);
  if (t === undefined) {
    const f = bundle?.files.find((x) => x.path === path);
    if (!f)
      return post('file', {
        req,
        path,
        msg: 'Ce fichier se trouve dans une archive ou un programme : son contenu brut n’est pas affiché.',
      });
    if (f.encrypted)
      return post('file', { req, path, msg: 'Fichier verrouillé par un mot de passe : contenu illisible.' });
    try {
      const big = f.size > 2e6;
      const b = big
        ? f.range
          ? await f.range(0, 512)
          : (await f.read(512)).subarray(0, 512)
        : await f.read(4e6);
      if (big || looksBinary(b) || sniff(b))
        return post('file', {
          req,
          path,
          size: f.size,
          kind: sniff(b),
          hash: big ? null : await sha256(b),
          hex: hex(b.subarray(0, 512)),
        });
      t = toText(b);
    } catch (e) {
      return post('file', { req, path, msg: msg`Lecture impossible : ${e.text ?? e.message}` });
    }
  }
  if (split.path !== path) split = { path, lines: t.split('\n') };
  const L = split.lines;
  const a = Math.max(0, Math.min(from ?? (line ? line - 1 - 60 : 0), L.length - 1));
  const rows = [];
  for (let i = a; i < Math.min(L.length, a + N); i++) {
    const c = clip(L[i].replace(/\r$/, ''), marks[i + 1] || 0, marks[i + 1] !== undefined ? 900 : 400);
    rows.push({ n: i + 1, s: c.s, a: c.a, b: c.b });
  }
  post('file', { req, path, total: L.length, size: t.length, rows });
}

// Application de bureau : c'est le noyau qui télécharge, la page n'a aucun accès à internet.
const waiting = new Map();
let netId = 0;
function useKernel() {
  self.fetch = (url, o = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++netId, { resolve, reject });
      post('net', { id: netId, url: String(url), range: o.headers?.Range || null });
    });
}
function netReply({ id, buf, error }) {
  const w = waiting.get(id);
  waiting.delete(id);
  if (!w) return;
  if (error) return w.reject(new Error(error));
  const size = new DataView(buf).getUint32(0, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size)));
  const headers = new Headers();
  for (const [k, v] of Object.entries(meta.headers)) if (v) headers.set(k, v);
  const body = [204, 304].includes(meta.status) ? null : new Uint8Array(buf, 4 + size);
  const r = new Response(body, { status: meta.status, headers });
  Object.defineProperty(r, 'url', { value: meta.url });
  w.resolve(r);
}

self.onmessage = async ({ data: m }) => {
  if (m.type === 'net') return netReply(m);
  if (m.type === 'open') return view(m);
  let t = 0;
  const start = Date.now();
  if (m.kernel) useKernel();
  try {
    if (m.threats) loadThreats(unb64(m.threats.b64.trim()), m.threats.date);
    else if (!self.location.protocol.startsWith('blob')) {
      const r = await fetch('threats.bin').catch(() => null);
      if (r?.ok) {
        const d = await fetch('threats.json')
          .then((x) => x.json())
          .catch(() => null);
        loadThreats(new Uint8Array(await r.arrayBuffer()), d?.date);
      }
    }
    log('info', msg`ouverture : ${m.buffer ? m.name : m.target.url}`);
    bundle = m.buffer
      ? await openArchive(new Uint8Array(m.buffer), m.name)
      : await openRemote(m.target, {
          direct: m.direct,
          step: (text) => {
            log('info', text);
            post('step', { text });
          },
          onBytes: (n) => {
            const x = Date.now();
            if (x - t > 120) {
              t = x;
              post('bytes', { n });
            }
          },
        });
    log(
      'info',
      msg`${bundle.files.length} fichiers trouvés${bundle.version ? [', version ', bundle.version] : ''}`,
    );
    if (bundle.partial)
      log(
        'warn',
        msg`projet très gros : ${bundle.partial.seen} fichiers retenus sur ${bundle.partial.total}`,
      );
    const report = await analyze(bundle, {
      keep,
      log,
      parallel: m.buffer || m.direct ? 4 : 10,
      onProgress: (done, total, path, step = 'lecture') => {
        const x = Date.now();
        if (x - t > 60) {
          t = x;
          post('progress', { done, total, path, step });
        }
      },
    });
    report.ms = Date.now() - start;
    log(
      report.verdict === 'danger' ? 'err' : report.verdict === 'rien' ? 'info' : 'warn',
      msg`terminé en ${num(report.ms / 1000, 2)} s : ${{ danger: 'danger', prudence: 'prudence', incomplet: 'analyse incomplète', rien: 'rien de louche trouvé' }[report.verdict]}`,
    );
    flush();
    post('done', { report });
  } catch (e) {
    const message = e.code
      ? (e.text ?? e.message)
      : /ZIP|archive/i.test(e.message)
        ? 'Ce fichier est abîmé ou n’est pas une archive que je sais ouvrir.'
        : 'L’analyse a échoué. Essaie avec le ZIP du projet.';
    log('err', message);
    flush();
    post('error', { code: e.code || 'interne', message });
  }
};

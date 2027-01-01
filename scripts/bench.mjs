// Mesure sur de vrais échantillons. Usage : node scripts/bench.mjs <dossier mal|ben> [moitie:0|1|all] [motif]
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { join } from 'node:path';
import { nameHash } from '../src/engine/bytes.js';
import { analyze } from '../src/engine/analyze.js';
import { openArchive, openFolder } from '../src/sources/local.js';
const LIMIT = 25000;
if (!isMainThread) {
  parentPort.on('message', async ({ p, n }) => {
    const t = Date.now();
    try {
      const b = statSync(p).isDirectory()
        ? await openFolder(p)
        : await openArchive(new Uint8Array(readFileSync(p)), n);
      b.files = b.files.filter((f) => !/package_info-[^/]*\.json$|metadata\.json$/.test(f.path));
      b.files.forEach((f) => {
        f.path = f.path.replace(/^tmp\/[^/]+\/(?:[^/]+\/)?(?:package\/)?/, '');
      });
      const r = await analyze(b, {});
      parentPort.postMessage({
        n,
        v: r.verdict,
        s: r.score,
        ms: Date.now() - t,
        files: r.stats.files,
        f: r.findings
          .filter((f) => f.sev !== 'info')
          .map((f) => ({
            id: f.id,
            sev: f.sev,
            p: f.places[0].path,
            l: f.places[0].line,
            c: f.places[0].code.slice(0, 200),
            a: !!f.auto,
          })),
      });
    } catch (e) {
      parentPort.postMessage({ n, v: 'erreur', e: String(e.stack).slice(0, 300), f: [] });
    }
  });
} else {
  const [dir, half = 'all', pat = ''] = process.argv.slice(2);
  const q = readdirSync(dir).filter(
    (n) =>
      n.includes(pat) &&
      (half === 'all' ||
        (half.includes('/')
          ? nameHash(n) % Number(half.split('/')[1]) === Number(half.split('/')[0])
          : nameHash(n) % 2 === Number(half))),
  );
  const out = [];
  const total = q.length;
  await new Promise((res) => {
    let live = 4;
    const spawn = () => {
      const w = new Worker(new URL(import.meta.url));
      let cur, timer;
      const next = () => {
        clearTimeout(timer);
        cur = q.shift();
        if (!cur) {
          w.terminate();
          if (!--live) res();
          return;
        }
        timer = setTimeout(() => {
          out.push({ n: cur, v: 'lent', f: [] });
          w.terminate();
          spawn();
        }, LIMIT);
        w.postMessage({ p: join(dir, cur), n: cur });
      };
      w.on('message', (m) => {
        out.push(m);
        next();
      });
      w.on('error', (e) => {
        clearTimeout(timer);
        out.push({ n: cur, v: 'erreur', e: String(e), f: [] });
        spawn();
      });
      next();
    };
    for (let i = 0; i < 4; i++) spawn();
  });
  const by = {};
  for (const r of out) {
    const k = r.n
      .split('~')
      .slice(0, r.n.split('~').length > 2 ? 2 : 1)
      .join('/');
    by[k] ||= { total: 0, danger: 0, prudence: 0, rien: 0, lent: 0, erreur: 0 };
    by[k].total++;
    by[k][r.v]++;
  }
  console.table(by);
  console.log(
    total,
    'éléments, durée médiane',
    out.map((r) => r.ms || 0).sort((a, b) => a - b)[out.length >> 1],
    'ms',
  );
  writeFileSync(process.env.OUT || 'bench.json', JSON.stringify(out));
}

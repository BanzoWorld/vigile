// Fabrique src/data/threats.bin à partir de la base publique OpenSSF (à relancer de temps en temps) :
//   git clone --depth 1 https://github.com/ossf/malicious-packages
//   node scripts/build-threats.mjs malicious-packages && npm run build
// Le fichier ne contient que des empreintes de noms, aucun code.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { nameHash } from '../src/engine/bytes.js';
import { canon } from '../src/engine/deps.js';
const [base] = process.argv.slice(2);
if (!base) {
  console.error('Indique le dossier de malicious-packages.');
  process.exit(1);
}
const S = [new Set(), new Set(), new Set()];
for (const eco of ['npm', 'pypi'])
  for (const f of readdirSync(join(base, 'osv/malicious', eco), { recursive: true })) {
    if (!/MAL-[^/\\]*\.json$/.test(f)) continue;
    const o = JSON.parse(readFileSync(join(base, 'osv/malicious', eco, f), 'utf8'));
    if (o.withdrawn) continue;
    const spam = /tea\.xyz/.test((o.details || '') + (o.summary || ''));
    for (const a of o.affected || []) {
      if (!a.package) continue;
      const k = `${eco}:${canon(eco, a.package.name)}`;
      const whole = (a.ranges || []).some((r) => r.events?.length === 1 && r.events[0].introduced === '0');
      if (whole) S[spam ? 1 : 0].add(nameHash(k));
      else for (const v of a.versions || []) S[2].add(nameHash(`${k}@${v}`));
    }
  }
const lists = S.map((s) => [...s].sort((a, b) => a - b));
const buf = Buffer.alloc(12 + lists.reduce((n, a) => n + a.length * 5, 0));
let o = 12;
lists.forEach((a, i) => {
  buf.writeUInt32LE(a.length, i * 4);
  for (const h of a) {
    buf.writeUIntBE(h, o, 5);
    o += 5;
  }
});
mkdirSync(new URL('../src/data/', import.meta.url), { recursive: true });
writeFileSync(new URL('../src/data/threats.bin', import.meta.url), buf);
writeFileSync(
  new URL('../src/data/threats.json', import.meta.url),
  JSON.stringify({ date: new Date().toISOString().slice(0, 10) }) + '\n',
);
console.log(
  `${lists[0].length} paquets piégés, ${lists[1].length} faux paquets, ${lists[2].length} versions piratées : ${Math.round(buf.length / 1024)} Ko`,
);

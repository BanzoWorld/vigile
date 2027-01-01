#!/usr/bin/env node
// vigile <lien | auteur/projet | npm:paquet | pypi:paquet | dossier | archive> [--json]
import { existsSync, statSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { analyze } from '../src/engine/analyze.js';
import { loadThreats } from '../src/engine/deps.js';
import { openArchive, openFolder } from '../src/sources/local.js';
import { parseTarget } from '../src/sources/target.js';
import { openRemote } from '../src/sources/remote.js';

const args = process.argv.slice(2);
const json = args.includes('--json');
const what = args.filter((a) => !a.startsWith('--')).join(' ');
const tty = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (n, s) => (tty ? `\x1b[${n}m${s}\x1b[0m` : s);
// Un projet piégé pourrait glisser des codes de contrôle dans ses noms de fichiers pour maquiller l'affichage.
const safe = (s) =>
  String(s).replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '·');
if (!what) {
  console.log(
    'Utilisation : vigile <lien GitHub / Hugging Face / npm / PyPI | dossier | archive.zip> [--json]\nCode de sortie : 0 rien de louche, 1 prudence, 2 danger, 3 erreur',
  );
  process.exit(3);
}
try {
  const t = new URL('../src/data/threats.bin', import.meta.url);
  if (existsSync(t))
    loadThreats(new Uint8Array(readFileSync(t)), statSync(t).mtime.toISOString().slice(0, 10));
} catch {
  /* base facultative */
}
try {
  const say = (s) => process.stderr.isTTY && process.stderr.write(`\r\x1b[K${safe(s).slice(0, 100)}`);
  let b;
  if (existsSync(what))
    b = statSync(what).isDirectory()
      ? await openFolder(what)
      : await openArchive(new Uint8Array(readFileSync(what)), basename(what));
  else {
    const t = parseTarget(what);
    if (!t) throw new Error('Je ne comprends pas cette adresse.');
    b = await openRemote(t, { direct: true, step: say });
  }
  const r = await analyze(b, {
    onProgress: (a, n, p, s) =>
      a % 25 ? 0 : say(`${s === 'analyse' ? 'Analyse' : 'Lecture'} ${a}/${n} ${p}`),
  });
  say('');
  if (json) console.log(JSON.stringify(r, null, 2));
  else {
    const V = {
      danger: c('1;41;97', ' DANGER : ne l’installe pas '),
      prudence: c('1;43;30', ' PRUDENCE : lis ce qui suit avant d’installer '),
      rien: c('1;44;97', ' RIEN DE LOUCHE TROUVÉ '),
      incomplet: c('1;43;30', ' SCAN INCOMPLET : je n’ai pas pu tout regarder '),
    };
    console.log(
      `\n${V[r.verdict]}  ${c(1, safe(r.target.name))}${r.target.version ? ' ' + safe(r.target.version) : ''}\n${r.stats.files} fichiers, ${r.stats.layers} couches cachées décodées, ${r.stats.binaries} programmes compilés\n`,
    );
    for (const f of r.findings.filter((x) => x.sev !== 'info' || r.verdict === 'rien').slice(0, 20)) {
      const p = f.places[0];
      console.log(
        `${{ critique: c('1;31', '● Critique'), eleve: c('1;33', '● Sérieux'), moyen: c(36, '○ À vérifier'), info: c(2, '· Info') }[f.sev]}  ${c(1, f.title)}${f.auto ? c(35, `  [se lance ${f.auto.when}]`) : ''}\n  ${safe(f.why)}`,
      );
      if (p.path)
        console.log(
          c(
            2,
            `  ${safe(p.path)}${p.line ? ':' + p.line : ''}${f.more ? ` (et ${f.more} autres endroits)` : ''}${p.decoded ? `  décodé depuis ${p.decoded.join(' → ')}` : ''}`,
          ),
        );
      if (p.code) console.log(c(2, '  │ ') + safe(p.code).slice(0, 200).replace(/\n/g, '\n  │ '));
      if (f.link) console.log(c(2, '  ' + f.link.url));
      console.log();
    }
    const lim = [];
    if (b.noMeta) lim.push('la réputation du projet n’a pas pu être vérifiée');
    if (!r.threats) lim.push('la base des paquets piégés n’est pas chargée');
    if (r.stats.unread.length) lim.push(`${r.stats.unread.length} fichier(s) illisible(s) ou trop lourd(s)`);
    if (lim.length) console.log(c(33, 'Limites de ce scan : ' + lim.join(' ; ') + '.'));
    console.log(c(2, 'Aucun outil ne peut garantir qu’un projet est sûr à 100 %.'));
  }
  process.exitCode = r.rank;
} catch (e) {
  process.stderr.write('\r\x1b[K');
  console.error('Erreur : ' + safe(e.message));
  process.exitCode = 3;
}

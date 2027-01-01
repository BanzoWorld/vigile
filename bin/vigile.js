#!/usr/bin/env node
// vigile <lien | auteur/projet | npm:paquet | pypi:paquet | dossier | archive> [--json]
import { existsSync, statSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { analyze } from '../src/engine/analyze.js';
import { loadThreats } from '../src/engine/deps.js';
import { openArchive, openFolder } from '../src/sources/local.js';
import { parseTarget } from '../src/sources/target.js';
import { msg, tr, list, inLanguage } from '../src/i18n/index.js';
import { openRemote } from '../src/sources/remote.js';

const args = process.argv.slice(2);
const json = args.includes('--json');
const at = args.indexOf('--lang');
const asked = at >= 0 ? args.splice(at, 2)[1] : '';
const system = process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale;
const lang = asked === 'fr' || asked === 'en' ? asked : /^fr/i.test(system) ? 'fr' : 'en';
const t = (x) => tr(x, lang);
const what = args.filter((a) => !a.startsWith('--')).join(' ');
const tty = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (n, s) => (tty ? `\x1b[${n}m${s}\x1b[0m` : s);
// Un projet piégé pourrait glisser des codes de contrôle dans ses noms de fichiers pour maquiller l'affichage.
const safe = (s) =>
  String(s).replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '·');
if (!what) {
  console.log(
    t(
      'Utilisation : vigile <lien GitHub / Hugging Face / npm / PyPI | dossier | archive.zip> [--json] [--lang fr|en]\nCode de sortie : 0 rien de louche, 1 prudence ou incomplet, 2 danger, 3 erreur',
    ),
  );
  process.exit(3);
}
try {
  const data = (f) => readFileSync(new URL(`../src/data/${f}`, import.meta.url));
  loadThreats(new Uint8Array(data('threats.bin')), JSON.parse(data('threats.json')).date);
} catch {
  /* base facultative */
}
try {
  const say = (s) => process.stderr.isTTY && process.stderr.write(`\r\x1b[K${safe(t(s)).slice(0, 100)}`);
  let b;
  if (existsSync(what))
    b = statSync(what).isDirectory()
      ? await openFolder(what)
      : await openArchive(new Uint8Array(readFileSync(what)), basename(what));
  else {
    const g = parseTarget(what);
    if (!g) throw new Error('Je ne comprends pas cette adresse.');
    b = await openRemote(g, { direct: true, step: say });
  }
  const r = await analyze(b, {
    onProgress: (a, n, p, s) =>
      a % 25 ? 0 : say(`${t(s === 'analyse' ? 'Analyse' : 'Lecture')} ${a}/${n} ${p}`),
  });
  say('');
  if (json) console.log(JSON.stringify(inLanguage(r, lang), null, 2));
  else {
    const V = {
      danger: ['1;41;97', ' DANGER : ne l’installe pas '],
      prudence: ['1;43;30', ' PRUDENCE : lis ce qui suit avant d’installer '],
      rien: ['1;44;97', ' RIEN DE LOUCHE TROUVÉ '],
      incomplet: ['1;43;30', ' SCAN INCOMPLET : je n’ai pas pu tout regarder '],
    }[r.verdict];
    const LEVEL = {
      critique: ['1;31', '● Critique'],
      eleve: ['1;33', '● Sérieux'],
      moyen: [36, '○ À vérifier'],
      info: [2, '· Info'],
    };
    const s = r.stats;
    console.log(
      `\n${c(V[0], t(V[1]))}  ${c(1, safe(r.target.name))}${r.target.version ? ' ' + safe(r.target.version) : ''}`,
    );
    console.log(
      t(msg`${s.files} fichiers, ${s.layers} couches cachées décodées, ${s.binaries} programmes compilés`) +
        '\n',
    );
    for (const f of r.findings.filter((x) => x.sev !== 'info' || r.verdict === 'rien').slice(0, 20)) {
      const p = f.places[0];
      const when = f.auto ? c(35, t(msg`  [se lance ${f.auto.when}]`)) : '';
      console.log(
        `${c(LEVEL[f.sev][0], t(LEVEL[f.sev][1]))}  ${c(1, t(f.title))}${when}\n  ${safe(t(f.why))}`,
      );
      if (p.path) {
        const more = f.more ? t(msg` (et ${f.more} autres endroits)`) : '';
        const how = p.decoded ? t(msg`  décodé depuis ${list(p.decoded, ' → ')}`) : '';
        console.log(c(2, `  ${safe(p.path)}${p.line ? ':' + p.line : ''}${more}${how}`));
      }
      if (p.code) console.log(c(2, '  │ ') + safe(p.code).slice(0, 200).replace(/\n/g, '\n  │ '));
      if (f.link) console.log(c(2, '  ' + f.link.url));
      console.log();
    }
    const limits = [];
    if (b.noMeta) limits.push('la réputation du projet n’a pas pu être vérifiée');
    if (!r.threats) limits.push('la base des paquets piégés n’est pas chargée');
    if (s.unread.length) limits.push(msg`${s.unread.length} fichier(s) illisible(s) ou trop lourd(s)`);
    if (limits.length) console.log(c(33, t(msg`Limites de ce scan : ${list(limits, ' ; ')}.`)));
    console.log(c(2, t('Aucun outil ne peut garantir qu’un projet est sûr à 100 %.')));
  }
  process.exitCode = r.rank;
} catch (e) {
  process.stderr.write('\r\x1b[K');
  console.error(safe(t(msg`Erreur : ${e.text ?? e.message}`)));
  process.exitCode = 3;
}

// Chef d'orchestre : prend des fichiers, rend un verdict lisible. N'exécute jamais rien de ce qu'il lit.
import { msg, num, list } from '../i18n/index.js';
import { toText, looksBinary, latin1, sha256 } from './bytes.js';
import { isZip, zipFiles, zipIndex, zipRead, memReader, tarFiles, asarFiles } from './archive.js';
import { peel } from './decode.js';
import { scanSignals, maskComments, maskPatterns, langOf } from './signals.js';
import { findEntries, parseJSON } from './entries.js';
import { judge } from './verdicts.js';
import { disguise, obfuscation } from './disguise.js';
import { readLures, flattery, isSkill, CRACK } from './lures.js';
import { judgeDeps, threatInfo, lookup } from './deps.js';
import { scanPickles, looksPickle, judgeGlobal } from './pickle.js';
import { sniff, strings, readPE, pyInstaller } from './binary.js';
import { judgeReputation } from './reputation.js';

export const SEV = { critique: 3, eleve: 2, moyen: 1, info: 0 };
const SEVS = ['info', 'moyen', 'eleve', 'critique'];
const TESTY =
  /(?:^|\/)(?:tests?|__tests__|__mocks__|specs?|testdata|test_data|fixtures?|docs?|examples?|samples?|benchmarks?|e2e|cypress|playground|website|demos?|vendor|third_party|3rdparty)\/|[._-](?:test|spec)s?\.\w+$|(?:^|\/)test_[^/]+\.py$/i;
/** Vrais tests seulement : leurs alertes sont listées, mais ne décident pas seules du verdict. */
const TEST_FILE =
  /(?:^|\/)(?:tests?|__tests__|__mocks__|testdata|test_data|fixtures?)\/|[._-](?:test|spec)s?\.\w+$|(?:^|\/)test_[^/]+\.py$/i;
const MODEL = /\.(?:bin|pt|pth|ckpt|pkl|pickle|p|joblib|dill|pdparams|npy|npz|model|mar|t7|sav)$/i;
const SKIP =
  /\.(?:png|jpe?g|gif|webp|ico|bmp|svg|woff2?|ttf|otf|eot|mp[34]|wav|ogg|webm|mov|avi|pdf|safetensors|parquet|csv|tsv|lock|map|po|mo|snap|wasm|psd|ai|heic|avif|flac|npz|npy|onnx|tflite|msgpack|ot|gguf|arrow)$/i;
const ARCHIVE = /\.(?:zip|jar|whl|egg|xpi|crx|vsix|nupkg|apk|asar|docm|xlsm|pptm)$/i;
const EXE =
  /\.(?:exe|dll|scr|pif|com|msi|sys|node|so|dylib|lnk|iso|img|dmg|deb|rpm|apk|bin|dat|luac?|cpl|ocx)$/i;

function lineAt(text, at) {
  let n = 1;
  for (let i = text.indexOf('\n'); i !== -1 && i < at; i = text.indexOf('\n', i + 1)) n++;
  return n;
}
function excerpt(text, at, hit) {
  const a = text.lastIndexOf('\n', at - 1) + 1;
  let b = text.indexOf('\n', at);
  if (b < 0) b = text.length;
  if (b - a <= 220) return text.slice(a, b).trim();
  const s = Math.max(a, at - 50),
    e = Math.min(b, at + Math.max(150, (hit || '').length + 40));
  return (s > a ? '…' : '') + text.slice(s, e).trim() + (e < b ? '…' : '');
}

/** Analyse un texte (fichier ou commande) avec toutes ses couches cachées. */
async function scanText(raw, { path, lang, auto, inline }) {
  const big = raw.length > 40000;
  const text = lang === 'js' ? maskPatterns(maskComments(raw, lang)) : maskComments(raw, lang);
  const sig = scanSignals(text, lang);
  const layers = lang === 'md' || raw.length > 12e6 ? [] : await peel(text, lang);
  for (const l of layers)
    if (l.text) {
      l.sig = scanSignals(l.text, 'layer');
      if (l.text.length < 3e6)
        for (const [k, v] of l.sig) {
          const a = sig.get(k) || [];
          if (a.length < 60)
            sig.set(
              k,
              a.concat(v.slice(0, 5).map((x) => ({ at: l.whole ? x.at : l.at, hit: x.hit, layer: l }))),
            );
        }
    }
  const first = raw.slice(0, 200000);
  const lines = first.split('\n');
  const minified = first.length / lines.length > 300;
  const obf = lang === 'md' ? null : obfuscation(text, lang);
  return {
    found: [...judge(sig, { auto, lang, big, text, layers, obf, inline, minified }), ...disguise(raw, lang)],
    sig,
    layers,
    text,
  };
}

/**
 * @param bundle {kind, name, url, files:[{path,size,read,encrypted?}], meta?, skipped?}
 * @param opt {onProgress(fait,total,chemin), maxFile, log(niveau,message), keep: Map chemin → texte lu, pour l'inspecteur}
 */
export async function analyze(bundle, opt = {}) {
  const maxFile = opt.maxFile ?? 12e6;
  const findings = [];
  const stats = { files: 0, read: 0, bytes: 0, layers: 0, binaries: 0, unread: [], deps: 0 };
  const texts = new Map();
  const bins = [];
  const all = new Set(bundle.files.map((f) => f.path));
  const progress = opt.onProgress || (() => {});
  const log = opt.log || (() => {});
  const pre = opt.prefix || '';
  const t0 = Date.now();
  const secs = (x) => [num((Date.now() - x) / 1000, 2), ' s'];
  const state = new Map();
  const mark = (p, s) => state.set(p, s);
  const files = bundle.files.filter((f) => !/(?:^|\/)\.git\//.test(f.path));
  stats.files = files.length;
  const report = (f, path, src, extra = {}) => {
    let sev = SEV[f.sev];
    const quiet = (opt.quiet || TESTY.test(path)) && !extra.auto;
    if (quiet && !/^(?:modele|exe-cache|dep-)/.test(f.id)) sev = Math.max(0, sev - 2);
    if (quiet && sev === 0 && f.sev !== 'critique' && f.sev !== 'eleve') return;
    const layer = f.layer;
    const shown = layer?.text ? layer.text : src || '';
    const at = layer?.text ? Math.max(0, f.hit ? layer.text.indexOf(f.hit) : firstHit(layer)) : f.at || 0;
    if (sev > 0)
      log(
        sev > 2 ? 'err' : 'warn',
        msg`règle ${f.id} : ${f.title} (${pre}${extra.inside ? extra.inside + ' › ' : ''}${path}${src && !extra.noLine ? ':' + lineAt(src, f.at || 0) : ''})`,
      );
    const inTest = quiet && sev < 2 && (opt.inTest || TEST_FILE.test(path));
    findings.push({
      id: f.id,
      sev: SEVS[sev],
      test: inTest,
      title: inTest ? [f.title, ', dans un fichier de test'] : f.title,
      why:
        quiet && f.sev !== SEVS[sev]
          ? [f.why, ' (Trouvé dans un dossier de tests ou d’exemples : risque réduit.)']
          : f.why,
      path: extra.inside ? `${extra.inside} › ${path}` : path,
      line: src && !extra.noLine ? lineAt(src, f.at || 0) : null,
      col: src && !extra.noLine ? (f.at || 0) - (src.lastIndexOf('\n', (f.at || 0) - 1) + 1) : 0,
      code: shown ? excerpt(shown, at, f.hit) : '',
      decoded: layer?.text ? layer.how : null,
      auto: extra.auto ? { when: extra.auto.when, how: extra.auto.how } : null,
    });
  };
  const firstHit = (l) => {
    let m = Infinity;
    for (const [k, v] of l.sig || []) if (k !== 'exec.fichier' && k !== 'decode') m = Math.min(m, v[0].at);
    return m === Infinity ? 0 : m;
  };

  // 1. Lecture
  let done = 0;
  const load = async (f) => {
    const p = f.path;
    let lang = langOf(p);
    progress(++done, files.length, p);
    try {
      if (f.encrypted) {
        mark(p, 'verrouille');
        bins.push({ path: p, enc: true });
        return;
      }
      if (MODEL.test(p) && f.size > 200 && (!lang || (/\.pth$/i.test(p) && f.size > 4000))) {
        mark(p, 'modele');
        bins.push({ path: p, model: f });
        return;
      }
      if (SKIP.test(p) && !/\.(?:png|jpe?g|gif|ico|svg|woff2?|ttf|pdf|mp[34])$/i.test(p)) {
        mark(p, 'ignore');
        return;
      }
      if (SKIP.test(p)) {
        mark(p, 'entete');
        if (f.size > 30e6) {
          mark(p, 'ignore');
          return;
        }
        const h = f.range ? await f.range(0, 4096) : await f.read(4096);
        const k = sniff(h);
        if (k === 'exe' || k === 'elf' || k === 'macho') {
          mark(p, 'binaire');
          bins.push({ path: p, kind: k, mask: true, f });
        } else if (
          /\.(?:woff2?|ttf|png|jpe?g|gif|ico)$/i.test(p) &&
          h.length > 40 &&
          !looksBinary(h) &&
          !/^\s*<|^version https:\/\/git-lfs|^\.\.?\//.test(latin1(h, 0, 60))
        ) {
          const t = toText(await f.read(maxFile));
          texts.set(p, { t, lang: 'js', fake: true });
          opt.keep?.set(pre + p, t);
          mark(p, 'lu');
        }
        return;
      }
      if (f.size > (lang ? maxFile : 40e6)) {
        stats.unread.push(p);
        mark(p, 'illisible');
        log('warn', msg`non lu : ${pre}${p} (${Math.round(f.size / 1e6)} Mo, trop lourd)`);
        if (EXE.test(p)) bins.push({ path: p, tooBig: true });
        return;
      }
      if (!lang && !EXE.test(p) && !ARCHIVE.test(p) && f.size > 3e6) {
        const h = f.range ? await f.range(0, 4096) : await f.read(4096);
        const k = sniff(h);
        if (!k) {
          mark(p, 'entete');
          return;
        }
      }
      const b = await f.read(40e6);
      stats.read++;
      stats.bytes += b.length;
      mark(p, 'lu');
      log('detail', msg`lu ${pre}${p} (${b.length} o)`);
      const k = sniff(b);
      if (k) {
        mark(p, 'binaire');
        bins.push({ path: p, kind: k, bytes: b });
        return;
      }
      if (looksBinary(b)) {
        mark(p, 'binaire');
        if (b[0] === 0x80 && looksPickle(b)) bins.push({ path: p, model: { ...f, read: async () => b } });
        return;
      }
      let t = toText(b);
      if (lang === 'sh?' || !lang) {
        if (/^#!.*\b(?:ba|z|da|k)?sh\b/.test(t)) lang = 'sh';
        else if (/^#!.*python/.test(t)) lang = 'py';
        else if (/^#!.*node/.test(t)) lang = 'js';
        else if (/^#!/.test(t)) lang = 'sh';
        else if (t.length > 200 && /\b(?:eval|require|function|import os|exec)\b/.test(t) && !lang)
          lang = 'js';
        else return;
      }
      if (/\.ipynb$/i.test(p)) {
        const j = parseJSON(t);
        if (j?.cells)
          t = j.cells
            .filter((c) => c.cell_type === 'code')
            .map((c) => [].concat(c.source || []).join(''))
            .join('\n\n');
      }
      texts.set(p, { t, lang });
      opt.keep?.set(pre + p, t);
    } catch (e) {
      if (opt.debug) console.error(p, e);
      stats.unread.push(p);
      mark(p, 'illisible');
      log('warn', msg`non lu : ${pre}${p} (${e.text ?? e.message})`);
    }
  };
  const q = files.slice();
  await Promise.all(
    Array.from({ length: opt.parallel ?? 6 }, async () => {
      while (q.length) await load(q.shift());
    }),
  );

  if (!pre)
    log('info', msg`lecture terminée : ${stats.read} fichiers, ${num(stats.bytes / 1e6, 1)} Mo, ${secs(t0)}`);

  // 2. Ce qui part tout seul
  const plain = new Map([...texts].filter(([, v]) => v.t.length < 4e6).map(([k, v]) => [k, v.t]));
  const { auto, inline } = findEntries(plain, all);
  const autoruns = [
    ...new Map(
      inline.map((i) => [
        JSON.stringify(i.how) + i.text,
        { how: i.how, when: i.when, cmd: i.text.slice(0, 300), path: i.path },
      ]),
    ).values(),
  ];
  for (const a of autoruns)
    log(
      'info',
      msg`lancement automatique : ${a.how}, ${a.when} : ${a.cmd.replace(/\s+/g, ' ').slice(0, 120)}`,
    );
  for (const c of inline) {
    const r = await scanText(c.text, {
      path: c.path,
      lang: c.lang || 'sh',
      auto: { when: c.when, how: c.how, strong: true },
      inline: true,
    });
    for (const f of r.found)
      report({ ...f, at: c.at, hit: null, layer: f.layer }, c.path, plain.get(c.path), { auto: c });
    if (c.folderOpen)
      report(
        {
          id: 'vscode',
          sev: 'eleve',
          title: 'Lance une commande dès que tu ouvres le dossier',
          why: 'Ouvrir ce projet dans VS Code suffit à exécuter une commande, sans que tu cliques sur rien. Technique très utilisée dans les faux entretiens d’embauche.',
          at: c.at,
        },
        c.path,
        plain.get(c.path),
        { auto: c },
      );
  }

  // 3. Le code
  let n = 0;
  let slow = Date.now();
  const t1 = Date.now();
  for (const [path, { t, lang, fake }] of texts) {
    progress(++n, texts.size, path, 'analyse');
    if (Date.now() - slow > 40) {
      await new Promise((r) => setTimeout(r));
      slow = Date.now();
    }
    const a = auto.get(path);
    if (lang === 'md') {
      if (isSkill(path)) {
        const r = await scanText(t, { path, lang });
        for (const f of r.found)
          if (
            /^(?:vol-envoi|env-envoi|pipe|canal-espion|revshell|antivirus|dropper|ps-code|detruit|webhook|invisible)/.test(
              f.id,
            )
          )
            report(f, path, t);
      } else for (const f of disguise(t, lang)) report(f, path, t);
      for (const f of readLures(path, t)) report(f, path, t);
      const fl = isSkill(path) && flattery(t);
      if (fl) report(fl, path, t);
      continue;
    }
    if (lang === 'cfg') {
      const d = judgeDeps(path, t, bundle.kind === 'npm');
      stats.deps += d.count;
      for (const f of d) report(f, path, t);
      for (const f of disguise(t, lang)) report(f, path, t);
      continue;
    }
    if (fake)
      report(
        {
          id: 'deguise',
          sev: 'critique',
          title: 'Code déguisé en image ou en police',
          why: msg`« ${path.split('/').pop()} » prétend être une image ou une police, mais contient du texte de programme.`,
          at: 0,
        },
        path,
        t,
      );
    if (/^(?:setup\.py)$/.test(path.split('/').pop())) for (const f of judgeDeps(path, t)) report(f, path, t);
    const r = await scanText(t, { path, lang, auto: a });
    stats.layers += r.layers.length;
    for (const f of r.found) report(f, path, t, { auto: a });
    const fl = flattery(t);
    if (fl && !TESTY.test(path)) report(fl, path, t);
  }
  for (const [path, { t }] of texts)
    if (/requirements[\w.-]*\.txt$/i.test(path)) {
      const d = judgeDeps(path, t);
      stats.deps += d.count;
      for (const f of d) report(f, path, t);
    }

  if (!pre)
    log(
      'info',
      msg`règles appliquées à ${texts.size} fichiers texte, ${stats.layers} couche(s) cachée(s) décodée(s), ${secs(t1)}`,
    );

  // 4. Les binaires et les modèles d'IA
  const codeFiles = [...texts.values()].filter((x) => !/^(?:md|cfg)$/.test(x.lang)).length;
  for (const b of bins) {
    progress(n, texts.size, b.path, 'binaires');
    try {
      await scanBinary(b, { report, stats, codeFiles, depth: opt.depth || 0, opt, findings, log, pre });
    } catch (e) {
      if (opt.debug) console.error(b.path, e);
      stats.unread.push(b.path);
      mark(b.path, 'illisible');
      log('warn', msg`non lu : ${pre}${b.path} (${e.text ?? e.message})`);
    }
  }

  // 5. Le projet dans son ensemble
  const thief = findings.filter((f) => f.id === 'vol' && f.sev === 'moyen');
  const where = new Set(thief.map((f) => f.path));
  if (where.size > 2)
    for (const f of thief) {
      f.sev = 'eleve';
      f.title = 'Fouille dans des données très privées';
      f.why = msg`Plusieurs fichiers de ce projet (${where.size}) vont chercher des mots de passe, cookies ou portefeuilles. Si ce n’est pas exactement ce que tu cherchais, n’installe pas.`;
    }
  const top = (id, sev, title, why, path = '') =>
    findings.push({ id, sev, title, why, path, line: null, code: '', auto: null });
  if (bundle.kind === 'npm' || bundle.kind === 'pypi') {
    const t = lookup(bundle.kind, bundle.name, bundle.version);
    if (t)
      top(
        'connu',
        t === 'spam' ? 'eleve' : 'critique',
        t === 'spam' ? 'Faux paquet connu' : 'Déjà signalé comme malveillant',
        msg`« ${bundle.name} » figure dans la base publique des paquets malveillants (OpenSSF).`,
      );
  }
  if (
    bundle.kind === 'github' &&
    findings.some((f) => f.id === 'mdp-archive' || f.id === 'lien-archive') &&
    codeFiles < 3
  )
    top(
      'coquille',
      'critique',
      'Coquille vide avec un téléchargement',
      'Le projet ne contient presque aucun code : juste une belle page et un fichier à télécharger. C’est le modèle des faux projets GitHub.',
    );
  const intro = [...texts].find(([p]) => /^readme/i.test(p))?.[1].t.slice(0, 3000) || '';
  const crack = CRACK.exec(`${bundle.name} ${bundle.meta?.description || ''} ${intro.slice(0, 600)}`);
  if (crack && (codeFiles < 5 || findings.some((f) => SEV[f.sev] > 1)))
    top(
      'appat',
      'moyen',
      'Thème souvent utilisé comme appât',
      msg`Ce projet parle de « ${crack[0]} ». Les cracks, triches et gains faciles sont l’emballage préféré des virus.`,
    );
  if (bundle.meta)
    for (const f of judgeReputation(bundle.meta, { codeFiles, findings }))
      findings.push({ path: '', line: null, code: '', auto: null, ...f });
  const list = files.map((f) => ({ path: f.path, size: f.size, state: state.get(f.path) || 'lu' }));
  stats.skipped = list.filter((f) => f.state === 'ignore' || f.state === 'entete').length;
  stats.ms = Date.now() - t0;
  return { ...conclude(bundle, findings, { stats, autoruns, intro }), files: list };
}

async function scanBinary(b, { report, stats, codeFiles, depth, opt, findings, log, pre }) {
  const p = b.path;
  const name = p.split('/').pop();
  const say = (id, sev, title, why) => report({ id, sev, title, why, at: 0 }, p, null);
  if (b.enc) {
    if (!stats.enc) {
      stats.enc = 1;
      say(
        'zip-chiffre',
        'eleve',
        'Archive verrouillée par mot de passe',
        'Impossible de regarder dedans. Les voleurs s’en servent pour passer sous le nez de l’antivirus.',
      );
    }
    return;
  }
  if (b.tooBig) {
    say('gros-binaire', 'info', 'Fichier trop lourd pour être lu', 'Ce fichier n’a pas été analysé.');
    return;
  }
  if (b.model) return scanModel(b.model, say, stats, p);
  stats.binaries++;
  let { kind, bytes } = b;
  if (!bytes && b.f) bytes = await b.f.read(40e6);
  const text = async (t, lang, where) => {
    const r = await scanText(t, { path: p, lang });
    for (const f of r.found)
      if (
        !/^(?:decode-exec|dropper|brouille|cache$|canal-exec|distant|hors-ecran)/.test(f.id) ||
        SEV[f.sev] > 2
      )
        report(f, where || p, t, { noLine: true, inside: where ? p : null });
  };
  const sneaky =
    /\.(?:pdf|docx?|xlsx?|jpe?g|png|txt|mp4|zip)\.(?:exe|scr|com|bat|pif|lnk|js|vbs)$/i.test(name) ||
    /\u202e/.test(name);
  if (sneaky)
    say(
      'double-ext',
      'critique',
      'Programme déguisé en document',
      msg`« ${name.replace(/\u202e/g, '⟲')} » se fait passer pour un document, mais c’est un programme.`,
    );
  if (['exe', 'elf', 'macho'].includes(kind)) {
    if (b.mask || /\.(?:png|jpe?g|gif|txt|dat|log|css|json|md|ico|svg|woff2?|ttf|pdf|mp[34])$/i.test(name))
      say(
        'exe-deguise',
        'critique',
        'Programme déguisé en fichier inoffensif',
        msg`« ${name} » a l’air d’un fichier banal, mais c’est un programme exécutable.`,
      );
    const pe = kind === 'exe' ? readPE(bytes) : null;
    const hash = await sha256(bytes);
    const bits = [];
    if (pe) {
      if (!pe.signed) bits.push('non signé');
      if (pe.packer) bits.push(msg`compressé avec ${pe.packer}`);
    }
    const pyi = await pyInstaller(bytes);
    if (pyi) {
      bits.push('fabriqué avec PyInstaller');
      for (const s of pyi.scripts) await text(s.text, 'bin', s.name + '.py');
    }
    const str = strings(bytes, 6, 3e6);
    await text(str, 'bin');
    const hot = /\.(?:scr|pif|com)$/i.test(name) || (pe?.packer && !pe.signed && pe.packer !== 'UPX');
    report(
      {
        id: 'binaire',
        sev: hot ? 'eleve' : pe && !pe.signed && !pe.dll && codeFiles < 3 ? 'moyen' : 'info',
        title: 'Programme déjà compilé dans le projet',
        why: msg`« ${name} » est un programme prêt à l’emploi${bits.length ? [' (', list(bits, ', '), ')'] : ''}. On ne peut pas lire son code : vérifie son empreinte sur VirusTotal avant de le lancer.`,
        at: 0,
      },
      p,
      null,
    );
    const last = findings[findings.length - 1];
    if (last?.id === 'binaire')
      last.link = { label: 'Voir sur VirusTotal', url: `https://www.virustotal.com/gui/file/${hash}` };
    return;
  }
  if (kind === 'lnk') {
    say(
      'raccourci',
      'eleve',
      'Raccourci Windows piégeable',
      'Un raccourci peut lancer n’importe quelle commande. Il n’a rien à faire dans un projet.',
    );
    return text(strings(bytes, 4), 'bat');
  }
  if (kind === 'luajit') {
    say(
      'luajit',
      'eleve',
      'Script compilé illisible',
      'Ce fichier est un script Lua compilé. Le chargeur de virus « SmartLoader », très présent sur GitHub, utilise exactement ça.',
    );
    return;
  }
  if (kind === 'ole' || /\.(?:docm|xlsm|pptm)$/i.test(name)) {
    const s = kind === 'ole' ? latin1(bytes, 0, Math.min(bytes.length, 4e6)) : '';
    if (/V\0B\0A\0|_\0V\0B\0A|VBA/.test(s) || /\.\w{3}m$/i.test(name))
      say(
        'macro',
        'eleve',
        'Document avec des macros',
        'Ce document Office contient du code qui peut se lancer à l’ouverture.',
      );
    return;
  }
  if (kind === '7z' || kind === 'rar') {
    if (MODEL.test(name))
      say(
        'modele-7z',
        'critique',
        'Modèle d’IA empaqueté pour éviter les scanners',
        'Ce modèle est compressé dans un format inhabituel, une ruse déjà vue sur Hugging Face pour cacher un virus.',
      );
    else
      say(
        'archive-opaque',
        codeFiles < 3 ? 'eleve' : 'moyen',
        'Archive que je ne peux pas ouvrir',
        msg`« ${name} » est au format ${kind.toUpperCase()}. Son contenu n’a pas été vérifié.`,
      );
    return;
  }
  if (kind === 'zip' || /\.asar$/i.test(name)) {
    if (depth > 1) {
      stats.unread.push(p);
      return;
    }
    const inner = kind === 'zip' ? await zipFiles(bytes) : asarFiles(bytes);
    log('info', msg`archive ouverte : ${pre}${p} (${inner.length} fichiers)`);
    if (MODEL.test(name) && inner.some((f) => /data\.pkl$/.test(f.path)))
      return scanModel({ size: bytes.length, read: async () => bytes }, say, stats, p);
    const r = await analyze(
      { kind: 'archive', name, files: inner },
      {
        ...opt,
        depth: depth + 1,
        quiet: opt.quiet || TESTY.test(p),
        inTest: opt.inTest || TEST_FILE.test(p),
        onProgress: undefined,
        prefix: `${pre}${p} › `,
      },
    );
    stats.unread.push(...r.stats.unread.map((x) => `${p} › ${x}`));
    stats.layers += r.stats.layers;
    stats.nested = (stats.nested || 0) + r.stats.files;
    for (const k of ['models', 'globals', 'deps', 'binaries']) stats[k] = (stats[k] || 0) + (r.stats[k] || 0);
    for (const f of r.findings)
      for (const q of f.places)
        findings.push({
          ...f,
          ...q,
          places: undefined,
          more: undefined,
          path: q.path ? `${p} › ${q.path}` : p,
        });
    return;
  }
}

async function scanModel(f, say, stats, path) {
  const range = f.range || (async (s, e) => (await f.read(Infinity)).subarray(s, e));
  const head = await range(0, Math.min(f.size, 300000));
  stats.models = (stats.models || 0) + 1;
  const pickles = [];
  if (isZip(head)) {
    const idx = await zipIndex(range, f.size);
    for (const e of idx.filter((x) => /\.pkl$|(?:^|\/)data$|\.pickle$/i.test(x.path)).slice(0, 8))
      pickles.push(await zipRead(range, e, 30e6));
  } else if (sniff(head) === '7z')
    return say(
      'modele-7z',
      'critique',
      'Modèle d’IA empaqueté pour éviter les scanners',
      'Ce modèle est compressé dans un format inhabituel, une ruse déjà vue sur Hugging Face pour cacher un virus.',
    );
  else if (looksPickle(head)) pickles.push(f.size <= 30e6 ? await range(0, f.size) : await range(0, 8e6));
  else if (/^\x93NUMPY/.test(latin1(head, 0, 6))) return;
  else if (sniff(head))
    return say(
      'modele-exe',
      /exe|elf|macho/.test(sniff(head)) ? 'critique' : 'info',
      'Fichier de modèle d’un type inattendu',
      msg`Ce fichier est en réalité de type « ${sniff(head)} ».`,
    );
  for (const b of pickles) {
    const r = scanPickles(b);
    const bad = [],
      odd = [];
    stats.globals = (stats.globals || 0) + r.globals.length;
    for (const g of r.globals) {
      const v = judgeGlobal(g.mod, g.name);
      if (v === 'danger') bad.push(g);
      else if (v !== 'ok') odd.push(g);
    }
    const nm = (g) => `${g.mod}.${g.name}`;
    if (bad.length) {
      const cmd = r.strings.find((s) =>
        /https?:|import |bash|sh -|powershell|exec|eval|socket|curl|system|cmd|\/bin|subprocess/i.test(s),
      );
      say(
        'modele',
        'critique',
        'Modèle d’IA piégé',
        msg`Ouvrir ce fichier en Python lance « ${[...new Set(bad.map(nm))].slice(0, 4).join(', ')} » tout seul. Un vrai modèle ne contient que des nombres.${cmd ? msg` Commande cachée : « ${cmd.slice(0, 200)} »` : ''}`,
      );
    } else if (odd.length)
      say(
        'modele-inconnu',
        'moyen',
        'Modèle qui charge du code peu courant',
        msg`Ouvrir ce fichier utilise ${[...new Set(odd.map(nm))].slice(0, 4).join(', ')}. C’est peut-être un composant du projet, mais je ne le connais pas. Préfère la version « safetensors » s’il y en a une.`,
      );
  }
}

const RANK = { danger: 2, prudence: 1, incomplet: 1, rien: 0 };
export function conclude(bundle, findings, { stats, autoruns, intro = '' }) {
  // Une même alerte dans dix fichiers reste une seule alerte, avec la liste des endroits.
  const g = new Map();
  for (const f of findings) {
    const k = `${f.id}|${f.sev}|${f.test ? 'test' : ''}`;
    const o = g.get(k);
    if (!o)
      g.set(k, {
        ...f,
        places: [{ path: f.path, line: f.line, col: f.col, code: f.code, decoded: f.decoded }],
      });
    else {
      if (f.auto && !o.auto) {
        o.auto = f.auto;
      }
      if (o.places.length < 30)
        o.places.push({ path: f.path, line: f.line, col: f.col, code: f.code, decoded: f.decoded });
      o.more = (o.more || 0) + 1;
    }
  }
  const out = [...g.values()].sort(
    (a, b) =>
      SEV[b.sev] - SEV[a.sev] || (a.test ? 1 : 0) - (b.test ? 1 : 0) || (b.auto ? 1 : 0) - (a.auto ? 1 : 0),
  );
  const c = { critique: 0, eleve: 0, moyen: 0, info: 0 };
  for (const f of out) c[f.sev]++;
  const minor = out.filter((f) => f.sev === 'moyen' && !f.test).length;
  // Ne jamais dire « rien trouvé » quand on n'a pas pu regarder.
  const blind = stats.unread.filter((p) => !/\.(?:png|jpe?g|gif|svg|ico|woff2?|ttf|md|mp4|pdf)$/i.test(p));
  const unseen =
    !stats.files ||
    blind.some((p) => MODEL.test(p) || EXE.test(p)) ||
    blind.length > Math.max(3, stats.files * 0.2) ||
    (bundle.partial && bundle.partial.seen < bundle.partial.total * 0.5);
  const verdict = c.critique ? 'danger' : c.eleve || minor > 2 ? 'prudence' : unseen ? 'incomplet' : 'rien';
  const score = c.critique
    ? Math.min(100, 82 + c.critique * 5 + c.eleve * 2)
    : verdict === 'prudence'
      ? Math.min(78, 40 + c.eleve * 10 + c.moyen * 4)
      : Math.min(28, minor * 10 + c.info * 2);
  const sec =
    /\b(?:pentest\w*|red\s*team\w*|post-exploitation|security (?:research|testing|tool)|offensive|malware analysis|password recovery|ctf\b|exploit\w*)\b/i.exec(
      `${bundle.meta?.description || ''} ${intro}`,
    );
  return {
    version: 1,
    target: { kind: bundle.kind, name: bundle.name, url: bundle.url, version: bundle.version },
    verdict,
    rank: RANK[verdict],
    score,
    counts: c,
    findings: out,
    autoruns,
    stats: { ...stats, partial: bundle.partial || null },
    threats: threatInfo(),
    dualUse: verdict !== 'rien' && sec ? sec[0] : null,
    meta: bundle.meta || null,
  };
}

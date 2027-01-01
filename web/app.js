import { parseTarget } from '../src/sources/target.js';
{
  const $ = (i) => document.getElementById(i);
  const root = document.documentElement;
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  // Les caractères invisibles ou qui inversent le texte sont rendus visibles : un nom de fichier ne doit pas pouvoir tromper.
  const show = (s) =>
    esc(
      String(s ?? '')
        .replace(/« /g, '«\u00a0')
        .replace(/ »/g, '\u00a0»')
        .replace(
          /(?:[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]|[\ufe00-\ufe0f]|\udb40[\udc00-\uddef])+/g,
          (m) => `[${m.length} car. invisibles]`,
        )
        .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '·'),
    );
  const mode = root.dataset.mode || 'web';
  const nf = new Intl.NumberFormat('fr-FR');
  const pl = (n, s, p = s + 's') => `${nf.format(n)} ${n > 1 ? p : s}`;
  const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const size = (n) =>
    n < 1000
      ? `${n} o`
      : n < 1e6
        ? `${nf.format(Math.round(n / 100) / 10)} Ko`
        : `${nf.format(Math.round(n / 1e5) / 10)} Mo`;
  const two = (n, k = 2) => String(n).padStart(k, '0');
  const clock = (t) => {
    const d = new Date(t);
    return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${two(d.getMilliseconds(), 3)}`;
  };
  const SEV = { critique: 'Critique', eleve: 'Sérieux', moyen: 'À vérifier', info: 'Info' };
  const RANK = { critique: 3, eleve: 2, moyen: 1, info: 0 };
  const mem = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem('vigile.' + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('vigile.' + k, JSON.stringify(v));
      } catch {
        /* stockage refusé */
      }
    },
  };
  // Application de bureau : les téléchargements et les liens passent par le noyau (desktop/src/main.rs).
  const kernel = mode === 'desktop' ? window.__TAURI__.core.invoke : null;
  async function relay(d, to) {
    try {
      const buf = await kernel('net_get', { url: d.url, range: d.range });
      to.postMessage({ type: 'net', id: d.id, buf }, [buf]);
    } catch (e) {
      to.postMessage({ type: 'net', id: d.id, error: String(e) });
    }
  }
  if (kernel)
    addEventListener('click', (e) => {
      const a = e.target.closest?.('a[href^="http"]');
      if (!a) return;
      e.preventDefault();
      kernel('open_page', { url: a.href }).catch((x) => say('err', `lien non ouvert : ${x}`));
    });
  const EX = JSON.parse($('examples')?.textContent || '[]');
  let worker = null,
    job = 0,
    rep = null,
    src = null,
    lastScan = null,
    marks = new Map(),
    sel = -1,
    cur = null,
    open = new Set(),
    req = 0,
    running = false;

  // ——— Que faire, selon le type d'alerte ———
  const HACKED =
    'N’installe pas. Si c’est déjà fait : coupe internet, puis change tes mots de passe depuis un autre appareil.';
  const TODO = [
    [
      /^dep-(?:piege|version)|^connu/,
      'N’installe pas ce projet tant que ce composant y figure. S’il est déjà installé, considère que la machine est touchée.',
    ],
    [/^dep-sosie/, 'Vérifie l’orthographe exacte du paquet sur le site officiel de npm ou PyPI.'],
    [
      /^dep-|^index/,
      'Demande-toi pourquoi ce composant ne vient pas du dépôt officiel. Sans bonne raison, n’installe pas.',
    ],
    [/^modele/, 'N’ouvre pas ce fichier avec Python. Cherche la version « safetensors » du modèle.'],
    [
      /^(?:binaire|telechargement|gros-binaire)/,
      'Vérifie l’empreinte du fichier sur VirusTotal avant de le lancer.',
    ],
    [/^vscode/, 'N’ouvre pas ce dossier dans VS Code. Si tu dois le faire, choisis le mode restreint.'],
    [
      /^(?:pipe|distant|dropper|canal|appel)/,
      'N’installe pas avant d’avoir vérifié à qui appartient l’adresse contactée.',
    ],
    [
      /^(?:mdp-archive|lien-|coquille|clickfix|coupe-av|combo|zip-chiffre|archive-opaque)/,
      'Ne télécharge rien depuis cette page. Cherche le site officiel du logiciel.',
    ],
    [/^(?:ordre-ia|prerequis-ia|invisible-ia|baratin)/, 'N’ajoute pas ce fichier à ton assistant IA.'],
    [
      /^(?:jeune|compte-neuf|etoiles|historique|commits-auto|archive$|appat)/,
      'Cherche des avis ailleurs et vérifie que le site officiel mène bien à ce projet.',
    ],
    [
      /^(?:persist|espion|vol$|injection|antivirus|uac|detruit|mineur)/,
      'Demande-toi si le projet a une raison évidente de faire ça. Sinon, n’installe pas.',
    ],
  ];
  const todo = (f) =>
    (TODO.find(([re]) => re.test(f.id) && !(f.sev === 'critique' && /pipe|persist/.test(re.source))) || [
      0,
      f.sev === 'critique'
        ? HACKED
        : 'Lis les lignes surlignées avant d’installer. En cas de doute, essaie dans une machine virtuelle.',
    ])[1];

  // ——— Journal ———
  const addLog = (rows) => {
    const L = $('log'),
      stick = L.scrollHeight - L.scrollTop - L.clientHeight < 30;
    const h = rows
      .map(
        (r) =>
          `<div class="${esc(r.l)}"><time>${typeof r.t === 'string' ? esc(r.t) : clock(r.t)}</time><span>${show(r.m)}</span></div>`,
      )
      .join('');
    L.insertAdjacentHTML('beforeend', h);
    while (L.childElementCount > 6000) L.firstChild.remove();
    if (stick) L.scrollTop = L.scrollHeight;
  };
  const say = (l, m) => addLog([{ t: Date.now(), l, m }]);
  const status = (t) => {
    $('state').textContent = t;
  };

  // ——— Analyse ———
  function setRun(v) {
    running = v;
    $('go').innerHTML = v ? `${icon('stop')}<span>Arrêter</span>` : `${icon('scan')}<span>Analyser</span>`;
    $('pick').disabled = v;
    if (!v) $('prog').firstChild.style.width = '0';
  }
  function engine() {
    const s = $('engine');
    return s
      ? new Worker(URL.createObjectURL(new Blob([s.textContent], { type: 'text/javascript' })))
      : new Worker('engine.js');
  }
  function verdictBar(cls, ic, label, body, acts = '') {
    const p = $('p-verdict');
    p.hidden = false;
    p.className = cls;
    p.innerHTML = `<div class="vl">${icon(ic)}<span>${label}</span></div><div class="vx">${body}</div>${acts ? `<div class="va">${acts}</div>` : ''}`;
  }
  function fail(msg, html) {
    setRun(false);
    status('Échec');
    idle();
    verdictBar('incomplet', 'warn', 'Analyse impossible', html || esc(msg));
  }
  function run(msg, name, again) {
    worker?.terminate();
    worker = null;
    const id = ++job;
    rep = null;
    src = null;
    cur = null;
    lastScan = again;
    idle(false);
    $('log').textContent = '';
    $('tree').innerHTML = '<p class="note">Lecture en cours</p>';
    $('p-list').hidden = true;
    $('p-side').hidden = $('s-side').hidden = true;
    $('code').innerHTML = '';
    $('cpath').textContent = 'Inspecteur';
    $('cinfo').textContent = '';
    setRun(true);
    status('Ouverture');
    verdictBar('cours', 'scan', 'Analyse en cours', `<span class="path">${show(name)}</span>`);
    $('st-left').textContent = name;
    try {
      worker = engine();
    } catch {
      return fail('Ce navigateur bloque l’analyse. Essaie avec un navigateur récent.');
    }
    worker.onerror = (e) => {
      e.preventDefault?.();
      if (id === job && running) {
        say('err', e.message || 'erreur interne');
        fail('L’analyse s’est arrêtée à cause d’une erreur interne. Essaie avec le ZIP du projet.');
      }
    };
    worker.onmessage = ({ data: d }) => {
      if (id !== job) return;
      const bar = $('prog').firstChild;
      if (d.type === 'net') return relay(d, worker);
      if (d.type === 'log') addLog(d.rows);
      else if (d.type === 'file') gotFile(d);
      else if (d.type === 'step') status(d.text);
      else if (d.type === 'bytes') status(`Téléchargement : ${size(d.n)}`);
      else if (d.type === 'progress') {
        const p = d.total ? d.done / d.total : 0;
        status(
          `${{ lecture: 'Lecture', analyse: 'Analyse', binaires: 'Programmes et modèles' }[d.step]} ${nf.format(d.done)}/${nf.format(d.total)}`,
        );
        bar.style.width = (d.step === 'lecture' ? p * 50 : 50 + p * 49) + '%';
      } else if (d.type === 'done') {
        setRun(false);
        remember(d.report);
        render(d.report);
      } else if (d.type === 'error') {
        const t = msg.target;
        if (d.code === 'reseau' && mode === 'artifact' && t)
          return fail(
            '',
            `Cette version en ligne n’a pas accès à internet. ${t.zip ? `<a href="${esc(t.zip)}">Télécharge le ZIP du projet</a> sans l’ouvrir, puis dépose-le ici.` : 'Télécharge l’archive du projet sans l’ouvrir, puis dépose-la ici.'}`,
          );
        fail(d.message, t?.zip ? `${esc(d.message)} <a href="${esc(t.zip)}">Télécharger le ZIP</a>` : null);
      }
    };
    const th = $('threats')?.textContent;
    worker.postMessage(
      {
        type: 'scan',
        ...msg,
        direct: mode === 'extension' || !!kernel,
        kernel: !!kernel,
        threats: th ? { b64: th, date: $('threats').dataset.date } : null,
      },
      msg.buffer ? [msg.buffer] : [],
    );
  }
  const scan = (raw) => {
    const t = parseTarget(raw);
    if (!t)
      return fail('Lien non reconnu. Exemples : github.com/auteur/projet, npm:paquet, pip install paquet.');
    $('link').value = raw;
    run({ target: t }, t.name, () => scan(raw));
  };
  const scanFile = async (f) => {
    if (!f || running) return;
    if (f.size > 400e6) return fail('Ce fichier dépasse 400 Mo.');
    run({ buffer: await f.arrayBuffer(), name: f.name }, f.name, () => scanFile(f));
  };
  const stop = () => {
    job++;
    worker?.terminate();
    worker = null;
    setRun(false);
    say('warn', 'analyse arrêtée');
    status('Arrêté');
    idle();
  };
  const WORD = { danger: 'Danger', prudence: 'Prudence', rien: 'Rien de louche', incomplet: 'Incomplet' };
  function remember(r) {
    if (!r.target.url) return;
    const a = mem.get('recents', []).filter((x) => x.u !== r.target.url);
    a.unshift({ u: r.target.url, n: r.target.name, v: r.verdict, d: Date.now() });
    mem.set('recents', a.slice(0, 8));
  }

  // ——— Écran vide ———
  const WHAT = [
    ['Lancement automatique', 'scripts npm, setup.py, tâches VS Code, compilation, assistants IA'],
    ['Code caché', 'base64, zlib, XOR, texte inversé, caractères invisibles, code hors de l’écran'],
    ['Comportements', 'vol de mots de passe, de clés ou de crypto, espionnage, prise de contrôle à distance'],
    ['Modèles d’IA', 'fichiers pickle et PyTorch, lus sans être chargés'],
    ['Programmes', 'type réel, signature, archives imbriquées ou verrouillées'],
    ['Dépendances', 'liste OpenSSF des paquets piégés, noms imitant un paquet connu'],
  ];
  function idle(on = true) {
    document.body.classList.toggle('idle', on);
    if (!on) return;
    rep = null;
    $('p-verdict').hidden = $('p-list').hidden = $('p-side').hidden = $('s-side').hidden = true;
    $('cpath').textContent = 'Aucun projet ouvert';
    $('cinfo').textContent = '';
    $('tree').innerHTML = '<p class="note">Les fichiers du projet apparaîtront ici.</p>';
    $('st-left').textContent = 'Aucun projet ouvert';
    const rec = mem.get('recents', []);
    const row = (a, n, v, t) =>
      `<button type="button" ${a}><span class="path">${show(n)}</span><span class="vt ${Object.hasOwn(WORD, v) ? v : ''}">${esc(WORD[v] || '')}</span><span>${esc(t)}</span></button>`;
    $('code').innerHTML =
      `<div class="start"><p>Colle un lien GitHub, Hugging Face, npm ou PyPI, une commande d’installation, ou ouvre un ZIP. Le code est lu, jamais exécuté.${mode === 'artifact' ? ' Dans cette version en ligne, seuls les ZIP peuvent être analysés.' : ''}</p>${rec.length ? `<div><h3>Récents</h3><div class="rows">${rec.map((x) => row(`data-u="${esc(x.u)}"`, x.n, x.v, x.d ? new Date(x.d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '')).join('')}</div></div>` : ''}${EX.length ? `<div><h3>Rapports d’exemple, sur de vrais paquets</h3><div class="rows">${EX.map((x, i) => row(`data-x="${i}"`, x.title, x.report.verdict, x.text)).join('')}</div></div>` : ''}<div><h3>Ce qui est vérifié</h3><table class="what"><tbody>${WHAT.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</tbody></table></div></div>`;
  }

  // ——— Rapport ———
  function render(r, ex) {
    rep = r;
    src = ex?.snips || null;
    idle(false);
    const main = r.findings.filter((f) => f.sev !== 'info');
    marks = new Map();
    open = new Set();
    r.findings.forEach((f, i) =>
      f.places.forEach((p) => {
        if (!p.path) return;
        const a = marks.get(p.path) || [];
        a.push({ i, p, sev: f.sev });
        marks.set(p.path, a);
      }),
    );
    {
      const t = (r.ms || r.stats.ms) / 1000;
      status(`Terminé en ${nf.format(Number(t.toFixed(t < 1 ? 2 : 1)))} s`);
    }
    if (ex) {
      $('log').textContent = '';
      addLog(ex.log);
    }
    const f = main[0],
      p = f?.places[0];
    const loc = p?.path
      ? `<button type="button" class="linkish path" data-f="0">${show(p.path)}${p.line ? ':' + p.line : ''}</button> `
      : '';
    const acts = `${lastScan && !ex ? `<button type="button" class="btn" id="a-redo" title="Relancer l’analyse">${icon('redo')}<span class="sr">Relancer l’analyse</span></button>` : ''}<button type="button" class="btn" id="a-copy">${icon('copy')}<span>Copier le rapport</span></button>${mode === 'artifact' ? '' : `<button type="button" class="btn" id="a-save">${icon('save')}<span>JSON</span></button>`}`;
    const n = main.length,
      crit = r.counts.critique;
    const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
    const minor = main.filter((x) => !x.test);
    if (r.verdict === 'danger' || r.verdict === 'prudence')
      verdictBar(
        r.verdict,
        'warn',
        pl(n, 'alerte'),
        `<p>${loc}${esc(f.title)}.</p><p>${r.verdict === 'danger' ? `${crit > 1 ? `${crit} alertes critiques. ` : ''}N’installe pas ce projet.` : 'Regarde les lignes signalées avant d’installer.'}${r.dualUse ? ` Il se présente comme un outil de sécurité (« ${esc(r.dualUse)} ») : certains comportements peuvent être voulus.` : ''}</p>`,
        acts,
      );
    else if (r.verdict === 'incomplet')
      verdictBar(
        'incomplet',
        'part',
        'Scan incomplet',
        `<p>${pl(r.stats.unread.length, 'fichier n’a pas pu être lu', 'fichiers n’ont pas pu être lus')}. Ce résultat ne dit pas si le projet est sûr.</p>`,
        acts,
      );
    else
      verdictBar(
        'rien',
        'ok',
        'Rien de louche trouvé',
        `<p>Aucun comportement dangereux connu dans ${pl(r.stats.files, 'fichier')}.${minor.length ? ` ${minor.length > 1 ? `${minor.length} points mineurs` : 'Un point mineur'} à vérifier : ${esc(low(minor[0].title))}.` : ''}${n > minor.length ? ' Des extraits suspects figurent dans ses fichiers de test, mais rien ne les lance automatiquement.' : ''} Ce n’est pas une garantie.</p>`,
        acts,
      );
    $('a-copy').onclick = async () => {
      const s = $('a-copy').lastElementChild;
      try {
        await navigator.clipboard.writeText(text(r));
        s.textContent = 'Copié';
      } catch {
        s.textContent = 'Copie refusée';
      }
      setTimeout(() => {
        s.textContent = 'Copier le rapport';
      }, 1500);
    };
    if ($('a-save'))
      $('a-save').onclick = async () => {
        const name = `vigile-${r.target.name.replace(/[^\w.-]+/g, '_')}`;
        if (kernel) {
          try {
            say(
              'info',
              `rapport enregistré : ${await kernel('save_report', { name, text: JSON.stringify(r, null, 2) })}`,
            );
          } catch (e) {
            say('err', `rapport non enregistré : ${e}`);
          }
          return;
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }));
        a.download = `${name}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      };
    if ($('a-redo')) $('a-redo').onclick = () => lastScan();
    const all = r.findings;
    $('p-list').hidden = !all.length;
    $('p-side').hidden = $('s-side').hidden = false;
    $('p-list').innerHTML =
      `<table><thead><tr><th>Niveau</th><th>Ce qui a été trouvé</th><th>Endroit</th><th>Se lance</th></tr></thead><tbody>${all
        .map((x, i) => {
          const q = x.places[0];
          return `<tr data-f="${i}" tabindex="${i ? -1 : 0}"><td><span class="sev ${x.sev}">${SEV[x.sev]}</span></td><td title="${esc(x.title)}">${esc(x.title)}</td><td class="mono" title="${show(q.path)}">${show(q.path)}${q.line ? ':' + q.line : ''}${x.more ? ` (+${x.more})` : ''}</td><td>${x.auto ? esc(x.auto.when) : ''}</td></tr>`;
        })
        .join('')}</tbody></table>`;
    checks(r, ex);
    $('st-left').textContent =
      `${r.target.name}${r.target.version ? ' ' + r.target.version : ''} : ${pl(r.stats.files, 'fichier')}, ${pl(n, 'alerte')}`;
    const names = (r.files || []).map((x) => x.path);
    if (names.length < 40)
      for (const q of names) {
        const k = q.split('/');
        if (k.length > 1) open.add(k[0]);
      }
    for (const q of marks.keys()) {
      const k = q.split(' › ')[0].split('/');
      for (let i = 1; i < k.length; i++) open.add(k.slice(0, i).join('/'));
    }
    $('onlybad').checked = false;
    $('filter').value = '';
    tree();
    sel = -1;
    $('detail').innerHTML = '';
    if (all.length) pick(0, 0, false);
    else {
      const first =
        names.find((x) => /^readme/i.test(x)) ||
        names.find((x) => /^package\.json$|^setup\.py$/.test(x)) ||
        names[0];
      if (first) show_file(first);
    }
  }
  function checks(r, ex) {
    const s = r.stats,
      R = [];
    const row = (k, v, c = '') => R.push(`<tr><td>${k}</td><td class="${c}">${esc(v)}</td></tr>`);
    const has = (re) => r.findings.filter((f) => re.test(f.id) && f.sev !== 'info').length;
    const kinds = {
      github: 'dépôt GitHub',
      huggingface: 'dépôt Hugging Face',
      npm: 'paquet npm',
      pypi: 'paquet PyPI',
      fichier: 'archive locale',
      exemple: 'paquet archivé',
    };
    row('Source', kinds[r.target.kind] || r.target.kind);
    row(
      'Fichiers',
      `${nf.format(s.files)}${s.nested ? `, plus ${nf.format(s.nested)} dans des archives` : ''}`,
    );
    row('Lus en entier', nf.format(s.read));
    if (s.skipped) row('Images, médias, données', `${nf.format(s.skipped)}, contenu non lu`);
    row('Illisibles', nf.format(s.unread.length), s.unread.length ? 'wrn' : 'okk');
    if (s.partial)
      row('Projet tronqué', `${nf.format(s.partial.seen)} sur ${nf.format(s.partial.total)}`, 'wrn');
    row(
      'Lancement automatique',
      r.autoruns.length
        ? r.autoruns
            .slice(0, 3)
            .map((a) => a.cmd.replace(/\s+/g, ' ').slice(0, 60))
            .join(' ; ')
        : 'aucun',
      r.autoruns.length ? 'wrn' : 'okk',
    );
    row('Couches cachées décodées', nf.format(s.layers));
    row('Programmes compilés', s.binaries ? nf.format(s.binaries) : 'aucun', s.binaries ? 'wrn' : 'okk');
    const bm = has(/^modele/);
    row(
      'Modèles d’IA',
      s.models ? `${nf.format(s.models)} vérifié${s.models > 1 ? 's' : ''}` : 'aucun',
      bm ? 'bdd' : s.models ? 'okk' : '',
    );
    if (s.models)
      row(
        'Modules appelés par les modèles',
        bm
          ? `${nf.format(s.globals || 0)}, dont des modules interdits ou inconnus`
          : `${nf.format(s.globals || 0)}, tous attendus`,
        bm ? 'bdd' : 'okk',
      );
    row('Dépendances', s.deps ? nf.format(s.deps) : 'aucune déclarée');
    const bd = has(/^(?:dep-piege|dep-version|dep-spam|connu)/);
    row(
      'Liste OpenSSF',
      r.threats
        ? bd
          ? 'correspondance trouvée'
          : s.deps
            ? 'aucune correspondance'
            : 'rien à comparer'
        : 'non chargée',
      r.threats ? (bd ? 'bdd' : 'okk') : 'wrn',
    );
    if (r.target.kind === 'github') {
      const m = r.meta;
      row(
        'Dépôt créé le',
        m?.createdAt ? new Date(m.createdAt).toLocaleDateString('fr-FR') : 'non vérifié',
        m ? '' : 'wrn',
      );
      if (m) row('Étoiles', nf.format(m.stars));
    }
    row('Code exécuté', 'aucun', 'okk');
    $('checks').tBodies[0].innerHTML = R.join('');
    const t = r.threats;
    $('st-db').textContent = t
      ? `OpenSSF : ${nf.format(t.count)} entrées${t.date ? `, ${new Date(t.date).toLocaleDateString('fr-FR')}` : ''}`
      : 'Liste OpenSSF non chargée';
  }
  function pick(i, k = 0, focus = true) {
    const f = rep.findings[i];
    if (!f) return;
    sel = i;
    const p = f.places[k] || f.places[0];
    for (const tr of $('p-list').querySelectorAll('tbody tr')) {
      const on = Number(tr.dataset.f) === i;
      tr.setAttribute('aria-selected', on);
      tr.tabIndex = on ? 0 : -1;
      if (on && focus) {
        tr.focus({ preventScroll: true });
        tr.scrollIntoView({ block: 'nearest' });
      }
    }
    $('detail').innerHTML =
      `<h3>${esc(f.title)}</h3><p>${show(f.why)}</p><dl>${f.auto ? `<div><dt>Se lance tout seul</dt><dd>${esc(f.auto.when.charAt(0).toUpperCase() + f.auto.when.slice(1))} <span class="path">(${show(f.auto.how)})</span></dd></div>` : ''}<div><dt>Que faire</dt><dd>${esc(todo(f))}${f.link ? ` <a href="${esc(f.link.url)}" rel="noreferrer" target="_blank">${esc(f.link.label)}</a>` : ''}</dd></div>${
        f.places.some((q) => q.path)
          ? `<div><dt>${f.places.length > 1 ? `${f.places.length} endroits` : 'Endroit'}</dt><dd><ul>${f.places
              .slice(0, 30)
              .map(
                (q, j) =>
                  `<li><button type="button" class="linkish path" data-f="${i}" data-k="${j}">${show(q.path)}${q.line ? ':' + q.line : ''}</button></li>`,
              )
              .join('')}</ul></dd></div>`
          : ''
      }<div><dt>Règle</dt><dd class="path">${esc(f.id)}</dd></div></dl>`;
    if (p.path) show_file(p.path, p.line);
    else {
      cur = null;
      $('cpath').textContent = 'Inspecteur';
      $('cinfo').textContent = '';
      $('code').innerHTML =
        '<p class="note">Cette alerte concerne le projet entier, pas un fichier précis.</p>';
    }
  }

  // ——— Inspecteur ———
  const markOf = (path) => {
    const o = {};
    for (const m of marks.get(path) || [])
      if (m.p.line && o[m.p.line] === undefined) o[m.p.line] = m.p.col || 0;
    return o;
  };
  function show_file(path, line, from) {
    cur = { path, line };
    $('cpath').innerHTML = `<bdi>${show(path)}</bdi>`;
    $('cpath').title = path;
    for (const b of $('tree').querySelectorAll('.node'))
      b.setAttribute('aria-selected', b.dataset.p === path.split(' › ')[0]);
    if (src) {
      const s = Object.hasOwn(src, path) ? src[path] : null;
      return gotFile(
        s
          ? { ...s, path, req }
          : { path, req, msg: 'Le contenu de ce fichier n’est pas inclus dans le rapport d’exemple.' },
      );
    }
    worker?.postMessage({ type: 'open', path, line, from, marks: markOf(path), req: ++req });
  }
  const KW =
    /^(?:const|let|var|function|return|if|else|for|while|import|from|export|class|new|try|catch|except|finally|def|async|await|lambda|with|as|in|not|and|or|None|True|False|null|true|false|require|exec|eval|global|raise|throw|static|public|void)$/;
  function paint(s, path) {
    const hash = /\.(?:py|sh|bash|ya?ml|toml|rb|ps1|txt|cfg)$|file$/i.test(path);
    const re = hash
      ? /(^\s*#.*|\s#\s.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|([A-Za-z_]\w*)/g
      : /(^\s*(?:\/\/|\/?\*).*|\s\/\/\s.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|([A-Za-z_]\w*)/g;
    let o = '',
      i = 0,
      m;
    if (/\.(?:md|txt|rst)$/i.test(path)) return show(s);
    while ((m = re.exec(s))) {
      const t = m[1] ? 'r' : m[2] ? 's' : KW.test(m[3]) ? 'k' : '';
      if (!t) continue;
      o += show(s.slice(i, m.index)) + `<span class="${t}">${show(m[0])}</span>`;
      i = m.index + m[0].length;
    }
    return o + show(s.slice(i));
  }
  function gotFile(d) {
    if (!cur || d.path !== cur.path || (d.req !== undefined && d.req !== req)) return;
    const C = $('code');
    const fm = marks.get(d.path) || [];
    const global = fm.filter((m) => !m.p.line);
    const note = (m) => {
      const f = rep.findings[m.i];
      return `<div class="ann"><b class="sev ${f.sev}">${esc(f.title)}</b>${m.p.decoded ? `\nDécodé depuis ${esc(m.p.decoded.join(', puis '))} :\n<code>${show(m.p.code)}</code>` : ''}</div>`;
    };
    // Sur une même ligne, seule l'alerte choisie est détaillée ; les autres sont rappelées en une ligne.
    const notes = (a) => {
      const u = [...new Map(a.map((m) => [m.i, m])).values()];
      const main = u.find((m) => m.i === sel) || u[0];
      const rest = u.filter((m) => m !== main);
      return (
        note(main) +
        (rest.length
          ? `<div class="ann">${pl(rest.length, 'autre alerte', 'autres alertes')} sur cette ligne, voir la liste.</div>`
          : '')
      );
    };
    const head = global.length ? notes(global) : '';
    if (d.msg) {
      $('cinfo').textContent = '';
      C.innerHTML = head + `<p class="note">${esc(d.msg)}</p>`;
      return;
    }
    if (d.hex) {
      $('cinfo').textContent = `${d.kind ? d.kind + ', ' : ''}${size(d.size)}`;
      C.innerHTML = `${head}<p class="note">Fichier binaire, 512 premiers octets.${d.hash ? ` SHA-256 : ${d.hash}` : ''}</p>${d.hex.map((r) => `<div class="ln"><b>${r.n}</b><span>${esc(r.s)}</span></div>`).join('')}`;
      C.scrollTop = 0;
      return;
    }
    const by = {};
    for (const m of fm) if (m.p.line) (by[m.p.line] ||= []).push(m);
    $('cinfo').textContent = `${pl(d.total, 'ligne')}${src ? ', extraits' : ''}`;
    let o = head,
      prev = 0;
    const last = d.rows.at(-1)?.n || 0;
    C.style.setProperty('--vis', `${Math.max(240, C.clientWidth - 90)}px`);
    const gap = (a, b, to) =>
      `<div class="gap">${src ? `lignes ${nf.format(a)} à ${nf.format(b)} non incluses` : `<button type="button" data-from="${to}">Afficher les lignes ${nf.format(Math.max(a, to + 1))} à ${nf.format(Math.min(b, to + 500))}</button>`}</div>`;
    for (const r of d.rows) {
      if (r.n > prev + 1) o += gap(prev + 1, r.n - 1, Math.max(0, r.n - 501));
      prev = r.n;
      const a = by[r.n];
      const top = a && a.reduce((x, m) => (RANK[m.sev] > RANK[x] ? m.sev : x), 'info');
      o += `<div class="ln${a ? (top === 'critique' ? ' b' : ' w') : ''}"${a ? ` id="L${r.n}"` : ''}><b>${r.n}</b><span>${r.a ? `<i class="r">… ${nf.format(r.a)} car. </i>` : ''}${paint(r.s, d.path)}${r.b ? `<i class="r"> … ${nf.format(r.b)} car.</i>` : ''}</span></div>`;
      if (a) o += notes(a);
    }
    if (last < d.total) o += gap(last + 1, d.total, last);
    C.innerHTML = o;
    C.scrollLeft = 0;
    const L = cur.line && $('L' + cur.line);
    // On s'arrête au début d'une ligne, trois lignes au-dessus de celle signalée.
    let top = L;
    for (let n = 0; top?.previousElementSibling && n < 3; n++) top = top.previousElementSibling;
    C.scrollTop = top ? Math.max(0, top.offsetTop - C.offsetTop) : 0;
  }

  // ——— Arborescence ———
  function tree() {
    const files = rep?.files || [];
    const q = $('filter').value.trim().toLowerCase(),
      bad = $('onlybad').checked;
    const flag = new Map();
    for (const [p, a] of marks) {
      const f = p.split(' › ')[0];
      const o = flag.get(f) || { n: new Set(), s: 'info' };
      for (const m of a) {
        o.n.add(m.i);
        if (RANK[m.sev] > RANK[o.s]) o.s = m.sev;
      }
      flag.set(f, o);
    }
    const R = { d: new Map(), f: [] };
    let n = 0;
    for (const f of files) {
      const fl = flag.get(f.path);
      if (q && !f.path.toLowerCase().includes(q)) continue;
      if (bad && !fl) continue;
      n++;
      const k = f.path.split('/');
      let t = R;
      for (const x of k.slice(0, -1)) {
        if (!t.d.has(x)) t.d.set(x, { d: new Map(), f: [], s: 'info', c: 0 });
        t = t.d.get(x);
        if (fl && fl.s !== 'info') {
          t.c++;
          if (RANK[fl.s] > RANK[t.s]) t.s = fl.s;
        }
      }
      t.f.push([k.at(-1), f, fl]);
    }
    const all = q || bad;
    let o = '',
      rows = 0;
    const ST = {
      illisible: 'non lu',
      verrouille: 'verrouillé',
      ignore: '',
      entete: '',
      binaire: 'bin',
      modele: 'modèle',
    };
    (function walk(t, pre, d) {
      for (const [name, c] of [...t.d].sort((a, b) => a[0].localeCompare(b[0]))) {
        if (rows > 3000) return;
        rows++;
        const p = pre + name,
          e = all || open.has(p);
        o += `<button type="button" class="node" role="treeitem" aria-expanded="${!!e}" data-d="${esc(p)}" style="--d:${d}" tabindex="-1"><svg class="c"><use href="#i-chev"/></svg><svg><use href="#i-dir"/></svg><span class="n">${show(name)}</span>${c.c ? `<span class="m sev ${c.s}" title="${pl(c.c, 'fichier signalé', 'fichiers signalés')}">${c.c}</span>` : ''}</button>`;
        if (e) walk(c, p + '/', d + 1);
      }
      for (const [name, f, fl] of t.f.sort((a, b) => a[0].localeCompare(b[0]))) {
        if (rows++ > 3000) return;
        const st = ST[f.state] || '';
        o += `<button type="button" class="node" role="treeitem" data-p="${esc(f.path)}" aria-selected="${cur?.path.split(' › ')[0] === f.path}" style="--d:${d}" tabindex="-1" title="${show(f.path)}, ${size(f.size)}${st ? ', ' + st : ''}"><span class="sp"></span><svg><use href="#i-file"/></svg><span class="n${/ignore|entete/.test(f.state) ? ' off' : ''}">${show(name)}</span>${st ? `<span class="m off">${st}</span>` : ''}${fl && fl.s !== 'info' ? `<span class="m sev ${fl.s}" title="${pl(fl.n.size, 'alerte')}">${fl.n.size}</span>` : ''}</button>`;
      }
    })(R, '', 0);
    $('tree').innerHTML = o
      ? o + (rows > 3000 ? '<p class="note">Liste coupée. Utilise le filtre.</p>' : '')
      : `<p class="note">${files.length ? (bad && !q ? 'Aucun fichier signalé.' : 'Aucun fichier ne correspond.') : 'Aucun fichier.'}</p>`;
    const f = $('tree').querySelector('.node[aria-selected=true]') || $('tree').querySelector('.node');
    if (f) f.tabIndex = 0;
  }
  const text = (r) => {
    const main = r.findings.filter((f) => f.sev !== 'info');
    return `Vigile, ${r.target.name}${r.target.version ? ' ' + r.target.version : ''}${r.target.url ? `\n${r.target.url}` : ''}\n${r.verdict === 'rien' ? 'Rien de louche trouvé (ce n’est pas une garantie)' : r.verdict === 'incomplet' ? 'Scan incomplet' : `${WORD[r.verdict]} : ${pl(main.length, 'alerte')}`}\n${r.stats.files} fichiers, ${r.stats.unread.length} illisibles\n\n${main
      .map(
        (f) =>
          `[${SEV[f.sev]}] ${f.title}\n  ${f.why}\n${f.places
            .slice(0, 3)
            .filter((p) => p.path)
            .map((p) => `  ${p.path}${p.line ? ':' + p.line : ''}`)
            .join('\n')}\n  Que faire : ${todo(f)}`,
      )
      .join('\n\n')}`.replace(
      /https?:\/\/(?!(?:github\.com|huggingface\.co|www\.npmjs\.com|pypi\.org)\b)/g,
      'hxxp://',
    );
  };

  // ——— Commandes ———
  $('form').onsubmit = (e) => {
    e.preventDefault();
    if (running) stop();
    else scan($('link').value);
  };
  $('pick').onclick = () => $('file').click();
  $('file').onchange = (e) => {
    scanFile(e.target.files[0]);
    e.target.value = '';
  };
  $('home').onclick = (e) => {
    e.preventDefault();
    if (running) return stop();
    job++;
    worker?.terminate();
    worker = null;
    $('link').value = '';
    $('log').textContent = '';
    status('Prêt');
    idle();
    $('link').focus();
  };
  $('main').addEventListener('click', (e) => {
    const t = e.target.closest('[data-f],[data-p],[data-d],[data-u],[data-x],[data-from]');
    if (!t) return;
    const d = t.dataset;
    if (d.from) return show_file(cur.path, null, Number(d.from));
    if (d.u) return scan(d.u);
    if (d.x) {
      const x = EX[d.x];
      lastScan = null;
      job++;
      worker?.terminate();
      worker = null;
      return render(x.report, x);
    }
    if (d.f) {
      pick(Number(d.f), Number(d.k || 0), !d.k && t.tagName === 'TR');
      if (innerWidth <= 860)
        $(t.classList.contains('linkish') ? 'p-code' : 'detail').scrollIntoView({ block: 'start' });
      return;
    }
    if (d.d) {
      open.has(d.d) ? open.delete(d.d) : open.add(d.d);
      tree();
      [...$('tree').querySelectorAll('[data-d]')].find((x) => x.dataset.d === d.d)?.focus();
      return;
    }
    const a = marks.get(d.p) || [...marks].find(([k]) => k.startsWith(d.p + ' › '))?.[1];
    const best = a && [...a].sort((x, y) => RANK[y.sev] - RANK[x.sev])[0];
    if (best) pick(best.i, rep.findings[best.i].places.indexOf(best.p), false);
    else show_file(d.p);
    if (innerWidth <= 860) $('p-code').scrollIntoView({ block: 'start' });
  });
  const arrows = (box, q) =>
    $(box).addEventListener('keydown', (e) => {
      const a = [...$(box).querySelectorAll(q)],
        i = a.indexOf(document.activeElement);
      if (i < 0) return;
      const t = a[i];
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const n = a[i + (e.key === 'ArrowDown' ? 1 : -1)];
        if (n) {
          a[i].tabIndex = -1;
          n.tabIndex = 0;
          n.focus();
          if (n.dataset.f) pick(Number(n.dataset.f));
        }
        e.preventDefault();
      } else if (e.key === 'Enter' && t.tagName === 'TR') t.click();
      else if (
        (e.key === 'ArrowRight' && t.getAttribute('aria-expanded') === 'false') ||
        (e.key === 'ArrowLeft' && t.getAttribute('aria-expanded') === 'true')
      ) {
        t.click();
        e.preventDefault();
      }
    });
  arrows('p-list', 'tbody tr');
  arrows('tree', '.node');
  $('filter').oninput = tree;
  $('onlybad').onchange = tree;
  $('verbose').onchange = (e) => {
    $('log').classList.toggle('all', e.target.checked);
    $('log').scrollTop = $('log').scrollHeight;
  };
  const SP = {
    's-tree': ['tree', 1, 'x', 160, () => innerWidth * 0.5],
    's-side': ['side', -1, 'x', 220, () => innerWidth * 0.5],
    's-log': ['log', -1, 'y', 60, () => innerHeight * 0.6],
  };
  const dims = mem.get('dims', {});
  for (const [id, [v, dir, ax, min, max]] of Object.entries(SP)) {
    const s = $(id);
    const set = (n) => {
      dims[v] = Math.round(Math.max(min, Math.min(max(), n)));
      root.style.setProperty('--' + v, dims[v] + 'px');
    };
    const now = () => parseFloat(getComputedStyle(root).getPropertyValue('--' + v));
    if (Number.isFinite(dims[v])) set(dims[v]);
    s.onpointerdown = (e) => {
      const a = ax === 'x' ? e.clientX : e.clientY,
        b = now();
      s.setPointerCapture(e.pointerId);
      s.onpointermove = (m) => set(b + ((ax === 'x' ? m.clientX : m.clientY) - a) * dir);
      s.onpointerup = s.onpointercancel = () => {
        s.onpointermove = null;
        mem.set('dims', dims);
      };
      e.preventDefault();
    };
    s.onkeydown = (e) => {
      const k = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
      if (!k) return;
      set(now() + k * 16 * dir);
      mem.set('dims', dims);
      e.preventDefault();
    };
  }
  const light = () => root.dataset.theme === 'light';
  const paintTheme = () => {
    $('theme').lastElementChild.textContent = light() ? 'Thème sombre' : 'Thème clair';
  };
  if (mem.get('theme')) root.dataset.theme = mem.get('theme');
  paintTheme();
  $('theme').onclick = () => {
    root.dataset.theme = light() ? 'dark' : 'light';
    mem.set('theme', root.dataset.theme);
    paintTheme();
  };
  $('about').onclick = () => $('dlg').showModal();
  $('dlgx').onclick = () => $('dlg').close();
  for (const t of ['dragover', 'drop']) addEventListener(t, (e) => e.preventDefault());
  let drag = 0;
  const dz = (v) => {
    drag = v;
    $('dropzone').hidden = v <= 0;
  };
  addEventListener('dragenter', (e) => {
    if (!running && e.dataTransfer?.types.includes('Files')) dz(drag + 1);
  });
  addEventListener('dragleave', () => dz(Math.max(0, drag - 1)));
  addEventListener('drop', (e) => {
    dz(0);
    if (running) return;
    const f = e.dataTransfer.files[0];
    if (f) scanFile(f);
    else {
      const u = e.dataTransfer.getData('text');
      if (u) scan(u);
    }
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && running) stop();
  });
  const th = $('threats');
  $('st-db').textContent = th
    ? `OpenSSF : liste du ${new Date(th.dataset.date).toLocaleDateString('fr-FR')}`
    : '';
  idle();
  setRun(false);
  const h = location.hash.slice(1);
  if (mode === 'extension') {
    if (h.startsWith('embed')) document.body.classList.add('embed');
    const m = /scan=(.+)$/.exec(h);
    if (m) scan(decodeURIComponent(m[1]));
  }
}

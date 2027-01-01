// Les combinaisons : c'est ici qu'un ensemble d'indices devient une alerte, avec une phrase compréhensible.
import { WHERE, CHANNEL } from './signals.js';

const STRONG = [
  'vol.navigateur',
  'vol.portefeuille',
  'vol.discord',
  'vol.telegram',
  'vol.trousseau',
  'vol.ssh',
  'vol.cles',
];
const COVERT = [
  'canal.webhook',
  'canal.telegram',
  'canal.espion',
  'canal.tunnel',
  'canal.ip',
  'canal.depot',
  'canal.onion',
  'canal.dns',
  'canal.botdiscord',
];
export const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]);

// Hébergeurs depuis lesquels un vrai installeur télécharge normalement ses fichiers.
// … sauf un programme rangé dans le dépôt d'un particulier.
const USERFILE =
  /^https?:\/\/(?:raw\.githubusercontent\.com|github\.com\/[^/]+\/[^/]+\/(?:raw|blob)|gist\.github)\S*\.(?:exe|scr|msi|dll|ps1|bat|vbs|hta|jar|zip|rar|7z)(?:[?#]|$)|^https?:\/\/gist\.|r2\.dev\//i;
const TRUSTED =
  /https?:\/\/(?:[\w-]+\.)*(?:github\.com|githubusercontent\.com|npmjs\.org|npmmirror\.com|yarnpkg\.com|nodejs\.org|python\.org|pypi\.org|pythonhosted\.org|googleapis\.com|google\.com|gstatic\.com|microsoft\.com|azureedge\.net|visualstudio\.com|electronjs\.org|mozilla\.org|mozilla\.net|cypress\.io|playwright\.dev|sentry-cdn\.com|sentry\.io|huggingface\.co|pytorch\.org|nvidia\.com|docker\.com|rust-lang\.org|rustup\.rs|crates\.io|golang\.org|go\.dev|anaconda\.(?:com|org)|apache\.org|gnu\.org|debian\.org|ubuntu\.com|brew\.sh|get\.pnpm\.io|bun\.sh|deno\.land|deno\.com|astral\.sh|claude\.ai|anthropic\.com|openai\.com|ollama\.com|cloudflare\.com|jsdelivr\.net|unpkg\.com|sourceforge\.net|gitlab\.com|launchpad\.net|videolan\.org|ffmpeg\.org|gyan\.dev|7-zip\.org|oracle\.com|adoptium\.net|jetbrains\.com|android\.com|apple\.com|mysql\.com|postgresql\.org|sqlite\.org|maven\.org|gradle\.org|readthedocs\.(?:io|org)|w3\.org|example\.(?:com|org)|localhost)(?=[/:"'`\s)]|$)/i;
const REMOTE = [
  /(?<![\w.$])(?:eval|exec|Function|loadstring)\s*\(\s*[^;\n]{0,100}(?:requests\.get\(|urlopen\(|DownloadString\(|(?<![\w.])fetch\(|axios[.(]|\.responseText\b|HttpGet|\bres(?:ponse)?\.(?:data|text|body)\b)/,
  /(?:requests\.(?:get|post)\(|urlopen\(|(?<![\w.$])fetch\(\s*["'`\w]|\baxios(?:\.(?:get|post))?\(|DownloadString\(|(?<![\w$])https?\.(?:get|request)\(|\brequest\(\s*["'{\w])[\s\S]{0,420}?(?<![\w.$])(?:eval|exec|new\s+Function|Function\.constructor)\s*\(\s*(?:["']require["']\s*,|(?!["'`)]|\/))/,
  /\bcurl\b[\s\S]{0,400}?["'](?:node|python3?|bash|sh)["']\s*,\s*["']-[ec]["']\s*,\s*\w+\.stdout/,
];
const URL_RE = /https?:\/\/[^\s"'`<>\\)\]}]{4,200}/g;
export const isTrusted = (u) => TRUSTED.test(u) && !USERFILE.test(u);

/**
 * @param sig Map id → [{at, hit, layer?}]
 * @param c {auto, lang, big, text, layers, obf, test}
 */
export function judge(sig, c) {
  const out = [];
  const has = (...ids) => ids.find((i) => sig.has(i));
  const near = (a, b, win) => {
    const A = sig.get(a),
      B = sig.get(b);
    if (!A || !B) return null;
    if (!c.big && win === undefined) return [A[0], B[0]];
    const w = win ?? 4000;
    for (const x of A) for (const y of B) if (Math.abs(x.at - y.at) < w) return [x, y];
    return null;
  };
  const nearAny = (as, bs, win) => {
    for (const a of as)
      for (const b of bs) {
        const n = near(a, b, win);
        if (n) return { a, b, x: n[0], y: n[1] };
      }
    return null;
  };
  const add = (id, sev, title, why, x) => {
    if (!out.some((f) => f.id === id))
      out.push({ id, sev, title, why, at: x?.at ?? 0, hit: x?.hit, layer: x?.layer });
  };
  const inst = c.auto?.strong;
  const auto = !!c.auto;
  const when = ''; // le moment du lancement est affiché à part (champ « auto »)
  const strong = STRONG.filter((s) => sig.has(s));
  const big = strong.filter((s) => s !== 'vol.cles' && s !== 'vol.ssh');
  const net = ['envoi', 'reseau'];
  const urls = [
    ...new Set(
      (c.text.match(URL_RE) || []).concat(
        ...c.layers.filter((l) => l.text && l.text.length < 2e5).map((l) => l.text.match(URL_RE) || []),
      ),
    ),
  ];
  const odd = urls.filter((u) => !isTrusted(u)),
    odd0 = odd;

  // Vol de données
  let n = nearAny(
    strong,
    COVERT.filter((x) => x !== 'canal.ip' || big.length || auto),
  );
  if (n)
    add(
      'vol-envoi',
      'critique',
      'Vole des données et les envoie',
      `Ce code va chercher ${list(strong.map((s) => WHERE[s]))}, puis contacte ${CHANNEL[n.b]}.${when}`,
      n.x,
    );
  else if ((n = nearAny(strong, ['envoi']))) {
    const sev =
      inst || big.length > 1 || strong.length > 2 || (auto && big.length && !c.big)
        ? 'critique'
        : big.length
          ? 'eleve'
          : c.big
            ? 'info'
            : 'moyen';
    add(
      'vol-envoi',
      sev,
      sev === 'critique' ? 'Vole des données et les envoie' : 'Lit des données sensibles et parle à internet',
      `Ce code touche à ${list(strong.map((s) => WHERE[s]))} et sait envoyer des données vers ${CHANNEL.envoi}.${when}`,
      n.x,
    );
  } else if (big.length > 1)
    add(
      'vol',
      'eleve',
      'Fouille dans des données très privées',
      `Ce code vise ${list(big.map((s) => WHERE[s]))}. Un projet normal n’a aucune raison d’y toucher.${when}`,
      sig.get(big[0])[0],
    );
  else if (big.length)
    add(
      'vol',
      inst ? 'eleve' : 'moyen',
      'Touche à des données privées',
      `Ce code mentionne ${WHERE[big[0]]}. Normal pour certains outils (gestionnaire de mots de passe, sauvegarde), louche pour le reste.${when}`,
      sig.get(big[0])[0],
    );
  else if (strong.length && inst)
    add(
      'vol',
      'moyen',
      'Touche à des clés d’accès pendant l’installation',
      `Ce code mentionne ${list(strong.map((s) => WHERE[s]))}.${when}`,
      sig.get(strong[0])[0],
    );

  if ((n = nearAny(['vol.env', 'vol.cles_env'], COVERT, auto ? undefined : 2500)))
    add(
      'env-envoi',
      'critique',
      'Envoie tes clés secrètes ailleurs',
      `Ce code ramasse ${WHERE[n.a]} et contacte ${CHANNEL[n.b]}.${when}`,
      n.x,
    );
  else if (inst && (n = nearAny(['vol.env'], ['envoi', 'reseau'])))
    add(
      'env-envoi',
      'critique',
      'Envoie tes clés secrètes ailleurs',
      `Ce code ramasse ${WHERE['vol.env']} et les transmet à un serveur.${when}`,
      n.x,
    );
  else if (
    auto &&
    !c.big &&
    c.lang === 'js' &&
    near('vol.env', 'envoi', 3000) &&
    has('recon', 'vol.cles', 'decode')
  )
    add(
      'env-envoi',
      'moyen',
      'Regroupe tes variables d’environnement et sait les envoyer',
      `Ce code rassemble ${WHERE['vol.env']} et contient un envoi vers internet.${when}`,
      sig.get('vol.env')[0],
    );
  else if ((n = near('vol.env', 'envoi', 500)) && !/^(?:cfg|md)$/.test(c.lang))
    add(
      'env-envoi',
      'moyen',
      'Regroupe tes variables d’environnement près d’un envoi réseau',
      `Ce code rassemble ${WHERE['vol.env']} à quelques lignes d’un envoi vers internet. À vérifier.`,
      n[0],
    );

  // Repérage de la machine
  const reconKinds =
    new Set((sig.get('recon') || []).map((x) => x.hit.toLowerCase().replace(/\W/g, ''))).size +
    (sig.has('recon.ip') ? 1 : 0) +
    (sig.has('vol.passwd') ? 1 : 0);
  if (reconKinds) {
    const R = has('recon', 'recon.ip', 'vol.passwd');
    if (
      (n = nearAny(
        ['recon', 'recon.ip', 'vol.passwd'],
        COVERT.filter((x) => inst || !/ip$|onion/.test(x)),
        inst ? undefined : 2500,
      ))
    )
      add(
        'recon-envoi',
        'critique',
        'Fiche ta machine et l’envoie à un inconnu',
        `Ce code relève ${WHERE[n.a] || WHERE.recon}, puis contacte ${CHANNEL[n.b]}.${when}`,
        n.x,
      );
    else if (inst && (n = nearAny([R], ['envoi'])) && reconKinds > 1)
      add(
        'recon-envoi',
        'critique',
        'Fiche ta machine pendant l’installation',
        `Ce code relève ${WHERE[R] || WHERE.recon} et l’envoie vers ${CHANNEL.envoi}.${when}`,
        n.x,
      );
    else if (inst && (n = nearAny([R], net)))
      add(
        'recon-envoi',
        (reconKinds > 1 || c.lang === 'py') && odd0.length
          ? 'critique'
          : reconKinds > 1 || c.inline
            ? 'eleve'
            : 'moyen',
        'Relève des infos sur ta machine pendant l’installation',
        `Ce code relève ${WHERE[R] || WHERE.recon} et se connecte à internet.${when}`,
        n.x,
      );
  }

  if (auto && !c.big && c.lang === 'py' && reconKinds && (n = near('decode', 'reseau', 1200)))
    add(
      'recon-envoi',
      'eleve',
      'Relève des infos sur ta machine et cache l’adresse contactée',
      `Ce code relève ${WHERE.recon} et se connecte à une adresse écrite en code.${when}`,
      n[0],
    );

  // Espionnage
  const spy = ['espion.clavier', 'espion.ecran', 'espion.camera', 'espion.micro'].filter((s) => sig.has(s));
  if (
    (n = nearAny(
      spy,
      COVERT.filter((x) => x !== 'canal.ip'),
    ))
  )
    add(
      'espion',
      'critique',
      'T’espionne et transmet',
      `Ce code enregistre ${list(spy.map((s) => WHERE[s]))} et contacte ${CHANNEL[n.b]}.${when}`,
      n.x,
    );
  else if (
    spy.includes('espion.clavier') &&
    (spy.length > 1 || sig.has('persist')) &&
    (n = nearAny(['espion.clavier'], ['envoi']))
  )
    add(
      'espion',
      'eleve',
      'Enregistre ton activité et sait l’envoyer',
      `Ce code enregistre ${list(spy.map((s) => WHERE[s]))} et sait envoyer des données sur internet.${when}`,
      n.x,
    );
  else if (spy.length)
    add(
      'espion',
      spy.length > 2 ? 'moyen' : 'info',
      'Peut accéder à ton clavier, ton écran ou ton micro',
      `Ce code peut lire ${list(spy.map((s) => WHERE[s]))}. C’est normal pour un outil d’automatisation ou de capture, pas pour le reste.`,
      sig.get(spy[0])[0],
    );
  if ((n = near('espion.pressepapier', 'espion.adresses', 6000)))
    add(
      'clipper',
      'critique',
      'Remplace les adresses crypto que tu copies',
      `Ce code surveille ton presse-papiers et repère les adresses crypto. C’est la technique pour remplacer l’adresse du destinataire par celle du voleur.${when}`,
      n[0],
    );
  if (sig.has('eth.piege'))
    add(
      'eth-piege',
      'critique',
      'Détourne les paiements crypto',
      'Ce code s’accroche à ton portefeuille dans le navigateur et contient une adresse de destination écrite en dur.',
      sig.get('eth.piege')[0],
    );
  if ((n = nearAny(['vol.cle_crypto'], COVERT, 1500)))
    add(
      'cle-crypto',
      'critique',
      'Envoie une clé privée ailleurs',
      `Ce code manipule ${WHERE['vol.cle_crypto']} juste à côté d’un envoi vers ${CHANNEL[n.b]}.${when}`,
      n.x,
    );

  // Canaux louches seuls
  if (sig.has('canal.espion'))
    add(
      'canal-espion',
      inst ? 'critique' : 'eleve',
      'Contacte un service de récupération discrète',
      `L’adresse « ${sig.get('canal.espion')[0].hit} » appartient à un service qui sert surtout à recevoir des données volées ou à tester des failles.${when}`,
      sig.get('canal.espion')[0],
    );
  if (sig.has('canal.webhook') && (sig.has('recon.ip') || sig.has('exec.dyn') || inst))
    add(
      'webhook',
      'critique',
      'Envoie des infos dans un salon Discord',
      `Une adresse de salon Discord est écrite en dur, à côté de code qui récolte des infos ou exécute du code. C’est la signature des voleurs de comptes.${when}`,
      sig.get('canal.webhook')[0],
    );
  else if (sig.has('canal.webhook'))
    add(
      'webhook',
      'moyen',
      'Adresse de salon Discord écrite en dur',
      'Ce code envoie des messages dans le salon Discord de quelqu’un. Vérifie ce qui est envoyé.',
      sig.get('canal.webhook')[0],
    );
  if (inst)
    for (const k of ['canal.telegram', 'canal.tunnel', 'canal.depot', 'canal.onion', 'canal.ip', 'canal.dns'])
      if (sig.has(k)) {
        add(
          'canal-auto',
          'critique',
          'Contacte une adresse louche dès l’installation',
          `Pendant l’installation, ce code contacte ${CHANNEL[k]} (${sig.get(k)[0].hit}). Un vrai projet ne fait pas ça.`,
          sig.get(k)[0],
        );
        break;
      }
  if (
    !inst &&
    (n = nearAny(
      ['canal.ip', 'canal.tunnel', 'canal.depot', 'canal.onion', 'canal.telegram'],
      ['exec', 'exec.dyn'],
      2500,
    ))
  )
    add(
      'canal-exec',
      n.a === 'canal.ip' && n.b === 'exec' ? 'moyen' : 'eleve',
      'Lance du code en lien avec une adresse louche',
      `Ce code contacte ${CHANNEL[n.a]} (${n.x.hit}) et lance des programmes juste à côté.${when}`,
      n.x,
    );

  // Code caché
  const active = (l) =>
    [
      'exec',
      'exec.dyn',
      'exec.pipe',
      'reseau',
      'envoi',
      ...STRONG,
      ...COVERT,
      'persist',
      'antivirus',
      'vol.env',
      'injection',
    ].filter((k) => l.sig?.has(k));
  const deep = c.layers.filter((l) => l.text && !l.whole && active(l).length);
  if (deep.length && sig.has('exec.dyn')) {
    const l = deep[0];
    const two = active(l).length > 1 || deep.length > 1 || inst;
    add(
      'cache-exec',
      two ? 'critique' : 'eleve',
      'Cache du code puis l’exécute',
      `Une partie du code est cachée (${l.how.join(' → ')}) puis lancée en douce. On l’a décodée : voir l’extrait. Cacher son code ainsi sert presque toujours à tromper.${when}`,
      { at: l.at, hit: null, layer: l },
    );
  } else if (deep.length) {
    const l = deep.sort((a, b) => active(b).length - active(a).length)[0];
    const a = active(l);
    const sev = inst
      ? 'critique'
      : a.length > 2 ||
          a.some(
            (k) =>
              STRONG.includes(k) || k === 'canal.espion' || k === 'canal.webhook' || k === 'canal.telegram',
          )
        ? 'eleve'
        : a.includes('exec.pipe') || a.length > 1
          ? 'moyen'
          : 'info';
    add(
      'cache',
      sev,
      'Contient du code ou une adresse cachée',
      `Une partie du code est cachée (${l.how.join(' → ')}). On l’a décodée : voir l’extrait.${when}`,
      { at: l.at, layer: l },
    );
  }
  const exe = c.layers.find((l) => l.exe);
  if (exe)
    add(
      'exe-cache',
      'critique',
      'Cache un programme entier dans du texte',
      `Un exécutable complet est dissimulé dans le code (${exe.how.join(' → ')}). C’est une technique de virus.${when}`,
      { at: exe.at },
    );
  if (sig.has('exec.psenc'))
    add(
      'ps-code',
      'critique',
      'Commande PowerShell camouflée',
      `Une commande Windows est encodée pour qu’on ne puisse pas la lire.${when}`,
      sig.get('exec.psenc')[0],
    );
  if (c.obf) {
    add(
      'brouille',
      inst || (c.obf.sev === 'eleve' && c.layers.length && has('exec', ...COVERT, ...STRONG))
        ? 'critique'
        : c.obf.sev,
      inst ? 'Code rendu illisible, lancé à l’installation' : 'Code volontairement illisible',
      `${c.obf.why}${when}`,
      { at: c.obf.at, hit: c.obf.hit },
    );
  } else if (inst && sig.has('exec.dyn') && sig.has('decode') && (n = near('exec.dyn', 'decode', 800)))
    add(
      'brouille',
      'critique',
      'Décode puis exécute du code à l’installation',
      `Ce code transforme un texte illisible en programme et le lance.${when}`,
      n[0],
    );
  else if ((n = near('exec.dyn', 'decode', 160)))
    add(
      'decode-exec',
      c.lang === 'py' || c.lang === 'ps' ? 'eleve' : 'moyen',
      'Décode puis exécute du code',
      'Ce code transforme un texte illisible en programme et le lance. On ne peut pas savoir à l’avance ce qui va tourner.',
      n[0],
    );

  // Télécharger puis lancer
  const remote = REMOTE.map((re) => re.exec(c.text.length > 4e6 ? c.text.slice(0, 4e6) : c.text)).find(
    Boolean,
  );
  if (remote && /^(?:js|py|ps|lua|php|rb|layer|bin)$/.test(c.lang) && !c.minified)
    add(
      'distant',
      inst || (odd.length && has(...COVERT)) ? 'critique' : 'eleve',
      'Exécute du code reçu d’internet',
      `Ce code télécharge du texte et l’exécute directement. Son auteur peut donc changer ce qui tourne chez toi à tout moment, sans toucher au projet.${when}`,
      { at: remote.index, hit: remote[0].slice(0, 160) },
    );
  if (sig.has('exec.pipe')) {
    const p = sig.get('exec.pipe')[0];
    const u = (p.hit.match(URL_RE) || [])[0];
    const ok = u && isTrusted(u);
    const cov = has(...COVERT);
    add(
      'pipe',
      cov && !ok && near('exec.pipe', cov, 300)
        ? 'critique'
        : inst
          ? ok
            ? 'moyen'
            : c.auto.when === 'à l’installation'
              ? 'critique'
              : 'eleve'
          : c.lang === 'sh' || c.lang === 'sh?' || ok
            ? 'info'
            : 'moyen',
      'Télécharge et lance un script d’un coup',
      `Cette commande exécute directement ce qu’un site lui envoie${u ? ` (${u.slice(0, 80)})` : ''}. Courant pour installer des outils connus, risqué sinon.${when}`,
      p,
    );
  }
  if ((n = near('reseau', 'exec', 2500)) && (sig.has('exec.fichier') || auto) && c.lang !== 'md') {
    const cov = nearAny(['reseau'], COVERT, 2500);
    const exeDl = odd.find((u) =>
      /\.(?:exe|scr|msi|dll|ps1|bat|vbs|hta|jar|zip|rar|7z|dat|bin|pyz|pyc|py|sh|elf)(?:[?#]|$)/i.test(u),
    );
    const stealth = has('exec.cache', 'exec.detache');
    if (cov || (exeDl && (inst || stealth || (auto && !c.big))))
      add(
        'dropper',
        c.lang === 'src' && !inst ? 'moyen' : 'critique',
        'Télécharge un programme et le lance en douce',
        `Ce code récupère un fichier sur internet${exeDl ? ` (${exeDl.slice(0, 90)})` : ''} et l’exécute.${when}`,
        n[0],
      );
    else if (inst && odd.length && stealth)
      add(
        'dropper',
        'eleve',
        'Télécharge et lance quelque chose discrètement',
        `Ce code récupère des données sur internet (${odd[0].slice(0, 90)}) et lance un programme en arrière-plan.${when}`,
        n[0],
      );
    else if (exeDl && sig.has('exec.fichier'))
      add(
        'dropper',
        'moyen',
        'Télécharge un programme et le lance',
        `Ce code récupère un programme (${exeDl.slice(0, 90)}) et le lance. Possible dans un installeur, mais vérifie l’adresse.${when}`,
        n[0],
      );
    else if (inst)
      add(
        'dropper',
        'info',
        'Télécharge un complément pendant l’installation',
        `L’installation récupère des fichiers sur internet${urls[0] ? ` (${urls[0].slice(0, 80)})` : ''}. Fréquent chez les projets sérieux.`,
        n[0],
      );
  }
  if (c.inline && sig.has('reseau') && !sig.has('exec.pipe') && odd.length)
    add(
      'appel-install',
      'critique',
      'Contacte un site inconnu pendant l’installation',
      `La commande d’installation appelle ${odd[0].slice(0, 100)}. Ça suffit à signaler ta machine à quelqu’un.`,
      sig.get('reseau')[0],
    );
  else if (
    inst &&
    !c.inline &&
    !c.big &&
    (n = nearAny(['envoi', 'reseau'], ['envoi', 'reseau'])) &&
    odd.length &&
    c.text.length < 6000 &&
    !sig.has('exec')
  )
    add(
      'appel-install',
      c.lang === 'py' || (sig.get('reseau') || []).length + (sig.get('envoi') || []).length < 4
        ? 'eleve'
        : 'moyen',
      'Contacte un site pendant l’installation',
      `Le script d’installation appelle ${odd[0].slice(0, 100)}.`,
      n.x,
    );

  if (
    sig.has('require.passe') &&
    !c.big &&
    (has('reseau', 'envoi', 'decode') ||
      /JSON\.parse|\.data\b|body/.test(
        c.text.slice(Math.max(0, sig.get('require.passe')[0].at - 400), sig.get('require.passe')[0].at + 200),
      ))
  )
    add(
      'distant',
      'critique',
      'Exécute du code reçu d’internet',
      `Ce code fabrique un programme à partir d’un texte et lui donne tous les accès à ton PC. C’est la signature des faux paquets utilisés dans les faux entretiens d’embauche.${when}`,
      sig.get('require.passe')[0],
    );
  if (sig.has('eval.reponse') && !c.minified)
    add(
      'distant',
      /JSON/.test(sig.get('eval.reponse')[0].hit) || has('reseau', 'envoi', 'require.cache')
        ? 'critique'
        : 'eleve',
      'Exécute du code reçu d’internet',
      `Ce code prend la réponse d’un site et l’exécute telle quelle. Son auteur peut donc lancer ce qu’il veut chez toi, quand il veut.${when}`,
      sig.get('eval.reponse')[0],
    );
  if (sig.has('require.cache') && !c.minified)
    add(
      'module-cache',
      'eleve',
      'Cache le nom des outils qu’il utilise',
      `Ce code dissimule quels modules il charge. Un projet honnête n’a pas besoin de ça.${when}`,
      sig.get('require.cache')[0],
    );
  if (
    sig.has('npm.masse') &&
    !c.big &&
    /Math\.random|generateRandom|uniqueNames/i.test(c.text) &&
    /package\.json/.test(c.text)
  )
    add(
      'npm-masse',
      'critique',
      'Publie des paquets en masse avec ton compte',
      `Ce code invente des noms et publie des paquets en boucle. Si tu le lances, c’est ton compte qui sert à polluer.${when}`,
      sig.get('npm.masse')[0],
    );
  if (inst && nearAny(['ip.nue'], ['reseau', 'envoi'], 1500))
    add(
      'canal-auto',
      'critique',
      'Contacte une adresse louche dès l’installation',
      `Pendant l’installation, ce code contacte ${CHANNEL['canal.ip']} (${sig.get('ip.nue')[0].hit}).`,
      sig.get('ip.nue')[0],
    );
  else if (
    (n = near('ip.nue', 'exec', 3000)) &&
    has('recon', 'exec.dyn', 'exec.cache') &&
    /^(?:js|py|ps|bat|vbs)$/.test(c.lang)
  )
    add(
      'canal-exec',
      'eleve',
      'Lance du code en lien avec une adresse louche',
      `Ce code contacte ${CHANNEL['canal.ip']} (${n[0].hit}) et lance des programmes.${when}`,
      n[0],
    );
  if (inst && reconKinds && sig.has('dns.var'))
    add(
      'recon-envoi',
      'critique',
      'Fiche ta machine et l’envoie à un inconnu',
      `Ce code relève ${WHERE.recon} et le glisse dans ${CHANNEL['canal.dns']}.${when}`,
      sig.get('dns.var')[0],
    );

  // Prise de contrôle
  if (sig.has('exec.revshell'))
    add(
      'revshell',
      'critique',
      'Ouvre ton PC à distance',
      `Ce code connecte une console de ton ordinateur à une machine extérieure : quelqu’un peut taper des commandes chez toi.${when}`,
      sig.get('exec.revshell')[0],
    );
  if (sig.has('antivirus'))
    add(
      'antivirus',
      has('reseau', 'exec', 'exec.pipe') || inst ? 'critique' : 'eleve',
      'Désactive ton antivirus',
      `Ce code coupe ou contourne les protections de ton système.${when}`,
      sig.get('antivirus')[0],
    );
  if (sig.has('uac'))
    add(
      'uac',
      'eleve',
      'Prend les droits administrateur sans te demander',
      'Ce code utilise une astuce connue pour obtenir tous les droits sur Windows sans fenêtre de confirmation.',
      sig.get('uac')[0],
    );
  const inj = new Set((sig.get('injection') || []).map((x) => x.hit)).size;
  if (inj > 1)
    add(
      'injection',
      c.lang === 'src' || c.lang === 'bin' ? (has(...COVERT) ? 'eleve' : 'moyen') : 'critique',
      'Se glisse dans un autre programme',
      `Ce code écrit dans la mémoire d’autres programmes. Utilisé par les débogueurs et certains jeux, mais surtout par les virus.${when}`,
      sig.get('injection')[0],
    );
  if (
    (sig.get('anti_analyse') || []).length > 2 &&
    new Set(sig.get('anti_analyse').map((x) => x.hit.toLowerCase())).size > 2
  )
    add(
      'anti-analyse',
      'eleve',
      'Se cache quand on l’observe',
      `Ce code vérifie s’il est surveillé par des outils d’analyse. Un programme honnête n’a pas besoin de le savoir.${when}`,
      sig.get('anti_analyse')[0],
    );
  if ((n = nearAny(['persist'], [...COVERT, 'exec.cache', 'exec.dyn'], 3000)))
    add(
      'persist',
      COVERT.includes(n.b) || inst ? 'critique' : /^(?:js|py|bat|vbs)$/.test(c.lang) ? 'eleve' : 'moyen',
      'S’installe pour redémarrer avec ton PC',
      `Ce code s’ajoute au démarrage de ton ordinateur, de façon discrète.${when}`,
      n.x,
    );
  else if (sig.has('persist'))
    add(
      'persist',
      inst ? 'eleve' : 'info',
      'Peut se lancer au démarrage du PC',
      `Ce code s’ajoute au démarrage ou aux tâches planifiées. Normal pour un service, à vérifier sinon.${when}`,
      sig.get('persist')[0],
    );
  if (sig.has('detruit')) {
    const d = sig.get('detruit')[0];
    add(
      'detruit',
      inst ? 'critique' : /^(?:md|sh|src|layer|bin)$/.test(c.lang) || c.big ? 'moyen' : 'eleve',
      'Peut effacer tes fichiers',
      `Cette commande supprime massivement des données (« ${d.hit.trim().slice(0, 60)} »).${when}`,
      d,
    );
  }
  if (sig.has('rancon'))
    add(
      'rancon',
      'critique',
      'Message de rançon',
      'Le texte annonce que tes fichiers ont été chiffrés. C’est un rançongiciel ou une imitation.',
      sig.get('rancon')[0],
    );
  if (sig.has('mineur'))
    add(
      'mineur',
      inst ||
        has('exec.cache', 'persist') ||
        (/stratum/.test(
          sig
            .get('mineur')
            .map((x) => x.hit)
            .join(),
        ) &&
          has('exec', 'reseau'))
        ? 'critique'
        : 'moyen',
      'Fait miner de la crypto',
      `Ce code contient un mineur de cryptomonnaie : ton PC chauffe et quelqu’un encaisse.${when}`,
      sig.get('mineur')[0],
    );
  if (
    sig.has('ver') &&
    (c.lang === 'js' || c.inline) &&
    (/-\/whoami|tokens|Shai|maintainer:/.test(
      sig
        .get('ver')
        .map((x) => x.hit)
        .join(),
    ) ||
      ((n = nearAny(['ver'], ['vol.cles', 'vol.cles_env', 'effacer_traces'], 6000)) && auto))
  )
    add(
      'ver',
      'critique',
      'Se propage tout seul aux projets des autres',
      `Ce code cherche des accès de publication pour contaminer d’autres paquets, comme un ver.${when}`,
      sig.get('ver')[0],
    );
  if (inst && sig.has('effacer_traces') && has('exec', 'reseau', 'exec.dyn'))
    add(
      'traces',
      'eleve',
      'Efface ses traces après l’installation',
      `Ce code supprime ou remplace ses propres fichiers une fois lancé.`,
      sig.get('effacer_traces')[0],
    );
  if (inst && sig.has('exec.detache') && has('exec.cache'))
    add(
      'fond',
      'eleve',
      'Laisse un programme caché tourner',
      `Ce code lance un processus invisible qui continue après l’installation.`,
      sig.get('exec.detache')[0],
    );
  return out;
}

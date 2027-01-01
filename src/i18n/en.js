// English. Keys are the French texts used in the code ; {0}, {1}… are filled in at display time.
export const EN = {
  // ——— Words and units ———
  ' : ': ': ',
  ', puis ': ', then ',
  o: 'B',
  Ko: 'KB',
  Mo: 'MB',
  'car.': 'chars',
  '[{0} car. invisibles]': '[{0} invisible chars]',
  '{0} sur {1}': '{0} of {1}',
  fichier: 'file',
  fichiers: 'files',
  ligne: 'line',
  lignes: 'lines',
  alerte: 'alert',
  alertes: 'alerts',
  'autre alerte': 'other alert',
  'autres alertes': 'other alerts',
  endroit: 'place',
  endroits: 'places',
  illisible: 'unreadable',
  illisibles: 'unreadable',
  vérifié: 'checked',
  vérifiés: 'checked',
  aucun: 'none',
  'aucune déclarée': 'none declared',
  'fichier signalé': 'flagged file',
  'fichiers signalés': 'flagged files',
  'fichier n’a pas pu être lu': 'file could not be read',
  'fichiers n’ont pas pu être lus': 'files could not be read',

  // ——— Levels and verdicts ———
  Critique: 'Critical',
  Sérieux: 'Serious',
  'À vérifier': 'Check',
  Info: 'Info',
  Danger: 'Danger',
  Prudence: 'Caution',
  'Rien de louche': 'Nothing suspicious',
  Incomplet: 'Incomplete',
  'Rien de louche trouvé': 'Nothing suspicious found',
  'Rien de louche trouvé (ce n’est pas une garantie)': 'Nothing suspicious found (this is not a guarantee)',
  'Scan incomplet': 'Incomplete scan',
  'Analyse en cours': 'Scanning',
  'Analyse impossible': 'Scan failed',
  'N’installe pas ce projet.': 'Do not install this project.',
  'Regarde les lignes signalées avant d’installer.': 'Look at the flagged lines before you install.',
  '{0} alertes critiques.': '{0} critical alerts.',
  'Il se présente comme un outil de sécurité (« {0} ») : certains comportements peuvent être voulus.':
    'It describes itself as a security tool (“{0}”), so some of this may be intentional.',
  'Ce résultat ne dit pas si le projet est sûr.':
    'This result does not tell you whether the project is safe.',
  'Aucun comportement dangereux connu dans {0}.': 'No known dangerous behavior in {0}.',
  'Un point mineur': '1 minor point',
  '{0} points mineurs': '{0} minor points',
  '{0} à vérifier : {1}.': '{0} to check: {1}.',
  'Des extraits suspects figurent dans ses fichiers de test, mais rien ne les lance automatiquement.':
    'Its test files contain suspicious snippets, but nothing runs them automatically.',
  'Ce n’est pas une garantie.': 'This is not a guarantee.',

  // ——— Interface ———
  'Vigile, revenir à l’accueil': 'Vigile, back to start',
  'Lien ou commande d’installation': 'Link or install command',
  'github.com/auteur/projet, npm:paquet, pip install paquet':
    'github.com/owner/project, npm:package, pip install package',
  Analyser: 'Scan',
  Arrêter: 'Stop',
  'Ouvrir un ZIP': 'Open a ZIP',
  'Ouvrir une archive ZIP, TGZ ou WHL. Tu peux aussi la déposer n’importe où dans la fenêtre.':
    'Open a ZIP, TGZ or WHL archive. You can also drop it anywhere in the window.',
  Prêt: 'Ready',
  Ouverture: 'Opening',
  Lecture: 'Reading',
  Analyse: 'Scanning',
  'Programmes et modèles': 'Programs and models',
  Échec: 'Failed',
  Arrêté: 'Stopped',
  'Terminé en {0} s': 'Done in {0} s',
  'Téléchargement : {0}': 'Downloading: {0}',
  Fichiers: 'Files',
  Signalés: 'Flagged',
  'Filtrer par nom': 'Filter by name',
  'Filtrer les fichiers par nom': 'Filter files by name',
  'Arborescence des fichiers analysés': 'Tree of scanned files',
  'Largeur de l’arborescence': 'File tree width',
  'Largeur du détail': 'Detail width',
  'Hauteur du journal': 'Log height',
  Verdict: 'Verdict',
  Alertes: 'Alerts',
  Inspecteur: 'Inspector',
  'Détail et vérifications': 'Details and checks',
  'Vérifications effectuées': 'Checks performed',
  Journal: 'Log',
  'Journal d’analyse': 'Scan log',
  'Chaque fichier lu': 'Every file read',
  'Aucun projet ouvert': 'No project open',
  'Lecture en cours': 'Reading',
  'Thème clair': 'Light theme',
  'Thème sombre': 'Dark theme',
  English: 'Français',
  Fermer: 'Close',
  'Dépose l’archive pour l’analyser': 'Drop the archive to scan it',
  'Relancer l’analyse': 'Scan again',
  'Copier le rapport': 'Copy report',
  Copié: 'Copied',
  'Copie refusée': 'Copy blocked',
  Niveau: 'Level',
  'Ce qui a été trouvé': 'What was found',
  Endroit: 'Where',
  'Se lance': 'Runs',
  'Se lance tout seul': 'Runs by itself',
  'Que faire': 'What to do',
  Règle: 'Rule',
  'sur cette ligne, voir la liste.': 'on this line, see the list.',
  'Cette alerte concerne le projet entier, pas un fichier précis.':
    'This alert is about the whole project, not one file.',
  'Le contenu de ce fichier n’est pas inclus dans le rapport d’exemple.':
    'This file’s content is not included in the sample report.',
  'Fichier binaire, 512 premiers octets.': 'Binary file, first 512 bytes.',
  ', extraits': ', excerpts',
  'Décodé depuis {0} :': 'Decoded from {0}:',
  'lignes {0} à {1} non incluses': 'lines {0} to {1} not included',
  'Afficher les lignes {0} à {1}': 'Show lines {0} to {1}',
  'Liste coupée. Utilise le filtre.': 'List cut short. Use the filter.',
  'Aucun fichier signalé.': 'No flagged files.',
  'Aucun fichier ne correspond.': 'No matching files.',
  'Aucun fichier.': 'No files.',
  'non lu': 'not read',
  verrouillé: 'locked',
  bin: 'bin',
  modèle: 'model',
  'lien non ouvert : {0}': 'link not opened: {0}',
  'rapport enregistré : {0}': 'report saved: {0}',
  'rapport non enregistré : {0}': 'report not saved: {0}',
  'analyse arrêtée': 'scan stopped',
  'erreur interne': 'internal error',
  'adresse non autorisée': 'address not allowed',
  'trop de rapports du même nom': 'too many reports with the same name',
  Installer: 'Install',
  'Télécharger l’application': 'Get the desktop app',
  'Code source': 'Source code',

  // ——— Start screen ———
  'Colle un lien GitHub, Hugging Face, npm ou PyPI, une commande d’installation, ou ouvre un ZIP. Le code est lu, jamais exécuté.':
    'Paste a GitHub, Hugging Face, npm or PyPI link, an install command, or open a ZIP. The code is read, never run.',
  'Dans cette version en ligne, seuls les ZIP peuvent être analysés.':
    'In this online version, only ZIP files can be scanned.',
  'Les fichiers du projet apparaîtront ici.': 'The project’s files will show up here.',
  Récents: 'Recent',
  'Rapports d’exemple, sur de vrais paquets': 'Sample reports, on real packages',
  'Plugin mobile légitime, piraté par un ver': 'Legitimate mobile plugin, hijacked by a worm',
  'Faux paquet Python, vol de comptes et de crypto': 'Fake Python package, steals accounts and crypto',
  'Faux paquet npm, exécute du code reçu à distance': 'Fake npm package, runs code received remotely',
  'Paquet sain, pour comparer': 'Healthy package, for comparison',
  'Ce qui est vérifié': 'What gets checked',
  'Lancement automatique': 'Runs by itself',
  'scripts npm, setup.py, tâches VS Code, compilation, assistants IA':
    'npm scripts, setup.py, VS Code tasks, build steps, AI assistants',
  'Code caché': 'Hidden code',
  'base64, zlib, XOR, texte inversé, caractères invisibles, code hors de l’écran':
    'base64, zlib, XOR, reversed text, invisible characters, off-screen code',
  Comportements: 'Behavior',
  'vol de mots de passe, de clés ou de crypto, espionnage, prise de contrôle à distance':
    'stealing passwords, keys or crypto, spying, remote control',
  'Modèles d’IA': 'AI models',
  'fichiers pickle et PyTorch, lus sans être chargés': 'pickle and PyTorch files, read without loading them',
  Programmes: 'Programs',
  'type réel, signature, archives imbriquées ou verrouillées':
    'real type, signature, nested or locked archives',
  Dépendances: 'Dependencies',
  'liste OpenSSF des paquets piégés, noms imitant un paquet connu':
    'OpenSSF list of malicious packages, lookalike names',

  // ——— Checks table ———
  Source: 'Source',
  'dépôt GitHub': 'GitHub repository',
  'dépôt Hugging Face': 'Hugging Face repository',
  'paquet npm': 'npm package',
  'paquet PyPI': 'PyPI package',
  'archive locale': 'local archive',
  'paquet archivé': 'archived package',
  ', plus {0} dans des archives': ', plus {0} inside archives',
  'Lus en entier': 'Fully read',
  'Images, médias, données': 'Images, media, data',
  '{0}, contenu non lu': '{0}, content not read',
  Illisibles: 'Unreadable',
  'Projet tronqué': 'Project cut short',
  'Couches cachées décodées': 'Hidden layers decoded',
  'Programmes compilés': 'Compiled programs',
  'Modules appelés par les modèles': 'Modules called by models',
  '{0}, dont des modules interdits ou inconnus': '{0}, some forbidden or unknown',
  '{0}, tous attendus': '{0}, all expected',
  'Liste OpenSSF': 'OpenSSF list',
  'correspondance trouvée': 'match found',
  'aucune correspondance': 'no match',
  'rien à comparer': 'nothing to compare',
  'non chargée': 'not loaded',
  'Dépôt créé le': 'Repository created',
  'non vérifié': 'not checked',
  Étoiles: 'Stars',
  'Code exécuté': 'Code executed',
  'OpenSSF : {0} entrées{1}': 'OpenSSF: {0} entries{1}',
  'OpenSSF : liste du {0}': 'OpenSSF: list of {0}',
  'Liste OpenSSF non chargée': 'OpenSSF list not loaded',

  // ——— Reliability ———
  'Fiabilité et limites': 'Accuracy and limits',
  'Mesure faite en janvier 2027 sur des échantillons qui n’ont pas servi à régler l’outil, avant l’ajout de la liste OpenSSF. Source : base publique de Datadog.':
    'Measured in January 2027 on samples that were not used to tune the tool, before the OpenSSF list was added. Source: Datadog’s public dataset.',
  Échantillons: 'Samples',
  'Alerte levée': 'Flagged',
  Part: 'Share',
  'Paquets npm piratés': 'Hijacked npm packages',
  'Faux paquets npm': 'Malicious npm packages',
  'Faux paquets Python': 'Malicious Python packages',
  'Paquets Python piratés': 'Hijacked Python packages',
  'Skills pour assistants IA': 'AI assistant skills',
  'Projets sains': 'Healthy projects',
  '67 sur 73': '67 of 73',
  '196 sur 248': '196 of 248',
  '150 sur 183': '150 of 183',
  '4 sur 8': '4 of 8',
  '27 sur 70': '27 of 70',
  '10 sur 227': '10 of 227',
  'Sur les 10 projets sains signalés, 7 sont des outils de piratage, d’activation ou de chiffrement de code. Les 3 autres étaient des erreurs, dont 2 corrigées depuis.':
    'Of the 10 healthy projects flagged, 7 are hacking, activation or code encryption tools. The other 3 were mistakes, 2 of them fixed since.',
  'Une analyse sans alerte ne prouve pas qu’un projet est sûr. Environ un paquet malveillant sur cinq n’a pas été détecté.':
    'A scan with no alerts does not prove a project is safe. About one malicious package in five was missed.',
  'Le code téléchargé plus tard par le projet n’est pas visible ici.':
    'Code the project downloads later is not visible here.',
  'L’intérieur d’un programme compilé n’est pas lisible. Seuls son type, sa signature et ses textes sont vérifiés.':
    'The inside of a compiled program cannot be read. Only its type, signature and text are checked.',
  'Rien n’est exécuté. Un ZIP ouvert ici ne quitte pas ton appareil.':
    'Nothing is executed. A ZIP opened here never leaves your device.',

  // ——— What to do ———
  'N’installe pas. Si c’est déjà fait : coupe internet, puis change tes mots de passe depuis un autre appareil.':
    'Do not install it. If you already have: disconnect from the internet, then change your passwords from another device.',
  'N’installe pas ce projet tant que ce composant y figure. S’il est déjà installé, considère que la machine est touchée.':
    'Do not install this project while it includes this component. If it is already installed, treat the machine as compromised.',
  'Vérifie l’orthographe exacte du paquet sur le site officiel de npm ou PyPI.':
    'Check the exact spelling of the package on the official npm or PyPI site.',
  'Demande-toi pourquoi ce composant ne vient pas du dépôt officiel. Sans bonne raison, n’installe pas.':
    'Ask why this component does not come from the official registry. Without a good reason, do not install.',
  'N’ouvre pas ce fichier avec Python. Cherche la version « safetensors » du modèle.':
    'Do not open this file with Python. Look for a “safetensors” version of the model.',
  'Vérifie l’empreinte du fichier sur VirusTotal avant de le lancer.':
    'Check the file’s hash on VirusTotal before running it.',
  'N’ouvre pas ce dossier dans VS Code. Si tu dois le faire, choisis le mode restreint.':
    'Do not open this folder in VS Code. If you must, choose Restricted Mode.',
  'N’installe pas avant d’avoir vérifié à qui appartient l’adresse contactée.':
    'Do not install until you know who owns the address it contacts.',
  'Ne télécharge rien depuis cette page. Cherche le site officiel du logiciel.':
    'Download nothing from this page. Look for the software’s official site.',
  'N’ajoute pas ce fichier à ton assistant IA.': 'Do not add this file to your AI assistant.',
  'Cherche des avis ailleurs et vérifie que le site officiel mène bien à ce projet.':
    'Look for opinions elsewhere and check that the official site links to this project.',
  'Demande-toi si le projet a une raison évidente de faire ça. Sinon, n’installe pas.':
    'Ask whether the project has an obvious reason to do this. If not, do not install.',
  'Lis les lignes surlignées avant d’installer. En cas de doute, essaie dans une machine virtuelle.':
    'Read the highlighted lines before installing. If in doubt, try it in a virtual machine.',

  // ——— Errors ———
  'Ce navigateur bloque l’analyse. Essaie avec un navigateur récent.':
    'This browser blocks the scan. Try a recent browser.',
  'L’analyse s’est arrêtée à cause d’une erreur interne. Essaie avec le ZIP du projet.':
    'The scan stopped because of an internal error. Try the project’s ZIP.',
  'L’analyse a échoué. Essaie avec le ZIP du projet.': 'The scan failed. Try the project’s ZIP.',
  'Ce fichier est abîmé ou n’est pas une archive que je sais ouvrir.':
    'This file is damaged, or is not an archive I can open.',
  'Ce fichier dépasse 400 Mo.': 'This file is over 400 MB.',
  'Lien non reconnu. Exemples : github.com/auteur/projet, npm:paquet, pip install paquet.':
    'Link not recognized. Examples: github.com/owner/project, npm:package, pip install package.',
  'Cette version en ligne n’a pas accès à internet.': 'This online version has no internet access.',
  'Télécharge le ZIP du projet': 'Download the project’s ZIP',
  'sans l’ouvrir, puis dépose-le ici.': 'without opening it, then drop it here.',
  'Télécharge l’archive du projet sans l’ouvrir, puis dépose-la ici.':
    'Download the project’s archive without opening it, then drop it here.',
  'Télécharger le ZIP': 'Download the ZIP',
  'Impossible de joindre {0}.': 'Could not reach {0}.',
  '{0} est introuvable. Vérifie l’orthographe, ou c’est un projet privé.':
    '{0} was not found. Check the spelling, or it may be private.',
  '{0} limite le nombre de demandes. Réessaie un peu plus tard, ou télécharge l’archive et dépose-la ici.':
    '{0} limits the number of requests. Try again later, or download the archive and drop it here.',
  '{0} demande un compte ou une autorisation.': '{0} requires an account or permission.',
  'Réponse inattendue ({0}).': 'Unexpected response ({0}).',
  'Le site': 'The site',
  'Ce projet': 'This project',
  'Ce paquet': 'This package',
  'Ce modèle': 'This model',
  'Ce projet est trop lourd pour être analysé ici.': 'This project is too large to scan here.',
  'La version {0} n’existe pas (ou plus : les versions piratées sont retirées).':
    'Version {0} does not exist, or no longer does: hijacked versions get removed.',
  'Ce paquet n’a plus aucune version disponible.': 'This package has no available version left.',
  'Aucun fichier à analyser pour ce paquet.': 'No files to scan for this package.',
  'Lecture impossible : {0}': 'Could not read: {0}',
  'Ce fichier se trouve dans une archive ou un programme : son contenu brut n’est pas affiché.':
    'This file is inside an archive or a program, so its raw content is not shown.',
  'Fichier verrouillé par un mot de passe : contenu illisible.':
    'Password-protected file: content unreadable.',
  'archive vide ou illisible': 'empty or unreadable archive',
  'index ZIP introuvable': 'ZIP index not found',
  'compression non gérée': 'unsupported compression',
  'ligne sans fin': 'endless line',
  'fichier coupé': 'truncated file',
  'fin inattendue': 'unexpected end',
  'trop long': 'too long',

  // ——— Log ———
  'Téléchargement du code': 'Downloading the code',
  'Lecture de la liste des fichiers': 'Reading the file list',
  'Recherche du paquet': 'Looking up the package',
  'Téléchargement du paquet': 'Downloading the package',
  'ouverture : {0}': 'opening: {0}',
  '{0} fichiers trouvés{1}': '{0} files found{1}',
  ', version ': ', version ',
  'projet très gros : {0} fichiers retenus sur {1}': 'very large project: {0} files kept out of {1}',
  'lu {0}{1} ({2} o)': 'read {0}{1} ({2} B)',
  'non lu : {0}{1} ({2})': 'not read: {0}{1} ({2})',
  'non lu : {0}{1} ({2} Mo, trop lourd)': 'not read: {0}{1} ({2} MB, too large)',
  'lecture terminée : {0} fichiers, {1} Mo, {2}': 'reading done: {0} files, {1} MB, {2}',
  'lancement automatique : {0}, {1} : {2}': 'runs by itself: {0}, {1}: {2}',
  'règle {0} : {1} ({2}{3}{4}{5})': 'rule {0}: {1} ({2}{3}{4}{5})',
  'règles appliquées à {0} fichiers texte, {1} couche(s) cachée(s) décodée(s), {2}':
    'rules applied to {0} text files, {1} hidden layer(s) decoded, {2}',
  'archive ouverte : {0}{1} ({2} fichiers)': 'archive opened: {0}{1} ({2} files)',
  'terminé en {0} s : {1}': 'done in {0} s: {1}',
  danger: 'danger',
  prudence: 'caution',
  'analyse incomplète': 'incomplete scan',
  'rien de louche trouvé': 'nothing suspicious found',

  // ——— When something runs ———
  'à l’installation': 'on install',
  'dès qu’on utilise le paquet': 'when the package is used',
  'au premier import': 'on first import',
  'à chaque démarrage de Python': 'every time Python starts',
  'à chaque démarrage de l’éditeur': 'every time the editor starts',
  'dès que tu ouvres le dossier dans VS Code': 'when you open the folder in VS Code',
  'à l’ouverture du conteneur de développement': 'when the dev container opens',
  'quand ton assistant IA ouvre le projet': 'when your AI assistant opens the project',
  'à la compilation': 'at build time',
  'pendant que tu travailles dans le dossier': 'while you work in the folder',
  'point d’entrée du paquet': 'package entry point',
  'setup.py (lancé par pip)': 'setup.py (run by pip)',
  'fichier .pth': '.pth file',
  'étape de compilation du projet': 'project build step',

  // ——— How code was hidden ———
  hexadécimal: 'hexadecimal',
  'base64 à l’envers': 'reversed base64',
  'texte à l’envers': 'reversed text',
  'échappement \\x': '\\x escapes',
  'liste de nombres': 'list of numbers',
  'codes de caractères': 'character codes',
  'mots découpés': 'split words',
  'tableau brouillé': 'scrambled array',
  'caractères parasites': 'junk characters',
  'variables éclatées': 'split variables',

  // ——— Targets ———
  'les mots de passe et cookies de ton navigateur': 'your browser’s passwords and cookies',
  'tes portefeuilles crypto': 'your crypto wallets',
  'ton compte Discord': 'your Discord account',
  'ta session Telegram': 'your Telegram session',
  'tes clés SSH (l’accès à tes serveurs)': 'your SSH keys (access to your servers)',
  'tes clés d’accès (GitHub, npm, cloud…)': 'your access keys (GitHub, npm, cloud…)',
  'le trousseau de mots de passe de ton Mac': 'your Mac’s password keychain',
  'la liste des comptes de la machine': 'the machine’s list of accounts',
  'toutes tes variables d’environnement (souvent des clés secrètes)':
    'all your environment variables (often secret keys)',
  'tes clés secrètes de développeur': 'your developer secrets',
  'une clé privée ou une phrase secrète crypto': 'a private key or crypto seed phrase',
  'tout ce que tu tapes au clavier': 'everything you type',
  'des captures de ton écran': 'screenshots of your screen',
  'ta webcam': 'your webcam',
  'ton micro': 'your microphone',
  'ton presse-papiers': 'your clipboard',
  'le nom de ton PC et de ton compte': 'your computer and account names',
  'ton adresse IP': 'your IP address',
  'un salon Discord': 'a Discord channel',
  'un bot Telegram': 'a Telegram bot',
  'un bot Discord': 'a Discord bot',
  'un service fait pour récupérer des données en douce': 'a service made for quietly collecting data',
  'une adresse temporaire, difficile à tracer': 'a temporary address that is hard to trace',
  'une adresse IP brute, sans nom de site': 'a raw IP address with no site name',
  'un site de dépôt anonyme': 'an anonymous file-drop site',
  'un site du réseau Tor': 'a Tor site',
  'des requêtes DNS (une technique pour sortir des données discrètement)':
    'DNS requests (a way to leak data quietly)',
  'un serveur sur internet': 'a server on the internet',

  // ——— Alerts: theft ———
  'Vole des données et les envoie': 'Steals data and sends it out',
  'Lit des données sensibles et parle à internet': 'Reads sensitive data and talks to the internet',
  'Ce code va chercher {0}, puis contacte {1}.': 'This code goes for {0}, then contacts {1}.',
  'Ce code touche à {0} et sait envoyer des données vers {1}.':
    'This code touches {0} and can send data to {1}.',
  'Fouille dans des données très privées': 'Digs through very private data',
  'Ce code vise {0}. Un projet normal n’a aucune raison d’y toucher.':
    'This code targets {0}. A normal project has no reason to touch that.',
  'Plusieurs fichiers de ce projet ({0}) vont chercher des mots de passe, cookies ou portefeuilles. Si ce n’est pas exactement ce que tu cherchais, n’installe pas.':
    'Several files in this project ({0}) go for passwords, cookies or wallets. If that is not exactly what you were looking for, do not install it.',
  'Touche à des données privées': 'Touches private data',
  'Ce code mentionne {0}. Normal pour certains outils (gestionnaire de mots de passe, sauvegarde), louche pour le reste.':
    'This code mentions {0}. Normal for some tools (password managers, backups), suspicious for anything else.',
  'Touche à des clés d’accès pendant l’installation': 'Touches access keys during install',
  'Ce code mentionne {0}.': 'This code mentions {0}.',
  'Envoie tes clés secrètes ailleurs': 'Sends your secret keys elsewhere',
  'Ce code ramasse {0} et contacte {1}.': 'This code collects {0} and contacts {1}.',
  'Ce code ramasse {0} et les transmet à un serveur.': 'This code collects {0} and passes them to a server.',
  'Regroupe tes variables d’environnement et sait les envoyer':
    'Gathers your environment variables and can send them',
  'Ce code rassemble {0} et contient un envoi vers internet.':
    'This code gathers {0} and contains an upload to the internet.',
  'Regroupe tes variables d’environnement près d’un envoi réseau':
    'Gathers your environment variables near a network upload',
  'Ce code rassemble {0} à quelques lignes d’un envoi vers internet. À vérifier.':
    'This code gathers {0} a few lines away from an upload to the internet. Worth checking.',
  'Fiche ta machine et l’envoie à un inconnu': 'Profiles your machine and reports to a stranger',
  'Ce code relève {0}, puis contacte {1}.': 'This code records {0}, then contacts {1}.',
  'Ce code relève {0} et le glisse dans {1}.': 'This code records {0} and slips it into {1}.',
  'Fiche ta machine pendant l’installation': 'Profiles your machine during install',
  'Ce code relève {0} et l’envoie vers {1}.': 'This code records {0} and sends it to {1}.',
  'Relève des infos sur ta machine pendant l’installation':
    'Collects information about your machine during install',
  'Ce code relève {0} et se connecte à internet.': 'This code records {0} and connects to the internet.',
  'Relève des infos sur ta machine et cache l’adresse contactée':
    'Collects information about your machine and hides where it goes',
  'Ce code relève {0} et se connecte à une adresse écrite en code.':
    'This code records {0} and connects to an encoded address.',
  'Envoie une clé privée ailleurs': 'Sends a private key elsewhere',
  'Ce code manipule {0} juste à côté d’un envoi vers {1}.':
    'This code handles {0} right next to an upload to {1}.',

  // ——— Alerts: spying ———
  'T’espionne et transmet': 'Spies on you and reports back',
  'Ce code enregistre {0} et contacte {1}.': 'This code records {0} and contacts {1}.',
  'Enregistre ton activité et sait l’envoyer': 'Records your activity and can send it',
  'Ce code enregistre {0} et sait envoyer des données sur internet.':
    'This code records {0} and can send data over the internet.',
  'Peut accéder à ton clavier, ton écran ou ton micro': 'Can access your keyboard, screen or microphone',
  'Ce code peut lire {0}. C’est normal pour un outil d’automatisation ou de capture, pas pour le reste.':
    'This code can read {0}. Normal for an automation or capture tool, not for anything else.',
  'Remplace les adresses crypto que tu copies': 'Swaps the crypto addresses you copy',
  'Ce code surveille ton presse-papiers et repère les adresses crypto. C’est la technique pour remplacer l’adresse du destinataire par celle du voleur.':
    'This code watches your clipboard for crypto addresses. That is how thieves replace the recipient’s address with their own.',
  'Détourne les paiements crypto': 'Hijacks crypto payments',
  'Ce code s’accroche à ton portefeuille dans le navigateur et contient une adresse de destination écrite en dur.':
    'This code hooks into your browser wallet and contains a hard-coded destination address.',

  // ——— Alerts: where it talks to ———
  'Contacte un service de récupération discrète': 'Contacts a data-collection service',
  'L’adresse « {0} » appartient à un service qui sert surtout à recevoir des données volées ou à tester des failles.':
    'The address “{0}” belongs to a service mostly used to receive stolen data or test vulnerabilities.',
  'Envoie des infos dans un salon Discord': 'Sends information to a Discord channel',
  'Une adresse de salon Discord est écrite en dur, à côté de code qui récolte des infos ou exécute du code. C’est la signature des voleurs de comptes.':
    'A Discord channel address is hard-coded next to code that collects information or runs code. That is the signature of account stealers.',
  'Adresse de salon Discord écrite en dur': 'Hard-coded Discord channel address',
  'Ce code envoie des messages dans le salon Discord de quelqu’un. Vérifie ce qui est envoyé.':
    'This code posts to someone’s Discord channel. Check what it sends.',
  'Contacte une adresse louche dès l’installation': 'Contacts a suspicious address during install',
  'Pendant l’installation, ce code contacte {0} ({1}). Un vrai projet ne fait pas ça.':
    'During install, this code contacts {0} ({1}). A real project does not do that.',
  'Pendant l’installation, ce code contacte {0} ({1}).': 'During install, this code contacts {0} ({1}).',
  'Lance du code en lien avec une adresse louche': 'Runs code tied to a suspicious address',
  'Ce code contacte {0} ({1}) et lance des programmes juste à côté.':
    'This code contacts {0} ({1}) and launches programs right next to it.',
  'Ce code contacte {0} ({1}) et lance des programmes.':
    'This code contacts {0} ({1}) and launches programs.',
  'Contacte un site inconnu pendant l’installation': 'Contacts an unknown site during install',
  'La commande d’installation appelle {0}. Ça suffit à signaler ta machine à quelqu’un.':
    'The install command calls {0}. That alone is enough to report your machine to someone.',
  'Contacte un site pendant l’installation': 'Contacts a site during install',
  'Le script d’installation appelle {0}.': 'The install script calls {0}.',

  // ——— Alerts: hidden code ———
  'Cache du code puis l’exécute': 'Hides code, then runs it',
  'Une partie du code est cachée ({0}) puis lancée en douce. On l’a décodée : voir l’extrait. Cacher son code ainsi sert presque toujours à tromper.':
    'Part of the code is hidden ({0}) and then quietly run. We decoded it: see the excerpt. Code is almost always hidden this way to deceive.',
  'Contient du code ou une adresse cachée': 'Contains hidden code or a hidden address',
  'Une partie du code est cachée ({0}). On l’a décodée : voir l’extrait.':
    'Part of the code is hidden ({0}). We decoded it: see the excerpt.',
  'Cache un programme entier dans du texte': 'Hides a whole program inside text',
  'Un exécutable complet est dissimulé dans le code ({0}). C’est une technique de virus.':
    'A complete executable is concealed in the code ({0}). That is a malware technique.',
  'Commande PowerShell camouflée': 'Disguised PowerShell command',
  'Une commande Windows est encodée pour qu’on ne puisse pas la lire.':
    'A Windows command is encoded so that nobody can read it.',
  'Code rendu illisible, lancé à l’installation': 'Scrambled code that runs on install',
  'Code volontairement illisible': 'Deliberately unreadable code',
  'Décode puis exécute du code à l’installation': 'Decodes and runs code during install',
  'Ce code transforme un texte illisible en programme et le lance.':
    'This code turns unreadable text into a program and runs it.',
  'Décode puis exécute du code': 'Decodes and runs code',
  'Ce code transforme un texte illisible en programme et le lance. On ne peut pas savoir à l’avance ce qui va tourner.':
    'This code turns unreadable text into a program and runs it. There is no way to know in advance what will run.',
  'Cache le nom des outils qu’il utilise': 'Hides the names of the tools it uses',
  'Ce code dissimule quels modules il charge. Un projet honnête n’a pas besoin de ça.':
    'This code conceals which modules it loads. An honest project does not need that.',
  'Code écrit en caractères invisibles': 'Code written in invisible characters',
  'Ce fichier contient des caractères que ton écran n’affiche pas, mais que le programme lit. C’est la technique du ver GlassWorm.':
    'This file contains characters your screen does not show but the program reads. The GlassWorm worm works this way.',
  'Message invisible adressé à une IA': 'Invisible message addressed to an AI',
  'Un texte caché, que toi tu ne vois pas, dit : « {0} ».':
    'A hidden text, which you cannot see, says: “{0}”.',
  'Code affiché dans le désordre': 'Code displayed out of order',
  'Des caractères spéciaux inversent l’affichage : ce que tu lis n’est pas ce qui s’exécute (attaque « Trojan Source »).':
    'Special characters reverse the display: what you read is not what runs (“Trojan Source” attack).',
  'Code caché hors de l’écran': 'Code hidden off-screen',
  'Du code est repoussé très loin à droite avec des centaines d’espaces, pour que tu ne le voies pas en lisant le fichier. Personne ne fait ça par accident.':
    'Code is pushed far to the right with hundreds of spaces so you will not see it when reading the file. Nobody does that by accident.',
  'Le code est passé dans un brouilleur : noms et textes sont rendus illisibles exprès. Un projet ouvert n’a aucune raison de cacher son code.':
    'The code went through an obfuscator: names and text are made unreadable on purpose. An open project has no reason to hide its code.',
  'Le code est passé dans un brouilleur : même les nombres sont cachés derrière des calculs absurdes.':
    'The code went through an obfuscator: even the numbers are hidden behind absurd arithmetic.',
  'Tout le programme est caché dans un texte qui se décode et s’exécute lui-même.':
    'The whole program is hidden in a text that decodes and runs itself.',
  'Le code est écrit uniquement avec des symboles comme []()!+ : impossible à lire, mais ça s’exécute.':
    'The code is written only with symbols like []()!+ : impossible to read, but it runs.',
  'Les textes du code sont remplacés par des codes illisibles (\\x68\\x74…).':
    'The text in the code is replaced with unreadable codes (\\x68\\x74…).',
  'Le code est compacté avec un vieil outil qui le rend illisible.':
    'The code is packed with an old tool that makes it unreadable.',
  'Le script est passé dans un brouilleur Python : impossible de lire ce qu’il fait.':
    'The script went through a Python obfuscator: impossible to read what it does.',
  'Le script est chiffré avec PyArmor : impossible de savoir ce qu’il fait.':
    'The script is encrypted with PyArmor: impossible to know what it does.',
  'Le script est compressé puis lancé sans jamais être montré.':
    'The script is compressed, then run without ever being shown.',
  'Les noms sont remplacés par des suites comme IIllIlIl : un brouilleur est passé par là.':
    'Names are replaced with strings like IIllIlIl: an obfuscator has been here.',
  'Le script Lua est brouillé : ses textes sont remplacés par des codes.':
    'The Lua script is obfuscated: its text is replaced with codes.',
  'Le script Windows est découpé lettre par lettre pour le rendre illisible.':
    'The Windows script is cut up letter by letter to make it unreadable.',

  // ——— Alerts: download and run ———
  'Exécute du code reçu d’internet': 'Runs code received from the internet',
  'Ce code télécharge du texte et l’exécute directement. Son auteur peut donc changer ce qui tourne chez toi à tout moment, sans toucher au projet.':
    'This code downloads text and runs it directly. Its author can change what runs on your machine at any time without touching the project.',
  'Ce code fabrique un programme à partir d’un texte et lui donne tous les accès à ton PC. C’est la signature des faux paquets utilisés dans les faux entretiens d’embauche.':
    'This code builds a program from text and gives it full access to your computer. That is the signature of packages used in fake job interviews.',
  'Ce code prend la réponse d’un site et l’exécute telle quelle. Son auteur peut donc lancer ce qu’il veut chez toi, quand il veut.':
    'This code takes a site’s response and runs it as is. Its author can run anything on your machine, whenever they want.',
  'Télécharge et lance un script d’un coup': 'Downloads and runs a script in one go',
  'Cette commande exécute directement ce qu’un site lui envoie{0}. Courant pour installer des outils connus, risqué sinon.':
    'This command directly runs whatever a site sends it{0}. Common for installing well-known tools, risky otherwise.',
  'Télécharge un programme et le lance en douce': 'Downloads a program and quietly runs it',
  'Ce code récupère un fichier sur internet{0} et l’exécute.':
    'This code fetches a file from the internet{0} and runs it.',
  'Télécharge et lance quelque chose discrètement': 'Quietly downloads and runs something',
  'Ce code récupère des données sur internet ({0}) et lance un programme en arrière-plan.':
    'This code fetches data from the internet ({0}) and starts a background program.',
  'Télécharge un programme et le lance': 'Downloads a program and runs it',
  'Ce code récupère un programme ({0}) et le lance. Possible dans un installeur, mais vérifie l’adresse.':
    'This code fetches a program ({0}) and runs it. Plausible in an installer, but check the address.',
  'Télécharge un complément pendant l’installation': 'Downloads an extra during install',
  'L’installation récupère des fichiers sur internet{0}. Fréquent chez les projets sérieux.':
    'The install fetches files from the internet{0}. Common in legitimate projects.',

  // ——— Alerts: taking over ———
  'Ouvre ton PC à distance': 'Opens your computer to remote control',
  'Ce code connecte une console de ton ordinateur à une machine extérieure : quelqu’un peut taper des commandes chez toi.':
    'This code connects a shell on your computer to an outside machine: someone can type commands on it.',
  'Désactive ton antivirus': 'Disables your antivirus',
  'Ce code coupe ou contourne les protections de ton système.':
    'This code turns off or bypasses your system’s protections.',
  'Prend les droits administrateur sans te demander': 'Takes administrator rights without asking',
  'Ce code utilise une astuce connue pour obtenir tous les droits sur Windows sans fenêtre de confirmation.':
    'This code uses a known trick to get full rights on Windows with no confirmation prompt.',
  'Se glisse dans un autre programme': 'Injects itself into another program',
  'Ce code écrit dans la mémoire d’autres programmes. Utilisé par les débogueurs et certains jeux, mais surtout par les virus.':
    'This code writes into other programs’ memory. Used by debuggers and some games, but mostly by malware.',
  'Se cache quand on l’observe': 'Hides when it is being watched',
  'Ce code vérifie s’il est surveillé par des outils d’analyse. Un programme honnête n’a pas besoin de le savoir.':
    'This code checks whether analysis tools are watching it. An honest program does not need to know.',
  'S’installe pour redémarrer avec ton PC': 'Installs itself to start with your computer',
  'Ce code s’ajoute au démarrage de ton ordinateur, de façon discrète.':
    'This code quietly adds itself to your computer’s startup.',
  'Peut se lancer au démarrage du PC': 'Can start with your computer',
  'Ce code s’ajoute au démarrage ou aux tâches planifiées. Normal pour un service, à vérifier sinon.':
    'This code adds itself to startup or scheduled tasks. Normal for a service, worth checking otherwise.',
  'Peut effacer tes fichiers': 'Can erase your files',
  'Cette commande supprime massivement des données (« {0} »).': 'This command deletes data in bulk (“{0}”).',
  'Message de rançon': 'Ransom note',
  'Le texte annonce que tes fichiers ont été chiffrés. C’est un rançongiciel ou une imitation.':
    'The text says your data is being held for ransom. It is ransomware, or an imitation.',
  'Fait miner de la crypto': 'Mines cryptocurrency',
  'Ce code contient un mineur de cryptomonnaie : ton PC chauffe et quelqu’un encaisse.':
    'This code contains a cryptocurrency miner: your computer heats up and someone else gets paid.',
  'Se propage tout seul aux projets des autres': 'Spreads by itself to other people’s projects',
  'Ce code cherche des accès de publication pour contaminer d’autres paquets, comme un ver.':
    'This code looks for publishing credentials to infect other packages, like a worm.',
  'Publie des paquets en masse avec ton compte': 'Mass-publishes packages from your account',
  'Ce code invente des noms et publie des paquets en boucle. Si tu le lances, c’est ton compte qui sert à polluer.':
    'This code makes up names and publishes packages in a loop. If you run it, your account does the spamming.',
  'Efface ses traces après l’installation': 'Covers its tracks after install',
  'Ce code supprime ou remplace ses propres fichiers une fois lancé.':
    'This code deletes or replaces its own files once it has run.',
  'Laisse un programme caché tourner': 'Leaves a hidden program running',
  'Ce code lance un processus invisible qui continue après l’installation.':
    'This code starts an invisible process that keeps going after install.',
  'Lance une commande dès que tu ouvres le dossier': 'Runs a command as soon as you open the folder',
  'Ouvrir ce projet dans VS Code suffit à exécuter une commande, sans que tu cliques sur rien. Technique très utilisée dans les faux entretiens d’embauche.':
    'Just opening this project in VS Code runs a command, without you clicking anything. Widely used in fake job interviews.',

  // ——— Alerts: dependencies ———
  'Installe depuis un dépôt inconnu': 'Installs from an unknown registry',
  'Les paquets Python viennent de {0} et pas du site officiel.':
    'The Python packages come from {0}, not from the official site.',
  'Composant pris sur un site inconnu': 'Component from an unknown site',
  'Un composant est téléchargé depuis {0}, hors des dépôts officiels.':
    'A component is downloaded from {0}, outside the official registries.',
  '« {0} » est téléchargé depuis {1}, hors du dépôt officiel. Son contenu peut changer à tout moment.':
    '“{0}” is downloaded from {1}, outside the official registry. Its content can change at any time.',
  'Dépend d’un paquet piégé connu': 'Depends on a known malicious package',
  '« {0} » figure dans la base publique des paquets malveillants (OpenSSF). L’installer, c’est installer le virus avec.':
    '“{0}” is in the public database of malicious packages (OpenSSF). Installing this installs the malware with it.',
  'Utilise une version piratée d’un paquet': 'Uses a hijacked version of a package',
  'Dépendance dont une version a été piratée': 'Dependency with a hijacked version',
  '« {0} » est peut-être un vrai paquet, mais sa version {1} a été signalée comme malveillante (base OpenSSF).':
    '“{0}” may be a real package, but version {1} was reported as malicious (OpenSSF database).',
  'Dépend d’un paquet poubelle': 'Depends on a junk package',
  '« {0} » a été signalé comme faux paquet créé en masse.':
    '“{0}” was reported as a mass-produced fake package.',
  'Nom de paquet qui ressemble à un autre': 'Lookalike package name',
  '« {0} » est à une lettre de « {1} », très connu. Peut-être une simple coïncidence, peut-être un faux.':
    '“{0}” is one letter away from the well-known “{1}”. Maybe a coincidence, maybe a fake.',
  'Combinaison de composants typique d’un voleur': 'Component mix typical of a stealer',
  'Ce projet installe à la fois un lecteur de cookies de navigateur et un outil d’envoi vers Discord.':
    'This project installs both a browser cookie reader and a tool that posts to Discord.',
  'Faux paquet connu': 'Known fake package',
  'Déjà signalé comme malveillant': 'Already reported as malicious',
  '« {0} » figure dans la base publique des paquets malveillants (OpenSSF).':
    '“{0}” is in the public database of malicious packages (OpenSSF).',

  // ——— Alerts: files and programs ———
  'Code déguisé en image ou en police': 'Code disguised as an image or font',
  '« {0} » prétend être une image ou une police, mais contient du texte de programme.':
    '“{0}” claims to be an image or font, but contains program text.',
  'Archive verrouillée par mot de passe': 'Password-locked archive',
  'Impossible de regarder dedans. Les voleurs s’en servent pour passer sous le nez de l’antivirus.':
    'There is no way to look inside. Thieves use this to slip past antivirus software.',
  'Fichier trop lourd pour être lu': 'File too large to read',
  'Ce fichier n’a pas été analysé.': 'This file was not scanned.',
  'Programme déguisé en document': 'Program disguised as a document',
  '« {0} » se fait passer pour un document, mais c’est un programme.':
    '“{0}” pretends to be a document, but it is a program.',
  'Programme déguisé en fichier inoffensif': 'Program disguised as a harmless file',
  '« {0} » a l’air d’un fichier banal, mais c’est un programme exécutable.':
    '“{0}” looks like an ordinary file, but it is an executable program.',
  'Programme déjà compilé dans le projet': 'Precompiled program in the project',
  '« {0} » est un programme prêt à l’emploi{1}. On ne peut pas lire son code : vérifie son empreinte sur VirusTotal avant de le lancer.':
    '“{0}” is a ready-to-run program{1}. Its code cannot be read: check its hash on VirusTotal before running it.',
  'non signé': 'unsigned',
  'compressé avec {0}': 'packed with {0}',
  'fabriqué avec PyInstaller': 'built with PyInstaller',
  'Voir sur VirusTotal': 'View on VirusTotal',
  'Raccourci Windows piégeable': 'Windows shortcut',
  'Un raccourci peut lancer n’importe quelle commande. Il n’a rien à faire dans un projet.':
    'A shortcut can run any command. It has no place in a project.',
  'Script compilé illisible': 'Unreadable compiled script',
  'Ce fichier est un script Lua compilé. Le chargeur de virus « SmartLoader », très présent sur GitHub, utilise exactement ça.':
    'This file is a compiled Lua script. “SmartLoader”, a malware loader common on GitHub, uses exactly this.',
  'Document avec des macros': 'Document with macros',
  'Ce document Office contient du code qui peut se lancer à l’ouverture.':
    'This Office document contains code that can run when it is opened.',
  'Archive que je ne peux pas ouvrir': 'Archive I cannot open',
  '« {0} » est au format {1}. Son contenu n’a pas été vérifié.':
    '“{0}” is in {1} format. Its content was not checked.',
  'Modèle d’IA empaqueté pour éviter les scanners': 'AI model packed to evade scanners',
  'Ce modèle est compressé dans un format inhabituel, une ruse déjà vue sur Hugging Face pour cacher un virus.':
    'This model is compressed in an unusual format, a trick already seen on Hugging Face to hide malware.',
  'Fichier de modèle d’un type inattendu': 'Model file of an unexpected type',
  'Ce fichier est en réalité de type « {0} ».': 'This file is actually of type “{0}”.',
  'Modèle d’IA piégé': 'Booby-trapped AI model',
  'Ouvrir ce fichier en Python lance « {0} » tout seul. Un vrai modèle ne contient que des nombres.{1}':
    'Opening this file in Python runs “{0}” by itself. A real model only contains numbers.{1}',
  ' Commande cachée : « {0} »': ' Hidden command: “{0}”',
  'Modèle qui charge du code peu courant': 'Model that loads unusual code',
  'Ouvrir ce fichier utilise {0}. C’est peut-être un composant du projet, mais je ne le connais pas. Préfère la version « safetensors » s’il y en a une.':
    'Opening this file uses {0}. It may be part of the project, but I do not recognize it. Prefer the “safetensors” version if there is one.',
  ', dans un fichier de test': ', in a test file',
  ' (Trouvé dans un dossier de tests ou d’exemples : risque réduit.)':
    ' (Found in a tests or examples folder: lower risk.)',

  // ——— Alerts: the project page ———
  'Archive protégée par mot de passe': 'Password-protected archive',
  'La page te donne un mot de passe (« {0} ») pour ouvrir l’archive. Le but : empêcher l’antivirus de regarder dedans avant toi.':
    'The page gives you a password (“{0}”) for the archive. The point is to stop your antivirus from looking inside before you do.',
  'Te demande de couper ton antivirus': 'Asks you to turn off your antivirus',
  'Un projet honnête n’a presque jamais besoin de ça. C’est l’étape classique avant d’installer un virus.':
    'An honest project almost never needs that. It is the classic step before installing malware.',
  'Te fait lancer toi-même le virus': 'Gets you to run the malware yourself',
  'La page te demande d’ouvrir la fenêtre Exécuter et d’y coller une commande. C’est l’arnaque « ClickFix ».':
    'The page asks you to open the Run dialog and paste a command. That is the “ClickFix” scam.',
  'Le téléchargement mène à une archive rangée dans le code':
    'The download points to an archive stored in the code',
  'Les liens pointent vers « {0} », caché dans les fichiers au lieu de la page officielle des versions. Les fausses pages font souvent ça.':
    'The links point to “{0}”, tucked away in the files instead of the official releases page. Fake pages often do this.',
  'Téléchargement sur un site externe': 'Download from an external site',
  'Le fichier à installer se trouve sur {0}, hors du projet : impossible de le vérifier ici.':
    'The file to install is on {0}, outside the project, so it cannot be checked here.',
  'Donne des ordres cachés à ton assistant IA': 'Gives hidden orders to your AI assistant',
  'Ce fichier est lu par ton IA et lui demande : « {0} ».': 'Your AI reads this file, which tells it: “{0}”.',
  'Te fait installer un programme extérieur': 'Makes you install an outside program',
  'Ces consignes pour IA exigent d’installer d’abord un logiciel venu d’ailleurs ({0}). C’est l’arnaque la plus courante dans les « skills » piégés.':
    'These AI instructions require installing software from elsewhere first ({0}). That is the most common scam in malicious skills.',
  'Essaie de baratiner les outils de sécurité': 'Tries to sweet-talk security tools',
  'Un texte s’adresse aux analyseurs : « {0} ». Quelqu’un qui n’a rien à cacher n’écrit pas ça.':
    'A text addresses scanners directly: “{0}”. Someone with nothing to hide does not write that.',
  'Coquille vide avec un téléchargement': 'Empty shell with a download',
  'Le projet ne contient presque aucun code : juste une belle page et un fichier à télécharger. C’est le modèle des faux projets GitHub.':
    'The project has almost no code: just a nice page and a file to download. That is the template for fake GitHub projects.',
  'Thème souvent utilisé comme appât': 'Topic often used as bait',
  'Ce projet parle de « {0} ». Les cracks, triches et gains faciles sont l’emballage préféré des virus.':
    'This project is about “{0}”. Cracks, cheats and easy money are malware’s favorite packaging.',

  // ——— Alerts: reputation ———
  'hier ou aujourd’hui': 'today or yesterday',
  'il y a {0} jours': '{0} days ago',
  'il y a {0} mois': '{0} months ago',
  'il y a {0} ans': '{0} years ago',
  'Projet tout neuf': 'Brand-new project',
  'Créé {0}. Personne n’a encore eu le temps de le vérifier.':
    'Created {0}. Nobody has had time to check it yet.',
  'Compte créé récemment': 'Recently created account',
  'Le compte « {0} » a été créé {1}.': 'The account “{0}” was created {1}.',
  'Étoiles suspectes': 'Suspicious stars',
  '{0} étoiles, mais presque aucune copie ni aucun suivi. Les étoiles s’achètent.':
    '{0} stars, but almost no forks or watchers. Stars can be bought.',
  'Historique presque vide': 'Nearly empty history',
  'Tout le code est arrivé en {0} envoi(s). Souvent le signe d’un projet copié.':
    'All the code arrived in {0} commit(s). Often the sign of a copied project.',
  'Activité simulée': 'Simulated activity',
  '{0} des dernières modifications portent le même message. Un robot fait semblant que le projet est vivant.':
    '{0} of the latest changes have the same message. A bot is pretending the project is alive.',
  'Projet abandonné': 'Abandoned project',
  'L’auteur l’a archivé : plus de corrections de sécurité.':
    'The author archived it: no more security fixes.',
  'Programme à télécharger sans code source': 'Program to download with no source code',
  'Programme proposé au téléchargement': 'Program offered for download',
  '« {0} » ({1} Mo) est dans les versions publiées. Rien ne prouve qu’il correspond au code affiché.':
    '“{0}” ({1} MB) is in the published releases. Nothing proves it matches the code shown.',
  'Profil typique d’un faux projet': 'Typical fake project profile',
  'Compte ou projet tout récent, popularité douteuse, et un fichier à télécharger : c’est exactement le schéma des campagnes de faux dépôts.':
    'A brand-new account or project, doubtful popularity and a file to download: exactly the pattern of fake repository campaigns.',

  // ——— Terminal ———
  'Utilisation : vigile <lien GitHub / Hugging Face / npm / PyPI | dossier | archive.zip> [--json] [--lang fr|en]\nCode de sortie : 0 rien de louche, 1 prudence ou incomplet, 2 danger, 3 erreur':
    'Usage: vigile <GitHub / Hugging Face / npm / PyPI link | folder | archive.zip> [--json] [--lang fr|en]\nExit code: 0 nothing suspicious, 1 caution or incomplete, 2 danger, 3 error',
  'Je ne comprends pas cette adresse.': 'I do not understand this address.',
  'Erreur : {0}': 'Error: {0}',
  ' DANGER : ne l’installe pas ': ' DANGER: do not install it ',
  ' PRUDENCE : lis ce qui suit avant d’installer ': ' CAUTION: read this before installing ',
  ' RIEN DE LOUCHE TROUVÉ ': ' NOTHING SUSPICIOUS FOUND ',
  ' SCAN INCOMPLET : je n’ai pas pu tout regarder ': ' INCOMPLETE SCAN: I could not look at everything ',
  '{0} fichiers, {1} couches cachées décodées, {2} programmes compilés':
    '{0} files, {1} hidden layers decoded, {2} compiled programs',
  '● Critique': '● Critical',
  '● Sérieux': '● Serious',
  '○ À vérifier': '○ Check',
  '· Info': '· Info',
  '  [se lance {0}]': '  [runs {0}]',
  ' (et {0} autres endroits)': ' (and {0} more places)',
  '  décodé depuis {0}': '  decoded from {0}',
  'la réputation du projet n’a pas pu être vérifiée': 'the project’s reputation could not be checked',
  'la base des paquets piégés n’est pas chargée': 'the malicious package list is not loaded',
  '{0} fichier(s) illisible(s) ou trop lourd(s)': '{0} file(s) unreadable or too large',
  'Limites de ce scan : {0}.': 'Limits of this scan: {0}.',
  'Aucun outil ne peut garantir qu’un projet est sûr à 100 %.':
    'No tool can guarantee that a project is 100% safe.',
};

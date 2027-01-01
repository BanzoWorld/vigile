// Les « indices » : ce qu'un bout de code sait faire. Un indice seul n'accuse personne ;
// ce sont les combinaisons (verdicts.js) qui font une alerte.
const r = (id, re, langs) => ({ id, re, langs });
// Recherche rapide préalable : évite de lancer une règle coûteuse quand aucun de ses mots n'est présent.
const NEED = {
  'npm.masse': /npm\s+publish/,
  'canal.botdiscord': /discord/i,
  'canal.tunnel':
    /ngrok|trycloudflare|serveo|loca\.lt|lhr\.life|localhost\.run|duckdns|ddns|hopto|zapto|no-ip|portmap|ply\.gg/i,
  'canal.onion': /\.onion/,
  'canal.espion':
    /oast|burpcollab|interact\.?sh|canarytokens|requestbin|pipedream|webhook|hookb|beeceptor|dnslog|ceye|requestcatcher|mockbin|bxss|requestrepo|pingb|eyes\.sh|postb|httpworkbench/i,
  'exec.revshell': /\.recv\(|dev\/tcp|\bnc(?:at)?\b|dup2|TCPClient|pty\.spawn|mkfifo|stdin|stdout\.pipe/,
  'canal.bloc': /eth_call|getTransactionsFor|getSignaturesFor|trongrid|aptoslabs|calendar\.app/,
};
const CODE = ['js', 'py', 'sh', 'ps', 'bat', 'vbs', 'src', 'php', 'rb', 'lua', 'bin', 'layer'];
const P = '[\\\\/\'",\\s)(+]{1,8}'; // séparateur de dossiers, même écrit via path.join("a", "b")

export const SIGNALS = [
  // ——— Ce qui se vole ———
  r(
    'vol.navigateur',
    new RegExp(
      `\\bLogin Data\\b|\\blogins\\.json\\b|\\bkey[34]\\.db\\b|CryptUnprotectData|os_crypt["'\\])\\s.[(]{1,8}encrypted_key|moz_(?:cookies|logins)|FROM\\s+logins\\b|browser_cookie3\\.(?:chrome|firefox|load|edge|brave|opera)\\w*\\(|User Data${P}(?:Default|Profile \\d)${P}(?:Network${P})?(?:Cookies|Web Data)|Chrome Safe Storage|encrypted_value\\s+FROM\\s+cookies|cookies\\.sqlite`,
      'g',
    ),
  ),
  r(
    'vol.portefeuille',
    new RegExp(
      `nkbihfbeogaeaoehlefnkodbefgpgknn|bfnaelmomeimhlpmgjnjophhpkkoljpa|ibnejdfjmmkpcnlpebklmnkoeoihofec|fhbohimaelbohpjbbldcngcnapndodjp|hnfanknocfeofbddgcijnmhnfnkdnaad|\\bExodus${P}exodus\\.wallet|\\bElectrum${P}wallets\\b|\\batomic${P}Local Storage${P}leveldb|\\.config${P}solana${P}id\\.json|Ethereum${P}keystore|\\bwallet\\.dat\\b|Ledger Live.{0,60}(?:seed|phrase)`,
      'g',
    ),
  ),
  r(
    'vol.discord',
    new RegExp(
      `discord(?:canary|ptb)?${P}(?:Local Storage${P}leveldb)|dQw4w9WgXcQ:|discord_desktop_core|\\[\\\\w-\\]\\{24,?2?6?\\}\\\\?\\.\\[\\\\w-\\]\\{6\\}`,
      'gi',
    ),
  ),
  r('vol.telegram', new RegExp(`Telegram Desktop${P}tdata`, 'gi')),
  r(
    'vol.ssh',
    new RegExp(
      `\\.ssh${P}?(?:id_(?:rsa|dsa|ecdsa|ed25519)|\\*)|\\bid_(?:rsa|ed25519)\\b(?!\\.pub)|["'~/]\\.ssh["'/]?\\s*\\)?[\\s\\S]{0,60}(?:readFile|readdir|listdir|copytree|glob|walk)`,
      'g',
    ),
  ),
  r(
    'vol.cles',
    new RegExp(
      `\\.aws${P}credentials|["'/~]\\.git-credentials|["'/~]\\.netrc|["'/~]\\.npmrc["'\`]|["'/~]\\.pypirc|\\.docker${P}config\\.json|\\.kube${P}config|application_default_credentials\\.json|169\\.254\\.169\\.254|\\btrufflehog\\b|\\.azure${P}accessTokens|["'/~]\\.vault-token|/var/run/secrets/kubernetes`,
      'g',
    ),
  ),
  r(
    'vol.trousseau',
    /security\s+(?:find-generic-password|find-internet-password|dump-keychain)|login\.keychain(?:-db)?\b/g,
  ),
  r('vol.passwd', /\/etc\/(?:passwd|shadow)\b/g),
  r(
    'vol.env',
    /JSON\.stringify\(\s*process\.env\s*[,)]|Object\.(?:entries|keys|assign)\(\s*(?:\{\}\s*,\s*)?process\.env\s*\)|\benv\s*:\s*process\.env\b(?=[^;]{0,300}(?:hostname|whoami|userInfo))|(?:dict|str|repr|json\.dumps)\(\s*(?:dict\()?\s*os\.environ\b|\bos\.environ\.(?:copy|items)\(\)|(?:^|[|;&(`]\s*)(?:printenv|env)\s*(?:\||>|\))|toString\(\s*process\.env|Get-ChildItem\s+env:|Buffer\.from\(\s*JSON\.stringify\(\s*process\.env/gm,
  ),
  r(
    'vol.cles_env',
    /process\.env\.(?:NPM_TOKEN|GITHUB_TOKEN|GH_TOKEN|AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID|PRIVATE_KEY|MNEMONIC|DATABASE_URL)\b|environ(?:\.get\(|\[)\s*['"](?:NPM_TOKEN|GITHUB_TOKEN|AWS_SECRET_ACCESS_KEY|PRIVATE_KEY|MNEMONIC)/g,
  ),
  r(
    'vol.cle_crypto',
    /(?:post|send|fetch|request|sendMessage|axios|webhook)\w*\s*\(?[^;\n]{0,220}\b(?:private_?key|secret_?key|mnemonic|seed_?phrase|keypair)\b/gi,
  ),

  // ——— Espionnage ———
  r(
    'espion.clavier',
    /pynput(?:\.keyboard)?[\s\S]{0,80}(?:Listener|on_press)|keyboard\.(?:on_press|on_release|hook|record|read_event)\(|GetAsyncKeyState|SetWindowsHookEx[AW]?\b|node-global-key-listener|\biohook\b|uiohook/g,
  ),
  r(
    'espion.ecran',
    /ImageGrab\.grab|pyautogui\.screenshot|mss\(\)|mss\.mss|screenshot-desktop|CopyFromScreen|screencapture\s+-/g,
  ),
  r('espion.camera', /VideoCapture\(\s*0|CaptureVideo|imagesnap|capCreateCaptureWindow/g),
  r('espion.micro', /sounddevice\.rec|pyaudio\.PyAudio\(\)|waveInOpen/g),
  r(
    'espion.pressepapier',
    /pyperclip\.(?:paste|copy)|clipboardy\.(?:read|write)|GetClipboardData|SetClipboardData|Get-Clipboard|Set-Clipboard|pbpaste|xclip\s+-o|win32clipboard/g,
  ),
  r(
    'espion.adresses',
    /\^?\(?\?:?bc1\|\[13\]\)|\^0x\[a-fA-F0-9\]\{40\}|\[13\]\[a-km-zA-HJ-NP-Z1-9\]\{2[0-9],3[0-9]\}|\bbc1q[a-z0-9]{30,}/g,
  ),
  r(
    'recon',
    /\bos\.hostname\(\)|\bos\.userInfo\(\)|\bos\.networkInterfaces\(\)|\bdns\.getServers\(\)|\brequire\(['"]os['"]\)\.(?:hostname|userInfo|networkInterfaces|homedir)|\bhostname\(\)|\buserInfo\(\)|\bhomedir\(\)|platform\.(?:node|uname)\(\)|getpass\.getuser\(\)|socket\.getfqdn\(\)|process\.env\.(?:USER(?:NAME)?|COMPUTERNAME)\b|\[\s*['"]hostname['"]\s*\]|['"]hostname['"]\s*,\s*shell|os\.getlogin\(\)|socket\.gethostname\(\)|\bwhoami\b|\$\(hostname\)|`hostname`|uname\s+-a|\bipconfig\b|\bifconfig\b|%USERNAME%|%COMPUTERNAME%|\$env:(?:USERNAME|COMPUTERNAME)|uuid\.getnode\(\)|wmic\s+csproduct|__dirname\b(?=[^;\n]{0,80}(?:host|user|dir))/g,
  ),
  r(
    'recon.ip',
    /api\.ipify\.org|ipinfo\.io|ip-api\.com|ifconfig\.me|icanhazip\.com|checkip\.amazonaws\.com|ipapi\.co|api\.myip\.com|geolocation-db|ident\.me\b|ipwho\.is/g,
  ),

  // ——— Par où ça sort ———
  r('canal.webhook', /(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d{5,}/g),
  r('canal.telegram', /api\.telegram\.org\/(?:bot|file)|api\.telegram\.org["'][\s\S]{0,80}\/bot/g),
  r(
    'canal.espion',
    /(?<![\w-])(?:[\w-]{1,80}\.){0,6}(?:oastify\.com|burpcollaborator\.net|oast\.(?:fun|pro|live|site|online|me)|interact\.sh|interactsh\.com|canarytokens\.\w+|requestbin\.\w+|m\.pipedream\.net|webhook\.site|hookb\.in|beeceptor\.com|dnslog\.(?:cn|pw|store)|ceye\.io|requestcatcher\.com|mockbin\.\w+|bxss\.(?:me|in)|requestrepo\.com|webhook\.cool|pingb\.in|eyes\.sh|postb\.in|typedwebhook\.tools|instances\.httpworkbench\.com)(?![\w.(])/g,
  ),
  r(
    'canal.tunnel',
    /(?<![\w-])[\w-]{1,63}\.(?:ngrok(?:-free)?\.(?:io|app|dev)|trycloudflare\.com|serveo\.net|loca\.lt|lhr\.life|localhost\.run|duckdns\.org|ddns\.net|hopto\.org|zapto\.org|no-ip\.\w+|portmap\.(?:io|host)|ply\.gg)/gi,
  ),
  r(
    'canal.ip',
    /\b(?:https?|wss?|tcp):\/\/(?!127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|0\.0\.0\.0|169\.254\.|1\.1\.1\.1|1\.2\.3\.4|8\.8\.|255\.)(?:\d{1,3}\.){3}\d{1,3}\b/g,
  ),
  r(
    'canal.depot',
    /pastebin\.com\/raw|hastebin\.com\/raw|rentry\.co\/\S{2,}\/raw|paste\.ee\/r\/|transfer\.sh|api\.gofile\.io|gofile\.io\/uploadFile|store\d*\.gofile\.io|api\.anonfiles\.com|file\.io\/?["'\s]|catbox\.moe\/user\/api|0x0\.st|cdn\.discordapp\.com\/attachments\/\d+|files\.catbox\.moe|dropbox\.com\/\S+[?&]dl=1|temp\.sh|jsonkeeper\.com\/b\/|api\.npoint\.io|mocki\.io|jsonsilo\.com|paste\.rs|ix\.io/gi,
  ),
  r('canal.onion', /[a-z2-7]{56}\.onion|[a-z2-7]{16}\.onion/g),
  r(
    'canal.dns',
    /dns\.(?:lookup|resolve\w*)\(\s*(?:`[^`]*\$\{|[\w.]+\s*\+|['"][^'"]*['"]\s*\+)|nslookup\s+\S{0,40}\$[({]|(?:socket\.)?gethostbyname\(\s*(?:f['"]|[\w.]+\s*\+|['"][^'"]*['"]\s*(?:%|\.format))|\bdig\s+\S*\$\(|ping\s+(?:-\w\s+\d+\s+)?\S*\$\(/g,
  ),
  r(
    'canal.bloc',
    /(?:eth_call|getTransactionsForAddress|getSignaturesForAddress|trongrid\.io|aptoslabs\.com\/v1\/accounts)[\s\S]{0,1500}\beval\b|calendar\.app\.google/g,
  ),
  r(
    'envoi',
    /requests\.(?:post|put|request)\(|\b(?:session|client|httpx|s)\.post\(|axios(?:\.post|\.put|\s*\()|\bmethod["']?\s*:\s*["'](?:POST|PUT)["']|\.post\(\s*["'`]https?:|urlopen\(|http\.client\.HTTPS?Connection|https?\.request\(|\.sendto?\(|\.sendall\(|XMLHttpRequest|navigator\.sendBeacon|curl\b[^\n|;]{0,200}\s(?:-d|--data(?:-\w+)?|-F|--form|-T|--upload-file|-X\s*(?:POST|PUT))\b|wget\b[^\n|;]{0,200}--post-(?:data|file)|Invoke-(?:RestMethod|WebRequest)\b[^\n]{0,200}-Method\s+(?:POST|PUT)|UploadString|UploadFile|UploadData|smtplib\.SMTP|nodemailer|new\s+WebSocket\(|DiscordWebhook\(|http\.Post\(|reqwest::/gi,
  ),
  r(
    'reseau',
    /requests\.get\(|\bfetch\(|https?\.get\(|axios\.get|urllib\.request|urlretrieve\(|\bcurl(?:\.exe)?\s|\bwget\s|["']curl["']\s*,|Invoke-WebRequest|\biwr\b|\birm\b|DownloadString|DownloadFile|DownloadData|URLDownloadToFile|Start-BitsTransfer|certutil\b[^\n]{0,40}-urlcache|bitsadmin|socket\.socket\(|net\.(?:connect|createConnection|Socket)\b|new\s+net\.Socket|Net\.Sockets\.TCPClient|socket\.io-client|node-fetch|WinHttpOpen|InternetOpen[AW]?\b/g,
  ),

  r(
    'dns.var',
    /gethostbyname(?:_ex)?\(\s*\w+\s*\)|getaddrinfo\(\s*\w+\s*,|dns\.(?:lookup|resolve\w*)\(\s*\w+\s*,/g,
  ),
  r('canal.botdiscord', /["'][MNO][A-Za-z\d_-]{23,25}\.[\w-]{6}\.[\w-]{27,38}["']/g),
  r(
    'ip.nue',
    /(?<!(?:version|VERSION)\w*\s{0,3}[=:]\s{0,3})["'](?!127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|[0-2]\.|169\.254\.|1\.1\.1\.1|1\.2\.3|8\.8\.|8\.4\.|255\.|224\.|239\.|208\.67|9\.9\.9)(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?["']/g,
  ),
  r('npm.masse', /(?:exec\w*|spawn\w*|system|run)\(\s*["'`]npm\s+publish/g, ['js', 'sh', 'py']),
  r('require.passe', /\bFunction(?:\.constructor)?\)?\s*\(\s*["']require["']\s*,/g),

  // ——— Lancer des choses ———
  r(
    'exec',
    /child_process|\bexecSync\(|\bspawnSync?\(|\bexecFile(?:Sync)?\(|subprocess\.(?:run|Popen|call|check_output|check_call|getoutput)|os\.(?:system|popen|startfile|exec[lv]\w*|spawn\w+)\(|Start-Process|WScript\.Shell|ShellExecute[AW]?\b|CreateProcess[AW]?\b|Process\.Start\(|Runtime\.getRuntime\(\)\.exec|exec\.Command\(|Command::new\(|\bshell_exec\(|WinExec\b/g,
  ),
  r(
    'exec.dyn',
    /(?<![\w.$])eval\s*\(|(?<![\w.])exec\s*\(\s*(?!["'][^"'\n]+["']\s*\))|new\s+Function\s*\(|(?<![\w.$])Function\s*\(\s*["'`]|\bFunction\.constructor|\bvm\.runIn\w+\(|\bcompile\(\s*\w+[^)\n]{0,80}["']exec["']|marshal\.loads|__import__\s*\(\s*['"]builtins['"]\s*\)\s*\.\s*(?:exec|eval)|__import__\s*\(\s*['"](?:base64|zlib|marshal|os|subprocess)|\bInvoke-Expression\b|\biex\b|module\._compile|Assembly\]?::?\.?Load\b|\bloadstring\s*\(|ExecuteGlobal|\.constructor\s*\(\s*["'`]return/g,
    CODE,
  ),
  r(
    'exec.pipe',
    /(?:curl|wget)\b[^\n|;&]{0,300}\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b|(?:curl|wget)\b[^\n|;&]{0,300}\|\s*(?:sudo\s+)?(?:python3?|node|perl|ruby|base64\s+-d)\b|(?:ba|z)?sh\s+(?:-c\s+)?["']?(?:<\(|\$\()\s*(?:curl|wget)|\b(?:iwr|irm|Invoke-WebRequest|Invoke-RestMethod|DownloadString)\b[^\n|]{0,40}(?:https?:|\$|\(|[\w-]+\.\w+\/)[^\n|]{0,300}\|\s*(?:iex|Invoke-Expression)|\b(?:iex|Invoke-Expression)\b\s*[("'&$][^\n|]{0,60}(?:iwr|irm|DownloadString|Invoke-(?:WebRequest|RestMethod))\b[^\n|]{0,40}(?:https?:|\$|\(|[\w-]+\.\w+\/)|mshta(?:\.exe)?\s+["']?https?:|regsvr32[^\n]{0,40}\/i:https?:|rundll32[^\n]{0,60}https?:|msiexec[^\n]{0,20}\/i\s+["']?https?:|eval\s+["']?\$\((?:curl|wget)/gi,
  ),
  r(
    'exec.psenc',
    /powershell(?:\.exe)?[^\n]{0,120}\s-(?:e|ec|en|enc|enco|encod\w*)\s+["']?[A-Za-z0-9+/=]{30,}/gi,
  ),
  r(
    'exec.cache',
    /-W(?:indowStyle)?\s+(?:Hidden|1)\b|windowsHide\s*:\s*true|CREATE_NO_WINDOW|0x08000000|SW_HIDE|ShowWindow\([^)\n]{0,60},\s*0\s*\)|\.Run\s*\(?[^\n]{0,160},\s*0\s*(?:,|\)|$)|-nop\b|-ExecutionPolicy\s+Bypass/gim,
  ),
  r(
    'exec.fichier',
    /(?:\.exe|\.scr|\.pif|\.bat|\.vbs|\.ps1|\.msi|\.dll|\.jar|chmod\s*\(?[^\n]{0,80}(?:\+x|0?o?7[57]5))/g,
  ),
  r(
    'exec.detache',
    /detached\s*:\s*true|\.unref\(\)|\bnohup\b|start_new_session\s*=\s*True|DETACHED_PROCESS|\bsetsid\b/g,
  ),
  r(
    'eval.reponse',
    /(?<![\w.$])eval\(\s*(?:JSON\.parse\(\s*\w+\s*\)|\(?\w+\)?\.(?:data|body|text|cookie|content)\b)/g,
    ['js'],
  ),
  r(
    'require.cache',
    /\brequire\(\s*\w+\[\d+\]\s*\)\s*\[|\brequire\(\s*(?:atob|Buffer\.from|String\.fromCharCode)\(/g,
    ['js'],
  ),
  r(
    'exec.revshell',
    /\.recv\(\s*\d+[\s\S]{0,900}(?:Popen|check_output|os\.popen|getoutput|subprocess\.run)\(\s*\w+\s*,|\/dev\/tcp\/[\w.$-]+\/\d+|\bnc(?:at)?\b(?:\.exe)?\s+[^\n|]{0,60}-e\s+\S*(?:sh|cmd)|os\.dup2\(\s*\w+\.fileno\(\)\s*,\s*[012]\s*\)|TCPClient\([^)\n]{0,80}\)[\s\S]{0,400}(?:iex|Invoke-Expression)|pty\.spawn\(\s*["']\/bin\/|(?:sh|cmd)\.stdout\.pipe\(\s*\w+\s*\)|\w+\.pipe\(\s*(?:sh|shell|cmd)\.stdin|mkfifo\s+\S+\s*;[^\n]{0,120}\bnc\b/g,
  ),

  // ——— Se cacher, s'installer, casser ———
  r(
    'persist',
    /CurrentVersion[\\/]{1,2}Run(?:Once)?\b|schtasks(?:\.exe)?["',\s]+\/create|Register-ScheduledTask|Start Menu[\\/]{1,2}Programs[\\/]{1,2}Startup|shell:startup|LaunchAgents\/|LaunchDaemons\/|crontab\s+-(?!l)|\/etc\/cron\.|\/etc\/systemd\/system\/|\.config\/autostart|>>\s*~?\/?\S*\.(?:bashrc|zshrc|bash_profile|profile)\b|CurrentVersion[\\/]{1,2}Winlogon/gi,
  ),
  r(
    'antivirus',
    /Add-MpPreference\s+[^\n]{0,80}-Exclusion|Set-MpPreference\s+[^\n]{0,80}-Disable|DisableAntiSpyware|DisableRealtimeMonitoring|DisableBehaviorMonitoring|sc(?:\.exe)?\s+(?:stop|delete|config)\s+WinDefend|AmsiScanBuffer|amsiInitFailed|EtwEventWrite|netsh\s+advfirewall\s+set\s+\w+\s+state\s+off|spctl\s+--master-disable|NtSetInformationThread|MpCmdRun\.exe[^\n]{0,40}-RemoveDefinitions/gi,
  ),
  r(
    'uac',
    /fodhelper\.exe|ms-settings\\{1,2}shell\\{1,2}open|eventvwr\.exe[\s\S]{0,200}mscfile|ComputerDefaults\.exe/gi,
  ),
  r(
    'anti_analyse',
    /\b(?:VBoxService|VBoxTray|vmtoolsd|vmwaretray|wireshark|procmon|ollydbg|x64dbg|processhacker|fiddler|httpdebuggerui)\b|IsDebuggerPresent|CheckRemoteDebugger|WDAGUtilityAccount|DESKTOP-NAKFFMT/gi,
  ),
  r(
    'injection',
    /WriteProcessMemory|CreateRemoteThread|VirtualAllocEx|NtUnmapViewOfSection|QueueUserAPC|RtlMoveMemory|SetThreadContext|(?:kernel32|windll)[\s\S]{0,120}VirtualAlloc\b/g,
  ),
  r(
    'detruit',
    /\brm\s+-[a-z]*r[a-z]*f?[a-z]*\s+(?:--no-preserve-root\s+)?["']?(?:\/(?:\s|\*|["';&]|$)|~\/?(?:\s|\*|["';&]|$)|\$HOME\/?(?:\s|\*|["';&]|$))|vssadmin\s+delete\s+shadows|wbadmin\s+delete\s+catalog|bcdedit[^\n]{0,60}recoveryenabled\s+no|cipher\s+\/w:|\bformat\s+c:|del\s+\/[fsq]\s+(?:\/[fsq]\s+)*["']?c:\\(?:\s|\*|windows|users)|dd\s+if=\/dev\/(?:zero|urandom)\s+of=\/dev\/(?:sd|nvme|disk)|rmSync\(\s*(?:os\.homedir\(\)|["']\/["'])|shutil\.rmtree\(\s*(?:["']\/["']|os\.path\.expanduser\(\s*["']~["'])/gim,
  ),
  r(
    'rancon',
    /your\s+files\s+(?:have\s+been|are|were)\s+encrypted|all\s+(?:of\s+)?your\s+(?:important\s+)?files\s+[^\n]{0,40}encrypted|vos\s+fichiers\s+ont\s+été\s+chiffrés|README_(?:DECRYPT|RESTORE)/gi,
  ),
  r('mineur', /stratum\+(?:tcp|ssl):\/\/|\bxmrig\b|cryptonight|minexmr|supportxmr|nanopool\.org|coinhive/gi),
  r(
    'ver',
    /npm\s+publish\b(?![^\n]{0,30}(?:#|\/\/))|registry\.npmjs\.org\/-\/(?:whoami|v1\/tokens|npm\/v1)|Shai-?Hulud|\/user\/repos["'`][\s\S]{0,400}(?:private|auto_init)|maintainer:\$\{|twine\s+upload/g,
  ),
  r(
    'effacer_traces',
    /fs\.unlink(?:Sync)?\(\s*__filename|os\.remove\(\s*(?:__file__|sys\.argv\[0\])|rename\w*\([^)\n]{0,80}package\.json|unlink\w*\([^)\n]{0,60}(?:package\.json|setup\.js|postinstall)|history\s+-c\b|wevtutil\s+cl\b|Clear-EventLog/g,
  ),
  r(
    'eth.piege',
    /window\.ethereum[\s\S]{0,4000}(?:0x[a-fA-F0-9]{40})|XMLHttpRequest\.prototype\.(?:open|send)\s*=[\s\S]{0,4000}0x[a-fA-F0-9]{40}/g,
  ),
  r(
    'decode',
    /\batob\(|b64decode|base64\.(?:b32|b85|a85)decode|Buffer\.from\([^)\n]{0,2000}["'](?:base64|hex)["']|fromCharCode|FromBase64String|base64\s+(?:-d|--decode|-D)\b|zlib\.decompress|lzma\.decompress|bz2\.decompress|codecs\.decode\([^)\n]{0,400}rot|Fernet\(|createDecipheriv|unhexlify|bytes\.fromhex|inflateSync|gunzipSync|CryptoJS\.AES\.decrypt|certutil\s+-decode/g,
  ),
];

export const WHERE = {
  // phrases prêtes à l'emploi pour « ce que ça vise »
  'vol.navigateur': 'les mots de passe et cookies de ton navigateur',
  'vol.portefeuille': 'tes portefeuilles crypto',
  'vol.discord': 'ton compte Discord',
  'vol.telegram': 'ta session Telegram',
  'vol.ssh': 'tes clés SSH (l’accès à tes serveurs)',
  'vol.cles': 'tes clés d’accès (GitHub, npm, cloud…)',
  'vol.trousseau': 'le trousseau de mots de passe de ton Mac',
  'vol.passwd': 'la liste des comptes de la machine',
  'vol.env': 'toutes tes variables d’environnement (souvent des clés secrètes)',
  'vol.cles_env': 'tes clés secrètes de développeur',
  'vol.cle_crypto': 'une clé privée ou une phrase secrète crypto',
  'espion.clavier': 'tout ce que tu tapes au clavier',
  'espion.ecran': 'des captures de ton écran',
  'espion.camera': 'ta webcam',
  'espion.micro': 'ton micro',
  'espion.pressepapier': 'ton presse-papiers',
  recon: 'le nom de ton PC et de ton compte',
  'recon.ip': 'ton adresse IP',
};
export const CHANNEL = {
  'canal.webhook': 'un salon Discord',
  'canal.telegram': 'un bot Telegram',
  'canal.espion': 'un service fait pour récupérer des données en douce',
  'canal.tunnel': 'une adresse temporaire, difficile à tracer',
  'canal.ip': 'une adresse IP brute, sans nom de site',
  'canal.depot': 'un site de dépôt anonyme',
  'canal.onion': 'un site du réseau Tor',
  'canal.botdiscord': 'un bot Discord',
  'canal.dns': 'des requêtes DNS (une technique pour sortir des données discrètement)',
  envoi: 'un serveur sur internet',
};

export function langOf(path) {
  const n = path.toLowerCase();
  const base = n.slice(n.lastIndexOf('/') + 1);
  const e = base.includes('.') ? base.slice(base.lastIndexOf('.') + 1) : '';
  const m = {
    js: 'js',
    cjs: 'js',
    mjs: 'js',
    ts: 'js',
    mts: 'js',
    cts: 'js',
    jsx: 'js',
    tsx: 'js',
    vue: 'js',
    svelte: 'js',
    html: 'js',
    htm: 'js',
    hta: 'js',
    py: 'py',
    pyw: 'py',
    pyi: 'py',
    pyx: 'py',
    pth: 'py',
    ipynb: 'py',
    sh: 'sh',
    bash: 'sh',
    zsh: 'sh',
    fish: 'sh',
    command: 'sh',
    ps1: 'ps',
    psm1: 'ps',
    psd1: 'ps',
    bat: 'bat',
    cmd: 'bat',
    vbs: 'vbs',
    vbe: 'vbs',
    wsf: 'vbs',
    jse: 'js',
    php: 'php',
    rb: 'rb',
    gemspec: 'rb',
    lua: 'lua',
    c: 'src',
    h: 'src',
    cc: 'src',
    cpp: 'src',
    hpp: 'src',
    cxx: 'src',
    ino: 'src',
    cs: 'src',
    rs: 'src',
    go: 'src',
    java: 'src',
    kt: 'src',
    swift: 'src',
    m: 'src',
    nim: 'src',
    vb: 'src',
    pl: 'src',
    r: 'src',
    jl: 'src',
    dart: 'src',
    zig: 'src',
    scala: 'src',
    ex: 'src',
    applescript: 'sh',
    scpt: 'sh',
    json: 'cfg',
    yml: 'cfg',
    yaml: 'cfg',
    toml: 'cfg',
    cfg: 'cfg',
    ini: 'cfg',
    xml: 'cfg',
    csproj: 'cfg',
    vbproj: 'cfg',
    vcxproj: 'cfg',
    props: 'cfg',
    targets: 'cfg',
    gyp: 'cfg',
    reg: 'bat',
    desktop: 'cfg',
    plist: 'cfg',
    inf: 'cfg',
    url: 'cfg',
    md: 'md',
    mdx: 'md',
    mdc: 'md',
    rst: 'md',
    txt: 'md',
    cursorrules: 'md',
    adoc: 'md',
  }[e];
  if (m) return m;
  if (
    /^(?:dockerfile|makefile|gnumakefile|justfile|\.?envrc|\.bashrc|configure|postinst|preinst|pkgbuild|install|setup|pre-commit|post-checkout|post-merge|post-commit)$/.test(
      base,
    )
  )
    return 'sh';
  if (/^readme|^install|^license|^\.cursorrules$/.test(base)) return 'md';
  return e ? null : 'sh?';
}

/**
 * Gomme les motifs de recherche (expressions régulières) d'un fichier JavaScript, sans changer les positions.
 * Un motif décrit un texte à trouver, il n'agit pas : sans ça, tout outil de sécurité accuserait ses propres règles.
 * Si le fichier relit le texte d'un motif (.source, toString…), on ne gomme rien : ce serait une cachette.
 */
export function maskPatterns(s) {
  const blank = (x) => x.replace(/[^\n]/g, ' ');
  const masked = s
    .replace(
      /(^|(?<!\$)\{|[(,=:[!&|?};]|\breturn)([ \t\n]*)(\/(?![*/])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/)(?=[dgimsuvy]*\s*(?:[,;)\]}.:?&|]|$))/gm,
      (m, before, space, re) => (/\(\?|\\[bswdSWD.(/]|\|/.test(re) ? before + space + blank(re) : m),
    )
    .replace(
      /(\bRegExp\(\s*)(`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")/g,
      (m, before, str) =>
        before +
        str
          .split(/(\$\{[^}]*\})/)
          .map((x, k) => (k % 2 ? x : blank(x)))
          .join(''),
    );
  return /\.source\b|['"`]source['"`]|\.toString\(\)|\bString\(/.test(masked) ? s : masked;
}

/** Gomme les lignes de commentaires (sans changer les positions) pour ne pas accuser du texte explicatif. */
export function maskComments(s, lang) {
  const blank = (x) => x.replace(/[^\n]/g, ' ');
  if (lang === 'py')
    return s.replace(/^[ \t]*#[^\n]*/gm, blank).replace(/^[ \t]*[rRuU]?("""|''')[\s\S]*?\1/gm, blank);
  if (lang === 'sh' || lang === 'ps' || lang === 'rb' || lang === 'cfg')
    return s.replace(/^[ \t]*#(?!!)[^\n]*/gm, blank);
  if (lang === 'bat') return s.replace(/^[ \t]*(?:rem\b|::)[^\n]*/gim, blank);
  if (lang === 'js' || lang === 'src' || lang === 'php')
    return s
      .replace(/^[ \t]*\/\/[^\n]*/gm, blank)
      .replace(/^[ \t]*\/\*(?:(?!\*\/)[^\n]*\n)*?[^\n]*?\*\//gm, blank);
  return s;
}

/** Tous les indices d'un texte : Map id → [{at, hit}] (40 positions max par indice). */
export function scanSignals(text, lang) {
  const found = new Map();
  for (const s of SIGNALS) {
    if (s.langs && !s.langs.includes(lang)) continue;
    if (NEED[s.id] && !NEED[s.id].test(text)) continue;
    s.re.lastIndex = 0;
    let m,
      n = 0;
    const a = [];
    while ((m = s.re.exec(text)) && n++ < 40) {
      a.push({ at: m.index, hit: m[0].slice(0, 160) });
      if (!m[0].length) s.re.lastIndex++;
    }
    if (a.length) found.set(s.id, a);
  }
  return found;
}

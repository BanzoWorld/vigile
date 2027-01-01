// Dépendances : paquets piégés connus (si la base est chargée), fautes de frappe volontaires, sources bizarres.
import { msg } from '../i18n/index.js';
import { nameHash } from './bytes.js';
import { parseJSON } from './entries.js';

let DB = null;
// Les noms les plus copiés par les faussaires.
const TOP = {
  npm: 'react react-dom lodash express axios chalk commander moment typescript webpack eslint prettier jquery dotenv mongoose nodemon jsonwebtoken bcrypt bcryptjs body-parser socket.io request underscore async bluebird rollup vite vitest jest mocha puppeteer playwright electron discord.js telegraf ethers web3 tailwindcss postcss autoprefixer next nuxt angular svelte redux mongodb mysql mysql2 sequelize prisma graphql winston morgan passport multer sharp nodemailer uuid nanoid yargs inquirer cross-env cross-spawn rimraf mkdirp semver colors debug minimist node-fetch form-data cheerio crypto-js dayjs date-fns zod styled-components framer-motion react-router react-router-dom bignumber.js noblox.js fabric pinston bootstrap three babel'
    .split(' ')
    .filter((n) => n !== 'pinston' && n !== 'babel'),
  pypi: 'requests numpy pandas flask django scipy matplotlib tensorflow torch torchvision transformers scikit-learn beautifulsoup4 selenium pillow opencv-python cryptography pycryptodome paramiko sqlalchemy pytest setuptools urllib3 certifi colorama discord.py discord-py telethon pyrogram aiohttp fastapi uvicorn pydantic boto3 botocore openai anthropic langchain psutil pyinstaller pyautogui pynput playwright python-dotenv pyyaml jinja2 click rich tqdm web3 ccxt keyboard termcolor websocket-client python-dateutil pygame streamlit gradio virtualenv'.split(
    ' ',
  ),
};
const LEGIT = new Set(
  'pycryptodomex reacts nexts request requests preact redux-js mysql mysql2 mocha mochas webpack5 color colors axios vites vitest jests uuid uuidv4 uid ulid async asyncs commanders chalks panda torch numpy scipy flasks httpx click clicks keyboard keyboards rollups express-js pytests sqlalchemy2 bcrypt bcryptjs yarn yargs debug debugs rimraf2 fabric fabrics moment momentum semver semvers pillow pillows telethon2 urllib urllib2 urllib3 prism prisma prismas discord discordjs cherio sharps'.split(
    ' ',
  ),
);

/** buf : [n1,n2,n3] uint32 puis trois listes triées d'empreintes de 5 octets (piégés, spam, versions précises). */
export function loadThreats(buf, date) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const n = [0, 4, 8].map((o) => dv.getUint32(o, true));
  let o = 12;
  DB = {
    date,
    count: n[0] + n[2],
    sets: n.map((k) => {
      const s = buf.subarray(o, o + k * 5);
      o += k * 5;
      return s;
    }),
  };
}
export const threatInfo = () => DB && { date: DB.date, count: DB.count };
function inSet(s, h) {
  let lo = 0,
    hi = s.length / 5 - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1,
      o = mid * 5;
    const v = s[o] * 4294967296 + s[o + 1] * 16777216 + s[o + 2] * 65536 + s[o + 3] * 256 + s[o + 4];
    if (v === h) return true;
    if (v < h) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}
export const canon = (eco, n) => (eco === 'pypi' ? n.toLowerCase().replace(/[-_.]+/g, '-') : n);
export function lookup(eco, name, version) {
  if (!DB) return null;
  const k = eco + ':' + canon(eco, name);
  if (inSet(DB.sets[0], nameHash(k))) return 'piege';
  if (version && inSet(DB.sets[2], nameHash(k + '@' + version))) return 'version';
  return inSet(DB.sets[1], nameHash(k)) ? 'spam' : null;
}

function oneEdit(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const da = a.length - i - j,
    db = b.length - i - j;
  return (da <= 1 && db <= 1) || (da === 2 && db === 2 && a[i] === b[i + 1] && a[i + 1] === b[i]);
}
export function squat(eco, name) {
  const n = canon(eco, name);
  if (n.length < 5 || n.startsWith('@') || LEGIT.has(n) || TOP[eco].includes(n)) return null;
  return TOP[eco].find((p) => p.length > 4 && oneEdit(n, p)) || null;
}

export function readDeps(path, text) {
  const base = path.slice(path.lastIndexOf('/') + 1).toLowerCase();
  const out = [];
  if (/node_modules\//.test(path)) return out;
  const exact = (s) => /^=?v?\d+\.\d+\.\d+/.test(s);
  if (base === 'package.json') {
    const j = parseJSON(text);
    if (!j) return out;
    for (const k of ['dependencies', 'optionalDependencies', 'devDependencies'])
      for (const [n, v] of Object.entries(j[k] && typeof j[k] === 'object' ? j[k] : {})) {
        const al = /^npm:((?:@[^/]+\/)?[^@]+)@?(.*)$/.exec(String(v));
        const s = al ? al[2] : String(v);
        out.push({
          eco: 'npm',
          name: al ? al[1] : n,
          spec: s,
          version: (/^[\^~=v]?(\d+\.\d+\.\d+[\w.-]*)$/.exec(s) || [])[1],
          exact: exact(s),
          dev: k === 'devDependencies',
        });
      }
  } else if (base === 'package-lock.json') {
    const j = parseJSON(text);
    for (const [p, v] of Object.entries(j?.packages || {})) {
      const n = p.split('node_modules/').pop();
      if (p && n && v?.version)
        out.push({ eco: 'npm', name: v.name || n, version: v.version, exact: true, lock: true });
    }
  } else if (
    /^requirements[\w.-]*\.(?:txt|in)$/.test(base) ||
    (/requirements\//.test(path) && base.endsWith('.txt'))
  ) {
    for (const l of text.split('\n')) {
      const s = l.replace(/(?:^|\s)#.*/, '').trim();
      let m;
      if ((m = /^(?:--(?:extra-)?index-url|-i)\s*=?\s*(\S+)/.exec(s))) out.push({ eco: 'pypi', index: m[1] });
      else if ((m = /^(?:([\w.-]+)\s*@\s*)?((?:git\+)?https?:\/\/\S+)/.exec(s)))
        out.push({ eco: 'pypi', name: m[1] || '', url: m[2] });
      else if ((m = /^([A-Za-z0-9][\w.-]*)(?:\[[^\]]*\])?\s*(?:==\s*([\w.]+))?/.exec(s)))
        out.push({ eco: 'pypi', name: m[1], version: m[2], exact: !!m[2] });
    }
  } else if (base === 'setup.py' || base === 'pyproject.toml') {
    for (const b of text.matchAll(/(?:install_requires|dependencies)\s*=\s*\[([\s\S]{0,6000}?)\]/g))
      for (const m of b[1].matchAll(
        /["']([A-Za-z0-9][\w.-]*)(?:\[[^\]]*\])?\s*(?:==\s*([\w.]+))?[^"'\n]*["']/g,
      ))
        out.push({ eco: 'pypi', name: m[1], version: m[2], exact: !!m[2] });
  }
  return out;
}

/** published : paquet npm déjà publié, dont les outils de développement ne sont jamais installés chez l'utilisateur. */
export function judgeDeps(path, text, published = false) {
  const out = [];
  const line = (n) => Math.max(0, text.indexOf(n));
  const seen = new Set();
  let count = 0;
  for (const d of readDeps(path, text)) {
    if (d.dev && (published || /^(?:workspace|file|link):/.test(d.spec))) continue;
    if (d.index) {
      if (
        !/pypi\.org|pythonhosted|pytorch\.org|nvidia\.com|huggingface\.co|aliyun|tsinghua|ustc|douban|piwheels|\$|localhost|azure|amazonaws|jfrog|nexus|gitlab/.test(
          d.index,
        )
      )
        out.push({
          id: 'index',
          sev: 'moyen',
          title: 'Installe depuis un dépôt inconnu',
          why: msg`Les paquets Python viennent de ${d.index.slice(0, 80)} et pas du site officiel.`,
          at: line(d.index),
        });
      continue;
    }
    count++;
    if (d.url) {
      if (
        /^https?:/.test(d.url) &&
        !/github\.com|gitlab\.com|pytorch\.org|pythonhosted|huggingface\.co|googleapis|nvidia|amazonaws/.test(
          d.url,
        )
      )
        out.push({
          id: 'dep-url',
          sev: 'moyen',
          title: 'Composant pris sur un site inconnu',
          why: msg`Un composant est téléchargé depuis ${d.url.slice(0, 90)}, hors des dépôts officiels.`,
          at: line(d.url),
        });
      if (!d.name) continue;
    }
    const k = d.eco + d.name + d.version;
    if (seen.has(k)) continue;
    seen.add(k);
    const t = lookup(d.eco, d.name, d.version);
    if (t === 'piege')
      out.push({
        id: 'dep-piege',
        sev: d.dev ? 'eleve' : 'critique',
        title: 'Dépend d’un paquet piégé connu',
        why: msg`« ${d.name} » figure dans la base publique des paquets malveillants (OpenSSF). L’installer, c’est installer le virus avec.`,
        at: line(d.name),
        hit: d.name,
      });
    else if (t === 'version')
      out.push({
        id: 'dep-version',
        sev: d.exact ? 'critique' : 'moyen',
        title: d.exact
          ? 'Utilise une version piratée d’un paquet'
          : 'Dépendance dont une version a été piratée',
        why: msg`« ${d.name} » est peut-être un vrai paquet, mais sa version ${d.version} a été signalée comme malveillante (base OpenSSF).`,
        at: line(d.name),
        hit: `${d.name} ${d.version}`,
      });
    else if (t === 'spam')
      out.push({
        id: 'dep-spam',
        sev: 'moyen',
        title: 'Dépend d’un paquet poubelle',
        why: msg`« ${d.name} » a été signalé comme faux paquet créé en masse.`,
        at: line(d.name),
        hit: d.name,
      });
    else if (
      d.eco === 'npm' &&
      /^https?:/.test(d.spec || '') &&
      !/github\.com|gitlab\.com|npmjs|yarnpkg|pkg\.pr\.new|npmmirror/.test(d.spec)
    )
      out.push({
        id: 'dep-url',
        sev: 'critique',
        title: 'Composant pris sur un site inconnu',
        why: msg`« ${d.name} » est téléchargé depuis ${d.spec.slice(0, 90)}, hors du dépôt officiel. Son contenu peut changer à tout moment.`,
        at: line(d.spec),
        hit: d.spec,
      });
    else if (!d.lock) {
      const s = squat(d.eco, d.name);
      if (s)
        out.push({
          id: 'dep-sosie',
          sev: 'moyen',
          title: 'Nom de paquet qui ressemble à un autre',
          why: msg`« ${d.name} » est à une lettre de « ${s} », très connu. Peut-être une simple coïncidence, peut-être un faux.`,
          at: line(d.name),
          hit: d.name,
        });
    }
  }
  const names = [...seen].join(' ');
  if (/browser[-_]cookie3/.test(names) && /webhook/i.test(names))
    out.push({
      id: 'dep-combo',
      sev: 'eleve',
      title: 'Combinaison de composants typique d’un voleur',
      why: 'Ce projet installe à la fois un lecteur de cookies de navigateur et un outil d’envoi vers Discord.',
      at: line('browser'),
    });
  out.count = count;
  return out;
}

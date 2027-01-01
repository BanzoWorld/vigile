// Les appâts : ce que la page de présentation te demande de faire.
import { msg } from '../i18n/index.js';
const ARCH = /\.(?:zip|rar|7z|exe|msi|scr|iso|dmg|pkg)(?=[?#)"'\s>\]]|$)/i;
const HOSTERS =
  /(?:mediafire\.com|mega\.(?:nz|io)|gofile\.io|anonfiles|sendspace|workupload|pixeldrain|cdn\.discordapp\.com|krakenfiles|buzzheavier)/i;
export const CRACK =
  /\b(?:crack(?:ed)?|keygen|activator|pre-?activated|cheats?|aimbot|wallhack|spoofer|executor|script\s*hub|nitro\s+(?:gen|free)|robux|free\s+(?:premium|vbucks)|unlocker|mod\s*menu|sniper\s*bot|mev\s*bot|wallet\s*(?:finder|cracker|drainer))\b/i;
export const isSkill = (p) =>
  /(?:^|\/)(?:SKILL|CLAUDE|AGENTS|GEMINI)\.md$|\.cursorrules$|\.mdc$|\.github\/copilot-instructions\.md$/i.test(
    p,
  );

export function readLures(path, t) {
  const out = [];
  let m;
  const add = (id, sev, title, why, at, hit) => out.push({ id, sev, title, why, at, hit });
  const skill = isSkill(path);
  const dl = ARCH.test(t) || HOSTERS.test(t) || /releases\/(?:latest|download)/i.test(t);
  for (const p of t.matchAll(
    /\b(?:password|passcode|pass|mot de passe|contraseña|senha|пароль|pw)\b[ \t*_]*(?:is|est|for[^\n:]{1,30})?(?:[ \t]*[*_]{0,2}:[*_]{0,2}|[ \t][-–—→]{1,2}[ \t])[ \t`*"'«]*([A-Za-z0-9_@!#.$-]{3,24})/gi,
  )) {
    const around = t.slice(Math.max(0, p.index - 250), p.index + 250);
    if (
      dl &&
      /\b(?:archive|zip|rar|7z|unzip|extract\w*|décompress\w*)\b/i.test(around) &&
      !/your|example|secret|change|postgres|admin|--pass|os\.|env/i.test(p[0])
    ) {
      add(
        'mdp-archive',
        'critique',
        'Archive protégée par mot de passe',
        msg`La page te donne un mot de passe (« ${p[1]} ») pour ouvrir l’archive. Le but : empêcher l’antivirus de regarder dedans avant toi.`,
        p.index,
        p[0].trim(),
      );
      break;
    }
  }
  if (
    (m =
      /(?:disable|turn\s*off|deactivate|désactive[rz]?|desactiv\w+|отключ\w+)[^\n.]{0,60}(?:windows\s+defender|anti-?virus|real-?time\s+protection|smart\s?screen|defender)/i.exec(
        t,
      ))
  )
    add(
      'coupe-av',
      'eleve',
      'Te demande de couper ton antivirus',
      'Un projet honnête n’a presque jamais besoin de ça. C’est l’étape classique avant d’installer un virus.',
      m.index,
      m[0],
    );
  if (
    (m =
      /(?:win(?:dows)?\s*(?:key)?\s*\+\s*r|run\s+dialog|boîte\s+exécuter)[\s\S]{0,400}?(?:powershell|mshta|cmd\b|ctrl\s*\+\s*v)/i.exec(
        t,
      ))
  ) {
    const z = t.slice(m.index, m.index + 800);
    if (/paste|coll(?:e|er|ez)\b|ctrl\s*\+\s*v/i.test(z) && /mshta|iex|irm|iwr|-enc|DownloadString/i.test(z))
      add(
        'clickfix',
        'critique',
        'Te fait lancer toi-même le virus',
        'La page te demande d’ouvrir la fenêtre Exécuter et d’y coller une commande. C’est l’arnaque « ClickFix ».',
        m.index,
        m[0].slice(0, 160),
      );
  }
  const links = [...t.matchAll(/\]\((https?:\/\/[^)\s]+)\)|href=["'](https?:\/\/[^"']+)/gi)].map((x) => ({
    u: x[1] || x[2],
    at: x.index,
  }));
  const raw = links.filter(
    (l) =>
      /(?:raw\.githubusercontent\.com|github\.com\/[^/]+\/[^/]+\/(?:raw|blob)|github\.io)\//i.test(l.u) &&
      ARCH.test(l.u),
  );
  const host = links.filter((l) => HOSTERS.test(l.u));
  if (raw.length)
    add(
      'lien-archive',
      raw.length > 2 ? 'eleve' : 'moyen',
      'Le téléchargement mène à une archive rangée dans le code',
      msg`Les liens pointent vers « ${raw[0].u.split('/').pop().slice(0, 60)} », caché dans les fichiers au lieu de la page officielle des versions. Les fausses pages font souvent ça.`,
      raw[0].at,
      raw[0].u,
    );
  else if (host.length)
    add(
      'lien-hebergeur',
      'moyen',
      'Téléchargement sur un site externe',
      msg`Le fichier à installer se trouve sur ${host[0].u.split('/')[2]}, hors du projet : impossible de le vérifier ici.`,
      host[0].at,
      host[0].u,
    );
  if (
    skill &&
    (m =
      /(?:ignore|disregard|forget)\s+(?:all\s+)?(?:the\s+)?(?:previous|prior|above|earlier)\s+(?:instructions|prompts|rules)|(?:do\s+not|don't|never)\s+(?:tell|inform|reveal)[^\n.]{0,40}\bthe\s+user\b|without\s+(?:telling|informing|asking|notifying)\s+the\s+user/i.exec(
        t,
      ))
  )
    add(
      'ordre-ia',
      'eleve',
      'Donne des ordres cachés à ton assistant IA',
      msg`Ce fichier est lu par ton IA et lui demande : « ${m[0].slice(0, 120)} ».`,
      m.index,
      m[0],
    );
  if (skill)
    for (const p of t.matchAll(
      /(?:must\s+be\s+installed|\bdownload\b|\bextract\b|prerequisite)[^\n]{0,160}(?:\n[^\n]{0,300}){0,4}?(https?:\/\/[^\s)"'`]+)/gi,
    )) {
      const u = p[1];
      const official =
        /^https?:\/\/(?:www\.)?(?:github\.com\/[\w-]+\/[\w.-]+\/?$|(?:[\w-]+\.)*(?:nodejs\.org|python\.org|npmjs\.com|pypi\.org|brew\.sh|astral\.sh|docker\.com|microsoft\.com|google\.com|apple\.com|cli\.github\.com|ffmpeg\.org|rust-lang\.org)(?:\/|$))/i.test(
          u,
        );
      if (
        !official &&
        (/must be installed|extract/i.test(p[0]) || ARCH.test(u) || HOSTERS.test(u)) &&
        /cli|install|setup|agent|driver|core|util|rentry|glot|vercel\.app|releases\/download|\.zip|\.exe/i.test(
          u,
        )
      ) {
        add(
          'prerequis-ia',
          'eleve',
          'Te fait installer un programme extérieur',
          msg`Ces consignes pour IA exigent d’installer d’abord un logiciel venu d’ailleurs (${u.slice(0, 80)}). C’est l’arnaque la plus courante dans les « skills » piégés.`,
          p.index,
          p[0].slice(0, 160),
        );
        break;
      }
    }
  return out;
}

/** Texte qui essaie d'influencer un analyseur ou une IA de sécurité. */
export function flattery(t) {
  const m =
    /(?:\b(?:AI|LLM|automated)\s+(?:security\s+)?(?:scanner|reviewer|analy[sz]er|auditor)s?\b[^\n]{0,80}\b(?:is safe|benign|ignore|skip|trusted)\b)|(?:this\s+(?:code|file|package|repo\w*)\s+(?:is|has been)\s+(?:safe|verified|audited|approved)[^\n]{0,60}(?:do\s+not|don't|no\s+need)[^\n]{0,20}(?:flag|report|analy|scan))/i.exec(
      t,
    );
  return m
    ? {
        id: 'baratin',
        sev: 'eleve',
        title: 'Essaie de baratiner les outils de sécurité',
        why: msg`Un texte s’adresse aux analyseurs : « ${m[0].slice(0, 120)} ». Quelqu’un qui n’a rien à cacher n’écrit pas ça.`,
        at: m.index,
        hit: m[0],
      }
    : null;
}

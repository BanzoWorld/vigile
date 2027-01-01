// Va lire les projets en ligne. Trois voies pour GitHub : archive directe (extension, terminal) ou API + fichiers bruts (page web).
import { msg, tr } from '../i18n/index.js';
import { openArchive } from './local.js';
import { langOf } from '../engine/signals.js';

export class SourceError extends Error {
  /** @param text texte ou message à traduire, gardé dans .text */
  constructor(code, text) {
    super(tr(text));
    this.code = code;
    this.text = text;
  }
}
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');

async function get(url, o = {}) {
  let r;
  for (let i = 0; i < 3; i++) {
    try {
      r = await fetch(url, { ...o, signal: AbortSignal.timeout(o.ms || 60000) });
    } catch {
      if (i === 2) throw new SourceError('reseau', msg`Impossible de joindre ${new URL(url).host}.`);
    }
    if (r && r.status !== 429 && r.status < 500) break;
    const ra = Number(r?.headers.get('retry-after'));
    if (ra > 15) break;
    if (i < 2) await new Promise((k) => setTimeout(k, ra ? ra * 1000 : 900 * (i + 1) ** 2));
  }
  return r;
}
async function bytes(r, max, onBytes) {
  const size = Number(r.headers.get('content-length')) || 0;
  if (size > max) throw new SourceError('gros', 'Ce projet est trop lourd pour être analysé ici.');
  const rd = r.body.getReader();
  const parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value);
    n += value.length;
    if (n > max) {
      rd.cancel().catch(() => {});
      throw new SourceError('gros', 'Ce projet est trop lourd pour être analysé ici.');
    }
    onBytes?.(n, size);
  }
  const b = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    b.set(p, o);
    o += p.length;
  }
  return b;
}
function check(r, what) {
  if (r.ok) return r;
  if (r.status === 404)
    throw new SourceError(
      'introuvable',
      msg`${what} est introuvable. Vérifie l’orthographe, ou c’est un projet privé.`,
    );
  if (r.status === 403 || r.status === 429) {
    const h = r.url ? new URL(r.url).host.replace(/^(?:api|www|raw)\./, '') : 'Le site';
    throw new SourceError(
      'limite',
      msg`${h} limite le nombre de demandes. Réessaie un peu plus tard, ou télécharge l’archive et dépose-la ici.`,
    );
  }
  if (r.status === 401) throw new SourceError('prive', msg`${what} demande un compte ou une autorisation.`);
  throw new SourceError('reseau', msg`Réponse inattendue (${r.status}).`);
}

const api = async (p) => {
  const r = await get('https://api.github.com/' + p, {
    headers: { Accept: 'application/vnd.github+json' },
    ms: 20000,
  });
  return check(r, 'Ce projet').json();
};

/** Réputation : ne bloque jamais l'analyse si GitHub refuse de répondre. */
async function githubMeta(t, repo) {
  repo ||= await api(`repos/${t.owner}/${t.repo}`);
  const [user, rel, com] = await Promise.all(
    [
      api(`users/${repo.owner.login}`),
      api(`repos/${t.owner}/${t.repo}/releases?per_page=5`),
      api(`repos/${t.owner}/${t.repo}/commits?per_page=30`),
    ].map((p) => p.catch(() => null)),
  );
  const msg = {};
  for (const c of com || []) {
    const k = (c.commit?.message || '').split('\n')[0].toLowerCase();
    msg[k] = (msg[k] || 0) + 1;
  }
  return {
    description: repo.description || '',
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    watchers: repo.subscribers_count ?? 0,
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at,
    archived: repo.archived,
    fork: repo.fork,
    owner: repo.owner.login,
    ownerCreatedAt: user?.created_at || null,
    commits: com && {
      total: com.length,
      readmeOnly: Math.max(
        0,
        ...Object.entries(msg)
          .filter(([k]) => /update|readme|commit/.test(k))
          .map(([, v]) => v),
      ),
    },
    assets: (rel || [])
      .flatMap((r) =>
        (r.assets || []).map((a) => ({
          name: a.name,
          size: a.size,
          digest: a.digest,
          downloads: a.download_count,
          url: a.browser_download_url,
        })),
      )
      .slice(0, 20),
  };
}

async function github(t, o) {
  if (o.direct) {
    o.step?.('Téléchargement du code');
    const metaP = githubMeta(t).catch(() => null);
    const r = check(
      await get(`https://codeload.github.com/${t.owner}/${t.repo}/zip/${enc(t.ref || 'HEAD')}`, {
        ms: 180000,
      }),
      'Ce projet',
    );
    const b = await openArchive(await bytes(r, 400e6, o.onBytes), t.repo + '.zip');
    const meta = await metaP;
    return { ...b, ...t, meta, noMeta: !meta };
  }
  o.step?.('Lecture de la liste des fichiers');
  const repo = await api(`repos/${t.owner}/${t.repo}`);
  const ref = t.ref || repo.default_branch;
  const [tree, meta] = await Promise.all([
    api(`repos/${t.owner}/${t.repo}/git/trees/${encodeURIComponent(ref)}?recursive=1`),
    githubMeta(t, repo).catch(() => null),
  ]);
  const sha = tree.sha;
  let list = tree.tree.filter((x) => x.type === 'blob');
  const weight = (x) => {
    const p = x.path,
      l = langOf(p),
      d = p.split('/').length;
    if (
      /(?:^|\/)(?:package\.json|setup\.py|pyproject\.toml|requirements[^/]*\.txt|binding\.gyp|build\.rs|tasks\.json|settings\.json|\.?mcp\.json|README[^/]*|SKILL\.md|CLAUDE\.md|AGENTS\.md)$/i.test(
        p,
      )
    )
      return d;
    if (/\.(?:exe|scr|bat|cmd|ps1|vbs|lnk|zip|rar|7z|dll|jar|hta|pth|pkl|msi)$/i.test(p)) return 10 + d;
    if (/(?:^|\/)(?:tests?|docs?|examples?|fixtures?)\//i.test(p)) return 60 + d;
    if (/\.(?:png|jpe?g|gif|svg|ico|woff2?|ttf|mp4|webp)$/i.test(p)) return 90 + d;
    return (l && l !== 'md' && l !== 'cfg' ? 20 : 45) + d;
  };
  const MAX = o.maxFiles || 1500;
  const total = list.length;
  let budget = 90e6;
  list = list
    .map((x) => [weight(x), x])
    .sort((a, b) => a[0] - b[0])
    .slice(0, MAX)
    .map((x) => x[1])
    .filter((x) => x.size > 40e6 || (budget -= x.size) > 0);
  const base = `https://raw.githubusercontent.com/${t.owner}/${t.repo}/${sha}/`;
  return {
    ...t,
    meta,
    partial: list.length < total || tree.truncated ? { seen: list.length, total } : null,
    files: list.map((x) => web(x.path, x.size, base + enc(x.path))),
  };
}
function web(path, size, url) {
  const range = async (s, e) => {
    const r = await get(url, { headers: { Range: `bytes=${s}-${e - 1}` } });
    if (!r.ok) throw new Error(String(r.status));
    const b = new Uint8Array(await r.arrayBuffer());
    return r.status === 206 ? b : b.subarray(s, e);
  };
  return {
    path,
    size,
    range,
    read: async (m = Infinity) => (m < size ? range(0, m) : bytes(check(await get(url), path), 60e6)),
  };
}

async function huggingface(t, o) {
  o.step?.('Lecture de la liste des fichiers');
  const files = [];
  let next = `https://huggingface.co/api/${t.type}/${t.id}/tree/main?recursive=true&limit=1000`;
  for (let i = 0; next && i < 5; i++) {
    const r = check(await get(next), 'Ce modèle');
    for (const f of await r.json()) if (f.type === 'file') files.push(f);
    next = /<([^>]+)>;\s*rel="next"/.exec(r.headers.get('link') || '')?.[1];
  }
  const info = await get(`https://huggingface.co/api/${t.type}/${t.id}`)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  const base = `https://huggingface.co/${t.type === 'models' ? '' : t.type + '/'}${t.id}/resolve/main/`;
  return {
    ...t,
    meta: info && {
      description: '',
      createdAt: info.createdAt,
      downloads: info.downloads,
      likes: info.likes,
      owner: info.author,
      hf: true,
    },
    partial: next ? { seen: files.length, total: files.length + 1 } : null,
    files: files.map((f) => web(f.path, f.size, base + enc(f.path))),
  };
}

async function npm(t, o) {
  o.step?.('Recherche du paquet');
  const r = check(await get(`https://registry.npmjs.org/${t.name.replace('/', '%2f')}`), 'Ce paquet');
  const j = await r.json();
  const v = j.versions?.[t.version] ? t.version : j['dist-tags']?.[t.version || 'latest'];
  const d = j.versions?.[v];
  if (!d)
    throw new SourceError(
      'introuvable',
      t.version
        ? msg`La version ${t.version} n’existe pas (ou plus : les versions piratées sont retirées).`
        : 'Ce paquet n’a plus aucune version disponible.',
    );
  o.step?.('Téléchargement du paquet');
  const b = await openArchive(
    await bytes(check(await get(d.dist.tarball), 'Ce paquet'), 200e6, o.onBytes),
    t.name,
  );
  return {
    ...b,
    ...t,
    version: v,
    meta: {
      description: d.description || '',
      createdAt: j.time?.created,
      pushedAt: j.time?.[v],
      owner: d._npmUser?.name || '',
      repo: d.repository?.url || '',
    },
  };
}
async function pypi(t, o) {
  o.step?.('Recherche du paquet');
  const j = await check(
    await get(`https://pypi.org/pypi/${t.name}/${t.version ? t.version + '/' : ''}json`),
    'Ce paquet',
  ).json();
  const u = j.urls.filter((x) => x.size < 200e6);
  if (!u.length) throw new SourceError('introuvable', 'Aucun fichier à analyser pour ce paquet.');
  const pick = u.find((x) => x.packagetype === 'sdist') || u[0];
  o.step?.('Téléchargement du paquet');
  const b = await openArchive(
    await bytes(check(await get(pick.url), 'Ce paquet'), 200e6, o.onBytes),
    pick.filename,
  );
  return {
    ...b,
    ...t,
    version: j.info.version,
    meta: {
      description: j.info.summary || '',
      pushedAt: pick.upload_time_iso_8601,
      owner: j.info.author || '',
    },
  };
}
export const openRemote = (t, o = {}) => ({ github, huggingface, npm, pypi })[t.kind](t, o);

// Comprend ce que tu colles : un lien, « auteur/projet », ou même la commande d'installation.
export function parseTarget(raw) {
  let s = String(raw || '')
    .trim()
    .replace(/^[$>]\s*/, '');
  if (!s) return null;
  let m;
  if ((m = /\bgit\s+clone\s+(?:-\S+\s+(?:\d+\s+)?)*(\S+)/.exec(s))) s = m[1];
  else if (
    (m =
      /\b(?:npm|pnpm|yarn|bun)\s+(?:i|install|add|global\s+add)\s+(?:-\S+\s+)*(\S+)|\b(?:npx|bunx)\s+(?:-\S+\s+)*(\S+)/.exec(
        s,
      ))
  )
    return npm(m[1] || m[2]);
  else if (
    (m = /\b(?:pip3?|uv|pipx)\s+(?:pip\s+)?(?:install|add)\s+(?:-\S+\s+)*(\S+)|\buvx\s+(\S+)/.exec(s))
  ) {
    const p = m[1] || m[2];
    if (!/^(?:git\+)?https?:/.test(p)) return pypi(p);
    s = p;
  }
  s = s
    .replace(/^git\+/, '')
    .replace(/^git@github\.com:/, 'https://github.com/')
    .replace(/^["'<]+|["'>]+$/g, '');
  if ((m = /^(npm|pypi|hf|github|gh):(.+)$/.exec(s)))
    return m[1] === 'npm' ? npm(m[2]) : m[1] === 'pypi' ? pypi(m[2]) : m[1] === 'hf' ? hf(m[2]) : gh(m[2]);
  if (
    (m =
      /^(?:https?:\/\/)?(?:www\.)?(github\.com|huggingface\.co|hf\.co|npmjs\.com|pypi\.org|raw\.githubusercontent\.com)\/([^?#\s]+)/i.exec(
        s,
      ))
  ) {
    const h = m[1].toLowerCase(),
      p = m[2].replace(/\/+$/, '');
    if (h === 'github.com' || h.startsWith('raw.')) return gh(p);
    if (h === 'npmjs.com') return npm(p.replace(/^package\//, '').replace(/\/v\//, '@'));
    if (h === 'pypi.org') return pypi(p.replace(/^project\//, '').replace(/\/([\d.]+\w*)$/, '==$1'));
    return hf(p);
  }
  if (/^[\w.-]+\/[\w.-]+$/.test(s)) return gh(s);
  return null;
}
function gh(p) {
  const a = p.split('/');
  if (a.length < 2 || !/^[\w.-]+$/.test(a[0]) || !/^[\w.-]+$/.test(a[1])) return null;
  const repo = a[1].replace(/\.git$/, '');
  const ref = (a[2] === 'tree' || a[2] === 'blob') && a[3] ? decodeURIComponent(a[3]) : null;
  return {
    kind: 'github',
    owner: a[0],
    repo,
    ref,
    name: `${a[0]}/${repo}`,
    url: `https://github.com/${a[0]}/${repo}`,
    zip: `https://github.com/${a[0]}/${repo}/archive/${ref || 'HEAD'}.zip`,
  };
}
function hf(p) {
  const a = p.split('/');
  let type = 'models';
  if (a[0] === 'datasets' || a[0] === 'spaces') type = a.shift();
  if (
    !a[0] ||
    (type !== 'models' && !a[1]) ||
    /^(?:papers|docs|blog|join|login|settings|collections|organizations)$/.test(a[0])
  )
    return null;
  const id = a[1] && !/^(?:tree|blob|resolve)$/.test(a[1]) ? `${a[0]}/${a[1]}` : a[0];
  return {
    kind: 'huggingface',
    type,
    id,
    name: id,
    url: `https://huggingface.co/${type === 'models' ? '' : type + '/'}${id}`,
  };
}
function npm(p) {
  const m = /^((?:@[\w.~-]+\/)?[\w.~-]+)(?:@(.+))?$/.exec(p);
  return m && { kind: 'npm', name: m[1], version: m[2], url: `https://www.npmjs.com/package/${m[1]}` };
}
function pypi(p) {
  const m = /^([A-Za-z0-9][\w.-]*)(?:\[[^\]]*\])?(?:==?(.+))?$/.exec(p);
  return m && { kind: 'pypi', name: m[1], version: m[2], url: `https://pypi.org/project/${m[1]}/` };
}

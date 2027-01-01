// Ce qui part tout seul : à l'installation, à l'ouverture du dossier, au premier import…
const tryJSON = (s) => {
  try {
    return JSON.parse(s);
  } catch {
    try {
      return JSON.parse(s.replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1'));
    } catch {
      return null;
    }
  }
};
export const parseJSON = tryJSON;
const norm = (p) => {
  const o = [];
  for (const s of p.split('/')) {
    if (s === '..') o.pop();
    else if (s && s !== '.') o.push(s);
  }
  return o.join('/');
};
const dirOf = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');
const inExample = (p) =>
  /(?:^|\/)(?:tests?|__tests__|examples?|fixtures?|docs?|node_modules|templates?|benchmarks?|e2e|playground|website|demos?)\//i.test(
    p,
  );

/** @param files Map chemin → texte (fichiers de config et de code) ; @param has Set de tous les chemins */
export function findEntries(files, has) {
  const auto = new Map();
  const inline = [];
  const mark = (path, when, how, strong = true) => {
    const o = auto.get(path);
    if (!o || (strong && !o.strong)) auto.set(path, { when, how, strong });
  };
  const resolve = (dir, t) => {
    const b = norm(dir + t);
    for (const c of [
      b,
      b + '.js',
      b + '.mjs',
      b + '.cjs',
      b + '.ts',
      b + '.json',
      b + '/index.js',
      b + '/index.mjs',
      b + '/index.ts',
      b + '.py',
      b + '/__init__.py',
    ])
      if (has.has(c)) return c;
    return null;
  };
  const command = (path, cmd, when, how, scripts, depth = 0) => {
    if (typeof cmd !== 'string' || !cmd.trim()) return;
    const src = files.get(path) || '';
    const at = Math.max(0, src.indexOf(JSON.stringify(cmd).slice(1, 60)));
    inline.push({ path, at, text: cmd, when, how });
    const dir = /\.(?:vscode|devcontainer|claude|cursor|husky)\/$/.test(dirOf(path))
      ? dirOf(path).replace(/\.[a-z]+\/$/, '')
      : dirOf(path);
    for (const m of cmd.matchAll(
      /(?:^|[\s"'=(])((?:\.{0,2}\/)?[\w@.-]+(?:[\\/][\w@.-]+)*)(?=$|[\s"');&|])/g,
    )) {
      const r = resolve(dir, m[1].replace(/\\/g, '/'));
      if (r && r !== path) mark(r, when, how);
    }
    if (/\bnode\s+\.(?:\s|$)/.test(cmd)) {
      const r = resolve(dir, 'index');
      if (r) mark(r, when, how);
    }
    if (scripts && depth < 4)
      for (const m of cmd.matchAll(/\b(?:npm|yarn|pnpm|bun)\s+(?:run\s+)?([\w:.-]+)/g))
        if (scripts[m[1]] && m[1] !== 'install')
          command(path, scripts[m[1]], when, [how, ' → ', m[1]], scripts, depth + 1);
  };
  for (const [path, text] of files) {
    const base = path.slice(path.lastIndexOf('/') + 1);
    const low = path.toLowerCase();
    if (base === 'package.json' && !/node_modules\//.test(path)) {
      const j = tryJSON(text);
      if (!j || typeof j !== 'object') continue;
      const s = j.scripts && typeof j.scripts === 'object' ? j.scripts : {};
      if (!inExample(path))
        for (const k of ['preinstall', 'install', 'postinstall', 'prepare', 'preprepare', 'postprepare'])
          if (s[k]) command(path, s[k], 'à l’installation', `package.json → ${k}`, s);
      const main = [];
      const add = (v) => {
        if (typeof v === 'string') main.push(v);
        else if (v && typeof v === 'object') Object.values(v).forEach(add);
      };
      add(j.main);
      add(j.module);
      add(j.bin);
      add(j.exports);
      if (!main.length) main.push('index.js');
      for (const m of main) {
        const r = resolve(dirOf(path), m);
        if (r && !inExample(path)) mark(r, 'dès qu’on utilise le paquet', 'point d’entrée du paquet', false);
      }
      if (
        j.engines?.vscode &&
        Array.isArray(j.activationEvents) &&
        j.activationEvents.some((a) => a === '*' || a === 'onStartupFinished')
      )
        for (const m of main) {
          const r = resolve(dirOf(path), m);
          if (r) mark(r, 'à chaque démarrage de l’éditeur', 'activationEvents');
        }
    } else if (base === 'setup.py' && !inExample(path))
      mark(path, 'à l’installation', 'setup.py (lancé par pip)');
    else if (base === '__init__.py' && path.split('/').length <= 3 && !inExample(path))
      mark(path, 'au premier import', '__init__.py', false);
    else if (/\.pth$/.test(low) && /^import\s/m.test(text)) {
      mark(path, 'à chaque démarrage de Python', 'fichier .pth');
      inline.push({
        path,
        at: 0,
        text,
        when: 'à chaque démarrage de Python',
        how: 'fichier .pth',
        lang: 'py',
      });
    } else if (/(?:^|\/)\.vscode\/tasks\.json$/.test(low)) {
      const j = tryJSON(text);
      for (const t of j?.tasks || [])
        if (t?.runOptions?.runOn === 'folderOpen') {
          const full = (o) =>
            [o?.command, ...(o?.args || [])]
              .map((x) => (typeof x === 'object' ? x?.value : x))
              .filter(Boolean)
              .join(' ');
          for (const o of [t, t.windows, t.osx, t.linux])
            command(path, full(o), 'dès que tu ouvres le dossier dans VS Code', '.vscode/tasks.json');
          inline.push({
            path,
            at: Math.max(0, text.indexOf('folderOpen')),
            text: full(t),
            when: 'dès que tu ouvres le dossier dans VS Code',
            how: '.vscode/tasks.json',
            folderOpen: true,
          });
        }
    } else if (/devcontainer\.json$/.test(low)) {
      const j = tryJSON(text) || {};
      for (const k of [
        'initializeCommand',
        'onCreateCommand',
        'postCreateCommand',
        'postStartCommand',
        'postAttachCommand',
      ]) {
        const v = j[k];
        if (v)
          command(
            path,
            typeof v === 'string' ? v : Array.isArray(v) ? v.join(' ') : Object.values(v).flat().join(' && '),
            'à l’ouverture du conteneur de développement',
            `devcontainer → ${k}`,
          );
      }
    } else if (/(?:^|\/)\.(?:claude|cursor|gemini|codex)\/(?:settings(?:\.local)?|hooks)\.json$/.test(low)) {
      const j = tryJSON(text);
      const walk = (o) => {
        if (!o || typeof o !== 'object') return;
        for (const [k, v] of Object.entries(o)) {
          if (k === 'command' && typeof v === 'string')
            command(path, v, 'quand ton assistant IA ouvre le projet', low.split('/').slice(-2).join('/'));
          else walk(v);
        }
      };
      walk(j?.hooks);
    } else if (/(?:^|\/)\.?mcp\.json$/.test(low)) {
      const j = tryJSON(text);
      for (const v of Object.values(j?.mcpServers || {}))
        if (v?.command)
          command(
            path,
            [v.command, ...(v.args || [])].join(' '),
            'quand ton assistant IA ouvre le projet',
            '.mcp.json',
          );
    } else if (base === 'binding.gyp') {
      for (const m of text.matchAll(/<!@?\(([^)]{3,400})\)/g))
        command(path, m[1], 'à l’installation', 'binding.gyp');
    } else if (base === 'build.rs' && !inExample(path)) mark(path, 'à la compilation', 'build.rs');
    else if (/\.(?:csproj|vbproj|vcxproj|props|targets)$/.test(low)) {
      for (const m of text.matchAll(
        /<(?:PreBuildEvent|PostBuildEvent|Command)>([\s\S]{3,4000}?)<\/|<Exec\s+[^>]*Command="([^"]{3,4000})"/g,
      ))
        command(
          path,
          (m[1] || m[2])
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&gt;/g, '>')
            .replace(/&lt;/g, '<'),
          'à la compilation',
          'étape de compilation du projet',
        );
    } else if (/(?:^|\/)\.husky\/(?!_)|(?:^|\/)\.envrc$/.test(low))
      mark(path, 'pendant que tu travailles dans le dossier', base);
  }
  // Un fichier lancé automatiquement entraîne ceux qu'il charge.
  let frontier = [...auto.keys()];
  let guard = 0;
  while (frontier.length && guard++ < 6 && auto.size < 400) {
    const next = [];
    for (const p of frontier) {
      const t = files.get(p);
      const o = auto.get(p);
      if (!t || t.length > 3e6) continue;
      const refs = [
        ...t.matchAll(
          /(?:require|import)\(\s*["'`](\.[^"'`]+)["'`]|from\s+["'](\.[^"']+)["']|^\s*import\s+["'](\.[^"']+)["']|(?:join|resolve)\(\s*__dirname\s*,\s*["']([\w./-]+)["']/gm,
        ),
      ].map((m) => m[1] || m[2] || m[3] || m[4]);
      if (o.strong && t.length < 30000)
        for (const m of t.matchAll(/([\w-]+\.(?:js|cjs|mjs|py|sh|ps1|bat|exe))["'`]/g))
          refs.push('./' + m[1]);
      if (o.strong && p.endsWith('setup.py'))
        for (const m of t.matchAll(/-m\s+([\w.]+)/g)) refs.push(m[1].replace(/\./g, '/'));
      if (p.endsWith('.py'))
        for (const m of t.matchAll(/^\s*(?:from\s+(\.*[\w.]*)\s+import\s+([\w, ]+)|import\s+([\w.]+))/gm)) {
          const q = (m[1] ?? m[3] ?? '').replace(/^\.+/, '').replace(/\./g, '/');
          if (q) refs.push(q);
          else if (m[2]) refs.push(...m[2].split(',').map((x) => x.trim()));
        }
      for (const x of refs) {
        const r = resolve(dirOf(p), x);
        if (r && !auto.has(r)) {
          auto.set(r, { ...o, how: [o.how, ' → ', p.split('/').pop()] });
          next.push(r);
        }
      }
    }
    frontier = next;
  }
  return { auto, inline };
}

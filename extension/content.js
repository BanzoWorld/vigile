// Ajoute un bouton sur les pages de projet et ouvre Vigile dans un panneau latéral.
(() => {
  const project = () => {
    const p = location.pathname.split('/').filter(Boolean);
    const h = location.hostname;
    if (h === 'github.com')
      return p.length >= 2 &&
        !/^(?:orgs|settings|marketplace|topics|features|sponsors|collections|notifications|login|search|explore|apps|users|about|pricing|codespaces|stars|trending|enterprise|readme|contact|security|customer-stories|new|account|dashboard)$/.test(
          p[0],
        )
        ? `https://github.com/${p[0]}/${p[1]}`
        : null;
    if (h === 'huggingface.co') {
      const t = /^(?:datasets|spaces)$/.test(p[0]) ? 3 : 2;
      return p.length >= t &&
        !/^(?:docs|blog|papers|join|login|settings|collections|organizations|learn|tasks|api)$/.test(p[0])
        ? `https://huggingface.co/${p.slice(0, t).join('/')}`
        : null;
    }
    return p.length >= 2 ? location.origin + location.pathname : null;
  };
  const text = (k) => chrome.i18n.getMessage(k);
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>*{box-sizing:border-box}button,a{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 10px;font:13px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#f8fafc;background:#121a23;border:1px solid #233543;border-radius:3px;cursor:pointer;white-space:nowrap}button:hover,a:hover{background:#233543}button:focus-visible,a:focus-visible{outline:1px solid #f8fafc;outline-offset:-2px}svg{width:16px;height:16px;fill:#f8fafc}#b{position:fixed;right:16px;bottom:16px;height:32px;z-index:2147483646}#p{position:fixed;inset:0 0 0 auto;width:min(var(--w,640px),100vw);z-index:2147483647;background:#0d1117;border-left:1px solid #233543;display:flex;flex-direction:column}#p[hidden],#b[hidden]{display:none}#h{display:flex;gap:6px;align-items:center;padding:5px 8px;background:#121a23;border-bottom:1px solid #233543}#h span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 12px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#f8fafc}iframe{flex:1;border:0;width:100%}#g{position:absolute;inset:0 auto 0 -4px;width:8px;cursor:col-resize;touch-action:none}.drag iframe{pointer-events:none}</style><button id="b"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 3h6.400L12 11l4.600-8H23l-5.500 9.600h-3.100L18.200 6h-.9L12 15.200 6.700 6h-.9l3.800 6.600H6.500zM7.400 14.200h3.100L12 16.800l1.500-2.600h3.100L12 22z"/></svg>${text('scan')}</button><div id="p" role="dialog" aria-label="Vigile" hidden><div id="g"></div><div id="h"><span id="t"></span><a id="o" target="_blank" rel="noopener">${text('full')}</a><button id="x">${text('close')}</button></div></div>`;
  const $ = (i) => root.getElementById(i),
    p = $('p'),
    b = $('b');
  let frame;
  const close = () => {
    p.hidden = true;
    frame?.remove();
    frame = null;
    sync();
    b.focus();
  };
  b.onclick = () => {
    const u = project();
    if (!u) return;
    const app = chrome.runtime.getURL('app.html');
    $('t').textContent = u.replace(/^https:\/\/(?:www\.)?/, '');
    $('o').href = `${app}#scan=${encodeURIComponent(u)}`;
    frame = document.createElement('iframe');
    frame.src = `${app}#embed&scan=${encodeURIComponent(u)}`;
    p.append(frame);
    p.hidden = false;
    b.hidden = true;
    $('x').focus();
  };
  $('x').onclick = close;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && frame) close();
  });
  $('g').onpointerdown = (e) => {
    $('g').setPointerCapture(e.pointerId);
    p.classList.add('drag');
    $('g').onpointermove = (m) => p.style.setProperty('--w', `${Math.max(360, innerWidth - m.clientX)}px`);
    $('g').onpointerup = () => {
      $('g').onpointermove = null;
      p.classList.remove('drag');
    };
  };
  const sync = () => {
    b.hidden = !project() || !p.hidden;
  };
  sync();
  document.documentElement.append(host);
  let href = location.href;
  setInterval(() => {
    if (location.href !== href) {
      href = location.href;
      if (frame) close();
      sync();
    }
  }, 800); // GitHub change de page sans recharger
})();

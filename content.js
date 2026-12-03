(() => {
  if (window.__hideElementPickerLoaded) return;
  window.__hideElementPickerLoaded = true;

  const KEY = 'hidden:' + location.hostname;
  let rules = [];
  let styleEl = null;

  // ---------- Apply saved rules ----------
  function applyStyle() {
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = '__hide-element-picker-style';
    }
    const probe = document.createDocumentFragment();
    const valid = rules.filter((s) => {
      try { probe.querySelector(s); return true; } catch { return false; }
    });
    styleEl.textContent = valid.map((s) => `${s}{display:none !important}`).join('\n');
    if (!styleEl.isConnected) {
      (document.head || document.documentElement).appendChild(styleEl);
    }
  }

  async function loadRules() {
    try {
      const r = await chrome.storage.local.get(KEY);
      rules = r[KEY] || [];
      applyStyle();
    } catch (e) { /* extension may have been reloaded */ }
  }

  async function addRule(selector) {
    const r = await chrome.storage.local.get(KEY);
    const list = r[KEY] || [];
    if (!list.includes(selector)) list.push(selector);
    rules = list;
    applyStyle();
    await chrome.storage.local.set({ [KEY]: list });
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[KEY]) {
      rules = changes[KEY].newValue || [];
      applyStyle();
    }
  });

  // Make sure the style tag survives if the page replaces <head>
  document.addEventListener('DOMContentLoaded', applyStyle);
  loadRules();

  // ---------- CSS selector for an element ----------
  const esc = (s) => CSS.escape(s);
  const isDynamic = (s) => /\d{4,}|^css-|^_|^js-|hover|active|focus|selected/i.test(s);

  function isUnique(sel, el) {
    try {
      const found = document.querySelectorAll(sel);
      return found.length === 1 && found[0] === el;
    } catch { return false; }
  }

  function partFor(el) {
    let part = el.tagName.toLowerCase();
    if (el.id && !isDynamic(el.id)) return '#' + esc(el.id);
    const classes = [...el.classList].filter((c) => !isDynamic(c)).slice(0, 2);
    part += classes.map((c) => '.' + esc(c)).join('');
    const parent = el.parentElement;
    if (parent) {
      let same = 0;
      try { same = parent.querySelectorAll(':scope > ' + part).length; } catch {}
      if (same > 1) {
        const idx = [...parent.children].indexOf(el) + 1;
        part += `:nth-child(${idx})`;
      }
    }
    return part;
  }

  function selectorFor(el) {
    const path = [];
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const part = partFor(cur);
      path.unshift(part);
      const sel = path.join(' > ');
      if (part.startsWith('#') || isUnique(sel, el)) return sel;
      cur = cur.parentElement;
    }
    return path.join(' > ');
  }

  // ---------- Picker mode ----------
  let picking = false;
  let target = null;
  let chain = [];
  let box = null;
  let bar = null;

  function setTarget(el) {
    target = el;
    if (!box) return;
    if (!el) { box.style.display = 'none'; return; }
    const r = el.getBoundingClientRect();
    Object.assign(box.style, {
      display: 'block',
      left: r.left + 'px', top: r.top + 'px',
      width: r.width + 'px', height: r.height + 'px'
    });
  }

  const isOurs = (el) => el === box || el === bar || (bar && bar.contains(el));
  const isRoot = (el) => !el || el === document.documentElement || el === document.body;

  function onMove(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || isOurs(el) || isRoot(el)) { setTarget(null); return; }
    chain = [];
    setTarget(el);
  }

  function block(e) {
    if (isOurs(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  async function onClick(e) {
    if (isOurs(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!target || isRoot(target)) return;
    const sel = selectorFor(target);
    setTarget(null);
    chain = [];
    await addRule(sel);
  }

  function onKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      stopPicker();
    } else if (e.key === 'ArrowUp' && target) {
      e.preventDefault(); e.stopImmediatePropagation();
      const p = target.parentElement;
      if (p && !isRoot(p)) { chain.push(target); setTarget(p); }
    } else if (e.key === 'ArrowDown' && chain.length) {
      e.preventDefault(); e.stopImmediatePropagation();
      setTarget(chain.pop());
    }
  }

  function startPicker() {
    if (picking) return;
    picking = true;

    box = document.createElement('div');
    Object.assign(box.style, {
      position: 'fixed', zIndex: '2147483646', pointerEvents: 'none',
      background: 'rgba(220, 38, 38, 0.18)', outline: '2px solid #dc2626',
      outlineOffset: '-1px', display: 'none', transition: 'all 40ms linear'
    });

    bar = document.createElement('div');
    bar.textContent = 'Click an element to hide it · ↑/↓ select parent/child · Esc to finish';
    Object.assign(bar.style, {
      position: 'fixed', left: '50%', bottom: '16px', transform: 'translateX(-50%)',
      zIndex: '2147483647', padding: '8px 14px', borderRadius: '8px',
      background: '#111827', color: '#fff', font: '13px system-ui, sans-serif',
      boxShadow: '0 4px 16px rgba(0,0,0,.35)', pointerEvents: 'none'
    });

    document.documentElement.append(box, bar);
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onClick, true);
    for (const t of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'auxclick', 'contextmenu', 'dblclick']) {
      document.addEventListener(t, block, true);
    }
    document.addEventListener('keydown', onKey, true);
  }

  function stopPicker() {
    if (!picking) return;
    picking = false;
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('click', onClick, true);
    for (const t of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'auxclick', 'contextmenu', 'dblclick']) {
      document.removeEventListener(t, block, true);
    }
    document.removeEventListener('keydown', onKey, true);
    box?.remove(); bar?.remove();
    box = bar = target = null;
    chain = [];
  }

  // ---------- Messages from the popup ----------
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'ping') {
      sendResponse({ host: location.hostname });
    } else if (msg?.type === 'startPicker') {
      startPicker();
      sendResponse({ ok: true });
    }
  });
})();

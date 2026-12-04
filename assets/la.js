// 線性代數・證明導讀：頁面互動（深淺色、節導覽、逐步證明、quiz、詞彙卡、引用預覽、依賴圖、互動圖載入）
window.Widgets = window.Widgets || {};
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const typeset = els => (window.MathJax && MathJax.typesetPromise) ? MathJax.typesetPromise(els) : Promise.resolve();

// 深淺色
$$('button.theme').forEach(b => b.addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
}));

// 節導覽 scroll-spy
(function () {
  const links = $$('.secnav a');
  const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (!secs.length) return;
  let cur = null;
  function spy() {
    let on = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top < 120) on = s;
    if (on === cur) return;
    cur = on;
    links.forEach(a => { const y = a.getAttribute('href') === '#' + on.id; a.classList.toggle('on', y); if (y) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  }
  addEventListener('scroll', spy, { passive: true });
  spy();
})();

// 逐步證明
$$('details.proof').forEach(d => {
  const ol = d.querySelector('ol.steps'), steps = $$(':scope > li', ol);
  const [mode, next, all] = ['.stepmode', '.next', '.all'].map(s => d.querySelector(s));
  const pos = d.querySelector('.pos');
  let k = 0;
  function show() {
    steps.forEach((li, i) => { li.classList.toggle('hidden', i >= k); li.classList.toggle('last', i === k - 1); });
    pos.textContent = `第 ${k} / ${steps.length} 步`;
    next.hidden = k >= steps.length;
  }
  mode.addEventListener('click', () => {
    if (ol.classList.contains('stepping')) { ol.classList.remove('stepping'); mode.textContent = '逐步顯示'; next.hidden = all.hidden = true; pos.textContent = ''; return; }
    ol.classList.add('stepping'); mode.textContent = '取消逐步'; all.hidden = false; k = 1; show();
  });
  next.addEventListener('click', () => { k++; show(); });
  all.addEventListener('click', () => { k = steps.length; show(); });
});

// quiz：點選項立刻判斷，顯示解釋
$$('.quiz').forEach(q => {
  const opts = $$('button.opt', q), exp = q.querySelector('.q-exp');
  opts.forEach(b => b.addEventListener('click', () => {
    opts.forEach(o => o.classList.remove('wrong'));
    b.classList.add(b.dataset.ok === '1' ? 'right' : 'wrong');
    if (b.dataset.ok === '1') { opts.forEach(o => o.disabled = true); exp.hidden = false; }
    else exp.hidden = true;
  }));
});

// 詞彙卡
$$('.deck').forEach(d => {
  const box = d.querySelector('.fcards');
  box.addEventListener('click', e => { const c = e.target.closest('.fcard'); if (c) c.classList.toggle('flip'); });
  box.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('fcard')) { e.preventDefault(); e.target.classList.toggle('flip'); } });
  d.querySelector('.shuffle').addEventListener('click', () => {
    const cs = $$('.fcard', box);
    for (let i = cs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cs[i], cs[j]] = [cs[j], cs[i]]; }
    cs.forEach(c => { c.classList.remove('flip'); box.append(c); });
  });
  d.querySelector('.flipall').addEventListener('click', () => {
    const cs = $$('.fcard', box), any = cs.some(c => !c.classList.contains('flip'));
    cs.forEach(c => c.classList.toggle('flip', any));
  });
});

// 引用預覽：滑到 a.ref 顯示該定理的敘述（同頁直接複製已排版的 DOM）
(function () {
  const peek = document.getElementById('peek');
  if (!peek) return;
  let timer;
  function stubStmt(id) {
    for (const g of $$('[data-graph]')) { const d = JSON.parse(g.dataset.graph); if (d[id]) return d[id]; }
    return null;
  }
  document.addEventListener('mouseover', e => {
    const a = e.target.closest('.ref[data-ref]');
    if (!a) return;
    clearTimeout(timer);
    const id = a.dataset.ref, box = document.getElementById('t-' + id);
    let head, body;
    if (box) {
      head = box.querySelector('.box-h').cloneNode(true); head.querySelector('.graph-btn')?.remove();
      body = (box.querySelector('.stmt') || box.querySelector('.box-b')).cloneNode(true);
    } else {
      const d = stubStmt(id); if (!d) return;
      head = document.createElement('div'); head.textContent = d.kind + '：' + d.label;
      body = document.createElement('div'); body.innerHTML = d.stmt;
    }
    peek.innerHTML = ''; head.className = 'pk-h'; peek.append(head, body);
    peek.hidden = false;
    if (!box) typeset([peek]);
    const r = a.getBoundingClientRect();
    peek.style.left = Math.max(8, Math.min(scrollX + r.left, scrollX + innerWidth - peek.offsetWidth - 8)) + 'px';
    peek.style.top = (scrollY + r.bottom + 6) + 'px';
  });
  document.addEventListener('mouseout', e => { if (e.target.closest('.ref[data-ref]')) timer = setTimeout(() => peek.hidden = true, 150); });
})();

// 從網址 #t-id 進來時閃一下目標
function flash(id) { const b = document.getElementById(id); if (!b) return; b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); }
addEventListener('hashchange', () => flash(location.hash.slice(1)));
if (location.hash) setTimeout(() => flash(location.hash.slice(1)), 600);

// 依賴圖
$$('.graphwrap').forEach(w => {
  const data = JSON.parse(w.dataset.graph), svg = w.querySelector('svg.dgraph'), panel = w.querySelector('.gpanel');
  const nodes = Object.fromEntries($$('g.node', svg).map(g => [g.dataset.node, g]));
  const post = {};
  for (const [id, d] of Object.entries(data)) for (const u of d.uses) (post[u] = post[u] || []).push(id);
  function closure(id, nbr) { const seen = new Set(), st = [id]; while (st.length) for (const u of nbr(st.pop()) || []) if (!seen.has(u)) { seen.add(u); st.push(u); } return seen; }
  let cur = null;
  function select(id) {
    cur = id; svg.classList.add('sel');
    const pre = closure(id, x => data[x]?.uses), pst = new Set(post[id] || []);
    for (const [k, g] of Object.entries(nodes)) { g.classList.toggle('cur', k === id); g.classList.toggle('pre', pre.has(k)); g.classList.toggle('post', pst.has(k)); }
    $$('.edges path', svg).forEach(p => {
      const f = p.dataset.from, t = p.dataset.to;
      p.classList.toggle('on', (t === id || pre.has(t)) && (pre.has(f)));
      p.classList.toggle('on2', f === id);
    });
    const d = data[id];
    const go = d.href ? `<a class="go" href="${d.href}">前往定理與證明 ▸</a>` : '<span class="muted">（這一章還沒寫成網頁）</span>';
    const names = s => [...s].map(x => data[x].label).join('、') || '無';
    panel.innerHTML = `<div class="gp-h">${d.kind}　${d.label}</div><div class="gp-stmt">${d.stmt}</div><p>${go}</p>
      <p class="legend">直接用到：${d.uses.map(x => data[x].label).join('、') || '無'}<br>所有前置結果（${pre.size} 個，黃色）：${names(pre)}<br>直接用到它的（虛線）：${names(pst)}</p>`;
    typeset([panel]);
  }
  svg.addEventListener('click', e => {
    const g = e.target.closest('g.node'); if (!g) { svg.classList.remove('sel'); cur = null; return; }
    const id = g.dataset.node;
    if (cur === id && data[id].href) location.href = data[id].href; else select(id);
  });
  svg.addEventListener('keydown', e => { const g = e.target.closest('g.node'); if (g && e.key === 'Enter') select(g.dataset.node); });
  // 拖動平移＋滾輪縮放（改 svg 的 width/height，viewBox 不動）
  const sc = w.querySelector('.gscroll'), W0 = +svg.getAttribute('width'), H0 = +svg.getAttribute('height');
  let z = 1;
  const zmin = () => Math.min(1, (sc.clientWidth - 4) / W0, (sc.clientHeight - 4) / H0);
  function zoom(nz, cx = sc.clientWidth / 2, cy = sc.clientHeight / 2) {
    nz = Math.max(zmin(), Math.min(2.5, nz));
    const r0 = svg.getBoundingClientRect(), s0 = sc.getBoundingClientRect();
    const px = (s0.left + cx - r0.left) / z, py = (s0.top + cy - r0.top) / z;   // 游標下的圖座標
    z = nz; svg.setAttribute('width', W0 * z); svg.setAttribute('height', H0 * z);
    const r1 = svg.getBoundingClientRect();
    sc.scrollLeft += r1.left + px * z - (s0.left + cx); sc.scrollTop += r1.top + py * z - (s0.top + cy);
  }
  sc.addEventListener('wheel', e => {
    e.preventDefault();
    const s0 = sc.getBoundingClientRect();
    zoom(z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), e.clientX - s0.left, e.clientY - s0.top);
  }, { passive: false });
  w.querySelector('.zin').onclick = () => zoom(z * 1.25);
  w.querySelector('.zout').onclick = () => zoom(z / 1.25);
  w.querySelector('.zfit').onclick = () => zoom(0);
  w.querySelector('.z1').onclick = () => zoom(1);
  let drag = null, justDragged = false;
  sc.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop, id: e.pointerId, on: false };
  });
  sc.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.hypot(dx, dy) > 4) { drag.on = true; sc.setPointerCapture(drag.id); sc.classList.add('dragging'); }
    if (drag.on) { sc.scrollLeft = drag.l - dx; sc.scrollTop = drag.t - dy; e.preventDefault(); }
  });
  const end = () => { if (drag?.on) { justDragged = true; setTimeout(() => justDragged = false, 0); } drag = null; sc.classList.remove('dragging'); };
  sc.addEventListener('pointerup', end); sc.addEventListener('pointercancel', end);
  sc.addEventListener('click', e => { if (justDragged) { e.stopPropagation(); e.preventDefault(); } }, true);
  w.selectNode = id => { if (nodes[id]) { select(id); nodes[id].scrollIntoView({ block: 'center', inline: 'center' }); } };
});
// 定理框的「依賴圖」按鈕：捲到本章依賴圖並選取
$$('.graph-btn').forEach(b => b.addEventListener('click', () => {
  const w = document.querySelector('#chapter-graph .graphwrap');
  if (!w) return;
  w.scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => w.selectNode(b.dataset.node), 400);
}));

// 互動圖：<div data-widget="名稱" data-params="{...}">，由 assets/widgets/名稱.js 註冊 Widgets[名稱](el, params)
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k instanceof Node ? k : document.createTextNode(k));
  return e;
}
addEventListener('DOMContentLoaded', () => $$('[data-widget]').forEach(w => {
  const f = Widgets[w.dataset.widget];
  if (f) f(w, JSON.parse(w.dataset.params || '{}'));
}));

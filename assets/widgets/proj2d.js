// 2D projection 與 Gram-Schmidt。左圖：拖動 u、v，看 v 在 Span(u) 上的 projection 與垂直分量。
// 右圖：拖動 v1、v2，按「下一步」逐步做 Gram-Schmidt（w1 = v1 → 投影 → w2 = v2 − proj → 單位化）。
Widgets.proj2d = function (root, params) {
  const NS = 'http://www.w3.org/2000/svg', S = 30, R = 5, SZ = 2 * R * S;
    const sv = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
  const C = { get u() { return col('--w-blue'); }, get v() { return col('--w-orange'); }, get p() { return col('--w-green'); }, get r() { return col('--w-red'); }, get w2() { return col('--w-purple'); } };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1], sc = (k, a) => [k * a[0], k * a[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const nrm = a => Math.hypot(a[0], a[1]);
  function frac(x) {
    if (Math.abs(x - Math.round(x)) < 1e-9) return String(Math.round(x));
    for (let q = 2; q <= 30; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-9) return `${p}/${q}`; }
    return x.toFixed(3);
  }
  const vec = a => `(${frac(a[0])}, ${frac(a[1])})`;

  function board(state, keys, render) {
    const svg = sv('svg', { viewBox: `0 0 ${SZ} ${SZ}`, width: SZ, height: SZ, class: 'g2d' });
    const X = x => SZ / 2 + x * S, Y = y => SZ / 2 - y * S;
    const g = {
      svg, X, Y,
      line(p, q, a) { svg.append(sv('line', { x1: X(p[0]), y1: Y(p[1]), x2: X(q[0]), y2: Y(q[1]), ...a })); },
      arrow(p, q, color, w = 3, dash, label) {
        const [x1, y1, x2, y2] = [X(p[0]), Y(p[1]), X(q[0]), Y(q[1])], L = Math.hypot(x2 - x1, y2 - y1);
        if (L < 1) return;
        const ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = 10;
        svg.append(sv('line', { x1, y1, x2: x2 - ux * h * .8, y2: y2 - uy * h * .8, stroke: color, 'stroke-width': w, 'stroke-dasharray': dash || '' }));
        svg.append(sv('path', { d: `M${x2},${y2} L${x2 - ux * h - uy * h * .5},${y2 - uy * h + ux * h * .5} L${x2 - ux * h + uy * h * .5},${y2 - uy * h - ux * h * .5}Z`, fill: color }));
        if (label) { const t = sv('text', { x: x2 + 8, y: y2 - 6, fill: color, 'font-weight': 700, 'font-size': 14 }); t.textContent = label; svg.append(t); }
      },
      handle(k, color, label) {
        const [x, y] = state[k];
        const h = sv('circle', { cx: X(x), cy: Y(y), r: 9, fill: color, 'fill-opacity': .25, stroke: color, 'stroke-width': 2, style: 'cursor:grab' });
        h.dataset.k = k; svg.append(h);
        const t = sv('text', { x: X(x) + 11, y: Y(y) - 9, fill: color, 'font-weight': 700, 'font-size': 15 }); t.textContent = label; svg.append(t);
      },
      rightAngle(at, d1, d2) {      // 在 at 畫直角記號，d1、d2 為兩個方向（單位向量）
        const s = .32, a = [at[0] + d1[0] * s, at[1] + d1[1] * s], b = [a[0] + d2[0] * s, a[1] + d2[1] * s], c = [at[0] + d2[0] * s, at[1] + d2[1] * s];
        svg.append(sv('path', { d: `M${X(a[0])},${Y(a[1])} L${X(b[0])},${Y(b[1])} L${X(c[0])},${Y(c[1])}`, fill: 'none', stroke: col('--muted'), 'stroke-width': 1.5 }));
      },
      bg() {
        svg.replaceChildren();
        svg.append(sv('rect', { width: SZ, height: SZ, fill: col('--panel') }));
        for (let i = -R; i <= R; i++) { g.line([i, -R], [i, R], { stroke: col('--line') }); g.line([-R, i], [R, i], { stroke: col('--line') }); }
        g.line([-R, 0], [R, 0], { stroke: col('--muted') }); g.line([0, -R], [0, R], { stroke: col('--muted') });
      },
    };
    let drag = null;
    function pt(e) {
      const r = svg.getBoundingClientRect(), k = SZ / r.width;
      let x = ((e.clientX - r.left) * k - SZ / 2) / S, y = (SZ / 2 - (e.clientY - r.top) * k) / S;
      x = Math.max(-R + .2, Math.min(R - .2, x)); y = Math.max(-R + .2, Math.min(R - .2, y));
      return [Math.round(x * 2) / 2, Math.round(y * 2) / 2];
    }
    svg.addEventListener('pointerdown', e => { const k = e.target.dataset && e.target.dataset.k; if (keys.includes(k)) { drag = k; svg.setPointerCapture(e.pointerId); e.preventDefault(); } });
    svg.addEventListener('pointermove', e => { if (!drag) return; const p = pt(e); if (nrm(p) < 1e-9 && drag !== 'v') return; state[drag] = p; render(); });
    svg.addEventListener('pointerup', () => { drag = null; });
    return g;
  }

  // ---- 左：projection 到 Span(u)
  const A = { u: [3, 1], v: [1, 3] };
  const infoA = el('div', { class: 'w-info' });
  const gA = board(A, ['u', 'v'], drawA);
  function drawA() {
    gA.bg();
    const { u, v } = A, uu = dot(u, u), c = dot(v, u) / uu, p = sc(c, u), r = sub(v, p);
    gA.line(sc(-20, u), sc(20, u), { stroke: C.u, 'stroke-opacity': .3, 'stroke-width': 4 });
    gA.line(p, v, { stroke: C.r, 'stroke-width': 2, 'stroke-dasharray': '5 4' });
    if (nrm(r) > 1e-6 && Math.abs(c) * nrm(u) > .2) gA.rightAngle(p, sc(-Math.sign(c) / nrm(u), u), sc(1 / nrm(r), r));
    gA.arrow([0, 0], p, C.p, 3.5, null, 'proj');
    gA.arrow([0, 0], u, C.u, 3); gA.arrow([0, 0], v, C.v, 3);
    gA.handle('u', C.u, 'u'); gA.handle('v', C.v, 'v');
    const b = (s, k) => `<b style="color:${C[k]}">${s}</b>`;
    infoA.innerHTML = `<p>${b('u', 'u')} = ${vec(u)}，${b('v', 'v')} = ${vec(v)}</p>
<p>⟨v,u⟩ = ${frac(dot(v, u))}，⟨u,u⟩ = ${frac(uu)}</p>
<p>${b('proj', 'p')} = (⟨v,u⟩/⟨u,u⟩)·u = ${frac(c)}·u = ${vec(p)}</p>
<p>${b('v − proj', 'r')} = ${vec(r)}，⟨v − proj, u⟩ = ${frac(dot(r, u))}</p>
<p class="muted">虛線和藍色直線 Span(u) 垂直：proj 是直線上離 v 最近的點，距離 ‖v − proj‖ = ${nrm(r).toFixed(3)}。</p>`;
  }

  // ---- 右：Gram-Schmidt
  const B = { v1: [2, 1], v2: [1, 3], step: 0 };
  const STEPS = ['原本的 v₁、v₂', '第 1 步：w₁ = v₁', '第 2 步：算 v₂ 在 Span(w₁) 上的 projection', '第 3 步：w₂ = v₂ − proj，和 w₁ 垂直', '第 4 步：除以長度，得到 orthonormal basis e₁、e₂'];
  const infoB = el('div', { class: 'w-info' });
  const stepLbl = el('span', { class: 'muted' });
  const gB = board(B, ['v1', 'v2'], drawB);
  function drawB() {
    gB.bg();
    const { v1, v2, step } = B, w1 = v1, c = dot(v2, w1) / dot(w1, w1), p = sc(c, w1), w2 = sub(v2, p);
    const dep = nrm(w2) < 1e-9;
    stepLbl.textContent = STEPS[step];
    const faint = step >= 4 ? .35 : 1;
    if (step >= 2) { gB.line(sc(-20, w1), sc(20, w1), { stroke: C.u, 'stroke-opacity': .25, 'stroke-width': 4 }); gB.arrow([0, 0], p, C.p, 3, null, step < 4 ? 'proj' : ''); gB.line(p, v2, { stroke: C.r, 'stroke-width': 2, 'stroke-dasharray': '5 4' }); }
    if (step >= 3 && !dep) { gB.arrow([0, 0], w2, C.w2, 3.5, null, step >= 4 ? '' : 'w₂'); gB.rightAngle([0, 0], sc(1 / nrm(w1), w1), sc(1 / nrm(w2), w2)); }
    if (step >= 4 && !dep) { gB.arrow([0, 0], sc(1 / nrm(w1), w1), C.u, 4.5, null, 'e₁'); gB.arrow([0, 0], sc(1 / nrm(w2), w2), C.w2, 4.5, null, 'e₂'); }
    gB.arrow([0, 0], v2, C.v, step >= 3 ? 1.5 : 3, step >= 3 ? '4 3' : null);
    gB.arrow([0, 0], v1, C.u, step >= 1 ? 3 * faint + 1 : 3);
    gB.handle('v1', C.u, step >= 1 ? 'v₁ = w₁' : 'v₁'); gB.handle('v2', C.v, 'v₂');
    const lines = [`<p>v₁ = ${vec(v1)}，v₂ = ${vec(v2)}</p>`];
    if (step >= 1) lines.push(`<p>w₁ = v₁ = ${vec(w1)}，⟨w₁,w₁⟩ = ${frac(dot(w1, w1))}</p>`);
    if (step >= 2) lines.push(`<p>proj = (⟨v₂,w₁⟩/⟨w₁,w₁⟩)·w₁ = (${frac(dot(v2, w1))}/${frac(dot(w1, w1))})·w₁ = ${vec(p)}</p>`);
    if (step >= 3) lines.push(dep ? '<p style="color:var(--bad)">w₂ = 0：v₁、v₂ 線性相依，Gram-Schmidt 需要一組 basis。</p>'
      : `<p>w₂ = v₂ − proj = ${vec(w2)}；⟨w₁,w₂⟩ = ${frac(dot(w1, w2))}</p>`);
    if (step >= 4 && !dep) lines.push(`<p>e₁ = w₁/‖w₁‖ ≈ (${(w1[0] / nrm(w1)).toFixed(3)}, ${(w1[1] / nrm(w1)).toFixed(3)})，e₂ = w₂/‖w₂‖ ≈ (${(w2[0] / nrm(w2)).toFixed(3)}, ${(w2[1] / nrm(w2)).toFixed(3)})</p>`);
    lines.push('<p class="muted">拖動 v₁、v₂ 會即時重算；試試把 v₂ 拖到 v₁ 的直線上。</p>');
    infoB.innerHTML = lines.join('');
  }
  const next = el('button', { onclick: () => { B.step = Math.min(4, B.step + 1); drawB(); } }, '下一步 ▸');
  const reset = el('button', { onclick: () => { B.step = 0; drawB(); } }, '從頭');

  root.append(el('div', { class: 'w-title' }, params.title || 'projection 與 Gram-Schmidt'),
    el('div', { class: 'row' }, el('b', {}, 'projection 到 Span(u)')),
    el('div', { class: 'w-body' }, gA.svg, infoA),
    el('div', { class: 'row' }, el('b', {}, 'Gram-Schmidt'), next, reset, stepLbl),
    el('div', { class: 'w-body' }, gB.svg, infoB));
  const redraw = () => { drawA(); drawB(); };
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  redraw();
};

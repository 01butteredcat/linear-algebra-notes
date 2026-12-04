// 2D 格線元件。mode=basis：拖動 b1、b2 看它們張成的座標格線、是否線性相依，以及 v 對這組 basis 的座標。
// mode=transform：b1、b2 解讀成 A 的兩個 column（Ae₁、Ae₂），畫出 A 把標準格線與單位正方形變成的樣子、det A 是有號面積；
// 圖中的「F」字形顯示方向（det<0 時鏡射）。
Widgets.grid2d = function (root, params) {
  if (params.mode === 'transform') return transform2d(root, params);
  const NS = 'http://www.w3.org/2000/svg', S = 34, R = 5.5, SZ = 2 * R * S;
  const st = { b1: [2, 1], b2: [-1, 1.5], v: [3, 3.5], snap: true };
  const presets = { '標準 basis': [[1, 0], [0, 1], [3, 2]], '斜的 basis': [[2, 1], [-1, 1.5], [3, 3.5]], '線性相依': [[2, 1], [-3, -1.5], [3, 3.5]] };
  const sv = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const X = x => SZ / 2 + x * S, Y = y => SZ / 2 - y * S;
  const svg = sv('svg', { viewBox: `0 0 ${SZ} ${SZ}`, width: SZ, height: SZ, class: 'g2d' });
  const css = getComputedStyle(document.documentElement);
  const col = n => css.getPropertyValue(n).trim();
  const C = { get b1() { return col('--w-blue'); }, get b2() { return col('--w-green'); }, get v() { return col('--w-orange'); } };
  const info = el('div', { class: 'w-info' });
  const snapBox = el('input', { type: 'checkbox', checked: '' });
  snapBox.addEventListener('change', () => { st.snap = snapBox.checked; });
  const btns = Object.entries(presets).map(([k, p]) => el('button', { onclick: () => { [st.b1, st.b2, st.v] = p.map(q => q.slice()); draw(); } }, k));
  root.append(el('div', { class: 'w-title' }, params.title || '拖動向量：basis 決定的座標格線'),
    el('div', { class: 'row' }, ...btns, el('label', {}, snapBox, ' 吸附到 0.5 格點')),
    el('div', { class: 'w-body' }, svg, info));

  function frac(x) {
    if (Math.abs(x - Math.round(x)) < 1e-9) return String(Math.round(x));
    for (let q = 2; q <= 24; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-9) return `${p}/${q}`; }
    return x.toFixed(3);
  }
  const vec = a => `(${frac(a[0])}, ${frac(a[1])})`;
  function line(x1, y1, x2, y2, a) { svg.append(sv('line', { x1: X(x1), y1: Y(y1), x2: X(x2), y2: Y(y2), ...a })); }
  function arrow(p, q, color, w = 3, dash) {
    const [x1, y1, x2, y2] = [X(p[0]), Y(p[1]), X(q[0]), Y(q[1])], L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) return;
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = 10;
    svg.append(sv('line', { x1, y1, x2: x2 - ux * h * .8, y2: y2 - uy * h * .8, stroke: color, 'stroke-width': w, 'stroke-dasharray': dash || '' }));
    if (!dash) svg.append(sv('path', { d: `M${x2},${y2} L${x2 - ux * h - uy * h * .5},${y2 - uy * h + ux * h * .5} L${x2 - ux * h + uy * h * .5},${y2 - uy * h - ux * h * .5}Z`, fill: color }));
  }
  function draw() {
    svg.replaceChildren();
    const ink = col('--ink'), line0 = col('--line'), muted = col('--muted');
    svg.append(sv('rect', { width: SZ, height: SZ, fill: col('--panel') }));
    for (let i = -5; i <= 5; i++) { line(i, -R, i, R, { stroke: line0 }); line(-R, i, R, i, { stroke: line0 }); }
    line(-R, 0, R, 0, { stroke: muted }); line(0, -R, 0, R, { stroke: muted });
    const [a, c] = st.b1, [b, d] = st.b2, det = a * d - b * c, ind = Math.abs(det) > 1e-9;
    const g = { stroke: C.b1, 'stroke-opacity': .35, 'stroke-width': 1.2 };
    if (ind) {
      for (let i = -12; i <= 12; i++) {
        line(i * a - 30 * b, i * c - 30 * d, i * a + 30 * b, i * c + 30 * d, { ...g, stroke: C.b1 });
        line(i * b - 30 * a, i * d - 30 * c, i * b + 30 * a, i * d + 30 * c, { ...g, stroke: C.b2 });
      }
      // 基本平行四邊形
      svg.append(sv('path', { d: `M${X(0)},${Y(0)} L${X(a)},${Y(c)} L${X(a + b)},${Y(c + d)} L${X(b)},${Y(d)}Z`, fill: C.b1, 'fill-opacity': .08 }));
    } else {
      const u = Math.hypot(a, c) > 1e-9 ? [a, c] : [b, d];
      if (Math.hypot(...u) > 1e-9) line(-30 * u[0], -30 * u[1], 30 * u[0], 30 * u[1], { stroke: col('--warn'), 'stroke-width': 4, 'stroke-opacity': .35 });
    }
    let coord = null;
    if (ind) {
      const [x, y] = st.v, c1 = (d * x - b * y) / det, c2 = (a * y - c * x) / det;
      coord = [c1, c2];
      arrow([0, 0], [c1 * a, c1 * c], C.b1, 2, '6 4');
      arrow([c1 * a, c1 * c], st.v, C.b2, 2, '6 4');
    }
    arrow([0, 0], st.v, C.v, 3);
    arrow([0, 0], st.b1, C.b1, 3.5);
    arrow([0, 0], st.b2, C.b2, 3.5);
    for (const k of ['b1', 'b2', 'v']) {
      const [x, y] = st[k];
      const h = sv('circle', { cx: X(x), cy: Y(y), r: 9, fill: C[k], 'fill-opacity': .25, stroke: C[k], 'stroke-width': 2, style: 'cursor:grab' });
      h.dataset.k = k; svg.append(h);
      const t = sv('text', { x: X(x) + 11, y: Y(y) - 9, fill: C[k], 'font-weight': 700, 'font-size': 15 });
      t.textContent = k[0];
      if (k !== 'v') { const sub = sv('tspan', { dy: 4, 'font-size': 11 }); sub.textContent = k[1]; t.append(sub); }
      svg.append(t);
    }
    const sp = (s, c) => `<b style="color:${c}">${s}</b>`;
    let h = `<p>${sp('b₁', C.b1)} = ${vec(st.b1)}，${sp('b₂', C.b2)} = ${vec(st.b2)}</p>`;
    h += `<p>det[b₁ b₂] = ${frac(det)}　→　` + (ind ? '<b style="color:var(--ok)">linearly independent</b>' : '<b style="color:var(--bad)">linearly dependent</b>') + '</p>';
    if (ind) {
      h += `<p>Span(b₁, b₂) = ℝ²：每個點都落在某個格子裡，所以 {b₁, b₂} 是 ℝ² 的一組 basis。</p>`;
      h += `<p>${sp('v', C.v)} = ${vec(st.v)} = ${sp(frac(coord[0]), C.b1)}·b₁ + ${sp(frac(coord[1]), C.b2)}·b₂</p>`;
      h += `<p class="muted">所以 v 對這組 basis 的座標是 (${frac(coord[0])}, ${frac(coord[1])})；虛線是先走 c₁b₁ 再走 c₂b₂。寫法唯一，因為 b₁, b₂ 線性獨立。</p>`;
    } else if (Math.hypot(...st.b1) + Math.hypot(...st.b2) > 1e-9) {
      h += `<p>兩個向量落在同一條過原點的直線上（紅色），Span(b₁, b₂) 只是這條線，不是整個 ℝ²。</p><p class="muted">此時 v 一般不在 span 裡；就算在，寫法也不唯一。</p>`;
    } else h += '<p>兩個都是零向量，Span = {0}。</p>';
    info.innerHTML = h;
  }
  let drag = null;
  function pt(e) {
    const r = svg.getBoundingClientRect(), k = SZ / r.width;
    let x = ((e.clientX - r.left) * k - SZ / 2) / S, y = (SZ / 2 - (e.clientY - r.top) * k) / S;
    x = Math.max(-R + .2, Math.min(R - .2, x)); y = Math.max(-R + .2, Math.min(R - .2, y));
    if (st.snap) { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; }
    return [x, y];
  }
  svg.addEventListener('pointerdown', e => { const k = e.target.dataset && e.target.dataset.k; if (k) { drag = k; svg.setPointerCapture(e.pointerId); e.preventDefault(); } });
  svg.addEventListener('pointermove', e => { if (!drag) return; st[drag] = pt(e); draw(); });
  svg.addEventListener('pointerup', () => { drag = null; });
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  draw();
};

function transform2d(root, params) {
  const NS = 'http://www.w3.org/2000/svg', S = 52, R = 3.5, SZ = 2 * R * S;
  const st = { b1: [2, 0.5], b2: [0.5, 1.5] };
  const presets = { '恆等': [[1, 0], [0, 1]], '旋轉 90°': [[0, 1], [-1, 0]], '剪切': [[1, 0], [1.5, 1]], '鏡射': [[1, 0], [0, -1]], '伸縮': [[2, 0], [0, 0.5]], '降秩（投影）': [[1, 1], [1, 1]] };
  const sv = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const X = x => SZ / 2 + x * S, Y = y => SZ / 2 - y * S;
  const svg = sv('svg', { viewBox: `0 0 ${SZ} ${SZ}`, width: SZ, height: SZ, class: 'g2d' });
  const css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
  const C = { get b1() { return col('--w-blue'); }, get b2() { return col('--w-green'); } };
  const info = el('div', { class: 'w-info' });
  const btns = Object.entries(presets).map(([k, p]) => el('button', { onclick: () => { [st.b1, st.b2] = p.map(q => q.slice()); draw(); } }, k));
  root.append(el('div', { class: 'w-title' }, params.title || '線性變換 A 把格線變成什麼'),
    el('div', { class: 'row' }, ...btns), el('div', { class: 'w-body' }, svg, info));
  const frac = x => { if (Math.abs(x - Math.round(x)) < 1e-9) return String(Math.round(x)); for (let q = 2; q <= 24; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-9) return `${p}/${q}`; } return x.toFixed(3); };
  const pf = x => x < 0 ? `(${frac(x)})` : frac(x);
  const A = p => [st.b1[0] * p[0] + st.b2[0] * p[1], st.b1[1] * p[0] + st.b2[1] * p[1]];
  const line = (p, q, a) => svg.append(sv('line', { x1: X(p[0]), y1: Y(p[1]), x2: X(q[0]), y2: Y(q[1]), ...a }));
  const poly = (pts, a) => svg.append(sv('path', { d: 'M' + pts.map(p => `${X(p[0])},${Y(p[1])}`).join(' L') + 'Z', ...a }));
  function arrow(q, color) {
    const [x2, y2] = [X(q[0]), Y(q[1])], L = Math.hypot(x2 - X(0), y2 - Y(0)); if (L < 1) return;
    const ux = (x2 - X(0)) / L, uy = (y2 - Y(0)) / L, h = 10;
    svg.append(sv('line', { x1: X(0), y1: Y(0), x2: x2 - ux * 8, y2: y2 - uy * 8, stroke: color, 'stroke-width': 3.5 }));
    svg.append(sv('path', { d: `M${x2},${y2} L${x2 - ux * h - uy * h * .5},${y2 - uy * h + ux * h * .5} L${x2 - ux * h + uy * h * .5},${y2 - uy * h - ux * h * .5}Z`, fill: color }));
  }
  // F 字形（在單位正方形裡），用來看方向
  const F = [[.25, .15], [.4, .15], [.4, .45], [.7, .45], [.7, .58], [.4, .58], [.4, .72], [.78, .72], [.78, .85], [.25, .85]];
  function draw() {
    svg.replaceChildren();
    svg.append(sv('rect', { width: SZ, height: SZ, fill: col('--panel') }));
    for (let i = -5; i <= 5; i++) { line([i, -R], [i, R], { stroke: col('--line') }); line([-R, i], [R, i], { stroke: col('--line') }); }
    line([-R, 0], [R, 0], { stroke: col('--muted') }); line([0, -R], [0, R], { stroke: col('--muted') });
    const [a, c] = st.b1, [b, d] = st.b2, det = a * d - b * c, pos = det > 1e-9, neg = det < -1e-9;
    const fill = pos ? col('--w-blue') : neg ? col('--w-red') : col('--muted');
    for (let i = -8; i <= 8; i++) {       // 標準格線的像
      line(A([i, -10]), A([i, 10]), { stroke: C.b1, 'stroke-opacity': .3, 'stroke-width': 1.1 });
      line(A([-10, i]), A([10, i]), { stroke: C.b2, 'stroke-opacity': .3, 'stroke-width': 1.1 });
    }
    poly([[0, 0], [1, 0], [1, 1], [0, 1]], { fill: 'none', stroke: col('--muted'), 'stroke-dasharray': '4 3' });
    poly([[0, 0], A([1, 0]), A([1, 1]), A([0, 1])], { fill, 'fill-opacity': .18, stroke: fill, 'stroke-width': 1.5 });
    poly(F, { fill: col('--muted'), 'fill-opacity': .25 });
    poly(F.map(A), { fill, 'fill-opacity': .55 });
    arrow(st.b1, C.b1); arrow(st.b2, C.b2);
    for (const k of ['b1', 'b2']) {
      const [x, y] = st[k];
      const h = sv('circle', { cx: X(x), cy: Y(y), r: 9, fill: C[k], 'fill-opacity': .25, stroke: C[k], 'stroke-width': 2, style: 'cursor:grab' });
      h.dataset.k = k; svg.append(h);
      const t = sv('text', { x: X(x) + 11, y: Y(y) - 9, fill: C[k], 'font-weight': 700, 'font-size': 14 }); t.textContent = k === 'b1' ? 'Ae₁' : 'Ae₂'; svg.append(t);
    }
    info.innerHTML = `<p>A = [ Ae₁ Ae₂ ] = <span style="font-family:monospace">[ ${frac(a)}  ${frac(b)} ; ${frac(c)}  ${frac(d)} ]</span></p>
<p>det A = ${pf(a)}·${pf(d)} − ${pf(b)}·${pf(c)} = <b style="color:${fill}">${frac(det)}</b></p>
<p>${pos ? '單位正方形（虛線）變成面積 ' + frac(det) + ' 的平行四邊形，方向不變（F 沒有被翻面）。'
      : neg ? '面積是 |det A| = ' + frac(-det) + '，負號表示方向反轉：F 被翻面了（像鏡子裡的字）。'
        : '<b style="color:var(--bad)">det A = 0</b>：整個平面被壓到一條線（或一個點）上，A 不可逆。'}</p>
<p class="muted">淡色線是標準格線 x = 整數、y = 整數經過 A 之後的樣子；格線仍然平行、等距，這是「線性」的幾何意義。</p>`;
  }
  let drag = null;
  function pt(e) {
    const r = svg.getBoundingClientRect(), k = SZ / r.width;
    let x = ((e.clientX - r.left) * k - SZ / 2) / S, y = (SZ / 2 - (e.clientY - r.top) * k) / S;
    x = Math.max(-R + .2, Math.min(R - .2, x)); y = Math.max(-R + .2, Math.min(R - .2, y));
    return [Math.round(x * 2) / 2, Math.round(y * 2) / 2];
  }
  svg.addEventListener('pointerdown', e => { const k = e.target.dataset && e.target.dataset.k; if (k) { drag = k; svg.setPointerCapture(e.pointerId); e.preventDefault(); } });
  svg.addEventListener('pointermove', e => { if (!drag) return; st[drag] = pt(e); draw(); });
  svg.addEventListener('pointerup', () => { drag = null; });
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  draw();
}

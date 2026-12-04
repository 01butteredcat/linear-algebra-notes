// 2×2 矩陣的 eigen／對角化／SVD 互動圖。params.mode：
//   eigen：轉動單位向量 v，看 Av 何時與 v 平行（eigenvector），單位圓的像是橢圓。
//   diag ：A = Q D Q⁻¹ 分三步動畫：Q⁻¹（換成 eigenvector 坐標）→ D（沿坐標軸伸縮）→ Q（換回來）。
//   svd  ：A = U Σ Vᵗ 分三步動畫：Vᵗ（旋轉／鏡射）→ Σ（沿坐標軸伸縮）→ U（旋轉／鏡射），單位圓變成橢圓。
Widgets.eigen2d = function (root, params) {
  const mode = params.mode || 'eigen';
  const NS = 'http://www.w3.org/2000/svg', SZ = 384;
  let S = 48, R = 4;      // 比例尺隨矩陣大小調整（fit）
  const sv = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
  const X = x => SZ / 2 + x * S, Y = y => SZ / 2 - y * S;
  const C = { get v() { return col('--w-orange'); }, get Av() { return col('--w-blue'); }, get e1() { return col('--w-green'); }, get e2() { return col('--w-purple'); }, get ell() { return col('--w-red'); } };
  const presets = {
    eigen: { '對稱 [2 1; 1 2]': [2, 1, 1, 2], '[3 1; 0 2]': [3, 1, 0, 2], '剪切 [1 1; 0 1]': [1, 1, 0, 1], '旋轉 90°': [0, -1, 1, 0], '負 eigenvalue [1 2; 2 1]': [1, 2, 2, 1] },
    diag: { '[3 1; 0 2]': [3, 1, 0, 2], '對稱 [2 1; 1 2]': [2, 1, 1, 2], '[1 2; 2 1]': [1, 2, 2, 1], '[0.5 1; 0 1.5]': [.5, 1, 0, 1.5] },
    svd: { '[3 0; 4 5]': [3, 0, 4, 5], '[1 1; 0 1]': [1, 1, 0, 1], '[2 1; 1 2]': [2, 1, 1, 2], '秩 1 [1 2; 1 2]': [1, 2, 1, 2] },
  }[mode];
  let A = Object.values(presets)[0].slice();
  const st = { th: 0.5, stage: 0, t: 1, anim: null };
  const fmt = x => { const r = Math.round(x * 1000) / 1000; return Object.is(r, -0) ? '0' : String(r); };
  const mul = (M, p) => [M[0] * p[0] + M[1] * p[1], M[2] * p[0] + M[3] * p[1]];
  const mm = (P, Q) => [P[0] * Q[0] + P[1] * Q[2], P[0] * Q[1] + P[1] * Q[3], P[2] * Q[0] + P[3] * Q[2], P[2] * Q[1] + P[3] * Q[3]];
  const det = M => M[0] * M[3] - M[1] * M[2];
  const inv = M => { const d = det(M); return [M[3] / d, -M[1] / d, -M[2] / d, M[0] / d]; };
  const nrm = p => Math.hypot(p[0], p[1]), unit = p => { const n = nrm(p); return [p[0] / n, p[1] / n]; };
  function eig(M) {        // 實 eigenvalue 與 eigenvector；複數時回傳 null
    const [a, b, c, d] = M, tr = a + d, dt = det(M), disc = tr * tr - 4 * dt;
    if (disc < -1e-12) return { complex: true, re: tr / 2, im: Math.sqrt(-disc) / 2 };
    const s = Math.sqrt(Math.max(0, disc)), ls = [(tr + s) / 2, (tr - s) / 2];
    const vec = l => Math.abs(b) > 1e-9 ? unit([b, l - a]) : Math.abs(c) > 1e-9 ? unit([l - d, c]) : (Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1]);
    let vs = ls.map(vec);
    if (Math.abs(ls[0] - ls[1]) < 1e-9 && Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9) vs = [[1, 0], [0, 1]];   // λI
    const indep = Math.abs(vs[0][0] * vs[1][1] - vs[0][1] * vs[1][0]) > 1e-6;
    return { complex: false, ls, vs, indep };
  }
  function svd(M) {        // A = U Σ Vᵗ
    const AtA = [M[0] * M[0] + M[2] * M[2], M[0] * M[1] + M[2] * M[3], M[0] * M[1] + M[2] * M[3], M[1] * M[1] + M[3] * M[3]];
    const E = eig(AtA);
    let v1 = E.vs[0], v2 = [-v1[1], v1[0]];
    const s1 = Math.sqrt(Math.max(0, E.ls[0])), s2 = Math.sqrt(Math.max(0, E.ls[1]));
    let u1 = s1 > 1e-9 ? unit(mul(M, v1)) : [1, 0];
    let u2 = s2 > 1e-9 ? unit(mul(M, v2)) : [-u1[1], u1[0]];
    return { U: [u1[0], u2[0], u1[1], u2[1]], s: [s1, s2], V: [v1[0], v2[0], v1[1], v2[1]] };
  }
  const svg = sv('svg', { viewBox: `0 0 ${SZ} ${SZ}`, width: SZ, height: SZ, class: 'g2d' });
  const info = el('div', { class: 'w-info' });
  const inputs = [0, 1, 2, 3].map(k => el('input', { type: 'number', step: '0.5', style: 'width:4.2em', oninput: e => { const v = parseFloat(e.target.value); if (!isNaN(v)) { A[k] = v; reset(); } } }));
  const syncInputs = () => inputs.forEach((inp, k) => { inp.value = A[k]; });
  const btns = Object.entries(presets).map(([k, p]) => el('button', { onclick: () => { A = p.slice(); syncInputs(); reset(); } }, k));
  const matBox = el('span', {}, 'A = [', inputs[0], inputs[1], '；', inputs[2], inputs[3], ']');
  const stepLbl = el('span', { class: 'muted' });
  const ctl = [];
  if (mode !== 'eigen') {
    ctl.push(el('button', { onclick: () => go(st.stage + 1) }, '下一步 ▸'), el('button', { onclick: () => { st.stage = 0; st.t = 1; draw(); } }, '從頭'),
      el('button', { onclick: playAll }, '連續播放'));
  }
  root.append(el('div', { class: 'w-title' }, params.title || ''), el('div', { class: 'row' }, ...btns), el('div', { class: 'row' }, matBox, ...ctl, stepLbl),
    el('div', { class: 'w-body' }, svg, info));
  syncInputs();

  // ---- 分解成三步（diag、svd）
  function steps() {
    if (mode === 'diag') {
      const E = eig(A);
      if (E.complex || !E.indep) return null;
      const Q = [E.vs[0][0], E.vs[1][0], E.vs[0][1], E.vs[1][1]], D = [E.ls[0], 0, 0, E.ls[1]];
      return { P: [inv(Q), D, Q], names: ['Q⁻¹：把 eigenvector q₁、q₂ 轉到坐標軸上', 'D：沿坐標軸分別乘上 λ₁、λ₂', 'Q：把坐標軸轉回 q₁、q₂ 的方向'], Q, D, E };
    }
    const { U, s, V } = svd(A), Vt = [V[0], V[2], V[1], V[3]];
    return { P: [Vt, [s[0], 0, 0, s[1]], U], names: ['Vᵗ：把右奇異向量 v₁、v₂ 轉到坐標軸上（orthogonal）', 'Σ：沿坐標軸分別乘上 σ₁、σ₂', 'U：轉到左奇異向量 u₁、u₂ 的方向（orthogonal）'], U, s, V };
  }
  function isRot(P) { return Math.abs(P[0] - P[3]) < 1e-9 && Math.abs(P[1] + P[2]) < 1e-9 && Math.abs(det(P) - 1) < 1e-6; }
  function partial(P, t) {      // 從 I 走到 P 的中間矩陣：旋轉用角度內插，其他線性內插
    if (isRot(P)) { const a = Math.atan2(P[2], P[0]) * t; return [Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a)]; }
    return [1 + t * (P[0] - 1), t * P[1], t * P[2], 1 + t * (P[3] - 1)];
  }
  function current(sp) {
    let M = [1, 0, 0, 1];
    for (let k = 0; k < st.stage; k++) M = mm(k === st.stage - 1 ? partial(sp.P[k], st.t) : sp.P[k], M);
    return M;
  }
  function go(k) {
    if (k > 3) return;
    st.stage = k; st.t = 0; cancelAnimationFrame(st.anim);
    const t0 = performance.now();
    const tick = now => { st.t = Math.min(1, (now - t0) / 900); draw(); if (st.t < 1) st.anim = requestAnimationFrame(tick); };
    st.anim = requestAnimationFrame(tick);
  }
  function playAll() { st.stage = 0; st.t = 1; draw(); [1, 2, 3].forEach((k, i) => setTimeout(() => go(k), 300 + i * 1300)); }
  function reset() { st.stage = 0; st.t = 1; draw(); }

  // ---- 畫圖
  function line(p, q, a) { svg.append(sv('line', { x1: X(p[0]), y1: Y(p[1]), x2: X(q[0]), y2: Y(q[1]), ...a })); }
  function arrow(q, color, w = 3, label, dash) {
    const [x2, y2] = [X(q[0]), Y(q[1])], L = Math.hypot(x2 - X(0), y2 - Y(0)); if (L < 1) return;
    const ux = (x2 - X(0)) / L, uy = (y2 - Y(0)) / L, h = 10;
    svg.append(sv('line', { x1: X(0), y1: Y(0), x2: x2 - ux * 8, y2: y2 - uy * 8, stroke: color, 'stroke-width': w, 'stroke-dasharray': dash || '' }));
    svg.append(sv('path', { d: `M${x2},${y2} L${x2 - ux * h - uy * h * .5},${y2 - uy * h + ux * h * .5} L${x2 - ux * h + uy * h * .5},${y2 - uy * h - ux * h * .5}Z`, fill: color }));
    if (label) { const t = sv('text', { x: x2 + 7 * ux + 4, y: y2 + 7 * uy - 4, fill: color, 'font-weight': 700, 'font-size': 14 }); t.textContent = label; svg.append(t); }
  }
  function curve(M, color, a = {}) {
    const pts = []; for (let k = 0; k <= 96; k++) { const th = 2 * Math.PI * k / 96; pts.push(mul(M, [Math.cos(th), Math.sin(th)])); }
    svg.append(sv('path', { d: 'M' + pts.map(p => `${X(p[0])},${Y(p[1])}`).join(' L'), fill: 'none', stroke: color, 'stroke-width': 2, ...a }));
  }
  function fit(ms) {       // 讓單位圓經過 ms 中每個矩陣後的像都放得下
    let e = 1.2;
    for (const M of ms) for (let k = 0; k < 48; k++) { const th = 2 * Math.PI * k / 48; e = Math.max(e, nrm(mul(M, [Math.cos(th), Math.sin(th)])) * 1.08); }
    S = Math.min(48, (SZ / 2 - 10) / e); R = SZ / 2 / S;
  }
  function bg() {
    svg.replaceChildren();
    svg.append(sv('rect', { width: SZ, height: SZ, fill: col('--panel') }));
    const g = Math.ceil(R); for (let i = -g; i <= g; i++) { line([i, -R], [i, R], { stroke: col('--line') }); line([-R, i], [R, i], { stroke: col('--line') }); }
    line([-R, 0], [R, 0], { stroke: col('--muted') }); line([0, -R], [0, R], { stroke: col('--muted') });
  }
  function grid(M) {
    const g = Math.ceil(3 * R);
    for (let i = -g; i <= g; i++) {
      line(mul(M, [i, -3 * g]), mul(M, [i, 3 * g]), { stroke: C.Av, 'stroke-opacity': .22 });
      line(mul(M, [-3 * g, i]), mul(M, [3 * g, i]), { stroke: C.e1, 'stroke-opacity': .22 });
    }
  }
  const mat = M => `[ ${fmt(M[0])}  ${fmt(M[1])} ; ${fmt(M[2])}  ${fmt(M[3])} ]`;

  function draw() { mode === 'eigen' ? drawEigen() : drawSteps(); }

  function drawEigen() {
    fit([A]); bg();
    const E = eig(A);
    if (!E.complex) E.vs.forEach((v, i) => line([-8 * v[0], -8 * v[1]], [8 * v[0], 8 * v[1]], { stroke: i ? C.e2 : C.e1, 'stroke-opacity': .35, 'stroke-width': 5 }));
    curve([1, 0, 0, 1], col('--muted'), { 'stroke-dasharray': '4 3', 'stroke-width': 1.5 });
    curve(A, C.ell, { 'stroke-opacity': .6 });
    const v = [Math.cos(st.th), Math.sin(st.th)], Av = mul(A, v);
    const cross = v[0] * Av[1] - v[1] * Av[0], par = nrm(Av) > 1e-9 && Math.abs(cross) / nrm(Av) < 0.035;
    arrow(Av, C.Av, 3, 'Av'); arrow(v, C.v, 3.5, 'v');
    const h = sv('circle', { cx: X(v[0]), cy: Y(v[1]), r: 10, fill: C.v, 'fill-opacity': par ? .7 : .25, stroke: C.v, 'stroke-width': 2, style: 'cursor:grab' });
    h.dataset.k = 'v'; svg.append(h);
    let s = `<p>A = <span style="font-family:monospace">${mat(A)}</span>，p<sub>A</sub>(t) = t² − ${fmt(A[0] + A[3])}t + ${fmt(det(A))}</p>`;
    s += `<p>v = (${fmt(v[0])}, ${fmt(v[1])})，<b style="color:${C.Av}">Av</b> = (${fmt(Av[0])}, ${fmt(Av[1])})</p>`;
    s += par ? `<p><b style="color:var(--ok)">Av 與 v 平行！</b> v 是 eigenvector，eigenvalue ≈ ${fmt((Av[0] * v[0] + Av[1] * v[1]))}${(Av[0] * v[0] + Av[1] * v[1]) < 0 ? '（負的：Av 指向反方向）' : ''}</p>`
      : '<p>Av 與 v 不平行。拖動 v 沿單位圓轉一圈，找出 Av 和 v 在同一條直線上的方向。</p>';
    if (E.complex) s += `<p>eigenvalue 是複數 ${fmt(E.re)} ± ${fmt(E.im)}i：沒有實的 eigenvector，Av 永遠不會和 v 平行。</p>`;
    else {
      s += `<p>eigenvalue：<b style="color:${C.e1}">λ₁ = ${fmt(E.ls[0])}</b>，<b style="color:${C.e2}">λ₂ = ${fmt(E.ls[1])}</b>（粗線是 eigenvector 的方向）</p>`;
      if (!E.indep) s += '<p>兩條 eigenvector 方向重合：只有一條直線，A 不能對角化。</p>';
    }
    s += '<p class="muted">紅色曲線是單位圓的像 {Av : ‖v‖ = 1}。</p>';
    info.innerHTML = s;
  }

  function drawSteps() {
    const sp = steps();
    if (sp) { let M = [1, 0, 0, 1]; const ms = []; for (const P of sp.P) { M = mm(P, M); ms.push(M); } fit(ms); } else fit([]);
    bg();
    if (!sp) {
      stepLbl.textContent = '';
      curve([1, 0, 0, 1], col('--muted'));
      const E = eig(A);
      info.innerHTML = `<p>A = <span style="font-family:monospace">${mat(A)}</span></p><p style="color:var(--bad)">${E.complex ? 'eigenvalue 是複數，A 在 ℝ 上不能對角化。' : 'eigenvector 不夠兩個獨立的，A 不能對角化。'}</p><p class="muted">換一個預設矩陣試試。</p>`;
      return;
    }
    const M = current(sp);
    stepLbl.textContent = st.stage ? `第 ${st.stage} 步：${sp.names[st.stage - 1]}` : '原本的單位圓與兩個向量';
    grid(M);
    curve([1, 0, 0, 1], col('--muted'), { 'stroke-dasharray': '4 3', 'stroke-width': 1.2 });
    curve(M, C.ell);
    const [a, b] = mode === 'diag' ? [[sp.Q[0], sp.Q[2]], [sp.Q[1], sp.Q[3]]] : [[sp.V[0], sp.V[2]], [sp.V[1], sp.V[3]]];
    const lab = mode === 'diag' ? [['q₁', 'e₁', 'λ₁e₁', 'λ₁q₁'], ['q₂', 'e₂', 'λ₂e₂', 'λ₂q₂']] : [['v₁', 'e₁', 'σ₁e₁', 'σ₁u₁'], ['v₂', 'e₂', 'σ₂e₂', 'σ₂u₂']];
    const k = st.t < 1 ? Math.max(0, st.stage - 1) : st.stage;    // 動畫進行中沿用上一步的標籤
    arrow(mul(M, a), C.e1, 3.5, lab[0][k]);
    arrow(mul(M, b), C.e2, 3.5, lab[1][k]);
    let s = `<p>A = <span style="font-family:monospace">${mat(A)}</span></p>`;
    if (mode === 'diag') {
      s += `<p>Q = [q₁ q₂] = <span style="font-family:monospace">${mat(sp.Q)}</span>，D = diag(${fmt(sp.D[0])}, ${fmt(sp.D[3])})</p>
<p>A = Q D Q⁻¹：先 Q⁻¹ 再 D 再 Q（矩陣乘法從右邊開始作用）。</p>
<p class="muted">q₁、q₂ 在第 1 步被送到 e₁、e₂，第 2 步只被拉長 λ 倍，第 3 步回到原本的方向：整個過程 q₁ 一直只是被伸縮，所以 Aq₁ = λ₁q₁。</p>`;
    } else {
      s += `<p>σ₁ = ${fmt(sp.s[0])}，σ₂ = ${fmt(sp.s[1])}；V = <span style="font-family:monospace">${mat(sp.V)}</span>，U = <span style="font-family:monospace">${mat(sp.U)}</span></p>
<p>A = U Σ Vᵗ：單位圓先被 Vᵗ 轉動（形狀不變），再被 Σ 拉成正放的橢圓，最後被 U 轉到位。</p>
<p class="muted">v₁、v₂ 互相垂直，Av₁ = σ₁u₁、Av₂ = σ₂u₂ 也互相垂直：它們是橢圓的長軸與短軸。σ₂ = 0 時橢圓壓扁成線段（rank 1）。</p>`;
    }
    info.innerHTML = s;
  }

  let drag = false;
  svg.addEventListener('pointerdown', e => { if (mode === 'eigen' && e.target.dataset && e.target.dataset.k) { drag = true; svg.setPointerCapture(e.pointerId); e.preventDefault(); } });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = svg.getBoundingClientRect(), k = SZ / r.width;
    st.th = Math.atan2(SZ / 2 - (e.clientY - r.top) * k, (e.clientX - r.left) * k - SZ / 2); draw();
  });
  svg.addEventListener('pointerup', () => { drag = false; });
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  draw();
};

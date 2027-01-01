// Frame-exact motion for the animated stickers (3 s, 30 fps). setT(t) is called once per frame.
(() => {
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const spring = (t) => (t <= 0 ? 0 : 1 - Math.exp(-6.5 * t) * Math.cos(11 * t));
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeIn = (t) => Math.pow(clamp(t), 3);
  const bounce = (t) => { t = clamp(t); const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  let mode, col, parts = [], rings = [], orbit = null, dots = [];
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const CONF = ["#FFC226", "#22C55E", "#2F86FF", "#F84C9E", "#9B4DFF", "#FFFFFF", "#22C7F0", "#FF8A1F"];

  window.initAnim = (m, c) => {
    mode = m; col = c;
    const back = $("fx-back"), front = $("fx-front");
    const ringCount = { bell: 2, pulse: 2 }[m] ?? (["spin", "gear", "rock"].includes(m) ? 0 : 1);
    for (let i = 0; i < ringCount; i++) rings.push(el("circle", { cx: 256, cy: 232, r: 150, fill: "none", stroke: m === "fail" ? col[1] : col[0], "stroke-width": 14, opacity: 0 }, back));
    const n = { success: 22, pulse: 20, wave: 16, drop: 14, rise: 12, fail: 10, bell: 8, rock: 6 }[m] ?? 0;
    for (let i = 0; i < n; i++) {
      const star = i % 3 === 0;
      const fill = m === "fail" ? col[i % 2 ? 1 : 2] : (m === "drop" || m === "rise") ? ["#FFE98F", "#FFC226", "#FFFFFF"][i % 3] : CONF[i % CONF.length];
      const node = star
        ? el("path", { d: "M0-16c3 11 5 13 16 16c-11 3-13 5-16 16c-3-11-5-13-16-16c11-3 13-5 16-16z", fill }, front)
        : (m === "drop" || m === "rise") ? el("circle", { r: 9, fill, stroke: "#B86E00", "stroke-width": 3 }, front)
        : el("rect", { x: -9, y: -5, width: 18, height: 10, rx: 3, fill }, front);
      parts.push({ node, a: (i / n) * Math.PI * 2 + rnd(i, 1) * 0.5, v: 210 + rnd(i, 2) * 190, spin: (rnd(i, 3) - 0.5) * 900, d: rnd(i, 4) * 0.18, s: 0.8 + rnd(i, 5) * 0.8 });
    }
    if (m === "spin") orbit = el("circle", { cx: 256, cy: 232, r: 206, fill: "none", stroke: col[0], "stroke-width": 16, "stroke-linecap": "round", "stroke-dasharray": "330 966", opacity: 0.95 }, back);
    if (m === "gear") for (let i = 0; i < 3; i++) dots.push(el("circle", { cx: 196 + i * 60, cy: 486, r: 13, fill: col[0] }, front));
  };

  window.setT = (t) => {
    const body = $("i-body"), glyph = $("i-glyph"), ground = $("i-ground"), spark = $("i-spark"), sweep = $("i-sweep");
    const loopOnly = ["spin", "gear", "rock"].includes(mode);
    let s = loopOnly ? 1 : spring(t * 1.15);
    if (!loopOnly && t > 2.72) s *= 1 - easeIn((t - 2.72) / 0.28);
    let y = Math.sin((t / 3) * Math.PI * 2) * 7, x = 0, rot = 0, gs = loopOnly ? 1 : spring((t - 0.16) * 1.2), grot = 0, gy = 0;
    let t0 = 0.28; // moment of impact for rings / particles
    if (mode === "fail") { const k = clamp(t - 0.35); x = Math.sin((t - 0.35) * 42) * 24 * Math.exp(-3.2 * (t - 0.35)) * (t > 0.35 ? 1 : 0); rot = x * 0.25; void k; }
    if (mode === "drop") { const b = bounce(t / 0.85); y += -470 * (1 - b); s = t > 2.72 ? s : 1; t0 = 0.31; gy = Math.sin(t * Math.PI * 2 * 1.333) * 10; }
    if (mode === "rise") { const r = easeOut(t / 0.7); y += 330 * (1 - r) - 26 * Math.sin(clamp((t - 0.7) / 0.5) * Math.PI); s = (0.55 + 0.45 * r) * (t > 2.72 ? 1 - easeIn((t - 2.72) / 0.28) : 1); t0 = 0.55; gy = -Math.abs(Math.sin(t * Math.PI * 2)) * 12; }
    if (mode === "spin") { grot = (t / 3) * 720; orbit.setAttribute("transform", `rotate(${(t / 3) * 720 - 90} 256 232)`); }
    if (mode === "gear") { grot = (t / 3) * 270; dots.forEach((d, i) => { const p = (Math.sin(((t / 3) * 3 - i / 3) * Math.PI * 2) + 1) / 2; d.setAttribute("r", 9 + 7 * p); d.setAttribute("opacity", 0.45 + 0.55 * p); }); }
    if (mode === "bell") { rot = Math.sin(t * Math.PI * 2 * 2.333) * 17 * (0.25 + 0.75 * Math.exp(-1.1 * t)); grot = -rot * 0.8; }
    if (mode === "rock") { grot = Math.sin((t / 3) * Math.PI * 2 * 3) * 24; rot = Math.sin((t / 3) * Math.PI * 2 * 3 + 0.6) * 2.5; }
    if (mode === "pulse") { s *= 1 + 0.07 * Math.sin((t / 3) * Math.PI * 2 * 4); rot = Math.sin((t / 3) * Math.PI * 2 * 2) * 5; }
    if (mode === "wave") { grot = Math.sin((t / 3) * Math.PI * 2 * 4) * 20 * clamp((t - 0.3) * 3); }
    body.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${s})`;
    glyph.style.transform = `translate(0px, ${gy}px) rotate(${grot}deg) scale(${gs})`;
    const lift = clamp(1 + y / 520, 0.25, 1.1);
    ground.setAttribute("rx", 150 * s * lift); ground.setAttribute("opacity", 0.3 * clamp(s) * lift);
    const tw = 0.75 + 0.25 * Math.sin(t * Math.PI * 2 * 2);
    spark.style.transform = `translate(${x}px, ${y}px) scale(${clamp(s) * tw})`; spark.style.opacity = clamp(s);
    const sw = clamp((t - 1.35) / 0.65);
    sweep.setAttribute("x", -260 + 980 * sw); sweep.setAttribute("opacity", sw > 0 && sw < 1 ? 0.34 : 0);
    rings.forEach((r, i) => {
      const start = t0 + i * (mode === "bell" ? 0.75 : 1.2);
      const p = clamp((t - start) / 0.7);
      r.setAttribute("r", 160 + 88 * easeOut(p)); r.setAttribute("opacity", p > 0 && p < 1 ? 0.8 * (1 - p) : 0); r.setAttribute("stroke-width", 16 * (1 - p) + 2);
    });
    parts.forEach((q, i) => {
      const cycle = mode === "pulse" || mode === "wave" ? 1.5 : 10;
      let p = (t - t0 - q.d); if (p > 0) p = p % cycle;
      if (p <= 0) { q.node.setAttribute("opacity", 0); return; }
      let px, py;
      if (mode === "fail") { px = 256 + Math.cos(q.a) * 150 + Math.cos(q.a) * 40 * p; py = 232 + Math.sin(q.a) * 80 + 420 * p * p; }
      else { const drag = 1 - 0.32 * Math.min(p, 1.5); px = 256 + Math.cos(q.a) * (130 + q.v * p * drag); py = 232 + Math.sin(q.a) * (130 + q.v * p * drag) + 250 * p * p - (mode === "rise" ? 120 * p : 0); }
      const life = mode === "pulse" || mode === "wave" ? 1.4 : 1.7;
      const o = clamp(1 - (p - life * 0.55) / (life * 0.45)) * (t > 2.72 ? 1 - easeIn((t - 2.72) / 0.28) : 1);
      q.node.setAttribute("transform", `translate(${px} ${py}) rotate(${q.spin * p}) scale(${q.s * easeOut(p * 6)})`);
      q.node.setAttribute("opacity", o);
    });
  };
})();

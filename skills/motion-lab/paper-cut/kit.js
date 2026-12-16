// kit.js — papel recortado: texturas, orillas de tijera, sombra corta y letras cortadas. Todo determinista.
(() => {
  const S = window.PaperScore, L = window.PAPER_LETTERS;
const W = 1080, H = 1920;
const C = S.palette(window.PAPER_SCENE || {});
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const out = S.out;
const inn = (x) => Math.pow(clamp(x), 3);
const back = (x, k = 1.6) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2));
const lerp = (a, b, u) => a + (b - a) * u;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const jit = (n) => hash(n) * 2 - 1;
const clock = { t: 0, b: 0 }; // b = «cuadro» del hormigueo de stop-motion
const setTime = (t) => { clock.t = t; clock.b = Math.floor(t * 7.5); };

// ---- texturas: un relieve repetible por tipo, iluminado de lado, sobre cada color ----
const N = 512, KIND = { indigo: "laid", yellow: "laid", lime: "fiber", teal: "fiber", pink: "felt", orange: "felt", lila: "felt", cream: "fleck", ink: "felt", white: "felt", green: "felt", red: "felt", brown: "fiber" };
const relief = {};
function height(kind) {
  if (relief[kind]) return relief[kind];
  let h = new Float32Array(N * N); let s = kind.length * 977 + 13; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const blur = (a, k) => { const o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let i = -k; i <= k; i++) v += a[y * N + ((x + i + N) % N)]; o[y * N + x] = v / (2 * k + 1); } const q = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let i = -k; i <= k; i++) v += o[((y + i + N) % N) * N + x]; q[y * N + x] = v / (2 * k + 1); } return q; };
  const n = Float32Array.from({ length: N * N }, () => r() - 0.5), f = blur(n, 1), m = blur(blur(n, 5), 5);
  for (let i = 0; i < N * N; i++) h[i] = f[i] * 1.5 + m[i] * 9;
  if (kind === "laid") for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = h[y * N + x] * 0.7 + 0.42 * Math.sin((2 * Math.PI * (y + 3 * Math.sin((2 * Math.PI * x) / N * 2))) / (N / 48));
  if (kind === "fiber") for (let k = 0; k < 1500; k++) { let x = r() * N, y = r() * N, a = r() * 6.28; const l = 14 + r() * 34, v = r() < 0.5 ? 0.5 : -0.4; for (let i = 0; i < l; i++) { h[((y | 0) + N) % N * N + (((x | 0) + N) % N)] += v; x += Math.cos(a); y += Math.sin(a); a += (r() - 0.5) * 0.25; } }
  return (relief[kind] = h);
}
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const texs = {};
function tex(name) {
  if (texs[name]) return texs[name];
  const [kind, sh] = [(KIND[name.split("-")[0]] || "felt"), name.endsWith("-d") ? 0.78 : name.endsWith("-l") ? 1.1 : 1], h = height(kind), c = rgb(C[name.split("-")[0]]).map((v) => v * sh), cv = document.createElement("canvas"); cv.width = cv.height = N;
  const g = cv.getContext("2d"), im = g.createImageData(N, N), amp = kind === "laid" ? 17 : kind === "fleck" ? 8 : 15;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, d = (h[((y + 1) % N) * N + ((x + 1) % N)] - h[((y - 1 + N) % N) * N + ((x - 1 + N) % N)]) * amp + h[i] * amp * 0.35; for (let k = 0; k < 3; k++) im.data[i * 4 + k] = clamp(c[k] + d, 0, 255); im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return (texs[name] = cv);
}
const warm = () => { for (const k of Object.keys(C)) { tex(k); tex(k + "-d"); } };
const pats = new WeakMap();
function ink(g, name, seed = 0) { // relleno de papel; el grano brinca como en stop-motion
  let m = pats.get(g); if (!m) pats.set(g, (m = {}));
  const p = (m[name] ??= g.createPattern(tex(name), "repeat")), k = Math.floor(clock.b / 2) + seed * 31;
  p.setTransform(new DOMMatrix([1.25, 0, 0, 1.25, hash(k) * N, hash(k + 5) * N])); return p;
}
// ---- recortes ----
const cache = new Map();
function cut(pts, seed = 1, j = 1.6, step = 70) { // polígono con orilla de tijera
  const p = new Path2D(); let first = true, n = seed * 100;
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(d / step));
    for (let k = 0; k < m; k++) { const u = k / m, x = lerp(a[0], b[0], u) + jit(n++) * j, y = lerp(a[1], b[1], u) + jit(n++) * j; first ? p.moveTo(x, y) : p.lineTo(x, y); first = false; } });
  p.closePath(); return p;
}
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const rect = (w, h, seed = 1, j = 2.2) => memo(`r${w}|${h}|${seed}|${j}`, () => cut([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], seed, j));
const disc = (r, seed = 1, n = 18) => memo(`d${r}|${seed}|${n}`, () => cut(Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 6.2832), r * Math.sin((i / n) * 6.2832)]), seed, r * 0.02, 999));
const round = (w, h, r, seed = 1) => memo(`o${w}|${h}|${r}|${seed}`, () => { const q = []; [[w / 2 - r, -h / 2 + r, -90], [w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180]].forEach(([x, y, a]) => { for (let i = 0; i <= 5; i++) { const b = ((a + i * 18) * Math.PI) / 180; q.push([x + r * Math.cos(b), y + r * Math.sin(b)]); } }); return cut(q, seed, 1.2, 120); });
function piece(g, path, color, { sh = 1, seed = 0, edge = 1, rule = "nonzero" } = {}) {
  g.save();
  if (sh) { g.shadowColor = "rgba(26,18,10,.40)"; g.shadowBlur = 13 * sh; g.shadowOffsetX = 3.5 * sh; g.shadowOffsetY = 7 * sh; }
  g.fillStyle = ink(g, color, seed); g.fill(path, rule); g.shadowColor = "transparent";
  if (edge) { g.clip(path, rule); g.lineWidth = 3; g.translate(1.2, 1.6); g.strokeStyle = `rgba(255,255,255,${0.34 * edge})`; g.stroke(path); g.translate(-2.6, -3.4); g.strokeStyle = "rgba(20,12,6,.16)"; g.stroke(path); }
  g.restore();
}
const at = (g, x, y, r, s, f) => { if (s === 0 || (Array.isArray(s) && !(s[0] && s[1]))) return; g.save(); g.translate(x, y); g.rotate(r); Array.isArray(s) ? g.scale(...s) : g.scale(s, s); f(g); g.restore(); };
let vg; const vig = () => { if (vg) return vg; vg = document.createElement("canvas"); vg.width = W / 4; vg.height = H / 4; const g = vg.getContext("2d"); g.scale(0.25, 0.25); const v = g.createRadialGradient(W / 2, 880, 420, W / 2, 900, 1250); v.addColorStop(0, "rgba(40,26,10,0)"); v.addColorStop(1, "rgba(40,26,10,.2)"); g.fillStyle = v; g.fillRect(0, 0, W, H); return vg; };
function ground(g, color, seed = 0) { // mesa de papel: grano, viñeta y, si es claro, motitas
  g.fillStyle = ink(g, color, seed); g.fillRect(0, 0, W, H);
  if (color === "cream") for (let i = 0; i < 150; i++) { const k = i + 1000 * Math.floor(clock.b / 2); at(g, hash(k) * W, hash(k + .5) * H, hash(k + .3) * 6, 1, () => { g.fillStyle = [C.ink, C.indigo, C.orange, C.ink, C.pink][i % 5]; g.globalAlpha = 0.55; g.fillRect(-3, -1.6, 3 + hash(i) * 5, 2.4 + hash(i + 9) * 2); }); }
  g.globalAlpha = 0.85 + 0.15 * hash(clock.b); g.drawImage(vig(), 0, 0, W, H); g.globalAlpha = 1;
}
// ---- letras ----
const glyph = (lv, c) => memo(`g${lv}${c}`, () => { const q = new Path2D(); (L[lv][c] ?? L[lv]["."]).p.forEach((r) => { r.forEach(([x, y], i) => (i ? q.lineTo(x * 400, y * 400) : q.moveTo(x * 400, y * 400))); q.closePath(); }); return q; });
// Línea de letras de papel. w = ancho al que se ajusta; o size = alto de mayúscula. (x, y) = centro, línea base. show(i) → {s, dx, dy, r} o null
function word(g, str, { x = W / 2, y, w, size, lv = 1, color = "ink", seed = 1, gap = 0.105, show, sh = 0.75, wob = 1, colors }) {
  const ch = [...str], ws = ch.map((c) => (c === " " ? 0.28 : L[lv][c].w)), kn = ch.map((c, i) => (i + 1 < ch.length ? S.kern(c, ch[i + 1]) : 0)), tot = ws.reduce((a, b) => a + b, 0) + gap * (ch.length - 1) + kn.reduce((a, b) => a + b, 0), k = size ?? w / tot; let cx = x - (tot * k) / 2;
  ch.forEach((c, i) => { const cw = ws[i] * k, e = show ? show(i, ch.length) : { s: 1 }; if (c !== " " && e && e.s > 0.001) { const q = seed * 57 + i * 7, bb = Math.floor(clock.b / 2) + i * 13 + seed;
      g.save(); g.translate(cx + cw / 2 + (e.dx || 0) + jit(bb) * 1.6 * wob, y - (k * lv) / 2 + (e.dy || 0) + jit(q) * k * 0.028 * wob + jit(bb + 3) * 1.6 * wob); g.rotate((jit(q + 1) * 0.04 + jit(bb + 7) * 0.008) * wob + (e.r || 0)); g.scale((k / 400) * e.s, (k / 400) * e.s); g.translate(-ws[i] * 200, lv * 200);
      piece(g, glyph(String(lv), c), colors ? colors[i % colors.length] : color, { sh, seed: q, edge: 0.7, rule: "evenodd" }); g.restore(); }
    cx += cw + (gap + kn[i]) * k; });
  return k * lv;
}
// entrada y salida por letra
const pop = (t, t0, st = 0.035, d = 0.3) => (i) => { const u = (t - t0 - i * st) / d; return u <= 0 ? null : { s: back(u, 2.2), dy: (1 - out(u)) * 90, r: (1 - out(u)) * 0.5 * (i % 2 ? 1 : -1) }; };
function print(g, s, x, y, px, { color = C.ink, align = "center", w = 700, a = 0.94 } = {}) { g.save(); g.globalAlpha *= a; g.font = `${w} ${px}px Outfit`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = color; g.fillText(s, x, y); g.restore(); }
// hoja que se desdobla: abre por la mitad con un pliegue en el eje (0 = doblada, 1 = plana)
function unfold(g, w, h, u, color, seed = 1) {
  const c = Math.cos(Math.PI * (1 - clamp(u)));
  piece(g, memo(`h${w}${h}${seed}`, () => cut([[-w / 2, 0], [w / 2, 0], [w / 2, h / 2], [-w / 2, h / 2]], seed, 1.5)), color, { seed });
  const k = 0.16 * Math.sin(Math.PI * clamp(u)); piece(g, cut([[-w / 2, 1], [w / 2, 1], [w / 2 * (1 + k), -h / 2 * c], [-w / 2 * (1 + k), -h / 2 * c]], seed, 1.5), u > 0.98 ? color : color + "-d", { seed, sh: 1 + k * 5 });
}
function plane(g, color) { // avioncito de papel, punta a la derecha
  piece(g, memo("pl1", () => cut([[-90, -62], [120, 0], [-70, 4]], 3, 1)), color, {}); piece(g, memo("pl2", () => cut([[-70, 4], [120, 0], [-52, 60]], 5, 1)), color + "-d", { sh: 0.7 }); piece(g, memo("pl3", () => cut([[-100, 44], [120, 0], [-60, 8]], 7, 1)), color, { sh: 0.5 });
}

  window.Paper = { W, H, C, clamp, ease, out, inn, back, lerp, hash, jit, clock, setTime, warm, ink, cut, rect, disc, round, piece, at, ground, word, pop, print, unfold, plane, memo };
})();

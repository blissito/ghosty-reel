// ───────── Ghosty caza bugs · pixel art con resortes, 100 % en código ─────────
// El escenario es una aplicación: los bugs descomponen datos y cada golpe de Ghosty repara uno.
// Todo es función de t; los resortes se simulan una vez al cargar.
(() => {
  const T = 14, W = 216, H = 384, G = window.GHOSTY;
  const ctx = document.getElementById("px").getContext("2d"), img = ctx.createImageData(W, H), buf = img.data;
  const memo = {}, col = (h) => memo[h] || (memo[h] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const INK = "#211b38";

  // ───────── guion ─────────
  const BITE = { a: .35, b: .75, c: 1.15 };           // el bug descompone el dato
  const FIX = { a: 3.1, b: 4.32, c: 7.16 };            // el golpe lo repara
  const HIT = { a: 2.95, b: 4.2, c: 7.02 };
  const A = { x: 20, y: 150, w: 70, h: 28 }, B = { x: 126, y: 196, w: 70, h: 28 }, C = { x: 20, y: 250, w: 176, h: 28 };
  // pies de Ghosty: [t0, t1, x0, y0, x1, y1, altura del arco]
  const MOVES = [
    [1.7, 2.3, -24, 128, 38, 150, 16], [2.84, 2.95, 38, 150, 45, 150, 0], [3.4, 4.2, 45, 150, 160, 166, 42], [4.2, 4.95, 160, 166, 146, 196, 34],
    [5.72, 6.4, 146, 196, 108, 152, 14], [6.82, 7.02, 108, 152, 108, 192, 0], [7.1, 7.95, 108, 192, 108, 250, 44],
    [8.9, 9.3, 108, 250, 108, 250, 22], [9.4, 9.75, 108, 250, 108, 250, 14], [11.3, 11.7, 108, 250, 108, 250, 22], [12.6, 13, 108, 250, 108, 250, 18],
  ];
  const feet = (t) => {
    let p = [MOVES[0][2], MOVES[0][3]];
    for (const [a, b, x0, y0, x1, y1, h] of MOVES) {
      if (t < a) break;
      let u = clamp((t - a) / (b - a));
      if (a === 6.82) u = u * u * u; if (a === 5.72) { const e = 1 - (1 - u) ** 2; p = [lerp(x0, x1, u * u * (3 - 2 * u)), lerp(y0, y1, e) - 4 * h * u * (1 - u) * .4]; continue; }
      p = [lerp(x0, x1, u), lerp(y0, y1, u) - 4 * h * u * (1 - u)];
    }
    return p;
  };
  const dirAt = (t) => ((t > 5 && t < 6.5) ? -1 : 1);

  // ───────── resortes ─────────
  const SR = 240, LEN = Math.ceil(T * SR) + 2;
  // goal(t) = a dónde quiere ir; kicks = [t, empujón]
  const spring = (k, c, goal = () => 0, kicks = [], x0 = goal(0)) => {
    const out = new Float32Array(LEN), q = [...kicks].sort((a, b) => a[0] - b[0]); let x = x0, v = 0, i = 0;
    for (let n = 0; n < LEN; n++) { out[n] = x; for (let s = 0; s < 4; s++) { const t = (n + s / 4) / SR; while (i < q.length && t >= q[i][0]) v += q[i++][1]; v += (k * (goal(t) - x) - c * v) / SR / 4; x += v / SR / 4; } }
    return (t) => { const f = clamp(t * SR, 0, LEN - 1.001), j = Math.floor(f); return lerp(out[j], out[j + 1], f - j); };
  };
  const cardA = spring(300, 7, undefined, [[BITE.a, 45], [2.3, 85], [HIT.a, 30], [3.4, 60], [FIX.a, -55]]);
  const cardB = spring(300, 7, undefined, [[BITE.b, 45], [HIT.b, 120], [4.95, 60], [5.72, 50]]);
  const cardC = spring(260, 7, undefined, [[BITE.c, 60], [HIT.c, 230], [7.95, 45], [9.3, 25], [9.75, 18], [11.7, 25], [13, 20]]);
  const shakeY = spring(420, 9, undefined, [[HIT.a, 20], [HIT.b, 38], [5.2, 22], [HIT.c, 130]]);
  const shakeX = spring(520, 9, undefined, [[HIT.a, 32], [5.2, 30], [5.32, -40], [HIT.c, -60]]);
  const popA = spring(420, 13, undefined, [[BITE.a, 7], [FIX.a, 15]]), popB = spring(420, 13, undefined, [[BITE.b, 7], [FIX.b, 15]]), popC = spring(420, 11, undefined, [[BITE.c, 9], [FIX.c, 17]]);
  const body = spring(560, 15, undefined, [[2.3, -5], [2.84, 3], [3.28, -3], [3.4, 7], [HIT.b, 7], [4.95, -5], [5.55, -4], [5.72, 8], [6.82, 6], [HIT.c, -7], [7.95, -5], [8.8, -3], [8.9, 6], [9.3, -4], [9.4, 5], [9.75, -4], [11.2, -3], [11.3, 6], [11.7, -4], [12.5, -3], [12.6, 5], [13, -4]]);
  const bossS = spring(330, 6, undefined, [[BITE.c, 4], [5.15, -4], [5.28, 8], [6.45, -3]]);
  // herramienta: flota detrás, llega tarde y se pasa
  const toolGoal = (t) => {
    const [x, y] = feet(t), d = dirAt(t);
    if (t >= 2.62 && t < 2.95) return [x - 17, y - 33];
    if (t >= 3.85 && t < HIT.b + .03) return [x, y + 9];
    if (t >= 6.1 && t < 6.74) return [x, y - 42];
    if (t >= 6.74 && t < 7.12) return [x, y + 15];
    if (t >= 7.12 && t < 7.85) return [x, y - 44];
    return [x - d * 21, y - 17 + Math.sin(t * 3.2) * 2];
  };
  const tx = spring(260, 15, (t) => toolGoal(t)[0]), ty = spring(260, 15, (t) => toolGoal(t)[1]);
  // 0 = boca a la izquierda · -π/2 = boca abajo · π/2 = boca arriba
  const toolAng = (t) => (t < 2.62 ? 1.0 : t < 3.02 ? .35 : t < 3.5 ? 1.0 : t < 4.28 ? -Math.PI / 2 : t < 5 ? -TAU + 1 : t < 6 ? -TAU + 2.1 : t < 6.62 ? -TAU * 2 + 1.57 : t < 7.12 ? -TAU * 2 - Math.PI / 2 : t < 7.85 ? -TAU * 3 + 1.57 : -TAU * 3 + 1);
  const ta = spring(420, 25, toolAng);
  const tz = spring(300, 13, (t) => (t >= 6.15 && t < 7.2 ? 1.75 : 1));
  const tilt = spring(260, 12, (t) => { const a = feet(t - .02), b = feet(t + .02); return clamp((b[0] - a[0]) / .04 / 900, -.16, .16); });
  const heads = [["h1", 0, 2.05], ["h2", 2.05, 7.2], ["h3", 7.34, 10.1], ["h4", 10.1, 99]].map(([id, a, b]) => [document.getElementById(id), a, b, spring(420, 17, (t) => (t >= a ? 1 : 0), [], a === 0 ? 1 : 0)]);

  // ───────── pincel ─────────
  let OX = 0, OY = 0, R = -1;                                   // desplazamiento del monitor y radio de la ola de luz
  const lit = (x, y) => R > 0 && Math.hypot(x - 108, (y - 238) * .92) < R;
  function px(x, y, c, a = 1) {
    x = Math.round(x + OX); y = Math.round(y + OY); if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    const i = (y * W + x) * 4, q = col(c); for (let k = 0; k < 3; k++) buf[i + k] = a >= 1 ? q[k] : buf[i + k] + (q[k] - buf[i + k]) * a;
  }
  // rectángulo con color de noche y de día
  function box(x, y, w, h, n, d = n, round = 0) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (round && Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) < round) continue;
      px(x + i, y + j, n === d || !lit(x + i, y + j) ? n : d);
    }
  }
  const disc = (x, y, r, c, a) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r + .3) px(x + i, y + j, c, a); };
  const mask = new Int32Array(W * H); let stamp = 0;
  function sprite(S, M, x, y, o = {}) {
    const { ox = S[0].length / 2, oy = S.length / 2, rot = 0, sx = 1, sy = 1, flip = 1, shear = 0, flat = null, alpha = 1, outline = true } = o;
    const w = S[0].length, h = S.length, Q = Math.ceil(Math.hypot(w, h) * Math.max(sx, sy)) + 3, ca = Math.cos(rot), sa = Math.sin(rot), pts = []; stamp++;
    const bx = Math.round(x), by = Math.round(y);
    for (let j = -Q; j <= Q; j++) for (let i = -Q; i <= Q; i++) {
      const X = bx + i, Y = by + j, dx = i + .0001, dy = j + .0001; let u = ca * dx + sa * dy, v = (-sa * dx + ca * dy) / sy; u = ((u + shear * v) / sx) * flip;
      const a = Math.floor(u + ox), b = Math.floor(v + oy); if (a < 0 || b < 0 || a >= w || b >= h || S[b][a] === ".") continue;
      pts.push(X, Y, S[b][a]); if (X >= 0 && Y >= 0 && X < W && Y < H) mask[Y * W + X] = stamp;
    }
    if (outline) for (let k = 0; k < pts.length; k += 3) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = pts[k] + a, Y = pts[k + 1] + b; if (X >= 0 && Y >= 0 && X < W && Y < H && mask[Y * W + X] !== stamp) px(X, Y, INK, alpha); }
    for (let k = 0; k < pts.length; k += 3) px(pts[k], pts[k + 1], flat || M[pts[k + 2]], alpha);
  }

  // ───────── letras 5×7 ─────────
  const F = { A: "0e11111f111111", C: "0e11101010110e", D: "1e11111111111e", E: "1f10101e10101f", G: "0e11101713110f", H: "1111111f111111", I: "0e04040404040e", M: "111b1515111111", N: "11191513111111", O: "0e11111111110e", P: "1e11111e101010", R: "1e11111e141211", S: "0f10100e01011e", T: "1f040404040404", V: "11111111110a04", Y: "11110a04040404",
    0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1f02040201110e", 4: "02060a121f0202", 5: "1f101e0101110e", 8: "0e11110e11110e", 9: "0e11110f01020c", $: "040f140e051e04", ",": "00000000040408", ":": "00040400040400", "-": "0000001f000000", " ": "00000000000000" };
  function text(s, x, y, c, k = 1) { // k=2 = doble alto y ancho
    for (const ch of s) { const g = F[ch]; for (let r = 0; r < 7; r++) { const v = parseInt(g.slice(r * 2, r * 2 + 2), 16); for (let b = 0; b < 5; b++) if (v & (16 >> b)) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) px(x + b * k + i, y + r * k + j, c); } x += 6 * k; }
  }
  const wide = (s, k = 1) => s.length * 6 * k - k;

  // ───────── personajes ─────────
  const GM = { b: "#9a99ea", d: "#8886d9", k: "#14171d", g: "#d4d4d7" };
  const shut = G.map((r, y) => (y >= 5 && y <= 12 ? r.replace(/k/g, "b") : r));
  const eyes = (S, rows) => S.map((r, y) => { let q = r; for (const [Y, X, n] of rows) if (Y === y) q = q.slice(0, X) + "k".repeat(n) + q.slice(X + n); return q; });
  const HAPPY = eyes(shut, [[7, 6, 2], [8, 5, 1], [8, 8, 1], [9, 4, 1], [9, 9, 1], [7, 17, 2], [8, 16, 1], [8, 19, 1], [9, 15, 1], [9, 20, 1]]), BLINK = eyes(shut, [[9, 5, 5], [9, 16, 4]]);
  const WRENCH = ["..hhhhh...............", ".hhssssh........hhh...", "hhss...hhhhhhhhhhsss..", "hs.....sssssssssss.ss.", ".......ssssssssss...s.", "ss.....sssssssssss.ss.", "ssdd...dddddddddddsdd.", ".ddddddd........ddd...", "..ddddd..............."];
  const WM = { h: "#f4f8ff", s: "#aebbd0", d: "#6c7c9c" };
  // escarabajo de perfil (mira a la izquierda) hecho con elipses
  function makeBug(w, h) {
    const S = []; for (let y = 0; y < h; y++) { let r = ""; for (let x = 0; x < w; x++) {
      const bx = (x - w * .58) / (w * .41), by = (y - h * .95) / (h * .93), hx = (x - w * .17) / (w * .17), hy = (y - h * .66) / (h * .33), s = bx * bx + by * by, e = hx * hx + hy * hy; let c = ".";
      if (s < 1) { c = s > .74 || by > -.16 ? "r" : "R"; if (bx < -.1 && by < -.45 && bx > -.5 && by > -.72) c = "L"; const seg = (bx + by * .28 + 2) * 2.3; if (seg - Math.floor(seg) < .2) c = "k"; else if (seg - Math.floor(seg) > .78 && c === "R") c = "r"; }
      else if (s < 1.34 && by < -.3 && Math.floor((Math.atan2(by, bx) + 4) * 4.2) % 2 === 0) c = "r";
      if (e < 1) { c = "k"; if (hx < .12 && hx > -.62 && hy > -.5 && hy < .12) c = "w"; if (hx > -.5 && hx < -.12 && hy > -.28 && hy < .12) c = "K"; if (hy > -.62 && hy < -.3 + hx * -.35 && hx > -.8 && hx < .3) c = "R"; if (hy > .4 && hy < .7 && hx < .3) c = Math.floor(x) % 2 ? "w" : "k"; }
      r += c; } S.push(r); } return S;
  }
  const BM = { r: "#a3225a", R: "#e0407a", L: "#ffb3ac", k: "#3a1532", w: "#fff6dc", K: "#14171d" };
  const SMALL = makeBug(22, 12), BOSS = makeBug(42, 24);
  function bug(S, x, y, t, o = {}) {
    const { flip = 1, sx = 1, sy = 1, flat = null, rot = 0, walk = 1 } = o, w = S[0].length * sx, h = S.length * sy;
    if (!rot) for (let i = 0; i < 3; i++) { const p = Math.sin(t * 16 * walk + i * 2.1), lx = x + flip * (-w * .12 + i * w * .2), k = flat || "#3a1532"; for (let j = 0; j <= h * .24; j++) px(lx + (p * j) / (h * .24), y - h * .24 + j, k); }
    if (!rot) for (const q of [0, 1]) for (let j = 0; j < h * .34; j++) px(x - flip * (w * .33 + q * w * .07 + j * .5) + Math.sin(t * 9 + q) * j * .12, y - h * .74 - j, flat || "#3a1532");
    sprite(S, BM, x, y - (rot ? h / 2 : h * .17), { ox: S[0].length / 2, oy: rot ? S.length / 2 : S.length, flip, sx, sy, flat, rot });
  }

  // ───────── partículas ─────────
  const PARTS = []; let seed = 0;
  const emit = (n, f) => { for (let i = 0; i < n; i++) { const b = ++seed * 9.7; PARTS.push(f((k) => hash(b + k * 3.1), i)); } };
  const boom = (t, x, y, n, v, cs, o = {}) => emit(n, (r) => { const a = r(1) * TAU, s = v * (.3 + r(2)); return { t, x: x + (r(3) - .5) * 10, y: y + (r(4) - .5) * 8, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .3, k: o.k || 5, g: o.g || 130, life: (o.life || .5) * (.6 + r(5) * .8), size: r(6) > .6 ? 2 : 1, c: cs[Math.floor(r(7) * cs.length)] }; });
  const RED = ["#e0407a", "#a3225a", "#ffb3ac", "#3a1532"], SPARK = ["#fffbd0", "#ffd95a", "#c9f56b"], FIXC = ["#7ee08a", "#c9f56b", "#fffbd0"];
  boom(HIT.a, 76, 142, 20, 130, SPARK); boom(3.42, 170, 112, 34, 120, RED, { life: .7 }); boom(FIX.a, 55, 164, 18, 90, FIXC);
  boom(HIT.b, 160, 190, 26, 130, SPARK); boom(HIT.b + .1, 160, 190, 34, 120, RED, { life: .7 }); boom(FIX.b, 161, 210, 18, 90, FIXC);
  boom(HIT.c, 108, 236, 50, 220, SPARK, { life: .7 }); boom(HIT.c + .09, 108, 236, 90, 210, RED, { life: 1 }); boom(FIX.c, 108, 262, 30, 150, FIXC, { life: .7 });
  [[2.3, 38, 150], [4.95, 146, 196], [7.95, 108, 250]].forEach(([t, x, y]) => boom(t, x, y, 8, 45, ["#dfe3f5", "#aeb6dc"], { g: 20, life: .3 }));
  emit(70, (r) => ({ t: 7.3 + r(1) * 1.1, x: 10 + r(2) * 196, y: -6 - r(3) * 20, vx: (r(4) - .5) * 26, vy: 46 + r(5) * 40, k: .12, g: 14, life: 3.6, size: 2, flut: r(6) * 9, c: ["#9a99ea", "#c9f56b", "#ffd95a", "#7fd6c8", "#ff8f8f"][Math.floor(r(7) * 5)] }));
  function particles(t) {
    for (const p of PARTS) { const u = t - p.t; if (u < 0 || u > p.life) continue; const e = (1 - Math.exp(-p.k * u)) / p.k, x = p.x + p.vx * e + (p.flut ? Math.sin(u * 5 + p.flut) * 5 : 0), y = p.y + p.vy * e + .5 * p.g * u * u, s = u > p.life * .7 ? 1 : p.size; for (let j = 0; j < s; j++) for (let i = 0; i < (p.flut && Math.sin(u * 9 + p.flut) > 0 ? 1 : s); i++) px(x + i, y + j, p.c); }
  }
  function burst(t, t0, x, y, p) {
    const u = (t - t0) / .2; if (u < 0 || u >= 1) return; const g = 1 - Math.exp(-9 * (u + .1));
    for (let i = 0; i < 10; i++) { const s = hash(t0 * 31 + i * 7.3), an = (i / 10) * TAU + (s - .5) * .5, L = (9 + s * 11) * p * g, r0 = u > .5 ? L * (u - .35) : 0; for (let r = r0; r < L; r += .5) { const w = (1 - r / L) * 3.2 * p * (1 - u); for (let k = -w; k <= w; k += .7) px(x + Math.cos(an) * r - Math.sin(an) * k, y + Math.sin(an) * r + Math.cos(an) * k, u < .6 ? "#fdffd6" : "#ffe27a"); } }
  }
  function crescent(t, t0, cx, cy, rx, ry) { // tajo hacia la derecha
    const u = (t - t0) / .1; if (u < 0 || u >= 1) return; const sw = clamp(.35 + u * 3), th = 1 - Math.max(0, u - .55) * 1.6;
    for (let j = -ry; j <= ry; j++) for (let i = -18; i <= rx; i++) { const a = Math.max(i, 0), r = Math.hypot(a / rx, j / ry), k = (Math.atan2(j / ry, a / rx) + Math.PI / 2) / Math.PI; if (k > sw || r > 1) continue; const w = (i < 0 ? .2 * (1 + i / 19) : .18 + .4 * Math.sin(k * Math.PI)) * th; if (r < 1 - w) continue; const z = (1 - r) / w; px(cx + i, cy + j, z < .3 || k < .25 ? "#d6fb9a" : z > .8 ? "#7c7be0" : "#f4f8ff"); }
  }

  // ───────── cuarto y monitor ─────────
  function room(t) {
    const nW = ["#1c2138", "#20263f"], dW = ["#f4dfbb", "#f7e6c8"];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const L = lit(x, y); let c;
      if (y < 326) { const s = (Math.floor(x / 18) & 1); c = (L ? dW : nW)[s]; if (L && y > 4 && ((x + y * .62 + 14) % 118) < 46) c = s ? "#fdf0d4" : "#fae9c6"; if (y >= 322) c = L ? "#d9b98a" : "#151930"; }
      else { const d = y - 326; c = d < 2 ? (L ? "#e2a76b" : "#4d3d5c") : d < 34 ? (L ? (((x * 3 + d * 41) % 97) < 5 ? "#b9783f" : "#c98849") : (((x * 3 + d * 41) % 97) < 5 ? "#2f2740" : "#382e4b")) : d < 37 ? (L ? "#8a5529" : "#241d35") : L ? "#a56a35" : "#2c243e"; }
      const i = (y * W + x) * 4, q = col(c); buf[i] = q[0]; buf[i + 1] = q[1]; buf[i + 2] = q[2]; buf[i + 3] = 255;
    }
    // taza con vapor, planta y teclado
    box(16, 330, 16, 15, "#59608f", "#ee7a5c", 1); box(32, 333, 4, 2, "#59608f", "#ee7a5c"); box(35, 335, 2, 5, "#59608f", "#ee7a5c"); box(32, 340, 4, 2, "#59608f", "#ee7a5c"); box(17, 330, 14, 2, "#3c3350", "#6b3d22");
    for (let k = 0; k < 2; k++) for (let j = 0; j < 12; j++) px(21 + k * 6 + Math.sin(j * .6 + t * 3 + k) * 1.6, 327 - j, "#ffffff", .34 * (1 - j / 12));
    const sway = Math.sin(t * 1.5) * .8; for (const [a, l] of [[-1.15, 17], [-.6, 23], [0, 26], [.55, 22], [1.1, 16]]) for (let r = 0; r < l; r++) { const an = a * (.5 + r / l * .7), X = 190 + Math.sin(an) * r + sway * r / l, Y = 332 - Math.cos(an) * r, w = Math.sin((r / l) * Math.PI) * 2.6; for (let k = -w; k <= w; k++) px(X + k, Y, lit(X, Y) ? (k < 0 ? "#63b55a" : "#45934a") : k < 0 ? "#2f5a5c" : "#24474f"); }
    box(181, 331, 18, 15, "#4a3a5a", "#d5673f", 1); box(179, 330, 22, 4, "#5a4769", "#e98255");
    box(60, 342, 96, 15, "#4b5280", "#f3efe6", 1); for (let r = 0; r < 3; r++) for (let k = 0; k < 14; k++) box(64 + k * 6.3, 344 + r * 4, 5, 3, "#343a61", "#cfc8d8");
  }
  function monitor(t) {
    box(92, 294, 32, 28, "#2b3154", "#b8bfd0"); box(70, 322, 76, 5, "#3b426c", "#d5dae6", 1);
    box(7, 88, 202, 208, INK, INK, 2); box(8, 89, 200, 206, "#4b5486", "#eef1f7", 2); box(12, 93, 192, 194, INK); box(13, 94, 190, 192, "#272d4d", "#fbf7ec");
    box(13, 94, 190, 14, "#3a4272", "#9a99ea"); ["#ee5366", "#ffd95a", "#7ee08a"].forEach((c, i) => disc(21 + i * 8, 101, 2, c)); text("MI NEGOCIO", 78, 98, "#ffffff");
    for (let y = 112; y < 284; y += 12) for (let x = 20; x < 200; x += 12) px(x, y, lit(x, y) ? "#eadfc8" : "#323960");
  }
  function card(c, dy, label, good, bad, t, bite, fix, pop, big) {
    const ok = t < bite || t >= fix, y = c.y + dy, healed = t >= fix, g = !ok && Math.floor(t * 14) % 5 === 0 ? (hash(Math.floor(t * 14)) > .5 ? 2 : -2) : 0, p = pop(t) * (big ? 6 : 10);
    box(c.x - 1, y - 1, c.w + 2, c.h + 3, INK, INK, 1); box(c.x, y, c.w, c.h, healed ? "#fffaf0" : ok ? "#e4e6f4" : "#4d2f52", healed ? "#ffffff" : "#fffaf0", 1);
    box(c.x, y + c.h - 3, c.w, 3, healed ? "#7ee08a" : ok ? "#a9aed2" : "#ee5366");
    text(label, c.x + 5, y + 4, ok ? "#5d6290" : "#e9b9c4");
    const v = ok ? good : bad, col1 = healed ? "#23804a" : ok ? "#2b2540" : "#ff8f93";
    if (big) text(v, c.x + c.w - 24 - wide(v, 2) + g, y + 6 - p, col1, 2); else text(v, c.x + 5 + g, y + 14 - p * .6, col1);
    const ix = c.x + c.w - 10, iy = y + (big ? 13 : 17);
    if (healed) { const z = clamp(1 + popv(pop, t), .2, 1.6); disc(ix, iy, (big ? 6 : 5) * z, "#2fa35c"); [[-3, 0], [-2, 1], [-1, 2], [0, 1], [1, 0], [2, -1], [3, -2]].forEach(([a, b]) => { px(ix + a, iy + b, "#ffffff"); px(ix + a, iy + b + 1, "#ffffff"); }); }
    else if (!ok) { disc(ix, iy, 5 + Math.sin(t * 12) * .6, "#ee5366"); box(ix - .5, iy - 3, 2, 4, "#ffffff"); box(ix - .5, iy + 2, 2, 2, "#ffffff"); }
  }
  const popv = (p, t) => p(t) * 1.4;

  // ───────── bugs ─────────
  function bugs(t) {
    const flash = (h) => t >= h && t < h + .09 ? "#fff4ee" : null;
    if (t < HIT.a + .09) { const w = Math.sin(t * 2.1), scared = t > 2.3; bug(SMALL, scared ? 77 : 70 + w * 8, A.y + cardA(t), t, { flip: scared || Math.cos(t * 2.1) < 0 ? 1 : -1, flat: flash(HIT.a), walk: scared ? 2 : 1 }); }
    else if (t < 3.42) { const u = (t - HIT.a - .09) / .38; bug(SMALL, lerp(77, 170, u), lerp(150, 118, u) - 60 * u * (1 - u), t, { rot: .01 + u * 15 }); }
    if (t < HIT.b + .1) { const w = Math.sin(t * 1.7 + 1), q = t >= HIT.b ? 1 : 0; bug(SMALL, t > 3.4 ? 160 : 161 + w * 11, B.y + cardB(t), t, { flip: Math.cos(t * 1.7 + 1) < 0 ? 1 : -1, flat: flash(HIT.b), sy: q ? .45 : 1, sx: q ? 1.35 : 1 }); }
    if (t < HIT.c + .1) { const s = bossS(t), q = t >= HIT.c ? 1 : 0, br = Math.sin(t * 5) * .03; bug(BOSS, 108 + (t > 5.15 && t < 5.5 ? Math.sin(t * 90) * 1.3 : 0), C.y + cardC(t), t, { sx: q ? 1.3 : 1 - s * .5 + br, sy: q ? .5 : 1 + s + br, flat: flash(HIT.c), walk: .6 }); }
  }
  const FLASHPUFF = [[HIT.a + .02, 78, 143, 9], [3.42, 170, 110, 9], [HIT.b + .08, 160, 190, 11], [HIT.c + .08, 108, 236, 23]];
  function puffs(t) {
    FLASHPUFF.forEach(([t0, x, y, r], n) => { const u = (t - t0) / .34; if (u < 0 || u >= 1) return; for (let i = 0; i < 9; i++) { const a = hash(n * 13 + i) * TAU, d = r * (.4 + u * 1.2) * (.5 + hash(n * 7 + i + 30) * .6); disc(x + Math.cos(a) * d, y + Math.sin(a) * d - u * 6, r * (.5 - u * .42) * (.7 + hash(i + n) * .5), u < .3 ? "#fff8e6" : i % 2 ? "#f6cfd0" : "#e9e3f6"); } });
  }

  function ghosty(t) {
    if (t < 1.7) return; const [x, y0] = feet(t), on = (c) => x > c.x - 12 && x < c.x + c.w + 12, y = y0 + (Math.abs(y0 - A.y) < .5 && on(A) ? cardA(t) : Math.abs(y0 - B.y) < .5 && on(B) ? cardB(t) : Math.abs(y0 - C.y) < .5 ? cardC(t) : 0);
    const s = clamp(body(t), -.2, .2), S = t > 8 && t < 10.4 || t > 11.3 && t < 12.1 ? HAPPY : [2.5, 5.3, 10.9, 12.4].some((b) => t >= b && t < b + .1) ? BLINK : G;
    const hold = t >= 6.74 && t < 7.12, hidden = t >= 2.9 && t < 3.06;
    if (!hidden) { const X = tx(t), Y = ty(t), z = tz(t); if (t > 6.82 && t < 7.04) for (let g = 1; g < 6; g++) sprite(WRENCH, WM, x, ty(t) - g * 5, { rot: ta(t), sx: z, sy: z, flat: "#c9f56b", alpha: .3 - g * .045, outline: false }); if (!hold) sprite(WRENCH, WM, X, Y, { rot: ta(t), sx: z, sy: z }); }
    sprite(S, GM, x, y, { ox: 13, oy: 30, sx: 1 / (1 + s), sy: 1 + s, flip: dirAt(t), shear: -tilt(t) });
    if (hold) sprite(WRENCH, WM, x, lerp(ty(t), y0 + 15, clamp((t - 6.74) / .08)), { rot: ta(t), sx: tz(t), sy: tz(t) });
  }

  function renderAt(t) {
    t = clamp(t, 0, T - 1e-4);
    R = t < HIT.c + .06 ? -1 : 330 * (1 - Math.exp(-4.2 * (t - HIT.c - .06)));
    OX = OY = 0; room(t); OX = shakeX(t) * .9; OY = shakeY(t) * .9; monitor(t);
    card(A, cardA(t), "PEDIDO 12", "$350", "-$350", t, BITE.a, FIX.a, popA); card(B, cardB(t), "CITA ANA", "10:30", "25:99", t, BITE.b, FIX.b, popB); card(C, cardC(t), "VENTA HOY", "$4,820", "ERROR", t, BITE.c, FIX.c, popC, true);
    bugs(t); ghosty(t);
    crescent(t, 2.91, 58, 136, 32, 16); burst(t, HIT.a, 80, 143, .9); burst(t, HIT.b, 160, 184, 1.1); burst(t, HIT.c, 108, 232, 2.1); puffs(t);
    if (R > 0 && R < 250) for (let a = 0; a < TAU; a += .004) { px(108 + Math.cos(a) * R, 238 + Math.sin(a) * R / .92, "#fdffd6"); px(108 + Math.cos(a) * (R - 1), 238 + Math.sin(a) * (R - 1) / .92, "#c9f56b"); }
    particles(t); OX = OY = 0; ctx.putImageData(img, 0, 0);
    heads.forEach(([el, a, b, s]) => { const on = t >= a && t < b; el.style.opacity = on ? 1 : 0; if (on) el.style.transform = `scale(${(.72 + .28 * s(t)).toFixed(4)})`; });
  }

  const tl = gsap.timeline({ paused: true }), clock = { t: 0 };
  tl.fromTo(clock, { t: 0 }, { t: T, duration: T, ease: "none", onUpdate: () => renderAt(clock.t) }, 0);
  window.addEventListener("hf-seek", (e) => renderAt(e.detail.time)); renderAt(0);
  window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl;
})();

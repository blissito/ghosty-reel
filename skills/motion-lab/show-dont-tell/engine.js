// ───────── «Se lo demuestras» · papel, tinta, calor y pixel ─────────
// Todo es función de t sobre un canvas; los cortes caen en una retícula de 96 bpm (0.625 s).
(() => {
  const T = 21.25, W = 1080, H = 1920, CX = 540, CY = 900, TAU = Math.PI * 2;
  const cv = document.getElementById("cv"), c = cv.getContext("2d");
  const PAPER = "#e8e7eb", INK = "#17141a", HOT = "#ff4a1c", LILAC = "#9a99ea", DEEP = "#5552c9", LIME = "#c9f56b", SUN = "#f2b21b";
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const out = (u) => 1 - (1 - u) ** 4, expo = (u) => (u >= 1 ? 1 : 1 - 2 ** (-10 * u)), inn = (u) => u * u * u, io = (u) => (u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
  const spring = (u, w = 22, d = 8) => (u <= 0 ? 0 : 1 - Math.exp(-d * u) * Math.cos(w * u));
  const OBJ = ["taza", "diente", "llave", "casa", "calendario", "moneda", "celular", "tijeras", "recibo", "planta"];
  const IM = {}; for (const k of [...OBJ, "perfil", "mano", "ghosty"]) IM[k] = document.getElementById("i-" + k);
  const sheet = (w, h) => { const q = document.createElement("canvas"); q.width = w; q.height = h; return q; };
  const inked = {}; const inkOf = (k) => { if (inked[k]) return inked[k]; const i = IM[k], q = sheet(i.naturalWidth, i.naturalHeight), g = q.getContext("2d"); g.drawImage(i, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = INK; g.fillRect(0, 0, q.width, q.height); if (i.complete && i.naturalWidth) inked[k] = q; return q; };

  // ───────── papel, negro y grano ─────────
  const grain = [0, 1, 2, 3].map((s) => { const q = sheet(270, 480), g = q.getContext("2d"), d = g.createImageData(270, 480); for (let i = 0; i < d.data.length; i += 4) { const v = hash(i * .37 + s * 991) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return q; });
  const radial = (x, y, r0, r1, stops) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
  function paper(t, dark = 0) {
    c.fillStyle = PAPER; c.fillRect(0, 0, W, H); const dx = Math.sin(t * .9) * 220;
    c.fillStyle = radial(420 + dx, 700, 100, 1500, [[0, "rgba(255,255,255,.55)"], [.5, "rgba(232,231,235,0)"], [1, `rgba(90,88,110,${.3 + dark})`]]); c.fillRect(0, 0, W, H);
  }
  const black = () => { c.fillStyle = "#121015"; c.fillRect(0, 0, W, H); c.fillStyle = radial(CX, CY, 0, 1200, [[0, "rgba(60,54,70,.28)"], [1, "rgba(0,0,0,0)"]]); c.fillRect(0, 0, W, H); };
  const flat = (k) => { c.fillStyle = k; c.fillRect(0, 0, W, H); };
  function film(t) {
    const f = Math.floor(t * 12); c.save(); c.globalCompositeOperation = "overlay"; c.globalAlpha = .13; c.imageSmoothingEnabled = true; c.drawImage(grain[f % 4], -((f * 37) % 40), -((f * 53) % 40), W + 60, H + 60); c.restore();
    for (let i = 0; i < 3; i++) if (hash(f * 3 + i) > .55) { c.fillStyle = hash(f + i * 9) > .5 ? "rgba(255,255,255,.5)" : "rgba(20,16,24,.5)"; c.fillRect(hash(f * 7 + i) * W, hash(f * 5 + i + 3) * H, 2 + hash(f + i) * 3, 2 + hash(f + i + 1) * 5); }
  }

  // ───────── texto y trazos a mano ─────────
  function txt(s, x, y, size, o = {}) {
    const { color = INK, align = "center", blur = 0, alpha = 1, sx = 1, sy = 1, rot = 0, track = -.02, weight = 800 } = o; if (alpha <= 0) return;
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); if (blur > .4) c.filter = `blur(${blur}px)`; c.globalAlpha = alpha; c.font = `${weight} ${size}px Outfit`; c.letterSpacing = `${size * track}px`; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillStyle = color; c.fillText(s, 0, 0); c.restore();
  }
  const wide = (s, size, track = -.02) => { c.font = `800 ${size}px Outfit`; c.letterSpacing = `${size * track}px`; return c.measureText(s).width; };
  // línea de palabras que aparecen al ritmo de la voz: [[palabra, t]]
  function line(ws, x, y, size, t, o = {}) {
    const gap = size * .25, w = ws.map(([s]) => wide(s, size)), tot = w.reduce((a, b) => a + b, 0) + gap * (ws.length - 1); let px = o.align === "left" ? x : x - tot / 2; const pos = [];
    ws.forEach(([s, t0, k], i) => { const u = seg(t, t0 - .04, t0 + .13); pos.push([px, w[i]]); if (u > 0) txt(s, px, y + (1 - out(u)) * 14, size, { ...o, align: "left", color: k || o.color || INK, alpha: (o.alpha ?? 1) * u, blur: (1 - u) * 9 }); px += w[i] + gap; }); return pos;
  }
  const smooth = (P, n = 14) => { const R = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], d = P[i + 1], e = P[i + 2] || d; for (let k = 0; k < n; k++) { const u = k / n, f = (m) => .5 * (2 * b[m] + (d[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * u * u + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * u ** 3); R.push([f(0), f(1)]); } } R.push(P[P.length - 1]); return R; };
  // trazo que se dibuja y se borra por la cola; el grosor se afila en las puntas
  function ink(P, t, t0, d, o = {}) {
    const { color = INK, w = 9, hold = .12, straight = 0, alpha = 1, blur = 0, stay = 0 } = o, u = (t - t0) / d; if (u <= 0) return; const a = stay ? 0 : io(clamp((t - t0 - hold - d * .45) / d)), b = io(clamp(u)); if (a >= 1) return;
    const Q = straight ? P : smooth(P), n = Q.length - 1, f = Math.floor(t * 12); c.save(); c.strokeStyle = color; c.lineCap = c.lineJoin = "round"; c.globalAlpha = alpha; if (blur) c.filter = `blur(${blur}px)`;
    const at = (s) => { const q = clamp(s) * n, i = Math.min(n - 1, Math.floor(q)), k = q - i; return [lerp(Q[i][0], Q[i + 1][0], k), lerp(Q[i][1], Q[i + 1][1], k)]; }, N = Math.max(10, Math.ceil((b - a) * 64)); let p = at(a);
    for (let i = 1; i <= N; i++) { const s = i / N, q = at(lerp(a, b, s)); c.lineWidth = Math.max(1, w * (.25 + .75 * Math.sin(Math.PI * Math.min(.96, s + .04)) ** .7) * (.82 + .36 * hash(i * 3 + f))); c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); p = q; } c.restore();
  }
  const rays = (t, t0, x, y, r0, r1, n, color, w = 10, seed = 1, spread = TAU, dir = 0) => { const u = (t - t0) / .34; if (u <= 0 || u >= 1) return; for (let i = 0; i < n; i++) { const a = dir + (i / n) * spread + (hash(seed + i) - .5) * .5, L = lerp(r0, r1, .55 + hash(seed + i * 7) * .45), A = lerp(r0, L, expo(clamp(u * 1.5 - .35))), B = lerp(r0, L, expo(u)); c.strokeStyle = color; c.lineCap = "round"; c.lineWidth = w * (1 - u) * (.5 + hash(seed + i * 3)); c.beginPath(); c.moveTo(x + Math.cos(a) * A, y + Math.sin(a) * A); c.lineTo(x + Math.cos(a) * B, y + Math.sin(a) * B); c.stroke(); } };
  const dots = (t, t0, x, y, n, r, color, seed = 1) => { const u = (t - t0) / .9; if (u <= 0 || u >= 1) return; for (let i = 0; i < n; i++) { const a = hash(seed + i) * TAU, d = r * (.4 + hash(seed + i * 5)) * expo(u * .8); c.fillStyle = color; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d + 160 * u * u, (4 + hash(seed + i * 9) * 10) * (1 - u), 0, TAU); c.fill(); } };
  // estrella de cuatro puntas, con picos largos
  function star(x, y, r, color, o = {}) { const { rot = 0, sx = 1, sy = 1, in: k = .13, n = 4 } = o; c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); c.fillStyle = color; c.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, m = (a + b) / 2; if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.quadraticCurveTo(Math.cos(m) * r * k, Math.sin(m) * r * k, Math.cos(b) * r, Math.sin(b) * r); } c.fill(); c.restore(); }
  function dash(y, t, t0, color = INK, w = 5) { const u = expo(seg(t, t0, t0 + .35)); c.save(); c.setLineDash([34, 26]); c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(-40, y); c.lineTo(-40 + 1200 * u, y); c.stroke(); c.restore(); }
  function obj(k, x, y, s, o = {}) { const { rot = 0, sx = 1, sy = 1, sk = 0, blur = 0, alpha = 1, black: b = 0 } = o, i = b ? inkOf(k) : IM[k], w = IM[k].naturalWidth, h = IM[k].naturalHeight; if (!w) return; c.save(); c.translate(x, y); c.rotate(rot); c.transform(sx, 0, sk, sy, 0, 0); if (blur > .5) c.filter = `blur(${blur}px)`; c.globalAlpha = alpha; c.drawImage(i, -w * s / 2, -h * s / 2, w * s, h * s); c.restore(); }

  // ───────── vuelo sobre curvas: posición en bézier, giro con inercia y estela; los objetos son rígidos ─────────
  const bz = ([a, b, d, e], u) => { const v = 1 - u, f = (m) => v * v * v * a[m] + 3 * v * v * u * b[m] + 3 * v * u * u * d[m] + u * u * u * e[m]; return [f(0), f(1)]; };
  const land = (u, k = 1.5) => (u >= 1 ? 1 : 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2); // llega, se pasa un poco y regresa
  const sway = (u, a, w, d) => (u > 0 ? a * Math.exp(-d * u) * Math.sin(w * u) : 0);
  function rigid(k, f, t, s, o = {}) { const { trail = 7, dt = .014 } = o, [x0, y0] = f(t), [x1, y1] = f(t - dt), v = Math.hypot(x0 - x1, y0 - y1); if (v > 9) for (let i = trail; i > 0; i--) { const [x, y, r, z = 1] = f(t - i * dt); obj(k, x, y, s * z, { rot: r, alpha: .2 * (1 - i / (trail + 1)) }); } const [x, y, r, z = 1] = f(t); obj(k, x, y, s * z, { rot: r }); }
  // carrusel de objetos en 3D falso
  function ring(t, o) { const { x = CX, y = CY, rx, ry, a, s = 1, blur = 0, mid, heat = 0, set = OBJ } = o, L = set.map((k, i) => { const q = a + (i / set.length) * TAU; return [k, x + Math.cos(q) * rx, y + Math.sin(q) * ry, Math.sin(q), i]; }).sort((p, q) => p[3] - q[3]); let done = !mid; L.forEach(([k, X, Y, z, i]) => { if (!done && z > 0) { mid(); done = true; } obj(k, X, Y, s * lerp(.42, .86, (z + 1) / 2), { rot: Math.sin(t * 2.2 + i * 1.7) * .11, blur: blur + (z < -.4 ? 1 : 0), black: heat }); }); if (!done) mid(); }
  // bola de tinta con estela
  function blob(t, f, r = 34, n = 12, dt = .011) { for (let i = n; i >= 0; i--) { const [x, y] = f(t - i * dt); c.fillStyle = INK; c.globalAlpha = i ? .16 * (1 - i / n) + .03 : 1; c.beginPath(); c.arc(x, y, r * (1 - i / n * .25), 0, TAU); c.fill(); } c.globalAlpha = 1; }
  const streaks = (t, color, seed) => { for (let i = 0; i < 9; i++) { const u = (t * 3.2 + hash(seed + i)) % 1, y = 420 + hash(seed + i * 3) * 1000, x = lerp(1250, -300, u); c.strokeStyle = color; c.globalAlpha = .75; c.lineCap = "round"; c.lineWidth = 3 + hash(i + seed) * 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 120 + hash(i) * 260, y); c.stroke(); c.globalAlpha = 1; } };

  // ───────── escenas ─────────
  const HAND = [ // «¿cómo» rayado a mano
    [[150, 610], [150, 612]], [[152, 690], [150, 780], [95, 850], [100, 960], [190, 985], [230, 930]],
    [[430, 700], [340, 660], [275, 780], [290, 920], [370, 985], [440, 930]], [[560, 690], [480, 760], [490, 930], [570, 985], [640, 900], [630, 740], [555, 690]], [[560, 620], [625, 540]],
    [[690, 985], [715, 690]], [[715, 690], [775, 890], [840, 685]], [[840, 685], [862, 985]], [[965, 690], [895, 770], [905, 930], [975, 985], [1035, 900], [1030, 750], [960, 690]],
  ];
  function s1(t) {
    if (t < .2) { paper(t); const f = Math.floor(t * 12); HAND.forEach((P, i) => { for (let k = 0; k < 5; k++) { c.strokeStyle = INK; c.lineCap = c.lineJoin = "round"; c.lineWidth = 5 + hash(i + k + f) * 13; const Q = smooth(P.map(([x, y], j) => [x + (hash(i * 9 + j * 3 + k * 17 + f) - .5) * 30, y + (hash(i * 5 + j * 7 + k * 13 + f) - .5) * 30])); c.beginPath(); Q.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } }); ink([[120, 1090], [560, 1060], [980, 1085]], t, -.4, .3, { w: 12, stay: 1 }); return; }
    if (t < .3) { flat(LILAC); dash(560, 9, 0); dash(1180, 9, 0); txt("¿cómo", CX, 960, 340); return; }
    paper(t); c.save(); const z = 1 + (t - .3) * .05; c.translate(CX, CY); c.scale(z, z); c.translate(-CX, -CY);
    [690, 820, 960, 1090].forEach((y, i) => dash(y, t, .3 + i * .03, "rgba(23,20,26,.55)", 3)); const sh = 60 * (1 - expo(seg(t, .3, .5)));
    txt("¿cómo", CX, 820 + sh * .3, 330); const u = expo(seg(t, .34, .56)), v = io(seg(t, .5, .78));
    c.save(); c.beginPath(); c.rect(0, 830, 70 + 960 * v, 300); c.clip(); txt("le dices", CX, 1090, 270); c.restore();
    if (v < 1) { c.fillStyle = INK; const x0 = 70 + 950 * v, x1 = 70 + 950 * u; c.fillRect(x0, 880, Math.max(0, x1 - x0), 220); }
    ink([[40, 1190], [420, 1165], [1040, 1180]], t, .62, .26, { w: 13 }); ink([[60, 870], [50, 1140], [330, 1150], [780, 1130]], t, .4, .25, { w: 8 }); ink([[900, 560], [990, 470], [1010, 590], [930, 610], [1030, 700]], t, .82, .3, { w: 8, color: HOT });
    const g = seg(t, 1.1, 1.25); if (g > 0) ink([[0, 700], [400, 760], [1080, 690]], t, 1.08, .12, { w: 30 }); c.restore();
  }
  const L1 = [["¿cómo", 0], ["le", 0], ["dices", 0], ["a", .84], ["tus", .92], ["clientes", 1.12]], L2 = [["que", 1.75], ["tu", 1.89], ["negocio", 2.0]];
  function s2(t) {
    paper(t); const u = t - 1.25;
    txt("a tus clientes", 560 + u * 190, 560, 230, { blur: 26, alpha: .16, rot: -.06 }); txt("clientes", 200 + u * 260, 1420, 260, { blur: 34, alpha: .13, rot: .05 });
    if (u < .13) { for (let i = 0; i < 16; i++) { c.fillStyle = INK; c.fillRect(100 + i * 56, 872 + (hash(i + Math.floor(t * 24)) - .5) * 26, 14 + hash(i * 3 + Math.floor(t * 24)) * 46, u < .06 ? 34 : 12); } return; }
    const b = Math.max(0, 1 - (u - .13) / .1) * 10, P = line(L1, CX, 880, 66, t, { blur: b }), Q = line(L2, CX, 970, 66, t), [x, w] = P[5];
    const f = seg(t, 1.36, 1.46) * (1 - seg(t, 1.62, 1.7)); if (f > 0) { c.save(); c.globalAlpha = f; c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([8, 7]); c.strokeRect(50, 808, 980, 100); c.setLineDash([]); c.lineWidth = 9; [50, 1030].forEach((X) => { c.beginPath(); c.moveTo(X, 796); c.lineTo(X, 920); c.stroke(); }); c.restore(); }
    ink([[130, 1080], [90, 1150], [200, 1170], [230, 1080], [300, 1160], [350, 1090], [420, 1150], [520, 1075], [560, 1165], [700, 1060]], t, 1.36, .3, { w: 9 });
    ink([[x + w * .9, 808], [x + w * .3, 800], [x - 24, 860], [x + w * .4, 915], [x + w + 22, 880], [x + w * .9, 805], [x + w * .5, 790]], t, 1.62, .26, { w: 8, color: HOT });
    ink([[980, 1010], [1010, 1240], [700, 1330], [420, 1160], [300, 1020]], t, 1.95, .3, { w: 8 }); ink([[Q[2][0], 1000], [Q[2][0] + 120, 990], [Q[2][0] + 260, 1002]], t, 2.16, .16, { w: 11, color: DEEP, hold: .4 });
  }
  function s3(t) {
    const u = t - 2.5;
    if (u < .21) { const k = Math.floor(u * 24); flat(k < 2 ? LILAC : k < 4 ? HOT : LIME); star(CX, CY, 1150, k < 2 ? LIME : k < 4 ? SUN : LILAC, { sx: k % 2 ? .45 : 1, sy: k % 2 ? 1 : .55, rot: k * .12 }); txt("cambió?", CX, 1000 + (k % 2) * 30, 244, { sy: [2.2, 2.7, 1.5, 1.2, 1][k] || 1 }); for (let s = -1; s < 2; s += 2) ink([[CX + s * 130, 560], [CX + s * 260, 430], [CX + s * 280, 560], [CX + s * 410, 400], [CX + s * 420, 620]], 9, 0, 1, { color: "#fff", w: 16, straight: 1, stay: 1 }); return; }
    paper(t, .1); const e = expo(clamp((u - .21) / 1.1)), d = u * 16;
    OBJ.forEach((k, i) => { const a = (i / 10) * TAU + .35 - 1.5 * (1 - e), R = [420, 660][i % 2]; obj(k, CX + Math.cos(a) * R * .78 * e, CY + Math.sin(a) * (R * 1.02 + 60) * e - d * .5, .2 + .42 * e, { rot: (hash(i) - .5) * .5 - 2.6 * (1 - e) + Math.sin(u * 2 + i) * .1, blur: 8 * (1 - seg(u, .2, .4)) }); });
    c.fillStyle = radial(CX, CY, 60, 480, [[0, "rgba(236,235,239,1)"], [.6, "rgba(236,235,239,.85)"], [1, "rgba(236,235,239,0)"]]); c.fillRect(0, 300, W, 1200);
    // el foco se cierra: del papel a una esfera de calor
    const z = seg(t, 3.2, 4.0), y = seg(t, 4.0, 4.375), hot = seg(t, 3.75, 4.05), r = lerp(1500, 520, io(z)) * (1 - inn(y) * .97), gx = CX - 120 * inn(y);
    if (hot > 0) { c.save(); c.globalCompositeOperation = "multiply"; c.globalAlpha = hot; flat("#ff6a2a"); c.restore(); }
    if (z > 0) { c.fillStyle = radial(gx, CY, r * .35, r, [[0, "rgba(18,16,21,0)"], [.55, `rgba(120,20,16,${.35 * hot})`], [1, "rgba(18,16,21,1)"]]); c.fillRect(0, 0, W, H); }
    const star_ = seg(t, 3.0, 3.35); if (star_ > 0 && y < 1) star(-90, CY, 470 * spring(t - 3.0, 14, 6) * (1 - y), hot > .5 ? HOT : LILAC, { rot: t * .5, in: .2 });
    const dim = z > .4 ? lerp(1, 0, y) : 1, col = z > .55 ? "#fff" : INK; txt("¿cómo le dices a tus clientes", CX, 830, 60, { alpha: dim * (z > .55 ? .5 : 1), color: col }); txt("que tu negocio", CX, 910, 60, { alpha: dim * (z > .55 ? .5 : 1), color: col }); const p = spring(u - .18, 26, 9); txt("cambió?", CX, 1072, 170, { sx: 1 + (1 - p) * .4, sy: p, color: z > .55 ? "#fff" : DEEP, alpha: dim, blur: 8 * y });
    rays(t, 2.71, CX, 980, 260, 900, 22, INK, 12, 5); dots(t, 2.71, CX, 980, 18, 760, HOT, 4); ink([[300, 480], [520, 330], [820, 420], [900, 620], [960, 560]], t, 3.75, .34, { color: HOT, w: 10 });
  }
  function heat(k, t, t0, o) { const u = expo(seg(t, t0, t0 + .55)), { x = 0, y = 0, s = 1 } = o, q = s * lerp(1.18, 1, u) * (1 + (t - t0) * .018); c.save(); c.globalCompositeOperation = "screen"; const f = Math.floor(t * 12); c.filter = `hue-rotate(${lerp(-118, 0, u)}deg) saturate(${lerp(1.5, 1.12, u)}) blur(${lerp(26, 1.2, u)}px)`; c.translate(CX + x, CY + y + 190 * (1 - u)); c.rotate((1 - u) * .12 + (hash(f) - .5) * .004); c.drawImage(IM[k], -W * q / 2, -H * q / 2, W * q, H * q); c.restore(); }
  function s4(t) {
    black(); heat("perfil", t, 4.375, { x: -210, y: 20, s: 1.42 }); const k = 4.4;
    line([["No", k], ["se", k + .23], ["lo", k + .42], ["dices.", k + .61]], CX, 420, 118, t, { color: "#fff" });
    ink([[360, 760], [620, 560], [960, 640], [900, 980], [520, 1000], [300, 860], [480, 700]], t, 4.42, .34, { color: SUN, w: 26, blur: 5 }); ink([[220, 930], [140, 1010], [250, 1060], [420, 960]], t, 4.95, .24, { color: "#fff", w: 10 }); ink([[900, 480], [1010, 440]], t, 5.12, .14, { color: "#fff", w: 10 }); ink([[180, 520], [480, 860], [860, 1160], [960, 1010], [760, 1000]], t, 5.26, .28, { color: "#fff", w: 11 }); dots(t, 4.5, 620, 840, 12, 620, HOT, 8);
  }
  function s5(t) {
    const u = t - 5.625, tilt = io(seg(t, 5.75, 6.7)), a = -5 * (1 - expo(seg(t, 5.625, 7.6))) + t * .55, hop = spring(t - 5.625, 15, 6);
    paper(t); const R = { rx: lerp(300, 462, hop), ry: lerp(150, 560, tilt), a, s: lerp(.56, .74, tilt) * hop };
    const k = 5.65, mid = () => { line([["Se", k + .05], ["lo", k + .26]], CX, 860, 104, t); line([["demuestras.", k + .47]], CX, 965, 104, t, { color: DEEP }); };
    ring(t, { ...R, heat: u < .1 ? 1 : 0, mid: u > .7 ? null : mid }); if (u > .7) mid();
    const orb = (q) => { const b = -q * 4.6 + 1, w = lerp(330, 385, tilt); return [CX + Math.cos(b) * w, CY + Math.sin(b) * lerp(110, 330, tilt)]; }; if (u > .1) blob(t, orb, 30); rays(t, 6.42, CX, 930, 330, 620, 14, HOT, 10, 3); ink([[260, 1040], [540, 1015], [830, 1035]], t, 6.3, .2, { color: HOT, w: 13, hold: .9 });
    if (u < .13) { c.globalAlpha = 1 - u / .13; flat("#2a1218"); c.globalAlpha = 1; }
  }
  // tarjeta negra: cada objeto llega por una curva y luego HACE algo en el segundo acento
  function hero(t, t0, a, b, w2, act) {
    black(); const u = t - t0; act(u, u - w2);
    [[a, 500, 0], [b, 650, w2]].forEach(([s, yy, d]) => { const q = io(seg(u, d, d + .22)), z = 146, L = wide(s, z), x = CX - L / 2; if (u < d) return; c.save(); c.beginPath(); c.rect(0, yy - 180, x + L * q, 240); c.clip(); txt(s, x, yy, z, { color: "#fff", align: "left", blur: (1 - q) * 5 }); c.restore(); const cw = lerp(L * .55, 12, io(seg(u, d + .08, d + .42))); if (u < w2 || s === b) { c.fillStyle = "#fff"; c.fillRect(x + L * q + 16, yy - 104, Math.min(cw, 1060 - (x + L * q + 16)), 118); } });
    rays(t, t0 + .2, CX, 1150, 380, 800, 12, "#fff", 11, 7 + t0, Math.PI * 1.15, -.1); dots(t, t0 + .2, CX, 1150, 14, 760, HOT, t0 * 3); rays(t, t0 + w2, CX, 1150, 400, 900, 14, HOT, 16, 5 + t0, Math.PI * 1.15, -.1); dots(t, t0 + w2, CX, 1150, 18, 820, "#fff", t0 * 5);
  }
  const HOME = [CX, 1170];
  // globo de chat: sale de la pantalla por una curva, crece parejo y se queda flotando
  function bubble(u, P, color, kind, dir) { if (u <= 0) return; const e = land(clamp(u / .42), 1.9), [x, y] = bz(P, clamp(e, 0, 1.06)), s = clamp(u / .2) * lerp(.35, 1, clamp(e)); c.save(); c.translate(x, y + Math.sin(u * 5 + dir) * 9); c.rotate(dir * .07 + sway(u - .2, .1 * dir, 16, 6)); c.scale(s, s); c.fillStyle = color; const w = 290, h = 130; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 44); c.fill(); c.beginPath(); c.moveTo(-dir * 90, h / 2 - 8); c.lineTo(-dir * 132, h / 2 + 42); c.lineTo(-dir * 40, h / 2 - 8); c.fill(); c.fillStyle = INK; if (kind) { [[-96, 150], [-96, 100]].forEach(([X, L], i) => c.fillRect(X, -26 + i * 34, L * expo(seg(u, .2 + i * .08, .5 + i * .08)), 16)); c.strokeStyle = INK; c.lineWidth = 11; c.lineCap = "round"; c.lineJoin = "round"; if (u > .35) { c.beginPath(); c.moveTo(76, 8); c.lineTo(90, 24); c.lineTo(114, -12); c.stroke(); } } else for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-50 + i * 50, -14 * Math.max(0, Math.sin(u * 13 - i * .9)), 14, 0, TAU); c.fill(); } c.restore(); }
  const PHONE = [[-260, 1780], [40, 1760], [250, 860], HOME];
  const s6 = (t) => hero(t, 7.5, "Contestas", "al instante.", .9, (u, v) => {
    const z = spring(u - .16, 15, 6); if (z > 0) star(CX + 30, 1150, 560 * z, HOT, { rot: -.5 + u * .55 + .5 * expo(clamp(v / .4)), in: .2 });
    rigid("celular", (q) => { const e = seg(q, 0, .42), w = q - .9, [x, y] = bz(PHONE, land(out(e) * .5 + e * .5, .9)); return [x + sway(w, 16, 62, 5), y - (w > 0 ? 60 * Math.exp(-5 * w) * Math.abs(Math.sin(9 * w)) : 0) + Math.sin(q * 3) * 8, lerp(-2.3, -.1, out(e)) + sway(q - .3, .2, 13, 5) + sway(w, .13, 48, 4.5)]; }, u, 1.42);
    bubble(v, [[CX, 1120], [420, 800], [250, 760], [215, 905]], "#fff", 0, -1); bubble(v - .13, [[CX, 1120], [700, 860], [900, 900], [862, 1060]], LIME, 1, 1); bubble(v - .26, [[CX, 1180], [380, 1520], [260, 1540], [222, 1390]], LILAC, 1, -1);
  });
  const ribbon = (P, a, b, w, color) => { if (b <= a) return; c.fillStyle = color; const N = 40, A = [], B = []; for (let i = 0; i <= N; i++) { const q = lerp(a, b, i / N), [x, y] = bz(P, q), [X, Y] = bz(P, q + .004), l = Math.hypot(X - x, Y - y) || 1, k = w * Math.sin(Math.PI * Math.min(1, .12 + i / N * .5)); A.push([x - (Y - y) / l * k, y + (X - x) / l * k]); B.unshift([x + (Y - y) / l * k, y - (X - x) / l * k]); } c.beginPath(); [...A, ...B].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); };
  const LOOP = [[CX, 1170], [1000, 1120], [760, 760], [CX, 1140]], WAVE = [[-120, 1800], [420, 1900], [1250, 1250], [CX, 1120]], WAVE2 = [[1220, 820], [760, 760], [60, 1180], [CX, 1260]];
  const s7 = (t) => hero(t, 9.375, "Cotizas", "en minutos.", .95, (u, v) => {
    ribbon(WAVE, 0, io(seg(u, .05, .55)), 74, LIME); if (v > 0) ribbon(WAVE2, 0, io(seg(v, 0, .35)), 58, LILAC);
    const feed = [[.06, .24], [.3, .48], [.54, .74]].reduce((m, [a, b]) => m + io(seg(u, a, b)) / 3, 0), slot = 1500 + 620 * inn(seg(v, 0, .3)), cr = (q) => q * 4.2 - .6;
    const coin = (front) => { if (v <= 0) return; const a = cr(v), z = Math.sin(a), e = out(clamp(v / .4)); if (z > 0 === front) rigid("moneda", (q) => { const A = cr(q), E = out(clamp(q / .4)); return [CX + Math.cos(A) * 400 * E, 1170 + Math.sin(A) * 120 * E - Math.cos(A) * 70, Math.sin(q * 5) * .25, lerp(.8, 1.12, (Math.sin(A) + 1) / 2) * E]; }, v, .52, { trail: 5 }); };
    coin(false);
    if (v <= 0) { c.save(); c.beginPath(); c.rect(0, 700, W, slot - 700); c.clip(); obj("recibo", CX, 1170 + 680 * (1 - feed), 1.42, { rot: Math.sin(u * 40) * .006 * (feed < 1 ? 1 : 0) }); c.restore(); }
    else rigid("recibo", (q) => { const e = seg(q, 0, .5), [x, y] = bz(LOOP, io(e)); return [x, y + Math.sin(q * 4) * 8, (out(e)) * -.12 + Math.sin(Math.PI * io(e)) * .42 + sway(q - .45, .12, 14, 5)]; }, v, 1.42);
    if (slot < 2100) { c.fillStyle = "#fff"; c.beginPath(); c.roundRect(CX - 330, slot - 10, 660, 66, 33); c.fill(); c.fillStyle = INK; c.beginPath(); c.roundRect(CX - 285, slot + 4, 570, 15, 8); c.fill(); }
    coin(true);
  });
  const FALL = [[1380, 1620], [1180, 760], [760, 800], HOME], PAGES = [[[CX, 1150], [300, 760], [20, 860], [-240, 1280]], [[CX, 1150], [800, 780], [1060, 900], [1320, 1330]], [[CX, 1200], [240, 1080], [140, 1480], [-260, 1700]], [[CX, 1200], [820, 1120], [960, 1500], [1340, 1760]], [[CX, 1150], [420, 800], [130, 800], [-260, 960]], [[CX, 1150], [700, 800], [980, 780], [1340, 900]]];
  const s8 = (t) => hero(t, 11.25, "Agendas", "sin llamadas.", .87, (u, v) => {
    const r = 430 * spring(u - .14, 14, 6); if (r > 0) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + u * .5 + .52 * land(clamp(v / .5), 2) * (v > 0 ? 1 : 0); c.save(); c.translate(CX + Math.cos(a) * r, 1170 + Math.sin(a) * r); c.rotate(a); c.fillStyle = i % 3 ? LILAC : HOT; c.beginPath(); c.roundRect(-44, -11, 88, 22, 11); c.fill(); c.restore(); }
    rigid("calendario", (q) => { const e = seg(q, 0, .44), w = q - .87, [x, y] = bz(FALL, land(out(e) * .5 + e * .5, .8)), h = q > .44 && q < .95 ? 46 * Math.abs(Math.sin((q - .44) * 13)) * Math.exp(-6 * (q - .44)) : 0; return [x, y - h - (w > 0 ? 70 * Math.sin(Math.PI * clamp(w / .34)) : 0) + Math.sin(q * 3) * 6, lerp(2.4, .04, out(e)) + sway(q - .32, -.2, 12, 5) + sway(w, .16, 17, 5)]; }, u, 1.36);
    PAGES.forEach((P, i) => { const q = v - i * .075; if (q <= 0 || q > .75) return; const e = q / .75, [x, y] = bz(P, out(e) * .35 + e * .65), s = lerp(.5, 1.15, out(clamp(e * 2))); c.save(); c.translate(x, y); c.rotate((i % 2 ? 1 : -1) * (.15 + e * 2.6)); c.scale(s, s); c.fillStyle = INK; c.fillRect(-88, -98, 176, 196); c.fillStyle = "#fff"; c.fillRect(-80, -90, 160, 180); c.fillStyle = "#d8332b"; c.fillRect(-80, -90, 160, 44); txt(String(12 + i), 0, 58, 104, { color: INK }); c.restore(); });
  });
  function whip(t, t0, seed) { const u = (t - t0) / .3125; paper(t); streaks(t, seed % 2 ? HOT : DEEP, seed); ring(t, { rx: 470, ry: 150 + 60 * Math.sin(u * 3), a: seed + u * 1.2 + io(clamp(u)) * 2.4, s: 1.05, set: OBJ.filter((_, i) => i % 2 === (seed % 2)), blur: (1 - Math.sin(clamp(u) * Math.PI)) * 7 }); }
  // la tinta rebota y va tapando los objetos
  const SC = [[230, 520], [560, 430], [860, 560], [330, 800], [760, 830], [190, 1080], [560, 1060], [900, 1130], [350, 1370], [740, 1390]], BOUNCE = [[-80, 900, 12.81], [330, 800, 12.97], [860, 560, 13.1], [740, 1390, 13.23], [190, 1080, 13.34], [560, 430, 13.45], [560, 1060, 13.56], [1200, 1000, 13.72]], TAP = { 3: 12.97, 2: 13.1, 9: 13.23, 5: 13.34, 1: 13.45, 6: 13.56 };
  function s9(t) {
    const u = t - 12.8125, e = expo(seg(u, 0, .3)), g = inn(seg(t, 13.58, 13.75)); paper(t, .25);
    OBJ.forEach((k, i) => { const a = (i / 10) * TAU + 2, [X, Y] = SC[i], hit = TAP[i], h = hit ? t - hit : -1; obj(k, lerp(lerp(CX + Math.cos(a) * 430, X, e), CX, g) + Math.sin(Math.PI * e) * 120 * Math.cos(a + 1.57) + Math.sin(Math.PI * g) * 170 * Math.sin(i * 2.4), lerp(lerp(CY + Math.sin(a) * 240, Y, e), 1100, g) + Math.sin(Math.PI * e) * 120 * Math.sin(a + 1.57) - Math.sin(Math.PI * g) * 120, .52 * (1 + (h > 0 ? .35 * Math.exp(-9 * h) * Math.cos(30 * h) : 0)) * (1 - g * .6), { rot: (hash(i * 3) - .5) * .7 + u * .25 + g * 4, black: h > 0, blur: (1 - e) * 10 + g * 8 }); if (hit) { rays(t, hit, X, Y, 70, 250, 9, INK, 12, i); dots(t, hit, X, Y, 8, 260, INK, i * 4); } });
    blob(t, (q) => { let i = BOUNCE.findIndex((b) => b[2] > q); if (i < 1) i = i === 0 ? 1 : BOUNCE.length - 1; const a = BOUNCE[i - 1], b = BOUNCE[i], w = clamp((q - a[2]) / (b[2] - a[2])); return [lerp(a[0], b[0], w), lerp(a[1], b[1], w) - Math.sin(w * Math.PI) * 130]; }, 34, 10, .007);
    [[120, 360, 1], [880, 320, 2], [150, 1500, 3]].forEach(([x, y, s]) => ink([0, 1, 2, 3, 4].map((i) => [x + i * 34 + (hash(s * 7 + i) - .5) * 70, y + (hash(s * 5 + i) - .5) * 150]), t, 12.9 + s * .12, .22, { w: 9 }));
  }
  function s10(t) {
    black(); heat("mano", t, 13.75, { x: -10, y: 330, s: 1.06 }); const k = 13.9, hop = spring(t - 14.05, 14, 6);
    ink([[300, 1500], [240, 900], [620, 640], [860, 980], [560, 1240], [380, 1000]], t, 13.75, .4, { color: "#fff", w: 24, blur: 6 }); ink([[840, 700], [930, 860], [880, 1060]], t, 14.0, .22, { color: "#fff", w: 10 });
    if (hop > 0) ring(t, { x: 530, y: 960, rx: 420 * hop, ry: 92, a: t * 1.7, s: .5 * hop, set: ['taza', 'llave', 'casa', 'moneda', 'celular', 'planta'] }); line([["Tu", k + .05], ["negocio", k + .18]], CX, 390, 132, t, { color: "#fff" }); line([["ya", k + .75], ["tiene", k + 1.03], ["a", k + 1.26]], CX, 530, 132, t, { color: "#fff" });
    const g = seg(t, 15.2, 15.3125); if (g > 0) { c.globalAlpha = g * .8; flat(LILAC); c.globalAlpha = 1; }
  }
  const NAME = [..."GHOSTY"], LX = (i) => { const w = NAME.map((q) => wide(q, 226, 0) - 2); return CX - w.reduce((a, b) => a + b, 0) / 2 + w.slice(0, i).reduce((a, b) => a + b, 0) + w[i] / 2; }, LBG = [PAPER, "#121015", LILAC, "#121015", LIME, PAPER], LO = ["celular", "recibo", "casa", "moneda", "tijeras", "taza"];
  function s11(t) {
    const i = clamp(Math.floor((t - 15.3125) / .15625), 0, 5), u = t - 15.3125 - i * .15625, dk = i === 1 || i === 3; flat(LBG[i]); const ir = lerp(260, 620, expo(u / .16)); c.fillStyle = radial(CX, 1190, 60, ir, [[0, dk ? "rgba(255,74,28,.9)" : "rgba(23,20,26,.55)"], [1, "rgba(0,0,0,0)"]]); c.fillRect(0, 0, W, H);
    { const d = i % 2 ? 1 : -1; rigid(LO[i], (q) => { const e = expo(clamp(q / .15)), [x, y] = bz([[CX + d * 620, 1560], [CX + d * 560, 1080], [CX + d * 200, 1010], [CX, 1190]], e); return [x, y, d * (1.3 * (1 - e) + .1), 1 + q * .5]; }, u, 1.35, { trail: 4 }); } NAME.slice(0, i + 1).forEach((s, j) => txt(s, LX(j), 720, 226, { track: 0, color: dk ? "#fff" : j === i && i !== 2 ? HOT : INK }));
  }
  // letras sueltas que se acomodan y forman GHOSTY
  const LOOSE = [[230, 430, -1.9], [800, 360, 1.2], [880, 820, 2.6], [190, 900, -2.4], [420, 1330, 1.6], [830, 1280, -1.2]];
  function s12(t) {
    paper(t); const u = t - 16.25, g = io(seg(t, 17.0, 17.5)), land = t - 17.5, fy = 1112;
    if (u < .5) [[[140, 420], [420, 330], [300, 620], [520, 720]], [[620, 460], [900, 520], [760, 760], [960, 820]], [[160, 1180], [480, 1080], [660, 1330], [940, 1240]]].forEach((P, i) => { ink(P, t, 16.22 + i * .03, .24, { w: 60, blur: 16, alpha: .3 }); ink(P, t, 16.24 + i * .03, .24, { w: 15 }); });
    NAME.forEach((s, i) => {
      const [x, y, r] = LOOSE[i], e = expo(seg(u, 0, .4)), dx = Math.sin(t * 1.3 + i * 2) * 26, dy = Math.cos(t * 1.1 + i) * 22, X = lerp(lerp(CX, x, e) + dx, LX(i), g), Y = lerp(lerp(CY, y, e) + dy, fy, g), q = land - i * .03, sq = q > 0 ? .28 * Math.exp(-8 * q) * Math.cos(26 * q) : 0;
      if (g < 1) { const f = Math.floor(t * 12), P = [0, 1, 2, 3, 4, 5, 6].map((k) => { const a = k * 1.05 + f * .7 + i, R = (30 + hash(i * 5 + k + f) * 95) * (1 + g * 1.4); return [X + Math.cos(a) * R, Y - 30 + Math.sin(a) * R]; }); c.strokeStyle = HOT; c.lineWidth = 3; c.beginPath(); smooth(P).forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); }
      txt(s, X, Y, lerp(110, 226, g), { track: 0, rot: (r + u * .5) * (1 - g), sx: 1 + sq * .6, sy: 1 - sq, blur: (1 - e) * 8 });
    });
    if (land <= 0) return; rays(t, 17.5, CX, 1000, 420, 1000, 26, INK, 16, 11); rays(t, 17.54, CX, 700, 260, 760, 12, HOT, 14, 4); dots(t, 17.5, CX, 900, 26, 800, DEEP, 6);
    const p = spring(land - .04, 19, 6.5), h = [18.45, 19.7].reduce((m, a) => { const v = (t - a) / .42; return v > 0 && v < 1 ? 4 * 60 * v * (1 - v) : m; }, 0), sq = [18.45, 18.87, 19.7, 20.12].reduce((m, a, i) => { const v = t - a; return v > 0 && v < .5 ? (i % 2 ? -.16 : .14) * Math.exp(-9 * v) * Math.cos(24 * v) : m; }, 0) + (1 - p) * .25, w = 350, H2 = w * 190 / 160, rr = spring(land - .18, 15, 6);
    ring(t, { x: CX, y: 786, rx: 450 * rr, ry: 62, a: t * .9, s: .46 * Math.max(0, rr), set: ['taza', 'celular', 'casa', 'moneda', 'calendario', 'diente'], mid: () => { c.save(); c.translate(CX, 862 - h); c.scale(p * (1 - sq * .7), p * (1 + sq)); c.drawImage(IM.ghosty, -w / 2, -H2, w, H2); c.restore(); } });
    line([["Pruébalo", 17.65], ["en", 18.22]], CX, 1240, 78, t); const z = spring(t - 18.42, 24, 9); if (z > 0) txt("ghosty.studio", CX, 1362, 134, { color: DEEP, sx: z, sy: z }); ink([[190, 1412], [520, 1394], [900, 1410]], t, 18.62, .26, { color: HOT, w: 14, stay: 1 });
  }

  const CUTS = [.2, .3, 2.5, 2.71, 4.375, 5.625, 7.5, 8.4, 9.375, 10.325, 11.25, 12.12, 12.8125, 13.75, 15.3125, 16.25, 17.5];
  function renderAt(t) {
    t = clamp(t, 0, T - 1e-3); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = "none"; c.globalCompositeOperation = "source-over";
    const sh = CUTS.reduce((m, k) => { const u = t - k; return u >= 0 && u < .3 ? Math.exp(-14 * u) * Math.cos(60 * u) : m; }, 0); c.save(); c.translate(CX + sh * 10, CY - sh * 16); c.scale(1.02 + Math.abs(sh) * .02, 1.02 + Math.abs(sh) * .02); c.translate(-CX, -CY);
    (t < 1.25 ? s1 : t < 2.5 ? s2 : t < 4.375 ? s3 : t < 5.625 ? s4 : t < 7.5 ? s5 : t < 9.0625 ? s6 : t < 9.375 ? (q) => whip(q, 9.0625, 1) : t < 10.9375 ? s7 : t < 11.25 ? (q) => whip(q, 10.9375, 4) : t < 12.8125 ? s8 : t < 13.75 ? s9 : t < 15.3125 ? s10 : t < 16.25 ? s11 : s12)(t); c.restore(); film(t);
  }
  const tl = gsap.timeline({ paused: true }), clock = { t: 0 }; tl.fromTo(clock, { t: 0 }, { t: T, duration: T, ease: "none", onUpdate: () => renderAt(clock.t) }, 0);
  window.addEventListener("hf-seek", (e) => renderAt(e.detail.time)); renderAt(0); window.addEventListener("load", () => renderAt(clock.t)); document.fonts.load("800 60px Outfit").then(() => renderAt(clock.t));
  window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl;
})();

// rayo · motor de la plantilla «Yivi lo arma». No se edita: lo actualiza la casa (house.txt).
// Un celular con un video gris y vacío; Yivi baja con su rayo las cosas del negocio, una por una; al terminar el video se pinta,
// entra la música, Yivi baila y cierra con la acción. Sale de «Yivi baja cada cosa con su rayo» (23-dic-2026).
// Todo es función del tiempo: el mismo segundo pinta el mismo cuadro, en el navegador y en el render de la nube.
// Partes: plan (tiempos, acomodo y revisiones; corre igual en node) · build (las cosas de plastilina) · paint (three.js, sólo navegador).
(function (G) {
  "use strict";
  const W = 1080, H = 1920, { sin, cos, exp, PI, max, min, floor, ceil, round, sign } = Math;
  const cl = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, at = (t, a, d) => (t - a) / d;
  const sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - cl(x)) ** 3, inn = (x) => cl(x) ** 3;
  const back = (x, s = 1.9) => { x = cl(x) - 1; return 1 + (s + 1) * x ** 3 + s * x * x; };
  const ring = (d, a, k = 9, w = 24) => (d < 0 ? 0 : a * exp(-d * k) * cos(d * w));
  const rnd = (n) => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };

  // ================= medidas y color =================
  // Anchos de Poppins ExtraBold (milésimas de su tamaño), para saber sin navegador si un texto cabe
  const ADV = { " ": 191, "!": 423, "#": 919, "$": 661, "%": 904, "&": 814, "'": 243, "(": 470, ")": 470, "+": 589, ",": 314, "-": 578, ".": 301, "/": 426, 0: 657, 1: 387, 2: 569, 3: 610, 4: 691, 5: 655, 6: 635, 7: 523, 8: 653, 9: 606, ":": 302, ";": 366, "?": 538, "@": 1104, A: 755, B: 671, C: 758, D: 735, E: 548, F: 561, G: 757, H: 743, I: 308, J: 584, K: 726, L: 491, M: 935, N: 765, O: 787, P: 636, Q: 788, R: 661, S: 620, T: 604, U: 712, V: 747, W: 1076, X: 739, Y: 701, Z: 613, _: 772, a: 680, b: 680, c: 607, d: 680, e: 616, f: 373, g: 680, h: 686, i: 308, j: 307, k: 647, l: 308, m: 1067, n: 686, o: 636, p: 680, q: 680, r: 447, s: 568, t: 421, u: 686, v: 649, w: 885, x: 628, y: 655, z: 507, "¿": 538, "¡": 423, "«": 588, "»": 588, "·": 324, "°": 480, "…": 815 };
  const wide = (s) => [...String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "")].reduce((n, c) => n + (ADV[c] ?? 700), 0) / 1000;
  const TRACK = -0.03, widthOf = (s) => max(0.1, wide(s) + TRACK * [...String(s)].length); // los títulos van un poco apretados
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (a) => "#" + a.map((v) => round(cl(v, 0, 255)).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => lerp(v, y[i], k))); };
  const dist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(...x.map((v, i) => v - y[i])); };
  const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (max(x, y) + 0.05) / (min(x, y) + 0.05); };
  const INK = "#191a20", CREAM = "#fff8ec", inkOn = (bg) => (contrast(bg, INK) >= contrast(bg, CREAM) ? INK : CREAM); // siempre la tinta que mejor se lee

  // ================= plan: lo que escribe film.html =================
  const TYPES = ["gancho", "baja", "color", "cierre"], MOODS = ["playful", "warm", "urgent"];
  const KINDS = { taza: "taza", botella: "botella", bolsa: "bolsa", caja: "caja", regalo: "regalo", maceta: "maceta", libro: "libro", pastel: "pastel", pesa: "pesa", pelota: "pelota", casa: "casa", corazon: "corazón", estrella: "estrella", hueso: "hueso", diente: "diente", camara: "cámara", llave: "llave", playera: "playera" };
  const PARTS = ["caja", "bola", "cilindro", "cono", "aro"];
  const PAL = { sky: "#4d49ad", planet: "#b9b3f2", screen: "#87d8c8", button: "#ffc861", extra: "#ff8d7a" }, CYCLE = [CREAM, "#8483e0", "#ff8d7a", "#ffc861", "#87d8c8"];
  const st = { colors: { ...PAL }, video: {}, scenes: [], problems: [], warnings: [] };
  const bad = (m) => st.problems.push(m), warn = (m) => st.warnings.push(m), isHex = (c) => /^#[0-9a-f]{6}$/i.test(String(c ?? ""));
  const nums = (v, n) => Array.isArray(v) && v.length === n && v.every((x) => Number.isFinite(x));
  G.colors = (o = {}) => { for (const [k, v] of Object.entries(o || {})) { if (!(k in PAL)) bad(`colors: no existe «${k}»; van ${Object.keys(PAL).join(", ")}`); else if (!isHex(v)) bad(`colors: ${k} va como "#rrggbb"`); else st.colors[k] = v.toLowerCase(); } return st.colors; };
  G.video = (o = {}) => { st.video = o || {}; if (o.mood && !MOODS.includes(o.mood)) bad(`video: mood va ${MOODS.map((m) => `"${m}"`).join(", ")}`); };
  G.scene = (id, o = {}) => {
    if (!/^[a-z0-9_-]{1,24}$/i.test(String(id))) return bad(`scene("${id}"): el nombre va con letras, números o guiones`);
    if (st.scenes.some((s) => s.id === id)) return bad(`scene("${id}") está dos veces`);
    if (!TYPES.includes(o?.type)) return bad(`scene("${id}"): type va ${TYPES.map((t) => `"${t}"`).join(", ")}`);
    st.scenes.push({ ...o, id });
  };
  const rowsOf = (s, key, most, need) => { const v = s[key] == null ? [] : Array.isArray(s[key]) ? s[key].map((x) => String(x).trim()) : [String(s[key]).trim()]; if (need && !v.length) bad(`scene("${s.id}"): falta ${key} (1 a ${most} renglones)`); if (v.length > most) bad(`scene("${s.id}"): ${key} lleva máximo ${most} renglones`); if (v.some((x) => !x)) bad(`scene("${s.id}"): ${key} trae un renglón vacío`); return v; };
  // El tamaño con el que cabe un bloque; si tendría que quedar chico, se pide acortar
  const fit = (s, key, rows, px, least, room = 940) => { if (!rows.length) return px; const w = max(...rows.map(widthOf)), size = floor(min(px, room / w)); if (size < least) { const long = rows.reduce((a, b) => (widthOf(b) > widthOf(a) ? b : a)); bad(`scene("${s.id}"): «${long}» es muy largo para ${key}; que quede en unas ${floor(([...long].length * size) / least)} letras o pártelo en otro renglón`); } return size; };

  function thingsOf(s, files) {
    const list = Array.isArray(s.things) ? s.things : [], who = `scene("${s.id}")`;
    if (list.length < 2 || list.length > 7) bad(`${who}: things lleva de 2 a 7 cosas (hoy ${list.length})`);
    const all = list.map((x, i) => {
      const o = x && typeof x === "object" ? x : {}, n = `${who}, cosa ${i + 1}`, kinds = ["sign", "what", "photo", "model", "parts"].filter((k) => o[k] != null);
      if (kinds.length !== 1) { bad(`${n}: lleva una sola de estas: sign (letrero), what (objeto), photo, model o parts`); return null; }
      if (o.color != null && !isHex(o.color)) bad(`${n}: color va como "#rrggbb"`);
      const kind = kinds[0], color = isHex(o.color) ? o.color.toLowerCase() : null;
      if (kind === "sign") { const text = String(o.sign).trim(); if (!text) bad(`${n}: el letrero está vacío`); return { kind, text, color }; }
      if (kind === "what" && !KINDS[o.what]) bad(`${n}: what va ${Object.keys(KINDS).join(", ")}. Si no está, ármalo con parts`);
      if (kind === "photo" || kind === "model") { const f = String(o[kind]).replace(/^assets\//, ""); if (!(kind === "photo" ? /\.(png|jpe?g|webp)$/i : /\.glb$/i).test(f)) bad(`${n}: ${kind} va como ${kind === "photo" ? '"ref-1.jpg"' : '"silla.glb"'}`); else if (files && !files.includes(f)) bad(`${n}: falta assets/${f}`); return { kind, file: f, frame: o.frame !== false, turn: +o.turn || 0, name: String(o.name ?? (kind === "photo" ? "foto" : "objeto")), color }; }
      if (kind === "parts") { if (!Array.isArray(o.parts) || !o.parts.length || o.parts.length > 40) bad(`${n}: parts lleva de 1 a 40 piezas`); else o.parts.forEach((p, k) => { if (!PARTS.includes(p?.shape)) bad(`${n}, pieza ${k + 1}: shape va ${PARTS.join(", ")}`); if (!nums(p?.size, 3) || p.size.some((v) => v <= 0)) bad(`${n}, pieza ${k + 1}: size va [ancho, alto, fondo]`); if (p?.at != null && !nums(p.at, 3)) bad(`${n}, pieza ${k + 1}: at va [x, y, z]`); if (p?.turn != null && !nums(p.turn, 3)) bad(`${n}, pieza ${k + 1}: turn va [x, y, z] en grados`); if (p?.color != null && !isHex(p.color)) bad(`${n}, pieza ${k + 1}: color va como "#rrggbb"`); }); return { kind, parts: o.parts, name: String(o.name ?? "objeto"), color }; }
      return { kind, what: o.what, name: KINDS[o.what], color };
    }).filter(Boolean);
    const signs = all.filter((x) => x.kind === "sign"), objects = all.filter((x) => x.kind !== "sign");
    if (!objects.length) bad(`${who}: falta el objeto principal (what, photo, model o parts): es lo que dice de qué trata el negocio`);
    if (objects.length > 2) bad(`${who}: máximo 2 objetos; lo demás va en letreros`); if (signs.length > 5) bad(`${who}: máximo 5 letreros`);
    // Acomodo dentro del celular: los objetos sobre el piso de la pantalla, los letreros en renglones arriba
    const FLOOR = -2.05, ROOF = 2.1, big = signs.length >= 4 ? 1.36 : signs.length === 0 ? 2.5 : signs.length <= 2 ? 1.95 : 1.78, two = objects.length > 1;
    objects.forEach((o, i) => { o.high = two ? min(big, 1.6) : big; o.room = two ? 1.42 : 2.75; o.x = two ? [-0.74, 0.74][i] : 0; o.y = signs.length ? FLOOR : FLOOR + (two ? 0.9 : 0.55); o.color ??= o.what === "hueso" || o.what === "diente" ? CREAM : PAL.extra; });
    const zone = ROOF - (FLOOR + (two ? min(big, 1.6) : big) + 0.03), pitch = signs.length ? min(signs.length === 1 ? 1 : 0.8, zone / signs.length) : 0, h = pitch - 0.02, top = ROOF - (zone - pitch * signs.length) / 2 - pitch / 2;
    signs.forEach((o, i) => {
      const full = h * 0.76, w = wide(o.text), em = min(full, 3.42 / w); o.h = h; o.em = em; o.w = max(1.15, w * em + 0.34); o.y = top - i * pitch; o.x = (signs.length === 1 ? 0 : [-1, 1, -1, 1, -1][i]) * cl(1.4 - o.w / 2, 0, 0.45); o.tilt = [0.07, -0.05, 0.04, -0.04, 0.05][i] * min(1, 2 / o.w); o.color ??= CYCLE[i % CYCLE.length]; o.ink = inkOn(o.color);
      if (contrast(o.color, st.colors.sky) < 1.35 && dist(o.color, st.colors.sky) < 90) warn(`el letrero «${o.text}» es casi del color del espacio; con otro color se distingue mejor`);
      if (em < 0.255) bad(`${who}: el letrero «${o.text}» es muy largo; que quede en unas ${floor(([...o.text].length * em) / 0.255)} letras`); else if ([...o.text].length > 12 && em < 0.3) warn(`el letrero «${o.text}» sale chico; más corto se lee mejor`);
    });
    return all;
  }

  function plan() {
    const D = G.FILM_DATA || {}, V = D.voice || {}, say = (s) => { const v = V[s.voice ?? s.id]; return v ? v.seconds : 0; }, half = (x) => ceil(x * 2 - 1e-6) / 2;
    if (st.scenes.length !== 4 || TYPES.some((k, i) => st.scenes[i]?.type !== k)) { bad(`las escenas van en este orden, una de cada una: ${TYPES.join(", ")}`); return { problems: st.problems, warnings: st.warnings, scenes: [], seconds: 0 }; }
    const [hook, drop, lit, end] = st.scenes, C = st.colors;
    hook.lines = rowsOf(hook, "lines", 4, true); drop.title = rowsOf(drop, "title", 2, true); lit.title = rowsOf(lit, "title", 2, false); end.title = rowsOf(end, "title", 2, true);
    const px = { hook: fit(hook, "lines", hook.lines, hook.lines.length > 3 ? 108 : 118, 72, 760), drop: fit(drop, "title", drop.title, 92, 60), lit: fit(lit, "title", lit.title, 92, 60), end: fit(end, "title", end.title, 92, 60), button: 46 };
    const button = String(end.button ?? "").trim(); if (!button) bad(`scene("${end.id}"): falta button (la dirección o la acción)`); else px.button = fit(end, "button", [button], 46, 30, 690);
    if (contrast(C.sky, CREAM) < 4) bad(`colors: sky ${C.sky} es muy claro; los títulos van en crema encima. Usa uno más oscuro`);
    const things = thingsOf(drop, D.files);
    st.scenes.forEach((s) => s.voice && !V[s.voice] && bad(`scene("${s.id}"): voice nombra "${s.voice}", que no está en lines.json`));

    // Tiempos: el gancho se queda lo que tarda en leerse; cada cosa baja en su turno; desde que se pinta, todo cae en el golpe (120 por minuto)
    const words = hook.lines.join(" ").split(/\s+/).length, HOOK = max(2.2, min(4.2, 0.3 * words + 0.7), say(hook) + 0.65), IN = HOOK, FALL = 0.95, n = things.length;
    const free = max(0, say(drop) + 0.9 - (1.35 + 1.45 + 1.25 * (n - 2) + 1.5)), gap = min(2.2, 1.25 + free / max(1, n - 1)), drops = things.map((_, i) => IN + 1.35 + (i ? 1.45 - 1.25 + gap * i : 0));
    const COLOR = max(drops[n - 1] + 1.5, IN + 0.9 + say(drop)), CTA = COLOR + half(max(4, say(lit) + 0.9, Number(lit.seconds) || 0)), END = CTA + half(max(4, say(end) + 0.8)), seconds = round((END + 1) * 30) / 30;
    if (seconds > 32) warn(`dura ${round(seconds)} s; este estilo va mejor entre 16 y 26 s`);
    const starts = [0, IN, COLOR, CTA], voiceAt = [0.35, IN + 0.7, COLOR + 0.4, CTA + 0.4];
    const scenes = st.scenes.map((s, i) => ({ id: s.id, type: s.type, label: String(s.label || { gancho: "Portada", baja: "Yivi baja las cosas", color: "Se pinta", cierre: "Cierre" }[s.type]), start: starts[i], next: starts[i + 1] ?? seconds, voice: V[s.voice ?? s.id] ? (s.voice ?? s.id) : null, voiceAt: voiceAt[i] }));
    return { shape: "vertical", shapes: ["vertical"], width: W, height: H, seconds, mood: st.video.mood || "playful", problems: st.problems, warnings: st.warnings, colors: C, px, things, scenes, buttonInk: inkOn(C.button),
      text: { hook: hook.lines, drop: drop.title, lit: lit.title, end: end.title, button }, T: { HOOK, IN, FALL, drops, COLOR, CTA, END } };
  }

  // ================= build: las cosas, de plastilina. Base en y = 0; el tamaño lo pone el acomodo =================
  function makers(T) {
    const mat = (c, o = {}) => new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.1, ...o });
    const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); p.add(o); return o; };
    const plate = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
    const thick = (s, d, b = 0.06) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 14 }), slab = (w, h, r, d) => thick(plate(w, h, r), d);
    const RB = (w, h, d, r) => new T.RoundedBoxGeometry(w, h, d, 5, min(r, w / 2.01, h / 2.01, d / 2.01)), cyl = (a, b, h, n = 40, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open), ball = (r) => new T.SphereGeometry(r, 36, 26), torus = (r, k, arc = PI * 2) => new T.TorusGeometry(r, k, 14, 44, arc);
    const lathe = (pts) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 52), path = (d) => { const s = new T.Shape(); d.forEach(([k, ...a]) => s[{ M: "moveTo", L: "lineTo", C: "bezierCurveTo", Q: "quadraticCurveTo" }[k]](...a)); return s; };
    const make = {
      taza(g, c, k) { const m = mat(k.cream); m.side = T.DoubleSide; mesh(lathe([[0, 0], [0.7, 0], [0.82, 0.1], [0.86, 1.5], [0.8, 1.56], [0.74, 1.5], [0.72, 0.3], [0, 0.26]]), m, g); mesh(torus(0.43, 0.13), m, g, 0.95, 0.8); const s = mesh(new T.CircleGeometry(0.75, 40), mat("#6b3f2a"), g, 0, 1.34); s.rotation.x = -PI / 2; mesh(cyl(0.865, 0.85, 0.42, 56, true), mat(c), g, 0, 0.78); g.userData.cx = 0; },
      botella(g, c, k) { mesh(lathe([[0, 0], [0.4, 0], [0.46, 0.06], [0.46, 1.0], [0.4, 1.18], [0.18, 1.36], [0.16, 1.62], [0, 1.62]]), mat(c), g); mesh(cyl(0.21, 0.21, 0.2), mat(k.cream), g, 0, 1.68); mesh(cyl(0.47, 0.47, 0.46, 52, true), mat(k.cream), g, 0, 0.56); },
      bolsa(g, c, k) { mesh(RB(1.3, 1.45, 0.62, 0.09), mat(c), g, 0, 0.725); for (const z of [0.2, -0.2]) mesh(torus(0.28, 0.05, PI), mat(k.dark), g, 0, 1.42, z); mesh(new T.CircleGeometry(0.34, 40), mat(k.cream), g, 0, 0.72, 0.318); },
      caja(g, c, k) { mesh(RB(1.6, 1.15, 1.1, 0.07), mat(c), g, 0, 0.575); mesh(RB(0.3, 1.17, 1.12, 0.03), mat(k.light), g, 0, 0.575); mesh(RB(0.44, 0.26, 0.02, 0.01), mat(k.cream), g, 0.5, 0.3, 0.555); },
      regalo(g, c, k) { const r = mat(k.cream); mesh(RB(1.3, 1.0, 1.1, 0.07), mat(c), g, 0, 0.5); mesh(RB(1.44, 0.3, 1.24, 0.07), mat(k.light), g, 0, 1.1); mesh(RB(0.26, 1.28, 1.27, 0.03), r, g, 0, 0.63); for (const s of [-1, 1]) { const b = mesh(torus(0.22, 0.075), r, g, s * 0.24, 1.42); b.rotation.z = s * 0.5; b.scale.set(1.15, 0.8, 1); } mesh(ball(0.12), r, g, 0, 1.32); },
      maceta(g, c, k) { mesh(cyl(0.52, 0.38, 0.62), mat(c), g, 0, 0.31); mesh(cyl(0.58, 0.58, 0.16), mat(k.light), g, 0, 0.68); const l = mat("#62b87a"), d = mat("#4a9d66"); [[0, 1.25, 0, 0.42, l], [0.36, 1.02, 0.12, 0.3, d], [-0.37, 1.05, 0.05, 0.31, d], [0.14, 1.52, -0.05, 0.25, d], [-0.2, 1.48, 0.1, 0.24, l]].forEach(([x, y, z, r, m]) => mesh(ball(r), m, g, x, y, z)); },
      libro(g, c, k) { mesh(RB(1.2, 1.6, 0.36, 0.05), mat(c), g, 0, 0.8); mesh(RB(1.12, 1.5, 0.26, 0.02), mat(k.cream), g, 0.08, 0.8); mesh(RB(0.74, 0.13, 0.02, 0.01), mat(k.cream), g, 0, 1.18, 0.185); mesh(RB(0.5, 0.1, 0.02, 0.01), mat(k.light), g, 0, 0.98, 0.185); },
      pastel(g, c, k) { mesh(cyl(0.95, 0.95, 0.08, 56), mat(k.cream), g, 0, 0.04); mesh(cyl(0.8, 0.8, 0.55, 56), mat(c), g, 0, 0.35); mesh(cyl(0.82, 0.82, 0.13, 56), mat(k.cream), g, 0, 0.64); mesh(cyl(0.52, 0.52, 0.42, 48), mat(k.light), g, 0, 0.9); mesh(cyl(0.54, 0.54, 0.1, 48), mat(k.cream), g, 0, 1.12); mesh(cyl(0.05, 0.05, 0.32, 16), mat("#87d8c8"), g, 0, 1.32); const f = mesh(ball(0.08), mat("#ffc861"), g, 0, 1.54); f.scale.y = 1.5; },
      pesa(g, c, k) { const b = mesh(cyl(0.09, 0.09, 1.5, 24), mat("#5a5c72"), g, 0, 0.62); b.rotation.z = PI / 2; [[0.52, 0.62, 0.22, c], [0.76, 0.46, 0.18, k.dark]].forEach(([x, r, w, q]) => [-1, 1].forEach((s) => { const p = mesh(cyl(r, r, w, 44), mat(q), g, s * x, 0.62); p.rotation.z = PI / 2; })); },
      pelota(g, c, k) { mesh(ball(0.8), mat(c), g, 0, 0.8); const m = mat(k.cream); [[0, 0], [PI / 2, 0], [0, PI / 2]].forEach(([x, y]) => { const r = mesh(torus(0.785, 0.035), m, g, 0, 0.8); r.rotation.set(x, y, 0); }); },
      casa(g, c, k) { mesh(RB(1.4, 0.95, 1.1, 0.05), mat(k.cream), g, 0, 0.475); const r = mesh(thick(path([["M", -0.88, 0], ["L", 0.88, 0], ["L", 0, 0.68], ["L", -0.88, 0]]), 1.16, 0.05), mat(c), g, 0, 0.98, -0.58); r.castShadow = true; mesh(RB(0.32, 0.56, 0.05, 0.02), mat(k.dark), g, -0.26, 0.28, 0.55); mesh(RB(0.34, 0.32, 0.05, 0.02), mat("#8cc8f0"), g, 0.34, 0.52, 0.55); },
      corazon(g, c) { mesh(thick(path([["M", 0, 0.05], ["C", -0.35, 0.35, -0.85, 0.65, -0.85, 1.1], ["C", -0.85, 1.6, -0.2, 1.7, 0, 1.25], ["C", 0.2, 1.7, 0.85, 1.6, 0.85, 1.1], ["C", 0.85, 0.65, 0.35, 0.35, 0, 0.05]]), 0.3, 0.12), mat(c), g, 0, 0.1, -0.15); },
      estrella(g, c) { const p = Array.from({ length: 11 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, r = i % 2 ? 0.42 : 0.86; return [i ? "L" : "M", cos(a) * r, sin(a) * r]; }); mesh(thick(path(p), 0.24, 0.1), mat(c), g, 0, 0.82, -0.12); },
      hueso(g, c) { const m = mat(c), b = mesh(cyl(0.2, 0.2, 1.1, 28), m, g, 0, 0.5); b.rotation.z = PI / 2; [-1, 1].forEach((s) => [-1, 1].forEach((v) => mesh(ball(0.29), m, g, s * 0.62, 0.5 + v * 0.21))); },
      diente(g, c) { const m = mat(c); mesh(RB(1.1, 0.85, 0.8, 0.32), m, g, 0, 1.1); [-1, 1].forEach((s) => { mesh(ball(0.32), m, g, s * 0.26, 1.42); const r = mesh(lathe([[0, 0], [0.12, 0.03], [0.24, 0.5], [0.27, 0.95], [0, 1.0]]), m, g, s * 0.27, 0.02); r.rotation.z = s * -0.08; }); },
      camara(g, c, k) { mesh(RB(1.7, 1.05, 0.55, 0.13), mat(c), g, 0, 0.56); mesh(RB(0.6, 0.25, 0.42, 0.06), mat(k.dark), g, 0, 1.13); [[0.42, 0.34, k.cream, 0.36], [0.33, 0.36, INK, 0.4], [0.15, 0.38, "#8cc8f0", 0.44]].forEach(([r, d, q, z]) => { const l = mesh(cyl(r, r, d, 44), mat(q), g, 0, 0.56, z); l.rotation.x = PI / 2; }); mesh(cyl(0.1, 0.1, 0.1, 24), mat(k.cream), g, 0.62, 1.12); },
      llave(g, c) { const m = mat(c), r = mesh(torus(0.36, 0.13), m, g, 0, 1.28); r.scale.z = 1.1; mesh(RB(0.22, 1.0, 0.2, 0.06), m, g, 0, 0.5); mesh(RB(0.36, 0.16, 0.2, 0.05), m, g, 0.22, 0.12); mesh(RB(0.28, 0.16, 0.2, 0.05), m, g, 0.18, 0.4); },
      playera(g, c, k) { mesh(thick(path([["M", -0.5, 0], ["L", 0.5, 0], ["L", 0.5, 0.9], ["L", 0.74, 0.72], ["L", 0.98, 1.04], ["L", 0.46, 1.46], ["L", 0.24, 1.46], ["Q", 0, 1.2, -0.24, 1.46], ["L", -0.46, 1.46], ["L", -0.98, 1.04], ["L", -0.74, 0.72], ["L", -0.5, 0.9], ["L", -0.5, 0]]), 0.2, 0.07), mat(c), g, 0, 0.07, -0.1); mesh(new T.CircleGeometry(0.24, 36), mat(k.cream), g, 0, 0.8, 0.178); },
    };
    // Piezas sueltas: con ellas se arma lo que no está en la lista. size = [ancho, alto, fondo]; at = dónde queda su centro
    const piece = (g, p, c) => { const [w, h, d] = p.size, o = mesh(p.shape === "caja" ? RB(w, h, d, min(w, h, d) * 0.16) : p.shape === "bola" ? ball(0.5) : p.shape === "cilindro" ? cyl(0.5, 0.5, 1) : p.shape === "cono" ? cyl(0.001, 0.5, 1) : torus(0.4, 0.1), mat(p.color ?? c), g, ...(p.at ?? [0, h / 2, 0])); if (p.shape !== "caja") o.scale.set(w, h, p.shape === "aro" ? d / 0.2 : d); if (p.turn) o.rotation.set(...p.turn.map((v) => (v * PI) / 180)); };
    return { mat, mesh, slab, plate, make, piece };
  }

  // ================= paint: sólo navegador =================
  function finish() {
    const F = plan(); G.__film = F; if (typeof document === "undefined") return;
    const T = G.THREE, SC = G.SpringCurves, root = document.getElementById("root"), K = F.T, C = F.colors, { mat, mesh, slab, plate, make, piece } = makers(T);
    const gl = new T.WebGLRenderer({ canvas: document.getElementById("cv"), antialias: true, preserveDrawingBuffer: true });
    gl.setPixelRatio(1); gl.setSize(W, H, false); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, W / H, 0.1, 120), bg = new T.Color(); scene.background = bg;
    const sun = new T.DirectionalLight(0xffffff, 1.9); sun.position.set(-6, 14, 13); sun.target.position.set(0, 2, 0); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 5; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 10, bottom: -8, near: 1, far: 40 });
    scene.add(new T.HemisphereLight(0xffffff, 0xd9d4ff, 1.9), sun, sun.target);

    // Planeta con cráteres, estrellas y dos planetas al fondo
    const R = 13, planet = new T.Group(); planet.position.y = -R - 0.35; scene.add(planet); mesh(new T.SphereGeometry(R, 96, 64), mat(C.planet), planet);
    [[-0.2, 0.16, 0.9], [0.22, 0.2, 0.7], [0.02, 0.31, 1.1], [-0.34, 0.3, 0.6], [0.36, 0.34, 0.8], [0.13, 0.05, 0.45], [-0.09, 0.46, 0.7]].forEach(([a, b, r]) => {
      const g = new T.Group(), n = new T.Vector3(sin(a), cos(a) * cos(b), cos(a) * sin(b)).normalize(); g.position.copy(n).multiplyScalar(R - 0.02); g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n); planet.add(g);
      mesh(new T.TorusGeometry(r, r * 0.2, 12, 40), mat(mix(C.planet, "#ffffff", 0.25)), g); mesh(new T.CircleGeometry(r, 36), mat(mix(C.planet, "#4a3fb0", 0.28)), g, 0, 0, 0.05); });
    const NS = 90, stars = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: CREAM }), NS); stars.frustumCulled = false; scene.add(stars);
    const far1 = new T.Group(); scene.add(far1); mesh(new T.SphereGeometry(1.5, 40, 28), mat(C.extra), far1); { const r = mesh(new T.TorusGeometry(2.3, 0.17, 10, 64), mat(C.button), far1); r.rotation.x = 1.25; r.scale.z = 0.5; }
    const far2 = mesh(new T.SphereGeometry(0.8, 32, 24), mat(C.screen), scene);

    // Celular con el video de la persona
    const phone = new T.Group(), PW = 3.5, PH = 4.9, PS = 0.88; scene.add(phone);
    mesh(slab(PW, PH, 0.42, 0.24), mat("#23243a"), phone).position.z = -0.3;
    const GREY = ["#d9d5cf", "#cac6bf"], LIT = [C.screen, mix(C.screen, "#ffffff", 0.38)], face = (g, c) => { const o = mesh(g, mat(c), phone); o.castShadow = false; return o; };
    const scr = face(new T.ShapeGeometry(plate(PW - 0.22, PH - 0.22, 0.34), 10), GREY[0]); scr.material.emissiveIntensity = 0.22; scr.position.z = 0.04;
    const tone = face(new T.CircleGeometry(1.3, 48), GREY[1]); tone.position.set(0, -0.72, 0.05);
    mesh(slab(2.6, 0.07, 0.035, 0.02), mat(CREAM), phone, 0, -2.16, 0.06); const knob = mesh(new T.SphereGeometry(0.12, 20, 14), mat(CREAM), phone);

    // Letreros: placa con su texto, pintado al tamaño que midió el plan
    const PAINT = [], signOf = (o) => { const g = new T.Group(), c = document.createElement("canvas"), u = 1024 / (o.w * 0.94); c.width = 1024; c.height = round(o.h * 0.9 * u); const x = c.getContext("2d"), tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
      const paint = () => { x.fillStyle = o.color; x.fillRect(0, 0, c.width, c.height); x.fillStyle = o.ink; x.font = `800 ${o.em * u}px Poppins`; x.textAlign = "center"; x.textBaseline = "alphabetic"; const caps = o.text === o.text.toUpperCase(); x.fillText(o.text, c.width / 2, c.height / 2 + o.em * u * (caps ? 0.35 : 0.27), c.width * 0.98); tx.needsUpdate = true; }; paint(); PAINT.push(paint);
      mesh(slab(o.w, o.h, min(0.2, o.h * 0.3), 0.14), mat(o.color), g); const f = mesh(new T.PlaneGeometry(o.w * 0.94, o.h * 0.9), new T.MeshBasicMaterial({ map: tx }), g, 0, 0, 0.205); f.castShadow = f.receiveShadow = false; return g; };
    // Un objeto: cualquiera que sea su origen, queda parado en y = 0, centrado y del tamaño que le tocó
    const settle = (holder, body, o) => { const b = new T.Box3().setFromObject(body), s = b.getSize(new T.Vector3()), k = min(o.high / s.y, o.room / s.x), cx = body.userData.cx ?? (b.min.x + b.max.x) / 2; body.scale.multiplyScalar(k); body.position.set(-cx * k, -b.min.y * k, o.kind === "photo" ? 0 : (-(b.min.z + b.max.z) / 2) * k); holder.add(body); o.tall = s.y * k; };
    const loads = [], objectOf = (o) => { const holder = new T.Group(), body = new T.Group(), c = o.color, tints = { cream: contrast(c, CREAM) < 1.25 ? mix(CREAM, "#8483e0", 0.35) : CREAM, light: mix(c, "#ffffff", 0.32), dark: mix(c, INK, 0.45) }; o.tall = o.high;
      if (o.kind === "what") { if (o.what === "taza") tints.cream = CREAM; make[o.what](body, c, tints); settle(holder, body, o); }
      if (o.kind === "parts") { o.parts.forEach((p) => piece(body, p, c)); settle(holder, body, o); }
      if (o.kind === "photo") loads.push(new T.TextureLoader().loadAsync("assets/" + o.file).then((tx) => { tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const a = tx.image.width / tx.image.height, h = min(1, 1.6 / a), w = h * a; // la foto va completa, nunca recortada ni estirada
        if (o.frame) mesh(slab(w + 0.12, h + 0.12, 0.08, 0.06), mat(o.color === PAL.extra ? CREAM : o.color), body, 0, 0, -0.13); const p = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: !o.frame, alphaTest: o.frame ? 0 : 0.05 }), body); p.castShadow = p.receiveShadow = false; settle(holder, body, o); }));
      if (o.kind === "model") { const L = new T.GLTFLoader(); if (T.MeshoptDecoder) L.setMeshoptDecoder(T.MeshoptDecoder); loads.push(L.loadAsync("assets/" + o.file).then((m) => { m.scene.rotation.y = (o.turn * PI) / 180; m.scene.traverse((x) => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); body.add(m.scene); settle(holder, body, o); })); }
      return holder; };
    const items = F.things.map((o, i) => { const node = o.kind === "sign" ? signOf(o) : objectOf(o), inside = o.kind === "sign"; (inside ? phone : scene).add(node); return { o, i, node, inside, drop: K.drops[i] }; });

    // Rayo de la nave: sólido y parejo, nace de adentro de Yivi
    const beam = new T.Mesh(new T.CylinderGeometry(0.42, 1, 1, 48, 1, true), new T.MeshBasicMaterial({ color: 0xc9fff2, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false })); scene.add(beam);

    // Textos en el DOM: así se señalan y se cambian con doble clic
    const div = (id, cls, rows, size) => { const b = document.createElement("div"); b.id = id; b.className = "t " + cls; b.style.fontSize = size + "px"; rows.forEach((r) => { const d = document.createElement("div"); d.textContent = r; b.appendChild(d); }); root.appendChild(b); return b; };
    const yivi = document.createElement("div"); yivi.id = "yivi"; root.appendChild(yivi);
    const hook = div("gancho", "hook", F.text.hook, F.px.hook), titles = [["titulo", F.text.drop, F.px.drop, K.IN + 0.7, F.text.lit.length ? K.COLOR : K.CTA], ["titulo-color", F.text.lit, F.px.lit, K.COLOR, K.CTA], ["titulo-cierre", F.text.end, F.px.end, K.CTA, 1e9]].filter((x) => x[1].length).map(([id, rows, size, a, b]) => ({ el: div(id, "g", rows, size), a, b })), button = div("boton", "button", [F.text.button], F.px.button);
    const show = (el, on, css) => { el.style.visibility = on ? "visible" : "hidden"; if (on) el.style.transform = css; };

    // Cuadros clave de Yivi (x, y, giro) y de la cámara, a partir de los tiempos del plan
    const kf = (t, ks) => { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1], k = sm(at(t, a[0], b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); };
    const TOP = 5.97, FLY = [[0, 9, 7.2, -16], [K.IN, 9, 7.2, -16], [K.IN + 0.6, -0.25, TOP, 10], [K.IN + 0.9, 0, TOP, 0]];
    items.forEach(({ o, drop }, i) => { const x = cl(o.x, -0.6, 0.6), r = x ? sign(x) * 5 : 0; FLY.push([i ? drop : max(K.IN + 1.2, drop), x, TOP, r], [drop + K.FALL, x, TOP, r]); });
    FLY.push([K.COLOR - 0.15, 0, TOP, 0], [K.COLOR + 0.3, 0, 5.8, 0], [K.CTA - 0.1, 0, 5.8, 0], [K.CTA + 0.4, 0, 5.87, 0], [K.END + 9, 0, 5.87, 0]);
    const MOOD = [[0, "idle"], [K.IN + 0.6, "hello"], [K.drops[0] - 0.05, "working"], [K.COLOR, "dance"], [K.CTA, "hello"], [K.CTA + 2, "idle"], [K.END, "yes"]];
    const CAM = [[0, 0, 3.4, 30.1, 0, 3.35], [K.IN + 0.2, 0, 3.4, 27.6, 0, 3.35], [K.COLOR, 0, 3.3, 26.6, 0, 3.35], [K.CTA - 0.15, 0, 3.35, 26.8, 0, 3.35], [K.CTA + 0.5, 0, 3.0, 29, 0, 2.86], [K.END + 1.2, 0, 3.0, 28.6, 0, 2.86]];
    const M = new T.Matrix4(), Q = new T.Quaternion(), v = new T.Vector3(), S = new T.Vector3(), CA = new T.Color(), CB = new T.Color(), blend = (a, b, k, o) => o.copy(CA.set(a)).lerp(CB.set(b), k), night = mix("#0b1030", C.sky, 0.45);
    const beat = (t, a) => (t < K.COLOR + 0.5 || t >= K.END ? 0 : a * exp(-((t - K.COLOR) % 0.5) * 9)); // con la música, todo late en cada golpe
    let pose = null;

    function frame(t) {
      const [cx, cy, cz, lx, ly] = kf(t, CAM), lit = out(at(t, K.COLOR, 0.35)); cam.position.set(cx, cy, cz); cam.lookAt(lx, ly, 0); cam.updateMatrixWorld(); blend(night, C.sky, lit, bg);
      const calm = sm(at(t, 0.8, 0.5)); // las estrellas se apagan donde va el texto y detrás de Yivi
      for (let i = 0; i < NS; i++) { const z = -14 - 16 * rnd(i), y = 24 * rnd(i + 200) - 5, sx = (rnd(i + 90) - 0.5) * 30, p = v.set(sx, y, z).project(cam), hush = max((1 - calm) * (p.y > -0.2 && p.y < 0.4), calm * (p.y > 0.48 && p.y < 0.8), calm * (Math.abs(p.x) < 0.4 && p.y > 0 && p.y < 0.5)), s = (1 - hush) * (0.05 + 0.1 * rnd(i + 9)) * (0.75 + 0.25 * sin(t * 3 + i * 2)); stars.setMatrixAt(i, M.compose(v.set(sx, y, z), Q.identity(), S.setScalar(max(s, 1e-4)))); } stars.instanceMatrix.needsUpdate = true;
      const aside = 5 * (1 - sm(at(t, 0.7, 0.7))); far1.position.set(-6.2 - aside, 5.4 + 0.2 * sin(t), -14); far1.rotation.set(0.3, t * 0.2, 0.35); far2.position.set(5.4 + aside, 1.9 + 0.2 * sin(t * 1.2 + 1), -12); planet.rotation.z = 0.05 * sin(t * 0.25);

      // Celular: sube con el video gris; cada cosa que llega lo mece apenas
      const land = items.map((x) => t - x.drop - K.FALL), q = land.reduce((n, d) => n + ring(d, 0.018, 7, 18), 0) + ring(t - K.COLOR, 0.05, 6, 16) + beat(t, 0.014) + ring(t - K.END, 0.04, 6, 16);
      phone.position.set(0, lerp(-8, 2.62, back(at(t, 0.85, 0.75), 1.3)) + 0.05 * sin(t * 1.7), 0); phone.scale.set(PS * (1 + q), PS * (1 - q), PS); phone.rotation.set(-0.03, 0.04 * sin(t * 0.9), 0);
      [scr, tone].forEach((o, i) => { blend(GREY[i], LIT[i], lit, o.material.color); o.material.emissive.copy(o.material.color); }); knob.position.set(-1.3 + 2.6 * cl(at(t, K.COLOR, F.seconds - K.COLOR - 1)), -2.13, 0.12);

      // Yivi y lo que baja: sale chiquito de la nave, crece y se posa. El rayo llega justo hasta la cosa
      const [yx, yy, yr] = kf(t, FLY), yp = yy + (t > K.IN + 0.6 ? 0.06 * sin(t * 2.3) : 0), top = yp - 0.35; let foot = top, on = 0, wideBeam = 1.45;
      items.forEach(({ o, i, node, inside, drop }) => { const u = at(t, drop, K.FALL), k = sm(u), d = land[i], sway = sin(cl(u) * PI) * sin(t * 5) * 0.12, w = beat(t, 0.03) + ring(t - K.END - i * 0.04, 0.1, 6, 16) + ring(d, inside ? 0.1 : 0.09, 7, 18) + ring(t - K.COLOR - i * 0.09, 0.14, 6, 16), z = lerp(0.12, 1, out(at(u, 0, 0.55)));
        node.visible = u > 0;
        if (inside) { node.position.set(lerp(yx / PS, o.x, k), lerp((top - phone.position.y) / PS, o.y, k), lerp(1.3, 0.1, sm(at(u, 0.8, 0.2)))); node.scale.setScalar(z * (1 + w * min(1, 2 / o.w))); node.rotation.z = o.tilt + sway; }
        else { const flat = o.kind === "photo"; node.position.set(lerp(yx, phone.position.x + o.x * PS, k), lerp(top - o.tall * 0.25, phone.position.y + o.y * PS, k), lerp(1.3, flat ? 0.55 : 1, k)); const s = z * PS; node.scale.set(s * (1 + w * 0.5), s * (1 - w), s * (1 + w * 0.5)); node.rotation.set(flat ? -0.03 : 0.16, flat ? (1 - k) * 0.6 + 0.05 * sin(t * 1.5) : -0.4 + (1 - k) * 2.2 + 0.1 * sin(t * 1.5), sway * 0.6); }
        if (u > 0 && u < 1.25) { on = min(1, u / 0.12) * (1 - sm(at(u, 1, 0.25))); if (!inside && o.room < 2) wideBeam = 0.95; foot = inside ? phone.position.y + (node.position.y - o.h * 0.55) * PS : node.position.y - 0.05; } });
      const len = max(0.01, (top - foot) * on); beam.visible = on > 0.01; beam.position.set(yx, top - len / 2, 1.2); beam.scale.set(lerp(0.7, wideBeam, cl(len / 4)), len, 0.8);
      gl.render(scene, cam);

      // Yivi va encima con su propio dibujo, donde lo pone la cámara
      let i = 0; while (i < MOOD.length - 1 && t >= MOOD[i + 1][0]) i++; const [since, mood] = MOOD[i], was = MOOD[max(0, i - 1)], age = (t - since) * (mood === "dance" ? 1.24 : 1), p = v.set(yx, yp, 0.9).project(cam), k = 22 / cam.position.distanceTo(S.set(yx, yp, 0.9)), x = (p.x * 0.5 + 0.5) * W, y = (0.5 - p.y * 0.5) * H, seen = t >= K.IN;
      const now = G.Ship.pose(mood, age); yivi.innerHTML = seen ? G.Ship.svg(age < 0.6 && was[1] !== mood ? G.Ship.blend(G.Ship.pose(was[1], t - was[0]), now, age) : now) : ""; show(yivi, seen, `translate(${x - 260}px, ${y - 260}px) rotate(${yr}deg) scale(${k})`); pose = seen ? { x, y, k } : null;

      // Textos: la portada sale completa desde el primer cuadro; luego sube a su lugar y le deja el centro al celular
      const up = back(at(t, 0.75, 0.55), 1.3), gone = inn(at(t, K.HOOK, 0.3)); show(hook, t < K.HOOK + 0.3, `translate(${-1200 * gone}px, ${420 * (1 - up)}px) rotate(${-12 * gone}deg) scale(${lerp(1.24, 0.8, up)})`);
      titles.forEach(({ el, a, b }) => { const o = inn(at(t, b - 0.24, 0.24)); show(el, t >= a && t < b, `translateY(${-500 * o}px) scale(${lerp(0.6, 1, SC.popRing(t - a, { amount: 0.4 })) })`); });
      const bt = K.CTA + 0.5, tap = 0.08 * exp(-(((t - K.END - 0.12) / 0.09) ** 2)); show(button, t >= bt, `scale(${lerp(0.6, 1, SC.popRing(t - bt, { amount: 0.4 })) * (1 + tap)})`);
    }

    // ---------- reloj: lo mueve la línea de tiempo de siempre (vista previa y render) ----------
    let want = 0, shown = -1, ok = false; const go = () => { const n = floor(want * 30 + 0.001); if (n !== shown) { frame(cl(want, 0, F.seconds)); shown = n; } };
    const ready = Promise.all([document.fonts.load("800 100px Poppins"), ...loads]).then(() => { PAINT.forEach((p) => p()); ok = true; shown = -1; go(); });
    ((G.__hf ??= {}).buildReady ??= {}).rayo = ready;
    G.addEventListener("hf-seek", (e) => { want = e.detail.time; go(); e.detail.waitUntil?.(ready); });
    const tl = gsap.timeline({ paused: true }), clock = { t: 0 }; tl.to(clock, { t: F.seconds, duration: F.seconds, ease: "none", onUpdate: () => { want = clock.t; go(); } }, 0); (G.__timelines ??= {}).main = tl; go();

    // ---------- señalar: qué hay en el cuadro y dónde, lo más chico primero ----------
    G.__hits = () => { if (!ok) return []; shown = -1; go(); const n = max(0, F.scenes.findIndex((s) => want < s.next)), sc = { n: n + 1, type: F.scenes[n].type }, list = [];
      const add = (kind, what, text, name, l, a, r, b) => { l = cl(l); r = cl(r); a = cl(a); b = cl(b); if (r - l > 0.01 && b - a > 0.005) list.push({ kind, what, text, name, rect: [l, a, r - l, b - a], scene: sc }); };
      const box = (kind, what, text, name, node) => { const b = new T.Box3().setFromObject(node), xs = [], ys = []; if (b.isEmpty()) return; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const p = v.set(x, y, z).project(cam); xs.push((p.x + 1) / 2); ys.push((1 - p.y) / 2); } add(kind, what, text, name, min(...xs), min(...ys), max(...xs), max(...ys)); };
      items.forEach(({ o, node }) => { if (!node.visible) return; if (o.kind === "sign") box("letrero", "letrero", o.text, `el letrero «${o.text}»`, node); else box("objeto", o.name, "", o.kind === "photo" ? "la foto" : o.name, node); });
      if (pose) add("personaje", "Yivi", "", "Yivi", (pose.x - 250 * pose.k) / W, (pose.y - 150 * pose.k) / H, (pose.x + 250 * pose.k) / W, (pose.y + 150 * pose.k) / H);
      if (phone.position.y > -6) box("celular", "celular", "", "el celular", phone); [[far1, "el planeta de atrás"], [far2, "el planeta chico"]].forEach(([o, name]) => box("planeta", "planeta", "", name, o));
      return list.sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]); };
  }
  G.Film = { plan, finish };
})(typeof window !== "undefined" ? window : globalThis);

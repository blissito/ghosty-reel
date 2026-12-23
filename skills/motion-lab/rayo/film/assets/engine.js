// rayo · motor de la plantilla «Yivi lo arma». No se edita: lo actualiza la casa (house.txt).
// Un taller: el mundo, la luz, los materiales, la letra, las curvas y Yivi son fijos; la historia se arma con escenas, en el orden y la cantidad
// que pida. Portada → de 1 a 6 escenas (baja + color: el celular que Yivi llena y se pinta · viaje: otro planeta · libre: la dibuja quien edita) → cierre.
// Cada escena vive en su propio mundo, a STEP de distancia del anterior; Yivi y la cámara viajan de uno a otro. Con las cuatro escenas de siempre sale
// el mismo video, cuadro por cuadro. Nació de «Yivi baja cada cosa con su rayo» (23-dic-2026).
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
  const TYPES = ["gancho", "baja", "color", "viaje", "libre", "cierre"], LAND = ["crateres", "bosque", "casas", "flores", "liso"], STEP = 34, BALL = 3.7, MOODS = ["playful", "warm", "urgent"];
  const KINDS = { taza: "taza", botella: "botella", bolsa: "bolsa", caja: "caja", regalo: "regalo", maceta: "maceta", libro: "libro", pastel: "pastel", pesa: "pesa", pelota: "pelota", casa: "casa", corazon: "corazón", estrella: "estrella", hueso: "hueso", diente: "diente", camara: "cámara", llave: "llave", playera: "playera", lentes: "lentes", ojo: "ojo" };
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

  // Lee una cosa y dice qué le falta; sirve igual para `things` y para h.thing() de una escena libre
  function thingOf(x, n, files) {
      const o = x && typeof x === "object" ? x : {}, kinds = ["sign", "what", "photo", "model", "parts"].filter((k) => o[k] != null);
      if (kinds.length !== 1) { bad(`${n}: lleva una sola de estas: sign (letrero), what (objeto), photo, model o parts`); return null; }
      if (o.color != null && !isHex(o.color)) bad(`${n}: color va como "#rrggbb"`);
      const kind = kinds[0], color = isHex(o.color) ? o.color.toLowerCase() : null;
      if (kind === "sign") { const text = String(o.sign).trim(); if (!text) bad(`${n}: el letrero está vacío`); return { kind, text, color }; }
      if (kind === "what" && !KINDS[o.what]) bad(`${n}: what va ${Object.keys(KINDS).join(", ")}. Si no está, ármalo con parts`);
      if (kind === "photo" || kind === "model") { const f = String(o[kind]).replace(/^assets\//, ""); if (!(kind === "photo" ? /\.(png|jpe?g|webp)$/i : /\.glb$/i).test(f)) bad(`${n}: ${kind} va como ${kind === "photo" ? '"ref-1.jpg"' : '"silla.glb"'}`); else if (files && !files.includes(f)) bad(`${n}: falta assets/${f}`); return { kind, file: f, frame: o.frame !== false, turn: +o.turn || 0, name: String(o.name ?? (kind === "photo" ? "foto" : "objeto")), color }; }
      if (kind === "parts") { if (!Array.isArray(o.parts) || !o.parts.length || o.parts.length > 40) bad(`${n}: parts lleva de 1 a 40 piezas`); else o.parts.forEach((p, k) => { if (!PARTS.includes(p?.shape)) bad(`${n}, pieza ${k + 1}: shape va ${PARTS.join(", ")}`); if (!nums(p?.size, 3) || p.size.some((v) => v <= 0)) bad(`${n}, pieza ${k + 1}: size va [ancho, alto, fondo]`); if (p?.at != null && !nums(p.at, 3)) bad(`${n}, pieza ${k + 1}: at va [x, y, z]`); if (p?.turn != null && !nums(p.turn, 3)) bad(`${n}, pieza ${k + 1}: turn va [x, y, z] en grados`); if (p?.color != null && !isHex(p.color)) bad(`${n}, pieza ${k + 1}: color va como "#rrggbb"`); }); return { kind, parts: o.parts, name: String(o.name ?? "objeto"), color }; }
      return { kind, what: o.what, name: KINDS[o.what], color };
  }
  // Un letrero suelto: su letra y su placa salen del texto y del ancho que le toca
  const sizeSign = (o, h, room) => { const w = wide(o.text); o.em = min(h * 0.76, room / w); o.h = min(h, o.em / 0.7); o.w = max(1.15, w * o.em + 0.34); o.color ??= CREAM; o.ink = inkOn(o.color); return o; };

  // viaje: lo que hay en un planeta. Los objetos van parados en fila; los letreros flotan encima
  function planetOf(s, i, files) {
    const who = `scene("${s.id}")`, list = s.things == null ? [] : Array.isArray(s.things) ? s.things : (bad(`${who}: things va como lista`), []), all = list.map((x, k) => { const o = thingOf(x, `${who}, cosa ${k + 1}`, files); return o && { ...o, beam: x.beam === true }; }).filter(Boolean);
    const objects = all.filter((x) => x.kind !== "sign"), signs = all.filter((x) => x.kind === "sign"), n = objects.length, high = [0, 2.9, 2.1, 1.65][n] ?? 1.6;
    if (n > 3) bad(`${who}: máximo 3 objetos por planeta; reparte lo demás en otro viaje`); if (signs.length > 2) bad(`${who}: máximo 2 letreros por planeta`);
    objects.forEach((o, k) => { o.high = signs.length > 1 ? min(high, 2.1) : high; o.room = [0, 3.8, 2.5, 1.9][n] ?? 1.6; o.x = n === 1 ? 0 : n === 2 ? [-1.45, 1.45][k] : [-2.2, 0, 2.2][k]; o.y = Math.sqrt(BALL * BALL - (o.x * 0.92) ** 2) - BALL - 0.08; o.lean = -o.x * 0.09; o.color ??= o.what === "hueso" || o.what === "diente" ? CREAM : CYCLE[(k + i + 2) % CYCLE.length]; });
    signs.forEach((o, k) => { sizeSign(o, 0.8, 5.4); if (o.em < 0.32) bad(`${who}: el letrero «${o.text}» es muy largo; máximo unas 20 letras`); o.x = 0; o.y = 4.05 - k * 0.92; o.tilt = [0.05, -0.04][k]; });
    return all;
  }

  function thingsOf(s, files) {
    const list = Array.isArray(s.things) ? s.things : [], who = `scene("${s.id}")`;
    if (list.length < 2 || list.length > 7) bad(`${who}: things lleva de 2 a 7 cosas (hoy ${list.length})`);
    const all = list.map((x, i) => thingOf(x, `${who}, cosa ${i + 1}`, files)).filter(Boolean);
    const signs = all.filter((x) => x.kind === "sign"), objects = all.filter((x) => x.kind !== "sign");
    if (!objects.length) bad(`${who}: falta el objeto principal (what, photo, model o parts): es lo que dice de qué trata el negocio`);
    if (objects.length > 2) bad(`${who}: máximo 2 objetos en el celular; lo demás va en letreros o en una escena "viaje"`); if (signs.length > 5) bad(`${who}: máximo 5 letreros`);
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
    const types = st.scenes.map((s) => s.type), mid = st.scenes.slice(1, -1), C = st.colors, stop = () => ({ problems: st.problems, warnings: st.warnings, scenes: [], seconds: 0 }), one = (k) => types.filter((x) => x === k).length > 1;
    if (types[0] !== "gancho" || types.at(-1) !== "cierre" || one("gancho") || one("cierre")) bad("la primera escena es la portada (gancho) y la última el cierre, una de cada una; en medio van las que pida la historia");
    if (types.length > 2 ? mid.length > 6 : true) bad(`entre la portada y el cierre van de 1 a 6 escenas (hoy ${max(0, mid.length)}): viaje, libre, o baja seguida de color`);
    if (one("baja") || one("color")) bad("baja y color van una sola vez: es un solo celular; para lo demás usa viaje o libre");
    types.forEach((k, i) => { if (k === "baja" && types[i + 1] !== "color") bad("después de baja va color: es cuando el celular se pinta"); if (k === "color" && types[i - 1] !== "baja") bad("color va justo después de baja"); });
    if (st.problems.length) return stop();
    const hook = st.scenes[0], end = st.scenes.at(-1), drop = st.scenes.find((s) => s.type === "baja"), px = { button: 46 };
    hook.lines = rowsOf(hook, "lines", 4, true); px.hook = fit(hook, "lines", hook.lines, hook.lines.length > 3 ? 108 : 118, 72, 760);
    st.scenes.slice(1).forEach((s) => { s.title = rowsOf(s, "title", 2, s.type !== "color" && s.type !== "libre"); s.px = fit(s, "title", s.title, 92, 60); });
    const button = String(end.button ?? "").trim(); if (!button) bad(`scene("${end.id}"): falta button (la dirección o la acción)`); else px.button = fit(end, "button", [button], 46, 30, 690);
    if (contrast(C.sky, CREAM) < 4) bad(`colors: sky ${C.sky} es muy claro; los títulos van en crema encima. Usa uno más oscuro`);
    const things = drop ? thingsOf(drop, D.files) : [];
    st.scenes.forEach((s) => s.voice && !V[s.voice] && bad(`scene("${s.id}"): voice nombra "${s.voice}", que no está en lines.json`));
    // Un mundo por escena; baja y color comparten el del celular
    const worlds = [], skies = [C.sky, mix(C.sky, "#5a1846", 0.45), mix(C.sky, "#0b4a50", 0.5), mix(C.sky, "#3b2a10", 0.45)], balls = [C.planet, C.extra, C.screen, C.button];
    mid.forEach((s) => { const who = `scene("${s.id}")`, i = worlds.length; if (s.type === "color") { s.world = i - 1; return; } s.world = i; if (s.type === "baja") return void worlds.push({ kind: "phone", sky: C.sky });
      for (const k of ["sky", "planet"]) if (s[k] != null && s[k] !== false && !isHex(s[k])) bad(`${who}: ${k} va como "#rrggbb"`); if (s.land != null && !LAND.includes(s.land)) bad(`${who}: land va ${LAND.join(", ")}`);
      const sky = isHex(s.sky) ? s.sky.toLowerCase() : skies[i % 4]; if (contrast(sky, CREAM) < 4) bad(`${who}: sky ${sky} es muy claro; los títulos van en crema encima. Usa uno más oscuro`);
      if (s.type === "libre") { if (typeof s.make !== "function" || typeof s.draw !== "function") bad(`${who}: libre lleva make(h) y draw(t, s, h)`); if (s.seconds != null && !(s.seconds >= 2 && s.seconds <= 12)) bad(`${who}: seconds va de 2 a 12`); }
      worlds.push({ kind: s.type, id: s.id, sky, planet: s.type === "libre" && !isHex(s.planet) ? null : isHex(s.planet) ? s.planet.toLowerCase() : balls[i % 4], land: s.land ?? (i % 2 ? "flores" : "crateres"), ring: s.ring === true, things: s.type === "viaje" ? planetOf(s, i, D.files) : [] }); });
    end.world = worlds.length - 1; if (st.problems.length) return stop();

    // Tiempos: el gancho se queda lo que tarda en leerse. Desde BED (cuando el celular se pinta o Yivi llega al primer planeta) todo cae en el golpe (120 por minuto)
    const words = hook.lines.join(" ").split(/\s+/).length, HOOK = max(2.2, min(4.2, 0.3 * words + 0.7), say(hook) + 0.65), IN = HOOK, FALL = 0.95, starts = [0]; let now = HOOK, BED = null, drops = [], PHONE = null, COLOR = null;
    st.scenes.slice(1).forEach((s) => { starts.push(now); let long;
      if (s.type === "baja") { const n = things.length, free = max(0, say(s) + 0.9 - (1.35 + 1.45 + 1.25 * (n - 2) + 1.5)), gap = min(2.2, 1.25 + free / max(1, n - 1)); PHONE = now; drops = things.map((_, i) => now + 1.35 + (i ? 1.45 - 1.25 + gap * i : 0)); long = max(drops[n - 1] + 1.5, now + 0.9 + say(s)) - now; if (BED != null) long = half(long); COLOR = now + long; BED ??= COLOR; }
      else if (s.type === "color") long = half(max(4, say(s) + 0.9, Number(s.seconds) || 0));
      else if (s.type === "cierre") long = half(max(4, say(s) + 0.8));
      else { const w = worlds[s.world]; BED ??= now + 1; let at = now + 1.15; w.things.forEach((o) => { o.drop = at; at += o.beam ? 1.2 : 0.4; }); long = half(max(s.type === "libre" ? 3 : 3.5, at - now + (w.things.at(-1)?.beam ? 1.3 : 1.7), say(s) + 1.3, Number(s.seconds) || (s.type === "libre" ? 4 : 0))); }
      now += long; });
    const CTA = starts.at(-1), END = now, seconds = round((END + 1) * 30) / 30;
    if (seconds > 32) warn(`dura ${round(seconds)} s; este estilo va mejor entre 16 y 26 s`);
    const LABEL = { gancho: "Portada", baja: "Yivi baja las cosas", color: "Se pinta", viaje: "Otro planeta", libre: "Escena", cierre: "Cierre" };
    const scenes = st.scenes.map((s, i) => ({ id: s.id, type: s.type, label: String(s.label || LABEL[s.type]), start: starts[i], next: starts[i + 1] ?? seconds, world: s.world ?? 0, title: s.title ?? [], px: s.px, voice: V[s.voice ?? s.id] ? (s.voice ?? s.id) : null, voiceAt: starts[i] + ({ gancho: 0.35, baja: 0.7, viaje: 0.7, libre: 0.7 }[s.type] ?? 0.4) }));
    scenes.forEach((s) => { if (s.type !== "gancho" && s.type !== "cierre" && s.type !== "color") { worlds[s.world].from = s.start; } }); worlds.forEach((w, i) => { w.to = worlds[i + 1]?.from ?? 1e9; });
    const flat = worlds.flatMap((w) => w.things ?? []), notes = [drops.map((d) => d + FALL - 0.01), ...worlds.filter((w) => w.things?.length).map((w) => w.things.map((o) => o.drop + (o.beam ? FALL - 0.01 : 0.08)))].filter((x) => x.length);
    return { shape: "vertical", shapes: ["vertical"], width: W, height: H, seconds, mood: st.video.mood || "playful", problems: st.problems, warnings: st.warnings, colors: C, px, things, worlds, scenes, count: things.length + flat.length, buttonInk: inkOn(C.button), free: mid.some((s) => s.type === "libre"),
      text: { hook: hook.lines, button }, sound: { bedAt: BED, hello: IN + 0.7, beams: [...(drops.length ? [drops[0]] : []), ...flat.filter((o) => o.beam).slice(0, 1).map((o) => o.drop)].map((d) => d + 0.05), notes, trips: worlds.slice(1).map((w) => w.from - 0.1) }, T: { HOOK, IN, FALL, drops, PHONE, COLOR, CTA, END, BED } };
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
      lentes(g, c, k) { const m = mat(c), glass = mat("#bfe6ff", { transparent: true, opacity: 0.32, depthWrite: false }); [-1, 1].forEach((s) => { mesh(torus(0.46, 0.085), m, g, s * 0.55, 0.55); mesh(new T.CircleGeometry(0.46, 44), glass, g, s * 0.55, 0.55, 0.02).castShadow = false; const f = mesh(RB(0.1, 0.32, 0.01, 0.004), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75 }), g, s * 0.55 - 0.2, 0.68, 0.05); f.rotation.z = -0.6; f.castShadow = false; mesh(RB(0.1, 0.11, 1.05, 0.04), m, g, s * 1.05, 0.68, -0.5); }); const b = mesh(torus(0.13, 0.06, PI), m, g, 0, 0.58); b.scale.set(1, 0.9, 1); },
      ojo(g, c) { mesh(ball(0.8), mat(CREAM), g, 0, 0.8); [[0.44, c, 0.36], [0.24, INK, -0.02]].forEach(([q, col, z]) => { const d = mesh(ball(q), mat(col), g, 0, 0.8, 0.8 - q * z); d.scale.z = 0.55; }); mesh(ball(0.085), mat("#ffffff"), g, 0.13, 0.95, 0.91); },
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

  // ================= kit: cosas y mundos. Corre igual en el navegador y en el ensayo de --check (sin pantalla) =================
  function kit(T, F) {
    const M3 = makers(T), { mat, mesh, slab, make, piece } = M3, SC = G.SpringCurves, C = F.colors, live = typeof document !== "undefined", PAINT = [], loads = [];
    // Letreros: placa con su texto, pintado al tamaño que midió el plan
    const signOf = (o) => { const g = new T.Group(); if (!live) { mesh(slab(o.w, o.h, min(0.2, o.h * 0.3), 0.14), mat(o.color), g); return g; } const c = document.createElement("canvas"), u = 1024 / (o.w * 0.94); c.width = 1024; c.height = round(o.h * 0.9 * u); const x = c.getContext("2d"), tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
      const paint = () => { x.fillStyle = o.color; x.fillRect(0, 0, c.width, c.height); x.fillStyle = o.ink; x.font = `800 ${o.em * u}px Poppins`; x.textAlign = "center"; x.textBaseline = "alphabetic"; const caps = o.text === o.text.toUpperCase(); x.fillText(o.text, c.width / 2, c.height / 2 + o.em * u * (caps ? 0.35 : 0.27), c.width * 0.98); tx.needsUpdate = true; }; paint(); PAINT.push(paint);
      mesh(slab(o.w, o.h, min(0.2, o.h * 0.3), 0.14), mat(o.color), g); const f = mesh(new T.PlaneGeometry(o.w * 0.94, o.h * 0.9), new T.MeshBasicMaterial({ map: tx }), g, 0, 0, 0.205); f.castShadow = f.receiveShadow = false; return g; };
    // Un objeto: cualquiera que sea su origen, queda parado en y = 0, centrado y del tamaño que le tocó
    const settle = (holder, body, o) => { const b = new T.Box3().setFromObject(body), s = b.getSize(new T.Vector3()), k = min(o.high / s.y, o.room / s.x), cx = body.userData.cx ?? (b.min.x + b.max.x) / 2; body.scale.multiplyScalar(k); body.position.set(-cx * k, -b.min.y * k, o.kind === "photo" ? 0 : (-(b.min.z + b.max.z) / 2) * k); holder.add(body); o.tall = s.y * k; };
    const objectOf = (o) => { const holder = new T.Group(), body = new T.Group(), c = o.color, tints = { cream: contrast(c, CREAM) < 1.25 ? mix(CREAM, "#8483e0", 0.35) : CREAM, light: mix(c, "#ffffff", 0.32), dark: mix(c, INK, 0.45) }; o.tall = o.high;
      if (o.kind === "what") { if (o.what === "taza") tints.cream = CREAM; make[o.what](body, c, tints); settle(holder, body, o); }
      if (o.kind === "parts") { o.parts.forEach((p) => piece(body, p, c)); settle(holder, body, o); }
      if (!live && (o.kind === "photo" || o.kind === "model")) { mesh(new T.BoxGeometry(1, 1, 0.1), mat(CREAM), body); settle(holder, body, o); return holder; } if (o.kind === "photo") loads.push(new T.TextureLoader().loadAsync("assets/" + o.file).then((tx) => { tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const a = tx.image.width / tx.image.height, h = min(1, 1.6 / a), w = h * a; // la foto va completa, nunca recortada ni estirada
        if (o.frame) mesh(slab(w + 0.12, h + 0.12, 0.08, 0.06), mat(o.color === PAL.extra ? CREAM : o.color), body, 0, 0, -0.13); const p = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: !o.frame, alphaTest: o.frame ? 0 : 0.05 }), body); p.castShadow = p.receiveShadow = false; settle(holder, body, o); }));
      if (o.kind === "model") { const L = new T.GLTFLoader(); if (T.MeshoptDecoder) L.setMeshoptDecoder(T.MeshoptDecoder); loads.push(L.loadAsync("assets/" + o.file).then((m) => { m.scene.rotation.y = (o.turn * PI) / 180; m.scene.traverse((x) => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); body.add(m.scene); settle(holder, body, o); })); }
      return holder; };
    const nodeOf = (o) => (o.kind === "sign" ? signOf(o) : objectOf(o));
    // Un planeta chico, entero a cuadro, con lo que crece en él. Su punto más alto queda en y = 0
    const ballOf = (w, i, g) => { const p = new T.Group(); p.position.y = -BALL; g.add(p); mesh(new T.SphereGeometry(BALL, 72, 48), mat(w.planet), p); const hop = [], grow = (a, b, s, fill) => { const n = new T.Vector3(sin(a) * cos(b), cos(a) * cos(b), sin(b)), q = new T.Group(); q.position.copy(n).multiplyScalar(BALL - 0.03); q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n); q.scale.setScalar(s); p.add(q); fill(q); hop.push([q, n.multiplyScalar(BALL - 0.03).clone(), a]); };
      if (w.ring) { const r = mesh(new T.TorusGeometry(BALL * 1.36, 0.3, 14, 96), mat(mix(w.planet, "#ffffff", 0.45)), p); r.rotation.set(1.36, 0.3, 0); r.scale.z = 0.35; }
      const SPOT = [[-0.62, 0.3], [0.66, 0.22], [-1.0, 0.1], [1.05, 0.34], [-0.36, 0.72], [0.4, 0.8], [0.02, 0.98], [-0.8, 0.72], [0.84, 0.78], [-1.3, 0.5], [1.36, 0.6], [-0.75, -0.15], [0.8, -0.2]];
      if (w.land !== "liso") SPOT.forEach(([a, b], j) => { const z = rnd(i * 31 + j), s = 0.8 + 0.45 * z;
        if (w.land === "crateres") grow(a, b, s * (j < 7 ? 1 : 0.8), (q) => { const r = mesh(new T.TorusGeometry(0.36, 0.09, 10, 32), mat(mix(w.planet, "#ffffff", 0.25)), q); r.rotation.x = PI / 2; const f = mesh(new T.CircleGeometry(0.36, 28), mat(mix(w.planet, "#2a2360", 0.3)), q, 0, 0.03); f.rotation.x = -PI / 2; });
        if (w.land === "bosque") grow(a, b, s, (q) => { mesh(new T.CylinderGeometry(0.07, 0.09, 0.36, 12), mat("#8a5a3c"), q, 0, 0.15); if (j % 2) mesh(new T.ConeGeometry(0.33, 0.85, 26), mat("#2f8a63"), q, 0, 0.72); else mesh(new T.SphereGeometry(0.36, 22, 16), mat("#8fd694"), q, 0, 0.62); });
        if (w.land === "casas") grow(a, b, s * (j % 3 ? 0.62 : 0.95), (q) => { if (j % 3) { const c = CYCLE[j % 5] === CREAM ? "#8cc8f0" : CYCLE[j % 5]; make.casa(q, c, { cream: CREAM, dark: mix(c, INK, 0.45) }); } else { mesh(new T.CylinderGeometry(0.06, 0.08, 0.36, 12), mat("#8a5a3c"), q, 0, 0.15); mesh(new T.SphereGeometry(0.32, 22, 16), mat("#8fd694"), q, 0, 0.58); } });
        if (w.land === "flores") grow(a, b, s, (q) => { mesh(new T.CylinderGeometry(0.03, 0.03, 0.42, 8), mat("#4a9d66"), q, 0, 0.2); const c = CYCLE[(j + 1) % 5]; for (let n = 0; n < 5; n++) mesh(new T.SphereGeometry(0.12, 16, 12), mat(c), q, cos((n * PI * 2) / 5) * 0.15, 0.46 + sin((n * PI * 2) / 5) * 0.15, 0); mesh(new T.SphereGeometry(0.09, 14, 10), mat(c === "#ffc861" ? "#ff8d7a" : "#ffc861"), q, 0, 0.46, 0.08); }); });
      return { p, hop }; };
    // Lo que recibe una escena libre: h. Con esto sale con la misma luz, material y curvas que las demás
    const helper = (w, g) => { const say = {}, group = (p = g) => { const q = new T.Group(); p.add(q); return q; };
      return { T, g, color: { ...C, cream: CREAM, ink: INK }, mat, mix, sin, cos, PI, lerp, rnd, say, group,
        ease: (t, a = 0, d = 0.5) => sm(at(t, a, d)), pop: (t, a = 0, amount = 0.5) => (t < a ? 0 : SC.popRing(t - a, { amount })), drop: (t, a = 0, amount = 0.4) => (t < a ? 0 : SC.dropSettle(t - a, { amount })), hit: (t, a = 0, amount = 1) => (t < a ? 0 : SC.hitRecoil(t - a, { amount })), hang: (t, a = 0, dur = 0.93) => (t < a || t > a + dur ? 0 : SC.hangArc(t - a, { dur })), beat: (t) => exp(-(((t % 0.5) + 0.5) % 0.5) * 9),
        part: (shape, o = {}, p = g) => { if (!PARTS.includes(shape)) throw new Error(`h.part: shape va ${PARTS.join(", ")}`); if (!nums(o.size, 3)) throw new Error("h.part: size va [ancho, alto, fondo]"); const q = group(p); piece(q, { shape, size: o.size, at: [0, 0, 0], turn: o.turn }, o.color ?? C.extra); q.position.set(...(o.at ?? [0, 0, 0])); return q; },
        thing: (x, { high = 2, room = 4, at: put = [0, 0, 0] } = {}, p = g) => { const n = st.problems.length, o = thingOf(x, "h.thing", (G.FILM_DATA || {}).files); if (st.problems.length > n) throw new Error(st.problems.splice(n).join("; ")); if (o.kind === "sign") sizeSign(o, high, room); else { o.high = high; o.room = room; o.color ??= PAL.extra; } const q = group(p); q.add(nodeOf(o)); q.position.set(...put); return q; },
        yivi: (x, y, tilt = 0, mood = null) => { say.yivi = [x, y, tilt]; say.mood = mood; }, cam: (x, y, z = 27, look = y) => { say.cam = [x, y, z, x, look]; } }; };
    return { ...M3, SC, PAINT, loads, nodeOf, ballOf, helper };
  }

  // Ensayo de las escenas libres: corre make y draw en node con three de verdad y dice qué truena o qué queda fuera de cuadro
  function rehearse() {
    const F = plan(), T = G.THREE; if (F.problems.length || !F.free) return F; const X = kit(T, F), cam = new T.PerspectiveCamera(30, W / H, 0.1, 120);
    F.worlds.forEach((w, i) => { if (w.kind !== "libre") return; const s = st.scenes.find((q) => q.id === w.id), sc = F.scenes.find((q) => q.id === w.id), g = new T.Group(), h = X.helper(w, g), long = min(sc.next, F.seconds) - sc.start - 1; if (w.planet) X.ballOf(w, i, new T.Group()); let state, seen = 0, moved = false, last = "", away = 0, over = 0, first = null; const v = new T.Vector3(), v2 = new T.Vector3();
      try { state = s.make(h); if (!g.children.length) bad(`scene("${w.id}"): make no puso nada; usa h.part, h.thing o h.g.add`); for (let k = 0; k <= 36; k++) { const t = (long * k) / 36; h.say.yivi = h.say.cam = null; s.draw(t, state, h); if (h.say.yivi && !nums(h.say.yivi, 3)) throw new Error("h.yivi(x, y, giro) lleva números"); if (h.say.cam && !nums(h.say.cam, 5)) throw new Error("h.cam(x, y, distancia) lleva números"); const [cx, cy, cz, lx, ly] = h.say.cam ?? [0, 3.4, 27.6, 0, 3.35]; cam.position.set(cx, cy, cz); cam.lookAt(lx, ly, 0); cam.updateMatrixWorld(); g.updateMatrixWorld(true); let on = 0, sum = 0, hide = false;
        g.traverse((o) => { if (!o.isMesh) return; let q = o, vis = true; while (q) { vis &&= q.visible; q = q.parent; } o.getWorldPosition(v); if (![v.x, v.y, v.z].every(Number.isFinite)) throw new Error(`en el segundo ${t.toFixed(1)} una pieza quedó sin posición (NaN)`); sum += v.x * 3 + v.y * 7 + v.z + o.getWorldScale(new T.Vector3()).x * 11; const e = o.matrixWorld.elements, tw = e[1] * 5 + e[4] * 3 + e[8] * 2; sum += tw; const size = o.getWorldScale(new T.Vector3()).x; if (vis && size > 0.02 && sc.title.length && t > 0.1) { const b = new T.Box3().setFromObject(o), top = v2.set(v.x, b.max.y, v.z).project(cam).y, low = v2.set(v.x, b.min.y, v.z).project(cam).y; if (top > 0.57 && low < 0.76 && Math.abs(v2.x) < 1) hide = true; } v.project(cam); if (vis && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && o.getWorldScale(new T.Vector3()).x > 0.02) on++; });
        if (hide) { over++; first ??= t; } if (on) seen++; else away++; const key = sum.toFixed(2); if (k && key !== last) moved = true; last = key; }
        if (over * long > 14) bad(`scene("${w.id}"): en el segundo ${first.toFixed(1)} una pieza se queda sobre el título (de y 7.5 a 9). Si cae de arriba, que empiece en y 13; si no, déjala abajo de y 7`); if (away > 18) bad(`scene("${w.id}"): casi todo el tiempo no se ve nada; lo visible va de x −3.6 a 3.6 y de y −3 a 7.5`); if (!moved) bad(`scene("${w.id}"): nada se mueve; anima en draw con h.pop, h.drop, h.ease o h.hang`);
      } catch (e) { const m = String(e.stack || "").match(/film\.html:(\d+)/); bad(`${m ? `film.html:${m[1]}, ` : ""}scene("${w.id}"): ${e.message}`); } });
    return { ...F, problems: st.problems };
  }

  // ================= paint: sólo navegador =================
  function finish() {
    const F = plan(); G.__film = F; if (typeof document === "undefined") return;
    const T = G.THREE, root = document.getElementById("root"), K = F.T, C = F.colors, X = kit(T, F), { SC, PAINT, loads, nodeOf, mat, mesh, slab, plate } = X;
    const gl = new T.WebGLRenderer({ canvas: document.getElementById("cv"), antialias: true, preserveDrawingBuffer: true });
    gl.setPixelRatio(1); gl.setSize(W, H, false); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, W / H, 0.1, 120), bg = new T.Color(); scene.background = bg;
    const sun = new T.DirectionalLight(0xffffff, 1.9); sun.position.set(-6, 14, 13); sun.target.position.set(0, 2, 0); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 5; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 10, bottom: -8, near: 1, far: 40 });
    scene.add(new T.HemisphereLight(0xffffff, 0xd9d4ff, 1.9), sun, sun.target);

    // Planeta con cráteres, estrellas y dos planetas al fondo
    const homes = F.worlds.map((w, i) => { const g = new T.Group(); g.position.set(i * STEP, [0, 5, -3, 4, -4, 3][i % 6], 0); scene.add(g); return g; }), pi = F.worlds.findIndex((w) => w.kind === "phone"), base = pi < 0 ? new T.Group() : homes[pi];
    const R = 13, planet = new T.Group(); planet.position.y = -R - 0.35; base.add(planet); mesh(new T.SphereGeometry(R, 96, 64), mat(C.planet), planet);
    [[-0.2, 0.16, 0.9], [0.22, 0.2, 0.7], [0.02, 0.31, 1.1], [-0.34, 0.3, 0.6], [0.36, 0.34, 0.8], [0.13, 0.05, 0.45], [-0.09, 0.46, 0.7]].forEach(([a, b, r]) => {
      const g = new T.Group(), n = new T.Vector3(sin(a), cos(a) * cos(b), cos(a) * sin(b)).normalize(); g.position.copy(n).multiplyScalar(R - 0.02); g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n); planet.add(g);
      mesh(new T.TorusGeometry(r, r * 0.2, 12, 40), mat(mix(C.planet, "#ffffff", 0.25)), g); mesh(new T.CircleGeometry(r, 36), mat(mix(C.planet, "#4a3fb0", 0.28)), g, 0, 0, 0.05); });
    const NS = 90, stars = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: CREAM }), NS); stars.frustumCulled = false; scene.add(stars);
    const far1 = new T.Group(); scene.add(far1); mesh(new T.SphereGeometry(1.5, 40, 28), mat(C.extra), far1); { const r = mesh(new T.TorusGeometry(2.3, 0.17, 10, 64), mat(C.button), far1); r.rotation.x = 1.25; r.scale.z = 0.5; }
    const far2 = mesh(new T.SphereGeometry(0.8, 32, 24), mat(C.screen), scene);

    // Celular con el video de la persona
    const phone = new T.Group(), PW = 3.5, PH = 4.9, PS = 0.88, UP = pi > 0 ? K.PHONE - 1.2 : 0.85; base.add(phone);
    mesh(slab(PW, PH, 0.42, 0.24), mat("#23243a"), phone).position.z = -0.3;
    const GREY = ["#d9d5cf", "#cac6bf"], LIT = [C.screen, mix(C.screen, "#ffffff", 0.38)], face = (g, c) => { const o = mesh(g, mat(c), phone); o.castShadow = false; return o; };
    const scr = face(new T.ShapeGeometry(plate(PW - 0.22, PH - 0.22, 0.34), 10), GREY[0]); scr.material.emissiveIntensity = 0.22; scr.position.z = 0.04;
    const tone = face(new T.CircleGeometry(1.3, 48), GREY[1]); tone.position.set(0, -0.72, 0.05);
    mesh(slab(2.6, 0.07, 0.035, 0.02), mat(CREAM), phone, 0, -2.16, 0.06); const knob = mesh(new T.SphereGeometry(0.12, 20, 14), mat(CREAM), phone);

    const items = F.things.map((o, i) => { const node = nodeOf(o), inside = o.kind === "sign"; (inside ? phone : base).add(node); return { o, i, node, inside, drop: K.drops[i] }; });

    // Los demás mundos: el planeta con sus cosas, o lo que dibuje la escena libre
    const lands = F.worlds.map((w, i) => { if (w.kind === "phone") return null; const g = new T.Group(); homes[i].add(g); const ball = w.planet ? X.ballOf(w, i, g) : null, put = w.things.map((o) => { const node = nodeOf(o); g.add(node); return { o, node }; }); let own = null;
      if (w.kind === "libre") { const s = st.scenes.find((q) => q.id === w.id), box = new T.Group(); g.add(box); const h = X.helper(w, box); own = { s, h, state: s.make(h) }; } return { w, i, g, ball, put, own }; }).filter(Boolean);

    // Rayo de la nave: sólido y parejo, nace de adentro de Yivi
    const beam = new T.Mesh(new T.CylinderGeometry(0.42, 1, 1, 48, 1, true), new T.MeshBasicMaterial({ color: 0xc9fff2, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false })); scene.add(beam);

    // Textos en el DOM: así se señalan y se cambian con doble clic
    const div = (id, cls, rows, size) => { const b = document.createElement("div"); b.id = id; b.className = "t " + cls; b.style.fontSize = size + "px"; rows.forEach((r) => { const d = document.createElement("div"); d.textContent = r; b.appendChild(d); }); root.appendChild(b); return b; };
    const yivi = document.createElement("div"); yivi.id = "yivi"; root.appendChild(yivi);
    const TITLE = { baja: ["titulo", K.IN + 0.7 - K.HOOK], color: ["titulo-color", 0], cierre: ["titulo-cierre", 0] }, spoken = F.scenes.slice(1).filter((x) => x.title.length);
    const hook = div("gancho", "hook", F.text.hook, F.px.hook), titles = spoken.map((x) => { const [id, wait] = TITLE[x.type] ?? ["titulo-" + x.id, 0.7], n = F.scenes.indexOf(x), keep = F.scenes[n + 1]?.type === "color" && !F.scenes[n + 1].title.length; return { el: div(id, "g", x.title, x.px), a: x.start + wait, b: x.type === "cierre" ? 1e9 : keep ? F.scenes[n + 1].next : x.next }; }), button = div("boton", "button", [F.text.button], F.px.button);
    if (F.worlds.at(-1).kind !== "phone") button.style.top = "1452px"; // sobre el planeta, sin tapar lo que está parado en él
    const show = (el, on, css) => { el.style.visibility = on ? "visible" : "hidden"; if (on) el.style.transform = css; };

    // Cuadros clave de Yivi (x, y, giro) y de la cámara, a partir de los tiempos del plan
    const kf = (t, ks) => { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1], k = sm(at(t, a[0], b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); };
    const TOP = 5.97, FLY = [[0, 9, 7.2, -16], [K.IN, 9, 7.2, -16], [K.IN + 0.6, -0.25, TOP, 10], [K.IN + 0.9, 0, TOP, 0]], MOOD = [[0, "idle"], [K.IN + 0.6, "hello"]], CAM = [[0, 0, 3.4, 30.1, 0, 3.35], [K.IN + 0.2, 0, 3.4, 27.6, 0, 3.35]];
    F.scenes.slice(1).forEach((s, n) => { const a = s.start, b = s.next, prev = F.scenes[n], trip = s.world > prev.world, w = F.worlds[s.world];
      if (trip) { FLY.push([a - 0.12, 0, TOP, 0], [a + 0.35, 1.0, 5.2, 17], [a + 1.0, 0, TOP, -4], [a + 1.2, 0, TOP, 0]); MOOD.push([a - 0.1, "happy"], [a + 0.95, "hello"]); CAM.push([a - 0.12, ...CAM.at(-1).slice(1)], [a + 1.05, 0, 3.4, 28.2, 0, 3.3]); }
      if (s.type === "baja") { items.forEach(({ o, drop }, i) => { const x = cl(o.x, -0.6, 0.6), r = x ? sign(x) * 5 : 0; FLY.push([i ? drop : max(a + 1.2, drop), x, TOP, r], [drop + K.FALL, x, TOP, r]); }); MOOD.push([K.drops[0] - 0.05, "working"]); }
      if (s.type === "color") { FLY.push([a - 0.15, 0, TOP, 0], [a + 0.3, 0, 5.8, 0], [b - 0.1, 0, 5.8, 0]); MOOD.push([a, "dance"]); CAM.push([a, 0, 3.3, 26.6, 0, 3.35], [b - 0.15, 0, 3.35, 26.8, 0, 3.35]); }
      if (s.type === "viaje" || s.type === "libre") { let last = a + 1.2; w.things.filter((o) => o.beam).forEach((o) => { const x = o.kind === "sign" ? 0 : o.x; FLY.push([max(last, o.drop), x, TOP, x * 3], [o.drop + K.FALL, x, TOP, x * 3]); MOOD.push([o.drop - 0.02, "working"]); last = o.drop + K.FALL; }); const calm = w.things.length ? w.things.at(-1).drop + (w.things.at(-1).beam ? K.FALL : 0.5) : a + 1.6; if (calm < b - 0.4) MOOD.push([calm, n % 2 ? "happy" : "yes"]); FLY.push([max(last, calm) + 0.05, 0, TOP, 0]); CAM.push([b - 0.15, 0, 3.4, 26.9, 0, 3.3]); }
      if (s.type === "cierre") { FLY.push([a - 0.1, 0, FLY.at(-1)[2], 0], [a + 0.4, 0, 5.87, 0], [K.END + 9, 0, 5.87, 0]); MOOD.push([a, "hello"], [a + 2, "idle"], [K.END, "yes"]); CAM.push([a - 0.15, ...CAM.at(-1).slice(1)], [a + 0.5, 0, 3.0, 29, 0, 2.86], [K.END + 1.2, 0, 3.0, 28.6, 0, 2.86]); } });
    for (const list of [FLY, CAM]) for (let i = 1; i < list.length; i++) list[i][0] = max(list[i][0], list[i - 1][0]);
    // De un mundo a otro: Yivi y la cámara cruzan juntos; cada escena se mueve en sus propias coordenadas
    const TRIP = 1.15, whereAt = (t) => { let i = 0; while (i < F.worlds.length - 1 && t >= F.worlds[i + 1].from - 0.12) i++; const to = homes[i].position, from = homes[max(0, i - 1)].position, k = i ? sm(at(t, F.worlds[i].from - 0.12, TRIP)) : 1; return { i, k, x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k) }; };
    const M = new T.Matrix4(), Q = new T.Quaternion(), v = new T.Vector3(), S = new T.Vector3(), CA = new T.Color(), CB = new T.Color(), blend = (a, b, k, o) => o.copy(CA.set(a)).lerp(CB.set(b), k), night = mix("#0b1030", C.sky, 0.45);
    const beat = (t, a) => (K.COLOR == null || t < K.COLOR + 0.5 || t >= K.END ? 0 : a * exp(-((t - K.COLOR) % 0.5) * 9)); // con la música, todo late en cada golpe
    let pose = null;

    function frame(t) {
      const here = whereAt(t), OX = here.x, OY = here.y, cross = here.k < 1 ? sin(PI * here.k) : 0, lit = K.COLOR == null ? 0 : out(at(t, K.COLOR, 0.35)); let [cx, cy, cz, lx, ly] = kf(t, CAM), [yx, yy, yr] = kf(t, FLY), own = null; const own1 = (now, set, w) => now.map((v, i) => lerp(v, set[i] ?? v, w));
      // Escenas libres: draw corre desde que Yivi llega y puede llevar a Yivi y la cámara; al salir los devuelve
      lands.forEach((L) => { if (!L.own) return; const { s, h, state } = L.own, a = L.i ? L.w.from + 1 : K.IN + 0.6; h.say.yivi = h.say.cam = h.say.mood = null; s.draw(max(0, t - a), state, h); const stop = L.w.to < 1e9 ? L.w.to - 0.12 : K.CTA, w = L.i === here.i ? sm(at(t, a, 0.45)) * (1 - sm(at(t, stop - 0.4, 0.4))) : 0; if (w > 0) { if (h.say.yivi) [yx, yy, yr] = own1([yx, yy, yr], h.say.yivi, w); if (h.say.cam) [cx, cy, cz, lx, ly] = own1([cx, cy, cz, lx, ly], h.say.cam, w); if (h.say.mood && w > 0.5) own = h.say.mood; } });
      cz += 7 * cross; cam.position.set(cx + OX, cy + OY, cz); cam.lookAt(lx + OX, ly + OY, 0); cam.updateMatrixWorld(); sun.position.set(OX - 6, OY + 14, 13); sun.target.position.set(OX, OY + 2, 0);
      const skyAt = (i) => (F.worlds[i].kind === "phone" ? blend(night, C.sky, lit, new T.Color()) : new T.Color(F.worlds[i].sky)); if (here.k < 1) bg.copy(skyAt(here.i - 1)).lerp(skyAt(here.i), here.k); else bg.copy(skyAt(here.i)); homes.forEach((g, i) => { g.visible = i === here.i || (here.k < 1 && i === here.i - 1); });
      const calm = sm(at(t, 0.8, 0.5)); // las estrellas se apagan donde va el texto y detrás de Yivi
      for (let i = 0; i < NS; i++) { const z = -14 - 16 * rnd(i), y = 24 * rnd(i + 200) - 5, s0 = (rnd(i + 90) - 0.5) * 30 - OX * 0.45, sx = s0 - 30 * floor((s0 + 15) / 30) + OX, p = v.set(sx, y + OY, z).project(cam), hush = max((1 - calm) * (p.y > -0.2 && p.y < 0.4), calm * (p.y > 0.48 && p.y < 0.8), calm * (Math.abs(p.x) < 0.4 && p.y > 0 && p.y < 0.5)), s = (1 - hush) * (0.05 + 0.1 * rnd(i + 9)) * (0.75 + 0.25 * sin(t * 3 + i * 2)); S.setScalar(max(s, 1e-4)); S.x *= 1 + 16 * cross; stars.setMatrixAt(i, M.compose(v.set(sx, y + OY, z), Q.identity(), S)); } stars.instanceMatrix.needsUpdate = true;
      const aside = 5 * (1 - sm(at(t, 0.7, 0.7))); far1.position.set(OX - 6.2 - aside - 3 * sin(OX * 0.2), OY + 5.4 + 0.2 * sin(t), -14); far1.rotation.set(0.3, t * 0.2, 0.35); far2.position.set(OX + 5.4 + aside + 2 * sin(OX * 0.13), OY + 1.9 + 0.2 * sin(t * 1.2 + 1), -12); planet.rotation.z = 0.05 * sin(t * 0.25);

      // Celular: sube con el video gris; cada cosa que llega lo mece apenas
      const land = items.map((x) => t - x.drop - K.FALL), PAINTED = K.COLOR == null ? -1 : t - K.COLOR, q = land.reduce((n, d) => n + ring(d, 0.018, 7, 18), 0) + ring(PAINTED, 0.05, 6, 16) + beat(t, 0.014) + ring(t - K.END, 0.04, 6, 16);
      phone.position.set(0, lerp(-8, 2.62, back(at(t, UP, 0.75), 1.3)) + 0.05 * sin(t * 1.7), 0); phone.scale.set(PS * (1 + q), PS * (1 - q), PS); phone.rotation.set(-0.03, 0.04 * sin(t * 0.9), 0);
      [scr, tone].forEach((o, i) => { blend(GREY[i], LIT[i], lit, o.material.color); o.material.emissive.copy(o.material.color); }); knob.position.set(-1.3 + 2.6 * cl(at(t, K.COLOR, F.seconds - K.COLOR - 1)), -2.13, 0.12);

      // Yivi y lo que baja: sale chiquito de la nave, crece y se posa. El rayo llega justo hasta la cosa
      const yp = yy + (t > K.IN + 0.6 ? 0.06 * sin(t * 2.3) : 0), top = yp - 0.35; let foot = top, on = 0, wideBeam = 1.45;
      items.forEach(({ o, i, node, inside, drop }) => { const u = at(t, drop, K.FALL), k = sm(u), d = land[i], sway = sin(cl(u) * PI) * sin(t * 5) * 0.12, w = beat(t, 0.03) + ring(t - K.END - i * 0.04, 0.1, 6, 16) + ring(d, inside ? 0.1 : 0.09, 7, 18) + ring(PAINTED - i * 0.09, 0.14, 6, 16), z = lerp(0.12, 1, out(at(u, 0, 0.55)));
        node.visible = u > 0;
        if (inside) { node.position.set(lerp(yx / PS, o.x, k), lerp((top - phone.position.y) / PS, o.y, k), lerp(1.3, 0.1, sm(at(u, 0.8, 0.2)))); node.scale.setScalar(z * (1 + w * min(1, 2 / o.w))); node.rotation.z = o.tilt + sway; }
        else { const flat = o.kind === "photo"; node.position.set(lerp(yx, phone.position.x + o.x * PS, k), lerp(top - o.tall * 0.25, phone.position.y + o.y * PS, k), lerp(1.3, flat ? 0.55 : 1, k)); const s = z * PS; node.scale.set(s * (1 + w * 0.5), s * (1 - w), s * (1 + w * 0.5)); node.rotation.set(flat ? -0.03 : 0.16, flat ? (1 - k) * 0.6 + 0.05 * sin(t * 1.5) : -0.4 + (1 - k) * 2.2 + 0.1 * sin(t * 1.5), sway * 0.6); }
        if (u > 0 && u < 1.25) { on = min(1, u / 0.12) * (1 - sm(at(u, 1, 0.25))); if (!inside && o.room < 2) wideBeam = 0.95; foot = inside ? phone.position.y + (node.position.y - o.h * 0.55) * PS : node.position.y - 0.05; } });
      // Los demás mundos: el planeta llega, lo que vive en él brinca y las cosas brotan (o las baja Yivi)
      lands.forEach((L) => { if (!homes[L.i].visible) return; const { w, i } = L, a = i ? w.from + 1 : K.IN + 0.6, d = t - a, hopAt = i ? a : 1.35; L.g.position.y = i ? 0 : lerp(-11, 0, back(at(t, 0.85, 0.75), 1.3)); const throb = t > a + 0.5 && t < K.END ? 0.02 * exp(-(((t - K.BED) % 0.5 + 0.5) % 0.5) * 9) : 0;
        if (L.ball) { L.ball.p.rotation.z = 0.035 * sin(t * 0.7 + i); L.ball.hop.forEach(([q, n, ang], j) => { const u = at(t, hopAt + Math.abs(ang) * 0.12, 0.4), e = at(t, K.END + Math.abs(ang) * 0.12, 0.4), y = (u > 0 && u < 1 ? 4 * u * (1 - u) : 0) + (e > 0 && e < 1 ? 4 * e * (1 - e) : 0); q.position.copy(n).multiplyScalar(1 + 0.16 * y); }); }
        L.put.forEach(({ o, node }, j) => { const u = t - o.drop, isSign = o.kind === "sign", w2 = throb + ring(t - K.END - j * 0.05, 0.1, 6, 16), gx = o.x, gy = o.y + (isSign ? 0.07 * sin(t * 1.9 + j * 2) : 0); node.visible = u > 0; if (u <= 0) return;
          if (o.beam) { const p = at(u, 0, K.FALL), k = sm(p), z = lerp(0.12, 1, out(p / 0.55)), sq = w2 + ring(u - K.FALL, 0.1, 7, 18); node.position.set(lerp(yx, gx, k), lerp(top - (o.tall ?? 0.4) * 0.25, gy, k), lerp(1.3, 0, k)); node.scale.set(z * (1 + sq * 0.5), z * (1 - sq), z * (1 + sq * 0.5)); if (p < 1.25) { on = min(1, p / 0.12) * (1 - sm(at(p, 1, 0.25))); wideBeam = min(1.5, 0.4 + (o.room ?? o.w) * 0.3); foot = node.position.y - 0.05; } }
          else { const z = SC.popRing(u, { amount: 0.55 }); node.position.set(gx, gy, 0); node.scale.set(max(0.001, z * (1 + w2 * 0.5)), max(0.001, z * (1 - w2)), max(0.001, z * (1 + w2 * 0.5))); }
          if (isSign) node.rotation.set(0, 0, o.tilt); else node.rotation.set(0.1, (o.kind === "photo" ? 0 : -0.35) + 0.12 * sin(t * 1.4 + j), o.lean); }); });
      const len = max(0.01, (top - foot) * on); beam.visible = on > 0.01; beam.position.set(yx + OX, top - len / 2 + OY, 1.2); beam.scale.set(lerp(0.7, wideBeam, cl(len / 4)), len, 0.8);
      // Si la primera escena es libre, lo que espera arriba para caer no se asoma en la portada
      const early = t < K.IN + 0.6 && F.worlds[0].kind === "libre" ? lands[0].own.h.g.children.filter((o) => o.visible && o.position.y > 7) : []; early.forEach((o) => { o.visible = false; });
      gl.render(scene, cam); early.forEach((o) => { o.visible = true; });

      // Yivi va encima con su propio dibujo, donde lo pone la cámara
      let i = 0; while (i < MOOD.length - 1 && t >= MOOD[i + 1][0]) i++; let [since, mood] = MOOD[i]; const was = MOOD[max(0, i - 1)], age = (t - since) * (mood === "dance" ? 1.24 : 1), p = v.set(yx + OX, yp + OY, 0.9).project(cam), k = 22 / cam.position.distanceTo(S.set(yx + OX, yp + OY, 0.9)), x = (p.x * 0.5 + 0.5) * W, y = (0.5 - p.y * 0.5) * H, seen = t >= K.IN;
      if (own) mood = own; const now = G.Ship.pose(mood, age); yivi.innerHTML = seen ? G.Ship.svg(age < 0.6 && was[1] !== mood ? G.Ship.blend(G.Ship.pose(was[1], t - was[0]), now, age) : now) : ""; show(yivi, seen, `translate(${x - 260}px, ${y - 260}px) rotate(${yr}deg) scale(${k})`); pose = seen ? { x, y, k } : null;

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
      items.forEach(({ o, node }) => { if (!node.visible || !base.visible) return; if (o.kind === "sign") box("letrero", "letrero", o.text, `el letrero «${o.text}»`, node); else box("objeto", o.name, "", o.kind === "photo" ? "la foto" : o.name, node); });
      if (pose) add("personaje", "Yivi", "", "Yivi", (pose.x - 250 * pose.k) / W, (pose.y - 150 * pose.k) / H, (pose.x + 250 * pose.k) / W, (pose.y + 150 * pose.k) / H);
      lands.forEach((L) => { if (!homes[L.i].visible) return; L.put.forEach(({ o, node }) => { if (node.visible) box(o.kind === "sign" ? "letrero" : "objeto", o.kind === "sign" ? "letrero" : o.name, o.text ?? "", o.kind === "sign" ? `el letrero «${o.text}»` : o.kind === "photo" ? "la foto" : o.name, node); }); if (L.own) box("dibujo", "dibujo", "", "el dibujo", L.own.h.g); if (L.ball) box("planeta", "planeta", "", "este planeta", L.ball.p); });
      if (pi >= 0 && base.visible && phone.position.y > -6) box("celular", "celular", "", "el celular", phone); [[far1, "el planeta de atrás"], [far2, "el planeta chico"]].forEach(([o, name]) => box("planeta", "planeta", "", name, o));
      return list.sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]); };
  }
  G.Film = { plan, finish, rehearse };
})(typeof window !== "undefined" ? window : globalThis);

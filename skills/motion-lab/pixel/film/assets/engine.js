// pixel · motor. No se edita. Lo usan film.html (el guion) y tools/build.mjs (las cuentas, sin pantalla).
// Viene de la receta de la casa pixel-springs (short «Ghosty caza bugs»): spring, sprite, partículas, burst, crescent,
// ola noche → día y golpe compartido se quedan tal cual. Lo que era de esa marca (textos, tarjetas, utilería, héroe,
// colores) ahora es parámetro, y los tiempos se recorren solos cuando la voz o «extra» piden más espacio.
(function (G) {
  const problems = [], warnings = [], scenes = [];
  const C = { night: "#1c2138", day: "#f4dfbb", main: "#9a99ea", desk: "#c98849", ink: "#2b2540", link: "#4b47b8" };
  const CAST = { ghosty: true, tool: "wrench", hero: "wrench", enemy: "bug" }, PLACE = { title: "MI NEGOCIO", left: "mug", right: "plant" }, CUSTOM = {};
  let CARDS = null;
  // Los que descomponen el negocio: ya dibujados (chico y jefe). Uno propio va en sprites({ <nombre>: {...}, <nombre>Boss: {...} }).
  const ENEMY_KINDS = ["bug", "robot", "rat", "virus", "drop"];
  const W = 216, H = 384, TAU = Math.PI * 2, INK = "#211b38";
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), toHex = (a) => "#" + a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, k) => { const p = hx(a), q = hx(b); return toHex(p.map((v, i) => v + (q[i] - v) * k)); };
  const lum = (c) => { const [r, g, b] = hx(c).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const isHex = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

  // ───────── lo que escribe film.html ─────────
  G.colors = (o) => { for (const [k, v] of Object.entries(o || {})) { if (!(k in C)) problems.push(`colors: «${k}» no existe. Hay: ${Object.keys(C).join(", ")}`); else if (!isHex(v)) problems.push(`colors.${k}: «${v}» debe ser #rrggbb`); else C[k] = v; } return C; };
  G.cast = (o = {}) => { if (typeof o.ghosty !== "boolean") problems.push("cast: pon ghosty: true o false"); Object.assign(CAST, o); };
  G.place = (o = {}) => Object.assign(PLACE, o);
  G.cards = (list) => { CARDS = list; };
  G.sprites = (o = {}) => { for (const [k, v] of Object.entries(o)) CUSTOM[k] = v; };
  G.scene = (id, o) => { if (scenes.some((s) => s.id === id)) problems.push(`el id de escena "${id}" está repetido`); scenes.push({ id, o: o || {} }); };
  const VOICE = (G.FILM_DATA && G.FILM_DATA.voice) || {};
  // ───────── formato ─────────
  // El cuarto (216×384) es siempre el mismo; cada formato es un lienzo de pixeles más grande o más ancho que lo enmarca.
  // lx, ly: dónde cae el punto (0,0) del cuarto en el lienzo · k: pixeles de pantalla por pixel · head: la caja de los titulares
  // (en pixeles de pantalla) · fs: tamaño de letra contra el vertical · pl, pr: cuánto se abren a los lados las cosas del escritorio.
  const LAYOUTS = {
    vertical: { cw: 216, ch: 384, k: 5, lx: 0, ly: 0, head: { x: 60, y: 176, w: 960, h: 256 }, fs: 1, pl: 0, pr: 0 },
    square: { cw: 270, ch: 270, k: 4, lx: 27, ly: -35, head: { x: 60, y: 10, w: 960, h: 196 }, fs: .92, pl: -30, pr: 30 },
    wide: { cw: 480, ch: 270, k: 4, lx: 252, ly: -72, head: { x: 60, y: 180, w: 940, h: 600 }, fs: 1, pl: -244, pr: 0 },
  };
  let SHAPE = "vertical", shapeSet = false;
  G.format = (s) => { if (shapeSet) problems.push("format(...) va una sola vez"); shapeSet = true; if (!LAYOUTS[s]) problems.push(`format("${s}") no existe; usa "vertical", "square" o "wide"`); else SHAPE = s; };

  // ───────── letras 5×7 del lienzo ─────────
  const F = G.PX_FONT, ICONS = G.PX_ICONS;
  const MARKS = { "\u0301": [[2, -3], [3, -3], [1, -2], [2, -2]], "\u0303": [[1, -3], [2, -3], [4, -3], [0, -2], [2, -2], [3, -2]], "\u0308": [[1, -2], [3, -2]] };
  const glyphs = (s) => [...String(s).toUpperCase().normalize("NFD")].reduce((a, ch) => { if (MARKS[ch] && a.length) a[a.length - 1].m = ch; else a.push({ c: ch }); return a; }, []);
  const badChars = (s) => [...new Set(glyphs(s).filter((g) => !F[g.c] || (g.m && !MARKS[g.m])).map((g) => g.c))];
  const wide = (s, k = 1) => { const n = glyphs(s).length; return n ? n * 6 * k - k : 0; };

  // anchos de Pixelify Sans en negritas (unidades de 1000), medidos de la fuente: para saber sin navegador si un titular cabe
  const ADV = (() => { const ks = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ¿?¡!.,:;$%@#&()-+/*'\"áéíóúñÁÉÍÓÚÑüÜ_=<>", vs = [692,603,603,603,603,603,603,603,249,515,603,249,779,603,603,603,603,603,603,692,603,593,779,603,603,603,603,603,603,603,603,603,603,603,426,603,603,603,779,603,603,603,603,603,603,603,603,603,779,603,603,603,603,426,603,603,603,603,603,603,603,603,200,603,603,249,249,249,293,249,293,603,876,673,692,692,396,396,367,600,548,293,293,486,692,603,249,603,603,603,603,603,426,603,603,603,603,603,463,600,600,600]; const m = {}; [...ks].forEach((c, i) => (m[c] = vs[i])); return m; })();
  const textWidth = (s, px) => [...String(s)].reduce((a, c) => a + (ADV[c] ?? 640), 0) / 1000 * px;

  // ───────── el guion en el tiempo ─────────
  // Los segundos son los del short original (14 s). at() recorre lo que va después de cada pausa:
  // d0 alarga la portada (antes de que entre el héroe), d1 la reparación (en la tarjeta 2, con saltitos), d2 el día y d3 el cierre.
  function score(D, enter = -24) {
    const { d0 = 0, d1 = 0, d2 = 0, d3 = 0 } = D || {};
    const at = (x) => (x < 1.6 ? x : x < 5 ? x + d0 : x + d0 + d1);
    const BITE = { a: .35, b: .75, c: 1.15 }, HIT = { a: at(2.95), b: at(4.2), c: at(7.02) }, FIX = { a: at(3.1), b: at(4.32), c: at(7.16) };
    const fixAt = at(2.05), dayAt = at(7.34), ctaAt = at(10.1) + d2, END = +(ctaAt + 3.9 + d3).toFixed(3);
    // pies del héroe: [t0, t1, x0, y0, x1, y1, altura del arco, curva]
    const MOVES = [[1.7, 2.3, enter, 128, 38, 150, 16], [2.84, 2.95, 38, 150, 45, 150, 0], [3.4, 4.2, 45, 150, 160, 166, 42], [4.2, 4.95, 160, 166, 146, 196, 34],
      [5.72, 6.4, 146, 196, 108, 152, 14, "rise"], [6.82, 7.02, 108, 152, 108, 192, 0, "drop"], [7.1, 7.95, 108, 192, 108, 250, 44]].map(([a, b, ...r]) => [at(a), at(b), ...r]);
    const body = [[2.3, -5], [2.84, 3], [3.28, -3], [3.4, 7], [4.2, 7], [4.95, -5], [5.55, -4], [5.72, 8], [6.82, 6], [7.02, -7], [7.95, -5]].map(([t, v]) => [at(t), v]);
    const cardA = [[BITE.a, 45], [at(2.3), 85], [HIT.a, 30], [at(3.4), 60], [FIX.a, -55]], cardB = [[BITE.b, 45], [HIT.b, 120], [at(4.95), 60], [at(5.72), 50]], cardC = [[BITE.c, 60], [HIT.c, 230], [at(7.95), 45]];
    const cues = [], cue = (t, s, g = 1, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });
    const lands = [[at(2.3), 38, 150], [at(4.95), 146, 196], [at(7.95), 108, 250]], dirs = [], happy = [[at(8), ctaAt + .3]];
    const hop = (t0, dur, x, y, h, card) => { MOVES.push([t0, t0 + dur, x, y, x, y, h]); body.push([t0 - .1, -3], [t0, 6], [t0 + dur, -4]); card.push([t0 + dur, 25]); cue(t0, "hop", .4); cue(t0 + dur, "thump", .55); lands.push([t0 + dur, x, y]); };
    // con d1, el héroe espera en la tarjeta 2 dando saltitos (nunca quieto)
    if (d1 > .5) for (let t = 5 + d0 + .3, k = 0; t + .4 <= 5 + d0 + d1 - .1; t += .9, k++) hop(t, .36, 146, 196, k % 2 ? 11 : 17, cardB);
    // día y cierre: saltos, doble salto y pasitos de lado hasta el final, con huecos de menos de 1 s
    const TAIL = [["hop", 22, .4, 0], ["hop", 14, .35, .1], ["step", -16, .42, .75], ["hop", 20, .4, .7], ["step", 16, .42, .75], ["hop", 18, .4, .7]];
    for (let t = at(8.9), x = 108, i = 0; ; i++) {
      const [kind, v, dur, gap] = TAIL[i % TAIL.length], t0 = t + (i ? (i % TAIL.length ? gap : .75) : 0);
      if (t0 + dur > END - .25) break;
      if (kind === "hop") { hop(t0, dur, x, 250, v, cardC); happy.push([t0 - .1, t0 + dur + .35]); }
      else { MOVES.push([t0, t0 + dur, x, 250, x + v, 250, 9]); dirs.push([t0, v < 0 ? -1 : 1]); body.push([t0 - .08, -3], [t0, 4], [t0 + dur, -3]); cardC.push([t0 + dur, 14]); cue(t0, "hop", .3); cue(t0 + dur, "thump", .45); lands.push([t0 + dur, x + v, 250]); x += v; }
      t = t0 + dur;
    }
    MOVES.sort((a, b) => a[0] - b[0]);
    const blinks = [at(2.5), at(5.3)]; for (let b = ctaAt + .9; b < END - .2; b += 2.1) if (!happy.some(([a, z]) => b >= a && b < z)) blinks.push(b);
    // efectos: la misma coreografía, en sonido
    [BITE.a, BITE.b, BITE.c].forEach((t) => cue(t, "glitch"));
    cue(at(1.75), "enter", .5, -.4); lands.slice(0, 3).forEach(([t]) => cue(t, "thump", .8)); [3.4, 5.72, 7.1].forEach((t) => cue(at(t), "hop", .4));
    cue(at(2.87), "slice"); cue(at(3.95), "swing", .6, .3); [[HIT.a, 1], [HIT.b, 1.1], [HIT.c, 1.7]].forEach(([t, p]) => { cue(t, "hit", Math.min(1.1, p * .8), 0); cues[cues.length - 1].pow = p; cue(t, "ring", .8); });
    cue(at(3.42), "debris", .5, .4); cue(at(5.1), "growl"); for (let k = 0; k < 5; k++) cue(at(6.05) + k * .12, "spin", .35 + k * .07); cue(at(6.8), "drop"); cue(HIT.c, "rumble");
    [[FIX.a, 1, .9], [FIX.b, 1.122, .9], [at(7.2), 1.335, 1.1], [ctaAt, 1.335, .7]].forEach(([t, r, g]) => { cue(t, "fixed", g); cues[cues.length - 1].r = r; });
    return { at, BITE, HIT, FIX, MOVES, body, cardA, cardB, cardC, lands, dirs, happy, blinks, cues, fixAt, dayAt, ctaAt, END, music: { minorUntil: at(7.5), hush: [at(6.45), at(7.5)] } };
  }

  // ───────── revisión del guion y cuentas (sin pantalla) ─────────
  const TYPES = ["portada", "arregla", "dia", "cierre"], SIZE = { portada: 92, arregla: 92, dia: 78, cierre: 66 };
  // ¿El héroe es un personaje (perro, gato…)? Un dibujo propio de más de 12 renglones va de pie como Ghosty y lleva
  // su herramienta flotando (cast.tool); uno chato es un objeto con ojos que salta y gira.
  const isChar = () => !CAST.ghosty && !!CUSTOM[CAST.hero] && (Array.isArray(CUSTOM[CAST.hero]) ? CUSTOM[CAST.hero] : CUSTOM[CAST.hero].rows || []).length > 12;
  const look = (name, kind) => CUSTOM[name] || (kind === "tool" ? G.PX_TOOLS[name] : kind === "prop" ? G.PX_PROPS[name] : ICONS[name]);
  let PLAN = null;
  function checkSprite(name, kind, maxW, maxH, where) {
    const S = look(name, kind), list = Object.keys(kind === "tool" ? G.PX_TOOLS : kind === "prop" ? G.PX_PROPS : ICONS).join(", ");
    if (!S) return problems.push(`${where}: «${name}» no existe. Hay: ${list}, o dibújalo en sprites({...})`);
    if (S === "code") return; const rows = Array.isArray(S) ? S : S.rows;
    if (!Array.isArray(rows) || !rows.length || rows.some((r) => typeof r !== "string" || r.length !== rows[0].length)) return problems.push(`sprites.${name}: rows deben ser renglones del mismo largo`);
    if (rows[0].length > maxW || rows.length > maxH) problems.push(`${where}: «${name}» mide ${rows[0].length}×${rows.length}; máximo ${maxW}×${maxH}`);
    if (!Array.isArray(S)) for (const r of rows) for (const ch of r) if (ch !== "." && !isHex(S.colors && S.colors[ch])) return problems.push(`sprites.${name}: la letra «${ch}» no tiene color #rrggbb en colors`);
  }
  function plan() {
    if (PLAN) return PLAN;
    // escenas: las cuatro, en orden
    const got = scenes.map((s) => s.o.type); if (got.join() !== TYPES.join()) problems.push(`van 4 escenas en este orden: ${TYPES.map((t) => `type: "${t}"`).join(", ")} (hay: ${got.join(", ") || "ninguna"})`);
    const D = {}, keys = { portada: "d0", arregla: "d1", dia: "d2", cierre: "d3" }, room = { portada: 2.05, arregla: 5.29, dia: 2.76, cierre: 3.9 }, lead = { portada: .2, arregla: .15, dia: .15, cierre: .15 };
    for (const s of scenes) {
      const o = s.o, T = o.type, fail = (m) => problems.push(`escena "${s.id}": ${m}`); if (!TYPES.includes(T)) { fail(`type "${T}" no existe. Hay: ${TYPES.join(", ")}`); continue; }
      const L = o.lines; if (!Array.isArray(L) || L.length < 1 || L.length > 2 || L.some((x) => typeof x !== "string" || !x.trim())) { fail("lines: 1 o 2 renglones de texto"); continue; }
      if (T === "cierre" && (typeof o.url !== "string" || !o.url.trim() || o.url.length > 32)) fail("url: lo que se puede hacer o a dónde ir (máx. 32 letras): «Pide en pasteleriaflor.mx»");
      // tamaño: el de la casa; si un renglón no cabe en 960 px, se achica hasta 80 %; más, es problema
      const LY = LAYOUTS[SHAPE], base = Math.round(SIZE[T] * LY.fs), big = Math.round((T === "cierre" ? 78 : SIZE[T]) * LY.fs), widest = Math.max(...L.map((x) => textWidth(x, base) / LY.head.w), T === "cierre" ? textWidth(o.url || "", big) / LY.head.w : 0);
      s.size = widest > 1 ? Math.floor(base / widest) : base; s.big = widest > 1 ? Math.floor(big / widest) : big; s.widest = widest;
      if (widest > 1.25) fail(`un renglón no cabe (${Math.round(widest * 100)} % del ancho): acórtalo o pártelo en 2`);
      const extra = o.extra ?? 0; if (!(Number.isFinite(extra) && extra >= 0 && extra <= 4)) fail("extra: segundos de más, de 0 a 4");
      const v = o.voice && VOICE[o.voice]; if (o.voice && !v) fail(`voice: "${o.voice}" no está en lines.json`);
      D[keys[T]] = Math.max(extra, v ? v.seconds + lead[T] + .35 - room[T] : 0, T === "portada" ? .5 : 0);
      if (D[keys[T]] > 4) fail(`la voz dura ${v.seconds.toFixed(1)} s y aquí caben ${(room[T] + 4 - .5).toFixed(1)}: acorta la frase`);
      s.voiceSeconds = v ? v.seconds : 0; s.lead = lead[T];
    }
    // tarjetas
    if (!Array.isArray(CARDS) || CARDS.length !== 3) problems.push("cards: van 3 tarjetas: 2 chicas y la grande al final");
    else CARDS.forEach((c, i) => {
      const w = `cards[${i + 1}]`, big = i === 2; if (!c || typeof c !== "object") return problems.push(`${w}: { label, good, bad }`);
      for (const k of ["label", "good", "bad"]) if (typeof c[k] !== "string" || !c[k].trim()) problems.push(`${w}.${k}: falta el texto`);
      for (const k of ["label", "good", "bad"]) { const b = badChars(c[k] || ""); if (b.length) problems.push(`${w}.${k}: el lienzo no tiene «${b.join("")}»; usa letras, números y $ , . : - / % # + ! ? ( )`); }
      if (c.icon) checkSprite(c.icon, "icon", 9, 9, `${w}.icon`);
      const iw = c.icon ? (look(c.icon, "icon") ? (Array.isArray(look(c.icon, "icon")) ? look(c.icon, "icon")[0].length : (look(c.icon, "icon").rows || [""])[0].length) + 2 : 9) : 0;
      if (!big) { if (iw + wide(c.label || "") > 62) problems.push(`${w}.label: «${c.label}» no cabe en la tarjeta (máx. ${Math.floor((63 - iw) / 6)} letras${c.icon ? " con icono" : ""})`);
        for (const k of ["good", "bad"]) if (wide(c[k] || "") > 47) problems.push(`${w}.${k}: «${c[k]}» no cabe (máx. 8 letras)`); }
      else { if (iw + wide(c.label || "") > 74) problems.push(`${w}.label: «${c.label}» no cabe (máx. ${Math.floor((75 - iw) / 6)} letras)`);
        for (const k of ["good", "bad"]) { const room2 = 152 - (5 + iw + wide(c.label || "") + 6); if (wide(c[k] || "", 2) > room2) problems.push(`${w}.${k}: «${c[k]}» no cabe junto a «${c.label}» (máx. ${Math.max(1, Math.floor((room2 + 2) / 12))} letras grandes); acorta uno de los dos`); } }
      if (c.good && c.bad && c.good.trim().toUpperCase() === c.bad.trim().toUpperCase()) problems.push(`${w}: good y bad son iguales; bad es cómo se ve descompuesto («ERROR», «-$350», «25:99»)`);
    });
    // escenario y héroe
    const title = String(PLACE.title || ""); if (!title.trim()) problems.push("place.title: el nombre del negocio arriba de la pantalla");
    else { const b = badChars(title); if (b.length) problems.push(`place.title: el lienzo no tiene «${b.join("")}»`); if (wide(title) > 148) problems.push(`place.title: «${title}» no cabe (máx. 24 letras)`); }
    checkSprite(PLACE.left, "prop", 22, 26, "place.left"); checkSprite(PLACE.right, "prop", 22, 26, "place.right");
    if (CAST.ghosty) checkSprite(CAST.tool, "tool", 26, 12, "cast.tool");
    else if (isChar()) { if (Array.isArray(CUSTOM[CAST.hero])) problems.push(`sprites.${CAST.hero}: un personaje va con { rows, colors }`); checkSprite(CAST.hero, "tool", 28, 30, "cast.hero (personaje)"); checkSprite(CAST.tool || "wrench", "tool", 26, 12, "cast.tool"); }
    else checkSprite(CAST.hero, "tool", 26, 12, "cast.hero");
    const foe = String(CAST.enemy || "bug");
    if (/ghost|fantasm/i.test(foe)) problems.push("cast.enemy: un fantasma se confunde con Ghosty, y Ghosty nunca es el malo; usa otro");
    else if (CUSTOM[foe]) { checkSprite(foe, "tool", 26, 14, "cast.enemy"); if (CUSTOM[foe + "Boss"]) checkSprite(foe + "Boss", "tool", 46, 26, "cast.enemy (jefe)"); }
    else if (!ENEMY_KINDS.includes(foe)) problems.push(`cast.enemy: «${foe}» no existe. Hay: ${ENEMY_KINDS.join(", ")}, o dibújalo en sprites({ ${foe}: {...} })`);
    if (contrast(C.main, "#ffffff") < 2.2) warnings.push(`colors.main ${C.main} es muy claro para las letras blancas de la barra: oscurécelo`);
    if (contrast(C.link, C.day) < 3) problems.push(`colors.link ${C.link} no se lee sobre colors.day ${C.day}: usa uno más oscuro`);
    if (contrast(C.ink, C.day) < 4) problems.push(`colors.ink ${C.ink} no se lee sobre colors.day ${C.day}`);
    if (contrast("#ffffff", C.night) < 7) problems.push(`colors.night ${C.night} debe ser casi negro (el texto de noche es blanco)`);
    if (lum(C.day) < .55) problems.push(`colors.day ${C.day} debe ser claro: es la pared cuando todo ya sirve`);
    const sc = score(D), starts = { portada: 0, arregla: sc.fixAt, dia: sc.dayAt, cierre: sc.ctaAt }, ends = { portada: sc.fixAt, arregla: sc.dayAt, dia: sc.ctaAt, cierre: sc.END };
    const list = scenes.map((s) => ({ id: s.id, type: s.o.type, label: s.o.label || s.id, start: +(starts[s.o.type] ?? 0).toFixed(3), next: +(ends[s.o.type] ?? 0).toFixed(3), voice: s.o.voice || null, voiceAt: +((starts[s.o.type] ?? 0) + (s.lead || 0)).toFixed(3) }));
    list.forEach((s) => (s.voiceEnd = s.voice && VOICE[s.voice] ? +(s.voiceAt + VOICE[s.voice].seconds).toFixed(3) : s.voiceAt));
    const LY = LAYOUTS[SHAPE];
    PLAN = { seconds: sc.END, D, problems, warnings, cues: sc.cues.filter((c) => c.t < sc.END), music: sc.music, scenes: list, shape: SHAPE, width: LY.cw * LY.k, height: LY.ch * LY.k };
    return PLAN;
  }

  // ───────── en el navegador ─────────
  function finish() {
    const P = plan(); if (problems.length) throw new Error(problems.join("\n"));
    const LY = LAYOUTS[SHAPE], CW = LY.cw, CH = LY.ch, LX = LY.lx, LYo = LY.ly, SW = CW * LY.k, SH = CH * LY.k;
    const sc = score(P.D, -24 - LX), T = sc.END, { at, BITE, HIT, FIX } = sc, root = document.getElementById("root");
    root.innerHTML = `<div id="scene" class="clip" data-start="0" data-duration="${T}" data-track-index="0" data-track-kind="graphics" data-layout-allow-overflow data-layout-allow-overlap style="width:${SW}px;height:${SH}px"><canvas id="px" width="${CW}" height="${CH}" style="width:${SW}px;height:${SH}px"></canvas><div class="veil"></div></div>`;
    const stage = document.getElementById("scene"), esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const ctx = document.getElementById("px").getContext("2d"), img = ctx.createImageData(CW, CH), buf = img.data;
    const memo = {}, col = (h) => memo[h] || (memo[h] = hx(h)), G0 = G.GHOSTY, rowsOfHero = (d) => (Array.isArray(d) ? d : d.rows);

    // ───────── resortes (pixel-springs, sin cambios) ─────────
    const SR = 240, LEN = Math.ceil(T * SR) + 2;
    const spring = (k, c, goal = () => 0, kicks = [], x0 = goal(0)) => {
      const out = new Float32Array(LEN), q = [...kicks].sort((a, b) => a[0] - b[0]); let x = x0, v = 0, i = 0;
      for (let n = 0; n < LEN; n++) { out[n] = x; for (let s = 0; s < 4; s++) { const t = (n + s / 4) / SR; while (i < q.length && t >= q[i][0]) v += q[i++][1]; v += (k * (goal(t) - x) - c * v) / SR / 4; x += v / SR / 4; } }
      return (t) => { const f = clamp(t * SR, 0, LEN - 1.001), j = Math.floor(f); return lerp(out[j], out[j + 1], f - j); };
    };
    const A = { x: 20, y: 150, w: 70, h: 28 }, B = { x: 126, y: 196, w: 70, h: 28 }, Cc = { x: 20, y: 250, w: 176, h: 28 };
    const feet = (t) => {
      let p = [sc.MOVES[0][2], sc.MOVES[0][3]];
      for (const [a, b, x0, y0, x1, y1, h, kind] of sc.MOVES) {
        if (t < a) break;
        let u = clamp((t - a) / (b - a));
        if (kind === "drop") u = u * u * u; if (kind === "rise") { const e = 1 - (1 - u) ** 2; p = [lerp(x0, x1, u * u * (3 - 2 * u)), lerp(y0, y1, e) - 4 * h * u * (1 - u) * .4]; continue; }
        p = [lerp(x0, x1, u), lerp(y0, y1, u) - 4 * h * u * (1 - u)];
      }
      return p;
    };
    const dirAt = (t) => { if (t > at(5) && t < at(6.5)) return -1; let d = 1; for (const [a, v] of sc.dirs) if (t >= a) d = v; return d; };
    const cardA = spring(300, 7, undefined, sc.cardA), cardB = spring(300, 7, undefined, sc.cardB), cardC = spring(260, 7, undefined, sc.cardC);
    const shakeY = spring(420, 9, undefined, [[HIT.a, 20], [HIT.b, 38], [at(5.2), 22], [HIT.c, 130]]);
    const shakeX = spring(520, 9, undefined, [[HIT.a, 32], [at(5.2), 30], [at(5.32), -40], [HIT.c, -60]]);
    const popA = spring(420, 13, undefined, [[BITE.a, 7], [FIX.a, 15]]), popB = spring(420, 13, undefined, [[BITE.b, 7], [FIX.b, 15]]), popC = spring(420, 11, undefined, [[BITE.c, 9], [FIX.c, 17]]);
    const body = spring(560, 15, undefined, sc.body);
    const bossS = spring(330, 6, undefined, [[BITE.c, 4], [at(5.15), -4], [at(5.28), 8], [at(6.45), -3]]);
    // herramienta: flota detrás, llega tarde y se pasa
    const toolGoal = (t) => {
      const [x, y] = feet(t), d = dirAt(t);
      if (t >= at(2.62) && t < HIT.a) return [x - 17, y - 33];
      if (t >= at(3.85) && t < HIT.b + .03) return [x, y + 9];
      if (t >= at(6.1) && t < at(6.74)) return [x, y - 42];
      if (t >= at(6.74) && t < at(7.12)) return [x, y + 15];
      if (t >= at(7.12) && t < at(7.85)) return [x, y - 44];
      return [x - d * 21, y - 17 + Math.sin(t * 3.2) * 2];
    };
    const tx = spring(260, 15, (t) => toolGoal(t)[0]), ty = spring(260, 15, (t) => toolGoal(t)[1]);
    // 0 = boca a la izquierda · -π/2 = boca abajo · π/2 = boca arriba
    const toolAng = (t) => (t < at(2.62) ? 1.0 : t < at(3.02) ? .35 : t < at(3.5) ? 1.0 : t < at(4.28) ? -Math.PI / 2 : t < at(5) ? -TAU + 1 : t < at(6) ? -TAU + 2.1 : t < at(6.62) ? -TAU * 2 + 1.57 : t < at(7.12) ? -TAU * 2 - Math.PI / 2 : t < at(7.85) ? -TAU * 3 + 1.57 : -TAU * 3 + (dirAt(t) > 0 ? 1 : Math.PI - 1));
    const ta = spring(420, 25, toolAng);
    const tz = spring(300, 13, (t) => (t >= at(6.15) && t < at(7.2) ? 1.75 : 1));
    const tilt = spring(260, 12, (t) => { const a = feet(t - .02), b = feet(t + .02); return clamp((b[0] - a[0]) / .04 / 900, -.16, .16); });
    // héroe sin Ghosty: el mismo objeto hace de cuerpo; de pie con la cabeza arriba, se echa atrás, pega, da la marometa y aplasta
    const UP = Math.PI / 2;
    const heroAng = (t) => (t < at(2.62) ? UP : t < HIT.a ? UP - .9 : t < at(3.25) ? UP + 1.25 : t < at(3.5) ? UP : t < HIT.b + .03 ? UP + Math.PI : t < at(6.1) ? UP + TAU : t < at(6.74) ? UP + TAU - .55 : t < at(7.12) ? UP + TAU + Math.PI : UP + TAU * 2);
    const ha = spring(420, 25, heroAng);

    // titulares (Pixelify Sans): portada de noche, reparación, día y cierre
    const win = { portada: [0, sc.fixAt], arregla: [sc.fixAt, at(7.2)], dia: [sc.dayAt, sc.ctaAt], cierre: [sc.ctaAt, 99] };
    const heads = scenes.map((s) => {
      const el = document.createElement("div"), [a, b] = win[s.o.type], day = s.o.type === "dia" || s.o.type === "cierre";
      el.className = "head" + (day ? " day" : ""); el.style.fontSize = s.size + "px";
      Object.assign(el.style, { left: LY.head.x + "px", top: LY.head.y + "px", width: LY.head.w + "px", height: LY.head.h + "px" });
      el.innerHTML = s.o.lines.map(esc).join("<br />") + (s.o.type === "cierre" ? `<b style="font-size:${s.big}px">${esc(s.o.url)}</b>` : ""); stage.appendChild(el);
      return [el, a, b, spring(420, 17, (t) => (t >= a ? 1 : 0), [], a === 0 ? 1 : 0), s];
    });
    // Portada (regla de la casa): el cuadro 0 es la miniatura. La pregunta sale grande, sola y al centro sobre el cuarto
    // oscurecido; a los .62 s cae a su lugar de título con un resorte y el cuarto se aclara. El rebote es de tamaño, nunca de
    // lugar: si se pasara de su caja, en el cuadrado se cortaría arriba.
    const COVER = .62, cover = spring(300, 15, (t) => (t >= COVER ? 1 : 0), [], 0), veil = stage.querySelector(".veil");
    const coverZoom = (s) => clamp(.9 * SW / (Math.max(.3, Math.min(1, s.widest || 1)) * LY.head.w), 1, 1.6);
    const coverDy = (SH / 2) - (LY.head.y + LY.head.h / 2), coverDx = (SW / 2) - (LY.head.x + LY.head.w / 2);
    const R0 = document.documentElement.style; R0.setProperty("--night", C.night); R0.setProperty("--ink", C.ink); R0.setProperty("--link", C.link);

    // ───────── pincel ─────────
    let OX = 0, OY = 0, R = -1;
    // Señalar (player.js): al preguntar qué hay en el cuadro, cada pieza graba la caja de los pixeles que pinta
    let REC = null, HITS = [];
    const mark = (name, fn) => { if (!REC) return fn(); const b = [Infinity, Infinity, -Infinity, -Infinity]; REC.push(b); try { fn(); } finally { REC.splice(REC.indexOf(b), 1); } if (name && b[2] >= b[0]) HITS.push({ kind: "pieza", name, box: b }); };
    const lit = (x, y) => R > 0 && Math.hypot(x - 108, (y - 238) * .92) < R;
    function px(x, y, c, a = 1) {
      x = Math.round(x + OX + LX); y = Math.round(y + OY + LYo); if (x < 0 || y < 0 || x >= CW || y >= CH || a <= 0) return;
      if (REC) for (const b of REC) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
      const i = (y * CW + x) * 4, q = col(c); for (let k = 0; k < 3; k++) buf[i + k] = a >= 1 ? q[k] : buf[i + k] + (q[k] - buf[i + k]) * a;
    }
    function box(x, y, w, h, n, d = n, round = 0) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        if (round && Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) < round) continue;
        px(x + i, y + j, n === d || !lit(x + i, y + j) ? n : d);
      }
    }
    const disc = (x, y, r, c, a) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r + .3) px(x + i, y + j, c, a); };
    const mask = new Int32Array(CW * CH); let stamp = 0;
    const inC = (X, Y) => X + LX >= 0 && Y + LYo >= 0 && X + LX < CW && Y + LYo < CH, mi = (X, Y) => (Y + LYo) * CW + X + LX;
    function sprite(S, M, x, y, o = {}) {
      const { ox = S[0].length / 2, oy = S.length / 2, rot = 0, sx = 1, sy = 1, flip = 1, shear = 0, flat = null, alpha = 1, outline = true } = o;
      const w = S[0].length, h = S.length, Q = Math.ceil(Math.hypot(w, h) * Math.max(sx, sy)) + 3, ca = Math.cos(rot), sa = Math.sin(rot), pts = []; stamp++;
      const bx = Math.round(x), by = Math.round(y);
      for (let j = -Q; j <= Q; j++) for (let i = -Q; i <= Q; i++) {
        const X = bx + i, Y = by + j, dx = i + .0001, dy = j + .0001; let u = ca * dx + sa * dy, v = (-sa * dx + ca * dy) / sy; u = ((u + shear * v) / sx) * flip;
        const a = Math.floor(u + ox), b = Math.floor(v + oy); if (a < 0 || b < 0 || a >= w || b >= h || S[b][a] === ".") continue;
        pts.push(X, Y, S[b][a]); if (inC(X, Y)) mask[mi(X, Y)] = stamp;
      }
      if (outline) for (let k = 0; k < pts.length; k += 3) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = pts[k] + a, Y = pts[k + 1] + b; if (inC(X, Y) && mask[mi(X, Y)] !== stamp) px(X, Y, INK, alpha); }
      for (let k = 0; k < pts.length; k += 3) px(pts[k], pts[k + 1], flat || M[pts[k + 2]], alpha);
    }

    // letras 5×7 con acentos encima
    function text(s, x, y, c, k = 1) {
      for (const g of glyphs(s)) { const hexs = F[g.c] || F[" "]; for (let r = 0; r < 7; r++) { const v = parseInt(hexs.slice(r * 2, r * 2 + 2), 16); for (let b = 0; b < 5; b++) if (v & (16 >> b)) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) px(x + b * k + i, y + r * k + j, c); }
        if (g.m) for (const [a, b] of MARKS[g.m]) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) px(x + a * k + i, y + b * k + j, c);
        x += 6 * k; }
    }
    function icon(name, x, y, c) { const S = look(name, "icon"); if (!S) return; if (Array.isArray(S)) S.forEach((r, j) => [...r].forEach((ch, i) => ch !== "." && px(x + i, y + j, c))); else sprite(S.rows, S.colors, x, y, { ox: 0, oy: 0, outline: false }); }
    const iconW = (name) => { const S = name && look(name, "icon"); return S ? (Array.isArray(S) ? S[0].length : S.rows[0].length) + 2 : 0; };

    // ───────── personajes ─────────
    const GM = { b: "#9a99ea", d: "#8886d9", k: "#14171d", g: "#d4d4d7" };
    const shut = G0.map((r, y) => (y >= 5 && y <= 12 ? r.replace(/k/g, "b") : r));
    const eyes = (S, rows) => S.map((r, y) => { let q = r; for (const [Y, X, n] of rows) if (Y === y) q = q.slice(0, X) + "k".repeat(n) + q.slice(X + n); return q; });
    const HAPPY = eyes(shut, [[7, 6, 2], [8, 5, 1], [8, 8, 1], [9, 4, 1], [9, 9, 1], [7, 17, 2], [8, 16, 1], [8, 19, 1], [9, 15, 1], [9, 20, 1]]), BLINK = eyes(shut, [[9, 5, 5], [9, 16, 4]]);
    const CHAR = isChar(), CHAR_S = CHAR ? rowsOfHero(CUSTOM[CAST.hero]) : null, CHAR_M = CHAR ? CUSTOM[CAST.hero].colors || {} : null;
    const TOOL = (!CAST.ghosty && !CUSTOM[CAST.hero] && G.PX_HEROES && G.PX_HEROES[CAST.hero]) || look(CAST.ghosty || CHAR ? CAST.tool || "wrench" : CAST.hero, "tool"), WRENCH = TOOL.rows, WM = { ...TOOL.colors, "@": "#14171d" };
    // ojos del héroe-objeto: en la columna más gruesa del primer tramo (la cabeza queda arriba al pararse)
    const withEyes = (S, n) => { const w = S[0].length, fill = (a) => S.filter((r) => r[a] !== ".").length; let a = Math.round(w * .2); for (let i = a; i < Math.round(w * .5); i++) if (fill(i) > fill(a)) a = i;
      const rowsOn = S.map((r, j) => (r[a] !== "." ? j : -1)).filter((j) => j >= 0), top = rowsOn[0], bot = rowsOn[rowsOn.length - 1]; if (bot - top < 6) return S;
      return S.map((r, j) => (j === top + 2 || j === top + 3 || j === bot - 3 || j === bot - 2) ? r.slice(0, a) + "@".repeat(n) + r.slice(a + n) : r); };
    const HERO_OPEN = withEyes(WRENCH, 2), HERO_BLINK = withEyes(WRENCH, 1);
    // Cómo se llama cada dibujo en español (al señalarlo se dice «la taza», no «mug»). Uno propio dice el suyo con `name`
    const ES = { mug: "la taza", plant: "la planta", cake: "el pastel", cupcakes: "los panquecitos", flowers: "las flores", books: "los libros", bag: "la bolsa", toolbox: "la caja de herramientas", bowl: "el tazón",
      rollingpin: "el rodillo", broom: "la escoba", hammer: "el martillo", wrench: "la llave", whisk: "el batidor", spatula: "la espátula", toothbrush: "el cepillo de dientes", pencil: "el lápiz",
      bug: "el bicho", robot: "el robot", rat: "la rata", virus: "el virus", drop: "la gota" };
    const ROLE = { prop: "el adorno del escritorio", hero: "el héroe", tool: "la herramienta", enemy: "el malo" };
    const nameOf = (id, role) => (CUSTOM[id] && typeof CUSTOM[id].name === "string" && CUSTOM[id].name) || ES[id] || ROLE[role];
    const toolName = nameOf(CAST.ghosty || CHAR ? CAST.tool || "wrench" : CAST.hero, CAST.ghosty || CHAR ? "tool" : "hero");
    function makeBug(w, h) {
      const S = []; for (let y = 0; y < h; y++) { let r = ""; for (let x = 0; x < w; x++) {
        const bx = (x - w * .58) / (w * .41), by = (y - h * .95) / (h * .93), hx2 = (x - w * .17) / (w * .17), hy = (y - h * .66) / (h * .33), s = bx * bx + by * by, e = hx2 * hx2 + hy * hy; let c = ".";
        if (s < 1) { c = s > .74 || by > -.16 ? "r" : "R"; if (bx < -.1 && by < -.45 && bx > -.5 && by > -.72) c = "L"; const seg = (bx + by * .28 + 2) * 2.3; if (seg - Math.floor(seg) < .2) c = "k"; else if (seg - Math.floor(seg) > .78 && c === "R") c = "r"; }
        else if (s < 1.34 && by < -.3 && Math.floor((Math.atan2(by, bx) + 4) * 4.2) % 2 === 0) c = "r";
        if (e < 1) { c = "k"; if (hx2 < .12 && hx2 > -.62 && hy > -.5 && hy < .12) c = "w"; if (hx2 > -.5 && hx2 < -.12 && hy > -.28 && hy < .12) c = "K"; if (hy > -.62 && hy < -.3 + hx2 * -.35 && hx2 > -.8 && hx2 < .3) c = "R"; if (hy > .4 && hy < .7 && hx2 < .3) c = Math.floor(x) % 2 ? "w" : "k"; }
        r += c; } S.push(r); } return S;
    }
    const BM = { r: "#a3225a", R: "#e0407a", L: "#ffb3ac", k: "#3a1532", w: "#fff6dc", K: "#14171d" };
    // Los demás malos: una silueta (u horizontal, v de -1 arriba a 1 abajo, en unidades de la altura) con contorno, luz
    // arriba a la izquierda y ojos enojados del lado de la cara (izquierda, como el bicho).
    function makeShape(h, ratio, inside, eyes) {
      const w = Math.round(h * ratio), S = [];
      const at2 = (x, y) => inside((x + .5 - w / 2) / (h / 2), (y + .5 - h / 2) / (h / 2));
      for (let y = 0; y < h; y++) { let r = ""; for (let x = 0; x < w; x++) {
        if (!at2(x, y)) { r += "."; continue; }
        const edge = !at2(x - 1, y) || !at2(x + 1, y) || !at2(x, y - 1) || !at2(x, y + 1);
        const u = (x + .5 - w / 2) / (w / 2), v = (y + .5 - h / 2) / (h / 2), l = u * .45 + v * .8;
        r += edge ? "k" : l < -.5 ? "L" : l > .35 ? "r" : "R"; } S.push(r); }
      const put = (x, y, c) => { if (y >= 0 && y < h && x >= 0 && x < w && S[y][x] !== ".") S[y] = S[y].slice(0, x) + c + S[y].slice(x + 1); };
      const e = Math.max(1, Math.round(h / 9));
      for (const [eu, ev] of eyes) { const cx = Math.round(w / 2 + eu * h / 2), cy = Math.round(h / 2 + ev * h / 2);
        for (let dy = 0; dy <= e; dy++) for (let dx = 0; dx <= e; dx++) put(cx + dx, cy + dy, "w");
        put(cx, cy + e, "K"); if (e > 1) put(cx + 1, cy + e, "K");
        for (let i = 0; i <= e + 1; i++) put(cx - 1 + i, cy - 1 - (i > e ? 1 : 0), "k"); }
      return S;
    }
    const sq = (a) => a * a;
    const FOES = {
      bug: { colors: BM, legs: 3, feelers: true, make: (h) => makeBug(Math.round(h * 22 / 12), h) },
      robot: { scale: 1.3, colors: { r: "#4d5b78", R: "#7d93b8", L: "#cfdcf2", k: "#1b2033", w: "#c9f56b", K: "#14171d" }, legs: 2,
        make: (h) => makeShape(h, 1.25, (u, v) => (Math.abs(u) < .95 && v > -.5 && v < .95 && !(Math.abs(u) > .8 && (v < -.38 || v > .82))) || (Math.abs(u + .15) < .09 && v > -.82 && v <= -.5) || sq(u + .15) + sq(v + .86) < .045, [[-.62, -.22], [-.12, -.22]]) },
      rat: { scale: 1.1, colors: { r: "#5f4d47", R: "#8f7a70", L: "#d8c3b6", k: "#261b19", w: "#fff6dc", K: "#14171d" }, legs: 3,
        make: (h) => makeShape(h, 1.9, (u, v) => sq((u - .25) / 1.05) + sq((v - .25) / .7) < 1 || sq(u + .9) + sq(v - .1) < .3 || sq(u + .55) + sq(v + .45) < .09 || (u > 1.2 && u < 1.85 && Math.abs(v - (.55 - .5 * (u - 1.2))) < .1), [[-1.05, -.12]]) },
      virus: { scale: 1.45, colors: { r: "#4f7f22", R: "#8ccb43", L: "#def5a6", k: "#1f310d", w: "#fff6dc", K: "#14171d" }, float: true,
        make: (h) => makeShape(h, 1.05, (u, v) => { const d = Math.hypot(u, v), a = Math.atan2(v, u); if (d < .62) return true; for (let i = 0; i < 8; i++) { const b = i * Math.PI / 4 + .2, da = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); if (d < .95 && d * Math.sin(da) < .09 && da < 1) return true; if (sq(u - .88 * Math.cos(b)) + sq(v - .88 * Math.sin(b)) < .018) return true; } return false; }, [[-.42, -.22], [.02, -.22]]) },
      drop: { scale: 1.5, colors: { r: "#2565a8", R: "#4f9ee8", L: "#cde6ff", k: "#0f2c4a", w: "#fff6dc", K: "#14171d" }, float: true,
        make: (h) => makeShape(h, .9, (u, v) => sq(u) + sq(v - .32) < .4 || (v <= .32 && v > -.98 && Math.abs(u) < .63 * Math.pow((v + 1) / 1.32, 1.3)), [[-.42, .05], [.02, .05]]) },
    };
    const foeName = String(CAST.enemy || "bug"), FOE = FOES[foeName] || FOES.bug, mine = CUSTOM[foeName];
    // Dibujo propio: el jefe es el suyo («<nombre>Boss») o el chico al doble
    const twice = (S) => S.flatMap((r) => { const d = [...r].map((c) => c + c).join(""); return [d, d]; });
    const rowsOf = (d) => (Array.isArray(d) ? d : d.rows);
    const big = FOE.scale || 1, SMALL = mine ? rowsOf(mine) : FOE.make(Math.round(12 * big)), BOSS = mine ? (CUSTOM[foeName + "Boss"] ? rowsOf(CUSTOM[foeName + "Boss"]) : twice(rowsOf(mine))) : FOE.make(Math.round(24 * big));
    const FM = mine ? { ...(mine.colors || {}), ...((CUSTOM[foeName + "Boss"] || {}).colors || {}) } : FOE.colors;
    const DARK = FM.k || Object.values(FM)[0] || "#3a1532";
    const LEGS = mine ? 0 : FOE.legs || 0, FEELERS = !mine && !!FOE.feelers, FLOAT = mine ? false : !!FOE.float;
    function bug(S, x, y, t, o = {}) {
      const { flip = 1, sx = 1, sy = 1, flat = null, rot = 0, walk = 1 } = o, w = S[0].length * sx, h = S.length * sy;
      if (!rot) for (let i = 0; i < LEGS; i++) { const p = Math.sin(t * 16 * walk + i * 2.1), lx = x + flip * (-w * .12 + i * w * (LEGS > 2 ? .2 : .34)), k = flat || DARK; for (let j = 0; j <= h * .24; j++) px(lx + (p * j) / (h * .24), y - h * .24 + j, k); }
      if (!rot && FEELERS) for (const q of [0, 1]) for (let j = 0; j < h * .34; j++) px(x - flip * (w * .33 + q * w * .07 + j * .5) + Math.sin(t * 9 + q) * j * .12, y - h * .74 - j, flat || DARK);
      // los que no caminan flotan: se mecen arriba de su lugar
      const lift = !rot && (FLOAT || !LEGS) ? h * .2 + Math.sin(t * 4.2 * walk) * h * .06 : 0;
      sprite(S, FM, x, y - (rot ? h / 2 : h * .17) - lift, { ox: S[0].length / 2, oy: rot ? S.length / 2 : S.length, flip, sx, sy, flat, rot });
    }
    const bugMarked = (S, ...a) => mark(S === BOSS ? nameOf(foeName, "enemy") + " grande" : nameOf(foeName, "enemy"), () => bug(S, ...a));

    // ───────── partículas ─────────
    const PARTS = []; let seed = 0;
    const emit = (n, f) => { for (let i = 0; i < n; i++) { const b = ++seed * 9.7; PARTS.push(f((k) => hash(b + k * 3.1), i)); } };
    const boom = (t, x, y, n, v, cs, o = {}) => emit(n, (r) => { const a = r(1) * TAU, s = v * (.3 + r(2)); return { t, x: x + (r(3) - .5) * 10, y: y + (r(4) - .5) * 8, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .3, k: o.k || 5, g: o.g || 130, life: (o.life || .5) * (.6 + r(5) * .8), size: r(6) > .6 ? 2 : 1, c: cs[Math.floor(r(7) * cs.length)] }; });
    const RED = [FM.R || DARK, FM.r || DARK, FM.L || DARK, DARK], SPARK = ["#fffbd0", "#ffd95a", "#c9f56b"], FIXC = ["#7ee08a", "#c9f56b", "#fffbd0"];
    boom(HIT.a, 76, 142, 20, 130, SPARK); boom(at(3.42), 170, 112, 34, 120, RED, { life: .7 }); boom(FIX.a, 55, 164, 18, 90, FIXC);
    boom(HIT.b, 160, 190, 26, 130, SPARK); boom(HIT.b + .1, 160, 190, 34, 120, RED, { life: .7 }); boom(FIX.b, 161, 210, 18, 90, FIXC);
    boom(HIT.c, 108, 236, 50, 220, SPARK, { life: .7 }); boom(HIT.c + .09, 108, 236, 90, 210, RED, { life: 1 }); boom(FIX.c, 108, 262, 30, 150, FIXC, { life: .7 });
    sc.lands.forEach(([t, x, y], i) => boom(t, x, y, i < 3 ? 8 : 5, i < 3 ? 45 : 32, ["#dfe3f5", "#aeb6dc"], { g: 20, life: .3 }));
    emit(Math.round(70 * CW / 216), (r) => ({ t: at(7.3) + r(1) * 1.1, x: -LX + 10 + r(2) * (CW - 20), y: -LYo - 6 - r(3) * 20, vx: (r(4) - .5) * 26, vy: 46 + r(5) * 40, k: .12, g: 14, life: 3.6, size: 2, flut: r(6) * 9, c: ["#9a99ea", "#c9f56b", "#ffd95a", "#7fd6c8", "#ff8f8f", C.main][Math.floor(r(7) * 6)] }));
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
    const nW = [C.night, mix(C.night, "#ffffff", .03)], dW = [C.day, mix(C.day, "#ffffff", .2)], dHi = [mix(C.day, "#ffffff", .38), mix(C.day, "#ffffff", .55)];
    const base = [mix(C.day, C.desk, .42), mix(C.night, "#000000", .25)], nd = mix(C.desk, C.night, .72);
    const DK = { topD: mix(C.desk, "#ffffff", .22), topN: nd, grainD: mix(C.desk, "#000000", .08), grainN: mix(nd, "#000000", .2), bodyD: C.desk, bodyN: mix(nd, "#000000", .08), edgeD: mix(C.desk, "#000000", .32), edgeN: mix(nd, "#000000", .38), frontD: mix(C.desk, "#000000", .18), frontN: mix(nd, "#000000", .3) };
    const nightOf = (c) => memo["n" + c] || (memo["n" + c] = mix(mix(c, "#6c74b0", .62), C.night, .3));
    function prop(name, side, t) {
      const sh = side < 0 ? LY.pl : LY.pr;
      if (name === "mug") { const x = (side < 0 ? 16 : 180) + sh; box(x, 330, 16, 15, "#59608f", "#ee7a5c", 1); box(x + 16, 333, 4, 2, "#59608f", "#ee7a5c"); box(x + 19, 335, 2, 5, "#59608f", "#ee7a5c"); box(x + 16, 340, 4, 2, "#59608f", "#ee7a5c"); box(x + 1, 330, 14, 2, "#3c3350", "#6b3d22");
        for (let k = 0; k < 2; k++) for (let j = 0; j < 12; j++) px(x + 5 + k * 6 + Math.sin(j * .6 + t * 3 + k) * 1.6, 327 - j, "#ffffff", .34 * (1 - j / 12)); return; }
      if (name === "plant") { const cx = (side < 0 ? 26 : 190) + sh, sway = Math.sin(t * 1.5) * .8; for (const [a, l] of [[-1.15, 17], [-.6, 23], [0, 26], [.55, 22], [1.1, 16]]) for (let r = 0; r < l; r++) { const an = a * (.5 + r / l * .7), X = cx + Math.sin(an) * r + sway * r / l, Y = 332 - Math.cos(an) * r, w = Math.sin((r / l) * Math.PI) * 2.6; for (let k = -w; k <= w; k++) px(X + k, Y, lit(X, Y) ? (k < 0 ? "#63b55a" : "#45934a") : k < 0 ? "#2f5a5c" : "#24474f"); }
        box(cx - 9, 331, 18, 15, "#4a3a5a", "#d5673f", 1); box(cx - 11, 330, 22, 4, "#5a4769", "#e98255"); return; }
      const S = look(name, "prop"), w = S.rows[0].length, h = S.rows.length, x0 = (side < 0 ? 15 : 201 - w) + sh, y0 = 346 - h;
      // lo que cuelga arriba se mece un poquito
      S.rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === ".") return; const sw = j < h * .35 ? Math.round(Math.sin(t * 1.6 + i * .2) * .6 * (1 - j / (h * .35))) : 0, X = x0 + i + sw, Y = y0 + j, c = S.colors[ch]; px(X, Y, lit(X, Y) ? c : nightOf(c)); }));
    }
    function room(t) {
      const md = (v, m) => ((v % m) + m) % m;
      for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) {
        const x = cx - LX, y = cy - LYo, L = lit(x, y); let c;
        if (y < 326) { const s = (Math.floor(x / 18) & 1); c = (L ? dW : nW)[s]; if (L && y > 4 && md(x + y * .62 + 14, 118) < 46) c = dHi[s]; if (y >= 322) c = L ? base[0] : base[1]; }
        else { const d = y - 326; c = d < 2 ? (L ? DK.topD : DK.topN) : d < 34 ? (L ? (md(x * 3 + d * 41, 97) < 5 ? DK.grainD : DK.bodyD) : (md(x * 3 + d * 41, 97) < 5 ? DK.grainN : DK.bodyN)) : d < 37 ? (L ? DK.edgeD : DK.edgeN) : L ? DK.frontD : DK.frontN; }
        const i = (cy * CW + cx) * 4, q = col(c); buf[i] = q[0]; buf[i + 1] = q[1]; buf[i + 2] = q[2]; buf[i + 3] = 255;
      }
      mark(nameOf(PLACE.left, "prop"), () => prop(PLACE.left, -1, t)); mark(nameOf(PLACE.right, "prop"), () => prop(PLACE.right, 1, t));
      mark("el teclado", () => { box(60, 342, 96, 15, "#4b5280", "#f3efe6", 1); for (let r = 0; r < 3; r++) for (let k = 0; k < 14; k++) box(64 + k * 6.3, 344 + r * 4, 5, 3, "#343a61", "#cfc8d8"); });
    }
    const barN = mix(C.main, C.night, .7);
    function monitor() {
      box(92, 294, 32, 28, "#2b3154", "#b8bfd0"); box(70, 322, 76, 5, "#3b426c", "#d5dae6", 1);
      box(7, 88, 202, 208, INK, INK, 2); box(8, 89, 200, 206, "#4b5486", "#eef1f7", 2); box(12, 93, 192, 194, INK); box(13, 94, 190, 192, "#272d4d", "#fbf7ec");
      box(13, 94, 190, 14, barN, C.main); ["#ee5366", "#ffd95a", "#7ee08a"].forEach((c, i) => disc(21 + i * 8, 101, 2, c)); text(PLACE.title, Math.round(112 - wide(PLACE.title) / 2), 98, "#ffffff");
      for (let y = 112; y < 284; y += 12) for (let x = 20; x < 200; x += 12) px(x, y, lit(x, y) ? "#eadfc8" : "#323960");
    }
    const iconOk = mix(C.main, "#000000", .25);
    function card(c, dy, data, t, bite, fix, pop, big) {
      const ok = t < bite || t >= fix, y = c.y + dy, healed = t >= fix, g = !ok && Math.floor(t * 14) % 5 === 0 ? (hash(Math.floor(t * 14)) > .5 ? 2 : -2) : 0, p = pop(t) * (big ? 6 : 10), iw = iconW(data.icon);
      box(c.x - 1, y - 1, c.w + 2, c.h + 3, INK, INK, 1); box(c.x, y, c.w, c.h, healed ? "#fffaf0" : ok ? "#e4e6f4" : "#4d2f52", healed ? "#ffffff" : "#fffaf0", 1);
      box(c.x, y + c.h - 3, c.w, 3, healed ? "#7ee08a" : ok ? "#a9aed2" : "#ee5366");
      if (iw) icon(data.icon, c.x + 5, y + 4, ok ? iconOk : "#e9b9c4");
      text(data.label, c.x + 5 + iw, y + 4, ok ? "#5d6290" : "#e9b9c4");
      const v = ok ? data.good : data.bad, col1 = healed ? "#23804a" : ok ? "#2b2540" : "#ff8f93";
      if (big) text(v, c.x + c.w - 24 - wide(v, 2) + g, y + 6 - p, col1, 2); else text(v, c.x + 5 + g, y + 14 - p * .6, col1);
      const ix = c.x + c.w - 10, iy = y + (big ? 13 : 17);
      if (healed) { const z = clamp(1 + pop(t) * 1.4, .2, 1.6); disc(ix, iy, (big ? 6 : 5) * z, "#2fa35c"); [[-3, 0], [-2, 1], [-1, 2], [0, 1], [1, 0], [2, -1], [3, -2]].forEach(([a, b]) => { px(ix + a, iy + b, "#ffffff"); px(ix + a, iy + b + 1, "#ffffff"); }); }
      else if (!ok) { disc(ix, iy, 5 + Math.sin(t * 12) * .6, "#ee5366"); box(ix - .5, iy - 3, 2, 4, "#ffffff"); box(ix - .5, iy + 2, 2, 2, "#ffffff"); }
    }

    // ───────── bichos ─────────
    function bugs(t) {
      const flash = (h) => (t >= h && t < h + .09 ? "#fff4ee" : null);
      if (t < HIT.a + .09) { const w = Math.sin(t * 2.1), scared = t > at(2.3); bugMarked(SMALL, scared ? 77 : 70 + w * 8, A.y + cardA(t), t, { flip: scared || Math.cos(t * 2.1) < 0 ? 1 : -1, flat: flash(HIT.a), walk: scared ? 2 : 1 }); }
      else if (t < at(3.42)) { const u = (t - HIT.a - .09) / .38; bugMarked(SMALL, lerp(77, 170, u), lerp(150, 118, u) - 60 * u * (1 - u), t, { rot: .01 + u * 15 }); }
      if (t < HIT.b + .1) { const w = Math.sin(t * 1.7 + 1), q = t >= HIT.b ? 1 : 0; bugMarked(SMALL, t > at(3.4) ? 160 : 161 + w * 11, B.y + cardB(t), t, { flip: Math.cos(t * 1.7 + 1) < 0 ? 1 : -1, flat: flash(HIT.b), sy: q ? .45 : 1, sx: q ? 1.35 : 1 }); }
      if (t < HIT.c + .1) { const s = bossS(t), q = t >= HIT.c ? 1 : 0, br = Math.sin(t * 5) * .03; bugMarked(BOSS, 108 + (t > at(5.15) && t < at(5.5) ? Math.sin(t * 90) * 1.3 : 0), Cc.y + cardC(t), t, { sx: q ? 1.3 : 1 - s * .5 + br, sy: q ? .5 : 1 + s + br, flat: flash(HIT.c), walk: .6 }); }
    }
    const FLASHPUFF = [[HIT.a + .02, 78, 143, 9], [at(3.42), 170, 110, 9], [HIT.b + .08, 160, 190, 11], [HIT.c + .08, 108, 236, 23]];
    function puffs(t) {
      FLASHPUFF.forEach(([t0, x, y, r], n) => { const u = (t - t0) / .34; if (u < 0 || u >= 1) return; for (let i = 0; i < 9; i++) { const a = hash(n * 13 + i) * TAU, d = r * (.4 + u * 1.2) * (.5 + hash(n * 7 + i + 30) * .6); disc(x + Math.cos(a) * d, y + Math.sin(a) * d - u * 6, r * (.5 - u * .42) * (.7 + hash(i + n) * .5), u < .3 ? "#fff8e6" : i % 2 ? "#f6cfd0" : "#e9e3f6"); } });
    }

    // ───────── héroe ─────────
    const standDy = (t, x, y0) => { const on = (c) => x > c.x - 12 && x < c.x + c.w + 12; return Math.abs(y0 - A.y) < .5 && on(A) ? cardA(t) : Math.abs(y0 - B.y) < .5 && on(B) ? cardB(t) : Math.abs(y0 - Cc.y) < .5 ? cardC(t) : 0; };
    function ghosty(t) {
      if (t < at(1.7)) return; const [x, y0] = feet(t), y = y0 + standDy(t, x, y0);
      const s = clamp(body(t), -.2, .2), S = sc.happy.some(([a, b]) => t >= a && t < b) ? HAPPY : sc.blinks.some((b) => t >= b && t < b + .1) ? BLINK : G0;
      const hold = t >= at(6.74) && t < at(7.12), hidden = t >= at(2.9) && t < at(3.06);
      if (!hidden) { const X = tx(t), Y = ty(t), z = tz(t); if (t > at(6.82) && t < at(7.04)) for (let g = 1; g < 6; g++) sprite(WRENCH, WM, x, ty(t) - g * 5, { rot: ta(t), sx: z, sy: z, flat: "#c9f56b", alpha: .3 - g * .045, outline: false }); if (!hold) mark(toolName, () => sprite(WRENCH, WM, X, Y, { rot: ta(t), sx: z, sy: z })); }
      if (CHAR) mark(nameOf(CAST.hero, "hero"), () => sprite(CHAR_S, CHAR_M, x, y, { ox: CHAR_S[0].length / 2, oy: CHAR_S.length, sx: 1 / (1 + s), sy: 1 + s, flip: dirAt(t), shear: -tilt(t) }));
      else mark("Ghosty", () => sprite(S, GM, x, y, { ox: 13, oy: 30, sx: 1 / (1 + s), sy: 1 + s, flip: dirAt(t), shear: -tilt(t) }));
      if (hold) mark(toolName, () => sprite(WRENCH, WM, x, lerp(ty(t), y0 + 15, clamp((t - at(6.74)) / .08)), { rot: ta(t), sx: tz(t), sy: tz(t) }));
    }
    function hero(t) {
      if (t < at(1.7)) return; const [x, y0] = feet(t), y = y0 + standDy(t, x, y0), s = clamp(body(t), -.2, .2), z = tz(t), L = WRENCH[0].length;
      const rot = ha(t) + tilt(t) * 2.2, cy = y - (L / 2) * z * (1 + s) - 1, S = sc.blinks.some((b) => t >= b && t < b + .1) ? HERO_BLINK : HERO_OPEN;
      if (t > at(6.82) && t < at(7.04)) for (let g = 1; g < 6; g++) sprite(S, WM, x, cy - g * 5, { rot, sx: z * (1 + s), sy: z / (1 + s), flat: "#c9f56b", alpha: .3 - g * .045, outline: false });
      mark(nameOf(CAST.hero, "hero"), () => sprite(S, WM, x, cy, { rot, sx: z * (1 + s), sy: z / (1 + s) }));
    }

    const RMAX = Math.max(330, 1.35 * Math.max(...[[0, 0], [CW, 0], [0, CH], [CW, CH]].map(([x, y]) => Math.hypot(x - LX - 108, (y - LYo - 238) * .92))));
    function renderAt(t) {
      t = clamp(t, 0, T - 1e-4);
      R = t < HIT.c + .06 ? -1 : RMAX * (1 - Math.exp(-4.2 * (t - HIT.c - .06)));
      OX = OY = 0; room(t); OX = shakeX(t) * .9; OY = shakeY(t) * .9; mark(`la pantalla «${PLACE.title}»`, monitor);
      [[A, cardA, BITE.a, FIX.a, popA], [B, cardB, BITE.b, FIX.b, popB], [Cc, cardC, BITE.c, FIX.c, popC, true]].forEach(([c, dy, bite, fix, pop, big], i) => mark(`la tarjeta «${CARDS[i].label}»`, () => card(c, dy(t), CARDS[i], t, bite, fix, pop, big)));
      bugs(t); (CAST.ghosty || CHAR ? ghosty : hero)(t);
      crescent(t, at(2.91), 58, 136, 32, 16); burst(t, HIT.a, 80, 143, .9); burst(t, HIT.b, 160, 184, 1.1); burst(t, HIT.c, 108, 232, 2.1); puffs(t);
      if (R > 0 && R < RMAX * .76) for (let a = 0; a < TAU; a += Math.min(.004, .7 / R)) { px(108 + Math.cos(a) * R, 238 + Math.sin(a) * R / .92, "#fdffd6"); px(108 + Math.cos(a) * (R - 1), 238 + Math.sin(a) * (R - 1) / .92, "#c9f56b"); }
      particles(t); OX = OY = 0; ctx.putImageData(img, 0, 0);
      const u = cover(t);
      veil.style.opacity = (.74 * clamp(1 - u * 1.15)).toFixed(4);
      heads.forEach(([el, a, b, sp, s]) => { const on = t >= a && t < b; el.style.opacity = on ? 1 : 0; if (!on) return;
        if (s.o.type === "portada") { const z = 1 + (coverZoom(s) - 1) * (1 - u); const m = Math.max(0, 1 - u); el.style.transform = `translate(${(coverDx * m).toFixed(2)}px, ${(coverDy * m).toFixed(2)}px) scale(${z.toFixed(4)})`; }
        else el.style.transform = `scale(${(.72 + .28 * sp(t)).toFixed(4)})`; });
    }

    const clock = { _t: 0, get t() { return this._t; }, set t(v) { this._t = v; renderAt(v); } }, tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: T, duration: T, ease: "none" }, 0);
    G.addEventListener("hf-seek", (e) => renderAt(e.detail.time)); renderAt(0);
    // Qué hay en el cuadro de ahora, de lo más chico a lo más grande, en fracciones del cuadro y con su escena (para player.js)
    const sceneAt = (t) => { const i = Math.max(0, heads.findIndex(([, a, b]) => t >= a && t < b)); return { n: i + 1, type: heads[i][4].o.type, label: heads[i][4].o.label || "" }; };
    G.__hits = () => { const t = clock.t, sc = sceneAt(t); HITS = []; REC = []; try { renderAt(t); } finally { REC = null; }
      return HITS.map((h) => ({ ...h, scene: sc, rect: [h.box[0] / CW, h.box[1] / CH, (h.box[2] - h.box[0] + 1) / CW, (h.box[3] - h.box[1] + 1) / CH] })).sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]); };
    G.__timelines = G.__timelines || {}; G.__timelines.main = tl;
  }
  G.Film = { plan, finish };
})(window);

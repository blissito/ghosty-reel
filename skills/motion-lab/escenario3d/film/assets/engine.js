// escenario3d · motor. NO SE EDITA: lo que cambia de un video a otro vive en film.html (datos) y lines.json (voz).
// Un escenario fijo con profundidad (piso en perspectiva, rayos, polvo) y encima piezas 2D: tarjetas inclinadas,
// números con volumen y un subtítulo arriba. Corre igual en el navegador y en tools/build.mjs (con DOM y gsap
// simulados). Todo sale de FILM_DATA; nada de reloj propio ni azar.
(function (G) {
  "use strict";
  const D = G.FILM_DATA, SC = G.SpringCurves, DD = SC.DUR, BEAT = 0.5;
  // Formatos: lienzo y zonas. cap = subtítulo, bar = barra de la tarea, board = tarjetas (920×640), stage = piezas
  // grandes (1000×760), steps = pasos de abajo, horizon = dónde empieza el piso. [centro x, arriba, escala]
  const SHAPES = {
    vertical: { w: 1080, h: 1920, cap: 262, bar: 404, board: [540, 500, 1], stage: [540, 392, 1], steps: 1236, horizon: 1110, hook: [540, 520, 920], close: [540, 290, 1.2] },
    square: { w: 1080, h: 1080, cap: 50, bar: 152, board: [540, 236, 0.96], stage: [540, 146, 0.98], steps: 986, horizon: 800, hook: [540, 250, 920], close: [540, 80, 1] },
    wide: { w: 1920, h: 1080, cap: 50, bar: 152, board: [960, 236, 1.08], stage: [960, 146, 1.06], steps: 990, horizon: 800, hook: [960, 250, 1500], close: [960, 80, 1.04],
      side: { x: 120, w: 640, cx: 1310, bar: 106, board: 170, bk: 1.2, stage: 110, sk: 1.08, num: 236, cap: 650, free: 470, top: 236, fs: 56 } }, // side: columna de texto (x, w) y dónde va la demostración (cx)
  };
  let shape = SHAPES[D.shape] ? D.shape : "vertical", Z = SHAPES[shape], W = Z.w, H = Z.h, CX = W / 2;
  const doc = G.document, root = doc.getElementById("root"), tl = G.gsap.timeline({ paused: true });
  const E = { drop: SC.ease("dropSettle", { amount: 0.4 }), pop: SC.ease("popRing", { amount: 0.8 }), soft: SC.ease("popRing", { amount: 0.35 }), hit: SC.ease("hitRecoil"), nod: SC.ease("turnNod") };
  const problems = [], warnings = [], cues = [], scenes = [], frames = [];
  const fail = (s, m) => problems.push(s ? `escena "${s.id}": ${m}` : m), warn = (s, m) => warnings.push(s ? `escena "${s.id}": ${m}` : m);
  const r2 = (v) => +(+v).toFixed(3), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- colores
  const C = { night: "#020d08", deep: "#07170f", line: "#12563a", main: "#1ef08e", mid: "#12b96b", low: "#0b7d49", ink: "#effff6", mute: "#7fa594", paper: "#f6f4ee", dark: "#101814", link: "#17633f", warm: "#f2cf63", bad: "#ff5c7a" };
  const col = (c) => C[c] || c;
  const rgba = (c, a) => { c = col(c); return `rgba(${[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(",")},${a})`; };
  const ICONS = {
    spark: '<path d="M50 8L60 40L92 50L60 60L50 92L40 60L8 50L40 40Z"/>',
    bolt: '<path d="M58 6L18 56H46L40 94L82 42H54Z"/>',
    chat: '<path d="M12 16H88V68H46L26 86V68H12Z"/>',
    gear: '<path d="M50 30A20 20 0 1 0 50 70A20 20 0 1 0 50 30ZM50 6V18M50 82V94M6 50H18M82 50H94M19 19L27 27M73 73L81 81M19 81L27 73M73 27L81 19" fill="none" stroke-width="10" stroke-linecap="round"/>',
    heart: '<path d="M50 86Q10 58 12 34Q16 14 34 16Q45 18 50 30Q55 18 66 16Q84 14 88 34Q90 58 50 86Z"/>',
    store: '<path d="M14 44V88H86V44ZM8 40L20 12H80L92 40Z"/>',
    check: '<path d="M14 52L40 78L88 24" fill="none" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const iconSvg = (s, name, color) => { if (!ICONS[name]) { fail(s, `no existe el icono "${name}". Hay: ${Object.keys(ICONS).join(", ")}`); name = "spark"; } return `<svg viewBox="0 0 100 100" width="100%" height="100%" fill="${col(color)}" stroke="${col(color)}" style="display:block">${ICONS[name]}</svg>`; };
  const TICK = (c = "main", w = 4) => `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="${col(c)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.12em"><path d="M4 12.5L10 18.5L20 6.5"/></svg>`;
  const ARROW = (c = "mute") => `<svg viewBox="0 0 60 24" width="60" height="24" fill="none" stroke="${col(c)}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M4 12H54M44 4L54 12L44 20"/></svg>`;
  const CURSOR = '<svg viewBox="0 0 24 24" width="44" height="44" style="display:block"><path d="M4 2L4 20L9 15.5L12.5 23L15.5 21.5L12 14.2L19 14Z" fill="#101814" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  // ---------- medidas de letra (avance real de Poppins, en milésimas de em; la mono mide 600 siempre)
  const widthOf = (str, size, weight = 800) => { if (weight === "mono") return String(str).length * 0.6 * size; const T = D.advance[weight], ls = weight === 800 ? -0.02 : -0.01; let w = 0; for (const ch of String(str)) w += (T[ch] ?? T.M) / 1000 + ls; return w * size; };
  const fit = (str, size, max, weight = 800) => { const w = widthOf(str, size, weight); return w > max ? Math.floor((size * max) / w) : size; };
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9%$ ]/g, "").trim();
  const slug = (s) => norm(s).replace(/\s+/g, "-").slice(0, 34);
  const two = (n) => String(n).padStart(2, "0");
  // parte en dos renglones parejos si no cabe en uno
  const wrap2 = (str, size, max, weight = 800) => { str = String(str); if (/\n/.test(str)) return str.split("\n").map((l) => l.trim()).filter(Boolean); if (widthOf(str, size, weight) <= max) return [str]; const w = str.split(/\s+/); let best = null; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), m = Math.max(widthOf(a, size, weight), widthOf(b, size, weight)); if (!best || m < best.m) best = { m, lines: [a, b] }; } return best ? best.lines : [str]; };
  // azar con semilla: mismo dibujo siempre
  const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  // ---------- capas
  let cutOf = "";
  const add = (host, cls = "", css = "", html = "") => { const e = doc.createElement("div"); e.className = ("a " + cls + (cutOf ? " " + cutOf : "")).trim(); e.style.cssText = css; if (html) e.innerHTML = html; host.appendChild(e); return e; };
  const layer = (z, cls = "") => add(root, ("s on " + cls).trim(), `z-index:${z}`);
  let bg, play, hud, wipe, capLayer;
  const cue = (t, name, pan = 0.5) => cues.push({ t: r2(t), s: name, p: r2(pan) });
  // entrada: antes de su momento la pieza no se ve; `from` dice de dónde llega
  const enter = (el, t, from = {}, o = {}) => { const to = { opacity: 1, duration: o.d ?? 0.55, ease: o.ease ?? E.soft, immediateRender: true }; for (const k in from) if (k !== "transformPerspective" && k !== "transformOrigin") to[k] = /^scale/.test(k) ? 1 : 0; Object.assign(to, o.to); tl.fromTo(el, { opacity: 0, ...from }, to, t); return el; };
  const go = (el, t, to, d = 0.4, ease = "power2.out") => { tl.to(el, { ...to, duration: d, ease }, t); return el; };
  const hop = (el, t, v = { scale: 1.08 }) => tl.fromTo(el, { scale: 1 }, { ...v, duration: DD.hitRecoil, ease: E.hit, immediateRender: false }, t);

  // ---------- escenario: lo que da la profundidad. Vive toda la película detrás de las escenas
  function backdrop() {
    add(bg, "sky none", `left:0;top:0;width:${W}px;height:${H}px`);
    // rayos: franjas de luz planas que bajan hasta el horizonte y se mecen apenas
    [[0.16, 210, -9], [0.44, 150, 5], [0.63, 260, -4], [0.88, 170, 8]].forEach(([x, w, a], i) => { const e = add(bg, "ray none", `left:${r2(W * x - w / 2)}px;width:${w}px;height:${Z.horizon + 80}px`); tl.fromTo(e, { skewX: a, x: 0 }, { skewX: a + (i % 2 ? 3 : -3), x: i % 2 ? 26 : -26, duration: Math.max(4, total), ease: "none", immediateRender: true }, 0); });
    // piso: una rejilla acostada con perspectiva que avanza despacio hacia la cámara
    const fl = add(bg, "floor none", `top:${Z.horizon}px;width:${W}px;height:${H - Z.horizon}px`), plane = add(fl, "plane none", `left:${-W}px;top:0;width:${3 * W}px;height:900px`);
    frames.push({ s: null, fn: (t) => { plane.style.backgroundPosition = `0 ${r2((t * 30) % 200)}px, ${r2(W * 1.5 - 1)}px 0`; } });
    add(fl, "fog none", `height:${Math.round((H - Z.horizon) * 0.5)}px`); add(bg, "horizon none", `top:${Z.horizon - 1}px`);
    // polvo: puntos que suben muy despacio
    const cv = doc.createElement("canvas"); cv.width = W; cv.height = H; cv.className = "a none"; cv.style.cssText = "left:0;top:0"; bg.appendChild(cv); const cx = cv.getContext("2d"), rnd = seeded(11), dots = Array.from({ length: Math.round((W * H) / 26000) }, () => [rnd() * W, rnd() * H, 1 + rnd() * 2.4, 6 + rnd() * 16, 0.25 + rnd() * 0.6]);
    frames.push({ s: null, fn: (t) => { cx.clearRect(0, 0, W, H); for (const [x, y, r, v, a] of dots) { const yy = (((y - t * v) % H) + H) % H; cx.globalAlpha = a * (0.6 + 0.4 * Math.sin(t * 1.3 + x)); cx.fillStyle = C.ink; cx.fillRect(x, yy, r, r); } cx.globalAlpha = 1; } });
  }

  // ---------- cortinillas: van encima de las dos escenas; `pre` = cuánto antes del corte empiezan
  const TR = {
    none: { pre: 0, rest: 0, hit: 0, run() {} },
    // franja inclinada que cruza con el número de la tarea: tapa las cuatro esquinas justo en el corte
    streak: { pre: 0.42, rest: 0.5, hit: 0.2, run(s, S) { const sw = W + H * 0.4 + 160, e = add(wipe, "", `left:${r2((W - sw) / 2)}px;top:-60px;width:${r2(sw)}px;height:${H + 120}px;background:${C.low};border-left:14px solid ${C.main};border-right:14px solid ${C.main};display:flex;align-items:center;justify-content:center`, `<div class="num" style="font-size:${Math.round(H * 0.3)}px;transform:skewX(14deg)">${esc(s.glyph)}</div>`);
      G.gsap.set(e, { skewX: -14 }); e.style.opacity = "0"; tl.set(e, { opacity: 1 }, S - 0.42); tl.set(e, { opacity: 0 }, S + 0.43); tl.fromTo(e, { x: -(sw + W) / 2 - 80 }, { x: (sw + W) / 2 + 80, duration: 0.84, ease: "power1.inOut", immediateRender: true }, S - 0.42); cue(S - 0.4, "whoosh", 0.3); cue(S, "slam"); } },
    // disco que crece del centro hasta taparlo todo y se abre como halo
    iris: { pre: 0.46, rest: 0.5, hit: 0.3, run(s, S) { const [zx, zy, zk] = s.zone("stage"), cy = zy + 370 * zk, far = Math.hypot(Math.max(zx, W - zx), Math.max(cy, H - cy)) + 60, e = add(wipe, "dot", `left:${zx - 100}px;top:${cy - 100}px;width:200px;height:200px;background:${C.main}`), ring = add(wipe, "dot", `left:${zx - 100}px;top:${cy - 100}px;width:200px;height:200px;border:10px solid ${C.main}`);
      tl.fromTo(e, { scale: 0 }, { scale: far / 100, duration: 0.46, ease: "power3.in", immediateRender: true }, S - 0.46); tl.to(e, { opacity: 0, duration: 0.3, ease: "power2.out" }, S + 0.02); ring.style.opacity = "0"; tl.fromTo(ring, { scale: far / 150, opacity: 0.9 }, { scale: far / 80, opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }, S + 0.02); cue(S - 0.44, "rise"); cue(S, "slam"); } },
    // hoja clara que sube y se queda: es el fondo del cierre
    paper: { pre: 0.5, rest: 0.5, hit: 0.3, run(s, S) { const e = add(wipe, "", `left:0;top:0;width:${W}px;height:${H + 40}px;background:${C.paper};border-top:14px solid ${C.main}`); tl.fromTo(e, { y: H + 40 }, { y: -14, duration: 0.5, ease: "power3.in", immediateRender: true }, S - 0.5); tl.set(e, { opacity: 0 }, S + 0.04); cue(S - 0.48, "whoosh"); cue(S, "thud"); } },
  };

  // ---------- una escena
  class Scene {
    constructor(id, o) { Object.assign(this, { id, o, settled: 0 }); }
    beat(n = 0) { return this.start + n * BEAT; }
    // fracción de lo que dura la frase: 0 cuando empieza a hablar, 1 cuando termina
    at(f) { return r2(this.voiceAt + clamp(f, 0, 1.2) * 0.8 * this.speech); } // lo que se arma termina antes que la frase: así la escena completa se queda quieta al final
    say(f) { return r2(this.voiceAt + clamp(f, 0, 1) * this.speech); }
    word(text, nth = 1) { const ws = this.words; if (!ws) return null; const want = norm(text).split(/\s+/), all = ws.map((w) => norm(w[0])); let seen = 0; for (let i = 0; i + want.length <= all.length; i++) if (want.every((w, j) => all[i + j] === w) && ++seen === nth) return this.voiceAt + ws[i][1]; return null; }
    arm(t, d = 0.5) { this.settled = Math.max(this.settled, t + d); return t; }
    box(zone, w, h) { const [x, y, k] = zone; return add(this.node, "", `left:${r2(x - w / 2)}px;top:${y}px;width:${w}px;height:${h}px;transform:scale(${k});transform-origin:50% 0`); }
    // en horizontal las escenas van en dos columnas (menos la tarjeta del número, que es un golpe al centro)
    get split() { return !!Z.side && this.o.type !== "number"; }
    zone(kind) { const d = Z.side; return this.split ? (kind === "board" ? [d.cx, d.board, d.bk] : [d.cx, d.stage, d.sk]) : Z[kind]; }
    board() { return this.box(this.zone("board"), 920, 640); }
    stage() { return this.box(this.zone("stage"), 1000, 760); }
    need(...keys) { for (const k of keys) if (this.o[k] == null || this.o[k] === "") fail(this, `falta ${k}`); }
    list(k, min, max) { const v = this.o[k]; if (!Array.isArray(v) || v.length < min || v.length > max) { fail(this, `${k} lleva de ${min} a ${max} renglones`); return Array.from({ length: min }, () => " "); } return v; }
    // barra de la tarea: número, clase y nombre corto
    bar() { const [x, , k] = this.zone("board"), w = 920 * k, it = this.item, e = add(this.node, "bar mono", `left:${r2(x - w / 2)}px;top:${this.split ? Z.side.bar : Z.bar}px;width:${r2(w)}px`, `<span class="no">${two(it ? it.o.n : this.index)}</span><span>${esc(stageOpts.kind)}</span><span>/</span><span class="nm">${esc(this.o.bar || slug(it ? it.o.name : this.id))}</span><span class="st">★</span>`);
      enter(e, this.start + 0.12, { scaleX: 0.3 }, { d: 0.5, ease: "power3.out" }); return e; }
    note(b, str, y = 588) { if (!str) return null; const size = fit(str, 24, 820, "mono"), w = widthOf(str, size, "mono") + 78, e = add(b, "pill mono", `left:${r2(460 - w / 2)}px;top:${y}px;font-size:${size}px`, `<span style="color:${C.main}">●</span> ${esc(str)}`); return e; }
    pop(e, t, o = {}) { enter(e, t, { scale: 0 }, { d: DD.popRing, ease: E.pop }); if (o.sound !== false) cue(t, o.sound || "pop", o.pan ?? 0.5); this.arm(t, 0.5); return e; }
    rise(e, t, o = {}) { enter(e, t, { y: o.y ?? 40 }, { d: 0.5, ease: "power3.out" }); if (o.sound) cue(t, o.sound, 0.5); this.arm(t, 0.5); return e; }
    // tarjeta que se levanta del piso y se queda apenas inclinada: la pieza con profundidad de cada tarea
    tilt(e, t, o = {}) { const rx = o.rx ?? 7, ry = o.ry ?? -8; tl.fromTo(e, { opacity: 0, rotationX: 52, rotationY: ry * 2.2, y: 90, transformPerspective: 1400, transformOrigin: "50% 100%" }, { opacity: 1, rotationX: rx, rotationY: ry, y: 0, duration: 0.8, ease: E.drop, immediateRender: true }, t); if (o.sound !== false) cue(t, "whoosh", 0.5); cue(t + 0.24, "thud"); this.arm(t, 0.8); return e; }
  }

  // ---------- qué dibuja cada tipo de escena. Cada una recibe (s) y lee sus datos de s.o
  const TYPES = {
    // Portada + pila: la pregunta sola en el cuadro 0; luego cae un disco y se abre en una pila con una etiqueta por tarea
    stack(s) {
      const items = numbers(), n = items.length, o = s.o; s.need("hook");
      // franja de cuadritos detrás de la pila
      const [, sy, sk] = s.zone("stage"), rnd = seeded(7), by = sy + 250 * sk; let cells = "";
      for (let i = 0; i < Math.round(W / 9); i++) { const x = Math.floor(rnd() * (W / 22)) * 22, y = Math.floor(rnd() * 7) * 22; cells += `<rect x="${x}" y="${y}" width="16" height="16" fill="${rnd() > 0.7 ? C.main : C.low}" opacity="${r2(0.25 + rnd() * 0.6)}"/>`; }
      const band = add(s.node, "band none", `top:${r2(by)}px;height:160px`, `<svg width="${W + 120}" height="160" style="display:block">${cells}</svg>`); const st = s.stage(); enter(band, s.beat(3), {}, { d: 0.6 }); go(band, s.beat(3), { x: -90 }, Math.max(2, s.length - 1), "none");
      // la pila
      const pitch = Math.min(68, 470 / n), top = 60, cx = 500, dw = 340, discs = [];
      for (let i = n - 1; i >= 0; i--) { const y = top + i * pitch, first = !i, g = add(st, "", `left:${cx - dw / 2}px;top:${y}px;width:${dw}px;height:110px`);
        add(g, "wall", `left:0;top:42px;width:${dw}px;height:${first ? 48 : 56}px;background:${first ? "#c9d6cf" : C.deep};border:2px solid ${first ? "#aab9b1" : C.line};border-top:0`);
        add(g, "disc", `left:0;top:0;width:${dw}px;height:84px;background:${first ? C.ink : "#0b2318"};border:2px solid ${first ? "#fff" : C.line};${first ? `box-shadow:0 0 50px ${rgba("main", 0.5)}` : ""}`, first ? `<div class="a" style="left:${dw / 2 - 38}px;top:10px;width:76px;height:62px">${iconSvg(s, stageOpts.icon, "dark")}</div>` : `<div class="a" style="left:${dw / 2 - 55}px;top:33px;width:110px;height:6px;border-radius:3px;background:${C.line}"></div><div class="a" style="left:${dw / 2 - 30}px;top:46px;width:60px;height:6px;border-radius:3px;background:${C.line}"></div>`);
        const lit = first ? null : add(g, "disc", `left:0;top:0;width:${dw}px;height:84px;background:${C.main};opacity:0`); discs[i] = { g, y, lit }; }
      const land = s.beat(3), open = land + 0.75;
      // cae el primero y rebota; los demás salen de debajo de él
      tl.fromTo(discs[0].g, { y: -(top + 500), opacity: 0 }, { y: 0, opacity: 1, duration: 0.34, ease: "power2.in", immediateRender: true }, land); tl.fromTo(discs[0].g, { scaleY: 1 }, { scaleY: 0.8, duration: 0.6, ease: E.nod, transformOrigin: "50% 100%", immediateRender: false }, land + 0.34); cue(land + 0.34, "slam"); s.arm(land, 0.9);
      for (let i = 1; i < n; i++) { tl.fromTo(discs[i].g, { y: -i * pitch, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: E.drop, immediateRender: true }, open + i * 0.05); } cue(open, "zip"); cue(open + 0.3, "thud"); s.arm(open, 0.9);
      // etiquetas: una por tarea, a los lados
      const span = Math.max(1.2, s.say(0.8) - open - 0.5);
      items.forEach((it, i) => { const right = i % 2 === 0, y = top + i * pitch + 24, t = open + 0.45 + (i / n) * span, lines = wrap2(it.o.name, 24, 250, "mono"), html = `<small>#${it.o.n}</small>${lines.map(esc).join("<br>")}`;
        const e = add(st, "tag2 mono", right ? `left:${cx + dw / 2 + 62}px;top:${y - 18}px;text-align:left` : `right:${1000 - (cx - dw / 2 - 62)}px;top:${y - 18}px;text-align:right`, html), ln = add(st, "", `left:${right ? cx + dw / 2 + 8 : cx - dw / 2 - 52}px;top:${y + 16}px;width:44px;height:2px;background:${C.mute}`);
        enter(e, t, { x: right ? -24 : 24 }, { d: 0.35, ease: "power3.out" }); enter(ln, t, { scaleX: 0 }, { d: 0.25, ease: "power2.out" }); cue(t, i % 2 ? "tick" : "pop", right ? 0.7 : 0.3); if (discs[i].lit) tl.fromTo(discs[i].lit, { opacity: 0.7 }, { opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }, t); s.arm(t, 0.4); });
      // sello y renglón de abajo
      if (o.sticker) { const e = add(st, "stamp", `left:${cx + 40}px;top:${top - 62}px;font-size:34px;padding:10px 18px;border-width:4px`, esc(o.sticker)); G.gsap.set(e, { rotation: -8 }); const t = open + 0.5 + span * 0.45; enter(e, t, { scale: 2.4 }, { d: 0.3, ease: "power3.in" }); hop(e, t + 0.3, { scale: 1.12 }); cue(t + 0.28, "slam", 0.7); s.arm(t, 0.7); }
      if (o.tag) { const size = fit(o.tag, 52, 760), wide = widthOf(o.tag, size) + 70, e = add(st, "name", `left:${r2(500 - wide / 2)}px;top:${top + n * pitch + 110}px;font-size:${size}px;display:flex;align-items:center;gap:16px`, `<span style="display:block;width:54px;height:54px">${iconSvg(s, stageOpts.icon, "ink")}</span><span>${esc(o.tag)}</span>`); s.rise(e, open + 0.6 + span, { sound: "ding" }); }
      tl.fromTo(steps.el, { opacity: 0 }, { opacity: 1, duration: 0.5, immediateRender: true }, open + 0.4);
      s.leaveAt = (t) => { go(st, t, { scale: s.zone("stage")[2] * 0.9, opacity: 0 }, 0.3, "power2.in"); go(band, t, { opacity: 0 }, 0.3); };
    },

    // Tarjeta de número: círculo con icono, «#3» con volumen y rayos, y el nombre de la tarea
    number(s) {
      const st = s.stage(), o = s.o, S = s.start; s.need("n", "name");
      let spokes = ""; for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832, b = a + (i % 2 ? 0.035 : 0.06); spokes += `<path d="M0 0L${r2(Math.cos(a) * 640)} ${r2(Math.sin(a) * 640)}L${r2(Math.cos(b) * 640)} ${r2(Math.sin(b) * 640)}Z"/>`; }
      const rays = add(st, "none", "left:500px;top:370px;width:0;height:0", `<svg width="1280" height="1280" viewBox="-640 -640 1280 1280" style="position:absolute;left:-640px;top:-640px" fill="${C.main}" opacity="0.13">${spokes}</svg>`);
      tl.fromTo(rays, { opacity: 0, scale: 0.4, rotation: 0 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out", immediateRender: true }, S + 0.1); tl.to(rays, { rotation: 26, duration: Math.max(2, s.length), ease: "none" }, S + 0.1);
      const halo = add(st, "dot", `left:385px;top:-5px;width:230px;height:230px;border:6px solid ${C.main}`), badge = add(st, "badge", "left:395px;top:5px;width:210px;height:210px", `<div style="width:56%;height:56%">${iconSvg(s, o.icon || stageOpts.icon, "night")}</div>`);
      s.pop(badge, S + 0.12, { sound: false }); halo.style.opacity = "0"; tl.fromTo(halo, { scale: 0.9, opacity: 0.9 }, { scale: 1.9, opacity: 0, duration: 0.8, ease: "power2.out", immediateRender: false }, S + 0.3);
      const label = "#" + o.n, size = fit(label, 340, 620), num = add(st, "num", `left:0;top:${236 + (340 - size) / 2}px;width:1000px;text-align:center;font-size:${size}px`, esc(label));
      tl.fromTo(num, { opacity: 0, scale: 2.3 }, { opacity: 1, scale: 1, duration: 0.42, ease: "power3.in", immediateRender: true }, S + 0.06); hop(num, S + 0.48, { scale: 1.1 }); cue(S + 0.46, "slam"); s.arm(S + 0.06, 0.9);
      const lines = wrap2(o.name, 64, 880), fs = Math.min(64, ...lines.map((l) => fit(l, 64, 900))), name = add(st, "name", `left:0;top:${lines.length > 1 ? 606 : 628}px;width:1000px;font-size:${fs}px`, lines.map(esc).join("<br>"));
      s.rise(name, S + 0.5, { sound: "ding" });
      steps.fill(o.n, S + 0.5);
      s.leaveAt = (t) => { tl.to(num, { scale: 0.86, opacity: 0, duration: 0.28, ease: "power2.in" }, t); go(name, t, { opacity: 0, y: 20 }, 0.25); go(badge, t, { scale: 0.7, opacity: 0 }, 0.25); };
    },

    // Formulario de navegador que el agente llena solo: cursor, letras que se escriben, botón y sello
    browser(s) {
      const b = s.board(), o = s.o, fields = s.list("fields", 1, 2); s.bar(); s.need("title", "button", "done");
      const win = add(b, "paper", "left:30px;top:14px;width:860px;height:488px"), two2 = fields.length > 1;
      add(win, "", "left:0;top:0;width:860px;height:52px;border-radius:18px 18px 0 0;background:#e9ece6", `<div class="a dot" style="left:22px;top:19px;width:14px;height:14px;background:#c8cec6"></div><div class="a dot" style="left:44px;top:19px;width:14px;height:14px;background:#c8cec6"></div><div class="a dot" style="left:66px;top:19px;width:14px;height:14px;background:#c8cec6"></div><div class="a mono" style="left:106px;top:9px;width:560px;height:34px;border-radius:17px;background:#fff;color:#5b665e;font-size:${fit(o.url || "", 20, 500, "mono")}px;line-height:34px;padding:0 18px;white-space:nowrap">● ${esc(o.url || "")}</div>`);
      const title = add(win, "", `left:44px;top:74px;font-weight:800;font-size:${fit(o.title, 40, 760)}px;white-space:nowrap`, esc(o.title));
      const rows = fields.map(([label, value], i) => { const y = 142 + i * 104; add(win, "lbl", `left:44px;top:${y}px`, esc(label)); const f = add(win, "field", `left:44px;top:${y + 30}px;width:772px;font-size:${fit(value, 26, 730, 600)}px`), v = add(f, "", "left:16px;top:0", esc(value)); return { y: y + 30, v, n: String(value).length }; });
      const by = two2 ? 372 : 290, btn = add(win, "btn", `left:44px;top:${by}px;background:${C.dark};color:#fff`, esc(o.button)), ok = add(win, "btn", `left:44px;top:${by}px;background:${C.main};color:${C.dark}`, `${TICK("dark", 4)} ${esc(o.done)}`);
      const cur = add(win, "none", "left:0;top:0", CURSOR), S = s.start;
      s.tilt(win, S + 0.3); enter(title, S + 0.9, {}, { d: 0.3 });
      // el agente trabaja mientras la voz lo cuenta: escribe cada campo, aprieta y queda hecho
      const a = (f) => Math.max(S + 1.1, s.at(f)), t0 = a(0.1), per = (a(0.6) - t0) / (rows.length + 1);
      tl.fromTo(cur, { opacity: 0, x: 640, y: 440 }, { opacity: 1, x: 300, y: rows[0].y + 14, duration: 0.5, ease: "power2.out", immediateRender: true }, t0 - 0.5);
      rows.forEach((r, i) => { const t = t0 + i * per, d = Math.min(per * 0.7, 0.9); if (i) go(cur, t - 0.3, { x: 300, y: r.y + 14 }, 0.3, "power2.inOut"); tl.fromTo(r.v, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: d, ease: `steps(${Math.max(2, r.n)})`, immediateRender: true }, t); for (let k = 0; k < Math.min(6, r.n); k++) cue(t + (k * d) / 6, "tick", 0.4); s.arm(t, d); });
      const click = t0 + rows.length * per; go(cur, click - 0.35, { x: 120, y: by + 26 }, 0.35, "power2.inOut"); ok.style.opacity = "0"; tl.set(ok, { opacity: 1 }, click); tl.set(btn, { opacity: 0 }, click); hop(ok, click, { scale: 1.12 }); hop(cur, click, { scale: 0.8 }); cue(click, "ding", 0.3); s.arm(click, 0.5);
      if (o.stamp) { const e = add(b, "stamp", `left:${r2(870 - widthOf(o.stamp, 54) - 110)}px;top:${two2 ? 258 : 200}px`, `${esc(o.stamp)} ${TICK("night", 5)}`), t = click + 0.45; G.gsap.set(e, { rotation: -7 }); enter(e, t, { scale: 2.6 }, { d: 0.26, ease: "power3.in" }); hop(e, t + 0.26, { scale: 1.14 }); cue(t + 0.24, "slam", 0.7); s.arm(t, 0.7); }
      const nt = s.note(b, o.note, 540); if (nt) s.rise(nt, S + 1.1, { y: 20 });
    },

    // Línea de tiempo con memoria: tres momentos, lo que el agente recuerda y lo que ya no hay que repetir
    timeline(s) {
      const b = s.board(), o = s.o, pts = s.list("points", 3, 3), checks = s.list("checks", 1, 3), S = s.start; s.bar();
      const line = add(b, "", `left:90px;top:58px;width:740px;height:4px;background:${C.main};transform-origin:0 50%`); enter(line, S + 0.5, { scaleX: 0 }, { d: 0.7, ease: "power2.inOut" }); s.arm(S + 0.5, 0.7);
      const a = (f) => Math.max(S + 0.8, s.at(f));
      pts.forEach((p, i) => { const x = 90 + i * 370, last = i === 2, t = a(0.05 + i * 0.14), dot = add(b, "dot", `left:${x - 20}px;top:40px;width:40px;height:40px;border:5px solid ${C.main};background:${last ? C.main : C.night};${last ? `box-shadow:0 0 30px ${rgba("main", 0.7)}` : ""}`), w = widthOf(p, 24, "mono"), lab = add(b, "mono", `left:${r2(clamp(x - w / 2, 20, 900 - w))}px;top:96px;font-size:24px;color:${last ? C.main : C.mute};white-space:nowrap`, esc(p)); s.pop(dot, t, { pan: 0.2 + i * 0.3 }); enter(lab, t + 0.1, { y: -10 }, { d: 0.3 }); });
      const card = add(b, "card", "left:30px;top:160px;width:860px;height:" + (88 + checks.length * 52) + "px"); add(card, "tt mono", "left:34px;top:26px", esc(o.title || "")); s.tilt(card, a(0.3), { rx: 5, ry: -5 });
      checks.forEach((c, i) => { const e = add(card, "row", `left:34px;top:${72 + i * 52}px;font-size:${fit(c, 30, 740, 600)}px`, `<span class="ok">${TICK()}</span>${esc(c)}`), t = a(0.42 + i * 0.1); enter(e, t, { x: -20 }, { d: 0.3 }); cue(t, "tick", 0.4); s.arm(t, 0.3); });
      if (o.before) { const y = 160 + 88 + checks.length * 52 + 28, lines = wrap2(`“${o.before}”`, 28, 780, 600), old = add(b, "card", `left:30px;top:${y}px;width:860px;height:${70 + lines.length * 40}px;opacity:0.9;border-color:#17382a`); add(old, "tt mono", `left:34px;top:22px;color:${C.mute}`, esc(o.beforeTitle || "antes")); add(old, "", `left:34px;top:58px;font-size:28px;line-height:40px;color:${C.mute};white-space:nowrap`, lines.map(esc).join("<br>"));
        const t = a(0.72); s.rise(old, t); lines.forEach((l, i) => { const x = add(old, "", `left:28px;top:${77 + i * 40}px;width:${r2(widthOf(l, 28, 600) + 16)}px;height:4px;background:${C.bad};transform-origin:0 50%`); enter(x, t + 0.5 + i * 0.15, { scaleX: 0 }, { d: 0.35, ease: "power2.out" }); }); cue(t + 0.5, "zip"); s.arm(t + 0.5, 0.5); }
    },

    // Contador con cuadrícula en perspectiva: un cuadrito por cada cosa hecha
    counter(s) {
      const b = s.board(), o = s.o, S = s.start, total = Math.round(Number(o.count)); s.bar(); if (!(total > 0) || total > 400) fail(s, "count va de 1 a 400");
      const n = clamp(total || 1, 1, 400), cols = n <= 60 ? 10 : 20, rowsN = Math.ceil(n / cols), pitch = 840 / cols, cell = pitch * 0.8, gh = Math.min(340, rowsN * pitch), py = gh / rowsN;
      const numEl = add(b, "num", "left:0;top:0;width:920px;text-align:center;font-size:124px", "0"), unit = add(b, "mono", `left:0;top:138px;width:920px;text-align:center;font-size:24px;letter-spacing:0.3em;color:${C.mute}`, esc(o.unit || ""));
      const grid = add(b, "", `left:40px;top:${200 + (340 - gh)}px;width:840px;height:${gh}px`), rect = (i, c, op) => `<rect x="${r2((i % cols) * pitch)}" y="0" width="${r2(cell)}" height="${r2(py * 0.8)}" rx="4" fill="${c}" opacity="${op}"/>`;
      G.gsap.set(grid, { rotationX: 34, transformPerspective: 900, transformOrigin: "50% 100%" });
      const t0 = Math.max(S + 0.9, s.at(0.12)), t1 = Math.max(t0 + 1.2, s.at(0.6)), per = (t1 - t0) / rowsN;
      for (let r = 0; r < rowsN; r++) { const k = Math.min(cols, n - r * cols); let dim = "", lit = ""; for (let i = 0; i < k; i++) { dim += rect(i, C.line, 0.55); lit += rect(i, C.main, 1); }
        add(grid, "", `left:0;top:${r2(r * py)}px`, `<svg width="840" height="${r2(py)}" style="display:block">${dim}</svg>`); const e = add(grid, "", `left:0;top:${r2(r * py)}px;filter:drop-shadow(0 0 8px ${rgba("main", 0.6)})`, `<svg width="840" height="${r2(py)}" style="display:block">${lit}</svg>`);
        tl.fromTo(e, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: `inset(0% ${r2(100 - (k / cols) * 100)}% 0% 0%)`, duration: per, ease: `steps(${k})`, immediateRender: true }, t0 + r * per); if (r % 2 === 0) cue(t0 + r * per, "tick", 0.5); }
      enter(numEl, S + 0.4, { scale: 0.6 }, { d: 0.4 }); enter(unit, S + 0.6, {}, { d: 0.3 }); enter(grid, S + 0.5, {}, { d: 0.5 }); cue(S + 0.5, "rise");
      frames.push({ s, fn: (t) => { const u = clamp((t - t0) / (t1 - t0), 0, 1); numEl.textContent = String(Math.round(n * u)); } }); hop(numEl, t1, { scale: 1.1 }); cue(t1, "ding"); s.arm(t1, 0.5);
      if (o.from && o.to) { const fa = fit(o.from, 24, 300, "mono"), w1 = widthOf(o.from, fa, "mono") + 48, w2 = widthOf(o.to, fa, "mono") + 48, x0 = 460 - (w1 + w2 + 100) / 2, t = Math.max(t1 + 0.3, s.at(0.72));
        const p1 = add(b, "pill mono", `left:${r2(x0)}px;top:580px;font-size:${fa}px`, esc(o.from)), ar = add(b, "", `left:${r2(x0 + w1 + 20)}px;top:592px`, ARROW("main")), p2 = add(b, "pill hot mono", `left:${r2(x0 + w1 + 100)}px;top:580px;font-size:${fa}px`, esc(o.to)); s.rise(p1, t, { y: 16 }); enter(ar, t + 0.2, { x: -20 }, { d: 0.3 }); s.pop(p2, t + 0.4, { sound: "ding", pan: 0.7 }); }
    },

    // Tres documentos que se juntan en una sola respuesta
    docs(s) {
      const b = s.board(), o = s.o, files = s.list("files", 3, 3), pts = s.list("points", 1, 3), S = s.start; s.bar();
      const a = (f) => Math.max(S + 0.7, s.at(f));
      files.forEach((f, i) => { const x = 40 + i * 295, e = add(b, "paper", `left:${x}px;top:10px;width:250px;height:190px`, `<div class="a mono" style="left:18px;top:14px;font-size:${fit(f, 18, 214, "mono")}px;color:#5b665e;white-space:nowrap">${esc(f)}</div>` + [0, 1, 2, 3, 4].map((k) => `<div class="a" style="left:18px;top:${56 + k * 24}px;width:${[190, 150, 204, 120, 170][(k + i) % 5]}px;height:8px;border-radius:4px;background:#d5dad3"></div>`).join(""));
        tl.fromTo(e, { opacity: 0, y: -260, rotation: [-9, 4, 10][i], rotationX: 40, transformPerspective: 1200 }, { opacity: 1, y: 0, rotation: [-3, 0, 3][i], rotationX: 8, duration: 0.6, ease: E.drop, immediateRender: true }, S + 0.4 + i * 0.12); cue(S + 0.55 + i * 0.12, "thud", 0.25 + i * 0.25); }); s.arm(S + 0.64, 0.6);
      const wires = add(b, "none", "left:0;top:0", `<svg width="920" height="640" fill="none" stroke="${C.main}" stroke-width="4" stroke-linecap="round" style="display:block"><path d="M165 204C165 270 460 240 460 300"/><path d="M460 204V300"/><path d="M755 204C755 270 460 240 460 300"/></svg>`), tw = a(0.3);
      tl.fromTo(wires, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "power2.inOut", immediateRender: true }, tw); cue(tw, "zip");
      const node = add(b, "dot glow", `left:444px;top:286px;width:32px;height:32px;background:${C.main}`); s.pop(node, tw + 0.45, { sound: "bloop" });
      const card = add(b, "card", `left:60px;top:344px;width:800px;height:${88 + pts.length * 50}px`); add(card, "tt mono", "left:34px;top:26px", esc(o.title || "")); s.tilt(card, tw + 0.6, { rx: 5, ry: 5 });
      pts.forEach((p, i) => { const e = add(card, "row", `left:34px;top:${72 + i * 50}px;font-size:${fit(p, 28, 700, 600)}px`, `<span class="ok">—</span>${esc(p)}`), t = Math.max(tw + 1.1, a(0.6)) + i * Math.max(0.25, (s.at(0.9) - a(0.6)) / 3); enter(e, t, { x: -20 }, { d: 0.3 }); cue(t, "tick", 0.4); s.arm(t, 0.3); });
    },

    // Escudo y reglas: lo que el agente tiene bloqueado y lo que sí puede
    shield(s) {
      const b = s.board(), o = s.o, rules = s.list("rules", 2, 4), S = s.start; s.bar();
      const sh = add(b, "", "left:370px;top:0;width:180px;height:200px", `<svg viewBox="0 0 90 100" width="180" height="200" fill="none" stroke="${C.main}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" style="display:block;filter:drop-shadow(0 0 16px ${rgba("main", 0.6)})"><path d="M45 6L80 18V48Q80 78 45 94Q10 78 10 48V18Z"/><path d="M29 50L41 62L62 38"/></svg>`); s.pop(sh, S + 0.45, { sound: "ding" });
      const a = (f) => Math.max(S + 0.9, s.at(f)), h = 40 + rules.length * 64, card = add(b, "card", `left:30px;top:236px;width:860px;height:${h}px`); s.tilt(card, a(0.12), { rx: 6, ry: -4 });
      rules.forEach(([what, ok], i) => { const y = 26 + i * 64, t = a(0.25 + (i * 0.5) / rules.length), good = !!ok, label = good ? o.yes || "OK" : o.no || "BLOQUEADO";
        const e = add(card, "mono", `left:30px;top:${y}px;font-size:${fit(what, 26, 500, "mono")}px;color:${C.ink};white-space:nowrap;line-height:44px`, `<span class="dim">${esc(o.who || "agente")} › </span>${esc(what)}`), st = add(card, "mono", `right:30px;top:${y}px;font-size:24px;line-height:44px;white-space:nowrap;color:${good ? C.main : C.bad}`, `${good ? "✓" : "✕"} ${esc(label)}`);
        enter(e, t, { x: -20 }, { d: 0.3 }); enter(st, t + 0.3, { scale: 2 }, { d: 0.22, ease: "power3.in" }); cue(t, "tick", 0.3); cue(t + 0.5, good ? "ding" : "thud", 0.75); s.arm(t + 0.3, 0.4); });
    },

    // Dos paneles: lo que el agente hace solo y lo que espera tu permiso
    panels(s) {
      const b = s.board(), o = s.o, S = s.start, L = o.left || {}, R = o.right || {}; s.bar(); if (!Array.isArray(L.rows) || !Array.isArray(R.rows)) { fail(s, "left y right llevan { title, rows: [...] }"); return; }
      const a = (f) => Math.max(S + 0.9, s.at(f)), lp = add(b, "card", `left:30px;top:6px;width:410px;height:560px;border-color:${C.main}`), rp = add(b, "card", "left:480px;top:6px;width:410px;height:560px");
      add(lp, "tt mono", "left:28px;top:26px", esc(L.title || "")); add(rp, "tt mono", `left:28px;top:26px;color:${C.mute}`, esc(R.title || ""));
      s.tilt(lp, S + 0.35, { rx: 4, ry: 9 }); s.tilt(rp, S + 0.5, { rx: 4, ry: -9, sound: false });
      add(lp, "", `left:28px;top:70px;width:354px;height:12px;border-radius:6px;background:${C.line}`); const fill = add(lp, "glow", `left:28px;top:70px;width:354px;height:12px;border-radius:6px;background:${C.main};transform-origin:0 50%`), n = Math.min(5, L.rows.length), t0 = a(0.12), t1 = Math.max(t0 + 0.9, a(0.5));
      enter(fill, t0, { scaleX: 0 }, { d: t1 - t0, ease: "none" }); cue(t0, "rise", 0.3);
      L.rows.slice(0, 5).forEach((r, i) => { const t = t0 + ((i + 1) / n) * (t1 - t0) - 0.1, e = add(lp, "row", `left:28px;top:${116 + i * 60}px;font-size:${fit(r, 30, 310, 600)}px`, `<span class="ok">${TICK()}</span>${esc(r)}`); enter(e, t, { x: -16 }, { d: 0.25 }); cue(t, "tick", 0.3); s.arm(t, 0.3); });
      R.rows.slice(0, 5).forEach((r, i) => { const t = a(0.55 + i * 0.09), e = add(rp, "", `left:28px;top:${76 + i * 76}px;width:354px;height:58px;border-radius:12px;border:2px solid #17382a;background:#0a1f15;color:${C.mute};font-size:${fit(r, 26, 320, 600)}px;line-height:54px;padding:0 16px;white-space:nowrap`, esc(r)); enter(e, t, { y: 14 }, { d: 0.3 }); cue(t, "bloop", 0.7); s.arm(t, 0.3); });
    },

    // Capas apiladas en el aire: lo que el agente sabe del negocio, y de qué archivos sale
    layers(s) {
      const b = s.board(), o = s.o, files = s.list("files", 2, 6), S = s.start, names = o.layers || []; s.bar();
      const a = (f) => Math.max(S + 0.9, s.at(f)), hold = add(b, "", "left:250px;top:0;width:420px;height:330px;perspective:1200px");
      // cada capa: una envoltura que cae y, dentro, la hoja acostada y girada (el giro va fijo en CSS)
      for (let i = 3; i >= 0; i--) { const top = !i, mover = add(hold, "", `left:0;top:${20 + i * 46}px;width:420px;height:250px`);
        add(mover, "", `left:0;top:0;width:420px;height:250px;transform:rotateX(62deg) rotateZ(-24deg);border-radius:26px;border:3px solid ${top ? C.main : C.line};background:${top ? rgba("main", 0.16) : rgba("deep", 0.82)};${top ? `box-shadow:0 0 40px ${rgba("main", 0.45)}` : ""}`, top ? `<div class="a mono" style="left:0;top:86px;width:414px;text-align:center;font-size:${fit(o.top || "", 30, 360, "mono")}px;letter-spacing:0.12em;color:${C.main}">${esc(o.top || "")}</div><div class="a mono" style="left:0;top:134px;width:414px;text-align:center;font-size:20px;color:${C.mute}">${esc(names[0] || "")}</div>` : "");
        const t = S + 0.4 + (3 - i) * 0.14; tl.fromTo(mover, { opacity: 0, y: -220 }, { opacity: 1, y: 0, duration: 0.55, ease: E.drop, immediateRender: true }, t); cue(t + 0.2, "thud", 0.5); }
      s.arm(S + 0.82, 0.6);
      const card = add(b, "card", `left:40px;top:330px;width:400px;height:${64 + files.length * 40}px`); add(card, "tt mono", `left:26px;top:20px;color:${C.mute}`, esc(o.title || "")); s.tilt(card, a(0.25), { rx: 4, ry: 8 });
      const t0 = a(0.38), per = Math.max(0.16, (s.at(0.8) - t0) / files.length);
      files.forEach((f, i) => { const e = add(card, "mono", `left:26px;top:${54 + i * 40}px;font-size:${fit(f, 24, 330, "mono")}px;color:${C.mute};white-space:nowrap`, `▸ ${esc(f)}`), t = t0 + i * per; enter(e, a(0.25) + 0.5, {}, { d: 0.3 }); tl.to(e, { color: C.main, duration: 0.2 }, t); cue(t, "tick", 0.3); s.arm(t, 0.3); });
      if (o.says) { const lines = wrap2(o.says, 28, 360, 600), e = add(b, "card", `left:480px;top:${370}px;width:410px;height:${62 + lines.length * 40}px;border-color:${C.main}`, `<div class="a" style="left:26px;top:28px;font-size:28px;line-height:40px;white-space:nowrap;color:${C.ink}">${lines.map(esc).join("<br>")}</div>`), t = t0 + files.length * per + 0.1; s.tilt(e, t, { rx: 4, ry: -8, sound: false }); cue(t + 0.3, "ding", 0.7); }
    },

    // Barras que avanzan a la vez: varias tareas al mismo tiempo
    bars(s) {
      const b = s.board(), o = s.o, rows = s.list("rows", 2, 4), S = s.start; s.bar();
      const a = (f) => Math.max(S + 0.9, s.at(f)), gap = Math.min(140, 430 / rows.length), t0 = a(0.1), t1 = Math.max(t0 + 1.4, a(0.58));
      rows.forEach(([code, label], i) => { const y = 16 + i * gap, c = add(b, "dot mono", `left:40px;top:${y}px;width:74px;height:74px;border:4px solid ${C.main};color:${C.main};font-size:24px;line-height:66px;text-align:center`, esc(code)); s.pop(c, S + 0.45 + i * 0.1, { pan: 0.2 });
        add(b, "", `left:140px;top:${y + 52}px;width:740px;height:14px;border-radius:7px;background:${C.line};opacity:0.7`); const f = add(b, "glow", `left:140px;top:${y + 52}px;width:740px;height:14px;border-radius:7px;background:${C.main};transform-origin:0 50%`), mid = [0.5, 0.36, 0.26, 0.44][i % 4], tm = t0 + (t1 - t0) * 0.45;
        tl.fromTo(f, { scaleX: 0, opacity: 0 }, { scaleX: mid, opacity: 1, duration: tm - t0, ease: "power1.out", immediateRender: true }, t0); tl.to(f, { scaleX: 1, duration: t1 - tm, ease: "power2.inOut" }, tm);
        const lab = add(b, "", `left:140px;top:${y - 4}px;font-weight:800;font-size:${fit(label, 36, 720)}px;white-space:nowrap;color:${C.ink}`, esc(label)), tt = t0 + 0.2 + (i / rows.length) * (tm - t0); enter(lab, tt, { x: -18 }, { d: 0.3 }); cue(tt, "pop", 0.4); });
      cue(t0, "rise"); cue(t1, "ding"); s.arm(t1, 0.4);
      const y2 = 16 + rows.length * gap + 14; if (o.chip) { const size = fit(o.chip, 24, 700, "mono"), w = widthOf(o.chip, size, "mono") + 96, e = add(b, "pill hot mono", `left:${r2(460 - w / 2)}px;top:${y2}px;font-size:${size}px`, `${TICK("main", 3)} ${esc(o.chip)}`); s.pop(e, t1 + 0.2, { sound: "bloop" }); }
      if (o.from && o.to) { const fa = fit(o.from, 24, 300, "mono"), w1 = widthOf(o.from, fa, "mono") + 48, w2 = widthOf(o.to, fa, "mono") + 48, x0 = 460 - (w1 + w2 + 100) / 2, t = Math.max(t1 + 0.6, s.at(0.8)), y = Math.min(586, y2 + 84);
        const p1 = add(b, "pill mono", `left:${r2(x0)}px;top:${y}px;font-size:${fa}px`, esc(o.from)), ar = add(b, "", `left:${r2(x0 + w1 + 20)}px;top:${y + 12}px`, ARROW("main")), p2 = add(b, "pill hot mono", `left:${r2(x0 + w1 + 100)}px;top:${y}px;font-size:${fa}px`, esc(o.to)); s.rise(p1, t, { y: 16 }); enter(ar, t + 0.2, { x: -20 }, { d: 0.3 }); s.pop(p2, t + 0.4, { sound: "ding", pan: 0.7 }); }
    },

    // Diagrama de cajas: tú, el agente, tres piezas y el resultado
    diagram(s) {
      const b = s.board(), o = s.o, mids = s.list("nodes", 3, 3), S = s.start; s.bar(); s.need("top", "mid", "end");
      const a = (f) => Math.max(S + 1, s.at(f)), frame = add(b, "card", "left:30px;top:0;width:860px;height:600px"); s.tilt(frame, S + 0.35, { rx: 5, ry: -5 });
      const wire = (d, t) => { const e = add(frame, "none", "left:0;top:0", `<svg width="860" height="600" fill="none" stroke="${C.main}" stroke-width="4" stroke-linecap="round" style="display:block"><path d="${d}"/></svg>`); tl.fromTo(e, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.4, ease: "power2.inOut", immediateRender: true }, t); return e; };
      const node = (str, x, y, hot, t, pan) => { const size = fit(str, 28, 220), w = widthOf(str, size) + 48, e = add(frame, "", `left:${r2(x - w / 2)}px;top:${y - 30}px;width:${r2(w)}px;height:60px;border-radius:12px;border:3px solid ${hot ? C.main : "#3b5a4b"};background:${hot ? "#0b2a1c" : "#101f18"};color:${hot ? C.main : C.ink};font-weight:800;font-size:${size}px;line-height:54px;text-align:center;white-space:nowrap;${hot ? `box-shadow:0 0 26px ${rgba("main", 0.4)}` : ""}`, esc(str)); s.pop(e, t, { pan }); return e; };
      const t1 = a(0.06), t2 = a(0.2), t3 = a(0.38), t4 = a(0.66);
      wire("M430 104V150", t2 - 0.3); wire("M430 214V330M400 196C240 200 160 250 160 330M460 196C620 200 700 250 700 330", t3 - 0.35); wire("M160 394C160 470 330 486 400 500M430 394V470M700 394C700 470 530 486 460 500", t4 - 0.4);
      node(o.top, 430, 74, false, t1, 0.5); node(o.mid, 430, 184, true, t2, 0.5); mids.forEach((m, i) => node(m, 160 + i * 270, 362, false, t3 + i * 0.12, 0.25 + i * 0.25)); const end = node(o.end, 430, 500, true, t4, 0.5); cue(t4, "ding");
      if (o.note) add(frame, "mono", `right:24px;bottom:16px;font-size:18px;color:${C.mute};white-space:nowrap`, esc(o.note)); hop(end, t4 + 0.6, { scale: 1.1 });
    },

    // Cierre del recorrido: todas las tareas giran alrededor de un centro que cambia de texto
    orbit(s) {
      const st = s.stage(), o = s.o, items = numbers(), n = items.length, S = s.start, texts = s.list("center", 1, 3), cx = 500, cy = 360, R = 292;
      const a = (f) => Math.max(S + 0.9, s.at(f)), tJoin = a(0.42), tLast = a(0.8);
      const wires = add(st, "none", "left:0;top:0"), rings = [0, 1].map((i) => add(st, "dot none", `left:${cx - 190 - i * 50}px;top:${cy - 190 - i * 50}px;width:${380 + i * 100}px;height:${380 + i * 100}px;border:3px solid ${C.main}`));
      let lines = "";
      items.forEach((it, i) => { const ang = -Math.PI / 2 + (i / n) * 6.2832, x = cx + Math.cos(ang) * R * 1.12, y = cy + Math.sin(ang) * R, str = `${it.o.n} ${it.o.short || it.o.name}`, size = fit(str, 26, 230, "mono"), w = widthOf(str, size, "mono") + 36, far = 1.42, rot = [-9, 7, -5, 10, -7, 6, -10, 8, 5][i % 9];
        const e = add(st, "mono", `left:${r2(x - w / 2)}px;top:${r2(y - 24)}px;width:${r2(w)}px;height:48px;border-radius:10px;border:2px solid ${C.main};background:#07170f;color:${C.ink};font-size:${size}px;line-height:44px;text-align:center;white-space:nowrap`, `<span style="color:${C.main}">${esc(it.o.n)}</span> ${esc(it.o.short || it.o.name)}`);
        const dx = (x - cx) * (far - 1), dy = (y - cy) * (far - 1), t = S + 0.45 + i * 0.07; tl.fromTo(e, { opacity: 0, x: dx * 1.5, y: dy * 1.5, rotation: rot * 2, scale: 0.7 }, { opacity: 0.85, x: dx, y: dy, rotation: rot, scale: 1, duration: 0.5, ease: E.drop, immediateRender: true }, t); cue(t, "pop", 0.5 + Math.cos(ang) * 0.35);
        tl.to(e, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.6, ease: E.drop }, tJoin + i * 0.04); lines += `<path d="M${r2(cx + Math.cos(ang) * 132)} ${r2(cy + Math.sin(ang) * 132)}L${r2(cx + Math.cos(ang) * (R * 1.12 - 40))} ${r2(cy + Math.sin(ang) * (R - 34))}"/>`; });
      wires.innerHTML = `<svg width="1000" height="760" fill="none" stroke="${C.main}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 9" style="display:block">${lines}</svg>`; enter(wires, tJoin + 0.4, {}, { d: 0.4 });
      const hole = add(st, "dot", `left:${cx - 124}px;top:${cy - 124}px;width:248px;height:248px;border:6px solid ${C.main};background:${C.night};box-shadow:0 0 50px ${rgba("main", 0.5)}`), full = add(st, "dot", `left:${cx - 124}px;top:${cy - 124}px;width:248px;height:248px;background:${C.main};box-shadow:0 0 90px ${rgba("main", 0.7)}`);
      s.pop(hole, S + 0.4, { sound: "ding" }); enter(full, tJoin, { scale: 0.2 }, { d: DD.popRing, ease: E.pop }); cue(tJoin, "slam"); cue(tJoin + 0.1, "whoosh"); s.arm(tJoin, 0.9);
      rings.forEach((r, i) => { r.style.opacity = "0"; tl.fromTo(r, { scale: 0.6, opacity: 0.7 }, { scale: 1, opacity: 0.22, duration: 0.7, ease: "power2.out", immediateRender: false }, tJoin + 0.1 + i * 0.12); });
      // el centro cambia de texto: hueco al llegar, lleno cuando todo se conecta, y el remate al final
      const when = [S + 0.5, tJoin, tLast].slice(0, texts.length);
      const label = texts.map((tx, i) => { const ls = wrap2(tx, 34, 200), size = Math.min(34, ...ls.map((l) => fit(l, 34, 206))); return add(st, "name", `left:${cx - 124}px;top:${r2(cy - (ls.length * size * 1.1) / 2)}px;width:248px;font-size:${size}px;color:${i ? C.night : C.main}`, ls.map(esc).join("<br>")); });
      label.forEach((e, i) => { const t = when[i]; enter(e, t, { scale: 0.5 }, { d: DD.popRing, ease: E.pop }); if (label[i + 1]) tl.set(e, { opacity: 0 }, when[i + 1]); if (i === 2) { hop(full, t, { scale: 1.08 }); cue(t, "ding"); } s.arm(t, 0.5); });
      (o.tags || []).slice(0, 3).forEach((tg, i, all) => { const w = 1000 / all.length, size = fit(tg, 22, w - 80, "mono"), ww = widthOf(tg, size, "mono") + 48, e = add(st, "pill mono", `left:${r2(w * i + w / 2 - ww / 2)}px;top:706px;font-size:${size}px`, esc(tg)); s.rise(e, tLast + 0.2 + i * 0.12, { y: 16 }); });
      steps.fill(n, S);
    },

    // Cierre claro: pregunta, tarjeta del negocio y un cursor que aprieta el botón
    cta(s) {
      const sp = s.split, [x, y, k] = sp ? [CX, 100, 1] : Z.close, bw = sp ? 1560 : 900, qw = sp ? 900 : 900, Q = sp ? 72 : 54, o = s.o, S = s.start, b = add(s.node, "", `left:${x - bw / 2}px;top:${y}px;width:${bw}px;height:880px;transform:scale(${k});transform-origin:50% 0`); s.need("question", "button");
      const ql = wrap2(o.question, Q, qw - 40), qs = Math.min(Q, ...ql.map((l) => fit(l, Q, qw - 20))), acc = norm(o.accent || ""), side = sp ? ";text-align:left" : "", qt = sp ? r2(400 - (ql.length * qs * 1.14 + 80) / 2) : 0, q = add(b, "q", `left:0;top:${qt}px;width:${qw}px;font-size:${qs}px${side}`, ql.map((l) => (acc && norm(l).includes(acc) ? `<em>${esc(l)}</em>` : esc(l))).join("<br>"));
      const qh = ql.length * qs * 1.14, sub = add(b, "q", `left:0;top:${r2(qt + qh + 18)}px;width:${qw}px;font-size:${fit(o.sub || "", sp ? 50 : 42, qw - 20)}px${side}`, esc(o.sub || ""));
      enter(q, S + 0.3, { y: 30 }, { d: 0.5, ease: "power3.out" }); enter(sub, S + 0.7, { y: 30 }, { d: 0.5, ease: "power3.out" }); cue(S + 0.3, "swish"); s.arm(S + 0.7, 0.5);
      const top = sp ? 110 : qh + 84, low = sp ? 770 : 870, cl = sp ? 1010 : 200, card = add(b, "shop", `left:${cl}px;top:${r2(top)}px;width:500px;height:${r2(low - top)}px`), ch = low - top, tile = Math.min(190, ch - 440);
      add(card, "", `left:0;top:0;width:500px;height:${tile}px;background:${C.night}`, [["spark", 80], ["chat", 210], ["bolt", 340]].map(([ic, ix], i) => `<div class="a" style="left:${ix}px;top:${r2(tile / 2 - 42)}px;width:84px;height:84px;border-radius:20px;background:${i === 1 ? C.main : "#0d2a1c"};padding:18px">${iconSvg(s, ic, i === 1 ? "night" : "main")}</div>`).join(""));
      add(card, "", `left:28px;top:${tile + 20}px;font-weight:800;font-size:${fit(o.name || "", 32, 440)}px;white-space:nowrap`, esc(o.name || "")); add(card, "", `left:28px;top:${tile + 66}px;font-size:${fit(o.url || "", 22, 440, 600)}px;color:#6c766f;white-space:nowrap`, esc(o.url || ""));
      add(card, "", `left:28px;top:${tile + 108}px;width:444px;font-size:23px;line-height:1.4;color:#2a342e;overflow:hidden;height:${r2(ch - tile - 108 - 218)}px`, esc(o.about || ""));
      (o.stats || []).slice(0, 3).forEach(([v, l], i) => add(card, "", `left:${28 + i * 148}px;top:${r2(ch - 204)}px;width:148px;text-align:center;border-top:2px solid #e9e7df;padding-top:14px`, `<div style="font-weight:800;font-size:30px;white-space:nowrap">${esc(v)}</div><div style="font-size:18px;color:#7b857d;white-space:nowrap">${esc(l)}</div>`));
      const btn = add(card, "btn", `left:28px;top:${r2(ch - 100)}px;width:444px;height:72px;line-height:72px;text-align:center;background:${C.warm};color:${C.dark};font-size:${fit(o.button, 28, 400)}px;padding:0`, esc(o.button));
      tl.fromTo(card, { opacity: 0, y: 160, rotationX: 24, transformPerspective: 1400 }, { opacity: 1, y: 0, rotationX: 0, duration: 0.8, ease: E.drop, immediateRender: true }, S + 1); cue(S + 1.2, "thud"); s.arm(S + 1, 0.8);
      const cur = add(b, "none", "left:0;top:0", CURSOR), click = Math.max(S + 2.4, s.at(0.8)); tl.fromTo(cur, { opacity: 0, x: cl + 620, y: 860 }, { opacity: 1, x: cl + 360, y: top + ch - 70, duration: 0.7, ease: "power2.inOut", immediateRender: true }, click - 0.8); hop(btn, click, { scale: 1.06 }); hop(cur, click, { scale: 0.8 }); cue(click, "ding"); s.arm(click, 0.5);
      tl.set(steps.el, { opacity: 0 }, S - 0.02);
    },
  };
  const DEFAULT_ENTER = { number: "iris", orbit: "iris", cta: "paper" };
  const numbers = () => scenes.filter((s) => s.o.type === "number").sort((a, b) => a.o.n - b.o.n);

  // ---------- pasos de abajo: uno por tarea, se llenan al pasar por su número
  const steps = { el: null, cells: [], build() { const n = numbers().length, w = n * 54 + (n - 1) * 12; this.el = add(hud, "steps mono", `left:${r2(CX - w / 2)}px;top:${Z.steps}px`); this.el.style.opacity = "0"; this.cells = Array.from({ length: n }, (_, i) => { const c = doc.createElement("div"); c.className = "step"; c.innerHTML = String(i + 1); const f = doc.createElement("i"); f.textContent = String(i + 1); c.appendChild(f); this.el.appendChild(c); f.style.opacity = "0"; return f; }); },
    fill(n, t) { let any = false; this.cells.forEach((f, i) => { if (i < n && !f.done) { f.done = any = true; tl.fromTo(f, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: DD.popRing, ease: E.pop, immediateRender: false }, t); } }); if (any) cue(t, "coin", 0.5); } };

  // ---------- subtítulo arriba: un renglón a la vez; por decir en gris, la actual en color, dichas en blanco
  const WEAK = new Set("a al con de del el en la las lo los mi o para por que se si sin su sus tu tus un una y".split(" "));
  function captionLines(words, size, max) {
    const n = words.length, best = Array(n + 1).fill(null); best[n] = { cost: 0, cuts: [] };
    for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j <= Math.min(n, i + 6); j++) {
      const l = words.slice(i, j).map((w) => w[0]), inner = words.slice(i, j - 1).some((w, k) => /[.,:;?!…]$/.test(w[0]) || words[i + k + 1][1] - w[2] > 0.6), wide = widthOf(l.join(" "), size, 600); if (j > i + 1 && (wide > max || inner)) break;
      const end = /[.,:;?!…]$/.test(l[l.length - 1]), cost = (j - i - 4) ** 2 * 0.5 + (!end && WEAK.has(norm(l[l.length - 1])) ? 6 : 0) + (wide < 200 ? 2 : 0) + best[j].cost; if (!best[i] || cost < best[i].cost) best[i] = { cost, cuts: [j, ...best[j].cuts] };
    }
    let i = 0; return best[0].cuts.map((j) => { const r = words.slice(i, j); i = j; return r; });
  }
  // horizontal: el número y el nombre de la tarea se quedan a la izquierda mientras corre su demostración
  function sideTitle(s) {
    const d = Z.side, it = s.item.o, S = s.start, num = add(s.node, "num", `left:${d.x}px;top:${d.num}px;font-size:170px`, esc("#" + it.n));
    const lines = wrap2(it.name, 60, d.w), fs = Math.min(60, ...lines.map((l) => fit(l, 60, d.w))), name = add(s.node, "name", `left:${d.x}px;top:${d.num + 198}px;text-align:left;font-size:${fs}px`, lines.map(esc).join("<br>"));
    enter(num, S + 0.1, { x: -50 }, { d: 0.45, ease: "power3.out" }); enter(name, S + 0.22, { x: -50 }, { d: 0.45, ease: "power3.out" });
  }
  function captions(s) {
    if (!s.words || s.o.captions === false) return; const d = s.split ? Z.side : null, size = d ? (s.item ? d.fs : 66) : 62, max = d ? d.w : Math.min(W - 180, 1250), words = s.words;
    const L = captionLines(words, size, max), at = (t) => s.voiceAt + t, hot = new Set([].concat(s.o.accent || []).flatMap((a) => norm(a).split(/\s+/)));
    L.forEach((ws, i) => { const wide = widthOf(ws.map((w) => w[0]).join(" "), size, 600), fs = Math.min(size, Math.floor((size * max) / wide)), a = Math.max(s.start + (s.capFrom || 0.02), at(ws[0][1]) - 0.08), b = Math.max(a + 0.1, L[i + 1] ? at(L[i + 1][0][1]) - 0.08 : Math.min(at(ws[ws.length - 1][2]) + 0.5, s.next - TR[s.nextEnter || "none"].pre));
      const e = doc.createElement("div"); e.className = "k"; e.style.fontSize = fs + "px"; if (d) { e.style.left = d.x + "px"; e.style.width = d.w + "px"; e.style.textAlign = "left"; e.style.top = (s.item ? d.cap : s.o.type === "stack" ? d.top : d.free) + "px"; } else { e.style.left = "0"; e.style.width = W + "px"; e.style.top = Z.cap + "px"; }
      ws.forEach((w, j) => { if (j) e.appendChild(doc.createTextNode(" ")); const key = hot.has(norm(w[0])), sp = doc.createElement(key ? "b" : "span"); sp.textContent = w[0]; e.appendChild(sp); tl.set(sp, { color: C.main }, at(w[1])); if (!key) tl.set(sp, { color: C.ink }, Math.max(at(w[2]), at(w[1]) + 0.08)); });
      capLayer.appendChild(e); tl.set(e, { opacity: 1 }, a); tl.set(e, { opacity: 0 }, b); tl.fromTo(e, { y: 14 }, { y: 0, duration: 0.25, ease: "power2.out", immediateRender: false }, a); });
  }
  // portada: la pregunta completa y sola en el cuadro 0; a los 0.9 s sube a su lugar de título y, cuando la voz
  // termina de decirla, deja su sitio al subtítulo
  function hook(s) {
    const o = s.o, [, hy, hw] = Z.hook, ws = String(o.hook || " ").split(/\s+/).filter(Boolean), n = ws.length, tall = H * (shape === "vertical" ? 0.34 : 0.5);
    // todos los cortes en 1 a 5 renglones: gana la letra más grande
    let best = null; for (let m = 0; m < 1 << Math.min(12, n - 1); m++) { const rows = [[]]; ws.forEach((w, i) => { rows[rows.length - 1].push(w); if ((m >> i) & 1 && i < n - 1) rows.push([]); }); if (rows.length > 5) continue; const ls = rows.map((r) => r.join(" ")), size = Math.min(170, (hw * 100) / Math.max(...ls.map((l) => widthOf(l, 100))), tall / (ls.length * 1.1)) - ls.length * 5 - rows.slice(0, -1).filter((r) => WEAK.has(norm(r[r.length - 1]))).length * 14 - rows.filter((r, j) => r.length < 2 && j < rows.length - 1).length * 10; if (!best || size > best.score) best = { score: size, lines: ls }; }
    const lines = best.lines, size = Math.floor(Math.min(170, (hw * 100) / Math.max(...lines.map((l) => widthOf(l, 100))), tall / (lines.length * 1.1))); if (size < 64) fail(s, "la pregunta de la portada es muy larga; déjala en 10 palabras o menos");
    const acc = norm(o.accent || "").split(" ").filter(Boolean), all = ws.map(norm); let a0 = -1; for (let i = 0; i + acc.length <= all.length && acc.length; i++) if (acc.every((w, j) => all[i + j] === w)) a0 = i; if (acc.length && a0 < 0) fail(s, `accent "${o.accent}" no está en la pregunta`);
    let k = 0; const html = lines.map((l) => l.split(" ").map((w) => { const on = a0 >= 0 && k >= a0 && k < a0 + acc.length; k++; return on ? `<em>${esc(w)}</em>` : esc(w); }).join(" ")).join("<br>"), h = size * 1.1 * lines.length, top = shape === "vertical" ? hy : Math.max(110, (H - h) / 2 - 30);
    const e = add(capLayer, "hook", `left:0;top:${r2(top)}px;width:${W}px;font-size:${size}px`, html);
    tl.fromTo(e, { scale: 1, y: 0, opacity: 1 }, { scale: 62 / size, x: s.split ? Z.side.x + Z.side.w / 2 - CX : 0, y: (s.split ? Z.side.top : Z.cap) - top, opacity: 0, duration: 0.55, ease: "power3.inOut", immediateRender: true }, 0.9); cue(0.9, "whoosh"); s.arm(0.9, 0.6); s.capFrom = 1.3;
  }

  // ---------- armado
  let total = 0, done = false, stageOpts = { kind: "tarea", icon: "spark" };
  const Film = {
    colors(o = {}) { for (const k in o) if (!/^#[0-9a-f]{6}$/i.test(o[k])) fail(null, `COLORS.${k} debe ser un color como "#1ef08e"`); Object.assign(C, o); return C; },
    format(name) { if (!SHAPES[name]) { fail(null, `format("${name}") no existe; usa "vertical", "square" o "wide"`); return; } if (scenes.length) fail(null, "format(...) va arriba de film.html, antes de las escenas"); shape = name; Z = SHAPES[name]; W = Z.w; H = Z.h; CX = W / 2; },
    stage(o = {}) { Object.assign(stageOpts, o); },
    scene(id, o = {}) { if (scenes.some((s) => s.id === id)) fail(null, `hay dos escenas "${id}"; cada una lleva su propio id`); if (!TYPES[o.type]) { fail(null, `la escena "${id}" pide type "${o.type}", que no existe. Hay: ${Object.keys(TYPES).join(", ")}`); return; } scenes.push(new Scene(id, o)); },
    finish() {
      if (done) return; done = true; if (!scenes.length) throw new Error("film.html no tiene escenas");
      root.style.cssText = Object.entries({ ...C, glow: rgba("main", 0.55) }).map(([k, v]) => `--${k}:${v}`).join(";");
      bg = layer(1, "none"); play = layer(10); hud = layer(20); wipe = layer(30); capLayer = layer(50);
      if (scenes[0].o.type !== "stack") fail(scenes[0], "la primera escena es type \"stack\": trae la portada (hook)");
      let at = 0, item = null;
      scenes.forEach((s, i) => { const o = s.o, v = o.voice === false ? null : D.voice[o.voice || s.id]; if (!v && o.voice !== false) fail(s, `no tiene voz: falta el renglón "${o.voice || s.id}" en lines.json (o pon voice: false)`);
        if (o.enter && !TR[o.enter]) { fail(s, `enter "${o.enter}" no existe; usa ${Object.keys(TR).slice(1).join(", ")}`); o.enter = null; }
        if (o.type === "number") item = s; else if (o.type === "orbit" || o.type === "cta") item = null; s.item = o.type === "number" ? null : item;
        s.index = i; s.enter = i ? o.enter || DEFAULT_ENTER[o.type] || "streak" : "none"; s.glyph = s.item ? two(s.item.o.n) : "✦"; s.start = r2(at); s.length = (D.beats[s.id] || 12) * BEAT + clamp(Number(o.extra) || 0, 0, 4); at += s.length; s.next = r2(at);
        s.voice = v; s.words = v ? v.words : null; s.voiceAt = s.start + (o.lead ?? (i ? 0.3 : 0.2)); s.speech = v ? v.seconds : Math.max(2, s.length - 1.6); s.voiceEnd = v ? s.voiceAt + v.seconds : s.start; s.settled = s.start; });
      total = r2(at); scenes.forEach((s, i) => { const n = scenes[i + 1]; s.nextEnter = n ? n.enter : null; s.end = n ? r2(n.start - TR[n.enter].pre) : total; });
      const ns = numbers(); ns.forEach((s, i) => { if (s.o.n !== i + 1) fail(s, `los números van seguidos desde 1; éste debería ser n: ${i + 1}`); }); if (ns.length < 2 || ns.length > 9) fail(null, "lleva de 2 a 9 escenas type \"number\"");
      backdrop(); steps.build();
      scenes.forEach((s, i) => {
        s.node = add(play, i ? "s" : "s on", `left:0;top:0;width:${W}px;height:${H}px;z-index:${i + 1}${s.o.type === "cta" ? "" : ""}`); if (s.o.type === "cta") s.node.className += " cta";
        if (i) { tl.set(s.node, { opacity: 1 }, s.start); cutOf = `cut--${s.id}--${s.enter}`; TR[s.enter].run(s, s.start); cutOf = ""; } if (scenes[i + 1]) tl.set(s.node, { opacity: 0 }, s.next);
        if (!i) hook(s);
        TYPES[s.o.type](s); if (s.split && s.item) sideTitle(s); captions(s);
        const n = scenes[i + 1]; if (n && s.leaveAt) s.leaveAt(n.start - TR[n.enter].pre + 0.1);
      });
      const clock = { t: 0 }; tl.fromTo(clock, { t: 0 }, { t: total, duration: total, ease: "none", onUpdate() { for (const f of frames) if (!f.s || (clock.t >= f.s.start - 0.1 && clock.t <= f.s.next + 0.1)) f.fn(clock.t); } }, 0); for (const f of frames) f.fn(f.s ? f.s.start : 0);
      G.__cues = cues; G.__timelines = G.__timelines || {}; G.__timelines.main = tl;
      G.__film = { shape, width: W, height: H, seconds: total, problems, warnings, cues, frames: frames.map((f) => ({ s: f.s || { start: 0, next: total }, fn: f.fn })), scenes: scenes.map((s) => ({ id: s.id, label: s.o.label || s.o.name || s.id, start: s.start, end: s.end, next: s.next, rest: TR[s.enter].rest, pre: TR[s.enter].pre, soft: s.o.type === "number" ? false : !!s.o.soft, voice: s.voice ? s.o.voice || s.id : null, voiceAt: r2(s.voiceAt), voiceEnd: r2(s.voiceEnd), settled: r2(s.settled - s.start), hold: 2.5 })) };
    },
  };
  G.Film = Film; G.colors = Film.colors; G.scene = Film.scene; G.format = Film.format; G.stage = Film.stage;
})(typeof window !== "undefined" ? window : globalThis);

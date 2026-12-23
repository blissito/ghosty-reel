// desde cero · motor. NO SE EDITA: el video vive en film.html.
// Da tiempo, voz, subtítulos, cámara y piezas sueltas. No trae portada, colores, botón ni acomodo propios: eso lo decide
// la dirección de cada video. Corre igual en el navegador y en tools/build.mjs (DOM y gsap simulados): sin reloj ni azar.
(function (G) {
  "use strict";
  const D = G.FILM_DATA, doc = G.document, root = doc.getElementById("root"), tl = G.gsap.timeline({ paused: true });
  // Lienzo y zona donde un texto se lee en cualquier red. En vertical, arriba, abajo y a la derecha van los botones de la app.
  const SHAPES = {
    vertical: { w: 1080, h: 1920, top: 240, bottom: 1400, cap: 1270, side: 60 },
    square: { w: 1080, h: 1080, top: 56, bottom: 1024, cap: 920, side: 76 },
    wide: { w: 1920, h: 1080, top: 56, bottom: 1024, cap: 920, side: 76 },
  };
  let shape = SHAPES[D.shape] ? D.shape : "vertical", Z = SHAPES[shape], W = Z.w, H = Z.h, BEAT = 0.5;
  const scenes = [], stages = [], problems = [], warnings = [], cues = [], frames = [], clips = [], moves = [], touches = [], solids = [];
  const fail = (s, m) => problems.push(s ? `escena "${s.id}": ${m}` : m), warn = (s, m) => warnings.push(s ? `escena "${s.id}": ${m}` : m);
  const r3 = (v) => +(+v).toFixed(3), short = (s, n = 34) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

  // ---------- colores: los nombres los pone cada video
  const C = {}, col = (c) => C[c] || c, isHex = (c) => /^#[0-9a-f]{6}$/i.test(c);
  const tint = (svg) => String(svg).replace(/(fill|stroke|stop-color)="([a-zA-Z]\w*)"/g, (m, k, n) => (C[n] ? `${k}="${C[n]}"` : m));
  const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const contrast = (a, b) => { a = col(a); b = col(b); if (!isHex(a) || !isHex(b)) return 21; const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const color = (s, c, what) => { const v = col(c); if (!isHex(v) && !/^(rgba?|transparent)/.test(String(v))) fail(s, `${what}: "${c}" no es un color; usa "#rrggbb" o un nombre de colors({…})`); return v; };

  // ---------- letra: ancho real de cada fuente (lo mide build.mjs)
  const widthOf = (str, size, font = "title", track = 0) => { const T = D.advance[font]; let w = 0; for (const ch of String(str)) w += (T[ch] ?? T.M ?? 600) / 1000 + track; return w * size; };
  const balance = (str, n, font, track) => {
    const w = str.split(/\s+/).filter(Boolean); n = Math.min(n, w.length); let best = null;
    const go = (i, left, acc, worst) => {
      if (best && worst >= best.worst) return;
      if (left === 1) { const l = w.slice(i).join(" "), m = Math.max(worst, widthOf(l, 100, font, track)); if (!best || m < best.worst) best = { worst: m, lines: [...acc, l] }; return; }
      for (let j = i + 1; j <= w.length - left + 1; j++) { const l = w.slice(i, j).join(" "); go(j, left - 1, [...acc, l], Math.max(worst, widthOf(l, 100, font, track))); }
    };
    go(0, n, [], 0); return best || { worst: 1, lines: [" "] };
  };
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9.%$ ]/g, "").replace(/\.+(?= |$)/g, "").trim();
  const WEAK = new Set("a al con de del el en la las lo los mi o para por que se si sin su sus tu tus un una y".split(" "));

  // ---------- línea de tiempo
  const make = (host, css, html = "", cls = "") => { const e = doc.createElement("div"); if (cls) e.className = cls; e.style.cssText = "position:absolute;" + css; e.innerHTML = html; host.appendChild(e); return e; };
  const cue = (t, name, pan = 0.5) => cues.push({ t: r3(t), s: name, p: r3(pan) });
  const tween = (el, a, b, t, first = false) => tl.fromTo(el, a, { ...b, immediateRender: first }, t);
  const carried = make(root, "left:0;top:0;width:100%;height:100%;z-index:400;pointer-events:none");
  const capLayer = make(root, "left:0;top:0;width:100%;height:100%;z-index:500;pointer-events:none"); capLayer.setAttribute("data-role", "captions");

  // ---------- lo que declara el video
  let dir = null, scored = false, score = { mood: "warm", bpm: 120 };
  const CAP = { style: D.caption || "box", colors: {}, big: [], y: null, size: 60, font: "body", color: "#ffffff", active: "#ffffff", bg: "#111111", edge: null, round: 16, words: 5, upper: false };
  // curvas medidas de la casa (assets/curves.js). `bounce` de direction regula cuánto se pasan antes de asentarse (0 = sobrio, 1 = lo medido)
  const SC = G.SpringCurves, bouncy = (o = {}) => Math.min(1.5, Math.max(0, o.bounce ?? (dir && dir.bounce) ?? 0.7));
  // llega y se asienta: lo que se pasa se topa en `px`, para que un viaje largo no rebote de más
  const settle = (dist, o, px = 34) => SC.ease("dropSettle", { amount: bouncy(o) * Math.min(1, px / (0.406 * Math.max(1, Math.abs(dist)))) });
  const decor = (e) => !!(e.o.decor || (e.o.bleed && e.o.over)); // luces y fondos: no cuentan como contenido
  const DIRECTION = { twist: "qué espera quien lo ve y qué pasa en su lugar: el giro, el chiste o la sorpresa", motion: "cómo se mueve este mundo: qué pesa, qué rebota, qué va preciso", idea: "qué entiende quien lo ve y cómo se cuenta con imágenes", world: "dónde ocurre, de qué está hecho y qué luz tiene", camera: "qué hace la cámara a lo largo del video", sound: "qué debe sentir quien lo oye y qué música lo da" };

  // un solo motor 3D para todas las piezas (el navegador permite pocos) y un cuarto de luces para que metal y vidrio tengan qué reflejar
  let studio3 = null;
  const studio = (T) => {
    if (studio3) return studio3; const gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setClearColor(0, 0); gl.outputColorSpace = T.SRGBColorSpace; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
    const room = new T.Scene(), panel = (x, y, z, w, h, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.background = new T.Color(0.32, 0.33, 0.36); panel(0, 5, 0, 6, 6, 5); panel(-5, 1, 2, 3, 5, 3.4); panel(5, 1.5, -1, 2, 5, 2.4); panel(0, 1, 6, 5, 2, 1.6);
    const pm = new T.PMREMGenerator(gl); studio3 = { gl, env: pm.fromScene(room, 0.03).texture }; return studio3;
  };

  // las letras del video, para lo que se dibuja dentro de una pantalla 3D (una imagen SVG no ve las fuentes de la página)
  let faces = null;
  const fontFaces = () => (faces ??= Promise.all(Object.entries(D.fonts || {}).map(async ([k, f]) => { const b = new Uint8Array(await (await fetch("assets/" + f)).arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return `@font-face{font-family:"${k === "title" ? "Title" : "Body"}";src:url(data:font/ttf;base64,${btoa(s)})}`; })).then((a) => a.join("")));

  // ---------- transiciones: siempre lleva la cámara o un objeto. Empiezan `dur` antes de la escena y terminan en su inicio
  const clipOf = (s) => (s.clipped || []).map((c) => doc.getElementById(`gvclip-${c.k}`));
  const VIA = {
    // misma toma: no cambia el escenario; la cámara sigue y se suman piezas
    stay: { dur: 0, run() {} },
    // la cámara se recorre hacia un lado: la escena que sigue está pegada a la anterior
    pan: { dur: 0.8, run(p, n, t, d, v) {
      const D4 = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] }, [x, y] = D4[v.to || "right"] || (fail(n, `via pan: to "${v.to}" no existe; usa right, left, up o down`), D4.right), o = { duration: d, ease: v.ease || "power3.inOut" };
      for (const e of [p.stage.node, ...clipOf(p)]) tween(e, { x: 0, y: 0 }, { x: -x * W, y: -y * H, ...o }, t);
      const g = p.taken; if (g && p.rider !== g) tween(g, { x: g.at.x, y: g.at.y }, { x: g.at.x - x * W, y: g.at.y - y * H, ...o }, t);
      for (const e of [n.stage.node, ...clipOf(n)]) tween(e, { x: x * W, y: y * H }, { x: 0, y: 0, ...o }, t); } },
    // la cámara se mete en un punto o en una pieza, y adentro está la escena que sigue
    into: { dur: 1, run(p, n, t, d, v) {
      const c = p.spot(v, n), far = Math.hypot(Math.max(c.x, W - c.x), Math.max(c.y, H - c.y)), at = `${r3(c.x)}px ${r3(c.y)}px`, o = { duration: d, ease: v.ease || "power2.inOut" }, k = v.zoom || Math.min(9, (far * 1.15) / c.r);
      tween(p.stage.node, { scale: 1 }, { scale: k, transformOrigin: at, ...o }, t);
      tween(n.stage.node, { clipPath: `circle(0px at ${at})` }, { clipPath: `circle(${r3(far * 1.06)}px at ${at})`, ...o }, t);
      tween(n.stage.world, { scale: v.from || 0.55 }, { scale: 1, transformOrigin: at, ...o }, t); p.dropRiders(t, d * 0.5); } },
    // la cámara se aleja: la escena anterior se hace chica y resulta ser algo dentro de la que sigue
    back: { dur: 1, run(p, n, t, d, v) {
      const x = v.x ?? W / 2, y = v.y ?? H / 2, k = (v.w || W * 0.4) / W, o = { duration: d, ease: v.ease || "power2.inOut" };
      tl.set(p.stage.node, { zIndex: 300 }, t); tween(p.stage.node, { x: 0, y: 0, scale: 1, borderRadius: "0px" }, { x: x - W / 2, y: y - H / 2, scale: k, borderRadius: `${r3((v.round || 0) / k)}px`, transformOrigin: "50% 50%", ...o }, t);
      tween(n.stage.world, { scale: v.zoom || 2.2 }, { scale: 1, transformOrigin: `${r3(x)}px ${r3(y)}px`, ...o }, t); p.fadeAfter = 0.3;
      const e = p.taken; if (e && p.rider !== e) { tween(e, { ...e.at }, { ...e.at, x: x + (e.c.x - W / 2) * k - e.home.x, y: y + (e.c.y - H / 2) * k - e.home.y, scale: e.at.scale * k, ...o }, t); tl.to(e, { opacity: 0, duration: 0.3 }, n.start); } } },
    // una pieza de la escena anterior viaja, llega a su lugar en la que sigue y trae consigo el escenario nuevo
    carry: { dur: 1, run(p, n, t, d, v) {
      const e = p.rider; if (!e) { fail(n, `via carry: la escena "${p.id}" no tiene una pieza con name: "${v.piece}"`); return; }
      const a = { ...e.c }, to = { x: v.x ?? a.x, y: v.y ?? a.y }, far = Math.hypot(W, H), o = { duration: d, ease: v.ease || "power2.inOut" }, k = v.w ? v.w / e.size.w : e.at.scale;
      tween(n.stage.node, { clipPath: `circle(0px at ${r3(a.x)}px ${r3(a.y)}px)` }, { clipPath: `circle(${r3(far)}px at ${r3(to.x)}px ${r3(to.y)}px)`, ...o }, t);
      p.place(e, t, { ...to, scale: k, dur: d, ease: o.ease }); p.stage.pieces.pop(); n.take(e); } },
    // un objeto cruza el cuadro y detrás de él ya está la escena que sigue
    pass: { dur: 1, run(p, n, t, d, v) {
      const w = v.w || W * 0.5, h = v.h || w, left = (v.to || "left") === "left", y = v.y ?? H / 2; if (!v.draw) fail(n, 'via pass necesita draw: "<svg…>" con el objeto que cruza'); if (h < H * 0.95) fail(n, `via pass: el objeto mide ${Math.round(h)} de alto y se vería la raya del cambio arriba y abajo de él; dale h: ${H} o más`);
      const e = make(carried, `left:${r3(-w / 2)}px;top:${r3(y - h / 2)}px;width:${r3(w)}px;height:${r3(h)}px;opacity:0`, tint(v.draw || "")), A = left ? W + w / 2 : -w / 2, B = left ? -w / 2 : W + w / 2, o = { duration: d, ease: v.ease || "power1.inOut" };
      tl.set(e, { opacity: 1 }, t); tween(e, { x: A }, { x: B, ...o }, t); tl.set(e, { opacity: 0 }, t + d);
      const hide = (x) => (left ? [`inset(0px 0px 0px ${r3(x)}px)`, `inset(0px ${r3(W - x)}px 0px 0px)`] : [`inset(0px ${r3(W - x)}px 0px 0px)`, `inset(0px 0px 0px ${r3(x)}px)`]);
      const [n0, p0] = hide(A), [n1, p1] = hide(B);
      for (const q of [n.stage.node, ...clipOf(n)]) tween(q, { clipPath: n0 }, { clipPath: n1, ...o }, t); for (const q of [p.stage.node, ...clipOf(p)]) tween(q, { clipPath: p0 }, { clipPath: p1, ...o }, t); p.dropRiders(t + d * 0.45, 0.15); } },
    // la propia del video: run({ from, to, layer, t, dur, tl, make, W, H }) mueve los dos escenarios
    own: { dur: 1, run(p, n, t, d, v) {
      if (typeof v.run !== "function") { fail(n, "via own necesita run: (c) => { … } que mueva c.from y c.to"); return; } let used = 0, seen = Infinity;
      const own = {}; for (const [k, i] of [["to", 1], ["from", 1], ["fromTo", 2], ["set", 1]]) own[k] = (...a) => { const at = a[i + 1]; if (!a[0] || typeof at !== "number" || at < t - 0.01 || at + (k === "set" ? 0 : a[i].duration ?? 0.5) > t + d + 0.02) fail(n, `via own: c.tl.${k}() necesita una pieza y un tiempo entre c.t y c.t + c.dur`); else { used++; if (a[0] === n.stage.node) seen = Math.min(seen, at); if (k === "fromTo" && a[2].immediateRender === undefined) a[2] = { ...a[2], immediateRender: false }; tl[k](...a); } return own; };
      const layer = make(carried, "left:0;top:0;width:100%;height:100%;opacity:0"); tl.set(layer, { opacity: 1 }, t); v.run({ from: p.stage.node, to: n.stage.node, layer, t, dur: d, tl: own, make: (css, html) => make(layer, css, tint(html || "")), W, H }); tl.set(layer, { opacity: 0 }, t + d); if (seen === Infinity) fail(n, "via own no mueve c.to: la escena nueva entraría de golpe, en corte seco");
      else if (seen > t + 0.02) { tl.set(n.stage.node, { opacity: 0 }, t); tl.set(n.stage.node, { opacity: 1 }, r3(seen - 0.002)); } // no asoma antes de que le toque
      p.dropRiders(t); } },
  };

  // ---------- escenario: uno por toma. Capas por profundidad (la cámara las mueve distinto) y una fija para textos
  class Stage {
    constructor(s) {
      this.scenes = [s]; this.pieces = []; this.cams = []; this.layers = new Map(); const [a, b] = [].concat(s.bg);
      this.node = make(root, `left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;z-index:${10 + stages.length};background:${b ? `linear-gradient(${a}, ${b})` : a}`, "", stages.length ? "s" : "s on");
      this.world = make(this.node, "left:0;top:0;width:100%;height:100%"); this.air = make(this.world, "left:0;top:0;width:100%;height:100%"); stages.push(this);
    }
    layer(depth) {
      if (!this.layers.has(depth)) this.layers.set(depth, depth === 0 ? make(this.node, "left:0;top:0;width:100%;height:100%;z-index:100") : make(this.air, `left:0;top:0;width:100%;height:100%;z-index:${Math.round(depth * 10)};transform-origin:0 0`));
      return this.layers.get(depth);
    }
    film() { // la cámara, ya con todas las capas creadas
      if (!this.cams.length) return; const view = (c, d) => { const k = 1 + (c.zoom - 1) * d; return { scale: k, x: W / 2 - k * (W / 2 + (c.x - W / 2) * d), y: H / 2 - k * (H / 2 + (c.y - H / 2) * d) }; };
      for (const [d, el] of this.layers) { if (!d) continue; let last = view({ x: W / 2, y: H / 2, zoom: 1 }, d), first = true; for (const c of this.cams) { const to = view(c, d); if (!c.dur) { tl.set(el, to, c.t); if (first) G.gsap.set(el, to); } else tween(el, last, { ...to, duration: c.dur, ease: c.ease }, c.t, first); last = to; first = false; } }
      let turn = 0; if (!this.cams[0].dur && this.cams[0].rotate) G.gsap.set(this.world, { rotation: (turn = this.cams[0].rotate) }); for (const c of this.cams) if (c.rotate !== turn) { tween(this.world, { rotation: turn }, { rotation: c.rotate, duration: c.dur || 0.01, ease: c.ease, transformOrigin: "50% 50%" }, c.t); turn = c.rotate; }
    }
  }

  // ---------- una escena: un renglón de voz
  class Scene {
    constructor(id, o, build) { this.drawn = []; Object.assign(this, { id, o, build, els: [], done: 0, read: 0, alive: 0, modes: [] }); }
    // --- tiempo
    beat(n = 0) { return r3(this.start + n * BEAT); }
    at(sec = 0) { return r3(this.start + sec); }
    word(text, nth = 1) {
      const ws = this.words; if (!ws) { fail(this, `no tiene voz, así que word("${text}") no existe; usa s.beat(n)`); return this.start + 1; }
      const want = norm(text).split(/\s+/), all = ws.map((w) => norm(w[0])); let seen = 0;
      for (let i = 0; i + want.length <= all.length; i++) if (want.every((w, j) => all[i + j] === w) && ++seen === nth) return this.voiceAt + ws[i][1];
      fail(this, `la voz no dice "${text}"${nth > 1 ? ` ${nth} veces` : ""}. Palabras: ${ws.map((w) => w[0]).join(" ")}`); return this.start + 1;
    }
    _time(t, what) { if (typeof t !== "number" || !isFinite(t)) { fail(this, `${what} necesita un tiempo: s.beat(n), s.at(segundos) o s.word("palabra"). Llegó: ${String(t)}`); return this.start + 1; } if (t < this.start - 0.01) fail(this, `${what} empieza antes que la escena; usa s.beat(n) o s.word("palabra")`); return t; }
    _busy(t, d) { this.done = Math.max(this.done, t + d); if (d > 0) moves.push([r3(t), r3(t + d)]); }

    // --- piezas. x, y = centro; en text, y = borde de arriba y x según align
    _put(kind, b, css, html, o) {
      const name = o.name || kind, ride = this.ride && o.name === this.ride, depth = ride ? 0 : o.depth ?? (kind === "text" ? 0 : 1);
      const e = make(ride ? carried : this.stage.layer(depth), `left:${r3(b.x)}px;top:${r3(b.y)}px;width:${r3(b.w)}px;height:${r3(b.h)}px;${o.z ? `z-index:${Math.round(o.z)};` : ""}`, `<div class="w"><div class="v"><div class="n" style="${css}${o.css ? ";" + o.css : ""}">${html}</div></div></div>`, `o piece--${this.id}`);
      // el protagonista sale marcado como data-role="hero": con eso la revisión de cuadros mide si se ve
      if (o.hero) e.setAttribute("data-role", "hero"); e.setAttribute("data-kind", kind);
      e.inner = e.querySelector(".n"); e.hit = e.querySelector(".v"); e.inner.piece = e.hit.piece = e.piece = e; e.kind = kind; e.name = name; e.depth = depth; e.size = { w: b.w, h: b.h }; e.home = { x: b.x + b.w / 2, y: b.y + b.h / 2 }; e.c = { ...e.home, r: Math.min(b.w, b.h) / 2 }; e.at = { x: 0, y: 0, scale: 1, rotation: o.turn || 0 }; e.q = (sel) => e.querySelector(sel); e.owner = this; e.o = o;
      if (o.turn) G.gsap.set(e, { rotation: o.turn }); if (ride) { this.rider = e; tl.set(e, { opacity: 0 }, 0); tl.set(e, { opacity: 1 }, this.start); }
      if (o.veil) { G.gsap.set(e.inner, { filter: `blur(${o.veil}px)` }); tween(e.inner, { filter: `blur(${o.veil}px)` }, { filter: "blur(0px)", duration: 0.7, ease: "power2.inOut" }, 0.9); }
      e.box = { el: e, ...b, kind, name, o, t0: this.start, t1: Infinity }; this.stage.pieces.push(e.box); this.els.push(e); return e;
    }
    text(str, o = {}) {
      const font = o.font === "body" ? "body" : "title", track = o.track || 0, lead = o.lead || 1.12, align = o.align || "left", x = o.x ?? (align === "center" ? W / 2 : align === "right" ? W - Z.side - 20 : Z.side + 20), max = o.w || (align === "center" ? 2 * Math.min(x - Z.side, W - Z.side - x) : align === "right" ? x - Z.side : W - Z.side - x);
      if (str == null || String(str).trim() === "") { fail(this, "un texto llegó vacío"); str = "—"; } str = String(o.upper ? String(str).toUpperCase() : str); let size = o.size || 72;
      let lines = /\n/.test(str) ? str.split("\n").map((l) => l.trim()).filter(Boolean) : null; if (!lines) for (let n = 1; n <= (o.lines || 3); n++) { const b = balance(str, n, font, track); lines = b.lines; if ((b.worst * size) / 100 <= max) break; }
      const wide = Math.max(...lines.map((l) => widthOf(l, size, font, track))); if (wide > max) { const fit = Math.floor((size * max) / wide); if (fit < size * 0.6 || fit < 40) fail(this, `el texto «${short(str)}» no cabe en ${Math.round(max)} px; acórtalo, súbele lines o bájale size`); size = fit; }
      if (size < 40) fail(this, `el texto «${short(str)}» sale de ${size} px; en el celular se lee desde 40`);
      const w = Math.max(...lines.map((l) => widthOf(l, size, font, track))) + 4, h = size * lead * lines.length, bg = [].concat(o.on || this.bg), ink = color(this, o.color || (Math.min(...bg.map((b) => contrast("#ffffff", b))) >= 3 ? "#ffffff" : "#111111"), `el color del texto «${short(str)}»`);
      if (Math.min(...bg.map((b) => contrast(ink, b))) < 3) fail(this, `el texto «${short(str)}» casi no se lee sobre ${bg.join(" y ")}; cambia color, o di con on: "#rrggbb" qué color tiene detrás`);
      const e = this._put("text", { x: align === "center" ? x - w / 2 : align === "right" ? x - w : x, y: o.y ?? Z.top + 20, w, h }, "", lines.map((l) => `<div class="m"><span class="up">${esc(l)}</span></div>`).join(""), { ...o, name: o.name || `«${short(lines.join(" "))}»` });
      e.inner.style.cssText += `;font-family:${font === "body" ? "Body" : "Title"},sans-serif;font-size:${size}px;line-height:${lead};letter-spacing:${track}em;color:${ink};text-align:${align};white-space:nowrap`; e.words = str.split(/\s+/).length; e.lines = lines; e.tall = size * lead; return e;
    }
    _frame(o, w, h) { w = o.w || w; h = o.h || (o.w && !h ? o.w : h || w); return { x: (o.x ?? W / 2) - w / 2, y: (o.y ?? H / 2) - h / 2, w, h }; }
    svg(markup, o = {}) { const ink = this._ink(String(markup), o); this.drawn.push({ key: String(markup).replace(/#[0-9a-f]{3,8}\b|[-\d.,\s]+/gi, ""), o }); const b = this._frame(o, 600), raw = /^\s*<svg/i.test(markup); const made = this._put("svg", b, "", raw ? tint(markup).replace(/<svg/i, '<svg width="100%" height="100%"') : `<svg viewBox="${o.view || `0 0 ${r3(b.w)} ${r3(b.h)}`}" width="100%" height="100%" style="display:block;overflow:visible">${tint(markup)}</svg>`, o); if (made) made.ink = ink; return made; }
    // dónde quedan las letras de un dibujo (en fracciones de su alto) y si algo se sale de su propio viewBox. Con transform no se puede saber: se omite
    _ink(m, o) {
      const own = /^\s*<svg/i.test(m), v = (own ? (m.match(/viewBox="([^"]+)"/i) || [])[1] : o.view) || "", [vx, vy, vw, vh] = v.split(/[\s,]+/).map(Number), out = []; if (!(vh > 0) || /<(g|svg)\b[^>]*transform=/i.test(m)) return out;
      const at = (tag, k) => Number((tag.match(new RegExp(`\\s${k}="(-?[\\d.]+)"`)) || [])[1]);
      for (const q of m.matchAll(/<text\b([^>]*)>([^<]*)/gi)) { const y = at(q[1], "y"), f = at(q[1], "font-size") || 16; if (!/transform=/.test(q[1]) && y >= 0 && q[2].trim()) out.push({ text: q[2].trim(), top: (y - f * 0.75 - vy) / vh, low: (y + f * 0.2 - vy) / vh }); }
      if (own && !o.bleed && !/overflow[:=]"?\s*visible/i.test(m) && !/<(defs|clipPath|mask|symbol)\b/i.test(m)) for (const q of m.matchAll(/<circle\b([^>]*)>/gi)) { const x = at(q[1], "cx"), y = at(q[1], "cy"), k = at(q[1], "r"); if (/transform=/.test(q[1]) || !(k > 0) || !(x + y > -1e6)) continue; if (x > vx && x < vx + vw && y > vy && y < vy + vh && (x - k < vx - 2 || x + k > vx + vw + 2 || y - k < vy - 2 || y + k > vy + vh + 2)) { fail(this, `en el dibujo "${o.name || "svg"}" el círculo cx ${x}, cy ${y}, r ${k} sale cortado por su viewBox (${v}); mételo completo o agranda el viewBox`); break; } }
      return out;
    }
    html(markup, o = {}) { return this._put("html", this._frame(o, 600), "", tint(markup), o); }
    rect(o = {}) { return this._put("rect", this._frame(o, 400, 200), `background:${o.color ? color(this, o.color, "rect") : "transparent"};border-radius:${o.round || 0}px`, "", o); }
    photo(file, o = {}) { this._file(file); return this._put("photo", this._frame(o, 640), `overflow:hidden;border-radius:${o.round || 0}px`, `<img src="assets/${file}" style="display:block;width:100%;height:100%;object-fit:${o.fit || "cover"};object-position:${o.focus || "50% 50%"}">`, { ...o, name: o.name || file }); }
    // lienzo propio: draw(ctx, segundos desde el inicio de la escena, { W, H }) se llama en cada cuadro
    paint(draw, o = {}) { const b = this._frame(o, W, H), e = this._put("paint", b, "", `<canvas width="${Math.round(b.w)}" height="${Math.round(b.h)}" style="display:block;width:100%;height:100%"></canvas>`, o), cv = e.querySelector("canvas"), x = cv && cv.getContext("2d"); if (x) this.frame((t) => { x.clearRect(0, 0, b.w, b.h); draw(x, Math.max(0, t - this.start), { W: b.w, H: b.h }); }); return e; }
    // 3D de verdad sobre el dibujo: three.js en un lienzo transparente. build(T, k) arma el mundo y regresa (t) => …, que se llama en cada
    // cuadro con los segundos desde que abre la escena. k: { scene, camera, W, H, load(archivo.glb), fit(objeto) }
    three(build, o = {}) {
      const b = this._frame(o, W, H), pad = 1 + 2 * (o.pad || 0), w = Math.round(b.w * pad), h = Math.round(b.h * pad), e = this._put("three", b, "", `<canvas width="${w}" height="${h}" style="position:absolute;left:${-50 * (pad - 1)}%;top:${-50 * (pad - 1)}%;width:${100 * pad}%;height:${100 * pad}%"></canvas>`, o); this.alive++; solids.push(e); if (solids.length > 6) fail(this, "hay más de 6 piezas 3D; el video tardaría demasiado");
      const T = G.THREE; if (!T) return e; // en el ensayo no hay 3D: se revisa sólo el acomodo
      const S3 = studio(T), scene = new T.Scene(), camera = new T.PerspectiveCamera((2 * Math.atan(Math.tan(((o.fov || 28) * Math.PI) / 360) * pad) * 180) / Math.PI, w / h, 0.05, 100), ctx = e.querySelector("canvas").getContext("2d"), key = new T.DirectionalLight(0xffffff, 2.2), rim = new T.DirectionalLight(0xffffff, 1.4);
      camera.position.set(0, 0.35, 4.6); camera.lookAt(0, 0, 0); key.position.set(-2.5, 4, 4); rim.position.set(3, 2, -4); scene.environment = S3.env; scene.add(key, rim);
      const k = { scene, camera, key, rim, W: w, H: h, load: (f) => { this._file(f); return new T.GLTFLoader().loadAsync("assets/" + f).then((g) => g.scene); },
        // centra el objeto y lo deja de tamaño 1 (su lado más largo), para no adivinar en qué unidades viene
        fit(obj) { const box = new T.Box3().setFromObject(obj), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3()), g = new T.Group(), f = 1 / Math.max(size.x, size.y, size.z, 1e-6); obj.position.sub(mid); g.add(obj); g.scale.setScalar(f); g.userData.size = size.multiplyScalar(f); const out = new T.Group(); out.add(g); out.userData.size = g.userData.size; return out; } };
      let step = null, now = this.start; const draw = (t) => { now = t; if (!step) return; step(Math.max(0, t - this.start)); S3.gl.setSize(w, h, false); S3.gl.render(scene, camera); ctx.clearRect(0, 0, w, h); ctx.drawImage(S3.gl.domElement, 0, 0, w, h); };
      const ready = Promise.resolve().then(() => build(T, k)).then((f) => { step = typeof f === "function" ? f : () => {}; draw(now); }).catch((err) => { console.error(`escena "${this.id}", 3D: ${err.message}`); ctx.fillStyle = "#ff00aa"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#ffffff"; ctx.font = "600 34px sans-serif"; ctx.fillText(`3D: ${String(err.message).slice(0, 60)}`, 20, 60); });
      ((G.__hf ??= {}).buildReady ??= {})[`solid${solids.length}`] = ready; G.addEventListener("hf-seek", (ev) => ev.detail && ev.detail.waitUntil && ev.detail.waitUntil(ready));
      frames.push({ s: this, fn: draw }); return e;
    }
    // un objeto .glb de assets/, iluminado y con sombra. Pose en grados; `spin`: cuánto gira solo por segundo
    model(file, o = {}) {
      this._file(file); if (!/\.glb$/i.test(file)) fail(this, `s.model("${file}"): sólo archivos .glb de assets/`);
      return this._posed((T, k) => k.load(file), { ...o, name: o.name || file });
    }
    // un celular o una laptop en 3D con TU pantalla adentro: `screen` es un dibujo SVG (con `view` de su tamaño) o una foto de assets/.
    // s.screen(pieza, t, otraPantalla) la cambia
    device(kind, o = {}) {
      const SHAPE = { phone: { w: 0.48, h: 1, view: "0 0 480 1000" }, laptop: { w: 1.5, h: 0.94, view: "0 0 1500 940" } }[kind]; if (!SHAPE) { fail(this, `device: "${kind}" no existe; usa "phone" o "laptop"`); return this.device("phone", o); }
      const screens = [], view = o.view || SHAPE.view; let mat = null;
      const e = this._posed(async (T, k) => {
        const paint = async (src) => {
          const c = G.document.createElement("canvas"); c.width = kind === "phone" ? 720 : 1500; c.height = Math.round((c.width * SHAPE.h) / SHAPE.w); const x = c.getContext("2d"); let url = "assets/" + src;
          if (/</.test(src)) { const face = await fontFaces(), body = tint(src); url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${view}" width="${c.width}" height="${c.height}" preserveAspectRatio="xMidYMid slice"><style>${face}</style>${body}</svg>`); }
          const img = new G.Image(); img.src = url; await img.decode(); const f = Math.max(c.width / img.width, c.height / img.height); x.drawImage(img, (c.width - img.width * f) / 2, (c.height - img.height * f) / 2, img.width * f, img.height * f);
          const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
        for (const q of screens) q.tex = await paint(q.src);
        const shell = new T.MeshStandardMaterial({ color: new T.Color(o.color ? col(o.color) : "#23262b"), metalness: 0.75, roughness: 0.32 }), dark = new T.MeshStandardMaterial({ color: 0x08090b, metalness: 0.2, roughness: 0.25 }), g = new T.Group(); mat = new T.MeshBasicMaterial({ toneMapped: false });
        const slab = (w, h, d, r, m) => new T.Mesh(new T.RoundedBoxGeometry(w, h, d, 6, r), m), glass = (w, h, r) => { const p = new T.Shape(), a = w / 2, b = h / 2; p.moveTo(-a + r, -b); p.lineTo(a - r, -b); p.quadraticCurveTo(a, -b, a, -b + r); p.lineTo(a, b - r); p.quadraticCurveTo(a, b, a - r, b); p.lineTo(-a + r, b); p.quadraticCurveTo(-a, b, -a, b - r); p.lineTo(-a, -b + r); p.quadraticCurveTo(-a, -b, -a + r, -b); const q = new T.ShapeGeometry(p, 10), P = q.attributes.position, U = q.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / h + 0.5); return new T.Mesh(q, mat); };
        if (kind === "phone") { const f = glass(0.48, 1, 0.055), rim = slab(0.505, 1.025, 0.052, 0.025, dark); f.position.z = 0.0325; g.add(slab(0.53, 1.05, 0.056, 0.027, shell), rim, f); rim.position.z = 0.0035; const b = slab(0.012, 0.13, 0.02, 0.005, shell); b.position.set(0.268, 0.18, 0); g.add(b); }
        else { const lid = new T.Group(), f = glass(1.5, 0.94, 0.02), edge = slab(1.545, 0.985, 0.022, 0.011, dark); f.position.z = 0.0145; edge.position.z = 0.002; lid.add(slab(1.57, 1.01, 0.024, 0.012, shell), edge, f); lid.position.set(0, 0.52, -0.52); lid.rotation.x = -0.2; const base = slab(1.57, 0.045, 1.04, 0.02, shell), keys = slab(1.36, 0.01, 0.46, 0.005, dark), pad = slab(0.46, 0.008, 0.28, 0.004, new T.MeshStandardMaterial({ color: 0x3a3e45, metalness: 0.5, roughness: 0.45 })); keys.position.set(0, 0.021, -0.17); pad.position.set(0, 0.021, 0.3); lid.position.y = 0.5; g.add(lid, base, keys, pad);
          for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) { const q = slab(0.088, 0.012, 0.072, 0.005, new T.MeshStandardMaterial({ color: 0x1d2025, roughness: 0.6 })); q.position.set(-0.612 + i * 0.102, 0.03, -0.352 + r * 0.09); g.add(q); } }
        return g;
      }, { face: kind === "phone" ? -22 : -28, tilt: kind === "phone" ? 4 : 10, ...o, name: o.name || kind }, (t) => { let q = screens[0]; for (const x of screens) if (t >= x.t) q = x; if (mat && q && mat.map !== q.tex) { mat.map = q.tex; mat.needsUpdate = true; } });
      e.swap = (t, src) => { if (!String(src || "").trim()) fail(this, `${e.name}: falta screen, el dibujo o la foto que va en la pantalla`); else if (!/</.test(src)) this._file(src); screens.push({ t, src: String(src) }); screens.sort((a, b) => a.t - b.t); }; e.swap(-1, o.screen); return e;
    }
    screen(e, t, src) { if (!this._ok(e, "screen")) return e; if (!e.swap) { fail(this, "s.screen(…) es para una pieza hecha con s.device(…)"); return e; } t = this._time(t, "screen"); e.swap(t, src); this._busy(t, 0.2); return e; }
    _posed(make3, o, each) {
      const poses = [], base = { turn: o.face ?? -25, tilt: o.tilt ?? 8, roll: o.roll ?? 0, zoom: o.zoom ?? 1, lift: 0 }, rad = Math.PI / 180;
      const at = (t) => { const P = { ...base }; for (const q of poses) { if (t < q.t) break; const u = q.ease(Math.min(1, (t - q.t) / q.d)); for (const n in q.to) P[n] += (q.to[n] - P[n]) * u; } return P; };
      const e = this.three(async (T, k) => {
        const m = k.fit(await make3(T, k)), foot = -m.userData.size.y / 2, body = new T.Group(); body.add(m); k.scene.add(body);
        const c = G.document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, "rgba(0,0,0,0.5)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
        const shade = new T.Mesh(new T.PlaneGeometry(m.userData.size.x * 1.35 + 0.25, m.userData.size.z * 1.35 + 0.35), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = foot - 0.012; shade.visible = o.shadow !== false; k.scene.add(shade);
        const z = m.userData.size, tan = Math.tan(((o.fov || 28) * rad) / 2), deep = Math.hypot(z.x, z.z) / 2, far = Math.max((z.y / 2 + 0.05) / tan, deep / (tan * (k.W / k.H))) * 1.07 + deep * 0.8; k.camera.position.set(0, far * 0.16, far); k.camera.lookAt(0, 0, 0);
        return (t) => { if (each) each(t + this.start); const P = at(t + this.start); body.rotation.set(P.tilt * rad, (P.turn + (o.spin || 0) * t) * rad, P.roll * rad); body.position.y = P.lift; body.scale.setScalar(P.zoom); shade.material.opacity = Math.max(0, 1 - Math.abs(P.lift) * 1.6); shade.scale.setScalar(P.zoom * (1 + Math.abs(P.lift) * 0.5)); };
      }, { pad: 0.22, ...o });
      e.poses = poses; return e;
    }
    // gira, acerca, inclina o levanta un s.model con las curvas de la casa
    pose(e, t, to = {}) {
      if (!this._ok(e, "pose")) return e; if (!e.poses) { fail(this, "s.pose(…) es para una pieza hecha con s.model(…) o s.device(…)"); return e; } t = this._time(t, "pose"); const { dur, curve, sound, ...go } = to; for (const k in go) if (!["turn", "tilt", "roll", "zoom", "lift"].includes(k)) { fail(this, `pose: "${k}" no existe; usa turn, tilt, roll (grados), zoom o lift`); delete go[k]; }
      const d = dur || 0.9, big = Math.max(...["turn", "tilt", "roll"].map((k) => Math.abs(go[k] || 0)), 40); e.poses.push({ t, d, to: go, ease: curve ? SC.ease(curve) : settle(big, {}, 9) }); e.poses.sort((a, b) => a.t - b.t); this._busy(t, d); if (sound) cue(t, sound, e.c.x / W); return e;
    }
    // video del cliente: va debajo de la escena; build.mjs lo escribe como <video> fijo
    clip(file, o = {}) {
      this._file(file); if (!/\.mp4$/i.test(file)) { fail(this, `s.clip("${file}"): sólo videos .mp4 de assets/`); return null; } if (this.clipped || this.stage.scenes.length > 1) { fail(this, "cada clip va solo en su propia escena, sin via stay"); return null; }
      const full = !(o.w || o.h), w = full ? W : o.w || Math.round(W * 0.78), h = full ? H : o.h || Math.round(w * 1.25), from = Math.max(0, Number(o.from) || 0), box = full ? { x: 0, y: 0, w, h } : { x: Math.round((o.x ?? W / 2) - w / 2), y: Math.round((o.y ?? H / 2) - h / 2), w, h };
      const start = r3(Math.max(0, this.start - this.pre)), end = r3(this.next + 0.04), long = (D.clips || {})[file];
      // `cuts`: el mismo video cortado al ritmo de la voz. Cada corte es un <video> más, pegado al anterior: la nube los pinta igual que uno solo
      const cuts = [].concat(o.cuts || []).map((q, i) => ({ ...q, start: r3(this._time(q && q.at, `el corte ${i + 1} de s.clip`)), from: Math.max(0, Number(q && q.from) || 0) })), parts = [{ start, from, zoom: o.zoom, x: o.fx, y: o.fy }, ...cuts];
      this.stage.node.style.background = "transparent"; this.clipped = []; this.hero = true; moves.push([start, end]);
      parts.forEach((q, i) => {
        const n = parts[i + 1], till = n ? r3(n.start + 0.04) : end, size = r3(till - q.start);
        if (n && n.start - q.start < 0.3) return fail(this, `el corte ${i + 1} de s.clip queda a menos de 0.3 s del anterior (o va antes): ponlos en orden y con aire`);
        if (!n && i && q.start > this.next - 0.3) return fail(this, `el corte ${i} de s.clip empieza cuando la escena ya se va`);
        if (long && q.from + size > long + 0.05) return fail(this, `el clip "${file}" dura ${long} s y ${cuts.length ? "este tramo" : "esta escena"} pide ${size} s desde el segundo ${q.from}: baja from, ${cuts.length ? "mete otro corte" : "escribe menos voz o usa varios tramos con cuts"}`);
        // zoom: acercamiento a un punto del video (x, y de 0 a 1); sólo a pantalla completa, donde la orilla lo recorta
        const z = full ? Math.min(2.2, Math.max(1, Number(q.zoom) || 1)) : 1, zw = w * z, zh = h * z, near = (v) => Math.min(1, Math.max(0, v ?? 0.5));
        const at = z > 1 ? { x: Math.round(Math.min(0, Math.max(w - zw, w / 2 - near(q.x) * zw))), y: Math.round(Math.min(0, Math.max(h - zh, h / 2 - near(q.y) * zh))), w: Math.round(zw), h: Math.round(zh) } : box;
        const c = { k: clips.length, file, start: q.start, end: till, from: q.from, box: at, round: full ? 0 : o.round || 0, bg: [].concat(this.bg)[0], scene: this.id }; clips.push(c); this.clipped.push(c); if (i && q.sound) cue(q.start, q.sound);
      });
      return this.clipped[0] || null;
    }
    _file(f) { if (!D.files.includes(f)) fail(this, `falta assets/${f}`); }
    get(name) { const e = this.stage.pieces.map((b) => b.el).find((x) => x.name === name) || (this.taken?.name === name ? this.taken : null); if (!e) fail(this, `s.get("${name}"): no hay una pieza con ese name en esta toma`); return e; }

    // --- cuadro 0: sólo el gancho, completo y grande. Es la miniatura del video
    // s.hook("texto") lo escribe el motor; s.hook(pieza) toma como portada un dibujo tuyo que ya trae las palabras (un letrero, un boleto, una fachada)
    hook(str, o = {}) {
      if (str && typeof str === "object") {
        const e = str; if (!this._ok(e, "hook")) return null; if (this.index) { fail(this, "s.hook() sólo va en la primera escena"); return e; } if (this.hooked) { fail(this, "un solo s.hook()"); return e; }
        const tall = Math.max(0, ...(e.ink || []).map((i) => (i.low - i.top) * e.box.h)); if (e.kind === "svg" && tall < 70) fail(this, `la portada ${e.name} ${tall ? `trae letras de ${Math.round(tall)} px y en la miniatura no se leen; súbelas a 90 o más` : "no trae palabras: escribe el gancho dentro del dibujo con <text>"}`);
        this.hooked = e; this.cover = e.kind !== "text"; this.hero = true; this.read = Math.max(this.read, 0.01); return e;
      }
      if (this.index) { fail(this, "s.hook() sólo va en la primera escena"); return null; } if (this.hooked) { fail(this, "un solo s.hook()"); return this.hooked; }
      const font = o.font === "body" ? "body" : "title", track = o.track || 0, lead = o.lead || 1.06, align = o.align || "left", max = o.w || W - 2 * (Z.side + 20), tall = Math.min(o.h || 900, (this.words && this.cap ? this.cap.top - 30 : Z.bottom) - Z.top); str = String(str || " "); if (o.upper) str = str.toUpperCase();
      const own = str.split("\n").map((l) => l.trim()).filter(Boolean); let best = null;
      for (let n = 1; n <= (own.length > 1 ? 1 : 7); n++) { const L = own.length > 1 ? own : balance(str, n, font, track).lines, size = Math.min(o.size || 260, (max * 100) / Math.max(...L.map((l) => widthOf(l, 100, font, track))), tall / (L.length * lead)), hang = L.slice(0, -1).filter((l) => WEAK.has(norm(l.split(" ").pop()))).length; if (!best || size - hang * 8 > best.mark) best = { mark: size - hang * 8, size: Math.floor(size), lines: L }; }
      if (best.size < 84) fail(this, `el gancho sale de ${best.size} px y en la miniatura no se lee; déjalo en 10 palabras o menos`);
      const size = best.size, w = Math.max(...best.lines.map((l) => widthOf(l, size, font, track))) + 4, h = size * lead * best.lines.length, x = o.x != null ? (o.w ? o.x + (align === "center" ? (o.w - w) / 2 : align === "right" ? o.w - w : 0) : align === "center" ? o.x - w / 2 : o.x) : (align === "center" ? (W - w) / 2 : align === "right" ? W - Z.side - 20 - w : Z.side + 20), y = o.y ?? Math.round(Z.top + (tall - h) * 0.42);
      const bg = [].concat(o.on || this.bg), ink = color(this, o.color || (contrast("#ffffff", bg[0]) >= 4 ? "#ffffff" : "#111111"), "el color del gancho"), hot = color(this, o.accentColor || ink, "accentColor"); for (const c of [ink, hot]) if (Math.min(...bg.map((b) => contrast(c, b))) < 3) fail(this, "el gancho casi no se lee sobre su fondo; cambia color o accentColor");
      const acc = norm(o.accent || "").split(" ").filter(Boolean), all = str.split(/\s+/).filter(Boolean).map(norm); let a0 = -1, k = 0; for (let i = 0; acc.length && i + acc.length <= all.length; i++) if (a0 < 0 && acc.every((q, j) => all[i + j] === q)) a0 = i; if (acc.length && a0 < 0) fail(this, `accent "${o.accent}" no está en el gancho`);
      const html = best.lines.map((l) => `<div>${l.split(" ").map((q) => { const on = a0 >= 0 && k >= a0 && k < a0 + acc.length; k++; return on ? `<span style="color:${hot}">${esc(q)}</span>` : esc(q); }).join(" ")}</div>`).join("");
      const e = this._put("text", { x, y, w, h }, "", html, { hero: true, ...o, z: 5, name: "gancho" }); e.inner.style.cssText += `;font-family:${font === "body" ? "Body" : "Title"},sans-serif;font-size:${size}px;line-height:${lead};letter-spacing:${track}em;color:${ink};text-align:${align};white-space:nowrap`;
      e.words = all.length; this.hooked = e; this.hero = true; this.read = Math.max(this.read, 0.01); const then = o.then ?? "stay", t = o.until ?? 0.95; if (t < 0.9) fail(this, "until no puede ser menor a 0.9: el gancho se tiene que alcanzar a ver");
      if (then === "leave") this.hide(e, Math.max(t, 1.4), { how: o.how || "up" }); else if (then && typeof then === "object") { const q = then.scale ?? 0.5; this.move(e, t, { x: then.x != null ? then.x + (w * q) / 2 : x + (w * q) / 2, y: (then.y ?? Z.top + 10) + (h * q) / 2, scale: q, dur: then.dur || 0.7 }); } return e;
    }

    // globo de diálogo: se hace a la medida de su palabra, con el mismo aire arriba, abajo y a los lados. x, y = centro del globo
    bubble(str, o = {}) {
      str = String(str ?? "").trim(); if (!str) { fail(this, "s.bubble() llegó vacío"); str = "—"; } if (o.upper) str = str.toUpperCase();
      const font = o.font === "body" ? "body" : "title", tail = o.tail === undefined ? "down" : o.tail, cap = (D.capital || {})[font] || 0.7, AIR = 0.36, SIDE = 0.45, x = o.x ?? W / 2, max = Math.min(o.w || Infinity, 2 * Math.min(x - Z.side, W - Z.side - x)), one = widthOf(str, 1, font);
      if (tail && !["down", "up", "left", "right"].includes(tail)) fail(this, `bubble: tail "${tail}" no existe; usa down, up, left, right o null`);
      const tip = tail ? (o.tip || 70) : 0, flat = tail === "left" || tail === "right", size = Math.floor(Math.min(o.size || 120, (max - (flat ? 2 * tip : 0)) / (one + 2 * SIDE))); if (size < 44) fail(this, `el globo «${short(str)}» sale de ${size} px y no se lee; acorta el texto o dale más lugar`);
      const bg = color(this, o.bg || "#ffffff", "bg del globo"), ink = color(this, o.color || (contrast("#111111", bg) >= 4 ? "#111111" : "#ffffff"), "el color del globo"); if (contrast(ink, bg) < 3) fail(this, `el globo «${short(str)}» casi no se lee; cambia color o bg`);
      const bw = (one + 2 * SIDE) * size, bh = (cap + 2 * AIR) * size, y = o.y ?? H / 2, L = tail === "left" ? tip : 0, T = tail === "up" ? tip : 0, w = bw + (flat ? tip : 0), h = bh + (tail && !flat ? tip : 0), cx = L + bw / 2, cy = T + bh / 2, k = Math.min(44, (flat ? bh : bw) * 0.2);
      const beak = { down: `M${cx - k} ${bh - 2}L${cx + k} ${bh - 2}L${cx} ${h}Z`, up: `M${cx - k} ${T + 2}L${cx + k} ${T + 2}L${cx} 0Z`, left: `M${L + 2} ${cy - k}L${L + 2} ${cy + k}L0 ${cy}Z`, right: `M${bw - 2} ${cy - k}L${bw - 2} ${cy + k}L${w} ${cy}Z` }[tail];
      const e = this._put("text", { x: x - bw / 2 - L, y: y - bh / 2 - T, w, h }, "", `<svg viewBox="0 0 ${r3(w)} ${r3(h)}" width="100%" height="100%" style="display:block;overflow:visible"><rect x="${r3(L)}" y="${r3(T)}" width="${r3(bw)}" height="${r3(bh)}" rx="${r3(Math.min(o.round ?? 46, bh / 2))}" fill="${bg}"/>${beak ? `<path d="${beak}" fill="${bg}"/>` : ""}<text x="${r3(cx)}" y="${r3(cy + (cap * size) / 2)}" text-anchor="middle" font-family="${font === "body" ? "Body" : "Title"}" font-size="${size}" fill="${ink}">${esc(str)}</text></svg>`, { ...o, name: o.name || `«${short(str)}»` });
      e.words = str.split(/\s+/).length; return e;
    }

    // --- movimiento
    _ok(e, what) { if (e && e.style && e.at) return true; fail(this, `${what} recibió algo que no es una pieza`); return false; }
    // entra: fade, pop, rise, drop, left, right, up, down, grow, wipe, draw; o un objeto con su punto de partida ({ x, y, scale, rotation, opacity })
    show(e, t, how = "fade", o = {}) {
      if (!this._ok(e, "show")) return e; t = this._time(t, "show"); const far = { left: -(e.c.x + e.size.w), right: W - e.c.x + e.size.w, drop: -(e.c.y + e.size.h) }, IN = { fade: [{ opacity: 0 }, 0.4, "power1.out"], pop: [{ scale: 0 }, 0.634, SC.ease("popRing", { amount: 0.6 * bouncy(o) })], drop: [{ y: far.drop }, 0.814, settle(far.drop, o)], left: [{ x: far.left }, 0.814, settle(far.left, o)], right: [{ x: far.right }, 0.814, settle(far.right, o)], up: [{ y: 90, opacity: 0 }, 0.75, settle(90, o, 20)], down: [{ y: -90, opacity: 0 }, 0.75, settle(90, o, 20)], grow: [{ scaleY: 0 }, 0.75, SC.ease("dropSettle", { amount: 0.25 * bouncy(o) })] };
      if (typeof how === "string" && !IN[how] && !["rise", "wipe", "draw", "letters"].includes(how)) { fail(this, `show: "${how}" no existe; usa ${Object.keys(IN).join(", ")}, rise, wipe, letters, draw o un objeto { x, y, scale, opacity }`); how = "fade"; }
      if (how === "letters" && (e.kind !== "text" || !e.lines)) { fail(this, 'show "letters" es para s.text(…)'); how = "fade"; }
      let [a, d0, ease] = typeof how === "object" ? [how, 0.6, "power3.out"] : IN[how] || [{}, 0.7, "power3.out"], d = o.dur || d0, E = o.ease || ease; const end = { x: 0, y: 0, scale: 1, scaleY: 1, opacity: 1, rotation: 0 }, land = t + d * 0.24;
      if (how === "rise" && e.kind === "text") { const up = e.querySelectorAll(".up"); tl.fromTo(up, { yPercent: 125 }, { yPercent: 0, duration: d, ease: E, stagger: 0.09, immediateRender: true }, t); }
      else if (how === "letters") d = this._letters(e, t, o);
      else if (how === "draw") { const ps = e.querySelectorAll("path, line, circle, rect, ellipse, polyline, polygon"); for (const p of ps) p.setAttribute("pathLength", "1"); tl.fromTo(ps, { strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: d, ease: o.ease || "power1.inOut", immediateRender: true }, t); }
      else if (how === "wipe") tween(e.inner, { clipPath: "inset(-30% 105% -30% -5%)" }, { clipPath: "inset(-30% -5% -30% -5%)", duration: d, ease: E }, t, true);
      else {
        const b = { ...(typeof how === "string" && how === "rise" ? IN.up[0] : a) }, to = {}, curved = typeof E === "function"; if (curved && b.opacity != null) { tween(e.inner, { opacity: 0 }, { opacity: 1, duration: Math.min(0.2, d), ease: "none" }, t, true); delete b.opacity; }
        for (const k in b) to[k] = end[k] ?? 0; tween(e.inner, b, { ...to, duration: d, ease: E, transformOrigin: o.origin || (how === "grow" ? "50% 100%" : "50% 50%") }, t, true);
        // el peso: lo que viaja llega estirado y se aplasta al tocar su lugar
        if (curved && !o.ease && bouncy(o) > 0) { const q = bouncy(o); if (how === "drop") this._react(e, land, { scaleY: 1 - 0.16 * q, scaleX: 1 + 0.09 * q }, "turnNod", 0.611, "50% 100%"); else if (how === "left" || how === "right") this._react(e, land, { scaleX: 1 - 0.07 * q, skewX: (how === "left" ? 1 : -1) * 2.4 * q }, "turnNod", 0.611, how === "left" ? "100% 100%" : "0% 100%"); }
      }
      if (how === "drop") e.box.fell = t; if (!e.shown) { e.box.t0 = t; e.shown = true; } if (!decor(e)) this.modes.push(typeof how === "string" ? how : "propio"); this._busy(t, d); if (e.kind === "text") this.read = Math.max(this.read, t + Math.min(d, 0.5)); if (o.sound) cue(t, o.sound, e.c.x / W); return e;
    }
    // sale de su sitio y vuelve solo, con una curva medida. Va en su propia capa: no pelea con la entrada ni con s.move
    _react(e, t, to, curve, d, origin = "50% 50%") { const from = {}; for (const k in to) from[k] = k.startsWith("scale") ? 1 : 0; tween(e.hit, from, { ...to, duration: d, ease: SC.ease(curve), transformOrigin: origin, overwrite: false }, t); }
    // letras que llegan estiradas: el borde de abajo se adelanta y el de arriba lo alcanza
    _letters(e, t, o) {
      const gap = o.gap || 0.035, d = 0.42, h = e.tall, drop = h * 1.15, all = []; let n = 0;
      e.lines.forEach((l) => { all.push(`<div class="m"><span class="up">${[...l].map((ch) => `<span class="l" style="display:inline-block;white-space:pre">${esc(ch)}</span>`).join("")}</span></div>`); n += [...l].length; });
      e.inner.innerHTML = all.join(""); const L = e.querySelectorAll(".l"), K = SC.DUR.edgeStretch, at = (p) => SC.edgeStretch(p * K, { axis: "y" });
      tl.fromTo(L, { y: -drop }, { y: 0, duration: d, ease: (p) => 1 - at(p).lead, stagger: gap, immediateRender: true }, t); tl.fromTo(L, { scaleY: 1 }, { scaleY: 1 + drop / h, duration: d, ease: (p) => Math.max(0, at(p).trail - at(p).lead), transformOrigin: "50% 100%", stagger: gap, immediateRender: false }, t);
      this.alive++; return d + gap * Math.max(0, n - 1);
    }
    // arma por partes lo de adentro de un dibujo: una interfaz, una tarjeta, una lista
    parts(e, sel, t, how = "up", o = {}) {
      if (!this._ok(e, "parts")) return e; t = this._time(t, "parts"); const IN = { up: { y: o.by || 40, opacity: 0 }, down: { y: -(o.by || 40), opacity: 0 }, left: { x: -(o.by || 60), opacity: 0 }, right: { x: o.by || 60, opacity: 0 }, pop: { scale: 0 }, grow: { scaleY: 0 }, stretch: { scaleX: 0 }, fade: { opacity: 0 } }, b = { ...IN[how] }; if (!IN[how]) { fail(this, `parts: "${how}" no existe; usa ${Object.keys(IN).join(", ")}`); return e; }
      const L = String(sel).split(",").flatMap((q) => { const got = [...e.querySelectorAll(q.trim())]; if (!got.length) fail(this, `parts: ${e.name} no tiene "${q.trim()}" adentro; ponle ese id o clase al dibujo`); return got; }); if (!L.length) return e;
      const gap = o.gap ?? 0.09, d = o.dur || 0.6, ease = o.ease || (how === "pop" ? SC.ease("popRing", { amount: 0.6 * bouncy(o) }) : how === "fade" ? "none" : SC.ease("dropSettle", { amount: 0.3 * bouncy(o) })), to = {}; for (const k in b) if (k !== "opacity") to[k] = k.startsWith("scale") ? 1 : 0;
      // el origen se fija antes de achicar: en un SVG, GSAP lo compensa y la parte terminaría corrida
      const origin = o.origin || { grow: "50% 100%", stretch: "0% 50%" }[how] || "50% 50%"; G.gsap.set(L, { transformOrigin: origin, smoothOrigin: false }); if (b.opacity != null) { tl.fromTo(L, { opacity: 0 }, { opacity: 1, duration: how === "fade" ? d : 0.18, ease: "none", stagger: gap, immediateRender: true }, t); delete b.opacity; }
      if (Object.keys(b).length) tl.fromTo(L, b, { ...to, duration: d, ease, stagger: gap, immediateRender: true }, t);
      this.alive++; this._busy(t, d + gap * (L.length - 1)); if (o.sound) cue(t, o.sound, e.c.x / W); return e;
    }
    // algo le pasa: un golpe (hit), un sí con la cabeza (nod), un apretón (dip) o un brinco (jump). Vuelve solo a su lugar
    react(e, t, what = "dip", o = {}) {
      if (!this._ok(e, "react")) return e; t = this._time(t, "react"); const k = o.amount ?? 1, R = { hit: [{ rotation: (o.from === "right" ? -5 : 5) * k, x: (o.from === "right" ? -22 : 22) * k }, "hitRecoil", 0.889, "50% 100%"], nod: [{ y: 24 * k }, "turnNod", 0.611], dip: [{ scale: 1 - 0.1 * k }, "turnNod", 0.611], jump: [{ y: -90 * k }, "hangArc", 0.7] }[what];
      if (Math.abs(k) > 2) fail(this, `react: amount ${k} voltea la pieza; 1 es normal y 2 es lo más fuerte`); if (!R) { fail(this, `react: "${what}" no existe; usa hit, nod, dip o jump`); return e; } const last = e.reacted ?? -9; if (t < last) fail(this, `${e.name}: dos react se enciman; deja que acabe el primero (${r3(last - this.start)} s)`); e.reacted = t + R[2]; this._react(e, t, ...R); if (what === "jump") { this._react(e, t + 0.7, { scaleY: 1 - 0.1 * k, scaleX: 1 + 0.06 * k }, "turnNod", 0.5, "50% 100%"); e.reacted += 0.5; }
      this.alive++; this._busy(t, e.reacted - t); if (o.sound) cue(t, o.sound, e.c.x / W); return e;
    }
    // clic de verdad: el cursor llega en curva, presiona, la pieza se hunde y rebota, y sale una onda. t = el instante del clic
    click(e, t, o = {}) {
      if (!this._ok(e, "click")) return e; t = this._time(t, "click"); const go = o.travel || 0.75, t0 = t - go; if (t0 < this.start - 0.01) { fail(this, `click: el cursor necesita ${go} s para llegar; da el clic desde s.at(${go})`); return e; }
      const w = o.size || 96, h = w * 1.2, k = e.at.scale, hot = { x: e.c.x + e.size.w * k * ((o.x ?? 0.66) - 0.5), y: e.c.y + e.size.h * k * ((o.y ?? 0.6) - 0.5) }, to = { x: hot.x + w * 0.42, y: hot.y + h * 0.46 }, ink = color(this, o.color || "#ffffff", "el color del cursor"), edge = contrast(ink, "#111111") > 4 ? "#111111" : "#ffffff"; let cur = this.stage.cursor;
      const ring = this._put("html", { x: hot.x - 130, y: hot.y - 130, w: 260, h: 260 }, `border-radius:50%;border:10px solid ${ink}`, "", { decor: true, over: true, depth: e.depth, z: 80, name: "onda" }); tween(ring.inner, { scale: 0.15, opacity: 0.95 }, { scale: 1.5, opacity: 0, duration: 0.55, ease: "power2.out" }, t, false); G.gsap.set(ring, { opacity: 0 }); tl.set(ring, { opacity: 1 }, t); ring.box.t0 = t; ring.box.t1 = t + 0.5;
      if (cur) this.place(cur, t0, { ...to, dur: go, ease: "power2.inOut" });
      else { cur = this.stage.cursor = this._put("svg", { x: to.x - w / 2, y: to.y - h / 2, w, h }, "", `<svg viewBox="0 0 80 96" width="100%" height="100%" style="display:block;overflow:visible"><path d="M6 4L6 74L25 57L38 90L53 84L40 52L66 51Z" fill="${ink}" stroke="${edge}" stroke-width="6" stroke-linejoin="round"/></svg>`, { decor: true, over: true, depth: e.depth, z: 90, name: "cursor" });
        const dx = o.from?.x != null ? o.from.x - to.x : (hot.x > W / 2 ? 1 : -1) * W * 0.3, dy = o.from?.y != null ? o.from.y - to.y : H * 0.2; tween(cur.inner, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: "none" }, t0, true); tween(cur.inner, { x: dx }, { x: 0, duration: go, ease: "power2.out" }, t0, true); tween(cur.inner, { y: dy }, { y: 0, duration: go, ease: "power2.inOut" }, t0, true); cur.shown = true; cur.box.t0 = t0; }
      this._react(cur, t - 0.06, { scale: 0.8 }, "turnNod", 0.5, "12% 8%"); this._busy(t0, go); this.react(e, t, "dip", { amount: o.amount }); cue(t, o.sound || "tick", hot.x / W); return e;
    }
    // número que sube hasta el que ya está escrito: s.count(pieza, t) o, dentro de un dibujo, { part: "#precio" }
    count(e, t, o = {}) {
      if (!this._ok(e, "count")) return e; t = this._time(t, "count"); const el = o.part ? e.q(o.part) : e.querySelector(".up"); if (!el) { fail(this, `count: ${e.name} no tiene "${o.part}" adentro`); return e; } const full = o.part ? String(el.textContent ?? "") : (e.lines || [""])[0], m = full.match(/\d[\d,]*(?:\.\d+)?/), d = o.dur || 0.9; if (!m) { if (!o.part || full) fail(this, `count: «${short(full)}» no trae un número`); return e; }
      const goal = Number(m[0].replace(/,/g, "")), dec = (m[0].split(".")[1] || "").length, from = o.from || 0, comma = m[0].includes(","), write = (v) => { const [a, b] = v.toFixed(dec).split("."); return full.slice(0, m.index) + (comma ? a.replace(/\B(?=(\d{3})+$)/g, ",") : a) + (b ? "." + b : "") + full.slice(m.index + m[0].length); };
      frames.push({ s: this, fn: (now) => { const p = Math.min(1, Math.max(0, (now - t) / d)); el.textContent = p >= 1 ? full : write(from + (goal - from) * (1 - (1 - p) ** 3)); } }); if (!o.part && !e.shown) this.show(e, t, "fade", { dur: 0.2 }); this.alive++; this._busy(t, d); if (o.sound) cue(t + d, o.sound, e.c.x / W); return e;
    }
    // avance que no se frena y recibe un empujón en cada golpe de la música. En px (o escala) por segundo; dura toda la toma
    drift(e, by = { scale: 0.012 }, kick = 0.5) {
      const cam = e === "camera"; if (!cam && !this._ok(e, "drift")) return e; const el = cam ? this.stage.air : e.querySelector(".w"); if (el.drifting) { fail(this, "un solo s.drift por pieza o por toma"); return e; } el.drifting = true;
      const a = r3(this.start - this.pre), d = r3(this.next - a), beats = []; for (let b = 0; b * BEAT * 2 < d; b++) beats.push(b * BEAT * 2); const go = (u) => { let x = u * (1 - kick); for (const b of beats) { const q = (u - b) / 0.426; if (q > 0) x += kick * BEAT * 2 * (q >= 1 ? 1 : 1 - 2 ** (-10 * q)); } return x; }, whole = go(d), from = {}, to = {};
      for (const k in by) { from[k] = k.startsWith("scale") ? 1 : 0; to[k] = from[k] + by[k] * whole; if (k.startsWith("scale") ? to[k] > 1.3 || to[k] < 0.75 : k !== "rotation" && Math.abs(to[k]) > 900) fail(this, `drift: en ${d} s se iría demasiado lejos (${k} ${r3(to[k])}); bájale`); } if (!cam && e.o && e.o.bleed && !("scale" in by) && (to.x || to.y)) from.scale = to.scale = r3(1 + 2 * Math.max(Math.abs(to.x || 0) / e.box.w, Math.abs(to.y || 0) / e.box.h)); tween(el, from, { ...to, duration: d, ease: (p) => go(p * d) / whole, transformOrigin: "50% 50%" }, a, !this.index); return e;
    }
    place(e, t, o) { // mueve la pieza y deja anotado dónde quedó
      const k = o.scale ?? e.at.scale, turn = o.rotate ?? e.at.rotation, c = { x: o.x ?? e.c.x, y: o.y ?? e.c.y }, to = { x: c.x - e.home.x, y: c.y - e.home.y, scale: k, rotation: turn }; if (Math.abs(turn - e.at.rotation) > 90) fail(this, `${e.name} gira más de 90° de un jalón; pártelo`);
      tween(e, { ...e.at }, { ...to, duration: o.dur, ease: o.ease || "power3.inOut" }, t); e.at = to; const b = e.box; b.t1 = t; const w = e.size.w * k, h = e.size.h * k; e.c = { ...c, r: Math.min(w, h) / 2 }; e.box = { ...b, x: c.x - w / 2, y: c.y - h / 2, w, h, t0: t + o.dur, t1: Infinity }; this.stage.pieces.push(e.box); return e;
    }
    move(e, t, o = {}) { if (!this._ok(e, "move")) return e; t = this._time(t, "move"); if (!decor(e)) this.alive++; const d = o.dur || 0.7; this.place(e, t, { ...o, dur: d }); this._busy(t, d); if (o.sound) cue(t, o.sound, e.c.x / W); return e; }
    hide(e, t, o = {}) { if (!this._ok(e, "hide")) return e; t = this._time(t, "hide"); const d = o.dur || 0.35, how = o.how || "fade", to = { fade: { opacity: 0 }, pop: { scale: 0 }, up: { y: -140, opacity: 0 }, down: { y: 140, opacity: 0 }, left: { x: -(e.c.x + e.size.w) }, right: { x: W - e.c.x + e.size.w } }[how] || { opacity: 0 }, from = {}; for (const k in to) from[k] = { opacity: 1, scale: 1 }[k] ?? 0; tween(e.inner, from, { ...to, duration: d, ease: o.ease || "power2.in" }, t); e.box.t1 = t + d * (e.kind === "text" ? 0.85 : 0.6); this._busy(t, d);
      if (e.kind === "text" && e !== this.hooked && t - e.box.t0 < Math.max(1.2, 0.3 * e.words + 0.5)) fail(this, `el texto ${e.name} se va en ${r3(t - e.box.t0)} s y no se alcanza a leer; déjalo al menos ${r3(Math.max(1.2, 0.3 * e.words + 0.5))} s`); return e; }
    // vida: vaivén corto que dura toda la escena y no cuenta como acción
    sway(e, by = { y: -10 }, every = 2) { if (!this._ok(e, "sway")) return e; const t = Math.max(this.start, e.box.t0 + 0.6), n = Math.max(1, Math.floor((this.next - t) / (every / 2))), from = {}; for (const k in by) from[k] = k.startsWith("scale") ? 1 : 0; const w = e.querySelector(".w"); tl.fromTo(w, from, { ...by, duration: every / 2, ease: "sine.inOut", yoyo: true, repeat: n % 2 ? n : n - 1, immediateRender: false, overwrite: false }, t); return e; }
    // cámara: mira al punto x, y con ese zoom. Las capas con depth menor a 1 se mueven menos; las de depth 0, nada
    camera(t, o = {}) { t = this._time(t, "camera"); const last = this.stage.cams[this.stage.cams.length - 1] || { x: W / 2, y: H / 2, zoom: 1, rotate: 0, t: -1, dur: 0 }, c = { x: last.x, y: last.y, zoom: last.zoom, rotate: last.rotate, dur: 1.5, ease: "power2.inOut", ...o, t }; if (Math.abs(c.rotate - last.rotate) > 90) fail(this, "la cámara gira más de 90° de un jalón; pártelo"); if (t < last.t + last.dur - 0.01) fail(this, "dos movimientos de cámara se encimaron; empieza el segundo cuando acabe el primero"); if (!(c.zoom > 0.05 && c.zoom <= 12)) fail(this, "zoom de cámara entre 0.05 y 12"); this.stage.cams.push(c); if (c.dur) this.alive++; this._busy(t, c.dur); return this; }
    // dónde termina una acción que el motor no ve (s.paint, s.frame): desde ahí cuenta la pausa antes de cambiar de escena
    lands(t) { t = this._time(t, "lands"); this.done = Math.max(this.done, t); return this; }
    // un momento en que algo toca, sostiene, contiene o tapa a otra cosa: la revisión lo enseña de cerca
    touch(t, at, what) {
      t = this._time(t, "touch"); if (t >= this.next) fail(this, "touch cae después de que acaba la escena"); if (String(what || "").trim().split(/\s+/).length < 3) fail(this, 'touch necesita decir qué debe verse: s.touch(t, pieza, "el grano dentro del plato, con su sombra")');
      const e = at && at.style && at.at ? at : null; if (!e && !(at && [at.x, at.y].every((v) => typeof v === "number" && isFinite(v)))) { fail(this, "touch necesita una pieza o { x, y, w } en pixeles de la pantalla"); return this; }
      touches.push({ s: this, t: r3(t), e, o: at, what: String(what || "").trim() }); return this;
    }
    frame(fn) { this.alive++; frames.push({ s: this, fn }); moves.push([this.start, this.next]); }
    cue(t, name, pan) { if (!["pop", "whoosh", "swish", "ding", "thud", "coin", "zip", "bloop", "tick", "rise", "slam"].includes(name)) { fail(this, `el sonido "${name}" no existe`); return; } cue(this._time(t, "cue"), name, pan); }
    get tl() { const s = this, w = (k, n) => (...a) => { const v = a[n]; let t = a[n + 1]; if (!a[0]) { fail(s, `s.tl.${k}() recibió una pieza que no existe`); return s.tl; } if (v && v.repeat < 0) { fail(s, "un bucle sin fin está prohibido; pon cuántas veces en repeat"); v.repeat = 1; } t = s._time(t, `s.tl.${k}`); if (k === "fromTo" && v.immediateRender === undefined) v.immediateRender = false; if (k !== "set" && !v.repeat) s._busy(t, v.duration ?? 0.5); s._dim(k, a, t); tl[k](...a); return s.tl; }; return { to: w("to", 1), from: w("from", 1), fromTo: w("fromTo", 2), set: w("set", 1) }; }

    // lo que se esconde a mano para salir después, se esconde desde antes: si no, se asoma en la transición
    _dim(k, a, t) {
      const one = a[0], e = one.piece, from = k === "fromTo" ? a[1] : k === "set" ? a[1] : null, gone = from && (from.opacity === 0 || from.autoAlpha === 0 || from.scale === 0), v = k === "fromTo" ? a[2] : a[1]; if (!e || !decor(e)) { if (k !== "set") this.alive++; }
      if (one.touched) { if (e && e.box.t0 === Infinity && !gone && (v.opacity > 0 || v.autoAlpha > 0 || v.scale > 0)) e.box.t0 = t; return; } if (typeof one === "object" && !Array.isArray(one)) one.touched = true;
      if (!gone || (e && e.shown)) return; if (k === "fromTo") a[2].immediateRender = true; else G.gsap.set(one, { ...from }); if (e) { e.box.t0 = k === "fromTo" ? t : Infinity; e.shown = true; }
    }

    // --- piezas que viajan entre escenas (via carry)
    spot(v, n) { if (!v.piece) return { x: v.x ?? W / 2, y: v.y ?? H / 2, r: v.r || 60 }; const e = this.stage.pieces.map((b) => b.el).find((x) => x.name === v.piece); if (!e) { fail(n, `via into: la escena "${this.id}" no tiene una pieza con name: "${v.piece}"`); return { x: W / 2, y: H / 2, r: 60 }; } return { x: v.x ?? e.c.x, y: v.y ?? e.c.y, r: v.r || Math.max(20, e.c.r * 0.6) }; }
    take(e) { this.taken = e; e.box.t0 = this.start; this.stage.pieces.push(e.box); if (this.ride === e.name) this.rider = e; if (e.o.hero) this.hero = true; }
    dropRiders(t, d = 0.3) { const e = this.taken; if (e && this.rider !== e) tl.to(e, { opacity: 0, duration: d }, t); }
  }

  // ---------- subtítulos: renglones cortos, con la palabra que se dice marcada
  function captionLines(words, c) {
    const n = words.length, best = Array(n + 1).fill(null), say = (w) => (c.upper ? w.toUpperCase() : w); best[n] = { cost: 0, cuts: [] };
    for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j <= Math.min(n, i + c.words); j++) {
      const l = words.slice(i, j).map((w) => say(w[0])), inner = words.slice(i, j - 1).some((w, k) => /[.,:;?!…]$/.test(w[0]) || words[i + k + 1][1] - w[2] > 0.6), wide = widthOf(l.join(" "), c.size, c.font); if (j > i + 1 && (wide > c.max || inner)) break;
      const end = /[.,:;?!…]$/.test(l[l.length - 1]), cost = (j - i - Math.min(3, c.words)) ** 2 * 0.6 + (!end && WEAK.has(norm(l[l.length - 1])) ? 6 : 0) + best[j].cost; if (!best[i] || cost < best[i].cost) best[i] = { cost, cuts: [j, ...best[j].cuts] };
    }
    let i = 0; return best[0].cuts.map((j) => { const r = words.slice(i, j); i = j; return r; });
  }
  // Los que se dibujan palabra por palabra (assets/captions.js). Sólo se pinta de color lo que el video pidió en `colors`
  const drawn = () => { const st = (G.Captions || {})[CAP.style]; return st && st.draw ? st : null; }, plain = (w) => norm(w).replace(/[^a-z0-9]/g, "");
  // Los colores salen de `colors({…})`: los que se leen sobre negro y no son grises. Una palabra por grupo: el dato, el nombre o la más larga
  const vivid = () => { const hex = [...new Set(Object.values(C).map((v) => String(v).toLowerCase()))].filter((v) => { if (!/^#[0-9a-f]{6}$/.test(v) || contrast(v, "#000000") < 5) return false; const q = [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)); return Math.max(...q) - Math.min(...q) > 70; }); return hex.slice(0, 3); };
  const BRAND = { youtube: "#ff5a4f", facebook: "#6fb0ff" }, SPELLED = new Set(["diagonal", "arroba", "guion", "punto"]); // las marcas van en su color; una dirección deletreada no lleva
  const weight = (w, k) => (WEAK.has(norm(w)) || SPELLED.has(plain(w)) ? 0 : BRAND[plain(w)] ? 10 : /\d/.test(w) ? 9 : k && /^[A-ZÁÉÍÓÚÑ]/.test(w) ? 8 : plain(w).length >= 6 ? 1 + plain(w).length / 10 : 0);
  // los grupos de una escena: qué palabras, de cuándo a cuándo y cuánto tardan en irse. La que sale termina antes de que entre la que sigue
  function capGroups(s, c, style) {
    const at = (t) => s.voiceAt + t, wide = (str, size) => widthOf(str, size, "caption"), width = Math.min(W - 260, 1200), own = Object.keys(c.colors || {}).length, hot = Object.fromEntries(Object.entries(c.colors || {}).map(([k, v]) => [plain(k), col(v)])), pal = own ? [] : vivid(), big = new Set((c.big || []).map(plain)), first = s.start + (s.hooked ? 1.6 : 0.02);
    const L = captionLines(s.words, { words: c.words && c.words < style.words ? c.words : style.words, size: 100, max: width / 1.1, font: "caption" }).map((ws, n) => { const start = Math.max(at(ws[0][1]) - 0.05, first), marks = ws.map((w, k) => weight(w[0], n || k)), top = Math.max(...marks);
      return { n, start, end: at(ws[ws.length - 1][2]) + 0.35, last: at(ws[ws.length - 1][1]), words: ws.map((w, k) => ({ text: w[0], at: Math.max(at(w[1]), start + 0.05), big: big.has(plain(w[0])), color: hot[plain(w[0])] || (!own && top && k === marks.indexOf(top) ? BRAND[plain(w[0])] || pal[n % pal.length] || null : null) })) }; });
    L.forEach((l, i) => { const next = L[i + 1] ? L[i + 1].start : s.end; l.leave = Math.min(0.15, Math.max(0.067, (next - l.last) * 0.35)); l.end = Math.min(l.end, next - l.leave); });
    return { L: L.filter((l) => l.end - l.start > 0.1), o: { tall: shape === "vertical", width, wide, x: shape === "vertical" ? W / 2 - 20 : W / 2 } };
  }
  function drawCaptions(s, c, style) {
    const { L, o } = capGroups(s, c, style), cv = doc.createElement("canvas"); cv.width = W; cv.height = H; cv.style.cssText = "position:absolute;left:0;top:0;opacity:0"; capLayer.appendChild(cv); const x = cv.getContext("2d"); let last = null;
    const paint = (t) => { last = t; x.clearRect(0, 0, W, H); for (const line of L) if (t >= line.start && t < line.end + line.leave) style.draw(x, { ...o, t, line, out: t < line.end ? 0 : (t - line.end) / line.leave, y: c.y + 10 }); };
    tl.set(cv, { opacity: 1 }, s.start); tl.set(cv, { opacity: 0 }, s.end); s.frame(paint); if (doc.fonts && doc.fonts.load) doc.fonts.load('100px "Caption"').then(() => { if (last !== null) paint(last); });
  }
  function captions(s) {
    const c = s.cap; if (!s.words || !c) return; if (drawn()) return drawCaptions(s, c, drawn()); const L = captionLines(s.words, c), at = (t) => s.voiceAt + t;
    L.forEach((ws, i) => { const str = ws.map((w) => (c.upper ? w[0].toUpperCase() : w[0])), size = Math.min(c.size, Math.floor((c.size * c.max) / widthOf(str.join(" "), c.size, c.font))), a = Math.max(s.start + 0.02, at(ws[0][1]) - 0.06), b = Math.min(L[i + 1] ? at(L[i + 1][0][1]) - 0.06 : at(ws[ws.length - 1][2]) + 0.35, s.end);
      const from = s.hooked && a < 1.6 ? 1.6 : a; if (from >= b - 0.1) return; // mientras el gancho es la portada, no hay otro texto
      const e = doc.createElement("div"); e.className = "k"; const pad = c.bg ? 0.42 : 0, edge = c.edge ? `;text-shadow:${[[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]].map(([x, y]) => `${x}px ${y}px 0 ${c.edge}`).join(",")},0 4px 18px ${c.edge}` : "";
      e.style.cssText = `position:absolute;left:${W / 2}px;top:${c.y}px;opacity:0;white-space:nowrap;font-family:${c.font === "title" ? "Title" : "Body"},sans-serif;font-size:${size}px;line-height:1.5;padding:0 ${pad}em;border-radius:${c.round}px;background:${c.bg || "transparent"};color:${c.color}${edge}`;
      str.forEach((w, j) => { if (j) e.appendChild(doc.createTextNode(" ")); const sp = doc.createElement("span"); sp.textContent = w; e.appendChild(sp); if (c.active !== c.color) { tl.set(sp, { color: c.active }, at(ws[j][1])); tl.set(sp, { color: c.color }, Math.max(at(ws[j][2]), at(ws[j][1]) + 0.06)); } });
      capLayer.appendChild(e); G.gsap.set(e, { xPercent: -50 }); tl.set(e, { opacity: 1 }, from); tl.set(e, { opacity: 0 }, b); });
  }

  // ---------- contactos: dónde queda en pantalla cada uno, con la cámara como está en ese momento
  function closeup({ s, t, e, o, what }) {
    let x = o.x, y = o.y, w = o.w || 500;
    if (e) {
      const all = s.stage.pieces.filter((b) => b.el === e), b = [...all].reverse().find((q) => q.t0 <= t + 0.01) || all[0], g = s.stage, c = [...g.cams].reverse().find((q) => q.t <= t + 0.001), d = e.depth;
      if (d && c && t < c.t + c.dur - 0.01) fail(s, `touch en ${r3(t - s.start)} s: la cámara todavía se mueve; mídelo cuando se detenga (${r3(c.t + c.dur - s.start)} s) o da { x, y, w } de la pantalla`);
      x = b.x + b.w / 2; y = b.y + b.h / 2; w = Math.max(b.w, b.h) * 1.25;
      if (d && c) { const k = 1 + (c.zoom - 1) * d, a = (c.rotate * Math.PI) / 180, X = k * (x - W / 2 - (c.x - W / 2) * d), Y = k * (y - H / 2 - (c.y - H / 2) * d); x = W / 2 + X * Math.cos(a) - Y * Math.sin(a); y = H / 2 + X * Math.sin(a) + Y * Math.cos(a); w *= k; }
      if (x < 0 || x > W || y < 0 || y > H) fail(s, `touch en ${r3(t - s.start)} s: ${e.name} está fuera de la pantalla en ese momento`);
    }
    w = Math.round(Math.min(Math.max(w, 360), W, H)); const inside = (v, m) => Math.round(Math.min(Math.max(v, w / 2), m - w / 2));
    return { scene: s.o.label || s.id, t, x: inside(x, W), y: inside(y, H), w, what };
  }
  // dos dibujos encimados sin decir qué debe verse: ahí es donde algo sale detrás de lo que debía tapar
  function crossed(g) {
    const told = new Set(touches.filter((x) => x.e).map((x) => x.e)), loose = new Set(touches.filter((x) => !x.e).map((x) => x.s)), B = g.pieces.filter((b) => b.kind !== "text" && !b.o.over && b.w < W * 0.9 && b.h < H * 0.9), seen = new Set();
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) { const a = B[i], b = B[j], s = a.el.owner; if (a.el === b.el || a.el.depth !== b.el.depth || told.has(a.el) || told.has(b.el) || loose.has(s) || seen.has(s) || Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0) < 0.25) continue; const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (x > 0 && y > 0 && x * y > 0.15 * Math.min(a.w * a.h, b.w * b.h)) { seen.add(s); warn(s, `${a.name} y ${b.name} se enciman: di con s.touch(tiempo, pieza, "qué debe verse") cuál va delante, o pon over: true si no importa`); } }
  }

  // dos tarjetas que van juntas (lado a lado o una sobre otra) y casi miden igual: disparejas se ven como error
  function paired(g) {
    const B = g.pieces.filter((b) => ["html", "rect", "photo"].includes(b.kind) && !b.o.uneven && !b.o.over && !b.o.turn && b.w > 200 && b.h > 120 && b.w < W * 0.9), off = (a, b) => Math.abs(a - b), told = new Set();
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) { const a = B[i], b = B[j], s = a.el.owner; if (a.el === b.el || a.kind !== b.kind || a.el.depth !== b.el.depth || told.has(s) || Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0) < 0.5 || off(a.w, b.w) > 0.3 * Math.max(a.w, b.w) || off(a.h, b.h) > 0.3 * Math.max(a.h, b.h)) continue;
      const cx = off(a.x + a.w / 2, b.x + b.w / 2), cy = off(a.y + a.h / 2, b.y + b.h / 2), row = cy < 0.3 * a.h && cx > 0.9 * Math.min(a.w, b.w), pile = cx < 0.3 * a.w && cy > 0.9 * Math.min(a.h, b.h); if (!row && !pile) continue;
      const why = off(a.w, b.w) > 4 || off(a.h, b.h) > 4 ? "no miden lo mismo" : (row ? cy : cx) > 4 ? "no están alineadas" : ""; if (why) { told.add(s); warn(s, `${a.name} y ${b.name} van juntas y ${why}; dales el mismo w y h y ${row ? "la misma y" : "la misma x"}, o pon uneven: true si es a propósito`); } }
  }

  // ---------- revisión: nada cortado, nada encimado, todo se lee. No opina de estilo ni de acomodo
  function review(g) {
    const still = !g.cams.length, B = g.pieces; for (const b of B) {
      const o = b.o, s = b.el.owner; if (b.t1 - b.t0 < 0.25) continue; const L = b.x, R = b.x + b.w, T = b.y, U = b.y + b.h;
      if (b.kind !== "text") { if (still && !o.bleed && b.w < W * 0.94 && b.h < H * 0.94 && (L < -2 || R > W + 2 || T < -2 || U > H + 2)) fail(s, `${b.name} sale cortado por la orilla (x ${Math.round(L)} a ${Math.round(R)}, y ${Math.round(T)} a ${Math.round(U)}); muévelo, o pon bleed: true si se corta a propósito`);
        // lo que cae del cielo no atraviesa un título
        if (b.fell && !b.o.over) for (const x of B) { if (x.kind === "text" && !decor(x.el) && x.t0 <= b.fell + 0.7 && x.t1 > b.fell && x.y < b.y && x.x < b.x + b.w && x.x + x.w > b.x) { warn(s, `${b.name} cae encima de «${short(x.name)}» en su camino; que entre con "up", "left" o "right", o que el título salga después`); break; } }
        // ni tapa las letras de un dibujo, contando a dónde las lleva la cámara: la caja del subtítulo no lo arregla
        if (b.el.ink?.length) for (const q of g.scenes) { const c = q.cap; if (!c || !q.words || b.t0 >= q.voiceEnd - 0.2 || b.t1 <= q.start || R < (W - c.max) / 2 || L > (W + c.max) / 2) continue; const v = g.cams.filter((m) => m.zoom && m.t < q.voiceEnd).at(-1), d = v ? b.el.depth : 0, lens = (y) => (d ? H / 2 + (1 + (v.zoom - 1) * d) * (y - H / 2 - (v.y - H / 2) * d) : y), hid = b.el.ink.find((i) => lens(T + i.low * b.h) > c.top + 4 && lens(T + i.top * b.h) < c.low - 4); if (hid) { fail(q, `el subtítulo (y ${c.top} a ${Math.round(c.low)}) tapa «${short(hid.text)}» de ${b.name}; sube la pieza o mueve el subtítulo con captions: { y }`); break; } }
        // el subtítulo tampoco cae encima de una tarjeta o un dibujo: se cruzan las letras
        if (!decor(b.el) && b.w > 140 && b.w < W * 0.94) for (const q of g.scenes) { const c = q.cap; if (!c || !q.words || b.t0 >= q.voiceEnd || b.t1 <= q.start || U < c.top + 10 || T > c.low - 10 || R < (W - c.max) / 2 || L > (W + c.max) / 2) continue; const m = `el subtítulo (y ${c.top} a ${Math.round(c.low)}) cae encima de ${b.name}, que va de y ${Math.round(T)} a ${Math.round(U)}`; if (still && !c.bg && !drawn()) fail(q, `${m}: acomoda la pieza arriba de y ${c.top - 20}, mueve el subtítulo con captions: { y } o ponle caja con captions({ bg })`); else { warn(q, `${m}: míralo en los cuadros`); } }
        continue; }
      if (b.el.depth) { if (!o.over) warn(s, `${b.name} se mueve con la cámara: revisa en los cuadros que no se corte`); continue; }
      if (L < 20 || R > W - 20 || T < 20 || U > H - 20) fail(s, `${b.name} se sale de la pantalla (x ${Math.round(L)} a ${Math.round(R)}, y ${Math.round(T)} a ${Math.round(U)})`);
      else if (T < Z.top - 4 || U > Z.bottom + 4) fail(s, `${b.name} queda donde la app pone sus botones; ponlo entre y ${Z.top} y ${Z.bottom}`);
      else if (shape === "vertical" && b.el !== s.hooked && R > 935 && U > 890) fail(s, `${b.name} queda debajo de los botones de la derecha; abajo de y 880 no pases de x 930`);
      for (const q of g.scenes) if (q.words && q.cap && b.t0 < q.end && b.t1 > q.start && U > q.cap.top - 6 && T < q.cap.low + 6) fail(q, `${b.name} se encima con los subtítulos (y ${q.cap.top} a ${Math.round(q.cap.low)}); muévelo o cambia captions: { y }`);
      // dos textos nunca van uno sobre otro, tampoco con over: true
      if (!b.el.depth && !decor(b.el)) for (const c of B) { if (c.kind !== "text" || c.el === b.el || c.el.depth || decor(c.el) || B.indexOf(c) > B.indexOf(b) || !(o.over || c.o.over) || Math.min(b.t1, c.t1) - Math.max(b.t0, c.t0) < 0.04) continue; const x = Math.min(R, c.x + c.w) - Math.max(L, c.x), y = Math.min(U, c.y + c.h) - Math.max(T, c.y); if (x > 10 && y > 10) fail(s, `${b.name} se encima con ${c.name}. Son dos textos: over: true no sirve para eso; sepáralos o que uno se vaya antes de que entre el otro`); }
      if (!o.over) for (const c of B) { if (c.el === b.el || c.o.over || c.o.veil || c.t0 >= b.t1 || b.t0 >= c.t1 || c.t1 - c.t0 < 0.25 || (c.kind !== "text" && (c.w >= W * 0.9 || !still || c.el.depth < 1))) continue; if (c.kind === "text" && (c.el.depth || B.indexOf(c) > B.indexOf(b))) continue; const x = Math.min(R, c.x + c.w) - Math.max(L, c.x), y = Math.min(U, c.y + c.h) - Math.max(T, c.y); if (x > 10 && y > 10) fail(s, `${b.name} se encima con ${c.name}; sepáralos, o pon over: true si va encima a propósito`); }
    }
    for (const s of g.scenes) { const own = s.els.filter((e) => e.o.hero); if (!own.length && !s.hero && !(s.o.via?.by === "stay")) { const big = own.length ? null : [...s.els].filter((e) => e.kind !== "text" && !decor(e)).sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h)[0] || s.els[0]; if (big) big.o.hero = true; } }
    // una escena nueva nunca llega vacía: algo suyo, que no sea luz ni fondo, ya está puesto y viaja con ella
    const lead = g.scenes[0], real = lead.els.filter((e) => !decor(e)); if (lead.index && !lead.clipped && !lead.taken && !real.some((e) => !e.shown)) { const came = Math.min(Infinity, ...real.map((e) => lead.entry.get(e))); fail(lead, `llega vacía: su primera pieza entra ${came === Infinity ? "nunca" : (came - lead.start).toFixed(1) + " s después"} y mientras sólo se ve el fondo (las luces y fondos no cuentan). Deja puesta desde el inicio, sin s.show, la pieza que arma el lugar; lo de adentro entra después con s.parts`); }
    // y no se queda con puro título esperando a que llegue lo que se tiene que ver
    for (const q of g.scenes) { const solid = q.els.filter((e) => !decor(e) && e.kind !== "text"); if (!q.index || q.clipped || q.taken || !solid.length || q.o.via?.by === "stay") continue; const came = Math.min(...solid.map((e) => q.entry.get(e))) - q.start; if (came > 0.9) fail(q, `pasa ${came.toFixed(1)} s sólo con texto y el resto del cuadro vacío; deja puesto desde el inicio el dibujo que arma el lugar (sin s.show) y que la voz lo haga reaccionar`); }
    const first = g.scenes[0], hook = first.hooked; if (hook && !first.cover) { // mientras el gancho está en su lugar, nada le pasa por detrás
      const b0 = B.find((b) => b.el === hook), c0 = g.cams[0] && !g.cams[0].dur ? g.cams[0] : null; for (const b of B) { if (b.el === hook || (b.o.over && b.kind !== "text") || b.o.veil || b.t0 > b0.t1 - 0.3) continue; const d = c0 ? b.el.depth : 0, k = c0 ? 1 + (c0.zoom - 1) * d : 1, X = c0 && d ? W / 2 + k * (b.x - W / 2 - (c0.x - W / 2) * d) : b.x, Y = c0 && d ? H / 2 + k * (b.y - H / 2 - (c0.y - H / 2) * d) : b.y; if (Math.min(b0.x + b0.w, X + b.w * k) - Math.max(b0.x, X) > 10 && Math.min(b0.y + b0.h, Y + b.h * k) - Math.max(b0.y, Y) > 10) fail(first, `${b.name} entra encima del gancho, que sigue ahí hasta el segundo ${b0.t1.toFixed(1)}; mete la pieza después, quita antes el gancho (until) o, si va a propósito, over: true en la pieza y on: "#color de atrás" en el gancho`); } }
    if (!first.index) {
      if (!first.hooked) fail(first, 'es la primera y no trae portada; empieza con s.hook("…") o con s.hook(pieza)');
      else if (first.hooked.shown) fail(first, "la portada se ve completa desde el cuadro 0: quítale el s.show");
      for (const e of first.els) if (e !== first.hooked && e.kind === "text" && !e.o.veil && (!e.shown || first.entry.get(e) < 0.8)) fail(first, `${e.name} saldría en la portada junto al gancho; dale entrada con s.show(pieza, s.at(0.9))`);
      // una portada con unas letras chicas en medio de la nada no detiene a nadie
      const h = first.hooked; if (h && !first.cover && !first.clipped && h.box.h < H * 0.3 && !first.els.some((e) => e !== h && !e.shown && (e.box.w * e.box.h > W * H * 0.12))) fail(first, `la portada va casi vacía: el gancho ocupa ${Math.round((h.box.h / H) * 100)} % del alto y no hay nada más. Pon desde el inicio el mundo del video, agranda el gancho hasta llenar el cuadro o escríbelo dentro de un dibujo con s.hook(pieza)`);
    }
  }

  // un video en que las piezas sólo entran y se quedan quietas se siente como diapositivas
  function lively() {
    const bare = scenes.length > 2 && scenes.every((s) => !s.clipped && new Set(s.bg).size < 2 && s.bg[0] === scenes[0].bg[0]) && !stages.some((g) => g.scenes.some((s) => s.els.some((e) => e.kind !== "text" && e.box.w * e.box.h > W * H * 0.55)));
    if (bare) fail(null, `el fondo es ${scenes[0].bg[0]} liso de principio a fin: eso no es un lugar. Dale un mundo (piso, pared, cielo, mesa, papel, calle) con una pieza grande y bleed: true, o cambia el color cuando cambia la historia`);
    if (shape === "vertical") { const low = scenes.map((s) => Math.max(s.clipped ? H : 0, ...stages.flatMap((g) => g.pieces || []).filter((b) => b.el.owner === s && b.kind !== "text" && b.el !== s.hooked && (!decor(b.el) || (b.kind !== "paint" && b.w * b.h > W * H * 0.55))).map((b) => b.y + b.h))); if (low.length > 2 && low.every((y) => y < H * 0.75)) fail(null, `todo pasa en la parte de arriba y de y ${Math.round(Math.max(...low))} para abajo el cuadro va vacío en todo el video; en al menos una escena lleva el dibujo grande hasta abajo (los textos no) y baja lo demás`); }
    const flat = scenes.filter((s) => !s.alive && !s.clipped), modes = scenes.flatMap((s) => s.modes), kinds = new Set(modes);
    if (scenes.length > 2 && flat.length > scenes.length / 2) fail(null, `parece una presentación: en ${flat.map((s) => `"${s.id}"`).join(", ")} las piezas entran y se quedan quietas. Haz que pase algo mientras habla la voz: s.parts, s.react, s.click, s.count, s.move o la cámara`); else for (const s of flat) warn(s, "las piezas entran y se quedan quietas; haz que algo reaccione o se arme por partes");
    if (modes.length > 4 && kinds.size === 1) warn(null, `las ${modes.length} entradas usan "${modes[0]}": elige la entrada por lo que es cada cosa (lo pesado cae, lo que llega de lado viene de ahí, un sello brota)`);
  }

  // ---------- armado
  let done = false;
  const early = (name) => { if (scenes.length) fail(null, `${name}(…) va arriba de film.html, antes de las escenas`); };
  // el mismo dibujo en tres lugares distintos es quedarse sin ideas; sólo el protagonista del video (cast: true) puede volver
  function again() {
    const at = new Map(), cast = new Map(); for (const s of scenes) for (const d of s.drawn) { if (d.key.length < 160 || d.o.decor) continue; if (d.o.cast) { cast.set(d.key, d.o.name || "sin nombre"); continue; } if (!at.has(d.key)) at.set(d.key, new Map()); at.get(d.key).set(s.stage, { s, d }); }
    if (new Set(cast.values()).size > 1) fail(null, `cast: true es para un solo protagonista y lo llevan ${[...new Set(cast.values())].join(", ")}`);
    for (const m of at.values()) if (m.size > 2) { const v = [...m.values()]; fail(v[2].s, `el dibujo "${v[2].d.o.name || "svg"}" ya salió en ${v.slice(0, 2).map((q) => `"${q.s.id}"`).join(" y ")}; cuenta esta frase con otra imagen (otro objeto, otra escala, otro punto de vista), o llévalo de una a otra con via carry`); }
  }
  const Film = {
    direction(o = {}) { early("direction"); dir = o; },
    colors(o = {}) { for (const k in o) if (!isHex(o[k])) fail(null, `colors: ${k} debe ser un color como "#3a5f7d"`); Object.assign(C, o); return C; },
    fonts(o = {}) { for (const k of ["title", "body"]) if (o[k] && !D.files.includes(o[k])) fail(null, `fonts: falta assets/${o[k]}`); early("fonts"); },
    captions(o = {}) { early("captions"); Object.assign(CAP, o); const all = Object.keys(G.Captions || {}); if (o.style && !all.includes(o.style)) fail(null, `captions: style "${o.style}" no existe; usa ${all.join(", ")}`); else if (o.style && o.style !== D.caption) fail(null, `captions: escribe el estilo directo, captions({ style: "${o.style}" })`); CAP.style = D.caption || "box"; if (drawn()) { const off = ["size", "font", "color", "active", "bg", "edge", "round", "upper"].filter((k) => k in o); if (off.length) warn(null, `captions: ${off.join(", ")} sólo sirve con style: "box"; el estilo "${CAP.style}" trae lo suyo`); } if (drawn()) for (const k in CAP.colors) { const v = col(CAP.colors[k]); if (!isHex(v) || contrast(v, "#000000") < 5) fail(null, `captions: el color de "${k}" debe ser claro, como "#6fb0ff": va sobre un contorno negro`); } },
    music(o = {}) { early("music"); scored = true; const M = D.moods || []; score = { ...score, ...o }; if (M.length && !M.includes(score.mood)) { fail(null, `music: mood "${score.mood}" no existe; usa ${M.join(", ")}`); score.mood = "warm"; } if (!(score.bpm >= 60 && score.bpm <= 150)) { fail(null, "music: bpm entre 60 y 150"); score.bpm = 120; } BEAT = 60 / score.bpm; },
    format(name) { if (!SHAPES[name]) { fail(null, `format("${name}") no existe; usa "vertical", "square" o "wide"`); return; } early("format"); shape = name; Z = SHAPES[name]; W = Z.w; H = Z.h; },
    scene(id, o, build) { if (typeof build !== "function") throw new Error(`scene("${id}", { … }, (s) => { … }): falta algo`); if (scenes.some((s) => s.id === id)) fail(null, `hay dos escenas "${id}"`); scenes.push(new Scene(id, o || {}, build)); },
    finish() {
      if (done) return; done = true; if (!scenes.length) throw new Error("film.html no tiene escenas todavía");
      if (!dir) fail(null, "falta direction({ idea, world, camera, transitions }): la dirección de ESTE video se escribe antes que las escenas"); else { for (const k in DIRECTION) if (String(dir[k] || "").trim().split(/\s+/).length < 6) fail(null, `direction: falta ${k} (${DIRECTION[k]}), en una frase completa`); for (const s of scenes.slice(1)) if (!String((dir.transitions || {})[s.id] || "").trim()) fail(null, `direction.transitions: falta "${s.id}": qué objeto o movimiento de cámara lleva a esa escena`); }
      if (score.mood !== "none" && !D.files.some((f) => /^musica\.(mp3|m4a|wav|ogg)$/i.test(f))) fail(null, 'falta la canción (assets/musica.mp3). Búscala por lo que dice direction.sound con media {query, kind: "music"} y tráela con media {id, name: "musica"}; si ninguna va, hazla con music {style, duration, name: "musica"}. Luego music({ bpm }) con su BPM. Sin música sólo a propósito: music({ mood: "none" })');
      let at = 0; scenes.forEach((s, i) => {
        const v = s.o.voice === false ? null : D.voice[s.o.voice || s.id]; if (!v && s.o.voice !== false) fail(s, `no tiene voz: falta el renglón "${s.o.voice || s.id}" en lines.json (o pon voice: false)`);
        s.index = i; s.via = i ? s.o.via || {} : {}; let T = VIA[s.via.by]; if (i && !T) { fail(s, `via: { by } dice cómo se llega a esta escena: ${Object.keys(VIA).join(", ")}${s.via.by ? `. "${s.via.by}" no existe` : ""}`); T = VIA.pan; s.via = { by: "pan" }; }
        s.pre = i ? r3(s.via.dur ?? T.dur) : 0; if (i && s.via.by !== "stay" && !(s.pre >= 0.4 && s.pre <= 2)) { s.pre = Math.min(2, Math.max(0.4, s.pre || 0.8)); }
        s.start = r3(at); s.length = (D.beats[s.id] || Math.ceil(8 / BEAT)) * BEAT; at += s.length; s.next = r3(at); s.voice = v; s.words = v ? v.words : null; s.voiceAt = r3(s.start + (s.o.lead ?? 0.2)); s.voiceEnd = v ? s.voiceAt + v.seconds : s.start; s.read = s.done = 0;
        if (s.o.bg == null && s.via.by !== "stay") fail(s, 'falta bg: "#rrggbb" o ["#arriba", "#abajo"]'); s.bg = s.via.by === "stay" ? scenes[i - 1].bg : [].concat(s.o.bg || "#808080").map((c) => color(s, c, "bg"));
        const c = s.o.captions === false ? null : { ...CAP, ...(typeof s.o.captions === "object" ? s.o.captions : {}) }; if (c && !drawn()) { c.y ??= Z.cap; c.max = Math.min(W - 300 - (c.bg ? c.size * 0.84 : 0), 1200); for (const k of ["color", "active", "bg", "edge"]) if (c[k]) c[k] = color(s, c[k], `captions.${k}`); if (!c.bg && !c.edge) c.edge = contrast(c.color, "#000000") > 5 ? "#000000" : "#ffffff"; const back = c.bg || c.edge; for (const k of ["color", "active"]) if (contrast(c[k], back) < 3.5) fail(s, `captions.${k} no se lee sobre ${back}`); if (c.size < 44) fail(s, "captions.size desde 44"); if (c.y < Z.top || c.y + c.size * 1.5 > Z.bottom + 10) fail(s, `captions.y entre ${Z.top} y ${Math.round(Z.bottom + 10 - c.size * 1.5)}`);  c.top = c.y; c.low = c.y + c.size * 1.5; } else if (c) { c.y ??= Z.cap; c.max = Math.min(W - 260, 1200); c.top = c.y; c.low = c.y; if (s.words) { s.end = s.start + s.length; const g = capGroups(s, c, drawn()); for (const l of g.L) { const z = drawn().size(l, g.o); c.top = Math.min(c.top, Math.round(c.y + 10 - z.above)); c.low = Math.max(c.low, Math.round(c.y + z.below)); } if (c.top < Z.top || c.low > Z.bottom + 14) fail(s, `captions.y: el subtítulo va de y ${c.top} a ${c.low} y debe quedar entre ${Z.top} y ${Z.bottom + 14}`); } } s.cap = c;
      });
      const total = r3(at); scenes.forEach((s, i) => { const n = scenes[i + 1]; s.end = n ? r3(n.start - n.pre) : total; if (n && n.via.by === "carry") s.ride = n.via.piece; });
      for (let i = scenes.length - 1; i > 0; i--) if (scenes[i].via.by === "stay") scenes[i - 1].ride ??= scenes[i].ride;
      scenes.forEach((s, i) => {
        const p = scenes[i - 1]; s.entry = new Map();
        if (s.via.by === "stay") { s.stage = p.stage; s.stage.scenes.push(s); for (const e of p.els) if (e.kind === "text" && e.box.t1 === Infinity && !e.o.stay) { tween(e.inner, { opacity: 1 }, { opacity: 0, duration: 0.3 }, s.start); e.box.t1 = s.start + 0.2; } if (p.taken) s.taken = p.taken; if (p.rider) s.rider = p.rider; if (s.taken && s.ride === s.taken.name) s.rider = s.taken; }
        else { s.stage = new Stage(s); if (i) { tl.set(s.stage.node, { opacity: 1 }, s.start - s.pre); const go = () => VIA[s.via.by].run(p, s, r3(s.start - s.pre), s.pre, s.via); if (["pan", "pass"].includes(s.via.by)) s.arrive = go; else go(); cue(s.start - s.pre, s.via.sound || "whoosh"); moves.push([r3(s.start - s.pre), s.start]); if ((p.clipped || s.o.clip) && !["pan", "pass"].includes(s.via.by)) fail(s, "junto a un clip sólo van via pan o pass"); } }
        s.carried = s.taken || null; s.build(s); if (s.arrive) s.arrive(); if (s.clipped && i && !["pan", "pass"].includes(s.via.by)) fail(s, "a un clip se llega con via pan o pass"); for (const e of s.els) s.entry.set(e, Math.min(...s.stage.pieces.filter((b) => b.el === e).map((b) => b.t0)));
        if (s.ride && !s.rider && scenes[i + 1].via.by === "carry") fail(scenes[i + 1], `via carry: en "${s.id}" ninguna pieza tiene name: "${s.ride}"`); else if (s.rider && s.rider !== s.taken && !s.rider.shown) fail(s, `"${s.ride}" viaja a la escena que sigue: dale entrada con s.show(…)`); captions(s);
      });
      stages.forEach((g) => { g.film(); review(g); crossed(g); paired(g); const last = g.scenes[g.scenes.length - 1], n = scenes[last.index + 1]; if (n) { if (last.fadeAfter) tl.to(g.node, { opacity: 0, duration: last.fadeAfter }, n.start); else tl.set(g.node, { opacity: 0 }, n.start + 0.02); const e = last.taken; if (e && last.rider !== e) tl.set(e, { opacity: 0 }, n.start + 0.02); } });
      lively(); again();
      // los clips se ven sólo en su escena. En la nube los pinta HyperFrames; en la vista previa los mueve este reloj
      const live = clips.map((c) => { const wrap = doc.getElementById(`gvclip-${c.k}`); tl.set(wrap, { opacity: 1 }, c.start); tl.set(wrap, { opacity: 0 }, c.end); return { c, v: doc.getElementById(`gvclip-${c.k}-v`) }; }), robot = !!(G.navigator && G.navigator.webdriver); let lastT = -1;
      const roll = (t) => { const step = t - lastT; lastT = t; if (robot) return; for (const { c, v } of live) { if (!v || typeof v.pause !== "function") continue; const on = t >= c.start && t < c.end, want = c.from + t - c.start; if (!on) { if (!v.paused) v.pause(); if (t < c.start && c.start - t < 1.2 && Math.abs((v.currentTime || 0) - c.from) > 0.05 && !v.seeking) v.currentTime = c.from; continue; } if (Math.abs((v.currentTime || 0) - want) > 0.3) v.currentTime = want; if (step > 0 && step < 0.25) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); } };
      const clock = { t: 0 }; tl.fromTo(clock, { t: 0 }, { t: total, duration: total, ease: "none", onUpdate() { for (const f of frames) if (clock.t >= f.s.start - f.s.pre - 0.05 && clock.t <= f.s.stage.scenes[f.s.stage.scenes.length - 1].next + 1) f.fn(clock.t); if (live.length) roll(clock.t); } }, 0); for (const f of frames) f.fn(f.s.start);
      if (touches.length > 8) fail(null, `hay ${touches.length} touch y caben 8; deja los que más importan`); const near = touches.map(closeup).sort((a, b) => a.t - b.t);
      G.__timelines = G.__timelines || {}; G.__timelines.main = tl;
      G.__film = { shape, width: W, height: H, seconds: total, beat: BEAT, music: score, solid: solids.length > 0, problems, warnings, cues, frames, clips, moves, touches: near, scenes: scenes.map((s) => ({ id: s.id, label: s.o.label || s.id, start: s.start, end: s.end, next: s.next, pre: s.pre, via: s.via.by || null, voice: s.voice ? s.o.voice || s.id : null, voiceAt: s.voiceAt, voiceEnd: r3(s.voiceEnd), read: r3(Math.max(0, s.read - s.start)), done: r3(Math.max(0, s.done - s.start)), late: s.els.filter((e) => e.kind === "text").map((e) => [e.name, r3(e.box.t0 - s.start)]) })) };
    },
  };
  G.Film = Film; for (const k of ["direction", "colors", "fonts", "captions", "music", "format", "scene"]) G[k] = Film[k];
})(typeof window !== "undefined" ? window : globalThis);

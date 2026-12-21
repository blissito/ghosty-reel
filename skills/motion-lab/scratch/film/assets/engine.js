// pulse · motor. NO SE EDITA: lo que cambia de un video a otro vive en film.html.
// Corre igual en el navegador y en tools/build.mjs (con DOM y gsap simulados). Todo sale de FILM_DATA: duración de
// cada voz, palabras con su tiempo, largo de cada escena y ancho de cada letra. Nada de reloj propio ni azar.
(function (G) {
  "use strict";
  const D = G.FILM_DATA, SC = G.SpringCurves, DD = SC.DUR, BEAT = 0.5;
  // Formatos: el lienzo y sus zonas. El vertical es el de siempre; cuadrado y horizontal tienen las suyas, para
  // acomodar cada escena de nuevo (no se recorta el vertical). Lo elige format("…") en film.html.
  const SHAPES = {
    vertical: { w: 1080, h: 1920, top: 240, title: 262, mid: 760, floor: 1160, button: 1180, cap: 1284, split: 760, cover: [300, 600, 820, 1040], land: [260, 330], waves: [260, 1530], marquee: [64, 1560], edge: [120, 1800] },
    square: { w: 1080, h: 1080, top: 70, title: 80, mid: 440, floor: 760, button: 740, cap: 930, split: 540, cover: [90, 480, 500, 760], land: [80, 230], waves: [40, 1040], marquee: [-34, 946], edge: [20, 1060] },
    wide: { w: 1920, h: 1080, top: 70, title: 80, mid: 440, floor: 760, button: 740, cap: 930, split: 540, cover: [90, 480, 500, 760], land: [80, 230], waves: [40, 1040], marquee: [-34, 946], edge: [20, 1060] },
  };
  let shape = SHAPES[D.shape] ? D.shape : "vertical", Z = SHAPES[shape], W = Z.w, H = Z.h, CX = W / 2;
  const doc = G.document, root = doc.getElementById("root"), tl = G.gsap.timeline({ paused: true });
  const E = { drop: SC.ease("dropSettle", { amount: 0.4 }), grow: SC.ease("dropSettle", { amount: 0.25 }), pop: SC.ease("popRing", { amount: 0.8 }), hit: SC.ease("hitRecoil"), nod: SC.ease("turnNod") };
  const problems = [], warnings = [], cues = [], scenes = [], frames = [], clips = [];
  const fail = (s, m) => problems.push(s ? `escena "${s.id}": ${m}` : m), warn = (s, m) => warnings.push(s ? `escena "${s.id}": ${m}` : m);
  const r2 = (v) => +(+v).toFixed(3), cut = (s, n = 34) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

  // ---------- colores e iconos
  const C = { paper: "#f4f5fb", mist: "#dfe2f0", ink: "#191a20", white: "#ffffff", main: "#4d6bfe", soft: "#8ad7c9", warm: "#edc75a", peach: "#e4ae8e", deep: "#1c2148", light: "#ffe08a", grey: "#5d6072", coin: "#f2c53d", coinEdge: "#d79f1c", coinInk: "#8a5c00", done: "#22a35a", word: "#ffd75e" };
  const col = (c) => C[c] || c;
  const tint = (svg) => svg.replace(/(fill|stroke)="([a-zA-Z]+)"/g, (m, k, n) => (C[n] ? `${k}="${C[n]}"` : m));
  const lum = (c) => { c = col(c); if (!/^#[0-9a-f]{6}$/i.test(c)) return null; const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return x == null || y == null ? 21 : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const inkOn = (bg) => (contrast("white", bg) >= 3.4 ? "white" : "ink");
  const mix = (a, b, k) => { a = col(a); b = col(b); return "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join(""); };
  // Iconos en lienzo 100×100, trazo 9. Dentro se vale fill="warm" con cualquier nombre de color.
  const I = {
    search: '<circle cx="42" cy="42" r="26"/><path d="M62 62L84 84"/>', doc: '<path d="M26 12H60L78 30V88H26Z"/><path d="M40 48H64M40 66H64"/>',
    calendar: '<rect x="14" y="22" width="72" height="64" rx="10"/><path d="M14 44H86M34 12V30M66 12V30"/>', clock: '<circle cx="50" cy="50" r="37"/><path d="M50 28V50L65 60"/>',
    cake: '<path d="M16 86V56Q16 46 26 46H74Q84 46 84 56V86Z"/><path d="M16 64Q27 76 39 64Q50 76 61 64Q73 76 84 64"/><path d="M50 46V28"/><path d="M50 18V16"/><path d="M8 86H92"/>',
    gift: '<rect x="16" y="46" width="68" height="40" rx="5"/><path d="M10 30H90V46H10ZM50 30V86"/><path d="M50 30Q28 28 32 16Q42 8 50 30Q58 8 68 16Q72 28 50 30"/>',
    tree: '<path d="M50 10L72 40H60L80 70H20L40 40H28Z"/><path d="M50 70V90"/>', heart: '<path d="M50 84Q12 58 14 36Q18 16 36 18Q46 20 50 32Q54 20 64 18Q82 16 86 36Q88 58 50 84Z"/>',
    star: '<path d="M50 12L61 38L89 40L67 58L74 86L50 71L26 86L33 58L11 40L39 38Z"/>', chat: '<path d="M14 18H86V68H46L28 86V68H14Z"/><path d="M34 43H34.1M50 43H50.1M66 43H66.1"/>',
    phone: '<rect x="28" y="8" width="44" height="84" rx="10"/><path d="M45 78H55"/>', camera: '<path d="M10 30H30L38 18H62L70 30H90V82H10Z"/><circle cx="50" cy="55" r="15"/>',
    store: '<path d="M18 46V88H82V46"/><path d="M10 40L20 14H80L90 40Q80 54 70 40Q60 54 50 40Q40 54 30 40Q20 54 10 40Z"/><path d="M42 88V64H58V88"/>',
    truck: '<path d="M8 26H58V70H8ZM58 42H78L92 56V70H58"/><circle cx="26" cy="74" r="9" fill="white"/><circle cx="74" cy="74" r="9" fill="white"/>', cart: '<path d="M8 16H22L34 62H76L86 30H27"/><circle cx="40" cy="80" r="5"/><circle cx="70" cy="80" r="5"/>',
    money: '<rect x="10" y="26" width="80" height="48" rx="8"/><circle cx="50" cy="50" r="11"/>', pin: '<path d="M50 90Q20 56 20 40A30 30 0 0 1 80 40Q80 56 50 90Z"/><circle cx="50" cy="40" r="10"/>',
    scissors: '<circle cx="26" cy="76" r="12"/><circle cx="74" cy="76" r="12"/><path d="M33 66L70 14M67 66L30 14"/>', cup: '<path d="M16 34H70V62Q70 84 48 84H38Q16 84 16 62Z"/><path d="M70 42H78Q90 42 88 54Q86 66 70 64M34 10V20M52 10V20"/>',
    bag: '<path d="M18 34H82L88 88H12Z"/><path d="M34 46V28Q34 12 50 12Q66 12 66 28V46"/>', house: '<path d="M10 50L50 14L90 50"/><path d="M22 42V86H78V42"/><path d="M42 86V62H58V86"/>', people: '<circle cx="36" cy="32" r="15"/><path d="M8 84Q8 56 36 56Q64 56 64 84"/><path d="M66 18Q82 22 80 36Q78 46 68 47M76 60Q92 66 92 84"/>',
  };
  const icon = (s, k, stroke = "ink") => { if (!I[k]) { fail(s, `no existe el icono "${k}". Hay: ${Object.keys(I).join(", ")}. Dibuja otro en ICONS.`); return ""; } return `<svg viewBox="0 0 100 100" fill="none" stroke="${col(stroke)}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">${tint(I[k])}</svg>`; };
  // Personas en su círculo (lienzo 200×200, recorte redondo). who 0–5: 0 mujer de pelo largo, 1 hombre de pelo corto,
  // 2 mujer de chongo, 3 hombre rizado con barba, 4 mujer de cola de caballo, 5 hombre con lentes.
  const SKIN = ["#c98d63", "#8d5a3b", "#f3d2b8", "#a8704c", "#efc29e", "#dca47c"], HAIR = ["#2b1d18", "#211b22", "#b4582a", "#3a271f", "#d9a84a", "#6b3f26"];
  const WEAR = ["main", "warm", "peach", "deep", "soft", "main"];
  const personSvg = (who, o) => {
    const skin = col(o.skin || SKIN[who]), hair = col(o.hair || HAIR[who]), bg = col(o.color || "mist"), shirt = [o.shirt, WEAR[who], "main", "deep"].map(col).find((c) => c && (o.shirt || contrast(c, bg) > 1.6)), shade = mix(skin, "#000000", 0.16), lite = mix(hair, "#ffffff", 0.28), ink = col("ink");
    const f = (d, c, x = "") => `<path d="${d}" fill="${c}"${x}/>`, line = (d, c, w = 3.4, a = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${a}"/>`;
    const back = [
      // 0: pelo largo que cae por detrás de los hombros, con puntas redondeadas y mechones; la cara y el cuello quedan libres
      f("M62 88Q58 44 100 42Q142 44 138 88L142 132Q146 152 136 160Q128 166 120 158Q114 166 106 160L106 128H94V160Q86 166 80 158Q72 166 64 160Q54 152 58 132Z", hair) + line("M70 96Q66 124 70 150M130 96Q134 124 130 150", lite, 3, 0.7),
      "",
      // 2: chongo arriba, con su liga
      `<circle cx="100" cy="38" r="20" fill="${hair}"/>` + line("M88 34Q100 24 112 34", lite, 3, 0.7) + f("M88 54H112V60H88Z", col(o.band || "warm")),
      "",
      // 4: cola de caballo que asoma a un lado
      f("M122 58Q164 62 158 110Q154 136 166 152Q138 152 138 120Q140 86 118 74Z", hair) + line("M146 76Q154 104 150 136", lite, 3, 0.7),
      "",
    ][who];
    const front = [
      // 0: copete con raya de lado; el pelo enmarca la frente y deja libres las mejillas
      f("M64 94Q60 50 100 48Q140 50 136 94Q132 72 116 60Q106 76 78 80Q68 84 64 94Z", hair) + line("M80 60Q92 54 106 55", lite, 3, 0.7),
      // 1: corto, con patillas
      f("M65 92Q60 48 100 47Q140 48 135 92Q132 74 122 68Q102 74 80 68Q69 74 65 92Z", hair) + f("M65 86H71V100H66Z", hair) + f("M129 86H135V100H129Z", hair),
      // 2: recogido de lado, sin fleco
      f("M64 92Q60 52 100 50Q140 52 136 92Q128 66 100 64Q80 64 70 74Q66 82 64 92Z", hair) + line("M80 58Q96 54 116 60", lite, 3, 0.7),
      // 3: rizos (bolitas) y barba que deja ver la boca
      [[70, 70], [80, 56], [94, 48], [108, 48], [122, 56], [131, 70], [68, 84], [133, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${hair}"/>`).join("") + f("M66 96Q68 136 100 138Q132 136 134 96Q128 114 116 116Q100 110 84 116Q72 114 66 96Z", hair) + `<ellipse cx="100" cy="114" rx="11" ry="6" fill="${skin}"/>`,
      // 4: frente despejada con la raya en medio
      f("M64 92Q60 50 100 48Q140 50 136 92Q130 66 100 60Q70 66 64 92Z", hair) + line("M100 50V60", lite, 3, 0.8),
      // 5: corto con raya de lado
      f("M65 90Q60 48 100 47Q140 48 135 90Q132 70 120 64Q96 72 76 68Q68 76 65 90Z", hair) + line("M120 52Q118 60 120 64", lite, 3, 0.8),
    ][who];
    const face = `<circle cx="87" cy="95" r="4.3" fill="${ink}"/><circle cx="113" cy="95" r="4.3" fill="${ink}"/>` + line("M80 84Q87 80 94 84M106 84Q113 80 120 84", hair, 3.4) +
      `<circle cx="78" cy="106" r="5.5" fill="#e8806f" opacity=".3"/><circle cx="122" cy="106" r="5.5" fill="#e8806f" opacity=".3"/>` + line("M91 111Q100 118 109 111", ink, 3.6) +
      (who === 5 ? line("M77 95A10 10 0 1 0 97 95A10 10 0 1 0 77 95ZM103 95A10 10 0 1 0 123 95A10 10 0 1 0 103 95ZM97 94Q100 91 103 94", ink, 3) : "");
    return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="display:block"><g transform="translate(100 108) scale(1.14) translate(-100 -100)">` +
      f("M26 212Q28 156 72 146H128Q172 156 174 212Z", shirt) + back +
      f("M86 112H114V146Q100 158 86 146Z", skin) + f("M86 114H114V130Q100 140 86 130Z", shade) + f("M88 146L100 160L112 146Z", shade, ' opacity=".5"') +
      `<circle cx="66" cy="96" r="8" fill="${skin}"/><circle cx="134" cy="96" r="8" fill="${skin}"/><ellipse cx="100" cy="91" rx="34" ry="38" fill="${skin}"/>` + front + face + `</g></svg>`;
  };
  const CHECK = '<div class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5L10 17.5L19 7.5"/></svg></div>';

  // ---------- medidas de letra (avance real de Poppins, en milésimas de em)
  const widthOf = (str, size, weight = 800, ls = weight === 800 ? -0.02 : 0) => { const T = D.advance[weight]; let w = 0; for (const ch of String(str)) w += (T[ch] ?? T.M) / 1000 + ls; return w * size; };
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  // parte en n renglones lo más parejos que se pueda
  const wrapInto = (str, n, size, weight) => {
    const w = str.split(/\s+/).filter(Boolean); n = Math.min(n, w.length); let best = null;
    const go = (i, left, acc, worst) => {
      if (best && worst >= best.worst) return;
      if (left === 1) { const l = w.slice(i).join(" "), m = Math.max(worst, widthOf(l, size, weight)); if (!best || m < best.worst) best = { worst: m, lines: [...acc, l] }; return; }
      for (let j = i + 1; j <= w.length - left + 1; j++) { const l = w.slice(i, j).join(" "); go(j, left - 1, [...acc, l], Math.max(worst, widthOf(l, size, weight))); }
    };
    go(0, n, [], 0); return best || { worst: 0, lines: [""] };
  };
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9.%$ ]/g, "").replace(/\.+(?= |$)/g, "").trim();

  const WEAK = new Set("a al con de del el en la las lo los mi o para por que se si sin su sus tu tus un una y".split(" "));

  // ---------- capas y piezas
  let cutOf = ""; // qué cortinilla se está armando: su nombre va en la clase para que, al señalarla, se sepa qué es
  const make = (host, css, html = "", cls = "") => { const e = doc.createElement("div"); if (cutOf && host === wipe) cls = (cls + " " + cutOf).trim(); if (cls) e.className = cls; e.style.cssText = "position:absolute;" + css; e.innerHTML = html; host.appendChild(e); return e; };
  const layer = (z) => make(root, `z-index:${z}`, "", "s on");
  const wipe = layer(30), capLayer = layer(50);
  const cue = (t, name, pan = 0.5) => cues.push({ t: r2(t), s: name, p: r2(pan) });
  const from = (el, a, b, t) => tl.fromTo(el, a, { ...b, immediateRender: true }, t);
  const later = (el, a, b, t) => tl.fromTo(el, a, { ...b, immediateRender: false }, t);

  // ---------- cortinillas: cada una trae un objeto con peso; `pre` = cuánto antes del golpe empieza
  const TR = {
    none: { pre: 0, rest: 0, run() {} },
    ball: { pre: 1, rest: 1, hit: 0.36, run(s, S) { const p = s.o.from;
      // `from`: no cae nada; una pieza redonda que ya está en pantalla late y crece hasta ser la escena que sigue
      if (p) { const r = p.r || 40, k = r / 80, far = Math.hypot(Math.max(p.x, W - p.x), Math.max(p.y, H - p.y)) / 80 * 1.08, b = make(wipe, `left:${p.x - 80}px;top:${p.y - 80}px;width:160px;height:160px;opacity:0;background:${s.bg[0]}`, "", "d"); tl.set(b, { opacity: 1 }, S - 0.96);
        later(b, { scale: k }, { scale: k * 1.7, duration: 0.3, ease: E.pop }, S - 0.95); cue(S - 0.95, "pop"); later(b, { scale: k * 1.7 }, { scale: far, duration: 0.56, ease: "power3.in" }, S - 0.62); cue(S - 0.6, "whoosh"); cue(S - 0.04, "slam"); tl.set(b, { opacity: 0 }, S + 0.02); if (s.bg[1]) halves(s, S - 0.06, 0.06); return; }
      const x = CX, y = Math.round(H * 0.5625), b = make(wipe, `left:${x - 80}px;top:${y - 80}px;width:160px;height:160px;background:${s.bg[0]}`, "", "d");
      from(b, { y: -(y + 220) }, { y: 0, duration: 0.36, ease: "power2.in" }, S - 1); cue(S - 0.64, "slam"); later(b, { scale: 1 }, { scale: Math.max(17.5, Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) / 80 * 1.15), duration: 0.56, ease: "power3.in" }, S - 0.62); cue(S - 0.6, "whoosh"); tl.set(b, { opacity: 0 }, S + 0.02); if (s.bg[1]) halves(s, S - 0.06, 0.06); } },
    halves: { pre: 0.5, rest: 0, hit: 0.3, run(s, S) { halves(s, S, 0.5); cue(S - 0.45, "whoosh"); cue(S - 0.02, "slam"); } },
    columns: { pre: 0.6, rest: 1, hit: 0.25, run(s, S) { (s.o.colors || ["#c5c9da", "main", "peach"]).slice(0, 3).forEach((c, i) => { const e = make(wipe, `left:${r2(i * W / 3 - 1)}px;top:0;width:${r2(W / 3 + 2)}px;height:${H + 280}px;background:${col(c)}`);
      from(e, { y: H + 80 }, { y: -20, duration: 0.4, ease: "power3.out" }, S - 0.6 + i * 0.09); tl.to(e, { y: H + 80, duration: 0.5, ease: "power3.in" }, S + 0.06 + i * 0.07); cue(S - 0.6 + i * 0.09, "whoosh", 0.2 + i * 0.3); cue(S + 0.5 + i * 0.07, "thud", 0.2 + i * 0.3); }); } },
    // Pasa de largo casi sin detenerse: el color liso no llega a 0.3 s
    disc: { pre: 0.52, rest: 1, hit: 0.35, run(s, S) { const [c, edge] = s.o.colors || ["warm", mix("warm", "ink", 0.14)], to = s.o.land, b = make(wipe, `left:${CX - 1500}px;top:${H / 2 - 1500}px;width:3000px;height:3000px;background:${col(c)};border:230px solid ${col(edge || c)}`, "", "d");
      from(b, { y: -(H + 1380), scale: 1 }, { y: 0, duration: 0.5, ease: "power2.in" }, S - 0.52); cue(S - 0.47, "whoosh"); cue(S - 0.02, "slam");
      if (to) { tl.to(b, { x: to.x - CX, y: to.y - H / 2, scale: (2 * (to.r || 56)) / 3000, duration: 0.6, ease: "power3.inOut" }, S + 0.06); tl.set(b, { opacity: 0 }, S + 0.67); cue(S + 0.65, "coin", to.x / W); }
      else { tl.to(b, { y: H + 1480, duration: 0.44, ease: "power1.in" }, S + 0.02); cue(S + 0.06, "whoosh", 0.7); } } },
    burst: { pre: 0.56, rest: 0.5, hit: 0.3, run(s, S) { const [a, b2] = s.o.colors || ["warm", mix("warm", "white", 0.28)]; [[W / 4, H / 4], [W * 0.75, H / 4], [W / 4, H * 0.75], [W * 0.75, H * 0.75]].forEach(([x, y], i) => { const e = make(wipe, `left:${x - 720}px;top:${y - 720}px;width:1440px;height:1440px;background:${col(i % 3 ? a : b2)}`, "", "d");
      from(e, { scale: 0, x: CX - x, y: Math.round(H * 0.4167) - y }, { scale: 1, x: 0, y: 0, duration: 0.42, ease: "power3.in" }, S - 0.56 + i * 0.035); tl.to(e, { y: H + 780, rotation: 30, duration: 0.55, ease: "power2.in" }, S + 0.04 + [0.12, 0.16, 0, 0.05][i]); }); cue(S - 0.56, "whoosh"); cue(S - 0.08, "slam"); cue(S + 0.14, "whoosh", 0.7); } },
  };
  function halves(s, S, d) { const c2 = s.bg[1] || s.bg[0]; [[`top:-40px;height:${s.split + 40}px;background:${s.bg[0]}`, -s.split - 60], [`top:${s.split - 1}px;height:${H - s.split + 41}px;background:${c2}`, H - s.split + 60]].forEach(([css, y]) => { const e = make(wipe, `left:0;width:${W}px;${css}`); from(e, { y }, { y: 0, duration: d, ease: "power3.in" }, S - d); tl.set(e, { opacity: 0 }, S + 0.03); }); }

  // ---------- una escena
  class Scene {
    constructor(id, o, build) { Object.assign(this, { id, o, build, els: [], settled: 0, leaves: [], dances: [], boxes: [] }); }
    // --- tiempo: siempre relativo a la escena; devuelven el segundo del video
    beat(n = 0) { return this.start + n * BEAT; }
    word(text, nth = 1) {
      const ws = this.words; if (!ws) { fail(this, `no tiene voz, así que word("${text}") no existe; usa s.beat(n)`); return this.start + 1; }
      const want = norm(text).split(/\s+/), all = ws.map((w) => norm(w[0])); let seen = 0;
      for (let i = 0; i + want.length <= all.length; i++) if (want.every((w, j) => all[i + j] === w) && ++seen === nth) return this.voiceAt + ws[i][1];
      fail(this, `la voz no dice "${text}"${nth > 1 ? ` ${nth} veces` : ""}. Palabras: ${ws.map((w) => w[0]).join(" ")}`); return this.start + 1;
    }
    _arm(t, d) { if (!this._accent) this.settled = Math.max(this.settled, t + d); }
    _time(t, what) { if (typeof t !== "number" || !isFinite(t)) { fail(this, `${what} necesita un tiempo: s.beat(n) o s.word("palabra"). Llegó: ${String(t)}`); return this.start + 1; } if (t < this.start - 0.01) fail(this, `${what} empieza antes que la escena; usa s.beat(n) o s.word("palabra"), no segundos sueltos`); return t; }
    // --- crear piezas. x,y = centro (en text, y = borde de arriba)
    _put(kind, b, css, html, o = {}) {
      const e = make(this.node, `left:${r2(b.x)}px;top:${r2(b.y)}px;width:${r2(b.w)}px;height:${r2(b.h)}px;${o.z ? `z-index:${o.z};` : ""}`, `<div class="n${o.ic ? " ic" : ""}" style="${css}">${html}</div>`, "o");
      e.inner = e.querySelector(".n"); e.kind = kind; e.name = o.name || kind; e.c = { x: b.x + b.w / 2, y: b.y + b.h / 2, r: b.w / 2 }; e.q = (sel) => e.querySelector(sel);
      e.box = { el: e, ...b, kind, name: e.name, t0: this.start, t1: Infinity, over: o.over }; this.boxes.push(e.box); this.els.push(e); return e;
    }
    text(str, o = {}) {
      const weight = o.bold === false ? 600 : 800, center = o.align === "center", x = o.x ?? (center ? CX : 82), max = o.w || (center ? 2 * Math.min(x - 60, W - 60 - x) : W - 80 - x); let size = o.size || 84, lines = Array.isArray(str) ? str : /\n/.test(str) ? String(str).split("\n").map((l) => l.trim()).filter(Boolean) : null;
      if (str == null || str === "") { fail(this, "un texto llegó vacío; revisa TEXT"); str = " "; }
      if (!lines) { lines = [String(str)]; for (let n = 2; n <= (o.lines || 1) && widthOf(wrapInto(String(str), n - 1, size, weight).lines.reduce((a, b) => (widthOf(a, size, weight) > widthOf(b, size, weight) ? a : b)), size, weight) > max; n++) lines = wrapInto(String(str), n, size, weight).lines; }
      const wide = Math.max(...lines.map((l) => widthOf(l, size, weight)));
      if (wide > max) { const fit = Math.floor((size * max) / wide); if (fit < Math.max(30, size * 0.6)) fail(this, `el texto «${cut(lines.join(" "))}» no cabe en ${Math.round(max)} px; acórtalo o usa lines: ${(o.lines || 1) + 1}`); size = fit; }
      const w = Math.max(...lines.map((l) => widthOf(l, size, weight))) + 4, h = size * 1.12 * lines.length, color = o.color || inkOn(this._bgAt(o.y ?? Z.title));
      const el = this._put("text", { x: center ? x - w / 2 : x, y: o.y ?? Z.title, w, h }, "", `<div class="m" style="font-size:${size}px;font-weight:${weight};letter-spacing:${weight === 800 ? "-0.02em" : 0};color:${col(color)};text-align:${center ? "center" : "left"}"><span class="up">${lines.map(esc).join("<br>")}</span></div>`, { ...o, name: `«${cut(lines.join(" "))}»` });
      if (!o.over && contrast(color, this._bgAt(el.box.y + h / 2)) < 2.2) fail(this, `el texto ${el.name} casi no se lee sobre ese fondo; cambia color`);
      return el;
    }
    _bgAt(y) { return this.bg[1] && y > this.split ? this.bg[1] : this.bg[0]; }
    _disc(kind, html, o, css = "") { const r = o.r || 72, b = { x: (o.x ?? CX) - r, y: (o.y ?? Z.mid - 60) - r, w: 2 * r, h: 2 * r }, e = this._put(kind, b, `border-radius:50%;display:flex;align-items:center;justify-content:center;${css}`, html + (o.check ? CHECK : ""), o); if (o.check) { e.ck = e.querySelector(".ck"); tl.set(e.ck, { scale: 0 }, 0); } return e; }
    icon(name, o = {}) { return this._disc("icon", icon(this, name, o.stroke), { name: `icono ${name}`, ic: true, ...o }, `background:${col(o.color || "soft")}`); }
    person(o = {}) { const who = ((Math.round(o.who ?? 0) % 6) + 6) % 6, r = o.r || 110; return this._disc("person", `<div style="position:absolute;inset:0;border-radius:50%;overflow:hidden">${personSvg(who, o)}</div>`, { name: `persona ${who}`, ...o, r }, `background:${col(o.color || "mist")};box-shadow:0 0 0 ${r2(Math.max(3, r * 0.04))}px #fff,0 14px 30px rgba(25,26,32,.16)`); }
    logo(file, o = {}) { this._file(file); return this._disc("logo", `<img src="assets/${file}" style="width:64%;height:64%;object-fit:contain">`, { name: file, ...o }, `background:${col(o.color || "white")}`); }
    coin(o = {}) { const r = o.r || 56; return this._disc("coin", `<span style="font-size:${r * 1.04}px;line-height:1">${esc(o.text ?? "$")}</span>`, { r, ...o }, `background:${col("coin")};border:${r2(r * 0.16)}px solid ${col("coinEdge")};color:${col("coinInk")}`); }
    // El video del cliente, en movimiento: va DEBAJO de la escena (su fondo se vuelve transparente) y build.mjs lo escribe
    // como <video> fijo para que la nube lo pinte cuadro por cuadro. full (default): llena la escena; con w/h: una ventana.
    clip(file, o = {}) {
      this._file(file); if (!/\.mp4$/i.test(file)) { fail(this, `s.clip("${file}"): sólo videos .mp4 de assets/`); return null; }
      if (this._clip) { fail(this, "una escena lleva un solo clip; pon el otro en su propia escena"); return null; }
      const full = !(o.w || o.h), w = full ? W : o.w || Math.round(W * 0.78), h = full ? H : o.h || Math.round(w * 1.25), from = Math.max(0, Number(o.from) || 0);
      const box = full ? { x: 0, y: 0, w, h } : { x: Math.round((o.x ?? CX) - w / 2), y: Math.round((o.y ?? Z.mid) - h / 2), w, h };
      const start = r2(Math.max(0, this.start - (this.index ? TR[this.enter].pre : 0))), end = r2(this.next + 0.04), long = (D.clips || {})[file];
      // `cuts`: el mismo video cortado al ritmo de la voz. Cada corte es un <video> más, pegado al anterior: la nube los pinta igual que uno solo
      const cuts = [].concat(o.cuts || []).map((q, i) => ({ start: r2(this._time(q && q.at, `el corte ${i + 1} de s.clip`)), from: Math.max(0, Number(q && q.from) || 0), zoom: q && q.zoom, x: q && q.x, y: q && q.y, sound: q && q.sound }));
      const parts = [{ start, from, zoom: o.cuts ? o.zoom : 0, x: o.fx, y: o.fy }, ...cuts];
      this.node.style.background = "transparent";
      parts.forEach((q, i) => {
        const n = parts[i + 1], till = n ? r2(n.start + 0.04) : end, size = r2(till - q.start);
        if (n && n.start - q.start < 0.3) return fail(this, `el corte ${i + 1} de s.clip queda a menos de 0.3 s del anterior (o va antes): ponlos en orden y con aire`);
        if (!n && i && q.start > this.next - 0.3) return fail(this, `el corte ${i} de s.clip empieza cuando la escena ya se va`);
        if (long && q.from >= long - 0.3) return fail(this, `s.clip("${file}", { from: ${q.from} }): el clip sólo dura ${long} s`);
        if (long && q.from + size > long + 0.05) return fail(this, `el clip "${file}" dura ${long} s y ${cuts.length ? "este tramo" : "esta escena"} pide ${size} s desde el segundo ${q.from}: usa un from más chico${cuts.length ? ", o mete otro corte" : ", una escena más corta (escribe menos voz en ella) o varios tramos con cuts"}`);
        // zoom: acercamiento a un punto del cuadro (x, y de 0 a 1); sólo a pantalla completa, donde el marco lo recorta
        const z = full ? Math.min(2.2, Math.max(1, Number(q.zoom) || 1)) : 1, zw = box.w * z, zh = box.h * z, px = Math.min(1, Math.max(0, q.x ?? 0.5)), py = Math.min(1, Math.max(0, q.y ?? 0.5));
        const at = z > 1 ? { x: Math.round(Math.min(0, Math.max(box.w - zw, box.w / 2 - px * zw))), y: Math.round(Math.min(0, Math.max(box.h - zh, box.h / 2 - py * zh))), w: Math.round(zw), h: Math.round(zh) } : box;
        clips.push({ k: clips.length, file, start: q.start, end: till, from: q.from, box: at, round: full ? 0 : o.round ?? 40, bg: this.bg[0], scene: this.id });
        if (i && q.sound !== false) cue(q.start, q.sound || (i % 2 ? "whoosh" : "pop"), 0.35);
      });
      this._clip = clips[clips.length - 1]; return this._clip;
    }
    photo(file, o = {}) { this._file(file); const w = o.w || 640, h = o.h || 640; return this._put("photo", { x: (o.x ?? CX) - w / 2, y: (o.y ?? Z.mid) - h / 2, w, h }, `border-radius:${o.round ?? 48}px;overflow:hidden;background:#fff;border:14px solid #fff;box-shadow:0 18px 40px rgba(25,26,32,.14)`, `<img src="assets/${file}" style="width:100%;height:100%;object-fit:cover;border-radius:${(o.round ?? 48) - 12}px;display:block">`, { name: file, ...o }); }
    svg(markup, o = {}) { const w = o.w || 400, h = o.h || w; return this._put("svg", { x: (o.x ?? CX) - w / 2, y: (o.y ?? Z.mid) - h / 2, w, h }, "", `<svg viewBox="${o.view || "0 0 100 100"}" width="${w}" height="${h}" style="display:block;overflow:visible" fill="none" stroke-linecap="round" stroke-linejoin="round">${tint(markup)}</svg>`, { name: "dibujo", ...o }); }
    html(markup, o = {}) { const w = o.w || 400, h = o.h || 400; return this._put("html", { x: (o.x ?? CX) - w / 2, y: (o.y ?? Z.mid) - h / 2, w, h }, "", markup, { name: "html", ...o }); }
    rect(o = {}) { const w = o.w || 400, h = o.h || 200; return this._put("rect", { x: (o.x ?? CX) - w / 2, y: (o.y ?? Z.mid) - h / 2, w, h }, `background:${col(o.color || "white")};border-radius:${o.round ?? 32}px`, "", { over: true, ...o }); }
    floor(y = Z.floor, o = {}) { const e = this.rect({ x: o.x ?? CX - 40, y: y + 5, w: o.w || W - 200, h: 10, round: 5, color: o.color || mix(this._bgAt(y), inkOn(this._bgAt(y)), inkOn(this._bgAt(y)) === "ink" ? 0.1 : 0.26) }); return e; }
    button(str, o = {}) { let size = o.size || 88; const max = Math.min(W - 200, 1200), pad = 70; const w0 = widthOf(str, size); if (w0 + 2 * pad > max) { size = Math.floor((size * (max - 2 * pad)) / w0); if (size < 46) fail(this, `el botón «${cut(str)}» es muy largo; usa 3 o 4 palabras`); } const w = Math.max(520, widthOf(str, size) + 2 * pad), h = o.h || 150, bg = o.color || "ink";
      return this._put("text", { x: (o.x ?? CX) - w / 2, y: (o.y ?? Z.button), w, h }, `border-radius:${h / 2}px;background:${col(bg)};color:${col(o.ink || inkOn(bg))};font-size:${size}px;line-height:${h - 4}px;text-align:center;letter-spacing:-0.02em;white-space:nowrap`, esc(str), { ...o, name: `botón «${cut(str)}»` }); }
    bubble(str, o = {}) { const size = o.size || 44, max = (o.w || 560) - 64; let lines = [String(str)]; for (let n = 2; n < 6 && Math.max(...lines.map((l) => widthOf(l, size, 600))) > max; n++) lines = wrapInto(String(str), n, size, 600).lines; const w = Math.max(...lines.map((l) => widthOf(l, size, 600))) + 72, h = lines.length * size * 1.25 + 48, bg = o.color || (o.mine ? "soft" : "white"), x = o.x ?? (o.mine ? W - 160 - w / 2 : 80 + w / 2);
      return this._put("text", { x: x - w / 2, y: o.y ?? 600, w, h }, `background:${col(bg)};color:${col(inkOn(bg))};border-radius:${o.mine ? "36px 36px 10px 36px" : "36px 36px 36px 10px"};padding:22px 34px;font-weight:600;font-size:${size}px;line-height:1.25;white-space:nowrap;box-shadow:0 8px 20px rgba(25,26,32,.08)`, lines.map(esc).join("<br>"), { ...o, name: `globo «${cut(str)}»` }); }
    _file(f) { if (!D.files.includes(f)) fail(this, `falta assets/${f}`); }

    // --- portada: sólo texto en el cuadro 0; luego se hace chica arriba a la izquierda
    // la portada nunca queda debajo del subtítulo: el cuadro 0 es la miniatura
    cover(str, o = {}) {
      str = String(str || " "); const CV = Z.cover, own = str.split("\n").map((l) => l.trim()).filter(Boolean); this.covered = true; const ws = str.split(/\s+/).filter(Boolean), acc = norm(o.accent || "").split(" ").filter(Boolean), all = ws.map(norm); let a0 = -1, best = null; for (let i = 0; i + acc.length <= all.length && acc.length; i++) if (acc.every((w, j) => all[i + j] === w)) a0 = i;
      // si la persona puso sus saltos (\n), mandan esos
      if (own.length > 1) best = { size: Math.min(168, (W - 168) * 100 / Math.max(...own.map((l) => widthOf(l, 100))), Z.cover[3] / (own.length * 1.08)), lines: own.map((l) => l.replace(/\s+/g, " ")) };
      // prueba todos los cortes: letra grande, renglones parejos, lo destacado en renglón propio y sin terminar en «de»
      if (!best) for (let m = 1; m < 1 << Math.min(13, ws.length - 1); m++) { const lines = [[]]; ws.forEach((w, i) => { lines[lines.length - 1].push(w); if (m >> i & 1) lines.push([]); }); if (lines.length < 2 || lines.length > 5 || !lines[lines.length - 1].length) continue; const L = lines.map((l) => l.join(" ")), W2 = L.map((l) => widthOf(l, 100)), size = Math.min(168, (W - 168) * 100 / Math.max(...W2), CV[3] / (L.length * 1.08));
        const score = size - lines.slice(0, -1).filter((l) => WEAK.has(norm(l[l.length - 1]))).length * 9 - (a0 > 0 && !(m >> (a0 - 1) & 1) ? 12 : 0) - W2.reduce((q, w) => q + (w < 0.45 * Math.max(...W2) ? 7 : 0), 0) - L.length; if (!best || score > best.score) best = { score, size, lines: L }; }
      best ||= { size: 168, lines: [str] };
      const size = Math.floor(best.size), n = best.lines.length, h = size * 1.08 * n, top = Math.max(Z.cover[0], Math.min(Z.cover[1], Z.cover[2] - h / 2, (this.words && this.o.captions !== false ? Z.cap - 16 : Infinity) - h)), [ly, lh] = Z.land; if (o.accent && a0 < 0) fail(this, `accent "${o.accent}" no está en la pregunta`); if (size < (own.length > 1 ? 64 : 96)) fail(this, "la pregunta es larga para la portada; déjala en 10 palabras o menos"); let k = 0;
      const html = best.lines.map((l) => `<div>${l.split(" ").map((w) => { const on = a0 >= 0 && k >= a0 && k < a0 + acc.length; k++; return on ? `<span style="color:${col(o.color || "main")}">${esc(w)}</span>` : esc(w); }).join(" ")}</div>`).join("");
      const k2 = Math.min(0.47, lh / h), w = Math.max(...best.lines.map((l) => widthOf(l, size))), e = this._put("text", { x: 84, y: ly, w: w * k2, h: h * k2 }, "", "", { name: "título", over: o.over });
      e.style.cssText = `position:absolute;left:84px;top:${top}px;width:${W - 168}px;height:${h}px;color:${col(inkOn(this.bg[0]))}`; e.inner.style.cssText = `font-size:${size}px;line-height:1.08;letter-spacing:-0.02em;white-space:nowrap`; e.inner.innerHTML = html; e.armed = e.isCover = true;
      if (this.index) { G.gsap.set(e, { scale: k2, y: ly - top, transformOrigin: "0% 0%" }); from(e.inner, { scale: 0 }, { scale: 1, duration: DD.popRing, ease: E.pop, transformOrigin: "0% 0%" }, this.beat(0.5)); cue(this.beat(0.5), "pop", 0.3); this._arm(this.beat(0.5), 0.6); e.bottom = ly + h * k2; return e; } // si la pregunta no abre, entra ya chica
      tl.fromTo(e, { scale: 1, y: 0 }, { scale: k2, y: ly - top, duration: 0.6, ease: "power3.inOut", transformOrigin: "0% 0%" }, 0.9); cue(0.9, "whoosh"); this._arm(0.9, 0.6); e.bottom = ly + h * k2; return e;
    }

    // --- entradas (cuentan para "ya está armada")
    _in(e, t, what, d) { t = this._time(t, what); if (!e || !e.style) { fail(this, `${what} recibió algo que no es una pieza`); return null; } if (!e.armed && e.box) e.box.t0 = t; e.armed = true; this._arm(t, d); return t; }
    pop(e, t, o = {}) { t = this._in(e, t, "pop", DD.popRing); if (t == null) return e; from(e, { scale: 0 }, { scale: 1, duration: DD.popRing, ease: E.pop }, t); if (o.sound !== false) cue(t, o.sound || "pop", (e.c?.x ?? CX) / W); return e; }
    rise(e, t, o = {}) { t = this._in(e, t, "rise", 0.75); if (t == null) return e; const u = e.querySelector(".up"); if (!u || e.kind !== "text") return this.pop(e, t, o); from(u, { yPercent: 135 }, { yPercent: 0, duration: 0.75, ease: E.drop }, t); if (o.sound !== false) cue(t, o.sound || "swish", 0.4); return e; }
    drop(e, t, o = {}) { const d = o.dur || 0.42; t = this._in(e, t, "drop", d + 0.28); if (t == null) return e; from(e, { y: -(e.c.y + e.c.r + 420) }, { y: 0, duration: d, ease: "power2.in" }, t); later(e.inner, { scaleY: 1 }, { scaleY: 0.86, duration: 0.6, ease: E.nod, transformOrigin: "50% 100%" }, t + d); if (o.sound !== false) cue(t + d, o.sound || "thud", e.c.x / W); return e; }
    fall(e, t, o = {}) { t = this._in(e, t, "fall", DD.dropSettle); if (t == null) return e; from(e, { rotation: o.turn ?? 0, scale: 0.8 }, { rotation: 0, scale: 1, duration: DD.dropSettle, ease: E.drop }, t);
      // Cae hasta su lugar y rebota hacia arriba: nunca baja más, o taparía por un momento el texto de abajo
      from(e, { y: -(e.c.y + e.c.r + 420) }, { y: 0, duration: 0.28, ease: "power2.in" }, t); later(e, { y: 0 }, { y: -54, duration: 0.15, ease: "power2.out" }, t + 0.28); later(e, { y: -54 }, { y: 0, duration: 0.17, ease: "power2.in" }, t + 0.43); if (o.sound !== false) cue(t + 0.26, o.sound || "slam", e.c.x / W); return e; }
    fly(e, t, o = {}) { const [x, y] = o.from || [CX, Math.round(H * 0.46875)]; t = this._in(e, t, "fly", DD.dropSettle); if (t == null) return e; from(e, { x: x - e.c.x, y: y - e.c.y, scale: 0 }, { x: 0, y: 0, scale: 1, duration: DD.dropSettle, ease: E.drop }, t); if (o.sound !== false) cue(t, o.sound || "zip", e.c.x / W); return e; }
    slide(e, t, o = {}) { const right = o.from !== "left"; t = this._in(e, t, "slide", DD.dropSettle); if (t == null) return e; from(e, { x: right ? W + 80 - e.box.x : -(e.box.x + e.box.w + 80) }, { x: 0, duration: DD.dropSettle, ease: E.drop }, t); if (o.sound !== false) cue(t, o.sound || "whoosh", right ? 0.7 : 0.3); return e; }
    stretch(e, t) { t = this._in(e, t, "stretch", 0.5); if (t != null) from(e, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power3.out", transformOrigin: "0% 50%" }, t); return e; }
    check(e, t) { t = this._time(t, "check"); if (!e.ck) { fail(this, "check() necesita una pieza creada con check: true"); return e; } tl.fromTo(e.ck, { scale: 0 }, { scale: 1, duration: DD.popRing, ease: E.pop, immediateRender: false }, t); this._arm(t, 0.4); cue(t, "ding", e.c.x / W); return e; }
    move(e, t, o = {}) { t = this._time(t, "move"); const d = o.dur || 0.6, x = o.x ?? e.c.x, y = o.y ?? e.c.y, k = o.scale ?? 1; tl.to(e, { x: x - (e.box.x0 ?? e.c.x), y: y - (e.box.y0 ?? e.c.y), scale: k, duration: d, ease: "power3.inOut" }, t); const b = e.box, nb = { ...b, x0: b.x0 ?? e.c.x, y0: b.y0 ?? e.c.y, w0: b.w0 ?? b.w, h0: b.h0 ?? b.h, t0: t + d, t1: Infinity }; nb.w = nb.w0 * k; nb.h = nb.h0 * k; nb.x = x - nb.w / 2; nb.y = y - nb.h / 2; b.t1 = t; e.box = nb; e.c = { x, y, r: nb.w / 2 }; this.boxes.push(nb); this._arm(t, d); cue(t, "whoosh", 0.5); return e; }
    hide(e, t) { t = this._time(t, "hide"); tl.to(e, { scale: 0, duration: 0.25, ease: "power2.in" }, t); e.box.t1 = t + 0.1; this._arm(t, 0.25); cue(t, "bloop", 0.5); return e; }
    // renglón que cambia de texto: steps({x,y,size}, [[t,"1 vuelta"],[t,"2 vueltas"]])
    steps(o, list) { let prev; list.forEach(([t, str]) => { const e = this.text(str, { size: 62, ...o }); this.pop(e, t, { sound: false }); if (prev) { tl.set(prev, { opacity: 0 }, t); prev.box.t1 = t; } prev = e; }); return prev; }
    // --- golpes: no mueven de lugar, sólo avisan el pulso
    kick(e, t, v = { y: -16 }) { t = this._time(t, "kick"); [].concat(e).forEach((x, i) => later(x.inner || x, { x: 0, y: 0, rotation: 0 }, { ...v, duration: DD.hitRecoil, ease: E.hit }, t + i * 0.07)); return e; }
    pulse(e, t, k = 1.05) { later(e.inner || e, { scale: 1 }, { scale: k, duration: 0.7, ease: E.nod }, this._time(t, "pulse")); return e; }
    dance(els, v = {}) { this.dances.push([[].concat(els).filter(Boolean), v]); }
    scatter(els) { this.leaves.push((t) => [].concat(els).forEach((e, i) => tl.to(e, { x: (i % 2 ? -1 : 1) * (460 + i * 40), y: -260 + i * 60, rotation: i % 2 ? -160 : 160, duration: 0.5, ease: "power2.out" }, t))); }
    leave(fn) { this.leaves.push(fn); }
    cue(t, name, pan) { cue(this._time(t, "cue"), name, pan); }
    frame(fn) { frames.push({ s: this, fn }); }

    // --- conjuntos listos
    stopwatch(o = {}) { // cronómetro que camina con el pulso
      const k = (o.size || 340) / 340, e = this._put("svg", { x: (o.x ?? CX) - 170 * k, y: (o.y ?? Z.mid + 40) - 215 * k, w: 340 * k, h: 390 * k }, "", `<svg width="${340 * k}" height="${390 * k}" viewBox="-170 -215 340 390" style="display:block;overflow:visible"><g fill="${C.ink}"><rect x="-26" y="-206" width="52" height="46" rx="12"/><rect x="92" y="-158" width="44" height="30" rx="10" transform="rotate(42 114 -143)"/><circle r="160"/></g><circle r="136" fill="#fff"/><g stroke="${C.ink}" stroke-width="9" stroke-linecap="round"><path d="M0 -114V-94M0 114V94M-114 0H-94M114 0H94"/></g><path class="slice" fill="${C.warm}"/><path class="hand" d="M0 0V-92" stroke="${C.ink}" stroke-width="14" stroke-linecap="round"/><circle r="15" fill="${C.ink}"/></svg>`, { name: "cronómetro", ...o });
      const hand = e.q(".hand"), slice = e.q(".slice"), t0 = o.at ?? this.start + 1.5, st = 360 / (o.ticks || 12);
      this.frame((t) => { const n = Math.max(0, t - t0), b = Math.floor(n / BEAT), a = t > t0 ? (b + SC.popRing(n - b * BEAT)) * st : 0, r = (Math.max(0.01, a % 360) * Math.PI) / 180; hand.setAttribute("transform", `rotate(${a.toFixed(2)})`); slice.setAttribute("d", `M0 0V-84A84 84 0 ${a % 360 > 180 ? 1 : 0} 1 ${(84 * Math.sin(r)).toFixed(2)} ${(-84 * Math.cos(r)).toFixed(2)}Z`); });
      for (let t = t0; t < this.end; t += BEAT) cue(t, "tick"); return e; }
    waves(o = {}) { // puntos que se inflan en onda con cada golpe
      const c = doc.createElement("canvas"); c.width = W; c.height = H; c.style.cssText = "position:absolute;left:0;top:0"; this.node.insertBefore(c, this.node.firstChild); const cx = c.getContext("2d"), color = col(o.color || mix(this.bg[0], "white", 0.3)), X = o.x ?? CX, Y = o.y ?? Z.top + 270, hits = o.at || Array.from({ length: 40 }, (_, i) => this.beat(0.5 + i * 2)).filter((t) => t < this.end);
      this.frame((t) => { cx.clearRect(0, 0, W, H); cx.fillStyle = color; for (let j = 0; j * 90 + 60 < H; j++) for (let i = 0; i * 90 + 45 < W; i++) { const x = 45 + i * 90, y = 60 + j * 90; if (y < Z.waves[0] || y > Z.waves[1]) continue; const r = Math.hypot(x - X, y - Y) / 90; let h = 0; for (const b of hits) if (t >= b) h += Math.exp(-(((t - b - r / 13) / 0.1) ** 2) / 2) * Math.exp(-r / 14); cx.beginPath(); cx.arc(x, y, 5 + 24 * Math.min(1, h), 0, 7); cx.fill(); } }); }
    marquee(str, o = {}) { // dos renglones gigantes que avanzan con el pulso, arriba y abajo
      const word = `${str} · `, w1 = widthOf(word, 150), L = this.length, total = 120 + 60 * L + 70 * (L / BEAT), txt = word.repeat(Math.min(60, Math.ceil((total + W + 200) / w1))), css = (y) => `top:${y}px;left:0;font-size:150px;line-height:1.12;letter-spacing:-0.02em;white-space:nowrap;color:${col(o.color || mix(this.bg[0], "white", 0.14))}`, a = make(this.node, css(Z.marquee[0]), esc(txt)), b = make(this.node, css(Z.marquee[1]), esc(txt)); this.node.insertBefore(b, this.node.firstChild); this.node.insertBefore(a, b);
      this.frame((t) => { const n = Math.max(0, t - this.start); let u = 100 + 60 * n; for (let k = 0; k * BEAT < n; k++) u += 70 * (1 - 2 ** (-10 * Math.min(1, (n - k * BEAT) / 0.426))); G.gsap.set(a, { x: -u }); G.gsap.set(b, { x: u - total - 100 }); }); }
    send(a, b, t, o = {}) { // una pelotita va de una pieza a otra, toca y regresa; devuelve cuándo terminó
      t = this._time(t, "send"); const d = o.dur || 0.94, A = [a.c.x + a.c.r + 2, a.c.y], B = [b.c.x - b.c.r - 6, b.c.y], M = [(A[0] + B[0]) / 2 + 30, B[1] + (A[1] - B[1]) * 0.08], P = (u) => [0, 1].map((i) => (1 - u) ** 2 * A[i] + 2 * u * (1 - u) * M[i] + u * u * B[i]), bg = this._bgAt(A[1]);
      const w = doc.createElementNS("http://www.w3.org/2000/svg", "path"); w.setAttribute("d", "M" + Array.from({ length: 25 }, (_, i) => P(i / 24).map((v) => v.toFixed(1)).join(" ")).join("L")); w.setAttribute("stroke", col(o.line || mix(bg, "ink", 0.22))); this.wires.appendChild(w); (this.lines ||= []).push(Array.from({ length: 49 }, (_, i) => P(i / 48))); from(w, { opacity: 0 }, { opacity: 1, duration: 0.3 }, Math.min(t, this.beat(1)));
      const e = make(this.node, `left:-20px;top:-20px;width:40px;height:40px;background:${col(o.color || "main")}`, "", "d"), st = { u: 0 }, put = () => { const p = P(st.u); G.gsap.set(e, { x: p[0], y: p[1] }); }; put();
      from(e, { opacity: 0 }, { opacity: 1, duration: 0.01 }, t); tl.to(st, { u: 1, duration: d * 0.46, ease: "power2.inOut", onUpdate: put }, t); tl.to(st, { u: 0, duration: d * 0.46, ease: "power2.inOut", onUpdate: put }, t + d * 0.54); tl.set(e, { opacity: 0 }, t + d);
      this.kick(b, t + d * 0.45, { x: 16 }); cue(t, "zip", 0.3); cue(t + d * 0.45, "bloop", 0.75); this._arm(t, d); if (b.ck) this.check(b, t + d); return t + d; }
    columns(list, o = {}) { // gráfica de columnas: [{label, value, show, color, icon|logo, at}]
      const base = o.base || Z.floor, n = list.length, step = n === 2 ? 380 : Math.min(300, (W - 180) / n), w = Math.min(260, step * 0.787), x0 = CX - 40 - ((n - 1) * step) / 2, top = Math.max(...list.map((c) => c.value || 0)), px = (o.height || Math.min(530, base - Z.title - 200)) / top;
      if (n < 2 || n > 5) fail(this, "columns() lleva de 2 a 5 columnas"); list.forEach((c) => { if (typeof c.value !== "number" || c.value <= 0) fail(this, `la columna «${c.label}» necesita value numérico mayor que 0`); });
      const pit = make(this.node, `left:0;top:${base - 740}px;width:${W}px;height:740px;overflow:hidden`), fl = this.floor(base - 2, { color: inkOn(this._bgAt(base)) }); this.stretch(fl, this.beat(0.5));
      return list.map((c, i) => { const x = x0 + i * step, h = c.value * px, bg = c.color || ["#c5c9da", "main", "peach", "soft", "warm"][i], inside = h > 240, stub = Math.min(150, h), show = String(c.show ?? c.value), fs = Math.min(96, (w - 30) / widthOf(show, 1)), t = this._time(c.at ?? this.beat(3 + i * 2), "columns");
        const e = make(pit, `left:${x - w / 2}px;top:0;width:${w}px;height:900px;border-radius:34px 34px 0 0;text-align:center;background:${col(bg)};color:${col(inside ? inkOn(bg) : inkOn(this._bgAt(base)))}`, `<b style="display:block;position:absolute;left:-20px;right:-20px;top:${inside ? 26 : -fs - 14}px;font-size:${fs}px;line-height:1;letter-spacing:-0.04em">${esc(show)}</b>`);
        from(e, { scaleX: 0 }, { scaleX: 1, duration: DD.popRing, ease: E.pop }, this.beat(1.5) + i * 0.1); from(e, { y: 740 - stub }, { y: 740 - h, duration: DD.dropSettle, ease: E.grow }, t); from(e.querySelector("b"), { opacity: 0 }, { opacity: 1, duration: 0.05 }, t + 0.1); cue(t, "rise", 0.2 + (i * 0.6) / n); cue(t + 0.3, "ding", 0.2 + (i * 0.6) / n); this._arm(t, DD.dropSettle);
        if ((c.icon || c.logo) && h > 110) { const m = c.logo ? this.logo(c.logo, { x, y: base - 62, r: 44, over: true, z: 5 }) : this.icon(c.icon, { x, y: base - 62, r: 44, color: "white", over: true, z: 5 }); this.pop(m, this.beat(1.6) + i * 0.1, { sound: false }); }
        const l = this.text(c.label, { x, y: base + 24, size: 46, align: "center", w: step - 14 }); this.pop(l, this.beat(1.7) + i * 0.1, { sound: i ? false : "pop" }); return { x, top: base - h, at: t, grown: t + 0.6, el: e }; }); }
    pile(n, t, o = {}) { // n piezas caen una tras otra y se apilan; make(x, y, i) devuelve la pieza
      t = this._time(t, "pile"); const cols = o.cols || 4, dx = o.dx || 118, dy = o.dy || 114, X = o.x ?? CX - 40, Y = o.y ?? Z.floor - 112, gap = o.gap || 0.085, whole = Math.ceil(n), out = []; if (whole > 40) fail(this, "pile(): máximo 40 piezas");
      for (let i = 0; i < Math.min(40, whole); i++) { const row = Math.floor(i / cols), part = i === whole - 1 ? n - i : 1, left = whole - row * cols, shift = o.center !== false && left < cols ? ((cols - left) * dx) / 2 : 0, e = (o.make || ((x, y) => this.coin({ x, y, over: true })))(X + (i % cols) * dx + shift, Y - row * dy, i); if (!e || !e.c) { fail(this, "pile(): make debe devolver una pieza (s.icon, s.coin…)"); break; }
        if (part < 1) e.inner.style.clipPath = `inset(0 ${((1 - part) * 100).toFixed(1)}% 0 0)`; this.drop(e, t + i * gap, { dur: 0.32, sound: o.sound || "coin" }); out.push(e); } out.done = t + whole * gap + 0.4; return out; }
    ghosty(o = {}) { // personaje opcional; y = piso. Los gestos llevan tiempo: g.happy(s.beat(6))
      const r = ghostyRig(); if (!this._g) { this._g = { x: o.x ?? CX }; } else fail(this, "un solo Ghosty por escena"); const to = { x: o.x ?? CX, y: o.y ?? Z.floor, s: o.size || 1.3 }, t = this._time(o.at ?? this.beat(2), "ghosty"); if (this.index === 0 && t < 1.3) fail(this, "Ghosty no puede salir en la portada"); r.enter(t, { to, from: [to.x, -260] }); cue(t + 0.4, "thud", to.x / W); this._arm(t, 0.5); this._g = to; const orig = r.moveTo; return { ...bindRig(r), moveTo: (t2, x, y, q) => { to.x = x; to.y = y; orig.call(r, t2, x, y, { s: to.s, ...q }); } }; }
    get tl() { return this._tl || (this._tl = wrapTl(this)); }
  }
  // gsap directo para lo que no cubren los ayudantes; revisa tiempos y bucles
  const wrapTl = (s) => { const w = (k, n) => (...a) => { const t = a[n + 1], v = a[n]; if (v && v.repeat < 0) fail(s, "un bucle sin fin está prohibido; pon cuántas veces en repeat"); if (!a[0]) fail(s, `s.tl.${k}() recibió una pieza que no existe`); s._time(t, `s.tl.${k}`); if (k !== "set") s._arm(t, (v?.duration ?? 0.5) * (1 + (v?.repeat || 0))); if (k === "fromTo" && v.immediateRender === undefined) v.immediateRender = false; tl[k](...a); return s.tl; }; return { to: w("to", 1), from: w("from", 1), fromTo: w("fromTo", 2), set: w("set", 1) }; };
  let rig = null; const ghostyRig = () => { if (rig) return rig; if (!D.ghosty || !G.GhostyRig) throw new Error("falta assets/ghosty.svg o assets/rig.js"); const st = layer(40); st.innerHTML = `<svg id="stage" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${D.ghosty}</svg>`; rig = G.GhostyRig.create(tl, { root: "#stage" }); rig.place(CX, -400, 1.3).idle(0, total); return rig; };
  const bindRig = (r) => { const o = {}; for (const k of ["idle", "look", "blink", "wink", "happy", "proud", "shy", "wave", "hop", "surprise", "confused", "think", "laugh", "nod", "shake", "lean", "celebrate", "hearts", "sparkles"]) o[k] = (...a) => { r[k](...a); return o; }; return o; };

  // ---------- subtítulo: un renglón, palabra dicha en blanco y la actual en color
  function captionLines(words) {
    const n = words.length, best = Array(n + 1).fill(null); best[n] = { cost: 0, cuts: [] };
    for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j <= Math.min(n, i + 5); j++) {
      const l = words.slice(i, j).map((w) => w[0]), inner = words.slice(i, j - 1).some((w, k) => /[.,:;?!…]$/.test(w[0]) || words[i + k + 1][1] - w[2] > 0.6), wide = widthOf(l.join(" "), 64); if (j > i + 1 && (wide > Math.min(W - 280, 1100) || inner)) break;
      const end = /[.,:;?!…]$/.test(l[l.length - 1]), cost = (j - i - 3) ** 2 * 0.6 + (!end && WEAK.has(norm(l[l.length - 1])) ? 6 : 0) + (wide < 220 ? 2 : 0) + best[j].cost; if (!best[i] || cost < best[i].cost) best[i] = { cost, cuts: [j, ...best[j].cuts] };
    }
    let i = 0; return best[0].cuts.map((j) => { const r = words.slice(i, j); i = j; return r; });
  }
  function captions(s) {
    if (!s.words || s.o.captions === false) return; const L = captionLines(s.words), at = (t) => s.voiceAt + t;
    const cw = D.look && D.look !== "clasica" ? 600 : 800; // con look, el subtítulo va en la letra de texto (la de títulos puede ser manuscrita)
    L.forEach((ws, i) => { let wide = widthOf(ws.map((w) => w[0]).join(" "), 64, cw), size = Math.min(64, Math.floor((64 * Math.min(W - 220, 1200)) / wide)), a = Math.max(s.start + 0.02, at(ws[0][1]) - 0.06), b = L[i + 1] ? at(L[i + 1][0][1]) - 0.06 : Math.min(at(ws[ws.length - 1][2]) + 0.35, s.next - 0.02);
      if (!s.index && s.covered && (a = Math.max(a, s.start + 1.6)) >= b) return; // la portada es sólo el gancho: el subtítulo entra cuando la pregunta ya subió a su lugar
      const e = doc.createElement("div"); e.className = "k"; if (D.look && D.look !== "clasica" && contrast("white", C.deep) >= 4.5) e.style.background = C.deep; if (cw === 600) e.style.fontWeight = 600; e.style.fontSize = size + "px"; e.style.left = CX + "px"; e.style.top = Z.cap + "px"; ws.forEach((w, j) => { if (j) e.appendChild(doc.createTextNode(" ")); const sp = doc.createElement("span"); sp.textContent = w[0]; e.appendChild(sp); tl.set(sp, { color: C.word }, at(w[1])); tl.set(sp, { color: "#ffffff" }, Math.max(at(w[2]), at(w[1]) + 0.06)); }); capLayer.appendChild(e);
      G.gsap.set(e, { xPercent: -50 }); tl.set(e, { opacity: 1 }, a); tl.set(e, { opacity: 0 }, b); tl.fromTo(e, { scale: 0.92 }, { scale: 1, duration: 0.3, ease: E.pop, immediateRender: false }, a); });
  }

  // ---------- en todo formato, el bloque de cada escena (título + objeto + botón) va centrado en el área segura, arriba del subtítulo.
  // Lo hace el motor: el video sólo pone las piezas en orden. Los fondos a todo lo ancho no se mueven; `center: false` lo apaga.
  function center(s) {
    if (!s.index || s.o.center === false || s._g) return;
    const B = s.boxes.filter((b) => !b.over && b.w < W * 0.9); if (!B.length) return;
    const top = Math.min(...B.map((b) => b.y)), bot = Math.max(...B.map((b) => b.y + b.h)), lo = Z.top + 20, hi = (s.words && s.o.captions !== false ? Z.cap - 24 : Z.edge[1] - 300);
    const dy = Math.round(Math.max(lo - top, Math.min(hi - bot, (lo + hi) / 2 - (top + bot) / 2))); if (Math.abs(dy) < 24) return;
    s.dy = dy; for (const b of B) { b.y += dy; b.el.style.top = r2(b.y) + "px"; if (b.el.c) b.el.c.y += dy; }
    if (s.wires) s.wires.style.top = dy + "px"; if (s.lines) s.lines = s.lines.map((l) => l.map(([x, y]) => [x, y + dy]));
  }

  // ---------- revisión de encimes y zonas (en reposo)
  function review(s) {
    const B = s.boxes, caps = s.words && s.o.captions !== false;
    for (const b of B) { if (b.over) continue; const say = b.name; if (b.t1 !== Infinity && b.t1 - b.t0 < 0.3) continue;
      if (b.x < 20 || b.x + b.w > W - 20 || b.y < Z.edge[0] || b.y + b.h > Z.edge[1]) fail(s, `${say} se sale de la pantalla (x ${Math.round(b.x)}–${Math.round(b.x + b.w)}, y ${Math.round(b.y)}–${Math.round(b.y + b.h)})`);
      else if (shape !== "vertical" && b.kind === "text" && b.x < 76) fail(s, `${say} queda pegado a la orilla izquierda, donde va la marca de la plataforma; empiézalo en x 80 o más`);
      else if (shape === "vertical" && (b.y < 238 || b.y + b.h > 1402)) warn(s, `${say} queda donde TikTok pone sus botones; usa y entre 240 y 1400`);
      if (caps && b.y + b.h > Z.cap - 8 && b.y < Z.cap + 118) fail(s, `${say} tapa los subtítulos; súbelo arriba de y ${Z.cap - 14}`);
      for (const c of B) { if (c === b || c.el === b.el || c.over || b.t0 >= c.t1 || c.t0 >= b.t1) continue; if (b.kind !== "text" || (c.kind === "text" && B.indexOf(c) < B.indexOf(b))) continue; const ox = Math.min(b.x + b.w, c.x + c.w) - Math.max(b.x, c.x), oy = Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y); if (ox > 10 && oy > 10) fail(s, `${b.name} se encima con ${c.name}; sepáralos (o pon over: true si es a propósito)`); } }
    // un texto sobre la línea de s.send no se lee
    for (const b of B) if (b.kind === "text" && !b.over && (s.lines || []).some((l) => l.some(([x, y]) => x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 4 && y < b.y + b.h + 4))) fail(s, `${b.name} queda encima de la línea de s.send; ponlo abajo o arriba de las líneas`);
    // el objeto de cada escena se ve grande: al menos 45 % del lado corto del cuadro
    const big = Math.round(shape === "vertical" ? 0.56 * W : 0.45 * Math.min(W, H)); if (s.index && !(s._clip && s._clip.box.w >= big) && !B.some((b) => (b.kind === "svg" || b.kind === "photo") && b.w >= big)) fail(s, `su objeto se ve chico; dibújalo de al menos ${big} de ancho (s.svg con w: ${big} o más)`);
    if (!s.index && !s.covered) return fail(s, "es la primera y no trae portada; empieza con s.cover(\"¿pregunta?\") y lo demás desde s.beat(2)");
    if (!s.index) for (const e of s.els) if (!e.isCover && (!e.armed || e.box.t0 < 0.8)) fail(s, `${e.name} saldría en la portada, que es sólo texto; dale entrada desde s.beat(2)`);
  }

  // ---------- armado
  let total = 0, done = false;
  const Film = {
    colors(o = {}) { for (const k in o) if (!/^#[0-9a-f]{6}$/i.test(o[k])) fail(null, `COLORS.${k} debe ser un color como "#4d6bfe"`); Object.assign(C, o); return C; },
    icons(o = {}) { Object.assign(I, o); return I; },
    // look("…"): letras y subtítulo del video (assets/looks.json). Lo aplica tools/build.mjs; aquí sólo se revisa
    look(name) { const all = D.looks || []; if (all.length && !all.includes(name)) fail(null, `look("${name}") no existe; usa uno de: ${all.join(", ")}`); if (scenes.length) fail(null, "look(...) va arriba de film.html, antes de las escenas"); },
    // El formato del video: "vertical" (1080×1920, el de siempre), "square" (1080×1080) o "wide" (1920×1080).
    format(name) { if (!SHAPES[name]) { fail(null, `format("${name}") no existe; usa "vertical", "square" o "wide"`); return; } if (scenes.length) fail(null, "format(...) va arriba de film.html, antes de las escenas"); shape = name; Z = SHAPES[name]; W = Z.w; H = Z.h; CX = W / 2; },
    scene(id, o, build) { if (typeof o === "function") { build = o; o = {}; } if (typeof build !== "function") throw new Error(`la escena "${id}" no trae su función (s) => { … }`); if (scenes.some((s) => s.id === id)) fail(null, `hay dos escenas "${id}"; cada una lleva su propio id y su renglón en lines.json`); scenes.push(new Scene(id, o, build)); },
    finish() {
      if (done) return; done = true; if (!scenes.length) throw new Error("film.html no tiene escenas"); let at = 0;
      scenes.forEach((s, i) => { const v = s.o.voice === false ? null : D.voice[s.o.voice || s.id]; if (!v && s.o.voice !== false) fail(s, `no tiene voz: falta el renglón "${s.o.voice || s.id}" en lines.json o su archivo voice/${s.o.voice || s.id}.wav (o pon voice: false)`);
        if (s.o.enter && !TR[s.o.enter]) { fail(s, `enter "${s.o.enter}" no existe; usa ${Object.keys(TR).slice(1).join(", ")}`); s.o.enter = "ball"; } const kinds = Object.keys(TR).slice(1);
        s.index = i; s.enter = i ? s.o.enter || kinds[(i - 1) % kinds.length] : "none"; if (s.enter === "none" && i) s.enter = "ball"; s.start = r2(at); s.length = (D.beats[s.id] || 12) * BEAT; at += s.length; s.next = r2(at);
        s.bg = [].concat(s.o.bg || "paper").map(col); s.split = s.o.split || Z.split; s.voice = v; s.words = v ? v.words : null; s.voiceAt = s.start + (s.o.lead ?? (i ? 0.25 : 0.2)); s.voiceEnd = v ? s.voiceAt + v.seconds : s.start; s.settled = s.start; if ((s.o.hold ?? 2.5) < 2.5) fail(s, "hold no puede ser menor a 2.5 s: la escena tiene que alcanzar a leerse"); });
      total = r2(at); scenes.forEach((s, i) => { const n = scenes[i + 1]; s.end = n ? r2(n.start - TR[n.enter].pre) : total; });
      scenes.forEach((s, i) => {
        s.node = make(root, `z-index:${i + 1};background:${s.bg[1] ? `linear-gradient(${s.bg[0]} ${s.split}px, ${s.bg[1]} ${s.split}px)` : s.bg[0]}`, "", i ? "s" : "s on"); const sv = doc.createElementNS("http://www.w3.org/2000/svg", "svg"); for (const [k, v] of [["width", W], ["height", H], ["fill", "none"], ["stroke-width", 7], ["stroke-linecap", "round"], ["style", "position:absolute;left:0;top:0"]]) sv.setAttribute(k, v); s.node.appendChild(sv); s.wires = sv;
        const hit = TR[s.enter]; if (i && s.o.from && scenes[i - 1].dy) s.o.from = { ...s.o.from, y: s.o.from.y + scenes[i - 1].dy }; if (i) { tl.set(s.node, { opacity: 1 }, s.start - (s.enter === "ball" ? 0.06 : 0)); cutOf = `cut--${s.id}--${s.enter}`; hit.run(s, s.start); cutOf = ""; } if (scenes[i + 1]) tl.set(s.node, { opacity: 0 }, s.next + 0.04);
        s.landed = s.start + 0.66; s.build(s); center(s, scenes[i - 1]); const n = scenes[i + 1]; if (n) s.leaves.forEach((f) => f(n.start - TR[n.enter].pre + TR[n.enter].hit));
        if (s._g && n) rig.exit(s.end - 0.3, { to: [s._g.x, -400] });
        s.dances.forEach(([els, v]) => { let j = 0; for (let t = Math.ceil((v.from ?? s.settled) / BEAT - 0.02) * BEAT; t < s.end - 0.6; t += (v.every || 2) * BEAT, j++) { els.forEach((e, k) => s.kick(e, t + k * 0.07, v.by || (v.nod ? { rotation: j % 2 ? -v.nod : v.nod } : { y: -14, rotation: k % 2 ? -4 : 4 }))); cue(t, "bloop", 0.5); } });
        captions(s); review(s);
      });
      if (rig) rig.finalize(total);
      // Cada clip se ve sólo en su escena. En la nube el video lo pinta HyperFrames; en la vista previa lo mueve este reloj
      const live = clips.map((c) => { const wrap = doc.getElementById(`gvclip-${c.k}`); tl.set(wrap, { opacity: 1 }, c.start); tl.set(wrap, { opacity: 0 }, c.end); return { c, v: doc.getElementById(`gvclip-${c.k}-v`) }; });
      const robot = !!(G.navigator && G.navigator.webdriver); let lastT = -1;
      const roll = (t) => { const step = t - lastT; lastT = t; if (robot) return; for (const { c, v } of live) { if (!v || typeof v.pause !== "function") continue; const inside = t >= c.start && t < c.end, want = c.from + t - c.start;
        if (!inside) { if (!v.paused) v.pause(); if (t < c.start && c.start - t < 1.2 && Math.abs((v.currentTime || 0) - c.from) > 0.05 && !v.seeking) v.currentTime = c.from; continue; } if (Math.abs((v.currentTime || 0) - want) > 0.3) v.currentTime = want; if (step > 0 && step < 0.25) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); } };
      const clock = { t: 0 }; tl.fromTo(clock, { t: 0 }, { t: total, duration: total, ease: "none", onUpdate() { for (const f of frames) if (clock.t >= f.s.start - 0.1 && clock.t <= f.s.next + 0.1) f.fn(clock.t); if (live.length) roll(clock.t); } }, 0); for (const f of frames) f.fn(f.s.start);
      G.__cues = cues; G.__timelines = G.__timelines || {}; G.__timelines.main = tl;
      G.__film = { shape, width: W, height: H, seconds: total, problems, warnings, cues, frames, clips, scenes: scenes.map((s) => ({ id: s.id, label: s.o.label || s.id, start: s.start, end: s.end, next: s.next, rest: TR[s.enter].rest, pre: TR[s.enter].pre, soft: !!s.o.soft, voice: s.voice ? s.o.voice || s.id : null, voiceAt: r2(s.voiceAt), voiceEnd: r2(s.voiceEnd), settled: r2(s.settled - s.start), hold: s.o.hold ?? 2.5 })) };
    },
  };
  G.Film = Film; G.colors = Film.colors; G.icons = Film.icons; G.scene = Film.scene; G.format = Film.format; G.look = Film.look;
})(typeof window !== "undefined" ? window : globalThis);

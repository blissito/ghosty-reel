// tienda · motor (el de pulse + tarjetas de interfaz). NO SE EDITA: lo que cambia de un video a otro vive en film.html.
// Corre igual en el navegador y en tools/build.mjs (con DOM y gsap simulados). Todo sale de FILM_DATA: duración de
// cada voz, palabras con su tiempo, largo de cada escena y ancho de cada letra. Nada de reloj propio ni azar.
(function (G) {
  "use strict";
  const D = G.FILM_DATA, SC = G.SpringCurves, DD = SC.DUR, BEAT = 0.5;
  // Formatos: el lienzo y sus zonas. El vertical es el de siempre; cuadrado y horizontal tienen las suyas, para
  // acomodar cada escena de nuevo (no se recorta el vertical). Lo elige format("…") en film.html.
  const SHAPES = {
    vertical: { w: 1080, h: 1920, top: 240, title: 262, mid: 760, floor: 1160, button: 1180, cap: 1284, split: 760, cover: [300, 560, 930, 1040], land: [260, 330], waves: [260, 1530], marquee: [64, 1560], edge: [120, 1800] },
    square: { w: 1080, h: 1080, top: 70, title: 80, mid: 440, floor: 760, button: 740, cap: 930, split: 540, cover: [90, 400, 470, 760], land: [80, 230], waves: [40, 1040], marquee: [-34, 946], edge: [20, 1060] },
    wide: { w: 1920, h: 1080, top: 70, title: 80, mid: 440, floor: 760, button: 740, cap: 930, split: 540, cover: [90, 400, 470, 760], land: [80, 230], waves: [40, 1040], marquee: [-34, 946], edge: [20, 1060] },
  };
  let shape = SHAPES[D.shape] ? D.shape : "vertical", Z = SHAPES[shape], W = Z.w, H = Z.h, CX = W / 2;
  const doc = G.document, root = doc.getElementById("root"), tl = G.gsap.timeline({ paused: true });
  const E = { drop: SC.ease("dropSettle", { amount: 0.4 }), grow: SC.ease("dropSettle", { amount: 0.25 }), pop: SC.ease("popRing", { amount: 0.8 }), hit: SC.ease("hitRecoil"), nod: SC.ease("turnNod") };
  const problems = [], warnings = [], cues = [], scenes = [], frames = [];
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
    book: '<path d="M50 28 C40 20 24 20 14 24 V80 C24 76 40 76 50 84 C60 76 76 76 86 80 V24 C76 20 60 20 50 28 Z"/><path d="M50 28 V84"/>',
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

  // ---------- piezas de la tienda (tarjetas de interfaz)
  const AREA = { vertical: { x: 60, y: 380, w: 860, h: 880 }, square: { x: 80, y: 180, w: 920, h: 730 }, wide: { x: 80, y: 180, w: 1760, h: 730 } };
  // con Ghosty en escena (s.host) las tarjetas usan menos espacio y él se para en HOST
  const AREA_HOST = { vertical: { x: 60, y: 380, w: 860, h: 470 }, square: { x: 100, y: 180, w: 690, h: 730 }, wide: { x: 100, y: 180, w: 1420, h: 730 } };
  const HOST = { vertical: { x: 490, y: 1160, s: 1.6 }, square: { x: 905, y: 790, s: 1.2 }, wide: { x: 1700, y: 790, s: 1.6 } };
  // sin tarjeta (la portada) Ghosty va grande y al centro del espacio libre
  const HOST_ALONE = { vertical: { x: 540, y: 1180, s: 2.6 }, square: { x: 540, y: 900, s: 1.7 }, wide: { x: 1400, y: 900, s: 2.2 } };
  const line = () => mix("paper", "ink", 0.1);
  const ico = (s, k, stroke) => icon(s, k, stroke).replace("<svg ", '<svg width="100%" height="100%" ');
  const txt = (str, x, y, size, weight = 600, color = "ink") => `<div style="position:absolute;left:${r2(x)}px;top:${r2(y)}px;font-size:${size}px;font-weight:${weight};line-height:1.2;letter-spacing:${weight === 800 ? "-0.02em" : 0};white-space:nowrap;color:${col(color)}">${esc(str ?? "")}</div>`;
  // logo real de WhatsApp (simple-icons, CC0), blanco sobre su verde
  const WA = '<svg viewBox="0 0 24 24" width="62%" height="62%" fill="#fff" style="position:absolute;left:19%;top:19%"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  const LOCK = (c, left = 26) => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;left:${left}px;top:${left ? 18 : 7}px"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
  const TICKS = '<svg viewBox="0 0 18 11" width="20" height="12" fill="none" stroke="#53bdeb" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px"><path d="M1 6l3 3 6-7M7 9l1 0 6-7"/></svg>';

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
    cover(str, o = {}) {
      str = String(str || " "); const CV = Z.cover, own = str.split("\n").map((l) => l.trim()).filter(Boolean); this.covered = true; const ws = str.split(/\s+/).filter(Boolean), acc = norm(o.accent || "").split(" ").filter(Boolean), all = ws.map(norm); let a0 = -1, best = null; for (let i = 0; i + acc.length <= all.length && acc.length; i++) if (acc.every((w, j) => all[i + j] === w)) a0 = i;
      // si la persona puso sus saltos (\n), mandan esos
      if (own.length > 1) best = { size: Math.min(168, (W - 168) * 100 / Math.max(...own.map((l) => widthOf(l, 100))), Z.cover[3] / (own.length * 1.08)), lines: own.map((l) => l.replace(/\s+/g, " ")) };
      // prueba todos los cortes: letra grande, renglones parejos, lo destacado en renglón propio y sin terminar en «de»
      if (!best) for (let m = 1; m < 1 << Math.min(13, ws.length - 1); m++) { const lines = [[]]; ws.forEach((w, i) => { lines[lines.length - 1].push(w); if (m >> i & 1) lines.push([]); }); if (lines.length < 2 || lines.length > 5 || !lines[lines.length - 1].length) continue; const L = lines.map((l) => l.join(" ")), W2 = L.map((l) => widthOf(l, 100)), size = Math.min(168, (W - 168) * 100 / Math.max(...W2), CV[3] / (L.length * 1.08));
        const score = size - lines.slice(0, -1).filter((l) => WEAK.has(norm(l[l.length - 1]))).length * 9 - (a0 > 0 && !(m >> (a0 - 1) & 1) ? 12 : 0) - W2.reduce((q, w) => q + (w < 0.45 * Math.max(...W2) ? 7 : 0), 0) - L.length; if (!best || score > best.score) best = { score, size, lines: L }; }
      best ||= { size: 168, lines: [str] };
      const size = Math.floor(best.size), n = best.lines.length, h = size * 1.08 * n, top = Math.max(Z.cover[0], Math.min(Z.cover[1], Z.cover[2] - h / 2)), [ly, lh] = Z.land; if (o.accent && a0 < 0) fail(this, `accent "${o.accent}" no está en la pregunta`); if (size < (own.length > 1 ? 64 : 96)) fail(this, "la pregunta es larga para la portada; déjala en 10 palabras o menos"); let k = 0;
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

    // ---------- tienda: tarjetas de interfaz que llegan inclinadas y se asientan con las curvas de la casa.
    // Cada conjunto se arma en su propio lienzo de diseño y el motor lo escala y lo centra en el área libre de la escena
    // (debajo de los títulos y arriba de los subtítulos). En horizontal las tarjetas se acomodan en columnas.
    _area(dw, dh, name) {
      const A = (this._g ? AREA_HOST : AREA)[shape]; let top = A.y;
      for (const b of this.boxes) if (b.kind === "text" && !b.over && b.t1 === Infinity && b.y < A.y + 260) top = Math.max(top, b.y + b.h + 34);
      const h = A.y + A.h - top, k = Math.min(1, A.w / dw, h / dh);
      if (k < 0.6) fail(this, `${name} no cabe debajo del título; acorta el título o quita renglones de ${name}`);
      const w = dw * k, hh = dh * k; return { x: A.x + (A.w - w) / 2, y: top + Math.max(0, (h - hh) / 2), w, h: hh, k };
    }
    _group(name, dw, dh, t) {
      const a = this._area(dw, dh, name), g = this._put("group", { x: a.x, y: a.y, w: a.w, h: a.h }, `width:${dw}px;height:${dh}px;transform:scale(${r2(a.k)});transform-origin:0 0`, "", { name });
      g.k = a.k; g.cards = []; g.t = t; g.armed = true; g.box.t0 = t; return g;
    }
    // tamaño de letra que cabe en `max`; si tiene que bajar de `min`, avisa qué campo acortar
    _fit(str, size, max, what, weight = 600, min = Math.round(size * 0.72)) {
      const w = widthOf(str, size, weight); if (w <= max) return size; const s = Math.floor((size * max) / w);
      if (s < min) { fail(this, `${what} «${cut(String(str))}» no cabe; acórtalo`); return min; } return s;
    }
    _card(g, x, y, w, h, html = "", css = "") {
      const c = make(g.inner, `left:${r2(x)}px;top:${r2(y)}px;width:${r2(w)}px;height:${r2(h)}px;background:#fff;border:2px solid ${line()};border-radius:28px;box-shadow:0 18px 40px rgba(25,26,32,.08);overflow:hidden;${css}`, html, "tc");
      g.cards.push(c); return c;
    }
    _tilt(el, t, o = {}) {
      from(el, { rotationX: o.rx ?? 34, y: o.dy ?? 90, scale: 0.88, opacity: 0, transformPerspective: 1600, transformOrigin: "50% 100%" }, { rotationX: 0, y: 0, scale: 1, opacity: 1, duration: DD.dropSettle, ease: E.drop }, t);
      this._arm(t, DD.dropSettle); if (o.sound !== false) cue(t, o.sound || "whoosh", o.pan ?? 0.5); return t + DD.dropSettle;
    }
    _bub(el, t, left = true, sound = "bloop") {
      from(el, { scale: 0.5, opacity: 0, y: 26 }, { scale: 1, opacity: 1, y: 0, duration: DD.popRing, ease: E.pop, transformOrigin: left ? "0% 100%" : "100% 100%" }, t);
      this._arm(t, DD.popRing); if (sound) cue(t, sound, left ? 0.3 : 0.7); return t;
    }
    _drop(el, t, sound = "thud") { from(el, { y: -60, opacity: 0 }, { y: 0, opacity: 1, duration: DD.dropSettle, ease: E.drop }, t); this._arm(t, DD.dropSettle); if (sound) cue(t, sound); return t; }
    // cifra que cuenta desde cero con su mismo formato («$38,700», «1,940», «4.8»)
    _count(el, str, t, d = 0.7) {
      const m = String(str).match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/); if (!m) return; const dec = (m[2].split(".")[1] || "").length, num = parseFloat(m[2].replace(/,/g, "")), st = { v: 0 };
      const fmt = (v) => m[1] + (m[2].includes(",") || num >= 10000 ? v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec)) + m[3];
      el.textContent = fmt(0); later(st, { v: 0 }, { v: num, duration: d, ease: "power2.out", onUpdate: () => { el.textContent = fmt(st.v); } }, t); this._arm(t, d);
    }
    // la dirección se escribe letra por letra; devuelve cuándo terminó
    _type(host, str, t, cps = 24) {
      host.innerHTML = [...String(str)].map((c) => `<span style="display:none">${esc(c)}</span>`).join("") + `<i style="display:inline-block;width:3px;height:0.9em;margin-left:3px;vertical-align:-0.12em;background:${col("main")}"></i>`;
      const sp = host.querySelectorAll("span"); for (let i = 0; i < sp.length; i++) { tl.set(sp[i], { display: "inline" }, t + i / cps); if (i % 3 === 0) cue(t + i / cps, "tick", 0.5); }
      this._arm(t, String(str).length / cps); return t + String(str).length / cps;
    }
    _when(v, fallback, what) { if (v == null) return fallback; if (typeof v === "number") return this._time(v, what); return this.word(String(v)); }
    _thumb(p, w, h, r = 16) { // foto del producto o, sin foto, su icono sobre color
      if (p.photo) { this._file(p.photo); return `<div style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;border-radius:${r}px;overflow:hidden;background:${col("mist")}"><img src="assets/${p.photo}" style="width:100%;height:100%;object-fit:cover;display:block"></div>`; }
      const bg = col(p.color || "soft"), s = Math.min(w, h) * 0.56; return `<div style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;border-radius:${r}px;background:${bg};display:flex;align-items:center;justify-content:center"><div style="width:${s}px;height:${s}px">${ico(this, p.icon || "bag", inkOn(bg))}</div></div>`;
    }

    // Problema: el reloj, cuántos chats esperan y los avisos que se apilan
    chats(o = {}) {
      const rows = o.rows || [], n = rows.length, wide = shape === "wide"; if (n < 2 || n > 5) fail(this, "chats() lleva de 2 a 5 rows");
      const dw = wide ? 1760 : 860, dh = wide ? Math.max(200, n * 112 - 12) : 200 + n * 112 - 12, g = this._group("chats()", dw, dh, this._when(o.at, this.beat(1), "chats")), t0 = g.t;
      const head = this._card(g, 0, 0, 860, 180), big = this._fit(o.time || "23:04", 96, 330, "time", 800);
      head.innerHTML = `<div style="position:absolute;left:30px;top:40px;width:100px;height:100px">${ico(this, "clock", "main")}</div>` + txt(o.label || "Hora", 150, 28, 24, 600, "grey") + `<div class="cl" style="position:absolute;left:146px;top:56px;font-size:${big}px;line-height:1;font-weight:800;letter-spacing:-0.02em">${esc(o.time || "23:04")}</div>`;
      const count = o.count != null ? String(o.count) : null;
      if (count) { const lb = o.countLabel || "Sin contestar", ls = this._fit(lb, 24, 300, "countLabel"); head.innerHTML += `<div style="position:absolute;right:30px;top:28px;font-size:${ls}px;font-weight:600;color:${col("grey")};white-space:nowrap">${esc(lb)}</div><div class="cn" style="position:absolute;right:30px;top:58px;font-size:96px;line-height:1;font-weight:800;color:#e0453a;text-align:right">${esc(count)}</div>`; }
      this._tilt(head, t0);
      let last = t0 + 0.6; rows.forEach((r, i) => {
        const x = wide ? 900 : 0, y = wide ? i * 112 : 200 + i * 112, row = this._card(g, x, y, 860, 100, "", "border-radius:24px");
        const nm = this._fit(r.name || "", 28, 520, `rows[${i}].name`, 800), tx = this._fit(r.text || "", 26, 600, `rows[${i}].text`);
        row.innerHTML = `<div style="position:absolute;left:20px;top:20px;width:60px;height:60px;border-radius:16px;background:#25D366">${WA}</div>` + txt(r.name, 100, 12, nm, 800) + txt(r.text, 100, 52, tx, 600, "grey") + (r.time ? `<div style="position:absolute;right:24px;top:16px;font-size:22px;font-weight:600;color:${col("grey")}">${esc(r.time)}</div>` : "");
        const t = this._when(r.on, t0 + 0.7 + i * 0.55, `rows[${i}]`); this._drop(row, t, i % 2 ? "bloop" : "pop"); last = Math.max(last, t);
      });
      if (count) this._count(head.querySelector(".cn"), count, t0 + 0.7, Math.max(0.6, last - t0 - 0.5));
      return g;
    }

    // La tienda en el navegador: la dirección se escribe y caen los productos
    store(o = {}) {
      const ps = o.products || [], n = ps.length, wide = shape === "wide"; if (n < 2 || n > 4) fail(this, "store() lleva de 2 a 4 products");
      const W0 = wide ? 1240 : 860, inner = W0 - 48, pw = (inner - (n - 1) * 16) / Math.max(1, n), ph = Math.min(pw - 24, 400), ch = ph + 128, dh = 226 + ch + 24, g = this._group("store()", W0, dh, this._when(o.at, this.beat(1), "store")), t0 = g.t;
      const win = this._card(g, 0, 0, W0, dh, "", `background:${mix("paper", "white", 0.4)}`);
      const us = this._fit(o.url || "", 32, W0 - 300, "url");
      win.innerHTML = `<div style="position:absolute;left:0;top:0;width:100%;height:110px;background:#fff;border-bottom:2px solid ${line()}">` + [30, 60, 90].map((x) => `<i style="position:absolute;left:${x - 9}px;top:46px;width:18px;height:18px;border-radius:50%;background:${line()}"></i>`).join("") +
        `<div style="position:absolute;left:124px;top:20px;width:${W0 - 154}px;height:70px;border-radius:35px;background:${col("paper")};border:2px solid ${line()}">${LOCK(col("done"))}<div class="u" style="position:absolute;left:66px;top:0;line-height:66px;font-size:${us}px;font-weight:600;white-space:nowrap"></div></div></div>` +
        `<div style="position:absolute;left:24px;top:130px;width:${inner}px;height:72px;background:#fff;border:2px solid ${line()};border-radius:20px">` + txt(o.name || "", 24, 14, this._fit(o.name || "", 32, inner - 260, "name", 800), 800) +
        `<div style="position:absolute;right:24px;top:20px;font-size:24px;font-weight:600;color:${col("grey")}"><span class="c0">${esc(o.cart || "Carrito")} (0)</span><span class="c1" style="display:none;color:${col("main")}">${esc(o.cart || "Carrito")} (1)</span></div></div>`;
      this._tilt(win, t0); const typed = this._type(win.querySelector(".u"), o.url || "", t0 + 0.5);
      const tiles = ps.map((p, i) => {
        const x = 24 + i * (pw + 16), c = make(win, `left:${r2(x)}px;top:226px;width:${r2(pw)}px;height:${r2(ch)}px;background:#fff;border:2px solid ${line()};border-radius:22px;overflow:hidden`, "", "tc");
        const ns = this._fit(p.name || "", 26, pw - 28, `products[${i}].name`, 600, 18), prs = this._fit(p.price || "", 30, pw - 28, `products[${i}].price`, 800, 20);
        c.innerHTML = `<div style="position:absolute;left:12px;top:12px;width:${r2(pw - 24)}px;height:${r2(ph)}px">${this._thumb(p, pw - 24, ph)}</div>` + txt(p.name, 14, ph + 30, ns, 600) + txt(p.price, 14, ph + 70, prs, 800, "main");
        this._drop(c, this._when(p.on, Math.min(typed, t0 + 1.2) + i * 0.2, `products[${i}]`), i ? false : "thud"); return c;
      });
      if (o.buyOn != null) { const t = this._when(o.buyOn, typed + 1, "buyOn"); this.kick(tiles[0], t, { y: -22 }); tl.set(win.querySelector(".c0"), { display: "none" }, t + 0.1); tl.set(win.querySelector(".c1"), { display: "inline" }, t + 0.1); cue(t + 0.1, "ding"); this._arm(t, 0.5); }
      g.tiles = tiles; return g;
    }

    // Conversación de WhatsApp con el negocio: el cliente pregunta y el negocio contesta, manda la foto y el precio
    whatsapp(o = {}) {
      const ms = o.messages || [], wide = shape === "wide", W0 = wide ? 1100 : 860, max = Math.round(W0 * 0.7), size = 30; if (ms.length < 2 || ms.length > 6) fail(this, "whatsapp() lleva de 2 a 6 messages");
      let y = 124; const lay = ms.map((m, i) => {
        if (String(m.text || "").length > 90) fail(this, `messages[${i}].text es muy largo (máx. 90 letras)`);
        const L = m.text ? (() => { let ls = [String(m.text)]; for (let k = 2; k <= 4 && Math.max(...ls.map((l) => widthOf(l, size, 600))) > max - 48; k++) ls = wrapInto(String(m.text), k, size, 600).lines; return ls; })() : [];
        const tw = L.length ? Math.max(...L.map((l) => widthOf(l, size, 600))) : 0, pic = m.photo ? 210 : 0, pr = m.price ? 44 : 0, w = Math.min(max, Math.max(m.photo ? 320 : 0, tw + 48, m.price ? widthOf(m.price, 32, 800) + 48 : 0, 150)), h = (pic ? pic + 12 : 0) + L.length * 38 + pr + 46;
        const r = { m, L, w, h, y }; y += h + 14; return r; });
      const dh = Math.min(y + 10, 900); if (y + 10 > 900) fail(this, "whatsapp(): los mensajes no caben; deja menos o acórtalos");
      const g = this._group("whatsapp()", W0, dh, this._when(o.at, this.beat(1), "whatsapp")), t0 = g.t, win = this._card(g, 0, 0, W0, dh, "", "background:#EFEAE2");
      const av = o.photo ? (this._file(o.photo), `<img src="assets/${o.photo}" style="width:100%;height:100%;object-fit:cover">`) : `<div style="width:100%;height:100%;background:${col("main")};color:#fff;font-size:30px;font-weight:800;line-height:64px;text-align:center">${esc(String(o.name || "?").slice(0, 1).toUpperCase())}</div>`;
      win.innerHTML = `<div style="position:absolute;left:0;top:0;width:100%;height:100px;background:#fff;border-bottom:2px solid ${line()}"><div style="position:absolute;left:24px;top:18px;width:64px;height:64px;border-radius:50%;overflow:hidden">${av}</div>` +
        txt(o.name || "", 106, 14, this._fit(o.name || "", 30, W0 - 240, "name", 800), 800) + txt(o.status || "en línea", 106, 54, 22, 600, "grey") + `<div style="position:absolute;right:24px;top:22px;width:56px;height:56px;border-radius:16px;background:#25D366">${WA}</div></div>`;
      this._tilt(win, t0);
      lay.forEach(({ m, L, w, h, y: by }, i) => {
        const me = !!m.me, b = make(win, `${me ? "right" : "left"}:24px;top:${by}px;width:${r2(w)}px;height:${h}px;background:${me ? "#D9FDD3" : "#fff"};border-radius:20px;border-top-${me ? "right" : "left"}-radius:6px;box-shadow:0 1px 1px rgba(11,20,26,.13)`, "", "tc");
        let html = "", yy = 10; if (m.photo) { html += `<div style="position:absolute;left:6px;top:6px;width:${r2(w - 12)}px;height:210px">${this._thumb(m, w - 12, 210, 14)}</div>`; yy = 228; }
        L.forEach((l, k) => { html += txt(l, 22, yy + k * 38, size, 600, "#111b21"); }); yy += L.length * 38;
        if (m.price) html += txt(m.price, 22, yy, this._fit(m.price, 32, w - 44, `messages[${i}].price`, 800), 800, "main");
        html += `<div style="position:absolute;right:14px;bottom:6px;font-size:18px;font-weight:600;color:#667781;white-space:nowrap">${esc(m.time || "")}${me ? ` ${TICKS}` : ""}</div>`; b.innerHTML = html;
        this._bub(b, this._when(m.on, t0 + 0.8 + i * 0.95, `messages[${i}]`), !me, me ? "pop" : "bloop");
      });
      return g;
    }

    // Cobro: se paga, el cliente avisa, el dinero llega a la cuenta y cae el aviso de la venta
    checkout(o = {}) {
      const items = o.items || [], wide = shape === "wide"; if (items.length < 1 || items.length > 3) fail(this, "checkout() lleva de 1 a 3 items");
      const PW = wide ? 700 : 860, ph = 358 + items.length * 56, dw = wide ? 1640 : 860, dh = wide ? Math.max(ph, (o.paid ? 124 : 0) + (o.account ? 224 : 0) + 200) : ph + 30 + (o.paid ? 124 : 0) + 200, g = this._group("checkout()", dw, dh, this._when(o.at, this.beat(1), "checkout")), t0 = g.t;
      const pay = this._card(g, 0, 0, PW, ph), head = mix("main", "white", 0.86), shop = o.shop || "", total = o.total || "";
      let h = `<div style="position:absolute;left:0;top:0;width:100%;height:90px;background:${head}">` + txt(o.method || "Pago con tarjeta", 30, 22, this._fit(o.method || "Pago con tarjeta", 34, PW - 300, "method", 800), 800, "main") + `<div style="position:absolute;right:30px;top:30px;font-size:22px;font-weight:600;color:${col("main")}">${esc(o.secure || "Pago seguro")}</div></div>` + txt(`${o.to || "Pagar a"} ${shop}`, 30, 108, 24, 600, "grey");
      items.forEach(([l, p], i) => { h += txt(l, 30, 150 + i * 56, this._fit(l, 28, PW - 260, `items[${i}]`), 600) + `<div style="position:absolute;right:30px;top:${150 + i * 56}px;font-size:28px;font-weight:600">${esc(p)}</div>`; });
      const ty = 150 + items.length * 56; h += `<i style="position:absolute;left:30px;top:${ty + 4}px;width:${PW - 60}px;height:2px;background:${line()}"></i>` + txt(o.totalLabel || "Total", 30, ty + 18, 32, 800) + `<div style="position:absolute;right:30px;top:${ty + 18}px;font-size:32px;font-weight:800">${esc(total)}</div>`;
      const bl = `${o.button || "Pagar"} ${total}`.trim(); h += `<div class="bt" style="position:absolute;left:30px;top:${ph - 116}px;width:${PW - 60}px;height:90px;border-radius:24px;background:${col("main")};color:${col(inkOn("main"))};text-align:center;line-height:90px;font-size:${this._fit(bl, 34, PW - 120, "button", 800)}px;font-weight:800">${esc(bl)}</div>` +
        `<div class="ok" style="position:absolute;left:30px;top:${ph - 116}px;width:${PW - 60}px;height:90px;border-radius:24px;background:${col("done")};color:#fff;text-align:center;line-height:90px;font-size:34px;font-weight:800;opacity:0"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px;margin-right:12px"><path d="M5 12.5L10 17.5L19 7.5"/></svg>${esc(o.approved || "Pago aprobado")}</div>`;
      pay.innerHTML = h; this._tilt(pay, t0);
      const tp = this._when(o.payOn, t0 + 1.4, "payOn"), btn = pay.querySelector(".bt"), ok = pay.querySelector(".ok");
      later(btn, { scale: 1 }, { scale: 0.94, duration: 0.12, ease: "power2.out" }, tp); later(btn, { scale: 0.94 }, { scale: 1, duration: DD.hitRecoil, ease: E.hit }, tp + 0.12); cue(tp, "tick");
      later(ok, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: DD.popRing, ease: E.pop }, tp + 0.35); cue(tp + 0.35, "ding"); this._arm(tp, 0.9);
      // a la derecha (horizontal) o abajo: el aviso del cliente, la cuenta del negocio (si se pide) y el aviso final
      const RX = wide ? 760 : 0, RW = wide ? 880 : 860, both = !!o.account; let ry = wide ? 0 : ph + 30, tb = tp + 0.9;
      if (o.paid) { const bw = Math.min(RW - 40, widthOf(o.paid, 30, 600) + 60), b = this._card(g, RX, ry, bw, 100, txt(o.paid, 28, 28, this._fit(o.paid, 30, RW - 100, "paid"), 600, "#111b21"), "border-radius:22px;border-top-left-radius:6px"); this._bub(b, tb, true); ry += 124; tb += 0.6; }
      const half = both && !wide, AW = half ? 418 : RW, tw = half ? 418 : RW, toast = this._card(g, half ? 442 : RX, both && wide ? ry + 224 : ry, tw, 200);
      if (both) { const acc = this._card(g, RX, ry, AW, 200), al = `${o.account} · ${shop}`; acc.innerHTML = txt(al, 30, 30, this._fit(al, 24, AW - 60, "account"), 600, "grey") + `<div class="am" style="position:absolute;left:28px;top:76px;font-size:${this._fit(total, 80, AW - 60, "total", 800)}px;line-height:1;font-weight:800">${esc(total)}</div>`;
        this._tilt(acc, tb, { sound: false }); this._count(acc.querySelector(".am"), total, tb + 0.3, 0.6); cue(tb + 0.3, "coin"); tb += 0.9; }
      const sale = o.done || "Pedido confirmado", sl = widthOf(sale, 30, 800) > tw - 170 ? wrapInto(sale, 2, 30, 800).lines : [sale], ss = this._fit(sl.reduce((a, b) => (widthOf(a, 30, 800) > widthOf(b, 30, 800) ? a : b)), 30, tw - 170, "done", 800);
      toast.innerHTML = `<div style="position:absolute;left:26px;top:44px;width:110px;height:110px;border-radius:50%;background:${col("coin")};border:16px solid ${col("coinEdge")};color:${col("coinInk")};font-size:56px;line-height:78px;text-align:center;font-weight:800">$</div>` + txt(o.when || "Ahora", 156, 40, 22, 600, "grey") + sl.map((l, k) => txt(l, 156, 72 + k * 40, ss, 800)).join("");
      this._drop(toast, tb, "ding");
      this.kick(toast, tb + 0.7, { y: -12 }); return g;
    }

    // Envío: la guía lista y el camión avanza por los pasos del pedido
    shipping(o = {}) {
      const st = o.steps || ["Pagado", "Empacado", "En camino", "Entregado"], n = st.length, reach = Math.max(1, Math.min(n, o.reach ?? n - 1)), wide = shape === "wide", W0 = wide ? 1240 : 860;
      if (n < 3 || n > 5) fail(this, "shipping() lleva de 3 a 5 steps");
      const g = this._group("shipping()", W0, 540, this._when(o.at, this.beat(1), "shipping")), t0 = g.t;
      const gd = this._card(g, 0, 0, W0, 180, `<div style="position:absolute;left:30px;top:30px;width:120px;height:120px;border-radius:30px;background:${mix("main", "white", 0.84)};display:flex;align-items:center;justify-content:center"><div style="width:76px;height:76px">${ico(this, "truck", "main")}</div></div>` +
        txt(o.title || "", 180, 40, this._fit(o.title || "", 40, W0 - 220, "title", 800), 800) + txt(o.code || "", 180, 100, this._fit(o.code || "", 26, W0 - 220, "code"), 600, "grey"));
      const tr = this._card(g, 0, 210, W0, 330), x0 = 90, x1 = W0 - 90, sx = (i) => x0 + ((x1 - x0) * i) / (n - 1), lw = Math.min(220, (x1 - x0) / (n - 1) + 10);
      let h = `<i style="position:absolute;left:${x0}px;top:166px;width:${x1 - x0}px;height:12px;border-radius:6px;background:${line()}"></i><i class="fl" style="position:absolute;left:${x0}px;top:166px;width:${x1 - x0}px;height:12px;border-radius:6px;background:${col("main")};transform-origin:0% 50%;transform:scaleX(0)"></i>`;
      st.forEach((s, i) => { h += `<i class="d${i}" style="position:absolute;left:${sx(i) - 22}px;top:150px;width:44px;height:44px;border-radius:50%;background:#fff;border:6px solid ${line()}"></i><i class="e${i}" style="position:absolute;left:${sx(i) - 22}px;top:150px;width:44px;height:44px;border-radius:50%;background:${col("main")};opacity:0"></i>` + `<div style="position:absolute;left:${sx(i) - lw / 2}px;top:210px;width:${lw}px;text-align:center;font-size:${this._fit(s, 24, lw - 8, `steps[${i}]`, 600, 16)}px;font-weight:600;color:${col("grey")};white-space:nowrap">${esc(s)}</div>`; });
      h += `<div class="tk" style="position:absolute;left:${x0 - 40}px;top:66px;width:80px;height:80px">${ico(this, "truck", "ink")}</div>` + (o.eta ? `<div class="eta" style="position:absolute;left:34px;top:264px;font-size:${this._fit(o.eta, 28, W0 - 80, "eta", 800)}px;font-weight:800;color:${col("main")};opacity:0">${esc(o.eta)}</div>` : "") + txt(o.label || "Tu pedido", 34, 28, 26, 800);
      tr.innerHTML = h; this._tilt(gd, t0); this._tilt(tr, t0 + 0.3, { sound: false });
      const fill = tr.querySelector(".fl"), truck = tr.querySelector(".tk"); let t = this._when(o.on, t0 + 1, "on");
      later(tr.querySelector(".e0"), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: DD.popRing, ease: E.pop }, t); cue(t, "pop");
      for (let i = 1; i < reach; i++) { const a = t + (i - 1) * 0.7; later(fill, { scaleX: (i - 1) / (n - 1) }, { scaleX: i / (n - 1), duration: 0.6, ease: "power2.inOut" }, a); later(truck, { x: sx(i - 1) - x0 }, { x: sx(i) - x0, duration: 0.6, ease: "power2.inOut" }, a); cue(a, "zip", 0.3 + 0.4 * i / n); later(tr.querySelector(`.e${i}`), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: DD.popRing, ease: E.pop }, a + 0.55); cue(a + 0.55, "pop"); }
      const end = t + (reach - 1) * 0.7; this._arm(end, 0.4); if (o.eta) { later(tr.querySelector(".eta"), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: E.drop }, end + 0.2); cue(end + 0.2, "ding"); this._arm(end + 0.2, 0.5); }
      return g;
    }

    // Panel: cifras que cuentan, barras que crecen y los últimos pedidos. Sólo cifras reales
    dashboard(o = {}) {
      const ks = o.kpis || [], bars = o.bars || [], ords = o.orders || [], wide = shape === "wide", W0 = wide ? 1600 : 860, inner = W0 - 48;
      if (ks.length < 1 || ks.length > 3) fail(this, "dashboard() lleva de 1 a 3 kpis"); if (bars.length && (bars.length < 3 || bars.length > 14)) fail(this, "dashboard(): bars lleva de 3 a 14 números"); if (ords.length > 3) fail(this, "dashboard() lleva hasta 3 orders");
      const below = wide ? Math.max(bars.length ? 360 : 0, ords.length ? 60 + ords.length * 96 : 0) : (bars.length ? 320 : 0) + (ords.length ? (bars.length ? 20 : 0) + 60 + ords.length * 96 : 0), dh = 250 + below + 24;
      const g = this._group("dashboard()", W0, dh, this._when(o.at, this.beat(1), "dashboard")), t0 = g.t, win = this._card(g, 0, 0, W0, dh, txt(o.title || "", 26, 22, this._fit(o.title || "", 36, inner, "title", 800), 800), `background:${mix("paper", "white", 0.4)}`);
      this._tilt(win, t0); const kw = (inner - (ks.length - 1) * 18) / Math.max(1, ks.length);
      ks.forEach((k, i) => { const c = make(win, `left:${r2(24 + i * (kw + 18))}px;top:90px;width:${r2(kw)}px;height:140px;background:#fff;border:2px solid ${line()};border-radius:22px`, txt(k.label || "", 24, 18, this._fit(k.label || "", 24, kw - 48, `kpis[${i}].label`, 600, 17), 600, "grey") + `<div class="v" style="position:absolute;left:22px;top:56px;font-size:${this._fit(String(k.value), 56, kw - 44, `kpis[${i}].value`, 800, 30)}px;line-height:1;font-weight:800">${esc(k.value)}</div>`, "tc");
        const t = this._when(k.on, t0 + 0.6 + i * 0.25, `kpis[${i}]`); this._bub(c, t, true, i ? false : "pop"); this._count(c.querySelector(".v"), k.value, t + 0.15); });
      const by = 250, cw = wide ? Math.round(inner * 0.58) : inner;
      if (bars.length) { const c = make(win, `left:24px;top:${by}px;width:${cw}px;height:${wide ? 360 : 300}px;background:#fff;border:2px solid ${line()};border-radius:22px`, txt(o.barsLabel || "", 24, 18, 24, 600, "grey"), "tc"), top = Math.max(...bars), bw = Math.min(48, (cw - 60) / bars.length - 10), hh = (wide ? 360 : 300) - 110;
        bars.forEach((v, i) => { const b = make(c, `left:${r2(30 + i * ((cw - 60) / bars.length) + ((cw - 60) / bars.length - bw) / 2)}px;bottom:30px;width:${r2(bw)}px;height:${r2(Math.max(8, (v / top) * hh))}px;border-radius:10px 10px 4px 4px;background:${col(i === bars.length - 1 ? "main" : mix("main", "white", 0.45))};transform-origin:50% 100%`); from(b, { scaleY: 0 }, { scaleY: 1, duration: DD.dropSettle, ease: E.grow }, t0 + 1.2 + i * 0.07); });
        cue(t0 + 1.2, "rise"); this._arm(t0 + 1.2 + bars.length * 0.07, DD.dropSettle); }
      if (ords.length) { const ox = wide && bars.length ? 24 + cw + 18 : 24, ow = wide && bars.length ? inner - cw - 18 : inner, oy = wide || !bars.length ? by : by + 320, c = make(win, `left:${ox}px;top:${oy}px;width:${ow}px;height:${60 + ords.length * 96}px;background:#fff;border:2px solid ${line()};border-radius:22px`, txt(o.ordersLabel || "Pedidos recientes", 24, 18, 24, 600, "grey"), "tc");
        ords.forEach((r, i) => { const tg = r.tag ? `<div style="position:absolute;right:20px;top:26px;padding:6px 14px;border-radius:14px;background:${mix("done", "white", 0.82)};color:${col("done")};font-size:20px;font-weight:800">${esc(r.tag)}</div>` : "", tw = r.tag ? widthOf(r.tag, 20, 800) + 50 : 0, e = make(c, `left:16px;top:${60 + i * 96}px;width:${ow - 32}px;height:86px;border-top:2px solid ${line()}`, txt(r.name || "", 8, 12, this._fit(r.name || "", 26, ow - 70 - tw, `orders[${i}].name`, 800, 18), 800) + txt(r.note || "", 8, 48, this._fit(r.note || "", 22, ow - 70 - tw, `orders[${i}].note`, 600, 16), 600, "grey") + tg);
          from(e, { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: DD.dropSettle, ease: E.drop }, t0 + 1.6 + i * 0.3); cue(t0 + 1.6 + i * 0.3, "swish"); this._arm(t0 + 1.6 + i * 0.3, DD.dropSettle); }); }
      return g;
    }

    // Un aviso que cae en el teléfono
    notice(o = {}) {
      const W0 = 860, g = this._group("notice()", W0, 180, this._when(o.at, this.beat(1), "notice")), t = g.t, bg = col(o.color || "main");
      this._card(g, 0, 0, W0, 180, `<div style="position:absolute;left:28px;top:34px;width:112px;height:112px;border-radius:30px;background:${bg};display:flex;align-items:center;justify-content:center"><div style="width:70px;height:70px">${ico(this, o.icon || "bag", inkOn(bg))}</div></div>` +
        txt(`${o.app || ""} · ${o.when || "ahora"}`, 166, 30, this._fit(`${o.app || ""} · ${o.when || "ahora"}`, 22, W0 - 200, "app"), 600, "grey") + txt(o.title || "", 166, 62, this._fit(o.title || "", 34, W0 - 200, "title", 800), 800) + (o.note ? txt(o.note, 166, 112, this._fit(o.note, 26, W0 - 200, "note"), 600, "grey") : ""));
      from(g.cards[0], { y: -260, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: DD.dropSettle, ease: E.drop }, t); cue(t, "ding"); this._arm(t, DD.dropSettle); return g;
    }

    // Un producto grande: foto (o su icono), nombre, precio y una etiqueta
    product(o = {}) {
      const wide = shape === "wide", W0 = wide ? 1240 : 760, H0 = wide ? 600 : 820, g = this._group("product()", W0, H0, this._when(o.at, this.beat(1), "product")), t = g.t, iw = wide ? 552 : W0 - 48, ih = wide ? 552 : 520, tx = wide ? 612 : 30, ty = wide ? 150 : 570, tw = wide ? W0 - 650 : W0 - 60;
      const c = this._card(g, 0, 0, W0, H0, `<div style="position:absolute;left:24px;top:24px;width:${iw}px;height:${ih}px">${this._thumb(o, iw, ih, 22)}</div>` + (o.tag ? `<div class="tg" style="position:absolute;left:44px;top:44px;padding:10px 22px;border-radius:22px;background:${col("main")};color:${col(inkOn("main"))};font-size:28px;font-weight:800">${esc(o.tag)}</div>` : "") +
        txt(o.name || "", tx, ty, this._fit(o.name || "", 52, tw, "name", 800), 800) + `<div class="pr" style="position:absolute;left:${tx}px;top:${ty + 74}px;font-size:${this._fit(o.price || "", 72, tw, "price", 800)}px;line-height:1.1;font-weight:800;color:${col("main")}">${esc(o.price || "")}</div>` + (o.note ? txt(o.note, tx, ty + 170, this._fit(o.note, 30, tw, "note"), 600, "grey") : ""));
      this._tilt(c, t); if (o.tag) { later(c.querySelector(".tg"), { scale: 0, rotation: -12 }, { scale: 1, rotation: 0, duration: DD.popRing, ease: E.pop }, t + 0.6); cue(t + 0.6, "pop"); }
      if (o.price) this._count(c.querySelector(".pr"), o.price, t + 0.4); return g;
    }

    // Cierre: la foto (o el icono) del producto, la acción en grande y la dirección que se escribe sola
    ending(o = {}) {
      const wide = shape === "wide", W0 = wide ? 1600 : 860, H0 = wide ? 560 : 880, g = this._group("ending()", W0, H0, this._when(o.at, this.beat(0.2), "ending")), t = g.t, bg = this.bg[0], ink = inkOn(bg);
      const P = wide ? { x: 0, y: 20, s: 520 } : { x: 190, y: 0, s: 480 }, tx = wide ? 590 : 0, tw = wide ? W0 - 590 : W0, ty = wide ? 120 : 530;
      const pic = this._card(g, P.x, P.y, P.s, P.s, `<div style="position:absolute;left:14px;top:14px;width:${P.s - 28}px;height:${P.s - 28}px">${this._thumb(o, P.s - 28, P.s - 28, 20)}</div>`, "border:none;border-radius:34px");
      const tl0 = String(o.title || ""), L = widthOf(tl0, 84, 800) > tw ? wrapInto(tl0, 2, 84, 800).lines : [tl0], ts = this._fit(L.reduce((a, b) => (widthOf(a, 84, 800) > widthOf(b, 84, 800) ? a : b)), 84, tw, "title", 800, 52);
      const tt = make(g.inner, `left:${tx}px;top:${ty}px;width:${tw}px;height:${L.length * ts * 1.1}px;text-align:${wide ? "left" : "center"};font-size:${ts}px;line-height:1.1;font-weight:800;letter-spacing:-0.02em;color:${col(ink)};white-space:nowrap`, L.map(esc).join("<br>"));
      const us = this._fit(o.url || "", 50, tw - 170, "url", 800, 30), uw = Math.min(tw, widthOf(o.url || "", us, 800) + 150), uy = ty + L.length * ts * 1.1 + 40, uh = us + 60;
      const pill = make(g.inner, `left:${wide ? tx : (W0 - uw) / 2}px;top:${uy}px;width:${uw}px;height:${uh}px;background:#fff;border-radius:${uh / 2}px;box-shadow:0 18px 40px rgba(25,26,32,.14)`, `<div style="position:absolute;left:30px;top:${(uh - 30) / 2 - 7}px;width:44px;height:44px">${LOCK(col("done"), 0)}</div><div class="u" style="position:absolute;left:90px;top:0;line-height:${uh}px;font-size:${us}px;font-weight:800;white-space:nowrap;color:${col("ink")}"></div>`);
      if (uy + uh > H0) fail(this, "ending(): el título es muy largo; déjalo en 2 a 5 palabras");
      from(pic, { y: -(P.y + P.s + 600), rotation: -10 }, { y: 0, rotation: 0, duration: DD.dropSettle, ease: E.drop }, t); cue(t + 0.2, "slam"); this._arm(t, DD.dropSettle);
      from(tt, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: E.drop }, t + 0.6); cue(t + 0.6, "swish"); this._arm(t + 0.6, 0.75);
      const tu = this._when(o.urlOn, t + 1.2, "urlOn"); from(pill, { scale: 0 }, { scale: 1, duration: DD.popRing, ease: E.pop }, tu); cue(tu, "pop"); this._type(pill.querySelector(".u"), o.url || "", tu + 0.35, 20);
      this.kick(pic, tu + 1.4, { rotation: 4 }); g.photo = pic; return g;
    }

    // La dirección del negocio en una barra de navegador que se escribe sola (para el cierre)
    url(str, o = {}) {
      const size = this._fit(str, 54, Math.min(W - 280, 1100), "url", 800, 34), w = widthOf(str, size, 800) + 150, h = size + 64, x = (o.x ?? CX) - w / 2, y = o.y ?? Z.mid;
      const e = this._put("text", { x, y, w, h }, `background:#fff;border:2px solid ${line()};border-radius:${h / 2}px;box-shadow:0 18px 40px rgba(25,26,32,.1)`, `<div style="position:absolute;left:30px;top:${(h - 44) / 2}px;width:44px;height:44px">${LOCK(col("done"), 0)}</div><div class="u" style="position:absolute;left:94px;top:0;line-height:${h - 4}px;font-size:${size}px;font-weight:800;white-space:nowrap"></div>`, { name: `dirección «${cut(str)}»` });
      const t = this._when(o.at, this.beat(1), "url"); this.pop(e, t, { sound: "pop" }); this._type(e.q(".u"), str, t + 0.35, 20); return e;
    }

    // ---------- servicio: Ghosty presenta y las tarjetas cuentan el servicio
    // Ghosty entra, mira la tarjeta, asiente cuando la voz dice `on` y celebra al final. Llámalo ANTES de la tarjeta.
    host(o = {}) {
      if (this.index === 0 && (o.at == null || o.at < this.start + 1.3)) o = { ...o, at: Math.max(o.at ?? 0, this.beat(3)) };
      const h = { ...(o.alone ? HOST_ALONE : HOST)[shape] }; if (o.size) h.s = o.size; const g = this.ghosty({ x: o.x ?? h.x, y: o.y ?? h.y, size: h.s, at: o.at ?? this.beat(0.6) }), t = this._g ? (o.at ?? this.beat(0.6)) : this.start;
      const ends = this.end ?? this.start + 6, side = shape === "vertical" ? "up" : "left", acts = [].concat(o.does || ["look", "nod", "happy"]);
      // de 2 a 3 gestos repartidos para que nunca se quede quieto más de 1.2 s (el idle respira entre gestos)
      let at = t + 0.9; const step = Math.max(1, (ends - 0.6 - at) / Math.max(1, acts.length));
      for (const k of acts) { if (at > ends - 0.7) break; if (k === "look") g.look(at, side === "up" ? "up" : "left"); else if (g[k]) g[k](at); at += step; }
      if (o.on) { const w = this._when(o.on, null, "host on"); if (w && w < ends - 0.6) g.nod(w); }
      return g;
    }
    // Menú de servicios: nombre, duración o nota y precio, uno debajo del otro
    menu(o = {}) {
      const it = o.items || [], n = it.length, wide = shape === "wide"; if (n < 2 || n > 4) fail(this, "menu() lleva de 2 a 4 items");
      const W0 = wide ? 1100 : 860, rh = 136, H0 = 96 + n * (rh + 16);
      const g = this._group("menu()", W0, H0, this._when(o.at, this.beat(1), "menu")), t0 = g.t;
      const head = this._card(g, 0, 0, W0, 80, txt(o.title || "Servicios", 30, 20, this._fit(o.title || "Servicios", 34, W0 - 60, "title", 800), 800));
      this._tilt(head, t0);
      it.forEach((m, i) => {
        const y = 96 + i * (rh + 16), pw = Math.max(widthOf(m.price || "", 44, 800) + 10, 90), nw = W0 - 160 - pw - 40;
        const c = this._card(g, 0, y, W0, rh, `<div style="position:absolute;left:18px;top:18px;width:92px;height:92px">${this._thumb({ icon: m.icon || "star", color: m.color || ["soft", "warm", "peach", "mist"][i % 4], photo: m.photo }, 92, 92, 22)}</div>` +
          txt(m.name || "", 132, 22, this._fit(m.name || "", 40, nw, `items[${i}].name`, 800), 800) + txt(m.note || "", 132, 78, this._fit(m.note || "", 29, nw, `items[${i}].note`), 600, "grey") +
          `<div class="pr" style="position:absolute;right:28px;top:40px;font-size:44px;font-weight:800;color:${col("main")};white-space:nowrap">${esc(m.price || "")}</div>`);
        const ti = this._when(m.on, t0 + 0.35 + i * 0.22, `items[${i}].on`); this._tilt(c, ti, { sound: i ? false : undefined }); cue(ti, i % 2 ? "tick" : "pop");
        if (m.price && /\d/.test(m.price)) this._count(c.querySelector(".pr"), m.price, ti + 0.3);
      });
      return g;
    }
    // Cómo funciona: 3 pasos numerados que se encienden cuando la voz los nombra
    steps(o = {}) {
      const it = o.items || [], n = it.length; if (n < 2 || n > 4) fail(this, "steps() lleva de 2 a 4 items");
      const wide = shape === "wide", cols = wide ? n : 1, W0 = wide ? 1400 : 860, cw = wide ? (W0 - (n - 1) * 24) / n : W0, ch = wide ? 330 : 150, H0 = wide ? ch : n * ch + (n - 1) * 18;
      const g = this._group("steps()", W0, H0, this._when(o.at, this.beat(1), "steps")), t0 = g.t;
      it.forEach((m, i) => {
        const x = wide ? i * (cw + 24) : 0, y = wide ? 0 : i * (ch + 18), tw = wide ? cw - 60 : cw - 260;
        const num = `<div class="nm" style="position:absolute;left:${wide ? 30 : 28}px;top:${wide ? 30 : 31}px;width:88px;height:88px;border-radius:50%;background:${mix("main", "white", 0.84)};color:${col("main")};font-size:46px;font-weight:800;display:flex;align-items:center;justify-content:center">${i + 1}</div>`;
        const ic = `<div style="position:absolute;${wide ? `right:30px;top:30px` : `right:30px;top:30px`};width:88px;height:88px">${ico(this, m.icon || "star", "main")}</div>`;
        const body = wide ? txt(m.title || "", 30, 150, this._fit(m.title || "", 38, tw, `items[${i}].title`, 800), 800) + `<div style="position:absolute;left:30px;top:206px;width:${r2(tw)}px;font-size:${this._fit(m.note || "", 26, tw * 2.1, `items[${i}].note`)}px;font-weight:600;line-height:1.25;color:${col("grey")}">${esc(m.note || "")}</div>`
          : txt(m.title || "", 140, 30, this._fit(m.title || "", 38, tw, `items[${i}].title`, 800), 800) + txt(m.note || "", 140, 84, this._fit(m.note || "", 26, tw, `items[${i}].note`), 600, "grey");
        const c = this._card(g, x, y, cw, ch, num + ic + body);
        const ti = this._when(m.on, t0 + i * 0.55, `items[${i}].on`); this._tilt(c, ti, { sound: false }); cue(ti, ["pop", "tick", "bloop", "pop"][i]);
        later(c.querySelector(".nm"), { scale: 0.4 }, { scale: 1, duration: DD.popRing, ease: E.pop }, ti + 0.2);
      });
      return g;
    }
    // La cita: la semana, el día que se elige, la hora y el aviso de confirmado
    booking(o = {}) {
      const days = o.days || ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], times = o.times || ["10:00", "12:00", "17:00"], noTime = !times.length, pick = Math.min(days.length - 1, o.pick ?? days.length - 1), tp = Math.min(times.length - 1, o.time ?? 0);
      if (days.length < 3 || days.length > 7) fail(this, "booking() lleva de 3 a 7 days"); if (times.length === 1 || times.length > 4) fail(this, "booking() lleva de 2 a 4 times, o times: [] si no hay horario que mostrar");
      const wide = shape === "wide", W0 = wide ? 1100 : 860, CH = noTime ? 260 : 350, H0 = CH + 210;
      const g = this._group("booking()", W0, H0, this._when(o.at, this.beat(1), "booking")), t0 = g.t;
      const dw = (W0 - 60 - (days.length - 1) * 12) / days.length, tw = (W0 - 60 - (times.length - 1) * 16) / times.length;
      let h = txt(o.title || "Agenda tu cita", 30, 26, this._fit(o.title || "Agenda tu cita", 34, W0 - 60, "title", 800), 800) + txt(o.month || "", 30, 76, this._fit(o.month || "", 24, W0 - 60, "month"), 600, "grey");
      days.forEach((d, i) => { h += `<div class="dy${i}" style="position:absolute;left:${r2(30 + i * (dw + 12))}px;top:124px;width:${r2(dw)}px;height:92px;border-radius:18px;background:${mix("paper", "white", 0.5)};border:3px solid ${line()};display:flex;align-items:center;justify-content:center;font-size:${this._fit(d, 28, dw - 12, `days[${i}]`, 800, 16)}px;font-weight:800;color:${col("ink")}">${esc(d)}</div>`; });
      h += `<div class="pk" style="position:absolute;left:${r2(30 + pick * (dw + 12))}px;top:124px;width:${r2(dw)}px;height:92px;border-radius:18px;background:${col("main")};display:flex;align-items:center;justify-content:center;font-size:${this._fit(days[pick], 28, dw - 12, "days", 800, 16)}px;font-weight:800;color:${col(inkOn(col("main")))};opacity:0">${esc(days[pick])}</div>`;
      times.forEach((x, i) => { h += `<div class="tm${i}" style="position:absolute;left:${r2(30 + i * (tw + 16))}px;top:246px;width:${r2(tw)}px;height:76px;border-radius:38px;border:3px solid ${line()};background:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800;color:${col("ink")};opacity:0">${esc(x)}</div>`; });
      if (!noTime) h += `<div class="tq" style="position:absolute;left:${r2(30 + tp * (tw + 16))}px;top:246px;width:${r2(tw)}px;height:76px;border-radius:38px;background:${col("main")};display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800;color:${col(inkOn(col("main")))};opacity:0">${esc(times[tp])}</div>`;
      const cal = this._card(g, 0, 0, W0, CH, h); this._tilt(cal, t0);
      days.forEach((d, i) => from(cal.querySelector(`.dy${i}`), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.35, ease: E.drop }, t0 + 0.3 + i * 0.06));
      const tPick = this._when(o.pickOn, t0 + 1.1, "pickOn"); later(cal.querySelector(".pk"), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: DD.popRing, ease: E.pop }, tPick); cue(tPick, "pop");
      times.forEach((x, i) => later(cal.querySelector(`.tm${i}`), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35, ease: E.drop }, tPick + 0.25 + i * 0.08)); if (!noTime) cue(tPick + 0.25, "tick");
      const tTime = noTime ? tPick : this._when(o.timeOn, tPick + 0.9, "timeOn"); if (!noTime) later(cal.querySelector(".tq"), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: DD.popRing, ease: E.pop }, tTime); if (!noTime) cue(tTime, "pop");
      const ok = this._card(g, 0, CH + 30, W0, 180, `<div style="position:absolute;left:30px;top:36px;width:108px;height:108px;border-radius:50%;background:${col("main")}"><svg viewBox="0 0 100 100" width="108" height="108"><path d="M30 52 L45 66 L72 38" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg></div>` +
        txt(o.done || "Cita confirmada", 166, 40, this._fit(o.done || "Cita confirmada", 40, W0 - 200, "done", 800), 800) + txt(o.note || (noTime ? days[pick] : `${days[pick]} · ${times[tp]}`), 166, 100, this._fit(o.note || (noTime ? days[pick] : `${days[pick]} · ${times[tp]}`), 28, W0 - 200, "note"), 600, "grey"));
      const tOk = this._when(o.doneOn, tTime + 0.7, "doneOn"); this._drop(ok, tOk, "ding"); this.kick(ok, tOk + 0.6, { y: -10 });
      return g;
    }
    // Opiniones: la calificación cuenta, las estrellas se llenan y caen dos reseñas
    reviews(o = {}) {
      const it = (o.items || []).slice(0, 2), wide = shape === "wide", W0 = wide ? (it.length ? 1300 : 560) : 860, H0 = wide ? 380 : 220 + it.length * 196;
      if (!o.score) fail(this, "reviews() necesita score («4.9»): sólo calificaciones reales");
      const g = this._group("reviews()", W0, H0, this._when(o.at, this.beat(1), "reviews")), t0 = g.t, sw = wide ? (it.length ? 480 : W0) : W0;
      const sx = wide ? 30 : 30 + widthOf(String(o.score), 110, 800) + 34; let stars = ""; for (let i = 0; i < 5; i++) stars += `<svg class="st${i}" viewBox="0 0 100 100" width="58" height="58" style="position:absolute;left:${sx + i * 64}px;top:${wide ? 260 : 110}px;opacity:.18"><path d="M50 8 L62 38 L94 40 L69 60 L78 92 L50 74 L22 92 L31 60 L6 40 L38 38 Z" fill="${col("warm")}" stroke="${mix("warm", "ink", 0.25)}" stroke-width="4" stroke-linejoin="round"/></svg>`;
      const sc = this._card(g, 0, 0, sw, wide ? 380 : 200, `<div class="sv" style="position:absolute;left:30px;top:${wide ? 60 : 36}px;font-size:${wide ? 120 : 110}px;font-weight:800;line-height:1;color:${col("ink")}">${esc(o.score)}</div>` +
        `<div style="position:absolute;left:${sx}px;top:${wide ? 196 : 44}px;font-size:${this._fit(o.count || "", 28, sw - sx - 30, "count")}px;font-weight:600;color:${col("grey")};white-space:nowrap">${esc(o.count || "")}</div>` + stars);
      this._tilt(sc, t0); this._count(sc.querySelector(".sv"), o.score, t0 + 0.3, 0.8);
      const full = Math.round(Number(String(o.score).replace(",", ".")) || 5); for (let i = 0; i < Math.min(5, full); i++) { later(sc.querySelector(`.st${i}`), { opacity: 0.18, scale: 0.6 }, { opacity: 1, scale: 1, duration: DD.popRing, ease: E.pop }, t0 + 0.5 + i * 0.12); cue(t0 + 0.5 + i * 0.12, "tick", 0.3 + i * 0.1); }
      it.forEach((r, i) => {
        const x = wide ? sw + 24 : 0, y = wide ? i * 196 : 220 + i * 196, w = wide ? W0 - sw - 24 : W0, ini = (r.name || "?").trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
        const c = this._card(g, x, y, w, 176, `<div style="position:absolute;left:26px;top:26px;width:72px;height:72px;border-radius:50%;background:${col(["soft", "peach"][i])};display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800;color:${col("ink")}">${esc(ini)}</div>` +
          txt(r.name || "", 118, 30, this._fit(r.name || "", 30, w - 150, `items[${i}].name`, 800), 800) + `<div style="position:absolute;left:118px;top:78px;width:${w - 150}px;font-size:26px;font-weight:600;line-height:1.3;color:${col("grey")}">${esc(cut(r.text || "", 90))}</div>`);
        if ((r.text || "").length > 90) fail(this, `items[${i}].text: máximo 90 letras`);
        const ti = this._when(r.on, t0 + 1.3 + i * 0.5, `items[${i}].on`); this._bub(c, ti, true, i ? "tick" : "bloop");
      });
      return g;
    }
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
    L.forEach((ws, i) => { const wide = widthOf(ws.map((w) => w[0]).join(" "), 64), size = Math.min(64, Math.floor((64 * Math.min(W - 220, 1200)) / wide)), a = Math.max(s.start + 0.02, at(ws[0][1]) - 0.06), b = L[i + 1] ? at(L[i + 1][0][1]) - 0.06 : Math.min(at(ws[ws.length - 1][2]) + 0.35, s.next - 0.02);
      const e = doc.createElement("div"); e.className = "k"; e.style.fontSize = size + "px"; e.style.left = CX + "px"; e.style.top = Z.cap + "px"; ws.forEach((w, j) => { if (j) e.appendChild(doc.createTextNode(" ")); const sp = doc.createElement("span"); sp.textContent = w[0]; e.appendChild(sp); tl.set(sp, { color: C.word }, at(w[1])); tl.set(sp, { color: "#ffffff" }, Math.max(at(w[2]), at(w[1]) + 0.06)); }); capLayer.appendChild(e);
      G.gsap.set(e, { xPercent: -50 }); tl.set(e, { opacity: 1 }, a); tl.set(e, { opacity: 0 }, b); tl.fromTo(e, { scale: 0.92 }, { scale: 1, duration: 0.3, ease: E.pop, immediateRender: false }, a); });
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
    if (!s.index && !s.covered) return fail(s, "es la primera y no trae portada; empieza con s.cover(\"¿pregunta?\") y lo demás desde s.beat(2)");
    if (!s.index) for (const e of s.els) if (!e.isCover && (!e.armed || e.box.t0 < 0.8)) fail(s, `${e.name} saldría en la portada, que es sólo texto; dale entrada desde s.beat(2)`);
  }

  // ---------- armado
  let total = 0, done = false;
  const Film = {
    colors(o = {}) { for (const k in o) if (!/^#[0-9a-f]{6}$/i.test(o[k])) fail(null, `COLORS.${k} debe ser un color como "#4d6bfe"`); Object.assign(C, o); return C; },
    icons(o = {}) { Object.assign(I, o); return I; },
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
        const hit = TR[s.enter]; if (i) { tl.set(s.node, { opacity: 1 }, s.start - (s.enter === "ball" ? 0.06 : 0)); cutOf = `cut--${s.id}--${s.enter}`; hit.run(s, s.start); cutOf = ""; } if (scenes[i + 1]) tl.set(s.node, { opacity: 0 }, s.next + 0.04);
        s.landed = s.start + 0.66; s.build(s); const n = scenes[i + 1]; if (n) s.leaves.forEach((f) => f(n.start - TR[n.enter].pre + TR[n.enter].hit));
        if (s._g && n) rig.exit(s.end - 0.3, { to: [s._g.x, -400] });
        s.dances.forEach(([els, v]) => { let j = 0; for (let t = Math.ceil((v.from ?? s.settled) / BEAT - 0.02) * BEAT; t < s.end - 0.6; t += (v.every || 2) * BEAT, j++) { els.forEach((e, k) => s.kick(e, t + k * 0.07, v.by || (v.nod ? { rotation: j % 2 ? -v.nod : v.nod } : { y: -14, rotation: k % 2 ? -4 : 4 }))); cue(t, "bloop", 0.5); } });
        captions(s); review(s);
      });
      if (rig) rig.finalize(total); const clock = { t: 0 }; tl.fromTo(clock, { t: 0 }, { t: total, duration: total, ease: "none", onUpdate() { for (const f of frames) if (clock.t >= f.s.start - 0.1 && clock.t <= f.s.next + 0.1) f.fn(clock.t); } }, 0); for (const f of frames) f.fn(f.s.start);
      G.__cues = cues; G.__timelines = G.__timelines || {}; G.__timelines.main = tl;
      G.__film = { shape, width: W, height: H, seconds: total, problems, warnings, cues, frames, scenes: scenes.map((s) => ({ id: s.id, label: s.o.label || s.id, start: s.start, end: s.end, next: s.next, rest: TR[s.enter].rest, pre: TR[s.enter].pre, soft: !!s.o.soft, voice: s.voice ? s.o.voice || s.id : null, voiceAt: r2(s.voiceAt), voiceEnd: r2(s.voiceEnd), settled: r2(s.settled - s.start), hold: s.o.hold ?? 2.5 })) };
    },
  };
  G.Film = Film; G.colors = Film.colors; G.icons = Film.icons; G.scene = Film.scene; G.format = Film.format;
})(typeof window !== "undefined" ? window : globalThis);

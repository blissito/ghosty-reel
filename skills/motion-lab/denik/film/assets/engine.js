// Cada Path2D guarda su caja (en sus coordenadas): así, al señalar, se sabe dónde quedó lo que se rellenó con él
if (typeof Path2D !== "undefined" && !Path2D.prototype.__boxed) { const P = Path2D.prototype; P.__boxed = 1; const add = (p, x, y) => { const b = p._b || (p._b = [Infinity, Infinity, -Infinity, -Infinity]); if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
  const wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { f(this, ...a); return o.apply(this, a); }; };
  wrap("moveTo", add); wrap("lineTo", add); wrap("quadraticCurveTo", (p, a, b, x, y) => { add(p, a, b); add(p, x, y); }); wrap("bezierCurveTo", (p, a, b, c, d, x, y) => { add(p, a, b); add(p, c, d); add(p, x, y); });
  wrap("arc", (p, x, y, r) => { add(p, x - r, y - r); add(p, x + r, y + r); }); wrap("ellipse", (p, x, y, a, b) => { add(p, x - a, y - b); add(p, x + a, y + b); }); wrap("rect", (p, x, y, w, h) => { add(p, x, y); add(p, x + w, y + h); });
  wrap("roundRect", (p, x, y, w, h) => { add(p, x, y); add(p, x + w, y + h); }); wrap("addPath", (p, q) => { if (q && q._b) { add(p, q._b[0], q._b[1]); add(p, q._b[2], q._b[3]); } }); }
// papel · motor de la plantilla «Papel recortado». No se edita: lo actualiza la casa (house.txt).
// Partes: score (tiempos y candado, corre igual en node) · film (scene/video de film.html) · paint (kit, objetos y dibujo; sólo navegador).
// Sale de la receta motion-lab/paper-cut; los letreros de papel vienen de assets/letters.js.
// score.js — el cerebro de paper-cut: función pura de scene.json. Decide cuándo entra cada cosa, de qué tamaño van las
// letras y dónde quedan. Lo usan el motor (navegador), el sonido y el candado (node): los tres ven lo mismo.
// Necesita assets/letters.js cargado antes (anchos de letra).
(function (G) {
  "use strict";
  const FPS = 30, DRAW = 15, COVER = 0.6; // COVER = lo que tarda una cortina en tapar
  // ---- formatos: format("vertical" | "square" | "wide") en film.html elige el lienzo. Toda la geometría sale de aquí.
  // Las piezas de cada tipo se diseñan en el «espacio de la escena» del vertical (x 0–1080, y de su cuadro BOX) y cada
  // formato dice en qué zona de su lienzo va ese cuadro: se escala parejo, sin estirar ni recortar. El vertical es el
  // espacio mismo (zone: null), así que sale igual que siempre. Las x/y de stage y prop valen igual en los tres.
  // text: área de los renglones por clase de escena (logo = y0 cuando hay logo arriba) · safe: orillas del texto ·
  // mark: esquina de la marca de agua (x, y en adelante; la misma proporción del lienzo que en el vertical: 24 % del ancho × 12.5 % del alto) · zoom/rays: centro del acercamiento y de los rayos ·
  // split: renglones a un lado y escena al otro (los renglones se pintan encima: lo que entra pasa por debajo) ·
  // snug: la escena se mide con lo que de verdad lleva (cuántas opciones, dónde quedan los objetos) y crece hasta llenar su zona sin pisar la marca
  const SHAPES = {
    vertical: { w: 1080, h: 1920, safe: [60, 1020], mark: [820, 1680], zoom: 900, rays: [540, 1000], split: false,
      logo: { x: 540, y: 148, cta: 232, w: 330, h: 122, grow: 0.75 },
      text: { title: { y0: 420, logo: 420, y1: 1400, w: 880, kmax: 270 }, prop: { y0: 240, logo: 290, y1: 960, w: 880 }, cta: { y0: 220, logo: 370, y1: 830, w: 880 },
        stage: { y0: 180, logo: 290, y1: 600, w: 880, v: 0.35 }, side: { y0: 180, logo: 290, y1: 600, w: 880 } },
      zone: null },
    // la misma columna: renglones arriba, grandes, y la escena abajo usando todo el alto libre; el logo va en la esquina de arriba a la izquierda
    square: { w: 1080, h: 1080, safe: [80, 1000], mark: [820, 945], zoom: 540, rays: [540, 560], split: false, snug: true,
      logo: { x: 160, y: 54, cta: 58, w: 220, h: 60, grow: 0.15 },
      text: { title: { y0: 120, logo: 120, y1: 940, w: 900, kmax: 260 }, prop: { y0: 110, logo: 120, y1: 470, w: 900 }, cta: { y0: 40, logo: 130, y1: 440, w: 900 },
        stage: { cx: 645, y0: 40, logo: 40, y1: 360, w: 690 }, side: { cx: 645, y0: 40, logo: 40, y1: 360, w: 690 } },
      zone: { scene: [50, 374, 1030, 1052], prop: [200, 490, 880, 1060], cta: [40, 450, 1040, 1050], pile: [140, 50, 940, 850] } },
    // dos columnas: la escena a la izquierda y los renglones a la derecha (la esquina de la marca queda libre); portada y cierre centrados
    // (la portada con objeto: renglones arriba y el objeto abajo, como en el vertical)
    wide: { w: 1920, h: 1080, safe: [80, 1840], mark: [1460, 945], zoom: 540, rays: [960, 540], split: true,
      logo: { x: 960, y: 66, cta: 96, w: 300, h: 72, grow: 0.6 },
      text: { title: { y0: 130, logo: 170, y1: 960, w: 1500, kmax: 280 }, prop: { y0: 110, logo: 180, y1: 540, w: 1500 }, cta: { y0: 60, logo: 205, y1: 500, w: 1400 },
        stage: { cx: 1420, y0: 150, logo: 170, y1: 820, w: 720 }, side: { cx: 1420, y0: 150, logo: 170, y1: 820, w: 720 } },
      zone: { scene: [80, 130, 960, 1050], prop: [560, 570, 1360, 1050], cta: [160, 520, 1760, 1050], pile: [520, 100, 1400, 980] } },
  };
  // lo que ocupa cada tipo en el espacio de la escena (x0, y0, x1, y1), contando lo que se mueve al llegar
  const BOX = { pile: [100, 460, 980, 1340], grid: [40, 690, 1040, 1570], phone: [40, 700, 1040, 1600], sheet: [80, 640, 1000, 1600], chat: [60, 600, 1020, 1600],
    checklist: [100, 690, 980, 1570], counter: [100, 680, 980, 1620], compare: [100, 700, 1000, 1560], mark: [60, 800, 1020, 1440], crew: [60, 610, 1020, 1670],
    inbox: [180, 690, 880, 1710], stage: [0, 620, 1080, 1840], title: [220, 980, 860, 1600], cta: [0, 860, 1080, 1540] }; // title = su prop
  const DW = 1080; // ancho del espacio de la escena
  let shape = "vertical", L = SHAPES.vertical, W = L.w, H = L.h;
  const setShape = (name) => { if (!SHAPES[name]) return false; shape = name; L = SHAPES[name]; W = L.w; H = L.h; return true; };
  setShape((G.FILM_DATA && G.FILM_DATA.shape) || "vertical");
  /** Dónde va el cuadro de un tipo en el lienzo: lienzo = o + k · escena. E = las orillas del lienzo en el espacio de la escena (para entrar de fuera). */
  function place(type) {
    const b = BOX[type] || BOX.stage, z = L.zone && L.zone[type === "cta" || type === "pile" ? type : type === "title" ? "prop" : "scene"];
    if (!z) return { k: 1, ox: 0, oy: 0, b, E: { l: 0, r: W, t: 0, b: H } };
    const k = Math.min((z[2] - z[0]) / (b[2] - b[0]), (z[3] - z[1]) / (b[3] - b[1]), 1), ox = (z[0] + z[2]) / 2 - (k * (b[0] + b[2])) / 2, oy = (z[1] + z[3]) / 2 - (k * (b[1] + b[3])) / 2;
    return { k, ox, oy, b, E: { l: -ox / k, r: (W - ox) / k, t: -oy / k, b: (H - oy) / k } };
  }
  const EDGE0 = { l: 0, r: 1080, t: 0, b: 1920 };
  // Con snug: lo que ocupa esta escena en su espacio (caja y, para objetos sueltos, sus círculos en reposo)
  function extent(o) {
    const e = extent0(o); if (!o.g) return e; const { x, y, size: s } = o.g, b = e.b; // Nik cuenta: de los mechones a los tenis
    return { b: [Math.min(b[0], x - s * 0.45), Math.min(b[1], y - s), Math.max(b[2], x + s * 0.45), Math.max(b[3], y + s * 0.06)] };
  }
  function extent0(o) {
    const T = o.type, n = (a) => (a ? a.length : 0);
    if (T === "grid") { const c = o.cells.length, cols = c <= 4 ? 2 : 3, rows = Math.ceil(c / cols), cw = cols === 2 ? 400 : 272, gx = cols === 2 ? 430 : 296, gy = Math.min(218, 860 / rows), ch = Math.min(182, gy - 34), y0 = 1130 - ((rows - 1) * gy) / 2, hw = ((cols - 1) / 2) * gx + cw * 0.65;
      return { b: [540 - hw, y0 - ch * 0.65 - 20, 540 + hw, y0 + (rows - 1) * gy + ch * 0.65 + 20] }; }
    if (T === "checklist") { const c = n(o.items), gap = Math.min(235, 900 / c), y0 = 1130 - ((c - 1) * gap) / 2; return { b: [90, y0 - gap / 2, 950, y0 + (c - 1) * gap + gap / 2] }; }
    if (T === "crew") { const two = o.n > 3, top = two ? 610 : 840, bot = o.seal ? 1620 : o.total ? 1670 : two ? 1400 : 1240; return { b: [60, top, 1020, bot] }; }
    const items = T === "stage" ? o.items : o.propItem ? [o.propItem] : null;
    if (items) { const dots = []; items.forEach((x) => { if (x.leave != null) return; [x.t + 1, o.t1 - COVER].forEach((t) => { const e = itemState({ ...x, do: "still" }, t); if (e) dots.push([e.x, e.y, x.size * 0.5 * e.s]); }); });
      if (dots.length) return { dots, b: [Math.min(...dots.map((d) => d[0] - d[2])), Math.min(...dots.map((d) => d[1] - d[2])), Math.max(...dots.map((d) => d[0] + d[2])), Math.max(...dots.map((d) => d[1] + d[2]))] }; }
    return { b: BOX[T] || BOX.stage };
  }
  // la escena crece hasta llenar su zona; si toca la esquina de la marca (con 18 px de aire por la sombra), se recorre a la izquierda,
  // si no alcanza sube y, si tampoco, se achica poco a poco
  function snug(o) {
    const z = L.zone[o.type === "cta" || o.type === "pile" ? o.type : o.type === "title" ? "prop" : "scene"], { b, dots } = extent(o), mk = [L.mark[0] - 18, L.mark[1] - 18], bw = b[2] - b[0], bh = b[3] - b[1];
    let k = Math.min((z[2] - z[0]) / bw, (z[3] - z[1]) / bh, 1), ox, oy;
    for (let i = 0; i < 60; i++) {
      ox = (z[0] + z[2]) / 2 - (k * (b[0] + b[2])) / 2; oy = (z[1] + z[3]) / 2 - (k * (b[1] + b[3])) / 2;
      const X = (x) => ox + k * x, Y = (y) => oy + k * y; let up = 0, left = 0;
      if (dots) dots.forEach(([x, y, r]) => { const cx = X(x), cy = Y(y), rr = r * k, dx = Math.max(mk[0] - cx, 0), dy = Math.max(mk[1] - cy, 0);
        if (dx < rr) up = Math.max(up, cy + Math.sqrt(rr * rr - dx * dx) - mk[1]); if (dy < rr) left = Math.max(left, cx + Math.sqrt(rr * rr - dy * dy) - mk[0]); });
      else if (X(b[2]) > mk[0] && Y(b[3]) > mk[1]) { up = Y(b[3]) - mk[1]; left = X(b[2]) - mk[0]; }
      if (up <= 0) break;
      if (left <= X(b[0]) - z[0]) { ox -= left; break; } if (up <= Y(b[1]) - z[1]) { oy -= up; break; } k *= 0.97;
    }
    return { k, ox, oy, b, E: { l: -ox / k, r: (W - ox) / k, t: -oy / k, b: (H - oy) / k } };
  }
  const COLORS = { indigo: "#5158F6", yellow: "#FFD75E", lime: "#BFDD78", teal: "#64D0C5", pink: "#E85D9A", orange: "#FFAB61", lila: "#B4B3E4", cream: "#F6F1E6", ink: "#1E1D1C", white: "#FFFFFF", green: "#3FA66B", red: "#D9483B", brown: "#A9713F", tan: "#A9713F", peach: "#FFAB61", fair: "#F6F1E6", ginger: "#D9483B", blond: "#FFD75E", black: "#1E1D1C" };
  // con marca, los nombres de siempre toman SUS colores (piel y pelo no cambian)
  const BRAND = { brand: "main", indigo: "main", dark: "dark", ink: "dark", accent: "accent", yellow: "accent", soft: "soft", cream: "soft" } /* rosa, turquesa, naranja, lima y lila también son de Deník: conservan su color */, HEX = /^#[0-9a-f]{6}$/i;
  const hasLogo = (scene) => Boolean(scene.brand && scene.brand.image);
  const TYPES = {
    pile: { secs: 3, what: "notas que se amontonan: el problema que crece", lines: 0 },
    title: { secs: 2.5, what: "sólo el mensaje en grande, con personaje u objeto", lines: 3 },
    grid: { secs: 3, what: "cuadrícula de opciones; unas tachadas y una elegida", lines: 2 },
    phone: { secs: 3.5, what: "celular: aparece un dato, se toca el botón y queda listo", lines: 2 },
    sheet: { secs: 3.5, what: "hoja con renglones; una tarjeta llega volando y se pega", lines: 2 },
    chat: { secs: 3.5, what: "globos de conversación uno tras otro", lines: 2 },
    checklist: { secs: 3.5, what: "lista de 2 a 4 cosas que se palomean", lines: 2 },
    counter: { secs: 3, what: "un número que sube con barras de papel", lines: 2 },
    compare: { secs: 3.5, what: "antes y después: la segunda tarjeta tapa a la primera", lines: 2 },
    mark: { secs: 3, what: "tarjeta o papel del negocio con un dato encerrado en rojo: el problema a la vista", lines: 2 },
    crew: { secs: 4, what: "personas que entran una por una, cada una con su etiqueta; abajo se suma el total; un sello cae y barre las etiquetas", lines: 2 },
    inbox: { secs: 3.5, what: "un sobre vuela y cae en el teléfono como aviso nuevo", lines: 2 },
    stage: { secs: 3.5, what: "escena libre: objetos de papel que entran, se mueven y reaccionan", lines: 3 },
    cta: { secs: 3.5, what: "cierre: frase, dirección web y personaje", lines: 3 },
  };
  const PROPS = ["arrow", "bag", "bell", "bill", "book", "box", "bread", "bubble", "bug", "cake", "calendar", "card", "check", "clock", "coin", "cross", "cup", "dumbbell", "flower", "gear", "heart", "key", "laptop", "letter", "lock", "moon", "paw", "person", "phone", "plane", "receipt", "scissors", "seal", "shop", "sign", "star", "sun", "taco", "tag", "tooth", "truck", "wrench"];
  // objetos que llevan texto y cuántas letras les caben
  const WORDED = { tag: 8, seal: 6, sign: 20 }, MOODS = ["ok", "sad", "happy"];
  const POSES = ["float", "run", "cheer", "think", "scared", "proud", "wave", "wait", "sleep"];
  const ENTERS = ["rise", "left", "right", "drop"], ITEM_IN = ["drop", "pop", "left", "right", "up", "toss"], ITEM_DO = ["sway", "hop", "shake", "spin", "still"], COVERS = ["bars", "slabs", "petals", "drop"];
  const SAFE = { left: 60, right: 1020, top: 130, bottom: 1600, railX: 960, railY: 860 };

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
  const out = (x) => 1 - Math.pow(1 - clamp(x), 3), inn = (x) => Math.pow(clamp(x), 3), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  // resorte subamortiguado cerrado: 0 → 1, se pasa y regresa (f = vueltas por segundo, z = freno)
  const spring = (u, f = 2.2, z = 0.42) => { if (u <= 0) return 0; const w = 2 * Math.PI * f, d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * u) * (Math.cos(d * u) + ((z * w) / d) * Math.sin(d * u)); };
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9ñ$% ]+/g, " ").replace(/\s+/g, " ").trim();
  const upper = (s) => String(s ?? "").toLocaleUpperCase("es-MX");

  // ---- letras ----
  const glyphW = (c) => (c === " " ? 0.28 : (G.PAPER_LETTERS["1"][c] || G.PAPER_LETTERS["1"]["."]).w), GAP = 0.105;
  // pares que dejan hueco (AT, LT, VA…) se juntan
  const kern = (a, b) => (/^(A[TVYÚU]|[TVY][AÁOÓ]|L[TVY]|P[AÁ])$/.test(a + b) ? (/U|Ú/.test(b) ? -0.03 : -0.13) : 0);
  const units = (s) => { const q = [...s]; return q.reduce((a, c, i) => a + glyphW(c) + (i ? GAP + kern(q[i - 1], c) : 0), 0); };
  const printW = (s, px) => [...String(s)].reduce((a, c) => a + (G.PAPER_ADVANCE[c] ?? 0.6), 0) * px;
  const TALL = /[ÁÉÍÓÚÜÑ]/;
  /** Acomoda de 1 a 3 renglones en un área: cada uno lo más ancho y alto que quepa. Devuelve {k, lv, x, y(base), w, h}. */
  function fitLines(lines, a) {
    if (!lines.length) return [];
    const LV = [1.9, 1.45, 1], n = lines.length, rows = lines.map((l) => ({ u: units(l.text), k: 0, lv: 0, tall: TALL.test(l.text) ? 0.26 : 0 }));
    rows.forEach((r) => (r.k = Math.min(a.w / r.u, a.kmax || 235)));
    const gap = (r) => Math.max(28, r.k * 0.24), sum = () => rows.reduce((s, r, i) => s + r.k * LV[r.lv] + r.tall * r.k + (i ? gap(r) : 0), 0), room = a.y1 - a.y0;
    while (sum() > room) { const c = rows.filter((r) => r.lv < (a.flat ?? 1)).sort((p, q) => q.k * LV[q.lv] - p.k * LV[p.lv])[0]; if (!c) break; c.lv++; }
    const s = sum(); if (s > room) rows.forEach((r) => (r.k *= room / s));
    let y = a.y0 + (room - sum()) * (a.v ?? 0.5);
    return rows.map((r, i) => { const h = r.k * LV[r.lv]; y += (i ? gap(r) : 0) + r.tall * r.k + h; return { ...lines[i], k: r.k, lv: LV[r.lv], x: a.cx ?? W / 2, y, w: r.u * r.k, h }; }).filter((r) => r.w > 0 && n);
  }
  // clase de área de renglones: portada sola, portada con objeto, cierre, escena libre o el resto
  const kindOf = (type, prop) => (type === "title" ? (prop ? "prop" : "title") : type === "cta" ? "cta" : type === "stage" ? "stage" : "side");
  const AREA = (type, hasGhosty, logo) => { const { logo: ly, ...a } = L.text[kindOf(type, hasGhosty)]; return logo ? { ...a, y0: ly } : a; };

  // ---- objetos de la escena libre: dónde está cada uno en t (misma cuenta para el dibujo y para el candado) ----
  function itemState(it, t) {
    const u = t - it.t; if (u < 0) return null;
    const E = it.E || EDGE0;
    let x = it.x, y = it.y, r = (it.rot || 0) * Math.PI / 180, s = 1;
    const e = spring(u, 2.1, 0.5);
    if (it.in === "drop") { const f = 0.3; y = u < f ? lerp(E.t - 200, it.y, (u / f) ** 2) : it.y - Math.abs(Math.sin((u - f) * 9)) * 70 * Math.exp(-(u - f) * 6); r += 0.16 * Math.exp(-u * 5) * Math.cos(u * 14); }
    else if (it.in === "left") { x = lerp(E.l - 260, it.x, e); r += (1 - e) * -0.5; } else if (it.in === "right") { x = lerp(E.r + 260, it.x, e); r += (1 - e) * 0.5; }
    else if (it.in === "up") { y = lerp(E.b + 260, it.y, e); r += (1 - e) * 0.25; }
    else if (it.in === "toss") { const k = clamp(u / 0.6), sx = it.x < DW / 2 ? E.l - 200 : E.r + 200; x = lerp(sx, it.x, ease(k)); y = lerp(1500, it.y, k) - Math.sin(k * Math.PI) * 520; if (it.ceil) y = Math.max(y, Math.min(it.y, it.ceil)); r += (1 - k) * 4 * Math.sign(it.x - sx); if (k >= 1) y -= Math.abs(Math.sin((u - 0.6) * 10)) * 30 * Math.exp(-(u - 0.6) * 6); }
    else s = u < 0.001 ? 0 : spring(u, 2.5, 0.4);
    for (const m of it.moves) { const d = t - m.t; if (d <= 0) break; const k = m.how === "arc" ? ease(d / 0.55) : m.how === "slide" ? out(d / 0.5) : spring(d, 1.9, 0.5);
      const nx = m.x ?? x, ny = m.y ?? y; const px = x, py = y; x = lerp(px, nx, k); y = lerp(py, ny, k) - (m.how === "arc" ? Math.sin(clamp(d / 0.55) * Math.PI) * 260 : 0); if (m.rot != null) r = lerp(r, (m.rot * Math.PI) / 180, k); if (m.size) s *= lerp(1, m.size / it.size, k); }
    if (it.do === "sway") r += Math.sin(u * 3.1) * 0.07; if (it.do === "hop") y -= Math.abs(Math.sin(u * 4.2)) * 34; if (it.do === "shake") { x += Math.sin(u * 47) * 5; r += Math.sin(u * 39) * 0.035; } if (it.do === "spin") r += u * 1.4;
    if (it.leave != null && t > it.leave) { const k = inn((t - it.leave) / 0.45); y -= 1700 * k; r += k * 0.8; }
    return { x, y, r, s };
  }

  // lo que vuela pasa por debajo del texto: el techo (en el espacio de la escena) sale de los renglones que le quedan encima
  const floorOf = (R, size, m) => { const x0 = m.ox + m.k * m.b[0], x1 = m.ox + m.k * m.b[2], over = R.filter((l) => l.x + l.w / 2 > x0 && l.x - l.w / 2 < x1); return over.length ? (Math.max(...over.map((l) => l.y)) - m.oy) / m.k + size * 0.5 + 20 : 0; };
  const asText = (v) => (typeof v === "string" ? v : v && typeof v.text === "string" ? v.text : "");
  const asLines = (sc) => (Array.isArray(sc.lines) ? sc.lines : sc.lines ? [sc.lines] : []).map((l) => (typeof l === "string" ? { text: l } : { ...l })).map((l) => ({ ...l, text: upper(asText(l)).trim() })).filter((l) => l.text);

  /**
   * scene = scene.json · opts.voice = segundos de voz por escena (o null) · opts.words = [[{w, t, e}]] por escena (opcional).
   * Devuelve {seconds, scenes, texts, events, cuts}. Los tiempos `t` son absolutos, en segundos.
   */
  function resolve(scene, opts = {}) {
    const voice = opts.voice || [], words = opts.words || [], R = [], texts = [], events = []; let T = 0;
    const C = palette(scene), vis = (c, bg) => visible(C, c, bg), bgs = scene.brand ? ["brand", "soft", "dark", "accent"] : ["yellow", "indigo", "cream", "orange", "teal", "ink", "pink"], fast = scene.pace !== "calm";
    const ev = (t, kind, o = {}) => events.push({ t: +t.toFixed(3), kind, ...o });
    (scene.scenes || []).forEach((sc, i) => {
      const def = TYPES[sc.type] || TYPES.title, t0 = T, v = voice[i] || 0, lead = i ? 0.12 : 0.05, say = norm(sc.say || ""), bg = sc.bg || bgs[i % bgs.length];
      const last = i === scene.scenes.length - 1, tail = last ? 0.9 : COVER;
      let dur = Math.max(Number(sc.seconds) || (v ? 0 : def.secs), v ? lead + v + (last ? 1.1 : 0.3) : 0, 1.5);
      // segundo en que la voz dice algo: tiempos reales si los hay; si no, por la posición en la frase
      const heard = (w) => { const q = norm(w); if (!v || !q || !say) return null; const list = words[i]; if (list && list.length) { const all = list.map((x) => norm(x.w)), first = q.split(" "); for (let a = 0; a < all.length; a++) if (first.every((f, b) => all[a + b] === f)) return t0 + lead + list[a].t; const one = all.findIndex((x) => x === first[0]); if (one >= 0) return t0 + lead + list[one].t; } const p = say.indexOf(q) >= 0 ? say.indexOf(q) : say.indexOf(q.split(" ")[0]); return p < 0 ? null : t0 + lead + v * (p / say.length); };
      const when = (o, d) => (o && o.on != null && heard(o.on) != null ? heard(o.on) - 0.06 : o && o.at != null && isFinite(o.at) ? t0 + Number(o.at) : d);
      const hasG = Boolean(sc.ghosty ?? (scene.character === "ghosty" && (sc.type === "title" || sc.type === "cta"))), g0 = sc.ghosty === true || !sc.ghosty ? {} : sc.ghosty;
      const area = AREA(sc.type, hasG || Boolean(sc.prop), hasLogo(scene)), L = asLines(sc), lit = contrast(C[bg] || C.cream, "#FFFFFF") > 3, first = lit ? (contrast(C.cream, C[bg] || C.ink) > 3 ? "cream" : "white") : "ink", second = contrast(C[lit ? "yellow" : "indigo"], C[bg] || C.cream) >= 2.1 ? (lit ? "yellow" : "indigo") : first;
      let prev = i ? t0 - 0.4 : t0 - 9; const lines = fitLines(L, area).map((l, j) => { const auto = heard(l.text) ?? t0 - 0.02 + j * (fast ? 0.34 : 0.5), t = Math.max(prev + 0.2, when(l, j === 0 ? Math.min(auto, t0 - 0.1) : auto)); prev = t; return { ...l, t, color: l.color || (j % 2 ? second : first), seed: i * 5 + j + 2 }; });
      const hold = (s) => Math.max(fast ? 1.15 : 1.5, s.replace(/ \/ /g, " ").split(/\s+/).length * (fast ? 0.38 : 0.45));
      lines.forEach((l) => { dur = Math.max(dur, l.t - t0 + 0.3 + hold(l.text) + tail); });
      const o = { ...sc, i, type: TYPES[sc.type] ? sc.type : "title", bg, t0, lead, v, lines, marks: {} }, M = o.marks;
      o.map = place(o.type); o.split = SHAPES[shape].split && ["stage", "side"].includes(kindOf(o.type, hasG || Boolean(sc.prop))); const at = (x, y) => [o.map.ox + o.map.k * x, o.map.oy + o.map.k * y];
      const list = (a, max) => (Array.isArray(a) ? a : []).slice(0, max), span = () => dur - tail;
      if (o.type === "pile") { const N = list(sc.notes, 9).map((n) => (typeof n === "string" ? { text: n } : n)), wt = N.map((n) => (asText(n).length > 2 ? hold(asText(n)) + 0.14 : 0.2)), sum = wt.reduce((a, b) => a + b, 0) || 1; dur = Math.max(dur, sum + tail); let c = 0; o.notes = N.map((n, j) => { const t = when(n, j ? t0 + (span() * c) / sum : t0 - 1); c += wt[j]; return { ...n, text: upper(asText(n)), t, color: n.color || ["pink", "yellow", "lime", "orange", "teal", "indigo", "lila"][j % 7] }; }); }
      if (o.type === "grid") { o.cells = list(sc.cells, 12).map(String); o.busy = list(sc.busy, 12).map(Number); const n = o.cells.length; o.pick = clamp(Number.isInteger(sc.pick) ? sc.pick : Math.floor(n / 2), 0, Math.max(0, n - 1)); M.open = t0 + 0.12; M.pick = when(sc.pickAt ? { at: sc.pickAt } : sc.pickOn ? { on: sc.pickOn } : null, t0 + Math.max(1.1, span() * 0.55)); dur = Math.max(dur, M.pick - t0 + 0.9 + tail); }
      if (o.type === "phone") { M.up = t0 + 0.1; M.press = when(sc.pressOn ? { on: sc.pressOn } : sc.pressAt ? { at: sc.pressAt } : null, t0 + Math.max(1.2, span() * 0.5)); o.tags = list(sc.tags, 2).map((x, j) => ({ text: upper(asText(x)), t: when(typeof x === "object" ? x : null, M.press + 0.5 + j * 0.45), color: (x && x.color) || ["indigo", "cream"][j] })); dur = Math.max(dur, M.press - t0 + 1.1 + tail, ...o.tags.map((x) => x.t - t0 + 0.3 + hold(x.text) + tail)); }
      if (o.type === "sheet") { o.rows = list(sc.rows, 4).map(String); o.row = clamp(Number.isInteger(sc.row) ? sc.row : 1, 0, Math.max(0, o.rows.length - 1)); M.up = t0 + 0.08; M.land = when(sc.landOn ? { on: sc.landOn } : sc.landAt ? { at: sc.landAt } : null, t0 + Math.max(1.35, span() * 0.5)); dur = Math.max(dur, M.land - t0 + 1.2 + tail); }
      if (o.type === "chat") { const m = list(sc.messages, 5).map((x) => (typeof x === "string" ? { text: x } : x)); const step = Math.max(0.62, (span() - 0.9) / Math.max(1, m.length)); o.messages = m.map((x, j) => ({ ...x, text: asText(x), t: when(x, t0 + 0.2 + j * step) })); o.messages.forEach((x) => (dur = Math.max(dur, x.t - t0 + 0.2 + hold(x.text) + tail))); }
      if (o.type === "checklist") { const m = list(sc.items, 4).map((x) => (typeof x === "string" ? { text: x } : x)), step = Math.max(0.5, (span() - 0.9) / Math.max(1, m.length)); o.items = m.map((x, j) => { const t = when(x, heard(asText(x)) ?? t0 + 0.3 + j * step); return { ...x, text: asText(x), t, stamp: t + 0.34 }; }); o.items.forEach((x) => (dur = Math.max(dur, x.stamp - t0 + 0.2 + hold(x.text) + tail))); }
      if (o.type === "counter") { M.from = t0 + 0.35; M.to = when(sc.landOn ? { on: sc.landOn } : null, t0 + Math.max(1.3, span() * 0.6)); if (M.to < M.from + 0.5) M.to = M.from + 0.5; dur = Math.max(dur, M.to - t0 + 1 + tail); }
      if (o.type === "compare") { const b = sc.before || {}, a = sc.after || {}; o.before = typeof b === "string" ? { text: b } : b; o.after = typeof a === "string" ? { text: a } : a; M.before = t0 + 0.15; M.after = when(o.after, t0 + Math.max(1.25, span() * 0.48)); dur = Math.max(dur, M.after - t0 + 0.4 + hold(asText(o.after)) + tail); }
      if (o.type === "mark") { M.up = t0 + 0.12; M.mark = when(sc.markOn ? { on: sc.markOn } : sc.markAt ? { at: sc.markAt } : null, t0 + Math.max(1, span() * 0.55)); dur = Math.max(dur, M.mark - t0 + 0.9 + tail); }
      if (o.type === "inbox") { o.rows = list(sc.rows, 3).map((x) => (typeof x === "string" ? { title: x } : x)); M.up = t0 + 0.05; M.land = when(sc.landOn ? { on: sc.landOn } : sc.landAt ? { at: sc.landAt } : null, t0 + Math.max(1.1, span() * 0.45)); M.land = Math.max(M.land, t0 + 0.95); dur = Math.max(dur, M.land - t0 + 1.2 + tail); }
      if (o.type === "crew") { const n = (o.n = Math.round(clamp(Number(sc.people) || 5, 2, 6))), seen = i > 0 && R[i - 1].type === "crew" && R[i - 1].n === n && !R[i - 1].seal, step = Math.min(0.42, Math.max(0.16, (span() * 0.6) / n)); o.seen = seen; o.in = Array.from({ length: n }, (_, j) => (seen ? t0 - 2 : t0 + 0.25 + j * step)); o.tag = asText(sc.tag); o.total = sc.total && typeof sc.total === "object" && !sc.seal ? { prefix: "", suffix: "", ...sc.total, to: Number(sc.total.to) } : null; o.seal = asText(sc.seal);
        M.seal = o.seal ? Math.max(when(sc.sealOn ? { on: sc.sealOn } : typeof sc.seal === "object" ? sc.seal : null, t0 + Math.max(1, span() * 0.45)), o.in[n - 1] + 0.5, t0 + 0.6) : null; dur = Math.max(dur, (o.seal ? M.seal : o.in[n - 1] + 0.3) - t0 + 1.4 + tail); }
      if (o.type === "stage") o.items = list(sc.items, 14).map((x, j) => { const t = when(x, t0 + 0.25 + j * 0.28); return { ...x, x: Number(x.x ?? 540), y: Number(x.y ?? 1100), size: Number(x.size) || 260, in: ITEM_IN.includes(x.in) ? x.in : "pop", do: ITEM_DO.includes(x.do) ? x.do : "sway", color: vis(x.color || ["pink", "teal", "orange", "lime", "indigo"][j % 5], bg), t, moves: list(x.moves, 5).map((m) => ({ ...m, t: when(m, t + 0.8) })).sort((a, b) => a.t - b.t), leave: x.leave != null ? t0 + Number(x.leave) : x.leaveOn != null ? when({ on: x.leaveOn }, null) : null, tagOff: x.tagOffOn != null || x.tagOffAt != null ? when({ on: x.tagOffOn, at: x.tagOffAt }, t + 1) : null, cheer: x.cheerOn != null || x.cheerAt != null ? when({ on: x.cheerOn, at: x.cheerAt }, t + 1) : null, who: x.who ?? j, ceil: floorOf(lines, Number(x.size) || 260, o.map), E: o.map.E, seed: i * 20 + j }; });
      if (o.type === "stage") o.items.forEach((x) => (dur = Math.max(dur, x.t - t0 + 0.8 + tail, ...x.moves.map((m) => m.t - t0 + 0.7 + tail))));
      if (sc.prop && o.type !== "stage") { const p = typeof sc.prop === "string" ? { what: sc.prop } : sc.prop; o.propItem = { ...p, x: p.x ?? (hasG ? 800 : 540), y: p.y ?? 1290, size: p.size || (hasG ? 300 : 520), in: ITEM_IN.includes(p.in) ? p.in : "toss", do: ITEM_DO.includes(p.do) ? p.do : "sway", color: vis(p.color || "pink", bg), moves: [], leave: null, ceil: floorOf(lines, p.size || 300, o.map), E: o.map.E, t: when(p, t0 + 0.45), seed: i * 20 + 19 }; }
      if (o.type === "cta") { const a = lines.length ? lines[lines.length - 1].t : t0; M.label = when(sc.urlOn ? { on: sc.urlOn } : null, Math.max(heard(sc.url || scene.url || "") ?? 0, a + 0.55)); dur = Math.max(dur, M.label - t0 + 2); o.n = hasG || !sc.people ? 0 : Math.round(clamp(Number(sc.people) || 5, 2, 6)); }
      if (hasG) { const base = o.type === "title" ? { x: sc.prop ? 340 : 540, y: 1600, size: 500 } : o.type === "cta" ? { x: 540, y: 1660, size: 470 } : { x: 190, y: 1600, size: 280 };
        const gt = when(g0, t0 + (o.type === "cta" ? 0.3 : o.type === "title" ? 0.2 : 0.5)), steps = [{ t: gt, do: o.type !== "cta" && POSES.includes(g0.do) ? g0.do : "float" }, ...(o.type === "cta" ? [{ t: M.label - 0.1, do: POSES.includes(g0.do) ? g0.do : "cheer" }] : []), ...list(g0.then, 4).map((s) => ({ t: when(s, gt + 1), do: POSES.includes(s.do) ? s.do : "float" }))].sort((a, b) => a.t - b.t);
        o.g = { x: Number(g0.x ?? base.x), y: Number(g0.y ?? base.y), size: Number(g0.size) || base.size, enter: ENTERS.includes(g0.enter) ? g0.enter : o.type === "title" ? "left" : "rise", t: gt, steps, look: Array.isArray(g0.look) ? g0.look : null }; }
      // los cortes caen en la música: medio segundo a 120 golpes por minuto
      dur = Math.ceil(dur * 2 - 0.001) / 2; o.seconds = dur; o.t1 = T = t0 + dur; o.cover = last ? null : COVERS.includes(sc.out) ? sc.out : COVERS[i % 4];
      if ((SHAPES[shape].snug || (o.g && shape !== "vertical")) && o.type !== "pile") { o.map = snug(o); (o.type === "stage" ? o.items : o.propItem ? [o.propItem] : []).forEach((x) => { x.E = o.map.E; x.ceil = floorOf(lines, x.size, o.map); }); }
      // textos que se leen, con su caja y su rato en pantalla
      const end = last ? T : T - COVER + 0.06, tx = (text, x, y, w, h, t, color, on, gone = end) => texts.push({ scene: i, text, x: Math.round(x - w / 2), y: Math.round(y - h), w: Math.round(w), h: Math.round(h), t: +Math.max(t, t0).toFixed(2), end: +gone.toFixed(2), color, on, need: +hold(text).toFixed(2) });
      lines.forEach((l) => { tx(l.text, l.x, l.y, l.w, l.h, l.t + 0.25, l.color, bg); ev(l.t, "flick", { n: [...l.text].length }); });
      if (o.notes) o.notes.forEach((n, j) => { if (n.text.length > 2) tx(n.text, ...at(540, 1000), 800 * o.map.k, 400 * o.map.k, n.t + 0.12, n.ink || "", n.color, j < o.notes.length - 1 ? o.notes[j + 1].t + 0.05 : end); if (n.t >= t0) ev(n.t + 0.12, "slap"); });
      if (o.cells) { ev(M.open, "fan", { n: o.cells.length }); ev(M.pick, "ding"); }
      if (o.type === "phone") { ev(M.up, "swish"); ev(M.press, "tap"); ev(M.press + 0.13, "win"); o.tags.forEach((x) => ev(x.t, "slap")); }
      if (o.type === "sheet") { ev(M.up, "swish"); ev(M.land - 0.95, "fly"); ev(M.land, "hit"); }
      if (o.type === "mark") { ev(M.up, "slap"); ev(M.mark, "swish"); }
      if (o.type === "inbox") { ev(M.up, "swish"); ev(M.land - 0.8, "fly"); ev(M.land, "win"); }
      if (o.type === "crew") { if (!o.seen) o.in.forEach((q) => { ev(q, "pop"); if (o.tag) ev(q + 0.16, "tap"); }); if (o.seal) { ev(M.seal, "hit"); ev(M.seal + 0.04, "win"); tx(o.seal, ...at(540, 1500), 400 * o.map.k, 260 * o.map.k, M.seal + 0.1, "white", "pink"); } }
      if (o.messages) o.messages.forEach((m) => ev(m.t, "pop"));
      if (o.type === "checklist") o.items.forEach((m, j) => { ev(m.t, "swish"); ev(m.stamp, "stamp", { n: j }); });
      if (o.type === "counter") { ev(M.from, "roll", { d: M.to - M.from }); ev(M.to, "win"); }
      if (o.type === "compare") { ev(M.before, "slap"); ev(M.after + 0.16, "hit"); }
      const obj = o.type === "stage" ? o.items : o.propItem ? [o.propItem] : []; obj.forEach((x) => { ev(x.t + (x.in === "drop" ? 0.3 : x.in === "toss" ? 0.6 : 0.05), x.in === "drop" || x.in === "toss" ? "slap" : "pop"); x.moves.forEach((m) => ev(m.t, "swish")); if (x.tagOff != null) ev(x.tagOff, "swish"); });
      if (o.type === "cta") ev(M.label, "ding"); if (o.g) ev(o.g.t + 0.1, "pop"); if (!last) ev(T - COVER, "cover");
      R.push(o);
    });
    events.sort((a, b) => a.t - b.t);
    return { seconds: T, scenes: R, texts, events, cuts: R.slice(1).map((s) => s.t0) };
  }

  // ---- candado: lo que se puede revisar sin dibujar ----
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const visible = (C, c, bg) => (contrast(C[c] || C.ink, C[bg] || C.cream) >= 1.25 ? c : ["yellow", "indigo", "cream", "ink"].find((q) => contrast(C[q], C[bg] || C.cream) >= 1.6) || "white");
  const palette = (scene) => ({ ...COLORS, brand: COLORS.indigo, soft: COLORS.cream, dark: COLORS.ink, accent: COLORS.yellow, ...(scene.brand ? Object.fromEntries(Object.entries(BRAND).filter(([, v]) => HEX.test(scene.brand[v] || "")).map(([k, v]) => [k, scene.brand[v]])) : {}), ...Object.fromEntries(Object.entries(scene.colors || {}).filter(([, v]) => /^#[0-9a-f]{6}$/i.test(v))) });
  /** Errores que impiden entregar, en español y con su lugar. `[]` = pasa. */
  function problems(scene, opts = {}) {
    const E = [], add = (where, msg) => E.push(`${where}: ${msg}`);
    if (!scene || !Array.isArray(scene.scenes) || !scene.scenes.length) return ["scenes: falta la lista de escenas"];
    const n = scene.scenes.length, C = palette(scene); if (n < 3 || n > 12) add("scenes", `van de 3 a 12 escenas y hay ${n}`);
    if (scene.brand) ["main", "soft", "dark", "accent"].forEach((k) => { if (!HEX.test(scene.brand[k] || "")) add(`brand.${k}`, "falta el color de la marca como #rrggbb"); });
    const has = (c) => typeof c === "string" && C[c]; const col = (w, c) => { if (c != null && !has(c)) add(w, `color «${c}» no existe; usa ${Object.keys(C).join(", ")}`); };
    const len = (w, s, max) => { const k = [...String(asText(s))].length; if (k > max) add(w, `«${asText(s)}» tiene ${k} letras y caben ${max}`); };
    const need = (w, a, min, max, what) => { const k = Array.isArray(a) ? a.length : 0; if (k < min || k > max) add(w, `lleva de ${min} a ${max} ${what} y hay ${k}`); };
    const KNOWN = (s) => [...upper(s)].filter((c) => c !== " " && !G.PAPER_LETTERS["1"][c]);
    scene.scenes.forEach((s, i) => { const w = `escena ${i + 1}`, d = TYPES[s.type]; if (!d) return add(w, `tipo «${s.type}» no existe; usa ${Object.keys(TYPES).join(", ")}`);
      col(`${w}.bg`, s.bg); const L = asLines(s); if (d.lines && (!L.length || L.length > d.lines)) add(`${w}.lines`, `lleva de 1 a ${d.lines} renglones y hay ${L.length}`); L.forEach((l, j) => { len(`${w}.lines[${j}]`, l.text, 15); col(`${w}.lines[${j}].color`, l.color); const bad = KNOWN(l.text); if (bad.length) add(`${w}.lines[${j}]`, `no tengo letras de papel para ${bad.join(" ")}`); });
      if (s.out != null && !COVERS.includes(s.out)) add(`${w}.out`, `usa ${COVERS.join(", ")}`);
      if (s.type === "pile") { need(`${w}.notes`, s.notes, 3, 9, "notas"); (s.notes || []).forEach((x, j) => { asText(x).split(" / ").forEach((p) => len(`${w}.notes[${j}]`, p, 14)); const bad = KNOWN(asText(x).replace(/ \/ /g, " ")); if (bad.length) add(`${w}.notes[${j}]`, `no tengo letras de papel para ${bad.join(" ")}`); }); }
      if (s.type === "grid") { need(`${w}.cells`, s.cells, 4, 12, "opciones"); (s.cells || []).forEach((x, j) => len(`${w}.cells[${j}]`, x, 9)); if ((s.busy || []).includes(s.pick)) add(`${w}.pick`, "la opción elegida está tachada"); }
      if (s.type === "phone") { len(`${w}.app`, s.app || "", 20); len(`${w}.detail`, s.detail || "", 30); len(`${w}.amount`, s.amount || "", 8); if (!s.button) add(`${w}.button`, "falta el texto del botón"); len(`${w}.button`, s.button || "", 14); len(`${w}.done`, s.done || "", 18); (s.tags || []).forEach((x, j) => len(`${w}.tags[${j}]`, x, 14)); }
      if (s.type === "sheet") { need(`${w}.rows`, s.rows, 2, 4, "renglones"); if (!s.card || !s.card.title) add(`${w}.card.title`, "falta lo que llega a la hoja"); len(`${w}.card.title`, (s.card || {}).title || "", 22); len(`${w}.card.note`, (s.card || {}).note || "", 28); len(`${w}.header`, s.header || "", 18); }
      if (s.type === "chat") { need(`${w}.messages`, s.messages, 2, 5, "mensajes"); (s.messages || []).forEach((x, j) => len(`${w}.messages[${j}]`, x, 54)); }
      if (s.type === "checklist") { need(`${w}.items`, s.items, 2, 4, "cosas"); (s.items || []).forEach((x, j) => len(`${w}.items[${j}]`, x, 22)); }
      if (s.type === "counter") { if (!isFinite(s.to)) add(`${w}.to`, "falta el número final"); len(`${w}.label`, s.label || "", 24); }
      if (s.type === "compare") { if (!asText(s.before) || !asText(s.after)) add(w, "faltan before y after"); asText(s.before).split(" / ").concat(asText(s.after).split(" / ")).forEach((p) => len(w, p, 13)); const bad = KNOWN((asText(s.before) + asText(s.after)).replace(/ \/ /g, " ")); if (bad.length) add(w, `no tengo letras de papel para ${bad.join(" ")}`); }
      const words = (q, t, max) => { len(q, t, max); const bad = KNOWN(asText(t)); if (bad.length) add(q, `no tengo letras de papel para ${bad.join(" ")}`); };
      if (s.type === "mark") { if (!s.title || !s.text) add(w, "faltan title (de quién es el papel) y text (el dato que se encierra)"); len(`${w}.title`, s.title || "", 16); len(`${w}.detail`, s.detail || "", 30); len(`${w}.text`, s.text || "", 30); if (s.icon && !PROPS.includes(s.icon)) add(`${w}.icon`, `usa ${PROPS.join(", ")}`); }
      if (s.type === "inbox") { need(`${w}.rows`, s.rows, 2, 3, "avisos anteriores {title, note}"); (s.rows || []).concat(s.new || []).forEach((x) => { len(`${w}.rows`, x.title || x, 20); len(`${w}.rows`, x.note || "", 28); }); if (!s.new || !s.new.title) add(`${w}.new`, "falta el aviso que llega {title, note}"); len(`${w}.app`, s.app || "", 16); }
      if (s.type === "crew") { if (s.people != null && !(s.people >= 2 && s.people <= 6)) add(`${w}.people`, "de 2 a 6 personas"); if (!s.tag && !s.seal) add(w, "falta tag (lo que le cuelga a cada persona) o seal (lo que cae)"); len(`${w}.tag`, s.tag || "", 8); words(`${w}.seal`, s.seal || "", 6); if (s.total && !isFinite(s.total.to)) add(`${w}.total.to`, "falta el número final"); if (s.total) len(`${w}.total.suffix`, s.total.suffix || "", 10); }
      if (s.type === "stage") { need(`${w}.items`, s.items, 1, 14, "objetos"); (s.items || []).forEach((x, j) => { const q = `${w}.items[${j}]`; if (!x.image && !PROPS.includes(x.what)) add(q, `objeto «${x.what}» no existe; usa ${PROPS.join(", ")} o image`); col(`${q}.color`, x.color); if (WORDED[x.what]) { if (!x.text) add(q, `a «${x.what}» le falta text`); else if (x.what === "seal") words(`${q}.text`, x.text, WORDED.seal); else len(`${q}.text`, x.text, WORDED[x.what]); } if (x.tag) len(`${q}.tag`, x.tag, 8); if (x.mood != null && !MOODS.includes(x.mood)) add(`${q}.mood`, `usa ${MOODS.join(", ")}`); if (x.in != null && !ITEM_IN.includes(x.in)) add(`${q}.in`, `usa ${ITEM_IN.join(", ")}`); if (x.do != null && !ITEM_DO.includes(x.do)) add(`${q}.do`, `usa ${ITEM_DO.join(", ")}`); }); }
      const p = typeof s.prop === "string" ? { what: s.prop } : s.prop; if (p && !p.image && !PROPS.includes(p.what)) add(`${w}.prop`, `objeto «${p.what}» no existe; usa ${PROPS.join(", ")}`);
      const g = s.ghosty; if (g && typeof g === "object") [g, ...(g.then || [])].forEach((q) => { if (q.do != null && !POSES.includes(q.do)) add(`${w}.ghosty.do`, `usa ${POSES.join(", ")}`); });
      if (s.type === "cta" && !(s.url || scene.url)) add(`${w}.url`, "falta la dirección web del cierre"); len(`${w}.url`, s.url || scene.url || "", 26);
    });
    if (scene.scenes[n - 1].type !== "cta") add(`escena ${n}`, "la última tiene que ser de tipo cta");
    if (E.length) return E;
    const S = resolve(scene, opts);
    if (S.seconds > 60) add("duración", `sale de ${S.seconds} s y el tope son 60: quita escenas o recorta lo que se dice`);
    S.scenes.forEach((s, i) => { const w = `escena ${i + 1}`, bg = C[s.bg] || C.cream;
      if (i && (C[S.scenes[i - 1].bg] || "") === C[s.bg]) add(`${w}.bg`, `repite el fondo «${s.bg}» de la escena anterior: el corte no se siente`);
      s.lines.forEach((l) => { if (contrast(C[l.color] || C.ink, bg) < 2.1) add(`${w}.lines`, `«${l.text}» en ${l.color} casi no se ve sobre ${s.bg}`); if (l.x - l.w / 2 < SHAPES[shape].safe[0] || l.x + l.w / 2 > SHAPES[shape].safe[1]) add(`${w}.lines`, `«${l.text}» se sale de la orilla segura`); });
      if (s.g) { if (["lila", "indigo"].includes(s.bg)) add(`${w}.bg`, `Nik es morado y se pierde sobre ${s.bg}: cambia el fondo`); const q = { x: s.map.ox + s.map.k * s.g.x, y: s.map.oy + s.map.k * s.g.y, size: s.map.k * s.g.size }, hw = q.size * 0.43, SZ = SHAPES[shape]; if (q.x - hw < 20 || q.x + hw > SZ.w - 20 || q.y > SZ.h - (SZ.h === 1920 ? 220 : 10) || q.y - q.size < (SZ.h === 1920 ? 120 : 0)) add(`${w}.nik`, "se sale de cuadro en reposo"); s.lines.forEach((l) => { if (q.y - q.size * 0.97 < l.y - 8 && q.y > l.y - l.h && q.x + hw > l.x - l.w / 2 && q.x - hw < l.x + l.w / 2) add(`${w}.nik`, `tapa «${l.text}»: bájalo o hazlo más chico`); }); }
      const obj = s.type === "stage" ? s.items : s.propItem ? [s.propItem] : [];
      // el encimado se mide en el lienzo; la orilla, en el espacio de la escena (igual en los tres formatos)
      const m = s.map; obj.forEach((x, j) => { const q = `${w}.${s.type === "stage" ? `items[${j}]` : "prop"}`, hit = new Set(); for (let t = x.t + 0.7; t < s.t1 - COVER; t += 0.1) { const p = itemState(x, t), r = x.size * 0.44 * p.s * m.k, px = m.ox + m.k * p.x, py = m.oy + m.k * p.y; if (x.leave != null && t > x.leave) break; s.lines.forEach((l) => { if (t > l.t && px + r > l.x - l.w / 2 && px - r < l.x + l.w / 2 && py + r > l.y - l.h && py - r < l.y) hit.add(l.text); }); } hit.forEach((tx) => add(q, `tapa «${tx}»: muévelo (los renglones acaban en y=${Math.round((Math.max(...s.lines.map((l) => l.y)) - m.oy) / m.k)})`));
        const e = itemState({ ...x, do: "still" }, s.t1 - COVER), r = x.size * 0.4; if (x.leave == null && (e.x - r < 0 || e.x + r > DW || e.y + r > 1840)) add(q, `queda cortado por la orilla (x=${Math.round(e.x)}, y=${Math.round(e.y)}, size=${x.size})`); });
      if (s.g && obj.length) obj.forEach((x, j) => { const e = itemState({ ...x, do: "still" }, s.t1 - COVER); if (x.leave == null && Math.abs(e.x - s.g.x) < s.g.size * 0.36 + x.size * 0.36 && e.y + x.size * 0.36 > s.g.y - s.g.size && e.y - x.size * 0.36 < s.g.y) add(`${w}.${s.type === "stage" ? `items[${j}]` : "prop"}`, "queda encimado con Nik: sepáralos"); });
    });
    // escenas libres: con objetos grandes y siempre pasando algo
    S.scenes.forEach((s, i) => { if (s.type !== "stage") return; const big = Math.max(...s.items.map((x) => x.size)); if (big < 380) add(`escena ${i + 1}`, `el objeto más grande mide ${big}: se ve vacía; el protagonista va de 420 a 620`);
      const beats = [s.t0, ...s.lines.map((l) => l.t), ...s.items.flatMap((x) => [x.t, ...x.moves.map((m) => m.t), ...(x.leave != null ? [x.leave] : [])]), ...(s.g ? s.g.steps.map((q) => q.t) : []), s.t1 - COVER].sort((a, b) => a - b); for (let k = 1; k < beats.length; k++) if (beats[k] - beats[k - 1] > 1.5) { add(`escena ${i + 1}`, `no pasa nada entre ${(beats[k - 1] - s.t0).toFixed(1)} y ${(beats[k] - s.t0).toFixed(1)} s de la escena: agrega un moves, otro objeto o acórtala`); break; } });
    S.texts.forEach((t) => { if (t.end - t.t < t.need - 0.12) add(`escena ${t.scene + 1}`, `«${t.text}» se ve ${(t.end - t.t).toFixed(1)} s y hacen falta ${t.need} s para leerlo`); });
    const types = S.scenes.map((s) => s.type); types.forEach((t, i) => { if (i > 1 && t === types[i - 1] && t === types[i - 2]) add(`escena ${i + 1}`, `tercera «${t}» seguida: cambia de recurso`); });
    return [...new Set(E)];
  }
  G.PaperScore = { get W() { return W; }, get H() { return H; }, get shape() { return shape; }, SHAPES, BOX, DW, setShape, layout: () => L, place, FPS, DRAW, COVER, COLORS, TYPES, PROPS, WORDED, MOODS, POSES, ENTERS, ITEM_IN, ITEM_DO, COVERS, SAFE, clamp, lerp, out, inn, ease, spring, hash, upper, asText, units, kern, printW, fitLines, itemState, resolve, problems, palette, contrast, visible };
})(globalThis);

// ================= papel · lo que se llama desde film.html =================
// video({...}) una vez arriba; scene("id", {...}) por escena. Film.plan() hace las cuentas sin pantalla (build.mjs);
// Film.finish() arma la escena de papel y arranca el dibujo (sólo en el navegador).
(() => {
  const S = window.PaperScore, D = window.FILM_DATA || { voice: {}, files: [] }, files = new Set(D.files || []);
  const list = [], bad = [], warn = []; let opts = null, optsAt = "film.html";
  const where = () => { const m = String(new Error().stack).match(/film\.html:(\d+)/); return m ? `film.html:${m[1]}` : "film.html"; };
  const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
  const FIELDS = ["main", "accent", "soft", "dark"], HEX = /^#[0-9a-f]{6}$/i;
  window.video = (o) => {
    optsAt = where(); if (opts) bad.push(`${optsAt}: video({...}) va una sola vez`); if (!isObj(o)) return bad.push(`${optsAt}: video() recibe { url, colors, logo, mood }`);
    opts = o;
  };
  // el formato: format("vertical" | "square" | "wide"), una vez y arriba de las escenas. El motor re-acomoda todo solo
  let shapeAt = null;
  window.format = (name) => {
    const at = where(); if (shapeAt) bad.push(`${at}: format(...) va una sola vez`); else if (list.length) bad.push(`${at}: format(...) va arriba, antes de las escenas`);
    shapeAt = at; if (!S.setShape(name)) bad.push(`${at}: format("${name}") no existe; usa "vertical", "square" o "wide"`);
  };
  window.scene = (id, o) => {
    const at = where();
    if (typeof id !== "string" || !/^[a-z0-9_-]+$/i.test(id)) return bad.push(`${at}: el nombre de la escena va entre comillas, con letras, números o guiones`);
    if (!isObj(o)) return bad.push(`${at}: scene("${id}", { type, ... }) necesita sus datos entre llaves`);
    if (list.some((s) => s.id === id)) bad.push(`${at}: ya hay otra escena "${id}"`);
    list.push({ id, at, o });
  };
  // la escena de papel (lo que entiende el motor) y los tiempos de voz por escena
  function build() {
    const V = D.voice || {}, o = opts || {}, out = { title: String(o.title || ""), url: String(o.url || ""), mood: ["playful", "warm", "urgent"].includes(o.mood) ? o.mood : "playful", scenes: [] }, voice = [], words = [], meta = [];
    if (o.mood != null && !["playful", "warm", "urgent"].includes(o.mood)) bad.push(`${optsAt}: mood va «playful», «warm» o «urgent»`);
    if (o.colors != null) {
      if (!isObj(o.colors)) bad.push(`${optsAt}: colors va { main, accent, soft, dark }`);
      else { FIELDS.forEach((k) => { if (!HEX.test(o.colors[k] || "")) bad.push(`${optsAt}: colors.${k} falta o no es un color #rrggbb`); }); out.brand = Object.fromEntries(FIELDS.map((k) => [k, o.colors[k]])); }
    }
    if (o.logo != null) { if (!out.brand) bad.push(`${optsAt}: con logo pon también colors (los de la marca)`); else if (!files.has(String(o.logo))) bad.push(`${optsAt}: falta assets/${o.logo}`); else out.brand.image = String(o.logo); }
    if (!opts) bad.push("film.html: falta video({ url, colors, logo, mood }) arriba de las escenas");
    if (!list.length) bad.push("film.html: no hay escenas; agrega scene(\"id\", { type, ... })");
    if (!shapeAt) warn.push('film.html: falta format("vertical") arriba de las escenas (o "square" / "wide"); va vertical');
    list.forEach(({ id, at, o: s }, i) => {
      const lid = s.voice === false ? null : typeof s.voice === "string" ? s.voice : V[id] ? id : null;
      if (typeof s.voice === "string" && !V[s.voice]) bad.push(`${at}: voice "${s.voice}" no está en lines.json`);
      if (s.ghosty) bad.push(`${at}: aquí el personaje es Nik: usa nik: { do: "wave" }`);
      const nk = s.nik; if (nk != null && nk !== true && nk !== false) { if (!isObj(nk)) bad.push(`${at}: nik va { do, x, y, size, then }`); else [nk, ...(Array.isArray(nk.then) ? nk.then : [])].forEach((q) => { if (q.do != null && !["wave", "cheer", "float"].includes(q.do)) bad.push(`${at}: nik.do «${q.do}» no existe; usa "wave" (saluda), "cheer" (festeja) o "float" (tranquilo)`); }); }
      if (s.say) bad.push(`${at}: lo que dice la voz va en lines.json, no en la escena (quita say)`);
      const v = lid && V[lid], sc = { ...s }; delete sc.voice; delete sc.label; delete sc.ghosty; delete sc.nik; if (nk) sc.ghosty = nk;
      sc.say = v ? String(v.text || v.words.map((w) => w[0]).join(" ")) : "";
      // imágenes propias: tienen que estar en assets/
      JSON.stringify(sc, (k, x) => { if (k === "image" && typeof x === "string" && !files.has(x)) bad.push(`${at}: falta assets/${x}`); return x; });
      // portada: en la primera escena los renglones ya están completos en el cuadro 0 (es la miniatura)
      if (i === 0 && Array.isArray(sc.lines)) sc.lines = sc.lines.map((l, j) => { const q = typeof l === "string" ? { text: l } : { ...l }; if (q.on == null && q.at == null) q.at = -3 + j * 0.25; return q; });
      out.scenes.push(sc); voice.push(v ? v.seconds : 0); words.push(v ? v.words.map(([w, t, e]) => ({ w, t, e })) : []);
      meta.push({ id, at, label: String(s.label || id), voice: lid });
    });
    if (list.length && list[0].o.type !== "title" && list[0].o.type !== "pile") warn.push(`${list[0].at}: la primera escena es la portada; con type "title" y la pregunta completa se entiende sola`);
    return { scene: out, timing: { voice, words }, meta };
  }
  // «escena 3.lines[0]: …» → «film.html:42 «precio» lines[0]: …»
  const place = (meta) => (m) => m.replace(/^escena (\d+)(\.?)/, (x, n, dot) => { const q = meta[n - 1]; return q ? `${q.at} «${q.id}»${dot ? " " : ""}` : x; }).replace(/^(brand\.\w+|scenes|duración)/, (x) => `${optsAt} ${x}`);
  window.Film = {
    plan() {
      const b = build(); if (bad.length) return { problems: [...new Set(bad)], warnings: warn };
      const P = S.problems(b.scene, b.timing).map(place(b.meta)); if (P.length) return { problems: P, warnings: warn };
      const R = S.resolve(b.scene, b.timing), mk = S.layout().mark;
      // objetos que se quedan en la esquina de la marca de agua de este formato (aviso; las x/y valen en los tres)
      R.scenes.forEach((s, i) => (s.type === "stage" ? s.items : s.propItem ? [s.propItem] : []).forEach((x) => { if (x.leave != null) return; const e = S.itemState({ ...x, do: "still" }, s.t1 - S.COVER), m = s.map, r = x.size * 0.4 * m.k, px = m.ox + m.k * e.x, py = m.oy + m.k * e.y;
        if (px + r > mk[0] && py + r > mk[1]) warn.push(`${b.meta[i].at} «${b.meta[i].id}»: ${x.what || x.image} queda en la esquina de la marca de agua (${S.shape}); súbelo o pásalo a la izquierda`); }));
      return { problems: [], warnings: warn, seconds: R.seconds, mood: b.scene.mood, resolved: R, shape: S.shape, width: S.W, height: S.H, shapes: Object.keys(S.SHAPES),
        scenes: R.scenes.map((s, i) => ({ id: b.meta[i].id, label: b.meta[i].label, start: s.t0, next: s.t1, voice: b.meta[i].voice, voiceAt: s.t0 + s.lead, speech: s.v })) };
    },
    finish() { const b = build(); window.PAPER_SCENE = b.scene; window.PAPER_TIMING = b.timing; paint(); },
  };
})();

// ================= paint: papel, objetos y dibujo (sólo en el navegador, después de Film.finish) =================
function paint() {
// kit.js — papel recortado: texturas, orillas de tijera, sombra corta y letras cortadas. Todo determinista.
(() => {
  const S = window.PaperScore, L = window.PAPER_LETTERS;
const W = S.W, H = S.H; // el lienzo del formato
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
  void vig; // sin viñeta: la plantilla va sin degradados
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
function print(g, s, x, y, px, o = {}) { const m = globalThis.__paperMark; return m ? m("texto", "texto", s, () => print0(g, s, x, y, px, o)) : print0(g, s, x, y, px, o); }
function print0(g, s, x, y, px, { color = C.ink, align = "center", w = 700, a = 0.94 } = {}) { g.save(); g.globalAlpha *= a; g.font = `${w} ${px}px Outfit`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = color; g.fillText(s, x, y); g.restore(); }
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
// props.js — objetos de papel. Cada uno se dibuja centrado en una caja de 200×200; nunca se estiran.
(() => {
  const { C, cut, rect, disc, round, piece, at, word, plane, memo, hash, clock, print } = window.Paper, S = window.PaperScore, TAU = Math.PI * 2, D = Math.PI / 180;
  const poly = (id, pts, j = 1) => memo("pp" + id, () => cut(pts, id.length + pts.length, j, 999)), ring = (n, f) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU - Math.PI / 2, r = f(i, a); return [Math.cos(a) * r, Math.sin(a) * r]; });
  const O = {
    arrow: (g, c) => piece(g, poly("arrow", [[-92, -22], [18, -22], [18, -66], [94, 0], [18, 66], [18, 22], [-92, 22]], 2), c),
    bag: (g, c) => { piece(g, memo("bagh", () => { const p = new Path2D(); p.arc(0, -42, 36, Math.PI, 0); p.lineTo(24, -30); p.arc(0, -42, 22, 0, Math.PI, true); p.lineTo(-36, -30); p.closePath(); return p; }), "ink", { sh: 0.5 }); piece(g, poly("bag", [[-66, -42], [66, -42], [78, 88], [-78, 88]], 2), c); at(g, 0, 24, 0, 1, (g) => O.heart(g, "cream", 0.36)); },
    bell: (g, c) => { piece(g, disc(17, 3), "ink", { sh: 0.4 }); at(g, 0, 70, 0, 1, (g) => piece(g, disc(19, 4), "ink", { sh: 0.6 })); piece(g, poly("bell", [[-14, -84], [14, -84], [44, -58], [54, -10], [60, 34], [84, 60], [-84, 60], [-60, 34], [-54, -10], [-44, -58]], 1.5), c); },
    bill: (g, c) => { const f = Math.sin(clock.t * 7) * 6; piece(g, cut([[-98, -46 + f], [0, -56 - f], [98, -44 + f], [98, 46 + f], [0, 37 - f], [-98, 49 + f]], 11, 1), c || "lime", { sh: 1.3 }); piece(g, disc(29, 4), "green", { sh: 0.4 }); word(g, "$", { x: 0, y: 16, size: 31, color: "cream", sh: 0.2 }); },
    book: (g, c) => { piece(g, rect(150, 176, 5, 2), c); at(g, 9, 0, 0, 1, (g) => piece(g, rect(120, 160, 6, 1.5), "cream", { sh: 0.4 })); at(g, 4, -4, 0, 1, (g) => piece(g, rect(134, 166, 7, 1.5), c, { sh: 0.5 })); at(g, 8, -34, 0, 1, (g) => piece(g, rect(86, 18, 8, 1), "cream", { sh: 0.2 })); at(g, 8, -4, 0, 1, (g) => piece(g, rect(60, 14, 9, 1), "cream", { sh: 0.2 })); },
    box: (g, c) => { piece(g, rect(170, 130, 4, 2), c || "brown"); at(g, 0, -20, 0, 1, (g) => piece(g, rect(36, 90, 5, 1.5), "cream", { sh: 0.3 })); at(g, 0, -62, 0, 1, (g) => piece(g, rect(186, 34, 6, 2), (c || "brown") + "-d", { sh: 0.8 })); },
    bread: (g, c) => { piece(g, poly("bread", ring(22, (i, a) => 88 * (1 - 0.3 * Math.abs(Math.sin(a)) ** 1.5)), 2), c || "orange"); [-44, 0, 44].forEach((x, i) => at(g, x, -4, 0.35, 1, (g) => piece(g, rect(15, 62, i + 3, 2), "cream", { sh: 0.3 }))); },
    bubble: (g, c) => { piece(g, poly("bubt", [[-50, 40], [-8, 40], [-56, 88]], 1), c); at(g, 0, -12, 0, 1, (g) => piece(g, round(184, 124, 44, 5), c)); [-42, 0, 42].forEach((x, i) => at(g, x, -12 - Math.max(0, Math.sin(clock.t * 7 - i * 0.9)) * 10, 0, 1, (g) => piece(g, disc(12, i + 3), "ink", { sh: 0.2 }))); },
    bug: (g, c) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) at(g, s * 52, -20 + i * 34, s * (0.35 - i * 0.3) + Math.sin(clock.t * 18 + i * 2) * 0.12, 1, (g) => piece(g, rect(62, 12, i + 4, 1), "ink", { sh: 0.3, edge: 0 })); at(g, 0, -58, 0, 1, (g) => piece(g, disc(34, 5), "ink", { sh: 0.6 })); at(g, 0, 16, 0, 1, (g) => { piece(g, poly("bugb", ring(20, (i, a) => 58 + 14 * Math.abs(Math.sin(a))), 2), c || "red"); piece(g, rect(8, 128, 3, 1), "ink", { sh: 0.1, edge: 0 }); }); for (const s of [-1, 1]) at(g, s * 13, -64, 0, 1, (g) => { piece(g, disc(10, 3), "cream", { sh: 0 }); piece(g, disc(4.5, 4), "ink", { sh: 0, edge: 0 }); }); },
    cake: (g, c) => { at(g, 0, 46, 0, 1, (g) => piece(g, rect(172, 84, 3, 2), "cream")); piece(g, poly("cakei", [[-88, -8], [88, -8], [88, 22], [66, 44], [44, 20], [22, 46], [0, 20], [-22, 44], [-44, 20], [-66, 46], [-88, 20]], 1.5), c, { sh: 0.7 }); [-44, 0, 44].forEach((x, i) => { at(g, x, -36, 0, 1, (g) => piece(g, rect(13, 56, i + 5, 1), ["teal", "yellow", "indigo"][i], { sh: 0.5 })); at(g, x, -74 + Math.sin(clock.t * 9 + i) * 2, 0, 1, (g) => piece(g, poly("flame", [[0, -18], [10, 4], [0, 14], [-10, 4]], 0.6), "orange", { sh: 0.3 })); }); },
    calendar: (g, c) => { piece(g, rect(172, 172, 5, 2.5), "white"); at(g, 0, -62, 0, 1, (g) => piece(g, rect(174, 50, 6, 2), c, { sh: 0.5 })); [-46, 46].forEach((x) => at(g, x, -88, 0, 1, (g) => piece(g, round(14, 36, 7, 3), "ink", { sh: 0.5 }))); for (let i = 0; i < 12; i++) at(g, -60 + (i % 4) * 40, -14 + Math.floor(i / 4) * 34, 0, 1, (g) => piece(g, rect(25, 21, i + 3, 1), i === 6 ? c : "lila", { sh: 0.15 })); },
    card: (g, c) => { piece(g, round(190, 122, 16, 5), c); at(g, 0, -28, 0, 1, (g) => piece(g, rect(190, 24, 6, 0.6), "ink", { sh: 0, edge: 0.3 })); at(g, -58, 22, 0, 1, (g) => piece(g, round(38, 28, 6, 4), "yellow", { sh: 0.3 })); at(g, 40, 38, 0, 1, (g) => piece(g, rect(78, 10, 7, 0.6), "cream", { sh: 0 })); },
    check: (g, c) => { piece(g, disc(88, 8), c || "green"); piece(g, cut([[-44, 2], [-23, -18], [-8, 3], [33, -44], [52, -24], [-8, 44]], 4, 1), "cream", { sh: 0.6 }); },
    clock: (g, c) => { piece(g, disc(92, 7, 22), c); piece(g, disc(74, 8, 22), "cream", { sh: 0.3 }); for (let i = 0; i < 12; i += 3) at(g, Math.cos(i * 30 * D) * 60, Math.sin(i * 30 * D) * 60, i * 30 * D, 1, (g) => piece(g, rect(14, 7, i + 2, 0.5), "ink", { sh: 0, edge: 0 })); at(g, 0, 0, clock.t * 0.55, 1, (g) => at(g, 0, -18, 0, 1, (g) => piece(g, rect(11, 44, 3, 0.6), "ink", { sh: 0.3 }))); at(g, 0, 0, clock.t * 4.5, 1, (g) => at(g, 0, -26, 0, 1, (g) => piece(g, rect(8, 62, 4, 0.6), c === "pink" ? "indigo" : "pink", { sh: 0.4 }))); piece(g, disc(9, 5), "ink", { sh: 0.2 }); },
    coin: (g, c) => { piece(g, disc(86, 8, 24), c || "yellow"); piece(g, disc(66, 9, 24), "orange", { sh: 0.2 }); piece(g, disc(60, 10, 24), c || "yellow", { sh: 0.2 }); word(g, "$", { x: 0, y: 34, size: 66, color: "ink", sh: 0.3 }); },
    cross: (g, c) => [45, -45].forEach((r, i) => at(g, 0, 0, r * D, 1, (g) => piece(g, rect(190, 46, i + 3, 3), c || "red"))),
    cup: (g, c) => { piece(g, memo("cuph", () => { const p = new Path2D(); p.arc(64, 14, 38, 0, TAU); p.arc(64, 14, 20, 0, TAU, true); return p; }), c, { rule: "evenodd" }); piece(g, poly("cup", [[-72, -42], [66, -42], [54, 72], [-58, 72]], 2), c); at(g, -3, -42, 0, 1, (g) => piece(g, poly("cupt", ring(18, (i, a) => 70 * (1 - 0.82 * Math.abs(Math.sin(a)) ** 0.8)), 0.6), "brown", { sh: 0.2 })); [-24, 16].forEach((x, i) => at(g, x + Math.sin(clock.t * 3 + i) * 5, -78, Math.sin(clock.t * 3 + i) * 0.2, 1, (g) => piece(g, poly("steam", [[-5, 24], [7, 4], [-7, -10], [5, -28], [13, -24], [4, -8], [17, 6], [5, 26]], 0.5), "cream", { sh: 0.3 }))); },
    dumbbell: (g, c) => { piece(g, rect(130, 22, 3, 1), "ink"); [-1, 1].forEach((s) => { at(g, s * 78, 0, 0, 1, (g) => piece(g, round(26, 74, 8, 4), c)); at(g, s * 52, 0, 0, 1, (g) => piece(g, round(30, 112, 9, 5), c)); }); },
    flower: (g, c) => { at(g, 4, 62, 0.04, 1, (g) => piece(g, rect(12, 96, 3, 1), "green", { sh: 0.6 })); at(g, 32, 66, -0.7, 1, (g) => piece(g, poly("leaf", [[0, 22], [-14, 0], [0, -30], [14, 0]], 1), "green", { sh: 0.6 })); for (let i = 0; i < 6; i++) at(g, Math.cos(i * 60 * D) * 37, -24 + Math.sin(i * 60 * D) * 37, 0, 1, (g) => piece(g, disc(29, i + 3), c, { sh: 0.6 })); at(g, 0, -24, 0, 1, (g) => piece(g, disc(25, 9), "yellow", { sh: 0.5 })); },
    gear: (g, c) => { piece(g, poly("gear", ring(32, (i) => (i % 4 < 2 ? 92 : 68)), 1), c); piece(g, disc(28, 5), "ink", { sh: 0.1 }); },
    heart: (g, c, k = 1) => at(g, 0, 0, 0, k, (g) => piece(g, poly("heart", ring(30, (i) => { const a = (i / 30) * TAU; return 96 * (0.62 + 0.2 * Math.abs(Math.sin(a)) ** 0.7 * (Math.cos(a) > 0 ? 1.4 : 0.4) - 0.26 * Math.max(0, Math.cos(a)) ** 14 + 0.34 * Math.max(0, -Math.cos(a)) ** 10); }), 1), c, { sh: k })),
    key: (g, c) => { at(g, 34, 0, 0, 1, (g) => { piece(g, rect(120, 24, 3, 1.5), c); at(g, 46, 22, 0, 1, (g) => piece(g, rect(17, 34, 4, 1), c, { sh: 0.5 })); at(g, 16, 20, 0, 1, (g) => piece(g, rect(17, 28, 5, 1), c, { sh: 0.5 })); }); at(g, -52, 0, 0, 1, (g) => { piece(g, disc(46, 6), c); piece(g, disc(18, 7), "ink", { sh: 0 }); }); },
    laptop: (g, c) => { at(g, 0, -24, 0, 1, (g) => { piece(g, round(176, 118, 12, 4), "ink"); piece(g, rect(154, 96, 5, 1), c, { sh: 0.1 }); at(g, 0, 0, 0, 1, (g) => O.check(g, "green", 0)); }); at(g, 0, 50, 0, 1, (g) => piece(g, poly("lapb", [[-88, -12], [88, -12], [100, 14], [-100, 14]], 1), "cream")); },
    letter: (g, c) => { piece(g, rect(184, 126, 5, 2), c); piece(g, poly("letf", [[-92, -62], [92, -62], [0, 20]], 1.5), c + "-d", { sh: 0.9 }); at(g, 0, 2, 0, 1, (g) => O.heart(g, "red", 0.2)); },
    lock: (g, c) => { piece(g, memo("lockh", () => { const p = new Path2D(); p.arc(0, -34, 48, Math.PI, 0); p.lineTo(48, 4); p.lineTo(26, 4); p.lineTo(26, -34); p.arc(0, -34, 26, 0, Math.PI, true); p.lineTo(-26, 4); p.lineTo(-48, 4); p.closePath(); return p; }), "ink"); at(g, 0, 36, 0, 1, (g) => { piece(g, round(140, 108, 18, 5), c); at(g, 0, -8, 0, 1, (g) => piece(g, disc(15, 6), "ink", { sh: 0 })); at(g, 0, 14, 0, 1, (g) => piece(g, rect(13, 34, 7, 0.6), "ink", { sh: 0, edge: 0 })); }); },
    moon: (g, c) => piece(g, memo("moon", () => { const q = []; for (let i = 0; i <= 14; i++) { const a = (50 + i * 18.5) * D; q.push([Math.cos(a) * 88, Math.sin(a) * 88]); } for (let i = 12; i >= 0; i--) { const a = (62 + i * 19.6) * D; q.push([34 + Math.cos(a) * 70, -8 + Math.sin(a) * 70]); } return cut(q, 5, 1, 999); }), c || "yellow"),
    paw: (g, c) => { at(g, 0, 32, 0, 1, (g) => piece(g, poly("paw", ring(18, (i, a) => 52 + 10 * Math.cos(2 * a)), 1.5), c)); [[-62, -14, -0.4], [-24, -56, -0.1], [24, -56, 0.1], [62, -14, 0.4]].forEach(([x, y, r], i) => at(g, x, y, r, 1, (g) => piece(g, round(38, 52, 18, i + 3), c, { sh: 0.8 }))); },
    phone: (g, c) => { piece(g, round(112, 190, 20, 4), "ink"); piece(g, round(96, 170, 12, 5), c, { sh: 0.1 }); at(g, 0, -30, 0, 1, (g) => piece(g, rect(64, 40, 5, 1), "cream", { sh: 0.5 })); at(g, 0, 22, 0, 1, (g) => piece(g, rect(64, 16, 6, 1), "cream", { sh: 0.4 })); at(g, 0, 52, 0, 1, (g) => piece(g, round(64, 24, 10, 7), "green", { sh: 0.4 })); },
    plane: (g, c) => at(g, 0, 0, -0.18, 0.82, (g) => plane(g, c)),
    receipt: (g, c) => { piece(g, memo("rec", () => { const q = [[-62, -94], [62, -94]]; for (let i = 0; i <= 8; i++) q.push([62 - i * 15.5, i % 2 ? 82 : 94]); return cut(q, 4, 1, 999); }), "white"); at(g, 0, -62, 0, 1, (g) => piece(g, rect(76, 18, 5, 1), c, { sh: 0.3 })); [-30, -8, 14].forEach((y, i) => { at(g, -20, y, 0, 1, (g) => piece(g, rect(52, 9, i + 3, 0.6), "ink", { sh: 0, edge: 0 })); at(g, 34, y, 0, 1, (g) => piece(g, rect(24, 9, i + 6, 0.6), "ink", { sh: 0, edge: 0 })); }); at(g, 0, 48, 0, 1, (g) => piece(g, rect(92, 24, 8, 1), "lime", { sh: 0.3 })); },
    scissors: (g, c) => { const o = 0.28 + 0.22 * Math.abs(Math.sin(clock.t * 6)); [-1, 1].forEach((s) => at(g, 0, 6, s * o, 1, (g) => { piece(g, poly("blade" + s, [[-9, 10], [9, 10], [7 * s + 2, -96], [3 * s, -98]], 1), "cream"); at(g, s * -14, 58, 0, 1, (g) => piece(g, memo("sc" + s, () => { const p = new Path2D(); p.arc(0, 0, 34, 0, TAU); p.arc(0, 0, 18, 0, TAU, true); return p; }), c, { rule: "evenodd" })); })); at(g, 0, 8, 0, 1, (g) => piece(g, disc(8, 3), "ink", { sh: 0.3 })); },
    shop: (g, c) => { at(g, 0, 30, 0, 1, (g) => { piece(g, rect(176, 132, 4, 2), "cream"); at(g, -40, 14, 0, 1, (g) => piece(g, rect(68, 62, 5, 1), "teal", { sh: 0.2 })); at(g, 44, 22, 0, 1, (g) => piece(g, rect(54, 88, 6, 1), "brown", { sh: 0.3 })); at(g, 60, 24, 0, 1, (g) => piece(g, disc(5, 3), "yellow", { sh: 0.2 })); }); for (let i = 0; i < 6; i++) at(g, -80 + i * 32, -46, 0, 1, (g) => piece(g, poly("awn" + (i % 2), [[-16, -34], [16, -34], [16, 22], [0, 34], [-16, 22]], 1), i % 2 ? "white" : c, { sh: 0.7 })); },
    star: (g, c) => piece(g, poly("star", ring(10, (i) => (i % 2 ? 42 : 96)), 1.5), c || "yellow"),
    sun: (g, c) => { at(g, 0, 0, clock.t * 0.4, 1, (g) => piece(g, poly("sunr", ring(24, (i) => (i % 2 ? 66 : 97)), 1.5), "orange")); piece(g, disc(58, 6, 20), c || "yellow", { sh: 0.7 }); },
    taco: (g, c) => { at(g, 0, -6, 0, 1, (g) => { [-56, -20, 18, 54].forEach((x, i) => at(g, x, -40 + Math.abs(x) * 0.34, 0, 1, (g) => piece(g, disc(25, i + 4), ["green", "red", "lime", "pink"][i], { sh: 0.5 }))); piece(g, memo("taco", () => { const q = []; for (let i = 0; i <= 14; i++) { const a = Math.PI + (i / 14) * Math.PI; q.push([Math.cos(a) * 96, 60 + Math.sin(a) * 92]); } return cut(q, 5, 1.5, 999); }), c || "yellow"); }); },
    tooth: (g, c) => piece(g, poly("tooth", [[-64, -66], [-30, -86], [0, -74], [30, -86], [64, -66], [70, -16], [52, 30], [42, 88], [20, 84], [10, 34], [-10, 34], [-20, 84], [-42, 88], [-52, 30], [-70, -16]], 1.5), c || "white"),
    truck: (g, c) => { at(g, -28, -18, 0, 1, (g) => piece(g, rect(128, 100, 4, 2), c)); at(g, 64, 0, 0, 1, (g) => { piece(g, poly("cab", [[-28, -40], [14, -40], [36, -4], [36, 32], [-28, 32]], 1), "cream"); piece(g, poly("cabw", [[-14, -28], [8, -28], [22, -4], [-14, -4]], 0.6), "teal", { sh: 0.1 }); }); [-58, 58].forEach((x) => at(g, x, 40 + Math.abs(Math.sin(clock.t * 11 + x)) * 2, clock.t * 7, 1, (g) => { piece(g, disc(25, 6), "ink"); piece(g, disc(10, 7), "cream", { sh: 0 }); piece(g, rect(5, 18, 3, 0.4), "ink", { sh: 0, edge: 0 }); })); },
    wrench: (g, c) => at(g, 0, 0, 0.7, 1, (g) => { piece(g, rect(38, 120, 3, 1.5), c); at(g, 0, -62, 0, 1, (g) => piece(g, poly("wr", [[-40, 20], [-44, -20], [-20, -38], [-15, -6], [15, -6], [20, -38], [44, -20], [40, 20], [14, 34], [-14, 34]], 1.5), c)); at(g, 0, 64, 0, 1, (g) => { piece(g, disc(30, 5), c); piece(g, disc(12, 6), "ink", { sh: 0 }); }); }),
  };
  // ---- gente: playera, cabeza, pelo y ojos que parpadean. it = {who, mood, tag, t, tagOff, cheer, text}
  const FACE = [["tan", "black"], ["peach", "ginger"], ["fair", "brown"], ["tan", "blond"], ["peach", "black"], ["fair", "ginger"]], SHIRT = ["pink", "teal", "yellow", "orange", "indigo", "lime"];
  function person(g, who = 0, mood = "ok", shirt) {
    const i = ((Math.round(who) % 6) + 6) % 6, t = clock.t, [skin, hair] = FACE[i], J = hash(i) * 2 - 1;
    piece(g, memo("sh" + i, () => cut([[-78, 100], [-66, 28], [-28, 4], [28, 4], [66, 28], [78, 100]], i + 3, 2)), S.visible(C, shirt || (window.PAPER_SCENE && window.PAPER_SCENE.brand ? ["accent", "white"][i % 2] : SHIRT[i]), clock.bg || "cream"), { sh: 1.1, seed: i });
    at(g, 0, -46, J * 0.06 + (mood === "happy" ? Math.sin(t * 9 + i) * 0.07 : 0), 1, (g) => {
      if (i % 2) piece(g, memo("hb" + i, () => cut([[-62, -10], [-50, -56], [0, -70], [50, -56], [62, -10], [58, 52], [-58, 52]], i, 2)), hair, { sh: 0.6 });
      piece(g, disc(54, i + 4, 20), skin, { sh: 0.7, seed: i }); piece(g, memo("ha" + i, () => cut([[-56, -8], [-50, -46], [-8, -62], [40, -52], [56, -10], [22, -30], [-20, -24]], i + 9, 2)), hair, { sh: 0.5 });
      const bl = (t * 0.6 + hash(i)) % 1 > 0.95; g.fillStyle = g.strokeStyle = C.black; g.lineWidth = 6; g.lineCap = "round";
      for (const q of [-1, 1]) { g.beginPath(); if (mood === "happy") { g.arc(q * 19, 8, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else if (bl) { g.moveTo(q * 19 - 7, 6); g.lineTo(q * 19 + 7, 6); g.stroke(); } else { g.arc(q * 19, 5, 6.5, 0, 7); g.fill(); } }
      g.beginPath(); if (mood === "happy") g.arc(0, 18, 14, 0.2, Math.PI - 0.2); else if (mood === "sad") g.arc(0, 36, 11, Math.PI * 1.15, Math.PI * 1.85); else { g.moveTo(-9, 27); g.lineTo(9, 27); } g.stroke(); });
  }
  const dark = (c) => S.contrast(C[c] || C.cream, "#FFFFFF") > 3.2, fit = (s, w, max) => Math.min(max, w / Math.max(0.01, S.printW(s, 1)));
  function tag(g, text, color = "red") { color = S.visible(C, color, clock.bg || "cream"); piece(g, memo("tag", () => cut([[-100, 0], [-72, -38], [96, -38], [96, 38], [-72, 38]], 21, 1.5)), color, { sh: 1.5 }); at(g, -70, 0, 0, 1, (g) => piece(g, disc(8, 3), "cream", { sh: 0 })); const px = fit(text, 140, 54); print(g, text, 16, px * 0.34, px, { color: dark(color) ? "#fff" : C.ink, a: 1 }); }
  function seal(g, text, color = "pink") { piece(g, memo("seal", () => cut(Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * TAU, r = i % 2 ? 86 : 98; return [Math.cos(a) * r, Math.sin(a) * r]; }), 3, 1)), color, { sh: 2 }); const l = S.fitLines([{ text: S.upper(text) }], { y0: -50, y1: 50, w: 138, cx: 0, kmax: 66 })[0]; if (l) word(g, l.text, { x: 0, y: l.y, size: l.k, lv: l.lv, color: dark(color) ? "white" : "ink", seed: 4, sh: 0.5 }); }
  function sign(g, text, color = "white") { piece(g, rect(196, 56, 12, 1), color, { sh: 1.2 }); const px = fit(text, 172, 34); print(g, text, 0, px * 0.34, px, { color: dark(color) ? "#fff" : color === "white" || color === "cream" ? C.indigo : C.ink, a: 1 }); }
  O.person = (g) => person(g, 0); O.tag = (g, c) => tag(g, "$", c); O.seal = (g, c) => seal(g, "$", c); O.sign = (g, c) => sign(g, "", c);
  const texted = { tag, seal, sign };
  function figure(g, it) {
    const t = clock.t;
    if (it.what === "person") person(g, it.who, it.cheer != null && t >= it.cheer ? "happy" : it.mood || "ok"); else if (texted[it.what]) texted[it.what](g, String(it.text || ""), it.color); else (O[it.what] || O.star)(g, it.color);
    if (it.tag) { const a = t - it.t - 0.2, e = it.tagOff != null ? Math.max(0, t - it.tagOff) : 0, d = (it.seed ?? 0) % 2 ? 1 : -1; if (a > 0 && e < 1) at(g, 46 + e * d * 900, 78 - e * 700 + e * e * 1300, 0.12 + Math.exp(-4 * a) * Math.cos(a * 14) * 0.6 + e * 8 * d, S.spring(a, 2.4, 0.45) * 0.72, (g) => tag(g, String(it.tag), it.tagColor || "red")); }
  }
  const IMG = {};
  /** Foto con orilla de papel crema. */
  function photo(g, name, size) { const m = IMG[name]; if (!m) return; const k = size / Math.max(m.width, m.height), w = m.width * k, h = m.height * k; piece(g, rect(Math.round(w + 26), Math.round(h + 26), 7, 2.5), "white", { sh: 1.6 }); g.drawImage(m, -w / 2, -h / 2, w, h); }
  function draw(g, it, st) { if (!st || st.s <= 0.01) return; const m = globalThis.__paperMark; if (m) return m(it.image ? "foto" : "objeto", it.image ? "foto" : it.what, it.text || it.tag || "", () => draw0(g, it, st)); draw0(g, it, st); }
  function draw0(g, it, st) { at(g, st.x, st.y, st.r, (it.image ? 1 : it.size / 200) * st.s, (g) => (it.image ? photo(g, it.image, it.size) : figure(g, it))); }
  window.PaperProps = { O, IMG, draw, photo, person, tag, seal, sign }; void hash; void print; void C;
})();
// engine.js — dibuja lo que resolvió score.js. Todo es función de t: los cuadros pueden pedirse en cualquier orden.
(() => {
  const S = window.PaperScore, { C, clamp, ease, out, inn, back, lerp, hash, jit, setTime, warm, cut, rect, disc, round, piece, at, ground, word, pop, print, unfold, plane } = window.Paper, { W, H, spring, asText, upper } = S;
  const scene = window.PAPER_SCENE, score = S.resolve(scene, window.PAPER_TIMING || {}), g = document.getElementById("c").getContext("2d"), PR = window.PaperProps;
  // Señalar: el canvas no tiene elementos, así que al preguntar se vuelve a pintar el cuadro anotando la caja de cada pieza
  let rec = null, HITS = [], SC = null;
  const track = (x, y) => { if (!rec) return; const m = g.getTransform(), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; for (const b of rec) { if (X < b[0]) b[0] = X; if (Y < b[1]) b[1] = Y; if (X > b[2]) b[2] = X; if (Y > b[3]) b[3] = Y; } };
  if (g && g.getTransform) { const P = CanvasRenderingContext2D.prototype, wrap = (k, f) => { const o = P[k]; g[k] = function (...a) { if (rec) f(...a); return o.apply(this, a); }; };
    wrap("moveTo", track); wrap("lineTo", track); wrap("quadraticCurveTo", (a, b, x, y) => { track(a, b); track(x, y); }); wrap("bezierCurveTo", (a, b, c, d, x, y) => { track(a, b); track(c, d); track(x, y); });
    wrap("arc", (x, y, r) => { track(x - r, y - r); track(x + r, y + r); }); wrap("ellipse", (x, y, a, b) => { const r = Math.max(a, b); track(x - r, y - r); track(x + r, y + r); });
    wrap("rect", (x, y, w, h) => { track(x, y); track(x + w, y + h); });
    const pathBox = (q) => { if (q && q._b && q._b[2] >= q._b[0]) { track(q._b[0], q._b[1]); track(q._b[2], q._b[1]); track(q._b[0], q._b[3]); track(q._b[2], q._b[3]); } }; wrap("fill", pathBox); wrap("stroke", pathBox); wrap("fillRect", (x, y, w, h) => { if (w < W * 0.9) { track(x, y); track(x + w, y + h); } });
    wrap("drawImage", (m, ...a) => { const [x, y, w, h] = a.length >= 8 ? a.slice(4) : a.length >= 4 ? a : [a[0], a[1], m.width, m.height]; track(x, y); track(x + w, y + h); });
    wrap("fillText", (t, x, y) => { const w = g.measureText(t).width, px = +(/([\d.]+)px/.exec(g.font) || [0, 40])[1], al = g.textAlign, x0 = al === "center" ? x - w / 2 : al === "right" || al === "end" ? x - w : x; track(x0, y - px * 0.8); track(x0 + w, y + px * 0.2); }); }
  // Cómo se llama cada pieza en español, para que al señalarla se diga «la taza» y no «pieza cup» (lo lee player.js)
  const NAME = { arrow: "la flecha", bag: "la bolsa", bell: "la campana", bill: "el billete", book: "el libro", box: "la caja", bread: "el pan", bubble: "el globo de texto", bug: "el bicho", cake: "el pastel", calendar: "el calendario", card: "la tarjeta", check: "la palomita", clock: "el reloj", coin: "la moneda", cross: "el tache", cup: "la taza", dumbbell: "la pesa", flower: "la flor", gear: "el engrane", heart: "el corazón", key: "la llave", laptop: "la laptop", letter: "el sobre", lock: "el candado", moon: "la luna", paw: "la huella", person: "la persona", phone: "el celular", plane: "el avión", receipt: "el ticket", scissors: "las tijeras", seal: "el sello", shop: "la tienda", sign: "el letrero", star: "la estrella", sun: "el sol", taco: "el taco", tag: "la etiqueta", tooth: "el diente", truck: "el camión", wrench: "la llave de tuercas",
    pile: "las dudas", grid: "los horarios", sheet: "la agenda", chat: "la conversación", checklist: "la lista", counter: "el contador", compare: "el antes y después", mark: "el papel marcado", crew: "las personas", inbox: "los avisos", stage: "el escenario", cta: "el cierre" };
  const nameOf = (kind, what, text) => kind === "personaje" ? "Nik" : kind === "logo" ? "tu logo" : kind === "foto" ? "tu foto" : kind === "texto" ? "" : kind === "pieza" ? NAME[what] || "" : (NAME[what] || "") + (text ? ` «${text}»` : "");
  const mark = (kind, what, text, fn) => { if (!rec) return fn(); const b = [Infinity, Infinity, -Infinity, -Infinity]; rec.push(b); try { fn(); } finally { rec.splice(rec.indexOf(b), 1); } const words = String(text || "").replace(/\s*\/\s*/g, " ").trim(); if (b[2] > b[0] && b[3] > b[1]) HITS.push({ kind, what, name: nameOf(kind, what, words), text: words, box: b, scene: SC }); };
  globalThis.__paperMark = mark;
  const darkBg = (c) => S.contrast(C[c] || C.cream, "#FFFFFF") > 3.2, inkOn = (c) => (darkBg(c) ? "cream" : "ink");
  const fitPrint = (s, w, max) => Math.min(max, w / Math.max(0.01, S.printW(s, 1)));
  const lines = (s, t) => s.lines.forEach((l) => mark("texto", "renglón", l.text, () => word(g, l.text, { x: l.x, y: l.y, size: l.k, lv: l.lv, color: l.color, seed: l.seed, show: pop(t, l.t, 0.028, 0.28) })));
  // renglones de papel dentro de una tarjeta: "UNO / DOS"
  function cardText(g, text, w, h, color, seed) { const p = text.split(" / "), a = S.fitLines(p.map((x) => ({ text: x })), { y0: -h / 2, y1: h / 2, w, cx: 0, kmax: 400 }); a.forEach((l, i) => word(g, l.text, { x: 0, y: l.y, size: l.k, lv: l.lv, color, seed: seed + i, gap: 0.105, sh: 0.5 })); }
  function flecks(t, t0, x, y, n = 34, v = 1000) { const d = t - t0; if (d <= 0 || d > 2.4) return; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + jit(i + 1) * 1.5, s = v * (0.45 + 0.75 * hash(i + 40)), k = (1 - Math.exp(-2.6 * d)) / 2.6, px = x + Math.cos(a) * s * k * 1.5, py = y + Math.sin(a) * s * k * 1.5 + 560 * d * d; if (py > E.b + 40 || px < E.l - 40 || px > E.r + 40) continue; at(g, px, py, t * jit(i) * 6, 1, (g) => piece(g, i % 3 ? rect(30, 18, i % 5, 1) : disc(13, i % 5, 10), ["indigo", "yellow", "pink", "teal", "orange", "lime"][i % 6], { sh: 0.6, edge: 0.5 })); } }
  // Cada tipo dibuja en el espacio de la escena (el del vertical); inBox lo lleva a su zona del formato.
  // E = las orillas del lienzo en ese espacio: lo que entra «de fuera» sale de ahí, en cualquier formato.
  const CX = 520, LY = S.layout(); let E = { l: 0, r: W, t: 0, b: H };
  const inBox = (s, fn) => { const m = s.map, was = E; E = m.E; try { if (m.k === 1 && !m.ox && !m.oy) return fn(); g.save(); g.translate(m.ox, m.oy); g.scale(m.k, m.k); try { return fn(); } finally { g.restore(); } } finally { E = was; } };

  const DRAW = {
    pile(s, t) { inBox(s, () => {
      const z = 1 + 0.06 * (t - s.t0);
      g.save(); g.translate(540, 900); g.scale(z, z);
      s.notes.forEach((n, i) => { const u = clamp((t - n.t) / 0.2); if (u <= 0) return; const big = n.text.length > 2, sz = big ? 880 : 760, r = (big ? jit(i + 3) * 0.04 : ((i * 0.9) % 1) - 0.5) + (1 - out(u)) * 0.5, nx = s.notes[i + 1], covered = nx && t > nx.t + 0.2 && nx.text.length > 2;
        at(g, jit(i) * 14, (1 - out(u)) * -260 + jit(i + 9) * 14, r, 1 + 0.7 * (1 - out(u)), (g) => { piece(g, rect(sz, sz, i + 2, 3), n.color, { seed: i, sh: 1 + 2.5 * (1 - u) }); if (covered) return; const ic = n.ink || inkOn(n.color); if (S.PROPS.includes(n.text.toLowerCase())) return at(g, 0, 0, 0, 2.6, (g) => PR.O[n.text.toLowerCase()](g, ic)); cardText(g, n.text, sz * 0.86, big ? sz * 0.72 : sz * 0.62, ic, i * 3 + 1); }); });
      g.restore(); });
    },
    title(s, t) { lines(s, t); },
    grid(s, t) {
      const n = s.cells.length, cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), cw = cols === 2 ? 400 : 272, gx = cols === 2 ? 430 : 296, gy = Math.min(218, 860 / rows), ch = Math.min(182, gy - 34), y0 = 1130 - ((rows - 1) * gy) / 2, pos = (i) => [CX + 20 + ((i % cols) - (cols - 1) / 2) * gx, y0 + Math.floor(i / cols) * gy];
      const px = Math.min(...s.cells.map((c) => fitPrint(c, cw * 0.8, 72)));
      s.cells.forEach((h, i) => { if (i === s.pick) return; const [x, y] = pos(i), u = clamp((t - s.marks.open - ((i % cols) + Math.floor(i / cols)) * 0.07) / 0.32); if (u <= 0) return; const busy = s.busy.includes(i); at(g, x, y, jit(i) * 0.035, 1, (g) => { unfold(g, cw, ch, u, busy ? "lila" : "cream", i); if (u > 0.7) { print(g, h, 0, px * 0.34, px, { a: busy ? 0.45 : 0.95 }); if (busy) piece(g, cut([[-cw * 0.34, 5], [cw * 0.34, -8], [cw * 0.34, 3], [-cw * 0.34, 16]], i, 1), "ink", { sh: 0.3 }); } }); });
      const [x, y] = pos(s.pick), u = clamp((t - s.marks.open - 0.2) / 0.32), k = spring(t - s.marks.pick, 2.4, 0.4), on = t >= s.marks.pick;
      flecks(t, s.marks.pick, x, y, 18, 760); if (u > 0) at(g, x, y, -0.05 * k, 1 + 0.3 * k, (g) => { unfold(g, cw, ch, u, on ? (s.bg === "yellow" ? "lime" : "yellow") : "cream", 4); if (u > 0.7) print(g, s.cells[s.pick], 0, px * 0.34, px, {}); });
    },
    phone(s, t) {
      const u = spring(t - s.marks.up, 1.9, 0.6), P = s.marks.press, paid = t >= P + 0.13, press = t > P - 0.02 && t < P + 0.13, x = CX + 20, y = lerp(E.b + 480, 1150, u); flecks(t, P + 0.13, x, 900, 34, 1300);
      at(g, x, y, -0.03 + 0.01 * Math.sin(t * 3), 1, (g) => {
        piece(g, round(540, 880, 66, 5), "ink", { sh: 2.4 }); piece(g, round(486, 820, 42, 6), "cream", { sh: 0.2 });
        if (s.app) print(g, s.app, 0, -286, fitPrint(s.app, 420, 54)); if (s.detail) print(g, s.detail, 0, -226, fitPrint(s.detail, 420, 36), { w: 500, color: "#4B5563" });
        if (!paid) { if (s.amount) { const a = S.fitLines([{ text: upper(s.amount) }], { y0: -170, y1: 110, w: 400, cx: 0, kmax: 190 })[0]; word(g, a.text, { x: 0, y: a.y, size: a.k, lv: a.lv, color: "indigo", seed: 3, sh: 0.5 }); } at(g, 0, 240, 0, press ? 0.93 : 1, (g) => { piece(g, round(400, 130, 40, 8), "indigo", { sh: press ? 0.3 : 1 }); print(g, s.button, 0, 18, fitPrint(s.button, 330, 54), { color: "#fff", a: 1 }); }); }
        else { const k = spring(t - P - 0.13, 2.4, 0.38); at(g, 0, -50, (1 - k) * -0.6, k * 1.4, (g) => PR.O.check(g, "green")); const d = s.done || "¡Listo!"; print(g, d, 0, 170, fitPrint(d, 420, 64)); }
      });
      if (t > P - 0.42 && t < P + 0.36) { const p = t < P ? out((t - P + 0.42) / 0.38) : 1 - inn((t - P - 0.13) / 0.23); at(g, lerp(E.r + 180, x + 70, p), lerp(E.b - 40, y + 420, p) + (press ? 12 : 0), -0.5, 1, (g) => piece(g, round(88, 340, 44, 9), "orange", { sh: 2 })); }
      s.tags.forEach((q, i) => { const d = t - q.t; if (d <= 0) return; at(g, i ? 660 : 330, i ? 1510 : 1370, (i ? 0.05 : -0.07) + Math.exp(-5 * d) * Math.cos(d * 17) * 0.4, spring(d, 2.2, 0.45), (g) => { piece(g, cut([[-285, 0], [-225, -78], [285, -78], [285, 78], [-225, 78]], 21 + i, 2), q.color, { sh: 1.6, seed: i }); at(g, -218, 0, 0, 1, (g) => piece(g, disc(15, i + 2), "ink", { sh: 0, edge: 0 })); const a = S.fitLines([{ text: q.text }], { y0: -44, y1: 44, w: 430, cx: 34, kmax: 84 })[0]; word(g, a.text, { x: 34, y: a.y, size: a.k, lv: a.lv, color: inkOn(q.color), seed: i + 5, sh: 0.4, wob: 0.7 }); }); });
    },
    sheet(s, t) {
      const n = s.rows.length, L = s.marks.land, u = spring(t - s.marks.up, 1.8, 0.62), hit = t > L ? Math.exp(-(t - L) * 9) * 14 : 0, rh = 640 / n, ry = (i) => -170 + rh * (i + 0.5), cy = lerp(E.b + 580, 1170, u) + hit; flecks(t, L, CX, 880, 34, 1300);
      at(g, CX + 20, cy, 0.01, 1, (g) => { piece(g, rect(880, 840, 7, 3), "white", { sh: 2.2 }); at(g, 0, -345, 0, 1, (g) => { const hc = s.bg === "indigo" ? "pink" : "indigo"; piece(g, rect(880, 150, 8, 2.5), hc, { sh: 0.6 }); const h = s.header || ""; print(g, h, 0, 24, fitPrint(h, 760, 70), { color: "#fff", a: 1 }); }); s.rows.forEach((r, i) => { print(g, r, -400, ry(i) + 16, fitPrint(r, 220, 46), { align: "left", w: 500, color: "#4B5563" }); if (i) at(g, 0, ry(i) - rh / 2, 0, 1, (g) => piece(g, rect(820, 4, i + 3, 0.6), "lila", { sh: 0, edge: 0 })); }); });
      const a = clamp((t - L + 0.95) / 0.6), o = clamp((t - L + 0.36) / 0.26), f = inn((t - L + 0.16) / 0.16), tx = CX + 120, fy = 1170 + ry(s.row), x = a < 1 ? lerp(E.l - 220, tx, ease(a)) : tx, card = s.card || {}, cc = card.color || (s.bg === "pink" ? "indigo" : "pink");
      if (a > 0 && o <= 0) at(g, x, 860 - Math.sin(a * Math.PI) * 200, lerp(-0.6, 0.7, a), 1.5, (g) => plane(g, cc));
      if (o > 0) at(g, tx, lerp(860, fy, f) + hit, lerp(0.3, -0.02, Math.max(f, o * 0.5)), 1 + 0.12 * (1 - f), (g) => { const ch = Math.min(176, rh - 18); unfold(g, 600, ch, o, cc, 12); if (o > 0.75) { const tc = inkOn(cc) === "cream" ? "#fff" : C.ink, nt = card.note || ""; print(g, card.title || "", -268, nt ? -6 : 18, fitPrint(card.title || "", 450, 52), { align: "left", color: tc, a: 1 }); if (nt) print(g, nt, -268, 50, fitPrint(nt, 450, 38), { align: "left", w: 500, color: tc, a: 1 }); at(g, 246, 0, 0, 0.34, (g) => PR.O.check(g, "green")); } });
    },
    chat(s, t) {
      const pad = 46, PX = 62, LH = 74, MW = 730, R = s.messages.map((m) => { const out = []; let cur = ""; for (const w of m.text.split(" ")) { if (S.printW((cur + " " + w).trim(), PX) > MW - pad * 2 && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim(); } out.push(cur); const w = Math.max(...out.map((q) => S.printW(q, PX))) + pad * 2 + 8; return { rows: out, w: Math.max(170, w), h: out.length * LH + pad * 1.5 }; });
      const all = R.reduce((a, r) => a + r.h + 34, -34); let y = Math.max(690, 1120 - all / 2); const ys = R.map((r) => { const a = y; y += r.h + 34; return a; }), over = (k) => Math.max(0, ys[k] + R[k].h - 1570); let scroll = 0; s.messages.forEach((m, i) => { if (t > m.t) scroll = lerp(scroll, over(i), out((t - m.t) / 0.3)); });
      s.messages.forEach((m, i) => { const d = t - m.t; if (d <= 0) return; const me = m.from === "me" || m.from === "yo", c = me ? "lime" : "white", r = R[i], x = me ? 940 - r.w / 2 : 100 + r.w / 2, yy = ys[i] - scroll + r.h / 2, k = spring(d, 2.4, 0.5); if (yy - r.h / 2 < 600) return;
        at(g, x, yy + (1 - k) * 60, (me ? 0.012 : -0.012) + (1 - clamp(k)) * (me ? 0.2 : -0.2), k, (g) => { piece(g, cut(me ? [[r.w / 2 - 60, r.h / 2 - 14], [r.w / 2 - 12, r.h / 2 - 34], [r.w / 2 + 26, r.h / 2 + 22]] : [[-r.w / 2 + 60, r.h / 2 - 14], [-r.w / 2 + 12, r.h / 2 - 34], [-r.w / 2 - 26, r.h / 2 + 22]], i + 3, 1), c, { sh: 0.8 }); piece(g, round(Math.round(r.w), Math.round(r.h), 38, i + 4), c, { sh: 1.3, seed: i }); r.rows.forEach((q, j) => print(g, q, -r.w / 2 + pad, -r.h / 2 + pad * 0.75 + 56 + j * LH, PX, { align: "left", w: 600 })); }); });
    },
    checklist(s, t) {
      const n = s.items.length, gap = Math.min(235, 900 / n), y0 = 1130 - ((n - 1) * gap) / 2;
      s.items.forEach((m, i) => { const d = t - m.t; if (d <= 0) return; const k = spring(d, 2, 0.58), side = i % 2 ? 1 : -1, j = t - m.stamp, sq = j > 0 ? Math.exp(-j * 9) * 8 : 0; at(g, lerp(side < 0 ? E.l - 780 : E.r + 740, CX, k), y0 + i * gap + sq, jit(i + 4) * 0.02 + (1 - k) * side * 0.2, 1, (g) => { piece(g, rect(840, Math.round(gap - 40), i + 5, 3), "cream", { sh: 1.5, seed: i }); piece(g, rect(1, 1, 1, 0), "cream", { sh: 0, edge: 0 }); at(g, -330, 0, 0, 1, (g) => piece(g, round(112, 112, 24, i + 3), "white", { sh: 0.4 })); if (j > 0) { const q = spring(j, 2.6, 0.38); at(g, -330, 0, (1 - q) * -0.8, q * 0.74, (g) => PR.O.check(g, "green")); } print(g, m.text, -235, 22, fitPrint(m.text, 610, 66), { align: "left" }); }); });
    },
    counter(s, t) {
      const u = clamp((t - s.marks.from) / (s.marks.to - s.marks.from)), e = 1 - Math.pow(1 - u, 2.4), v = lerp(Number(s.from) || 0, Number(s.to), e), dec = Number.isInteger(Number(s.to)) ? 0 : 1, txt = upper((s.prefix || "") + v.toLocaleString("en-US", { maximumFractionDigits: dec, minimumFractionDigits: dec }) + (s.suffix || "")), full = upper((s.prefix || "") + Number(s.to).toLocaleString("en-US", { maximumFractionDigits: dec, minimumFractionDigits: dec }) + (s.suffix || ""));
      const n = 6, bw = 124; for (let i = 0; i < n; i++) { const b = clamp(e * (n + 1) - i), h = Math.round((130 + (i / (n - 1)) ** 1.5 * 470) * out(b)); if (h > 12) piece(g, cut([[CX - 400 + i * 138, 1600 - h], [CX - 400 + i * 138 + bw, 1600 - h + jit(i) * 5], [CX - 400 + i * 138 + bw, 1600], [CX - 400 + i * 138, 1600]], i + 4, 2.5), ["teal", "lime", "orange", "pink", "indigo", "yellow"].filter((c) => c !== s.bg)[i % 5], { seed: i, sh: 1.4 }); }
      piece(g, rect(900, 22, 5, 2), "ink", { sh: 0 }); at(g, CX + 5, 1604, 0, 1, (g) => piece(g, rect(880, 20, 5, 2), "ink", { sh: 0.6 }));
      const a = S.fitLines([{ text: full }], { y0: 690, y1: 900, w: 620, cx: 400, kmax: 260 })[0], land = t - s.marks.to, k = land > 0 ? 1 + 0.16 * Math.exp(-land * 5) * Math.cos(land * 16) : 1; at(g, 400, a.y, -0.03, k, (g) => word(g, txt, { x: 0, y: 0, size: a.k, lv: a.lv, color: inkOn(s.bg), seed: 9, wob: 0.6 }));
      if (s.label) print(g, s.label, 400, a.y + 76, fitPrint(s.label, 620, 50), { color: darkBg(s.bg) ? C.cream : C.ink, w: 600 }); flecks(t, s.marks.to, 820, 960, 30, 900);
    },
    compare(s, t) {
      const card = (q, d, x, y, r, c, sd, bad) => { if (d <= 0) return; const k = out(d / 0.2); at(g, x, y + (1 - k) * -420, r + (1 - k) * 0.4, 1 + (1 - k) * 0.5, (g) => { piece(g, rect(780, 640, sd, 3), c, { sh: 1.4 + (1 - k) * 3, seed: sd }); if (q.what) at(g, 0, -150, Math.sin(t * 2) * 0.04, 1.35, (g) => PR.O[q.what](g, q.color || (bad ? "red" : "yellow"))); g.save(); g.translate(0, q.what ? 145 : 0); cardText(g, upper(asText(q)), 650, q.what ? 220 : 430, inkOn(c), sd); g.restore(); }); };
      const A = t - s.marks.after, push = A > 0.15 ? out((A - 0.15) / 0.25) : 0; card(s.before, t - s.marks.before, CX - 20 * push, 1060 - 40 * push, -0.045 - 0.07 * push, s.before.bg || (s.bg === "cream" ? "lila" : "cream"), 6, true);
      if (A > 0) { card(s.after, A, CX + 50, 1210, 0.035, s.after.bg || (s.bg === "lime" ? "yellow" : "lime"), 9, false); flecks(t, s.marks.after + 0.18, CX + 40, 1000, 34, 1000); }
    },
    mark(s, t) { // un papel del negocio y el dato que duele, encerrado en rojo
      const m = t - s.marks.mark, k = spring(t - s.marks.up, 2, 0.5), sh = m > 0 ? Math.exp(-m * 9) * Math.cos(m * 46) * 16 : 0; at(g, CX + 20 + sh, lerp(E.b + 480, 1120, k), -0.045 + sh * 0.002, 1 + 0.16 * ease((t - s.marks.mark + 0.5) / 0.5), (g) => {
        const top = s.bg === "brown" ? "indigo" : "brown", px = fitPrint(s.title, 440, 92); piece(g, rect(800, 500, 11, 3), "white", { sh: 2.6 }); at(g, 0, -226, 0, 1, (g) => piece(g, rect(800, 50, 12, 2), top, { sh: 0.3 })); at(g, -270, -70, Math.sin(t * 2) * 0.04, 0.9, (g) => PR.O[s.icon || "shop"](g, s.iconColor || "orange")); print(g, s.title, -140, -62, px, { align: "left" }); if (s.detail) print(g, s.detail, -136, 2, fitPrint(s.detail, 500, 40), { align: "left", w: 500, color: "#6B7280" });
        print(g, s.text, 0, 146, fitPrint(s.text, 620, 64), { w: 600 }); const u = clamp(m / 0.3); if (u > 0) { g.strokeStyle = C.red; g.lineWidth = 13; g.lineCap = "round"; g.beginPath(); for (let i = 0; i <= Math.floor(64 * u); i++) { const a = -2.5 + (i / 64) * 7.6; g.lineTo(Math.cos(a) * (352 + i * 0.35), 126 + Math.sin(a) * (70 + i * 0.25)); } g.stroke(); } });
    },
    crew(s, t) { // gente con etiqueta; el total se suma, o cae un sello y barre las etiquetas
      const n = s.n, two = n > 3, L = s.marks.seal, hit = s.seal ? t - L : -1, up = two ? Math.ceil(n / 2) : n, sc = two ? 1.5 : 1.7, pos = (i) => { const row = i < up ? 0 : 1, c = row ? n - up : up, j = row ? i - up : i; return [CX + (j - (c - 1) / 2) * (two ? 300 : 320), two ? 850 + row * 385 + (c === 3 && j === 1 && !row ? -36 : 0) : 1060]; };
      if (hit > 0) flecks(t, L, 540, 1300, 46, 1500);
      for (let i = 0; i < n; i++) { const d = t - s.in[i]; if (d <= 0) continue; const [x, y] = pos(i), k = s.seen ? 1 : spring(d, 2.2, 0.46), u = clamp((hit - i * 0.05) / 0.42), k2 = Math.min(1.25, 5.4 / n), px = lerp(x, CX + (i - (n - 1) / 2) * Math.min(176, 860 / n), ease(u)), py = lerp(lerp(y + 90, y, k), 890 + (i % 2) * 22, u) - Math.sin(u * Math.PI) * 120, hop = u >= 1 ? -Math.abs(Math.sin((hit - 0.5) * 7 + i * 0.7)) * 26 : 0;
        PR.draw(g, { what: "person", who: i, mood: hit > 0 ? "happy" : s.tag ? "sad" : "ok", tag: s.tag, t: s.in[i], tagOff: s.seal ? L : null, seed: i, size: 200 }, { x: px, y: py + hop, r: Math.sin(u * 6.28) * 0.12, s: lerp(sc, k2, u) * Math.max(0.01, k) }); }
      if (s.seal) { const d = hit + 0.16; if (d > 0) { const q = inn(d / 0.16); at(g, CX + 20, 1330, 0.1 - (1 - q) * 0.9, (hit > 0 ? 1 + Math.exp(-hit * 9) * Math.cos(hit * 46) * 0.06 : lerp(3.2, 1, q)) * 2.85, (g) => PR.seal(g, s.seal, S.visible(C, s.sealColor || (s.bg === "pink" ? "indigo" : "pink"), s.bg))); } }
      else if (s.total) { const c = s.in.filter((q) => t > q).length; if (c) { const v = Math.round((s.total.to * c) / n), q = s.seen ? 1 : spring(t - s.in[c - 1], 2.6, 0.4); at(g, CX + 10, 1570, -0.03, 0.84 + 0.16 * q, (g) => { piece(g, rect(760, 180, 31, 3), C[s.bg] === C.yellow ? "white" : "yellow", { sh: 2 }); const str = `${s.total.prefix || ""}${v.toLocaleString("es-MX")}`, sf = s.total.suffix || "", l = S.fitLines([{ text: upper(str) }], { y0: -62, y1: 62, w: sf ? 360 : 640, cx: sf ? -150 : 0, kmax: 110 })[0]; word(g, l.text, { x: l.x, y: l.y, size: l.k, lv: l.lv, color: "ink", seed: 9, sh: 0.5 }); if (sf) print(g, sf, 200, 24, fitPrint(sf, 280, 74)); }); } }
    },
    inbox(s, t) { // un sobre vuela y cae en el teléfono como aviso nuevo
      const L = s.marks.land, land = t - L, up = spring(t - s.marks.up, 2, 0.6), buzz = land > 0 && land < 0.5 ? Math.sin(land * 90) * 9 : 0, x = CX + 10; flecks(t, L, x, 960, 26, 1100);
      at(g, x + buzz, lerp(E.b + 580, 1200, up), -0.03 + buzz * 0.001, 1, (g) => { piece(g, round(640, 1000, 78, 5), "ink", { sh: 2.6 }); piece(g, round(580, 936, 52, 6), "white", { sh: 0.2 }); const h = s.app || "Recibidos"; print(g, h, -240, -362, fitPrint(h, 460, 64), { align: "left" }); const push = out(land / 0.3) * 190;
        s.rows.forEach((r, i) => { const y = -232 + i * 190 + push; if (y > 380) return; at(g, -205, y, 0, 1, (g) => piece(g, disc(46, i + 3), ["orange", "lila", "lime"][i], { sh: 0.3 })); print(g, r.title || "", -135, y - 4, fitPrint(r.title || "", 360, 42), { align: "left" }); print(g, r.note || "", -135, y + 42, fitPrint(r.note || "", 370, 34), { align: "left", w: 500, color: "#6B7280" }); });
        if (land > 0) at(g, 0, -226, 0, spring(land, 2.4, 0.46), (g) => { const c = s.new.color || "yellow", q = darkBg(c) ? "#fff" : C.ink; piece(g, round(548, 172, 30, 8), c, { sh: 1.1 }); at(g, -205, 0, 0, 0.5, (g) => PR.O[S.PROPS.includes(s.new.icon) ? s.new.icon : "letter"](g, "pink")); print(g, s.new.title, -135, -8, fitPrint(s.new.title, 370, 44), { align: "left", color: q }); print(g, s.new.note || "", -135, 44, fitPrint(s.new.note || "", 370, 34), { align: "left", w: 500, color: q }); }); });
      const u = clamp((t - L + 0.85) / 0.85); if (u < 1 && t > L - 0.85) at(g, lerp(E.l - 160, x, ease(u)), lerp(1500, 970, u) - Math.sin(u * Math.PI) * 300, lerp(-0.5, 0.05, u) + Math.sin(u * 9) * 0.15, lerp(2.6, 1, u), (g) => PR.O[S.PROPS.includes(s.new.icon) ? s.new.icon : "letter"](g, "pink"));
    },
    stage(s, t) { const q = s.items.map((it) => [it, S.itemState(it, t)]); const far = ([it]) => s.split || it.back || (it.in === "drop" && t - it.t < 0.24); inBox(s, () => q.filter(far).forEach(([it, st]) => PR.draw(g, it, st))); lines(s, t); inBox(s, () => q.filter((x) => !far(x)).forEach(([it, st]) => PR.draw(g, it, st))); },
    cta(s, t) {
      inBox(s, () => flecks(t, s.marks.label, 540, 1020, 46, 1500)); lines(s, t); inBox(s, () => { for (let i = 0; i < (s.n || 0); i++) { const q = t - s.t0 - 0.3 - i * 0.07, hop = Math.abs(Math.sin(t * 6 + i * 0.8)) * 26; if (q > 0) PR.draw(g, { what: "person", who: i, mood: "happy", size: 200 }, { x: CX + 20 + (i - (s.n - 1) / 2) * (860 / s.n), y: lerp(E.b + 280, 1330, spring(q, 2, 0.55)) - hop, r: (i - (s.n - 1) / 2) * 0.03, s: Math.min(1.6, 6.4 / s.n) }); } const d = t - s.marks.label, url = s.url || scene.url || ""; 
      if (d > 0) at(g, 540, 985, -0.022 + Math.exp(-4 * d) * Math.cos(d * 12) * 0.22 + Math.sin(t * 1.9) * 0.008, spring(d, 2.1, 0.45), (g) => { piece(g, rect(840, 200, 33, 3), "white", { sh: 2.2 }); const px = fitPrint(url, 740, 96); print(g, url, 0, px * 0.34, px, { color: S.contrast(C.indigo, "#FFFFFF") > 3 ? C.indigo : C.ink, a: 1 }); }); });
    },
  };
  function drawScene(s, t) {
    const k = S.COLORS[s.bg] || C[s.bg] ? s.bg : "cream"; window.Paper.clock.bg = k; ground(g, k, s.i);
    if (s.type === "cta" || s.type === "title") { const a = t * 0.05, c = s.bg; g.save(); g.translate(LY.rays[0], LY.rays[1]); g.rotate(a); g.globalAlpha = 0.1; g.fillStyle = darkBg(c) ? "#fff" : "#2a1a06"; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-190, -1700); g.lineTo(190, -1700); g.fill(); } g.restore(); }
    // renglones y escena; stage y cta acomodan los suyos. En dos columnas los renglones van al último (encima)
    const own = s.type === "stage" || s.type === "cta" || s.type === "pile", late = s.split && !own;
    if (!own && !late) lines(s, t);
    if (s.type !== "title") mark("pieza", s.type, "", () => (own ? DRAW[s.type](s, t) : inBox(s, () => DRAW[s.type](s, t))));
    if (s.propItem) inBox(s, () => PR.draw(g, s.propItem, S.itemState(s.propItem, t)));
    if (late) lines(s, t);
    if (s.g) mark("personaje", "Nik", "", () => inBox(s, () => NIK.draw(g, s.g, t)));
  }
  // cortinas: hojas de papel que tapan la escena; la última trae el color de la que sigue
  const sheets = (next) => { const a = (scene.brand ? ["accent", "brand", "dark", "soft"] : ["pink", "teal", "indigo", "yellow"]).filter((c) => C[c] !== C[next]); return [a[0], a[1] || a[0]]; };
  function cover(kind, u, next, sd) {
    const cs = sheets(next); if (u <= 0) return;
    if (kind === "bars") { const n = 5, w = W / n; [cs, [next]].forEach((set, p) => { for (let i = 0; i < n; i++) { const q = out((u - p * 0.3 - i * 0.07) / 0.42); if (q <= 0) continue; const y = lerp(H + 60, -60, q); piece(g, cut([[i * w - 10, y], [(i + 1) * w + 10, y + 14 * jit(i)], [(i + 1) * w + 10, H + 60], [i * w - 10, H + 60]], i + 60, 2), set[i % set.length], { seed: i, sh: 1.6 }); } }); }
    if (kind === "slabs") [...cs, next].forEach((c, i) => { const q = out((u - i * 0.22) / 0.54); if (q <= 0) return; const y = lerp(H + 300, -300, q), d = sd % 2 ? 110 : -110; piece(g, cut([[-60, y + d], [W + 60, y - d], [W + 60, H + 500], [-60, H + 500]], i + 40, 3), c, { seed: i + 20, sh: 2 }); });
    if (kind === "drop") [cs[0], next].forEach((c, i) => { const q = inn((u - i * 0.25) / 0.7); if (q <= 0) return; const y = lerp(-H - 200, 0, q); at(g, W / 2, y + H / 2, (1 - q) * (i ? -0.12 : 0.1), 1, (g) => piece(g, rect(W + 160, H + 160, i + 44, 4), c, { seed: i + 9, sh: 2.5 })); });
    if (kind === "petals") [0, 1, 2, 3].forEach((i) => { const q = out(u / 0.95), R = 1500; g.save(); g.translate(W / 2, H / 2); g.rotate((i * Math.PI) / 2 + Math.PI / 4); g.translate(0, -lerp(R * 1.1, -6, q)); piece(g, cut([[0, 14], [R, -R], [R, -R * 2], [-R, -R * 2], [-R, -R]], i + 80, 3, 140), i % 2 ? next : next + "-d", { seed: i, sh: 3 }); g.restore(); });
  }
  function uncover(kind, u, c) { if (kind !== "petals" || u >= 1) return; const o = inn(u), R = 1500; [0, 1, 2, 3].forEach((i) => { g.save(); g.translate(W / 2, H / 2); g.rotate((i * Math.PI) / 2 + Math.PI / 4); g.translate(0, 6 - o * R * 1.2); piece(g, cut([[0, 14], [R, -R], [R, -R * 2], [-R, -R * 2], [-R, -R]], i + 80, 3, 140), i % 2 ? c : c + "-d", { seed: i, sh: 3 }); g.restore(); }); }
  // logo de la marca: chico y quieto arriba en todo el video; en el cierre crece
  function logo(s, t) { const m = scene.brand && PR.IMG[scene.brand.image]; if (!m) return; const o = LY.logo, k = Math.min(o.w / m.width, o.h / m.height), w = m.width * k, h = m.height * k, u = s.type === "cta" ? spring(t - s.t0 - 0.05, 1.8, 0.6) : 0; at(g, o.x, lerp(o.y, o.cta, u), 0, 1 + o.grow * u, (g) => { g.save(); g.shadowColor = "rgba(30,29,28,.8)"; for (const [b, y] of [[22, 2], [5, 2]]) { g.shadowBlur = b; g.shadowOffsetY = y; g.drawImage(whiteLogo(m), -w / 2, -h / 2, w, h); } g.restore(); }); }
  // blanco y sin tarjeta (Brendi, 16-dic-2026): el logo teñido de blanco, con sombra suave para los fondos claros
  let white = null;
  function whiteLogo(m) { if (white) return white; white = document.createElement("canvas"); white.width = m.width * 6; white.height = m.height * 6; const c = white.getContext("2d"); c.drawImage(m, 0, 0, white.width, white.height); c.globalCompositeOperation = "source-in"; c.fillStyle = "#FFFFFF"; c.fillRect(0, 0, white.width, white.height); return white; }
  // Nik sólo se arma si alguna escena lo pide
  const NIK = score.scenes.some((s) => s.g) ? window.PaperNik(H) : null;
  function frame(T) {
    const t = Math.floor(clamp(T, 0, score.seconds - 0.001) * S.DRAW + 0.001) / S.DRAW, R = score.scenes; let i = R.findIndex((s) => t < s.t1 - 1e-6); if (i < 0) i = R.length - 1; const s = R[i];
    setTime(t); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const z = 1 + 0.02 * ((t - s.t0) / s.seconds); g.setTransform(z, 0, 0, z, (W / 2) * (1 - z), LY.zoom * (1 - z)); drawScene(s, t); g.setTransform(1, 0, 0, 1, 0, 0);
    if (i && R[i - 1].cover === "petals") uncover("petals", (t - s.t0) / 0.5, s.bg);
    if (s.cover) cover(s.cover, (t - (s.t1 - S.COVER)) / (S.COVER - 1 / S.DRAW), R[i + 1].bg, i);
    mark("logo", "logo", "", () => logo(s, t));
  }
  let want = 0, shown = -1, ok = false; const go = () => { const n = Math.floor(want * S.DRAW + 0.001); if (ok && n !== shown) { frame(want); shown = n; } };
  const ready = (async () => { warm(); const names = new Set(); JSON.stringify(scene, (k, v) => { if (k === "image" && typeof v === "string") names.add(v); return v; }); await Promise.all([NIK && NIK.ready, document.fonts.load("700 50px Outfit"), document.fonts.load("500 50px Outfit"), ...[...names].map(async (n) => { const m = new Image(); m.src = (window.PAPER_IMAGES || {})[n] || "assets/" + n; await m.decode(); PR.IMG[n] = m; })]); ok = true; go(); })();
  ((window.__hf ??= {}).buildReady ??= {}).paper = ready;
  window.addEventListener("hf-seek", (e) => { want = e.detail.time; go(); e.detail.waitUntil?.(ready); });
  const tl = gsap.timeline({ paused: true }), k = { t: 0 }; tl.to(k, { t: score.seconds, duration: score.seconds, ease: "none", onUpdate: () => { want = k.t; go(); } }, 0);
  // hoja de cuadros: con window.PAPER_SHEET = [segundos] la página pinta una sola imagen con todos, para revisar de un vistazo
  if (window.PAPER_SHEET) ready.then(() => { const T = window.PAPER_SHEET, cols = T.length > 12 ? 5 : 4, w = W / cols, h = (w * H) / W, o = document.createElement("canvas"), q = o.getContext("2d"); o.width = W; o.height = H; q.fillStyle = "#fff"; q.fillRect(0, 0, W, H); T.forEach((t, i) => { frame(t); const x = (i % cols) * w, y = Math.floor(i / cols) * h; q.drawImage(g.canvas, x + 3, y + 3, w - 6, h - 6); q.fillStyle = "#000"; q.fillRect(x + 3, y + 3, 74, 30); q.fillStyle = "#fff"; q.font = "600 22px Outfit"; q.fillText(t.toFixed(1) + " s", x + 10, y + 26); }); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(o, 0, 0); ok = false; });
  // Qué hay en el cuadro de ahora, de lo más chico a lo más grande, con cajas en fracciones del cuadro (para player.js)
  window.__hits = () => { const T = want, R = score.scenes, i = Math.max(0, R.findIndex((s) => T < s.t1 - 1e-6)), s = R[i >= 0 ? i : R.length - 1]; SC = { n: s.i + 1, type: s.type }; HITS = []; rec = []; try { frame(T); } finally { rec = null; }
    return HITS.map((h) => ({ ...h, rect: [h.box[0] / W, h.box[1] / H, (h.box[2] - h.box[0]) / W, (h.box[3] - h.box[1]) / H] })).filter((h) => h.rect[2] > 0.01 && h.rect[3] > 0.005).sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]); };
  (window.__timelines ??= {}).main = tl; window.__paper = { score, frame };
})();
}

// puntos · motor. No se edita. Todo es función pura del tiempo: draw(t) pinta el cuadro exacto, sin relojes propios.
// Lenguaje: imagen principal hecha de puntos (trama Bayer fija), un color plano por escena, sans gruesa + serif itálica,
// interfaz que se arma sola, sello y cortinillas redondas que nacen de un punto.
(function (G) {
  "use strict";
  const BEAT = .5, CUR = .5, HOLD = 2.5, CELL = 5, X0 = 62, ROOM = 956, FPS = 30;
  const D = G.FILM_DATA || {}, FILES = D.files || [], VOICE = D.voice || {}, PLATES = D.plates || {};
  const problems = [], warnings = [], cues = [], scenes = [], images = new Set(); let BRAND = "", total = 0;
  const fail = (s, m) => problems.push(`escena "${s.id}": ${m}`), warn = (s, m) => warnings.push(`escena "${s.id}": ${m}`);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const out = (x) => 1 - Math.pow(1 - cl(x), 4), inn = (x) => Math.pow(cl(x), 3), io = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const back = (u, s = 1.7) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2));
  // resorte amortiguado: pasa de largo y se acomoda (f = vueltas por segundo, z = freno)
  const sp = (t, f = 2.2, z = .5) => { if (t <= 0) return 0; const w = 6.2832 * f, d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)], list = (x) => (x == null ? [] : [].concat(x)), last = (a) => a[a.length - 1];
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), r1 = (n) => Math.round(n * 10) / 10, p2 = (n) => String(n).padStart(2, "0");
  const plain = (s) => String(s).replace(/\*/g, ""), norm = (w) => String(w).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

  // ── Colores ──
  const C = { paper: "#fdfdfd", ink: "#141416", main: "#5a4df2", soft: "#b3acff", night: "#0b0b10", mist: "#f3f3f6", gray: "#77777f", line: "#e4e4e9" };
  const KEYS = ["paper", "ink", "main", "soft", "night", "mist"];
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => "#" + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], k)).toString(16).padStart(2, "0")).join("");
  const lum = (c) => { const [r, g, b] = hex(c).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  G.colors = (o) => { for (const [k, v] of Object.entries(o || {})) { if (!KEYS.includes(k)) problems.push(`colors: «${k}» no existe; hay ${KEYS.join(", ")}`); else if (!/^#[0-9a-f]{6}$/i.test(v)) problems.push(`color ${k}: «${v}» debe ser #rrggbb`); else C[k] = v; } return C; };
  G.brand = (s) => { BRAND = String(s || "").trim(); if (BRAND.length > 18) problems.push(`brand: «${BRAND}» es muy largo (máximo 18 letras)`); };
  const bgOf = (s, v, def) => { if (v == null) return C[def]; if (KEYS.includes(v) && v !== "ink") return C[v]; if (/^#[0-9a-f]{6}$/i.test(v)) return v; fail(s, 'bg: "paper", "main", "soft", "night", "mist" o un #rrggbb'); return C[def]; };
  // texto, acento y botón que se leen sobre ese fondo
  const theme = (bg) => { const dark = contrast(bg, "#ffffff") > contrast(bg, C.ink), fg = dark ? "#ffffff" : C.ink, acc = (dark ? [C.soft, mix(C.soft, "#ffffff", .5), "#ffffff"] : [C.main, C.ink]).find((c) => contrast(c, bg) >= 2.6) || fg;
    const btn = contrast(C.main, bg) >= 1.7 ? C.main : fg; return { bg, dark, fg, acc, btn, btnFg: contrast(btn, "#ffffff") >= 3 ? "#ffffff" : C.ink, sub: dark ? "rgba(255,255,255,.6)" : C.gray, card: C.paper, edge: contrast(bg, C.paper) < 1.25 ? C.line : "transparent" }; };

  // ── Iconos: lienzo 100×100, sólo líneas ──
  const I = {
    search: '<circle cx="42" cy="42" r="26"/><path d="M62 62L84 84"/>', doc: '<path d="M26 12H60L78 30V88H26Z"/><path d="M40 48H64M40 66H64"/>',
    calendar: '<rect x="14" y="22" width="72" height="64" rx="10"/><path d="M14 44H86M34 12V30M66 12V30"/>', clock: '<circle cx="50" cy="50" r="37"/><path d="M50 28V50L65 60"/>',
    cake: '<path d="M16 86V56Q16 46 26 46H74Q84 46 84 56V86Z"/><path d="M16 64Q27 76 39 64Q50 76 61 64Q73 76 84 64"/><path d="M50 46V28"/><path d="M50 18V16"/><path d="M8 86H92"/>',
    gift: '<rect x="16" y="46" width="68" height="40" rx="5"/><path d="M10 30H90V46H10ZM50 30V86"/><path d="M50 30Q28 28 32 16Q42 8 50 30Q58 8 68 16Q72 28 50 30"/>',
    heart: '<path d="M50 84Q12 58 14 36Q18 16 36 18Q46 20 50 32Q54 20 64 18Q82 16 86 36Q88 58 50 84Z"/>', star: '<path d="M50 12L61 38L89 40L67 58L74 86L50 71L26 86L33 58L11 40L39 38Z"/>',
    chat: '<path d="M14 18H86V68H46L28 86V68H14Z"/><path d="M34 43H34.1M50 43H50.1M66 43H66.1"/>', phone: '<rect x="28" y="8" width="44" height="84" rx="10"/><path d="M45 78H55"/>',
    camera: '<path d="M10 30H30L38 18H62L70 30H90V82H10Z"/><circle cx="50" cy="55" r="15"/>', store: '<path d="M18 46V88H82V46"/><path d="M10 40L20 14H80L90 40Q80 54 70 40Q60 54 50 40Q40 54 30 40Q20 54 10 40Z"/><path d="M42 88V64H58V88"/>',
    truck: '<path d="M8 26H58V70H8ZM58 42H78L92 56V70H58"/><circle cx="26" cy="74" r="9" /><circle cx="74" cy="74" r="9" />', cart: '<path d="M8 16H22L34 62H76L86 30H27"/><circle cx="40" cy="80" r="5"/><circle cx="70" cy="80" r="5"/>',
    money: '<rect x="10" y="26" width="80" height="48" rx="8"/><circle cx="50" cy="50" r="11"/>', pin: '<path d="M50 90Q20 56 20 40A30 30 0 0 1 80 40Q80 56 50 90Z"/><circle cx="50" cy="40" r="10"/>',
    cup: '<path d="M16 34H70V62Q70 84 48 84H38Q16 84 16 62Z"/><path d="M70 42H78Q90 42 88 54Q86 66 70 64M34 10V20M52 10V20"/>', bag: '<path d="M18 34H82L88 88H12Z"/><path d="M34 46V28Q34 12 50 12Q66 12 66 28V46"/>',
    house: '<path d="M10 50L50 14L90 50"/><path d="M22 42V86H78V42"/><path d="M42 86V62H58V86"/>', people: '<circle cx="36" cy="32" r="15"/><path d="M8 84Q8 56 36 56Q64 56 64 84"/><path d="M66 18Q82 22 80 36Q78 46 68 47M76 60Q92 66 92 84"/>',
    check: '<path d="M18 54L40 76L84 26"/>', bell: '<path d="M22 70V46Q22 20 50 20Q78 20 78 46V70L88 78H12Z"/><path d="M42 90H58"/>', mail: '<rect x="10" y="22" width="80" height="56" rx="9"/><path d="M14 30L50 56L86 30"/>',
    mic: '<rect x="36" y="10" width="28" height="48" rx="14"/><path d="M20 48Q20 74 50 74Q80 74 80 48M50 74V90"/>', chart: '<path d="M14 88H88M26 74V52M48 74V30M70 74V14"/>',
    lock: '<rect x="18" y="44" width="64" height="44" rx="9"/><path d="M32 44V30Q32 12 50 12Q68 12 68 30V44"/>', play: '<path d="M28 16L82 50L28 84Z"/>', bolt: '<path d="M56 8L20 56H48L42 92L80 42H52Z"/>',
    paw: '<circle cx="24" cy="44" r="8"/><circle cx="42" cy="26" r="8"/><circle cx="62" cy="26" r="8"/><circle cx="78" cy="44" r="8"/><path d="M51 48Q76 68 66 82Q51 74 36 82Q26 68 51 48Z"/>',
    scissors: '<circle cx="26" cy="76" r="12"/><circle cx="74" cy="76" r="12"/><path d="M33 66L70 14M67 66L30 14"/>', tree: '<path d="M50 10L72 40H60L80 70H20L40 40H28Z"/><path d="M50 70V90"/>',
  };
  G.icons = (o) => Object.assign(I, o);
  const svg = (k, c, w = 8) => `<svg viewBox="0 0 100 100" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
  const CHECK = (c, w = 28) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.8l5 5L19.5 7"/></svg>`;
  const isFile = (n) => /\.\w{3,4}$/.test(n);
  const known = (s, n) => { if (typeof n !== "string") return fail(s, "un icono es un nombre o un archivo"), false; if (isFile(n) ? FILES.includes(n) : I[n]) return true; fail(s, isFile(n) ? `falta assets/${n}` : `no existe el icono "${n}". Hay: ${Object.keys(I).join(", ")}`); return false; };
  const imgOk = (s, n, name = "image") => { if (typeof n !== "string" || !isFile(n)) return fail(s, `${name}: un archivo de assets/ ("ref-1.jpg")`); if (!/\.(png|jpe?g|webp)$/i.test(n)) return fail(s, `${name}: «${n}» va en png, jpg o webp (un svg no se puede volver puntos)`); if (!FILES.includes(n)) fail(s, `falta assets/${n}`); };
  const art = (n, c) => (isFile(n) ? `<img src="assets/${esc(n)}" alt="">` : svg(n, c));

  // ── Texto ── anchos reales de Outfit 700 y de Instrument Serif itálica (por mil), para que nada se salga
  const CH = ` !"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]_abcdefghijklmnopqrstuvwxyz{|}~¡¿ÁÉÍÑÓÚÜáéíñóúü—–…“”‘’·€`;
  const tab = (v) => { const m = {}, a = v.split(","); [...CH].forEach((c, i) => (m[c] = +a[i])); return m; };
  const SANS = tab("190,286,456,662,603,685,691,250,310,310,490,563,283,462,300,384,666,378,564,559,609,560,573,527,562,573,290,280,563,563,563,499,756,729,641,689,754,615,590,785,730,293,532,705,561,858,738,806,628,819,652,583,639,702,713,1002,715,687,608,349,349,505,595,595,496,595,548,436,584,572,261,273,546,261,873,572,576,595,595,444,458,399,539,537,785,536,534,481,342,300,342,563,287,488,729,615,293,738,806,702,702,595,548,261,572,576,539,539,867,568,840,487,487,261,261,182,714");
  const SERIF = tab("170,275,374,629,424,591,525,235,346,346,449,531,219,426,219,258,461,248,404,373,394,387,411,365,437,414,299,301,531,531,531,358,665,457,479,475,536,454,411,514,545,250,251,499,414,665,542,540,469,541,525,424,461,537,458,653,545,478,427,326,326,372,474,431,351,474,348,273,401,476,288,266,447,240,745,521,414,450,425,368,302,272,508,412,609,450,418,385,320,252,320,531,274,358,457,454,250,542,540,537,537,474,348,288,521,414,508,508,715,505,539,316,316,166,166,103,491");
  const EMK = 1.42, SPACE = .16, BASE = { sans: (1.4 - 1.26) / 2 + 1, serif: (1.4 - 1.3) / 2 + .99 };
  const wSans = (s) => [...s].reduce((n, c) => n + (SANS[c] ?? 600) / 1000 - .03, 0), wSerif = (s) => [...s].reduce((n, c) => n + (SERIF[c] ?? 450) / 1000 - .01, 0) * EMK, wMono = (s) => [...s].length * .6;
  const fitSans = (s, max, room) => Math.floor(Math.min(max, room / Math.max(.2, wSans(plain(s)))));
  // «Se lo pides en *una sola frase.*» → palabras; entre asteriscos va la serif itálica
  function parse(str) { const W = []; let em = false, cur = null; String(str).split(/(\*)/).forEach((seg) => { if (seg === "*") { em = !em; return; } seg.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) { cur = null; return; } if (!cur) W.push((cur = [])); cur.push({ t: p, em }); }); }); return W; }
  const wordW = (w) => w.reduce((n, p) => n + (p.em ? wSerif(p.t) : wSans(p.t)), 0);
  // una palabra: caja que recorta, con su línea base exacta; dentro sube el texto
  const word = (w, x, base, z, color) => { const em = w[0].em, fs = em ? z * EMK : z; return `<span class="wd${em ? " em" : ""}" style="left:${r1(x)}px;top:${r1(base - BASE[em ? "serif" : "sans"] * fs)}px;font-size:${r1(fs)}px;color:${color}"><i>${w.map((p) => (p.em === em ? esc(p.t) : `<b class="${p.em ? "em" : "sa"}">${esc(p.t)}</b>`)).join("")}</i></span>`; };
  // renglones uno bajo otro. tones[i] = "acc" pinta ese renglón con el acento; emAcc: la itálica va en acento
  function block(rows, { top = 300, max = 200, room = ROOM, align = "left", x = X0, min = 56, s, th, name = "lines", tones = [], emAcc = true, cls = "tb" } = {}) {
    let base = 0, prevDesc = 0, html = "", bottom = top, end = [x, top]; const words = [], lines = [];
    rows.forEach((r, i) => {
      const W = parse(r), em = W.some((w) => w.some((p) => p.em)), allEm = W.every((w) => w.every((p) => p.em)), width = W.reduce((n, w) => n + wordW(w), 0) + SPACE * (W.length - 1);
      const z = Math.floor(Math.min(max * (allEm ? .86 : 1), room / Math.max(.3, width))); if (z < min && s) fail(s, `${name}: «${plain(r).slice(0, 40)}» no cabe; acórtalo o pártelo en dos renglones`);
      const cap = em ? .98 : .7, desc = em ? .4 : .22; base = i ? base + cap * z + Math.max(.1 * z, prevDesc * .85) : top + cap * z; prevDesc = desc * z;
      let px = align === "center" ? (1080 - width * z) / 2 : x; const col = (p) => (tones[i] === "acc" || (p.em && emAcc) ? th.acc : th.fg);
      W.forEach((w) => { html += word(w, px, base, z, col(w[0])); words.push(w.map((p) => p.t).join("")); px += (wordW(w) + SPACE) * z; });
      end = [px - SPACE * z, base]; lines.push({ x: align === "center" ? (1080 - width * z) / 2 : x, base, z, w: width * z, em }); bottom = base + desc * z;
    });
    return { html: `<div class="${cls}">${html}</div>`, words, bottom, end, lines, h: bottom - top, lastZ: lines.length ? last(lines).z : 0 };
  }
  // cuándo sube cada palabra: si la voz la dice, en ese momento; si no, una tras otra
  function timesFor(s, ws, t0, step = .12) { const vw = s.v ? s.v.words : []; let j = 0, prev = 0; return ws.map((w, i) => { const n = norm(w); let t = null; for (let k = j; n && k < Math.min(vw.length, j + 8); k++) if (norm(vw[k][0]) === n) { t = s.va + vw[k][1] - .06; j = k + 1; break; } if (t == null) t = i ? prev + step : t0; t = Math.max(t, i ? prev + .05 : t0); prev = t; return t; }); }
  const rise = (el, t, times) => $$(":scope > .wd > i", el).forEach((x, i) => { const k = sp(t - (times[i] ?? 0), 1.7, .58); x.style.transform = `translateY(${r1((1 - k) * 112)}%)`; });
  const rows = (s, v, name, max, chars, minN = 1) => { const a = list(v); if (a.length < minN) fail(s, `falta ${name}`); if (a.length > max) fail(s, `${name}: máximo ${max}`); a.forEach((x) => { if (typeof x !== "string" || !plain(x).trim()) fail(s, `${name}: cada uno es un texto`); else if (plain(x).length > chars) fail(s, `${name}: «${plain(x).slice(0, 40)}» es muy largo (máximo ${chars} letras); acórtalo o pártelo`); }); return a; };

  // ── Puntos: la imagen se vuelve trama de tinta y papel (Bayer 8×8). Determinista: misma imagen, mismos puntos ──
  const B8 = (() => { let m = [[0]]; for (let k = 0; k < 3; k++) { const n = m.length, r = Array.from({ length: 2 * n }, () => []); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = 4 * m[y][x]; r[y][x] = v; r[y][x + n] = v + 2; r[y + n][x] = v + 3; r[y + n][x + n] = v + 1; } m = r; } return m.map((r) => r.map((v) => (v + .5) / 64)); })();
  const R8 = B8.map((r, y) => r.map((_, x) => B8[(x * 3 + 5) & 7][(y * 5 + 2) & 7])); // orden en que aparecen los puntos al revelarse
  const abgr = (h) => { const [r, g, b] = hex(h); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; };
  const plates = {};
  const plate = (n) => { if (n in plates) return plates[n]; const p = PLATES[n]; if (!p) return (plates[n] = null); const s = atob(p.d), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return (plates[n] = { w: p.w, h: p.h, a }); };
  const dots = (n, x, y, w, h, cls = "") => { images.add(n); const c = Math.max(4, Math.floor(w / CELL)), r = Math.max(4, Math.floor(h / CELL)); return `<canvas class="dots ${cls}" data-img="${esc(n)}" width="${c}" height="${r}" style="left:${Math.round(x)}px;top:${Math.round(y)}px;width:${c * CELL}px;height:${r * CELL}px"></canvas>`; };
  function paint(cv, k = 1) { // k: qué tanto se ha revelado (0 nada, 1 completa)
    k = Math.round(cl(k) * 32) / 32; if (!cv || cv._k === k) return; cv._k = k; const p = plate(cv.dataset.img), W = cv.width, H = cv.height, cx = (cv._cx ||= cv.getContext("2d")), im = cx.createImageData(W, H), d = new Uint32Array(im.data.buffer);
    if (p && k > 0) { const s = Math.min(W / p.w, H / p.h), ox = (W - p.w * s) / 2, oy = (H - p.h * s) / 2, ink = abgr(C.ink), paper = 0xffffffff;
      for (let y = 0; y < H; y++) { const sy = Math.floor((y - oy) / s); if (sy < 0 || sy >= p.h) continue; const b = B8[y & 7], q = R8[y & 7];
        for (let x = 0; x < W; x++) { const sx = Math.floor((x - ox) / s); if (sx < 0 || sx >= p.w) continue; const v = p.a[sy * p.w + sx]; if (!v || (k < 1 && q[x & 7] >= k)) continue; d[y * W + x] = v / 255 > b[x & 7] ? paper : ink; } } }
    cx.putImageData(im, 0, 0);
  }
  // la imagen principal: entra con resorte, se revela en puntos y nunca se queda quieta (se mece de 5 en 5 px, brinca)
  function hero(el, t, t0, { hops = [], from = "right" } = {}) { if (!el) return; const k = sp(t - t0, 1.25, .62), dx = { right: 1100, left: -1100, up: 0, none: 0 }[from], dy = from === "up" ? 900 : 0; let y = 5 * Math.round(2 * Math.sin(Math.max(0, t - t0) * 2.3));
    for (const h of hops) { const u = (t - h) / .5; if (u > 0 && u < 1) y -= 5 * Math.round(10 * 4 * u * (1 - u)); }
    el.style.visibility = t >= t0 ? "inherit" : "hidden"; el.style.transform = `translate(${5 * Math.round((1 - k) * dx / 5)}px,${5 * Math.round((1 - k) * dy / 5) + y}px)`; paint(el, from === "none" ? cl((t - t0) / 1.1) : cl((t - t0) / .45)); }
  const pop = (el, t, t0, s = 1.8) => { if (!el) return; const a = back(cl((t - t0) / .32), s); el.style.visibility = t >= t0 ? "inherit" : "hidden"; el.style.transform = `scale(${r1(a * 100) / 100})`; };

  // ── Escenas ── check: qué necesita · prep: arma el html y sus tiempos · draw(t, el, escena) · hits: efectos
  const TYPES = {
    // el gancho completo en el cuadro 0; luego sube y entra la imagen. Su último punto se vuelve la cortinilla
    portada: { bg: "paper", check(s, o) { rows(s, o.lines, "lines", 4, 20); if (o.image) imgOk(s, o.image); if (o.bubble) { rows(s, o.bubble, "bubble", 1, 14); if (!o.image) fail(s, "bubble va junto con image"); } },
      prep(s, o, th) { const B = block(list(o.lines), { top: 0, max: 300, s, th }), top0 = Math.round(930 - B.h / 2), ul = B.lines.find((l) => l.em); s.top0 = top0;
        let h = `<div class="blk" style="top:${top0}px">${B.html}${ul && o.underline !== false ? `<svg class="ul" style="left:${r1(ul.x)}px;top:${r1(ul.base + .16 * ul.z)}px" width="${r1(ul.w + 20)}" height="40" viewBox="0 0 ${r1(ul.w + 20)} 40"><path d="M8 22C${r1(ul.w * .3)} 12 ${r1(ul.w * .65)} 30 ${r1(ul.w + 10)} 14" fill="none" stroke="${th.acc}" stroke-width="${r1(Math.max(6, ul.z * .055))}" stroke-linecap="round"/></svg>` : ""}</div>`;
        const dot = (sc, y0) => [X0 + (B.end[0] + .1 * B.lastZ - X0) * sc, y0 + (B.end[1] - .1 * B.lastZ) * sc];
        if (o.image) { const sc = (s.sc = Math.min(.64, 560 / B.h)), y = Math.round(290 + B.h * sc + 50); h += dots(o.image, 140, y, 800, 1480 - y, "hero"); if (o.bubble) h += `<div class="bub" style="left:640px;top:${y - 6}px;color:${C.ink}"><span>${esc(o.bubble)}</span></div>`; s.ready = 1.9; s.org = dot(sc, 290); }
        else { s.ready = .4; s.org = dot(1, top0); } return h; },
      draw(t, e, s, o) { const b = $(".blk", e); if (!o.image) { b.style.transform = `scale(${1 + .005 * t})`; return; } const k = sp(t - .85, 1.3, .64); b.style.transform = `translateY(${r1((290 - s.top0) * k)}px) scale(${lerp(1, s.sc, k).toFixed(4)})`; hero($(".hero", e), t, .95); pop($(".bub", e), t, 1.9); },
      hits: (s, o) => (o.image ? [[.9, "whoosh"], [1.15, "thud"], o.bubble && [1.9, "pop"]] : []) },

    // «X hace…» y caen tarjetas con su objeto en puntos, una por cosa que nombra la voz
    tarjetas: { bg: "main", check(s, o) { rows(s, o.title, "title", 2, 22); const a = list(o.cards); if (a.length < 2 || a.length > 3) return fail(s, "cards: 2 o 3, cada una { image o icon, top, name }"); a.forEach((c) => { if (!c || typeof c !== "object") return fail(s, "cards: cada una es { image o icon, top, name }"); if (c.image) imgOk(s, c.image, "cards.image"); else if (c.icon) known(s, c.icon); else fail(s, "cards: cada una lleva image (foto) o icon"); rows(s, c.name, "cards.name", 1, 16); if (c.top) rows(s, c.top, "cards.top", 1, 14); }); if (o.image) imgOk(s, o.image); },
      prep(s, o, th) { const T = block(list(o.title), { top: 300, max: 168, s, th, name: "title" }), a = o.cards, n = a.length, row = !o.image; // sin imagen abajo, las tarjetas van una bajo otra y más grandes
        const cw = row ? 900 : n === 3 ? 304 : 466, gap = row ? 26 : n === 3 ? 20 : 28, chh = row ? 300 : 448, x0 = row ? 90 : Math.round((1080 - n * cw - (n - 1) * gap) / 2), cy = Math.round(row ? Math.max(T.bottom + 56, (T.bottom + 1480 - n * chh - (n - 1) * gap) / 2) : T.bottom + 56), at = (i) => (row ? [x0, cy + i * (chh + gap)] : [x0 + i * (cw + gap), cy]);
        s.tt = timesFor(s, T.words, s.in); s.lands = timesFor(s, a.map((c) => plain(c.name).split(" ")[0]), Math.max(s.lead + .8, last(s.tt) + .3), .55); s.ready = last(s.lands) + .45; const mid = at((n - 1) / 2); s.org = [mid[0] + cw / 2 + (row ? 0 : (n % 2 ? 0 : 0)), mid[1] + chh / 2];
        let h = T.html + a.map((c, i) => `<div class="card${row ? " row" : ""}" style="left:${at(i)[0]}px;top:${at(i)[1]}px;width:${cw}px;height:${chh}px;background:${th.card};border-color:${th.edge}"><div class="no">0${i + 1}</div>${c.image ? (row ? dots(c.image, 24, 24, 252, 252, "pic") : dots(c.image, 17, 58, cw - 34, 270, "pic")) : `<div class="ic" style="${row ? "" : `left:${(cw - 200) / 2}px`}">${svg(c.icon, C.ink, 6)}</div>`}${c.top ? `<div class="pre">${esc(c.top)}</div>` : ""}<div class="nm" style="font-size:${row ? fitSans(c.name, 84, 560) : fitSans(c.name, 47, cw - 52)}px">${esc(c.name)}</div></div>`).join("");
        if (o.image) { const y = cy + chh + 40; if (1490 - y < 240) warn(s, "la imagen de abajo queda chica: deja title en un renglón"); h += dots(o.image, 190, y, 700, 1490 - y, "hero"); } return h; },
      draw(t, e, s) { rise($(".tb", e), t, s.tt); $$(".card", e).forEach((c, i) => { const L = s.lands[i], u = t - (L - .24), v = out(cl(u / .3)), hop = s.lands.reduce((m, b) => m + (b > L && t > b ? 7 * Math.max(0, 1 - (t - b) / .22) : 0), 0); c.style.visibility = u > 0 ? "inherit" : "hidden"; c.style.transform = `translate(${r1((1 - v) * 1150)}px,${r1(-hop)}px) rotate(${r1((1 - v) * 10 + [-1.3, .7, 1.5][i])}deg)`; paint($(".pic", c), (t - L + .05) / .3); }); hero($(".hero", e), t, s.lead + .25, { hops: s.lands }); },
      hits: (s) => s.lands.flatMap((L) => [[L - .24, "swish"], [L, "thud"]]) },

    // un teléfono: alguien escribe lo que pide y toca enviar; la cámara se mete al botón
    chat: { bg: "paper", extra: .4, check(s, o) { rows(s, o.title, "title", 2, 22); rows(s, o.ask, "ask", 1, 60); rows(s, o.name, "name", 1, 16); if (o.greet) rows(s, o.greet, "greet", 1, 24); if (o.logo) known(s, o.logo); if (o.button) rows(s, o.button, "button", 1, 8); if (o.image) imgOk(s, o.image); },
      prep(s, o, th) { const T = block(list(o.title), { top: 300, max: 118, s, th, name: "title" }), PX = o.image ? 440 : 254, PY = Math.min(700, Math.max(590, Math.round(T.bottom + 50))), btn = o.button || "Enviar", bw = Math.max(136, Math.round(wSans(btn) * 34 + 44));
        const L = [], words = plain(o.ask).split(" "); words.forEach((w) => { const l = L.length ? last(L) + " " + w : w; if (L.length && wSans(l) * 44 * .97 <= 440) L[L.length - 1] = l; else L.push(w); }); if (L.length > 3) fail(s, "ask: no cabe en el teléfono; acórtalo");
        s.tt = timesFor(s, T.words, s.in); s.ask = L.join("\n"); s.t0 = Math.max(s.lead + 1, last(s.tt) + .25); s.dur = .2 + .034 * s.ask.length; s.tap = s.t0 + s.dur + .55; s.ready = s.tap + .25; s.btn = [PX + 550 - bw / 2, PY + 730]; s.org = [540, 960];
        const keys = ["qwertyuiop", "asdfghjklñ", "zxcvbnm"].map((row, r) => [...row].map((ch, i) => `<div class="key" data-k="${ch}" style="left:${(572 - row.length * 55 + 4) / 2 + i * 55}px;top:${20 + r * 82}px">${ch}</div>`).join("")).join("");
        return T.html + (o.image ? dots(o.image, -40, 1010, 520, 470, "hero") : "") + `<div class="phone" style="left:${PX - 14}px;top:${PY - 14}px"><div class="scr"><div class="band" style="background:${C.main}"><b class="isl"></b><span class="clk">9:41</span><div class="av">${art(o.logo || "chat", C.main)}</div><div class="who">${esc(o.name)}<small>en línea</small></div></div>${o.greet ? `<div class="greet">${esc(o.greet)}</div>` : ""}<div class="box">${L.map((_, i) => `<div class="typed" style="top:${28 + i * 58}px"></div>`).join("")}<b class="caret"></b></div><div class="send" style="left:${550 - bw}px;width:${bw}px">${esc(btn)}</div><div class="kb">${keys}</div></div></div><div class="tap"></div>`; },
      draw(t, e, s, o) { rise($(".tb", e), t, s.tt); hero($(".hero", e), t, s.lead + .35, { from: "left" }); const ph = $(".phone", e), k = sp(t - s.lead + .35, 1.05, .72); ph.style.transform = `translateY(${r1((1 - k) * 1500)}px)`; pop($(".greet", e), t, s.lead + .55, 1.4);
        const n = Math.floor(cl((t - s.t0) / s.dur) * s.ask.length + .001), txt = s.ask.slice(0, n).split("\n"), T = $$(".typed", e); T.forEach((x, i) => (x.textContent = txt[i] || "")); const box = $(".box", e), on = n > 0; box.style.borderColor = on ? C.main : C.line;
        const li = Math.max(0, txt.length - 1), cw = wSans(txt[li] || "") * 44 * .97, car = $(".caret", e); car.style.left = r1(50 + cw + 3) + "px"; car.style.top = 28 + li * 58 + 10 + "px"; car.style.opacity = n < s.ask.length || Math.floor(t * 2) % 2 ? 1 : 0;
        const ch = n > 0 && n < s.ask.length ? norm(s.ask[n - 1]) : ""; $$(".key", e).forEach((x) => { const hit = ch && x.dataset.k === ch; x.style.background = hit ? C.main : "#fff"; x.style.color = hit ? "#fff" : C.ink; });
        const sd = $(".send", e), done = n >= s.ask.length; sd.style.background = done ? C.main : "#c9c9d1"; sd.style.transform = `scale(${t > s.tap && t < s.tap + .12 ? .93 : 1})`;
        const tp = $(".tap", e), q = io(cl((t - s.tap + .55) / .45)), pr = cl((t - s.tap) / .3); tp.style.visibility = q > 0 && t < s.d - CUR - .4 ? "inherit" : "hidden"; tp.style.transform = `translate(${r1(lerp(1150, s.btn[0], q))}px,${r1(lerp(1700, s.btn[1], q))}px) scale(${t > s.tap && t < s.tap + .14 ? .8 : 1})`; tp.style.boxShadow = pr > 0 && pr < 1 ? `0 0 0 ${r1(8 + 70 * out(pr))}px rgba(${hex(C.main).join(",")},${(1 - pr).toFixed(2)})` : "none";
        const z = cl((t - (s.d - CUR - .4)) / .4), S = Math.exp(Math.log(34) * inn(z)), [bx, by] = s.btn; e.style.transform = z > 0 ? `translate(${r1(lerp(bx, 540, inn(z)))}px,${r1(lerp(by, 960, inn(z)))}px) scale(${S.toFixed(3)}) translate(${-bx}px,${-by}px)` : "none"; },
      hits: (s) => [[s.lead, "whoosh"], [s.lead + .55, "pop"], ...Array.from({ length: Math.min(8, Math.ceil(s.dur / .16)) }, (_, i) => [s.t0 + i * .16, "tick"]), [s.tap, "pop"], [s.d - CUR - .4, "rise"]] },

    // el taller: tarjetas que se arman solas, se palomean y cae el sello
    taller: { bg: "mist", check(s, o) { if (o.title) rows(s, o.title, "title", 1, 22); const a = list(o.cards); if (a.length < 2 || a.length > 6) return fail(s, "cards: de 2 a 6"); a.forEach((c) => { if (!c || typeof c !== "object") return fail(s, "cards: cada una es { label, y lines, image, icon, wave, bars o count }"); rows(s, c.label, "cards.label", 1, 18); const kinds = ["lines", "image", "icon", "wave", "bars", "count"].filter((k) => c[k] != null); if (kinds.length !== 1) return fail(s, `cards «${c.label}»: lleva una sola de lines, image, icon, wave, bars o count`); if (c.lines) rows(s, c.lines, "cards.lines", 3, 26); if (c.image) imgOk(s, c.image, "cards.image"); if (c.icon) known(s, c.icon); if (c.count != null && !(Number.isFinite(c.count) && c.count >= 0 && c.count < 1e7)) fail(s, "count: un número"); if (c.value != null) rows(s, String(c.value), "value", 1, 8); if (c.unit) rows(s, c.unit, "unit", 1, 24); if (c.button) rows(s, c.button, "button", 1, 16); }); if (o.stamp != null) rows(s, o.stamp, "stamp", 1, 10); },
      prep(s, o, th) { const T = o.title ? block(list(o.title), { top: 290, max: 110, s, th, name: "title" }) : null, gy = T ? Math.round(T.bottom + 46) : 270, a = o.cards, cw = 470, chh = 362, R = Math.ceil(a.length / 2), stamp = o.stamp ?? "Listo.";
        s.tt = T ? timesFor(s, T.words, s.in) : []; s.ap = timesFor(s, a.map((c) => plain(c.label).split(" ")[0]), Math.max(s.lead + .3, (last(s.tt) || 0) + .2), .5);
        const ends = a.map((c, i) => s.ap[i] + (c.lines ? 1.1 : c.count != null ? 1.2 : c.image ? .6 : .4)); s.S = Math.max(last(s.ap) + 1.1, ...ends.map((x) => x + .2)); s.ready = s.S + .4; s.org = [540, gy + Math.min(R, 3) * 191 - 10];
        const box = (i) => [60 + (i % 2) * 490, gy + Math.floor(i / 2) * 382];
        let h = (T ? T.html : "") + Array.from({ length: 10 }, (_, i) => i).filter((i) => box(i)[1] < 1900).map((i) => `<div class="slot" style="left:${box(i)[0]}px;top:${box(i)[1]}px;opacity:${i < a.length ? 1 : Math.floor(i / 2) - R < 1 ? .8 : .5}"></div>`).join("");
        h += a.map((c, i) => { const [x, y] = box(i); let in_ = "";
          if (c.lines) in_ = list(c.lines).map((l, j) => `<div class="ln2" style="top:${92 + j * 84}px"><em style="background:${C.main}">${j + 1}</em><span></span></div>`).join("");
          else if (c.image) in_ = dots(c.image, 24, 70, 422, 268, "pic");
          else if (c.icon) in_ = `<div class="ic" style="left:140px;top:84px;width:190px;height:190px">${svg(c.icon, C.ink, 6)}</div>`;
          else if (c.wave) in_ = Array.from({ length: 44 }, (_, j) => `<i class="bar" style="left:${30 + j * 9.4}px;width:5.6px"></i>`).join("");
          else if (c.bars) in_ = Array.from({ length: 16 }, (_, j) => `<i class="bar" style="left:${32 + j * 25.8}px;width:17px"></i>`).join("");
          else in_ = `<div class="num"></div>${c.unit ? `<div class="unit">${esc(c.unit)}</div>` : ""}<div class="prog"><i style="background:${C.main}"></i></div>${c.button ? `<div class="cbtn">${esc(c.button)}</div>` : ""}`;
          if ((c.wave || c.bars) && (c.value != null || c.unit)) in_ += `<div class="val"><b>${esc(c.value ?? "")}</b> ${esc(c.unit || "")}</div>`;
          return `<div class="tcard" style="left:${x}px;top:${y}px;width:${cw}px;height:${chh}px"><div class="lab">// ${esc(c.label)}</div>${in_}<div class="ok" style="background:${C.main}">${CHECK("#fff", 26)}</div></div>`; }).join("");
        const sz = Math.min(250, Math.floor(560 / Math.max(.5, wSerif(plain(stamp)) / EMK)));
        h += `<div class="ring" style="left:${s.org[0] - 220}px;top:${s.org[1] - 220}px;border-color:${C.main}"></div><div class="stamp" style="left:${s.org[0] - 345}px;top:${s.org[1] - 146}px;border-color:${C.main};color:${C.main}"><span style="font-size:${sz}px">${esc(plain(stamp))}</span></div>`; return h; },
      draw(t, e, s, o) { if (o.title) rise($(".tb", e), t, s.tt); const a = o.cards, S = s.S;
        $$(".tcard", e).forEach((el, i) => { const c = a[i], A = s.ap[i], k = back(cl((t - A) / .34), 1.4), u = t - A; el.style.visibility = u > 0 ? "inherit" : "hidden"; el.style.opacity = cl(u / .12); el.style.transform = `scale(${lerp(.82, 1, k).toFixed(3)})`;
          if (c.lines) { const L = list(c.lines), tot = L.join("").length; let m = cl((u - .15) / .9) * tot; $$(".ln2", el).forEach((x, j) => { const q = Math.max(0, Math.min(L[j].length, Math.floor(m + .001))); m -= L[j].length; $("span", x).textContent = L[j].slice(0, q); $("em", x).style.opacity = q ? 1 : .25; }); }
          if (c.image) paint($(".pic", el), (u - .1) / .5);
          if (c.icon) { const z = back(cl((u - .1) / .4)); $(".ic", el).style.transform = `scale(${z.toFixed(3)}) rotate(${r1((1 - z) * -20)}deg)`; }
          if (c.wave) $$(".bar", el).forEach((b, j) => { const hv = 10 + 150 * Math.abs(Math.sin(j * 1.93) * Math.cos(j * .71)), g = cl((u - .1 - j * .012) * 6); b.style.height = r1(Math.max(6, hv * g)) + "px"; b.style.top = r1(180 - Math.max(6, hv * g) / 2) + "px"; b.style.background = j / 44 < cl((u - .2) / 1.6) ? C.main : mix(C.main, "#ffffff", .7); });
          if (c.bars) $$(".bar", el).forEach((b, j) => { const beat = Math.exp(-(((t + j * .004) % BEAT) / BEAT) * 3.2), hv = (30 + 170 * (.25 + .75 * Math.abs(Math.sin(j * 1.7 + Math.floor(t * 4) * 1.3))) * (.45 + .55 * beat)) * cl((u - .1) * 4); b.style.height = r1(Math.max(4, hv)) + "px"; b.style.top = r1(270 - Math.max(4, hv)) + "px"; b.style.background = j % 4 ? mix(C.main, "#ffffff", .6) : C.main; });
          if (c.count != null) { const p = io(cl((u - .2) / 1)), done = t >= S; $(".num", el).textContent = Math.round(c.count * p).toLocaleString("es-MX"); $(".prog i", el).style.width = r1(p * 100) + "%"; const b = $(".cbtn", el); if (b) { b.style.background = done ? C.main : C.ink; b.style.opacity = done ? 1 : .35; } }
          pop($(".ok", el), t, S - .15 + i * .06, 2); });
        const u = t - (S - .16), st = $(".stamp", e), rg = $(".ring", e); st.style.visibility = u > 0 ? "inherit" : "hidden"; st.style.opacity = cl(u / .08); st.style.transform = `rotate(-6.6deg) scale(${(t < S ? lerp(3.4, .94, inn(u / .16)) : 1 - .06 * Math.exp(-(t - S) * 12) * Math.cos((t - S) * 34)).toFixed(3)})`;
        const q = cl((t - S) / .75); rg.style.visibility = q > 0 && q < 1 ? "inherit" : "hidden"; rg.style.opacity = 1 - q; rg.style.transform = `scale(${(1 + 4 * out(q)).toFixed(3)})`; e.style.transform = t > S ? `scale(${(1 - .012 * Math.exp(-(t - S) * 9) * Math.cos((t - S) * 30)).toFixed(4)})` : "none"; },
      hits: (s, o) => [...s.ap.map((A) => [A, "pop"]), ...o.cards.map((_, i) => [s.S - .15 + i * .06, "tick"]), [s.S - .16, "whoosh"], [s.S, "slam"]] },

    // la imagen grande: se revela punto por punto
    imagen: { bg: "soft", check(s, o) { if (o.lines) rows(s, o.lines, "lines", 2, 22); imgOk(s, o.image); if (o.tag) rows(s, o.tag, "tag", 1, 24); },
      prep(s, o, th) { const T = o.lines ? block(list(o.lines), { top: 300, max: 150, s, th }) : null, y = T ? Math.round(T.bottom + 50) : 300, H = 1480 - y; s.tt = T ? timesFor(s, T.words, s.in) : []; s.r0 = Math.max(.1, s.lead - .3); s.ready = s.r0 + (o.tag ? 1.6 : 1.3); s.org = [540, y + H / 2];
        return (T ? T.html : "") + dots(o.image, 90, y, 900, H, "hero") + (o.tag ? `<div class="tag" style="top:${y + H - 120}px;background:${th.btn};color:${th.btnFg}">${esc(o.tag)}</div>` : ""); },
      draw(t, e, s) { if ($(".tb", e)) rise($(".tb", e), t, s.tt); hero($(".hero", e), t, s.r0, { from: "none" }); pop($(".tag", e), t, s.r0 + 1.2, 1.6); },
      hits: (s, o) => [[s.r0, "rise"], [s.r0 + .9, "ding"], o.tag && [s.r0 + 1.2, "pop"]] },

    // el remate sobre fondo oscuro: dos ideas, la segunda en el acento
    remate: { bg: "night", check(s, o) { rows(s, o.lines, "lines", 4, 20, 2); if (o.image) imgOk(s, o.image); },
      prep(s, o, th) { const L = list(o.lines), B = block(L, { top: 330, max: 156, s, th, tones: L.map((_, i) => (i >= Math.ceil(L.length / 2) ? "acc" : "")), emAcc: false }); s.tt = timesFor(s, B.words, s.in, .16); s.ready = last(s.tt) + .45; s.org = [540, 960];
        let h = B.html; if (o.image) { const y = Math.max(1000, Math.round(B.bottom + 60)); if (1490 - y < 240) warn(s, "la imagen queda chica: quita un renglón"); h += dots(o.image, 240, y, 600, 1490 - y, "hero"); s.org = [540, (y + 1490) / 2]; } return h; },
      draw(t, e, s) { rise($(".tb", e), t, s.tt); hero($(".hero", e), t, s.in + .1, { hops: [s.ready + .2], from: "up" }); },
      hits: (s) => s.tt.filter((_, i) => i % 2 === 0).map((x) => [x, "pop"]) },

    // el nombre sube letra por letra, la imagen se asoma detrás; botón y dirección
    cierre: { bg: "paper", check(s, o) { rows(s, o.name, "name", 1, 14); if (o.tagline) rows(s, o.tagline, "tagline", 1, 34); if (o.button) rows(s, o.button, "button", 1, 22); if (o.url) rows(s, o.url, "url", 1, 26); if (o.image) imgOk(s, o.image); },
      prep(s, o, th) { const name = plain(o.name), z = fitSans(name, 300, 960), W = wSans(name) * z, nb = 930; let x = (1080 - W) / 2, h = "";
        if (o.image) h += `<div class="peek" style="height:${Math.round(nb - .3 * z)}px">${dots(o.image, 290, Math.round(nb - .55 * z - 560), 500, 560, "hero")}</div>`;
        h += `<div class="tb nmw">${[...name].map((c) => { const w = word([{ t: c, em: false }], x, nb, z, th.fg); x += (wSans(c)) * z; return w; }).join("")}</div>`; let y = nb + .22 * z + 40; s.lt = [...name].map((_, i) => s.lead + .1 + i * .05);
        if (o.tagline) { const T = block([o.tagline], { top: y, max: 60, align: "center", s, th, name: "tagline", cls: "tb tg" }); h += T.html; s.gt = T.words.map((_, i) => s.lead + .55 + i * .06); y = T.bottom + 46; }
        if (o.button) { const bw = Math.round(wSans(o.button) * 54 + 110); h += `<div class="pill" style="left:${540 - bw / 2}px;top:${Math.round(y)}px;width:${bw}px;background:${th.btn};color:${th.btnFg}">${esc(o.button)}</div>`; y += 124 + 44; }
        if (o.url) { const fs = Math.min(72, Math.floor(940 / wMono(o.url))); h += `<div class="url" style="top:${Math.round(y)}px;font-size:${fs}px;color:${th.fg}">${esc(o.url)}</div>`; }
        s.ready = s.lead + 1.7; s.org = [540, 960]; return h; },
      draw(t, e, s) { $$(".nmw > .wd > i", e).forEach((x, i) => { const k = sp(t - s.lt[i], 1.5, .5); x.style.transform = `translateY(${r1((1 - k) * 112)}%)`; }); const tg = $(".tg", e); if (tg) rise(tg, t, s.gt);
        const pl = $(".pill", e); if (pl) { pop(pl, t, s.lead + .75, 1.6); if (t > s.ready) pl.style.transform = `scale(${(1 + .025 * Math.exp(-((t % BEAT) / BEAT) * 3.2)).toFixed(4)})`; }
        const u = $(".url", e); if (u) { const k = sp(t - s.lead - 1.1, 1.8, .6); u.style.opacity = cl((t - s.lead - 1.1) / .1); u.style.transform = `translateY(${r1((1 - k) * 60)}px)`; } hero($(".hero", e), t, s.lead + .45, { from: "up", hops: [s.lead + 2.2] }); },
      hits: (s, o) => [[s.lead + .1, "swish"], [last(s.lt) + .2, "thud"], o.button && [s.lead + .75, "pop"], o.url && [s.lead + 1.1, "ding"]] },

    libre: { bg: "paper", check(s, o) { if (typeof o.html !== "string" || !o.html.trim()) fail(s, "falta html"); if (o.draw && typeof o.draw !== "function") fail(s, "draw es una función (t, el, h)"); if (o.image) imgOk(s, o.image); },
      prep(s, o) { s.ready = s.lead + (o.ready ?? 1.5); return (o.image ? dots(o.image, 140, 760, 800, 720, "hero") : "") + `<div class="free">${o.html}</div>`; },
      draw(t, e, s, o) { hero($(".hero", e), t, s.lead + .3); if (o.draw) o.draw(Math.max(0, t - s.lead), $(".free", e), G.Film.h); }, hits: (s) => [[s.lead, "whoosh"]] },
  };

  G.scene = (id, o) => { const s = { id, o: o || {}, n: scenes.length }; if (scenes.some((x) => x.id === id)) problems.push(`el id de escena "${id}" está repetido`); scenes.push(s); };
  const head = (s) => `<div class="hd" style="color:${s.th.sub}"><span>// ${p2(s.n + 1)} — ${esc(s.o.label || s.id)}</span><span class="tc"></span></div>`;

  // ── Cuentas: cuánto dura cada escena, qué suena y qué falta. No toca la pantalla: build.mjs la usa para revisar ──
  function plan() {
    if (scenes.length < 2) problems.push("pon al menos 2 escenas"); if (scenes[0] && scenes[0].o.type !== "portada") problems.push('la primera escena es type: "portada"'); if (scenes.length > 1 && last(scenes).o.type !== "cierre") warnings.push('lo normal es terminar con type: "cierre"');
    let at = 0;
    scenes.forEach((s, i) => { const o = s.o, T = TYPES[o.type]; if (!T) return problems.push(`escena "${s.id}": type "${o.type}" no existe. Hay: ${Object.keys(TYPES).join(", ")}`);
      const had = problems.length; T.check(s, o); if (problems.length > had) return; s.last = i === scenes.length - 1; s.lead = i ? CUR : 0; s.v = o.voice ? VOICE[o.voice] : null; if (o.voice && !s.v) return fail(s, `voice: "${o.voice}" no está en lines.json`);
      s.va = s.lead + (i ? .1 : .35); s.in = Math.max(.05, s.lead - .2) /* lo nuevo sube mientras el punto todavía crece */; s.bg = bgOf(s, o.bg, T.bg); s.th = theme(s.bg); s.org = [540, 960];
      try { s.html = head(s) + T.prep(s, o, s.th); } catch (err) { return fail(s, `no se pudo armar: ${err.message}`); } if (problems.length > had) return;
      const tail = (T.extra || 0) + (s.last ? 0 : CUR); let d = s.ready + HOLD + tail; if (s.v) d = Math.max(d, s.va + s.v.seconds + (s.last ? 1.8 : .8) + tail);
      if (o.beats != null) { if (!(Number.isFinite(o.beats) && o.beats >= 4 && o.beats <= 60)) fail(s, "beats: un número de 4 a 60"); else { if (o.beats * BEAT < d - .01) warn(s, `con beats: ${o.beats} no da tiempo de leer; lo normal es ${Math.ceil(d / BEAT)}`); d = Math.max(d, o.beats * BEAT); } }
      s.d = Math.ceil(d / BEAT - 1e-6) * BEAT; s.open = at; s.next = at + s.d; at = s.last ? s.next : s.next - CUR;
      (T.hits ? T.hits(s, o) : []).filter(Boolean).forEach(([t, n], j) => cues.push({ t: +(s.open + t).toFixed(3), s: n, p: [.5, .38, .62, .45, .55][j % 5] }));
      if (!s.last) cues.push({ t: +(s.next - CUR).toFixed(3), s: "bloop", p: .5 }, { t: +(s.next - CUR * .55).toFixed(3), s: "whoosh", p: .5 }); });
    total = +at.toFixed(3);
    return { seconds: total, beat: BEAT, problems, warnings, cues, images: [...images], scenes: scenes.map((s) => ({ id: s.id, label: s.o.label || s.id, start: +((s.open || 0) + (s.lead || 0)).toFixed(3), open: s.open, next: s.next, beats: s.d / BEAT, soft: !!s.o.soft, hit: s.n > 0, voice: s.o.voice || null, voiceAt: +((s.open || 0) + (s.va || 0)).toFixed(3), voiceEnd: s.v ? +(s.open + s.va + s.v.seconds).toFixed(3) : s.open })) };
  }

  // ── Cortinilla: un punto que crece con la orilla en puntos (misma trama) y deja ver la escena que sigue ──
  const CW = 1080 / CELL, CHh = 1920 / CELL; let CV, CX, CIM;
  function curtain(t) {
    const s = scenes.find((x) => !x.last && t >= x.next - CUR - 1e-4 && t < x.next - 1e-4); if (!s) { CV.style.display = "none"; return; }
    const nx = scenes[s.n + 1], q = (t - (s.next - CUR)) / CUR, [ox, oy] = s.org, R = q < .22 ? lerp(12, 64, back(q / .22, 2.4)) : 64 + 2300 * inn((q - .22) / .78), SOFT = Math.min(260, 30 + R * .45);
    nx.o_.style.clipPath = `circle(${R.toFixed(1)}px at ${r1(ox)}px ${r1(oy)}px)`; CV.style.display = "block"; const d = new Uint32Array(CIM.data.buffer), col = abgr(nx.bg); d.fill(0);
    for (let y = 0; y < CHh; y++) { const dy = y * CELL + 2.5 - oy, b = B8[y & 7]; for (let x = 0; x < CW; x++) { const dx = x * CELL + 2.5 - ox, dist = Math.sqrt(dx * dx + dy * dy); if (dist < R - 4 || dist > R + SOFT) continue; if ((R + SOFT - dist) / SOFT > b[x & 7]) d[y * CW + x] = col; } }
    CX.putImageData(CIM, 0, 0);
  }

  function draw(t) {
    const f = Math.floor(t * FPS + 1e-3), tc = `${BRAND ? BRAND.toUpperCase() + "  " : ""}00:${p2(Math.floor(f / FPS))}:${p2(f % FPS)}`;
    for (const s of scenes) { const on = t >= s.open - 1e-4 && (s.last || t < s.next - 1e-4); s.o_.style.display = on ? "block" : "none"; if (!on) continue; s.o_.style.clipPath = "none"; s.tc.textContent = tc; TYPES[s.o.type].draw(Math.max(0, t - s.open), s.e, s, s.o); }
    curtain(t);
  }

  function finish() {
    plan(); if (problems.length) throw new Error(problems.join("\n")); const root = document.getElementById("root");
    scenes.forEach((s, i) => { const o = (s.o_ = document.createElement("div")), e = (s.e = document.createElement("div")); o.className = "o"; o.style.zIndex = 10 + i; o.style.background = s.bg; e.className = "e"; e.id = "e-" + s.id; e.innerHTML = s.html; o.appendChild(e); root.appendChild(o); s.tc = $(".tc", e); });
    CV = document.createElement("canvas"); CV.id = "cur"; CV.width = CW; CV.height = CHh; root.appendChild(CV); CX = CV.getContext("2d"); CIM = CX.createImageData(CW, CHh);
    const clock = { _t: 0, get t() { return this._t; }, set t(v) { this._t = v; draw(v); } }, tl = gsap.timeline({ paused: true }); tl.fromTo(clock, { t: 0 }, { t: total, duration: total, ease: "none" }, 0);
    draw(0); G.__timelines = G.__timelines || {}; G.__timelines.main = tl;
  }
  G.Film = { plan, finish, h: { cl, lerp, ss, out, io, inn, back, spring: sp, paint, $, $$, colors: C, BEAT } };
})(window);

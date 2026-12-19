// trailer · motor. No se edita. Todo es función pura del tiempo: draw(t) pinta el cuadro exacto, sin relojes propios.
(function (G) {
  "use strict";
  const BEAT = 3 / 7, D = G.FILM_DATA || {}, FILES = D.files || [], VOICE = D.voice || {}, problems = [], warnings = [], cues = [], scenes = [];
  const fail = (s, m) => problems.push(`escena "${s.id}": ${m}`), warn = (s, m) => warnings.push(`escena "${s.id}": ${m}`);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const out = (x) => 1 - Math.pow(1 - cl(x), 4), io = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  // resorte amortiguado: pasa de largo y se acomoda (f = vueltas por segundo, z = freno)
  const sp = (t, f = 2.2, z = .5) => { if (t <= 0) return 0; const w = 6.2832 * f, d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)], esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"), list = (x) => (x == null ? [] : [].concat(x));

  // ── Colores ──
  const C = { night: "#02040c", main: "#2f6bff", soft: "#a99cff", spark: "#ff8a5c", text: "#ffffff", paper: "#ffffff", ink: "#191a20", good: "#1fa971" };
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => "#" + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], k)).toString(16).padStart(2, "0")).join("");
  G.colors = (o) => { for (const [k, v] of Object.entries(o)) if (!/^#[0-9a-f]{6}$/i.test(v)) problems.push(`color ${k}: «${v}» debe ser #rrggbb`); else C[k] = v; return C; };
  // ── Iconos: lienzo 100×100, sólo líneas ──
  const I = {
    search: '<circle cx="42" cy="42" r="26"/><path d="M62 62L84 84"/>', doc: '<path d="M26 12H60L78 30V88H26Z"/><path d="M40 48H64M40 66H64"/>',
    calendar: '<rect x="14" y="22" width="72" height="64" rx="10"/><path d="M14 44H86M34 12V30M66 12V30"/>', clock: '<circle cx="50" cy="50" r="37"/><path d="M50 28V50L65 60"/>',
    cake: '<path d="M16 86V56Q16 46 26 46H74Q84 46 84 56V86Z"/><path d="M16 64Q27 76 39 64Q50 76 61 64Q73 76 84 64"/><path d="M50 46V28"/><path d="M50 18V16"/><path d="M8 86H92"/>',
    gift: '<rect x="16" y="46" width="68" height="40" rx="5"/><path d="M10 30H90V46H10ZM50 30V86"/><path d="M50 30Q28 28 32 16Q42 8 50 30Q58 8 68 16Q72 28 50 30"/>',
    tree: '<path d="M50 10L72 40H60L80 70H20L40 40H28Z"/><path d="M50 70V90"/>', heart: '<path d="M50 84Q12 58 14 36Q18 16 36 18Q46 20 50 32Q54 20 64 18Q82 16 86 36Q88 58 50 84Z"/>',
    star: '<path d="M50 12L61 38L89 40L67 58L74 86L50 71L26 86L33 58L11 40L39 38Z"/>', chat: '<path d="M14 18H86V68H46L28 86V68H14Z"/><path d="M34 43H34.1M50 43H50.1M66 43H66.1"/>',
    phone: '<rect x="28" y="8" width="44" height="84" rx="10"/><path d="M45 78H55"/>', camera: '<path d="M10 30H30L38 18H62L70 30H90V82H10Z"/><circle cx="50" cy="55" r="15"/>',
    store: '<path d="M18 46V88H82V46"/><path d="M10 40L20 14H80L90 40Q80 54 70 40Q60 54 50 40Q40 54 30 40Q20 54 10 40Z"/><path d="M42 88V64H58V88"/>',
    truck: '<path d="M8 26H58V70H8ZM58 42H78L92 56V70H58"/><circle cx="26" cy="74" r="9" /><circle cx="74" cy="74" r="9" />', cart: '<path d="M8 16H22L34 62H76L86 30H27"/><circle cx="40" cy="80" r="5"/><circle cx="70" cy="80" r="5"/>',
    money: '<rect x="10" y="26" width="80" height="48" rx="8"/><circle cx="50" cy="50" r="11"/>', pin: '<path d="M50 90Q20 56 20 40A30 30 0 0 1 80 40Q80 56 50 90Z"/><circle cx="50" cy="40" r="10"/>',
    scissors: '<circle cx="26" cy="76" r="12"/><circle cx="74" cy="76" r="12"/><path d="M33 66L70 14M67 66L30 14"/>', cup: '<path d="M16 34H70V62Q70 84 48 84H38Q16 84 16 62Z"/><path d="M70 42H78Q90 42 88 54Q86 66 70 64M34 10V20M52 10V20"/>',
    bag: '<path d="M18 34H82L88 88H12Z"/><path d="M34 46V28Q34 12 50 12Q66 12 66 28V46"/>', house: '<path d="M10 50L50 14L90 50"/><path d="M22 42V86H78V42"/><path d="M42 86V62H58V86"/>', people: '<circle cx="36" cy="32" r="15"/><path d="M8 84Q8 56 36 56Q64 56 64 84"/><path d="M66 18Q82 22 80 36Q78 46 68 47M76 60Q92 66 92 84"/>',
    check: '<path d="M18 54L40 76L84 26"/>', bell: '<path d="M22 70V46Q22 20 50 20Q78 20 78 46V70L88 78H12Z"/><path d="M42 90H58"/>', mail: '<rect x="10" y="22" width="80" height="56" rx="9"/><path d="M14 30L50 56L86 30"/>', mic: '<rect x="36" y="10" width="28" height="48" rx="14"/><path d="M20 48Q20 74 50 74Q80 74 80 48M50 74V90"/>', chart: '<path d="M14 88H88M26 74V52M48 74V30M70 74V14"/>', lock: '<rect x="18" y="44" width="64" height="44" rx="9"/><path d="M32 44V30Q32 12 50 12Q68 12 68 30V44"/>', play: '<path d="M28 16L82 50L28 84Z"/>', bolt: '<path d="M56 8L20 56H48L42 92L80 42H52Z"/>', paw: '<circle cx="24" cy="44" r="8"/><circle cx="42" cy="26" r="8"/><circle cx="62" cy="26" r="8"/><circle cx="78" cy="44" r="8"/><path d="M51 48Q76 68 66 82Q51 74 36 82Q26 68 51 48Z"/>',
  };
  G.icons = (o) => Object.assign(I, o);
  const svg = (k, c, w = 9) => `<svg viewBox="0 0 100 100" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
  const CHECK = (c) => `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.8l5 5L19.5 7"/></svg>`;
  const isFile = (n) => /\.\w{3,4}$/.test(n);
  const known = (s, n) => { if (isFile(n) ? FILES.includes(n) : I[n]) return true; fail(s, isFile(n) ? `falta assets/${n}` : `no existe el icono "${n}". Hay: ${Object.keys(I).join(", ")}`); return false; };
  const art = (n, c = C.main) => (isFile(n) ? `<img src="assets/${n}" alt="">` : svg(n, c));
  const tile = (n, st = "") => `<div class="tile" style="${st}">${art(n)}</div>`;

  // ── Texto ── ancho de Inter 800 por letra, para que nada se salga
  const ADV = {" ":219,"!":358,"\"":586,"#":655,"$":660,"%":1029,"&":683,"'":354,"(":382,")":382,"*":583,"+":686,",":353,"-":471,".":353,"/":400,"0":692,"1":441,"2":638,"3":657,"4":688,"5":634,"6":662,"7":588,"8":664,"9":662,":":353,";":360,"<":686,"=":686,">":686,"?":579,"@":1036,"A":770,"B":665,"C":744,"D":723,"E":610,"F":585,"G":752,"H":749,"I":286,"J":590,"K":738,"L":565,"M":943,"N":766,"O":773,"P":652,"Q":782,"R":662,"S":660,"T":677,"U":727,"V":770,"W":1059,"X":761,"Y":752,"Z":679,"[":382,"\\":400,"]":382,"^":493,"_":484,"`":382,"a":588,"b":638,"c":595,"d":638,"e":601,"f":410,"g":639,"h":635,"i":283,"j":283,"k":593,"l":283,"m":927,"n":635,"o":619,"p":638,"q":638,"r":420,"s":573,"t":382,"u":635,"v":615,"w":863,"x":594,"y":618,"z":581,"{":486,"|":388,"}":486,"~":686,"¡":358,"¿":579,"Á":770,"É":610,"Í":286,"Ñ":766,"Ó":773,"Ú":727,"Ü":727,"á":588,"é":601,"í":283,"ñ":635,"ó":619,"ú":635,"ü":635};
  const wide = (s) => [...String(s)].reduce((n, c) => n + (ADV[c] ?? 640) / 1000 - .052, 0), fit = (s, max, room = 940) => Math.round(Math.min(max, room / Math.max(.2, wide(s))));
  const spell = (txt) => esc(txt).split(" ").map((w) => `<i>${[...w.replace(/&lt;/g, "<").replace(/&amp;/g, "&")].map((c) => `<b>${esc(c)}</b>`).join("")}</i>`).join(" ");
  const line = (txt, size, top, lit) => `<div class="w${lit ? " lit" : ""}" style="font-size:${size}px;top:${top}px">${lit ? esc(txt) : spell(txt)}</div>`;
  // renglones centrados en cy, del mismo ancho aparente
  const stack = (rows, { cy = 900, max = 300, room = 940, gap = .02, lit = false } = {}) => { const z = rows.map((r) => fit(r, max, room)), H = z.reduce((a, b) => a + b * (1 + gap), 0); let y = cy - H / 2; return rows.map((r, i) => { const h = line(r, z[i], Math.round(y), lit); y += z[i] * (1 + gap); return h; }).join(""); };
  function letters(el, t, { each = .02, dur = .42, mode = "up" } = {}) {
    const L = $$("b", el); L.forEach((b, i) => { const k = sp(t - i * each, 1.05 / dur, .5); let x = 0, y = (1 - k) * 1.5, s = 1, r = (1 - k) * (i % 2 ? 9 : -7);
      if (mode === "mess") { y = (1 - k) * [-.5, .7, -.9, 1.1, -.6, 1.3, -1, .8, -.7, 1][i % 10]; x = (1 - k) * (i - L.length / 2) * .16; s = lerp(.55, 1, k); }
      b.style.opacity = cl((t - i * each) / .06); b.style.transform = `translate(${x}em,${y}em) rotate(${r}deg) scale(${s})`; });
  }
  const shine = (el, p) => { el.style.backgroundImage = `linear-gradient(${172 + 14 * Math.sin(p)}deg,${C.spark} ${-34 + 34 * p}%,${mix(C.spark, "#ffffff", .3)} ${-10 + 34 * p}%,${C.soft} ${18 + 34 * p}%,${mix(C.main, "#ffffff", .25)} ${48 + 34 * p}%,${mix(C.main, C.soft, .35)} ${100 + 34 * p}%)`; };

  // ── Luz: manchas que se funden, pasadas por la rampa de colores ──
  const LW = 108, LH = 192, LUT = new Uint8Array(1024 * 3); let im = null;
  function ramp() { const R = [[0, C.night], [.16, mix(C.night, C.main, .22)], [.34, C.main], [.48, mix(C.main, C.soft, .45)], [.6, C.soft], [.74, mix(C.soft, C.spark, .45)], [.87, mix(C.spark, "#ffffff", .3)], [1, C.spark]].map(([p, c]) => [p, ...hex(c)]); for (let i = 0; i < 1024; i++) { const v = i / 1023; let k = 0; while (k < R.length - 2 && v > R[k + 1][0]) k++; const u = cl((v - R[k][0]) / (R[k + 1][0] - R[k][0])); for (let c = 0; c < 3; c++) LUT[i * 3 + c] = Math.round(lerp(R[k][c + 1], R[k + 1][c + 1], u)); } }
  function light(cx, blobs) { // [x, y, rx, ry, fuerza] en fracciones del cuadro
    im ||= cx.createImageData(LW, LH); const d = im.data, n = blobs.length; let p = 0;
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++, p += 4) { let v = 0; for (let i = 0; i < n; i++) { const b = blobs[i], dx = (x / LW - b[0]) / b[2], dy = (y / LH - b[1]) / b[3]; v += b[4] * Math.exp(-(dx * dx + dy * dy)); } const k = (v >= 1 ? 1023 : (v * 1023) | 0) * 3; d[p] = LUT[k]; d[p + 1] = LUT[k + 1]; d[p + 2] = LUT[k + 2]; d[p + 3] = 255; }
    cx.putImageData(im, 0, 0);
  }

  // ── Teléfono: cuerpo con grosor de verdad y una pantalla que se llena con lo tuyo ──
  const screenOk = (s, x) => { if (x == null) return fail(s, 'falta screen: "ref-1.jpg", {title, rows}, {title, chat} o {logo}'); if (typeof x === "string") return known(s, x); if (x.logo) return known(s, x.logo); if (!list(x.rows).length && !list(x.chat).length) fail(s, "screen necesita rows, chat, logo o una imagen"); if (list(x.rows).length > 6) fail(s, "screen.rows: máximo 6"); if (list(x.chat).length > 6) fail(s, "screen.chat: máximo 6 mensajes"); list(x.rows).forEach((r) => list(r)[2] && known(s, list(r)[2])); };
  const screen = (x) => { if (typeof x === "string") return `<div class="scr"><img class="full" src="assets/${x}" alt=""></div><div class="isl"></div>`;
    if (x.logo) return `<div class="scr" style="background:${x.dark ? `radial-gradient(120% 60% at 50% 112%,${C.spark},${mix(C.main, C.spark, .2)} 38%,${mix(C.night, C.main, .3)} 70%,${C.night})` : `linear-gradient(170deg,${C.spark},${C.soft} 45%,${C.main} 75%,${mix(C.main, C.night, .6)})`}"><div class="mark">${art(x.logo, x.dark ? C.text : C.night)}</div></div><div class="isl"></div>`;
    return `<div class="scr"><h3>${esc(x.title || "")}</h3><div class="list" style="${((z) => `zoom:${z};top:${Math.round((x.title ? 108 + 46 * Math.ceil(wide(x.title) * 42 / 360) : 96) / z) + 8}px`)([1, 1.5, 1.45, 1.36, 1.22, 1.08, 1][list(x.chat || x.rows).length])}">${x.chat ? x.chat.map((m) => `<div class="msg it2 ${m[0] === ">" ? "me" : ""}">${esc(m.replace(/^>\s*/, ""))}</div>`).join("") : x.rows.map((r) => { const [a, b, k] = list(r); return `<div class="it it2"><em>${k ? (isFile(k) ? art(k) : svg(k, "#fff", 10)) : CHECK("#fff")}</em><p>${esc(a)}${b ? `<small>${esc(b)}</small>` : ""}</p></div>`; }).join("")}</div></div><div class="isl"></div>`; };
  const phone = (x, cls = "") => `<div class="ph ${cls}">${Array.from({ length: 23 }, (_, i) => `<div class="side" style="transform:translateZ(${-2 - i * 2}px)"></div>`).join("")}<div class="back" style="transform:translateZ(-49px) rotateY(180deg)"><u></u><s style="left:50px;top:52px"></s><s style="left:50px;top:142px"></s><s style="left:132px;top:97px"></s></div><div class="face">${screen(x)}</div></div>`;
  const hold = (el, { x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0 }) => { el.style.transform = `perspective(2000px) translate3d(${x}px,${y}px,${z}px) rotateZ(${rz}deg) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`; };
  const reveal = (el, t, each = .16) => $$(".it2", el).forEach((r, i) => { const k = sp(t - i * each, 2.1, .52); r.style.opacity = cl((t - i * each) / .1); r.style.transform = `translateY(${(1 - k) * 70}px) scale(${lerp(.9, 1, k)})`; });

  // ── Escenas ── beats: cuánto dura en golpes · check: qué necesita · html · draw(t, el, escena) · hits: efectos · exit: cómo sale
  const kk = (w, a, b) => cl((w - a) / (b - a));
  const EXIT = {
    up: (w) => { const k = kk(w, -.1, .26), q = Math.pow(k, 2.3); return { y: -1750 * q, sy: 1 + .22 * k, sx: 1 - .06 * k, by: 34 * k * k }; },
    left: (w) => { const k = kk(w, -.1, .28), q = Math.pow(k, 2.3); return { x: -1500 * q, r: -5 * k, bx: 38 * k * k }; },
    fall: (w) => { const k = kk(w, -.06, .46); return { y: 2300 * k * k, r: 16 * k * k, tilt: -38 * k, by: 22 * k * k }; },
    zoom: (w) => { const k = kk(w, -.16, .3), q = Math.pow(k, 2.6); return { s: 1 + 4 * q, bx: 9 * q, by: 9 * q, a: 1 - ss(.7, 1, k) }; },
  };
  const TAIL = { up: .3, left: .3, fall: .48, zoom: .32 };
  const orbit = (t, f = 1) => [[.5 + .85 * Math.cos(t * f), .5 + .75 * Math.sin(t * f), .6, .34, .5], [.5 - .85 * Math.cos(t * f), .5 - .75 * Math.sin(t * f), .6, .34, .42]];
  const low = (t, a = .7) => [[.5 + .2 * Math.sin(t * 1.3), 1.14, .95, .3, a], [.1 + .1 * Math.sin(t), -.08, .6, .2, .36]];
  const rowsOk = (s, v, name, max, chars) => { const a = list(v); if (!a.length) fail(s, `falta ${name}`); if (a.length > max) fail(s, `${name}: máximo ${max}`); a.forEach((x) => { if (typeof x !== "string" || !x.trim()) fail(s, `${name}: cada uno es un texto`); else if (x.length > chars) fail(s, `${name}: «${x.slice(0, 40)}» es muy largo (máximo ${chars} letras); acórtalo o pártelo`); }); return a; };

  const TYPES = {
    portada: { exit: "up", enter: "", beats: () => 5, check(s, o) { rowsOk(s, o.lines, "lines", 4, 18); },
      html: (s, o) => stack(list(o.lines), { cy: 880, max: 290 }),
      draw(t, e, s) { const q = io((t - s.d + .75) / .75), L = $$(".w", e); L.forEach((w, i) => { w.style.transform = `translateY(${-q * (80 - i * 30)}px) scale(${1 + .022 * t})`; }); return [[.5 + .06 * Math.sin(t), 1.1 + .7 * q, .95, .5, 1.05], [.15, .78 + .8 * q, .5, .26, .35], [.95, .2 - .5 * q, .6, .3, .42]]; } },

    telefono: { exit: "zoom", beats: (o) => (o.title ? 8 : 7), check(s, o) { screenOk(s, o.screen); if (o.title) rowsOk(s, o.title, "title", 2, 22); if (o.move && !["giro", "canto", "frente"].includes(o.move)) fail(s, 'move: "canto", "giro" o "frente"'); },
      html: (s, o) => phone(o.screen) + (o.title ? stack(list(o.title), { cy: 330, max: 130 }) : ""),
      draw(t, e, s, o) { const p = $(".ph", e), k = sp(t, .95, .62), m = o.move || "giro", y = o.title ? 120 : 0, dr = t / s.d;
        if (m === "canto") { const q = io((t - .35) / 1.5); hold(p, { x: lerp(210, 0, q), y: lerp(380, 0, q) + y, s: lerp(3.1, 1.32, q), rz: lerp(16, 10, q) - 6 * dr, ry: lerp(62, 22, q) - 14 * dr, rx: lerp(10, 4, q) }); p.style.opacity = ss(0, .3, t); }
        else if (m === "frente") hold(p, { y: (1 - k) * 1500 + y, s: o.title ? 1.16 : 1.32, rx: (1 - k) * -40 + 3, ry: -12 + 20 * dr, rz: -3 + 4 * dr });
        else hold(p, { y: (1 - k) * 900 + y, s: lerp(.5, o.title ? 1.16 : 1.32, k), ry: lerp(-250, -16, sp(t, .75, .74)) + 22 * dr, rz: lerp(-20, 4, k), rx: 5 });
        reveal(e, t - (m === "canto" ? 1.2 : .75)); $$(".w", e).forEach((w, i) => letters(w, t - .5 - i * .12, { each: .016 }));
        return m === "canto" ? [[.5, 1.2, 1, .34, .5 * ss(.6, 1.8, t)], [.1, .1, .5, .24, .4 * ss(.3, 1.4, t)], [.8, .45, .34, .3, .3 * ss(0, .5, t)]] : [[.5, 1.12, 1.1, .34, .72], [.9, .08, .6, .24, .42 + .1 * Math.sin(t * 2)]]; },
      hits: (o) => [[0, "whoosh"], [o.move === "canto" ? 1.2 : .45, "thud"], [o.move === "canto" ? 1.45 : 1, "pop"]] },

    palabra: { exit: "up", beats: (o) => 3 + Math.max(0, list(o.lines).length - 1) * .5, check(s, o) { rowsOk(s, o.lines, "lines", 3, 16); if (o.look && !["letras", "luz", "pleno"].includes(o.look)) fail(s, 'look: "letras", "luz" o "pleno"'); },
      html: (s, o) => stack(list(o.lines), { cy: 900, max: 400, lit: o.look === "luz", room: 920 }),
      draw(t, e, s, o) { const L = $$(".w", e), k = out(t / .5);
        if (o.look === "luz") L.forEach((w, i) => { const u = t - i * .3, q = sp(u, 1.9, .52); w.style.opacity = cl(u / .1); w.style.transform = `translateY(${(1 - q) * 320}px) scale(${lerp(1.14, 1, q) - .012 * t})`; shine(w, .1 - i * .3 + t * .8); });
        else { L.forEach((w, i) => letters(w, t - i * .16, { each: .02, dur: .36, mode: s.n % 2 ? "mess" : "up" })); e.style.transform = `scale(${1.04 - .02 * t})`; }
        return o.look === "pleno" ? [[.02, lerp(1.2, .8, k), .55, .5, .95], [.98, lerp(1.2, .8, k), .55, .5, .95], [.5, 1.1, .8, .3, .7]] : o.look === "luz" ? [[.5, -.12 - .4 * t, 1.1, .34, 1.1 * Math.exp(-t * 2)], [1, 1.04, .6, .24, .4 * ss(.2, 1, t)]] : low(t, .8); },
      hits: () => [[0, "slam"]] },

    // la palabra gira como tambor y el muro se llena
    tambor: { exit: "", beats: (o) => Math.ceil((.3 + list(o.words).length * .34 + (o.total ? 1.7 : 1.3)) / BEAT), check(s, o) { rowsOk(s, o.start, "start", 1, 18); if (rowsOk(s, o.words, "words", 7, 14).length < 3) fail(s, "words: al menos 3"); if (o.total) rowsOk(s, o.total, "total", 2, 14); const a = list(o.tiles); if (a.length < 4 || a.length > 30) fail(s, "tiles: de 4 a 30 iconos o logos"); a.forEach((x) => known(s, x)); },
      html: (s, o) => { const z = list(o.tiles), n = z.length, c = n > 20 ? 6 : n > 12 ? 5 : n > 9 ? 4 : n > 4 ? 3 : 2, g = { 6: 158, 5: 178, 4: 214, 3: 226, 2: 300 }[c], sz = g * .86; return `<div class="cw">${line(o.start, fit(o.start, 170), 300)}</div>${o.words.map((d) => `<div class="dr">${line(d, fit(d, 196), 490)}</div>`).join("")}${o.total ? `<div class="mx">${stack(list(o.total), { cy: 470, max: 220 })}</div>` : ""}${z.map((k, i) => tile(k, `width:${sz}px;height:${sz}px;border-radius:${sz * .25}px;left:${540 - (Math.min(c, n - Math.floor(i / c) * c) - 1) * g / 2 + (i % c) * g - sz / 2}px;top:${820 + Math.floor(i / c) * g}px`)).join("")}`; },
      draw(t, e, s, o) { const W = o.words.length, S = .34, F = .3 + S * W, g = o.total ? cl((t - F + .06) / .22) : 0, u = t - F, X = t - s.d + .08, G = Math.max(0, X);
        const cw = $(".cw", e); letters(cw, t, { mode: "mess", dur: .4 }); cw.style.transform = `translateY(${-900 * g * g - 9000 * G * G}px)`;
        $$(".dr", e).forEach((d, i) => { const v = t - .3 - i * S, k = sp(v, 2.7, .55), last = i === W - 1, q = last ? g * g * 3 : sp(v - S, 2.7, .75); d.style.visibility = v > 0 && (q < .97 || last && g < 1) ? "inherit" : "hidden"; d.style.opacity = cl((v - .03) / .05) * (1 - cl(q)); d.style.transformOrigin = "540px 585px"; d.style.transform = `perspective(900px) translateY(${(1 - k) * 210 - q * 190 - 9000 * G * G}px) rotateX(${(1 - k) * -80 + q * 75}deg)`; });
        const mx = $(".mx", e); if (mx) { mx.style.visibility = u > 0 ? "inherit" : "hidden"; $$(".w", mx).forEach((w, i) => letters(w, u - i * .06, { each: .014, dur: .4 })); mx.style.transform = `translateY(${-9000 * G * G}px)`; }
        const T = $$(".tile", e), per = (S * W) / T.length; T.forEach((c, i) => { const k = sp(t - .3 - i * per, 2.1, .5), h = t - F - .02 * (i % 6) - .03, b = h > 0 ? Math.exp(-h * 7) * Math.sin(h * 24) * .16 : 0, y = Math.max(0, G - ((i * 7) % 11) * .012); c.style.opacity = cl((t - .3 - i * per) / .05); c.style.transform = `translate(${(1 - k) * ((i % 5) - 2) * 190 + y * ((i % 5) - 2) * 260}px,${(1 - k) * 900 + 8200 * y * y}px) rotate(${(1 - k) * (i % 2 ? 50 : -50) + y * ((i % 7) - 3) * 110}deg) scale(${1 + b})`; });
        return [[.5, 1.2, 1.1, .42, .5 + .1 * t], [.5 + .45 * Math.sin(t * 2.6), .22, .42, .13, .42 + (u > 0 ? .35 * Math.exp(-u * 4) : 0)], [.1, .95, .5, .2, .4]]; },
      hits: (o) => [...o.words.map((_, i) => [.3 + i * .34, "tick"]), ...(o.total ? [[.3 + o.words.length * .34, "slam"]] : [])] },

    // tres hojas apaisadas que se vuelven tres teléfonos
    hojas: { exit: "fall", beats: () => 8, check(s, o) { if (o.title) rowsOk(s, o.title, "title", 2, 22); const a = list(o.cards); if (a.length !== 3) return fail(s, "cards: exactamente 3, cada una {title, rows} o una imagen"); a.forEach((c) => (typeof c === "string" ? known(s, c) : (rowsOk(s, c.title, "cards.title", 1, 16), rowsOk(s, c.rows, "cards.rows", 4, 30), c.icon && known(s, c.icon)))); },
      html: (s, o) => (o.title ? stack(list(o.title), { cy: 400, max: 150 }) : "") + o.cards.map((c) => `<div class="card">${typeof c === "string" ? `<img src="assets/${c}" alt="">` : `${c.icon ? `<div class="pic">${art(c.icon, C.main)}</div>` : ""}<h4 style="top:${c.icon ? 214 : 34}px">${esc(c.title)}</h4><div class="rows n${list(c.rows).length}" style="top:${c.icon ? 290 : 112}px">${list(c.rows).map((r) => `<p>${esc(r)}</p>`).join("")}</div>`}<div class="wash"></div></div>`).join(""),
      draw(t, e, s, o) { const pan = lerp(.62, -1, sp(t, .95, .8)), m = sp(t - .8, 1.5, .62), cy = o.title ? 1010 : 930, tall = Math.max(...o.cards.map((c) => (typeof c === "string" ? 660 : (c.icon ? 308 : 130) + [0, 190, 250, 340, 440][list(c.rows).length]))); $$(".w", e).forEach((w, i) => letters(w, t - .95 - i * .12, { each: .018 }));
        $$(".card", e).forEach((c, i) => { const w = lerp(900, 298, m), h = lerp(600, tall, m), x = lerp(540 + (i + pan) * 960, 554 + (i - 1) * 314, m); c.style.left = x - w / 2 + "px"; c.style.top = cy - h / 2 + "px"; c.style.width = w + "px"; c.style.height = h + "px"; c.style.borderRadius = lerp(36, 42, m) + "px"; c.style.transform = `translateY(${Math.sin(t * 1.6 + i) * 8 * cl(m)}px) perspective(1600px) rotateY(${-(1 - m) * cl((x - 540) / 12, -50, 50) + Math.sin(cl(m) * Math.PI) * 26}deg)`; $(".wash", c).style.opacity = lerp(1, 0, ss(1.15 + i * .08, 1.5 + i * .08, t)); });
        return [[.5, 1.16, 1.1, .3, .65], [.9, -.05, .6, .2, .35]]; },
      hits: () => [[0, "whoosh"], [.8, "swish"], [1.2, "pop"]] },

    // te piden algo y se ve cómo queda hecho
    pedido: { exit: "fall", beats: (o) => Math.ceil((1.1 + list(o.steps).length * .45 + 2.5) / BEAT), check(s, o) { rowsOk(s, o.bar, "bar", 1, 34); rowsOk(s, o.ask, "ask", 1, 90); rowsOk(s, o.steps, "steps", 5, 34); screenOk(s, o.screen); },
      html: (s, o) => `<div class="win"><div class="bar"><i></i><i></i><i></i><span>${esc(o.bar)}</span></div><div class="ask">${esc(o.ask)}</div>${list(o.steps).map((x, i) => `<div class="did" style="top:${190 + Math.ceil(o.ask.length / 21) * 43 + 60 + i * 104}px"><em class="ok">${CHECK("#fff")}</em><span>${esc(x)}</span></div>`).join("")}<div class="flat">${screen(o.screen)}</div></div>`,
      draw(t, e) { const k = sp(t, 1.3, .58), w = $(".win", e), a = $(".ask", e), q = sp(t - .35, 2, .5); w.style.transform = `perspective(2200px) translateY(${(1 - k) * 900}px) rotateX(${(1 - k) * -30}deg) rotateZ(${Math.sin(t * .7) * .5}deg) scale(${lerp(1.2, 1, k)})`; a.style.opacity = cl((t - .35) / .1); a.style.transform = `translateY(${(1 - q) * 90}px) scale(${lerp(.8, 1, q)})`;
        $$(".did", e).forEach((d, i) => { const u = t - 1 - i * .45, z = sp(u, 2.3, .5); d.style.opacity = cl(u / .1); d.style.transform = `translateX(${(1 - z) * -80}px)`; $(".ok", d).style.transform = `scale(${Math.max(0, sp(u - .08, 2.6, .42))})`; }); reveal(e, t - 1.1, .4); const r = t * 1.1; return [[.5 + .7 * Math.cos(r), .5 + .5 * Math.sin(r), .9, .5, .95], [.5 - .7 * Math.cos(r), .5 - .5 * Math.sin(r), .9, .5, .6]]; },
      hits: (o) => [[0, "whoosh"], [.35, "bloop"], ...list(o.steps).map((_, i) => [1 + i * .45, "ding"])] },

    trio: { exit: "up", beats: () => 8, check(s, o) { if (o.title) rowsOk(s, o.title, "title", 2, 22); const a = list(o.phones); if (a.length !== 3) return fail(s, "phones: exactamente 3, cada uno {screen, label}"); a.forEach((p) => { screenOk(s, p.screen); if (p.label) rowsOk(s, p.label, "label", 1, 18); }); },
      html: (s, o) => (o.title ? stack(list(o.title), { cy: 380, max: 150 }) : "") + o.phones.map((p) => phone(p.screen)).join("") + o.phones.map((p, i) => (p.label ? `<div class="lab" style="left:${380 + (i - 1) * 336}px;top:1330px">${esc(p.label)}</div>` : "")).join(""),
      draw(t, e) { $$(".ph", e).forEach((p, i) => { const u = t - i * .1, k = sp(u, 1.1, .6); hold(p, { x: (i - 1) * 336, y: 15 + (1 - k) * 1500, s: .68, ry: lerp(200, (1 - i) * 10, sp(u, .8, .72)) + Math.sin(t * 1.2 + i) * 4, rx: 3 }); reveal(p, u - .9); }); $$(".lab", e).forEach((l, i) => { const k = sp(t - 1.1 - i * .1, 2, .5); l.style.opacity = cl((t - 1.1 - i * .1) / .1); l.style.transform = `translateY(${(1 - k) * 50}px)`; }); $$(".w", e).forEach((w, i) => letters(w, t - .4 - i * .12, { each: .018 })); return low(t, .75); },
      hits: () => [[0, "whoosh"], [.45, "thud"], [.58, "thud"], [.7, "thud"], [1.1, "pop"]] },

    paso: { exit: "left", beats: (o) => Math.ceil((.6 + list(o.rows).length * .2 + 2.6) / BEAT), check(s, o) { rowsOk(s, o.step, "step", 1, 22); rowsOk(s, o.title, "title", 1, 22); const a = list(o.rows); if (!a.length || a.length > 5) return fail(s, 'rows: de 1 a 5, cada uno ["Con", "Apple o Google"] o ["Pagos", ["money", "cart"]]'); a.forEach((r) => { if (!Array.isArray(r) || r.length !== 2) return fail(s, 'rows: cada uno lleva dos partes, ["Con", "Apple o Google"]'); rowsOk(s, r[0], "rows", 1, 16); if (Array.isArray(r[1])) { if (r[1].length > 5) fail(s, "rows: máximo 5 iconos por renglón"); r[1].forEach((x) => known(s, x)); } else rowsOk(s, r[1], "rows", 1, 48); }); },
      html: (s, o) => `<div class="step n${o.rows.length}"><div class="k">${esc(o.step)}</div><div class="t lit" style="font-size:${fit(o.title, 124, 880)}px">${esc(o.title)}</div>${o.rows.map(([a, b]) => `<div class="r"><u>${esc(a)}</u>${Array.isArray(b) ? `<div class="ics">${b.map((x) => tile(x)).join("")}</div>` : `<p>${esc(b)}</p>`}</div>`).join("")}</div>`,
      draw(t, e, s) { const P = $(".step", e), u = t / s.d, T = $(".t", P), r = cl(t / .5); P.style.transform = `perspective(1500px) translate(0,${lerp(1500, 480, sp(t, 1.1, .62)) - 14 * t}px) rotateX(${lerp(4, 13, u)}deg) rotateY(${lerp(0, 7, u)}deg) rotateZ(${lerp(0, -2, u)}deg) scale(${lerp(1.12, 1, out(t / .9))})`;
        shine(T, .7 + t * .4); T.style.clipPath = `inset(-20% ${(1 - r) * 100}% -20% 0)`; $$(".r", P).forEach((x, i) => { const a = .3 + i * .2, k = sp(t - a, 2, .5); x.style.opacity = cl((t - a) / .12); x.style.transform = `translateY(${(1 - k) * 150}px)`; $$(".tile", x).forEach((y, j) => { const z = sp(t - a - .08 - j * .05, 2.4, .42); y.style.transform = `translateX(${(1 - z) * 160}px) scale(${Math.max(0, z)}) rotate(${(1 - z) * 60}deg)`; }); });
        const n = s.n % 3; return [[[.15, .85, .5][n] + .12 * Math.sin(t), 1.14, .85, .27, .74], [[.95, .05, .9][n], -.08, .6, .2, .42]]; },
      hits: (o) => [[0, "swish"], ...list(o.rows).map((_, i) => [.35 + i * .2, "pop"])] },

    lista: { exit: "zoom", beats: (o) => Math.ceil((.3 + list(o.items).length * 2 * BEAT + 1.9) / BEAT), check(s, o) { if (o.title) rowsOk(s, o.title, "title", 1, 22); rowsOk(s, o.items, "items", 6, 26); },
      html: (s, o) => (o.title ? line(o.title, fit(o.title, 130), 330) : "") + (() => { const z = Math.min(...o.items.map((x) => fit(x, 98, 770))), H = o.items.length > 4 ? 168 : 204, y = (o.title ? 960 : 900) - (o.items.length - 1) * H / 2; return o.items.map((x, i) => `<div class="chk" style="font-size:${z}px;left:92px;top:${y + i * H - 46}px"><em>${CHECK(C.main)}</em><span>${esc(x)}</span></div>`).join(""); })(),
      draw(t, e) { const w = $(".w", e); if (w) letters(w, t, { each: .018 }); const n = $$(".chk", e); n.forEach((c, i) => { const u = t - .3 - i * 2 * BEAT, k = sp(u, 1.9, .52), next = t - .3 - (i + 1) * 2 * BEAT; c.style.opacity = cl(u / .08) * (i < n.length - 1 ? 1 - .35 * ss(0, .3, next) * (1 - ss(n.length * 2 * BEAT - .4, n.length * 2 * BEAT, t - .3)) : 1); c.style.transform = `translate(${(1 - k) * 260}px,${(1 - k) * 420}px) scale(${lerp(2, 1, k)}) rotate(${(1 - k) * 9}deg)`; $("em svg", c).style.transform = `scale(${Math.max(0, sp(u - .12, 2.6, .4))})`; }); return orbit(t * .9); },
      hits: (o) => list(o.items).map((_, i) => [.3 + i * 2 * BEAT, i % 2 ? "ding" : "thud"]) },

    // el botón se toca, llena la pantalla y se abre en la escena que sigue
    boton: { exit: "", beats: () => 8, check(s, o) { if (o.lines) rowsOk(s, o.lines, "lines", 2, 18); rowsOk(s, o.name, "name", 1, 20); rowsOk(s, o.button, "button", 1, 12); if (o.icon) known(s, o.icon); },
      html: (s, o) => (o.lines ? stack(list(o.lines), { cy: 560, max: 190 }) : "") + `<div class="pill">${tile(o.icon || "phone")}<div class="n" style="font-size:${fit(o.name, 50, 400 - Math.max(0, wide(o.button) * 42 - 150))}px">${esc(o.name)}</div><div class="bt">${esc(o.button)}</div></div><div class="boom"></div><svg class="hand" viewBox="0 0 32 32"><path d="M12 4.2c1.3 0 2.2 1 2.2 2.200v7l1-.2c1-.2 1.900.3 2.300 1.100l.9-.2c1-.2 2 .4 2.300 1.300l.7-.1c1.300-.2 2.500.7 2.700 2l.7 4.200c.5 3.200-1.600 6.200-4.800 6.700l-2.900.5c-2.200.4-4.400-.6-5.600-2.500l-4.600-7.300c-.6-1-.3-2.200.6-2.800.9-.6 2-.4 2.700.4l1.600 1.900V6.400C9.800 5.200 10.800 4.200 12 4.200z" fill="#fff" stroke="#14151f" stroke-width="1.400" stroke-linejoin="round"/></svg>`,
      draw(t, e, s) { const A = s.d - 1.05, k = sp(t - .15, 1.6, .5), p = $(".pill", e), d = Math.sin(cl((t - A) / .18) * Math.PI), h = $(".hand", e), q = sp(t - .8, 1.2, .7), b = $(".boom", e), g = Math.pow(cl((t - A - .16) / .5), 2.2); p.style.opacity = cl((t - .15) / .1); p.style.transform = `translateX(${(1 - k) * 1250}px) skewX(${(1 - k) * -16}deg) scale(${1 - .03 * d})`;
        h.style.opacity = cl((t - .8) / .1) * (1 - cl(g / .06)); h.style.transform = `translate(${lerp(1080, 820, q)}px,${lerp(1500, 944, q) + d * 8}px) scale(${1.15 - d * .2})`; b.style.visibility = g > 0 ? "inherit" : "hidden"; b.style.transform = `translate(850px,945px) scale(${.01 + g * 1.02})`; $$(".w", e).forEach((w, i) => letters(w, t - i * .14, { each: .016 })); return low(t, .78); },
      tail: .46, keep(s, w) { const R = w > 0 ? 2000 * Math.pow(cl(w / .44), 1.7) : 0, m = R ? `radial-gradient(circle at 850px 945px,transparent ${R}px,#000 ${R + 3}px)` : "none"; s.o_.style.maskImage = s.o_.style.webkitMaskImage = m; },
      hits: (o, d) => [[.15, "swish"], [d - .97, "tick"], [d - .85, "rise"]] },

    libre: { exit: "up", beats: () => 7, check(s, o) { if (typeof o.html !== "string" || !o.html.trim()) fail(s, "falta html"); if (o.draw && typeof o.draw !== "function") fail(s, "draw es una función (t, el, h)"); },
      html: (s, o) => o.html, draw(t, e, s, o) { return (o.draw && o.draw(t, e, G.Film.h)) || low(t); }, hits: () => [[0, "whoosh"]] },

    // el nombre sube, el logo le cae encima y las letras se hunden con su peso
    cierre: { exit: "", beats: () => 11, check(s, o) { rowsOk(s, o.name, "name", 1, 20); if (o.url) rowsOk(s, o.url, "url", 1, 40); if (o.note) rowsOk(s, o.note, "note", 1, 70); if (!o.ghosty && !o.logo) fail(s, 'falta logo: un icono o el archivo del logo ("ref-1.png")'); if (o.logo) known(s, o.logo); list(o.around).forEach((x) => known(s, x)); if (list(o.around).length > 14) fail(s, "around: máximo 14"); },
      html: (s, o) => `${list(o.around).map((k) => tile(k, "left:472px;top:832px")).join("")}${o.ghosty ? `<svg id="ghosty" viewBox="0 0 1080 1920" width="1080" height="1920" style="position:absolute;left:0;top:0">${D.ghosty || ""}</svg>` : `<div class="tile big" style="left:390px;top:600px;width:300px;height:300px;border-radius:78px">${art(o.logo)}</div>`}${line(o.name, fit(o.name, 240, 920), 960)}${o.url ? `<div class="url" style="top:1226px;font-size:${fit(o.url, 60, 900)}px">${esc(o.url)}</div>` : ""}${o.note ? `<div class="note" style="top:1322px">${esc(o.note)}</div>` : ""}`,
      draw(t, e, s, o) { const L = .9, b = $(".big", e), k = cl((t - L + .42) / .42), dip = (u, a) => (u > 0 ? a * Math.exp(-u * 6.5) * Math.sin(u * 19) : 0), u = t - L, sq = u > 0 ? Math.exp(-u * 8) * Math.cos(u * 26) : 0;
        const gs = $("#ghosty", e); if (gs) gs.style.visibility = t > L - .42 ? "inherit" : "hidden";
        if (b) { b.style.visibility = t > L - .42 ? "inherit" : "hidden"; b.style.transformOrigin = "50% 100%"; b.style.transform = `translateY(${-1300 * (1 - k * k) - (u > 0 ? Math.abs(Math.sin(Math.min(u, .62) / .62 * Math.PI)) * 70 : 0) - (u > .62 ? Math.sin((u - .62) * 2) * 6 + 6 : 0)}px) scale(${1 + .16 * sq},${1 - .2 * sq}) rotate(${(1 - k) * -24}deg)`; }
        const N = $$(".w b", e), c = (N.length - 1) / 2; N.forEach((x, i) => { const q = sp(t - .12 - i * .03, 1.9, .55), far = Math.abs(i - c), near = cl(1.2 - far * .16, .3, 1), y = dip(u - .01 - far * .018, 60 * near) + dip(u - .64 - far * .018, 26 * near); x.style.opacity = cl((t - .12 - i * .03) / .06); x.style.transform = `translateY(${(1 - q) * 620 + y}px) rotate(${(1 - q) * (i % 2 ? 14 : -14)}deg) scaleY(${1 - y * .0016})`; });
        ["url", "note"].forEach((n, i) => { const x = $("." + n, e), v = t - 1.15 - i * .16, q = sp(v, 1.9, .5); if (x) { x.style.opacity = cl(v / .1) * (i ? .8 : 1); x.style.transform = `translateY(${(1 - q) * 160}px)`; } });
        const R = $$(".tile:not(.big)", e); R.forEach((x, i) => { const A = i / R.length * 6.283 + t * .8, p = Math.max(0, u), q = sp(t, 1.5, .5), d = q * 1.02 + p * 4; x.style.visibility = d > 3.4 ? "hidden" : "inherit"; x.style.transform = `translate(${Math.cos(A) * 560 * d}px,${Math.sin(A) * 720 * d}px) rotate(${Math.sin(A + i) * 12 + p * 500 * (i % 2 ? 1 : -1)}deg) scale(${lerp(.3, 1, q)})`; });
        const h = u > 0 ? Math.exp(-u * 4) * .3 : 0, z = t * .5; return [[-.05 + .1 * Math.sin(z), .05, .6, .24, .85 + h], [1.05, .95 + .05 * Math.cos(z), .6, .26, .85 + h], [.9, 0, .7, .16, .4], [.1, 1.05, .7, .16, .4]]; },
      hits: () => [[.05, "swish"], [.9, "slam"], [1.2, "ding"], [1.54, "thud"]] },
  };

  G.scene = (id, o) => { const s = { id, o: o || {}, n: scenes.length }; if (scenes.some((x) => x.id === id)) problems.push(`el id de escena "${id}" está repetido`); scenes.push(s); };

  // ── Cuentas: cuánto dura cada escena, qué suena y qué falta. No toca la pantalla: build.mjs la usa para revisar ──
  let total = 0;
  function plan() {
    let at = 0; if (scenes.length < 2) problems.push("pon al menos 2 escenas"); if (scenes[0] && scenes[0].o.type !== "portada") problems.push('la primera escena es type: "portada"');
    scenes.forEach((s, i) => { const o = s.o, T = TYPES[o.type]; if (!T) return problems.push(`escena "${s.id}": type "${o.type}" no existe. Hay: ${Object.keys(TYPES).join(", ")}`);
      const had = problems.length; T.check(s, o); if (problems.length > had) return; const v = o.voice && VOICE[o.voice]; if (o.voice && !v) fail(s, `voice: "${o.voice}" no está en lines.json`);
      const own = T.beats(o); let b = o.beats ?? own; if (!(Number.isFinite(b) && b >= 2 && b <= 40)) fail(s, "beats: un número de 2 a 40"); if (b < own - 1) warn(s, `con beats: ${b} no da tiempo de leer; lo normal es ${own}`); if (v) b = Math.max(b, Math.ceil((v.seconds + .55) / BEAT));
      s.start = at; s.voiceAt = at + .2; s.voiceEnd = v ? s.voiceAt + v.seconds : at; s.b = b; s.d = b * BEAT; at = s.next = at + s.d; s.exit = i === scenes.length - 1 ? "" : o.exit ?? T.exit; if (s.exit && !EXIT[s.exit]) fail(s, `exit: ${Object.keys(EXIT).join(", ")}`); s.tail = i === scenes.length - 1 ? 0 : T.tail ?? TAIL[s.exit] ?? 0;
      (T.hits ? T.hits(o, s.d) : []).forEach(([t, n], j) => cues.push({ t: +(s.start + t).toFixed(3), s: n, p: [.5, .38, .62, .45, .55][j % 5] })); });
    total = +at.toFixed(3);
    return { seconds: total, beat: BEAT, problems, warnings, cues, scenes: scenes.map((s, i) => ({ id: s.id, label: s.o.label || s.id, start: s.start, next: s.next, beats: s.b, soft: !!s.o.soft, hit: i > 0 && ["palabra", "cierre", "tambor", "pedido"].includes(s.o.type), voice: s.o.voice || null, voiceAt: s.voiceAt, voiceEnd: s.voiceEnd })) };
  }

  function pose(s, p) { const el = s.m; if (!p) { el.style.transform = el.style.filter = "none"; el.style.opacity = 1; return; } const { x = 0, y = 0, s: z = 1, sx = 1, sy = 1, r = 0, bx = 0, by = 0, a = 1, tilt = 0 } = p;
    el.style.transformOrigin = "540px 960px"; el.style.opacity = a; el.style.transform = `${tilt ? "perspective(1800px) " : ""}translate(${x}px,${y}px) rotate(${r}deg)${tilt ? ` rotateX(${tilt}deg)` : ""} scale(${z * sx},${z * sy})`; if (bx < .6 && by < .6) { el.style.filter = "none"; return; } s.blur.setAttribute("stdDeviation", `${bx.toFixed(1)} ${by.toFixed(1)}`); el.style.filter = `url(#mb-${s.n})`; }

  function draw(t) {
    for (const s of scenes) { const last = s.n === scenes.length - 1, on = t >= s.start - 1e-4 && (last || t < s.next + s.tail - 1e-4); s.o_.style.display = on ? "block" : "none"; if (!on) continue;
      const w = t - s.next, T = TYPES[s.o.type]; light(s.g, T.draw(Math.max(0, t - s.start), s.e, s, s.o)); s.l.style.opacity = T.keep ? 1 : 1 - ss(-.04, Math.max(.05, Math.min(.3, s.tail)), w); if (T.keep) T.keep(s, w); else if (s.exit) pose(s, w > -.25 ? EXIT[s.exit](w) : null); }
  }

  function finish() {
    plan(); if (problems.length) throw new Error(problems.join("\n")); ramp(); const R = document.documentElement.style, root = document.getElementById("root");
    for (const [k, v] of Object.entries({ ...C, tint: mix(C.paper, C.main, .09), panel: mix(C.night, C.ink, .75), line: mix(mix(C.night, C.main, .2), "#ffffff", .14), body: mix(C.night, "#20222e", .7), edge: mix(C.main, "#1a1c28", .72), edge2: mix(C.soft, "#4a4d60", .6) })) R.setProperty("--" + k, v);
    const F = document.createElementNS("http://www.w3.org/2000/svg", "svg"); F.setAttribute("width", 0); F.setAttribute("height", 0); F.style.position = "absolute"; root.appendChild(F);
    scenes.forEach((s, i) => { const o = (s.o_ = document.createElement("div")), l = (s.l = document.createElement("canvas")), m = (s.m = document.createElement("div")), e = (s.e = document.createElement("div")); o.className = "o"; o.style.zIndex = 99 - i; l.className = "l"; l.width = LW; l.height = LH; m.className = e.className = "e"; e.id = "e-" + s.id; e.innerHTML = TYPES[s.o.type].html(s, s.o); m.appendChild(e); o.append(l, m); root.appendChild(o); s.g = l.getContext("2d"); F.insertAdjacentHTML("beforeend", `<filter id="mb-${i}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur/></filter>`); s.blur = F.lastElementChild.firstElementChild; });
    const clock = { _t: 0, get t() { return this._t; }, set t(v) { this._t = v; draw(v); } }, tl = gsap.timeline({ paused: true }); tl.fromTo(clock, { t: 0 }, { t: total, duration: total, ease: "none" }, 0);
    const end = scenes[scenes.length - 1]; if (end.o.ghosty) { const c = end.start, g = GhostyRig.create(tl, { root: "#ghosty" }); g.place(540, 992, 2.1).idle(c + 1.4, total).enter(c + .48, { from: [540, -420], dur: .42 }).blink(c + 1.3).look(c + 1.45, "down").look(c + 1.9, "center").happy(c + 2.1, { hold: .6 }).hop(c + 2, { h: 120 }).wink(c + 3.2, { hold: .5 }); g.finalize(total); }
    draw(0); G.__timelines = G.__timelines || {}; G.__timelines.main = tl;
  }
  G.Film = { plan, finish, h: { cl, lerp, ss, out, io, spring: sp, letters, light, $, $$, colors: C, BEAT } };
})(window);

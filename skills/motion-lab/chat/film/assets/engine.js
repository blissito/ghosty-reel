// chat · motor. No se edita. Todo es función pura del tiempo: draw(t) pinta el cuadro exacto, sin relojes propios.
// Historia: alguien le escribe al negocio por chat, el asistente contesta, aparta el lugar y confirma.
(function (G) {
  "use strict";
  const BEAT = 0.5, IRIS = 0.62, HOLD = 2.5, D = G.FILM_DATA || {}, FILES = D.files || [], VOICE = D.voice || {}, problems = [], warnings = [], cues = [], scenes = [];
  const fail = (s, m) => problems.push(`escena "${s.id}": ${m}`), warn = (s, m) => warnings.push(`escena "${s.id}": ${m}`);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const out = (x) => 1 - Math.pow(1 - cl(x), 3), io = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, inq = (x) => cl(x) * cl(x);
  // curvas de la casa (motion-lab/spring-curves, assets/spring-curves.js): u = segundos desde que arranca
  //   DS caer a su lugar (dropSettle; amount .25 = aterrizar, .45 = letras) · POP aparecer (popRing) · HIT reacción a un golpe (hitRecoil) · NOD cabeceo (turnNod)
  const SC = () => G.SpringCurves;
  const DS = (u, a = 1) => SC().dropSettle(u, { amount: a }), POP = (u, a = 1) => SC().popRing(u, { amount: a }), HIT = (u, a = 1) => SC().hitRecoil(u, { amount: a }), NOD = (u, a = 1) => SC().turnNod(u, { amount: a });
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)], esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"), list = (x) => (x == null ? [] : [].concat(x));

  // ── Colores: fondo claro, tinta oscura, el color del negocio y un acento ──
  const C = { bg: "#f6f4ef", ink: "#16181d", main: "#3b5bdb", accent: "#ffd25e", soft: "", paper: "#ffffff" };
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => "#" + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], k)).toString(16).padStart(2, "0")).join("");
  const lum = (c) => { const [r, g, b] = hex(c).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  G.colors = (o) => { for (const [k, v] of Object.entries(o || {})) { if (!(k in C) || k === "paper") problems.push(`colors: «${k}» no existe; usa bg, ink, main, accent y soft`); else if (!/^#[0-9a-f]{6}$/i.test(v)) problems.push(`color ${k}: «${v}» debe ser #rrggbb`); else C[k] = v; } return C; };
  const CAST = { ghosty: false };
  G.cast = (o) => { CAST.ghosty = !!(o && o.ghosty); };

  // ── Iconos: lienzo 100×100, sólo líneas ──
  const I = {
    calendar: '<rect x="14" y="22" width="72" height="64" rx="10"/><path d="M14 44H86M34 12V30M66 12V30"/>', clock: '<circle cx="50" cy="50" r="37"/><path d="M50 28V50L65 60"/>',
    chat: '<path d="M14 18H86V68H46L28 86V68H14Z"/><path d="M34 43H34.1M50 43H50.1M66 43H66.1"/>', heart: '<path d="M50 84Q12 58 14 36Q18 16 36 18Q46 20 50 32Q54 20 64 18Q82 16 86 36Q88 58 50 84Z"/>',
    star: '<path d="M50 12L61 38L89 40L67 58L74 86L50 71L26 86L33 58L11 40L39 38Z"/>', check: '<path d="M18 54L40 76L84 26"/>', bell: '<path d="M22 70V46Q22 20 50 20Q78 20 78 46V70L88 78H12Z"/><path d="M42 90H58"/>',
    store: '<path d="M18 46V88H82V46"/><path d="M10 40L20 14H80L90 40Q80 54 70 40Q60 54 50 40Q40 54 30 40Q20 54 10 40Z"/><path d="M42 88V64H58V88"/>', house: '<path d="M10 50L50 14L90 50"/><path d="M22 42V86H78V42"/><path d="M42 86V62H58V86"/>',
    scissors: '<circle cx="26" cy="76" r="12"/><circle cx="74" cy="76" r="12"/><path d="M33 66L70 14M67 66L30 14"/>', cup: '<path d="M16 34H70V62Q70 84 48 84H38Q16 84 16 62Z"/><path d="M70 42H78Q90 42 88 54Q86 66 70 64M34 10V20M52 10V20"/>',
    tooth: '<path d="M30 14Q14 14 14 34Q14 50 22 62Q26 88 34 88Q40 88 42 70Q44 60 50 60Q56 60 58 70Q60 88 66 88Q74 88 78 62Q86 50 86 34Q86 14 70 14Q60 14 50 20Q40 14 30 14Z"/>',
    wrench: '<path d="M62 12Q46 14 44 32Q44 38 46 42L14 74Q10 80 14 86Q20 90 26 86L58 54Q62 56 68 56Q86 54 88 38L74 46L62 38L58 24Z"/>', car: '<path d="M12 66V50L22 30H78L88 50V66Z"/><path d="M12 50H88"/><circle cx="28" cy="70" r="8"/><circle cx="72" cy="70" r="8"/>',
    paw: '<circle cx="24" cy="44" r="8"/><circle cx="42" cy="26" r="8"/><circle cx="62" cy="26" r="8"/><circle cx="78" cy="44" r="8"/><path d="M51 48Q76 68 66 82Q51 74 36 82Q26 68 51 48Z"/>',
    leaf: '<path d="M18 82Q14 30 82 16Q86 70 34 76Q26 78 18 82Z"/><path d="M18 82Q40 54 62 38"/>', bag: '<path d="M18 34H82L88 88H12Z"/><path d="M34 46V28Q34 12 50 12Q66 12 66 28V46"/>',
    gift: '<rect x="16" y="46" width="68" height="40" rx="5"/><path d="M10 30H90V46H10ZM50 30V86"/><path d="M50 30Q28 28 32 16Q42 8 50 30Q58 8 68 16Q72 28 50 30"/>', cake: '<path d="M16 86V56Q16 46 26 46H74Q84 46 84 56V86Z"/><path d="M16 64Q27 76 39 64Q50 76 61 64Q73 76 84 64"/><path d="M50 46V28"/><path d="M8 86H92"/>',
    people: '<circle cx="36" cy="32" r="15"/><path d="M8 84Q8 56 36 56Q64 56 64 84"/><path d="M66 18Q82 22 80 36Q78 46 68 47M76 60Q92 66 92 84"/>', truck: '<path d="M8 26H58V70H8ZM58 42H78L92 56V70H58"/><circle cx="26" cy="74" r="9" /><circle cx="74" cy="74" r="9" />',
    pin: '<path d="M50 90Q20 56 20 40A30 30 0 0 1 80 40Q80 56 50 90Z"/><circle cx="50" cy="40" r="10"/>', phone: '<rect x="28" y="8" width="44" height="84" rx="10"/><path d="M45 78H55"/>',
  };
  G.icons = (o) => Object.assign(I, o);
  const svg = (k, c, w = 8) => `<svg viewBox="0 0 100 100" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
  const isFile = (n) => /\.\w{3,4}$/.test(n);
  const known = (s, n) => { if (isFile(n) ? FILES.includes(n) : I[n]) return true; fail(s, isFile(n) ? `falta assets/${n}` : `no existe el icono "${n}". Hay: ${Object.keys(I).join(", ")}`); return false; };
  const art = (n, c) => (isFile(n) ? `<img src="assets/${esc(n)}" alt="">` : svg(n, c || C.main));
  const CHECK = (c, w = 76) => `<svg viewBox="0 0 76 76" width="${w}" height="${w}"><path d="M21 39l12 12 23-25" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // ── Texto: anchos medidos de Inter 500 y 700 (milésimas de em), para que nada se salga ──
  const A5 = {" ":267,"!":304,"\"":494,"#":639,"$":646,"%":993,"&":653,"'":313,"(":369,")":369,"*":521,"+":667,",":303,"-":462,".":303,"/":370,"0":646,"1":415,"2":616,"3":627,"4":656,"5":603,"6":630,"7":571,"8":629,"9":630,":":303,";":315,"<":667,"=":667,">":667,"?":527,"@":982,"A":709,"B":657,"C":733,"D":722,"E":603,"F":589,"G":748,"H":745,"I":272,"J":575,"K":688,"L":565,"M":913,"N":756,"O":767,"P":642,"Q":769,"R":648,"S":646,"T":653,"U":740,"V":709,"W":1003,"X":701,"Y":696,"Z":641,"[":369,"\\":370,"]":369,"^":477,"_":463,"`":337,"a":568,"b":618,"c":577,"d":618,"e":587,"f":379,"g":620,"h":602,"i":252,"j":252,"k":559,"l":252,"m":888,"n":602,"o":604,"p":618,"q":618,"r":387,"s":539,"t":340,"u":602,"v":575,"w":829,"x":557,"y":575,"z":559,"{":440,"|":346,"}":440,"~":667,"¡":304,"¿":527,"Á":709,"É":603,"Í":272,"Ñ":756,"Ó":767,"Ú":740,"Ü":740,"á":568,"é":587,"í":252,"ñ":602,"ó":604,"ú":602,"ü":602,"…":910,"·":303,"—":1000,"–":500,"“":474,"”":471,"‘":277,"’":277};
  const A7 = {" ":237,"!":338,"\"":551,"#":649,"$":655,"%":1016,"&":672,"'":339,"(":377,")":377,"*":559,"+":679,",":334,"-":468,".":334,"/":388,"0":674,"1":431,"2":629,"3":646,"4":676,"5":622,"6":649,"7":582,"8":651,"9":649,":":334,";":343,"<":679,"=":679,">":679,"?":560,"@":1016,"A":747,"B":662,"C":740,"D":722,"E":607,"F":587,"G":750,"H":747,"I":281,"J":584,"K":719,"L":565,"M":932,"N":762,"O":771,"P":648,"Q":777,"R":657,"S":655,"T":667,"U":732,"V":747,"W":1038,"X":738,"Y":731,"Z":664,"[":377,"\\":388,"]":377,"^":487,"_":476,"`":365,"a":581,"b":630,"c":588,"d":630,"e":596,"f":398,"g":632,"h":623,"i":271,"j":271,"k":580,"l":271,"m":913,"n":623,"o":613,"p":630,"q":630,"r":407,"s":560,"t":366,"u":623,"v":600,"w":850,"x":580,"y":602,"z":573,"{":469,"|":372,"}":469,"~":679,"¡":338,"¿":560,"Á":747,"É":607,"Í":281,"Ñ":762,"Ó":771,"Ú":732,"Ü":732,"á":581,"é":596,"í":271,"ñ":623,"ó":613,"ú":623,"ü":623,"…":1002,"·":334,"—":1000,"–":500,"“":540,"”":532,"‘":311,"’":311};
  const adv = (c, b) => { const T = b ? A7 : A5; if (T[c] != null) return T[c] / 1000; const p = c.codePointAt(0); return (p >= 0xfe00 && p <= 0xfe0f) || p === 0x200d || (p >= 0x1f3fb && p <= 0x1f3ff) ? 0 : p > 0x2100 ? 1.2 : .62; };
  const em = (s, b, ls) => [...String(s)].reduce((n, c) => n + adv(c, b) + ls, 0);

  // Títulos: «*palabra» va en negritas y «!palabra» en negritas con el color del negocio
  const words = (line) => String(line).split(/\s+/).filter(Boolean).map((w) => { const k = w[0] === "!" ? 2 : w[0] === "*" ? 1 : 0; return { w: k && w.length > 1 ? w.slice(1) : w, k }; });
  const plain = (line) => words(line).map((x) => x.w).join(" ");
  const lineEm = (l) => words(l).reduce((n, x, i) => n + em(x.w, x.k > 0, -.035) + (i ? .232 : 0), 0);
  const headSize = (lines, max, room = 920) => Math.round(Math.min(max, room / Math.max(.3, ...list(lines).map(lineEm))));
  function head(lines, { cy, max, room = 920, lh = 1.14, cls = "" }) {
    const L = list(lines), z = headSize(L, max, room), H = L.length * z * lh; let y = cy - H / 2;
    return `<div class="hd ${cls}">${L.map((l) => { const h = `<div class="hl" style="top:${Math.round(y)}px;font-size:${z}px">${words(l).map((x) => `<span class="m"><span class="wd k${x.k}">${esc(x.w)}</span></span>`).join(" ")}</div>`; y += z * lh; return h; }).join("")}</div>`;
  }
  // las palabras caen dentro de su renglón, una tras otra
  const drop = (el, t, gap = .08) => $$(".wd", el).forEach((w, i) => { const k = DS(t - i * gap, .45); w.style.transform = `translateY(${(1 - k) * 118}%)`; });
  const headOk = (s, v, name, max, chars, min = 1) => { const a = list(v); if (a.length < min) fail(s, `falta ${name}`); if (a.length > max) fail(s, `${name}: máximo ${max} renglones`); a.forEach((x) => { if (typeof x !== "string" || !x.trim()) fail(s, `${name}: cada renglón es un texto`); else if (plain(x).length > chars) fail(s, `${name}: «${plain(x).slice(0, 40)}» es muy largo (máximo ${chars} letras por renglón); acórtalo o pártelo`); }); return a; };
  const textOk = (s, v, name, chars) => { if (typeof v !== "string" || !v.trim()) return fail(s, `falta ${name}`); if (v.length > chars) fail(s, `${name}: «${v.slice(0, 40)}» es muy largo (máximo ${chars} letras)`); };

  // ── Burbujas de chat: el texto se parte con los anchos medidos ──
  const BF = 44, BLH = 58, BPX = 32, BPY = 22, BMAX = 560;
  const tw = (s, f = BF, b = false) => em(s, b, -.01) * f;
  const wrap = (s) => String(s).split("\n").flatMap((p) => { const o = []; let cur = ""; for (const w of p.split(/\s+/).filter(Boolean)) { const nx = cur ? cur + " " + w : w; if (cur && tw(nx) > BMAX) { o.push(cur); cur = w; } else cur = nx; } o.push(cur); return o; });
  const chipW = (x) => Math.round(Math.max(150, tw(x, 44, true) + 64));

  // ── Medidas: con Ghosty abajo, lo demás sube ──
  let L = {};
  const layout = () => (L = CAST.ghosty ? { bottom: 1120, cy: 690, foot: 1492, gs: 1.85, cardY: 964, deck: 948 } : { bottom: 1360, cy: 900, foot: 0, gs: 0, cardY: 1110, deck: 1060 });
  const PX = 90, PY = 230, PW = 900, HEAD = 128, CARD_W = 690, CARD_H = 190, CARD_X = (1080 - CARD_W) / 2;

  // conversación compartida: cada escena "chat" sigue donde se quedó la anterior
  let CHAT = null;
  function chatPlan(s, o) {
    if (!CHAT) CHAT = { items: [], y: 28, scroll: 0, contact: null, first: s.id };
    if (o.contact) CHAT.contact = o.contact; const ct = CHAT.contact;
    if (!ct) return fail(s, 'falta contact: { name: "Laura", note: "WhatsApp de tu negocio" } (en la primera escena chat)');
    textOk(s, ct.name, "contact.name", 22); if (ct.note) textOk(s, ct.note, "contact.note", 36); if (ct.photo) known(s, ct.photo);
    const M = list(o.msgs); if (!M.length || M.length > 5) return fail(s, "msgs: de 1 a 5 mensajes");
    const areaH = L.bottom - PY - HEAD, own = []; let c = .45, dots = false; s.nods = []; s.steps = []; s.picks = [];
    // sube lo justo para que se vea el último, y deja arriba una burbuja completa (nunca una a medias)
    const step = (at, bottom) => { const need = bottom + 26 - areaH, last = s.steps.length ? s.steps[s.steps.length - 1].target : CHAT.scroll; if (need <= 0) return s.steps.push({ at, target: last }); const tops = [...CHAT.items, ...own].filter((x) => x.kind === "in" || x.kind === "out").map((x) => x.y - 20).filter((y) => y >= need); s.steps.push({ at, target: Math.max(last, tops.length ? Math.min(...tops) : need) }); };
    for (const [i, m] of M.entries()) {
      const kind = m && (m.client != null ? "in" : m.reply != null ? "out" : m.status != null ? "status" : "");
      if (!kind) { fail(s, `msgs ${i + 1}: escribe { client: "…" }, { reply: "…" } o { status: "…" }`); continue; }
      const text = m.client ?? m.reply ?? m.status; if (typeof text !== "string" || !text.trim()) { fail(s, `msgs ${i + 1}: falta el texto`); continue; }
      if (text.length > (kind === "status" ? 32 : 120)) { fail(s, `msgs ${i + 1}: «${text.slice(0, 40)}» es muy largo (máximo ${kind === "status" ? 32 : 120} letras)`); continue; }
      if (kind === "status") { const w = Math.round(tw(text, 38) + 116); own.push({ kind, text, x: 840 - w, y: CHAT.y, w, h: 80, at: c, until: c + 1.1 }); step(c, CHAT.y + 80); c += 1.1; continue; }
      if (kind === "in" && !dots) { dots = true; own.push({ kind: "dots", x: 32, y: CHAT.y, w: 156, h: 96, at: c, until: c + .55 }); step(c, CHAT.y + 96); c += .55; }
      const lines = wrap(text), opts = kind === "out" ? list(m.options) : [], end = kind === "out" && m.end ? wrap(m.end) : [];
      if (lines.length > 4) fail(s, `msgs ${i + 1}: el mensaje ocupa ${lines.length} renglones; déjalo en 4 o menos`);
      if (opts.length > 3) fail(s, `msgs ${i + 1}: options: máximo 3`); opts.forEach((x) => { if (typeof x !== "string" || !x.trim() || x.length > 8) fail(s, `msgs ${i + 1}: cada opción es un texto corto (máximo 8 letras), «11:30»`); });
      if (m.options && kind !== "out") fail(s, `msgs ${i + 1}: options va en un reply`);
      const cw = opts.map(chipW), rowW = cw.reduce((a, b) => a + b, 0) + Math.max(0, cw.length - 1) * 16;
      const w = Math.round(Math.max(...lines.map((l) => tw(l)), ...end.map((l) => tw(l)), rowW) + 2 * BPX), h = lines.length * BLH + 2 * BPY + (opts.length ? 104 : 0) + end.length * BLH;
      const it = { kind, lines, opts, cw, end, x: kind === "in" ? 32 : 840 - w, y: CHAT.y, w, h, at: c, sn: s.n };
      own.push(it); CHAT.y += h + 24; step(c, it.y + h);
      if (kind === "in") {
        if (m.pick != null) { const src = [...CHAT.items, ...own].reverse().find((x) => x.opts && x.opts.includes(m.pick)); if (!src) fail(s, `msgs ${i + 1}: pick «${m.pick}» no está en las options de un reply anterior`); else s.picks.push({ src, j: src.opts.indexOf(m.pick), at: c + .3 }); }
        c += m.pick != null ? 1.25 : .95;
      } else {
        s.nods.push(c); c += 1.05 + (opts.length ? .45 : 0);
        if (m.react) { if ([...String(m.react)].length > 2) fail(s, `msgs ${i + 1}: react es un solo emoji`); it.react = { e: m.react, at: c }; CHAT.y += 34; step(c, it.y + h + 34); c += .55; }
      }
      if (kind === "out" && it.w > PW - 92) fail(s, `msgs ${i + 1}: la burbuja no cabe; acorta las opciones`);
    }
    for (const p of s.picks) { p.src.pick = { sn: s.n, at: p.at }; p.src.pickJ = p.j; }
    s.scrollFrom = CHAT.scroll; if (s.steps.length) CHAT.scroll = s.steps[s.steps.length - 1].target; s.firstChat = CHAT.first === s.id;
    s.items = [...CHAT.items.filter((x) => x.kind === "in" || x.kind === "out"), ...own]; s.own = own; CHAT.items.push(...own); s.contact = ct;
    return c;
  }
  function bubble(it, sn) {
    const own = it.sn === sn, base = `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px`;
    if (it.kind === "dots") return `<div class="bub in dots" style="${base}"><i></i><i></i><i></i></div>`;
    if (it.kind === "status") return `<div class="stat" style="${base}"><i class="spin"></i>${esc(it.text)}</div>`;
    const chips = it.opts.length ? `<div class="chips">${it.opts.map((x, j) => `<span class="chip" style="width:${it.cw[j]}px">${esc(x)}</span>`).join("")}</div>` : "";
    return `<div class="bub ${it.kind}${own ? " new" : ""}" style="${base}">${it.lines.map(esc).join("<br>")}${chips}${it.end.length ? `<div class="end">${it.end.map(esc).join("<br>")}</div>` : ""}</div>${it.react ? `<div class="react${own ? " new" : ""}" style="left:${it.x + 26}px;top:${it.y + it.h - 22}px">${esc(it.react.e)}</div>` : ""}`;
  }

  // ── Escenas ── check: qué necesita y cuánto tarda en armarse (s) · html · draw(t, el, escena, o) · hits: efectos · act: lo que hace Ghosty
  const card = (o, st = "") => `<div class="ev mine" style="${st}"><b>${esc(o.title)}</b><span>${esc(o.detail || "")}</span><em>${esc(o.time || "")}</em></div>`;
  const cardOk = (s, c, name) => { if (!c || typeof c !== "object") return fail(s, `falta ${name}: { title, detail, time }`); textOk(s, c.title, `${name}.title`, 18); if (c.detail) textOk(s, c.detail, `${name}.detail`, 24); if (c.time) textOk(s, c.time, `${name}.time`, 7); };
  const bgOf = { bg: () => C.bg, soft: () => mix(C.bg, C.main, .16), accent: () => mix(C.bg, C.accent, .55), paper: () => C.paper };

  const TYPES = {
    // el gancho, completo desde el primer cuadro: es la miniatura
    portada: { bg: "bg", mood: "intro", check(s, o) { headOk(s, o.lines, "lines", 4, 22, 2); return .5; },
      html: (s, o) => head(o.lines, { cy: L.cy - 40, max: 150 }),
      draw(t, e, s) { e.style.transform = `scale(${1 + .012 * t})`; },
      hits: () => (CAST.ghosty ? [[.9, "swish"], [1.35, "thud"]] : [[.4, "ding"]]),
      act: (g, a) => { g.enter(a + .9, { from: [540, -320], dur: .45 }); g.blink(a + 1.7); g.look(a + 2.0, "up"); g.happy(a + 2.4, { hold: .5 }); } },

    // «Te presentamos a / Nombre / el asistente de …»
    presenta: { bg: "bg", mood: "full", hit: true, check(s, o) { textOk(s, o.top, "top", 28); textOk(s, o.name, "name", 14); if (o.sub) textOk(s, o.sub, "sub", 32); return 1.4; },
      html(s, o) { const z = headSize([o.name], 290, 900), y = L.cy - 120; return `${head([o.top], { cy: y - z / 2 - 70, max: 76 })}<div class="big" style="top:${y - z / 2}px;font-size:${z}px;color:var(--main)">${esc(o.name)}</div>${o.sub ? head([o.sub], { cy: y + z / 2 + 80, max: 72, cls: "sub" }) : ""}`; },
      draw(t, e) { drop($(".hd", e), t); const b = $(".big", e), k = DS(t - .35, .45); b.style.opacity = cl((t - .35) / .06); b.style.transform = `translateY(${(1 - k) * 160}px) scale(${lerp(.6, 1, POP(t - .35, .6))}) rotate(${3 * NOD(t - .95)}deg)`; const u = $(".sub", e); if (u) drop(u, t - .85, .06); },
      hits: () => [[.05, "pop"], [.4, "slam"], [.9, "pop"]],
      act: (g, a) => { g.hopAnticipated(a + .15, { h: 90 }); g.wave(a + 1.45); g.proud(a + 2.3, { hold: .8 }); } },

    // las preguntas le caen al negocio
    mensajes: { bg: "soft", mood: "full", check(s, o) { headOk(s, o.lines, "lines", 2, 20); const b = list(o.bubbles); if (b.length < 2 || b.length > 4) fail(s, "bubbles: de 2 a 4 preguntas"); b.forEach((x) => (typeof x !== "string" || !x.trim() || x.length > 26) && fail(s, `bubbles: «${String(x).slice(0, 30)}» debe ser un texto de máximo 26 letras`)); return .3 + b.length * .4 + .7; },
      html(s, o) { const y0 = L.cy - 120; return head(o.lines, { cy: L.cy - 380, max: 140 }) + list(o.bubbles).map((x, i) => { const w = Math.round(tw(x) + 2 * BPX); return `<div class="bub in q" style="left:${i % 2 ? 930 - w : 90 + (i % 3) * 30}px;top:${y0 + i * 140}px;width:${w}px;height:${BLH + 2 * BPY}px">${esc(x)}</div>`; }).join(""); },
      draw(t, e) { drop($(".hd", e), t); $$(".q", e).forEach((q, i) => { const u = t - .3 - i * .4, k = DS(u, .25), d = i % 2 ? 1 : -1; q.style.opacity = cl(u / .05); q.style.transform = `translate(${(1 - k) * 900 * d}px,${Math.sin(Math.max(0, u - .5) * 2.4) * 12 * d}px) rotate(${lerp(9 * d, 2 * d, k)}deg)`; }); },
      hits: (o) => [[.05, "pop"], ...list(o.bubbles).map((_, i) => [.42 + i * .4, i % 2 ? "bloop" : "pop"])],
      act: (g, a, s, o) => { g.surprise(a + .35, { hold: .5 }); list(o.bubbles).forEach((_, i) => g.look(a + .6 + i * .4, i % 2 ? "right" : "left")); g.look(a + 1.2 + list(o.bubbles).length * .4, "center"); g.nod(a + 1.6 + list(o.bubbles).length * .4); } },

    // la plática en el WhatsApp del negocio
    chat: { bg: "bg", mood: "full", check: chatPlan,
      html(s) { const ct = s.contact, H = L.bottom - PY; return `<div class="panel" style="left:${PX}px;top:${PY}px;width:${PW}px;height:${H}px"><div class="bar"><div class="av">${ct.photo ? `<img src="assets/${esc(ct.photo)}" alt="">` : esc([...ct.name][0])}</div><div class="nm">${esc(ct.name)}</div>${ct.note ? `<div class="nt">${esc(ct.note)}</div>` : ""}</div><div class="area" style="height:${H - HEAD}px"><div class="list">${s.items.map((it) => bubble(it, s.n)).join("")}</div></div></div>`; },
      draw(t, e, s) {
        const p = $(".panel", e), k = DS(t - .02, .25); let r = 0; for (const a of s.nods) r += .9 * HIT(t - a - .22);
        p.style.transform = `translateY(${(1 - k) * (s.firstChat ? 560 : 150)}px) rotate(${r}deg)`;
        let v = s.scrollFrom, prev = s.scrollFrom; for (const st of s.steps) { v += (st.target - prev) * DS(t - st.at + .05, .3); prev = st.target; } $(".list", e).style.transform = `translateY(${-v}px)`;
        const B = $$(".list > *", e); let n = 0;
        s.items.forEach((it) => {
          const el = B[n++], rc = it.react ? B[n++] : null;
          if (it.kind === "dots" || it.kind === "status") { const u = t - it.at, on = u >= 0 && t < it.until + .12; el.style.visibility = on ? "inherit" : "hidden"; const kk = POP(u) * (1 - ss(it.until, it.until + .12, t)); el.style.transform = `scale(${kk})`;
            if (it.kind === "dots") $$("i", el).forEach((d, j) => { d.style.transform = `translateY(${-Math.abs(Math.sin((u - j * .09) * 9)) * 12}px)`; }); else $(".spin", el).style.transform = `rotate(${u * 540}deg)`; return; }
          if (it.sn === s.n) { const u = t - it.at; el.style.opacity = cl(u / .05);
            if (it.kind === "in") { const q = POP(u, .7); el.style.transform = `scale(${q})`; }
            else { const q = out(u / .5), z = DS(u, .25), dx = 450 - (it.x + it.w / 2); el.style.transform = `translate(${dx * (1 - q)}px,${(1 - z) * 520}px) scale(${lerp(.14, 1, ss(0, .5, u))})`; }
            $$(".chip", el).forEach((c, j) => { const q = POP(u - .3 - j * .1); c.style.transform = `scale(${it.kind === "out" ? q : 1})`; }); }
          if (it.pick) { const j = it.pickJ, c = $$(".chip", el)[j], on = it.pick.sn < s.n || (it.pick.sn === s.n && t >= it.pick.at); if (c) { c.classList.toggle("on", on); if (it.pick.sn === s.n) c.style.transform = `scale(${on ? lerp(1, 1.06, POP(t - it.pick.at)) : 1})`; } }
          if (rc) { const u = t - it.react.at, q = it.sn === s.n ? POP(u) : 1; rc.style.transform = `scale(${q * (1 + .16 * Math.sin(cl((u - .6) / .28) * Math.PI))})`; }
        });
      },
      hits(o, s) { const h = []; (s.own || []).forEach((it) => { if (it.kind === "dots") h.push([it.at, "tick"]); else if (it.kind === "status") h.push([it.at, "tick"], [it.at + .4, "tick"]); else if (it.kind === "in") h.push([it.at, "pop"]); else { h.push([it.at, "swish"], [it.at + .3, "bloop"]); it.opts.forEach((_, j) => h.push([it.at + .32 + j * .1, "tick"])); if (it.react) h.push([it.react.at, "pop"]); } }); (s.picks || []).forEach((p) => h.push([p.at, "ding"])); return h; },
      act(g, a, s) { let first = true; (s.own || []).forEach((it) => { const t = a + it.at;
          if (it.kind === "dots") g.look(t, "upLeft");
          else if (it.kind === "in") { if (first) g.surprise(t + .05, { hold: .45 }); else g.lean(t, "left", { hold: .5, deg: 6, dx: 12 }); first = false; }
          else if (it.kind === "status") g.work(t, { lines: 2, lineDur: .5 });
          else { g.nod(t + .15, { times: 2, dur: .6 }); if (it.react) g.happy(a + it.react.at, { hold: .6 }); } });
        (s.picks || []).forEach((p) => g.happy(a + p.at, { hold: .5 })); } },

    // los horarios: unos ocupados, otros libres
    horarios: { bg: "accent", mood: "calm", check(s, o) { headOk(s, o.lines, "lines", 2, 20); const a = list(o.slots), b = list(o.busy); if (a.length < 2 || a.length > 6) fail(s, "slots: de 2 a 6 horarios"); a.forEach((x) => (typeof x !== "string" || !x.trim() || x.length > 6) && fail(s, `slots: «${x}» debe ser corto (máximo 6 letras), «11:30»`)); b.forEach((x) => !a.includes(x) && fail(s, `busy: «${x}» no está en slots`)); if (b.length >= a.length) fail(s, "deja al menos un horario libre (fuera de busy)"); return 1.1 + a.length * .09 + b.length * .12 + .5; },
      html(s, o) { const a = list(o.slots), n = a.length, per = n > 4 ? 3 : n, w = n > 4 ? 270 : Math.min(230, Math.floor((920 - (n - 1) * 20) / n)), y0 = L.cy + 120, z = Math.min(56, Math.floor((w - 36) / Math.max(...a.map((x) => em(x, true, -.02))))); s.busyAt = [];
        return head(o.lines, { cy: L.cy - 190, max: 140 }) + a.map((x, i) => { const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), c = i % per; return `<div class="hr${list(o.busy).includes(x) ? " busy" : ""}" style="left:${540 - (inRow * w + (inRow - 1) * 20) / 2 + c * (w + 20)}px;top:${y0 + r * 136}px;width:${w}px;font-size:${z}px">${esc(x)}<u></u></div>`; }).join(""); },
      draw(t, e, s, o) { drop($(".hd", e), t); const H = $$(".hr", e), busy = list(o.busy); let bi = 0, fi = 0; const B = 1.0 + H.length * .09;
        H.forEach((h, i) => { const k = DS(t - .2 - i * .09, .25), d = i < H.length / 2 ? -1 : 1, isB = h.classList.contains("busy"); let sc = 1, op = 1;
          if (isB) { const u = t - B - bi++ * .12; $("u", h).style.transform = `scaleX(${out(u / .2)})`; op = lerp(1, .45, ss(0, .25, u)); sc = lerp(1, .9, ss(0, .25, u)); }
          else { const u = t - B - busy.length * .12 - .2 - fi++ * .1; h.classList.toggle("free", u >= 0); sc = lerp(1, 1.04, POP(u)); }
          h.style.opacity = op; h.style.transform = `translateX(${(1 - k) * 900 * d}px) rotate(${(1 - k) * 10 * d}deg) scale(${sc})`; }); },
      hits(o) { const a = list(o.slots), b = list(o.busy), B = 1.0 + a.length * .09; return [[.2, "whoosh"], ...b.map((_, i) => [B + i * .12, "tick"]), ...a.filter((x) => !b.includes(x)).map((_, i) => [B + b.length * .12 + .2 + i * .1, "ding"])]; },
      act: (g, a, s, o) => { const B = 1.0 + list(o.slots).length * .09; g.think(a + .1, { hold: B - .6 }); g.shake(a + B, { times: 2, dur: .6 }); g.happy(a + B + list(o.busy).length * .12 + .25, { hold: .7 }); } },

    // la cita cae: el lugar ya es suyo
    aparta: { bg: "soft", mood: "calm", check(s, o) { headOk(s, o.lines, "lines", 2, 20); cardOk(s, o.card, "card"); return 1.4; },
      html: (s, o) => head(o.lines, { cy: CAST.ghosty ? L.cy - 120 : L.cy - 200, max: 138 }) + card(o.card, `left:${CARD_X}px;top:${L.cardY}px;width:${CARD_W}px;height:${CARD_H}px`),
      draw(t, e) { drop($(".hd", e), t); const c = $(".ev", e), u = t - .2, f = u < .42 ? -1400 * (1 - inq(u / .42)) : u < .76 ? -70 * Math.sin((u - .42) / .34 * Math.PI) : 0; c.style.transform = `translateY(${f}px) rotate(${u < .42 ? lerp(-8, 0, u / .42) : 1.6 * HIT(u - .42)}deg)`; },
      hits: () => [[.2, "whoosh"], [.62, "thud"], [.96, "thud"]],
      act: (g, a) => { g.look(a + .1, "up"); g.land(a + .62, { k: .14 }); g.surprise(a + .7, { hold: .3 }); g.proud(a + 1.6, { hold: .8 }); } },

    // la agenda del día y la cita nueva entra en su hueco
    agenda: { bg: "bg", mood: "big", hit: true, check(s, o) { textOk(s, o.day, "day", 16); if (o.count) { const c = list(o.count); if (c.length !== 2) fail(s, 'count: dos textos, antes y después: ["2 citas", "3 citas"]'); c.forEach((x) => textOk(s, x, "count", 12)); } const ev = list(o.events); if (ev.length < 2 || ev.length > 4) fail(s, "events: de 2 a 4 citas"); ev.forEach((x, i) => cardOk(s, x, `events ${i + 1}`)); if (ev.filter((x) => x && x.added).length !== 1) fail(s, "events: marca con added: true la cita nueva (sólo una)"); return 1.42 + .95; },
      html(s, o) { const ev = list(o.events), n = ev.length, rh = Math.min(220, Math.floor((L.deck - PY - 150) / n)), eh = rh - 22, z = Math.min(1, eh / 190), ai = ev.findIndex((x) => x.added); s.slot = { x: PX + 150, y: PY + 150 + ai * rh, w: 690, h: eh, z };
        return `<div class="panel ag" style="left:${PX}px;top:${PY}px;width:${PW}px;height:${150 + n * rh}px"><div class="day">${esc(o.day)}</div>${o.count ? `<div class="cnt"><span class="c0">${esc(o.count[0])}</span><span class="c1">${esc(o.count[1])}</span></div>` : ""}${ev.map((x, i) => `<div class="tm" style="top:${150 + i * rh + 14}px">${esc(x.time || "")}</div>${x.added ? `<div class="ev slot" style="left:150px;top:${150 + i * rh}px;width:690px;height:${eh}px"></div>` : `<div class="ev other" style="left:150px;top:${150 + i * rh}px;width:690px;height:${eh}px;font-size:${Math.round(44 * z)}px"><b>${esc(x.title)}</b><span>${esc(x.detail || "")}</span><em>${esc(x.time || "")}</em></div>`}`).join("")}</div>`
          + `<div class="conf">${Array.from({ length: 34 }, (_, i) => `<i style="background:${[C.main, C.accent, mix(C.main, C.bg, .5), mix(C.accent, C.main, .4), C.ink][i % 5]};border-radius:${i % 2 ? "50%" : "6px"}"></i>`).join("")}</div>`
          + card(ev[ai], `left:${CARD_X}px;top:${L.cardY}px;width:${CARD_W}px;height:${CARD_H}px`).replace('class="ev mine"', 'class="ev mine thrown"').replace("</div>", `<div class="ok">${CHECK(C.ink)}</div></div>`); },
      draw(t, e, s) {
        const T0 = 1.42, p = $(".panel", e), k = DS(t, .25); p.style.transform = `translateY(${(1 - k) * -140}px) scale(${1 + .018 * HIT(t - T0)})`; p.style.opacity = cl(t / .1);
        const sl = $(".slot", e); sl.style.opacity = t < T0 ? .55 + .45 * Math.abs(Math.sin(t * 5)) : 0;
        $$(".other", e).forEach((x) => { const below = parseFloat(x.style.top) > s.slot.y - PY; x.style.transform = `translateY(${(below ? 16 : -16) * HIT(t - T0)}px)`; });
        const c = $(".thrown", e), S = s.slot, sx = S.x - CARD_X, sy = S.y - L.cardY, peak = Math.min(0, sy) - 280, c1 = .86, c2 = 1.14; let x = 0, y = 0, sc = 1, r = 0;
        if (t < c1) y = 26 * ss(.7, c1, t); else if (t < c2) { y = lerp(26, peak, out((t - c1) / (c2 - c1))); } else if (t < T0) y = lerp(peak, sy, inq((t - c2) / (T0 - c2))); else y = sy - 8 * HIT(t - T0);
        const q = ss(c1, T0, t); x = sx * q; r = t > c1 && t < T0 ? -7 * Math.sin((t - c1) / (T0 - c1) * Math.PI * 2) : 0; sc = lerp(1, S.h / CARD_H, q);
        c.style.width = lerp(CARD_W, S.w, q) + "px"; c.style.height = lerp(CARD_H, S.h, q) + "px"; c.style.fontSize = lerp(44, 44 * S.z, q) + "px"; c.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`; void sc;
        $(".ok", c).style.transform = `scale(${POP(t - T0 - .2)})`;
        const c0 = $(".c0", e), c1e = $(".c1", e); if (c0) { const u = t - T0 - .1; c0.style.opacity = u < 0 ? 1 : 0; c1e.style.opacity = u < 0 ? 0 : 1; c1e.style.transform = `scale(${u < 0 ? .4 : lerp(.4, 1, POP(u))})`; }
        const cx = S.x + S.w / 2, cy = S.y + S.h / 2; $$(".conf i", e).forEach((d, i) => { const a = (i / 34) * 6.283 + (i % 5) * .11, rr = 420 + ((i * 97) % 260), u = t - T0 - (i % 3) * .02; if (u < 0) { d.style.opacity = 0; return; } const m = out(u / .6), g = u > .6 ? (300 + (i % 4) * 60) * inq((u - .6) / .7) : 0; d.style.opacity = 1 - ss(.6, 1.3, u); d.style.transform = `translate(${cx - 13 + Math.cos(a) * rr * 1.1 * m}px,${cy - 13 + Math.sin(a) * rr * m + g}px) rotate(${(200 + i * 20) * m}deg)`; });
      },
      hits: () => [[.55, "swish"], [.86, "whoosh"], [1.42, "slam"], [1.58, "ding"], [1.65, "ding"], [1.72, "ding"], [1.79, "ding"], [1.62, "coin"]],
      act: (g, a) => { g.look(a + .15, "up"); g.hopAnticipated(a + .5, { h: 70 }); g.celebrate(a + 1.47); g.sparkles(a + 1.45); g.nod(a + 2.7, { times: 2, dur: .6 }); } },

    // un título a pantalla completa, entre escena y escena
    titulo: { bg: "", mood: "full", check(s, o) { headOk(s, o.lines, "lines", 3, 20); if (o.bg && !bgOf[o.bg]) fail(s, 'bg: "soft", "accent", "bg" o "paper"'); return 1.1; },
      html: (s, o) => head(o.lines, { cy: L.cy - 40, max: 150 }),
      draw(t, e) { drop($(".hd", e), t); $(".hd", e).style.transform = `scale(${1 + .012 * Math.max(0, t - .3)})`; },
      hits: () => [[.05, "swish"], [.4, "pop"]],
      act: (g, a) => { g.hop(a + .25, { h: 70 }); g.nod(a + 1.2, { times: 2, dur: .6 }); g.wink(a + 2.2, { hold: .5 }); } },

    // la frase final sube y cae la marca
    cierre: { bg: "bg", mood: "big", hit: true, check(s, o) { headOk(s, o.lines, "lines", 2, 18); textOk(s, o.url, "url", 30); if (o.note) textOk(s, o.note, "note", 44); if (!o.logo && !CAST.ghosty) fail(s, 'falta logo: un icono o el archivo del logo ("ref-1.png")'); if (o.logo) known(s, o.logo); return 3.9; },
      html(s, o) { const top = L.cy - 400, uy = o.logo ? L.cy + 170 : L.cy + 320, z = Math.min(64, Math.round(860 / Math.max(.3, em(o.url, true, -.02)))); return `<div class="g9">${head(o.lines, { cy: L.cy - 40, max: 160 })}</div>${o.logo ? (isFile(o.logo) ? `<div class="logo f" style="top:${top}px"><img src="assets/${esc(o.logo)}" alt=""></div>` : `<div class="logo i" style="top:${top + 20}px">${svg(o.logo, C.main, 7)}</div>`) : ""}<div class="url" style="top:${uy}px;font-size:${z}px">${esc(o.url)}</div>${o.note ? `<div class="note" style="top:${uy + 150}px">${esc(o.note)}</div>` : ""}`; },
      draw(t, e) { const F = 3.0; drop($(".hd", e), t - .15, .16); $(".g9", e).style.transform = `translateY(${-1100 * inq((t - F) / .3)}px)`;
        const lg = $(".logo", e); if (lg) { const q = POP(t - F - .2); lg.style.opacity = cl((t - F - .2) / .05); lg.style.transform = `translateY(${-10 * Math.sin(Math.max(0, t - F - .9) * 2.4)}px) scale(${q})`; }
        const u = $(".url", e), q = POP(t - F - .45); u.style.opacity = cl((t - F - .45) / .05); u.style.transform = `translateX(-50%) scale(${q * (1 + .03 * Math.sin(Math.max(0, t - F - 1.2) * 3))})`;
        const n = $(".note", e); if (n) { const k = DS(t - F - .65, .4); n.style.opacity = cl((t - F - .65) / .1) * .85; n.style.transform = `translateY(${(1 - k) * 90}px)`; } },
      hits: (o) => [...words(list(o.lines).join(" ")).map((_, i) => [.15 + i * .16, i % 2 ? "bloop" : "pop"]).slice(0, 5), [3.0, "whoosh"], [3.2, "slam"], [3.45, "pop"], [3.5, "ding"]],
      act: (g, a, s, o) => { g.happy(a + .4, { hold: .6 }); g.proud(a + 1.6, { hold: .8 }); if (!o.logo) { g.moveTo(a + 3.0, 540, 930, { dur: .6, s: 2.3 }); g.celebrate(a + 3.7); } else { g.look(a + 3.05, "up"); g.hopAnticipated(a + 3.3, { h: 110 }); } g.wink(a + 5.2, { hold: .5 }); } },

    libre: { bg: "bg", mood: "full", check(s, o) { if (typeof o.html !== "string" || !o.html.trim()) fail(s, "falta html"); if (o.draw && typeof o.draw !== "function") fail(s, "draw es una función (t, el, h)"); return o.build ?? 1; },
      html: (s, o) => o.html, draw(t, e, s, o) { if (o.draw) o.draw(t, e, G.Film.h); }, hits: () => [], act: (g, a) => { g.blink(a + .6); g.look(a + 1, "up"); g.look(a + 2, "center"); } },
  };

  G.scene = (id, o) => { const s = { id, o: o || {}, n: scenes.length }; if (scenes.some((x) => x.id === id)) problems.push(`el id de escena "${id}" está repetido`); scenes.push(s); };

  // ── Cuentas: cuánto dura cada escena, qué suena y qué falta. No toca la pantalla: build.mjs la usa para revisar ──
  let total = 0;
  function plan() {
    layout(); CHAT = null; let at = 0;
    if (scenes.length < 3) problems.push("pon al menos 3 escenas"); if (scenes[0] && scenes[0].o.type !== "portada") problems.push('la primera escena es type: "portada"');
    if (scenes.length && scenes[scenes.length - 1].o.type !== "cierre") problems.push('la última escena es type: "cierre"');
    if (lum(C.bg) < .6) problems.push(`colors.bg «${C.bg}» debe ser claro (casi blanco)`); if (contrast(C.ink, C.bg) < 7) problems.push(`colors.ink «${C.ink}» debe ser casi negro: no se lee sobre bg`);
    if (contrast(C.main, "#ffffff") < 3.2) problems.push(`colors.main «${C.main}» es muy claro: el texto blanco encima no se lee; usa un tono más fuerte`); if (contrast(C.accent, C.ink) < 6) warnings.push(`colors.accent «${C.accent}» es oscuro: lleva texto negro encima; usa un tono claro y vivo`);
    if (!C.soft) C.soft = mix(C.bg, C.main, .16);
    scenes.forEach((s, i) => { const o = s.o, T = TYPES[o.type]; if (!T) return problems.push(`escena "${s.id}": type "${o.type}" no existe. Hay: ${Object.keys(TYPES).join(", ")}`);
      if (o.type === "portada" && i > 0) fail(s, "la portada va sólo al principio"); if (o.type === "cierre" && i < scenes.length - 1) fail(s, "el cierre va sólo al final");
      const had = problems.length, build = T.check(s, o); if (problems.length > had) return;
      const v = o.voice && VOICE[o.voice]; if (o.voice && !v) fail(s, `voice: "${o.voice}" no está en lines.json`);
      if (o.extra != null && !(Number.isFinite(o.extra) && o.extra >= 0 && o.extra <= 10)) fail(s, "extra: segundos de más, de 0 a 10");
      let d = (o.type === "portada" ? .5 : build || 1) + HOLD + (o.extra || 0); if (v) d = Math.max(d, v.seconds + .75); d = Math.ceil(d / BEAT - 1e-6) * BEAT;
      s.start = at; s.voiceAt = at + .2; s.voiceEnd = v ? s.voiceAt + v.seconds : at; s.d = d; s.build = build; at = s.next = at + d; s.bg = o.bg || T.bg || ["soft", "accent"][s.n % 2];
      if (i > 0) cues.push({ t: +s.start.toFixed(3), s: "whoosh", p: .5 });
      (T.hits ? T.hits(o, s) : []).forEach(([t, n], j) => cues.push({ t: +(s.start + t).toFixed(3), s: n, p: [.5, .38, .62, .45, .55][j % 5] })); });
    total = +at.toFixed(3);
    return { seconds: total, beat: BEAT, problems, warnings, cues, scenes: scenes.map((s, i) => ({ id: s.id, label: s.o.label || s.id, start: s.start, next: s.next, beats: Math.round(s.d / BEAT), soft: !!s.o.soft, mood: s.o.soft ? "calm" : (TYPES[s.o.type] || {}).mood || "full", hit: i > 0 && !!(TYPES[s.o.type] || {}).hit, coda: s.o.type === "cierre" ? s.start + 3.2 : null, voice: s.o.voice || null, voiceAt: s.voiceAt, voiceEnd: s.voiceEnd })) };
  }

  function draw(t) {
    for (const s of scenes) { const last = s.n === scenes.length - 1, on = t >= s.start - 1e-4 && (last || t < s.next + IRIS); s.o_.style.display = on ? "block" : "none"; if (!on) continue;
      const u = t - s.start, T = TYPES[s.o.type]; if (s.n > 0) { const k = io(u / IRIS), R = 2300 * k; s.o_.style.clipPath = k >= 1 ? "none" : `circle(${R}px at 540px ${L.foot ? L.foot - 140 : 1180}px)`; s.ring.style.visibility = k > 0 && k < 1 ? "inherit" : "hidden"; const rr = R + 16, ry = L.foot ? L.foot - 140 : 1180; Object.assign(s.ring.style, { left: 540 - rr + "px", top: ry - rr + "px", width: 2 * rr + "px", height: 2 * rr + "px" }); s.m.style.transform = `scale(${lerp(1.07, 1, out(u / (IRIS + .2)))})`; }
      T.draw(Math.max(0, u), s.e, s, s.o);
      s.blobs.forEach((b, i) => { b.style.transform = `translate(${(i ? -1 : 1) * 160 * Math.sin(t * .23 + i * 2)}px,${120 * Math.cos(t * .19 + i)}px)`; }); }
    if (GH) GH.style.visibility = t >= GH_AT ? "inherit" : "hidden";
  }

  let GH = null, GH_AT = 0;
  function finish() {
    plan(); if (problems.length) throw new Error(problems.join("\n")); const R = document.documentElement.style, root = document.getElementById("root");
    const rgb = hex(C.ink).join(",");
    for (const [k, v] of Object.entries({ ...C, tint: mix(C.bg, C.main, .18), line: mix(C.ink, C.bg, .86), mute: mix(C.ink, C.bg, .45), panelbg: mix(C.bg, C.main, .08), shade: `rgba(${rgb},.12)`, shade2: `rgba(${rgb},.22)`, soft2: mix(C.bg, C.accent, .55) })) R.setProperty("--" + k, v);
    scenes.forEach((s, i) => { const o = (s.o_ = document.createElement("div")), m = (s.m = document.createElement("div")), e = (s.e = document.createElement("div")); o.className = "o"; o.style.zIndex = 10 + i; o.style.background = bgOf[s.bg] ? bgOf[s.bg]() : C.bg; m.className = e.className = "e"; e.id = "e-" + s.id;
      o.innerHTML = `<div class="blob" style="left:-420px;top:-360px;background:${s.bg === "soft" ? mix(C.bg, C.main, .26) : mix(C.bg, C.main, .1)}"></div><div class="blob" style="left:420px;top:1160px;background:${s.bg === "accent" ? mix(C.bg, C.accent, .8) : mix(C.bg, C.accent, .3)}"></div>`; s.blobs = $$(".blob", o);
      e.innerHTML = TYPES[s.o.type].html(s, s.o); m.appendChild(e); o.appendChild(m); root.appendChild(o);
      const ring = (s.ring = document.createElement("div")); ring.className = "ring"; ring.style.zIndex = 10 + i; root.appendChild(ring); });
    const clock = { _t: 0, get t() { return this._t; }, set t(v) { this._t = v; draw(v); } }, tl = gsap.timeline({ paused: true }); tl.fromTo(clock, { t: 0 }, { t: total, duration: total, ease: "none" }, 0);
    if (CAST.ghosty && D.ghosty) {
      root.insertAdjacentHTML("beforeend", `<svg id="ghosty" viewBox="0 0 1080 1920" width="1080" height="1920" style="position:absolute;left:0;top:0;z-index:200;overflow:visible">${D.ghosty}</svg>`); GH = document.getElementById("ghosty");
      const g = GhostyRig.create(tl, { root: "#ghosty" }); g.place(540, L.foot, L.gs); GH_AT = TYPES[scenes[0].o.type] === TYPES.portada ? .9 : 0; g.idle(GH_AT + .5, total, { amp: 7, period: 1.7 });
      // cada gesto se anota con lo que dura; donde quede un hueco de más de 1.2 s entra un parpadeo o una mirada
      const LONG = { surprise: 1.1, think: 1.95, celebrate: 1.9, hop: .65, hopAnticipated: 1.2, happy: 1.1, proud: 1.4, nod: .8, shake: .9, wave: .7, land: .7, wink: .6, moveTo: .6, enter: .5, lean: 1.3, work: 1.1, look: .25, blink: .15 };
      const log = [], R = new Proxy(g, { get: (o, k) => (typeof o[k] === "function" && LONG[k] ? (t, ...x) => { log.push([t, t + (k === "think" ? (x[0]?.hold ?? 1.5) + .45 : k === "work" ? (x[0]?.lines ?? 3) * (x[0]?.lineDur ?? .55) : LONG[k])]); o[k](t, ...x); return R; } : o[k]) });
      scenes.forEach((s) => { const T = TYPES[s.o.type]; if (T.act) T.act(R, s.start, s, s.o); });
      log.sort((a, b) => a[0] - b[0]); let busy = GH_AT + .5, f = 0; const FILL = ["blink", "left", "right", "center", "blink", "up", "center"];
      for (const [t0, t1] of [...log, [total - .2, total]]) { while (t0 - busy > 1.2) { busy += .9; const k = FILL[f++ % FILL.length]; if (k === "blink") g.blink(busy); else g.look(busy, k); busy += .25; } busy = Math.max(busy, t1); }
      g.finalize(total);
    }
    draw(0); G.__timelines = G.__timelines || {}; G.__timelines.main = tl;
  }
  G.Film = { plan, finish, h: { cl, lerp, ss, out, io, spring: (u) => DS(u, .45), pop: POP, hit: HIT, curves: G.SpringCurves, $, $$, colors: C, BEAT, drop } };
})(window);

// score.js — el cerebro de paper-cut: función pura de scene.json. Decide cuándo entra cada cosa, de qué tamaño van las
// letras y dónde quedan. Lo usan el motor (navegador), el sonido y el candado (node): los tres ven lo mismo.
// Necesita assets/letters.js cargado antes (anchos de letra).
(function (G) {
  "use strict";
  const W = 1080, H = 1920, FPS = 30, DRAW = 15, COVER = 0.6; // COVER = lo que tarda una cortina en tapar
  const COLORS = { indigo: "#5158F6", yellow: "#FFD75E", lime: "#BFDD78", teal: "#64D0C5", pink: "#E85D9A", orange: "#FFAB61", lila: "#B4B3E4", cream: "#F6F1E6", ink: "#1E1D1C", white: "#FFFFFF", green: "#3FA66B", red: "#D9483B", brown: "#A9713F", tan: "#A9713F", peach: "#FFAB61", fair: "#F6F1E6", ginger: "#D9483B", blond: "#FFD75E", black: "#1E1D1C" };
  // con marca, los nombres de siempre toman SUS colores (piel y pelo no cambian)
  const BRAND = { brand: "main", indigo: "main", pink: "main", dark: "dark", ink: "dark", teal: "dark", accent: "accent", yellow: "accent", orange: "accent", soft: "soft", cream: "soft", lime: "soft", lila: "soft" }, HEX = /^#[0-9a-f]{6}$/i;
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
  const AREA = (type, hasGhosty, logo) => { const a = AREA0(type, hasGhosty); return logo ? { ...a, y0: type === "cta" ? 370 : Math.max(a.y0, 260) } : a; };
  const AREA0 = (type, hasGhosty) => type === "title" ? (hasGhosty ? { y0: 240, y1: 960, w: 880 } : { y0: 420, y1: 1400, w: 880, kmax: 270 }) : type === "cta" ? { y0: 220, y1: 830, w: 880 } : type === "stage" ? { y0: 180, y1: 600, w: 880, v: 0.35 } : { y0: 180, y1: 600, w: 880 };

  // ---- objetos de la escena libre: dónde está cada uno en t (misma cuenta para el dibujo y para el candado) ----
  function itemState(it, t) {
    const u = t - it.t; if (u < 0) return null;
    let x = it.x, y = it.y, r = (it.rot || 0) * Math.PI / 180, s = 1;
    const e = spring(u, 2.1, 0.5);
    if (it.in === "drop") { const f = 0.3; y = u < f ? lerp(-200, it.y, (u / f) ** 2) : it.y - Math.abs(Math.sin((u - f) * 9)) * 70 * Math.exp(-(u - f) * 6); r += 0.16 * Math.exp(-u * 5) * Math.cos(u * 14); }
    else if (it.in === "left") { x = lerp(-260, it.x, e); r += (1 - e) * -0.5; } else if (it.in === "right") { x = lerp(W + 260, it.x, e); r += (1 - e) * 0.5; }
    else if (it.in === "up") { y = lerp(H + 260, it.y, e); r += (1 - e) * 0.25; }
    else if (it.in === "toss") { const k = clamp(u / 0.6), sx = it.x < W / 2 ? -200 : W + 200; x = lerp(sx, it.x, ease(k)); y = lerp(1500, it.y, k) - Math.sin(k * Math.PI) * 520; if (it.ceil) y = Math.max(y, Math.min(it.y, it.ceil)); r += (1 - k) * 4 * Math.sign(it.x - sx); if (k >= 1) y -= Math.abs(Math.sin((u - 0.6) * 10)) * 30 * Math.exp(-(u - 0.6) * 6); }
    else s = u < 0.001 ? 0 : spring(u, 2.5, 0.4);
    for (const m of it.moves) { const d = t - m.t; if (d <= 0) break; const k = m.how === "arc" ? ease(d / 0.55) : m.how === "slide" ? out(d / 0.5) : spring(d, 1.9, 0.5);
      const nx = m.x ?? x, ny = m.y ?? y; const px = x, py = y; x = lerp(px, nx, k); y = lerp(py, ny, k) - (m.how === "arc" ? Math.sin(clamp(d / 0.55) * Math.PI) * 260 : 0); if (m.rot != null) r = lerp(r, (m.rot * Math.PI) / 180, k); if (m.size) s *= lerp(1, m.size / it.size, k); }
    if (it.do === "sway") r += Math.sin(u * 3.1) * 0.07; if (it.do === "hop") y -= Math.abs(Math.sin(u * 4.2)) * 34; if (it.do === "shake") { x += Math.sin(u * 47) * 5; r += Math.sin(u * 39) * 0.035; } if (it.do === "spin") r += u * 1.4;
    if (it.leave != null && t > it.leave) { const k = inn((t - it.leave) / 0.45); y -= 1700 * k; r += k * 0.8; }
    return { x, y, r, s };
  }

  const floorOf = (L, size) => (L.length ? Math.max(...L.map((l) => l.y)) + size * 0.5 + 20 : 0); // lo que vuela pasa por debajo del texto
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
      let prev = t0 - 0.4; const lines = fitLines(L, area).map((l, j) => { const auto = heard(l.text) ?? t0 - 0.02 + j * (fast ? 0.34 : 0.5), t = Math.max(prev + 0.2, when(l, j === 0 ? Math.min(auto, t0 - 0.1) : auto)); prev = t; return { ...l, t, color: l.color || (j % 2 ? second : first), seed: i * 5 + j + 2 }; });
      const hold = (s) => Math.max(fast ? 1.15 : 1.5, s.replace(/ \/ /g, " ").split(/\s+/).length * (fast ? 0.38 : 0.45));
      lines.forEach((l) => { dur = Math.max(dur, l.t - t0 + 0.3 + hold(l.text) + tail); });
      const o = { ...sc, i, type: TYPES[sc.type] ? sc.type : "title", bg, t0, lead, v, lines, marks: {} }, M = o.marks;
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
      if (o.type === "stage") o.items = list(sc.items, 14).map((x, j) => { const t = when(x, t0 + 0.25 + j * 0.28); return { ...x, x: Number(x.x ?? 540), y: Number(x.y ?? 1100), size: Number(x.size) || 260, in: ITEM_IN.includes(x.in) ? x.in : "pop", do: ITEM_DO.includes(x.do) ? x.do : "sway", color: vis(x.color || ["pink", "teal", "orange", "lime", "indigo"][j % 5], bg), t, moves: list(x.moves, 5).map((m) => ({ ...m, t: when(m, t + 0.8) })).sort((a, b) => a.t - b.t), leave: x.leave != null ? t0 + Number(x.leave) : x.leaveOn != null ? when({ on: x.leaveOn }, null) : null, tagOff: x.tagOffOn != null || x.tagOffAt != null ? when({ on: x.tagOffOn, at: x.tagOffAt }, t + 1) : null, cheer: x.cheerOn != null || x.cheerAt != null ? when({ on: x.cheerOn, at: x.cheerAt }, t + 1) : null, who: x.who ?? j, ceil: floorOf(lines, Number(x.size) || 260), seed: i * 20 + j }; });
      if (o.type === "stage") o.items.forEach((x) => (dur = Math.max(dur, x.t - t0 + 0.8 + tail, ...x.moves.map((m) => m.t - t0 + 0.7 + tail))));
      if (sc.prop && o.type !== "stage") { const p = typeof sc.prop === "string" ? { what: sc.prop } : sc.prop; o.propItem = { ...p, x: p.x ?? (hasG ? 800 : 540), y: p.y ?? 1290, size: p.size || (hasG ? 300 : 520), in: ITEM_IN.includes(p.in) ? p.in : "toss", do: ITEM_DO.includes(p.do) ? p.do : "sway", color: vis(p.color || "pink", bg), moves: [], leave: null, ceil: floorOf(lines, p.size || 300), t: when(p, t0 + 0.45), seed: i * 20 + 19 }; }
      if (o.type === "cta") { const a = lines.length ? lines[lines.length - 1].t : t0; M.label = when(sc.urlOn ? { on: sc.urlOn } : null, Math.max(heard(sc.url || scene.url || "") ?? 0, a + 0.55)); dur = Math.max(dur, M.label - t0 + 2); o.n = hasG || !sc.people ? 0 : Math.round(clamp(Number(sc.people) || 5, 2, 6)); }
      if (hasG) { const base = o.type === "title" ? { x: sc.prop ? 340 : 540, y: 1600, size: 500 } : o.type === "cta" ? { x: 540, y: 1660, size: 470 } : { x: 190, y: 1600, size: 280 };
        const gt = when(g0, t0 + (o.type === "cta" ? 0.3 : o.type === "title" ? 0.2 : 0.5)), steps = [{ t: gt, do: o.type !== "cta" && POSES.includes(g0.do) ? g0.do : "float" }, ...(o.type === "cta" ? [{ t: M.label - 0.1, do: POSES.includes(g0.do) ? g0.do : "cheer" }] : []), ...list(g0.then, 4).map((s) => ({ t: when(s, gt + 1), do: POSES.includes(s.do) ? s.do : "float" }))].sort((a, b) => a.t - b.t);
        o.g = { x: Number(g0.x ?? base.x), y: Number(g0.y ?? base.y), size: Number(g0.size) || base.size, enter: ENTERS.includes(g0.enter) ? g0.enter : o.type === "title" ? "left" : "rise", t: gt, steps, look: Array.isArray(g0.look) ? g0.look : null }; }
      // los cortes caen en la música: medio segundo a 120 golpes por minuto
      dur = Math.ceil(dur * 2 - 0.001) / 2; o.seconds = dur; o.t1 = T = t0 + dur; o.cover = last ? null : COVERS.includes(sc.out) ? sc.out : COVERS[i % 4];
      // textos que se leen, con su caja y su rato en pantalla
      const end = last ? T : T - COVER + 0.06, tx = (text, x, y, w, h, t, color, on, gone = end) => texts.push({ scene: i, text, x: Math.round(x - w / 2), y: Math.round(y - h), w: Math.round(w), h: Math.round(h), t: +Math.max(t, t0).toFixed(2), end: +gone.toFixed(2), color, on, need: +hold(text).toFixed(2) });
      lines.forEach((l) => { tx(l.text, l.x, l.y, l.w, l.h, l.t + 0.25, l.color, bg); ev(l.t, "flick", { n: [...l.text].length }); });
      if (o.notes) o.notes.forEach((n, j) => { if (n.text.length > 2) tx(n.text, 540, 1000, 800, 400, n.t + 0.12, n.ink || "", n.color, j < o.notes.length - 1 ? o.notes[j + 1].t + 0.05 : end); if (n.t >= t0) ev(n.t + 0.12, "slap"); });
      if (o.cells) { ev(M.open, "fan", { n: o.cells.length }); ev(M.pick, "ding"); }
      if (o.type === "phone") { ev(M.up, "swish"); ev(M.press, "tap"); ev(M.press + 0.13, "win"); o.tags.forEach((x) => ev(x.t, "slap")); }
      if (o.type === "sheet") { ev(M.up, "swish"); ev(M.land - 0.95, "fly"); ev(M.land, "hit"); }
      if (o.type === "mark") { ev(M.up, "slap"); ev(M.mark, "swish"); }
      if (o.type === "inbox") { ev(M.up, "swish"); ev(M.land - 0.8, "fly"); ev(M.land, "win"); }
      if (o.type === "crew") { if (!o.seen) o.in.forEach((q) => { ev(q, "pop"); if (o.tag) ev(q + 0.16, "tap"); }); if (o.seal) { ev(M.seal, "hit"); ev(M.seal + 0.04, "win"); tx(o.seal, 540, 1500, 400, 260, M.seal + 0.1, "white", "pink"); } }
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
      s.lines.forEach((l) => { if (contrast(C[l.color] || C.ink, bg) < 2.1) add(`${w}.lines`, `«${l.text}» en ${l.color} casi no se ve sobre ${s.bg}`); if (l.x - l.w / 2 < SAFE.left || l.x + l.w / 2 > SAFE.right) add(`${w}.lines`, `«${l.text}» se sale de la orilla segura`); });
      if (s.g) { if (["lila", "indigo"].includes(s.bg)) add(`${w}.bg`, `Ghosty es lila y se pierde sobre ${s.bg}: cambia el fondo`); const q = s.g, hw = q.size * 0.43; if (q.x - hw < 20 || q.x + hw > 1060 || q.y > 1700 || q.y - q.size < 120) add(`${w}.ghosty`, "se sale de cuadro en reposo"); s.lines.forEach((l) => { if (q.y - q.size * 0.97 < l.y - 8 && q.y > l.y - l.h && q.x + hw > l.x - l.w / 2 && q.x - hw < l.x + l.w / 2) add(`${w}.ghosty`, `tapa «${l.text}»: bájalo o hazlo más chico`); }); }
      const obj = s.type === "stage" ? s.items : s.propItem ? [s.propItem] : [];
      obj.forEach((x, j) => { const q = `${w}.${s.type === "stage" ? `items[${j}]` : "prop"}`, hit = new Set(); for (let t = x.t + 0.7; t < s.t1 - COVER; t += 0.1) { const p = itemState(x, t), r = x.size * 0.44 * p.s; if (x.leave != null && t > x.leave) break; s.lines.forEach((l) => { if (t > l.t && p.x + r > l.x - l.w / 2 && p.x - r < l.x + l.w / 2 && p.y + r > l.y - l.h && p.y - r < l.y) hit.add(l.text); }); } hit.forEach((tx) => add(q, `tapa «${tx}»: muévelo (los renglones acaban en y=${Math.round(Math.max(...s.lines.map((l) => l.y)))})`));
        const e = itemState({ ...x, do: "still" }, s.t1 - COVER), r = x.size * 0.4; if (x.leave == null && (e.x - r < 0 || e.x + r > W || e.y + r > 1840)) add(q, `queda cortado por la orilla (x=${Math.round(e.x)}, y=${Math.round(e.y)}, size=${x.size})`); });
      if (s.g && obj.length) obj.forEach((x, j) => { const e = itemState({ ...x, do: "still" }, s.t1 - COVER); if (x.leave == null && Math.abs(e.x - s.g.x) < s.g.size * 0.36 + x.size * 0.36 && e.y + x.size * 0.36 > s.g.y - s.g.size && e.y - x.size * 0.36 < s.g.y) add(`${w}.${s.type === "stage" ? `items[${j}]` : "prop"}`, "queda encimado con Ghosty: sepáralos"); });
    });
    // escenas libres: con objetos grandes y siempre pasando algo
    S.scenes.forEach((s, i) => { if (s.type !== "stage") return; const big = Math.max(...s.items.map((x) => x.size)); if (big < 380) add(`escena ${i + 1}`, `el objeto más grande mide ${big}: se ve vacía; el protagonista va de 420 a 620`);
      const beats = [s.t0, ...s.lines.map((l) => l.t), ...s.items.flatMap((x) => [x.t, ...x.moves.map((m) => m.t), ...(x.leave != null ? [x.leave] : [])]), ...(s.g ? s.g.steps.map((q) => q.t) : []), s.t1 - COVER].sort((a, b) => a - b); for (let k = 1; k < beats.length; k++) if (beats[k] - beats[k - 1] > 1.5) { add(`escena ${i + 1}`, `no pasa nada entre ${(beats[k - 1] - s.t0).toFixed(1)} y ${(beats[k] - s.t0).toFixed(1)} s de la escena: agrega un moves, otro objeto o acórtala`); break; } });
    S.texts.forEach((t) => { if (t.end - t.t < t.need - 0.12) add(`escena ${t.scene + 1}`, `«${t.text}» se ve ${(t.end - t.t).toFixed(1)} s y hacen falta ${t.need} s para leerlo`); });
    const types = S.scenes.map((s) => s.type); types.forEach((t, i) => { if (i > 1 && t === types[i - 1] && t === types[i - 2]) add(`escena ${i + 1}`, `tercera «${t}» seguida: cambia de recurso`); });
    return [...new Set(E)];
  }
  G.PaperScore = { W, H, FPS, DRAW, COVER, COLORS, TYPES, PROPS, WORDED, MOODS, POSES, ENTERS, ITEM_IN, ITEM_DO, COVERS, SAFE, clamp, lerp, out, inn, ease, spring, hash, upper, asText, units, kern, printW, fitLines, itemState, resolve, problems, palette, contrast, visible };
})(globalThis);

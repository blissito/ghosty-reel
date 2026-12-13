/*
 * DataRace — carrera de datos («line chart race» y «bar chart race») seek-safe para HyperFrames.
 *
 * Todo sale de una función pura del tiempo: build(cfg) precalcula cada cuadro (fecha, valores, eje Y suavizado,
 * posiciones de etiquetas sin encimarse, rangos) y render(t) sólo LEE esas tablas. Un tween de GSAP en la
 * timeline pausada llama a render(t) en cada seek: nada de requestAnimationFrame ni reloj propio.
 *
 *   En index.html, en este orden: assets/gsap.min.js, assets/race.js y race.data.js
 *   (window.RACE = { … }, lo arma tools/datos.mjs desde un CSV/JSON).
 *   OJO: este archivo puede ir en línea dentro del HTML; nunca escribas una etiqueta de cierre de script aquí.
 *   const tl = gsap.timeline({ paused: true });
 *   const race = DataRace.mount(document.querySelector("#race"), window.RACE, tl);
 *   race.events  → [{ t, type: "overtake"|"era"|"enter", … }]  (para pegarles un SFX)
 *
 * En node (sin DOM): const { build } = require("./race.js"); build(cfg).events — lo usa tools/datos.mjs.
 */
(function (G) {
  "use strict";

  // ---------- fechas: todo se maneja en MESES (año*12 + mes-1 + día/31) ----------
  const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  function parseDate(s) {
    if (typeof s === "number" && isFinite(s)) return s * 12;
    const m = String(s).trim().match(/^(\d{4})(?:[-/](\d{1,2})(?:[-/](\d{1,2}))?)?$/);
    if (!m) throw new Error(`DataRace: fecha inválida «${s}» (usa AAAA, AAAA-MM o AAAA-MM-DD)`);
    return +m[1] * 12 + (m[2] ? +m[2] - 1 : 0) + (m[3] ? (+m[3] - 1) / 31 : 0);
  }
  const dateLabel = (d, gran, months) => {
    const y = Math.floor(d / 12 + 1e-6);
    if (gran === "year") return String(y);
    return `${(months || MES)[Math.min(11, Math.floor(d - y * 12 + 1e-6))]} ${y}`;
  };

  // ---------- números ----------
  const UNITS = {
    es: [[1e12, " bill."], [1e9, " mil M"], [1e6, " M"], [1e3, " mil"]],
    en: [[1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]],
  };
  function makeFormat(o = {}) {
    const locale = o.locale || "es-MX";
    const units = o.units || UNITS[locale.slice(0, 2)] || UNITS.en;
    return (v) => {
      if (v == null || !isFinite(v)) return "";
      let x = v / (o.div || 1), suf = o.suffix || "", dec = o.decimals;
      if (o.compact) {
        const u = units.find(([k]) => Math.abs(x) >= k);
        if (u) { x /= u[0]; suf = u[1] + suf; }
        if (dec == null) dec = Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 10 ? 1 : 2;
      }
      if (dec == null) dec = Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 10 ? 1 : 2;
      return (o.prefix || "") + x.toLocaleString(locale, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    };
  }

  // ---------- interpolación monótona (Fritsch–Carlson): suave y sin pasarse de los datos ----------
  function monotone(xs, ys) {
    const n = xs.length, m = new Array(n).fill(0), d = [];
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    if (n === 1) return (x) => (x < xs[0] ? null : ys[0]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
      if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return (x) => {
      if (x < xs[0] - 1e-9) return null;
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth01 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  // pasos «bonitos» 1-2-5: cada frame usa UNO y, al acercarse a 7 líneas, se funde con el siguiente
  const NICE = [1, 2, 5];
  const gridSteps = (max) => {
    const e = Math.floor(Math.log10(Math.max(max, 1e-12))), all = [];
    for (let k = e - 2; k <= e + 1; k++) for (const n of NICE) all.push(n * 10 ** k);
    const i = all.findIndex((s) => max / s <= 7), f = smooth01((max / all[i] - 5.5) / 1.5);
    return [[all[i], 1 - f], [all[i + 1], f]];
  };

  // ---------- normalizar la entrada ----------
  function normalize(cfg) {
    if (!cfg) throw new Error("DataRace: falta la configuración (window.RACE)");
    if (!cfg.source || !String(cfg.source).trim()) throw new Error("DataRace: falta `source` — la fuente se cita en pantalla siempre (datos reales, nunca inventados)");
    const series = (cfg.series || []).map((s, i) => ({ id: String(s.id), name: s.name || String(s.id), color: s.color || ["#9A99EA", "#8AD7C9", "#EDC75A", "#E4AE8E", "#F2F5F4", "#7CA8F0", "#F08AB3", "#B5E37C"][i % 8], logo: s.logo || null, badge: s.badge || String(s.name || s.id).slice(0, 2).toUpperCase() }));
    const byId = Object.fromEntries(series.map((s) => [s.id, s]));
    const pts = {};
    for (const r of cfg.rows || []) {
      const [sid, f, v] = Array.isArray(r) ? r : [r.series ?? r.serie, r.fecha ?? r.date, r.valor ?? r.value];
      if (v == null || v === "" || !isFinite(+v)) continue;
      const id = String(sid);
      if (!byId[id]) { byId[id] = { id, name: id, color: "#9A99EA", logo: null, badge: id.slice(0, 2).toUpperCase() }; series.push(byId[id]); }
      (pts[id] = pts[id] || []).push([parseDate(f), +v, String(f)]);
    }
    let gran = "year";
    for (const id in pts) {
      pts[id].sort((a, b) => a[0] - b[0]);
      if (pts[id].some((p) => /[-/]/.test(p[2]))) gran = "month";
    }
    const live = series.filter((s) => pts[s.id] && pts[s.id].length);
    if (!live.length) throw new Error("DataRace: no hay filas con valores (series, fecha, valor)");
    for (const s of live) s.f = monotone(pts[s.id].map((p) => p[0]), pts[s.id].map((p) => p[1]));
    for (const s of live) { s.d0 = pts[s.id][0][0]; s.d1 = pts[s.id][pts[s.id].length - 1][0]; }
    return { series: live, pts, gran: cfg.granularity || gran };
  }

  // ---------- layout por formato (zonas seguras de TikTok en 9:16) ----------
  const FORMATS = {
    "9:16": { W: 1080, H: 1920, box: { x: 60, y: 250, w: 860, h: 1140 } }, // TikTok tapa y<240, y>1400 y x>930 entre y 880–1400
    "4:5": { W: 1080, H: 1350, box: { x: 64, y: 70, w: 952, h: 1210 } },
    "1:1": { W: 1080, H: 1080, box: { x: 60, y: 56, w: 960, h: 968 } },
  };
  function layout(fmt, mode) {
    const F = FORMATS[fmt] || FORMATS["9:16"], b = F.box, h = b.h;
    const L = { W: F.W, H: F.H, box: b };
    L.title = { x: b.x, y: b.y, w: b.w };
    L.plot = { x: b.x + (mode === "bar" ? 0 : 74), y: b.y + 0.175 * h + (mode === "bar" ? 44 : 0), w: mode === "bar" ? b.w : b.w - 74 - 250, h: 0.54 * h - (mode === "bar" ? 44 : 0) }; // barras: aire para su eje de arriba
    L.labels = { x: L.plot.x + L.plot.w + 22, w: b.x + b.w - (L.plot.x + L.plot.w + 22) };
    L.date = { x: b.x, y: b.y + 0.765 * h, w: b.w };
    L.era = { x: b.x, y: b.y + 0.862 * h, w: b.w };
    L.progress = { x: b.x, y: b.y + 0.942 * h, w: b.w };
    L.source = { x: b.x, y: b.y + 0.954 * h, w: b.w }; // 2 renglones de 20 px: termina antes de b.y + h
    return L;
  }

  // ---------- build: precalcula todos los cuadros ----------
  function build(cfg) {
    const mode = cfg.mode === "bar" ? "bar" : "line";
    const fmt = cfg.aspect || "9:16";
    const { series, gran } = normalize(cfg);
    const fps = cfg.fps || 30;
    const tm = Object.assign({ start: 0.4, race: 22, hold: 3, lead: 0.12 }, cfg.timing || {});
    const D = tm.start + tm.race + tm.hold + (tm.outro || 0);
    const dStart = Math.min(...series.map((s) => s.d0)), dEnd = Math.max(...series.map((s) => s.d1));
    const span = dEnd - dStart, lead = clamp(tm.lead, 0, 0.9) * span;
    // ritmo: casi lineal (meses por segundo constante) con arranque y llegada suaves; `slow` frena en fechas clave
    const slows = (cfg.slow || []).map((s) => ({ d: parseDate(s.at), w: s.span ? parseDate(s.span) - parseDate(0) : 12, k: s.factor || 0.5 }));
    const speedAt = (d) => slows.reduce((acc, s) => acc * (1 - (1 - s.k) * Math.exp(-(((d - s.d) / (s.w / 2)) ** 2))), 1);
    // tabla fecha→tiempo integrando 1/velocidad
    const NI = 2000, cum = [0];
    for (let i = 1; i <= NI; i++) { const d = dStart + lead + ((span - lead) * (i - 0.5)) / NI; cum.push(cum[i - 1] + 1 / speedAt(d)); }
    const ease = (u) => 0.82 * u + 0.18 * (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));
    const dateAt = (t) => {
      const u = ease(clamp((t - tm.start) / tm.race, 0, 1)), target = u * cum[NI];
      let lo = 0, hi = NI; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] < target) lo = mid; else hi = mid; }
      const f = cum[hi] > cum[lo] ? (target - cum[lo]) / (cum[hi] - cum[lo]) : 0;
      return dStart + lead + ((span - lead) * (lo + f)) / NI;
    };
    const timeOfDate = (d) => {
      let lo = 0, hi = tm.race;
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (dateAt(tm.start + mid) < d) lo = mid; else hi = mid; }
      return +(tm.start + hi).toFixed(3);
    };
    const L = layout(fmt, mode);
    const fmtNum = makeFormat(cfg.numbers || { compact: true });
    const fmtAxis = makeFormat(Object.assign({}, cfg.numbers || { compact: true }, { suffix: (cfg.numbers && cfg.numbers.axisSuffix) || "" }));
    const headroom = cfg.headroom || 1.14, top = cfg.top || (mode === "bar" ? 8 : 6);
    const labelH = cfg.labelHeight || (mode === "bar" ? 0 : 66);
    const N = Math.ceil(D * fps) + 1, dt = 1 / fps;
    const frames = [];
    let smax = null; const ly = {}, rk = {}, hist = {};
    for (let k = 0; k < N; k++) {
      const t = k * dt, d = dateAt(t);
      const vals = {};
      for (const s of series) { const v = d >= s.d0 - 1e-9 ? s.f(d) : null; if (v != null) vals[s.id] = Math.max(0, v); }
      const ids = Object.keys(vals).sort((a, b) => vals[b] - vals[a]);
      // líneas: el eje tiene que caber TODA la historia dibujada (un pico viejo no se sale); barras: sólo el presente
      for (const id of ids) hist[id] = Math.max(hist[id] || 0, vals[id]);
      const vmax = mode === "line" ? Math.max(1e-9, ...ids.map((id) => hist[id])) : ids.length ? vals[ids[0]] : 1;
      // eje Y: sube rápido (el líder nunca se sale) y baja despacio; nunca corta al líder
      const target = Math.max(vmax * headroom, 1e-9);
      if (smax == null) smax = target;
      else { const tau = target > smax ? 0.28 : 0.7; smax += (target - smax) * (1 - Math.exp(-dt / tau)); }
      smax = Math.max(smax, vmax * 1.03);
      // ranking suavizado (barras) y etiquetas sin encimarse (líneas)
      const rank = {}; ids.forEach((id, i) => (rank[id] = i));
      for (const id of ids) rk[id] = rk[id] == null ? rank[id] : rk[id] + (rank[id] - rk[id]) * (1 - Math.exp(-dt / 0.16));
      let labels = null;
      if (mode === "line") {
        const vis = ids.slice(0, top).map((id) => ({ id, y: L.plot.y + L.plot.h * (1 - vals[id] / smax) - labelH / 2 }));
        vis.sort((a, b) => a.y - b.y);
        const lo = L.plot.y - labelH * 0.35, hi = L.plot.y + L.plot.h - labelH * 0.55;
        for (let i = 0; i < vis.length; i++) vis[i].y = Math.max(vis[i].y, i ? vis[i - 1].y + labelH : lo);
        for (let i = vis.length - 1; i >= 0; i--) vis[i].y = Math.min(vis[i].y, i < vis.length - 1 ? vis[i + 1].y - labelH : hi);
        labels = {};
        for (const v of vis) { ly[v.id] = ly[v.id] == null ? v.y : ly[v.id] + (v.y - ly[v.id]) * (1 - Math.exp(-dt / 0.12)); labels[v.id] = ly[v.id]; }
      }
      frames.push({ t, d, vals, ids, smax, rank: Object.assign({}, rk), labels });
    }
    // eras: cuándo entra cada una y cuánto se ve
    const eras = (cfg.eras || []).map((e) => ({ ...e, d: parseDate(e.from) })).sort((a, b) => a.d - b.d);
    eras.forEach((e, i) => { e.t0 = e.d <= dateAt(0) ? 0 : timeOfDate(e.d); });
    eras.forEach((e, i) => { e.t1 = i < eras.length - 1 ? eras[i + 1].t0 : tm.start + tm.race + tm.hold; e.visible = +(e.t1 - e.t0).toFixed(2); });
    // eventos: adelantamientos estables (≥ 0.3 s), entradas de series y cambios de era
    const events = [], stable = Math.round(0.3 * fps), K = Math.min(top, series.length);
    for (let k = 1; k < N - stable; k++) {
      const a = frames[k - 1], b = frames[k];
      for (const id of b.ids.slice(0, K)) {
        const nr = b.ids.indexOf(id), orr = a.ids.indexOf(id);
        if (orr < 0) { if (b.t > tm.start) events.push({ t: +b.t.toFixed(3), type: "enter", who: id }); continue; }
        if (nr < orr && frames.slice(k, k + stable).every((f) => f.ids.indexOf(id) === nr)) {
          const over = a.ids[nr];
          events.push({ t: +b.t.toFixed(3), type: "overtake", who: id, over, rank: nr + 1, lead: nr === 0 });
        }
      }
    }
    for (const e of eras) if (e.t0 > 0) events.push({ t: e.t0, type: "era", label: e.label });
    events.sort((a, b) => a.t - b.t);
    const name = Object.fromEntries(series.map((s) => [s.id, s.name]));
    for (const e of events) if (e.type === "overtake") e.text = `${name[e.who]} rebasa a ${name[e.over]}${e.lead ? " y toma el 1.er lugar" : ""}`;
    return { cfg, mode, fmt, L, series, frames, fps, D, tm, dStart, dEnd, gran, eras, events, fmtNum, fmtAxis, dateAt, timeOfDate, top, labelH,
      raceEnd: tm.start + tm.race, holdEnd: tm.start + tm.race + tm.hold };
  }

  // ---------- montaje en el DOM ----------
  const NS = "http://www.w3.org/2000/svg";
  function h(tag, attrs, parent, svg) {
    const e = svg ? document.createElementNS(NS, tag) : document.createElement(tag);
    for (const k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else if (k === "style") e.style.cssText = attrs[k]; else e.setAttribute(k, attrs[k]); }
    if (parent) parent.appendChild(e);
    return e;
  }

  function mount(root, cfg, tl) {
    const M = build(cfg), L = M.L, P = L.plot, th = Object.assign({
      bg: "#1E1D33", ink: "#F4F5FB", muted: "#A9A8C9", grid: "rgba(244,245,251,.10)", accent: "#9A99EA", track: "rgba(244,245,251,.12)",
      font: "Poppins, Inter, sans-serif", fontText: "Inter, sans-serif",
    }, cfg.theme || {});
    root.classList.add("dr");
    // la caja del hero = la zona segura (no el lienzo entero): así el cierre puede poner cosas debajo sin «tapar al hero»
    root.style.cssText += `;position:absolute;left:0;top:0;width:${L.W}px;height:${L.box.y + L.box.h + 6}px;color:${th.ink};font-family:${th.fontText}`;
    const css = h("style", { text: `
      .dr .t{position:absolute;white-space:nowrap}
      .dr .num{font-variant-numeric:tabular-nums}
      .dr .lab{position:absolute;display:flex;align-items:center;gap:12px;height:${M.labelH}px;will-change:transform}
      .dr .bd{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:700 17px ${th.font};color:#191A20;box-shadow:0 0 0 3px rgba(244,245,251,.9),0 4px 10px rgba(0,0,0,.25);overflow:hidden}
      .dr .bd img{width:100%;height:100%;object-fit:cover}
      .dr .lab b{display:block;font:600 24px/1.05 ${th.font}}
      .dr .lab i{display:block;font:700 28px/1.1 ${th.fontText};font-style:normal;color:${th.ink}}
      .dr .era{position:absolute;left:0;top:0;width:100%;text-align:center}
      .dr .era .k{font:700 24px ${th.fontText};letter-spacing:3px;text-transform:uppercase;color:${th.accent}}
      .dr .era .l{font:600 38px/1.15 ${th.font};color:${th.ink};margin-top:8px;white-space:normal}
      .dr .bar{position:absolute;left:0;height:0;border-radius:0 14px 14px 0;display:flex;align-items:center;justify-content:flex-end}
    ` }, root);
    void css;
    // encabezado
    const title = h("div", { class: "t", style: `left:${L.title.x}px;top:${L.title.y}px;width:${L.title.w}px;text-align:center;white-space:normal;font:700 ${cfg.titleSize || 54}px/1.08 ${th.font}`, text: cfg.title || "" }, root);
    if (cfg.subtitle) h("div", { class: "t", style: `left:${L.title.x}px;top:${L.title.y + (cfg.titleSize || 54) * 1.12 * (cfg.titleLines || 1) + 10}px;width:${L.title.w}px;text-align:center;white-space:normal;font:500 28px ${th.fontText};color:${th.muted}`, text: cfg.subtitle }, root);
    void title;
    // lienzo SVG del plot
    const sv = { x: L.box.x - 10, y: P.y - 50, w: L.box.w + 20, h: P.h + 100 }; // sólo la zona del plot (cabe en la zona segura)
    const svg = h("svg", { width: sv.w, height: sv.h, viewBox: `${sv.x} ${sv.y} ${sv.w} ${sv.h}`, style: `position:absolute;left:${sv.x}px;top:${sv.y}px;overflow:visible` }, root, true);
    const gGrid = h("g", {}, svg, true), gX = h("g", {}, svg, true), gLines = h("g", {}, svg, true), gConn = h("g", {}, svg, true), gTips = h("g", {}, svg, true);
    h("line", { x1: P.x, x2: P.x + P.w, y1: P.y + P.h, y2: P.y + P.h, stroke: th.muted, "stroke-opacity": 0.45, "stroke-width": 2 }, svg, true);
    const pool = (parent, make) => { const arr = []; return { get(i) { while (arr.length <= i) arr.push(make(parent)); return arr[i]; }, hideFrom(i) { for (let j = i; j < arr.length; j++) arr[j].style.display = "none"; } }; };
    const gridPool = pool(gGrid, (p) => { const g = h("g", {}, p, true); g._l = h("line", { stroke: th.grid, "stroke-width": 2 }, g, true); g._t = h("text", { fill: th.muted, "font-size": 21, "font-family": th.fontText, "text-anchor": M.mode === "bar" ? "middle" : "end" }, g, true); return g; });
    const xPool = pool(gX, (p) => { const g = h("text", { fill: th.muted, "font-size": 21, "font-family": th.fontText, "text-anchor": "middle" }, p, true); return g; });
    const S = {};
    for (const s of M.series) {
      const o = (S[s.id] = { s });
      if (M.mode === "line") {
        o.path = h("path", { fill: "none", stroke: s.color, "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round" }, gLines, true);
        o.conn = h("path", { fill: "none", stroke: s.color, "stroke-width": 2, "stroke-dasharray": "3 6", "stroke-opacity": 0.8 }, gConn, true);
        o.tip = h("circle", { r: 9, fill: s.color, stroke: th.bg, "stroke-width": 4 }, gTips, true);
        o.lab = h("div", { class: "lab", style: `left:${L.labels.x}px;top:0;width:${L.labels.w}px` }, root);
      } else {
        o.bar = h("div", { class: "bar", style: `background:${s.color}` }, root);
        o.lab = h("div", { class: "lab", style: `left:0;top:0` }, root);
      }
      const bd = h("div", { class: "bd", style: `background:${s.color}` }, o.lab);
      if (s.logo) h("img", { src: s.logo, alt: "" }, bd); else bd.textContent = s.badge;
      const txt = h("div", {}, o.lab);
      o.name = h("b", { text: s.name, style: `color:${s.color}` }, txt);
      o.val = h("i", { class: "num" }, txt);
    }
    // fecha grande, eras, progreso y fuente
    const date = h("div", { class: "t num", style: `left:${L.date.x}px;top:${L.date.y}px;width:${L.date.w}px;text-align:center;font:700 ${cfg.dateSize || 112}px/1 ${th.font};letter-spacing:-2px` }, root);
    const eraBox = h("div", { class: "t", style: `left:${L.era.x}px;top:${L.era.y}px;width:${L.era.w}px;height:120px;white-space:normal` }, root);
    h("div", { style: `position:absolute;left:${L.era.w * 0.1}px;width:${L.era.w * 0.8}px;top:-16px;height:2px;background:${th.track}` }, eraBox);
    const eraEls = M.eras.map((e) => { const d = h("div", { class: "era" }, eraBox); h("div", { class: "k", text: e.kicker || "" }, d); h("div", { class: "l", text: e.label || "" }, d); return d; });
    h("div", { style: `position:absolute;left:${L.progress.x}px;top:${L.progress.y}px;width:${L.progress.w}px;height:6px;border-radius:3px;background:${th.track}` }, root);
    const prog = h("div", { style: `position:absolute;left:${L.progress.x}px;top:${L.progress.y}px;width:0;height:6px;border-radius:3px;background:${th.accent}` }, root);
    h("div", { class: "t", style: `left:${L.source.x}px;top:${L.source.y}px;width:${L.source.w}px;text-align:center;font:500 20px ${th.fontText};color:${th.muted};white-space:normal`, text: cfg.source }, root);

    const yOf = (v, smax) => P.y + P.h * (1 - v / smax);
    let last = -1;
    function render(t) {
      t = clamp(t, 0, M.D);
      const fk = t * M.fps, k = Math.min(M.frames.length - 2, Math.floor(fk)), u = fk - k;
      if (Math.abs(t - last) < 1e-6) return; last = t;
      const A = M.frames[k], B = M.frames[k + 1];
      const mix = (a, b) => (a == null ? b : b == null ? a : a + (b - a) * u);
      const d = mix(A.d, B.d), smax = mix(A.smax, B.smax);
      const val = (id) => mix(A.vals[id], B.vals[id]);
      // rejilla con desvanecido: cada paso «bonito» aparece/desaparece según cuántas líneas daría
      let gi = 0; const seen = new Map();
      for (const [st, a] of gridSteps(smax)) {
        if (a <= 0.01) continue;
        for (let n = 1; n * st <= smax * 0.98; n++) { const v = +(n * st).toPrecision(12); seen.set(v, Math.max(seen.get(v) || 0, a)); }
      }
      for (const [v, a] of seen) {
        const g = gridPool.get(gi++); g.style.display = ""; g.setAttribute("opacity", a.toFixed(3));
        if (M.mode === "line") { const y = yOf(v, smax); g._l.setAttribute("x1", P.x); g._l.setAttribute("x2", P.x + P.w); g._l.setAttribute("y1", y); g._l.setAttribute("y2", y); g._t.setAttribute("x", P.x - 10); g._t.setAttribute("y", y + 7); }
        else { const x = P.x + P.w * 0.78 * (v / smax); g._l.setAttribute("x1", x); g._l.setAttribute("x2", x); g._l.setAttribute("y1", P.y - 10); g._l.setAttribute("y2", P.y + P.h); g._t.setAttribute("x", x); g._t.setAttribute("y", P.y - 18); }
        g._t.textContent = M.fmtAxis(v);
      }
      gridPool.hideFrom(gi);
      if (M.mode === "line") {
        const x0 = M.dStart, x1 = Math.max(d, M.dStart + (cfg.minSpan ? parseDate(cfg.minSpan) - parseDate(0) : 24));
        const xOf = (dd) => P.x + (P.w * (dd - x0)) / (x1 - x0);
        // eje X: años con paso que se adapta
        const yrs = (x1 - x0) / 12, ystep = [1, 2, 5, 10, 20, 50].find((s) => yrs / s <= 6) || 100;
        let xi = 0;
        for (let y = Math.ceil(x0 / 12 / ystep) * ystep; y * 12 <= x1 + 1e-6; y += ystep) { const e = xPool.get(xi++); e.style.display = ""; e.setAttribute("x", xOf(y * 12)); e.setAttribute("y", P.y + P.h + 34); e.textContent = y; }
        xPool.hideFrom(xi);
        for (const s of M.series) {
          const o = S[s.id], v = val(s.id);
          if (v == null || d < s.d0) { o.path.style.display = o.tip.style.display = o.conn.style.display = o.lab.style.display = "none"; continue; }
          const n = 160, a = Math.max(s.d0, x0), pts = [];
          for (let i = 0; i <= n; i++) { const dd = a + ((d - a) * i) / n, vv = s.f(Math.min(dd, s.d1)); if (vv != null) pts.push(xOf(dd).toFixed(1) + "," + yOf(Math.max(0, vv), smax).toFixed(1)); }
          o.path.style.display = o.tip.style.display = o.conn.style.display = "";
          o.path.setAttribute("d", "M" + pts.join("L"));
          const tx = xOf(d), ty = yOf(v, smax);
          o.tip.setAttribute("cx", tx); o.tip.setAttribute("cy", ty);
          const ly = mix(A.labels[s.id], B.labels[s.id]);
          if (ly == null) { o.lab.style.display = "none"; o.conn.style.display = "none"; continue; }
          o.lab.style.display = ""; o.lab.style.transform = `translateY(${ly.toFixed(1)}px)`;
          const by = ly + M.labelH / 2;
          o.conn.setAttribute("d", `M${tx + 12},${ty} C${(tx + L.labels.x) / 2},${ty} ${(tx + L.labels.x) / 2},${by} ${L.labels.x - 2},${by}`);
          o.val.textContent = M.fmtNum(v);
        }
      } else {
        const rows = Math.min(M.top, M.series.length), rh = P.h / rows, bh = rh * 0.74;
        for (const s of M.series) {
          const o = S[s.id], v = val(s.id), r = mix(A.rank[s.id], B.rank[s.id]);
          if (v == null || r == null) { o.bar.style.display = o.lab.style.display = "none"; continue; }
          const op = clamp(rows - r, 0, 1), y = P.y + r * rh + (rh - bh) / 2, w = Math.max(8, P.w * 0.78 * (v / smax));
          o.bar.style.display = o.lab.style.display = op > 0.01 ? "" : "none";
          Object.assign(o.bar.style, { left: P.x + "px", top: y.toFixed(1) + "px", width: w.toFixed(1) + "px", height: bh.toFixed(1) + "px", opacity: op.toFixed(3) });
          Object.assign(o.lab.style, { left: (P.x + w + 14).toFixed(1) + "px", top: (y + bh / 2 - 33).toFixed(1) + "px", height: "66px", opacity: op.toFixed(3) });
          o.val.textContent = M.fmtNum(v);
        }
      }
      date.textContent = dateLabel(d, M.gran, cfg.months);
      // eras: entra con un deslizamiento corto y la anterior se desvanece (0.35 s); nunca corte seco
      M.eras.forEach((e, i) => {
        const fi = e.t0 === 0 ? 1 : smooth01((t - e.t0) / 0.35), fo = i < M.eras.length - 1 ? 1 - smooth01((t - e.t1) / 0.3) : 1;
        const a = Math.min(fi, fo), el = eraEls[i];
        el.style.opacity = a.toFixed(3); el.style.transform = `translateY(${((1 - fi) * 18).toFixed(1)}px)`; el.style.visibility = a > 0.005 ? "visible" : "hidden";
      });
      prog.style.width = (L.progress.w * clamp((t - M.tm.start) / M.tm.race, 0, 1)).toFixed(1) + "px";
    }
    render(0); // el cuadro 0 ya sale completo (es la miniatura)
    if (tl) { const proxy = { t: 0 }; tl.fromTo(proxy, { t: 0 }, { t: M.D, duration: M.D, ease: "none", immediateRender: false, onUpdate: () => render(proxy.t) }, 0); }
    M.render = render;
    if (typeof window !== "undefined") window.__raceEvents = M.events;
    return M;
  }

  const api = { build, mount, parseDate, makeFormat, FORMATS, layout };
  if (typeof module === "object" && module.exports) module.exports = api;
  else G.DataRace = api;
})(typeof window !== "undefined" ? window : globalThis);

// engine.js — dibuja lo que resolvió score.js. Todo es función de t: los cuadros pueden pedirse en cualquier orden.
(() => {
  const S = window.PaperScore, { C, clamp, ease, out, inn, back, lerp, hash, jit, setTime, warm, cut, rect, disc, round, piece, at, ground, word, pop, print, unfold, plane } = window.Paper, { W, H, spring, asText, upper } = S;
  const scene = window.PAPER_SCENE, score = S.resolve(scene, window.PAPER_TIMING || {}), g = document.getElementById("c").getContext("2d"), PR = window.PaperProps;
  const darkBg = (c) => S.contrast(C[c] || C.cream, "#FFFFFF") > 3.2, inkOn = (c) => (darkBg(c) ? "cream" : "ink");
  const fitPrint = (s, w, max) => Math.min(max, w / Math.max(0.01, S.printW(s, 1)));
  const lines = (s, t) => s.lines.forEach((l) => word(g, l.text, { x: l.x, y: l.y, size: l.k, lv: l.lv, color: l.color, seed: l.seed, show: pop(t, l.t, 0.028, 0.28) }));
  // renglones de papel dentro de una tarjeta: "UNO / DOS"
  function cardText(g, text, w, h, color, seed) { const p = text.split(" / "), a = S.fitLines(p.map((x) => ({ text: x })), { y0: -h / 2, y1: h / 2, w, cx: 0, kmax: 400 }); a.forEach((l, i) => word(g, l.text, { x: 0, y: l.y, size: l.k, lv: l.lv, color, seed: seed + i, gap: 0.105, sh: 0.5 })); }
  function flecks(t, t0, x, y, n = 34, v = 1000) { const d = t - t0; if (d <= 0 || d > 2.4) return; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + jit(i + 1) * 1.5, s = v * (0.45 + 0.75 * hash(i + 40)), k = (1 - Math.exp(-2.6 * d)) / 2.6, px = x + Math.cos(a) * s * k * 1.5, py = y + Math.sin(a) * s * k * 1.5 + 560 * d * d; if (py > H + 40 || px < -40 || px > W + 40) continue; at(g, px, py, t * jit(i) * 6, 1, (g) => piece(g, i % 3 ? rect(30, 18, i % 5, 1) : disc(13, i % 5, 10), ["indigo", "yellow", "pink", "teal", "orange", "lime"][i % 6], { sh: 0.6, edge: 0.5 })); } }
  const CX = 520;

  const DRAW = {
    pile(s, t) {
      const z = 1 + 0.06 * (t - s.t0);
      g.save(); g.translate(W / 2, 900); g.scale(z, z);
      s.notes.forEach((n, i) => { const u = clamp((t - n.t) / 0.2); if (u <= 0) return; const big = n.text.length > 2, sz = big ? 880 : 760, r = (big ? jit(i + 3) * 0.04 : ((i * 0.9) % 1) - 0.5) + (1 - out(u)) * 0.5, nx = s.notes[i + 1], covered = nx && t > nx.t + 0.2 && nx.text.length > 2;
        at(g, jit(i) * 14, (1 - out(u)) * -260 + jit(i + 9) * 14, r, 1 + 0.7 * (1 - out(u)), (g) => { piece(g, rect(sz, sz, i + 2, 3), n.color, { seed: i, sh: 1 + 2.5 * (1 - u) }); if (covered) return; const ic = n.ink || inkOn(n.color); if (S.PROPS.includes(n.text.toLowerCase())) return at(g, 0, 0, 0, 2.6, (g) => PR.O[n.text.toLowerCase()](g, ic)); cardText(g, n.text, sz * 0.86, big ? sz * 0.72 : sz * 0.62, ic, i * 3 + 1); }); });
      g.restore();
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
      const u = spring(t - s.marks.up, 1.9, 0.6), P = s.marks.press, paid = t >= P + 0.13, press = t > P - 0.02 && t < P + 0.13, x = CX + 20, y = lerp(2400, 1150, u); flecks(t, P + 0.13, x, 900, 34, 1300);
      at(g, x, y, -0.03 + 0.01 * Math.sin(t * 3), 1, (g) => {
        piece(g, round(540, 880, 66, 5), "ink", { sh: 2.4 }); piece(g, round(486, 820, 42, 6), "cream", { sh: 0.2 });
        if (s.app) print(g, s.app, 0, -286, fitPrint(s.app, 420, 54)); if (s.detail) print(g, s.detail, 0, -226, fitPrint(s.detail, 420, 36), { w: 500, color: "#4B5563" });
        if (!paid) { if (s.amount) { const a = S.fitLines([{ text: upper(s.amount) }], { y0: -170, y1: 110, w: 400, cx: 0, kmax: 190 })[0]; word(g, a.text, { x: 0, y: a.y, size: a.k, lv: a.lv, color: "indigo", seed: 3, sh: 0.5 }); } at(g, 0, 240, 0, press ? 0.93 : 1, (g) => { piece(g, round(400, 130, 40, 8), "indigo", { sh: press ? 0.3 : 1 }); print(g, s.button, 0, 18, fitPrint(s.button, 330, 54), { color: "#fff", a: 1 }); }); }
        else { const k = spring(t - P - 0.13, 2.4, 0.38); at(g, 0, -50, (1 - k) * -0.6, k * 1.4, (g) => PR.O.check(g, "green")); const d = s.done || "¡Listo!"; print(g, d, 0, 170, fitPrint(d, 420, 64)); }
      });
      if (t > P - 0.42 && t < P + 0.36) { const p = t < P ? out((t - P + 0.42) / 0.38) : 1 - inn((t - P - 0.13) / 0.23); at(g, lerp(1260, x + 70, p), lerp(1880, y + 420, p) + (press ? 12 : 0), -0.5, 1, (g) => piece(g, round(88, 340, 44, 9), "orange", { sh: 2 })); }
      s.tags.forEach((q, i) => { const d = t - q.t; if (d <= 0) return; at(g, i ? 660 : 330, i ? 1510 : 1370, (i ? 0.05 : -0.07) + Math.exp(-5 * d) * Math.cos(d * 17) * 0.4, spring(d, 2.2, 0.45), (g) => { piece(g, cut([[-285, 0], [-225, -78], [285, -78], [285, 78], [-225, 78]], 21 + i, 2), q.color, { sh: 1.6, seed: i }); at(g, -218, 0, 0, 1, (g) => piece(g, disc(15, i + 2), "ink", { sh: 0, edge: 0 })); const a = S.fitLines([{ text: q.text }], { y0: -44, y1: 44, w: 430, cx: 34, kmax: 84 })[0]; word(g, a.text, { x: 34, y: a.y, size: a.k, lv: a.lv, color: inkOn(q.color), seed: i + 5, sh: 0.4, wob: 0.7 }); }); });
    },
    sheet(s, t) {
      const n = s.rows.length, L = s.marks.land, u = spring(t - s.marks.up, 1.8, 0.62), hit = t > L ? Math.exp(-(t - L) * 9) * 14 : 0, rh = 640 / n, ry = (i) => -170 + rh * (i + 0.5), cy = lerp(2500, 1170, u) + hit; flecks(t, L, CX, 880, 34, 1300);
      at(g, CX + 20, cy, 0.01, 1, (g) => { piece(g, rect(880, 840, 7, 3), "white", { sh: 2.2 }); at(g, 0, -345, 0, 1, (g) => { const hc = s.bg === "indigo" ? "pink" : "indigo"; piece(g, rect(880, 150, 8, 2.5), hc, { sh: 0.6 }); const h = s.header || ""; print(g, h, 0, 24, fitPrint(h, 760, 70), { color: "#fff", a: 1 }); }); s.rows.forEach((r, i) => { print(g, r, -400, ry(i) + 16, fitPrint(r, 220, 46), { align: "left", w: 500, color: "#4B5563" }); if (i) at(g, 0, ry(i) - rh / 2, 0, 1, (g) => piece(g, rect(820, 4, i + 3, 0.6), "lila", { sh: 0, edge: 0 })); }); });
      const a = clamp((t - L + 0.95) / 0.6), o = clamp((t - L + 0.36) / 0.26), f = inn((t - L + 0.16) / 0.16), tx = CX + 120, fy = 1170 + ry(s.row), x = a < 1 ? lerp(-220, tx, ease(a)) : tx, card = s.card || {}, cc = card.color || (s.bg === "pink" ? "indigo" : "pink");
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
      s.items.forEach((m, i) => { const d = t - m.t; if (d <= 0) return; const k = spring(d, 2, 0.58), side = i % 2 ? 1 : -1, j = t - m.stamp, sq = j > 0 ? Math.exp(-j * 9) * 8 : 0; at(g, lerp(side * 1300 + CX, CX, k), y0 + i * gap + sq, jit(i + 4) * 0.02 + (1 - k) * side * 0.2, 1, (g) => { piece(g, rect(840, Math.round(gap - 40), i + 5, 3), "cream", { sh: 1.5, seed: i }); piece(g, rect(1, 1, 1, 0), "cream", { sh: 0, edge: 0 }); at(g, -330, 0, 0, 1, (g) => piece(g, round(112, 112, 24, i + 3), "white", { sh: 0.4 })); if (j > 0) { const q = spring(j, 2.6, 0.38); at(g, -330, 0, (1 - q) * -0.8, q * 0.74, (g) => PR.O.check(g, "green")); } print(g, m.text, -235, 22, fitPrint(m.text, 610, 66), { align: "left" }); }); });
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
      const m = t - s.marks.mark, k = spring(t - s.marks.up, 2, 0.5), sh = m > 0 ? Math.exp(-m * 9) * Math.cos(m * 46) * 16 : 0; at(g, CX + 20 + sh, lerp(2400, 1120, k), -0.045 + sh * 0.002, 1 + 0.16 * ease((t - s.marks.mark + 0.5) / 0.5), (g) => {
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
      at(g, x + buzz, lerp(2500, 1200, up), -0.03 + buzz * 0.001, 1, (g) => { piece(g, round(640, 1000, 78, 5), "ink", { sh: 2.6 }); piece(g, round(580, 936, 52, 6), "white", { sh: 0.2 }); const h = s.app || "Recibidos"; print(g, h, -240, -362, fitPrint(h, 460, 64), { align: "left" }); const push = out(land / 0.3) * 190;
        s.rows.forEach((r, i) => { const y = -232 + i * 190 + push; if (y > 380) return; at(g, -205, y, 0, 1, (g) => piece(g, disc(46, i + 3), ["orange", "lila", "lime"][i], { sh: 0.3 })); print(g, r.title || "", -135, y - 4, fitPrint(r.title || "", 360, 42), { align: "left" }); print(g, r.note || "", -135, y + 42, fitPrint(r.note || "", 370, 34), { align: "left", w: 500, color: "#6B7280" }); });
        if (land > 0) at(g, 0, -226, 0, spring(land, 2.4, 0.46), (g) => { const c = s.new.color || "yellow", q = darkBg(c) ? "#fff" : C.ink; piece(g, round(548, 172, 30, 8), c, { sh: 1.1 }); at(g, -205, 0, 0, 0.5, (g) => PR.O[S.PROPS.includes(s.new.icon) ? s.new.icon : "letter"](g, "pink")); print(g, s.new.title, -135, -8, fitPrint(s.new.title, 370, 44), { align: "left", color: q }); print(g, s.new.note || "", -135, 44, fitPrint(s.new.note || "", 370, 34), { align: "left", w: 500, color: q }); }); });
      const u = clamp((t - L + 0.85) / 0.85); if (u < 1 && t > L - 0.85) at(g, lerp(-160, x, ease(u)), lerp(1500, 970, u) - Math.sin(u * Math.PI) * 300, lerp(-0.5, 0.05, u) + Math.sin(u * 9) * 0.15, lerp(2.6, 1, u), (g) => PR.O[S.PROPS.includes(s.new.icon) ? s.new.icon : "letter"](g, "pink"));
    },
    stage(s, t) { const q = s.items.map((it) => [it, S.itemState(it, t)]); const far = ([it]) => it.back || (it.in === "drop" && t - it.t < 0.24); q.filter(far).forEach(([it, st]) => PR.draw(g, it, st)); lines(s, t); q.filter((x) => !far(x)).forEach(([it, st]) => PR.draw(g, it, st)); },
    cta(s, t) {
      flecks(t, s.marks.label, 540, 1020, 46, 1500); lines(s, t); for (let i = 0; i < (s.n || 0); i++) { const q = t - s.t0 - 0.3 - i * 0.07, hop = Math.abs(Math.sin(t * 6 + i * 0.8)) * 26; if (q > 0) PR.draw(g, { what: "person", who: i, mood: "happy", size: 200 }, { x: CX + 20 + (i - (s.n - 1) / 2) * (860 / s.n), y: lerp(2200, 1330, spring(q, 2, 0.55)) - hop, r: (i - (s.n - 1) / 2) * 0.03, s: Math.min(1.6, 6.4 / s.n) }); } const d = t - s.marks.label, url = s.url || scene.url || ""; 
      if (d > 0) at(g, W / 2, 985, -0.022 + Math.exp(-4 * d) * Math.cos(d * 12) * 0.22 + Math.sin(t * 1.9) * 0.008, spring(d, 2.1, 0.45), (g) => { piece(g, rect(840, 200, 33, 3), "white", { sh: 2.2 }); const px = fitPrint(url, 740, 96); print(g, url, 0, px * 0.34, px, { color: S.contrast(C.indigo, "#FFFFFF") > 3 ? C.indigo : C.ink, a: 1 }); });
    },
  };
  function drawScene(s, t) {
    const k = S.COLORS[s.bg] || C[s.bg] ? s.bg : "cream"; window.Paper.clock.bg = k; ground(g, k, s.i);
    if (s.type === "cta" || s.type === "title") { const a = t * 0.05, c = s.bg; g.save(); g.translate(W / 2, 1000); g.rotate(a); g.globalAlpha = 0.1; g.fillStyle = darkBg(c) ? "#fff" : "#2a1a06"; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-190, -1700); g.lineTo(190, -1700); g.fill(); } g.restore(); }
    if (s.type !== "stage" && s.type !== "cta" && s.type !== "pile") lines(s, t);
    if (s.type !== "title") DRAW[s.type](s, t);
    if (s.propItem) PR.draw(g, s.propItem, S.itemState(s.propItem, t));
    if (s.g) window.PaperGhosty.draw(g, s.g, t);
  }
  // cortinas: hojas de papel que tapan la escena; la última trae el color de la que sigue
  const sheets = (next) => { const a = (scene.brand ? ["accent", "brand", "dark", "soft"] : ["pink", "teal", "indigo", "yellow"]).filter((c) => C[c] !== C[next]); return [a[0], a[1] || a[0]]; };
  function cover(kind, u, next, sd) {
    const cs = sheets(next); if (u <= 0) return;
    if (kind === "bars") { const n = 5, w = W / n; [cs, [next]].forEach((set, p) => { for (let i = 0; i < n; i++) { const q = out((u - p * 0.3 - i * 0.07) / 0.42); if (q <= 0) continue; const y = lerp(H + 60, -60, q); piece(g, cut([[i * w - 10, y], [(i + 1) * w + 10, y + 14 * jit(i)], [(i + 1) * w + 10, H + 60], [i * w - 10, H + 60]], i + 60, 2), set[i % set.length], { seed: i, sh: 1.6 }); } }); }
    if (kind === "slabs") [...cs, next].forEach((c, i) => { const q = out((u - i * 0.22) / 0.54); if (q <= 0) return; const y = lerp(H + 300, -300, q), d = sd % 2 ? 110 : -110; piece(g, cut([[-60, y + d], [W + 60, y - d], [W + 60, H + 500], [-60, H + 500]], i + 40, 3), c, { seed: i + 20, sh: 2 }); });
    if (kind === "drop") [cs[0], next].forEach((c, i) => { const q = inn((u - i * 0.25) / 0.7); if (q <= 0) return; const y = lerp(-H - 200, 0, q); at(g, W / 2, y + H / 2, (1 - q) * (i ? -0.12 : 0.1), 1, (g) => piece(g, rect(W + 160, H + 160, i + 44, 4), c, { seed: i + 9, sh: 2.5 })); });
    if (kind === "petals") [0, 1, 2, 3].forEach((i) => { const q = out(u / 0.95), R = 1500; g.save(); g.translate(W / 2, 960); g.rotate((i * Math.PI) / 2 + Math.PI / 4); g.translate(0, -lerp(R * 1.1, -6, q)); piece(g, cut([[0, 14], [R, -R], [R, -R * 2], [-R, -R * 2], [-R, -R]], i + 80, 3, 140), i % 2 ? next : next + "-d", { seed: i, sh: 3 }); g.restore(); });
  }
  function uncover(kind, u, c) { if (kind !== "petals" || u >= 1) return; const o = inn(u), R = 1500; [0, 1, 2, 3].forEach((i) => { g.save(); g.translate(W / 2, 960); g.rotate((i * Math.PI) / 2 + Math.PI / 4); g.translate(0, 6 - o * R * 1.2); piece(g, cut([[0, 14], [R, -R], [R, -R * 2], [-R, -R * 2], [-R, -R]], i + 80, 3, 140), i % 2 ? c : c + "-d", { seed: i, sh: 3 }); g.restore(); }); }
  // logo de la marca: chico y quieto arriba en todo el video; en el cierre crece
  function logo(s, t) { const m = scene.brand && PR.IMG[scene.brand.image]; if (!m) return; const k = Math.min(330 / m.width, 92 / m.height), w = m.width * k, h = m.height * k, u = s.type === "cta" ? spring(t - s.t0 - 0.05, 1.8, 0.6) : 0; at(g, W / 2, lerp(178, 238, u), 0, 1 + 0.75 * u, (g) => { piece(g, rect(Math.round(w + 44), Math.round(h + 34), 5, 1.5), "white", { sh: 1.1 }); g.drawImage(m, -w / 2, -h / 2, w, h); }); }
  function frame(T) {
    const t = Math.floor(clamp(T, 0, score.seconds - 0.001) * S.DRAW + 0.001) / S.DRAW, R = score.scenes; let i = R.findIndex((s) => t < s.t1 - 1e-6); if (i < 0) i = R.length - 1; const s = R[i];
    setTime(t); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const z = 1 + 0.02 * ((t - s.t0) / s.seconds); g.setTransform(z, 0, 0, z, (W / 2) * (1 - z), 900 * (1 - z)); drawScene(s, t); g.setTransform(1, 0, 0, 1, 0, 0);
    if (i && R[i - 1].cover === "petals") uncover("petals", (t - s.t0) / 0.5, s.bg);
    if (s.cover) cover(s.cover, (t - (s.t1 - S.COVER)) / (S.COVER - 1 / S.DRAW), R[i + 1].bg, i);
    logo(s, t);
  }
  let want = 0, shown = -1, ok = false; const go = () => { const n = Math.floor(want * S.DRAW + 0.001); if (ok && n !== shown) { frame(want); shown = n; } };
  const ready = (async () => { warm(); const names = new Set(); JSON.stringify(scene, (k, v) => { if (k === "image" && typeof v === "string") names.add(v); return v; }); await Promise.all([document.fonts.load("700 50px Outfit"), document.fonts.load("500 50px Outfit"), ...[...names].map(async (n) => { const m = new Image(); m.src = (window.PAPER_IMAGES || {})[n] || "assets/" + n; await m.decode(); PR.IMG[n] = m; })]); ok = true; go(); })();
  ((window.__hf ??= {}).buildReady ??= {}).paper = ready;
  window.addEventListener("hf-seek", (e) => { want = e.detail.time; go(); e.detail.waitUntil?.(ready); });
  const tl = gsap.timeline({ paused: true }), k = { t: 0 }; tl.to(k, { t: score.seconds, duration: score.seconds, ease: "none", onUpdate: () => { want = k.t; go(); } }, 0);
  // hoja de cuadros: con window.PAPER_SHEET = [segundos] la página pinta una sola imagen con todos, para revisar de un vistazo
  if (window.PAPER_SHEET) ready.then(() => { const T = window.PAPER_SHEET, cols = T.length > 12 ? 5 : 4, w = W / cols, h = (w * H) / W, o = document.createElement("canvas"), q = o.getContext("2d"); o.width = W; o.height = H; q.fillStyle = "#fff"; q.fillRect(0, 0, W, H); T.forEach((t, i) => { frame(t); const x = (i % cols) * w, y = Math.floor(i / cols) * h; q.drawImage(g.canvas, x + 3, y + 3, w - 6, h - 6); q.fillStyle = "#000"; q.fillRect(x + 3, y + 3, 74, 30); q.fillStyle = "#fff"; q.font = "600 22px Outfit"; q.fillText(t.toFixed(1) + " s", x + 10, y + 26); }); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(o, 0, 0); ok = false; });
  (window.__timelines ??= {}).main = tl; window.__paper = { score, frame };
})();

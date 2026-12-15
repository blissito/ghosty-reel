// Demo: cada tarjeta mueve algo con su curva y la dibuja contra los puntos medidos (lima)
(() => {
  const T = 14, SLOT = 1.7, C = window.SpringCurves, M = window.MEASURED, g = document.getElementById("c").getContext("2d"), img = document.getElementById("ghosty");
  const INK = "#F3F1FF", LILA = "#A9A2FF", LIME = "#C8F560", CARD = "#211E55", HOT = "#2E2A78", STAGE = "#1A1746", W = 444, H = 504, GAP = 24, X0 = 36, Y0 = 24;
  const rr = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); };
  const text = (s, x, y, size, c, w = 700, al = "left") => { g.font = `${w} ${size}px Outfit`; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); };
  const AR = 1.24; // alto/ancho de respaldo si el SVG aún no reporta tamaño
  // Ghosty rígido: base en (x, y), ancho w, giro sobre la base
  const ghosty = (x, y, w, rot = 0) => { const h = w * (img.naturalWidth ? img.naturalHeight / img.naturalWidth : AR); g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(img, -w / 2, -h, w, h); g.restore(); };
  const check = (x, y, s) => { g.strokeStyle = "#1A1746"; g.lineWidth = 11 * s; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - 20 * s, y + 1 * s); g.lineTo(x - 5 * s, y + 16 * s); g.lineTo(x + 22 * s, y - 15 * s); g.stroke(); };

  // Escenario de 396×212 con origen arriba a la izquierda; u = segundos desde que arranca la tarjeta
  const FLOOR = 196, cards = [
    { id: "dropSettle", use: "Algo cae y se asienta", f: C.dropSettle, m: M.dropSettle, r: [-.1, 1.5], s: (u) => { ghosty(198, 14 + 128 * C.dropSettle(u), 66); } },
    { id: "popRing", use: "Aparece un sello o botón", f: C.popRing, m: M.popRing, r: [-.1, 1.5], s: (u) => { const s = C.popRing(u); dot(198, 106, 56 * s, LIME); if (s > .05) check(198, 106, 1.25 * s); } },
    { id: "hitRecoil", use: "Algo recibe un golpe", f: C.hitRecoil, m: M.hitRecoil, r: [-.8, 1.2], o: { rest: .534 }, s: (u) => { const v = C.hitRecoil(u), hit = 130, x = u < 0 ? hit + u * 520 : hit - u * 420; if (x > 14) dot(x, 112 + Math.max(0, u) ** 2 * 260, 15, LIME); ghosty(198, FLOOR, 112, v * .26); } },
    { id: "dipRebound", use: "Encoge y toma su nuevo tamaño", f: C.dipRebound, m: M.dipRebound, r: [-.1, 1.85], s: (u) => { const s = 1 - .3 * C.dipRebound(u); dot(198, 106, 92 * s, "#4A45B5"); ghosty(198, 106 + 66 * s, 108 * s); } },
    { id: "turnNod", use: "Baja la cabeza y rebota", f: C.turnNod, m: M.turnNod, r: [-.65, 1.2], s: (u) => { ghosty(198, 168 + 34 * C.turnNod(u), 108); } },
    { id: "hangArc", use: "Sube, se cuelga y cae", f: C.hangArc, m: M.hangArc, r: [-.1, 1.15], s: (u) => { ghosty(92, FLOOR, 84); const v = C.hangArc(u); rr(236, 184, 84, 12, 6, "#4A45B5"); dot(278, 166 - 138 * v, 18, LIME); } },
    { id: "edgeStretch", use: "Letras que llegan estiradas", f: (u) => C.edgeStretch(u, { axis: "y" }).lead, f2: (u) => C.edgeStretch(u, { axis: "y" }).trail, m: M.edgeV.l.map(([t, v]) => [t, v / 495]), m2: M.edgeV.t.map(([t, v]) => [t, v / 495]), r: [-.1, 1.15],
      s: (u) => { g.font = "800 92px Outfit"; g.textAlign = "left"; const L = [..."Ghosty"], w = g.measureText("Ghosty").width; let x = 198 - w / 2; L.forEach((ch, i) => { const { lead, trail } = C.edgeStretch(u < 0 ? 9 : u - C.stagger([0, 3, 1, 4, 2, 5][i], .1), { axis: "y" }), bottom = 148 - lead * 260, top = 148 - 92 - trail * 260, k = (bottom - top) / 92; g.save(); g.translate(x, bottom); g.scale(1, k); g.fillStyle = INK; g.fillText(ch, 0, 0); g.restore(); x += g.measureText(ch).width; }); } },
  ];

  function plot(c, x, y, u, on) { // 396×112
    const span = 1.0, w = 396, h = 112, [a, b] = c.r, px = (t) => x + 14 + (t / span) * (w - 28), py = (v) => y + h - ((v - a) / (b - a)) * h;
    rr(x, y - 8, w, h + 16, 14, STAGE);
    g.strokeStyle = "#3B378C"; g.lineWidth = 2; g.beginPath(); g.moveTo(px(0), py(0)); g.lineTo(px(span), py(0)); g.stroke();
    for (const [f, m] of [[c.f, c.m], [c.f2, c.m2]]) { if (!f) continue;
      g.strokeStyle = LILA; g.lineWidth = 5; g.lineJoin = "round"; g.beginPath(); for (let i = 0; i <= 200; i++) { const t = (i / 200) * span, v = f(t, c.o); i ? g.lineTo(px(t), py(v)) : g.moveTo(px(t), py(v)); } g.stroke();
      for (const [t, v] of m) if (t >= 0 && t <= span) dot(px(t), py(v), 4.2, LIME);
      if (on && u >= 0) { const t = Math.min(u, span); dot(px(t), py(f(t, c.o)), 10, "#fff"); } }
  }

  function renderAt(t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#15133a"; g.fillRect(0, 0, 1920, 1080);
    text("Curvas", X0 + 12, Y0 + 92, 84, INK, 800); text("medidas", X0 + 12, Y0 + 172, 84, LIME, 800);
    ["Siete movimientos que", "completan los resortes."].forEach((s, i) => text(s, X0 + 14, Y0 + 244 + i * 38, 30, INK, 500));
    g.strokeStyle = LILA; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(X0 + 18, Y0 + 372); g.lineTo(X0 + 62, Y0 + 372); g.stroke(); text("nuestra curva", X0 + 82, Y0 + 382, 28, INK, 500);
    for (let i = 0; i < 3; i++) dot(X0 + 22 + i * 18, Y0 + 426, 6, LIME); text("lo medido, cuadro por cuadro", X0 + 82, Y0 + 435, 28, INK, 500);
    cards.forEach((c, i) => {
      const n = i + 1, x = X0 + (n % 4) * (W + GAP), y = Y0 + Math.floor(n / 4) * (H + GAP), all = t >= SLOT * 7, on = all || (t >= i * SLOT && t < (i + 1) * SLOT);
      const u = all ? t - SLOT * 7 - .35 : on ? t - i * SLOT - .35 : t < i * SLOT ? 9 : 9;
      rr(x, y, W, H, 28, on ? HOT : CARD); rr(x + 24, y + 24, 396, 212, 18, STAGE);
      g.save(); g.beginPath(); g.roundRect(x + 24, y + 24, 396, 212, 18); g.clip(); g.translate(x + 24, y + 24); c.s(c.id === "hangArc" || on ? (c.id === "hangArc" && !on ? -1 : u) : 9); g.restore();
      text(c.id, x + 24, y + 284, 36, on ? LIME : INK, 800); text(c.use, x + 24, y + 324, 25, INK, 500);
      plot(c, x + 24, y + 362, u, on);
    });
  }
  const tl = gsap.timeline({ paused: true }), clock = { t: 0 };
  tl.fromTo(clock, { t: 0 }, { t: T, duration: T, ease: "none", onUpdate: () => renderAt(clock.t) }, 0);
  window.__timelines = window.__timelines || {}; window.__timelines.main = tl; renderAt(0);
  const again = () => renderAt(clock.t); img.decode?.().then(again, () => {}); document.fonts.load("800 40px Outfit").then(again); document.fonts.load("500 30px Outfit").then(again);
})();

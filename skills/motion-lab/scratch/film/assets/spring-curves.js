// spring-curves.js: curvas medidas cuadro a cuadro que un resorte (k, c) no puede dar.
// Sin dependencias; <script> (window.SpringCurves) o CommonJS (node). Función pura de u = segundos desde el inicio:
// da lo mismo en qué orden se pidan los cuadros. Uso igual que el `spring(u)` de show-dont-tell y desk-in-a-click:
//   y = lerp(y0, y1, SpringCurves.dropSettle(t - t0))
//   gsap.to(el, { y: 0, duration: SpringCurves.DUR.dropSettle, ease: SpringCurves.ease("dropSettle") })
// Opciones de todas: { dur: segundos totales, amount: cuánto exagera (1 = lo medido) }.
(function (global) {
  "use strict";
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // cubic-bezier(x1, y1, x2, y2) evaluado en p (0..1)
  function bezier(p, x1, y1, x2, y2) {
    if (p <= 0) return 0; if (p >= 1) return 1;
    let lo = 0, hi = 1, s = p;
    for (let i = 0; i < 40; i++) { const x = 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s; if (x < p) lo = s; else hi = s; s = (lo + hi) / 2; }
    return 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
  }

  // Tramos: [segundo, valor, x1, x2] → x1/x2 son las manijas del tramo que LLEGA a ese punto (velocidad cero en cada extremo)
  function track(u, knots) {
    if (u <= knots[0][0]) return knots[0][1];
    for (let i = 1; i < knots.length; i++) {
      const [ta, va] = knots[i - 1], [tb, vb, x1, x2] = knots[i];
      if (u < tb) return va + (vb - va) * bezier((u - ta) / (tb - ta), x1, 0, x2, 1);
    }
    return knots[knots.length - 1][1];
  }

  // kind "arrive": va de 0 a 1 y `amount` exagera lo que se pasa · "react": sale de 0 y `amount` escala todo
  const TRACKS = {
    dropSettle: { kind: "arrive", knots: [[0, 0], [0.256, 1.406, 0.556, 0.532], [0.497, 0.908, 0.253, 0.527], [0.814, 1, 0.287, 0.146]] },
    popRing: { kind: "arrive", knots: [[0, 0], [0.187, 1.328, 0.02, 0.512], [0.437, 0.928, 0.295, 0.517], [0.634, 1, 0.376, 0.556]] },
    dipRebound: { kind: "arrive", knots: [[0, 0], [0.287, 1.708, 0.494, 0.443], [0.673, 1, 0.253, 0.394]] },
    turnNod: { kind: "react", knots: [[0, 0], [0.11, 1.013, 0.02, 0.779], [0.33, -0.493, 0.358, 0.352], [0.611, 0, 0.252, 0.655]] },
    hitRecoil: { kind: "react", knots: [[0, 0], [0.089, 1.015, 0.1, 0.98], [0.345, -0.622, 0.299, 0.474], [0.727, 0.057, 0.221, 0.54], [0.889, 0, 0.02, 0.768]] },
  };
  const DUR = { hangArc: 0.93, edgeStretch: 0.408 };
  for (const k in TRACKS) DUR[k] = TRACKS[k].knots[TRACKS[k].knots.length - 1][0];

  const make = (name) => (u, { dur = DUR[name], amount = 1, rest = 0 } = {}) => {
    const { kind, knots } = TRACKS[name], k = DUR[name] / dur, last = knots.length - 1;
    const scaled = knots.map(([t, v, a, b], i) => [t, kind === "arrive" ? (i ? 1 + (v - 1) * amount : 0) : v * amount + (i >= last - 1 && last > 3 ? rest : 0), a, b]);
    return track(u * k, scaled);
  };

  // Lanzamiento: 0 → 1 (arriba, se cuelga) → 0. Sube en el 36 % del tiempo y baja en el 64 %.
  // Al llegar a 0 trae velocidad: ahí va un golpe, un corte o la salida de cuadro.
  function hangArc(u, { dur = DUR.hangArc, rise = 0.333 / DUR.hangArc } = {}) {
    const p = clamp(u / dur, 0, 1);
    return p < rise ? Math.sin((p / rise) * Math.PI / 2) : 1 - bezier((p - rise) / (1 - rise), 0.59, 0.106, 0.955, 0.756);
  }

  // Letra (o barra) que entra estirada y se encoge al llegar. Devuelve lo que le FALTA a cada borde:
  //   lead 1 → 0 (borde que va adelante) y trail gain → 0 (el de atrás). Largo extra = (trail − lead) · distancia.
  // axis "x": mismos tiempos, el de atrás viene 1.73 veces más lejos · "y": viene casi igual de lejos, pero llega 0.046 s tarde.
  const EDGE = { x: { lag: 0, gain: 1.73, curve: [0.116, 0.511, 0.3, 1.002], dur: 0.408 }, y: { lag: 0.046, gain: 1.03, curve: [0.164, 0.838, 0.375, 1.008], dur: 0.252 } };
  function edgeStretch(u, { axis = "x", dur = EDGE[axis].dur, lag = EDGE[axis].lag, gain = EDGE[axis].gain } = {}) {
    const c = EDGE[axis].curve, left = (v) => { const p = clamp(v / dur, 0, 1); return 1 - bezier(p, ...c); };
    return { lead: left(u), trail: gain * left(u - lag) };
  }

  const api = { bezier, track, hangArc, edgeStretch, DUR, TRACKS };
  for (const k in TRACKS) api[k] = make(k);
  // Para GSAP: mismo movimiento, la duración la pone el tween
  api.ease = (name, opts = {}) => (p) => api[name](p * DUR[name], { ...opts, dur: DUR[name] });
  // Orden de entrada con separación fija: stagger(i, 0.1) → segundo en que arranca la pieza i
  api.stagger = (i, gap = 0.1) => i * gap;

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.SpringCurves = api;
})(typeof window !== "undefined" ? window : globalThis);

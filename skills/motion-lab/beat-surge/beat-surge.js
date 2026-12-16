// beat-surge.js — avance que nunca se detiene y recibe un empujón en cada beat. Función pura del tiempo, sin dependencias.
// Funciona como <script> (window.beatSurge) y como módulo CommonJS.
(function (global) {
  "use strict";
  /**
   * Posición acumulada en el segundo t (px, grados, unidades: lo que quieras mover).
   * beats  number[]  segundos de cada golpe: BeatSnap.grid(), BeatSnap.beats() o `hyperframes beats`
   * drift  por segundo, lo que avanza siempre   ·   kick  lo que suma cada beat   ·   dur  s que tarda el empujón
   */
  function beatSurge(t, { beats = [], drift = 248, kick = 289, dur = 0.426 } = {}) {
    let x = drift * t;
    for (const b of beats) {
      const u = (t - b) / dur;
      if (u > 0) x += kick * (u >= 1 ? 1 : 1 - 2 ** (-10 * u)); // expo.out
    }
    return x;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = beatSurge;
  else global.beatSurge = beatSurge;
})(typeof window !== "undefined" ? window : globalThis);

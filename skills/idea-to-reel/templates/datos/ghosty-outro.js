    // Cierre de la carrera de datos: Ghosty entra cuando la gráfica se encoge, saluda y mira el resultado.
    // Tiempos desde window.RACE (race.data.js): hold termina en start + race + hold.
    const R = window.RACE, TM = Object.assign({ start: 0.4, race: 22, hold: 3, outro: 4.6 }, R.timing || {});
    const T0 = TM.start + TM.race + TM.hold, DUR = T0 + (TM.outro || 0);
    const tl = gsap.timeline({ paused: true });
    const rig = GhostyRig.create(tl, { root: "#gh-stage" });
    rig.place(235, 1380, 1.8);
    rig.idle(0, DUR, { amp: 4, period: 1.8 });
    if (TM.outro) {
      tl.set("#gh-layer", { opacity: 1 }, T0 + 0.45);
      rig.enter(T0 + 0.45).wave(T0 + 1.1).blink(T0 + 2.0).look(T0 + 2.3, "up").nod(T0 + 2.9, { times: 2 }).happy(T0 + 3.6);
    }

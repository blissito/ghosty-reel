// bodega3d · motor de la plantilla «Bodega 3D». No se edita: lo actualiza la casa (house.txt).
// La bodega viene horneada de Blender (assets/bodega.glb + la luz en noche.jpg / dia.jpg, del anuncio «Las once de la noche»).
// Encima van las cosas del negocio (prop), de plastilina, y la cámara de cada escena (shot). Todo es función del tiempo:
// el mismo segundo pinta el mismo cuadro, en el navegador y en el render de la nube.
// Partes: plan (tiempos; corre igual en node) · paint (three.js, sólo navegador) · touch (modo tocable de la app).
(function (G) {
  "use strict";
  const W = 1080, H = 1920, LEAD = 0.45, TAIL = 0.75, MIN = 3, GLIDE = 1.1, FIRST = 0.35;
  // Lo que puede haber en la bodega. size multiplica; las medidas van en metros, con la base en y
  const KINDS = { jug: "garrafa", box: "caja", bottle: "botella", bucket: "cubeta", crate: "huacal", plant: "planta", bag: "bolsa", sign: "letrero" };
  const COLORS = { menta: "#85DDCB", lila: "#C9C3F4", lavanda: "#8483E0", durazno: "#F4B393", rosa: "#F2A7B8", amarillo: "#F6D776", crema: "#FFF4E0", cielo: "#9CC9F0", verde: "#8DCF6E", rojo: "#E0605A", cafe: "#C9A27A", blanco: "#FFFDF8", tinta: "#1B1B1F" };
  // Lugar de una cosa y toma de una escena: un solo texto, para que la app los cambie a mano sin pasar por Yivi
  const N = "(-?\\d+(?:\\.\\d+)?)";
  const PLACE = new RegExp(`^\\s*([a-z0-9-]+)\\s*:\\s*${N}\\s+${N}\\s+${N}(?:\\s+giro\\s+${N})?\\s*$`, "i");
  const SHOT = new RegExp(`^\\s*([a-z0-9-]+)\\s*:\\s*${N}\\s+${N}\\s+${N}\\s+mira\\s+${N}\\s+${N}\\s+${N}(?:\\s+lente\\s+${N})?(\\s+fija)?\\s*$`, "i");
  const f2 = (n) => (Math.round(n * 100) / 100).toFixed(2).replace(/^-0\.00$/, "0.00");
  const placeText = (id, p) => `${id}: ${f2(p.x)} ${f2(p.y)} ${f2(p.z)}${Math.round(p.turn) ? " giro " + Math.round(p.turn) : ""}`;
  const shotText = (id, s) => `${id}: ${f2(s.pos[0])} ${f2(s.pos[1])} ${f2(s.pos[2])} mira ${f2(s.look[0])} ${f2(s.look[1])} ${f2(s.look[2])} lente ${Math.round(s.fov)}${s.fixed ? " fija" : ""}`;
  const parsePlace = (s) => { const m = PLACE.exec(String(s ?? "")); return m && { id: m[1], x: +m[2], y: +m[3], z: +m[4], turn: +(m[5] ?? 0) }; };
  const parseShot = (s) => { const m = SHOT.exec(String(s ?? "")); return m && { id: m[1], pos: [+m[2], +m[3], +m[4]], look: [+m[5], +m[6], +m[7]], fov: +(m[8] ?? 40), fixed: !!m[9] }; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (u) => (u = clamp(u), u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const spring = (u) => (u <= 0 ? 0 : u >= 1.6 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(9 * u));

  // ================= plan: lo que escribe film.html =================
  const st = { shape: null, video: {}, props: [], scenes: [], problems: [], warnings: [] };
  const bad = (m) => st.problems.push(m), warn = (m) => st.warnings.push(m);
  G.format = (s) => { if (s !== "vertical") bad(`este estilo sólo hace videos verticales: deja format("vertical")`); st.shape = "vertical"; };
  G.video = (o = {}) => { st.video = o || {}; if (o.url && String(o.url).length > 28) bad(`video: la dirección «${o.url}» es muy larga (máx. 28 letras)`); if (o.mood && !["playful", "warm", "urgent"].includes(o.mood)) bad(`video: mood va «playful», «warm» o «urgent»`); };
  G.prop = (id, o = {}) => {
    if (!/^[a-z0-9-]{1,24}$/.test(String(id))) return bad(`prop("${id}"): el nombre va en minúsculas, números o guiones`);
    if (st.props.some((p) => p.id === id)) return bad(`prop("${id}") está dos veces`);
    if (!KINDS[o.what]) return bad(`prop("${id}"): what va ${Object.keys(KINDS).map((k) => `"${k}"`).join(", ")}`);
    const p = parsePlace(o.place);
    if (!p) return bad(`prop("${id}"): place va así: "${id}: 0.40 0.94 0.30 giro 15" (x, altura, fondo en metros; giro en grados)`);
    if (p.id !== id) bad(`prop("${id}"): su place empieza con su nombre: "${id}: …"`);
    const color = COLORS[o.color] || (/^#[0-9a-f]{6}$/i.test(o.color ?? "") ? o.color : null);
    if (o.color && !color) bad(`prop("${id}"): color va como ${Object.keys(COLORS).join(", ")} o #rrggbb`);
    if (o.what === "sign" && !String(o.text ?? "").trim()) bad(`prop("${id}"): el letrero lleva text`);
    if (String(o.text ?? "").length > 24) bad(`prop("${id}"): text va de máx. 24 letras`);
    st.props.push({ id, what: o.what, place: String(o.place).trim(), x: p.x, y: p.y, z: p.z, turn: p.turn, color: color || "#C9C3F4", size: clamp(Number(o.size) || 1, 0.3, 4), text: String(o.text ?? "") });
  };
  G.scene = (id, o = {}) => {
    if (!/^[a-z0-9_-]{1,24}$/i.test(String(id))) return bad(`scene("${id}"): el nombre va con letras, números o guiones`);
    if (st.scenes.some((s) => s.id === id)) return bad(`scene("${id}") está dos veces`);
    const lines = Array.isArray(o.lines) ? o.lines.map(String) : o.lines ? [String(o.lines)] : [];
    if (lines.length > 3) bad(`scene("${id}"): lines lleva de 0 a 3 renglones`); lines.forEach((l) => l.length > 18 && bad(`scene("${id}"): «${l}» es muy largo (máx. 18 letras por renglón)`));
    const shot = parseShot(o.shot); if (!shot) bad(`scene("${id}"): shot va así: "${id}: 0.95 2.10 4.60 mira 0.02 1.15 -0.05 lente 48" (dónde está la cámara, a qué mira y su lente)`);
    else if (shot.id !== id) bad(`scene("${id}"): su shot empieza con su nombre: "${id}: …"`);
    if (o.light && !["noche", "dia"].includes(o.light)) bad(`scene("${id}"): light va "noche" o "dia"`);
    const show = o.show == null ? null : Array.isArray(o.show) ? o.show.map(String) : (bad(`scene("${id}"): show es una lista de props`), null);
    st.scenes.push({ id, label: String(o.label || ""), lines, shot, shotText: String(o.shot || "").trim(), light: o.light === "dia" ? "dia" : "noche", show, voice: o.voice ? String(o.voice) : id, seconds: Number(o.seconds) || 0 });
  };

  function plan() {
    const D = G.FILM_DATA || {}, V = D.voice || {}, ids = new Set(st.props.map((p) => p.id));
    if (!st.shape) bad('falta format("vertical") arriba de las escenas');
    if (!st.scenes.length) bad("no hay escenas: agrega scene(\"…\", {…})");
    if (st.scenes.length > 9) warn("más de 9 escenas: un reel de bodega va mejor con 4 a 7");
    const seen = new Map(); st.props.forEach((p) => { if (seen.has(p.place)) bad(`prop("${p.id}") y prop("${seen.get(p.place)}") están en el mismo lugar`); seen.set(p.place, p.id); });
    st.scenes.forEach((s) => (s.show || []).forEach((k) => !ids.has(k) && bad(`scene("${s.id}"): show nombra "${k}", que no existe`)));
    let t = 0; const scenes = [], events = [], cuts = [];
    st.scenes.forEach((s, i) => {
      const v = V[s.voice], speech = v ? v.seconds : 0, lead = i ? LEAD : FIRST + LEAD;
      if (!v) warn(`la escena "${s.id}" no tiene voz (lines.json con id "${s.voice}")`);
      const dur = Math.max(MIN, s.seconds, lead + speech + TAIL), r = { ...s, start: t, next: t + dur, voiceAt: t + lead, speech, words: v ? v.words || [] : [] };
      scenes.push(r); if (i) { cuts.push(t); events.push({ t, kind: "swish" }); } t += dur;
    });
    // cada cosa aparece en la primera escena que la muestra, una tras otra
    const appear = {}; scenes.forEach((s) => { let k = 0; st.props.forEach((p) => { if (appear[p.id] == null && (!s.show || s.show.includes(p.id))) { appear[p.id] = s.start + (s.start ? GLIDE * 0.6 : 0.5) + 0.16 * k++; events.push({ t: appear[p.id], kind: "pop" }); } }); });
    if (scenes.length) events.push({ t: scenes.at(-1).start + 0.4, kind: "win" });
    const seconds = Math.round(t * 30) / 30;
    return { shape: "vertical", shapes: ["vertical"], width: W, height: H, seconds, mood: st.video.mood || "warm", problems: st.problems, warnings: st.warnings, props: st.props, appear, video: st.video,
      scenes: scenes.map((s) => ({ ...s, label: s.label || s.lines.join(" ") || s.id })), resolved: { seconds, cuts, events } };
  }

  // ================= paint: sólo navegador =================
  function finish() {
    const F = plan(); G.__plan = F; if (typeof document === "undefined") return;
    const T = G.THREE, root = document.getElementById("root"), canvas = document.getElementById("c");
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = T.SRGBColorSpace; renderer.setClearColor(0x2e2a52, 1);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(40, W / H, 0.08, 30) /* near/far justos a la bodega: sin superficies que tiemblen */, v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
    const roomMat = new T.MeshBasicMaterial({ color: 0xffffff }), BAKE = {};
    const hemi = new T.HemisphereLight(0xfff4e6, 0x8a7fa8, 1.6), sun = new T.DirectionalLight(0xffffff, 1.4); sun.position.set(1.5, 3.2, 2.4); scene.add(hemi, sun, sun.target);
    // sombra suave bajo cada cosa (de plastilina: una mancha, no una sombra dura)
    const blobTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, "rgba(40,30,60,0.55)"); r.addColorStop(1, "rgba(40,30,60,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
    const clay = (hex) => new T.MeshStandardMaterial({ color: new T.Color(hex), roughness: 0.82, metalness: 0 });
    const shade = (hex, k) => { const c = new T.Color(hex); c.offsetHSL(0, -0.05, k); return "#" + c.getHexString(); };
    const RB = (w, h, d, r) => new T.RoundedBoxGeometry(w, h, d, 4, r);
    const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); return m; };
    const labelTex = (text, bg, fg) => { const c = document.createElement("canvas"); c.width = 1024; c.height = 320; const g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, 1024, 320); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; let px = 170; g.font = `800 ${px}px Outfit`; while (g.measureText(text).width > 920 && px > 60) g.font = `800 ${(px -= 6)}px Outfit`; g.fillText(text, 512, 170); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
    // Cada cosa: un grupo con la base en y = 0
    function build(p) {
      const g = new T.Group(), c = p.color, main = clay(c), dark = clay(shade(c, -0.12)), light = clay(shade(c, 0.12)), white = clay("#FFFDF8");
      if (p.what === "jug") { g.add(mesh(RB(0.24, 0.32, 0.17, 0.045), main, 0, 0.16, 0)); g.add(mesh(new T.CylinderGeometry(0.035, 0.038, 0.05, 24), white, 0.06, 0.345, 0)); const h = mesh(new T.TorusGeometry(0.045, 0.013, 12, 24, Math.PI), dark, -0.045, 0.31, 0); g.add(h); g.add(mesh(RB(0.17, 0.12, 0.005, 0.004), white, 0, 0.15, 0.087)); }
      if (p.what === "box") { g.add(mesh(RB(0.36, 0.26, 0.28, 0.02), main, 0, 0.13, 0)); g.add(mesh(RB(0.07, 0.262, 0.282, 0.004), light, 0, 0.13, 0)); }
      if (p.what === "bottle") { g.add(mesh(new T.CylinderGeometry(0.05, 0.052, 0.2, 28), main, 0, 0.1, 0)); g.add(mesh(new T.SphereGeometry(0.05, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), main, 0, 0.2, 0)); g.add(mesh(new T.CylinderGeometry(0.02, 0.02, 0.06, 18), main, 0, 0.25, 0)); g.add(mesh(new T.CylinderGeometry(0.024, 0.024, 0.03, 18), white, 0, 0.29, 0)); g.add(mesh(new T.CylinderGeometry(0.0515, 0.0525, 0.08, 28), white, 0, 0.1, 0)); }
      if (p.what === "bucket") { g.add(mesh(new T.CylinderGeometry(0.15, 0.12, 0.24, 32, 1, true), main, 0, 0.12, 0)); g.children[0].material.side = T.DoubleSide; g.add(mesh(new T.CylinderGeometry(0.12, 0.12, 0.01, 32), dark, 0, 0.005, 0)); g.add(mesh(new T.TorusGeometry(0.15, 0.012, 10, 40), light, 0, 0.24, 0)); g.children[2].rotation.x = Math.PI / 2; const h = mesh(new T.TorusGeometry(0.15, 0.007, 8, 32, Math.PI), dark, 0, 0.24, 0); g.add(h); }
      if (p.what === "crate") { for (const y of [0.04, 0.13, 0.22]) { g.add(mesh(RB(0.46, 0.06, 0.02, 0.008), main, 0, y, 0.15)); g.add(mesh(RB(0.46, 0.06, 0.02, 0.008), main, 0, y, -0.15)); g.add(mesh(RB(0.02, 0.06, 0.3, 0.008), main, 0.22, y, 0)); g.add(mesh(RB(0.02, 0.06, 0.3, 0.008), main, -0.22, y, 0)); } g.add(mesh(RB(0.44, 0.02, 0.28, 0.006), dark, 0, 0.01, 0)); }
      if (p.what === "plant") { g.add(mesh(new T.CylinderGeometry(0.11, 0.08, 0.18, 28), main, 0, 0.09, 0)); const leaf = clay("#8DCF6E"), leaf2 = clay("#6DB86A"); [[0, 0.3, 0, 0.12, leaf], [0.08, 0.25, 0.04, 0.08, leaf2], [-0.08, 0.26, -0.02, 0.085, leaf2], [0.02, 0.4, -0.03, 0.07, leaf]].forEach(([x, y, z, r, m]) => g.add(mesh(new T.SphereGeometry(r, 24, 16), m, x, y, z))); }
      if (p.what === "bag") { g.add(mesh(RB(0.24, 0.28, 0.12, 0.03), main, 0, 0.14, 0)); const h = mesh(new T.TorusGeometry(0.06, 0.012, 10, 24, Math.PI), dark, 0, 0.28, 0); g.add(h); g.add(mesh(RB(0.12, 0.08, 0.004, 0.004), white, 0, 0.16, 0.061)); }
      if (p.what === "sign") { g.add(mesh(RB(0.66, 0.22, 0.03, 0.03), main, 0, 0.11, 0)); const lab = mesh(new T.PlaneGeometry(0.6, 0.18), new T.MeshBasicMaterial({ map: labelTex(p.text || "", shade(c, 0.2), "#1B1B1F"), toneMapped: false }), 0, 0.11, 0.019); g.add(lab); }
      g.traverse((o) => { if (o.isMesh) o.userData.prop = p.id; });
      const blob = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }), 0, 0.003, 0); blob.rotation.x = -Math.PI / 2; const box = new T.Box3().setFromObject(g), sz = box.getSize(new T.Vector3()); blob.scale.set(sz.x * 1.5, sz.z * 1.5 + 0.06, 1); blob.userData.blob = true;
      const holder = new T.Group(); holder.add(blob, g); holder.userData = { id: p.id, body: g, blob }; return holder;
    }
    const items = new Map(); F.props.forEach((p) => { const h = build(p); items.set(p.id, { p, h }); scene.add(h); });
    // Textos de cada escena: en el DOM (la app los cambia con doble clic) y en el lugar de siempre
    const layer = document.createElement("div"); layer.id = "lines"; root.appendChild(layer);
    const blocks = F.scenes.map((s) => { const b = document.createElement("div"); b.id = "l-" + s.id; b.className = "block"; s.lines.forEach((l) => { const d = document.createElement("div"); d.textContent = l; b.appendChild(d); }); layer.appendChild(b); return b; });
    const url = F.video.url ? (() => { const u = document.createElement("div"); u.id = "url"; u.textContent = F.video.url; root.appendChild(u); return u; })() : null;
    let touch = null; // modo tocable: la cámara y las cosas las mueve la persona
    const shotAt = (s, t) => { const u = clamp((t - s.start) / (s.next - s.start)), pos = v3(s.shot.pos), look = v3(s.shot.look); pos.lerp(look, 0.05 * u); return { pos, look, fov: s.shot.fov }; };
    let want = 0, shown = -1, ok = false;
    function frame(t) {
      t = clamp(t, 0, F.seconds - 0.001); const R = F.scenes; let i = R.findIndex((s) => t < s.next); if (i < 0) i = R.length - 1; const s = R[i];
      roomMat.map = BAKE[s.light]; roomMat.needsUpdate = true;
      const night = s.light === "noche"; hemi.intensity = night ? 1.25 : 1.7; hemi.color.set(night ? 0xd9d2ff : 0xfff4e6); sun.intensity = night ? 0.9 : 1.5; sun.color.set(night ? 0xbfc8ff : 0xfff1dd); renderer.setClearColor(night ? 0x2e2a52 : 0xf1e2cf, 1);
      if (touch && touch.scene !== s && !touch.flying) { touch.scene = s; if (touch.picked() && s.show && !s.show.includes(touch.picked())) touch.select(null); setTimeout(list, 0); const c = shotAt(s, s.start); camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); touch.orbit.target.copy(c.look); touch.orbit.update(); }
      if (!touch) { // la cámara: cada escena tiene su toma y se llega a ella deslizándose
        let c = shotAt(s, t); if (i > 0 && t - s.start < GLIDE) { const a = shotAt(R[i - 1], R[i - 1].next), k = ease((t - s.start) / GLIDE); c = { pos: a.pos.lerp(c.pos, k), look: a.look.lerp(c.look, k), fov: a.fov + (c.fov - a.fov) * k }; }
        camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.look);
      }
      items.forEach(({ p, h }) => { if (touch && touch.drag === p.id) return; /* lo que la persona arrastra no se regresa solo */ const on = !s.show || s.show.includes(p.id), at = F.appear[p.id]; const k = !on || at == null ? 0 : touch ? 1 : spring((t - at) / 0.55); h.visible = k > 0.001; const bob = touch ? 0 : Math.sin((t - (at || 0)) * 2.2 + p.x * 9) * 0.012; h.position.set(p.x, p.y, p.z); h.rotation.y = (p.turn * Math.PI) / 180; h.scale.setScalar(p.size * Math.max(0.001, k)); h.userData.body.scale.set(1 - bob, 1 + bob, 1 - bob); });
      blocks.forEach((b, k) => { const on = k === i && R[k].lines.length; b.style.display = on ? "flex" : "none"; if (on) { const u = k ? spring((t - R[k].start - GLIDE * 0.5) / 0.5) : 1; /* la portada sale completa desde el primer cuadro: es la miniatura */ b.style.transform = `translateX(-50%) scale(${0.6 + 0.4 * u})`; b.style.opacity = String(clamp(u * 2)); } });
      if (url) { const last = i === R.length - 1, u = last ? spring((t - s.start - 0.6) / 0.5) : 0; url.style.display = u > 0.01 ? "block" : "none"; url.style.transform = `translateX(-50%) scale(${0.6 + 0.4 * u})`; }
      renderer.render(scene, camera);
    }
    const go = () => { const n = Math.floor(want * 30 + 0.001); if (ok && n !== shown) { frame(want); shown = n; } };
    const ready = (async () => {
      const tex = async (n) => { const x = await new T.TextureLoader().loadAsync("assets/" + n); x.flipY = false; x.colorSpace = T.SRGBColorSpace; x.anisotropy = renderer.capabilities.getMaxAnisotropy(); return x; };
      const loader = new T.GLTFLoader(); loader.setMeshoptDecoder(T.MeshoptDecoder);
      const [gltf, noche, dia] = await Promise.all([loader.loadAsync("assets/bodega.glb"), tex("noche.jpg"), tex("dia.jpg"), document.fonts.load("800 60px Outfit")]);
      BAKE.noche = noche; BAKE.dia = dia; gltf.scene.traverse((o) => { if (o.isMesh) o.material = roomMat; }); scene.add(gltf.scene);
      // los letreros usan la letra: se vuelven a pintar ya cargada
      items.forEach(({ p, h }) => { if (p.what === "sign") { scene.remove(h); const n = build(p); items.set(p.id, { p, h: n }); scene.add(n); } });
      ok = true; shown = -1; go();
    })();
    ((G.__hf ??= {}).buildReady ??= {}).bodega3d = ready;
    G.addEventListener("hf-seek", (e) => { want = e.detail.time; go(); e.detail.waitUntil?.(ready); });
    const tl = gsap.timeline({ paused: true }), k = { t: 0 }; tl.to(k, { t: F.seconds, duration: F.seconds, ease: "none", onUpdate: () => { want = k.t; go(); } }, 0);
    (G.__timelines ??= {}).main = tl;
    // Señalar: qué cosa hay en el cuadro, proyectada a la pantalla (lo más chico primero)
    G.__hits = () => { if (!ok) return []; frame(want); shown = -1; const R = F.scenes, i = Math.max(0, R.findIndex((s) => want < s.next)), sc = { n: i + 1, type: "bodega" }, out = [];
      items.forEach(({ p, h }) => { if (!h.visible) return; const b = new T.Box3().setFromObject(h.userData.body), xs = [], ys = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const q = new T.Vector3(x, y, z).project(camera); if (q.z > 1) continue; xs.push((q.x + 1) / 2); ys.push((1 - q.y) / 2); }
        if (!xs.length) return; const l = clamp(Math.min(...xs)), r = clamp(Math.max(...xs)), tp = clamp(Math.min(...ys)), bt = clamp(Math.max(...ys)); if (r - l < 0.01 || bt - tp < 0.005) return;
        out.push({ kind: KINDS[p.what], what: p.id, text: p.text || "", rect: [l, tp, r - l, bt - tp], scene: sc }); });
      return out.sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]); };

    // ================= touch: modo tocable (lo prende la app con el video en pausa) =================
    const tell = (m) => { m.gvText = 1; parent.postMessage(m, "*"); };
    const nameOf = (id) => String(id).replace(/[-_]+/g, " ").replace(/\d+$/, (n) => " " + n).replace(/\s+/g, " ").trim(); /* el nombre que le puso Yivi (cuadernos, mochila), no el tipo */
    /* las cosas que se ven en esta escena, con su nombre: la app las pone como fichas para elegir sin atinarle */
    const list = () => { if (!touch) return; const s = touch.scene; parent.postMessage({ gv3d: "list", items: [...items.values()].filter(({ p }) => (!s.show || s.show.includes(p.id)) && F.appear[p.id] != null).map(({ p }) => ({ id: p.id, name: nameOf(p.id) })), picked: touch.picked() }, "*"); };
    G.__scene3d = {
      // un cambio que llega de afuera (de otra persona, o uno tuyo que aún no se guarda): se pone encima
      redo(e) { if (!String(e.selector || "").startsWith("@3d")) return false; const p = parsePlace(e.to), s = !p && parseShot(e.to);
        if (p && items.has(p.id)) { const it = items.get(p.id); Object.assign(it.p, { x: p.x, y: p.y, z: p.z, turn: p.turn, place: String(e.to).trim() }); }
        if (s) { const sc = F.scenes.find((x) => x.id === s.id); if (sc) { sc.shot = s; sc.shotText = String(e.to).trim(); } }
        shown = -1; go(); if (touch) { frame(want); touch.paint(); } return true; },
      on(t) { if (touch) return; if (!ok) return void ready.then(() => G.__scene3d.on()); const R = F.scenes, i = Math.max(0, R.findIndex((s) => want < s.next)), s = R[i];
        const orbit = new T.OrbitControls(camera, canvas); orbit.target.copy(v3(s.shot.look)); orbit.enableDamping = false; orbit.minDistance = 0.4; orbit.maxDistance = 9; orbit.maxPolarAngle = Math.PI * 0.49; orbit.minPolarAngle = 0.15; orbit.minAzimuthAngle = -1.15; orbit.maxAzimuthAngle = 1.15; orbit.maxDistance = 7; orbit.rotateSpeed = 0.6; /* sólo se gira por el frente de la bodega: nunca se atraviesa una pared */
        const ray = new T.Raycaster(), ptr = new T.Vector2(); let picked = null, down = null;
        const shown3d = () => [...items.values()].filter((x) => x.h.visible);
        const rayAt = (e) => { const r = canvas.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W, py = ((e.clientY - r.top) / r.height) * H; ptr.set((px / W) * 2 - 1, -(py / H) * 2 + 1); ray.setFromCamera(ptr, camera); return [px, py]; };
        /* la cosa que toca el rayo (subiendo hasta el grupo que trae su nombre) */
        const under = (e) => { rayAt(e); const hit = ray.intersectObjects(shown3d().map((x) => x.h.userData.body), true)[0]; if (!hit) return null; let o = hit.object; while (o && !o.userData.prop) o = o.parent; return o ? o.userData.prop : null; };
        /* para un toque: si el rayo no toca nada, la cosa cuyo centro quedó más cerca (a 70 px), para que lo chico también se pueda tocar */
        const pick = (e) => { const id = under(e); if (id) return id; const [px, py] = rayAt(e); let best = null, d0 = 70; shown3d().forEach(({ p, h }) => { const c = new T.Box3().setFromObject(h.userData.body).getCenter(new T.Vector3()).project(camera); if (c.z > 1) return; const d = Math.hypot(((c.x + 1) / 2) * W - px, ((1 - c.y) / 2) * H - py); if (d < d0) { d0 = d; best = p.id; } }); return best; };
        /* resaltado suave: lo que se va a tocar brilla un poco; lo elegido brilla más y lleva un aro en el piso */
        const ring = new T.Mesh(new T.RingGeometry(0.46, 0.5, 48), new T.MeshBasicMaterial({ color: 0x85ddcb, transparent: true, opacity: 0.95, depthTest: false, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 9; ring.visible = false; scene.add(ring);
        const ringAt = () => { const it = picked && items.get(picked); ring.visible = !!it; if (!it) return; const sz = new T.Box3().setFromObject(it.h.userData.body).getSize(new T.Vector3()); ring.position.set(it.h.position.x, it.h.position.y + 0.006, it.h.position.z); ring.scale.setScalar(Math.max(sz.x, sz.z) * 1.25 + 0.1); };
        let hov = null; const glow = () => items.forEach(({ p, h }) => { const k = p.id === picked ? 0.22 : p.id === hov ? 0.14 : 0; h.userData.body.traverse((o) => { if (o.isMesh && o.material.emissive) { o.material.emissive.setRGB(1, 0.96, 0.86); o.material.emissiveIntensity = k; } }); });
        const paint = () => { ringAt(); renderer.render(scene, camera); };
        const select = (id) => { picked = id && items.has(id) ? id : null; glow(); paint(); parent.postMessage({ gv3d: "picked", id: picked, name: picked ? nameOf(picked) : null }, "*"); };
        /* guardar dónde quedó una cosa */
        const save = (it) => { const before = it.p.place, h = it.h; if (h.position.y < 0) h.position.y = 0; it.p.x = h.position.x; it.p.y = h.position.y; it.p.z = h.position.z; /* se puede subir y bajar; nunca bajo el piso */ it.p.turn = ((((h.rotation.y * 180) / Math.PI) % 360) + 360) % 360; if (it.p.turn > 180) it.p.turn -= 360; const to = placeText(it.p.id, it.p); if (to === before) return; it.p.place = to;
          tell({ state: "done", from: before, to, was: before, html: "", wasHtml: "", selector: "@3d:" + it.p.id }); };
        /* Sin flechas: la cosa se agarra con el dedo. Mover la desliza sobre su piso, Subir la sube o baja, Girar la gira. Empezar en un hueco gira la cámara */
        let grab = null; const plane = new T.Plane(), at = new T.Vector3();
        const pd = (e) => { down = [e.clientX, e.clientY]; const id = under(e); if (!id) return; if (id !== picked) select(id); const it = items.get(id), h = it.h; plane.set(new T.Vector3(0, 1, 0), -h.position.y); rayAt(e); const on = ray.ray.intersectPlane(plane, at);
          grab = { it, mode: touch.mode, x: e.clientX, y: e.clientY, y0: h.position.y, r0: h.rotation.y, dx: on ? h.position.x - at.x : 0, dz: on ? h.position.z - at.z : 0, per: (camera.position.distanceTo(h.position) * 2 * Math.tan((camera.fov * Math.PI) / 360)) / H, moved: false }; orbit.enabled = false; touch.drag = id; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} };
        const gm = (e) => { if (!grab) return; const h = grab.it.h; if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 8 && !grab.moved) return; grab.moved = true;
          if (grab.mode === "lift") h.position.y = Math.max(0, grab.y0 + (grab.y - e.clientY) * grab.per); else if (grab.mode === "rotate") h.rotation.y = grab.r0 + (e.clientX - grab.x) * 0.012; else { rayAt(e); if (ray.ray.intersectPlane(plane, at) && at.distanceTo(camera.position) < 14) { h.position.x = clamp(at.x + grab.dx, -3.2, 3.2); h.position.z = clamp(at.z + grab.dz, -3.6, 3.2); } } paint(); };
        const gu = () => { if (!grab) return; const g = grab; grab = null; orbit.enabled = true; touch.drag = null; if (g.moved) save(g.it); };
        /* un toque (se suelta a menos de 30 px del cuadro ≈ 9 px de pantalla en el teléfono) elige o suelta */
        const pu = (e) => { const d = down, moved = grab && grab.moved; down = null; gu(); if (!d || moved || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 30) return; const id = pick(e); if (!id) parent.postMessage({ gv3d: "miss" }, "*"); /* tocó la bodega horneada: no se mueve */ if (id !== picked) select(id); };
        const pm = (e) => { if (grab) return gm(e); if (e.buttons) return; const id = pick(e); canvas.style.cursor = id ? "grab" : ""; if (id !== hov) { hov = id; glow(); paint(); } }, pl = () => { if (hov) { hov = null; glow(); paint(); } };
        const opt = { capture: true }; /* antes que la cámara: si el dedo cae en una cosa, la cámara no gira */
        canvas.addEventListener("pointerdown", pd, opt); canvas.addEventListener("pointerup", pu); canvas.addEventListener("pointercancel", gu); canvas.addEventListener("pointermove", pm); canvas.addEventListener("pointerleave", pl); canvas.style.touchAction = "none"; root.classList.add("touching");
        touch = { orbit, mode: "translate", scene: s, drag: null, paint, off: () => { canvas.removeEventListener("pointerdown", pd, opt); canvas.removeEventListener("pointerup", pu); canvas.removeEventListener("pointercancel", gu); canvas.removeEventListener("pointermove", pm); canvas.removeEventListener("pointerleave", pl); canvas.style.cursor = ""; root.classList.remove("touching"); hov = null; picked = null; glow(); scene.remove(ring); orbit.dispose(); }, select, picked: () => picked };
        list();
        orbit.addEventListener("change", () => renderer.render(scene, camera));
        frame(want); },
      off() { if (!touch) return; touch.off(); touch = null; shown = -1; go(); },
      mode(m) { if (touch) touch.mode = m === "rotate" || m === "lift" ? m : "translate"; },
      // «Fijar toma»: la cámara de ahora se vuelve la de esta escena
      // «Fijar toma»: la cámara de ahora se vuelve la de esta escena, y se enseña el viaje desde la toma anterior hasta ésta
      fix() { if (!touch || touch.flying) return; const s = touch.scene, was = s.shotText, look = touch.orbit.target.clone(), next = { pos: camera.position.toArray(), look: look.toArray(), fov: camera.fov, fixed: true }, to = shotText(s.id, next);
        if (to !== was) { s.shot = { id: s.id, ...next }; s.shotText = to; tell({ state: "done", from: was, to, was, html: "", wasHtml: "", selector: "@3d:toma:" + s.id }); }
        parent.postMessage({ gv3d: "fixed", list: G.__scene3d.fixed() }, "*");
        const R = F.scenes, i = R.indexOf(s); if (i < 1 || typeof requestAnimationFrame !== "function") return;
        const a = shotAt(R[i - 1], R[i - 1].next), b = { pos: v3(next.pos), look: v3(next.look), fov: next.fov }, o = touch.orbit, t0 = performance.now(), ms = 1400; touch.flying = true; o.enabled = false;
        const step = (now) => { if (!touch) return; const k = ease((now - t0) / ms); camera.position.lerpVectors(a.pos, b.pos, k); const l = a.look.clone().lerp(b.look, k); camera.fov = a.fov + (b.fov - a.fov) * k; camera.updateProjectionMatrix(); camera.lookAt(l); renderer.render(scene, camera);
          if (k < 1) requestAnimationFrame(step); else { o.target.copy(b.look); o.update(); o.enabled = true; touch.flying = false; } };
        camera.position.copy(a.pos); requestAnimationFrame(step); },
      select(id) { if (touch) touch.select(id); },
      next(back) { if (!touch) return; const s = touch.scene, ids = [...items.values()].filter(({ p }) => (!s.show || s.show.includes(p.id)) && F.appear[p.id] != null).map(({ p }) => p.id); if (!ids.length) return; const i = ids.indexOf(touch.picked()); touch.select(ids[(i + (back ? -1 : 1) + ids.length) % ids.length]); },
      fixed() { return F.scenes.map((x, i) => (x.shot && x.shot.fixed ? i : -1)).filter((i) => i >= 0); },
    };
    G.__scene3d.probe = () => { const out = []; items.forEach(({ p, h }) => { if (!h.visible) return; const b = new T.Box3().setFromObject(h.userData.body), c = b.getCenter(new T.Vector3()), pr = (x, y, z) => { const q = new T.Vector3(x, y, z).project(camera); return [(q.x + 1) / 2, (1 - q.y) / 2]; };
      out.push({ id: p.id, pts: [pr(c.x, c.y, c.z), pr(c.x, b.max.y * 0.25 + c.y * 0.75, c.z), pr(c.x, b.min.y * 0.25 + c.y * 0.75, c.z), pr(b.min.x * 0.25 + c.x * 0.75, c.y, c.z), pr(b.max.x * 0.25 + c.x * 0.75, c.y, c.z)] }); }); return out; };
    G.addEventListener("message", (e) => { if (e.source === parent && e.data && e.data.gv3d === "probe") parent.postMessage({ gv3d: "probe", items: G.__scene3d.probe(), picked: touch ? touch.picked() : null }, "*"); });
  }
  G.Film = { plan, finish, placeText, shotText, parsePlace, parseShot };
})(typeof window !== "undefined" ? window : globalThis);

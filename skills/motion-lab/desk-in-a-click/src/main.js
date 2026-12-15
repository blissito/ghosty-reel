// «Un día de trabajo en un clic» · escritorio 3D. Cada cuadro promedia N pasadas que mueven tiempo (obturador), lente,
// subpíxel y luces: de ahí salen el desenfoque de movimiento y de lente, el suavizado y las sombras de área.
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeGhosty3D, setLensEnv } from "./ghosty3d.js";
import * as ui from "./ui.js";

const T = 13.1, W = 1080, H = 1920, FPS = 30, N = +(new URLSearchParams(location.search).get("n") || window.__samples || 36);
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
const io = (u) => (u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2), out = (u) => 1 - (1 - u) ** 4, sm = (u) => u * u * u * (u * (6 * u - 15) + 10), ring = (u, a, w, d) => (u > 0 ? a * Math.exp(-d * u) * Math.sin(w * u) : 0), spring = (u, w = 18, d = 6) => (u <= 0 ? 0 : 1 - Math.exp(-d * u) * Math.cos(w * u));
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const CLICK = [1.25, 3.75, 6.25], LAND = 7.5, WIDE = 8.75, SWAP = 9.5, SIGN = 9.7, URL_T = 10.625;
const BAR = { y: 4, w: 9.7, h: 1.2 }, ICONS = [["chat", -3.6], ["quote", -1.7], ["cal", .2]];

const canvas = document.getElementById("cv");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, .5, 120);

// ───────── estudio: cajas de luz que se ven reflejadas en barra, hojas y cursor ─────────
function studio() {
  const s = new THREE.Scene(); s.background = new THREE.Color("#0b0a22"); const add = (x, y, z, w, h, color, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add(-5, 7, 9, 9, 2.2, "#ffffff", 9); add(8, 3, 6, 2, 9, "#b9b8ff", 6); add(-9, -2, 5, 2, 8, "#6a5cff", 5); add(2, -9, 7, 10, 1.6, "#ffffff", 4); add(3, 4, 12, 1.2, 6, "#ffffff", 7); add(0, 12, 1, 14, 4, "#8f8dff", 3);
  const p = new THREE.PMREMGenerator(renderer), tex = p.fromScene(s, .015).texture; return tex;
}
const env = studio(); scene.environment = env; scene.environmentIntensity = .55; { // reflejo de la mica: el mismo aprobado en ghosty-ventas-anuncio-3d (una ventana suave sobre fondo oscuro)
  const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 8), new THREE.MeshBasicMaterial({ color: "#16151f", side: THREE.BackSide }))); const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshBasicMaterial({ color: "#ffffff" })); w.position.set(-2.2, 2.4, 3); w.lookAt(0, 0, 0); e.add(w); setLensEnv(new THREE.PMREMGenerator(renderer).fromScene(e, .02).texture);
}
const key = new THREE.DirectionalLight("#fff4e8", 2.3), sky = new THREE.DirectionalLight("#d5d8ff", 2.1);
for (const [l, size] of [[key, 2048], [sky, 1024]]) { l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { near: 1, far: 60 }); l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 2; scene.add(l, l.target); }

// ───────── materiales y piezas ─────────
const tex = (draw, w, h) => { const q = ui.canvas(w, h), g = q.getContext("2d"); const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.paint = (...a) => { draw(g, q.width, q.height, ...a); t.needsUpdate = true; }; return t; };
const weave = tex(ui.weave, .64, .64); const phys = (o) => new THREE.MeshPhysicalMaterial({ roughness: .4, metalness: 0, ...o });
const cloth = (color, rx, ry) => { const b = weave.clone(); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.repeat.set(rx, ry); b.colorSpace = THREE.NoColorSpace; return phys({ color, roughness: .78, bumpMap: b, bumpScale: 2.2, sheen: .35, sheenColor: new THREE.Color("#8f8dff"), sheenRoughness: .5 }); };
const mesh = (g, m, p, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; if (p) o.position.set(...p); scene.add(o); return o; };
const slab = (x0, x1, y0, y1, z, color, rough) => mesh(new RoundedBoxGeometry(x1 - x0, y1 - y0, .5, 4, .08), rough ? phys({ color, roughness: rough, clearcoat: .6, clearcoatRoughness: .25 }) : cloth(color, (x1 - x0) * 2.2, (y1 - y0) * 2.2), [(x0 + x1) / 2, (y0 + y1) / 2, z - .25]);
const glass = (color, opacity = .34) => phys({ color, transparent: true, opacity, roughness: .08, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });

slab(-16, 16, -18, 18, -.75, "#2b3566"); slab(-16, 16, 4.9, 18, -.45, "#5560a8"); slab(-16, -1.2, -18, -1.95, -.5, "#39427e"); slab(2.6, 16, -18, -6.7, -.42, "#5a4df2", .3); slab(5.15, 9, -3.5, 3.1, -.2, "#4a57a6"); slab(-9.5, -5.15, -.6, 3.1, -.3, "#7a78d8"); slab(-16, 16, 9.6, 11.2, -.1, "#9a99ea"); slab(-2.2, 2.3, -13, -8.6, -.3, "#7a78d8");
// placa acanalada
const ribs = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.07, 2.1, 6, 12), phys({ color: "#5650c8", roughness: .35, clearcoat: .5 }), 26); ribs.castShadow = ribs.receiveShadow = true; scene.add(ribs); for (let i = 0; i < 26; i++) ribs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-5.2 + i * .15, -8.3, -.28));
const pill = mesh(new THREE.CapsuleGeometry(.2, 1.15, 12, 24), phys({ color: "#cfe0ff", roughness: .05, clearcoat: 1, transparent: true, opacity: .5, envMapIntensity: 2.2 }));
const stick = mesh(new RoundedBoxGeometry(2.1, .2, .2, 4, .07), phys({ color: "#c9f56b", emissive: "#7fae1e", emissiveIntensity: .45, roughness: .25, clearcoat: 1 }));
const tileTex = ["chat", "check"].map((k) => { const t = tex((g, w, h) => { g.fillStyle = ui.C.lime; g.fillRect(0, 0, w, h); ui.icon(g, k, w / 2, h / 2, w * .55, ui.C.ink); }, .6, .6); t.paint(); return t; });
const tiles = tileTex.map((map) => { const m = phys({ color: "#c9f56b", roughness: .35, clearcoat: .6 }); const o = mesh(new RoundedBoxGeometry(.72, .72, .1, 4, .05), m); const f = new THREE.Mesh(new THREE.PlaneGeometry(.58, .58), phys({ map, roughness: .4 })); f.position.z = .052; f.receiveShadow = true; o.add(f); return o; });

// barra de tela: caja segmentada; todo lo que se mueve es z
const barGeo = new THREE.BoxGeometry(BAR.w, BAR.h, .34, 200, 14, 1), barBase = barGeo.attributes.position.clone();
const barTex = tex(ui.bar, BAR.w, BAR.h); barTex.paint(ICONS);
{ const p = barBase, r = .28; for (let i = 0; i < p.count; i++) { const x = p.getX(i), dx = Math.abs(x) - (BAR.w / 2 - r); if (dx > 0) p.setY(i, p.getY(i) * ((BAR.h / 2 - r + Math.sqrt(Math.max(0, r * r - dx * dx))) / (BAR.h / 2))); } }
const barSide = phys({ color: "#4b3ff5", roughness: .25, clearcoat: 1, emissive: "#2a1fd0", emissiveIntensity: .35 }), barMesh = mesh(barGeo, [barSide, barSide, barSide, barSide, phys({ map: barTex, roughness: .24, clearcoat: 1, clearcoatRoughness: .24, envMapIntensity: 1.1 }), barSide], [0, BAR.y, .25]);
const ripple = (x, t) => CLICK.reduce((m, k, i) => { const u = t - k; if (u <= 0) return m; const d = Math.abs(x - ICONS[i][1]); return m + .34 * Math.exp(-d * .75) * Math.exp(-3.4 * u) * Math.sin(4.2 * d - 15 * u) * Math.min(1, u * 14); }, 0);
function poseBar(t) { const p = barGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = barBase.getX(i); p.setXYZ(i, x, barBase.getY(i), barBase.getZ(i) + ripple(x, t)); } p.needsUpdate = true; barGeo.computeVertexNormals(); }

// teclas que saltan de la barra
const keys = ICONS.map(([k, x]) => { const g = new THREE.Group(); scene.add(g); const t = tex((c, w, h) => ui.key(c, w, h, k), 1, 1); t.paint(); const b = new THREE.Mesh(new RoundedBoxGeometry(1.12, 1.12, .24, 6, .1), phys({ color: "#6a5cff", roughness: .12, clearcoat: 1, emissive: "#3a2df0", emissiveIntensity: .5 })), f = new THREE.Mesh(new THREE.ShapeGeometry(round(.98, .98, .16), 8), phys({ map: t, roughness: .28, clearcoat: 1, clearcoatRoughness: .1 })); fixUV(f.geometry, .98, .98); f.position.z = .124; b.castShadow = true; b.receiveShadow = f.receiveShadow = true; g.add(b, f); g.position.set(x, BAR.y, 0); return g; });
function round(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function fixUV(g, w, h) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); }

// ───────── hoja que se desenrolla: lo que falta por abrir va enrollado en espiral hacia la cámara ─────────
class Sheet {
  constructor({ x, y, w, h, t0, d = .85, draw, dyn = 0, backColor, z = .12, r0 = .42, start = 0, paper = 0 }) {
    Object.assign(this, { x, y, w, h, t0, d, dyn, z, r0, start, nx: 26, ny: 110 }); this.map = tex(draw, w, h); this.state = -1; const mk = (ex) => { const g = new THREE.PlaneGeometry(w + ex, h + ex, this.nx, this.ny); g.attributes.position.setUsage(THREE.DynamicDrawUsage); return g; };
    this.geo = mk(0); this.geo2 = mk(.16); this.group = new THREE.Group(); this.group.position.set(x, y, z); scene.add(this.group);
    const front = phys({ map: this.map, roughness: paper ? .55 : .3, clearcoat: paper ? .3 : .8, clearcoatRoughness: .2, envMapIntensity: paper ? .5 : .7 }), back = phys({ color: backColor, side: THREE.BackSide, roughness: .22, clearcoat: 1, envMapIntensity: 1.2 }); front.shadowSide = back.shadowSide = THREE.DoubleSide;
    for (const [g, m, s] of [[this.geo2, glass(backColor, .38), 0], [this.geo, front, 1], [this.geo, back, 0]]) { const o = new THREE.Mesh(g, m); o.castShadow = !!s; o.receiveShadow = true; this.group.add(o); }
  }
  paint(t) { const s = this.dyn ? clamp(t - this.t0, 0, this.dyn) : 0; if (s !== this.state) { this.map.paint(s); this.state = s; } }
  pose(t) {
    const u = t - this.t0; this.group.visible = this.start > 0 || u > 0; if (!this.group.visible) return; const grow = this.start ? 1 : out(clamp(u / .16)); this.group.scale.set(lerp(.55, 1, grow), Math.max(.02, grow), Math.max(.02, grow)); const e = clamp(this.start + (1 - this.start) * (u <= 0 ? 0 : out(seg(u, 0, this.d)) * .55 + sm(seg(u, 0, this.d)) * .45)), tail = u - this.d * .82;
    for (const [g, ex, dz] of [[this.geo, 0, .02], [this.geo2, .16, -.05]]) {
      const p = g.attributes.position, uv = g.attributes.uv, h = this.h + ex, w = this.w + ex, L = h * e, r = lerp(this.r0, .13, e) + (ex ? .03 : 0), cr = .2; let k = 0;
      for (let j = 0; j <= this.ny; j++) { const s = h * j / this.ny, edge = Math.min(s, h - s), sw = edge < cr ? (w / 2 - cr + Math.sqrt(Math.max(0, cr * cr - (cr - edge) ** 2))) / (w / 2) : 1; let y, z, q = 0;
        if (s <= L) { y = -s; z = 0; } else { const th = (s - L) / r, rr = r * (1 - .018 * th); y = -(L + rr * Math.sin(th)); z = r - rr * Math.cos(th); }
        const bil = (tail > 0 ? .26 * Math.exp(-4.2 * tail) * Math.sin(12 * tail - s * 1.5) : 0) * (s / h) ** 1.3 + (u > 0 && e < 1 ? .12 * Math.sin(s * 2.2 - u * 14) * (s / h) * (1 - e) : 0);
        for (let i = 0; i <= this.nx; i++, k++) { const x = (-.5 + i / this.nx) * w * sw; q = e > .97 ? Math.max(0, (x / w + .5) + s / h - 1.7) * seg(u, this.d * .8, this.d * 1.5) : 0; p.setXYZ(k, x + ex * .28, y + ex * .35 + q * .3, z + dz + bil + q * q * 6); uv.setXY(k, x / w + .5, 1 - s / h); } }
      p.needsUpdate = uv.needsUpdate = true; g.computeVertexNormals();
    }
  }
}
const sheets = [
  new Sheet({ x: -2.45, y: 3.05, w: 4.5, h: 4.75, t0: CLICK[0] + .04, draw: ui.chat, dyn: 2.1, backColor: "#4b3ff5" }),
  new Sheet({ x: 2.45, y: 3.05, w: 4.5, h: 4.75, t0: CLICK[1] + .04, draw: ui.quote, dyn: 2.1, backColor: "#9a99ea" }),
  new Sheet({ x: 1.55, y: -2.15, w: 6.3, h: 4.2, t0: CLICK[2] + .04, d: .8, draw: ui.agenda, dyn: 1.2, backColor: "#b9e85a" }),
  new Sheet({ x: 0, y: 8.55, w: 9.4, h: 3.5, t0: SIGN, d: .75, draw: ui.sign, backColor: "#5a4df2", z: .95, r0: .5, start: .05, paper: 1 }),
];
// cinta cuadriculada que ondea
const ribGeo = new THREE.PlaneGeometry(4.4, 1, 80, 4), ribTex = tex(ui.grid, 4.4, 1); ribTex.paint(); const ribbon = mesh(ribGeo, phys({ map: ribTex, side: THREE.DoubleSide, roughness: .18, metalness: .25, clearcoat: 1 }), [3.1, 6.5, -.1]); ribbon.rotation.z = .12;
const tag = (w, h, draw, rr = .12) => { const g = new THREE.Group(), t = tex(draw, w, h); t.paint(); const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, .22, 6, .09), phys({ color: "#a9d84a", roughness: .25, clearcoat: 1 })), f = new THREE.Mesh(new THREE.ShapeGeometry(round(w - .08, h - .08, rr), 8), phys({ map: t, roughness: .4, clearcoat: .5 })); fixUV(f.geometry, w - .08, h - .08); f.position.z = .113; b.castShadow = true; b.receiveShadow = f.receiveShadow = true; g.add(b, f); scene.add(g); return g; };
const appt = tag(1.04, .86, ui.appointment), urlTag = tag(5.3, .95, ui.url, .3), APPT = V(1.55 - 3.15 + (70 / 300) + (6.3 - 140 / 300) / 5 * 4.5, -2.15 - 2.9, .38);

// cursor: flecha con bisel; la punta es el origen
const arrow = new THREE.Shape(); [[0, 0], [.2, -1.18], [.5, -.78], [1.0, -.74]].forEach(([x, y], i) => (i ? arrow.lineTo(x, y) : arrow.moveTo(x, y))); arrow.closePath();
const curGeo = new THREE.ExtrudeGeometry(arrow, { depth: .16, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 5 }); curGeo.translate(0, 0, -.08);
const cursor = new THREE.Group(), curMesh = new THREE.Mesh(curGeo, phys({ color: "#cbc6ff", roughness: .12, clearcoat: 1, iridescence: .8, iridescenceIOR: 1.6, emissive: "#4a3bff", emissiveIntensity: .3, envMapIntensity: 1.7 })); curMesh.castShadow = true; cursor.add(curMesh); cursor.scale.setScalar(.95); scene.add(cursor);
const HOVER = .75, at = (i, dx = .18, dy = -.14) => V(ICONS[i][1] + dx, BAR.y + dy, HOVER), SPOT = V(-3.45, -4.1, 1.1);
const FLY = [[.1, 1.0, V(-2.75, 2.05, .6), at(0), 1.5, 1], [1.75, 2.35, at(0), V(-.55, 1.0, .7), .7, 0], [3.0, 3.55, V(-.55, 1.0, .7), at(1), 1.4, 1], [4.25, 4.85, at(1), V(4.2, 2.3, .8), .7, 0], [5.45, 6.05, V(4.2, 2.3, .8), at(2), 1.5, -1], [6.75, 7.35, at(2), V(4.1, -1.5, .9), .6, 0], [8.5, SWAP, V(4.1, -1.5, .9), SPOT, 2.4, 1.75]];
function poseCursor(t) {
  let p = FLY[0][2].clone(), spin = 0, tilt = 0; for (const [a, b, f, g, lift, turns] of FLY) { if (t < a) break; const u = sm(seg(t, a, b)), q = f.clone().lerp(g, u), n = V(-(g.y - f.y), g.x - f.x, 0).normalize(); q.addScaledVector(n, Math.sin(Math.PI * u) * (a < .2 ? -.7 : .5)); q.z += Math.sin(Math.PI * u) * lift; p = q; spin = turns * TAU * u; tilt = Math.sin(Math.PI * u) * .5; }
  for (const k of CLICK) { const d = t - k; p.z -= .26 * Math.exp(-(((d + .02) / .07) ** 2)); if (d > 0 && d < 1.1) p.z += .72 * Math.min(1, spring(d, 17, 5.5)) * (1 - sm(seg(d, .5, 1.05))) + ring(d - .06, .1, 16, 6); } p.z += Math.sin(t * 2.4) * .05;
  cursor.position.copy(p); cursor.rotation.set(tilt * .7 + .18, spin + tilt * .5, .34 + Math.sin(t * 1.7) * .04 - tilt * .4); cursor.visible = t < SWAP; cursor.scale.setScalar(.95 * (1 + 1.3 * sm(seg(t, 8.5, 9.35))));
}
const TAU = Math.PI * 2;

// Ghosty y su confeti
const ghosty = makeGhosty3D({ THREE, SVGLoader, url: "assets/ghosty-oficial.svg" }); ghosty.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(ghosty);
const bits = Array.from({ length: 22 }, (_, i) => mesh(new RoundedBoxGeometry(.2, .2, .07, 2, .03), phys({ color: ["#c9f56b", "#9a99ea", "#ffffff", "#5a4df2"][i % 4], roughness: .3, clearcoat: 1 })));

// ───────── cámara: [t, objetivo, distancia, ladeo x, ladeo y, giro, apertura] ─────────
const CAM = [[0, [-2.7, 3.2], 13, .2, .62, .3, .17], [1.3, [-3.0, 3.5], 12, .16, .56, .25, .17], [2.15, [-2.35, 1.35], 17.4, .05, .24, .07, .1], [3.05, [-2.3, 1.15], 17, .03, .2, .05, .1], [3.8, [-1.3, 3.3], 12.4, -.2, .56, -.26, .17], [4.65, [2.35, 1.35], 17.4, -.06, .24, -.07, .1], [5.5, [2.35, 1.15], 17, -.03, .2, -.05, .1], [6.3, [.4, 3.2], 12.8, .18, .56, .24, .17], [7.15, [1.55, -3.6], 22.5, .05, .26, .07, .12], [7.95, [1.55, -3.8], 21.8, .02, .22, .04, .12], [9.15, [0, .95], 36.4, 0, .03, 0, .05], [13.1, [0, .95], 35.6, 0, 0, 0, .05]];
function poseCamera(t, lx, ly) {
  let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++; const a = CAM[i], b = CAM[i + 1], hold = b[0] - a[0] < 1.31 && b[0] - a[0] > .8 && b[0] !== 9.15 && i !== 0, u = seg(t, a[0], b[0]), k = b[0] === 13.1 || hold ? u : io(u), m = (n) => lerp(a[n], b[n], k), tx = lerp(a[1][0], b[1][0], k), ty = lerp(a[1][1], b[1][1], k), d = m(2), ax = m(3), ay = m(4), roll = m(5), ap = m(6);
  const hit = [...CLICK, LAND].reduce((s, c) => s + ring(t - c, .05, 42, 9), 0), dir = V(Math.sin(ax), -Math.sin(ay), Math.cos(ax) * Math.cos(ay)).normalize(), up = V(Math.sin(roll), Math.cos(roll), 0), R = new THREE.Vector3().crossVectors(up, dir).normalize(), U = new THREE.Vector3().crossVectors(dir, R), tgt = V(tx, ty + hit, .2);
  camera.position.copy(tgt).addScaledVector(dir, d).addScaledVector(R, lx * ap * 1.6).addScaledVector(U, ly * ap * 1.6); camera.up.copy(up); camera.lookAt(tgt); return [tx, ty, d];
}

function pose(t) {
  poseBar(t); sheets.forEach((s) => s.pose(t)); poseCursor(t);
  keys.forEach((g, i) => { const u = t - CLICK[i]; g.visible = u > 0; g.position.z = .3 + .36 * spring(u, 17, 5.5) - (u > 0 ? .16 * Math.exp(-u * 30) : 0); g.rotation.set(ring(u, .22, 14, 5), ring(u, -.18, 11, 4.5), 0); });
  tiles.forEach((o, i) => { const u = t - .15 - i * .45, f = sm(clamp(u / .95)); o.position.set(-3.9 + i * 1.05, 5.65 + i * .32, .02 + Math.sin(Math.PI * f) * .9); o.rotation.set(0, Math.PI * 2 * f * (i ? -1 : 1), .55 - i * .85 + Math.sin(t * .8 + i) * .05); });
  pill.position.set(4.75, -8.05, .05); pill.rotation.z = 1.15 + Math.sin(t * .9) * .12; stick.position.set(.9, -7.6, -.1); stick.rotation.set(t * .7, 0, .05 + Math.sin(t * .7) * .06);
  { const p = ribGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, .3 + .24 * Math.sin(x * 2.1 - t * 2.6) * (.5 + x / 5)); } p.needsUpdate = true; ribGeo.computeVertexNormals(); }
  { const u = t - (LAND - .34), f = clamp(u / .34); appt.visible = u > 0; const q = f < 1 ? 1 - f * f : 0; appt.position.copy(APPT).add(V(q * 1.5, q * 1.4, q * 4.2 + Math.max(0, ring(t - LAND, .3, 13, 6)))); appt.rotation.set(q * 1.3, q * -1.6, ring(t - LAND, .12, 18, 6) - q * .6); }
  { const u = t - URL_T, s = spring(u, 16, 6); urlTag.visible = u > 0; urlTag.scale.setScalar(Math.max(.001, s)); urlTag.position.set(0, 5.72, 1.2 + .12 * s + .5 * Math.max(0, 1 - s)); urlTag.rotation.set(ring(u, .3, 13, 5), 0, 0); }
  { const u = t - SWAP, s = spring(u + .02, 13, 5.5), hop = [11.25, 12.5].reduce((m, k) => { const v = (t - k) / .42; return v > 0 && v < 1 ? 4 * .55 * v * (1 - v) : m; }, 0), K = 2.85; ghosty.visible = u > 0; ghosty.scale.setScalar(Math.max(.001, K * lerp(.35, 1, s))); ghosty.position.set(SPOT.x - .0, -5.95 + hop + Math.sin(t * 2.2) * .05, 1.15); ghosty.rotation.set(-.06, -1.35 * (1 - out(clamp(u / .4))) + .05 + Math.sin(t * 1.3) * .035, ring(u, .16, 12, 4)); ghosty.userData.look(t < 10.5 ? .2 : t < 11.9 ? .55 : 0, t < 10.5 ? 0 : t < 11.9 ? .6 : 0); if (u > 0) ghosty.userData.update(t, 1 / 2); }
  bits.forEach((o, i) => { const u = t - SWAP; o.visible = u > 0 && u < 1.5; if (!o.visible) return; const a = hash(i) * TAU, v = 3 + hash(i + 9) * 4.5, f = 1 - Math.exp(-2.2 * u); o.position.set(SPOT.x + Math.cos(a) * v * f * .8, -4.5 + Math.sin(a) * v * f * .8 - u * u * 1.2, 2 + hash(i + 4) * 1.5 * f); o.rotation.set(u * 9 * hash(i + 2), u * 7, a); o.scale.setScalar(1 - seg(u, .9, 1.5)); });
}

// ───────── acumulación y revelado ─────────
const fl = { type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, shot = new THREE.WebGLRenderTarget(W, H, fl), sum = new THREE.WebGLRenderTarget(W, H, { ...fl, type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
renderer.getContext().getExtension("EXT_float_blend"); renderer.getContext().getExtension("EXT_color_buffer_float");
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(); quad.frustumCulled = false; qs.add(quad); const vs = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
const addMat = new THREE.ShaderMaterial({ uniforms: { a: { value: shot.texture }, k: { value: 1 / N } }, vertexShader: vs, fragmentShader: "uniform sampler2D a;uniform float k;varying vec2 v;void main(){gl_FragColor=vec4(min(texture2D(a,v).rgb,vec3(12.))*k,1.);}", blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true });
const outMat = new THREE.ShaderMaterial({ uniforms: { a: { value: sum.texture }, f: { value: 0 } }, depthTest: false, vertexShader: vs, fragmentShader: `uniform sampler2D a;uniform float f;varying vec2 v;
  vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));const float s=.76;if(p<s)return c;float d=1.-s;float n=1.-d*d/(p+d-s);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+f)*43758.5453);}
  void main(){vec3 c=texture2D(a,v).rgb;vec3 g=vec3(0.);float j=h(gl_FragCoord.xy)*6.283;for(int i=0;i<64;i++){float q=float(i)*2.39996+j,r=sqrt(float(i)+.5)*.0038;vec2 o=vec2(cos(q),sin(q)*.5625)*r;g+=clamp(texture2D(a,v+o).rgb-1.,0.,2.);}c+=g/64.*.4;
  vec2 u=v-.5;c*=1.-dot(u,u)*.55;c=neutral(c*1.08);c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy)-.5)*.022;gl_FragColor=vec4(c,1.);}` });
function renderAt(t) {
  t = clamp(t, 0, T - .001); sheets.forEach((s) => s.paint(t)); const frame = Math.round(t * FPS); renderer.autoClear = false; renderer.setRenderTarget(sum); renderer.setClearColor(0, 1); renderer.clear();
  for (let i = 0; i < N; i++) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3), r = Math.sqrt(a), th = b * TAU, tt = clamp(t + ((i + .5) / N - .5) * .5 / FPS, 0, T); pose(tt); const [tx, ty, d] = poseCamera(tt, r * Math.cos(th), r * Math.sin(th)); camera.setViewOffset(W, H, halton(i + 1, 5) - .5, halton(i + 1, 7) - .5, W, H);
    const half = d * .36 + 2; const c = halton(i + 1, 7) * TAU, e = Math.sqrt(halton(i + 1, 5)) * .95; key.target.position.set(tx, ty, 0); key.position.set(tx - 9 + (a - .5) * 4.5, ty + 10 + (b - .5) * 4.5, 15); sky.target.position.set(tx, ty, 0); sky.position.set(tx + Math.cos(c) * 18 * e, ty + Math.sin(c) * 18 * e, 18 * Math.sqrt(1 - e * e) + 2);
    for (const l of [key, sky]) { const q = l.shadow.camera; q.left = q.bottom = -half * 1.25; q.right = q.top = half * 1.25; q.updateProjectionMatrix(); l.target.updateMatrixWorld(); }
    renderer.setRenderTarget(shot); renderer.setClearColor("#14123a", 1); renderer.clear(); renderer.render(scene, camera); quad.material = addMat; renderer.setRenderTarget(sum); renderer.render(qs, quadCam);
  }
  outMat.uniforms.f.value = (frame % 97) * .37; quad.material = outMat; renderer.setRenderTarget(null); renderer.render(qs, quadCam); renderer.getContext().finish();
}
(async () => {
  await Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 60px Outfit`, "áG$"))); weave.paint(); barTex.paint(ICONS); sheets.forEach((s) => (s.state = -1)); await ghosty.userData.ready;
  // la mica sólo refleja su ventana: sin destellos de las luces móviles (salían como chispas) y sin sombra sobre la cara
  ghosty.traverse((o) => { if (!o.isMesh) return; const mica = o.material.blending === THREE.AdditiveBlending; o.castShadow = !mica && !!o.material.isMeshStandardMaterial; if (mica) { o.receiveShadow = false; o.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.); reflectedLight.directDiffuse = vec3(0.); clearcoatSpecularDirect = vec3(0.);"); }; o.material.needsUpdate = true; } });
  scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.bumpMap) m.bumpMap.needsUpdate = true; });
  [appt, urlTag, ...keys].forEach((g) => g.traverse((o) => o.material?.map?.paint?.())); let last = -1; window.__draw = (t) => { if (Math.abs(t - last) < 1e-5) return; last = t; renderAt(t); }; window.addEventListener("hf-seek", (e) => window.__draw(e.detail.time)); renderAt(window.__timelines?.main?.time?.() || 0); window.__sceneReady?.();
})();

// «Mil años» · vertical 1080×1920 · seis planos. Todo sale de window.__at(t); los tiempos viven en cues.json (los comparte el audio)
import * as THREE from "three";
import Q from "./story.json";
import GHOSTY from "./ghosty.svg";
const W = 1080, H = 1920;
let rs = 20261215; const rng = () => { rs |= 0; rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a, b) => a + (b - a) * rng(), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const spring = (u) => u <= 0 ? 0 : 1 - Math.exp(-7 * u) * Math.cos(13 * u);
const rgb = (h) => new THREE.Vector3((h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
const C = { sky: 0x4ca1fe, water: 0x4a8fe8, grass: 0x5db55f, moss: 0x55a458, moss2: 0x3f9047, st0: 0xb4dbe3, st1: 0xd6fcfc, st2: 0xeafffe, old0: 0x86a9b4, old1: 0xa9ccd4, old2: 0xc2e0e4, ink: 0x3d3f40, shadow: 0x474747, lila: 0x9a99ea, glass: 0x56616b };

const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const ext = renderer.getContext().getExtension("WEBGL_debug_renderer_info"); window.__gpu = renderer.getContext().getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : 7937);

const NOISE = `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*vn(p)+.27*vn(p*2.03+7.1)+.15*vn(p*4.1+3.3)+.08*vn(p*8.3+1.7);}
float lin(float x){float i=floor(x),f=x-i;return mix(h1(i),h1(i+1.),f)-.5;}
float jag(float x){return lin(x)+.5*lin(x*2.7+9.)+.3*lin(x*7.1+4.);}
`;
const uPass = { value: 0 }, GHOST = 9000;
const V = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
const decl = (u) => Object.entries(u).map(([k, v]) => `uniform ${v && v.isVector4 ? "vec4" : v && v.isVector3 ? "vec3" : v && v.isVector2 ? "vec2" : v && v.isTexture ? "sampler2D" : "float"} ${k};`).join("");
let clip = 0; // 1 = corta lo que queda bajo el agua (plano 2)
const mat = (obj, sub, uniforms, frag) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uPass, uMir: { value: clip }, uObj: { value: obj }, uSub: { value: sub }, waterC: { value: rgb(C.water) }, ...V(uniforms) },
  vertexShader: `varying vec3 vL,vW,vN,vM;varying vec2 vUv;varying float vz;void main(){vL=position;vUv=uv;vM=normal;vN=normalize(normalMatrix*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 m=viewMatrix*w;vz=-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `${NOISE} uniform int uPass;uniform float uObj,uSub,uMir;uniform vec3 waterC;varying vec3 vL,vW,vN,vM;varying vec2 vUv;varying float vz;${decl(uniforms)}
  vec3 shade(){${frag}
  }
  void main(){ if(uMir>.5&&uMir<1.5&&vW.y<0.) discard; if(uMir>1.5&&vW.y>0.) discard; vec3 c=shade();
    if(uMir>1.5) gl_FragColor=uPass==1?vec4(.3,0.,5998.,1.):vec4(mix(c,waterC,.62),1.); else gl_FragColor=uPass==1?vec4(uObj,uSub,vz,1.):vec4(c,1.);}`,
});
let nextObj = 10;
const STONE = { st0: rgb(C.st0), st1: rgb(C.st1), st2: rgb(C.st2), moss: rgb(C.moss), moss2: rgb(C.moss2), ink: rgb(C.ink) };
const OLD = { ...STONE, st0: rgb(C.old0), st1: rgb(C.old1), st2: rgb(C.old2) };
const loop = (n) => { const a = Array.from({ length: n }, () => rng()); return (u) => { const x = ((u % 1) + 1) % 1 * n, i = Math.floor(x), f = x - i; return a[i % n] + (a[(i + 1) % n] - a[i % n]) * f; }; };

// ---------- cielo (con ondas que salen de donde suena el mensaje) ----------
function makeSky(scene, { hz, clouds = 1 }) {
  const u = { uPass, ...V({ sky: rgb(C.sky), water: rgb(C.water), hz, clouds, uX: 0, ping: new THREE.Vector4(-1, 0, 0, 0) }) };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `${NOISE} uniform int uPass;uniform vec3 sky,water;uniform float hz,clouds,uX;uniform vec4 ping;varying vec2 vUv;
    void main(){ if(uPass==1){gl_FragColor=vec4(0.,0.,5999.,1.);return;}
      float up=(vUv.y-(1.-hz))*1920.; vec3 c=up<0.?water:sky; float x=vUv.x*1080.+uX;
      if(clouds>.5&&up>0.){ float gap=.35+.65*smoothstep(.0,.40,abs(vUv.x-.55));
        float top=30.+120.*gap*pow(vn(vec2(x*.0042+2.6,3.)),.8)+12.*vn(vec2(x*.012,1.))+5.*lin(x*.021), bot=26.+28.*gap*vn(vec2(x*.005,9.))+3.*lin(x*.03+4.);
        if(up<top&&up>bot&&top-bot>4.) c=mix(vec3(.85,.94,.97),vec3(1.),smoothstep(0.,.55,(up-bot)/(top-bot))); }
      if(ping.x>=0.&&up>0.){ vec2 d=vec2(vUv.x*1080.-ping.y,up-ping.z); float a=atan(d.y,d.x), r=length(d)+5.*jag(a*6.);
        for(int i=0;i<3;i++){ float u=ping.x-float(i)*.16; if(u<=0.||u>1.) continue; float rr=40.+ping.w*(1.-pow(1.-u,2.2)); float th=7.*(1.-u)+.6; if(abs(r-rr)<th) c=vec3(1.); } }
      gl_FragColor=vec4(c,1.);}` }));
  m.frustumCulled = false; m.renderOrder = -10; scene.add(m); return u;
}
// ---------- suelo: grietas {z, ancho, medio largo, centro} ----------
function makeGround(scene, { cracks = [], water = 0 } = {}) {
  const n = 6, list = Array.from({ length: n }, (_, i) => cracks[i] || [1, 0, 0.001, 9e5]), ring = { value: new THREE.Vector4(0, 0, -1, 0) };
  const m = mat(1, 0, { grass: rgb(C.grass), ink: rgb(C.ink), wet: water }, `
    vec3 c=grass; float x=vW.x,z=-vW.z;
    if(wet>.5){ float s=.62*vn(vec2(x*.035+4.,z*.022+2.))+.38*vn(vec2(x*.11,z*.06)); float th=.60-.10*smoothstep(60.,500.,vz)+.5*(1.-smoothstep(10.,34.,vz)); float fw=fwidth(s);
      if(s<th){ vec2 g=vec2(x*.10,z*.35),ci=floor(g),f=fract(g)-.5; if(vz>30.&&h2(ci)>.80&&abs(f.y)<.5*fwidth(g.y)+.02&&abs(f.x)<.36*h2(ci+3.)) return vec3(1.); if(vz<150.&&s>th-fw*2.2) return ink; discard; } }
    vec4 G[6];${list.map((g, i) => `G[${i}]=vec4(${g.map((v) => Number(v).toFixed(4)).join(",")});`).join("")}
    for(int i=0;i<6;i++){ vec4 g=G[i]; float s=float(i)*31.7,u=(x-g.w)/g.z; if(abs(u)>1.) continue; float k=23./g.z;
      float zc=g.x+jag(x*.42*k+s)*min(g.x*.05,4.)+u*g.x*.03, w=g.y*(1.-pow(abs(u),2.2))*(.6+1.1*vn(vec2(x*.9*k+s,1.)));
      if(abs(u)<.93) w=max(w,vz*vz/4200.*(.5+.8*vn(vec2(x*.5+s,4.)))); if(abs(z-zc)<w) c=ink; }
    if(ring.z>=0.){ vec2 d=vec2(x,z)-ring.xy; float a=atan(d.y,d.x), r=length(d)+.25*jag(a*5.); for(int i=0;i<3;i++){ float u=ring.z-float(i)*.17; if(u<=0.||u>1.) continue; if(abs(r-(6.+ring.w*(1.-pow(1.-u,2.2))))<.62*(1.-u)+.08) c=vec3(1.);} }
    return c;`);
  m.uniforms.ring = ring; m.fragmentShader = m.fragmentShader.replace("uniform int uPass;", "uniform int uPass;uniform vec4 ring;");
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(9000, 6000).rotateX(-Math.PI / 2).translate(0, 0, -2000), m)); return ring;
}
// mancha de sombra en el piso, orilla rota
function makeShadow(parent, color = C.shadow) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), mat(1, 0, { col: rgb(color), sd: 0 }, `
    vec2 d=vL.xz; float a=atan(d.y,d.x); vec2 cs=vec2(cos(a),sin(a)); float e=.92+.26*(vn(cs*1.6+sd)-.5)+.16*(vn(cs*5.+sd)-.5)+.10*(vn(cs*13.+3.)-.5);
    if(pow(pow(abs(d.x),2.5)+pow(abs(d.y),2.5),.4)>e) discard; return col;`));
  m.position.y = 0.03; parent.add(m); return m;
}

// ---------- columnas (las mismas del plano aprobado) ----------
const mossFn = `
    #define MOSSC(q) mix(moss2,moss,smoothstep(.05,.75,q))
`;
function column(scene, { x, z, r, h, lean = 0, moss = 0.36, sink = 0 }) {
  const obj = nextObj++, seed = R(0, 100), g = new THREE.Group(); g.position.set(x, -sink, -z); g.rotation.z = lean; scene.add(g);
  const N = 72, rimA = loop(9), rimB = loop(23), rim = (u) => (rimA(u) - 0.5) * r * 0.42 + (rimB(u) - 0.5) * r * 0.2;
  const geo = new THREE.CylinderGeometry(r, r * 1.02, h, N, 6, true).translate(0, h / 2, 0), p = geo.attributes.position; for (let i = 0; i <= N; i++) p.setY(i, h + rim(i / N)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, mat(obj, 1, { ...STONE, r, h, seed, mossK: moss * h }, `${mossFn}
    float a=atan(vL.x,vL.z),dn=(h-vL.y)/mossK,yy=vL.y/r; float tongue=vn(vec2(a*1.7+seed,seed))*.95+vn(vec2(a*4.3+seed,3.))*.35;
    vec2 bq=vec2(a*1.6+seed,yy*1.9+seed); float blot=.66*vn(bq)+.34*vn(bq*2.3+5.)-.5, m=tongue+blot*1.5-dn*1.05+.12;
    vec2 pq=vec2(a*2.3+seed*2.,yy*1.9+seed); bool pt=.75*vn(pq)+.25*vn(pq*2.7)>.80+.07*smoothstep(0.,1.5,dn-1.); float base=yy-.10-.22*vn(vec2(a*5.+seed,8.)), lx=vN.x*.5+.5;
    if(m>0.||pt||base<0.) return MOSSC(lx+.30*blot);
    vec2 cp=vec2(a*2.4+seed,yy*1.5),ci=floor(cp),cf=fract(cp)-.5-.4*(vec2(h2(ci+seed),h2(ci+seed+4.))-.5); float ro=h2(ci+9.)*3.1; cf=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*cf;
    if(h2(ci+seed*3.)>.90&&abs(cf.x+.35*abs(cf.y))<.035&&abs(cf.y)<.17) return ink;
    return lx<.5?mix(st0,st1,smoothstep(.02,.5,lx)):mix(st1,st2,smoothstep(.5,.95,lx));`)));
  const mm = (sub) => mat(obj, sub, { ...STONE, seed, r }, `float q=vN.y*.55+vN.x*.35+.5+.35*(fbm(vL.xy/r*3.+seed+vL.z/r)-.5); return mix(moss2,moss,smoothstep(.35,.95,q));`);
  const full = R(0.55, 1.5), drip = R(0.5, 1.5), lowA = loop(11), lowB = loop(29), topA = loop(13), out = loop(17), ring = new THREE.CylinderGeometry(1, 1, 1, 96, 3, true), q = ring.attributes.position;
  for (let i = 0; i < q.count; i++) { const u = (i % 97) / 96, row = Math.floor(i / 97), a = u * Math.PI * 2, rr = r * (1.05 + 0.09 * out(u) + (row === 1 || row === 2 ? 0.05 : 0)), top = h + rim(u) + r * (0.08 + 0.26 * topA(u)) * full, low = h - r * (0.10 + 0.26 * lowA(u) + 0.10 * lowB(u)) * drip; q.setXYZ(i, Math.sin(a) * rr, top + (low - top) * row / 3, Math.cos(a) * rr); }
  ring.computeVertexNormals(); g.add(new THREE.Mesh(ring, mm(2))); clumps(g, mm, R(5, 12) | 0, (k, K) => { const u = (k + R(-0.3, 0.3)) / K, a = u * Math.PI * 2; return [Math.sin(a) * r * 0.88, h + rim(u) + r * R(0.06, 0.22), Math.cos(a) * r * 0.88, r * R(0.20, 0.36) * (0.7 + 0.35 * full)]; });
  return g;
}
function clump(s) { const b = new THREE.IcosahedronGeometry(s, 3), bp = b.attributes.position, o = R(0, 50), v = new THREE.Vector3(); for (let i = 0; i < bp.count; i++) { v.fromBufferAttribute(bp, i); const d = v.clone().multiplyScalar(1 / s), k = 1 + 0.17 * Math.sin(d.x * 5 + o) * Math.cos(d.y * 4 + o * 2) + 0.10 * Math.sin(d.z * 9 + d.y * 8 + o); bp.setXYZ(i, v.x * k * 1.3, v.y * k * 0.82, v.z * k); } b.computeVertexNormals(); return b; }
function clumps(g, mm, K, place) { const list = []; for (let k = 0; k < K; k++) { const [x, y, z, s] = place(k, K), me = new THREE.Mesh(clump(s), mm(3 + k)); me.position.set(x, y, z); me.rotation.set(R(-.3, .3), R(0, 6), R(-.4, .4)); g.add(me); list.push(me); } return list; }
function rock(scene, { x, z, w, h, moss = 0 }) {
  const obj = nextObj++, seed = R(0, 100), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, o = R(0, 20), pk = R(-0.35, 0.35), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), k = 1 + 0.16 * Math.sin(a * 2 + o) + 0.09 * Math.sin(a * 5 + o * 3), y = Math.max(0, v.y), tip = Math.pow(y, 1.5) * (1 + 0.22 * Math.sin(v.x * 6 + o)); p.setXYZ(i, (v.x * k + y * pk) * w, tip * h - 0.02 * h, v.z * k * w * 0.5); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(obj, 1, { ...STONE, seed, w, h, mossK: moss }, `float n=fbm(vec2(vL.x/w*2.6+seed,vL.y/h*1.3+seed)); if(mossK>.01&&vL.y/h>1.05-mossK*1.1+(n-.5)*1.5) return moss; float l=clamp(vL.x/w*.5+.5+(n-.5)*.3,0.,1.); return mix(st0,st2,smoothstep(.05,.7,l));`)); m.position.set(x, 0, -z); scene.add(m);
}

// ---------- celulares gigantes: losa, marco, pantalla, isla; `lit` los prende ----------
function roundRect(w, h, r) { const s = new THREE.Shape(), x = -w / 2; s.moveTo(x + r, 0); s.lineTo(-x - r, 0); s.quadraticCurveTo(-x, 0, -x, r); s.lineTo(-x, h - r); s.quadraticCurveTo(-x, h, -x - r, h); s.lineTo(x + r, h); s.quadraticCurveTo(x, h, x, h - r); s.lineTo(x, r); s.quadraticCurveTo(x, 0, x + r, 0); return s; }
function phone(scene, { x, z, w, lean = 0, ry = 0, tilt = -0.06, sink = 0.2, moss = 0.2 }) {
  const obj = nextObj++, seed = R(0, 100), h = w * 2.06, g = new THREE.Group(); g.position.set(x, -h * sink, -z); g.rotation.set(tilt, ry, lean); scene.add(g);
  const geo = new THREE.ExtrudeGeometry(roundRect(w, h, w * 0.15), { depth: w * 0.11, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -w * 0.11), m = mat(obj, 1, { ...STONE, w, h, seed, mossK: moss, glass: rgb(C.glass), lila: rgb(C.lila), lit: 0 }, `${mossFn}
    vec2 p=vec2(vL.x/w,vL.y/w); float H=h/w, n=.66*vn(p*3.2+seed)+.34*vn(p*7.5+seed+5.)-.5;
    if((H-p.y)/H-mossK+n*.42-.16*vn(vec2(p.x*5.+seed,1.))*1.2+.04<0.) return MOSSC(.5+n+p.x*.4);
    if(vM.z<.5) return vM.x>.5?st1:st0;
    vec2 q=abs(p-vec2(0.,H*.5))-vec2(.5,H*.5)+.075+.085; float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-.085;
    if(sd>0.) return sd<.022?ink:mix(st1,st2,p.x+.5);
    vec2 is=abs(p-vec2(0.,H-.155))-vec2(.095,0.); if(length(max(is,0.))<.03) return ink;
    if(lit>.5){ // chat encendido: el cliente a la izquierda, la respuesta a la derecha
      vec3 c=vec3(1.); for(int i=0;i<5;i++){ float y=H-.40-float(i)*.27; bool me=mod(float(i),2.)>.5; float bw=.17+.07*h1(float(i)+floor(seed)); vec2 b=abs(p-vec2(me?.36-bw:-.36+bw,y))-vec2(bw-.06,.03); float d=length(max(b,0.)); if(d<.06) c=me?lila:vec3(.80,.89,.93); } return c; }
    float ck=abs(p.x-.12-.30*(p.y-1.1)-.10*jag(p.y*7.+seed)); if(ck<.007&&p.y>.75) return st1; ck=abs(p.y-1.25+.5*p.x-.08*jag(p.x*9.+seed)); if(ck<.006&&p.x>.02) return st1;
    float gl=p.x+p.y*.55; return gl>1.02+n*.03&&gl<1.16+n*.03||gl>1.21&&gl<1.25?mix(glass,st1,.45):glass;`);
  const me = new THREE.Mesh(geo, m); g.add(me);
  clumps(g, (s) => mat(obj, s, { ...STONE, seed, r: w * 0.5 }, `float q=vN.y*.55+vN.x*.35+.5+.35*(fbm(vL.xy/r*3.+seed)-.5); return mix(moss2,moss,smoothstep(.35,.95,q));`), 6, (k, K) => [w * (-0.42 + 0.84 * k / (K - 1)), h + w * R(-0.02, 0.03) - (k === 0 || k === K - 1 ? w * 0.05 : 0), -w * 0.055, w * R(0.07, 0.12)]);
  g.userData.lit = m.uniforms.lit; return g;
}

// ---------- globos de chat ----------
await document.fonts.load("800 100px N"); await document.fonts.ready;
const BLANK = (() => { const c = document.createElement("canvas"); c.width = c.height = 4; return new THREE.CanvasTexture(c); })();
function textTex(lines, asp, size) { const c = document.createElement("canvas"); c.width = 1400; c.height = Math.round(1400 / asp); const k = c.getContext("2d"); k.fillStyle = "#fff"; k.font = `800 ${size * 1400}px N`; k.textAlign = "center"; k.textBaseline = "middle"; lines.forEach((l, i) => k.fillText(l, 700, c.height * 0.5 + (i - (lines.length - 1) / 2) * size * 1400 * 1.08)); const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; return t; }
function bubbleGeo(w, h, tail) { // rectángulo muy redondo con su colita; centro en el origen
  const r = h * 0.40, X = w / 2, Y = h / 2, s = new THREE.Shape(), f = tail === "r" ? -1 : 1, P = (x, y) => [x * f, y];
  s.moveTo(...P(-X + r, Y)); s.lineTo(...P(X - r, Y)); s.quadraticCurveTo(...P(X, Y), ...P(X, Y - r)); s.lineTo(...P(X, -Y + r)); s.quadraticCurveTo(...P(X, -Y), ...P(X - r, -Y));
  s.lineTo(...P(-X + r * 1.5, -Y)); s.quadraticCurveTo(...P(-X + r * 0.7, -Y - h * 0.05), ...P(-X - h * 0.04, -Y - h * 0.22)); s.quadraticCurveTo(...P(-X + r * 0.22, -Y + h * 0.02), ...P(-X, -Y + r)); s.lineTo(...P(-X, Y - r)); s.quadraticCurveTo(...P(-X, Y), ...P(-X + r, Y));
  return new THREE.ExtrudeGeometry(s, { depth: h * 0.15, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -h * 0.15);
}
const geoCache = {};
function bubble(scene, { x, y, z, w, h, rx = 0, ry = 0, rz = 0, tail = "l", lines = null, size = 0.13, moss = 0.5, live = 0xffffff, alive = 0, worn = 0, dots = 0 }) {
  const key = [w.toFixed(2), h.toFixed(2), tail].join(), geo = geoCache[key] ||= bubbleGeo(w, h, tail), obj = nextObj++;
  const m = mat(obj, 1, { ...OLD, w, h, seed: R(0, 100), mossK: moss, uA: alive, worn, dots, live: rgb(live), hasT: lines ? 1 : 0, map: lines ? textTex(lines, w / h, size) : BLANK, uT: 0 }, `${mossFn}
    vec2 q=vL.xy/vec2(w,h), p=vL.xy/h; float n=.66*vn(p*2.6+seed)+.34*vn(p*6.3+seed+5.)-.5; bool front=vM.z>.5;
    float m=mossK-(.5-q.y)*1.35+n*1.15-uA*2.4; if(m>0.) return MOSSC(.45+n*1.2+q.x*.5);
    vec3 st=front?(q.x+n*.5<-.05?mix(st0,st1,smoothstep(-.6,-.05,q.x+n*.5)):mix(st1,st2,smoothstep(-.05,.5,q.x+n*.5))):st0*.94; vec3 c=mix(st,front?live:live*vec3(.82,.88,.95),uA);
    if(!front) return c;
    if(hasT>.5){ float a=texture2D(map,q+.5).a; float er=vn(p*9.+seed)*.6+vn(p*21.+seed)*.4; if(a>.5&&er>worn) return uA>.5?vec3(.10,.10,.125):ink; }
    else if(dots>.5){ for(int i=0;i<3;i++){ vec2 d=p-vec2(float(i)*.36-.36,.04*sin(uT*9.-float(i)*1.1)); if(length(d)<.115) return mix(ink,vec3(.45,.5,.58),.5+.5*sin(uT*9.-float(i)*1.1)); } }
    else { for(int i=0;i<2;i++){ vec2 d=abs(p-vec2(-.12*float(i),.14-.30*float(i)))-vec2(w/h*(.30-.07*float(i)),0.); if(length(max(d,0.))<.045&&vn(p*9.+seed)>.28) return mix(c,ink,.72); } }
    if(uA<.5&&hasT<.5){ float ck=abs(q.x-.22-.05*jag(p.y*6.+seed)); if(ck<.006&&q.y>.02) return ink; ck=abs(q.x+.30-.05*jag(p.y*7.+seed*2.)); if(ck<.005&&q.y<-.12) return ink; }
    return c;`);
  const g = new THREE.Group(); g.position.set(x, y, -z); g.rotation.set(rx, ry, rz); g.add(new THREE.Mesh(geo, m)); scene.add(g); g.userData = { u: m.uniforms, home: g.position.clone(), rz, obj }; return g;
}

// ---------- Ghosty: piezas oficiales, sin repintar. De espaldas = el cuerpo tapa ojos y lentes (asoman las patitas) ----------
const loadFile = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
const doc = new DOMParser().parseFromString(GHOSTY, "image/svg+xml"), part = (id) => new XMLSerializer().serializeToString(doc.getElementById(id));
const body = part("gBody"), blush = part("gBlushL") + part("gBlushR"), eyes = part("gEyes"), gl = part("gGl"), happy = (part("gHappyL") + part("gHappyR")).replace(/visibility="hidden"/g, "");
const lids = eyes.replace(/<path id="pup[LR]"[^>]*\/>/g, "");
const tex = async (inner) => { const img = await loadFile("data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="1520" viewBox="48 22 160 190">${inner}</svg>`)), c = document.createElement("canvas"); c.width = 1280; c.height = 1520; c.getContext("2d").drawImage(img, 0, 0, 1280, 1520); const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; return t; };
const eye = (dx, dy, o = 1) => tex(body + blush + `<g transform="translate(${dx} ${dy + 76 * (1 - o)}) scale(1 ${o})">${eyes}</g>` + gl);
const FACES = { front: await eye(0, 0), r: await eye(5, 0), ur: await eye(5, -4), ul: await eye(-5, -4), half: await eye(0, 0, 0.5), shut: await eye(0, 0, 0.09), happy: await tex(body + blush + happy + gl), back: await tex(gl + body) };
function ghost(scene, size = 1.5) {
  const m = mat(GHOST, 1, { map: FACES.front, uT: 0 }, `vec2 q=vUv; q.x+=.016*sin(uT*4.2+q.y*11.)*smoothstep(.42,0.,q.y); vec4 t=texture2D(map,q); if(t.a<.5) discard; return t.rgb/max(t.a,.001);`);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(160 / 190, 1), m), s = makeShadow(scene); scene.add(g);
  return { g, s, set(t, { x, y, z, rz = 0, face = "front", sx = 1, sy = 1, sh = 1 }) { const bob = Math.sin(t * Math.PI * 2 / 1.9); g.position.set(x, y + bob * 0.10 * size / 1.5, -z); g.rotation.z = rz + Math.sin(t * 1.3 + 1) * 0.025; g.scale.set(size * sx, size * sy, 1); m.uniforms.uT.value = t; m.uniforms.map.value = FACES[face]; s.position.set(x, 0.03, -z); s.scale.setScalar(size * 0.5 * sh * (1 - bob * 0.05)); s.material.uniforms.sd.value = Math.floor(t * 8 + 1e-6) * 1.7; } };
}
const pick = (list, t) => list.filter((f) => f[0] <= t + 1e-6).pop()[1];

// ---------- cámara: f = 1843 px; `hz` corre el horizonte sin inclinar ----------
const cam = new THREE.PerspectiveCamera(2 * Math.atan(1 / 1.92) * 180 / Math.PI, W / H, 0.5, 7000), P0 = cam.projectionMatrix.clone();
const flat = (hz, x, y, z) => { cam.projectionMatrix.copy(P0); cam.projectionMatrix.elements[9] = -(1 - 2 * hz); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.position.set(x, y, -z); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(); };
const aim = (px, py, pz, tx, tz) => { cam.projectionMatrix.copy(P0); cam.projectionMatrix.elements[9] = 0; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.position.set(px, py, -pz); cam.lookAt(tx, 0, -tz); cam.updateMatrixWorld(); };
const pingAt = (t, list) => { for (const p of list) { const u = (t - p) / 1.15; if (u >= 0 && u < 1.35) return u; } return -1; };

const SHOTS = [];
// 1 · LA LLAMADA: está quieto, suena un mensaje lejos, se endereza y va hacia allá (de espaldas, hacia adentro)
{ const s = new THREE.Scene(), hz = 0.54, sky = makeSky(s, { hz }); makeGround(s, { cracks: [[52, .24, 14, -2], [82, .3, 9, -14], [125, .7, 17, 10], [215, 1, 34, -30]] });
  [{ x: -40, z: 330, r: 15, h: 126, lean: .012 }, { x: -178, z: 700, r: 19, h: 128, lean: .07 }, { x: -2, z: 800, r: 13, h: 92, lean: -.12 }, { x: 47, z: 1000, r: 8, h: 26, lean: .05, moss: .7 }, { x: -262, z: 1000, r: 7, h: 20, moss: .8 }, { x: 225, z: 860, r: 15, h: 62, lean: .09, moss: .5 }].forEach((c) => column(s, c));
  phone(s, { x: 37, z: 300, w: 37, lean: -.10, ry: -.28, sink: .12, moss: .13 }); phone(s, { x: 168, z: 780, w: 50, lean: .26, ry: -.3, sink: .16, moss: .2 }); phone(s, { x: -118, z: 900, w: 36, lean: -.2, ry: .3, sink: .25, moss: .25 });
  [{ x: -24, z: 104, w: 5.6, h: 2.0 }, { x: 33, z: 118, w: 6, h: 2.2, moss: .4 }, { x: -44, z: 200, w: 8, h: 6, moss: .5 }, { x: 46, z: 205, w: 6, h: 2.2 }].forEach((r) => rock(s, r));
  const G = ghost(s);
  SHOTS.push({ s, w: [5.6, 3.0, 750, 1000], at(t) { const u = Math.max(0, t - Q.go), d = u < .8 ? 10 * u * u : 6.4 + 16 * (u - .8), perk = spring(t - Q.ding1 - .1);
    flat(hz, 0, 3, d); sky.uX.value = t * 5; sky.ping.value.set(pingAt(t, [Q.ding1]), 590, 6, 330);
    const jump = Math.max(0, Math.sin(clamp((t - Q.ding1 - .08) / .42) * Math.PI)) * .34;
    G.set(t, { x: .05 + .16 * Math.sin(t * 1.3), y: 1.3 + jump - .10 * sm(0, .5, u), z: d + 9.2 + 1.6 * sm(0, 1.6, u), rz: .05 * (perk > 0 ? Math.exp(-3 * (t - Q.ding1)) * Math.sin(22 * (t - Q.ding1)) : 0) - .07 * sm(0, .5, u), face: "back", sy: 1 + .05 * Math.sin(clamp((t - Q.ding1) / .3) * Math.PI), sh: 1 - jump * .5 }); } }); }

// 2 · EL HALLAZGO: un mensaje viejo hecho piedra. Lo lee; el ding vuelve a sonar a la derecha y sigue
{ const s = new THREE.Scene(), hz = .42, T = Q.shots[1], sky = makeSky(s, { hz }), obj = new THREE.Group(); clip = 1; s.add(obj);
  bubble(obj, { x: -.45, y: 2.45, z: 20, w: 8.6, h: 4.7, rz: .07, ry: .10, lines: Q.text.ruin, size: .165, moss: -.02, worn: .20 });
  [[11.5, 1.6, 52, 8.4, 4.4, -.22], [-14.5, 1.5, 58, 8, 4.2, .28], [-2, 2.2, 88, 9, 4.8, -.1], [25, 1.6, 105, 10, 5, .3], [-34, 2, 120, 9, 5, -.25], [11, 2, 150, 10, 5, .12], [-20, 2, 190, 10, 5, .2], [44, 2, 200, 11, 6, -.2], [-62, 3, 230, 11, 6, .1], [30, 3, 290, 11, 6, .2]].forEach(([x, y, z, w, h, rz]) => bubble(obj, { x, y, z, w, h, rz, ry: R(-.35, .35), moss: R(.2, .5), tail: rng() > .5 ? "l" : "r" }));
  phone(obj, { x: 70, z: 520, w: 46, lean: .16, ry: -.3, sink: .2 }); phone(obj, { x: -105, z: 640, w: 44, lean: -.22, ry: .25, sink: .3 }); column(obj, { x: -66, z: 560, r: 11, h: 64, lean: .06 }); column(obj, { x: 190, z: 760, r: 12, h: 60, lean: -.1 });
  clip = 0; makeGround(s, { water: 1 }); clip = 1; const G = ghost(obj); G.s.visible = false; clip = 0;
  const pairs = []; obj.traverse((o) => { if (o.isMesh && o !== G.s) pairs.push(o); });
  const mir = pairs.map((o) => { const m = new THREE.Mesh(o.geometry, o.material.clone()); m.material.uniforms = { ...o.material.uniforms, uMir: { value: 2 }, ...(o.material.uniforms.hasT?.value ? { map: { value: BLANK } } : {}) }; m.matrixAutoUpdate = false; m.frustumCulled = false; s.add(m); return [o, m]; }), FL = new THREE.Matrix4().makeScale(1, -1, 1);
  SHOTS.push({ s, w: [5.6, 2.8, 90, 500], at(t) { const l = t - T, dg = Q.ding2 - T; flat(hz, .10 * l - .2, 5, 0); sky.uX.value = 300 + l * 5; sky.ping.value.set(pingAt(t, [Q.ding2]), 1120, 10, 420);
    const inn = 1 - Math.pow(1 - clamp(l / 1.0), 3), go = Math.max(0, l - dg - .42), x = -5.2 + 4.1 * inn + 5.2 * go * go, hop = Math.sin(clamp((l - dg - .06) / .36) * Math.PI) * .30;
    G.set(t, { x: x - .25, y: 1.22 + hop, z: 11, rz: -.12 * (1 - sm(.5, 1.0, l)) - .16 * sm(0, .3, go), face: pick([[0, "r"], [.8, "ur"], [1.42, "half"], [1.46, "shut"], [1.55, "half"], [1.59, "ur"], [dg + .05, "r"]], l) });
    s.updateMatrixWorld(); for (const [o, m] of mir) m.matrix.multiplyMatrices(FL, o.matrixWorld); } }); }

// 3 · LA ESCALA: cientos de mensajes de piedra. Sólo uno sigue vivo y de ahí salen las ondas
{ const s = new THREE.Scene(), T = Q.shots[2], LIVE = [5, 24]; makeSky(s, { hz: 0, clouds: 0 }); const ring = makeGround(s);
  let live; for (let j = -9; j < 22; j++) for (let i = -8; i <= 8; i++) { const x = i * 12.4 + (j & 1 ? 6.2 : 0) + R(-1.6, 1.6), z = j * 9.6 + 10 + R(-1.1, 1.1); if (Math.hypot(x - LIVE[0], z - LIVE[1]) < 12 || rng() < .07) continue; { const k = clamp(((x + 9) * 11 + (z + 3) * 20) / 521); if (Math.hypot(x + 9 - 11 * k, z + 3 - 20 * k) < 7) continue; } const w = [7.2, 8.4, 9.4][rng() * 3 | 0], h = [4, 4.4][rng() * 2 | 0], ry = R(-.35, .35);
    const sh = new THREE.Mesh(geoCache["s" + w + h] ||= new THREE.ShapeGeometry(roundRect(w, h, h * .4)).translate(0, -h / 2, 0), mat(1, 0, { col: rgb(0x46914c) }, "return col;")); sh.rotation.set(-Math.PI / 2, 0, ry); sh.position.set(x + .8, .05, -z + .9); s.add(sh);
    bubble(s, { x, y: .7, z, w, h, rx: -Math.PI / 2 + R(-.08, .08), rz: ry, tail: rng() > .35 ? "l" : "r", moss: R(.15, .62) }); }
  { const sh = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(9.6, 5, 2)).translate(0, -2.5, 0), mat(1, 0, { col: rgb(C.shadow) }, "return col;")); sh.rotation.x = -Math.PI / 2; sh.position.set(LIVE[0] + .9, .06, -LIVE[1] + 1.1); s.add(sh); live = bubble(s, { x: LIVE[0], y: 1.2, z: LIVE[1], w: 9.6, h: 5, rx: -Math.PI / 2, alive: 1, moss: .2, dots: 1 }); }
  const G = ghost(s, 4);
  SHOTS.push({ s, w: [4.6, 2.6, 90, 190], at(t) { const l = t - T, k = sm(0, 2.9, l), hgt = 62 + 92 * k; aim(1 + 2 * k, hgt, 2 + 4 * k, 2, 16 + 8 * k); live.userData.u.uT.value = t; live.position.y = 1.2 + .25 * Math.max(0, Math.sin(clamp((l - .5) / .3) * Math.PI));
    ring.value.set(LIVE[0], LIVE[1], pingAt(t, Q.dings3), 22); const e = sm(-.4, 3.4, l), x = -8 + 9.5 * e, z = -2 + 18.5 * e;
    G.set(t, { x, y: 3.2, z, face: "back", rz: 0 }); G.g.quaternion.copy(cam.quaternion); G.g.rotateZ(-.42); G.s.position.set(x + 1.6, .07, -z + 1.2); G.s.scale.set(1.5, 1, 1.1); } }); }

// 4 · LA RESPUESTA: el cliente a la izquierda, Ghosty a la derecha, como en un chat
{ const s = new THREE.Scene(), hz = .36, T = Q.shots[3], sky = makeSky(s, { hz }); makeGround(s, { cracks: [[60, .25, 10, -13], [120, .5, 18, 22], [33, .1, 3, 8]] });
  const B = bubble(s, { x: -.35, y: 2.35, z: 17, w: 7.5, h: 4.1, rz: .03, lines: Q.text.alive, size: .165, alive: 1, moss: 0 }); const mossy = B.userData.u; mossy.mossK.value = 2.18; // sigue vivo: blanco, con musgo sólo en el canto de arriba
  const bs = makeShadow(s); bs.position.set(.1, .03, -16.6); bs.scale.set(3.6, 1, .8);
  [[12, 1.7, 46, -.2], [-13, 1.6, 50, .24], [4, 1.8, 74, .12], [-23, 1.8, 92, -.16], [25, 1.8, 96, .2], [-6, 2, 130, -.2], [18, 2, 150, .1], [-40, 2, 170, .2], [45, 2, 180, -.1], [-20, 2, 230, .1], [32, 2, 260, .2]].forEach(([x, y, z, rz]) => bubble(s, { x, y, z, w: 8, h: 4.2, rz, ry: R(-.4, .4), moss: R(.25, .6), tail: rng() > .5 ? "l" : "r" }));
  phone(s, { x: -92, z: 480, w: 44, lean: .14, ry: .28, sink: .18 }); column(s, { x: 74, z: 520, r: 14, h: 108, lean: -.03 }); column(s, { x: 128, z: 700, r: 13, h: 70, lean: .1 }); column(s, { x: -8, z: 800, r: 13, h: 66, lean: .05 });
  const A = bubble(s, { x: -.86, y: .95, z: 10, w: 3.2, h: 1.06, tail: "r", lines: Q.text.reply, size: .105, alive: 1, moss: 0, live: C.lila }), G = ghost(s, 1.42);
  SHOTS.push({ s, w: [6, 2.8, 40, 260], at(t) { const l = t - T, rp = Q.reply - T; flat(hz, 0, 4.5, 0); sky.uX.value = 700 + l * 5; sky.ping.value.x = -1;
    const pu = t - Q.ding4; B.rotation.z = .03 + (pu > 0 ? .035 * Math.exp(-5 * pu) * Math.sin(30 * pu) : 0); B.position.y = 2.35 + (pu > 0 ? .25 * Math.exp(-4 * pu) * Math.abs(Math.sin(12 * pu)) : 0);
    const inn = 1 - Math.pow(1 - clamp(l / 1.05), 3), hop = Math.sin(clamp((l - rp + .12) / .34) * Math.PI) * .22, pop = spring((t - Q.reply) * 1.15);
    G.set(t, { x: -3.6 + 5.08 * inn, y: .90 + hop, z: 8.5, rz: -.16 * (1 - sm(.5, 1.05, l)) + .05 * sm(.9, 1.3, l), face: pick([[0, "r"], [.85, "ul"], [1.55, "half"], [1.59, "shut"], [1.68, "half"], [1.72, "ul"], [rp, "happy"], [rp + 1.15, "ul"], [4.2, "front"]], l), sy: 1 - .07 * Math.sin(clamp((l - rp + .3) / .2) * Math.PI), sh: .78 });
    A.visible = pop > .02; A.scale.setScalar(Math.max(.02, pop)); A.position.x = -.86 + (1 - clamp(pop)) * 1.5; A.position.y = .95 - (1 - clamp(pop)) * .4 + .03 * Math.sin(t * 2.4); } }); }

// 5 · EL DESPERTAR: contestado uno, despiertan todos; se prenden los celulares. Ghosty lo ve de espaldas, como al principio
{ const s = new THREE.Scene(), hz = .60, T = Q.shots[4], sky = makeSky(s, { hz }); makeGround(s, { cracks: [[46, .22, 12, 6], [95, .4, 16, -14], [190, .8, 30, 20]] });
  const phones = [phone(s, { x: 40, z: 330, w: 38, lean: -.09, ry: -.26, sink: .12, moss: .12 }), phone(s, { x: -62, z: 380, w: 37, lean: .12, ry: .25, sink: .16, moss: .14 }), phone(s, { x: 176, z: 800, w: 50, lean: .22, ry: -.3, sink: .16 }), phone(s, { x: -14, z: 760, w: 42, lean: -.05, ry: .1, sink: .2 })];
  [{ x: -203, z: 720, r: 18, h: 120, lean: .04 }, { x: 46, z: 860, r: 14, h: 96, lean: -.08 }].forEach((c) => column(s, c));
  const hero = bubble(s, { x: -1.6, y: 2.3, z: 24, w: 7.5, h: 4.1, rz: .03, lines: Q.text.alive, size: .165, alive: 1, moss: 2.18 }), list = [hero], sh = makeShadow(s); sh.position.set(-1.2, .03, -23.6); sh.scale.set(3.6, 1, .9);
  const spots = []; for (const z of [37, 54, 76, 104, 142, 192, 255, 330]) { const gap = 12.6 + z * .012, n = Math.ceil(.30 * z / gap); for (let i = -n; i <= n; i++) { const x = (i + (spots.length % 2 ? .35 : -.2)) * gap + R(-1.2, 1.2); if (z === 37 && Math.abs(x + 2.4) < 8) continue; spots.push({ x, z: z + R(-3, 3) }); } }
  spots.sort((a, b) => a.z - b.z).forEach(({ x, z }) => list.push(bubble(s, { x, y: 1.8, z, w: [7.2, 8.4, 9.4][rng() * 3 | 0], h: 4.2, rz: R(-.25, .25), ry: R(-.35, .35), moss: R(.2, .55), tail: rng() > .4 ? "l" : "r" })));
  // lugar final en el cielo, sin encimarse (en pixeles); el que no cabe se va por arriba
  const placed = [[765, 935, 290, 460], [600, 745, 560, 230]]; list.forEach((b, i) => { const D = b.userData, z = -D.home.z, pw = (i ? 8.6 : 7.8) * 1843 / z + 26, ph = (i ? 5.2 : 5.1) * 1843 / z + 26, hx = 540 + 1843 * D.home.x / z; let best = null;
    for (let k = 0; k < 260 && !best; k++) { const px = i ? clamp(hx + R(-1, 1) * (90 + k * 3.2), -60, 1140) : 400, py = i ? R(150, 1010) : 420; if (placed.every((o) => Math.abs(o[0] - px) > (o[2] + pw) / 2 || Math.abs(o[1] - py) > (o[3] + ph) / 2)) best = [px, py, pw, ph]; }
    if (best) placed.push(best); D.dst = best ? [(best[0] - 540) * z / 1843, 3 + (1152 - best[1]) * z / 1843] : [D.home.x, 3 + 1500 * z / 1843]; });
  const wake = list.map((_, i) => i === 0 ? Q.wakeHero : Q.wakes[i - 1] ?? Q.wakes.at(-1) + (i - Q.wakes.length) * .022);
  const chunkObj = nextObj++, chunks = list.slice(0, 9).flatMap((b, i) => Array.from({ length: i ? 5 : 11 }, (_, k) => { const m = new THREE.Mesh(clump((i ? .22 : .17) * R(.7, 1.5)), mat(chunkObj + k, 2, { ...STONE }, `return mix(moss2,moss,smoothstep(-.2,.8,vN.y+vN.x*.4));`)); m.visible = false; s.add(m); return { m, b, t0: wake[i] + R(0, .25), x: R(-3.4, 3.4), y: R(1.2, 2.2), vx: R(-1.6, 1.6), vr: R(-6, 6) }; })); nextObj += 20;
  const A = bubble(s, { x: -.62, y: .93, z: 14, w: 3.75, h: 1.24, tail: "r", lines: Q.text.reply, size: .105, alive: 1, moss: 0, live: C.lila });
  const G = ghost(s, 1.8);
  SHOTS.push({ s, w: [5.6, 2.6, 60, 420], at(t) { const l = t - T; flat(hz, 0, 3, 0); sky.uX.value = l * 5; sky.ping.value.x = -1;
    list.forEach((b, i) => { const u = t - wake[i], D = b.userData, f = 1 + D.home.z / -70; if (i) D.u.uA.value = sm(0, .22, u); else D.u.mossK.value = 2.18 - 1.6 * sm(-.1, .4, u);
      const shake = u > -.3 && u < .15 ? .03 * Math.sin(u * 90) : 0, v = Math.max(0, u - .12), e = 1 - Math.pow(1 - clamp(v / 2.7), 2.6), e2 = e * sm(0, .5, v); b.position.y = D.home.y + (D.dst[1] - D.home.y) * e2 + .10 * f * Math.sin(v * 2.1 + i) * Math.min(1, v); b.position.x = D.home.x + (D.dst[0] - D.home.x) * sm(.1, 2.4, v); b.rotation.z = D.rz * (1 - sm(0, .8, v)) + shake + .05 * Math.sin(v * 2 + i) * Math.min(1, v); });
    sh.scale.set(3.6 * (1 - .75 * sm(.5, 2, l)), 1, .9 * (1 - .7 * sm(.5, 2, l)));
    { const v = Math.max(0, t - Q.wakeHero - .5), e = (1 - Math.pow(1 - clamp(v / 2.5), 2.6)) * sm(0, .5, v); A.position.y = .93 + (3 + (1152 - 745) * 14 / 1843 - .93) * e + .05 * Math.sin(t * 2.2); A.position.x = -.62 + (60 * 14 / 1843 + .62) * e; A.rotation.z = .03 * Math.sin(v * 1.8) * Math.min(1, v); }
    for (const c of chunks) { const u = t - c.t0; c.m.visible = u > 0 && u < 1.3; if (!c.m.visible) continue; const h = c.b.userData.home; c.m.position.set(h.x + c.x + c.vx * u, h.y + c.y + 1.4 * u - 9 * u * u, h.z + .5); c.m.rotation.z = c.vr * u; }
    phones.forEach((p, i) => { p.userData.lit.value = t > [17.05, 17.35, 17.9, 17.7][i] ? 1 : 0; });
    const hop = Math.abs(Math.sin(clamp((t - 17.55) / .9) * Math.PI * 2)) * .42; G.set(t, { x: 2.3, y: 1.5 + hop, z: 14, face: t < 18.72 ? "back" : "happy", sx: 1 - .85 * Math.exp(-Math.pow((t - 18.72) / .085, 2)), rz: .06 + (t > 17.55 ? .08 * Math.sin((t - 17.55) * 7) * Math.exp(-(t - 17.55) * .9) : 0), sh: 1 - hop * .4 }); } }); }

// 6 · la línea
{ const s = new THREE.Scene(), face = FACES.front.image, mk = (a, b) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const k = c.getContext("2d"); k.fillStyle = "#101012"; k.fillRect(0, 0, W, H); k.textAlign = "center"; k.fillStyle = "#fff"; if (a) { k.font = "800 112px N"; Q.text.line.forEach((l, i) => k.fillText(l, W / 2, 760 + i * 130)); } if (b) { k.imageSmoothingQuality = "high"; k.drawImage(face, W / 2 - 101, 985, 202, 240); k.font = "800 60px N"; k.fillText(Q.text.promise, W / 2, 1325); k.fillStyle = "#9a99ea"; k.fillText(Q.text.url, W / 2, 1412); } const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }, T = [mk(0, 0), mk(1, 0), mk(1, 1)];
  const u = { map: { value: T[0] } }, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: u, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `uniform sampler2D map;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(map,v).rgb,1.);}` })); m.frustumCulled = false; s.add(m);
  SHOTS.push({ s, raw: true, at(t) { u.map.value = T[t < Q.line ? 0 : t < Q.url ? 1 : 2]; } }); }

// ---------- tinta ----------
const rt = (type) => new THREE.WebGLRenderTarget(W, H, { type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, colorSpace: THREE.NoColorSpace });
const rtC = rt(THREE.UnsignedByteType), rtI = rt(THREE.FloatType);
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { tC: { value: rtC.texture }, tI: { value: rtI.texture }, ink: { value: rgb(C.ink) }, uBoil: { value: 0 }, uT: { value: 0 }, ww: { value: new THREE.Vector4() } },
  vertexShader: `void main(){gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `${NOISE} uniform sampler2D tC,tI;uniform vec3 ink;uniform float uBoil,uT;uniform vec4 ww; const vec2 RES=vec2(${W}.,${H}.);
  vec3 I(vec2 p){return texelFetch(tI,ivec2(clamp(p,vec2(0.),RES-1.)),0).rgb;}
  void main(){ vec2 f=floor(gl_FragCoord.xy); bool g0=I(f).r>8999.;
    vec2 wob=vec2(vn(f/42.)-.5,vn(f/42.+40.)-.5)*4.2+vec2(vn(f/24.+uBoil)-.5,vn(f/24.+33.+uBoil)-.5)*1.5+vec2(vn(f/5.+uBoil)-.5,vn(f/5.+70.+uBoil)-.5);
    if(g0) wob=vec2(0.); vec2 p=clamp(f+floor(wob+.5),vec2(0.),RES-1.); if(!g0&&I(p).r>8999.) p=f;
    vec3 P=I(p); vec2 pc=p; if(P.r<.5){ float y=floor(f.y/5.); vec2 q=p+vec2(floor(11.*lin(y*.45+uT*1.6)+.5),0.); if(abs(I(q).r-.3)<.1||abs(P.r-.3)<.1) if(I(q).r<.5) pc=clamp(q,vec2(0.),RES-1.); }
    float ln=0.; if(!g0){ float gw=5.0+2.6*(vn(f/34.+uBoil)-.5); for(int y=-7;y<=7;y++)for(int x=-7;x<=7;x++){ vec2 o=vec2(float(x),float(y)); if(length(o)<=gw&&I(f+o).r>8999.) ln=1.; } }
    float press=.66+.6*vn(f/46.+11.)+.25*vn(f/30.+uBoil);
    for(int y=-7;y<=7;y++)for(int x=-7;x<=7;x++){ if(ln>.5) break; vec2 o=vec2(float(x),float(y)); float d=length(o); if(d>7.5) continue; vec3 Q=I(p+o); if(Q.r<.5||Q.r>8999.) continue; float dz=P.z-Q.z;
      if(abs(Q.r-P.r)>.5){ if(P.r>8999.||dz<.004*P.z) continue; if(Q.r<1.5){ if(P.r<.2&&d<=1.1) ln=1.; continue; }
        float w=mix(ww.x,ww.y,smoothstep(ww.z,ww.w,Q.z)); if(vn(f/38.+90.)>.95) continue; if(d<=w*press) ln=1.;
      } else if(Q.r>1.5&&P.r<8999.&&abs(Q.g-P.g)>.5&&d<=mix(ww.x,ww.y,smoothstep(ww.z,ww.w,Q.z))*.62*press&&(Q.g>P.g||dz>.0)&&dz>-.012*P.z) ln=P.g<1.5||dz>.0035*P.z?1.:ln;
      else if(Q.r>1.5&&P.r<8999.&&abs(Q.g-P.g)<.5&&dz>.03*P.z&&d<=2.) ln=1.; }
    gl_FragColor=vec4(mix(texelFetch(tC,ivec2(pc),0).rgb,ink,ln),1.); }` })); post.frustumCulled = false; const postScene = new THREE.Scene(); postScene.add(post); const oc = new THREE.Camera();

window.__at = (t) => {
  let i = Q.shots.findLastIndex((s) => s <= t + 1e-6); if (i < 0) i = 0; const S = SHOTS[i]; S.at(t);
  if (S.raw) { renderer.setRenderTarget(null); renderer.render(S.s, oc); renderer.getContext().finish(); return; }
  const U = post.material.uniforms; U.uBoil.value = Math.floor(t * 8 + 1e-6) * 3.1; U.uT.value = t; U.ww.value.set(...S.w);
  uPass.value = 0; renderer.setRenderTarget(rtC); renderer.render(S.s, cam); uPass.value = 1; renderer.setRenderTarget(rtI); renderer.render(S.s, cam);
  renderer.setRenderTarget(null); renderer.render(postScene, oc); renderer.getContext().finish();
};
window.__at(0); window.__draw = window.__at; window.__sceneReady();

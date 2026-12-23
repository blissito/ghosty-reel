// desde cero · construye el video. No se edita. Uso: node tools/build.mjs [--check] (--check: sólo revisa, sin audio)
// Entra: film.html, lines.json, assets/, voice/<id>.wav [voice/words.json]. Sale: index.html, audio.m4a, film.json
// (con --check, check.json: cuánto durará con la voz estimada).
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from "node:fs"; import { spawnSync } from "node:child_process"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url"; import vm from "node:vm";
process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));
const die = (...m) => { const l = [...new Set(m.flat())]; console.error(`NO SE CONSTRUYÓ (${l.length} por arreglar)\n` + l.slice(0, 12).map((x) => "- " + x).join("\n")); process.exit(1); };
const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : die(`falta ${f}`)), only = process.argv.includes("--check");
for (const f of only ? ["check.json"] : ["index.html", "audio.m4a", "film.json"]) rmSync(f, { force: true });

// ---------- 1 · renglones
let lines; try { lines = JSON.parse(read("lines.json")); } catch (e) { die(`lines.json no es JSON válido: ${e.message}`); }
if (!Array.isArray(lines) || !lines.length) die("lines.json debe ser una lista [{id, text, say}]"); const bad = [], ids = new Set();
lines.forEach((l, i) => { if (!l || !/^[a-z0-9_-]+$/i.test(l.id || "")) return bad.push(`lines.json renglón ${i + 1}: id con letras, números o guiones`); if (ids.has(l.id)) bad.push(`lines.json: el id "${l.id}" está repetido`); ids.add(l.id); if (!String(l.text || "").trim()) bad.push(`lines.json "${l.id}": falta text`); if (!String(l.say || "").trim()) bad.push(`lines.json "${l.id}": falta say (cómo se dice, con números en letras)`); else if (/\d/.test(l.say)) bad.push(`lines.json "${l.id}": en say escribe los números con letras`); });

// ---------- 2 · film.html
const film = read("film.html"), bare = film.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(^|\s)\/\/ [^\n]*/g, (m) => m.replace(/[^\n]/g, " ")), files = readdirSync("assets"), lineAt = (i) => film.slice(0, i).split("\n").length;
for (const [re, why] of [[/https?:\/\/(?!www\.w3\.org)[^\s"'`)]+/g, "liga remota; pon el archivo en assets/"], [/(?:src|href)\s*=\s*["']\/\//g, "liga remota; pon el archivo en assets/"], [/@import/g, "@import no se permite"], [/<(audio|video|iframe|link|script\s+src)\b/gi, "etiqueta no permitida; sólo <style> y <script>"], [/Math\.random|Date\.now|new Date|performance\.now/g, "el video debe salir igual siempre: nada de azar ni reloj"], [/\b(setTimeout|setInterval|requestAnimationFrame|fetch)\s*\(/g, "nada de temporizadores ni red; usa s.beat(n) y s.frame(fn)"], [/!important/g, "!important frena las animaciones; quítalo"]]) for (const m of bare.matchAll(re)) bad.push(`film.html:${lineAt(m.index)} «${m[0].slice(0, 60)}»: ${why}`);
for (const m of bare.matchAll(/assets\/([\w.\-\/ ]+\.\w+)/g)) if (!files.includes(m[1])) bad.push(`film.html:${lineAt(m.index)}: falta assets/${m[1]}`);
const css = [...film.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n"), scripts = [...film.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => ({ code: m[1], line: lineAt(m.index + 8) }));
if (!scripts.length) bad.push("film.html no trae <script>…</script>"); const where = (e) => { const m = String(e.stack || "").match(/film\.html:(\d+)/); return m ? `film.html:${m[1]}` : "film.html"; };
for (const s of scripts) try { s.vm = new vm.Script(s.code, { filename: "film.html", lineOffset: s.line - 1 }); } catch (e) { bad.push(`${where(e)}: error de sintaxis: ${e.message}`); }
if (bad.length) die(bad);

// ---------- 3 · voces
const has = (c, a) => !spawnSync(c, a, { stdio: "ignore" }).error; if (!has("ffmpeg", ["-version"])) die("falta ffmpeg en esta caja");
const py = (...a) => { const r = spawnSync("python3", ["tools/audio.py", ...a], { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.error) die("falta python3 en esta caja"); if (r.status) die(/No module named '?numpy/.test(r.stderr) ? "falta numpy en esta caja (apt install python3-numpy)" : r.stderr.trim().split("\n").pop()); return r.stdout; };
const voice = JSON.parse(only ? py("analyze", "--guess") : py("analyze"));

// ---------- 4 · ancho real de cada letra (cmap y hmtx de las fuentes)
const advance = (file) => { const b = readFileSync(`assets/${file}`), u16 = (o) => b.readUInt16BE(o), u32 = (o) => b.readUInt32BE(o), T = {}; for (let i = 0; i < u16(4); i++) { const o = 12 + i * 16; T[b.toString("latin1", o, o + 4)] = u32(o + 8); }
  const upm = u16(T.head + 18), nh = u16(T.hhea + 34), adv = (g) => u16(T.hmtx + 4 * Math.min(g, nh - 1)); let sub = 0; for (let i = 0; i < u16(T.cmap + 2); i++) { const o = T.cmap + u32(T.cmap + 4 + i * 8 + 4); if (u16(o) === 4) sub = o; }
  const sc = u16(sub + 6) / 2, gid = (c) => { for (let i = 0; i < sc; i++) if (u16(sub + 14 + i * 2) >= c) { const st = u16(sub + 16 + sc * 2 + i * 2); if (st > c) return 0; const dl = u16(sub + 16 + sc * 4 + i * 2), ro = sub + 16 + sc * 6 + i * 2, r = u16(ro); return r ? u16(ro + r + (c - st) * 2) : (c + dl) & 65535; } return 0; }, out = {};
  for (let c = 32; c < 383; c++) { const g = gid(c); if (g) out[String.fromCharCode(c)] = Math.round((adv(g) * 1000) / upm); } for (const ch of "–—‘’“”…•€™") { const g = gid(ch.charCodeAt(0)); if (g) out[ch] = Math.round((adv(g) * 1000) / upm); } return out; };
// Alto de una mayúscula (tabla OS/2): con él queda centrada de verdad la palabra de un globo
const capital = (file) => { const b = readFileSync(`assets/${file}`), T = {}; for (let i = 0; i < b.readUInt16BE(4); i++) { const o = 12 + i * 16; T[b.toString("latin1", o, o + 4)] = b.readUInt32BE(o + 8); } const o = T["OS/2"], h = o && b.readUInt16BE(o) >= 2 ? b.readInt16BE(o + 88) : 0; return h > 0 ? h / b.readUInt16BE(T.head + 18) : 0.7; };
// Letras: las elige film.html con fonts({ title, body }); se mide cada una para que nada se corte
const fontCall = (bare.match(/^fonts\(([\s\S]*?)\)/m) || [])[1] || "", fontOf = (k, d) => { const f = (fontCall.match(new RegExp(`\\b${k}\\s*:\\s*["']([^"']+\\.(?:ttf|otf))["']`)) || [])[1]; return f && files.includes(f) ? f : d; };
const fonts = { title: fontOf("title", "Poppins-ExtraBold.ttf"), body: fontOf("body", "Poppins-SemiBold.ttf") }, MOODS = ["warm", "pulse", "calm", "tense", "playful", "none"];
// Subtítulos: la biblioteca (assets/captions.js) dice qué estilos hay y con qué letra va cada uno; aquí no se nombra ninguno
const library = new vm.Script(read("assets/captions.js"), { filename: "captions.js" }), shelf = {}; vm.createContext(shelf); library.runInContext(shelf);
const asked = (bare.match(/^captions\([\s\S]*?\bstyle\s*:\s*["'](\w+)["']/m) || [])[1], caption = shelf.Captions[asked] ? asked : shelf.CaptionDefault, capFont = ((f) => (f ? fonts[f] || f : null))(shelf.Captions[caption].font);
if (capFont && !files.includes(capFont)) die(`falta assets/${capFont}, la letra del subtítulo "${caption}"`);
// Cuánto dura cada clip de assets/ (s.clip): el motor no deja pedirle más video del que trae
const probe = (f) => Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `assets/${f}`], { encoding: "utf8" }).stdout) || 0;
const clipLong = Object.fromEntries(files.filter((f) => /\.mp4$/i.test(f) && new RegExp(`["']${f.replace(/[.]/g, "\\.")}["']`).test(bare)).map((f) => [f, Math.round(probe(f) * 100) / 100]));
const data = { voice, files, fonts, caption, beats: {}, clips: clipLong, moods: MOODS, advance: { title: advance(fonts.title), body: advance(fonts.body), ...(capFont ? { caption: advance(capFont) } : {}) }, capital: { title: capital(fonts.title), body: capital(fonts.body) } };

// ---------- 5 · ensayo sin navegador: se corre el mismo guion con DOM y gsap simulados
const curves = new vm.Script(read("assets/curves.js"), { filename: "curves.js" }), engine = new vm.Script(read("assets/engine.js"), { filename: "engine.js" });
function rehearse() {
  class El { constructor(tag) { this.tag = tag; this.style = {}; this.childNodes = []; this._q = {}; this.classList = { add() {}, remove() {}, toggle() {} }; this.dataset = {}; this.html = ""; }
    get children() { return this.childNodes; } get firstChild() { return this.childNodes[0] || null; } get firstElementChild() { return this.childNodes[0] || (this._f ??= new El("div")); } set innerHTML(v) { this.html = String(v); } get innerHTML() { return this.html; }
    appendChild(c) { this.childNodes.push(c); return c; } append(...c) { this.childNodes.push(...c); } insertBefore(c) { this.childNodes.unshift(c); return c; } remove() {} setAttribute() {} getAttribute() { return ""; } addEventListener() {}
    querySelector(q) { const c = q.match(/^[.#]([\w-]+)$/); if (c && this.html && !this.html.includes(c[1])) return null; return (this._q[q] ??= new El(q)); } querySelectorAll(q) { const e = this.querySelector(q); return e ? [e] : []; }
    getContext() { return new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {}, width: 0 })), set: (o, k, v) => ((o[k] = v), true) }); } getBoundingClientRect() { return { x: 0, y: 0, width: 0, height: 0, top: 0, left: 0 }; } getTotalLength() { return 100; } getPointAtLength() { return { x: 0, y: 0 }; } }
  const els = { root: new El("div") }, document = { createElement: (t) => new El(t), createElementNS: (n, t) => new El(t), createTextNode: () => new El("#"), getElementById: (i) => (els[i] ??= new El(i)), querySelector: (q) => (els[q] ??= new El(q)), querySelectorAll: () => [], body: new El("body") };
  const tw = []; const tl = {}; for (const [k, n] of [["to", 1], ["from", 1], ["fromTo", 2], ["set", 1]]) tl[k] = (...a) => { if (!a[0]) throw new Error(`${k}() recibió una pieza que no existe`); if (a[0] instanceof El === false && !Array.isArray(a[0]) && (typeof a[0] !== "object")) throw new Error(`${k}() recibió algo que no es una pieza`); if (typeof a[n + 1] !== "number" || !isFinite(a[n + 1])) throw new Error(`${k}() necesita un tiempo en número`); tw.push({ t: a[n + 1], v: a[n] }); return tl; }; tl.call = tl.add = () => tl;
  const gsap = { timeline: () => tl, set() {}, utils: { toArray: (x) => [].concat(x) }, to() { throw new Error("usa s.tl.to(...), no gsap.to(...)"); } }; gsap.from = gsap.fromTo = gsap.to;
  const box = { FILM_DATA: JSON.parse(JSON.stringify(data)), document, gsap, console }; box.window = box; vm.createContext(box);
  try { curves.runInContext(box); library.runInContext(box); engine.runInContext(box); for (const s of scripts) s.vm.runInContext(box, { timeout: 4000 }); box.Film.finish(); const f = box.__film; for (const x of f.frames) for (let t = x.s.start; t < x.s.next; t += 0.4) x.fn(t); f.tweens = tw; return f; }
  catch (e) { die(`${where(e)}: ${e.message}${/is not a function/.test(e.message) ? " (mira los nombres en GUIDE.md)" : ""}`); }
}
// El largo de cada escena sale de su voz, de su última acción y de dejar leer su último texto (2.5 s quieto). La
// salida a la escena que sigue se cuenta aparte: el subtítulo ya se fue cuando empieza. Se repite hasta que ya no cambia
// SETTLE: lo que se queda a la vista la última acción, ya terminada, antes de que empiece la transición
const HOLD = 2.5, SETTLE = 0.8; let f; for (let i = 0; i < 10; i++) { f = rehearse(); if (f.problems.length) die(f.problems); let moved = false;
  f.scenes.forEach((s, k) => { const n = f.scenes[k + 1], want = Math.max(s.voice ? s.voiceEnd - s.start + (n ? 0.15 : 0.9) : 0, s.read ? s.read + HOLD : 0, s.done + (n && n.pre ? SETTLE : 0.5), 1.2) + (n ? n.pre : 0), b = Math.ceil(want / f.beat - 0.01); if (data.beats[s.id] !== b) { data.beats[s.id] = b; moved = true; } }); if (!moved) break; if (i === 9) die("el largo de las escenas no se estabiliza: no amarres una entrada a s.end"); }
// el formato lo elige format("…") en film.html; viaja en FILM_DATA para que el motor del navegador lo sepa desde el inicio
data.shape = f.shape || "vertical"; const SW = f.width || 1080, SH = f.height || 1920, RES = { vertical: "portrait", square: "square", wide: "landscape" }[data.shape];
const notes = [...new Set(f.warnings)], guessed = Object.keys(voice).filter((k) => voice[k].guess); if (guessed.length) notes.push(`todavía sin voz (duración estimada): ${guessed.join(", ")}`); for (const s of f.scenes) if (s.next - s.start > 14) notes.push(`escena "${s.id}" dura ${s.next - s.start} s; pártela en dos`);
for (const l of lines) if (!f.scenes.some((s) => s.voice === l.id)) notes.push(`el renglón "${l.id}" no lo usa ninguna escena`);
// Silencio de más: casi siempre es un texto que entra tarde y la escena se alarga para dejarlo leer
for (const s of f.scenes) { const quiet = s.end - s.voiceEnd; if (s.voice && quiet > 1.5) { const last = [...s.late].sort((a, b) => b[1] - a[1])[0]; notes.push(`escena "${s.id}": ${quiet.toFixed(1)} s después de la voz${last && s.read + HOLD > s.voiceEnd - s.start + 1.4 ? `, porque ${last[0]} entra en el segundo ${last[1].toFixed(1)}; mételo antes` : "; termina antes la última acción"}`); } }

const fontCss = (capFont ? `@font-face { font-family: "Caption"; font-display: block; src: url("assets/${capFont}") format("truetype"); }\n.capfont { position: absolute; left: 0; top: 0; font-family: "Caption"; opacity: 0; }\n` : "") + `@font-face { font-family: "Title"; font-display: block; src: url("assets/${fonts.title}") format("truetype"); }\n@font-face { font-family: "Body"; font-display: block; src: url("assets/${fonts.body}") format("truetype"); }\nhtml, body, #root { width: ${SW}px; height: ${SH}px; font-family: "Body", sans-serif; }\nhtml, body { background: ${f.scenes.length ? "#000" : "#fff"}; }\n`;
// Los clips (s.clip) van como <video> fijo ANTES de #root: debajo de la escena (que se vuelve transparente) y sin un padre con
// data-start, como pide HyperFrames. El motor los prende y apaga con su escena; la nube los pinta cuadro por cuadro.
const clipTags = (cs) => cs.map((c) => `<div id="gvclip-${c.k}" style="position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;overflow:hidden;opacity:0;background:${c.bg}"><video id="gvclip-${c.k}-v" class="clip" src="assets/${c.file}" data-start="${c.start}" data-duration="${Math.round((c.end - c.start) * 1000) / 1000}" data-media-start="${c.from}" data-track-index="${20 + c.k}" muted playsinline preload="auto" style="position:absolute;left:${c.box.x}px;top:${c.box.y}px;width:${c.box.w}px;height:${c.box.h}px;object-fit:cover;border-radius:${c.round}px"></video></div>\n`).join("");
// ---------- 6 · index.html. Un solo <script> en el cuerpo: el HyperFrames de la nube (0.7.x) junta los scripts en línea al final
// y, si el motor fuera un archivo aparte, correría antes que sus datos y el video saldría vacío
const tag = (s) => s.replace(/<\/script/gi, "<\\/script"), html = `<!doctype html>
<html lang="es" data-resolution="${RES}">
<head>
<meta charset="UTF-8" /><meta name="viewport" content="width=${SW}, height=${SH}" />
<script src="assets/gsap.min.js"></script>${f.solid ? '<script src="assets/three.js"></script>' : ""}
<style>${read("assets/base.css")}${fontCss}${css}</style>
</head>
<body>
${clipTags(f.clips || [])}<div id="root" data-composition-id="main" data-start="0" data-duration="${f.seconds}" data-width="${SW}" data-height="${SH}"></div>${capFont ? '<i class="capfont">Aá</i>' : ""}
<script>
window.FILM_DATA = ${tag(JSON.stringify(data))};
${tag(read("assets/curves.js"))}
${tag(read("assets/captions.js"))}
${tag(read("assets/engine.js"))}
${scripts.map((s) => s.code).join("\n;\n")}
Film.finish();
</script>
</body>
</html>
`;
const resume = `  formato ${data.shape} (${SW}×${SH})\n` + f.scenes.map((s) => `  ${String(s.start).padStart(5)} s  ${s.id} (${(s.next - s.start).toFixed(1)} s)`).join("\n"), tail = `${f.seconds} s · ${f.scenes.length} escenas\n${resume}${notes.length ? "\nAVISOS\n" + notes.slice(0, 10).map((n) => "- " + n).join("\n") : ""}`;
if (only) { writeFileSync("check.json", JSON.stringify({ seconds: f.seconds, voice: Math.round(Object.values(voice).reduce((n, v) => n + v.seconds, 0) * 10) / 10, guessed, scenes: f.scenes.map((s) => ({ id: s.id, seconds: Math.round((s.next - s.start) * 10) / 10 })) })); console.log("Todo en orden. " + tail); process.exit(0); }

// Ratos en que no se oye voz ni se mueve nada (los subtítulos y los vaivenes no cuentan): con esto la mesa los detiene
const busy = [...f.moves, ...f.scenes.filter((s) => s.voice).map((s) => [s.voiceAt, s.voiceEnd])].sort((a, b) => a[0] - b[0]), still = []; let seen = 0;
for (const [a, b] of [...busy, [f.seconds, f.seconds]]) { if (a - seen > 1) { const s = f.scenes.find((x) => seen < x.next) || f.scenes.at(-1); still.push({ scene: s.id, from: Math.round(seen * 10) / 10, to: Math.round(a * 10) / 10 }); } seen = Math.max(seen, b); }
// ---------- 7 · audio y ficha
writeFileSync(".mix.json", JSON.stringify({ seconds: f.seconds, music: f.music, cues: f.cues.filter((c) => c.t >= 0 && c.t < f.seconds), scenes: f.scenes.map((s) => ({ ...s, from: s.voice ? voice[s.voice].from : 0, speech: s.voice ? voice[s.voice].seconds : 0 })) }));
py("mix", ".mix.json"); rmSync(".mix.json"); writeFileSync("index.html", html);
writeFileSync("film.json", JSON.stringify({ shape: data.shape, shapes: ["vertical", "square", "wide"], seconds: f.seconds, width: SW, height: SH, review: { still, cuts: f.scenes.filter((s) => s.pre).map((s) => Math.round((s.start - s.pre / 2) * 100) / 100), touches: f.touches || [] }, marks: f.scenes.map((s) => ({ t: s.start, label: s.label })) }, null, 1));
console.log("Listo. " + tail);

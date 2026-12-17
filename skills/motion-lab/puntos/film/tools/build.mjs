// puntos · construye el video. No se edita. Uso: node tools/build.mjs [--check] (--check: sólo revisa, sin audio)
// Entra: film.html, lines.json, assets/, voice/<id>.wav [voice/words.json]. Sale: index.html, audio.m4a, film.json.
// Las fotos se vuelven puntos aquí (ffmpeg): el navegador sólo pinta la trama, sin esperar a que cargue nada.
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from "node:fs"; import { spawnSync } from "node:child_process"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url"; import vm from "node:vm";
process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));
const die = (...m) => { const l = [...new Set(m.flat())]; console.error(`NO SE CONSTRUYÓ (${l.length} por arreglar)\n` + l.slice(0, 12).map((x) => "- " + x).join("\n")); process.exit(1); };
const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : die(`falta ${f}`)), only = process.argv.includes("--check");
for (const f of only ? [] : ["index.html", "audio.m4a", "film.json"]) rmSync(f, { force: true });

// ---------- 1 · renglones
let lines; try { lines = JSON.parse(read("lines.json")); } catch (e) { die(`lines.json no es JSON válido: ${e.message}`); }
if (!Array.isArray(lines)) die("lines.json debe ser una lista [{id, text, say}]"); const bad = [], ids = new Set();
lines.forEach((l, i) => { if (!l || !/^[a-z0-9_-]+$/i.test(l.id || "")) return bad.push(`lines.json renglón ${i + 1}: id con letras, números o guiones`); if (ids.has(l.id)) bad.push(`lines.json: el id "${l.id}" está repetido`); ids.add(l.id); if (!String(l.text || "").trim()) bad.push(`lines.json "${l.id}": falta text`); if (!String(l.say || "").trim()) bad.push(`lines.json "${l.id}": falta say (cómo se dice, con números en letras)`); else if (/\d/.test(l.say)) bad.push(`lines.json "${l.id}": en say escribe los números con letras`); });

// ---------- 2 · film.html
const film = read("film.html"), bare = film.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(^|\s)\/\/ [^\n]*/g, (m) => m.replace(/[^\n]/g, " ")), files = readdirSync("assets"), lineAt = (i) => film.slice(0, i).split("\n").length;
for (const [re, why] of [[/https?:\/\/(?!www\.w3\.org)[^\s"'`)]+/g, "liga remota; pon el archivo en assets/"], [/(?:src|href)\s*=\s*["']\/\//g, "liga remota; pon el archivo en assets/"], [/@import/g, "@import no se permite"], [/<(audio|video|iframe|link|script\s+src)\b/gi, "etiqueta no permitida; sólo <style> y <script>"], [/Math\.random|Date\.now|new Date|performance\.now/g, "el video debe salir igual siempre: nada de azar ni reloj"], [/\b(setTimeout|setInterval|requestAnimationFrame|fetch)\s*\(/g, "nada de temporizadores ni red; usa el tiempo t que recibe draw(t, el, h)"], [/!important/g, "!important frena las animaciones; quítalo"]]) for (const m of bare.matchAll(re)) bad.push(`film.html:${lineAt(m.index)} «${m[0].slice(0, 60)}»: ${why}`);
for (const m of bare.matchAll(/assets\/([\w.\-\/ ]+\.\w+)/g)) if (!files.includes(m[1])) bad.push(`film.html:${lineAt(m.index)}: falta assets/${m[1]}`);
const css = [...film.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n"), scripts = [...film.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => ({ code: m[1], line: lineAt(m.index + 8) }));
if (!scripts.length) bad.push("film.html no trae <script>…</script>"); const where = (e) => { const m = String(e.stack || "").match(/film\.html:(\d+)/); return m ? `film.html:${m[1]}` : "film.html"; };
for (const s of scripts) try { s.vm = new vm.Script(s.code, { filename: "film.html", lineOffset: s.line - 1 }); } catch (e) { bad.push(`${where(e)}: error de sintaxis: ${e.message}`); }
if (bad.length) die(bad);

// ---------- 3 · voces
const has = (c, a) => !spawnSync(c, a, { stdio: "ignore" }).error; if (!has("ffmpeg", ["-version"])) die("falta ffmpeg en esta caja");
const py = (...a) => { const r = spawnSync("python3", ["tools/audio.py", ...a], { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.error) die("falta python3 en esta caja"); if (r.status) die(/No module named '?numpy/.test(r.stderr) ? "falta numpy en esta caja (apt install python3-numpy)" : r.stderr.trim().split("\n").pop()); return r.stdout; };
const voice = JSON.parse(only ? py("analyze", "--guess") : py("analyze"));

// ---------- 4 · las cuentas: se corre el mismo guion, sin pantalla
const data = { voice, files };
const box = { FILM_DATA: JSON.parse(JSON.stringify(data)), console }; box.window = box; vm.createContext(box); let f;
try { new vm.Script(read("assets/engine.js"), { filename: "engine.js" }).runInContext(box); for (const s of scripts) s.vm.runInContext(box, { timeout: 4000 }); f = box.Film.plan(); } catch (e) { die(`${where(e)}: ${e.message}${/is not (a function|defined)/.test(e.message) ? " (mira los nombres en GUIDE.md)" : ""}`); }
if (f.problems.length) die([...f.problems]);
const notes = [...f.warnings], guessed = Object.keys(voice).filter((k) => voice[k].guess); if (guessed.length) notes.push(`todavía sin voz (duración estimada): ${guessed.join(", ")}`);
for (const l of lines) if (!f.scenes.some((s) => s.voice === l.id)) notes.push(`el renglón "${l.id}" no lo usa ninguna escena: ponle voice: "${l.id}" a la suya`); if (f.seconds > 60) notes.push(`dura ${f.seconds} s; va mejor en 20 a 45 s`);
const r1 = (n) => Math.round(n * 10) / 10;

// ---------- 5 · las fotos, en puntos: se achican a 240 px, se quita el fondo liso de la orilla, se recorta y se ajusta el contraste.
// Cada píxel queda en un byte: 0 = no hay, 1..255 = tono (oscuro → claro). Siempre igual para la misma imagen.
function plate(name) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", `assets/${name}`, "-vf", "scale=240:240:force_original_aspect_ratio=decrease:flags=area,format=rgba", "-frames:v", "1", "-f", "image2pipe", "-c:v", "pam", "-"], { maxBuffer: 1 << 26 });
  if (r.status || !r.stdout?.length) die(`no pude leer assets/${name}; ¿es una imagen png, jpg o webp?`);
  const buf = r.stdout, end = buf.indexOf("ENDHDR\n") + 7, hd = buf.subarray(0, end).toString(), W = +hd.match(/WIDTH (\d+)/)[1], H = +hd.match(/HEIGHT (\d+)/)[1], px = buf.subarray(end), N = W * H;
  const L = new Float32Array(N), A = new Uint8Array(N), rgb = (i) => [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
  for (let i = 0; i < N; i++) { const [r_, g, b] = rgb(i); L[i] = (.2126 * r_ + .7152 * g + .0722 * b) / 255; A[i] = px[i * 4 + 3] > 127 ? 1 : 0; }
  if (A.reduce((n, a) => n + (1 - a), 0) < N * .01) { // foto sin transparencia: si la orilla es de un color liso, ese fondo se quita
    const edge = []; for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) edge.push(y * W, y * W + W - 1);
    const med = [0, 1, 2].map((c) => edge.map((i) => px[i * 4 + c]).sort((a, b) => a - b)[edge.length >> 1]), far = (i) => Math.max(...rgb(i).map((v, c) => Math.abs(v - med[c]))) / 255;
    if (edge.filter((i) => far(i) < .1).length > edge.length * .8) { const st = edge.filter((i) => far(i) < .13); st.forEach((i) => (A[i] = 0)); while (st.length) { const i = st.pop(), x = i % W, y = (i / W) | 0; for (const j of [x > 0 && i - 1, x < W - 1 && i + 1, y > 0 && i - W, y < H - 1 && i + W]) if (j !== false && A[j] && far(j) < .13) { A[j] = 0; st.push(j); } } }
  }
  let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let i = 0; i < N; i++) if (A[i]) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) die(`assets/${name} quedó vacía: ¿es toda de un solo color?`);
  const ls = []; for (let i = 0; i < N; i++) if (A[i]) ls.push(L[i]); ls.sort((a, b) => a - b); let lo = ls[Math.floor(ls.length * .02)], hi = ls[Math.floor(ls.length * .98)]; if (hi - lo < .12) { lo = 0; hi = 1; }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, out = Buffer.alloc(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + y0) * W + x + x0; if (A[i]) out[y * w + x] = 1 + Math.round((.07 + .8 * Math.min(1, Math.max(0, (L[i] - lo) / (hi - lo)))) * 254); }
  return { w, h, d: out.toString("base64") };
}
if (!only) { data.plates = {}; for (const n of f.images) data.plates[n] = plate(n); }

// ---------- 6 · index.html. Un solo <script> en el cuerpo: el HyperFrames de la nube (0.7.x) junta los scripts en línea al final
// y, si el motor fuera un archivo aparte, correría antes que sus datos y el video saldría vacío
const tag = (s) => s.replace(/<\/script/gi, "<\\/script"), html = `<!doctype html>
<html lang="es" data-resolution="portrait">
<head>
<meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" />
<script src="assets/gsap.min.js"></script>
<style>${read("assets/base.css")}${css}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${f.seconds}" data-width="1080" data-height="1920"></div>
<script>
window.FILM_DATA = ${tag(JSON.stringify(data))};
${tag(read("assets/engine.js"))}
${scripts.map((s) => s.code).join("\n;\n")}
Film.finish();
</script>
</body>
</html>
`;
const resume = f.scenes.map((s) => `  ${String(r1(s.start)).padStart(5)} s  ${s.id} (${r1(s.next - s.start)} s)`).join("\n"), tail = `${f.seconds} s · ${f.scenes.length} escenas\n${resume}${notes.length ? "\nAVISOS\n" + notes.slice(0, 10).map((n) => "- " + n).join("\n") : ""}`;
if (only) { console.log("Todo en orden. " + tail); process.exit(0); }

// ---------- 7 · audio y ficha
writeFileSync(".mix.json", JSON.stringify({ beat: f.beat, seconds: f.seconds, cues: f.cues.filter((c) => c.t >= 0 && c.t < f.seconds), scenes: f.scenes.map((s) => ({ ...s, from: s.voice ? voice[s.voice].from : 0, speech: s.voice ? voice[s.voice].seconds : 0 })) }));
py("mix", ".mix.json"); rmSync(".mix.json"); writeFileSync("index.html", html);
writeFileSync("film.json", JSON.stringify({ seconds: f.seconds, width: 1080, height: 1920, marks: f.scenes.map((s) => ({ t: s.start, label: s.label })) }, null, 1));
console.log("Listo. " + tail);

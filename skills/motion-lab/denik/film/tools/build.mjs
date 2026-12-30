// papel · construye el video. No se edita. Uso: node tools/build.mjs [--check] (--check: sólo revisa, sin audio)
// El formato lo dice format("…") en film.html; el lienzo, el viewport y film.json salen de ahí.
// Entra: film.html, lines.json, assets/, voice/<id>.wav [voice/words.json]. Sale: index.html, audio.m4a, film.json.
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from "node:fs"; import { spawnSync } from "node:child_process"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url"; import vm from "node:vm";
process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));
const die = (...m) => { const l = [...new Set(m.flat())]; console.error(`NO SE CONSTRUYÓ (${l.length} por arreglar)\n` + l.slice(0, 12).map((x) => "- " + x).join("\n")); process.exit(1); };
const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : die(`falta ${f}`)), only = process.argv.includes("--check");
for (const f of only ? [] : ["index.html", "audio.m4a", "film.json"]) rmSync(f, { force: true });

// ---------- 1 · renglones de la voz
let lines; try { lines = JSON.parse(read("lines.json")); } catch (e) { die(`lines.json no es JSON válido: ${e.message}`); }
if (!Array.isArray(lines) || !lines.length) die("lines.json debe ser una lista [{id, text, say}] con una frase por escena"); const bad = [], ids = new Set();
lines.forEach((l, i) => { if (!l || !/^[a-z0-9_-]+$/i.test(l.id || "")) return bad.push(`lines.json renglón ${i + 1}: id con letras, números o guiones`); if (ids.has(l.id)) bad.push(`lines.json: el id "${l.id}" está repetido`); ids.add(l.id); if (!String(l.text || "").trim()) bad.push(`lines.json "${l.id}": falta text`); if (!String(l.say || "").trim()) bad.push(`lines.json "${l.id}": falta say (cómo se dice, con números en letras)`); else if (/\d/.test(l.say)) bad.push(`lines.json "${l.id}": en say escribe los números con letras`); const n = String(l.say || "").split(/\s+/).filter(Boolean).length; if (n > 16) bad.push(`lines.json "${l.id}": ${n} palabras; una frase de escena va de 4 a 14`); });

// ---------- 2 · film.html
const film = read("film.html"), bare = film.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(^|\s)\/\/ [^\n]*/g, (m) => m.replace(/[^\n]/g, " ")), files = readdirSync("assets"), lineAt = (i) => film.slice(0, i).split("\n").length;
for (const [re, why] of [[/https?:\/\/(?!www\.w3\.org)[^\s"'`)]+/g, "liga remota; pon el archivo en assets/"], [/(?:src|href)\s*=\s*["']\/\//g, "liga remota; pon el archivo en assets/"], [/@import/g, "@import no se permite"], [/<(audio|video|iframe|link|script\s+src)\b/gi, "etiqueta no permitida; sólo <script>"], [/Math\.random|Date\.now|new Date|performance\.now/g, "el video debe salir igual siempre: nada de azar ni reloj"], [/\b(setTimeout|setInterval|requestAnimationFrame|fetch)\s*\(/g, "nada de temporizadores ni red"], [/!important/g, "!important frena las animaciones; quítalo"]]) for (const m of bare.matchAll(re)) bad.push(`film.html:${lineAt(m.index)} «${m[0].slice(0, 60)}»: ${why}`);
// el formato va literal una vez: Studio lo cambia buscando justo esto
const shapes = [...bare.matchAll(/\bformat\(\s*"(?:vertical|square|wide)"\s*\)/g)], anyShape = [...bare.matchAll(/\bformat\s*\(/g)];
if (anyShape.length > shapes.length) bad.push(`film.html:${lineAt(anyShape.find((m) => !shapes.some((q) => q.index === m.index)).index)}: el formato va así, con comillas dobles: format("vertical"), format("square") o format("wide")`);
else if (shapes.length > 1) bad.push(`film.html:${lineAt(shapes[1].index)}: format(...) va una sola vez`);
else if (!shapes.length) bad.push('film.html: falta format("vertical") arriba de las escenas (o "square" o "wide")');
for (const m of bare.matchAll(/assets\/([\w.\-\/ ]+\.\w+)/g)) if (!files.includes(m[1])) bad.push(`film.html:${lineAt(m.index)}: falta assets/${m[1]}`);
const css = [...film.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n"), scripts = [...film.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => ({ code: m[1], line: lineAt(m.index + 8) }));
if (!scripts.length) bad.push("film.html no trae <script>…</script>"); const where = (e) => { const m = String(e.stack || "").match(/film\.html:(\d+)/); return m ? `film.html:${m[1]}` : "film.html"; };
for (const s of scripts) try { s.vm = new vm.Script(s.code, { filename: "film.html", lineOffset: s.line - 1 }); } catch (e) { bad.push(`${where(e)}: error de sintaxis: ${e.message}`); }
if (bad.length) die(bad);

// ---------- 3 · voces (con --check y sin voz todavía, la duración se estima)
const has = (c, a) => !spawnSync(c, a, { stdio: "ignore" }).error; if (!only && !has("ffmpeg", ["-version"])) die("falta ffmpeg en esta caja");
const py = (...a) => { const r = spawnSync("python3", ["tools/audio.py", ...a], { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.error) die("falta python3 en esta caja"); if (r.status) die(/No module named '?numpy/.test(r.stderr) ? "falta numpy en esta caja (apt install python3-numpy)" : r.stderr.trim().split("\n").pop()); return r.stdout; };
const voice = JSON.parse(only ? py("analyze", "--guess") : py("analyze"));
const missing = lines.filter((l) => !voice[l.id]).map((l) => l.id); if (missing.length) die(`falta la voz de: ${missing.join(", ")} (voice/<id>.wav)`);
for (const l of lines) voice[l.id].text = l.text;

// ---------- 4 · las cuentas: se corre el mismo guion, sin pantalla
const data = { voice, files }, box = { FILM_DATA: JSON.parse(JSON.stringify(data)), console }; box.window = box; box.globalThis = box; vm.createContext(box); let f;
try { new vm.Script(read("assets/letters.js"), { filename: "letters.js" }).runInContext(box); new vm.Script(read("assets/engine.js"), { filename: "engine.js" }).runInContext(box); for (const s of scripts) s.vm.runInContext(box, { timeout: 4000 }); f = box.Film.plan(); } catch (e) { die(`${where(e)}: ${e.message}${/is not (a function|defined)/.test(e.message) ? " (mira los nombres en GUIDE.md)" : ""}`); }
if (f.problems.length) die([...f.problems]); f = JSON.parse(JSON.stringify(f));
const notes = [...f.warnings], guessed = Object.keys(voice).filter((k) => voice[k].guess); if (guessed.length) notes.push(`todavía sin voz (duración estimada): ${guessed.join(", ")}`);
for (const l of lines) if (!f.scenes.some((s) => s.voice === l.id)) notes.push(`el renglón "${l.id}" no lo usa ninguna escena: llama igual a su escena o ponle voice: "${l.id}"`); if (f.seconds > 45) notes.push(`dura ${f.seconds} s; un reel de papel va mejor en 15 a 35 s`);
const r1 = (n) => Math.round(n * 10) / 10, SW = f.width, SH = f.height, RES = { vertical: "portrait", square: "square", wide: "landscape" }[f.shape];

// ---------- 5 · index.html. Un solo <script> en el cuerpo: el HyperFrames de la nube junta los scripts en línea al final
// y, si el motor fuera aparte, correría antes que sus datos y el video saldría vacío
const tag = (s) => s.replace(/<\/script/gi, "<\\/script"), html = `<!doctype html>
<html lang="es" data-resolution="${RES}">
<head>
<meta charset="UTF-8" /><meta name="viewport" content="width=${SW}, height=${SH}" />
<script src="assets/gsap.min.js"></script><script src="assets/letters.js"></script>
<style>${read("assets/base.css")}${SW === 1080 && SH === 1920 ? "" : `\nhtml, body, #root, #c { width: ${SW}px; height: ${SH}px; }\n`}${css}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${f.seconds}" data-width="${SW}" data-height="${SH}" data-fps="30"><canvas id="c" width="${SW}" height="${SH}"></canvas></div>
<script>
window.FILM_DATA = ${tag(JSON.stringify({ ...data, shape: f.shape }))};
${tag(read("assets/engine.js"))}${f.resolved.scenes.some((s) => s.g) ? "\n" + tag(read("assets/nik.js")) : ""}
${scripts.map((s) => s.code).join("\n;\n")}
Film.finish();
</script>
</body>
</html>
`;
const resume = `  formato ${f.shape} (${SW}×${SH})\n` + f.scenes.map((s) => `  ${String(r1(s.start)).padStart(5)} s  ${s.id} (${r1(s.next - s.start)} s)`).join("\n"), tail = `${f.seconds} s · ${f.scenes.length} escenas\n${resume}${notes.length ? "\nAVISOS\n" + notes.slice(0, 10).map((n) => "- " + n).join("\n") : ""}`;
if (only) { console.log("Todo en orden. " + tail); process.exit(0); }

// ---------- 6 · audio y ficha: música y efectos salen de la misma línea de tiempo; luego se mezcla la voz
const { synthBed, wav } = await import("./music.mjs");
const bed = synthBed(f.resolved, { mood: f.mood }); writeFileSync(".bed.wav", wav(bed.music)); writeFileSync(".fx.wav", wav(bed.effects));
writeFileSync(".mix.json", JSON.stringify({ seconds: f.seconds, bed: ".bed.wav", fx: ".fx.wav", scenes: f.scenes.map((s) => ({ ...s, from: s.voice ? voice[s.voice].from : 0, speech: s.voice ? voice[s.voice].seconds : 0 })) }));
try { py("mix", ".mix.json"); } finally { rmSync(".mix.json", { force: true }); rmSync(".bed.wav", { force: true }); rmSync(".fx.wav", { force: true }); }
writeFileSync("index.html", html);
writeFileSync("film.json", JSON.stringify({ voices: f.scenes.filter((s) => voice[s.voice]).map((s) => ({ id: s.voice, at: Math.round(s.voiceAt * 100) / 100, end: Math.round((s.voiceAt + voice[s.voice].seconds) * 100) / 100 })), shape: f.shape, shapes: f.shapes, seconds: f.seconds, width: SW, height: SH, marks: f.scenes.map((s) => ({ t: s.start, label: s.label })) }, null, 1));
console.log("Listo. " + tail);

// node tools/build.mjs [scene.json] → index.html (todo en una pieza: motor, letras y fuente). Revisa el candado antes.
import { readFileSync, writeFileSync } from "node:fs";
import { composeHtml, loadScore } from "./compose.mjs";
import { synthBed, wav } from "./audio.mjs";
const root = new URL("..", import.meta.url), read = (p, e = "utf8") => readFileSync(new URL(p, root), e);
const scene = JSON.parse(readFileSync(process.argv[2] || new URL("scene.json", root), "utf8")), S = loadScore(read);
let timing = {}; try { timing = JSON.parse(read("voice/timing.json")); } catch {}
const bad = S.problems(scene, timing); if (bad.length) { console.error(bad.map((b) => "✗ " + b).join("\n")); if (!process.argv.includes("--force")) process.exit(1); }
const full = S.resolve(scene, timing), spoken = full.scenes.filter((s) => s.v).map((s) => [s.t0 + s.lead, s.t0 + s.lead + s.v]);
writeFileSync(new URL("assets/bed.wav", root), wav(synthBed(full, { mood: scene.mood, voice: spoken })));
const audio = [["bed", "assets/bed.wav"], ...(timing.voice ? [["voice", "voice/voice.wav"]] : [])];
const { html, seconds } = composeHtml({ scene, timing, read, score: S, audio }); writeFileSync(new URL("index.html", root), html); console.log(`✓ ${seconds} s`);

// Une motor + escena en un solo HTML. Sin dependencias ni acceso a disco: quien llama entrega `read(ruta, codificación)`.
import vm from "node:vm";
export const ENGINE_FILES = ["assets/letters.js", "score.js", "kit.js", "ghosty.js", "props.js", "engine.js"];
/** score.js corre también en node: mismo cálculo que ve el video. */
export function loadScore(read) { const g = {}; g.globalThis = g; vm.createContext(g); vm.runInContext(read("assets/letters.js") + "\n" + read("score.js"), g); return g.PaperScore; }
const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
export function composeHtml({ scene, timing = {}, read, score, audio = [], images = {}, sheet = null }) {
  const full = score.resolve(scene, timing), seconds = sheet ? 1 : full.seconds, font = Buffer.from(read("assets/Outfit.woff2", null)).toString("base64");
  const tracks = audio.map(([id, src], i) => `<audio id="${id}" src="${src}" data-start="0" data-duration="${seconds}" data-track-index="${i + 1}" data-volume="1"></audio>`).join("\n      ");
  return { seconds, html: `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" />
    <style>@font-face { font-family: "Outfit"; src: url(data:font/woff2;base64,${font}) format("woff2"); font-weight: 100 900; }
      * { margin: 0; padding: 0; box-sizing: border-box; } html, body { width: 1080px; height: 1920px; overflow: hidden; background: #1e1d1c; font-family: "Outfit", sans-serif; }
      #root { position: relative; width: 1080px; height: 1920px; overflow: hidden; } #c { position: absolute; inset: 0; width: 1080px; height: 1920px; }</style>
    <script>${read("assets/gsap.min.js")}</script>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-width="1080" data-height="1920" data-fps="30" data-duration="${seconds}">
      <canvas id="c" width="1080" height="1920"></canvas>
      ${tracks}
    </div>
    <script>window.PAPER_SCENE=${json(scene)};window.PAPER_TIMING=${json(timing)};window.PAPER_IMAGES=${json(images)};${sheet ? `window.PAPER_SHEET=${json(sheet)};` : ""}</script>
${ENGINE_FILES.map((f) => `    <script>${read(f).replace(/<\/script/gi, "<\\/script")}</script>`).join("\n")}
  </body>
</html>
` };
}
/** Momentos que conviene mirar: el arranque y el punto alto de cada escena, y el cierre. */
export function sheetTimes(full, max = 16) { const per = Math.max(1, Math.floor(max / full.scenes.length)), T = []; for (const s of full.scenes) { const d = s.seconds - 0.45; (per === 1 ? [0.75] : per === 2 ? [0.3, 0.85] : [0.15, 0.5, 0.9]).forEach((f) => T.push(+(s.t0 + d * f).toFixed(2))); } return T.slice(0, max); }

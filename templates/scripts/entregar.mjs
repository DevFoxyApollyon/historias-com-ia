// Entrega completa num comando (roda sozinho, bom para deixar em segundo plano):
//   vídeo mudo (GPU pelo ANGLE, 1 aba) + áudio (<Nome>Audio, aac) + junta com o ffmpeg do Remotion + postagem.txt.
// Uso (em templates/):  node scripts/entregar.mjs <Nome> <pasta> [--com-musica | --sem-musica] [--ate=<s>]
//   --ate=3 = prévia só dos primeiros 3 s (testa o caminho inteiro em segundos; sai como <pasta>_previa.mp4).
//   Vídeo feito com o molde: roda o conferir.mjs antes e para se houver ERRO (arquivo faltando, câmera, colisão...).
//   pasta = nome em public/ e em out/ (ex.: back-to-friends). Sem flag: segue o `musica` padrão do <Nome>Audio no Root
//   (música = com música por baixo; games = só narração). Sai em ../out/musica/<pasta>/<pasta>_com_musica.mp4
//   ou ../out/games/<pasta>/<pasta>_sem_musica.mp4 (tipo pela pasta do roteiro; ver _saida.mjs).
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { arquivoDoVideo } from "./_molde.mjs";
import { pastaSaida } from "./_saida.mjs";
import { bundle } from "@remotion/bundler";
import { selectComposition, renderMedia } from "@remotion/renderer";

const [Nome, pasta] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!Nome || !pasta) { console.error("uso: node scripts/entregar.mjs <Nome> <pasta> [--com-musica | --sem-musica]"); process.exit(1); }
const flag = process.argv.includes("--com-musica") ? true : process.argv.includes("--sem-musica") ? false : undefined;

const ate = Number(process.argv.find((a) => a.startsWith("--ate="))?.split("=")[1] ?? 0);
const arqVideo = arquivoDoVideo(Nome);
if (arqVideo && fs.readFileSync(arqVideo, "utf8").includes("fazHistoria")) {
  const c = spawnSync(process.execPath, [path.join("scripts", "conferir.mjs"), Nome], { encoding: "utf8" });
  const linhas = (c.stdout ?? "").split(/\r?\n/).filter((l) => l.startsWith("ERRO"));
  if (c.status !== 0) { console.error("conferir.mjs achou erro, render cancelado:\n" + (linhas.join("\n") || c.stderr)); process.exit(1); }
}
// GPU pelo ANGLE: ~6x mais rápido que o GL por software do padrão (medido 11/12/2026 na RX 580: 4,9 s -> 0,76 s por
// quadro) e a imagem sai igual (diferença média < 1/255). NÃO usar "vulkan": escurece e cria faixas no céu.
// GL=swiftshader volta ao software se a GPU der problema; --abas=N muda as abas (1 é o seguro; 3 ganha só ~7%).
const gl = process.env.GL || "angle", abas = Number(process.argv.find((a) => a.startsWith("--abas="))?.split("=")[1] ?? 1);
const chromiumOptions = { gl }, timeoutInMilliseconds = 120000;
const t0 = Date.now(), min = () => ((Date.now() - t0) / 60000).toFixed(1) + " min";
console.log("empacotando…");
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const video = await selectComposition({ serveUrl, id: Nome, chromiumOptions });
const audio = await selectComposition({ serveUrl, id: `${Nome}Audio`, chromiumOptions });
const musica = flag ?? !!audio.props.musica;
const dir = pastaSaida(pasta, musica);
fs.mkdirSync(dir, { recursive: true });
const mudo = path.join(dir, "_mudo.mp4"), som = path.join(dir, "_audio.aac");
const final = path.join(dir, ate ? `${pasta}_previa.mp4` : `${pasta}_${musica ? "com" : "sem"}_musica.mp4`);
const frameRange = ate ? [0, Math.min(video.durationInFrames - 1, Math.round(ate * video.fps) - 1)] : null;

let ult = -1;
const prog = (nome) => ({ progress }) => { const p = Math.floor(progress * 10); if (p !== ult) { ult = p; console.log(`${nome} ${p * 10}% (${min()})`); } };
await renderMedia({ serveUrl, composition: video, codec: "h264", muted: true, outputLocation: mudo, concurrency: abas, chromiumOptions, timeoutInMilliseconds, frameRange, onProgress: prog("vídeo") });
ult = -1;
await renderMedia({ serveUrl, composition: audio, codec: "aac", outputLocation: som, inputProps: { ...audio.props, musica }, frameRange, onProgress: prog("áudio") });

console.log("juntando…");
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
execFileSync(npx, ["remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", mudo, "-i", som, "-map", "0:v:0", "-map", "1:a:0", "-c", "copy", final], { stdio: "inherit", shell: process.platform === "win32" });
fs.rmSync(mudo, { force: true }); fs.rmSync(som, { force: true });
if (!ate) try { execFileSync(process.execPath, [path.join("scripts", "postagem.mjs"), pasta], { stdio: "inherit" }); } catch { console.log("postagem.txt não gerado (sem roteiro com esse nome?)"); }
console.log(`pronto em ${min()}: ${final}`);

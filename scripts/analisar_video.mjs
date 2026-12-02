// Prepara um vídeo para receber ideias de edição.
// Uso (na raiz do repo): node scripts/analisar_video.mjs <video.mp4> [segundos_entre_quadros=2]
// Saída: edicoes/<nome>/info.json + edicoes/<nome>/quadros/q_<segundo>.jpg
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [video, passoArg = "2"] = process.argv.slice(2);
if (!video || !fs.existsSync(video)) {
  console.error("Uso: node scripts/analisar_video.mjs <video.mp4> [segundos_entre_quadros]");
  process.exit(1);
}
const bin = path.resolve("templates/node_modules/@remotion", process.platform === "win32" ? "compositor-win32-x64-msvc" : `compositor-${process.platform}-${process.arch}`);
const exe = (n) => {
  const p = path.join(bin, process.platform === "win32" ? `${n}.exe` : n);
  return fs.existsSync(p) ? p : n; // cai no ffmpeg do sistema se existir
};
const nome = path.basename(video, path.extname(video)).replace(/[^\w-]+/g, "-").toLowerCase();
const dir = path.resolve("edicoes", nome);
fs.mkdirSync(path.join(dir, "quadros"), { recursive: true });

const probe = JSON.parse(execFileSync(exe("ffprobe"), ["-v", "error", "-show_entries",
  "format=duration,size:stream=codec_type,width,height,r_frame_rate,sample_rate,channels", "-of", "json", video]).toString());
const dur = Number(probe.format.duration);
const v = probe.streams.find((x) => x.codec_type === "video") || {};
const a = probe.streams.find((x) => x.codec_type === "audio");
const info = { arquivo: path.basename(video), duracao_s: +dur.toFixed(2), largura: v.width, altura: v.height, fps: v.r_frame_rate,
  vertical: v.height > v.width, audio: a ? { sample_rate: a.sample_rate, canais: a.channels } : null };
fs.writeFileSync(path.join(dir, "info.json"), JSON.stringify(info, null, 2));

const passo = Number(passoArg);
let n = 0;
for (let t = 0; t < dur; t += passo) {
  const out = path.join(dir, "quadros", `q_${String(Math.round(t * 10) / 10).padStart(5, "0")}.jpg`);
  execFileSync(exe("ffmpeg"), ["-v", "error", "-y", "-ss", String(t), "-i", video, "-frames:v", "1", "-q:v", "4", out]);
  n++;
}
const ideias = path.join(dir, "ideias.md");
if (!fs.existsSync(ideias)) fs.copyFileSync(path.resolve("edicoes/MODELO-ideias.md"), ideias);
console.log(JSON.stringify(info));
console.log(`${n} quadros em ${path.relative(process.cwd(), path.join(dir, "quadros"))}. Ideias: ${path.relative(process.cwd(), ideias)}`);

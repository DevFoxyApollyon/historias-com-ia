// Mede quanto cada jeito de renderizar demora no MESMO trecho (para escolher o mais rápido nesta máquina).
// Uso (em templates/):  node scripts/medir-render.mjs <Composicao> <pasta> [quadroInicial] [quantos]
// Compara: GL por software (padrão do Remotion) x GPU (angle, vulkan), 1 aba x várias abas. Não grava nada no projeto.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { selectComposition, renderMedia } from "@remotion/renderer";

const [comp, pasta, ini = "0", qtd = "30"] = process.argv.slice(2);
if (!comp || !pasta) { console.error("uso: node scripts/medir-render.mjs <Composicao> <pasta> [quadroInicial] [quantos]"); process.exit(1); }
// public só com a pasta do vídeo (não copia os ~230 MB de todos os vídeos)
const pub = fs.mkdtempSync(path.join(os.tmpdir(), "pub-"));
fs.cpSync(path.join("public", pasta), path.join(pub, pasta), { recursive: true });
let t = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: pub });
console.log(`empacotar: ${((Date.now() - t) / 1000).toFixed(0)} s`);
const frameRange = [Number(ini), Number(ini) + Number(qtd) - 1];
const testes = [
  { nome: "software, 1 aba", gl: undefined, c: 1 },
  { nome: "angle (GPU), 1 aba", gl: "angle", c: 1 },
  { nome: "angle (GPU), 3 abas", gl: "angle", c: 3 },
  { nome: "vulkan (GPU), 1 aba", gl: "vulkan", c: 1 },
  { nome: "vulkan (GPU), 3 abas", gl: "vulkan", c: 3 },
  { nome: "vulkan (GPU), 4 abas", gl: "vulkan", c: 4 },
  { nome: "angle-egl (GPU), 3 abas", gl: "angle-egl", c: 3 },
];
const so = process.env.SO; // ex.: SO=angle roda só os testes com esse texto no nome
for (const x of testes.filter((x) => !so || x.nome.includes(so))) {
  const out = path.join(os.tmpdir(), `medir-${Date.now()}.mp4`);
  t = Date.now();
  try {
    const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions: { gl: x.gl } });
    await renderMedia({ serveUrl, composition, codec: "h264", muted: true, outputLocation: out, concurrency: x.c, frameRange,
      chromiumOptions: { gl: x.gl }, timeoutInMilliseconds: 120000 });
    const s = (Date.now() - t) / 1000;
    console.log(`${x.nome.padEnd(24)} ${s.toFixed(1)} s  (${(s / Number(qtd)).toFixed(2)} s/quadro)`);
  } catch (e) { console.log(`${x.nome.padEnd(24)} falhou: ${String(e.message).split("\n")[0].slice(0, 120)}`); }
  fs.rmSync(out, { force: true });
}
fs.rmSync(pub, { recursive: true, force: true });

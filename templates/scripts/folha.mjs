// Folha de conferência: renderiza vários quadros de uma composição e junta numa imagem só (barato de conferir).
// Uso (em templates/):  node scripts/folha.mjs <Composicao> <tempos...> [--quadros] [--com-texto] [--colunas=4]
//   tempos em segundos (ex.: 1.5 8 24.2); com --quadros, em quadros. Sem tempos: 8 quadros espalhados. Sai em ../out/_folhas/<Composicao>.png (fora do git).
//   Escala 0,2 por quadro (--escala=0.3 para mais detalhe). --rosto = close em HD só da parte de cima do quadro
//   (escala 0,45, corte 8%-58%: cabeça e etiqueta); --corte=0.1,0.6 escolhe outro recorte.
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { selectComposition, renderStill } from "@remotion/renderer";

const args = process.argv.slice(2);
const comp = args.find((a) => !a.startsWith("--") && !/^\d/.test(a));
if (!comp) { console.error("uso: node scripts/folha.mjs <Composicao> [tempos...] [--quadros] [--com-texto] [--colunas=4]"); process.exit(1); }
const emQuadros = args.includes("--quadros"), comTexto = args.includes("--com-texto");
const colunas = Number(args.find((a) => a.startsWith("--colunas="))?.split("=")[1] ?? 4);
const rosto = args.includes("--rosto");
const escala = Number(args.find((a) => a.startsWith("--escala="))?.split("=")[1] ?? (rosto ? 0.45 : 0.2));
const corte = (args.find((a) => a.startsWith("--corte="))?.split("=")[1]?.split(",").map(Number)) ?? (rosto ? [0.08, 0.58] : [0, 1]);
let tempos = args.filter((a) => /^\d/.test(a)).map(Number);

console.log("empacotando…");
const chromiumOptions = { gl: process.env.GL || "angle" }; // GPU: ~6x mais rápido, imagem igual (ver entregar.mjs)
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const inputProps = comTexto ? {} : { semTexto: true };
const c = await selectComposition({ serveUrl, id: comp, inputProps, chromiumOptions });
const fps = c.fps, n = c.durationInFrames;
let quadros = tempos.length ? tempos.map((x) => Math.min(n - 1, Math.round(emQuadros ? x : x * fps))) : [];
if (!quadros.length) quadros = Array.from({ length: 8 }, (_, i) => Math.round(((i + 0.5) / 8) * (n - 1)));

const tmp = fs.mkdtempSync(path.join("node_modules", ".folha-"));
process.on("exit", () => fs.rmSync(tmp, { recursive: true, force: true }));
const imgs = [];
for (const q of quadros) {
  const arq = path.join(tmp, `${q}.png`);
  await renderStill({ serveUrl, composition: c, frame: q, output: arq, scale: escala, inputProps, chromiumOptions });
  imgs.push("data:image/png;base64," + fs.readFileSync(arq).toString("base64"));
  process.stdout.write(`quadro ${q} ok  `);
}
const rotulos = quadros.map((q) => `${(q / fps).toFixed(1)} s`);
const folhaProps = { imgs, rotulos, colunas: Math.min(colunas, imgs.length), titulo: `${comp} · ${quadros.length} quadros${rosto ? " · rosto" : ""}`, corte };
const folha = await selectComposition({ serveUrl, id: "Folha", inputProps: folhaProps, chromiumOptions });
const saida = path.resolve("..", "out", "_folhas", `${comp}${rosto ? "_rosto" : ""}.png`);
fs.mkdirSync(path.dirname(saida), { recursive: true });
await renderStill({ serveUrl, composition: folha, frame: 0, output: saida, inputProps: folhaProps, chromiumOptions });
console.log(`\nfolha: ${saida}`);

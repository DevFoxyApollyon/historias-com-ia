// Gera public/<pasta>/texto.json (legendas + etiquetas amarelas) sem montar à mão.
// Uso (em templates/):  node scripts/texto.mjs <pasta> [--refrao=<s>,<pausa>]
//   legendas: o "Texto da narração" do roteiro em pedaços de 2-6 palavras, cada um no tempo da primeira palavra em
//   audio/<tipo>/<pasta>/palavras.json. Etiquetas: colunas "tempo" e "etiqueta" da tabela "## Cenas" do roteiro (tempo do vídeo).
//   --refrao=52.3,7.5: a narração para em 52,3 s e volta 7,5 s depois (os mesmos split e pausa do <Som>).
import fs from "node:fs";
import path from "node:path";
import { roteiroDe, palavrasDe, blocoDo, legendas, tabelaCenas } from "./_roteiro.mjs";

const pasta = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!pasta) { console.error("uso: node scripts/texto.mjs <pasta> [--refrao=<s>,<pausa>]"); process.exit(1); }
const [split, pausa = 0] = (process.argv.find((a) => a.startsWith("--refrao="))?.split("=")[1] ?? "").split(",").filter(Boolean).map(Number);
const rot = roteiroDe(pasta), pal = palavrasDe(pasta);
if (!rot) { console.error(`sem roteiro roteiros/*/${pasta}.md`); process.exit(1); }
if (!pal) { console.error(`sem audio/*/${pasta}/palavras.json (rode scripts/narrar.mjs ${pasta})`); process.exit(1); }
const texto = blocoDo(rot.md, "Texto da narra");
if (!texto) { console.error('o roteiro não tem o bloco "## Texto da narração"'); process.exit(1); }

const nt = (t) => (split === undefined || t < split ? t : t + pausa), r2 = (x) => Math.round(x * 100) / 100;
const subs = legendas(texto, pal).map(([t, s]) => [r2(nt(t)), s]);
// legenda vazia = nada na tela: sem isto, a última frase ficaria parada durante o refrão sozinho e a música do fim
const antes = split === undefined ? [] : pal.filter((w) => w[0] < split);
if (antes.length) subs.push([r2(Math.min(split, antes.at(-1)[1] + 0.4)), ""]);
subs.push([r2(nt(pal.at(-1)[1]) + 0.5), ""]);
subs.sort((a, b) => a[0] - b[0]);
const labels = tabelaCenas(rot.md).map((c) => {
  const col = (n) => c[Object.keys(c).find((k) => k.startsWith(n))] ?? "", [a, b] = (col("tempo").match(/[\d.,]+/g) ?? []).map((x) => Number(x.replace(",", ".")));
  return [a, b, col("etiqueta").replace(/[*`]/g, "")];
}).filter(([a, b, e]) => e && b > a);
const saida = path.join("public", pasta, "texto.json");
fs.mkdirSync(path.dirname(saida), { recursive: true });
if (fs.existsSync(saida)) fs.copyFileSync(saida, saida.replace(/\.json$/, "_antigo.json"));
fs.writeFileSync(saida, JSON.stringify({ labels, subs }, null, 1));
console.log(`${saida}: ${subs.length} legendas, ${labels.length} etiquetas.`);

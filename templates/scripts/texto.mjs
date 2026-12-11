// Gera public/<pasta>/texto.json (legendas + etiquetas amarelas) sem o Claude montar à mão.
// Uso (em templates/):  node scripts/texto.mjs <Nome>
//   legendas: o "Texto da narração" do roteiro em pedaços de 2-6 palavras (quebra em . ! ? , ; :), cada um no tempo da
//   primeira palavra no audio/<tipo>/<pasta>/palavras.json (alinhado mesmo se a transcrição errou um nome), já no tempo
//   do vídeo (pulando o buraco do refrão). Etiquetas: o campo `etiqueta` de cada cena do molde, do início ao fim da cena.
//   Mostra no fim só um resumo curto (não precisa abrir o JSON).
import fs from "node:fs";
import path from "node:path";
import { carregaMolde, roteiroDe, palavrasDe, blocoDo, legendas } from "./_molde.mjs";

const Nome = process.argv[2];
if (!Nome) { console.error("uso: node scripts/texto.mjs <Nome>"); process.exit(1); }
const M = await carregaMolde(Nome);
const H = Object.values(M.HISTORIAS)[0];
if (!H) { console.error("o vídeo não usa o molde (fazHistoria)."); process.exit(1); }
const S = H.spec, rot = roteiroDe(S.pasta), pal = palavrasDe(S.pasta);
if (!rot) { console.error(`sem roteiro roteiros/*/${S.pasta}.md`); process.exit(1); }
if (!pal) { console.error(`sem audio/*/${S.pasta}/palavras.json (rode scripts/narrar.mjs ${S.pasta})`); process.exit(1); }
const texto = blocoDo(rot.md, "Texto da narra");
if (!texto) { console.error("o roteiro não tem o bloco \"## Texto da narração\""); process.exit(1); }

const r2 = (x) => Math.round(x * 100) / 100;
const subs = legendas(texto, pal).map(([t, s]) => [r2(H.nt(t)), s]);
// a legenda fica na tela até a próxima: sem isto, a última frase antes do refrão e a última do vídeo ficam paradas
// durante o refrão sozinho e a música do fim. Legenda vazia = nada na tela.
const split = S.narracao.split, antes = split === undefined ? [] : pal.filter((w) => w[0] < split);
if (antes.length) subs.push([r2(Math.min(split, antes.at(-1)[1] + 0.4)), ""]);
subs.push([r2(H.nt(pal.at(-1)[1]) + 0.5), ""]);
subs.sort((a, b) => a[0] - b[0]);
const total = H.FRAMES / 30;
const labels = S.cenas.map((c, i) => [r2(H.inicio[i]), r2(i + 1 < S.cenas.length ? H.inicio[i + 1] : total), c.etiqueta]).filter((x) => x[2]);
const saida = path.join("public", S.pasta, "texto.json");
fs.mkdirSync(path.dirname(saida), { recursive: true });
if (fs.existsSync(saida)) fs.copyFileSync(saida, saida.replace(/\.json$/, "_antigo.json"));
fs.writeFileSync(saida, JSON.stringify({ labels, subs }, null, 1));
const palavrasPorLegenda = subs.filter((s) => s[1]).map((s) => s[1].split(/\s+/).length);
console.log(`${saida}: ${subs.length} legendas (${Math.min(...palavrasPorLegenda)}-${Math.max(...palavrasPorLegenda)} palavras), ${labels.length} etiquetas.`);
const semEtiqueta = S.cenas.filter((c) => !c.etiqueta && c.a !== "refrao").length;
if (semEtiqueta) console.log(`aviso: ${semEtiqueta} cena(s) sem etiqueta (fora o refrão).`);

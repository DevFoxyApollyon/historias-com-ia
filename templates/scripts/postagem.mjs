// Monta a "página" do vídeo: out/<musica|games>/<nome>/postagem.txt com Título, Descrição e Hashtags prontos para copiar.
// Lê os blocos de código do roteiro (roteiros/<tipo>/<nome>.md): "## Título", "## Descrição", "## Hashtags".
// Sem bloco de Título, usa o título da primeira linha do roteiro (# ...).
// Uso (em templates/): node scripts/postagem.mjs <nome>   |   sem nome: faz para todo roteiro que já tem pasta em out/musica ou out/games
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { pastaSaida } from "./_saida.mjs";

const raiz = join(process.cwd(), "..");
const pastaRot = join(raiz, "roteiros");
const roteiros = readdirSync(pastaRot, { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(pastaRot, d.name)).filter((f) => f.endsWith(".md")).map((f) => join(pastaRot, d.name, f)));
const doNome = (n) => roteiros.find((f) => basename(f) === `${n}.md`);

// conteúdo do primeiro bloco de código depois do cabeçalho "## <titulo>"
const bloco = (md, titulo) => {
  const linhas = md.split(/\r?\n/);
  const i = linhas.findIndex((l) => new RegExp(`^##\\s*${titulo}`, "i").test(l));
  if (i < 0) return "";
  const ini = linhas.findIndex((l, k) => k > i && l.startsWith("```"));
  if (ini < 0 || linhas.slice(i + 1, ini).some((l) => l.startsWith("## "))) return "";
  const fim = linhas.findIndex((l, k) => k > ini && l.startsWith("```"));
  return linhas.slice(ini + 1, fim < 0 ? undefined : fim).join("\n").trim();
};

const faz = (nome) => {
  const rot = doNome(nome);
  if (!rot) { console.error(`sem roteiro para "${nome}" em roteiros/*/`); return; }
  const md = readFileSync(rot, "utf8");
  const titulo = bloco(md, "T[ií]tulo") || (md.match(/^#\s+(.+)$/m)?.[1] ?? nome).trim();
  const descricao = bloco(md, "Descri[cç][aã]o");
  const hashtags = bloco(md, "Hashtags");
  const out = pastaSaida(nome);
  mkdirSync(out, { recursive: true });
  const txt = `TÍTULO\n${titulo}\n\nDESCRIÇÃO\n${descricao}\n\nHASHTAGS\n${hashtags}\n\nPRONTO PARA COLAR\n${titulo}\n\n${descricao}\n\n${hashtags}\n`;
  writeFileSync(join(out, "postagem.txt"), txt);
  console.log(relative(raiz, join(out, "postagem.txt")).replaceAll("\\", "/"));
  if (!descricao || !hashtags) console.warn(`  atenção: faltou ${!descricao ? "Descrição " : ""}${!hashtags ? "Hashtags" : ""} no roteiro`);
};

const nome = process.argv[2];
if (nome) faz(nome);
else roteiros.map((f) => basename(f, ".md")).filter((n) => existsSync(pastaSaida(n))).forEach(faz);

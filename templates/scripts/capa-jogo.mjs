// Baixa a imagem do jogo (a capa da caixa, da página do jogo na Wikipédia em inglês) para a capa de games (Still "CapaGame").
// Uso (em templates/): node scripts/capa-jogo.mjs <nome> "<página do jogo na Wikipédia>"
// Ex.: node scripts/capa-jogo.mjs resident-evil-4 "Resident Evil 4"
// Grava public/<nome>/jogo.<ext> e põe "jogo" (e "titulo", se faltar) no public/<nome>/capa.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [nome, pagina] = process.argv.slice(2);
if (!nome || !pagina) {
  console.error('uso: node scripts/capa-jogo.mjs <nome> "<página do jogo na Wikipédia>"');
  process.exit(1);
}
const API = "https://en.wikipedia.org/w/api.php";
const UA = { "User-Agent": "historias-com-ia-capa/1.0" };
const api = async (q) => (await fetch(`${API}?${new URLSearchParams({ format: "json", formatversion: "2", ...q })}`, { headers: UA })).json();

// 1) o campo "image" da caixa de informações do artigo
const rev = await api({ action: "query", titles: pagina, prop: "revisions", rvprop: "content", rvsection: "0", rvslots: "main", redirects: "1" });
const pag = rev.query?.pages?.[0];
const texto = pag?.revisions?.[0]?.slots?.main?.content ?? "";
const arq = texto.match(/\|\s*image\s*=\s*(?:\[\[)?(?:File:|Image:)?([^|\]\n]+?\.(?:jpe?g|png|webp))/i)?.[1]?.trim();
if (!arq) { console.error(`não achei imagem na caixa do artigo "${pag?.title ?? pagina}"`); process.exit(1); }

// 2) endereço do arquivo
const info = await api({ action: "query", titles: `File:${arq}`, prop: "imageinfo", iiprop: "url" });
const url = info.query?.pages?.[0]?.imageinfo?.[0]?.url;
if (!url) { console.error("sem endereço para", arq); process.exit(1); }
const ext = arq.split(".").pop().toLowerCase().replace("jpeg", "jpg");
const res = await fetch(url, { headers: UA });
if (!res.ok) { console.error("falhou o download:", res.status); process.exit(1); }

const pasta = join(process.cwd(), "public", nome);
mkdirSync(pasta, { recursive: true });
writeFileSync(join(pasta, `jogo.${ext}`), Buffer.from(await res.arrayBuffer()));
const cj = join(pasta, "capa.json");
const capa = existsSync(cj) ? JSON.parse(readFileSync(cj, "utf8")) : {};
capa.jogo = `${nome}/jogo.${ext}`;
capa.titulo ??= pag.title;
writeFileSync(cj, JSON.stringify(capa, null, 2) + "\n");
console.log(`imagem: public/${nome}/jogo.${ext} (${arq})  |  capa.json atualizado`);

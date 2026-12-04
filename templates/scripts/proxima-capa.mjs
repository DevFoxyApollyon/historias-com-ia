// Sugere o estilo da próxima capa sem repetir os últimos 3 vídeos.
// Lê public/*/capa.json (campo "estilo"), ordena pela data do arquivo e escolhe um estilo ainda não usado recentemente.
// Uso (em templates/): node scripts/proxima-capa.mjs
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const ESTILOS = ["player", "playerClaro", "vinil", "cassete", "polaroid", "bloqueio", "letreiro", "caderno", "adesivo"];
const pub = join(process.cwd(), "public");
const usadas = existsSync(pub) ? readdirSync(pub)
  .map((d) => join(pub, d, "capa.json")).filter((f) => existsSync(f))
  .map((f) => { let e = "player"; try { e = JSON.parse(readFileSync(f, "utf8")).estilo ?? "player"; } catch {} return { f, e, t: statSync(f).mtimeMs }; })
  .sort((a, b) => b.t - a.t) : [];
const recentes = usadas.slice(0, 3).map((u) => u.e);
const livres = ESTILOS.filter((e) => !recentes.includes(e));
// o que foi menos usado no total vem primeiro
const conta = (e) => usadas.filter((u) => u.e === e).length;
livres.sort((a, b) => conta(a) - conta(b));
console.log("últimas capas:", recentes.join(", ") || "(nenhuma)");
console.log("use agora:", livres[0], " | outras livres:", livres.slice(1).join(", "));

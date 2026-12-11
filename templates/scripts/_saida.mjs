// Pasta de saída de um vídeo em out/ (fora do git):
//   roteiros/musica/<nome>.md            -> out/musica/<nome>
//   roteiros/games|curiosidade/<nome>.md -> out/games/<nome>
// Sem roteiro: usa `musica` (true = música, false = games); sem nada, cai em out/<nome>.
// Rode os scripts de dentro de templates/ (a raiz do projeto é "..").
import { existsSync } from "node:fs";
import path from "node:path";

export const raiz = path.resolve("..");

export const tipoDe = (nome, musica) => {
  const r = (t) => existsSync(path.join(raiz, "roteiros", t, `${nome}.md`));
  if (r("musica")) return "musica";
  if (r("games") || r("curiosidade")) return "games";
  return musica === undefined ? "" : musica ? "musica" : "games";
};

export const pastaSaida = (nome, musica) => path.join(raiz, "out", tipoDe(nome, musica), nome);

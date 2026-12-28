// Pasta de entrega de um vídeo em videos/ (fora do git; desde 28/12/2026, os vídeos antigos podem estar em out/):
//   roteiros/musica/<nome>.md            -> videos/musica/<nome>
//   roteiros/games|curiosidade/<nome>.md -> videos/games/<nome>
//   roteiros/terror/<nome>.md            -> videos/terror/<nome>   (categoria nova, 26/12/2026)
// Sem roteiro: usa `musica` (true = música, false = games); sem nada, cai em out/<nome>. Prévia vai sempre para out/.
// Rode os scripts de dentro de templates/ (a raiz do projeto é "..").
import { existsSync } from "node:fs";
import path from "node:path";

export const raiz = path.resolve("..");

export const tipoDe = (nome, musica) => {
  const r = (t) => existsSync(path.join(raiz, "roteiros", t, `${nome}.md`));
  if (r("musica")) return "musica";
  if (r("games") || r("curiosidade")) return "games";
  if (r("terror")) return "terror";
  return musica === undefined ? "" : musica ? "musica" : "games";
};

export const pastaSaida = (nome, musica, previa = false) => {
  const tipo = tipoDe(nome, musica);
  return path.join(raiz, tipo && !previa ? "videos" : "out", tipo, nome);
};

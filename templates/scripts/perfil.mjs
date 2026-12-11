// Renderiza a identidade visual das contas (src/videos/perfil/Perfil.tsx) em ../out/perfil/ (fora do git):
//   perfil_musica.png e perfil_games.png (1080x1080), destaque_<nome>.png (1080x1920), banner_youtube.png (2560x1440).
// Uso (em templates/):  node scripts/perfil.mjs
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { selectComposition, renderStill } from "@remotion/renderer";

const saida = path.resolve("..", "out", "perfil");
fs.mkdirSync(saida, { recursive: true });
const chromiumOptions = { gl: process.env.GL || "angle" };
const vazio = fs.mkdtempSync(path.join("node_modules", ".perfil-pub-")); // as imagens não usam public/
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve(vazio) });
const { DESTAQUES } = { DESTAQUES: ["pedidos", "casal", "sad", "amizade", "bastidores"].map((nome) => ({ nome })) };
const lista = [
  ["PerfilMusica", "perfil_musica.png", {}],
  ["PerfilGames", "perfil_games.png", {}],
  ["BannerYouTube", "banner_youtube.png", {}],
  ...DESTAQUES.map((d, i) => ["Destaque", `destaque_${d.nome}.png`, { i }]),
];
for (const [id, arq, inputProps] of lista) {
  const composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions });
  await renderStill({ serveUrl, composition, frame: 0, output: path.join(saida, arq), inputProps, chromiumOptions });
  console.log("ok", arq);
}
fs.rmSync(vazio, { recursive: true, force: true });

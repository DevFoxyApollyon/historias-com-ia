// Cria um vídeo novo a partir do molde (comum/Historia.tsx) e registra as duas composições no Root.
// Uso (em templates/):  node scripts/novo-video.mjs <pasta> <Nome> [musica|games]
//   pasta = nome em public/ (ex.: back-to-friends), Nome = id da composição (ex.: BackToFriends)
// Se já existe o roteiro (roteiros/*/<pasta>.md) com a tabela "## Cenas", as cenas saem dela (rascunho: cenário,
// etiqueta, quem, expressões e mãos entre crases, plano -> câmera, transição, banner, refrão, efeitos), com os tempos
// encaixados na narração real (audio/*/<pasta>/palavras.json). Sem roteiro: um exemplo de 2-3 cenas.
// Depois: ajuste as cenas em src/videos/<nome>/<Nome>.tsx, rode node scripts/texto.mjs <Nome> e node scripts/conferir.mjs <Nome>.
import fs from "node:fs";
import path from "node:path";
import { carregaMolde, roteiroDe, palavrasDe, blocoDo } from "./_molde.mjs";
import { cenasDoRoteiro } from "./_cenas.mjs";

const [pasta, Nome, tipo = "musica"] = process.argv.slice(2);
if (!pasta || !Nome || !/^[A-Z][A-Za-z0-9]*$/.test(Nome)) {
  console.error("uso: node scripts/novo-video.mjs <pasta> <Nome> [musica|games]   (Nome em PascalCase)");
  process.exit(1);
}
const rot = roteiroDe(pasta);
const games = process.argv[4] ? tipo === "games" : rot ? rot.tipo === "games" : tipo === "games";
const dir = path.join("src", "videos", Nome.toLowerCase());
const arq = path.join(dir, `${Nome}.tsx`);
if (fs.existsSync(arq)) { console.error(`já existe: ${arq}`); process.exit(1); }
const K = Nome.toUpperCase();

const modelo = `// "${Nome}": <uma linha da história>. Roteiro: roteiros/${games ? "games" : "musica"}/${pasta}.md (fora do git).
// Tempos em segundos da NARRAÇÃO (palavras.json). Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs ${Nome}
import { fazHistoria } from "../comum/Historia";
import { GAROTO${games ? "" : ", GAROTA"} } from "../comum/toon";

const H = fazHistoria({
  pasta: "${pasta}",
  credito: "${games ? "JOGO / ESTÚDIO" : "ARTISTA / MÚSICA"}",
  narracao: { fim: 30${games ? "" : ", split: 24, pausa: 5"} },
  fimExtra: ${games ? 1.8 : 4},
  banner: { t: 6, titulo: "${games ? "Jogo" : "Música"}", subtitulo: "${games ? "Estúdio" : "Artista"}", detalhe: "${games ? "Plataforma (ano)" : "Álbum (ano)"}", ${games ? 'tipo: "games", imagem: "' + pasta + '/jogo.jpg", capitulo: 1, progresso: 0.3' : 'imagem: "' + pasta + '/banner.png", cor: "#c85a5a"'} },
${games ? "" : `  abertura: { titulo: "MÚSICA", artista: "Artista", ate: 2.4 },
  pergunta: { texto: "VOCÊ JÁ ...? SIM OU NÃO" },
`}  efeitos: { impactos: [10, 20], fundos: [{ de: 12, ate: 13.5, simbolo: "?" }] },
  cenas: [
    { a: 0, nome: "quarto", canto: "topoDir",
      elenco: [{ quem: GAROTO, seed: 3, lugar: "centro", dz: 0.5, expr: [[0, "olhaBaixo"], [1.4, "pensativo"]], maos: [[0, "bolso"], [3, "peito"]] }],
      cam: { mira: "centro", dz: 0.5, dist: 3.0, lado: -0.3 } },
    { a: 8, nome: "ruaNoite", trans: "folha",
      elenco: [{ quem: GAROTO, seed: 3, lugar: "meio", dz: -3.2, anda: { vel: 0.55, dir: "vem" }, expr: [[0, "olhaLado"], [3, "pensativo"]], maos: "bolso" }],
      cam: { segue: 0, dist: 3.4, lado: 0.25, h: 1.3, alvoH: 0.9, fov: 42 } },
${games ? "" : `    { a: "refrao", nome: "telhadoEstrelas", trans: "pincel", cor: "#1a1428",
      elenco: [{ quem: GAROTO, seed: 3, lugar: "telhado", ouvindo: 92, expr: [[0, "smile_closed"], [2, "feliz"]], maos: [[0, "orelha"], [2.5, null]] }],
      cam: { mira: "telhado", dist: 2.6, fov: 38 } },
`}  ],
});
export const ${Nome} = H.Video, ${Nome}Audio = H.Audio, ${K}_FRAMES = H.FRAMES;
`;
let texto = modelo;
if (rot) {
  const M = await carregaMolde();
  const R = cenasDoRoteiro(rot.md, { games, pal: palavrasDe(pasta), M });
  if (R) {
    const credito = (rot.md.match(/Cr[ée]dito no canto[^:]*:\*\*\s*(.+)/) ?? [])[1]?.trim() ?? (games ? "JOGO / ESTÚDIO" : "ARTISTA / MÚSICA");
    const pergunta = blocoDo(rot.md, "Descri").split(/\r?\n/).find((l) => l.includes("?"))?.replace(/[^\p{L}\p{N}?! ,.]/gu, "").trim().toUpperCase();
    const B = R.banner ?? { t: 6, titulo: games ? "Jogo" : "Música", subtitulo: games ? "Estúdio" : "Artista", detalhe: "" };
    const q = (x) => JSON.stringify(x ?? "");
    texto = `// "${Nome}": rascunho gerado da tabela de cenas de ${path.basename(rot.arquivo)} (fora do git). Ajuste o que estiver errado.
// Tempos em segundos da NARRAÇÃO. Molde: comum/Historia.tsx. Depois: node scripts/texto.mjs ${Nome} e node scripts/conferir.mjs ${Nome}
import { fazHistoria } from "../comum/Historia";
import { GAROTO${games ? "" : ", GAROTA"} } from "../comum/toon";

const H = fazHistoria({
  pasta: "${pasta}",
  credito: ${q(credito)},
  narracao: { fim: ${R.fim}${R.split !== undefined ? `, split: ${R.split}, pausa: ${R.pausa}` : ""} }, // conferir split no palavras.json
  fimExtra: ${games ? 1.8 : 4},
  banner: { t: ${B.t}, titulo: ${q(B.titulo)}, subtitulo: ${q(B.subtitulo)}, detalhe: ${q(B.detalhe)}, ${games ? `tipo: "games", imagem: "${pasta}/jogo.jpg", capitulo: 1, progresso: 0.3` : `imagem: "${pasta}/banner.png", cor: "#c85a5a"`} },
${games ? "" : `  abertura: { titulo: ${q((B.titulo ?? "").toUpperCase())}, artista: ${q(B.subtitulo)}, ate: 2.4 },
  pergunta: { texto: ${q(pergunta || "VOCÊ JÁ ...? SIM OU NÃO")} },
`}  efeitos: { impactos: ${JSON.stringify(R.efeitos.impactos)}, fundos: ${JSON.stringify(R.efeitos.fundos).replace(/"(\w+)":/g, "$1: ")} }, // conferir
  cenas: [
${R.cenas}
  ],
});
export const ${Nome} = H.Video, ${Nome}Audio = H.Audio, ${K}_FRAMES = H.FRAMES;
`;
  }
}
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(arq, texto);

// registra no Root (import + vídeo + áudio), sem mexer no resto do arquivo
const root = path.join("src", "Root.tsx");
let r = fs.readFileSync(root, "utf8");
const nl = r.includes("\r\n") ? "\r\n" : "\n";
const imp = `import { ${Nome}, ${Nome}Audio, ${K}_FRAMES } from "./videos/${Nome.toLowerCase()}/${Nome}";`;
if (!r.includes(imp)) {
  const ultimoImport = r.lastIndexOf(`${nl}import `);
  const fimLinha = r.indexOf(nl, ultimoImport + nl.length);
  r = r.slice(0, fimLinha) + nl + imp + r.slice(fimLinha);
  const comp = `    <Composition id="${Nome}" component={${Nome}} durationInFrames={${K}_FRAMES} fps={30} width={1080} height={1920} />${nl}` +
    `    <Composition id="${Nome}Audio" component={${Nome}Audio} durationInFrames={${K}_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: ${!games}, musicStart: 0, musicFile: "musica.mp3" }} />${nl}`;
  const antes = r.indexOf("    <Composition id=\"Elenco\"");
  r = antes > 0 ? r.slice(0, antes) + comp + r.slice(antes) : r;
  fs.writeFileSync(root, r);
}
console.log(`criado ${arq} e registrado no Root (${Nome}, ${Nome}Audio).`);
console.log(`áudios em public/${pasta}/ (narracao.mp3, musica.mp3), texto em public/${pasta}/texto.json.`);

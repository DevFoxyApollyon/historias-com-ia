// "MoldeExemplo": <uma linha da história>. Roteiro: roteiros/musica/molde-exemplo.md (fora do git).
// Tempos em segundos da NARRAÇÃO (palavras.json). Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs MoldeExemplo
import { fazHistoria } from "../comum/Historia";
import { GAROTO, GAROTA } from "../comum/toon";

const H = fazHistoria({
  pasta: "molde-exemplo",
  credito: "ARTISTA / MÚSICA",
  narracao: { fim: 30, split: 24, pausa: 5 },
  fimExtra: 4,
  banner: { t: 6, titulo: "Música", subtitulo: "Artista", detalhe: "Álbum (ano)", imagem: "molde-exemplo/banner.png", cor: "#c85a5a" },
  abertura: { titulo: "MÚSICA", artista: "Artista", ate: 2.4 },
  pergunta: { texto: "VOCÊ JÁ ...? SIM OU NÃO" },
  efeitos: { impactos: [10, 20], fundos: [{ de: 12, ate: 13.5, simbolo: "?" }] },
  cenas: [
    { a: 0, nome: "quarto", canto: "topoDir",
      elenco: [{ quem: GAROTO, seed: 3, lugar: "centro", dz: 0.5, expr: [[0, "olhaBaixo"], [1.4, "pensativo"]], maos: [[0, "bolso"], [3, "peito"]] }],
      cam: { mira: "centro", dz: 0.5, dist: 3.0, lado: -0.3 } },
    { a: 8, nome: "ruaNoite", trans: "folha",
      elenco: [{ quem: GAROTO, seed: 3, lugar: "meio", dz: -3.2, anda: { vel: 0.55, dir: "vem" }, expr: [[0, "olhaLado"], [3, "pensativo"]], maos: "bolso" }],
      cam: { segue: 0, dist: 3.4, lado: 0.25, h: 1.3, alvoH: 0.9, fov: 42 } },
    { a: "refrao", nome: "telhadoEstrelas", trans: "pincel", cor: "#1a1428",
      elenco: [{ quem: GAROTO, seed: 3, lugar: "telhado", ouvindo: 92, expr: [[0, "smile_closed"], [2, "feliz"]], maos: [[0, "orelha"], [2.5, null]] }],
      cam: { mira: "telhado", dist: 2.6, fov: 38 } },
  ],
});
export const MoldeExemplo = H.Video, MoldeExemploAudio = H.Audio, MOLDEEXEMPLO_FRAMES = H.FRAMES;

import React from "react";
import { AbsoluteFill, Img, Sequence, staticFile } from "remotion";
import { TituloCapa } from "./TituloCapa";
import { Banner } from "../comum/Banner";

// Capa do Short (YouTube/TikTok) de games: quadro do nosso vídeo em tela cheia, uma legenda curta e o card
// "JOGANDO AGORA" do banner parado embaixo, com a capa original do jogo no quadrado (jogo.jpg, ver CLAUDE.md).
export type CapaShortProps = {
  fundo: string; // quadro do próprio vídeo sem legenda (public/<nome>/capa.jpg)
  jogo: string; // capa original do jogo (public/<nome>/jogo.jpg)
  titulo: string;
  detalhe: string; // "plataforma · ano"
  legenda?: string; // frase curta acima do card
  capitulo?: number;
  progresso?: number;
  foco?: number; // 0..100, posição horizontal do fundo
  chamada?: string; // título do vídeo no topo da capa, parte branca (ex.: "O pai que ensinou")
  destaque?: string; // final do título em amarelo (ex.: "a não chorar...")
};

export const capaShortPadrao: CapaShortProps = {
  fundo: "resident-evil-6/capa.jpg", jogo: "resident-evil-6/jogo.jpg", titulo: "Resident Evil 6",
  detalhe: "PS3 e Xbox 360 · 2012", legenda: "", capitulo: 6, progresso: 0.6, foco: 50,
};

export const CapaShort: React.FC<CapaShortProps> = ({ fundo, jogo, titulo, detalhe, legenda, capitulo = 1, progresso = 0.5, foco = 50, chamada, destaque }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Img src={staticFile(fundo)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${foco}% 50%` }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.75) 100%)" }} />
    {legenda ? (
      <div style={{ position: "absolute", left: 70, right: 70, bottom: 1920 - 890, color: "#fff", fontSize: 54, lineHeight: 1.15, fontWeight: 900,
        fontFamily: "Inter, 'Segoe UI', Arial, sans-serif", textShadow: "0 3px 0 #000, 0 0 14px rgba(0,0,0,0.9)" }}>{legenda}</div>
    ) : null}
    {/* o banner começa 48 quadros antes: aqui ele já entrou e não sai */}
    <Sequence from={-48} layout="none">
      <Banner titulo={titulo} subtitulo="" detalhe={detalhe} imagem={jogo} tipo="games" capitulo={capitulo}
        progresso={progresso} duracao={100000} topo={1140} />
    </Sequence>
    <TituloCapa chamada={chamada} destaque={destaque} />
  </AbsoluteFill>
);

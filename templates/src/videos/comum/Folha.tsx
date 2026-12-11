// Folha de conferência: vários quadros de um vídeo lado a lado numa imagem só (uma leitura de imagem em vez de várias).
// Usada pelo scripts/folha.mjs; as imagens chegam como data URL nas props.
import React from "react";
import { AbsoluteFill } from "remotion";

/** corte = [topo, base] em fração da altura do quadro (ex.: [0.08, 0.58] = só a parte de cima, onde fica o rosto no close) */
export type FolhaProps = { imgs: string[]; rotulos: string[]; colunas: number; titulo: string; corte?: [number, number] };
export const Folha: React.FC<FolhaProps> = ({ imgs, rotulos, colunas, titulo, corte = [0, 1] }) => (
  <AbsoluteFill style={{ background: "#14121c", padding: 16, fontFamily: "Segoe UI, Arial, sans-serif" }}>
    <div style={{ color: "#ffd84a", fontSize: 30, fontWeight: 900, marginBottom: 10 }}>{titulo}</div>
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas}, 1fr)`, gap: 10 }}>
      {imgs.map((src, i) => (
        <div key={i} style={{ position: "relative" }}>
          <div style={{ width: "100%", aspectRatio: `9 / ${16 * (corte[1] - corte[0])}`, overflow: "hidden", borderRadius: 6 }}>
            <img src={src} style={{ width: "100%", display: "block", transform: `translateY(${-corte[0] * 100}%)` }} />
          </div>
          <div style={{ position: "absolute", left: 6, top: 6, background: "rgba(0,0,0,.75)", color: "#fff", fontSize: 22, fontWeight: 800, padding: "2px 8px", borderRadius: 6 }}>{rotulos[i]}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
/** tamanho da folha: largura fixa, altura pela quantidade de linhas (quadros 9:16) */
export const tamanhoFolha = (n: number, colunas: number, corte: [number, number] = [0, 1]) => {
  const W = colunas <= 4 ? 1200 : 1600, w = (W - 32 - 10 * (colunas - 1)) / colunas, linhas = Math.ceil(n / colunas);
  return { width: W, height: Math.round(70 + linhas * (w * (16 / 9) * (corte[1] - corte[0]) + 10) + 16) };
};

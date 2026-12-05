import React from "react";
import { AbsoluteFill } from "remotion";

// Título do vídeo no topo da capa (padrão do Instagram de música, usuário 05/12/2026):
// letra grossa MAIÚSCULA centralizada, contorno preto grosso; o começo em branco e o final (a frase-chave) em amarelo.
// Ex.: chamada "O pai que ensinou" + destaque "a não chorar..." | chamada "Ele tinha uma palavra pra quando tudo" + destaque "desabava."
// Fica a partir de y≈270: dentro do corte 3:4 da grade do Instagram (y 240..1680), acima das cabeças.
export type TituloCapaProps = { chamada?: string; destaque?: string; top?: number };

const AMARELO = "#ffd21f";

export const TituloCapa: React.FC<TituloCapaProps> = ({ chamada, destaque, top = 270 }) => {
  if (!chamada && !destaque) return null;
  const n = `${chamada ?? ""} ${destaque ?? ""}`.trim().length;
  const fs = n > 46 ? 70 : n > 32 ? 80 : 92; // texto mais longo, letra um pouco menor (2 a 4 linhas)
  const base: React.CSSProperties = {
    fontFamily: "'Arial Black', 'Segoe UI Black', Impact, sans-serif", fontWeight: 900, textTransform: "uppercase",
    WebkitTextStroke: `${Math.round(fs * 0.16)}px #000`, paintOrder: "stroke fill", letterSpacing: 1,
    textShadow: "0 6px 0 #000, 0 10px 18px rgba(0,0,0,0.55)",
  };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* sombra suave no topo para o título ler em qualquer fundo */}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.25) ${Math.round(((top + fs * 4) / 1920) * 100)}%, rgba(0,0,0,0) ${Math.round(((top + fs * 5) / 1920) * 100)}%)` }} />
      <div style={{ position: "absolute", left: 50, right: 50, top, textAlign: "center", lineHeight: 1.04, fontSize: fs, textWrap: "balance" } as React.CSSProperties}>
        {chamada && <span style={{ ...base, color: "#fff" }}>{chamada} </span>}
        {destaque && <span style={{ ...base, color: AMARELO, fontSize: fs * 1.08 }}>{destaque}</span>}
      </div>
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

// Banner (card) que desce no topo do vídeo quando a música/o jogo entra na história.
// Música: titulo = faixa, subtitulo = artista, detalhe = "Álbum (ano)".
// Games:  titulo = jogo,  subtitulo = estúdio,  detalhe = "plataforma (ano)".
// Use dentro de <Sequence from={...} durationInFrames={...}> para marcar a entrada.
export type BannerProps = {
  titulo: string;
  subtitulo: string;
  detalhe?: string;
  imagem?: string; // quadro do próprio vídeo em public/ (nada de capa de álbum nem logo)
  cor?: string; // cor do quadradinho se não houver imagem
  duracao?: number; // em frames; some sozinho no fim
  tipo?: "musica" | "games"; // ícone do canto: nota musical (música) ou controle (games)
};

export const Banner: React.FC<BannerProps> = ({ titulo, subtitulo, detalhe, imagem, cor = "#222", duracao = 120, tipo = "musica" }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame: f, fps, config: { damping: 16, stiffness: 140 } });
  const sai = spring({ frame: f - (duracao - 14), fps, config: { damping: 20, stiffness: 160 } });
  const y = interpolate(entra - sai, [0, 1], [-260, 0]);
  const op = interpolate(entra - sai, [0, 0.4, 1], [0, 1, 1]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute", left: 60, right: 60, top: 150, height: 170,
          transform: `translateY(${y}px)`, opacity: op,
          background: "rgba(255,255,255,0.97)", borderRadius: 34,
          boxShadow: "0 18px 50px rgba(0,0,0,0.35)",
          display: "flex", alignItems: "center", gap: 28, padding: "0 34px",
          fontFamily: "Inter, 'Segoe UI', Arial, sans-serif",
        }}
      >
        <div style={{ width: 112, height: 112, borderRadius: 16, overflow: "hidden", background: cor, flexShrink: 0 }}>
          {imagem ? <Img src={staticFile(imagem)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
        </div>
        <div style={{ flex: 1, minWidth: 0, color: "#111" }}>
          <div style={{ fontSize: 46, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titulo}</div>
          <div style={{ fontSize: 32, fontWeight: 500, color: "#333" }}>{subtitulo}</div>
          {detalhe ? <div style={{ fontSize: 26, color: "#777" }}>{detalhe}</div> : null}
        </div>
        {tipo === "games" ? (
          <svg width="52" height="52" viewBox="0 0 24 24" style={{ alignSelf: "flex-start", marginTop: 22 }}>
            <path d="M7 7h10a5 5 0 0 1 4.9 6l-.7 3.4a2.3 2.3 0 0 1-4 1L15 15.5H9l-2.2 1.9a2.3 2.3 0 0 1-4-1L2.1 13A5 5 0 0 1 7 7z" fill="#111" />
            <path d="M7 9.6v3.2M5.4 11.2h3.2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="16.2" cy="10.4" r="1" fill="#fff" /><circle cx="18" cy="12.2" r="1" fill="#fff" />
          </svg>
        ) : (
          <svg width="44" height="44" viewBox="0 0 24 24" style={{ alignSelf: "flex-start", marginTop: 26 }}>
            <path d="M10 17V6l8-2v11" stroke="#111" strokeWidth="2" fill="none" />
            <circle cx="8" cy="17" r="2.4" fill="#111" />
            <circle cx="16" cy="15" r="2.4" fill="#111" />
          </svg>
        )}
      </div>
    </AbsoluteFill>
  );
};

// Só para conferir o visual no Studio: composição "BannerDemo".
export const BannerDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#1b2440" }}>
    <Banner titulo="End of Beginning" subtitulo="Djo" detalhe="DECIDE (2022)" imagem="capa-exemplo/arte.jpg" />
  </AbsoluteFill>
);

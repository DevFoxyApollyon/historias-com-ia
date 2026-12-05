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
  tipo?: "musica" | "games"; // música: card branco no topo; games: card escuro "JOGANDO AGORA" embaixo
  capitulo?: number; // games: "CAPÍTULO N" no rodapé do card
  progresso?: number; // games: 0..1, quanto da barra laranja fica acesa
  topo?: number; // games: y do card (930 no vídeo, acima da legenda; a capa do Short usa mais embaixo)
};

const LARANJA = "#ff8a1f";

export const Banner: React.FC<BannerProps> = (props) => (props.tipo === "games" ? <BannerGame {...props} /> : <BannerMusica {...props} />);

const BannerMusica: React.FC<BannerProps> = ({ titulo, subtitulo, detalhe, imagem, cor = "#222", duracao = 120, tipo = "musica" }) => {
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

// Games: card escuro arredondado na parte de baixo (acima da legenda, que fica em y=1430).
// Esquerda: quadro do próprio vídeo (nunca capa oficial). Direita: "JOGANDO AGORA", título, "A HISTÓRIA", plataforma.
// Rodapé: barra laranja em segmentos, "CAPÍTULO N" e "PRESS START". Embaixo do card: cruz direcional e botões A/B.
const BannerGame: React.FC<BannerProps> = ({ titulo, detalhe, imagem, cor = "#222", duracao = 120, capitulo = 1, progresso = 0.35, topo = 930 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame: f, fps, config: { damping: 16, stiffness: 140 } });
  const sai = spring({ frame: f - (duracao - 14), fps, config: { damping: 20, stiffness: 160 } });
  const k = entra - sai;
  const y = interpolate(k, [0, 1], [120, 0]);
  const op = interpolate(k, [0, 0.4, 1], [0, 1, 1]);
  const pisca = Math.floor(f / 12) % 2 === 0 ? 1 : 0.35;
  const SEG = 14;
  const acesos = Math.round(SEG * Math.min(1, progresso * interpolate(f, [6, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));
  const fonte = "Inter, 'Segoe UI', Arial, sans-serif";
  const botao = (l: string) => (
    <div style={{ width: 58, height: 58, borderRadius: 29, border: `4px solid ${LARANJA}`, background: "rgba(16,16,22,0.9)",
      color: "#fff", fontSize: 28, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" }}>{l}</div>
  );
  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: fonte }}>
      <div style={{ position: "absolute", left: 56, right: 56, top: topo, transform: `translateY(${y}px)`, opacity: op }}>
        <div style={{ background: "rgba(14,14,20,0.985)", borderRadius: 36, padding: "30px 32px 26px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.55)", border: "2px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", gap: 30, alignItems: "center" }}>
            <div style={{ width: 180, height: 250, borderRadius: 14, overflow: "hidden", background: cor, flexShrink: 0,
              boxShadow: "0 8px 24px rgba(0,0,0,0.6)" }}>
              {imagem ? <Img src={staticFile(imagem)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, color: LARANJA, fontSize: 26, fontWeight: 800, letterSpacing: 3 }}>
                <svg width="34" height="34" viewBox="0 0 24 24">
                  <path d="M7 7h10a5 5 0 0 1 4.9 6l-.7 3.4a2.3 2.3 0 0 1-4 1L15 15.5H9l-2.2 1.9a2.3 2.3 0 0 1-4-1L2.1 13A5 5 0 0 1 7 7z" fill={LARANJA} />
                  <path d="M7 9.6v3.2M5.4 11.2h3.2" stroke="#111" strokeWidth="1.5" strokeLinecap="round" />
                  <circle cx="16.2" cy="10.4" r="1" fill="#111" /><circle cx="18" cy="12.2" r="1" fill="#111" />
                </svg>
                JOGANDO AGORA
              </div>
              <div style={{ color: "#fff", fontSize: 64, fontWeight: 900, lineHeight: 1.02, marginTop: 8, textTransform: "uppercase" }}>{titulo}</div>
              <div style={{ color: LARANJA, fontSize: 30, fontWeight: 800, letterSpacing: 4, marginTop: 8 }}>A HISTÓRIA</div>
              {detalhe ? (
                <div style={{ display: "inline-block", marginTop: 12, padding: "6px 18px", borderRadius: 20,
                  background: "rgba(255,255,255,0.12)", color: "#fff", fontSize: 26, fontWeight: 800 }}>{detalhe}</div>
              ) : null}
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 26 }}>
            {Array.from({ length: SEG }, (_, i) => (
              <div key={i} style={{ flex: 1, height: 14, borderRadius: 4, background: i < acesos ? LARANJA : "rgba(255,255,255,0.12)" }} />
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 24, fontWeight: 800, letterSpacing: 3 }}>
            <span style={{ color: "#fff" }}>CAPÍTULO {capitulo}</span>
            <span style={{ color: LARANJA, opacity: pisca }}>▶ PRESS START</span>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "22px 40px 0" }}>
          <svg width="74" height="74" viewBox="0 0 24 24">
            <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill="rgba(16,16,22,0.9)" stroke={LARANJA} strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          <div style={{ display: "flex", gap: 18 }}>{botao("B")}{botao("A")}</div>
        </div>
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

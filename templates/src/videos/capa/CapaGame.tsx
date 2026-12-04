import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";

// Capa (thumbnail) das histórias de GAMES, estilo "tela de título": a arte do próprio vídeo em tela cheia,
// o nome do jogo grande, "A HISTÓRIA" embaixo, um selo com plataforma e ano e um "PRESS START".
// Nada de logo nem arte oficial: o título é texto nosso e a arte é um quadro do vídeo sem legenda.
// Render: npx remotion still src/index.ts CapaGame ../out/<nome>/capa.png --props=public/<nome>/capa.json
export type CapaGameProps = {
  imagem: string; // quadro do vídeo em public/, ex.: "resident-evil-4/capa.jpg"
  titulo: string; // nome do jogo, ex.: "Resident Evil 4"
  subtitulo?: string; // padrão "A HISTÓRIA"
  plataforma: string; // ex.: "GameCube"
  ano: string; // ex.: "2005"
  cor: string; // cor de destaque (tirada da arte)
  foco?: number; // 0..100: altura do quadro que fica no centro (a arte já é vertical: normalmente 50)
};

export const capaGamePadrao: CapaGameProps = {
  imagem: "resident-evil-3/capa.jpg", titulo: "Resident Evil 3", plataforma: "PlayStation", ano: "1999", cor: "#c42a2a", foco: 50,
};

const Controle: React.FC<{ cor: string }> = ({ cor }) => (
  <svg width="46" height="46" viewBox="0 0 24 24">
    <path d="M7 7h10a5 5 0 0 1 4.9 6l-.7 3.4a2.3 2.3 0 0 1-4 1L15 15.5H9l-2.2 1.9a2.3 2.3 0 0 1-4-1L2.1 13A5 5 0 0 1 7 7z" fill={cor} />
    <path d="M7 9.6v3.2M5.4 11.2h3.2" stroke="#111" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="16.2" cy="10.4" r="1" fill="#111" /><circle cx="18" cy="12.2" r="1" fill="#111" />
  </svg>
);

export const CapaGame: React.FC<CapaGameProps> = (p) => {
  const src = staticFile(p.imagem);
  const sub = p.subtitulo ?? "A HISTÓRIA";
  return (
    <AbsoluteFill style={{ background: "#0c0c10", fontFamily: "'Arial Black', 'Segoe UI', Arial, sans-serif" }}>
      <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${p.foco ?? 50}%` }} />
      {/* escurece em cima (título) e embaixo (selo), deixa o meio da arte limpo */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.55) 26%, rgba(0,0,0,0) 42%, rgba(0,0,0,0) 66%, rgba(0,0,0,0.6) 80%, rgba(0,0,0,0.92) 100%)" }} />
      <AbsoluteFill style={{ boxShadow: "inset 0 0 220px rgba(0,0,0,0.7)" }} />

      {/* título do jogo */}
      <div style={{ position: "absolute", left: 50, right: 50, top: 400, textAlign: "center", color: "#fff" }}>
        <div style={{ fontSize: 112, lineHeight: 1.0, fontWeight: 900, letterSpacing: 2, textTransform: "uppercase",
          textShadow: `0 6px 0 rgba(0,0,0,0.85), 0 0 40px ${p.cor}aa` }}>{p.titulo}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 22, marginTop: 26 }}>
          <div style={{ height: 6, width: 120, background: p.cor }} />
          <div style={{ fontSize: 46, letterSpacing: 10, fontWeight: 900, color: p.cor, textShadow: "0 3px 0 rgba(0,0,0,0.8)" }}>{sub}</div>
          <div style={{ height: 6, width: 120, background: p.cor }} />
        </div>
      </div>

      {/* PRESS START + selo plataforma/ano */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1470, textAlign: "center" }}>
        <div style={{ fontSize: 44, letterSpacing: 12, color: "#fff", fontWeight: 900, textShadow: "0 3px 0 rgba(0,0,0,0.9)" }}>▶ PRESS START</div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 16, marginTop: 30, padding: "12px 30px", borderRadius: 14,
          background: "rgba(0,0,0,0.65)", border: `3px solid ${p.cor}`, color: "#fff", fontSize: 36, fontFamily: "Inter, 'Segoe UI', Arial, sans-serif", fontWeight: 800 }}>
          <Controle cor={p.cor} />
          {p.plataforma} · {p.ano}
        </div>
      </div>
    </AbsoluteFill>
  );
};

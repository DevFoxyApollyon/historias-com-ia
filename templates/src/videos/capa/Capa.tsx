import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TituloCapa } from "./TituloCapa";

// Capa (thumbnail) das histórias de MÚSICA: um estilo só.
// Fundo = quadro do nosso próprio vídeo (o casal) em tela cheia; embaixo, um card "tocando agora"
// com a foto da música no Spotify, título, artista, barra de progresso e controles.
// Foto do Spotify: node scripts/capa-spotify.mjs <nome> <link da faixa> (grava public/<nome>/spotify.jpg e o capa.json).
// Games usam CapaGame (estilo tela de título do jogo).
// Render: npx remotion still src/index.ts Capa ../videos/musica/<nome>/capa.png --props=public/<nome>/capa.json
export type CapaProps = {
  imagem: string; // quadro do vídeo sem legenda em public/, ex.: "eob/capa.jpg"
  spotify?: string; // foto da música no Spotify em public/, ex.: "eob/spotify.jpg" (sem ela, usa a imagem)
  titulo: string;
  artista: string;
  cor: string; // cor de destaque da barra (pegue da arte)
  atual: string; // "01:18"
  total: string; // "04:05"
  progresso: number; // 0..1
  linha?: string; // frase pequena em cima do card
  chamada?: string; // título do vídeo no topo da capa, parte branca (ex.: "O pai que ensinou")
  destaque?: string; // final do título em amarelo (ex.: "a não chorar...")
  foco?: number; // 0..100: que altura do quadro vertical fica no centro (0 = topo)
};

export const capaPadrao: CapaProps = {
  imagem: "capa-exemplo/arte.jpg",
  titulo: "End of Beginning",
  artista: "Djo",
  cor: "#e0723a",
  atual: "01:18",
  total: "02:39",
  progresso: 0.48,
  linha: "Tocando agora",
  foco: 30,
};

const W = 1080;
const CARD_X = 60;
const CARD_Y = 1150; // o que importa fica entre y≈380 e y≈1640 (corte 3:4 do Instagram)
const CARD_W = W - CARD_X * 2;
const CARD_H = 470;
const FOTO = 300;

const Play: React.FC = () => (
  <svg width="96" height="96" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#fff" /><rect x="8.2" y="7" width="2.6" height="10" rx="0.8" fill="#111" /><rect x="13.2" y="7" width="2.6" height="10" rx="0.8" fill="#111" /></svg>
);
const Pula: React.FC<{ volta?: boolean }> = ({ volta }) => (
  <svg width="52" height="52" viewBox="0 0 24 24" style={{ transform: volta ? "scaleX(-1)" : undefined }}><path d="M5 5l10 7-10 7z" fill="#fff" /><rect x="16.5" y="5" width="2.8" height="14" rx="1" fill="#fff" /></svg>
);
const Coracao: React.FC<{ cor: string }> = ({ cor }) => (
  <svg width="54" height="54" viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill={cor} /></svg>
);

export const Capa: React.FC<CapaProps> = (p) => {
  const fundo = staticFile(p.imagem);
  const foto = staticFile(p.spotify ?? p.imagem);
  const barX = CARD_X + 44;
  const barW = CARD_W - 88;
  const barY = CARD_Y + FOTO + 76;
  const prog = Math.max(0, Math.min(1, p.progresso));
  return (
    <AbsoluteFill style={{ background: "#111", fontFamily: "Inter, 'Segoe UI', Arial, sans-serif" }}>
      {/* fundo: o casal do nosso vídeo */}
      <Img src={fundo} style={{ position: "absolute", inset: 0, width: W, height: 1920, objectFit: "cover", objectPosition: `50% ${p.foco ?? 30}%` }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.75) 72%, rgba(0,0,0,0.92) 100%)" }} />

      {/* frase em cima do card */}
      {p.linha && (
        <div style={{ position: "absolute", left: CARD_X, right: CARD_X, top: CARD_Y - 96, color: "#fff", fontSize: 44, fontWeight: 800, textShadow: "0 3px 12px rgba(0,0,0,0.8)" }}>
          {p.linha}
        </div>
      )}

      {/* card "tocando agora" */}
      <div style={{ position: "absolute", left: CARD_X, top: CARD_Y, width: CARD_W, height: CARD_H, borderRadius: 40, background: "rgba(24,24,26,0.82)", backdropFilter: "blur(18px)", boxShadow: "0 30px 80px rgba(0,0,0,0.6)", border: "2px solid rgba(255,255,255,0.08)" }} />
      <Img src={foto} style={{ position: "absolute", left: CARD_X + 44, top: CARD_Y + 44, width: FOTO - 44, height: FOTO - 44, borderRadius: 18, objectFit: "cover", boxShadow: "0 12px 30px rgba(0,0,0,0.6)" }} />
      <div style={{ position: "absolute", left: CARD_X + FOTO + 30, right: CARD_X + 44, top: CARD_Y + 60, color: "#fff" }}>
        <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: 3, color: p.cor, textTransform: "uppercase" }}>Tocando agora</div>
        <div style={{ fontSize: 66, fontWeight: 900, lineHeight: 1.05, marginTop: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.titulo}</div>
        <div style={{ fontSize: 38, fontWeight: 500, opacity: 0.8, marginTop: 10 }}>{p.artista}</div>
      </div>
      <div style={{ position: "absolute", right: CARD_X + 44, top: CARD_Y + 196 }}><Coracao cor={p.cor} /></div>

      {/* barra de progresso */}
      <div style={{ position: "absolute", left: barX, top: barY, width: barW, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.25)" }} />
      <div style={{ position: "absolute", left: barX, top: barY, width: barW * prog, height: 10, borderRadius: 5, background: p.cor }} />
      <div style={{ position: "absolute", left: barX + barW * prog - 14, top: barY - 9, width: 28, height: 28, borderRadius: 14, background: "#fff" }} />
      <div style={{ position: "absolute", left: barX, width: barW, top: barY + 26, display: "flex", justifyContent: "space-between", color: "#bbb", fontSize: 26 }}>
        <span>{p.atual}</span>
        <span>{p.total}</span>
      </div>

      {/* controles */}
      <div style={{ position: "absolute", left: CARD_X, width: CARD_W, top: CARD_Y + CARD_H + 28, display: "flex", justifyContent: "center", alignItems: "center", gap: 80 }}>
        <Pula volta />
        <Play />
        <Pula />
      </div>
      <TituloCapa chamada={p.chamada} destaque={p.destaque} />
    </AbsoluteFill>
  );
};

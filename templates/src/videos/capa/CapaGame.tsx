import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TituloCapa } from "./TituloCapa";

// Capa (thumbnail) das histórias de GAMES, no mesmo estilo da capa de música:
// fundo = quadro do nosso próprio vídeo em tela cheia; embaixo, card "jogando agora" com a imagem do jogo
// (capa da caixa), nome do jogo, "A HISTÓRIA", selo plataforma · ano, barra de progresso e botões de controle.
// Imagem do jogo: node scripts/capa-jogo.mjs <nome> "<página do jogo na Wikipédia>" (grava public/<nome>/jogo.* e o capa.json).
// Render: npx remotion still src/index.ts CapaGame ../videos/games/<nome>/capa.png --props=public/<nome>/capa.json
export type CapaGameProps = {
  imagem: string; // quadro do vídeo sem legenda em public/, ex.: "resident-evil-4/capa.jpg"
  jogo?: string; // imagem do jogo (capa da caixa) em public/, ex.: "resident-evil-4/jogo.jpg" (sem ela, usa a imagem)
  titulo: string; // nome do jogo, ex.: "Resident Evil 4"
  subtitulo?: string; // padrão "A HISTÓRIA"
  plataforma: string; // ex.: "GameCube"
  ano: string; // ex.: "2005"
  cor: string; // cor de destaque (tirada da arte)
  progresso?: number; // 0..1, barra "capítulo" (padrão 0.35)
  linha?: string; // frase em cima do card
  chamada?: string; // título do vídeo no topo da capa, parte branca (ex.: "O pai que ensinou")
  destaque?: string; // final do título em amarelo (ex.: "a não chorar...")
  foco?: number; // 0..100: altura do quadro vertical que fica no centro
};

export const capaGamePadrao: CapaGameProps = {
  imagem: "resident-evil-4/capa.jpg", jogo: "resident-evil-4/jogo.jpg", titulo: "Resident Evil 4",
  plataforma: "GameCube", ano: "2005", cor: "#c42a2a", progresso: 0.35, foco: 45,
};

const W = 1080;
const CARD_X = 60;
const CARD_Y = 1110; // o que importa fica entre y≈380 e y≈1640 (corte 3:4 do Instagram)
const CARD_W = W - CARD_X * 2;
const CARD_H = 510;
const FOTO_W = 240;
const FOTO_H = 320; // capa de caixa é vertical

const Controle: React.FC<{ cor: string }> = ({ cor }) => (
  <svg width="40" height="40" viewBox="0 0 24 24">
    <path d="M7 7h10a5 5 0 0 1 4.9 6l-.7 3.4a2.3 2.3 0 0 1-4 1L15 15.5H9l-2.2 1.9a2.3 2.3 0 0 1-4-1L2.1 13A5 5 0 0 1 7 7z" fill={cor} />
    <path d="M7 9.6v3.2M5.4 11.2h3.2" stroke="#111" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="16.2" cy="10.4" r="1" fill="#111" /><circle cx="18" cy="12.2" r="1" fill="#111" />
  </svg>
);
// botões do controle (formas genéricas, sem logo)
const Botao: React.FC<{ letra: string; cor: string }> = ({ letra, cor }) => (
  <div style={{ width: 74, height: 74, borderRadius: 37, background: "rgba(20,20,22,0.85)", border: `4px solid ${cor}`, color: "#fff",
    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, fontWeight: 900, boxShadow: "0 6px 18px rgba(0,0,0,0.6)" }}>{letra}</div>
);
const Dpad: React.FC = () => (
  <svg width="86" height="86" viewBox="0 0 24 24"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill="rgba(20,20,22,0.85)" stroke="#fff" strokeWidth="1.2" /><path d="M12 4.5l1.6 2h-3.2zM12 19.5l1.6-2h-3.2zM4.5 12l2-1.6v3.2zM19.5 12l-2-1.6v3.2z" fill="#fff" /></svg>
);

export const CapaGame: React.FC<CapaGameProps> = (p) => {
  const fundo = staticFile(p.imagem);
  const foto = staticFile(p.jogo ?? p.imagem);
  const sub = p.subtitulo ?? "A HISTÓRIA";
  const prog = Math.max(0, Math.min(1, p.progresso ?? 0.35));
  const barX = CARD_X + 44;
  const barW = CARD_W - 88;
  const barY = CARD_Y + 44 + FOTO_H + 50;
  const SEG = 12;
  return (
    <AbsoluteFill style={{ background: "#0c0c10", fontFamily: "Inter, 'Segoe UI', Arial, sans-serif" }}>
      {/* fundo: cena do nosso vídeo */}
      <Img src={fundo} style={{ position: "absolute", inset: 0, width: W, height: 1920, objectFit: "cover", objectPosition: `50% ${p.foco ?? 45}%` }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.75) 70%, rgba(0,0,0,0.94) 100%)" }} />

      {p.linha && (
        <div style={{ position: "absolute", left: CARD_X, right: CARD_X, top: CARD_Y - 96, color: "#fff", fontSize: 44, fontWeight: 800, textShadow: "0 3px 12px rgba(0,0,0,0.8)" }}>
          {p.linha}
        </div>
      )}

      {/* card "jogando agora" */}
      <div style={{ position: "absolute", left: CARD_X, top: CARD_Y, width: CARD_W, height: CARD_H, borderRadius: 40, background: "rgba(18,18,22,0.84)", boxShadow: "0 30px 80px rgba(0,0,0,0.6)", border: `2px solid ${p.cor}55` }} />
      <Img src={foto} style={{ position: "absolute", left: CARD_X + 44, top: CARD_Y + 44, width: FOTO_W, height: FOTO_H, borderRadius: 14, objectFit: "cover", boxShadow: "0 12px 30px rgba(0,0,0,0.7)" }} />
      <div style={{ position: "absolute", left: CARD_X + 44 + FOTO_W + 34, right: CARD_X + 40, top: CARD_Y + 58, color: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 28, fontWeight: 700, letterSpacing: 3, color: p.cor, textTransform: "uppercase" }}>
          <Controle cor={p.cor} /> Jogando agora
        </div>
        <div style={{ fontFamily: "'Arial Black', 'Segoe UI', Arial, sans-serif", fontSize: p.titulo.length > 12 ? 56 : 64, fontWeight: 900, lineHeight: 1.02, marginTop: 14, textTransform: "uppercase", textWrap: "balance" } as React.CSSProperties}>{p.titulo}</div>
        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: 6, marginTop: 12, color: p.cor }}>{sub}</div>
        <div style={{ display: "inline-block", marginTop: 18, padding: "8px 20px", borderRadius: 12, background: "rgba(255,255,255,0.1)", fontSize: 30, fontWeight: 700, color: "#eee" }}>
          {p.plataforma} · {p.ano}
        </div>
      </div>

      {/* barra de progresso em blocos (cara de barra de vida/carregamento) */}
      <div style={{ position: "absolute", left: barX, top: barY, width: barW, height: 22, display: "flex", gap: 6 }}>
        {Array.from({ length: SEG }, (_, i) => (
          <div key={i} style={{ flex: 1, borderRadius: 4, background: (i + 0.5) / SEG <= prog ? p.cor : "rgba(255,255,255,0.18)", boxShadow: (i + 0.5) / SEG <= prog ? `0 0 12px ${p.cor}99` : undefined }} />
        ))}
      </div>
      <div style={{ position: "absolute", left: barX, width: barW, top: barY + 36, display: "flex", justifyContent: "space-between", color: "#bbb", fontSize: 26, fontWeight: 700, letterSpacing: 2 }}>
        <span>CAPÍTULO {Math.max(1, Math.round(prog * 10))}</span>
        <span>▶ PRESS START</span>
      </div>

      {/* controles */}
      <div style={{ position: "absolute", left: CARD_X, width: CARD_W, top: CARD_Y + CARD_H + 26, display: "flex", justifyContent: "center", alignItems: "center", gap: 60 }}>
        <Dpad />
        <div style={{ display: "flex", gap: 18 }}>
          <Botao letra="A" cor={p.cor} />
          <Botao letra="B" cor={p.cor} />
        </div>
      </div>
      <TituloCapa chamada={p.chamada} destaque={p.destaque} />
    </AbsoluteFill>
  );
};

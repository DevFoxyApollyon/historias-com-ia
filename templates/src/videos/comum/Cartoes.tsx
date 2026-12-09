// Cartões de abertura e fechamento (estudo @ecoemcena.bs / @ruasemsaida.ia, usuário 09/12/2026):
// <CartaoMusica> = 2-3 s no começo: nome da música grande em neon + "Artista · nossa interpretação", por cima de um
//   plano vazio com o objeto da história (o 3D continua aparecendo atrás, escurecido).
// <CartaoPergunta> = fim do vídeo: pergunta de dilema + "SIM ou NÃO 👇" (motor de comentário) ou, com `compartilhar`,
//   "Você mandaria essa música para quem?" (motor de compartilhamento).
// Os textos vêm de props (no vídeo de verdade, do texto.json via useTexto), nunca escritos fixos no vídeo.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

const FONTE = "900 120px Inter, 'Segoe UI', Arial";
const fade = (f: number, de: number, ate: number, borda = 8) =>
  interpolate(f, [de, de + borda, ate - borda, ate], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** liga em degraus, como neon velho: falha 2 vezes antes de acender */
const neon = (f: number, de: number) => { const k = f - de; return k < 3 ? 0 : k < 5 ? 1 : k < 7 ? 0.2 : k < 9 ? 1 : k < 10 ? 0.4 : 1; };

export const CartaoMusica: React.FC<{ de: number; ate: number; titulo: string; artista: string; cor?: string }> = ({ de, ate, titulo, artista, cor = "#c86aff" }) => {
  const f = useCurrentFrame();
  if (f < de || f >= ate) return null;
  const o = fade(f, de, ate, 6), n = neon(f, de);
  return (
    <AbsoluteFill style={{ background: `rgba(4,4,10,${0.55 * o})`, justifyContent: "center", alignItems: "center", opacity: o }}>
      <div style={{ font: FONTE, fontSize: titulo.length > 10 ? 104 : 136, color: n > 0.5 ? "#ffffff" : cor, letterSpacing: 4, textAlign: "center", padding: "0 60px",
        textShadow: `0 0 ${12 * n}px ${cor}, 0 0 ${38 * n}px ${cor}, 0 0 ${80 * n}px ${cor}`, WebkitTextStroke: `3px ${cor}` }}>{titulo.toUpperCase()}</div>
      <div style={{ marginTop: 28, font: "800 38px Inter, 'Segoe UI', Arial", color: "#f2eaff", letterSpacing: 3, opacity: f - de > 12 ? 1 : 0 }}>
        {artista.toUpperCase()} · NOSSA INTERPRETAÇÃO
      </div>
    </AbsoluteFill>
  );
};

export const CartaoPergunta: React.FC<{ de: number; ate: number; pergunta: string; compartilhar?: { musica: string; artista: string }; cor?: string }> = ({ de, ate, pergunta, compartilhar, cor = "#ffd84a" }) => {
  const f = useCurrentFrame();
  if (f < de || f >= ate) return null;
  const o = fade(f, de, ate, 6), k = f - de;
  const pop = (atraso: number) => { const u = Math.min(1, Math.max(0, (k - atraso) / 6)); return u <= 0 ? 0 : 1 + 0.12 * Math.sin(u * Math.PI); };
  const caixa: React.CSSProperties = { font: "900 64px Inter, 'Segoe UI', Arial", padding: "22px 56px", borderRadius: 28, border: "6px solid #0a0a0e", boxShadow: "0 10px 0 #0a0a0e" };
  return (
    <AbsoluteFill style={{ background: `rgba(6,6,14,${0.6 * o})`, justifyContent: "center", alignItems: "center", opacity: o }}>
      <div style={{ font: "900 76px Inter, 'Segoe UI', Arial", color: "#ffffff", textAlign: "center", padding: "0 70px", lineHeight: 1.12,
        WebkitTextStroke: "10px #0a0a0e", paintOrder: "stroke fill", transform: `scale(${pop(0)})` }}>{compartilhar ? "VOCÊ MANDARIA ESSA MÚSICA" : pergunta}</div>
      {compartilhar ? (
        <>
          <div style={{ marginTop: 16, font: "900 84px Inter, 'Segoe UI', Arial", color: cor, WebkitTextStroke: "10px #0a0a0e", paintOrder: "stroke fill", transform: `scale(${pop(5)})` }}>PARA QUEM?</div>
          <div style={{ marginTop: 60, ...caixa, background: "#ffffff", font: "800 40px Inter, 'Segoe UI', Arial", transform: `scale(${pop(10)})` }}>🎵 {compartilhar.musica} — {compartilhar.artista}</div>
        </>
      ) : (
        <div style={{ display: "flex", gap: 40, marginTop: 70 }}>
          <div style={{ ...caixa, background: "#5adf7a", transform: `scale(${pop(6)})` }}>SIM</div>
          <div style={{ ...caixa, background: "#ff5a6a", transform: `scale(${pop(10)})` }}>NÃO</div>
        </div>
      )}
      {!compartilhar && <div style={{ marginTop: 50, font: "800 46px Inter, 'Segoe UI', Arial", color: "#ffffff", opacity: k > 14 ? 1 : 0, transform: `translateY(${6 * Math.sin(k * 0.4)}px)` }}>COMENTA 👇</div>}
    </AbsoluteFill>
  );
};

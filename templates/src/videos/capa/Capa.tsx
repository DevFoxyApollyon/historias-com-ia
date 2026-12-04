import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { CAPA_ESTILO, ESTILOS_CAPA, EstiloCapa } from "./CapaEstilos";

// Capa (thumbnail) estilo "player de música": arte grande com cantos redondos,
// título + artista em cima da arte, barra de progresso colorida e controles.
// A arte é SEMPRE um quadro do nosso próprio vídeo (nada de capa de álbum nem logo).
// Render: npx remotion still Capa ../out/<nome>/capa.png --props=public/<nome>/capa.json
export type CapaProps = {
  imagem: string; // caminho dentro de public/, ex.: "eob/capa.jpg"
  titulo: string;
  artista: string;
  cor: string; // cor de destaque da barra (pegue da arte)
  atual: string; // "01:18"
  total: string; // "04:05"
  progresso: number; // 0..1
  linha?: string; // linha pequena acima da barra
  foco?: number; // 0..100: que altura do quadro vertical aparece no quadrado (0 = topo)
  /** estilo da capa: NUNCA o mesmo de um dos 3 vídeos anteriores (node scripts/proxima-capa.mjs sugere) */
  estilo?: EstiloCapa;
  hora?: string; // relógio do estilo "bloqueio"
  data?: string; // data do estilo "bloqueio"
};

export const capaPadrao: CapaProps = {
  imagem: "capa-exemplo/arte.jpg",
  titulo: "End of Beginning",
  artista: "Djo",
  cor: "#e0723a",
  atual: "01:18",
  total: "02:39",
  progresso: 0.48,
  linha: "Este telefone",
  foco: 25,
};

const W = 1080;
const ART = 940;
const ART_TOP = 380;

const Pause: React.FC = () => (
  <svg width="44" height="44" viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="#fff" /><rect x="14" y="5" width="4" height="14" rx="1" fill="#fff" /></svg>
);
const Next: React.FC = () => (
  <svg width="44" height="44" viewBox="0 0 24 24"><path d="M6 5l9 7-9 7z" fill="#fff" /><rect x="16" y="5" width="3" height="14" rx="1" fill="#fff" /></svg>
);
const Check: React.FC = () => (
  <svg width="48" height="48" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#fff" /><path d="M7.5 12.5l3 3 6-6.5" stroke="#222" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Speaker: React.FC = () => (
  <svg width="34" height="34" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="#ddd" strokeWidth="1.6" fill="none" /><circle cx="12" cy="12" r="3" fill="#ddd" /></svg>
);
const Nota: React.FC = () => (
  <svg width="40" height="40" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#fff" /><path d="M10 16.5V7.5l6-1.5v8.5" stroke="#111" strokeWidth="1.8" fill="none" /><circle cx="8.6" cy="16.5" r="1.9" fill="#111" /><circle cx="14.6" cy="15" r="1.9" fill="#111" /></svg>
);

export const Capa: React.FC<CapaProps> = (p) => {
  if (p.estilo && p.estilo !== "player") { const E = CAPA_ESTILO[p.estilo]; return <E p={p} />; }
  const src = staticFile(p.imagem);
  const barY = ART_TOP + ART + 150;
  const barX = 70;
  const barW = W - barX * 2;
  const knobX = barX + barW * Math.max(0, Math.min(1, p.progresso));
  return (
    <AbsoluteFill style={{ background: "#2a2a2c", fontFamily: "Inter, 'Segoe UI', Arial, sans-serif" }}>
      {/* fundo: a própria arte borrada + degradê cinza */}
      <Img src={src} style={{ position: "absolute", inset: -80, width: W + 160, height: 1920 + 160, objectFit: "cover", filter: "blur(70px) saturate(0.6) brightness(0.55)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(70,70,72,0.85) 0%, rgba(40,40,42,0.6) 45%, rgba(25,25,27,0.9) 100%)" }} />

      {/* arte */}
      <div style={{ position: "absolute", left: (W - ART) / 2, top: ART_TOP, width: ART, height: ART, borderRadius: 48, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.55)" }}>
        <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${p.foco ?? 30}%` }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 320, background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.75) 100%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 56, textAlign: "center", color: "#fff" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, fontSize: 56, fontWeight: 800, textShadow: "0 3px 10px rgba(0,0,0,0.6)" }}>
            <Nota />
            {p.titulo}
          </div>
          <div style={{ fontSize: 34, fontWeight: 500, opacity: 0.9, marginTop: 8, textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}>{p.artista}</div>
        </div>
      </div>

      {/* linha do aparelho */}
      <div style={{ position: "absolute", left: barX, right: barX, top: barY - 92, display: "flex", justifyContent: "space-between", alignItems: "center", color: "#ddd", fontSize: 30, fontWeight: 500 }}>
        <span>{p.linha ?? "Este telefone"}</span>
        <Speaker />
      </div>

      {/* barra de progresso */}
      <div style={{ position: "absolute", left: barX, top: barY - 4, width: barW, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.28)" }} />
      <div style={{ position: "absolute", left: barX, top: barY - 7, width: knobX - barX, height: 14, borderRadius: 7, background: `linear-gradient(90deg, ${p.cor}aa, ${p.cor})`, boxShadow: `0 0 18px ${p.cor}88` }} />
      <div style={{ position: "absolute", left: knobX - 22, top: barY - 22, width: 44, height: 44, borderRadius: 22, background: "#fff", border: `9px solid ${p.cor}`, boxSizing: "border-box" }} />
      <div style={{ position: "absolute", left: barX, right: barX, top: barY + 34, display: "flex", justifyContent: "space-between", color: "#ccc", fontSize: 26 }}>
        <span>{p.atual}</span>
        <span>{p.total}</span>
      </div>

      {/* controles */}
      <div style={{ position: "absolute", left: 0, right: 0, top: barY + 110, display: "flex", justifyContent: "center", gap: 70, alignItems: "center" }}>
        <Pause />
        <Next />
        <Check />
      </div>
    </AbsoluteFill>
  );
};

/** conferência: um estilo por quadro (composição "CapaVariantes") */
export const CapaVariantes: React.FC<CapaProps> = (p) => {
  const e = ESTILOS_CAPA[Math.min(ESTILOS_CAPA.length - 1, useCurrentFrame())];
  return <Capa {...p} estilo={e} />;
};

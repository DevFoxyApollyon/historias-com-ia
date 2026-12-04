import React, { useLayoutEffect, useRef } from "react";
import { Pen, bodyFront, GAROTO, GAROTA, Expr } from "../comum/toon";
import { AbsoluteFill, Img, staticFile } from "remotion";
import type { CapaProps } from "./Capa";

// Estilos extras da capa: nunca repetir o mesmo estilo em vídeos seguidos (CLAUDE.md, "Capa").
// Todos usam um quadro do NOSSO vídeo como arte (nada de capa de álbum, logo ou marca).
export const ESTILOS_CAPA = ["player", "playerClaro", "vinil", "cassete", "polaroid", "bloqueio", "letreiro", "caderno", "adesivo"] as const;
export type EstiloCapa = (typeof ESTILOS_CAPA)[number];

const F = "Inter, 'Segoe UI', Arial, sans-serif";
const W = 1080, H = 1920;
const Arte: React.FC<{ p: CapaProps; style?: React.CSSProperties }> = ({ p, style }) => (
  <Img src={staticFile(p.imagem)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${p.foco ?? 30}%`, ...style }} />
);
const Borrado: React.FC<{ p: CapaProps; filtro?: string }> = ({ p, filtro }) => (
  <Img src={staticFile(p.imagem)} style={{ position: "absolute", inset: -80, width: W + 160, height: H + 160, objectFit: "cover", filter: filtro ?? "blur(60px) saturate(0.8) brightness(0.5)" }} />
);
const Barra: React.FC<{ p: CapaProps; y: number; claro?: boolean; x?: number; w?: number }> = ({ p, y, claro, x = 90, w = W - 180 }) => {
  const k = x + w * Math.max(0, Math.min(1, p.progresso)), txt = claro ? "#555" : "#ddd";
  return (
    <>
      <div style={{ position: "absolute", left: x, top: y, width: w, height: 8, borderRadius: 4, background: claro ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.25)" }} />
      <div style={{ position: "absolute", left: x, top: y, width: k - x, height: 8, borderRadius: 4, background: p.cor }} />
      <div style={{ position: "absolute", left: k - 14, top: y - 10, width: 28, height: 28, borderRadius: 14, background: claro ? p.cor : "#fff" }} />
      <div style={{ position: "absolute", left: x, width: w, top: y + 30, display: "flex", justifyContent: "space-between", color: txt, fontSize: 26, fontFamily: F }}><span>{p.atual}</span><span>{p.total}</span></div>
    </>
  );
};

/** player claro: fundo creme, arte com sombra suave, texto escuro embaixo da arte */
const PlayerClaro: React.FC<{ p: CapaProps }> = ({ p }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, #f6f1ea, ${p.cor}33)`, fontFamily: F }}>
    <div style={{ position: "absolute", left: 90, top: 300, width: 900, height: 900, borderRadius: 36, overflow: "hidden", boxShadow: `0 40px 90px ${p.cor}55` }}><Arte p={p} /></div>
    <div style={{ position: "absolute", left: 90, top: 1260, color: "#1d1b20", fontSize: 64, fontWeight: 800 }}>{p.titulo}</div>
    <div style={{ position: "absolute", left: 90, top: 1345, color: "#6a6470", fontSize: 38 }}>{p.artista}</div>
    <Barra p={p} y={1470} claro />
    <div style={{ position: "absolute", left: 0, right: 0, top: 1580, display: "flex", justifyContent: "center", gap: 90, color: "#1d1b20", fontSize: 70 }}><span>⏮</span><span>⏸</span><span>⏭</span></div>
  </AbsoluteFill>
);

/** vinil: disco saindo da capa quadrada, rótulo com a cor de destaque */
const Vinil: React.FC<{ p: CapaProps }> = ({ p }) => (
  <AbsoluteFill style={{ background: "#141216", fontFamily: F }}>
    <Borrado p={p} filtro="blur(80px) saturate(1.1) brightness(0.35)" />
    <div style={{ position: "absolute", left: 300, top: 420, width: 760, height: 760, borderRadius: 380, background: "repeating-radial-gradient(circle, #111 0 3px, #1c1c1f 3px 6px)", boxShadow: "0 20px 60px #000" }}>
      <div style={{ position: "absolute", left: 250, top: 250, width: 260, height: 260, borderRadius: 130, background: p.cor, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 26, height: 26, borderRadius: 13, background: "#141216" }} />
      </div>
      <div style={{ position: "absolute", inset: 0, borderRadius: 380, background: "linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0) 40%)" }} />
    </div>
    <div style={{ position: "absolute", left: 60, top: 440, width: 720, height: 720, overflow: "hidden", boxShadow: "20px 20px 60px rgba(0,0,0,0.7)" }}><Arte p={p} /></div>
    <div style={{ position: "absolute", left: 60, right: 60, top: 1260, color: "#fff", fontSize: 76, fontWeight: 900, lineHeight: 1.05 }}>{p.titulo}</div>
    <div style={{ position: "absolute", left: 60, top: 1360 + (p.titulo.length > 18 ? 80 : 0), color: p.cor, fontSize: 40, fontWeight: 700, letterSpacing: 2 }}>{p.artista.toUpperCase()}</div>
  </AbsoluteFill>
);

/** cassete: fita com etiqueta escrita à mão e a arte na janela da fita */
const Cassete: React.FC<{ p: CapaProps }> = ({ p }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${p.cor}, #1a1420)`, fontFamily: F }}>
    <div style={{ position: "absolute", left: 60, top: 380, width: 960, height: 1100, borderRadius: 40, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}><Arte p={p} /></div>
    <div style={{ position: "absolute", left: 140, top: 1240, width: 800, height: 500, borderRadius: 30, background: "#2a2630", border: "6px solid #141216", boxShadow: "0 20px 60px rgba(0,0,0,0.7)", transform: "rotate(-4deg)" }}>
      <div style={{ position: "absolute", left: 40, top: 36, right: 40, height: 270, borderRadius: 14, background: "#f4ead8" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 40, background: p.cor, borderRadius: "14px 14px 0 0" }} />
        <div style={{ position: "absolute", left: 30, top: 60, fontFamily: "'Segoe Print', 'Comic Sans MS', cursive", fontSize: 54, color: "#2a2230", whiteSpace: "nowrap", overflow: "hidden", right: 30 }}>{p.titulo}</div>
        <div style={{ position: "absolute", left: 30, top: 140, fontFamily: "'Segoe Print', 'Comic Sans MS', cursive", fontSize: 36, color: "#6a5a70" }}>{p.artista} · lado A</div>
        <div style={{ position: "absolute", left: 200, right: 200, top: 196, height: 56, borderRadius: 28, background: "#2a2630", display: "flex", justifyContent: "space-between", padding: "0 12px", alignItems: "center" }}>
          <div style={{ width: 40, height: 40, borderRadius: 20, background: "#f4ead8", border: "8px dotted #2a2630", boxSizing: "border-box" }} />
          <div style={{ width: 40, height: 40, borderRadius: 20, background: "#f4ead8", border: "8px dotted #2a2630", boxSizing: "border-box" }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 200, right: 200, bottom: 0, height: 120, background: "#1d1a22", clipPath: "polygon(12% 0, 88% 0, 100% 100%, 0 100%)" }} />
    </div>
  </AbsoluteFill>
);

/** polaroid: foto instantânea inclinada com legenda escrita à mão, fita adesiva, fundo de mesa */
const Polaroid: React.FC<{ p: CapaProps }> = ({ p }) => (
  <AbsoluteFill style={{ background: "#3a2e2a", fontFamily: F }}>
    <Borrado p={p} filtro="blur(40px) saturate(0.7) brightness(0.45) sepia(0.3)" />
    <div style={{ position: "absolute", left: 110, top: 330, width: 860, height: 1060, background: "#fbf8f2", transform: "rotate(-3deg)", boxShadow: "0 30px 70px rgba(0,0,0,0.6)", padding: 46, boxSizing: "border-box" }}>
      <div style={{ width: 768, height: 800, overflow: "hidden" }}><Arte p={p} style={{ filter: "saturate(1.1) contrast(1.05)" }} /></div>
      <div style={{ marginTop: 40, fontFamily: "'Segoe Print', 'Comic Sans MS', cursive", fontSize: 58, color: "#2a2230", textAlign: "center" }}>{p.titulo}</div>
      <div style={{ position: "absolute", left: 330, top: -30, width: 200, height: 64, background: `${p.cor}aa`, transform: "rotate(4deg)" }} />
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1500, textAlign: "center", fontFamily: "'Segoe Print', 'Comic Sans MS', cursive", fontSize: 44, color: "#f4ead8" }}>♪ {p.artista}</div>
  </AbsoluteFill>
);

/** tela de bloqueio: a arte como papel de parede, relógio grande e notificação "tocando agora" */
const Bloqueio: React.FC<{ p: CapaProps }> = ({ p }) => (
  <AbsoluteFill style={{ fontFamily: F }}>
    <Arte p={{ ...p, foco: p.foco ?? 40 }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35), rgba(0,0,0,0) 35%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55))" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 200, textAlign: "center", color: "#fff", fontSize: 34, fontWeight: 600 }}>{p.data ?? "sexta-feira, 12 de dezembro"}</div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 240, textAlign: "center", color: "#fff", fontSize: 230, fontWeight: 700, letterSpacing: -6 }}>{p.hora ?? "23:47"}</div>
    <div style={{ position: "absolute", left: 60, right: 60, top: 1380, borderRadius: 44, background: "rgba(30,30,34,0.55)", backdropFilter: "blur(30px)", padding: "34px 40px", color: "#fff" }}>
      <div style={{ display: "flex", gap: 28, alignItems: "center" }}>
        <div style={{ width: 120, height: 120, borderRadius: 20, overflow: "hidden", flexShrink: 0 }}><Arte p={p} /></div>
        <div style={{ overflow: "hidden" }}>
          <div style={{ fontSize: 46, fontWeight: 800, whiteSpace: "nowrap" }}>{p.titulo}</div>
          <div style={{ fontSize: 32, opacity: 0.75 }}>{p.artista}</div>
        </div>
      </div>
      <div style={{ position: "relative", height: 70 }}><Barra p={p} y={36} x={0} w={880} /></div>
    </div>
  </AbsoluteFill>
);

/** letreiro: título gigante em blocos, arte recortada em faixa, cor de destaque chapada */
const Letreiro: React.FC<{ p: CapaProps }> = ({ p }) => (
  <AbsoluteFill style={{ background: p.cor, fontFamily: F }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 560, height: 820, overflow: "hidden" }}><Arte p={p} /></div>
    <div style={{ position: "absolute", left: 60, right: 60, top: 150, color: "#111", fontSize: 150, fontWeight: 900, lineHeight: 0.9, letterSpacing: -4, textTransform: "uppercase", wordBreak: "break-word" }}>{p.titulo}</div>
    <div style={{ position: "absolute", left: 60, top: 1440, color: "#111", fontSize: 54, fontWeight: 900 }}>{p.artista}</div>
    <div style={{ position: "absolute", right: 60, top: 1450, color: "#111", fontSize: 40, fontWeight: 700 }}>{p.atual} / {p.total}</div>
    <div style={{ position: "absolute", left: 60, right: 60, top: 1540, height: 14, background: "#111" }}><div style={{ width: `${p.progresso * 100}%`, height: 14, background: "#fff" }} /></div>
  </AbsoluteFill>
);

/** caderno: página pautada com a arte colada (fita) e título escrito à mão, rabiscos de estrela/coração */
const Caderno: React.FC<{ p: CapaProps }> = ({ p }) => (
  <AbsoluteFill style={{ background: "#f7f2e6", backgroundImage: "repeating-linear-gradient(180deg, transparent 0 62px, #c8d8ec 62px 65px)", fontFamily: "'Segoe Print', 'Comic Sans MS', cursive" }}>
    <div style={{ position: "absolute", left: 120, top: 0, bottom: 0, width: 4, background: "#e8a0a8" }} />
    <div style={{ position: "absolute", left: 170, top: 180, right: 60, fontSize: 84, color: "#2a2230", lineHeight: 1.05 }}>{p.titulo}</div>
    <div style={{ position: "absolute", left: 175, top: 400, fontSize: 44, color: "#6a5a70" }}>— {p.artista}</div>
    <div style={{ position: "absolute", left: 170, top: 540, width: 820, height: 1000, background: "#fff", padding: 22, boxSizing: "border-box", transform: "rotate(2deg)", boxShadow: "0 16px 40px rgba(0,0,0,0.25)" }}>
      <div style={{ width: "100%", height: "100%", overflow: "hidden" }}><Arte p={p} /></div>
      <div style={{ position: "absolute", left: -40, top: -20, width: 200, height: 60, background: `${p.cor}99`, transform: "rotate(-30deg)" }} />
      <div style={{ position: "absolute", right: -40, bottom: -10, width: 200, height: 60, background: `${p.cor}99`, transform: "rotate(-30deg)" }} />
    </div>
    <div style={{ position: "absolute", left: 180, top: 1640, fontSize: 70, color: p.cor }}>♥ ☆ ♪</div>
  </AbsoluteFill>
);

/** adesivo: o casal recortado com borda branca grossa (adesivo) por cima do quadro do vídeo; título em balão */
const Casal: React.FC<{ exprs: [Expr, Expr] }> = ({ exprs }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, 2400, 2000);
    g.setTransform(2, 0, 0, 2, 0, 0); bodyFront(new Pen(g), GAROTO, { mode: "stand", expr: exprs[0], maos: "paz", idle: 0.5 });
    g.setTransform(2, 0, 0, 2, 560, 30); bodyFront(new Pen(g), GAROTA, { mode: "stand", expr: exprs[1], hug: -1, idle: 1.2, mascote: "ombro" });
  }, [exprs]);
  const borda = "drop-shadow(0 0 0 #fff) " + Array.from({ length: 8 }, (_, i) => `drop-shadow(${(Math.cos((i / 8) * 6.28) * 9).toFixed(1)}px ${(Math.sin((i / 8) * 6.28) * 9).toFixed(1)}px 0 #fff)`).join(" ");
  return <canvas ref={ref} width={2400} height={2000} style={{ position: "absolute", left: 30, top: 640, width: 1020, height: 850, filter: `${borda} drop-shadow(0 18px 24px rgba(0,0,0,0.45))` }} />;
};
const Adesivo: React.FC<{ p: CapaProps }> = ({ p }) => (
  <AbsoluteFill style={{ fontFamily: F }}>
    <Arte p={p} style={{ filter: "saturate(1.15) brightness(0.85)" }} />
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${p.cor}aa 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0) 70%, ${p.cor}cc 100%)` }} />
    <div style={{ position: "absolute", left: 70, right: 70, top: 200, padding: "34px 40px", borderRadius: 60, background: "#fffdf6", border: "8px solid #241726", transform: "rotate(-2deg)", boxShadow: "0 14px 0 #241726" }}>
      <div style={{ fontSize: 86, fontWeight: 900, color: "#241726", lineHeight: 1 }}>{p.titulo}</div>
      <div style={{ fontSize: 42, fontWeight: 700, color: p.cor, marginTop: 10 }}>♪ {p.artista}</div>
    </div>
    <Casal exprs={["piscadinha", "feliz"]} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 1580, display: "flex", justifyContent: "center", gap: 24 }}>
      {["♥", "★", "♪"].map((c) => <div key={c} style={{ width: 110, height: 110, borderRadius: 55, background: "#fffdf6", border: "7px solid #241726", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, color: p.cor }}>{c}</div>)}
    </div>
  </AbsoluteFill>
);

export const CAPA_ESTILO: Record<Exclude<EstiloCapa, "player">, React.FC<{ p: CapaProps }>> = {
  playerClaro: PlayerClaro, vinil: Vinil, cassete: Cassete, polaroid: Polaroid, bloqueio: Bloqueio, letreiro: Letreiro, caderno: Caderno, adesivo: Adesivo,
};

// Texto por cima do vídeo: legenda embaixo, etiqueta amarela no alto, crédito no canto e cartão da música (tempos em segundos).
import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
const FONT = "'Segoe UI', 'Arial Black', Arial, sans-serif";
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export type TextData = { labels: [number, number, string][]; subs: [number, string][]; scenes: [number, number][]; card: [number, number]; total: number;
  /** top-left credit and the now-playing card [title, subtitle, icon]; null = no card */
  credit?: string; cardInfo?: [string, string, string] | null };
export const TextLayer: React.FC<{ data: TextData }> = ({ data }) => {
  const { labels: LABELS, subs: SUBS, scenes: SCENES, card, total } = data;
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = f / fps;
  const label = LABELS.find(([a, b]) => sec >= a && sec < b);
  let sub: string | null = null;
  let subStart = 0;
  for (let i = 0; i < SUBS.length; i++) {
    const [a, txt] = SUBS[i];
    const sceneEnd = SCENES.find(([x, y]) => a >= x && a < y)?.[1] ?? total;
    const next = i + 1 < SUBS.length ? Math.min(SUBS[i + 1][0], sceneEnd) : sceneEnd;
    if (sec >= a && sec < next) { sub = txt; subStart = a; }
  }
  const labelPop = label ? spring({ frame: f - Math.round(label[0] * fps), fps, config: { damping: 12, stiffness: 220 } }) : 0;
  const subPop = sub ? clamp01((f - Math.round(subStart * fps)) / 4) : 0;
  const credit = data.credit ?? "";
  const info = data.cardInfo ?? null;
  const np = !info ? 0 : spring({ frame: f - Math.round(card[0] * fps), fps, config: { damping: 15 } }) - spring({ frame: f - Math.round(card[1] * fps), fps, config: { damping: 15 } });
  return (
    <AbsoluteFill style={{ fontFamily: FONT, pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 54, left: 44, color: "#fff", fontSize: 24, fontWeight: 800, letterSpacing: 1.5, opacity: 0.92,
        textShadow: "0 2px 4px rgba(0,0,0,.6)" }}>{credit}</div>
      {label && (
        <div style={{ position: "absolute", top: 250, width: "100%", display: "flex", justifyContent: "center" }}>
          <div style={{ background: "#0d0b10", color: "#ffd23f", fontSize: 46, fontWeight: 900, padding: "10px 22px", letterSpacing: 1,
            transform: `scale(${0.6 + 0.4 * labelPop})`, opacity: Math.min(1, labelPop * 1.5) }}>{label[2]}</div>
        </div>
      )}
      {info && np > 0.01 && (
        <div style={{ position: "absolute", top: 120 - (1 - np) * 260, width: "100%", display: "flex", justifyContent: "center" }}>
          <div style={{ width: 760, height: 150, background: "rgba(250,250,252,.96)", borderRadius: 30, display: "flex", alignItems: "center", gap: 26,
            padding: "0 26px", boxShadow: "0 8px 30px rgba(0,0,0,.35)" }}>
            <div style={{ width: 104, height: 104, borderRadius: 18, background: "linear-gradient(135deg,#3a3d8c,#2f8f8a)", display: "flex",
              alignItems: "center", justifyContent: "center", color: "#ffd23f", fontSize: 64, fontWeight: 900 }}>{info[2]}</div>
            <div>
              <div style={{ fontSize: 40, fontWeight: 900, color: "#111" }}>{info[0]}</div>
              <div style={{ fontSize: 30, fontWeight: 600, color: "#555" }}>{info[1]}</div>
            </div>
          </div>
        </div>
      )}
      {sub && (
        <div style={{ position: "absolute", top: 1430, width: "100%", display: "flex", justifyContent: "center", padding: "0 70px", boxSizing: "border-box" }}>
          <div style={{ color: "#fff", fontSize: 66, fontWeight: 800, textAlign: "center", lineHeight: 1.15, WebkitTextStroke: "10px #000",
            paintOrder: "stroke fill", opacity: subPop, transform: `translateY(${(1 - subPop) * 10}px)` }}>{sub}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};


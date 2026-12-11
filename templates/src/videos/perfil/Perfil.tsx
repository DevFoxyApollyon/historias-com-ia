// Identidade visual das contas (foto de perfil, capas de destaque do Instagram, banner do YouTube), desenhada com os
// mesmos bonecos dos vídeos. Render: node scripts/perfil.mjs  (sai em ../out/perfil/, fora do git).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen, bodyFront, GAROTO, Outfit, FrontOpts } from "../comum/toon";
import { ARQUETIPOS } from "../comum/games";

const FONTE = "Inter, 'Segoe UI', Arial, sans-serif";

/** boneco do kit desenhado em canvas; `w` = largura na tela (o desenho é 600 x 1000) */
const Boneco: React.FC<{ o: Outfit; f: FrontOpts; w: number; style?: React.CSSProperties }> = ({ o, f, w, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!, k = (2 * w) / 600, g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, 0, 0);
    bodyFront(new Pen(g), o, { mode: "stand", ...f });
  }, [o, f, w]);
  return <canvas ref={ref} width={2 * w} height={(2 * w * 1000) / 600} style={{ position: "absolute", width: w, height: (w * 1000) / 600, ...style }} />;
};

/** céu de pontinhos (estrelas / poeira), fixo */
const Pontos: React.FC<{ n: number; cor: string; seed: number }> = ({ n, cor, seed }) => {
  let s = seed; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return <>{Array.from({ length: n }, (_, i) => { const t = 3 + r() * 6; return <div key={i} style={{ position: "absolute", left: `${r() * 100}%`, top: `${r() * 100}%`, width: t, height: t, borderRadius: "50%", background: cor, opacity: 0.25 + r() * 0.6 }} />; })}</>;
};

// ---------- foto de perfil (1080 x 1080; o Instagram e o YouTube cortam em círculo) ----------
export const PerfilMusica: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, #6a5ad0 0%, #2a2160 48%, #120e2a 100%)", overflow: "hidden" }}>
    <Pontos n={40} cor="#fff6d8" seed={7} />
    <div style={{ position: "absolute", left: 200, top: 120, width: 680, height: 680, borderRadius: "50%", background: "radial-gradient(circle, #ffd84a55 0%, #ffd84a00 65%)" }} />
    <Boneco o={GAROTO} f={{ expr: "smile_closed", fone: "orelha", foneCor: "#2f7de1", maos: "orelha", sinal: "nota", sinalT: 0.5 }} w={850} style={{ left: 115, top: -170 }} />
  </AbsoluteFill>
);

export const PerfilGames: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #7a2a2a 0%, #3a1216 50%, #12080a 100%)", overflow: "hidden" }}>
    <Pontos n={30} cor="#ffb070" seed={11} />
    <div style={{ position: "absolute", left: 160, top: 100, width: 760, height: 760, borderRadius: "50%", background: "radial-gradient(circle, #ff7a3a44 0%, #ff7a3a00 65%)" }} />
    <Boneco o={{ ...GAROTO, jacket: "#3a4030", hoodie: false, colete: "#5a5a3a", luvas: "#2a2420" } as Outfit} f={{ expr: "determined" }} w={850} style={{ left: 115, top: -170 }} />
  </AbsoluteFill>
);

// ---------- capas de destaque do Instagram (1080 x 1920; o Instagram mostra só o círculo do meio) ----------
export const DESTAQUES = [
  { nome: "Pedidos", icone: "?", cor: "#ffd84a" },
  { nome: "Casal", icone: "♥", cor: "#ff7a9a" },
  { nome: "Sad", icone: "☂", cor: "#8fb4ff" },
  { nome: "Amizade", icone: "★", cor: "#7ae0b0" },
  { nome: "Bastidores", icone: "✎", cor: "#c9a7ff" },
] as const;
export const Destaque: React.FC<{ i: number }> = ({ i }) => {
  const d = DESTAQUES[i];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #2a2160 0%, #120e2a 70%)", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 640, height: 640, borderRadius: "50%", border: `16px solid ${d.cor}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 80px ${d.cor}55` }}>
        <div style={{ color: d.cor, fontSize: 380, fontWeight: 900, fontFamily: `'Segoe UI Symbol', ${FONTE}`, lineHeight: 1, marginTop: -20 }}>{d.icone}</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- banner do YouTube (2560 x 1440; área que aparece em todo aparelho: 1546 x 423 no centro) ----------
const ELENCO_GAMES: { o: Outfit; expr: FrontOpts["expr"] }[] = [
  { o: ARQUETIPOS.policial, expr: "determined" },
  { o: ARQUETIPOS.sobreviventeGarota, expr: "smile_closed" },
  { o: ARQUETIPOS.sobrevivente, expr: "determined" },
  { o: ARQUETIPOS.agente, expr: "neutral" },
];
export const BannerYouTube: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg, #1a0a0e 0%, #3a1216 55%, #12080a 100%)", overflow: "hidden" }}>
    <Pontos n={90} cor="#ffb070" seed={5} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 640, height: 160, background: "radial-gradient(ellipse at 50% 50%, #ff7a3a33 0%, #ff7a3a00 70%)" }} />
    {/* área segura: 1546 x 423 centrada (x 507-2053, y 508-931) */}
    <div style={{ position: "absolute", left: 507, top: 508, width: 1546, height: 423 }}>
      <div style={{ position: "absolute", left: 0, top: 70, fontFamily: FONTE, fontWeight: 900, lineHeight: 1 }}>
        <div style={{ color: "#fff", fontSize: 96, letterSpacing: -1 }}>A HISTÓRIA DOS</div>
        <div style={{ color: "#ffd84a", fontSize: 150, letterSpacing: -2 }}>GAMES</div>
        <div style={{ color: "#f0d8c8", fontSize: 40, fontWeight: 700, marginTop: 18 }}>cada jogo contado em 1 minuto, em animação</div>
      </div>
      {ELENCO_GAMES.map((x, i) => (
        <Boneco key={i} o={x.o} f={{ expr: x.expr }} w={260} style={{ left: 830 + i * 150, top: -14 + (i % 2) * 10 }} />
      ))}
    </div>
  </AbsoluteFill>
);

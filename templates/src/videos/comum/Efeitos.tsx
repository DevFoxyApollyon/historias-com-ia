import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

// Efeitos de "desenho feito à mão" por cima da cena (estudo do @nandupal_anime, usuário 09/12/2026):
// o que tira a cara de IA não é mais movimento liso, é o contrário: poses que seguram, troca de desenho "em dois"
// (a cada 2 quadros), estalo rápido no golpe, linhas de velocidade e fundo chapado com símbolos no momento da emoção.
// Tudo aqui anda em degraus (12 desenhos por segundo) e treme um pouquinho como traço de lápis (boil).
//
// <Impacto de={quadro} /> ............ golpe/susto/revelação: 2 quadros de clarão + linhas de velocidade que somem em ~0,5 s
// <FundoEmocao de={q} ate={q2} simbolo="?" cor="#f07a7a" /> ... troca o fundo por cor chapada com símbolos ("?" dúvida,
//      "!" susto, "coracao" paixão, "gota" vergonha, "raio" raiva, "nuvem" tristeza), com um buraco oval onde fica o boneco.
// <Tremor de={q} ate={q2}> ... </Tremor> ... a tela inteira treme em degraus (susto, batida, porta batendo).

const sorte = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
/** quadro em degraus: troca o desenho a cada `cada` quadros (em dois = 2) */
const degrau = (f: number, cada = 2) => Math.floor(f / cada);

type Centro = { x?: number; y?: number };

/** linhas de velocidade em volta de um centro (concentração de mangá) + clarão branco nos 2 primeiros quadros */
export const Impacto: React.FC<{ de: number; dur?: number; cor?: string; flash?: string } & Centro> = ({ de, dur = 14, cor = "#ffffff", flash = "#ffffff", x = 540, y = 900 }) => {
  const f = useCurrentFrame() - de;
  if (f < 0 || f >= dur) return null;
  const d = degrau(f), u = f / dur, n = 46;
  const linhas = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (sorte(i + d * 7) - 0.5) * 0.09;
    const r0 = 470 + sorte(i * 3 + d) * 240 + u * 160, r1 = 1150, w = 10 + sorte(i * 5 + d) * 26;
    const c = Math.cos(a), s = Math.sin(a), px = -s * w, py = c * w;
    linhas.push(`M${x + c * r0},${y + s * r0} L${x + c * r1 + px},${y + s * r1 + py} L${x + c * r1 - px},${y + s * r1 - py} Z`);
  }
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {f < 2 && <AbsoluteFill style={{ background: flash, opacity: f === 0 ? 0.85 : 0.45 }} />}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 1 - u * u }}>
        <path d={linhas.join(" ")} fill={cor} stroke="#000" strokeWidth={3} strokeLinejoin="round" />
      </svg>
    </AbsoluteFill>
  );
};

export type Simbolo = "?" | "!" | "coracao" | "gota" | "raio" | "nuvem";
const desenhaSimbolo = (s: Simbolo, x: number, y: number, k: number, cor: string, i: number) => {
  const st = { fill: cor, stroke: "rgba(0,0,0,0.0)" };
  if (s === "?" || s === "!") return <text key={i} x={x} y={y} fontSize={150 * k} textAnchor="middle" dominantBaseline="middle" fontFamily="'Arial Black', Impact, sans-serif" fontWeight={900} {...st}>{s}</text>;
  if (s === "coracao") return <path key={i} transform={`translate(${x},${y}) scale(${k})`} d="M0,40 C-70,-10 -45,-70 0,-30 C45,-70 70,-10 0,40 Z" {...st} />;
  if (s === "gota") return <path key={i} transform={`translate(${x},${y}) scale(${k})`} d="M0,-55 C25,-15 38,8 38,25 A38,38 0 0 1 -38,25 C-38,8 -25,-15 0,-55 Z" {...st} />;
  if (s === "raio") return <path key={i} transform={`translate(${x},${y}) scale(${k})`} d="M-10,-60 L30,-60 L8,-8 L34,-8 L-22,62 L-4,8 L-30,8 Z" {...st} />;
  return <path key={i} transform={`translate(${x},${y}) scale(${k})`} d="M-50,20 A28,28 0 0 1 -30,-22 A36,36 0 0 1 28,-26 A26,26 0 0 1 52,20 Z" {...st} />;
};
const clareia = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), c = (v: number) => Math.round(v + (255 - v) * k);
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

/** fundo da emoção: cor chapada + símbolos em grade torta que tremem em degraus; o boneco aparece pelo buraco oval */
export const FundoEmocao: React.FC<{ de: number; ate: number; simbolo?: Simbolo; cor?: string; buraco?: { x: number; y: number; rx: number; ry: number } }> = ({
  de, ate, simbolo = "?", cor = "#f07a7a", buraco = { x: 540, y: 1050, rx: 380, ry: 620 },
}) => {
  const f = useCurrentFrame();
  if (f < de || f >= ate) return null;
  const d = degrau(f - de), entra = Math.min(1, (f - de) / 3), sai = Math.min(1, (ate - f) / 3);
  const itens = [];
  let i = 0;
  for (let gy = 0; gy < 8; gy++) for (let gx = 0; gx < 4; gx++, i++) {
    const x = 135 + gx * 270 + (gy % 2) * 135 + (sorte(i + d) - 0.5) * 10, y = 120 + gy * 240 + (sorte(i * 2 + d) - 0.5) * 10;
    itens.push(desenhaSimbolo(simbolo, x, y, 0.8 + sorte(i * 3) * 0.5, clareia(cor, 0.45), i));
  }
  const id = `furo${de}`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: Math.min(entra, sai) }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <mask id={id}>
            <rect width={1080} height={1920} fill="#fff" />
            <ellipse cx={buraco.x} cy={buraco.y} rx={buraco.rx} ry={buraco.ry} fill="#000" />
          </mask>
        </defs>
        <g mask={`url(#${id})`}>
          <rect width={1080} height={1920} fill={cor} />
          {itens}
        </g>
        <ellipse cx={buraco.x} cy={buraco.y} rx={buraco.rx} ry={buraco.ry} fill="none" stroke="#241726" strokeWidth={10} />
      </svg>
    </AbsoluteFill>
  );
};

/** tremor da tela em degraus (susto, batida): envolve a cena */
export const Tremor: React.FC<{ de: number; ate: number; forca?: number; children: React.ReactNode }> = ({ de, ate, forca = 18, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const on = f >= de && f < ate, d = degrau(f, 2), k = on ? forca * (1 - (f - de) / Math.max(1, ate - de) * 0.6) : 0;
  const dx = on ? (sorte(d) - 0.5) * 2 * k : 0, dy = on ? (sorte(d + 9) - 0.5) * 2 * k : 0;
  void fps;
  return <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${on ? 1.03 : 1})` }}>{children}</AbsoluteFill>;
};

/** demonstração (composição "EfeitosDemo", 90 quadros): 0-29 fundo "?" | 30-59 impacto + tremor | 60-89 fundo coração */
export const EfeitosDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#2a3a6a, #6a4a7a)" }}>
    <Tremor de={30} ate={40}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 360, height: 900, borderRadius: 180, background: "#24242c", border: "10px solid #241726" }} />
      </AbsoluteFill>
    </Tremor>
    <FundoEmocao de={0} ate={30} simbolo="?" cor="#f07a7a" />
    <Impacto de={30} />
    <FundoEmocao de={60} ate={90} simbolo="coracao" cor="#ff9ac0" />
  </AbsoluteFill>
);

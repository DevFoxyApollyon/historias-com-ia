import React from "react";
import { AbsoluteFill } from "remotion";

// Acabamento pintado por cima do 3D (estilo próprio, tira a cara de "render de IA"):
// grão de papel/lápis, vinheta suave, vazamento de luz quente vindo de um canto e névoa de cor na base.
// Uso: <ThreeCanvas .../> e logo depois <Acabamento luz="#ffb060" canto="topoDir" />  (sempre por cima do 3D, por baixo das legendas)
export type Canto = "topoEsq" | "topoDir" | "baixoEsq" | "baixoDir";
const POS: Record<Canto, string> = { topoEsq: "8% 6%", topoDir: "92% 6%", baixoEsq: "8% 94%", baixoDir: "92% 94%" };

export const Acabamento: React.FC<{ luz?: string; canto?: Canto; grao?: number; vinheta?: number; nevoa?: string; forca?: number; seed?: number }> = ({
  luz = "#ffb060", canto = "topoDir", grao = 0.16, vinheta = 0.45, nevoa, forca = 0.55, seed = 3,
}) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {/* vazamento de luz (tela) */}
    <AbsoluteFill style={{ background: `radial-gradient(circle at ${POS[canto]}, ${luz} 0%, ${luz}00 55%)`, mixBlendMode: "screen", opacity: forca }} />
    {/* névoa colorida embaixo: assenta os pés no chão e esconde a borda do mundo */}
    {nevoa && <AbsoluteFill style={{ background: `linear-gradient(0deg, ${nevoa} 0%, ${nevoa}00 28%)`, opacity: 0.55 }} />}
    {/* vinheta */}
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,5,20,${vinheta}) 100%)` }} />
    {/* grão de papel / lápis (estático: o mesmo em todo quadro, como papel de verdade) */}
    <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: grao * 3 }}>
      <filter id={`grao${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="100%" height="100%" filter={`url(#grao${seed})`} />
    </svg>
  </AbsoluteFill>
);

// Transições pintadas (no lugar de corte seco ou fade "de IA"): a tela é coberta por pinceladas de tinta ou por uma
// folha de outono gigante passando, e no meio (u = 0.5) o cenário troca por baixo.
// Uso: <Pincelada u={(frame - inicio) / 18} cor="#f4e8d0" />  ou  <FolhaPassa u={...} />  (u fora de 0..1 = nada)
// Troque o cenário quando u >= 0.5. 14-20 quadros a 30 fps.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { folha } from "./clima";

const sorte = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const W = 1080, H = 1920;

/** faixa de tinta com borda áspera e cerdas (fios mais escuros/claros dentro) */
const faixa = (g: CanvasRenderingContext2D, x0: number, x1: number, y: number, h: number, inc: number, cor: string, seed: number) => {
  if (x1 - x0 < 2) return;
  g.save(); g.translate(0, y); g.rotate(inc);
  g.beginPath();
  const n = 40;
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; g.lineTo(x, -h / 2 + (sorte(seed + i) - 0.5) * h * 0.18); }
  // ponta arredondada e falhada no fim da pincelada
  for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI; g.lineTo(x1 + Math.cos(a) * h * 0.25 * (0.6 + sorte(seed + 50 + k) * 0.5), Math.sin(a) * h / 2); }
  for (let i = n; i >= 0; i--) { const x = x0 + ((x1 - x0) * i) / n; g.lineTo(x, h / 2 + (sorte(seed + 100 + i) - 0.5) * h * 0.18); }
  g.closePath(); g.fillStyle = cor; g.fill();
  g.clip();
  for (let k = 0; k < 26; k++) { // cerdas
    const yy = -h / 2 + sorte(seed + 200 + k) * h;
    g.strokeStyle = sorte(seed + 300 + k) < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.12)"; g.lineWidth = 2 + sorte(seed + k) * 5;
    g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy + (sorte(seed + 400 + k) - 0.5) * 10); g.stroke();
  }
  g.restore();
};

export const Pincelada: React.FC<{ u: number; cor?: string; seed?: number }> = ({ u, cor = "#f2e6cf", seed = 1 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const g = ref.current.getContext("2d")!; g.clearRect(0, 0, W, H);
    if (u <= 0 || u >= 1) return;
    const N = 9, h = H / N * 1.5;
    for (let i = 0; i < N; i++) {
      const y = (i + 0.5) * (H / N), atraso = (i % 3) * 0.05 + sorte(seed + i) * 0.05, inc = (sorte(seed * 3 + i) - 0.5) * 0.12;
      if (u < 0.5) { const p = clamp01((u / 0.5 - atraso) / 0.7); faixa(g, -200, -200 + p * (W + 600), y, h, inc, cor, seed * 1000 + i * 37); }
      else { const p = clamp01(((u - 0.5) / 0.5 - atraso) / 0.7); faixa(g, -200 + p * (W + 600), W + 400, y, h, inc, cor, seed * 1000 + i * 37); }
    }
  }, [u, cor, seed]);
  if (u <= 0 || u >= 1) return null;
  return <AbsoluteFill><canvas ref={ref} width={W} height={H} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>;
};

/** folha de outono gigante girando na frente da câmera + folhinhas em volta; cobre a tela no meio */
export const FolhaPassa: React.FC<{ u: number; cores?: [string, string]; seed?: number }> = ({ u, cores = ["#ffb040", "#c8402a"], seed = 1 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const g = ref.current.getContext("2d")!; g.clearRect(0, 0, W, H);
    if (u <= 0 || u >= 1) return;
    for (let k = 0; k < 14; k++) { // folhinhas voando na frente
      const p = clamp01(u * 1.3 - sorte(seed + k) * 0.3), x = -200 + p * (W + 400) + Math.sin(p * 6 + k) * 80, y = H * (0.9 - p * 0.9) + (sorte(seed + 20 + k) - 0.5) * H * 0.8;
      g.save(); g.translate(x, y); g.rotate(p * 8 + k); folha(g, 0, 0, 40 + sorte(seed + 40 + k) * 60, k % 2 ? cores[0] : "#f0d060", cores[1]); g.restore();
    }
    const s = Math.sin(u * Math.PI), r = 120 + s * 2100, x = W * (0.1 + 0.8 * u), y = H * (0.85 - 0.7 * u);
    g.save(); g.translate(x, y); g.rotate(-0.6 + u * 1.8); folha(g, 0, 0, r, cores[0], cores[1]); g.restore();
    if (u > 0.4 && u < 0.6) { g.fillStyle = cores[1]; g.globalAlpha = 1 - Math.abs(u - 0.5) / 0.1; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } // garante a cobertura na troca
  }, [u, cores, seed]);
  if (u <= 0 || u >= 1) return null;
  return <AbsoluteFill><canvas ref={ref} width={W} height={H} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>;
};

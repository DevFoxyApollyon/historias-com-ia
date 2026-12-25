// "ResidentEvil1v2": Resident Evil 1 refeito no molde (mesma história e mesmo áudio do vídeo de dezembro). Julho de 1998:
// a equipe Bravo some na floresta; a Alpha (Chris, Jill, Barry, Wesker) foge dos cães para a mansão; o zumbi ajoelhado no
// corredor; o laboratório da Umbrella e o T-vírus; o Wesker era o traidor; o Tyrant ataca quem o acordou; o piloto volta e
// o lança-foguetes acaba com tudo; 1996, Shinji Mikami; o monstro é quem assina os papéis.
// Roteiro: roteiros/games/resident-evil-1-2.md (fora do git).
// Tempos em segundos da NARRAÇÃO (palavras.json). Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs ResidentEvil1v2
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { Outfit } from "../comum/toon";
import { vestirDeJogo } from "../comum/games";

// ---------------- elenco (roupas e cores do jogo, no traço do canal) ----------------
// Chris: camiseta e colete verdes do S.T.A.R.S., cabelo castanho curto, luvas, coldre
const CHRIS: Outfit = vestirDeJogo("soldado", { jacket: "#5a7a4a", colete: "#3e5636", pants: "#3a4636", boots: "#241e1a", hat: "tufos", hair: "#3a2a1e",
  luvas: "#2a2420", coldre: "#2a2420", cinturao: "#3a3024", skin: "#ecc49c", seed: 111 });
// Jill: boina e blusa azuis, colete azul-escuro com ombreiras, cabelo castanho curto
const JILL: Outfit = vestirDeJogo("aventureira", { jacket: "#3a5a8e", colete: "#26385a", ombreira: "#26385a", pants: "#2a3046", boots: "#2a2220",
  hat: "beanie", cap: "#2e4a7a", hair: "#4a2e22", mochila: undefined, luvas: "#2a2420", coldre: "#2a2420", cinturao: "#2a2420", skin: "#f4d0ac", seed: 113 });
// Barry: colete vermelho, cabelo e barba ruivos
const BARRY: Outfit = vestirDeJogo("soldado", { jacket: "#4a4a50", colete: "#8a2e28", pants: "#3a3a40", boots: "#241e1a", hat: "hair", hair: "#a8562c",
  barba: "#a8562c", luvas: "#2a2420", skin: "#eab48c", seed: 115 });
// Wesker: loiro penteado para trás, óculos escuros, roupa preta, cara de vilão
const WESKER: Outfit = vestirDeJogo("agente", { jacket: "#1c1e24", pants: "#1c1e24", boots: "#111114", hat: "hair", hair: "#e8c868", glasses: "#0c0c10",
  luvas: "#111114", skin: "#f3d2b0", vilao: true, seed: 117 } as Partial<Outfit>);
// a equipe Bravo: uniforme verde-oliva
const BRAVO1: Outfit = vestirDeJogo("soldado", { jacket: "#6a6a44", colete: "#4a4a30", hair: "#2a1e18", skin: "#e6be96", seed: 119 });
const BRAVO2: Outfit = vestirDeJogo("soldado", { jacket: "#6a6a44", colete: "#4a4a30", hat: "cap", cap: "#4a4a30", hair: "#5a3a24", skin: "#f2cca8", seed: 121 });
// o policial de Raccoon City (o gancho)
const POLICIAL: Outfit = vestirDeJogo("policial", { skin: "#e4bc94", seed: 123 });
// zumbis: roupa rasgada, pele verde-cinza, olho vermelho
const ZUMBI: Outfit = vestirDeJogo("sobrevivente", { jacket: "#5e5a4c", aberta: "#8a8270", pants: "#3e3a34", mochila: undefined, barba: undefined, hair: "#2e2a24",
  skin: "#a7b394", olhos: "#ff2a1e", seed: 125 });
const ZUMBI2: Outfit = vestirDeJogo("sobrevivente", { jacket: "#6a4a44", aberta: undefined, pants: "#34383e", mochila: undefined, barba: undefined, hat: "hair", hair: "#4a3a2a",
  skin: "#9fae95", olhos: "#ff2a1e", seed: 127 });
// o Tyrant: grandão, pele clara, garra
const TYRANT: Outfit = { jacket: "#c8b0ae", pants: "#4a3a46", boots: "#2a2224", hat: "tufos", hair: "#b8a09e", skin: "#cdb7b4", olhos: "#ff2a1e", vilao: true, fofo: true, seed: 129 };
// o executivo (quem assina os papéis): terno escuro, gravata vermelha, cabelo grisalho
const EXEC: Outfit = vestirDeJogo("agente", { jacket: "#22252e", pants: "#22252e", hat: "hair", hair: "#8a8a90", gola: "#f2f0ea", golaForma: "camisa", gravata: "#7a1e24",
  luvas: undefined, coldre: undefined, belt: undefined, skin: "#e9c9a8", vilao: true, seed: 131 } as Partial<Outfit>);

const PIST = () => ({ prop: "pistol" as const });

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#140e18";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const noite = (g: CanvasRenderingContext2D, a: string, b: string) => {
  const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
};
const tronco = (g: CanvasRenderingContext2D, x: number, w: number, cor: string) => {
  g.fillStyle = cor; g.beginPath(); g.moveTo(x - w, 1920); g.lineTo(x - w * 0.6, 0); g.lineTo(x + w * 0.6, 0); g.lineTo(x + w, 1920); g.closePath(); g.fill(); g.stroke();
};

/** a fita da polícia esticada entre as árvores, lanterna cortando a névoa */
const Fita: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    noite(g, "#16202a", "#06090e");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    // feixe da lanterna
    g.fillStyle = "rgba(240,236,200,0.12)"; g.beginPath(); g.moveTo(1080, 1500); g.lineTo(-100, 700); g.lineTo(-100, 1250); g.closePath(); g.fill();
    tronco(g, 150, 90, "#1e1a1c"); tronco(g, 930, 110, "#1e1a1c");
    // chão
    g.fillStyle = "#1a1e16"; g.beginPath(); g.rect(-20, 1500, 1120, 440); g.fill(); g.stroke();
    // a fita: duas faixas amarelas com tarjas pretas (sem texto)
    const fita = (y0: number, y1: number, ond: number) => {
      g.save(); g.beginPath(); g.moveTo(150, y0); g.quadraticCurveTo(540, y0 + ond + Math.sin(t * 3) * 10, 930, y1);
      g.lineTo(930, y1 + 90); g.quadraticCurveTo(540, y0 + ond + 90 + Math.sin(t * 3) * 10, 150, y0 + 90); g.closePath();
      g.fillStyle = "#f2c62a"; g.fill(); g.stroke(); g.clip();
      g.fillStyle = INK; for (let x = 100; x < 1000; x += 120) { g.beginPath(); g.moveTo(x, y0 - 200); g.lineTo(x + 50, y0 - 200); g.lineTo(x + 10, y0 + 400); g.lineTo(x - 40, y0 + 400); g.closePath(); g.fill(); }
      g.restore();
    };
    fita(820, 760, 120); fita(1120, 1180, 80);
    // névoa
    g.fillStyle = "rgba(160,180,190,0.10)"; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(((i * 300 + t * 60) % 1400) - 160, 1450 + i * 30, 360, 60, 0, 0, 7); g.fill(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** os cães deformados: vultos baixos no mato escuro, olhos vermelhos, dentes */
const Caes: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    noite(g, "#0e1418", "#040608");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    tronco(g, 90, 80, "#161416"); tronco(g, 1000, 90, "#161416");
    const cao = (x: number, y: number, s: number, avanca: number) => {
      g.save(); g.translate(x, y + avanca); g.scale(s, s);
      g.fillStyle = "#3a2a2a"; // corpo magro, costelas
      g.beginPath(); g.ellipse(0, 0, 240, 110, 0, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = "#6a3a3a"; g.lineWidth = 8; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-60 + i * 50, -60); g.quadraticCurveTo(-40 + i * 50, 0, -60 + i * 50, 60); g.stroke(); }
      g.strokeStyle = INK; g.lineWidth = 12 + k;
      // cabeça baixa vindo pra câmera
      g.fillStyle = "#4a3030"; g.beginPath(); g.ellipse(170, 40, 130, 100, 0.2, 0, 7); g.fill(); g.stroke();
      // boca aberta com dentes
      g.fillStyle = "#5a0e12"; g.beginPath(); g.ellipse(200, 110, 80, 40, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#f2ecd8"; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(140 + i * 28, 80); g.lineTo(154 + i * 28, 112); g.lineTo(168 + i * 28, 80); g.closePath(); g.fill(); }
      // olhos vermelhos
      g.fillStyle = "#ff2a1e"; g.beginPath(); g.ellipse(130, 10, 22, 14, 0, 0, 7); g.ellipse(220, 10, 22, 14, 0, 0, 7); g.fill(); g.stroke();
      // orelhas
      g.fillStyle = "#3a2a2a"; g.beginPath(); g.moveTo(100, -40); g.lineTo(80, -140); g.lineTo(150, -60); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(230, -50); g.lineTo(270, -150); g.lineTo(280, -40); g.closePath(); g.fill(); g.stroke();
      g.restore();
    };
    cao(260, 820, 0.7, 0); cao(620, 1260, 1.25, Math.min(80, t * 120));
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o helicóptero indo embora no céu da noite, sem eles */
const Helicoptero: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    noite(g, "#1a2a44", "#0a1020");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.fillStyle = "#e8ecd8"; g.beginPath(); g.arc(820, 380, 90, 0, 7); g.fill(); g.stroke(); // lua
    // copas das árvores embaixo
    g.fillStyle = "#0c1410"; g.beginPath(); g.moveTo(-20, 1920); for (let x = -20; x <= 1100; x += 90) g.lineTo(x, 1420 - ((x * 37) % 200)); g.lineTo(1100, 1920); g.closePath(); g.fill(); g.stroke();
    // o helicóptero subindo e diminuindo
    const s = 1 - Math.min(0.6, t * 0.3), x = 480 - t * 120, y = 1000 - t * 260;
    g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.12);
    g.fillStyle = "#3a3e46"; g.beginPath(); g.ellipse(0, 0, 210, 100, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(170, -20); g.lineTo(480, -40); g.lineTo(480, 10); g.lineTo(170, 40); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#9ac8e0"; g.beginPath(); g.ellipse(-90, -10, 80, 55, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-120, 100); g.lineTo(-140, 150); g.moveTo(80, 100); g.lineTo(100, 150); g.moveTo(-200, 150); g.lineTo(160, 150); g.stroke();
    const r = (t * 40) % Math.PI; g.lineWidth = 16; g.beginPath(); g.moveTo(-330 * Math.cos(r), -120); g.lineTo(330 * Math.cos(r), -120); g.stroke();
    g.fillStyle = "#ff4030"; g.beginPath(); g.arc(470, -20, 16, 0, 7); g.fill();
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a mansão abandonada no fim da trilha, uma única janela acesa */
const Mansao: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    noite(g, "#1a2236", "#080a12");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    const z = 1 + t * 0.04; g.save(); g.translate(540, 1100); g.scale(z, z); g.translate(-540, -1100);
    g.fillStyle = "#2a2630"; // corpo central + alas
    g.beginPath(); g.rect(260, 760, 560, 560); g.fill(); g.stroke();
    g.beginPath(); g.rect(40, 900, 240, 420); g.fill(); g.stroke(); g.beginPath(); g.rect(800, 900, 240, 420); g.fill(); g.stroke();
    g.fillStyle = "#3a3440"; g.beginPath(); g.moveTo(230, 770); g.lineTo(540, 560); g.lineTo(850, 770); g.closePath(); g.fill(); g.stroke(); // frontão
    // janelas escuras e uma acesa
    for (const [x, y] of [[320, 860], [450, 860], [580, 860], [710, 860], [80, 980], [180, 980], [840, 980], [940, 980]]) {
      const acesa = x === 580 && y === 860; g.fillStyle = acesa ? "#ffd27a" : "#141218"; g.beginPath(); g.rect(x, y, 70, 110); g.fill(); g.stroke();
      if (acesa) { g.fillStyle = "rgba(255,210,122,0.18)"; g.beginPath(); g.arc(x + 35, y + 55, 160 + 10 * Math.sin(t * 8), 0, 7); g.fill(); }
    }
    g.fillStyle = "#1a1416"; g.beginPath(); g.roundRect(480, 1120, 120, 200, [60, 60, 0, 0]); g.fill(); g.stroke(); // porta
    g.restore();
    // árvores secas na frente
    tronco(g, 40, 70, "#0c0c10"); tronco(g, 1050, 80, "#0c0c10");
    g.fillStyle = "#10140e"; g.beginPath(); g.rect(-20, 1500, 1120, 440); g.fill(); g.stroke();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o T-vírus: ampola com líquido verde brilhando na mão de luva */
const Ampola: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    noite(g, "#d8eef0", "#8ab8c0");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.fillStyle = "rgba(120,255,140,0.25)"; g.beginPath(); g.arc(540, 900, 330 + 15 * Math.sin(t * 6), 0, 7); g.fill();
    g.save(); g.translate(540, 900); g.rotate(-0.25);
    g.fillStyle = "#e8f4f4"; g.beginPath(); g.roundRect(-90, -330, 180, 620, 60); g.fill(); g.stroke(); // vidro
    g.fillStyle = "#5ae07a"; g.beginPath(); g.roundRect(-72, -60 + 8 * Math.sin(t * 4), 144, 330, [0, 0, 50, 50]); g.fill(); g.stroke(); // líquido
    g.fillStyle = "#c8f8d0"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-40 + (i * 23) % 80, 240 - ((t * 160 + i * 70) % 300), 10, 0, 7); g.fill(); }
    g.fillStyle = "#3a3e46"; g.beginPath(); g.roundRect(-110, -380, 220, 90, 20); g.fill(); g.stroke(); // tampa
    g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.roundRect(-60, -280, 30, 400, 15); g.fill();
    g.restore();
    // mão de luva embaixo
    g.fillStyle = "#2a2420"; g.beginPath(); g.ellipse(560, 1300, 260, 150, -0.2, 0, 7); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(380 + i * 90, 1140 - (i === 0 ? -40 : 0), 70, 170, 35); g.fill(); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o lança-foguetes caindo do helicóptero no telhado */
const Lanca: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    noite(g, "#3a2a44", "#d86a3a");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    // fogo da mansão lá embaixo
    g.fillStyle = "#ffb040"; g.beginPath(); g.moveTo(-20, 1920); for (let x = -20; x <= 1100; x += 80) g.lineTo(x, 1600 - 120 * Math.abs(Math.sin(x * 0.02 + t * 6))); g.lineTo(1100, 1920); g.closePath(); g.fill();
    // a porta aberta do helicóptero no alto
    g.fillStyle = "#3a3e46"; g.beginPath(); g.rect(-20, -20, 1120, 300); g.fill(); g.stroke();
    g.fillStyle = "#141218"; g.beginPath(); g.rect(300, 120, 480, 200); g.fill(); g.stroke();
    // o lança-foguetes girando na queda
    const y = 360 + Math.min(1, t / 1.1) * 880;
    g.save(); g.translate(540, y); g.rotate(0.3 + t * 2.2);
    g.fillStyle = "#4a5a3a"; g.beginPath(); g.roundRect(-330, -55, 660, 110, 30); g.fill(); g.stroke();
    g.fillStyle = "#2a3020"; g.beginPath(); g.roundRect(-350, -70, 90, 140, 20); g.fill(); g.stroke(); g.beginPath(); g.roundRect(260, -70, 90, 140, 20); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(-40, 50, 60, 120, 14); g.fill(); g.stroke(); // empunhadura
    g.fillStyle = "#e8c040"; g.beginPath(); g.rect(-150, -55, 40, 110); g.fill(); g.stroke();
    g.restore();
    // riscos de velocidade
    g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 6; for (let i = 0; i < 6; i++) { const x = 380 + i * 60; g.beginPath(); g.moveTo(x, y - 380); g.lineTo(x, y - 200); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** os papéis: a caneta assina embaixo de uma pilha de folhas (sem texto, sem logo) */
const Papeis: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    noite(g, "#3a3640", "#1a1820");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.fillStyle = "#5a3a28"; g.beginPath(); g.rect(-20, 600, 1120, 1400); g.fill(); g.stroke(); // mesa
    g.fillStyle = "#f2eee4"; for (let i = 2; i >= 0; i--) { g.save(); g.translate(540 + i * 18, 1100 - i * 14); g.rotate(-0.06 + i * 0.05); g.beginPath(); g.rect(-300, -400, 600, 800); g.fill(); g.stroke(); g.restore(); }
    g.strokeStyle = "#a8a4a0"; g.lineWidth = 8; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(300, 780 + i * 60); g.lineTo(i % 3 === 2 ? 600 : 760, 780 + i * 60); g.stroke(); }
    // assinatura em curso (rabisco vermelho-escuro)
    const p = Math.min(1, t / 0.8); g.strokeStyle = "#5a0e12"; g.lineWidth = 10; g.beginPath();
    for (let i = 0; i <= 40 * p; i++) { const x = 330 + i * 9, y = 1350 + Math.sin(i * 0.7) * 30 - i * 0.8; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    // a caneta
    const px = 330 + 360 * p, py = 1350 + Math.sin(40 * p * 0.7) * 30 - 32 * p;
    g.strokeStyle = INK; g.lineWidth = 12 + k; g.save(); g.translate(px, py); g.rotate(-0.9);
    g.fillStyle = "#1a1a1e"; g.beginPath(); g.roundRect(0, -22, 360, 44, 20); g.fill(); g.stroke(); g.fillStyle = "#d8b040"; g.beginPath(); g.rect(260, -22, 30, 44); g.fill(); g.stroke(); g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "resident-evil-1-2",
  credito: "CAPCOM / RESIDENT EVIL",
  narracao: { fim: 89.26 },
  fimExtra: 1.8,
  banner: { t: 73.2, titulo: "Resident Evil", subtitulo: "Capcom", detalhe: "PlayStation · 1996", tipo: "games", imagem: "resident-evil-1-2/jogo.jpg", capitulo: 1, progresso: 0.2 },
  efeitos: {
    impactos: [18.4, 35.7, 54.0, 63.7, 71.0],
    fundos: [{ de: 35.8, ate: 37.0, simbolo: "!", cor: "#4a8a5a" }, { de: 54.1, ate: 55.6, simbolo: "!", cor: "#c05050" }],
    tremores: [18.4, 63.7, 71.0],
  },
  cenas: [
    { // 1. a fita da polícia na floresta; depois o policial, que encontrou os corpos
      a: 0, nome: "florestaMorta", etiqueta: "JULHO, 1998.",
      elenco: [{ quem: POLICIAL, seed: 123, lugar: "trilha", facing: 0, expr: [[0, "olhaLado"], [2.7, "worried"], [4.9, "assustado"], [6.2, "pained"]], maos: [[0, null], [4.9, "peito"]] }],
      cam: { mira: "trilha", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 },
      por_cima: (_s, t) => (t < 2.7 ? <Fita t={t} ate={2.7} /> : null) },
    { // 2. a equipe Bravo entra na floresta (indo embora, a câmera recua) e some na névoa
      a: 7.2, nome: "florestaTochas", etiqueta: "BRAVO.", trans: "pincel",
      elenco: [
        { quem: BRAVO1, seed: 119, lugar: "trilha", dx: -0.5, expr: "determined", anda: { vel: 0.55, dir: "vai" }, mais: PIST },
        { quem: BRAVO2, seed: 121, lugar: "trilha", dx: 0.5, dz: 0.4, expr: "nervous", anda: { vel: 0.55, dir: "vai" } },
      ],
      cam: { segue: 0, dist: 4.4, h: 1.6, alvoH: 1.0, fov: 48 } },
    { // 3. a equipe Alpha em fila: Chris, Jill, Barry e o capitão Wesker
      a: 12.5, nome: "florestaMorta", etiqueta: "ALPHA.", trans: "folha",
      elenco: [
        { quem: CHRIS, seed: 111, lugar: "trilha", dx: -1.1, dz: 1.0, facing: 1, expr: [[0, "determined"], [1.7, "smile_closed"], [3.9, "olhaLado"]], mais: PIST },
        { quem: JILL, seed: 113, lugar: "trilha", dx: -0.37, dz: 1.0, facing: 0, expr: [[0, "determined"], [2.4, "piscadinha"], [3.2, "stern"]] },
        { quem: BARRY, seed: 115, lugar: "trilha", dx: 0.37, dz: 1.0, facing: 0, expr: [[0, "stern"], [2.9, "smile"]] },
        { quem: WESKER, seed: 117, lugar: "trilha", dx: 1.1, dz: 1.0, facing: -1, expr: [[0, "stern"], [3.9, "linha"]], maos: "bolso" },
      ],
      cam: { mira: "trilha", dz: 1.0, dist: 6.6, h: 1.5, alvoH: 1.0, fov: 52, empurra: 0.02 } },
    { // 4. os cães deformados no escuro (close desenhado); Chris e Jill de arma em punho
      a: 17.4, nome: "florestaMorta", etiqueta: "OS CÃES.",
      elenco: [
        { quem: CHRIS, seed: 111, lugar: "trilha", dx: -0.7, facing: 1, expr: [[0, "assustado"], [1.8, "determined"]], mais: PIST },
        { quem: JILL, seed: 113, lugar: "trilha", dx: 0.7, facing: -1, expr: [[0, "shock"], [1.8, "sweat"]], mais: PIST },
      ],
      cam: { mira: "trilha", dist: 4.0, h: 1.3, alvoH: 1.0, fov: 48, empurra: 0.06 },
      por_cima: (_s, t) => (t < 1.3 ? <Caes t={t} ate={1.3} /> : null) },
    { // 5. um deles morre (Barry de luto), e o piloto foge: o helicóptero vai embora (close desenhado)
      a: 20.3, nome: "florestaMorta", etiqueta: "O PILOTO.",
      elenco: [
        { quem: BARRY, seed: 115, lugar: "trilha", dx: -0.7, facing: 1, expr: [[0, "pained"], [1.4, "olhosGrandes"], [3.0, "annoyed"]], maos: [[0, "peito"], [3.0, null]] },
        { quem: WESKER, seed: 117, lugar: "trilha", dx: 0.7, facing: -1, expr: [[0, "stern"], [3.0, "linha"]] },
      ],
      cam: { mira: "trilha", dist: 4.0, h: 1.3, alvoH: 1.0, fov: 48, empurra: 0.04 },
      por_cima: (_s, t) => (t > 1.4 && t < 3.0 ? <Helicoptero t={t - 1.4} ate={1.6} /> : null) },
    { // 6. sem saída, eles correm para a única luz da floresta; a mansão com uma janela acesa (close desenhado)
      a: 23.8, nome: "florestaTochas", etiqueta: "A MANSÃO.", trans: "pincel",
      elenco: [
        { quem: CHRIS, seed: 111, lugar: "trilha", dx: -0.5, dz: -3.0, expr: [[0, "nervous"], [1.6, "sweat"], [3.2, "olhosGrandes"]], anda: { vel: 1.0, dir: "vem" }, mais: PIST },
        { quem: JILL, seed: 113, lugar: "trilha", dx: 0.5, dz: -3.8, expr: [[0, "assustado"], [1.6, "worried"], [3.2, "surprised"]], anda: { vel: 1.0, dir: "vem" } },
      ],
      cam: { segue: 0, dist: 4.2, lado: 0.25, h: 1.3, alvoH: 0.9, fov: 48 },
      por_cima: (_s, t) => (t > 3.2 ? <Mansao t={t - 3.2} ate={9} /> : null) },
    { // 7. lá dentro, o silêncio: a sala da mansão, os quatro olhando em volta
      a: 28.8, nome: "casaAbandonada", etiqueta: "SILÊNCIO.", trans: "folha",
      elenco: [
        { quem: CHRIS, seed: 111, lugar: "centro", dx: -1.35, dz: 0.6, facing: 1, expr: [[0, "olhaLado"], [1.6, "nervous"]], mais: PIST },
        { quem: JILL, seed: 113, lugar: "centro", dx: -0.45, dz: 0.6, facing: 0, expr: [[0, "worried"], [1.9, "olhaLado"]] },
        { quem: BARRY, seed: 115, lugar: "centro", dx: 0.45, dz: 0.6, facing: 0, expr: [[0, "sweat"], [1.9, "nervous"]] },
        { quem: WESKER, seed: 117, lugar: "centro", dx: 1.35, dz: 0.6, facing: -1, expr: [[0, "linha"], [1.9, "stern"]] },
      ],
      cam: { mira: "centro", dz: 0.6, dist: 5.6, h: 1.9, alvoH: 1.0, fov: 52, empurra: 0.03 } },
    { // 8. no corredor, alguém ajoelhado de costas; ele vira devagar
      a: 31.7, nome: "corredorAzul", etiqueta: "O CORREDOR.", trans: "pincel",
      elenco: [{ quem: ZUMBI, seed: 125, lugar: "meio", dz: -1.5, facing: 0, expr: [[0, "linha"], [2.5, "zombie"]],
        mais: (t) => ({ mode: "ajoelha" as const, back: t < 2.5, headTilt: t < 2.5 ? 0.2 : 0 }) }],
      cam: { mira: "meio", dz: -1.5, dist: 2.6, h: 1.1, alvoH: 0.6, fov: 44, empurra: 0.06 } },
    { // 9. e não é mais gente: close do zumbi de olho vermelho, em pé
      a: 35.7, nome: "corredorAzul", etiqueta: "NÃO É GENTE.",
      elenco: [{ quem: ZUMBI, seed: 125, lugar: "meio", dz: -1.5, facing: 0, expr: "zombie", maos: "acenar" }],
      cam: { mira: "meio", dz: -1.5, dist: 2.2, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.1 } },
    { // 10. a mansão é uma armadilha: Jill na porta trancada, Chris de arma, zumbis vindo lá do fundo
      a: 37.0, nome: "corredorAzul", etiqueta: "ARMADILHA.",
      elenco: [
        { quem: JILL, seed: 113, lugar: "lado", dx: -0.2, dz: 1.2, facing: 1, expr: [[0, "annoyed"], [1.8, "pensativo"], [3.4, "worried"]], maos: [[0, "segurar"], [1.8, "rosto"], [3.4, null]] },
        { quem: CHRIS, seed: 111, lugar: "meio", dx: 0.6, dz: 0.4, facing: -1, expr: [[0, "worried"], [3.4, "determined"]], mais: PIST },
        { quem: ZUMBI2, seed: 127, lugar: "porta", dz: 4.0, expr: "zombie", anda: { vel: 0.45, dir: "vem" } },
      ],
      cam: { mira: "meio", dz: 0.4, dist: 4.4, h: 1.4, alvoH: 1.0, fov: 50, empurra: 0.04 } },
    { // 11. debaixo dela, o laboratório secreto da Umbrella
      a: 42.6, nome: "laboratorio", etiqueta: "UMBRELLA.", trans: "pincel",
      elenco: [
        { quem: CHRIS, seed: 111, lugar: "centro", dx: -0.7, dz: 0.5, facing: 1, expr: [[0, "olhosGrandes"], [2.5, "olhaLado"], [4.6, "stern"]], mais: PIST },
        { quem: JILL, seed: 113, lugar: "centro", dx: 0.7, dz: 0.5, facing: -1, expr: [[0, "surprised"], [2.5, "pensativo"], [4.6, "worried"]], maos: [[0, "peito"], [2.5, null]] },
      ],
      cam: { mira: "centro", dz: 0.5, dist: 4.4, h: 1.5, alvoH: 1.0, fov: 50, empurra: 0.04 } },
    { // 12. o T-vírus: a ampola verde (close desenhado); a Jill entende o que ele faz
      a: 49.1, nome: "laboratorio", etiqueta: "T-VÍRUS.",
      elenco: [{ quem: JILL, seed: 113, lugar: "centro", dz: 0.5, facing: 0, expr: [[0, "pensativo"], [2.0, "olhosGrandes"], [2.8, "assustado"]], maos: [[0, null], [2.8, "peito"]] }],
      cam: { mira: "centro", dz: 0.5, dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 },
      por_cima: (_s, t) => (t < 2.0 ? <Ampola t={t} ate={2.0} /> : null) },
    { // 13. o pior: o Wesker trabalhava para a Umbrella (close, tira o sorriso de canto)
      a: 53.0, nome: "laboratorio", etiqueta: "WESKER.",
      elenco: [{ quem: WESKER, seed: 117, lugar: "centro", dx: 0.3, facing: 0, expr: [[0, "stern"], [1.0, "grin"], [2.6, "laugh"]], mais: PIST }],
      cam: { mira: "centro", dx: 0.3, dist: 2.4, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.09 } },
    { // 14. ele levou a equipe até lá para testar a arma final: o Tyrant no tanque atrás dele
      a: 56.9, nome: "laboratorio", etiqueta: "O TYRANT.",
      elenco: [
        { quem: WESKER, seed: 117, lugar: "centro", dx: -0.7, dz: 0.6, facing: 1, expr: [[0, "grin"], [2.0, "smile_closed"], [3.6, "laugh"]], maos: [[0, "acenar"], [3.6, null]] },
        { quem: TYRANT, seed: 129, lugar: "tanque", dx: 0.4, facing: 0, expr: [[0, "sleepy"], [1.8, "dazed"], [3.6, "zombie"]], escala: () => [1.35, 1.45] },
      ],
      cam: { mira: "centro", dx: -0.2, dz: -0.6, dist: 5.4, h: 1.6, alvoH: 1.3, fov: 50, empurra: 0.04 } },
    { // 15. a criatura não reconhece dono: o Tyrant sai com a garra e ataca o Wesker (clarão)
      a: 61.5, nome: "laboratorio", etiqueta: "O TYRANT.",
      elenco: [
        { quem: WESKER, seed: 117, lugar: "centro", dx: -0.7, dz: 0.6, facing: 1, expr: [[0, "smile_closed"], [1.0, "surprised"], [2.2, "shock"], [3.0, "pained"]], mais: (t) => ({ encolher: t > 2.2 ? 0.4 : 0 }) },
        { quem: TYRANT, seed: 129, lugar: "tanque", dx: 0.5, dz: 1.2, facing: -1, expr: "zombie", escala: () => [1.35, 1.45], mais: () => ({ prop: "claws" as const }) },
      ],
      cam: { mira: "centro", dx: -0.2, dz: -0.3, dist: 5.2, h: 1.6, alvoH: 1.3, fov: 50, empurra: 0.06 } },
    { // 16. no telhado, a mansão prestes a explodir; o piloto volta e joga o lança-foguetes (close desenhado); o tiro
      a: 66.0, nome: "terraco", etiqueta: "O TELHADO.", trans: "pincel",
      elenco: [
        { quem: CHRIS, seed: 111, lugar: "mureta", dx: -0.6, dz: 1.2, facing: 1, expr: [[0, "worried"], [2.6, "surprised"], [4.6, "determined"], [5.4, "relief"]],
          mais: (t) => ({ prop: t > 3.6 ? ("launcher" as const) : ("pistol" as const), vento: 0.4 }) },
        { quem: JILL, seed: 113, lugar: "mureta", dx: 0.6, dz: 1.2, facing: -1, expr: [[0, "sweat"], [2.6, "feliz"], [5.4, "relief_open"]], mais: () => ({ vento: 0.4 }) },
      ],
      cam: { mira: "mureta", dz: 1.2, dist: 4.2, h: 1.4, alvoH: 1.0, fov: 50, empurra: 0.05 },
      por_cima: (_s, t) => (t > 2.6 && t < 3.6 ? <Lanca t={t - 2.6} ate={1.0} /> : null) },
    { // 17. 1996: o amanhecer depois da explosão; o banner do jogo entra embaixo (rostos no alto do quadro)
      a: 73.1, nome: "bosquePorDoSol", etiqueta: "1996.", trans: "folha",
      elenco: [
        { quem: CHRIS, seed: 111, lugar: "meio", dx: -0.7, facing: 1, expr: [[0, "relief"], [2.6, "smile"], [5.0, "determined"]] },
        { quem: JILL, seed: 113, lugar: "meio", dx: 0.7, facing: -1, expr: [[0, "smile_closed"], [2.6, "feliz"], [5.0, "piscadinha"]], maos: [[0, null], [5.0, "paz"]] },
      ],
      cam: { mira: "meio", dist: 4.7, h: 1.1, alvoH: 0.4, fov: 48, empurra: 0.03 } },
    { // 18. a lição: o monstro não é o que anda pelos corredores (o zumbi vem pelo corredor)
      a: 80.9, nome: "corredorAzul", etiqueta: "A LIÇÃO.", trans: "pincel",
      elenco: [{ quem: ZUMBI2, seed: 127, lugar: "meio", dz: -3.0, expr: [[0, "zombie"], [1.6, "dazed"], [3.2, "zombie"]], anda: { vel: 0.45, dir: "vem" }, mais: () => ({ jeito: "largado" as const }) }],
      cam: { segue: 0, dist: 3.4, lado: 0.2, h: 1.3, alvoH: 0.9, fov: 44 } },
    { // 19. é quem assina os papéis: a caneta (close desenhado) e o homem de terno no escritório
      a: 85.7, nome: "escritorio", etiqueta: "OS PAPÉIS.", trans: "folha",
      elenco: [{ quem: EXEC, seed: 131, lugar: "mesa", dz: 0.6, facing: 0, expr: [[0, "linha"], [0.9, "grin"]] }],
      cam: { mira: "mesa", dz: 0.6, dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 },
      por_cima: (_s, t) => (t < 0.9 ? <Papeis t={t} ate={0.9} /> : null) },
    { // 20. "e você, teria entrado na mansão?": Chris e Jill de volta à floresta
      a: 87.4, nome: "florestaMorta", etiqueta: "COMENTA.", trans: "pincel",
      elenco: [
        { quem: CHRIS, seed: 111, lugar: "trilha", dx: -0.7, facing: 1, expr: [[0, "pensativo"], [1.6, "smile_closed"]], mais: PIST },
        { quem: JILL, seed: 113, lugar: "trilha", dx: 0.7, facing: -1, expr: [[0, "olhaLado"], [1.6, "piscadinha"]], sinal: [[0, null], [0.4, "pergunta"]] },
      ],
      cam: { mira: "trilha", dist: 4.2, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.03 } },
  ],
});
export const ResidentEvil1v2 = H.Video, ResidentEvil1v2Audio = H.Audio, RESIDENTEVIL1V2_FRAMES = H.FRAMES;

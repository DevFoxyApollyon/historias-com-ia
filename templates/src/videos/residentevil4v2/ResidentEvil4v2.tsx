// "ResidentEvil4v2": Resident Evil 4 refeito no molde novo, com a MESMA história e o MESMO áudio do vídeo antigo
// (videos/re4/). Um sino toca e a aldeia para; 2004, Leon atrás da filha do presidente numa aldeia da Espanha; a foice,
// o tiro, o sino de novo; o parasita, a seita, a Ashley na igreja, o Leon infectado; Salazar, Krauser, o laser, o monstro,
// o jet ski; 2005, a câmera no ombro, Devil May Cry; no fim, nenhum sino, só o motor.
// Roteiro: roteiros/games/resident-evil-4-2.md (fora do git). Tempos em segundos da NARRAÇÃO (palavras.json).
// Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs ResidentEvil4v2
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { Outfit } from "../comum/toon";
import { vestirDeJogo } from "../comum/games";

// ---------------- elenco (roupas e cores do jogo, no traço do canal) ----------------
// Leon: jaqueta de couro marrom com gola de pelo clara, calça azul-escura, coldre, franja loira
const LEON: Outfit = vestirDeJogo("agente", { jacket: "#7a4a2a", gola: "#eadcc0", golaForma: "camisa", pants: "#28324e", boots: "#2a1e16",
  hat: "hair", hair: "#dcbc78", luvas: "#2a2020", belt: "#3a2a1a", coldre: "#3a2a1a", skin: "#f0ccaa", seed: 85 });
// Ashley: suéter laranja, saia xadrez verde, cabelo loiro curto
const ASHLEY: Outfit = vestirDeJogo("loira", { jacket: "#e27a2a", gola: "#f2ece0", golaForma: "camisa", hat: "bob", hair: "#ecd08a",
  saia: "#3a6a3a", xadrez: "#24462a", pants: "#3a2a24", boots: "#6a3a24", seed: 87 });
// aldeões: roupa de camponês, boina, lenço; com o parasita, olho vermelho
const ALDEAO: Outfit = vestirDeJogo("sobrevivente", { jacket: "#7a6a52", aberta: "#c8bca0", pants: "#4a4038", boots: "#2a2018", hat: "cap", cap: "#3a3430",
  hair: "#3a2a20", barba: "#3a2a20", mochila: undefined, skin: "#dcb48c", seed: 89 });
const ALDEA: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#5a5a6a", manga: "#5a5a6a", saia: "#4a3a2a", pants: "#3a3030", boots: "#2a2018",
  hat: "rabo", hair: "#2a1e18", cap: "#7a2a2a", mochila: undefined, estampa: undefined, skin: "#e0b890", seed: 91 });
const ALDEAO2: Outfit = vestirDeJogo("sobrevivente", { jacket: "#4a4a3a", aberta: undefined, colete: "#6a4a30", pants: "#3a3a34", boots: "#2a2018",
  hat: "hair", hair: "#9a9a92", barba: "#9a9a92", mochila: undefined, skin: "#d8b08a", seed: 93 });
const PLAGA = { olhos: "#ff2a1e", vilao: true } as Partial<Outfit>;
const ALDEAO_P: Outfit = { ...ALDEAO, ...PLAGA }, ALDEA_P: Outfit = { ...ALDEA, ...PLAGA }, ALDEAO2_P: Outfit = { ...ALDEAO2, ...PLAGA };
// a seita: Saddler de manto roxo com capuz e óculos escuros; os monges de manto escuro
const SADDLER: Outfit = vestirDeJogo("encapuzado", { jacket: "#4a2a5a", capa: "#3a1e4a", cap: "#4a2a5a", pants: "#2a1e30", glasses: "#241726",
  hair: "#2a2020", vilao: true, seed: 95 } as Partial<Outfit>);
const MONGE: Outfit = vestirDeJogo("encapuzado", { jacket: "#2a2230", capa: "#1e1824", cap: "#2a2230", ...PLAGA, seed: 97 });
const MONSTRO: Outfit = { ...SADDLER, jacket: "#3a1e3a", capa: "#2a1028", olhos: "#ff2a1e", glasses: undefined, seed: 95 };
// Salazar: baixinho, casaco violeta com gola clara, chapéu alto
const SALAZAR: Outfit = vestirDeJogo("agente", { jacket: "#5a3a7a", pants: "#3a2a4a", boots: "#1a1420", hat: "tophat", cap: "#2a1e30", hair: "#4a4040",
  gola: "#e8e0d0", golaForma: "camisa", luvas: "#e8e0d0", coldre: undefined, belt: undefined, skin: "#e8d0bc", vilao: true, seed: 99 } as Partial<Outfit>);
// Krauser: regata verde-oliva (braço de fora), calça camuflada, cabelo loiro raspado
const KRAUSER: Outfit = vestirDeJogo("soldado", { jacket: "#5a6a3a", manga: "#d4a47c", colete: undefined, pants: "#4a5a3a", boots: "#2a2420",
  hat: "espetado", hair: "#c8a870", luvas: "#2a2420", skin: "#d4a47c", vilao: true, seed: 101 } as Partial<Outfit>);
// o jogador (2005) e o criador do jogo (genéricos, sem rosto real)
const JOGADOR: Outfit = vestirDeJogo("sobrevivente", { jacket: "#3a7a6a", aberta: "#f2f2f2", hat: "tufos", hair: "#5a3a20", barba: undefined,
  mochila: undefined, tenis: "#d84a3a", seed: 103 });
const CRIADOR: Outfit = vestirDeJogo("sobrevivente", { jacket: "#8a8a92", aberta: "#f2f2f2", glasses: "#241726", hat: "hair", hair: "#1a1a1a",
  barba: undefined, mochila: undefined, skin: "#ecc8a4", seed: 105 });

const PIST = () => ({ prop: "pistol" as const });
const TOCHA = () => ({ prop: "torch" as const });

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const ceu = (g: CanvasRenderingContext2D, a: string, b: string) => { const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920); };

/** o sino da torre balançando contra o céu do fim de tarde (com ondas de som); parado = o eco do fim */
const Sino: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    ceu(g, "#f0a060", "#6a2a3a");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    // arco de pedra da torre
    g.fillStyle = "#8a7a6a"; g.beginPath(); g.rect(-20, 0, 200, 1920); g.rect(900, 0, 200, 1920); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(180, 700); g.quadraticCurveTo(540, 260, 900, 700); g.lineTo(900, 0); g.lineTo(180, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#5a4a3a"; g.beginPath(); g.rect(160, 560, 760, 70); g.fill(); g.stroke(); // viga
    // o sino balança
    const ang = 0.38 * Math.sin(t * 6.5);
    g.save(); g.translate(540, 600); g.rotate(ang);
    g.fillStyle = "#b08038"; g.beginPath(); g.moveTo(-70, 40); g.quadraticCurveTo(-90, 360, -250, 520); g.lineTo(250, 520); g.quadraticCurveTo(90, 360, 70, 40); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#8a5a24"; g.beginPath(); g.rect(-260, 500, 520, 50); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,235,180,.55)"; g.beginPath(); g.moveTo(-40, 90); g.quadraticCurveTo(-60, 330, -160, 480); g.lineTo(-110, 480); g.quadraticCurveTo(-20, 330, -10, 90); g.closePath(); g.fill();
    g.fillStyle = "#4a3018"; g.beginPath(); g.arc(-ang * 160, 600, 46, 0, 7); g.fill(); g.stroke(); // badalo
    g.restore();
    // ondas de som saindo dos dois lados
    g.lineWidth = 10; g.strokeStyle = "#fff0c8";
    for (let i = 0; i < 3; i++) {
      const r = 340 + ((t * 300 + i * 120) % 360);
      g.globalAlpha = Math.max(0, 1 - (r - 340) / 360);
      g.beginPath(); g.arc(540, 1000, r, -0.5, 0.5); g.stroke(); g.beginPath(); g.arc(540, 1000, r, Math.PI - 0.5, Math.PI + 0.5); g.stroke();
    }
    g.globalAlpha = 1;
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a foto da Ashley presa na pasta da missão (desenhada no nosso traço: cabelo loiro curto, suéter laranja) */
const Foto: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    ceu(g, "#3a4a5a", "#1a2230");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.save(); g.translate(540, 980); g.rotate(-0.05 + 0.02 * Math.sin(t * 2));
    g.fillStyle = "#c8a870"; g.beginPath(); g.roundRect(-440, -620, 880, 1180, 30); g.fill(); g.stroke(); // pasta
    g.fillStyle = "#f4f0e6"; g.beginPath(); g.rect(-320, -520, 640, 760); g.fill(); g.stroke(); // foto
    g.fillStyle = "#8aa0b8"; g.fillRect(-300, -500, 600, 720);
    g.fillStyle = "#e27a2a"; g.beginPath(); g.moveTo(-250, 220); g.quadraticCurveTo(-230, 20, 0, 0); g.quadraticCurveTo(230, 20, 250, 220); g.closePath(); g.fill(); g.stroke(); // suéter
    g.fillStyle = "#ecd08a"; g.beginPath(); g.ellipse(0, -200, 190, 200, 0, 0, 7); g.fill(); g.stroke(); // cabelo
    g.fillStyle = "#f6dcc4"; g.beginPath(); g.ellipse(0, -170, 145, 150, 0, 0, 7); g.fill(); g.stroke(); // rosto
    g.fillStyle = "#ecd08a"; g.beginPath(); g.ellipse(-20, -280, 150, 60, -0.2, 0, 7); g.fill(); // franja
    g.fillStyle = INK; g.beginPath(); g.ellipse(-55, -160, 16, 24, 0, 0, 7); g.ellipse(55, -160, 16, 24, 0, 0, 7); g.fill();
    g.fillStyle = "#f0a0a0"; g.beginPath(); g.ellipse(-85, -110, 28, 16, 0, 0, 7); g.ellipse(85, -110, 28, 16, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(0, -105, 30, 0.2, Math.PI - 0.2); g.stroke();
    g.fillStyle = "#c8ccd4"; g.beginPath(); g.roundRect(-40, -580, 80, 140, 30); g.fill(); g.stroke(); // clipe
    g.fillStyle = "#a83a3a"; g.beginPath(); g.rect(-200, 330, 400, 70); g.fill(); g.stroke(); // carimbo vermelho (sem texto)
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a faca do Krauser: lâmina na diagonal com o brilho correndo, fundo verde-escuro */
const Faca: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    ceu(g, "#2a3a2a", "#0e140e");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    // linhas de ação
    g.strokeStyle = "rgba(220,240,200,.25)"; g.lineWidth = 8;
    for (let i = 0; i < 14; i++) { const a = i * 0.45; g.beginPath(); g.moveTo(540 + Math.cos(a) * 520, 960 + Math.sin(a) * 520); g.lineTo(540 + Math.cos(a) * 900, 960 + Math.sin(a) * 900); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.save(); g.translate(540, 960); g.rotate(-0.75 + 0.05 * Math.min(1, t / 0.3));
    g.fillStyle = "#c8ccd4"; g.beginPath(); g.moveTo(-60, -60); g.lineTo(560, -40); g.quadraticCurveTo(660, -10, 600, 40); g.lineTo(-60, 60); g.closePath(); g.fill(); g.stroke(); // lâmina
    g.fillStyle = "#8a909a"; g.beginPath(); g.moveTo(-60, 20); g.lineTo(520, 20); g.lineTo(-60, 55); g.fill();
    g.fillStyle = "#3a3a3a"; g.beginPath(); g.rect(-110, -110, 50, 220); g.fill(); g.stroke(); // guarda
    g.fillStyle = "#2a2a24"; g.beginPath(); g.roundRect(-460, -55, 350, 110, 30); g.fill(); g.stroke(); // cabo
    // mão (luva)
    g.fillStyle = "#2a2420"; g.beginPath(); g.roundRect(-420, -90, 260, 180, 60); g.fill(); g.stroke();
    // brilho correndo pela lâmina
    const x = -40 + ((t * 900) % 700);
    g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.moveTo(x, -50); g.lineTo(x + 40, -50); g.lineTo(x + 10, 50); g.lineTo(x - 30, 50); g.fill();
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o jet ski no mar: fugindo da ilha que explode (noite, fogo) ou, no fim, sozinho no amanhecer (calmo) */
const JetSki: React.FC<{ t: number; ate: number; calmo?: boolean }> = ({ t, ate, calmo }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    if (calmo) ceu(g, "#f4c890", "#e88a6a"); else ceu(g, "#1a1430", "#4a1e2a");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    // ilha no horizonte
    g.fillStyle = calmo ? "#7a5a6a" : "#2a1e24"; g.beginPath(); g.moveTo(120, 820); g.quadraticCurveTo(400, 600, 700, 820); g.closePath(); g.fill(); g.stroke();
    if (!calmo) { // explosão: bolas de fogo crescendo
      const e = Math.min(1, Math.max(0, (t - 0.6) / 0.8));
      for (const [dx, dy, r, c] of [[0, -40, 230, "#ff8a2a"], [-90, 10, 160, "#ffc83a"], [100, 0, 170, "#ff5a2a"], [0, 0, 110, "#fff0b0"]] as [number, number, number, string][]) {
        g.fillStyle = c; g.beginPath(); g.arc(410 + dx, 720 + dy - 60 * e, r * e, 0, 7); g.fill(); if (r > 150) g.stroke();
      }
    } else { g.fillStyle = "#fff0c0"; g.beginPath(); g.arc(820, 760, 120, Math.PI, 0); g.fill(); } // o sol
    // mar
    g.fillStyle = calmo ? "#5a7aa0" : "#1e2a4a"; g.beginPath(); g.rect(-20, 820, 1120, 1120); g.fill(); g.stroke();
    g.strokeStyle = calmo ? "#cfe0f0" : "#6a8ab0"; g.lineWidth = 8;
    for (let i = 0; i < 8; i++) { const y = 900 + i * 120, x = ((i * 220 + t * 160) % 1300) - 200; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 60, y - 20, x + 120, y); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 12 + k;
    // jet ski (balança na onda), com o Leon e a Ashley de costas, rastro de espuma
    const b = 14 * Math.sin(t * 7);
    g.save(); g.translate(560, 1130 + b); g.rotate(0.03 * Math.sin(t * 5));
    g.fillStyle = "#f4f4f4"; g.beginPath(); g.moveTo(-320, 60); g.lineTo(-360, 140); g.lineTo(-200, 300); g.lineTo(200, 300); g.lineTo(360, 140); g.lineTo(320, 60); g.closePath(); g.fill(); g.stroke(); // espuma
    g.fillStyle = "#2a5ab0"; g.beginPath(); g.moveTo(-300, 0); g.quadraticCurveTo(0, -80, 300, 0); g.lineTo(240, 160); g.lineTo(-240, 160); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#f2f2f2"; g.beginPath(); g.rect(-240, 100, 480, 40); g.fill(); g.stroke();
    // Leon (jaqueta marrom, cabelo loiro) e Ashley atrás (suéter laranja, loira)
    g.fillStyle = "#7a4a2a"; g.beginPath(); g.roundRect(-150, -300, 190, 300, 60); g.fill(); g.stroke();
    g.fillStyle = "#dcbc78"; g.beginPath(); g.arc(-55, -370, 95, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#e27a2a"; g.beginPath(); g.roundRect(20, -250, 170, 250, 60); g.fill(); g.stroke();
    g.fillStyle = "#ecd08a"; g.beginPath(); g.arc(105, -310, 85, 0, 7); g.fill(); g.stroke();
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a TV de tubo do jogador: a câmera atrás do ombro (jaqueta marrom e cabelo loiro em primeiro plano, a aldeia na frente, a mira vermelha) */
const TelaOmbro: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    ceu(g, "#2a2230", "#120e18");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.fillStyle = "#3a3a44"; g.beginPath(); g.roundRect(70, 420, 940, 900, 80); g.fill(); g.stroke(); // gabinete da TV
    g.save(); g.beginPath(); g.roundRect(130, 480, 820, 700, 60); g.clip();
    ceu(g, "#d89a6a", "#5a3a3a");
    g.fillStyle = "#8a6a4a"; g.fillRect(130, 900, 820, 300); // chão
    for (const [x, w, h] of [[150, 200, 260], [700, 240, 300]] as [number, number, number][]) { g.fillStyle = "#c8b49a"; g.beginPath(); g.rect(x, 900 - h, w, h); g.fill(); g.stroke(); g.fillStyle = "#6a3a2a"; g.beginPath(); g.moveTo(x - 20, 900 - h); g.lineTo(x + w / 2, 900 - h - 100); g.lineTo(x + w + 20, 900 - h); g.closePath(); g.fill(); g.stroke(); }
    // aldeão lá na frente
    g.fillStyle = "#7a6a52"; g.beginPath(); g.roundRect(600, 760, 90, 160, 30); g.fill(); g.stroke();
    g.fillStyle = "#dcb48c"; g.beginPath(); g.arc(645, 730, 45, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#ff2a1e"; g.beginPath(); g.arc(630, 728, 7, 0, 7); g.arc(660, 728, 7, 0, 7); g.fill();
    // ombro e nuca do Leon (de costas, em primeiro plano à esquerda)
    g.fillStyle = "#7a4a2a"; g.beginPath(); g.moveTo(90, 1200); g.quadraticCurveTo(130, 930, 420, 960); g.quadraticCurveTo(520, 1000, 540, 1200); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#eadcc0"; g.beginPath(); g.ellipse(330, 950, 120, 40, 0, 0, 7); g.fill(); g.stroke(); // gola de pelo
    g.fillStyle = "#dcbc78"; g.beginPath(); g.arc(320, 830, 125, 0, 7); g.fill(); g.stroke(); // cabelo
    // o laser da mira até o aldeão
    const pulsa = 1 + 0.2 * Math.sin(t * 12);
    g.strokeStyle = "rgba(255,40,30,.7)"; g.lineWidth = 6; g.beginPath(); g.moveTo(470, 1020); g.lineTo(645, 730); g.stroke();
    g.fillStyle = "#ff2a1e"; g.beginPath(); g.arc(645, 730, 14 * pulsa, 0, 7); g.fill();
    // linhas de varredura da TV
    g.fillStyle = "rgba(0,0,0,.12)"; for (let y = 480; y < 1180; y += 12) g.fillRect(130, y, 820, 4);
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 12 + k; g.beginPath(); g.roundRect(130, 480, 820, 700, 60); g.stroke();
    g.fillStyle = "#8a8a94"; for (const x of [780, 860]) { g.beginPath(); g.arc(x, 1250, 26, 0, 7); g.fill(); g.stroke(); } // botões
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "resident-evil-4-2",
  credito: "CAPCOM / RESIDENT EVIL 4",
  narracao: { fim: 104.18 },
  fimExtra: 1.8,
  banner: { t: 73.7, titulo: "Resident Evil 4", subtitulo: "Capcom", detalhe: "GameCube · 2005", tipo: "games", imagem: "resident-evil-4-2/jogo.jpg", capitulo: 4, progresso: 0.5 },
  efeitos: {
    impactos: [26.9, 38.7, 50.2, 61.6, 68.9, 71.4, 91.9],
    fundos: [{ de: 36.9, ate: 38.5, simbolo: "!", cor: "#a83a3a" }, { de: 86.0, ate: 88.4, simbolo: "?", cor: "#5a7ab0" }, { de: 51.9, ate: 53.6, simbolo: "nuvem", cor: "#4a5a4a" }],
    tremores: [26.9, 68.9, 71.4],
  },
  cenas: [
    { // 1. o sino toca (close desenhado); depois a rua da aldeia: aldeões largam o que fazem e olham para a torre
      a: 0, nome: "vilaMedieval", etiqueta: "O SINO.",
      elenco: [
        { quem: ALDEAO, seed: 89, lugar: "rua", dx: -0.9, facing: 1, expr: [[0, "linha"], [2.4, "olhaLado"], [3.6, "dazed"]], maos: [[0, null], [2.4, "nuca"]] },
        { quem: ALDEA, seed: 91, lugar: "rua", dx: 0.1, dz: -0.4, facing: 0, expr: [[0, "linha"], [2.6, "olhaLado"], [3.8, "dazed"]] },
        { quem: ALDEAO2, seed: 93, lugar: "rua", dx: 1.0, facing: -1, expr: [[0, "linha"], [2.8, "olhaLado"], [3.9, "dazed"]], maos: [[0, "bolso"], [2.8, null]] },
      ],
      cam: { mira: "rua", dist: 5.2, h: 1.5, alvoH: 1.0, fov: 50, empurra: 0.03 },
      por_cima: (_s, t) => (t < 2.3 ? <Sino t={t} ate={2.3} /> : null) },
    { // 2. 2004: o Leon chega pela trilha das tochas, pistola na mão (vem para a câmera)
      a: 4.94, nome: "florestaTochas", etiqueta: "2004.", trans: "pincel",
      elenco: [{ quem: LEON, seed: 85, lugar: "trilha", dz: -1.5, expr: [[0, "determined"], [2.0, "olhaLado"]], anda: { vel: 0.5, dir: "vem" }, mais: PIST }],
      cam: { mira: "trilha", dist: 3.4, h: 1.3, alvoH: 1.0, fov: 44, empurra: 0.04 } },
    { // 3. Leon Kennedy: não é mais o novato; agora é do governo (close)
      a: 8.88, nome: "florestaTochas", etiqueta: "LEON.",
      elenco: [{ quem: LEON, seed: 85, lugar: "trilha", facing: 0, expr: [[0, "determined"], [1.6, "smile_closed"], [2.8, "piscadinha"], [3.8, "stern"]], maos: [[0, null], [2.8, "peito"]] }],
      cam: { mira: "trilha", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 } },
    { // 4. a missão: a foto da filha do presidente (close desenhado); o Leon olha para a aldeia
      a: 13.88, nome: "vilaMedieval", etiqueta: "A FILHA.", trans: "folha",
      elenco: [{ quem: LEON, seed: 85, lugar: "rua", facing: 0, expr: [[0, "pensativo"], [2.2, "olhaLado"], [4.0, "worried"], [5.4, "determined"]], maos: [[0, "segurar"], [4.8, null]] }],
      cam: { mira: "rua", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.05 },
      por_cima: (_s, t) => (t > 0.8 && t < 4.6 ? <Foto t={t - 0.8} ate={3.8} /> : null) },
    { // 5. chega na aldeia, mostra a foto: ninguém responde (dois aldeões olham torto)
      a: 20.76, nome: "vilaMedieval", etiqueta: "A ALDEIA.",
      elenco: [
        { quem: LEON, seed: 85, lugar: "rua", dx: -0.5, facing: 1, expr: [[0, "smile"], [1.5, "olhaLado"], [2.8, "nervous"]], maos: [[0, "segurar"], [2.8, null]] },
        { quem: ALDEAO, seed: 89, lugar: "rua", dx: 0.35, dz: -0.3, facing: -1, expr: [[0, "linha"], [1.4, "olhaLado"], [2.8, "stern"]] },
        { quem: ALDEA, seed: 91, lugar: "rua", dx: 1.0, dz: -0.6, facing: -1, expr: [[0, "olhaLado"], [1.5, "annoyed"], [2.8, "stern"]] },
      ],
      cam: { mira: "rua", dx: 0.2, dist: 5.2, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.04 } },
    { // 6. um aldeão levanta a foice (close)
      a: 24.88, nome: "vilaMedieval", etiqueta: "A FOICE.",
      elenco: [{ quem: ALDEAO_P, seed: 89, lugar: "rua", dx: 0.5, dz: -0.3, facing: 0, expr: [[0, "stern"], [0.9, "zombie"]],
        mais: (t) => ({ prop: ["hammer", Math.max(0, 1 - t / 0.8)] as ["hammer", number] }) }],
      cam: { mira: "rua", dx: 0.5, dz: -0.3, dist: 2.5, h: 1.0, alvoH: 1.0, fov: 38, empurra: 0.08 } },
    { // 7. o Leon atira primeiro (clarão) e a aldeia inteira vem atrás dele com tochas
      a: 26.84, nome: "vilaMedieval", etiqueta: "ATIRA.",
      elenco: [
        { quem: LEON, seed: 85, lugar: "rua", dx: -0.5, dz: 0.4, facing: 1, expr: [[0, "determined"], [1.4, "shock"], [2.6, "sweat"]], mais: PIST },
        { quem: ALDEA_P, seed: 91, lugar: "rua", dx: 0.4, dz: -2.6, expr: "zombie", anda: { vel: 0.5, dir: "vem", r: 1.2 }, mais: TOCHA },
        { quem: ALDEAO2_P, seed: 93, lugar: "rua", dx: 1.0, dz: -3.4, expr: "zombie", anda: { vel: 0.5, dir: "vem", r: 1.2 }, mais: TOCHA },
      ],
      cam: { mira: "rua", dx: 0.2, dist: 5.8, h: 1.5, alvoH: 1.0, fov: 50, empurra: 0.04 } },
    { // 8. o sino toca de novo (close desenhado) e todos vão embora; o Leon fica sem entender
      a: 30.68, nome: "vilaMedieval", etiqueta: "O SINO.",
      elenco: [
        { quem: LEON, seed: 85, lugar: "rua", dx: -0.5, dz: 0.4, facing: 1, expr: [[0, "sweat"], [1.8, "dazed"], [3.0, "pensativo"]], maos: [[0, null], [3.0, "nuca"]], sinal: [[0, null], [3.0, "pergunta"]] },
        { quem: ALDEA_P, seed: 91, lugar: "rua", dx: 0.4, dz: -1.4, expr: "linha", anda: { vel: 0.5, dir: "vai", r: 1.6 }, mais: TOCHA },
        { quem: ALDEAO2_P, seed: 93, lugar: "rua", dx: 1.0, dz: -2.2, expr: "linha", anda: { vel: 0.5, dir: "vai", r: 1.6 }, mais: TOCHA },
      ],
      cam: { mira: "rua", dx: 0.2, dist: 5.8, h: 1.6, alvoH: 1.0, fov: 50, empurra: -0.03 },
      por_cima: (_s, t) => (t < 1.6 ? <Sino t={t + 1} ate={2.6} /> : null) },
    { // 9. não estão doentes, estão controlados: close do aldeão de olho vermelho (fundo "!")
      a: 35.10, nome: "florestaMorta", etiqueta: "O PARASITA.", trans: "folha",
      elenco: [{ quem: ALDEAO_P, seed: 89, lugar: "trilha", facing: 0, expr: [[0, "linha"], [1.8, "zombie"], [3.6, "grin"], [5.0, "zombie"]] }],
      cam: { mira: "trilha", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 } },
    { // 10. a seita: o Saddler entre os monges, quer usar a filha do presidente
      a: 41.38, nome: "cemiterio", etiqueta: "A SEITA.", trans: "pincel",
      elenco: [
        { quem: MONGE, seed: 97, lugar: "caminho", dx: -1.0, dz: 0.3, facing: 1, expr: [[0, "linha"], [2.2, "zombie"]] },
        { quem: SADDLER, seed: 95, lugar: "caminho", dx: 0, facing: 0, expr: [[0, "stern"], [1.6, "grin"], [3.2, "laugh"]], maos: [[0, null], [1.6, "acenar"]] },
        { quem: MONGE, seed: 73, lugar: "caminho", dx: 1.0, dz: 0.3, facing: -1, expr: [[0, "linha"], [2.4, "zombie"]] },
      ],
      cam: { mira: "caminho", dist: 4.6, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.04 } },
    { // 11. o Leon encontra a Ashley trancada (sala escura com velas = a igreja)
      a: 45.92, nome: "casaAbandonada", etiqueta: "ASHLEY.", trans: "folha",
      elenco: [
        { quem: ASHLEY, seed: 87, lugar: "centro", dx: 0.5, facing: -1, expr: [[0, "assustado"], [1.4, "relief"]], maos: [[0, "boca"], [1.4, "peito"]] },
        { quem: LEON, seed: 85, lugar: "centro", dx: -0.5, dz: 0.2, facing: 1, expr: [[0, "determined"], [1.4, "smile"]], maos: [[0, null], [1.4, "acenar"]] },
      ],
      cam: { mira: "centro", dist: 4.6, h: 1.3, alvoH: 1.0, fov: 48, empurra: 0.04 } },
    { // 12. mas ele já foi infectado: o parasita cresce dentro dele (close; fundo "nuvem")
      a: 48.64, nome: "casaAbandonada", etiqueta: "INFECTADO.",
      elenco: [{ quem: LEON, seed: 85, lugar: "centro", dx: -0.6, dz: 0.4, facing: 0, expr: [[0, "worried"], [1.6, "olhosGrandes"], [3.2, "pained"], [4.4, "sweat"]],
        maos: [[0, null], [3.2, "peito"]], mais: (t) => ({ encolher: t > 3.2 ? 0.2 + 0.08 * Math.abs(Math.sin(t * 6)) : 0 }) }],
      cam: { mira: "centro", dx: -0.6, dz: 0.4, dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 } },
    { // 13. o castelo e o castelão baixinho que não para de rir
      a: 54.20, nome: "castelo", etiqueta: "SALAZAR.", trans: "pincel",
      elenco: [
        { quem: SALAZAR, seed: 99, lugar: "patio", dx: 0.6, facing: -1, expr: [[0, "grin"], [1.2, "laugh"], [2.6, "piscadinha"], [3.2, "laugh"]], escala: () => [0.8, 0.7] },
        { quem: LEON, seed: 85, lugar: "patio", dx: -0.5, dz: 0.2, facing: 1, expr: [[0, "stern"], [1.8, "annoyed"], [3.0, "emburrado"]], mais: PIST },
      ],
      cam: { mira: "patio", dist: 4.6, h: 1.3, alvoH: 0.9, fov: 48, empurra: 0.04 } },
    { // 14. um antigo parceiro, agora do outro lado: o Krauser com a faca (close desenhado da faca)
      a: 57.98, nome: "florestaMorta", etiqueta: "KRAUSER.", trans: "folha",
      elenco: [
        { quem: KRAUSER, seed: 101, lugar: "trilha", dx: 0.5, facing: -1, expr: [[0, "stern"], [1.8, "grin"], [3.8, "laugh"]] },
        { quem: LEON, seed: 85, lugar: "trilha", dx: -0.5, dz: 0.2, facing: 1, expr: [[0, "surprised"], [1.8, "shock"], [3.8, "determined"]], mais: PIST },
      ],
      cam: { mira: "trilha", dist: 4.6, h: 1.3, alvoH: 1.0, fov: 48, empurra: 0.05 },
      por_cima: (_s, t) => (t > 3.6 && t < 5.0 ? <Faca t={t - 3.6} ate={1.4} /> : null) },
    { // 15. na ilha da seita, o laser tira o parasita dos dois
      a: 63.00, nome: "laboratorio", etiqueta: "O LASER.", trans: "pincel",
      elenco: [
        { quem: LEON, seed: 85, lugar: "centro", dx: -0.5, facing: 1, expr: [[0, "determined"], [1.2, "pained"], [2.8, "relief_open"]], maos: [[0, null], [1.2, "peito"], [2.8, null]] },
        { quem: ASHLEY, seed: 87, lugar: "centro", dx: 0.5, facing: -1, expr: [[0, "worried"], [1.2, "pained"], [2.8, "relief"]], maos: [[0, "peito"], [2.8, null]] },
      ],
      cam: { mira: "centro", dist: 4.6, h: 1.3, alvoH: 1.0, fov: 48, empurra: 0.04 } },
    { // 16. o líder vira monstro (grande, garras); o Leon acaba com ele (lança-foguete, clarão)
      a: 67.10, nome: "praia", etiqueta: "O MONSTRO.", trans: "folha",
      elenco: [
        { quem: MONSTRO, seed: 95, lugar: "areia", dx: 0.7, dz: -0.6, facing: -1, expr: [[0, "laugh"], [1.8, "shock"], [2.4, "dazed"]],
          escala: () => [1.6, 1.75], mais: () => ({ prop: "claws" as const }) },
        { quem: LEON, seed: 85, lugar: "areia", dx: -0.6, dz: 0.4, facing: 1, expr: [[0, "determined"], [1.6, "stern"], [2.4, "smile_closed"]],
          mais: (t) => ({ prop: t > 1.2 ? ("launcher" as const) : ("pistol" as const) }) },
      ],
      cam: { mira: "areia", dx: 0.1, dist: 6.2, h: 1.6, alvoH: 1.2, fov: 50, empurra: 0.03 } },
    { // 17. e os dois fogem de jet ski enquanto a ilha explode (close desenhado); depois os dois aliviados na praia
      a: 70.28, nome: "praia", etiqueta: "JET SKI.",
      elenco: [
        { quem: LEON, seed: 85, lugar: "areia", dx: -0.5, facing: 1, expr: [[0, "relief"], [2.8, "smile_closed"]], mais: () => ({ molhado: true }) },
        { quem: ASHLEY, seed: 87, lugar: "areia", dx: 0.5, facing: -1, expr: [[0, "relief_open"], [2.8, "feliz"]], maos: "peito", mais: () => ({ molhado: true }) },
      ],
      cam: { mira: "areia", dist: 4.6, h: 1.3, alvoH: 1.0, fov: 48, empurra: 0.03 },
      por_cima: (_s, t) => (t < 2.9 ? <JetSki t={t} ate={2.9} /> : null) },
    { // 18. 2005: o banner entra embaixo; câmera baixa (o rosto fica no alto do quadro)
      a: 73.70, nome: "vilaMedieval", etiqueta: "2005.", trans: "pincel",
      elenco: [{ quem: LEON, seed: 85, lugar: "rua", facing: 1, expr: [[0, "smile"], [1.8, "determined"], [3.5, "piscadinha"], [4.4, "stern"]], mais: PIST }],
      cam: { mira: "rua", dist: 3.6, h: 1.1, alvoH: 0.4, fov: 46, empurra: 0.03 } },
    { // 19. a câmera foi para trás do ombro: o jogador vidrado na TV (tela desenhada), depois "todo jogo copiou"
      a: 79.02, nome: "quartoGamer", etiqueta: "O OMBRO.", trans: "folha",
      elenco: [{ quem: JOGADOR, seed: 103, lugar: "meio", facing: 0, expr: [[0, "olhosGrandes"], [3.9, "estrelas"], [5.2, "grin"]], maos: [[0, "segurar"], [5.2, "pazDupla"]] }],
      cam: { mira: "meio", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.05 },
      por_cima: (_s, t) => (t < 3.9 ? <TelaOmbro t={t} ate={3.9} /> : null) },
    { // 20. recomeçado várias vezes: o criador pensando (fundo "?"); a primeira versão virou outro jogo
      a: 85.56, nome: "escritorio", etiqueta: "DEVIL MAY CRY.", trans: "pincel",
      elenco: [{ quem: CRIADOR, seed: 105, lugar: "mesa", facing: 0, expr: [[0, "pensativo"], [1.6, "tedio"], [3.0, "olhaLado"], [5.0, "olhosGrandes"], [6.4, "estrelas"]],
        maos: [[0, "rosto"], [3.0, "nuca"], [5.0, null]], sinal: [[0, "reticencias"], [3.0, null], [6.4, "brilho"]] }],
      cam: { mira: "mesa", dist: 3.2, h: 1.2, alvoH: 1.0, fov: 40, empurra: 0.05 } },
    { // 21. no fim: foi buscar uma pessoa e saiu sem o parasita, mas com ela viva
      a: 93.14, nome: "praia", etiqueta: "VIVA.", trans: "folha",
      elenco: [
        { quem: LEON, seed: 85, lugar: "areia", dx: -0.5, facing: 1, expr: [[0, "pensativo"], [1.6, "smile_closed"], [4.1, "relief"]], maos: [[0, null], [1.6, "peito"]] },
        { quem: ASHLEY, seed: 87, lugar: "areia", dx: 0.5, facing: -1, expr: [[0, "smile_closed"], [1.6, "relief"], [4.1, "feliz"]], maos: [[0, "peito"], [4.1, null]] },
      ],
      cam: { mira: "areia", dist: 4.6, h: 1.3, alvoH: 1.0, fov: 48, empurra: 0.03 } },
    { // 22. dessa vez, nenhum sino: só o motor (jet ski no amanhecer, desenhado); depois o Leon em close
      a: 98.50, nome: "praia", etiqueta: "O MOTOR.",
      elenco: [{ quem: LEON, seed: 85, lugar: "areia", dx: -0.6, facing: 0, expr: [[0, "smile_closed"], [2.6, "relief"]] }],
      cam: { mira: "areia", dx: -0.6, dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.05 },
      por_cima: (_s, t) => (t < 2.9 ? <JetSki t={t} ate={2.9} calmo /> : null) },
    { // 23. "e você, já jogou Resident Evil 4?"
      a: 101.94, nome: "praia", etiqueta: "COMENTA.",
      elenco: [
        { quem: LEON, seed: 85, lugar: "areia", dx: -0.5, facing: 1, expr: [[0, "smile"], [1.4, "piscadinha"]], maos: [[0, null], [1.4, "acenar"]], sinal: [[0, null], [0.9, "pergunta"]] },
        { quem: ASHLEY, seed: 87, lugar: "areia", dx: 0.5, facing: -1, expr: [[0, "feliz"], [1.6, "estrelas"]], maos: [[0, null], [1.6, "paz"]] },
      ],
      cam: { mira: "areia", dist: 4.6, h: 1.3, alvoH: 1.0, fov: 48, empurra: 0.03 } },
  ],
});
export const ResidentEvil4v2 = H.Video, ResidentEvil4v2Audio = H.Audio, RESIDENTEVIL4V2_FRAMES = H.FRAMES;

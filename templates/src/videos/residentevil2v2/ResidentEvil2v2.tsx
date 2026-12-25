// "ResidentEvil2v2": Resident Evil 2 refeito no molde (mesma história e mesmo áudio do vídeo de dezembro, videos/re2/).
// 1998: o vírus toma Raccoon City; Leon (policial novato) e Claire (procurando o Chris) se encontram e um caminhão em
// chamas separa os dois; a delegacia; os ratos nos esgotos; o Birkin e o vírus G; os soldados da Umbrella atiram e levam
// a maleta; ele injeta o vírus em si e vira monstro; a Sherry e a promessa da Claire; o gigante de casaco; a Ada e a
// amostra; a vacina; o trem; o jogo de 1998 e a versão jogada fora; a lição. Roteiro: roteiros/games/resident-evil-2-2.md
// (fora do git). Tempos em segundos da NARRAÇÃO (palavras.json). Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs ResidentEvil2v2
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { Outfit } from "../comum/toon";
import { vestirDeJogo } from "../comum/games";
import { Movel } from "../comum/movimento";

// ---------------- elenco (roupas e cores do jogo, no traço do canal) ----------------
// Leon: camisa azul da polícia, colete preto, coldre, cabelo castanho-claro com franja
const LEON: Outfit = vestirDeJogo("policial", { jacket: "#3a5a8c", pants: "#2a3044", colete: "#16181e", coldre: "#141414", cinturao: "#141414",
  luvas: "#1a1a1a", hat: "tufos", hair: "#a87a4a", gola: "#3a5a8c", golaForma: "camisa", skin: "#f2c9a4", seed: 34 });
// Claire: jaqueta vermelha de motoqueira, colete preto por baixo, calça escura, rabo de cavalo ruivo
const CLAIRE: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#b0302a", manga: undefined, aberta: "#1e1e24", pants: "#2e3240", boots: "#1e1a1a",
  hat: "rabo", hair: "#9a3a22", cap: undefined, mochila: undefined, estampa: undefined, luvas: "#1e1a1a", skin: "#f6d3b0", seed: 52 });
// Ada: casaco vermelho, cabelo preto curto, óculos escuros
const ADA: Outfit = vestirDeJogo("agente", { jacket: "#c02a30", pants: "#16141a", boots: "#101014", hat: "bob", hair: "#141016", glasses: "#141016",
  luvas: "#16141a", belt: null, coldre: undefined, skin: "#f0d0b4", seed: 58 });
// Sherry: criança, cabelo loiro curto, blusa azul, saia clara
const SHERRY: Outfit = { jacket: "#4a7ab0", pants: "#e8e2d4", saia: "#e8e2d4", boots: "#6a3a2a", hat: "bob", hair: "#e6cf86", skin: "#f8dcc0",
  gola: "#f4f0e8", golaForma: "camisa", fofo: true, build: "kid", seed: 63 };
// Birkin: jaleco branco, óculos, cabelo loiro penteado
const BIRKIN: Outfit = vestirDeJogo("sobrevivente", { jacket: "#ecebe6", aberta: "#4a5a7a", pants: "#4a4a55", boots: "#3a3030", hat: "hair", hair: "#c9b07a",
  barba: undefined, mochila: undefined, glasses: "#2a2a2a", gravata: "#7a2a2a", skin: "#efd2b8", seed: 45 });
// Birkin depois do vírus G: o mesmo jaleco rasgado, pele roxa, olhos vermelhos
const BIRKIN_G: Outfit = { ...BIRKIN, jacket: "#c8b8b0", aberta: "#6a2a3a", skin: "#a86a8a", hair: "#8a7050", glasses: undefined, gravata: undefined,
  olhos: "#ff2a1e", vilao: true, ombreira: "#8a3a5a" };
// o gigante: casaco longo verde-escuro, chapéu, pele cinza
const GIGANTE: Outfit = vestirDeJogo("agente", { jacket: "#2e3a30", pants: "#22261e", boots: "#141414", hat: "cowboy", cap: "#1e221c", hair: "#2a2a2a",
  capa: "#2a342c", gola: "#2e3a30", golaForma: "camisa", luvas: "#141414", skin: "#a8aaa8", olhos: "#d8d8d0", vilao: true, seed: 71 });
// soldados da Umbrella: roupa preta, colete, óculos de máscara
const SOLDADO: Outfit = vestirDeJogo("soldado", { jacket: "#24262c", pants: "#1e2026", colete: "#14161a", hat: "capuz", cap: "#1a1c20", glasses: "#101010",
  luvas: "#101010", cinturao: "#101010", skin: "#e2bc98", seed: 31 });
// zumbis: gente da cidade, pele cinza, olhos vermelhos
const ZUMBI = (jacket: string, pants: string, hair: string, seed: number): Outfit =>
  ({ jacket, pants, boots: "#2a2420", hat: "tufos", hair, skin: "#a8b0a0", olhos: "#ff2a1e", fofo: true, seed });
const Z1 = ZUMBI("#6a5a4a", "#3a3a44", "#3a2a20", 81), Z2 = ZUMBI("#4a5a6a", "#2a2a30", "#5a4030", 83), Z3 = ZUMBI("#7a4a4a", "#34302a", "#2a2020", 85);

const PIST = () => ({ prop: "pistol" as const });
const ZB = (t: number) => ({ jeito: "largado" as const, encolher: 0.1 + 0.05 * Math.sin(t * 2) });
// cidade morta: sem carro passando; quem anda na calçada é vulto arrastado
const MORTA = (m: Movel): Movel | null => (m.tipo === "carro" ? null : m.tipo === "pessoa" ? { ...m, vulto: true, vel: Math.min(m.vel, 0.5) } : m);
const cresce = (t: number) => { const k = 1 + 0.4 * Math.min(1, Math.max(0, (t - 0.3) / 4)); return [k, k] as [number, number]; };

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const some = (t: number, t1: number) => (t < 0.15 ? t / 0.15 : t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const fundo = (g: CanvasRenderingContext2D, a: string, b: string) => { const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920); };
const traco = (g: CanvasRenderingContext2D, t: number) => { g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + ferve(t); };

/** a foto do Chris na mão da Claire: retrato de um rapaz de colete verde, canto dobrado */
const Foto: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    fundo(g, "#2a2438", "#120e1a"); traco(g, t);
    g.save(); g.translate(540, 900); g.rotate(-0.06 + 0.01 * Math.sin(t * 3));
    g.fillStyle = "#f4efe4"; g.beginPath(); g.rect(-330, -420, 660, 780); g.fill(); g.stroke();
    g.fillStyle = "#8ab0c8"; g.beginPath(); g.rect(-270, -360, 540, 560); g.fill(); g.stroke();
    g.fillStyle = "#4a5a3a"; g.beginPath(); g.roundRect(-200, 40, 400, 170, 60); g.fill(); g.stroke(); // colete
    g.fillStyle = "#ecc8a4"; g.beginPath(); g.ellipse(0, -100, 130, 150, 0, 0, 7); g.fill(); g.stroke(); // rosto
    g.fillStyle = "#4a3020"; g.beginPath(); g.ellipse(0, -200, 140, 70, 0, Math.PI, 0); g.fill(); g.stroke(); // cabelo
    g.fillStyle = INK; for (const x of [-45, 45]) { g.beginPath(); g.ellipse(x, -100, 12, 18, 0, 0, 7); g.fill(); }
    g.beginPath(); g.arc(0, -40, 40, 0.2, Math.PI - 0.2); g.stroke(); // sorriso
    g.fillStyle = "#e0d8c8"; g.beginPath(); g.moveTo(330, -420); g.lineTo(230, -420); g.lineTo(330, -320); g.closePath(); g.fill(); g.stroke(); // canto dobrado
    g.restore();
    // mão (luva preta) segurando embaixo
    g.fillStyle = "#1e1a1a"; g.beginPath(); g.roundRect(380, 1180, 300, 200, 80); g.fill(); g.stroke();
    g.fillStyle = "#b0302a"; g.beginPath(); g.rect(420, 1370, 230, 600); g.fill(); g.stroke();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o caminhão em chamas cruzando a rua entre os dois (entra pela esquerda, fogo subindo) */
const Caminhao: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    traco(g, t);
    const x = -900 + Math.min(1, t / 0.5) * 1000;
    g.fillStyle = "rgba(255,120,40,0.25)"; g.fillRect(0, 0, 1080, 1920);
    g.save(); g.translate(x, 1050);
    g.fillStyle = "#8a8a90"; g.beginPath(); g.rect(-120, -360, 760, 420); g.fill(); g.stroke(); // carroceria
    g.fillStyle = "#c84a2a"; g.beginPath(); g.roundRect(640, -260, 300, 320, 30); g.fill(); g.stroke(); // cabine
    g.fillStyle = "#3a4a6a"; g.beginPath(); g.rect(720, -220, 160, 110); g.fill(); g.stroke();
    g.fillStyle = "#2a2a2e"; for (const w of [40, 420, 820]) { g.beginPath(); g.arc(w, 70, 80, 0, 7); g.fill(); g.stroke(); }
    g.restore();
    // chamas (pontas que fervem)
    const k = ferve(t);
    for (let i = 0; i < 9; i++) {
      const fx = x - 80 + i * 110, h = 260 + ((i * 97 + k * 53) % 160);
      g.fillStyle = i % 2 ? "#ff9a2a" : "#ffd04a"; g.beginPath(); g.moveTo(fx - 60, 700); g.quadraticCurveTo(fx - 20, 690 - h * 0.6, fx + 10 * (k - 1), 690 - h); g.quadraticCurveTo(fx + 30, 690 - h * 0.5, fx + 60, 700); g.closePath(); g.fill(); g.stroke();
    }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** os ratos no esgoto: cano escorrendo água verde e três ratos de olho vermelho correndo */
const Ratos: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    fundo(g, "#1e3a2a", "#0a160e"); traco(g, t);
    g.fillStyle = "#4a5a4a"; g.beginPath(); g.ellipse(540, 620, 420, 420, 0, 0, 7); g.fill(); g.stroke(); // boca do cano
    g.fillStyle = "#0e1a12"; g.beginPath(); g.ellipse(540, 620, 330, 330, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#5a8a4a"; g.beginPath(); g.rect(-20, 1240, 1120, 700); g.fill(); g.stroke(); // água
    for (let i = 0; i < 3; i++) {
      const x = ((i * 380 + t * 520) % 1500) - 200, y = 1180 + i * 150;
      g.save(); g.translate(x, y);
      g.fillStyle = "#5a5058"; g.beginPath(); g.ellipse(0, 0, 150, 80, 0, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(150, -20, 70, 50, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#c88a9a"; g.beginPath(); g.arc(120, -70, 26, 0, 7); g.fill(); g.stroke(); // orelha
      g.fillStyle = "#ff2a1e"; g.beginPath(); g.arc(175, -30, 12, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-150, 0); g.quadraticCurveTo(-280, -60 + 30 * Math.sin(t * 12 + i), -360, 20); g.lineWidth = 10; g.stroke(); g.lineWidth = 12;
      g.restore();
    }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o vírus G: tubo de vidro com líquido roxo brilhando, na mão do Birkin (ou da Ada, como amostra) */
const Tubo: React.FC<{ t: number; ate: number; luva?: boolean }> = ({ t, ate, luva }) => {
  const el = useCanvas((g) => {
    fundo(g, luva ? "#2a1a24" : "#e8eef2", luva ? "#120a10" : "#b8c8d0"); traco(g, t);
    const pulso = 0.5 + 0.5 * Math.sin(t * 6);
    const brilho = g.createRadialGradient(540, 820, 40, 540, 820, 520); brilho.addColorStop(0, `rgba(190,90,255,${0.35 + 0.25 * pulso})`); brilho.addColorStop(1, "rgba(190,90,255,0)");
    g.fillStyle = brilho; g.fillRect(0, 0, 1080, 1920);
    g.save(); g.translate(540, 860); g.rotate(0.12);
    g.fillStyle = "rgba(230,240,250,0.9)"; g.beginPath(); g.roundRect(-110, -420, 220, 760, 110); g.fill(); g.stroke(); // vidro
    g.fillStyle = "#a040e0"; g.beginPath(); g.roundRect(-90, -120, 180, 440, 90); g.fill(); // líquido
    g.fillStyle = "#e0a0ff"; for (let i = 0; i < 4; i++) { const y = 260 - ((t * 140 + i * 110) % 380); g.beginPath(); g.arc(-30 + i * 20, y, 12 + (i % 2) * 6, 0, 7); g.fill(); }
    g.fillStyle = "#c8a040"; g.beginPath(); g.roundRect(-130, -470, 260, 90, 20); g.fill(); g.stroke(); // tampa
    g.fillStyle = "#ffffff"; g.beginPath(); g.rect(-60, -330, 30, 160); g.fill();
    g.restore();
    // a mão: luva preta (Ada) ou luva de látex (Birkin)
    g.fillStyle = luva ? "#16141a" : "#e8e0d0"; g.beginPath(); g.roundRect(300, 1080, 480, 260, 110); g.fill(); g.stroke();
    g.fillStyle = luva ? "#c02a30" : "#ecebe6"; g.beginPath(); g.rect(400, 1320, 300, 640); g.fill(); g.stroke();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a seringa entrando no braço (fundo vermelho, sem sangue) */
const Seringa: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    fundo(g, "#5a1a22", "#1a0608"); traco(g, t);
    g.fillStyle = "#ecebe6"; g.beginPath(); g.moveTo(-40, 1500); g.lineTo(1120, 1020); g.lineTo(1120, 1360); g.lineTo(-40, 1840); g.closePath(); g.fill(); g.stroke(); // braço de jaleco
    g.fillStyle = "#efd2b8"; g.beginPath(); g.ellipse(560, 1260, 240, 120, -0.4, 0, 7); g.fill(); g.stroke(); // pele do pulso
    const ent = Math.min(1, t / 0.6), emp = Math.min(1, Math.max(0, (t - 0.6) / 0.6));
    g.save(); g.translate(560 - 60 * ent, 1150 - 160 * ent); g.rotate(-0.9);
    g.fillStyle = "rgba(230,240,250,0.9)"; g.beginPath(); g.rect(0, -60, 520, 120); g.fill(); g.stroke();
    g.fillStyle = "#a040e0"; g.beginPath(); g.rect(20 + 380 * emp, -44, 480 - 380 * emp, 88); g.fill();
    g.fillStyle = "#c8c8d0"; g.beginPath(); g.rect(500, -20, 200, 40); g.fill(); g.stroke(); g.beginPath(); g.rect(690, -70, 30, 140); g.fill(); g.stroke(); // êmbolo
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-150, 0); g.lineWidth = 8; g.stroke();
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a versão jogada fora: pilha de papéis do projeto e um X grande riscado por cima */
const Papeis: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    fundo(g, "#3a3a4a", "#1a1a24"); traco(g, t);
    for (let i = 0; i < 5; i++) {
      g.save(); g.translate(540 + (i - 2) * 40, 900 + (i - 2) * 30); g.rotate((i - 2) * 0.08);
      g.fillStyle = "#f4f0e4"; g.beginPath(); g.rect(-300, -400, 600, 800); g.fill(); g.stroke();
      g.strokeStyle = "#9aa0b0"; g.lineWidth = 8; for (let l = 0; l < 9; l++) { g.beginPath(); g.moveTo(-230, -300 + l * 70); g.lineTo(150 - (l % 3) * 60, -300 + l * 70); g.stroke(); }
      traco(g, t); g.restore();
    }
    const k = Math.min(1, Math.max(0, (t - 0.8) / 0.4)), k2 = Math.min(1, Math.max(0, (t - 1.2) / 0.4));
    g.strokeStyle = "#d02a2a"; g.lineWidth = 60;
    g.beginPath(); g.moveTo(240, 500); g.lineTo(240 + 600 * k, 500 + 800 * k); g.stroke();
    if (k2 > 0) { g.beginPath(); g.moveTo(840, 500); g.lineTo(840 - 600 * k2, 500 + 800 * k2); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "resident-evil-2-2",
  credito: "CAPCOM / RESIDENT EVIL 2",
  narracao: { fim: 114.26 },
  fimExtra: 1.8,
  banner: { t: 93.3, titulo: "Resident Evil 2", subtitulo: "Capcom", detalhe: "PlayStation · 1998", tipo: "games", imagem: "resident-evil-2-2/jogo.jpg", capitulo: 2, progresso: 0.4 },
  efeitos: {
    impactos: [11.0, 22.9, 47.8, 53.1, 57.8, 81.0, 87.7],
    fundos: [{ de: 30.3, ate: 31.9, simbolo: "?", cor: "#5a8a5a" }, { de: 55.7, ate: 57.4, simbolo: "!", cor: "#c03040" }, { de: 81.1, ate: 82.9, simbolo: "gota", cor: "#5a7ab0" }],
    tremores: [22.9, 47.8, 57.8, 87.7],
  },
  cenas: [
    { // 1. setembro de 1998: a cidade à noite; os mortos andando na faixa, vindo para a câmera
      a: 0, nome: "cruzamento", etiqueta: "1998.", moveis: MORTA,
      elenco: [
        { quem: Z1, seed: 81, lugar: "faixa", dx: -0.9, dz: -3.5, expr: "zombie", anda: { vel: 0.3, dir: "vem" }, mais: ZB },
        { quem: Z2, seed: 83, lugar: "faixa", dx: 0.3, dz: -5.0, expr: "zombie", anda: { vel: 0.3, dir: "vem" }, mais: ZB },
        { quem: Z3, seed: 85, lugar: "faixa", dx: 1.0, dz: -2.6, expr: "zombie", anda: { vel: 0.18, dir: "vem" }, mais: ZB },
      ],
      cam: { mira: "faixa", dz: -3.0, dist: 6.0, h: 2.4, alvoH: 1.0, fov: 50, empurra: 0.04 } },
    { // 2. Leon chega para o primeiro dia; atrás dele, as ruas cheias de mortos
      a: 7.2, nome: "cruzamento", etiqueta: "LEON.", moveis: MORTA,
      elenco: [
        { quem: LEON, seed: 34, lugar: "faixa", dz: 0.6, facing: 0, expr: [[0, "smile"], [1.6, "determined"], [3.8, "olhosGrandes"], [5.0, "assustado"]], maos: [[0, "acenar"], [1.6, null]], mais: (t) => (t > 3.8 ? PIST() : {}) },
        { quem: Z1, seed: 81, lugar: "faixa", dx: -1.2, dz: -4.2, expr: "zombie", anda: { vel: 0.25, dir: "vem" }, mais: ZB },
        { quem: Z2, seed: 83, lugar: "faixa", dx: 1.3, dz: -4.8, expr: "zombie", anda: { vel: 0.25, dir: "vem" }, mais: ZB },
      ],
      cam: { mira: "faixa", dz: 0.6, dist: 4.0, h: 1.4, alvoH: 1.0, fov: 50, empurra: 0.05 } },
    { // 3. Claire chega de moto, procurando o irmão: a foto do Chris (close desenhado)
      a: 13.8, nome: "lojaConveniencia", etiqueta: "CLAIRE.", trans: "folha",
      elenco: [{ quem: CLAIRE, seed: 52, lugar: "corredor", facing: 0, expr: [[0, "determined"], [2.6, "worried"], [5.8, "sad"]], maos: [[0, "acenar"], [2.6, "peito"]] }],
      cam: { mira: "corredor", dist: 2.5, h: 1.1, alvoH: 1.0, fov: 38, empurra: 0.06 },
      por_cima: (_s, t) => (t > 2.9 && t < 5.9 ? <Foto t={t - 2.9} ate={3.0} /> : null) },
    { // 4. os dois se encontram por acaso, fogem juntos; o caminhão em chamas passa entre eles
      a: 19.8, nome: "cruzamento", etiqueta: "O CAMINHÃO.", trans: "pincel", moveis: MORTA,
      elenco: [
        { quem: LEON, seed: 34, lugar: "faixa", dx: -0.6, facing: 1, expr: [[0, "surprised"], [1.0, "smile"], [1.9, "determined"], [3.1, "shock"], [4.2, "worried"]], mais: PIST },
        { quem: CLAIRE, seed: 52, lugar: "faixa", dx: 0.6, facing: -1, expr: [[0, "surprised"], [1.0, "smile_closed"], [1.9, "determined"], [3.1, "assustado"], [4.2, "worried"]] },
      ],
      cam: { mira: "faixa", dist: 4.2, h: 1.4, alvoH: 1.0, fov: 50, empurra: 0.05 },
      por_cima: (_s, t) => (t > 3.1 && t < 4.6 ? <Caminhao t={t - 3.1} ate={1.5} /> : null) },
    { // 5. cada um vai parar na delegacia: o corredor enorme e vazio
      a: 25.3, nome: "corredorAzul", etiqueta: "A DELEGACIA.", trans: "folha",
      elenco: [{ quem: LEON, seed: 34, lugar: "meio", dz: -1.6, expr: [[0, "worried"], [1.6, "olhaLado"], [3.4, "nervous"]], anda: { vel: 0.4, dir: "vem" }, mais: PIST }],
      cam: { segue: 0, dist: 3.4, h: 1.5, alvoH: 1.0, fov: 46 } },
    { // 6. "como o vírus chegou?" (fundo ?); "pelos esgotos, os ratos levaram" (close desenhado)
      a: 30.2, nome: "beco", etiqueta: "OS RATOS.", trans: "pincel",
      elenco: [{ quem: CLAIRE, seed: 52, lugar: "meio", facing: 0, expr: [[0, "pensativo"], [1.9, "olhaLado"], [3.8, "olhosGrandes"]], maos: [[0, "rosto"], [1.9, null]] }],
      cam: { mira: "meio", dist: 2.5, h: 1.1, alvoH: 1.0, fov: 38, empurra: 0.06 },
      por_cima: (_s, t) => (t > 2.6 && t < 5.1 ? <Ratos t={t - 2.6} ate={2.5} /> : null) },
    { // 7. embaixo da cidade: o laboratório do Birkin; o vírus G (close desenhado do tubo)
      a: 35.3, nome: "laboratorio", etiqueta: "BIRKIN.", trans: "folha",
      elenco: [{ quem: BIRKIN, seed: 45, lugar: "centro", facing: 0, expr: [[0, "neutral"], [3.4, "smile"], [5.9, "grin"]], maos: [[0, null], [3.4, "peito"], [5.9, null]] }],
      cam: { mira: "centro", dist: 2.6, h: 1.1, alvoH: 1.0, fov: 40, empurra: 0.05 },
      por_cima: (_s, t) => (t > 6.0 && t < 9.1 ? <Tubo t={t - 6.0} ate={3.1} /> : null) },
    { // 8. os soldados da própria Umbrella: atiram (clarão) e levam a maleta
      a: 44.5, nome: "laboratorio", etiqueta: "A MALETA.",
      elenco: [
        { quem: BIRKIN, seed: 45, lugar: "centro", dx: 0.8, facing: -1, expr: [[0, "surprised"], [1.4, "annoyed"], [3.3, "shock"], [4.0, "pained"]], maos: [[0, null], [3.3, "peito"]], mais: (t) => ({ encolher: t > 3.3 ? 0.35 : 0 }) },
        { quem: SOLDADO, seed: 31, lugar: "centro", dx: -0.6, facing: 1, expr: "stern", mais: PIST },
        { quem: SOLDADO, seed: 33, lugar: "centro", dx: -1.5, dz: -0.6, facing: 1, expr: "stern", mais: PIST },
      ],
      cam: { mira: "centro", dx: -0.35, dist: 5.2, h: 1.5, alvoH: 1.0, fov: 50, empurra: 0.04 } },
    { // 9. quase morto, ele injeta o vírus G em si mesmo (close + seringa desenhada; fundo !)
      a: 50.3, nome: "laboratorio", etiqueta: "VÍRUS G.",
      elenco: [{ quem: BIRKIN, seed: 45, lugar: "centro", facing: 0, expr: [[0, "pained"], [1.2, "sad"], [2.2, "determined"], [4.3, "shock"]], maos: [[0, "peito"], [2.2, null]],
        mais: (t) => ({ encolher: t < 2.2 ? 0.35 : 0 }) }],
      cam: { mira: "centro", dist: 2.4, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 },
      por_cima: (_s, t) => (t > 2.8 && t < 4.3 ? <Seringa t={t - 2.8} ate={1.5} /> : null) },
    { // 10. vira um monstro que não para de mudar: cresce na frente da câmera baixa
      a: 55.6, nome: "laboratorio", etiqueta: "O MONSTRO.",
      elenco: [{ quem: BIRKIN_G, seed: 45, lugar: "centro", dz: -0.8, facing: 0, expr: [[0, "shock"], [1.0, "zombie"], [3.4, "stern"]], escala: cresce,
        mais: (t) => ({ prop: t > 2.2 ? "claws" as const : null, encolher: 0.15 * Math.abs(Math.sin(t * 5)) }) }],
      cam: { mira: "centro", dz: -0.8, dist: 3.6, h: 0.6, alvoH: 1.4, fov: 52, empurra: 0.05 } },
    { // 11. a filha, Sherry, perdida; a Claire promete proteger a menina
      a: 60.6, nome: "escritorio", etiqueta: "SHERRY.", trans: "pincel",
      elenco: [
        { quem: SHERRY, seed: 63, lugar: "mesa", dx: -0.55, dz: 0.4, facing: 1, expr: [[0, "worried"], [2.9, "sad"], [4.6, "olhosGrandes"], [5.6, "relief"]] },
        { quem: CLAIRE, seed: 52, lugar: "mesa", dx: 0.6, dz: 0.4, facing: -1, expr: [[0, "worried"], [2.9, "smile_closed"], [4.6, "determined"], [5.6, "smile"]], maos: [[0, null], [4.6, "peito"]] },
      ],
      cam: { mira: "mesa", dz: 0.4, dist: 4.0, h: 1.3, alvoH: 0.85, fov: 48, empurra: 0.04 } },
    { // 12. o gigante de casaco persegue o Leon pelos corredores, sem pressa e sem parar
      a: 67.2, nome: "corredorAzul", etiqueta: "O GIGANTE.", trans: "folha",
      elenco: [
        { quem: LEON, seed: 34, lugar: "meio", dx: -0.35, dz: -3.2, expr: [[0, "assustado"], [2.2, "sweat"], [4.6, "assustado"]], anda: { vel: 0.6, dir: "vem" }, mais: PIST },
        { quem: GIGANTE, seed: 71, lugar: "porta", dx: 0.55, dz: 3.0, expr: "stern", anda: { vel: 0.45, dir: "vem" }, escala: () => [1.3, 1.3] },
      ],
      cam: { segue: 0, dist: 4.0, h: 1.6, alvoH: 1.1, fov: 50 } },
    { // 13. Leon conhece Ada, que diz procurar o namorado
      a: 73.8, nome: "garagem", etiqueta: "ADA.", trans: "pincel",
      elenco: [
        { quem: LEON, seed: 34, lugar: "carro", dx: -1.0, dz: 1.4, facing: 1, expr: [[0, "surprised"], [1.0, "blush"], [2.8, "smile"]], mais: PIST },
        { quem: ADA, seed: 58, lugar: "carro", dx: 0.2, dz: 1.4, facing: -1, expr: [[0, "smile"], [1.6, "piscadinha"], [2.8, "sad"]], maos: [[0, null], [2.8, "peito"]] },
      ],
      cam: { mira: "carro", dx: -0.4, dz: 1.4, dist: 4.0, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.04 } },
    { // 14. mas ela quer mesmo é a amostra do vírus (close de canto + o tubo na luva preta)
      a: 78.1, nome: "garagem", etiqueta: "A AMOSTRA.",
      elenco: [{ quem: ADA, seed: 58, lugar: "carro", dx: 0.2, dz: 1.4, facing: 0, expr: [[0, "olhaLado"], [0.9, "grin"]] }],
      cam: { mira: "carro", dx: 0.2, dz: 1.4, dist: 2.4, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 },
      por_cima: (_s, t) => (t > 1.2 && t < 2.8 ? <Tubo t={t - 1.2} ate={1.6} luva /> : null) },
    { // 15. a Sherry infectada pelo próprio pai; a Claire chega com a vacina
      a: 80.9, nome: "laboratorio", etiqueta: "A VACINA.", trans: "folha",
      elenco: [
        { quem: SHERRY, seed: 63, lugar: "centro", dx: -0.5, facing: 1, expr: [[0, "pained"], [1.6, "cry"], [3.8, "dazed"], [4.6, "relief"]], mais: (t) => ({ encolher: t < 3.8 ? 0.3 : 0 }) },
        { quem: CLAIRE, seed: 52, lugar: "centro", dx: 0.7, facing: -1, expr: [[0, "worried"], [2.5, "determined"], [4.6, "smile"]], maos: [[0, null], [2.5, "segurar"], [4.6, "peito"]] },
      ],
      cam: { mira: "centro", dist: 4.0, h: 1.3, alvoH: 0.85, fov: 48, empurra: 0.04 } },
    { // 16. no fim, o laboratório começa a se destruir: os três correm para o trem
      a: 86.3, nome: "estacao", etiqueta: "O TREM.", trans: "pincel",
      elenco: [
        { quem: LEON, seed: 34, lugar: "beira", dx: -0.75, dz: 0.6, facing: 1, expr: [[0, "determined"], [1.4, "assustado"]], mais: PIST },
        { quem: SHERRY, seed: 63, lugar: "beira", dx: 0, dz: 0.8, facing: 0, expr: [[0, "worried"], [1.4, "assustado"]] },
        { quem: CLAIRE, seed: 52, lugar: "beira", dx: 0.75, dz: 0.6, facing: -1, expr: [[0, "determined"], [1.4, "shock"]], maos: [[0, "acenar"], [1.4, null]] },
      ],
      cam: { mira: "beira", dz: 0.6, dist: 3.3, lado: 2.2, h: 1.5, alvoH: 0.9, fov: 56, empurra: 0.04 } },
    { // 17. os três fogem no trem subterrâneo; a cidade fica para trás
      a: 89.0, nome: "tremNoite", etiqueta: "ADEUS.", trans: "folha",
      elenco: [
        { quem: LEON, seed: 34, lugar: "corredor", dx: -0.5, dz: 0.3, facing: 1, expr: [[0, "relief"], [2.4, "olhaBaixo"]] },
        { quem: SHERRY, seed: 63, lugar: "corredor", dx: 0.0, dz: 0.8, facing: 0, expr: [[0, "dazed"], [2.4, "smile_closed"]] },
        { quem: CLAIRE, seed: 52, lugar: "corredor", dx: 0.5, dz: 0.1, facing: -1, expr: [[0, "relief_open"], [2.4, "sad"]], maos: [[0, null], [2.4, "peito"]] },
      ],
      cam: { mira: "corredor", dz: 0.3, dist: 4.0, h: 1.4, alvoH: 0.9, fov: 50, empurra: 0.04 } },
    { // 18. 1998, PlayStation: o banner entra embaixo; câmera baixa (rostos no alto do quadro)
      a: 93.2, nome: "cruzamento", etiqueta: "1998.", trans: "pincel", moveis: MORTA,
      elenco: [
        { quem: LEON, seed: 34, lugar: "faixa", dx: -0.55, facing: 1, expr: [[0, "determined"], [2.6, "smile"]], mais: PIST },
        { quem: CLAIRE, seed: 52, lugar: "faixa", dx: 0.55, facing: -1, expr: [[0, "determined"], [2.6, "piscadinha"], [4.0, "smile"]] },
      ],
      cam: { mira: "faixa", dist: 4.2, h: 1.0, alvoH: 0.5, fov: 50, empurra: 0.03 } },
    { // 19. quase foi outro jogo: a versão adiantada vai para o lixo (papéis riscados)
      a: 99.1, nome: "escritorio", etiqueta: "QUASE OUTRO JOGO.", trans: "folha",
      elenco: [{ quem: LEON, seed: 34, lugar: "mesa", dz: 0.6, facing: 0, expr: [[0, "pensativo"], [1.9, "olhosGrandes"], [4.6, "surprised"]], maos: [[0, "rosto"], [1.9, null]] }],
      cam: { mira: "mesa", dz: 0.6, dist: 2.6, h: 1.1, alvoH: 1.0, fov: 40, empurra: 0.05 },
      por_cima: (_s, t) => (t > 2.0 && t < 4.6 ? <Papeis t={t - 2.0} ate={2.6} /> : null) },
    { // 20. foi aí que nasceu a Claire (close, brilho)
      a: 105.4, nome: "lojaConveniencia", etiqueta: "CLAIRE.", trans: "pincel",
      elenco: [{ quem: CLAIRE, seed: 52, lugar: "corredor", facing: 0, expr: [[0, "estrelas"], [0.9, "piscadinha"]], maos: [[0, "paz"]], sinal: [[0, "brilho"]] }],
      cam: { mira: "corredor", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 } },
    { // 21. a lição: quem cria o monstro nunca é quem paga por ele (os três no amanhecer, de pé no trilho)
      a: 106.7, nome: "trilhoNevoa", etiqueta: "A LIÇÃO.", trans: "folha",
      elenco: [
        { quem: LEON, seed: 34, lugar: "beira", dx: -0.75, facing: 1, expr: [[0, "sad"], [2.2, "pensativo"]] },
        { quem: SHERRY, seed: 63, lugar: "beira", dx: 0, dz: 0.3, facing: 0, expr: [[0, "olhaBaixo"], [2.2, "sad"]] },
        { quem: CLAIRE, seed: 52, lugar: "beira", dx: 0.75, facing: -1, expr: [[0, "sad"], [2.2, "olhaLado"]], maos: [[0, "peito"]] },
      ],
      cam: { mira: "beira", dist: 5.4, h: 1.5, alvoH: 0.9, fov: 50, empurra: 0.03 } },
    { // 22. "e você, ficaria com o Leon ou com a Claire?"
      a: 111.8, nome: "trilhoNevoa", etiqueta: "COMENTA.",
      elenco: [
        { quem: LEON, seed: 34, lugar: "beira", dx: -0.6, facing: 1, expr: [[0, "smile"], [1.5, "piscadinha"], [3.0, "grin"]], mais: PIST, sinal: [[0, null], [1.2, "pergunta"]] },
        { quem: CLAIRE, seed: 52, lugar: "beira", dx: 0.6, facing: -1, expr: [[0, "smile_closed"], [1.8, "piscadinha"], [3.0, "laugh"]], maos: [[0, null], [1.8, "paz"]] },
      ],
      cam: { mira: "beira", dist: 4.0, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.03 } },
  ],
});
export const ResidentEvil2v2 = H.Video, ResidentEvil2v2Audio = H.Audio, RESIDENTEVIL2V2_FRAMES = H.FRAMES;

// "ResidentEvil3v2": Resident Evil 3 refeito no molde (mesma história e mesmo áudio do vídeo de dezembro, videos/re3/).
// Raccoon City cai; a Jill tenta fugir; o Nemesis cai do céu atrás de quem sobrou da equipe dela; o Carlos, mercenário da
// própria Umbrella, ajuda; o Nikolai trai; a torre do relógio e a infecção; o Carlos busca a vacina; o míssil, a última luta
// e o helicóptero antes do clarão. Roteiro: roteiros/games/resident-evil-3-2.md (fora do git).
// Tempos em segundos da NARRAÇÃO (palavras.json). Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs ResidentEvil3v2
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria, paraAtor, AtorSimples } from "../comum/Historia";
import { Outfit } from "../comum/toon";
import { vestirDeJogo } from "../comum/games";

// ---------------- elenco (roupas e cores do jogo, no traço do canal) ----------------
// Jill: cabelo castanho curto, top azul, saia preta, botas, coldre
const JILL: Outfit = vestirDeJogo("aventureira", { jacket: "#2f5fb0", manga: "#f2cdb0", pants: "#1c1c22", saia: "#1c1c22", boots: "#2a1e18",
  hat: "bob", hair: "#5a3220", cap: undefined, mochila: undefined, luvas: undefined, coldre: "#2a2a2e", cinturao: "#2a2a2e", skin: "#f2cdb0", seed: 37 });
// Carlos: uniforme verde-acinzentado de mercenário, colete escuro, cabelo escuro
const CARLOS: Outfit = vestirDeJogo("soldado", { jacket: "#4a5a50", colete: "#2a3038", pants: "#3a4658", boots: "#1e1a18", hat: "tufos",
  hair: "#2a1a14", luvas: "#1e1e22", coldre: "#1e1e22", cinturao: "#2a2420", skin: "#e2b892", seed: 31 });
// Nemesis: gigante de sobretudo preto, pele cinza-arroxeada, olhos vermelhos (dentro do olho), cara de vilão
const NEMESIS: Outfit = vestirDeJogo("soldado", { jacket: "#1c1a20", colete: undefined, pants: "#2a2228", boots: "#141214", hat: "hair", hair: "#6a5a6a",
  luvas: "#1a1418", coldre: undefined, cinturao: "#3a3038", skin: "#a8909c", olhos: "#ff2a1e", vilao: true, seed: 91 });
// Nikolai: o mercenário traidor, grisalho de bigode
const NIKOLAI: Outfit = vestirDeJogo("soldado", { jacket: "#4a5a50", colete: "#2a3038", pants: "#3a4658", hat: "hair", hair: "#b8b8b8",
  moustache: "#b8b8b8", skin: "#e8c4a4", vilao: true, seed: 94 });
// Brad, o antigo colega da equipe: colete verde, boné
const BRAD: Outfit = vestirDeJogo("policial", { jacket: "#6a7048", colete: "#4a5a2a", hat: "cap", cap: "#2a3a6a", hair: "#6a4a2a", seed: 97 });
// o chefe de polícia que não acreditou
const CHEFE: Outfit = vestirDeJogo("policial", { hat: "hair", hair: "#2a1e14", moustache: "#2a1e14", build: "stout", skin: "#e4bc98", seed: 99 });
// mortos-vivos: civis de roupa rasgada, pele esverdeada
const zumbi = (jacket: string, pants: string, seed: number): Outfit => vestirDeJogo("sobrevivente", { jacket, aberta: "#8a8a80", pants, mochila: undefined,
  barba: undefined, hat: "tufos", hair: "#3a3428", skin: "#a4b096", seed });
const Z1 = zumbi("#6a5040", "#3a3a40", 101), Z2 = zumbi("#4a5a6a", "#4a4030", 103), Z3 = zumbi("#7a4a4a", "#2a3040", 105);

const GIGANTE = { escala: () => [1.35, 1.35] as [number, number] };
const PIST = () => ({ prop: "pistol" as const });
const morto = (quem: Outfit, seed: number, lugar: string, dx: number, dz: number, vel = 0.3): AtorSimples =>
  ({ quem, seed, lugar, dx, dz, expr: [[0, "zombie"], [1.8, "dazed"], [3.4, "zombie"]], anda: { vel, dir: "vem" }, mais: () => ({ jeito: "largado" as const }) });

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const cl = (x: number) => Math.max(0, Math.min(1, x));

/** o míssil cruzando o céu em cima da cidade (só a parte de cima do quadro; os dois ficam embaixo) */
const Missil: React.FC<{ t: number }> = ({ t }) => {
  const el = useCanvas((g) => {
    const k = cl((t - 0.8) / 3.8), u = 1 - (1 - k) ** 2;
    const P = (s: number) => [1180 - 900 * s, 120 + 360 * s * s] as const;
    g.lineCap = "round"; g.lineJoin = "round";
    // rastro de fumaça
    for (let i = 0; i < 26; i++) {
      const s = u * (i / 26); const [x, y] = P(s);
      g.fillStyle = `rgba(230,220,210,${0.18 + 0.5 * (i / 26)})`; g.beginPath(); g.arc(x + Math.sin(i * 2.1) * 6, y, 16 + 22 * (1 - i / 26), 0, 7); g.fill();
    }
    const [x, y] = P(u), [x2, y2] = P(Math.max(0, u - 0.02));
    g.save(); g.translate(x, y); g.rotate(Math.atan2(y - y2, x - x2));
    g.strokeStyle = INK; g.lineWidth = 9 + ferve(t);
    g.fillStyle = "#ffb040"; g.beginPath(); g.ellipse(-110, 0, 40 + 10 * ferve(t), 18, 0, 0, 7); g.fill(); // chama
    g.fillStyle = "#e8e4dc"; g.beginPath(); g.roundRect(-90, -22, 150, 44, 22); g.fill(); g.stroke();
    g.fillStyle = "#c83a2a"; g.beginPath(); g.moveTo(60, -22); g.quadraticCurveTo(110, 0, 60, 22); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#9a9a9a"; g.beginPath(); g.moveTo(-80, -22); g.lineTo(-110, -52); g.lineTo(-50, -22); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-80, 22); g.lineTo(-110, 52); g.lineTo(-50, 22); g.fill(); g.stroke();
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: cl(t / 0.4) }}>{el}</AbsoluteFill>;
};

/** o helicóptero subindo sobre a cidade em chamas e o clarão branco do míssil (em `flash` s) */
const Fuga: React.FC<{ t: number; flash: number; ate: number }> = ({ t, flash, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#1a1430"); f.addColorStop(0.6, "#5a2a3a"); f.addColorStop(1, "#e0703a");
    g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round";
    // a cidade embaixo, com janelas acesas e fogo
    const pr = [[0, 1380, 170], [150, 1300, 140], [270, 1430, 160], [420, 1250, 130], [540, 1360, 190], [720, 1290, 150], [860, 1400, 230]];
    for (const [x, y, w] of pr) {
      g.fillStyle = "#24182a"; g.lineWidth = 10 + k; g.beginPath(); g.rect(x, y, w, 1920 - y); g.fill(); g.stroke();
      g.fillStyle = "#f0b050"; for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) if ((i * 7 + j * 3 + x) % 5 < 2) { g.fillRect(x + 22 + i * (w / 3.3), y + 40 + j * 70, 20, 28); }
    }
    for (let i = 0; i < 7; i++) { const x = 80 + i * 150, h = 90 + 50 * Math.sin(t * 9 + i * 2); g.fillStyle = i % 2 ? "#ff8a2a" : "#ffc040"; g.beginPath(); g.moveTo(x - 50, 1920); g.quadraticCurveTo(x, 1520 - h, x + 50, 1920); g.fill(); }
    // helicóptero subindo para a direita
    const u = cl(t / flash), hx = 160 + 700 * u, hy = 1100 - 620 * u;
    g.save(); g.translate(hx, hy); g.rotate(-0.12); g.lineWidth = 11 + k; g.fillStyle = "#3a4a3a";
    g.beginPath(); g.ellipse(0, 0, 120, 62, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-100, -10); g.lineTo(-300, -30); g.lineTo(-300, 10); g.lineTo(-100, 25); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#9ac8e0"; g.beginPath(); g.ellipse(55, -12, 48, 30, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-60, 70); g.lineTo(80, 70); g.moveTo(-30, 62); g.lineTo(-30, 72); g.moveTo(50, 62); g.lineTo(50, 72); g.stroke();
    const r = 230 * Math.abs(Math.cos(t * 30)); g.lineWidth = 12; g.beginPath(); g.moveTo(-r, -78); g.lineTo(r, -78); g.moveTo(0, -62); g.lineTo(0, -80); g.stroke();
    g.restore();
    // o clarão: cúpula branca subindo da cidade e a tela branca
    const c = t - flash;
    if (c > 0) {
      const R = 300 + 2200 * cl(c / 0.5);
      const gr = g.createRadialGradient(540, 1700, 0, 540, 1700, R); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.7, "rgba(255,250,220,0.95)"); gr.addColorStop(1, "rgba(255,240,200,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
    }
  }, [t]);
  return <AbsoluteFill style={{ opacity: t < ate - 0.3 ? 1 : cl((ate - t) / 0.3) }}>{el}</AbsoluteFill>;
};

/** o papel na mesa: "1.9" escrito, riscado em vermelho (risca) e o "3" por cima (tres) */
const Papel: React.FC<{ t: number; risca: number; tres: number; ate: number }> = ({ t, risca, tres, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#6a4428"; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(40,20,10,0.35)"; g.lineWidth = 6; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, 140 * i + 30); g.bezierCurveTo(300, 140 * i + 60, 700, 140 * i, 1080, 140 * i + 40); g.stroke(); }
    g.save(); g.translate(540, 960); g.rotate(-0.06);
    g.strokeStyle = INK; g.lineWidth = 12 + k; g.lineJoin = "round"; g.lineCap = "round";
    g.fillStyle = "#f4ecd8"; g.beginPath(); g.rect(-360, -470, 720, 940); g.fill(); g.stroke();
    g.strokeStyle = "rgba(90,120,170,0.5)"; g.lineWidth = 4; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(-320, -380 + i * 75); g.lineTo(320, -380 + i * 75); g.stroke(); }
    g.fillStyle = "#2a2a3a"; g.font = "900 280px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("1.9", 0, -60);
    const r = cl((t - risca) / 0.35);
    if (r > 0) { g.strokeStyle = "#d02a2a"; g.lineWidth = 30; g.beginPath(); g.moveTo(-280, 10); g.lineTo(-280 + 560 * r, -150 * r); g.stroke(); }
    const q = cl((t - tres) / 0.25);
    if (q > 0) { g.save(); g.translate(150, 250); g.rotate(0.08); const s = q < 1 ? 0.6 + 0.6 * q : 1.08 - 0.08 * Math.min(1, (t - tres - 0.25) * 4); g.scale(s, s);
      g.fillStyle = "#d02a2a"; g.strokeStyle = INK; g.lineWidth = 10; g.font = "900 300px 'Arial Black', Impact, sans-serif"; g.strokeText("3", 0, 0); g.fillText("3", 0, 0); g.restore(); }
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: cl(t / 0.3) * (t < ate - 0.3 ? 1 : cl((ate - t) / 0.3)) }}>{el}</AbsoluteFill>;
};

/** ela desmaia: as bordas escurecem até fechar */
const Apaga: React.FC<{ u: number }> = ({ u }) => (
  <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse at 50% 38%, rgba(0,0,0,0) ${Math.round(60 - 50 * u)}%, rgba(8,4,12,${0.35 + 0.6 * u}) ${Math.round(85 - 40 * u)}%)` }} />
);

// o gigante caindo do céu: em `t0` s ele está no alto, em `t1` toca o chão
const caindo = (s: AtorSimples, t0: number, t1: number) => {
  const a = paraAtor(s);
  return { ...a, onde: (t: number, l: Record<string, [number, number, number]>) => { const p = a.onde(t, l); const u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))); return [p[0], p[1] + 9 * (1 - u * u), p[2]] as [number, number, number]; } };
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "resident-evil-3-2",
  credito: "CAPCOM / RESIDENT EVIL 3",
  narracao: { fim: 98.18 },
  fimExtra: 1.8,
  banner: { t: 74.0, titulo: "Resident Evil 3", subtitulo: "Capcom", detalhe: "PlayStation · 1999", tipo: "games", imagem: "resident-evil-3-2/jogo.jpg", capitulo: 3, progresso: 0.5 },
  efeitos: {
    impactos: [20.95, 55.3, 69.2, 72.9],
    fundos: [{ de: 40.6, ate: 42.4, simbolo: "?", cor: "#5a7ab0" }, { de: 11.3, ate: 12.5, simbolo: "raio", cor: "#c05050" }],
    tremores: [20.95, 55.3, 69.2],
  },
  cenas: [
    { // 1. 1998: Raccoon City caindo, os mortos andando no cruzamento
      a: 0, nome: "cruzamento", etiqueta: "1998.",
      elenco: [morto(Z1, 101, "faixa", -1.1, -3.0), morto(Z2, 103, "faixa", 0.2, -4.2, 0.25), morto(Z3, 105, "faixa", 1.3, -3.4, 0.35)],
      cam: { mira: "faixa", dz: -2.5, dist: 6.0, h: 1.7, alvoH: 1.1, fov: 52, empurra: 0.06 } },
    { // 2. Jill Valentine decide fugir (close, pistola)
      a: 5.3, nome: "ruaNoite", etiqueta: "JILL.", trans: "pincel",
      elenco: [{ quem: JILL, seed: 37, lugar: "meio", expr: [[0, "olhaLado"], [0.9, "determined"], [2.0, "stern"]], mais: PIST }],
      cam: { mira: "meio", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 } },
    { // 3. ela sobreviveu à mansão, avisou todo mundo, e o chefe riu
      a: 8.1, nome: "escritorio", etiqueta: "NINGUÉM ACREDITOU.", trans: "folha",
      elenco: [
        { quem: JILL, seed: 37, lugar: "mesa", dx: -0.55, facing: 1, expr: [[0, "worried"], [1.7, "determined"], [3.2, "emburrado"]], maos: [[0, "peito"], [1.7, "acenar"], [3.2, null]] },
        { quem: CHEFE, seed: 99, lugar: "mesa", dx: 0.55, facing: -1, expr: [[0, "stern"], [1.7, "annoyed"], [3.2, "laugh"]] },
      ],
      cam: { mira: "mesa", dist: 4.4, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.05 } },
    { // 4. a cidade inteira virou o que ela viu: os mortos chegando pelo beco
      a: 12.6, nome: "beco", etiqueta: "A CIDADE.", trans: "pincel",
      elenco: [
        { quem: JILL, seed: 37, lugar: "meio", dz: 1.6, expr: [[0, "olhaLado"], [1.0, "assustado"], [2.4, "determined"]], mais: (t) => ({ ...PIST(), encolher: t > 1 && t < 2.4 ? 0.3 : 0 }) },
        morto(Z1, 101, "meio", -1.1, -3.5, 0.35), morto(Z3, 105, "meio", 0.8, -4.0, 0.3),
      ],
      cam: { mira: "meio", dz: 1.6, dist: 4.2, h: 1.3, alvoH: 1.0, fov: 50, empurra: 0.05 } },
    { // 5. na frente da delegacia, o Brad corre até ela pedindo ajuda
      a: 15.9, nome: "cruzamento", etiqueta: "BRAD.", trans: "folha",
      elenco: [
        { quem: JILL, seed: 37, lugar: "faixa", dx: 0.5, dz: 0.8, facing: -1, expr: [[0, "olhaLado"], [1.8, "surprised"], [3.2, "worried"]], mais: PIST },
        { quem: BRAD, seed: 97, lugar: "faixa", dx: -0.5, dz: -3.8, expr: [[0, "assustado"], [2.6, "sweat"]], anda: { vel: 0.9, dir: "vem" }, maos: [[2.6, "acenar"]] },
      ],
      cam: { mira: "faixa", dz: -0.6, dist: 5.0, h: 1.4, alvoH: 1.0, fov: 50, empurra: 0.04 } },
    { // 6a. algo enorme cai do céu atrás do Brad
      a: 20.3, nome: "cruzamento", etiqueta: "ALGO CAI.",
      elenco: [
        { quem: JILL, seed: 37, lugar: "faixa", dx: 0.5, dz: 0.8, facing: -1, expr: "olhosGrandes", mais: PIST },
        { quem: BRAD, seed: 97, lugar: "faixa", dx: -0.5, dz: -0.6, facing: 1, expr: "olhosGrandes", maos: "acenar" },
        caindo({ quem: NEMESIS, seed: 91, lugar: "faixa", dx: -0.9, dz: -2.6, expr: "zombie", ...GIGANTE }, 0, 0.6),
      ],
      cam: { mira: "faixa", dz: -0.8, dist: 5.6, h: 1.2, alvoH: 1.6, fov: 54 } },
    { // 6b. o clarão: o Brad some (fora da tela); a Jill cara a cara com o gigante
      a: 20.95, nome: "cruzamento", etiqueta: "ALGO CAI.",
      elenco: [
        { quem: JILL, seed: 37, lugar: "faixa", dx: 0.5, dz: 0.8, facing: -1, expr: [[0, "shock"], [1.0, "assustado"], [2.0, "determined"]], mais: PIST },
        { quem: NEMESIS, seed: 91, lugar: "faixa", dx: -0.6, dz: -1.4, facing: 1, expr: "zombie", ...GIGANTE },
      ],
      cam: { mira: "faixa", dz: -0.2, dist: 4.6, h: 1.2, alvoH: 1.3, fov: 50, empurra: 0.06 } },
    { // 7. é o Nemesis: close de baixo; uma ordem só, caçar quem sobrou da equipe
      a: 23.9, nome: "cruzamento", etiqueta: "NEMESIS.", trans: "folha",
      elenco: [{ quem: NEMESIS, seed: 91, lugar: "faixa", dz: -1.4, expr: [[0, "zombie"], [2.6, "stern"], [4.2, "zombie"]], ...GIGANTE }],
      cam: { mira: "faixa", dz: -1.4, dist: 2.6, h: 0.7, alvoH: 1.55, fov: 48, empurra: 0.05 } },
    { // 8. ele não se cansa: o gigante vem pelo beco, a Jill olha para trás
      a: 30.2, nome: "beco", etiqueta: "ELE NÃO PARA.", trans: "pincel",
      elenco: [
        { quem: JILL, seed: 37, lugar: "meio", dx: 0.5, dz: 1.6, facing: -1, expr: [[0, "sweat"], [1.6, "assustado"], [2.6, "determined"]], mais: PIST },
        { quem: NEMESIS, seed: 91, lugar: "meio", dx: -0.6, dz: -5.5, expr: [[0, "zombie"], [2.3, "stern"]], anda: { vel: 0.5, dir: "vem" }, ...GIGANTE },
      ],
      cam: { mira: "meio", dz: 0.6, dist: 4.4, h: 1.3, alvoH: 1.2, fov: 50, empurra: 0.05 } },
    { // 9. pelo caminho, a Jill encontra o Carlos, mercenário da própria Umbrella
      a: 33.9, nome: "ruaChuva", etiqueta: "CARLOS.", trans: "folha",
      elenco: [
        { quem: JILL, seed: 37, lugar: "meio", dx: -0.55, facing: 1, expr: [[0, "stern"], [1.5, "olhaLado"], [3.4, "annoyed"], [5.0, "smile_closed"]], mais: () => ({ ...PIST(), molhado: true }) },
        { quem: CARLOS, seed: 31, lugar: "meio", dx: 0.55, facing: -1, expr: [[0, "smile"], [1.4, "grin"], [3.0, "determined"], [4.8, "smile_closed"]], maos: [[0, "acenar"], [3.0, "peito"], [4.8, null]], mais: () => ({ molhado: true }) },
      ],
      cam: { mira: "meio", dist: 4.4, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.05 } },
    { // 10. ninguém contou a ele o que a empresa fez com a cidade (close)
      a: 40.1, nome: "ruaChuva", etiqueta: "A UMBRELLA.",
      elenco: [{ quem: CARLOS, seed: 31, lugar: "meio", dx: 0.55, expr: [[0, "shock"], [1.2, "sad"], [2.3, "olhaBaixo"]], maos: [[1.2, "nuca"]], mais: () => ({ molhado: true }) }],
      cam: { mira: "meio", dx: 0.55, dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 } },
    { // 11. juntos, eles tentam ligar um bonde velho
      a: 43.3, nome: "tremNoite", etiqueta: "O BONDE.", trans: "pincel",
      elenco: [
        { quem: JILL, seed: 37, lugar: "corredor", dx: -0.5, dz: 0.4, facing: 1, expr: [[0, "determined"], [2.0, "smile_closed"]], mais: PIST },
        { quem: CARLOS, seed: 31, lugar: "corredor", dx: 0.5, dz: 0.4, facing: -1, expr: [[0, "sweat"], [1.4, "determined"], [2.6, "grin"]], maos: [[0, "segurar"], [2.6, "paz"]] },
      ],
      cam: { mira: "corredor", dz: 0.4, dist: 4.0, h: 1.4, alvoH: 1.0, fov: 50, empurra: 0.05 } },
    { // 12. o traidor: o Nikolai quer vender os dados da Umbrella e largar todo mundo (close)
      a: 46.7, nome: "escritorio", etiqueta: "O TRAIDOR.", trans: "folha",
      elenco: [{ quem: NIKOLAI, seed: 94, lugar: "mesa", expr: [[0, "stern"], [2.4, "grin"], [4.3, "laugh"]], maos: [[2.4, "peito"], [4.3, null]] }],
      cam: { mira: "mesa", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.08 } },
    { // 13. na torre do relógio, o Nemesis alcança a Jill e infecta ela (clarão)
      a: 52.6, nome: "castelo", etiqueta: "A TORRE.", trans: "pincel",
      elenco: [
        { quem: NEMESIS, seed: 91, lugar: "patio", dx: -0.8, dz: -0.8, facing: 1, expr: [[0, "stern"], [2.6, "zombie"]], ...GIGANTE },
        { quem: JILL, seed: 37, lugar: "patio", dx: 0.8, dz: 0.6, facing: -1, expr: [[0, "determined"], [1.3, "assustado"], [2.7, "pained"]], maos: [[2.7, "peito"]], mais: (t) => (t < 2.7 ? PIST() : { encolher: 0.35 }) },
      ],
      cam: { mira: "patio", dz: 0, dist: 4.8, h: 1.4, alvoH: 1.4, fov: 52, empurra: 0.06 } },
    { // 14. ela desmaia (close, a tela escurece)
      a: 57.0, nome: "castelo",
      elenco: [{ quem: JILL, seed: 37, lugar: "patio", dx: 0.8, dz: 0.6, expr: [[0, "pained"], [0.3, "dazed"]], mais: (t) => ({ encolher: 0.35, blink: t > 0.5 ? true : undefined }) }],
      cam: { mira: "patio", dx: 0.8, dz: 0.6, dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.04 },
      por_cima: (_s, t) => <Apaga u={Math.min(1, t / 0.8)} /> },
    { // 15. o Carlos atravessa um hospital cheio de mortos para buscar a vacina
      a: 57.8, nome: "corredorAzul", etiqueta: "HOSPITAL.", trans: "folha",
      elenco: [
        { quem: CARLOS, seed: 31, lugar: "meio", dz: -2.5, expr: [[0, "determined"], [2.0, "sweat"]], anda: { vel: 0.6, dir: "vem" }, mais: PIST },
        morto(Z2, 103, "meio", -0.65, -6.5, 0.3), morto(Z1, 101, "meio", 0.7, -7.4, 0.25),
      ],
      cam: { segue: 0, dist: 4.0, lado: 0.2, h: 1.3, alvoH: 1.0, fov: 48 } },
    { // 16. e volta a tempo: a Jill acorda
      a: 61.5, nome: "quartoHospital", etiqueta: "A VACINA.", trans: "pincel",
      elenco: [
        { quem: JILL, seed: 37, lugar: "cadeira", dx: -1.35, dz: 0.3, facing: 1, expr: [[0, "dazed"], [0.6, "relief"]] },
        { quem: CARLOS, seed: 31, lugar: "cadeira", dx: -0.35, dz: 0.3, facing: -1, expr: [[0, "worried"], [0.6, "smile_closed"]], maos: "segurar" },
      ],
      cam: { mira: "cadeira", dx: -0.85, dz: 0.3, dist: 4.4, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.04 } },
    { // 17. enquanto isso, o governo decide: um míssil vai apagar a cidade
      a: 63.0, nome: "terraco", etiqueta: "O MÍSSIL.", trans: "folha",
      elenco: [
        { quem: JILL, seed: 37, lugar: "mureta", dx: -0.5, dz: 1.0, look: 0.5, expr: [[0, "worried"], [2.6, "olhosGrandes"], [4.0, "determined"]] },
        { quem: CARLOS, seed: 31, lugar: "mureta", dx: 0.5, dz: 1.0, look: 0.5, expr: [[0, "olhaLado"], [2.6, "assustado"], [4.0, "worried"]] },
      ],
      cam: { mira: "mureta", dz: 1.0, dist: 4.4, h: 0.9, alvoH: 1.1, fov: 52, empurra: 0.04 },
      por_cima: (_s, t) => <Missil t={t} /> },
    { // 18. a última luta: a Jill contra o Nemesis no laboratório
      a: 68.4, nome: "laboratorio", etiqueta: "ÚLTIMA VEZ.", trans: "pincel",
      elenco: [
        { quem: NEMESIS, seed: 91, lugar: "centro", dx: -0.9, dz: -1.2, facing: 1, expr: [[0, "zombie"], [0.8, "pained"]], ...GIGANTE },
        { quem: JILL, seed: 37, lugar: "centro", dx: 0.65, dz: 0.8, facing: -1, expr: [[0, "annoyed"], [0.8, "determined"]], mais: () => ({ prop: "launcher" as const }) },
      ],
      cam: { mira: "centro", dz: -0.2, dist: 4.8, h: 1.3, alvoH: 1.3, fov: 52, empurra: 0.06 } },
    { // 19. foge de helicóptero segundos antes do clarão (close desenhado); depois os dois a salvo
      a: 70.5, nome: "telhadoEstrelas", etiqueta: "O CLARÃO.", trans: "folha",
      elenco: [
        { quem: JILL, seed: 37, lugar: "telhado", facing: 1, expr: [[0, "relief"], [3.0, "smile_closed"]] },
        { quem: CARLOS, seed: 31, lugar: "telhado2", dx: 0.6, facing: -1, expr: [[0, "relief_open"], [3.0, "smile"]] },
      ],
      cam: { mira: "telhado", dx: 0.35, dist: 4.0, h: 0.9, alvoH: 1.0, fov: 50, empurra: 0.04 },
      por_cima: (_s, t) => (t < 3.0 ? <Fuga t={t} flash={2.4} ate={3.0} /> : null) },
    { // 20. 1999: o banner entra embaixo; lutar ou correr
      a: 73.9, nome: "ruaNoite", etiqueta: "1999.", trans: "pincel",
      elenco: [{ quem: JILL, seed: 37, lugar: "meio", facing: 1, expr: [[0, "smile"], [2.4, "determined"], [4.6, "piscadinha"], [6.2, "stern"]], maos: [[4.6, "acenar"], [6.2, null]], sinal: [[0, null], [6.0, "pergunta"]], mais: PIST }],
      cam: { mira: "meio", dist: 3.6, h: 1.1, alvoH: 0.4, fov: 46, empurra: 0.03 } },
    { // 21. nem era para ser o 3: o papel "1.9" riscado vira "3"
      a: 81.5, nome: "escritorio", etiqueta: "\"1.9\"", trans: "folha",
      elenco: [{ quem: JILL, seed: 37, lugar: "mesa", expr: [[0, "pensativo"], [2.0, "olhaLado"], [4.0, "surprised"], [6.0, "pensativo"], [7.2, "smile"]] }],
      cam: { mira: "mesa", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.05 },
      por_cima: (_s, t) => (t < 7.4 ? <Papel t={t} risca={3.7} tres={5.9} ate={7.4} /> : null) },
    { // 22. a Umbrella criou um caçador perfeito e perdeu a cidade inteira (a câmera recua)
      a: 89.6, nome: "ruaNoite", etiqueta: "O ERRO.", trans: "pincel",
      elenco: [{ quem: NEMESIS, seed: 91, lugar: "meio", dz: -1.0, expr: [[0, "stern"], [2.0, "zombie"], [4.0, "grin"]], mais: () => ({ prop: "launcher" as const }), ...GIGANTE }],
      cam: { mira: "meio", dz: -1.0, dist: 4.4, h: 1.6, alvoH: 1.5, fov: 50, empurra: -0.15 } },
    { // 23. e você, lutaria ou correria?
      a: 95.4, nome: "terraco", etiqueta: "COMENTA.", trans: "folha",
      elenco: [
        { quem: JILL, seed: 37, lugar: "mureta", dx: -0.5, dz: 1.0, facing: 1, expr: [[0, "pensativo"], [1.6, "piscadinha"]], sinal: [[0, null], [0.8, "pergunta"]], mais: PIST },
        { quem: CARLOS, seed: 31, lugar: "mureta", dx: 0.5, dz: 1.0, facing: -1, expr: [[0, "smile"], [1.6, "laugh"]], maos: [[1.6, "paz"]] },
      ],
      cam: { mira: "mureta", dz: 1.0, dist: 4.2, h: 1.3, alvoH: 1.0, fov: 50, empurra: 0.04 } },
  ],
});
export const ResidentEvil3v2 = H.Video, ResidentEvil3v2Audio = H.Audio, RESIDENTEVIL3V2_FRAMES = H.FRAMES;

// "SilentHill2": James recebe uma carta da esposa morta e vai a Silent Hill; Laura, Maria e o Cabeça de Pirâmide;
// a fita das férias mostra o que ele fez; a carta nunca existiu; no fim ele lê a carta verdadeira e vai embora com a Laura.
// Roteiro: roteiros/games/silent-hill-2.md (fora do git). Tempos em segundos da NARRAÇÃO (palavras.json).
// Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs SilentHill2
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria, AtorSimples } from "../comum/Historia";
import { Outfit } from "../comum/toon";
import { vestirDeJogo } from "../comum/games";

// ---------------- elenco (roupas e cores do jogo, no traço do canal) ----------------
// James: cabelo loiro-escuro, jaqueta verde-oliva aberta sobre camiseta cinza-clara, jeans, botas marrons
const JAMES: Outfit = vestirDeJogo("sobrevivente", { jacket: "#5e6440", aberta: "#c4c4bc", pants: "#3a4a6a", calca: "jeans", boots: "#5a3a22",
  hat: "hair", hair: "#a8864a", mochila: undefined, barba: undefined, skin: "#ecc6a4", seed: 41 });
// Mary (lembranças): cabelo castanho curto, suéter azul-claro, saia comprida bege — o mesmo rosto da Maria (seed 45)
const MARY: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#9cc0de", saia: "#d8c8a4", pants: "#d8c8a4", boots: "#6a4a32",
  hat: "bob", hair: "#6a4228", mochila: undefined, skin: "#f2d0b4", seed: 45 });
// Maria: o rosto da Mary, cabelo loiro, jaqueta roxa curta sobre top branco, saia rosa, botas
const MARIA: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#6a3a7a", aberta: "#f2f0ea", saia: "#e27aa0", pants: "#e27aa0", boots: "#2a1a1e",
  hat: "bob", hair: "#e6c46a", mochila: undefined, skin: "#f2d0b4", seed: 45 });
// Laura: 8 anos, cabelo loiro preso, suéter verde, macacão jeans, tênis
const LAURA: Outfit = vestirDeJogo("sobreviventeGarota", { build: "kid", jacket: "#4a8a4a", pants: "#3a5a8a", calca: "jeans", saia: undefined,
  hat: "rabo", hair: "#e6c46a", cap: "#e27aa0", mochila: undefined, tenis: "#e27aa0", skin: "#f4d4b8", seed: 47 });
// Cabeça de Pirâmide: grandalhão de túnica comprida cor de ferrugem, capacete triangular de ferro (sem rosto)
const PIRAMIDE: Outfit = vestirDeJogo("soldado", { jacket: "#7a6048", dress: "#7a6048", pants: "#5a4434", boots: "#3a2a20", hat: "piramide", cap: "#7a5a3e",
  colete: undefined, luvas: "#8a7a6a", coldre: undefined, cinturao: undefined, skin: "#c8b8a8", vilao: true, seed: 93 });
// vultos da névoa: cinzentos, braços colados ao corpo
const vulto = (seed: number): Outfit => vestirDeJogo("sobrevivente", { jacket: "#6a6a70", aberta: undefined, pants: "#5a5a60", mochila: undefined, barba: undefined,
  hat: "hair", hair: "#4a4a50", skin: "#a8a8a4", olhos: "#2a2a2a", seed });

const GRANDE = () => [1.6, 1.6] as [number, number];
const ph = (lugar: string, dx: number, dz: number, expr: AtorSimples["expr"] = "stern", extra: Partial<AtorSimples> = {}): AtorSimples =>
  ({ quem: PIRAMIDE, seed: 93, lugar, dx, dz, facing: 0, expr, escala: GRANDE, mais: () => ({ jeito: "largado" as const }), ...extra });
const morto = (seed: number, lugar: string, dx: number, dz: number, vel = 0.25): AtorSimples =>
  ({ quem: vulto(seed), seed, lugar, dx, dz, expr: [[0, "zombie"], [1.6, "dazed"], [3.2, "zombie"]], anda: { vel, dir: "vem" }, mais: () => ({ jeito: "largado" as const }) });

// câmeras: close de adulto a 2,75 m; duas pessoas a ~4,4 m com fov 54; criança a ≥ 2,8 m
const CLOSE = (mira: string, extra: object = {}) => ({ mira, dist: 2.75, h: 1.05, alvoH: 1.0, fov: 44, empurra: 0.06, ...extra });
const DUPLA = (mira: string, extra: object = {}) => ({ mira, dist: 4.4, h: 1.3, alvoH: 0.95, fov: 54, empurra: 0.05, ...extra });

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const cl = (x: number) => Math.max(0, Math.min(1, x));
const entraSai = (t: number, ate: number) => cl(t / 0.3) * (t < ate - 0.3 ? 1 : cl((ate - t) / 0.3));
const mesa = (g: CanvasRenderingContext2D, cor = "#3a2c2a") => {
  g.fillStyle = cor; g.fillRect(0, 0, 1080, 1920);
  g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 6;
  for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, 140 * i + 30); g.bezierCurveTo(300, 140 * i + 60, 700, 140 * i, 1080, 140 * i + 40); g.stroke(); }
};

/** a carta na mão: linhas de letra e a assinatura "Mary"; `some` = começa a se desfazer em cinza (a carta que nunca existiu);
 *  `quente` = a carta verdadeira, com luz de manhã */
const Carta: React.FC<{ t: number; ate: number; some?: number; quente?: boolean }> = ({ t, ate, some, quente }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    mesa(g, quente ? "#c89a6a" : "#22283a");
    g.save(); g.translate(540, 900); g.rotate(-0.05 + 0.01 * Math.sin(t * 2));
    const d = some === undefined ? 0 : cl((t - some) / 1.4);
    g.globalAlpha = 1 - d;
    g.strokeStyle = INK; g.lineWidth = 12 + k; g.lineJoin = "round"; g.lineCap = "round";
    g.fillStyle = quente ? "#fbf3e2" : "#e8e2d2"; g.beginPath(); g.rect(-340, -440, 680, 880); g.fill(); g.stroke();
    g.strokeStyle = "rgba(60,60,90,0.55)"; g.lineWidth = 7;
    for (let i = 0; i < 8; i++) { const w = 260 + 120 * Math.sin(i * 1.7); g.beginPath(); g.moveTo(-280, -330 + i * 70);
      for (let x = 0; x < w * 2; x += 30) g.lineTo(-280 + x, -330 + i * 70 + 8 * Math.sin(x * 0.11 + i)); g.stroke(); }
    g.fillStyle = "#2a2a4a"; g.font = "italic 700 130px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("Mary", 90, 300);
    if (quente) { g.fillStyle = "#e2453c"; g.font = "900 90px Arial"; g.fillText("♥", -180, 300); }
    g.restore();
    // a carta virando cinza: pedaços subindo
    if (d > 0) for (let i = 0; i < 40; i++) {
      const s = (i * 37) % 100 / 100, x = 220 + 640 * s, y0 = 480 + 880 * ((i * 53) % 100 / 100), y = y0 - 700 * d * (0.6 + s);
      g.fillStyle = `rgba(200,200,210,${(1 - d) * 0.9})`; g.beginPath(); g.ellipse(x + 40 * Math.sin(t * 3 + i), y, 14, 9, i, 0, 7); g.fill();
    }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entraSai(t, ate) }}>{el}</AbsoluteFill>;
};

/** o capacete de pirâmide de baixo e a faca enorme arrastando (close desenhado) */
const Capacete: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), s = 1 + 0.04 * cl(t / 2.5);
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#2a1418"); f.addColorStop(1, "#5a2020"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.save(); g.translate(540, 1000); g.scale(s, s);
    g.strokeStyle = INK; g.lineJoin = "round"; g.lineWidth = 16 + k;
    // túnica
    g.fillStyle = "#6a5040"; g.beginPath(); g.moveTo(-420, 960); g.lineTo(-330, 160); g.lineTo(330, 160); g.lineTo(420, 960); g.closePath(); g.fill(); g.stroke();
    // capacete
    g.fillStyle = "#7a5a3e"; g.beginPath(); g.moveTo(-380, 200); g.lineTo(60, -720); g.lineTo(380, 220); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#5a4230"; g.beginPath(); g.moveTo(60, -720); g.lineTo(30, 205); g.lineTo(380, 220); g.closePath(); g.fill();
    g.lineWidth = 9; g.beginPath(); g.moveTo(60, -720); g.lineTo(30, 205); g.stroke();
    g.fillStyle = "#3a2a20"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-330 + i * 60, 170, 10, 0, 7); g.fill(); }
    g.strokeStyle = "rgba(40,20,10,0.6)"; g.lineWidth = 8; g.beginPath(); g.moveTo(-200, 0); g.lineTo(-90, -80); g.moveTo(-150, 90); g.lineTo(-40, 40); g.stroke();
    g.restore();
    // a faca enorme atravessando o quadro embaixo, arrastando
    const x = -80 + 40 * Math.sin(t * 1.4);
    g.save(); g.translate(x, 1640); g.rotate(-0.12);
    g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "#9a9aa2"; g.beginPath(); g.moveTo(0, -80); g.lineTo(980, -110); g.lineTo(1120, 20); g.lineTo(0, 60); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#c8c8d0"; g.beginPath(); g.moveTo(40, -60); g.lineTo(940, -88); g.lineTo(980, -60); g.lineTo(40, -30); g.fill();
    g.fillStyle = "#4a3426"; g.beginPath(); g.rect(-120, -60, 130, 100); g.fill(); g.stroke();
    g.restore();
    // faíscas no chão
    for (let i = 0; i < 6; i++) { const a = t * 20 + i * 1.3; g.strokeStyle = "#ffc060"; g.lineWidth = 6; g.beginPath(); g.moveTo(900, 1680); g.lineTo(900 + 60 * Math.cos(a), 1680 - 50 * Math.abs(Math.sin(a))); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entraSai(t, ate) }}>{el}</AbsoluteFill>;
};

/** clarão vermelho (o ataque fora da tela): sobe em `de` s e some em ~0,7 s */
const Clarao: React.FC<{ t: number; de: number; cor?: string }> = ({ t, de, cor = "200,30,30" }) => {
  const u = t - de; if (u < 0 || u > 0.9) return null;
  const a = u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.78;
  return <AbsoluteFill style={{ background: `rgba(${cor},${0.9 * a})` }} />;
};

/** a fita VHS na mão, etiqueta "férias" */
const Fita: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    mesa(g, "#4a3a34");
    g.save(); g.translate(540, 960); g.rotate(0.06);
    g.strokeStyle = INK; g.lineWidth = 14 + k; g.lineJoin = "round";
    g.fillStyle = "#22222a"; g.beginPath(); g.roundRect(-400, -230, 800, 460, 26); g.fill(); g.stroke();
    g.fillStyle = "#3a3a44"; g.beginPath(); g.roundRect(-250, -40, 500, 170, 16); g.fill(); g.stroke();
    for (const sx of [-130, 130]) { g.fillStyle = "#d8d0c0"; g.beginPath(); g.arc(sx, 45, 56, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#22222a"; for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * 2; g.beginPath(); g.arc(sx + 30 * Math.cos(a), 45 + 30 * Math.sin(a), 8, 0, 7); g.fill(); } }
    g.fillStyle = "#f4ecd8"; g.beginPath(); g.rect(-330, -200, 660, 130); g.fill(); g.stroke();
    g.fillStyle = "#2a3a7a"; g.font = "italic 700 90px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("férias", 0, -135);
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: entraSai(t, ate) }}>{el}</AbsoluteFill>;
};

/** a TV chiando: a fita mostra a silhueta de uma cama e de alguém de pé com um travesseiro (sem nada à mostra) */
const TV: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#0c0e16"; g.fillRect(0, 0, 1080, 1920);
    g.save(); g.translate(540, 900);
    g.strokeStyle = INK; g.lineWidth = 18 + k; g.lineJoin = "round";
    g.fillStyle = "#3a3a42"; g.beginPath(); g.roundRect(-470, -380, 940, 760, 40); g.fill(); g.stroke();
    // tela
    g.save(); g.beginPath(); g.roundRect(-400, -320, 800, 600, 30); g.clip();
    g.fillStyle = "#8aa0b8"; g.fillRect(-400, -320, 800, 600);
    const vis = cl((t - 0.8) / 1.2);
    // chiado
    for (let i = 0; i < 900; i++) { const x = ((i * 97 + Math.floor(t * 24) * 131) % 800) - 400, y = ((i * 61 + Math.floor(t * 24) * 47) % 600) - 320;
      g.fillStyle = (i + Math.floor(t * 24)) % 2 ? `rgba(255,255,255,${0.7 - 0.45 * vis})` : `rgba(20,20,30,${0.7 - 0.45 * vis})`; g.fillRect(x, y, 10, 6); }
    // silhuetas
    g.globalAlpha = vis; g.fillStyle = "#1a2030";
    g.beginPath(); g.roundRect(-330, 90, 420, 90, 14); g.fill(); g.fillRect(-330, 30, 30, 160); g.fillRect(60, 60, 30, 130); // cama
    g.beginPath(); g.ellipse(-250, 80, 50, 26, 0, 0, 7); g.fill(); // travesseiro da cama
    g.beginPath(); g.arc(200, -140, 52, 0, 7); g.fill(); g.beginPath(); g.roundRect(150, -90, 100, 230, 30); g.fill(); g.fillRect(160, 130, 30, 140); g.fillRect(210, 130, 30, 140); // ele, de pé
    g.fillStyle = "#e8e8f0"; g.beginPath(); g.ellipse(80, -10, 80, 46, -0.2, 0, 7); g.fill(); // o travesseiro na mão (claro)
    g.globalAlpha = 1;
    // faixas de VHS
    const yb = ((t * 260) % 700) - 340; g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(-400, yb, 800, 26);
    g.restore();
    g.fillStyle = "#e23a2a"; g.beginPath(); g.arc(380, 340, 14, 0, 7); g.fill();
    g.fillStyle = "#e8e8e8"; g.font = "700 44px monospace"; g.fillText("PLAY ▶", -380, -270);
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: entraSai(t, ate) }}>{el}</AbsoluteFill>;
};

/** o livro na mesa: "CRIME E CASTIGO", capa lisa */
const Livro: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    mesa(g, "#4a3628");
    g.save(); g.translate(540, 940); g.rotate(-0.08);
    g.strokeStyle = INK; g.lineWidth = 14 + k; g.lineJoin = "round";
    g.fillStyle = "#e8dcc0"; g.beginPath(); g.rect(-310, -420, 640, 860); g.fill(); g.stroke(); // páginas
    g.fillStyle = "#6a1e22"; g.beginPath(); g.rect(-340, -440, 640, 860); g.fill(); g.stroke(); // capa
    g.strokeStyle = "#d8b860"; g.lineWidth = 8; g.strokeRect(-300, -400, 560, 780);
    g.fillStyle = "#e8c870"; g.font = "900 96px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("CRIME", -20, -120); g.font = "700 60px Georgia, serif"; g.fillText("E", -20, -10); g.font = "900 96px Georgia, serif"; g.fillText("CASTIGO", -20, 100);
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: entraSai(t, ate) }}>{el}</AbsoluteFill>;
};

/** a névoa clareando (a carta verdadeira): luz de manhã por cima */
const Clareia: React.FC<{ t: number; de: number }> = ({ t, de }) => (
  <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse at 50% 30%, rgba(255,230,190,${0.35 * cl((t - de) / 2)}) 0%, rgba(255,240,220,0) 70%)` }} />
);

// o Cabeça de Pirâmide some: encolhe até sumir a partir de `t0` s da cena
const sumindo = (t0: number) => (t: number) => { const k = t < t0 ? 1 : Math.max(0.001, 1 - (t - t0) / 0.5); return [1.6 * (2 - k) * k, 1.6 * k] as [number, number]; };

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "silent-hill-2",
  credito: "KONAMI / SILENT HILL 2",
  narracao: { fim: 108.0 },
  fimExtra: 1.8,
  banner: { t: 81.2, titulo: "Silent Hill 2", subtitulo: "Konami", detalhe: "PlayStation 2 · 2001", tipo: "games", imagem: "silent-hill-2/jogo.jpg", capitulo: 2, progresso: 0.3 },
  pergunta: { texto: "VOCÊ PERDOARIA O JAMES?", dur: 3.2 },
  efeitos: {
    impactos: [0.1, 20.0, 42.1, 46.1, 62.1],
    fundos: [{ de: 33.7, ate: 35.6, simbolo: "?", cor: "#7a6a9a" }, { de: 67.0, ate: 69.0, simbolo: "raio", cor: "#5a5a6a" }],
    tremores: [42.1, 46.1, 62.1],
  },
  cenas: [
    { // 1. a esposa estava morta, e ele recebeu uma carta dela
      a: 0, nome: "quartoEscuro", etiqueta: "A CARTA.",
      elenco: [{ quem: JAMES, seed: 41, lugar: "centro", expr: [[0, "olhosGrandes"], [1.5, "shock"], [2.6, "worried"]], maos: [[0, "segurar"]] }],
      cam: CLOSE("centro") },
    { // 2. "estou te esperando no nosso lugar especial" — assinado: Mary (close desenhado da carta)
      a: 5.4, nome: "quartoEscuro", etiqueta: "MARY.",
      elenco: [{ quem: JAMES, seed: 41, lugar: "centro", expr: [[0, "pensativo"], [3.4, "sad"]], maos: [[0, "segurar"]] }],
      cam: CLOSE("centro", { dist: 3.0 }),
      por_cima: (_s, t) => (t < 4.4 ? <Carta t={t} ate={4.4} /> : null) },
    { // 3. lembrança: as férias em Silent Hill, a Mary filmando
      a: 10.1, nome: "escadaNuvem", etiqueta: "AS FÉRIAS.", trans: "pincel",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "base", dx: -0.55, facing: 1, expr: [[0, "laugh"], [2.6, "smile_closed"]] },
        { quem: MARY, seed: 45, lugar: "base", dx: 0.55, facing: -1, expr: [[0, "smile"], [2.2, "laugh"]], maos: [[0, "camera"]] },
      ],
      cam: DUPLA("base") },
    { // 4. James chega pelo cemitério
      a: 15.0, nome: "cemiterio", etiqueta: "SILENT HILL.", trans: "folha",
      elenco: [{ quem: JAMES, seed: 41, lugar: "caminho", expr: [[0, "worried"], [1.2, "olhaLado"]], dz: -2.0, anda: { vel: 0.5, dir: "vem" } }],
      cam: { segue: 0, dist: 3.6, lado: 0.25, h: 1.3, alvoH: 0.9, fov: 46 } },
    { // 5. a cidade vazia, coberta de névoa
      a: 16.9, nome: "vilaNevoa", etiqueta: "A NÉVOA.", trans: "pincel",
      elenco: [],
      cam: { mira: "mirante", dist: 5, h: 1.3, fov: 50, empurra: 0.08 } },
    { // 6. os monstros parecem saídos de um pesadelo
      a: 19.7, nome: "beco", etiqueta: "OS MONSTROS.", trans: "folha",
      elenco: [
        morto(201, "meio", -0.9, -3.5), morto(203, "meio", 0.8, -4.6, 0.2),
        { quem: JAMES, seed: 41, lugar: "meio", dz: 1.2, facing: 0, expr: [[0, "assustado"], [1.6, "determined"]] },
      ],
      cam: { mira: "meio", dz: 1.2, dist: 4.4, h: 1.3, alvoH: 1.0, fov: 54, empurra: 0.06 } },
    { // 7. Laura, oito anos, conhecia a Mary e parece odiar o James
      a: 22.5, nome: "ruaNoite", etiqueta: "LAURA.", trans: "pincel",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "meio", dx: -0.6, facing: 1, expr: [[0, "surprised"], [1.6, "olhaLado"], [3.4, "worried"]] },
        { quem: LAURA, seed: 47, lugar: "meio", dx: 0.6, facing: -1, expr: [[0, "neutral"], [1.8, "emburrado"], [4.8, "annoyed"]] },
      ],
      cam: DUPLA("meio") },
    { // 8. Maria: o rosto da Mary, a voz da Mary
      a: 28.6, nome: "parqueOutono", etiqueta: "MARIA.", trans: "folha",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "caminho", dx: -0.6, facing: 1, expr: [[0, "shock"], [2.6, "olhosGrandes"]] },
        { quem: MARIA, seed: 45, lugar: "caminho", dx: 0.6, facing: -1, expr: [[0, "smile"], [2.4, "piscadinha"]] },
      ],
      cam: DUPLA("caminho") },
    { // 8b. mas jura que nunca ouviu falar dela (close do James)
      a: 33.6, nome: "parqueOutono", etiqueta: "MARIA.",
      elenco: [{ quem: JAMES, seed: 41, lugar: "caminho", expr: [[0, "sad"], [1.4, "olhaBaixo"]], maos: [[0, null], [1.4, "nuca"]] }],
      cam: CLOSE("caminho") },
    { // 9. sempre atrás dele, o capacete de ferro e a faca enorme
      a: 35.9, nome: "casaAbandonada", etiqueta: "A PIRÂMIDE.", trans: "pincel",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "centro", dx: -0.5, dz: 1.2, facing: 1, expr: [[0, "neutral"], [1.4, "assustado"]] },
        ph("centro", 0.7, -1.4),
      ],
      cam: { mira: "centro", dz: 0.2, dist: 4.4, h: 0.6, alvoH: 1.2, fov: 54, empurra: 0.06 } },
    { // 10. ele não morre, só persegue (close desenhado do capacete e da faca)
      a: 42.0, nome: "casaAbandonada", etiqueta: "ELE NÃO MORRE.",
      elenco: [ph("centro", 0, 0)],
      cam: { mira: "centro", dist: 4.4, h: 0.5, alvoH: 1.6, fov: 54 },
      por_cima: (_s, t) => <Capacete t={t} ate={3.2} /> },
    { // 11. no hospital, ele mata a Maria na frente do James (clarão vermelho, fora da tela)
      a: 45.1, nome: "corredorAzul", etiqueta: "O HOSPITAL.", trans: "folha",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "meio", dx: -0.6, dz: 1.0, facing: 1, expr: [[0, "worried"], [0.9, "shock"]] },
        { quem: MARIA, seed: 45, lugar: "meio", dx: 0.6, dz: 1.0, facing: -1, expr: [[0, "assustado"], [0.8, "shock"]] },
        ph("lado", 0.3, -1.5),
      ],
      cam: DUPLA("meio", { dz: 1.0 }),
      por_cima: (_s, t) => <Clarao t={t} de={1.0} /> },
    { // 11b. James sozinho no corredor
      a: 46.6, nome: "corredorAzul", etiqueta: "O HOSPITAL.",
      elenco: [{ quem: JAMES, seed: 41, lugar: "meio", expr: [[0, "cry"], [1.0, "choro"]], maos: [[0, "rosto"]] }],
      cam: CLOSE("meio") },
    { // 12. horas depois, a Maria viva, presa numa cela; ela fala da fita das férias
      a: 48.5, nome: "beco", etiqueta: "A CELA.", trans: "pincel",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "meio", dx: -0.6, facing: 1, expr: [[0, "olhosGrandes"], [2.0, "shock"], [5.0, "pensativo"]] },
        { quem: MARIA, seed: 45, lugar: "meio", dx: 0.6, facing: -1, expr: [[0, "smile_closed"], [2.0, "pensativo"], [4.2, "smile"]] },
      ],
      cam: DUPLA("meio") },
    { // 13. James acha a fita no hotel
      a: 56.6, nome: "salaCasa", etiqueta: "A FITA.", trans: "pincel",
      elenco: [{ quem: JAMES, seed: 41, lugar: "centro", expr: [[0, "determined"], [1.4, "worried"]], maos: [[0, "segurar"]] }],
      cam: CLOSE("centro"),
      por_cima: (_s, t) => (t > 0.6 && t < 3.2 ? <Fita t={t - 0.6} ate={2.6} /> : null) },
    { // 14. mas a fita não mostra as férias: mostra a verdade (pela TV) e o James desaba
      a: 59.8, nome: "quartoEscuro", etiqueta: "A VERDADE.", trans: "pincel",
      elenco: [{ quem: JAMES, seed: 41, lugar: "centro", expr: [[0, "shock"], [2.0, "olhosGrandes"], [3.6, "shock"], [5.6, "choro"]], maos: [[0, null], [5.6, "rosto"]] }],
      cam: CLOSE("centro"),
      por_cima: (_s, t) => (t < 5.2 ? <TV t={t} ate={5.2} /> : null) },
    { // 15. a carta nunca existiu: ela vira cinza na mão dele
      a: 66.7, nome: "quartoEscuro", etiqueta: "NUNCA EXISTIU.",
      elenco: [{ quem: JAMES, seed: 41, lugar: "centro", expr: [[0, "sad"], [2.6, "olhaBaixo"], [4.0, "choro"]] }],
      cam: CLOSE("centro"),
      por_cima: (_s, t) => (t < 2.6 ? <Carta t={t} ate={2.6} some={0.6} /> : null) },
    { // 16. a cidade era a culpa dele; o Cabeça de Pirâmide, o castigo
      a: 71.9, nome: "casaAbandonada", etiqueta: "O CASTIGO.", trans: "pincel",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "centro", dx: -0.75, dz: 0.6, facing: 1, expr: [[0, "olhaBaixo"], [3.0, "sad"]], maos: [[0, "peito"]] },
        ph("centro", 0.95, -0.2),
      ],
      cam: DUPLA("centro", { dz: 0.3, dist: 5.4, alvoH: 1.45, h: 1.5 }) },
    { // 17. quando ele aceita a verdade, o monstro vai embora
      a: 77.7, nome: "casaAbandonada", etiqueta: "A VERDADE.",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "centro", dx: -0.75, dz: 0.6, facing: 1, expr: [[0, "determined"], [2.6, "relief"]] },
        ph("centro", 0.95, -0.2, "stern", { escala: sumindo(2.1) }),
      ],
      cam: DUPLA("centro", { dz: 0.3, dist: 5.4, alvoH: 1.45, h: 1.5 }),
      por_cima: (_s, t) => <Clarao t={t} de={2.1} cor="235,235,245" /> },
    { // 18. Silent Hill 2 saiu em 2001; o remake vendeu mais de 6 milhões (banner)
      a: 81.0, nome: "pierNevoa", etiqueta: "2001.", trans: "folha",
      elenco: [{ quem: JAMES, seed: 41, lugar: "meio", expr: [[0, "pensativo"], [2.4, "olhaLado"], [4.6, "surprised"], [6.0, "smile"]] }],
      cam: { mira: "meio", dist: 3.4, h: 1.2, alvoH: 0.95, fov: 46, empurra: 0.05 } },
    { // 19. inspirada num livro russo: Crime e Castigo
      a: 89.3, nome: "salaCasa", etiqueta: "CRIME E CASTIGO.", trans: "pincel",
      elenco: [{ quem: JAMES, seed: 41, lugar: "centro", expr: [[0, "pensativo"], [2.2, "surprised"]] }],
      cam: CLOSE("centro"),
      por_cima: (_s, t) => (t < 2.6 ? <Livro t={t} ate={2.6} /> : null) },
    { // 20. a Laura entrega a carta que a Mary escreveu de verdade; a névoa clareia
      a: 92.9, nome: "pierNevoa", etiqueta: "A OUTRA CARTA.", trans: "folha",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "meio", dx: -0.6, facing: 1, expr: [[0, "neutral"], [2.0, "sad"], [5.6, "smile_closed"]] },
        { quem: LAURA, seed: 47, lugar: "meio", dx: 0.6, facing: -1, expr: [[0, "neutral"], [1.4, "smile"], [3.6, "smile_closed"], [5.6, "feliz"]], mais: (t) => (t > 1.4 && t < 3.0 ? { give: -1 as const, gift: "ticket" as const } : {}) },
      ],
      cam: DUPLA("meio"),
      por_cima: (_s, t) => (<>{t > 3.0 && t < 5.4 ? <Carta t={t - 3.0} ate={2.4} quente /> : null}<Clareia t={t} de={4.0} /></>) },
    { // 21. ele chegou por uma carta que nunca existiu e foi embora com uma que sempre esteve lá
      a: 100.1, nome: "trilhoNevoa", etiqueta: "O FIM.", trans: "pincel",
      elenco: [
        { quem: JAMES, seed: 41, lugar: "beira", dx: -0.5, expr: "relief", anda: { vel: 0.45, dir: "vai" } },
        { quem: LAURA, seed: 47, lugar: "beira", dx: 0.5, expr: "smile", anda: { vel: 0.45, dir: "vai" } },
      ],
      cam: { mira: "beira", dist: 4.4, h: 1.4, alvoH: 0.9, fov: 54, empurra: -0.12 },
      por_cima: (_s, t) => <Clareia t={t + 4} de={0} /> },
    { // 22. e você, perdoaria o James? (cartão SIM/NÃO no fim)
      a: 105.4, nome: "pierNevoa", etiqueta: "COMENTA.", trans: "pincel",
      elenco: [{ quem: JAMES, seed: 41, lugar: "meio", expr: [[0, "pensativo"], [1.6, "olhaLado"]], sinal: [[0, null], [0.8, "pergunta"]] }],
      cam: { mira: "meio", dist: 3.2, h: 1.2, alvoH: 0.95, fov: 44 } },
  ],
});
export const SilentHill2 = H.Video, SilentHill2Audio = H.Audio, SILENTHILL2_FRAMES = H.FRAMES;

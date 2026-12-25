// "ResidentEvilCVv2": Resident Evil Code: Veronica refeito no molde (mesma história e mesmo áudio do vídeo antigo
// videos/recv). A Claire procura o Chris, é presa em Paris e mandada para a ilha-prisão; a ilha é atacada, ela foge com o
// Steve; os gêmeos Ashford (o Alfred fala como a irmã); a Alexia dormiu 15 anos no gelo; na Antártida ela acorda e faz do
// Steve um monstro, que ainda protege a Claire e morre; o Chris chega, o Wesker volta, o laser, a fuga de avião.
// Roteiro: roteiros/games/resident-evil-code-veronica-2.md (fora do git).
// Tempos em segundos da NARRAÇÃO (palavras.json). Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs ResidentEvilCVv2
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { Outfit } from "../comum/toon";
import { vestirDeJogo } from "../comum/games";

// ---------------- elenco (roupas e cores do jogo, no traço do canal) ----------------
// Claire: colete vermelho, camiseta preta, calça escura, rabo de cavalo ruivo, coldre
const CLAIRE: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#b8302c", manga: "#1c1a20", colete: "#b8302c", pants: "#26242c", boots: "#2a1a14",
  hat: "rabo", hair: "#9a3a22", mochila: undefined, estampa: undefined, coldre: "#2a1e18", cinturao: "#2a1e18", luvas: "#1c1a20", skin: "#f4d0b0", seed: 65 });
// Steve: jaqueta azul aberta, camiseta laranja, cabelo ruivo-castanho
const STEVE: Outfit = vestirDeJogo("sobrevivente", { jacket: "#3a5a8a", aberta: "#e07a30", pants: "#2a2e3a", boots: "#2a2018", hat: "tufos",
  hair: "#9a4a26", barba: undefined, mochila: undefined, skin: "#f4d0b2", seed: 67 });
// Steve monstro: pele acinzentada, olhos vermelhos, maior, garras
const STEVE_M: Outfit = { ...STEVE, jacket: "#4a4248", aberta: "#6a5a5a", skin: "#9a9298", hair: "#6a3a26", olhos: "#ff2a1e", build: "stout", vilao: true } as Outfit;
// Chris: colete tático verde, camiseta preta, cabelo castanho curto
const CHRIS: Outfit = vestirDeJogo("soldado", { jacket: "#1e1e24", colete: "#4a5a36", pants: "#2e3328", boots: "#1a1614", hat: "tufos", hair: "#3a2a1e",
  luvas: "#1a1614", coldre: "#1a1614", skin: "#e8c09a", seed: 69 });
// Wesker: sobretudo preto, óculos escuros, loiro penteado para trás
const WESKER: Outfit = vestirDeJogo("agente", { jacket: "#141418", pants: "#141418", boots: "#08080a", hat: "hair", hair: "#d8c070", glasses: "#050505",
  capa: "#141418", skin: "#ecd0b4", seed: 71, vilao: true } as Partial<Outfit>);
// Alfred: uniforme vermelho-escuro com botões dourados, loiro penteado
const ALFRED: Outfit = vestirDeJogo("agente", { jacket: "#7a1e24", pants: "#2a1a1e", boots: "#1a1012", hat: "hair", hair: "#e0c890", buttons: "#d8b040",
  gola: "#7a1e24", golaForma: "camisa", luvas: "#f0ece4", coldre: undefined, belt: "#1a1012", skin: "#f0d4bc", seed: 73, vilao: true } as Partial<Outfit>);
// Alexia: vestido claro, loira de cabelo longo
const ALEXIA: Outfit = vestirDeJogo("loira", { jacket: "#ece6f2", pants: "#ece6f2", boots: "#c8c4d0", dress: "#ece6f2", hat: "long", hair: "#f0d890",
  gola: "#ece6f2", skin: "#f4dcc8", seed: 75, vilao: true } as Partial<Outfit>);
const ALEXIA_M: Outfit = { ...ALEXIA, olhos: "#ff2a1e", skin: "#e8b0a0" } as Outfit;
// guardas da Umbrella (preto, gorro) e presos (macacão laranja) que viram zumbis
const GUARDA: Outfit = vestirDeJogo("agente", { hat: "beanie", cap: "#1c1e24", skin: "#d8b89a", seed: 77 });
const PRESO = (seed: number, hair: string): Outfit => ({ jacket: "#c8823a", pants: "#c8823a", boots: "#2a2420", hat: "tufos", hair, skin: "#a7b394",
  olhos: "#ff2a1e", fofo: true, seed });
// o jogador (fatos do jogo): figurante de casa, diferente do casal da música
const JOGADOR: Outfit = { jacket: "#4a8a6a", pants: "#3a4a6a", boots: "#e8e8ec", hat: "espetado", hair: "#5a3a22", calca: "jeans", tenis: "#c84a2a",
  estampa: "#f0d040", estampaForma: "estrela", fofo: true, seed: 79 };

const PIST = () => ({ prop: "pistol" as const });
const NEVE = () => ({ neve: true });

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const fundo = (g: CanvasRenderingContext2D, a: string, b: string) => { const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920); };
/** rostinho chapado do canal (bonequinho desenhado dentro de foto/quadro) */
const rosto = (g: CanvasRenderingContext2D, x: number, y: number, r: number, pele: string, cabelo: string, vilao = false) => {
  g.fillStyle = pele; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = cabelo; g.beginPath(); g.arc(x, y - r * 0.15, r * 1.02, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = INK;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * 0.36, y + r * 0.12, r * 0.09, r * (vilao ? 0.07 : 0.15), 0, 0, 7); g.fill(); }
  if (!vilao) { g.fillStyle = "rgba(240,120,120,.5)"; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * 0.55, y + r * 0.38, r * 0.13, 0, 7); g.fill(); } }
  g.beginPath(); g.moveTo(x - r * 0.18, y + r * 0.5); g.quadraticCurveTo(x + (vilao ? r * 0.3 : 0), y + r * (vilao ? 0.55 : 0.66), x + r * 0.22, y + r * (vilao ? 0.4 : 0.5)); g.stroke();
};

/** a foto do Chris que a Claire leva: na mão, papel com canto dobrado, chuva fina */
const Foto: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t); fundo(g, "#20283c", "#0c1020");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.save(); g.translate(540, 960); g.rotate(-0.06 + 0.01 * Math.sin(t * 2));
    g.fillStyle = "#f2ece0"; g.beginPath(); g.rect(-330, -420, 660, 760); g.fill(); g.stroke();
    g.fillStyle = "#7a9ab8"; g.beginPath(); g.rect(-270, -360, 540, 520); g.fill(); g.stroke();
    // o Chris na foto: colete verde, sorriso
    g.fillStyle = "#4a5a36"; g.beginPath(); g.roundRect(-150, 20, 300, 160, 40); g.fill(); g.stroke();
    rosto(g, 0, -110, 120, "#e8c09a", "#3a2a1e");
    g.fillStyle = INK; g.font = "bold 64px sans-serif"; g.textAlign = "center"; g.fillText("CHRIS", 0, 280);
    g.restore();
    // mão da Claire (luva preta) segurando embaixo
    g.fillStyle = "#1c1a20"; g.beginPath(); g.roundRect(380, 1230, 220, 160, 70); g.fill(); g.stroke();
    g.strokeStyle = "rgba(200,220,255,.35)"; g.lineWidth = 3;
    for (let i = 0; i < 40; i++) { const x = (i * 233) % 1080, y = ((i * 411) + t * 1400) % 1920; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 12, y + 60); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o retrato dos gêmeos Ashford na parede: moldura dourada, menino de vermelho e menina de branco */
const Retrato: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t); fundo(g, "#3a2228", "#140a10");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    const z = 1 + 0.03 * t; g.save(); g.translate(540, 960); g.scale(z, z);
    g.fillStyle = "#c8a040"; g.beginPath(); g.rect(-380, -520, 760, 960); g.fill(); g.stroke();
    g.fillStyle = "#2a1e2a"; g.beginPath(); g.rect(-310, -450, 620, 820); g.fill(); g.stroke();
    // Alfred (vermelho) e Alexia (branco), crianças
    g.fillStyle = "#7a1e24"; g.beginPath(); g.roundRect(-250, 60, 200, 300, 50); g.fill(); g.stroke();
    g.fillStyle = "#ece6f2"; g.beginPath(); g.moveTo(60, 60); g.lineTo(250, 60); g.lineTo(290, 360); g.lineTo(20, 360); g.closePath(); g.fill(); g.stroke();
    rosto(g, -150, -60, 110, "#f0d4bc", "#e0c890", true);
    g.fillStyle = "#f0d890"; g.beginPath(); g.roundRect(45, -150, 210, 300, 90); g.fill(); g.stroke();
    rosto(g, 150, -60, 110, "#f4dcc8", "#f0d890", true);
    g.restore();
    g.fillStyle = "rgba(255,210,140,.12)"; g.beginPath(); g.moveTo(1080, 0); g.lineTo(600, 0); g.lineTo(200, 1920); g.lineTo(800, 1920); g.fill();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a Alexia dormindo dentro do bloco de gelo (cápsula), olhos fechados, cristais; "15" anos riscando */
const Gelo: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t); fundo(g, "#9ac8e8", "#2a4a7a");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    // Alexia por trás do gelo
    g.fillStyle = "#ece6f2"; g.beginPath(); g.moveTo(420, 1080); g.lineTo(660, 1080); g.lineTo(720, 1500); g.lineTo(360, 1500); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#f0d890"; g.beginPath(); g.roundRect(380, 640, 320, 520, 140); g.fill(); g.stroke();
    g.fillStyle = "#f4dcc8"; g.beginPath(); g.arc(540, 850, 160, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(470, 870); g.quadraticCurveTo(495, 890, 520, 870); g.moveTo(560, 870); g.quadraticCurveTo(585, 890, 610, 870); g.stroke(); // olhos fechados
    // bloco de gelo
    g.fillStyle = "rgba(200,235,255,.45)"; g.beginPath(); g.roundRect(240, 420, 600, 1240, 50); g.fill(); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 8;
    for (const [x, y, l] of [[300, 520, 160], [760, 700, 120], [320, 1300, 140], [700, 1480, 110]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.4, y + l); g.stroke(); }
    // contador de anos
    const anos = Math.min(15, Math.floor(1 + t * 5));
    g.strokeStyle = INK; g.lineWidth = 14; g.fillStyle = "#fff"; g.font = "900 150px sans-serif"; g.textAlign = "center";
    g.strokeText(`${anos} ANOS`, 540, 330); g.fillText(`${anos} ANOS`, 540, 330);
    g.fillStyle = "rgba(255,255,255,.9)"; for (let i = 0; i < 30; i++) { const x = (i * 263) % 1080, y = ((i * 397) + t * 90 * (1 + (i % 3))) % 1920; g.beginPath(); g.arc(x, y, 4 + (i % 3) * 2, 0, 7); g.fill(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a fuga: o avião sobe no gelo e a base explode atrás (bola laranja que cresce) */
const Fuga: React.FC<{ t: number; ate: number; boom: number }> = ({ t, ate, boom }) => {
  const el = useCanvas((g) => {
    const k = ferve(t); fundo(g, "#3a3a6a", "#e8a0a0");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    // base no horizonte
    g.fillStyle = "#5a6070"; g.beginPath(); g.rect(160, 1180, 420, 160); g.fill(); g.stroke();
    g.beginPath(); g.rect(260, 1080, 120, 100); g.fill(); g.stroke();
    // explosão
    const e = Math.max(0, t - boom);
    if (e > 0) {
      const r = 120 + 900 * (1 - Math.exp(-e * 2.2));
      for (const [c, f] of [["#ffd860", 1], ["#ff8a30", 0.75], ["#fff4c0", 0.4]] as const) { g.fillStyle = c; g.beginPath(); g.arc(370, 1260, r * f, Math.PI, 0); g.fill(); if (f === 1) g.stroke(); }
    }
    // gelo
    g.fillStyle = "#eef4fa"; g.beginPath(); g.rect(-20, 1320, 1120, 640); g.fill(); g.stroke();
    // avião subindo para a direita
    const x = 520 + 260 * t, y = 1180 - 210 * t * t;
    g.save(); g.translate(x, y); g.rotate(-0.25 - 0.08 * t);
    g.fillStyle = "#d8dce4"; g.beginPath(); g.roundRect(-210, -46, 420, 92, 46); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 0); g.lineTo(-120, 170); g.lineTo(-20, 170); g.lineTo(60, 0); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-170, -30); g.lineTo(-220, -140); g.lineTo(-150, -140); g.lineTo(-100, -30); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#7ab0e0"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-60 + i * 60, -8, 14, 0, 7); g.fill(); g.stroke(); }
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a TV do jogador: primeiro um fundo pintado parado (quadro com moldura), depois o corredor em 3D girando */
const Tela: React.FC<{ t: number; ate: number; troca: number }> = ({ t, ate, troca }) => {
  const el = useCanvas((g) => {
    const k = ferve(t); fundo(g, "#1a1424", "#0a0810");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.fillStyle = "#2a2a30"; g.beginPath(); g.roundRect(70, 520, 940, 760, 40); g.fill(); g.stroke();
    g.save(); g.beginPath(); g.rect(120, 570, 840, 640); g.clip();
    if (t < troca) { // antes: imagem pintada, parada
      g.fillStyle = "#6a5a7a"; g.fillRect(120, 570, 840, 640);
      g.fillStyle = "#8a6a5a"; g.fillRect(120, 980, 840, 230);
      g.fillStyle = "#4a3a4a"; g.beginPath(); g.rect(440, 700, 200, 280); g.fill(); g.stroke();
      g.fillStyle = "rgba(255,240,200,.25)"; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(160 + i * 70, 620 + (i % 3) * 40, 30, 0, 7); g.fill(); }
    } else { // depois: corredor em 3D com perspectiva girando
      const a = (t - troca) * 0.8, cx = 540 + 120 * Math.sin(a);
      g.fillStyle = "#3a4a6a"; g.fillRect(120, 570, 840, 640);
      g.fillStyle = "#5a6a8a"; g.beginPath(); g.moveTo(120, 570); g.lineTo(cx - 90, 820); g.lineTo(cx - 90, 960); g.lineTo(120, 1210); g.fill(); g.stroke();
      g.fillStyle = "#4a5a7a"; g.beginPath(); g.moveTo(960, 570); g.lineTo(cx + 90, 820); g.lineTo(cx + 90, 960); g.lineTo(960, 1210); g.fill(); g.stroke();
      g.fillStyle = "#1a1a2a"; g.beginPath(); g.rect(cx - 90, 820, 180, 140); g.fill(); g.stroke();
      g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 4;
      for (let i = 1; i < 5; i++) { const u = i / 5; g.beginPath(); g.moveTo(120 + (cx - 90 - 120) * u, 570 + 250 * u); g.lineTo(120 + (cx - 90 - 120) * u, 1210 - 250 * u); g.stroke(); }
      g.strokeStyle = INK; g.lineWidth = 12 + k;
    }
    g.restore();
    g.fillStyle = "#fff"; g.font = "900 120px sans-serif"; g.textAlign = "center"; g.lineWidth = 16;
    const s = t < troca ? "PINTADO" : "3D!"; g.strokeText(s, 540, 1480); g.fillText(s, 540, 1480);
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "resident-evil-code-veronica-2",
  credito: "CAPCOM / RESIDENT EVIL CODE: VERONICA",
  narracao: { fim: 99.4 },
  fimExtra: 1.8,
  banner: { t: 76.2, titulo: "Resident Evil Code: Veronica", subtitulo: "Capcom", detalhe: "Dreamcast · 2000", tipo: "games", imagem: "resident-evil-code-veronica-2/jogo.jpg", capitulo: 5, progresso: 0.5 },
  efeitos: {
    impactos: [11.3, 18.7, 21.2, 51.5, 64.9, 71.5, 75.2],
    fundos: [{ de: 34.6, ate: 36.6, simbolo: "?", cor: "#7a3a8a" }, { de: 51.5, ate: 52.9, simbolo: "!", cor: "#c05050" },
      { de: 56.0, ate: 58.4, simbolo: "gota", cor: "#5a7ab0" }, { de: 94.6, ate: 95.9, simbolo: "gota", cor: "#5a7ab0" }],
    tremores: [11.3, 18.7, 51.5, 71.5, 75.2],
  },
  cenas: [
    { // 1. 1998: a Claire na esquina à noite, olhando a foto do irmão
      a: 0, nome: "ruaNoite", etiqueta: "1998.",
      elenco: [{ quem: CLAIRE, seed: 65, lugar: "meio", facing: 0, expr: [[0, "olhaBaixo"], [2.9, "pensativo"], [5.4, "determined"]], maos: [[0, "peito"], [5.4, null]] }],
      cam: { mira: "meio", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.05 },
      por_cima: (_s, t) => (t > 5.6 && t < 7.4 ? <Foto t={t - 5.6} ate={1.8} /> : null) },
    { // 2. Paris: ela corre pela rua molhada até o prédio da Umbrella
      a: 7.46, nome: "ruaChuva", etiqueta: "PARIS.", trans: "pincel",
      elenco: [{ quem: CLAIRE, seed: 65, lugar: "meio", dz: -2.6, expr: [[0, "determined"], [1.8, "stern"]], anda: { vel: 1.1, dir: "vem" }, mais: () => ({ ...PIST(), molhado: true }) }],
      cam: { segue: 0, dist: 3.4, h: 1.3, alvoH: 0.9, fov: 44 } },
    { // 3. presa: dois guardas cercam a Claire no prédio
      a: 10.36, nome: "laboratorio", etiqueta: "PRESA.", trans: "folha",
      elenco: [
        { quem: GUARDA, seed: 77, lugar: "centro", dx: -1.0, facing: 1, expr: [[0, "stern"], [1.2, "grin"]], mais: PIST },
        { quem: CLAIRE, seed: 65, lugar: "centro", dx: 0, expr: [[0, "shock"], [1.0, "assustado"], [2.0, "annoyed"]], maos: [[0, null], [1.0, "nuca"]] },
        { quem: GUARDA, seed: 78, lugar: "centro", dx: 1.0, facing: -1, expr: "stern", mais: PIST },
      ],
      cam: { mira: "centro", dist: 4.6, h: 1.4, alvoH: 1.0, fov: 50, empurra: 0.05 } },
    { // 4. a ilha-prisão no meio do oceano: a Claire chega na praia com um guarda atrás
      a: 13.4, nome: "praia", etiqueta: "A ILHA.", trans: "pincel",
      elenco: [
        { quem: CLAIRE, seed: 65, lugar: "areia", dx: -0.5, facing: 1, expr: [[0, "worried"], [1.8, "olhaLado"]], maos: "nuca" },
        { quem: GUARDA, seed: 77, lugar: "areia", dx: 0.6, dz: -0.4, facing: -1, expr: [[0, "stern"], [1.4, "grin"], [2.6, "annoyed"]], mais: PIST },
      ],
      cam: { mira: "areia", dist: 4.4, h: 1.5, alvoH: 1.0, fov: 48, empurra: 0.04 } },
    { // 5. a primeira noite: a ilha é atacada (clarão e tremor no pátio da prisão)
      a: 16.9, nome: "castelo", etiqueta: "ATAQUE.", trans: "folha",
      elenco: [{ quem: CLAIRE, seed: 65, lugar: "patio", facing: 0, expr: [[0, "olhaLado"], [1.8, "assustado"], [2.2, "shock"]], maos: [[0, null], [1.8, "boca"]] }],
      cam: { mira: "patio", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 } },
    { // 6. o vírus escapa: os presos viram mortos andando e vêm pelo pátio
      a: 19.56, nome: "castelo", etiqueta: "O VÍRUS.",
      elenco: [
        { quem: PRESO(81, "#2e2a24"), seed: 81, lugar: "patio", dx: -1.1, dz: -2.0, expr: "zombie", anda: { vel: 0.35, dir: "vem" }, mais: () => ({ jeito: "largado" as const }) },
        { quem: PRESO(82, "#5a4030"), seed: 82, lugar: "patio", dx: 0.1, dz: -2.8, expr: "zombie", anda: { vel: 0.4, dir: "vem" }, mais: () => ({ jeito: "largado" as const }) },
        { quem: PRESO(83, "#1a1a1a"), seed: 83, lugar: "patio", dx: 1.2, dz: -2.2, expr: "zombie", anda: { vel: 0.3, dir: "vem" }, mais: () => ({ jeito: "largado" as const }) },
      ],
      cam: { mira: "patio", dist: 5.6, h: 1.4, alvoH: 1.0, fov: 50, empurra: 0.04 } },
    { // 7. ela foge da cela e encontra o Steve, um garoto preso com o pai
      a: 22.92, nome: "castelo", etiqueta: "STEVE.",
      elenco: [
        { quem: CLAIRE, seed: 65, lugar: "frente", dx: -0.65, facing: 1, expr: [[0, "surprised"], [1.6, "smile"], [3.6, "worried"]], mais: PIST },
        { quem: STEVE, seed: 67, lugar: "frente", dx: 0.65, facing: -1, expr: [[0, "nervous"], [1.6, "grin"], [3.6, "olhaBaixo"]], maos: [[0, "acenar"], [1.6, "bolso"]] },
      ],
      cam: { mira: "frente", dist: 4.2, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.04 } },
    { // 8. os gêmeos Ashford: o retrato na parede; depois o Alfred na mansão
      a: 27.4, nome: "casaAbandonada", etiqueta: "OS ASHFORD.", trans: "pincel",
      elenco: [{ quem: ALFRED, seed: 73, lugar: "centro", facing: 0, expr: [[0, "stern"], [3.6, "grin"]], maos: [[0, null], [3.6, "peito"]] }],
      cam: { mira: "centro", dist: 3.4, h: 1.3, alvoH: 1.0, fov: 42, empurra: 0.04 },
      por_cima: (_s, t) => (t < 3.4 ? <Retrato t={t} ate={3.4} /> : null) },
    { // 9. o Alfred é instável: às vezes fala como a irmã (fundo "?")
      a: 32.32, nome: "casaAbandonada", etiqueta: "ALFRED.",
      elenco: [{ quem: ALFRED, seed: 73, lugar: "centro", facing: 0, expr: [[0, "grin"], [1.4, "olhaLado"], [2.4, "piscadinha"], [4.0, "laugh"]], maos: [[0, null], [2.4, "rosto"]] }],
      cam: { mira: "centro", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 } },
    { // 10. a Alexia existe: dormiu 15 anos no gelo (close desenhado); a Claire olha a cápsula
      a: 37.58, nome: "laboratorio", etiqueta: "ALEXIA.", trans: "folha",
      elenco: [{ quem: CLAIRE, seed: 65, lugar: "centro", facing: 0, expr: [[0, "olhosGrandes"], [1.4, "pensativo"], [4.2, "worried"], [6.5, "assustado"]], maos: [[0, null], [6.5, "boca"]] }],
      cam: { mira: "centro", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.05 },
      por_cima: (_s, t) => (t > 1.6 && t < 6.4 ? <Gelo t={t - 1.6} ate={4.8} /> : null) },
    { // 11. a perseguição até a Antártida: Claire e Steve na neve
      a: 45.7, nome: "cabanaNeve", etiqueta: "ANTÁRTIDA.", trans: "pincel",
      elenco: [
        { quem: CLAIRE, seed: 65, lugar: "trilha", dx: -0.55, facing: 1, expr: [[0, "determined"], [2.0, "olhaLado"]], mais: () => ({ ...PIST(), neve: true }) },
        { quem: STEVE, seed: 67, lugar: "trilha", dx: 0.65, facing: -1, expr: [[0, "worried"], [2.0, "smile_closed"]], maos: "bolso", mais: () => ({ neve: true, encolher: 0.2 }) },
      ],
      cam: { mira: "trilha", dist: 4.2, h: 1.5, alvoH: 1.0, fov: 48, empurra: 0.03 } },
    { // 12. lá, a Alexia acorda (close, sorriso de vilã)
      a: 49.3, nome: "laboratorio", etiqueta: "ALEXIA.", trans: "folha",
      elenco: [{ quem: ALEXIA, seed: 75, lugar: "tanque", dz: 0.9, facing: 0, expr: [[0, "linha"], [0.6, "olhosGrandes"], [1.0, "grin"]] }],
      cam: { mira: "tanque", dz: 0.9, dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 } },
    { // 12b. e transforma o Steve num monstro (impacto + fundo "!")
      a: 51.0, nome: "laboratorio", etiqueta: "O MONSTRO.",
      elenco: [{ quem: STEVE_M, seed: 67, lugar: "centro", facing: 0, expr: [[0, "pained"], [0.5, "zombie"]], mais: () => ({ prop: "claws" as const }) }],
      cam: { mira: "centro", dist: 2.6, h: 1.1, alvoH: 1.0, fov: 40, empurra: 0.08 } },
    { // 13. mesmo transformado, ele fica na frente da Claire e a protege
      a: 53.0, nome: "laboratorio", etiqueta: "O MONSTRO.",
      elenco: [
        { quem: CLAIRE, seed: 65, lugar: "centro", dx: -0.8, dz: -0.4, facing: 1, expr: [[0, "assustado"], [1.4, "worried"]], maos: "peito" },
        { quem: STEVE_M, seed: 67, lugar: "centro", dx: 0.55, facing: -1, expr: [[0, "zombie"], [1.3, "pained"]], mais: () => ({ prop: "claws" as const }) },
      ],
      cam: { mira: "centro", dist: 4.2, h: 1.7, alvoH: 1.45, fov: 48, empurra: 0.04 } },
    { // 14. ele morre nos braços dela depois de dizer o que sentia (close da Claire chorando)
      a: 55.5, nome: "laboratorio", etiqueta: "ADEUS.",
      elenco: [{ quem: CLAIRE, seed: 65, lugar: "centro", facing: 0, expr: [[0, "marejado"], [1.6, "choro"]], maos: [[0, "peito"], [1.6, "rosto"]] }],
      cam: { mira: "centro", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.05 } },
    { // 15. o Chris chega: os irmãos se reencontram na neve
      a: 58.8, nome: "cabanaNeve", etiqueta: "CHRIS.", trans: "pincel",
      elenco: [
        { quem: CLAIRE, seed: 65, lugar: "porta", dx: -0.6, dz: 0.8, facing: 1, expr: [[0, "marejado"], [1.7, "relief"], [3.0, "feliz"]], maos: [[0, null], [1.7, "peito"]], mais: NEVE },
        { quem: CHRIS, seed: 69, lugar: "porta", dx: 0.6, dz: 0.8, facing: -1, expr: [[0, "determined"], [1.7, "smile"], [3.0, "relief"]], mais: (t) => ({ neve: true, reach: t > 1.7 ? -1 as const : undefined }) },
      ],
      cam: { mira: "porta", dz: 0.8, dist: 4.0, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.04 } },
    { // 16. mas alguém volta: o Wesker (close, óculos escuros, impacto no nome)
      a: 63.2, nome: "corredorAzul", etiqueta: "WESKER.", trans: "folha",
      elenco: [{ quem: WESKER, seed: 71, lugar: "meio", facing: 0, expr: [[0, "linha"], [1.6, "stern"], [3.4, "grin"]], maos: [[0, null], [3.4, "peito"]] }],
      cam: { mira: "meio", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 } },
    { // 17. o laser: o Chris contra a Alexia (clarão no disparo)
      a: 69.3, nome: "laboratorio", etiqueta: "O LASER.", trans: "pincel",
      elenco: [
        { quem: CHRIS, seed: 69, lugar: "centro", dx: -0.9, facing: 1, expr: [[0, "stern"], [1.6, "determined"], [2.6, "relief"]], mais: PIST },
        { quem: ALEXIA_M, seed: 75, lugar: "centro", dx: 0.9, dz: -0.6, facing: -1, expr: [[0, "laugh"], [2.2, "shock"], [2.8, "dazed"]] },
      ],
      cam: { mira: "centro", dist: 4.4, h: 1.4, alvoH: 1.0, fov: 50, empurra: 0.05 } },
    { // 18. os irmãos fogem de avião antes de a base explodir (close desenhado); depois os dois aliviados na neve
      a: 73.0, nome: "cabanaNeve", etiqueta: "O AVIÃO.", trans: "folha",
      elenco: [
        { quem: CLAIRE, seed: 65, lugar: "trilha", dx: -0.6, facing: 1, expr: [[0, "relief"], [2.9, "smile_closed"]], maos: "peito", mais: NEVE },
        { quem: CHRIS, seed: 69, lugar: "trilha", dx: 0.6, facing: -1, expr: [[0, "relief"], [2.9, "smile"]], mais: NEVE },
      ],
      cam: { mira: "trilha", dist: 4.2, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.03 },
      por_cima: (_s, t) => (t < 3.0 ? <Fuga t={t} ate={3.0} boom={2.0} /> : null) },
    { // 19. 2000: o banner entra; a Claire na neve com a pistola, câmera baixa
      a: 76.2, nome: "florestaMorta", etiqueta: "2000.", trans: "pincel",
      elenco: [{ quem: CLAIRE, seed: 65, lugar: "trilha", facing: 1, expr: [[0, "smile"], [1.9, "determined"], [3.6, "piscadinha"], [4.8, "stern"]], mais: PIST }],
      cam: { mira: "trilha", dist: 3.6, h: 1.1, alvoH: 0.4, fov: 46, empurra: 0.03 } },
    { // 20. o primeiro da série com cenários em 3D: o jogador vidrado; a TV mostra o pintado e o 3D
      a: 81.7, nome: "quartoGamer", etiqueta: "3D.", trans: "folha",
      elenco: [{ quem: JOGADOR, seed: 79, lugar: "meio", facing: 0, expr: [[0, "olhosGrandes"], [2.0, "estrelas"], [4.4, "pensativo"]], maos: [[0, null], [2.0, "rosto"]] }],
      cam: { mira: "meio", dist: 2.6, h: 1.1, alvoH: 1.0, fov: 40, empurra: 0.05 },
      por_cima: (_s, t) => (t > 1.2 && t < 3.3 ? <Tela t={t - 1.2} ate={2.1} troca={0} /> : t > 3.3 && t < 5.6 ? <Tela t={t - 3.3} ate={2.3} troca={99} /> : null) },
    { // 21. muita gente considera este o verdadeiro Resident Evil 3
      a: 87.7, nome: "quartoGamer", etiqueta: "O 3?",
      elenco: [{ quem: JOGADOR, seed: 79, lugar: "meio", facing: 0, expr: [[0, "pensativo"], [1.6, "olhaLado"], [2.6, "grin"]], maos: [[0, "rosto"], [2.6, "paz"]], sinal: [[0, null], [0.8, "pergunta"]] }],
      cam: { mira: "meio", dist: 3.6, h: 1.3, alvoH: 1.0, fov: 44, empurra: 0.04 } },
    { // 22. no fim: ela atravessou o mundo atrás do irmão e perdeu um amigo
      a: 91.6, nome: "trilhoNevoa", etiqueta: "O AMIGO.", trans: "pincel",
      elenco: [{ quem: CLAIRE, seed: 65, lugar: "beira", facing: 0, expr: [[0, "olhaBaixo"], [1.4, "pensativo"], [2.9, "marejado"], [4.0, "smile_closed"]], maos: [[0, null], [2.9, "peito"]] }],
      cam: { mira: "beira", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 } },
    { // 23. e você, acha que merecia o número 3? (Chris e Claire na neve)
      a: 96.2, nome: "cabanaNeve", etiqueta: "COMENTA.", trans: "folha",
      elenco: [
        { quem: CHRIS, seed: 69, lugar: "trilha", dx: -0.6, facing: 1, expr: [[0, "pensativo"], [0.9, "olhaLado"], [1.8, "smile"]], sinal: [[0, null], [0.9, "pergunta"]], mais: NEVE },
        { quem: CLAIRE, seed: 65, lugar: "trilha", dx: 0.6, facing: -1, expr: [[0, "smile_closed"], [0.9, "piscadinha"], [1.8, "feliz"]], maos: [[0, null], [1.8, "acenar"]], mais: NEVE },
      ],
      cam: { mira: "trilha", dist: 4.2, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.03 } },
  ],
});
export const ResidentEvilCVv2 = H.Video, ResidentEvilCVv2Audio = H.Audio, RESIDENTEVILCVV2_FRAMES = H.FRAMES;

// Cenários de VIDA COMUM para as histórias de música que não são de casal (usuário, 09/12/2026): pai e filho, escola,
// doença, solidão, se sentir estranho. Sala de casa à noite, garagem com lâmpada pendurada, sala de aula de dia,
// quarto de hospital e parque de diversões à noite (com o espelho torto). Mesmas regras do kitcenarios.ts:
// luz prática visível, fundo com profundidade, 3+ objetos que contam história, nada de texto/logo/marca.
import * as THREE from "three";
import {
  Add, Mat, V3, Montado, Glow, brilho, tex, recorte, ceuTex, chaoTex, janelaTex, relogioTex, varal, raioDeLuz, planta,
  box, cyl, placa, chao, add, sorte, tabuas, azulejo, LUZ_CENARIO, quarto, cozinha,
} from "./kitcenarios";

// ---------------- texturas e peças ----------------
/** tela acesa sem texto: gráfico, barras e bolinhas (monitor, TV, painel) */
export const telaTex = (cor: string, fundo = "#06121e") => tex(`telaV|${cor}|${fundo}`, 256, 160, (g, r) => {
  g.fillStyle = fundo; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 1;
  for (let x = 0; x < 256; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 160); g.stroke(); }
  for (let y = 0; y < 160; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.strokeStyle = cor; g.lineWidth = 4; g.beginPath(); g.moveTo(8, 90);
  for (let x = 8; x < 250; x += 12) g.lineTo(x, 90 + (x % 60 === 32 ? -50 : (r() - 0.5) * 16));
  g.stroke();
  g.fillStyle = cor; for (let i = 0; i < 5; i++) g.fillRect(160 + i * 16, 140 - r() * 30, 10, 30);
  g.beginPath(); g.arc(34, 30, 12, 0, Math.PI * 2); g.fill();
});
/** TV ligada à noite: imagem borrada de paisagem/jogo, só cores */
const tvTex = () => tex("tvV", 256, 160, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, "#5aa8ff"); gr.addColorStop(0.6, "#a8e0ff"); gr.addColorStop(0.61, "#3a8a4a"); gr.addColorStop(1, "#2a6a3a");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * 256, 20 + r() * 50, 30, 10, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#e84a3a"; g.beginPath(); g.arc(120, 110, 12, 0, Math.PI * 2); g.fill();
});
/** porta-retrato da família: só silhuetas redondas coloridas (sem rosto real) */
const fotoTex = (seed: number) => tex(`fotoV|${seed}`, 128, 160, (g, r) => {
  g.fillStyle = "#6a4a2a"; g.fillRect(0, 0, 128, 160); g.fillStyle = "#cfe8f4"; g.fillRect(10, 10, 108, 140);
  g.fillStyle = "#8ac878"; g.fillRect(10, 110, 108, 40);
  const n = 2 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const x = 34 + i * (60 / Math.max(1, n - 1)) * 1.0, h = i === n - 1 ? 0.6 : 1;
    g.fillStyle = ["#24242c", "#d65a7a", "#4a6a8a", "#e0a64a"][(i + seed) % 4]; g.fillRect(x - 12 * h, 150 - 70 * h, 24 * h, 70 * h);
    g.fillStyle = "#f6d6bc"; g.beginPath(); g.arc(x, 150 - 78 * h, 14 * h, 0, Math.PI * 2); g.fill();
  }
});
/** painel de ferramentas: madeira furada com contornos de ferramentas escuras */
const ferramentasTex = () => tex("ferrV", 256, 256, (g, r) => {
  g.fillStyle = "#b08a5a"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(60,40,20,0.35)"; for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) { g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#3a3a42";
  for (let i = 0; i < 7; i++) { const x = 20 + i * 34, h = 70 + r() * 70; g.fillRect(x, 30, 8, h); g.fillRect(x - 8, 30, 24, 16); }
  g.fillStyle = "#c83a2a"; g.fillRect(30, 170, 80, 50); g.fillStyle = "#2a2a30"; g.fillRect(140, 180, 90, 12);
});
/** portão de garagem por dentro: chapa ondulada */
const portaoTex = () => tex("portaoV", 256, 256, (g) => {
  for (let y = 0; y < 256; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, "#9aa0a8"); gr.addColorStop(0.5, "#c8ccd2"); gr.addColorStop(1, "#7a8088"); g.fillStyle = gr; g.fillRect(0, y, 256, 32); }
});
/** lousa verde com rabiscos de giz (formas, nunca texto legível) */
const lousaTex = () => tex("lousaV", 512, 256, (g, r) => {
  g.fillStyle = "#2a4a3a"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "rgba(240,240,230,0.75)"; g.lineWidth = 3; g.lineCap = "round";
  for (let k = 0; k < 6; k++) { const y = 40 + k * 32; g.beginPath(); g.moveTo(30, y); for (let x = 30; x < 200 + r() * 150; x += 10) g.lineTo(x, y + (r() - 0.5) * 6); g.stroke(); }
  g.beginPath(); g.arc(420, 90, 46, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(374, 90); g.lineTo(466, 90); g.stroke();
  g.beginPath(); g.moveTo(380, 200); g.lineTo(420, 150); g.lineTo(470, 200); g.closePath(); g.stroke();
});
/** espelho torto de parque: prata ondulada com reflexo esticado */
const espelhoTortoTex = () => tex("espTortoV", 128, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 128, 0);
  ["#8a98b8", "#e8eef8", "#a8b4d0", "#f4f8ff", "#8a98b8"].forEach((c, i) => gr.addColorStop(i / 4, c));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 6;
  for (let k = 0; k < 4; k++) { g.beginPath(); for (let y = 0; y <= 256; y += 8) g.lineTo(20 + k * 28 + Math.sin(y / 30) * 12, y); g.stroke(); }
  g.fillStyle = "rgba(36,36,44,0.35)"; g.beginPath(); g.ellipse(64, 150, 22, 80, 0, 0, Math.PI * 2); g.fill(); // vulto esticado
});
/** listras do toldo de barraca */
const listrasTex = (a: string, b: string) => tex(`listV|${a}|${b}`, 128, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 16, 0, 16, 128); } });

const lampada = (b: Add, o: V3, x: number, y: number, z: number, fio = 0.6, cor: [number, number, number] = [2.6, 2.1, 1.3]): V3 => {
  b.add(cyl(o, x, y, z, 0.01, 0.01, fio, 4), brilho("vd|fio", [0.08, 0.08, 0.1]));
  b.add(new THREE.SphereGeometry(0.09, 12, 10).translate(o[0] + x, o[1] + y - 0.05, o[2] + z), brilho("vd|lamp" + cor.join(), cor));
  return add(o, [x, y - 0.05, z]);
};
/** sala fechada: chão, 3 paredes (fundo e laterais) e teto; câmera entra pela frente aberta */
const sala = (b: Add, m: Mat, o: V3, x0: number, x1: number, z0: number, z1: number, h: number, piso: THREE.Material, parede: THREE.Material, teto = "#e8e4dc") => {
  b.add(chao(o, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0), piso);
  b.add(box(o, x0, 0, z0 - 0.2, x1, h, z0), parede);
  b.add(box(o, x0 - 0.2, 0, z0, x0, h, z1), parede);
  b.add(box(o, x1, 0, z0, x1 + 0.2, h, z1), parede);
  b.add(box(o, x0 - 0.2, h, z0 - 0.2, x1 + 0.2, h + 0.15, z1), m("vd|teto" + teto, { color: teto }));
  b.add(box(o, x0, 0, z0 - 0.02, x1, 0.12, z0 + 0.03), m("vd|rodape", { color: "#f4f0e8" }));
};

// ---------------- cenários ----------------
/** sala de casa à noite: sofá, TV acesa na parede, abajur, porta-retratos da família, relógio, janela da cidade */
export const salaCasa = (b: Add, m: Mat, o: V3): Montado => {
  sala(b, m, o, -4, 4, -5, 4.5, 3, m("vd|pisoSala", { map: tabuas("salaV", "#8a5a3a") }), m("vd|paredeSala", { color: "#c8b898" }));
  b.add(placa(o, 1.6, 1.7, -4.97, 2.0, 1.4), brilho("vd|janSala", janelaTex("cidade"), 1.2));
  b.add(box(o, 0.5, 0.95, -4.99, 2.7, 1.0, -4.85), m("vd|peitoril", { color: "#f4f0e8" }));
  b.add(placa(o, 0.35, 1.7, -4.9, 0.35, 1.9), m("vd|cortina", { color: "#7a5a8a", side: THREE.DoubleSide }));
  b.add(placa(o, 2.85, 1.7, -4.9, 0.35, 1.9), m("vd|cortina", { color: "#7a5a8a", side: THREE.DoubleSide }));
  const sofa = m("vd|sofa", { color: "#5a6a8a" }), sofaE = m("vd|sofaE", { color: "#46546e" });
  b.add(box(o, -3.4, 0, -4.4, -0.9, 0.45, -3.5), sofa);
  b.add(box(o, -3.4, 0.45, -4.6, -0.9, 1.05, -4.25), sofaE);
  for (const x of [-3.55, -1.0]) b.add(box(o, x, 0, -4.6, x + 0.25, 0.7, -3.5), sofaE);
  b.add(box(o, -2.6, 0.45, -4.2, -2.0, 0.75, -4.05), m("vd|almofada", { color: "#e0a64a" }));
  b.add(chao(o, -1.4, -2.6, 3.2, 2.0, 0.01), m("vd|tapete", { color: "#a84a4a" }));
  b.add(box(o, -2.4, 0, -3.0, -1.2, 0.4, -2.4), m("vd|mesinha", { map: tabuas("mesinhaV", "#6a4a2a") }));
  b.add(cyl(o, -1.6, 0.4, -2.7, 0.05, 0.05, 0.12, 10), m("vd|caneca", { color: "#f2f2f2" }));
  // TV na parede da direita, virada para o sofá
  b.add(box(o, 3.6, 0, -3.4, 4, 0.55, -1.2), m("vd|rack", { color: "#3a2a22" }));
  b.add(box(o, 3.88, 0.9, -3.1, 3.98, 1.85, -1.5), m("vd|tvborda", { color: "#16161a" }));
  b.add(placa(o, 3.87, 1.375, -2.3, 1.5, 0.85, -Math.PI / 2), brilho("vd|tv", tvTex(), 1.3));
  // abajur ao lado do sofá
  b.add(cyl(o, -3.75, 0, -3.9, 0.15, 0.15, 0.04, 12), m("vd|abajurp", { color: "#2a2a30" }));
  b.add(cyl(o, -3.75, 0, -3.9, 0.02, 0.02, 1.3, 6), m("vd|abajurp", { color: "#2a2a30" }));
  b.add(cyl(o, -3.75, 1.3, -3.9, 0.28, 0.16, 0.3, 14), brilho("vd|cupula", [2.4, 1.8, 1.1]));
  // porta-retratos e relógio na parede do fundo
  for (let i = 0; i < 3; i++) b.add(placa(o, -3.0 + i * 0.7, 1.75 + (i % 2) * 0.2, -4.97, 0.42, 0.52), m("vd|foto" + i, { map: fotoTex(i + 1) }));
  b.add(placa(o, -0.4, 2.45, -4.97, 0.6, 0.3), m("vd|relogio", { map: relogioTex("23:10") }));
  // estante com livros (cores)
  b.add(box(o, -4, 0, 1.4, -3.6, 2.0, 3.0), m("vd|estante", { map: tabuas("estanteV", "#5a3a2a") }));
  for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) b.add(box(o, -3.62, 0.3 + k * 0.6, 1.5 + i * 0.24, -3.55, 0.58 + k * 0.6 - sorte(i + k) * 0.12, 1.68 + i * 0.24), m("vd|livro" + ((i + k) % 4), { color: ["#c84a3a", "#3a6ac8", "#e0b040", "#4a9a6a"][(i + k) % 4] }));
  planta(b, m, o, 3.5, -4.4, 1.1);
  const glows: Glow[] = [{ pos: add(o, [-3.75, 1.45, -3.9]), s: 2.2, col: "rgba(255,200,130,0.8)" }, { pos: add(o, [3.8, 1.4, -2.3]), s: 2.4, col: "rgba(120,190,255,0.55)" },
    { pos: add(o, [1.6, 1.7, -4.8]), s: 2.6, col: "rgba(150,170,255,0.35)" }];
  return { glows, movem: [{ tipo: "pisca", pos: add(o, [3.75, 1.4, -2.3]), s: 1.8, cor: "#9ad0ff", periodo: 0.7 }],
    lugares: { sofa: add(o, [-1.9, 0, -2.0]), centro: add(o, [0.6, 0, -1.6]), janela: add(o, [1.6, 0, -3.9]), porta: add(o, [-2.6, 0, 1.2]) },
    cameras: { sala: { pos: add(o, [0.6, 1.6, 4.0]), look: add(o, [-0.6, 1.2, -4]), fov: 54 }, perto: { pos: add(o, [1.2, 1.25, 1.0]), look: add(o, [-1.4, 1.2, -2.4]), fov: 44 } } };
};

/** garagem à noite: lâmpada pendurada, carro velho, bancada com ferramentas, portão de chapa, caixas */
export const garagem = (b: Add, m: Mat, o: V3): Montado => {
  sala(b, m, o, -3.5, 3.5, -6, 4, 3, m("vd|cimento", { map: chaoTex("#6a6a6e", "#5a5a5e", [], 61) }), m("vd|blocos", { color: "#8a8a86" }), "#6a6a6a");
  b.add(placa(o, 0, 1.4, -5.97, 5.6, 2.8), m("vd|portao", { map: portaoTex() }));
  b.add(new THREE.CircleGeometry(0.7, 20).scale(1.4, 1, 1).rotateX(-Math.PI / 2).translate(o[0] + 1.4, o[1] + 0.012, o[2] - 2.4), m("vd|oleo", { color: "#3a3a40" }));
  // carro velho (de frente para a câmera)
  const lata = m("vd|carroV", { color: "#4a6a7a" }), escuro = m("vd|carroVesc", { color: "#1e2228" });
  b.add(box(o, 0.7, 0.3, -4.8, 2.3, 0.95, -1.2), lata);
  b.add(box(o, 0.85, 0.95, -3.9, 2.15, 1.5, -2.2), lata);
  b.add(box(o, 0.9, 1.0, -2.21, 2.1, 1.45, -2.18), m("vd|parabrisa", { color: "#9ab8c8" }));
  for (const [x, z] of [[0.75, -1.8], [2.25, -1.8], [0.75, -4.2], [2.25, -4.2]] as [number, number][]) b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14).rotateZ(Math.PI / 2).translate(o[0] + x, o[1] + 0.3, o[2] + z), escuro);
  for (const x of [0.95, 2.05]) b.add(box(o, x - 0.14, 0.62, -1.21, x + 0.14, 0.76, -1.18), brilho("vd|farolV", [1.4, 1.3, 1.0]));
  // bancada e painel de ferramentas na parede da esquerda
  b.add(box(o, -3.5, 0.85, -5.2, -2.7, 0.95, -2.0), m("vd|bancadaT", { map: tabuas("bancadaV", "#7a5a3a") }));
  for (const z of [-5.1, -2.1]) b.add(box(o, -3.45, 0, z - 0.05, -2.75, 0.85, z + 0.05), m("vd|bancadaP", { color: "#4a3a2a" }));
  b.add(placa(o, -3.47, 1.7, -3.6, 3.0, 1.3, Math.PI / 2), m("vd|ferramentas", { map: ferramentasTex() }));
  b.add(box(o, -3.2, 0.95, -4.4, -2.9, 1.15, -4.0), m("vd|caixaFer", { color: "#c83a2a" }));
  // prateleira com caixas na direita
  for (const y of [0.9, 1.7]) b.add(box(o, 3.0, y, -5.6, 3.5, y + 0.05, -3.0), m("vd|prat", { color: "#5a4a3a" }));
  for (let i = 0; i < 5; i++) b.add(box(o, 3.05, 0.95 + (i % 2) * 0.8, -5.5 + i * 0.5, 3.45, 1.3 + (i % 2) * 0.8, -5.1 + i * 0.5), m("vd|caixaPapel", { color: "#b89a6a" }));
  b.add(cyl(o, -2.9, 0, -1.2, 0.28, 0.3, 0.8, 12), m("vd|balde", { color: "#3a5a8a" }));
  const luz = lampada(b, o, 0, 3, -2.6, 0.7);
  raioDeLuz(b, o, add(o, [0, 2.3, -2.6]), add(o, [0, 0, -2.6]), 2.4, "#ffe0a0", 0.18);
  const glows: Glow[] = [{ pos: luz, s: 2.6, col: "rgba(255,210,140,0.85)" }];
  return { glows, movem: [{ tipo: "flocos", min: add(o, [-1.5, 0.5, -4]), max: add(o, [1.5, 2.6, -1]), n: 40, cor: "#fff0c8", tam: 0.025, vel: 0.08 }],
    lugares: { bancada: add(o, [-1.7, 0, -3.6]), carro: add(o, [-0.1, 0, -2.4]), porta: add(o, [-0.4, 0, 1.8]) },
    cameras: { garagem: { pos: add(o, [-0.3, 1.6, 4.2]), look: add(o, [-0.5, 1.1, -5]), fov: 56 }, perto: { pos: add(o, [-0.4, 1.25, 0.6]), look: add(o, [-2.2, 1.2, -3.6]), fov: 44 } } };
};

/** sala de aula de dia: lousa verde, carteiras em fileiras, janelas com sol entrando, relógio, mesa da professora */
export const salaAula = (b: Add, m: Mat, o: V3): Montado => {
  sala(b, m, o, -5, 5, -7, 4, 3.2, m("vd|pisoAula", { map: azulejo("aulaV", "#d8d0c0", "#c8c0b0", 8) }), m("vd|paredeAula", { color: "#e8dcc0" }));
  b.add(box(o, -5, 0, -6.99, 5, 1.0, -6.95), m("vd|barrado", { color: "#7a9a8a" }));
  b.add(box(o, -2.4, 1.0, -6.98, 2.4, 2.5, -6.9), m("vd|moldLousa", { color: "#8a6a4a" }));
  b.add(placa(o, 0, 1.75, -6.88, 4.6, 1.35), m("vd|lousa", { map: lousaTex() }));
  b.add(placa(o, 3.4, 2.6, -6.94, 0.5, 0.25), m("vd|relAula", { map: relogioTex("07:15") }));
  for (const z of [-5, -2.4, 0.2]) b.add(placa(o, -4.97, 1.8, z, 1.8, 1.4, Math.PI / 2), brilho("vd|janAula", janelaTex("dia"), 1.3));
  raioDeLuz(b, o, add(o, [-4.9, 2.2, -2.4]), add(o, [-1.8, 0, -2.0]), 1.6, "#fff4d0", 0.22);
  const tampo = m("vd|tampo", { map: tabuas("tampoV", "#c89a5a") }), ferro = m("vd|ferroAula", { color: "#3a4a6a" }), cadeira = m("vd|cadeiraAula", { color: "#3a6ab8" });
  for (const x of [-3.4, -1.5, 1.5, 3.4]) for (const z of [-3.4, -1.6, 0.2]) {
    b.add(box(o, x - 0.42, 0.7, z - 0.3, x + 0.42, 0.75, z + 0.3), tampo);
    for (const sx of [-0.36, 0.36]) b.add(box(o, x + sx - 0.02, 0, z - 0.02, x + sx + 0.02, 0.7, z + 0.02), ferro);
    b.add(box(o, x - 0.22, 0.42, z + 0.45, x + 0.22, 0.46, z + 0.85), cadeira);
    b.add(box(o, x - 0.22, 0.46, z + 0.82, x + 0.22, 0.85, z + 0.86), cadeira);
  }
  b.add(box(o, -3.8, 0, -6.2, -2.0, 0.78, -5.5), m("vd|mesaProf", { map: tabuas("mesaProfV", "#7a4a2a") }));
  b.add(new THREE.SphereGeometry(0.12, 12, 10).translate(o[0] - 2.4, o[1] + 0.9, o[2] - 5.85), m("vd|maca", { color: "#d83a2a" }));
  for (let i = 0; i < 4; i++) b.add(placa(o, 4.97, 1.9, -5 + i * 1.2, 0.8, 0.6, -Math.PI / 2), m("vd|desenho" + i, { map: fotoTex(10 + i) }));
  const glows: Glow[] = [{ pos: add(o, [-4.8, 1.8, -2.4]), s: 3.2, col: "rgba(255,244,210,0.55)" }];
  return { glows, movem: [{ tipo: "flocos", min: add(o, [-4.5, 0.4, -3]), max: add(o, [-1.5, 2.6, -1.5]), n: 50, cor: "#fff8e0", tam: 0.025, vel: 0.06 }],
    lugares: { corredor: add(o, [0, 0, -1.4]), lousa: add(o, [0.6, 0, -6.0]), carteira: add(o, [0.65, 0, -2.7]), janela: add(o, [-4.3, 0, -0.9]) },
    cameras: { sala: { pos: add(o, [0.4, 1.7, 3.6]), look: add(o, [0, 1.3, -6.5]), fov: 54 }, perto: { pos: add(o, [1.0, 1.25, 1.4]), look: add(o, [-0.2, 1.2, -2.2]), fov: 44 } } };
};

/** quarto de hospital à noite: cama com grade, monitor com a linha do coração, soro, janela da cidade, flores */
export const quartoHospital = (b: Add, m: Mat, o: V3): Montado => {
  sala(b, m, o, -3.5, 3.5, -5, 3.5, 3, m("vd|pisoHosp", { map: azulejo("hospV", "#c8d4d8", "#b8c4c8", 6) }), m("vd|paredeHosp", { color: "#b8d0d0" }), "#e8f0f0");
  b.add(placa(o, 1.9, 1.7, -4.97, 1.9, 1.4), brilho("vd|janHosp", janelaTex("cidade"), 1.1));
  b.add(placa(o, 0.75, 1.6, -4.85, 0.4, 2.2), m("vd|cortinaH", { color: "#8ab0c8", side: THREE.DoubleSide }));
  // cama (cabeceira no fundo, pé virado para a câmera)
  const metal = m("vd|metalH", { color: "#c8ccd4" });
  b.add(box(o, -2.7, 0.45, -4.7, -1.1, 0.6, -1.9), metal);
  b.add(box(o, -2.65, 0.6, -4.65, -1.15, 0.8, -1.95), m("vd|colchao", { color: "#f4f6f8" }));
  b.add(box(o, -2.6, 0.8, -4.6, -1.2, 0.86, -2.9), m("vd|lencol", { color: "#a8c8e8" }));
  b.add(box(o, -2.4, 0.8, -4.55, -1.4, 0.95, -4.15), m("vd|travesseiro", { color: "#ffffff" }));
  b.add(box(o, -2.75, 0.45, -4.78, -1.05, 1.3, -4.7), metal);
  b.add(box(o, -2.75, 0.45, -1.92, -1.05, 1.0, -1.86), metal);
  for (const [x, z] of [[-2.6, -4.6], [-1.2, -4.6], [-2.6, -2.0], [-1.2, -2.0]] as [number, number][]) b.add(cyl(o, x, 0, z, 0.03, 0.03, 0.45, 6), metal);
  // monitor e soro
  b.add(cyl(o, -3.1, 0, -4.2, 0.025, 0.025, 1.5, 6), metal);
  b.add(box(o, -3.4, 1.5, -4.4, -2.8, 1.95, -4.15), m("vd|monitorC", { color: "#2a2e36" }));
  b.add(placa(o, -3.1, 1.725, -4.14, 0.5, 0.36), brilho("vd|monitor", telaTex("#4aff8a"), 1.5));
  b.add(cyl(o, -0.8, 0, -4.4, 0.02, 0.02, 1.9, 6), metal);
  b.add(box(o, -0.92, 1.55, -4.45, -0.68, 1.85, -4.35), m("vd|soro", { color: "#e8f4ff" }));
  // mesinha com flores e cadeira de visita
  b.add(box(o, 0.2, 0, -4.6, 0.8, 0.7, -4.1), m("vd|mesaH", { color: "#d8dce0" }));
  b.add(cyl(o, 0.5, 0.7, -4.35, 0.07, 0.09, 0.22, 10), m("vd|vaso", { color: "#4a8ac8" }));
  for (let i = 0; i < 5; i++) b.add(new THREE.SphereGeometry(0.06, 8, 6).translate(o[0] + 0.42 + (i % 3) * 0.08, o[1] + 1.0 + (i % 2) * 0.06, o[2] - 4.35), m("vd|flor" + (i % 2), { color: i % 2 ? "#f0c040" : "#e86a8a" }));
  b.add(box(o, 2.2, 0.45, -2.0, 2.8, 0.5, -1.4), m("vd|cadeiraH", { color: "#5a7a9a" }));
  b.add(box(o, 2.75, 0.5, -2.0, 2.8, 1.0, -1.4), m("vd|cadeiraH", { color: "#5a7a9a" }));
  b.add(box(o, -1.5, 2.95, -3.6, 1.5, 3.0, -3.0), brilho("vd|luzTeto", [1.3, 1.5, 1.6]));
  const glows: Glow[] = [{ pos: add(o, [-3.1, 1.72, -4.0]), s: 1.4, col: "rgba(80,255,140,0.6)" }, { pos: add(o, [1.9, 1.7, -4.8]), s: 2.6, col: "rgba(150,180,255,0.35)" }];
  return { glows, movem: [{ tipo: "pisca", pos: add(o, [-3.1, 1.72, -4.05]), s: 0.6, cor: "#4aff8a", periodo: 0.9 }],
    lugares: { cama: add(o, [-0.4, 0, -3.0]), janela: add(o, [1.9, 0, -3.8]), cadeira: add(o, [1.6, 0, -1.0]), porta: add(o, [1.0, 0, 1.6]) },
    cameras: { quarto: { pos: add(o, [0.9, 1.6, 3.0]), look: add(o, [-0.8, 1.1, -4]), fov: 54 }, perto: { pos: add(o, [0.6, 1.2, -0.6]), look: add(o, [-1.6, 1.0, -3.4]), fov: 44 } } };
};

/** parque de diversões à noite: roda-gigante acesa, barracas listradas, varal de lâmpadas e o espelho torto */
export const parqueDiversoes = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 18, -45, 110, 50), brilho("vd|ceuParque", ceuTex("#1a1040", "#6a3a7a", "#ffd8f0", "rgba(160,120,200,0.3)", 91, 70), 1.0));
  b.add(chao(o, 0, -10, 60, 60), m("vd|terraParque", { map: chaoTex("#5a4a3a", "#4a3a2e", [], 91) }));
  // roda-gigante ao fundo
  const C: V3 = [0, 9, -18], aro = brilho("vd|aroRoda", [2.2, 1.6, 2.4]), ferro = m("vd|ferroRoda", { color: "#3a3450" });
  b.add(new THREE.TorusGeometry(7, 0.1, 6, 48).translate(o[0] + C[0], o[1] + C[1], o[2] + C[2]), aro);
  b.add(new THREE.TorusGeometry(2, 0.08, 6, 24).translate(o[0] + C[0], o[1] + C[1], o[2] + C[2]), aro);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, x = Math.cos(a) * 7, y = Math.sin(a) * 7;
    b.add(new THREE.CylinderGeometry(0.04, 0.04, 7, 4).translate(0, 3.5, 0).rotateZ(a - Math.PI / 2).translate(o[0] + C[0], o[1] + C[1], o[2] + C[2]), ferro);
    b.add(box(o, C[0] + x - 0.45, C[1] + y - 1.0, C[2] - 0.4, C[0] + x + 0.45, C[1] + y - 0.3, C[2] + 0.4), m("vd|gondola" + (i % 3), { color: ["#e84a6a", "#4ac8e8", "#f0c040"][i % 3] }));
  }
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.15, 0.2, 9.6, 6).translate(0, 4.8, 0).rotateZ(s * 0.35).translate(o[0] + C[0] + s * 1.7, o[1], o[2] + C[2]), ferro);
  // barracas listradas dos dois lados
  const barraca = (x: number, z: number, a: string, c: string, ry: number) => {
    const G = (g: THREE.BufferGeometry) => g.rotateY(ry).translate(o[0] + x, o[1], o[2] + z);
    b.add(G(new THREE.BoxGeometry(2.2, 1.0, 1.4).translate(0, 0.5, 0)), m("vd|balcao" + a, { color: "#f4ead8" }));
    b.add(G(new THREE.BoxGeometry(2.4, 0.08, 1.8).rotateX(-0.25).translate(0, 2.4, 0.2)), m("vd|toldo" + a, { map: listrasTex(a, c) }));
    for (const sx of [-1.05, 1.05]) b.add(G(new THREE.BoxGeometry(0.08, 2.4, 0.08).translate(sx, 1.2, 0.6)), m("vd|poste" + a, { color: "#f4ead8" }));
    b.add(G(new THREE.BoxGeometry(1.8, 0.9, 0.05).translate(0, 1.6, -0.6)), brilho("vd|fundoBarraca" + a, [1.8, 1.4, 0.8]));
    for (let i = 0; i < 6; i++) b.add(G(new THREE.SphereGeometry(0.11, 10, 8).translate(-0.75 + i * 0.3, 1.1, 0.2)), m("vd|premio" + (i % 3), { color: ["#ff8ac0", "#8ad0ff", "#ffe08a"][i % 3] }));
  };
  barraca(-3.1, -7.6, "#e84a4a", "#ffffff", 0.35); barraca(3.1, -7.0, "#3a7ae8", "#ffffff", -0.35); barraca(-4.4, -12, "#f0b030", "#ffffff", 0.3);
  // espelho torto (moldura de lâmpadas) na esquerda
  b.add(box(o, -2.6, 0, -5.3, -1.2, 2.4, -5.15), m("vd|moldEsp", { color: "#7a3a8a" }));
  b.add(placa(o, -1.9, 1.25, -5.13, 1.1, 2.1), brilho("vd|espelhoTorto", espelhoTortoTex(), 1.1));
  const bulbos: V3[] = [];
  for (let i = 0; i < 7; i++) { const p: V3 = add(o, [-2.55 + i * 0.217, 2.33, -5.1]); bulbos.push(p); b.add(new THREE.SphereGeometry(0.05, 8, 6).translate(p[0], p[1], p[2]), brilho("vd|bulbo", [2.6, 2.2, 1.4])); }
  const glows: Glow[] = [
    ...varal(add(o, [-6, 3.6, -3]), add(o, [6, 3.6, -4]), 14, 0.5, "rgba(255,214,150,0.9)"),
    ...varal(add(o, [-6, 4.2, -9]), add(o, [6, 4.0, -9]), 14, 0.6, "rgba(255,170,220,0.9)"),
    ...bulbos.map((p) => ({ pos: p, s: 0.5, col: "rgba(255,220,150,0.9)" })),
    { pos: add(o, [0, 9, -18]), s: 9, col: "rgba(255,140,220,0.25)" },
  ];
  return { glows, movem: [
      { tipo: "pessoa", de: add(o, [-3, 0, -9]), para: add(o, [3, 0, -9.5]), vel: 0.3, vulto: true },
      { tipo: "pessoa", de: add(o, [3.5, 0, -12]), para: add(o, [-3, 0, -12.5]), vel: 0.25, vulto: true, fase: 0.4 },
      { tipo: "pisca", pos: add(o, [0, 9, -18]), s: 3, cor: "#ffb0e8", periodo: 1.3 },
      { tipo: "flocos", min: add(o, [-5, 1, -10]), max: add(o, [5, 5, 0]), n: 60, cor: "#ffd0f0", tam: 0.04, vel: 0.2 },
    ],
    lugares: { entrada: add(o, [0.2, 0, -1.2]), espelho: add(o, [-1.9, 0, -4.2]), barraca: add(o, [1.9, 0, -5.4]), roda: add(o, [0, 0, -9]) },
    cameras: { parque: { pos: add(o, [0.4, 1.6, 6]), look: add(o, [0, 3.2, -12]), fov: 52 }, espelho: { pos: add(o, [-0.2, 1.3, -1.2]), look: add(o, [-1.9, 1.25, -5.2]), fov: 44 } } };
};

/** piso de balada: placas escuras com algumas acesas (pista) */
const pistaTex = () => tex("pistaV", 256, 256, (g, r) => {
  const cores = ["#ff4ab8", "#4ad8ff", "#b86aff", "#ffcf4a"];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const acesa = r() < 0.35; g.fillStyle = acesa ? cores[Math.floor(r() * 4)] : "#1a1024"; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    if (acesa) { g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x * 64 + 8, y * 64 + 8, 20, 6); }
  }
});
/** prateleira de garrafas iluminada por trás (bar), sem rótulo */
const garrafasTex = () => tex("garrafasV", 256, 128, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#ff8ad8"); gr.addColorStop(1, "#7a4ad8"); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (const y of [56, 120]) { g.fillStyle = "#1a1020"; g.fillRect(0, y, 256, 6); for (let x = 6; x < 250; x += 18 + r() * 8) { const h = 26 + r() * 18; g.fillStyle = ["#3a8a5a", "#c8a040", "#e8e8f0", "#8a2a3a"][Math.floor(r() * 4)]; g.fillRect(x, y - h, 10, h); g.fillRect(x + 3, y - h - 10, 4, 10); } }
});
/** balada/camarote VIP à noite: pista com piso aceso, globo espelhado, cabine do DJ com tela, camarote com sofá, mesa
 *  com baldes de gelo e corda de veludo, bar com garrafas iluminadas, feixes coloridos e gente dançando no fundo */
export const balada = (b: Add, m: Mat, o: V3): Montado => {
  sala(b, m, o, -4.5, 4.5, -6, 4.5, 3.4, m("vd|baladaPiso", { color: "#140c1e" }), m("vd|baladaParede", { color: "#2a1840" }), "#0e0816");
  b.add(chao(o, 0.3, -3.2, 4.4, 3.6, 0.012), m("vd|pista", { map: pistaTex() }));
  // cabine do DJ no fundo, com tela e faixas de neon
  b.add(box(o, -1.1, 0, -5.9, 1.7, 1.1, -5.2), m("vd|cabine", { color: "#1a1424" }));
  b.add(placa(o, 0.3, 2.2, -5.97, 3.6, 1.4), brilho("vd|telaDJ", telaTex("#ff4ab8", "#1a0830"), 1.2));
  for (const [y, c] of [[1.12, [2.4, 0.6, 1.8]], [3.2, [0.6, 1.8, 2.4]]] as [number, [number, number, number]][]) b.add(box(o, -4.4, y, -5.98, 4.4, y + 0.05, -5.94), brilho("vd|neonF" + y, c));
  // camarote VIP (esquerda): sofá em L, mesa com baldes e garrafas, corda de veludo com pedestais dourados
  const sofa = m("vd|sofaVip", { color: "#5a1a3a" });
  b.add(box(o, -4.4, 0, -4.6, -3.5, 0.45, -1.0), sofa); b.add(box(o, -4.5, 0.45, -4.6, -4.25, 1.05, -1.0), sofa);
  b.add(box(o, -4.4, 0, -5.0, -2.2, 0.45, -4.3), sofa); b.add(box(o, -4.4, 0.45, -5.2, -2.2, 1.05, -4.95), sofa);
  b.add(box(o, -3.2, 0, -3.6, -2.4, 0.5, -2.4), m("vd|mesaVip", { color: "#1a1a22" }));
  for (const [x, z] of [[-2.95, -3.3], [-2.65, -2.75]] as [number, number][]) { b.add(cyl(o, x, 0.5, z, 0.12, 0.1, 0.22, 12), m("vd|balde", { color: "#c8c8d8" })); b.add(cyl(o, x, 0.6, z, 0.035, 0.035, 0.4, 8), m("vd|garrafaVip", { color: "#2a5a3a" })); }
  for (const z of [-0.6, -2.0, -3.4]) { b.add(cyl(o, -1.9, 0, z, 0.04, 0.04, 0.9, 8), m("vd|ouro", { color: "#e0b040" })); b.add(new THREE.SphereGeometry(0.07, 8, 6).translate(o[0] - 1.9, o[1] + 0.92, o[2] + z), m("vd|ouro", { color: "#e0b040" })); }
  for (const [z0, z1] of [[-0.6, -2.0], [-2.0, -3.4]]) b.add(new THREE.CylinderGeometry(0.03, 0.03, Math.abs(z1 - z0), 6).rotateX(Math.PI / 2).translate(o[0] - 1.9, o[1] + 0.78, o[2] + (z0 + z1) / 2), m("vd|veludo", { color: "#b0203a" }));
  // bar (direita): balcão e prateleira de garrafas acesa
  b.add(box(o, 3.0, 0, -5.0, 3.6, 1.05, -1.4), m("vd|balcaoBar", { color: "#24182e" })); b.add(box(o, 2.95, 1.05, -5.05, 3.65, 1.1, -1.35), brilho("vd|tampoBar", [0.9, 0.5, 1.4]));
  b.add(placa(o, 4.47, 1.9, -3.2, 3.4, 1.6, -Math.PI / 2), brilho("vd|garrafas", garrafasTex(), 1.1));
  // globo espelhado e feixes
  b.add(new THREE.SphereGeometry(0.28, 16, 12).translate(o[0] + 0.3, o[1] + 2.9, o[2] - 3.0), brilho("vd|globo", [2.2, 2.2, 2.4]));
  b.add(cyl(o, 0.3, 3.15, -3.0, 0.01, 0.01, 0.25, 4), brilho("vd|fio", [0.08, 0.08, 0.1]));
  raioDeLuz(b, o, add(o, [-3.6, 3.3, -5.6]), add(o, [-0.6, 0, -2.6]), 1.2, "#ff4ab8", 0.16);
  raioDeLuz(b, o, add(o, [3.8, 3.3, -5.6]), add(o, [1.0, 0, -2.2]), 1.2, "#4ad8ff", 0.16);
  raioDeLuz(b, o, add(o, [0.3, 3.3, -5.8]), add(o, [0.3, 0, -1.4]), 1.4, "#b86aff", 0.12);
  const glows: Glow[] = [{ pos: add(o, [0.3, 2.9, -3.0]), s: 1.4, col: "rgba(255,255,255,0.8)" }, { pos: add(o, [0.3, 2.2, -5.8]), s: 3.0, col: "rgba(255,90,200,0.45)" },
    { pos: add(o, [4.3, 1.9, -3.2]), s: 2.4, col: "rgba(190,110,255,0.45)" }, { pos: add(o, [-3.0, 0.7, -3.0]), s: 1.2, col: "rgba(255,220,160,0.5)" }];
  const movem: Montado["movem"] = [
    { tipo: "flocos", min: add(o, [-3, 0.3, -5]), max: add(o, [3, 3.0, 1]), n: 60, cor: "#ffd0f0", tam: 0.03, vel: 0.12 }, // confete/poeira na luz
  ];
  ["#ff4ab8", "#4ad8ff", "#b86aff", "#ffcf4a"].forEach((cor, i) => movem!.push({ tipo: "pisca", pos: add(o, [-2.4 + i * 1.6, 3.0, -5.7]), s: 1.6, cor, periodo: 0.47 + i * 0.07, fase: i * 0.2 }));
  // gente dançando no fundo da pista (vai e volta curtinho)
  for (let i = 0; i < 6; i++) { const x = -0.9 + i * 0.55, z = -4.6 + (i % 2) * 0.5; movem!.push({ tipo: "pessoa", de: add(o, [x - 0.12, 0, z]), para: add(o, [x + 0.12, 0, z]), vel: 0.25, fase: i * 0.31, roupa: i }); }
  return { glows, movem,
    lugares: { pista: add(o, [0.3, 0, -2.6]), vip: add(o, [-2.9, 0, -1.6]), sofa: add(o, [-3.0, 0.45, -2.0]), bar: add(o, [2.3, 0, -2.4]), canto: add(o, [2.2, 0, 0.6]), entrada: add(o, [0.6, 0, 2.6]) },
    cameras: { balada: { pos: add(o, [0.6, 1.7, 4.0]), look: add(o, [-0.2, 1.2, -4]), fov: 54 }, vip: { pos: add(o, [0.2, 1.3, 0.8]), look: add(o, [-3.0, 0.9, -3.0]), fov: 44 } } };
};

/** quarto da madrugada (the cure): o quarto do kit à 01:00, chuva na janela, parede lilás escura, poeira no ar.
 *  Variantes de luz para a emoção da cena, com a mesma geometria: noite (fria), rosa (a ligação), abajur (dourado). */
const quartoMadrugada = (cor: string) => (b: Add, m: Mat, o: V3): Montado => {
  const r = quarto(b, m, o, { janela: "chuva", hora: "01:00", parede: "#3e3466", cama: "#8a6ab0", poster: "#b06ad8" });
  return { ...r, movem: [{ tipo: "flocos", min: add(o, [-1.5, 0.4, -1.8]), max: add(o, [1.8, 2.4, 1.6]), n: 45, cor, tam: 0.02, vel: 0.04 }] };
};
export const quartoNoite = quartoMadrugada("#c8c8ff"), quartoRosa = quartoMadrugada("#ffd0e8"), quartoAbajur = quartoMadrugada("#ffe0a0");

/** cozinha no pôr do sol (UNETHICAL): a cozinha do kit com a janela laranja e um pote de vidro com laço em cima da
 *  geladeira (o "pote das desculpas"); poeira dourada no feixe da janela */
export const cozinhaPorDoSol = (b: Add, m: Mat, o: V3): Montado => {
  const r = cozinha(b, m, o);
  b.add(placa(o, 0.6, 1.75, -2.185, 1.0, 0.8), brilho("vd|janPds", tex("janPds", 256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#5a4a8a"); gr.addColorStop(0.5, "#f08a4a"); gr.addColorStop(1, "#ffd890");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = "#fff0c0"; g.beginPath(); g.arc(128, 200, 46, 0, 7); g.fill();
    g.fillStyle = "#2a2030"; for (let i = 0; i < 9; i++) g.fillRect(i * 30, 220 - (i % 3) * 18, 26, 60);
  }), 1.2));
  b.add(cyl(o, 1.8, 1.95, -1.85, 0.13, 0.13, 0.3, 16), m("vd|pote", { color: "#bfe0e8", transparent: true, opacity: 0.75 }));
  b.add(cyl(o, 1.8, 2.25, -1.85, 0.14, 0.14, 0.05, 16), m("vd|tampaPote", { color: "#d8b060" }));
  b.add(box(o, 1.66, 2.1, -1.72, 1.94, 2.14, -1.7), m("vd|lacoPote", { color: "#d65a7a" }));
  raioDeLuz(b, o, [0.6, 1.9, -2.1], [0.2, 0, 0.4], 1.2, "#ffc890", 0.25);
  return { ...r, movem: [{ tipo: "flocos", min: add(o, [-1, 0.4, -1.6]), max: add(o, [1.6, 2.2, 1]), n: 40, cor: "#ffd890", tam: 0.025, vel: 0.05 }] };
};
/** sala de casa com chuva na janela (UNETHICAL): a sala do kit, vidro com gotas; poeira azul */
export const salaChuva = (b: Add, m: Mat, o: V3): Montado => {
  const r = salaCasa(b, m, o);
  b.add(placa(o, 1.6, 1.7, -4.96, 2.0, 1.4), brilho("vd|janSalaChuva", janelaTex("chuva"), 1.2));
  return { ...r, movem: [...(r.movem ?? []), { tipo: "flocos", min: add(o, [-2, 0.3, -3]), max: add(o, [2.5, 2.4, 1]), n: 35, cor: "#b8c8ff", tam: 0.02, vel: 0.04 }] };
};
/** a mesma sala com chuva, às 3 da manhã (idfc): o relógio de parede marca 03:00 */
export const salaMadrugada = (b: Add, m: Mat, o: V3): Montado => {
  const r = salaChuva(b, m, o);
  b.add(placa(o, -0.4, 2.45, -4.955, 0.6, 0.3), m("vd|relogio0300", { map: relogioTex("03:00") }));
  return r;
};

/** escritório à noite (No Surprises): baias cinza com monitores acesos, luz fluorescente no teto (uma piscando), janelas
 *  da cidade com chuva no fundo, bebedouro e planta; o Theo fica em pé na frente da mesa do meio (lugares.mesa) */
export const escritorio = (b: Add, m: Mat, o: V3): Montado => {
  sala(b, m, o, -5, 5, -6, 4, 3.0, m("vd|carpete", { color: "#5a6068" }), m("vd|paredeEsc", { color: "#b8bcc0" }), "#d8dce0");
  for (const x of [-2.6, 2.6]) b.add(placa(o, x, 1.75, -5.97, 2.4, 1.5), brilho("vd|janEsc", janelaTex("chuva"), 1.0));
  const tampo = m("vd|tampoEsc", { color: "#d8d4cc" }), ferro = m("vd|ferroEsc", { color: "#4a4e56" }), baia = m("vd|baia", { color: "#7a8490" });
  const glows: Glow[] = [];
  for (const [x, z] of [[0, -2.3], [-2.4, -2.3], [2.4, -2.3], [-1.2, -4.6], [1.2, -4.6]] as [number, number][]) {
    b.add(box(o, x - 0.6, 0.72, z - 0.3, x + 0.6, 0.76, z + 0.3), tampo);
    for (const sx of [-0.55, 0.55]) b.add(box(o, x + sx - 0.02, 0, z - 0.02, x + sx + 0.02, 0.72, z + 0.02), ferro);
    b.add(box(o, x - 0.62, 0, z - 0.42, x + 0.62, 1.3, z - 0.36), baia); // divisória atrás da mesa
    for (const sx of [-0.66, 0.66]) b.add(box(o, x + sx - 0.03, 0, z - 0.4, x + sx + 0.03, 1.3, z + 0.25), baia); // laterais da baia
    b.add(box(o, x - 0.28, 0.76, z - 0.2, x + 0.28, 1.12, z - 0.16), m("vd|monitorEsc", { color: "#1a1c22" }));
    b.add(placa(o, x, 0.94, z - 0.155, 0.5, 0.31), brilho("vd|telaEsc", telaTex("#7ac8ff"), 1.3));
    b.add(cyl(o, x + 0.38, 0.76, z + 0.05, 0.045, 0.04, 0.11, 10), m("vd|copoCafe", { color: "#f0ece4" }));
    glows.push({ pos: add(o, [x, 0.95, z - 0.1]), s: 0.9, col: "rgba(170,215,255,0.5)" });
  }
  const lampada = brilho("vd|fluor", [1.7, 1.8, 1.8]);
  for (const x of [-2.4, 0, 2.4]) for (const z of [-4.2, -1.6]) b.add(box(o, x - 0.6, 2.95, z - 0.15, x + 0.6, 2.98, z + 0.15), lampada);
  b.add(cyl(o, 4.3, 0, -5.2, 0.2, 0.2, 1.0, 12), m("vd|bebedouro", { color: "#e8ecf0" }));
  b.add(cyl(o, 4.3, 1.0, -5.2, 0.16, 0.16, 0.4, 12), m("vd|galao", { color: "#8ac8e8", transparent: true, opacity: 0.8 }));
  planta(b, m, o, -4.3, 0.9, -5.2);
  return { glows, movem: [{ tipo: "pisca", pos: add(o, [0, 2.9, -1.6]), s: 1.6, cor: "#e8f4ff", periodo: 0.9 }],
    lugares: { mesa: add(o, [0, 0, -1.4]), colega1: add(o, [-2.4, 0, -1.4]), colega2: add(o, [2.4, 0, -1.4]) },
    cameras: { aberto: { pos: add(o, [0.4, 1.6, 3.2]), look: add(o, [0, 1.1, -4]), fov: 52 } } };
};
/** quarto às 6 da manhã, ainda escuro (No Surprises): janela da cidade, o relógio marcando 06:00 */
export const quartoSeis = (b: Add, m: Mat, o: V3): Montado => quarto(b, m, o, { janela: "cidade", parede: "#4a4a6a", cama: "#5a6a8a", hora: "06:00", poster: "#6a6a7a" });
/** a cozinha do apartamento à noite (No Surprises): a mesma cozinha, com a janela da cidade escura */
export const cozinhaNoite = (b: Add, m: Mat, o: V3): Montado => {
  const r = cozinha(b, m, o);
  b.add(placa(o, 0.6, 1.75, -2.185, 1.0, 0.8), brilho("vd|janCozNoite", janelaTex("cidade"), 1.0));
  return r;
};

export const LUZ_VIDA: typeof LUZ_CENARIO = {
  escritorio: { cor: "#c8d8e8", forca: 0.3, ceu: "#9aa4b0", chao: "#3a4048", intensidade: 0.9, rim: "#d8e8ff" },
  quartoSeis: { cor: "#8a9ad8", forca: 0.35, ceu: "#4a5078", chao: "#1a1a28", intensidade: 0.7, rim: "#a8c0ff" },
  cozinhaNoite: { cor: "#9aa8d8", forca: 0.35, ceu: "#5a6080", chao: "#2a2a38", intensidade: 0.75, rim: "#b8c8ff" },
  salaCasa: { cor: "#ffd8a8", forca: 0.25, ceu: "#d8c8b8", chao: "#4a3a30", intensidade: 1.05, rim: "#9ac8ff" },
  garagem: { cor: "#ffe0a8", forca: 0.3, ceu: "#b8b0a0", chao: "#2a2a2a", intensidade: 0.95, rim: "#ffd090" },
  salaAula: { cor: "#fff4dc", forca: 0.1, ceu: "#fff8ea", chao: "#a89a80", intensidade: 1.55, rim: "#fff0c0" },
  quartoHospital: { cor: "#c8e8f0", forca: 0.2, ceu: "#d8eef4", chao: "#5a6a70", intensidade: 1.15, rim: "#8affc0" },
  balada: { cor: "#d8a0ff", forca: 0.4, ceu: "#2a1840", chao: "#140a20", intensidade: 0.95, rim: "#ff8ad8" },
  quartoNoite: { cor: "#8a90ff", forca: 0.3, ceu: "#6a70b8", chao: "#2a2440", intensidade: 0.85, rim: "#a8c0ff" },
  quartoRosa: { cor: "#ffb0c8", forca: 0.3, ceu: "#e8b0c8", chao: "#4a3040", intensidade: 1.05, rim: "#ffd0e0" },
  quartoAbajur: { cor: "#ffc880", forca: 0.35, ceu: "#e8c090", chao: "#4a3428", intensidade: 1.1, rim: "#ffe0a8" },
  cozinhaPorDoSol: { cor: "#ffb070", forca: 0.4, ceu: "#f0b080", chao: "#6a4a3a", intensidade: 1.15, rim: "#ffd090" },
  salaChuva: { cor: "#9aa8ff", forca: 0.35, ceu: "#7a80b8", chao: "#2a2430", intensidade: 0.8, rim: "#b0c8ff" },
  salaMadrugada: { cor: "#9aa8ff", forca: 0.35, ceu: "#7a80b8", chao: "#2a2430", intensidade: 0.8, rim: "#b0c8ff" },
  parqueDiversoes: { cor: "#d8a8ff", forca: 0.35, ceu: "#b090d8", chao: "#2a1a28", intensidade: 0.9, rim: "#ffc0e8" },
};
export const CENARIOS_VIDA = { salaCasa, garagem, salaAula, quartoHospital, parqueDiversoes, balada, quartoNoite, quartoRosa, quartoAbajur, cozinhaPorDoSol, salaChuva, salaMadrugada, escritorio, quartoSeis, cozinhaNoite };

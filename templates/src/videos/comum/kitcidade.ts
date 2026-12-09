// Cenários VIVOS (a partir das referências do usuário): cidade de noite com trânsito e gente, ruas residenciais com
// postes e fios, rua de comércio na chuva, muro com cerejeira, cabana na neve, vila de outono com feira, vila na névoa
// vista de cima, corredor azul, porta no meio das nuvens, quarto gamer, loja de conveniência, abrigo dentro de um ônibus,
// campo no pôr do sol e trilho na névoa. Mesmas regras do kitcenarios.ts + `movem` (movimento.ts) onde há vida:
// rua sem carro passando e sem gente andando parece maquete. Placas, letreiros e produtos são só formas e cores
// (nunca texto, logo ou marca real).
import * as THREE from "three";
import {
  Add, Mat, V3, Montado, Glow, brilho, tex, recorte, ceuTex, copaTex, folhagem, chaoTex, arvore, raioDeLuz, nuvemTex, janelaTex,
  box, cyl, placa, chao, add, sorte, hexA, banco, poste, tabuas, azulejo, xadrezTex, nuvemGrande, ceuDia, agua2, LUZ_CENARIO, CENARIOS,
} from "./kitcenarios";
import { Movel, transito, calcada } from "./movimento";
import { CENARIOS_VIDA, LUZ_VIDA } from "./kitvida";
import { CENARIOS_EPOCAS, LUZ_EPOCAS } from "./kitepocas";
import { CENARIOS_SOMBRIO, LUZ_SOMBRIO } from "./kitsombrio";

// ---------------- texturas ----------------
/** janelas de prédio (fundo transparente): acesas quentes/frias e apagadas, algumas com cortina */
const janelasTex = (acesas = 0.45, seed = 1, cols = 4, rows = 8) => tex(`jans|${acesas}|${seed}|${cols}|${rows}`, 256, 512, (g, r) => {
  const w = 256 / cols, h = 512 / rows;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const k = r(), X = x * w + w * 0.18, Y = y * h + h * 0.18, W = w * 0.64, H = h * 0.6;
    g.fillStyle = "#3a3a44"; g.fillRect(X - 3, Y - 3, W + 6, H + 6);
    if (k < acesas) {
      const gr = g.createLinearGradient(0, Y, 0, Y + H); const fria = r() < 0.25;
      gr.addColorStop(0, fria ? "#d8ecff" : "#ffe6a8"); gr.addColorStop(1, fria ? "#90b8e8" : "#f0a850"); g.fillStyle = gr; g.fillRect(X, Y, W, H);
      if (r() < 0.4) { g.fillStyle = "rgba(120,60,40,0.55)"; g.fillRect(X, Y, W * 0.35, H); }
    } else { g.fillStyle = "#1c2232"; g.fillRect(X, Y, W, H); g.fillStyle = "rgba(140,160,200,0.18)"; g.fillRect(X + 3, Y + 3, W * 0.3, H * 0.5); }
  }
});
/** máquina de bebidas: painel de luz + 3 fileiras de garrafinhas coloridas + botões (sem marca) */
const vendingTex = (cor: string) => tex("vend|" + cor, 128, 256, (g, r) => {
  g.fillStyle = cor; g.fillRect(0, 0, 128, 256);
  g.fillStyle = "#e8f4ff"; g.fillRect(10, 14, 108, 150);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
    g.fillStyle = ["#e84a3a", "#3a8ae8", "#f0c030", "#4ac88a", "#f08ac0", "#8a5ae8"][Math.floor(r() * 6)];
    g.fillRect(16 + i * 17, 22 + row * 48, 11, 30); g.fillStyle = "#ffffff"; g.fillRect(16 + i * 17, 22 + row * 48, 11, 5);
    g.fillStyle = "#2a2a30"; g.fillRect(16 + i * 17, 56 + row * 48, 11, 4);
  }
  g.fillStyle = "#2a2a30"; g.fillRect(16, 196, 96, 34); g.fillStyle = "#ffd84a"; g.fillRect(90, 176, 18, 10);
});
/** letreiro vertical de loja: cor forte + formas (círculos/listras) no lugar de letras */
const letreiroTex = (cor: string, seed: number) => tex(`letr|${cor}|${seed}`, 64, 256, (g, r) => {
  g.fillStyle = cor; g.fillRect(0, 0, 64, 256); g.fillStyle = "rgba(255,255,255,0.9)";
  for (let y = 22; y < 240; y += 44) { const f = r(); if (f < 0.33) { g.beginPath(); g.arc(32, y, 13, 0, 7); g.fill(); } else if (f < 0.66) { g.fillRect(16, y - 12, 32, 6); g.fillRect(16, y + 2, 32, 6); } else { g.fillRect(28, y - 14, 8, 28); g.fillRect(18, y - 4, 28, 8); } }
  g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 4; g.strokeRect(2, 2, 60, 252);
});
/** prateleira de loja: caixinhas e pacotes coloridos em 4 andares */
const prateleiraTex = (seed: number) => tex("prat|" + seed, 256, 256, (g, r) => {
  g.fillStyle = "#e8e4dc"; g.fillRect(0, 0, 256, 256);
  for (let s = 0; s < 4; s++) {
    let x = 4; const y = s * 64;
    while (x < 250) { const w = 10 + r() * 22, h = 26 + r() * 30; g.fillStyle = ["#e84a3a", "#f0c030", "#3a8ae8", "#4ac88a", "#f08a2a", "#8a5ae8", "#f0f0f0"][Math.floor(r() * 7)]; g.fillRect(x, y + 58 - h, w, h); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x + 2, y + 62 - h, w * 0.3, h * 0.6); x += w + 2; }
    g.fillStyle = "#9a9aa4"; g.fillRect(0, y + 58, 256, 6);
  }
}, 2, 1);
/** paralelepípedo / pedra de rua */
const pedrasTex = (base: string, junta: string, seed = 1) => tex(`pedras|${base}|${seed}`, 256, 256, (g, r) => {
  g.fillStyle = junta; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) for (let x = (y / 22) % 2 * 14; x < 256; x += 28) { const k = 0.85 + r() * 0.3; g.fillStyle = base; g.globalAlpha = 1; g.beginPath(); g.ellipse(x + 13, y + 10, 12, 9, 0, 0, 7); g.fill(); g.fillStyle = `rgba(${k > 1 ? 255 : 0},${k > 1 ? 255 : 0},${k > 1 ? 255 : 0},${Math.abs(k - 1) * 0.6})`; g.fill(); }
}, 8, 8);
/** casa enxaimel (meia-madeira): reboco claro, vigas escuras em X, janelas com floreira */
const enxaimelTex = (reboco: string, viga: string, seed = 1) => tex(`enx|${reboco}|${viga}|${seed}`, 256, 256, (g, r) => {
  g.fillStyle = reboco; g.fillRect(0, 0, 256, 256); g.strokeStyle = viga; g.lineWidth = 12;
  g.strokeRect(6, 6, 244, 244); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(6, 128); g.lineTo(128, 6); g.moveTo(250, 128); g.lineTo(128, 6); g.stroke();
  for (const [x, y] of [[40, 160], [170, 160]]) { g.fillStyle = "#2a2030"; g.fillRect(x, y, 46, 56); g.fillStyle = r() < 0.6 ? "#ffd890" : "#4a5a7a"; g.fillRect(x + 4, y + 4, 38, 48); g.fillStyle = viga; g.fillRect(x + 21, y, 4, 56); g.fillStyle = "#c0402a"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + 5 + i * 8, y + 60, 6, 0, 7); g.fill(); } }
});
const telhaTex = (cor: string) => tex("telha|" + cor, 128, 128, (g) => { g.fillStyle = cor; g.fillRect(0, 0, 128, 128); g.fillStyle = "rgba(0,0,0,0.22)"; for (let y = 0; y < 128; y += 16) { g.fillRect(0, y + 13, 128, 3); for (let x = (y / 16) % 2 * 8; x < 128; x += 16) g.fillRect(x, y, 2, 16); } }, 3, 3);
const pinheiroTex = (cor: string, neve: boolean) => tex(`pinh|${cor}|${neve}`, 256, 512, (g, r) => {
  for (let k = 0; k < 7; k++) { // camadas de galhos de baixo para cima, cada uma um triângulo serrilhado
    const y = 500 - k * 64, w = 120 - k * 14;
    g.fillStyle = cor; g.beginPath(); g.moveTo(128 - w, y); for (let i = 0; i <= 8; i++) g.lineTo(128 - w + (2 * w * i) / 8, y - (i % 2 ? 14 : 0)); g.lineTo(128, y - 120); g.closePath(); g.fill();
    if (neve) { g.fillStyle = "rgba(240,246,255,0.95)"; g.beginPath(); g.moveTo(128 - w * 0.8, y - 30); g.quadraticCurveTo(128, y - 60 - r() * 10, 128 + w * 0.8, y - 30); g.lineTo(128 + w * 0.5, y - 22); g.quadraticCurveTo(128, y - 44, 128 - w * 0.5, y - 22); g.fill(); }
  }
});
const pinheiro = (b: Add, o: V3, x: number, z: number, h: number, cor = "#1e3a34", neve = false) => {
  const mt = folhagem(`pinh|${cor}|${neve}`, pinheiroTex(cor, neve));
  for (const giro of [0, Math.PI / 2]) b.add(placa(o, x, h / 2, z, h * 0.5, h, giro), mt);
};
/** fio de poste com barriga (catenária) */
const fio = (b: Add, m: Mat, o: V3, a: V3, c: V3, barriga = 0.5, cor = "#1a1a20") => {
  const A = new THREE.Vector3(...add(o, a)), C = new THREE.Vector3(...add(o, c)), M = A.clone().lerp(C, 0.5); M.y -= barriga;
  b.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, M, C), 16, 0.012, 4), m("cn|fio" + cor, { color: cor }));
};
/** poste de concreto com travessas (rua japonesa / interior) — devolve o topo */
const posteFio = (b: Add, m: Mat, o: V3, x: number, z: number, h = 7.5): V3 => {
  const c = m("cn|postecon", { color: "#6a6a70" }), mt = m("cn|postemet", { color: "#3a3a40" });
  b.add(cyl(o, x, 0, z, 0.14, 0.1, h, 8), c);
  for (const dy of [0, -0.5]) b.add(box(o, x - 0.7, h - 0.4 + dy, z - 0.05, x + 0.7, h - 0.32 + dy, z + 0.05), mt);
  b.add(cyl(o, x + 0.18, h - 1.6, z, 0.16, 0.16, 0.5, 8), m("cn|trafo", { color: "#5a5a62" }));
  return [x, h - 0.36, z];
};
/** poste de rua moderno com braço; devolve a lâmpada */
const posteRua = (b: Add, m: Mat, o: V3, x: number, z: number, lado = 1, h = 5): V3 => {
  const mt = m("cn|posterua", { color: "#4a4e56" });
  b.add(cyl(o, x, 0, z, 0.07, 0.05, h, 8), mt);
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 6).rotateZ(Math.PI / 2).translate(o[0] + x + lado * 0.55, o[1] + h, o[2] + z), mt);
  b.add(box(o, x + lado * 1.0, h - 0.12, z - 0.14, x + lado * 1.3, h - 0.02, z + 0.14), brilho("cn|lampfria", [2.2, 2.3, 2.4]));
  return [o[0] + x + lado * 1.15, o[1] + h - 0.15, o[2] + z];
};
const vending = (b: Add, m: Mat, o: V3, x: number, z: number, ry: number, cor = "#2a6ab8"): Glow => {
  b.add(box(o, x - 0.45, 0, z - 0.4, x + 0.45, 1.9, z + 0.4).rotateY(0), m("cn|vendcorpo" + cor, { color: cor }));
  const s = Math.sin(ry), c = Math.cos(ry);
  b.add(placa(o, x + s * 0.41, 0.95, z + c * 0.41, 0.82, 1.8, ry), brilho("cn|vend" + cor, vendingTex(cor), 1.4));
  return { pos: add(o, [x + s * 1.0, 1.1, z + c * 1.0]), s: 2.6, col: "rgba(210,235,255,0.55)" };
};
const muroCasa = (b: Add, m: Mat, o: V3, x0: number, x1: number, z: number, h: number, cor: string) => b.add(box(o, x0, 0, z - 0.15, x1, h, z + 0.15), m("cn|muro" + cor, { color: cor }));
/** casinha simples: caixa + telhado em duas águas + janelas acesas na frente (virada para +x ou -x) */
const casa = (b: Add, m: Mat, o: V3, x: number, z: number, w: number, d: number, h: number, cor: string, telha: string, lado: 1 | -1, glows: Glow[], acesa = true) => {
  b.add(box(o, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2), m("cn|casa" + cor, { color: cor }));
  const tl = m("cn|telhado" + telha, { map: telhaTex(telha) });
  for (const sd of [-1, 1]) b.add(new THREE.BoxGeometry(w / 2 + 0.5, 0.12, d + 0.5).translate(sd * (w / 4 + 0.1), 0, 0).rotateZ(-sd * 0.5).translate(o[0] + x, o[1] + h + 0.62, o[2] + z), tl);
  b.add(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-w / 2, 0, 0), new THREE.Vector3(w / 2, 0, 0), new THREE.Vector3(0, w * 0.27, 0)]).translate(o[0] + x, o[1] + h, o[2] + z + d / 2), m("cn|casa" + cor, { color: cor }));
  const fx = x + lado * (w / 2 + 0.01);
  for (const dz of [-d / 4, d / 4]) {
    b.add(placa(o, fx, h * 0.6, z + dz, 0.8, 0.9, lado * Math.PI / 2), acesa && sorte(x * 3 + dz) > 0.3 ? brilho("cn|janq2", [2.2, 1.6, 0.9]) : m("cn|janapagada", { color: "#2a3448" }));
    if (acesa) glows.push({ pos: add(o, [fx + lado * 0.4, h * 0.6, z + dz]), s: 1.4, col: "rgba(255,200,120,0.35)" });
  }
};

// ---------------- cenários ----------------
/** cruzamento da cidade à noite: prédios de tijolo com janelas acesas, semáforos trocando, faixa de pedestre,
 *  árvores na calçada, postes; carros nas duas mãos e gente andando nas calçadas (cidade VIVA) */
export const cruzamento = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 30, -70, 160, 80), brilho("cn|ceucid", ceuTex("#0a1028", "#2a3a6a", "#9ab0e8", "rgba(80,100,160,0.25)", 41, 120), 1.0));
  b.add(chao(o, 0, -20, 60, 80), m("cn|asfcid", { color: "#2a2c34" }));
  b.add(chao(o, -20, 0, 26, 9, 0.005), m("cn|asfcid", { color: "#2a2c34" })); // rua transversal
  for (const sd of [-1, 1]) b.add(box(o, sd * 6.5 - 1.5 * sd - 1.5, 0, -60, sd * 6.5 - 1.5 * sd + 1.5, 0.15, -4.6), m("cn|calccid", { map: azulejo("calccid", "#6a6a72", "#5a5a62", 12) }));
  for (const sd of [-1, 1]) b.add(box(o, sd * 6.5 - 1.5 * sd - 1.5, 0, 4.6, sd * 6.5 - 1.5 * sd + 1.5, 0.15, 14), m("cn|calccid", { map: azulejo("calccid", "#6a6a72", "#5a5a62", 12) }));
  const faixa = m("cn|faixa", { color: "#d8d8dc" });
  for (let i = -6; i <= 6; i++) b.add(box(o, i * 0.7 - 0.25, 0.005, 2.6, i * 0.7 + 0.25, 0.02, 4.2), faixa); // faixa de pedestre
  for (let z = -8; z > -60; z -= 4) b.add(box(o, -0.08, 0.005, z, 0.08, 0.02, z - 2), m("cn|faixaam", { color: "#d8b040" }));
  const glows: Glow[] = [], tij = ["#6a3a30", "#5a4a44", "#7a4a3a", "#3a3a4a"];
  let i = 0;
  for (const sd of [-1, 1]) for (let z = -6; z > -64; z -= 7, i++) {
    const h = 10 + (i * 3.7) % 9, x0 = sd < 0 ? -16 : 6.6, x1 = sd < 0 ? -6.6 : 16;
    b.add(box(o, x0, 0, z - 6.6, x1, h, z), m("cn|predio" + (i % 4), { color: tij[i % 4] }));
    const face = sd < 0 ? -6.58 : 6.58, ry = -sd * Math.PI / 2;
    b.add(placa(o, face, h / 2 + 1.2, z - 3.3, 6.0, h - 2.6, ry), recorte("jans" + (i % 5), janelasTex(0.4 + 0.1 * (i % 3), i % 5, 4, 8)));
    b.add(placa(o, face, 1.3, z - 3.3, 5, 2.2, ry), brilho("cn|vitcid" + (i % 3), [[0.9, 0.8, 0.6], [0.6, 0.75, 0.9], [0.85, 0.7, 0.8]][i % 3] as [number, number, number]));
    b.add(box(o, sd < 0 ? -6.6 : 5.9, 2.5, z - 6.3, sd < 0 ? -5.9 : 6.6, 2.6, z - 0.3), m("cn|toldocid" + (i % 3), { color: ["#7a2a2a", "#2a4a3a", "#2a3a5a"][i % 3] }));
    glows.push({ pos: add(o, [sd * 5.6, 1.4, z - 3.3]), s: 3, col: "rgba(255,220,160,0.25)" });
  }
  for (const [x, z] of [[-4.6, -9], [4.6, -15], [-4.6, -24], [4.6, -32], [-4.6, -40]] as [number, number][]) arvore(b, m, o, x, z, 4.2, ["#4a7a4a", "#2e5a3a", "#1a3a2a"], 50 + Math.round(-z), "#3a2a24");
  for (const [x, z, l] of [[-4.2, -2, 1], [4.2, -12, -1], [-4.2, -20, 1], [4.2, -30, -1]] as [number, number, number][]) {
    const lp = posteRua(b, m, o, x, z, l, 5.5); glows.push({ pos: lp, s: 1.1, col: "rgba(255,235,190,0.6)" });
    raioDeLuz(b, o, [lp[0] - o[0], lp[1] - o[1], lp[2] - o[2]], [lp[0] - o[0], 0, lp[2] - o[2] + 0.4], 3, "#ffe8c0", 0.18);
  }
  const movem: Movel[] = [
    ...transito(o, [-1.6, 1.6, -1.6, 1.6, -1.6], 6, -70, 5, true, 3),
    ...calcada(o, -5.2, 12, -40, 6, 4), ...calcada(o, 5.2, 12, -40, 6, 5),
    { tipo: "semaforo", pos: add(o, [-4.0, 0.15, 4.8]), rot: 0 }, { tipo: "semaforo", pos: add(o, [4.0, 0.15, -5.0]), rot: Math.PI, fase: 0.5 },
    { tipo: "pisca", pos: add(o, [6.2, 4.5, -18]), s: 2.4, cor: "#4ad8ff", periodo: 6 }, { tipo: "pisca", pos: add(o, [-6.2, 5.5, -30]), s: 2.4, cor: "#ff4a8a", periodo: 4.3, fase: 0.3 },
  ];
  return { glows, movem,
    lugares: { esquina: add(o, [-4.7, 0.15, 6.0]), esquina2: add(o, [-4.05, 0.15, 6.1]), calcada: add(o, [-5.2, 0.15, -2]), faixa: add(o, [0, 0, 3.4]) },
    cameras: { esquina: { pos: add(o, [-4.3, 1.5, 10.5]), look: add(o, [-2.2, 2.4, -10]), fov: 50 }, alto: { pos: add(o, [2, 7, 16]), look: add(o, [0, 1, -10]), fov: 46 } } };
};

/** rua residencial estreita à noite (lado japonês das refs): muros, casas com janela acesa, postes de concreto com
 *  MUITOS fios, poste de luz fria, máquina de bebidas brilhando, céu estrelado e cidade ao fundo; estrela cadente */
export const ruaNoite = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 26, -70, 140, 70), brilho("cn|ceunoite2", ceuTex("#081030", "#2a3a78", "#8aa0e8", "rgba(60,80,150,0.2)", 43, 260), 1.0));
  b.add(chao(o, 0, -20, 7, 80), m("cn|asfres", { color: "#33343e" }));
  for (const sd of [-1, 1]) b.add(box(o, sd * 3.5 - 0.06, 0.005, -60, sd * 3.5 + 0.06, 0.02, 10), m("cn|faixabr", { color: "#c8c8cc" }));
  b.add(box(o, -1.6, 0.005, 1.2, 1.6, 0.02, 1.6), m("cn|faixabr", { color: "#c8c8cc" })); // linha de parada
  const glows: Glow[] = [];
  for (const sd of [-1, 1]) for (let z = 6, k = 0; z > -50; z -= 8, k++) {
    muroCasa(b, m, o, sd * 3.6 - (sd > 0 ? 0 : 0.3), sd * 3.6 + (sd > 0 ? 0.3 : 0), z - 4, 1.7, k % 2 ? "#8a8a84" : "#6a6e70");
    casa(b, m, o, sd * 7.5, z - 4, 6, 6.5, 4 + (k % 3), ["#c8c0b0", "#a8b0b8", "#d8c8a8"][k % 3], ["#3a4a6a", "#5a3a3a", "#3a3a3a"][k % 3], (sd > 0 ? -1 : 1) as 1 | -1, glows);
    if (k % 2 === 0) arvore(b, m, o, sd * 4.6, z - 6, 3.4, ["#3a6a4a", "#24503a", "#163a2a"], 60 + k + (sd > 0 ? 9 : 0), "#2a2420");
  }
  // postes com fios cruzando a rua (o detalhe que mais vende o lugar)
  const topos: V3[] = [];
  for (let z = 4; z > -52; z -= 9) { topos.push(posteFio(b, m, o, -3.3, z)); }
  for (let k = 0; k + 1 < topos.length; k++) for (let f = 0; f < 4; f++) { const a = topos[k], c = topos[k + 1]; fio(b, m, o, [a[0] - 0.6 + f * 0.4, a[1] - (f % 2) * 0.5, a[2]], [c[0] - 0.6 + f * 0.4, c[1] - (f % 2) * 0.5, c[2]], 0.45 + f * 0.08); }
  for (let k = 0; k < topos.length; k += 2) fio(b, m, o, topos[k], [3.6, 5.2, topos[k][2] - 2], 0.35);
  for (const z of [-2, -20, -38]) { const lp = posteRua(b, m, o, 3.3, z, -1, 4.6); glows.push({ pos: lp, s: 2.0, col: "rgba(220,240,255,0.85)" }); raioDeLuz(b, o, [lp[0] - o[0], lp[1] - o[1], lp[2] - o[2]], [lp[0] - o[0], 0, lp[2] - o[2]], 2.8, "#e0f0ff", 0.2); }
  glows.push(vending(b, m, o, -2.9, -6, Math.PI / 2, "#2a6ab8"), vending(b, m, o, -2.9, -6.95, Math.PI / 2, "#e8e8ec"));
  b.add(box(o, 2.6, 0, -9.2, 3.3, 2.4, -9.1), m("cn|placasinal", { color: "#3a3a40" }));
  b.add(new THREE.CircleGeometry(0.32, 24).translate(o[0] + 2.95, o[1] + 2.2, o[2] - 9.05), m("cn|sinalvm", { color: "#c42a2a" }));
  for (let i = 0; i < 26; i++) b.add(box(o, -30 + i * 2.4, 0, -64, -28.4 + i * 2.4, 4 + sorte(i) * 10, -62), recorte("jansfundo" + (i % 3), janelasTex(0.5, 30 + (i % 3), 3, 10)));
  const movem: Movel[] = [
    { tipo: "estrelaCadente", de: add(o, [-14, 24, -60]), para: add(o, [2, 18, -60]), periodo: 5, fase: 0.75 },
    { tipo: "carro", de: add(o, [1.4, 0, -60]), para: add(o, [1.4, 0, 14]), vel: 6, fase: 0.3, farol: true, cor: "#e8e4d8" },
    ...calcada(o, 2.4, 10, -30, 2, 7),
    { tipo: "flocos", min: add(o, [-3, 0.5, -20]), max: add(o, [3, 3, 4]), n: 30, cor: "#c8ff8a", tam: 0.08, vel: 0.15, sobe: true },
  ];
  return { glows, movem,
    lugares: { meio: add(o, [0.2, 0, 0.5]), maquina: add(o, [-2.1, 0, -6.4]), poste: add(o, [2.4, 0, -2]) },
    cameras: { rua: { pos: add(o, [0.4, 1.3, 7]), look: add(o, [0, 2.4, -14]), fov: 50 }, maquina: { pos: add(o, [0.8, 1.2, -3]), look: add(o, [-2.3, 1.1, -6.4]), fov: 46 } } };
};

/** rua de comércio na chuva: letreiros verticais coloridos, máquinas de bebida, toldos, chão molhado espelhando
 *  luz; gente de guarda-chuva e carros com risco de farol na água */
export const ruaChuva = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 22, -60, 120, 60), brilho("cn|ceuchuva", ceuTex("#3a4458", "#6a7488", "#c8d0e0", "rgba(150,160,180,0.4)", 44), 1.0));
  b.add(chao(o, 0, -20, 8, 80), m("cn|asfmol", { map: agua2("#2a2c38", "rgba(140,150,180,0.25)") }));
  const glows: Glow[] = [], cores = ["#e83a3a", "#f0c030", "#3a8ae8", "#e8e8ec", "#f08a2a"];
  for (const sd of [-1, 1]) b.add(box(o, sd * 4 - 0.8, 0, -60, sd * 4 + 0.8, 0.12, 10), m("cn|calcmol", { map: azulejo("calcmol", "#4a4c58", "#3e404a", 10) }));
  let i = 0;
  for (const sd of [-1, 1]) for (let z = 6; z > -50; z -= 5, i++) {
    const h = 6 + (i * 1.9) % 5, x0 = sd < 0 ? -10 : 4.8, x1 = sd < 0 ? -4.8 : 10, face = sd < 0 ? -4.78 : 4.78, ry = -sd * Math.PI / 2;
    b.add(box(o, x0, 0, z - 4.9, x1, h, z), m("cn|fachchuva" + (i % 3), { color: ["#5a5a62", "#6a5a4a", "#4a5058"][i % 3] }));
    b.add(placa(o, face, 1.2, z - 2.5, 3.4, 2.2, ry), brilho("cn|vitchuva" + (i % 3), [[1.4, 1.1, 0.7], [1.2, 1.25, 1.3], [1.4, 0.9, 0.7]][i % 3] as [number, number, number]));
    b.add(placa(o, face, h * 0.6 + 1.2, z - 2.5, 3.4, h * 0.6 - 1, ry), recorte("janschuva" + (i % 3), janelasTex(0.35, 50 + (i % 3), 3, 4)));
    const cor = cores[i % 5];
    b.add(placa(o, sd * 4.1, 3.6, z - 1, 0.55, 2.2, 0), brilho("cn|letr" + (i % 5), letreiroTex(cor, i % 5), 1.6));
    glows.push({ pos: add(o, [sd * 4.1, 3.6, z - 0.8]), s: 2.2, col: hexA(cor, 0.5) }, { pos: add(o, [sd * 4.1, 0.05, z - 0.6]), s: 1.6, col: hexA(cor, 0.35) }); // reflexo da placa no chão
    b.add(box(o, sd < 0 ? -4.8 : 3.9, 2.3, z - 4.6, sd < 0 ? -3.9 : 4.8, 2.4, z - 0.4), m("cn|toldochuva" + (i % 3), { color: ["#a8323a", "#2a5a8a", "#3a6a3a"][i % 3] }));
    if (i % 3 === 0) glows.push(vending(b, m, o, sd * 4.4, z - 3.8, -sd * Math.PI / 2, ["#c42a2a", "#2a6ab8", "#e8e8ec"][i % 3]));
  }
  for (let z = 2; z > -40; z -= 10) fio(b, m, o, [-4.8, 6.5, z], [4.8, 6.8, z - 3], 0.7);
  const movem: Movel[] = [
    ...transito(o, [-1.6, 1.6], 8, -60, 3, true, 9),
    ...calcada(o, -4, 10, -40, 6, 11, "s"), ...calcada(o, 4, 10, -40, 5, 12, "s"),
    { tipo: "chuva", min: add(o, [-5, 0, -24]), max: add(o, [5, 9, 6]), n: 900 },
  ];
  return { glows, movem, molhado: true,
    lugares: { calcada: add(o, [-3.4, 0.12, 1]), calcada2: add(o, [-2.8, 0.12, 1.2]), meio: add(o, [0, 0, 0]) },
    cameras: { rua: { pos: add(o, [0.3, 1.4, 7]), look: add(o, [0, 2.4, -12]), fov: 48 }, baixo: { pos: add(o, [-1.5, 0.5, 5]), look: add(o, [-2.6, 1.5, -2]), fov: 50 } } };
};

/** muro de pedra azul com cerejeira florida por cima, dois lampiões e banco; pétalas caindo (noite azul, romance) */
export const cerejeira = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 14, -30, 80, 40), brilho("cn|ceucer", ceuTex("#141a48", "#3a4a90", "#c8b8ff", "rgba(120,110,200,0.25)", 45, 160), 1.0));
  b.add(box(o, -10, 0, -2.6, 10, 2.6, -2.2), m("cn|muroazul", { map: tex("pedraazul", 256, 256, (g, r) => { g.fillStyle = "#2a3468"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 42) for (let x = (y / 42) % 2 * 32; x < 256; x += 64) { g.fillStyle = `rgb(${58 + r() * 14},${70 + r() * 14},${130 + r() * 20})`; g.fillRect(x + 3, y + 3, 58, 36); } }, 5, 1) }));
  b.add(box(o, -10, 2.6, -2.7, 10, 2.8, -2.1), m("cn|murotopo", { color: "#4a5490" }));
  b.add(chao(o, 0, 0, 20, 8), m("cn|chaocer", { map: chaoTex("#3a3e60", "#30344e", ["#f0a8d0", "#ffc8e0"], 46) }));
  const tronco = m("cn|troncocer", { color: "#3a2a34" });
  b.add(cyl(o, 2.6, 2.6, -4, 0.3, 0.2, 2.2, 10), tronco);
  for (const [a, l] of [[0.9, 3.2], [-0.8, 2.8], [0.3, 2.4]] as [number, number][]) b.add(new THREE.CylinderGeometry(0.06, 0.14, l, 6).translate(0, l / 2, 0).rotateZ(a).translate(o[0] + 2.6, o[1] + 4.2, o[2] - 4), tronco);
  const copa = folhagem("copacer", copaTex(["#ffd0e8", "#f090c0", "#b0508a"], 47, false));
  for (const [x, y, z, s] of [[0.6, 5.6, -3.6, 6], [3.6, 6.0, -4, 6.5], [1.8, 6.8, -4.4, 5.5], [-1.4, 5.2, -3.2, 4.5]] as [number, number, number, number][]) for (const g of [0, Math.PI / 2]) b.add(new THREE.PlaneGeometry(s, s * 0.75).rotateY(g + 0.4).translate(o[0] + x, o[1] + y, o[2] + z), copa);
  banco(b, m, o, 0.4, -1.4, 0);
  const glows: Glow[] = [];
  for (const x of [-2.4, 3.2]) { const lp = poste(b, m, o, x, -1.8); glows.push({ pos: lp, s: 2.2, col: "rgba(255,200,120,0.9)" }); raioDeLuz(b, o, [x, 3.3, -1.8], [x + 0.3, 0, -1.0], 2.6, "#ffd8a0", 0.2); }
  glows.push({ pos: add(o, [1.5, 5.8, -3.8]), s: 7, col: "rgba(255,160,210,0.18)" });
  return { glows, movem: [{ tipo: "flocos", min: add(o, [-4, 0, -4]), max: add(o, [6, 7, 1]), n: 140, cor: "#ffb8d8", tam: 0.1, vel: 0.5 }],
    lugares: { banco: add(o, [0.1, 0.48, -1.35]), banco2: add(o, [0.75, 0.48, -1.35]), muro: add(o, [-1.2, 0, -1.4]) },
    cameras: { frente: { pos: add(o, [0.4, 1.5, 4.6]), look: add(o, [0.6, 2.2, -2]), fov: 52 }, baixo: { pos: add(o, [1.5, 0.6, 2.5]), look: add(o, [1.2, 3.5, -3]), fov: 54 } } };
};

/** cabana na floresta de neve ao anoitecer: pinheiros nevados, janela e lampião quentes, pegadas, fumaça na chaminé */
export const cabanaNeve = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 16, -40, 100, 44), brilho("cn|ceucab", ceuTex("#1a2448", "#5a6a98", "#ffc890", "rgba(150,160,200,0.3)", 48, 60), 1.0));
  b.add(chao(o, 0, -10, 60, 60), m("cn|neve2", { map: chaoTex("#d8e0f0", "#c0c8e0", [], 49) }));
  const madeira = m("cn|cabmad", { map: tabuas("cabana", "#5a3a2a") }), escura = m("cn|cabesc", { color: "#3a2a20" });
  b.add(box(o, -2.5, 0, -7, 2.5, 2.8, -3), madeira);
  for (const sd of [-1, 1]) {
    b.add(new THREE.BoxGeometry(3.2, 0.2, 5).translate(sd * 1.4, 0, 0).rotateZ(-sd * 0.62).translate(o[0], o[1] + 3.6, o[2] - 5), m("cn|telhaneve", { color: "#eef2fa" }));
    b.add(new THREE.BoxGeometry(3.2, 0.14, 5).translate(sd * 1.4, -0.14, 0).rotateZ(-sd * 0.62).translate(o[0], o[1] + 3.6, o[2] - 5), escura);
  }
  b.add(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.5, 0, 0), new THREE.Vector3(2.5, 0, 0), new THREE.Vector3(0, 1.8, 0)]).translate(o[0], o[1] + 2.8, o[2] - 2.99), madeira);
  b.add(box(o, 1.2, 3.4, -6, 1.7, 4.8, -5.5), m("cn|chamine", { color: "#6a5a54" }));
  b.add(box(o, -0.5, 0, -3.02, 0.5, 2.0, -2.95), escura);
  for (const x of [-1.6, 1.5]) b.add(placa(o, x, 1.5, -2.97, 0.8, 0.9), brilho("cn|janqcab", janelaQ(), 1.5));
  const lamp: V3 = add(o, [0.8, 1.9, -2.9]);
  b.add(box(o, 0.7, 1.75, -2.98, 0.9, 2.0, -2.85), brilho("cn|lampiao", [2.6, 1.8, 0.9]));
  for (let i = 0; i < 26; i++) { const x = (sorte(i + 3) - 0.5) * 40, z = -6 - sorte(i + 4) * 26; if (Math.abs(x) < 4 && z > -10) continue; pinheiro(b, o, x, z, 5 + sorte(i) * 5, ["#1e3a34", "#24403a", "#183028"][i % 3], true); }
  for (let i = 0; i < 6; i++) pinheiro(b, o, (i % 2 ? 1 : -1) * (4 + sorte(i + 9) * 3), 1 - i * 1.4, 3 + sorte(i) * 2, "#1e3a34", true);
  for (let i = 0; i < 12; i++) b.add(new THREE.CircleGeometry(0.09, 10).scale(1, 1.5, 1).rotateX(-Math.PI / 2).translate(o[0] + (i % 2 ? 0.18 : -0.05) + i * 0.02, o[1] + 0.01, o[2] - 2.6 + i * 0.6), m("cn|pegada", { color: "#a8b4d0" }));
  const glows: Glow[] = [{ pos: add(o, [-1.6, 1.5, -2.6]), s: 2.4, col: "rgba(255,190,110,0.6)" }, { pos: add(o, [1.5, 1.5, -2.6]), s: 2.4, col: "rgba(255,190,110,0.6)" }, { pos: lamp, s: 1.8, col: "rgba(255,200,120,0.9)" }];
  return { glows, movem: [
      { tipo: "flocos", min: add(o, [-8, 0, -12]), max: add(o, [8, 8, 4]), n: 260, cor: "#ffffff", tam: 0.08, vel: 0.6 },
      { tipo: "flocos", min: add(o, [1.3, 4.8, -5.8]), max: add(o, [1.9, 7.5, -5.4]), n: 24, cor: "#c8ccd8", tam: 0.5, vel: 0.4, sobe: true }, // fumaça
    ],
    lugares: { porta: add(o, [0.2, 0, -1.8]), trilha: add(o, [0.6, 0, 1.5]), arvore: add(o, [-2.4, 0, 0]) },
    cameras: { trilha: { pos: add(o, [0.6, 1.6, 6.5]), look: add(o, [0, 2.0, -5]), fov: 50 }, perto: { pos: add(o, [1.8, 1.2, 1.2]), look: add(o, [0.2, 1.3, -2.4]), fov: 46 } } };
};
const janelaQ = () => tex("janqcab", 128, 128, (g) => { const gr = g.createRadialGradient(64, 70, 4, 64, 64, 80); gr.addColorStop(0, "#fff0c0"); gr.addColorStop(1, "#e89040"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = "#3a2a20"; g.fillRect(60, 0, 8, 128); g.fillRect(0, 60, 128, 8); g.lineWidth = 10; g.strokeStyle = "#3a2a20"; g.strokeRect(0, 0, 128, 128); });

/** vila de outono com feira: casas enxaimel dos dois lados, rua de pedra, barracas com toldo e frutas, árvores
 *  laranja, morros coloridos e céu azul; gente passeando na feira */
export const vilaOutono = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 16, -60, 120, 50), brilho("cn|ceudia", ceuDia(), 1.0));
  nuvemGrande(b, o, 2, 16, -56, 26, 5);
  for (let i = 0; i < 5; i++) b.add(new THREE.SphereGeometry(14, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.5, 0.6, 1).translate(o[0] + (i - 2) * 20, o[1], o[2] - 48 - (i % 2) * 6), m("cn|morroout" + (i % 3), { map: copaTex(["#f0a040", "#d06a2a", "#8a3a20"], 60 + (i % 3), true) }));
  b.add(chao(o, 0, -14, 7, 50), m("cn|pedrasvila", { map: pedrasTex("#8a7a6a", "#5a4e44", 2) }));
  b.add(chao(o, 0, -14, 60, 60, -0.01), m("cn|gramaout2", { map: chaoTex("#8a8a3a", "#6a6a2a", ["#e08a2a", "#f0b040"], 61) }));
  const glows: Glow[] = [], reboco = ["#f0e4cc", "#e8d8b8", "#f4ecd8"], telha = ["#7a3a2a", "#5a3a3a", "#6a4a3a"];
  let i = 0;
  for (const sd of [-1, 1]) for (let z = 2; z > -36; z -= 6.5, i++) {
    const x = sd * 6.6, h = 5 + (i % 3) * 0.8;
    b.add(box(o, x - 3, 0, z - 6, x + 3, h, z), m("cn|enx" + (i % 3), { map: enxaimelTex(reboco[i % 3], "#4a3020", i % 3) }));
    const tl = m("cn|telhav" + (i % 3), { map: telhaTex(telha[i % 3]) });
    for (const s2 of [-1, 1]) b.add(new THREE.BoxGeometry(6.6, 0.16, 3.8).translate(0, 0, s2 * 1.7).rotateX(s2 * 0.85).translate(o[0] + x, o[1] + h + 1.2, o[2] + z - 3), tl);
    // barraca da feira na frente da casa
    const bx = sd * 3.3, bz = z - 2.5, toldo = m("cn|toldofeira" + (i % 3), { map: tex("toldof" + (i % 3), 64, 64, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#f4ecd8" : ["#c0402a", "#2a6a4a", "#d08a2a"][i % 3]; g.fillRect(k * 8, 0, 8, 64); } }) });
    b.add(box(o, bx - 1.1, 0.8, bz - 0.8, bx + 1.1, 0.9, bz + 0.8), m("cn|bancada", { color: "#8a5a3a" }));
    b.add(new THREE.BoxGeometry(2.6, 0.06, 2).rotateX(0.25).translate(o[0] + bx, o[1] + 2.3, o[2] + bz), toldo);
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) b.add(cyl(o, bx + dx * 1.1, 0, bz + dz * 0.8, 0.04, 0.04, 2.3, 6), m("cn|bancada", { color: "#8a5a3a" }));
    for (let k = 0; k < 10; k++) b.add(new THREE.SphereGeometry(0.11, 8, 6).translate(o[0] + bx - 0.9 + (k % 5) * 0.45, o[1] + 1.0, o[2] + bz - 0.3 + Math.floor(k / 5) * 0.5), m("cn|fruta" + (k % 3), { color: ["#e84a2a", "#f0a030", "#8ac040"][k % 3] }));
    if (i % 2) arvore(b, m, o, sd * 9.8, z - 3, 5, ["#ffb040", "#f07a2a", "#b0402a"], 62 + i);
  }
  for (let k = 0; k < 4; k++) arvore(b, m, o, (k % 2 ? 1 : -1) * 3.6, 6 - k * 0.7, 6 + k, ["#ffb040", "#f07a2a", "#b0402a"], 70 + k);
  const movem: Movel[] = [...calcada(o, -1.2, 8, -30, 7, 13), ...calcada(o, 1.2, 8, -30, 7, 14), { tipo: "flocos", min: add(o, [-5, 0, -12]), max: add(o, [5, 8, 6]), n: 60, cor: "#f09a3a", tam: 0.14, vel: 0.5 }];
  return { glows, movem,
    lugares: { rua: add(o, [-0.4, 0, 2]), barraca: add(o, [-2.2, 0, -0.8]), meio: add(o, [0.3, 0, -3]) },
    cameras: { rua: { pos: add(o, [0.2, 1.6, 9]), look: add(o, [0, 3.0, -14]), fov: 52 }, barraca: { pos: add(o, [0.4, 1.3, 1.5]), look: add(o, [-3.0, 1.1, -0.8]), fov: 46 } } };
};

/** vila na névoa vista de cima (abertura/fechamento): telhados, árvores, faixas de névoa, luz de manhã cedo */
export const vilaNevoa = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 10, -80, 200, 60), brilho("cn|ceumanha", ceuTex("#8aa0c8", "#f0d8c0", "#fff4e0", "rgba(255,240,230,0.4)", 63), 1.0));
  b.add(chao(o, 0, -30, 160, 160), m("cn|gramaneb", { map: chaoTex("#4a6a4a", "#3a5a3a", [], 64) }));
  const glows: Glow[] = [];
  for (let i = 0; i < 60; i++) {
    const x = (sorte(i + 1) - 0.5) * 70, z = -10 - sorte(i + 2) * 60;
    if (sorte(i + 3) < 0.35) { pinheiro(b, o, x, z, 4 + sorte(i) * 4, ["#2a4a3a", "#3a5a3a"][i % 2]); continue; }
    casa(b, m, o, x, z, 4 + sorte(i + 4) * 2, 4 + sorte(i + 5) * 2, 3 + sorte(i + 6) * 2, ["#e8e0d0", "#d8d0c0", "#f0e8d8"][i % 3], ["#6a3a2a", "#3a4a6a", "#5a5a5a"][i % 3], (x > 0 ? -1 : 1) as 1 | -1, glows, sorte(i + 7) < 0.4);
  }
  const nevoa = tex("nevoa2", 256, 64, (g) => { const gr = g.createRadialGradient(128, 32, 4, 128, 32, 128); gr.addColorStop(0, "rgba(240,236,232,0.9)"); gr.addColorStop(1, "rgba(240,236,232,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); });
  for (let k = 0; k < 10; k++) b.add(new THREE.PlaneGeometry(50, 10).rotateX(-1.2).translate(o[0] + (sorte(k) - 0.5) * 40, o[1] + 2 + k * 0.4, o[2] - 14 - k * 6), recorte("nevoa2", nevoa));
  return { glows: glows.slice(0, 30), movem: [{ tipo: "nuvem", pos: add(o, [-40, 14, -60]), s: 24, vel: 1.2, tex: nuvemTex("#ffffff", "#e0c8d0", 6) }],
    lugares: { mirante: add(o, [0, 12, 8]) },
    cameras: { cima: { pos: add(o, [0, 22, 20]), look: add(o, [0, 0, -30]), fov: 46 }, baixa: { pos: add(o, [-6, 6, 8]), look: add(o, [2, 2, -30]), fov: 44 } } };
};

/** corredor azul (mistério, decisão): teto com globos de luz, portas dos lados com luz quente vazando, porta no fim */
export const corredorAzul = (b: Add, m: Mat, o: V3): Montado => {
  const parede = m("cn|corrpar", { color: "#3a4a7a" }), rodape = m("cn|corrrod", { color: "#2a3a8a" }), porta = m("cn|corrporta", { color: "#4a6ab0" });
  b.add(chao(o, 0, -6, 4, 20), m("cn|corrchao", { map: tabuas("corr", "#4a4e60") }));
  for (const sd of [-1, 1]) { b.add(box(o, sd * 2 - 0.1, 0, -16, sd * 2 + 0.1, 3.2, 4), parede); b.add(box(o, sd * 1.9 - 0.05, 0, -16, sd * 1.9 + 0.05, 0.18, 4), rodape); }
  b.add(box(o, -2, 3.2, -16, 2, 3.4, 4), m("cn|corrteto", { color: "#4a5a8a" }));
  b.add(box(o, -2, 0, -16.1, 2, 3.2, -15.9), parede);
  b.add(box(o, -0.6, 0, -15.9, 0.6, 2.3, -15.8), porta); b.add(new THREE.SphereGeometry(0.05, 8, 6).translate(o[0] + 0.45, o[1] + 1.1, o[2] - 15.75), m("cn|macaneta", { color: "#d8b040" }));
  const glows: Glow[] = [];
  for (let z = 1; z > -15; z -= 3.5) { b.add(new THREE.SphereGeometry(0.22, 14, 10).translate(o[0], o[1] + 2.85, o[2] + z), brilho("cn|globo", [2.0, 2.2, 2.4])); b.add(cyl(o, 0, 3.05, z, 0.01, 0.01, 0.2, 4), rodape); glows.push({ pos: add(o, [0, 2.8, z]), s: 1.6, col: "rgba(210,230,255,0.7)" }); }
  for (const [sd, z, aberta] of [[-1, -2, true], [1, -5, false], [-1, -9, false], [1, -11, true]] as [number, number, boolean][]) {
    b.add(placa(o, sd * 1.89, 1.15, z, 1.0, 2.3, -sd * Math.PI / 2), aberta ? brilho("cn|portaluz", [2.4, 1.7, 0.7]) : porta);
    if (aberta) { glows.push({ pos: add(o, [sd * 1.6, 1.2, z]), s: 2.4, col: "rgba(255,190,90,0.5)" }); raioDeLuz(b, o, [sd * 1.9, 2.2, z], [sd * 0.4, 0, z + 0.4], 1.0, "#ffc870", 0.25); }
  }
  return { glows, lugares: { meio: add(o, [0, 0, -1]), porta: add(o, [0, 0, -13]), lado: add(o, [-0.9, 0, -2.6]) },
    cameras: { corredor: { pos: add(o, [0, 1.5, 3.5]), look: add(o, [0, 1.3, -14]), fov: 50 }, fundo: { pos: add(o, [0.4, 1.3, -12]), look: add(o, [0, 1.3, 0]), fov: 50 } } };
};

/** porta sozinha no meio de um gramado, com hera, caminho de terra e cúmulos gigantes (esperança, recomeço) */
export const portaNuvens = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 16, -50, 120, 50), brilho("cn|ceudia", ceuDia(), 1.0));
  nuvemGrande(b, o, 0, 11, -40, 34, 7); nuvemGrande(b, o, -18, 8, -44, 24, 8); nuvemGrande(b, o, 20, 7, -46, 22, 9);
  b.add(chao(o, 0, -10, 80, 60), m("cn|gramaporta", { map: chaoTex("#7ac050", "#5aa040", ["#ffe0f0", "#ffffff", "#ffe060", "#a8c8ff"], 65) }));
  for (let k = 0; k < 9; k++) b.add(new THREE.CircleGeometry(0.35 + sorte(k) * 0.15, 12).scale(1.4, 1, 1).rotateX(-Math.PI / 2).translate(o[0] + (sorte(k + 3) - 0.5) * 0.4, o[1] + 0.01, o[2] + 3 - k * 0.8), m("cn|terra", { color: "#d8c898" }));
  const batente = m("cn|batente", { color: "#e8f0f0" }), folha = m("cn|folhaporta", { color: "#d0e0e4" });
  b.add(box(o, -0.75, 0, -4.1, -0.62, 2.5, -3.9), batente); b.add(box(o, 0.62, 0, -4.1, 0.75, 2.5, -3.9), batente); b.add(box(o, -0.75, 2.4, -4.1, 0.75, 2.55, -3.9), batente);
  b.add(box(o, -0.62, 0, -4.04, 0.62, 2.4, -3.96), folha);
  for (const [y0, y1] of [[0.2, 1.0], [1.3, 2.2]]) for (const sd of [-1, 1]) b.add(box(o, sd * 0.3 - 0.22, y0, -3.95, sd * 0.3 + 0.22, y1, -3.92), m("cn|almofada", { color: "#c0d4da" }));
  b.add(new THREE.SphereGeometry(0.05, 8, 6).translate(o[0] + 0.48, o[1] + 1.15, o[2] - 3.9), m("cn|macaneta", { color: "#d8b040" }));
  const hera = folhagem("hera", copaTex(["#8ad060", "#4a9a40", "#2a6a30"], 66, false));
  for (const [x, y, s] of [[-0.7, 1.6, 1.2], [0.7, 0.8, 1.1], [0.2, 2.5, 0.9], [-0.75, 0.4, 0.8]] as [number, number, number][]) b.add(placa(o, x, y, -3.85, s, s * 1.2), hera);
  return { glows: [{ pos: add(o, [0, 1.3, -3.7]), s: 3.5, col: "rgba(255,250,230,0.35)" }], movem: [{ tipo: "nuvem", pos: add(o, [-30, 18, -48]), s: 16, vel: 0.6, tex: nuvemTex("#ffffff", "#b8c4e8", 10) }, { tipo: "flocos", min: add(o, [-4, 0.2, -6]), max: add(o, [4, 3, 2]), n: 30, cor: "#ffffff", tam: 0.06, vel: 0.2, sobe: true }],
    lugares: { caminho: add(o, [0.3, 0, -1.2]), porta: add(o, [0, 0, -3.4]), lado: add(o, [-1.4, 0, -2.6]) },
    cameras: { frente: { pos: add(o, [0.2, 1.4, 6]), look: add(o, [0, 3.5, -10]), fov: 54 }, baixo: { pos: add(o, [0.6, 0.4, 2.5]), look: add(o, [0, 2.0, -4]), fov: 50 } } };
};

/** quarto gamer de dia: mesa com PC brilhando, monitor, cadeira, cama com gato de pelúcia, janelão com cidade */
export const quartoGamer = (b: Add, m: Mat, o: V3): Montado => {
  b.add(chao(o, 0, 0, 7, 7), m("cn|gamchao", { map: tabuas("gamer", "#b07a4a") }));
  const parede = m("cn|gampar", { color: "#e8e0d4" });
  b.add(box(o, -3.5, 0, -3.1, 3.5, 3.2, -2.9), parede); b.add(box(o, -3.6, 0, -3, -3.4, 3.2, 3), parede);
  b.add(placa(o, 0.6, 1.9, -2.88, 2.6, 1.7), brilho("cn|janelagam", janelaTex("dia"), 1.1));
  b.add(box(o, -0.75, 1.0, -2.86, 1.95, 1.05, -2.8), m("cn|parapeito", { color: "#f4f0e8" }));
  for (const x of [-0.9, 2.1]) b.add(box(o, x - 0.18, 0.5, -2.85, x + 0.18, 3.0, -2.78), m("cn|cortina", { color: "#f4f4f0" }));
  const mesa = m("cn|mesagam", { color: "#6a4a30" }), preto = m("cn|pcpreto", { color: "#1e1e24" });
  b.add(box(o, -3.3, 0.74, -2.6, -1.0, 0.8, -1.6), mesa); for (const x of [-3.2, -1.1]) b.add(box(o, x - 0.04, 0, -2.5, x + 0.04, 0.74, -1.7), mesa);
  b.add(box(o, -2.7, 0.8, -2.5, -1.7, 1.42, -2.42), preto); b.add(placa(o, -2.2, 1.11, -2.41, 0.94, 0.56), brilho("cn|monitor", tex("monitor", 128, 80, (g) => { const gr = g.createLinearGradient(0, 0, 128, 80); gr.addColorStop(0, "#3a6ae8"); gr.addColorStop(1, "#8a3ae8"); g.fillStyle = gr; g.fillRect(0, 0, 128, 80); g.fillStyle = "#ffd84a"; g.fillRect(20, 50, 16, 16); g.fillStyle = "#4ac88a"; g.fillRect(0, 66, 128, 14); }), 1.3));
  b.add(box(o, -3.25, 0.8, -2.4, -2.85, 1.6, -1.9), preto); b.add(placa(o, -3.05, 1.2, -1.89, 0.36, 0.7), brilho("cn|rgb", tex("rgb", 32, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#ff4ad8"); gr.addColorStop(0.5, "#4ad8ff"); gr.addColorStop(1, "#8a4aff"); g.fillStyle = gr; g.fillRect(0, 0, 32, 64); g.fillStyle = "#1e1e24"; for (const y of [8, 30, 52]) { g.beginPath(); g.arc(16, y, 7, 0, 7); g.fill(); } }), 1.6));
  b.add(box(o, -2.4, 0.8, -2.0, -1.6, 0.83, -1.75), preto);
  b.add(box(o, -2.4, 0.45, -1.3, -1.8, 0.55, -0.7), preto); b.add(box(o, -2.4, 0.55, -0.75, -1.8, 1.4, -0.65), preto); b.add(cyl(o, -2.1, 0, -1.0, 0.04, 0.04, 0.45, 6), preto);
  b.add(box(o, 1.4, 0, -2.85, 3.3, 0.55, 0), m("cn|camagam", { color: "#f2f2f0" })); b.add(box(o, 1.4, 0.55, -2.85, 3.3, 0.62, -0.3), m("cn|edredom", { color: "#8ab0d8" }));
  b.add(box(o, 1.5, 0.62, -2.8, 2.4, 0.82, -2.3), m("cn|travesseiro", { color: "#ffffff" }));
  b.add(new THREE.SphereGeometry(0.22, 12, 8).scale(1.3, 0.8, 1).translate(o[0] + 2.8, o[1] + 0.78, o[2] - 1.2), m("cn|gatopel", { color: "#a8a0a0" }));
  b.add(box(o, -3.38, 1.8, -1.0, -3.0, 1.84, 1.0), mesa); for (let k = 0; k < 7; k++) b.add(box(o, -3.36, 1.84, -0.9 + k * 0.26, -3.12, 2.1 + sorte(k) * 0.15, -0.72 + k * 0.26), m("cn|livro" + (k % 4), { color: ["#c84a3a", "#3a6ab8", "#e0b040", "#4a8a5a"][k % 4] }));
  b.add(placa(o, -1.8, 2.3, -2.88, 0.7, 0.95), m("cn|postergam", { map: (() => { const t = tex("postgam", 96, 128, (g) => { g.fillStyle = "#2a3a5a"; g.fillRect(0, 0, 96, 128); g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(48, 52, 26, 0, 7); g.fill(); g.fillStyle = "#e8e8e8"; g.fillRect(14, 96, 68, 8); }); return t; })() }));
  raioDeLuz(b, o, [0.6, 2.4, -2.9], [0.2, 0, 0.4], 2.2, "#fff4d8", 0.25);
  return { glows: [{ pos: add(o, [0.6, 1.9, -2.6]), s: 4, col: "rgba(255,248,230,0.45)" }, { pos: add(o, [-2.2, 1.1, -2.2]), s: 1.6, col: "rgba(140,120,255,0.5)" }, { pos: add(o, [-3.0, 1.2, -1.7]), s: 1.2, col: "rgba(255,80,220,0.5)" }],
    lugares: { cadeira: add(o, [-2.1, 0.55, -1.0]), cama: add(o, [2.2, 0.62, -1.4]), meio: add(o, [0.2, 0, 0.2]) },
    cameras: { quarto: { pos: add(o, [0.6, 1.6, 4.2]), look: add(o, [-0.2, 1.2, -2]), fov: 54 }, mesa: { pos: add(o, [-0.5, 1.3, 0.8]), look: add(o, [-2.2, 1.0, -1.8]), fov: 46 } } };
};

/** loja de conveniência à noite: corredores de prateleira, geladeiras brilhando, lâmpadas tubulares, piso xadrez,
 *  vitrine escura (nos games: vultos lá fora) */
export const lojaConveniencia = (b: Add, m: Mat, o: V3, vultos = false): Montado => {
  b.add(chao(o, 0, -3, 8, 10), m("cn|lojachao", { map: xadrezTex("loja", "#d8d4c8", "#a8a498") }));
  const parede = m("cn|lojapar", { color: "#e8e4d8" });
  b.add(box(o, -4, 0, -8.1, 4, 3.2, -7.9), parede); b.add(box(o, -4.1, 0, -8, -3.9, 3.2, 2), parede);
  b.add(box(o, -4, 3.2, -8, 4, 3.3, 2), m("cn|lojateto", { color: "#c8c4b8" }));
  b.add(placa(o, 3.95, 1.7, -3, 10, 2.6, -Math.PI / 2), brilho("cn|vitrinenoite", janelaTex("cidade"), 0.6));
  const prat = (x: number, z0: number, z1: number) => { b.add(box(o, x - 0.4, 0, z0, x + 0.4, 1.7, z1), m("cn|pratcorpo", { color: "#9a9aa4" })); for (const sd of [-1, 1]) b.add(placa(o, x + sd * 0.41, 0.85, (z0 + z1) / 2, Math.abs(z1 - z0), 1.6, sd * Math.PI / 2), m("cn|prat" + (Math.round(x) & 3), { map: prateleiraTex(Math.round(x * 3) & 7) })); };
  prat(-1.6, -6.5, -1.5); prat(1.2, -6.5, -1.5);
  for (let k = 0; k < 4; k++) { b.add(box(o, -3.0 + k * 1.5, 0, -7.9, -1.6 + k * 1.5, 2.2, -7.3), m("cn|geladeira", { color: "#3a3a44" })); b.add(placa(o, -2.3 + k * 1.5, 1.1, -7.29, 1.3, 2.0), brilho("cn|geladvid", prateleiraTex(20 + k), 1.3)); }
  const glows: Glow[] = [];
  for (let z = 1; z > -7; z -= 2.6) for (const x of [-1.6, 1.6]) { b.add(box(o, x - 0.9, 3.12, z - 0.08, x + 0.9, 3.18, z + 0.08), brilho("cn|tubo", [2.4, 2.5, 2.4])); glows.push({ pos: add(o, [x, 3.0, z]), s: 1.6, col: "rgba(230,255,240,0.45)" }); }
  glows.push({ pos: add(o, [0, 1.2, -7.0]), s: 5, col: "rgba(200,240,255,0.3)" });
  b.add(box(o, 2.4, 0, -1, 3.6, 1.0, 1.4), m("cn|caixa", { color: "#b84a3a" }));
  const movem: Movel[] = vultos ? [0, 1, 2].map((k) => ({ tipo: "pessoa" as const, de: add(o, [5.5, 0, -8 + k * 0.6]), para: add(o, [5.5, 0, 4]), vel: 0.35, fase: k * 0.3, roupa: 900 + k, vulto: true })) : [];
  return { glows, movem,
    lugares: { corredor: add(o, [-0.2, 0, -2.4]), geladeira: add(o, [-0.8, 0, -6.6]), caixa: add(o, [1.9, 0, 0.2]) },
    cameras: { corredor: { pos: add(o, [-0.1, 1.5, 3.5]), look: add(o, [-0.2, 1.2, -6]), fov: 52 }, lado: { pos: add(o, [2.6, 1.4, 1.6]), look: add(o, [-0.6, 1.1, -3]), fov: 48 } } };
};

/** abrigo dentro de um ônibus/trailer (games de sobrevivência): banco, lampião aceso, latas, mochila, para-brisa com
 *  o anoitecer e vultos andando lá fora */
export const abrigoOnibus = (b: Add, m: Mat, o: V3): Montado => {
  const parede = m("cn|onipar", { color: "#5a4a3a" }), metal = m("cn|onimetal", { color: "#4a4a4e" });
  b.add(chao(o, 0, -3, 2.6, 9), m("cn|onichao", { color: "#3a3430" }));
  for (const sd of [-1, 1]) { b.add(box(o, sd * 1.3 - 0.06, 0, -7.5, sd * 1.3 + 0.06, 0.9, 1.5), parede); b.add(box(o, sd * 1.3 - 0.06, 1.8, -7.5, sd * 1.3 + 0.06, 2.4, 1.5), parede); b.add(placa(o, sd * 1.29, 1.35, -3, 9, 0.9, -sd * Math.PI / 2), brilho("cn|onijan", ceuTex("#2a3048", "#c87a4a", "#ffb070", "rgba(80,60,60,0.3)", 67), 0.8)); }
  b.add(box(o, -1.3, 2.4, -7.5, 1.3, 2.5, 1.5), parede);
  b.add(placa(o, 0, 1.4, -7.45, 2.5, 1.1), brilho("cn|parabrisa", ceuTex("#2a3048", "#c87a4a", "#ffb070", "rgba(80,60,60,0.3)", 67), 0.85));
  b.add(box(o, -1.3, 0, -7.5, 1.3, 0.85, -6.9), m("cn|painel", { color: "#2a2a2e" }));
  b.add(box(o, -1.25, 0, -3, -0.55, 0.45, 0.8), m("cn|oniassento", { color: "#6a3a2a" })); b.add(box(o, -1.25, 0.45, -3, -1.1, 0.95, 0.8), m("cn|oniassento", { color: "#6a3a2a" }));
  b.add(box(o, 0.3, 0, -1.6, 1.2, 0.7, -0.8), metal);
  for (let k = 0; k < 7; k++) b.add(cyl(o, 0.4 + (k % 4) * 0.22, 0.7, -1.4 + Math.floor(k / 4) * 0.3, 0.07, 0.07, 0.16, 10), m("cn|lata" + (k % 3), { color: ["#b8a080", "#c84a3a", "#7a8a5a"][k % 3] }));
  b.add(new THREE.SphereGeometry(0.3, 10, 8).scale(1, 1.2, 0.7).translate(o[0] + 0.8, o[1] + 0.3, o[2] + 0.4), m("cn|mochila", { color: "#4a5a3a" }));
  b.add(cyl(o, 0.75, 0.7, -1.0, 0.07, 0.07, 0.04, 8), metal); b.add(cyl(o, 0.75, 0.74, -1.0, 0.06, 0.06, 0.16, 8), brilho("cn|lampiao", [2.6, 1.8, 0.9]));
  const glows: Glow[] = [{ pos: add(o, [0.75, 0.85, -1.0]), s: 3.2, col: "rgba(255,180,90,0.75)" }, { pos: add(o, [0, 1.4, -7.2]), s: 3, col: "rgba(255,150,90,0.3)" }];
  const movem: Movel[] = [0, 1, 2, 3].map((k) => ({ tipo: "pessoa" as const, de: add(o, [-6 + k * 0.8, 0, -14 - k]), para: add(o, [6, 0, -14 - k]), vel: 0.3, fase: k * 0.27, roupa: 950 + k, vulto: true }));
  return { glows, movem,
    lugares: { banco: add(o, [-0.9, 0.45, -1.0]), chao: add(o, [0.1, 0, 0.4]), frente: add(o, [0, 0, -5.5]) },
    cameras: { dentro: { pos: add(o, [0.3, 1.3, 1.8]), look: add(o, [-0.3, 1.0, -6]), fov: 56 }, lampiao: { pos: add(o, [0.9, 1.0, 0.6]), look: add(o, [-0.9, 0.9, -1.4]), fov: 46 } } };
};

/** campo no pôr do sol: sol enorme no horizonte, faixa de árvores escuras, capim alto no primeiro plano */
export const campoPorDoSol = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 12, -50, 140, 44), brilho("cn|ceupordosol", tex("ceupds", 512, 512, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#3a3a7a"); gr.addColorStop(0.45, "#e86a4a"); gr.addColorStop(0.75, "#ffb050"); gr.addColorStop(1, "#ffd890"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    const s = g.createRadialGradient(256, 430, 10, 256, 430, 200); s.addColorStop(0, "#fff8e0"); s.addColorStop(0.18, "#fff0c0"); s.addColorStop(0.2, "rgba(255,200,120,0.6)"); s.addColorStop(1, "rgba(255,160,90,0)"); g.fillStyle = s; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(${120 + r() * 60},${50 + r() * 30},${80 + r() * 40},0.75)`; const y = 80 + r() * 260; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(r() * 512, y + r() * 20, 40 + r() * 60, 8 + r() * 8, 0, 0, 7); g.fill(); } }
  }), 1.0));
  b.add(chao(o, 0, -10, 80, 60), m("cn|capim", { map: chaoTex("#3a4a28", "#2a3a1e", [], 68) }));
  for (let i = 0; i < 40; i++) b.add(new THREE.SphereGeometry(1.2 + sorte(i) * 1.5, 10, 6).scale(1, 0.7, 1).translate(o[0] + (i - 20) * 2.2, o[1] + 0.6, o[2] - 30 - sorte(i + 1) * 3), m("cn|arvescura", { color: "#1e1a24" }));
  const capim = recorte("capim", tex("capimfr", 512, 128, (g, r) => { for (let i = 0; i < 260; i++) { const x = r() * 512, h = 50 + r() * 76; g.strokeStyle = r() < 0.5 ? "#2a3a1e" : "#4a5a2a"; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + (r() - 0.5) * 20, 128 - h / 2, x + (r() - 0.5) * 30, 128 - h); g.stroke(); } g.strokeStyle = "rgba(255,190,110,0.8)"; g.lineWidth = 1.5; for (let i = 0; i < 80; i++) { const x = r() * 512; g.beginPath(); g.moveTo(x, 70 + r() * 40); g.lineTo(x + 3, 30 + r() * 30); g.stroke(); } }), 0.9);
  for (let k = 0; k < 5; k++) b.add(placa(o, (sorte(k) - 0.5) * 4, 0.55, 2.4 - k * 2.5, 12, 1.1), capim);
  return { glows: [{ pos: add(o, [0, 3.5, -45]), s: 26, col: "rgba(255,200,120,0.4)" }], movem: [{ tipo: "flocos", min: add(o, [-4, 0.2, -6]), max: add(o, [4, 2.5, 3]), n: 40, cor: "#ffd890", tam: 0.06, vel: 0.15, sobe: true }],
    lugares: { campo: add(o, [0.2, 0, 0]), longe: add(o, [-1, 0, -6]) },
    cameras: { campo: { pos: add(o, [0.3, 1.2, 6]), look: add(o, [0, 2.2, -20]), fov: 50 }, baixo: { pos: add(o, [0.2, 0.4, 4]), look: add(o, [0, 1.6, -10]), fov: 54 } } };
};

/** trilho de trem na névoa: poste de madeira com fios, capim, figura solitária (saudade, despedida) */
export const trilhoNevoa = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 12, -40, 120, 44), brilho("cn|ceutrilho", ceuTex("#3a4a52", "#7a8a8a", "#c8d0cc", "rgba(180,190,190,0.4)", 69), 1.0));
  b.add(chao(o, 0, -10, 60, 60), m("cn|capimnev", { map: chaoTex("#3a4a44", "#2e3e38", [], 70) }));
  const trilho = m("cn|trilho", { color: "#4a4a50" }), dormente = m("cn|dormente", { color: "#3a3028" });
  for (let z = 6; z > -40; z -= 0.6) b.add(box(o, z * 0 + 3 - 1.1, 0, z - 0.12, 3 + 1.1, 0.08, z + 0.12), dormente);
  for (const dx of [-0.7, 0.7]) b.add(box(o, 3 + dx - 0.04, 0.08, -40, 3 + dx + 0.04, 0.16, 6), trilho);
  const pm = m("cn|postemad", { color: "#3a3030" }), topos: V3[] = [];
  for (let k = 0; k < 6; k++) { const z = 2 - k * 9; b.add(cyl(o, 0.4, 0, z, 0.1, 0.08, 7, 6), pm); b.add(box(o, -0.4, 6.4, z - 0.05, 1.2, 6.5, z + 0.05), pm); topos.push([0.4, 6.4, z]); }
  for (let k = 0; k + 1 < topos.length; k++) for (const dx of [-0.7, 0, 0.7]) fio(b, m, o, [topos[k][0] + dx, 6.5, topos[k][2]], [topos[k + 1][0] + dx, 6.5, topos[k + 1][2]], 0.6);
  const nev = tex("nevoa", 256, 64, (g) => { const gr = g.createRadialGradient(128, 32, 4, 128, 32, 128); gr.addColorStop(0, "rgba(220,224,228,0.85)"); gr.addColorStop(1, "rgba(220,224,228,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); });
  for (let i = 0; i < 5; i++) b.add(placa(o, (i - 2) * 14, 1.4 + i * 0.4, -8 - i * 6, 30, 4), recorte("nevoa" + i, nev));
  return { glows: [], movem: [{ tipo: "pessoa", de: add(o, [-1.6, 0, -9]), para: add(o, [2.2, 0, -9.4]), vel: 0.25, roupa: 980 }],
    lugares: { trilho: add(o, [2.8, 0.16, -1]), beira: add(o, [1.2, 0, 0.4]) },
    cameras: { trilho: { pos: add(o, [1.6, 1.4, 6]), look: add(o, [1.4, 2.0, -12]), fov: 48 }, lado: { pos: add(o, [-3, 1.2, 1]), look: add(o, [2, 1.2, -4]), fov: 46 } } };
};

export const LUZ_CIDADE: typeof LUZ_CENARIO = {
  cruzamento: { cor: "#a0b0ff", forca: 0.3, ceu: "#a8b8e8", chao: "#1a1a28", intensidade: 0.9, rim: "#ffe0b0" },
  ruaNoite: { cor: "#8aa0e8", forca: 0.35, ceu: "#a0b4f0", chao: "#141830", intensidade: 0.85, rim: "#d8ecff" },
  ruaChuva: { cor: "#b0b8d0", forca: 0.3, ceu: "#c0c8d8", chao: "#22242e", intensidade: 0.9, rim: "#ffb0a0" },
  cerejeira: { cor: "#a8a0f0", forca: 0.35, ceu: "#b8b0ff", chao: "#1a1a3a", intensidade: 0.85, rim: "#ffc8e0" },
  cabanaNeve: { cor: "#a8b4e8", forca: 0.35, ceu: "#c8d0f0", chao: "#4a5070", intensidade: 0.9, rim: "#ffc880" },
  vilaOutono: { cor: "#fff0d8", forca: 0.12, ceu: "#d8e8ff", chao: "#8a6a3a", intensidade: 1.6, rim: "#fff4d0" },
  vilaNevoa: { cor: "#ffe8d8", forca: 0.2, ceu: "#e8e0e8", chao: "#4a5a4a", intensidade: 1.3 },
  corredorAzul: { cor: "#90a8ff", forca: 0.35, ceu: "#b0c0ff", chao: "#1a2040", intensidade: 0.9, rim: "#ffc070" },
  portaNuvens: { cor: "#ffffff", forca: 0.05, ceu: "#c8e8ff", chao: "#5a9a40", intensidade: 1.7, rim: "#fffbe8" },
  quartoGamer: { cor: "#fff4e0", forca: 0.12, ceu: "#fff8ec", chao: "#a88a6a", intensidade: 1.5, rim: "#c8a8ff" },
  lojaConveniencia: { cor: "#e0fff0", forca: 0.15, ceu: "#f0fff8", chao: "#8a8a80", intensidade: 1.4, rim: "#a8e0ff" },
  abrigoOnibus: { cor: "#ffb070", forca: 0.4, ceu: "#d0a080", chao: "#1a1410", intensidade: 0.75, rim: "#ffb070" },
  campoPorDoSol: { cor: "#ff9a60", forca: 0.45, ceu: "#ffb080", chao: "#2a1a18", intensidade: 1.0, rim: "#ffd080" },
  trilhoNevoa: { cor: "#a8b4b4", forca: 0.35, ceu: "#c0c8c8", chao: "#3a4440", intensidade: 1.1 },
};
export const CENARIOS_CIDADE = { cruzamento, ruaNoite, ruaChuva, cerejeira, cabanaNeve, vilaOutono, vilaNevoa, corredorAzul, portaNuvens, quartoGamer, lojaConveniencia, abrigoOnibus, campoPorDoSol, trilhoNevoa };
/** TODOS os cenários (kitcenarios + kitcidade + kitvida + kitepocas) e a luz de cada um: use estes nos vídeos */
export const TODOS_CENARIOS = { ...CENARIOS, ...CENARIOS_CIDADE, ...CENARIOS_VIDA, ...CENARIOS_EPOCAS, ...CENARIOS_SOMBRIO };
export const LUZ_TODOS = { ...LUZ_CENARIO, ...LUZ_CIDADE, ...LUZ_VIDA, ...LUZ_EPOCAS, ...LUZ_SOMBRIO };

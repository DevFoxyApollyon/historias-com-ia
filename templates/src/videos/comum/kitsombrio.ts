// Cenários SOMBRIOS para músicas pesadas/tristes (usuário, 09/12/2026: "mais para outros estilos de música, tipo mais
// sombrio"): cemiterio (lua cheia, lápides, cerca de ferro, mausoléu), beco (chuva, lâmpada falhando, neon quebrado),
// florestaMorta (árvores secas, lua vermelha, fogo-fátuo), casaAbandonada (papel de parede rasgado, móveis cobertos,
// luar pela janela quebrada, vela), quartoEscuro (só a TV com chiado e a chuva na janela, 03:00) e palcoRock (palco
// escuro, holofotes vermelhos, fumaça, plateia em silhueta). Paleta: fria e dessaturada + UMA cor forte (vermelho/laranja)
// numa luz prática. Mesmas regras do kitcenarios.ts (props centrados: no 9:16 só ~±2,8 m aparecem a 10 m).
import * as THREE from "three";
import { Add, Mat, V3, Montado, Glow, brilho, tex, recorte, ceuTex, chaoTex, box, cyl, placa, chao, add, sorte, tabuas, raioDeLuz, neonTex, LUZ_CENARIO } from "./kitcenarios";

// ---------------- texturas ----------------
const tijoloTex = (key: string, base: string, junta: string, rx: number, ry: number) => tex(`tijS|${key}`, 256, 256, (g, r) => {
  g.fillStyle = junta; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) {
    const X = x * 60 + (y % 2) * 30, Y = y * 16;
    g.fillStyle = base; g.fillRect(X + 2, Y + 2, 56, 12);
    g.fillStyle = `rgba(0,0,0,${r() * 0.3})`; g.fillRect(X + 2, Y + 2, 56, 12);
  }
  for (let i = 0; i < 6; i++) { const x = r() * 256; const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(0,0,0,0.35)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x, 0, 6 + r() * 14, 256); } // escorrido
}, rx, ry);
const pedraLapide = () => tex("lapS", 128, 128, (g, r) => {
  g.fillStyle = "#77757f"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * 0.12})`; g.fillRect(r() * 128, r() * 128, 3, 3); }
  g.fillStyle = "rgba(70,100,60,0.45)"; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(r() * 128, 100 + r() * 28, 3 + r() * 6, 0, 7); g.fill(); } // musgo no pé
  g.fillStyle = "rgba(30,28,36,0.7)"; for (let k = 0; k < 4; k++) g.fillRect(34, 36 + k * 14, 60 - k * 8, 4); // inscrição
});
/** papel de parede velho: listras desbotadas, manchas de umidade e pedaços rasgados mostrando o reboco */
const papelTex = () => tex("papelS", 256, 256, (g, r) => {
  g.fillStyle = "#5a5468"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "#4a4458"; g.fillRect(x, 0, 12, 256); g.fillStyle = "rgba(200,190,170,0.18)"; for (let y = 10; y < 256; y += 32) { g.beginPath(); g.arc(x + 22, y, 4, 0, 7); g.fill(); } }
  for (let i = 0; i < 5; i++) { const x = r() * 256, y = r() * 256, rr = 20 + r() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, "rgba(40,36,30,0.5)"); gr.addColorStop(1, "rgba(40,36,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  for (let i = 0; i < 3; i++) { // rasgo
    const x = r() * 220, y = r() * 200; g.fillStyle = "#8a8070"; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k * 0.7) * (20 + r() * 18), y + Math.sin(k * 0.7) * (24 + r() * 20)); g.closePath(); g.fill();
    g.strokeStyle = "#2a2630"; g.lineWidth = 2; g.stroke();
  }
}, 3, 1);
const estaticaTex = () => tex("estatS", 128, 96, (g, r) => {
  for (let y = 0; y < 96; y += 2) for (let x = 0; x < 128; x += 2) { const v = 120 + r() * 135; g.fillStyle = `rgb(${v * 0.85},${v * 0.92},${v})`; g.fillRect(x, y, 2, 2); }
  g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, 40, 128, 6);
});
const relogioTex = (hora: string, cor: string) => tex(`relS|${hora}|${cor}`, 128, 56, (g) => {
  g.fillStyle = "#0a0a0e"; g.fillRect(0, 0, 128, 56); g.fillStyle = cor; g.font = "bold 40px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(hora, 64, 30);
});
/** plateia em silhueta: cabeças e braços levantados (chifrinho), preto chapado com borda de luz vermelha */
const plateiaTex = () => tex("platS", 1024, 256, (g, r) => {
  g.fillStyle = "#06060a";
  for (let i = 0; i < 26; i++) {
    const x = i * 40 + r() * 20, h = 120 + r() * 60;
    g.beginPath(); g.arc(x, 256 - h, 22, 0, 7); g.fill(); g.fillRect(x - 30, 256 - h + 14, 60, h);
    if (r() < 0.5) { const s = r() < 0.5 ? -1 : 1; g.save(); g.translate(x + s * 22, 256 - h + 20); g.rotate(s * 0.35); g.fillRect(-7, -110, 14, 110); g.beginPath(); g.arc(0, -112, 10, 0, 7); g.fill(); g.restore(); }
  }
  g.globalCompositeOperation = "source-atop"; const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,70,110,0.7)"); gr.addColorStop(0.2, "rgba(90,20,50,0.3)"); gr.addColorStop(0.45, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
});
const fundoBandaTex = () => tex("bandaS", 512, 256, (g) => {
  g.fillStyle = "#120a14"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#5a1a2a"; g.lineWidth = 14; g.beginPath(); g.moveTo(180, 30); g.lineTo(290, 120); g.lineTo(230, 130); g.lineTo(330, 230); g.lineTo(200, 140); g.lineTo(260, 130); g.closePath(); g.stroke(); // raio
  g.strokeStyle = "#2a1a2a"; g.lineWidth = 3; for (let x = 0; x < 512; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
});
const chamaTex = () => tex("chamaS", 64, 128, (g) => {
  const gota = (s: number, c0: string, c1: string) => { const gr = g.createLinearGradient(0, 128 - 120 * s, 0, 124); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr;
    g.beginPath(); g.moveTo(32, 128 - 120 * s); g.quadraticCurveTo(32 + 30 * s, 80, 32, 124); g.quadraticCurveTo(32 - 30 * s, 80, 32, 128 - 120 * s); g.fill(); };
  gota(1, "#ff6a1e", "#ffb040"); gota(0.6, "#ffd060", "#fff0b0"); gota(0.28, "#fffbe8", "#ffffff");
});

// ---------------- peças ----------------
/** árvore seca: tronco torto e galhos em 2 níveis, sem folha */
const arvoreSeca = (b: Add, m: Mat, o: V3, x: number, z: number, h = 4.5, seed = 1, cor = "#1e1a20") => {
  const mt = m("sb|seca" + cor, { color: cor });
  const galho = (px: number, py: number, pz: number, comp: number, esp: number, ang: number, rotY: number, nivel: number) => {
    const g = new THREE.CylinderGeometry(esp * 0.45, esp, comp, 6).translate(0, comp / 2, 0).rotateZ(ang).rotateY(rotY).translate(o[0] + px, o[1] + py, o[2] + pz);
    b.add(g, mt);
    if (nivel > 0) {
      const tip = new THREE.Vector3(0, comp, 0).applyEuler(new THREE.Euler(0, 0, ang)).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      for (let k = 0; k < 2; k++) galho(px + tip.x, py + tip.y, pz + tip.z, comp * 0.6, esp * 0.5, ang + (k ? 0.6 : -0.6) * (0.7 + sorte(seed + k * 3 + nivel)), rotY + (sorte(seed * 5 + k) - 0.5), nivel - 1);
    }
  };
  b.add(cyl(o, x, 0, z, 0.22 * h / 4.5, 0.12 * h / 4.5, h * 0.55, 8), mt);
  for (let i = 0; i < 4; i++) galho(x, h * (0.4 + 0.08 * i), z, h * 0.32, 0.07 * h / 4.5, (i % 2 ? 0.75 : -0.75) + (sorte(seed + i) - 0.5) * 0.4, sorte(seed * 3 + i) * Math.PI * 2, 2);
};
const lapide = (b: Add, m: Mat, o: V3, x: number, z: number, k: number) => {
  const pm = m("sb|lapide", { map: pedraLapide() }), tipo = k % 3, incl = (sorte(k * 7) - 0.5) * 0.16;
  if (tipo === 0) { // arredondada
    b.add(new THREE.BoxGeometry(0.62, 0.7, 0.16).translate(0, 0.35, 0).rotateZ(incl).translate(o[0] + x, o[1], o[2] + z), pm);
    b.add(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0.7, 0).rotateZ(incl).translate(o[0] + x, o[1], o[2] + z), pm);
  } else if (tipo === 1) { // cruz
    b.add(new THREE.BoxGeometry(0.14, 1.05, 0.12).translate(0, 0.52, 0).rotateZ(incl).translate(o[0] + x, o[1], o[2] + z), pm);
    b.add(new THREE.BoxGeometry(0.56, 0.13, 0.12).translate(0, 0.78, 0).rotateZ(incl).translate(o[0] + x, o[1], o[2] + z), pm);
  } else b.add(new THREE.BoxGeometry(0.5, 0.95, 0.18).translate(0, 0.47, 0).rotateZ(incl).rotateX(-0.1).translate(o[0] + x, o[1], o[2] + z), pm); // reta, tombando
  b.add(box(o, x - 0.42, 0, z + 0.1, x + 0.42, 0.06, z + 1.2), m("sb|cova", { color: "#2a2a26" }));
};
const cercaFerro = (b: Add, m: Mat, o: V3, x0: number, x1: number, z: number, h = 1.6) => {
  const fm = m("sb|ferro", { color: "#16141a" });
  for (let x = x0; x <= x1 + 1e-6; x += 0.22) {
    b.add(box(o, x - 0.02, 0, z - 0.02, x + 0.02, h, z + 0.02), fm);
    b.add(new THREE.ConeGeometry(0.045, 0.14, 4).translate(o[0] + x, o[1] + h + 0.07, o[2] + z), fm);
  }
  for (const y of [0.25, h - 0.2]) b.add(box(o, x0, y - 0.025, z - 0.03, x1, y + 0.025, z + 0.03), fm);
};
/** lampião num poste baixo; devolve o ponto da luz */
const lampiao = (b: Add, m: Mat, o: V3, x: number, z: number, h = 1.9, cor: [number, number, number] = [2.6, 2.0, 1.2]): V3 => {
  const fm = m("sb|ferro", { color: "#16141a" });
  b.add(cyl(o, x, 0, z, 0.05, 0.04, h, 6), fm);
  b.add(box(o, x - 0.13, h, z - 0.13, x + 0.13, h + 0.3, z + 0.13), brilho("sb|vidroLamp" + cor.join(), cor));
  b.add(new THREE.ConeGeometry(0.22, 0.16, 4).rotateY(Math.PI / 4).translate(o[0] + x, o[1] + h + 0.38, o[2] + z), fm);
  return add(o, [x, h + 0.15, z]);
};
const vela = (b: Add, m: Mat, o: V3, x: number, y: number, z: number): V3 => {
  b.add(cyl(o, x, y, z, 0.05, 0.05, 0.22, 10), m("sb|cera", { color: "#e8e0c8" }));
  const ch = recorte("sb|chama", chamaTex(), 2.2);
  for (const ry of [0, Math.PI / 2]) b.add(placa(o, x, y + 0.3, z, 0.08, 0.16, ry), ch);
  return add(o, [x, y + 0.3, z]);
};
const ceuEscuro = (b: Add, o: V3, topo: string, base: string, lua: string, nuvem: string, seed: number, z = -45) =>
  b.add(placa(o, 0, 18, z, 110, 50), brilho("sb|ceu" + seed, ceuTex(topo, base, lua, nuvem, seed, 160), 1.0));
const fumaca = (min: V3, max: V3, cor = "#8a8a9a", n = 24) => ({ tipo: "flocos" as const, min, max, n, cor, tam: 0.22, vel: 0.12, sobe: true });

// ---------------- cemitério ----------------
/** cemitério sob lua cheia: caminho no meio, lápides dos dois lados (uma com flores = a da história), cerca de ferro
 *  com portão, mausoléu, árvores secas, lampião aceso e folhas secas caindo */
export const cemiterio = (b: Add, m: Mat, o: V3): Montado => {
  ceuEscuro(b, o, "#070a18", "#2a3258", "#e8ecff", "rgba(60,70,110,0.45)", 31);
  b.add(chao(o, 0, -10, 60, 60), m("sb|chaoCem", { map: chaoTex("#1e2620", "#2e3a2c", ["#3a3022", "#2a2a22"], 31) }));
  b.add(box(o, -0.75, 0, -16, 0.75, 0.02, 4), m("sb|caminho", { map: chaoTex("#3a3a40", "#2a2a30", [], 32) }));
  let k = 0;
  for (const z of [-3.2, -6.0, -8.8, -11.6]) for (const x of [-1.6, -2.9, -4.2, 1.8, 3.1, 4.4]) { if (!(x === 1.8 && z === -6.0)) lapide(b, m, o, x + (sorte(k) - 0.5) * 0.3, z, k); k++; }
  // a lápide da história: limpa, com flores vermelhas na frente
  lapide(b, m, o, 1.8, -6.0, 0);
  for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.06, 6, 5).translate(o[0] + 1.6 + i * 0.08, o[1] + 0.12, o[2] - 5.55 + (i % 2) * 0.05), m("sb|flor", { color: "#c81e32" }));
  cercaFerro(b, m, o, -8, -1.1, -14.5); cercaFerro(b, m, o, 1.1, 8, -14.5);
  for (const s of [-1, 1]) b.add(box(o, s * 1.1 - 0.22, 0, -14.72, s * 1.1 + 0.22, 2.1, -14.28), m("sb|pilar", { map: pedraLapide() }));
  // mausoléu atrás da cerca
  const pm = m("sb|maus", { map: pedraLapide() });
  b.add(box(o, 2.0, 0, -19.5, 5.2, 3.0, -17), pm);
  b.add(new THREE.ConeGeometry(2.4, 1.3, 4).rotateY(Math.PI / 4).scale(1, 1, 0.8).translate(o[0] + 3.6, o[1] + 3.65, o[2] - 18.25), pm);
  b.add(box(o, 3.1, 0, -17.02, 4.1, 2.0, -16.96), m("sb|portaMaus", { color: "#0a0a10" }));
  arvoreSeca(b, m, o, -3.7, -9.6, 5.2, 3); arvoreSeca(b, m, o, 4.6, -12.5, 4.6, 7); arvoreSeca(b, m, o, -6.5, -17, 6.5, 11); arvoreSeca(b, m, o, 7, -20, 7, 13);
  const luz = lampiao(b, m, o, -1.15, -2.0);
  const glows: Glow[] = [{ pos: luz, s: 1.6, col: "rgba(255,210,140,0.8)" }];
  return { glows, movem: [
      { tipo: "flocos", min: add(o, [-4, 0.2, -12]), max: add(o, [4, 4, 1]), n: 26, cor: "#4a3a2a", tam: 0.06, vel: 0.35 }, // folhas secas
      fumaca(add(o, [-6, 0, -16]), add(o, [6, 0.6, -2]), "#6a7090", 30), // névoa rasteira
      { tipo: "pisca", pos: luz, s: 0.8, cor: "#ffd090", periodo: 0.9 },
    ],
    lugares: { caminho: add(o, [0, 0, -3]), tumulo: add(o, [1.0, 0, -4.7]), portao: add(o, [0, 0, -13.6]), frente: add(o, [0, 0, 1]) },
    cameras: { caminho: { pos: add(o, [0, 1.6, 5]), look: add(o, [0, 1.6, -12]), fov: 50 }, perto: { pos: add(o, [0.3, 1.25, -1.0]), look: add(o, [1.3, 0.9, -5.6]), fov: 44 }, baixo: { pos: add(o, [-0.4, 0.45, 1.5]), look: add(o, [0, 2.6, -10]), fov: 55 } } };
};

// ---------------- beco ----------------
/** beco na chuva à noite: paredes de tijolo, lâmpada de parede falhando com cone de luz, neon quebrado, caçamba,
 *  sacos de lixo, escada de incêndio, canos, a rua azulada lá no fundo; chão molhado (reflexo) */
export const beco = (b: Add, m: Mat, o: V3): Montado => {
  ceuEscuro(b, o, "#05060e", "#1a2038", "#9aa8d8", "rgba(40,44,70,0.6)", 33);
  b.add(chao(o, 0, -8, 12, 40), m("sb|asfalto", { map: chaoTex("#15161c", "#22242c", [], 33) }));
  const tij = m("sb|tijolo", { map: tijoloTex("beco", "#4a2a26", "#1a1416", 6, 3) });
  b.add(box(o, -3.0, 0, -22, -2.4, 9, 3), tij); b.add(box(o, 2.4, 0, -22, 3.0, 9, 3), tij);
  // a rua lá no fundo: luz azul/roxa de cidade
  b.add(placa(o, 0, 3, -22.5, 6, 8), m("sb|ruaFundo", { color: "#2a3260" }));
  b.add(box(o, -2.4, 0, -22.4, 2.4, 0.15, -22.2), m("sb|meioFio", { color: "#3a3a44" }));
  // lâmpada de parede (a luz prática) + cone
  const fm = m("sb|ferro", { color: "#16141a" });
  b.add(box(o, -2.4, 3.1, -4.05, -1.95, 3.16, -3.95), fm);
  b.add(new THREE.ConeGeometry(0.22, 0.2, 12, 1, true).translate(o[0] - 1.95, o[1] + 2.98, o[2] - 4), fm);
  b.add(new THREE.SphereGeometry(0.09, 10, 8).translate(o[0] - 1.95, o[1] + 2.9, o[2] - 4), brilho("sb|bulbo", [2.8, 2.2, 1.3]));
  raioDeLuz(b, o, [-1.95, 2.9, -4], [-1.4, 0, -3.6], 1.6, "#ffd8a0", 0.22);
  const lamp = add(o, [-1.95, 2.85, -4]);
  // neon quebrado na parede direita
  b.add(placa(o, 2.38, 4.2, -7, 0.5, 1.9, -Math.PI / 2), brilho("sb|neonBeco", neonTex("#ff3a5a", 33), 1.6));
  // caçamba e lixo
  b.add(box(o, 1.3, 0, -7.6, 2.35, 1.2, -5.6), m("sb|cacamba", { color: "#2a4a3a" }));
  b.add(box(o, 1.25, 1.2, -7.65, 2.4, 1.28, -5.55), m("sb|tampa", { color: "#1e3a2c" }));
  for (const [x, z, r] of [[1.0, -5.2, 0.32], [1.5, -4.9, 0.26], [-1.9, -9.5, 0.34], [-2.0, -8.9, 0.24]] as [number, number, number][])
    b.add(new THREE.SphereGeometry(r, 8, 6).scale(1, 0.8, 1).translate(o[0] + x, o[1] + r * 0.7, o[2] + z), m("sb|saco", { color: "#0e0e12" }));
  // escada de incêndio na direita, canos na esquerda
  for (const y of [3.4, 6.2]) { b.add(box(o, 1.4, y, -14, 2.4, y + 0.06, -10.5), fm); for (let z = -14; z <= -10.5; z += 0.35) b.add(box(o, 1.38, y, z - 0.015, 1.42, y + 0.9, z + 0.015), fm); }
  for (let i = 0; i < 6; i++) b.add(new THREE.BoxGeometry(0.05, 1.0, 0.4).rotateZ(0.9).translate(o[0] + 1.9, o[1] + 3.9 + i * 0.47, o[2] - 12.25), fm);
  for (const z of [-2.5, -12]) b.add(cyl(o, -2.32, 0, z, 0.06, 0.06, 9, 8), m("sb|cano", { color: "#3a3a42" }));
  // porta de serviço com luz em cima
  b.add(box(o, -2.42, 0, -16.5, -2.38, 2.2, -15.4), m("sb|portaBeco", { color: "#2a2228" }));
  b.add(new THREE.SphereGeometry(0.06, 8, 6).translate(o[0] - 2.3, o[1] + 2.4, o[2] - 15.95), brilho("sb|luzPorta", [1.6, 2.4, 1.6]));
  const glows: Glow[] = [{ pos: lamp, s: 1.8, col: "rgba(255,210,150,0.8)" }, { pos: add(o, [2.2, 4.2, -7]), s: 2.2, col: "rgba(255,60,90,0.55)" }, { pos: add(o, [0, 2, -21.5]), s: 6, col: "rgba(100,120,255,0.35)" }];
  return { glows, molhado: true, movem: [
      { tipo: "chuva", min: add(o, [-2.4, 0, -20]), max: add(o, [2.4, 8, 3]), n: 420 },
      { tipo: "pisca", pos: lamp, s: 1.0, cor: "#ffd090", periodo: 0.23, fase: 0.4 }, // lâmpada falhando
      { tipo: "pisca", pos: add(o, [2.2, 4.2, -7]), s: 1.4, cor: "#ff3a5a", periodo: 1.7, fase: 0.1 },
      { tipo: "pessoa", de: add(o, [-4, 0, -21.6]), para: add(o, [4, 0, -21.6]), vel: 1.2, vulto: true, guardaChuva: "#1a1a22" },
    ],
    lugares: { meio: add(o, [0, 0, -3]), parede: add(o, [-1.55, 0, -4.4]), cacamba: add(o, [0.4, 0, -6.4]), fundo: add(o, [0, 0, -12]) },
    cameras: { beco: { pos: add(o, [0, 1.5, 4]), look: add(o, [0, 2, -15]), fov: 52 }, baixo: { pos: add(o, [0.6, 0.4, 1]), look: add(o, [0, 2.4, -8]), fov: 56 }, perto: { pos: add(o, [0.6, 1.25, 0.2]), look: add(o, [-0.4, 1.0, -3.6]), fov: 42 } } };
};

// ---------------- floresta morta ----------------
/** floresta morta sob lua vermelha: árvores secas dos dois lados e uma enorme no fundo, trilha, lanterna caída acesa,
 *  fogo-fátuo azul subindo e névoa rasteira */
export const florestaMorta = (b: Add, m: Mat, o: V3): Montado => {
  ceuEscuro(b, o, "#12060c", "#4a1820", "#ff4a3a", "rgba(70,20,30,0.5)", 35);
  b.add(chao(o, 0, -10, 60, 60), m("sb|chaoFl", { map: chaoTex("#141012", "#2a1e1e", ["#3a2018", "#241818"], 35) }));
  b.add(box(o, -0.7, 0, -18, 0.7, 0.02, 4), m("sb|trilhaFl", { map: chaoTex("#2a2224", "#1a1416", [], 36) }));
  let k = 0;
  for (let z = -2; z > -26; z -= 2.6) for (const s of [-1, 1]) { arvoreSeca(b, m, o, s * (1.9 + sorte(k) * 2.6), z - sorte(k + 9) * 1.2, 4 + sorte(k + 3) * 3, k); k++; }
  arvoreSeca(b, m, o, 0.2, -16, 9, 99, "#140e14"); // a grande do fundo
  // lanterna caída acesa na beira da trilha
  b.add(new THREE.BoxGeometry(0.2, 0.28, 0.2).rotateZ(1.2).translate(o[0] + 1.2, o[1] + 0.12, o[2] - 3.6), brilho("sb|lanternaCaida", [2.6, 1.8, 1.0]));
  const lant = add(o, [1.2, 0.2, -3.6]);
  const fatuo = [add(o, [-1.4, 1.2, -7]), add(o, [1.6, 1.6, -10]), add(o, [-0.6, 2.0, -13])];
  const glows: Glow[] = [{ pos: lant, s: 0.8, col: "rgba(255,170,100,0.7)" }, ...fatuo.map((p) => ({ pos: p, s: 0.9, col: "rgba(120,180,255,0.6)" }))];
  return { glows, movem: [
      { tipo: "flocos", min: add(o, [-3, 0.3, -16]), max: add(o, [3, 3.5, -2]), n: 18, cor: "#8ac0ff", tam: 0.06, vel: 0.25, sobe: true }, // fogo-fátuo
      fumaca(add(o, [-6, 0, -20]), add(o, [6, 0.5, -1]), "#5a3a48", 30),
      ...fatuo.map((p, i) => ({ tipo: "pisca" as const, pos: p, s: 0.7, cor: "#8ac0ff", periodo: 1.3 + i * 0.4, fase: i * 0.3 })),
    ],
    lugares: { trilha: add(o, [0, 0, -3]), clareira: add(o, [0, 0, -9]), fundo: add(o, [0, 0, -13.2]) },
    cameras: { trilha: { pos: add(o, [0, 1.6, 4.5]), look: add(o, [0, 2.2, -14]), fov: 52 }, baixo: { pos: add(o, [0.5, 0.4, 1.2]), look: add(o, [0, 3.2, -12]), fov: 56 }, perto: { pos: add(o, [0.5, 1.25, 0.3]), look: add(o, [0, 1.0, -3]), fov: 42 } } };
};

// ---------------- casa abandonada ----------------
/** sala de casa abandonada: papel de parede rasgado, móveis cobertos com lençol, retrato torto, janela quebrada com
 *  luar entrando em feixe, poeira no feixe, vela acesa no chão, porta entreaberta */
export const casaAbandonada = (b: Add, m: Mat, o: V3): Montado => {
  b.add(chao(o, 0, -1.5, 8, 9), m("sb|piso", { map: tabuas("pisoVelho", "#3a2e28") }));
  const pa = m("sb|papel", { map: papelTex() });
  b.add(box(o, -3.4, 0, -5.2, 3.4, 3.4, -5.0), pa);
  for (const s of [-1, 1]) b.add(box(o, s * 3.4 - 0.1, 0, -5.2, s * 3.4 + 0.1, 3.4, 3), pa);
  b.add(box(o, -3.4, 3.4, -5.2, 3.4, 3.5, 3), m("sb|teto", { color: "#060608" }));
  // janela quebrada com luar
  b.add(placa(o, 1.2, 1.9, -4.98, 1.4, 1.6), brilho("sb|luar", [0.9, 1.1, 1.8], 1.2));
  const mad = m("sb|madJan", { color: "#2a2228" });
  b.add(box(o, 0.45, 1.06, -4.97, 1.95, 1.12, -4.9), mad); b.add(box(o, 0.45, 2.68, -4.97, 1.95, 2.74, -4.9), mad);
  b.add(box(o, 1.17, 1.1, -4.97, 1.23, 2.7, -4.9), mad);
  b.add(new THREE.BoxGeometry(1.5, 0.06, 0.05).rotateZ(0.5).translate(o[0] + 1.2, o[1] + 1.9, o[2] - 4.92), mad); // tábua pregada torta
  for (let i = 0; i < 4; i++) b.add(new THREE.ConeGeometry(0.12, 0.35, 3).rotateZ(Math.PI + (sorte(i) - 0.5)).translate(o[0] + 0.7 + i * 0.3, o[1] + 2.5, o[2] - 4.94), m("sb|caco", { color: "#5a6a8a" })); // cacos
  raioDeLuz(b, o, [1.2, 2.3, -4.9], [0.2, 0, -1.6], 1.5, "#b8c8ff", 0.26);
  // móveis cobertos
  const lencol = m("sb|lencol", { color: "#b8b8c4" });
  b.add(box(o, -3.1, 0, -4.6, -1.3, 0.9, -3.7), lencol); b.add(new THREE.SphereGeometry(0.5, 10, 6).scale(1.8, 0.5, 0.8).translate(o[0] - 2.2, o[1] + 0.9, o[2] - 4.3), lencol);
  b.add(box(o, 2.2, 0, -2.6, 3.0, 1.1, -1.8), lencol); b.add(new THREE.SphereGeometry(0.42, 10, 6).scale(1, 0.6, 1).translate(o[0] + 2.6, o[1] + 1.1, o[2] - 2.2), lencol);
  // retrato torto na parede esquerda e moldura caída
  b.add(new THREE.BoxGeometry(0.06, 0.9, 0.7).rotateX(0.18).translate(o[0] - 3.28, o[1] + 2.0, o[2] - 1.8), m("sb|moldura", { color: "#5a4020" }));
  b.add(new THREE.BoxGeometry(0.02, 0.72, 0.52).rotateX(0.18).translate(o[0] - 3.24, o[1] + 2.0, o[2] - 1.8), m("sb|retrato", { color: "#3a3440" }));
  b.add(new THREE.BoxGeometry(0.6, 0.04, 0.45).rotateY(0.4).translate(o[0] - 1.2, o[1] + 0.03, o[2] - 3.0), m("sb|moldura", { color: "#5a4020" }));
  // porta entreaberta à direita (escuro atrás)
  b.add(box(o, 3.28, 0, 0.2, 3.32, 2.3, 1.3), m("sb|vao", { color: "#050508" }));
  b.add(new THREE.BoxGeometry(0.05, 2.25, 1.0).translate(0, 0, -0.5).rotateY(0.7).translate(o[0] + 3.25, o[1] + 1.13, o[2] + 1.3), m("sb|porta", { color: "#3a2a22" }));
  const ch = vela(b, m, o, -0.7, 0, -2.6);
  vela(b, m, o, -0.85, 0, -2.75);
  const glows: Glow[] = [{ pos: ch, s: 1.4, col: "rgba(255,180,100,0.85)" }, { pos: add(o, [1.2, 1.9, -4.8]), s: 2.6, col: "rgba(150,170,255,0.45)" }];
  return { glows, movem: [
      { tipo: "flocos", min: add(o, [-0.4, 0.2, -4.6]), max: add(o, [1.6, 2.6, -1.4]), n: 40, cor: "#d8e0ff", tam: 0.025, vel: 0.08 }, // poeira no luar
      { tipo: "pisca", pos: ch, s: 0.8, cor: "#ffb060", periodo: 0.3 },
    ],
    lugares: { centro: add(o, [0.3, 0, -2.0]), janela: add(o, [1.1, 0, -3.8]), vela: add(o, [-0.2, 0, -1.6]), porta: add(o, [2.6, 0, 0.8]) },
    cameras: { sala: { pos: add(o, [0.2, 1.6, 4.0]), look: add(o, [0.2, 1.4, -5]), fov: 56 }, perto: { pos: add(o, [0.4, 1.2, 0.4]), look: add(o, [0.3, 1.0, -2.0]), fov: 40 }, baixo: { pos: add(o, [-0.6, 0.35, 1.6]), look: add(o, [0.6, 1.9, -5]), fov: 56 } } };
};

// ---------------- quarto escuro ----------------
/** quarto às 3 da manhã: tudo apagado, só a TV chiando (luz azul-branca piscando), o relógio vermelho 03:00 e a chuva
 *  na janela; cama desfeita, roupas no chão, pôster rasgado */
export const quartoEscuro = (b: Add, m: Mat, o: V3): Montado => {
  b.add(chao(o, 0, -1.5, 8, 9), m("sb|pisoQ", { map: tabuas("pisoQuarto", "#2a2430") }));
  const pa = m("sb|paredeQ", { color: "#22243a" });
  b.add(box(o, -3.2, 0, -4.6, 3.2, 3.2, -4.4), pa);
  for (const s of [-1, 1]) b.add(box(o, s * 3.2 - 0.1, 0, -4.6, s * 3.2 + 0.1, 3.2, 3), pa);
  // janela com a cidade na chuva
  b.add(placa(o, -1.3, 1.9, -4.38, 1.5, 1.3), brilho("sb|janQ", ceuTex("#0a1028", "#2a3a6a", "#4a5a9a", "rgba(40,50,80,0.6)", 37, 60), 1.0));
  const mad = m("sb|caixilho", { color: "#14141c" });
  b.add(box(o, -2.08, 1.22, -4.37, -0.52, 1.28, -4.3), mad); b.add(box(o, -2.08, 2.52, -4.37, -0.52, 2.58, -4.3), mad); b.add(box(o, -1.33, 1.25, -4.37, -1.27, 2.55, -4.3), mad);
  // cama desfeita (esquerda), travesseiro, cobertor caindo
  b.add(box(o, -3.1, 0, -4.3, -1.4, 0.45, -1.9), m("sb|cama", { color: "#2a2a3a" }));
  b.add(box(o, -3.0, 0.45, -4.2, -1.5, 0.62, -3.6), m("sb|travesseiro", { color: "#6a6a80" }));
  b.add(new THREE.BoxGeometry(1.7, 0.1, 1.6).rotateZ(-0.35).translate(o[0] - 2.1, o[1] + 0.42, o[2] - 2.6), m("sb|cobertor", { color: "#3a2a4a" }));
  // TV num rack baixo (direita) com chiado
  b.add(box(o, 0.6, 0, -4.3, 2.6, 0.55, -3.7), m("sb|rack", { color: "#14141a" }));
  b.add(box(o, 0.9, 0.55, -4.25, 2.3, 1.5, -4.05), m("sb|tvCaixa", { color: "#0a0a0e" }));
  b.add(placa(o, 1.6, 1.025, -4.04, 1.26, 0.82), brilho("sb|chiado", estaticaTex(), 1.5));
  raioDeLuz(b, o, [1.6, 1.0, -4.0], [1.0, 0, -1.0], 2.2, "#c8d8ff", 0.14);
  // relógio digital no criado-mudo
  b.add(box(o, -1.3, 0, -4.3, -0.8, 0.55, -3.8), m("sb|criado", { color: "#1a1a22" }));
  b.add(box(o, -1.22, 0.55, -4.1, -0.88, 0.7, -3.98), m("sb|relCaixa", { color: "#0a0a0e" }));
  b.add(placa(o, -1.05, 0.625, -3.975, 0.3, 0.12), brilho("sb|rel", relogioTex("03:00", "#ff3a3a"), 1.4));
  // pôster rasgado e roupas no chão
  b.add(new THREE.PlaneGeometry(0.7, 1.0).rotateZ(0.08).translate(o[0] + 0.1, o[1] + 2.1, o[2] - 4.38), m("sb|poster", { color: "#4a2a3a" }));
  for (const [x, z, c] of [[0.3, -2.6, "#3a3a4a"], [-0.6, -1.4, "#2a3a4a"], [1.9, -2.2, "#4a2a2a"]] as [number, number, string][])
    b.add(new THREE.SphereGeometry(0.28, 8, 5).scale(1.4, 0.22, 1).translate(o[0] + x, o[1] + 0.04, o[2] + z), m("sb|roupa" + c, { color: c }));
  const tv = add(o, [1.6, 1.05, -3.9]);
  const glows: Glow[] = [{ pos: tv, s: 2.6, col: "rgba(190,210,255,0.6)" }, { pos: add(o, [-1.05, 0.65, -3.9]), s: 0.5, col: "rgba(255,60,60,0.6)" }];
  return { glows, movem: [
      { tipo: "pisca", pos: tv, s: 2.0, cor: "#c8d8ff", periodo: 0.17 }, // chiado piscando
      { tipo: "chuva", min: add(o, [-2.1, 1.25, -4.5]), max: add(o, [-0.5, 2.55, -4.45]), n: 60 },
    ],
    lugares: { centro: add(o, [0.0, 0, -1.6]), tv: add(o, [1.0, 0, -2.6]), cama: add(o, [-1.0, 0, -2.4]), janela: add(o, [-1.0, 0, -3.5]) },
    cameras: { quarto: { pos: add(o, [0.2, 1.6, 3.8]), look: add(o, [0, 1.3, -4.4]), fov: 56 }, perto: { pos: add(o, [0.3, 1.2, 0.5]), look: add(o, [0.0, 1.0, -1.6]), fov: 40 }, tv: { pos: add(o, [1.4, 1.1, -1.6]), look: add(o, [-0.8, 1.0, 0.5]), fov: 48 } } };
};

/** o quarto escuro com a cortina fechada e um som de duas caixas no chão, ao lado do rack (Little Dark Age):
 *  `ladosVivos` = 1 (só a caixa da esquerda acesa, a outra morta) ou 2 (as duas acesas, laranja) */
const quartoSomDe = (ladosVivos: 1 | 2) => (b: Add, m: Mat, o: V3): Montado => {
  const r = quartoEscuro(b, m, o);
  // cortina fechada na frente da janela, com dobras
  for (let i = 0; i < 6; i++) b.add(placa(o, -2.0 + i * 0.28, 1.9, -4.355 + (i % 2) * 0.01, 0.3, 1.42), m("sb|cortina" + (i % 2), { color: i % 2 ? "#2a2038" : "#342844" }));
  b.add(box(o, -2.2, 2.62, -4.37, -0.4, 2.66, -4.3), m("sb|varao", { color: "#14141c" }));
  // as duas caixas de som em pé no chão, com o cone na frente
  const cx = m("sb|caixaSom", { color: "#1a1418" }), cone = m("sb|cone", { color: "#0c0a0c" });
  const glows: Glow[] = r.glows.slice(1); // sem o brilho branco da TV (a TV fica apagada atrás)
  [0.32, 2.88].forEach((x, k) => {
    b.add(box(o, x - 0.2, 0, -4.28, x + 0.2, 0.9, -3.92), cx);
    for (const [y, rr] of [[0.62, 0.11], [0.3, 0.14]] as [number, number][]) b.add(new THREE.CylinderGeometry(rr, rr, 0.02, 16).rotateX(Math.PI / 2).translate(o[0] + x, o[1] + y, o[2] - 3.91), cone);
    if (k < ladosVivos) glows.push({ pos: add(o, [x, 0.45, -3.85]), s: 0.9, col: "rgba(255,140,40,0.75)" });
  });
  return { ...r, glows, movem: (r.movem ?? []).filter((mv) => mv.tipo !== "pisca"),
    lugares: { ...r.lugares, theo: add(o, [0.2, 0, -1.7]), sombra: add(o, [0.85, 0, -2.6]), janela: add(o, [-0.55, 0, -3.0]) } };
};
export const quartoSom = quartoSomDe(1), quartoSomVivo = quartoSomDe(2);

// ---------------- palco de rock ----------------
/** palco escuro de show: amplificadores, bateria, pedestal de microfone, treliça com holofotes vermelhos e roxos,
 *  feixes de luz, fumaça, painel com raio no fundo e a plateia em silhueta com braços para cima em primeiro plano */
export const palcoRock = (b: Add, m: Mat, o: V3): Montado => {
  b.add(box(o, -8, -1.2, -7, 8, 0, 1.4), m("sb|palco", { color: "#121014" }));
  b.add(chao(o, 0, 8, 30, 14), m("sb|pista", { color: "#060608" }));
  b.add(placa(o, 0, -1.2 + 9, 8, 30, 0.01), m("sb|nada", { color: "#000000" }));
  b.add(placa(o, 0, 3.5, -7, 14, 8), m("sb|fundoBanda", { map: fundoBandaTex() }));
  const amp = m("sb|amp", { color: "#1a1a1e" }), grelha = m("sb|grelha", { color: "#2a2a30" });
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
    const x = s * 2.4, y = k * 0.9;
    b.add(box(o, x - 0.55, y, -5.4, x + 0.55, y + 0.88, -4.6), amp);
    b.add(placa(o, x, y + 0.44, -4.59, 0.95, 0.7), grelha);
  }
  // bateria
  const tambor = m("sb|tambor", { color: "#7a1a2a" }), pele = m("sb|pele", { color: "#d8d0c8" }), metal = m("sb|metal", { color: "#c8b060" });
  b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.4, 20).rotateX(Math.PI / 2).translate(o[0], o[1] + 0.42, o[2] - 4.1), tambor);
  b.add(new THREE.CircleGeometry(0.4, 20).translate(o[0], o[1] + 0.42, o[2] - 3.89), pele);
  for (const [x, y, r] of [[-0.5, 0.75, 0.2], [0.45, 0.8, 0.18], [0.75, 0.5, 0.24]] as [number, number, number][]) b.add(cyl(o, x, y, -4.2, r, r, 0.22, 14), tambor);
  for (const [x, y] of [[-0.9, 1.35], [0.95, 1.45]] as [number, number][]) { b.add(cyl(o, x, 0, -4.3, 0.015, 0.015, y, 4), metal); b.add(cyl(o, x, y, -4.3, 0.36, 0.36, 0.015, 16), metal); }
  // pedestal do microfone (à esquerda do lugar do cantor, para não cobrir o rosto)
  b.add(cyl(o, -0.45, 0, -0.85, 0.15, 0.15, 0.03, 10), amp);
  b.add(cyl(o, -0.45, 0, -0.85, 0.015, 0.015, 1.3, 4), metal);
  b.add(new THREE.SphereGeometry(0.05, 8, 6).translate(o[0] - 0.45, o[1] + 1.34, o[2] - 0.85), amp);
  // treliça com holofotes e feixes
  b.add(box(o, -6, 5.2, -3.2, 6, 5.4, -3.0), m("sb|trelica", { color: "#2a2a30" }));
  const cores: [string, [number, number, number]][] = [["#ff2a4a", [2.8, 0.4, 0.8]], ["#a03aff", [1.6, 0.5, 2.8]], ["#ff2a4a", [2.8, 0.4, 0.8]], ["#a03aff", [1.6, 0.5, 2.8]]];
  const holos: V3[] = [];
  cores.forEach(([cor, rgb], i) => {
    const x = -3 + i * 2;
    b.add(cyl(o, x, 4.9, -3.1, 0.18, 0.14, 0.3, 10), brilho("sb|holo" + i, rgb));
    raioDeLuz(b, o, [x, 4.9, -3.1], [x * 0.25 + (i % 2 ? 0.6 : -0.6), 0, -1.0], 1.4, cor, 0.24);
    holos.push(add(o, [x, 4.95, -3.1]));
  });
  // plateia em silhueta (primeiro plano, mais baixa que o palco)
  b.add(placa(o, 0, -1.2 + 0.7, 3.0, 9, 2.2), recorte("sb|plateia", plateiaTex()));
  b.add(placa(o, 0.6, -1.2 + 1.0, 4.4, 10, 2.4), recorte("sb|plateia", plateiaTex()));
  const glows: Glow[] = holos.map((p, i) => ({ pos: p, s: 1.8, col: i % 2 ? "rgba(170,70,255,0.8)" : "rgba(255,50,80,0.8)" }));
  return { glows, movem: [
      fumaca(add(o, [-4, 0, -5]), add(o, [4, 1.4, 0.8]), "#8a5a7a", 40),
      ...holos.map((p, i) => ({ tipo: "pisca" as const, pos: p, s: 1.5, cor: i % 2 ? "#a03aff" : "#ff2a4a", periodo: 0.45 + (i % 2) * 0.2, fase: i * 0.11 })),
    ],
    lugares: { mic: add(o, [0.1, 0, -1.1]), bateria: add(o, [0, 0, -3.2]), lado: add(o, [1.6, 0, -2.0]), beira: add(o, [0, 0, 0.6]) },
    cameras: { plateia: { pos: add(o, [0, 0.7, 6.5]), look: add(o, [0, 1.7, -4]), fov: 50 }, perto: { pos: add(o, [0.4, 1.2, 1.5]), look: add(o, [0.1, 1.0, -1.1]), fov: 40 }, baixo: { pos: add(o, [0.4, 0.2, 2.2]), look: add(o, [0, 2.2, -3]), fov: 56 } } };
};

export const LUZ_SOMBRIO: typeof LUZ_CENARIO = {
  cemiterio: { cor: "#9ab0e8", forca: 0.35, ceu: "#6a7aa8", chao: "#141820", intensidade: 0.75, rim: "#c8d8ff" },
  beco: { cor: "#a0b0e0", forca: 0.3, ceu: "#5a6a98", chao: "#101418", intensidade: 0.75, rim: "#ff6a7a" },
  florestaMorta: { cor: "#ff8a7a", forca: 0.35, ceu: "#8a4a5a", chao: "#120a0e", intensidade: 0.7, rim: "#ff5a4a" },
  casaAbandonada: { cor: "#a8b8e8", forca: 0.3, ceu: "#7a88b0", chao: "#1a1820", intensidade: 0.75, rim: "#bcd0ff" },
  quartoEscuro: { cor: "#8ab8ff", forca: 0.35, ceu: "#5a6a9a", chao: "#0e1018", intensidade: 0.65, rim: "#a8d8ff" },
  quartoSom: { cor: "#8a9ad8", forca: 0.35, ceu: "#4a4a7a", chao: "#0e1018", intensidade: 0.6, rim: "#a8c0ff" },
  quartoSomVivo: { cor: "#c8a0a0", forca: 0.4, ceu: "#5a4a6a", chao: "#140e10", intensidade: 0.7, rim: "#ffb070" },
  palcoRock: { cor: "#ff6a8a", forca: 0.4, ceu: "#7a3a6a", chao: "#0a0810", intensidade: 0.75, rim: "#ff3a5a" },
};
export const CENARIOS_SOMBRIO = { cemiterio, beco, florestaMorta, casaAbandonada, quartoEscuro, palcoRock, quartoSom, quartoSomVivo };

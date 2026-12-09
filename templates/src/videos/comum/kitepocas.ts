// Cenários de ÉPOCA para músicas de outros gêneros (usuário, 05/12/2026: "medieval, futurista, ação"):
// castelo (pátio à noite com tochas), vilaMedieval (rua de enxaimel no fim da tarde), florestaTochas (trilha à noite),
// cidadeFutura (prédios de luz, tráfego voando), nave (ponte de comando com janela para o espaço) e laboratorio.
// Os personagens trocam de roupa conforme a época com roupaDeEpoca() (musica.ts). Mesmas regras do kitcenarios.ts.
import * as THREE from "three";
import {
  Add, Mat, V3, Montado, Glow, brilho, tex, recorte, ceuTex, chaoTex, arvore, janelaQuente, neonTex, azulejo,
  box, cyl, placa, chao, add, sorte, tabuas, LUZ_CENARIO,
} from "./kitcenarios";
import { telaTex } from "./kitvida";

// ---------------- texturas ----------------
const pedraTex = (key: string, base: string, junta: string, rx = 1, ry = 1) => tex(`pedraE|${key}`, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 6; y++) for (let x = -1; x < 4; x++) {
    const X = x * 64 + (y % 2) * 32, Y = y * 43;
    g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * 0.12})`; g.fillRect(X, Y, 64, 43);
    g.strokeStyle = junta; g.lineWidth = 4; g.strokeRect(X, Y, 64, 43);
  }
}, rx, ry);
const lajesTex = () => tex("lajesE", 512, 512, (g, r) => {
  g.fillStyle = "#5a5660"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, w = 40 + r() * 50, h = 30 + r() * 40; g.fillStyle = `hsl(260,6%,${34 + r() * 10}%)`; g.fillRect(x, y, w, h); g.strokeStyle = "#3a3640"; g.lineWidth = 3; g.strokeRect(x, y, w, h); }
}, 6, 6);
const chamaTex = () => tex("chamaE", 64, 128, (g) => {
  const gota = (s: number, c0: string, c1: string) => {
    const gr = g.createLinearGradient(0, 128 - 120 * s, 0, 124); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr;
    g.beginPath(); g.moveTo(32, 128 - 120 * s); g.quadraticCurveTo(32 + 30 * s, 80, 32, 124); g.quadraticCurveTo(32 - 30 * s, 80, 32, 128 - 120 * s); g.fill();
  };
  gota(1, "#ff6a1e", "#ffb040"); gota(0.65, "#ffd060", "#fff0b0"); gota(0.3, "#fffbe8", "#ffffff");
});
const estandarteTex = (cor: string, ouro: string) => tex(`estandE|${cor}|${ouro}`, 128, 256, (g) => {
  g.fillStyle = cor; g.beginPath(); g.moveTo(8, 0); g.lineTo(120, 0); g.lineTo(120, 210); g.lineTo(64, 250); g.lineTo(8, 210); g.closePath(); g.fill();
  g.strokeStyle = ouro; g.lineWidth = 6; g.stroke();
  g.fillStyle = ouro; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 16 : 36; g.lineTo(64 + Math.cos(a) * rr, 105 + Math.sin(a) * rr); } g.fill();
});
/** parede de enxaimel: reboco creme com vigas escuras em X */
const enxaimelTex = (k: number) => tex(`enxE|${k}`, 256, 256, (g) => {
  g.fillStyle = ["#efe2c4", "#e8d4b0", "#f2e8d8"][k % 3]; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#4a3426"; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242);
  g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.moveTo(128, 0); g.lineTo(128, 256); g.stroke();
  g.lineWidth = 10; g.beginPath(); if (k % 2) { g.moveTo(0, 128); g.lineTo(128, 0); g.moveTo(128, 0); g.lineTo(256, 128); } else { g.moveTo(0, 256); g.lineTo(128, 128); g.moveTo(256, 256); g.lineTo(128, 128); } g.stroke();
});
/** fachada de prédio do futuro: grade de janelas e faixas de luz */
const torreTex = (seed: number, cor: string) => tex(`torreE|${seed}|${cor}`, 128, 512, (g, r) => {
  g.fillStyle = "#121428"; g.fillRect(0, 0, 128, 512);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 5; x++) { const k = r(); g.fillStyle = k < 0.35 ? "#9ae8ff" : k < 0.5 ? cor : "#1e2448"; g.fillRect(6 + x * 24, 6 + y * 12.6, 16, 7); }
  g.fillStyle = cor; for (let y = 60; y < 512; y += 120) g.fillRect(0, y, 128, 5);
});
/** espaço visto da nave: nebulosa, estrelas, planeta com anel e uma lua */
const espacoTex = () => tex("espacoE", 1024, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#05061a"); gr.addColorStop(1, "#140a30"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (const [x, y, rr, c] of [[250, 200, 260, "rgba(200,80,220,0.22)"], [520, 300, 220, "rgba(60,180,255,0.18)"], [150, 380, 180, "rgba(255,120,160,0.15)"]] as [number, number, number, string][]) {
    const n = g.createRadialGradient(x, y, 0, x, y, rr); n.addColorStop(0, c); n.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = n; g.fillRect(0, 0, 1024, 512);
  }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = r() < 0.06 ? 2.5 : 1.2; g.fillRect(r() * 1024, r() * 512, s, s); }
  const p = g.createRadialGradient(700, 300, 20, 740, 330, 160); p.addColorStop(0, "#8ac8ff"); p.addColorStop(0.7, "#3a6ac8"); p.addColorStop(1, "#1a2a6a");
  g.fillStyle = p; g.beginPath(); g.arc(740, 330, 150, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 10; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(740, 300 + k * 30, 140, 14, 0, 0, Math.PI); g.stroke(); }
  g.strokeStyle = "rgba(240,220,180,0.7)"; g.lineWidth = 8; g.beginPath(); g.ellipse(740, 330, 250, 46, -0.18, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#c8c0b8"; g.beginPath(); g.arc(930, 120, 26, 0, Math.PI * 2); g.fill();
});
const painelTex = () => tex("painelE", 256, 256, (g) => {
  g.fillStyle = "#5a6070"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#3a404c"; g.lineWidth = 5;
  for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  g.fillStyle = "#8a909c"; for (let y = 10; y < 256; y += 64) for (let x = 10; x < 256; x += 64) g.fillRect(x, y, 5, 5);
}, 5, 6);

// ---------------- peças ----------------
/** tocha de parede ou de poste: cabo, copo de ferro e chama em cartões cruzados; devolve o ponto da chama */
const tocha = (b: Add, m: Mat, o: V3, x: number, y: number, z: number): V3 => {
  b.add(cyl(o, x, y, z, 0.035, 0.05, 0.45, 6), m("ep|cabo", { color: "#4a3020" }));
  b.add(cyl(o, x, y + 0.42, z, 0.06, 0.1, 0.12, 8), m("ep|copo", { color: "#2a2a30" }));
  const ch = recorte("ep|chama", chamaTex(), 2.2);
  for (const ry of [0, Math.PI / 2]) b.add(placa(o, x, y + 0.72, z, 0.3, 0.5, ry), ch);
  return add(o, [x, y + 0.7, z]);
};
const tochaPoste = (b: Add, m: Mat, o: V3, x: number, z: number): V3 => { b.add(cyl(o, x, 0, z, 0.06, 0.05, 1.5, 6), m("ep|posteT", { color: "#3a2a1e" })); return tocha(b, m, o, x, 1.5, z); };
const barril = (b: Add, m: Mat, o: V3, x: number, z: number) => {
  b.add(cyl(o, x, 0, z, 0.32, 0.36, 0.85, 12), m("ep|barril", { color: "#7a4a2a" }));
  for (const y of [0.12, 0.68]) b.add(cyl(o, x, y, z, 0.37, 0.37, 0.05, 12), m("ep|aro", { color: "#2a2a30" }));
};
const fogo = (pts: V3[]): Glow[] => pts.map((p) => ({ pos: p, s: 1.7, col: "rgba(255,160,70,0.85)" }));
const fagulhas = (pts: V3[]) => pts.map((p, i) => ({ tipo: "flocos" as const, min: [p[0] - 0.3, p[1], p[2] - 0.3] as V3, max: [p[0] + 0.3, p[1] + 1.6, p[2] + 0.3] as V3, n: 10, cor: "#ffb060", tam: 0.03, vel: 0.5 + (i % 3) * 0.1, sobe: true }));
const piscaFogo = (pts: V3[]) => pts.map((p, i) => ({ tipo: "pisca" as const, pos: p, s: 0.9, cor: "#ffb050", periodo: 0.35 + (i % 4) * 0.07, fase: i * 0.13 }));

// ---------------- medieval ----------------
/** pátio de castelo à noite: muralha com ameias, duas torres com janelas acesas, portão com grade, estandartes,
 *  tochas, barris, caixotes e um poço; lua grande no céu */
export const castelo = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 18, -45, 110, 50), brilho("ep|ceuCast", ceuTex("#0e1230", "#3a3466", "#f4f0d8", "rgba(110,110,160,0.3)", 81, 90), 1.0));
  b.add(chao(o, 0, -10, 60, 60), m("ep|lajes", { map: lajesTex() }));
  const pedra = m("ep|pedra", { map: pedraTex("muralha", "#7a7480", "#4a4652", 8, 2) }), pedraT = m("ep|pedraT", { map: pedraTex("torre", "#726c7a", "#46424e", 4, 4) });
  b.add(box(o, -16, 0, -12, 16, 6, -11), pedra);
  for (let x = -16; x < 16; x += 1.2) b.add(box(o, x, 6, -12, x + 0.6, 6.7, -11), pedra);
  for (const s of [-1, 1]) b.add(box(o, s * 9.5 - 0.5, 0, -11, s * 9.5 + 0.5, 5, 3), pedra);
  const janelas: V3[] = [];
  for (const s of [-1, 1]) {
    const x = s * 5.8;
    b.add(cyl(o, x, 0, -11.5, 2.3, 2.1, 10, 18), pedraT);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.add(box(o, x + Math.cos(a) * 2.0 - 0.3, 10, -11.5 + Math.sin(a) * 2.0 - 0.3, x + Math.cos(a) * 2.0 + 0.3, 10.6, -11.5 + Math.sin(a) * 2.0 + 0.3), pedraT); }
    b.add(new THREE.ConeGeometry(2.4, 3.4, 18).translate(o[0] + x, o[1] + 12.3, o[2] - 11.5), m("ep|telhaTorre", { color: "#3a2a4a" }));
    b.add(cyl(o, x, 14, -11.5, 0.03, 0.03, 1.2, 4), m("ep|haste", { color: "#2a2a30" }));
    b.add(placa(o, x + 0.35, 14.9, -11.5, 0.7, 0.4), m("ep|flamula", { color: "#b82a3a", side: THREE.DoubleSide }));
    for (const y of [4.2, 7.4]) { b.add(placa(o, x, y, -9.24, 0.55, 0.95), brilho("ep|janC", janelaQuente(), 1.6)); janelas.push(add(o, [x, y, -9.1])); }
  }
  b.add(box(o, -1.9, 0, -11.1, 1.9, 3.5, -10.96), m("ep|portaoFundo", { color: "#16121a" }));
  b.add(box(o, -2.3, 3.5, -11.15, 2.3, 4.0, -10.9), m("ep|arco", { color: "#8a8490" }));
  const grade = m("ep|grade", { color: "#2a2a30" });
  for (let x = -1.7; x <= 1.71; x += 0.38) b.add(box(o, x - 0.04, 0.6, -10.92, x + 0.04, 3.5, -10.86), grade);
  for (const y of [1.4, 2.4, 3.3]) b.add(box(o, -1.9, y - 0.04, -10.93, 1.9, y + 0.04, -10.85), grade);
  for (const s of [-1, 1]) b.add(placa(o, s * 2.95, 3.7, -10.9, 1.0, 2.2), recorte("ep|estand", estandarteTex("#8a1a2a", "#e8c060")));
  const chamas = [tocha(b, m, o, -2.2, 1.9, -10.8), tocha(b, m, o, 2.2, 1.9, -10.8), tochaPoste(b, m, o, -1.9, -4.4), tochaPoste(b, m, o, 1.9, -4.4)];
  for (const [x, z] of [[-3.3, -8.4], [-3.9, -8.9], [-2.8, -9.3], [-2.6, 2.4]] as [number, number][]) barril(b, m, o, x, z);
  const cx = m("ep|caixote", { map: tabuas("caixoteE", "#8a6a3a") });
  b.add(box(o, 2.9, 0, -9.0, 3.8, 0.9, -8.1), cx); b.add(box(o, 3.9, 0, -8.9, 4.7, 0.8, -8.1), cx); b.add(box(o, 3.2, 0.9, -8.8, 3.9, 1.6, -8.2), cx);
  b.add(cyl(o, 3.0, 0, -5.6, 0.9, 0.95, 0.8, 18), pedra);
  b.add(new THREE.CircleGeometry(0.75, 18).rotateX(-Math.PI / 2).translate(o[0] + 3.0, o[1] + 0.78, o[2] - 5.6), m("ep|aguaPoco", { color: "#1a2238" }));
  for (const s of [-1, 1]) b.add(box(o, 3.0 + s * 0.85 - 0.06, 0.8, -5.66, 3.0 + s * 0.85 + 0.06, 2.1, -5.54), m("ep|madPoco", { color: "#4a3020" }));
  b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 6).rotateZ(Math.PI / 2).translate(o[0] + 3.0, o[1] + 2.0, o[2] - 5.6), m("ep|madPoco", { color: "#4a3020" }));
  const glows: Glow[] = [...fogo(chamas), ...janelas.map((p) => ({ pos: p, s: 1.8, col: "rgba(255,190,110,0.6)" }))];
  return { glows, movem: [...fagulhas(chamas), ...piscaFogo(chamas), { tipo: "estrelaCadente", de: add(o, [-20, 22, -40]), para: add(o, [-4, 16, -40]), periodo: 9 }],
    lugares: { patio: add(o, [0, 0, -3]), portao: add(o, [0, 0, -9.4]), poco: add(o, [1.6, 0, -4.9]), frente: add(o, [0, 0, 1.5]) },
    cameras: { patio: { pos: add(o, [0, 1.6, 7]), look: add(o, [0, 2.6, -8]), fov: 50 }, perto: { pos: add(o, [1.6, 1.3, 1.5]), look: add(o, [0, 1.3, -4]), fov: 44 }, alto: { pos: add(o, [0, 5, 9]), look: add(o, [0, 1, -6]), fov: 50 } } };
};

/** telhado de duas águas com a cumeeira ao longo de z (casa de lado para a rua) + empenas */
const telhado = (b: Add, m: Mat, o: V3, x: number, z: number, w: number, d: number, h: number, cor: string) => {
  const tm = m("ep|telha" + cor, { color: cor }), alto = w * 0.42;
  for (const sd of [-1, 1]) b.add(new THREE.BoxGeometry(w * 0.72, 0.16, d + 0.5).translate(sd * w * 0.3, 0, 0).rotateZ(-sd * 0.72).translate(o[0] + x, o[1] + h + w * 0.2, o[2] + z), tm);
  for (const sz of [-1, 1]) {
    const g = new THREE.BufferGeometry().setFromPoints(sz > 0
      ? [new THREE.Vector3(-w / 2, 0, 0), new THREE.Vector3(w / 2, 0, 0), new THREE.Vector3(0, alto, 0)]
      : [new THREE.Vector3(w / 2, 0, 0), new THREE.Vector3(-w / 2, 0, 0), new THREE.Vector3(0, alto, 0)]);
    g.computeVertexNormals();
    b.add(g.translate(o[0] + x, o[1] + h, o[2] + z + sz * d / 2), m("ep|empena", { color: "#e8d4b0" }));
  }
};
/** rua de vila medieval no fim da tarde: casas de enxaimel dos dois lados, janelas acesas, carroça de frutas,
 *  tochas na rua, chaminés soltando fumaça e gente (vultos) passeando */
export const vilaMedieval = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 18, -50, 110, 50), brilho("ep|ceuVila", ceuTex("#3a4a8a", "#ffb070", "#ffd890", "rgba(255,200,170,0.5)", 82, 0), 1.0));
  b.add(chao(o, 0, -10, 60, 60), m("ep|terraVila", { map: chaoTex("#7a6048", "#5a4836", [], 82) }));
  b.add(chao(o, 0, -12, 4, 44, 0.01), m("ep|pedraRua", { map: lajesTex() }));
  const janelas: V3[] = [], chamines: V3[] = [];
  for (const lado of [-1, 1] as const) for (let i = 0; i < 5; i++) {
    const w = 3.4 + sorte(i + lado * 7) * 0.8, d = 4.2 + sorte(i * 3 + lado) * 0.8, h = 3.6 + sorte(i * 5 + lado) * 1.4;
    const x = -lado * (2.3 + w / 2), z = -3 - i * 5.4 - (lado > 0 ? 2.4 : 0);
    b.add(box(o, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2), m("ep|enx" + ((i + (lado > 0 ? 1 : 0)) % 3), { map: enxaimelTex((i + (lado > 0 ? 1 : 0)) % 3) }));
    b.add(box(o, x - w / 2 - 0.05, 0, z - d / 2 - 0.05, x + w / 2 + 0.05, 0.5, z + d / 2 + 0.05), m("ep|baseCasa", { color: "#6a6670" }));
    telhado(b, m, o, x, z, w, d, h, ["#8a3a2a", "#6a3a3a", "#7a4a2a"][i % 3]);
    const xf = x + lado * (w / 2 + 0.02), ry = lado * Math.PI / 2;
    for (const dz of [-d * 0.26, d * 0.26]) for (const y of [1.5, h - 0.9]) { if (y === 1.5 && dz > 0) continue; b.add(placa(o, xf, y, z + dz, 0.7, 0.8, ry), brilho("ep|janV", janelaQuente(), 1.5)); janelas.push(add(o, [xf + lado * 0.1, y, z + dz])); }
    b.add(placa(o, xf, 0.95, z + d * 0.26, 0.9, 1.9, ry), m("ep|portaCasa", { color: "#4a2a1a" }));
    const ch: V3 = [x - lado * w * 0.2, h + w * 0.42, z - d * 0.25];
    b.add(box(o, ch[0] - 0.25, h, ch[2] - 0.25, ch[0] + 0.25, ch[1] + 0.3, ch[2] + 0.25), m("ep|chamine", { color: "#6a5a54" }));
    chamines.push(add(o, [ch[0], ch[1] + 0.3, ch[2]]));
  }
  // carroça de frutas e barris na beira da rua
  b.add(box(o, -2.1, 0.5, -7.2, -1.2, 1.0, -5.6), m("ep|carroca", { map: tabuas("carrocaE", "#8a6a3a") }));
  for (const z of [-7.0, -5.8]) b.add(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 14).rotateZ(Math.PI / 2).translate(o[0] - 2.15, o[1] + 0.45, o[2] + z), m("ep|roda", { color: "#4a3020" }));
  for (let i = 0; i < 10; i++) b.add(new THREE.SphereGeometry(0.1, 8, 6).translate(o[0] - 1.95 + (i % 3) * 0.25, o[1] + 1.08, o[2] - 7.0 + Math.floor(i / 3) * 0.4), m("ep|fruta" + (i % 3), { color: ["#d83a2a", "#f0a030", "#7ac040"][i % 3] }));
  barril(b, m, o, 1.75, -9.5); barril(b, m, o, 1.6, -10.3);
  const chamas = [tochaPoste(b, m, o, 2.0, -2.2), tochaPoste(b, m, o, -2.0, -12.5), tochaPoste(b, m, o, 2.0, -18)];
  const glows: Glow[] = [...fogo(chamas), ...janelas.map((p) => ({ pos: p, s: 1.6, col: "rgba(255,190,110,0.55)" }))];
  return { glows, movem: [
      ...piscaFogo(chamas),
      ...chamines.slice(0, 4).map((p) => ({ tipo: "flocos" as const, min: [p[0] - 0.2, p[1], p[2] - 0.2] as V3, max: [p[0] + 0.3, p[1] + 2.5, p[2] + 0.2] as V3, n: 14, cor: "#c8c0c8", tam: 0.35, vel: 0.35, sobe: true })),
      { tipo: "pessoa", de: add(o, [-1.85, 0, -14]), para: add(o, [-1.85, 0, -7]), vel: 0.3, vulto: true },
      { tipo: "pessoa", de: add(o, [1.85, 0, -8]), para: add(o, [1.85, 0, -15]), vel: 0.25, vulto: true, fase: 0.5 },
    ],
    lugares: { rua: add(o, [0, 0, -2]), carroca: add(o, [-0.6, 0, -6.4]), fundo: add(o, [0, 0, -14]), porta: add(o, [-2.0, 0, -1.9]) },
    cameras: { rua: { pos: add(o, [0.5, 1.6, 6]), look: add(o, [0, 2.4, -14]), fov: 50 }, perto: { pos: add(o, [1.2, 1.3, 1.8]), look: add(o, [-0.3, 1.3, -3]), fov: 44 } } };
};

/** trilha na floresta à noite: árvores altas, tochas dos dois lados, pedras e vaga-lumes */
export const florestaTochas = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 16, -42, 100, 44), brilho("ep|ceuFlor", ceuTex("#0e1a2a", "#2a3a4a", "#e8f0ff", "rgba(80,100,120,0.3)", 84, 50), 1.0));
  b.add(chao(o, 0, -10, 60, 60), m("ep|chaoFlor", { map: chaoTex("#2a3a2a", "#1e2a1e", ["#5a3a1a"], 84) }));
  b.add(chao(o, 0, -12, 2.6, 44, 0.01), m("ep|trilhaFlor", { map: chaoTex("#5a4a36", "#4a3a2a", [], 85) }));
  for (let i = 0; i < 34; i++) {
    const x = (sorte(i + 1) - 0.5) * 34, z = 3 - sorte(i + 2) * 32;
    if (Math.abs(x) < 2.6) continue;
    arvore(b, m, o, x, z, 5 + sorte(i + 3) * 4, ["#2a5a3a", "#1e4a30", "#163a26"], i, "#3a2a20");
  }
  for (let i = 0; i < 8; i++) { const x = (i % 2 ? 1 : -1) * (1.7 + sorte(i) * 1.2), z = -1 - i * 3; b.add(new THREE.DodecahedronGeometry(0.25 + sorte(i + 5) * 0.25, 0).scale(1, 0.6, 1).translate(o[0] + x, o[1] + 0.12, o[2] + z), m("ep|pedraFlor", { color: "#5a5e66" })); }
  const chamas: V3[] = [];
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) chamas.push(tochaPoste(b, m, o, s * 1.6, -1 - k * 4.5 - (s > 0 ? 2 : 0)));
  return { glows: fogo(chamas), movem: [...piscaFogo(chamas), { tipo: "flocos", min: add(o, [-4, 0.3, -14]), max: add(o, [4, 2.6, 2]), n: 70, cor: "#d8ff6a", tam: 0.045, vel: 0.12, sobe: true }],
    lugares: { trilha: add(o, [0, 0, -2]), clareira: add(o, [0, 0, -10]), pedra: add(o, [-0.9, 0, -4.5]) },
    cameras: { trilha: { pos: add(o, [0.3, 1.5, 6]), look: add(o, [0, 1.8, -12]), fov: 50 }, perto: { pos: add(o, [-1.0, 1.2, 1.4]), look: add(o, [0.2, 1.3, -3]), fov: 44 } } };
};

// ---------------- futurista ----------------
/** praça de cidade do futuro à noite: torres de luz, letreiros neon sem texto, passarela no alto, holograma no meio
 *  da praça, linhas de luz no chão e tráfego voando (riscos de luz entre os prédios) */
export const cidadeFutura = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 22, -60, 140, 60), brilho("ep|ceuFut", ceuTex("#0a0620", "#4a1a6a", "#ff8ad8", "rgba(120,80,200,0.3)", 85, 90), 1.0));
  b.add(chao(o, 0, -10, 70, 70), m("ep|pisoFut", { map: azulejo("futE", "#1a1c2a", "#22263a", 10) }));
  const cores = ["#ff4ad8", "#4ae0ff", "#8a6aff", "#ffb84a"];
  const torre = (x: number, z: number, w: number, d: number, h: number, i: number) => {
    b.add(box(o, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2), brilho(`ep|torre${i % 6}`, torreTex(i % 6, cores[i % 4]), 1.15));
    b.add(box(o, x - 0.06, h, z - 0.06, x + 0.06, h + 1.6, z + 0.06), m("ep|antena", { color: "#2a2e40" }));
    return add(o, [x, h + 1.6, z]);
  };
  const topos: V3[] = [];
  for (let i = 0; i < 26; i++) {
    const x = (sorte(i + 1) - 0.5) * 64, z = -14 - sorte(i + 2) * 34;
    if (Math.abs(x) < 6 && z > -26) continue;
    topos.push(torre(x, z, 3 + sorte(i + 4) * 4, 3 + sorte(i + 5) * 3, 12 + sorte(i + 3) * 30, i));
  }
  for (const s of [-1, 1]) topos.push(torre(s * 4.7, -6, 4, 4, 20, s > 0 ? 1 : 0));
  for (const s of [-1, 1]) b.add(placa(o, s * 2.95, 6.5, -3.96, 1.1, 4.2), brilho("ep|neon" + s, neonTex(s > 0 ? "#4ae0ff" : "#ff4ad8", s > 0 ? 3 : 2), 1.6));
  b.add(box(o, -5.5, 9, -6.6, 5.5, 9.5, -5.4), m("ep|passarela", { color: "#2a2e40" }));
  b.add(box(o, -5.5, 8.96, -6.0, 5.5, 9.0, -5.95), brilho("ep|faixaPass", [0.4, 2.2, 2.6]));
  for (const s of [-1, 1]) b.add(box(o, s * 3 - 0.04, 0.005, -30, s * 3 + 0.04, 0.02, 6), brilho("ep|linhaChao", [0.4, 2.0, 2.6]));
  // holograma: plataforma, anel de luz e cristal flutuando
  b.add(cyl(o, 0, 0, -9, 1.6, 1.6, 0.15, 32), m("ep|plataforma", { color: "#d8dce8" }));
  b.add(new THREE.TorusGeometry(1.45, 0.05, 8, 40).rotateX(Math.PI / 2).translate(o[0], o[1] + 0.17, o[2] - 9), brilho("ep|anelHolo", [0.5, 2.2, 2.6]));
  b.add(new THREE.OctahedronGeometry(0.5, 0).scale(1, 1.5, 1).translate(o[0], o[1] + 2.3, o[2] - 9), brilho("ep|cristal", [2.4, 0.8, 2.2]));
  for (const s of [-1, 1]) { const x = s * 2.3; b.add(box(o, x - 0.8, 0.42, -1.3, x + 0.8, 0.5, -0.7), m("ep|bancoFut", { color: "#e8ecf4" })); b.add(box(o, x - 0.7, 0, -1.1, x + 0.7, 0.42, -0.9), brilho("ep|bancoLuz", [0.6, 1.6, 2.2])); }
  const glows: Glow[] = [{ pos: add(o, [0, 2.3, -9]), s: 3, col: "rgba(255,120,240,0.6)" }, { pos: add(o, [0, 0.4, -9]), s: 3.4, col: "rgba(80,220,255,0.45)" },
    { pos: add(o, [-2.95, 6.5, -3.8]), s: 3, col: "rgba(255,80,220,0.45)" }, { pos: add(o, [2.95, 6.5, -3.8]), s: 3, col: "rgba(80,220,255,0.45)" }];
  return { glows, movem: [
      { tipo: "estrelaCadente", de: add(o, [-30, 7, -14]), para: add(o, [30, 8, -16]), periodo: 2.6 },
      { tipo: "estrelaCadente", de: add(o, [30, 11, -20]), para: add(o, [-30, 10, -22]), periodo: 3.4, fase: 0.4 },
      { tipo: "estrelaCadente", de: add(o, [-30, 15, -28]), para: add(o, [30, 14, -26]), periodo: 4.1, fase: 0.7 },
      ...topos.slice(0, 10).map((p, i) => ({ tipo: "pisca" as const, pos: p, s: 0.6, cor: "#ff4a4a", periodo: 1.2 + (i % 3) * 0.3, fase: i * 0.2 })),
      { tipo: "pessoa", de: add(o, [-4, 0, -12]), para: add(o, [4, 0, -12.5]), vel: 0.3, vulto: true },
      { tipo: "pessoa", de: add(o, [4.5, 0, -15]), para: add(o, [-4, 0, -15]), vel: 0.28, vulto: true, fase: 0.3 },
    ],
    lugares: { praca: add(o, [0, 0, -3]), holograma: add(o, [0, 0, -6.8]), banco: add(o, [-2.3, 0, 0.1]), fundo: add(o, [0, 0, -12]) },
    cameras: { praca: { pos: add(o, [0, 1.5, 7]), look: add(o, [0, 4, -14]), fov: 52 }, perto: { pos: add(o, [1.5, 1.3, 1.8]), look: add(o, [0, 1.4, -3]), fov: 44 }, alto: { pos: add(o, [0, 6, 10]), look: add(o, [0, 3, -10]), fov: 52 } } };
};

/** ponte de comando de uma nave: janela enorme para o espaço (planeta com anel), consoles com telas, cadeira do
 *  comandante, faixas de luz no teto e nas paredes */
export const nave = (b: Add, m: Mat, o: V3): Montado => {
  const metal = m("ep|metalNave", { color: "#8a90a0" }), escuro = m("ep|metalNaveEsc", { color: "#3a3e4a" });
  b.add(chao(o, 0, 0, 10, 12.4), m("ep|pisoNave", { map: painelTex() }));
  b.add(placa(o, 0, 2.2, -9, 18, 9), brilho("ep|espaco", espacoTex(), 1.0));
  b.add(box(o, -5, 0, -6.2, 5, 0.9, -6), metal);
  b.add(box(o, -5, 3.4, -6.2, 5, 4.2, -6), metal);
  b.add(box(o, -5, 0.9, -6.2, -3.5, 3.4, -6), metal); b.add(box(o, 3.5, 0.9, -6.2, 5, 3.4, -6), metal);
  for (const x of [-1.2, 1.2]) b.add(box(o, x - 0.06, 0.9, -6.15, x + 0.06, 3.4, -6.05), escuro);
  for (const s of [-1, 1]) b.add(box(o, s * 5 - 0.1, 0, -6.2, s * 5 + 0.1, 4.2, 6), metal);
  b.add(box(o, -5.1, 4.2, -6.2, 5.1, 4.4, 6), escuro);
  for (const x of [-2, 2]) b.add(box(o, x - 0.1, 4.12, -6, x + 0.1, 4.2, 5.5), brilho("ep|luzTetoNave", [1.6, 2.2, 2.6]));
  for (const s of [-1, 1]) b.add(box(o, s * 4.88 - 0.01, 0.3, -6, s * 4.88 + 0.01, 0.36, 5.5), brilho("ep|faixaNave", [0.4, 1.8, 2.6]));
  for (const s of [-1, 1]) for (const z of [-3, 0, 3]) b.add(placa(o, s * 4.88, 2.0, z, 1.6, 1.0, -s * Math.PI / 2), brilho("ep|telaParede" + ((z + 3) / 3), telaTex(["#4ae0ff", "#ffb84a", "#8aff9a"][(z + 3) / 3]), 1.3));
  const telas: V3[] = [];
  for (const s of [-1, 1]) {
    const x = s * 2.6;
    b.add(box(o, x - 1, 0, -5.0, x + 1, 0.9, -4.2), escuro);
    b.add(new THREE.PlaneGeometry(1.8, 0.6).rotateX(-0.9).translate(o[0] + x, o[1] + 1.05, o[2] - 4.55), brilho("ep|console" + s, telaTex(s > 0 ? "#4ae0ff" : "#ff8ad8", "#0a1424"), 1.4));
    telas.push(add(o, [x, 1.1, -4.4]));
  }
  b.add(cyl(o, 2.0, 0, -1.0, 0.12, 0.12, 0.4, 10), escuro);
  b.add(box(o, 1.6, 0.4, -1.3, 2.4, 0.55, -0.7), m("ep|cadeiraNave", { color: "#c83a3a" }));
  b.add(box(o, 1.6, 0.55, -0.72, 2.4, 1.4, -0.6), m("ep|cadeiraNave", { color: "#c83a3a" }));
  const glows: Glow[] = [...telas.map((p) => ({ pos: p, s: 1.6, col: "rgba(120,220,255,0.55)" })), { pos: add(o, [0, 2.2, -6.5]), s: 6, col: "rgba(140,170,255,0.25)" }];
  return { glows, movem: [
      ...telas.map((p, i) => ({ tipo: "pisca" as const, pos: p, s: 0.5, cor: i ? "#4ae0ff" : "#ff8ad8", periodo: 0.8 + i * 0.3 })),
      { tipo: "estrelaCadente", de: add(o, [-8, 4, -8.9]), para: add(o, [8, 1.2, -8.9]), periodo: 5 },
    ],
    lugares: { janela: add(o, [0, 0, -4.8]), console: add(o, [-2.6, 0, -3.6]), cadeira: add(o, [0.8, 0, -0.4]), porta: add(o, [0, 0, 3.5]) },
    cameras: { ponte: { pos: add(o, [0, 1.7, 5]), look: add(o, [0, 1.8, -8]), fov: 52 }, janela: { pos: add(o, [2.0, 1.3, -1.8]), look: add(o, [-0.8, 1.6, -6.5]), fov: 46 } } };
};

/** laboratório claro: azulejo branco, tanque de luz no meio com bolhas, bancadas com frascos coloridos, telas na
 *  parede, braço robótico e painéis de luz no teto */
export const laboratorio = (b: Add, m: Mat, o: V3): Montado => {
  const parede = m("ep|labParede", { map: azulejo("labE", "#eef2f6", "#dfe6ee", 8) }), metal = m("ep|labMetal", { color: "#9aa4b0" }), branco = m("ep|labBranco", { color: "#e8ecf2" });
  b.add(chao(o, 0, -1, 7.2, 14), m("ep|labPiso", { map: azulejo("labPisoE", "#c8d0da", "#b8c2ce", 6) }));
  b.add(box(o, -3.6, 0, -8.2, 3.6, 4.2, -8), parede);
  for (const s of [-1, 1]) b.add(box(o, s * 3.6 - 0.1, 0, -8, s * 3.6 + 0.1, 4.2, 6), parede);
  b.add(box(o, -3.7, 4.2, -8.2, 3.7, 4.35, 6), branco);
  for (const z of [-6, -2.5, 1]) b.add(box(o, -2, 4.15, z - 0.5, 2, 4.2, z + 0.5), brilho("ep|labTeto", [2.2, 2.3, 2.4]));
  b.add(placa(o, -2.0, 2.5, -7.95, 2.2, 1.3), brilho("ep|labTela1", telaTex("#4ae0ff"), 1.4));
  b.add(placa(o, 2.0, 2.5, -7.95, 2.2, 1.3), brilho("ep|labTela2", telaTex("#7aff9a"), 1.4));
  // tanque de luz no meio
  b.add(cyl(o, 0, 0, -6, 0.95, 0.95, 0.4, 24), metal);
  b.add(cyl(o, 0, 0.4, -6, 0.7, 0.7, 2.6, 24), brilho("ep|tanque", [0.5, 2.0, 2.4]));
  b.add(cyl(o, 0, 3.0, -6, 0.95, 0.85, 0.4, 24), metal);
  for (const s of [-1, 1]) b.add(cyl(o, s * 0.5, 3.4, -6, 0.08, 0.08, 0.8, 8), metal);
  // bancadas nas paredes laterais com frascos
  const frascos: V3[] = [];
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -3.5 : 2.6, x1 = s < 0 ? -2.6 : 3.5;
    b.add(box(o, x0, 0, -6.5, x1, 0.9, -0.5), branco);
    b.add(box(o, x0 - 0.02, 0.9, -6.55, x1 + 0.02, 0.96, -0.45), m("ep|labTampo", { color: "#4a5260" }));
    for (let i = 0; i < 7; i++) {
      const x = (x0 + x1) / 2 + (sorte(i + s) - 0.5) * 0.5, z = -6 + i * 0.8;
      b.add(cyl(o, x, 0.96, z, 0.08, 0.06, 0.28, 10), brilho("ep|frasco" + (i % 4), [[2.4, 0.6, 1.4], [0.6, 2.4, 1.0], [2.4, 1.8, 0.4], [0.6, 1.4, 2.6]][i % 4] as [number, number, number]));
      if (i % 2 === 0) frascos.push(add(o, [x, 1.15, z]));
    }
  }
  // braço robótico na bancada da direita
  b.add(cyl(o, 3.1, 0.96, -3.0, 0.22, 0.22, 0.15, 14), m("ep|robo", { color: "#f0a030" }));
  b.add(new THREE.BoxGeometry(0.14, 0.9, 0.14).translate(0, 0.45, 0).rotateZ(0.5).translate(o[0] + 3.1, o[1] + 1.1, o[2] - 3.0), m("ep|robo", { color: "#f0a030" }));
  b.add(new THREE.BoxGeometry(0.12, 0.7, 0.12).translate(0, 0.35, 0).rotateZ(1.6).translate(o[0] + 2.7, o[1] + 1.88, o[2] - 3.0), m("ep|robo", { color: "#f0a030" }));
  b.add(box(o, -3.3, 0.96, -1.6, -2.9, 1.36, -1.3), m("ep|microscopio", { color: "#2a2e36" }));
  const glows: Glow[] = [{ pos: add(o, [0, 1.7, -6]), s: 3.6, col: "rgba(80,220,255,0.55)" }, ...frascos.map((p) => ({ pos: p, s: 0.7, col: "rgba(200,255,220,0.5)" }))];
  return { glows, movem: [
      { tipo: "flocos", min: add(o, [-0.5, 0.5, -6.5]), max: add(o, [0.5, 2.9, -5.5]), n: 30, cor: "#e0ffff", tam: 0.06, vel: 0.4, sobe: true },
      { tipo: "pisca", pos: add(o, [-2.0, 2.5, -7.8]), s: 1.4, cor: "#4ae0ff", periodo: 1.1 },
    ],
    lugares: { bancada: add(o, [-2.0, 0, -3.4]), tanque: add(o, [0, 0, -4.4]), centro: add(o, [0, 0, -1.5]), entrada: add(o, [0, 0, 2]) },
    cameras: { sala: { pos: add(o, [0, 1.7, 5.5]), look: add(o, [0, 1.6, -7]), fov: 52 }, perto: { pos: add(o, [1.4, 1.3, 0.4]), look: add(o, [-0.5, 1.3, -4]), fov: 44 } } };
};

export const LUZ_EPOCAS: typeof LUZ_CENARIO = {
  castelo: { cor: "#ffb070", forca: 0.35, ceu: "#7a80b8", chao: "#1e1a24", intensidade: 0.9, rim: "#ffb070" },
  vilaMedieval: { cor: "#ffc890", forca: 0.3, ceu: "#d8b8a8", chao: "#4a3a2a", intensidade: 1.15, rim: "#ffd090" },
  florestaTochas: { cor: "#ffa860", forca: 0.4, ceu: "#5a7080", chao: "#141e16", intensidade: 0.8, rim: "#ffb060" },
  cidadeFutura: { cor: "#b090ff", forca: 0.35, ceu: "#8a70d8", chao: "#141028", intensidade: 0.9, rim: "#4ae0ff" },
  nave: { cor: "#a8d8ff", forca: 0.3, ceu: "#b0c8f0", chao: "#2a3040", intensidade: 1.1, rim: "#4ae0ff" },
  laboratorio: { cor: "#f0fbff", forca: 0.12, ceu: "#f4faff", chao: "#a8b4c0", intensidade: 1.5, rim: "#7ae8ff" },
};
export const CENARIOS_EPOCAS = { castelo, vilaMedieval, florestaTochas, cidadeFutura, nave, laboratorio };

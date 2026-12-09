// Boneco 2D DENTRO do mundo 3D (não colado por cima):
// 1) sombraContato: mancha escura macia no chão embaixo dos pés (sem ela o boneco "flutua");
// 2) materialBoneco: o boneco recebe a cor da luz do cenário (tinta leve) e a névoa da distância, como o resto do mundo;
// 3) bonecoMesh: cartão 2D com canvas 2x (3x em close) já com sombra, sempre virado para a câmera (olheParaCamera);
// 4) ventoDoMovimento: cabelo e cachecol atrasam quando o boneco anda/vira (passe em opts.vento).
import * as THREE from "three";
import { Pen, bodyFront, Outfit, FrontOpts } from "./toon";

export const SU = 0.00216; // metros por unidade de desenho (600 x 1000, sola em y = 975)
export const NOINK = 3; // mesma camada do tekit/ink.ts: bonecos e sombras nunca ganham contorno de retângulo

let sombraT: THREE.Texture | null = null;
const sombraTex = () => {
  if (sombraT) return sombraT;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(20,10,30,0.55)"); gr.addColorStop(0.55, "rgba(20,10,30,0.3)"); gr.addColorStop(1, "rgba(20,10,30,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (sombraT = new THREE.CanvasTexture(c));
};
/** sombra de contato: raio em metros (0.32 = um boneco em pé; 0.45 = sentado no chão) */
export const sombraContato = (raio = 0.32, forca = 1) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * raio, 1.2 * raio).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: sombraTex(), transparent: true, depthWrite: false, opacity: forca }));
  m.position.y = 0.012; m.renderOrder = 1; m.layers.set(NOINK);
  return m;
};
/** material do cartão: tinta da luz do cenário (forca 0..1, 0.25 é sutil) e névoa ligada */
export const materialBoneco = (tex: THREE.Texture, luz = "#ffffff", forca = 0.22) =>
  new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, color: new THREE.Color("#ffffff").lerp(new THREE.Color(luz), forca), fog: true });

/** cartão do boneco pronto: desenha, aplica luz do cenário e põe a sombra de contato embaixo. escala 2 = canvas 1200x2000 */
/** reflexo: 0 = nada; 0.3 = chão molhado/poça; 0.45 = água parada (riacho, lago, píer) */
export const bonecoMesh = (o: Outfit, f: FrontOpts, luz = "#ffffff", escala = 2, forca = 0.22, reflexo = 0) => {
  const c = document.createElement("canvas"); c.width = 600 * escala; c.height = 1000 * escala;
  const g = c.getContext("2d")!; g.scale(escala, escala);
  bodyFront(new Pen(g), o, { mode: "stand", ...f });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const grupo = new THREE.Group();
  const card = new THREE.Mesh(new THREE.PlaneGeometry(600 * SU, 1000 * SU).translate(0, (975 - 500) * SU, 0), materialBoneco(t, luz, forca));
  card.layers.set(NOINK); card.userData.boneco = true;
  const baixo = f.mode === "chao" || f.mode === "agacha";
  grupo.add(card, sombraContato(baixo ? 0.45 : 0.3));
  if (reflexo > 0) { // espelhado na sola, gira junto com o cartão; mais escuro e azulado como reflexo de verdade
    const r = new THREE.Mesh(card.geometry, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: reflexo, depthWrite: false, depthTest: false, color: new THREE.Color(luz).lerp(new THREE.Color("#6a7aa8"), 0.5), fog: true }));
    r.scale.y = -1; r.position.y = -0.01; r.layers.set(NOINK); r.renderOrder = 0; card.add(r);
  }
  return { grupo, card, tex: t, redesenha: (f2: FrontOpts) => { g.setTransform(escala, 0, 0, escala, 0, 0); g.clearRect(0, 0, 600, 1000); bodyFront(new Pen(g), o, { mode: "stand", ...f2 }); t.needsUpdate = true; } };
};
/** gira só o cartão para a câmera (a sombra fica deitada no chão) */
export const olheParaCamera = (card: THREE.Object3D, cam: THREE.Camera) => {
  const p = new THREE.Vector3(); card.getWorldPosition(p);
  card.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
};
/** velocidade lateral na tela (m/s, + = direita) -> vento no cabelo para o lado oposto */
export const ventoDoMovimento = (vx: number) => Math.max(-1, Math.min(1, -vx * 0.6));
/** sentar num assento de altura seatY (m): devolve a altura onde pôr o cartão (sola) e o `assento` do FrontOpts.
 *  Boneco chibi: perna ~0.35 m, então em banco/cadeira o pé fica balançando um pouco acima do chão (fofo e certo). */
export const sentarEm = (seatY: number, assento = 0.85) => {
  const HH = 2 * 138 * 0.94, LG = 0.62 * HH; // build chibi
  return { y: seatY - (LG * assento + 0.06 * HH) * SU, assento };
};

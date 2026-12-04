// Transições sem corte seco e quadro dentro do quadro.
// 1) seguirObjeto: um objeto (a mensagem, o ingresso, uma gota, uma nota musical) viaja de um cenário para o outro e a
//    câmera vai atrás dele; no meio do caminho a cena troca (o objeto cobre a troca).
// 2) atravessar: a câmera entra por uma janela/porta/para-brisa e sai no próximo lugar (fly-through).
// 3) moldura: põe um batente (janela, porta, espelho, para-brisa) entre a câmera e o personagem, em primeiro plano.
// Tudo devolve câmeras no formato Cam do story.ts ({ pos, look, fov, roll }).
import * as THREE from "three";
import type { Add, Mat, V3 } from "./kitcenarios";

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** suave nas pontas (o mesmo glide do story.ts) */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** ponto numa curva por vários pontos (Catmull-Rom) */
const curva = (pts: V3[], u: number): V3 => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))).getPoint(clamp01(u));
  return [c.x, c.y, c.z];
};

/**
 * Objeto viajando por `caminho` entre t0 e t1 (s); a câmera fica `atras` metros atrás dele e um pouco acima.
 * `troca` = fração do caminho em que o cenário muda (use no layersAt/crossfade: o objeto grande na tela cobre a troca).
 * Ex.: a mensagem sai do celular dele (cenário A, x 0) e chega no dela (cenário B, x 200):
 *   seguirObjeto([[0,1.2,0.3],[40,6,-5],[160,6,-5],[200,1.2,0.3]], 12.0, 13.2, t)
 */
export const seguirObjeto = (caminho: V3[], t0: number, t1: number, t: number, atras = 0.9, fov = 40) => {
  const u = glide((t - t0) / (t1 - t0)), obj = curva(caminho, u), adiante = curva(caminho, Math.min(1, u + 0.02));
  const d: V3 = [adiante[0] - obj[0], adiante[1] - obj[1], adiante[2] - obj[2]], L = Math.hypot(...d) || 1;
  const cam: Cam = { pos: [obj[0] - (d[0] / L) * atras, obj[1] - (d[1] / L) * atras + 0.15, obj[2] - (d[2] / L) * atras + (L < 1e-6 ? atras : 0)], look: obj, fov, roll: 0.04 * Math.sin(u * Math.PI) };
  return { obj, cam, u, trocou: u >= 0.5 };
};

/**
 * Atravessar uma abertura: de `antes` (câmera olhando para a abertura) passa pelo `centro` da abertura e termina em
 * `depois`. Use 18-30 quadros; troque de cenário no quadro em que u = 0.5 (a câmera está dentro do batente).
 */
export const atravessar = (antes: Cam, centro: V3, depois: Cam, t0: number, t1: number, t: number): Cam & { u: number } => {
  const u = glide((t - t0) / (t1 - t0));
  const pos = u < 0.5 ? lerp3(antes.pos, centro, u * 2) : lerp3(centro, depois.pos, u * 2 - 1);
  const look = u < 0.5 ? lerp3(antes.look, lerp3(centro, depois.look, 0.5), u * 2) : lerp3(lerp3(centro, depois.look, 0.5), depois.look, u * 2 - 1);
  return { pos, look, fov: antes.fov + (depois.fov - antes.fov) * u, roll: antes.roll + (depois.roll - antes.roll) * u, u };
};

/** chicote: giro rápido da câmera (6-8 quadros) com borrão; troque de cenário no quadro do meio */
export const chicote = (de: Cam, para: Cam, t0: number, dur: number, t: number): Cam & { borrao: number } => {
  const u = clamp01((t - t0) / dur), k = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
  const c = u < 0.5 ? de : para, ang = (u < 0.5 ? k : k - 1) * 0.9; // gira para o lado e volta do outro
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], ca = Math.cos(ang), sa = Math.sin(ang);
  return { pos: c.pos, look: [c.pos[0] + d[0] * ca - d[2] * sa, c.look[1], c.pos[2] + d[0] * sa + d[2] * ca], fov: c.fov, roll: c.roll, borrao: Math.sin(u * Math.PI) };
};

export type Moldura = "janela" | "porta" | "espelho" | "parabrisa";
/**
 * Batente em primeiro plano entre a câmera e o ponto que ela mira (cam.look), a `perto` do caminho (0.35 = perto da
 * câmera, fica desfocado com o DOF do story.ts). Monta num Batch próprio do plano. Devolve o centro da abertura.
 */
export const moldura = (b: Add, m: Mat, tipo: Moldura, cam: Cam, perto = 0.35): V3 => {
  const alvo = cam.look, c = lerp3(cam.pos, alvo, perto), d = new THREE.Vector3(alvo[0] - cam.pos[0], 0, alvo[2] - cam.pos[2]).normalize();
  const yaw = Math.atan2(d.x, d.z);
  // abertura medida pelo que a câmera vê a essa distância (vertical 9:16): o batente sempre aparece na borda da tela
  const dc = Math.hypot(c[0] - cam.pos[0], c[1] - cam.pos[1], c[2] - cam.pos[2]), Hv = 2 * dc * Math.tan((cam.fov * Math.PI) / 360), Wv = (Hv * 9) / 16;
  const [fw, fh] = ({ janela: [0.72, 0.5], porta: [0.66, 0.78], espelho: [0.55, 0.45], parabrisa: [0.86, 0.38] } as const)[tipo];
  const W = fw * Wv, H = fh * Hv;
  const cor = { janela: "#e8dcc8", porta: "#6a4630", espelho: "#d8a83a", parabrisa: "#c42a34" }[tipo];
  const mt = m("cn|mold" + tipo, { color: cor }), e = 0.06 * Wv, R = 2 * Hv; // batente e parede em volta
  const g = (x0: number, y0: number, x1: number, y1: number) => new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.08)
    .translate((x0 + x1) / 2, (y0 + y1) / 2, 0).rotateY(yaw).translate(c[0], c[1], c[2]);
  const yb = -H / 2;
  b.add(g(-W / 2 - e, yb - e, -W / 2, yb + H + e), mt); b.add(g(W / 2, yb - e, W / 2 + e, yb + H + e), mt);
  b.add(g(-W / 2 - e, yb + H, W / 2 + e, yb + H + e), mt); b.add(g(-W / 2 - e, yb - e, W / 2 + e, yb), mt);
  if (tipo !== "espelho") { // parede/lataria em volta, para o quadro fechar a tela
    const pw = m("cn|moldparede" + tipo, { color: tipo === "parabrisa" ? "#8a1a24" : "#3a2a4a" });
    b.add(g(-R, yb - R, -W / 2 - e, yb + H + R), pw); b.add(g(W / 2 + e, yb - R, R, yb + H + R), pw);
    b.add(g(-W / 2 - e, yb + H + e, W / 2 + e, yb + H + R), pw); b.add(g(-W / 2 - e, yb - R, W / 2 + e, yb - e), pw);
  }
  return c;
};

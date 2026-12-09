// Uma cena inteira do kit pronta para vídeo: cenário (TODOS_CENARIOS) + luz do cenário (LUZ_TODOS) + o que se mexe
// (movem: carros, gente, semáforo, chuva...) + elenco 2D integrado (tinta da luz, borda de luz, sombra, reflexo no
// molhado/água) + contorno de tinta + tone mapping. O elenco anda "em dois" (12 desenhos/s): só redesenha o cartão
// quando o desenho muda; câmera e trânsito ficam lisos.
// Uso: <ThreeCanvas ...><CenaViva nome="cruzamento" t={t} elenco={[...]} cam={(t, cams) => ...} /></ThreeCanvas>
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { Mat, Montado, V3 } from "./kitcenarios";
import { TODOS_CENARIOS, LUZ_TODOS } from "./kitcidade";
import { montaMoveis, Movel } from "./movimento";
import { moldura } from "./transicoes";
import { Outfit, FrontOpts } from "./toon";
import { bonecoMesh, olheParaCamera, sentarEm, NOINK } from "./integra";
import { emDois } from "./animacao";
import { InkPass } from "../tekit/ink";

export type NomeCenario = keyof typeof TODOS_CENARIOS;
export type CamK = { pos: V3; look: V3; fov: number };
export type Ator = {
  o: Outfit;
  /** desenho no tempo t (já "em dois") */
  f: (t: number) => FrontOpts;
  /** onde fica (sola) no tempo t; lugares = lugares do cenário */
  onde: (t: number, lugares: Record<string, V3>) => V3;
  /** altura do assento (m) quando senta num banco/cadeira */
  senta?: number;
  /** squash & stretch do cartão [x, y] (amassaEstica em animacao.ts); escala a partir da sola */
  escala?: (t: number) => [number, number];
  /** inclinação do corpo inteiro (rad, + = para a esquerda da tela): corrida, susto, empurrão */
  inclina?: (t: number) => number;
};
/** água parada no chão: reflexo mais forte */
const AGUA: Partial<Record<NomeCenario, number>> = { pierNevoa: 0.4, ponteRiacho: 0.25, piscina: 0.3 };

let brilhoT: THREE.Texture | null = null;
const brilhoTex = () => {
  if (brilhoT) return brilhoT;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (brilhoT = new THREE.CanvasTexture(c));
};

export const CenaViva: React.FC<{ nome: NomeCenario; t: number; elenco: Ator[]; cam?: (t: number, cams: Montado["cameras"]) => CamK; moldura?: boolean; desenhos?: number;
  /** ajusta ou tira (null) carros/pessoas do cenário nesta cena (ex.: tirar pedestres da calçada onde a câmera está) */
  moveis?: (m: Movel) => Movel | null }> = ({ nome, t, elenco, cam, moldura: comMoldura = false, desenhos = 12, moveis: ajusta }) => {
  const { camera, scene, gl, size } = useThree();
  const L = LUZ_TODOS[nome];
  const { root, r, cam0, moveis, atores } = useMemo(() => {
    const root = new THREE.Group(), lista: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
    const mats = new Map<string, THREE.Material>();
    const m: Mat = (k, p) => { let x = mats.get(k); if (!x) { x = new THREE.MeshLambertMaterial(p); mats.set(k, x); } return x; };
    const r: Montado = (TODOS_CENARIOS[nome] as unknown as (b: { add: (g: THREE.BufferGeometry, mt: THREE.Material) => void }, m: Mat, o: V3) => Montado)(
      { add: (geo, mat) => lista.push({ geo, mat }) }, m, [0, 0, 0]);
    let cam0 = Object.values(r.cameras)[0];
    if (comMoldura) { moldura({ add: (geo, mat) => lista.push({ geo, mat }) }, m, "porta", { ...cam0, pos: [cam0.pos[0], cam0.pos[1], cam0.pos[2] + 1.2], roll: 0 }, 0.3); cam0 = { ...cam0, pos: [cam0.pos[0], cam0.pos[1], cam0.pos[2] + 1.2] }; }
    for (const { geo, mat } of lista) { const me = new THREE.Mesh(geo, mat); if (mat.userData.noink) me.layers.set(NOINK); root.add(me); }
    for (const g of r.glows) {
      const rgba = g.col.match(/[\d.]+/g)!.map(Number), col = new THREE.Color(rgba[0] / 255, rgba[1] / 255, rgba[2] / 255);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex(), color: col, opacity: rgba[3], blending: THREE.AdditiveBlending, depthWrite: false }));
      s.position.set(...g.pos); s.scale.set(g.s, g.s, 1); s.layers.set(NOINK); root.add(s);
      const pl = new THREE.PointLight(col, 0.6 * g.s, 6); pl.position.set(...g.pos); root.add(pl);
    }
    root.add(new THREE.HemisphereLight(L.ceu, L.chao, L.intensidade));
    const sun = new THREE.DirectionalLight(L.cor, 0.7); sun.position.set(3, 6, 5); root.add(sun);
    const moveis = montaMoveis((r.movem ?? []).map((x) => (ajusta ? ajusta(x) : x)).filter((x): x is Movel => !!x), L.cor, L.forca, !!r.molhado); root.add(moveis.grupo);
    const reflexo = r.molhado ? 0.3 : AGUA[nome] ?? 0;
    const atores = elenco.map((a) => {
      const f0 = a.f(0), b = bonecoMesh({ ...a.o, rim: L.rim ?? a.o.rim }, { ...f0, ...(a.senta !== undefined ? { assento: sentarEm(a.senta).assento } : {}) }, L.cor, 2, L.forca, reflexo);
      root.add(b.grupo); return { a, b, ultimo: -1 };
    });
    return { root, r, cam0, moveis, atores };
    // o elenco é lido só na montagem (mude a key do componente para trocar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nome, L, comMoldura]);
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera)); c.addPass(new InkPass(scene, camera as THREE.PerspectiveCamera));
    c.addPass(new EffectPass(camera, new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })));
    return c;
  }, [gl, scene, camera]);
  useEffect(() => { gl.toneMapping = THREE.NoToneMapping; composer.setSize(size.width, size.height); }, [composer, size, gl]);
  useFrame(() => composer.render(), 1);
  scene.fog = new THREE.Fog(L.ceu, 18, 120);
  const c = camera as THREE.PerspectiveCamera, k = cam ? cam(t, r.cameras) : cam0;
  c.layers.enable(NOINK);
  c.position.set(...k.pos); c.lookAt(...k.look); c.fov = k.fov; c.near = 0.05; c.far = 300; c.updateProjectionMatrix(); c.updateMatrixWorld();
  moveis.atualiza(t, c);
  const td = emDois(t, desenhos);
  for (const at of atores) {
    const p = at.a.onde(t, r.lugares), y = at.a.senta !== undefined ? sentarEm(at.a.senta).y + (p[1] - at.a.senta) : p[1];
    at.b.grupo.position.set(p[0], y, p[2]);
    if (td !== at.ultimo) { at.ultimo = td; at.b.redesenha({ ...at.a.f(td), ...(at.a.senta !== undefined ? { assento: sentarEm(at.a.senta).assento } : {}) }); }
    olheParaCamera(at.b.card, c);
    // squash/stretch e inclinação também "em dois" (troca junto com o desenho)
    const [sx, sy] = at.a.escala ? at.a.escala(td) : [1, 1];
    at.b.card.scale.set(sx, sy, 1);
    at.b.card.rotation.z = at.a.inclina ? at.a.inclina(td) : 0;
  }
  return <primitive object={root} />;
};

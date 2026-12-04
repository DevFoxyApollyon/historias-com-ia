import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { CENARIOS, LUZ_CENARIO, Montado, Mat } from "./kitcenarios";
import { moldura } from "./transicoes";
import { Acabamento } from "./Acabamento";
import { GAROTO, GAROTA, FrontOpts, vida } from "./toon";
import { bonecoMesh, olheParaCamera, sentarEm, NOINK } from "./integra";
import { InkPass } from "../tekit/ink";

// Conferência dos cenários (composição "Cenarios", 1 cenário por quadro, na ordem de CENARIOS; o último quadro = quarto
// visto por uma moldura de porta). Igual a um vídeo de verdade: contorno de tinta no mundo (InkPass), boneco com a luz
// do cenário (LUZ_CENARIO), sombra de contato, borda de luz, névoa e Acabamento (grão/vinheta/luz).
// Render: npx remotion still src/index.ts Cenarios ../out/cenario_0.png --frame=0
export const NOMES = Object.keys(CENARIOS) as (keyof typeof CENARIOS)[];
const MOLD = NOMES.length;

// pose do casal em cada cenário (mostra sentar, chão, agachar, andar)
type Pose = { a: FrontOpts; b: FrontOpts | null; sentaA?: number; sentaB?: number; bLugar?: boolean };
const POSES: Partial<Record<keyof typeof CENARIOS, Pose>> = {
  carro: { a: { mode: "senta", expr: "linha" }, b: null },
  aviao: { a: { mode: "senta", expr: "olhaLado", look: 1 }, b: null },
  parqueOutono: { a: { mode: "anda", phase: 0.15, expr: "feliz", maos: "bolso" }, b: { mode: "anda", phase: 0.65, expr: "gatinho", mascote: "ombro" } },
  campoFlores: { a: { mode: "chao", expr: "pensativo" }, b: { mode: "chao", expr: "linha" } },
  bosquePorDoSol: { a: { expr: "olhosGrandes", maos: "segurar" }, b: { expr: "piscadinha", maos: "paz" } },
  telhadoEstrelas: { a: { mode: "chao", expr: "estrelas" }, b: { mode: "chao", expr: "apaixonado" } },
  posteBanco: { a: { mode: "senta", expr: "olhaBaixo" }, b: { mode: "senta", expr: "envergonhado" }, sentaA: 0.48, sentaB: 0.48, bLugar: true },
  tremNoite: { a: { mode: "senta", expr: "tedio", maos: "orelha" }, b: { mode: "senta", expr: "linha" }, sentaA: 0.45, sentaB: 0.45, bLugar: true },
  balancoMar: { a: { mode: "senta", expr: "feliz", mascote: "cabeca" }, b: { expr: "feliz", maos: "camera" }, sentaA: 1.02 },
  ponteRiacho: { a: { mode: "agacha", expr: "olhosGrandes" }, b: { expr: "gatinho", maos: "pazDupla" } },
  escadaNuvem: { a: { mode: "anda", phase: 0.4, expr: "determined" }, b: { mode: "anda", phase: 0.9, expr: "feliz" } },
  pierNevoa: { a: { expr: "choro" }, b: null },
  plataformaNeve: { a: { expr: "assustado", neve: true }, b: { expr: "emburrado", neve: true, maos: "cruzados" } },
  cafeChuva: { a: { expr: "emburrado", maos: "cruzados" }, b: { expr: "feliz", fala: 0.8 } },
  festa: { a: { expr: "feliz", pulo: 0.4, maos: "acenar" }, b: { expr: "estrelas", maos: "pazDupla" } },
};

const brilhoTex = (() => { let t: THREE.Texture | null = null; return () => {
  if (t) return t;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (t = new THREE.CanvasTexture(c));
}; })();

const Cena: React.FC<{ i: number }> = ({ i }) => {
  const { camera, scene, gl, size } = useThree();
  const nome = NOMES[i === MOLD ? 0 : i], L = LUZ_CENARIO[nome];
  const { root, cam, cards } = useMemo(() => {
    const root = new THREE.Group(), lista: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
    const mats = new Map<string, THREE.Material>();
    const m: Mat = (k, p) => { let x = mats.get(k); if (!x) { x = new THREE.MeshLambertMaterial(p); mats.set(k, x); } return x; };
    const r: Montado = (CENARIOS[nome] as (b: { add: (g: THREE.BufferGeometry, mt: THREE.Material) => void }, m: Mat, o: [number, number, number]) => Montado)(
      { add: (geo, mat) => lista.push({ geo, mat }) }, m, [0, 0, 0]);
    const cam0 = Object.values(r.cameras)[0];
    if (i === MOLD) moldura({ add: (geo, mat) => lista.push({ geo, mat }) }, m, "porta", { ...cam0, pos: [cam0.pos[0], cam0.pos[1], cam0.pos[2] + 1.2], roll: 0 }, 0.3);
    for (const { geo, mat } of lista) { const me = new THREE.Mesh(geo, mat); if (mat.userData.noink) me.layers.set(NOINK); root.add(me); }
    for (const g of r.glows) {
      const rgba = g.col.match(/[\d.]+/g)!.map(Number), col = new THREE.Color(rgba[0] / 255, rgba[1] / 255, rgba[2] / 255);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex(), color: col, opacity: rgba[3], blending: THREE.AdditiveBlending, depthWrite: false }));
      s.position.set(...g.pos); s.scale.set(g.s, g.s, 1); s.layers.set(NOINK); root.add(s);
      const pl = new THREE.PointLight(col, 0.6 * g.s, 6); pl.position.set(...g.pos); root.add(pl);
    }
    root.add(new THREE.HemisphereLight(L.ceu, L.chao, L.intensidade));
    const sun = new THREE.DirectionalLight(L.cor, 0.7); sun.position.set(3, 6, 5); root.add(sun);
    // o casal, com a luz do cenário (tinta + borda de luz) e sombra de contato
    const pz = POSES[nome] ?? { a: { expr: "smile_closed" }, b: { expr: "blush" } };
    const lug = Object.values(r.lugares), t = 0.8 + i * 0.37;
    const pos = (base: [number, number, number], senta?: number): [number, number, number] => senta !== undefined ? [base[0], sentarEm(senta).y + (base[1] - senta), base[2]] : base;
    const um = (o: typeof GAROTO, f: FrontOpts, p: [number, number, number], senta?: number) => {
      const op: FrontOpts = { ...vida(t, o.seed), ...f, ...(senta !== undefined ? { assento: sentarEm(senta).assento } : {}) };
      const b = bonecoMesh({ ...o, rim: L.rim ?? o.rim }, op, L.cor, 2, L.forca);
      b.grupo.position.set(...p); root.add(b.grupo); return b.card;
    };
    const quarto = nome === "quarto" || nome === "quartoManha";
    const cards = [um(GAROTO, pz.a, pos(quarto ? lug[2] : lug[0], pz.sentaA), pz.sentaA)];
    if (pz.b) {
      const a0 = quarto ? lug[2] : lug[0];
      const base: [number, number, number] = quarto ? lug[1] : pz.bLugar && lug[1] ? lug[1] : [a0[0] + 0.62, a0[1], a0[2] + 0.1];
      cards.push(um(GAROTA, pz.b, pos(base, pz.sentaB), pz.sentaB));
    }
    const cam = i === MOLD ? { ...cam0, pos: [cam0.pos[0], cam0.pos[1], cam0.pos[2] + 1.2] as [number, number, number] } : cam0;
    return { root, cam, cards };
  }, [i, nome, L]);
  // pós igual ao dos vídeos: render -> tinta no mundo -> tone mapping
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera)); c.addPass(new InkPass(scene, camera as THREE.PerspectiveCamera));
    c.addPass(new EffectPass(camera, new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })));
    return c;
  }, [gl, scene, camera]);
  useEffect(() => { gl.toneMapping = THREE.NoToneMapping; composer.setSize(size.width, size.height); }, [composer, size, gl]);
  useFrame(() => composer.render(), 1);
  scene.fog = new THREE.Fog(L.ceu, 18, 120);
  const c = camera as THREE.PerspectiveCamera;
  c.layers.enable(NOINK);
  c.position.set(...cam.pos); c.lookAt(...cam.look); c.fov = cam.fov; c.near = 0.05; c.far = 300; c.updateProjectionMatrix();
  for (const k of cards) olheParaCamera(k, c);
  return <primitive object={root} />;
};

export const Cenarios: React.FC = () => {
  const i = Math.min(MOLD, useCurrentFrame()), nome = NOMES[i === MOLD ? 0 : i], L = LUZ_CENARIO[nome];
  return (
    <AbsoluteFill style={{ background: L.ceu }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false }} camera={{ fov: 45 }}>
        <Cena i={i} />
      </ThreeCanvas>
      <Acabamento luz={L.rim ?? L.cor} canto={i % 2 ? "topoEsq" : "topoDir"} nevoa={L.chao} forca={0.45} />
      <div style={{ position: "absolute", left: 30, top: 30, color: "#ffd84a", font: "800 44px Inter, 'Segoe UI', Arial", textShadow: "0 2px 8px #000" }}>{i === MOLD ? "moldura" : nome}</div>
    </AbsoluteFill>
  );
};

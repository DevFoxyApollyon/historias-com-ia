import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CENARIOS, Montado, Mat } from "./kitcenarios";
import { moldura } from "./transicoes";
import { Acabamento } from "./Acabamento";
import { Pen, bodyFront, GAROTO, GAROTA, Outfit, FrontOpts } from "./toon";

// Conferência dos cenários (composição "Cenarios", 1 cenário por quadro: 0 quarto, 1 carro, 2 piscina, 3 rua neon,
// 4 teatro, 5 cozinha, 6 estacao, 7 aviao, 8 praia, 9 terraco, 10 pontoOnibus, 11 festa, 12 parqueOutono, 13 campoFlores,
// 14 bosquePorDoSol, 15 = quarto pela moldura de porta). Luz simples + névoa + Acabamento (grão/vinheta/luz); sem contorno de tinta.
// Render: npx remotion still src/index.ts Cenarios ../out/cenario_0.png --frame=0
const NOMES = ["quarto", "carro", "piscina", "ruaNeon", "teatro", "cozinha", "estacao", "aviao", "praia", "terraco", "pontoOnibus", "festa", "parqueOutono", "campoFlores", "bosquePorDoSol"] as const;
const MOLD = NOMES.length; // último quadro: o quarto visto por uma moldura de porta (quadro dentro do quadro)
const FUNDO = ["#1a1f44", "#0e0e1e", "#0c1a3a", "#1a0f3a", "#2a0a10", "#e8e0d0", "#1a1a22", "#2a2a3a", "#0e1430", "#14183a", "#101420", "#2a1a3a", "#f0b050", "#0c1a4a", "#ff9a40", "#1a1f44"];
// luz do acabamento e névoa por cenário
const LUZ = ["#ffb070", "#ff7060", "#7ae0ff", "#ff60c0", "#ff9050", "#fff0c0", "#ffd080", "#ffc070", "#80a0ff", "#ffb070", "#ffd080", "#ff80c0", "#ffd070", "#a0c0ff", "#ff9a40", "#ffb070"];
const SU = 0.00216;

const boneco = (o: Outfit, f: FrontOpts) => {
  const c = document.createElement("canvas"); c.width = 1200; c.height = 2000; const gc = c.getContext("2d")!; gc.scale(2, 2);
  bodyFront(new Pen(gc), o, { mode: "stand", idle: 0.5, ...f });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU).translate(0, (975 - 500) * SU, 0);
  const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5 }));
  me.userData.boneco = true;
  return me;
};
const brilhoTex = (() => { let t: THREE.Texture | null = null; return () => {
  if (t) return t;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (t = new THREE.CanvasTexture(c));
}; })();

const Cena: React.FC<{ i: number }> = ({ i }) => {
  const { camera } = useThree();
  const { root, cam } = useMemo(() => {
    const root = new THREE.Group(), lista: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
    const mats = new Map<string, THREE.Material>();
    const m: Mat = (k, p) => { let x = mats.get(k); if (!x) { x = new THREE.MeshLambertMaterial(p); mats.set(k, x); } return x; };
    const k = i === MOLD ? 0 : i;
    const r: Montado = (CENARIOS[NOMES[k]] as (b: { add: (g: THREE.BufferGeometry, mt: THREE.Material) => void }, m: Mat, o: [number, number, number]) => Montado)(
      { add: (geo, mat) => lista.push({ geo, mat }) }, m, [0, 0, 0]);
    const cam0 = Object.values(r.cameras)[0];
    if (i === MOLD) moldura({ add: (geo, mat) => lista.push({ geo, mat }) }, m, "porta", { ...cam0, pos: [cam0.pos[0], cam0.pos[1], cam0.pos[2] + 1.2], roll: 0 }, 0.3);
    for (const { geo, mat } of lista) root.add(new THREE.Mesh(geo, mat));
    for (const gl of r.glows) {
      const rgba = gl.col.match(/[\d.]+/g)!.map(Number);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex(), color: new THREE.Color(rgba[0] / 255, rgba[1] / 255, rgba[2] / 255), opacity: rgba[3], blending: THREE.AdditiveBlending, depthWrite: false }));
      s.position.set(...gl.pos); s.scale.set(gl.s, gl.s, 1); root.add(s);
      const pl = new THREE.PointLight(new THREE.Color(rgba[0] / 255, rgba[1] / 255, rgba[2] / 255), 0.6 * gl.s, 6); pl.position.set(...gl.pos); root.add(pl);
    }
    root.add(new THREE.HemisphereLight(k >= 12 ? LUZ[k] : "#c8c8ff", "#40304a", i === 5 ? 1.6 : i === 7 ? 1.2 : k >= 12 ? 1.3 : 0.9));
    root.userData.fog = FUNDO[i];
    const sun = new THREE.DirectionalLight("#ffffff", i === 5 ? 1.4 : i === 7 ? 1.0 : 0.6); sun.position.set(3, 6, 5); root.add(sun);
    // o casal em cada cenário, para conferir escala
    const L = k === 0 ? [r.lugares.centro, r.lugares.janela] : Object.values(r.lugares);
    const a = boneco(GAROTO, { expr: "smile_closed", ...(i === 1 || i === 7 ? { mode: "sit" } : {}) }), b = boneco(GAROTA, { expr: "blush", ...(i === 7 ? { mode: "sit" } : {}) });
    a.position.set(...L[0]); root.add(a);
    if (i !== 1) { b.position.set(L[0][0] + 0.55, k === 0 ? 0 : L[0][1], L[0][2] + 0.1); if (k === 0) b.position.set(...L[1]); if (i === 7) b.position.set(...L[2]); root.add(b); }
    const cam = i === MOLD ? { ...cam0, pos: [cam0.pos[0], cam0.pos[1], cam0.pos[2] + 1.2] as [number, number, number] } : cam0;
    return { root, cam };
  }, [i]);
  const { scene } = useThree();
  scene.fog = new THREE.Fog(root.userData.fog, 9, 45);
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...cam.pos); c.lookAt(...cam.look); c.fov = cam.fov; c.near = 0.05; c.far = 300; c.updateProjectionMatrix();
  for (const o of root.children) if (o.userData.boneco) o.lookAt(c.position.x, o.position.y, c.position.z);
  return <primitive object={root} />;
};

export const Cenarios: React.FC = () => {
  const i = Math.min(MOLD, useCurrentFrame());
  return (
    <AbsoluteFill style={{ background: FUNDO[i] }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: true }} camera={{ fov: 45 }}>
        <Cena i={i} />
      </ThreeCanvas>
      <Acabamento luz={LUZ[i]} canto={i % 2 ? "topoEsq" : "topoDir"} nevoa={FUNDO[i]} />
      <div style={{ position: "absolute", left: 30, top: 30, color: "#ffd84a", font: "800 44px Inter, 'Segoe UI', Arial", textShadow: "0 2px 8px #000" }}>{i === MOLD ? "moldura" : NOMES[i]}</div>
    </AbsoluteFill>
  );
};

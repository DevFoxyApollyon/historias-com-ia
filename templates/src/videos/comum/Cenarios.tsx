import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CENARIOS, Montado, Mat } from "./kitcenarios";
import { Pen, bodyFront, GAROTO, GAROTA, Outfit, FrontOpts } from "./toon";

// Conferência dos cenários (composição "Cenarios", 1 cenário por quadro: 0 quarto, 1 carro, 2 piscina, 3 rua neon,
// 4 teatro, 5 cozinha). Luz simples e sem tinta/pós: serve para ver composição, escala e objetos, não o look final.
// Render: npx remotion still src/index.ts Cenarios ../out/cenario_0.png --frame=0
const NOMES = ["quarto", "carro", "piscina", "ruaNeon", "teatro", "cozinha"] as const;
const FUNDO = ["#1a1f44", "#0e0e1e", "#0c1a3a", "#1a0f3a", "#2a0a10", "#e8e0d0"];
const SU = 0.00216;

const boneco = (o: Outfit, f: FrontOpts) => {
  const c = document.createElement("canvas"); c.width = 600; c.height = 1000;
  bodyFront(new Pen(c.getContext("2d")!), o, { mode: "stand", seed: 3, ...f });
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
    const r: Montado = (CENARIOS[NOMES[i]] as (b: { add: (g: THREE.BufferGeometry, mt: THREE.Material) => void }, m: Mat, o: [number, number, number]) => Montado)(
      { add: (geo, mat) => lista.push({ geo, mat }) }, m, [0, 0, 0]);
    for (const { geo, mat } of lista) root.add(new THREE.Mesh(geo, mat));
    for (const gl of r.glows) {
      const rgba = gl.col.match(/[\d.]+/g)!.map(Number);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex(), color: new THREE.Color(rgba[0] / 255, rgba[1] / 255, rgba[2] / 255), opacity: rgba[3], blending: THREE.AdditiveBlending, depthWrite: false }));
      s.position.set(...gl.pos); s.scale.set(gl.s, gl.s, 1); root.add(s);
      const pl = new THREE.PointLight(new THREE.Color(rgba[0] / 255, rgba[1] / 255, rgba[2] / 255), 0.6 * gl.s, 6); pl.position.set(...gl.pos); root.add(pl);
    }
    root.add(new THREE.HemisphereLight("#c8c8ff", "#40304a", i === 5 ? 1.6 : 0.9));
    const sun = new THREE.DirectionalLight("#ffffff", i === 5 ? 1.4 : 0.6); sun.position.set(3, 6, 5); root.add(sun);
    // o casal em cada cenário, para conferir escala
    const L = i === 0 ? [r.lugares.centro, r.lugares.janela] : Object.values(r.lugares);
    const a = boneco(GAROTO, { expr: "smile_closed", ...(i === 1 ? { mode: "sit" } : {}) }), b = boneco(GAROTA, { expr: "blush" });
    a.position.set(...L[0]); root.add(a);
    if (i !== 1) { b.position.set(L[0][0] + 0.55, i === 0 ? 0 : L[0][1], L[0][2] + 0.1); if (i === 0) b.position.set(...L[1]); root.add(b); }
    const cam = Object.values(r.cameras)[0];
    return { root, cam };
  }, [i]);
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...cam.pos); c.lookAt(...cam.look); c.fov = cam.fov; c.near = 0.05; c.far = 300; c.updateProjectionMatrix();
  for (const o of root.children) if (o.userData.boneco) o.lookAt(c.position.x, o.position.y, c.position.z);
  return <primitive object={root} />;
};

export const Cenarios: React.FC = () => {
  const i = Math.min(5, useCurrentFrame());
  return (
    <AbsoluteFill style={{ background: FUNDO[i] }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: true }} camera={{ fov: 45 }}>
        <Cena i={i} />
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 30, top: 30, color: "#ffd84a", font: "800 44px Inter, 'Segoe UI', Arial", textShadow: "0 2px 8px #000" }}>{NOMES[i]}</div>
    </AbsoluteFill>
  );
};

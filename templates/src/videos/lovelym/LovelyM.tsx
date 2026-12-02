// "Lovely: a janela da frente" (2D characters in a 3D night street). Post chain inherited from the Pisa template.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per shot from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size, so stills at --scale 0.5 and the 1440x2560 final match.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, SHOTS, layersAt, dofAt, FPS, flashAt, darkAt } from "./story";
import { TextLayer } from "../lovely/Lovely";

export const LOVELYM_FRAMES = TOTAL;

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only (depth.md 6.4). Its MIP chain always starts at 540x960 (half of 1080x1920),
 *  whatever the output size, so the glow keeps the same size relative to the frame (e-fold ~30 px at 1080p,
 *  ~1.5 % of the frame height) at 540, 1080 and 1440 widths. ADD blend: HDR-safe (SCREEN darkens values > 1). */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("lovely kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }), // film grain, OFF by default (inputProps post.grain): the reference measures no grain and it quadruples the file size
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  // post chain built directly on postprocessing's EffectComposer (the @react-three/postprocessing wrapper renders
  // nothing with r3f 9 / postprocessing 6.39): ink -> lens pre -> lens main -> [bloom, tone, grade, grain]
  const gl = useThree((st) => st.gl);
  const size = useThree((st) => st.size);
  const nopost = (getInputProps() as { nopost?: boolean }).nopost;
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    if (on.ink) c.addPass(fx.ink);
    if (on.lens && on.pre) c.addPass(new EffectPass(camera, fx.lens.pre));
    if (on.lens) c.addPass(new EffectPass(camera, fx.lens.main));
    const last = [...(on.bloom ? [fx.bloom] : []), fx.tone, ...(on.grade ? [fx.grade] : []), ...(on.grain ? [fx.grain] : [])];
    c.addPass(new EffectPass(camera, ...last));
    return c;
  }, [gl, scene, camera, fx, on]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useEffect(() => () => { composer.removeAllPasses(); }, [composer]);
  useFrame((_, dt) => { if (nopost) gl.render(scene, camera); else composer.render(dt); }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f; // deterministic per frame
  return (
    <>
      <primitive object={world.root} dispose={null} />
    </>
  );
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size (R3F clamps dpr to >= 1 by default) */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ alpha: false, antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// on-screen text, timed to the narration (audio/lovely-musica/legendas.json)
const TEXT = {
  total: TOTAL / FPS,
  card: [3.0, 6.6] as [number, number],
  scenes: SHOTS.map((x) => [x.a / FPS, x.b / FPS] as [number, number]),
  labels: [
    [0.06, 2.5, "LOVELY."], [2.67, 7.0, "PRESA."], [7.21, 13.9, "A SAÍDA?"], [13.94, 17.4, "ELA MORA ALI."], [17.5, 24.0, "BEM-VINDA."],
    [24.11, 29.4, "VIRA CASA."], [29.51, 32.4, "ELE TAMBÉM."], [32.5, 36.9, "UM DIA."], [37.04, 41.0, "MEDO."], [41.13, 44.8, "SEM ESCONDERIJO."],
    [44.87, 49.4, "LOVELY = “LINDO”."], [49.44, 53.3, "NÃO É."], [53.36, 56.6, "2018."], [56.68, 59.5, "16 ANOS."],
    [59.65, 63.7, "LÁ DENTRO."], [63.85, 72, "VOCÊ NÃO TÁ SÓ."],
  ] as [number, number, string][],
  subs: [
    [0.06, "Essa é a história que Lovely conta."],
    [2.67, "Ela vive presa num lugar que ninguém vê:"],
    [5.2, "dentro da própria cabeça."],
    [7.21, "Um dia,"],
    [7.68, "ela jura que achou a saída."],
    [9.9, "A porta abre,"],
    [10.91, "a luz entra,"],
    [11.85, "e ela quase acredita."],
    [13.94, "Mas a tristeza não é visita."],
    [16.24, "Ela mora ali."],
    [17.5, "E quando a porta fecha de novo,"],
    [19.31, "o escuro não assusta mais."],
    [21.19, "Ele recebe ela como quem diz:"],
    [22.95, "bem-vinda de volta."],
    [24.11, "Porque o pior da depressão é isso:"],
    [26.48, "o lugar que machuca começa a parecer casa."],
    [29.51, "Do outro lado da rua,"],
    [30.74, "ele sente a mesma coisa."],
    [32.5, "Ele não pede muito."],
    [33.69, "Só sair dali um dia,"],
    [34.94, "nem que leve a vida inteira."],
    [37.04, "Ele quer se sentir vivo,"],
    [38.71, "mas lá fora o medo é maior que a vontade."],
    [41.13, "Procura um lugar pra se esconder,"],
    [43.08, "e não encontra nenhum."],
    [44.87, "Lovely quer dizer \"lindo\"."],
    [46.85, "E eles cantam que é lindo ficar sozinho."],
    [49.44, "Não é."],
    [50.22, "É o jeito que a cabeça acha pra aceitar a prisão."],
    [53.36, "A música saiu em 2018,"],
    [54.82, "na trilha de 13 Reasons Why,"],
    [56.68, "quando a Billie tinha só dezesseis anos."],
    [59.65, "E ela não termina com uma saída."],
    [61.55, "Termina com os dois ainda lá dentro."],
    [63.85, "Talvez por isso tanta gente se reconheça nela."],
    [66.9, "Se você já se sentiu assim,"],
    [68.72, "você não tá sozinho."],
  ] as [number, string][],
};

/** silent picture: 3D shots + lightning flash + on-screen text */
export const LovelyM: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const fl = flashAt(f);
  return (
    <AbsoluteFill style={{ background: "#0b0e2a" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {darkAt(f) > 0 && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(8,8,30,0.15) 30%, rgba(4,4,18,0.85) 100%)", opacity: darkAt(f) }} />}
      {fl > 0 && <AbsoluteFill style={{ background: "#e8eeff", opacity: fl * 0.75 }} />}
      <TextLayer data={TEXT} />
    </AbsoluteFill>
  );
};

/** audio only (rendered separately, then muxed): narration, plus the song under it when musica = true */
export const LovelyMAudio: React.FC<{ musica: boolean; musicStart: number }> = ({ musica, musicStart }) => {
  const end = TOTAL;
  const vol = (fr: number) => interpolate(fr, [0, 8, 70.0 * FPS, 70.4 * FPS, end - 14, end], [0, 0.16, 0.16, 0.45, 0.45, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Audio src={staticFile("lovely-musica/narracao.mp3")} />
      {musica && <Audio src={staticFile("lovely-musica/musica.m4a")} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

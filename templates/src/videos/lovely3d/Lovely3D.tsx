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
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, SHOTS, layersAt, dofAt, FPS } from "./story";
import { ScenePhone, TextLayer } from "../lovely/Lovely";

export const LOVELY3D_FRAMES = TOTAL;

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

// on-screen text, timed to the narration (audio/lovely3d/narracao_trechos.json)
const TEXT = {
  total: TOTAL / FPS,
  card: [12.3, 15.0] as [number, number],
  scenes: SHOTS.map((x) => [x.a / FPS, x.b / FPS] as [number, number]),
  labels: [
    [0.1, 3.2, "TODA NOITE."], [3.3, 6.1, "TÁ TUDO BEM?"], [7.8, 8.8, "MENTIRA."], [8.9, 12, "PRESA."], [12.1, 15, "SEM SAÍDA."],
    [15.2, 18.3, "DO OUTRO LADO."], [18.4, 21.3, "ELE TAMBÉM."], [21.5, 25.6, "LOVELY = “LINDO”."], [25.8, 28.0, "VOCÊ TAMBÉM?"],
    [28.0, 29.5, "TAMBÉM."], [29.6, 33.9, "JUNTOS."], [34.1, 38.5, "E VOCÊ?"],
  ] as [number, number, string][],
  subs: [
    [0.07, "Toda noite,"], [1.0, "ela some"], [1.7, "dentro do próprio quarto."],
    [3.37, "O celular vibra:"], [4.64, "alguém perguntando dela."],
    [6.3, "Ela responde"], [6.9, "o de sempre:"], [7.87, "“tô ótima”."],
    [8.92, "Só que o quarto"], [9.85, "parece ficar menor"], [10.85, "a cada noite."],
    [12.15, "Ela queria sair,"], [13.2, "mas nem sabe"], [14.0, "pra onde iria."],
    [15.22, "Na janela da frente,"], [16.4, "tem alguém"], [17.1, "igualzinho a ela."],
    [18.47, "Ele também"], [19.2, "responde todo mundo"], [20.3, "com “tô bem”."],
    [21.54, "O nome da música"], [22.5, "é uma ironia:"], [23.71, "“que lindo”"], [24.4, "ficar preso assim."],
    [25.76, "Então ela arrisca"], [26.7, "uma pergunta no vidro."], [28.08, "Ele responde na hora."],
    [29.66, "A tristeza"], [30.4, "não foi embora."], [31.74, "Mas agora,"], [32.5, "são dois aguentando."],
    [34.13, "E você?"], [35.07, "Tem alguém"], [35.8, "na janela da frente?"],
  ] as [number, string][],
};
const INSERT = SHOTS.find((x) => x.crowd === "insert")!;

/** silent picture: 3D shots + the 2D phone insert + on-screen text */
export const Lovely3D: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const insert = f >= INSERT.a && f < INSERT.b;
  return (
    <AbsoluteFill style={{ background: "#0b0e2a" }}>
      {!insert && layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      <Sequence from={INSERT.a} durationInFrames={INSERT.b - INSERT.a}><ScenePhone reply={7.87 - INSERT.a / FPS} /></Sequence>
      <TextLayer data={TEXT} />
    </AbsoluteFill>
  );
};

/** audio only (rendered separately, then muxed): narration, plus the song under it when musica = true.
 *  musicStart = second of musica.m4a where the video starts. Files live in public/lovely3d/ (not in git). */
export const Lovely3DAudio: React.FC<{ musica: boolean; musicStart: number }> = ({ musica, musicStart }) => {
  const end = TOTAL;
  const vol = (fr: number) => interpolate(fr, [0, 8, 36.6 * FPS, 37.0 * FPS, end - 14, end], [0, 0.16, 0.16, 0.45, 0.45, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Audio src={staticFile("lovely3d/narracao.mp3")} />
      {musica && <Audio src={staticFile("lovely3d/musica.m4a")} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

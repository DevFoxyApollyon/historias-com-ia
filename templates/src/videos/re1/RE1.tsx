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
import { TOTAL, SHOTS, layersAt, dofAt, FPS, flashAt } from "./story";
import { TextLayer } from "../lovely/Lovely";

export const RE1_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("re1 kit"));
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

// on-screen text, timed to the narration (audio/resident-evil-1/legendas.json)
const TEXT = {
  total: TOTAL / FPS,
  card: [0, 0] as [number, number],
  credit: "RESIDENT EVIL 1 / A HISTÓRIA",
  cardInfo: null,
  scenes: SHOTS.map((x) => [x.a / FPS, x.b / FPS] as [number, number]),
  labels: [
    [0.04, 7.2, "JULHO DE 1998."],
    [7.27, 12.5, "EQUIPE BRAVO."],
    [12.55, 17.4, "EQUIPE ALPHA."],
    [17.43, 23.8, "CÃES."],
    [23.86, 28.8, "A MANSÃO."],
    [28.82, 31.7, "SILÊNCIO."],
    [31.73, 37.0, "NO CORREDOR."],
    [37.03, 42.5, "TRANCADA."],
    [42.6, 49.1, "O SEGREDO."],
    [49.17, 53.0, "T-VÍRUS."],
    [53.01, 56.9, "TRAIDOR."],
    [56.94, 61.5, "A ARMA FINAL."],
    [61.52, 66.0, "SEM DONO."],
    [66.04, 73.2, "O TELHADO."],
    [73.28, 79.1, "1996."],
    [79.17, 85.7, "A LIÇÃO."],
    [85.73, 87.4, "OS PAPÉIS."],
    [87.47, 91.5, "E VOCÊ?"],
  ] as [number, number, string][],
  subs: [
    [0.04, "Julho de 1998."],
    [1.27, "Nas montanhas perto de Raccoon City,"],
    [4.89, "pessoas começam a aparecer mortas."],
    [7.27, "A polícia manda a equipe Bravo dos S.T.A.R.S."],
    [9.93, "investigar."],
    [11.19, "E ninguém volta."],
    [12.55, "Então vai a equipe Alpha: Chris, Jill,"],
    [15.32, "Barry e o capitão Wesker."],
    [17.43, "Mal pousam,"],
    [18.3, "cães deformados atacam."],
    [20.33, "Um deles morre ali mesmo,"],
    [21.64, "e o piloto foge com o helicóptero."],
    [23.86, "Sem saída,"],
    [24.51, "eles correm para a única luz da floresta:"],
    [27.03, "uma mansão abandonada."],
    [28.82, "Lá dentro,"],
    [29.52, "o silêncio é pior que os cães."],
    [31.73, "No corredor,"],
    [32.46, "alguém está ajoelhado."],
    [34.17, "Ele vira devagar."],
    [35.71, "E não é mais gente."],
    [37.03, "A mansão é uma armadilha:"],
    [38.76, "portas trancadas,"],
    [39.97, "enigmas e criaturas em cada sala."],
    [42.6, "Debaixo dela,"],
    [43.4, "eles descobrem a verdade:"],
    [45.12, "um laboratório secreto da Umbrella,"],
    [47.07, "a empresa que manda na cidade."],
    [49.17, "Foi ali que criaram o T-vírus,"],
    [50.96, "que transforma pessoas em monstros."],
    [53.01, "E o pior:"],
    [54.03, "Wesker trabalhava para a Umbrella o tempo todo."],
    [56.94, "Ele levou a própria equipe até lá só para testar a arma final,"],
    [60.45, "o Tyrant."],
    [61.52, "Mas a criatura não reconhece dono."],
    [63.63, "E ataca justamente quem a acordou."],
    [66.04, "No telhado,"],
    [66.77, "com a mansão prestes a explodir,"],
    [68.61, "o piloto volta,"],
    [69.55, "joga um lança-foguetes,"],
    [70.91, "e um tiro acaba com o pesadelo."],
    [73.28, "O jogo saiu em 1996,"],
    [74.52, "dirigido por Shinji Mikami,"],
    [76.14, "e popularizou um gênero inteiro:"],
    [78.03, "o survival horror."],
    [79.17, "Mas a lição dele ficou:"],
    [81.0, "às vezes,"],
    [82.54, "o monstro não é o que anda pelos corredores."],
    [85.73, "É quem assina os papéis."],
    [87.47, "E você,"],
    [88.25, "teria entrado na mansão?"],
  ] as [number, string][],
};

/** silent picture: 3D shots + flashes + on-screen text */
export const RE1: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const fl = flashAt(f);
  return (
    <AbsoluteFill style={{ background: "#0a0f1a" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }} />
      {fl > 0 && <AbsoluteFill style={{ background: "#fff1dc", opacity: fl * 0.8 }} />}
      <TextLayer data={TEXT} />
    </AbsoluteFill>
  );
};

/** audio only (rendered separately, then muxed): narration, plus a track under it when musica = true
 *  (public/resident-evil-1/musica.*: a track the user has the right to use, never the game's music) */
export const RE1Audio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = TOTAL;
  const vol = (fr: number) => interpolate(fr, [0, 15, 89.4 * FPS, 89.8 * FPS, end - 14, end], [0, 0.16, 0.16, 0.4, 0.4, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Audio src={staticFile("resident-evil-1/narracao.mp3")} />
      {musica && <Audio src={staticFile("resident-evil-1/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

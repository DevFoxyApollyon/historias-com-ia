// "Ela queria um cristal e achou o pai: a história de Shadows of Rose, Resident Evil Village" (2D characters in a 3D world). Post chain inherited from the Pisa template.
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
import { TOTAL, SHOTS, layersAt, dofAt, FPS, flashAt, T, rainAt, shotAt, Crowd, PUSH, REVEAL, SHATTER, WIN } from "./story";
import { TextLayer } from "../lovely/Lovely";
import { Banner } from "../comum/Banner";
import { Acabamento } from "../comum/Acabamento";
import { useTexto } from "../texto";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";

export const RE8SR_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("re8sr kit"));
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

// on-screen text: labels and subs come from public/resident-evil-8-shadows-of-rose/texto.json (not in git, see ../texto.ts) 
const TEXT = {
  total: TOTAL / FPS,
  card: [0, 0] as [number, number],
  credit: "SHADOWS OF ROSE / A HISTÓRIA",
  cardInfo: null,
  // one frame early: a subtitle that starts on a cut (the cut is rounded up to the frame) belongs to the new scene
  scenes: SHOTS.map((x) => [(x.a - 1) / FPS, (x.b - 1) / FPS] as [number, number]),
  labels: [] as [number, number, string][],
  subs: [] as [number, string][],
};

/** storm rain: 90 slanted streaks falling fast (deterministic per frame) */
const Rain: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {Array.from({ length: 90 }, (_, i) => {
      const h = (k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
      const len = 70 + 90 * h(2), sp = 70 + 40 * h(3), y = ((h(1) * 2200 + f * sp) % 2200) - 200, x = h(0) * 1300 - 100 - y * 0.18;
      return <div key={i} style={{ position: "absolute", left: x, top: y, width: 3, height: len, borderRadius: 2,
        background: "linear-gradient(180deg, rgba(210,225,255,0), rgba(210,225,255,0.45))", transform: "rotate(10deg)" }} />;
    })}
  </AbsoluteFill>
);

/** painted light over the 3D (comum/Acabamento): the colour and the corner it comes from, per scene */
const ACAB: Record<Crowd, { luz: string; canto: "topoEsq" | "topoDir" | "baixoEsq" | "baixoDir"; nevoa?: string }> = {
  hook: { luz: "#a8d8ff", canto: "topoDir", nevoa: "#14182a" }, rose: { luz: "#7a9aff", canto: "topoEsq", nevoa: "#14182a" }, mind: { luz: "#a0c070", canto: "topoDir", nevoa: "#141a10" },
  castle: { luz: "#ff7050", canto: "topoEsq", nevoa: "#1a1410" }, voice: { luz: "#ffc860", canto: "topoDir" }, dolls: { luz: "#80e0ff", canto: "topoEsq", nevoa: "#14202a" },
  bully: { luz: "#b088ff", canto: "topoDir", nevoa: "#18142a" }, letter: { luz: "#ffd890", canto: "topoEsq" }, eveline: { luz: "#c070ff", canto: "topoDir", nevoa: "#1a1424" },
  crystal: { luz: "#a8d8ff", canto: "topoEsq", nevoa: "#3a4068" }, miranda: { luz: "#ffc050", canto: "topoDir", nevoa: "#20182a" }, father: { luz: "#ffc860", canto: "topoEsq", nevoa: "#3a3048" },
  fim: { luz: "#ffb050", canto: "topoDir", nevoa: "#3a2a28" }, pride: { luz: "#ffc0a8", canto: "topoEsq", nevoa: "#e8d0d8" }, facts: { luz: "#c8c0ff", canto: "topoDir" },
  grave: { luz: "#ffc0a8", canto: "topoEsq", nevoa: "#e8d0d8" }, lesson: { luz: "#ffd090", canto: "topoDir", nevoa: "#e8d8c8" }, endq: { luz: "#fff0c8", canto: "topoEsq" },
};

/** silent picture: 3D shots + flashes + on-screen text */
export const RE8SR: React.FC = () => {
  const f = useCurrentFrame();
  const tx = useTexto("resident-evil-8-shadows-of-rose");
  const kit = useKit();
  if (!kit) return null;
  const fl = flashAt(f);
  const q = (s: number) => Math.round(s * FPS);
  return (
    <AbsoluteFill style={{ background: "#0a0f1a" }}>
      {/* style rule 37: shake on the beats, impact frames, emotion backgrounds */}
      <Tremor de={q(T.miranda)} ate={q(T.miranda + 0.3)} forca={14}><Tremor de={q(SHATTER)} ate={q(SHATTER + 0.35)} forca={18}><Tremor de={q(WIN)} ate={q(WIN + 0.25)} forca={12}>
        {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      </Tremor></Tremor></Tremor>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.45) 100%)" }} />
      <Acabamento {...ACAB[shotAt(f).crowd]} grao={0.05} vinheta={0.35} forca={0.3} seed={8} />
      {rainAt(f) && <Rain f={f} />}
      <FundoEmocao de={q(T.bullying)} ate={q(T.carta)} simbolo="nuvem" cor="#7a8ab8" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <FundoEmocao de={q(REVEAL + 0.15)} ate={q(T.ouve)} simbolo="!" cor="#f0c040" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <FundoEmocao de={q(T.orgulho + 0.1)} ate={q(T.game)} simbolo="coracao" cor="#f07a9a" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <Impacto de={q(PUSH)} x={540} y={850} cor="#ffe8a0" />
      <Impacto de={q(T.miranda)} x={420} y={900} />
      <Impacto de={q(REVEAL)} x={540} y={900} cor="#ffe8a0" />
      <Impacto de={q(SHATTER)} x={620} y={1100} cor="#cfeeff" />
      <Impacto de={q(WIN)} x={400} y={1000} dur={10} />
      {fl > 0 && <AbsoluteFill style={{ background: "#fff1dc", opacity: fl * 0.8 }} />}
      {!(getInputProps() as { semTexto?: boolean }).semTexto && <TextLayer data={{ ...TEXT, ...tx }} />}
      {!(getInputProps() as { semTexto?: boolean }).semTexto && (
        <Sequence from={Math.round(T.game * FPS)} durationInFrames={130} layout="none">
          <Banner titulo="Shadows of Rose" subtitulo="Capcom" detalhe="DLC de Village · PS4, PS5, Xbox e PC · 2022" imagem="resident-evil-8-shadows-of-rose/jogo.jpg" tipo="games" capitulo={8} progresso={0.85} duracao={130} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

/** audio only (rendered separately, then muxed): narration, plus a track under it when musica = true
 *  (public/resident-evil-8-shadows-of-rose/musica.*: a track the user has the right to use, never the game's music) */
export const RE8SRAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = TOTAL;
  const vol = (fr: number) => interpolate(fr, [0, 15, 70 * FPS, 71 * FPS, end - 14, end], [0, 0.07, 0.07, 0.25, 0.25, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Audio src={staticFile("resident-evil-8-shadows-of-rose/narracao.mp3")} />
      {musica && <Audio src={staticFile("resident-evil-8-shadows-of-rose/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

// "Ele salvou uma menina do fogo: a história de Silent Hill Origins" (2D characters in a 3D world). Post chain inherited from the Pisa template.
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
import { TOTAL, SHOTS, layersAt, dofAt, FPS, flashAt, T, rainAt, shotAt, Crowd, SWERVE, FOUND, FIGHT, JOIN, SEAL } from "./story";
import { TextLayer } from "../lovely/Lovely";
import { Banner } from "../comum/Banner";
import { Acabamento } from "../comum/Acabamento";
import { useTexto } from "../texto";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";

export const SH0_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("sh0 kit"));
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

// on-screen text: labels and subs come from public/silent-hill-origins/texto.json (not in git, see ../texto.ts) 
const TEXT = {
  total: TOTAL / FPS,
  card: [0, 0] as [number, number],
  credit: "SILENT HILL: ORIGINS / A HISTÓRIA",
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
  hook: { luz: "#ff8a40", canto: "baixoDir", nevoa: "#2a120a" }, drive: { luz: "#a8c0ff", canto: "topoDir", nevoa: "#141a2a" }, girl: { luz: "#fff0c8", canto: "topoEsq", nevoa: "#1a1a28" },
  fire: { luz: "#ff7a30", canto: "baixoEsq", nevoa: "#2a120a" }, faint: { luz: "#c070ff", canto: "topoDir", nevoa: "#1a1024" }, town: { luz: "#e0e0f0", canto: "topoEsq", nevoa: "#9a9ca8" },
  cult: { luz: "#c060ff", canto: "topoDir", nevoa: "#1a1024" }, memory: { luz: "#8aa0ff", canto: "topoEsq", nevoa: "#3a3e50" }, mother: { luz: "#80e0ff", canto: "topoDir", nevoa: "#14202a" },
  father: { luz: "#ffb090", canto: "topoEsq", nevoa: "#2a1a1e" }, both: { luz: "#ff5040", canto: "topoDir", nevoa: "#2a0e0e" }, flauros: { luz: "#ffd070", canto: "topoEsq", nevoa: "#8a8070" },
  ritual: { luz: "#ff6040", canto: "topoDir", nevoa: "#2a0e0e" }, baby: { luz: "#ffe0a0", canto: "topoEsq", nevoa: "#20142a" }, leave: { luz: "#ffc0a8", canto: "topoDir", nevoa: "#e8d0d0" },
  facts: { luz: "#c8c0ff", canto: "topoEsq" }, week: { luz: "#fff0c8", canto: "topoDir" }, cheryl: { luz: "#ffd090", canto: "topoEsq" },
  end: { luz: "#ffc0a8", canto: "topoDir", nevoa: "#e8d0d0" }, endq: { luz: "#fff0c8", canto: "topoEsq" },
};

/** silent picture: 3D shots + flashes + on-screen text */
export const SH0: React.FC = () => {
  const f = useCurrentFrame();
  const tx = useTexto("silent-hill-origins");
  const kit = useKit();
  if (!kit) return null;
  const fl = flashAt(f);
  const q = (s: number) => Math.round(s * FPS);
  return (
    <AbsoluteFill style={{ background: "#0a0f1a" }}>
      {/* style rule 37: shake on the beats, impact frames, emotion backgrounds */}
      <Tremor de={q(SWERVE)} ate={q(SWERVE + 0.35)} forca={16}><Tremor de={q(FIGHT)} ate={q(FIGHT + 0.3)} forca={12}><Tremor de={q(SEAL)} ate={q(SEAL + 0.45)} forca={20}>
        {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      </Tremor></Tremor></Tremor>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.45) 100%)" }} />
      <Acabamento {...ACAB[shotAt(f).crowd]} grao={0.05} vinheta={0.35} forca={0.3} seed={8} />
      {rainAt(f) && <Rain f={f} />}
      <FundoEmocao de={q(T.queimada + 0.1)} ate={q(T.alessa)} simbolo="!" cor="#e8503a" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <FundoEmocao de={q(T.mae + 0.6)} ate={q(T.internada)} simbolo="nuvem" cor="#6a7ab0" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <FundoEmocao de={q(T.cheryl + 0.1)} ate={q(T.atras)} simbolo="coracao" cor="#f07a9a" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <Impacto de={q(SWERVE)} x={540} y={900} cor="#fff0c0" />
      <Impacto de={q(FOUND)} x={540} y={1100} cor="#ffb070" />
      <Impacto de={q(FIGHT)} x={540} y={950} />
      <Impacto de={q(JOIN)} x={600} y={1000} cor="#ffe08a" />
      <Impacto de={q(SEAL)} x={560} y={850} cor="#ffd870" dur={10} />
      {fl > 0 && <AbsoluteFill style={{ background: "#fff1dc", opacity: fl * 0.8 }} />}
      {!(getInputProps() as { semTexto?: boolean }).semTexto && <TextLayer data={{ ...TEXT, ...tx }} />}
      {!(getInputProps() as { semTexto?: boolean }).semTexto && (
        <Sequence from={Math.round(T.origins * FPS)} durationInFrames={150} layout="none">
          <Banner titulo="Silent Hill: Origins" subtitulo="Climax / Konami" detalhe="PSP e PS2 · 2007" imagem="silent-hill-origins/jogo.jpg" tipo="games" capitulo={0} progresso={0.05} duracao={150} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

/** audio only (rendered separately, then muxed): narration, plus a track under it when musica = true
 *  (public/silent-hill-origins/musica.*: a track the user has the right to use, never the game's music) */
export const SH0Audio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = TOTAL;
  const vol = (fr: number) => interpolate(fr, [0, 15, 70 * FPS, 71 * FPS, end - 14, end], [0, 0.07, 0.07, 0.25, 0.25, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Audio src={staticFile("silent-hill-origins/narracao.mp3")} />
      {musica && <Audio src={staticFile("silent-hill-origins/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

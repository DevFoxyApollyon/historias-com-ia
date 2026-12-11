// "A Umbrella apagou a memória dela e ela saiu viva: a história de Resident Evil Outbreak File #2" (2D characters in a 3D world). Post chain inherited from the Pisa template.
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
import { TOTAL, SHOTS, layersAt, dofAt, FPS, flashAt, alarmAt, T, rainAt, shotAt, Crowd, SHOT, BOOMT, MISSILE, ON } from "./story";
import { TextLayer } from "../lovely/Lovely";
import { Banner } from "../comum/Banner";
import { Acabamento } from "../comum/Acabamento";
import { useTexto } from "../texto";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";

export const REF2_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("reof2 kit"));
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

// on-screen text: labels and subs come from public/resident-evil-outbreak-file-2/texto.json (not in git, see ../texto.ts)
const TEXT = {
  total: TOTAL / FPS,
  card: [0, 0] as [number, number],
  credit: "RESIDENT EVIL OUTBREAK FILE #2 / A HISTÓRIA",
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

/** the virus gauge (the game's T-virus meter, drawn by us): it climbs while the narration says "ele sobe um pouco mais" */
const Virus: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  if (t < T.virus || t >= T.zoo) return null;
  const k = interpolate(t, [T.virus, T.sobe, T.zoo], [0.18, 0.34, 0.62], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pop = interpolate(t, [T.virus, T.virus + 0.25], [0.6, 1], { extrapolateRight: "clamp" });
  const pulse = 0.75 + 0.25 * Math.sin(t * 10);
  return (
    <div style={{ position: "absolute", left: 140, top: 330, width: 800, transform: `scale(${pop})`, transformOrigin: "50% 50%" }}>
      <div style={{ fontFamily: "Arial Black, Arial", fontWeight: 900, fontSize: 54, color: "#fff", WebkitTextStroke: "10px #241726", paintOrder: "stroke", letterSpacing: 2 }}>VÍRUS {Math.round(k * 100)}%</div>
      <div style={{ marginTop: 12, height: 64, borderRadius: 32, border: "10px solid #241726", background: "#2a2430", overflow: "hidden" }}>
        <div style={{ width: `${k * 100}%`, height: "100%", background: `linear-gradient(90deg, #7ad84a, #e8c030 50%, #e83a3a)`, opacity: pulse }} />
      </div>
    </div>
  );
};

/** painted light over the 3D (comum/Acabamento): the colour and the corner it comes from, per scene */
const ACAB: Record<Crowd, { luz: string; canto: "topoEsq" | "topoDir" | "baixoEsq" | "baixoDir"; nevoa?: string }> = {
  paper: { luz: "#ffe0a8", canto: "topoEsq", nevoa: "#2a2018" }, reporter: { luz: "#a8c0ff", canto: "topoDir", nevoa: "#14182a" }, erased: { luz: "#c080ff", canto: "topoEsq", nevoa: "#1a1024" },
  bar: { luz: "#ff9080", canto: "topoDir", nevoa: "#1a0c10" }, virus: { luz: "#a8c0ff", canto: "topoEsq", nevoa: "#14182a" }, zoo: { luz: "#ff9040", canto: "topoDir", nevoa: "#2a1008" },
  fire: { luz: "#ff6040", canto: "topoEsq", nevoa: "#2a0e0e" }, metro: { luz: "#80ffd0", canto: "topoDir", nevoa: "#0c1a1a" }, forest: { luz: "#c8b0ff", canto: "topoEsq", nevoa: "#1a1424" },
  hospital: { luz: "#c080ff", canto: "topoDir", nevoa: "#1a1024" }, wife: { luz: "#ff8090", canto: "topoEsq", nevoa: "#1a0c10" }, marvin: { luz: "#ff6040", canto: "topoDir", nevoa: "#2a0e0e" },
  linda: { luz: "#80e8ff", canto: "topoEsq", nevoa: "#0c1a1a" }, missile: { luz: "#ffc0a8", canto: "topoDir", nevoa: "#e8d0d0" }, y2004: { luz: "#fff0c8", canto: "topoEsq", nevoa: "#2a2018" },
  only: { luz: "#ffc0a8", canto: "topoDir", nevoa: "#e8d0d0" }, echo: { luz: "#ffd090", canto: "topoEsq", nevoa: "#2a2018" },
};
/** silent picture: 3D shots + flashes + on-screen text */
export const REF2: React.FC = () => {
  const f = useCurrentFrame();
  const tx = useTexto("resident-evil-outbreak-file-2");
  const kit = useKit();
  if (!kit) return null;
  const fl = flashAt(f);
  const q = (s: number) => Math.round(s * FPS);
  const semTexto = (getInputProps() as { semTexto?: boolean }).semTexto;
  return (
    <AbsoluteFill style={{ background: "#0a0f1a" }}>
      {/* style rule 37: shake on the beats, impact frames, emotion backgrounds */}
      <Tremor de={q(T.elefante)} ate={q(T.elefante + 0.5)} forca={14}><Tremor de={q(BOOMT)} ate={q(BOOMT + 0.5)} forca={20}><Tremor de={q(SHOT)} ate={q(SHOT + 0.3)} forca={12}><Tremor de={q(MISSILE)} ate={q(MISSILE + 0.8)} forca={18}>
        {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      </Tremor></Tremor></Tremor></Tremor>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.45) 100%)" }} />
      <Acabamento {...ACAB[shotAt(f).crowd]} grao={0.05} vinheta={0.35} forca={0.3} seed={8} />
      {rainAt(f) && <Rain f={f} />}
      {alarmAt(f) > 0 && <AbsoluteFill style={{ background: "#ff2020", opacity: alarmAt(f) * 0.12, mixBlendMode: "screen" }} />}
      <FundoEmocao de={q(T.apagado)} ate={q(T.arklay)} simbolo="?" cor="#7a5ac0" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <FundoEmocao de={q(T.reconhece)} ate={q(T.investigado)} simbolo="!" cor="#d0a040" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <FundoEmocao de={q(T.fogo + 0.6)} ate={q(T.metro)} simbolo="gota" cor="#5a6a9a" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <FundoEmocao de={q(T.filha)} ate={q(T.requiem + 0.8)} simbolo="coracao" cor="#f0a0b8" buraco={{ x: 540, y: 1000, rx: 430, ry: 650 }} />
      <Impacto de={q(T.elefante)} x={540} y={850} cor="#ffa040" />
      <Impacto de={q(BOOMT)} x={300} y={950} cor="#ffa040" dur={10} />
      <Impacto de={q(SHOT)} x={700} y={1000} cor="#ffffff" />
      <Impacto de={q(MISSILE)} x={640} y={700} cor="#ffffff" dur={12} />
      <Impacto de={q(ON)} x={540} y={900} cor="#ffe070" />
      <Virus f={f} />
      {fl > 0 && <AbsoluteFill style={{ background: "#fff1dc", opacity: fl * 0.8 }} />}
      {!semTexto && <TextLayer data={{ ...TEXT, ...tx }} />}
      {!semTexto && (
        <Sequence from={Math.round(T.re * FPS)} durationInFrames={150} layout="none">
          <Banner titulo="Resident Evil Outbreak File #2" subtitulo="Capcom" detalhe="PS2 · 2004" imagem="resident-evil-outbreak-file-2/jogo.jpg" tipo="games" capitulo={2.6} progresso={0.45} duracao={150} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

/** audio only (rendered separately, then muxed): narration, plus a track under it when musica = true
 *  (public/resident-evil-outbreak-file-2/musica.*: a track the user has the right to use, never the game's music) */
export const REF2Audio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = TOTAL;
  const vol = (fr: number) => interpolate(fr, [0, 15, end - 14, end], [0, 0.07, 0.07, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Audio src={staticFile("resident-evil-outbreak-file-2/narracao.mp3")} />
      {musica && <Audio src={staticFile("resident-evil-outbreak-file-2/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

// "End of Beginning" (2D characters in a 3D world). A man drives back to the city where he became an adult, walks
// its streets, crosses the young man he used to be, says goodbye to him on the elevated train platform and drives on.
// Timeline synced to the narration (audio/end-of-beginning/, 75.7 s of speech).
// Sets on x: city street with an elevated train + platform (x ~ 0), basement where the band plays (200),
// small stage (320), apartment room (620), highway by the lake with the skyline (-400).
// Light keys: "day" = the flashback (bright day), "golden" = sunset (present). Per shot: tint, night flag.
export const FPS = 30;
export const TOTAL = 2286; // 76.2 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T = {
  drive: 0.07, look: 3.77, train: 6.61, same0: 8.99, young: 10.3, band: 13.6, walk: 17.45, notfit: 20.04, city: 22.13,
  him: 23.69, cross: 25.84, djo: 33.21, chicago: 36.05, change: 38.9, out: 42.37, decide: 43.74, indie: 45.05, later: 47.78,
  viral: 49.08, title: 54.72, notend: 56.87, endbeg: 59.05, bye: 61.33, nosad: 64.51, thanks: 65.59, road: 67.32,
  rest: 69.02, you: 72.4,
};
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "drive" | "skyline" | "ltrain" | "young" | "band" | "walk" | "same" | "cross" | "stage" | "cityair"
  | "vinyl" | "phone" | "title" | "goodbye" | "road" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; night?: boolean; sunDir?: V3 };
/** world direction toward the sun for street shots: low at the far (-z) end of the street at sunset, high from -x in the flashback */
const SUN_ST: Partial<Record<Crowd, V3>> = { drive: [-0.75, 0.22, 1], skyline: [-0.75, 0.22, 1], cityair: [-0.75, 0.25, 1], ltrain: [0.3, 0.45, -1], walk: [0.45, 0.55, -1], same: [0.4, 0.5, -1], cross: [0.5, 0.55, -1], young: [-0.55, 0.85, -0.25], title: [0.3, 0.12, -1], goodbye: [0.3, 0.12, -1] };
const S = (s: number) => Math.round(s * FPS);
const DUSK: C3 = [0.95, 0.85, 1.0];
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["drive", 0, T.look, "golden", false],
  ["skyline", T.look, T.train, "golden", false],
  ["ltrain", T.train, T.young, "golden", false],
  ["young", T.young, T.band, "day", false],
  ["band", T.band, T.walk, "golden", true, [1.05, 0.9, 0.8]],
  ["walk", T.walk, T.city, "golden", false],
  ["same", T.city, T.cross, "golden", false],
  ["cross", T.cross, T.djo, "golden", false],
  ["stage", T.djo, T.change, "golden", true, [0.75, 0.75, 1.0]],
  ["cityair", T.change, T.out, "golden", false],
  ["vinyl", T.out, T.later, "golden", true],
  ["phone", T.later, T.title, "golden", true, [0.85, 0.85, 0.95]],
  ["title", T.title, T.bye, "golden", false, DUSK],
  ["goodbye", T.bye, T.road, "golden", false, DUSK],
  ["road", T.road, T.you, "day", false, undefined, true],
  ["end", T.you, TOTAL / FPS, "day", false, undefined, true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, night], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, night, sunDir: SUN_ST[crowd] }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;

/** soft white flashes into and out of the flashback */
const FLASHES: [number, number][] = [[S(T.young), 0.7], [S(T.walk), 0.5]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
export const alarmAt = (_f: number) => 0;
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => true;

// ---------------- moving things: the man's car and the elevated train ----------------
const HX = 200, CX = 260, LX = 320, RX = 500, KX = 560, OX = 620, TX = -400;
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** the car on the lake highway (x = TX): toward the city (+z) at the start, away from it (-z) at night */
export const carZ = (t: number) => (t < T.road ? -60 + 12 * t : 60 - 10 * (t - T.road));
export const carAt = (f: number): { pos: V3; yaw: number; vis: boolean } => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c === "drive") return { pos: [TX + 1.9, 0, carZ(t)], yaw: 0, vis: true };
  if (c === "road" || c === "end") return { pos: [TX - 1.9, 0, carZ(t)], yaw: Math.PI, vis: true };
  return { pos: [TX, -50, 0], yaw: 0, vis: false };
};
/** the 2-car elevated train: z of its centre (cars span centre +- 15.5) */
export const STOP = -23;
export const trainZ = (f: number) => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c === "ltrain") return -42 + 22 * (t - T.train);
  if (c === "title") { const k = clamp01((t - T.title) / 3.0); return STOP + 70 * (1 - k) ** 2; }
  if (c === "goodbye") { const d = Math.max(0, t - T.nosad); return STOP - 1.6 * d * d; }
  return -600;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const move = (a: Cam, b: Cam, f: number, f0: number, f1: number, ease = glide): Cam => {
  const k = ease((f - f0) / (f1 - f0));
  return { pos: L3(a.pos, b.pos, k), look: L3(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k };
};
const C = (pos: V3, look: V3, fov = 45, roll = 0): Cam => ({ pos, look, fov, roll });
const lin = (u: number) => clamp01(u);
const out2 = (u: number) => 1 - (1 - clamp01(u)) ** 2;
const M = (c: Crowd, a: Cam, b: Cam, ease = lin) => (f: number) => { const s = SHOTS[sid(c) - 1]; return move(a, b, f, s.a, s.b, ease); };
/** a camera that rides with the car: offsets from the car position */
const ride = (dp: V3, dl: V3, fov: number, x0: number) => (f: number): Cam => { const z = carZ(f / FPS); return C([x0 + dp[0], dp[1], z + dp[2]], [x0 + dl[0], dl[1], z + dl[2]], fov); };
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // behind the car on the highway, the skyline ahead
  drive: ride([1.2, 3.3, -10.5], [-0.2, 3.0, 40], 46, TX + 1.9),
  // from the passenger side: the lake and the buildings
  skyline: (f) => { const z = carZ(f / FPS), s = SHOTS[sid("skyline") - 1], k = (f - s.a) / (s.b - s.a);
    return C([TX + 2.3, 1.35, z], [TX - 40 - 30 * k, 9, z + 70 - 10 * k], 50 - 4 * k); },
  // the train passing up on the steel tracks
  ltrain: M("ltrain", C([-6.0, 1.6, 10], [0.8, 6.6, -6], 60), C([-5.9, 1.6, 9.2], [0.8, 6.6, -6], 57)),
  // flashback: the young man on the same sidewalk
  young: M("young", C([5.0, 1.55, 6.5], [7.0, 1.4, -2], 44), C([5.1, 1.55, 5.6], [7.0, 1.4, -2], 40)),
  // the basement band
  band: M("band", C([HX + 0.1, 1.55, 5.2], [HX - 0.1, 1.25, -1], 52), C([HX + 0.1, 1.5, 4.4], [HX - 0.1, 1.25, -1], 48)),
  // the man walks the same street today
  walk: (f) => { const t = f / FPS, z = -5 + 1.2 * (t - T.walk); return C([5.1, 1.6, z + 5.2], [7.0, 1.4, z - 2], 42); },
  // the city has not changed: wide, then closer
  same: (f) => f < S(T.him)
    ? move(C([0.4, 1.8, 26], [3, 3.6, -8], 50), C([1.0, 1.75, 22], [4.5, 3.0, -8], 46), f, S(T.city), S(T.him))
    : move(C([5.0, 1.65, 7.6], [6.9, 1.45, 3], 40), C([5.2, 1.65, 6.8], [6.9, 1.5, 3], 36), f, S(T.him), S(T.cross)),
  // he crosses the young man he used to be
  cross: M("cross", C([4.0, 1.6, 7.2], [7.9, 1.4, -1], 46), C([4.4, 1.6, 6.2], [7.8, 1.45, -1], 40)),
  // the small stage: a guitar on its stand, a microphone, one light
  stage: M("stage", C([LX + 0.3, 1.6, 6.0], [LX, 1.3, 0], 44), C([LX + 0.2, 1.5, 4.6], [LX, 1.3, 0], 40)),
  // over the city at sunset
  cityair: M("cityair", C([TX - 70, 26, -30], [TX - 10, 30, 200], 50), C([TX - 64, 30, -18], [TX - 10, 32, 200], 48)),
  // the record turning
  vinyl: M("vinyl", C([OX + 0.05, 1.75, -0.2], [OX, 0.83, -1.0], 40), C([OX + 0.05, 1.6, -0.35], [OX, 0.83, -1.0], 36)),
  // the phone: travel videos, then the chart
  phone: M("phone", C([OX, 1.25, 1.95], [OX, 1.29, 0.2], 46), C([OX, 1.25, 1.8], [OX, 1.29, 0.2], 44)),
  // on the elevated platform at dusk, the train comes in
  title: M("title", C([4.8, 8.3, -12.5], [1.6, 7.7, -32], 50), C([4.7, 8.25, -14.5], [1.8, 7.7, -32], 46)),
  // he says goodbye to the young man in the train door
  goodbye: (f) => f < S(T.nosad)
    ? move(C([5.0, 8.2, -16.0], [2.4, 7.7, -26], 44), C([4.9, 8.2, -17.0], [2.4, 7.7, -26], 40), f, S(T.bye), S(T.nosad))
    : move(C([4.9, 8.2, -17.0], [2.4, 7.7, -26], 40), C([4.8, 8.3, -18.0], [1.5, 7.6, -40], 46), f, S(T.nosad), S(T.road)),
  // night: ahead of the car looking back at it, the lit city behind
  road: ride([1.6, 1.35, -8.5], [-0.3, 1.6, 30], 42, TX - 1.9),
  // the car far away, the city lit
  end: M("end", C([TX + 0.5, 4.5, -38], [TX - 2, 6, 160], 48), C([TX + 0.8, 8.5, -44], [TX - 2, 9, 160], 50), out2),
};
export const kickAt = (_t: number) => 0;
export const camAt = (id: number, f: number): Cam => CAMS[SHOTS[id - 1].crowd](f);

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: S(T.young), cInf: 4, focus: (f) => [7, 1.5, -5 + 1.3 * (f / FPS - T.young)] },
  { f: S(T.band), cInf: 4, focus: () => [HX, 1.4, 0] },
  { f: S(T.walk), cInf: 4, focus: (f) => [7, 1.5, -5 + 1.2 * (f / FPS - T.walk)] },
  { f: S(T.city), cInf: 1, focus: () => [6.8, 1.5, 3] },
  { f: S(T.cross), cInf: 4, focus: () => [7.2, 1.5, 0] },
  { f: S(T.djo), cInf: 4, focus: () => [LX, 1.3, 0] },
  { f: S(T.change), cInf: 0 },
  { f: S(T.out), cInf: 0, focus: () => [OX, 0.83, -1.0] },
  { f: S(T.later), cInf: 2, focus: () => [OX, 1.2, 0.6] },
  { f: S(T.title), cInf: 3, focus: () => [3.4, 7.8, -24] },
  { f: S(T.bye), cInf: 4, focus: () => [2.0, 7.8, -25] },
  { f: S(T.road), cInf: 2, focus: (f) => [TX - 1.9, 1.3, carZ(f / FPS)] },
  { f: S(T.you), cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, TX, S };
export const WRECK: V3 = [0, -50, 0];

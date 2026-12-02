// "Resident Evil 2: a cidade inteira" (2D characters in a 3D world, sets from videos/re0 plus a burning street, a sewer,
// a subway tunnel and an office). Timeline synced to the narration (audio/resident-evil-2/, 114.4 s of speech).
// Sets on x: city street at night + gas station + police station facade (x ~ 0), station lobby (200), corridor (260),
// lab (320), sewer (500), subway tunnel (560), office (620), city skyline (-400).
// Light keys: "day" = night outdoors, "golden" = indoors. Per shot: tint, dawn sky.
export const FPS = 30;
export const TOTAL = 3495; // 116.5 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T = {
  escape: 2.93, leon: 5.14, streets: 9.33, night: 12.42, claire: 14.0, brother: 15.97, meet: 20.0, flee: 21.78, truck: 22.62,
  station: 25.91, lobby: 27.6, how: 30.42, sewers: 32.89, rats: 33.87, lab: 35.47, top: 38.63, worse: 41.21, gvirus: 43.43,
  soldiers: 44.69, shoot: 47.83, dying: 50.51, inject: 53.39, monster: 55.66, bigger: 57.98, less: 58.95, sherry: 60.75,
  lost: 63.48, promise: 65.03, chaser: 67.44, ada: 73.9, says: 75.06, sample: 78.23, infected: 80.99, vaccine: 83.48,
  end: 86.5, destroy: 86.97, train: 89.13, behind: 91.29, game: 93.42, scrap: 97.61, scrapped: 99.3, claire2: 104.62,
  lesson: 107.28, you: 112.01,
};
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "skyline" | "leon" | "zombies" | "claire" | "meet" | "truck" | "station" | "lobby" | "sewer" | "birkin"
  | "vial" | "soldiers" | "inject" | "monster" | "sherry" | "chaser" | "ada" | "sample" | "vaccine" | "destroy" | "train"
  | "rear" | "facts" | "papers" | "claire2" | "lesson" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
const RED: C3 = [1.35, 0.5, 0.45];
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["skyline", 0, T.leon, "day", false],
  ["leon", T.leon, T.streets, "day", false],
  ["zombies", T.streets, T.night, "day", false],
  ["claire", T.night, T.meet, "day", false],
  ["meet", T.meet, T.truck, "day", false],
  ["truck", T.truck, T.station, "day", false],
  ["station", T.station, T.lobby, "day", false],
  ["lobby", T.lobby, T.how, "golden", true, [0.8, 0.84, 0.95]],
  ["sewer", T.how, T.lab, "golden", true, [0.55, 0.85, 0.6]],
  ["birkin", T.lab, T.worse, "golden", true],
  ["vial", T.worse, T.soldiers, "golden", true, [0.95, 0.75, 1.05]],
  ["soldiers", T.soldiers, T.dying, "golden", true, [0.9, 0.85, 0.9]],
  ["inject", T.dying, T.monster, "golden", true, RED],
  ["monster", T.monster, T.sherry, "golden", true, RED],
  ["sherry", T.sherry, T.chaser, "golden", true],
  ["chaser", T.chaser, T.ada, "golden", true, [0.7, 0.75, 0.9]],
  ["ada", T.ada, T.sample, "golden", true, [0.85, 0.85, 0.95]],
  ["sample", T.sample, T.infected, "golden", true, [0.95, 0.8, 1.05]],
  ["vaccine", T.infected, T.end, "golden", true, [1.0, 0.85, 0.85]],
  ["destroy", T.end, T.train, "golden", true, [1.15, 0.7, 0.6]],
  ["train", T.train, T.behind, "golden", true, [0.9, 0.85, 0.85]],
  ["rear", T.behind, T.game, "golden", true, [1.2, 0.8, 0.6]],
  ["facts", T.game, T.scrap, "day", false],
  ["papers", T.scrap, T.claire2, "golden", true],
  ["claire2", T.claire2, T.lesson, "day", false],
  ["lesson", T.lesson, T.you, "day", false, undefined, true],
  ["end", T.you, TOTAL / FPS, "day", false, undefined, true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;

const FLASHES: [number, number][] = [[S(T.truck + 0.7), 0.8], [S(T.shoot), 0.5], [S(T.inject), 0.6], [S(T.destroy), 0.5], [S(T.behind + 0.3), 0.6]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** red alarm pulse in the lab (the lab self-destructs) */
export const alarmAt = (f: number) => (f >= S(T.end) && f < S(T.train) ? 0.5 + 0.5 * Math.sin((f / FPS) * Math.PI * 2 * 1.2) : 0);
export const darkAt = (_f: number) => 0;
/** no glass tank in this video */
export const tankBroken = (_f: number) => true;

// ---------------- the burning truck (crashes across the street) and the subway train ----------------
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const heliAt = (_f: number): Heli => ({ pos: [0, -50, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false });
export const TRUCK_REST: V3 = [0, 0, -4];
export const truckAt = (f: number): { pos: V3; yaw: number; vis: boolean } => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c !== "truck") return { pos: TRUCK_REST, yaw: 0, vis: false };
  const k = clamp01((t - T.truck) / 0.75);
  return { pos: L3([-34, 0, -4], TRUCK_REST, k), yaw: 0.25 * (1 - k), vis: true };
};
/** how far the subway tunnel has slid past the (static) train */
export const tunnelAt = (f: number) => { const t = f / FPS; return t < T.train ? 0 : -(t - T.train) * 16; };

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
const HX = 200, CX = 260, LX = 320, RX = 500, KX = 560, OX = 620, TX = -400;
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // the city at night, smoke and fire
  skyline: M("skyline", C([TX, 26, -30], [TX, 18, 80], 52), C([TX, 22, -10], [TX, 16, 80], 50), out2),
  // Leon gets out of the police car on the street
  leon: M("leon", C([0.2, 1.6, 18.2], [0.8, 1.35, 12.6], 44), C([0.2, 1.6, 16.9], [0.7, 1.4, 12.6], 38)),
  // the street full of the dead
  zombies: M("zombies", C([1.4, 1.75, 13.5], [0, 1.2, 0], 52), C([1.2, 1.7, 12.6], [0, 1.2, 0], 48)),
  // Claire at the gas station with the motorcycle, the brother's photo
  claire: (f) => f < S(T.brother)
    ? move(C([9.6, 1.5, 14.2], [13.9, 1.3, 19.6], 50), C([10.3, 1.5, 15.3], [13.9, 1.35, 19.6], 44), f, S(T.night), S(T.brother))
    : move(C([12.6, 1.6, 16.9], [13.9, 1.5, 19.6], 40), C([12.8, 1.6, 17.4], [13.9, 1.5, 19.6], 34), f, S(T.brother), S(T.meet)),
  // they meet and run
  meet: M("meet", C([0.4, 1.7, 12.5], [0, 1.3, 4], 50), C([0.2, 1.65, 10.5], [0, 1.3, 2], 48)),
  // a burning truck between them
  truck: M("truck", C([1.5, 2.0, 11], [0, 1.4, -4], 56), C([1.2, 2.2, 12.5], [0, 1.8, -4], 54)),
  // the police station: columns, locked doors
  station: M("station", C([0, 1.6, 40], [0, 7, 62], 56), C([0, 1.6, 45], [0, 7.5, 62], 52), out2),
  // inside: the big lobby that protects no one
  lobby: M("lobby", C([HX, 2.0, 6.5], [HX, 2.2, -7], 56), C([HX, 1.9, 4.8], [HX, 2.0, -7], 52)),
  // the sewer and the rats
  sewer: M("sewer", C([RX + 0.6, 1.4, 6], [RX, 0.6, -12], 54), C([RX + 0.5, 1.0, 3.6], [RX, 0.5, -12], 50)),
  // Birkin and his case
  birkin: M("birkin", C([LX + 1.4, 1.7, 3.6], [LX, 1.3, -2], 44), C([LX + 1.0, 1.65, 2.6], [LX, 1.35, -2], 40)),
  // the G virus
  vial: M("vial", C([LX, 1.55, 0.9], [LX, 1.5, -1.2], 40), C([LX, 1.55, 0.5], [LX, 1.5, -1.2], 34)),
  // the soldiers shoot and take the case
  soldiers: M("soldiers", C([LX - 3.2, 1.8, 4.4], [LX - 0.2, 1.2, -1.6], 54), C([LX - 2.9, 1.75, 3.9], [LX - 0.2, 1.2, -1.6], 50)),
  // almost dead, he injects himself
  inject: M("inject", C([LX + 1.1, 1.2, 1.3], [LX + 0.1, 0.75, -2], 44), C([LX + 0.95, 1.15, 0.7], [LX + 0.1, 0.75, -2], 40)),
  // and turns into a monster
  monster: M("monster", C([LX, 1.1, 2.4], [LX, 2.3, -3], 56), C([LX, 0.9, 3.4], [LX, 3.1, -3], 62)),
  // Sherry hides; Claire reaches out
  sherry: M("sherry", C([CX - 0.4, 1.35, -0.6], [CX - 0.15, 1.0, -7], 46), C([CX - 0.4, 1.3, -1.5], [CX - 0.15, 1.0, -7], 42)),
  // the giant in the coat follows Leon
  chaser: M("chaser", C([CX + 0.3, 1.6, 3.8], [CX, 1.8, -12], 50), C([CX + 0.2, 1.6, 2.6], [CX, 1.9, -12], 46)),
  // Leon meets Ada in the lobby
  ada: M("ada", C([HX + 0.2, 1.65, 4.4], [HX, 1.5, 0], 42), C([HX + 0.1, 1.65, 3.6], [HX, 1.5, 0], 36)),
  // what she wants is the sample
  sample: M("sample", C([LX + 0.55, 1.75, 2.2], [LX, 1.6, -2], 40), C([LX + 0.4, 1.75, 1.5], [LX, 1.6, -2], 34)),
  // Sherry infected; Claire with the vaccine
  vaccine: M("vaccine", C([LX + 0.4, 1.4, 4.0], [LX + 0.3, 0.85, -1], 46), C([LX + 0.3, 1.35, 3.3], [LX + 0.3, 0.85, -1], 42)),
  // the lab destroys itself
  destroy: M("destroy", C([LX, 1.6, 7], [LX, 1.6, -6], 56), C([LX, 1.5, 8.5], [LX, 1.6, -6], 58)),
  // the subway train runs through the tunnel; fire behind
  train: M("train", C([KX + 2.9, 2.8, 30], [KX - 0.2, 1.6, -40], 50), C([KX + 2.8, 2.7, 27], [KX - 0.2, 1.6, -40], 46)),
  // the three on the rear platform; the city left behind
  rear: M("rear", C([KX, 2.2, -27], [KX, 1.8, -20], 48), C([KX, 2.3, -32], [KX, 1.8, -20], 48)),
  // 1998: over the city at night
  facts: M("facts", C([TX + 30, 40, -40], [TX, 20, 80], 52), C([TX + 20, 44, -30], [TX, 22, 80], 50)),
  // the version thrown away: torn pages in an office
  papers: M("papers", C([OX, 1.7, 3.6], [OX, 1.2, -1], 48), C([OX, 1.6, 2.6], [OX, 1.1, -1], 44)),
  // that's how Claire was born
  claire2: M("claire2", C([0.3, 1.7, 15.6], [0, 1.55, 12], 40), C([0.25, 1.7, 15.0], [0, 1.55, 12], 34)),
  // whoever makes the monster never pays: the city at dawn
  lesson: M("lesson", C([TX, 30, -20], [TX, 20, 80], 54), C([TX, 24, -6], [TX, 18, 80], 50), out2),
  // the three from behind, looking at the city
  end: M("end", C([TX, 2.5, -6.5], [TX, 4, 80], 50), C([TX, 2.4, -5.2], [TX, 4.5, 80], 46)),
};
/** impact shakes (s): the truck, shots, the injection, the giant's steps, explosions */
const KICKS = [T.truck + 0.7, T.shoot, T.inject, T.bigger, T.less, T.chaser + 1.2, T.chaser + 3.0, T.chaser + 4.8, T.destroy, T.destroy + 1.1, T.behind + 0.3];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
export const camAt = (id: number, f: number): Cam => {
  const c = CAMS[SHOTS[id - 1].crowd](f), k = kickAt(f / FPS) * 0.06;
  return k ? { ...c, pos: [c.pos[0] + k, c.pos[1] + k * 0.6, c.pos[2]], roll: c.roll + k * 0.3 } : c;
};

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: S(T.leon), cInf: 9, focus: () => [0.55, 1.5, 12.8] },
  { f: S(T.streets), cInf: 3, focus: () => [0, 1.3, 2] },
  { f: S(T.night), cInf: 6, focus: () => [13.9, 1.4, 19.6] },
  { f: S(T.brother), cInf: 12, focus: () => [13.9, 1.5, 19.6] },
  { f: S(T.meet), cInf: 5, focus: () => [0, 1.4, 5] },
  { f: S(T.truck), cInf: 0 },
  { f: S(T.lobby), cInf: 3, focus: () => [HX, 1.5, -1] },
  { f: S(T.how), cInf: 4, focus: () => [RX, 0.4, -4] },
  { f: S(T.lab), cInf: 8, focus: () => [LX, 1.4, -2] },
  { f: S(T.worse), cInf: 14, focus: () => [LX, 1.5, -1.2] },
  { f: S(T.soldiers), cInf: 5, focus: () => [LX, 1.3, -2] },
  { f: S(T.dying), cInf: 10, focus: () => [LX, 0.8, -2] },
  { f: S(T.monster), cInf: 4, focus: () => [LX, 2.4, -3] },
  { f: S(T.sherry), cInf: 9, focus: () => [CX - 0.2, 1.0, -6] },
  { f: S(T.chaser), cInf: 5, focus: () => [CX, 1.6, -4] },
  { f: S(T.ada), cInf: 10, focus: () => [HX, 1.6, 0] },
  { f: S(T.sample), cInf: 12, focus: () => [LX, 1.6, -1] },
  { f: S(T.infected), cInf: 8, focus: () => [LX, 1.0, -1] },
  { f: S(T.end), cInf: 3, focus: () => [LX, 1.4, 2] },
  { f: S(T.train), cInf: 0 },
  { f: S(T.behind), cInf: 6, focus: () => [KX, 1.6, -20] },
  { f: S(T.game), cInf: 0 },
  { f: S(T.scrap), cInf: 8, focus: () => [OX, 1.1, -0.6] },
  { f: S(T.claire2), cInf: 12, focus: () => [0, 1.6, 12] },
  { f: S(T.lesson), cInf: 0 },
  { f: S(T.you), cInf: 4, focus: () => [TX, 1.6, 0] },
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

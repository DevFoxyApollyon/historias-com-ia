// "Resident Evil Code: Veronica: a ilha e o gelo" (2D characters in a 3D world, sets from videos/re3 plus a prison
// island in the ocean, an Antarctic base in the snow and a cargo plane). Timeline synced to the narration
// (audio/resident-evil-code-veronica/, 99.4 s of speech).
// Sets on x: hall (200), corridor (260), lab (320), office (620), prison island (-800), Antarctic base (-1300).
// Light keys: "day" = night outdoors, "golden" = indoors. Per shot: tint, dawn sky.
export const FPS = 30;
export const TOTAL = 3000; // 100 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T = {
  months: 0.95, brother: 3.0, paris: 5.13, building: 7.51, invade: 9.16, caught: 10.41, island: 12.06, night: 16.89,
  attacked: 18.23, virus: 19.55, dead: 20.54, steve: 22.98, father: 25.06, twins: 27.49, heirs: 29.31, alfred: 32.46,
  unstable: 33.58, sister: 34.69, alexia: 37.58, inject: 39.71, adapt: 43.67, chase: 45.75, there: 49.29, awake: 49.67,
  monster: 51.04, protect: 53.05, dies: 55.51, words: 56.84, chris: 58.83, reunite: 60.5, someone: 63.24, wesker: 64.74,
  captain: 65.71, dead2: 67.47, laser: 69.38, flee: 73.03, game: 76.28, dreamcast: 78.13, sequel: 79.03, real3d: 81.73,
  before: 84.6, many: 87.82, lesson: 91.68, friend: 94.4, you: 96.27,
};
export const BLAST = T.laser + 1.7; // the laser hits Alexia
export const BOOM = T.flee + 1.6; // the base explodes behind the plane
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "search" | "paris" | "caught" | "island" | "attack" | "yard" | "steve" | "twins" | "alfred" | "ice"
  | "antarctica" | "awake" | "smonster" | "protect" | "goodbye" | "chris" | "wesker" | "laser" | "escape" | "facts"
  | "orbit" | "painted" | "real3" | "lesson" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
const RED: C3 = [1.35, 0.5, 0.45];
const ICE: C3 = [0.7, 0.88, 1.2];
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["search", 0, T.paris, "golden", true, [0.85, 0.85, 1.0]],
  ["paris", T.paris, T.invade, "golden", true, [1.0, 0.8, 0.8]],
  ["caught", T.invade, T.island, "golden", true, [1.0, 0.8, 0.8]],
  ["island", T.island, T.night, "day", false],
  ["attack", T.night, T.virus, "day", false],
  ["yard", T.virus, T.steve, "day", false],
  ["steve", T.steve, T.twins, "day", false],
  ["twins", T.twins, T.alfred, "golden", true],
  ["alfred", T.alfred, T.alexia, "golden", true],
  ["ice", T.alexia, T.chase, "golden", true, ICE],
  ["antarctica", T.chase, T.there, "day", false],
  ["awake", T.there, T.monster, "golden", true, ICE],
  ["smonster", T.monster, T.protect, "golden", true, [1.1, 0.75, 0.8]],
  ["protect", T.protect, T.dies, "golden", true, [1.1, 0.75, 0.8]],
  ["goodbye", T.dies, T.chris, "golden", true, [0.8, 0.85, 1.05]],
  ["chris", T.chris, T.someone, "golden", true],
  ["wesker", T.someone, T.laser, "golden", true, [0.55, 0.6, 0.78]],
  ["laser", T.laser, T.flee, "golden", true, RED],
  ["escape", T.flee, T.game, "day", false],
  ["facts", T.game, T.real3d, "day", false, undefined, true],
  ["orbit", T.real3d, T.before, "golden", true],
  ["painted", T.before, T.many, "golden", true],
  ["real3", T.many, T.lesson, "golden", true],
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

const FLASHES: [number, number][] = [[S(T.caught), 0.5], [S(T.attacked), 0.6], [S(T.attacked + 0.8), 0.4], [S(T.awake + 0.3), 0.4], [S(BLAST), 0.7], [S(BOOM), 0.8]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** red alarm pulse in the lab: the Paris break-in and the last fight */
export const alarmAt = (f: number) => {
  const c = shotAt(f).crowd;
  return c === "paris" || c === "caught" || c === "laser" ? 0.5 + 0.5 * Math.sin((f / FPS) * Math.PI * 2 * 1.2) : 0;
};
export const darkAt = (_f: number) => 0;
/** the ice capsule opens when Alexia wakes up */
export const tankBroken = (f: number) => f >= S(T.awake + 0.3);

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const HX = 200, CX = 260, LX = 320, RX = 500, KX = 560, OX = 620, TX = -400, IX = -800, SX = -1300;

// ---------------- the helicopter that brings Claire to the island ----------------
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
export const heliAt = (f: number): Heli => {
  const t = f / FPS;
  if (shotAt(f).crowd !== "island") return { pos: [0, -50, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false };
  const k = clamp01((t - T.island) / (T.night - T.island));
  return { pos: L3([IX + 26, 16, -70], [IX + 6, 14, -22], k), yaw: -0.35, pitch: 0.12, roll: -0.04, vis: true, rotor: t * 40, smoke: false };
};
// ---------------- the cargo plane over the ice (nose toward +z before yaw) ----------------
export type Plane = { pos: V3; yaw: number; pitch: number; vis: boolean };
export const planeAt = (f: number): Plane => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c === "antarctica") { const k = clamp01((t - T.chase) / (T.there - T.chase)); return { pos: L3([SX + 70, 24, 80], [SX - 40, 20, 80], k), yaw: -Math.PI / 2, pitch: 0, vis: true }; }
  if (c === "escape") {
    const k = clamp01((t - T.flee) / (T.game - T.flee)), up = Math.max(0, k - 0.35) / 0.65;
    return { pos: [SX + 30 - 75 * k * k, 0.2 + 18 * up * up, 60], yaw: -Math.PI / 2, pitch: -0.25 * Math.min(1, up * 3), vis: true };
  }
  return { pos: [0, -80, 0], yaw: 0, pitch: 0, vis: false };
};
export const TRUCK_REST: V3 = [0, 0, -4];
export const truckAt = (_f: number): { pos: V3; yaw: number; vis: boolean } => ({ pos: TRUCK_REST, yaw: 0, vis: false });
export const tunnelAt = (_f: number) => 0;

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
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // Claire with the photo of her brother
  search: M("search", C([OX - 0.4, 1.6, 2.6], [OX - 1.2, 1.4, -1.8], 44), C([OX - 0.5, 1.6, 1.9], [OX - 1.2, 1.45, -1.8], 40)),
  // she breaks into the Paris building: alarms
  paris: M("paris", C([LX + 0.3, 1.5, 6.5], [LX, 1.3, -4], 52), C([LX + 0.3, 1.5, 5.0], [LX, 1.3, -4], 48)),
  // surrounded and caught
  caught: M("caught", C([LX - 3.0, 1.8, 4.6], [LX, 1.2, -1], 52), C([LX - 2.7, 1.75, 4.0], [LX, 1.2, -1], 48)),
  // the prison island in the ocean; the helicopter brings her in
  island: M("island", C([IX + 40, 34, -125], [IX, 2, 0], 44), C([IX + 36, 32, -112], [IX, 2, 0], 42)),
  // the island is attacked
  attack: M("attack", C([IX + 36, 32, -110], [IX, 3, 0], 42), C([IX + 32, 30, -100], [IX, 3, 0], 40)),
  // the prisoners turn into the walking dead
  yard: M("yard", C([IX + 1.4, 1.75, 13.5], [IX, 1.2, 0], 52), C([IX + 1.2, 1.7, 12.6], [IX, 1.2, 0], 48)),
  // Claire meets Steve
  steve: M("steve", C([IX + 0.4, 1.65, 7.4], [IX, 1.4, 0], 44), C([IX + 0.35, 1.65, 6.4], [IX, 1.4, 0], 40)),
  // the twins: a painting of two children in the hall
  twins: M("twins", C([HX + 0.3, 2.4, -2.6], [HX, 3.2, -8.9], 46), C([HX + 0.2, 2.6, -4.0], [HX, 3.3, -8.9], 42)),
  // Alfred, who sometimes speaks as his sister
  alfred: M("alfred", C([HX + 0.2, 1.65, 4.2], [HX, 1.5, -0.5], 42), C([HX + 0.15, 1.65, 3.2], [HX, 1.55, -0.5], 36)),
  // Alexia asleep in the ice for fifteen years
  ice: M("ice", C([LX + 0.6, 1.7, -2.4], [LX, 1.8, -9.4], 46), C([LX + 0.4, 1.8, -4.6], [LX, 1.9, -9.4], 42)),
  // the chase reaches Antarctica: a plane over the snow
  antarctica: M("antarctica", C([SX - 10, 4, -20], [SX, 14, 60], 56), C([SX - 10, 4.5, -14], [SX, 15, 60], 54)),
  // Alexia wakes up
  awake: M("awake", C([LX + 0.5, 1.6, -2.0], [LX, 1.6, -8], 46), C([LX + 0.4, 1.6, -2.8], [LX, 1.7, -8], 42)),
  // she turns Steve into a monster
  smonster: M("smonster", C([LX - 1.0, 1.2, 1.2], [LX, 2.0, -4], 54), C([LX - 0.9, 1.0, 1.8], [LX, 2.4, -4], 58)),
  // even changed, he protects Claire
  protect: M("protect", C([LX - 2.6, 1.6, 3.0], [LX + 0.4, 1.6, -4], 52), C([LX - 2.4, 1.6, 2.4], [LX + 0.4, 1.6, -4], 48)),
  // he dies in her arms
  goodbye: M("goodbye", C([LX + 0.3, 1.5, 2.8], [LX, 0.4, -2], 42), C([LX + 0.25, 1.45, 2.2], [LX, 0.4, -2], 38)),
  // Chris arrives; the two meet again
  chris: M("chris", C([HX + 0.2, 1.65, 4.4], [HX, 1.5, 0], 42), C([HX + 0.1, 1.65, 3.6], [HX, 1.5, 0], 36)),
  // someone else is back: the traitor captain
  wesker: (f) => f < S(T.wesker)
    ? move(C([CX + 0.3, 1.6, 1.8], [CX, 1.6, -8], 46), C([CX + 0.3, 1.6, 1.2], [CX, 1.6, -8], 44), f, S(T.someone), S(T.wesker))
    : move(C([CX + 0.1, 1.65, -4.2], [CX, 1.65, -8.5], 40), C([CX + 0.08, 1.65, -4.9], [CX, 1.65, -8.5], 34), f, S(T.wesker), S(T.laser)),
  // the laser against Alexia
  laser: M("laser", C([LX + 0.1, 1.5, 4.6], [LX + 0.2, 1.8, -3], 56), C([LX + 0.1, 1.5, 4.0], [LX + 0.2, 1.7, -3], 54)),
  // the plane takes off; the base explodes behind
  escape: M("escape", C([SX - 18, 4, 100], [SX, 6, 40], 56), C([SX - 20, 4.5, 96], [SX - 4, 8, 40], 54)),
  // 2000: over the ice at dawn
  facts: M("facts", C([SX + 40, 30, -60], [SX, 5, 60], 52), C([SX + 30, 34, -50], [SX, 6, 60], 50)),
  // the first real 3D sets: the camera turns around the hall
  orbit: (f) => {
    const k = (f - S(T.real3d)) / (S(T.before) - S(T.real3d)), a = -0.5 + 1.0 * k;
    return C([HX + 6 * Math.sin(a), 2.4, -1 + 6 * Math.cos(a)], [HX, 2.0, -3], 54);
  },
  // before: painted pictures
  painted: M("painted", C([OX - 0.05, 2.0, 0.5], [OX - 0.05, 0.8, -0.72], 44), C([OX - 0.05, 1.8, 0.25], [OX - 0.05, 0.8, -0.72], 40)),
  // the "real" Resident Evil 3?
  real3: M("real3", C([OX - 0.05, 2.0, 0.5], [OX - 0.05, 0.8, -0.72], 44), C([OX - 0.05, 1.8, 0.25], [OX - 0.05, 0.8, -0.72], 40)),
  // Claire alone in the snow
  lesson: M("lesson", C([SX + 0.4, 1.6, 4.8], [SX, 1.4, 0], 42), C([SX + 0.3, 1.6, 4.0], [SX, 1.45, 0], 38)),
  // the two from behind, looking at the ice
  end: M("end", C([SX, 2.0, 9.5], [SX, 1.2, -80], 44), C([SX, 2.0, 8.3], [SX, 1.4, -80], 41)),
};
/** impact shakes (s) */
const KICKS = [T.caught, T.attacked, T.attacked + 0.8, T.monster + 0.6, BLAST, BLAST + 0.5, BOOM, BOOM + 0.4];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
export const camAt = (id: number, f: number): Cam => {
  const c = CAMS[SHOTS[id - 1].crowd](f), k = kickAt(f / FPS) * 0.06;
  return k ? { ...c, pos: [c.pos[0] + k, c.pos[1] + k * 0.6, c.pos[2]], roll: c.roll + k * 0.3 } : c;
};

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp; kept low) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3, focus: () => [OX - 1.2, 1.4, -1.8] },
  { f: S(T.paris), cInf: 2, focus: () => [LX, 1.3, -1] },
  { f: S(T.island), cInf: 0 },
  { f: S(T.virus), cInf: 2, focus: () => [IX, 1.3, 2] },
  { f: S(T.steve), cInf: 3, focus: () => [IX, 1.4, 0] },
  { f: S(T.twins), cInf: 2, focus: () => [HX, 3.3, -8.9] },
  { f: S(T.alfred), cInf: 4, focus: () => [HX, 1.5, -0.5] },
  { f: S(T.alexia), cInf: 3, focus: () => [LX, 1.6, -9.0] },
  { f: S(T.chase), cInf: 0 },
  { f: S(T.there), cInf: 3, focus: () => [LX, 1.6, -7.5] },
  { f: S(T.monster), cInf: 2, focus: () => [LX, 2, -4] },
  { f: S(T.dies), cInf: 4, focus: () => [LX, 0.5, -2] },
  { f: S(T.chris), cInf: 4, focus: () => [HX, 1.6, 0] },
  { f: S(T.someone), cInf: 3, focus: () => [CX, 1.6, -8] },
  { f: S(T.laser), cInf: 0 },
  { f: S(T.before), cInf: 3, focus: () => [OX - 0.05, 0.81, -0.72] },
  { f: S(T.lesson), cInf: 3, focus: () => [SX, 1.5, 0] },
  { f: S(T.you), cInf: 2, focus: () => [SX, 1.6, 0] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, TX, IX, SX, S };
export const WRECK: V3 = [0, -50, 0];

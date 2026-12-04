// "Resident Evil 4: o sino da aldeia" (2D characters in a 3D world, game-look outfits drawn in the channel style).
// Timeline synced to the narration (audio/resident-evil-4/, 104.4 s of speech).
// Sets on x: hall = castle hall (200), lab (320), office (620), church (720), sect island in the ocean (-800),
// village at dusk with the road, the forest and the castle on its cliff (-1600).
// Light keys: "day" = night outdoors, "golden" = indoors. Per shot: tint, dawn sky (dusk in the village).
export const FPS = 30;
export const TOTAL = 3140; // 104.7 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T = {
  drop: 2.39, y2004: 5.03, six: 6.42, leon: 8.88, gov: 11.66, mission: 13.89, daughter: 14.79, ashley: 16.86, spain: 18.76,
  car: 20.81, photo: 22.27, nobody: 23.51, sickle: 24.9, shoots: 26.87, mob: 28.21, bell2: 30.76, leave: 32.23, simply: 33.66,
  notsick: 35.14, ctrl: 37.05, parasite: 38.67, cult: 41.44, leader: 43.14, found: 45.96, before: 48.46, infected: 50.19,
  grows: 51.86, castle: 54.25, salazar: 55.57, partner: 58.34, other: 60.32, knife: 61.56, island: 63.14, laser: 64.22,
  monster: 67.15, ends: 68.66, jetski: 70.34, game: 73.78, gc: 75.82, mikami: 76.78, camera: 79.08, copied: 82.98,
  restart: 85.97, first: 88.6, dmc: 91.88, lesson: 93.19, alive: 97.09, nobell: 98.53, motor: 100.18, you: 102.02,
};
export const SHOT = T.shoots + 0.15; // Leon fires at the villager
export const BLAST = T.ends + 0.2; // the rocket hits the monster
export const BOOM = T.jetski + 1.2; // the island explodes behind the jet ski
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "bell" | "road" | "leon" | "photo" | "arrive" | "sickle" | "mob" | "bell2" | "plaga" | "cult" | "ashley"
  | "infected" | "castle" | "salazar" | "krauser" | "laser" | "final" | "jetski" | "facts" | "shoulder" | "dmc" | "lesson" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
const PURPLE: C3 = [0.9, 0.72, 1.12];
const RED: C3 = [1.3, 0.55, 0.5];
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["bell", 0, T.y2004, "day", false, undefined, true],
  ["road", T.y2004, T.leon, "day", false, [1.0, 0.95, 0.9], true],
  ["leon", T.leon, T.mission, "day", false, undefined, true],
  ["photo", T.mission, T.car, "golden", true],
  ["arrive", T.car, T.sickle, "day", false, undefined, true],
  ["sickle", T.sickle, T.mob, "day", false, undefined, true],
  ["mob", T.mob, T.bell2, "day", false, [1.1, 0.85, 0.8], true],
  ["bell2", T.bell2, T.notsick, "day", false, undefined, true],
  ["plaga", T.notsick, T.cult, "day", false, [1.05, 0.85, 0.85], true],
  ["cult", T.cult, T.found, "golden", true, PURPLE],
  ["ashley", T.found, T.before, "golden", true],
  ["infected", T.before, T.castle, "golden", true, [1.1, 0.75, 0.85]],
  ["castle", T.castle, T.salazar, "day", false],
  ["salazar", T.salazar, T.partner, "golden", true, PURPLE],
  ["krauser", T.partner, T.island, "day", false],
  ["laser", T.island, T.monster, "golden", true, RED],
  ["final", T.monster, T.jetski, "day", false, [1.1, 0.85, 0.8]],
  ["jetski", T.jetski, T.game, "day", false],
  ["facts", T.game, T.camera, "day", false, undefined, true],
  ["shoulder", T.camera, T.restart, "day", false, undefined, true],
  ["dmc", T.restart, T.lesson, "golden", true],
  ["lesson", T.lesson, T.nobell, "day", false, undefined, true],
  ["end", T.nobell, TOTAL / FPS, "day", false, undefined, true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;

const FLASHES: [number, number][] = [[S(SHOT), 0.45], [S(T.knife + 0.4), 0.35], [S(T.laser + 0.3), 0.4], [S(BLAST), 0.7], [S(BOOM), 0.8]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** red alarm pulse in the lab while the laser works */
export const alarmAt = (f: number) => (shotAt(f).crowd === "laser" ? 0.5 + 0.5 * Math.sin((f / FPS) * Math.PI * 2 * 1.2) : 0);
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const HX = 200, CX = 260, LX = 320, RX = 500, KX = 560, OX = 620, CHX = 720, TX = -400, IX = -800, VX = -1600, SX = VX;
/** village layout: plaza at (VX, 0, 0), church to the north (-z), the road leaves to the south (+z), bell tower top */
export const BELL: V3 = [VX + 6, 14.0, -21];
export const CASTLE: V3 = [VX - 60, 0, -230];

// ---------------- the church bell: swings while it rings ----------------
export const bellAt = (f: number) => {
  const t = f / FPS, c = shotAt(f).crowd;
  const ring = (t0: number, t1: number) => (t > t0 && t < t1 ? Math.sin((t - t0) * Math.PI * 1.6) * 0.55 * Math.min(1, (t - t0) * 2) * Math.min(1, (t1 - t) * 1.5) : 0);
  if (c === "bell") return ring(0, T.y2004 + 1);
  if (c === "bell2") return ring(T.bell2 - 0.2, T.notsick + 1);
  return 0;
};
// ---------------- Leon's car on the forest road (nose toward -z) ----------------
export type Car = { pos: V3; yaw: number; vis: boolean };
export const CAR_PARK: V3 = [VX + 3.4, 0, 60];
export const carAt = (f: number): Car => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c === "road") { const k = clamp01((t - T.y2004) / (T.leon - T.y2004)); return { pos: [VX + 1.4, 0, 150 - 70 * k], yaw: 0, vis: true }; }
  if (c === "leon") return { pos: CAR_PARK, yaw: 0.25, vis: true };
  return { pos: [0, -80, 0], yaw: 0, vis: false };
};
// ---------------- the jet ski (nose toward -z before yaw), riding the sea around the island ----------------
export type Jet = { pos: V3; yaw: number; roll: number; vis: boolean };
export const SEA = -4;
export const jetAt = (f: number): Jet => {
  const t = f / FPS, c = shotAt(f).crowd, bob = 0.06 * Math.sin(t * 7);
  if (c === "jetski") { const k = clamp01((t - T.jetski) / (T.game - T.jetski)); return { pos: [IX + 6, SEA + bob, 95 + 40 * k], yaw: Math.PI, roll: 0.04 * Math.sin(t * 3), vis: true }; }
  if (c === "end") { const k = (t - T.nobell) / (TOTAL / FPS - T.nobell); return { pos: [IX + 10, SEA + bob, 150 + 30 * k], yaw: Math.PI, roll: 0.03 * Math.sin(t * 2.4), vis: true }; }
  return { pos: [0, -80, 0], yaw: 0, roll: 0, vis: false };
};
// template leftovers (always hidden here)
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
export const heliAt = (_f: number): Heli => ({ pos: [0, -50, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false });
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
const M = (c: Crowd, a: Cam, b: Cam, ease = lin) => (f: number) => { const s = SHOTS[sid(c) - 1]; return move(a, b, f, s.a, s.b, ease); };
const V = VX;
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // the bell in the tower, then down to the villagers who drop their tools
  bell: (f) => f < S(T.drop)
    ? move(C([V + 3.5, 3.0, -6], [BELL[0], BELL[1], BELL[2]], 34), C([V + 3.4, 2.8, -5], [BELL[0], BELL[1] - 0.5, BELL[2]], 32), f, 0, S(T.drop))
    : move(C([V + 1.2, 1.7, 9.5], [V + 1.5, 1.5, 0], 46), C([V + 1.2, 1.7, 8.6], [V + 1.5, 1.6, 0], 43), f, S(T.drop), S(T.y2004)),
  // a car on a dirt road through the forest
  road: (f) => { const z = carAt(f).pos[2]; return C([V + 9, 5.5, z + 16], [V + 1.4, 1.0, z - 2], 48); },
  // Leon by the car
  leon: M("leon", C([V + 1.9, 1.62, 64.2], [V + 1.7, 1.5, 60.4], 40), C([V + 1.85, 1.62, 63.4], [V + 1.7, 1.52, 60.4], 36)),
  // the photo of the president's daughter in a folder
  photo: M("photo", C([OX + 0.05, 1.75, 0.15], [OX + 0.05, 0.8, -0.9], 40), C([OX + 0.05, 1.45, -0.1], [OX + 0.05, 0.8, -0.9], 38)),
  // he arrives and shows the photo: nobody answers
  arrive: M("arrive", C([V - 2.6, 1.7, 9.6], [V + 0.4, 1.4, 1.5], 48), C([V - 2.3, 1.7, 8.6], [V + 0.4, 1.45, 1.5], 44)),
  // a villager raises a sickle; Leon shoots first
  sickle: M("sickle", C([V + 3.6, 1.55, 6.6], [V + 0.2, 1.5, 1.6], 46), C([V + 3.3, 1.55, 6.0], [V + 0.2, 1.5, 1.6], 42)),
  // the whole village comes after him
  mob: M("mob", C([V + 0.8, 1.2, 8.4], [V - 0.2, 1.9, -6], 54), C([V + 0.7, 1.15, 7.6], [V - 0.2, 2.0, -6], 50)),
  // the bell rings again and everyone walks away
  bell2: M("bell2", C([V + 0.9, 1.9, 9.4], [V + 2.5, 3.2, -14], 50), C([V + 0.8, 2.0, 8.4], [V + 3.0, 3.8, -14], 48)),
  // not sick: controlled. The parasite inside
  plaga: (f) => f < S(T.parasite)
    ? move(C([V + 0.1, 1.68, 3.6], [V, 1.6, 0], 38), C([V + 0.08, 1.66, 3.0], [V, 1.6, 0], 34), f, S(T.notsick), S(T.parasite))
    : move(C([V + 0.1, 1.95, 4.4], [V, 1.95, 0], 42), C([V + 0.08, 1.95, 3.8], [V, 1.98, 0], 38), f, S(T.parasite), S(T.cult)),
  // the sect: the leader at the altar
  cult: M("cult", C([CHX + 0.3, 1.8, 3.6], [CHX, 2.0, -6], 46), C([CHX + 0.25, 1.8, 2.4], [CHX, 2.0, -6], 42)),
  // Ashley locked in the church
  ashley: M("ashley", C([CHX - 0.2, 1.75, -0.1], [CHX - 4.4, 1.25, -0.1], 46), C([CHX - 0.5, 1.72, -0.1], [CHX - 4.4, 1.25, -0.1], 42)),
  // he was infected before he found her
  infected: M("infected", C([CHX + 1.0, 1.66, 5.0], [CHX + 1.0, 1.56, 1.6], 38), C([CHX + 1.0, 1.64, 4.3], [CHX + 1.0, 1.58, 1.6], 33)),
  // a castle on a cliff
  castle: M("castle", C([CASTLE[0] + 30, 6, CASTLE[2] + 80], [CASTLE[0], 24, CASTLE[2]], 44), C([CASTLE[0] + 26, 7, CASTLE[2] + 72], [CASTLE[0], 25, CASTLE[2]], 42)),
  // the little castellan who never stops laughing
  salazar: M("salazar", C([HX + 0.2, 1.5, 4.4], [HX, 1.4, -0.6], 46), C([HX + 0.15, 1.45, 3.4], [HX, 1.35, -0.6], 42)),
  // an old partner, with a knife
  krauser: M("krauser", C([IX + 0.2, 1.6, 6.8], [IX, 1.45, 0], 44), C([IX + 0.15, 1.6, 5.8], [IX, 1.45, 0], 40)),
  // the laser machine takes the parasite out of both
  laser: M("laser", C([LX + 0.2, 1.6, 6.6], [LX, 1.5, 0], 46), C([LX + 0.15, 1.6, 5.6], [LX, 1.5, 0], 42)),
  // the leader turns into a monster; Leon ends it
  final: M("final", C([IX - 3.6, 1.6, 11], [IX + 0.6, 2.6, 0], 54), C([IX - 3.3, 1.6, 10], [IX + 0.6, 2.7, 0], 50)),
  // the jet ski runs; the island explodes behind
  jetski: (f) => { const z = jetAt(f).pos[2]; return C([IX + 7.5, SEA + 1.8, z + 5.5], [IX + 1, SEA + 2.4, z - 30], 46); },
  // 2005: over the sea at dawn
  facts: M("facts", C([IX + 70, 30, 160], [IX, 4, 0], 46), C([IX + 62, 32, 150], [IX, 5, 0], 44)),
  // the camera leaves the corner of the room and goes behind his shoulder
  shoulder: (f) => {
    const a = C([V + 8, 9, 10], [V, 1.0, -1], 46), b = C([V + 0.85, 1.85, 3.1], [V - 0.2, 1.55, -8], 52);
    if (f < S(T.camera + 1.0)) return move(a, { ...a, fov: 44 }, f, S(T.camera), S(T.camera + 1.0));
    if (f < S(T.camera + 2.6)) return move({ ...a, fov: 44 }, b, f, S(T.camera + 1.0), S(T.camera + 2.6));
    return move(b, C([V + 0.8, 1.85, 2.7], [V - 0.2, 1.55, -8], 50), f, S(T.camera + 2.6), S(T.restart));
  },
  // restarted many times: the first version became another game
  dmc: M("dmc", C([OX + 0.05, 1.75, 0.15], [OX + 0.05, 0.8, -0.9], 40), C([OX + 0.05, 1.5, -0.05], [OX + 0.05, 0.8, -0.9], 38)),
  // the two leave the village at dawn; the bell stays still
  lesson: M("lesson", C([V + 2.0, 1.7, 26], [V + 1.0, 3.2, -10], 44), C([V + 1.8, 1.7, 24.6], [V + 1.0, 3.4, -10], 42)),
  // no bell: only the engine (camera behind the jet ski, the two above the subtitles)
  end: (f) => { const p = jetAt(f).pos; return C([p[0] + 2.0, SEA + 1.7, p[2] - 6.4], [p[0] - 1.5, SEA + 1.0, p[2] + 40], 44); },
};
/** impact shakes (s) */
const KICKS = [SHOT, T.knife + 0.4, BLAST, BLAST + 0.4, BOOM, BOOM + 0.4];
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
  { f: 0, cInf: 0 },
  { f: S(T.drop), cInf: 2, focus: () => [V + 1.5, 1.5, 0] },
  { f: S(T.y2004), cInf: 0 },
  { f: S(T.leon), cInf: 4, focus: () => [V + 1.7, 1.55, 60.4] },
  { f: S(T.mission), cInf: 3, focus: () => [OX + 0.05, 0.81, -0.9] },
  { f: S(T.car), cInf: 2, focus: () => [V + 0.4, 1.4, 1.5] },
  { f: S(T.mob), cInf: 2, focus: () => [V, 1.6, -2] },
  { f: S(T.notsick), cInf: 4, focus: () => [V, 1.62, 0] },
  { f: S(T.cult), cInf: 3, focus: () => [CHX, 2, -6] },
  { f: S(T.found), cInf: 3, focus: () => [CHX - 2.6, 1.0, -1.0] },
  { f: S(T.before), cInf: 4, focus: () => [CHX + 1.0, 1.56, 1.6] },
  { f: S(T.castle), cInf: 0 },
  { f: S(T.salazar), cInf: 3, focus: () => [HX, 1.4, -0.6] },
  { f: S(T.partner), cInf: 3, focus: () => [IX, 1.45, 0] },
  { f: S(T.island), cInf: 2, focus: () => [LX, 1.5, 0] },
  { f: S(T.monster), cInf: 0 },
  { f: S(T.restart), cInf: 3, focus: () => [OX + 0.05, 0.81, -0.9] },
  { f: S(T.lesson), cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, S };
export const WRECK: V3 = [0, -50, 0];

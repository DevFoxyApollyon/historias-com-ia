// "Resident Evil 3: a última fuga" (2D characters in a 3D world, sets from videos/re2 plus a streetcar and a clock
// tower on the street). Timeline synced to the narration (audio/resident-evil-3/, 98.4 s of speech).
// Sets on x: city street at night + police station facade + streetcar + clock tower (x ~ 0), hall (200), corridor (260),
// lab (320), office (620), city skyline (-400).
// Light keys: "day" = night outdoors, "golden" = indoors. Per shot: tint, dawn sky.
export const FPS = 30;
export const TOTAL = 2970; // 99 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T = {
  falling: 1.55, jill: 3.57, survived: 6.33, warned: 8.13, noone: 9.8, city: 11.26, station: 16.06, colleague: 17.43,
  drop: 20.3, nemesis: 24.01, weapon: 24.88, hunt: 28.07, tired: 30.34, name: 31.56, carlos: 34.0, merc: 36.07,
  nobody: 40.22, together: 43.41, tram: 43.91, but: 46.78, sell: 49.1, tower: 52.72, infect: 53.98, faint: 57.15,
  hospital: 58.23, back: 61.78, meanwhile: 63.13, missile: 65.65, fight: 68.46, heli: 70.84, game: 73.97, choose: 77.07,
  notthree: 80.72, smaller: 83.42, detour: 85.08, lesson: 88.84, you: 95.47,
};
export const BOOM = 72.9; // the missile hits the city
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "skyline" | "jill" | "warn" | "streets" | "station" | "drop" | "nemesis" | "hunt" | "carlos" | "umbrella"
  | "tram" | "traitor" | "tower" | "faint" | "hospital" | "cured" | "missile" | "fight" | "heli" | "facts" | "choice"
  | "papers" | "lesson" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
const RED: C3 = [1.35, 0.5, 0.45];
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["skyline", 0, T.jill, "day", false],
  ["jill", T.jill, T.survived, "day", false],
  ["warn", T.survived, T.city, "golden", true],
  ["streets", T.city, T.station, "day", false],
  ["station", T.station, T.drop, "day", false],
  ["drop", T.drop, T.nemesis, "day", false],
  ["nemesis", T.nemesis, T.hunt, "day", false, [0.85, 0.8, 0.95]],
  ["hunt", T.hunt, T.carlos, "golden", true, [0.7, 0.75, 0.9]],
  ["carlos", T.carlos, T.nobody, "day", false],
  ["umbrella", T.nobody, T.together, "day", false, [0.9, 0.85, 0.95]],
  ["tram", T.together, T.but, "day", false],
  ["traitor", T.but, T.tower, "golden", true, [0.65, 0.75, 1.0]],
  ["tower", T.tower, T.faint, "day", false],
  ["faint", T.faint, T.hospital, "golden", true, [0.85, 0.8, 0.95]],
  ["hospital", T.hospital, T.back, "golden", true, [0.6, 0.95, 0.7]],
  ["cured", T.back, T.meanwhile, "golden", true],
  ["missile", T.meanwhile, T.fight, "day", false],
  ["fight", T.fight, T.heli, "golden", true, RED],
  ["heli", T.heli, T.game, "day", false],
  ["facts", T.game, T.choose, "day", false, undefined, true],
  ["choice", T.choose, T.notthree, "day", false],
  ["papers", T.notthree, T.lesson, "golden", true],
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

export const FIRE = T.fight + 1.1; // Jill fires at the giant
const FLASHES: [number, number][] = [[S(T.drop + 0.55), 0.6], [S(T.infect + 0.2), 0.5], [S(FIRE), 0.6], [S(BOOM), 1.0]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  // the missile: a long white-out that fades over a second
  const b = f - S(BOOM); if (b >= 8 && b < 36) v = Math.max(v, 0.25 * (1 - (b - 8) / 28));
  return v;
};
/** red alarm pulse in the lab (the final fight) */
export const alarmAt = (f: number) => (shotAt(f).crowd === "fight" ? 0.5 + 0.5 * Math.sin((f / FPS) * Math.PI * 2 * 1.2) : 0);
export const darkAt = (_f: number) => 0;
/** the glass tank stays whole */
export const tankBroken = (_f: number) => false;

// ---------------- the escape helicopter ----------------
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const HX = 200, CX = 260, LX = 320, RX = 500, KX = 560, OX = 620, TX = -400;
export const heliAt = (f: number): Heli => {
  const t = f / FPS;
  if (shotAt(f).crowd !== "heli") return { pos: [0, -50, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false };
  const k = clamp01((t - T.heli) / (T.game - T.heli));
  return { pos: L3([TX + 6, 14, 30], [TX - 4, 30, -2], glide(k * 0.9 + 0.1 * k)), yaw: Math.PI - 0.3, pitch: 0.18, roll: 0.05, vis: true, rotor: t * 40, smoke: false };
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
  // the city burning at night
  skyline: M("skyline", C([TX, 26, -30], [TX, 18, 80], 52), C([TX, 22, -10], [TX, 16, 80], 50), out2),
  // Jill steps out onto the street, pistol in hand
  jill: M("jill", C([1.2, 1.6, 5.5], [-0.4, 1.4, -2], 44), C([1.0, 1.6, 4.4], [-0.4, 1.45, -2], 40)),
  // she survived the mansion, warned everyone, nobody believed her
  warn: M("warn", C([HX + 0.3, 1.7, 5.2], [HX, 1.4, -0.5], 46), C([HX + 0.2, 1.65, 4.2], [HX, 1.4, -0.5], 42)),
  // the street full of the dead
  streets: M("streets", C([1.4, 1.75, 13.5], [0, 1.2, 0], 52), C([1.2, 1.7, 12.6], [0, 1.2, 0], 48)),
  // in front of the police station: a colleague runs to her
  station: M("station", C([0.4, 1.6, 37.5], [0, 2.4, 58], 48), C([0.3, 1.6, 39], [0, 2.3, 58], 42)),
  // something huge drops from the sky
  drop: M("drop", C([3.2, 1.5, 40.5], [0.2, 3.2, 50], 56), C([3.0, 1.5, 41.2], [0.2, 2.8, 50], 54), out2),
  // the hunter, from below
  nemesis: (f) => f < S(T.weapon)
    ? move(C([0.5, 0.7, 45.2], [0, 2.9, 49.5], 52), C([0.5, 0.7, 45.6], [0, 2.9, 49.5], 50), f, S(T.nemesis), S(T.weapon))
    : move(C([0.4, 0.8, 44.6], [0, 2.4, 49.5], 54), C([0.35, 0.75, 45.6], [0, 2.6, 49.5], 48), f, S(T.weapon), S(T.hunt)),
  // he follows Jill down every corridor
  hunt: M("hunt", C([CX + 0.3, 1.6, 3.8], [CX, 1.8, -12], 50), C([CX + 0.2, 1.6, 2.6], [CX, 1.9, -12], 46)),
  // Carlos and his squad by the streetcar
  carlos: (f) => f < S(T.merc)
    ? move(C([2.4, 1.7, -8.5], [0, 1.4, -20], 50), C([2.2, 1.7, -9.5], [0, 1.4, -20], 48), f, S(T.carlos), S(T.merc))
    : move(C([1.4, 1.65, -13.0], [0.5, 1.4, -18], 44), C([1.35, 1.65, -13.6], [0.5, 1.4, -18], 40), f, S(T.merc), S(T.nobody)),
  // the company's own soldiers lying in the street
  umbrella: M("umbrella", C([1.6, 1.5, 4.5], [0, 0.8, -4], 52), C([1.4, 1.5, 3.6], [0, 0.9, -4], 48)),
  // Jill and Carlos try to start the old streetcar
  tram: M("tram", C([3.2, 1.7, -11.5], [-1.2, 1.5, -22], 50), C([3.0, 1.7, -12.6], [-1.2, 1.5, -22], 46)),
  // the traitor and the stolen data
  traitor: M("traitor", C([OX - 0.2, 1.55, 2.6], [OX + 0.8, 1.3, -2], 46), C([OX - 0.1, 1.55, 1.9], [OX + 0.9, 1.3, -2], 42)),
  // the clock tower: the hunter catches her
  tower: M("tower", C([1.0, 1.2, -71.5], [0, 9.6, -96], 58), C([0.9, 1.2, -72.5], [0, 9.3, -96], 56)),
  // she passes out
  faint: M("faint", C([OX - 1.8, 1.3, 2.4], [OX - 2.5, 0.35, -2], 44), C([OX - 1.85, 1.2, 1.9], [OX - 2.5, 0.35, -2], 40)),
  // Carlos crosses the hospital full of the dead
  hospital: M("hospital", C([CX + 0.2, 1.5, 3.2], [CX, 1.3, -10], 52), C([CX + 0.2, 1.45, 2.4], [CX, 1.3, -10], 48)),
  // back in time with the vaccine
  cured: M("cured", C([OX - 1.3, 1.4, 3.0], [OX - 2.1, 0.6, -2], 46), C([OX - 1.3, 1.4, 2.5], [OX - 2.1, 0.65, -2], 42)),
  // the government decides: a missile
  missile: M("missile", C([TX, 24, -40], [TX, 34, 80], 56), C([TX, 22, -30], [TX, 32, 80], 52)),
  // the last fight in the lab
  fight: M("fight", C([LX + 0.1, 1.5, 4.6], [LX + 0.2, 1.7, -3], 56), C([LX + 0.1, 1.5, 4.0], [LX + 0.2, 1.6, -3], 54)),
  // the helicopter escapes seconds before the flash
  heli: M("heli", C([TX + 14, 22, -40], [TX + 2, 22, 20], 54), C([TX + 12, 26, -38], [TX - 2, 28, 0], 54)),
  // 1999: over the ruined city at dawn
  facts: M("facts", C([TX + 30, 40, -40], [TX, 20, 80], 52), C([TX + 20, 44, -30], [TX, 22, 80], 50)),
  // fight or run
  choice: M("choice", C([0.4, 1.65, 6.2], [0, 1.6, -6], 48), C([0.35, 1.65, 5.2], [0, 1.6, -6], 44)),
  // "1.9" crossed out, "3" on top
  papers: M("papers", C([OX - 0.05, 2.0, 0.5], [OX - 0.05, 0.8, -0.72], 44), C([OX - 0.05, 1.8, 0.25], [OX - 0.05, 0.8, -0.72], 40)),
  // a perfect hunter, a city lost
  lesson: M("lesson", C([TX, 30, -20], [TX, 20, 80], 54), C([TX, 24, -6], [TX, 18, 80], 50), out2),
  // the two from behind, looking at what is left
  end: M("end", C([TX, 2.0, -9.5], [TX, 9, 80], 44), C([TX, 2.0, -8.3], [TX, 9.5, 80], 41)),
};
/** impact shakes (s): the drop, the infection, the shot, the missile */
const KICKS = [T.drop + 0.55, T.infect + 0.2, T.hunt + 1.2, T.hunt + 3.0, T.hunt + 4.8, FIRE, FIRE + 0.7, BOOM, BOOM + 0.3];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
export const camAt = (id: number, f: number): Cam => {
  const c = CAMS[SHOTS[id - 1].crowd](f), k = kickAt(f / FPS) * 0.06;
  return k ? { ...c, pos: [c.pos[0] + k, c.pos[1] + k * 0.6, c.pos[2]], roll: c.roll + k * 0.3 } : c;
};

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp; kept low: the user found strong blur "borrado") ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: S(T.jill), cInf: 4, focus: () => [-0.4, 1.5, -1.5] },
  { f: S(T.survived), cInf: 4, focus: () => [HX, 1.5, -0.5] },
  { f: S(T.city), cInf: 2, focus: () => [0, 1.3, 2] },
  { f: S(T.station), cInf: 2, focus: () => [0, 1.4, 46] },
  { f: S(T.drop), cInf: 0 },
  { f: S(T.nemesis), cInf: 2, focus: () => [0, 2.6, 49] },
  { f: S(T.hunt), cInf: 2, focus: () => [CX, 1.6, -4] },
  { f: S(T.carlos), cInf: 2, focus: () => [0.6, 1.5, -17] },
  { f: S(T.merc), cInf: 4, focus: () => [0.6, 1.5, -17] },
  { f: S(T.nobody), cInf: 2, focus: () => [0.3, 1.2, -1] },
  { f: S(T.together), cInf: 2, focus: () => [0.2, 1.5, -20] },
  { f: S(T.but), cInf: 4, focus: () => [OX + 1.0, 1.5, -2.4] },
  { f: S(T.tower), cInf: 0 },
  { f: S(T.faint), cInf: 4, focus: () => [OX - 2.5, 0.6, -2] },
  { f: S(T.hospital), cInf: 2, focus: () => [CX, 1.4, -5] },
  { f: S(T.back), cInf: 4, focus: () => [OX - 2.3, 0.8, -1.8] },
  { f: S(T.meanwhile), cInf: 0 },
  { f: S(T.fight), cInf: 0 },
  { f: S(T.heli), cInf: 0 },
  { f: S(T.choose), cInf: 2, focus: () => [0, 1.5, 2] },
  { f: S(T.notthree), cInf: 3, focus: () => [OX - 0.05, 0.81, -0.72] },
  { f: S(T.lesson), cInf: 0 },
  { f: S(T.you), cInf: 2, focus: () => [TX, 1.6, 0] },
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

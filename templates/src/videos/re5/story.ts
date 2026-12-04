// "Resident Evil 5 (com as DLCs): a luz no peito" (2D characters in a 3D world, game-look outfits in the channel style).
// Timeline synced to the narration (audio/resident-evil-5/, 113.7 s of speech).
// Sets on x: hall = Spencer's mansion (200), corridor = the escape building (260), lab (320), office (620), church (720, unused),
// heli pad on the island (-800), African village in the afternoon sun + the mansion on its cliff (-1600), volcano (-2300).
// Light keys: "day" = night outdoors, "golden" = indoors. Per shot: tint, dawn sky (warm afternoon in Africa).
export const FPS = 30;
export const TOTAL = 3420; // 114 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T = {
  y2006: 3.67, inside: 7.57, dead: 8.34, killer: 10.17, fast: 11.23, cant: 12.73, tackle: 14.62, window: 15.72, cliff: 16.98,
  body: 18.15, dead2: 19.45, notbelieve: 21.57, y2009: 22.43, africa: 23.06, beside: 25.29, sheva: 26.96, village: 27.99,
  turn: 29.23, parasite: 31.48, stronger: 33.36, mission: 34.43, photo: 35.91, alive: 37.1, wesker: 38.07, company: 39.64,
  plan: 41.68, uroboros: 43.85, world: 44.51, jill: 46.06, side: 47.2, device: 48.73, fight: 51.58, pull: 54.25, off: 55.64,
  weak: 56.68, stay: 59.08, dlc: 64.17, josh: 65.09, soldier: 67.13, building: 69.34, heli: 72.94, volcano: 75.55,
  rockets: 76.52, sinks: 80.24, rescue: 81.88, game: 85.83, ps3: 88.63, duo: 91.22, sold: 95.26, ah: 98.38, punch: 98.84,
  meme: 102.19, lesson: 104.79, light2: 107.96, off2: 109.83, you: 111.19,
};
export const CRASH = T.window + 0.25; // the two break through the window
export const ROCKET = T.rockets + 1.4; // the two rockets hit Wesker
export const PUNCH = T.punch + 1.0; // the fist meets the boulder
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, BLAST = ROCKET, SHOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "hook" | "manor" | "spencer" | "fast" | "window" | "cliff" | "dead" | "africa" | "sheva" | "majini" | "photo"
  | "wesker" | "uroboros" | "jill" | "free" | "escape" | "heli" | "volcano" | "rescue" | "facts" | "duo" | "punch" | "lesson" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
const MANOR: C3 = [0.8, 0.78, 1.0];
const LAVA: C3 = [1.35, 0.72, 0.5];
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["hook", 0, T.y2006, "golden", true, [0.55, 0.6, 0.85]],
  ["manor", T.y2006, T.inside, "day", false, [0.78, 0.74, 1.0]],
  ["spencer", T.inside, T.fast, "golden", true, [1.1, 0.8, 0.78]],
  ["fast", T.fast, T.tackle, "golden", true, [0.86, 0.76, 1.1]],
  ["window", T.tackle, T.cliff, "golden", true, [0.7, 0.8, 1.06]],
  ["cliff", T.cliff, T.dead2, "day", false, [0.86, 0.72, 0.92]],
  ["dead", T.dead2, T.y2009, "golden", true, [0.65, 0.7, 0.95]],
  ["africa", T.y2009, T.beside, "day", false, [1.15, 1.0, 0.82], true],
  ["sheva", T.beside, T.village, "day", false, [1.06, 1.02, 0.96], true],
  ["majini", T.village, T.mission, "day", false, [1.15, 0.9, 0.78], true],
  ["photo", T.mission, T.wesker, "golden", true, [1.02, 0.98, 0.92]],
  ["wesker", T.wesker, T.plan, "golden", true, [0.85, 0.95, 1.06]],
  ["uroboros", T.plan, T.jill, "golden", true, [0.9, 0.8, 1.08]],
  ["jill", T.jill, T.pull, "golden", true, [1.2, 0.62, 0.62]],
  ["free", T.pull, T.dlc, "golden", true, [0.85, 0.88, 1.06]],
  ["escape", T.dlc, T.heli, "golden", true, [0.95, 0.78, 0.86]],
  ["heli", T.heli, T.volcano, "day", false, [0.8, 0.88, 1.04]],
  ["volcano", T.volcano, T.rescue, "day", false, LAVA],
  ["rescue", T.rescue, T.game, "day", false, [1.15, 0.88, 0.85]],
  ["facts", T.game, T.duo, "day", false, [1.1, 1.0, 0.88], true],
  ["duo", T.duo, T.ah, "golden", true, [1.0, 0.96, 0.9]],
  ["punch", T.ah, T.lesson, "day", false, LAVA],
  ["lesson", T.lesson, T.light2, "day", false, [1.08, 0.94, 0.96], true],
  ["end", T.light2, TOTAL / FPS, "day", false, [1.04, 0.98, 0.86], true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
/** storm over the mansion: rain overlay in these shots (RE5.tsx) */
/** subtitle start times (s), from texto.json: faces change with each subtitle (cast.ts ex()) */
export const SUBT = [0.06, 1.31, 2.45, 3.67, 4.55, 5.1, 6.02, 7.57, 8.34, 10.17, 11.23, 12.73, 14.62, 15.72, 16.98, 18.15, 19.45, 20.3, 21.57, 22.43, 23.06, 23.95, 25.29, 26.27, 26.96, 27.99, 29.23, 30.12, 31.48, 32.27, 33.36, 34.43, 35.91, 37.1, 37.52, 38.07, 39.64, 40.45, 41.68, 42.61, 43.85, 44.51, 46.06, 47.2, 48.73, 50.25, 51.58, 52.84, 54.25, 55.64, 56.68, 59.08, 60.82, 62.37, 64.17, 65.09, 67.13, 69.34, 70.7, 72.94, 74.01, 75.55, 76.52, 78.1, 80.24, 81.88, 83.62, 85.83, 87.11, 88.63, 90.03, 91.22, 93.0, 95.26, 96.5, 98.38, 98.84, 100.08, 102.19, 103.25, 104.79, 105.36, 106.7, 107.96, 109.09, 109.83, 111.19, 111.77, 113.02];
export const rainAt = (f: number) => ["manor", "window", "cliff", "dead"].includes(shotAt(f).crowd);

const FLASHES: [number, number][] = [[S(T.y2006 + 0.6), 0.5], [S(T.y2006 + 2.4), 0.35], [S(CRASH), 0.7], [S(T.cliff + 0.8), 0.45],
  [S(T.pull), 0.5], [S(ROCKET), 0.7], [S(PUNCH), 0.4]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** red pulse in the lab while Jill is under control */
export const alarmAt = (f: number) => (shotAt(f).crowd === "jill" ? 0.5 + 0.5 * Math.sin((f / FPS) * Math.PI * 2 * 1.2) : 0);
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;
/** the red light on the device: blinking while it controls her */
export const deviceOn = (t: number) => Math.sin(t * Math.PI * 2 * 1.6) > -0.2;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const HX = 200, CX = 260, LX = 320, RX = 500, KX = 560, OX = 620, CHX = 720, TX = -400, IX = -800, VX = -1600, SX = VX, VOX = -2300;
export const BELL: V3 = [VX + 6, 14.0, -21];
export const CASTLE: V3 = [VX - 60, 0, -230];

export const bellAt = (_f: number) => 0;
export type Car = { pos: V3; yaw: number; vis: boolean };
export const CAR_PARK: V3 = [VX + 3.4, 0, 60];
export const carAt = (_f: number): Car => ({ pos: [0, -80, 0], yaw: 0, vis: false });
export type Jet = { pos: V3; yaw: number; roll: number; vis: boolean };
export const SEA = -4;
export const jetAt = (_f: number): Jet => ({ pos: [0, -80, 0], yaw: 0, roll: 0, vis: false });

// ---------------- the BSAA helicopter (nose toward +z before yaw, origin on the ground under its centre) ----------------
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
export const heliAt = (f: number): Heli => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c === "heli") return { pos: [IX + 3, 0, -2], yaw: -0.6, pitch: 0, roll: 0, vis: true, rotor: t * (t > T.heli + 1.2 ? 40 : 18), smoke: false };
  if (c === "rescue") { const k = glide((t - T.rescue) / 2.4); return { pos: L3([VOX + 4, 26, -8], [VOX + 1.5, 7.5, 1], k), yaw: -0.3, pitch: 0.05 * (1 - k), roll: 0, vis: true, rotor: t * 40, smoke: false }; }
  return { pos: [0, -50, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false };
};
/** the boulder Chris punches off the ledge */
export const boulderAt = (f: number): { pos: V3; rot: number; vis: boolean } => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c !== "punch") return { pos: [0, -80, 0], rot: 0, vis: false };
  const k = clamp01((t - PUNCH) / 3.2), fall = Math.max(0, k - 0.45) / 0.55;
  return { pos: [VOX + 1.6 + 5.2 * k, 2.1 - 12 * fall * fall, -1.5 - 1.2 * k], rot: 2.2 * k, vis: true };
};
/** Wesker sinks into the lava */
export const weskerY = (t: number) => -6 + 0.4 - 3.0 * clamp01((t - T.sinks) / 1.4);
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
  // a red light blinking on a chest
  hook: M("hook", C([LX + 0.05, 1.32, 2.4], [LX, 1.25, -0.5], 36), C([LX + 0.04, 1.3, 2.0], [LX, 1.22, -0.5], 33)),
  // 2006: the mansion on its cliff in the storm
  manor: M("manor", C([CASTLE[0] + 34, 8, CASTLE[2] + 86], [CASTLE[0], 26, CASTLE[2]], 44), C([CASTLE[0] + 29, 9, CASTLE[2] + 76], [CASTLE[0], 27, CASTLE[2]], 42)),
  // Spencer dead in his chair, Wesker behind it
  spencer: M("spencer", C([HX + 0.4, 1.6, 5.2], [HX, 1.4, -2.6], 46), C([HX + 0.3, 1.6, 4.2], [HX, 1.45, -2.6], 42)),
  // too fast to follow
  fast: M("fast", C([HX - 0.55, 1.5, 3.4], [HX - 0.1, 1.38, 0], 40), C([HX - 0.6, 1.5, 2.9], [HX - 0.2, 1.38, 0], 38)),
  // Jill throws herself at him; both through the window
  window: M("window", C([HX - 2.0, 1.7, 7.0], [HX + 6.5, 2.0, 2.4], 50), C([HX - 1.6, 1.7, 6.4], [HX + 6.8, 2.1, 2.4], 46)),
  // the cliff under the window: nobody finds the body
  cliff: M("cliff", C([CASTLE[0] + 10, 6, CASTLE[2] + 60], [CASTLE[0] + 2, 18, CASTLE[2] + 20], 46), C([CASTLE[0] + 9, 5, CASTLE[2] + 56], [CASTLE[0] + 2, 14, CASTLE[2] + 20], 44)),
  // Chris alone at the broken window
  dead: (f) => f < S(T.notbelieve)
    ? move(C([HX + 2.6, 1.65, 6.2], [HX + 7.4, 2.0, 2.4], 44), C([HX + 3.0, 1.65, 5.5], [HX + 7.4, 2.0, 2.4], 40), f, S(T.dead2), S(T.notbelieve))
    : move(C([HX + 4.1, 1.5, 3.35], [HX + 6.2, 1.32, 2.6], 36), C([HX + 4.3, 1.5, 3.3], [HX + 6.2, 1.34, 2.6], 34), f, S(T.notbelieve), S(T.y2009)),
  // 2009: an African village in the afternoon sun
  africa: M("africa", C([V + 1.5, 9, 34], [V, 1.2, -2], 46), C([V + 1.2, 7.5, 29], [V, 1.4, -2], 46)),
  // Chris and his new partner
  sheva: (f) => f < S(T.sheva)
    ? move(C([V + 0.4, 1.6, 9.2], [V + 0.3, 1.5, 4.4], 42), C([V + 0.35, 1.6, 8.3], [V + 0.3, 1.5, 4.4], 38), f, S(T.beside), S(T.sheva))
    : move(C([V + 0.85, 1.42, 6.7], [V + 0.9, 1.3, 4.5], 36), C([V + 0.85, 1.42, 6.4], [V + 0.9, 1.3, 4.5], 34), f, S(T.sheva), S(T.village)),
  // the villagers turn at the same time
  majini: M("majini", C([V + 1.0, 1.75, 10.6], [V + 0.4, 1.5, -1], 50), C([V + 0.9, 1.7, 9.4], [V + 0.4, 1.5, -1], 46)),
  // a photo of Jill
  photo: M("photo", C([OX + 0.05, 1.75, 0.15], [OX + 0.05, 0.8, -0.9], 40), C([OX + 0.05, 1.45, -0.1], [OX + 0.05, 0.8, -0.9], 38)),
  // Wesker alive, with the rich company's woman
  wesker: M("wesker", C([LX + 0.3, 1.65, 4.6], [LX, 1.6, -1.4], 44), C([LX + 0.25, 1.65, 3.7], [LX, 1.6, -1.4], 40)),
  // the new virus
  uroboros: M("uroboros", C([LX + 3.7, 1.55, -2.6], [LX + 3.6, 1.3, -4.1], 40), C([LX + 3.7, 1.5, -3.0], [LX + 3.6, 1.3, -4.1], 36)),
  // Jill comes back on Wesker's side: the device rules her
  jill: (f) => f < S(T.device)
    ? move(C([LX + 0.2, 1.6, 4.4], [LX, 1.5, -1.0], 44), C([LX + 0.15, 1.6, 3.6], [LX, 1.5, -1.0], 40), f, S(T.jill), S(T.device))
    : f < S(T.fight)
      ? move(C([LX + 0.05, 1.35, 1.9], [LX, 1.3, -1.0], 34), C([LX + 0.04, 1.35, 1.6], [LX, 1.3, -1.0], 32), f, S(T.device), S(T.fight))
      : move(C([LX - 3.2, 1.6, 4.6], [LX + 0.2, 1.4, -1.0], 50), C([LX - 2.9, 1.6, 4.0], [LX + 0.2, 1.4, -1.0], 46), f, S(T.fight), S(T.pull)),
  // the device comes off; she stays behind
  free: (f) => f < S(T.weak)
    ? move(C([LX + 0.5, 1.5, 3.8], [LX, 1.1, -1.0], 44), C([LX + 0.4, 1.45, 3.2], [LX, 1.1, -1.0], 42), f, S(T.pull), S(T.weak))
    : f < S(T.stay)
      ? move(C([LX + 0.2, 1.05, 1.7], [LX, 0.85, -1.0], 36), C([LX + 0.18, 1.05, 1.35], [LX, 0.85, -1.0], 34), f, S(T.weak), S(T.stay))
      : move(C([LX + 0.4, 1.45, 3.2], [LX + 0.3, 1.1, -1.4], 42), C([LX + 0.4, 1.45, 2.8], [LX + 0.3, 1.1, -1.6], 40), f, S(T.stay), S(T.dlc)),
  // the DLC: Jill and Josh run through a building full of enemies
  escape: M("escape", C([CX + 0.3, 1.6, 3.4], [CX, 1.5, -8], 48), C([CX + 0.3, 1.6, 2.4], [CX, 1.5, -8], 46)),
  // they reach a helicopter
  heli: M("heli", C([IX - 8, 2.4, 14], [IX + 2, 1.6, -2], 50), C([IX - 7.2, 2.4, 12.6], [IX + 2, 1.7, -2], 48)),
  // the volcano: two rockets; Wesker sinks into the lava
  volcano: (f) => f < S(T.sinks)
    ? move(C([VOX - 3.0, 1.9, 9.0], [VOX + 0.4, -2.0, -12], 52), C([VOX - 2.8, 1.9, 8.2], [VOX + 0.4, -2.2, -12], 50), f, S(T.volcano), S(T.sinks))
    : move(C([VOX + 0.3, 1.2, -4.5], [VOX, -5.6, -14], 44), C([VOX + 0.3, 1.0, -5.2], [VOX, -5.8, -14], 40), f, S(T.sinks), S(T.rescue)),
  // Jill's helicopter comes down for them
  rescue: M("rescue", C([VOX - 6, 1.4, 12], [VOX + 1, 6, -2], 54), C([VOX - 5.6, 1.4, 11], [VOX + 1, 6.5, -2], 52)),
  // 2009: over the village
  facts: M("facts", C([V + 40, 26, 60], [V, 2, -10], 46), C([V + 34, 28, 52], [V, 3, -10], 44)),
  // the first one made for two players
  duo: M("duo", C([OX + 0.05, 1.75, 0.15], [OX + 0.05, 0.8, -0.9], 40), C([OX + 0.05, 1.5, -0.05], [OX + 0.05, 0.8, -0.9], 38)),
  // Chris punches a giant boulder
  punch: M("punch", C([VOX + 0.6, 1.6, 8.4], [VOX + 0.9, 1.6, -1.2], 50), C([VOX + 0.6, 1.6, 7.4], [VOX + 1.4, 1.5, -1.6], 48)),
  // the three at dawn, from behind
  lesson: M("lesson", C([V + 0.4, 1.7, 22], [V + 0.2, 2.4, -20], 46), C([V + 0.35, 1.7, 21], [V + 0.2, 2.6, -20], 44)),
  // the device on the ground: the light is off
  end: M("end", C([V + 0.9, 0.75, 16.9], [V + 0.9, 0.0, 15.6], 40), C([V + 0.9, 0.62, 16.6], [V + 0.9, 0.0, 15.6], 36)),
};
/** impact shakes (s) */
const KICKS = [CRASH, T.pull, ROCKET, ROCKET + 0.4, PUNCH];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  hook: "lab", manor: "ext", spencer: "hall", fast: "hall", window: "hall", cliff: "ext", dead: "hall", africa: "village", sheva: "village",
  majini: "village", photo: "office", wesker: "lab", uroboros: "lab", jill: "lab", free: "lab", escape: "corridor", heli: "island",
  volcano: "volcano", rescue: "volcano", facts: "sky", duo: "office", punch: "volcano", lesson: "village", end: "village",
};
const WHIP = 5; // frames on each side of the cut
/** whip angle (rad) at frame f of shot id: spins out of the old place, the cut lands mid-spin, spins in on the new one */
export const whipAt = (id: number, f: number) => {
  const s = SHOTS[id - 1], nx = SHOTS[id], pv = SHOTS[id - 2];
  if (nx && PLACE[nx.crowd] !== PLACE[s.crowd] && f >= s.b - WHIP) { const u = (f - (s.b - WHIP) + 1) / WHIP; return 0.9 * u * u; }
  if (pv && PLACE[pv.crowd] !== PLACE[s.crowd] && f < s.a + WHIP) { const u = 1 - (f - s.a) / WHIP; return -0.9 * u * u; }
  return 0;
};
export const camAt = (id: number, f: number): Cam => {
  let c = CAMS[SHOTS[id - 1].crowd](f);
  const w = whipAt(id, f);
  if (w) { const d = [c.look[0] - c.pos[0], c.look[2] - c.pos[2]], ca = Math.cos(w), sa = Math.sin(w);
    c = { ...c, look: [c.pos[0] + d[0] * ca - d[1] * sa, c.look[1], c.pos[2] + d[0] * sa + d[1] * ca], roll: c.roll + 0.08 * Math.sign(w) * Math.abs(w) }; }
  const k = kickAt(f / FPS) * 0.06;
  return k ? { ...c, pos: [c.pos[0] + k, c.pos[1] + k * 0.6, c.pos[2]], roll: c.roll + k * 0.3 } : c;
};
/** the light changes with the emotion (kit comum 10: paletaNoTempo): the tint slides to a new one in ~1.2 s */
const MOOD: Partial<Record<Crowd, { t: number; to: C3 }>> = {
  dead: { t: T.notbelieve, to: [0.9, 0.82, 0.86] },   // night blue -> his resolve warms it
  free: { t: T.off, to: [1.12, 0.96, 0.9] },          // the light goes out: cold lab -> dawn pink
  volcano: { t: T.sinks, to: [1.1, 0.86, 0.72] },     // the lava calms once he sinks
};
export const tintAt = (sh: ShotDef, t: number): C3 => {
  const a = sh.tint ?? [1, 1, 1], m = MOOD[sh.crowd];
  if (!m) return a;
  const k = clamp01((t - m.t) / 1.2), e = k * k * (3 - 2 * k);
  return [a[0] + (m.to[0] - a[0]) * e, a[1] + (m.to[1] - a[1]) * e, a[2] + (m.to[2] - a[2]) * e];
};

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp; kept low) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 5, focus: () => [LX, 1.2, -0.45] },
  { f: S(T.y2006), cInf: 0 },
  { f: S(T.inside), cInf: 3, focus: () => [HX, 1.4, -2.6] },
  { f: S(T.cliff), cInf: 0 },
  { f: S(T.dead2), cInf: 3, focus: () => [HX + 6.2, 1.6, 2.6] },
  { f: S(T.y2009), cInf: 0 },
  { f: S(T.beside), cInf: 3, focus: () => [V + 0.3, 1.5, 4.4] },
  { f: S(T.village), cInf: 2, focus: () => [V, 1.5, -1] },
  { f: S(T.mission), cInf: 3, focus: () => [OX + 0.05, 0.81, -0.9] },
  { f: S(T.wesker), cInf: 3, focus: () => [LX, 1.6, -1.4] },
  { f: S(T.plan), cInf: 4, focus: () => [LX + 3.6, 1.3, -4.1] },
  { f: S(T.jill), cInf: 3, focus: () => [LX, 1.4, -1.0] },
  { f: S(T.dlc), cInf: 2, focus: () => [CX, 1.5, -3] },
  { f: S(T.heli), cInf: 0 },
  { f: S(T.game), cInf: 0 },
  { f: S(T.duo), cInf: 3, focus: () => [OX + 0.05, 0.81, -0.9] },
  { f: S(T.ah), cInf: 2, focus: () => [VOX + 1, 1.5, -1.4] },
  { f: S(T.lesson), cInf: 0 },
  { f: S(T.light2), cInf: 4, focus: () => [V + 0.9, 0.02, 15.6] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, VOX, S };
export const WRECK: V3 = [0, -50, 0];

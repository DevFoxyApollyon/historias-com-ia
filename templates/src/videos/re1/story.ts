// "Resident Evil 1: a história da mansão" (2D characters in a 3D world). Timeline synced to the narration
// (audio/resident-evil-1/narracao.mp3, 89.4 s; legendas em audio/resident-evil-1/legendas.json).
// Sets live far apart on x so fog hides each from the others:
//   forest + mansion (x ~ 0): clearing at the origin, mansion facade at z = 42, flat roof + helipad at y = 11
//   hall x ~ 200, corridor x ~ 260, lab x ~ 320, city at dawn x ~ -400.
// Light keys: "day" = night outdoors (moonlight + fog), "golden" = indoors (dim lamps). Per shot: tint, dawn sky.
export const FPS = 30;
export const TOTAL = 2745; // 91.5 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T = {
  bravo: 7.27, gone: 11.19, alpha: 12.55, land: 17.43, dogs: 18.3, dies: 20.33, flee: 21.64, run: 23.86, mansion: 27.03,
  inside: 28.82, corridor: 31.73, turn: 34.17, notHuman: 35.71, trap: 37.03, locked: 38.76, below: 42.6, umbrella: 45.12,
  virus: 49.17, worst: 53.01, wesker: 54.03, tyrant: 56.94, tyrantWord: 60.45, wakes: 61.52, attacks: 63.63,
  roof: 66.04, pilot: 68.61, launcher: 69.55, shot: 70.91, game: 73.28, lesson: 79.17, papers: 85.73, you: 87.47,
};
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "tape" | "bravo" | "alpha" | "dogs" | "run" | "mansion" | "hall" | "kneel" | "zombie" | "locked" | "lab" | "tubes"
  | "wesker" | "tank" | "attack" | "roof" | "explode" | "city" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: S(T.bravo), light: "day", crowd: "tape", inside: false },
  { id: 2, a: S(T.bravo), b: S(T.alpha), light: "day", crowd: "bravo", inside: false },
  { id: 3, a: S(T.alpha), b: S(T.land), light: "day", crowd: "alpha", inside: false },
  { id: 4, a: S(T.land), b: S(T.run), light: "day", crowd: "dogs", inside: false },
  { id: 5, a: S(T.run), b: S(T.mansion), light: "day", crowd: "run", inside: false },
  { id: 6, a: S(T.mansion), b: S(T.inside), light: "day", crowd: "mansion", inside: false },
  { id: 7, a: S(T.inside), b: S(T.corridor), light: "golden", crowd: "hall", inside: true },
  { id: 8, a: S(T.corridor), b: S(T.notHuman), light: "golden", crowd: "kneel", inside: true, tint: [0.5, 0.66, 0.6] },
  { id: 9, a: S(T.notHuman), b: S(T.trap), light: "golden", crowd: "zombie", inside: true, tint: [0.55, 0.8, 0.62] },
  { id: 10, a: S(T.trap), b: S(T.below), light: "golden", crowd: "locked", inside: true, tint: [0.55, 0.66, 0.62] },
  { id: 11, a: S(T.below), b: S(T.virus), light: "golden", crowd: "lab", inside: true, tint: [0.92, 1.02, 1.12] },
  { id: 12, a: S(T.virus), b: S(T.worst), light: "golden", crowd: "tubes", inside: true, tint: [0.8, 1.05, 0.9] },
  { id: 13, a: S(T.worst), b: S(T.tyrant), light: "golden", crowd: "wesker", inside: true, tint: [1.25, 0.6, 0.6] },
  { id: 14, a: S(T.tyrant), b: S(T.wakes), light: "golden", crowd: "tank", inside: true, tint: [1.0, 0.85, 0.85] },
  { id: 15, a: S(T.wakes), b: S(T.roof), light: "golden", crowd: "attack", inside: true, tint: [1.3, 0.6, 0.6] },
  { id: 16, a: S(T.roof), b: S(T.game), light: "day", crowd: "roof", inside: false },
  { id: 17, a: S(T.game), b: S(T.lesson), light: "day", crowd: "explode", inside: false, dawn: true },
  { id: 18, a: S(T.lesson), b: S(T.you), light: "day", crowd: "city", inside: false, dawn: true },
  { id: 19, a: S(T.you), b: TOTAL, light: "day", crowd: "end", inside: false },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

/** white/orange flash overlay (glass bursting, the rocket hit, the explosion) */
const FLASHES: [number, number][] = [[S(T.wakes), 0.55], [S(T.attacks), 0.4], [S(T.shot) + 8, 0.9], [S(T.game) + 6, 0.5]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** red alarm pulse in the lab after the betrayal */
export const alarmAt = (f: number) => (f >= S(T.worst) && f < S(T.roof) ? 0.5 + 0.5 * Math.sin((f / FPS) * Math.PI * 2 * 0.9) : 0);
export const darkAt = (_f: number) => 0;

// ---------------- the helicopter ----------------
export type Heli = { pos: V3; yaw: number; pitch: number; vis: boolean; rotor: number };
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const heliAt = (f: number): Heli => {
  const t = f / FPS, rotor = t * 31;
  const id = shotAt(f).id;
  if (id === 2) { const k = smooth((t - T.bravo) / (T.alpha - T.bravo)); return { pos: L3([2, 9, 4], [-14, 17, 70], k), yaw: -0.2, pitch: 0.15, vis: true, rotor }; }
  if (id === 3) return { pos: [-2.5, 0, -6.5], yaw: 0.5, pitch: 0, vis: true, rotor };
  if (id === 4) { const k = smooth((t - T.flee) / 2.2); return { pos: L3([-2.5, 0, -6.5], [-8, 14, -30], k), yaw: 0.5, pitch: 0.18 * Math.min(1, k * 4), vis: true, rotor }; }
  if (id === 16) { const k = smooth((t - T.pilot + 1.2) / 1.6); return { pos: L3([12, 22, 70], [1.5, 15.5, 58], k), yaw: Math.PI + 0.3, pitch: 0.05, vis: t > T.pilot - 1.3, rotor }; }
  if (id === 17) { const k = (t - T.game) / (T.lesson - T.game); return { pos: L3([10, 16, 30], [-6, 22, 2], k), yaw: Math.PI * 1.15, pitch: 0.12, vis: true, rotor }; }
  return { pos: [0, -50, 0], yaw: 0, pitch: 0, vis: false, rotor };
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
const sh = (id: number) => SHOTS[id - 1];
const M = (id: number, a: Cam, b: Cam, ease = lin) => (f: number) => move(a, b, f, sh(id).a, sh(id).b, ease);
const HX = 200, CX = 260, LX = 320, TX = -400;
const CAMS: Record<number, (f: number) => Cam> = {
  // through the dark trees to the police tape
  1: M(1, C([-5, 1.7, -32], [-1, 1.4, -14], 46, 0.02), C([-1.2, 1.55, -20.5], [0, 1.3, -13], 40, 0.0), out2),
  // the Bravo helicopter disappears over the forest
  2: M(2, C([0, 2.2, -6], [0, 9, 10], 56), C([0, 2.4, -5], [-6, 14, 40], 50), out2),
  // the Alpha team, lined up in the clearing
  3: M(3, C([2.4, 1.7, 10.5], [0.4, 1.3, 0.5], 50), C([-1.6, 1.7, 10.0], [0.4, 1.3, 0.5], 46)),
  // the dogs: wider, from the trees
  4: M(4, C([5.5, 2.4, 9.5], [-0.5, 1.2, -1], 52, -0.03), C([4.8, 2.6, 10.5], [-1.5, 3, -6], 56, -0.02)),
  // they run toward the mansion (camera at the door, looking back at them)
  5: M(5, C([0, 1.6, 37.5], [0, 1.3, 20], 44), C([0, 1.65, 38.5], [0, 1.4, 24], 40)),
  // the mansion
  6: M(6, C([0, 1.7, 22], [0, 6.5, 42], 52), C([0, 2.4, 26], [0, 7, 42], 48), out2),
  // the hall: small people in a big silent room
  7: M(7, C([HX + 5.5, 6.2, 7.5], [HX, 1.2, -1.5], 58), C([HX + 4.5, 5.6, 7.8], [HX, 1.2, -1.5], 54)),
  // the corridor: someone kneels, then turns
  8: M(8, C([CX + 0.4, 1.55, 3.2], [CX, 0.9, -4.5], 44), C([CX + 0.2, 1.45, 1.6], [CX, 0.9, -4.5], 40)),
  9: M(9, C([CX + 0.1, 1.2, -2.7], [CX, 1.1, -4.6], 40), C([CX + 0.05, 1.15, -3.1], [CX, 1.1, -4.6], 34), out2),
  // locked doors, more of them coming
  10: M(10, C([CX - 0.7, 1.6, 2.8], [CX + 0.5, 1.2, -6], 52), C([CX - 0.65, 1.6, 2.2], [CX + 0.45, 1.2, -7], 48)),
  // the lab under the house: the camera comes down with them
  11: M(11, C([LX, 4.6, 9.2], [LX, 1.6, -4], 56), C([LX, 1.8, 8.6], [LX, 1.5, -4], 52), out2),
  // the virus in the tubes
  12: M(12, C([LX - 3.2, 1.5, 6], [LX - 5.6, 1.3, 2], 44), C([LX - 3.2, 1.5, -0.5], [LX - 5.6, 1.3, -4.5], 44)),
  // the traitor
  13: M(13, C([LX, 1.85, -2.6], [LX, 1.75, -5], 38), C([LX, 1.85, -3.0], [LX, 1.75, -5], 32)),
  // the tank and the weapon
  14: M(14, C([LX, 1.9, 5.2], [LX, 1.9, -7], 52), C([LX, 1.95, 3.8], [LX, 2.0, -7], 48)),
  // it wakes up and attacks
  15: M(15, C([LX + 3.6, 1.8, -0.6], [LX, 2.1, -7.5], 52), C([LX + 3.2, 1.7, -1.4], [LX, 2.0, -6.5], 48)),
  // the roof
  16: M(16, C([0.6, 12.9, 41.0], [0, 12.5, 52.5], 50), C([-0.4, 12.8, 42.0], [0, 12.9, 52.5], 47)),
  // the helicopter leaves, the mansion explodes, dawn
  17: M(17, C([26, 22, 12], [0, 8, 50], 54), C([24, 26, 6], [-2, 10, 44], 56)),
  // the city at dawn: the white tower, a lit window
  18: (f) => {
    const t = f / FPS;
    if (t < T.papers) return move(C([TX, 6, 0], [TX, 32, 80], 56), C([TX, 36, 58], [TX, 40.3, 76], 46), f, S(T.lesson), S(T.papers), out2);
    return move(C([TX, 40.3, 69.4], [TX, 40.2, 75], 44), C([TX, 40.3, 70.0], [TX, 40.2, 75], 38), f, S(T.papers), S(T.you));
  },
  // back to the forest: the mansion is waiting
  19: M(19, C([0, 2.0, 12], [0, 5, 42], 50), C([0, 2.2, 17], [0, 5.5, 42], 44)),
};
/** impact shakes (s): the glass, the attack, the rocket */
const KICKS = [T.wakes, T.attacks, T.shot + 0.27];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
export const camAt = (id: number, f: number): Cam => {
  const c = CAMS[id](f), k = kickAt(f / FPS) * 0.06;
  return k ? { ...c, pos: [c.pos[0] + k, c.pos[1] + k * 0.6, c.pos[2]], roll: c.roll + k * 0.3 } : c;
};

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 5, focus: () => [0, 1.3, -14] },
  { f: S(T.bravo), cInf: 0 },
  { f: S(T.alpha), cInf: 7, focus: () => [0, 1.4, 1] },
  { f: S(T.land), cInf: 4, focus: () => [0, 1.4, 1] },
  { f: S(T.run), cInf: 6, focus: () => [0, 1.4, 30] },
  { f: S(T.mansion), cInf: 0 },
  { f: S(T.inside), cInf: 3, focus: () => [HX, 1.2, -1] },
  { f: S(T.corridor), cInf: 8, focus: () => [CX, 1.0, -4.5] },
  { f: S(T.notHuman), cInf: 12, focus: () => [CX, 1.1, -4.5] },
  { f: S(T.trap), cInf: 7, focus: () => [CX + 1.2, 1.2, -1] },
  { f: S(T.below), cInf: 4, focus: () => [LX, 1.4, 4.5] },
  { f: S(T.virus), cInf: 10, focus: () => [LX - 5.4, 1.3, 0] },
  { f: S(T.worst), cInf: 13, focus: () => [LX, 1.75, -5] },
  { f: S(T.tyrant), cInf: 6, focus: () => [LX, 1.8, -5] },
  { f: S(T.wakes), cInf: 6, focus: () => [LX, 2.0, -6.5] },
  { f: S(T.roof), cInf: 4, focus: () => [0, 12.5, 52] },
  { f: S(T.game), cInf: 0 },
  { f: S(T.papers), cInf: 10, focus: () => [TX, 40.3, 74.6] },
  { f: S(T.you), cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, TX, S };

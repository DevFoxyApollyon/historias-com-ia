// "Resident Evil 0: o dia antes da mansão" (2D characters in a 3D world, sets from videos/re1 plus a train and the
// training facility). Timeline synced to the narration (audio/resident-evil-0/, 105 s).
// Sets on x: forest + mansion (x ~ 0, crash at the clearing, tipped truck on the trail at z ~ -28), hall (200),
// lab (320), train in the woods + the old facility (500), train cabin (560), city at dawn (-400).
// Light keys: "day" = night outdoors, "golden" = indoors. Per shot: tint (red flashback), dawn sky.
export const FPS = 30;
export const TOTAL = 3210; // 107 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T = {
  crash: 5.21, impact: 8.3, rebecca: 9.24, truck: 14.13, dead: 17.26, prisoner: 19.16, billy: 21.38, train: 26.21,
  inside: 31.61, leeches: 34.35, meets: 37.1, trust: 40.56, saves: 42.82, again: 44.96, tells: 46.34, war: 47.93,
  tried: 50.79, facility: 54.11, owner: 59.24, marcus: 61.2, tenYears: 64.43, killed: 65.39, memory: 67.83,
  revenge: 71.17, food: 72.67, together: 75.34, explodes: 78.86, dawn: 81.08, decides: 82.05, report: 84.2,
  letGo: 86.99, walks: 88.31, game: 91.81, lesson: 98.5, you: 103.15,
};
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "flying" | "crash" | "rebecca" | "truck" | "sheet" | "billy" | "train" | "cabin" | "standoff" | "save"
  | "war" | "billyClose" | "facility" | "marcus" | "murder" | "queen" | "fight" | "explode" | "report" | "part" | "aerial" | "city" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
const RED: C3 = [1.35, 0.5, 0.45];
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["flying", 0, T.crash, "day", false],
  ["crash", T.crash, T.rebecca, "day", false],
  ["rebecca", T.rebecca, T.truck, "day", false],
  ["truck", T.truck, T.prisoner, "day", false],
  ["sheet", T.prisoner, T.billy, "day", false],
  ["billy", T.billy, T.train, "day", false],
  ["train", T.train, T.inside, "day", false],
  ["cabin", T.inside, T.meets, "golden", true, [0.75, 0.85, 0.8]],
  ["standoff", T.meets, T.saves, "golden", true, [0.85, 0.9, 0.85]],
  ["save", T.saves, T.tells, "golden", true, [0.85, 0.9, 0.85]],
  ["war", T.tells, T.tried, "day", false, RED],
  ["billyClose", T.tried, T.facility, "golden", true, [0.8, 0.82, 0.9]],
  ["facility", T.facility, T.owner, "day", false],
  ["marcus", T.owner, T.tenYears, "golden", true, [0.85, 0.85, 0.95]],
  ["murder", T.tenYears, T.revenge, "golden", true, [1.2, 0.62, 0.58]],
  ["queen", T.revenge, T.together, "golden", true, RED],
  ["fight", T.together, T.explodes, "golden", true, [1.2, 0.7, 0.6]],
  ["explode", T.explodes, T.dawn, "day", false, undefined, true],
  ["report", T.dawn, T.letGo, "day", false, undefined, true],
  ["part", T.letGo, T.game, "day", false, undefined, true],
  ["aerial", T.game, T.lesson, "day", false, undefined, true],
  ["city", T.lesson, T.you, "day", false, undefined, true],
  ["end", T.you, TOTAL / FPS, "day", false, undefined, true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;

const FLASHES: [number, number][] = [[S(T.impact), 0.8], [S(T.killed), 0.5], [S(T.explodes) + 4, 0.6]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** red alarm pulse in the lab (the creature) */
export const alarmAt = (f: number) => (f >= S(T.revenge) && f < S(T.explodes) ? 0.5 + 0.5 * Math.sin((f / FPS) * Math.PI * 2 * 0.9) : 0);
export const darkAt = (_f: number) => 0;
/** no glass tank in this video (the creature stands in the open lab) */
export const tankBroken = (_f: number) => true;

// ---------------- the helicopter ----------------
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const WRECK: V3 = [-3.2, 0.25, -6];
export const heliAt = (f: number): Heli => {
  const t = f / FPS, rotor = t * 31;
  const c = shotAt(f).crowd;
  if (c === "flying") { const k = t / T.crash; return { pos: L3([46, 24, -70], [12, 15, -24], k), yaw: -0.7, pitch: 0.12, roll: 0.15 * Math.sin(t * 3), vis: true, rotor, smoke: true }; }
  if (c === "crash") {
    const k = clamp01((t - T.crash) / (T.impact - T.crash)), e = k * k;
    if (t < T.impact) return { pos: L3([12, 15, -24], WRECK, e), yaw: -0.7 + 2.6 * k, pitch: 0.3 * k, roll: 0.5 * k, vis: true, rotor, smoke: true };
    return { pos: WRECK, yaw: 1.9, pitch: 0.3, roll: 0.5, vis: true, rotor: 0, smoke: true };
  }
  if (c === "rebecca") return { pos: WRECK, yaw: 1.9, pitch: 0.3, roll: 0.5, vis: true, rotor: 0, smoke: true };
  return { pos: [0, -50, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor, smoke: false };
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
const HX = 200, LX = 320, RX = 500, KX = 560, TX = -400;
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // the smoking helicopter crosses the night sky
  flying: (f) => { const h = heliAt(f).pos; return C([6, 3.0, -8], [h[0], h[1], h[2]], 50, 0.02); },
  // it falls into the clearing
  crash: (f) => { const h = heliAt(f).pos; const k = clamp01((f / FPS - T.crash) / (T.impact - T.crash)); return C([5, 2.2, 7], L3([h[0], h[1] - 1, h[2]], [-2.6, 1.2, -5], k), 54); },
  // Rebecca, by the wreck
  rebecca: M("rebecca", C([1.8, 1.6, 6.4], [0, 1.4, 0.8], 42), C([1.3, 1.6, 5.6], [0, 1.45, 0.8], 38)),
  // the tipped truck, the soldiers
  truck: M("truck", C([6.5, 2.4, -14.5], [0.4, 1.0, -26], 50), C([5.6, 2.1, -16.0], [0.8, 0.7, -25], 46)),
  // the file in her hands
  sheet: M("sheet", C([1.6, 1.7, -18.2], [1.2, 1.5, -21.5], 42), C([1.5, 1.68, -18.7], [1.2, 1.5, -21.5], 36)),
  // the prisoner, in the trees
  billy: M("billy", C([-3.4, 1.65, -23.6], [-6, 1.45, -30], 40), C([-4.2, 1.6, -25.4], [-6, 1.5, -30], 34)),
  // a train standing in the woods
  train: M("train", C([RX - 9, 2.4, -14], [RX, 2.2, 2], 50), C([RX - 8, 2.2, -6], [RX, 2.4, 10], 46)),
  // inside: passengers who are not people anymore, leeches on the walls
  cabin: M("cabin", C([KX, 1.6, 8.5], [KX, 1.1, -6], 58), C([KX, 1.55, 6.6], [KX, 1.1, -6], 54)),
  // she points the gun at the convict
  standoff: M("standoff", C([KX - 1.05, 1.65, 5.6], [KX + 0.2, 1.4, 0], 46), C([KX - 0.95, 1.65, 4.9], [KX + 0.2, 1.45, 0], 42)),
  // he saves her
  save: M("save", C([KX + 0.7, 1.6, 6.4], [KX, 1.3, 1.5], 50), C([KX + 0.6, 1.6, 6.0], [KX, 1.3, 1.5], 48)),
  // the war (red memory)
  war: M("war", C([0, 1.5, 10], [0, 1.5, 0], 50), C([0, 1.5, 8.5], [0, 1.6, 0], 46)),
  // his face
  billyClose: M("billyClose", C([KX + 0.1, 1.85, 1.4], [KX, 1.8, -1], 38), C([KX + 0.08, 1.85, 1.0], [KX, 1.8, -1], 33)),
  // the train stops in front of the old facility
  facility: M("facility", C([RX - 7, 2.6, 2], [RX, 8, 40], 56), C([RX - 6, 2.6, 7], [RX, 8.5, 40], 52), out2),
  // the hall: the portrait, the man on the balcony
  marcus: M("marcus", C([HX, 2.2, 4.5], [HX, 3.4, -7], 52), C([HX, 3.4, -1.5], [HX, 4.6, -7.4], 42)),
  // ten years earlier: shot by his own company; the leeches keep him
  murder: M("murder", C([LX + 1.2, 1.8, 1.8], [LX, 1.4, -5], 48), C([LX + 0.6, 1.7, 0.8], [LX, 1.4, -5], 42)),
  // the queen rises
  queen: M("queen", C([LX, 1.0, 0.5], [LX, 2.8, -7], 56), C([LX, 0.9, -0.5], [LX, 3.0, -7], 54)),
  // they fight together
  fight: M("fight", C([LX, 1.75, 3.0], [LX, 2.3, -7], 52), C([LX + 0.4, 1.7, 2.2], [LX, 2.3, -7], 48)),
  // the facility explodes at dawn
  explode: M("explode", C([RX + 24, 18, 6], [RX, 7, 38], 52), C([RX + 22, 20, 2], [RX, 8, 38], 54)),
  // dawn: the report
  report: M("report", C([0.2, 1.7, 5.6], [0, 1.45, 1], 46), C([0.1, 1.68, 4.9], [0, 1.5, 1], 42)),
  // he goes one way, she walks to the mansion
  part: M("part", C([0, 1.7, -3], [0, 3, 30], 50), C([0, 1.8, -1], [0, 3.5, 34], 46)),
  // the forest and the mansion from above, dawn
  aerial: M("aerial", C([22, 24, -8], [0, 5, 42], 50), C([18, 28, -2], [0, 6, 42], 50), out2),
  // the white tower: the monster had a badge
  city: M("city", C([TX, 6, 0], [TX, 32, 80], 56), C([TX, 30, 50], [TX, 40.3, 76], 48), out2),
  // the last look
  end: M("end", C([-0.6, 1.75, 3.2], [-0.8, 1.7, 0.5], 40), C([-0.65, 1.75, 2.6], [-0.8, 1.7, 0.5], 34)),
};
/** impact shakes (s) */
const KICKS = [T.impact, T.saves + 0.4, T.killed, T.together + 0.6, T.explodes];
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
  { f: S(T.rebecca), cInf: 9, focus: () => [0, 1.5, 1] },
  { f: S(T.truck), cInf: 3, focus: () => [1, 0.8, -25] },
  { f: S(T.prisoner), cInf: 12, focus: () => [1.2, 1.55, -21.5] },
  { f: S(T.billy), cInf: 9, focus: () => [-6, 1.5, -30] },
  { f: S(T.train), cInf: 0 },
  { f: S(T.inside), cInf: 4, focus: () => [KX, 1.1, 0] },
  { f: S(T.meets), cInf: 8, focus: () => [KX + 0.4, 1.5, -1.2] },
  { f: S(T.saves), cInf: 6, focus: () => [KX, 1.4, 2] },
  { f: S(T.tells), cInf: 6, focus: () => [0, 1.5, 0] },
  { f: S(T.tried), cInf: 13, focus: () => [KX, 1.8, -1] },
  { f: S(T.facility), cInf: 0 },
  { f: S(T.owner), cInf: 4, focus: () => [HX, 3.6, -7] },
  { f: S(T.tenYears), cInf: 7, focus: () => [LX, 1.4, -5] },
  { f: S(T.revenge), cInf: 5, focus: () => [LX, 2.6, -7] },
  { f: S(T.explodes), cInf: 0 },
  { f: S(T.dawn), cInf: 8, focus: () => [0, 1.5, 1] },
  { f: S(T.letGo), cInf: 0 },
  { f: S(T.you), cInf: 12, focus: () => [-0.8, 1.7, 0.5] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, LX, RX, KX, TX, S };
// re1 world compatibility
export const CX = 260;

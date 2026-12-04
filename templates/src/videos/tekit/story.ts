// "Tek It" (2D characters in a 3D world). She stays up at night watching the moon, remembers the rooftop where she
// looked at him and he looked at his phone, knows she is better off alone, packs up and leaves, looks back at his
// window once more and walks on under the moon. Timeline synced to the narration (audio/tek-it/, 76.7 s of speech).
// Sets on x: rooftop over a low city (x 0, roof top at y 0), night street with his building (200),
// small home studio (320), her bedroom with a window (620).
// Light keys: "golden" = the warm rooftop memory, "day" + night flag = every present-time shot (moonlight).
export const FPS = 30;
export const TOTAL = 2340; // 78.0 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from audio/tek-it/legendas.json
export const T = {
  window: 0.05, cloud: 4.77, mood: 6.83, every: 8.68, him: 11.47, roof: 12.7, looks: 14.2, phone: 15.66, gave: 17.92,
  knows: 21.85, head: 23.51, heart: 25.37, song: 27.86, duo: 30.19, name: 35.5, never: 38.97, out: 41.65, home: 43.11,
  later: 45.75, viral: 46.88, plat: 53.21, title: 56.62, accept: 59.27, does: 60.22, leave: 61.44, alone: 62.98,
  street: 65.26, look: 66.09, once: 68.52, decide: 70.03, forget: 72.23, you: 74.37,
};
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "window" | "moon" | "think" | "memory" | "reach" | "truth" | "duo" | "cafune" | "phone" | "plat"
  | "pack" | "leave" | "lookback" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; night?: boolean; sunDir?: V3 };
const SUN_ST: Partial<Record<Crowd, V3>> = { memory: [0.35, 0.16, -1], reach: [0.35, 0.16, -1] };
const S = (s: number) => Math.round(s * FPS);
const COOL: C3 = [0.85, 0.85, 1.05];
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["window", 0, T.cloud, "day", true, COOL, true],
  ["moon", T.cloud, T.every, "day", false, undefined, true],
  ["think", T.every, T.roof, "day", false, undefined, true],
  ["memory", T.roof, T.gave, "golden", false],
  ["reach", T.gave, T.knows, "golden", false, [0.85, 0.8, 0.95]],
  ["truth", T.knows, T.song, "day", false, undefined, true],
  ["duo", T.song, T.name, "golden", true, [1.05, 0.9, 0.8]],
  ["cafune", T.name, T.out, "day", true, COOL, true],
  ["phone", T.out, T.plat, "day", true, COOL, true],
  ["plat", T.plat, T.title, "day", false, undefined, true],
  ["pack", T.title, T.leave, "day", true, COOL, true],
  ["leave", T.leave, T.street, "day", false, undefined, true],
  ["lookback", T.street, T.you, "day", false, undefined, true],
  ["end", T.you, TOTAL / FPS, "day", false, undefined, true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, night], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, night, sunDir: SUN_ST[crowd] }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;

/** soft white flashes into and out of the memory */
const FLASHES: [number, number][] = [[S(T.roof), 0.7], [S(T.knows), 0.45]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
export const alarmAt = (_f: number) => 0;
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => true;

// set origins
const HX = 200, CX = 260, LX = 320, RX = 500, KX = 560, OX = 620, TX = -400;
/** his window on the street set: lit, 2nd floor of the building on the +x side */
export const HISWIN: V3 = [HX + 9.15, 7.2, 12];
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** where the moon is (world direction from the camera) and how big (degrees of radius); null = no moon */
export const moonOf = (c: Crowd): { dir: V3; deg: number } | null => {
  switch (c) {
    case "window": return { dir: [-0.12, 0.14, -1], deg: 2.6 };
    case "moon": return { dir: [0.12, 0.3, -1], deg: 3.4 };
    case "think": return { dir: [0.32, 0.22, 1], deg: 3.0 };
    case "truth": return { dir: [0.06, 0.2, -1], deg: 4.6 };
    case "plat": return { dir: [0.05, 0.75, -1], deg: 3.2 };
    case "pack": return { dir: [-0.12, 0.14, -1], deg: 2.6 };
    case "leave": case "lookback": return { dir: [0.05, 0.28, -1], deg: 3.4 };
    case "end": return { dir: [0, 0.12, -1], deg: 6.5 };
    default: return null;
  }
};
/** 0 = clear moon, 1 = fully behind the cloud (shot "moon") */
export const cloudOver = (t: number) => smooth((t - (T.mood - 0.9)) / 1.4);

/** her walk on the street set: along -z (away from his building at z 4) */
export const herZ = (t: number) => {
  const z0 = 14;
  if (t < T.street) return z0 - 1.15 * (t - T.leave);               // leaving, toward -z past his door
  if (t < T.decide) return z0 - 1.15 * (T.street - T.leave) - 0.5 * clamp01((t - T.street) / 0.8); // stops
  return z0 - 1.15 * (T.street - T.leave) - 0.5 - 1.15 * (t - T.decide);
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
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // behind her at the bedroom window, the moon outside
  window: M("window", C([OX + 0.9, 1.45, 1.2], [OX - 0.5, 1.75, -4], 46), C([OX + 0.6, 1.5, 0.2], [OX - 0.5, 1.8, -4], 42)),
  // on the roof: she sits on the front parapet (z -5.8) looking out, the moon over the city
  moon: M("moon", C([-0.1, 1.45, -1.4], [-0.45, 1.8, -14], 50), C([-0.15, 1.4, -2.0], [-0.45, 1.9, -14], 47)),
  // in front of her, outside the parapet: her face, the moon behind her
  think: M("think", C([-0.9, 1.1, -10.2], [-0.35, 0.95, -6.3], 36), C([-0.8, 1.1, -9.6], [-0.35, 0.95, -6.3], 33)),
  // the memory: the two of them on the same parapet at sunset (front view); push in, then drift to him on his phone
  memory: (f) => f < S(T.phone)
    ? move(C([0.05, 1.3, -11.8], [0.05, 0.9, -6.3], 40), C([0.05, 1.25, -11.0], [0.05, 0.9, -6.3], 38), f, S(T.roof), S(T.phone))
    : move(C([0.05, 1.25, -11.0], [0.05, 0.9, -6.3], 38), C([0.45, 1.2, -9.8], [0.45, 0.9, -6.3], 34), f, S(T.phone), S(T.gave)),
  // her hand toward him
  reach: M("reach", C([0.05, 1.2, -10.6], [0.05, 0.9, -6.3], 38), C([0.05, 1.2, -10.0], [0.05, 0.9, -6.3], 35)),
  // alone on the parapet, wide from behind, the big moon
  truth: M("truth", C([0.9, 1.7, 3.0], [-0.3, 2.2, -20], 44), C([0.6, 1.4, 1.0], [-0.3, 2.3, -20], 42), out2),
  // the duo in a small room making the song
  duo: M("duo", C([LX + 0.1, 1.55, 4.6], [LX - 0.1, 1.2, -1], 50), C([LX + 0.1, 1.5, 3.8], [LX - 0.1, 1.2, -1], 46)),
  // on the bed, the empty space beside her
  cafune: M("cafune", C([OX + 0.2, 1.3, 2.4], [OX + 1.6, 0.9, -1.6], 44), C([OX + 0.4, 1.25, 1.6], [OX + 1.6, 0.9, -1.6], 40)),
  // the phone in her hands: 2019 song, then the feed
  phone: M("phone", C([OX, 1.25, 1.95], [OX, 1.29, 0.2], 46), C([OX, 1.25, 1.8], [OX, 1.29, 0.2], 44)),
  // records rising like moons over the roof
  plat: M("plat", C([0.0, 1.2, 4.0], [0.0, 4.6, -10], 54), C([0.0, 1.0, 3.6], [0.0, 5.2, -10], 52)),
  // she takes her bag and goes
  pack: M("pack", C([OX + 1.6, 1.5, 2.6], [OX - 0.3, 1.3, -1.5], 48), C([OX + 1.5, 1.5, 2.2], [OX - 0.3, 1.3, -1.0], 46)),
  // on the street at night, walking away from his building
  leave: (f) => { const z = herZ(f / FPS); return C([HX + 3.0, 1.6, z - 6.5], [HX + 6.8, 1.5, z + 1], 44); },
  // she stops and looks up at his window
  lookback: (f) => f < S(T.decide)
    ? move(C([HX - 3.2, 1.4, 5.2], [HX + 7.5, 3.6, 11.2], 46), C([HX - 2.6, 1.4, 5.6], [HX + 7.5, 3.8, 11.2], 42), f, S(T.street), S(T.decide))
    : ((ff: number) => { const z = herZ(ff / FPS); return C([HX + 3.2, 1.6, z + 6.5], [HX + 6.8, 1.6, z - 4], 44); })(f),
  // she walks away down the long street, the big moon at its end
  end: M("end", C([HX + 5.4, 1.7, herZ(T.you) + 8], [HX + 8.0, 4, -120], 46), C([HX + 4.6, 2.8, herZ(T.you) + 10.5], [HX + 7.4, 5.2, -120], 48), out2), // stays clear of the lamp glows (x 5.5, y 4.4)
};
export const kickAt = (_t: number) => 0;
export const camAt = (id: number, f: number): Cam => CAMS[SHOTS[id - 1].crowd](f);

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3, focus: () => [OX - 0.2, 1.3, -3.0] },
  { f: S(T.cloud), cInf: 2, focus: () => [-0.3, 1.0, -6.3] },
  { f: S(T.every), cInf: 5, focus: () => [-0.35, 1.0, -6.3] },
  { f: S(T.roof), cInf: 4, focus: () => [0.05, 1.0, -6.3] },
  { f: S(T.phone), cInf: 5, focus: () => [0.5, 1.0, -6.3] },
  { f: S(T.gave), cInf: 5, focus: () => [0.05, 1.0, -6.3] },
  { f: S(T.knows), cInf: 2, focus: () => [-0.3, 1.0, -6.3] },
  { f: S(T.song), cInf: 4, focus: () => [LX, 1.3, 0] },
  { f: S(T.name), cInf: 3, focus: () => [OX + 1.5, 0.9, -1.3] },
  { f: S(T.out), cInf: 2, focus: () => [OX, 1.2, 0.6] },
  { f: S(T.plat), cInf: 0 },
  { f: S(T.title), cInf: 3, focus: () => [OX - 0.2, 1.2, -0.8] },
  { f: S(T.leave), cInf: 4, focus: (f) => [HX + 6.8, 1.5, herZ(f / FPS)] },
  { f: S(T.street), cInf: 3, focus: (f) => [HX + 6.8, 1.5, herZ(f / FPS)] },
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

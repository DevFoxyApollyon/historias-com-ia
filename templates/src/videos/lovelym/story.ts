// "Lovely: a história que a música canta" (2D characters in the 3D night street of videos/lovely3d).
// Faithful to the song: she thinks she found a way out, the sadness stays, the dark welcomes her home; he hopes to get
// out some day, fear keeps him in, no place to hide; they never meet and the song ends with both still inside.
// Timeline synced to the narration (audio/lovely-musica/narracao.mp3, 70.1 s; legendas.json).
export const FPS = 30;
export const TOTAL = 2160; // 72 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T_DOOR_OPEN = 9.9;   // "A porta abre"
export const T_HOPE = 11.85;      // "e ela quase acredita"
export const T_DOOR_SHUT = 13.94; // "Mas a tristeza não é visita."
export const T_FLASH = 38.71;     // "mas lá fora o medo…"
export const T_CITY = 66.9;       // "Se você já se sentiu assim": other windows light up
export const T_SIGN_A = 999, T_SIGN_B = 999, T_WARM = 999;
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "liaBed" | "liaRoom" | "liaDoor" | "liaShut" | "liaSqueeze" | "liaBedDark" | "liaClose" | "teoWindow" | "teoGlass"
  | "teoFear" | "teoRoom" | "both" | "pan" | "rise" | "city" | "insert" | "liaPhone" | "liaWindow" | "teoPhone" | "signA" | "signB" | "warm";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; rain: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 75, light: "day", crowd: "liaBed", inside: false, rain: 1 },
  { id: 2, a: 75, b: 210, light: "golden", crowd: "liaRoom", inside: true, rain: 0 },
  { id: 3, a: 210, b: 417, light: "golden", crowd: "liaDoor", inside: true, rain: 0 },
  { id: 4, a: 417, b: 522, light: "golden", crowd: "liaShut", inside: true, rain: 0 },
  { id: 5, a: 522, b: 633, light: "golden", crowd: "liaSqueeze", inside: true, rain: 0 },
  { id: 6, a: 633, b: 720, light: "golden", crowd: "liaBedDark", inside: true, rain: 0 },
  { id: 7, a: 720, b: 882, light: "golden", crowd: "liaClose", inside: true, rain: 0 },
  { id: 8, a: 882, b: 972, light: "day", crowd: "teoWindow", inside: false, rain: 1 },
  { id: 9, a: 972, b: 1107, light: "day", crowd: "teoGlass", inside: false, rain: 1 },
  { id: 10, a: 1107, b: 1230, light: "day", crowd: "teoFear", inside: false, rain: 1 },
  { id: 11, a: 1230, b: 1344, light: "golden", crowd: "teoRoom", inside: true, rain: 0 },
  { id: 12, a: 1344, b: 1599, light: "day", crowd: "both", inside: false, rain: 1 },
  { id: 13, a: 1599, b: 1785, light: "day", crowd: "pan", inside: false, rain: 1 },
  { id: 14, a: 1785, b: 1911, light: "day", crowd: "rise", inside: false, rain: 1 },
  { id: 15, a: 1911, b: TOTAL, light: "day", crowd: "city", inside: false, rain: 0.6 },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = Math.round(T_FLASH * FPS);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

/** Lia's walls close in (shot 5) and stay closer afterwards */
export const squeezeAt = (f: number) => (f < 522 ? 0 : f < 633 ? smooth((f - 528) / 90) : f < 882 ? 0.55 : 0);
/** the room gets darker after the door shuts (the dark "welcomes her home") */
export const darkAt = (f: number) => (f < 522 ? 0 : f < 882 ? smooth((f - 522) / 110) : 0);
/** the door: 0 shut .. 1 open, and how bright the light behind it is */
export const doorAt = (f: number) => {
  const t = f / FPS;
  if (t < T_DOOR_OPEN - 0.1) return 0;
  if (t < T_DOOR_SHUT) return smooth((t - T_DOOR_OPEN + 0.1) / 0.9) * 0.85;
  return 0.85 * (1 - smooth((t - T_DOOR_SHUT) / 0.5));
};
export const doorLightAt = (f: number) => {
  const t = f / FPS;
  if (t < T_DOOR_OPEN - 0.1 || t > T_DOOR_SHUT + 0.6) return 0;
  return smooth((t - T_DOOR_OPEN) / 1.2) * (1 - smooth((t - T_DOOR_SHUT + 0.2) / 0.5));
};
/** the windows never warm up: the song never gets out */
export const warmAt = (_f: number) => 0.25;
export const rainAt = (f: number) => shotAt(f).rain;
/** lightning: sky + flash overlay strength */
export const flashAt = (f: number) => { const k = f - FLASH_AT; return k >= 0 && k < 8 ? [0.85, 0.35, 0.7, 0.4, 0.25, 0.15, 0.08, 0.03][k] : 0; };

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const move = (a: Cam, b: Cam, f: number, f0: number, f1: number, ease = glide): Cam => {
  const k = ease((f - f0) / (f1 - f0));
  return { pos: L3(a.pos, b.pos, k), look: L3(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k };
};
const C = (pos: V3, look: V3, fov = 45, roll = 0): Cam => ({ pos, look, fov, roll });
const lin = (u: number) => clamp01(u);
const out2 = (u: number) => 1 - (1 - clamp01(u)) ** 2;
const CAMS: Record<number, (f: number) => Cam> = {
  1: (f) => move(C([2.6, 7.4, -1.6], [-6, 7.3, 0.1], 44, 0.02), C([-2.6, 7.5, -0.35], [-8, 7.1, 0.0], 40, 0.01), f, 0, 75, out2),
  // the room is bigger than her
  2: (f) => move(C([-4.5, 7.75, 1.6], [-8.2, 6.7, -0.4], 54), C([-4.5, 7.7, 1.5], [-8.2, 6.75, -0.4], 49), f, 75, 210, lin),
  // she walks to the door, it opens, light comes in
  3: (f) => move(C([-4.6, 7.35, 1.7], [-7.4, 7.0, -1.6], 50), C([-4.7, 7.3, 1.5], [-7.2, 7.1, -2.0], 44), f, 210, 417, lin),
  // the light dies, the door shuts
  4: (f) => move(C([-5.6, 7.25, 0.6], [-7.1, 7.1, -2.2], 42), C([-5.75, 7.25, 0.5], [-7.1, 7.1, -2.2], 38), f, 417, 522, lin),
  // the walls close in
  5: (f) => move(C([-4.55, 7.3, 0.35], [-7.6, 7.0, 0.0], 50), C([-4.35, 7.45, 0.3], [-7.4, 6.95, 0.0], 56), f, 522, 633, lin),
  // back on the bed, darker
  6: (f) => move(C([-5.9, 7.25, -0.1], [-8.1, 6.9, -0.25], 46), C([-6.0, 7.25, -0.12], [-8.1, 6.92, -0.25], 42), f, 633, 720, lin),
  // close on her face: it starts to feel like home
  7: (f) => move(C([-5.6, 7.15, -0.6], [-8.1, 6.95, -0.25], 40), C([-5.85, 7.15, -0.56], [-8.1, 6.98, -0.25], 32), f, 720, 882, lin),
  // across the street to him
  8: (f) => move(C([-3.5, 7.75, -0.05], [6, 7.5, 0.45], 44), C([2.0, 7.65, 0.0], [6.5, 7.35, 0.45], 40), f, 882, 972, out2),
  // his hand on the glass
  9: (f) => move(C([1.6, 7.55, -0.8], [4.6, 7.3, 0.45], 36), C([1.9, 7.55, -0.7], [4.6, 7.3, 0.45], 31), f, 972, 1107, lin),
  // the lightning: he steps back
  10: (f) => move(C([0.3, 6.2, -2.6], [4.5, 7.5, 0.4], 48), C([0.5, 6.3, -2.4], [4.5, 7.45, 0.4], 44), f, 1107, 1230, lin),
  // nowhere to hide: inside his room
  11: (f) => move(C([8.6, 7.45, -1.9], [6.4, 7.0, 0.3], 50), C([8.5, 7.45, -1.8], [6.4, 7.0, 0.3], 45), f, 1230, 1344, lin),
  // the whole street: only two lit windows
  12: (f) => move(C([0, 7.7, -3.2], [0, 8.0, 3.5], 62), C([0, 2.0, -16], [0, 9.0, 3.0], 74), f, 1344, 1599),
  // pan from her window to his: they never see each other
  13: (f) => move(C([0, 7.6, -1.6], [-4.6, 7.25, 0.45], 46), C([0, 7.6, -1.6], [4.6, 7.25, 0.45], 46), f, 1599, 1785),
  // rise between the buildings, the rain goes on
  14: (f) => move(C([0, 7.4, -5.5], [0, 8.0, 2.0], 56), C([0, 15, -7.5], [0, 8.0, 3.0], 60), f, 1785, 1911),
  // above the roofs: the city, the moon, windows lighting up
  15: (f) => move(C([0, 15, -7.5], [0, 8.0, 3.0], 60), C([0, 22, -11], [0, 15, 45], 56), f, 1911, TOTAL - 20),
};
export const kickAt = (_t: number) => 0;
export const camAt = (id: number, f: number): Cam => CAMS[id](f);

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3, focus: () => [-7.9, 7.0, -0.2] },
  { f: 75, cInf: 5, focus: () => [-8.1, 7.0, -0.25] },
  { f: 210, cInf: 5, focus: () => [-7.2, 7.1, -1.7] },
  { f: 417, cInf: 9, focus: () => [-7.1, 7.1, -1.9] },
  { f: 522, cInf: 4, focus: () => [-7.0, 7.1, 0] },
  { f: 633, cInf: 10, focus: () => [-8.1, 7.0, -0.25] },
  { f: 720, cInf: 13, focus: () => [-8.1, 7.0, -0.25] },
  { f: 882, cInf: 4, focus: () => [5.0, 7.2, 0.45] },
  { f: 972, cInf: 9, focus: () => [4.75, 7.2, 0.45] },
  { f: 1107, cInf: 5, focus: () => [4.9, 7.2, 0.45] },
  { f: 1230, cInf: 10, focus: () => [6.6, 7.1, 0.3] },
  { f: 1344, cInf: 0 },
  { f: 1599, cInf: 6, focus: () => [0, 7.2, 4] },
  { f: 1785, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];

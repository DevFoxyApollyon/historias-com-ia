// "Lovely: a janela da frente" (2D characters in a 3D night street). Timeline synced to the narration
// (audio/lovely3d/narracao.mp3, 36.7 s; trechos em audio/lovely3d/narracao_trechos.json).
// World: a street along z, Lia's building facade at x = -4 (her room x -9..-4, floor y 6..9, window at z 0),
// Téo's building facade at x = +4 (his room x 4..9). Light keys: "day" = night street, "golden" = room at night.
export const FPS = 30;
export const TOTAL = 1155; // 38.5 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s)
export const T_REPLY = 7.87;   // "tô ótima"
export const T_SIGN_A = 26.4;  // she puts the sheet on the glass
export const T_SIGN_B = 28.1;  // "Ele responde na hora."
export const T_WARM = 29.66;   // "A tristeza…": windows warm up, rain stops
export const T_CITY = 34.13;   // "E você?": the city lights up
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "liaBed" | "liaPhone" | "insert" | "liaSqueeze" | "liaWindow" | "teoWindow" | "teoPhone" | "both" | "signA" | "signB" | "warm" | "city";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; rain: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 96, light: "day", crowd: "liaBed", inside: false, rain: 1 },
  { id: 2, a: 96, b: 183, light: "golden", crowd: "liaPhone", inside: true, rain: 0 },
  { id: 3, a: 183, b: 264, light: "golden", crowd: "insert", inside: true, rain: 0 }, // 2D phone screen (Lovely3D.tsx)
  { id: 4, a: 264, b: 360, light: "golden", crowd: "liaSqueeze", inside: true, rain: 0 },
  { id: 5, a: 360, b: 450, light: "golden", crowd: "liaWindow", inside: true, rain: 1 },
  { id: 6, a: 450, b: 549, light: "day", crowd: "teoWindow", inside: false, rain: 1 },
  { id: 7, a: 549, b: 639, light: "golden", crowd: "teoPhone", inside: true, rain: 1 },
  { id: 8, a: 639, b: 768, light: "day", crowd: "both", inside: false, rain: 1 },
  { id: 9, a: 768, b: 831, light: "day", crowd: "signA", inside: false, rain: 1 },
  { id: 10, a: 831, b: 885, light: "day", crowd: "signB", inside: false, rain: 1 },
  { id: 11, a: 885, b: 1017, light: "day", crowd: "warm", inside: false, rain: 1 },
  { id: 12, a: 1017, b: TOTAL, light: "day", crowd: "city", inside: false, rain: 0 },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

/** room squeeze 0..1 (shot 4): the walls and ceiling of Lia's room close in */
export const squeezeAt = (f: number) => (f >= 264 && f < 360 ? smooth((f - 270) / 80) : 0);
/** how warm the two lit windows are (0 cold blue-white .. 1 warm) */
export const warmAt = (f: number) => smooth((f / FPS - T_WARM) / 2.0) * 0.8 + 0.2;
/** rain amount */
export const rainAt = (f: number) => {
  const s = shotAt(f);
  if (s.id === 11) return 1 - smooth((f - 885) / 75);
  return s.rain;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** a move from A to B over the whole shot (glide), plus a slow lens creep so no hold ever freezes */
const move = (a: Cam, b: Cam, f: number, f0: number, f1: number, ease = glide): Cam => {
  const k = ease((f - f0) / (f1 - f0));
  return { pos: L3(a.pos, b.pos, k), look: L3(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k };
};
const C = (pos: V3, look: V3, fov = 45, roll = 0): Cam => ({ pos, look, fov, roll });
const lin = (u: number) => clamp01(u);
const CAMS: Record<number, (f: number) => Cam> = {
  // from the rainy street straight into her lit window
  1: (f) => move(C([2.6, 7.4, -1.6], [-6, 7.3, 0.1], 44, 0.02), C([-2.6, 7.5, -0.35], [-8, 7.1, 0.0], 40, 0.01), f, 0, 96, (u) => 1 - (1 - clamp01(u)) ** 2),
  // close on her face, phone light
  2: (f) => move(C([-5.6, 7.15, -0.6], [-8.1, 6.95, -0.25], 40), C([-5.75, 7.15, -0.58], [-8.1, 6.97, -0.25], 36), f, 96, 183, lin),
  3: () => C([-6, 7.2, 0], [-8, 7, 0], 40),
  // the room closes in: camera backs into the window
  4: (f) => move(C([-4.55, 7.3, 0.35], [-7.6, 7.0, 0.0], 50), C([-4.35, 7.45, 0.3], [-7.4, 6.95, 0.0], 56), f, 264, 360, lin),
  // by the window, rain outside
  5: (f) => move(C([-7.0, 7.3, 1.75], [-4.5, 7.15, -0.7], 46, -0.02), C([-6.85, 7.3, 1.65], [-4.5, 7.17, -0.7], 42, -0.02), f, 360, 450, lin),
  // across the street, to his window
  6: (f) => move(C([-3.5, 7.75, -0.05], [6, 7.5, 0.25], 44), C([2.3, 7.65, 0.0], [6.5, 7.35, 0.2], 40), f, 450, 549, (u) => 1 - (1 - clamp01(u)) ** 2),
  // inside his room, close on him, the street behind
  7: (f) => move(C([7.25, 7.3, 1.55], [5.0, 7.15, 0.45], 40), C([7.1, 7.3, 1.45], [5.0, 7.17, 0.45], 36), f, 549, 639, lin),
  // pull back: the whole street, two lit windows
  8: (f) => move(C([0, 7.7, -3.2], [0, 8.0, 3.5], 62), C([0, 2.0, -15.5], [0, 9.0, 3.0], 74), f, 639, 768),
  // shot / reverse shot: her sign, his answer
  9: (f) => move(C([1.0, 7.6, -0.7], [-4.6, 7.25, 0.45], 36), C([0.8, 7.6, -0.6], [-4.6, 7.25, 0.45], 33), f, 768, 831, lin),
  10: (f) => move(C([-1.0, 7.6, -0.7], [4.6, 7.25, 0.45], 36), C([-0.8, 7.6, -0.6], [4.6, 7.25, 0.45], 33), f, 831, 885, lin),
  // the camera rises between the buildings
  11: (f) => move(C([0, 7.4, -5.5], [0, 8.0, 2.0], 56), C([0, 15, -7.5], [0, 8.0, 3.0], 60), f, 885, 1017),
  // above the roofs: the city lights up, the moon
  12: (f) => move(C([0, 15, -7.5], [0, 8.0, 3.0], 60), C([0, 22, -11], [0, 15, 45], 56), f, 1017, TOTAL - 10),
};
export const kickAt = (_t: number) => 0;
export const camAt = (id: number, f: number): Cam => CAMS[id](f);

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3, focus: () => [-7.9, 7.0, -0.2] },
  { f: 96, cInf: 13, focus: () => [-8.1, 7.1, -0.25] },
  { f: 264, cInf: 4, focus: () => [-6.8, 7.1, 0] },
  { f: 360, cInf: 9, focus: () => [-4.75, 7.2, -0.55] },
  { f: 450, cInf: 4, focus: () => [5.0, 7.2, 0.2] },
  { f: 549, cInf: 13, focus: () => [5.0, 7.2, 0.15] },
  { f: 639, cInf: 0 },
  { f: 768, cInf: 9, focus: () => [-4.75, 7.2, 0] },
  { f: 831, cInf: 9, focus: () => [4.75, 7.2, 0] },
  { f: 885, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];

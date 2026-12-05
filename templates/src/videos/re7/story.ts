// "Resident Evil 7: a esposa que cortou a mão dele" (2D characters in a 3D world, game-look outfits in the channel's round style).
// Timeline synced to the narration (audio/resident-evil-7/, 84.5 s of speech, words from Whisper).
// Sets on x: the basement (200), the house corridor (260), Zoe's trailer (320), the dining room (620), Ethan's bedroom
// (kit quarto, 1000), the Baker farm at dusk (kit campoPorDoSol + the house, 1200), the swamp pier (kit pierNevoa, 1400),
// the game room (kit quartoGamer, 1600).
// Light keys: "day" = outdoors, "golden" = indoors. Per shot: tint (one palette per scene), dawn sky.
export const FPS = 30;
export const TOTAL = 2540; // 84.7 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/resident-evil-7/texto.json
export const T = {
  andfoi: 1.68, cortou: 2.5, lost: 4.02, wife: 4.78, years: 6.54, until: 7.76, msg: 8.28, come: 9.78, path: 11.08, house: 11.74,
  swamp: 12.88, louis: 13.82, baker: 14.98, finds: 16.76, basement: 17.9, but: 18.86, notmia: 19.22, saw: 20.62, cut: 21.9,
  wakes: 23.68, table: 24.96, father: 26.42, smiles: 27.88, welcome: 28.18, son: 29.72, jack: 30.5, gets: 31.56, mother: 33.42,
  infected: 34.86, fungus: 35.98, controls: 37.08, girl: 38.4, eveline: 39.56, weapon: 40.3, wanted: 41.42, family: 42.18,
  zoe: 43.42, help: 45.08, only: 45.98, cure: 46.58, choose: 47.74, mia: 49.16, orzoe: 49.54, oldlady: 50.84, wheelchair: 51.36,
  around: 52.36, was: 54.04, alltime: 54.96, faces: 55.7, ends: 57.46, finally: 58.9, heli: 59.58, who: 60.74, chris: 61.4,
  game: 63.1, y2017: 64.14, ps4: 65.9, xbox: 67.08, pc: 67.98, first: 68.92, series: 69.6, fps: 70.54, vr: 72.02, virtual: 73.14,
  sold: 74.6, million: 75.24, end: 77.1, house2: 78.26, butleft: 79.38, holding: 80.1, you: 81.88, save: 82.64, orzoe2: 83.42,
};
export const CUT = T.cut + 0.35; // the chainsaw comes down
export const SHOOT = T.jack + 0.15; // Ethan fires at Jack
export const KILL = T.ends + 0.35; // the last shot at Eveline
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, BLAST = KILL, SHOT = SHOOT, CRASH = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "hook" | "lost" | "msg" | "road" | "basement" | "saw" | "dinner" | "jack" | "fungus" | "eveline" | "zoe" | "old"
  | "fight" | "chris" | "facts" | "vr" | "lesson" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
// one palette per scene (comum/clima PALETAS + two of the house), as a light tint on the world and the cards
const P: Record<string, C3> = {
  noite_azul: [0.62, 0.68, 0.98], tarde_dourada: [1.16, 0.98, 0.78], teatro_vermelho: [1.25, 0.62, 0.64], carro_noite: [1.05, 0.8, 0.82],
  neon_roxo: [0.95, 0.74, 1.18], piscina_ciano: [0.72, 1.0, 1.16], cozinha_creme: [1.08, 1.04, 0.94], amanhecer_rosa: [1.1, 0.94, 0.98],
  porao_verde: [0.72, 0.86, 0.66], vela: [1.18, 0.92, 0.7], mofo: [0.82, 0.96, 0.7],
};
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["hook", 0, T.lost, "golden", true, P.porao_verde],
  ["lost", T.lost, T.come, "golden", true, P.noite_azul],
  ["msg", T.come, T.path, "golden", true, P.neon_roxo],
  ["road", T.path, T.finds, "day", false, P.tarde_dourada, true],
  ["basement", T.finds, T.saw, "golden", true, P.porao_verde],
  ["saw", T.saw, T.wakes, "golden", true, P.teatro_vermelho],
  ["dinner", T.wakes, T.jack, "golden", true, P.vela],
  ["jack", T.jack, T.mother, "golden", true, P.teatro_vermelho],
  ["fungus", T.mother, T.controls, "golden", true, P.mofo],
  ["eveline", T.controls, T.zoe, "golden", true, P.neon_roxo],
  ["zoe", T.zoe, T.oldlady, "golden", true, P.cozinha_creme],
  ["old", T.oldlady, T.faces, "golden", true, P.noite_azul],
  ["fight", T.faces, T.finally, "day", false, P.carro_noite],
  ["chris", T.finally, T.game, "day", false, P.amanhecer_rosa, true],
  ["facts", T.game, T.first, "day", false, P.tarde_dourada, true],
  ["vr", T.first, T.end, "golden", true, P.cozinha_creme],
  ["lesson", T.end, T.you, "day", false, P.amanhecer_rosa, true],
  ["end", T.you, TOTAL / FPS, "day", false, P.tarde_dourada, true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
/** subtitle start times (s), from texto.json: faces change with each subtitle (cast.ts ex()) */
export const SUBT = [0.05, 1.68, 2.5, 4.02, 4.78, 6.54, 7.76, 8.28, 9.78, 11.08, 11.74, 12.88, 13.82, 14.98, 16.76, 17.9, 18.86, 19.22, 20.62, 21.9, 23.68, 24.96, 26.42, 27.88, 28.18, 29.72, 30.5, 31.56, 33.42, 34.86, 35.98, 37.08, 38.4, 39.56, 40.3, 41.42, 42.18, 43.42, 45.08, 45.98, 46.58, 47.74, 49.16, 49.54, 50.84, 51.36, 52.36, 54.04, 54.96, 55.7, 57.46, 58.9, 59.58, 60.74, 61.4, 63.1, 64.14, 65.9, 67.08, 67.98, 68.92, 69.6, 70.54, 72.02, 73.14, 74.6, 75.24, 77.1, 78.26, 79.38, 80.1, 81.88, 82.64, 83.42];
/** rain on the swamp during the fight; it stops when Eveline falls. Rain on Ethan's window (the bedroom) */
export const rainAt = (f: number) => { const c = shotAt(f).crowd; return c === "fight" && f < S(KILL + 0.5); };

const FLASHES: [number, number][] = [[S(CUT), 0.85], [S(SHOOT), 0.6], [S(T.was), 0.45], [S(KILL), 0.7]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** the chainsaw roars: a red pulse in the basement while it runs */
export const alarmAt = (f: number) => {
  const c = shotAt(f).crowd, t = f / FPS;
  if (c === "saw" && t < CUT + 0.6) return 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 2.2);
  return 0;
};
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** BX basement, CX corridor, LX trailer, DX dining room, QX bedroom, FX farm, WX swamp, GX game room */
const BX = 200, CX = 260, LX = 320, DX = 620, QX = 1000, FX = 1200, WX = 1400, GX = 1600;
const HX = BX, OX = DX, RX = 500, KX = 560, CHX = 720, TX = -400, IX = -800, VX = -1600, SX = VX, VOX = -2300;
export const BELL: V3 = [0, -80, 0];
export const CASTLE: V3 = [0, -80, 0];
export const bellAt = (_f: number) => 0;
export type Car = { pos: V3; yaw: number; vis: boolean };
/** Ethan's car parked on the farm road */
export const carAt = (f: number): Car => ({ pos: [FX + 2.6, 0, 3.4], yaw: 0.35, vis: shotAt(f).crowd === "road" || shotAt(f).crowd === "facts" });
export type Jet = { pos: V3; yaw: number; roll: number; vis: boolean };
export const SEA = -4;
export const jetAt = (_f: number): Jet => ({ pos: [0, -80, 0], yaw: 0, roll: 0, vis: false });
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
/** the helicopter over the swamp at dawn: comes in from far, hovers low beside the pier */
export const heliAt = (f: number): Heli => {
  const t = f / FPS, k = glide((t - T.finally) / (T.who - T.finally));
  const vis = shotAt(f).crowd === "chris";
  return { pos: [WX + 6 - 1.5 * k, 9 - 6.2 * k + 0.08 * Math.sin(t * 3), -22 + 13 * k], yaw: -0.6, pitch: 0.12 * (1 - k), roll: 0, vis, rotor: t * 28, smoke: false };
};
export const boulderAt = (_f: number): { pos: V3; rot: number; vis: boolean } => ({ pos: [0, -80, 0], rot: 0, vis: false });
export const TRUCK_REST: V3 = [0, 0, -4];
export const truckAt = (_f: number): { pos: V3; yaw: number; vis: boolean } => ({ pos: TRUCK_REST, yaw: 0, vis: false });
export const tunnelAt = (_f: number) => 0;
/** the giant Eveline in the swamp: rises out of the water, falls apart after Ethan's last shot */
export const beastY = (t: number) => -7 + 6.8 * glide((t - T.faces + 0.1) / 0.9) - 9 * clamp01((t - KILL) / 1.1) ** 2;

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const move = (a: Cam, b: Cam, f: number, f0: number, f1: number, ease = glide): Cam => {
  const k = ease((f - f0) / (f1 - f0));
  return { pos: L3(a.pos, b.pos, k), look: L3(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k };
};
const C = (pos: V3, look: V3, fov = 45, roll = 0): Cam => ({ pos, look, fov, roll });
const lin = (u: number) => clamp01(u);
const M = (c: Crowd, a: Cam, b: Cam, ease = lin) => (f: number) => { const s = SHOTS[sid(c) - 1]; return move(a, b, f, s.a, s.b, ease); };
/** a shot in beats: [start (s), from, to] ... each beat drifts from -> to until the next one (varied framing per subtitle) */
const B = (c: Crowd, ...beats: [number, Cam, Cam][]) => (f: number) => {
  const s = SHOTS[sid(c) - 1];
  let i = 0; while (i + 1 < beats.length && f >= S(beats[i + 1][0])) i++;
  const a = Math.max(s.a, S(beats[i][0])), b = i + 1 < beats.length ? S(beats[i + 1][0]) : s.b;
  return move(beats[i][1], beats[i][2], f, a, b, lin);
};
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // the chainsaw raised in the dark basement; Ethan backs away
  hook: B("hook",
    [0, C([BX + 0.1, 1.3, 2.4], [BX - 0.55, 1.35, -1.6], 38), C([BX + 0.05, 1.3, 2.0], [BX - 0.55, 1.35, -1.6], 35)],
    [T.cortou, C([BX + 0.5, 1.4, 3.0], [BX + 0.45, 1.32, 0.6], 36), C([BX + 0.5, 1.4, 2.7], [BX + 0.45, 1.32, 0.6], 33)]),
  // three years without her; the phone lights up
  lost: B("lost",
    [T.lost, C([QX + 1.4, 1.6, 3.6], [QX - 0.3, 1.0, -1.2], 50), C([QX + 1.3, 1.55, 3.2], [QX - 0.3, 1.0, -1.2], 48)],
    [T.years, C([QX + 0.55, 1.35, 1.9], [QX + 0.2, 1.3, -0.2], 38), C([QX + 0.55, 1.35, 1.6], [QX + 0.2, 1.3, -0.2], 36)],
    [T.msg, C([QX + 0.6, 1.1, 1.3], [QX + 0.35, 1.0, 0.0], 40), C([QX + 0.58, 1.08, 1.1], [QX + 0.35, 1.0, 0.0], 38)]),
  // "vem me buscar": the screen, close
  msg: M("msg", C([QX + 0.5, 1.2, 1.35], [QX + 0.36, 1.0, 0.15], 36), C([QX + 0.48, 1.18, 1.2], [QX + 0.36, 1.0, 0.15], 34)),
  // the road to the Baker farm at sunset; the house looms
  road: B("road",
    [T.path, C([FX + 1.6, 1.6, 9], [FX + 0.4, 2.2, -14], 50), C([FX + 1.4, 1.6, 8], [FX + 0.4, 2.2, -14], 48)],
    [T.house, C([FX - 3.2, 1.2, 4], [FX, 3.2, -14], 48), C([FX - 2.9, 1.2, 3.4], [FX, 3.2, -14], 46)],
    [T.swamp, C([FX + 0.6, 1.45, 3.2], [FX + 0.35, 1.35, 0.4], 38), C([FX + 0.6, 1.45, 2.9], [FX + 0.35, 1.35, 0.4], 36)],
    [T.baker, C([FX + 0.8, 0.5, -3], [FX, 4.4, -14], 56), C([FX + 0.7, 0.5, -3.6], [FX, 4.6, -14], 54)]),
  // Mia in the basement, seen through the half-open door; then she turns
  basement: B("basement",
    [T.finds, C([BX + 0.35, 1.45, 4.8], [BX - 0.3, 1.25, -2.4], 40), C([BX + 0.35, 1.45, 4.4], [BX - 0.3, 1.25, -2.4], 38)],
    [T.but, C([BX - 0.35, 1.25, -0.1], [BX - 0.4, 1.1, -2.4], 40), C([BX - 0.35, 1.25, -0.35], [BX - 0.4, 1.1, -2.4], 38)]),
  // the chainsaw: she comes at him
  saw: B("saw",
    [T.saw, C([BX - 1.4, 1.3, 3.0], [BX + 0.4, 1.0, -0.6], 46), C([BX - 1.2, 1.3, 2.7], [BX + 0.4, 1.0, -0.6], 44)],
    [T.cut, C([BX + 2.0, 1.3, 2.4], [BX + 0.3, 1.0, -0.4], 44), C([BX + 1.9, 1.3, 2.2], [BX + 0.3, 1.0, -0.4], 42)]),
  // the family dinner: Ethan tied up at the end of the table
  dinner: B("dinner",
    [T.wakes, C([DX + 2.3, 1.45, 1.7], [DX + 1.6, 1.32, -0.6], 38), C([DX + 2.2, 1.45, 1.45], [DX + 1.6, 1.32, -0.6], 36)],
    [T.table, C([DX + 0.6, 1.9, 3.8], [DX, 1.0, -1.3], 50), C([DX + 0.6, 1.8, 3.4], [DX, 1.0, -1.3], 48)],
    [T.father, C([DX - 0.25, 1.45, 0.5], [DX - 0.25, 1.4, -2.0], 38), C([DX - 0.25, 1.45, 0.25], [DX - 0.25, 1.4, -2.0], 35)],
    [T.welcome, C([DX + 1.3, 1.5, 2.2], [DX + 0.1, 1.25, -1.5], 46), C([DX + 1.2, 1.5, 1.9], [DX + 0.1, 1.25, -1.5], 44)],
    [T.son, C([DX - 0.25, 1.42, 0.1], [DX - 0.25, 1.4, -2.0], 34), C([DX - 0.25, 1.42, -0.1], [DX - 0.25, 1.4, -2.0], 32)]),
  // Jack on the floor... and up again
  jack: B("jack",
    [T.jack, C([DX + 0.6, 0.7, 4.4], [DX - 0.6, 0.9, 1.2], 46), C([DX + 0.5, 0.7, 4.0], [DX - 0.6, 0.9, 1.2], 44)],
    [T.gets, C([DX - 0.4, 0.55, 3.4], [DX - 0.6, 1.5, 1.2], 44), C([DX - 0.4, 0.55, 3.1], [DX - 0.6, 1.6, 1.2], 42)]),
  // the mould: the mother and the son in the rotten corridor
  fungus: B("fungus",
    [T.mother, C([CX + 0.2, 1.5, 2.6], [CX, 1.2, -4], 46), C([CX + 0.2, 1.5, 2.2], [CX, 1.2, -4], 44)],
    [T.infected, C([CX - 0.4, 1.42, -1.0], [CX - 0.5, 1.36, -3.0], 36), C([CX - 0.4, 1.42, -1.25], [CX - 0.5, 1.36, -3.0], 34)],
    [T.fungus, C([CX + 0.9, 1.0, 0.2], [CX - 0.2, 1.8, -4], 50), C([CX + 0.8, 1.0, -0.1], [CX - 0.2, 1.8, -4], 48)]),
  // a little girl at the end of the corridor
  eveline: B("eveline",
    [T.controls, C([CX + 0.3, 1.4, 2.6], [CX, 0.95, -6.5], 44), C([CX + 0.3, 1.35, 2.0], [CX, 0.95, -6.5], 42)],
    [T.girl, C([CX + 0.05, 1.05, -4.4], [CX, 1.0, -6.5], 36), C([CX + 0.05, 1.03, -4.7], [CX, 0.98, -6.5], 34)],
    [T.weapon, C([CX - 0.9, 0.5, -3.4], [CX, 1.4, -6.5], 46), C([CX - 0.85, 0.5, -3.7], [CX, 1.4, -6.5], 44)],
    [T.family, C([CX + 0.4, 1.45, -1.2], [CX, 1.1, -6.6], 46), C([CX + 0.35, 1.45, -1.6], [CX, 1.1, -6.6], 44)]),
  // Zoe's trailer: one cure
  zoe: B("zoe",
    [T.zoe, C([LX - 0.5, 1.45, 1.6], [LX - 0.55, 1.36, -0.8], 38), C([LX - 0.5, 1.45, 1.35], [LX - 0.55, 1.36, -0.8], 36)],
    [T.only, C([LX + 0.05, 1.4, 1.5], [LX + 0.05, 1.0, -0.6], 40), C([LX + 0.05, 1.35, 1.2], [LX + 0.05, 1.0, -0.6], 38)],
    [T.choose, C([LX + 0.75, 1.45, 1.5], [LX + 0.7, 1.36, -0.4], 38), C([LX + 0.75, 1.45, 1.25], [LX + 0.7, 1.36, -0.4], 36)],
    [T.mia, C([LX + 0.1, 1.6, 3.6], [LX + 0.0, 1.2, -0.9], 48), C([LX + 0.1, 1.6, 3.3], [LX + 0.0, 1.2, -0.9], 46)]),
  // the old lady in the wheelchair... it was Eveline all along
  old: B("old",
    [T.oldlady, C([CX + 0.4, 1.4, 1.6], [CX, 0.9, -3.4], 44), C([CX + 0.4, 1.4, 1.2], [CX, 0.9, -3.4], 42)],
    [T.around, C([CX - 0.6, 1.0, -0.6], [CX, 1.0, -3.4], 40), C([CX - 0.55, 1.0, -0.9], [CX, 1.0, -3.4], 38)],
    [T.was, C([CX + 0.05, 1.05, -1.6], [CX, 1.0, -3.4], 36), C([CX + 0.05, 1.03, -1.85], [CX, 1.0, -3.4], 33)]),
  // the swamp: Eveline rises out of the water; Ethan ends it
  fight: B("fight",
    [T.faces, C([WX + 1.4, 0.7, 4.0], [WX, 3.8, -12], 56), C([WX + 1.2, 0.7, 3.6], [WX, 4.4, -12], 54)],
    [T.ends, C([WX + 0.9, 1.45, 0.8], [WX + 0.25, 1.35, -1.6], 38), C([WX + 0.85, 1.45, 0.55], [WX + 0.25, 1.35, -1.6], 36)],
    [KILL + 0.3, C([WX + 0.6, 1.8, 5.2], [WX, 2.4, -12], 50), C([WX + 0.6, 1.8, 4.6], [WX, 2.2, -12], 48)]),
  // dawn: a helicopter, and Chris Redfield
  chris: B("chris",
    [T.finally, C([WX - 1.6, 1.2, 5.6], [WX + 3.0, 4.0, -12], 52), C([WX - 1.4, 1.2, 5.0], [WX + 3.4, 3.4, -10], 50)],
    [T.who, C([WX - 0.8, 1.5, 2.6], [WX + 0.9, 1.4, -2.6], 42), C([WX - 0.7, 1.5, 2.3], [WX + 0.9, 1.4, -2.6], 40)],
    [T.chris, C([WX + 1.2, 1.3, 1.1], [WX + 1.0, 1.15, -1.8], 40), C([WX + 1.18, 1.3, 0.9], [WX + 1.0, 1.15, -1.8], 38)]),
  // 2017: the farm from above at sunset
  facts: B("facts",
    [T.game, C([FX + 8, 12, 14], [FX, 1.5, -10], 46), C([FX + 7, 11, 12], [FX, 1.5, -10], 44)],
    [T.ps4, C([FX - 6, 6, 8], [FX, 2.5, -12], 46), C([FX - 5.4, 5.6, 7], [FX, 2.5, -12], 44)]),
  // first person, VR: the headset on the desk; 15 million
  vr: B("vr",
    [T.first, C([GX + 0.6, 1.6, 3.8], [GX - 0.6, 1.1, -2], 52), C([GX + 0.5, 1.55, 3.4], [GX - 0.6, 1.1, -2], 50)],
    [T.vr, C([GX - 1.9, 1.15, -0.6], [GX - 2.0, 0.95, -1.9], 40), C([GX - 1.9, 1.12, -0.8], [GX - 2.0, 0.95, -1.9], 38)],
    [T.sold, C([GX - 0.3, 1.4, 0.9], [GX - 1.3, 1.1, -1.9], 46), C([GX - 0.4, 1.35, 0.7], [GX - 1.3, 1.1, -1.9], 44)]),
  // the hand he lost; the hand he holds
  lesson: B("lesson",
    [T.end, C([WX + 0.2, 1.5, 6.4], [WX, 1.3, -3], 46), C([WX + 0.2, 1.5, 5.8], [WX, 1.3, -3], 44)],
    [T.butleft, C([WX + 0.0, 0.85, 2.2], [WX + 0.0, 0.7, -1.2], 44), C([WX + 0.0, 0.85, 2.0], [WX + 0.0, 0.7, -1.2], 42)],
    [T.holding, C([WX + 0.9, 1.45, 1.6], [WX + 0.0, 1.3, -1.2], 42), C([WX + 0.85, 1.45, 1.35], [WX + 0.0, 1.3, -1.2], 40)]),
  // Mia or Zoe?
  end: M("end", C([WX + 0.1, 1.5, 3.4], [WX, 1.25, -1.2], 46), C([WX + 0.1, 1.5, 2.9], [WX, 1.25, -1.2], 44)),
};
/** impact shakes (s) */
const KICKS = [CUT, SHOOT, T.faces + 0.8, KILL];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  hook: "basement", lost: "room", msg: "room", road: "farm", basement: "basement", saw: "basement", dinner: "dining", jack: "dining",
  fungus: "corr", eveline: "corr", zoe: "trailer", old: "corr", fight: "swamp", chris: "swamp", facts: "farm", vr: "game", lesson: "swamp", end: "swamp",
};
const WHIP = 5; // frames on each side of the cut
/** whip angle (rad) at frame f of shot id: spins out of the old place, the cut lands mid-spin, spins in on the new one */
export const whipAt = (id: number, f: number) => {
  const s = SHOTS[id - 1], nx = SHOTS[id], pv = SHOTS[id - 2];
  if (nx && PLACE[nx.crowd] !== PLACE[s.crowd] && f >= s.b - WHIP) { const u = (f - (s.b - WHIP) + 1) / WHIP; return 0.9 * u * u; }
  if (pv && PLACE[pv.crowd] !== PLACE[s.crowd] && f < s.a + WHIP) { const u = 1 - (f - s.a) / WHIP; return -0.9 * u * u; }
  return 0;
};
/** the camera of a shot without whip or shake (frames inside the frame are built from it) */
export const baseCam = (id: number, f: number): Cam => CAMS[SHOTS[id - 1].crowd](f);
export const camAt = (id: number, f: number): Cam => {
  let c = baseCam(id, f);
  const w = whipAt(id, f);
  if (w) { const d = [c.look[0] - c.pos[0], c.look[2] - c.pos[2]], ca = Math.cos(w), sa = Math.sin(w);
    c = { ...c, look: [c.pos[0] + d[0] * ca - d[1] * sa, c.look[1], c.pos[2] + d[0] * sa + d[1] * ca], roll: c.roll + 0.08 * Math.sign(w) * Math.abs(w) }; }
  const k = kickAt(f / FPS) * 0.06;
  return k ? { ...c, pos: [c.pos[0] + k, c.pos[1] + k * 0.6, c.pos[2]], roll: c.roll + k * 0.3 } : c;
};
/** the light changes with the emotion (kit comum 10: paletaNoTempo): the tint slides to a new one in ~1.2 s */
const MOOD: Partial<Record<Crowd, { t: number; to: C3 }>> = {
  basement: { t: T.notmia, to: P.teatro_vermelho },  // she is not Mia anymore: the basement turns red
  dinner: { t: T.welcome, to: [1.25, 0.7, 0.62] },   // "bem-vindo à família": the candles go red
  old: { t: T.was, to: P.neon_roxo },                // it was Eveline
  fight: { t: KILL + 0.4, to: [1.02, 0.9, 0.98] },   // the swamp calms once she falls
  lesson: { t: T.holding, to: [1.18, 1.02, 0.9] },   // holding Mia's hand: the dawn warms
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
  { f: 0, cInf: 4, focus: () => [BX - 0.55, 1.35, -1.6] },
  { f: S(T.cortou), cInf: 3, focus: () => [BX + 0.45, 1.32, 0.6] },
  { f: S(T.lost), cInf: 2, focus: () => [QX + 0.2, 1.3, -0.2] },
  { f: S(T.come), cInf: 4, focus: () => [QX + 0.36, 1.0, 0.15] },
  { f: S(T.path), cInf: 0 },
  { f: S(T.swamp), cInf: 3, focus: () => [FX + 0.35, 1.35, 0.4] },
  { f: S(T.baker), cInf: 0 },
  { f: S(T.finds), cInf: 2, focus: () => [BX - 0.4, 1.3, -2.4] },
  { f: S(T.saw), cInf: 2, focus: () => [BX + 0.2, 1.2, -0.3] },
  { f: S(T.wakes), cInf: 3, focus: () => [DX + 1.6, 1.32, -0.6] },
  { f: S(T.table), cInf: 0 },
  { f: S(T.father), cInf: 3, focus: () => [DX - 0.25, 1.4, -2.0] },
  { f: S(T.jack), cInf: 0 },
  { f: S(T.infected), cInf: 3, focus: () => [CX - 0.5, 1.36, -3.0] },
  { f: S(T.fungus), cInf: 0 },
  { f: S(T.girl), cInf: 3, focus: () => [CX, 1.0, -6.5] },
  { f: S(T.weapon), cInf: 0 },
  { f: S(T.zoe), cInf: 3, focus: () => [LX - 0.55, 1.36, -0.8] },
  { f: S(T.mia), cInf: 0 },
  { f: S(T.was), cInf: 3, focus: () => [CX, 1.0, -3.4] },
  { f: S(T.faces), cInf: 0 },
  { f: S(T.ends), cInf: 3, focus: () => [WX + 0.25, 1.35, -1.6] },
  { f: S(KILL + 0.3), cInf: 0 },
  { f: S(T.chris), cInf: 3, focus: () => [WX + 1.0, 1.4, -2.6] },
  { f: S(T.game), cInf: 0 },
  { f: S(T.vr), cInf: 3, focus: () => [GX - 2.0, 0.84, -1.95] },
  { f: S(T.sold), cInf: 0 },
  { f: S(T.butleft), cInf: 3, focus: () => [WX, 0.75, -1.2] },
  { f: S(T.holding), cInf: 1 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, VOX, BX, DX, QX, FX, WX, GX, S };
export const WRECK: V3 = [0, -50, 0];

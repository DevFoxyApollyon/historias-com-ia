// "A filha dele em quatro potes: a história de Resident Evil Village" (2D characters in a 3D world, game-look outfits in the channel's round style).
// Timeline synced to the narration (audio/resident-evil-8/, 84.35 s of speech, words from Whisper).
// Sets on x: the castle hall (200), the dark corridor (260), the lab (320), the dining room / dollhouse (620), the factory (800),
// the family kitchen (kit cozinha, 1000), the snowy village (kit cabanaNeve + houses + the castle, 1200), the lake pier
// (kit pierNevoa, 1400), the game room (kit quartoGamer, 1600).
// Light keys: "day" = outdoors, "golden" = indoors. Per shot: tint (one palette per scene), dawn sky.
export const FPS = 30;
export const TOTAL = 2535; // 84.5 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/resident-evil-8/texto.json
export const T = {
  foi: 0.66, three: 2.86, baker: 3.7, ethan: 5.16, rose: 5.98, night: 7.82, chris: 8.74, shoots: 10.88, takes: 12.2,
  wakes: 13.24, near: 14.84, forgotten: 15.54, there: 17.1, miranda: 18.26, body: 19.54, jars: 20.36, lord: 22.28,
  dimi: 23.8, vamp: 25.1, tall: 25.8, donna: 27.0, speaks: 28.56, doll: 29.22, moreau: 30.58, half1: 31.34, fish: 32.3,
  heis: 33.4, metal: 34.36, mind: 35.32, faces: 36.48, onebyone: 38.0, recovers: 38.74, mia: 40.4, notdead: 40.86,
  shot: 42.32, disguised: 43.06, wanted: 45.04, bringback: 45.92, daughter: 46.92, truth: 48.22, dead: 49.72, bakers2: 51.3,
  fungus: 52.7, standing: 53.36, beats: 54.36, hands: 56.08, stays: 57.74, explodes: 59.14, withhim: 60.12,
  game: 61.3, y2021: 62.42, ps: 63.84, xbox: 64.8, sold: 66.38, fourdays: 67.96, twelve: 69.32, ladyd: 71.14, viral: 72.2,
  before: 73.46, end: 75.4, once: 76.68, second: 77.52, forher: 78.4, which: 79.42, youface: 80.66, comment: 81.9, next: 82.62,
};
export const SHOOT = T.shoots + 0.25; // Chris fires at "Mia"
export const FAKE = T.disguised + 0.1; // the disguise drops: it was Miranda
export const WIN = T.beats + 0.6; // Ethan's last shot at Miranda
export const BOOM = T.explodes + 0.15; // the fungus explodes
export const KILL = WIN, CUT = SHOOT;
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BLAST = BOOM, SHOT = SHOOT, CRASH = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "hook" | "family" | "chris" | "crash" | "village" | "miranda" | "dimi" | "donna" | "moreau" | "heis" | "jars"
  | "mia" | "truth" | "end" | "facts" | "sales" | "lesson" | "endq";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
// one palette per scene (comum/clima PALETAS), as a light tint on the world and the cards; neighbours never share one
const P: Record<string, C3> = {
  noite_azul: [0.62, 0.68, 0.98], tarde_dourada: [1.16, 0.98, 0.78], teatro_vermelho: [1.25, 0.62, 0.64], carro_noite: [1.05, 0.8, 0.82],
  neon_roxo: [0.95, 0.74, 1.18], piscina_ciano: [0.72, 1.0, 1.16], cozinha_creme: [1.08, 1.04, 0.94], amanhecer_rosa: [1.1, 0.94, 0.98],
  neve_lilas: [0.88, 0.86, 1.14], lago: [0.8, 0.94, 0.96], mofo: [0.82, 0.96, 0.7],
};
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["hook", 0, T.three, "golden", true, P.noite_azul],
  ["family", T.three, T.night, "golden", true, P.cozinha_creme],
  ["chris", T.night, T.wakes, "golden", true, P.noite_azul],
  ["crash", T.wakes, T.near, "day", false, P.neve_lilas],
  ["village", T.near, T.there, "day", false, P.neve_lilas],
  ["miranda", T.there, T.dimi, "day", false, P.neon_roxo],
  ["dimi", T.dimi, T.donna, "golden", true, P.teatro_vermelho],
  ["donna", T.donna, T.moreau, "golden", true, P.piscina_ciano],
  ["moreau", T.moreau, T.heis, "day", false, P.lago],
  ["heis", T.heis, T.faces, "golden", true, P.carro_noite],
  ["jars", T.faces, T.mia, "day", false, P.tarde_dourada],
  ["mia", T.mia, T.truth, "golden", true, P.neon_roxo],
  ["truth", T.truth, T.beats, "golden", true, P.noite_azul],
  ["end", T.beats, T.game, "day", false, P.amanhecer_rosa, true],
  ["facts", T.game, T.sold, "day", false, P.neve_lilas],
  ["sales", T.sold, T.end, "golden", true, P.cozinha_creme],
  ["lesson", T.end, T.which, "day", false, P.amanhecer_rosa, true],
  ["endq", T.which, TOTAL / FPS, "golden", true, P.teatro_vermelho],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
/** subtitle start times (s), from texto.json: faces change with each subtitle (cast.ts ex()) */
export const SUBT = [0.05, 0.66, 2.86, 3.7, 5.16, 5.98, 7.82, 8.74, 10.88, 12.2, 13.24, 14.84, 15.54, 17.1, 18.26, 19.54, 20.36, 22.28, 23.8, 25.1, 25.8, 27.0, 28.56, 29.22, 30.58, 31.34, 32.3, 33.4, 34.36, 35.32, 36.48, 38.0, 38.74, 40.4, 40.86, 42.32, 43.06, 45.04, 45.92, 46.92, 48.22, 49.72, 51.3, 52.7, 53.36, 54.36, 56.08, 57.74, 59.14, 60.12, 61.3, 62.42, 63.84, 64.8, 66.38, 67.96, 69.32, 71.14, 72.2, 73.46, 75.4, 76.68, 77.52, 78.4, 79.42, 80.66, 81.9, 82.62];
export const rainAt = (_f: number) => false;

const FLASHES: [number, number][] = [[S(SHOOT), 0.85], [S(FAKE), 0.6], [S(WIN), 0.6], [S(BOOM), 0.9]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** Heisenberg's factory: an orange pulse from the furnace while the metal flies */
export const alarmAt = (f: number) => {
  const c = shotAt(f).crowd, t = f / FPS;
  if (c === "heis" && t > T.metal) return 0.3 + 0.3 * Math.sin(t * Math.PI * 2 * 1.4);
  return 0;
};
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** HX castle hall, CX corridor, LX lab, DX dining room, KX factory, QX kitchen, FX village, WX lake, GX game room */
const HX = 200, CX = 260, LX = 320, DX = 620, KX = 800, QX = 1000, FX = 1200, WX = 1400, GX = 1600;
const BX = HX, OX = DX, RX = 500, CHX = 720, TX = -400, IX = -800, VX = -1600, SX = VX, VOX = -2300;
export const BELL: V3 = [0, -80, 0];
export const CASTLE: V3 = [0, -80, 0];
export const bellAt = (_f: number) => 0;
export type Car = { pos: V3; yaw: number; vis: boolean };
export const carAt = (_f: number): Car => ({ pos: [0, -80, 0], yaw: 0, vis: false });
export type Jet = { pos: V3; yaw: number; roll: number; vis: boolean };
export const SEA = -4;
export const jetAt = (_f: number): Jet => ({ pos: [0, -80, 0], yaw: 0, roll: 0, vis: false });
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
export const heliAt = (_f: number): Heli => ({ pos: [0, -80, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false });
export const boulderAt = (_f: number): { pos: V3; rot: number; vis: boolean } => ({ pos: [0, -80, 0], rot: 0, vis: false });
export const TRUCK_REST: V3 = [0, 0, -4];
export const truckAt = (_f: number): { pos: V3; yaw: number; vis: boolean } => ({ pos: TRUCK_REST, yaw: 0, vis: false });
export const tunnelAt = (_f: number) => 0;
export const beastY = (_t: number) => -50;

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
  // four amber jars on a dark table; Ethan behind them
  hook: B("hook",
    [0, C([DX - 0.15, 1.12, 0.9], [DX - 0.15, 0.98, -1.0], 36), C([DX - 0.15, 1.1, 0.65], [DX - 0.15, 0.98, -1.0], 34)],
    [T.foi, C([DX + 1.0, 1.45, 1.7], [DX - 0.2, 1.1, -1.4], 44), C([DX + 0.9, 1.45, 1.45], [DX - 0.2, 1.1, -1.4], 42)]),
  // the family kitchen: Ethan, Mia and baby Rose
  family: B("family",
    [T.three, C([QX + 1.2, 1.6, 4.2], [QX - 0.1, 1.1, -1.2], 48), C([QX + 1.1, 1.6, 3.8], [QX - 0.1, 1.1, -1.2], 46)],
    [T.ethan, C([QX + 0.1, 1.45, 2.3], [QX + 0.05, 1.25, -0.6], 40), C([QX + 0.1, 1.45, 2.05], [QX + 0.05, 1.25, -0.6], 38)],
    [T.rose, C([QX + 0.6, 0.98, 1.3], [QX + 0.5, 0.78, -0.45], 36), C([QX + 0.6, 0.97, 1.15], [QX + 0.5, 0.78, -0.45], 34)]),
  // night: Chris walks in, fires, takes the baby
  chris: B("chris",
    [T.night, C([QX + 0.6, 1.6, 4.0], [QX + 0.2, 1.1, -1.2], 48), C([QX + 0.55, 1.6, 3.6], [QX + 0.2, 1.1, -1.2], 46)],
    [T.chris, C([QX + 2.8, 1.45, 2.6], [QX + 1.5, 1.32, 0.0], 40), C([QX + 2.7, 1.45, 2.3], [QX + 1.5, 1.32, 0.0], 38)],
    [T.shoots, C([QX - 0.2, 1.3, 3.2], [QX + 0.8, 1.05, -0.3], 46), C([QX - 0.15, 1.3, 2.9], [QX + 0.8, 1.05, -0.3], 44)],
    [T.takes, C([QX + 2.6, 1.25, 3.0], [QX + 1.3, 0.95, 0.0], 40), C([QX + 2.55, 1.25, 2.8], [QX + 1.3, 0.95, 0.0], 38)]),
  // Ethan wakes in the snow, seen through the crashed car's windshield
  crash: M("crash", C([FX + 1.9, 0.8, 5.0], [FX + 0.6, 0.85, 1.5], 44), C([FX + 1.85, 0.82, 4.7], [FX + 0.6, 0.9, 1.5], 42)),
  // the village and the castle on the hill
  village: B("village",
    [T.near, C([FX + 0.6, 1.6, 7.5], [FX, 2.6, -20], 50), C([FX + 0.6, 1.6, 6.8], [FX, 2.7, -20], 48)],
    [T.forgotten, C([FX - 1.5, 1.35, 3.6], [FX + 0.6, 1.35, 1.5], 40), C([FX - 1.4, 1.35, 3.3], [FX + 0.6, 1.35, 1.5], 38)]),
  // Mother Miranda; the four lords behind her; the jars light up
  miranda: B("miranda",
    [T.there, C([FX + 0.4, 0.55, 3.4], [FX + 0.2, 1.9, -1.5], 48), C([FX + 0.4, 0.55, 3.1], [FX + 0.2, 1.9, -1.5], 46)],
    [T.miranda, C([FX + 0.25, 1.15, 1.4], [FX + 0.2, 1.05, -0.5], 36), C([FX + 0.25, 1.15, 1.2], [FX + 0.2, 1.05, -0.5], 34)],
    [T.body, C([FX + 0.1, 1.6, 6.8], [FX + 0.1, 1.1, -1.8], 52), C([FX + 0.1, 1.6, 6.4], [FX + 0.1, 1.1, -1.8], 50)],
    [T.lord, C([FX + 1.2, 1.4, 6.2], [FX + 0.1, 1.0, -2.2], 52), C([FX + 1.1, 1.4, 5.9], [FX + 0.1, 1.0, -2.2], 50)]),
  // Lady Dimitrescu in her castle: almost three metres
  dimi: B("dimi",
    [T.dimi, C([HX - 0.4, 0.6, 3.4], [HX + 0.2, 1.6, -3], 50), C([HX - 0.4, 0.6, 3.1], [HX + 0.2, 1.65, -3], 48)],
    [T.vamp, C([HX + 0.3, 1.6, -0.6], [HX, 1.48, -3], 38), C([HX + 0.28, 1.6, -0.8], [HX, 1.48, -3], 36)],
    [T.tall, C([HX - 1.8, 1.2, 4.0], [HX + 0.2, 1.6, -2], 48), C([HX - 1.7, 1.2, 3.6], [HX + 0.2, 1.6, -2], 46)]),
  // Donna and the doll
  donna: B("donna",
    [T.donna, C([DX + 0.2, 1.5, 1.6], [DX - 0.2, 1.25, -1.6], 40), C([DX + 0.2, 1.5, 1.35], [DX - 0.2, 1.25, -1.6], 38)],
    [T.speaks, C([DX + 0.15, 1.02, 0.55], [DX + 0.1, 0.98, -1.2], 36), C([DX + 0.15, 1.01, 0.4], [DX + 0.1, 0.98, -1.2], 34)],
    [T.doll, C([DX + 1.0, 1.35, 1.3], [DX - 0.1, 1.15, -1.5], 42), C([DX + 0.95, 1.35, 1.1], [DX - 0.1, 1.15, -1.5], 40)]),
  // Moreau on the lake pier
  moreau: B("moreau",
    [T.moreau, C([WX + 0.3, 1.2, 1.6], [WX + 0.1, 1.1, -2], 40), C([WX + 0.3, 1.2, 1.35], [WX + 0.1, 1.1, -2], 38)],
    [T.half1, C([WX + 2.4, 1.0, 0.4], [WX, 1.05, -2.2], 42), C([WX + 2.3, 1.0, 0.2], [WX, 1.05, -2.2], 40)],
    [T.fish, C([WX + 0.15, 1.02, -0.2], [WX + 0.1, 0.92, -2], 36), C([WX + 0.15, 1.02, -0.35], [WX + 0.1, 0.92, -2], 34)]),
  // Heisenberg in the factory, metal in the air
  heis: B("heis",
    [T.heis, C([KX + 0.6, 0.55, 1.6], [KX, 1.7, -2], 48), C([KX + 0.55, 0.55, 1.4], [KX, 1.75, -2], 46)],
    [T.metal, C([KX + 1.8, 1.6, 2.6], [KX - 0.2, 1.7, -2.4], 50), C([KX + 1.7, 1.6, 2.3], [KX - 0.2, 1.7, -2.4], 48)],
    [T.mind, C([KX + 0.2, 1.15, -0.1], [KX, 1.05, -2], 36), C([KX + 0.2, 1.15, -0.25], [KX, 1.05, -2], 34)]),
  // one by one: the four jars back in Ethan's hands
  jars: B("jars",
    [T.faces, C([FX + 0.8, 1.5, 4.8], [FX + 0.5, 1.2, 0.6], 44), C([FX + 0.75, 1.5, 4.4], [FX + 0.5, 1.2, 0.6], 42)],
    [T.onebyone, C([FX + 0.6, 0.5, 2.7], [FX + 0.6, 0.2, 1.4], 44), C([FX + 0.6, 0.5, 2.55], [FX + 0.6, 0.2, 1.4], 42)],
    [T.recovers, C([FX + 1.7, 1.3, 3.4], [FX + 0.6, 1.2, 0.6], 40), C([FX + 1.6, 1.3, 3.2], [FX + 0.6, 1.2, 0.6], 38)]),
  // Mia is alive; the one who was shot was Miranda in disguise
  mia: B("mia",
    [T.mia, C([LX - 0.15, 1.3, 3.4], [LX - 0.15, 0.95, -0.4], 54), C([LX - 0.15, 1.3, 3.1], [LX - 0.15, 0.95, -0.4], 52)],
    [T.shot, C([LX - 0.7, 1.1, 1.3], [LX - 0.75, 1.0, -0.4], 36), C([LX - 0.7, 1.1, 1.15], [LX - 0.75, 1.0, -0.4], 34)],
    [T.wanted, C([LX + 0.2, 1.25, 2.6], [LX - 0.6, 0.95, -0.4], 42), C([LX + 0.15, 1.25, 2.4], [LX - 0.6, 0.95, -0.4], 40)],
    [T.daughter, C([LX - 0.9, 1.1, 1.7], [LX - 0.75, 0.95, -0.4], 38), C([LX - 0.9, 1.1, 1.5], [LX - 0.75, 0.95, -0.4], 36)]),
  // the truth: Ethan died back at the Bakers'; the mould kept him standing
  truth: B("truth",
    [T.truth, C([CX + 0.2, 1.5, 2.0], [CX, 1.2, -3.5], 44), C([CX + 0.2, 1.5, 1.6], [CX, 1.2, -3.5], 42)],
    [T.dead, C([CX + 0.05, 1.12, -1.1], [CX, 1.02, -3], 36), C([CX + 0.05, 1.12, -1.25], [CX, 1.02, -3], 34)],
    [T.bakers2, C([CX - 0.8, 0.6, -0.6], [CX, 1.4, -3], 46), C([CX - 0.75, 0.6, -0.85], [CX, 1.4, -3], 44)],
    [T.fungus, C([CX + 0.4, 1.6, 0.6], [CX, 1.1, -3.2], 46), C([CX + 0.4, 1.6, 0.2], [CX, 1.1, -3.2], 44)]),
  // dawn: Miranda falls, Rose goes to Chris, Ethan stays behind; the explosion
  end: B("end",
    [T.beats, C([FX + 1.5, 1.3, 4.4], [FX + 0.1, 1.2, 0.0], 46), C([FX + 1.4, 1.3, 4.0], [FX + 0.1, 1.2, 0.0], 44)],
    [T.hands, C([FX + 1.05, 1.25, 4.0], [FX + 1.05, 0.95, 0.7], 42), C([FX + 1.05, 1.25, 3.75], [FX + 1.05, 0.95, 0.7], 40)],
    [T.stays, C([FX - 1.8, 1.3, 6.0], [FX + 0.6, 1.4, -1], 46), C([FX - 1.7, 1.3, 5.5], [FX + 0.6, 1.4, -1], 44)],
    [T.explodes, C([FX + 0.4, 2.0, 9.5], [FX + 0.6, 2.6, -4], 52), C([FX + 0.4, 2.0, 9.0], [FX + 0.6, 2.6, -4], 50)]),
  // 2021: the village and the castle from above
  facts: B("facts",
    [T.game, C([FX + 8, 12, 16], [FX, 1.5, -14], 46), C([FX + 7, 11, 14], [FX, 1.5, -14], 44)],
    [T.ps, C([FX - 5, 15, 10], [FX + 1, 9, -60], 46), C([FX - 4.6, 14.6, 9], [FX + 1, 9, -60], 44)]),
  // three million in four days, twelve million; the Lady went viral
  sales: B("sales",
    [T.sold, C([GX + 0.6, 1.6, 3.8], [GX - 0.6, 1.1, -2], 52), C([GX + 0.5, 1.55, 3.4], [GX - 0.6, 1.1, -2], 50)],
    [T.fourdays, C([GX - 0.3, 1.4, 0.9], [GX - 1.3, 1.1, -1.9], 46), C([GX - 0.4, 1.35, 0.7], [GX - 1.3, 1.1, -1.9], 44)],
    [T.ladyd, C([GX + 0.5, 1.5, 2.4], [GX + 0.4, 1.35, -1.2], 44), C([GX + 0.5, 1.5, 2.15], [GX + 0.4, 1.35, -1.2], 42)],
    [T.before, C([GX + 1.4, 1.4, 2.6], [GX + 0.2, 1.3, -1.4], 46), C([GX + 1.3, 1.4, 2.4], [GX + 0.2, 1.3, -1.4], 44)]),
  // the four jars together; Rose back in Mia's arms
  lesson: B("lesson",
    [T.end, C([FX + 0.6, 0.5, 2.5], [FX + 0.6, 0.2, 1.2], 44), C([FX + 0.6, 0.5, 2.35], [FX + 0.6, 0.2, 1.2], 42)],
    [T.second, C([FX + 0.7, 1.45, 3.3], [FX + 0.4, 1.2, 0.4], 42), C([FX + 0.7, 1.45, 3.0], [FX + 0.4, 1.2, 0.4], 40)]),
  // which lord would you face?
  endq: M("endq", C([HX + 0.1, 1.35, 4.6], [HX, 1.05, -3], 56), C([HX + 0.1, 1.33, 4.1], [HX, 1.05, -3], 54)),
};
/** impact shakes (s) */
const KICKS = [SHOOT, FAKE, WIN, BOOM, T.metal + 0.2];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  hook: "dining", family: "kitchen", chris: "kitchen", crash: "village", village: "village", miranda: "village", dimi: "hall", donna: "dining",
  moreau: "lake", heis: "factory", jars: "village", mia: "lab", truth: "corr", end: "village", facts: "village", sales: "game", lesson: "village", endq: "hall",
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
  chris: { t: SHOOT, to: P.teatro_vermelho },      // the shot: the kitchen goes red
  mia: { t: FAKE, to: [1.2, 0.66, 0.9] },           // it was Miranda
  truth: { t: T.fungus, to: P.mofo },               // the mould kept him up
  end: { t: BOOM, to: [1.4, 0.92, 0.7] },           // the explosion lights the dawn orange
  lesson: { t: T.forher, to: [1.18, 1.02, 0.9] },   // for his daughter: the dawn warms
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
  { f: 0, cInf: 4, focus: () => [DX - 0.15, 0.95, -1.0] },
  { f: S(T.foi), cInf: 2, focus: () => [DX - 0.2, 1.1, -1.4] },
  { f: S(T.three), cInf: 0 },
  { f: S(T.ethan), cInf: 3, focus: () => [QX + 0.05, 1.25, -0.6] },
  { f: S(T.rose), cInf: 4, focus: () => [QX + 0.5, 0.78, -0.45] },
  { f: S(T.night), cInf: 0 },
  { f: S(T.chris), cInf: 3, focus: () => [QX + 1.5, 1.32, 0.0] },
  { f: S(T.shoots), cInf: 0 },
  { f: S(T.wakes), cInf: 3, focus: () => [FX + 0.6, 0.9, 1.5] },
  { f: S(T.near), cInf: 0 },
  { f: S(T.forgotten), cInf: 3, focus: () => [FX + 0.6, 1.35, 1.5] },
  { f: S(T.there), cInf: 0 },
  { f: S(T.miranda), cInf: 3, focus: () => [FX + 0.2, 1.05, -0.5] },
  { f: S(T.body), cInf: 0 },
  { f: S(T.vamp), cInf: 3, focus: () => [HX, 1.48, -3] },
  { f: S(T.tall), cInf: 0 },
  { f: S(T.donna), cInf: 2, focus: () => [DX - 0.2, 1.25, -1.6] },
  { f: S(T.speaks), cInf: 4, focus: () => [DX + 0.1, 0.98, -1.2] },
  { f: S(T.doll), cInf: 2, focus: () => [DX - 0.1, 1.15, -1.5] },
  { f: S(T.moreau), cInf: 2, focus: () => [WX + 0.1, 1.1, -2] },
  { f: S(T.half1), cInf: 0 },
  { f: S(T.fish), cInf: 3, focus: () => [WX + 0.1, 1.15, -2] },
  { f: S(T.heis), cInf: 0 },
  { f: S(T.mind), cInf: 3, focus: () => [KX, 1.05, -2] },
  { f: S(T.faces), cInf: 0 },
  { f: S(T.onebyone), cInf: 4, focus: () => [FX + 0.6, 0.15, 1.4] },
  { f: S(T.recovers), cInf: 2, focus: () => [FX + 0.6, 1.2, 0.6] },
  { f: S(T.mia), cInf: 2, focus: () => [LX - 0.1, 0.95, -0.4] },
  { f: S(T.shot), cInf: 4, focus: () => [LX - 0.75, 1.0, -0.4] },
  { f: S(T.wanted), cInf: 2, focus: () => [LX - 0.6, 0.95, -0.4] },
  { f: S(T.truth), cInf: 0 },
  { f: S(T.dead), cInf: 4, focus: () => [CX, 1.02, -3] },
  { f: S(T.bakers2), cInf: 0 },
  { f: S(T.hands), cInf: 3, focus: () => [FX + 1.05, 0.95, 0.7] },
  { f: S(T.stays), cInf: 0 },
  { f: S(T.fourdays), cInf: 3, focus: () => [GX - 1.3, 1.1, -1.9] },
  { f: S(T.ladyd), cInf: 2, focus: () => [GX + 0.4, 1.35, -1.2] },
  { f: S(T.end), cInf: 4, focus: () => [FX + 0.6, 0.15, 1.2] },
  { f: S(T.second), cInf: 2, focus: () => [FX + 0.4, 1.2, 0.4] },
  { f: S(T.which), cInf: 0 },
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

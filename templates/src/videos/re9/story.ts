// "A senha era uma palavra: a história de Resident Evil Requiem" (2D characters in a 3D world, game-look outfits in the channel's round style).
// Timeline synced to the narration (audio/resident-evil-9/, 81.1 s of speech, words from Whisper).
// Sets on x: the old hotel lobby (200), the hospital corridor (260), Grace's FBI office (320), the ARK under Raccoon City (800),
// the rainy street (kit ruaChuva, 1000), the ruins of Raccoon City (1200), the lake pier at dawn (kit pierNevoa, 1400),
// the game room (kit quartoGamer, 1600).
// Light keys: "day" = outdoors, "golden" = indoors. Per shot: tint (one palette per scene), dawn sky.
export const FPS = 30;
export const TOTAL = 2440; // 81.3 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/resident-evil-9/texto.json
export const T = {
  tudo: 1.02, quem: 2.76, morta: 3.78, years: 5.44, raccoon: 6.86, dying: 8.0, virus: 9.48, grace: 11.34, fbi: 12.58, invest: 13.98,
  caso: 15.44, hotel: 16.52, mesmo: 18.3, mae: 19.14, la: 21.28, victor: 23.1, umbrella: 24.34, leon: 25.6, sick: 28.08,
  hosp: 30.16, emily: 32.04, chamada: 33.08, girl: 34.4, only: 35.66, sun: 36.58, elpis: 37.84, spencer: 39.36, hidden: 41.34,
  ruins: 42.04, locked: 44.16, tapes: 46.04, gravou: 47.62, word: 49.28, hope: 51.44, notweapon: 52.42, cure: 54.56, saves: 55.86,
  monster: 57.3, kills: 58.84, game: 60.82, y2026: 62.08, ps: 63.78, xbox: 64.74, pc: 65.5, sold: 67.48, five: 68.58, eight: 70.28,
  fastest: 71.62, end: 73.62, daughter: 75.46, which: 77.46, fav: 78.14, comment: 80.34,
};
export const GRAB = T.la + 0.9;      // Victor grabs Grace
export const SUNUP = T.sun + 0.1;    // the window opens: daylight burns the Girl
export const OPEN = T.hope + 0.05;   // HOPE: the lock opens
export const KILL = T.kills + 0.4;   // Leon's last shot
export const SHOOT = KILL, CUT = KILL, FAKE = OPEN, WIN = KILL, BOOM = SUNUP;
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BLAST = KILL, SHOT = KILL, CRASH = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "hook" | "office" | "hotel" | "victor" | "leon" | "hospital" | "girl" | "elpis" | "ruins" | "tapes" | "hope"
  | "cure" | "final" | "facts" | "sales" | "lesson" | "endq";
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
  ["hook", 0, T.years, "golden", true, P.teatro_vermelho],
  ["office", T.years, T.caso, "golden", true, P.cozinha_creme],
  ["hotel", T.caso, T.la, "golden", true, P.noite_azul],
  ["victor", T.la, T.leon, "golden", true, P.carro_noite],
  ["leon", T.leon, T.hosp, "day", false, P.noite_azul],
  ["hospital", T.hosp, T.girl, "golden", true, P.piscina_ciano],
  ["girl", T.girl, T.elpis, "golden", true, P.mofo],
  ["elpis", T.elpis, T.hidden, "golden", true, P.teatro_vermelho],
  ["ruins", T.hidden, T.tapes, "day", false, P.carro_noite],
  ["tapes", T.tapes, T.word, "golden", true, P.neon_roxo],
  ["hope", T.word, T.notweapon, "golden", true, P.teatro_vermelho],
  ["cure", T.notweapon, T.monster, "golden", true, P.piscina_ciano],
  ["final", T.monster, T.game, "golden", true, P.teatro_vermelho],
  ["facts", T.game, T.sold, "day", false, P.amanhecer_rosa, true],
  ["sales", T.sold, T.end, "golden", true, P.cozinha_creme],
  ["lesson", T.end, T.which, "day", false, P.amanhecer_rosa, true],
  ["endq", T.which, TOTAL / FPS, "day", false, P.tarde_dourada, true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
/** subtitle start times (s), from texto.json: faces change with each subtitle (cast.ts ex()) */
export const SUBT = [0.0, 1.02, 2.76, 3.78, 5.44, 6.86, 8.0, 9.48, 11.34, 12.58, 13.98, 15.44, 16.52, 18.3, 19.14, 21.28, 23.1, 24.34, 25.6, 28.08, 30.16, 32.04, 33.08, 34.4, 35.66, 36.58, 37.84, 39.36, 41.34, 42.04, 44.16, 46.04, 47.62, 49.28, 51.44, 52.42, 54.56, 55.86, 57.3, 58.84, 60.82, 62.08, 63.78, 64.74, 65.5, 67.48, 68.58, 70.28, 71.62, 73.62, 75.46, 77.46, 78.14, 80.34];
/** rain on Leon's street */
export const rainAt = (f: number) => shotAt(f).crowd === "leon";

const FLASHES: [number, number][] = [[S(GRAB), 0.7], [S(SUNUP), 0.9], [S(OPEN), 0.7], [S(KILL), 0.8]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** the ARK: a red alarm pulse while the self-destruct counts down (the monster fight) */
export const alarmAt = (f: number) => {
  const c = shotAt(f).crowd, t = f / FPS;
  if (c === "final" || c === "hook") return 0.35 + 0.35 * Math.sin(t * Math.PI * 2 * 1.4);
  return 0;
};
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** HX hotel lobby, CX hospital corridor, LX office, KX the ARK, QX rainy street, FX ruins, WX lake, GX game room */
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
  // the keypad in the ARK: one wrong word and it all blows up
  hook: B("hook",
    [0, C([KX + 0.15, 1.05, 0.3], [KX + 0.15, 1.0, -1.6], 42), C([KX + 0.15, 1.04, 0.1], [KX + 0.15, 1.0, -1.6], 40)],
    [T.quem, C([KX + 1.2, 1.3, 2.0], [KX + 0.1, 1.0, -1.2], 44), C([KX + 1.1, 1.3, 1.8], [KX + 0.1, 1.0, -1.2], 42)]),
  // 28 years later: the files on the desk; Grace at the FBI
  office: B("office",
    [T.years, C([LX + 0.05, 1.35, 0.6], [LX + 0.05, 0.8, -0.6], 40), C([LX + 0.05, 1.3, 0.45], [LX + 0.05, 0.8, -0.6], 38)],
    [T.grace, C([LX + 0.2, 1.3, 2.6], [LX + 0.1, 0.95, -1.4], 44), C([LX + 0.2, 1.3, 2.3], [LX + 0.1, 0.95, -1.4], 42)],
    [T.invest, C([LX + 0.9, 1.15, 0.9], [LX + 0.1, 1.0, -1.4], 38), C([LX + 0.85, 1.15, 0.75], [LX + 0.1, 1.0, -1.4], 36)]),
  // the abandoned hotel, seen through the half-open door; the mother's photo
  hotel: B("hotel",
    [T.caso, C([HX + 0.3, 1.4, 6.0], [HX, 1.1, -1.0], 42), C([HX + 0.3, 1.4, 5.5], [HX, 1.1, -1.0], 40)],
    [T.mesmo, C([HX + 1.1, 1.0, 1.6], [HX + 0.2, 0.95, 0.0], 38), C([HX + 1.05, 1.0, 1.45], [HX + 0.2, 0.95, 0.0], 36)]),
  // Victor behind her
  victor: B("victor",
    [T.la, C([HX + 1.4, 1.2, 2.6], [HX + 0.2, 1.0, -0.4], 44), C([HX + 1.3, 1.2, 2.4], [HX + 0.2, 1.0, -0.4], 42)],
    [T.victor, C([HX - 0.3, 1.1, 1.4], [HX - 0.35, 1.02, -0.8], 36), C([HX - 0.3, 1.1, 1.25], [HX - 0.35, 1.02, -0.8], 34)]),
  // Leon in the rain, sick
  leon: B("leon",
    [T.leon, C([QX + 0.5, 0.55, 3.2], [QX, 1.3, -1], 48), C([QX + 0.45, 0.55, 2.9], [QX, 1.35, -1], 46)],
    [T.sick, C([QX + 0.2, 1.15, 2.1], [QX, 0.95, 0], 40), C([QX + 0.2, 1.15, 1.9], [QX, 0.95, 0], 38)]),
  // the hospital: Grace, Leon and Emily
  hospital: B("hospital",
    [T.hosp, C([CX + 0.2, 1.4, 2.6], [CX, 1.0, -3], 48), C([CX + 0.2, 1.4, 2.2], [CX, 1.0, -3], 46)],
    [T.emily, C([CX - 0.2, 0.85, -0.9], [CX - 0.35, 0.72, -2.8], 38), C([CX - 0.2, 0.85, -1.05], [CX - 0.35, 0.72, -2.8], 36)]),
  // the giant girl in the corridor; the sun burns her
  girl: B("girl",
    [T.girl, C([CX + 0.3, 0.4, 0.8], [CX - 0.3, 2.0, -6.5], 56), C([CX + 0.3, 0.4, 0.5], [CX - 0.3, 2.1, -6.5], 54)],
    [T.sun, C([CX + 0.4, 1.4, 1.6], [CX - 0.3, 1.5, -6.0], 52), C([CX + 0.4, 1.4, 1.3], [CX - 0.3, 1.5, -6.0], 50)]),
  // Victor and the Elpis in the ARK
  elpis: B("elpis",
    [T.elpis, C([KX + 1.0, 1.25, 1.4], [KX - 0.4, 1.0, -1.8], 42), C([KX + 0.95, 1.25, 1.2], [KX - 0.4, 1.0, -1.8], 40)],
    [T.spencer, C([KX + 0.35, 1.0, 0.0], [KX + 0.4, 0.95, -1.5], 34), C([KX + 0.35, 1.0, -0.1], [KX + 0.4, 0.95, -1.5], 32)]),
  // the ruins of Raccoon City at night
  ruins: B("ruins",
    [T.hidden, C([FX + 2, 6, 14], [FX, 2, -14], 48), C([FX + 1.8, 5.6, 12.5], [FX, 2, -14], 46)],
    [T.locked, C([FX + 0.3, 0.6, 3.0], [FX, 1.2, -6], 50), C([FX + 0.3, 0.6, 2.6], [FX, 1.2, -6], 48)]),
  // the mother's tapes
  tapes: B("tapes",
    [T.tapes, C([KX - 0.9, 1.25, 1.3], [KX - 0.9, 1.0, -0.6], 40), C([KX - 0.9, 1.25, 1.1], [KX - 0.9, 1.0, -0.6], 38)],
    [T.gravou, C([KX - 0.85, 1.05, 1.5], [KX - 0.9, 0.92, -0.6], 38), C([KX - 0.85, 1.05, 1.35], [KX - 0.9, 0.92, -0.6], 36)]),
  // H-O-P-E
  hope: B("hope",
    [T.word, C([KX + 0.15, 1.05, 0.3], [KX + 0.15, 1.0, -1.6], 42), C([KX + 0.15, 1.04, 0.15], [KX + 0.15, 1.0, -1.6], 40)],
    [T.hope, C([KX + 0.9, 1.3, 1.8], [KX + 0.1, 1.0, -1.4], 44), C([KX + 0.85, 1.3, 1.6], [KX + 0.1, 1.0, -1.4], 42)]),
  // the cure: Grace saves Leon
  cure: B("cure",
    [T.notweapon, C([KX + 0.4, 1.0, -0.1], [KX + 0.4, 0.95, -1.5], 34), C([KX + 0.4, 1.0, -0.2], [KX + 0.4, 0.95, -1.5], 32)],
    [T.cure, C([KX + 0.3, 1.25, 1.9], [KX + 0.2, 0.95, -1.0], 42), C([KX + 0.3, 1.25, 1.7], [KX + 0.2, 0.95, -1.0], 40)]),
  // Victor the monster; Leon ends it
  final: B("final",
    [T.monster, C([KX + 0.4, 0.5, 2.8], [KX - 0.3, 2.4, -3.2], 58), C([KX + 0.4, 0.5, 2.5], [KX - 0.3, 2.5, -3.2], 56)],
    [T.kills, C([KX + 1.9, 1.2, 1.8], [KX + 0.9, 1.0, -0.3], 44), C([KX + 1.85, 1.2, 1.6], [KX + 0.9, 1.0, -0.3], 42)],
    [KILL + 0.4, C([KX + 0.4, 1.4, 3.8], [KX - 0.3, 1.6, -3.2], 52), C([KX + 0.4, 1.4, 3.4], [KX - 0.3, 1.5, -3.2], 50)]),
  // 2026: the ruins from above at dawn
  facts: B("facts",
    [T.game, C([FX + 10, 14, 18], [FX, 1.5, -14], 46), C([FX + 9, 13, 16], [FX, 1.5, -14], 44)],
    [T.ps, C([FX - 8, 6, 8], [FX, 3, -20], 46), C([FX - 7.4, 5.6, 7], [FX, 3, -20], 44)]),
  // five million in five days, eight million
  sales: B("sales",
    [T.sold, C([GX + 0.6, 1.6, 3.8], [GX - 0.6, 1.1, -2], 52), C([GX + 0.5, 1.55, 3.4], [GX - 0.6, 1.1, -2], 50)],
    [T.five, C([GX - 0.3, 1.4, 0.9], [GX - 1.3, 1.1, -1.9], 46), C([GX - 0.4, 1.35, 0.7], [GX - 1.3, 1.1, -1.9], 44)],
    [T.fastest, C([GX + 0.2, 1.5, 1.6], [GX - 1.1, 1.2, -1.9], 48), C([GX + 0.1, 1.45, 1.4], [GX - 1.1, 1.2, -1.9], 46)]),
  // the mother left the answer; the daughter said the word
  lesson: B("lesson",
    [T.end, C([WX + 0.2, 1.3, 2.6], [WX + 0.1, 0.95, -1.2], 44), C([WX + 0.2, 1.3, 2.3], [WX + 0.1, 0.95, -1.2], 42)],
    [T.daughter, C([WX + 0.05, 0.75, 0.6], [WX + 0.05, 0.7, -1.2], 40), C([WX + 0.05, 0.75, 0.45], [WX + 0.05, 0.7, -1.2], 38)]),
  // which one is your favourite?
  endq: M("endq", C([WX + 0.1, 1.35, 3.6], [WX, 1.0, -1.2], 50), C([WX + 0.1, 1.35, 3.1], [WX, 1.0, -1.2], 48)),
};
/** impact shakes (s) */
const KICKS = [GRAB, SUNUP, OPEN, KILL, T.monster + 0.3];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  hook: "ark", office: "office", hotel: "hotel", victor: "hotel", leon: "street", hospital: "corr", girl: "corr", elpis: "ark", ruins: "ruins",
  tapes: "ark", hope: "ark", cure: "ark", final: "ark", facts: "ruins", sales: "game", lesson: "lake", endq: "lake",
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
  victor: { t: GRAB, to: P.teatro_vermelho },          // taken: the lobby goes red
  girl: { t: SUNUP, to: [1.2, 1.08, 0.92] },             // daylight floods the corridor
  hope: { t: OPEN, to: [0.78, 1.02, 1.2] },              // the lock opens: blue light
  cure: { t: T.cure, to: [0.9, 1.08, 1.08] },            // a cure
  lesson: { t: T.daughter, to: [1.18, 1.02, 0.9] },      // the daughter said the word: the dawn warms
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
  { f: 0, cInf: 4, focus: () => [KX + 0.05, 1.0, -1.6] },
  { f: S(T.quem), cInf: 2, focus: () => [KX + 0.1, 1.0, -1.2] },
  { f: S(T.years), cInf: 4, focus: () => [LX + 0.05, 0.8, -0.6] },
  { f: S(T.grace), cInf: 2, focus: () => [LX + 0.1, 0.95, -1.4] },
  { f: S(T.caso), cInf: 0 },
  { f: S(T.mesmo), cInf: 3, focus: () => [HX + 0.2, 0.95, 0.0] },
  { f: S(T.la), cInf: 2, focus: () => [HX + 0.2, 1.0, -0.4] },
  { f: S(T.victor), cInf: 3, focus: () => [HX - 0.35, 1.02, -0.8] },
  { f: S(T.leon), cInf: 0 },
  { f: S(T.sick), cInf: 3, focus: () => [QX, 1.0, 0] },
  { f: S(T.hosp), cInf: 0 },
  { f: S(T.emily), cInf: 3, focus: () => [CX - 0.35, 0.72, -2.8] },
  { f: S(T.girl), cInf: 0 },
  { f: S(T.elpis), cInf: 2, focus: () => [KX - 0.4, 1.0, -1.8] },
  { f: S(T.spencer), cInf: 4, focus: () => [KX + 0.4, 0.95, -1.5] },
  { f: S(T.hidden), cInf: 0 },
  { f: S(T.tapes), cInf: 3, focus: () => [KX - 0.9, 1.0, -0.6] },
  { f: S(T.word), cInf: 4, focus: () => [KX + 0.05, 1.0, -1.6] },
  { f: S(T.hope), cInf: 2, focus: () => [KX + 0.1, 1.0, -1.4] },
  { f: S(T.notweapon), cInf: 4, focus: () => [KX + 0.4, 0.95, -1.5] },
  { f: S(T.cure), cInf: 2, focus: () => [KX + 0.2, 0.95, -1.0] },
  { f: S(T.monster), cInf: 0 },
  { f: S(T.kills), cInf: 3, focus: () => [KX + 0.6, 1.0, -0.3] },
  { f: S(KILL + 0.4), cInf: 0 },
  { f: S(T.five), cInf: 3, focus: () => [GX - 1.3, 1.1, -1.9] },
  { f: S(T.fastest), cInf: 2, focus: () => [GX - 1.1, 1.2, -1.9] },
  { f: S(T.end), cInf: 2, focus: () => [WX + 0.1, 0.95, -1.2] },
  { f: S(T.daughter), cInf: 4, focus: () => [WX + 0.05, 0.7, -1.2] },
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

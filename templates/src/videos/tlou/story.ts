// "Ele mentiu para não perder outra filha: a história de The Last of Us" (2D characters in a 3D world, game-look outfits in the
// channel's round style). Timeline synced to the narration (audio/games/the-last-of-us/, 84.2 s, Whisper words).
// Sets: the hospital room (320), the ruined corridor (260), the Boston warehouse (800), the snowy town (kit cabanaNeve, 1200),
// the game room (kit quartoGamer, 1600) and the road (-400: night with fires, or dawn with giraffes).
export const FPS = 30;
export const TOTAL = 2528; // 84.27 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/the-last-of-us/palavras.json
export const T = {
  pai: 1.96, parou: 2.7, perdeu: 4.1, fungo: 5.44, monstros: 7.42, foge: 8.72, sarah: 10.34, soldado: 11.06, atira: 11.7, morre: 12.44, bracos: 13.28,
  anos: 14.62, acabou: 16.02, virou: 17.16, quarentena: 18.5, boston: 19.58, recebe: 20.56, levar: 21.52, menina: 22.5, ellie: 24.52,
  mordida: 25.32, naovirou: 26.56, imune: 27.78, cura: 29.56, tess: 31.32, fica: 32.88, fugirem: 33.54, naoqueria: 34.82, ninguem: 35.54,
  atravessa: 36.92, comela: 37.92, inverno: 38.82, quase: 39.6, ela2: 40.9, cuida: 41.7, enfrenta: 42.76, cacadores: 43.86, corre: 45.22, salvar: 46.02,
  primavera: 47.28, girafas: 48.32, cidade: 49.42, sorri0: 51.3, sorri: 51.8, hospital: 53.1, vagalumes: 54.04, verdade: 54.52, fazer: 55.36, morrer: 57.2,
  naodeixa: 58.56, tira: 60.04, nosbracos: 61.26, tlou: 62.42, saiu: 63.14, ps3: 64.18, vendeu: 65.72, copias: 67.6, semana: 68.1, fungo2: 69.46,
  documentario: 70.42, natureza: 71.16, volta: 72.22, pergunta: 73.12, verdade2: 73.92, cura2: 74.34, jura: 75.98, que: 76.88, perdeuf: 77.58,
  relogio: 78.64, mentiu: 79.76, naoperder: 80.32, segunda: 81.08, qual: 82.06, comenta: 83.52,
};
export const SHOT_ = T.atira;             // the soldier fires
export const IMMUNE = T.imune;            // she is immune
export const FIGHT = T.enfrenta;          // Ellie alone against the hunters
export const DIE = T.morrer + 0.3;        // "she has to die"
export const SAVE = T.tira;               // he takes her out
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, SHOOT = 999, FAKE = 999, BLAST = BOOM, SHOT = SHOOT, CRASH = 999, KILL = SAVE, CUT = SHOOT;
export const ENTER = 999, PUSH = 999, GONE = 999, REVEAL = 999, SHATTER = 999, WIN = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "hook" | "fungus" | "sarah" | "years" | "ellie" | "immune" | "tess" | "road" | "winter" | "alone" | "giraffes"
  | "cure" | "joel" | "y2013" | "sales" | "swear" | "second" | "endq";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
// one palette per scene (comum/clima PALETAS), as a light tint on the world and the cards; neighbours never share one
const P: Record<string, C3> = {
  noite_azul: [0.62, 0.68, 0.98], tarde_dourada: [1.16, 0.98, 0.78], teatro_vermelho: [1.25, 0.62, 0.64], carro_noite: [1.05, 0.8, 0.82],
  neon_roxo: [0.95, 0.74, 1.18], piscina_ciano: [0.72, 1.0, 1.16], cozinha_creme: [1.08, 1.04, 0.94], amanhecer_rosa: [1.1, 0.94, 0.98],
  neve_lilas: [0.88, 0.86, 1.14], escuro: [0.5, 0.54, 0.74],
};
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["hook", 0, T.fungo, "day", false, P.carro_noite],
  ["fungus", T.fungo, T.foge, "day", false, P.teatro_vermelho],
  ["sarah", T.foge, T.anos, "day", false, P.noite_azul],
  ["years", T.anos, T.recebe, "golden", true, P.neve_lilas],
  ["ellie", T.recebe, T.mordida, "golden", true, P.neon_roxo],
  ["immune", T.mordida, T.tess, "golden", true, P.piscina_ciano],
  ["tess", T.tess, T.naoqueria, "golden", true, P.carro_noite],
  ["road", T.naoqueria, T.inverno, "day", false, P.tarde_dourada, true],
  ["winter", T.inverno, T.enfrenta, "day", false, P.neve_lilas],
  ["alone", T.enfrenta, T.primavera, "day", false, P.noite_azul],
  ["giraffes", T.primavera, T.hospital, "day", false, P.amanhecer_rosa, true],
  ["cure", T.hospital, T.naodeixa, "golden", true, P.piscina_ciano],
  ["joel", T.naodeixa, T.tlou, "golden", true, P.teatro_vermelho],
  ["y2013", T.tlou, T.vendeu, "day", false, P.cozinha_creme, true],
  ["sales", T.vendeu, T.volta, "day", false, P.tarde_dourada],
  ["swear", T.volta, T.perdeuf, "day", false, P.amanhecer_rosa, true],
  ["second", T.perdeuf, T.qual, "day", false, P.tarde_dourada, true],
  ["endq", T.qual, TOTAL / FPS, "golden", true, P.cozinha_creme],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
/** subtitle start times (s), from texto.json: faces change with each subtitle (cast.ts ex()) */
export const SUBT = [0.05,1.22,2.7,3.94,5.44,6.3,7.42,8.72,10.34,11.06,12.44,13.28,14.62,16.02,17.16,18.5,19.58,20.56,21.52,22.5,24.52,25.32,26.56,27.78,
  29.56,31.32,32.88,33.54,34.82,35.54,36.92,37.92,38.82,39.6,40.9,41.7,42.76,43.86,45.22,46.02,47.28,48.32,49.42,51.3,51.8,53.1,54.04,54.52,55.36,57.2,
  58.56,60.04,61.26,62.42,63.14,64.18,65.72,67.6,68.1,69.46,70.42,71.16,72.22,73.12,73.92,74.34,75.98,76.88,77.58,78.64,79.76,80.32,81.08,82.06,83.52];
export const rainAt = (_f: number) => false;

const FLASHES: [number, number][] = [[S(SHOT_), 0.7], [S(IMMUNE), 0.4], [S(DIE), 0.45], [S(SAVE), 0.5]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
export const alarmAt = (_f: number) => 0;
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** HX ritual hall, CX burning house corridor, LX sanatorium room, QX kitchen, FX foggy town, GX game room, TX the road */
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
/** Travis's truck on the road (TX): nose toward +z at yaw 0. Close shots hold it still; wide shots drive it. */
export const TRUCK_REST: V3 = [TX, 0, -8];
export const truckAt = (_f: number): { pos: V3; yaw: number; vis: boolean } => ({ pos: [0, -80, 0], yaw: 0, vis: false });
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
const M = (c: Crowd, a: Cam, _b: Cam, _ease = lin) => (f: number) => { const s = SHOTS[sid(c) - 1]; return hold(a, (f - s.a) / FPS, 0.04); };
/** a shot in beats: [start (s), plane, (unused end plane), push?]. Style rule 37 (nandupal): the camera CUTS dry between
 *  planes and each cut lands with a small push-in (fov 3-8 % wider -> settles in ~0.35 s), then HOLDS; no slow drift. */
const settle = (u: number) => { const x = clamp01(u); return 1 - Math.exp(-6 * x) * Math.cos(x * 7.5); };
const hold = (c: Cam, u: number, push: number): Cam => ({ ...c, fov: c.fov * (1 + push * (1 - settle(u / 0.35))) });
const B = (c: Crowd, ...beats: ([number, Cam, Cam] | [number, Cam, Cam, number])[]) => (f: number) => {
  const s = SHOTS[sid(c) - 1];
  let i = 0; while (i + 1 < beats.length && f >= S(beats[i + 1][0])) i++;
  const a = Math.max(s.a, S(beats[i][0]));
  return hold(beats[i][1], (f - a) / FPS, beats[i][3] ?? 0.04);
};
// the truck's driver seat: Travis sits at local (-0.45, 1.0, 0.6); world position for a truck pose
export const seatOf = (p: { pos: V3; yaw: number }): V3 => {
  const lx = -0.45, lz = 0.6, c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return [p.pos[0] + lx * c + lz * s, 1.0, p.pos[2] - lx * s + lz * c];
};
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // the cracked watch on his wrist
  hook: B("hook",
    [0, C([TX + 0.38, 0.74, -2.45], [TX + 0.38, 0.7, -3.0], 40), C([TX + 0.38, 0.74, -2.45], [TX + 0.38, 0.7, -3.0], 40)],
    [T.parou, C([TX + 0.1, 1.15, -0.6], [TX + 0.1, 1.0, -3.1], 40), C([TX + 0.1, 1.15, -0.6], [TX + 0.1, 1.0, -3.1], 40), 0.08]),
  // the fungus: the infected on a burning street
  fungus: B("fungus",
    [T.fungo, C([TX + 1.5, 1.4, 2.5], [TX, 1.0, -6], 50), C([TX + 1.5, 1.4, 2.5], [TX, 1.0, -6], 50)],
    [T.monstros, C([TX + 0.6, 0.6, 0.0], [TX - 1.0, 1.3, -4], 44), C([TX + 0.6, 0.6, 0.0], [TX - 1.0, 1.3, -4], 44), 0.08]),
  // he runs with Sarah; a soldier fires; she dies in his arms
  sarah: B("sarah",
    [T.foge, C([TX + 0.4, 1.3, 1.2], [TX + 0.2, 1.0, -3.2], 44), C([TX + 0.4, 1.3, 1.2], [TX + 0.2, 1.0, -3.2], 44)],
    [T.soldado, C([TX + 0.8, 1.2, 2.4], [TX + 0.7, 1.0, -2.6], 50), C([TX + 0.8, 1.2, 2.4], [TX + 0.7, 1.0, -2.6], 50), 0.08],
    [T.morre, C([TX + 0.4, 1.15, 0.3], [TX + 0.4, 1.0, -2.5], 38), C([TX + 0.4, 1.15, 0.3], [TX + 0.4, 1.0, -2.5], 38), 0.08]),
  // twenty years later: Boston, Joel and Tess
  years: B("years",
    [T.anos, C([KX + 0.6, 1.6, 4.6], [KX, 1.3, -2], 52), C([KX + 0.6, 1.6, 4.6], [KX, 1.3, -2], 52)],
    [T.virou, C([KX - 0.5, 1.15, 3.2], [KX - 0.5, 1.05, 0.4], 38), C([KX - 0.5, 1.15, 3.2], [KX - 0.5, 1.05, 0.4], 38)],
    [T.quarentena, C([KX, 1.3, 3.6], [KX, 1.0, 0.3], 46), C([KX, 1.3, 3.6], [KX, 1.0, 0.3], 46)]),
  // the cargo: a girl, Ellie
  ellie: B("ellie",
    [T.recebe, C([KX, 1.3, 3.6], [KX, 1.0, 0.3], 46), C([KX, 1.3, 3.6], [KX, 1.0, 0.3], 46)],
    [T.menina, C([KX + 1.0, 0.9, 2.9], [KX + 1.0, 0.8, 0.0], 40), C([KX + 1.0, 0.9, 2.9], [KX + 1.0, 0.8, 0.0], 40), 0.08]),
  // bitten and not turned: immune
  immune: B("immune",
    [T.mordida, C([KX + 1.0, 0.9, 2.9], [KX + 1.0, 0.8, 0.0], 40), C([KX + 1.0, 0.9, 2.9], [KX + 1.0, 0.8, 0.0], 40)],
    [T.naovirou, C([KX - 0.5, 1.15, 3.2], [KX - 0.5, 1.05, 0.4], 38), C([KX - 0.5, 1.15, 3.2], [KX - 0.5, 1.05, 0.4], 38), 0.08],
    [T.imune, C([KX + 1.0, 0.9, 2.9], [KX + 1.0, 0.8, 0.0], 40), C([KX + 1.0, 0.9, 2.9], [KX + 1.0, 0.8, 0.0], 40), 0.08],
    [T.cura, C([KX, 1.3, 3.6], [KX, 1.0, 0.3], 46), C([KX, 1.3, 3.6], [KX, 1.0, 0.3], 46)]),
  // Tess stays behind so they can run
  tess: B("tess",
    [T.tess, C([CX + 0.2, 1.3, 1.0], [CX, 1.0, -4], 48), C([CX + 0.2, 1.3, 1.0], [CX, 1.0, -4], 48)],
    [T.fica, C([CX - 0.2, 1.15, -2.8], [CX - 0.2, 1.05, -5.6], 38), C([CX - 0.2, 1.15, -2.8], [CX - 0.2, 1.05, -5.6], 38), 0.08],
    [T.fugirem, C([CX + 0.2, 1.3, 1.0], [CX, 1.0, -4], 48), C([CX + 0.2, 1.3, 1.0], [CX, 1.0, -4], 48)]),
  // across the country: he walks ahead, she follows
  road: B("road",
    [T.naoqueria, C([TX + 1.6, 1.4, 4.5], [TX, 1.0, -1], 46), C([TX + 1.6, 1.4, 4.5], [TX, 1.0, -1], 46)],
    [T.atravessa, C([TX - 0.7, 0.9, 2.0], [TX - 0.7, 0.8, -1.0], 40), C([TX - 0.7, 0.9, 2.0], [TX - 0.7, 0.8, -1.0], 40)]),
  // winter: he almost dies, she takes care of him
  winter: B("winter",
    [T.inverno, C([FX - 0.4, 1.9, 4.8], [FX - 0.5, 0.6, 0.6], 46), C([FX - 0.4, 1.9, 4.8], [FX - 0.5, 0.6, 0.6], 46)],
    [T.ela2, C([FX - 0.9, 0.9, 4.0], [FX - 0.9, 0.8, 1.2], 40), C([FX - 0.9, 0.9, 4.0], [FX - 0.9, 0.8, 1.2], 40)]),
  // alone against the hunters; Joel runs to her
  alone: B("alone",
    [T.enfrenta, C([FX + 0.6, 1.4, 4.6], [FX + 0.3, 1.0, -1], 50), C([FX + 0.6, 1.4, 4.6], [FX + 0.3, 1.0, -1], 50), 0.08],
    [T.cacadores, C([FX + 0.3, 0.9, 3.4], [FX + 0.3, 0.8, 0.6], 40), C([FX + 0.3, 0.9, 3.4], [FX + 0.3, 0.8, 0.6], 40)],
    [T.corre, C([FX + 1.0, 1.4, 4.8], [FX + 0.8, 1.0, -0.5], 50), C([FX + 1.0, 1.4, 4.8], [FX + 0.8, 1.0, -0.5], 50), 0.08]),
  // spring: giraffes in an empty city
  giraffes: B("giraffes",
    [T.primavera, C([TX + 0.2, 0.9, 4.5], [TX, 2.2, -6], 52), C([TX + 0.2, 0.9, 4.5], [TX, 2.2, -6], 52)],
    [T.cidade, C([TX - 0.3, 1.0, -0.2], [TX, 2.4, -8], 52), C([TX - 0.3, 1.0, -0.2], [TX, 2.4, -8], 52)],
    [T.sorri0, C([TX - 0.5, 0.9, 3.4], [TX - 0.5, 0.8, 0.6], 40), C([TX - 0.5, 0.9, 3.4], [TX - 0.5, 0.8, 0.6], 40), 0.06]),
  // the hospital: for the cure, she has to die
  cure: B("cure",
    [T.hospital, C([LX, 1.4, 3.6], [LX + 0.6, 1.0, -1.2], 50), C([LX, 1.4, 3.6], [LX + 0.6, 1.0, -1.2], 50)],
    [T.fazer, C([LX - 0.9, 1.15, 2.2], [LX - 0.9, 1.05, -0.6], 38), C([LX - 0.9, 1.15, 2.2], [LX - 0.9, 1.05, -0.6], 38)],
    [T.morrer, C([LX + 0.4, 1.15, 3.2], [LX + 0.4, 1.05, 0.4], 38), C([LX + 0.4, 1.15, 3.2], [LX + 0.4, 1.05, 0.4], 38), 0.08]),
  // he does not let it happen: he carries her out
  joel: B("joel",
    [T.naodeixa, C([LX + 0.3, 1.2, 3.6], [LX + 0.2, 1.0, -0.5], 44), C([LX + 0.3, 1.2, 3.6], [LX + 0.2, 1.0, -0.5], 44), 0.08],
    [T.tira, C([LX + 0.25, 1.15, 3.6], [LX + 0.2, 1.0, 0.6], 40), C([LX + 0.25, 1.15, 3.6], [LX + 0.2, 1.0, 0.6], 40)]),
  // 2013: the two of them on the long road
  y2013: B("y2013",
    [T.tlou, C([TX + 1.5, 3.2, 5], [TX, 0.2, -1], 46), C([TX + 1.5, 3.2, 5], [TX, 0.2, -1], 46), 0.08],
    [T.ps3, C([TX - 1.2, 3.0, 4], [TX, 0.2, -2], 44), C([TX - 1.2, 3.0, 4], [TX, 0.2, -2], 44)]),
  // the fungus came from a nature documentary
  sales: B("sales",
    [T.vendeu, C([FX + 0.35, 0.9, 3.4], [FX + 0.3, 0.8, 0.6], 40), C([FX + 0.35, 0.9, 3.4], [FX + 0.3, 0.8, 0.6], 40)],
    [T.fungo2, C([FX + 0.58, 0.8, 1.5], [FX + 0.58, 0.76, 0.72], 30), C([FX + 0.58, 0.8, 1.5], [FX + 0.58, 0.76, 0.72], 30), 0.08],
    [T.natureza, C([FX + 0.35, 0.9, 3.4], [FX + 0.3, 0.8, 0.6], 40), C([FX + 0.35, 0.9, 3.4], [FX + 0.3, 0.8, 0.6], 40)]),
  // "is it true?" "I swear."
  swear: B("swear",
    [T.volta, C([TX, 1.2, 3.6], [TX, 0.95, 0.2], 46), C([TX, 1.2, 3.6], [TX, 0.95, 0.2], 46)],
    [T.pergunta, C([TX - 0.4, 0.9, 3.1], [TX - 0.4, 0.8, 0.3], 40), C([TX - 0.4, 0.9, 3.1], [TX - 0.4, 0.8, 0.3], 40)],
    [T.jura, C([TX + 0.5, 1.15, 3.0], [TX + 0.5, 1.05, 0.2], 38), C([TX + 0.5, 1.15, 3.0], [TX + 0.5, 1.05, 0.2], 38), 0.08],
    [T.que, C([TX + 0.8, 0.78, 1.3], [TX + 0.78, 0.66, 0.3], 36), C([TX + 0.8, 0.78, 1.3], [TX + 0.78, 0.66, 0.3], 36), 0.06]),
  // he walks off with his second daughter; the camera pulls back
  second: (f: number) => { const u = clamp01((f / FPS - T.perdeuf) / (T.qual - T.perdeuf)); return C([TX + 0.1, 1.4, 3.8 + 1.2 * u], [TX, 1.0, -3.5], 46); },
  // which game next?
  endq: M("endq", C([GX + 0.45, 1.2, 2.9], [GX + 0.3, 0.85, -1.2], 44), C([GX + 0.45, 1.2, 2.9], [GX + 0.3, 0.85, -1.2], 44)),
};
/** impact shakes (s) */
const KICKS = [SHOT_, IMMUNE, FIGHT, T.corre, DIE, SAVE];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  hook: "road", fungus: "road", sarah: "road", years: "factory", ellie: "factory", immune: "factory", tess: "corr", road: "road", winter: "village",
  alone: "village", giraffes: "road", cure: "trailer", joel: "trailer", y2013: "road", sales: "village", swear: "road", second: "road", endq: "game",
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
  sarah: { t: T.morre, to: P.escuro },                // she dies: the night goes dark
  cure: { t: T.morrer, to: [1.1, 0.7, 0.72] },        // "she has to die": it goes red
  giraffes: { t: T.sorri, to: [1.25, 1.05, 0.85] },   // she smiles again: it warms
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
  { f: 0, cInf: 4, focus: () => [TX + 0.28, 0.72, -3.0] },
  { f: S(T.fungo), cInf: 0 },
  { f: S(T.morre), cInf: 3, focus: () => [TX + 0.4, 1.0, -3.0] },
  { f: S(T.anos), cInf: 0 },
  { f: S(T.virou), cInf: 3, focus: () => [KX - 0.5, 1.0, 0.4] },
  { f: S(T.quarentena), cInf: 0 },
  { f: S(T.menina), cInf: 3, focus: () => [KX + 1.0, 0.8, 0.0] },
  { f: S(T.cura), cInf: 0 },
  { f: S(T.fica), cInf: 3, focus: () => [CX - 0.2, 1.0, -5.6] },
  { f: S(T.fugirem), cInf: 0 },
  { f: S(T.ela2), cInf: 3, focus: () => [FX - 0.9, 0.8, 1.2] },
  { f: S(T.enfrenta), cInf: 0 },
  { f: S(T.sorri0), cInf: 3, focus: () => [TX - 0.5, 0.8, 0.6] },
  { f: S(T.hospital), cInf: 0 },
  { f: S(T.fazer), cInf: 3, focus: () => [LX - 0.9, 1.0, -0.6] },
  { f: S(T.naodeixa), cInf: 0 },
  { f: S(T.fungo2), cInf: 4, focus: () => [FX + 0.58, 0.76, 0.72] },
  { f: S(T.natureza), cInf: 0 },
  { f: S(T.pergunta), cInf: 3, focus: () => [TX - 0.4, 0.8, 0.3] },
  { f: S(T.que), cInf: 4, focus: () => [TX + 0.78, 0.66, 0.3] },
  { f: S(T.perdeuf), cInf: 0 },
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

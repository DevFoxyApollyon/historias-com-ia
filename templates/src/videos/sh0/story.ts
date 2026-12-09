// "Ele salvou uma menina do fogo: a história de Silent Hill Origins" (2D characters in a 3D world, game-look outfits in the
// channel's round style). Timeline synced to the narration (audio/games/silent-hill-origins/, 92.5 s, Whisper words).
// Sets on x: the ritual hall (200), the burning house corridor (260), the sanatorium room (320), the kitchen (kit cozinha, 1000),
// the foggy town (kit cabanaNeve + houses, 1200), the game room (kit quartoGamer, 1600) and the night road with the truck (-400).
// Light keys: "day" = outdoors, "golden" = indoors. Per shot: tint (one palette per scene), dawn sky.
export const FPS = 30;
export const TOTAL = 2777; // 92.57 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/silent-hill-origins/palavras.json
export const T = {
  tirou: 0.74, fogo: 2.54, assim: 3.7, comecou: 4.08, travis: 5.96, corta: 6.7, cidade: 7.84, nevoa: 9.02, sh: 9.72,
  menina: 11.06, desvia: 12.98, segue: 14.42, casa: 15.52, dentro: 16.86, acha: 17.4, queimada: 19.06, alessa: 19.98,
  tira: 20.9, desmaia: 22.3, acorda: 23.34, vazia: 24.28, monstros: 25.38, seita: 26.98, queimado: 28.14, ritual: 29.32,
  queriam: 30.46, deus: 31.56, quer: 32.94, sobreviveu: 34.12, mostra: 35.34, esquecido: 36.36, crianca: 38.04, mae: 39.3,
  internada: 40.72, sanatorio: 41.54, pai: 43.28, culpa: 44.06, vida: 45.34, enfrenta: 46.7, monstro: 48.34,
  caminho: 49.74, junta: 50.48, piramide: 51.38, flauros: 52.5, objeto: 53.48, prende: 54.18, hora: 55.18, prende2: 56.64,
  dentro2: 57.82, divide: 58.82, alma: 59.66, bebe: 60.64, espirito: 61.54, leva: 62.36, fora: 63.04, embora: 64.44,
  caminhao: 65.5, origins: 66.44, saiu: 67.6, psp: 68.8, ps2: 69.76, roteiro: 71.74, semana: 72.8, jogo: 73.92, meses: 75.28,
  aquele: 76.72, adotado: 77.42, harry: 78.24, esposa: 78.98, chamam: 80.02, cheryl: 81.02, atras: 81.8, comeca: 82.78,
  primeiro: 83.34, entrou: 84.42, salvar: 85.98, deixou: 87.52, tudo: 88.38, qual: 89.98, depois: 90.8,
};
export const SWERVE = T.desvia;           // the girl in the headlights: he swerves
export const FOUND = T.alessa;            // he finds Alessa
export const FIGHT = T.enfrenta;          // the two monsters
export const JOIN = T.flauros;            // the pieces become the Flauros
export const SEAL = T.prende2 + 0.2;      // the demon goes into the Flauros
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, SHOOT = 999, FAKE = 999, BLAST = BOOM, SHOT = SHOOT, CRASH = 999, KILL = SEAL, CUT = SHOOT;
export const ENTER = 999, PUSH = 999, GONE = 999, REVEAL = 999, SHATTER = 999, WIN = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "hook" | "drive" | "girl" | "fire" | "faint" | "town" | "cult" | "memory" | "mother" | "father" | "both" | "flauros"
  | "ritual" | "baby" | "leave" | "facts" | "week" | "cheryl" | "end" | "endq";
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
  ["hook", 0, T.travis, "golden", true, P.teatro_vermelho],
  ["drive", T.travis, T.menina, "day", false, P.noite_azul],
  ["girl", T.menina, T.segue, "day", false, P.carro_noite],
  ["fire", T.segue, T.tira, "golden", true, P.teatro_vermelho],
  ["faint", T.tira, T.acorda, "golden", true, P.neon_roxo],
  ["town", T.acorda, T.seita, "day", false, P.neve_lilas],
  ["cult", T.seita, T.quer, "golden", true, P.neon_roxo],
  ["memory", T.quer, T.crianca, "day", false, P.noite_azul],
  ["mother", T.crianca, T.pai, "golden", true, P.piscina_ciano],
  ["father", T.pai, T.enfrenta, "golden", true, P.carro_noite],
  ["both", T.enfrenta, T.caminho, "golden", true, P.teatro_vermelho],
  ["flauros", T.caminho, T.hora, "day", false, P.tarde_dourada],
  ["ritual", T.hora, T.divide, "golden", true, P.teatro_vermelho],
  ["baby", T.divide, T.espirito, "golden", true, P.neon_roxo],
  ["leave", T.espirito, T.origins, "day", false, P.amanhecer_rosa, true],
  ["facts", T.origins, T.roteiro, "day", false, P.neve_lilas],
  ["week", T.roteiro, T.aquele, "golden", true, P.cozinha_creme],
  ["cheryl", T.aquele, T.entrou, "golden", true, P.tarde_dourada],
  ["end", T.entrou, T.qual, "day", false, P.amanhecer_rosa, true],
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
export const SUBT = [0.05, 0.74, 1.6, 3.42, 4.08, 5.96, 6.7, 7.46, 8.16, 9.72, 11.06, 11.84, 12.98, 14.42, 15.14, 16.86, 17.4, 19.06, 19.98,
  20.9, 22.3, 23.34, 24.28, 25.38, 26.98, 28.14, 29.32, 30.46, 30.96, 31.56, 32.94, 34.12, 35.34, 36.36, 38.04, 39.3, 40.72, 41.54, 43.28,
  44.06, 45.34, 46.7, 48.34, 49.74, 50.48, 51.38, 52.5, 53.48, 54.18, 55.18, 56.64, 57.82, 58.82, 59.66, 60.64, 61.54, 62.36, 63.04, 64.44,
  65.5, 66.44, 67.6, 68.8, 69.76, 71.74, 72.8, 73.92, 75.28, 76.72, 77.42, 78.24, 78.98, 80.02, 81.02, 81.8, 82.78, 83.34, 84.42, 85.98,
  87.52, 88.38, 89.98, 90.8];
export const rainAt = (_f: number) => false;

const FLASHES: [number, number][] = [[S(SWERVE), 0.6], [S(FOUND), 0.45], [S(JOIN), 0.5], [S(SEAL), 0.9]];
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
export const truckAt = (f: number): { pos: V3; yaw: number; vis: boolean } => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c === "drive") return t < T.cidade - 0.38 ? { pos: [TX, 0, -30 + 22 * smooth((t - T.travis) / 1.5)], yaw: 0, vis: true } : { pos: TRUCK_REST, yaw: 0, vis: true };
  if (c === "girl") { const k = clamp01((t - SWERVE) / 0.9); return { pos: [TX + 1.6 * smooth(k), 0, -8 + 2.2 * easeOut(k)], yaw: 0.5 * Math.sin(Math.PI * k) * (1 - 0.4 * k), vis: true }; }
  if (c === "leave") return t < T.embora ? { pos: [0, -80, 0], yaw: 0, vis: false } : { pos: [TX, 0, -20 - 9 * Math.max(0, t - T.embora - 0.3) ** 1.3], yaw: Math.PI, vis: true };
  if (c === "facts") return { pos: [TX, 0, -30 - 9 * (t - T.origins)], yaw: Math.PI, vis: true };
  if (c === "end") return t < T.deixou ? { pos: TRUCK_REST, yaw: Math.PI, vis: true } : { pos: [TX, 0, -8 - 8 * Math.max(0, t - T.deixou - 0.2) ** 1.3], yaw: Math.PI, vis: true };
  return { pos: [0, -80, 0], yaw: 0, vis: false };
};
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
  // the burning house: Travis carries a girl out of the fire
  hook: B("hook",
    [0, C([CX + 0.25, 1.3, 0.4], [CX + 0.1, 1.0, -3.2], 46), C([CX + 0.25, 1.3, 0.4], [CX + 0.1, 1.0, -3.2], 46)],
    [T.assim, C([CX + 0.1, 1.15, -0.2], [CX + 0.1, 1.05, -2.9], 38), C([CX + 0.1, 1.15, -0.2], [CX + 0.1, 1.05, -2.9], 38), 0.08]),
  // the truck on the night road; Travis through the windshield
  drive: B("drive",
    [T.travis, C([TX + 3.6, 1.7, 5.0], [TX, 1.5, -10], 46), C([TX + 3.6, 1.7, 5.0], [TX, 1.5, -10], 46)],
    [T.cidade, C([TX - 0.45, 2.0, -3.6], [TX - 0.45, 1.95, -7.4], 38), C([TX - 0.45, 2.0, -3.6], [TX - 0.45, 1.95, -7.4], 38)],
    [T.sh, C([TX + 2.4, 2.2, 2.0], [TX, 1.4, -14], 50), C([TX + 2.4, 2.2, 2.0], [TX, 1.4, -14], 50)]),
  // a girl in the headlights, seen from the cab; he swerves
  girl: B("girl",
    [T.menina, C([TX - 0.35, 2.15, -6.9], [TX, 1.0, -0.5], 40), C([TX - 0.35, 2.15, -6.9], [TX, 1.0, -0.5], 40), 0.08],
    [T.desvia, C([TX + 4.6, 1.3, 1.8], [TX + 0.6, 1.2, -6.5], 48), C([TX + 4.6, 1.3, 1.8], [TX + 0.6, 1.2, -6.5], 48), 0.08]),
  // he follows her into a burning house and finds Alessa
  fire: B("fire",
    [T.segue, C([CX + 0.7, 1.35, 0.7], [CX - 0.1, 1.0, -4.5], 48), C([CX + 0.7, 1.35, 0.7], [CX - 0.1, 1.0, -4.5], 48)],
    [T.acha, C([CX - 0.45, 1.2, -1.4], [CX - 0.35, 0.3, -4.2], 42), C([CX - 0.45, 1.2, -1.4], [CX - 0.35, 0.3, -4.2], 42)],
    [T.queimada, C([CX + 0.75, 1.15, 0.6], [CX + 0.75, 1.05, -2.2], 38), C([CX + 0.75, 1.15, 0.6], [CX + 0.75, 1.05, -2.2], 38), 0.08],
    [T.alessa, C([CX - 0.4, 1.0, -1.6], [CX - 0.35, 0.35, -4.2], 40), C([CX - 0.4, 1.0, -1.6], [CX - 0.35, 0.35, -4.2], 40), 0.06]),
  // he carries her out and passes out
  faint: B("faint",
    [T.tira, C([CX + 0.3, 1.2, 0.0], [CX + 0.1, 1.0, -3.0], 42), C([CX + 0.3, 1.2, 0.0], [CX + 0.1, 1.0, -3.0], 42)],
    [T.desmaia, C([CX + 0.7, 2.3, -0.5], [CX - 0.1, 0.15, -3.0], 46), C([CX + 0.7, 2.3, -0.5], [CX - 0.1, 0.15, -3.0], 46), 0.08]),
  // he wakes in an empty town full of fog and monsters
  town: B("town",
    [T.acorda, C([FX + 0.35, 1.15, 3.4], [FX + 0.35, 0.65, 0.6], 40), C([FX + 0.35, 1.15, 3.4], [FX + 0.35, 0.65, 0.6], 40)],
    [T.vazia, C([FX + 0.9, 1.6, 5.4], [FX + 0.2, 1.1, -2.5], 54), C([FX + 0.9, 1.6, 5.4], [FX + 0.2, 1.1, -2.5], 54)],
    [T.monstros, C([FX + 0.7, 1.3, 4.6], [FX + 0.6, 1.3, -2.2], 50), C([FX + 0.7, 1.3, 4.6], [FX + 0.6, 1.3, -2.2], 50), 0.08]),
  // the cult around Alessa on the altar
  cult: B("cult",
    [T.seita, C([HX + 0.2, 1.7, 2.6], [HX - 0.1, 1.1, -3.4], 48), C([HX + 0.2, 1.7, 2.6], [HX - 0.1, 1.1, -3.4], 48)],
    [T.queimado, C([HX + 0.4, 1.4, -0.9], [HX - 0.1, 0.8, -3.3], 40), C([HX + 0.4, 1.4, -0.9], [HX - 0.1, 0.8, -3.3], 40)],
    [T.queriam, C([HX - 1.35, 1.15, -1.2], [HX - 1.5, 1.05, -3.9], 38), C([HX - 1.35, 1.15, -1.2], [HX - 1.5, 1.05, -3.9], 38), 0.08],
    [T.deus, C([HX + 1.15, 1.15, -1.2], [HX + 1.3, 1.05, -3.9], 38), C([HX + 1.15, 1.15, -1.2], [HX + 1.3, 1.05, -3.9], 38), 0.06]),
  // he only wants to know if she lived; the town shows him what he forgot
  memory: B("memory",
    [T.quer, C([FX + 0.35, 1.15, 3.4], [FX + 0.3, 1.05, 0.6], 38), C([FX + 0.35, 1.15, 3.4], [FX + 0.3, 1.05, 0.6], 38)],
    [T.mostra, C([FX + 1.0, 1.35, 4.0], [FX + 0.3, 1.0, 0.6], 44), C([FX + 1.0, 1.35, 4.0], [FX + 0.3, 1.0, 0.6], 44), 0.08],
    [T.esquecido, C([FX + 0.3, 1.1, 3.0], [FX + 0.3, 1.05, 0.6], 38), C([FX + 0.3, 1.1, 3.0], [FX + 0.3, 1.05, 0.6], 38)]),
  // little Travis and his mother's shadow; the sanatorium
  mother: B("mother",
    [T.crianca, C([LX - 0.1, 1.3, 3.6], [LX + 0.1, 1.0, -0.4], 46), C([LX - 0.1, 1.3, 3.6], [LX + 0.1, 1.0, -0.4], 46)],
    [T.mae, C([LX - 0.3, 0.9, 3.3], [LX - 0.3, 0.8, 0.4], 40), C([LX - 0.3, 0.9, 3.3], [LX - 0.3, 0.8, 0.4], 40), 0.08],
    [T.internada, C([LX, 1.4, 3.6], [LX + 0.15, 1.0, -1.2], 50), C([LX, 1.4, 3.6], [LX + 0.15, 1.0, -1.2], 50)]),
  // the father: an empty chair, and Travis grown up
  father: B("father",
    [T.pai, C([QX - 0.3, 0.95, 1.5], [QX - 0.5, 0.55, -0.9], 40), C([QX - 0.3, 0.95, 1.5], [QX - 0.5, 0.55, -0.9], 40)],
    [T.culpa, C([QX + 0.45, 1.15, 2.4], [QX + 0.45, 1.05, -0.4], 38), C([QX + 0.45, 1.15, 2.4], [QX + 0.45, 1.05, -0.4], 38)],
    [T.vida, C([QX + 0.1, 1.3, 3.0], [QX, 0.9, -0.6], 44), C([QX + 0.1, 1.3, 3.0], [QX, 0.9, -0.6], 44)]),
  // he faces both, as monsters
  both: B("both",
    [T.enfrenta, C([LX, 1.4, 3.6], [LX, 1.1, -0.6], 52), C([LX, 1.4, 3.6], [LX, 1.1, -0.6], 52), 0.08],
    [T.monstro, C([LX + 0.3, 0.6, 3.0], [LX, 1.3, -0.6], 48), C([LX + 0.3, 0.6, 3.0], [LX, 1.3, -0.6], 48), 0.06]),
  // the pieces of a pyramid: the Flauros
  flauros: B("flauros",
    [T.caminho, C([FX + 0.6, 1.3, 3.8], [FX + 0.3, 1.0, 0.6], 44), C([FX + 0.6, 1.3, 3.8], [FX + 0.3, 1.0, 0.6], 44)],
    [T.piramide, C([FX + 0.9, 1.1, 3.6], [FX + 0.55, 0.88, 0.6], 38), C([FX + 0.9, 1.1, 3.6], [FX + 0.55, 0.88, 0.6], 38), 0.08],
    [T.objeto, C([FX + 0.35, 1.15, 3.3], [FX + 0.3, 1.05, 0.6], 38), C([FX + 0.35, 1.15, 3.3], [FX + 0.3, 1.05, 0.6], 38)]),
  // the ritual: he traps the demon in the Flauros
  ritual: B("ritual",
    [T.hora, C([HX + 1.7, 1.5, 3.0], [HX, 1.7, -3.5], 52), C([HX + 1.7, 1.5, 3.0], [HX, 1.7, -3.5], 52)],
    [T.prende2, C([HX + 2.2, 1.6, 3.6], [HX + 0.3, 1.8, -3.0], 54), C([HX + 2.2, 1.6, 3.6], [HX + 0.3, 1.8, -3.0], 54), 0.08],
    [T.dentro2, C([HX + 1.0, 1.15, 2.1], [HX + 0.9, 1.05, -0.6], 38), C([HX + 1.0, 1.15, 2.1], [HX + 0.9, 1.05, -0.6], 38)]),
  // Alessa's spirit holds a baby: half of her soul
  baby: B("baby",
    [T.divide, C([HX + 0.1, 0.95, 1.4], [HX + 0.1, 0.85, -1.6], 40), C([HX + 0.1, 0.95, 1.4], [HX + 0.1, 0.85, -1.6], 40)],
    [T.bebe, C([HX + 0.12, 0.85, 1.3], [HX + 0.12, 0.72, -1.5], 40), C([HX + 0.12, 0.85, 1.3], [HX + 0.12, 0.72, -1.5], 40), 0.06]),
  // dawn on the road: the spirit takes the baby away; Travis drives off
  leave: B("leave",
    [T.espirito, C([TX + 3.0, 1.0, 1.2], [TX + 3.1, 0.85, -2.2], 40), C([TX + 3.0, 1.0, 1.2], [TX + 3.1, 0.85, -2.2], 40)],
    [T.fora, C([TX + 3.4, 1.5, 3.0], [TX + 3.1, 0.9, -4.5], 46), C([TX + 3.4, 1.5, 3.0], [TX + 3.1, 0.9, -4.5], 46)],
    [T.embora, C([TX + 2.6, 1.8, 4.0], [TX, 1.4, -14], 48), C([TX + 2.6, 1.8, 4.0], [TX, 1.4, -14], 48)]),
  // 2007: the road through the fog from above
  facts: B("facts",
    [T.origins, C([TX + 16, 22, 18], [TX, 0, -40], 46), C([TX + 16, 22, 18], [TX, 0, -40], 46), 0.08],
    [T.ps2, C([TX - 12, 16, 4], [TX, 2, -70], 44), C([TX - 12, 16, 4], [TX, 2, -70], 44)]),
  // the script remade in one week: pages flying
  week: B("week",
    [T.roteiro, C([GX + 0.45, 1.35, 2.5], [GX + 0.3, 1.05, -1.2], 46), C([GX + 0.45, 1.35, 2.5], [GX + 0.3, 1.05, -1.2], 46)],
    [T.jogo, C([GX + 0.3, 1.15, 1.6], [GX + 0.25, 1.05, -1.2], 38), C([GX + 0.3, 1.15, 1.6], [GX + 0.25, 1.05, -1.2], 38), 0.06]),
  // the baby with Harry and his wife: Cheryl
  cheryl: B("cheryl",
    [T.aquele, C([QX + 0.9, 1.5, 3.6], [QX, 1.05, -0.5], 46), C([QX + 0.9, 1.5, 3.6], [QX, 1.05, -0.5], 46)],
    [T.harry, C([QX - 0.4, 1.15, 2.3], [QX - 0.4, 1.05, -0.5], 38), C([QX - 0.4, 1.15, 2.3], [QX - 0.4, 1.05, -0.5], 38)],
    [T.chamam, C([QX + 0.5, 1.0, 2.2], [QX + 0.5, 0.82, -0.4], 40), C([QX + 0.5, 1.0, 2.2], [QX + 0.5, 0.82, -0.4], 40), 0.08],
    [T.atras, C([QX + 0.7, 1.45, 3.4], [QX, 1.0, -0.5], 46), C([QX + 0.7, 1.45, 3.4], [QX, 1.0, -0.5], 46)]),
  // he goes in to save a girl; he leaves the beginning of everything behind
  end: B("end",
    [T.entrou, C([TX + 3.0, 2.0, -8.6], [TX + 0.45, 1.95, -8.6], 38), C([TX + 3.0, 2.0, -8.6], [TX + 0.45, 1.95, -8.6], 38)],
    [T.deixou, C([TX + 1.8, 2.0, 12.0], [TX, 1.5, -16], 46), C([TX + 1.8, 2.0, 12.0], [TX, 1.5, -16], 46)]),
  // which Silent Hill next?
  endq: M("endq", C([GX + 0.45, 1.35, 2.5], [GX + 0.3, 1.05, -1.2], 46), C([GX + 0.45, 1.35, 2.2], [GX + 0.3, 1.05, -1.2], 44)),
};
/** impact shakes (s) */
const KICKS = [SWERVE, FOUND, T.monstros, FIGHT, JOIN, SEAL];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  hook: "corr", drive: "road", girl: "road", fire: "corr", faint: "corr", town: "village", cult: "hall", memory: "village", mother: "trailer",
  father: "kitchen", both: "trailer", flauros: "village", ritual: "hall", baby: "hall", leave: "road", facts: "road", week: "game", cheryl: "kitchen",
  end: "road", endq: "game",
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
  memory: { t: T.mostra, to: P.escuro },              // the town shows him what he forgot: it goes dark
  baby: { t: T.alma, to: [1.25, 1.05, 0.85] },        // half of her soul: it warms
  cheryl: { t: T.cheryl, to: [1.2, 1.0, 0.9] },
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
  { f: 0, cInf: 0 },
  { f: S(T.assim), cInf: 3, focus: () => [CX + 0.1, 1.0, -2.9] },
  { f: S(T.travis), cInf: 0 },
  { f: S(T.queimada), cInf: 3, focus: () => [CX + 0.45, 1.0, -2.6] },
  { f: S(T.alessa), cInf: 0 },
  { f: S(T.acorda), cInf: 3, focus: () => [FX + 0.3, 1.0, 0.6] },
  { f: S(T.vazia), cInf: 0 },
  { f: S(T.queriam), cInf: 3, focus: () => [HX - 1.5, 1.0, -3.9] },
  { f: S(T.deus), cInf: 3, focus: () => [HX + 1.3, 1.0, -3.9] },
  { f: S(T.quer), cInf: 3, focus: () => [FX + 0.3, 1.0, 0.6] },
  { f: S(T.crianca), cInf: 0 },
  { f: S(T.culpa), cInf: 3, focus: () => [QX + 0.45, 1.0, -0.4] },
  { f: S(T.vida), cInf: 0 },
  { f: S(T.objeto), cInf: 3, focus: () => [FX + 0.3, 1.0, 0.6] },
  { f: S(T.hora), cInf: 0 },
  { f: S(T.dentro2), cInf: 3, focus: () => [HX + 0.9, 1.0, -0.6] },
  { f: S(T.divide), cInf: 3, focus: () => [HX + 0.1, 0.8, -1.6] },
  { f: S(T.espirito), cInf: 0 },
  { f: S(T.jogo), cInf: 3, focus: () => [GX + 0.25, 1.0, -1.2] },
  { f: S(T.aquele), cInf: 0 },
  { f: S(T.harry), cInf: 3, focus: () => [QX - 0.4, 1.0, -0.5] },
  { f: S(T.atras), cInf: 0 },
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

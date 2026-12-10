// "Ela ia perdoar, mas já era tarde demais: a história de The Last of Us Part II" (2D characters in a 3D world, game-look outfits
// in the channel's round style). Timeline synced to the narration (audio/games/the-last-of-us-2/, 81.0 s, Whisper words).
// Sets: the outpost corridor (260), the hospital room (320), the Seattle shelter (800), the empty house (kit cozinha, 1000), Jackson in the
// snow (kit cabanaNeve, 1200), the beach (kit praia, 1400), the game room (1600), the road (-400), rainy Seattle (kit ruaChuva, -800)
// and the farm (kit campoPorDoSol, -1600).
export const FPS = 30;
export const TOTAL = 2433; // 81.1 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/the-last-of-us-2/palavras.json
export const T = {
  vazia: 1.7, dona: 2.68, tocar: 4.2, quatro: 5.08, hospital: 6.02, ellie: 7.12, neve: 8.1, mas: 9.82, mentira: 10.86, quase: 11.36,
  umdia: 13.8, estranha: 15.14, infectados: 15.78, nome: 17.04, abby: 17.92, filha: 18.74, cirurgiao: 19.52, matou: 20.18, salvar: 21.14, vingar: 22.52,
  chega: 24.1, ver: 25.0, morrer: 25.86, larga: 26.92, atras: 27.86, dina: 28.92, namorada: 29.78, seattle: 31.0, guerra: 31.52, seita: 32.48,
  meio: 34.4, conta: 35.44, gravida: 36.04, mata: 37.36, perde: 38.36, fim: 39.38, poupa: 40.38, meses: 41.92, fazenda: 42.92, bebe: 44.7,
  dorme: 46.32, pede: 47.68, ficar: 48.36, vai: 49.52, mar: 50.98, maos: 51.64, lembra: 52.72, solta: 54.56, tlou: 55.46, saiu: 56.64, ps4: 58.04,
  vendeu: 59.48, milhoes: 60.24, semana: 61.72, volta: 63.42, vaziah: 65.04, tenta: 66.6, violao: 67.36, dedos: 68.56, luta: 69.78, noite: 70.58,
  comele: 71.86, disse: 72.62, quero: 73.64, perdoar: 74.4, ia: 75.56, soque: 76.88, tarde: 77.5, qual: 78.18, comenta: 80.2,
};
export const DEATH = T.morrer;            // she sees Joel die
export const SPARE = T.poupa;             // Abby spares her
export const LEAVE = T.vai;               // she leaves Dina
export const LETGO = T.solta;             // she lets Abby go
export const LATE = T.tarde;              // "too late"
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, SHOOT = 999, FAKE = 999, BLAST = BOOM, SHOT = SHOOT, CRASH = 999, KILL = 999, CUT = SHOOT;
export const ENTER = 999, PUSH = 999, GONE = 999, REVEAL = 999, SHATTER = 999, WIN = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "guitar" | "years" | "lie" | "abby" | "father" | "joel" | "revenge" | "seattle" | "dina" | "spared" | "farm" | "stay"
  | "sea" | "y2020" | "sales" | "home" | "forgive" | "late" | "endq";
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
  ["guitar", 0, T.quatro, "golden", true, P.neve_lilas],
  ["years", T.quatro, T.mas, "day", false, P.noite_azul],
  ["lie", T.mas, T.umdia, "golden", true, P.piscina_ciano],
  ["abby", T.umdia, T.filha, "day", false, P.carro_noite],
  ["father", T.filha, T.chega, "golden", true, P.teatro_vermelho],
  ["joel", T.chega, T.larga, "golden", true, P.escuro],
  ["revenge", T.larga, T.seattle, "day", false, P.tarde_dourada, true],
  ["seattle", T.seattle, T.meio, "day", false, P.neon_roxo],
  ["dina", T.meio, T.mata, "golden", true, P.cozinha_creme],
  ["spared", T.mata, T.meses, "golden", true, P.teatro_vermelho],
  ["farm", T.meses, T.dorme, "day", false, P.amanhecer_rosa, true],
  ["stay", T.dorme, T.mar, "day", false, P.tarde_dourada, true],
  ["sea", T.mar, T.tlou, "day", false, P.amanhecer_rosa, true],
  ["y2020", T.tlou, T.vendeu, "day", false, P.cozinha_creme, true],
  ["sales", T.vendeu, T.volta, "golden", true, P.tarde_dourada],
  ["home", T.volta, T.noite, "golden", true, P.neve_lilas],
  ["forgive", T.noite, T.ia, "day", false, P.noite_azul],
  ["late", T.ia, T.qual, "day", false, P.amanhecer_rosa, true],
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
export const SUBT = [0.05,1.22,2.68,3.32,5.08,6.02,7.12,8.1,9.82,10.86,11.36,12.78,13.8,15.14,15.78,17.04,18.74,19.52,20.18,21.14,22.52,24.1,25.0,26.92,27.86,
  28.92,29.78,31.0,31.52,32.48,34.4,35.44,36.04,37.36,38.36,39.38,40.38,41.92,42.92,44.26,44.7,46.32,47.68,48.36,49.52,50.98,51.64,52.72,54.56,55.46,56.64,
  58.04,59.48,60.24,61.72,63.42,65.04,66.6,67.36,68.56,69.78,70.58,71.86,72.62,73.64,74.4,75.56,76.88,77.5,78.18,80.2];
export const rainAt = (_f: number) => false;

const FLASHES: [number, number][] = [[S(DEATH), 0.7], [S(SPARE), 0.4], [S(LETGO), 0.5], [S(T.quero), 0.35]];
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
  // the guitar leaning in the empty house
  guitar: B("guitar",
    [0, C([QX - 1.25, 0.75, 0.5], [QX - 1.55, 0.6, -1.3], 40), C([QX - 1.25, 0.75, 0.5], [QX - 1.55, 0.6, -1.3], 40)],
    [T.dona, C([QX + 1.2, 1.5, 4.0], [QX - 0.8, 0.9, -1.4], 48), C([QX + 1.2, 1.5, 4.0], [QX - 0.8, 0.9, -1.4], 48), 0.06]),
  // four years later: Jackson in the snow, she and Joel apart
  years: B("years",
    [T.quatro, C([FX + 0.2, 1.5, 4.8], [FX, 1.0, 0.0], 48), C([FX + 0.2, 1.5, 4.8], [FX, 1.0, 0.0], 48)],
    [T.ellie, C([FX - 0.7, 1.15, 3.0], [FX - 0.7, 1.05, 0.4], 44), C([FX - 0.7, 1.15, 3.0], [FX - 0.7, 1.05, 0.4], 44), 0.06]),
  // flashback: she learned the truth at the hospital
  lie: B("lie",
    [T.mas, C([LX + 0.4, 1.4, 3.8], [LX + 0.6, 1.0, -1.0], 48), C([LX + 0.4, 1.4, 3.8], [LX + 0.6, 1.0, -1.0], 48)],
    [T.mentira, C([LX + 0.3, 1.15, 2.8], [LX + 0.3, 1.05, 0.2], 44), C([LX + 0.3, 1.15, 2.8], [LX + 0.3, 1.05, 0.2], 44), 0.08]),
  // Joel saves a stranger from the infected
  abby: B("abby",
    [T.umdia, C([FX + 0.6, 1.4, 4.8], [FX + 0.3, 1.0, -1], 50), C([FX + 0.6, 1.4, 4.8], [FX + 0.3, 1.0, -1], 50), 0.06],
    [T.nome, C([FX + 0.3, 1.15, 3.2], [FX + 0.3, 1.05, 0.6], 44), C([FX + 0.3, 1.15, 3.2], [FX + 0.3, 1.05, 0.6], 44), 0.08]),
  // she is the surgeon's daughter
  father: B("father",
    [T.filha, C([CX - 0.1, 1.2, -0.9], [CX - 0.1, 1.05, -3.6], 40), C([CX - 0.1, 1.2, -0.9], [CX - 0.1, 1.05, -3.6], 40)],
    [T.vingar, C([CX - 0.1, 1.12, -1.4], [CX - 0.1, 1.05, -3.6], 44), C([CX - 0.1, 1.12, -1.4], [CX - 0.1, 1.05, -3.6], 44), 0.08]),
  // Ellie arrives only to see Joel die
  joel: B("joel",
    [T.chega, C([CX + 0.2, 1.3, 1.0], [CX, 1.0, -4], 48), C([CX + 0.2, 1.3, 1.0], [CX, 1.0, -4], 48)],
    [T.morrer, C([CX + 0.2, 1.12, 0.6], [CX + 0.2, 1.05, -1.8], 44), C([CX + 0.2, 1.12, 0.6], [CX + 0.2, 1.05, -1.8], 44), 0.08]),
  // she goes after Abby with Dina
  revenge: B("revenge",
    [T.larga, C([TX + 1.6, 1.4, 4.5], [TX, 1.0, -1], 46), C([TX + 1.6, 1.4, 4.5], [TX, 1.0, -1], 46)],
    [T.dina, C([TX - 0.6, 1.15, 1.5], [TX - 0.6, 1.05, -1.0], 44), C([TX - 0.6, 1.15, 1.5], [TX - 0.6, 1.05, -1.0], 44), 0.06]),
  // Seattle at war, in the rain
  seattle: B("seattle",
    [T.seattle, C([IX + 0.3, 1.4, 7], [IX, 2.2, -12], 48), C([IX + 0.3, 1.4, 7], [IX, 2.2, -12], 48)],
    [T.guerra, C([IX - 0.6, 1.2, 3.6], [IX - 0.6, 1.05, 0.6], 40), C([IX - 0.6, 1.2, 3.6], [IX - 0.6, 1.05, 0.6], 40), 0.06]),
  // Dina is pregnant
  dina: B("dina",
    [T.meio, C([KX, 1.3, 3.6], [KX, 1.0, 0.3], 46), C([KX, 1.3, 3.6], [KX, 1.0, 0.3], 46)],
    [T.gravida, C([KX - 0.5, 1.15, 3.0], [KX - 0.5, 1.05, 0.4], 44), C([KX - 0.5, 1.15, 3.0], [KX - 0.5, 1.05, 0.4], 44), 0.08]),
  // she kills, gets lost, and Abby spares her
  spared: B("spared",
    [T.mata, C([KX + 0.4, 1.4, 4.0], [KX + 0.3, 0.8, 0.0], 46), C([KX + 0.4, 1.4, 4.0], [KX + 0.3, 0.8, 0.0], 46)],
    [T.fim, C([KX + 1.0, 0.55, 3.4], [KX + 1.0, 1.1, 0.0], 46), C([KX + 1.0, 0.55, 3.4], [KX + 1.0, 1.1, 0.0], 46), 0.08]),
  // the farm, Dina and a baby
  farm: B("farm",
    [T.meses, C([VX + 0.3, 1.2, 6], [VX, 1.8, -12], 50), C([VX + 0.3, 1.2, 6], [VX, 1.8, -12], 50)],
    [T.fazenda, C([VX + 0.1, 1.7, 4.2], [VX + 0.1, 0.9, 0.0], 44), C([VX + 0.1, 1.7, 4.2], [VX + 0.1, 0.9, 0.0], 44)],
    [T.bebe, C([VX - 0.5, 1.15, 2.8], [VX - 0.5, 1.05, 0.2], 44), C([VX - 0.5, 1.15, 2.8], [VX - 0.5, 1.05, 0.2], 44), 0.06]),
  // Dina asks her to stay; she goes anyway
  stay: B("stay",
    [T.dorme, C([VX + 0.6, 1.15, 2.7], [VX + 0.6, 1.05, 0.0], 44), C([VX + 0.6, 1.15, 2.7], [VX + 0.6, 1.05, 0.0], 44), 0.06],
    [T.pede, C([VX - 0.5, 1.15, 2.8], [VX - 0.5, 1.05, 0.2], 44), C([VX - 0.5, 1.15, 2.8], [VX - 0.5, 1.05, 0.2], 44)],
    [T.vai, C([VX + 0.1, 2.1, 4.4], [VX + 0.3, 0.7, -2.5], 46), C([VX + 0.1, 2.1, 4.4], [VX + 0.3, 0.7, -2.5], 46)]),
  // the sea: Abby in her hands, she remembers Joel, and lets go
  sea: B("sea",
    [T.mar, C([WX + 1.5, 1.4, 7], [WX + 0.5, 1.0, -1], 46), C([WX + 1.5, 1.4, 7], [WX + 0.5, 1.0, -1], 46)],
    [T.maos, C([WX + 0.2, 1.12, 2.9], [WX + 0.2, 1.05, 0.3], 44), C([WX + 0.2, 1.12, 2.9], [WX + 0.2, 1.05, 0.3], 44), 0.06],
    [T.lembra, C([WX + 1.8, 1.4, 3.6], [WX + 1.8, 1.2, -1.0], 44), C([WX + 1.8, 1.4, 3.6], [WX + 1.8, 1.2, -1.0], 44), 0.06],
    [T.solta, C([WX + 0.2, 1.12, 2.6], [WX + 0.2, 1.05, 0.3], 44), C([WX + 0.2, 1.12, 2.6], [WX + 0.2, 1.05, 0.3], 44), 0.08]),
  // 2020: she walks the long road alone
  y2020: B("y2020",
    [T.tlou, C([TX + 1.5, 3.2, 5], [TX, 0.2, -1], 46), C([TX + 1.5, 3.2, 5], [TX, 0.2, -1], 46), 0.08],
    [T.ps4, C([TX - 1.2, 3.0, 4], [TX, 0.2, -2], 44), C([TX - 1.2, 3.0, 4], [TX, 0.2, -2], 44)]),
  // four million in a weekend
  sales: B("sales",
    [T.vendeu, C([GX + 0.3, 1.2, 2.9], [GX + 0.3, 0.95, -1.2], 44), C([GX + 0.3, 1.2, 2.9], [GX + 0.3, 0.95, -1.2], 44)],
    [T.semana, C([GX + 0.3, 1.12, 1.2], [GX + 0.3, 1.05, -1.2], 44), C([GX + 0.3, 1.12, 1.2], [GX + 0.3, 1.05, -1.2], 44), 0.06]),
  // home: empty; the guitar; two fingers lost
  home: B("home",
    [T.volta, C([QX + 1.2, 1.5, 4.0], [QX - 0.6, 0.9, -1.0], 48), C([QX + 1.2, 1.5, 4.0], [QX - 0.6, 0.9, -1.0], 48)],
    [T.tenta, C([QX - 0.4, 1.12, 2.0], [QX - 0.4, 1.05, -0.5], 44), C([QX - 0.4, 1.12, 2.0], [QX - 0.4, 1.05, -0.5], 44), 0.06],
    [T.dedos, C([QX - 0.15, 0.85, 0.4], [QX - 0.15, 0.72, -0.4], 36), C([QX - 0.15, 0.85, 0.4], [QX - 0.15, 0.72, -0.4], 36), 0.06]),
  // the last night with him, on the porch: "I want to try to forgive you"
  forgive: B("forgive",
    [T.noite, C([FX + 0.1, 1.4, 4.6], [FX, 1.0, 0.2], 46), C([FX + 0.1, 1.4, 4.6], [FX, 1.0, 0.2], 46)],
    [T.disse, C([FX - 0.5, 1.12, 2.9], [FX - 0.5, 1.05, 0.4], 44), C([FX - 0.5, 1.12, 2.9], [FX - 0.5, 1.05, 0.4], 44), 0.06],
    [T.perdoar, C([FX + 0.55, 1.12, 2.8], [FX + 0.55, 1.05, 0.2], 44), C([FX + 0.55, 1.12, 2.8], [FX + 0.55, 1.05, 0.2], 44), 0.08]),
  // too late: she leaves the guitar and walks into the field; the camera pulls back
  late: (f: number) => { const u = clamp01((f / FPS - T.ia) / (T.qual - T.ia)); return C([VX + 0.4, 2.1, 3.2 + 1.0 * u], [VX - 0.2, 0.7, -4], 46); },
  // which game next?
  endq: M("endq", C([GX + 0.45, 1.2, 2.9], [GX + 0.3, 0.85, -1.2], 44), C([GX + 0.45, 1.2, 2.9], [GX + 0.3, 0.85, -1.2], 44)),
};
/** impact shakes (s) */
const KICKS = [DEATH, SPARE, LEAVE, LETGO, LATE];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  guitar: "kitchen", years: "village", lie: "trailer", abby: "village", father: "corr", joel: "corr", revenge: "road", seattle: "seattle", dina: "factory",
  spared: "factory", farm: "farm", stay: "farm", sea: "beach", y2020: "road", sales: "game", home: "kitchen", forgive: "village", late: "farm", endq: "game",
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
  joel: { t: T.morrer, to: [1.25, 0.5, 0.5] },        // he dies: it goes red
  sea: { t: T.solta, to: [1.2, 1.0, 0.86] },           // she lets go: it warms
  late: { t: T.tarde, to: [0.7, 0.72, 0.95] },         // too late: it cools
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
  { f: 0, cInf: 4, focus: () => [QX - 1.55, 0.6, -1.3] },
  { f: S(T.dona), cInf: 0 },
  { f: S(T.ellie), cInf: 3, focus: () => [FX - 0.7, 1.0, 0.4] },
  { f: S(T.mas), cInf: 0 },
  { f: S(T.mentira), cInf: 3, focus: () => [LX + 0.3, 1.0, 0.2] },
  { f: S(T.umdia), cInf: 0 },
  { f: S(T.nome), cInf: 3, focus: () => [FX + 0.3, 1.0, 0.6] },
  { f: S(T.filha), cInf: 3, focus: () => [CX - 0.1, 1.0, -3.6] },
  { f: S(T.chega), cInf: 0 },
  { f: S(T.morrer), cInf: 3, focus: () => [CX + 0.2, 1.0, -1.8] },
  { f: S(T.larga), cInf: 0 },
  { f: S(T.guerra), cInf: 3, focus: () => [IX - 0.6, 1.0, 0.6] },
  { f: S(T.meio), cInf: 0 },
  { f: S(T.gravida), cInf: 3, focus: () => [KX - 0.5, 1.0, 0.4] },
  { f: S(T.mata), cInf: 0 },
  { f: S(T.bebe), cInf: 3, focus: () => [VX - 0.5, 1.0, 0.2] },
  { f: S(T.vai), cInf: 0 },
  { f: S(T.maos), cInf: 3, focus: () => [WX + 0.2, 1.0, 0.3] },
  { f: S(T.tlou), cInf: 0 },
  { f: S(T.tenta), cInf: 3, focus: () => [QX - 0.4, 1.0, -0.5] },
  { f: S(T.dedos), cInf: 4, focus: () => [QX - 0.15, 0.72, -0.4] },
  { f: S(T.noite), cInf: 0 },
  { f: S(T.disse), cInf: 3, focus: () => [FX - 0.5, 1.0, 0.4] },
  { f: S(T.ia), cInf: 0 },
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

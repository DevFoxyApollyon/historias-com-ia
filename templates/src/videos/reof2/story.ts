// "A Umbrella apagou a memória dela e ela saiu viva: a história de Resident Evil Outbreak File #2" (2D characters in a 3D world,
// game-look outfits in the channel's round style). Timeline synced to the narration (audio/games/resident-evil-outbreak-file-2/, 96.6 s).
// Sets: the dining room with the 2016 newspaper (DX), rainy Raccoon City (kit ruaChuva, RUX), the zoo road with the burning
// rescue helicopter (TX), the subway station (STX), the foggy forest (kit florestaMorta, FLX), the abandoned hospital (LX),
// the police station corridor (CX), the Umbrella lab (kit laboratorio, LBX), the helipad at dawn (HPX), the game room (GMX).
export const FPS = 30;
export const TOTAL = 2925; // 97.5 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from audio/games/resident-evil-outbreak-file-2/palavras.json
export const T = {
  jornal: 0.18, assinada: 2.36, devia: 5.16, anos: 7.56, reporter: 8.54, umbrella: 10.6, apagado: 11.46, arklay: 13.98, agora: 15.54, zumbi: 17.2,
  oito: 18.38, bar: 19.62, fugir: 20.08, todos: 21.66, virus: 22.48, minuto: 24.26, sobe: 25.3, zoo: 26.86, elefante: 27.84, persegue: 28.7,
  resgate: 29.96, quando: 31.54, fogo: 32.56, metro: 34.48, trem: 35.3, explode: 36.24, floresta: 37.22, al: 38.1, promete: 39.02, leva: 41.86,
  hospital: 42.54, reconhece: 44.04, investigado: 46.02, amiga: 47.54, alimentar: 49.4, esposa: 51.74, planta: 52.42, delegacia: 54.14, deixam: 55.72,
  trancado: 57.32, mesmo: 58.82, re2: 60.36, lab: 61.82, linda: 62.84, tiro: 64.1, carregam: 64.74, fogem: 67.0, missil: 68.28, re: 70.36,
  ps2: 73.58, online: 75.82, servidores: 78.06, fas: 79.46, dos: 81.55, so: 82.54, viva: 83.96, cidade: 84.74, respondeu: 87.08, assinando: 87.98,
  filha: 89.34, grace: 90.32, requiem: 91.44, qual: 94.08, comenta: 95.92,
};
export const SHOT = T.tiro;          // Linda is shot (off screen: a flash)
export const BOOMT = T.explode;      // the subway train explodes
export const MISSILE = T.missil;     // the missile wipes out Raccoon City (a white flash on the horizon)
export const OFF = T.servidores;     // the servers shut down (the TV goes dark)
export const ON = T.fas + 0.3;       // the fans bring them back
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, SHOOT = 999, FAKE = 999, CUT = 999, CRASH = 999, SAVE = 999, NAME = 999, KILL = 999, BLAST = 999;
export const ENTER = 999, PUSH = 999, GONE = 999, REVEAL = 999, SHATTER = 999, WIN = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "paper" | "reporter" | "erased" | "bar" | "virus" | "zoo" | "fire" | "metro" | "forest" | "hospital" | "wife" | "marvin"
  | "linda" | "missile" | "y2004" | "only" | "echo";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
// one palette per scene (comum/clima PALETAS), as a light tint on the world and the cards; neighbours never share one
const P: Record<string, C3> = {
  noite_azul: [0.62, 0.68, 0.98], tarde_dourada: [1.16, 0.98, 0.78], teatro_vermelho: [1.25, 0.62, 0.64], carro_noite: [1.05, 0.8, 0.82],
  neon_roxo: [0.95, 0.74, 1.18], piscina_ciano: [0.72, 1.0, 1.16], cozinha_creme: [1.08, 1.04, 0.94], amanhecer_rosa: [1.1, 0.94, 0.98],
  neve_lilas: [0.88, 0.86, 1.14], escuro: [0.5, 0.54, 0.74], fogo: [1.3, 0.82, 0.6],
};
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["paper", 0, T.anos, "golden", true, P.cozinha_creme],
  ["reporter", T.anos, T.umbrella, "golden", false, P.noite_azul],
  ["erased", T.umbrella, T.agora, "golden", false, P.neon_roxo],
  ["bar", T.agora, T.todos, "golden", false, P.carro_noite],
  ["virus", T.todos, T.zoo, "golden", false, P.noite_azul],
  ["zoo", T.zoo, T.quando, "golden", false, P.fogo],
  ["fire", T.quando, T.metro, "golden", false, P.teatro_vermelho],
  ["metro", T.metro, T.floresta, "golden", true, P.piscina_ciano],
  ["forest", T.floresta, T.leva, "golden", false, P.neve_lilas],
  ["hospital", T.leva, T.alimentar, "golden", true, P.neon_roxo],
  ["wife", T.alimentar, T.delegacia, "golden", true, P.carro_noite],
  ["marvin", T.delegacia, T.lab, "golden", true, P.teatro_vermelho],
  ["linda", T.lab, T.fogem, "golden", true, P.piscina_ciano],
  ["missile", T.fogem, T.re, "day", false, P.amanhecer_rosa, true],
  ["y2004", T.re, T.dos, "golden", true, P.cozinha_creme],
  ["only", T.dos, T.respondeu, "day", false, P.amanhecer_rosa, true],
  ["echo", T.respondeu, TOTAL / FPS, "golden", true, P.tarde_dourada],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
/** subtitle start times (s), from texto.json: faces change with each subtitle (cast.ts ex()) */
export const SUBT = [0, 0.72, 2.36, 3.36, 5.16, 6.12, 7.56, 8.54, 9.26, 10.6, 11.46, 12.36, 13.02, 13.98, 15.54, 16.24, 17.2, 18.38, 19.4, 20.08,
  21.66, 22.48, 24.26, 25.3, 26.86, 27.84, 28.7, 29.48, 31.54, 32.56, 34.48, 35.3, 37.22, 38.1, 39.02, 40.48, 41.86, 42.54, 44.04, 45.2, 46.02, 47.06,
  47.54, 49.4, 50.38, 51.24, 52.42, 54.14, 55.72, 56.62, 57.32, 58.82, 59.78, 61.82, 62.84, 63.68, 64.74, 65.52, 67.0, 68.06, 70.36, 71.6, 72.28,
  73.58, 74.7, 75.82, 77.14, 78.06, 79.24, 81.55, 82.54, 83.44, 84.74, 85.56, 87.08, 87.98, 89.34, 90.32, 91.44, 92.3, 94.08, 94.96, 95.92];
export const rainAt = (f: number) => ["reporter", "erased", "bar", "virus"].includes(shotAt(f).crowd);

const FLASHES: [number, number][] = [[S(BOOMT), 1.0], [S(T.reconhece), 0.4], [S(SHOT), 0.9], [S(MISSILE), 1.0], [S(ON), 0.5]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** the lab alarm pulses red while they carry Linda out */
export const alarmAt = (f: number) => { const t = f / FPS; return t > T.lab + 0.4 && t < T.fogem ? 0.5 + 0.5 * Math.sin(t * 9) : 0; };
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** template places (only some are used): HX hall, CX corridor, LX sanatorium, DX dining room, KX factory, TX road, STX station, HPX helipad */
const HX = 200, CX = 260, LX = 320, DX = 620, KX = 800, QX = 1000, FX = 1200, WX = 1400, GX = 1600, MX = 2000, SX = 2400, BTX = 3200;
const HPX = 3600, STX = 4000, NX = -1200;
/** kit sets (comum): rainy street, dead forest, lab, game room */
export const RUX = 5000, FLX = 5400, LBX = 5800, GMX = 6200;
const BX = HX, OX = DX, RX = 500, CHX = 720, TX = -400, IX = -800, VX = -1600, VOX = -2300;
export const DY = 4;
export const SEA_Y = -0.3;
export const ISLAND: V3 = [HPX + 60, 0, -260];
/** the rescue helicopter burns on the zoo road */
export const WRECK: V3 = [TX + 2.2, 0, -18];
export const PAD: V3 = [HPX, 0.6, -4];
/** the newspaper on the dining table (top of the cloth at y 0.805) */
export const PAPER: V3 = [DX - 0.3, 0.812, -1.0];
export const BELL: V3 = [0, -80, 0];
export const CASTLE: V3 = [0, -80, 0];
export const bellAt = (_f: number) => 0;
export type Car = { pos: V3; yaw: number; vis: boolean };
export const carAt = (_f: number): Car => ({ pos: [0, -80, 0], yaw: 0, vis: false });
export type Jet = { pos: V3; yaw: number; roll: number; vis: boolean };
export const SEA = -4;
export const jetAt = (_f: number): Jet => ({ pos: [0, -80, 0], yaw: 0, roll: 0, vis: false });
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
const NOHELI: Heli = { pos: [0, -80, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false };
/** the rescue helicopter waiting at the far end of the zoo, then burning; the escape helicopter lifting off at dawn */
export const heliAt = (f: number): Heli => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c === "zoo" || c === "fire") return { pos: WRECK, yaw: 0.9, pitch: 0.12, roll: 0.42, vis: true, rotor: 0.3, smoke: true };
  if (c === "missile") { const k = glide(clamp01((t - T.missil - 0.4) / 2.4));
    return { pos: L3(PAD, [HPX + 2, 7, -16], k), yaw: 0.2 * k, pitch: 0.15 * k, roll: 0, vis: true, rotor: t * 40, smoke: false }; }
  return NOHELI;
};
export const boulderAt = (_f: number): { pos: V3; rot: number; vis: boolean } => ({ pos: [0, -80, 0], rot: 0, vis: false });
export const TRUCK_REST: V3 = [TX, 0, -8];
export const truckAt = (_f: number): { pos: V3; yaw: number; vis: boolean } => ({ pos: [0, -80, 0], yaw: 0, vis: false });
export const tunnelAt = (_f: number) => 0;
export const beastY = (_t: number) => -50;
export const carouselAt = (_t: number) => ({ rot: 0, lit: false });

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const C = (pos: V3, look: V3, fov = 45, roll = 0): Cam => ({ pos, look, fov, roll });
/** style rule 37 (nandupal): the camera CUTS dry between planes and each cut lands with a small push-in, then HOLDS */
const settle = (u: number) => { const x = clamp01(u); return 1 - Math.exp(-6 * x) * Math.cos(x * 7.5); };
const hold = (c: Cam, u: number, push: number): Cam => ({ ...c, fov: c.fov * (1 + push * (1 - settle(u / 0.35))) });
const B = (c: Crowd, ...beats: ([number, Cam, Cam] | [number, Cam, Cam, number])[]) => (f: number) => {
  const s = SHOTS[sid(c) - 1];
  let i = 0; while (i + 1 < beats.length && f >= S(beats[i + 1][0])) i++;
  const a = Math.max(s.a, S(beats[i][0]));
  return hold(beats[i][1], (f - a) / FPS, beats[i][3] ?? 0.04);
};
const P1 = (t: number, c: Cam, push = 0.04): [number, Cam, Cam, number] => [t, c, c, push];
/** close of an adult (rule 33: camera ~2.6 m, fov 44, whole head, label clear) */
const close = (x: number, z: number, y = 0): Cam => C([x, 1.15 + y, z + 2.6], [x, 1.0 + y, z], 44);
/** the newspaper seen from above, slightly tilted */
const paperCam = (k = 0): Cam => C([PAPER[0], PAPER[1] + 1.05 - 0.15 * k, PAPER[2] + 0.42], [PAPER[0], PAPER[1], PAPER[2] - 0.02], 40);
export const seatOf = (p: { pos: V3; yaw: number }): V3 => [p.pos[0], 1.0, p.pos[2]];
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // a newspaper from 2016, signed by Alyssa Ashcroft
  paper: B("paper",
    P1(0, paperCam(0), 0.06),
    P1(T.assinada, paperCam(1), 0.06),
    P1(T.devia, C([DX - 0.3, 1.5, 2.2], [DX - 0.3, 0.9, -1.0], 46), 0.05)),
  // years before: a reporter in rainy Raccoon City
  reporter: B("reporter",
    P1(T.anos, C([RUX + 0.3, 1.5, 6.5], [RUX - 0.4, 1.4, -6], 48), 0.04),
    P1(T.reporter, close(RUX - 0.6, 0.6), 0.06)),
  // Umbrella had erased part of her memory
  erased: B("erased",
    P1(T.umbrella, close(RUX - 0.6, 0.6), 0.07),
    P1(T.arklay, C([RUX + 0.6, 1.3, 3.6], [RUX - 0.3, 1.2, -1], 46), 0.05)),
  // the city turns; eight people run out of a bar
  bar: B("bar",
    P1(T.agora, C([RUX + 0.6, 2.4, 9], [RUX, 1.6, -14], 50), 0.04),
    P1(T.oito, C([RUX + 0.2, 1.6, 7.6], [RUX, 1.1, -2], 50), 0.06)),
  // all of them already carry the virus
  virus: B("virus",
    P1(T.todos, close(RUX + 0.2, 0.4), 0.06),
    P1(T.minuto, close(RUX - 0.7, 0.4), 0.06)),
  // the zoo: a zombie elephant chases them to the rescue helicopter
  zoo: B("zoo",
    P1(T.zoo, C([TX - 1.2, 2.6, 3], [TX + 0.4, 1.2, -14], 50), 0.05),
    P1(T.elefante, C([TX + 1.6, 2.2, -6], [TX - 0.6, 2.4, 4], 52), 0.08),
    P1(T.resgate, C([TX - 2.4, 2.8, -1], [TX + 1.6, 1.4, -18], 48), 0.05)),
  // when they get there, the helicopter is on fire
  fire: B("fire",
    P1(T.quando, C([TX - 3.6, 2.0, -6], [TX + 1.2, 2.0, -17], 50), 0.05),
    P1(T.fogo, close(TX - 0.6, -11.5), 0.07)),
  // the subway: a train crashes and explodes
  metro: B("metro",
    P1(T.metro, C([STX - 0.4, 1.6, 6.0], [STX - 1.3, 0.9, -1.0], 52), 0.05),
    P1(T.explode, close(STX - 0.5, 0.2), 0.08)),
  // the forest: a man named Al promises another town
  forest: B("forest",
    P1(T.floresta, C([FLX, 1.6, 4.5], [FLX, 1.8, -12], 52), 0.04),
    P1(T.al, close(FLX + 0.1, -4.0), 0.07),
    P1(T.promete, C([FLX + 0.1, 1.7, 3.6], [FLX + 0.1, 1.1, -4], 48), 0.05)),
  // the abandoned hospital: Alyssa recognizes it
  hospital: B("hospital",
    P1(T.leva, C([LX - 0.1, 1.5, 4.2], [LX - 0.1, 1.0, -1.5], 50), 0.05),
    P1(T.reconhece, close(LX - 0.4, -0.6), 0.08),
    P1(T.investigado, C([LX + 0.4, 1.3, 3.4], [LX + 0.4, 1.0, -1.4], 46), 0.05)),
  // Al fed people to his wife, who became a giant plant
  wife: B("wife",
    P1(T.alimentar, close(LX + 0.9, -1.0), 0.06),
    P1(T.esposa, C([LX + 0.4, 1.6, 4.6], [LX + 0.4, 1.4, -2.4], 54), 0.06)),
  // the police station: they leave an officer locked in a room
  marvin: B("marvin",
    P1(T.delegacia, C([CX + 0.3, 2.1, 4.4], [CX, 1.0, -6], 48), 0.04),
    P1(T.deixam, C([CX - 0.1, 1.45, -0.6], [CX + 0.1, 1.2, -6.5], 44), 0.05),
    P1(T.mesmo, close(CX - 0.4, -2.0), 0.07)),
  // the Umbrella lab: Linda is shot, they carry her
  linda: B("linda",
    P1(T.lab, C([LBX, 1.7, 5.0], [LBX, 1.4, -6], 50), 0.04),
    P1(T.linda, close(LBX + 0.7, -1.4), 0.07),
    P1(T.tiro, C([LBX + 0.1, 1.6, 3.6], [LBX + 0.2, 0.8, -1.4], 50), 0.08),
    P1(T.carregam, C([LBX - 0.1, 1.5, 3.6], [LBX - 0.1, 1.1, -1.6], 52), 0.06)),
  // they escape before the missile: a white flash on the horizon, the helicopter lifts off
  missile: B("missile",
    P1(T.fogem, C([HPX - 3, 2.4, 8], [HPX + 0.4, 1.8, -3.5], 50), 0.05),
    P1(T.missil + 0.4, C([HPX - 4, 3.5, 12], [HPX + 2, 5, -10], 48), 0.06)),
  // 2004 on PlayStation 2; online, four players; servers off; fans bring them back
  y2004: B("y2004",
    P1(T.re, C([GMX + 0.6, 1.6, 4.2], [GMX - 0.2, 1.2, -2], 54), 0.04),
    P1(T.online, C([GMX + 0.2, 1.4, 3.0], [GMX - 0.6, 1.1, -1.2], 48), 0.05),
    P1(T.servidores, close(GMX - 0.5, 0.5), 0.07),
    P1(T.fas, C([GMX + 0.6, 1.6, 4.2], [GMX - 0.2, 1.2, -2], 54), 0.06)),
  // of the eight, only one confirmed alive; the city tried to erase her memory
  only: B("only",
    P1(T.dos, C([HPX - 0.2, 2.0, 7.6], [HPX - 0.2, 1.3, 0], 52), 0.04),
    P1(T.viva, close(HPX - 0.2, 0.4, 0.6), 0.07)),
  // she answered by signing a newspaper; her daughter Grace; which Resident Evil next?
  echo: B("echo",
    P1(T.respondeu, C([DX - 0.3, 1.5, 2.2], [DX - 0.3, 0.9, -1.0], 46), 0.05),
    P1(T.assinando, paperCam(1), 0.06),
    P1(T.filha, C([DX - 0.6, 1.3, 2.4], [DX - 0.6, 1.0, -0.2], 44), 0.06),
    P1(T.qual, C([DX - 0.3, 1.5, 2.6], [DX - 0.3, 1.0, -0.8], 48), 0.05)),
};
/** impact shakes (s) */
const KICKS = [BOOMT, SHOT, MISSILE, T.elefante];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  paper: "home", reporter: "rua", erased: "rua", bar: "rua", virus: "rua", zoo: "road", fire: "road", metro: "station", forest: "forest",
  hospital: "trailer", wife: "trailer", marvin: "corr", linda: "lab", missile: "pad", y2004: "gamer", only: "pad", echo: "home",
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
  erased: { t: T.apagado, to: [0.7, 0.68, 0.95] },        // the memory is erased: the light goes cold
  hospital: { t: T.investigado, to: [0.62, 0.66, 0.98] },  // the flashback: blue
  missile: { t: T.missil, to: [1.3, 1.1, 1.0] },           // the white flash
  y2004: { t: T.servidores, to: [0.55, 0.58, 0.8] },       // servers off: the room goes dark
  echo: { t: T.filha, to: [1.18, 1.02, 0.84] },            // Grace: it warms
};
export const tintAt = (sh: ShotDef, t: number): C3 => {
  const a = sh.tint ?? [1, 1, 1], m = MOOD[sh.crowd];
  if (!m) return a;
  let k = clamp01((t - m.t) / 1.2);
  if (sh.crowd === "y2004" && t > ON) k = 1 - clamp01((t - ON) / 0.6); // the fans switch it back on
  const e = k * k * (3 - 2 * k);
  return [a[0] + (m.to[0] - a[0]) * e, a[1] + (m.to[1] - a[1]) * e, a[2] + (m.to[2] - a[2]) * e];
};

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp; kept low) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3, focus: () => PAPER },
  { f: S(T.devia), cInf: 0 },
  { f: S(T.reporter), cInf: 3, focus: () => [RUX - 0.6, 1.0, 0.6] },
  { f: S(T.arklay), cInf: 0 },
  { f: S(T.todos), cInf: 3, focus: () => [RUX + 0.2, 1.0, 0.4] },
  { f: S(T.minuto), cInf: 3, focus: () => [RUX - 0.7, 1.0, 0.4] },
  { f: S(T.zoo), cInf: 0 },
  { f: S(T.fogo), cInf: 3, focus: () => [TX - 0.6, 1.0, -11.5] },
  { f: S(T.metro), cInf: 0 },
  { f: S(T.explode), cInf: 3, focus: () => [STX - 0.5, 1.0, 0.2] },
  { f: S(T.floresta), cInf: 0 },
  { f: S(T.al), cInf: 3, focus: () => [FLX + 0.1, 1.0, -4.0] },
  { f: S(T.promete), cInf: 0 },
  { f: S(T.reconhece), cInf: 3, focus: () => [LX - 0.4, 1.0, -0.6] },
  { f: S(T.investigado), cInf: 0 },
  { f: S(T.alimentar), cInf: 3, focus: () => [LX + 0.9, 1.0, -1.0] },
  { f: S(T.esposa), cInf: 0 },
  { f: S(T.mesmo), cInf: 3, focus: () => [CX - 0.4, 1.0, -2.0] },
  { f: S(T.lab), cInf: 0 },
  { f: S(T.linda), cInf: 3, focus: () => [LBX + 0.7, 1.0, -1.4] },
  { f: S(T.carregam), cInf: 0 },
  { f: S(T.servidores), cInf: 3, focus: () => [GMX - 0.5, 1.0, 0.5] },
  { f: S(T.fas), cInf: 0 },
  { f: S(T.viva), cInf: 3, focus: () => [HPX - 0.2, 1.6, 0.4] },
  { f: S(T.respondeu), cInf: 0 },
  { f: S(T.assinando), cInf: 3, focus: () => PAPER },
  { f: S(T.filha), cInf: 3, focus: () => [DX - 0.6, 1.0, -0.2] },
  { f: S(T.qual), cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, VOX, BX, DX, QX, FX, WX, GX, MX, BTX, HPX, STX, NX, S, L3 };

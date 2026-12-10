// "Acordou sem memória e todos diziam que ele era o vilão: a história de Resident Evil Survivor" (2D characters in a 3D world,
// game-look outfits in the channel's round style). Timeline synced to the narration (audio/games/resident-evil-survivor/, 89.6 s).
// Sets: the night road through the ruined town (TX -400: the crash at z -17, Andy at -30, the zombies at -50), the canal (NX -1200),
// the Klein house (LX 320), the factory (KX 800), the alarm corridor (CX 260), Vincent's office (HX 200), the underground
// station (STX 4000) and the helipad on the sea at dawn (HPX 3600).
export const FPS = 30;
export const TOTAL = 2730; // 91 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/resident-evil-survivor/palavras.json
export const T = {
  cai: 0.8, sai: 3.3, nome: 4.2, logo: 6.0, raccoon: 7.3, cidade: 9.1, sheena: 10.4, inteira: 11.7, zumbi: 12.6, primeiro: 13.9, raiva: 15.7,
  diz: 16.8, vincent: 17.8, espalhou: 19.7, sem: 22.0, acredita: 23.0, depois: 24.0, irmaos: 24.8, lott: 26.0, filhos: 27.1, confiam: 28.7,
  fogem: 30.3, casa: 31.8, fica: 32.7, sozinho: 34.0, fabrica: 35.1, atras: 37.7, salva: 38.7, monstro: 39.8, conta: 40.6, naoe: 42.4,
  ark: 44.3, detetive: 45.4, mandado: 46.6, leon: 48.0, auto: 49.1, dez: 51.4, caminho: 52.8, verdade: 54.4, morto: 56.3, propria: 56.7,
  tyrant: 58.5, re: 59.7, saiu: 61.0, ps: 61.9, primeira: 63.2, anos: 65.8, re7: 67.1, estacao: 68.8, esperaram: 70.4, heliponto: 71.8,
  volta: 72.6, pula: 73.7, derruba: 75.2, misseis: 76.2, amanhecer: 77.5, tres: 78.6, explodir: 80.2, chegou: 81.1, caindo: 82.2,
  outro: 83.7, sabendo: 85.0, quem: 85.9, qual: 87.0, comenta: 89.0,
};
export const CRASH = T.cai;        // the helicopter hits the ground
export const SAVE = T.salva;       // he saves Lott from the Hunter
export const NAME = T.ark;         // "you are Ark Thompson"
export const KILL = T.morto;       // the Tyrant kills Vincent (off screen: a flash)
export const MISSILE = T.misseis;  // two missiles bring the Tyrant down
export const BLAST = T.explodir;   // the island explodes
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, SHOOT = 999, FAKE = 999, SHOT = SHOOT, CUT = SHOOT;
export const ENTER = 999, PUSH = 999, GONE = 999, REVEAL = 999, SHATTER = 999, WIN = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "crash" | "city" | "andy" | "believe" | "kids" | "house" | "factory" | "truth" | "detective" | "destruct" | "vincent"
  | "y2000" | "station" | "tyrant" | "dawn" | "echo" | "away" | "endq";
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
  ["crash", 0, T.logo, "golden", false, P.fogo],
  ["city", T.logo, T.primeiro, "golden", false, P.noite_azul],
  ["andy", T.primeiro, T.sem, "golden", false, P.neon_roxo],
  ["believe", T.sem, T.depois, "golden", false, P.carro_noite],
  ["kids", T.depois, T.fica, "golden", false, P.piscina_ciano],
  ["house", T.fica, T.atras, "golden", true, P.tarde_dourada],
  ["factory", T.atras, T.conta, "golden", true, P.teatro_vermelho],
  ["truth", T.conta, T.detetive, "golden", true, P.cozinha_creme],
  ["detective", T.detetive, T.auto, "golden", true, P.tarde_dourada],
  ["destruct", T.auto, T.caminho, "golden", true, P.teatro_vermelho],
  ["vincent", T.caminho, T.re, "golden", true, P.carro_noite],
  ["y2000", T.re, T.estacao, "golden", true, P.cozinha_creme],
  ["station", T.estacao, T.heliponto, "golden", true, P.tarde_dourada],
  ["tyrant", T.heliponto, T.amanhecer, "day", false, P.neve_lilas, true],
  ["dawn", T.amanhecer, T.chegou, "day", false, P.amanhecer_rosa, true],
  ["echo", T.chegou, T.outro, "golden", false, P.fogo],
  ["away", T.outro, T.qual, "day", false, P.amanhecer_rosa, true],
  ["endq", T.qual, TOTAL / FPS, "day", false, P.tarde_dourada, true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
/** subtitle start times (s), from texto.json: faces change with each subtitle (cast.ts ex()) */
export const SUBT = [0, 1.1, 2.8, 4.1, 6.0, 7.1, 8.4, 8.9, 10.4, 11.7, 12.6, 13.9, 14.8, 15.7, 16.8, 17.8, 19.7, 20.7, 22.0, 23.0, 24.0, 24.8, 26.0,
  27.1, 28.1, 28.7, 30.2, 31.3, 32.7, 34.0, 35.1, 35.9, 37.7, 38.3, 39.4, 40.6, 42.4, 43.8, 45.4, 46.6, 47.7, 49.1, 50.4, 51.4, 52.8, 53.5, 54.4,
  55.5, 56.7, 58.5, 59.7, 61.0, 61.9, 63.2, 64.6, 65.8, 67.1, 68.8, 69.7, 70.4, 71.8, 72.6, 73.4, 75.2, 76.1, 77.5, 78.6, 79.4, 81.1, 82.2,
  83.7, 85.0, 85.9, 87.0, 88.0, 89.0];
export const rainAt = (f: number) => ["city", "andy", "believe"].includes(shotAt(f).crowd);

const FLASHES: [number, number][] = [[S(CRASH), 1.0], [S(SAVE), 0.7], [S(NAME), 0.4], [S(KILL), 1.0], [S(MISSILE), 0.8], [S(MISSILE + 0.4), 0.8], [S(BLAST), 0.6]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** the self-destruct alarm pulses red from "começa" until the station */
export const alarmAt = (f: number) => { const t = f / FPS; return t > T.auto + 1.0 && t < T.re ? 0.5 + 0.5 * Math.sin(t * 9) : 0; };
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** TX road + ruined town, NX canal, LX Klein house, KX factory, CX corridor, HX Vincent's office, STX station, HPX helipad */
const HX = 200, CX = 260, LX = 320, DX = 620, KX = 800, QX = 1000, FX = 1200, WX = 1400, GX = 1600, MX = 2000, SX = 2400, BTX = 3200;
const HPX = 3600, STX = 4000, NX = -1200;
const BX = HX, OX = DX, RX = 500, CHX = 720, TX = -400, IX = -800, VX = -1600, VOX = -2300;
export const DY = 4;
export const SEA_Y = -0.3;
export const ISLAND: V3 = [HPX + 60, 0, -260];
/** where the helicopter crashed (the wreck burns on the road) */
export const WRECK: V3 = [TX + 2.2, 0, -18];
export const PAD: V3 = [HPX, 0.6, -4];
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
/** the crashed helicopter on the road (gancho + eco) and the escape helicopter on the pad (lifts off at dawn) */
export const heliAt = (f: number): Heli => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c === "crash" || c === "echo") {
    if (c === "crash" && t < CRASH) { const k = clamp01(t / CRASH);   // falling, spinning, into the road
      return { pos: L3([WRECK[0] - 6, 9, WRECK[2] + 4], WRECK, k * k), yaw: 0.9 + 2.4 * k, pitch: 0.3, roll: 0.5 * k, vis: true, rotor: t * 30, smoke: true }; }
    return { pos: WRECK, yaw: 0.9, pitch: 0.12, roll: 0.42, vis: true, rotor: 0.3, smoke: true };
  }
  if (c === "tyrant" || c === "endq") return { pos: PAD, yaw: 0, pitch: 0, roll: 0, vis: true, rotor: t * (c === "endq" ? 0 : 30), smoke: false };
  if (c === "dawn") { const k = glide(clamp01((t - T.tres) / 2.6));
    return { pos: L3(PAD, [HPX + 2, 9, -16], k), yaw: 0.2 * k, pitch: 0.15 * k, roll: 0, vis: true, rotor: t * 40, smoke: false }; }
  if (c === "away") { const k = clamp01((t - T.outro) / (T.qual - T.outro));
    return { pos: L3([HPX + 4, 12, -22], [HPX + 30, 22, -90], k), yaw: 0.35, pitch: 0.18, roll: -0.08, vis: true, rotor: t * 40, smoke: false }; }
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
/** close of a kid (rule 33: camera >= 2.8 m, y 0.9, looking at 0.8, fov >= 40) */
const kclose = (x: number, z: number, y = 0): Cam => C([x, 0.95 + y, z + 2.9], [x, 0.8 + y, z], 42);
export const seatOf = (p: { pos: V3; yaw: number }): V3 => [p.pos[0], 1.0, p.pos[2]];
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // a helicopter falls burning onto the road; a man walks out of the fire
  crash: B("crash",
    P1(0, C([TX - 4, 2.0, -6], [TX + 1.2, 2.2, -17], 50), 0.05),
    P1(T.sai, close(TX - 0.6, -12.5), 0.07)),
  // the ruined town of the island at night; the zombies come
  city: B("city",
    P1(T.logo, C([TX + 1.5, 6, -30], [TX, 3, -60], 50), 0.04),
    P1(T.inteira, C([TX - 1.4, 1.5, -44.5], [TX + 0.3, 1.1, -52], 46), 0.07)),
  // Andy: "you are Vincent Goldman"
  andy: B("andy",
    P1(T.primeiro, C([TX - 0.1, 1.6, -25.6], [TX - 0.1, 1.0, -30], 46)),
    P1(T.raiva, close(TX + 0.6, -30), 0.07),
    P1(T.vincent, close(TX - 0.7, -30), 0.06)),
  // no memory: he believes it
  believe: B("believe",
    P1(T.sem, close(TX - 0.7, -30), 0.06)),
  // Lott and Lily, the canal
  kids: B("kids",
    P1(T.depois, C([NX + 2.3, 1.5, 2.2], [NX + 2.3, 0.85, -3], 46)),
    P1(T.lott, kclose(NX + 2.3, -3), 0.06),
    P1(T.confiam, C([NX + 1.0, 1.7, 4.0], [NX + 2.0, 0.9, -8], 48), 0.05)),
  // Lily stays; Lott goes alone
  house: B("house",
    P1(T.fica, kclose(LX - 0.6, -1.6), 0.06),
    P1(T.sozinho, C([LX + 0.4, 1.3, 3.6], [LX + 0.4, 0.8, -1.2], 46), 0.05)),
  // the factory: he saves Lott from a Hunter
  factory: B("factory",
    P1(T.atras, C([KX - 0.1, 1.7, 5.6], [KX - 0.1, 1.0, -0.8], 50)),
    P1(T.monstro, close(KX - 1.4, 0.3), 0.08)),
  // the truth: you are Ark Thompson
  truth: B("truth",
    P1(T.conta, C([KX - 0.15, 1.35, 3.6], [KX - 0.15, 0.95, -0.4], 46)),
    P1(T.naoe, kclose(KX + 0.4, -0.4), 0.06),
    P1(43.8, close(KX - 0.6, -0.4), 0.1)),
  // a private detective sent by Leon
  detective: B("detective",
    P1(T.detetive, close(KX - 0.6, -0.4), 0.05),
    P1(T.leon - 0.3, C([KX - 0.15, 1.35, 3.6], [KX - 0.15, 0.95, -0.4], 46), 0.05)),
  // the self-destruct: ten minutes; they run down the corridor
  destruct: B("destruct",
    P1(T.auto, C([CX + 0.4, 1.5, 3.0], [CX, 1.0, -6], 48)),
    P1(T.dez, close(CX - 0.6, -1.0), 0.08)),
  // the real Vincent, killed by his own weapon
  vincent: B("vincent",
    P1(T.caminho, C([HX - 0.2, 1.6, 4.6], [HX - 0.2, 1.0, -1.0], 48)),
    P1(T.verdade, close(HX + 0.6, -1.6), 0.06),
    P1(T.morto - 0.3, C([HX + 0.2, 1.8, 5.8], [HX + 0.3, 1.3, -1.4], 50), 0.06),
    P1(T.tyrant, C([HX + 1.4, 1.9, 2.4], [HX + 1.5, 1.9, -3.0], 44), 0.1)),
  // 2000: the first first-person Resident Evil (the banner sits low: the face is high in frame)
  y2000: B("y2000",
    P1(T.re, C([STX + 0.2, 1.1, 3.6], [STX, 0.4, -0.3], 46)),
    P1(T.primeira, C([STX + 0.4, 1.1, 3.6], [STX + 0.2, 0.4, -0.6], 46), 0.05),
    P1(T.anos, close(STX - 0.3, -0.3), 0.06)),
  // the kids waited for him at the station
  station: B("station",
    P1(T.estacao, C([STX + 0.6, 1.5, 5.8], [STX + 0.6, 0.9, -0.3], 48))),
  // the helipad: the Tyrant jumps on the helicopter, two missiles
  tyrant: B("tyrant",
    P1(T.heliponto, C([HPX - 3, 2.4, 8], [HPX + 0.4, 1.8, -3.5], 50)),
    P1(T.derruba, close(HPX - 1.6, 1.4, 0.6), 0.07),
    P1(T.misseis, C([HPX - 3, 2.4, 8], [HPX + 0.4, 2.2, -3.5], 50), 0.08)),
  // dawn: the three board and lift off; the island explodes behind
  dawn: B("dawn",
    P1(T.amanhecer, C([HPX - 0.4, 2.3, 8.4], [HPX, 1.5, -4], 48)),
    P1(T.tres, C([HPX - 4, 3.5, 12], [HPX + 2, 5, -10], 48), 0.05)),
  // the echo: the wreck he arrived in, still burning in the night
  echo: B("echo",
    P1(T.chegou, C([TX - 6, 2.4, -8], [WRECK[0], 1.0, WRECK[2]], 46), 0.05)),
  // he leaves in another one, into the sunrise
  away: B("away",
    P1(T.outro, C([HPX - 2, 3, 6], [HPX + 8, 14, -40], 50), 0.04)),
  // which Resident Evil next?
  endq: B("endq",
    P1(T.qual, C([HPX - 0.5, 2.1, 5.4], [HPX - 0.5, 1.5, 0.4], 46))),
};
/** impact shakes (s) */
const KICKS = [CRASH, SAVE, KILL, MISSILE, BLAST];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  crash: "road", city: "road", andy: "road", believe: "road", kids: "canal", house: "trailer", factory: "factory", truth: "factory", detective: "factory",
  destruct: "corr", vincent: "hall", y2000: "station", station: "station", tyrant: "pad", dawn: "pad", echo: "road", away: "pad", endq: "pad",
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
  believe: { t: T.acredita, to: [0.7, 0.68, 0.95] },      // he believes it: the light goes cold
  truth: { t: 43.8, to: [1.18, 1.02, 0.84] },             // "you are Ark": it warms
  vincent: { t: T.morto, to: [1.25, 0.6, 0.62] },          // the Tyrant: red
  dawn: { t: T.explodir, to: [1.3, 0.9, 0.7] },            // the island burns behind the sunrise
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
  { f: S(T.sai), cInf: 3, focus: () => [TX - 0.6, 1.0, -12.5] },
  { f: S(T.logo), cInf: 0 },
  { f: S(T.raiva), cInf: 3, focus: () => [TX + 0.6, 1.0, -30] },
  { f: S(T.vincent), cInf: 3, focus: () => [TX - 0.7, 1.0, -30] },
  { f: S(T.depois), cInf: 0 },
  { f: S(T.lott), cInf: 3, focus: () => [NX + 2.3, 0.8, -3] },
  { f: S(T.confiam), cInf: 0 },
  { f: S(T.fica), cInf: 3, focus: () => [LX - 0.6, 0.8, -1.6] },
  { f: S(T.sozinho), cInf: 0 },
  { f: S(T.monstro), cInf: 3, focus: () => [KX - 1.4, 1.0, 0.3] },
  { f: S(T.conta), cInf: 0 },
  { f: S(T.naoe), cInf: 3, focus: () => [KX + 0.4, 0.8, -0.4] },
  { f: S(43.8), cInf: 3, focus: () => [KX - 0.6, 1.0, -0.4] },
  { f: S(T.leon - 0.3), cInf: 0 },
  { f: S(T.dez), cInf: 3, focus: () => [CX - 0.4, 1.0, -1.0] },
  { f: S(T.caminho), cInf: 0 },
  { f: S(T.verdade), cInf: 3, focus: () => [HX + 0.6, 1.0, -1.6] },
  { f: S(T.morto - 0.3), cInf: 0 },
  { f: S(T.anos), cInf: 3, focus: () => [STX - 0.3, 1.0, -0.3] },
  { f: S(T.estacao), cInf: 0 },
  { f: S(T.derruba), cInf: 3, focus: () => [HPX - 1.6, 1.6, 1.4] },
  { f: S(T.misseis), cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, VOX, BX, DX, QX, FX, WX, GX, MX, BTX, HPX, STX, NX, S, L3 };

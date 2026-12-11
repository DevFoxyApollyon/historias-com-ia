// "Oito estranhos num bar, todos já infectados: a história de Resident Evil Outbreak" (2D characters in a 3D world,
// game-look outfits in the channel's round style). Timeline synced to the narration (audio/games/resident-evil-outbreak/, 88.3 s).
// Sets: Jack's Bar (BARX 5000: the door with a window on the back wall), the rainy street (RUX 6000, kit ruaChuva), the cold lab
// (LABX 7000, kit laboratorio), the hospital room (HOSX 7100, kit quartoHospital), the burning hotel hall (HX 200), the university
// classroom (UNX 7200, kit salaAula) and the helipad over the sea with the city far behind (HPX 3600).
export const FPS = 30;
export const TOTAL = 2670; // 89 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from audio/games/resident-evil-outbreak/palavras.json (faster-whisper)
export const T = {
  porta: 0.18, abre: 1.2, quem: 2.76, cliente: 4.0, no: 4.96, oito: 6.04, homem: 8.7, ataca: 9.44, will: 10.02, noite: 11.8, vira: 12.58,
  policial: 14.02, faztudo: 15.0, seguranca: 15.84, reporter: 16.78, garconete: 17.68, estudante: 18.72, metro: 19.62, cirurgiao: 20.88,
  ninguem: 22.24, todos: 23.86, virus: 25.1, fogem: 26.54, hospital: 28.5, hotel: 30.6, yoko: 32.56, umbrella: 34.92, nada: 35.44,
  alyssa: 37.14, apagada: 39.74, ela: 40.98, sobrevivente: 41.68, mae: 43.48, requiem: 44.72, re: 46.34, saiu: 47.68, ps2: 48.74,
  foi: 50.22, online: 52.46, vendeu: 53.04, dias: 56.4, george: 57.36, universidade: 58.92, amigo: 59.98, peter: 61.24, morto: 62.06,
  ex: 63.76, matou: 64.98, impedir: 65.82, daylight: 67.36, esse: 68.46, solta: 68.96, thanatos: 70.26, melhor: 71.32, curam: 72.4,
  usam: 73.54, derrubar: 74.4, sem: 75.82, vence: 76.68, heli: 77.34, tudo: 79.02, porta2: 79.64, abrindo: 80.42, acabou: 82.02,
  fechando: 82.72, cura: 83.84, qual: 85.3, comenta: 87.48,
};
export const OPEN = T.quem - 0.3;   // the bar door swings open
export const BITE = T.ataca;        // the zombie attacks Will (off screen: a flash on the group's faces)
export const RELEASE = T.solta;     // Mueller lets the Thanatos out
export const GONE = T.solta + 0.7;  // Mueller is gone (a flash)
export const CURE = T.usam;         // the second Daylight brings the Thanatos down (a white flash)
export const SHUT = T.fechando;     // the helicopter door closes with the cure inside
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const CRASH = BITE, SAVE = 999, NAME = 999, KILL = GONE, MISSILE = CURE, BLAST = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "door" | "bar" | "will" | "lineup" | "virus" | "lab" | "hosp" | "hotel" | "yoko" | "alyssa" | "grace" | "y2003"
  | "univ" | "daylight" | "thanatos" | "cure" | "bad" | "board" | "lift" | "endq";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
// one palette per scene (comum/clima PALETAS), as a light tint on the world and the cards; neighbours never share one
const P: Record<string, C3> = {
  noite_azul: [0.62, 0.68, 0.98], tarde_dourada: [1.16, 0.98, 0.78], teatro_vermelho: [1.25, 0.62, 0.64], carro_noite: [1.05, 0.8, 0.82],
  neon_roxo: [0.95, 0.74, 1.18], piscina_ciano: [0.72, 1.0, 1.16], cozinha_creme: [1.08, 1.04, 0.94], amanhecer_rosa: [1.1, 0.94, 0.98],
  neve_lilas: [0.88, 0.86, 1.14], fogo: [1.3, 0.82, 0.6],
};
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["door", 0, T.no, "golden", true, P.carro_noite],
  ["bar", T.no, T.homem, "golden", true, P.tarde_dourada],
  ["will", T.homem, T.policial, "golden", true, P.teatro_vermelho],
  ["lineup", T.policial, T.todos, "golden", false, P.noite_azul],
  ["virus", T.todos, T.fogem, "golden", false, P.neon_roxo],
  ["lab", T.fogem, T.hospital, "golden", true, P.piscina_ciano],
  ["hosp", T.hospital, T.hotel, "golden", true, P.neve_lilas],
  ["hotel", T.hotel, T.yoko, "golden", true, P.fogo],
  ["yoko", T.yoko, T.alyssa, "golden", true, P.piscina_ciano],
  ["alyssa", T.alyssa, T.ela, "golden", false, P.noite_azul],
  ["grace", T.ela, T.re, "golden", false, P.amanhecer_rosa],
  ["y2003", T.re, T.dias, "golden", false, P.cozinha_creme],
  ["univ", T.dias, T.morto, "golden", true, P.neon_roxo],
  ["daylight", T.morto, T.esse, "golden", true, P.noite_azul],
  ["thanatos", T.esse, T.melhor, "golden", true, P.teatro_vermelho],
  ["cure", T.melhor, T.sem, "golden", true, P.amanhecer_rosa],
  ["bad", T.sem, T.tudo, "golden", false, P.carro_noite],
  ["board", T.tudo, T.cura, "day", false, P.tarde_dourada, true],
  ["lift", T.cura, T.qual, "day", false, P.amanhecer_rosa, true],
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
export const SUBT = [0, 0.9, 2.76, 3.32, 4.96, 6.04, 7.16, 8.7, 9.44, 10.46, 11.8, 12.58, 14.02, 15.0, 15.84, 16.78, 17.68, 18.72, 19.62, 20.88,
  22.24, 23.86, 25.1, 26.54, 27.14, 28.5, 29.68, 30.6, 32.56, 34.08, 34.92, 35.44, 37.14, 37.98, 39.22, 39.74, 40.98, 41.68, 43.48, 44.72, 46.34,
  47.68, 48.74, 50.22, 51.3, 52.46, 53.04, 53.68, 56.4, 57.36, 58.34, 58.92, 59.98, 61.24, 62.06, 63.76, 64.56, 64.98, 65.82, 67.36, 68.46, 68.96,
  70.26, 71.32, 72.4, 72.94, 73.54, 74.4, 75.82, 76.68, 77.34, 79.02, 79.64, 80.42, 82.02, 82.72, 83.84, 85.3, 86.56, 87.48];
export const rainAt = (f: number) => ["lineup", "virus", "alyssa", "grace", "y2003"].includes(shotAt(f).crowd);

const FLASHES: [number, number][] = [[S(BITE), 0.8], [S(RELEASE), 0.5], [S(GONE), 1.0], [S(CURE), 1.0], [S(CURE + 0.35), 0.7], [S(SHUT), 0.35]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** the bad ending: the helicopter's cabin light pulses red */
export const alarmAt = (f: number) => { const t = f / FPS; return t > T.vence && t < T.tudo ? 0.5 + 0.5 * Math.sin(t * 9) : 0; };
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** BARX bar, RUX street, LABX lab, HOSX hospital, UNX university, HX hotel hall, HPX helipad */
const BARX = 5000, RUX = 6000, LABX = 7000, HOSX = 7100, UNX = 7200, HX = 200, HPX = 3600;
// unused template sets (kept so shared modules compile)
const CX = 260, LX = 320, DX = 620, KX = 800, QX = 1000, FX = 1200, WX = 1400, GX = 1600, MX = 2000, SX = 2400, BTX = 3200;
const STX = 4000, NX = -1200, BX = HX, OX = DX, RX = 500, CHX = 720, TX = -400, IX = -800, VX = -1600, VOX = -2300;
export const DY = 4;
export const SEA_Y = -0.3;
export const ISLAND: V3 = [HPX + 60, 0, -260];
export const WRECK: V3 = [0, -80, 0];
export const PAD: V3 = [HPX, 0.6, -4];
/** the bar door: hinge on the back wall (x BARX + 3.2 .. 4.4, z -5); outside, the zombie waits at z -6.3 */
export const DOOR: V3 = [BARX + 3.2, 0, -5];
export const doorAt = (t: number) => -1.35 * easeOut(clamp01((t - OPEN) / 0.45)); // rotation (rad), swings into the bar
/** the seats of the eight in front of the counter (two rows, staggered, >= 0.55 m apart) */
export const SEATS: V3[] = [
  [BARX - 2.6, 0, -1.7], [BARX - 1.5, 0, -1.7], [BARX - 0.4, 0, -1.7], [BARX + 0.7, 0, -1.7],
  [BARX - 2.05, 0, -0.5], [BARX - 0.95, 0, -0.5], [BARX + 0.15, 0, -0.5], [BARX + 1.25, 0, -0.5],
];
/** the eight in a row across the street (x step 0.8) */
export const ROW = (i: number): V3 => [RUX - 2.8 + i * 0.8, 0, 0];
export const BELL: V3 = [0, -80, 0];
export const CASTLE: V3 = [0, -80, 0];
export const bellAt = (_f: number) => 0;
export type Car = { pos: V3; yaw: number; vis: boolean };
export const carAt = (_f: number): Car => ({ pos: [0, -80, 0], yaw: 0, vis: false });
export type Jet = { pos: V3; yaw: number; roll: number; vis: boolean };
export const SEA = -4;
export const jetAt = (_f: number): Jet => ({ pos: [0, -80, 0], yaw: 0, roll: 0, vis: false });
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean; door: number };
const NOHELI: Heli = { pos: [0, -80, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false, door: 1 };
/** the rescue helicopter: wobbling in the dark (bad ending), waiting on the pad with the door open, door shut, lift-off at dawn.
 *  door: 0 = open, 1 = shut (the side door slides along z) */
export const heliAt = (f: number): Heli => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c === "bad") { const k = clamp01((t - T.sem) / (T.tudo - T.sem));
    return { pos: [HPX + 2 + 3 * k, 9 + Math.sin(t * 2.3) * 0.6 - 2 * k * k, -22], yaw: 0.6 + 0.4 * Math.sin(t * 1.7), pitch: 0.1, roll: 0.35 * Math.sin(t * 3.1),
      vis: true, rotor: t * 40, smoke: false, door: 1 }; }
  if (c === "board") return { pos: PAD, yaw: 0, pitch: 0, roll: 0, vis: true, rotor: t * 30, smoke: false, door: smooth((t - SHUT) / 0.35) };
  if (c === "lift") { const k = glide(clamp01((t - T.cura) / 1.6));
    return { pos: L3(PAD, [HPX + 2, 9, -16], k), yaw: 0.2 * k, pitch: 0.15 * k, roll: 0, vis: true, rotor: t * 40, smoke: false, door: 1 }; }
  if (c === "endq") { const k = clamp01((t - T.qual) / (TOTAL / FPS - T.qual));
    return { pos: L3([HPX + 4, 12, -22], [HPX + 30, 22, -90], k), yaw: 0.35, pitch: 0.18, roll: -0.08, vis: true, rotor: t * 40, smoke: false, door: 1 }; }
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
const B = (c: Crowd, ...beats: [number, Cam, Cam, number][]) => (f: number) => {
  const s = SHOTS[sid(c) - 1];
  let i = 0; while (i + 1 < beats.length && f >= S(beats[i + 1][0])) i++;
  const a = Math.max(s.a, S(beats[i][0]));
  return hold(beats[i][1], (f - a) / FPS, beats[i][3] ?? 0.04);
};
const P1 = (t: number, c: Cam, push = 0.04): [number, Cam, Cam, number] => [t, c, c, push];
/** close of an adult (rule 33: camera ~2.6 m, fov 44, whole head, label clear) */
const close = (x: number, z: number, y = 0, sc = 1): Cam => C([x, 1.15 * sc + y, z + 2.6 * sc], [x, 1.0 * sc + y, z], 44);
/** a wide of the eight on the street */
const wide8 = C([RUX, 2.0, 12.5], [RUX, 1.1, 0], 50);
export const seatOf = (p: { pos: V3; yaw: number }): V3 => [p.pos[0], 1.0, p.pos[2]];
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // inside the bar, looking at the door: a shape behind its window (frame in the frame), then it opens
  door: B("door",
    P1(0, C([BARX + 1.4, 1.5, 0.6], [BARX + 3.8, 1.35, -5], 44), 0.04),
    P1(T.quem, C([BARX + 2.6, 1.45, -1.4], [BARX + 3.8, 1.3, -5.2], 44), 0.07)),
  // the eight at the counter, unaware
  bar: B("bar",
    P1(T.no, C([BARX - 0.6, 1.7, 5.0], [BARX - 0.6, 1.0, -1.6], 52)),
    P1(T.oito, C([BARX + 2.6, 1.8, 5.8], [BARX - 0.7, 1.0, -1.2], 46), 0.05)),
  // the zombie walks up to Will; the attack is a flash on the group's faces
  will: B("will",
    P1(T.homem, C([BARX + 2.4, 1.5, 0.6], [BARX + 1.8, 1.05, -4.0], 46)),
    P1(T.ataca, close(BARX - 0.4, -0.5), 0.08),
    P1(T.noite, C([BARX - 0.6, 1.7, 5.0], [BARX - 0.6, 1.0, -1.6], 52), 0.06)),
  // the street: one close per name, then the eight together
  lineup: B("lineup",
    P1(T.policial, close(ROW(0)[0], 0), 0.06), P1(T.faztudo, close(ROW(1)[0], 0), 0.06), P1(T.seguranca, close(ROW(2)[0], 0, 0, 1.08), 0.06),
    P1(T.reporter, close(ROW(3)[0], 0), 0.06), P1(T.garconete, close(ROW(4)[0], 0), 0.06), P1(T.estudante, close(ROW(5)[0], 0), 0.06),
    P1(T.metro, close(ROW(6)[0], 0), 0.06), P1(T.cirurgiao, close(ROW(7)[0], 0), 0.06),
    P1(T.ninguem, wide8, 0.05)),
  // Jim looks at his hand: the virus is already in them
  virus: B("virus",
    P1(T.todos, C([ROW(6)[0] - 0.2, 1.2, 2.2], [ROW(6)[0] - 0.1, 0.95, 0], 44), 0.07)),
  // the cold lab: three of them run toward us
  lab: B("lab", P1(T.fogem, C([LABX, 1.7, 5.2], [LABX, 1.3, -6], 50), 0.05)),
  // the hospital room: leeches on the walls and the bed
  hosp: B("hosp", P1(T.hospital, C([HOSX + 0.9, 1.6, 3.0], [HOSX - 0.6, 1.1, -4], 54), 0.05)),
  // the hotel hall on fire
  hotel: B("hotel", P1(T.hotel, C([HX, 1.7, 5.2], [HX, 1.5, -6], 52), 0.05)),
  // Yoko: she worked for Umbrella and does not remember
  yoko: B("yoko",
    P1(T.yoko, C([LABX + 0.4, 1.35, 1.6], [LABX, 1.0, -1.5], 48)),
    P1(T.nada, close(LABX, -1.5), 0.07)),
  // Alyssa, the reporter
  alyssa: B("alyssa",
    P1(T.alyssa, close(RUX - 1.0, 1.0), 0.05),
    P1(T.apagada, C([RUX - 0.4, 1.4, 4.4], [RUX - 1.0, 1.0, 1.0], 46), 0.05)),
  // the only confirmed survivor, Grace's mother
  grace: B("grace",
    P1(T.ela, C([RUX - 0.4, 1.4, 4.4], [RUX - 1.0, 1.0, 1.0], 46)),
    P1(T.mae, close(RUX - 1.0, 1.0), 0.09)),
  // 2003: the eight together (the banner sits low)
  y2003: B("y2003",
    P1(T.re, wide8),
    P1(T.foi, C([RUX - 3.2, 0.9, 6.5], [RUX - 0.4, 1.4, 0], 48), 0.05),
    P1(T.vendeu, close(ROW(0)[0], 0), 0.07)),
  // George leads the group to the university
  univ: B("univ",
    P1(T.dias, C([UNX, 1.6, -5.0], [UNX, 1.1, 1.5], 50)),
    P1(T.amigo, C([UNX, 1.15, -3.1], [UNX, 1.0, -0.5], 44), 0.07)),
  // Peter is dead: an empty desk, and on it the vaccine
  daylight: B("daylight",
    P1(T.morto, C([UNX + 1.5, 1.25, -0.2], [UNX + 1.5, 0.8, -1.6], 40), 0.05),
    P1(T.ex, close(UNX - 0.4, -5.4), 0.06),
    P1(T.daylight, C([UNX + 1.2, 1.2, -0.1], [UNX + 1.4, 0.85, -1.6], 38), 0.08)),
  // the Thanatos
  thanatos: B("thanatos",
    P1(T.esse, C([UNX, 1.9, 1.4], [UNX, 1.4, -6], 46)),
    P1(T.thanatos, C([UNX + 0.1, 1.2, -2.9], [UNX + 0.5, 1.75, -6.0], 50), 0.08)),
  // the cure
  cure: B("cure",
    P1(T.melhor, close(UNX + 0.35, -1.2), 0.06),
    P1(T.usam, C([UNX, 1.7, -1.0], [UNX, 1.5, -6], 50), 0.08)),
  // the bad ending: the helicopter lurches in the dark
  bad: B("bad", P1(T.sem, C([HPX - 4, 3.0, 8], [HPX + 3, 8.5, -22], 46), 0.05)),
  // dawn on the pad: they walk to the helicopter (camera recedes), then the door closes on the cure
  board: B("board",
    P1(T.tudo, C([HPX + 6.6, 2.7, 8.6], [HPX + 1.4, 1.4, -3.5], 46), 0.04),
    P1(T.fechando, C([HPX + 4.6, PAD[1] + 1.6, PAD[2] + 1.8], [HPX + 0.95, PAD[1] + 1.2, PAD[2]], 44), 0.07)),
  lift: B("lift", P1(T.cura, C([HPX - 4, 3.5, 12], [HPX + 2, 5, -10], 48), 0.05)),
  endq: B("endq", P1(T.qual, C([HPX - 2, 3, 6], [HPX + 8, 14, -40], 50), 0.04)),
};
/** impact shakes (s) */
const KICKS = [BITE, RELEASE, CURE];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  door: "bar", bar: "bar", will: "bar", lineup: "street", virus: "street", lab: "lab", hosp: "hosp", hotel: "hall", yoko: "lab",
  alyssa: "street", grace: "street", y2003: "street", univ: "univ", daylight: "univ", thanatos: "univ", cure: "univ",
  bad: "pad", board: "pad", lift: "pad", endq: "pad",
};
export const placeOf = (c: Crowd) => PLACE[c];
const WHIP = 5; // frames on each side of the cut
/** whip angle (rad) at frame f of shot id: spins out of the old place, the cut lands mid-spin, spins in on the new one */
export const whipAt = (id: number, f: number) => {
  const s = SHOTS[id - 1], nx = SHOTS[id], pv = SHOTS[id - 2];
  if (nx && PLACE[nx.crowd] !== PLACE[s.crowd] && f >= s.b - WHIP) { const u = (f - (s.b - WHIP) + 1) / WHIP; return 0.9 * u * u; }
  if (pv && PLACE[pv.crowd] !== PLACE[s.crowd] && f < s.a + WHIP) { const u = 1 - (f - s.a) / WHIP; return -0.9 * u * u; }
  return 0;
};
/** the camera of a shot without whip or shake */
export const baseCam = (id: number, f: number): Cam => CAMS[SHOTS[id - 1].crowd](f);
/** the boarding shot recedes slowly behind the walkers (rule 32) */
const recede = (c: Cam, f: number): Cam => {
  const t = f / FPS;
  if (shotAt(f).crowd !== "board" || t >= T.fechando) return c;
  const k = clamp01((t - T.tudo) / (T.fechando - T.tudo)) * 0.12, d = [c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]];
  return { ...c, pos: [c.pos[0] + d[0] * k, c.pos[1] + d[1] * k, c.pos[2] + d[2] * k] };
};
export const camAt = (id: number, f: number): Cam => {
  let c = recede(baseCam(id, f), f);
  const w = whipAt(id, f);
  if (w) { const d = [c.look[0] - c.pos[0], c.look[2] - c.pos[2]], ca = Math.cos(w), sa = Math.sin(w);
    c = { ...c, look: [c.pos[0] + d[0] * ca - d[1] * sa, c.look[1], c.pos[2] + d[0] * sa + d[1] * ca], roll: c.roll + 0.08 * Math.sign(w) * Math.abs(w) }; }
  const k = kickAt(f / FPS) * 0.06;
  return k ? { ...c, pos: [c.pos[0] + k, c.pos[1] + k * 0.6, c.pos[2]], roll: c.roll + k * 0.3 } : c;
};
/** the light changes with the emotion (kit comum 10: paletaNoTempo): the tint slides to a new one in ~1.2 s */
const MOOD: Partial<Record<Crowd, { t: number; to: C3 }>> = {
  door: { t: OPEN, to: [1.2, 0.66, 0.66] },               // the door opens: red
  daylight: { t: T.daylight, to: [0.8, 1.15, 1.0] },       // the vaccine glows: green-cyan
  cure: { t: CURE, to: [1.18, 1.06, 0.9] },               // the cure: warm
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
  { f: S(T.ataca), cInf: 3, focus: () => [BARX - 0.4, 1.0, -0.5] },
  { f: S(T.noite), cInf: 0 },
  ...[T.policial, T.faztudo, T.seguranca, T.reporter, T.garconete, T.estudante, T.metro, T.cirurgiao].map((t, i) => ({ f: S(t), cInf: 3, focus: () => [ROW(i)[0], 1.0, 0] as V3 })),
  { f: S(T.ninguem), cInf: 0 },
  { f: S(T.nada), cInf: 3, focus: () => [LABX, 1.0, -1.5] },
  { f: S(T.alyssa), cInf: 3, focus: () => [RUX - 1.0, 1.0, 1.0] },
  { f: S(T.apagada), cInf: 0 },
  { f: S(T.mae), cInf: 3, focus: () => [RUX - 1.0, 1.0, 1.0] },
  { f: S(T.re), cInf: 0 },
  { f: S(T.vendeu), cInf: 3, focus: () => [ROW(0)[0], 1.0, 0] },
  { f: S(T.dias), cInf: 0 },
  { f: S(T.morto), cInf: 3, focus: () => [UNX + 1.5, 0.8, -1.6] },
  { f: S(T.ex), cInf: 3, focus: () => [UNX - 0.4, 1.0, -5.4] },
  { f: S(T.daylight), cInf: 3, focus: () => [UNX + 1.4, 0.85, -1.6] },
  { f: S(T.esse), cInf: 0 },
  { f: S(T.melhor), cInf: 3, focus: () => [UNX + 0.35, 1.0, -1.2] },
  { f: S(T.usam), cInf: 0 },
  { f: S(T.fechando), cInf: 3, focus: () => [HPX + 0.95, PAD[1] + 1.3, PAD[2]] },
  { f: S(T.cura), cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, VOX, BX, DX, QX, FX, WX, GX, MX, BTX, HPX, STX, NX, S, L3, BARX, RUX, LABX, HOSX, UNX };

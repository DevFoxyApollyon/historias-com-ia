// "O próprio governo mirou nela: a história de Resident Evil Dead Aim" (2D characters in a 3D world, game-look outfits
// in the channel's round style). Timeline synced to the narration (audio/games/resident-evil-dead-aim/, 93.5 s, Whisper words).
// Sets: the liner Spencer Rain on a night sea (SX 2400: foredeck, superstructure, the island ahead at +z), the ballroom (200),
// the ship corridor (260), the Umbrella base on the island (factory 800, white lab 320) and the lifeboat at dawn (BTX 3200).
export const FPS = 30;
export const TOTAL = 2832; // 94.4 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/resident-evil-dead-aim/palavras.json
export const T = {
  tatuagem: 0.2, sabe: 2.8, governo: 3.7, chip0: 4.8, y2002: 6.3, quatro: 7.7, navio: 9.9, umbrella: 10.8, ex: 12.5, morpheus: 14.1, roubou: 15.2,
  soltou: 16.4, passageiros: 18.0, zumbis: 19.0, ameaca: 20.2, misseis: 20.9, eua: 22.5, china: 23.5, bilhoes: 25.0, americanos: 26.7, bruce: 28.2,
  chinaf: 29.4, fong: 30.8, governos: 31.8, juntos: 34.0, mas: 34.7, escolha0: 36.0, captura: 37.3, granada: 38.9, salva: 39.8, ferido: 41.0,
  injeta: 42.1, virus: 43.4, corpo: 44.5, mudar: 45.9, bate: 46.8, ilha: 47.3, base: 48.2, monstros: 50.0, la: 51.6, pagar: 52.8, apagar: 54.4,
  satelite: 56.4, mira: 56.9, tira: 59.6, tempo: 60.5, para: 61.6, re: 62.4, ps2: 65.2, era: 66.4, pistola: 67.0, anda: 68.5, primeira: 70.2,
  fim: 71.0, pega: 72.0, escolha: 73.3, salvar: 74.6, missao: 76.2, escolhe: 77.1, derrota: 78.2, explode: 80.0, fogem: 81.4, bote: 82.0,
  tatuagem2: 83.6, marca: 86.0, quem: 86.8, salvou: 87.0, proibiu: 89.3, qual: 91.2, comenta: 93.1,
};
export const GRENADE = T.granada;  // Fong's grenade frees Bruce
export const MUTATE = T.mudar;     // the body starts to change
export const AIM = T.mira;         // the satellite aims at the chip
export const CHOICE = T.escolhe;   // he chooses Fong
export const BLAST = T.explode;    // the base explodes
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, SHOOT = 999, FAKE = 999, SHOT = SHOOT, CRASH = 999, KILL = 999, CUT = SHOOT;
export const ENTER = 999, PUSH = 999, GONE = 999, REVEAL = 999, SHATTER = 999, WIN = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "tattoo" | "ship" | "morpheus" | "zombies" | "ransom" | "bruce" | "fong" | "forbidden" | "grenade" | "virus" | "island"
  | "betrayal" | "chip" | "intime" | "y2003" | "choice" | "chooses" | "boat" | "endq";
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
  ["tattoo", 0, T.y2002, "golden", false, P.noite_azul],
  ["ship", T.y2002, T.ex, "golden", false, P.neon_roxo],
  ["morpheus", T.ex, T.passageiros, "golden", true, P.teatro_vermelho],
  ["zombies", T.passageiros, 20.0, "golden", true, P.carro_noite],
  ["ransom", 20.0, T.americanos, "golden", true, P.piscina_ciano],
  ["bruce", T.americanos, T.chinaf, "golden", false, P.noite_azul],
  ["fong", T.chinaf, T.governos, "golden", true, P.neon_roxo],
  ["forbidden", T.governos, 36.9, "golden", true, P.cozinha_creme],
  ["grenade", 36.9, T.ferido, "golden", false, P.teatro_vermelho],
  ["virus", T.ferido, T.ilha - 0.5, "golden", false, P.carro_noite],
  ["island", T.ilha - 0.5, T.la, "golden", false, P.piscina_ciano],
  ["betrayal", T.la, T.satelite, "golden", true, P.noite_azul],
  ["chip", T.satelite, 58.8, "golden", true, P.teatro_vermelho],
  ["intime", 58.8, T.re, "golden", true, P.tarde_dourada],
  ["y2003", T.re, T.fim, "golden", true, P.cozinha_creme],
  ["choice", T.fim, 76.9, "golden", true, P.teatro_vermelho],
  ["chooses", 76.9, T.fogem - 0.3, "golden", true, P.fogo],
  ["boat", T.fogem - 0.3, T.qual, "day", false, P.amanhecer_rosa, true],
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
export const SUBT = [0, 0.8, 2.5, 3.3, 4.2, 6.3, 7.7, 8.5, 9.8, 11.1, 12.5, 14.1, 15.2, 16.4, 18.0, 18.7, 20.0, 20.6, 22.1, 23.2, 24.5, 26.7, 27.8, 29.4,
  30.4, 31.8, 32.7, 33.6, 34.7, 35.4, 36.9, 38.8, 39.8, 41.0, 41.7, 43.2, 43.9, 45.0, 46.4, 48.0, 49.1, 50.4, 51.6, 52.8, 53.9, 56.3, 57.2, 58.8,
  60.3, 60.8, 62.4, 63.9, 64.9, 66.4, 66.9, 68.2, 69.5, 71.0, 71.8, 72.8, 74.6, 75.3, 76.9, 77.8, 79.7, 81.1, 81.8, 83.4, 85.1, 86.4, 87.7, 88.9,
  90.0, 91.2, 92.1, 93.1];
export const rainAt = (f: number) => ["tattoo", "bruce", "grenade", "virus"].includes(shotAt(f).crowd);

const FLASHES: [number, number][] = [[S(GRENADE), 0.9], [S(MUTATE), 0.4], [S(AIM), 0.5], [S(T.tira), 0.4], [S(CHOICE), 0.5], [S(BLAST), 1.0], [S(T.marca), 0.3]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** the base's alarm pulses red from the satellite lock until the blast */
export const alarmAt = (f: number) => { const t = f / FPS; return (t > AIM && t < T.re) || (t > T.fim && t < T.fogem) ? 0.5 + 0.5 * Math.sin(t * 9) : 0; };
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** HX ballroom, CX ship corridor, LX white lab, KX the base (factory), SX the liner (deck at DY), BTX the lifeboat on the sea */
const HX = 200, CX = 260, LX = 320, DX = 620, KX = 800, QX = 1000, FX = 1200, WX = 1400, GX = 1600, MX = 2000, SX = 2400, BTX = 3200;
const BX = HX, OX = DX, RX = 500, CHX = 720, TX = -400, IX = -800, VX = -1600, VOX = -2300;
export const DY = 4;          // the liner's deck height
export const SEA_Y = -0.3;    // the sea surface
export const ISLAND: V3 = [SX, 0, 320];
export const BELL: V3 = [0, -80, 0];
export const CASTLE: V3 = [0, -80, 0];
export const bellAt = (_f: number) => 0;
export type Car = { pos: V3; yaw: number; vis: boolean };
export const carAt = (_f: number): Car => ({ pos: [0, -80, 0], yaw: 0, vis: false });
export type Jet = { pos: V3; yaw: number; roll: number; vis: boolean };
export const SEA = -4;
export const jetAt = (_f: number): Jet => ({ pos: [0, -80, 0], yaw: 0, roll: 0, vis: false });
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
/** the rescue helicopter comes in over the sea at the end */
export const heliAt = (f: number): Heli => {
  const t = f / FPS, c = shotAt(f).crowd;
  if ((c !== "boat" && c !== "endq") || t < T.proibiu - 0.6) return { pos: [0, -80, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false };
  const k = glide(clamp01((t - T.proibiu + 0.6) / 3.2));
  return { pos: L3([BTX + 26, 18, -44], [BTX + 7, 9, -16], k), yaw: -2.6, pitch: 0.12 * (1 - k), roll: 0, vis: true, rotor: t * 40, smoke: false };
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
const P1 = (t: number, c: Cam, push = 0.04): [number, Cam, Cam, number] => [t, c, c, push];
/** close of an adult (rule 33 + user's PASSO 2: camera ~2.6 m, fov 44, whole head, label clear) */
const close = (x: number, z: number, y = 0): Cam => C([x, 1.15 + y, z + 2.6], [x, 1.0 + y, z], 44);
export const seatOf = (p: { pos: V3; yaw: number }): V3 => [p.pos[0], 1.0, p.pos[2]];
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // the tattoo on an agent's arm (insert card), then her face in the rain on deck
  tattoo: B("tattoo",
    P1(0, C([SX, DY + 1.3, 24], [SX, DY + 1.25, 18], 40)),
    P1(T.governo, close(SX + 0.3, 17, DY), 0.06)),
  // 2002: the liner at night on the open sea
  ship: B("ship",
    P1(T.y2002, C([SX + 75, 5, 95], [SX, 6, 0], 40), 0.05),
    P1(T.navio, C([SX + 32, 11, 48], [SX, 7, 0], 44), 0.06)),
  // Morpheus in the ballroom with the stolen virus
  morpheus: B("morpheus",
    P1(T.ex, C([HX + 0.3, 1.6, 3.8], [HX + 0.2, 1.0, -1.6], 46)),
    P1(T.roubou, close(HX + 0.2, -1.6), 0.08)),
  // the passengers turn
  zombies: B("zombies",
    P1(T.passageiros, C([CX, 1.5, 1.5], [CX, 1.0, -8], 48), 0.06)),
  // the ransom: missiles on the base screen
  ransom: B("ransom",
    P1(20.0, C([KX, 1.6, 4.2], [KX, 1.4, -3], 48)),
    P1(T.bilhoes, close(KX + 0.6, -1.0), 0.08)),
  // the American agent comes over the deck
  bruce: B("bruce",
    P1(T.americanos, C([SX - 0.3, DY + 1.5, 22], [SX - 0.5, DY + 1.0, 15], 46)),
    P1(T.bruce, close(SX - 0.6, 16, DY), 0.06)),
  // the Chinese agent in the corridor
  fong: B("fong",
    P1(T.chinaf, close(CX + 0.3, -2.5), 0.06)),
  // forbidden to work together
  forbidden: B("forbidden",
    P1(T.governos, C([HX, 1.6, 6.2], [HX, 1.0, 0], 46)),
    P1(T.mas, close(HX - 0.8, 0), 0.06),
    P1(T.escolha0, close(HX + 0.8, 0), 0.06)),
  // Morpheus holds Bruce; Fong's grenade frees him
  grenade: B("grenade",
    P1(36.9, C([SX + 0.2, DY + 1.6, 21.5], [SX, DY + 1.0, 16], 48)),
    P1(T.salva, close(SX - 0.3, 16, DY), 0.08)),
  // hurt, Morpheus injects the new virus: his body starts to change
  virus: B("virus",
    P1(T.ferido, C([SX + 0.5, DY + 1.5, 18.6], [SX + 0.5, DY + 1.0, 14], 46)),
    P1(T.injeta, close(SX + 0.5, 14, DY), 0.06),
    P1(T.mudar, close(SX + 0.5, 14, DY), 0.1)),
  // the ship hits an island; the base where failed monsters were thrown
  island: B("island",
    P1(T.ilha - 0.5, C([SX, DY + 6.5, -9.4], [SX, 6, 300], 38), 0.05),
    P1(T.base, C([KX, 1.8, 4.6], [KX, 1.2, -4], 50), 0.06)),
  // China decides to pay and erase its own agent
  betrayal: B("betrayal",
    P1(T.la, close(KX - 0.5, -0.4), 0.06),
    P1(T.apagar, C([KX, 1.5, 3.6], [KX, 1.0, -0.4], 46), 0.06)),
  // the satellite aims at the chip
  chip: B("chip",
    P1(T.satelite, close(KX - 0.5, -0.4), 0.08)),
  // in time: the chip comes out, the satellite stops
  intime: B("intime",
    P1(58.8, C([LX - 0.4, 1.3, 1.9], [LX - 0.4, 1.25, -0.6], 40), 0.06),
    P1(T.para, C([LX, 1.5, 3.4], [LX, 1.0, -0.3], 46), 0.05)),
  // 2003: a light-gun game
  y2003: B("y2003",
    P1(T.re, C([LX + 0.2, 1.1, 3.6], [LX, 0.4, -0.3], 46)),
    P1(T.anda, C([LX + 0.4, 1.4, 3.4], [LX, 1.0, -0.6], 46), 0.05),
    P1(T.primeira, close(LX - 0.3, -0.3), 0.06)),
  // the choice: her or the mission
  choice: B("choice",
    P1(T.fim, C([KX - 0.2, 1.6, 4.4], [KX - 0.2, 1.0, -0.3], 48)),
    P1(T.escolha, close(KX - 1.4, 0.4), 0.06),
    P1(T.salvar, close(KX, -0.4), 0.06),
    P1(T.missao, close(KX + 0.9, -0.7), 0.08)),
  // he chooses Fong; the base explodes
  chooses: B("chooses",
    P1(76.9, C([KX - 0.6, 1.3, 2.8], [KX - 0.6, 1.05, 0.0], 44), 0.08),
    P1(T.explode, C([KX, 1.5, 4.6], [KX, 1.0, -2], 48), 0.08)),
  // the lifeboat at dawn; the tattoo became just a mark; the rescue comes
  boat: B("boat",
    P1(T.fogem - 0.3, C([BTX + 6, 2.2, 9], [BTX, 0.8, 0], 44)),
    P1(T.tatuagem2, C([BTX + 0.45, 1.2, 2.3], [BTX + 0.45, 1.15, -0.2], 40), 0.06),
    P1(T.quem, C([BTX, 1.2, 2.9], [BTX, 1.05, 0], 44), 0.05),
    P1(T.proibiu, C([BTX - 1, 1.6, 6], [BTX + 8, 8, -20], 50), 0.05)),
  // which Resident Evil next?
  endq: M("endq", C([BTX + 0.2, 1.2, 2.9], [BTX, 1.05, 0], 44), C([BTX + 0.2, 1.2, 2.9], [BTX, 1.05, 0], 44)),
};
/** impact shakes (s) */
const KICKS = [GRENADE, MUTATE, AIM, CHOICE, BLAST];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  tattoo: "deck", ship: "sea", morpheus: "hall", zombies: "corr", ransom: "factory", bruce: "deck", fong: "corr", forbidden: "hall", grenade: "deck",
  virus: "deck", island: "deck", betrayal: "factory", chip: "factory", intime: "lab", y2003: "lab", choice: "factory", chooses: "factory", boat: "boat", endq: "boat",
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
  virus: { t: T.mudar, to: [1.15, 0.6, 0.9] },          // the mutation: sick magenta
  betrayal: { t: T.apagar, to: [1.2, 0.66, 0.68] },     // "erase its own agent": it goes red
  intime: { t: T.para, to: [1.18, 1.02, 0.84] },        // the satellite stops: it warms
  boat: { t: T.marca, to: [1.18, 1.0, 0.86] },          // just a mark: sunrise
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
  { f: 0, cInf: 4, focus: () => [SX, DY + 1.25, 20.5] },
  { f: S(T.governo), cInf: 3, focus: () => [SX + 0.3, DY + 1.0, 17] },
  { f: S(T.y2002), cInf: 0 },
  { f: S(T.roubou), cInf: 3, focus: () => [HX + 0.2, 1.0, -1.6] },
  { f: S(T.passageiros), cInf: 0 },
  { f: S(T.bilhoes), cInf: 3, focus: () => [KX + 0.6, 1.0, -1.0] },
  { f: S(T.americanos), cInf: 0 },
  { f: S(T.bruce), cInf: 3, focus: () => [SX - 0.6, DY + 1.0, 16] },
  { f: S(T.chinaf), cInf: 3, focus: () => [CX + 0.3, 1.0, -2.5] },
  { f: S(T.governos), cInf: 0 },
  { f: S(T.injeta), cInf: 3, focus: () => [SX + 0.5, DY + 1.0, 14] },
  { f: S(T.ilha - 0.5), cInf: 0 },
  { f: S(T.la), cInf: 3, focus: () => [KX - 0.5, 1.0, -0.4] },
  { f: S(T.apagar), cInf: 0 },
  { f: S(T.satelite), cInf: 3, focus: () => [KX - 0.5, 1.0, -0.4] },
  { f: S(58.8), cInf: 4, focus: () => [LX - 0.4, 1.25, 0.6] },
  { f: S(T.para), cInf: 0 },
  { f: S(T.escolha), cInf: 3, focus: () => [KX - 1.4, 1.0, 0.4] },
  { f: S(76.9), cInf: 0 },
  { f: S(T.tatuagem2), cInf: 4, focus: () => [BTX + 0.45, 1.15, 1.2] },
  { f: S(T.quem), cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, VOX, BX, DX, QX, FX, WX, GX, MX, BTX, S, L3 };
export const WRECK: V3 = [0, -50, 0];

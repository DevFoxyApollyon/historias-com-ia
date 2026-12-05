// "Resident Evil 6: a arma apontada para o amigo" (2D characters in a 3D world, game-look outfits in the channel's round style).
// Timeline synced to the narration (audio/resident-evil-6/, 86 s of speech, words from Whisper).
// Sets on x: hall = the speech hall (200), lab (320), office (620), Tall Oaks in the rain (1000), China neon street (1200),
// snow trail with a cabin (1400), the rooftop (1600), the crossroads at dawn (1800).
// Light keys: "day" = night outdoors, "golden" = indoors. Per shot: tint (one palette per scene), dawn sky.
export const FPS = 30;
export const TOTAL = 2610; // 87 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/resident-evil-6/texto.json
export const T = {
  y2013: 4.94, benford: 6.36, world: 7.78, truth: 8.8, leon: 11.05, friend: 12.42, speech: 13.71, spread: 14.96, virusC: 16.62,
  monster: 17.92, choice: 19.5, shoot: 21.1, beside: 21.96, helena: 22.84, knows: 24.32, simmons: 25.95, advisor: 27.96, hide: 29.4,
  price: 31.96, cross: 33.35, city: 34.7, other: 36.64, chris: 38.02, piers: 39.0, jake: 40.54, cure: 41.84, wesker: 43.63, ada: 45.08,
  middle: 46.2, notada: 47.55, copy: 49.1, bysim: 49.98, four: 51.44, cross4: 52.3, beast: 54.02, another: 55.34, ends: 56.3,
  sacrifice: 58.11, save: 59.3, jakesherry: 60.58, escape: 61.5, game: 63.14, y2012: 64.1, ps3: 65.58, xbox: 66.46, campaigns: 68.68,
  seven: 69.86, sold: 71.92, launch: 74.26, record: 75.82, end: 77.35, lost: 78.06, told: 79.08, gun: 81.06, thistime: 81.72,
  down: 82.68, you: 83.83, which: 84.58,
};
export const SHOOT = T.shoot + 0.12; // Leon fires
export const KILL = T.ends + 0.8; // the last shot at the monster
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, BLAST = KILL, SHOT = SHOOT, CRASH = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "hook" | "speech" | "virus" | "monster" | "friend" | "helena" | "simmons" | "cross" | "chris" | "jake" | "ada"
  | "night" | "piers" | "escape" | "facts" | "quatro" | "lesson" | "end";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
// one palette per scene (comum/clima PALETAS), as a light tint on the world and the cards
const P: Record<string, C3> = {
  noite_azul: [0.62, 0.68, 0.98], tarde_dourada: [1.16, 0.98, 0.78], teatro_vermelho: [1.25, 0.62, 0.64], carro_noite: [1.05, 0.8, 0.82],
  neon_roxo: [0.95, 0.74, 1.18], neve_lilas: [0.9, 0.86, 1.12], piscina_ciano: [0.72, 1.0, 1.16], cozinha_creme: [1.08, 1.04, 0.94],
  amanhecer_rosa: [1.1, 0.94, 0.98], fundo_mar: [0.6, 0.78, 1.18],
};
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["hook", 0, T.y2013, "golden", true, P.noite_azul],
  ["speech", T.y2013, T.speech, "golden", true, P.tarde_dourada],
  ["virus", T.speech, T.monster, "golden", true, P.tarde_dourada],
  ["monster", T.monster, T.choice, "golden", true, P.teatro_vermelho],
  ["friend", T.choice, T.beside, "golden", true, P.teatro_vermelho],
  ["helena", T.beside, T.simmons, "day", false, P.carro_noite],
  ["simmons", T.simmons, T.cross, "golden", true, P.neon_roxo],
  ["cross", T.cross, T.other, "day", false, P.carro_noite],
  ["chris", T.other, T.jake, "day", false, P.neon_roxo],
  ["jake", T.jake, T.ada, "day", false, P.neve_lilas],
  ["ada", T.ada, T.four, "golden", true, P.piscina_ciano],
  ["night", T.four, T.sacrifice, "day", false, P.carro_noite],
  ["piers", T.sacrifice, T.jakesherry, "golden", true, P.fundo_mar],
  ["escape", T.jakesherry, T.game, "day", false, P.neve_lilas, true],
  ["facts", T.game, T.campaigns, "day", false, P.tarde_dourada, true],
  ["quatro", T.campaigns, T.end, "golden", true, P.cozinha_creme],
  ["lesson", T.end, T.you, "day", false, P.amanhecer_rosa, true],
  ["end", T.you, TOTAL / FPS, "day", false, P.amanhecer_rosa, true],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
/** subtitle start times (s), from texto.json: faces change with each subtitle (cast.ts ex()) */
export const SUBT = [0.05, 1.22, 2.76, 3.24, 4.94, 6.36, 7.78, 8.8, 11.05, 12.42, 13.71, 14.96, 16.62, 17.92, 19.5, 21.1, 21.96, 22.84, 24.32, 25.95, 27.96, 29.4, 31.96, 33.35, 34.7, 36.64, 38.02, 39.0, 40.54, 41.84, 43.63, 45.08, 46.2, 47.55, 49.1, 49.98, 51.44, 52.3, 54.02, 55.34, 56.3, 58.11, 59.3, 60.58, 61.5, 63.14, 64.1, 65.58, 66.46, 68.68, 69.86, 71.92, 74.26, 75.82, 77.35, 78.06, 79.08, 79.82, 81.06, 81.72, 82.68, 83.83, 84.58];
/** rain in Tall Oaks; it stops when Simmons falls (the rooftop) */
export const rainAt = (f: number) => { const c = shotAt(f).crowd; return c === "helena" || c === "cross" || (c === "night" && f < S(KILL + 0.5)); };

const FLASHES: [number, number][] = [[S(SHOOT), 0.8], [S(T.beast + 0.3), 0.35], [S(KILL), 0.7]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
/** the alarm: a red pulse in the hall once the virus spreads */
export const alarmAt = (f: number) => {
  const c = shotAt(f).crowd, t = f / FPS;
  if ((c === "virus" && t > T.virusC) || c === "monster") return 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 1.1);
  return 0;
};
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const HX = 200, CX = 260, LX = 320, RX = 500, KX = 560, OX = 620, CHX = 720, TX = -400, IX = -800, VX = -1600, SX = VX, VOX = -2300;
/** kit sets: Tall Oaks (ruaChuva), China (ruaNeon), snow (cabanaNeve), rooftop (terraco), crossroads (cruzamento) */
const TOX = 1000, CNX = 1200, NVX = 1400, TRX = 1600, CRX = 1800;
export const BELL: V3 = [0, -80, 0];
export const CASTLE: V3 = [0, -80, 0];
export const bellAt = (_f: number) => 0;
export type Car = { pos: V3; yaw: number; vis: boolean };
export const carAt = (_f: number): Car => ({ pos: [0, -80, 0], yaw: 0, vis: false });
export type Jet = { pos: V3; yaw: number; roll: number; vis: boolean };
export const SEA = -4;
export const jetAt = (_f: number): Jet => ({ pos: [0, -80, 0], yaw: 0, roll: 0, vis: false });
export type Heli = { pos: V3; yaw: number; pitch: number; roll: number; vis: boolean; rotor: number; smoke: boolean };
export const heliAt = (_f: number): Heli => ({ pos: [0, -50, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false });
export const boulderAt = (_f: number): { pos: V3; rot: number; vis: boolean } => ({ pos: [0, -80, 0], rot: 0, vis: false });
export const TRUCK_REST: V3 = [0, 0, -4];
export const truckAt = (_f: number): { pos: V3; yaw: number; vis: boolean } => ({ pos: TRUCK_REST, yaw: 0, vis: false });
export const tunnelAt = (_f: number) => 0;
/** the giant Simmons on the rooftop: rises behind the parapet, falls after Leon's last shot */
export const beastY = (t: number) => -7 + 7.6 * glide((t - T.beast + 0.3) / 0.8) - 9 * clamp01((t - KILL) / 1.1) ** 2;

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
  // over Leon's shoulder: the pistol aimed at his friend in the dark hall
  hook: B("hook",
    [0, C([HX + 0.85, 1.42, 2.3], [HX + 0.1, 1.35, -3.6], 38), C([HX + 0.8, 1.42, 2.0], [HX + 0.1, 1.35, -3.6], 35)],
    [T.y2013 - 2.2, C([HX + 0.2, 1.5, -1.4], [HX, 1.45, -3.6], 36), C([HX + 0.2, 1.5, -1.7], [HX, 1.45, -3.6], 33)]),
  // 2013: the president at the podium, the hall full; then the bodyguard and friend beside him
  speech: B("speech",
    [T.y2013, C([HX, 2.2, 7.5], [HX, 1.7, -4], 46), C([HX, 2.0, 6.2], [HX, 1.7, -4], 44)],
    [T.benford, C([HX - 0.3, 1.55, -0.8], [HX, 1.6, -4.2], 38), C([HX - 0.3, 1.55, -1.2], [HX, 1.6, -4.2], 36)],
    [T.truth, C([HX - 2.4, 1.9, 3.6], [HX + 0.2, 1.4, -3.6], 48), C([HX - 2.1, 1.9, 3.1], [HX + 0.2, 1.4, -3.6], 46)],
    [T.leon, C([HX + 1.0, 1.5, -0.4], [HX + 1.25, 1.4, -4.2], 38), C([HX + 0.9, 1.5, -0.8], [HX + 1.1, 1.4, -4.2], 36)]),
  // the virus spreads through the hall
  virus: B("virus",
    [T.speech, C([HX - 4.2, 3.6, 7.6], [HX, 0.8, -1.5], 50), C([HX - 3.8, 3.3, 7.0], [HX, 0.8, -1.5], 48)],
    [T.virusC, C([HX + 0.1, 1.55, -1.0], [HX, 1.55, -4.2], 36), C([HX + 0.1, 1.55, -1.4], [HX, 1.55, -4.2], 34)]),
  // Benford turns: close on the friend's face
  monster: M("monster", C([HX - 1.25, 1.42, 3.0], [HX - 1.4, 1.35, 0.6], 38), C([HX - 1.25, 1.4, 2.6], [HX - 1.4, 1.33, 0.6], 34)),
  // Leon seen through the half-open door: no choice. He fires.
  friend: B("friend",
    [T.choice, C([HX + 0.4, 1.45, 7.2], [HX - 0.1, 1.3, 0.4], 40), C([HX + 0.4, 1.45, 6.6], [HX - 0.1, 1.3, 0.4], 38)],
    [T.shoot, C([HX + 0.4, 1.45, 6.6], [HX - 0.1, 1.3, 0.4], 38), C([HX + 0.38, 1.45, 6.2], [HX - 0.1, 1.3, 0.4], 36)]),
  // Tall Oaks in the rain: Helena at his side
  helena: B("helena",
    [T.beside, C([TOX + 0.6, 1.5, 7.4], [TOX - 0.6, 1.4, 0.6], 44), C([TOX + 0.6, 1.5, 6.6], [TOX - 0.6, 1.4, 0.6], 42)],
    [T.helena, C([TOX - 0.2, 1.42, 3.6], [TOX - 0.15, 1.38, 0.8], 36), C([TOX - 0.2, 1.42, 3.2], [TOX - 0.15, 1.38, 0.8], 34)],
    [T.knows, C([TOX + 1.6, 1.0, 4.4], [TOX - 0.6, 1.5, 0.6], 46), C([TOX + 1.4, 1.0, 4.0], [TOX - 0.6, 1.5, 0.6], 44)]),
  // Simmons, the president's adviser, in his office
  simmons: B("simmons",
    [T.simmons, C([OX - 0.6, 1.3, 3.0], [OX - 0.9, 1.0, -0.5], 40), C([OX - 0.62, 1.28, 2.4], [OX - 0.9, 1.0, -0.5], 38)],
    [T.advisor, C([OX - 2.6, 1.3, 1.6], [OX - 0.6, 1.0, -0.9], 44), C([OX - 2.4, 1.3, 1.3], [OX - 0.6, 1.0, -0.9], 42)],
    [T.hide, C([OX + 0.05, 1.7, -0.15], [OX + 0.05, 0.8, -1.0], 40), C([OX + 0.05, 1.45, -0.35], [OX + 0.05, 0.8, -1.0], 38)],
    [T.price, C([OX - 0.85, 1.1, 1.3], [OX - 0.9, 1.0, -0.5], 36), C([OX - 0.85, 1.1, 1.05], [OX - 0.9, 1.0, -0.5], 34)]),
  // across a whole infected city
  cross: B("cross",
    [T.cross, C([TOX + 0.3, 3.4, 10], [TOX, 1.0, -8], 48), C([TOX + 0.3, 3.0, 9], [TOX, 1.0, -8], 46)],
    [T.city, C([TOX - 2.6, 1.0, 6.0], [TOX + 0.5, 2.2, -10], 50), C([TOX - 2.4, 1.0, 5.4], [TOX + 0.5, 2.2, -10], 48)]),
  // the other side of the world: Chris and Piers in China
  chris: B("chris",
    [T.other, C([CNX + 0.3, 4.2, 9], [CNX, 1.6, -8], 48), C([CNX + 0.3, 3.6, 8], [CNX, 1.6, -8], 46)],
    [T.chris, C([CNX - 0.2, 1.45, 4.4], [CNX - 0.4, 1.4, 0], 40), C([CNX - 0.2, 1.45, 3.8], [CNX - 0.4, 1.4, 0], 38)],
    [T.piers, C([CNX + 1.4, 1.5, 3.6], [CNX + 0.8, 1.4, 0], 38), C([CNX + 1.3, 1.5, 3.2], [CNX + 0.8, 1.4, 0], 36)]),
  // Jake and Sherry in the snow
  jake: B("jake",
    [T.jake, C([NVX + 0.6, 1.6, 7.6], [NVX, 1.6, 0.5], 46), C([NVX + 0.6, 1.6, 6.8], [NVX, 1.6, 0.5], 44)],
    [T.cure, C([NVX - 0.3, 1.42, 4.2], [NVX - 0.5, 1.35, 1.6], 36), C([NVX - 0.3, 1.42, 3.8], [NVX - 0.5, 1.35, 1.6], 34)],
    [T.wesker, C([NVX + 1.5, 1.2, 5.6], [NVX - 0.2, 1.5, 1.4], 44), C([NVX + 1.3, 1.2, 5.2], [NVX - 0.2, 1.5, 1.4], 42)]),
  // Ada in the lab... and a second Ada, a copy grown in a tank
  ada: B("ada",
    [T.ada, C([LX + 0.3, 1.6, 5.4], [LX, 1.5, 0], 44), C([LX + 0.3, 1.6, 4.6], [LX, 1.5, 0], 42)],
    [T.notada, C([LX + 0.3, 1.45, 3.2], [LX + 0.3, 1.4, 0], 38), C([LX + 0.3, 1.45, 2.8], [LX + 0.3, 1.4, 0], 36)],
    [T.copy, C([LX - 3.6, 1.5, 3.4], [LX - 6.2, 1.3, 0], 40), C([LX - 3.8, 1.5, 3.0], [LX - 6.2, 1.3, 0], 38)],
    [T.bysim, C([LX - 1.0, 1.6, 4.8], [LX - 0.6, 1.6, -2.4], 46), C([LX - 1.0, 1.6, 4.2], [LX - 0.6, 1.6, -2.4], 44)]),
  // the rooftop: the four stories meet; Simmons rises as a monster; Leon ends it
  night: B("night",
    [T.four, C([TRX + 0.4, 3.2, 8.4], [TRX, 1.0, -2], 50), C([TRX + 0.4, 2.9, 7.6], [TRX, 1.0, -2], 48)],
    [T.beast, C([TRX + 1.2, 0.7, 4.6], [TRX, 4.2, -7], 56), C([TRX + 1.0, 0.7, 4.2], [TRX, 4.8, -7], 54)],
    [T.ends, C([TRX - 0.5, 1.45, 1.2], [TRX - 1.0, 1.35, -1.6], 38), C([TRX - 0.5, 1.45, 0.9], [TRX - 1.0, 1.35, -1.6], 36)],
    [KILL + 0.4, C([TRX + 0.6, 1.8, 6.2], [TRX, 2.6, -6], 50), C([TRX + 0.6, 1.8, 5.6], [TRX, 2.4, -6], 48)]),
  // Piers stays behind so Chris can go (deep under the sea)
  piers: B("piers",
    [T.sacrifice, C([LX + 0.5, 1.5, 3.2], [LX + 0.1, 1.45, -4.5], 40), C([LX + 0.5, 1.5, 2.6], [LX + 0.1, 1.45, -4.5], 38)],
    [T.save, C([LX - 0.9, 1.42, 2.2], [LX - 1.0, 1.36, 0.2], 36), C([LX - 0.9, 1.42, 1.9], [LX - 1.0, 1.36, 0.2], 34)]),
  // Jake and Sherry get away with the cure (dawn on the snow)
  escape: B("escape",
    [T.jakesherry, C([NVX + 0.4, 1.5, 9.0], [NVX, 1.6, 0], 46), C([NVX + 0.4, 1.5, 8.2], [NVX, 1.6, 0], 44)],
    [T.escape, C([NVX + 0.3, 1.45, 6.4], [NVX + 0.1, 1.4, 3.4], 38), C([NVX + 0.3, 1.45, 6.0], [NVX + 0.1, 1.4, 3.4], 36)]),
  // 2012: the city from above, four roads meeting
  facts: B("facts",
    [T.game, C([CRX + 3, 16, 24], [CRX, 0, -2], 46), C([CRX + 2.4, 14, 20], [CRX, 0, -2], 44)],
    [T.ps3, C([CRX - 5, 8, 14], [CRX, 0.5, -4], 46), C([CRX - 4.4, 7.4, 12.6], [CRX, 0.5, -4], 44)]),
  // four campaigns: four controllers on a desk; then the record
  quatro: B("quatro",
    [T.campaigns, C([OX + 0.05, 1.8, 0.2], [OX + 0.05, 0.8, -1.0], 40), C([OX + 0.05, 1.55, -0.05], [OX + 0.05, 0.8, -1.0], 38)],
    [T.sold, C([OX + 1.6, 1.4, 1.2], [OX + 0.9, 1.0, -1.0], 44), C([OX + 1.4, 1.3, 0.9], [OX + 0.9, 1.0, -1.0], 42)],
    [T.record, C([OX + 1.3, 1.35, 1.6], [OX + 0.95, 1.2, -1.0], 40), C([OX + 1.25, 1.32, 1.3], [OX + 0.95, 1.2, -1.0], 38)]),
  // dawn: Leon alone at the crossroads; the pistol goes back into its holster
  lesson: B("lesson",
    [T.end, C([CRX - 4.0, 1.6, 12], [CRX - 4.6, 2.2, -6], 46), C([CRX - 4.0, 1.6, 11], [CRX - 4.6, 2.2, -6], 44)],
    [T.lost, C([CRX - 4.4, 1.48, 8.2], [CRX - 4.7, 1.42, 5.6], 36), C([CRX - 4.4, 1.48, 7.9], [CRX - 4.7, 1.42, 5.6], 34)],
    [T.gun, C([CRX - 4.45, 0.75, 7.1], [CRX - 4.65, 0.55, 5.6], 38), C([CRX - 4.45, 0.75, 6.9], [CRX - 4.65, 0.55, 5.6], 36)],
    [T.down, C([CRX - 3.2, 1.5, 9.4], [CRX - 4.7, 1.4, 5.6], 42), C([CRX - 3.3, 1.5, 9.0], [CRX - 4.7, 1.4, 5.6], 40)]),
  // the four of them: which one did you play?
  end: M("end", C([CRX - 4.2, 1.5, 12.2], [CRX - 4.2, 1.3, 6.0], 44), C([CRX - 4.2, 1.5, 11.4], [CRX - 4.2, 1.3, 6.0], 42)),
};
/** impact shakes (s) */
const KICKS = [SHOOT, T.beast + 0.9, KILL];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  hook: "hall", speech: "hall", virus: "hall", monster: "hall", friend: "hall", helena: "city", simmons: "office", cross: "city",
  chris: "china", jake: "snow", ada: "lab", night: "roof", piers: "lab2", escape: "snow", facts: "cross", quatro: "office", lesson: "cross", end: "cross",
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
  virus: { t: T.spread, to: P.teatro_vermelho },     // golden speech -> red once the virus spreads
  night: { t: KILL + 0.4, to: [0.92, 0.86, 1.04] },  // the fire calms once Simmons falls
  lesson: { t: T.gun, to: [1.16, 1.0, 0.92] },       // the gun goes down: the dawn warms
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
  { f: 0, cInf: 4, focus: () => [HX, 1.4, -3.6] },
  { f: S(T.y2013), cInf: 2, focus: () => [HX, 1.6, -4] },
  { f: S(T.speech), cInf: 0 },
  { f: S(T.virusC), cInf: 3, focus: () => [HX, 1.55, -4.2] },
  { f: S(T.monster), cInf: 4, focus: () => [HX - 1.4, 1.35, 0.6] },
  { f: S(T.choice), cInf: 3, focus: () => [HX + 0.6, 1.3, 1.4] },
  { f: S(T.beside), cInf: 2, focus: () => [TOX - 0.5, 1.4, 0.8] },
  { f: S(T.simmons), cInf: 3, focus: () => [OX - 0.9, 1.0, -0.5] },
  { f: S(T.cross), cInf: 0 },
  { f: S(T.chris), cInf: 2, focus: () => [CNX - 0.4, 1.4, 0] },
  { f: S(T.jake), cInf: 2, focus: () => [NVX - 0.3, 1.4, 1.4] },
  { f: S(T.ada), cInf: 3, focus: () => [LX, 1.4, 0] },
  { f: S(T.four), cInf: 0 },
  { f: S(T.ends), cInf: 3, focus: () => [TRX - 1.0, 1.35, -1.6] },
  { f: S(KILL + 0.4), cInf: 0 },
  { f: S(T.sacrifice), cInf: 3, focus: () => [LX - 1.0, 1.36, 0.2] },
  { f: S(T.jakesherry), cInf: 2, focus: () => [NVX, 1.4, 3.4] },
  { f: S(T.game), cInf: 0 },
  { f: S(T.campaigns), cInf: 3, focus: () => [OX + 0.05, 0.81, -1.0] },
  { f: S(T.end), cInf: 2, focus: () => [CRX - 4.7, 1.4, 5.6] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, VOX, TOX, CNX, NVX, TRX, CRX, S };
export const WRECK: V3 = [0, -50, 0];

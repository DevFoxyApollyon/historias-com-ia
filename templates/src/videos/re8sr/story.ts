// "Ela queria um cristal e achou o pai: a história de Shadows of Rose, Resident Evil Village" (2D characters in a 3D world, game-look
// outfits in the channel's round style). Timeline synced to the narration (audio/games/resident-evil-8-shadows-of-rose/, 74.5 s, Whisper words).
// Sets on x: the castle hall, mouldy (200), the dark corridor of the mind (260), Rose's BSAA room (320), the dollhouse dining room (620),
// the kitchen of the letter (kit cozinha, 1000), the grey village of the crystal (kit cabanaNeve + castle, 1200), the lake pier with the
// grave (kit pierNevoa, 1400), the game room (kit quartoGamer, 1600).
// Light keys: "day" = outdoors, "golden" = indoors. Per shot: tint (one palette per scene), dawn sky.
export const FPS = 30;
export const TOTAL = 2240; // 74.67 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/resident-evil-8-shadows-of-rose/texto.json
export const T = {
  normal: 0.94, mas: 2.42, pai: 3.48, rose: 4.8, anos: 5.54, filha: 7.02, poderes: 8.42, fungo: 9.12, todo: 9.88, medo: 10.94,
  ate: 12.2, cristal: 13.58, mente: 14.28, tirar: 15.76, entra: 17.78, castelo: 19.08, mofo: 19.98, duque: 21.1, cacando: 22.38,
  voz: 23.6, fugir: 24.22, chama: 25.86, michael: 26.7, depois: 27.46, bonecas: 28.56, revive: 29.88, bullying: 30.86,
  carta: 31.86, escrita: 33.6, bebe: 34.22, eveline: 35.4, matar: 36.84, michael2: 38.08, salva: 38.52, chega: 39.9, somem: 41.4,
  ai: 42.88, miranda: 43.38, queria: 44.72, sempod: 45.46, corpo: 46.36, mostra: 47.76, quem: 48.82, ethan: 49.94,
  ouve: 51.06, quebra: 52.86, recupera: 53.84, vence: 54.96, diz: 55.92, nunca: 57.08, orgulho: 58.8,
  game: 60.4, y2022: 61.16, dlc: 62.42, village: 63.58, visita: 65.24, tumulo: 65.96, parte: 67.0,
  entrou: 68.36, cristal3: 69.26, saiu: 70.08, ouvido: 70.88, jogou: 72.02, sor: 72.6, comenta: 73.74,
};
export const ENTER = T.entra + 0.3;   // the mould swallows the room: she goes into the mind
export const PUSH = T.salva + 0.1;    // the golden voice throws Eveline back
export const GONE = T.somem + 0.15;   // the crystal drinks her powers
export const REVEAL = T.ethan;        // the light becomes Ethan
export const SHATTER = T.quebra + 0.25; // she breaks the crystal
export const WIN = T.vence + 0.35;    // Miranda falls
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, SHOOT = 999, FAKE = 999, BLAST = BOOM, SHOT = SHOOT, CRASH = 999, KILL = WIN, CUT = SHOOT;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "hook" | "rose" | "mind" | "castle" | "voice" | "dolls" | "bully" | "letter" | "eveline" | "crystal" | "miranda"
  | "father" | "fim" | "pride" | "facts" | "grave" | "lesson" | "endq";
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
  ["hook", 0, T.rose, "golden", true, P.neon_roxo],
  ["rose", T.rose, T.ate, "golden", true, P.noite_azul],
  ["mind", T.ate, T.castelo, "golden", true, P.carro_noite],
  ["castle", T.castelo, T.voz, "golden", true, P.teatro_vermelho],
  ["voice", T.voz, T.depois, "golden", true, P.tarde_dourada],
  ["dolls", T.depois, T.revive, "golden", true, P.piscina_ciano],
  ["bully", T.revive, T.carta, "golden", true, P.carro_noite],
  ["letter", T.carta, T.eveline, "golden", true, P.cozinha_creme],
  ["eveline", T.eveline, T.chega, "golden", true, P.neon_roxo],
  ["crystal", T.chega, T.ai, "day", false, P.noite_azul],
  ["miranda", T.ai, T.mostra, "day", false, P.carro_noite],
  ["father", T.mostra, T.ouve, "day", false, P.neon_roxo],
  ["fim", T.ouve, T.diz, "day", false, P.teatro_vermelho],
  ["pride", T.diz, T.game, "day", false, P.amanhecer_rosa, true],
  ["facts", T.game, T.visita, "day", false, P.neve_lilas],
  ["grave", T.visita, T.entrou, "day", false, P.amanhecer_rosa, true],
  ["lesson", T.entrou, T.jogou, "day", false, P.tarde_dourada, true],
  ["endq", T.jogou, TOTAL / FPS, "golden", true, P.cozinha_creme],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
/** subtitle start times (s), from texto.json: faces change with each subtitle (cast.ts ex()) */
export const SUBT = [0.05, 0.94, 2.42, 3.48, 4.8, 5.54, 7.02, 8.42, 9.12, 9.88, 10.94, 12.2, 13.58, 14.28, 15.76, 17.78, 19.08, 19.98, 21.1, 22.38,
  23.6, 24.22, 25.86, 26.7, 27.46, 28.56, 29.88, 30.86, 31.86, 33.6, 34.22, 35.4, 36.84, 38.08, 38.52, 39.9, 41.4, 42.88, 43.38, 44.72, 45.46,
  46.36, 47.76, 48.82, 49.94, 51.06, 52.86, 53.84, 54.96, 55.92, 57.08, 58.8, 60.4, 61.16, 62.42, 63.58, 65.24, 65.96, 67.0, 68.36, 69.26,
  70.08, 70.88, 72.02, 72.6, 73.74];
export const rainAt = (_f: number) => false;

const FLASHES: [number, number][] = [[S(PUSH), 0.6], [S(GONE), 0.45], [S(REVEAL), 0.85], [S(SHATTER), 0.9]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
export const alarmAt = (_f: number) => 0;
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
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // a white-blue crystal floating in the dark; Rose looks at it
  hook: B("hook",
    [0, C([CX - 0.05, 1.2, -1.15], [CX - 0.1, 1.15, -2.6], 36), C([CX - 0.05, 1.2, -1.3], [CX - 0.1, 1.15, -2.6], 34)],
    [T.mas, C([CX + 0.35, 1.3, 0.7], [CX + 0.2, 1.0, -2.3], 44), C([CX + 0.35, 1.3, 0.45], [CX + 0.2, 1.0, -2.3], 42)]),
  // Rose, 16, alone in the BSAA room, golden hands; the soldiers keep away
  rose: B("rose",
    [T.rose, C([LX - 0.1, 1.35, 2.9], [LX - 0.2, 0.95, 0.4], 46), C([LX - 0.1, 1.35, 2.7], [LX - 0.2, 0.95, 0.4], 44)],
    [T.filha, C([LX - 0.15, 1.15, 3.2], [LX - 0.2, 1.05, 0.6], 40), C([LX - 0.15, 1.15, 3.0], [LX - 0.2, 1.05, 0.6], 38)],
    [T.poderes, C([LX - 0.2, 1.0, 3.2], [LX - 0.2, 0.82, 0.6], 44), C([LX - 0.2, 1.0, 3.05], [LX - 0.2, 0.82, 0.6], 42)],
    [T.todo, C([LX + 0.3, 1.5, 2.9], [LX - 0.1, 1.0, -0.9], 58), C([LX + 0.3, 1.5, 2.75], [LX - 0.1, 1.0, -0.9], 56)]),
  // the idea of the crystal; she closes her eyes and the mould swallows the room
  mind: B("mind",
    [T.ate, C([LX + 0.6, 1.35, 2.8], [LX - 0.2, 1.1, 0.4], 44), C([LX + 0.55, 1.35, 2.6], [LX - 0.2, 1.1, 0.4], 42)],
    [T.tirar, C([LX - 0.15, 1.15, 3.2], [LX - 0.2, 1.05, 0.6], 40), C([LX - 0.15, 1.15, 3.0], [LX - 0.2, 1.05, 0.6], 38)],
    [T.entra, C([LX - 0.1, 1.2, 3.4], [LX - 0.2, 1.05, 0.6], 44), C([LX - 0.1, 1.2, 2.9], [LX - 0.2, 1.05, 0.6], 40)]),
  // the mouldy castle: the masked Duke and red-eyed shapes hunt her
  castle: B("castle",
    [T.castelo, C([HX - 0.3, 0.7, 3.6], [HX, 1.5, -3], 50), C([HX - 0.3, 0.7, 3.3], [HX, 1.55, -3], 48)],
    [T.duque, C([HX - 0.45, 1.85, 1.0], [HX - 0.6, 1.6, -3.2], 42), C([HX - 0.45, 1.85, 0.8], [HX - 0.6, 1.6, -3.2], 40), 0.08],
    [T.cacando, C([HX + 0.7, 1.15, 2.4], [HX + 0.55, 1.05, -0.3], 40), C([HX + 0.7, 1.15, 2.2], [HX + 0.55, 1.05, -0.3], 38)]),
  // a golden voice guides her: Michael
  voice: B("voice",
    [T.voz, C([HX + 0.4, 1.25, 2.8], [HX + 0.65, 1.1, -0.6], 46), C([HX + 0.4, 1.25, 2.55], [HX + 0.65, 1.1, -0.6], 44), 0.08],
    [T.chama, C([HX + 0.6, 1.15, 2.4], [HX + 0.55, 1.05, -0.3], 42), C([HX + 0.6, 1.15, 2.2], [HX + 0.55, 1.05, -0.3], 40)]),
  // the dollhouse, seen through a mirror
  dolls: M("dolls", C([DX + 0.25, 1.2, 2.6], [DX - 0.2, 1.0, 0.0], 44), C([DX + 0.25, 1.2, 2.35], [DX - 0.2, 1.0, 0.0], 42)),
  // shadows laughing: the school bullying again
  bully: B("bully",
    [T.revive, C([DX + 0.6, 1.45, 3.4], [DX - 0.25, 0.95, -0.9], 52), C([DX + 0.55, 1.45, 3.15], [DX - 0.25, 0.95, -0.9], 50)],
    [T.bullying, C([DX - 0.15, 1.15, 2.9], [DX - 0.25, 1.05, 0.3], 40), C([DX - 0.15, 1.15, 2.7], [DX - 0.25, 1.05, 0.3], 38)]),
  // the letter from her father, written when she was a baby
  letter: B("letter",
    [T.carta, C([QX + 0.9, 1.5, 3.6], [QX, 1.1, -0.5], 46), C([QX + 0.85, 1.5, 3.3], [QX, 1.1, -0.5], 44)],
    [T.escrita, C([QX + 0.05, 1.05, 2.0], [QX + 0.02, 0.95, -0.45], 40), C([QX + 0.05, 1.05, 1.85], [QX + 0.02, 0.95, -0.45], 38)]),
  // Eveline, jealous, tries to kill her; the voice saves her again
  eveline: B("eveline",
    [T.eveline, C([CX + 0.15, 1.25, 1.7], [CX + 0.1, 0.95, -2.0], 46), C([CX + 0.15, 1.25, 1.4], [CX + 0.1, 0.95, -2.0], 44)],
    [T.matar, C([CX - 0.05, 0.95, 0.8], [CX - 0.05, 0.85, -2.6], 42), C([CX - 0.05, 0.95, 0.65], [CX - 0.05, 0.85, -2.6], 40), 0.08],
    [T.michael2, C([CX + 0.3, 1.35, 1.9], [CX + 0.05, 1.0, -2.2], 50), C([CX + 0.3, 1.35, 1.6], [CX + 0.05, 1.0, -2.2], 48)]),
  // the crystal in the grey village: her powers drain into it
  crystal: B("crystal",
    [T.chega, C([FX + 1.0, 1.25, 3.3], [FX + 0.95, 0.95, 0.6], 42), C([FX + 1.0, 1.25, 3.1], [FX + 0.95, 0.95, 0.6], 40)],
    [T.somem, C([FX + 0.95, 1.05, 3.2], [FX + 0.95, 0.9, 0.6], 40), C([FX + 0.95, 1.05, 3.0], [FX + 0.95, 0.9, 0.6], 38)]),
  // Miranda appears behind her: she wanted Rose without powers
  miranda: B("miranda",
    [T.ai, C([FX + 1.5, 1.3, 2.8], [FX - 0.2, 1.1, -0.5], 44), C([FX + 1.45, 1.3, 2.6], [FX - 0.2, 1.1, -0.5], 42), 0.08],
    [T.queria, C([FX - 0.55, 1.2, 2.0], [FX - 0.7, 1.1, -0.7], 40), C([FX - 0.55, 1.2, 1.8], [FX - 0.7, 1.1, -0.7], 38), 0.08],
    [T.corpo, C([FX + 0.5, 1.4, 3.9], [FX + 0.1, 1.0, -0.2], 48), C([FX + 0.5, 1.4, 3.6], [FX + 0.1, 1.0, -0.2], 46)]),
  // the voice shows who he is: Ethan
  father: B("father",
    [T.mostra, C([FX + 0.3, 1.4, 3.7], [FX + 0.05, 1.1, -0.2], 48), C([FX + 0.3, 1.4, 3.4], [FX + 0.05, 1.1, -0.2], 46)],
    [T.ethan, C([FX + 0.0, 1.15, 2.8], [FX - 0.15, 1.05, 0.1], 40), C([FX + 0.0, 1.15, 2.6], [FX - 0.15, 1.05, 0.1], 38)]),
  // she breaks the crystal, her powers come back, Miranda falls
  fim: B("fim",
    [T.ouve, C([FX + 0.8, 1.15, 3.2], [FX + 0.7, 1.05, 0.6], 40), C([FX + 0.8, 1.15, 3.0], [FX + 0.7, 1.05, 0.6], 38), 0.08],
    [T.quebra, C([FX + 0.95, 1.0, 3.2], [FX + 0.95, 0.9, 0.6], 42), C([FX + 0.95, 1.0, 3.0], [FX + 0.95, 0.9, 0.6], 40), 0.08],
    [T.recupera, C([FX + 0.6, 1.35, 4.2], [FX + 0.05, 1.0, -0.3], 50), C([FX + 0.6, 1.35, 3.9], [FX + 0.05, 1.0, -0.3], 48)]),
  // dawn: Ethan tells her he is proud of her
  pride: B("pride",
    [T.diz, C([FX + 0.3, 1.3, 3.6], [FX + 0.3, 1.0, 0.3], 44), C([FX + 0.3, 1.3, 3.35], [FX + 0.3, 1.0, 0.3], 42)],
    [T.nunca, C([FX - 0.2, 1.15, 2.8], [FX - 0.15, 1.05, 0.1], 40), C([FX - 0.2, 1.15, 2.6], [FX - 0.15, 1.05, 0.1], 38)],
    [T.orgulho, C([FX + 0.8, 1.15, 3.3], [FX + 0.7, 1.05, 0.6], 40), C([FX + 0.8, 1.15, 3.1], [FX + 0.7, 1.05, 0.6], 38)]),
  // 2022: the village and the castle from above
  facts: B("facts",
    [T.game, C([FX + 8, 12, 16], [FX, 1.5, -14], 46), C([FX + 7, 11, 14], [FX, 1.5, -14], 44), 0.08],
    [T.village, C([FX - 5, 15, 10], [FX + 1, 9, -60], 46), C([FX - 4.6, 14.6, 9], [FX + 1, 9, -60], 44)]),
  // Rose at her father's grave by the lake
  grave: B("grave",
    [T.visita, C([WX + 0.25, 1.2, 0.6], [WX, 0.95, -2.1], 44), C([WX + 0.25, 1.2, 0.35], [WX, 0.95, -2.1], 42)],
    [T.parte, C([WX + 1.5, 1.1, 0.4], [WX + 0.05, 0.95, -2.1], 44), C([WX + 1.45, 1.1, 0.2], [WX + 0.05, 0.95, -2.1], 42)]),
  // she went in for a crystal; she came out having heard her father
  lesson: B("lesson",
    [T.entrou, C([WX + 0.4, 1.15, 0.9], [WX + 0.35, 1.05, -1.9], 40), C([WX + 0.4, 1.15, 0.7], [WX + 0.35, 1.05, -1.9], 38)],
    [T.saiu, C([WX + 0.6, 1.3, 1.6], [WX + 0.15, 1.0, -2.0], 46), C([WX + 0.6, 1.3, 1.35], [WX + 0.15, 1.0, -2.0], 44)]),
  // did you play Shadows of Rose?
  endq: M("endq", C([GX + 0.45, 1.35, 2.5], [GX + 0.3, 1.05, -1.2], 46), C([GX + 0.45, 1.35, 2.2], [GX + 0.3, 1.05, -1.2], 44)),
};
/** impact shakes (s) */
const KICKS = [T.castelo, T.duque, T.eveline, PUSH, T.miranda, REVEAL, SHATTER, WIN];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  hook: "corr", rose: "trailer", mind: "trailer", castle: "hall", voice: "hall", dolls: "dining", bully: "dining", letter: "kitchen", eveline: "corr",
  crystal: "village", miranda: "village", father: "village", fim: "village", pride: "village", facts: "village", grave: "lake", lesson: "lake", endq: "game",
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
  mind: { t: ENTER, to: P.mofo },                   // the mould swallows the room
  crystal: { t: GONE, to: [0.66, 0.72, 0.9] },      // the powers go: the village goes cold
  father: { t: REVEAL, to: [1.25, 1.05, 0.8] },     // the light was Ethan: it warms
  fim: { t: SHATTER, to: [1.3, 1.1, 0.74] },        // her powers come back golden
  lesson: { t: T.ouvido, to: [1.2, 1.04, 0.86] },   // she heard her father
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
  { f: 0, cInf: 4, focus: () => [CX - 0.1, 1.15, -2.6] },
  { f: S(T.mas), cInf: 2, focus: () => [CX + 0.55, 1.0, -1.9] },
  { f: S(T.rose), cInf: 0 },
  { f: S(T.filha), cInf: 3, focus: () => [LX - 0.2, 1.0, 0.6] },
  { f: S(T.todo), cInf: 0 },
  { f: S(T.tirar), cInf: 3, focus: () => [LX - 0.2, 1.0, 0.6] },
  { f: S(T.castelo), cInf: 0 },
  { f: S(T.duque), cInf: 2, focus: () => [HX - 0.6, 1.5, -3.2] },
  { f: S(T.cacando), cInf: 3, focus: () => [HX + 0.55, 1.0, -0.3] },
  { f: S(T.voz), cInf: 0 },
  { f: S(T.chama), cInf: 3, focus: () => [HX + 0.45, 1.0, -0.3] },
  { f: S(T.depois), cInf: 0 },
  { f: S(T.bullying), cInf: 3, focus: () => [DX - 0.25, 1.0, 0.3] },
  { f: S(T.carta), cInf: 0 },
  { f: S(T.escrita), cInf: 3, focus: () => [QX, 0.95, -0.45] },
  { f: S(T.eveline), cInf: 0 },
  { f: S(T.matar), cInf: 3, focus: () => [CX - 0.05, 0.8, -2.6] },
  { f: S(T.michael2), cInf: 0 },
  { f: S(T.somem), cInf: 3, focus: () => [FX + 1.0, 0.85, 0.6] },
  { f: S(T.ai), cInf: 0 },
  { f: S(T.queria), cInf: 3, focus: () => [FX - 0.7, 1.05, -0.7] },
  { f: S(T.corpo), cInf: 0 },
  { f: S(T.ethan), cInf: 3, focus: () => [FX, 1.0, 0.1] },
  { f: S(T.ouve), cInf: 3, focus: () => [FX + 0.7, 1.0, 0.6] },
  { f: S(T.recupera), cInf: 0 },
  { f: S(T.nunca), cInf: 3, focus: () => [FX, 1.0, 0.1] },
  { f: S(T.orgulho), cInf: 3, focus: () => [FX + 0.7, 1.0, 0.6] },
  { f: S(T.game), cInf: 0 },
  { f: S(T.visita), cInf: 3, focus: () => [WX + 0.35, 1.0, -1.9] },
  { f: S(T.parte), cInf: 2, focus: () => [WX, 0.95, -2.1] },
  { f: S(T.entrou), cInf: 3, focus: () => [WX + 0.35, 1.0, -1.9] },
  { f: S(T.saiu), cInf: 0 },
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

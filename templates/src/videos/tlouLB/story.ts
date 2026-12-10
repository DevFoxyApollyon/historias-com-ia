// "Ela já perdeu quem ficou por ela: a história de The Last of Us Left Behind" (2D characters in a 3D world, game-look outfits
// in the channel's round style). Timeline synced to the narration (audio/games/the-last-of-us-left-behind/, 92.6 s, Whisper words).
// Sets: the abandoned mall (MX 2000: corridor of dead shops, carousel, photo booth, arcade, the electronics display case),
// the school corridor (260), the shelter (kit cozinha, 1000), Colorado in the snow (kit cabanaNeve, 1200) and the night road
// with the crashed helicopter (-400).
export const FPS = 30;
export const TOTAL = 2805; // 93.5 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/the-last-of-us-left-behind/palavras.json
export const T = {
  arrancado: 1.6, foi: 3.3, ficar0: 4.8, inverno: 5.8, joel: 6.9, muito: 8.2, emboscada: 9.7, ellie: 10.9, precisa: 12.7, abandonado: 14.8,
  dentro: 15.9, lembra: 16.8, outra: 18.5, semanas: 19.9, boston: 21.1, surpresa: 23.2, nome: 24.2, riley: 25.0, entrou: 25.8, vagalumes: 27.3,
  leva: 28.3, escuro: 29.5, andam: 30.3, fotos: 31.9, cabine: 32.6, jogam: 33.3, fazem: 34.6, agua: 35.9, rindo: 36.4, acabado: 38.0,
  conta: 39.1, mandar: 41.4, cidade: 42.4, aquela: 43.4, despedida: 44.5, dancam: 45.7, vitrine: 47.1, pede: 48.4, nao: 49.0, arranca: 50.4,
  colar: 51.1, fica: 52.8, beija: 54.0, mas: 55.3, infectados: 56.5, fogem: 57.9, mordidas: 59.8, desistir: 61.5, escolhem: 62.5, juntas: 64.1,
  soque: 65.0, imune: 66.8, left: 67.6, fevereiro: 68.8, ps3: 70.5, beijo: 71.8, premio: 73.3, games: 74.8, volta: 75.7, kit: 77.7,
  heli: 78.4, passa: 79.9, homens: 81.7, leva2: 83.5, abrigo: 84.3, neve: 85.4, perdeu: 86.5, ficou: 87.1, dessa: 88.1, quem: 89.2,
  ela: 90.1, qual: 90.9, comenta: 92.2,
};
export const SURP = T.surpresa;    // Riley pops up
export const WATER = T.agua;       // the water fight starts
export const RIP = T.arranca;      // she rips off the pendant
export const BITE = T.mordidas;    // both bitten (off screen: cut to dark)
export const STAYS = T.dessa;      // this time she stays
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, SHOOT = 999, FAKE = 999, BLAST = BOOM, SHOT = SHOOT, CRASH = 999, KILL = 999, CUT = SHOOT;
export const ENTER = 999, PUSH = 999, GONE = 999, REVEAL = 999, SHATTER = 999, WIN = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "hook" | "winter" | "alone" | "remember" | "riley" | "fireflies" | "carousel" | "booth" | "water" | "farewell" | "stay"
  | "pendant" | "bitten" | "together" | "y2014" | "kiss" | "kit" | "shelter" | "endq";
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
  ["hook", 0, T.inverno, "golden", true, P.noite_azul],
  ["winter", T.inverno, T.ellie, "day", false, P.neve_lilas],
  ["alone", T.ellie, T.dentro, "golden", true, P.noite_azul],
  ["remember", T.dentro, T.semanas, "golden", true, P.carro_noite],
  ["riley", T.semanas, T.entrou, "golden", true, P.piscina_ciano],
  ["fireflies", T.entrou, T.andam, "golden", true, P.neon_roxo],
  ["carousel", T.andam, T.fotos, "golden", true, P.amanhecer_rosa],
  ["booth", T.fotos, T.fazem, "golden", true, P.cozinha_creme],
  ["water", T.fazem, T.conta, "golden", true, P.tarde_dourada],
  ["farewell", T.conta, T.dancam, "golden", true, P.noite_azul],
  ["stay", T.dancam, 50.0, "golden", true, P.tarde_dourada],
  ["pendant", 50.0, T.mas, "golden", true, P.amanhecer_rosa],
  ["bitten", T.mas, 60.9, "golden", true, P.teatro_vermelho],
  ["together", 60.9, T.left, "golden", true, P.escuro],
  ["y2014", T.left, T.beijo, "golden", true, P.cozinha_creme],
  ["kiss", T.beijo, T.volta, "golden", true, P.tarde_dourada],
  ["kit", T.volta, 83.4, "day", false, P.neve_lilas],
  ["shelter", 83.4, T.qual, "golden", true, P.carro_noite],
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
export const SUBT = [0, 1.6, 3.3, 4.3, 5.8, 6.8, 8.2, 9.3, 10.9, 12.7, 13.7, 14.8, 15.9, 16.7, 18.5, 19.9, 21.0, 21.8, 22.6, 24.2, 25.8, 27.0, 28.3, 28.9,
  30.3, 31.9, 33.1, 34.6, 35.2, 36.4, 37.6, 39.1, 40.5, 41.8, 43.4, 44.1, 45.7, 46.5, 47.5, 48.7, 50.0, 51.0, 52.6, 53.5, 55.3, 55.9, 57.6, 58.5, 60.9,
  62.5, 63.2, 65.0, 66.5, 67.6, 68.7, 70.2, 71.8, 72.8, 73.6, 75.7, 77.0, 78.2, 79.4, 81.3, 82.1, 83.4, 84.8, 86.1, 86.9, 88.1, 89.2, 90.9, 92.2];
export const rainAt = (_f: number) => false;

const FLASHES: [number, number][] = [[S(SURP), 0.4], [S(T.fotos), 0.6], [S(T.cabine), 0.6], [S(T.jogam), 0.4], [S(RIP), 0.5], [S(BITE), 0.8], [S(STAYS), 0.35]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
export const alarmAt = (_f: number) => 0;
/** the bite happens off screen: the picture drops to black for ~0.6 s */
export const darkAt = (f: number) => { const t = f / FPS - BITE; return t < 0.05 || t > 1.0 ? 0 : t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; };
export const tankBroken = (_f: number) => false;

const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** CX school corridor, QX shelter (kitchen kit), FX Colorado snow (cabanaNeve), TX night road, MX the mall */
const HX = 200, CX = 260, LX = 320, DX = 620, KX = 800, QX = 1000, FX = 1200, WX = 1400, GX = 1600, MX = 2000;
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
/** the crashed military helicopter on the snowy road, tipped on its side, rotor still */
export const HELI: V3 = [TX + 3.4, 0, -6];
export const heliAt = (f: number): Heli => (shotAt(f).crowd === "kit"
  ? { pos: [HELI[0], 0.35, HELI[2]], yaw: 0.9, pitch: 0.12, roll: 0.42, vis: true, rotor: 0.6, smoke: true }
  : { pos: [0, -80, 0], yaw: 0, pitch: 0, roll: 0, vis: false, rotor: 0, smoke: false });
export const boulderAt = (_f: number): { pos: V3; rot: number; vis: boolean } => ({ pos: [0, -80, 0], rot: 0, vis: false });
export const TRUCK_REST: V3 = [TX, 0, -8];
export const truckAt = (_f: number): { pos: V3; yaw: number; vis: boolean } => ({ pos: [0, -80, 0], yaw: 0, vis: false });
export const tunnelAt = (_f: number) => 0;
export const beastY = (_t: number) => -50;
/** the carousel turns while its lights are on (from "andam" until the bite); after that it stands dark */
export const carouselAt = (t: number) => ({ rot: 0.35 * Math.max(0, Math.min(t, BITE) - T.entrou), lit: t >= T.entrou && t < BITE });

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
/** one plane (start, camera, push) */
const P1 = (t: number, c: Cam, push = 0.04): [number, Cam, Cam, number] => [t, c, c, push];
/** close of a kid (rule 33: camera >= 2.8 m, y 0.95, looking at 0.8, fov >= 40) */
const kidClose = (x: number, z: number, y = 0): Cam => C([x, 0.95 + y, z + 2.9], [x, 0.8 + y, z], 42);
export const seatOf = (p: { pos: V3; yaw: number }): V3 => [p.pos[0], 1.0, p.pos[2]];
const CAMS: Record<Crowd, (f: number) => Cam> = {
  // the Firefly pendant hanging in the dark mall
  hook: B("hook",
    P1(0, C([MX + 0.6, 1.3, -1.7], [MX + 0.6, 1.25, -3.2], 40)),
    P1(T.foi, C([MX + 0.2, 1.6, 2.4], [MX + 0.4, 1.0, -4.0], 48), 0.06)),
  // winter: Joel down in the snow, Ellie standing by him
  winter: B("winter",
    P1(T.inverno, C([FX - 0.1, 1.7, 5.0], [FX - 0.1, 0.5, 0.4], 46)),
    P1(T.muito, kidClose(FX - 0.7, 0.8), 0.06)),
  // alone in the snowed-in mall with a flashlight
  alone: B("alone",
    P1(T.ellie, C([MX + 1.3, 1.6, 5.6], [MX, 0.8, -4], 48)),
    P1(T.abandonado, kidClose(MX - 0.2, -2.0), 0.06)),
  // she stops: she remembers another mall
  remember: B("remember",
    P1(T.dentro, kidClose(MX - 1.6, -3.0), 0.06),
    P1(T.outra, C([MX - 1.6, 1.1, -0.3], [MX - 1.8, 0.9, -3.6], 44), 0.06)),
  // weeks before: Riley pops up in the school corridor
  riley: B("riley",
    P1(T.semanas, C([CX, 1.4, 2.6], [CX, 0.8, -2.2], 48)),
    P1(T.surpresa, kidClose(CX + 0.45, -2.2), 0.08),
    P1(T.nome, kidClose(CX - 0.35, -1.9), 0.05)),
  // Riley joined the Fireflies: she shows the pendant
  fireflies: B("fireflies",
    P1(T.entrou, kidClose(MX + 0.5, -3.2), 0.06),
    P1(T.leva, C([MX + 0.3, 1.5, 3.2], [MX, 0.9, -4.0], 46), 0.05)),
  // the carousel lights up
  carousel: B("carousel",
    P1(T.andam, C([MX - 2.8, 1.5, -4.6], [MX - 3, 1.1, -12], 48), 0.06)),
  // photo booth faces, then the arcade
  booth: B("booth",
    P1(T.fotos, C([MX - 3.6, 1.05, 3.5], [MX - 3.6, 0.85, 0.8], 44), 0.06),
    P1(T.jogam, C([MX + 3.6, 1.05, 3.5], [MX + 3.6, 0.85, 0.8], 44), 0.06)),
  // the water pistol fight
  water: B("water",
    P1(T.fazem, C([MX + 0.2, 1.3, 0.6], [MX, 0.8, -3.6], 46), 0.06),
    P1(T.agua, kidClose(MX - 0.55, -3.5), 0.08),
    P1(T.rindo, C([MX + 0.2, 1.25, 0.2], [MX, 0.8, -3.6], 46), 0.05)),
  // Riley tells: she is leaving
  farewell: B("farewell",
    P1(T.conta, kidClose(MX + 0.45, -16.8), 0.06),
    P1(T.cidade, kidClose(MX - 0.45, -16.8), 0.06),
    P1(T.aquela, C([MX, 1.2, -13.2], [MX, 0.8, -17.0], 46), 0.05)),
  // they dance on the display case; Ellie asks her not to go
  stay: B("stay",
    P1(T.dancam, C([MX + 0.3, 0.9, -14.6], [MX, 1.3, -19.0], 48), 0.06),
    P1(T.pede, kidClose(MX - 0.45, -19.0, 0.6), 0.06)),
  // she rips off the pendant, and stays; the kiss is a hug far away
  pendant: B("pendant",
    P1(50.0, kidClose(MX + 0.45, -19.0, 0.6), 0.06),
    P1(T.fica, C([MX, 1.5, -14.6], [MX, 1.2, -19.0], 46), 0.06)),
  // the music calls the infected: they run, they are bitten (off screen)
  bitten: B("bitten",
    P1(T.mas, C([MX + 0.4, 1.6, -13.4], [MX, 1.0, -20.0], 50), 0.06),
    P1(T.fogem, C([MX + 0.2, 1.1, 1.6], [MX, 0.9, -4.0], 46), 0.08)),
  // together to the end
  together: B("together",
    P1(60.9, C([MX, 1.1, 0.2], [MX, 0.85, -3.4], 44), 0.05),
    P1(T.escolhem, kidClose(MX - 0.35, -3.4), 0.06),
    P1(T.soque, kidClose(MX + 0.35, -3.4), 0.06)),
  // 2014: the dark carousel, wide
  y2014: B("y2014",
    P1(T.left, C([MX + 2.2, 2.6, -0.5], [MX - 3, 1.0, -12], 50), 0.06)),
  // the kiss won "best gaming moment": stars over the display case
  kiss: B("kiss",
    P1(T.beijo, C([MX, 1.3, -14.6], [MX, 1.3, -19.0], 46), 0.06)),
  // back to winter: the crashed helicopter, the med kit, then she runs past the danger
  kit: B("kit",
    P1(T.volta, C([TX + 0.2, 1.7, 3.6], [TX + 2.0, 0.9, -5.0], 50)),
    P1(T.kit, kidClose(TX + 1.2, -3.6), 0.06),
    P1(T.passa, C([TX - 0.6, 1.5, 4.0], [TX, 0.8, -6.0], 48), 0.06)),
  // the shelter by the fire: she stays by Joel
  shelter: B("shelter",
    P1(83.4, C([QX + 0.3, 1.6, 3.6], [QX + 0.1, 0.6, -0.6], 48)),
    P1(T.perdeu, kidClose(QX - 0.5, -0.5), 0.06),
    P1(T.quem, C([QX + 0.2, 1.3, 3.0], [QX + 0.1, 0.6, -0.5], 46), 0.05)),
  // which game next?
  endq: M("endq", kidClose(QX - 0.5, -0.5), kidClose(QX - 0.5, -0.5)),
};
/** impact shakes (s) */
const KICKS = [SURP, WATER, RIP, BITE, STAYS];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  hook: "mall", winter: "village", alone: "mall", remember: "mall", riley: "corr", fireflies: "mall", carousel: "mall", booth: "mall", water: "mall",
  farewell: "mall", stay: "mall", pendant: "mall", bitten: "mall", together: "mall", y2014: "mall", kiss: "mall", kit: "road", shelter: "kitchen", endq: "kitchen",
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
  remember: { t: T.outra, to: [0.95, 0.74, 1.18] },     // the memory: neon purple
  pendant: { t: T.beija, to: [1.2, 0.86, 0.95] },       // the kiss: warm pink
  shelter: { t: T.dessa, to: [1.22, 0.95, 0.74] },      // she stays: the fire warms everything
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
  { f: 0, cInf: 4, focus: () => [MX + 0.6, 1.25, -3.2] },
  { f: S(T.foi), cInf: 0 },
  { f: S(T.muito), cInf: 3, focus: () => [FX - 0.7, 0.8, 0.8] },
  { f: S(T.ellie), cInf: 0 },
  { f: S(T.abandonado), cInf: 3, focus: () => [MX - 0.2, 0.8, -2.0] },
  { f: S(T.outra), cInf: 0 },
  { f: S(T.surpresa), cInf: 3, focus: () => [CX + 0.45, 0.8, -2.2] },
  { f: S(T.leva), cInf: 0 },
  { f: S(T.agua), cInf: 3, focus: () => [MX - 0.55, 0.8, -3.5] },
  { f: S(T.rindo), cInf: 0 },
  { f: S(T.conta), cInf: 3, focus: () => [MX + 0.45, 0.8, -16.8] },
  { f: S(T.aquela), cInf: 0 },
  { f: S(T.pede), cInf: 3, focus: () => [MX - 0.45, 1.4, -19.0] },
  { f: S(T.fica), cInf: 0 },
  { f: S(T.escolhem), cInf: 3, focus: () => [MX - 0.35, 0.8, -3.4] },
  { f: S(T.left), cInf: 0 },
  { f: S(T.kit), cInf: 3, focus: () => [TX + 1.2, 0.8, -3.6] },
  { f: S(T.passa), cInf: 0 },
  { f: S(T.perdeu), cInf: 3, focus: () => [QX - 0.5, 0.8, -0.5] },
  { f: S(T.quem), cInf: 0 },
  { f: S(T.qual), cInf: 3, focus: () => [QX - 0.5, 0.8, -0.5] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  return { cInf: d.cInf, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, VOX, BX, DX, QX, FX, WX, GX, MX, S, L3 };
export const WRECK: V3 = [0, -50, 0];

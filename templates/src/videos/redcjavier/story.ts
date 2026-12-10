// "A missão que fez o Leon herói quebrou o parceiro dele: Resident Evil Darkside Chronicles (Operação Javier)" (2D characters in a
// 3D world, game-look outfits in the channel's round style). Timeline synced to the narration (audio/games/resident-evil-darkside-chronicles-javier/, 80 s).
// Sets: the night jungle road (TX -400; the village burns further in, z -50), Javier's mansion hall (HX 200), the rescue at dawn
// over the sea (HPX 3600), the base clinic (LX 320) and the base corridor (CX 260).
export const FPS = 30;
export const TOTAL = 2460; // 82 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (s), from public/resident-evil-darkside-chronicles-javier/palavras.json
export const T = {
  curativo: 0.2, braco0: 2.4, exercito: 4.1, quatro: 5.1, leon: 7.4, parceiro: 10.7, krauser: 11.8, alvo: 14.1, ex: 16.1, umbrella: 17.3,
  vila: 18.4, mas: 20.7, zumbis: 22.3, selva: 23.3, filha: 24.7, guia: 26.8, conta: 27.7, virus: 29.9, curar: 30.8, mansao: 33.6, hilda: 35.4,
  toma: 36.1, vira: 37.7, derrota: 38.9, luta: 40.5, machuca: 42.0, fim: 43.8, funde: 45.1, usa: 47.0, poder: 48.0, ajudar: 49.6, vencer: 50.4,
  fogem: 51.2, re: 53.2, saiu: 55.1, era: 56.9, trilhos: 58.4, heroi0: 60.4, heroi: 61.8, krauser2: 62.6, exercito2: 64.8, larga: 67.3,
  wesker: 69.3, curativo2: 71.9, mesma: 73.8, mudou: 75.6, qual: 77.7, comenta: 79.6,
};
export const MONSTER = T.vira;      // Hilda turns
export const ARM = T.machuca;       // Krauser's arm
export const WIN = T.vencer;        // the V-Complex falls
export const HILDA_DOWN = T.derrota + 0.4;
// kept for template modules that import them
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;
export const BOOM = 999, SHOOT = 999, FAKE = 999, SHOT = SHOOT, CUT = SHOOT;
export const ENTER = 999, PUSH = 999, GONE = 999, REVEAL = 999, SHATTER = 999;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "bandage" | "y2002" | "javier" | "village" | "manuela" | "cure" | "hilda" | "arm" | "vcomplex" | "together" | "rescue"
  | "y2009" | "hero" | "unfit" | "wesker" | "echo" | "endq";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; tint?: C3; dawn?: boolean };
const S = (s: number) => Math.round(s * FPS);
const P: Record<string, C3> = {
  noite_azul: [0.62, 0.68, 0.98], tarde_dourada: [1.16, 0.98, 0.78], teatro_vermelho: [1.25, 0.62, 0.64], carro_noite: [1.05, 0.8, 0.82],
  neon_roxo: [0.95, 0.74, 1.18], piscina_ciano: [0.72, 1.0, 1.16], cozinha_creme: [1.08, 1.04, 0.94], amanhecer_rosa: [1.1, 0.94, 0.98],
  neve_lilas: [0.88, 0.86, 1.14], escuro: [0.5, 0.54, 0.74], fogo: [1.3, 0.82, 0.6], selva: [0.74, 1.08, 0.82],
};
const D: [Crowd, number, number, Light, boolean, C3?, boolean?][] = [
  ["bandage", 0, T.quatro, "golden", false, P.noite_azul],
  ["y2002", T.quatro, T.alvo, "golden", false, P.selva],
  ["javier", T.alvo, T.mas, "golden", true, P.teatro_vermelho],
  ["village", T.mas, T.selva, "golden", false, P.fogo],
  ["manuela", T.selva, T.conta, "golden", false, P.neon_roxo],
  ["cure", T.conta, T.mansao, "golden", false, P.piscina_ciano],
  ["hilda", T.mansao, T.derrota, "golden", true, P.carro_noite],
  ["arm", T.derrota, T.fim, "golden", true, P.teatro_vermelho],
  ["vcomplex", T.fim, T.usa, "golden", true, P.escuro],
  ["together", T.usa, T.fogem, "golden", true, P.neon_roxo],
  ["rescue", T.fogem, T.re, "day", false, P.amanhecer_rosa, true],
  ["y2009", T.re, T.heroi0, "golden", true, P.cozinha_creme],
  ["hero", T.heroi0, T.krauser2, "golden", true, P.tarde_dourada],
  ["unfit", T.krauser2, T.larga, "golden", true, P.noite_azul],
  ["wesker", T.larga, T.curativo2, "golden", true, P.escuro],
  ["echo", T.curativo2, T.qual, "golden", true, P.neve_lilas],
  ["endq", T.qual, TOTAL / FPS, "golden", true, P.noite_azul],
];
export const SHOTS: ShotDef[] = D.map(([crowd, a, b, light, inside, tint, dawn], i) =>
  ({ id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(b), light, crowd, inside, tint, dawn }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;
export const SUBT = [0, 0.6, 2.4, 3.4, 5.1, 6.1, 7.4, 8.8, 10.7, 12.4, 14.1, 16.1, 17.3, 18.4, 19.4, 20.7, 21.7, 23.3, 24.7, 26.8, 27.7, 29.1, 30.8,
  32.2, 33.6, 35.4, 36.1, 37.2, 38.9, 40.5, 41.6, 43.8, 44.8, 47.0, 47.9, 49.2, 51.2, 53.2, 53.9, 55.1, 56.9, 58.2, 58.8, 60.4, 61.6, 62.6, 63.3,
  64.8, 65.6, 67.3, 68.6, 69.7, 71.9, 73.8, 74.7, 75.6, 77.7, 78.5, 79.6];
export const rainAt = (f: number) => ["bandage", "y2002", "manuela", "cure"].includes(shotAt(f).crowd);

const FLASHES: [number, number][] = [[S(MONSTER), 0.6], [S(HILDA_DOWN), 0.9], [S(ARM), 0.7], [S(T.ajudar), 0.6], [S(WIN), 1.0]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
export const alarmAt = (_f: number) => 0;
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
export const WRECK: V3 = [TX + 2.6, 0, -54]; // the village burns at the end of the jungle road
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
/** the three escape by helicopter at dawn: it lifts off the pad and heads out over the sea */
export const heliAt = (f: number): Heli => {
  const t = f / FPS, c = shotAt(f).crowd;
  if (c !== "rescue") return NOHELI;
  const k = glide(clamp01((t - T.fogem) / 2.0));
  return { pos: L3([HPX, 0.6 + 3, -6], [HPX + 6, 12, -26], k), yaw: 0.3, pitch: 0.15, roll: -0.05, vis: true, rotor: t * 40, smoke: false };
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
  // a bandage on a soldier's arm (insert), then the soldier in the jungle rain
  bandage: B("bandage",
    P1(0, C([TX, 1.3, -14], [TX, 1.25, -20], 40)),
    P1(T.braco0, close(TX + 0.3, -22), 0.06)),
  // 2002: Leon's first mission, with Krauser, down the jungle road
  y2002: B("y2002",
    P1(T.quatro, C([TX + 0.4, 1.7, -19.5], [TX, 1.0, -30], 46)),
    P1(T.leon, close(TX - 0.5, -26), 0.06),
    P1(T.parceiro, close(TX + 0.5, -26), 0.06)),
  // the target: Javier Hidalgo, tied to Umbrella
  javier: B("javier",
    P1(T.alvo, C([HX + 0.3, 1.6, 3.8], [HX + 0.2, 1.0, -1.6], 46)),
    P1(T.umbrella, close(HX + 0.2, -1.6), 0.08)),
  // the village is full of zombies
  village: B("village",
    P1(T.mas, C([TX - 1.0, 1.6, -40], [TX + 0.4, 1.1, -50], 48), 0.07)),
  // Manuela guides them through the jungle
  manuela: B("manuela",
    P1(T.selva, C([TX + 0.2, 1.6, -31], [TX, 1.0, -38], 46)),
    P1(T.filha, close(TX, -38), 0.06),
    P1(T.guia, C([TX + 0.4, 1.7, -31.5], [TX, 1.0, -44], 46), 0.05)),
  // the virus was her father's cure
  cure: B("cure",
    P1(T.conta, close(TX, -38), 0.06),
    P1(T.curar, close(TX - 1.0, -35.5), 0.06)),
  // the mansion: Hilda takes the virus and turns
  hilda: B("hilda",
    P1(T.mansao, C([HX - 0.3, 1.7, 5.4], [HX - 0.2, 1.2, -1.2], 50)),
    P1(T.hilda, close(HX + 1.2, -2.6), 0.06),
    P1(T.vira, C([HX - 0.3, 2.0, 5.8], [HX, 1.6, -1.4], 50), 0.1)),
  // Leon brings Hilda down; Krauser's arm
  arm: B("arm",
    P1(T.derrota, C([HX - 0.3, 1.7, 5.4], [HX - 0.2, 1.2, -1.2], 50), 0.06),
    P1(T.luta + 1.0, close(HX - 1.6, 0.4), 0.1)),
  // Javier merges with a giant creature
  vcomplex: B("vcomplex",
    P1(T.fim, C([HX - 0.6, 2.4, 6.6], [HX, 2.2, -2], 54), 0.08)),
  // Manuela uses her own virus to help them win
  together: B("together",
    P1(T.usa, close(HX - 0.2, 0.6), 0.06),
    P1(T.ajudar - 0.4, C([HX - 0.6, 2.4, 6.6], [HX, 2.0, -2], 54), 0.08)),
  // the three escape by helicopter
  rescue: B("rescue",
    P1(T.fogem, C([HPX - 4, 3, 8], [HPX + 2, 6, -14], 48), 0.04)),
  // 2009: the banner sits low, the face is high in frame
  y2009: B("y2009",
    P1(T.re, C([LX + 0.2, 1.1, 3.6], [LX, 0.4, -0.3], 46)),
    P1(T.era, C([LX + 0.4, 1.1, 3.6], [LX + 0.2, 0.4, -0.6], 46), 0.05),
    P1(T.trilhos, close(LX - 0.3, -0.3), 0.06)),
  // Leon comes out a hero
  hero: B("hero",
    P1(T.heroi0, close(LX - 0.3, -0.3), 0.08)),
  // Krauser: the army says he is unfit
  unfit: B("unfit",
    P1(T.krauser2, close(LX + 0.6, -0.3), 0.06),
    P1(T.exercito2, C([LX + 0.05, 1.5, 3.6], [LX + 0.05, 1.0, -0.3], 46), 0.05)),
  // he leaves the government and goes after Wesker: walking away, the camera stays back
  wesker: B("wesker",
    P1(T.larga, C([CX, 1.5, 3.4], [CX, 1.1, -6], 46), 0.03)),
  // the bandage again; Leon watching
  echo: B("echo",
    P1(T.curativo2, C([CX, 1.3, 1.6], [CX, 1.25, -4], 40), 0.05),
    P1(T.mesma, close(CX + 0.2, -1.0), 0.06)),
  endq: B("endq",
    P1(T.qual, C([CX + 0.2, 1.5, 3.4], [CX + 0.2, 1.0, -1.0], 46))),
};
/** impact shakes (s) */
const KICKS = [MONSTER, HILDA_DOWN, ARM, WIN];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const d = t - k; if (d >= 0 && d < 0.25) return (1 - d / 0.25) * (Math.round(d * FPS) % 2 ? 1 : -1); }
  return 0;
};
/** where each crowd happens: a change of place never cuts dry, it whips (CLAUDE.md, kit comum 9: chicote) */
const PLACE: Record<Crowd, string> = {
  bandage: "road", y2002: "road", javier: "hall", village: "road", manuela: "road", cure: "road", hilda: "hall", arm: "hall", vcomplex: "hall",
  together: "hall", rescue: "pad", y2009: "trailer", hero: "trailer", unfit: "trailer", wesker: "corr", echo: "corr", endq: "corr",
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
  hilda: { t: T.vira, to: [1.25, 0.6, 0.62] },            // she turns: red
  together: { t: T.vencer, to: [1.18, 1.02, 0.84] },      // they win: it warms
  unfit: { t: T.exercito2, to: [0.6, 0.64, 0.86] },       // "não serve mais": it goes cold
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
  { f: 0, cInf: 4, focus: () => [TX, 1.25, -20] },
  { f: S(T.braco0), cInf: 3, focus: () => [TX + 0.3, 1.0, -22] },
  { f: S(T.quatro), cInf: 0 },
  { f: S(T.leon), cInf: 3, focus: () => [TX - 0.5, 1.0, -26] },
  { f: S(T.parceiro), cInf: 3, focus: () => [TX + 0.5, 1.0, -26] },
  { f: S(T.alvo), cInf: 0 },
  { f: S(T.umbrella), cInf: 3, focus: () => [HX + 0.2, 1.0, -1.6] },
  { f: S(T.mas), cInf: 0 },
  { f: S(T.filha), cInf: 3, focus: () => [TX, 1.0, -38] },
  { f: S(T.guia), cInf: 0 },
  { f: S(T.conta), cInf: 3, focus: () => [TX, 1.0, -38] },
  { f: S(T.curar), cInf: 3, focus: () => [TX - 1.0, 1.0, -35.5] },
  { f: S(T.mansao), cInf: 0 },
  { f: S(T.hilda), cInf: 3, focus: () => [HX + 1.2, 1.0, -2.6] },
  { f: S(T.vira), cInf: 0 },
  { f: S(T.luta + 1.0), cInf: 3, focus: () => [HX - 1.6, 1.0, 0.4] },
  { f: S(T.fim), cInf: 0 },
  { f: S(T.usa), cInf: 3, focus: () => [HX - 0.2, 1.0, 0.6] },
  { f: S(T.ajudar - 0.4), cInf: 0 },
  { f: S(T.trilhos), cInf: 3, focus: () => [LX - 0.3, 1.0, -0.3] },
  { f: S(T.exercito2), cInf: 0 },
  { f: S(T.curativo2), cInf: 4, focus: () => [CX, 1.25, -4] },
  { f: S(T.mesma), cInf: 3, focus: () => [CX + 0.2, 1.0, -1.0] },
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

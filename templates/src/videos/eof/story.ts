// "Everything On Fire" (2D characters in a 3D world, shared kit comum/). Lia blocked Theo's number and still opens his
// profile; friends ask if she misses him, she asks a mutual friend to tell her nothing, keeps looking anyway; on the bus
// the song plays and in her head the future with Theo is still there (kitchen with kids, crying on his shoulder, the two
// holding hands while everything burns); she counts, "still time"; the profile is still open.
// Narration: audio/everything-on-fire/ (66.6 s). The narration is split at 43.0 s and the second half starts PAUSE s
// later: the song rises alone over the fire scene (CLAUDE.md, climax).
// Sets on x: street (200: bar at night, cafe by day, the fire), London room (320), kitchen (800), bus (1000),
// Lia's bedroom (620). Every shot has its own palette (comum/clima.ts), never the same twice in a row.
import { PALETAS, Paleta, paletaNoTempo } from "../comum/clima";
import { chicote } from "../comum/transicoes";
import { plano, Plano } from "../comum/enquadra";

export const FPS = 30;
export const SPLIT = 43.0, PAUSE = 3.5;
/** narration time (s, as in legendas.json) -> video time */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const TOTAL = Math.round((66.61 + PAUSE + 1.6) * FPS); // ~71.7 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (video s)
const N = (t: number) => nt(t);
export const T = {
  block: N(0.05), profile: N(1.9), ask: N(4.2), no: N(6.45), friend: N(7.57), one: N(9.55), dont: N(11.14), search: N(12.97),
  earph: N(14.82), song: N(15.78), sydney: N(18.54), london: N(20.67), guitar: N(23.99), her: N(25.72), head: N(27.17),
  kids: N(29.95), mess: N(31.92), scream: N(33.24), parents: N(35.14), shoulder: N(36.55), survive: N(38.58), fire: N(41.17),
  cut: N(43.12), pretend: N(45.83), truth: N(47.64), holds: N(48.85), count: N(50.49), time: N(51.86), out: N(54.02),
  everyone: N(58.32), only: N(60.94), open: N(62.66), why: N(64.75),
};
/** subtitle starts (video s): the faces change with each one (cast.ts ex) */
export const SUBS = [0.05, 1.9, 4.2, 6.45, 7.57, 9.55, 11.14, 12.97, 14.82, 15.78, 17.21, 18.54, 19.62, 20.67, 23.99, 25.72, 27.17, 28.4, 29.95, 31.0,
  31.92, 33.24, 35.14, 36.55, 38.58, 39.52, 41.17, 43.12, 45.83, 47.64, 48.85, 50.49, 51.86, 52.87, 54.02, 58.32, 60.94, 62.66, 64.75, 66.18].map(nt);
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- sets ----------------
const HX = 200, CX = 260, LX = 320, RX = 500, KX = 800, OX = 620, TX = -400, BX = 1000, NX = 1200;
/** feet of the people per set */
export const AT = {
  bar: [NX, 0, 0] as V3, cafe: [HX + 6.6, 0.15, -30] as V3, fire: [HX + 1.2, 0, -60] as V3,
  bus: [BX - 0.75, 0.37, -0.62] as V3, kitchen: [KX, 0, -0.4] as V3, room: [OX - 1.0, 0.36, -0.5] as V3, london: [LX, 0, 0] as V3,
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "phone1" | "bar" | "barface" | "cafe" | "cafeface" | "busphone" | "bus" | "london" | "busface" | "kitchen"
  | "kitchenface" | "sofa" | "fire" | "firewide" | "wake" | "dreamhug" | "count" | "feed" | "roomface" | "phone2" | "last";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; pal: string; plano: Plano;
  tint?: C3; night?: boolean; sunDir?: V3 };
const S = (s: number) => Math.round(s * FPS);
// crowd, start, palette, plano, inside, night
const D: [Crowd, number, string, Plano, boolean, boolean][] = [
  ["phone1", 0, "noite_azul", "detalhe", true, true],
  ["bar", T.ask, "neon_roxo", "meio", false, true],
  ["barface", T.no, "carro_noite", "rosto", false, true],
  ["cafe", T.friend, "amanhecer_rosa", "meio", false, false],
  ["cafeface", T.dont, "tarde_dourada", "rosto", false, false],
  ["busphone", T.search, "carro_noite", "detalhe", true, true],
  ["bus", T.earph, "neon_roxo", "rosto", true, true],
  ["london", T.london, "tarde_dourada", "aberto", true, false],
  ["busface", T.her, "noite_azul", "close", true, true],
  ["kitchen", T.head, "cozinha_creme", "aberto", true, false],
  ["kitchenface", T.scream, "amanhecer_rosa", "rosto", true, false],
  ["sofa", T.parents, "piscina_ciano", "meio", true, true],
  ["fire", T.survive, "teatro_vermelho", "baixo", false, true],
  ["firewide", T.fire + 1.0, "carro_noite", "aberto", false, true],
  ["wake", T.cut, "noite_azul", "rosto", true, true],
  ["dreamhug", T.holds, "tarde_dourada", "meio", true, false],
  ["count", T.count, "neon_roxo", "close", true, true],
  ["feed", T.out, "noite_azul", "detalhe", true, true],
  ["roomface", T.everyone, "neve_lilas", "rosto", true, true],
  ["phone2", T.open, "noite_azul", "detalhe", true, true],
  ["last", T.why, "neon_roxo", "close", true, true],
];
const GOLD = new Set(["teatro_vermelho", "carro_noite", "amanhecer_rosa", "tarde_dourada"]);
export const SHOTS: ShotDef[] = D.map(([crowd, a, pal, pl, inside, night], i) => ({
  id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(D[i + 1][1]), crowd, inside, night, pal, plano: pl,
  light: (night ? "day" : GOLD.has(pal) ? "golden" : "day") as Light,
  sunDir: crowd === "cafe" || crowd === "cafeface" ? [0.4, 0.35, -1] as V3 : undefined,
}));
/** the shot's palette; in "count" the light turns warm the moment she says there is still time (paletaNoTempo) */
export const palOf = (s: ShotDef, t = 0): Paleta =>
  s.crowd === "count" ? paletaNoTempo(t, [{ t: 0, p: "neon_roxo" }, { t: T.time, p: "amanhecer_rosa" }]) : PALETAS[s.pal];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;

/** soft white flashes into and out of the dreams */
const FLASHES: [number, number][] = [[S(T.head), 0.7], [S(T.cut), 0.5], [S(T.holds), 0.6], [S(T.count), 0.5]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
export const alarmAt = (_f: number) => 0;
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => true;
/** the bus moves: how far the outside has slid (m) */
export const busRun = (t: number) => 9 * t;

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const move = (a: Cam, b: Cam, f: number, f0: number, f1: number, ease = glide): Cam => {
  const k = ease((f - f0) / (f1 - f0));
  return { pos: L3(a.pos, b.pos, k), look: L3(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k };
};
const C = (pos: V3, look: V3, fov = 45, roll = 0): Cam => ({ pos, look, fov, roll });
const lin = (u: number) => clamp01(u);
/** a slow push: the plano from `a` to a bit closer */
/** our toon heads are big: the kit distances, scaled so a "rosto" keeps head and shoulders */
const FAR: Partial<Record<Plano, number>> = { close: 2.3, rosto: 2.1, meio: 1.15 };
const plano2 = (p: Plano, alvo: V3, ang = 0, lado = 0): Cam => {
  const c = plano(p, alvo, ang, lado) as Cam, k = FAR[p] ?? 1;
  return { ...c, pos: [c.look[0] + (c.pos[0] - c.look[0]) * k, c.look[1] + (c.pos[1] - c.look[1]) * k, c.look[2] + (c.pos[2] - c.look[2]) * k] };
};
const push = (c: Crowd, p: Plano, alvo: V3, ang = 0, lado = 0, k = 0.12) => (f: number) => {
  const s = SHOTS[sid(c) - 1], c0 = plano2(p, alvo, ang, lado);
  const c1: Cam = { ...c0, pos: L3(c0.pos, c0.look, k) };
  return move(c0, c1, f, s.a, s.b, lin);
};
const M = (c: Crowd, a: Cam, b: Cam, ease = lin) => (f: number) => { const s = SHOTS[sid(c) - 1]; return move(a, b, f, s.a, s.b, ease); };
const P2 = (p: Plano, alvo: V3, ang = 0, lado = 0) => plano2(p, alvo, ang, lado);
const bar = AT.bar, cafe = AT.cafe, kit = AT.kitchen, fire = AT.fire;
/** seated people: the 'feet' plano() aims at, so the head lands where a standing head would */
const SIT = (p: V3): V3 => [p[0], p[1] - 0.65, p[2]];
const bus = SIT(AT.bus), room = SIT(AT.room);
// the phone in Lia's hands in her room (fx card at PHONE)
export const PHONE: V3 = [OX, 1.2, 0.6];
const CAMS: Record<Crowd, (f: number) => Cam> = {
  phone1: M("phone1", C([OX, 1.25, 1.85], [OX, 1.22, 0.2], 44), C([OX, 1.25, 1.62], [OX, 1.22, 0.2], 42)),
  // outside the bar: Lia between two friends (three abreast), slight angle
  bar: push("bar", "meio", bar, -12, 0, 0.1),
  barface: push("barface", "rosto", bar, -8, 0, 0.12),
  cafe: push("cafe", "meio", [cafe[0] - 0.05, cafe[1], cafe[2] + 0.38], -105, 0, 0.08),
  cafeface: push("cafeface", "rosto", cafe, -115, 0, 0.12),
  busphone: M("busphone", C([BX - 0.3, 1.45, 1.35], [BX - 0.65, 1.0, 0.25], 42), C([BX - 0.35, 1.4, 1.15], [BX - 0.65, 1.0, 0.25], 40)),
  // seated: feet on the bus floor, the head at ~1.15 m
  bus: push("bus", "rosto", bus, 25, 0, 0.1),
  london: M("london", C([LX + 1.2, 1.6, 4.0], [LX - 0.6, 1.0, -1.5], 50), C([LX + 1.1, 1.57, 3.7], [LX - 0.6, 1.0, -1.5], 48)),
  busface: push("busface", "close", bus, 20, 0, 0.1),
  kitchen: M("kitchen", C([KX + 0.4, 1.7, 5.4], [KX, 1.0, -1.2], 50), C([KX + 0.3, 1.6, 4.4], [KX, 1.0, -1.2], 46)),
  kitchenface: push("kitchenface", "rosto", [kit[0] - 0.35, 0, kit[2]], -10, 0, 0.12),
  sofa: push("sofa", "meio", [room[0] - 0.28, room[1] + 0.2, room[2]], 10, 0, 0.1),
  fire: push("fire", "baixo", fire, 0, 0, 0.08),
  firewide: M("firewide", P2("aberto", fire, 0), { ...P2("aberto", fire, 0), pos: [fire[0], 2.6, fire[2] + 9.5] }),
  wake: push("wake", "rosto", bus, -25, 0, 0.1),
  dreamhug: push("dreamhug", "meio", [kit[0] + 0.22, 0, kit[2]], 10, 0, 0.1),
  count: push("count", "close", bus, -10, 0, 0.12),
  feed: M("feed", C([OX, 1.25, 1.95], [OX, 1.29, 0.2], 46), C([OX, 1.25, 1.8], [OX, 1.29, 0.2], 44)),
  roomface: push("roomface", "rosto", room, -15, 0, 0.1),
  phone2: M("phone2", C([OX, 1.25, 1.85], [OX, 1.22, 0.2], 44), C([OX, 1.25, 1.55], [OX, 1.22, 0.2], 42)),
  last: push("last", "close", room, 0, 0, 0.14),
};
export const kickAt = (_t: number) => 0;
/** which place a shot is in (for the no-hard-cut rule) */
const PLACE: Record<Crowd, string> = {
  phone1: "room", sofa: "room", feed: "room", roomface: "room", phone2: "room", last: "room", bar: "neon", barface: "neon",
  cafe: "street", cafeface: "street", fire: "street", firewide: "street", busphone: "bus", bus: "bus", busface: "bus", wake: "bus", count: "bus",
  london: "london", kitchen: "kitchen", kitchenface: "kitchen", dreamhug: "kitchen",
};
/** whip pan (comum/transicoes chicote) across every change of place: 4 frames out of the old shot, 4 into the new one;
 *  the cut lands in the middle of the turn, under the blur */
const WH = 4;
const whip = (id: number, f: number): (Cam & { borrao: number }) | null => {
  const s = SHOTS[id - 1], nx = SHOTS[id], pv = SHOTS[id - 2];
  if (nx && f >= s.b - WH && PLACE[nx.crowd] !== PLACE[s.crowd])
    return chicote(CAMS[s.crowd](f), CAMS[nx.crowd](nx.a), (s.b - WH) / FPS, (2 * WH) / FPS, f / FPS);
  if (pv && f < s.a + WH && PLACE[pv.crowd] !== PLACE[s.crowd])
    return chicote(CAMS[pv.crowd](s.a - 1), CAMS[s.crowd](f), (s.a - WH) / FPS, (2 * WH) / FPS, f / FPS);
  return null;
};
export const camAt = (id: number, f: number): Cam => whip(id, f) ?? CAMS[SHOTS[id - 1].crowd](f);
export const baseCam = (id: number, f: number): Cam => CAMS[SHOTS[id - 1].crowd](f);
/** motion blur of the whip, 0..1 (Fire.tsx) */
export const blurAt = (f: number) => whip(shotAt(f).id, f)?.borrao ?? 0;

// ---------------- lens blur per shot (cInf px at 1080; 0 = sharp), focus on the shot's look point ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const DOF_BY: Partial<Record<Plano, number>> = { close: 6, rosto: 5, meio: 4, detalhe: 5, baixo: 3, aberto: 1, pernas: 3, ombro: 4 };
export const dofAt = (f: number) => {
  const s = shotAt(f);
  return { cInf: DOF_BY[s.plano] ?? 2, focus: undefined as ((f: number) => V3) | undefined };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, TX, BX, NX, S };
export const WRECK: V3 = [0, -50, 0];

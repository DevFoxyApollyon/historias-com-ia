// "Young Girl A" (siinamota, 2013; 2D characters in a 3D world, shared kit comum/). Mei is skipped at roll call and
// nobody notices; on the street she is just one more, like the "Girl A" of Japanese papers; in her room the song plays
// (the producer started at 14, alone, after leaving the school band); the song speaks for whoever feels left over, in a
// sweet robot voice (climax: the song rises alone); at the bus stop Ren sits beside her and only asks her name; the
// song became the most played Vocaloid song in 2023; the producer died in 2015 at 20 (rest in peace); next day she
// answers the roll call. Narration: audio/young-girl-a/ (61.8 s), split at SPLIT, second half PAUSE s later.
// Sets on x: classroom (200), Mei's room (620), bus stop (1000), neon street (1200).
import { PALETAS, Paleta, paletaNoTempo } from "../comum/clima";
import { chicote } from "../comum/transicoes";
import { plano, Plano } from "../comum/enquadra";

export const FPS = 30;
export const SPLIT = 38.95, PAUSE = 4.0;
/** narration time (s, as in palavras.json) -> video time */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const TOTAL = Math.round((61.81 + PAUSE + 1.8) * FPS); // ~67.6 s
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// narration beats (video s)
const N = (t: number) => nt(t);
export const T = {
  skip: N(0), nobody: N(2.4), nor: N(3.72), school: N(5.24), noname: N(7.8), girlA: N(8.82), hide: N(11.24),
  earph: N(13.3), song: N(14.3), rin: N(16.84), began: N(19.42), alone: N(21.64), band: N(22.4), bully: N(24.26), her: N(25.54),
  left: N(26.82), pass: N(29.54), scream: N(32.02), irony: N(34.7), robot: N(36.1), cala: N(37.3),
  ren: N(39.2), sat: N(40.36), advice: N(41.78), name: N(42.86), y2023: N(44.62), most: N(45.92), millions: N(48.52),
  gone: N(50.56), twenty: N(52.8), rip: N(54.46), next: N(56.28), present: N(59.0), you: N(59.86), talk: N(60.94), end: N(61.81),
};
/** subtitle starts (video s): the faces change with each one (cast.ts ex) */
export const SUBS = [0, 2.4, 3.72, 5.24, 7.8, 8.82, 11.24, 13.3, 14.3, 16.84, 19.42, 21.64, 22.4, 24.26, 25.54, 26.82, 29.54, 32.02,
  34.7, 36.1, 37.3, 39.2, 40.36, 41.78, 42.86, 44.62, 45.92, 48.52, 50.56, 52.8, 54.46, 56.28, 59.0, 59.86, 60.94].map(nt);
export const T_SINK = 999, T_WAR = 999, T_NOT = 999;

// ---------------- sets ----------------
const SX = 200, OX = 620, PX = 1000, NX = 1200;
const HX = SX, LX = 320, KX = 800, BX = PX, RX = 500, CX = 260, TX = -400;
/** feet of the people per set (seated: y = seat top - 0.1) */
export const AT = {
  mei: [SX + 1.1, 0.35, 1.5] as V3, ren: [SX + 2.0, 0.35, 1.5] as V3,
  rua: [NX - 0.3, 0, 0] as V3, cama: [OX - 1.3, 0.36, -0.6] as V3, quarto: [OX + 0.75, 0, -0.6] as V3,
  banco: [PX - 0.45, 0.52, 2.4] as V3, bancoRen: [PX + 0.12, 0.52, 2.4] as V3,
};
/** desks of the classroom (feet of whoever sits there) */
export const DESKS: V3[] = [];
for (const z of [-1.3, 0.1, 1.5]) for (const x of [-1.6, -0.25, 1.1, 2.0]) DESKS.push([SX + x, 0.35, z]);

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "lista" | "classe" | "classeface" | "rua" | "ruaface" | "jornal" | "fone" | "teclado" | "quartoface"
  | "janela" | "grito" | "robo" | "ponto" | "pontoface" | "celular2" | "juntos" | "tributo" | "tributo2" | "lista2" | "presente";
export type C3 = [number, number, number];
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; inside: boolean; pal: string; plano: Plano;
  tint?: C3; night?: boolean; sunDir?: V3 };
const S = (s: number) => Math.round(s * FPS);
// crowd, start, palette, plano, inside, night
const D: [Crowd, number, string, Plano, boolean, boolean][] = [
  ["lista", 0, "neve_lilas", "detalhe", true, false],
  ["classe", T.nobody, "piscina_ciano", "meio", true, false],
  ["classeface", T.nor, "neve_lilas", "rosto", true, false],
  ["rua", T.school, "neon_roxo", "aberto", false, true],
  ["ruaface", T.noname, "carro_noite", "rosto", false, true],
  ["jornal", T.girlA, "noite_azul", "detalhe", false, true],
  ["fone", T.earph, "neon_roxo", "detalhe", true, true],
  ["teclado", T.began, "tarde_dourada", "detalhe", true, true],
  ["quartoface", T.her, "noite_azul", "rosto", true, true],
  ["janela", T.left, "carro_noite", "aberto", true, true],
  ["grito", T.scream, "neve_lilas", "close", true, true],
  ["robo", T.robot, "teatro_vermelho", "rosto", true, true],
  ["ponto", T.ren, "noite_azul", "meio", false, true],
  ["pontoface", T.advice, "neve_lilas", "meio", false, true],
  ["celular2", T.y2023, "tarde_dourada", "detalhe", false, false],
  ["juntos", T.millions, "amanhecer_rosa", "meio", false, false],
  ["tributo", T.gone, "noite_azul", "aberto", true, true],
  ["tributo2", T.rip, "neve_lilas", "detalhe", true, true],
  ["lista2", T.next, "amanhecer_rosa", "detalhe", true, false],
  ["presente", T.present, "tarde_dourada", "meio", true, false],
];
const GOLD = new Set(["teatro_vermelho", "carro_noite", "amanhecer_rosa", "tarde_dourada"]);
export const SHOTS: ShotDef[] = D.map(([crowd, a, pal, pl, inside, night], i) => ({
  id: i + 1, a: S(a), b: i === D.length - 1 ? TOTAL : S(D[i + 1][1]), crowd, inside, night, pal, plano: pl,
  light: (night ? "day" : GOLD.has(pal) ? "golden" : "day") as Light,
  sunDir: crowd === "juntos" || crowd === "celular2" ? [0.5, 0.3, -1] as V3 : undefined,
}));
/** the shot's palette; at the bus stop the light turns warm the moment Ren asks her name (paletaNoTempo) */
export const palOf = (s: ShotDef, t = 0): Paleta =>
  s.crowd === "pontoface" ? paletaNoTempo(t, [{ t: 0, p: "neve_lilas" }, { t: T.name, p: "amanhecer_rosa" }]) : PALETAS[s.pal];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sid = (c: Crowd) => SHOTS.find((s) => s.crowd === c)!.id;

/** soft white flashes: into the climax and into the next morning */
const FLASHES: [number, number][] = [[S(T.robot), 0.4], [S(T.next), 0.6]];
export const flashAt = (f: number) => {
  let v = 0;
  for (const [a, k] of FLASHES) { const d = f - a; if (d >= 0 && d < 8) v = Math.max(v, k * [1, 0.6, 0.4, 0.25, 0.15, 0.08, 0.04, 0.02][d]); }
  return v;
};
export const alarmAt = (_f: number) => 0;
export const darkAt = (_f: number) => 0;
export const tankBroken = (_f: number) => true;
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
/** our toon heads are big: the kit distances, scaled so a "rosto" keeps head and shoulders */
const FAR: Partial<Record<Plano, number>> = { close: 2.3, rosto: 2.1, meio: 1.15, ombro: 1.3 };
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
/** seated people: the 'feet' plano() aims at, so the head lands where a standing head would */
const SIT = (p: V3): V3 => [p[0], p[1] - 0.65, p[2]];
const mei = SIT(AT.mei), cama = SIT(AT.cama), banco = SIT(AT.banco);
const meio2: V3 = [(AT.banco[0] + AT.bancoRen[0]) / 2, AT.banco[1] - 0.65, AT.banco[2]];
// close-up cards: the roll call on the teacher's desk, the paper in the street, the phones, the keyboard
export const LISTA: V3 = [SX - 0.2, 1.0, -2.3];
export const JORNAL: V3 = [NX + 0.6, 1.5, 3.2];
export const PHONE: V3 = [OX - 1.1, 0.95, 0.1];
export const PHONE2: V3 = [PX - 0.15, 1.05, 1.9];
export const TECLADO: V3 = [OX + 0.92, 0.86, -1.55];
const CAMS: Record<Crowd, (f: number) => Cam> = {
  lista: M("lista", C([LISTA[0], 1.05, LISTA[2] + 1.35], LISTA, 40), C([LISTA[0], 1.03, LISTA[2] + 1.15], LISTA, 38)),
  // from the front of the room toward the back row, where Mei sits
  classe: M("classe", C([SX + 0.3, 1.7, -2.6], [SX + 0.8, 0.8, 1.2], 44), C([SX + 0.4, 1.62, -2.0], [SX + 0.9, 0.8, 1.3], 42)),
  classeface: push("classeface", "rosto", mei, 168, 0, 0.12),
  rua: M("rua", C([NX + 0.4, 1.5, 6], [NX, 1.4, -6], 46), C([NX + 0.3, 1.45, 4.6], [NX, 1.4, -6], 44)),
  ruaface: push("ruaface", "rosto", AT.rua, 8, 0, 0.12),
  jornal: M("jornal", C([JORNAL[0], JORNAL[1] + 0.05, JORNAL[2] + 1.4], JORNAL, 40), C([JORNAL[0], JORNAL[1] + 0.02, JORNAL[2] + 1.2], JORNAL, 38)),
  fone: M("fone", C([PHONE[0] + 0.05, PHONE[1] + 0.05, PHONE[2] + 1.35], PHONE, 40), C([PHONE[0], PHONE[1] + 0.03, PHONE[2] + 1.15], PHONE, 38)),
  teclado: M("teclado", C([TECLADO[0] - 0.6, 1.25, TECLADO[2] + 1.1], [TECLADO[0], 0.86, TECLADO[2]], 42), C([TECLADO[0] - 0.2, 1.15, TECLADO[2] + 0.85], [TECLADO[0], 0.86, TECLADO[2]], 40)),
  quartoface: push("quartoface", "rosto", cama, 20, 0, 0.1),
  // through the window frame (moldura, world.ts): Mei small on the bed, the rain in front
  janela: M("janela", C([OX + 0.9, 1.5, 2.4], [OX - 1.2, 0.85, -0.6], 46), C([OX + 0.8, 1.45, 2.1], [OX - 1.2, 0.85, -0.6], 44)),
  grito: push("grito", "close", cama, -15, 0, 0.12),
  robo: push("robo", "rosto", cama, 5, 0, 0.18),
  ponto: M("ponto", C([PX + 0.2, 1.3, -3.2], [PX - 0.1, 0.95, 2.4], 44), C([PX + 0.15, 1.25, -2.4], [PX - 0.1, 0.95, 2.4], 42)),
  pontoface: push("pontoface", "meio", meio2, 168, 0, 0.12),
  celular2: M("celular2", C([PHONE2[0], PHONE2[1] + 0.05, PHONE2[2] - 1.35], PHONE2, 40), C([PHONE2[0], PHONE2[1] + 0.03, PHONE2[2] - 1.15], PHONE2, 38)),
  juntos: push("juntos", "meio", meio2, 188, 0, 0.1),
  // behind the two of them, the keyboard alone under the lights
  tributo: M("tributo", C([OX + 0.4, 1.55, 2.6], [OX + 1.2, 0.95, -1.7], 46), C([OX + 0.5, 1.5, 2.1], [OX + 1.2, 0.95, -1.7], 44)),
  tributo2: M("tributo2", C([TECLADO[0], 1.1, TECLADO[2] + 0.75], [TECLADO[0], 0.88, TECLADO[2]], 40), C([TECLADO[0], 1.05, TECLADO[2] + 0.55], [TECLADO[0], 0.88, TECLADO[2]], 38)),
  lista2: M("lista2", C([LISTA[0], 1.05, LISTA[2] + 1.35], LISTA, 40), C([LISTA[0], 1.03, LISTA[2] + 1.15], LISTA, 38)),
  // through the classroom door (moldura, world.ts)
  presente: M("presente", C([SX + 1.4, 1.5, -2.9], [SX + 1.5, 0.75, 1.5], 40), C([SX + 1.4, 1.45, -2.3], [SX + 1.5, 0.75, 1.5], 38)),
};
export const kickAt = (_t: number) => 0;
/** which place a shot is in (for the no-hard-cut rule) */
const PLACE: Record<Crowd, string> = {
  lista: "sala", classe: "sala", classeface: "sala", lista2: "sala", presente: "sala", rua: "rua", ruaface: "rua", jornal: "rua",
  fone: "quarto", teclado: "quarto", quartoface: "quarto", janela: "quarto", grito: "quarto", robo: "quarto", tributo: "quarto", tributo2: "quarto",
  ponto: "ponto", pontoface: "ponto", celular2: "ponto", juntos: "ponto",
};
/** whip pan (comum/transicoes chicote) across every change of place: 4 frames out of the old shot, 4 into the new one */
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
/** motion blur of the whip, 0..1 */
export const blurAt = (f: number) => whip(shotAt(f).id, f)?.borrao ?? 0;

// ---------------- lens blur per shot ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const DOF_BY: Partial<Record<Plano, number>> = { close: 6, rosto: 5, meio: 4, detalhe: 5, baixo: 3, aberto: 1, pernas: 3, ombro: 4 };
export const dofAt = (f: number) => {
  const s = shotAt(f);
  return { cInf: DOF_BY[s.plano] ?? 2, focus: undefined as ((f: number) => V3) | undefined };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HX, CX, LX, RX, KX, OX, TX, BX, NX, SX, PX, S, sid };
export const WRECK: V3 = [0, -50, 0];

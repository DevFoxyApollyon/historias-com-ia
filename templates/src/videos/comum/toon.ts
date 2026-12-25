// Base compartilhada do elenco (copie para src/videos/<nome>/toon.ts). Novidades sobre tekit/toon.ts:
// expressões com blush / suor / lágrima / raiva / brilho, cabelo "long", moletom com capuz + fone no pescoço,
// poses do casal (reach = dar a mão, hug = abraçar pelo ombro, give = entregar objeto) e o casal fixo GAROTO / GAROTA.
// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
const NL = String.fromCharCode(10);
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid" | "chibi";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build; glasses?: string;
  /** fone de ouvido no pescoço (cor das conchas) */
  headphones?: string;
  /** moletom: capuz atrás do pescoço + cordões */
  hoodie?: boolean;
  /** rosto fixo do personagem (mesma cabeça em todo vídeo); ganha do opts.seed */
  seed?: number;
  /** borda de luz na roupa escura (cor do contra-luz); separa o boneco do fundo noturno */
  rim?: string;
  // ---- detalhes de roupa (todos opcionais) ----
  /** estampa no peito: cor de uma forma simples (onda/estrela/listra), nunca logo */
  estampa?: string; estampaForma?: "onda" | "estrela" | "listras" | "coracao";
  /** gola: "redonda" | "v" | "camisa" (cor = gola) */
  gola?: string; golaForma?: "redonda" | "v" | "camisa";
  /** jaqueta aberta com zíper (cor da camiseta por baixo) */
  aberta?: string;
  /** punho e barra canelados (moletom já tem) */
  punho?: boolean;
  /** tênis: cor do detalhe (sola branca + faixa) */
  tenis?: string;
  /** calça: "jeans" (costura clara) | "barra" (barra dobrada) */
  calca?: "jeans" | "barra";
  // ---- clima ----
  cachecol?: string; mochila?: string; xadrez?: string;
  // ---- estilo próprio "fofo" (ver CLAUDE.md): olhos ovais altos, bochecha rosada sempre, mão clara redonda, roupa larga ----
  fofo?: boolean;
  // ---- games: roupa do jogo no nosso estilo (sem logo) ----
  /** manga de outra cor (camiseta por cima de manga longa) */
  manga?: string;
  colete?: string; coldre?: string; luvas?: string; ombreira?: string; barba?: string; cinturao?: string;
  /** capa/manto atrás do corpo (cor); balança com o vento */
  capa?: string;
  /** saia pregueada por cima da calça (a calça vira meia/meia-calça); com xadrez = saia xadrez */
  saia?: string;
  /** gravata (uniforme escolar, agente) */
  gravata?: string;
  /** cor da íris DENTRO do olho (zumbi/monstro: "#ff2a1e"); nunca brilho solto fora do olho */
  olhos?: string;
  /** cara de vilão: sem bochecha rosada, pálpebra pesada, sobrancelha em V, sorriso de canto e olheira */
  vilao?: boolean;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
/** casal fixo das histórias de música (CLAUDE.md): ele de moletom preto e fone azul, ela de cabelo preto meio grande */
export const GAROTO: Outfit = { jacket: "#24242c", pants: "#2c2c38", boots: "#f2f2f2", hat: "tufos", fofo: true, hair: "#2a1e1a", headphones: "#2f7de1", hoodie: true,
  seed: 3, rim: "#8fb4ff", estampa: "#2f7de1", estampaForma: "onda", tenis: "#2f7de1", calca: "jeans" };
export const GAROTA: Outfit = { jacket: "#d65a7a", pants: "#34324a", boots: "#f2ece4", hat: "long", fofo: true, hair: "#15111a", skin: "#f6d6bc",
  seed: 5, rim: "#ffc2d4", gola: "#fbeff2", golaForma: "camisa", punho: true, tenis: "#d65a7a", calca: "barra", buttons: "#fbeff2" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "sad" | "worried" | "zombie"
  | "blush" | "shy" | "love" | "cry" | "surprised" | "sweat" | "annoyed" | "sleepy" | "determined"
  // estilo próprio (dez/2026)
  | "linha" | "olhaLado" | "olhosGrandes" | "apaixonado" | "estrelas" | "emburrado" | "choro" | "piscadinha" | "pensativo"
  | "envergonhado" | "assustado" | "feliz" | "gatinho" | "tedio" | "olhaBaixo"
  // choro de anime (09/12/2026): marejado = segurando o choro; chorando = olho aberto com rios; berreiro = cachoeira
  | "marejado" | "chorando" | "berreiro";
type EyeK = "blank" | "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral" | "oval" | "ovalLid"
  | "linhaV" | "lado" | "grande" | "coracao" | "estrela" | "cima" | "susto" | "baixo" | "molhado";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick" | "pout" | "gato" | "aberta";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  sad: { eye: ["lid", "lid"], brow: [-5, 3], mouth: "frown" },
  worried: { eye: ["small", "small"], brow: [-6, 3], mouth: "wave" },
  zombie: { eye: ["blank", "blank"], brow: [4, -2], mouth: "teeth" },
  blush: { eye: ["happy", "happy"], brow: [-2, -1], mouth: "smile" },
  shy: { eye: ["small", "small"], brow: [-4, 2], mouth: "wave" },
  love: { eye: ["happy", "happy"], brow: [-3, -2], mouth: "smileWide" },
  cry: { eye: ["squeeze", "squeeze"], brow: [-6, 3], mouth: "wave" },
  surprised: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "o" },
  sweat: { eye: ["lid", "lid"], brow: [-3, 1], mouth: "dash" },
  annoyed: { eye: ["slit", "slit"], brow: [4, -2], mouth: "dash" },
  sleepy: { eye: ["dash", "dash"], brow: [1, 0], mouth: "o" },
  determined: { eye: ["dot", "dot"], brow: [5, -3], mouth: "smirk" },
  linha: { eye: ["linhaV", "linhaV"], brow: [0, -1], mouth: "smile" },
  olhaLado: { eye: ["lado", "lado"], brow: [1, -1], mouth: "dash" },
  olhosGrandes: { eye: ["grande", "grande"], brow: [-5, -4], mouth: "o" },
  apaixonado: { eye: ["coracao", "coracao"], brow: [-3, -2], mouth: "aberta" },
  estrelas: { eye: ["estrela", "estrela"], brow: [-4, -4], mouth: "aberta" },
  emburrado: { eye: ["lid", "lid"], brow: [4, -3], mouth: "pout" },
  choro: { eye: ["squeeze", "squeeze"], brow: [-6, 4], mouth: "O" },
  piscadinha: { eye: ["happy", "dot"], brow: [-2, -3], mouth: "smirk" },
  pensativo: { eye: ["cima", "cima"], brow: [-3, 0], mouth: "dash" },
  envergonhado: { eye: ["baixo", "baixo"], brow: [-4, 2], mouth: "wave" },
  assustado: { eye: ["susto", "susto"], brow: [-7, -5], mouth: "wave" },
  feliz: { eye: ["happy", "happy"], brow: [-3, -2], mouth: "aberta" },
  gatinho: { eye: ["happy", "happy"], brow: [-1, -1], mouth: "gato" },
  tedio: { eye: ["slit", "slit"], brow: [1, 1], mouth: "dash" },
  olhaBaixo: { eye: ["baixo", "baixo"], brow: [-2, 1], mouth: "frown" },
  marejado: { eye: ["molhado", "molhado"], brow: [-6, 3], mouth: "frown" },
  chorando: { eye: ["molhado", "molhado"], brow: [-7, 4], mouth: "wave" },
  berreiro: { eye: ["squeeze", "squeeze"], brow: [-8, 5], mouth: "O" },
};
/** marcas por cima do rosto (referência: o rosto troca a cada fala) */
/** tears: true/"rio" = rio fino descendo a bochecha com gotas; "cachoeira" = jorro de anime; "canto" = só uma gota no canto */
type Extra = { blush?: boolean; sweat?: boolean; tears?: boolean | "rio" | "cachoeira" | "canto"; anger?: boolean; sparkle?: boolean };
const EXTRA: Partial<Record<Expr, Extra>> = {
  nervous: { sweat: true }, worried: { sweat: true }, blush: { blush: true }, shy: { blush: true, sweat: true },
  love: { blush: true, sparkle: true }, cry: { tears: true }, sweat: { sweat: true }, annoyed: { anger: true },
  relief: { blush: true }, laugh: { blush: true },
  linha: { blush: true }, apaixonado: { blush: true }, estrelas: { sparkle: true }, emburrado: { blush: true }, choro: { tears: true },
  envergonhado: { blush: true, sweat: true }, assustado: { sweat: true }, feliz: { blush: true }, gatinho: { blush: true },
  marejado: { blush: true, tears: "canto" }, chorando: { blush: true, tears: "rio" }, berreiro: { blush: true, tears: "cachoeira" },
};
const BLUSH = "rgba(255,110,130,0.55)", SWEAT = "#9fd4ff", TEAR = "#7cc4ff", ANGER = "#e0364a";
const spark = (p: Pen, x: number, y: number, r: number) =>
  p.poly([[x, y - r], [x + 0.28 * r, y - 0.28 * r], [x + r, y], [x + 0.28 * r, y + 0.28 * r], [x, y + r], [x - 0.28 * r, y + 0.28 * r], [x - r, y], [x - 0.28 * r, y - 0.28 * r]], "#fff6c8", 0.18 * r);
// ---- lágrimas de anime: azul claro com faixa de brilho, contorno fino; rios que ondulam e gotas que descem e caem ----
const TEAR_A = "#a8dcff", TEAR_B = "#5aaef0";
const fracT = (x: number) => x - Math.floor(x);
const gota = (p: Pen, x: number, y: number, r: number, u: number) => {
  p.poly([[x, y - 1.9 * r], [x + 0.75 * r, y - 0.5 * r], [x + r, y + 0.3 * r], [x + 0.6 * r, y + r], [x, y + 1.15 * r], [x - 0.6 * r, y + r], [x - r, y + 0.3 * r], [x - 0.75 * r, y - 0.5 * r]], TEAR_A, 1.4 * u);
  p.ell(x - 0.35 * r, y + 0.1 * r, 0.22 * r, 0.4 * r, "rgba(255,255,255,0.9)", 0);
};
/** rio de lágrima do canto do olho até o queixo; largura ondula com o tempo (em degraus, como desenho) */
const rio = (p: Pen, x: number, y0: number, y1: number, sd: number, u: number, t: number, largo: number) => {
  const q = Math.floor(t * 12) / 12, n = 9, esq: P2[] = [], dir: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, y = y0 + (y1 - y0) * k, cx = x + sd * (2 + 5 * k * k) * u;
    const w = largo * u * (0.55 + 0.45 * k) * (1 + 0.18 * Math.sin(q * 11 + k * 7 + sd));
    esq.push([cx - w, y]); dir.push([cx + w, y]);
  }
  const pts = [...esq, ...dir.reverse()];
  p.g.save(); const gr = p.g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, TEAR_A); gr.addColorStop(1, TEAR_B);
  p.path(pts, true); p.g.fillStyle = gr; p.g.fill(); p.g.restore();
  p.poly(pts, null, 1.4 * u);
  p.stroke(esq.slice(1, -1).map(([a, b]) => [a + largo * 0.45 * u, b] as P2), 1.2 * u, "rgba(255,255,255,0.85)");
  // gotinhas descendo dentro do rio e uma caindo do queixo
  for (let j = 0; j < 2; j++) { const k = fracT(q * 0.9 + j * 0.5 + (sd > 0 ? 0.25 : 0)); const yy = y0 + (y1 - y0) * k; gota(p, x + sd * (2 + 5 * k * k) * u, yy, largo * 0.9 * u, u); }
  const kc = fracT(q * 1.3 + (sd > 0 ? 0.5 : 0));
  gota(p, x + sd * 7 * u, y1 + kc * 40 * u, largo * 0.85 * u * (1 - 0.4 * kc), u);
};
/** cachoeira de anime: dois jatos largos que saem do olho, abrem para fora e respingam */
const cachoeira = (p: Pen, x: number, y0: number, sd: number, u: number, t: number) => {
  const q = Math.floor(t * 12) / 12, n = 10, esq: P2[] = [], dir: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, y = y0 + 58 * u * k, cx = x + sd * (6 + 26 * k) * u + sd * 3 * u * Math.sin(q * 14 + k * 5);
    const w = (4 + 7 * k) * u * (1 + 0.12 * Math.sin(q * 17 + k * 9));
    esq.push([cx - w, y]); dir.push([cx + w, y]);
  }
  const pts = [...esq, ...dir.reverse()];
  p.g.save(); const gr = p.g.createLinearGradient(0, y0, 0, y0 + 58 * u); gr.addColorStop(0, TEAR_A); gr.addColorStop(1, TEAR_B);
  p.path(pts, true); p.g.fillStyle = gr; p.g.fill(); p.g.restore();
  p.poly(pts, null, 1.6 * u);
  for (let k = 1; k < 4; k++) p.stroke(esq.slice(k, k + 5).map(([a, b]) => [a + (3 + k * 2) * u, b] as P2), 1.3 * u, "rgba(255,255,255,0.8)");
  for (let j = 0; j < 4; j++) { // respingos saindo da ponta
    const k = fracT(q * 1.6 + j * 0.25), bx = x + sd * (32 + 18 * k + j * 3) * u, by = y0 + (58 + 22 * k - 30 * k * (1 - k) * 2) * u;
    gota(p, bx, by, (3.2 - 1.6 * k) * u, u);
  }
};
const extras = (p: Pen, expr: Expr, cx: number, cy: number, ex: number, fx: number, u: number, facing: number, side = false, blushY = cy + 11 * u, t = 0, ey = cy) => {
  const E = EXTRA[expr];
  if (!E) return;
  const s = facing || 1;
  if (E.blush) for (const sd of side ? [1] : [-1, 1]) p.ell(fx + sd * (ex + 4 * u), blushY, 8.5 * u, 4.5 * u, BLUSH, 0);
  if (E.sweat) {
    const x = side ? cx - 30 * u : cx + 40 * u * s, y = cy - 22 * u;
    p.poly([[x, y - 9 * u], [x + 4.5 * u, y + 1 * u], [x, y + 6 * u], [x - 4.5 * u, y + 1 * u]], SWEAT, 2 * u);
  }
  if (E.tears) for (const sd of side ? [1] : [-1, 1]) {
    const x = fx + sd * ex, y = ey + 8 * u, tipo = E.tears === true ? "rio" : E.tears;
    if (tipo === "canto") { if (sd > 0 || side) gota(p, x + sd * 7 * u, y + 2 * u + 2 * u * Math.sin(Math.floor(t * 12) * 0.7), 2.6 * u, u); }
    else if (tipo === "cachoeira") cachoeira(p, x, y - 2 * u, sd, u, t);
    else rio(p, x + sd * 3 * u, y, cy + 44 * u, sd, u, t, 2.6);
  }
  if (E.anger) {
    const x = cx + 32 * u * s, y = cy - 30 * u;
    for (const [a, b] of [[[-1, -1], [-0.3, -0.3]], [[1, -1], [0.3, -0.3]], [[-1, 1], [-0.3, 0.3]], [[1, 1], [0.3, 0.3]]] as [P2, P2][])
      p.stroke([[x + a[0] * 7 * u, y + a[1] * 7 * u], [x + b[0] * 7 * u, y + b[1] * 7 * u]], 3 * u, ANGER);
  }
  if (E.sparkle) { spark(p, cx + 44 * u * s, cy - 34 * u, 9 * u); spark(p, cx - 40 * u * s, cy - 40 * u, 6 * u); }
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK => k === "blank" ? k :
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "blank": p.ell(x, ey, 9.5 * u, 9 * u, "#e6ebcf", 2.6 * u); p.dot(x + side * 1.5 * u, ey + 1 * u, 1.4 * u); break;
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "oval": p.ell(lx, ey, 4.6 * u, 8.2 * u, INK, 0); break; // estilo próprio: oval alto, sem brilho
    case "linhaV": p.stroke([[x, ey - 7 * u], [x, ey + 6 * u]], 4 * u); break; // risquinho vertical (calmo, fofo)
    case "lado": case "cima": case "susto": case "grande": { // olho branco com pupila
      const r = kind === "grande" ? 10 : 8.5, pr = kind === "susto" ? 2.2 : kind === "grande" ? 6 : 4.6;
      const dx = kind === "lado" ? (look || 1) * 3.6 * u : look * 2 * u, dy = kind === "cima" ? -3.6 * u : kind === "grande" ? 1 * u : 0.5 * u;
      p.ell(x, ey, r * 0.85 * u, r * u, WHITE, 2.6 * u);
      p.ell(x + dx, ey + dy, pr * u, pr * 1.15 * u, INK, 0);
      if (kind === "grande") p.dot(x + dx - 2 * u, ey + dy - 2.6 * u, 1.8 * u, WHITE);
      break;
    }
    case "coracao": { const r = 8 * u; p.poly([[x, ey + r], [x - r, ey - 0.1 * r], [x - 0.9 * r, ey - 0.65 * r], [x - 0.45 * r, ey - 0.85 * r], [x, ey - 0.45 * r], [x + 0.45 * r, ey - 0.85 * r], [x + 0.9 * r, ey - 0.65 * r], [x + r, ey - 0.1 * r]], "#ff4a6a", 2 * u); break; }
    case "estrela": spark(p, x, ey, 10 * u); break;
    case "baixo": p.arc(x, ey - 1 * u, 7 * u, 5 * u, 20, 160, lw); break; // olhando para baixo (pálpebra curva)
    case "molhado": { // olho marejado de anime: oval maior, fundo azul de água, dois brilhos grandes e a água na pálpebra de baixo
      p.ell(lx, ey, 6.4 * u, 9.4 * u, INK, 0);
      p.ell(lx, ey + 3.4 * u, 5 * u, 5.2 * u, "rgba(110,185,255,0.75)", 0, 0, 180);
      p.ell(lx - 2.2 * u, ey - 3.6 * u, 2.6 * u, 3.2 * u, WHITE, 0);
      p.dot(lx + 2.4 * u, ey + 3.2 * u, 1.3 * u, WHITE);
      p.ell(x, ey + 9.2 * u, 7.5 * u, 2.2 * u, "rgba(168,220,255,0.9)", 1.2 * u, 0, 180);
      p.arc(x, ey + 8.4 * u, 6.5 * u, 1.2 * u, 200, 340, 1.1 * u, "rgba(255,255,255,0.9)");
      break;
    }
    case "ovalLid": p.ell(lx, ey + 1.5 * u, 4.6 * u, 6.4 * u, INK, 0); p.stroke([[x - 6 * u, ey - 4 * u], [x + 6 * u, ey - 4 * u]], 3 * u); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
    case "pout": p.arc(mx, my + 2 * u, 4 * u * k, 2.2 * u, 200, 340, 3.4 * u); break; // biquinho
    case "gato": for (const sd of [-1, 1]) p.arc(mx + sd * 3.6 * u * k, my - 1 * u, 3.6 * u * k, 3 * u, 10, 170, 3 * u); break; // :3
    case "aberta": p.ell(mx, my - 1 * u, 8 * u * k, 7 * u, MOUTH, 3 * u, 0, 180); p.clip(ellPts(mx, my - 1 * u, 8 * u * k, 7 * u, 0, 180), () => p.ell(mx, my + 5 * u, 5 * u * k, 3.5 * u, TONGUE, 0)); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false, fala = 0, fofo = false, olhos?: string, vilao = false, t = 0) => {
  const u = W / 100, F0 = FACE[expr], fx = cx + 7 * u * facing;
  // vilão: sorriso vira sorriso de canto, sobrancelha em V forte (inner bem baixo)
  const VMOUTH: Partial<Record<MouthK, MouthK>> = { smile: "smirk", smileWide: "smirk", grin: "smirk", laugh: "teeth", gato: "smirk", aberta: "teeth", wave: "frown", o: "frown", pout: "frown" };
  const F = vilao && expr !== "zombie" ? { ...F0, brow: [8, -4] as [number, number], mouth: VMOUTH[F0.mouth] ?? F0.mouth } : F0;
  // estilo próprio: olhos mais afastados e mais baixos, ovais altos; bochecha rosada sempre; sobrancelha curta e fina
  const ex = (fofo ? 19 : F.eye[0] === "shock" ? 12 : 13) * u, ey = cy + (fofo ? 6 : 0) * u;
  if (fofo && !vilao && !EXTRA[expr]?.blush) for (const sd of [-1, 1]) p.ell(fx + sd * (ex + 3 * u), ey + 15 * u, 9 * u, 4.5 * u, "rgba(255,120,140,0.42)", 0); // abaixo do olho oval (ey ± 8.2u)
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    let kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    if (fofo && (kind === "dot" || kind === "small" || kind === "lid")) kind = kind === "lid" ? "ovalLid" : "oval";
    if (vilao && expr !== "zombie" && (kind === "oval" || kind === "happy" || kind === "squeeze" || kind === "linhaV")) kind = "ovalLid";
    eye(p, kind, x, ey, u, side, look, skin);
    if (vilao && expr !== "zombie") p.arc(x, ey + 9 * u, 6 * u, 2.5 * u, 20, 160, 2 * u, "rgba(60,30,70,0.55)"); // olheira
    if (olhos && kind === "blank") { // íris colorida dentro do olho + brilho só em volta dele
      p.g.save(); const gl = p.g.createRadialGradient(x, ey, 2 * u, x, ey, 13 * u); gl.addColorStop(0, olhos + "aa"); gl.addColorStop(1, olhos + "00");
      p.g.fillStyle = gl; p.g.beginPath(); p.g.arc(x, ey, 13 * u, 0, 7); p.g.fill(); p.g.restore();
      p.ell(x, ey, 9.5 * u, 9 * u, "#f2e6d6", 2.6 * u); p.ell(x + side * 1.2 * u, ey + 0.8 * u, 5 * u, 5.2 * u, olhos, 0); p.dot(x + side * 1.2 * u, ey + 0.8 * u, 1.8 * u);
    }
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : vilao ? 15 : fofo ? 22 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else if (fofo) taper(p, [x - side * (vilao ? 7 : 5) * u, by + dI * 0.8 * u], [x + side * (vilao ? 7 : 5) * u, by + dO * 0.8 * u], (vilao ? 5 : 3.4) * u, 2 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + (fofo ? 24 : 20) * u;
  if (fala > 0.06) { // boca falando: oval aberta, mais alta quanto maior a fala; cantos sobem nas expressões felizes
    const rx = (6 + 4 * fala) * u, ry = (2.5 + 8 * fala) * u, feliz = F.mouth === "smile" || F.mouth === "smileWide" || F.mouth === "grin" || F.mouth === "smirk" || F.mouth === "laugh";
    p.ell(mx, my + ry * 0.3, rx, ry, MOUTH, 3 * u);
    if (fala > 0.4) p.ell(mx + u, my + ry * 0.85, rx * 0.5, ry * 0.32, TONGUE, 0);
    if (feliz) for (const sd of [-1, 1]) p.stroke([[mx + sd * rx * 0.9, my - 0.2 * ry], [mx + sd * (rx + 2.5 * u), my - 0.6 * ry - 2 * u]], 3 * u);
  } else mouth(p, F.mouth, mx, my, u, fofo ? 0.7 : 1);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  extras(p, expr, cx, cy, ex, fx, u, facing, false, fofo ? ey + 15 * u : cy + 11 * u, t, ey);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  extras(p, expr, hx, hy, 0, ex, u, 1, true);
};

// ---------------- cabelo em tufos (estilo próprio) ----------------
/** massa de cabelo fofa: vários lóbulos redondos num arco em volta da cabeça (graus de a0 a a1, 270 = topo).
 *  Primeiro passa a tinta (lóbulos maiores), depois a cor: os lóbulos se fundem com um contorno só. */
const tufos = (p: Pen, col: string, cx: number, hc: number, H: Blob, [a0, a1]: [number, number], esc: number, ow: number, seed: number, raio = 1) => {
  const n = Math.round((a1 - a0) / 17), L: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), j = rnd(seed, 60 + i), r = H.a * (0.3 + 0.12 * j) * raio;
    L.push([cx + Math.cos(a) * H.a * esc * 0.86, hc + Math.sin(a) * H.b * esc * 0.86 - (Math.sin(a) < 0 ? 0.08 * H.b : 0), r]);
  }
  for (const [x, y, r] of L) p.ell(x, y, r + ow * 0.5, r + ow * 0.5, INK, 0);
  for (const [x, y, r] of L) p.ell(x, y, r, r, col, 0);
  // brilho e dobras: arcos claros no alto, risquinhos escuros entre lóbulos
  const hl = mix(col, "#ffffff", 0.2), dk = mul(col, [0.62, 0.6, 0.7]);
  L.forEach(([x, y, r], i) => {
    if (y < hc - 0.5 * H.b && i % 2 === 0) p.arc(x - 0.1 * r, y - 0.1 * r, 0.55 * r, 0.4 * r, 200, 290, 0.16 * r, hl);
    if (i % 3 === 1) p.arc(x, y, 0.6 * r, 0.6 * r, 60, 130, 0.09 * r, dk);
  });
};
/** franja: mechas pontudas caindo na testa até perto dos olhos (por cima do rosto) */
const franja = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, seed: number, ow: number) => {
  const col = o.hair!, top = hc - 0.78 * H.b, n = 6;
  const mechas: P2[][] = [];
  for (let i = 0; i < n; i++) {
    const x0 = cx - 0.82 * H.a + (1.64 * H.a * i) / (n - 1), w = 0.24 * H.a, len = (0.42 + 0.18 * rnd(seed, 80 + i)) * H.b * (i === 0 || i === n - 1 ? 0.75 : 1);
    const lean = (rnd(seed, 90 + i) - 0.3) * 0.25 * H.a;
    mechas.push([[x0 - w, top], [x0 + w, top], ...curve([x0 + w, top], [x0 + 0.4 * w + lean, top + 0.6 * len], [x0 + lean * 1.6, top + len], 6).slice(1),
      ...curve([x0 + lean * 1.6, top + len], [x0 - 0.5 * w + lean, top + 0.55 * len], [x0 - w, top], 6).slice(1)]);
  }
  for (const m of mechas) p.poly(m, INK, ow * 0.9);
  for (const m of mechas) p.poly(m, col, 0);
  p.ell(cx, top - 0.02 * H.b, 0.95 * H.a, 0.14 * H.b, col, 0);
};

// ---------------- hats ----------------
/** capacete de ferro em pirâmide (vilão de terror): cobre a cabeça inteira, sem rosto; cor = o.cap (ferrugem) */
const capacetePiramide = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, ow: number, u: number) => {
  const col = o.cap ?? "#7a5a3e", yb = hc + 1.05 * H.b, w = 1.55 * H.a, top = hc - 2.6 * H.b, quina = cx + 0.18 * w;
  const frente: P2[] = [[cx - w, yb], [quina, top], [cx + w, yb + 0.06 * H.b]];
  p.shadedFill(frente, col, mul(col, SH_CLOTH), light, w, 0.45);
  p.poly([[quina, top], [quina - 0.06 * w, yb + 0.03 * H.b], [cx + w, yb + 0.06 * H.b]], shade(col, 0.72), 0); // face escura da pirâmide
  p.poly(frente, null, ow * 1.1);
  p.stroke([[quina, top], [quina - 0.06 * w, yb + 0.03 * H.b]], ow * 0.6);
  for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5; p.ell(cx - w + t * (quina - 0.06 * w - cx + w), yb - 0.12 * H.b, 2.2 * u, 2.2 * u, shade(col, 0.5), 0); } // rebites
  p.stroke([[cx - 0.55 * w, yb - 0.55 * H.b], [cx - 0.15 * w, yb - 0.75 * H.b]], 1.6 * u, shade(col, 0.55)); // risco de ferrugem
};
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat === "bob") { // chin-length hair behind the head
    // a soft oval just wider than the head, cut flat a little above the chin: hair framing the face, not a hood
    const hb = blobPts(cx, hc - 0.03 * H.b, { ...H, a: H.a * 1.13, b: H.b * 1.05, asym: 0, egg: -0.02, seed: H.seed + 5 });
    const yc = hc + 0.6 * H.b, Wd = H.a * 2;
    const box: P2[] = [[cx - Wd, hc - 3 * H.b], [cx + Wd, hc - 3 * H.b], [cx + Wd, yc], [cx - Wd, yc]];
    p.clip(box, () => { p.shadedFill(hb, o.hair!, mul(o.hair!, SH_FELT), light, H.a * 1.13, 0.35); p.inkRing(hb, ow * 0.85, thick); });
    p.poly([[cx - H.a * 1.13, yc], [cx + H.a * 1.13, yc]], null, ow * 0.85); // ink along the cut ends
    return;
  }
  if (o.hat === "long") return; // desenhado atrás do corpo (longHair), antes do tronco
  if (o.hat === "tufos" || o.hat === "bruxa") { tufos(p, o.hair!, cx, hc, H, side ? [110, 300] : [150, 390], 1.12, ow, H.seed); return; }
  if (o.hat === "capuz") { // capuz levantado: caimento atrás da cabeça até os ombros
    const col = o.cap ?? "#2a2a30", cb = blobPts(cx, hc + 0.25 * H.b, { ...H, a: H.a * 1.32, b: H.b * 1.3, asym: 0, egg: -0.1, seed: H.seed + 6 });
    p.shadedFill(cb, col, mul(col, SH_CLOTH), light, H.a * 1.3, 0.35); p.inkRing(cb, ow, thick);
    return;
  }
  if (o.hat === "rabo") { // rabo de cavalo saindo atrás da cabeça, caindo para o lado
    const s = side ? -1 : 1, x0 = cx + s * 0.55 * H.a, y0 = hc - 0.55 * H.b;
    const tail: P2[] = [[x0 - 14 * (H.a / 50), y0], [x0 + s * 0.55 * H.a, y0 + 0.3 * H.b], [x0 + s * 0.7 * H.a, y0 + 1.3 * H.b], [x0 + s * 0.42 * H.a, y0 + 1.6 * H.b],
      [x0 + s * 0.38 * H.a, y0 + 0.8 * H.b], [x0, y0 + 0.2 * H.b]];
    p.shadedFill(tail, o.hair!, mul(o.hair!, SH_FELT), light, H.a * 0.6);
    p.poly(tail, null, ow * 0.85);
    p.ell(x0, y0 + 0.1 * H.b, 7 * (H.a / 50), 9 * (H.a / 50), o.cap ?? "#e2453c", ow * 0.5); // elástico
    return;
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "capuz") { // capuz cobrindo a cabeça; o rosto aparece pela abertura, com sombra no alto
    const col = o.cap ?? "#2a2a30", skin = o.skin ?? SKIN;
    const hb = blobPts(cx, hc - 0.05 * H.b, { ...H, a: H.a * 1.16, b: H.b * 1.12, asym: 0, egg: 0.02, seed: H.seed + 7 });
    p.shadedFill(hb, col, mul(col, SH_CLOTH), light, H.a * 1.16, 0.35); p.poly(hb, null, ow);
    const op = blobPts(cx, hc + 0.18 * H.b, { ...H, a: H.a * 0.8, b: H.b * 0.84, asym: 0, egg: 0, seed: H.seed + 8 });
    p.clip(hp, () => { p.shadedFill(op, skin, mul(skin, SH_SKIN), light, H.a); p.clip(op, () => p.ell(cx, hc - 0.62 * H.b, H.a * 0.95, 0.32 * H.b, mix(skin, col, 0.5), 0)); });
    p.clip([[0, 0], [600, 0], [600, hc + 0.3 * H.b], [0, hc + 0.3 * H.b]], () => p.poly(op, null, ow * 0.8));
    p.stroke([[cx - 0.15 * H.a, crown + 0.06 * HH], [cx + 0.05 * H.a, crown + 0.2 * HH]], 1.2 * u, shade(col, 0.6)); // costura
  } else if (o.hat === "bruxa") { // franja em tufos + chapéu pontudo de aba larga com a ponta caída
    tufos(p, o.hair!, cx, hc, H, [195, 345], 1.0, ow, seed + 2, 0.86);
    const col = o.cap ?? "#2a2440", yb = crown + 0.2 * HH, s = facing || (rnd(seed, 22) < 0.5 ? -1 : 1), deg = (a * 180) / Math.PI;
    const [bx, by] = R([[cx, yb]])[0];
    p.ell(bx, by, 0.78 * W, 0.1 * HH, shade(col, 0.85), ow, 0, 360, deg);
    const X = (k: number) => cx + s * k * W;
    const cone = R([[X(-0.34), yb], [X(-0.2), yb - 0.4 * HH], [X(-0.04), yb - 0.72 * HH], [X(0.32), yb - 0.84 * HH], [X(0.08), yb - 0.6 * HH], [X(0.22), yb - 0.32 * HH], [X(0.34), yb]]);
    p.shadedFill(cone, col, mul(col, SH_FELT), light, 0.34 * W, 0.4);
    p.clip(cone, () => p.band(R([[cx - 0.5 * W, yb - 0.1 * HH], [cx + 0.5 * W, yb - 0.1 * HH]]), o.buttons ?? "#8a5ac8", 0.09 * HH, ow * 0.5));
    p.poly(cone, null, ow);
  } else if (o.hat === "tufos" || (o.fofo && o.hat === "long")) {
    tufos(p, o.hair!, cx, hc, H, [195, 345], 1.0, ow, seed + 2, 0.86);
  } else if (o.hat === "cap" || o.hat === "hair" || o.hat === "bob" || o.hat === "long" || o.hat === "beanie" || o.hat === "espetado" || o.hat === "rabo") {
    const knit = o.hat === "cap" || o.hat === "beanie", locks = !knit;
    const cut = crown + (knit ? (o.hat === "beanie" ? 0.36 : 0.3) : o.hat === "bob" || o.hat === "long" ? 0.4 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && locks && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (locks) { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = knit ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (locks) {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
      p.stroke([[cx - s * 22 * u, cut - 40 * u], [cx - s * 16 * u, cut - 22 * u]], 1.2 * u); // segunda mecha
      // brilho do cabelo: faixa clara curva no lado da luz
      p.clip(arc, () => p.arc(cx - 8 * u, crown + 0.2 * HH, 0.34 * W, 0.1 * HH, 200, 290, 4 * u, mix(col, "#ffffff", 0.22)));
    }
    if (o.hat === "espetado") { // pontas para cima (heróis de game)
      for (let i = -3; i <= 3; i++) {
        const bx = cx + i * 0.13 * W, by = crown + 0.06 * HH + Math.abs(i) * 0.03 * HH, tip: P2 = [bx + i * 6 * u, by - (0.22 - Math.abs(i) * 0.025) * HH];
        p.poly(R([[bx - 0.08 * W, by], tip, [bx + 0.08 * W, by]]), col, ow * 0.8);
      }
      p.poly(R([[cx - 0.5 * W, crown + 0.12 * HH], [cx + 0.5 * W, crown + 0.12 * HH], [cx + 0.45 * W, crown + 0.03 * HH], [cx - 0.45 * W, crown + 0.03 * HH]]), col, 0);
    }
    if (o.hat === "beanie") { // folded band + pompom
      p.band(R([[cx - 0.52 * W, cut - 5 * u], [cx + 0.52 * W, cut - 5 * u]]), shade(col, 0.82), 9 * u, ow);
      const [tx, ty] = R([[cx, crown - 6 * u]])[0];
      p.ell(tx, ty, 10 * u, 9 * u, col, ow);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "cowboy") { // chapéu de vaqueiro: aba larga curvada e copa com vinco no alto (cor = cap)
    const col = o.cap ?? "#6a4a30", yb = crown + 0.26 * HH, ht = 0.46 * HH, wb = 0.3 * W, wt = 0.24 * W;
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.66 * W, 0.11 * HH, shade(col, 0.9), ow, 0, 360, (a * 180) / Math.PI); // aba
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx - 0.08 * W, yb - ht + 0.03 * HH], [cx, yb - ht + 0.1 * HH],
      [cx + 0.08 * W, yb - ht + 0.03 * HH], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.1 * HH], [cx + wt + 4 * u, yb - 0.1 * HH]]), "#2a1e16", 0.1 * HH, 0.8 * u));
    p.poly(body, null, ow);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

/** cabelo "long": oval maior que a cabeça, cortado um pouco abaixo dos ombros, atrás do tronco */
const longHair = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, vento = 0) => {
  // vento: -1..1 empurra as pontas para o lado (cisalhamento crescendo para baixo)
  const vx = (y: number) => vento * Math.max(0, y - hc) * 0.32;
  const hb = blobPts(cx, hc + 0.35 * H.b, { ...H, a: H.a * 1.2, b: H.b * 1.5, asym: 0, egg: -0.08, seed: H.seed + 5, rot: 0 }).map(([x, y]) => [x + vx(y), y] as P2);
  const yc = hc + 1.75 * H.b, Wd = H.a * 2 + Math.abs(vento) * H.a;
  const box: P2[] = [[cx - Wd, hc - 3 * H.b], [cx + Wd, hc - 3 * H.b], [cx + Wd, yc], [cx - Wd, yc]];
  p.clip(box, () => { p.shadedFill(hb, o.hair!, mul(o.hair!, SH_FELT), light, H.a * 1.2, 0.35); p.inkRing(hb, ow * 0.85, thick); });
  const half = H.a * 1.2 * Math.sqrt(Math.max(0, 1 - ((yc - hc - 0.35 * H.b) / (H.b * 1.5)) ** 2));
  const ends: P2[] = [];
  for (let i = 0; i <= 8; i++) ends.push([cx - half + (2 * half * i) / 8 + vx(yc), yc + (i % 2 ? 6 : 0) * (H.a / 100)]);
  p.stroke(ends, ow * 0.85);
  // mechas: fios finos escuros para dar textura (e pontas soltas no vento)
  const sk = mul(o.hair!, [0.6, 0.6, 0.7]);
  for (const sd of [-1, 1]) for (const k of [0.55, 0.85]) {
    const x = cx + sd * H.a * k, y0 = hc + 0.6 * H.b, y1 = yc - 0.15 * H.b;
    p.stroke(curve([x + vx(y0), y0], [x + sd * 4 * (H.a / 100) + vx((y0 + y1) / 2), (y0 + y1) / 2], [x + vx(y1), y1], 6), 1.6 * (H.a / 50), sk);
  }
  if (Math.abs(vento) > 0.3) for (let i = 0; i < 3; i++) {
    const y = yc - (0.3 + 0.35 * i) * H.b, x = cx + Math.sign(vento) * (H.a * 1.15) + vx(y);
    p.stroke(curve([x - Math.sign(vento) * 10, y], [x + Math.sign(vento) * 14, y - 6], [x + Math.sign(vento) * 32, y + 4], 6), 3 * (H.a / 50), o.hair!);
  }
};
/** moletom: capuz caído atrás do pescoço + cordões; fone: arco no pescoço e duas conchas */
const neckWear = (p: Pen, o: Outfit, tcx: number, Ta: number, chin: number, HH: number, u: number, back: boolean) => {
  if (o.cachecol && !back) { // cachecol enrolado + ponta caindo, com listras
    const c = o.cachecol;
    p.band([[tcx - 0.62 * Ta, chin + 0.04 * HH], [tcx + 0.62 * Ta, chin + 0.04 * HH]], c, 0.14 * HH, 2.2 * u, "round");
    const tail: P2[] = [[tcx + 0.2 * Ta, chin + 0.08 * HH], [tcx + 0.48 * Ta, chin + 0.08 * HH], [tcx + 0.42 * Ta, chin + 0.62 * HH], [tcx + 0.16 * Ta, chin + 0.6 * HH]];
    p.poly(tail, c, 2.2 * u);
    if (o.xadrez) { // xadrez: listras cruzadas finas na ponta e na volta
      p.clip(tail, () => { for (let i = 0; i < 6; i++) { p.stroke([[tcx, chin + (0.12 + i * 0.09) * HH], [tcx + Ta, chin + (0.12 + i * 0.09) * HH]], 1.6 * u, o.xadrez!); p.stroke([[tcx + (0.2 + i * 0.07) * Ta, chin], [tcx + (0.2 + i * 0.07) * Ta, chin + HH]], 1.2 * u, o.xadrez!); } });
      p.poly(tail, null, 2.2 * u);
    }
    for (const k of [0.3, 0.45]) p.stroke([[tcx + 0.17 * Ta + 0.0 * k, chin + k * HH + 0.1 * HH], [tcx + 0.44 * Ta, chin + k * HH + 0.1 * HH]], 3 * u, shade(c, 0.7));
  } else if (o.hoodie) {
    p.ell(tcx, chin + 0.03 * HH, 0.62 * Ta, 0.15 * HH, shade(o.jacket, 0.78), 2.2 * u);
    p.arc(tcx, chin + 0.0 * HH, 0.42 * Ta, 0.08 * HH, 20, 160, 1.6 * u, shade(o.jacket, 0.6)); // dobra do capuz
    if (!back) for (const sd of [-1, 1]) {
      const x = tcx + sd * 7 * u;
      p.stroke([[x, chin + 0.08 * HH], [x + sd * 1.5 * u, chin + 0.34 * HH]], 2.2 * u, "#e8e8ee");
      p.dot(x + sd * 1.5 * u, chin + 0.35 * HH, 2.4 * u, "#e8e8ee");
    }
  }
  if (o.headphones) {
    const c = o.headphones, y = chin + 0.04 * HH;
    if (back) { // de costas: só o arco passando atrás da nuca; as conchas ficam na frente, aparece só a beirada nos lados
      p.arc(tcx, y - 0.04 * HH, 0.6 * Ta, 0.09 * HH, 190, 350, 5.5 * u, shade(c, 0.7));
      for (const sd of [-1, 1]) p.ell(tcx + sd * 0.74 * Ta, y + 0.01 * HH, 4 * u, 10 * u, shade(c, 0.8), 2 * u);
    } else { // de frente: o arco passa ATRÁS da nuca (a cabeça cobre o meio); nada de faixa na frente do peito
      const arco: P2[] = [];
      for (let i = 0; i <= 20; i++) { const a = rad(200 + 140 * i / 20); arco.push([tcx + 0.62 * Ta * Math.cos(a), y + 0.02 * HH + 0.2 * HH * Math.sin(a)]); }
      p.stroke(arco, 5.5 * u + 4 * u, INK); p.stroke(arco, 5.5 * u, shade(c, 0.7));
      for (const sd of [-1, 1]) { // conchas deitadas no ombro, viradas para cima, encostando no pescoço
        const x = tcx + sd * 0.64 * Ta;
        p.ell(x, y + 0.03 * HH, 13 * u, 9.5 * u, c, 2.6 * u, 0, 360, sd * 18);
        p.ell(x - sd * 1.5 * u, y + 0.03 * HH - 1.5 * u, 7.5 * u, 4.5 * u, shade(c, 0.55), 0, 0, 360, sd * 18);
      }
    }
  }
};

/** fone NA CABEÇA (ouvindo música): arco por cima do cabelo e uma concha em cada orelha. Desenhar depois do rosto,
 *  dentro da rotação da cabeça. De 3/4 (facing ±1) a concha do lado para onde ele olha fica estreita, quase escondida. */
const foneNaCabeca = (p: Pen, c: string, H: Blob, cx: number, hc: number, u: number, facing: number) => {
  const arco: P2[] = [];
  for (let i = 0; i <= 28; i++) { const a = rad(196 + 148 * i / 28); arco.push([cx + 1.04 * H.a * Math.cos(a), hc + 0.06 * H.b + 1.16 * H.b * Math.sin(a)]); }
  p.stroke(arco, 7 * u + 4.4 * u, INK); p.stroke(arco, 7 * u, shade(c, 0.72));
  p.stroke(arco.slice(6, 23), 2 * u, mix(c, "#ffffff", 0.45)); // brilho no arco
  for (const sd of [-1, 1]) {
    const longe = facing === sd, k = longe ? 0.55 : 1, x = cx + sd * (longe ? 0.93 : 1.0) * H.a, y = hc + 0.14 * H.b;
    p.ell(x, y, 13 * u * k, 18 * u, c, 2.6 * u);
    p.ell(x + sd * 2.5 * u * k, y, 6 * u * k, 11 * u, shade(c, 0.55), 0); // tampa de fora
    if (!longe) p.ell(x - sd * 4 * u, y - 7 * u, 2.2 * u, 3.5 * u, mix(c, "#ffffff", 0.55), 0); // brilho
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | "phone" | "pistol" | "launcher" | "torch" | "claws" | ["hammer", number] | ["sign", string];

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
  /** estilo próprio: cabeça grande, tronco curto e largo (roupa larga), perna curta */
  chibi: { a: 138, torso: 0.82, legs: 0.62, tw: 1.0 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: Modo; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number; back?: boolean;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  /** poses do casal, lado do braço (-1 esquerda / 1 direita da tela): dar a mão, abraçar pelo ombro, entregar objeto */
  reach?: -1 | 1; hug?: -1 | 1; give?: -1 | 1;
  /** o que vai na mão do give (padrão: ingresso) */
  gift?: "ticket" | "phone" | "flower";
  /** tempo em segundos: respiração, cabeça balançando e peso trocando de perna quando parado (sempre passe no stand) */
  idle?: number;
  /** boca falando 0..1 (use falaNoTempo / falaDoAudio); por cima da expressão */
  fala?: number;
  /** poses de mão */
  maos?: Maos;
  /** onde está o fone: "orelha" = ouvindo música (padrão quando maos = "orelha"), "pescoco" = parado no pescoço.
   *  Quem não tem `headphones` no Outfit pode usar o fone na orelha com `foneCor` */
  fone?: "orelha" | "pescoco"; foneCor?: string;
  /** ícone em cima da cabeça; sinalT 0..1 = entrada (pop) */
  sinal?: Sinal; sinalT?: number;
  /** pulo 0..1 (altura) e encolher 0..1 (ombros sobem, cabeça afunda: vergonha/frio/medo) */
  pulo?: number; encolher?: number;
  /** clima: vento -1..1 no cabelo/cachecol, molhado (gotas + roupa escura), neve no ombro/cabeça, guarda-chuva (cor) */
  vento?: number; molhado?: boolean; neve?: boolean; guardaChuva?: string;
  /** senta: altura do assento como fração da perna (0.55 = cadeira, 0.35 = degrau, 0.8 = banqueta) */
  assento?: number;
  /** jeito de andar: largado (arrastado, inclinado), saltitante (pulinho), normal */
  jeito?: "normal" | "largado" | "saltitante";
  /** quadro do "traço vivo": troca o grão do lápis a cada 3 quadros (passe vida(t).boil) para parecer desenho à mão */
  boil?: number;
  /** mascote (pintinho Pipo): na cabeça, no ombro ou no chão ao lado do pé */
  mascote?: "cabeca" | "ombro" | "pe";
  /** reação do Pipo junto com o casal: pula (riso/festa), esconde (chuva/medo), dorme, susto, feliz (olhinho ^^) */
  pipo?: PipoReacao;
  /** força da textura de lápis (padrão 0.22 nos personagens fofo; 0 desliga). Aplica no canvas inteiro: 1 boneco por canvas */
  textura?: number;
};
/** anda = caminhada natural (pé quase no chão, sem pulinho); senta = cadeira/banco (assento 0..1 da perna);
 *  chao = sentado no chão de perna cruzada; agacha = de cócoras; ajoelha = de joelhos. march/stroll/sit/fall = antigos */
export type PipoReacao = "normal" | "pula" | "esconde" | "dorme" | "susto" | "feliz";
export type Modo = "march" | "stroll" | "stand" | "sit" | "fall" | "anda" | "senta" | "chao" | "agacha" | "ajoelha";
export type Maos = "bolso" | "cruzados" | "orelha" | "rosto" | "acenar" | "boca" | "nuca" | "peito" | "paz" | "pazDupla" | "camera" | "segurar";
export type Sinal = "coracao" | "exclamacao" | "pergunta" | "reticencias" | "nuvem" | "nota" | "zzz" | "brilho";
/** tamanho do canvas do boneco por plano: close/rosto pedem 2-3x para não borrar (sempre 600x1000 de desenho) */
export const tamanhoCanvas = (plano: string) => (plano === "close" || plano === "detalhe" ? 3 : plano === "rosto" || plano === "ombro" ? 2 : 1);
/** boca falando a partir das palavras (s): abre e fecha ~6x/s dentro de cada palavra, fecha nos silêncios */
export const falaNoTempo = (t: number, palavras: { ini: number; fim: number }[]) => {
  const w = palavras.find((p) => t >= p.ini && t <= p.fim);
  if (!w) return 0;
  const k = Math.min(1, (t - w.ini) / 0.05, (w.fim - t) / 0.05);
  return k * (0.45 + 0.55 * Math.abs(Math.sin((t - w.ini) * Math.PI * 6.2 + w.ini * 3)));
};
/** boca pelo áudio: passe o resultado de visualizeAudio({ fps, frame, audioData, numberOfSamples: 16 }) (@remotion/media-utils) */
export const falaDoAudio = (bins: number[]) => clamp((bins.slice(1, 8).reduce((a, b) => a + b, 0) / 7) * 6 - 0.08, 0, 1);

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string, tenis?: string, u = 1) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
  if (tenis) { // tênis: sola clara por baixo + faixa colorida no meio
    const d: P2 = [0, 0.32 * w];
    p.stroke([[a[0] + d[0], a[1] + d[1]], [b[0] + d[0], b[1] + d[1]]], 0.3 * w, "#ffffff");
    const m = lerp2(a, b, 0.45), n = lerp2(a, b, 0.7);
    p.stroke([[m[0], m[1] - 0.15 * w], [n[0], n[1] - 0.05 * w]], 0.28 * w, tenis);
    p.dot(lerp2(a, b, 0.2)[0], a[1] - 0.25 * w, 0.9 * u, INK); // cadarço
  }
};

export const bodyFront = (p: Pen, o0: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, prop = null, headTilt: ht0 = 0, back = false,
    light = DEF_LIGHT, facing = 0, reach, hug, give, gift = "ticket", idle, fala = 0, maos, sinal, sinalT = 1, pulo = 0, encolher = 0,
    vento = 0, molhado = false, neve = false, guardaChuva, jeito = "normal", assento = 0.55 } = opts;
  let { lift = 60, tilt = 0, wave } = opts;
  const seed = o0.seed ?? opts.seed ?? 1;
  const foneCor = o0.headphones ?? opts.foneCor, naOrelha = !!foneCor && (opts.fone ?? (maos === "orelha" ? "orelha" : "pescoco")) === "orelha";
  // molhado: roupa e cabelo mais escuros
  const o: Outfit = molhado ? { ...o0, jacket: shade(o0.jacket, 0.8), pants: shade(o0.pants, 0.8), hair: o0.hair && shade(o0.hair, 0.85), dress: o0.dress && shade(o0.dress, 0.8) } : o0;
  const Bd = BUILD[o.build ?? (o.fofo ? "chibi" : "adult")], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // jeito de andar: largado = passo baixo e corpo caído para frente; saltitante = pulinho em cada passo
  const walking = mode === "march" || mode === "stroll" || mode === "anda";
  const baixo = mode === "senta" || mode === "chao" || mode === "agacha" || mode === "ajoelha";
  if (walking && jeito === "largado") { lift *= 0.5; tilt += 3; }
  if (walking && jeito === "saltitante") lift *= 1.25;
  const bobK = jeito === "saltitante" ? 2.2 : jeito === "largado" ? 0.5 : 1;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  // anda: o corpo sobe só um pouquinho no meio do passo (perna esticada), nunca "pula"
  const bob = (mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase)
    : mode === "anda" ? -0.005 * tall * Math.cos(2 * two * phase) : 0) * bobK;
  // parado com vida: respiração (3.4 s), cabeça e peso oscilando devagar, com fase própria de cada personagem
  const vivo = idle !== undefined && (mode === "stand" || mode === "sit" || baixo);
  const resp = vivo ? Math.sin((two * idle!) / 3.4 + seed) : 0;
  const headTilt = ht0 + (vivo ? 1.6 * Math.sin(idle! * 0.9 + seed * 1.7) : 0) - encolher * 4 * (facing || 0);
  if (vivo) tilt += 0.9 * Math.sin(idle! * 0.45 + seed);
  if (maos === "acenar") wave = 0.5 + 0.5 * Math.sin((idle ?? phase * 2) * 9);
  // pulo: o desenho todo sobe (as pernas dobram um pouco)
  if (pulo > 0) { p.g.save(); p.g.translate(0, -pulo * 0.55 * HH); }
  const LG = Bd.legs * HH; // comprimento da perna
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : mode === "senta" ? sole - LG * assento - 0.06 * HH : mode === "chao" ? sole - 0.16 * HH
    : mode === "agacha" ? sole - 0.42 * LG : mode === "ajoelha" ? sole - 0.55 * LG : sole - LG + bob + pulo * 0.08 * HH;
  const chin = torsoBot - Bd.torso * HH - resp * 0.9 * u, hc = chin - H.b + encolher * 0.14 * HH, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = o.fofo ? mix(o.pants, INK, 0.1) : mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const perna = (pts: P2[]) => { if (o.fofo) p.stroke(pts, legW + 2 * ow * 0.7, INK); p.stroke(pts, legW, legCol); };
  const legW = (o.fofo ? 9.5 : 5.8) * u, footW = (o.fofo ? 10 : 7.5) * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      perna(curve(h, k, f));
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol, o.tenis, u);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      perna(curve(h, k, f));
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol, o.tenis, u);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      perna([[fx, sole - 0.4 * HH], [fx + side * u, fy]]);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol, o.tenis, u);
    }
  } else if (mode === "anda") {
    // caminhada vista de frente: a perna que vai à frente desce um pouco na tela (mais perto da câmera) e a de trás sobe;
    // o pé só sai do chão no balanço e bem pouco; joelho dobra no balanço
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const a = two * (phase + ph), fr = Math.sin(a), up = Math.max(0, -Math.cos(a)) * 0.05 * HH * (jeito === "saltitante" ? 1.6 : jeito === "largado" ? 0.5 : 1);
      const hx = 300 + side * 15 * u, fx = 300 + side * (17 + 2 * fr) * u, fy = sole - 4 * u + fr * 3.5 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1 * u + up * 0.25), (hipY + fy) / 2 - up * 0.3];
      perna(curve([hx, hipY], k, [fx, fy]));
      if (o.calca === "barra") p.stroke([[fx, fy - 9 * u], [fx, fy - 4 * u]], legW + 1.6 * u, shade(mix(o.pants, "#ffffff", 0.25), 0.9));
      const fl = (11 + 3 * fr) * u; // pé da frente mostra mais a ponta
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * fl, fy + 0.5 * u], footW, footCol, o.tenis, u);
    }
  } else if (mode === "senta" || mode === "agacha" || mode === "ajoelha" || mode === "chao") {
    // canelas (atrás do colo); as coxas/joelhos são desenhados depois do tronco (colo), ver "colo" abaixo
    if (mode !== "chao") for (const side of [-1, 1]) {
      const kx = 300 + side * (mode === "agacha" ? 26 : 17) * u, ky = mode === "ajoelha" ? sole - 6 * u : mode === "agacha" ? torsoBot - 0.02 * HH : hipY + 0.1 * HH;
      const fx = 300 + side * (mode === "agacha" ? 24 : 20) * u, fy = sole - 4 * u;
      if (mode !== "ajoelha") { perna([[kx, ky], [fx, fy]]); footStroke(p, [fx - side * 3 * u, fy], [fx + side * 11 * u, fy + 0.5 * u], footW, footCol, o.tenis, u); }
      else footStroke(p, [kx - side * 6 * u, sole - 2 * u], [kx + side * 6 * u, sole - 2 * u], footW * 0.8, footCol); // sola aparecendo atrás
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      perna(curve([hx, hipY], k, [fx, fy]));
      if (o.calca === "jeans") p.stroke(curve([hx + side * 1.4 * u, hipY + 6 * u], [k[0] + side * 1.4 * u, k[1]], [fx + side * 1.4 * u, fy - 5 * u]), 0.7 * u, mix(legCol, "#ffffff", 0.3));
      if (o.calca === "barra") p.stroke([[fx, fy - 9 * u], [fx, fy - 4 * u]], legW + 1.6 * u, shade(mix(o.pants, "#ffffff", 0.25), 0.9));
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol, o.tenis, u);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : mode === "anda" ? 1.3 * Math.sin(two * phase) * (jeito === "largado" ? 1.6 : 1) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall" && !baixo;
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    const kf = o.fofo ? 0.8 : 1; // chibi: braço mais curto
    return [S, [ex, S[1] + 0.48 * HH * kf], [hx, chin + 1.04 * HH * kf - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" || mode === "anda" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  /** late = desenhado depois da cabeça (mão no rosto/orelha); hide = mão escondida (bolso) */
  type Arm = { pts: [P2, P2, P2]; front: boolean; late?: boolean; hide?: boolean; paz?: boolean };
  const arms: Arm[] = [];
  if (mode === "sit" && prop !== "phone") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (prop === "claws") {
      arms.length = 0; // both arms reaching forward
      for (const sd of [-1, 1]) {
        const S = sh(sd);
        arms.push({ pts: [S, [tcx + sd * (1.25 * T.a + 12 * u), S[1] + 0.05 * HH], [tcx + sd * (1.0 * T.a + 6 * u), S[1] - 0.2 * HH]], front: true });
      }
    } else if (prop === "torch") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.45 * T.a, S[1] + 0.36 * HH]], front: true });
    } else if (prop === "pistol") {
      const sd = facing || 1, S = sh(sd), aim = facing !== 0;
      if (sd < 0) arms[0] = { pts: hang(1, sw), front: false }; // a pistola vai na mão esquerda: a outra mão fica solta à direita (nunca duas no mesmo lado)
      arms.push({ pts: [S, [tcx + sd * (1.1 * T.a + (aim ? 10 : 6) * u), S[1] + (aim ? 0.12 : 0.36) * HH], [tcx + sd * (1.12 * T.a + (aim ? 16 : 10) * u), chin + (aim ? 0.2 : 0.62) * HH]], front: true });
    } else if (prop === "phone" || prop === "launcher" || (Array.isArray(prop) && prop[0] === "sign")) {
      // both hands in front of the chest (phone) or holding a sheet up (sign)
      arms.length = 0; // replaces the hanging left arm
      const up = prop === "phone" ? 0.55 : prop === "launcher" ? 0.4 : 0.3;
      const spread = prop === "phone" ? 0.32 : prop === "launcher" ? 0.95 : 1.95;
      for (const sd of [-1, 1]) {
        const S = sh(sd);
        arms.push({ pts: [S, [tcx + sd * (1.05 * T.a + 6 * u), S[1] + 0.42 * HH], [tcx + sd * spread * T.a, chin + up * HH]], front: true });
      }
    } else if (Array.isArray(prop) && prop[0] === "hammer") {
      const S = sh(1), k = clamp(prop[1] as number, 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
    // sentado / agachado / de joelhos: mãos apoiadas (no colo, nos joelhos)
    if (baixo && !prop && wave === undefined) {
      arms.length = 0;
      for (const sd of [-1, 1]) {
        const S = sh(sd), H2: P2 = mode === "senta" ? [tcx + sd * 0.38 * T.a, hipY + 0.06 * HH] : mode === "chao" ? [tcx + sd * 1.05 * T.a, sole - 0.2 * HH]
          : mode === "agacha" ? [tcx + sd * 0.5 * T.a, torsoBot - 0.1 * HH] : [tcx + sd * 0.42 * T.a, hipY + 0.12 * HH];
        arms.push({ pts: [S, [tcx + sd * (1.1 * T.a + 6 * u), (S[1] + H2[1]) / 2], H2], front: true });
      }
    }
    // poses do casal: troca o braço daquele lado
    const pose = (sd: number, pts: [P2, P2, P2], front: boolean) => {
      const i = arms.findIndex((a) => Math.sign(a.pts[0][0] - tcx) === sd);
      if (i >= 0) arms.splice(i, 1);
      arms.push({ pts, front });
    };
    if (reach) { const S = sh(reach); pose(reach, [S, [tcx + reach * (1.15 * T.a + 8 * u), S[1] + 0.42 * HH], [tcx + reach * (1.55 * T.a + 16 * u), chin + 0.95 * HH]], false); }
    if (hug) { const S = sh(hug); pose(hug, [S, [tcx + hug * (1.3 * T.a + 18 * u), S[1] - 0.12 * HH], [tcx + hug * (1.75 * T.a + 40 * u), S[1] + 0.04 * HH]], false); }
    if (give) { const S = sh(give); pose(give, [S, [tcx + give * (1.2 * T.a + 10 * u), S[1] + 0.32 * HH], [tcx + give * (1.5 * T.a + 22 * u), S[1] + 0.18 * HH]], true); }
    // poses de mão (lado 1 = direita da tela)
    const fx = 300 + 8 * u * facing;
    if (maos === "bolso") for (const sd of [-1, 1]) { const S = sh(sd); pose(sd, [S, [tcx + sd * (1.12 * T.a + 6 * u), S[1] + 0.42 * HH], [tcx + sd * 0.42 * T.a, torsoBot - 0.24 * HH]], true); arms[arms.length - 1].hide = true; }
    if (maos === "cruzados") for (const sd of [-1, 1]) { const S = sh(sd); pose(sd, [S, [tcx + sd * (1.15 * T.a + 6 * u), S[1] + 0.4 * HH], [tcx - sd * 0.55 * T.a, chin + (sd > 0 ? 0.5 : 0.44) * HH]], true); }
    if (maos === "orelha") { const S = sh(1); pose(1, [S, [tcx + 1.3 * T.a + 16 * u, S[1] + 0.1 * HH], [300 + 0.92 * H.a, hc + 0.15 * H.b]], true); arms[arms.length - 1].late = true; }
    if (maos === "nuca") { const S = sh(1); pose(1, [S, [tcx + 1.35 * T.a + 22 * u, S[1] - 0.3 * HH], [300 + 0.6 * H.a, hc - 0.35 * H.b]], false); }
    if (maos === "rosto") for (const sd of [-1, 1]) { const S = sh(sd); pose(sd, [S, [tcx + sd * (1.15 * T.a + 8 * u), S[1] + 0.25 * HH], [fx + sd * 0.62 * H.a, hc + 0.5 * H.b]], true); arms[arms.length - 1].late = true; }
    if (maos === "boca") { const S = sh(1); pose(1, [S, [tcx + 1.2 * T.a + 8 * u, S[1] + 0.3 * HH], [fx + 4 * u, hc + 0.42 * H.b]], true); arms[arms.length - 1].late = true; }
    if (maos === "peito") { const S = sh(1); pose(1, [S, [tcx + 1.12 * T.a + 6 * u, S[1] + 0.4 * HH], [tcx - 0.2 * T.a, chin + 0.3 * HH]], true); }
    if (maos === "paz" || maos === "pazDupla") for (const sd of maos === "paz" ? [1] : [-1, 1]) { // "V" de paz perto do rosto
      const S = sh(sd); pose(sd, [S, [tcx + sd * (1.3 * T.a + 14 * u), S[1] + 0.05 * HH], [300 + sd * 1.05 * H.a, hc + 0.2 * H.b]], true);
      Object.assign(arms[arms.length - 1], { late: true, paz: true });
    }
    if (maos === "camera" || maos === "segurar") for (const sd of [-1, 1]) { // segurando algo na frente do peito (câmera, presente, estrela)
      const S = sh(sd), y = maos === "camera" ? hc + 0.85 * H.b : chin + 0.35 * HH;
      pose(sd, [S, [tcx + sd * (1.15 * T.a + 8 * u), (S[1] + y) / 2 + 0.15 * HH], [tcx + sd * 0.3 * T.a, y]], true);
      if (maos === "camera") arms[arms.length - 1].late = true;
    }
    if (guardaChuva) { const S = sh(1); pose(1, [S, [tcx + 1.15 * T.a + 8 * u, S[1] + 0.36 * HH], [tcx + 0.55 * T.a, S[1] + 0.12 * HH]], true); }
  }
  const drawArm = (a: Arm) => {
    const c = curve(a.pts[0], a.pts[1], a.pts[2]);
    const aw = (o.fofo ? 9 : 5.2) * u;
    if (o.fofo) { p.stroke(c, aw + 2 * ow * 0.7, INK); p.stroke(c, aw, o.manga ?? mix(o.jacket, INK, 0.12)); } // manga larga com contorno
    else if (o.manga) p.stroke(c, aw, o.manga);
    else p.stroke(c, aw, armCol);
    if (o.hoodie || o.punho) { const k = c.length - 3; p.stroke([c[k], c[k + 1]], aw + 2 * u, shade(o.fofo ? o.jacket : armCol, 0.75)); } // punho canelado
    if (a.hide) return;
    if (a.paz) { // dois dedos em V saindo da mão
      const [hx, hy] = a.pts[2], sd = Math.sign(hx - 300) || 1;
      for (const d of [-1, 1]) { const tip: P2 = [hx + sd * 2 * u + d * 5 * u, hy - 15 * u]; p.stroke([[hx, hy], tip], 5.6 * u); p.stroke([[hx, hy], tip], 3.2 * u, skin); }
    }
    if (o.luvas) { p.dot(a.pts[2][0], a.pts[2][1], 7 * u); p.dot(a.pts[2][0], a.pts[2][1], 5.2 * u, o.luvas); }
    else if (o.fofo) { p.dot(a.pts[2][0], a.pts[2][1], 7.4 * u); p.dot(a.pts[2][0], a.pts[2][1], 5.6 * u, skin); } // mãozinha clara redonda
    else p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  if (o.hat === "long") longHair(p, o, H, 300, hc, light, thick, ow, vento);
  if (o.capa && mode !== "sit" && mode !== "fall") { // capa/manto: dos ombros até a canela, a barra vai com o vento
    const ys = chin + 0.02 * HH, yb2 = baixo ? sole - 0.06 * HH : Math.min(sole - 0.14 * HH, torsoBot + 0.55 * LG), vx = vento * 0.22 * HH, ab = baixo ? 0.95 : 0.78;
    const cp: P2[] = [[300 - 0.5 * W, ys], [300 + 0.5 * W, ys], [300 + ab * W + vx, yb2], [300 + 0.3 * W + vx * 1.2, yb2 + 0.05 * HH], [300 + vx, yb2 - 0.02 * HH], [300 - 0.3 * W + vx * 1.2, yb2 + 0.05 * HH], [300 - ab * W + vx, yb2]];
    p.gradFill(cp, o.capa, mul(o.capa, SH_CLOTH), light); p.inkRing(cp, ow, thick);
    p.stroke([[300 - 0.2 * W, ys + 0.1 * HH], [300 - 0.28 * W + vx, yb2]], 1.4 * u, shade(o.capa, 0.7)); p.stroke([[300 + 0.22 * W, ys + 0.1 * HH], [300 + 0.3 * W + vx, yb2]], 1.4 * u, shade(o.capa, 0.7));
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.hoodie && back) { // de costas: o capuz caído em cima das costas, sem bolso nem estampa
        const hb: P2[] = [[tcx - 0.62 * T.a, chin + 0.02 * HH], [tcx + 0.62 * T.a, chin + 0.02 * HH], [tcx + 0.4 * T.a, chin + 0.34 * HH], [tcx, chin + 0.42 * HH], [tcx - 0.4 * T.a, chin + 0.34 * HH]];
        p.poly(hb, shade(o.jacket, 0.8), 2.2 * u);
        p.arc(tcx, chin + 0.1 * HH, 0.34 * T.a, 0.14 * HH, 20, 160, 1.6 * u, shade(o.jacket, 0.6)); // dobra do capuz
      }
      if (o.hoodie && !back) { // moletom: bolso canguru no lugar dos botões
        const py = torsoBot - 0.42 * HH;
        p.poly([[tcx - 0.55 * T.a, py + 0.22 * HH], [tcx - 0.4 * T.a, py], [tcx + 0.4 * T.a, py], [tcx + 0.55 * T.a, py + 0.22 * HH]], shade(o.jacket, 0.82), 2 * u);
      }
      if (o.aberta && !back) { // jaqueta aberta: camiseta no meio + zíper/aba
        p.poly([[tcx - 0.22 * T.a, chin - 0.05 * HH], [tcx + 0.22 * T.a, chin - 0.05 * HH], [tcx + 0.26 * T.a, torsoBot + 0.1 * HH], [tcx - 0.26 * T.a, torsoBot + 0.1 * HH]], o.aberta, 2 * u);
        for (const sd of [-1, 1]) p.stroke([[tcx + sd * 0.24 * T.a, chin], [tcx + sd * 0.27 * T.a, torsoBot]], 1.4 * u, shade(o.jacket, 0.6));
      }
      if (o.estampa && !back) { // estampa simples no peito (nunca logo)
        const ex = tcx + 3 * u * facing, ey = chin + 0.42 * HH, k = 0.16 * T.a, fm = o.estampaForma ?? "onda";
        if (fm === "onda") { const w: P2[] = []; for (let i = 0; i <= 16; i++) w.push([ex - 1.6 * k + (3.2 * k * i) / 16, ey + 0.35 * k * Math.sin(i * 0.9)]); p.stroke(w, 2.6 * u, o.estampa); p.stroke(w.map(([x, y]) => [x, y + 0.6 * k] as P2), 1.6 * u, mix(o.estampa, o.jacket, 0.4)); }
        else if (fm === "estrela") spark(p, ex, ey, 1.2 * k);
        else if (fm === "coracao") p.poly([[ex, ey + k], [ex - k, ey - 0.1 * k], [ex - 0.5 * k, ey - 0.7 * k], [ex, ey - 0.3 * k], [ex + 0.5 * k, ey - 0.7 * k], [ex + k, ey - 0.1 * k]], o.estampa, 1.6 * u);
        else for (let i = 0; i < 3; i++) p.stroke([[tcx - 1.2 * T.a, ey - 0.4 * k + i * 0.5 * k], [tcx + 1.2 * T.a, ey - 0.4 * k + i * 0.5 * k]], 2.4 * u, o.estampa);
      }
      if (o.gravata && !back) { const gx = tcx + 2 * u * facing; p.poly([[gx - 4 * u, chin + 0.02 * HH], [gx + 4 * u, chin + 0.02 * HH], [gx + 6.5 * u, chin + 0.4 * HH], [gx, chin + 0.5 * HH], [gx - 6.5 * u, chin + 0.4 * HH]], o.gravata, 1.6 * u); p.poly([[gx - 5 * u, chin], [gx + 5 * u, chin], [gx + 3 * u, chin + 0.07 * HH], [gx - 3 * u, chin + 0.07 * HH]], shade(o.gravata, 0.8), 1.4 * u); }
      if (o.colete && !back) { // colete tático/aventureiro aberto sobre a roupa
        for (const sd of [-1, 1]) {
          const pts: P2[] = [[tcx + sd * 0.2 * T.a, chin - 0.05 * HH], [tcx + sd * 1.2 * T.a, chin - 0.05 * HH], [tcx + sd * 1.2 * T.a, torsoBot + 0.1 * HH], [tcx + sd * 0.26 * T.a, torsoBot + 0.1 * HH]];
          p.poly(pts, o.colete, 2.2 * u);
          p.poly([[tcx + sd * 0.4 * T.a, chin + 0.42 * HH], [tcx + sd * 0.85 * T.a, chin + 0.42 * HH], [tcx + sd * 0.85 * T.a, chin + 0.62 * HH], [tcx + sd * 0.4 * T.a, chin + 0.62 * HH]], shade(o.colete, 0.82), 1.6 * u);
        }
      }
      if (o.cinturao) p.band([[tcx - 1.3 * T.a, torsoBot - 0.08 * HH], [tcx + 1.3 * T.a, torsoBot - 0.08 * HH]], o.cinturao, 0.08 * HH, 1.6 * u);
      if (o.mochila && !back) for (const sd of [-1, 1]) p.band([[tcx + sd * 0.62 * T.a, chin - 0.05 * HH], [tcx + sd * 0.7 * T.a, torsoBot - 0.15 * HH]], o.mochila, 4.5 * u, 1.4 * u);
      if (o.hoodie || o.punho) p.band([[tcx - 1.3 * T.a, torsoBot - 0.035 * HH], [tcx + 1.3 * T.a, torsoBot - 0.035 * HH]], shade(o.jacket, 0.8), 0.07 * HH, 0.8 * u); // barra canelada
      for (let i = 0; i < (back || o.hoodie || o.aberta || o.colete ? 0 : o.gola ? 3 : 4); i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    // borda de luz (contra-luz) só no lado de onde vem a luz: separa roupa escura do fundo
    if (o.rim) p.clip(tp, () => {
      const n = tp.length, dx = Math.cos(light), dy = Math.sin(light);
      p.g.save(); p.g.globalAlpha = 0.75;
      for (let i = 0; i < n; i++) {
        const a = tp[i], b = tp[(i + 1) % n], mx = (a[0] + b[0]) / 2 - tcx, my = (a[1] + b[1]) / 2 - tcy, l = Math.hypot(mx, my) || 1;
        if ((mx * dx + my * dy) / l > 0.35) p.stroke([a, b], 6 * u, o.rim!);
      }
      p.g.restore();
    });
    p.inkRing(tp, ow, thick);
    if (o.saia && mode !== "sit" && mode !== "fall" && mode !== "chao") { // saia pregueada (balança com o passo)
      const y0 = torsoBot - 0.1 * HH, y1 = torsoBot + (baixo ? 0.16 : 0.34) * LG, s2 = sw * 0.06 * T.a + vento * 0.05 * HH, ab = baixo ? 1.75 : 1.42;
      const sp2: P2[] = [[tcx - 1.02 * T.a, y0], [tcx + 1.02 * T.a, y0], [tcx + ab * T.a + s2, y1], [tcx - ab * T.a + s2, y1]];
      p.gradFill(sp2, o.saia, mul(o.saia, SH_CLOTH), light);
      p.clip(sp2, () => {
        if (o.xadrez) for (let i = -4; i <= 4; i++) { p.stroke([[tcx + i * 0.36 * T.a, y0], [tcx + i * 0.5 * T.a + s2, y1]], 2.4 * u, mix(o.saia!, o.xadrez!, 0.5)); p.stroke([[tcx - 2 * T.a, y0 + (i + 4) * 0.025 * HH], [tcx + 2 * T.a, y0 + (i + 4) * 0.025 * HH]], 1.6 * u, mix(o.saia!, o.xadrez!, 0.35)); }
        for (let i = -3; i <= 3; i++) p.stroke([[tcx + i * 0.28 * T.a, y0 + 0.04 * HH], [tcx + i * 0.4 * T.a + s2, y1]], 1.2 * u, shade(o.saia!, 0.68));
      });
      p.inkRing(sp2, ow * 0.9, thick);
    }
    if (o.gola && !(back && o.golaForma && o.golaForma !== "redonda")) { // gola por cima do tronco (de costas só a redonda)
      const fm = o.golaForma ?? "redonda";
      if (fm === "camisa") for (const sd of [-1, 1]) p.poly([[tcx, chin + 0.1 * HH], [tcx + sd * 0.42 * T.a, chin - 0.02 * HH], [tcx + sd * 0.4 * T.a, chin + 0.16 * HH]], o.gola, 2 * u);
      else if (fm === "v") p.poly([[tcx - 0.36 * T.a, chin], [tcx + 0.36 * T.a, chin], [tcx, chin + 0.22 * HH]], o.gola, 2 * u);
      else p.ell(tcx, chin + 0.02 * HH, 0.38 * T.a, 0.07 * HH, o.gola, 2 * u, 0, 180);
    }
    if (o.ombreira) for (const sd of [-1, 1]) p.ell(sh(sd)[0], sh(sd)[1] + 0.02 * HH, 0.32 * T.a, 0.1 * HH, o.ombreira, 2.2 * u);
    if (o.coldre && mode !== "sit") { const x = tcx + (facing || 1) * 1.02 * T.a; p.poly([[x - 6 * u, torsoBot - 0.1 * HH], [x + 6 * u, torsoBot - 0.1 * HH], [x + 5 * u, torsoBot + 0.25 * HH], [x - 5 * u, torsoBot + 0.25 * HH]], o.coldre, 2 * u); }
    if (o.mochila && back) { const mb = blobPts(tcx, chin + 0.5 * HH, { a: 0.7 * T.a, b: 0.4 * HH, nTop: 2.6, nBot: 2.8, egg: 0, asym: 0, rot: 0, noise: 0.004, seed }); p.gradFill(mb, o.mochila, mul(o.mochila, SH_CLOTH), light); p.inkRing(mb, ow * 0.8, thick); p.stroke([[tcx - 0.45 * T.a, chin + 0.35 * HH], [tcx + 0.45 * T.a, chin + 0.35 * HH]], 1.6 * u); }
  }
  neckWear(p, naOrelha ? { ...o, headphones: undefined } : o, tcx, T.a, chin, HH, u, back);
  // colo / joelhos na frente do tronco (sentado, agachado, de joelhos, no chão)
  if (baixo) {
    const pc = mix(o.pants, INK, o.fofo ? 0.1 : 0.4), joelho = (x: number, y: number, rx: number, ry: number) => {
      const jp = blobPts(x, y, { a: rx, b: ry, nTop: 2.2, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.01, seed: seed + Math.round(x) });
      p.gradFill(jp, pc, mul(pc, SH_CLOTH), light); p.inkRing(jp, ow * 0.85, thick);
    };
    if (mode === "senta") for (const sd of [-1, 1]) joelho(300 + sd * 17 * u, hipY + 0.06 * HH, 0.42 * T.a, 0.12 * HH);
    if (mode === "agacha") for (const sd of [-1, 1]) joelho(300 + sd * 26 * u, torsoBot - 0.06 * HH, 0.36 * T.a, 0.15 * HH);
    if (mode === "ajoelha") for (const sd of [-1, 1]) joelho(300 + sd * 16 * u, hipY + 0.12 * HH, 0.4 * T.a, 0.16 * HH);
    if (mode === "chao") { // perna cruzada: duas coxas deitadas que se cruzam no meio, pés aparecendo
      for (const sd of [-1, 1]) {
        const lp: P2[] = [];
        for (let i = 0; i <= 16; i++) { const t = i / 16, x = 300 + sd * (1.35 * T.a) * Math.sin(Math.PI * t * 0.95), y = sole - 0.08 * HH - 0.1 * HH * Math.sin(Math.PI * t); lp.push([x - sd * t * 0.9 * T.a, y]); }
        p.stroke(lp, legW * 1.6 + 2 * ow * 0.7, INK); p.stroke(lp, legW * 1.6, pc);
        const [ex, ey] = lp[lp.length - 1];
        footStroke(p, [ex - sd * 2 * u, ey + 2 * u], [ex - sd * 12 * u, ey + 4 * u], footW, footCol, o.tenis, u);
      }
    }
  }
  if (neve) for (const sd of [-1, 1]) p.ell(sh(sd)[0] - sd * 4 * u, sh(sd)[1] - 0.04 * HH, 0.3 * T.a, 0.05 * HH, "#f4f8ff", 1.6 * u, 180, 360);
  // in front of the body: hands holding props
  if (prop === "phone") {
    const px = tcx, py = chin + 0.47 * HH, pw = 15 * u, ph = 26 * u;
    p.g.save(); p.g.globalAlpha = 0.35; const gl = p.g.createRadialGradient(px, py, 2, px, py, 0.9 * HH);
    gl.addColorStop(0, "#bfe0ff"); gl.addColorStop(1, "rgba(191,224,255,0)"); p.g.fillStyle = gl; p.g.fillRect(px - HH, py - HH, 2 * HH, 2 * HH); p.g.restore();
    p.poly([[px - pw, py - ph], [px + pw, py - ph], [px + pw, py + ph], [px - pw, py + ph]], "#151820", 2.2 * u);
    p.poly([[px - pw + 3 * u, py - ph + 4 * u], [px + pw - 3 * u, py - ph + 4 * u], [px + pw - 3 * u, py + ph - 4 * u], [px - pw + 3 * u, py + ph - 4 * u]], "#a8d6ff", 0);
  }
  if (prop === "pistol") { // pistola de lado na mão: cano para fora, cabo para baixo (silhueta sempre legível)
    const sd = facing || 1, aim = facing !== 0, hx = tcx + sd * (1.12 * T.a + (aim ? 16 : 10) * u), hy = chin + (aim ? 0.2 : 0.62) * HH;
    const g = 1.35, X = (dx: number) => hx + sd * dx * g * u, Y = (dy: number) => hy + dy * g * u;
    const tip = aim ? 26 : 20, rot = aim ? 0 : 0.5; // mão + cano cabem no desenho (600 de largura): a arma nunca sai cortada
    const R = (dx: number, dy: number): P2 => [X(dx * Math.cos(rot) - dy * Math.sin(rot) * sd), Y(dx * Math.sin(rot) * 1 + dy * Math.cos(rot))];
    p.poly([R(-6, -10), R(tip, -10), R(tip, -2), R(4, -2), R(2, 12), R(-7, 12), R(-6, -2)], "#2a2c34", 3.4 * u);
    p.poly([R(-4, -8), R(tip - 3, -8), R(tip - 3, -6), R(-4, -6)], "#5a5e6a", 0);
  }
  if (prop === "launcher") {
    p.band([[tcx - 1.9 * T.a, chin + 0.47 * HH], [tcx + 1.9 * T.a, chin + 0.33 * HH]], "#4a5a3c", 15 * u, 2.6 * u, "butt");
    p.ell(tcx + 1.9 * T.a, chin + 0.33 * HH, 6 * u, 8 * u, "#14160f", 2 * u);
  }
  if (prop === "torch") {
    const [hx, hy] = [tcx + 0.45 * T.a, sh(1)[1] + 0.36 * HH];
    p.g.save(); p.g.globalAlpha = 0.45; const gl = p.g.createRadialGradient(hx, hy, 2, hx, hy, 0.8 * HH);
    gl.addColorStop(0, "#fff4c8"); gl.addColorStop(1, "rgba(255,244,200,0)"); p.g.fillStyle = gl; p.g.fillRect(hx - HH, hy - HH, 2 * HH, 2 * HH); p.g.restore();
    p.poly([[hx - 6 * u, hy - 14 * u], [hx + 6 * u, hy - 14 * u], [hx + 6 * u, hy + 8 * u], [hx - 6 * u, hy + 8 * u]], "#2a2c32", 2 * u);
    p.ell(hx, hy - 14 * u, 7 * u, 3 * u, "#fff8d8", 1.6 * u);
  }
  if (Array.isArray(prop) && prop[0] === "sign") {
    const sx = tcx, sy = chin + 0.36 * HH, sw2 = 2.15 * T.a, sh2 = 0.27 * HH;
    p.poly([[sx - sw2, sy - sh2], [sx + sw2, sy - sh2], [sx + sw2, sy + sh2], [sx - sw2, sy + sh2]], "#fbf7ea", 2.4 * u);
    const lines = String(prop[1]).split(NL), fs = Math.min(0.34 * HH, (1.55 * sw2) / (Math.max(...lines.map((l) => l.length)) * 0.66));
    p.g.save(); p.g.fillStyle = "#1c1420"; p.g.font = `900 ${fs}px 'Segoe UI', 'Arial Black', Arial, sans-serif`; p.g.textAlign = "center"; p.g.textBaseline = "middle";
    lines.forEach((l, i) => p.g.fillText(l, sx, sy + (i - (lines.length - 1) / 2) * fs * 1.05));
    p.g.restore();
  }
  for (const a of arms) if (a.front && !a.late) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (give && Math.sign(a.pts[0][0] - tcx) === give) {
      if (gift === "ticket") {
        p.poly([[hx - 4 * u, hy - 20 * u], [hx + 30 * u * give, hy - 20 * u], [hx + 30 * u * give, hy], [hx - 4 * u, hy]], "#fbf2e0", 2 * u);
        p.poly([[hx + 18 * u * give, hy - 20 * u], [hx + 30 * u * give, hy - 20 * u], [hx + 30 * u * give, hy], [hx + 18 * u * give, hy]], "#c8303c", 0);
      } else if (gift === "phone") p.poly([[hx - 8 * u, hy - 26 * u], [hx + 8 * u, hy - 26 * u], [hx + 8 * u, hy + 2 * u], [hx - 8 * u, hy + 2 * u]], "#151820", 2 * u);
      else { p.stroke([[hx, hy], [hx + 4 * u * give, hy - 30 * u]], 2.4 * u, "#3e8a4a"); p.ell(hx + 4 * u * give, hy - 36 * u, 9 * u, 8 * u, "#e8506a", 2 * u); }
      p.dot(hx, hy, 5.5 * u);
    }
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] === "hammer") {
      const ang = rad(-70 + 105 * clamp(prop[1] as number, 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "bob" && o.hat !== "beanie" && o.hat !== "tufos" && o.hat !== "espetado" && o.hat !== "rabo" && o.hat !== "capuz" && o.hat !== "bruxa";
  if (back) { // seen from behind: the back of the head is all hair
    const hcol = o.hair ?? (o.hat ? o.cap ?? "#2a2220" : skin);
    p.shadedFill(hp, hcol, mul(hcol, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
  } else {
    if (o.barba) { // barba curta contornando o queixo
      const bp = blobPts(300, hc + 0.55 * H.b, { ...H, a: H.a * 0.82, b: H.b * 0.5, seed: seed + 11 });
      p.clip(hp, () => p.clip([[0, hc + 0.3 * H.b], [600, hc + 0.3 * H.b], [600, 1000], [0, 1000]], () => { p.poly(bp, o.barba!, 0); p.ell(300 + 8 * u * facing, hc + 20 * u, 13 * u, 7 * u, skin, 0); }));
    }
    if (o.hat === "tufos" || (o.fofo && o.hat === "long") || (o.hat === "capuz" && o.hair)) franja(p, o, H, 300, hc, seed, ow); // franja na testa; a sobrancelha fica por cima (estilo próprio)
    faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", fala, !!o.fofo, o.olhos, !!o.vilao, idle ?? phase);
    if (o.glasses) {
      const gx = 300 + 7 * u * facing;
      for (const sd of [-1, 1]) p.ell(gx + sd * 13 * u, hc - 0.5 * u, 11 * u, 7.5 * u, o.glasses, 2.6 * u);
      p.stroke([[gx - 2.5 * u, hc - 2 * u], [gx + 2.5 * u, hc - 2 * u]], 2.6 * u);
    }
  }
  if (o.hat === "piramide") capacetePiramide(p, o, H, 300, hc, light, ow, u);
  if (naOrelha) foneNaCabeca(p, foneCor!, H, 300, hc, u, back ? -facing : facing);
  if (neve) { p.ell(300 - 10 * u, crown + 0.05 * HH, 0.3 * W, 0.06 * HH, "#f4f8ff", 1.6 * u, 180, 360); }
  p.rot = null;
  // mãos que vão por cima da cabeça (rosto, orelha, boca)
  for (const a of arms) if (a.late) drawArm(a);
  if (maos === "camera") { // câmera fotográfica na frente do rosto (lente apontando para nós)
    const cx = 300 + 6 * u * facing, cy = hc + 0.7 * H.b, w = 0.62 * W, h = 0.36 * HH;
    p.poly([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], "#3a3a42", 2.6 * u);
    p.poly([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy - h / 4], [cx - w / 2, cy - h / 4]], "#c8c8d0", 0);
    p.ell(cx, cy + 0.02 * HH, 0.32 * h, 0.32 * h, "#22222a", 2.6 * u); p.ell(cx, cy + 0.02 * HH, 0.18 * h, 0.18 * h, "#4a5a7a", 1.6 * u); p.dot(cx - 0.06 * h, cy - 0.04 * h, 0.06 * h, "#ffffff");
    for (const a of arms) if (a.late) p.dot(a.pts[2][0], a.pts[2][1], 5.6 * u, skin);
  }
  if (guardaChuva) { // cabo do guarda-chuva na mão direita, cúpula acima da cabeça
    const hand = arms.find((a) => a.pts[2][0] > tcx && a.front)?.pts[2] ?? [tcx + 0.55 * T.a, chin + 0.3 * HH] as P2, top: P2 = [hand[0] - 0.12 * W, crown - 0.55 * HH];
    p.band([hand, top], "#3a2f36", 2.6 * u, 1.2 * u, "round");
    p.arc(hand[0] + 4 * u, hand[1] + 6 * u, 6 * u, 6 * u, 0, 180, 2.6 * u, "#3a2f36");
    const cup: P2[] = []; for (let i = 0; i <= 24; i++) { const a = rad(180 + (180 * i) / 24); cup.push([top[0] + 1.25 * W * Math.cos(a), top[1] + 0.32 * HH + 0.62 * HH * Math.sin(a)]); }
    for (let i = 5; i >= -5; i--) cup.push([top[0] + (i / 5) * 1.25 * W, top[1] + 0.32 * HH + (i % 2 ? 0.05 * HH : 0)]);
    p.shadedFill(cup, guardaChuva, mul(guardaChuva, SH_CLOTH), light, 1.25 * W, 0.3);
    for (const k of [-0.6, 0, 0.6]) p.stroke([[top[0], top[1] - 0.3 * HH], [top[0] + k * 1.25 * W, top[1] + 0.32 * HH]], 1.4 * u, shade(guardaChuva, 0.7));
    p.poly(cup, null, ow);
  }
  if (molhado) for (let i = 0; i < 4; i++) { // gotas escorrendo
    const x = 300 + (rnd(seed, 40 + i) - 0.5) * 1.6 * W, y = hc + (rnd(seed, 50 + i) - 0.2) * 1.4 * HH;
    p.poly([[x, y - 7 * u], [x + 3.5 * u, y + 1 * u], [x, y + 5 * u], [x - 3.5 * u, y + 1 * u]], "#bfe4ff", 1.4 * u);
  }
  if (sinal) desenhaSinal(p, sinal, 300 + 0.75 * H.a * (facing || 1), crown - 0.2 * HH, u, sinalT);
  if (pulo > 0) p.g.restore();
  if (opts.mascote) {
    const r = 0.26 * W, t = idle ?? phase;
    const rc = opts.pipo ?? "normal";
    if (opts.mascote === "cabeca") pintinho(p, 300 + 0.15 * W * (facing || 1), crown - 0.02 * HH - r * 0.7, r, t, rc);
    else if (opts.mascote === "ombro") pintinho(p, tcx + 0.9 * T.a, chin + 0.02 * HH - r * 0.8, r * 0.85, t, rc);
    else pintinho(p, 300 + 0.9 * W, sole - r * 0.95, r, t, rc);
  }
  if (o.fofo && opts.textura !== 0) lapis(p.g, opts.textura ?? 0.22, seed + (opts.boil ?? 0) * 17);
};

/** Pipo, o pintinho mascote das histórias (nosso: redondo, folhinha no topo, bochecha). t = tempo para piscar/balançar */
export const pintinho = (p: Pen, x: number, y: number, r: number, t = 0, reacao: PipoReacao = "normal") => {
  // reação: pula = pulinhos rápidos e asas abertas; esconde = afunda e treme, olho fechado com força; dorme = olho
  // fechado e zzz; susto = penas arrepiadas e olho arregalado; feliz = olhinho ^^ e coração
  const pulo = reacao === "pula" ? Math.abs(Math.sin(t * 9)) * 0.7 * r : 0, treme = reacao === "esconde" ? Math.sin(t * 40) * 0.04 * r : 0;
  const esm = reacao === "esconde" ? 0.78 : reacao === "pula" ? 1 + 0.06 * Math.cos(t * 18) : 1;
  const b = (reacao === "dorme" ? Math.sin(t * 1.6) * 0.05 : Math.sin(t * 3) * 0.04) * r, u = r / 20, cy = y + b - pulo + (1 - esm) * r, rx = r * (2 - esm), ry = r * 0.95 * esm;
  x += treme;
  if (!pulo) { p.stroke([[x - 0.1 * r, cy + 0.95 * r], [x - 0.1 * r, cy + 1.15 * r]], 2.4 * u, "#e8902a"); p.stroke([[x + 0.25 * r, cy + 0.95 * r], [x + 0.25 * r, cy + 1.15 * r]], 2.4 * u, "#e8902a"); }
  else for (const sd of [-0.1, 0.25]) p.stroke([[x + sd * r, cy + 0.9 * r], [x + sd * r - 0.08 * r, cy + 1.2 * r]], 2.4 * u, "#e8902a");
  if (reacao === "susto") for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * (i / 8)); p.stroke([[x + Math.cos(a) * rx * 0.9, cy + Math.sin(a) * ry * 0.9], [x + Math.cos(a) * rx * 1.25, cy + Math.sin(a) * ry * 1.25]], 2.4 * u, "#f4c030"); }
  p.ell(x, cy, rx, ry, "#ffd84a", 3 * u);
  const asa = reacao === "pula" ? -70 + 30 * Math.sin(t * 18) : reacao === "susto" ? -80 : -30;
  p.ell(x - 0.75 * rx, cy + 0.15 * r, 0.32 * r, 0.22 * r, "#f4c030", 2.2 * u, 0, 360, asa); // asinha
  if (reacao === "pula" || reacao === "susto") p.ell(x + 0.75 * rx, cy + 0.15 * r, 0.32 * r, 0.22 * r, "#f4c030", 2.2 * u, 0, 360, -asa);
  p.stroke([[x + 0.05 * r, cy - 0.95 * ry], [x + 0.15 * r, cy - 0.95 * ry - 0.35 * r]], 2.2 * u, "#3e8a4a"); // cabinho
  p.ell(x + 0.32 * r, cy - 0.95 * ry - 0.37 * r, 0.26 * r, 0.12 * r, "#4ab05a", 2 * u, 0, 360, reacao === "susto" ? -70 : -25); // folhinha
  const pisc = (t % 3.7) < 0.12;
  for (const sd of [-1, 1]) {
    const ex = x + sd * 0.32 * r, ey = cy - 0.12 * r;
    if (reacao === "dorme") p.arc(ex, ey, 0.1 * r, 0.06 * r, 0, 180, 2 * u);
    else if (reacao === "feliz" || reacao === "pula") p.arc(ex, ey + 0.04 * r, 0.1 * r, 0.08 * r, 180, 360, 2.2 * u);
    else if (reacao === "esconde") p.stroke([[ex - sd * 0.1 * r, ey - 0.06 * r], [ex + sd * 0.06 * r, ey], [ex - sd * 0.1 * r, ey + 0.06 * r]], 2 * u);
    else if (reacao === "susto") { p.ell(ex, ey, 0.13 * r, 0.16 * r, "#ffffff", 1.6 * u); p.ell(ex, ey, 0.05 * r, 0.06 * r, INK, 0); }
    else if (pisc) p.stroke([[ex - 0.08 * r, ey + 0.02 * r], [ex + 0.08 * r, ey + 0.02 * r]], 2.2 * u);
    else p.ell(ex, ey, 0.08 * r, 0.14 * r, INK, 0);
    p.ell(x + sd * 0.5 * r, cy + 0.18 * r, 0.14 * r, 0.08 * r, "rgba(255,120,120,0.55)", 0);
  }
  if (reacao === "susto") p.ell(x, cy + 0.2 * r, 0.09 * r, 0.11 * r, "#f08a2a", 1.6 * u);
  else p.poly([[x - 0.12 * r, cy + 0.08 * r], [x + 0.12 * r, cy + 0.08 * r], [x, cy + 0.28 * r]], "#f08a2a", 1.6 * u);
  if (reacao === "esconde") p.ell(x + 0.55 * r, cy - 0.5 * r, 0.07 * r, 0.12 * r, "#8ad0ff", 1.2 * u); // gota de suor
  if (reacao === "dorme") desenhaSinal(p, "zzz", x + 0.8 * r, cy - 1.1 * r, u * 0.7, 1);
  if (reacao === "feliz") desenhaSinal(p, "coracao", x + 0.9 * r, cy - 1.0 * r, u * 0.6, 1);
};
/** piscada automática: 1 piscada (~0.13 s) a cada 2.5-4.5 s, com ritmo próprio por personagem (seed) */
export const piscar = (t: number, seed = 1) => {
  const per = 2.5 + 2 * rnd(seed, 70), k = (t + rnd(seed, 71) * per) % per;
  return k < 0.13 ? 1 : k < 0.18 ? 0.5 : 0;
};
/** pacote "boneco vivo" para passar no bodyFront: { ...vida(t, o.seed) } = idle + piscada + traço vivo */
export const vida = (t: number, seed = 1) => ({ idle: t, blink: piscar(t, seed), boil: Math.floor(t * 10) % 3 });

/** ícones em cima da cabeça (sinal); t 0..1 faz o pop de entrada */
export const desenhaSinal = (p: Pen, s: Sinal, x: number, y: number, u: number, t = 1) => {
  const k = t >= 1 ? 1 : Math.sin(Math.min(1, t) * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) * (t < 0.6 ? 1.15 : 1), r = 16 * u * k;
  if (r <= 0) return;
  const w = 3 * u;
  switch (s) {
    case "coracao": p.poly([[x, y + r], [x - r, y - 0.1 * r], [x - 0.95 * r, y - 0.6 * r], [x - 0.5 * r, y - 0.85 * r], [x, y - 0.45 * r], [x + 0.5 * r, y - 0.85 * r], [x + 0.95 * r, y - 0.6 * r], [x + r, y - 0.1 * r]], "#ff5a78", w); break;
    case "exclamacao": p.poly([[x - 0.3 * r, y - 1.2 * r], [x + 0.3 * r, y - 1.2 * r], [x + 0.15 * r, y + 0.3 * r], [x - 0.15 * r, y + 0.3 * r]], "#ffd84a", w); p.ell(x, y + 0.75 * r, 0.22 * r, 0.22 * r, "#ffd84a", w); break;
    case "pergunta": p.arc(x, y - 0.5 * r, 0.55 * r, 0.5 * r, 180, 400, 0.32 * r, INK); p.arc(x, y - 0.5 * r, 0.55 * r, 0.5 * r, 180, 400, 0.18 * r, "#8fd0ff"); p.ell(x, y + 0.75 * r, 0.2 * r, 0.2 * r, "#8fd0ff", w); break;
    case "reticencias": for (const i of [-1, 0, 1]) p.ell(x + i * 0.7 * r, y, 0.22 * r, 0.22 * r, "#ffffff", w); break;
    case "nuvem": for (const [dx, dy, rr] of [[-0.6, 0.1, 0.5], [0, -0.2, 0.62], [0.6, 0.1, 0.5]]) p.ell(x + dx * r, y + dy * r, rr * r, rr * r, "#5a5f72", w); for (const i of [-1, 0, 1]) p.stroke([[x + i * 0.5 * r, y + 0.7 * r], [x + i * 0.5 * r - 0.2 * r, y + 1.3 * r]], 2 * u, "#8fd0ff"); break;
    case "nota": p.stroke([[x + 0.3 * r, y + 0.7 * r], [x + 0.3 * r, y - 0.9 * r], [x + 0.9 * r, y - 0.6 * r]], 0.22 * r, INK); p.ell(x, y + 0.7 * r, 0.38 * r, 0.3 * r, INK, 0, 0, 360, -20); break;
    case "zzz": for (const [i, sc] of [[0, 1], [1, 0.75], [2, 0.55]]) { const zx = x + i * 0.7 * r, zy = y - i * 0.8 * r, z = 0.5 * r * sc; p.stroke([[zx - z, zy - z], [zx + z, zy - z], [zx - z, zy + z], [zx + z, zy + z]], 0.2 * r * sc + u, "#dfe6ff"); } break;
    case "brilho": spark(p, x, y, r); spark(p, x + 1.1 * r, y + 0.7 * r, 0.5 * r); break;
  }
};

/** textura de lápis de cor só sobre o que já foi desenhado (estilo próprio). Grão + hachura diagonal fina, determinístico. */
const GRAO = new Map<number, CanvasPattern>();
export const lapis = (g: CanvasRenderingContext2D, k = 0.22, seed = 1) => {
  let pat = GRAO.get(seed);
  if (!pat) {
    const c = document.createElement("canvas"); c.width = c.height = 96; const q = c.getContext("2d")!;
    for (let i = 0; i < 900; i++) { const v = rnd(seed + i, 1); q.fillStyle = v < 0.5 ? "rgba(255,255,255,0.55)" : "rgba(20,10,30,0.45)"; q.fillRect(rnd(seed + i, 2) * 96, rnd(seed + i, 3) * 96, 1 + rnd(seed + i, 4) * 1.6, 1); }
    q.strokeStyle = "rgba(255,255,255,0.35)"; q.lineWidth = 0.8;
    for (let i = -96; i < 96; i += 6) { q.beginPath(); q.moveTo(i, 96); q.lineTo(i + 96, 0); q.stroke(); }
    pat = g.createPattern(c, "repeat")!; GRAO.set(seed, pat);
  }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalAlpha = k; g.fillStyle = pat;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol); p.dot(near[2][0], near[2][1], 5.5 * u);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  if (o.hat === "piramide") capacetePiramide(p, o, H, hx, hc, light, ow, u);
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

// Corpo ANIME NATURAL (build: "natural"): proporção de ~6,5 cabeças, rosto com queixo, olhos anime (íris com brilho,
// cílio grosso), cabelo em mechas com franja e brilho, pescoço, ombro, cintura, quadril, roupa com sombra chapada
// (cel shading: uma sombra dura do lado oposto à luz, que vem de cima à esquerda) e contorno de tinta limpo.
// Mesmo espaço do toon.ts (600 x 1000, sola em y = 975) e mesmas opções (FrontOpts): o bodyFront chama corpoAnime
// sozinho quando o.build === "natural", então bonecoMesh, figurantes, Elenco e CenaViva funcionam igual.
import type { Pen, Outfit, FrontOpts } from "./toon";
import { pintinho, desenhaSinal, INK, shade, mix } from "./toon";

type P = [number, number];
type G = CanvasRenderingContext2D;
const LUZ: P = [-0.6, -0.8]; // direção de onde vem a luz (cima/esquerda)

let JIT = 0, JSEED = 1, HQ = false, TK = 1; // HQ = estilo quadrinho (contorno grosso, olho de pálpebra pesada) // "traço vivo": o contorno treme um pouquinho a cada desenho (boil)
const jit = (x: number, y: number): P => {
  if (!JIT) return [x, y];
  const s = Math.sin(x * 12.9898 + y * 78.233 + JSEED * 37.7) * 43758.5453;
  const r = s - Math.floor(s);
  return [x + (r - 0.5) * JIT, y + ((r * 7.13) % 1 - 0.5) * JIT];
};
/** caminho suave passando pelos meios dos lados (pontos = polígono de controle); "!" antes de um ponto = canto vivo */
const caminho = (g: G, pts: P[], fechado = true) => {
  const q = pts.map(([x, y]) => jit(x, y));
  g.beginPath();
  if (!fechado) {
    g.moveTo(...q[0]);
    for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
    g.lineTo(...q[q.length - 1]); return;
  }
  const n = q.length, m = (i: number): P => [(q[i % n][0] + q[(i + 1) % n][0]) / 2, (q[i % n][1] + q[(i + 1) % n][1]) / 2];
  g.moveTo(...m(n - 1));
  for (let i = 0; i < n; i++) g.quadraticCurveTo(q[i][0], q[i][1], ...m(i));
  g.closePath();
};
/** forma pintada: cor base + sombra chapada (a forma deslocada para a luz recorta a parte iluminada) + contorno */
const forma = (g: G, pts: P[], cor: string, { tinta = 3.2, sombra = 0.78 as number | null, desloc = 9 } = {}) => {
  tinta *= TK;
  caminho(g, pts); g.fillStyle = sombra === null ? cor : shade(cor, sombra); g.fill();
  if (sombra !== null) {
    g.save(); caminho(g, pts); g.clip();
    g.translate(LUZ[0] * desloc, LUZ[1] * desloc); caminho(g, pts); g.fillStyle = cor; g.fill(); g.restore();
  }
  if (tinta > 0) { caminho(g, pts); g.lineWidth = tinta; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
};
/** membro (manga/perna): traço grosso com contorno e uma faixa de sombra do lado direito */
const membro = (g: G, pts: P[], w0: number, w1: number, cor: string, tinta = 3.2) => {
  tinta *= TK;
  const seg = (k: number, w: number, col: string, dx = 0) => {
    g.lineCap = "round"; g.lineJoin = "round";
    for (let i = 0; i < pts.length - 1; i++) {
      const t = i / Math.max(1, pts.length - 2), ww = w0 + (w1 - w0) * t + k;
      g.beginPath(); g.moveTo(...jit(pts[i][0] + dx, pts[i][1])); g.lineTo(...jit(pts[i + 1][0] + dx, pts[i + 1][1])); g.lineWidth = ww * w; g.strokeStyle = col; g.stroke();
    }
  };
  seg(tinta * 2, 1, INK); seg(0, 1, shade(cor, 0.8)); seg(0, 0.62, cor, -0.17 * w0);
};
const ell = (g: G, x: number, y: number, rx: number, ry: number, cor: string | null, tinta = 0, rot = 0, a0 = 0, a1 = Math.PI * 2) => {
  g.beginPath(); g.ellipse(...jit(x, y), Math.max(0.1, rx), Math.max(0.1, ry), rot, a0, a1);
  if (cor) { g.fillStyle = cor; g.fill(); }
  if (tinta) { g.lineWidth = tinta; g.strokeStyle = INK; g.stroke(); }
};
const linha = (g: G, pts: P[], w: number, cor = INK) => { caminho(g, pts, false); g.lineWidth = w; g.strokeStyle = cor; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const feminina = (o: Outfit) => o.fem ?? (o.hat === "long" || o.hat === "rabo" || o.hat === "bob" || o.hat === "bruxa" || !!o.saia || !!o.dress);

// ---------------- rosto ----------------
type Olho = { tipo: "aberto" | "fechado" | "feliz" | "meio" | "susto" | "coracao" | "estrela" | "choro" | "baixo"; dx: number; dy: number };
const olhosDe = (e: string, look: number, blink: number): [Olho, Olho] => {
  const lx = look * 4;
  const um = (tipo: Olho["tipo"], dx = lx, dy = 0): Olho => ({ tipo, dx, dy });
  if (blink >= 0.9) return [um("fechado"), um("fechado")];
  switch (e) {
    case "feliz": case "laugh": case "smile_closed": case "relief": case "gatinho": return [um("feliz"), um("feliz")];
    case "linha": case "dazed": return [um("fechado"), um("fechado")];
    case "piscadinha": return [um("aberto"), um("feliz")];
    case "olhaLado": case "pensativo": return [um("aberto", 6, -3), um("aberto", 6, -3)];
    case "olhosGrandes": case "surprised": case "shock": case "assustado": return [um("susto"), um("susto")];
    case "apaixonado": case "love": return [um("coracao"), um("coracao")];
    case "estrelas": return [um("estrela"), um("estrela")];
    case "choro": case "cry": case "sad": return [um("choro", lx, 2), um("choro", lx, 2)];
    case "tedio": case "sleepy": return [um("meio"), um("meio")];
    case "olhaBaixo": case "shy": case "envergonhado": return [um("baixo", lx, 3), um("baixo", lx, 3)];
    default: return blink > 0.3 ? [um("meio"), um("meio")] : [um("aberto"), um("aberto")];
  }
};
const coracao = (g: G, x: number, y: number, r: number, cor: string) => {
  g.beginPath(); g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.45);
  g.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.fillStyle = cor; g.fill();
};
const estrela = (g: G, x: number, y: number, r: number, cor: string) => {
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = cor; g.fill();
};
/** um olho anime: branco, íris com degradê, pupila, 2 brilhos, cílio de cima grosso com "asa", cílio de baixo fino */
const olho = (g: G, cx: number, cy: number, lado: -1 | 1, ol: Olho, fem: boolean, iris: string) => {
  const w = fem ? 13 : 12.5, h = fem ? 7 : 6, topo = cy - h;
  if (ol.tipo === "fechado") { linha(g, [[cx - w, cy], [cx, cy + 3], [cx + w, cy]], 2.8); return; }
  if (ol.tipo === "feliz") { linha(g, [[cx - w, cy + 1], [cx, cy - 4], [cx + w, cy + 1]], 3); return; }
  if (HQ && (ol.tipo === "aberto" || ol.tipo === "meio" || ol.tipo === "baixo" || ol.tipo === "choro")) { // pálpebra pesada, íris escura
    const W2 = w * 1.05, ix = cx + ol.dx * 0.6;
    caminho(g, [[cx - W2, cy + 1], [cx - W2 * 0.3, cy - 7], [cx + W2 * 0.5, cy - 7], [cx + W2, cy], [cx + W2 * 0.3, cy + 6], [cx - W2 * 0.4, cy + 6]]); g.fillStyle = "#fffdfb"; g.fill();
    ell(g, ix, cy + 1, 5.5, 6.5, "#241c24");
    g.fillStyle = INK; g.beginPath(); g.moveTo(cx - W2 - 2, cy + 1); g.quadraticCurveTo(cx, cy - 12, cx + W2 + 3, cy - 1); g.lineTo(cx + W2 + 2, cy - 1 + (ol.tipo === "aberto" ? 3 : 6)); g.quadraticCurveTo(cx, cy - (ol.tipo === "aberto" ? 6 : 1), cx - W2, cy + 3); g.fill();
    linha(g, [[cx - W2 * 0.5, cy + 7], [cx + W2 * 0.4, cy + 7]], 1.2, "rgba(60,40,50,0.6)");
    linha(g, [[cx - W2 * 0.7, cy - 12], [cx + W2 * 0.6, cy - 13]], 1.2, "rgba(60,40,50,0.45)"); // olheira de cima (cansado, estilo HQ)
    if (ol.tipo === "choro") { g.fillStyle = "rgba(140,200,255,0.85)"; caminho(g, [[cx - 2, cy + 6], [cx + 4, cy + 30], [cx - 4, cy + 38], [cx - 7, cy + 24]]); g.fill(); }
    return;
  }
  const meio = ol.tipo === "meio" || ol.tipo === "baixo";
  const sc: P[] = [[cx - w, cy], [cx - w * 0.4, topo - 1], [cx + w * 0.4, topo - 1], [cx + w, cy - 1], [cx + w * 0.5, cy + h * 0.9], [cx - w * 0.5, cy + h * 0.9]];
  caminho(g, sc); g.fillStyle = "#fffdfb"; g.fill();
  g.save(); caminho(g, sc); g.clip();
  const ir = ol.tipo === "susto" ? 0.62 : 1, ix = cx + ol.dx, iy = cy + 2 + ol.dy;
  const gr = g.createLinearGradient(0, iy - h, 0, iy + h); gr.addColorStop(0, shade(iris, 0.55)); gr.addColorStop(0.55, iris); gr.addColorStop(1, mix(iris, "#ffffff", 0.45));
  ell(g, ix, iy - 1, w * 0.46 * ir, w * 0.46 * ir, null); g.fillStyle = gr; g.fill(); g.lineWidth = 1.6; g.strokeStyle = shade(iris, 0.4); g.stroke();
  if (ol.tipo === "coracao") coracao(g, ix, iy, 8, "#ff4a7a");
  else if (ol.tipo === "estrela") estrela(g, ix, iy, 9, "#fff2a0");
  else ell(g, ix, iy - 1, w * 0.2 * ir, w * 0.2 * ir, shade(iris, 0.25));
  ell(g, ix - 2, iy - 3, 1.8, 1.8, "#ffffff");
  g.fillStyle = "rgba(60,40,60,0.18)"; g.fillRect(cx - w, topo, 2 * w, 5); // sombra da pálpebra
  if (meio) { g.fillStyle = "#f0d0c0"; g.fillRect(cx - w - 2, topo - 2, 2 * w + 4, h * 0.95); }
  g.restore();
  // cílio de cima (grosso, curvo, com asa para fora) e de baixo
  const ct = meio ? topo + h * 0.9 : topo;
  linha(g, [[cx - w - 1, cy], [cx - w * 0.4, ct - 1], [cx + w * 0.4, ct - 1], [cx + w + 1, cy - 1]], fem ? 3.4 : 3);
  linha(g, [[cx - w * 0.6, ct - 6], [cx + w * 0.5, ct - 6]], 1.1, "rgba(80,50,50,0.45)"); // dobra da pálpebra
  if (fem) linha(g, [[cx + lado * (w - 1), cy - 1], [cx + lado * (w + 4), cy - 4]], 2.4);
  linha(g, [[cx - w * 0.4, cy + h + 1], [cx + w * 0.5, cy + h]], 1, "rgba(80,50,50,0.5)");
  if (ol.tipo === "choro") { g.fillStyle = "rgba(140,200,255,0.85)"; caminho(g, [[cx - 2, cy + h], [cx + 4, cy + h + 26], [cx - 4, cy + h + 34], [cx - 7, cy + h + 20]]); g.fill(); }
};
const sobrancelha = (g: G, cx: number, y: number, lado: -1 | 1, e: string, cor: string) => {
  let a = 0, dy = 0;
  if (e === "emburrado" || e === "annoyed" || e === "determined" || e === "stern") { a = 6; dy = 3; }
  if (e === "choro" || e === "cry" || e === "sad" || e === "worried" || e === "assustado" || e === "envergonhado" || e === "nervous") { a = -6; dy = -2; }
  if (e === "olhosGrandes" || e === "surprised" || e === "shock") dy = -6;
  linha(g, [[cx - lado * 12, y + dy + a * 0.6 * -1 * -1 + (lado < 0 ? a : 0) * 0], [cx, y + dy - 3 + (a > 0 ? a * 0.3 : -a * 0.2)], [cx + lado * 13, y + dy + 1 - a]], 3.6, cor);
};
const boca = (g: G, x: number, y: number, e: string, fala: number) => {
  if (fala > 0.08) { const h = 3 + fala * 9; forma(g, [[x - 7, y - 1], [x + 7, y - 1], [x + 5, y + h], [x - 5, y + h]], "#a8404a", { tinta: 2.2, sombra: null }); ell(g, x, y + h - 2, 4, 2, "#f07a80"); return; }
  switch (e) {
    case "feliz": case "laugh": case "grin": case "estrelas": case "apaixonado": case "love": case "smile":
      forma(g, [[x - 10, y - 2], [x + 10, y - 2], [x + 5, y + 8], [x - 5, y + 8]], "#b0404a", { tinta: 2.2, sombra: null }); ell(g, x, y + 5, 4.5, 2.2, "#f08088"); return;
    case "smile_closed": case "relief": case "envergonhado": case "blush": case "shy": case "piscadinha": linha(g, [[x - 8, y - 1], [x, y + 4], [x + 8, y - 1]], 2.4); return;
    case "gatinho": linha(g, [[x - 9, y], [x - 4, y + 4], [x, y], [x + 4, y + 4], [x + 9, y]], 2.2); return;
    case "olhosGrandes": case "surprised": case "shock": case "assustado": ell(g, x, y + 3, 4.5, 6, "#a8404a", 2.2); return;
    case "emburrado": case "annoyed": linha(g, [[x - 7, y + 3], [x, y - 1], [x + 7, y + 3]], 2.4); return;
    case "choro": case "cry": case "sad": case "worried": linha(g, [[x - 8, y + 4], [x, y], [x + 8, y + 4]], 2.4); return;
    case "tedio": case "sleepy": case "linha": linha(g, [[x - 6, y + 1], [x + 6, y + 1]], 2.2); return;
    default: linha(g, [[x - 6, y], [x, y + 2], [x + 6, y]], 2.2);
  }
};

// ---------------- cabelo ----------------
/** franja: mechas pontudas do lado esquerdo ao direito (y0 = linha da raiz, comp = comprimento) */
const franja = (cx: number, topo: number, larg: number, base: number, n: number, seed: number, reparte = 0): P[] => {
  const pts: P[] = [[cx + larg, base - 30], [cx + larg * 0.98, topo + 20]];
  pts.push([cx + larg * 0.7, topo - 6], [cx, topo - 18], [cx - larg * 0.7, topo - 6], [cx - larg * 0.98, topo + 20], [cx - larg, base - 30]);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = cx - larg + 2 * larg * t, k = Math.sin(seed * 9.1 + i * 2.7) * 0.5 + 0.5;
    const tip = base + (i % 2 ? -18 - k * 10 : k * 14 - 4) - (Math.abs(x - cx - reparte) < larg * 0.18 ? 16 : 0);
    pts.push([x + (i % 2 ? 0 : (t - 0.5) * 6), i === 0 || i === n ? base - 10 : tip]);
  }
  return pts;
};
const cabelo = (g: G, o: Outfit, cx: number, crown: number, chin: number, hw: number, fem: boolean, atras: boolean, vento: number, costas: boolean) => {
  const cor = o.hair ?? "#2a2220", hat = o.hat ?? "hair", sd = o.seed ?? 1;
  const longo = hat === "long" || (hat === "bruxa" && fem), rabo = hat === "rabo", bob = hat === "bob";
  if (atras) {
    if (longo || bob) { // massa de trás, com pontas e vento
      const fim = bob ? chin + 18 : chin + 210, v = vento * (bob ? 14 : 46);
      const pts: P[] = [[cx - hw - 6, crown + 40], [cx - hw - 14, chin], [cx - hw - 10 + v * 0.5, fim - 40], [cx - hw * 0.6 + v, fim], [cx - hw * 0.3 + v, fim - 22], [cx + v, fim + 6], [cx + hw * 0.35 + v, fim - 20], [cx + hw * 0.7 + v, fim + 2], [cx + hw + 12 + v * 0.5, fim - 40], [cx + hw + 14, chin], [cx + hw + 6, crown + 40], [cx, crown - 14]];
      forma(g, pts, shade(cor, 0.85), { desloc: 14 });
    }
    if (rabo) { const v = vento * 30, x0 = cx + hw * 0.5; forma(g, [[x0 - 14, crown + 30], [x0 + 26 + v * 0.3, crown + 50], [x0 + 36 + v, chin + 60], [x0 + 18 + v, chin + 110], [x0 + 8 + v * 0.6, chin + 40], [x0 - 6, crown + 60]], cor); }
    if (!costas) return;
  }
  if (costas) { // de costas: a cabeça é só cabelo
    forma(g, [[cx - hw - 4, crown + 50], [cx - hw * 0.8, crown + 2], [cx, crown - 14], [cx + hw * 0.8, crown + 2], [cx + hw + 4, crown + 50], [cx + hw - 2, chin - 6], [cx, chin + 4], [cx - hw + 2, chin - 6]], cor);
    for (let i = -2; i <= 2; i++) linha(g, [[cx + i * 14, crown + 10], [cx + i * 18, chin - 10]], 1.4, shade(cor, 0.65));
    return;
  }
  // frente: calota + franja em mechas + mechas laterais na frente das orelhas
  const curto = hat === "tufos" || hat === "hair" || hat === "espetado" || hat === "cap" || hat === "beanie";
  const base = crown + (fem ? 66 : 50), n = fem ? 7 : 6, rep = fem ? -22 : 10;
  const fr = franja(cx, crown - 6, hw + 10, base, n, sd, rep);
  forma(g, fr, cor, { desloc: 10 });
  // mechas laterais (sobre a bochecha)
  for (const l of [-1, 1] as const) {
    const x = cx + l * (hw + 2), comp = longo ? chin + 40 : bob ? chin + 6 : curto ? crown + 96 : chin - 6, v = vento * 10;
    forma(g, [[x - l * 18, crown + 40], [x + l * 4, crown + 54], [x + l * 2 + v, comp - 12], [x - l * 4 + v, comp], [x - l * 12 + v * 0.5, comp - 40], [x - l * 16, crown + 70]], cor, { desloc: 6 });
  }
  if (!fem || hat === "espetado") { // volume: 3 mechas largas caindo para o lado, nunca pontinhas
    const k = hat === "espetado" ? 1.5 : 1;
    for (const [dx, ang] of [[-0.55, -0.5], [0.1, 0.25], [0.6, 0.7]] as [number, number][]) {
      const x = cx + dx * hw, y = crown + 4;
      forma(g, [[x - 26, y + 22], [x - 14, y - 16 * k], [x + 20 * Math.sign(ang) + ang * 20, y - 10 * k], [x + 30 + ang * 14, y + 24], [x + 4, y + 10]], cor, { desloc: 5, tinta: 2.4 });
    }
  }
  // brilho do cabelo (arco claro em pedaços: "anel de anjo")
  g.save(); caminho(g, fr); g.clip();
  g.beginPath(); g.ellipse(cx - 6, crown + 30, hw * 0.72, 20, -0.08, Math.PI * 1.12, Math.PI * 1.62); g.lineWidth = 4; g.lineCap = "round"; g.strokeStyle = mix(cor, "#ffffff", 0.16); g.stroke();
  for (let i = 0; i < 4; i++) linha(g, [[cx - hw * 0.5 + i * hw * 0.34, crown + 4], [cx - hw * 0.6 + i * hw * 0.38, base - 18]], 1.3, shade(cor, 0.62));
  g.restore();
  // chapéus
  if (hat === "beanie" || hat === "cap") {
    const c = o.cap ?? "#3a5a8a"; forma(g, [[cx - hw - 8, crown + 40], [cx - hw * 0.8, crown - 8], [cx, crown - 26], [cx + hw * 0.8, crown - 8], [cx + hw + 8, crown + 40], [cx, crown + 34]], c);
    if (hat === "beanie") forma(g, [[cx - hw - 10, crown + 26], [cx + hw + 10, crown + 26], [cx + hw + 10, crown + 44], [cx - hw - 10, crown + 44]], shade(c, 0.85), { sombra: null });
    else forma(g, [[cx - hw - 4, crown + 36], [cx + hw + 40, crown + 40], [cx + hw + 36, crown + 50], [cx - hw, crown + 46]], shade(c, 0.8), { sombra: null });
  }
  if (hat === "bruxa") {
    const c = o.cap ?? "#2a2440"; ell(g, cx, crown + 22, hw * 1.9, 18, shade(c, 0.85), 3.2);
    forma(g, [[cx - hw * 0.8, crown + 20], [cx - hw * 0.35, crown - 60], [cx + 10, crown - 120], [cx + hw * 1.1, crown - 140], [cx + hw * 0.3, crown - 70], [cx + hw * 0.8, crown + 20]], c);
    forma(g, [[cx - hw * 0.82, crown + 4], [cx + hw * 0.82, crown + 4], [cx + hw * 0.8, crown + 18], [cx - hw * 0.8, crown + 18]], o.buttons ?? "#8a5ac8", { sombra: null });
  }
};

// ---------------- corpo ----------------
export const corpoAnime = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const g = p.g, fem = feminina(o), sd = o.seed ?? 1;
  const { phase = 0, expr = "neutral", mode: mode0 = "stand", look = 0, blink = false, back = false, idle, fala = 0, maos, sinal, sinalT = 1, pulo = 0, encolher = 0,
    vento = 0, neve = false, guardaChuva, assento = 0.55, headTilt = 0 } = opts;
  // sentar/agachar no corpo natural ficava estranho: o usuário pediu para tirar -> sempre em pé
  const mode: string = mode0 === "anda" || mode0 === "march" || mode0 === "stroll" ? mode0 : "stand";
  JIT = opts.boil !== undefined ? 0.9 : 0; JSEED = sd * 13 + (opts.boil ?? 0) * 7;
  const bl = typeof blink === "number" ? blink : blink ? 1 : 0;
  const skin = o.skin ?? (fem ? "#fbe3d2" : "#f6dcc8"), iris = o.olhos ?? (fem ? "#6a3a5a" : "#4a3428");
  HQ = o.build === "hq"; TK = HQ ? 1.55 : 1;
  const S = 975, Hc = HQ ? (fem ? 150 : 154) : fem ? 117 : 120; // altura da cabeça (~7,5 cabeças no total, como as referências)
  const t = idle ?? 0, resp = idle !== undefined ? Math.sin(t * 1.85 + sd) : 0;
  const anda = mode === "anda" || mode === "march" || mode === "stroll", two = Math.PI * 2, sw = anda ? Math.sin(two * phase) : 0;
  // alturas de pé (cada parte medida em cabeças)
  const pernaL = (HQ ? 2.5 : 3.5) * Hc, troncoL = (HQ ? 1.75 : 2.4) * Hc;
  let crotch = S - pernaL;
  const sentado = mode === "senta" || mode === "sit", chao = mode === "chao", agacha = mode === "agacha" || mode === "ajoelha";
  if (sentado) crotch = S - pernaL * assento * 0.86;
  if (chao) crotch = S - 0.32 * Hc;
  if (agacha) crotch = S - pernaL * (mode === "ajoelha" ? 0.5 : 0.42);
  crotch += anda ? -2 * Math.abs(Math.cos(two * phase)) : 0;
  const dy = -pulo * 0.5 * Hc;
  g.save(); g.translate(0, dy);
  const hipY = crotch - 0.36 * Hc, waistY = hipY - 0.55 * Hc, shY = crotch - troncoL + encolher * 0.1 * Hc - resp * 1.2;
  const neckBot = shY + 0.08 * Hc, chin = neckBot - 0.26 * Hc + encolher * 0.18 * Hc, crown = chin - Hc;
  const hk = HQ ? 0.62 : 1, cx = 300, sw0 = (fem ? 0.62 : 0.8) * Hc * hk, ww = (fem ? 0.4 : 0.55) * Hc * hk, hw0 = (fem ? 0.55 : 0.52) * Hc * hk, largo = o.hoodie || o.aberta || o.capa ? 1.12 : 1;
  const hwHead = (HQ ? 0.46 : 0.42) * Hc;
  // ---- capa e cabelo atrás ----
  if (o.capa) { const v = vento * 50, fim = sentado || chao || agacha ? S - 10 : S - 0.6 * Hc; forma(g, [[cx - sw0, shY + 4], [cx + sw0, shY + 4], [cx + sw0 * 1.6 + v, fim], [cx + v * 1.2, fim + 14], [cx - sw0 * 1.6 + v, fim]], o.capa, { desloc: 16 }); }
  g.save(); g.translate(cx, chin); g.rotate((headTilt * Math.PI) / 180); g.translate(-cx, -chin);
  cabelo(g, o, cx, crown, chin, hwHead, fem, true, vento, false);
  g.restore();
  if (o.hoodie) forma(g, [[cx - sw0 * 0.75, neckBot + 6], [cx - sw0 * 0.55, neckBot - 22], [cx + sw0 * 0.55, neckBot - 22], [cx + sw0 * 0.75, neckBot + 6]], shade(o.jacket, 0.82));
  if (o.mochila && back) {/* desenhada depois do tronco */}
  // ---- pernas ----
  const calca = o.saia ? (o.pants ?? "#2a2a30") : o.pants, perna = (l: -1 | 1) => {
    const hx = cx + l * 0.2 * Hc;
    let joelho: P, tornozelo: P;
    if (sentado) { joelho = [cx + l * 0.24 * Hc, crotch + 0.18 * Hc]; tornozelo = [cx + l * 0.26 * Hc, Math.min(S - 0.16 * Hc, crotch + 1.45 * Hc)]; }
    else if (chao) { joelho = [cx + l * 0.95 * Hc, S - 0.42 * Hc]; tornozelo = [cx - l * 0.22 * Hc, S - 0.1 * Hc]; }
    else if (agacha) { joelho = [cx + l * 0.42 * Hc, crotch - 0.55 * Hc]; tornozelo = [cx + l * 0.34 * Hc, S - 0.16 * Hc]; }
    else {
      const f = l === -1 ? sw : -sw, lev = anda ? Math.max(0, -f) * 0.1 * Hc : 0;
      joelho = [cx + l * (0.2 * Hc + (anda ? f * 4 : 2)), crotch + 1.45 * Hc - lev * 0.6];
      tornozelo = [cx + l * (0.2 * Hc + (anda ? f * 3 : 4)), S - 0.16 * Hc + (anda ? f * 5 : 0) - lev];
    }
    const wT = (HQ ? (o.saia ? 0.2 : fem ? 0.26 : 0.32) : o.saia ? 0.26 : fem ? 0.42 : 0.5) * Hc, wB = o.saia ? 0.62 : o.calca === "jeans" ? 0.8 : 0.92; // calça larga e reta
    if (chao) membro(g, [[hx, crotch - 6], joelho, tornozelo], wT * 1.05, wT * 0.7, calca);
    else membro(g, [[hx, crotch - 10], joelho, tornozelo], wT, wT * wB, calca);
    if (!o.saia && !chao) { // dobras: joelho e calça amontoando no tênis
      const [kx, ky] = joelho, [ax, ay] = tornozelo, d = shade(calca, 0.6);
      linha(g, [[kx - wT * 0.25, ky - 6], [kx, ky + 2], [kx + wT * 0.2, ky - 4]], 1.6, d);
      for (let i = 0; i < 2; i++) linha(g, [[ax - wT * 0.4, ay - 30 - i * 16], [ax - wT * 0.05, ay - 22 - i * 16], [ax + wT * 0.35, ay - 34 - i * 16]], 1.6, d);
    }
    if (o.calca === "barra" && !chao) forma(g, [[tornozelo[0] - wT * 0.42, tornozelo[1] - 14], [tornozelo[0] + wT * 0.42, tornozelo[1] - 14], [tornozelo[0] + wT * 0.4, tornozelo[1] - 2], [tornozelo[0] - wT * 0.4, tornozelo[1] - 2]], mix(o.pants, "#ffffff", 0.2), { tinta: 2.4, sombra: null });
    // sapato/tênis (de frente: bico arredondado, sola clara)
    const [fx, fy] = tornozelo, sx = chao ? -l : l, fyS = chao ? fy : fy + (HQ ? 0.1 : 0.13) * Hc, bota = o.boots;
    if (HQ) { g.save(); g.translate(fx, fy); g.scale(1.25, 1.25); g.translate(-fx, -fy); }
    forma(g, [[fx - 20, fy - 8], [fx + 20, fy - 8], [fx + 27 + sx * 8, fyS - 6], [fx + 22 + sx * 8, fyS + 6], [fx + sx * 8, fyS + 9], [fx - 22 + sx * 8, fyS + 6], [fx - 27 + sx * 8, fyS - 6]], bota, { tinta: 3, desloc: 5 });
    if (o.tenis) { linha(g, [[fx - 25 + sx * 8, fyS + 1], [fx + sx * 8, fyS + 8], [fx + 25 + sx * 8, fyS + 1]], 6, "#f4f2ee"); linha(g, [[fx - 10, fy + 2], [fx + 10, fy]], 3.4, o.tenis); linha(g, [[fx - 6, fy - 4], [fx + 6, fy - 4]], 1.6, shade(bota, 0.6)); }
    if (HQ) g.restore();
  };
  const ordem: (-1 | 1)[] = anda && sw > 0 ? [1, -1] : [-1, 1];
  for (const l of ordem) perna(l);
  // ---- braços que ficam do lado do corpo vão ATRÁS do tronco (o ombro fica dentro da roupa, sem "cano" solto) ----
  const atrasK = (k: string) => k === "" || k === "bolso";
  const mk0 = maos ?? "", kL0 = mk0 === "pazDupla" ? "paz" : mk0 === "acenar" || mk0 === "paz" ? "" : mk0, kR0 = mk0 === "pazDupla" ? "paz" : guardaChuva ? "guarda" : mk0;
  // ---- braços ----
  const mao = (x: number, y: number, r = 0.12 * Hc, rot = 0) => { const c = o.luvas ?? skin; ell(g, x, y, r * 0.9, r, c, 2.6, rot); linha(g, [[x - r * 0.5, y - r * 0.2], [x - r * 0.7, y + r * 0.3]], 1.6, shade(c, 0.7)); };
  const manga = (pts: P[]) => membro(g, pts, (fem ? 0.27 : 0.3) * Hc * (o.hoodie ? 1.12 : 1) * (HQ ? 0.62 : 1), 0.22 * Hc * (HQ ? 0.6 : 1), o.manga ?? o.jacket);
  const ombro = (l: number): P => [cx + l * sw0 * 0.86 * largo, shY + 0.2 * Hc];
  const solto = (l: -1 | 1, f: number) => { const s = ombro(l), e: P = [s[0] + l * 0.1 * Hc + f * 6, s[1] + 0.95 * Hc], w: P = [e[0] + l * 0.02 * Hc + f * 16, e[1] + 0.9 * Hc - Math.abs(f) * 6]; manga([s, e, w]); if (o.punho || o.hoodie) linha(g, [[w[0] - 12, w[1] - 4], [w[0] + 12, w[1] - 4]], 6, shade(o.manga ?? o.jacket, 0.78)); mao(w[0], w[1] + 0.08 * Hc); return w; };
  const pose = (l: -1 | 1, k0: string) => {
    const k = k0 || (anda || sentado || chao || agacha ? "" : "bolso"); // parado: mão no bolso (natural)
    const s = ombro(l);
    if (k === "bolso") { const e: P = [s[0] + l * 0.3 * Hc, s[1] + 0.95 * Hc], w: P = [cx + l * hw0 * 0.92, hipY + 0.42 * Hc]; manga([s, e, w]); return; }
    if (k === "cruzados") { const e: P = [s[0] + l * 0.06 * Hc, s[1] + 0.85 * Hc], w: P = [cx - l * 0.4 * Hc, s[1] + 0.7 * Hc]; manga([s, e, w]); mao(w[0], w[1], 0.1 * Hc); return; }
    if (k === "segurar" || k === "camera") { const e: P = [s[0] + l * 0.12 * Hc, s[1] + 0.9 * Hc], w: P = [cx + l * 0.14 * Hc, s[1] + 0.55 * Hc]; manga([s, e, w]); mao(w[0], w[1]); return; }
    if (k === "rosto") { const e: P = [s[0] + l * 0.2 * Hc, s[1] + 0.75 * Hc], w: P = [cx + l * 0.38 * Hc, chin - 0.12 * Hc]; manga([s, e, w]); mao(w[0], w[1]); return; }
    if (k === "acenar" || k === "paz") { const a = k === "acenar" ? Math.sin((idle ?? phase * 2) * 9) * 0.12 * Hc : 0, e: P = [s[0] + l * 0.42 * Hc, s[1] + 0.35 * Hc], w: P = [s[0] + l * 0.5 * Hc + a, s[1] - 0.45 * Hc]; manga([s, e, w]); if (k === "paz") { for (const dd of [-5, 5]) linha(g, [[w[0] + dd * 0.5, w[1] - 6], [w[0] + dd * 1.6, w[1] - 0.3 * Hc]], 7, skin), linha(g, [[w[0] + dd * 0.5, w[1] - 6], [w[0] + dd * 1.6, w[1] - 0.3 * Hc]], 7 - 4.6, skin); } mao(w[0], w[1], 0.13 * Hc); return; }
    if (k === "guarda") { const e: P = [s[0] + l * 0.2 * Hc, s[1] + 0.8 * Hc], w: P = [cx + l * 0.3 * Hc, s[1] + 0.5 * Hc]; manga([s, e, w]); mao(w[0], w[1]); return w; }
    solto(l, anda ? (l === -1 ? -sw : sw) : 0);
  };
  if (atrasK(kL0)) pose(-1, kL0);
  if (atrasK(kR0)) pose(1, kR0);
  // ---- tronco ----
  const T: P[] = [
    [cx - 0.16 * Hc, neckBot - 6], [cx - sw0 * 0.62, shY - 2], [cx - sw0 * largo, shY + 0.24 * Hc], [cx - sw0 * 0.95 * largo, shY + 0.55 * Hc],
    [cx - ww * largo * (o.hoodie ? 1.25 : 1), waistY], [cx - hw0 * largo, hipY + 0.2 * Hc], [cx - hw0 * largo * 1.02, hipY + 0.34 * Hc],
    [cx + hw0 * largo * 1.02, hipY + 0.34 * Hc], [cx + hw0 * largo, hipY + 0.2 * Hc], [cx + ww * largo * (o.hoodie ? 1.25 : 1), waistY],
    [cx + sw0 * 0.95 * largo, shY + 0.55 * Hc], [cx + sw0 * largo, shY + 0.24 * Hc], [cx + sw0 * 0.62, shY - 2], [cx + 0.16 * Hc, neckBot - 6],
  ];
  if (o.saia && !chao) { const v = sw * 8 + vento * 10, fim = sentado ? crotch + 0.3 * Hc : crotch + 0.55 * Hc; forma(g, [[cx - hw0 * 1.05, hipY], [cx + hw0 * 1.05, hipY], [cx + hw0 * 1.55 + v, fim], [cx + v, fim + 6], [cx - hw0 * 1.55 + v, fim]], o.saia, { desloc: 10 }); g.save(); caminho(g, [[cx - hw0 * 1.05, hipY], [cx + hw0 * 1.05, hipY], [cx + hw0 * 1.55 + v, fim], [cx - hw0 * 1.55 + v, fim]]); g.clip(); for (let i = -3; i <= 3; i++) linha(g, [[cx + i * hw0 * 0.3, hipY + 6], [cx + i * hw0 * 0.48 + v, fim]], 1.6, shade(o.saia, 0.66)); if (o.xadrez) for (let i = 0; i < 4; i++) linha(g, [[cx - 2 * hw0, hipY + 14 + i * 16], [cx + 2 * hw0, hipY + 14 + i * 16]], 2, mix(o.saia, o.xadrez, 0.5)); g.restore(); }
  // pescoço
  forma(g, [[cx - 0.13 * Hc, chin - 18], [cx + 0.13 * Hc, chin - 18], [cx + 0.14 * Hc, neckBot + 4], [cx - 0.14 * Hc, neckBot + 4]], skin, { tinta: 2.6, sombra: null });
  ell(g, cx, chin + 4, 0.15 * Hc, 9, shade(skin, 0.82));
  forma(g, T, o.jacket, { desloc: 14 });
  g.save(); caminho(g, T); g.clip();
  if (o.aberta) { forma(g, [[cx - 0.2 * Hc, neckBot - 4], [cx + 0.2 * Hc, neckBot - 4], [cx + 0.26 * Hc, hipY + 0.4 * Hc], [cx - 0.26 * Hc, hipY + 0.4 * Hc]], o.aberta, { tinta: 2.2, desloc: 6 }); }
  if (o.gravata) forma(g, [[cx - 7, neckBot + 2], [cx + 7, neckBot + 2], [cx + 11, waistY - 10], [cx, waistY + 4], [cx - 11, waistY - 10]], o.gravata, { tinta: 2, desloc: 4 });
  if (o.hoodie) { forma(g, [[cx - 0.36 * Hc, waistY + 0.12 * Hc], [cx + 0.36 * Hc, waistY + 0.12 * Hc], [cx + 0.46 * Hc, hipY + 0.24 * Hc], [cx - 0.46 * Hc, hipY + 0.24 * Hc]], shade(o.jacket, 0.9), { tinta: 2, sombra: null }); for (const l of [-1, 1]) linha(g, [[cx + l * 12, neckBot + 4], [cx + l * 14, neckBot + 0.5 * Hc]], 2.4, "#e8e8ec"); }
  if (o.estampa && !o.aberta) { const ey = shY + 0.62 * Hc, f = o.estampaForma ?? "onda"; if (f === "estrela") estrela(g, cx, ey, 16, o.estampa); else if (f === "coracao") coracao(g, cx, ey, 12, o.estampa); else if (f === "listras") for (let i = 0; i < 3; i++) linha(g, [[cx - 2 * Hc, ey - 14 + i * 14], [cx + 2 * Hc, ey - 14 + i * 14]], 5, o.estampa); else { const w: P[] = []; for (let i = 0; i <= 10; i++) w.push([cx - 30 + i * 6, ey + 5 * Math.sin(i * 1.1)]); linha(g, w, 3.4, o.estampa); } }
  if (o.colete) for (const l of [-1, 1]) forma(g, [[cx + l * 0.16 * Hc, neckBot], [cx + l * sw0 * 1.1, shY], [cx + l * hw0 * 1.1, hipY + 0.3 * Hc], [cx + l * 0.2 * Hc, hipY + 0.3 * Hc]], o.colete, { tinta: 2.4, desloc: 6 });
  if (o.cinturao || o.belt) forma(g, [[cx - 2 * Hc, hipY + 0.1 * Hc], [cx + 2 * Hc, hipY + 0.1 * Hc], [cx + 2 * Hc, hipY + 0.2 * Hc], [cx - 2 * Hc, hipY + 0.2 * Hc]], o.cinturao ?? o.belt!, { tinta: 2, sombra: null });
  if (o.mochila && !back) for (const l of [-1, 1]) linha(g, [[cx + l * sw0 * 0.62, shY - 2], [cx + l * sw0 * 0.7, waistY + 10]], 9, o.mochila);
  if (o.hoodie || o.punho) linha(g, [[cx - 2 * Hc, hipY + 0.3 * Hc], [cx + 2 * Hc, hipY + 0.3 * Hc]], 7, shade(o.jacket, 0.78));
  if (!o.hoodie && !o.aberta && !o.colete) for (let i = 0; i < 3; i++) ell(g, cx + 2, shY + 0.4 * Hc + i * 0.36 * Hc, 3.2, 3.2, o.buttons ?? shade(o.jacket, 0.7), 1.4);
  // dobras de roupa: duas linhas curtas na cintura e uma no ombro do lado da sombra
  linha(g, [[cx + ww * 0.6, waistY - 10], [cx + ww * 0.95, waistY + 14]], 1.8, shade(o.jacket, 0.55));
  linha(g, [[cx - ww * 0.5, waistY + 4], [cx - ww * 0.85, waistY + 20]], 1.6, shade(o.jacket, 0.62));
  if (o.rim) { g.globalAlpha = 0.7; linha(g, [[cx - sw0 * 0.8, shY + 2], [cx - sw0 * largo + 4, shY + 0.2 * Hc], [cx - sw0 * 0.92 * largo + 4, shY + 0.6 * Hc]], 4, o.rim); g.globalAlpha = 1; }
  g.restore();
  if (o.gola) { const f = o.golaForma ?? "redonda"; if (f === "camisa") for (const l of [-1, 1]) forma(g, [[cx, neckBot + 0.12 * Hc], [cx + l * 0.24 * Hc, neckBot - 8], [cx + l * 0.27 * Hc, neckBot + 0.1 * Hc]], o.gola, { tinta: 2.2, sombra: null }); else if (f === "v") forma(g, [[cx - 0.2 * Hc, neckBot - 4], [cx + 0.2 * Hc, neckBot - 4], [cx, neckBot + 0.22 * Hc]], o.gola, { tinta: 2, sombra: null }); else ell(g, cx, neckBot, 0.24 * Hc, 12, o.gola, 2.2, 0, 0, Math.PI); }
  if (o.ombreira) for (const l of [-1, 1]) ell(g, cx + l * sw0 * 0.95, shY + 10, 0.24 * Hc, 0.14 * Hc, o.ombreira, 2.6);
  if (o.cachecol) { forma(g, [[cx - 0.3 * Hc, neckBot - 22], [cx + 0.3 * Hc, neckBot - 22], [cx + 0.32 * Hc, neckBot + 10], [cx - 0.32 * Hc, neckBot + 10]], o.cachecol, { tinta: 2.6, desloc: 6 }); const v = vento * 26; forma(g, [[cx + 0.1 * Hc, neckBot], [cx + 0.26 * Hc, neckBot], [cx + 0.28 * Hc + v, neckBot + 0.75 * Hc], [cx + 0.1 * Hc + v, neckBot + 0.72 * Hc]], o.cachecol, { tinta: 2.4, desloc: 5 }); if (o.xadrez) for (let i = 0; i < 3; i++) linha(g, [[cx - 0.3 * Hc, neckBot - 14 + i * 9], [cx + 0.3 * Hc, neckBot - 14 + i * 9]], 1.6, o.xadrez); }
  if (o.headphones && !back) { // fone no pescoço (identidade do garoto)
    linha(g, [[cx - 0.32 * Hc, neckBot - 6], [cx, neckBot + 14], [cx + 0.32 * Hc, neckBot - 6]], 7, shade(o.headphones, 0.7));
    for (const l of [-1, 1]) { ell(g, cx + l * 0.3 * Hc, neckBot - 10, 13, 16, o.headphones, 2.8, l * 0.3); ell(g, cx + l * 0.3 * Hc - 3, neckBot - 14, 4, 5, mix(o.headphones, "#ffffff", 0.5)); }
  }
  if (o.mochila && back) forma(g, [[cx - sw0 * 0.75, shY + 10], [cx + sw0 * 0.75, shY + 10], [cx + sw0 * 0.8, waistY + 20], [cx - sw0 * 0.8, waistY + 20]], o.mochila);
  if (o.coldre) forma(g, [[cx + hw0 * 1.1, hipY + 6], [cx + hw0 * 1.4, hipY + 6], [cx + hw0 * 1.35, hipY + 0.6 * Hc], [cx + hw0 * 1.1, hipY + 0.6 * Hc]], o.coldre, { tinta: 2.4, sombra: null });
  const mk = mk0, kL = kL0, kR = kR0;
  if (!atrasK(kL)) pose(-1, kL);
  const wR = atrasK(kR) ? undefined : pose(1, kR);
  if (mk === "camera") forma(g, [[cx - 0.3 * Hc, shY + 0.38 * Hc], [cx + 0.3 * Hc, shY + 0.38 * Hc], [cx + 0.3 * Hc, shY + 0.66 * Hc], [cx - 0.3 * Hc, shY + 0.66 * Hc]], "#2a2a30", { tinta: 2.6, sombra: null });
  // ---- cabeça ----
  g.save(); g.translate(cx, chin); g.rotate((headTilt * Math.PI) / 180); g.translate(-cx, -chin);
  if (!back) {
    const hw = hwHead, face: P[] = [[cx - hw, crown + 0.5 * Hc], [cx - hw * 0.96, crown + 0.72 * Hc], [cx - hw * 0.5, crown + 0.93 * Hc], [cx, chin + 4], [cx + hw * 0.5, crown + 0.93 * Hc], [cx + hw * 0.96, crown + 0.72 * Hc], [cx + hw, crown + 0.5 * Hc], [cx + hw * 0.9, crown + 0.1 * Hc], [cx, crown - 4], [cx - hw * 0.9, crown + 0.1 * Hc]];
    for (const l of [-1, 1]) ell(g, cx + l * hw * 1.0, crown + 0.6 * Hc, 9, 14, skin, 2.6);
    forma(g, face, skin, { tinta: 3, desloc: 7, sombra: 0.9 });
    // sombra da franja na testa
    g.save(); caminho(g, face); g.clip(); g.translate(0, 9); caminho(g, franja(cx, crown - 6, hw + 10, crown + (fem ? 66 : 50), fem ? 7 : 6, sd, fem ? -22 : 10)); g.fillStyle = shade(skin, 0.86); g.fill(); g.restore();
    const ey = crown + 0.62 * Hc, ex = 0.2 * Hc + (fem ? 2 : 1);
    const [oe, od] = olhosDe(expr, look, bl);
    sobrancelha(g, cx - ex, ey - 0.2 * Hc, -1, expr, shade(o.hair ?? "#2a2220", 0.9)); sobrancelha(g, cx + ex, ey - 0.2 * Hc, 1, expr, shade(o.hair ?? "#2a2220", 0.9));
    olho(g, cx - ex, ey, -1, oe, fem, iris); olho(g, cx + ex, ey, 1, od, fem, iris);
    linha(g, [[cx + 4, crown + 0.66 * Hc], [cx + 6, crown + 0.77 * Hc], [cx + 2, crown + 0.8 * Hc]], 1.6, shade(skin, 0.62)); ell(g, cx - 2, crown + 0.8 * Hc, 1.6, 1, shade(skin, 0.55)); // nariz
    const corado = ["blush", "shy", "envergonhado", "apaixonado", "love", "feliz", "gatinho", "piscadinha"].includes(expr);
    if (corado) for (const l of [-1, 1]) { ell(g, cx + l * 0.27 * Hc, crown + 0.79 * Hc, 13, 6, "rgba(255,120,130,0.35)"); for (let i = 0; i < 3; i++) linha(g, [[cx + l * 0.27 * Hc - 8 + i * 6, crown + 0.77 * Hc], [cx + l * 0.27 * Hc - 11 + i * 6, crown + 0.82 * Hc]], 1.3, "rgba(220,80,100,0.6)"); }
    boca(g, cx + look * 2, crown + 0.89 * Hc, expr, fala);
    if (expr === "sweat" || expr === "nervous" || expr === "assustado") ell(g, cx + hw * 0.85, crown + 0.35 * Hc, 5, 8, "#a8d8ff", 1.6);
  }
  cabelo(g, o, cx, crown, chin, hwHead, fem, false, vento, back);
  if (o.hat === "capuz") { const c = o.cap ?? "#22222a"; forma(g, [[cx - hwHead - 18, chin + 10], [cx - hwHead - 20, crown + 30], [cx, crown - 26], [cx + hwHead + 20, crown + 30], [cx + hwHead + 18, chin + 10], [cx + hwHead * 0.8, chin - 10], [cx + hwHead * 0.9, crown + 30], [cx, crown + 8], [cx - hwHead * 0.9, crown + 30], [cx - hwHead * 0.8, chin - 10]], c); }
  if (neve) { ell(g, cx - 10, crown + 2, hwHead * 0.6, 8, "#f6f8ff", 2); for (const l of [-1, 1]) ell(g, cx + l * sw0 * 0.8, shY + 4, 22, 7, "#f6f8ff", 2); }
  g.restore();
  if (guardaChuva && wR) { linha(g, [[wR[0], wR[1] + 20], [wR[0], crown - 0.6 * Hc]], 5, "#3a3a40"); const R = 1.7 * Hc, yc = crown - 0.5 * Hc; forma(g, [[wR[0] - R, yc + 0.35 * Hc], [wR[0] - R * 0.6, yc - 0.4 * Hc], [wR[0], yc - 0.62 * Hc], [wR[0] + R * 0.6, yc - 0.4 * Hc], [wR[0] + R, yc + 0.35 * Hc], [wR[0], yc + 0.1 * Hc]], guardaChuva, { desloc: 18 }); }
  if (sinal) desenhaSinal(p, sinal, cx + 0.55 * Hc, crown - 0.15 * Hc, Hc / 110, sinalT);
  g.restore();
  if (opts.mascote) {
    const r = 0.24 * Hc, tt = idle ?? phase, rc = opts.pipo ?? "normal";
    if (opts.mascote === "cabeca") pintinho(p, cx + 0.1 * Hc, crown + dy - r * 0.6, r, tt, rc);
    else if (opts.mascote === "ombro") pintinho(p, cx + sw0 * 0.95, shY + dy - r * 0.7, r * 0.85, tt, rc);
    else pintinho(p, cx + 0.95 * Hc, S - r * 0.95, r, tt, rc);
  }
  JIT = 0;
};

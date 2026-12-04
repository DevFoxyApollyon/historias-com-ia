// Telas e objetos em close (referência: o chat com "visto por último", a tela bloqueada com chamada perdida,
// o app de passagem com "Lembrar depois", o ingresso C14, o mapa com a localização).
// Tudo desenhado em canvas 2D, no traço do canal (contorno escuro, cores chapadas), sem logo de app real.
// Uso num cast.ts: out.fx.push({ key: `chat|${n}`, cw: 360, ch: 720, draw: (p) => celular(p.g, chat({...}, n)), x, y, z, w: 0.36, h: 0.72 })
// A key tem que mudar quando o conteúdo muda (ex.: número de mensagens visíveis), senão o pool reaproveita o desenho antigo.
type G = CanvasRenderingContext2D;
export const INK = "#241726";
const FONT = "'Segoe UI', Inter, Arial, sans-serif";

/** moldura do celular 360 x 720 e o conteúdo desenhado na área da tela (x, y, w, h) */
export const celular = (g: G, tela: (g: G, x: number, y: number, w: number, h: number) => void, escuro = true) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(6, 6, 348, 708, 46); g.fill();
  g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
  g.save(); g.beginPath(); g.roundRect(24, 24, 312, 672, 32); g.clip();
  g.fillStyle = escuro ? "#101018" : "#f4f1ea"; g.fillRect(24, 24, 312, 672);
  tela(g, 24, 24, 312, 672);
  g.restore();
  g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(140, 30, 80, 20, 10); g.fill();
};

const txt = (g: G, s: string, x: number, y: number, size: number, cor: string, peso = 600, alinha: CanvasTextAlign = "left") => {
  g.font = `${peso} ${size}px ${FONT}`; g.fillStyle = cor; g.textAlign = alinha; g.textBaseline = "alphabetic"; g.fillText(s, x, y);
};
/** quebra o texto em linhas que cabem em w */
const linhas = (g: G, s: string, w: number, size: number, peso = 500) => {
  g.font = `${peso} ${size}px ${FONT}`;
  const out: string[] = []; let cur = "";
  for (const p of s.split(" ")) { const t = cur ? `${cur} ${p}` : p; if (g.measureText(t).width > w && cur) { out.push(cur); cur = p; } else cur = t; }
  if (cur) out.push(cur);
  return out;
};
const avatar = (g: G, x: number, y: number, r: number, cor: string) => {
  g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = "#fff6ea"; g.beginPath(); g.arc(x, y + r * 0.2, r * 0.55, 0, 7); g.fill();
};

// ---------------- conteúdos ----------------
export type Msg = { de: "eu" | "outro"; txt: string; hora?: string };
/** conversa: cabeçalho com nome + status ("online", "visto por último às 22:58"), balões. n = quantas mensagens já apareceram */
export const chat = (d: { nome: string; status: string; msgs: Msg[]; hora?: string; cor?: string }, n = d.msgs.length) =>
  (g: G, x: number, y: number, w: number, h: number) => {
    g.fillStyle = "#f4f1ea"; g.fillRect(x, y, w, h);
    g.fillStyle = "#1c1c24"; g.fillRect(x, y, w, 40); txt(g, d.hora ?? "23:41", x + 18, y + 28, 18, "#fff", 700);
    g.fillStyle = "#ffffff"; g.fillRect(x, y + 40, w, 78); g.fillStyle = "#e2ddd2"; g.fillRect(x, y + 117, w, 2);
    avatar(g, x + 40, y + 79, 20, d.cor ?? "#e08a3c");
    txt(g, d.nome, x + 72, y + 74, 22, "#1a1a22", 800); txt(g, d.status, x + 72, y + 98, 15, "#8a8a92", 500);
    let cy = y + 140;
    for (const m of d.msgs.slice(0, n)) {
      const ls = linhas(g, m.txt, w * 0.6, 19), bw = Math.min(w * 0.72, Math.max(...ls.map((l) => g.measureText(l).width)) + 34), bh = ls.length * 25 + 30;
      const eu = m.de === "eu", bx = eu ? x + w - bw - 14 : x + 14;
      g.fillStyle = eu ? "#2f7de1" : "#ffffff"; g.beginPath(); g.roundRect(bx, cy, bw, bh, 16); g.fill();
      g.strokeStyle = "#d8d2c6"; g.lineWidth = eu ? 0 : 2; if (!eu) g.stroke();
      ls.forEach((l, i) => txt(g, l, bx + 16, cy + 28 + i * 25, 19, eu ? "#ffffff" : "#1a1a22", 500));
      if (m.hora) txt(g, m.hora + (eu ? " ✓✓" : ""), bx + bw - 10, cy + bh - 6, 11, eu ? "#d8e8ff" : "#9a9aa2", 500, "right");
      cy += bh + 12;
    }
    g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(x + 12, y + h - 58, w - 24, 44, 22); g.fill();
    txt(g, "Mensagem", x + 32, y + h - 29, 17, "#a8a8b0", 500);
  };

/** tela bloqueada: hora grande, data e notificações (ex.: "Chamada perdida (2)") */
export const bloqueio = (d: { hora: string; data: string; notifs: { titulo: string; sub: string; cor?: string }[]; fundo?: [string, string] }) =>
  (g: G, x: number, y: number, w: number, h: number) => {
    const f = d.fundo ?? ["#4a2a8a", "#141030"], gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, f[0]); gr.addColorStop(1, f[1]); g.fillStyle = gr; g.fillRect(x, y, w, h);
    txt(g, d.hora, x + w / 2, y + 170, 84, "#ffffff", 300, "center");
    txt(g, d.data, x + w / 2, y + 206, 18, "#e6e0ff", 600, "center");
    d.notifs.forEach((n, i) => {
      const ny = y + 250 + i * 92;
      g.fillStyle = "rgba(255,255,255,0.92)"; g.beginPath(); g.roundRect(x + 14, ny, w - 28, 78, 18); g.fill();
      g.fillStyle = n.cor ?? "#e0364a"; g.beginPath(); g.arc(x + 46, ny + 39, 16, 0, 7); g.fill();
      g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 38, ny + 47); g.lineTo(x + 54, ny + 31); g.stroke();
      txt(g, n.titulo, x + 74, ny + 34, 18, "#1a1a22", 800); txt(g, n.sub, x + 74, ny + 58, 15, "#6a6a72", 500);
    });
  };

/** mapa com pino e rótulo (a "localização" mandada sem mensagem) */
export const mapa = (d: { rotulo: string; hora?: string }) => (g: G, x: number, y: number, w: number, h: number) => {
  g.fillStyle = "#e8eef0"; g.fillRect(x, y, w, h);
  g.fillStyle = "#cfe3c4"; g.fillRect(x + 20, y + 120, 120, 160); g.fillRect(x + 190, y + 420, 110, 140);
  g.fillStyle = "#a8d4f0"; g.beginPath(); g.ellipse(x + 240, y + 200, 70, 50, 0.3, 0, 7); g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 18; g.lineCap = "round";
  g.beginPath(); g.moveTo(x - 10, y + 360); g.lineTo(x + w + 10, y + 300); g.stroke();
  g.beginPath(); g.moveTo(x + 160, y); g.lineTo(x + 130, y + h); g.stroke();
  g.strokeStyle = "#2f7de1"; g.lineWidth = 7; g.setLineDash([2, 12]);
  g.beginPath(); g.moveTo(x + 40, y + h - 60); g.quadraticCurveTo(x + 80, y + 380, x + 156, y + 330); g.stroke(); g.setLineDash([]);
  const px = x + 156, py = y + 330;
  g.fillStyle = "#e0364a"; g.beginPath(); g.arc(px, py - 40, 24, Math.PI, 0); g.lineTo(px, py); g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(px, py - 40, 9, 0, 7); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(x + 16, y + h - 120, w - 32, 70, 16); g.fill();
  txt(g, d.rotulo, x + 32, y + h - 90, 19, "#1a1a22", 800); txt(g, d.hora ?? "02:00", x + 32, y + h - 64, 15, "#8a8a92", 500);
};

/** app de passagem genérico: trecho, preço e o aviso "Lembrar depois?" (aviso = true) */
export const passagem = (d: { de: string; para: string; preco: string; aviso?: boolean }) => (g: G, x: number, y: number, w: number, h: number) => {
  g.fillStyle = "#1e3a66"; g.fillRect(x, y, w, 220);
  txt(g, `${d.de}  ✈  ${d.para}`, x + w / 2, y + 140, 38, "#ffffff", 800, "center");
  g.fillStyle = "#f4f1ea"; g.fillRect(x, y + 220, w, h - 220);
  txt(g, d.preco, x + w / 2, y + 330, 40, "#1a1a22", 800, "center");
  txt(g, "restam 2 assentos neste preço", x + w / 2, y + 362, 14, "#8a8a92", 500, "center");
  g.fillStyle = "#3aa65a"; g.beginPath(); g.roundRect(x + 40, y + 560, w - 80, 56, 28); g.fill();
  txt(g, "COMPRAR", x + w / 2, y + 596, 22, "#ffffff", 800, "center");
  if (d.aviso) {
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x, y, w, h);
    g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(x + 30, y + 250, w - 60, 170, 20); g.fill();
    txt(g, "Lembrar depois?", x + w / 2, y + 296, 22, "#1a1a22", 800, "center");
    txt(g, "Vamos te avisar na semana que vem.", x + w / 2, y + 326, 14, "#6a6a72", 500, "center");
    g.fillStyle = "#2f7de1"; g.beginPath(); g.roundRect(x + 56, y + 350, w - 112, 46, 23); g.fill();
    txt(g, "✓ Lembrar depois", x + w / 2, y + 380, 18, "#ffffff", 800, "center");
  }
};

/** player de música (a música entrando na história pelo celular) */
export const tocando = (d: { titulo: string; artista: string; progresso: number; cor?: string }) => (g: G, x: number, y: number, w: number, h: number) => {
  const c = d.cor ?? "#e0723a", gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, "#3a3a40"); gr.addColorStop(1, "#18181c"); g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = c; g.beginPath(); g.roundRect(x + 36, y + 90, w - 72, w - 72, 22); g.fill();
  g.fillStyle = "rgba(255,255,255,0.85)"; g.beginPath(); g.arc(x + w / 2, y + 90 + (w - 72) / 2, 40, 0, 7); g.fill();
  txt(g, d.titulo, x + 36, y + w + 70, 26, "#ffffff", 800); txt(g, d.artista, x + 36, y + w + 100, 18, "#c8c8d0", 500);
  const by = y + w + 150, bw = w - 72;
  g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 36, by, bw, 6);
  g.fillStyle = c; g.fillRect(x + 36, by, bw * d.progresso, 6);
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + 36 + bw * d.progresso, by + 3, 11, 0, 7); g.fill();
};

/** ingresso em close, canvas 512 x 256: código grande (ex.: "C14"), título e linhas pequenas */
export const ingresso = (d: { codigo: string; titulo: string; linhas: string[]; destaque?: string; cor?: string }) => (g: G) => {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const c = d.cor ?? "#c8303c";
  g.fillStyle = "#fbf6ea"; g.beginPath(); g.roundRect(8, 8, 496, 240, 14); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
  g.fillStyle = c; g.beginPath(); g.roundRect(8, 8, 150, 240, [14, 0, 0, 14]); g.fill(); g.stroke();
  g.setLineDash([8, 8]); g.strokeStyle = "#b8b0a0"; g.lineWidth = 3; g.beginPath(); g.moveTo(158, 20); g.lineTo(158, 236); g.stroke(); g.setLineDash([]);
  txt(g, d.codigo, 83, 140, 54, "#ffffff", 900, "center");
  txt(g, d.titulo, 182, 66, 28, "#1a1a22", 800);
  d.linhas.forEach((l, i) => txt(g, l, 182, 102 + i * 28, 18, "#5a5a62", 600));
  if (d.destaque) txt(g, d.destaque, 182, 218, 24, c, 900);
};

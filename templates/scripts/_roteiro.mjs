// Ajudantes do texto.mjs: acham roteiro, palavras.json e texto da narração e cortam as legendas. Rodar os scripts de dentro de templates/.
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.resolve("..");
/** roteiros/<tipo>/<pasta>.md (tipo = musica | games) */
export const roteiroDe = (pasta) => {
  for (const tipo of fs.readdirSync(path.join(RAIZ, "roteiros"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
    const f = path.join(RAIZ, "roteiros", tipo, `${pasta}.md`);
    if (fs.existsSync(f)) return { arquivo: f, tipo, md: fs.readFileSync(f, "utf8") };
  }
  return null;
};
/** audio/<tipo>/<pasta>/palavras.json: [[ini, fim, "palavra"], ...] (tempo da narração) */
export const palavrasDe = (pasta) => {
  for (const tipo of ["musica", "games", "terror"]) {
    const f = path.join(RAIZ, "audio", tipo, pasta, "palavras.json");
    if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8"));
  }
  return null;
};
/** primeiro bloco de código depois de "## <titulo>" */
export const blocoDo = (md, titulo) => {
  const L = md.split(/\r?\n/), i = L.findIndex((l) => new RegExp(`^##\\s*${titulo}`, "i").test(l));
  if (i < 0) return "";
  const a = L.findIndex((l, k) => k > i && l.startsWith("```")), b = L.findIndex((l, k) => k > a && l.startsWith("```"));
  return a < 0 ? "" : L.slice(a + 1, b < 0 ? undefined : b).join("\n").trim();
};
/** linhas da tabela de "## Cenas" como objetos (chaves = cabeçalho em minúsculas) */
export const tabelaCenas = (md) => {
  const L = md.split(/\r?\n/), i = L.findIndex((l) => /^##\s*Cenas/i.test(l));
  if (i < 0) return [];
  const linhas = [];
  for (let k = i + 1; k < L.length && !/^##\s/.test(L[k]); k++) if (L[k].trim().startsWith("|")) linhas.push(L[k]);
  const cel = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((x) => x.trim());
  const cab = cel(linhas[0] ?? "").map((x) => x.toLowerCase());
  return linhas.slice(2).map(cel).map((c) => Object.fromEntries(cab.map((h, j) => [h, c[j] ?? ""])));
};
/** palavra sem pontuação nem acento, minúscula (para alinhar o texto com o palavras.json) */
export const norm = (w) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

/** alinha as palavras do texto com as do palavras.json (que pode ter erro de transcrição): tempo de início de cada palavra do texto */
export const alinha = (textoPalavras, pal) => {
  const A = textoPalavras.map(norm), B = pal.map((p) => norm(p[2])), n = A.length, m = B.length;
  const D = Array.from({ length: n + 1 }, (_, i) => new Int32Array(m + 1).map((_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
  const ini = new Array(n).fill(null);
  for (let i = n, j = m; i > 0 && j > 0;) {
    if (D[i][j] === D[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)) { ini[i - 1] = pal[j - 1][0]; i--; j--; }
    else if (D[i][j] === D[i - 1][j] + 1) i--; else j--;
  }
  // palavra sem par: herda o tempo da anterior (ou da próxima)
  for (let i = 0; i < n; i++) if (ini[i] === null) ini[i] = i ? ini[i - 1] : ini.find((x) => x !== null) ?? 0;
  return ini;
};

/** palavras que não fecham uma legenda (a quebra vai para depois delas) */
const LIGA = new Set("a o e as os de da do das dos em no na nos nas um uma que se pra por com ao à mas nem the of to and".split(" "));
/** legendas curtas (2-6 palavras, quebra em . ! ? , ; :) com o tempo de início na narração */
export const legendas = (texto, pal, max = 6) => {
  const palavras = texto.split(/\s+/).filter(Boolean), ini = alinha(palavras, pal), out = [];
  const pausa = (w) => /[.!?…,;:]["”']?$/.test(w);
  // quantas palavras faltam até a próxima pontuação (para não deixar 1-2 palavras sozinhas numa legenda)
  const ate = palavras.map((_, i) => { let k = i + 1; while (k < palavras.length && !pausa(palavras[k])) k++; return Math.min(k, palavras.length - 1) - i; });
  let atual = [], t0 = 0;
  palavras.forEach((w, i) => {
    if (!atual.length) t0 = ini[i];
    atual.push(w);
    const fimFrase = /[.!?…]["”']?$/.test(w), virgula = /[,;:]$/.test(w), resto = palavras.length - i - 1;
    if (fimFrase || (virgula && atual.length >= 2 && (ate[i] >= 3 || atual.length + ate[i] > 8)) || (atual.length >= max && resto >= 2 && ate[i] >= 3 && !LIGA.has(norm(w)))) { out.push([t0, atual.join(" ")]); atual = []; }
  });
  if (atual.length) out.push([t0, atual.join(" ")]);
  return out;
};

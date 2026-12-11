// Ajudantes dos scripts do molde (conferir, texto, cenas, catálogo): carrega comum/Historia.tsx (e um vídeo) no node,
// acha roteiro, palavras.json e o texto da narração. Rodar os scripts de dentro de templates/.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

/** arquivo do vídeo <Nome>.tsx em qualquer pasta de src/videos */
export const arquivoDoVideo = (Nome) => fs.readdirSync("src/videos").map((d) => `src/videos/${d}/${Nome}.tsx`).find((f) => fs.existsSync(f));

/** empacota o molde (+ o vídeo, se der o Nome) e importa no node. Devolve o módulo do molde (HISTORIAS, montaCenario...) */
export const carregaMolde = async (Nome) => {
  const tmp = fs.mkdtempSync(path.join("node_modules", ".molde-")); // dentro de templates/ para achar os pacotes
  process.on("exit", () => fs.rmSync(tmp, { recursive: true, force: true }));
  const entrada = path.join(tmp, "entrada.ts"), saida = path.join(tmp, "bundle.mjs");
  const molde = path.resolve("src/videos/comum/Historia.tsx").replace(/\\/g, "/");
  const achado = Nome && arquivoDoVideo(Nome);
  if (Nome && !achado) throw new Error(`não achei src/videos/*/${Nome}.tsx`);
  const video = achado && path.resolve(achado).replace(/\\/g, "/");
  fs.writeFileSync(entrada, `export * from "${molde}";\n${video ? `import "${video}";\n` : ""}`);
  await build({ entryPoints: [entrada], bundle: true, platform: "node", format: "esm", outfile: saida, jsx: "automatic",
    packages: "external", logLevel: "error", loader: { ".png": "empty", ".jpg": "empty", ".css": "empty" } });
  // os cenários pintam texturas num canvas: no node um canvas de mentira basta (só a geometria interessa)
  const nada = new Proxy(function () {}, { get: (_o, k) => (k === Symbol.toPrimitive ? () => 0 : k === "length" ? 0 : nada), apply: () => nada, set: () => true, construct: () => nada });
  const canvasFalso = () => ({ width: 256, height: 256, style: {}, getContext: () => nada, toDataURL: () => "", addEventListener() {} });
  globalThis.document ??= { createElement: canvasFalso, createElementNS: canvasFalso };
  return import(pathToFileURL(saida).href);
};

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
  for (const tipo of ["musica", "games"]) {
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

/** valores das uniões de tipo do toon.ts (Expr, Maos, Sinal, Modo), lidos do código (sempre atualizados) */
export const tiposDoToon = () => {
  const src = fs.readFileSync("src/videos/comum/toon.ts", "utf8"), out = {};
  for (const nome of ["Expr", "Maos", "Sinal", "Modo"]) {
    const m = src.match(new RegExp(`export type ${nome} =([^;]+);`));
    out[nome] = m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
  }
  return out;
};

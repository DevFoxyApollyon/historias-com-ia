// Rascunho das cenas do molde a partir da tabela "## Cenas" do roteiro (usado pelo novo-video.mjs).
// Converte cada linha em dados: cenário, etiqueta, quem está, expressões e mãos (nomes entre crases), plano -> câmera,
// transição, banner ("BANNER desce (Faixa · Artista · Álbum (ano))"), refrão ("narração para") e efeitos.
// Os tempos da tabela são planejados: viram tempo da narração (escala pela duração real e encaixe no começo de
// legenda mais perto). Tudo sai marcado com "// conferir" onde é chute; o conferir.mjs checa o resto.
import { tabelaCenas, blocoDo, legendas, tiposDoToon, norm } from "./_molde.mjs";

const col = (row, prefixo) => row[Object.keys(row).find((k) => k.startsWith(prefixo)) ?? ""] ?? "";
const PREF_LUGAR = ["centro", "meio", "chao", "caminho", "pista", "beira", "palco", "calcada"];
const CAM = {
  close: '{ dist: 2.3, fov: 38, alvoH: 1.0 }', rosto: '{ dist: 2.3, fov: 38, alvoH: 1.0 }', detalhe: '{ dist: 2.3, fov: 38, alvoH: 1.0 }',
  ombro: '{ dist: 2.8, lado: 0.5, fov: 40 }', meio: '{ dist: 3.2, fov: 40 }', pernas: '{ dist: 2.6, h: 0.45, alvoH: 0.5 }',
  baixo: '{ dist: 2.6, h: 0.45, alvoH: 0.5 }', aberto: '{ dist: 5, h: 1.3, fov: 46 }',
};
const IMPACTO = ["olhosGrandes", "assustado", "shock", "surprised", "estrelas", "berreiro"];
const FUNDO = { berreiro: "nuvem", chorando: "nuvem", annoyed: "raio", emburrado: "raio", apaixonado: "coracao", love: "coracao", pensativo: "?", assustado: "!" };

export const cenasDoRoteiro = (md, { games, pal, M }) => {
  const linhas = tabelaCenas(md).filter((r) => col(r, "tempo"));
  if (!linhas.length) return null;
  const { Expr, Maos } = tiposDoToon(), nomes = new Set(M.NOMES_CENARIOS);
  const tempo = (r) => col(r, "tempo").split(/[-–]/).map((x) => parseFloat(x.replace(",", ".")));
  const ehRefrao = (r) => /narra[çc][ãa]o para|m[úu]sica sobe|refr[ãa]o/i.test(col(r, "legenda") + col(r, "o que"));
  const iRef = linhas.findIndex(ehRefrao);
  // tempos: a "legenda" de cada linha é casada com a frase da narração mais parecida (palavras em comum, em ordem);
  // sem palavras.json (ou sem par), o tempo planejado é escalado pela duração real
  const fimPlan = iRef >= 0 ? tempo(linhas[iRef])[0] : tempo(linhas.at(-1))[1];
  const pausaPlan = iRef >= 0 ? tempo(linhas[iRef])[1] - tempo(linhas[iRef])[0] : 0;
  const fimReal = pal?.length ? pal.at(-1)[1] : fimPlan + (tempo(linhas.at(-1))[1] - fimPlan - pausaPlan);
  const k = fimReal / (tempo(linhas.at(-1))[1] - pausaPlan);
  const subs = pal?.length ? legendas(blocoDo(md, "Texto da narra"), pal) : [];
  const chave = (t) => new Set(t.split(/\s+/).map(norm).filter((w) => w.length >= 3));
  let ultimo = 0;
  const casa = (r, tp) => {
    const alvo = chave(col(r, "legenda"));
    let melhor = -1, nota = 0;
    for (let j = ultimo; j < subs.length; j++) {
      const perto = chave(subs[j][1] + " " + (subs[j + 1]?.[1] ?? ""));
      const n = [...alvo].filter((w) => perto.has(w)).length / Math.max(1, alvo.size);
      if (n > nota + 0.05) { nota = n; melhor = j; }
    }
    if (melhor >= 0 && nota >= 0.25) { ultimo = melhor + 1; return subs[melhor][0]; }
    return Math.round((iRef >= 0 && tp >= fimPlan ? tp - pausaPlan : tp) * k * 10) / 10; // conferir
  };
  const narrs = linhas.map((r, i) => (i === iRef ? null : casa(r, tempo(r)[0])));
  narrs[0] = 0;
  const split = iRef >= 0 ? (narrs[iRef + 1] ?? fimReal) : undefined;
  let banner = null;
  const cenas = [], impactos = [], fundos = [];
  let anterior = null;
  linhas.forEach((r, i) => {
    const [p0, p1] = tempo(r), acao = col(r, "o que"), plano = col(r, "plano").toLowerCase();
    const cen = col(r, "cen").split("/")[0].trim().replace(/`/g, "");
    const nome = nomes.has(cen) ? cen : [...nomes][0];
    const lug = Object.keys(M.montaCenario(nome).lugares), lugar = PREF_LUGAR.find((x) => lug.includes(x)) ?? lug[0];
    const a = i === iRef ? '"refrao"' : String(narrs[i]), dNarr = Math.max(1, (p1 - p0) * k);
    const etq = col(r, "etiqueta").replace(/\(sem etiqueta\)|—|-/gi, "").trim();
    // quem e expressões: "(`a` → `b` / `c`)" = ator 1 a→b, ator 2 c
    const grupo = (acao.match(/\(([^()]*`[^()]*)\)\s*$/) ?? acao.match(/\(([^()]*`[^()]*)\)/))?.[1] ?? "";
    const lados = grupo.split(/\s\/\s/);
    const dois = lados.length > 1 || /\bos dois\b|\bo casal\b|um pro outro|frente a frente/i.test(acao);
    const toks = (s) => [...s.matchAll(/`([^`]+)`/g)].map((x) => x[1]);
    const exprs = (s) => toks(s).filter((x) => Expr.includes(x));
    const maos = toks(acao).filter((x) => Maos.includes(x));
    const anda = /andando|anda |caminha/i.test(plano + " " + acao);
    const chaves = (lista) => !lista.length ? '"neutral"' : lista.length === 1 ? `"${lista[0]}"` :
      `[${lista.map((e, j) => `[${Math.round((j * dNarr) / lista.length * 10) / 10}, "${e}"]`).join(", ")}]`;
    const ator = (j) => {
      const ex = exprs(lados[j] ?? (j ? "" : acao)), quem = j ? (games ? "GAROTO /* trocar pelo 2º personagem */" : "GAROTA") : "GAROTO";
      const partes = [`quem: ${quem}`, `seed: ${j ? 5 : 3}`, `lugar: "${lugar}"`];
      if (dois) partes.push(`dx: ${j ? 0.45 : -0.45}`, `facing: ${j ? -1 : 1}`);
      partes.push(`expr: ${chaves(ex)}`);
      if (!j && maos.length) partes.push(`maos: "${maos[0]}"`);
      if (!j && maos.includes("orelha")) partes.push("ouvindo: 92");
      if (!j && anda) partes.push(`dz: -2.5, anda: { vel: 0.55, dir: "vem" }`);
      ex.forEach((e) => { if (IMPACTO.includes(e) && impactos.length < 3 && a !== '"refrao"') impactos.push(Number(a)); if (FUNDO[e] && !fundos.length && a !== '"refrao"') fundos.push({ de: Number(a) + 0.5, simbolo: FUNDO[e] }); });
      return `{ ${partes.join(", ")} }`;
    };
    const elenco = [ator(0), ...(dois ? [ator(1)] : [])];
    const tipoPlano = Object.keys(CAM).find((p) => plano.startsWith(p)) ?? "meio";
    const cam = anda ? '{ segue: 0, dist: 3.4, lado: 0.25, h: 1.3, alvoH: 0.9, fov: 42 }' : CAM[tipoPlano].replace("{ ", `{ mira: "${lugar}", `);
    const tAnt = anterior ? col(anterior, "transi").toLowerCase() : "";
    let trans = /pincel/.test(tAnt) ? "pincel" : /folha/.test(tAnt) ? "folha" : "";
    if (i > 0 && !trans && cenas.at(-1).nome !== nome) trans = "pincel";
    const b = acao.match(/BANNER[^(]*\(([^)]*\([^)]*\)[^)]*|[^)]*)\)/);
    if (b && !banner) { const [titulo, subtitulo, detalhe] = b[1].split("·").map((x) => x.trim()); banner = { t: a === '"refrao"' ? 0 : Number(a), titulo, subtitulo, detalhe }; }
    cenas.push({ nome, src: `    { // ${i + 1}. ${acao.replace(/\s+/g, " ").slice(0, 110)}\n      a: ${a}, nome: "${nome}"${etq ? `, etiqueta: "${etq.replace(/"/g, "'")}"` : ""}${trans ? `, trans: "${trans}"` : ""},${tipoPlano === "detalhe" ? " // detalhe: desenhar o close no por_cima" : ""}\n      elenco: [${elenco.join(",\n               ")}],\n      cam: ${cam} },` });
    anterior = r;
  });
  const pausa = iRef >= 0 ? Math.round(pausaPlan * 10) / 10 : undefined;
  return { cenas: cenas.map((c) => c.src).join("\n"), split, pausa, fim: Math.round(fimReal * 100) / 100, banner,
    efeitos: { impactos: [...new Set(impactos)].slice(0, 3), fundos: fundos.map((f) => ({ ...f, ate: f.de + 1.5 })) } };
};

// Gera o catálogo curto do kit, para não abrir toon.ts (1.500 linhas) e os kit*.ts só para lembrar nomes:
//   ../docs/api.md       expressões, mãos, sinais, modos, campos do FrontOpts/Outfit, personagens, funções de animação,
//                        efeitos, cartões e a forma curta do molde (AtorSimples, CamSimples, CenaSimples)
//   ../docs/cenarios.md  cada cenário com a descrição, os lugares (x, y, z) e as câmeras
// Uso (em templates/):  node scripts/catalogo.mjs   (rodar de novo quando o kit mudar)
import fs from "node:fs";
import path from "node:path";
import { carregaMolde, tiposDoToon } from "./_molde.mjs";

const C = "src/videos/comum/", ler = (f) => fs.readFileSync(C + f, "utf8");
const umaLinha = (s) => s.replace(/\/\*\*|\*\/|^\s*\*\s?/gm, "").replace(/\s+/g, " ").trim();

/** campos de `export type Nome = { ... }` com o comentário de documentação de cada um */
const campos = (src, nome) => {
  const i = src.indexOf(`export type ${nome} = {`);
  if (i < 0) return [];
  let d = 0, j = src.indexOf("{", i);
  const ini = j;
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  const corpo = src.slice(ini + 1, j), out = [];
  // divide o corpo em declarações de nível 0 (separadas por ; ou fim de linha), guardando o comentário de cada uma
  let doc = "", atual = "", prof = 0, emDoc = false, buf = "";
  const fecha = () => {
    const m = atual.trim().match(/^(\w+)\??:\s*([\s\S]+)$/);
    if (m) { out.push({ nome: m[1], tipo: m[2].replace(/\s+/g, " ").trim(), doc: doc.trim() }); doc = ""; }
    atual = "";
  };
  for (let k = 0; k < corpo.length; k++) {
    const ch = corpo[k];
    if (emDoc) { buf += ch; if (corpo.startsWith("*/", k)) { emDoc = false; k++; doc = umaLinha(buf + "/"); buf = ""; } continue; }
    if (prof === 0 && corpo.startsWith("/**", k)) { emDoc = true; buf = "/*"; k++; continue; }
    if (prof === 0 && corpo.startsWith("//", k)) { while (k < corpo.length && corpo[k] !== "\n") k++; continue; }
    if ("{([<".includes(ch)) prof++;
    if ("})]>".includes(ch) && !(ch === ">" && corpo[k - 1] === "=")) prof--;
    if (prof === 0 && (ch === ";" || ch === "\n")) { if (atual.trim()) fecha(); continue; }
    atual += ch;
  }
  if (atual.trim()) fecha();
  return out;
};
/** funções exportadas com o comentário de documentação logo acima */
const funcoes = (src) => [...src.matchAll(/(\/\*\*[\s\S]*?\*\/)?\s*\nexport const (\w+)\s*(?::\s*React\.FC<([^>]*)>)?\s*=\s*\(?([^)=]*)\)?\s*(?::[^=]+)?=>/g)]
  .map((m) => ({ nome: m[2], args: (m[3] ?? m[4] ?? "").replace(/\s+/g, " ").trim(), doc: m[1] ? umaLinha(m[1]) : "" }));
const chavesDe = (src, nomeObj) => { const m = src.match(new RegExp(`export const ${nomeObj}[^=]*=\\s*\\{([\\s\\S]*?)\\n\\};`)); return m ? [...m[1].matchAll(/^\s{2}(\w+):/gm)].map((x) => x[1]) : []; };

const T = tiposDoToon(), toon = ler("toon.ts"), anim = ler("animacao.ts"), hist = ler("Historia.tsx");
const linhasCampos = (lista) => lista.map((c) => `- \`${c.nome}\`${c.doc ? ` — ${c.doc}` : ""} (${c.tipo.length > 60 ? c.tipo.slice(0, 57) + "…" : c.tipo})`).join("\n");
const linhasFuncoes = (lista) => lista.map((f) => `- \`${f.nome}(${f.args.length > 70 ? f.args.slice(0, 67) + "…" : f.args})\`${f.doc ? ` — ${f.doc.length > 160 ? f.doc.slice(0, 157) + "…" : f.doc}` : ""}`).join("\n");

const musica = ler("musica.ts"), games = ler("games.ts");
const api = `# Catálogo do kit (gerado por scripts/catalogo.mjs — não editar à mão)

Consultar aqui antes de abrir o código. Regras de uso: \`docs/kit.md\` e \`docs/regras-55.md\`.

## Molde (comum/Historia.tsx): forma curta
### Cena (CenaSimples)
${linhasCampos(campos(hist, "CenaSimples"))}
### Ator (AtorSimples)
${linhasCampos(campos(hist, "AtorSimples"))}
### Câmera (CamSimples)
${linhasCampos(campos(hist, "CamSimples"))}
### Vídeo (HistoriaSpec)
${linhasCampos(campos(hist, "HistoriaSpec"))}

## Nomes (toon.ts)
- **Expr:** ${T.Expr.join(", ")}
- **Maos:** ${T.Maos.join(", ")} (não usar \`cruzados\`)
- **Sinal:** ${T.Sinal.join(", ")}
- **Modo:** ${T.Modo.join(", ")}

## FrontOpts (o desenho a cada quadro; vai em \`mais\` no molde)
${linhasCampos(campos(toon, "FrontOpts"))}

## Outfit (roupa)
${linhasCampos(campos(toon, "Outfit"))}

## Personagens
- Música: \`GAROTO\` (seed 3), \`GAROTA\` (seed 5) em toon.ts; extras (\`EXTRAS.*\`, musica.ts): ${chavesDe(musica, "EXTRAS").join(", ") || "ver musica.ts"}
- Games (\`ARQUETIPOS.*\`, games.ts): ${chavesDe(games, "ARQUETIPOS").join(", ") || "ver games.ts"}
- Funções de roupa:
${linhasFuncoes([...funcoes(musica), ...funcoes(games)])}

## Animação (animacao.ts)
${linhasFuncoes(funcoes(anim))}

## Efeitos, cartões, banner, transições
${linhasFuncoes([...funcoes(ler("Efeitos.tsx")), ...funcoes(ler("Cartoes.tsx")), ...funcoes(ler("TransicaoPintada.tsx"))].filter((f) => !/Demo$/.test(f.nome)))}
- \`Banner\` props: ${campos(ler("Banner.tsx"), "BannerProps").map((c) => c.nome).join(", ")}
`;

// cenários: descrição (comentário acima do construtor), lugares e câmeras
const M = await carregaMolde();
const fontes = fs.readdirSync(C).filter((f) => /^kit\w*\.ts$/.test(f)).map(ler).join("\n");
const descr = (nome) => {
  const i = fontes.search(new RegExp(`\\nexport const ${nome}\\s*=`));
  if (i < 0) return "";
  const antes = fontes.slice(0, i).trimEnd();
  if (!antes.endsWith("*/")) return "";
  return umaLinha(antes.slice(antes.lastIndexOf("/**")));
};
const f2 = (v) => v.map((x) => (Math.round(x * 100) / 100).toString()).join(", ");
const cen = M.NOMES_CENARIOS.map((n) => {
  let c; try { c = M.montaCenario(n); } catch { return `- **${n}** — (não montou no node)`; }
  const d = descr(n);
  return `- **${n}**${d ? ` — ${d.length > 150 ? d.slice(0, 147) + "…" : d}`: ""}\n  lugares: ${Object.entries(c.lugares).map(([k, v]) => `\`${k}\` [${f2(v)}]`).join(", ") || "—"}; câmeras: ${Object.keys(c.cameras).join(", ") || "—"}`;
}).join("\n");
const cenarios = `# Cenários do kit (gerado por scripts/catalogo.mjs — não editar à mão)

${M.NOMES_CENARIOS.length} cenários. \`lugar\` no molde = um dos lugares abaixo (y = altura do chão ali). Ver o visual: composição \`Cenarios\`.

${cen}
`;
fs.writeFileSync(path.join("..", "docs", "api.md"), api);
fs.writeFileSync(path.join("..", "docs", "cenarios.md"), cenarios);
console.log(`docs/api.md (${(api.length / 1024).toFixed(1)} KB) e docs/cenarios.md (${(cenarios.length / 1024).toFixed(1)} KB, ${M.NOMES_CENARIOS.length} cenários).`);

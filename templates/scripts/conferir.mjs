// Confere um vídeo feito com o molde (comum/Historia.tsx) ANTES do render, sem abrir imagem nenhuma.
// Uso (em templates/):  node scripts/conferir.mjs <Nome>            (ex.: MoldeExemplo)
//                       node scripts/conferir.mjs --lugares <cenario> (lista lugares e câmeras de um cenário)
// Checa as regras que dá para checar no código: 9/25 (troca de cenário sem transição), 14 (passo), 31/34 (boneco dentro
// de móvel/parede), 33 (câmera perto demais), 35 (distância do casal/reach), fora do quadro, 37 (impactos, fundo de
// emoção, closes), expressão parada por 3+ legendas, 3+ poses de mão, cartões/banner. Sai com código 1 se houver ERRO.
// O que não dá para checar aqui (etiqueta em cima do rosto, braço atravessando o outro) continua no still de conferência.
import fs from "node:fs";
import { carregaMolde } from "./_molde.mjs";

const args = process.argv.slice(2);
const soLugares = args[0] === "--lugares";
const Nome = soLugares ? null : args[0];
if (!args[0]) { console.error("uso: node scripts/conferir.mjs <Nome> | --lugares <cenario>"); process.exit(1); }
const M = await carregaMolde(Nome).catch((e) => { console.error(e.message); process.exit(1); });

if (soLugares) {
  const c = M.montaCenario(args[1]);
  console.log(`lugares de ${args[1]}:`); for (const [k, v] of Object.entries(c.lugares)) console.log(`  ${k}: [${v.map((x) => x.toFixed(2)).join(", ")}]`);
  console.log("câmeras:", Object.keys(c.cameras).join(", "));
  process.exit(0);
}

const H = Object.values(M.HISTORIAS)[0];
if (!H) { console.error("o arquivo não usa fazHistoria (comum/Historia.tsx): nada para conferir."); process.exit(1); }
const S = H.spec, erros = [], avisos = [];
const ERRO = (m) => erros.push(m), AVISO = (m) => avisos.push(m);
const fmt = (n) => n.toFixed(2);
const total = H.FRAMES / 30;
const fimDe = (i) => (i + 1 < S.cenas.length ? H.inicio[i + 1] : total);
const montados = {};
const monta = (nome) => (montados[nome] ??= (() => { try { return M.montaCenario(nome); } catch (e) { AVISO(`${nome}: não montei o cenário no node (${e.message.split("\n")[0]}); colisão não conferida`); return { lugares: M.lugaresDe(nome), caixas: [] }; } })());

// legendas (tempo do vídeo) para a regra da expressão
if (!fs.existsSync(`public/${S.pasta}`)) { console.log(`ERRO  falta a pasta public/${S.pasta}/ (áudios, texto.json, imagens)`); process.exit(1); }
let subs = [];
try { subs = JSON.parse(fs.readFileSync(`public/${S.pasta}/texto.json`, "utf8")).subs ?? []; } catch { AVISO(`sem public/${S.pasta}/texto.json: expressão por legenda não conferida`); }

const maosUsadas = new Set();
let closes = 0;
S.cenas.forEach((c, i) => {
  const a = H.inicio[i], d = fimDe(i) - a, rot = `cena ${i + 1} (${c.nome}, ${fmt(a)} s)`;
  const C = monta(c.nome), l = C.lugares, atores = H.atores[i];
  if (d <= 0.3) ERRO(`${rot}: dura ${fmt(d)} s (a ordem dos tempos "a" está errada?)`);
  if (i > 0 && S.cenas[i - 1].nome !== c.nome && !c.trans) AVISO(`${rot}: troca de cenário sem transição (regra 9/25: trans "pincel" ou "folha")`);
  for (const ref of new Set([c.cam?.mira, ...c.elenco.map((x) => x.lugar)])) if (ref && !l[ref]) ERRO(`${rot}: lugar "${ref}" não existe em ${c.nome} (tem: ${Object.keys(l).join(", ")})`);
  let menorDist = 99;
  for (const t of [0.05, d / 2, Math.max(0.1, d - 0.05)]) {
    const cam = M.camDaCena(c, t, d, l);
    const fwd = norm(sub(cam.look, cam.pos)), tanV = Math.tan((cam.fov * Math.PI) / 360), tanH = tanV * 9 / 16;
    const pos = atores.map((at) => at.onde(t, l));
    atores.forEach((at, k) => {
      const p = pos[k], nomeA = c.elenco[k].quem ? quem(c.elenco[k]) : `ator ${k + 1}`, kid = at.o.build === "kid";
      const cabeca = [p[0], p[1] + (kid ? 0.9 : 1.0), p[2]], dist = len(sub(cabeca, cam.pos));
      menorDist = Math.min(menorDist, dist);
      if (dist < (kid ? 2.5 : 1.3)) ERRO(`${rot} t=${fmt(t)}: câmera a ${fmt(dist)} m de ${nomeA} (mínimo ${kid ? 2.5 : 1.3}; regra 33)`);
      // dentro do quadro? (centro do corpo)
      const v = sub([p[0], p[1] + 0.6, p[2]], cam.pos), z = dot(v, fwd);
      const right = norm(cross(fwd, [0, 1, 0])), up = cross(right, fwd);
      if (z <= 0 || Math.abs(dot(v, right) / z) > tanH * 1.05 || Math.abs(dot(v, up) / z) > tanV * 1.05) AVISO(`${rot} t=${fmt(t)}: ${nomeA} fora do quadro`);
      // colisão com móveis/paredes (caixas sólidas entre 0,2 e 1,4 m de altura), 0,3 m de folga
      for (const b of C.caixas) {
        if (b.max[1] - p[1] < 0.2 || b.min[1] - p[1] > 1.4) continue; // abaixo do pé ou acima da cabeça
        if ((b.max[0] - b.min[0]) * (b.max[2] - b.min[2]) > 15 && p[1] > b.min[1] + 0.1) continue; // chão/telhado inclinado onde ele pisa
        const f = 0.3;
        if (p[0] > b.min[0] - f && p[0] < b.max[0] + f && p[2] > b.min[2] - f && p[2] < b.max[2] + f && p[1] < b.max[1] - 0.05) {
          AVISO(`${rot} t=${fmt(t)}: ${nomeA} em [${p.map(fmt).join(", ")}] encosta/entra numa caixa ${b.tipo.replace("Geometry", "")} x ${fmt(b.min[0])}..${fmt(b.max[0])} z ${fmt(b.min[2])}..${fmt(b.max[2])} y ${fmt(b.min[1])}..${fmt(b.max[1])} (regra 31/34)`);
          break;
        }
      }
      const fo = at.f(t);
      if (fo.maos) maosUsadas.add(fo.maos);
      for (let j = k + 1; j < atores.length; j++) {
        const dd = Math.hypot(p[0] - pos[j][0], p[2] - pos[j][2]), reach = fo.reach || atores[j].f(t).reach, min = reach ? 0.8 : 0.55;
        if (dd < min) ERRO(`${rot} t=${fmt(t)}: ${nomeA} e ${quem(c.elenco[j])} a ${fmt(dd)} m (mínimo ${min}; regra ${reach ? 35 : 31})`);
      }
    });
  }
  if (menorDist <= 2.7) closes++;
  // expressão: a mesma por 3+ legendas seguidas dentro da cena
  const dentro = subs.filter(([s]) => s >= a && s < a + d);
  atores.forEach((at, k) => {
    if (at.f(0).back) return;
    let igual = 1;
    for (let s = 1; s < dentro.length; s++) {
      const e0 = at.f(dentro[s - 1][0] - a).expr, e1 = at.f(dentro[s][0] - a).expr;
      igual = e0 === e1 ? igual + 1 : 1;
      if (igual === 3) { AVISO(`${rot}: ${quem(c.elenco[k])} com "${e1}" por 3 legendas seguidas (a partir de ${fmt(dentro[s - 2][0])} s)`); break; }
    }
  });
});

const ef = S.efeitos ?? {};
if ((ef.impactos ?? []).length < 2) AVISO(`só ${(ef.impactos ?? []).length} impacto(s): regra 37 pede 2+`);
if ((ef.fundos ?? []).length < 1) AVISO("nenhum fundo de emoção: regra 37 pede 1+");
if (closes < 3) AVISO(`só ${closes} cena(s) com close (câmera a ≤ 2,7 m): regra 37 pede 3 closes de reação`);
if (maosUsadas.size < 3) AVISO(`só ${maosUsadas.size} pose(s) de mão (${[...maosUsadas].join(", ") || "nenhuma"}): pedir 3+ (kit 15)`);
if (!S.banner) ERRO("sem banner (obrigatório em todo vídeo)");
const musica = S.narracao.split !== undefined;
if (musica && !S.abertura) AVISO("música sem cartão de abertura (CartaoMusica)");
if (musica && !S.pergunta) AVISO("música sem cartão SIM/NÃO ou de compartilhar no fim");
// arquivos que o render vai pedir: faltando um, o render cai no meio (melhor saber agora)
const precisa = [`${S.pasta}/narracao.mp3`, S.banner?.imagem].filter(Boolean);
for (const f of precisa) if (!fs.existsSync(`public/${f}`)) ERRO(`falta public/${f} (o render para quando chegar nele)`);
if (musica && !fs.existsSync(`public/${S.pasta}/musica.mp3`) && !fs.readdirSync(`public/${S.pasta}`).some((f) => f.startsWith("musica."))) AVISO(`falta public/${S.pasta}/musica.* (o áudio com música não sai)`);

console.log(`${Nome}: ${S.cenas.length} cenas, ${fmt(total)} s.`);
for (const e of erros) console.log("ERRO  " + e);
for (const a of avisos) console.log("aviso " + a);
if (!erros.length && !avisos.length) console.log("tudo certo.");
process.exit(erros.length ? 1 : 0);

function quem(x) { return x.quem?.headphones ? "garoto" : x.quem?.hat === "long" ? "garota" : `ator(${x.lugar ?? "pos"})`; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function len(a) { return Math.hypot(a[0], a[1], a[2]); }
function norm(a) { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

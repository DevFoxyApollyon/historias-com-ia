// Animação com cara de DESENHO, não de "IA": o que denuncia animação gerada é tudo liso, simétrico e no mesmo ritmo.
// Regras (usar em todo vídeo):
// 1) emDois: o boneco troca de desenho 12x por segundo (segura cada pose 2 quadros); câmera, carros e luz continuam lisos.
// 2) poses-chave com segura: o movimento vai de pose em pose e PARA um pouco em cada uma (chaves), nunca seno infinito.
// 3) antecipação e passa-do-ponto: antes de pular/virar recua um pouco; ao chegar passa do ponto e volta (antecipa/assenta).
// 4) atraso (follow-through): cabelo, cachecol, capa e o Pipo chegam depois do corpo (atrasado / ventoAtrasado).
// 5) assimetria: cada personagem com fase e ritmo próprios (seed); nunca os dois piscando ou respirando juntos.
// 6) passo desenhado: 8 desenhos por passo (fasePasso), contato e passagem seguram um pouco mais.

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const frac = (x: number) => x - Math.floor(x);

/** tempo do boneco "em dois": quantiza em `desenhos` por segundo (12 = clássico; 8 = mais "stop motion") */
export const emDois = (t: number, desenhos = 12) => Math.floor(t * desenhos + 1e-6) / desenhos;

/** fase do passo desenhada à mão: 8 desenhos por ciclo, com o contato (0 e 0.5) segurando mais tempo */
export const fasePasso = (t: number, passosPorSeg = 1.7, desenhos = 8, seed = 0) => {
  const f = frac(t * passosPorSeg * 0.5 + seed * 0.37);
  // curva que fica mais tempo perto de 0 e 0.5 (contato) e passa rápido pela passagem
  const g = f < 0.5 ? 0.5 * easeIO(f * 2) : 0.5 + 0.5 * easeIO((f - 0.5) * 2);
  return Math.floor(g * desenhos) / desenhos;
};
const easeIO = (u: number) => u * u * (3 - 2 * u);

/** antecipação: recua `recuo` antes de ir (pulo, virar a cabeça, levantar o braço) */
export const antecipa = (u: number, recuo = 0.15) => {
  const x = clamp01(u);
  return x < 0.25 ? -recuo * Math.sin((x / 0.25) * Math.PI * 0.5) : -recuo + (1 + recuo) * easeOut((x - 0.25) / 0.75);
};
const easeOut = (u: number) => 1 - (1 - u) ** 3;

/** chega passando do ponto e assenta (mola amortecida): bom para parar de andar, olhar, Pipo pousando */
export const assenta = (u: number, passa = 0.12, balancos = 1.5) => {
  const x = clamp01(u);
  if (x >= 1) return 1;
  return 1 - (1 - easeOut(Math.min(1, x * 1.6))) - passa * Math.sin(x * Math.PI * balancos * 2) * (1 - x) * (x > 0.35 ? 1 : x / 0.35);
};

/** poses-chave: [[tempo, valor], ...]; vai de uma a outra em `vai` s e SEGURA o resto (com um leve "respiro") */
export const chaves = (t: number, k: [number, number][], vai = 0.25) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    const [t1, v1] = k[i], [, v0] = k[i - 1];
    if (t < t1) return v0;
    if (t < t1 + vai) return v0 + (v1 - v0) * assenta((t - t1) / vai, 0.08, 1);
  }
  return k[k.length - 1][1];
};

/** atraso (follow-through): o valor de `alvo` um pouco atrás no tempo, com balanço */
export const atrasado = (alvo: (t: number) => number, t: number, atraso = 0.12, balanco = 0.4) => {
  const a = alvo(t - atraso), b = alvo(t - 2 * atraso);
  return a + balanco * (a - b);
};

/** vento no cabelo/cachecol/capa a partir da posição x(t) do boneco na tela (m): vira para trás do movimento,
 *  chega atrasado e balança quando ele para. Passe em FrontOpts.vento */
export const ventoAtrasado = (x: (t: number) => number, t: number, base = 0) => {
  const v = (tt: number) => (x(tt + 0.04) - x(tt - 0.04)) / 0.08;
  const w = atrasado(v, t, 0.14, 0.5);
  return Math.max(-1, Math.min(1, base - w * 0.7));
};

/** tremidinha humana (não periódica, pequena): somar em cabeça/mão quando o boneco está nervoso ou com frio */
export const tremor = (t: number, seed = 1, forca = 1) =>
  forca * (Math.sin(t * 23.1 + seed) * 0.5 + Math.sin(t * 37.7 + seed * 2.3) * 0.3 + Math.sin(t * 51.3 + seed * 4.1) * 0.2);

/** respiração e olhar com ritmo próprio: dois personagens nunca sincronizados */
export const ritmo = (seed: number) => 0.85 + ((Math.sin(seed * 91.7) * 43758.5) % 1 + 1) % 1 * 0.3;

// ---------------- estilo "feito à mão" (estudo do @nandupal_anime, usuário 09/12/2026) ----------------
// O que dá fluidez sem cara de IA: a pose SEGURA e depois ESTALA (3 a 5 quadros), o corpo amassa e estica no
// impacto (squash & stretch, sempre mantendo o volume), e a câmera CORTA entre planos em vez de deslizar.

/** estalo de pose: 0 até t0, recua um pouco (antecipação, `ante` s), estala até 1 em `dur` s e assenta passando do ponto */
export const estalo = (t: number, t0: number, dur = 0.13, ante = 0.1) => {
  if (t < t0 - ante) return 0;
  if (t < t0) return -0.12 * Math.sin(((t - (t0 - ante)) / ante) * Math.PI * 0.5);
  return assenta((t - t0) / (dur * 2.2), 0.14, 1.5);
};

/** squash & stretch do cartão (escala [x, y], volume constante) para cada momento de impacto:
 *  `amassa` = antes do pulo/susto (agacha), `estica` = no salto/estalo, depois assenta. Use em Ator.escala. */
export const amassaEstica = (t: number, momentos: { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number }[]) => {
  let sy = 1;
  for (const m of momentos) {
    const k = m.forca ?? 0.16, u = t - m.t;
    if (m.tipo === "amassa" && u > -0.12 && u < 0.05) sy -= k * Math.sin(Math.min(1, (u + 0.12) / 0.12) * Math.PI * 0.5) * (u > 0 ? 1 - u / 0.05 : 1);
    if ((m.tipo === "estica" || m.tipo === "pousa") && u >= 0 && u < 0.45) {
      const s = m.tipo === "estica" ? 1 : -1; // estica: alonga primeiro; pousa: amassa primeiro
      sy += s * k * Math.exp(-u * 9) * Math.cos(u * 26);
    }
  }
  sy = Math.max(0.7, Math.min(1.3, sy));
  return [1 / Math.sqrt(sy), sy] as [number, number];
};

export type Plano = { pos: [number, number, number]; look: [number, number, number]; fov: number };
/** câmera por CORTES: cada plano começa em t0 e entra com um pequeno "empurrão" (zoom-in de 3% que assenta em ~0,3 s,
 *  como a câmera de mão do desenho); entre planos é corte seco, nunca deslize. `tremeAte` = tremor curto no começo. */
export const camCortes = (t: number, planos: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => {
  let i = 0;
  for (let k = 0; k < planos.length; k++) if (t >= planos[k].t0) i = k;
  const p = planos[i], u = t - p.t0, e = p.empurra ?? 0.03;
  const fov = p.cam.fov * (1 + e * (1 - assenta(Math.min(1, u / 0.35), 0.1, 1)));
  const tr = p.treme && u < p.treme ? (1 - u / p.treme) * 0.03 : 0, q = Math.floor(t * 15);
  const d = (n: number) => (Math.sin(q * 12.9898 + n * 78.233) * 43758.5453) % 1 * tr;
  return { pos: [p.cam.pos[0] + d(1), p.cam.pos[1] + d(2), p.cam.pos[2]] as [number, number, number], look: p.cam.look, fov };
};

/** soluço de choro: pulsos irregulares (~1,7 por segundo) 0..1, em degraus. Use em encolher (ombros sobem),
 *  em amassaEstica (o corpo dá um tranco) e em headTilt. forca 0..1 */
export const soluco = (t: number, forca = 1) => {
  const q = Math.floor(t * 12) / 12, base = q * 1.7 + 0.35 * Math.sin(q * 2.3);
  const f = base - Math.floor(base);
  return forca * (f < 0.18 ? Math.sin((f / 0.18) * Math.PI) : 0);
};

/** ouvindo música com o fone NA ORELHA: a cabeça marca a batida de um lado para o outro (segura e estala em ~0,2 s,
 *  em dois) e dá uma afundadinha em cada batida. Espalhe no FrontOpts: `{ ...vivo(3, t), ...ouvindo(t, 92, 3), expr }`.
 *  Junto com `maos: "orelha"` (mão no fone) ou mão solta; `forca` 0..1 (0,4 = só balançando de leve). */
export const ouvindo = (t: number, bpm = 92, seed = 0, forca = 1) => {
  const tb = emDois(t) * (bpm / 60) + seed * 0.37, b = Math.floor(tb), f = tb - b;
  const lado = b % 2 ? 1 : -1, k = Math.min(1, f / 0.22), e = k * k * (3 - 2 * k);
  return {
    fone: "orelha" as const,
    headTilt: forca * 5 * (-lado + 2 * lado * e),
    encolher: forca * 0.12 * Math.max(0, 1 - f / 0.3),
    sinal: "nota" as const,
    sinalT: Math.min(1, (t % 4) * 4),
  };
};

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

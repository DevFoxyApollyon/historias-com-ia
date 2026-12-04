// Enquadramentos variados (referência: close de meio rosto, plano só das pernas, câmera baixa, plano aberto).
// plano() devolve { pos, look, fov, roll } no formato Cam do story.ts, mirando um personagem em pé em `alvo`
// (pés no chão). Medidas do boneco: centro da cabeça a 1.44 m dos pés, topo da cabeça a 1.68 m.
// Regras (CLAUDE.md, Estilo de animação): no máximo 2 planos abertos seguidos; um close/rosto a cada 3 frases;
// o personagem nunca menor que 1/4 da altura da tela fora do plano aberto.
type V3 = [number, number, number];
export type Plano = "close" | "rosto" | "meio" | "pernas" | "baixo" | "aberto" | "ombro" | "detalhe";

/** distância (m), altura da câmera e do alvo acima dos pés (m), fov, roll */
const P: Record<Plano, { d: number; cam: number; olho: number; fov: number; roll: number }> = {
  close: { d: 0.75, cam: 1.5, olho: 1.48, fov: 30, roll: 0 },        // meio rosto, olhos no terço de cima
  rosto: { d: 1.25, cam: 1.45, olho: 1.4, fov: 32, roll: 0 },        // cabeça e ombros
  meio: { d: 2.3, cam: 1.25, olho: 1.15, fov: 36, roll: 0 },         // cintura pra cima
  pernas: { d: 1.5, cam: 0.35, olho: 0.3, fov: 36, roll: 0 },        // só pés e pernas ("nem tirou o tênis")
  baixo: { d: 2.4, cam: 0.35, olho: 1.3, fov: 46, roll: 0.03 },      // câmera baixa olhando pra cima, leve inclinação
  aberto: { d: 7, cam: 1.6, olho: 1.0, fov: 42, roll: 0 },           // lugar inteiro, personagem pequeno
  ombro: { d: 1.6, cam: 1.55, olho: 1.4, fov: 34, roll: 0 },         // por cima do ombro de quem está de costas
  detalhe: { d: 0.55, cam: 1.15, olho: 1.1, fov: 30, roll: 0 },      // objeto na mão (celular, ingresso)
};

/**
 * @param tipo  plano
 * @param alvo  pés do personagem [x, y, z]
 * @param ang   de onde vem a câmera, em graus: 0 = de frente (+z), 90 = da direita (+x), -90 = da esquerda
 * @param lado  deslocamento lateral do alvo na tela (m), para deixar espaço de olhar / segundo personagem
 */
export const plano = (tipo: Plano, alvo: V3, ang = 0, lado = 0) => {
  const c = P[tipo], a = (ang * Math.PI) / 180, dx = Math.sin(a), dz = Math.cos(a);
  const rx = Math.cos(a), rz = -Math.sin(a); // direita da tela
  const lx = alvo[0] + rx * lado, lz = alvo[2] + rz * lado;
  const pos: V3 = [lx + dx * c.d, alvo[1] + c.cam, lz + dz * c.d];
  const look: V3 = [lx, alvo[1] + c.olho, lz];
  return { pos, look, fov: c.fov, roll: c.roll };
};

/** confere a lista de planos do vídeo; devolve avisos em português */
export const conferePlanos = (seq: Plano[]) => {
  const av: string[] = [];
  let abertos = 0, semClose = 0;
  seq.forEach((p, i) => {
    abertos = p === "aberto" ? abertos + 1 : 0;
    if (abertos > 2) av.push(`plano ${i + 1}: mais de 2 abertos seguidos`);
    semClose = p === "close" || p === "rosto" || p === "detalhe" ? 0 : semClose + 1;
    if (semClose > 3) av.push(`plano ${i + 1}: 4 planos sem close/rosto/detalhe`);
  });
  return av;
};

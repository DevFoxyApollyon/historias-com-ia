// Kit das HISTÓRIAS DE GAMES: o personagem veste a roupa do jogo, redesenhada no nosso estilo (cores, peças e penteado
// do personagem; nunca logo, emblema ou texto do jogo). Monte com vestirDeJogo(...) a partir de uma base.
// Peças disponíveis no boneco: capa, saia, gravata, colete, coldre, luvas, ombreira, barba, cinturao, mochila, aberta, gola, estampa (forma
// simples), cachecol, glasses, chapéus (cap, beanie, tophat, bonnet, shako, capuz, bruxa) e penteados (tufos, espetado, rabo, long, bob, hair).
import { Outfit } from "./toon";

/** arquétipos genéricos para começar (troque as cores pelas do personagem do jogo) */
export const ARQUETIPOS: Record<string, Outfit> = {
  soldado: { jacket: "#4a5a3a", pants: "#3a4030", boots: "#2a2420", hat: "tufos", hair: "#2a2420", colete: "#5a6a44", coldre: "#2a2420", luvas: "#2a2420", cinturao: "#3a3024", fofo: true, seed: 31 },
  policial: { jacket: "#2a3a5a", pants: "#1e2636", boots: "#141414", hat: "hair", hair: "#3a2a1a", colete: "#1a1a22", coldre: "#141414", cinturao: "#141414", gola: "#2a3a5a", golaForma: "camisa", fofo: true, seed: 34 },
  aventureira: { jacket: "#5a8aa8", pants: "#7a5a3a", boots: "#4a3020", hat: "rabo", hair: "#5a3020", cap: "#3a2a1a", coldre: "#4a3020", cinturao: "#4a3020", luvas: "#3a2a20", mochila: "#7a5a3a", fofo: true, seed: 37 },
  heroi: { jacket: "#e0a030", pants: "#2a3a6a", boots: "#c03030", hat: "espetado", hair: "#f0d040", luvas: "#ffffff", cinturao: "#2a3a6a", fofo: true, seed: 40 },
  sobrevivente: { jacket: "#6a4a30", pants: "#3a3a40", boots: "#2a2018", hat: "tufos", hair: "#3a2a20", barba: "#3a2a20", mochila: "#4a5a3a", aberta: "#9aa0a8", fofo: true, seed: 43 },
  cavaleiro: { jacket: "#8a8f9a", pants: "#4a4f5a", boots: "#3a3f4a", hat: "hair", hair: "#c8a060", ombreira: "#b8bec8", cinturao: "#6a4020", luvas: "#6a6f7a", fofo: true, seed: 46 },
  // a partir das referências do usuário (genéricos, sem nome nem logo; ajuste cores ao personagem)
  sobreviventeGarota: { jacket: "#8a3a32", pants: "#3a3a44", boots: "#4a3020", hat: "rabo", hair: "#5a3a26", cap: "#3a2a1a", manga: "#4a4a52", mochila: "#4a4a3a", estampa: "#c87a5a", estampaForma: "listras", fofo: true, seed: 52 },
  agente: { jacket: "#1e1e24", pants: "#1e1e24", boots: "#141414", hat: "tufos", hair: "#a88a6a", luvas: "#141414", belt: "#4a3020", coldre: "#4a3020", fofo: true, seed: 55 },
  loira: { jacket: "#6a6a70", pants: "#2a2a34", boots: "#e8e8ec", hat: "long", hair: "#e8c880", gola: "#6a6a70", golaForma: "redonda", fofo: true, seed: 58, skin: "#fbe2cc" },
  guerreira: { jacket: "#4a3024", pants: "#3a2a20", boots: "#2a1a14", hat: "tufos", hair: "#7a4a2a", gola: "#3a2418", golaForma: "camisa", cinturao: "#c8a040", luvas: "#2a1a14", ombreira: "#5a3a2a", fofo: true, seed: 61 },
  encapuzado: { jacket: "#22222a", pants: "#1e1e24", boots: "#141414", hat: "capuz", cap: "#22222a", capa: "#1a1a22", luvas: "#141414", cinturao: "#4a3020", fofo: true, seed: 73 },
  bruxa: { jacket: "#2a2448", pants: "#3a3048", boots: "#4a3020", hat: "bruxa", hair: "#c8906a", cap: "#2a2448", buttons: "#6ac8b8", capa: "#3a2a5a", saia: "#2a2448", gola: "#f4f0e8", golaForma: "camisa", gravata: "#8a2a3a", fofo: true, seed: 76 },
  cavaleira: { jacket: "#a8aeb8", pants: "#7a808a", boots: "#8a909a", hat: "rabo", hair: "#e0c890", cap: "#8a2a2a", ombreira: "#c8ced8", luvas: "#8a909a", saia: "#24243a", cinturao: "#6a4020", estampa: "#b8323a", estampaForma: "listras", capa: "#24243a", fofo: true, seed: 79 },
  maga: { jacket: "#b82a24", pants: "#2a2228", boots: "#5a2020", hat: "tufos", hair: "#c83a2a", gola: "#f2e6d0", golaForma: "redonda", saia: "#8a8a80", cinturao: "#4a2a1a", punho: true, fofo: true, seed: 82 },
  piloto: { jacket: "#c84a2a", pants: "#2a2a30", boots: "#1a1a1a", hat: "tufos", hair: "#1a1a1a", aberta: "#f2f2f2", luvas: "#1a1a1a", glasses: "#241726", fofo: true, seed: 49 },
};

/** roupa do jogo: base (arquétipo ou outro Outfit) + peças/cores do personagem */
export const vestirDeJogo = (base: keyof typeof ARQUETIPOS | Outfit, pecas: Partial<Outfit>): Outfit =>
  ({ ...(typeof base === "string" ? ARQUETIPOS[base] : base), ...pecas });

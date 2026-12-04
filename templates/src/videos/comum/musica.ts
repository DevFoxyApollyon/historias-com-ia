// Kit das HISTÓRIAS DE MÚSICA: o casal fixo (CLAUDE.md) + extras com roupa escolhida por nós + roupa de clima.
// Estilo próprio "fofo": olhos ovais altos, bochecha rosada, cabelo em tufos, textura de lápis. Nunca usar marca/logo.
import { GAROTO, GAROTA, Outfit } from "./toon";

export { GAROTO, GAROTA };

/** extras das histórias de música: sempre diferentes do casal (sem moletom preto + fone azul, sem cabelo preto longo) */
export const EXTRAS: Record<string, Outfit> = {
  amigo: { jacket: "#e0a64a", pants: "#3a4a6a", boots: "#f2ece4", hat: "tufos", hair: "#7a4a2a", fofo: true, seed: 8, gola: "#ffffff", golaForma: "redonda", estampa: "#ffffff", estampaForma: "listras", tenis: "#e0a64a", calca: "jeans" },
  amiga: { jacket: "#7ab8a0", pants: "#e8dcc8", boots: "#8a5a3a", hat: "rabo", hair: "#b0703a", cap: "#ffd84a", fofo: true, seed: 11, golaForma: "v", gola: "#f8f2e4", punho: true, calca: "barra" },
  rival: { jacket: "#8a2a3a", pants: "#1e1e26", boots: "#1e1e26", hat: "espetado", hair: "#d8c8a8", fofo: true, seed: 14, aberta: "#f2f2f2", tenis: "#d8c8a8" },
  mae: { jacket: "#9a7ac8", pants: "#3b3f52", boots: "#5a3b2a", hat: "bob", hair: "#4a3020", fofo: true, seed: 17, gola: "#f4eef8", golaForma: "camisa", punho: true },
  pai: { jacket: "#4a6a8a", pants: "#4a4a52", boots: "#3a2a20", hat: "hair", hair: "#3a3a3a", fofo: true, seed: 20, barba: "#3a3a3a", glasses: "#241726", gola: "#e8eef4", golaForma: "camisa" },
  crianca: { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "tufos", hair: "#5a3020", build: "kid", fofo: true, seed: 23, estampa: "#ffd84a", estampaForma: "estrela", tenis: "#e2453c" },
  // das referências (pixel art) redesenhados no nosso estilo
  moletomVerde: { jacket: "#3e6a3a", pants: "#1e1e26", boots: "#f2f2f2", hat: "tufos", hair: "#6a4428", hoodie: true, mochila: "#2a2a30", fofo: true, seed: 64, tenis: "#3e6a3a", calca: "jeans" },
  casacoVermelho: { jacket: "#c42a2a", pants: "#3a3440", boots: "#6a2420", hat: "rabo", hair: "#c8502a", cap: "#f2e6d0", gola: "#f2e6d0", golaForma: "redonda", punho: true, saia: "#8a8478", fofo: true, seed: 67, buttons: "#f2c040" },
  colegial: { jacket: "#3a2e6a", pants: "#1e1e26", boots: "#2a2024", hat: "long", hair: "#9a5a3a", aberta: "#f4efe6", gravata: "#b8323a", saia: "#5a3a44", xadrez: "#c8a060", gola: "#f4efe6", golaForma: "camisa", fofo: true, seed: 70 },
  chefe: { jacket: "#2e3a4a", pants: "#2e3a4a", boots: "#1a1a1a", hat: "hair", hair: "#9a9aa0", build: "stout", fofo: true, seed: 26, gola: "#f4f4f4", golaForma: "v", aberta: "#f4f4f4" },
};

export type Clima = "frio" | "neve" | "chuva" | "verao" | "festa" | "noite";
/** roupa de clima por cima de qualquer personagem (o casal mantém a identidade: moletom preto + fone / cabelo preto) */
export const roupaDeClima = (o: Outfit, c: Clima): Outfit => {
  switch (c) {
    case "frio": return { ...o, cachecol: o.headphones ? "#8a3a34" : "#e8d6b0", xadrez: o.headphones ? "#d8b05a" : "#a8503a" };
    case "neve": return { ...o, cachecol: o.headphones ? "#2f7de1" : "#f2f2f2", xadrez: o.headphones ? "#bcd6ff" : "#d65a7a", mochila: undefined };
    case "chuva": return { ...o, rim: "#9fd4ff" };
    case "verao": return { ...o, punho: false, gola: o.gola ?? "#ffffff" };
    case "festa": return { ...o, estampa: o.estampa ?? "#ffd84a", estampaForma: o.estampaForma ?? "estrela" };
    case "noite": return { ...o, rim: o.rim ?? "#8fb4ff" };
  }
};

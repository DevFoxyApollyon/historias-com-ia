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
  // a "sombra": metáfora do que a música sombria fala (medo, depressão, raiva, o lado ruim dele). Mesmo corpo do garoto,
  // tudo preto, pele cinza-escura, cara de vilão; olho vermelho só com expr "zombie" (olho branco + íris)
  sombra: { jacket: "#0a0a10", pants: "#0a0a10", boots: "#0a0a10", hat: "tufos", hair: "#05050a", skin: "#2a2834", hoodie: true, fofo: true, seed: 3, vilao: true, olhos: "#ff2a1e", rim: "#ff3a4a" },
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

export type Epoca = "medieval" | "futurista" | "acao" | "sombrio";
/** roupa de época para músicas de outros gêneros (usuário, 05/12/2026): troca a roupa e mantém quem a pessoa é
 *  (rosto/seed, pele, cabelo, penteado). O garoto (quem tem fone) guarda um detalhe azul em toda época. */
export const roupaDeEpoca = (o: Outfit, e: Epoca): Outfit => {
  const ele = !!o.headphones, base: Outfit = { jacket: o.jacket, pants: o.pants, boots: o.boots, hat: o.hat, hair: o.hair, skin: o.skin, seed: o.seed, fofo: o.fofo, build: o.build, rim: o.rim, cap: o.cap };
  switch (e) {
    case "medieval": return ele
      ? { ...base, jacket: "#3a3442", pants: "#4a3a2c", boots: "#5a3a24", cachecol: "#2f7de1", cinturao: "#6a4a2a", gola: "#c8b89a", golaForma: "redonda", punho: true }
      : { ...base, jacket: o.jacket, pants: "#4a3040", boots: "#5a3a24", saia: "#7a2a48", belt: "#c8a060", gola: "#fbeff2", golaForma: "camisa", punho: true, capa: "#5a2a44" };
    case "futurista": return ele
      ? { ...base, jacket: "#1e2230", pants: "#2a2e40", boots: "#e8ecf4", headphones: o.headphones, luvas: "#2f7de1", ombreira: "#2f7de1", estampa: "#4ae0ff", estampaForma: "listras", tenis: "#4ae0ff", rim: "#4ae0ff" }
      : { ...base, jacket: "#f2f2f8", pants: "#d8dce8", boots: "#f2f2f8", luvas: o.jacket, gola: o.jacket, golaForma: "v", tenis: o.jacket, rim: "#ff8ad8" };
    case "acao": return ele
      ? { ...base, jacket: "#2a3028", pants: "#2c2c34", boots: "#2a2420", headphones: o.headphones, colete: "#3a3a34", luvas: "#1e1e26", cinturao: "#3a3028", calca: "jeans" }
      : { ...base, jacket: "#3a2a34", pants: "#24242c", boots: "#2a2024", aberta: o.jacket, luvas: "#1e1e26", calca: "jeans" };
    // música sombria (rock pesado, emo, rap triste, metal): preto e roxo-escuro, gola alta, luva sem dedo; o garoto
    // mantém o fone azul (o detalhe de quem ele é) e a garota ganha saia e gola pretas
    case "sombrio": return ele
      ? { ...base, jacket: "#16141c", pants: "#1c1a24", boots: "#0e0e12", headphones: o.headphones, hoodie: true, luvas: "#0e0e12", cinturao: "#3a2a44", estampa: "#5a3a7a", estampaForma: "listras", tenis: "#2f7de1", calca: "jeans", rim: "#b08aff" }
      : { ...base, jacket: "#1a1620", pants: "#141218", boots: "#0e0e12", saia: "#2a1a2e", belt: "#5a3a6a", gola: "#0e0e12", golaForma: "camisa", punho: true, luvas: "#0e0e12", rim: "#ff8ab0" };
  }
};

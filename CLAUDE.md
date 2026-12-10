# Regras do repositório Histórias com IA

## Estude o canal antes de cada vídeo (usuário, 05/12/2026)
- Música: Instagram https://www.instagram.com/foxyapollyon.m/reels/ — Games: YouTube https://www.youtube.com/@Foxyapollyon-l2c/shorts
- Antes do roteiro: abra o canal do tipo do vídeo, veja o que já saiu (não repetir), como foi (views) e o que precisa melhorar.
- Use e atualize `referencias/canais/CANAIS.md` (tabela de vídeos + "O que melhorar"). Título e legenda seguem o padrão que mais rendeu ali.

## Antes de fazer qualquer vídeo: roteiro primeiro
1. Escreva o roteiro em `roteiros/<tipo>/<nome>.md` (modelo: `roteiros/MODELO.md`).
2. **Mostre o roteiro completo ao usuário no chat** (tabela de cenas com tempo, etiqueta e legenda) e **espere a aprovação**.
   O usuário usa esse texto no vídeo e na postagem. Não comece animação nem render antes do "ok".
3. Todo roteiro tem quatro blocos prontos para copiar, cada um num bloco de código:
   - **Texto da narração:** SEMPRE só o texto corrido da história, uma frase por linha, sem etiquetas, tempos ou marcações.
   - **Título:** 1 linha, gancho curto + nome da música/jogo.
   - **Descrição:** texto da postagem (1-3 linhas).
   - **Hashtags:** 5-8 hashtags.
   Mostre os quatro no chat também. **O roteiro não vai para o git**: fica só no PC (`roteiros/*/` está no `.gitignore`).
4. **Antes da aprovação, peça os dois áudios** e espere recebê-los:
   - o áudio da música (o trecho que vai tocar), em `audio/musica/<nome>/musica.*` (games: `audio/games/<nome>/`);
   - o áudio do roteiro (o usuário lendo o Texto da narração), em `audio/<tipo>/<nome>/narracao.*` (tipo = `games` ou `musica`).
   Os tempos de cenas e legendas são marcados em cima desses áudios. Áudio não vai para o git.
   **Narração pelo ElevenLabs (sempre a mesma voz e os mesmos ajustes por tipo):** `node scripts/narrar.mjs <nome>` (em `templates/`)
   lê o Texto da narração do roteiro e grava `audio/<tipo>/<nome>/narracao.mp3` + `palavras.json` e `public/<nome>/narracao.mp3`.
   Voz e ajustes em `templates/scripts/voz.json` (`musica` e `games`; `voice_id` de `--vozes`). A chave fica só na variável
   `ELEVENLABS_API_KEY` do PC do usuário: nunca no código, no git nem no chat. Narração antiga nunca é apagada (vira `narracao_antiga_*.mp3`).
5. Depois da aprovação e dos áudios: anime, renderize e confira.

## O que vai para o git
- O repositório é só a ferramenta para aprender a criar e editar vídeos: templates, scripts, regras e modelos.
- **Nunca** vão para o git: roteiros, áudios, tempos de áudio (`audio/`), vídeos e ideias de edição (`edicoes/<nome>/`).
- Commit + push só quando mudar a ferramenta (código de animação, scripts, regras).
- Legendas e etiquetas de cada vídeo ficam em `templates/public/<nome>/texto.json` (fora do git), lidas por `useTexto("<nome>")`
  (`templates/src/videos/texto.ts`). Nunca escrever o texto da narração dentro do código.

## Entrega: uma versão só (usuário, 05/12/2026)
- **História de música:** só `out/<nome>/<nome>_com_musica.mp4` (narração + música por baixo, ~-16 dB sob a voz, sobe no
  final). Não fazer mais a versão sem música.
- **Games:** só `out/<nome>/<nome>_sem_musica.mp4` (só a narração; nada de música por baixo).
- Como: renderize o vídeo mudo uma vez, renderize o áudio (composição `<Nome>Audio` com `musica: true` na música, `false` nos games,
  `--codec aac`) e junte com o ffmpeg do Remotion: `-map 0:v:0 -map 1:a:0 -c copy`. Exemplo completo: `videos/lovely3d/`.
- Os áudios vão em `templates/public/<nome>/` (fora do git) para o Remotion ler.
- **Página do vídeo:** `out/<nome>/postagem.txt` com Título, Descrição e Hashtags do roteiro, prontos para colar.
  Gere com `node scripts/postagem.mjs <nome>` (em `templates/`; sem nome = todos os vídeos de `out/`).

## Estilo de animação (padrão)
- **Bonecos 2D chapados num mundo 3D** (three.js + Remotion), personalizados para cada história: cenário, luz, câmera e bonecos próprios.
- Partir de `templates/src/videos/pisa/` (2D em 3D) e copiar para `templates/src/videos/<nome>/`. Guia do estilo: `referencias/estudo-estilo/STYLE_BIBLE.md`.
- O 2D puro em SVG (`videos/lovely/`) fica só como versão rápida, se o usuário pedir.

### Estilo próprio (personagens "fofo" redondos) — padrão (confirmado de novo em 04/12/2026)
O usuário testou o corpo anime natural e o estilo HQ e achou "bugado"/diferente das referências: o padrão é o redondo.
- Cabeça grande, tronco curto e largo, perna curta: `build: "chibi"` (automático com `fofo: true`); olhos ovais,
  bochecha rosada, cabelo em tufos com franja, textura de lápis leve, `Acabamento` por cima do 3D.
- Os testes natural/HQ foram apagados a pedido do usuário: não criar nem mostrar de novo.
- **Sem sentar** em nenhum estilo (o usuário pediu para tirar): em pé ou andando; banco/cadeira = em pé na frente.
- Fundos **pintados**: céu de pincelada (`ceuTex`), copas de folhas em cartões cruzados (`arvore`), chão com risquinhos e
  folhas (`chaoTex`), partículas `folhas`/`vagalumes`. Luz quente de contra-luz sempre que der.
- Roupa sempre com detalhe: costura/punho/barra canelada, gola, estampa simples (`onda`, `estrela`, `listras`, `coracao`;
  nunca logo), tênis com sola e faixa, calça `jeans`/`barra`, cachecol `xadrez` no frio.

### Kit compartilhado (`templates/src/videos/comum/`) — usar em todo vídeo novo
Confira tudo na folha `Elenco` (dentro de `templates/`: `npx remotion still src/index.ts Elenco ../out/elenco_musica.png --frame=0`;
`--frame=1` = games, close HD, telas e paletas; `--frame=2` = expressões novas, andar, sentar, agachar, mãos;
`--frame=3` = personagens novos).
1. **Expressões a cada fala:** `comum/toon.ts` substitui o `toon.ts` copiado (mesma API). O rosto troca junto com a legenda;
   nunca a mesma expressão por mais de 2 legendas. Novas: `blush`, `shy`, `love` (brilho), `cry` (lágrima), `surprised`,
   `sweat` (gota), `annoyed` (marca de raiva), `sleepy`, `determined`.
2. **Enquadramento variado:** `comum/enquadra.ts` → `plano("close" | "rosto" | "meio" | "pernas" | "baixo" | "aberto" | "ombro" | "detalhe", pés, ângulo)`.
   No máximo 2 planos abertos seguidos e um close/rosto/detalhe a cada 3 frases (`conferePlanos`). Fora do plano aberto,
   o personagem ocupa pelo menos 1/4 da altura da tela.
3. **Uma cor por cena:** `comum/clima.ts` → `PALETAS` (noite_azul, neon_roxo, piscina_ciano, teatro_vermelho, carro_noite,
   amanhecer_rosa, tarde_dourada, cozinha_creme, neve_lilas). A cor muda com o momento da história; duas cenas seguidas
   nunca com a mesma paleta (`conferePaletas`). O `destaque` da paleta vira a cor da capa e do banner.
4. **Telas e objetos em close:** `comum/telas.ts` → `celular(g, chat | bloqueio | mapa | passagem | tocando)` e `ingresso`.
   Toda virada da história que passa por um objeto (mensagem, ligação perdida, localização, passagem, ingresso) ganha um
   plano `detalhe` com a tela. Sem logo de app real.
5. **O casal se toca:** poses `reach` (dar a mão: um com `reach: 1`, o outro com `reach: -1`, ~0.55 m de distância),
   `hug` (braço no ombro; quem abraça fica um pouco atrás) e `give` (entregar `ticket`, `phone` ou `flower`).
   Pelo menos uma cena de contato por vídeo de música.
6. **Clima em toda cena:** `particulas("neve" | "chuva" | "bolhas" | "luzinhas" | "poeira" | "petalas" | "notas", t, área)`
   no `stage()` do `cast.ts`. Nenhuma cena sem pelo menos um tipo.
7. **Cenários prontos** (`comum/kitcenarios.ts`): `quarto` (janela da cidade com chuva/neve, cama, mesa, abajur,
   relógio com a hora da história, pôster, planta, luzinhas), `carro` (de frente pelo para-brisa, cidade em bokeh),
   `piscina` (quintal com varal de luzinhas), `ruaNeon` (letreiros e lanternas; `neve` = true), `teatro` (cortina,
   holofote, plateia, `lugares.cadeira14`), `cozinha`. Cada um devolve `glows`, `lugares` (onde pôr os bonecos) e
   `cameras` sugeridas. Usar no `world.ts` com `(k, p) => lam(k, () => p)`; personalizar cores/objetos por história.
   Conferir: composição `Cenarios` (`--frame=0..5`).
8. **Toda cena tem:** uma luz prática visível (abajur, poste, neon, holofote, farol), um fundo com profundidade
   (janela da cidade, plateia, rua comprida), 3+ objetos que contam algo da história (relógio com a hora certa,
   celular, ingresso, mala) e, quando a câmera deixar, algo em primeiro plano (capô, planta, batente, encosto de poltrona).
   Cenários prontos novos: `estacao` (trem com portas), `aviao` (`ceu`: noite/dia/por), `praia` (de noite, fogueira, píer),
   `terraco` (cidade embaixo), `pontoOnibus` (chuva, poças), `festa` (balões, bolo, globo de luz).
9. **Nunca corte seco entre lugares** (`comum/transicoes.ts`): `seguirObjeto` (a câmera vai atrás da mensagem, do
   ingresso, da gota, da nota musical de um cenário ao outro), `atravessar` (entra pela janela/porta/para-brisa e sai no
   próximo lugar) ou `chicote` (giro rápido com borrão). A troca de cenário acontece no meio do movimento.
10. **A luz muda com a emoção:** `paletaNoTempo` troca a paleta (céu, luz, sombra, destaque) em ~1 s no momento em que a
    história vira (ex.: quarto azul → dourado quando ele decide ir).
11. **Objeto que volta:** todo vídeo escolhe um objeto que aparece no começo e no fim com outro sentido (relógio 23:41 →
    03:00, cadeira vazia → ocupada, localização sem mensagem → outra localização). Combina com o final em eco da narração.
12. **Clima acompanha o sentimento:** `climaNoTempo` sobe/desce a quantidade de partículas e a velocidade
    (chuva para no encontro; neve em câmera lenta no clímax).
13. **Quadro dentro do quadro:** pelo menos um plano por vídeo filmado através de janela, porta, espelho ou para-brisa
    (`moldura(b, m, "janela" | "porta" | "espelho" | "parabrisa", cam)`).
14. **Boneco vivo:** parado sempre com `idle: t` (respira, cabeça e peso balançam); falando com `fala` (`falaNoTempo` das
    palavras ou `falaDoAudio` do `visualizeAudio`); fundo escuro com `rim` (borda de luz) para a roupa preta não sumir.
15. **Mãos e reações:** `maos` (`bolso`, `cruzados`, `orelha` no fone, `rosto`, `boca`, `acenar`, `nuca`, `peito`),
    `sinal` em cima da cabeça (`coracao`, `exclamacao`, `pergunta`, `reticencias`, `nuvem`, `nota`, `zzz`, `brilho`, com
    `sinalT` para o pop), `pulo` e `encolher` (vergonha/frio). Pelo menos 3 poses de mão diferentes por vídeo.
15b. **Fone (usuário, 10/12/2026):** no pescoço o arco passa atrás da nuca e as conchas ficam deitadas nos ombros (nunca
    faixa azul na frente do peito). Ouvindo música = fone NA ORELHA: `fone: "orelha"` (automático com `maos: "orelha"`;
    `foneCor` para quem não tem `headphones`) + `...ouvindo(t, bpm, seed)` de `animacao.ts` (cabeça marca a batida,
    segura e estala, nota em cima). Exemplo: composição `OuvindoMusica` (6 s: põe o fone e curte).
16. **Clima na roupa:** `vento` (cabelo/pontas), `molhado` (gotas + roupa escura), `neve` (neve no ombro e na cabeça),
    `guardaChuva` (cor); `jeito` de andar `largado` (triste) ou `saltitante` (feliz).
17. **Cenários pintados novos:** `parqueOutono`, `campoFlores` (noite azul), `bosquePorDoSol` (contra-luz laranja),
    `quartoManha` (feixe de sol), `cafeChuva`, `telhadoEstrelas`, `plataformaNeve`, `ponteRiacho` (verão, cúmulo),
    `tremNoite`, `posteBanco` (cone de luz no muro), `balancoMar`, `escadaNuvem`, `pierNevoa` (névoa, luto).
    Conferir todos na composição `Cenarios` (`--frame=0..39`, 39 = moldura), já com contorno de tinta e boneco integrado.
18. **Boneco dentro do mundo, não colado** (`comum/integra.ts`): `bonecoMesh(o, opts, LUZ_CENARIO[nome].cor, 2, .forca)`
    (tinta da luz do cenário + névoa), `sombraContato` embaixo dos pés, `rim` = `LUZ_CENARIO[nome].rim`, cartão sempre
    virado para a câmera (`olheParaCamera`). A luz da cena (hemisférica) também vem de `LUZ_CENARIO`: a luz se adapta ao
    cenário. Feixes de luz (`raioDeLuz`) e recortes pintados ficam fora do contorno (`userData.noink` → camada NOINK).
19. **Corpo inteiro (sem sentar no estilo natural):** andar com `mode: "anda"` (pé quase no chão, sem pulinho; `bodySide` para andar de perfil),
    `senta` (use `sentarEm(alturaDoAssento)`), `chao` (perna cruzada), `agacha`, `ajoelha`. Nunca `march`/`stroll` no casal.
20. **Mais expressões:** `linha`, `olhaLado`, `olhosGrandes`, `apaixonado`, `estrelas`, `emburrado`, `choro`, `piscadinha`,
    `pensativo`, `envergonhado`, `assustado`, `feliz`, `gatinho`, `tedio`, `olhaBaixo`. Mãos novas: `paz`, `pazDupla`,
    `camera`, `segurar`. Sempre `...vida(t, o.seed)` (respira, pisca sozinho e o traço do lápis "ferve" a cada 3 quadros).
21. **Sem mascote/pet:** não colocar o pintinho Pipo (`mascote`/`pipo`) nem outro bicho de estimação nos vídeos.
22. **Animação com cara de desenho, não de IA** (`comum/animacao.ts`): o boneco anda "em dois" (`emDois`, 12 desenhos/s;
    câmera, carros e luz ficam lisos); passo com 8 desenhos (`fasePasso`); movimento de pose em pose com segura
    (`chaves`), nunca seno infinito; antecipação (`antecipa`) e passa-do-ponto (`assenta`); cabelo/cachecol/capa atrasados
    (`ventoAtrasado`); `tremor` para frio/nervoso; cada personagem com ritmo próprio (nunca piscam/respiram juntos).
23. **Cena viva** (`comum/CenaViva.tsx` + `comum/movimento.ts`): use `<CenaViva nome t elenco cam />` nos vídeos. Lugar
    com movimento TEM movimento: rua com carros (`transito`, farol à noite) e gente andando (`calcada`, figurantes
    dessaturados, de costas quando vão para longe, guarda-chuva na chuva), semáforo trocando, neon falhando, chuva,
    neve, pétalas, fumaça, estrela cadente, nuvem passando. Chão molhado/água: reflexo do casal e dos figurantes.
    Sempre 2+ pessoas no quadro quando a cena é na cidade (o casal nunca está numa cidade vazia).
24. **Cenários novos (kitcidade.ts, das referências):** `cruzamento` (cidade à noite, trânsito), `ruaNoite` (rua estreita,
    postes com fios, máquina de bebidas, estrela cadente), `ruaChuva` (letreiros, chão espelhado), `cerejeira` (muro azul,
    banco, pétalas), `cabanaNeve`, `vilaOutono` (feira), `vilaNevoa` (vista de cima, abertura/fechamento), `corredorAzul`,
    `portaNuvens`, `quartoGamer`, `lojaConveniencia` (games: vultos lá fora), `abrigoOnibus` (games de sobrevivência),
    `campoPorDoSol`, `trilhoNevoa`. Use `TODOS_CENARIOS`/`LUZ_TODOS` (kitcidade.ts). Conferir: `Cenarios` (`--frame=0..50`,
    50 = moldura); demonstração em movimento: composição `Vivo` (18 s).
24b. **Cenários de vida comum e de época (usuário, 09/12/2026):** `kitvida.ts` → `salaCasa` (sofá, TV acesa, porta-retratos),
    `garagem` (lâmpada pendurada, carro velho, ferramentas), `salaAula` (lousa, carteiras, sol na janela), `quartoHospital`
    (monitor, soro, flores), `parqueDiversoes` (roda-gigante, barracas, `lugares.espelho` = espelho torto). `kitepocas.ts` →
    `castelo`, `vilaMedieval`, `florestaTochas`, `cidadeFutura`, `nave`, `laboratorio`. Todos já estão em `TODOS_CENARIOS`.
    Roupa de época: `roupaDeEpoca(GAROTO | GAROTA | extra, "medieval" | "futurista" | "acao")` (`musica.ts`).
24c. **Músicas sombrias (rock pesado, emo, metal, rap/trap triste, luto, depressão; usuário 09/12/2026):** `kitsombrio.ts` →
    `cemiterio` (`lugares.tumulo` = lápide com flores), `beco` (chuva, lâmpada falhando, neon vermelho), `florestaMorta` (lua
    vermelha, fogo-fátuo), `casaAbandonada` (luar pela janela quebrada, vela, móveis cobertos), `quartoEscuro` (03:00, só a TV
    chiando) e `palcoRock` (holofotes, fumaça, plateia em silhueta). Paleta fria e dessaturada com UMA cor forte numa luz
    prática. Roupa: `roupaDeEpoca(o, "sombrio")` (o garoto mantém o fone azul). Metáfora do que a música fala (medo,
    depressão, raiva): `EXTRAS.sombra` (o garoto todo preto, cara de vilão; `expr: "zombie"` = olho vermelho), que
    persegue/encosta nele e some no fim. Mesmo sombrio, a história fecha com uma saída (luz, alguém, um objeto) se a letra deixar.
25. **Transições pintadas** (`comum/TransicaoPintada.tsx`): `<Pincelada u cor />` ou `<FolhaPassa u />` (troca de cenário em
    u = 0.5); nunca corte seco nem fade simples entre cenários.
26. **Personagens novos:** extras `moletomVerde`, `casacoVermelho`, `colegial`; games `encapuzado` (`hat: "capuz"`, `capa`),
    `bruxa` (`hat: "bruxa"`), `cavaleira`, `maga`. Peças novas: `capa`, `saia` (com `xadrez` = saia xadrez), `gravata`.
27. **Braços (usuário, 05/12/2026):** não usar `maos: "cruzados"` (fica estranho no boneco redondo). Mão no bolso, no peito,
    acenando ou solta.
28. **Arma aparece:** `prop: "pistol"` = um braço para o lado com a pistola de perfil na mão (cano para fora, cabo para baixo).
    Com `facing` ±1 o braço mira reto para aquele lado. Nunca a arma escondida na frente do peito.
    A mão e o cano cabem inteiros no desenho do boneco (600 de largura): arma cortada na borda não pode.
29. **Olho vermelho dentro do olho:** zumbi/monstro usa `olhos: "#ff2a1e"` no Outfit (íris vermelha + brilho só em volta do
    olho). Nunca brilho solto em cima do rosto (fica fora do olho).
30. **Vilão com cara de vilão:** `vilao: true` no Outfit = sem bochecha rosada, pálpebra pesada, sobrancelha em V, olheira e
    sorriso de canto (o sorriso fofo vira sorriso de lado). Todo vilão usa; os heróis seguem fofos.
31. **Colisão: nunca atravessar nada.** Os bonecos nunca entram, atravessam nem somem dentro de muro, parede, banco,
    caixa, balcão, carro, poste ou outro objeto do cenário, nem um dentro do outro (o cartão de um não corta o do outro).
    Antes de animar quem anda, confira o caminho inteiro (`onde(t)` do começo ao fim da cena) contra a geometria do
    cenário (`box`/`banco`/`poste` em `kitcenarios.ts`/`kitcidade.ts`) e deixe ~0,4 m de folga de cada objeto e entre os dois.
    Quem vai embora sai pela calçada/caminho livre ou pela lateral da tela, nunca para dentro de uma parede. Andando lado a
    lado, ~0,55 m entre eles. Confira em quadros do começo, meio e fim de cada cena com movimento.
32. **De costas = indo embora devagar, com a câmera recuando.** Boneco de costas (`back: true`) só andando para longe da câmera,
    aos poucos (ficando menor), nunca parado de costas nem andando de lado. A câmera acompanha recuando devagar
    (`empurra(cam, t / d, -0.12)`), sem corte. De costas o corpo inteiro vira: sem estampa, bolso, cordões nem botões; capuz
    caído nas costas; o fone mostra só o arco atrás da nuca e a beirada das conchas nos lados (as conchas ficam na frente).
33. **Close sem cortar a cabeça (bug do RE9, usuário 05/12/2026).** No close/rosto a cabeça inteira cabe no quadro, com
    folga entre o topo do cabelo e a etiqueta amarela; a etiqueta nunca fica em cima do cabelo nem do rosto. Boneco fofo
    adulto: rosto em y ≈ 1,0 e topo da cabeça ≈ 1,3 (× escala); criança (`build: "kid"`): câmera a ≥ 2,8 m, y 0,9, olhando y 0,8,
    fov ≥ 40. Nunca câmera a menos de ~1,3 m de um adulto ou ~2,5 m de uma criança.
34. **Boneco nunca dentro de móvel do cenário (bug do RE9: Leon dentro da maca).** Antes de pôr alguém, leia no `world.ts`
    as caixas daquele set (macas, balcões, mesas: `B(x0, y0, z0, x1, y1, z1)`) e deixe o boneco ≥ 0,4 m fora delas
    (meia largura do cartão ≈ 0,3 m × escala). Se não cabe, mude o boneco de lado, nunca deixe a caixa cortar o corpo.
35. **De mãos dadas sem braço por cima do outro (bug do RE9: braço da Grace na Emily).** Com `reach`, a distância em x entre os
    dois é ≥ 0,8 m (adulto + criança ou adulto + adulto fofo); as mãos se encontram no meio e o braço não cruza o corpo do outro.
    Quem fica atrás do par não fica escondido atrás de um deles: ponha de lado, com ≥ 0,6 m de folga.
36. **Conferir em still antes do render:** todo close, toda cena com móvel perto de boneco e toda cena com `reach` ganha um
    still; procurar cabeça cortada, etiqueta no rosto, boneco cortado por objeto e braço atravessando outro boneco.
37. **Mais fluido, sem cara de IA (estudo do @nandupal_anime, usuário 09/12/2026).** O que deixa o desenho "vivo" lá não é
    movimento liso o tempo todo, é ritmo: (a) **segura e estala** — a pose fica parada (só respira/boil) e muda rápido em
    3 a 6 quadros, com antecipação antes e passa-do-ponto depois; nunca tudo deslizando junto; (b) **o boneco em dois**
    (`emDois`) e o traço fervendo (`vida(t).boil`), a câmera lisa; (c) **close e corte no tempo da emoção** — no susto/
    revelação, corte seco para um close ou um empurrão rápido de câmera (`chicote`), não pan lento; (d) **quadro de
    impacto** (`<Impacto de={q} />` de `comum/Efeitos.tsx`: clarão de 2 quadros + linhas de velocidade); (e) **fundo da
    emoção** (`<FundoEmocao de ate simbolo cor />`: cor chapada com "?", "!", coração, gota, raio ou nuvem, o boneco pelo
    buraco) em reação forte, por 1 a 2 s; (f) **rosto exagerado** na reação (`olhosGrandes`, `assustado`, `annoyed` com
    marca de raiva, `sweat`, `choro`) e voltando ao normal; (g) **ação em ciclo curto** de 3 a 4 desenhos (bater, mexer,
    correr) com respingos/partículas soltas; (h) `<Tremor>` na batida. Por vídeo: pelo menos 2 impactos, 1 fundo de
    emoção e 3 closes de reação. Nada de câmera flutuando sem motivo nem rosto parado por mais de 2 legendas.
    **Estilo padrão dos vídeos novos (usuário escolheu, 09/12/2026).** Ferramentas (`comum/animacao.ts` + `CenaViva`):
    `estalo(t, t0)` (segura → recua → estala em ~4 quadros → assenta), `amassaEstica(t, [{ t, tipo: "amassa" | "estica" |
    "pousa" }])` em `Ator.escala` (squash & stretch a partir da sola, volume constante, troca "em dois"), `Ator.inclina`
    (corpo inclinado no susto/corrida) e `camCortes(t, [{ t0, cam, empurra, treme }])` (câmera por cortes secos com
    empurrão de 3 a 8% e tremor curto; nada de deslizar entre planos). Close de reação = câmera a ≥ 2,2 m, fov 38, olhando
    y ≈ 1,0 (cabeça inteira). Exemplo completo: composição `EstiloNandupal` (`videos/nandu/EstiloNandupal.tsx`, 8 s).
    **Choro de anime (usuário, 09/12/2026).** Nunca usar a lágrima-palito antiga: o choro tem 3 tempos com expressões
    próprias em `toon.ts`: `marejado` (olho molhado com brilho e água na pálpebra, gota no canto: segurando o choro),
    `chorando` (rios que ondulam até o queixo e pingam) e `berreiro` (cachoeira de anime com respingos). Junto: `soluco(t,
    forca)` (`animacao.ts`) em `encolher`, `headTilt` e no `Ator.escala` (tranco do corpo), `blink: false`, cabeça
    baixando, mão no peito ou limpando o rosto (`maos: "rosto"`), e `<FundoEmocao simbolo="nuvem">` no berreiro.
    Exemplo: composição `ChoroAnime` (6 s).
    **Fluidez automática no `CenaViva` (padrão; `fluido: false` desliga):** quem se move inclina para onde vai, cabelo e
    roupa ficam para trás (`vento`), estica na subida/queda, amassa ao frear e, acima de 2,4 m/s, deixa rastro de 2 cópias
    (smear). Não precisa animar isso à mão; só use `inclina`/`escala` para atuação (susto, choro).
38. **Ferramentas de IA de animação (estudo de 63 repositórios, usuário 09/12/2026):** `referencias/ferramentas-ia/REPOS.md`.
    A RX 580 (AMD, sem CUDA) não roda os geradores de vídeo, e eles redesenham o personagem (fere 29-33 e 50-55): não usar.
    Licença não comercial (Wav2Lip, OpenPose, SMPL-X, rosto do LivePortrait) nunca entra em vídeo do canal. RIFE/interpolação
    nunca no boneco (desfaz o "em dois"). Vale: MediaPipe (CPU) para tirar atuação de um vídeo do usuário e o video2x
    (Vulkan) para upscale, depois de testar. Repositório com 0-2 estrelas: ler o código antes de rodar.
O roteiro (`roteiros/MODELO.md`) tem o bloco **Plano visual** e as colunas de plano e transição para isso.

## Regras de animação (lista do usuário, 05/12/2026) — 55 regras (cada linha do usuário = uma regra)
Valem para todo vídeo, junto com o kit acima. Antes de entregar, confira cada cena contra esta lista.
**Lista completa: `regras-animacao.md` (520 regras em 32 categorias, cada uma com a classificação Obrigatória / Condicional /
Artística / Automática / Manual).** As 55 abaixo são o núcleo. Antes de animar, leia no arquivo as categorias que a cena usa
(andar → 06 e 07; pulo → 08; luta → 09; rosto → 10; roupa/cabelo → 11; cenário → 12 e 28; câmera → 13; cartão 2D no 3D → 14;
fala → 19; luz/efeitos → 20; atuação → 25; vilão → 32) e confira a cena contra elas antes de entregar (categoria 29).

### A. Tipos de animação que o kit precisa cobrir
1. Animações com armas.
2. Animações com objetos nas mãos.
3. Interação com portas e móveis.
4. Movimentos em escadas.
5. Animações de natação.
6. Movimentos em diferentes terrenos.
7. Animações cinematográficas.

### B. Toda animação (cada movimento)
8. Posição inicial identificável.
9. Movimento contínuo.
10. Posição final identificável.
11. Duração definida.
12. Compatibilidade com outros movimentos (um emenda no outro sem salto).
13. Ausência de deformações.
14. Sincronização com o deslocamento real do personagem (o passo acompanha o quanto ele anda; pé não escorrega).

### C. Personagem 2D dentro do mundo 3D
15. **Profundidade:** o personagem respeita o eixo Z do mundo.
16. **Colisão:** o corpo interage com os objetos 3D (kit, regra 31).
17. **Gravidade:** acompanha a física do cenário (no chão, cai quando pula, nada fica no ar).
18. **Sombra:** acompanha a posição dos pés (`sombraContato`).
19. **Iluminação:** combina com o ambiente (`LUZ_CENARIO`).
20. **Câmera:** preserva a leitura visual do personagem.
21. **Escala:** coerente com os objetos (porta, banco, carro).
22. **Oclusão:** objetos podem passar na frente do personagem.
23. **Orientação pelo movimento (regra especial):** nunca deixar o personagem sempre virado para a câmera sem considerar
    para onde ele anda; a vista certa sai da direção do movimento em relação à câmera. O personagem precisa de desenho para:
24. Frente (`facing: 0`).
25. Costas (`back: true`, kit, regra 32).
26. Lateral esquerda (`bodySide` espelhado).
27. Lateral direita (`bodySide`).
28. Diagonais (`facing: -1 | 1` = 3/4 de frente; 3/4 de costas ainda não existe no kit: até existir, evite o movimento
    que pediria essa vista).

### D. Personagem
29. Manter o mesmo design durante toda a animação.
30. Não alterar rosto, cabelo, roupas ou proporções.
31. Preservar o estilo de desenho.
32. Manter a espessura dos contornos.
33. Evitar deformações involuntárias.

### E. Cenário 3D
34. O cenário mantém sua geometria.
35. Objetos não desaparecem nem mudam de posição sem motivo.
36. Iluminação coerente com o ambiente.
37. Perspectiva e profundidade consistentes.
38. Sombras compatíveis com a posição do personagem.

### F. Movimentação
39. Movimentos naturais e contínuos.
40. Pés tocam corretamente o chão.
41. O personagem nunca flutua.
42. Respeitar aceleração e desaceleração (começa e para devagar: `chaves`, `assenta`).
43. Sem teletransporte entre quadros.
44. Manter proporções durante os movimentos.

### G. Integração 2D + 3D
45. O personagem respeita a perspectiva do cenário.
46. Fica na frente ou atrás dos objetos corretamente.
47. Sombras acompanham seus movimentos.
48. Respeita a escala dos objetos.
49. A câmera considera o personagem e o cenário.

### H. Regras para a IA
50. Não redesenhar o personagem a cada quadro.
51. Não modificar roupas ou acessórios.
52. Não alterar o cenário sem pedido do usuário.
53. Não criar membros extras.
54. Não mudar a direção do movimento aleatoriamente.
55. Manter continuidade entre os quadros.

## Personagens: dois tipos de história
Cada roteiro diz no topo se é **música** (`roteiros/musica/`) ou **games** (`roteiros/games/`).

### História de música: casal só se a música for de casal (usuário, 09/12/2026)
- **Antes do roteiro, decidir do que a música fala.** Se é de amor, namoro, término ou saudade de alguém amado → o **casal**.
- **Se não é sobre casal** (pai e filho, amizade, solidão, se sentir estranho, sonho, vencer, perder alguém, raiva,
  ansiedade, crescer) → **outra história**, sem o casal: o **garoto** como protagonista (o mesmo de sempre, vira série)
  com quem a música pede (pai, mãe, amigo, irmão, criança, chefe, um rival, uma sombra/monstro como metáfora).
  A garota só aparece se a música pedir alguém assim, e não como par romântico.
- Mesmo tema da música, vida comum: casa, garagem, escola, hospital, parque, trabalho (cenários do kit, ver `kitvida.ts`).
- Música de outra época ou gênero (ação, medieval, futurista): o personagem troca de roupa conforme a época com
  `roupaDeEpoca(o, "medieval" | "futurista" | "acao")`, mantendo rosto, cabelo e um detalhe azul no garoto;
  cenários de época em `kitepocas.ts` (castelo, vilaMedieval, florestaTochas, cidadeFutura, nave, laboratorio).
- Estudo que embasa a regra: `referencias/canais/CANAIS.md` → "Referência externa: @animasolutions_".

### História de música: personagens fixos (sempre os mesmos)
- **O garoto:** moletom preto com capuz e fone de ouvido **azul** no pescoço.
- **A garota:** cabelo **preto**, meio grande (passando dos ombros).
- Só muda a roupa por cima quando a cena pede (cachecol, casaco na neve), nunca o moletom preto, o fone azul nem o cabelo preto.
- **Outros personagens** (um segundo garoto, outra garota, figurantes): roupa e estilo livres, escolhidos por história,
  mas sempre bem diferentes dos dois principais (nada de moletom preto, fone azul nem cabelo preto meio grande).
- Kit: `comum/musica.ts` → `GAROTO`, `GAROTA` (rosto fixo: `seed` 3 e 5), `EXTRAS` (amigo, amiga, rival, mae, pai,
  crianca, chefe) e `roupaDeClima(o, "frio" | "neve" | "chuva" | "verao" | "festa" | "noite")`.

### História de games: roupas copiadas do jogo
- Os bonecos usam a **roupa, as cores e o cabelo do personagem do jogo** (ex.: jaqueta, colete, uniforme, arma na mão),
  sempre no traço do canal (boneco 2D chapado, contorno preto). Não usar o casal fixo da música.
- Nada de logos nem arte oficial do jogo copiada; o visual é desenhado por nós. Única exceção: o quadrado do banner de games
  (ver "Banner e capa").
- Figurantes e inimigos também seguem o visual do jogo.
- Kit: `comum/games.ts` → `ARQUETIPOS` (soldado, policial, aventureira, heroi, sobrevivente, cavaleiro, piloto,
  sobreviventeGarota, agente, loira, guerreira; `manga` = manga longa de outra cor) e
  `vestirDeJogo(base, { cores e peças do personagem })`. Peças: `colete`, `coldre`, `luvas`, `ombreira`, `barba`,
  `cinturao`, `mochila`, `aberta`, `gola`, `cachecol`, `glasses`; penteados `tufos`, `espetado`, `rabo`, `long`, `bob`.
  Mesmo estilo próprio (`fofo: true`).

## Marca
- **Não usar @FoxFrame** (nem nenhuma outra marca de canal) em vídeos, textos ou arquivos deste repositório.

## Regras de conteúdo
- **Música: contar a história que a própria música canta.** A história vive o tema e o sentido da letra; não inventar um final
  que contradiga a música. Pode ser uma "leitura" da música numa vida comum (ex.: um pai e um filho para uma música sobre
  não poder chorar), desde que cada cena aponte para o que a letra diz. Pode e deve trazer fatos reais da música (ano, artistas, trilha, contexto), conferidos com fonte no roteiro.
- **Narração sempre profunda e contada pelos personagens:** narrar em terceira pessoa o que os personagens estão vivendo
  ("ela", "ele"), como uma história, e ir explicando o sentido mais fundo (o que a música quer dizer, a ironia do título,
  o sentimento por trás). Os fatos da música entram no meio da história, não como lista. Fechar com uma frase que toque quem assiste.
- Música: nunca a letra nem tradução verso por verso; contar com palavras próprias.
- **História detalhada e profunda (usuário, 09/12/2026):** toda história tem
  (1) um protagonista com nome e idade, (2) um **pulo no tempo** ("Aos 7 anos... Aos 15...") em que a mesma frase ou
  objeto volta com outro peso, (3) **um objeto concreto escondido** que só se revela no fim e muda o sentido da música
  (a coleira guardada, a carta que ele nunca jogou), (4) ações que mostram o sentimento sem nomear ("disse que ia
  comprar pão" e chorou na garagem), (5) uma dor universal em que quem assiste se reconhece, (6) o fim que responde ao gancho.
  Antes de escrever, listar no roteiro: tema da música, quem vive a história, o objeto escondido e a virada final.
- **Legenda (Descrição) no padrão que mais engaja (atualizada 09/12/2026 com o @ecoemcena.bs, 1,1 mi de views):**
  pergunta direta ("Já amou alguém que...?" / "E você, já...?" + 1 emoji) → a história em 2 a 3 frases com o objeto, o tempo
  (idade, "todo verão", "3 da manhã") e a virada → "Essa é a nossa interpretação de <Música> 🎧 <Artista>" → **pergunta de
  dilema "Comenta SIM ou NÃO 👇"** (comentar custa uma palavra) → "Segue pra não perder a próxima história ✨" → 5 hashtags
  (sempre `#significadodasmusicas`, mais música, artista, o tema em português e `#sad` quando for triste).
- **Abertura e fechamento do vídeo de música:** 2-3 s de cartão "<MÚSICA>" grande + "<Artista> · nossa interpretação" sobre um
  plano vazio com o objeto da história; em história de perda/saudade, pode começar pelo fim (2 s do clímax) e voltar com
  "Tudo começou com...". Música de casal/saudade fecha com o cartão "Você mandaria essa música para quem?". Estudo completo:
  `referencias/canais/CANAIS.md` → "@ecoemcena.bs, @ruasemsaida.ia e @mundoanimado01_".
  Componentes prontos: `<CartaoMusica de ate titulo artista cor />` e `<CartaoPergunta de ate pergunta />` (SIM/NÃO) ou
  `compartilhar={{ musica, artista }}` em `comum/Cartoes.tsx`. Exemplo com os cenários sombrios: composição `TesteSombrio` (15 s) — **estilo sombrio e cartões aprovados pelo
  usuário em 09/12/2026**. Vídeo com várias cenas 3D trocando: renderizar com `--concurrency=1` (com várias abas o
  Remotion estourou o tempo no `seekToFrame`).
- **Escolha da música:** muito conhecidas, de várias épocas e gêneros, e as pedidas nos comentários. O que mais viraliza nas
  referências: sad internacional (Chase Atlantic, Billie Eilish, Olivia Rodrigo) e romântica brasileira famosa (Luan Santana,
  Rubel, Marisa Monte, Marília Mendonça). Música famosa rende ~30× mais que história inventada.
- Personagens, cenários e textos originais. Nada de rostos reais nem logos. Capa de álbum/caixa do jogo só no card da capa (foto do Spotify / imagem do jogo).
- Vídeos de referência e vídeos do usuário não vão para o git (`*.mp4` está no `.gitignore`).

## Forma da narração (referência: shorts animados de casal com música)
**Ordem obrigatória de todo vídeo de música (usuário, 05/12/2026):**
1. **A história que a música canta:** a narração conta, com os personagens, o que a letra está contando.
2. **O refrão toca sozinho por um tempo** (~4 a 8 s): a narração para, a música sobe (~0 dB) e os bonecos encenam o refrão.
3. **Um fato real da música**, numa frase só (ano, artista, como foi feita, recorde), ligado ao personagem.
4. **Fim da história:** a narração fecha o que a letra conta, com o final em eco.
5. **A música fecha o vídeo:** depois da última frase, a música sobe e toca sozinha até o fim (~3 a 5 s), sem narração.
No áudio: a narração é cortada nos pontos 2 e 5 (`SPLIT`/`PAUSE` como no `LoveMeNot.tsx`), e o volume da música
(~-16 dB sob a voz) sobe nesses buracos. O roteiro marca na tabela de cenas onde entra o refrão e onde a música fecha.
Respeitando as regras de conteúdo acima, a narração segue este ritmo:
1. **Gancho de mistério nos 3 primeiros segundos**, com um objeto concreto e sem contexto
   (ex.: "Duas da manhã, ela mandou só uma localização. Sem nenhuma mensagem.").
2. **Personagens com nome próprio**, em terceira pessoa, vivendo o que a música canta.
3. **A música entra dentro da história** (ex.: "ele respondeu com uma música: <faixa>, do <artista>"),
   com o card da faixa (título, artista, ano) na tela nessa hora.
4. **Um fato real por vez, numa frase**, ligado logo ao personagem ("A banda escreveu em menos de um dia… Era ele inteiro.").
5. **Frases curtíssimas**: 2 a 5 palavras por legenda, corte rápido.
6. **Etiqueta amarela no topo com a frase-chave da cena**, repetida por várias legendas ("PÉ NO FUNDO.").
7. **Detalhes físicos que mostram o sentimento sem explicar** (o tempo cortado pela metade, o tênis que ele nem tirou, o "tudo bem." seco).
8. **Clímax: a música sobe e a narração para** por alguns segundos.
9. **Final em eco**: a última cena repete o objeto ou a frase do gancho, agora com outro sentido.
10. Sem CTA de outro canal; fechar com a frase que toque quem assiste.

## Banner e capa: obrigatórios em TODO vídeo
- **Banner no vídeo:** `<Banner>` (`templates/src/videos/comum/Banner.tsx`) desce no topo quando a música (ou o jogo) entra na história,
  dentro de um `<Sequence>` de ~4 s. Música: faixa, artista, "Álbum (ano)". Games: jogo, estúdio, "plataforma (ano)".
  Música: quadradinho = quadro do próprio vídeo (nada de capa de álbum nem logo). Ver o visual: composição `BannerDemo`.
  Música: card branco que desce no topo.
  Games (`tipo="games"`, estilo do usuário de 05/12/2026): card escuro arredondado embaixo (top 930, acima da legenda em 1430).
  Tem capa do jogo em pé (180x250), "🎮 JOGANDO AGORA", título grande branco MAIÚSCULO, "A HISTÓRIA" laranja e pílula
  "plataforma · ano" (`detalhe`). No rodapé do card: barra laranja em segmentos (`progresso` 0..1), "CAPÍTULO N" (`capitulo`)
  e "▶ PRESS START" piscando. Fora do card: cruz direcional e botões B/A com aro laranja.
  Quadrado do banner de games = foto da capa original do jogo (pedido do usuário, 05/12/2026), em
  `templates/public/<nome>/jogo.jpg` (fora do git). É o único lugar com arte oficial; desenho e capa do vídeo seguem nossos.
  **Sempre** buscar essa capa em todo vídeo de games (usuário, 05/12/2026): é a imagem do quadro de informações da página
  do jogo na Wikipédia em inglês. Listar com
  `api.php?action=query&titles=<Jogo>&prop=images` (arquivo "... box artwork"/"cover"), pegar a URL com
  `prop=imageinfo&iiprop=url|size`, baixar com curl e converter para `jogo.jpg` com o ffmpeg do Remotion.
- **Capa:** `out/<nome>/capa.png` (seção abaixo). Vídeo sem banner ou sem capa não está entregue.

## Capa (thumbnail)
- **Título do vídeo no topo de TODA capa (usuário, 05/12/2026, padrão do Instagram):** letra grossa MAIÚSCULA centralizada com
  contorno preto grosso, 2 a 4 linhas; o começo em branco e o final (a frase-chave) em amarelo. Ex.: "O PAI QUE ENSINOU" +
  **"A NÃO CHORAR..."**; "ELA SÓ QUERIA ELE QUANDO ELE" + **"NÃO APARECIA."**. Vem do gancho do Título do roteiro (a parte antes do "|").
  Componente `capa/TituloCapa.tsx`, já ligado em `Capa`, `CapaShort` e `CapaGame`: props `chamada` (branco) e `destaque` (amarelo)
  no `capa.json`/`capa_short.json`. Começa em y≈270 (dentro do corte 3:4), acima das cabeças; escolha um quadro de fundo com o
  rosto abaixo de y≈650 para o título não cobrir ninguém.
- **Música:** Still `Capa` (`templates/src/videos/capa/Capa.tsx`): quadro do nosso vídeo (o casal) em tela cheia e,
  embaixo, card "tocando agora" com a **foto da música no Spotify**, título, artista, barra de progresso e controles.
  Foto: `node scripts/capa-spotify.mjs <nome> <link da faixa no Spotify>` (em `templates/`) grava `public/<nome>/spotify.jpg`
  e põe `spotify` no `capa.json`. Props: `imagem`, `spotify`, `titulo`, `artista`, `cor` (tirada da arte), `atual`, `total`,
  `progresso`, `linha?` (frase em cima do card), `foco`.
  Render: `npx remotion still src/index.ts Capa ../out/<nome>/capa.png --props=public/<nome>/capa.json`.
- **Games (capa do Short do YouTube/TikTok, usuário 05/12/2026):** Still `CapaShort` (`templates/src/videos/capa/CapaShort.tsx`):
  quadro do nosso vídeo em tela cheia, uma legenda curta (o gancho) e o card "JOGANDO AGORA" do banner parado embaixo
  (top 1140, legenda acima das cabeças), com a capa original do jogo (`jogo.jpg`) no quadrado. Props em `public/<nome>/capa_short.json`
  (`fundo`, `jogo`, `titulo`, `detalhe`, `legenda`, `capitulo`, `progresso`, `foco`).
  Render: `npx remotion still src/index.ts CapaShort ../out/<nome>/capa.png --props=public/<nome>/capa_short.json`.
- **Games (alternativa, só se pedirem):** Still `CapaGame` (`templates/src/videos/capa/CapaGame.tsx`): cena do nosso vídeo em tela cheia
  e card "jogando agora" com a imagem do jogo (`node scripts/capa-jogo.mjs <nome> "<página do jogo na Wikipédia>"`), nome do jogo,
  "A HISTÓRIA", selo plataforma · ano, barra "CAPÍTULO" + "PRESS START". Props: `imagem`, `jogo`, `titulo`, `subtitulo?`, `plataforma`, `ano`, `cor`, `progresso?`, `linha?`, `foco`.
  Render: `npx remotion still src/index.ts CapaGame ../out/<nome>/capa.png --props=public/<nome>/capa.json`.
- `imagem` = um quadro do próprio vídeo **sem legenda** (`--props='{"semTexto":true}'`), em `templates/public/<nome>/`.
- O que importa fica entre y≈380 e y≈1640, dentro do corte 3:4 da grade do Instagram.

## Edições de vídeo (`edicoes/`)
Quando o usuário mandar um vídeo pedindo ideias de edição:
1. `node scripts/analisar_video.mjs <video> 2` (usa o ffmpeg do Remotion; precisa do `install.ps1` já rodado).
2. Leia `info.json` e os quadros de `edicoes/<nome>/quadros/`.
3. Preencha `edicoes/<nome>/ideias.md` com ideias concretas e com tempo (ex.: "0:04, cortar 1 s de pausa").
4. Mostre as 3 prioridades no chat. O `ideias.md` fica só no PC (fora do git).

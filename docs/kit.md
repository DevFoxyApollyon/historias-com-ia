# Kit de animação (itens 1-38)

Parte do CLAUDE.md movida para cá em 10/12/2026 (texto igual), para o CLAUDE.md ficar curto. Ler na hora de animar.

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

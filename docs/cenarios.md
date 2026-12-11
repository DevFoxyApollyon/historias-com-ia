# Cenários do kit (gerado por scripts/catalogo.mjs — não editar à mão)

68 cenários. `lugar` no molde = um dos lugares abaixo (y = altura do chão ali). Ver o visual: composição `Cenarios`.

- **quarto** — quarto 4.4 x 4 m: janela grande da cidade na parede do fundo, cama, mesa com abajur e relógio, pôster, planta, luzinhas
  lugares: `cama` [-1.3, 0.46, -0.6], `janela` [0, 0, -1.3], `centro` [0.2, 0, 0.2], `mesa` [1.2, 0, -1.1]; câmeras: aberto, janela
- **carro** — carro visto de frente pelo para-brisa (ele dirigindo); cidade em bokeh atrás. cor = lataria
  lugares: `motorista` [-0.4, 0.45, -0.45], `passageiro` [0.4, 0.45, -0.45]; câmeras: frente, aberto
- **piscina** — quintal com piscina acesa: deque, piscina 5 x 3.5 m, espreguiçadeiras, cerca de madeira, casa com janelas quentes, varal de luzinhas
  lugares: `naAgua` [0.6, -1.1, -1], `borda` [-1.2, 0, 1.3], `espreguicadeira` [3.4, 0.32, -0.6], `fundo` [0, -1.4, -1]; câmeras: aberto, rasante
- **ruaNeon** — rua estreita com letreiros neon verticais, vitrines acesas, lanternas de papel; neve = montinhos na calçada
  lugares: `meio` [0, 0, 0], `calcada` [-2.8, 0.15, -2], `fundo` [0, 0, -10]; câmeras: corredor, baixo
- **teatro** — teatro: palco com cortina vermelha, arco dourado, luzes de ribalta, plateia em degraus e holofote. Plateia cheia = figurantes do cast.ts sentados a…
  lugares: `palco` [0, 0.9, -4.2], `cadeira14` [1.86, 0.36, 1.7], `plateia` [0, 0, 1.7]; câmeras: plateia, vazia
- **cozinha** — cozinha clara: piso xadrez, azulejo, bancada com pia, armários, geladeira, janela de dia, luminária pendente
  lugares: `bancada` [-0.6, 0, -1], `mesa` [0.5, 0, 0.6], `geladeira` [1.2, 0, -0.9]; câmeras: aberto, tigela
- **estacao** — plataforma de metrô/trem: piso com faixa amarela, trem parado com portas, colunas, placa genérica, luz fria
  lugares: `beira` [0.6, 0, -0.6], `banco` [-2.2, 0.45, 2.8], `porta` [0, 0, -1.4]; câmeras: aberto, porta
- **aviao** — avião por dentro: corredor, fileiras de poltronas, janelinhas com céu, bagageiro
  lugares: `janela` [1.05, 0.5, -1.35], `corredor` [0, 0, 0.5], `ao_lado` [0.45, 0.5, -1.35]; câmeras: corredor, janela
- **praia** — praia de noite: areia, mar com reflexo da lua, píer de madeira, fogueira, coqueiros (folhas em lâmina)
  lugares: `fogueira` [-0.6, 0, 1.6], `pier` [4.7, 0.5, -8], `areia` [0.5, 0, 0]; câmeras: aberto, fogueira
- **terraco** — terraço/telhado: piso de concreto, mureta, caixa d'água, varal de luzinhas, cidade embaixo com janelas acesas
  lugares: `mureta` [-0.5, 0, -3.3], `sentado` [0.3, 0.9, -3.9], `porta` [-3.4, 0, 1.4]; câmeras: costas, frente
- **pontoOnibus** — ponto de ônibus na chuva: abrigo com vidro e banco, poste, poças, ônibus chegando (opcional no cast)
  lugares: `banco` [-0.4, 0.62, 2.4], `meioFio` [0.8, 0.15, 0.4], `rua` [0, 0, -2]; câmeras: rua, baixo
- **festa** — festa em casa: sala com balões, faixa de bandeirinhas, mesa com bolo, globo de luz, sofá
  lugares: `bolo` [0.4, 0, -1.4], `sofa` [-2.4, 0.45, 0.6], `pista` [0.6, 0, 0.6]; câmeras: aberto, bolo
- **parqueOutono** — parque de outono: caminho de terra, árvores laranja/amarelas, banco, poste, folhas no chão; céu dourado pintado
  lugares: `caminho` [0, 0, 0], `banco` [-1.85, 0.48, -1.5], `fundo` [0.2, 0, -6]; câmeras: caminho, banco
- **campoFlores** — campo de flores à noite: flores grandes pintadas (cartões), morros, céu azul com nuvens claras e lua
  lugares: `meio` [0, 0, 0], `fundo` [1, 0, -5]; câmeras: costas, baixo
- **bosquePorDoSol** — bosque ao pôr do sol: troncos altos escuros, contra-luz laranja forte entre eles, chão de folhas
  lugares: `meio` [0, 0, 0], `fundo` [0.5, 0, -5]; câmeras: frente, aberto
- **quartoManha** — quarto de manhã: o mesmo quarto, parede creme, janela de dia e feixe de sol cruzando até o chão (poeira no ar)
  lugares: `cama` [-1.3, 0.46, -0.6], `janela` [0, 0, -1.3], `centro` [0.2, 0, 0.2], `mesa` [1.2, 0, -1.1]; câmeras: aberto, janela
- **cafeChuva** — café num dia de chuva: janelão com chuva, mesinhas redondas com xícaras, luminárias pendentes, balcão e lousa
  lugares: `mesa` [-0.9, 0, -1.2], `mesa2` [1.1, 0, -1], `balcao` [1.6, 0, 1.4]; câmeras: janela, balcao
- **telhadoEstrelas** — telhado à noite: telhas inclinadas, chaminé, antena, céu de estrelas com lua e a cidade lá embaixo
  lugares: `telhado` [-0.4, 0.75, 0.2], `telhado2` [0.3, 0.75, 0.3]; câmeras: costas, lado
- **plataformaNeve** — plataforma de trem na neve à noite: plataforma com faixa amarela, trilhos com neve, cobertura com pilares, banco, poste
  lugares: `beira` [0.4, 0.81, 0], `banco` [-2.5, 1.26, 2.1], `meio` [-0.6, 0.81, 0.8]; câmeras: trilhos, plataforma
- **ponteRiacho** — ponte de pedra em arco sobre um riacho, morros verdes, nuvem cúmulo (verão, calmo)
  lugares: `ponte` [0.3, 2.6, -6], `margem` [3.2, 0, -1], `margem2` [-3.2, 0, -2]; câmeras: riacho, margem
- **tremNoite** — trem à noite por dentro: bancos azuis compridos, barras, janelas com cidade e lua; luz fria do teto
  lugares: `banco` [-0.95, 0.45, -1.6], `banco2` [-0.95, 0.45, -2.3], `corredor` [0.2, 0, -3]; câmeras: corredor, janela
- **posteBanco** — poste e banco junto a um muro de tijolos à noite: cone de luz quente no muro (solidão, espera)
  lugares: `banco` [0.4, 0.48, -1.45], `banco2` [1, 0.48, -1.45], `poste` [-0.6, 0, -0.6]; câmeras: frente, perto
- **balancoMar** — árvore grande com balanço de corda, gramado e mar ao fundo com nuvem (lembrança, infância, verão)
  lugares: `balanco` [-0.1, 1.02, -2], `gramado` [-1.2, 0, 0.6], `tronco` [1.6, 0, -1.4]; câmeras: frente, mar
- **escadaNuvem** — escada subindo um barranco gramado, postes com fios e um cúmulo gigante no céu (verão, decisão, caminho)
  lugares: `base` [0.2, 0, 0.8], `meio` [0, 1.6, -2.8], `topo` [0.1, 3.2, -7]; câmeras: baixo, topo
- **pierNevoa** — píer de madeira num lago com névoa, árvores secas e banco (luto, saudade, silêncio)
  lugares: `ponta` [0.2, 0.05, -5.2], `banco` [-0.6, 0.5, -6.1], `meio` [0.1, 0.05, -1]; câmeras: pier, lado
- **cruzamento** — cruzamento da cidade à noite: prédios de tijolo com janelas acesas, semáforos trocando, faixa de pedestre, árvores na calçada, postes; carros nas d…
  lugares: `esquina` [-4.7, 0.15, 6], `esquina2` [-4.05, 0.15, 6.1], `calcada` [-5.2, 0.15, -2], `faixa` [0, 0, 3.4]; câmeras: esquina, alto
- **ruaNoite** — rua residencial estreita à noite (lado japonês das refs): muros, casas com janela acesa, postes de concreto com MUITOS fios, poste de luz fria, máq…
  lugares: `meio` [0.2, 0, 0.5], `maquina` [-2.1, 0, -6.4], `poste` [2.4, 0, -2]; câmeras: rua, maquina
- **ruaChuva** — rua de comércio na chuva: letreiros verticais coloridos, máquinas de bebida, toldos, chão molhado espelhando luz; gente de guarda-chuva e carros co…
  lugares: `calcada` [-3.4, 0.12, 1], `calcada2` [-2.8, 0.12, 1.2], `meio` [0, 0, 0]; câmeras: rua, baixo
- **cerejeira** — muro de pedra azul com cerejeira florida por cima, dois lampiões e banco; pétalas caindo (noite azul, romance)
  lugares: `banco` [0.1, 0.48, -1.35], `banco2` [0.75, 0.48, -1.35], `muro` [-1.2, 0, -1.4]; câmeras: frente, baixo
- **cabanaNeve** — cabana na floresta de neve ao anoitecer: pinheiros nevados, janela e lampião quentes, pegadas, fumaça na chaminé
  lugares: `porta` [0.2, 0, -1.8], `trilha` [0.6, 0, 1.5], `arvore` [-2.4, 0, 0]; câmeras: trilha, perto
- **vilaOutono** — vila de outono com feira: casas enxaimel dos dois lados, rua de pedra, barracas com toldo e frutas, árvores laranja, morros coloridos e céu azul; g…
  lugares: `rua` [-0.4, 0, 2], `barraca` [-2.2, 0, -0.8], `meio` [0.3, 0, -3]; câmeras: rua, barraca
- **vilaNevoa** — vila na névoa vista de cima (abertura/fechamento): telhados, árvores, faixas de névoa, luz de manhã cedo
  lugares: `mirante` [0, 12, 8]; câmeras: cima, baixa
- **corredorAzul** — corredor azul (mistério, decisão): teto com globos de luz, portas dos lados com luz quente vazando, porta no fim
  lugares: `meio` [0, 0, -1], `porta` [0, 0, -13], `lado` [-0.9, 0, -2.6]; câmeras: corredor, fundo
- **portaNuvens** — porta sozinha no meio de um gramado, com hera, caminho de terra e cúmulos gigantes (esperança, recomeço)
  lugares: `caminho` [0.3, 0, -1.2], `porta` [0, 0, -3.4], `lado` [-1.4, 0, -2.6]; câmeras: frente, baixo
- **quartoGamer** — quarto gamer de dia: mesa com PC brilhando, monitor, cadeira, cama com gato de pelúcia, janelão com cidade
  lugares: `cadeira` [-2.1, 0.55, -1], `cama` [2.2, 0.62, -1.4], `meio` [0.2, 0, 0.2]; câmeras: quarto, mesa
- **lojaConveniencia** — loja de conveniência à noite: corredores de prateleira, geladeiras brilhando, lâmpadas tubulares, piso xadrez, vitrine escura (nos games: vultos lá…
  lugares: `corredor` [-0.2, 0, -2.4], `geladeira` [-0.8, 0, -6.6], `caixa` [1.9, 0, 0.2]; câmeras: corredor, lado
- **abrigoOnibus** — abrigo dentro de um ônibus/trailer (games de sobrevivência): banco, lampião aceso, latas, mochila, para-brisa com o anoitecer e vultos andando lá fora
  lugares: `banco` [-0.9, 0.45, -1], `chao` [0.1, 0, 0.4], `frente` [0, 0, -5.5]; câmeras: dentro, lampiao
- **campoPorDoSol** — campo no pôr do sol: sol enorme no horizonte, faixa de árvores escuras, capim alto no primeiro plano
  lugares: `campo` [0.2, 0, 0], `longe` [-1, 0, -6]; câmeras: campo, baixo
- **trilhoNevoa** — trilho de trem na névoa: poste de madeira com fios, capim, figura solitária (saudade, despedida)
  lugares: `trilho` [2.8, 0.16, -1], `beira` [1.2, 0, 0.4]; câmeras: trilho, lado
- **salaCasa** — sala de casa à noite: sofá, TV acesa na parede, abajur, porta-retratos da família, relógio, janela da cidade
  lugares: `sofa` [-1.9, 0, -2], `centro` [0.6, 0, -1.6], `janela` [1.6, 0, -3.9], `porta` [-2.6, 0, 1.2]; câmeras: sala, perto
- **garagem** — garagem à noite: lâmpada pendurada, carro velho, bancada com ferramentas, portão de chapa, caixas
  lugares: `bancada` [-1.7, 0, -3.6], `carro` [-0.1, 0, -2.4], `porta` [-0.4, 0, 1.8]; câmeras: garagem, perto
- **salaAula** — sala de aula de dia: lousa verde, carteiras em fileiras, janelas com sol entrando, relógio, mesa da professora
  lugares: `corredor` [0, 0, -1.4], `lousa` [0.6, 0, -6], `carteira` [0.65, 0, -2.7], `janela` [-4.3, 0, -0.9]; câmeras: sala, perto
- **quartoHospital** — quarto de hospital à noite: cama com grade, monitor com a linha do coração, soro, janela da cidade, flores
  lugares: `cama` [-0.4, 0, -3], `janela` [1.9, 0, -3.8], `cadeira` [1.6, 0, -1], `porta` [1, 0, 1.6]; câmeras: quarto, perto
- **parqueDiversoes** — parque de diversões à noite: roda-gigante acesa, barracas listradas, varal de lâmpadas e o espelho torto
  lugares: `entrada` [0.2, 0, -1.2], `espelho` [-1.9, 0, -4.2], `barraca` [1.9, 0, -5.4], `roda` [0, 0, -9]; câmeras: parque, espelho
- **balada** — balada/camarote VIP à noite: pista com piso aceso, globo espelhado, cabine do DJ com tela, camarote com sofá, mesa com baldes de gelo e corda de ve…
  lugares: `pista` [0.3, 0, -2.6], `vip` [-2.9, 0, -1.6], `sofa` [-3, 0.45, -2], `bar` [2.3, 0, -2.4], `canto` [2.2, 0, 0.6], `entrada` [0.6, 0, 2.6]; câmeras: balada, vip
- **quartoNoite**
  lugares: `cama` [-1.3, 0.46, -0.6], `janela` [0, 0, -1.3], `centro` [0.2, 0, 0.2], `mesa` [1.2, 0, -1.1]; câmeras: aberto, janela
- **quartoRosa**
  lugares: `cama` [-1.3, 0.46, -0.6], `janela` [0, 0, -1.3], `centro` [0.2, 0, 0.2], `mesa` [1.2, 0, -1.1]; câmeras: aberto, janela
- **quartoAbajur**
  lugares: `cama` [-1.3, 0.46, -0.6], `janela` [0, 0, -1.3], `centro` [0.2, 0, 0.2], `mesa` [1.2, 0, -1.1]; câmeras: aberto, janela
- **cozinhaPorDoSol** — cozinha no pôr do sol (UNETHICAL): a cozinha do kit com a janela laranja e um pote de vidro com laço em cima da geladeira (o "pote das desculpas");…
  lugares: `bancada` [-0.6, 0, -1], `mesa` [0.5, 0, 0.6], `geladeira` [1.2, 0, -0.9]; câmeras: aberto, tigela
- **salaChuva** — sala de casa com chuva na janela (UNETHICAL): a sala do kit, vidro com gotas; poeira azul
  lugares: `sofa` [-1.9, 0, -2], `centro` [0.6, 0, -1.6], `janela` [1.6, 0, -3.9], `porta` [-2.6, 0, 1.2]; câmeras: sala, perto
- **salaMadrugada** — a mesma sala com chuva, às 3 da manhã (idfc): o relógio de parede marca 03:00
  lugares: `sofa` [-1.9, 0, -2], `centro` [0.6, 0, -1.6], `janela` [1.6, 0, -3.9], `porta` [-2.6, 0, 1.2]; câmeras: sala, perto
- **escritorio** — escritório à noite (No Surprises): baias cinza com monitores acesos, luz fluorescente no teto (uma piscando), janelas da cidade com chuva no fundo,…
  lugares: `mesa` [0, 0, -1.4], `colega1` [-2.4, 0, -1.4], `colega2` [2.4, 0, -1.4]; câmeras: aberto
- **quartoSeis** — quarto às 6 da manhã, ainda escuro (No Surprises): janela da cidade, o relógio marcando 06:00
  lugares: `cama` [-1.3, 0.46, -0.6], `janela` [0, 0, -1.3], `centro` [0.2, 0, 0.2], `mesa` [1.2, 0, -1.1]; câmeras: aberto, janela
- **cozinhaNoite** — a cozinha do apartamento à noite (No Surprises): a mesma cozinha, com a janela da cidade escura
  lugares: `bancada` [-0.6, 0, -1], `mesa` [0.5, 0, 0.6], `geladeira` [1.2, 0, -0.9]; câmeras: aberto, tigela
- **castelo** — pátio de castelo à noite: muralha com ameias, duas torres com janelas acesas, portão com grade, estandartes, tochas, barris, caixotes e um poço; lu…
  lugares: `patio` [0, 0, -3], `portao` [0, 0, -9.4], `poco` [1.6, 0, -4.9], `frente` [0, 0, 1.5]; câmeras: patio, perto, alto
- **vilaMedieval** — rua de vila medieval no fim da tarde: casas de enxaimel dos dois lados, janelas acesas, carroça de frutas, tochas na rua, chaminés soltando fumaça …
  lugares: `rua` [0, 0, -2], `carroca` [-0.6, 0, -6.4], `fundo` [0, 0, -14], `porta` [-2, 0, -1.9]; câmeras: rua, perto
- **florestaTochas** — trilha na floresta à noite: árvores altas, tochas dos dois lados, pedras e vaga-lumes
  lugares: `trilha` [0, 0, -2], `clareira` [0, 0, -10], `pedra` [-0.9, 0, -4.5]; câmeras: trilha, perto
- **cidadeFutura** — praça de cidade do futuro à noite: torres de luz, letreiros neon sem texto, passarela no alto, holograma no meio da praça, linhas de luz no chão e …
  lugares: `praca` [0, 0, -3], `holograma` [0, 0, -6.8], `banco` [-2.3, 0, 0.1], `fundo` [0, 0, -12]; câmeras: praca, perto, alto
- **nave** — ponte de comando de uma nave: janela enorme para o espaço (planeta com anel), consoles com telas, cadeira do comandante, faixas de luz no teto e na…
  lugares: `janela` [0, 0, -4.8], `console` [-2.6, 0, -3.6], `cadeira` [0.8, 0, -0.4], `porta` [0, 0, 3.5]; câmeras: ponte, janela
- **laboratorio** — laboratório claro: azulejo branco, tanque de luz no meio com bolhas, bancadas com frascos coloridos, telas na parede, braço robótico e painéis de l…
  lugares: `bancada` [-2, 0, -3.4], `tanque` [0, 0, -4.4], `centro` [0, 0, -1.5], `entrada` [0, 0, 2]; câmeras: sala, perto
- **cemiterio** — cemitério sob lua cheia: caminho no meio, lápides dos dois lados (uma com flores = a da história), cerca de ferro com portão, mausoléu, árvores sec…
  lugares: `caminho` [0, 0, -3], `tumulo` [1, 0, -4.7], `portao` [0, 0, -13.6], `frente` [0, 0, 1]; câmeras: caminho, perto, baixo
- **beco** — beco na chuva à noite: paredes de tijolo, lâmpada de parede falhando com cone de luz, neon quebrado, caçamba, sacos de lixo, escada de incêndio, ca…
  lugares: `meio` [0, 0, -3], `parede` [-1.55, 0, -4.4], `cacamba` [0.4, 0, -6.4], `fundo` [0, 0, -12]; câmeras: beco, baixo, perto
- **florestaMorta** — floresta morta sob lua vermelha: árvores secas dos dois lados e uma enorme no fundo, trilha, lanterna caída acesa, fogo-fátuo azul subindo e névoa …
  lugares: `trilha` [0, 0, -3], `clareira` [0, 0, -9], `fundo` [0, 0, -13.2]; câmeras: trilha, baixo, perto
- **casaAbandonada** — sala de casa abandonada: papel de parede rasgado, móveis cobertos com lençol, retrato torto, janela quebrada com luar entrando em feixe, poeira no …
  lugares: `centro` [0.3, 0, -2], `janela` [1.1, 0, -3.8], `vela` [-0.2, 0, -1.6], `porta` [2.6, 0, 0.8]; câmeras: sala, perto, baixo
- **quartoEscuro** — quarto às 3 da manhã: tudo apagado, só a TV chiando (luz azul-branca piscando), o relógio vermelho 03:00 e a chuva na janela; cama desfeita, roupas…
  lugares: `centro` [0, 0, -1.6], `tv` [1, 0, -2.6], `cama` [-1, 0, -2.4], `janela` [-1, 0, -3.5]; câmeras: quarto, perto, tv
- **palcoRock** — palco escuro de show: amplificadores, bateria, pedestal de microfone, treliça com holofotes vermelhos e roxos, feixes de luz, fumaça, painel com ra…
  lugares: `mic` [0.1, 0, -1.1], `bateria` [0, 0, -3.2], `lado` [1.6, 0, -2], `beira` [0, 0, 0.6]; câmeras: plateia, perto, baixo
- **quartoSom**
  lugares: `centro` [0, 0, -1.6], `tv` [1, 0, -2.6], `cama` [-1, 0, -2.4], `janela` [-0.55, 0, -3], `theo` [0.2, 0, -1.7], `sombra` [0.85, 0, -2.6]; câmeras: quarto, perto, tv
- **quartoSomVivo**
  lugares: `centro` [0, 0, -1.6], `tv` [1, 0, -2.6], `cama` [-1, 0, -2.4], `janela` [-0.55, 0, -3], `theo` [0.2, 0, -1.7], `sombra` [0.85, 0, -2.6]; câmeras: quarto, perto, tv

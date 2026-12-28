# Regras do repositório Histórias com IA

## Estude o canal antes de cada vídeo (usuário, 05/12/2026)
- Música: Instagram https://www.instagram.com/foxyapollyon.m/reels/ — Games: YouTube https://www.youtube.com/@Foxyapollyon-l2c/shorts
- Antes do roteiro: abra o canal do tipo do vídeo, veja o que já saiu (não repetir), como foi (views) e o que precisa melhorar.
- Use e atualize `referencias/canais/CANAIS.md` (tabela de vídeos + "O que melhorar"). Título e legenda seguem o padrão que mais rendeu ali.
- Métricas reais: conectores Metricool (marca 9242311, fuso America/Sao_Paulo) e Windsor.ai (trial: só últimos 30 dias).
- **Pedidos de música (usuário, 26/12/2026):** todo pedido de música nos comentários do Instagram vai para
  `referencias/canais/PEDIDOS.md`, e o **topo da fila é sempre o próximo vídeo de música**. Atualizar a fila (como fazer
  está no arquivo) antes de escolher a próxima música e depois de cada vídeo postado; música feita vai para "Atendidos".
  **Quem pediu é sempre marcado no primeiro comentário do post** (usuário, 28/12/2026); os nomes ficam em `referencias/canais/QUEM-PEDIU.md` (só no PC).

- Postar sempre no melhor horário: música no Instagram ("História de música: postar no Instagram"), games no YouTube
  ("História de games: postar no YouTube").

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
   Voz e ajustes em `templates/scripts/voz.json` (`musica` e `games`; `voice_id` de `--vozes`). A chave `ELEVENLABS_API_KEY`
   fica no `.env` da raiz (fora do git; o `narrar.mjs` carrega sozinho), feito com `npx -y @elevenlabs/cli@latest onboard init`.
   Nunca abrir nem mostrar o `.env`; nunca a chave no código, no git nem no chat. Narração antiga nunca é apagada (vira `narracao_antiga_*.mp3`).
5. Depois da aprovação e dos áudios: anime, renderize e confira.

## O que vai para o git
- O repositório é só a ferramenta para aprender a criar e editar vídeos: templates, scripts, regras e modelos.
- **Nunca** vão para o git: roteiros, áudios, tempos de áudio (`audio/`), vídeos e ideias de edição (`edicoes/<nome>/`).
- Commit + push só quando mudar a ferramenta (código de animação, scripts, regras).
- Legendas e etiquetas de cada vídeo ficam em `templates/public/<nome>/texto.json` (fora do git), lidas por `useTexto("<nome>")`
  (`templates/src/videos/texto.ts`). Nunca escrever o texto da narração dentro do código.

## Entrega: uma versão só (usuário, 05/12/2026)
- **História de música:** só `videos/musica/<nome>/<nome>_com_musica.mp4` (narração + música por baixo, ~-16 dB sob a voz, sobe no
  final). Não fazer mais a versão sem música.
- **Games:** só `videos/games/<nome>/<nome>_sem_musica.mp4` (só a narração; nada de música por baixo).
- Como: renderize o vídeo mudo uma vez, renderize o áudio (composição `<Nome>Audio` com `musica: true` na música, `false` nos games,
  `--codec aac`) e junte com o ffmpeg do Remotion: `-map 0:v:0 -map 1:a:0 -c copy`. O `entregar.mjs` faz tudo isso.
- Os áudios vão em `templates/public/<nome>/` (fora do git) para o Remotion ler.
- **Página do vídeo:** `videos/<tipo>/<nome>/postagem.txt` (tipo = `musica`, `games` ou `terror`) com Título, Descrição e Hashtags do roteiro, prontos para colar.
  Gere com `node scripts/postagem.mjs <nome>` (em `templates/`; sem nome = todos os vídeos de `videos/`).
- **Tudo num comando:** `node scripts/entregar.mjs <Nome> <pasta>` (em `templates/`) faz os renders, a junção e a postagem.
- **Render na GPU (11/12/2026):** `entregar.mjs`, `folha.mjs` e `templates/remotion.config.js` usam `gl: "angle"` (RX 580):
  ~6x mais rápido que o software, imagem igual. Nunca `--gl=vulkan` (escurece e faz faixas no céu). Antes do render
  inteiro, `--ate=10` (prévia de 10 s) para pegar erro cedo. Não ler o log do render: só a última linha.
  `node scripts/medir-render.mjs <Nome> <pasta>` compara os modos se trocar de máquina ou de placa.
- **Pasta `out/` (fora do git, só no PC):** prévias, quadros, testes e folhas de cenário (`out/cenarios/`). O tipo sai da pasta do roteiro (`templates/scripts/_saida.mjs`).
- **Pasta `videos/` (usuário, 28/12/2026; fora do git, só no PC):** `videos/games/`, `videos/musica/` e `videos/terror/`, na raiz e
  fora de `out/`, com uma pasta por vídeo (mp4, `capa.png`, `postagem.txt`). O primeiro é `videos/games/resident-evil-0/`
  (versão 3D PS1); na música, `videos/musica/aiaia/`. **`out/` vai ser descontinuada (usuário, 28/12/2026):** todo vídeo
  aprovado vai para `videos/<tipo>/<nome>/`. Os scripts de
  `templates/scripts/` já gravam em `videos/`; só a prévia (`--ate`) sai em `out/`. Os vídeos antigos ficam em `out/<tipo>/<nome>/` (usuário, 28/12/2026).

## Animação pelo Higgsfield (usuário, 26/12/2026)
- Os clipes podem ser feitos pelo usuário no **Higgsfield** (gerador de vídeo por IA), em plano com **uso comercial**.
  Não há acesso ao Higgsfield daqui: Claude escreve o roteiro e os prompts, o usuário gera e devolve os clipes.
- Personagens e prompt base de cada um: `personagens/ELENCO.md` (fichas e imagens de referência em `personagens/<nome>/`).
  Todo prompt de plano começa com o bloco de estilo e o prompt base do personagem, copiados sem mudar (consistência).
- O roteiro ganha a coluna **prompt Higgsfield** (`roteiros/MODELO.md`): um prompt por plano, em inglês, com ação,
  câmera, luz, duração (5 ou 10 s) e proporção 9:16. Mostrar no chat o roteiro e os prompts prontos para copiar.
- Clipes recebidos vão para `templates/public/<nome>/clipes/` (fora do git); a montagem (legenda, banner, capa, áudio)
  continua no Remotion. Posts seguem com `isAiGenerated: true`.

## Estilo de animação: só 3D PS1 em Blender (usuário, 28/12/2026)
O estilo 2D (bonecos chapados no Remotion) foi abandonado e apagado a pedido do usuário. Todo vídeo novo é 3D low-poly
estilo PS1, feito no Blender; o Remotion só monta legenda, banner, capa e som.
- Código dos personagens, cenários e ações: `blender/modelos/elenco_ps1/` (ver o `README.md` de lá). Filtro PS1: `blender/cenarios/pos.py`.
- **Biblioteca (usuário, 28/12/2026): tudo é reutilizável e tem lugar fixo** em `blender/biblioteca/` (`LEIA-ME.md` tem a lista):
  `personagens/`, `monstros/`, `animais/`, `roupas/`, `cenarios/`, `objetos/`, `carros/`, `motos/`, `texturas/`.
  Antes de criar, procurar lá e reusar. O que for novo (personagem, roupa, cenário, objeto, carro, moto, textura) é salvo na
  aba certa, com foto, no mesmo dia.
- **Todo ator e todo objeto criado fica guardado no Blender (usuário, 28/12/2026):** personagem, monstro, bicho, roupa, arma,
  móvel, árvore, carro, moto e cenário têm cada um o seu `.blend` na biblioteca, mesmo feito para uma cena só. Vídeo não está
  entregue enquanto faltar guardar algo dele. Objeto: função + linha em `elenco_ps1/objetos.py` e `blender -b -P objetos.py -- <nome>`;
  ator: `personagem.py`/`monstro*.py`/`animais.py` + `foto.py`; cenário: salvo sozinho ao renderizar a cena. No fim, `python biblioteca.py`. Os caminhos saem de `elenco_ps1/biblioteca.py`; nunca escrever caminho de textura à mão.
- **Volume de iluminação sempre (usuário, 28/12/2026), em toda cena de todo vídeo 3D:** névoa de volume, luz que desenha feixe
  (sol, lâmpada, janela, lanterna ou raio na água) e sombra visível. No elenco, `aplica_efeitos` já põe em toda cena `c_*`;
  cena montada de outro jeito chama `nevoa(...)` e `feixe(...)`. Luz que só clareia o personagem se chama `SemHalo...`.
- **Corpo feminino: cintura mais fina (regra do usuário, 28/12/2026), em todo vídeo:** toda personagem mulher adulta passa por
  `silhueta.py` (`elenco_ps1/`), que o `personagem.py` já chama no fim. Kit copiado para um vídeo leva o `silhueta.py` junto e chama igual.
  Vale também para zumbi e figurante mulher. Criança fica como está.
  A curva é suave, sem degrau; a barra da blusa passa por fora da calça (nunca parece rasgada) e, sobre saia, termina no quadril
  para a saia aparecer. Conferir de frente, de lado e de costas.
- **Rosto:** reação que se entende na hora (medo, susto, choro, riso). Não usar olho `louco` nem `espiral` com boca de
  dentes no elenco. Rosto facetado, um pouco quadrado; sorriso torto não.
- **Água:** quem boia fica com o rosto e o peito para fora, corpo solto e torto (nada de T), cabelo aberto em mechas largas,
  luz ondulando no fundo. Embaixo d'água as cabeças nunca se encostam e a mão segura no pulso.
- **Ninguém atravessa parede:** quem entra ou sai passa por um vão de porta que aparece na cena.
- **Monstros:** grotescos, quase nunca de frente nem perto. Poses variadas, nada duro, nada flutuando, nada piscando.
- **Riscos preto e branco = perder a sanidade (usuário, 28/12/2026):** começam poucos, na borda, e vão fechando em volta do
  rosto: rostos com dentes, olhos que abrem no escuro, mãos compridas vindo da borda, frases repetidas, veias, rabisco girando
  e o fundo entortando (`acabamento.py`). Tudo nasce traço a traço, bem detalhado; o rosto fica livre. Nunca só linhas soltas.
- Regras do usuário e lista de animação: `docs/regras-55.md` e `regras-animacao.md` (só as categorias da cena).
- **Colisão do fone e da cabeça (usuário, 27/12/2026), em todo vídeo:** o fone nunca entra no cabelo, no queixo, no
  capuz nem na gola, e o crânio nunca aparece por cima ou pela franja do cabelo. Vale parado, virando o rosto, olhando para
  baixo e de ponta-cabeça. Fone no pescoço fica folgado, abaixo do queixo e por fora da gola; fone na orelha passa por cima
  do cabelo. Rodar `blender -b <cena>.blend -P blender/modelos/elenco_ps1/confere_colisao.py` antes do render;
  se imprimir `COLISAO` ou `CRANIO`, corrigir. Bicho e pessoa sempre apoiados: patas e pés encostam no chão, galho ou banco.

### Fluxo rápido
1. Roteiro aprovado e áudios prontos. 2. Um quadro de cada cena no Blender, visto já com o filtro. 3. Prévia pequena do
   movimento (`PS1_MINI=1`). 4. Render final, no máximo 2 cenas ao mesmo tempo (GPU RX 580). 5. Em `templates/`:
   `node scripts/texto.mjs <pasta>` (legendas no tempo das palavras), `node scripts/folha.mjs <Nome> <t1> <t2> ...` (confere
   numa folha só) e `node scripts/entregar.mjs <Nome> <pasta>` (vídeo, som, junção e `postagem.txt`).
   Montagens de exemplo: `templates/src/videos/re0ps1/` (games) e `templates/src/videos/aiaia/` (música).

### Modelo e leitura
- Roteiro, personagem e cenário novos: modelo forte. Render, capa, postagem, commit e ajustes pequenos: modelo mais barato e
  esforço baixo. Uma sessão por vídeo (vídeo novo = sessão nova).
- Ler sob demanda: `referencias/canais/CANAIS.md` e `docs/roteiro.md` só ao escrever o roteiro; `referencias/ferramentas-ia/REPOS.md` só ao
  escolher ferramenta; `docs/*`, `regras-animacao.md` e `blender/biblioteca/LEIA-ME.md` só na hora de animar.
- Prompt de abertura curto: `PROMPT-ABERTURA.md`.


## Personagens: três tipos de história
Cada roteiro diz no topo se é **música** (`roteiros/musica/`), **games** (`roteiros/games/`) ou **terror** (`roteiros/terror/`).

### História de música: casal só se a música for de casal (usuário, 09/12/2026)
- **Antes do roteiro, decidir do que a música fala.** Se é de amor, namoro, término ou saudade de alguém amado → o **casal**.
- **Se não é sobre casal** (pai e filho, amizade, solidão, se sentir estranho, sonho, vencer, perder alguém, raiva,
  ansiedade, crescer) → **outra história**, sem o casal: o **garoto** como protagonista (o mesmo de sempre, vira série)
  com quem a música pede (pai, mãe, amigo, irmão, criança, chefe, um rival, uma sombra/monstro como metáfora).
  A garota só aparece se a música pedir alguém assim, e não como par romântico.
- Mesmo tema da música, vida comum: casa, garagem, escola, hospital, parque, trabalho (ver `blender/biblioteca/cenarios/`).
- Música de outra época ou gênero (ação, medieval, futurista): o personagem troca de roupa conforme a época,
  mantendo rosto, cabelo e um detalhe azul no garoto; roupa e cenário novos entram na biblioteca.
- Estudo que embasa a regra: `referencias/canais/CANAIS.md` → "Referência externa: @animasolutions_".

### História de música: personagens fixos (sempre os mesmos)
- **O garoto:** moletom preto com capuz e fone de ouvido **azul** no pescoço.
- **A garota:** cabelo **preto**, meio grande (passando dos ombros).
- Só muda a roupa por cima quando a cena pede (cachecol, casaco na neve), nunca o moletom preto, o fone azul nem o cabelo preto.
- **Outros personagens** (um segundo garoto, outra garota, figurantes): roupa e estilo livres, escolhidos por história,
  mas sempre bem diferentes dos dois principais (nada de moletom preto, fone azul nem cabelo preto meio grande).
- Modelos: `blender/biblioteca/personagens/garoto/` e `garota/`; roupas em `blender/biblioteca/roupas/`.

### História de música: postar no Instagram (usuário, 25/12/2026)
- **Horário:** `getBestTimeToPostByNetwork` do Metricool (marca 9242311, `instagram`, próximos 7 dias, America/Sao_Paulo).
  Se não responder: **10h** (mais forte qua–sex); segunda opção 12h–13h (revisto em 26/12/2026).
- **1 reel por dia** (a bio promete "Reel novo todo dia"). Com mais de um pronto, guardar para os dias seguintes.
- **Antes de agendar**, mostrar no chat: `videos/musica/<nome>/<nome>_com_musica.mp4`, data/hora, título, legenda e hashtags
  do `postagem.txt`, e esperar o "ok" do usuário para aquele post.
- **Subir:** `instagram_upload_video` do Windsor (conta 17841480890923568) abre o seletor no chat; o usuário escolhe o mp4 e
  volta um link (vale 30 min, até 10 downloads). Logo em seguida, `createScheduledPost` do Metricool com `instagramData.type`
  `REEL` e `isAiGenerated: true`. Conferir com `getScheduledPosts` que a mídia ficou guardada no Metricool; se não ficou,
  avisar e publicar na hora marcada com `instagram_create_video_post` (o Windsor não agenda Instagram).
- **Capa sempre junto:** converter `capa.png` para JPG, subir com `instagram_upload_image` do Windsor e mandar o link em
  `videoThumbnailUrl` no `createScheduledPost`. Sem isso a rede usa um quadro do vídeo (erro de 25/12/2026, the cure).
- **Depois:** registrar data/hora e link na tabela de `referencias/canais/CANAIS.md`.

### História de games: roupas copiadas do jogo
- Os bonecos usam a **roupa, as cores e o cabelo do personagem do jogo** (ex.: jaqueta, colete, uniforme, arma na mão),
  sempre no estilo do canal (3D low-poly PS1). Não usar o casal fixo da música.
- Nada de logos nem arte oficial do jogo copiada; o visual é desenhado por nós. Única exceção: o quadrado do banner de games
  (ver "Banner e capa").
- Figurantes e inimigos também seguem o visual do jogo.
- O personagem adaptado do jogo é modelado por nós e guardado na biblioteca, como os outros.

### História de games: postar no YouTube (usuário, 25/12/2026)
- **Horário:** `getBestTimeToPostByNetwork` do Metricool (marca 9242311, `youtube`, próximos 7 dias, America/Sao_Paulo).
  Se não responder: **16h** (mais forte ter–qui); segunda opção 10h.
- **1 Short por dia.** Com mais de um pronto, guardar para os dias seguintes.
- **Antes de agendar**, mostrar no chat: `videos/games/<nome>/<nome>_sem_musica.mp4`, data/hora, título (até 100 caracteres),
  descrição e tags do `postagem.txt`, e esperar o "ok" do usuário para aquele post.
- **Subir:** o Windsor só tem seletor de arquivo no Instagram, então usar o mesmo `instagram_upload_video` (conta
  17841480890923568) para ter o link. Com ele, `createScheduledPost` do Metricool (`youtubeData`: `type` `short`,
  `madeForKids: false`, `isAiGeneratedContent: true`, `category` `GAMING`) ou `youtube_upload_video` do Windsor como
  `private` com `publish_at`. Se o link for recusado, avisar o usuário; nunca usar outro serviço de hospedagem.
- **Capa sempre junto:** converter `capa.png` para JPG, subir com `instagram_upload_image` do Windsor e mandar o link em
  `videoThumbnailUrl` no `createScheduledPost`. Sem isso a rede usa um quadro do vídeo (erro de 25/12/2026, the cure).
- **Depois:** registrar data/hora e link na tabela de `referencias/canais/CANAIS.md`.

### História de terror (categoria nova, usuário 26/12/2026)
- Pastas: `roteiros/terror/<nome>.md`, `audio/terror/<nome>/`, saída em `videos/terror/<nome>/` (o `_saida.mjs` e o
  `narrar.mjs` já reconhecem o tipo; voz `terror` no `voz.json`, mais lenta e estável que a de games).
- Regras de personagem, entrega (com ou sem música) e rede de postagem ainda não foram decididas: perguntar ao usuário
  no primeiro vídeo de terror e registrar aqui.
- Cenários de terror: os lugares PS1 em `blender/cenarios/` (beco, corredor amarelo, metrô, cinema escuro, sala de TVs)
  servem de base.

## Cenários PS1 em Blender (26/12/2026)
- O projeto ps1-anime (bonecos PS1) foi apagado a pedido do usuário; só os cenários ficaram, em `blender/cenarios/`:
  `cenarios_ps1.py` (23 lugares: rua, corredor, beco, escola, tvs, agua, quarto, estacao, ponto, terraco, praia,
  escritorio, sala, parque, loja, neve, biblioteca, fliperama, quadra, cozinha, metro, cinema, estufa),
  `rua_noite.py`, `pos.py` (filtro PS1) e `texturas/` (CC0, Poly Haven).
- Uso: `blender -b -P cenarios_ps1.py -- <saida> <lugar> [lugar ...]` (passe os lugares: montar os 23 juntos é lento demais).
  Blender 5.3, Eevee (RX 580). Saída de teste em `out/cenarios/ps1/`.

## Usado e não usado
- `roteiros/_nao_usados/` e `out/_nao_usados/`: roteiros sem vídeo entregue, versões antigas e testes. Não apagar sem pedir.
- O 2D antigo (templates, kit, docs) foi apagado em 28/12/2026. Os vídeos 2D prontos continuam em `out/`.

## Marca
- **Não usar @FoxFrame** (nem nenhuma outra marca de canal) em vídeos, textos ou arquivos deste repositório.
- **Foto de perfil, banner e textos dos canais (usuário, 28/12/2026):** o ADM é sempre o rosto principal, com uma versão para
  games, uma para música e uma para terror. Cenas em `elenco_ps1/perfil_cenas.py`; montagem e textos em `elenco_ps1/perfil.py`,
  que grava em `perfil/youtube/<tipo>/` e `perfil/instagram/<tipo>/` (fora do git). Quem troca no canal é o usuário.
- O administrador do canal é a raposa (`blender/biblioteca/personagens/adm/`; `adm_mascara/` = com a máscara).

## Regras de conteúdo e forma da narração: ler `docs/roteiro.md` ao escrever o roteiro
Resumo do que nunca muda: contar a história que a própria música canta (nunca a letra nem tradução verso por verso),
narração em terceira pessoa contada pelos personagens, com nome e idade, pulo no tempo, objeto escondido revelado no fim e
final em eco; um fato real da música por vez, conferido com fonte; frases de 2 a 5 palavras por legenda; ordem do vídeo de
música: história, refrão sozinho, fato, fim, a música fecha. Sem rostos reais nem logos.

## Banner e capa: obrigatórios em TODO vídeo
Vídeo sem banner ou sem capa não está entregue. Como fazer (card de música e de games, capa do jogo pela Wikipédia,
`Capa`/`CapaShort`/`CapaGame`, título branco + final amarelo no topo da capa): `docs/banner-capa.md`.

## Edições de vídeo (`edicoes/`)
Quando o usuário mandar um vídeo pedindo ideias de edição: `docs/edicoes.md`.

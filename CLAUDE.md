# Regras do repositório Histórias com IA

## Estude o canal antes de cada vídeo (usuário, 05/12/2026)
- Música: Instagram https://www.instagram.com/foxyapollyon.m/reels/ — Games: YouTube https://www.youtube.com/@Foxyapollyon-l2c/shorts
- Antes do roteiro: abra o canal do tipo do vídeo, veja o que já saiu (não repetir), como foi (views) e o que precisa melhorar.
- Use e atualize `referencias/canais/CANAIS.md` (tabela de vídeos + "O que melhorar"). Título e legenda seguem o padrão que mais rendeu ali.
- Métricas reais: conectores Metricool (marca 9242311, fuso America/Sao_Paulo) e Windsor.ai (trial: só últimos 30 dias).
- **Pedidos de música (usuário, 26/12/2026):** todo pedido de música nos comentários do Instagram vai para
  `referencias/canais/PEDIDOS.md`, e o **topo da fila é sempre o próximo vídeo de música**. Atualizar a fila (como fazer
  está no arquivo) antes de escolher a próxima música e depois de cada vídeo postado; música feita vai para "Atendidos".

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
- **História de música:** só `out/musica/<nome>/<nome>_com_musica.mp4` (narração + música por baixo, ~-16 dB sob a voz, sobe no
  final). Não fazer mais a versão sem música.
- **Games:** só `out/games/<nome>/<nome>_sem_musica.mp4` (só a narração; nada de música por baixo).
- Como: renderize o vídeo mudo uma vez, renderize o áudio (composição `<Nome>Audio` com `musica: true` na música, `false` nos games,
  `--codec aac`) e junte com o ffmpeg do Remotion: `-map 0:v:0 -map 1:a:0 -c copy`. Exemplo completo: `videos/lovely3d/`.
- Os áudios vão em `templates/public/<nome>/` (fora do git) para o Remotion ler.
- **Página do vídeo:** `out/<tipo>/<nome>/postagem.txt` (tipo = `musica` ou `games`) com Título, Descrição e Hashtags do roteiro, prontos para colar.
  Gere com `node scripts/postagem.mjs <nome>` (em `templates/`; sem nome = todos os vídeos de `out/musica` e `out/games`).
- **Tudo num comando:** `node scripts/entregar.mjs <Nome> <pasta>` (em `templates/`) faz os renders, a junção e a postagem.
- **Render na GPU (11/12/2026):** `entregar.mjs`, `folha.mjs` e `templates/remotion.config.js` usam `gl: "angle"` (RX 580):
  ~6x mais rápido que o software, imagem igual. Nunca `--gl=vulkan` (escurece e faz faixas no céu). Antes do render
  inteiro, `--ate=10` (prévia de 10 s) para pegar erro cedo. Não ler o log do render: só a última linha.
  `node scripts/medir-render.mjs <Nome> <pasta>` compara os modos se trocar de máquina ou de placa.
- **Pastas de `out/` (fora do git, só no PC):** `out/musica/<nome>/`, `out/games/<nome>/` (games e curiosidade) e
  `out/cenarios/` (testes e folhas de cenário). O tipo sai da pasta do roteiro (`templates/scripts/_saida.mjs`).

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

### Kit e regras de animação: ler só na hora de animar
- Kit completo (itens 1-38: expressões, planos, paletas, cenários, transições, fone, choro, estilo nandupal, ferramentas
  de IA): `docs/kit.md`. As 55 regras do usuário: `docs/regras-55.md`. Lista completa (520): `regras-animacao.md`, só as
  categorias da cena (andar 06-07, pulo 08, luta 09, rosto 10, roupa 11, cenário 12/28, câmera 13, 2D no 3D 14, fala 19,
  luz 20, atuação 25, vilão 32; conferência 29).
- **Colisão do fone e da cabeça (usuário, 27/12/2026), em todo vídeo e estilo:** o fone nunca entra no cabelo, no queixo, no
  capuz nem na gola, e o crânio nunca aparece por cima ou pela franja do cabelo. Vale parado, virando o rosto, olhando para
  baixo e de ponta-cabeça. Fone no pescoço fica folgado, abaixo do queixo e por fora da gola; fone na orelha passa por cima
  do cabelo. Bonecos PS1: rodar `blender -b <cena>.blend -P blender/modelos/elenco_ps1/confere_colisao.py` antes do render;
  se imprimir `COLISAO` ou `CRANIO`, corrigir. Bicho e pessoa sempre apoiados: patas e pés encostam no chão, galho ou banco.
- **Nunca esquecer (bugs que já aconteceram):** sem sentar; sem `maos: "cruzados"`; sem mascote/pet; nunca atravessar
  objeto nem outro boneco (31, 34); close com a cabeça inteira, câmera a ≥ 1,3 m do adulto e ≥ 2,5 m da criança (33);
  `reach` com ≥ 0,8 m entre os dois (35); de costas só indo embora com a câmera recuando (32); nunca corte seco entre
  cenários (9, 25); fone no pescoço passa atrás da nuca e, ouvindo música, vai na orelha (15b); choro de anime em 3
  tempos, nunca a lágrima-palito; estilo nandupal: segura e estala, 2+ impactos, 1 fundo de emoção, 3 closes (37);
  nada de gerador de vídeo por IA nem licença não comercial (38).

### Fluxo rápido (usuário, 10/12/2026: gastar menos e entregar mais rápido, mesma qualidade)
Tudo em `templates/`. Nomes do kit (expressões, mãos, campos, funções): `docs/api.md`. Cenários com lugares e câmeras:
`docs/cenarios.md`. Abrir o código do kit só se o catálogo não responder (`node scripts/catalogo.mjs` regenera os dois).
1. `node scripts/novo-video.mjs <pasta> <Nome>` cria `src/videos/<nome>/<Nome>.tsx` no molde `comum/Historia.tsx` e
   registra no Root. Com o roteiro pronto, as cenas já saem da tabela "## Cenas" (cenário, etiqueta, quem, expressões e
   mãos entre crases, plano, transição, banner, refrão), com os tempos casados na narração real. Ajustar o rascunho
   (dados, não TSX novo); close desenhado (foto, celular, poça) entra no `por_cima` da cena.
2. `node scripts/texto.mjs <Nome>` gera `public/<pasta>/texto.json` (legendas do Texto da narração no tempo das palavras,
   etiquetas das cenas). Não montar legenda à mão nem abrir o `palavras.json`.
3. `node scripts/conferir.mjs <Nome>` antes de qualquer imagem: colisão, distância da câmera, fora do quadro, troca de
   cenário sem transição, expressão parada por 3 legendas, poses de mão, impactos/fundos/closes, banner e cartões.
4. `node scripts/folha.mjs <Nome> <t1> <t2> ...` junta os quadros numa imagem só (`out/_folhas/<Nome>.png`, escala 0,2):
   abrir só a folha. Close em HD: `--rosto` (recorte da parte de cima do quadro) em vez do quadro inteiro.
5. `node scripts/entregar.mjs <Nome> <pasta>` em segundo plano: vídeo mudo + áudio + junção + `postagem.txt`.
Vídeos antigos (sem molde) seguem como estão.

### Modelo e leitura
- Roteiro e peças novas do kit: modelo forte. Render, capa, postagem, commit e ajustes pequenos: modelo mais barato e
  esforço baixo. Uma sessão por vídeo (vídeo novo = sessão nova).
- Ler sob demanda: `referencias/canais/CANAIS.md` e `docs/roteiro.md` só ao escrever o roteiro; `referencias/ferramentas-ia/REPOS.md` só ao
  escolher ferramenta; `docs/*` e `regras-animacao.md` só na hora de animar.
- Prompt de abertura curto: `PROMPT-ABERTURA.md`.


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

### História de música: postar no Instagram (usuário, 25/12/2026)
- **Horário:** `getBestTimeToPostByNetwork` do Metricool (marca 9242311, `instagram`, próximos 7 dias, America/Sao_Paulo).
  Se não responder: **10h** (mais forte qua–sex); segunda opção 18h.
- **1 reel por dia** (a bio promete "Reel novo todo dia"). Com mais de um pronto, guardar para os dias seguintes.
- **Antes de agendar**, mostrar no chat: `out/musica/<nome>/<nome>_com_musica.mp4`, data/hora, título, legenda e hashtags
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
  sempre no traço do canal (boneco 2D chapado, contorno preto). Não usar o casal fixo da música.
- Nada de logos nem arte oficial do jogo copiada; o visual é desenhado por nós. Única exceção: o quadrado do banner de games
  (ver "Banner e capa").
- Figurantes e inimigos também seguem o visual do jogo.
- Kit: `comum/games.ts` → `ARQUETIPOS` (soldado, policial, aventureira, heroi, sobrevivente, cavaleiro, piloto,
  sobreviventeGarota, agente, loira, guerreira; `manga` = manga longa de outra cor) e
  `vestirDeJogo(base, { cores e peças do personagem })`. Peças: `colete`, `coldre`, `luvas`, `ombreira`, `barba`,
  `cinturao`, `mochila`, `aberta`, `gola`, `cachecol`, `glasses`; penteados `tufos`, `espetado`, `rabo`, `long`, `bob`.
  Mesmo estilo próprio (`fofo: true`).

### História de games: postar no YouTube (usuário, 25/12/2026)
- **Horário:** `getBestTimeToPostByNetwork` do Metricool (marca 9242311, `youtube`, próximos 7 dias, America/Sao_Paulo).
  Se não responder: **16h** (mais forte ter–qui); segunda opção 10h.
- **1 Short por dia.** Com mais de um pronto, guardar para os dias seguintes.
- **Antes de agendar**, mostrar no chat: `out/games/<nome>/<nome>_sem_musica.mp4`, data/hora, título (até 100 caracteres),
  descrição e tags do `postagem.txt`, e esperar o "ok" do usuário para aquele post.
- **Subir:** o Windsor só tem seletor de arquivo no Instagram, então usar o mesmo `instagram_upload_video` (conta
  17841480890923568) para ter o link. Com ele, `createScheduledPost` do Metricool (`youtubeData`: `type` `short`,
  `madeForKids: false`, `isAiGeneratedContent: true`, `category` `GAMING`) ou `youtube_upload_video` do Windsor como
  `private` com `publish_at`. Se o link for recusado, avisar o usuário; nunca usar outro serviço de hospedagem.
- **Capa sempre junto:** converter `capa.png` para JPG, subir com `instagram_upload_image` do Windsor e mandar o link em
  `videoThumbnailUrl` no `createScheduledPost`. Sem isso a rede usa um quadro do vídeo (erro de 25/12/2026, the cure).
- **Depois:** registrar data/hora e link na tabela de `referencias/canais/CANAIS.md`.

## Marca
- **Não usar @FoxFrame** (nem nenhuma outra marca de canal) em vídeos, textos ou arquivos deste repositório.
- Foto de perfil, capas de destaque e banner do YouTube: `templates/src/videos/perfil/Perfil.tsx`, render com
  `node scripts/perfil.mjs` (sai em `out/perfil/`, com o `GUIA.md` de nome, bio, playlists e fixados).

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

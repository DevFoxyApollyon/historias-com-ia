# Banner e capa

Parte do CLAUDE.md movida para cá em 10/12/2026 (texto igual), para o CLAUDE.md ficar curto. Ler na hora de fazer o banner e a capa.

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
- **Capa:** `out/<tipo>/<nome>/capa.png` (tipo = `musica` ou `games`) (seção abaixo). Vídeo sem banner ou sem capa não está entregue.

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
  Render: `npx remotion still src/index.ts Capa ../videos/musica/<nome>/capa.png --props=public/<nome>/capa.json`.
- **Games (capa do Short do YouTube/TikTok, usuário 05/12/2026):** Still `CapaShort` (`templates/src/videos/capa/CapaShort.tsx`):
  quadro do nosso vídeo em tela cheia, uma legenda curta (o gancho) e o card "JOGANDO AGORA" do banner parado embaixo
  (top 1140, legenda acima das cabeças), com a capa original do jogo (`jogo.jpg`) no quadrado. Props em `public/<nome>/capa_short.json`
  (`fundo`, `jogo`, `titulo`, `detalhe`, `legenda`, `capitulo`, `progresso`, `foco`).
  Render: `npx remotion still src/index.ts CapaShort ../videos/musica/<nome>/capa.png --props=public/<nome>/capa_short.json`.
- **Games (alternativa, só se pedirem):** Still `CapaGame` (`templates/src/videos/capa/CapaGame.tsx`): cena do nosso vídeo em tela cheia
  e card "jogando agora" com a imagem do jogo (`node scripts/capa-jogo.mjs <nome> "<página do jogo na Wikipédia>"`), nome do jogo,
  "A HISTÓRIA", selo plataforma · ano, barra "CAPÍTULO" + "PRESS START". Props: `imagem`, `jogo`, `titulo`, `subtitulo?`, `plataforma`, `ano`, `cor`, `progresso?`, `linha?`, `foco`.
  Render: `npx remotion still src/index.ts CapaGame ../videos/games/<nome>/capa.png --props=public/<nome>/capa.json`.
- `imagem` = um quadro do próprio vídeo **sem legenda** (`--props='{"semTexto":true}'`), em `templates/public/<nome>/`.
- O que importa fica entre y≈380 e y≈1640, dentro do corte 3:4 da grade do Instagram.

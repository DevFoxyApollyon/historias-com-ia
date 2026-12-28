# Histórias com IA (formato Música Contada)

## Instalar
```powershell
git clone https://github.com/DevFoxyApollyon/historias-com-ia.git
cd historias-com-ia
powershell -ExecutionPolicy Bypass -File .\install.ps1
```
Precisa só do [Node.js LTS](https://nodejs.org) e do Git. O Remotion baixa o próprio navegador e o ffmpeg.
No macOS/Linux: `./install.sh`.

Shorts verticais (TikTok, Reels, YouTube Shorts) que **contam a história de uma música com palavras próprias**, como uma pequena novela animada, com a música tocando no fundo.

## Como o formato funciona
- Personagens 3D low-poly no estilo PS1, feitos no Blender, cada cena com cenário próprio, névoa e luz que desenha feixe.
- A cada trecho da música, uma frase curta na tela conta o que está acontecendo **com as nossas palavras**:
  - legenda grande em branco e negrito na parte de baixo;
  - etiqueta amarela no alto para a palavra-chave da cena;
  - crédito pequeno no canto superior esquerdo: `ARTISTA / MÚSICA`.
- Os personagens encenam a história (gestos, expressões, troca de cena no ritmo).

## Regras
- **Nunca** colocar a letra original nem a tradução verso por verso na tela ou na narração. O texto conta a história com palavras próprias e pode explicar o título, gírias e trocadilhos.
- A música entra pelo app na hora de postar (ou, se for mixada no arquivo, o vídeo fica abaixo de 60 s por causa do YouTube Shorts).
- Personagens, cenários e textos originais; nada de rostos de artistas reais, logos ou capas de álbum.
- Vídeos de referência (`referencias/`) são só estudo de estilo: nunca copiar roteiro, bonecos ou cenas, nem publicar.

## Pastas
- `referencias/`: vídeos de exemplo do estilo + anotações medidas (ritmo, cores, legenda).
- `roteiros/`: só o modelo vai para o git. Seus roteiros ficam no seu PC (estão no `.gitignore`).
- `blender/biblioteca/`: tudo que é reutilizável, uma aba por tipo (personagens, roupas, cenários, objetos, carros, motos, texturas). Lista em `blender/biblioteca/LEIA-ME.md`.
- `blender/modelos/elenco_ps1/`: o código que gera os personagens, os cenários e as animações.
- `templates/`: projeto Remotion que monta legenda, banner, capa e som em cima do vídeo do Blender.
- `videos/` (só no PC): vídeos prontos em `games/`, `musica/` e `terror/`, cada um com vídeo, capa e postagem.
- `scripts/`: ferramentas (tempos da música, quadros de conferência, checagem de quadros com defeito).

## Passo a passo
0. **Roteiro primeiro:** o Claude entrega o roteiro (cenas + texto para postar) e só anima depois do seu ok. Antes de aprovar, ele pede o áudio da música e o áudio do roteiro (`audio/games/<nome>/` ou `audio/musica/<nome>/`). Regras completas em `CLAUDE.md`.
1. Escolher a música e entender do que ela fala.
2. Escrever o roteiro em `roteiros/<musica>.md`: 6 a 12 cenas, uma frase curta por cena, com palavras próprias.
3. Marcar os tempos de cada cena na música (batidas/versos).
4. Montar e renderizar as cenas no Blender, passar o filtro PS1 e montar com legenda e som em `templates/` (1080x1920).
5. Conferir quadro a quadro (`scripts/`) e entregar: música com música; games só com a narração.

## Três formatos
O mesmo estilo (3D PS1, texto na tela, narração) serve para:
- **Música** (`roteiros/musica/`): a história que a própria música canta (sem inventar enredo), com fatos reais da música, em palavras próprias.
- **Games** (`roteiros/games/`): a história do jogo, com o personagem do jogo adaptado ao nosso estilo.
- **Terror** (`roteiros/terror/`): história original de terror.

Modelo de roteiro: `roteiros/MODELO.md`.

## Ideias de edição
Mande um vídeo seu e receba ideias de edição: veja `edicoes/README.md`.
 Ideias e imagens de inspiração: `ideias/`.

## Template de animação
`templates/` é o projeto Remotion da montagem, baseado em Animated-23D-Xavier (MIT, ver `templates/LICENSE-template-MIT`). A animação sai do Blender 5.3: ver `blender/modelos/elenco_ps1/README.md`.
- Abrir o estúdio: `cd templates && npm run estudio`


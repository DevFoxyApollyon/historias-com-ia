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
- Bonecos 2D chapados (cabeça de feijão, braços de palito, contorno escuro), um cenário simples por cena, luz de noite/interior.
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
- `templates/`: projeto Remotion 2D do formato.
- `scripts/`: ferramentas (tempos da música, quadros de conferência, checagem de quadros com defeito).

## Passo a passo
0. **Roteiro primeiro:** o Claude entrega o roteiro (cenas + texto para postar) e só anima depois do seu ok. Antes de aprovar, ele pede o áudio da música e o áudio do roteiro (`audio/games/<nome>/` ou `audio/musica/<nome>/`). Regras completas em `CLAUDE.md`.
1. Escolher a música e entender do que ela fala.
2. Escrever o roteiro em `roteiros/<musica>.md`: 6 a 12 cenas, uma frase curta por cena, com palavras próprias.
3. Marcar os tempos de cada cena na música (batidas/versos).
4. Montar as cenas no template e renderizar em 1080x1920, 30 fps.
5. Conferir quadro a quadro (`scripts/`) e entregar: música só a versão com música; games com e sem música.

## Três formatos
O mesmo estilo (bonecos 2D, texto na tela, sem narração) serve para:
- **Música** (`roteiros/musica/`): a história que a própria música canta (sem inventar enredo), com fatos reais da música, em palavras próprias.
- **Curiosidade** (`roteiros/curiosidade/`): um fato real e surpreendente, com fonte conferida. Gancho → cenário → ação → estalo → explicação → virada.
- **História original** (`roteiros/original/`): mini-novela inventada, trilha original ou do app.

Modelo de roteiro: `roteiros/MODELO.md`.

## Ideias de edição
Mande um vídeo seu e receba ideias de edição: veja `edicoes/README.md`.
 Ideias e imagens de inspiração: `ideias/`.

## Template de animação
`templates/` é o projeto Remotion (three.js + bonecos 2D), baseado em Animated-23D-Xavier (MIT, ver `templates/LICENSE-template-MIT`).
- Abrir o estúdio: `cd templates && npm run estudio`
- Estudo de estilo medido: `referencias/estudo-estilo/`

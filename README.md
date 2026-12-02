# Música Contada

Shorts verticais (TikTok, Reels, YouTube Shorts) que **contam a história de uma música com palavras próprias**, como uma pequena novela animada, com a música tocando no fundo. Canal: @FoxFrame.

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
- `roteiros/`: um arquivo por música (resumo com palavras próprias, cenas, tempos).
- `templates/`: projeto Remotion 2D do formato.
- `scripts/`: ferramentas (tempos da música, quadros de conferência, checagem de quadros com defeito).

## Passo a passo
1. Escolher a música e entender do que ela fala.
2. Escrever o roteiro em `roteiros/<musica>.md`: 6 a 12 cenas, uma frase curta por cena, com palavras próprias.
3. Marcar os tempos de cada cena na música (batidas/versos).
4. Montar as cenas no template e renderizar em 1080x1920, 30 fps.
5. Conferir quadro a quadro (`scripts/`) e entregar duas versões: com e sem música.

# Regras de conteúdo e forma da narração

Parte do CLAUDE.md movida para cá em 10/12/2026 (texto igual), para o CLAUDE.md ficar curto. Ler ao escrever o
roteiro (junto com `referencias/canais/CANAIS.md`).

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
  Remotion estourou o tempo no `seekToFrame`). Na GPU (`angle`, padrão desde 11/12/2026) 1 aba já é ~6x mais rápido.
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

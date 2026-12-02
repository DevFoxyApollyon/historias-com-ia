# Regras do repositório Histórias com IA

## Antes de fazer qualquer vídeo: roteiro primeiro
1. Escreva o roteiro em `roteiros/<tipo>/<nome>.md` (modelo: `roteiros/MODELO.md`).
2. **Mostre o roteiro completo ao usuário no chat** (tabela de cenas com tempo, etiqueta e legenda) e **espere a aprovação**.
   O usuário usa esse texto no vídeo e na postagem. Não comece animação nem render antes do "ok".
3. Todo roteiro tem três blocos prontos para copiar, cada um num bloco de código:
   - **Texto da narração:** SEMPRE só o texto corrido da história, uma frase por linha, sem etiquetas, tempos ou marcações.
   - **Descrição:** texto da postagem (1-3 linhas).
   - **Hashtags:** 5-8 hashtags.
   Mostre os três no chat também. **O roteiro não vai para o git**: fica só no PC (`roteiros/*/` está no `.gitignore`).
4. **Antes da aprovação, peça os dois áudios** e espere recebê-los:
   - o áudio da música (o trecho que vai tocar), em `audio/<nome>/musica.*`;
   - o áudio do roteiro (o usuário lendo o Texto da narração), em `audio/<nome>/narracao.*`.
   Os tempos de cenas e legendas são marcados em cima desses áudios. Áudio não vai para o git.
5. Depois da aprovação e dos áudios: anime, renderize e confira.

## O que vai para o git
- O repositório é só a ferramenta para aprender a criar e editar vídeos: templates, scripts, regras e modelos.
- **Nunca** vão para o git: roteiros, áudios, tempos de áudio (`audio/`), vídeos e ideias de edição (`edicoes/<nome>/`).
- Commit + push só quando mudar a ferramenta (código de animação, scripts, regras).
- Legendas e etiquetas de cada vídeo ficam em `templates/public/<nome>/texto.json` (fora do git), lidas por `useTexto("<nome>")`
  (`templates/src/videos/texto.ts`). Nunca escrever o texto da narração dentro do código.

## Entrega: sempre duas versões
- `out/<nome>/<nome>_com_musica.mp4`: narração + música por baixo (música ~-16 dB sob a voz, sobe no final).
- `out/<nome>/<nome>_sem_musica.mp4`: só a narração (a música entra pelo app).
- Como: renderize o vídeo mudo uma vez, renderize o áudio duas vezes (composição `<Nome>Audio` com `musica: true/false`,
  `--codec aac`) e junte com o ffmpeg do Remotion: `-map 0:v:0 -map 1:a:0 -c copy`. Exemplo completo: `videos/lovely3d/`.
- Os áudios vão em `templates/public/<nome>/` (fora do git) para o Remotion ler.

## Estilo de animação (padrão)
- **Bonecos 2D chapados num mundo 3D** (three.js + Remotion), personalizados para cada história: cenário, luz, câmera e bonecos próprios.
- Partir de `templates/src/videos/pisa/` (2D em 3D) e copiar para `templates/src/videos/<nome>/`. Guia do estilo: `referencias/estudo-estilo/STYLE_BIBLE.md`.
- O 2D puro em SVG (`videos/lovely/`) fica só como versão rápida, se o usuário pedir.

## Marca
- **Não usar @FoxFrame** (nem nenhuma outra marca de canal) em vídeos, textos ou arquivos deste repositório.

## Regras de conteúdo
- **Música: contar a história que a própria música canta.** Não inventar enredo, personagens com trama própria nem final diferente do da música.
  Os bonecos só encenam o que a letra diz. Pode e deve trazer fatos reais da música (ano, artistas, trilha, contexto), conferidos com fonte no roteiro.
- **Narração sempre profunda e contada pelos personagens:** narrar em terceira pessoa o que os personagens estão vivendo
  ("ela", "ele"), como uma história, e ir explicando o sentido mais fundo (o que a música quer dizer, a ironia do título,
  o sentimento por trás). Os fatos da música entram no meio da história, não como lista. Fechar com uma frase que toque quem assiste.
- Música: nunca a letra nem tradução verso por verso; contar com palavras próprias.
- Personagens, cenários e textos originais. Nada de rostos reais, logos ou capas de álbum.
- Vídeos de referência e vídeos do usuário não vão para o git (`*.mp4` está no `.gitignore`).

## Edições de vídeo (`edicoes/`)
Quando o usuário mandar um vídeo pedindo ideias de edição:
1. `node scripts/analisar_video.mjs <video> 2` (usa o ffmpeg do Remotion; precisa do `install.ps1` já rodado).
2. Leia `info.json` e os quadros de `edicoes/<nome>/quadros/`.
3. Preencha `edicoes/<nome>/ideias.md` com ideias concretas e com tempo (ex.: "0:04, cortar 1 s de pausa").
4. Mostre as 3 prioridades no chat. O `ideias.md` fica só no PC (fora do git).

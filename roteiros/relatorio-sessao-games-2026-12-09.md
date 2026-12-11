# Relatório da sessão: vídeos de games (09/12/2026)

## O que foi entregue
| Vídeo | Pasta do código | Saída (fora do git) | Commit |
|---|---|---|---|
| Resident Evil 8: Shadows of Rose | `templates/src/videos/re8sr/` | `out/resident-evil-8-shadows-of-rose/` | eb5dd8c |
| Silent Hill: Origins (cap. 0 da série SH) | `templates/src/videos/sh0/` | `out/silent-hill-origins/` | 66893f9 |
| The Last of Us (cap. 1) | `templates/src/videos/tlou/` | `out/the-last-of-us/` | 16fc271 + 2c99302 (LF no Root.tsx) |
| The Last of Us Part II (cap. 2) | `templates/src/videos/tlou2/` | `out/the-last-of-us-2/` | bf2a863 |

Cada saída tem `<nome>_sem_musica.mp4`, `capa.png` e `postagem.txt`. Roteiros em `roteiros/games/`, áudios em `audio/games/<nome>/`.

## Pendências
- Apagar à mão `out/the-last-of-us-2/s1` e `out/the-last-of-us-2/s2` (stills de teste; o vídeo mudo está em `s2`).
- Pontos fracos conhecidos:
  - **TLOU:** o soldado sai meio cortado na borda; a Ellie no colo do Joel é um cartão deitado.
  - **TLOU2:** a Ellie some no milharal no fim; a Ellie deitada na cena "poupada" sai cortada embaixo.
  - **SH0:** a névoa da cidade está mais clara que a do jogo.
- Próximos da série: TLOU **Left Behind** (Ellie e Riley; viria entre Part I e II); Silent Hill 1 (cap. 1 da ordem
  Origins → SH1 → SH2 → SH3 → SH4 → Homecoming → Downpour).

## Lições técnicas desta sessão
- **`Root.tsx`:**
  - Na cópia de trabalho está em CRLF; no git, em LF.
  - Para commitar só as nossas linhas, edite o `git show HEAD:templates/src/Root.tsx` e grave pelo `sys.stdout.buffer`
    (bytes) → `git hash-object -w --stdin` → `git update-index --cacheinfo`.
  - O stdout de texto do Python no Windows vira CRLF e estraga o blob.
- **Pasta base para vídeo de games novo:** copiar `videos/tlou2/`, que já tem:
  - **Sets próprios:** casa vazia/cozinha QX, Jackson na neve FX, praia WX, quarto gamer GX, estrada TX (noite/amanhecer, ruínas),
    Seattle com chuva IX, fazenda VX, corredor CX, hospital LX, galpão KX.
  - **Desenhos de objeto em `cast.ts`:** violão, bebê, curativo; no `tlou/`: relógio, girafa, cogumelo.
- **Close de adulto no fofo:** fov 44 a ~2,6 m (com fov 38 o cabelo encosta na etiqueta). Criança: ≥ 2,8 m.
- **Câmera alta no milharal** (`campoPorDoSol`): y ≥ 1,7, senão a plantação cobre os bonecos.

## Prompt para continuar numa sessão nova (copiar e colar)
```
Projeto Histórias com IA (C:\Users\joaov\Documents\historias-monetizadas). Siga o CLAUDE.md do repositório.
Leia roteiros/relatorio-sessao-games-2026-12-09.md antes de começar.
Próximo vídeo de games: <NOME DO JOGO>. Comece pelo roteiro em roteiros/games/<nome>.md (com fonte da Wikipédia),
mostre no chat com a tabela de cenas e os 4 blocos e espere a aprovação e o áudio. Para animar, copie
templates/src/videos/tlou2/ como base (estilo nandupal, regra 37), confira stills antes do render, renderize com
--concurrency=1, gere capa (CapaShort) e postagem.txt, e commite só o código e as linhas do Root.tsx (em LF).
```

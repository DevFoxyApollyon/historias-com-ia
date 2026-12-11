# Edições de vídeo

Parte do CLAUDE.md movida para cá em 10/12/2026 (texto igual), para o CLAUDE.md ficar curto. Ler quando o usuário mandar um vídeo pedindo ideias de edição.

## Edições de vídeo (`edicoes/`)
Quando o usuário mandar um vídeo pedindo ideias de edição:
1. `node scripts/analisar_video.mjs <video> 2` (usa o ffmpeg do Remotion; precisa do `install.ps1` já rodado).
2. Leia `info.json` e os quadros de `edicoes/<nome>/quadros/`.
3. Preencha `edicoes/<nome>/ideias.md` com ideias concretas e com tempo (ex.: "0:04, cortar 1 s de pausa").
4. Mostre as 3 prioridades no chat. O `ideias.md` fica só no PC (fora do git).

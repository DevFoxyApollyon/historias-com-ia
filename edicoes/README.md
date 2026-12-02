# Edições de vídeo

Mande um vídeo seu (gravado, editado ou de outro app) e o Claude devolve ideias de edição para melhorar.

## Como usar
1. Coloque o vídeo em `edicoes/entrada/` (ou passe o caminho de onde ele estiver).
2. Peça: "me dá ideias de edição para `edicoes/entrada/<video>.mp4`".
3. O Claude roda:
   ```powershell
   node scripts/analisar_video.mjs edicoes/entrada/<video>.mp4 2
   ```
   Isso cria `edicoes/<nome>/info.json` e os quadros em `edicoes/<nome>/quadros/`.
4. Ele olha os quadros e escreve as ideias em `edicoes/<nome>/ideias.md` (modelo: `MODELO-ideias.md`).

## O que vai para o git
- Vai: `ideias.md` e `info.json`.
- Não vai: os vídeos (`*.mp4`) e as pastas `quadros/`, que ficam só no seu PC.

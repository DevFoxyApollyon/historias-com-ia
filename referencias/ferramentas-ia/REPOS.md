# Biblioteca de repositórios de animação com IA: estudo (usuário, 09/12/2026)

Lista enviada pelo usuário (63 links). Cada repositório foi conferido no GitHub em 09/12/2026: estrelas, licença, último
push, requisitos de GPU no README. Nada foi baixado nem instalado.

## Resumo em 5 linhas
1. **A máquina do usuário tem AMD RX 580 (8 GB, sem CUDA).** Quase tudo da lista roda só em NVIDIA (CUDA). O que roda aqui:
   MediaPipe (CPU), Blender e add-ons, Open3D, e as versões **ncnn-Vulkan** de RIFE / Real-ESRGAN (via `video2x`).
2. **Modelos que geram vídeo (seções 1, 2 e 5) não entram no nosso pipeline:** redesenham o personagem a cada quadro
   (fere as regras 29-33 e 50-55), dão a "cara de IA" que o usuário quer evitar (regra 37) e exigem 12-80 GB de VRAM NVIDIA.
3. **Licença importa (canal monetizado):** Wav2Lip, OpenPose, SMPL/SMPL-X, os modelos de rosto do LivePortrait
   (InsightFace) e HunyuanVideo têm restrição de uso comercial/região. Não usar nos vídeos.
4. **O que vale aprender e trazer para o código:** a *ideia* de cada um (entremeios, pose guiando o boneco, interpolação só
   na câmera, segmentar a referência para estudar). Já temos versão procedural de várias (ver "O que já virou código").
5. **5 links não existem** e alguns são repositórios novos com 0-2 estrelas: não instalar (ver "Links quebrados e de
   baixa confiança").

## Tabela (fev = funciona na RX 580? · uso = o que fazer com ele aqui)

### 1. Geração de vídeo (texto/imagem → vídeo)
| Repo | ★ | Licença | Roda aqui? | O que é / o que aprender |
|---|---|---|---|---|
| guoyww/AnimateDiff | 12k | Apache-2.0 | Não (CUDA, SD1.5) | Módulo de movimento plugado em Stable Diffusion. Ideia: separar "aparência" de "movimento" (nós já fazemos: `toon.ts` desenha, `animacao.ts` move). |
| Wan-Video/Wan2.2 · Wan2.1 | 19k · 18k | Apache-2.0 | Não (1.3B pede ~8 GB NVIDIA; 14B, 24-80 GB) | Melhor texto→vídeo aberto. Útil só como referência de câmera/ritmo. |
| Lightricks/LTX-Video | 12k | Apache-2.0* | Não (CUDA) | Vídeo rápido em tempo quase real. *Pesos com licença própria. |
| Tencent/HunyuanVideo (agora Tencent-Hunyuan) | 13k | Própria (restrição por região) | Não | Grande (13B). Licença não serve para monetizar no Brasil sem ler a fundo. |
| THUDM/CogVideo (agora zai-org) | 13k | Apache-2.0 código | Não | CogVideoX 2B/5B. |
| hpcaitech/Open-Sora · PKU-YuanGroup/Open-Sora-Plan | 30k · 12k | Apache / MIT | Não | Reproduções abertas do Sora; pesquisa. |
| Stability-AI/generative-models | 27k | MIT código, pesos própria | Não | Stable Video Diffusion (imagem→vídeo). |
| Doubiiu/DynamiCrafter | 3k | Apache-2.0 | Não | Anima uma imagem parada. |
| aigc-apps/EasyAnimate | 2k | Apache-2.0 | Não | Vídeo longo em alta resolução. |
| AILab-CVC/VideoCrafter | 5k | Própria | Não | VideoCrafter2. |
| lllyasviel/FramePack | 17k | Apache-2.0 | **Não: README exige NVIDIA RTX 30/40/50** (6 GB) | Vídeo longo com pouca memória, quadro a quadro. Ideia: gerar em pedaços com contexto do pedaço anterior. |
| PKU-YuanGroup/StreamingT2V | — | — | — | **Link errado**; o certo é `Picsart-AI-Research/StreamingT2V` (1,6k ★). |
| genmoai/mochi | — | — | — | **Não existe** com esse nome. |

### 2. Animação 2D e de personagem
| Repo | ★ | Licença | Roda aqui? | O que é / o que aprender |
|---|---|---|---|---|
| KwaiVGI/LivePortrait (agora KlingAIResearch) | 20k | MIT código; rosto InsightFace não comercial | Não (CUDA; instalador Windows é NVIDIA) | Anima retrato a partir de um vídeo-guia. Ideia: **retargeting de expressão** (olhos, boca, cabeça) a partir de um ator. |
| MooreThreads/Moore-AnimateAnyone · magic-research/magic-animate · Tencent/MimicMotion | 3,5k · 11k · 2,7k | Apache · BSD · própria | Não | Imagem + sequência de pose → vídeo do personagem. Redesenha a cada quadro. |
| Zejun-Yang/AniPortrait | 5k | Apache-2.0 | Não | Áudio → retrato falando (fotorrealista). |
| **Doubiiu/ToonCrafter** | 6k | Apache-2.0 | Não (README: 24-27 GB, comunidade baixou para ~10-12 GB NVIDIA) | **O mais próximo do nosso estilo:** gera os *entremeios* entre dois desenhos-chave de desenho animado. Ideia que vale: chave → entremeio com *timing* de anime (já temos procedural: `chaves`, `estalo`, `emDois`). |
| AliaksandrSiarohin/first-order-model · yoyo-nb/Thin-Plate-Spline-Motion-Model | 15k · 3,6k | MIT | Só CPU lento | Deforma uma imagem seguindo pontos-chave de um vídeo. Ideia: pontos-chave guiando partes do desenho. |
| PaddlePaddle/PaddleGAN | 8k | Apache-2.0 | Não (Paddle CUDA) | Coleção: first-order, Wav2Lip, upscale. |
| BadToBest/EchoMimic (agora antgroup/echomimic) | 4k | Apache-2.0 | Não | Áudio → retrato falando. |

### 3. Captura de movimento e transferência
| Repo | ★ | Licença | Roda aqui? | O que é / o que aprender |
|---|---|---|---|---|
| **google-ai-edge/mediapipe** | 38k | Apache-2.0 | **Sim (CPU, Python ou navegador)** | Pose do corpo (33 pontos), mãos, rosto (478 pontos + blendshapes) a partir de vídeo comum. **O mais útil da lista** (ver "Como usar aqui"). |
| Arcomade/BlendCap | 174 | GPL-3.0 | Provável (Blender; ver dependências) | Captura de um vídeo só para Blender. Para o projeto `animacao-blender`. Novo (push 05/12/2026): testar antes. |
| Mwni/blender-animation-retargeting | 752 | sem licença | Sim (Blender) | Passa animação de um esqueleto para outro (ex.: Mixamo → personagem). Projeto `animacao-blender`. |
| open-mmlab/mmpose · ViTAE-Transformer/ViTPose · IDEA-Research/DWPose | 8k · 2k · 3k | Apache-2.0 | Só CPU lento / ONNX | Pose mais precisa que o MediaPipe; DWPose é o padrão do ControlNet. Para nós o MediaPipe basta. |
| CMU-Perceptual-Computing-Lab/openpose | 35k | **Não comercial** | Não | Clássico; licença acadêmica. Não usar. |
| xenoaitham/riggermortis | 2 | MIT | ? | Pose por imagem/vídeo para Blender. **2 estrelas, sem histórico: não instalar.** |
| tencent-ailab/human4d | — | — | — | **Não existe.** O mais próximo: `DSaurus/Human4DiT` (119 ★), vídeo 360° de pessoa. |

### 4. Rigging, modelagem e 3D
| Repo | ★ | Licença | Roda aqui? | O que é |
|---|---|---|---|---|
| blender/blender | 23k | GPL | Sim (já instalado, 5.3, Eevee) | Projeto `animacao-blender`. |
| vchoutas/smplx | 2,8k | **Não comercial (modelo SMPL-X)** | Sim | Corpo humano paramétrico. Licença não serve. |
| facebookresearch/pytorch3d | 10k | BSD | Só CPU | Pesquisa 3D com PyTorch. Sem uso aqui. |
| isl-org/Open3D | 14k | MIT | Sim | Nuvens de pontos/malhas. Sem uso no 2D-em-3D. |
| Amorano/JRemesh-Tools | — | — | — | **Não existe.** Parecido: `angjminer/jremesh-tools` (14 ★). |
| meshcapade/body-models | — | — | — | **Não existe.** |

### 5. Rosto e sincronia labial
| Repo | ★ | Licença | Roda aqui? | O que aprender |
|---|---|---|---|---|
| TMElyralab/MuseTalk | 7k | MIT código | Não | Lip sync em tempo real (fotorrealista). |
| Rudrabha/Wav2Lip | 13k | **Não comercial** | Não | Clássico; proibido em canal monetizado. |
| OpenTalker/SadTalker (Winfredy/SadTalker = mesmo repo, link antigo) | 14k | Apache código | Não | Áudio → cabeça falando com movimento 3D. |
| KwaiVGI/LivePortrait | — | — | — | Repetido (ver seção 2). |
Nossos rostos são desenhados em vetor: a boca já segue o áudio (`fala` de `falaNoTempo`/`falaDoAudio`). Nenhum destes melhora
isso sem trocar o desenho por foto. Ideia que vale: **visemas** (A/E/O/M-B-P/F) em vez de só "abertura" (ver "Próximos passos").

### 6. Interpolação e melhoria de vídeo
| Repo | ★ | Licença | Roda aqui? | O que aprender |
|---|---|---|---|---|
| hzwer/ECCV2022-RIFE (megvii-research = mesmo repo) | 5,8k | MIT | **Sim pela versão ncnn-Vulkan** (`rife-ncnn-vulkan`, dentro do video2x) | Cria quadros entre quadros. **Não usar no boneco:** desfaz o "em dois" (regra 22/37) e borra o contorno. |
| google-research/frame-interpolation (FILM) | 3k | Apache | Não (TF CUDA) | **Arquivado.** Bom em movimento grande. |
| 98mxr/GMFSS_Fortuna | 87 | MIT | Não | Interpolação feita para anime. |
| **k4yt3x/video2x** | 23k | AGPL-3.0 | **Sim (Vulkan, AMD ok)** | Upscale (Real-ESRGAN, Real-CUGAN, Anime4K) e RIFE num programa. Uso possível: renderizar em `--scale=0.5` e subir para 1080×1920 com Real-CUGAN (anime) para ganhar tempo de render. Testar antes de adotar. |

### 7. Fluxos e automação
| Repo | ★ | Licença | Roda aqui? | O que é |
|---|---|---|---|---|
| comfyanonymous/ComfyUI (agora Comfy-Org) · ComfyUI-Manager | 151k · 17k | GPL-3.0 | Mal (DirectML em AMD no Windows, lento; vídeo não) | Interface em nós para todos os modelos acima. |
| deforum-art/sd-webui-deforum (agora deforum/) | 2,8k | — | Não | Animação "viagem de câmera" do SD; parado desde 2024. |
| Stefanobeck/comfyui-reforum | 0 | MIT | — | Porte não oficial do Deforum. **0 estrelas: não instalar.** |
| facebookresearch/sam2 · IDEA-Research/Grounded-SAM-2 | 20k · 4k | Apache-2.0 | Lento em CPU | Recorta e segue objetos em vídeo. Uso possível: recortar o personagem num vídeo de referência para estudar o tempo do movimento. |

### 8. Coleções
`ishandutta2007/Awesome-AI-Animation-Motion-Graphics` (0 ★), `backblaze-labs/awesome-video-generation` (47 ★),
`EdisonTKPcom/Awesome-Craft-VideoGen` (0 ★), `naranyala/awesome-3d-blender-characters` (0 ★) e os tópicos
`github.com/topics/ai-animation | motion-transfer | retargeting`: listas de links, sem código. Voltar nelas quando faltar
uma ferramenta específica; conferir estrelas e licença de cada item antes.

## Reel "10 ferramentas Claude + edição de vídeo" (@igao.ia, avaliado 25/12/2026)
Reel: https://www.instagram.com/reels/DhWEGpzB_wf/ . Conferido no GitHub em 25/12/2026. Nada instalado.
Filtro: nossos vídeos são animação gerada no Remotion + narração ElevenLabs, sem gravação de câmera. Ferramenta feita para
"talking head" (corte de erro, zoom na fala, cor de câmera) quase não serve aqui.

### Os melhores para nós (adotar)
| Repo | ★ | Licença | Roda aqui? | Uso aqui |
|---|---|---|---|---|
| **yt-dlp/yt-dlp** | 218k | Unlicense | Sim. **Instalado 25/12/2026** (`winget install yt-dlp.yt-dlp`, traz o FFmpeg junto) | Baixar vídeos de referência dos canais para estudo (`CANAIS.md`, `analisar_video.mjs`) e o áudio de referência da música para casar tempos. Só vídeo nosso, livre ou autorizado; nunca reenviar conteúdo de terceiros. |
| **gl-transitions/gl-transitions** | 2,3k | MIT (2 transições BSD) | Sim (GLSL/WebGL, AMD ok) | Coleção de transições em shader. Portar 2-3 para `comum/transicoes.ts` como `ShaderMaterial` do three.js (ex.: `directionalwarp`, `ripple`, `crosswarp`) para troca de cenário além de `Pincelada`/`FolhaPassa`. Copiar o cabeçalho de autor/licença junto. |
| remotion-dev/remotion | 81k | Própria (grátis até 3 pessoas) | Sim | **Já é a base do projeto.** Nada a fazer. |

### Só a ideia (não instalar)
| Repo | ★ | Licença | Por que não / o que aproveitar |
|---|---|---|---|
| browser-use/video-use | 33k | MIT | Skill de Claude que corta "umm", pausas e tomadas ruins de gravação real (pede ElevenLabs API para transcrever). Não temos gravação. Ideias boas: **fade de 30 ms no áudio a cada corte** (evita estalo) e **autoavaliação nos pontos de corte** antes de entregar (já parecido com `short_qa.py`). |
| xDarkzx/Audacity-MCP | 174 | Apache-2.0 | 144 ferramentas no Audacity 3.x via `mod-script-pipe` (Audacity 4 não funciona). A narração da ElevenLabs já vem limpa; para normalizar volume basta `ffmpeg -af loudnorm`. Voltar nele só se o usuário gravar a própria voz. |
| isaacrowntree/color-grade-ai | 55 | MIT | Gera LUT `.cube` para corrigir cor de filmagem de câmera. Nossa cor sai da paleta do cenário; não há o que corrigir. Repositório pequeno. |
| louisedesadeleer/add-zooms · b-roll-finder | 19 · 196 | MIT | Achados no vídeo (itens 4 e 5). Zoom por transcrição e B-roll de banco de imagens para vídeo de pessoa falando. Nosso `camCortes` já faz o empurrão de câmera. |

### Os 2 que só aparecem no vídeo (itens 3 e 9)
A legenda lista 8; o vídeo mostra 10 (lido com yt-dlp, 25/12/2026). O guia completo vai por DM ("PLUGIN"), então não há
link oficial. Busca no GitHub por nome exato não achou nada confiável.
| # | No vídeo | O que faz | Melhor equivalente público | Uso aqui |
|---|---|---|---|---|
| 3 | Reverse Engineer | Estuda um vídeo de referência e transforma cortes, zooms, ritmo e transições num `SKILL.md` de edição seu. | **louisedesadeleer/winning-structures** (44 ★, MIT): baixa o vídeo (yt-dlp), transcreve palavra a palavra e o Claude divide o roteiro em "beats" (gancho, mecanismo, frase de impacto, CTA). | **Vale testar.** Bom para estudar os reels dos canais de referência. Ler `docs/structure-anatomy.md` (5 vídeos virais anotados frase a frase) antes do próximo roteiro. Local; sem API se usar o Claude Code no PATH. |
| 9 | Suggest Sound Effects | Sugere efeito sonoro (pop, boom, zap, ding) em cada momento do vídeo. | Nenhum repositório confiável com esse nome. | Fazer do nosso jeito: lista de momentos (`estalo`, troca de cena, banner) no roteiro + efeitos CC0 do openverse.org. |

Repos da mesma busca com nome parecido e muitas estrelas de repente (`lemomo-ai/lemo-opuscar`, `hypit-ai/hypit`,
`haidrrrry/claude-remotion-skill`): não rodar sem ler o código antes (mesma regra de "baixa confiança" acima).

## Reel "18 repositórios grátis de animação" (@daros_ia, avaliado 25/12/2026)
Reel: https://www.instagram.com/reels/DhOklvUTUkV/ . Os nomes só aparecem no vídeo: baixado com yt-dlp para leitura dos
quadros (não fica no repositório, não repostar). Os 18 conferidos no GitHub em 25/12/2026; todos existem. Nada instalado.
Atenção: 9 dos 18 foram criados entre set. e out. de 2026 e já têm milhares de estrelas. Ler o código antes de rodar.

### Os melhores para nós (adotar)
| # | Repo | ★ | Licença | Uso aqui |
|---|---|---|---|---|
| 15 | **librosa/librosa** | 10k | ISC | Achar BPM e batidas da música (`librosa.beat.beat_track`) e o começo do refrão. Casar cortes de câmera, `estalo` e o Banner na batida. Roda em CPU. Ainda não temos isso. |
| 17 | **remotion-dev/skills** | 10k | sem licença no GitHub (repo oficial do Remotion) | Skill oficial do Remotion para o Claude: boas práticas de composição, áudio, legenda e render. Instalar como skill do Claude Code e ler junto com `docs/api.md`. |
| 2 | **LottieFiles/motion-design-skill** | 5k | MIT | Princípios de motion (tempo, easing, coreografia, 12 princípios da Disney) em formato de skill. Comparar com `regras-animacao.md` e trazer o que faltar. |
| 8 | **Alchemist0823/three.quarks** | 1,5k | MIT | Partículas e VFX para three.js: chuva, faísca, poeira, neve, fumaça nos cenários 3D. Testar se roda com three 0.187 e no render da GPU (ANGLE). |

### Vale testar depois (ler o código antes)
| # | Repo | ★ | Licença | Por quê |
|---|---|---|---|---|
| 1 | NiazMorshed2007/reanimate | 4,3k | MIT | Skill que copia uma animação quadro a quadro e confere se a cópia se move igual. Junto com o yt-dlp, serve para estudar o tempo de um movimento de referência. Criado 29/10/2026, sem push desde 31/10. |
| 13 | Tejashmakwana/motionmaxxing | 2,4k | Apache-2.0 | Skill "tirar a cara de IA" de vídeo de motion. Bate com a regra 37. Ler como lista de checagem, não instalar às cegas (1 push só). |

### Já temos ou não serve
| # | Repo | Situação |
|---|---|---|
| 16 | m-bain/whisperX (27k, BSD) | Já temos `scripts/palavras_whisper.py` (faster-whisper) e o `palavras.json` da ElevenLabs. WhisperX alinha melhor, mas pede CUDA para ser rápido. |
| 18 | FFmpeg/FFmpeg (70k) | Já vem no Remotion e agora no winget do yt-dlp. |
| 9 | pmndrs/react-postprocessing (2k, MIT) | Já usamos `postprocessing` direto. |
| 14 | WordPress/openverse (1,4k, MIT) | Usar o **site** openverse.org para achar efeito sonoro com licença livre. Preferir CC0; CC-BY pede crédito na legenda. |
| 7 | arjun988/blender-skills (9,5k, MIT) | Só para o projeto `animacao-blender`. |
| 10 | cocopon/tweakpane (4,9k, MIT) | Painel de ajuste ao vivo. O Remotion Studio já mostra as props. |
| 6 | ManimCommunity/manim (45k, MIT) | Animação de fórmula matemática. Fora do nosso estilo. |
| 3, 4, 5, 11, 12 | mg-styles-15, huashu-art-motion, anidoodle, EffectCraft (Rust), cinetic | Motion graphics e filme de lançamento em código, outra estética. Só olhar ideias de transição e tipografia. |

## Links quebrados e de baixa confiança
- **Não existem:** `genmoai/mochi`, `PKU-YuanGroup/StreamingT2V` (certo: `Picsart-AI-Research/StreamingT2V`),
  `tencent-ailab/human4d`, `Amorano/JRemesh-Tools`, `meshcapade/body-models`.
- **Repetidos:** LivePortrait (2×), SadTalker (Winfredy = OpenTalker), RIFE (megvii-research = hzwer).
- **Novos, com 0-2 estrelas:** `xenoaitham/riggermortis`, `Stefanobeck/comfyui-reforum` e as 3 listas "awesome" com 0 ★.
  Repositório desconhecido pode trazer código malicioso: não rodar sem ler o código antes.

## O que já virou código (a ideia de cada um, feita do nosso jeito)
| Ideia (de onde) | No nosso kit |
|---|---|
| Separar aparência e movimento (AnimateDiff) | `toon.ts` desenha; `animacao.ts`/`CenaViva` movem |
| Entremeios com timing de anime (ToonCrafter) | `chaves`, `estalo`, `assenta`, `emDois` (12 desenhos/s) |
| Squash & stretch | `amassaEstica` em `Ator.escala` |
| Câmera com cortes e empurrão (todos os T2V "cinematográficos") | `camCortes` |
| Boca pelo áudio (SadTalker, MuseTalk) | `fala` + `falaDoAudio` |

## Como usar aqui (o que de fato vale testar)
1. **MediaPipe → atuação do boneco (melhor ganho).** O usuário grava ele mesmo (celular) fazendo a cena: susto, choro,
   aceno. Um script Python lê o vídeo com MediaPipe Pose + Face Landmarker (CPU) e grava um JSON por quadro com
   inclinação da cabeça e do tronco, altura dos ombros (encolher), mãos (perto do rosto/peito/acenando), pulo, e os
   blendshapes do rosto (olho fechado, boca aberta, sobrancelha). O `CenaViva` lê esse JSON e escolhe `headTilt`, `tilt`,
   `encolher`, `maos`, `pulo`, `expr` e `fala`, já **em dois** e com as poses seguradas (simplificar a curva em chaves,
   não copiar quadro a quadro, senão fica com cara de captura). Roda na RX 580/CPU, licença Apache, nada de IA desenhando.
2. **video2x (Real-CUGAN) para render mais rápido:** testar render em meia escala + upscale anime. Só adotar se o contorno
   ficar igual ao render cheio.
3. **Projeto Blender (`animacao-blender`):** `blender-animation-retargeting` (Mixamo → personagem) e, depois de ler o código,
   `BlendCap` (vídeo → animação).
4. **Não usar:** geradores de vídeo, LivePortrait/Wav2Lip/SadTalker/MuseTalk nos vídeos, RIFE no boneco, OpenPose/SMPL-X
   (licença), repositórios de 0-2 estrelas.

## Próximos passos possíveis
- Script `templates/scripts/atuar.py` (MediaPipe) + leitor `comum/atuacao.ts` (item 1 acima).
- Visemas na boca do `toon.ts` (A, E, O, U, M/B/P, F/V) tirados das palavras do `palavras.json` da ElevenLabs.

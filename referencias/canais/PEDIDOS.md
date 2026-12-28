# Pedidos de música dos comentários (Instagram @foxyapollyon.m)

Regra do usuário (26/12/2026): **todo pedido de música nos comentários entra aqui, e o topo da fila é sempre o próximo
vídeo de música.** Atualizar antes de escolher a próxima música e depois de cada vídeo postado.

## Como atualizar
1. Windsor `get_data`, conector `instagram`, campos `media_permalink`, `comment_text`, `comment_like_count`,
   `comment_timestamp`, `date_preset` `last_30dT` (o teste grátis do Windsor só lê 30 dias). A data filtra o **post**,
   não o comentário: reels com mais de 30 dias não voltam.
2. Pegar só pedidos de música ("faz de…", "Dia N pedindo…", nome de música solto). Nome de usuário não entra aqui (este
   arquivo é público): vai em `QUEM-PEDIU.md`, na mesma pasta, que fica só no PC (campo `comment_username`).
3. Somar os pedidos de cada música (o mesmo pedido repetido em dias diferentes conta de novo: mostra insistência).
4. Ordem da fila: mais pedidos primeiro; empate = curtidas no pedido, depois o pedido mais recente.
5. **Quem pediu é sempre marcado (usuário, 28/12/2026):** todo vídeo feito a pedido sai com o primeiro comentário marcando a
   pessoa (`firstCommentText` no Metricool: "@fulano você pediu e saiu!" + convite para pedir a próxima).
6. Música feita: sai da fila e vai para "Atendidos" com a data e o link do reel.

## Fila (próximo = linha 1) · atualizado 28/12/2026
| # | Música | Artista | Pedidos | Curtidas | Último pedido | Obs. |
|---|---|---|---|---|---|---|
| 1 | Stalk Your Socials | Sorrow | 5 | 12 | 25/12 |  |
| 2 | Goddess | Laufey | 4 | 11 | 22/12 | "Dia 1…4 pedindo" |
| 3 | Stress Relief | Late Night Drive Home | 4 | 3 | 21/12 | "Dia 1…3 pedindo" |
| 4 | Undressed | sombr | 3 | 5 | 28/12 | Subindo: 2 pedidos nas últimas 24 h. |
| 5 | Reflections | The Neighbourhood | 2 | 4 | 12/12 |  |
| 6 | Please Give Me a Red Pen | siinamota | 2 | 2 | 20/12 | Última música dele. Tema pesado: linha do CVV 188. |
| 7 | Good Luck, Babe! | Chappell Roan | 1 | 29 | 25/12 | Pedido único com mais curtidas. |
| 8 | Odoriko | Vaundy | 1 | 3 | 20/12 |  |
| 9 | Yoshiwara Lament | Asa (vocaloid) | 1 | 3 | 20/12 |  |
| 10 | Why'd You Only Call Me When You're High? | Arctic Monkeys | 1 | 2 | 21/12 |  |
| 11 | Heat Abnormal | iyowa | 1 | 2 | 20/12 | Vocaloid (fandom forte, puxa comentário). |
| 12 | Crushed | Freya Skye | 1 | 1 | 27/12 |  |
| 13 | The Idea | blackbear | 1 | 1 | 26/12 |  |
| 14 | Naquela Mesa | Nelson Gonçalves | 1 | 1 | 20/12 | Comentário: "lembra meu avô". |
| 15 | Sunflower | Rex Orange County | 1 | 0 | 28/12 |  |
| 16 | Stan | Eminem | 1 | 0 | 22/12 | Tema pesado (violência, suicídio). |
| 17 | Unhappy | Sorrow | 1 | 0 | 21/12 | Mesmo pedido: Jester (Overtonight), Killswitch. |
| 18 | Dormi na Praça | Bruno & Marrone | 1 | 0 | 21/12 | Pode ser zoeira. |
| 19 | Hotel California | Eagles | 1 | 0 | 20/12 |  |
| 20 | Sakuran | MARETU | 1 | 0 | 05/12 | Pediu com o nome "Sofia" no vídeo. |

Lacy (Olivia Rodrigo): alguém comentou em 27/12 que o canal respondeu que seria a próxima. Confirmar com o usuário.

Não confirmados (só o nome, pode não ser pedido): "Samui", "Staying still", "eu te amo, mamãe" (Faouzia?).

## Atendidos (pedido → vídeo)
| Música | Artista | Pedidos | Situação |
|---|---|---|---|
| AiAiA | Ado | 10 ("Dia 1…10 pedindo") | Versão 3D, agendado 28/12 10h |
| Hot Girl Bummer | blackbear | 1 | Pronto, agendado 26/12 10h |
| Young Girl A | siinamota | 1 | Postado |
| Unethical | — | 1 | Postado |
| IDFC | blackbear | 1 | Postado |
| Chemistry | Gigi Perez | 1 | Postado |
| My Ordinary Life | The Living Tombstone | 1 | Postado |
| Beanie | Chezile | 2 | Postado |
| Friends | Chase Atlantic | 1 | Postado |
| Let Down | Radiohead | 1 | Postado |
| Creep | Radiohead | 1 | Postado |

Outros pedidos que se repetem nos comentários (não são música): **colocar a tradução da letra na tela** (3×) e
"larp"/"larpou" quando a história parece inventada (seguir só o que a música canta).

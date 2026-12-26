# Pedidos de música dos comentários (Instagram @foxyapollyon.m)

Regra do usuário (26/12/2026): **todo pedido de música nos comentários entra aqui, e o topo da fila é sempre o próximo
vídeo de música.** Atualizar antes de escolher a próxima música e depois de cada vídeo postado.

## Como atualizar
1. Windsor `get_data`, conector `instagram`, campos `media_permalink`, `comment_text`, `comment_like_count`,
   `comment_timestamp`, `date_preset` `last_30dT` (o teste grátis do Windsor só lê 30 dias). A data filtra o **post**,
   não o comentário: reels com mais de 30 dias não voltam.
2. Pegar só pedidos de música ("faz de…", "Dia N pedindo…", nome de música solto). Não guardar nome de usuário.
3. Somar os pedidos de cada música (o mesmo pedido repetido em dias diferentes conta de novo: mostra insistência).
4. Ordem da fila: mais pedidos primeiro; empate = curtidas no pedido, depois o pedido mais recente.
5. Música feita: sai da fila e vai para "Atendidos" com a data e o link do reel.

## Fila (próximo = linha 1) · atualizado 26/12/2026
| # | Música | Artista | Pedidos | Curtidas | Último pedido | Obs. |
|---|---|---|---|---|---|---|
| 1 | Stalk Your Socials | Sorrow | 5 | 1 | 25/12 | |
| 2 | Goddess | Laufey | 4 | 9 | 22/12 | "Dia 1…4 pedindo" |
| 3 | Stress Relief | Late Night Drive Home | 4 | 3 | 21/12 | "Dia 1…3 pedindo" |
| 4 | Please Give Me a Red Pen | siinamota | 2 | 0 | 20/12 | Última música dele. Tema pesado: linha do CVV 188. |
| 5 | Reflections | The Neighbourhood | 2 | 4 | 12/12 | |
| 6 | Good Luck, Babe! | Chappell Roan | 1 | 4 | 25/12 | |
| 7 | Undressed | sombr | 1 | 0 | 25/12 | |
| 8 | Stan | Eminem | 1 | 0 | 22/12 | Tema pesado (violência, suicídio). |
| 9 | Why'd You Only Call Me When You're High? | Arctic Monkeys | 1 | 2 | 21/12 | |
| 10 | Unhappy | Sorrow | 1 | 0 | 21/12 | Mesmo pedido: Jester (Overtonight), Killswitch. |
| 11 | Heat Abnormal | iyowa | 1 | 2 | 20/12 | Vocaloid (fandom forte, puxa comentário). |
| 12 | Odoriko | Vaundy | 1 | 3 | 20/12 | |
| 13 | Yoshiwara Lament | Asa (vocaloid) | 1 | 3 | 20/12 | |
| 14 | Hotel California | Eagles | 1 | 0 | 20/12 | |
| 15 | Naquela Mesa | Nelson Gonçalves | 1 | 0 | 20/12 | Comentário: "lembra meu avô". |
| 16 | Dormi na Praça | Bruno & Marrone | 1 | 0 | 21/12 | Pode ser zoeira. |
| 17 | Sakuran | MARETU | 1 | 0 | 05/12 | Pediu com o nome "Sofia" no vídeo. |

Não confirmados (só o nome, pode não ser pedido): "Samui", "Staying still", "eu te amo, mamãe" (Faouzia?).

## Atendidos (pedido → vídeo)
| Música | Artista | Pedidos | Situação |
|---|---|---|---|
| AiAiA | Ado | 7 ("Dia 1…7 pedindo") | Pronto, agendado 28/12 10h |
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

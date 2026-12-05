# Regras de animação completas (520 regras, lista do usuário, 05/12/2026)

As 55 regras do `CLAUDE.md` são o núcleo e valem em todo vídeo. Este arquivo tem as 520 regras completas, em 32 categorias.
Não é para ler tudo a cada vídeo. Antes de animar uma cena, leia as categorias que a cena usa (andar → 06 e 07; luta → 09;
fala → 19) e confira a cena contra elas antes de entregar.

## Como usar (do próprio usuário)
Não mandar as regras todas como um prompt único: elas viram um sistema de validação, separado por responsabilidade.
Cada regra tem uma classificação:

| Classificação | Significado |
|---|---|
| Obrigatória | Não pode ser violada |
| Condicional | Aplicável somente em determinadas cenas |
| Artística | Depende de aprovação humana |
| Automática | Pode ser verificada por software |
| Manual | Precisa de avaliação visual |

Cada categoria abaixo traz a classificação que vale para as regras dela e, quando ajuda, como ela se liga ao nosso kit
(boneco desenhado em canvas por `comum/toon.ts`, posto num cartão virado para a câmera dentro do mundo 3D do three.js).

---

## Categoria 01 — Identidade e consistência do personagem
Classificação: Obrigatória · Manual.
1. O personagem deve manter a mesma identidade visual em todas as cenas.
2. O formato do rosto não pode mudar aleatoriamente.
3. A distância entre os olhos deve permanecer consistente.
4. A posição do nariz deve respeitar o modelo original.
5. A boca deve manter seu estilo de desenho.
6. O tamanho da cabeça deve permanecer proporcional ao corpo.
7. O cabelo deve preservar seu formato característico.
8. A cor do cabelo deve permanecer consistente.
9. As roupas devem manter os mesmos desenhos e cores.
10. Os acessórios não podem desaparecer entre quadros.
11. A anatomia estilizada deve respeitar o modelo aprovado.
12. As mãos devem manter a quantidade correta de dedos quando visíveis.
13. Os pés devem preservar seu formato.
14. O personagem não pode sofrer alterações de identidade provocadas pela IA.
15. Toda alteração permanente no design deve possuir uma versão aprovada.

## Categoria 02 — Desenho e estética 2D
Classificação: Obrigatória · Manual.
16. Os contornos devem manter espessura coerente.
17. As linhas não podem apresentar tremulação involuntária.
18. As cores chapadas devem permanecer estáveis.
19. As sombras desenhadas devem respeitar o estilo artístico.
20. O desenho não deve apresentar ruído visual.
21. Os gradientes devem ser usados conforme o padrão artístico.
22. A silhueta deve ser reconhecível.
23. O contraste entre personagem e cenário deve ser suficiente.
24. O desenho deve preservar sua resolução original.
25. Não devem existir bordas transparentes indesejadas.
26. As partes sobrepostas devem respeitar a ordem de composição.
27. As texturas não podem mudar aleatoriamente.
28. A perspectiva interna do desenho deve ser consistente.
29. O estilo de iluminação deve ser uniforme.
30. Toda nova pose deve respeitar o guia visual do personagem.

## Categoria 03 — Rigging e esqueleto 2D
Classificação: Condicional. Nosso boneco não tem malha com pesos: as articulações são os pontos de `bodyFront`/`bodySide`
em `toon.ts` (ombro, cotovelo, mão, quadril, joelho, pé). As regras valem para esses pontos.
31. Cada articulação deve possuir um ponto de rotação definido.
32. Os ossos devem respeitar a hierarquia estabelecida.
33. A cabeça deve acompanhar os movimentos do pescoço.
34. O tronco deve controlar a posição central do corpo.
35. Os braços devem possuir articulações independentes.
36. Os antebraços devem acompanhar os cotovelos.
37. As mãos devem acompanhar os pulsos.
38. As pernas devem acompanhar os quadris.
39. Os pés devem acompanhar os tornozelos.
40. A hierarquia não pode possuir ciclos.
41. Os limites de rotação devem respeitar a anatomia estilizada.
42. As deformações devem evitar estiramentos excessivos.
43. Os pesos das malhas devem ser distribuídos suavemente.
44. As articulações não podem inverter sua orientação inesperadamente.
45. A posição de repouso deve ser registrada como referência.

## Categoria 04 — Anatomia e deformação
Classificação: Obrigatória · Manual.
46. Os membros devem preservar suas proporções visuais.
47. Os cotovelos devem dobrar na direção correta.
48. Os joelhos devem respeitar sua direção natural de flexão.
49. O ombro deve permitir movimentos sem deformar o pescoço.
50. A região do quadril deve suportar movimentos de pernas.
51. O tronco deve acompanhar rotações corporais.
52. As mãos devem permanecer conectadas aos braços.
53. Os pés não podem se separar visualmente das pernas.
54. O cabelo deve acompanhar a cabeça com atraso controlado.
55. As roupas devem acompanhar os movimentos do corpo.
56. As deformações não podem criar buracos na imagem.
57. As articulações não podem provocar sobreposição visual indevida.
58. Os membros devem manter volume visual suficiente.
59. As poses extremas devem passar por validação.
60. O personagem deve preservar sua silhueta nas poses principais.

## Categoria 05 — Princípios clássicos da animação
Classificação: Artística. Kit: `chaves`, `antecipa`, `assenta`, `ventoAtrasado` (`comum/animacao.ts`).
61. Antecipação deve preparar ações importantes.
62. A ação principal deve possuir leitura visual clara.
63. O movimento deve respeitar aceleração e desaceleração.
64. A interpolação não deve deixar movimentos mecânicos.
65. Movimentos secundários devem complementar a ação principal.
66. O corpo deve apresentar continuidade de movimento.
67. A ação deve respeitar o princípio de arcos quando aplicável.
68. A deformação estilizada deve ser intencional.
69. O tempo de cada movimento deve transmitir a emoção correta.
70. A pose deve comunicar claramente a intenção.
71. A ação não deve apresentar movimentos desnecessários.
72. A preparação de um salto deve preceder a impulsão.
73. O impacto deve apresentar uma resposta visual.
74. O movimento deve possuir início, desenvolvimento e conclusão.
75. O exagero deve preservar a legibilidade da ação.

## Categoria 06 — Movimentação corporal
Classificação: Obrigatória.
76. O personagem deve possuir uma pose de repouso definida.
77. A caminhada deve apresentar alternância coerente entre as pernas.
78. Os braços devem acompanhar o ritmo da caminhada.
79. O tronco deve apresentar pequenas compensações durante a locomoção.
80. A corrida deve apresentar maior amplitude de movimento.
81. A velocidade da animação deve acompanhar a velocidade de deslocamento.
82. O personagem não deve deslizar involuntariamente.
83. Os pés devem apresentar contato visual com o chão.
84. O movimento deve possuir distribuição de peso coerente.
85. As mudanças de direção devem apresentar preparação corporal.
86. A cabeça deve acompanhar movimentos importantes do corpo.
87. Os movimentos devem respeitar a escala do personagem.
88. A animação deve evitar mudanças bruscas de posição.
89. A movimentação deve preservar a silhueta.
90. Cada ciclo de movimento deve possuir pontos de sincronização.

## Categoria 07 — Caminhada, corrida e locomoção
Classificação: Obrigatória. Kit: `mode: "anda"` + `fasePasso` (o passo tem que bater com o quanto o `onde(t)` anda).
91. A caminhada deve possuir ciclos reproduzíveis.
92. O ciclo deve começar e terminar em poses compatíveis.
93. O contato dos pés deve ser identificado.
94. A fase de transferência de peso deve ser animada.
95. A fase de apoio deve preservar a posição do pé.
96. A fase de balanço deve movimentar a perna corretamente.
97. A corrida deve possuir uma fase de suspensão quando apropriado.
98. A velocidade dos ciclos deve acompanhar a velocidade do personagem.
99. A caminhada lenta deve apresentar movimentos reduzidos.
100. A caminhada rápida deve aumentar a frequência ou amplitude dos passos.
101. O personagem deve conseguir parar gradualmente.
102. A aceleração deve ser representada visualmente.
103. A desaceleração deve possuir uma pose de conclusão.
104. A movimentação lateral deve respeitar o direcionamento dos membros.
105. A transição entre caminhada e corrida deve ser contínua.

## Categoria 08 — Saltos, quedas e acrobacias
Classificação: Condicional (só cenas com pulo/queda). Kit: `pulo`.
106. O salto deve apresentar preparação.
107. A impulsão deve possuir uma pose identificável.
108. Os pés devem abandonar o chão de maneira coerente.
109. O corpo deve possuir uma trajetória visual contínua.
110. Os braços devem contribuir para o equilíbrio.
111. A queda deve respeitar a direção do movimento.
112. A aterrissagem deve apresentar absorção do impacto.
113. Os joelhos devem flexionar durante aterrissagens adequadas.
114. O tronco deve compensar o impacto.
115. Saltos longos devem possuir trajetória diferenciada.
116. Saltos curtos devem possuir menor amplitude.
117. Acrobacias devem possuir preparação e conclusão.
118. Rotações corporais devem preservar a orientação das articulações.
119. O personagem não deve atravessar o cenário durante a queda.
120. A recuperação após a aterrissagem deve ser animada.

## Categoria 09 — Combate e ações físicas
Classificação: Condicional (vídeos de games com luta/tiro). Kit: `prop: "pistol"` etc.
121. Cada ataque deve possuir uma pose inicial.
122. Cada ataque deve possuir antecipação.
123. A trajetória do golpe deve ser legível.
124. O impacto deve possuir um quadro ou pose de contato.
125. O alvo deve reagir ao impacto.
126. A força do golpe deve ser representada pela animação.
127. Golpes leves devem possuir respostas diferentes de golpes fortes.
128. A defesa deve possuir uma pose específica.
129. O bloqueio deve apresentar reação corporal.
130. A esquiva deve preservar o equilíbrio.
131. Os ataques devem respeitar o alcance visual.
132. A recuperação após o ataque deve ser animada.
133. Combos devem possuir transições compatíveis.
134. As animações de combate devem respeitar o posicionamento dos personagens.
135. Os efeitos visuais não devem ocultar completamente a ação principal.

## Categoria 10 — Expressões faciais e emoções
Classificação: Obrigatória · Artística. Kit: `expr`, `FACE`/`EXTRA` em `toon.ts`.
136. Cada emoção deve possuir uma referência visual.
137. As expressões devem respeitar a identidade facial.
138. Os olhos devem acompanhar a intenção do personagem.
139. As sobrancelhas devem contribuir para a expressão.
140. A boca deve acompanhar os diálogos.
141. O piscar deve ocorrer de maneira natural ou intencional.
142. A expressão deve acompanhar a situação narrativa.
143. A mudança emocional deve possuir transição apropriada.
144. A surpresa deve apresentar uma reação visual identificável.
145. A tristeza deve possuir características próprias.
146. A raiva deve apresentar tensão facial.
147. A alegria deve apresentar sinais faciais coerentes.
148. As expressões exageradas devem preservar a identidade.
149. As expressões não podem apresentar quadros incompatíveis.
150. O estado emocional deve ser mantido entre tomadas contínuas.

## Categoria 11 — Cabelo, roupas e acessórios
Classificação: Obrigatória. Kit: `vento`, `ventoAtrasado`.
151. O cabelo deve acompanhar o movimento da cabeça.
152. Mechas independentes devem possuir movimento secundário.
153. O cabelo deve respeitar a gravidade estilizada.
154. Roupas devem acompanhar as articulações.
155. Mangas devem respeitar a posição dos braços.
156. Saias devem possuir movimento complementar quando aplicável.
157. Capas devem acompanhar deslocamentos e mudanças de direção.
158. Gravatas e fitas devem apresentar movimento secundário.
159. Acessórios devem permanecer presos ao corpo.
160. Objetos carregados devem acompanhar as mãos.
161. Roupas não podem atravessar o corpo de maneira evidente.
162. O movimento do tecido deve respeitar o estilo artístico.
163. O cabelo não deve atravessar o rosto sem intenção.
164. Acessórios não podem desaparecer entre quadros.
165. Os elementos secundários não devem competir com a ação principal.

## Categoria 12 — Física e interação com o cenário
Classificação: Obrigatória · Automática (o caminho `onde(t)` pode ser checado contra a geometria; ver regra 31 do kit).
166. O personagem deve possuir uma posição de ancoragem no mundo.
167. A gravidade deve ser consistente.
168. A colisão deve respeitar os limites do personagem.
169. O personagem não deve atravessar paredes.
170. Os objetos devem reagir de maneira coerente às interações.
171. A interação deve considerar a posição das mãos.
172. A altura dos objetos deve ser respeitada.
173. O personagem deve possuir contato visualmente convincente com superfícies.
174. A sombra deve acompanhar a posição do personagem.
175. A profundidade deve determinar a ordem de oclusão.
176. A movimentação deve respeitar os limites do cenário.
177. O personagem deve possuir uma escala coerente com os objetos.
178. As interações devem considerar a distância entre personagens.
179. A física não deve alterar o desenho de maneira indesejada.
180. Os movimentos cinematográficos devem ser sincronizados com a física quando necessário.

## Categoria 13 — Câmera isométrica
Classificação: Condicional. Nossa câmera é de perspectiva (não isométrica); as regras valem para a câmera de cada cena.
181. A câmera deve possuir uma configuração de referência.
182. A inclinação deve permanecer consistente dentro de cada sequência.
183. A escala aparente do personagem deve ser controlada.
184. O personagem deve permanecer legível no enquadramento.
185. A câmera não deve cortar partes importantes sem intenção.
186. Os movimentos de câmera devem respeitar a composição.
187. O zoom deve preservar a qualidade do personagem.
188. O enquadramento deve considerar o espaço de movimentação.
189. A câmera deve acompanhar ações importantes.
190. A profundidade deve ser coerente com a posição da câmera.
191. A perspectiva do cenário não deve contradizer a apresentação do personagem.
192. Os planos cinematográficos devem possuir enquadramentos definidos.
193. As transições de câmera devem ser suaves quando necessário.
194. O movimento de câmera não deve gerar tremulação indesejada.
195. Cada cena deve registrar sua configuração de câmera.

## Categoria 14 — Billboard e integração 2D/3D
Classificação: Obrigatória. É exatamente o nosso caso (`comum/integra.ts`: `bonecoMesh`, `olheParaCamera`, `sombraContato`).
Atenção à 196: o **cartão** fica virado para a câmera, mas o **desenho** dentro dele muda conforme a direção do movimento
(frente, costas, perfil; regras 23 a 28 do `CLAUDE.md`).
196. O personagem deve permanecer orientado para a câmera.
197. O ponto de ancoragem deve permanecer nos pés.
198. A imagem deve preservar sua proporção.
199. O plano deve possuir transparência adequada.
200. A orientação do plano deve respeitar os eixos do mundo.
201. A sombra deve ser independente do sprite.
202. A iluminação do personagem deve combinar com a cena.
203. A oclusão deve respeitar os objetos 3D.
204. A ordem de renderização deve ser controlada.
205. A escala do personagem deve acompanhar a distância apropriada.
206. O personagem não deve parecer suspenso acima do chão.
207. O deslocamento no mundo deve ser separado da animação interna.
208. A câmera deve preservar a leitura visual da imagem.
209. Os efeitos 3D não devem destruir a legibilidade do desenho.
210. O personagem deve permanecer visualmente consistente em diferentes ambientes.

## Categoria 15 — Captura de movimento por IA
Classificação: Condicional (só quando um vídeo de referência for usado para tirar movimento; hoje não usamos).
211. Todo vídeo de referência deve possuir identificação.
212. A taxa de quadros original deve ser registrada.
213. A resolução original deve ser preservada nos metadados.
214. A IA deve identificar as articulações relevantes.
215. Cada articulação deve possuir um valor de confiança.
216. Pontos com baixa confiança devem ser sinalizados.
217. Articulações ocultas não devem ser inventadas silenciosamente.
218. O rastreamento deve manter a identidade da pessoa durante a sequência.
219. A escala corporal deve ser normalizada.
220. A orientação do corpo deve ser registrada.
221. O movimento deve preservar sua ordem temporal.
222. Quadros ausentes devem ser identificados.
223. O sistema deve detectar movimentos impossíveis ou improváveis.
224. Os resultados devem ser comparados com o vídeo original.
225. O processamento deve manter uma referência ao arquivo de origem.

## Categoria 16 — Processamento e retargeting por IA
Classificação: Condicional (junto com a 15).
226. O esqueleto de origem deve ser mapeado para o esqueleto de destino.
227. As proporções do personagem devem ser consideradas.
228. Os limites das articulações devem ser respeitados.
229. Os movimentos devem ser adaptados à anatomia desenhada.
230. A orientação dos membros deve ser preservada.
231. Os dados devem possuir uma escala temporal uniforme.
232. Os movimentos devem ser suavizados sem apagar detalhes.
233. As oscilações devem ser identificadas.
234. Os pontos ausentes devem ser tratados explicitamente.
235. O sistema deve detectar inversões de membros.
236. O movimento dos pés deve ser analisado separadamente.
237. O deslocamento do tronco deve ser preservado.
238. A amplitude deve ser ajustada ao personagem.
239. O resultado deve ser visualizado antes da exportação.
240. Toda conversão deve manter um registro dos parâmetros utilizados.

## Categoria 17 — Interpolação e quadros-chave
Classificação: Obrigatória. Kit: `chaves` (pose a pose com segura), `emDois`.
241. Cada animação deve possuir quadros-chave identificáveis.
242. As curvas de movimento devem possuir interpolação definida.
243. A interpolação não deve criar movimentos impossíveis.
244. A velocidade entre quadros deve ser controlada.
245. A aceleração deve respeitar a intenção da ação.
246. A desaceleração deve ser controlada.
247. A interpolação linear deve ser utilizada somente quando apropriada.
248. As curvas suaves não devem eliminar impactos.
249. As poses principais devem permanecer preservadas.
250. Quadros intermediários devem respeitar as poses de referência.
251. O sistema deve evitar oscilações entre quadros.
252. As transições devem respeitar a duração configurada.
253. Os ciclos devem possuir continuidade temporal.
254. A taxa de quadros deve ser consistente na exportação.
255. A interpolação deve preservar a legibilidade da silhueta.

## Categoria 18 — Sincronização e continuidade cinematográfica
Classificação: Obrigatória · Manual.
256. Cada cena deve possuir uma identificação única.
257. Cada tomada deve possuir um tempo de início.
258. A posição dos personagens deve ser registrada.
259. O estado emocional deve ser preservado entre tomadas contínuas.
260. As roupas devem manter continuidade.
261. Os objetos devem manter suas posições quando necessário.
262. O áudio deve possuir sincronização temporal.
263. Os diálogos devem respeitar a ordem narrativa.
264. Os movimentos devem acompanhar o ritmo da cena.
265. As transições não devem provocar mudanças inexplicáveis.
266. A posição final deve ser compatível com a próxima tomada.
267. A direção do olhar deve preservar a continuidade.
268. A iluminação deve manter continuidade quando a cena exigir.
269. Os cortes devem respeitar a intenção cinematográfica.
270. Toda alteração de continuidade deve ser intencional.

## Categoria 19 — Diálogos e sincronização labial
Classificação: Condicional (quando o boneco fala; a narração é em off). Kit: `fala`, `falaNoTempo`, `falaDoAudio`.
271. Cada fala deve possuir início e término registrados.
272. A boca deve acompanhar o áudio.
273. Os movimentos labiais devem respeitar os fonemas.
274. As expressões devem acompanhar a entonação.
275. As pausas devem possuir movimentos compatíveis.
276. O personagem não deve falar antes do áudio correspondente.
277. O personagem deve possuir poses de fala neutra.
278. As falas longas devem possuir variações faciais.
279. A cabeça pode acompanhar a entonação.
280. Os olhos devem manter movimentos coerentes com a conversa.
281. As expressões não devem contradizer o diálogo sem intenção.
282. A sincronização deve respeitar a velocidade da fala.
283. Os personagens devem respeitar os turnos de conversa.
284. A animação da boca deve ser independente da movimentação corporal.
285. O sistema deve permitir revisão manual do sincronismo.

## Categoria 20 — Iluminação e efeitos visuais
Classificação: Obrigatória · Manual. Kit: `LUZ_CENARIO`, `particulas`, `raioDeLuz`, `Acabamento`.
286. A iluminação do cenário deve possuir direção definida.
287. A sombra do personagem deve respeitar a direção da luz.
288. O personagem deve possuir contraste suficiente.
289. Os efeitos de brilho não devem apagar os contornos.
290. Os efeitos de partículas devem respeitar a profundidade.
291. A iluminação deve preservar as cores originais do desenho.
292. Os efeitos de fumaça devem possuir transparência adequada.
293. Os efeitos de impacto devem respeitar o momento da ação.
294. Os efeitos não devem permanecer após seu tempo previsto.
295. Os reflexos devem ser utilizados conforme o material.
296. Os efeitos de luz devem respeitar a composição.
297. As partículas não devem atravessar elementos de maneira incoerente.
298. Os efeitos de câmera devem ser utilizados com moderação.
299. Os efeitos visuais devem preservar a leitura do personagem.
300. Cada efeito deve possuir parâmetros controláveis.

## Categoria 21 — Áudio, música e efeitos sonoros
Classificação: Obrigatória (música e narração); Condicional (efeitos sonoros, quando houver).
301. Cada efeito sonoro deve possuir um evento de disparo.
302. Os passos devem acompanhar o contato dos pés.
303. O som de aterrissagem deve coincidir com o impacto.
304. Os golpes devem possuir sincronização com a ação.
305. A intensidade sonora deve acompanhar a intensidade do movimento.
306. Os diálogos devem possuir volume consistente.
307. A música deve respeitar o ritmo narrativo.
308. Os efeitos sonoros não devem atrasar a ação visual.
309. Os sons ambientes devem respeitar o cenário.
310. O áudio deve possuir configuração de mixagem.
311. Os efeitos devem respeitar a distância quando houver áudio espacial.
312. As pausas dramáticas devem considerar o silêncio.
313. Os movimentos labiais devem respeitar o áudio final aprovado.
314. A música não deve encobrir diálogos importantes.
315. Cada faixa de áudio deve possuir identificação e sincronização.

## Categoria 22 — Renderização e qualidade técnica
Classificação: Automática. Padrão: 1080x1920, 30 fps; entrega em `out/<nome>/`.
316. A resolução final deve ser definida antes da produção.
317. A taxa de quadros deve ser padronizada.
318. Os sprites devem possuir resolução suficiente para o enquadramento.
319. A transparência deve ser preservada na composição.
320. Os contornos não devem apresentar serrilhamento excessivo.
321. O render deve preservar as cores aprovadas.
322. O movimento não deve apresentar quadros perdidos.
323. A renderização deve respeitar a ordem de composição.
324. As sombras devem possuir qualidade consistente.
325. Os efeitos devem respeitar a resolução final.
326. A exportação deve preservar a sincronização do áudio.
327. Os arquivos finais devem possuir nomenclatura padronizada.
328. As cenas devem possuir versões identificáveis.
329. Os arquivos temporários devem ser separados dos arquivos finais.
330. O render deve passar por inspeção antes da entrega.

## Categoria 23 — Automação, IA e controle de qualidade
Classificação: Automática.
331. Toda animação gerada deve possuir identificação de origem.
332. A IA deve registrar o modelo utilizado.
333. A IA deve registrar os parâmetros de processamento.
334. Os arquivos originais devem ser preservados.
335. O sistema deve identificar animações duplicadas.
336. Os movimentos devem possuir uma pré-visualização.
337. O sistema deve identificar quadros com deformações.
338. As animações devem passar por testes de continuidade.
339. O sistema deve identificar possíveis deslizes dos pés.
340. A qualidade deve possuir critérios mensuráveis.
341. A aprovação artística deve ser separada da validação técnica.
342. Os resultados rejeitados devem possuir justificativa.
343. As alterações devem possuir histórico.
344. A IA não deve sobrescrever arquivos aprovados sem autorização.
345. Os dados de captura devem poder ser reprocessados.

## Categoria 24 — Organização, produção e documentação
Classificação: Obrigatória.
346. Todo personagem deve possuir uma ficha técnica.
347. Toda animação deve possuir uma descrição.
348. Cada cenário deve possuir identificação única.
349. Cada cena deve possuir um roteiro ou descrição.
350. Os arquivos devem seguir uma estrutura de diretórios.
351. Os nomes dos arquivos devem seguir um padrão.
352. Os personagens devem possuir versões aprovadas.
353. Os cenários devem possuir versões aprovadas.
354. As animações devem possuir categorias.
355. Os movimentos devem possuir etiquetas de utilização.
356. As referências visuais devem ser armazenadas.
357. As alterações devem ser documentadas.
358. As dependências entre ferramentas devem ser registradas.
359. Os projetos devem possuir cópias de segurança.
360. A versão final deve ser reproduzível a partir dos arquivos e configurações aprovados.

## Categoria 25 — Atuação e intenção narrativa (361–380)
Classificação: Artística.
361. Toda cena deve ter um objetivo narrativo.
362. Cada movimento precisa transmitir uma intenção.
363. A animação deve respeitar o ritmo emocional da cena.
364. Evitar movimentos sem função narrativa.
365. Criar pausas antes de ações importantes.
366. Utilizar antecipação antes de movimentos bruscos.
367. Variar a velocidade conforme a emoção.
368. Criar contrastes entre movimentos lentos e rápidos.
369. Evitar transições emocionais instantâneas sem justificativa.
370. Usar poses fortes nos momentos importantes.
371. Preservar a silhueta do personagem em ações relevantes.
372. Evitar sobreposição visual entre personagens.
373. Controlar o tempo de permanência em cada pose.
374. Usar movimentos secundários para enriquecer a atuação.
375. Criar continuidade entre ações consecutivas.
376. Evitar mudanças bruscas de postura sem transição.
377. Utilizar composição visual para direcionar a atenção.
378. Respeitar a hierarquia visual da cena.
379. Sincronizar a atuação com a intenção do roteiro.
380. Cada cena deve possuir uma identidade visual própria.

## Categoria 26 — Inteligência artificial e interpretação de movimento (381–400)
Classificação: Condicional (junto com a 15, só com vídeo de referência).
381. Identificar automaticamente o corpo principal no vídeo.
382. Detectar quando existem múltiplas pessoas na gravação.
383. Separar os movimentos de cada pessoa.
384. Identificar o início e o fim de cada ação.
385. Classificar movimentos por categorias.
386. Detectar caminhadas, corridas e saltos.
387. Reconhecer movimentos de combate.
388. Identificar mudanças de direção.
389. Detectar movimentos repetitivos.
390. Identificar pausas naturais.
391. Reconhecer movimentos incompletos.
392. Detectar possíveis erros de rastreamento.
393. Identificar pontos corporais ocultos.
394. Estimar posições corporais ausentes quando possível.
395. Diferenciar movimentos reais de ruídos de captura.
396. Avaliar a confiança de cada ponto detectado.
397. Rejeitar dados de baixa confiança quando necessário.
398. Permitir correção manual dos dados capturados.
399. Registrar a origem de cada movimento.
400. Manter os dados originais para comparação.

## Categoria 27 — Sistema de animação procedural (401–420)
Classificação: Obrigatória onde o kit já faz (`vida`, `idle`, piscar, `vento`); Condicional no resto.
401. Permitir geração automática de movimentos básicos.
402. Criar animações de respiração procedural.
403. Criar movimentos naturais de cabeça.
404. Criar movimentos independentes dos olhos.
405. Permitir animação automática de cabelo.
406. Criar balanço procedural de roupas.
407. Gerar pequenas correções de postura.
408. Permitir variações de caminhada.
409. Criar ciclos de corrida.
410. Permitir transições entre estados de movimento.
411. Evitar repetição visual excessiva dos ciclos.
412. Introduzir pequenas variações de tempo.
413. Permitir movimentos secundários independentes.
414. Sincronizar os movimentos com a velocidade do personagem.
415. Ajustar movimentos conforme a intensidade da ação.
416. Permitir controle manual sobre movimentos procedurais.
417. Criar limites para evitar deformações exageradas.
418. Garantir continuidade entre ciclos.
419. Permitir combinar animações procedurais e capturadas.
420. Registrar os parâmetros utilizados na geração.

## Categoria 28 — Cenários 3D e integração visual (421–440)
Classificação: Obrigatória.
421. Os cenários devem possuir escala consistente.
422. Os personagens devem respeitar a escala do ambiente.
423. Os pontos de contato devem coincidir com o chão.
424. Objetos devem possuir profundidade coerente.
425. A câmera deve respeitar os limites espaciais da cena.
426. Evitar atravessamento indevido de objetos.
427. Criar pontos de referência para posicionamento.
428. Permitir interação entre personagem e objetos.
429. Utilizar colisões para controlar movimentações.
430. Criar sombras coerentes com a iluminação.
431. Evitar sombras flutuantes.
432. Ajustar a intensidade das sombras conforme a distância.
433. Permitir oclusão entre personagens e objetos.
434. Garantir que objetos próximos possam esconder partes do personagem.
435. Evitar que o personagem atravesse paredes.
436. Respeitar inclinações e diferenças de altura do terreno.
437. Permitir animação de portas e objetos interativos.
438. Sincronizar partículas com eventos do cenário.
439. Manter consistência visual entre ambientes diferentes.
440. Permitir substituição de cenários sem reconstruir o personagem.

## Categoria 29 — Controle de qualidade e validação (441–460)
Classificação: Automática + Manual (conferir quadros do começo, meio e fim de cada cena antes de entregar).
441. Detectar quadros completamente vazios.
442. Identificar desaparecimentos inesperados do personagem.
443. Detectar mudanças repentinas de escala.
444. Identificar tremores excessivos.
445. Detectar descontinuidade entre quadros.
446. Verificar se os pés permanecem próximos ao chão durante o apoio.
447. Identificar interseções incorretas entre membros.
448. Detectar deformações extremas do rig.
449. Verificar se a câmera mantém o enquadramento esperado.
450. Identificar problemas de oclusão.
451. Detectar falhas de sincronização labial.
452. Verificar a duração das animações.
453. Detectar quadros duplicados indesejados.
454. Identificar perda de transparência nos sprites.
455. Verificar a consistência da iluminação.
456. Detectar falhas na renderização.
457. Gerar relatórios de erros automaticamente.
458. Permitir revisão manual dos erros detectados.
459. Comparar a animação com a referência original.
460. Exigir aprovação antes da exportação final.

## Categoria 30 — Produção, escalabilidade e reutilização (461–480)
Classificação: Condicional (organização do kit; o git guarda versões e histórico).
461. Cada personagem deve possuir identificação única.
462. Cada animação deve possuir identificação única.
463. Armazenar versões anteriores das animações.
464. Permitir reutilização de movimentos aprovados.
465. Criar uma biblioteca de expressões faciais.
466. Criar uma biblioteca de poses corporais.
467. Criar uma biblioteca de movimentos de câmera.
468. Permitir combinar movimentos de bibliotecas diferentes.
469. Registrar os parâmetros de cada animação.
470. Permitir edição sem destruir os dados originais.
471. Separar arquivos de personagens e cenários.
472. Permitir substituir partes do personagem individualmente.
473. Manter compatibilidade entre versões do rig.
474. Criar ferramentas de importação em lote.
475. Automatizar a organização dos arquivos.
476. Permitir exportação de animações individuais.
477. Permitir exportação de cenas completas.
478. Manter histórico de alterações.
479. Criar mecanismos de recuperação de projetos.
480. Documentar dependências e ferramentas utilizadas.

## Categoria 31 — Recursos avançados e acabamento profissional (481–500)
Classificação: Artística.
481. Permitir animação com múltiplas camadas independentes.
482. Criar deformações faciais controladas.
483. Permitir variações de traço conforme a emoção.
484. Criar efeitos de velocidade em ações rápidas.
485. Utilizar quadros de impacto em momentos específicos.
486. Permitir animação de linhas de movimento.
487. Criar efeitos de distorção visual.
488. Controlar o desfoque de movimento de forma artística.
489. Permitir mudanças de iluminação durante a cena.
490. Criar transições visuais entre ambientes.
491. Permitir mudanças de expressão sem alterar a pose corporal.
492. Criar animações de reação a estímulos externos.
493. Permitir interação simultânea entre vários personagens.
494. Controlar a distância visual entre personagens.
495. Permitir sincronização de movimentos em grupo.
496. Criar animações específicas para planos cinematográficos.
497. Permitir ajustes de atuação quadro a quadro.
498. Preservar a identidade visual do personagem em todas as cenas.
499. Permitir revisão da animação em tempo real.
500. Garantir que o resultado final respeite os requisitos técnicos e artísticos do projeto.

## Categoria 32 — Regras de vilões (501–540)
Classificação: Obrigatória em todo vilão (personalidade, visual) · Artística (expressões). Kit: `vilao: true` no Outfit
(regra 30 do `CLAUDE.md`). Por enquanto vieram as regras 501 a 520; as 521 a 540 entram aqui quando chegarem.

### Personalidade e identidade
501. Todo vilão deve possuir uma personalidade definida.
502. O vilão deve ter motivações próprias.
503. Suas ações devem ser coerentes com sua personalidade.
504. Evitar vilões maus sem qualquer motivação narrativa.
505. Cada vilão importante deve possuir uma identidade visual própria.
506. Sua aparência deve refletir sua personalidade.
507. Sua postura deve transmitir seu estado emocional.
508. Criar características comportamentais reconhecíveis.
509. Evitar que todos os vilões tenham a mesma personalidade.
510. O vilão deve possuir objetivos claros, mesmo que ocultos do protagonista.

### Expressões faciais
511. Criar expressões específicas para arrogância.
512. Criar expressões específicas para raiva.
513. Criar expressões específicas para desprezo.
514. Criar expressões específicas para prazer ou satisfação.
515. Criar expressões específicas para frieza emocional.
516. Permitir sorrisos discretos e ameaçadores.
517. Controlar movimentos dos olhos durante diálogos.
518. Evitar expressões exageradas em cenas de tensão psicológica.
519. Permitir mudanças graduais de expressão.
520. Sincronizar expressões com a intenção das falas.

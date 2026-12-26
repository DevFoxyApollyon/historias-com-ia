# Add-ons do Blender para jogos com cara de PS1

Nada aqui foi instalado. A situação de cada add-on é de conhecimento geral até 2026: confira a página oficial antes de
instalar, porque a compatibilidade com o Blender 5.3 pode ter mudado.

Desde o Blender 4.2, os antigos add-ons "que vinham junto" viraram **extensões** gratuitas em
https://extensions.blender.org. Instalação: `Editar > Preferências > Get Extensions`, procurar o nome e clicar em
Install (ou arrastar o `.zip` para dentro do Blender). Add-on de fora (GitHub, Gumroad, Superhive): `Preferências >
Add-ons > seta no canto > Install from Disk` e escolher o `.zip`.

## 1. Já existe dentro do Blender (não precisa instalar)
| Nome da lista | O que usar no lugar |
|---|---|
| Decimate Modifier | modificador **Decimate** (nativo): reduz polígonos. Base de todo modelo PS1. |
| Node Wrangler | vem junto, só ativar em Preferências > Add-ons. |
| Auto Mirror / Mesh: Auto Mirror | modificador **Mirror** nativo cobre o uso comum; Auto Mirror existe como extensão grátis. |
| Bool Tool | modificador **Boolean** nativo; Bool Tool é extensão grátis com atalhos. |
| 3D Print Toolbox | extensão grátis; ajuda a achar malha quebrada. |

## 2. Gratuitos (prioridade)
| Add-on | Onde | Serve para PS1? |
|---|---|---|
| LoopTools | extensions.blender.org | sim: arrumar loops e círculos em malha low-poly |
| F2 | extensions.blender.org | sim: fechar faces rápido ao modelar à mão |
| Extra Objects (Mesh/Curve) | extensions.blender.org | sim: formas prontas para cenário |
| Sapling Tree Gen | extensions.blender.org | sim, com Decimate depois: árvores low-poly |
| A.N.T. Landscape | extensions.blender.org | sim: terreno, depois reduzir polígonos |
| Archimesh | extensions.blender.org | médio: paredes, portas e janelas rápidas |
| Tissue | extensions.blender.org | pouco: padrões e grades |
| Material Utilities | extensions.blender.org | sim: trocar materiais em massa |
| TexTools | GitHub (SavMartin/TexTools-Blender) | sim: bake de textura pequena e UV |
| BlenderGIS | GitHub (domlysz/BlenderGIS) | pouco: terreno de mapa real |
| BlenderKit | blenderkit.com (extensão) | médio: tem modelo grátis, mas quase tudo é realista e pesado |
| UV Squares | GitHub | pouco e pouco mantido |
| MeshLint | GitHub | antigo, sem manutenção: use o 3D Print Toolbox |
| Rigify | vem junto | sim: esqueleto e animação melhores |

## 3. Pagos (só se precisar muito)
| Add-on | Para quê | Vale para PS1? |
|---|---|---|
| Hard Ops + BoxCutter | modelagem hard-surface com cortes | não: feitos para alto detalhe |
| MACHIN3tools | atalhos de produtividade (tem versão grátis limitada) | opcional |
| UVPackmaster | empacotar UV | não precisa: modelos PS1 têm pouca UV |
| Zen UV | UV avançada | não precisa |
| Quad Remesher | retopologia automática | médio: reduzir esculturas |
| RetopoFlow | retopologia à mão | médio |
| Geo-Scatter | espalhar vegetação e objetos | médio: dá para fazer por código |
| Pie Menu Editor | menus próprios | opcional |
| Simplygon | otimização (tem plano grátis, cadastro na Microsoft) | médio |

## 4. Não existe com esse nome
- "Blender Addons Extra": não é um add-on. Os extras viraram as extensões do item 2.

## Recomendado para este projeto
Nada obrigatório: o `ps1_v5.py` faz tudo por código. Para modelar à mão, comece com o grátis: **Decimate, LoopTools,
F2, Extra Objects, TexTools e Rigify**.

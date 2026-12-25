# PS1 / dreamcore no Blender

Vídeos curtos com cara de jogo de PlayStation 1, feitos 100% por código no Blender 5.3 (EEVEE, sem add-ons).

## Arquivos
- `ps1_v5.py`: cena inteira (personagens, roupas, cabelos, rostos com expressões, criaturas, cenários, luz, câmera e planos).
- `pos.py`: acabamento PS1 dos quadros (cor de 15 bits com pontilhado Bayer 4x4, ampliação sem suavizar, brilho, cor de fita,
  linhas de TV, vinheta, entradas e cortes no preto).
- `antigos/`: versões anteriores (teste, v2–v4), só para consulta.

## Como rodar
```
blender -b -P ps1_v5.py -- <pasta_saida> [quadros...]
python pos.py <pasta_quadros> <pasta_saida> [total] [cortes]
```
Mande a saída do Blender para um arquivo de log (nunca para `grep` por pipe: trava o Blender).
O primeiro quadro demora (monta a cena e compila os shaders).

Variáveis de ambiente:
- `PS1_TESTE=1`: só a vitrine do elenco, os closes e as criaturas.
- `PS1_RAPIDO=1`: render leve (TAA 4, sem raytracing, um quadro a cada dois).
- `PS1_LUGARES=a,b`: monta só esses cenários.
- `PS1_SEM_SNAP=1`: desliga o vertex snapping.

## Técnicas PS1 usadas
Baixo polígono e sombreamento chapado; textura pequena com pixel duro (Closest); vertex snapping em grade de 4 mm no mundo
(Geometry Nodes); resolução 216x384 ampliada 5x; cor de 15 bits com pontilhado; neblina por distância.

## Personagens
Elenco em `PERFIS` (nome, cabelo, cores, rosto, roupa) e roupas em `ROUPA`. Expressões em `EXPR`
(inclui medo, raiva, sono, sangrando, machucado, vazio). Criaturas: `Criatura` (crânio de cervo) e `Sorriso`.
Bandas e estampas são inventadas: nada de logo ou nome real. Personagens de jogos viram versões originais.

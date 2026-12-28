# Elenco PS1

Personagens, monstros, cenários e animações low poly no estilo PS1, tudo gerado por código no Blender 5.3 (Eevee).
Os `.blend`, os quadros e os vídeos ficam só no PC (fora do git): saem de novo com os comandos abaixo.

## Ordem de uso
Rodar dentro desta pasta. `blender` = executável do Blender 5.3.

1. `python texturas.py`, `python texturas_monstro.py`, `python texturas_cenarios.py`: texturas em `blender/biblioteca/texturas/`. Só os céus: `python ceus.py [nome ...]`. Luzes: `python texturas_luz.py`.
2. `blender -b -P personagem.py -- <quem> <roupa> <pasta> [vistas]`: cria o arquivo em `biblioteca/personagens/<quem>/` (roupa `base`) ou `biblioteca/roupas/`. Roupa `base` ou uma das blusas de `guarda_roupa.py`.
3. `blender -b -P monstro.py -- ...` e `monstro2/4/5.py`: monstros.
4. `blender -b -P animais.py -- ...`: gato e cachorro.
5. `blender -b -P anima.py -- <plano> <pasta_quadros> [passo]`: anima e renderiza. O passo 100 dá uma prévia de 1 quadro.
6. `PS1_ESTILO=musica PS1_SEM_FADE=1 python ../../cenarios/pos.py <quadros> <saida>`: filtro PS1. Nas cenas `c_*`, depois `python acabamento.py <saida> <plano>`.
7. `python juntar.py <pasta> <saida.mp4> planos...`: junta os planos.

## Planos
- `b_*`: bastidores. `c_*`: uma cena por cenário. `novo_<quem>`: apresentação. `look_<quem>_<roupa>`: roupa.
- `modelo_<quem>`: arquivo de trabalho em `biblioteca/personagens/<quem>/<quem>.blend`, com as ações prontas no Action Editor.
- Cada `c_*` salva o cenário vazio em `biblioteca/cenarios/<cena>.blend` e a cena animada em `animacoes/`.

## Arquivos
| Arquivo | O que faz |
|---|---|
| `elenco.py` | fichas: cabelo, rosto, roupa, expressões (32 olhos, 32 bocas) |
| `personagem.py`, `pecas.py` | corpo, cabelo, roupa e acessórios |
| `silhueta.py` | corpo feminino: cintura fina, quadril cheio e barra da blusa; o `personagem.py` chama sozinho, e serve para `.blend` pronto |
| `guarda_roupa.py`, `blusas.py` | blusas novas e suas peças |
| `monstro*.py`, `monstro_comum.py` | monstros com malha orgânica |
| `movimento.py` | motor de movimento: pés e mãos presos no alvo, molas, jeito de cada um |
| `anima.py`, `bastidores.py` | planos |
| `cenarios_reels.py`, `cenarios_novos.py`, `detalhes.py` | lugares, cenas e objetos |
| `lugares_refeitos.py` | sala de aula, trigal com espantalho, margem do rio e bicicleta |
| `visual.py` | relevo PBR, instâncias, bloom, luz volumétrica, névoa e cor |
| `lugares_rua.py` | rua com casas e lojas em relevo, praça, postes, ônibus, táxi, van |
| `natureza.py` | árvores (sakura, bordo, ipê, jacarandá, ginkgo, bétula, salgueiro, carvalho, pinheiro), flores, samambaia, cogumelo, rocha com musgo, lago; lugares `sakura`, `jardim`, `bosque` e `garagem` |
| `efeitos.py` | verniz, chão molhado, luz HDR, partículas, borrão de movimento, sombras, oclusão de ambiente, ruído, reflexo planar, curva de cor e dispersão da lente |
| `bandas.py` | 12 camisetas de música com arte própria (roupa `banda_<nome>`), sem logotipo de artista |
| `ceus.py` | céus com nuvem iluminada |
| `contato.py` | sombra embaixo dos pés, ondas e rastro na água acompanhando cada passo, pingos do sapato, refletores do estúdio, luminárias |
| `vida.py` | mãos do cenário articuladas, televisões com o elenco, criança cega andando com a bengala, passos na água |
| `mergulho.py` | piscina com água, luz ondulando e cabelo aberto; afogamento e resgate; porão com portas |
| `acabamento.py` | por cima do filtro: riscos desenhados à mão, preto e branco, visor de câmera noturna |
| `texturas_tv.py` | recorta quadros das cenas prontas e monta os canais das televisões (`tv_*.png`) |
| `confere_colisao.py` | confere se o fone entra no cabelo ou na cabeça e se o crânio aparece: `blender -b <arquivo>.blend -P confere_colisao.py` |
| `texturas_natureza.py`, `texturas_ibl.py` | folhas, pétalas, rocha e mapas de normais; mapas de luz HDR feitos dos nossos céus (rodar depois de `ceus.py`) |
| `texturas_luz.py` | texturas das luzes e dos objetos da sala, do trigal e da margem |

## Biblioteca
- `biblioteca.py` sabe o lugar de cada coisa em `blender/biblioteca/`. Todo script pega os caminhos dele.
- `objetos.py` faz um `.blend` e uma foto por objeto, carro e moto: `blender -b -P objetos.py -- <nome>`; `python objetos.py` lista os nomes.
- Peça pronta numa cena: `biblioteca.traz("bicicleta", x, y, giro)`; carro: `biblioteca.traz("van", x, y, giro, de="carros")`.
- `python biblioteca.py` refaz a lista em `blender/biblioteca/LEIA-ME.md`. Rodar depois de criar algo.

## Regras do estilo
- Volume de iluminação em toda cena: névoa, feixe de luz e sombra. `aplica_efeitos` já faz nas `c_*`.
- Quem entra ou sai passa por uma porta; quem boia fica com o rosto para fora da água.
- Monstro quase nunca aparece inteiro: silhueta, fundo escuro, névoa ou relance.
- Lugares sombrios. Sem marcas nem logos; os textos das placas são inventados.
- Os mapas de detalhe são CC0 (Poly Haven), ver `../../cenarios/texturas/LICENCA.md`.

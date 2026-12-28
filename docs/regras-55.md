# As 55 regras de animação do usuário

> **28/12/2026:** o 2D foi abandonado; tudo é 3D PS1 no Blender. O que fala de kit, cartão 2D ou `facing` não vale mais;
> as regras de atuação, luz, câmera, colisão e cenário continuam valendo.

Parte do CLAUDE.md movida para cá em 10/12/2026 (texto igual), para o CLAUDE.md ficar curto. Ler na hora de animar; conferir cada cena contra elas antes de entregar.

## Regras de animação (lista do usuário, 05/12/2026) — 55 regras (cada linha do usuário = uma regra)
Valem para todo vídeo, junto com o kit acima. Antes de entregar, confira cada cena contra esta lista.
**Lista completa: `regras-animacao.md` (520 regras em 32 categorias, cada uma com a classificação Obrigatória / Condicional /
Artística / Automática / Manual).** As 55 abaixo são o núcleo. Antes de animar, leia no arquivo as categorias que a cena usa
(andar → 06 e 07; pulo → 08; luta → 09; rosto → 10; roupa/cabelo → 11; cenário → 12 e 28; câmera → 13; cartão 2D no 3D → 14;
fala → 19; luz/efeitos → 20; atuação → 25; vilão → 32) e confira a cena contra elas antes de entregar (categoria 29).

### A. Tipos de animação que o kit precisa cobrir
1. Animações com armas.
2. Animações com objetos nas mãos.
3. Interação com portas e móveis.
4. Movimentos em escadas.
5. Animações de natação.
6. Movimentos em diferentes terrenos.
7. Animações cinematográficas.

### B. Toda animação (cada movimento)
8. Posição inicial identificável.
9. Movimento contínuo.
10. Posição final identificável.
11. Duração definida.
12. Compatibilidade com outros movimentos (um emenda no outro sem salto).
13. Ausência de deformações.
14. Sincronização com o deslocamento real do personagem (o passo acompanha o quanto ele anda; pé não escorrega).

### C. Personagem 2D dentro do mundo 3D
15. **Profundidade:** o personagem respeita o eixo Z do mundo.
16. **Colisão:** o corpo interage com os objetos 3D (kit, regra 31).
17. **Gravidade:** acompanha a física do cenário (no chão, cai quando pula, nada fica no ar).
18. **Sombra:** acompanha a posição dos pés (`sombraContato`).
19. **Iluminação:** combina com o ambiente (`LUZ_CENARIO`).
20. **Câmera:** preserva a leitura visual do personagem.
21. **Escala:** coerente com os objetos (porta, banco, carro).
22. **Oclusão:** objetos podem passar na frente do personagem.
23. **Orientação pelo movimento (regra especial):** nunca deixar o personagem sempre virado para a câmera sem considerar
    para onde ele anda; a vista certa sai da direção do movimento em relação à câmera. O personagem precisa de desenho para:
24. Frente (`facing: 0`).
25. Costas (`back: true`, kit, regra 32).
26. Lateral esquerda (`bodySide` espelhado).
27. Lateral direita (`bodySide`).
28. Diagonais (`facing: -1 | 1` = 3/4 de frente; 3/4 de costas ainda não existe no kit: até existir, evite o movimento
    que pediria essa vista).

### D. Personagem
29. Manter o mesmo design durante toda a animação.
30. Não alterar rosto, cabelo, roupas ou proporções.
31. Preservar o estilo de desenho.
32. Manter a espessura dos contornos.
33. Evitar deformações involuntárias.

### E. Cenário 3D
34. O cenário mantém sua geometria.
35. Objetos não desaparecem nem mudam de posição sem motivo.
36. Iluminação coerente com o ambiente.
37. Perspectiva e profundidade consistentes.
38. Sombras compatíveis com a posição do personagem.

### F. Movimentação
39. Movimentos naturais e contínuos.
40. Pés tocam corretamente o chão.
41. O personagem nunca flutua.
42. Respeitar aceleração e desaceleração (começa e para devagar: `chaves`, `assenta`).
43. Sem teletransporte entre quadros.
44. Manter proporções durante os movimentos.

### G. Integração 2D + 3D
45. O personagem respeita a perspectiva do cenário.
46. Fica na frente ou atrás dos objetos corretamente.
47. Sombras acompanham seus movimentos.
48. Respeita a escala dos objetos.
49. A câmera considera o personagem e o cenário.

### H. Regras para a IA
50. Não redesenhar o personagem a cada quadro.
51. Não modificar roupas ou acessórios.
52. Não alterar o cenário sem pedido do usuário.
53. Não criar membros extras.
54. Não mudar a direção do movimento aleatoriamente.
55. Manter continuidade entre os quadros.

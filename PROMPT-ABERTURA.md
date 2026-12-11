# Prompt de abertura (curto)

Colar no começo de cada sessão. Substitui o prompt antigo, que mandava ler `CANAIS.md`, `REPOS.md` e
`regras-animacao.md` toda vez (~30 mil tokens antes de começar). Agora cada arquivo é lido só quando o trabalho pede
(ver "Modelo e leitura" no CLAUDE.md).

```
Projeto "Histórias com IA" (shorts animados de música e de games).
Pasta: C:\Users\joaov\Documents\historias-monetizadas — Git: github.com/DevFoxyApollyon/historias-com-ia (main)

1. Rode "git pull --rebase --autostash" e "git log --oneline -8".
2. O CLAUDE.md já está carregado: siga ele. Leia os outros arquivos só quando a tarefa pedir.
3. Me diga em 2-3 linhas o que foi feito por último e espere meu pedido.

Lembretes: roteiro primeiro e espere meu ok; vídeo novo pelo molde (novo-video.mjs → texto.mjs → conferir.mjs →
folha.mjs → entregar.mjs); nomes do kit em docs/api.md e docs/cenarios.md; commit e push só das suas mudanças;
nunca peça nem escreva a chave do ElevenLabs.
```

## Por tipo de tarefa
- **Roteiro de música/games:** acrescente "Leia referencias/canais/CANAIS.md e docs/roteiro.md antes do roteiro."
- **Animar:** acrescente "Leia docs/api.md, docs/cenarios.md e, se precisar de regra, docs/kit.md e docs/regras-55.md."
- **Render, capa, postagem, commit:** use o modelo mais barato e esforço baixo; não precisa ler nada além do CLAUDE.md.

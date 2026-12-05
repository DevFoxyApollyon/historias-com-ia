"""Alinha o Texto da narração aos trechos de fala do áudio e grava legendas.json ([[tempo, texto], ...]).

Uso: python -P scripts/legendas.py audio/<tipo>/<nome>/narracao_trechos.json texto.txt audio/<tipo>/<nome>/legendas.json
- narracao_trechos.json: saída de scripts/tempos_narracao.py
- texto.txt: o Texto da narração (uma frase por linha), em UTF-8
Cada frase vira pedaços cortados em , : ; . ? ! e cada pedaço recebe o tempo em que começa,
calculado pela proporção de letras no tempo de fala e encaixado no início de trecho mais próximo.
"""
import json, re, sys

trechos = json.load(open(sys.argv[1], encoding="utf-8"))
texto = open(sys.argv[2], encoding="utf-8").read()

pedacos = []
for linha in texto.splitlines():
    linha = linha.strip()
    if not linha:
        continue
    novos = []
    for p in re.findall(r".+?(?:[,:;.?!](?=\s|$)|$)", linha):
        p = p.strip()
        if not p:
            continue
        if novos and len(p) < 8:  # pedaço curto demais: junta no anterior da mesma frase
            novos[-1] += " " + p
        else:
            novos.append(p)
    pedacos += novos

fala = [(t["ini"], t["fim"]) for t in trechos]
letras = [len(p) + 3 for p in pedacos]
n, m = len(pedacos), len(fala)
taxa = sum(b - a for a, b in fala) / sum(letras)
pre = [0]
for x in letras:
    pre.append(pre[-1] + x)

# DP: grupos seguidos de pedaços casam com grupos seguidos de trechos de fala
INF = float("inf")
dp = [[INF] * (m + 1) for _ in range(n + 1)]
de = [[None] * (m + 1) for _ in range(n + 1)]
dp[0][0] = 0
for i in range(1, n + 1):
    for j in range(1, m + 1):
        for i0 in range(max(0, i - 6), i):
            for j0 in range(max(0, j - 6), j):
                if dp[i0][j0] == INF:
                    continue
                dur = fala[j - 1][1] - fala[j0][0]
                fal = sum(fala[k][1] - fala[k][0] for k in range(j0, j))
                c = (fal - (pre[i] - pre[i0]) * taxa) ** 2 + 0.3 * (j - j0 - 1) + 0.2 * (i - i0 - 1)
                if dp[i0][j0] + c < dp[i][j]:
                    dp[i][j] = dp[i0][j0] + c
                    de[i][j] = (i0, j0)
grupos, i, j = [], n, m
while i:
    i0, j0 = de[i][j]
    grupos.append((i0, i, j0, j))
    i, j = i0, j0
grupos.reverse()

def tempo_real(j0, j1, s):
    for a, b in fala[j0:j1]:
        if s <= b - a:
            return a + s
        s -= b - a
    return fala[j1 - 1][1]

out = []
for i0, i1, j0, j1 in grupos:
    fal = sum(fala[k][1] - fala[k][0] for k in range(j0, j1))
    tot = pre[i1] - pre[i0]
    for k in range(i0, i1):
        out.append([round(tempo_real(j0, j1, fal * (pre[k] - pre[i0]) / tot), 2), pedacos[k]])

json.dump(out, open(sys.argv[3], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for t, p in out:
    print(f"{t:6.2f}  {p}")

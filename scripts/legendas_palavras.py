"""Acerta o início de cada legenda (e etiqueta) pelo tempo das palavras do Whisper.
Uso (na raiz do repo): python -P scripts/legendas_palavras.py <nome> [gravar]
Lê audio/<tipo>/<nome>/palavras.json (tipo = games ou musica) (scripts/palavras_whisper.py) e templates/public/<nome>/texto.json.
Sem "gravar" só mostra as diferenças. Com "gravar" atualiza o texto.json e salva audio/<tipo>/<nome>/retime.json
({tempo_antigo: tempo_novo}) para acertar os tempos de cena (T) do story.ts.
"""
import difflib, json, re, sys, unicodedata

nome = sys.argv[1]; gravar = len(sys.argv) > 2 and sys.argv[2] == "gravar"
import os
pasta = next((f"audio/{t}/{nome}" for t in ("games", "musica") if os.path.isdir(f"audio/{t}/{nome}")), f"audio/{nome}")
pal = json.load(open(f"{pasta}/palavras.json", encoding="utf-8"))
tj = json.load(open(f"templates/public/{nome}/texto.json", encoding="utf-8"))
norm = lambda w: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", w.lower()).encode("ascii", "ignore").decode())
asr = [norm(w[2]) for w in pal]
toks, dono = [], []  # palavras do texto e a legenda de cada uma
for k, (_, txt) in enumerate(tj["subs"]):
    for w in txt.split():
        if norm(w): toks.append(norm(w)); dono.append(k)
ini = [None] * len(toks)
for a, b, n in difflib.SequenceMatcher(None, toks, asr, autojunk=False).get_matching_blocks():
    for i in range(n): ini[a + i] = pal[b + i][0]
# palavra sem par: interpola entre as vizinhas com tempo
for i in range(len(toks)):
    if ini[i] is None:
        p = next((j for j in range(i - 1, -1, -1) if ini[j] is not None), None)
        q = next((j for j in range(i + 1, len(toks)) if ini[j] is not None), None)
        if p is not None and q is not None: ini[i] = ini[p] + (ini[q] - ini[p]) * (i - p) / (q - p)
        else: ini[i] = ini[p] if p is not None else ini[q]
novo = {}
for i, k in enumerate(dono):
    if k not in novo: novo[k] = round(ini[i], 2)
# o início de palavra do Whisper pode escorregar ~0.3 s: encaixa no começo de trecho de fala mais próximo (até 0.4 s)
try:
    tr = [t["ini"] for t in json.load(open(f"{pasta}/narracao_trechos.json", encoding="utf-8"))]
    usados, ant = set(), -1.0
    for k in sorted(novo):
        v = novo[k]; c = min(tr, key=lambda x: abs(x - v))
        if abs(c - v) <= 0.4 and c not in usados and c > ant + 0.2 and (k + 1 not in novo or c < novo[k + 1] - 0.2):
            novo[k] = c; usados.add(c)
        ant = novo[k]
except FileNotFoundError:
    pass
casadas = sum(1 for x in difflib.SequenceMatcher(None, toks, asr, autojunk=False).get_matching_blocks() for _ in range(x[2]))
print(f"{casadas}/{len(toks)} palavras do texto achadas no áudio")
mapa = {}
for k, s in enumerate(tj["subs"]):
    mapa[f"{s[0]:.2f}"] = novo[k]
    if abs(novo[k] - s[0]) > 0.08: print(f"{s[0]:7.2f} -> {novo[k]:7.2f} ({novo[k] - s[0]:+.2f})  {s[1]}")
if gravar:
    for k, s in enumerate(tj["subs"]): s[0] = novo[k]
    for lb in tj["labels"]:
        lb[0] = mapa.get(f"{lb[0]:.2f}", lb[0])
    json.dump(tj, open(f"templates/public/{nome}/texto.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(mapa, open(f"{pasta}/retime.json", "w", encoding="utf-8"), indent=0)
    print("gravado")

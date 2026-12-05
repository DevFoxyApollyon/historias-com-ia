"""Marca os trechos falados de uma narração (pausas = troca de frase).
Uso (na raiz do repo): python -P scripts/tempos_narracao.py audio/<tipo>/<nome>/narracao.mp3 [pausa_min_s=0.28]
Saída: audio/<tipo>/<nome>/narracao_trechos.json  [{"ini": s, "fim": s}, ...]
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np

src = sys.argv[1]
pausa_min = float(sys.argv[2]) if len(sys.argv) > 2 else 0.28
ff = os.path.join("templates", "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe")
if not os.path.exists(ff):
    ff = "ffmpeg"
# o ffmpeg do Remotion só grava wav (não tem s16le)
tmp = os.path.join(tempfile.gettempdir(), "narracao_tmp.wav")
subprocess.run([ff, "-v", "error", "-y", "-i", src, "-ac", "1", "-ar", "16000", tmp], check=True)
with wave.open(tmp) as w:
    raw = w.readframes(w.getnframes())
os.remove(tmp)
x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
win = 160  # 10 ms
n = len(x) // win
rms = np.sqrt((x[: n * win].reshape(n, win) ** 2).mean(axis=1) + 1e-12)
db = 20 * np.log10(rms)
limiar = max(np.percentile(db, 90) - 30, -50)
fala = db > limiar
segs, ini = [], None
for i, v in enumerate(fala):
    t = i * 0.01
    if v and ini is None:
        ini = t
    if not v and ini is not None:
        segs.append([ini, t]); ini = None
if ini is not None:
    segs.append([ini, n * 0.01])
# junta pedaços separados por pausa curta
out = []
for a, b in segs:
    if out and a - out[-1][1] < pausa_min:
        out[-1][1] = b
    else:
        out.append([a, b])
out = [{"ini": round(a, 2), "fim": round(b, 2)} for a, b in out if b - a > 0.12]
dst = os.path.join(os.path.dirname(src), "narracao_trechos.json")
json.dump(out, open(dst, "w"), indent=1)
for i, s in enumerate(out):
    print(i, s["ini"], s["fim"])
print("limiar dB", round(float(limiar), 1), "->", dst)

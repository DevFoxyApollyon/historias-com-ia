"""Tempo de cada palavra da narração com o faster-whisper (roda local).
Uso (na raiz do repo): python -P scripts/palavras_whisper.py audio/<tipo>/<nome>/narracao.mp3 [modelo=small]
Saída: audio/<tipo>/<nome>/palavras.json  [[ini, fim, "palavra"], ...]
Instalar uma vez: python -m pip install faster-whisper
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from faster_whisper import WhisperModel

src = sys.argv[1]
modelo = sys.argv[2] if len(sys.argv) > 2 else "small"
m = WhisperModel(modelo, device="cpu", compute_type="int8")
# decodifica com o ffmpeg do Remotion (o PyAV do pip pode ser incompatível) e passa o áudio pronto, 16 kHz mono
ff = os.path.join("templates", "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe")
tmp = os.path.join(tempfile.gettempdir(), "whisper_tmp.wav")
subprocess.run([ff if os.path.exists(ff) else "ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-ar", "16000", tmp], check=True)
with wave.open(tmp) as w:
    audio = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
os.remove(tmp)
segs, _ = m.transcribe(audio, language="pt", word_timestamps=True, vad_filter=False, beam_size=5)
out = [[round(w.start, 2), round(w.end, 2), w.word.strip()] for s in segs for w in s.words]
dst = os.path.join(os.path.dirname(src), "palavras.json")
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(out), "palavras ->", dst)

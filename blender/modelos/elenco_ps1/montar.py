# Põe os quadros sem fundo sobre um cenário e aplica ../../cenarios/pos.py. Uso: python montar.py <quadros> <fundo.png> <saida>
import sys, os, glob, subprocess
from PIL import Image, ImageFilter
q, fundo, out = sys.argv[1:4]; tmp = os.path.join(q, "comp"); os.makedirs(tmp, exist_ok=True)
for a in glob.glob(tmp + "/*.png"): os.remove(a)
b = Image.open(fundo).convert("RGB"); L = min(b.width, b.height * 9 / 16); x = (b.width - L) / 2
b = b.crop((int(x), 0, int(x + L), int(L * 16 / 9))).resize((540, 960), Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.5))
for p in glob.glob(q + "/f*.png"):
    c = Image.open(p).convert("RGBA"); f = b.copy(); f.paste(c, (0, 0), c); f.save(os.path.join(tmp, os.path.basename(p)))
aq = os.path.dirname(os.path.abspath(__file__))
subprocess.run([sys.executable, os.path.join(aq, "..", "..", "cenarios", "pos.py"), tmp, out], check=True, env={**os.environ, "PS1_ESTILO": "musica", "PS1_SEM_FADE": "1"})

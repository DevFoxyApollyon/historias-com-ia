# Pano com manchas de bloco e vincos, sem regravar nada (usado por bandas.py).
import numpy as np
from PIL import Image, ImageDraw
def pano(w, h, cor, esc, cla, semente):
    r = np.random.default_rng(semente); a = np.ones((h, w, 3)) * np.array(cor, float)
    for p, f in ((8, 1), (4, .5)): a += r.normal(0, 3 * f, (h // p + 1, w // p + 1)).repeat(p, 0).repeat(p, 1)[:h, :w, None]
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for _ in range(9): x, y, l, s = int(r.integers(0, w)), int(r.integers(0, h)), int(r.integers(12, 30)), int(r.choice((-1, 1))); d.polygon([(x, y), (x + s * 5, y + l // 2), (x + s * 3, y + l)], fill=esc if r.random() < .65 else cla)
    return im

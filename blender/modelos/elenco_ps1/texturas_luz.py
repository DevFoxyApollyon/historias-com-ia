# Texturas das luzes: difusor da softbox, lente do refletor e luminária de tubo. Uso: python texturas_luz.py
import os
import numpy as np
from PIL import Image
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex"); r = np.random.default_rng(4)
def grava(n, a): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(os.path.join(T, n + ".png"))
y, x = np.mgrid[-1:1:96j, -1:1:96j]; d = np.hypot(x, y); an = np.arctan2(y, x)
f = .42 + .62 * np.exp(-(d / .55) ** 2); f *= 1 - .20 * (np.abs(np.sin(an * 4)) < .05) * (d > .12); f *= 1 - .10 * (np.abs(d - .62) < .02); f += r.normal(0, .012, f.shape)   # tecido com varetas e centro quente
grava("c_difusor", f[..., None] * np.array((1.0, .97, .90)))
f = .50 + .34 * np.sin(d * 46) * (d < .9) + .55 * np.exp(-(d / .30) ** 2)   # anéis da lente
grava("c_lente", f[..., None] * np.array((1.0, .93, .78)))
y, x = np.mgrid[0:1:32j, 0:1:128j]; a = np.full(y.shape, .34)
for c in (.29, .71): a += .80 * np.exp(-((y - c) / .075) ** 2) * np.clip(np.minimum(x - .04, .96 - x) * 14, 0, 1)   # dois tubos com ponta escura
a *= 1 - .45 * ((y < .06) | (y > .94) | (x < .02) | (x > .98)); a *= 1 - .25 * (np.abs(y - .5) < .03); a *= 1 - .12 * (np.abs((x * 12) % 1 - .5) < .06)
grava("c_luminaria", a[..., None] * np.array((.97, 1.0, .99)))

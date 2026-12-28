# Texturas de natureza.py: folhas e pétalas (v_*), cascas, rocha, musgo, laje e os mapas de normais (n_*). Uso: python texturas_natureza.py
import os, glob, biblioteca
import numpy as np
from PIL import Image
AQ = os.path.dirname(os.path.abspath(__file__)); T = biblioteca.TEXTURAS; DET = os.path.join(AQ, "..", "..", "cenarios", "texturas", "ps1"); r = np.random.default_rng(31)
def grava(n, a): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(os.path.join(T, n + ".png"))
def mancha(w, h, c, v=.06, b=2): g = np.kron(r.normal(0, v, (h // b, w // b, 1)), np.ones((b, b, 1))); return np.array(c, float)[None, None] / 255 * (1 + g) + r.normal(0, v * .25, (h, w, 1))
for n, c in dict(sakura=(246, 178, 200), sakura2=(252, 220, 230), bordo=(196, 52, 34), bordo2=(226, 104, 42), ipe=(248, 200, 40), ipe2=(255, 226, 104), jacaranda=(142, 104, 204), jacaranda2=(178, 146, 226), ginkgo=(232, 190, 60), ginkgo2=(206, 196, 84), betula=(148, 176, 78), betula2=(188, 194, 92), salgueiro=(126, 160, 74), salgueiro2=(158, 184, 92), carvalho=(66, 104, 48), carvalho2=(96, 136, 60), samambaia=(74, 128, 58),
              pet_rosa=(236, 120, 158), pet_branco=(246, 242, 236), pet_amarelo=(250, 204, 52), pet_vermelho=(212, 44, 40), pet_lilas=(154, 112, 208), pet_azul=(104, 142, 224), pet_laranja=(244, 138, 50), miolo=(214, 156, 40), miolo2=(78, 48, 30)).items(): grava("v_" + n, mancha(32, 32, c, .07, 4))
a = mancha(64, 128, (222, 218, 208), .04)   # bétula: casca branca com riscos deitados
for _ in range(46): x, y, w = r.integers(0, 60), r.integers(0, 126), r.integers(5, 24); a[y:y + r.integers(1, 3), x:x + w] = (.16, .14, .13)
grava("c_tronco_betula", a)
a = mancha(64, 128, (92, 62, 58), .09)   # cerejeira: casca escura avermelhada com anéis
for _ in range(30): x, y, w = r.integers(0, 60), r.integers(0, 126), r.integers(8, 30); a[y:y + 1, x:x + w] *= 1.5
grava("c_tronco_cereja", a)
a = mancha(128, 128, (132, 130, 126), .08, 4)
for _ in range(16):
    x, y = r.uniform(0, 128, 2)
    for _ in range(26): a[int(y) % 128, int(x) % 128] *= .55; x += r.uniform(-1.5, 1.5); y += r.uniform(.2, 1.4)
grava("c_rocha", a); grava("c_musgo", mancha(64, 64, (84, 112, 50), .16, 2)); a = mancha(128, 128, (158, 154, 146), .06, 4); a[:3] *= .55; a[:, :3] *= .55; grava("c_laje", a)
for q in glob.glob(os.path.join(DET, "*.png")):   # mapa de normais tirado da altura (tons claros = alto)
    h = np.asarray(Image.open(q).convert("L"), float) / 255; dx = np.roll(h, -1, 1) - np.roll(h, 1, 1); dy = np.roll(h, -1, 0) - np.roll(h, 1, 0); N = np.dstack([-dx * 2.6, dy * 2.6, np.ones_like(h)]); N /= np.linalg.norm(N, axis=2, keepdims=True); Image.fromarray(((N * .5 + .5) * 255).astype(np.uint8)).save(os.path.join(T, "n_" + os.path.basename(q)))

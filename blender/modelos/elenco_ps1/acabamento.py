# Acabamento dos reels por cena, depois do filtro PS1: riscos nas bordas, preto e branco, visão noturna. Uso: python acabamento.py <pasta_da_cena> <nome_da_cena>
import sys, os, glob, random
import numpy as np
from PIL import Image, ImageDraw
P, N = sys.argv[1], sys.argv[2].removeprefix("c_")
RISCO = {"olhos", "cranio", "passarela", "vagao", "amarelo", "quartinho", "corredor_pb", "maos"}; PB = {"passarela", "corredor_pb", "cranio"}
def riscos(im, k):
    random.seed(k // 2 * 97 + len(N)); w, h = im.size; e = w / 540; d = ImageDraw.Draw(im)
    for _ in range(46):
        lado = random.choice("cbed"); x, y = (random.uniform(0, w), random.uniform(0, h * .09)) if lado == "c" else (random.uniform(0, w), h - random.uniform(0, h * .10)) if lado == "b" else (random.uniform(0, w * .10), random.uniform(0, h)) if lado == "e" else (w - random.uniform(0, w * .10), random.uniform(0, h)); c = random.choice(((8, 8, 10), (8, 8, 10), (240, 240, 236)))
        for i in range(random.randint(3, 7)): t = random.uniform(30, 90) * e; dy = random.uniform(-9, 9) * e; d.line([(x - t / 2, y + i * 4 * e - dy), (x + t / 2, y + i * 4 * e + dy)], fill=c, width=max(1, round(random.uniform(.8, 2.4) * e)))
def noturna(im, k):
    a = np.asarray(im.convert("L"), np.float32) / 255; h, w = a.shape; r = np.random.default_rng(k); y, x = np.mgrid[0:h, 0:w]; v = np.clip(1.25 - (((x / w - .5) * 1.7) ** 2 + ((y / h - .52) * 1.5) ** 2), 0, 1); a = np.clip((a * 1.05 - .16) * v, 0, 1) + r.normal(0, .035, (h // 2 + 1, w // 2 + 1)).repeat(2, 0).repeat(2, 1)[:h, :w]; a = np.clip(a, 0, 1)[..., None]
    im = Image.fromarray((np.clip(a * np.array((.52, 1.0, .66)) + np.array((.01, .05, .03)), 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im); m, t, g = w * .06, w * .09, max(2, w // 270); B = (226, 240, 230)
    for sx in (0, 1):
        for sy in (0, 1): px, py = (w - m if sx else m), (h - m if sy else m); d.line([(px, py), (px - t if sx else px + t, py)], fill=B, width=g); d.line([(px, py), (px, py - t if sy else py + t)], fill=B, width=g)
    if k // 12 % 2 == 0: d.ellipse([m * 1.6, m * 1.6, m * 2.3, m * 2.3], fill=(226, 40, 36))
    d.rectangle([w - m * 3.6, m * 1.6, w - m * 1.9, m * 2.3], outline=B, width=g); d.rectangle([w - m * 3.4, m * 1.75, w - m * 2.9, m * 2.15], fill=(226, 40, 36)); return im
for k, q in enumerate(sorted(glob.glob(os.path.join(P, "*.png")))):
    im = Image.open(q).convert("RGB")
    if N in PB: im = im.convert("L").convert("RGB")
    if N == "porao": im = noturna(im, k)
    if N in RISCO: riscos(im, k)
    im.save(q)

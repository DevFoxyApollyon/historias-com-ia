# Texturas pixeladas dos cenários (cenarios_reels.py). Uso: python texturas_cenarios.py
import os, numpy as np
from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex"); rng = np.random.default_rng(11)
def base(w, h, cor, var=5, p=4):
    a = np.ones((h, w, 3), np.float32) * np.array(cor, np.float32) + rng.normal(0, var, (h // p + 1, w // p + 1)).repeat(p, 0).repeat(p, 1)[:h, :w, None] + rng.normal(0, var * .5, (h, w, 1)); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); return im, ImageDraw.Draw(im)
def sv(im, n): im.save(os.path.join(D, "c_" + n + ".png"))
R = lambda a, b: int(rng.integers(a, b))
def ceu(n, C, nuvem=None, sol=None):
    h, w = 160, 256; y = np.linspace(0, len(C) - 1, h); i = np.minimum(y.astype(int), len(C) - 2); t = (y - i)[:, None]; C = np.array(C, float); a = (C[i] * (1 - t) + C[i + 1] * t)[:, None].repeat(w, 1); a += (np.indices((h, w)).sum(0) % 2 * 3)[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    if sol: d.ellipse(sol[0], fill=sol[1])
    if nuvem:
        for _ in range(9):
            x, yy = R(0, w), R(20, 105)
            for k in range(6):
                q = R(5, 13); [d.ellipse([x + k * 7 - q + o, yy - q * .5, x + k * 7 + q + o, yy + q * .5], fill=tuple(int(v - k % 2 * 8) for v in nuvem)) for o in (0, -w)]   # repete do outro lado: sem corte na emenda
    sv(im, n)
im, d = base(64, 64, (84, 84, 90), 5, 2); [d.point((R(0, 64), R(0, 64)), fill=(120, 120, 124)) for _ in range(90)]; d.line([(6, 0), (14, 20), (10, 40), (20, 64)], fill=(62, 62, 68)); sv(im, "asfalto")
im, d = base(64, 64, (164, 162, 160), 4); [d.line(l, fill=(126, 124, 124)) for l in ([(0, 0), (64, 0)], [(0, 0), (0, 64)])]; d.line([(20, 64), (26, 44), (22, 30)], fill=(136, 134, 134)); sv(im, "concreto")
im, d = base(64, 64, (228, 228, 222), 4); sv(im, "faixa")
im, d = base(64, 64, (150, 146, 142), 6)
for j in range(4):
    for i in range(-1, 3): d.rectangle([i * 32 + j % 2 * 16, j * 16, i * 32 + j % 2 * 16 + 31, j * 16 + 15], outline=(108, 104, 102))
sv(im, "bloco")
im, d = base(96, 96, (158, 134, 100), 9, 3)
for _ in range(150): x, y, q = R(0, 96), R(0, 96), R(3, 9); d.polygon([(x + q * np.cos(t) * rng.uniform(.7, 1.2), y + q * np.sin(t) * rng.uniform(.7, 1.2)) for t in np.linspace(0, 5.5, 6)], fill=tuple(int(v * g) for g in (rng.uniform(.8, 1.15),) for v in (166, 142, 106)), outline=(104, 84, 62))
sv(im, "pedra")
im, d = base(64, 64, (104, 112, 74), 10, 2); [d.line([(x := R(0, 64), y := R(4, 64)), (x + R(-1, 2), y - 4)], fill=(136, 146, 88) if R(0, 2) else (76, 86, 56)) for _ in range(140)]; sv(im, "grama")
im, d = base(64, 64, (156, 124, 94), 9, 2); [d.rectangle([x := R(0, 62), y := R(0, 62), x + 1, y + 1], fill=(120, 92, 70) if R(0, 2) else (190, 162, 130)) for _ in range(90)]; sv(im, "terra")
im, d = base(64, 64, (190, 148, 72), 10, 2); sv(im, "trigo"); im, d = base(64, 64, (128, 146, 74), 10, 2); sv(im, "capim"); im, d = base(64, 64, (184, 92, 40), 20, 4); sv(im, "outono"); im, d = base(64, 64, (74, 86, 68), 10, 4); sv(im, "copa")
def fachada(n, parede, vidro, luz=0, w=64, h=64, nj=2, na=2, mold=(226, 224, 218)):
    im, d = base(w, h, parede, 4)
    for j in range(na):
        for i in range(nj):
            x, y = (i + .5) * w / nj, (j + .5) * h / na; a, b = w / nj * .30, h / na * .28; c = (255, 216, 140) if rng.random() < luz else vidro; d.rectangle([x - a - 1, y - b - 1, x + a + 1, y + b + 1], fill=mold); d.rectangle([x - a, y - b, x + a, y + b], fill=c); d.line([(x, y - b), (x, y + b)], fill=mold); d.polygon([(x - a, y + b), (x - a, y), (x - a * .2, y - b), (x + a * .1, y - b)], fill=tuple(min(255, int(v * 1.25)) for v in c))
    d.line([(0, 0), (w, 0)], fill=tuple(int(v * .8) for v in parede)); sv(im, n)
fachada("casa_a", (206, 192, 178), (70, 82, 100)); fachada("casa_b", (178, 176, 178), (64, 72, 88)); fachada("casa_c", (150, 104, 84), (70, 78, 90)); fachada("escola", (224, 220, 210), (86, 100, 120), 0, 128, 96, 6, 3); fachada("casa_tarde", (120, 92, 90), (255, 226, 170), .8); fachada("aptos", (196, 198, 206), (92, 112, 140), 0, 128, 96, 5, 4); fachada("aptos_rosa", (222, 178, 176), (104, 128, 160), 0, 128, 96, 5, 4)
im, d = base(128, 128, (30, 30, 48), 3); [d.rectangle([i * 8 + 2, j * 8 + 2, i * 8 + 5, j * 8 + 5], fill=((255, 236, 190) if R(0, 4) else (190, 214, 255)) if rng.random() < .42 else (22, 22, 38)) for i in range(16) for j in range(16)]; sv(im, "cidade")
im, d = base(128, 64, (194, 178, 160), 4); d.rectangle([6, 14, 60, 50], fill=(52, 58, 70)); d.rectangle([66, 14, 92, 64], fill=(92, 62, 48)); d.rectangle([98, 18, 122, 48], fill=(60, 66, 80)); [d.rectangle([x, 26 + 10 * j, x + 5, 33 + 10 * j], fill=[(210, 90, 70), (224, 190, 90), (90, 150, 130), (220, 210, 190)][R(0, 4)]) for j in range(2) for x in range(10, 56, 8)]; sv(im, "vitrine")
for n, a, b in (("toldo_v", (188, 62, 58), (232, 224, 214)), ("toldo_a", (62, 112, 122), (232, 224, 214))): im, d = base(64, 16, a, 3); [d.rectangle([x, 0, x + 7, 16], fill=b) for x in range(0, 64, 16)]; sv(im, n)
im, d = base(48, 96, (186, 48, 46), 3); d.rectangle([5, 8, 34, 60], fill=(226, 236, 240)); [d.rectangle([8 + i * 7, 12 + j * 16, 12 + i * 7, 22 + j * 16], fill=[(60, 130, 200), (230, 150, 50), (90, 170, 90), (220, 80, 100)][(i + j) % 4]) for i in range(4) for j in range(3)]; d.rectangle([8, 70, 32, 82], fill=(40, 20, 24)); d.rectangle([38, 30, 43, 40], fill=(30, 30, 34)); sv(im, "maquina")
im, d = base(32, 32, (236, 232, 222), 2); d.ellipse([1, 1, 30, 30], fill=(248, 246, 240), outline=(40, 40, 46), width=2); d.line([(16, 16), (16, 6)], fill=(30, 30, 34), width=2); d.line([(16, 16), (22, 19)], fill=(30, 30, 34), width=2); sv(im, "relogio")
im, d = base(64, 64, (124, 84, 56), 6); [d.line([(0, k), (64, k)], fill=(82, 54, 38)) for k in range(0, 64, 11)]; [d.line([(R(0, 64), k := R(0, 64)), (R(0, 64), k)], fill=(104, 70, 46)) for _ in range(20)]; sv(im, "tabua")
im, d = base(64, 64, (222, 222, 220), 2); [d.line(l, fill=(182, 182, 184)) for l in ([(0, 0), (64, 0)], [(0, 0), (0, 64)])]; [d.point((R(0, 64), R(0, 64)), fill=(192, 192, 194)) for _ in range(60)]; sv(im, "teto")
im, d = base(128, 64, (52, 92, 76), 4); d.rectangle([0, 0, 127, 63], outline=(130, 92, 60), width=3); [d.line([(14 + R(0, 8), y), (60 + R(0, 40), y + R(-1, 2))], fill=(196, 210, 200)) for y in (14, 22, 30)]; sv(im, "lousa")
im, d = base(64, 64, (64, 158, 156), 8, 8); [d.line(l, fill=(36, 112, 116)) for k in range(0, 64, 8) for l in ([(0, k), (64, k)], [(k, 0), (k, 64)])]; sv(im, "azulejo")
a = np.zeros((160, 64, 3)); y = np.linspace(0, 1, 160)[:, None, None]; a[:] = np.array((150, 214, 220)) * (1 - y) ** 1.6 + np.array((14, 52, 66)) * (1 - (1 - y) ** 1.6); sv(Image.fromarray(a.astype(np.uint8)), "fundo_mar")
im, d = base(96, 96, (150, 206, 214), 10, 6); [d.ellipse([x := R(-10, 96), y := R(0, 96), x + R(10, 34), y + R(3, 8)], fill=(236, 250, 250)) for _ in range(34)]; sv(im, "superficie")
im, d = base(128, 96, (228, 228, 224), 3)
for j in range(4):
    d.rectangle([0, j * 24 + 21, 128, j * 24 + 23], fill=(236, 220, 120)); x = 1
    while x < 126: w = R(4, 10); h = R(9, 17); d.rectangle([x, j * 24 + 20 - h, min(127, x + w), j * 24 + 20], fill=[(206, 62, 54), (60, 120, 190), (236, 176, 60), (84, 158, 98), (238, 236, 228), (150, 84, 160), (240, 130, 60)][R(0, 7)]); d.rectangle([x + 1, j * 24 + 20 - h // 2, min(126, x + w - 1), j * 24 + 22 - h // 2], fill=(250, 246, 236)); x += w + 2
sv(im, "gondola")
im, d = base(48, 48, (120, 124, 130), 40, 2); [d.line([(0, k), (48, k)], fill=(90, 94, 100)) for k in range(0, 48, 4)]; sv(im, "tv_chuvisco"); im, d = base(48, 48, (220, 120, 60), 10); d.ellipse([12, 8, 36, 38], fill=(248, 200, 160)); d.polygon([(8, 30), (12, 4), (36, 4), (40, 30), (34, 14), (14, 14)], fill=(110, 50, 30)); d.rectangle([17, 20, 21, 24], fill=(40, 24, 20)); d.rectangle([28, 20, 32, 24], fill=(40, 24, 20)); d.line([(21, 31), (28, 31)], fill=(120, 40, 40), width=2); sv(im, "tv_rosto"); im, d = base(48, 48, (60, 84, 130), 16); d.ellipse([10, 14, 38, 34], fill=(230, 230, 226)); d.ellipse([18, 16, 30, 32], fill=(30, 26, 30)); sv(im, "tv_olho")
im, d = base(64, 64, (206, 176, 82), 5); [d.line([(k, 0), (k, 64)], fill=(188, 158, 70)) for k in range(0, 64, 8)]; [d.line([(k + 2, y), (k + 4, y + 2), (k + 6, y)], fill=(222, 196, 110)) for k in range(0, 64, 8) for y in range(4, 64, 12)]; sv(im, "papel"); im, d = base(64, 64, (150, 126, 70), 9, 2); sv(im, "carpete")
im, d = base(96, 64, (96, 90, 88), 6)
for t in range(5, 0, -1): d.ellipse([48 - 44 * t / 5 - 2, 32 - 28 * t / 5, 48 + 44 * t / 5 + 2, 32 + 28 * t / 5], fill=(120 - t * 9, 112 - t * 9, 108 - t * 9))
d.polygon([(6, 32), (24, 16), (48, 11), (72, 16), (90, 32), (72, 47), (48, 52), (24, 47)], fill=(214, 208, 198)); d.ellipse([33, 17, 63, 47], fill=(120, 116, 110)); d.ellipse([39, 23, 57, 41], fill=(14, 12, 14)); d.rectangle([42, 25, 46, 29], fill=(245, 245, 240)); [d.line([(48 + 15 * np.cos(t), 32 + 15 * np.sin(t)), (48 + 40 * np.cos(t + .1), 32 + 20 * np.sin(t))], fill=(150, 90, 84)) for t in (.1, .5, 2.7, 3.0, 3.4, 5.9)]; sv(im, "olho")
im, d = base(128, 64, (226, 226, 220), 2); d.rectangle([0, 40, 128, 52], fill=(52, 104, 88)); [d.rectangle([4 + i * 24, 10, 24 + i * 24, 32], fill=(54, 62, 74)) for i in range(5)]; [d.polygon([(6 + i * 24, 31), (14 + i * 24, 11), (18 + i * 24, 11), (10 + i * 24, 31)], fill=(98, 110, 124)) for i in range(5)]; sv(im, "onibus")
im, d = base(64, 64, (226, 226, 220), 2); d.rectangle([6, 12, 58, 34], fill=(50, 58, 70)); d.rectangle([14, 3, 50, 9], fill=(30, 26, 24)); d.rectangle([18, 5, 46, 7], fill=(250, 170, 70)); d.rectangle([0, 38, 64, 46], fill=(52, 104, 88)); d.rectangle([4, 49, 14, 55], fill=(206, 66, 56)); d.rectangle([50, 49, 60, 55], fill=(206, 66, 56)); sv(im, "onibus_tras")
im, d = base(128, 64, (196, 200, 208), 3); d.rectangle([0, 6, 128, 11], fill=(184, 42, 46)); d.rectangle([44, 14, 84, 64], fill=(172, 176, 186)); d.line([(64, 14), (64, 64)], fill=(110, 112, 120)); [d.rectangle([x, 18, x + 26, 38], fill=(212, 232, 226)) for x in (8, 94)]; d.rectangle([48, 18, 60, 40], fill=(212, 232, 226)); d.rectangle([68, 18, 80, 40], fill=(212, 232, 226)); sv(im, "trem")
im, d = base(64, 64, (92, 96, 104), 4); [d.line([(0, k), (64, k)], fill=(54, 56, 62)) for k in range(0, 64, 5)]; d.rectangle([0, 58, 64, 64], fill=(222, 190, 60)); sv(im, "degrau")
im, d = base(64, 64, (188, 172, 166), 7); sv(im, "cera"); im, d = base(64, 64, (20, 22, 28), 5); sv(im, "treva"); im, d = base(64, 64, (120, 112, 88), 6); d.rectangle([0, 50, 64, 64], fill=(98, 90, 70)); sv(im, "reboco"); im, d = base(64, 64, (112, 120, 130), 5); sv(im, "cinza_az")
im, d = base(64, 96, (238, 130, 40), 24, 4); d.polygon([(0, 0), (64, 0), (50, 30), (40, 10), (30, 40), (18, 14), (8, 36)], fill=(250, 210, 110)); sv(im, "fogo"); im, d = base(64, 64, (150, 60, 50), 14); [d.line([(0, k), (64, k + R(-2, 3))], fill=(214, 190, 170) if k % 3 else (70, 26, 26)) for k in range(0, 64, 7)]; sv(im, "tapume")
im, d = base(64, 64, (52, 118, 106), 7); sv(im, "verde_metal"); im, d = base(64, 64, (210, 214, 220), 3); d.rectangle([10, 8, 54, 40], fill=(80, 92, 110)); d.polygon([(12, 38), (26, 10), (36, 10), (22, 38)], fill=(140, 154, 170)); sv(im, "vagao")
print("texturas dos cenários prontas")
# ---------- lugares novos (cenarios_novos.py): céus com cumulus, prédios tomados pelo mato, placas inventadas ----------
from PIL import ImageFont, ImageFilter
import ceus; [ceus.ceu(n_, **c_) for n_, c_ in ceus.C.items()]   # céus: ver ceus.py
def mato(im, d, n, alto=.6, base_=True):   # hera pintada subindo a partir de baixo e caindo de cima
    w, h = im.size
    for _ in range(n):
        x = R(0, w); y0, y1 = (h, h - int(h * rng.uniform(.1, alto))) if base_ or R(0, 2) else (0, int(h * rng.uniform(.1, alto)))
        for y in range(min(y0, y1), max(y0, y1), 3): q = R(1, 4); c = [(62, 92, 46), (84, 118, 56), (46, 72, 40), (108, 136, 66)][R(0, 4)]; X = x + int(5 * np.sin(y / 9 + x)) + R(-3, 4); d.ellipse([X - q, y - q, X + q, y + q], fill=c)
def ruina(n, parede, nj, na, w=128, h=192, verde=26, quebra=.45):
    im, d = base(w, h, parede, 9, 4); p, a = w / nj, h / na
    for j in range(na):
        d.line([(0, j * a), (w, j * a)], fill=tuple(int(v * .78) for v in parede), width=2)
        for i in range(nj):
            x, y = i * p, j * a; esc = rng.random() < quebra; c = (30, 34, 36) if esc else [(96, 118, 124), (122, 142, 142), (76, 94, 102)][R(0, 3)]; d.rectangle([x + p * .18, y + a * .2, x + p * .82, y + a * .82], fill=c)
            if esc and R(0, 2): d.polygon([(x + p * .18, y + a * .2), (x + p * .5, y + a * .2), (x + p * .28, y + a * .6)], fill=(120, 140, 142))
            if R(0, 5) == 0: d.line([(x + p * .5, y + a * .8), (x + p * .5 + R(-4, 5), y + a * 1.6)], fill=tuple(int(v * .6) for v in parede), width=2)
    mato(im, d, verde, .8, False); sv(im, n)
ruina("predio_mato", (164, 158, 146), 6, 10); ruina("predio_mato2", (128, 120, 114), 8, 12, verde=34); ruina("predio_mato3", (176, 146, 122), 5, 9, verde=20)
im, d = base(192, 96, (150, 84, 52), 14, 4)   # trem enferrujado de lado
d.rectangle([0, 0, 192, 12], fill=(104, 62, 46)); d.rectangle([0, 62, 192, 70], fill=(196, 150, 84)); d.rectangle([0, 84, 192, 96], fill=(56, 44, 42))
for k in range(5): x = 8 + k * 38; d.rectangle([x, 20, x + 26, 48], fill=(34, 40, 42)); d.rectangle([x, 20, x + 26, 48], outline=(92, 58, 44), width=2); d.polygon([(x + 2, 22), (x + 12, 22), (x + 4, 40)], fill=(108, 128, 128)) if k % 2 else None
d.rectangle([84, 16, 108, 84], fill=(120, 66, 44), outline=(74, 44, 36), width=2); [d.line([(x := R(0, 192), y := R(0, 70)), (x + R(-2, 3), y + R(8, 26))], fill=(96, 48, 32) if R(0, 2) else (196, 116, 66), width=2) for _ in range(60)]; mato(im, d, 12, .5); sv(im, "trem_ferrugem")
im, d = base(64, 32, (214, 164, 40), 9, 2); [d.rectangle([4 + k * 8, 14 + k % 2 * 4, 11 + k * 8, 17 + k % 2 * 4], fill=(36, 34, 34)) for k in range(7)]; [d.ellipse([x := R(0, 60), y := R(0, 28), x + R(2, 8), y + R(2, 5)], fill=(142, 84, 44)) for _ in range(14)]; sv(im, "taxi")
im, d = base(128, 128, (92, 90, 90), 8, 2)
for _ in range(16):
    x, y = R(0, 128), R(0, 128)
    for _ in range(R(5, 12)): x2, y2 = x + R(-12, 13), y + R(-12, 13); d.line([(x, y), (x2, y2)], fill=(48, 46, 46), width=R(1, 3)); (d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(88, 108, 58)) if R(0, 5) == 0 else None); x, y = x2, y2
sv(im, "rachado")
im, d = base(64, 64, (196, 150, 118), 8, 4); [d.rectangle([i * 32, j * 32, i * 32 + 31, j * 32 + 31], outline=(128, 96, 84), fill=tuple(int(v * rng.uniform(.88, 1.08)) for v in (196, 150, 118))) for i in range(2) for j in range(2)]; sv(im, "lajota")
im, d = base(64, 64, (206, 104, 48), 7, 4); [d.line([(x, 0), (x, 64)], fill=(168, 78, 38)) for x in range(0, 64, 11)]; [d.ellipse([x := R(0, 60), y := R(0, 60), x + 4, y + 3], fill=(150, 84, 52)) for _ in range(9)]; sv(im, "estofo")
im, d = base(64, 64, (190, 196, 178), 6, 4); [d.line([(x := R(0, 64), y := R(0, 30)), (x + R(-1, 2), y + R(10, 34))], fill=(150, 106, 74)) for _ in range(12)]; d.line([(0, 60), (64, 60)], fill=(112, 128, 112), width=3); mato(im, d, 3, .4); sv(im, "bonde")
im, d = base(64, 64, (216, 178, 124), 8, 2); [d.arc([R(-20, 50), y := R(0, 60), R(40, 90), y + 8], 180, 340, fill=(190, 150, 100)) for _ in range(14)]; sv(im, "areia")
im, d = base(64, 64, (150, 148, 152), 9, 4); [d.line([(0, y), (64, y)], fill=(104, 102, 108)) for y in range(0, 64, 16)]; [d.line([(x + (y // 16 % 2) * 16, y), (x + (y // 16 % 2) * 16, y + 16)], fill=(104, 102, 108)) for y in range(0, 64, 16) for x in (0, 32)]; mato(im, d, 3, .3); sv(im, "pedra_muro")
def placa(n, w, h, fundo, txt, cor, tam, vert=False, borda=None, seta=False):
    im, d = base(w, h, fundo, 7, 3); F_ = ImageFont.load_default(tam)
    if borda: d.rectangle([2, 2, w - 3, h - 3], outline=borda, width=2)
    if vert: [d.text((w / 2, h * (k + .7) / (len(txt) + .4)), c, font=F_, fill=cor, anchor="mm") for k, c in enumerate(txt)]
    else: d.multiline_text((w / 2, h / 2), txt, font=F_, fill=cor, anchor="mm", align="center", spacing=2)
    [d.ellipse([x := R(0, w), y := R(0, h), x + R(1, 7), y + R(1, 9)], fill=(120, 70, 44)) for _ in range(w * h // 700)]; [d.line([(x := R(0, w), y := R(0, h)), (x, y + R(5, 18))], fill=(128, 82, 56)) for _ in range(w // 8)]; sv(im, n)
placa("placa_motel", 48, 160, (176, 44, 38), "POUSO", (244, 232, 204), 26, True, (244, 214, 150)); placa("placa_bar", 96, 48, (54, 104, 112), "LUA SECA", (246, 226, 170), 17, borda=(246, 226, 170)); placa("placa_posto", 96, 64, (222, 206, 172), "FONTE\nFRIA", (150, 48, 40), 22, borda=(150, 48, 40)); placa("placa_losango", 64, 64, (226, 176, 48), "FIM", (40, 34, 30), 24, borda=(40, 34, 30)); placa("placa_rua", 96, 32, (40, 92, 70), "R. DA LUA", (236, 236, 224), 11)
im, d = base(64, 96, (168, 122, 82), 9, 3); [d.line([(x, 0), (x, 96)], fill=(122, 84, 56)) for x in range(0, 64, 8)]; [d.rectangle(q, fill=(44, 34, 32), outline=(104, 70, 48), width=2) for q in ((8, 14, 24, 36), (40, 14, 56, 36), (24, 52, 42, 96))]; d.line([(6, 20), (28, 30)], fill=(150, 108, 74), width=3); sv(im, "casa_velha")
for n, c in (("v_capim", (110, 138, 62)), ("v_hera", (74, 108, 50)), ("v_hera2", (110, 142, 64)), ("v_seco", (170, 146, 88)), ("v_pinho", (54, 78, 58)), ("amarelo_f", (244, 206, 84))): im, d = base(32, 32, c, 12, 4); im.save(os.path.join(D, n + ".png"))
im, d = base(64, 96, (66, 58, 60), 6, 3); Q = [(190, 60, 58), (70, 100, 170), (222, 172, 80), (92, 146, 110), (150, 90, 150)]; [d.polygon([(x, y), (x + 10, y + 2), (x + 9, y + 12), (x - 1, y + 10)], fill=Q[(i * 3 + j) % 5]) for i, x in enumerate(range(3, 60, 12)) for j, y in enumerate(range(2, 90, 13))]; [d.line([(x, 0), (x, 96)], fill=(34, 30, 34), width=2) for x in (0, 21, 42, 63)]; sv(im, "vitral")

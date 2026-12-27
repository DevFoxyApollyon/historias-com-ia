# Texturas da criatura: pele preta úmida com veias, osso sujo rachado, carne, pano podre. Uso: python texturas_monstro.py
import os, numpy as np
from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex"); rng = np.random.default_rng(13)
def ruido(cor, v, n=128):
    a = np.ones((n, n, 3), np.float32) * np.array(cor, np.float32)
    for p, f in ((16, 1), (8, .8), (4, .6)): a += rng.normal(0, v * f, (n // p, n // p, 1)).repeat(p, 0).repeat(p, 1)
    return a
def salva(a, n): im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im.save(os.path.join(D, n + ".png")); return im
def riscos(im, qtd, cor, larg, n=128):
    d = ImageDraw.Draw(im)
    for _ in range(qtd):
        x, y = rng.integers(0, n, 2); P = [(int(x), int(y))]
        for _ in range(int(rng.integers(3, 7))): x += rng.integers(-9, 10); y += rng.integers(4, 13); P.append((int(x), int(y)))
        d.line(P, fill=cor, width=larg)
    return im
im = riscos(riscos(Image.fromarray(np.clip(ruido((30, 26, 31), 5), 0, 255).astype(np.uint8)), 16, (72, 22, 28), 1), 14, (12, 10, 14), 2); im.save(os.path.join(D, "bicho.png"))
im = Image.fromarray(np.clip(ruido((132, 122, 106), 9), 0, 255).astype(np.uint8)); im = riscos(riscos(im, 12, (92, 30, 28), 3), 18, (44, 36, 34), 1); im.save(os.path.join(D, "osso.png"))
salva(ruido((92, 20, 26), 12), "carne"); salva(ruido((8, 6, 9), 1), "breu"); salva(ruido((176, 160, 122), 10), "dente"); salva(ruido((26, 22, 28), 4), "pano"); salva(ruido((236, 240, 226), 3, 32), "pupila"); salva(ruido((120, 110, 104), 4, 32), "baba")

# devorador: carne viva avermelhada e olho roxo
im = riscos(riscos(Image.fromarray(np.clip(ruido((74, 32, 28), 11), 0, 255).astype(np.uint8)), 20, (132, 48, 36), 2), 16, (24, 14, 18), 2); im.save(os.path.join(D, "carnica.png"))
im = Image.new("RGB", (64, 64), (196, 184, 150)); d = ImageDraw.Draw(im); [d.line([(32, 32), (32 + 34 * np.cos(t), 32 + 34 * np.sin(t))], fill=(176, 70, 90)) for t in np.linspace(0, 6.28, 15)]; d.ellipse([15, 15, 49, 49], fill=(150, 138, 112)); d.ellipse([20, 20, 44, 44], fill=(206, 200, 178)); d.ellipse([26, 24, 38, 40], fill=(10, 6, 12)); d.rectangle([34, 22, 39, 27], fill=(250, 240, 250)); im.save(os.path.join(D, "olho_roxo.png"))

# vigília e tecelã: pele de cera com veias, pele cinza molhada, cabelo preto, trapo e raiz
im = riscos(riscos(Image.fromarray(np.clip(ruido((214, 208, 200), 5), 0, 255).astype(np.uint8)), 12, (164, 150, 162), 1), 7, (112, 96, 110), 1); im.save(os.path.join(D, "cera.png"))
im = riscos(riscos(Image.fromarray(np.clip(ruido((62, 60, 72), 7), 0, 255).astype(np.uint8)), 16, (44, 40, 54), 2), 9, (92, 82, 96), 1); im.save(os.path.join(D, "cinza_pele.png"))
a = ruido((17, 15, 20), 2); a[:, ::5] += 14; a[:, 2::7] -= 7; salva(a, "fio"); im = riscos(Image.fromarray(np.clip(ruido((24, 21, 25), 4), 0, 255).astype(np.uint8)), 26, (12, 10, 13), 2); im.save(os.path.join(D, "trapo.png"))
im = riscos(riscos(Image.fromarray(np.clip(ruido((52, 42, 40), 8), 0, 255).astype(np.uint8)), 24, (28, 21, 22), 2), 10, (84, 68, 60), 1); im.save(os.path.join(D, "raiz.png")); salva(ruido((150, 24, 30), 8, 32), "conta")

# insepulto, hóspede, mascarado e colosso: carne arroxeada torcida, lata enferrujada, pele podre, terno velho e máscara de porcelana
im = riscos(riscos(Image.fromarray(np.clip(ruido((104, 78, 88), 9), 0, 255).astype(np.uint8)), 26, (62, 42, 54), 2), 14, (142, 112, 118), 1); im.save(os.path.join(D, "carne_roxa.png"))
a = ruido((104, 104, 98), 10); f_ = rng.random((32, 32)) < .20; f_ = f_.repeat(4, 0).repeat(4, 1); a[f_] = a[f_] * .35 + np.array((140, 82, 34)) * .65; f_ = (rng.random((64, 64)) < .10).repeat(2, 0).repeat(2, 1); a[f_] *= .5; im = riscos(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), 12, (58, 52, 50), 1); im.save(os.path.join(D, "lata.png"))
a = ruido((150, 128, 104), 11); f_ = (rng.random((32, 32)) < .22).repeat(4, 0).repeat(4, 1); a[f_] = a[f_] * .5 + np.array((120, 46, 28)) * .5; im = riscos(riscos(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), 18, (88, 52, 42), 1), 6, (70, 26, 22), 2); im.save(os.path.join(D, "podre.png"))
im = riscos(Image.fromarray(np.clip(ruido((36, 34, 33), 4), 0, 255).astype(np.uint8)), 14, (22, 20, 21), 1); im.save(os.path.join(D, "terno_p.png")); salva(ruido((26, 22, 22), 4), "couro_p"); im = riscos(Image.fromarray(np.clip(ruido((178, 172, 156), 8), 0, 255).astype(np.uint8)), 7, (110, 60, 44), 2); im.save(os.path.join(D, "camisa_p.png"))
im = riscos(Image.fromarray(np.clip(ruido((206, 198, 180), 4), 0, 255).astype(np.uint8)), 5, (128, 114, 100), 1); im.save(os.path.join(D, "mascara.png")); im = riscos(Image.fromarray(np.clip(ruido((120, 26, 22), 10), 0, 255).astype(np.uint8)), 8, (70, 10, 14), 2); im.save(os.path.join(D, "lamina_s.png"))
im = riscos(riscos(Image.fromarray(np.clip(ruido((168, 166, 162), 8), 0, 255).astype(np.uint8)), 22, (104, 96, 98), 2), 9, (124, 58, 62), 1); im.save(os.path.join(D, "branca_m.png"))

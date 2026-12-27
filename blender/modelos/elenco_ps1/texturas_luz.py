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
# ---------- objetos da sala, do trigal e da margem ----------
from PIL import ImageDraw
def ruido(w, h, cor, v=.05, bl=1):
    n = np.kron(r.normal(0, v, (h // bl + 1, w // bl + 1)), np.ones((bl, bl)))[:h, :w]; return np.clip(np.array(cor)[None, None, :] + n[..., None], 0, 1)
def img(a): return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
saco = ruido(64, 64, (.58, .46, .30), .05); saco[::3] *= .86; saco[:, ::3] *= .90; grava("c_estopa", saco)
a = ruido(128, 128, (.60, .48, .32), .05, 2); a[::4] *= .88; a[:, ::4] *= .92; im = img(a); d = ImageDraw.Draw(im)   # rosto costurado do espantalho
d.ellipse((30, 44, 54, 68), fill=(18, 13, 12)); d.ellipse((38, 52, 44, 58), fill=(120, 30, 22)); L = dict(fill=(24, 15, 12), width=4); d.line((78, 44, 100, 66), **L); d.line((100, 44, 78, 66), **L)
B = [(22, 84), (38, 95), (56, 100), (74, 100), (92, 94), (108, 80)]; d.line(B, fill=(16, 10, 10), width=5); [d.line((x, y - 8, x + 2, y + 8), fill=(30, 18, 14), width=3) for x, y in B[1:-1] + [(47, 98), (65, 101), (83, 98)]]
d.line((64, 0, 60, 40), fill=(60, 40, 26), width=2); [d.line((58, y, 68, y + 3), fill=(60, 40, 26), width=2) for y in range(4, 40, 8)]; d.rectangle((84, 14, 108, 34), fill=(96, 70, 88)); d.rectangle((84, 14, 108, 34), outline=(40, 26, 30), width=2); im.save(os.path.join(T, "c_rosto_pano.png"))
p = ruido(64, 64, (.70, .54, .24), .04); p *= (1 + r.normal(0, .16, (1, 64, 1))); grava("c_palha", p)
a = ruido(64, 64, (.80, .60, .26), .03); a *= 1 + r.normal(0, .13, (1, 64, 1)); a *= np.linspace(1.35, .55, 64)[:, None, None]; grava("c_espiga", a)
a = ruido(256, 80, (.13, .26, .21), .012, 2); y, x = np.mgrid[0:80, 0:256]
for _ in range(16): cx_, cy, rx, ry = r.uniform(0, 256), r.uniform(0, 80), r.uniform(20, 60), r.uniform(5, 14); a += (.045 * np.exp(-((x - cx_) / rx) ** 2 - ((y - cy) / ry) ** 2))[..., None]   # apagador mal passado
im = img(a); d = ImageDraw.Draw(im); G = (214, 220, 206)
for k, n in enumerate((9, 7, 10, 5)):
    q = 14
    for _ in range(n): w = int(r.integers(4, 11)); [d.line((q + i, 14 + k * 13 + int(r.integers(-2, 3)), q + i + 2, 14 + k * 13 + int(r.integers(-2, 3))), fill=G) for i in range(0, w, 2)]; q += w + 4
d.ellipse((126, 14, 166, 54), outline=G); d.line((146, 34, 166, 34), fill=G); d.line((146, 34, 158, 18), fill=(230, 190, 120)); d.polygon([(186, 58), (240, 58), (240, 16)], outline=G); d.line((206, 58, 240, 34), fill=(230, 150, 140)); [d.line((182 + i * 9, 68, 186 + i * 9, 68), fill=G) for i in range(6)]; im.save(os.path.join(T, "c_lousa_cheia.png"))
a = ruido(96, 64, (.50, .62, .66), .02, 2); m = np.zeros((64, 96))
yy, xx = np.mgrid[0:64, 0:96]
for _ in range(15): m += np.exp(-((xx - r.uniform(8, 88)) / r.uniform(5, 13)) ** 2 - ((yy - r.uniform(8, 56)) / r.uniform(4, 11)) ** 2)
a[m > .55] = (.62, .54, .34); a[m > .95] = (.48, .50, .30); a[:3] = a[-3:] = (.28, .18, .12); grava("c_mapa", a)
a = ruido(96, 64, (.60, .44, .28), .04, 1); im = img(a); d = ImageDraw.Draw(im)
for i in range(9): x0, y0 = 6 + (i % 5) * 17 + int(r.integers(-2, 3)), 6 + (i // 5) * 28 + int(r.integers(-2, 4)); c = [(226, 220, 202), (206, 170, 120), (150, 176, 186), (208, 150, 146)][i % 4]; d.rectangle((x0, y0, x0 + 13, y0 + 20), fill=c); [d.line((x0 + 2, y0 + 5 + j * 4, x0 + 10, y0 + 5 + j * 4), fill=(96, 88, 84)) for j in range(3)]; d.point((x0 + 6, y0 + 1), fill=(190, 40, 36))
im.save(os.path.join(T, "c_mural.png"))
a = ruido(128, 128, (.22, .17, .24), .012, 2); im = img(a); d = ImageDraw.Draw(im)   # prédio de longe no fim da tarde
for i in range(16):
    for j in range(16): q = r.random(); d.rectangle((i * 8 + 2, j * 8 + 2, i * 8 + 5, j * 8 + 5), fill=(250, 196, 120) if q < .22 else (200, 130, 104) if q < .30 else (44, 34, 50))
im.save(os.path.join(T, "c_predio_tarde.png"))
y, x = np.mgrid[-1:1:48j, 0:1:96j]; a = ruido(96, 48, (.34, .25, .17), .03, 2); a *= (1 - .34 * np.exp(-((np.abs(y) - .45) / .13) ** 2))[..., None]; a += (.10 * np.exp(-(y / .16) ** 2) * (r.random(y.shape) > .4))[..., None] * np.array((.4, .7, .1)); grava("c_trilha_carro", a)   # estrada com dois sulcos e capim no meio

# ---------- kit de rua: vidro com reflexo, vidro aceso com cortina, vitrine, rebocos manchados, tijolinho e placas ----------
from PIL import ImageFont
def reboco_(nome, cor, tij=False):
    a = ruido(128, 128, cor, .018, 1) + (np.kron(r.normal(0, .03, (8, 8)), np.ones((16, 16))))[..., None] * .5; yy, xx = np.mgrid[0:128, 0:128]
    a *= (1 - .22 * np.clip((yy - 96) / 32, 0, 1) - .12 * np.clip((18 - yy) / 18, 0, 1))[..., None]
    for _ in range(9): x0, l, w = r.integers(0, 128), r.integers(18, 70), r.integers(1, 4); a[:l, x0:x0 + w] *= np.linspace(.80, 1, l)[:, None, None]
    for _ in range(3):
        x0, y0 = r.integers(8, 100), r.integers(20, 104); w, h = r.integers(9, 20), r.integers(6, 13); q = np.zeros((h, w, 3)); q[:] = (.46, .27, .20); q[::4] = (.52, .46, .40); q += r.normal(0, .03, (h, w, 1)); k = r.random((h, w)) > .12; a[y0:y0 + h, x0:x0 + w][k] = q[k]
    grava(nome, a)
for n, c in (("a", (.70, .60, .47)), ("b", (.52, .60, .60)), ("c", (.72, .48, .38)), ("d", (.60, .57, .43))): reboco_("c_parede_" + n, c)
a = ruido(128, 128, (.50, .27, .20), .03, 1)
for k in range(16): a[k * 8:k * 8 + 8] *= 1; a[k * 8] = (.42, .38, .34); [a.__setitem__((slice(k * 8, k * 8 + 8), slice(x, x + 1)), (.42, .38, .34)) for x in range((k % 2) * 8, 128, 16)]
for k in range(16):
    for x in range((k % 2) * 8, 128, 16): a[k * 8 + 1:k * 8 + 8, x + 1:x + 16] *= r.uniform(.80, 1.16)
grava("c_tijolinho", a)
y, x = np.mgrid[0:64, 0:64]; a = ruido(64, 64, (.10, .14, .20), .008, 2); a += (np.clip(1 - np.abs((x + y * .7) - 52) / 9, 0, 1) * .16 + np.clip(1 - np.abs((x + y * .7) - 74) / 4, 0, 1) * .11 + (1 - y / 64) * .10)[..., None] * np.array((.9, 1, 1.15)); a[:, :9] = a[:, :9] * .5 + .17; a[:, -9:] = a[:, -9:] * .5 + .17; grava("c_vidro", a)
a = ruido(64, 64, (.96, .70, .36), .02, 2); a *= (1.05 - .45 * ((x - 32) / 32.) ** 2 - .25 * (y / 64.))[..., None]; c = (np.abs(x - 32) > 17 + y * .06); a[c] *= (.74 + .12 * np.sin(x * 1.3))[c][:, None]; a[44:64, 24:33] *= .45; a[36:46, 26:31] *= .45; grava("c_vidro_aceso", a)
a = ruido(128, 80, (.86, .60, .32), .02, 2); im = img(a); d = ImageDraw.Draw(im)
for k in range(3):
    yb = 24 + k * 24; d.rectangle((0, yb, 128, yb + 3), fill=(92, 58, 36)); q = 3
    while q < 124: w, h = int(r.integers(4, 10)), int(r.integers(8, 18)); d.rectangle((q, yb - h, q + w, yb - 1), fill=[(150, 52, 44), (60, 92, 116), (226, 206, 160), (86, 112, 70), (190, 120, 56), (120, 74, 92)][int(r.integers(0, 6))]); d.line((q + 1, yb - h + 2, q + 1, yb - 3), fill=(255, 226, 170)); q += w + int(r.integers(1, 5))
im.save(os.path.join(T, "c_loja.png")); grava("c_lampada", ruido(8, 8, (1, .80, .50), .0))
for n, tx, f, c in (("cafe", "CAFÉ", (46, 26, 22), (246, 214, 150)), ("livros", "LIVROS", (26, 48, 42), (240, 220, 170)), ("flores", "FLORES", (58, 32, 52), (250, 196, 190)), ("pao", "PADARIA", (74, 40, 22), (252, 222, 160))):
    im = img(ruido(160, 28, [v / 255 for v in f], .012)); d = ImageDraw.Draw(im); ft = ImageFont.truetype("C:/Windows/Fonts/georgiab.ttf", 20); w = d.textlength(tx, font=ft); d.text((80 - w / 2, 1), tx, font=ft, fill=c); d.rectangle((2, 2, 157, 25), outline=c); im.save(os.path.join(T, f"c_placa_{n}.png"))
a = ruido(64, 64, (.38, .20, .11), .05, 2); a[r.random((64, 64)) > .82] = (.56, .32, .15); a[r.random((64, 64)) > .92] = (.20, .11, .08); grava("c_ferrugem", a)

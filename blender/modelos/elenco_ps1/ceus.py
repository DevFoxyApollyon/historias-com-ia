# Céus com nuvem de verdade: densidade por ruído fractal, base reta, luz atravessando a nuvem na direção do sol. Uso: python ceus.py [nome ...]
import os, sys, numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex"); S = 768
def ruido(rng, n, m):   # ruído suave, repete na horizontal
    g = rng.random((m + 1, n)).astype(np.float32); g = np.concatenate([g, g[:, :1]], 1); x = np.linspace(0, n, S, endpoint=False); y = np.linspace(0, m, S, endpoint=False); i, j = x.astype(int), y.astype(int); u, v = x - i, (y - j)[:, None]; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10)
    return (g[j][:, i] * (1 - u) + g[j][:, i + 1] * u) * (1 - v) + (g[j + 1][:, i] * (1 - u) + g[j + 1][:, i + 1] * u) * v
def fbm(rng, n, m, o=7, q=.52): return sum(ruido(rng, n * 2 ** k, m * 2 ** k) * q ** k for k in range(o)) / sum(q ** k for k in range(o))
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ceu(nome, grad, nuvens=(), luz=(255, 240, 220), som=(70, 80, 104), sol=(.3, .3), brilho=None, camada=0, cor_c=(120, 124, 136), semente=1, estrelas=0):
    """grad = cores de cima para baixo; nuvens = (x, base, largura, altura, densidade); sol = de onde vem a luz (0 a 1); camada = nublado de cima (0 a 1)"""
    rng = np.random.default_rng(semente); Y, X = np.mgrid[0:S, 0:S].astype(np.float32) / S; k = Y[:, :1] * (len(grad) - 1); i = np.minimum(k.astype(int), len(grad) - 2)[:, 0]; G = np.array(grad, np.float32); a = (G[i] * (1 - (k - i[:, None])) + G[i + 1] * (k - i[:, None]))[:, None].repeat(S, 1)
    if estrelas: r = rng.random((S, S)); a += (((r > 1 - estrelas) * (1 - Y) * 190)[..., None])
    dx = (X - sol[0] + .5) % 1 - .5; ds = np.hypot(dx, Y - sol[1])
    if brilho: a += (np.exp(-ds / .22)[..., None] * np.array(brilho[0]) + np.exp(-(ds / .035) ** 2)[..., None] * np.array(brilho[1]))
    f1, f2, w = fbm(rng, 5, 5), fbm(rng, 11, 11, 6, .58), fbm(rng, 4, 4, 4); f3 = fbm(rng, 9, 9, 4, .42)
    if camada:   # manto alto, esticado perto do horizonte
        m = fbm(rng, 3, 9, 7, .56) * .7 + f1 * .3; al = suave(.60 - .30 * camada, .80 - .22 * camada, m) * .9 * (1 - suave(.50, .86, Y)); s_ = np.roll(m, 12, 0) - m; c = np.array(cor_c, np.float32) * (1 + np.clip(s_ * 2.6 + (m - .5) * 1.2, -.4, .5))[..., None] + (np.exp(-ds / .25) * 50)[..., None] * np.array(luz) / 255; a = a * (1 - al[..., None]) + c * al[..., None]
    for x0, yb, lw, lh, de in nuvens:
        u = ((X - x0 + .5) % 1 - .5) / (lw / 2) + (w - .5) * .55; h = (yb - Y) / lh + (f1 - .5) * .35; env = np.clip(1 - np.abs(u) ** 2.2, 0, 1) * 1.05 - np.clip(h, 0, None) * .95 + .10; base = suave(-.10, .10, h + (f2 - .5) * .22); d = (env + (f1 - .5) * 1.25 + (f2 - .5) * .85) * base; al = suave(.06, .30, d) * de; dens = np.clip(d, 0, 1.2) * base
        vx, vy = sol[0] - x0, sol[1] - (yb - lh * .5); vx = (vx + .5) % 1 - .5; n_ = np.hypot(vx, vy) + 1e-6; acc = np.zeros_like(d)
        for q in range(1, 15): p = q * 5; acc += np.roll(np.roll(dens, -int(round(vx / n_ * p)), 1), -int(round(vy / n_ * p)), 0)
        T = np.exp(-acc * .33); T = T * .80 + .20 * np.clip(h, 0, 1); borda = np.exp(-np.clip(d - .1, 0, None) * 7) * np.exp(-ds / .5) * .5; t = np.clip(T + borda, 0, 1)[..., None]; so_ = np.roll(f3, 16, 0) - f3; t = np.clip(t * (.80 + .4 * f3[..., None]) + (so_ * .95)[..., None], 0, 1); c = np.array(som, np.float32) * (1 - t) + np.array(luz, np.float32) * t; hz = suave(.55, 1.0, Y)[..., None] * .45; c = c * (1 - hz) + a * hz; a = a * (1 - al[..., None]) + c * al[..., None]
    k = suave(.0, .16, Y + (w - .5) * .08)[..., None] * (Y[..., None] > .006); a = a * k + np.array(grad[0], np.float32) * (1 - k)   # o alto termina liso: a cena continua o céu com essa cor
    a += rng.normal(0, 1.5, (S, S, 1)); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(D, "c_" + nome + ".png"))
C = dict(
    ceu_azul=dict(grad=[(36, 58, 84), (62, 90, 116), (104, 128, 142), (150, 160, 158)], nuvens=((.55, .60, .60, .16, .8), (.02, .80, .95, .58, 1), (.62, .84, .60, .22, .9)), luz=(236, 224, 204), som=(62, 74, 94), sol=(.72, .10), camada=.35, cor_c=(92, 106, 122), semente=4),
    ceu_espelho=dict(grad=[(14, 26, 58), (28, 50, 96), (62, 92, 138), (128, 146, 168)], nuvens=((.48, .66, .42, .12, .8), (.98, .84, 1.0, .72, 1), (.52, .86, .6, .24, .9)), luz=(240, 226, 214), som=(50, 62, 100), sol=(.70, .05), semente=9, estrelas=.0012),
    ceu_por=dict(grad=[(38, 38, 62), (84, 62, 84), (162, 88, 74), (222, 134, 72), (236, 172, 96)], nuvens=((.35, .44, .70, .14, .9), (.80, .58, .60, .10, .9), (.1, .28, .8, .16, .8)), luz=(248, 150, 92), som=(58, 42, 62), sol=(.05, .72), brilho=((96, 52, 20), (120, 110, 80)), semente=3),
    ceu_deserto=dict(grad=[(72, 84, 92), (116, 114, 104), (164, 144, 112), (186, 158, 118)], nuvens=((.85, .64, .8, .22, .8), (.35, .50, .6, .14, .7)), luz=(222, 196, 152), som=(94, 82, 80), sol=(.25, .2), camada=.4, cor_c=(128, 118, 106), semente=12),
    ceu_verde=dict(grad=[(58, 74, 72), (84, 102, 94), (118, 134, 118), (142, 154, 134)], nuvens=((.2, .55, .9, .25, .8),), luz=(156, 172, 152), som=(62, 78, 74), sol=(.4, .1), camada=.75, cor_c=(92, 108, 100), semente=6),
    ceu_cinza=dict(grad=[(66, 74, 84), (98, 106, 114), (136, 142, 146), (162, 164, 162)], nuvens=((.2, .70, .9, .30, .8), (.7, .5, .7, .2, .7)), luz=(188, 190, 190), som=(70, 78, 90), sol=(.6, .1), camada=.7, cor_c=(104, 112, 122), semente=2),
    ceu_laranja=dict(grad=[(48, 40, 62), (112, 66, 74), (192, 100, 62), (228, 150, 78)], nuvens=((.7, .5, .8, .16, .9), (.2, .66, .7, .14, .9)), luz=(246, 156, 88), som=(66, 44, 60), sol=(.5, .78), brilho=((80, 40, 14), (90, 80, 50)), semente=8),
    ceu_rosa=dict(grad=[(56, 56, 78), (102, 84, 104), (160, 116, 118), (194, 150, 134)], nuvens=((.1, .62, .9, .30, .9), (.6, .74, .7, .2, .9)), luz=(222, 164, 150), som=(72, 62, 88), sol=(.4, .75), semente=5),
    ceu_noite=dict(grad=[(8, 10, 22), (14, 18, 36), (28, 32, 56), (48, 50, 74)], nuvens=((.2, .66, .9, .26, .85), (.7, .5, .6, .14, .7)), luz=(96, 106, 136), som=(16, 18, 34), sol=(.75, .15), semente=7, estrelas=.0016),
    ceu_primavera=dict(grad=[(74, 112, 158), (122, 158, 190), (186, 200, 210), (236, 214, 212)], nuvens=((.22, .56, .72, .24, .95), (.72, .70, .90, .30, 1), (.50, .86, .8, .16, .9)), luz=(255, 240, 234), som=(140, 142, 172), sol=(.70, .12), camada=.25, cor_c=(196, 200, 214), semente=21),
    ceu_alvorada=dict(grad=[(58, 78, 112), (116, 122, 148), (206, 164, 150), (244, 206, 160)], nuvens=((.30, .60, .85, .20, .9), (.85, .72, .8, .22, .95)), luz=(255, 206, 160), som=(98, 86, 118), sol=(.30, .74), brilho=((80, 54, 30), (110, 100, 80)), camada=.3, cor_c=(150, 136, 150), semente=17),
    ceu_tempestade=dict(grad=[(30, 36, 44), (52, 60, 68), (84, 92, 98), (112, 116, 118)], nuvens=((.3, .7, 1.0, .5, .95),), luz=(136, 144, 150), som=(36, 42, 52), sol=(.7, .1), camada=.8, cor_c=(62, 70, 80), semente=10))
if __name__ == "__main__":
    for n in sys.argv[1:] or C: ceu(n, **C[n])

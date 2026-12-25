# Acabamento PS1 dos quadros do Blender: amplia para 1080x1920 (270x480 = pixel nítido 4x; maior = suave), cor de 15 bits
# (5 por canal, sem pontilhado), linhas de TV fracas, leve
# desvio de cor (R/B), cor lavada, vinheta e escurecimento no fim. Sem ruído por quadro (nada pisca).
# Uso: python pos.py <pasta_quadros> <pasta_saida> [total] [cortes de lugar, ex. 190,315]  (mergulho no preto de 6 quadros em cada corte)
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]; total = int(sys.argv[3]) if len(sys.argv) > 3 else 300
cortes = [int(c) for c in sys.argv[4].split(",")] if len(sys.argv) > 4 else []
os.makedirs(dst, exist_ok=True)
W, H = 1080, 1920
yy, xx = np.mgrid[0:H, 0:W]
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) + 0.5) / 16
vinheta = 1 - (((xx / W - 0.5) ** 2) * 0.9 + ((yy / H - 0.5) ** 2) * 0.6)
linhas = np.where(yy % 3 == 2, 0.8, 1.0)  # linhas de TV bem visíveis, como no reel de referência
mascara = (vinheta * linhas)[..., None].astype(np.float32)
for nome in sorted(os.listdir(src)):
    f = int(nome[1:5])
    im = Image.open(os.path.join(src, nome)).convert("RGB")
    arr = np.asarray(im, np.float32) / 255
    hh, ww = arr.shape[:2]
    bayer = np.tile(BAYER, (hh // 4 + 1, ww // 4 + 1))[:hh, :ww, None]
    q = np.floor(arr * 31 + bayer) / 31  # 15 bits com pontilhado Bayer 4x4, como o PS1
    im = Image.fromarray((q * 255).astype(np.uint8)).resize((W, H), Image.NEAREST if im.width <= 300 else Image.BILINEAR)
    im = im.filter(ImageFilter.BoxBlur(1)).filter(ImageFilter.GaussianBlur(1.2))  # tela de TV de tubo: pixel macio, não serrilhado
    a = np.asarray(im, np.float32) / 255
    # brilho de cinema: só o que é claro vaza um halo suave; sombras puxam para o azul-petróleo, luzes para o quente
    claro = np.clip((a.max(axis=2, keepdims=True) - 0.72) / 0.28, 0, 1) * a
    halo = np.asarray(Image.fromarray((claro * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18)), np.float32) / 255
    a = a + halo * 0.45
    lum = a.mean(axis=2, keepdims=True)
    a = a + (1 - lum) * np.array([-0.012, 0.004, 0.018]) + lum * np.array([0.02, 0.006, -0.018])
    a[..., 0] = np.roll(a[..., 0], 2, axis=1); a[..., 2] = np.roll(a[..., 2], -2, axis=1)
    a = a * 0.92 + np.array([0.04, 0.032, 0.028])  # pretos levantados e quentes, contraste baixo de fita
    a *= mascara
    a *= min(1, max(0, (total - f) / 12))  # escurece no fim
    a *= min(1, f / 8)  # entra do preto
    for c in cortes: a *= min(1, abs(f - c + 0.5) / 6)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(os.path.join(dst, nome))

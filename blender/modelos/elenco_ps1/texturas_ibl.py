# Mapas de luz HDR (tex/ibl_*.hdr) feitos dos nossos céus: iluminam e aparecem nos reflexos. Uso: python texturas_ibl.py
import os, glob
import numpy as np
from PIL import Image
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex"); W, H = 256, 128
def grava_hdr(nome, a):   # Radiance RGBE sem compressão
    m = a.max(2); e = np.where(m > 1e-9, np.ceil(np.log2(np.maximum(m, 1e-9))), -128); k = 256.0 / np.exp2(e); q = np.zeros((H, W, 4), np.uint8); q[..., :3] = np.clip(a * k[..., None], 0, 255); q[..., 3] = np.where(m > 1e-9, e + 128, 0)
    with open(os.path.join(T, f"ibl_{nome}.hdr"), "wb") as f: f.write(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n" + f"-Y {H} +X {W}\n".encode() + q.tobytes())
def normal(a): return a / np.maximum(a[:H // 2].mean((0, 1)), 1e-4)   # média 1 por canal: a cor geral continua a do tema
for c in glob.glob(os.path.join(T, "c_ceu_*.png")):
    n = os.path.basename(c)[6:-4]; im = Image.open(c).convert("RGB"); im = im.crop((0, 0, im.width, int(im.height * .86))).resize((W // 2, H // 2), Image.BILINEAR); a = (np.asarray(im, np.float32) / 255) ** 2.2
    l = a.mean(2, keepdims=True); p = np.quantile(l, .80); a = a * (1 + 7 * np.clip((l - p) / max(1e-4, l.max() - p), 0, 1) ** 1.5)   # parte clara da nuvem passa de 1: alcance dinâmico alto
    ceu = np.concatenate([a[:, ::-1], a], 1); chao = np.repeat(ceu[-6:].mean((0, 1), keepdims=True) * .30, H // 2, 0).repeat(W, 1) * np.linspace(1, .5, H // 2)[:, None, None]; grava_hdr(n, normal(np.concatenate([ceu, chao])))
a = np.full((H, W, 3), .35, np.float32); yy, xx = np.mgrid[0:H, 0:W]   # dentro de casa: três painéis de luz e uma janela
for x0, x1, y0, y1, e in ((20, 60, 8, 20, 5), (110, 150, 6, 18, 6), (200, 236, 10, 22, 4), (150, 176, 34, 58, 5)): a[y0:y1, x0:x1] = e
a = normal(a); a[H // 2:] = 1.05; grava_hdr("estudio", a)   # chão claro devolve luz para o teto

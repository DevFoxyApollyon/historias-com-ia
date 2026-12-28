# Texturas do avô (cardigã marrom) e do beto (jaqueta amarela), feitas a partir do cardigã e do jeans do kit. Rodar depois de texturas.py:
# python texturas_avo_beto.py
import os, biblioteca, numpy as np
from PIL import Image
D = biblioteca.TEXTURAS
def tinge(de, para, cor, alvo):
    """troca a cor do tecido e mantém dobras, camisa e botões"""
    a = np.asarray(Image.open(os.path.join(D, de + ".png")).convert("RGB"), np.float32); c = np.array(cor, np.float32); d = np.abs(a / (a.sum(2, keepdims=True) + 1) - c / c.sum()).sum(2) < .11
    b = a.copy(); b[d] = (a[d].mean(1, keepdims=True) / c.mean()) * np.array(alvo, np.float32); Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).save(os.path.join(D, para + ".png"))
tinge("cardiga_t", "t_cardiga_avo", (214, 188, 158), (128, 82, 50)); tinge("cardiga", "cardiga_avo", (214, 188, 158), (128, 82, 50))
tinge("jaqueta_t", "t_beto", (92, 122, 172), (222, 164, 40)); tinge("denim", "manga_beto", (92, 122, 172), (222, 164, 40))

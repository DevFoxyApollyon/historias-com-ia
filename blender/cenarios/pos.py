# Acabamento PS1 dos quadros do Blender: amplia para 1080x1920 (270x480 = pixel nítido 4x; maior = suave), cor de 15 bits
# (5 por canal, sem pontilhado), linhas de TV fracas, leve
# desvio de cor (R/B), cor lavada, vinheta e escurecimento no fim. Sem ruído por quadro (nada pisca).
# Versões (variável PS1_ESTILO): psx (pixel duro, noite fria), musica (padrão: sonho quente, halo), games (mais nítido e saturado, pouco halo),
# terror (frio, dessaturado, escuro, vermelho realçado, ruído e riscos pretos de tensão como no reel).
# Uso: python pos.py <pasta_quadros> <pasta_saida> [total] [cortes de lugar, ex. 190,315]  (mergulho no preto de 6 quadros em cada corte)
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]; total = int(sys.argv[3]) if len(sys.argv) > 3 else 300
cortes = [int(c) for c in sys.argv[4].split(",")] if len(sys.argv) > 4 else []
os.makedirs(dst, exist_ok=True)
ESTILO = os.environ.get("PS1_ESTILO", "musica")
CFG = {"musica": dict(blur=1.2, halo=0.45, sat=1.0, lift=(0.04, 0.032, 0.028), ganho=0.92),
       "games": dict(blur=0.6, halo=0.2, sat=1.25, lift=(0.02, 0.02, 0.03), ganho=0.98),
       "pixel": dict(blur=0.0, halo=0.22, sat=1.08, lift=(0.035, 0.022, 0.03), ganho=0.95),  # concept: pixel nítido, quente
       "psx": dict(blur=0.0, halo=0.3, sat=1.1, lift=(0.02, 0.022, 0.035), ganho=0.96),  # PSX noite (refs @vicestrellaa/@x0ffz): pixel duro
       "terror": dict(blur=1.0, halo=0.25, sat=0.45, lift=(0.015, 0.03, 0.03), ganho=0.78)}[ESTILO]
# Divide os quadros em processos (PS1_PROC, padrão 4; 1 = desligado). Terror fica em um só: o chiado segue a ordem dos quadros.
PROC = 1 if ESTILO == "terror" else int(os.environ.get("PS1_PROC", 4))
if __name__ == "__main__" and "PS1_FATIA" not in os.environ and PROC > 1 and len(os.listdir(src)) > PROC:
    import subprocess
    filhos = [subprocess.Popen([sys.executable, os.path.abspath(__file__), *sys.argv[1:]], env={**os.environ, "PS1_FATIA": f"{i}/{PROC}"}) for i in range(PROC)]
    sys.exit(max([abs(p.wait()) for p in filhos]))
FATIA = [int(v) for v in os.environ.get("PS1_FATIA", "0/1").split("/")]
rng = np.random.default_rng(3)
W, H = (int(v) for v in os.environ.get("PS1_TAM", "1080x1920").split("x"))   # tamanho de saída (banner e foto usam outro)
yy, xx = np.mgrid[0:H, 0:W]
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) + 0.5) / 16
vinheta = 1 - (((xx / W - 0.5) ** 2) * 0.9 + ((yy / H - 0.5) ** 2) * 0.6)
linhas = np.where(yy % 3 == 2, 0.8, 1.0)  # linhas de TV bem visíveis, como no reel de referência
mascara = (vinheta * linhas)[..., None].astype(np.float32)
for nome in sorted(os.listdir(src))[FATIA[0]::FATIA[1]]:
    f = int(nome[1:5])
    im = Image.open(os.path.join(src, nome)).convert("RGB")
    arr = np.asarray(im, np.float32) / 255
    hh, ww = arr.shape[:2]
    bayer = np.tile(BAYER, (hh // 4 + 1, ww // 4 + 1))[:hh, :ww, None]
    q = np.floor(arr * 31 + bayer) / 31  # 15 bits com pontilhado Bayer 4x4, como o PS1
    im = Image.fromarray((q * 255).astype(np.uint8)).resize((W, H), Image.NEAREST if im.width <= 300 else Image.BILINEAR)
    im = im.filter(ImageFilter.BoxBlur(1)).filter(ImageFilter.GaussianBlur(CFG["blur"])) if CFG["blur"] > 0 else im  # tela de TV de tubo: pixel macio, não serrilhado
    a = np.asarray(im, np.float32) / 255
    # brilho de cinema: só o que é claro vaza um halo suave; sombras puxam para o azul-petróleo, luzes para o quente
    claro = np.clip((a.max(axis=2, keepdims=True) - 0.72) / 0.28, 0, 1) * a
    halo = np.asarray(Image.fromarray((claro * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18)), np.float32) / 255
    a = a + halo * CFG["halo"]
    cinza = a.mean(axis=2, keepdims=True)
    if ESTILO == "terror":  # vermelho fica, o resto perde cor
        verm = np.clip((a[..., :1] - np.maximum(a[..., 1:2], a[..., 2:3]) - 0.12) * 4, 0, 1)
        a = cinza + (a - cinza) * (CFG["sat"] + verm * 0.9)
    else:
        a = cinza + (a - cinza) * CFG["sat"]
    lum = a.mean(axis=2, keepdims=True)
    a = a + (1 - lum) * np.array([-0.012, 0.004, 0.018]) + lum * np.array([0.02, 0.006, -0.018])
    if ESTILO not in ("pixel", "psx"): a[..., 0] = np.roll(a[..., 0], 2, axis=1); a[..., 2] = np.roll(a[..., 2], -2, axis=1)  # desvio de cor (fora do pixel)
    a = a * CFG["ganho"] + np.array(CFG["lift"])
    if ESTILO == "terror":
        a *= (1 - 0.35 * (((xx / W - 0.5) ** 2) * 2.2 + ((yy / H - 0.5) ** 2) * 1.4))[..., None]  # vinheta pesada
        a += (rng.random((H // 4, W // 4)).repeat(4, 0).repeat(4, 1)[..., None] - 0.5) * 0.06  # chiado de fita
        if os.environ.get("PS1_RISCOS"):  # riscos pretos de tensão nas bordas
            from PIL import ImageDraw
            rl = Image.new("L", (W, H), 0); dr = ImageDraw.Draw(rl)
            for _ in range(36):
                lado = rng.integers(0, 4); x0 = rng.uniform(0, W); y0 = rng.uniform(0, H)
                if lado == 0: y0 = rng.uniform(0, H * 0.12)
                elif lado == 1: y0 = rng.uniform(H * 0.88, H)
                elif lado == 2: x0 = rng.uniform(0, W * 0.12)
                else: x0 = rng.uniform(W * 0.88, W)
                dr.line([(x0, y0), (x0 + rng.uniform(-160, 160), y0 + rng.uniform(-40, 40))], fill=255, width=int(rng.integers(2, 6)))
            a *= 1 - (np.asarray(rl, np.float32) / 255)[..., None] * 0.95  # pretos levantados e quentes, contraste baixo de fita
    a *= mascara
    if not os.environ.get("PS1_SEM_FADE"):  # PS1_SEM_FADE=1: fichas (cada quadro é um personagem, sem entrada/saída do preto)
        a *= min(1, max(0, (total - f) / 12))  # escurece no fim
        a *= min(1, f / 8)  # entra do preto
    for c in cortes: a *= min(1, abs(f - c + 0.5) / 6)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(os.path.join(dst, nome), compress_level=1)   # sem perda, só arquivo maior: grava 3x mais rápido

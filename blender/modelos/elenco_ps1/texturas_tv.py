# Canais das televisões (cena tvs): recorta o elenco nos quadros já renderizados de outras cenas e guarda 8 quadros por canal.
# Uso: python texturas_tv.py <pasta com um diretório de quadros por cena>  ->  tex/tv_<cena>.png (8 telas de 96x72 lado a lado)
import sys, os, glob
import numpy as np
from PIL import Image
P = sys.argv[1]; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex"); W, H, K = 96, 72, 8
# cena: (centro x, centro y, largura do recorte, começo e fim em fração da cena)
CANAIS = dict(b_danca=(285, 330, 330, .1, .5), b_facas=(270, 350, 430, .3, .7), b_corre=(290, 330, 470, .2, .8), b_claquete=(270, 290, 380, .3, .9), b_mascara=(290, 350, 480, .45, .95),
              c_rua=(290, 420, 330, .2, .9), c_comercial=(270, 480, 300, .1, .9), c_escola=(270, 520, 330, .1, .9), c_parquinho=(270, 430, 340, 0, 1), c_outono=(270, 470, 400, 0, 1), c_onibus=(230, 530, 300, 0, 1),
              c_sakura=(265, 440, 340, .5, 1), c_jardim=(290, 480, 300, .3, 1), c_bosque=(270, 480, 360, .5, 1), c_banda1=(270, 450, 400, 0, 1), c_banda2=(270, 450, 400, 0, 1), c_fogo=(270, 420, 440, 0, 1),
              c_sala=(330, 380, 380, .3, .9), c_vermelha=(270, 470, 330, .1, .8), c_casa=(270, 400, 430, 0, 1), c_terraco=(240, 370, 300, 0, 1), c_corredor_sol=(270, 390, 420, 0, 1), c_deserto=(210, 520, 300, .1, .9), c_galho=(250, 490, 400, 0, 1), c_cobertura=(270, 510, 340, 0, 1))
yy, xx = np.mgrid[0:H, 0:W]; V = 1 - ((xx / W - .5) ** 2 + (yy / H - .5) ** 2) * .9; V = (V * np.where(yy % 2, .86, 1.06))[..., None]   # tela de tubo: canto escuro e linhas
for n, (cx, cy, w, a, b) in CANAIS.items():
    F = sorted(glob.glob(os.path.join(P, n, "f*.png")))
    if not F: print("sem quadros:", n); continue
    A = Image.new("RGB", (W * K, H)); h = w * H / W
    for i in range(K):
        im = Image.open(F[round((a + (b - a) * i / (K - 1)) * (len(F) - 1))]).convert("RGB").crop((int(cx - w / 2), int(cy - h / 2), int(cx + w / 2), int(cy + h / 2))).resize((W, H), Image.BOX)
        q = np.asarray(im, np.float32) / 255; q = np.clip((q / max(.35, np.quantile(q, .97))) ** .85 * V, 0, 1); A.paste(Image.fromarray((np.floor(q * 31) / 31 * 255).astype(np.uint8)), (W * i, 0))
    A.save(os.path.join(D, f"tv_{n[2:]}.png"))

# Texturas pixeladas do elenco PS1 (rosto por expressão, cabelo, moletom, jeans, tênis). Uso: python texturas.py
import os, numpy as np
from PIL import Image, ImageDraw
from guarda_roupa import BLUSAS, DECOTES, PRETO as FITA_P
from elenco import NOVOS, moca, NF, OLHOS as NO, BOCAS as NB, ROSTOS
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex"); os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(7)
def blocos(w, h, cor, var, passo=(8, 4)):
    """cor base com manchas quadradas, como textura de PS1"""
    a = np.ones((h, w, 3), np.float32) * np.array(cor, np.float32)
    for p, f in ((passo[0], 1.0), (passo[1], 0.5)):
        r = rng.normal(0, var * f, (h // p + 1, w // p + 1)).repeat(p, 0).repeat(p, 1)[:h, :w, None]
        a += r
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

# ---------- rosto: 96x96, 1 px = 3,5 mm (medidas tiradas do reel de referência) ----------
LINHA, PELE = (36, 24, 26), (244, 204, 176)
class Q:
    """desenha 4x maior; a redução para 96 px deixa o traço grosso com borda macia, como no reel"""
    def __init__(s, im): s.d = ImageDraw.Draw(im)
    def p(s, pts): return [((x + .5) * 4, (y + .5) * 4) for x, y in pts]
    def polygon(s, pts, **k): s.d.polygon(s.p(pts), **k)
    def line(s, pts, fill, width=1):
        P = s.p(pts); r = width * 2; s.d.line(P, fill=fill, width=int(width * 4), joint="curve")
        for x, y in P: s.d.ellipse([x - r, y - r, x + r, y + r], fill=fill)
    def cilio(s, a, b, w, fill):   # cunha: grossa na base, ponta fina
        (x, y), (u, v) = s.p([a, b]); n = max(1e-6, np.hypot(u - x, v - y)); dx, dy = -(v - y) / n * w * 2, (u - x) / n * w * 2; s.d.polygon([(x + dx, y + dy), (u, v), (x - dx, y - dy)], fill=fill)
    def ellipse(s, b, fill): s.d.ellipse([(v + .5) * 4 for v in b], fill=fill)
    def rectangle(s, b, fill): s.d.rectangle([b[0] * 4, b[1] * 4, (b[2] + 1) * 4 - 1, (b[3] + 1) * 4 - 1], fill=fill)
FORMAS = {   # contorno do olho: (x para fora do rosto, y para baixo); os ns primeiros pontos são a pálpebra de cima
    1: dict(meigo=[(-12, 5), (-11.5, -3), (-6, -8.8), (2, -10.8), (9, -8.8), (13, -3), (12, 5), (7, 9.6), (-1, 10.8), (-8, 9.4)], sereno=[(-12, 3), (-11.5, -4), (-6, -8.4), (2, -9.8), (9, -7.6), (13, -1.4), (12, 5.6), (7, 9.4), (-1, 10.4), (-8, 8.6)], felino=[(-12, 6), (-11.5, -1.6), (-6, -7.6), (2, -10.2), (9, -9.8), (13.6, -5), (12.4, 4), (7, 9.2), (-1, 10.6), (-8, 9.4)],
            redondo=[(-13, 4), (-12, -4), (-6, -10), (3, -12), (11, -9), (14, -2), (12, 6), (6, 10), (-2, 11), (-9, 9)], grande=[(-12, 4), (-12, -5), (-7, -12), (2, -14), (10, -11), (13, -3), (12, 6), (6, 11), (-2, 12), (-9, 10)], gato=[(-13, 6), (-11, -2), (-5, -8), (3, -11), (11, -11), (16, -7), (12, 3), (6, 8), (-2, 10), (-9, 10)], amendoa=[(-14, 6), (-10, -2), (-4, -8), (3, -10), (10, -9), (16, -5), (12, 4), (6, 9), (-2, 10), (-9, 9)], caido=[(-13, 1), (-11, -7), (-5, -11), (3, -11), (10, -7), (15, 2), (12, 8), (6, 10), (-2, 10), (-9, 7)]),
    0: dict(vivo=[(-11, 3), (-9.5, -4.6), (-2, -8.4), (7, -8), (12.4, -3.4), (11, 4.4), (4, 8.2), (-6, 7.4)], fino=[(-12, 2), (-9, -4), (0, -6), (10, -5), (14, -1), (10, 5), (2, 7), (-8, 6)], largo=[(-11, 2), (-8, -6), (0, -9), (9, -7), (13, -1), (10, 6), (2, 8), (-7, 7)], afiado=[(-13, 4), (-8, -2), (0, -6), (9, -8), (16, -6), (11, 3), (3, 6), (-7, 6)], caido=[(-12, 0), (-8, -6), (0, -7), (9, -4), (14, 2), (10, 6), (2, 7), (-8, 5)])}
SUAVE = ("meigo", "sereno", "felino", "vivo")   # traço leve: íris grande, contorno fino embaixo, cílio só no canto
def tom(c, f): return tuple(int(max(0, min(255, v * f))) for v in c)
def pele_de(q): return ROSTOS[q]["pele"] or PELE
C = 64   # lado de cada estado: pixel grande, como no reel
def olhos(quem, lid=None, alto=0, iris=1.0, sob=((0, 0), (0, 0)), fechado=(0, 0), olheira=False, olhar=(0, 0), feliz=False, extra=None, incl=0, louco=False, bolsa=False, simb=None, vazio=None, sombra=None):
    """lid: pálpebra (px abaixo do topo); sob: (subida, ângulo) da sobrancelha esq/dir da tela (ângulo + = brava, - = triste); fechado: por olho; incl: pálpebra inclinada (+ = cai para o nariz); louco: um olho enorme com anéis"""
    RO_ = NOVOS[quem]["rosto"] if quem in NOVOS else ()
    m_ = moca(quem); G = ROSTOS[quem]; PL_ = pele_de(quem); im = Image.new("RGB", (384, 384), PL_); d = Q(im); S1, S2 = tom(PL_, .85), tom(PL_, .70); MA = G["marca"]; iris = iris * (G["iris"] if iris > .7 else 1); olheira = olheira or "olheira" in MA and not feliz
    cx0, cy0 = (24 + G["sep"], 47 - G["alt"]) if m_ else (23 + G["sep"], 52 - G["alt"]); lid = (lid or 0) + G["palp"] if (lid is not None or G["palp"]) and alto == 0 else lid
    # sombra de volume: têmpora, maçã e embaixo da boca
    for s in (-1, 1): d.polygon([(47.5 + s * x, y) for x, y in ((47, 40), (41, 58), (36, 74), (28, 88), (47, 96))], fill=tom(PL_, .955))
    if sombra:   # metade de cima do rosto na sombra: raiva (vermelho), medo (roxo) ou sinistro (preto), em degraus
        for q, (dy, k) in enumerate(((13, .30), (8, .58), (3, 1.0))): c_ = tuple(int(a * (1 - sombra[3] * k) + b * sombra[3] * k) for a, b in zip(PL_, sombra)); d.polygon([(47.5 + x, y) for x, y in ((-46 + q, 0), (46 - q, 0), (43 - q * 2, cy0 - 4), (34 - q * 2, cy0 + dy), (12, cy0 + dy + 2), (0, cy0 + dy - 7), (-12, cy0 + dy + 2), (-34 + q * 2, cy0 + dy), (-43 + q * 2, cy0 - 4))], fill=c_)
    if extra == "corado":   # rubor de bochecha a bochecha, com riscos
        d.polygon([(47.5 + x, cy0 + y) for x, y in ((-40, 6), (40, 6), (36, 19), (14, 22), (0, 18), (-14, 22), (-36, 19))], fill=tuple(int(a * .62 + b * .38) for a, b in zip(PL_, (240, 92, 100))))
        for k in range(9): x = -28 + k * 7; d.line([(47.5 + x + 1.4, cy0 + 12), (47.5 + x - 1.4, cy0 + 17)], fill=(226, 104, 104), width=1)
    if "blush" in MA: [d.ellipse([47.5 + s * 28 - 8, cy0 + 12, 47.5 + s * 28 + 8, cy0 + 21], fill=tuple(int(a * .72 + b * .28) for a, b in zip(PL_, (240, 96, 104)))) for s in (-1, 1)]
    I1, I2, I3 = ((70, 38, 26), (138, 78, 40), (216, 150, 76)) if m_ else ((36, 60, 98), (70, 116, 164), (126, 176, 210))
    if quem in NOVOS: I1, I2, I3 = NOVOS[quem]['olho']
    forma = [(x * G["ex"], y * G["ey"] - G["canto"] * x / 14) for x, y in FORMAS[bool(m_)].get(G["olho"], FORMAS[bool(m_)]["redondo" if m_ else "fino"])]
    forma = [(x, y + (-alto if y < -2 else alto * .6 if y > 3 else 0)) for x, y in forma]; topo = min(y for _, y in forma); ns = 11 if m_ else 9
    forma = [q for (x, y), (u, v) in zip(forma, forma[1:] + forma[:1]) for q in ((x, y), ((x + u) / 2, (y + v) / 2))]; forma0 = forma
    if extra == "vergonha":
        for s in (-1, 1):
            for k in range(5): d.line([(47.5 + s * (cx0 - 8 + k * 4) + 1, cy0 + 12), (47.5 + s * (cx0 - 8 + k * 4) - 1, cy0 + 16)], fill=(236, 120, 116), width=1.2)
    for i, s in enumerate((-1, 1) if "lagrimas" not in RO_ else ()):   # vendada: sem olhos
        P = lambda *p: [(47.5 + s * (cx0 + x), cy0 + y) for x, y in p]
        if fechado[i]:
            y = 2 + (2 if feliz else 0); k = -5 if feliz else 4
            d.line(P((-12, y), (-6, y + k * .8), (0, y + k), (6, y + k * .8), (12, y - (0 if feliz else 1))), fill=LINHA, width=2.8 if m_ else 2.2)
            if m_: d.cilio(*P((9, y + (0 if feliz else 2)), (16, y + 4)), 2.5, LINHA); d.cilio(*P((12, y), (18, y)), 2.5, LINHA)
        else:
            forma = forma0; doido = louco and i == 1
            if doido: forma = [(16 * np.cos(t), 17 * np.sin(t)) for t in np.linspace(np.pi, 3 * np.pi, 20, endpoint=False)]
            corte = topo if lid is None or doido else topo + lid; pol = [(x, y if doido else max(y, corte - incl * x / 12)) for x, y in forma]
            m = Image.new("L", (384, 384), 0); Q(m).polygon(P(*pol), fill=255); c = Image.new("RGB", (384, 384), (250, 247, 242)); cd = Q(c)
            cd.polygon(P((-15, corte - 3), (16, corte - 3), (16, corte + 2.8), (-15, corte + 2.8)), fill=(204, 196, 204))
            iris_ = iris; grande = iris > .7; rx, ry = (7.2 * iris, 8.8 * iris * (.55 + .45 * G["ey"])) if m_ else (6 * iris, 7 * iris * (.55 + .45 * G["ey"])); sv = G["olho"] in SUAVE
            if sv and grande: rx, ry = (7.9 * iris, 9.6 * iris) if m_ else (6.6 * iris, 8 * iris)
            ix, iy = 47.5 + s * (cx0 - .5) + olhar[0], cy0 + ((topo + ry + 1) if m_ and grande else 0) + olhar[1]
            o = 1.5 if m_ else 1
            if vazio:   # olho sem íris: pontinho, anel de pânico ou todo branco
                iy = cy0 + 1
                if vazio == "ponto": cd.ellipse([ix - 1.5, iy - 1.8, ix + 1.5, iy + 1.8], fill=(18, 14, 18))
                elif vazio == "anel": [cd.ellipse([ix - k, iy - k, ix + k, iy + k], fill=c_) for k, c_ in ((4.4, LINHA), (3.2, (250, 247, 242)), (1.5, LINHA))]
            else: cd.ellipse([ix - rx, iy - ry, ix + rx, iy + ry], fill=LINHA if m_ else I1); cd.ellipse([ix - rx + o, iy - ry + o, ix + rx - o, iy + ry - o], fill=I2)
            if simb and not vazio:   # íris com desenho: coração, coração partido, raio, espiral ou estrela
                e_ = min(rx, ry) * (.80 if m_ else 1); iy_ = max(iy, cy0 + corte + e_ * .95)
                if simb == "espiral":
                    cd.ellipse([ix - rx, iy - ry, ix + rx, iy + ry], fill=(246, 242, 238)); cd.line([(ix + np.cos(t) * e_ * t / 13, iy + np.sin(t) * e_ * t / 13) for t in np.linspace(.5, 14, 46)], fill=LINHA, width=1.3)
                else:
                    F_ = dict(coracao=[(0, 1), (-.95, 0), (-.95, -.55), (-.5, -.9), (0, -.45), (.5, -.9), (.95, -.55), (.95, 0)], raio=[(.35, -1.1), (-.75, .15), (-.1, .15), (-.45, 1.15), (.8, -.25), (.12, -.25), (.75, -1.1)], brilho=[(0, -1.2), (.24, -.24), (1, 0), (.24, .24), (0, 1.2), (-.24, .24), (-1, 0), (-.24, -.24)])
                    F_["partido"] = F_["coracao"]; cd.polygon([(ix + x * e_ * 1.28, iy_ + y * e_ * 1.28) for x, y in F_[simb]], fill=LINHA); cd.polygon([(ix + x * e_ * .92, iy_ + y * e_ * .92) for x, y in F_[simb]], fill=dict(coracao=(246, 92, 116), partido=(222, 74, 92), raio=(255, 226, 96), brilho=(255, 232, 128))[simb])
                    if simb == "partido": cd.line([(ix, iy_ - e_ * .7), (ix - 1.6, iy_ - e_ * .1), (ix + 1.4, iy_ + e_ * .3), (ix - .4, iy_ + e_ * 1.1)], fill=LINHA, width=1.7)
            elif grande and not vazio:
                cd.polygon([(ix - rx + o, iy), (ix - rx + 2, iy - ry * .7), (ix + rx - 2, iy - ry * .7), (ix + rx - o, iy)], fill=I1)
                cd.ellipse([ix - rx * .55, iy + ry * .30, ix + rx * .55, iy + ry * .78], fill=I3); cd.ellipse([ix - rx * .32, iy - ry * .42, ix + rx * .32, iy + ry * .34], fill=(16, 14, 20) if 'cega' not in RO_ else (170, 180, 194))
                hy = max(iy - ry * .6, cy0 + corte + 2.6); h = 3 if m_ else 1.9; cd.polygon([(ix + .8, hy), (ix + .8 + h, hy), (ix + .8 + h, hy + h), (ix + .8, hy + h)], fill=(255, 255, 255))
                if extra == "choro": cd.ellipse([ix - rx * .7, iy + ry * .1, ix - rx * .1, iy + ry * .6], fill=(255, 255, 255))
            if doido:   # anéis concêntricos
                ix, iy = 47.5 + s * cx0, cy0
                for k, c_ in ((9.5, LINHA), (8, I2), (5.2, LINHA), (4, I3), (1.8, LINHA)): cd.ellipse([ix - k, iy - k, ix + k, iy + k], fill=c_)
            if extra == "marejado":   # água acumulada na pálpebra de baixo e brilhos grandes
                cd.ellipse([ix - rx * .75, iy - ry * .7, ix + rx * .05, iy + ry * .05], fill=(255, 255, 255)); cd.ellipse([ix + rx * .1, iy + ry * .25, ix + rx * .6, iy + ry * .7], fill=(255, 255, 255)); [cd.ellipse([47.5 + s * (cx0 + x) - 5, cy0 + 5.5, 47.5 + s * (cx0 + x) + 5, cy0 + 14], fill=(206, 232, 248)) for x in (-9, 0, 9)]
            if extra == "choro": cd.polygon(P((-14, 5), (15, 5), (15, 14), (-14, 14)), fill=(186, 222, 244))
            im.paste(c, (0, 0), m); d = Q(im)
            if m_ and sv:
                d.line(P(*pol[ns - 1:], pol[0]), fill=tom(PL_, .66), width=1.1); d.line(P(*pol[ns - 1:ns + 3]), fill=LINHA, width=1.7); d.line(P(*pol[1:ns]), fill=LINHA, width=3.1); d.line(P(pol[0], pol[1]), fill=LINHA, width=1.3); y_ = max(-5, corte)
                d.cilio(*P((10, y_ + 1), (17.5, y_ - 3 - G["canto"] * .6)), 3.4, LINHA); d.cilio(*P((12, y_ + 4), (18, y_ + 2.6)), 2.4, LINHA); d.line(P((-7, corte - 3.6), (3, corte - 4.4), (9, corte - 2.6)), fill=S2, width=.8)
            elif m_:
                d.line(P(*pol[ns - 1:], pol[0]), fill=LINHA, width=2); d.line(P(pol[0], pol[1]), fill=LINHA, width=2.2); d.line(P(*pol[1:ns]), fill=LINHA, width=4)
                for a_, b_ in (((10, max(-7, corte)), (18, max(-7, corte) - 5)), ((13, max(-3, corte)), (21, max(-3, corte) - 2)), ((13, 3), (19, 6)), ((9, 9), (13, 13)))[:4 if G["olho"] in ("redondo", "grande") else 3 if G["olho"] == "caido" else 2]: d.cilio(*P(a_, b_), 4, LINHA)
                if "delineado" in MA: d.cilio(*P((8, max(-6, corte)), (23, max(-6, corte) - 7 - G["canto"] * .5)), 6, LINHA)
                if extra != "vergonha":
                    for k in (4, 7, 10): d.line(P((k, 13.5), (k - 1, 15)), fill=S1, width=.8)
            else:
                d.line(P(*pol[ns:], pol[0]), fill=S2, width=.9); d.line(P(*pol[:ns]), fill=LINHA, width=3.8); d.line(P((-7, corte - 3.4), (8, corte - 3.4)), fill=S1, width=.8)
            if olheira: yb = 15 if m_ else 10.5; d.line(P((-5, yb), (6, yb)), fill=tom(PL_, .74), width=1.4); d.line(P((-2, yb + 2.6), (4, yb + 2.6)), fill=tom(PL_, .78), width=1.2)
            if bolsa: yb = 11 if m_ else 7; d.polygon(P((-10, yb - 2), (12, yb - 2), (8, yb + 4), (0, yb + 5.5), (-7, yb + 3)), fill=(112, 82, 92)); d.line(P(*pol[ns - 1:], pol[0]), fill=LINHA, width=2)
        if extra in ("marejado", "risada"):   # gota redonda no canto do olho
            for x, y, r_ in (((9, 12, 3.4), (-6, 13, 2.6)) if extra == "marejado" else ((17, 4, 3.6),)): X_, Y_ = P((x, y))[0]; d.ellipse([X_ - r_, Y_ - r_, X_ + r_, Y_ + r_ * 1.3], fill=(120, 170, 210)); d.ellipse([X_ - r_ + 1, Y_ - r_ + 1, X_ + r_ - 1, Y_ + r_ * 1.3 - 1], fill=(222, 240, 252))
        if extra == "choro":   # lágrimas escorrendo
            for x, y0, y1 in ((-4, 9, 30), (7, 8, 24)): d.line(P((x, y0), (x + .5, y1)), fill=(150, 204, 240), width=3); d.line(P((x - .5, y0 + 2), (x, y1 - 3)), fill=(232, 246, 255), width=1)
        up, ang = sob[i]; by = (topo - (7.5 if m_ else 5.6) - up) - (9 if louco and i == 1 else 0)   # sobrancelha em arco, afina para fora
        g_, arco, inc_, dist = G["sobr"]; ang += inc_ * (.35 if ang < -2 else 1); by -= dist
        X = [(-10, by + 1.5 + ang), (-4, by - .6 + ang * .4), (3, by - 1 - ang * .15), (12, by + 2.4 - ang * .5)] if m_ else [(-11, by + 1.6 + ang), (-3, by + .2 + ang * .45), (5, by - .8 - ang * .1), (13, by + .8 - ang * .5)]; X = [(x, y - arco * h) for (x, y), h in zip(X, (0, .8, 1.2, .2))]; w = [v * g_ for v in ((1.5, 1.8, 1.5, .3) if m_ else (1.6, 1.8, 1.5, .3))]; Y = P(*X)
        d.polygon([(x, y - k) for (x, y), k in zip(Y, w)] + [(x, y + k) for (x, y), k in reversed(list(zip(Y, w)))], fill=SOB(quem))
    if extra in ("suor", "panico"):   # gotas de suor na têmpora e na bochecha
        for x, y in ((-37, -6), (36, 8), (-33, 20), (31, -14))[:2 if extra == "suor" else 4]: d.polygon([(47.5 + x, cy0 + y - 4.4), (47.5 + x + 2.4, cy0 + y + .8), (47.5 + x, cy0 + y + 3), (47.5 + x - 2.4, cy0 + y + .8)], fill=(110, 164, 206)); d.ellipse([47.5 + x - 1.4, cy0 + y - .8, 47.5 + x + 1.4, cy0 + y + 2], fill=(214, 236, 250))
    if extra == "panico": [d.line([(47.5 + x, cy0 - 16 + abs(x) * .5), (47.5 + x, cy0 + 9 - abs(x) * .7)], fill=tom(PL_, .52), width=1.1) for x in (-7, -3.5, 0, 3.5, 7)]
    if "sardinhas" in MA: [d.rectangle([47.5 + x - .6, cy0 + 17 + y - .6, 47.5 + x + .6, cy0 + 17 + y + .6], fill=S1) for x, y in ((-29, 0), (-24, 3), (-19, -1), (-14, 2), (15, 1), (19, -1), (24, 2), (29, 0), (-3, -3), (4, -2))]
    if "pinta_olho" in MA: d.ellipse([47.5 + 30, cy0 + 15, 47.5 + 32.4, cy0 + 17.4], fill=(74, 44, 42))
    if "pinta_boca" in MA: d.ellipse([47.5 - 14, 76, 47.5 - 11.8, 78.2], fill=(74, 44, 42))
    if "corte" in MA: d.line([(47.5 + 22, cy0 + 13), (47.5 + 30, cy0 + 19)], fill=(176, 84, 76), width=1.3); d.line([(47.5 + 25, cy0 + 18), (47.5 + 27.5, cy0 + 13.5)], fill=(176, 84, 76), width=.9)
    if "band" in MA: d.line([(47.5 - 33, cy0 + 20), (47.5 - 23, cy0 + 16)], fill=(226, 184, 148) if sum(PL_) > 560 else (240, 206, 170), width=5); d.line([(47.5 - 29.6, cy0 + 18.6), (47.5 - 26.4, cy0 + 17.4)], fill=(196, 146, 112), width=4)
    if "sardas" in RO_:
        for x, y in ((-34, 0), (-30, 3), (-26, -1), (-22, 2), (-18, 0), (-28, 6), (-5, -2), (4, -3)): 
            for s in (-1, 1): d.rectangle([47.5 + s * x - .7, cy0 + 17 + y - .7, 47.5 + s * x + .7, cy0 + 17 + y + .7], fill=(206, 142, 112))
    if "pintas" in RO_:
        for x, y in ((-31, 17), (-22, 21), (17, 18), (29, 20), (24, 25)): d.ellipse([47.5 + x - .9, cy0 + y - .9, 47.5 + x + .9, cy0 + y + .9], fill=(122, 78, 66))
    if "corado" in RO_:
        for s in (-1, 1): d.ellipse([47.5 + s * 25 - 7, cy0 + 9, 47.5 + s * 25 + 7, cy0 + 16], fill=(246, 180, 160)); [d.line([(47.5 + s * 25 - 5 + k * 3.4 + 1, cy0 + 10), (47.5 + s * 25 - 5 + k * 3.4 - 1, cy0 + 15)], fill=(226, 122, 108), width=.9) for k in range(4)]
    if "cicatriz" in RO_:   # remendos claros e arranhões nas bochechas
        for P_ in (((-33, 17), (-28, 14), (-26, 19), (-30, 23)), ((26, 20), (31, 16), (33, 21), (28, 25))): d.polygon([(47.5 + x, cy0 + y) for x, y in P_], fill=(226, 172, 146)); d.line([(47.5 + x, cy0 + y) for x, y in P_ + P_[:1]], fill=(170, 112, 94), width=.9)
        d.line([(47.5 - 20, cy0 + 15), (47.5 - 15, cy0 + 20)], fill=(182, 118, 100), width=1.2)
    if "lagrimas" in RO_:   # escorrem por baixo da venda
        for x, l, w in ((-27, 30, 2.6), (-22, 20, 1.8), (20, 24, 2), (25, 34, 3), (30, 26, 1.8)): d.line([(47.5 + x, cy0 + 4), (47.5 + x + .5, cy0 + l)], fill=(150, 34, 40), width=w)
    if "maquiagem" in RO_:
        for s in (-1, 1): d.line([(47.5 + s * (cx0 + 1), cy0 + 10), (47.5 + s * (cx0 + 1), cy0 + 24)], fill=LINHA, width=2.2); d.line([(47.5 + s * (cx0 - 6), cy0 + 9), (47.5 + s * (cx0 - 6), cy0 + 16)], fill=LINHA, width=1.6)
    ny = 58 if m_ else 62   # nariz: lado na sombra + base
    d.polygon([(48, ny - 2), (50, ny + 2.4), (46.5, ny + 2.4)], fill=tom(PL_, .80))
    if not m_ and G["nariz"] >= 1.25: d.line([(44, ny + 3), (51, ny + 3)], fill=S2, width=.9)
    return im.resize((C, C), Image.BOX)
def SOB(q): return tom(NOVOS[q]["cab"][0], .55) if q in NOVOS and sum(NOVOS[q]["cab"][0]) > 330 else tom(NOVOS[q]["cab"][0], .8) if q in NOVOS else (46, 30, 32)
def bocas(quem, boca):
    m_ = moca(quem); G = ROSTOS[quem]; PELE = pele_de(quem); bl, ba, bt = G["boca"]; my = (72 if m_ else 75) + ba; im = Image.new("RGB", (384, 384), PELE); d = Q(im); L, w = (LINHA, 2.4) if m_ else ((74, 42, 42), 2.0); e = (1.22 if m_ else 1.05) * bl
    if quem in NOVOS and 'batom' in NOVOS[quem]['rosto']: w = 4.6; e = .85; L = (30, 20, 28)
    if quem in NOVOS and 'batom_v' in NOVOS[quem]['rosto']: w = 3.8; e = .9; L = (138, 44, 52)
    if "batom_c" in G["marca"]: L = (170, 66, 62)
    T = lambda *p: [(47.5 + x * e, my + y * e / max(1, bl) - bt * x / 10) for x, y in p]; DENTE, DENTRO, LING = (252, 248, 242), (138, 42, 46), (234, 122, 108)
    def aberta(pts, dentes=None, lingua=None):
        b_ = T(*pts); m = Image.new("L", (384, 384), 0); Q(m).polygon(b_, fill=255); c = Image.new("RGB", (384, 384), DENTRO); cd = Q(c)
        if lingua: x, y, rx, ry = lingua; cd.ellipse([47.5 + (x - rx) * e, my + (y - ry) * e, 47.5 + (x + rx) * e, my + (y + ry) * e], fill=LING)
        if dentes: cd.polygon(T(*dentes), fill=DENTE)
        im.paste(c, (0, 0), m); Q(im).line(b_ + b_[:1], fill=L, width=w)
        if "presa" in G["marca"] and boca in ("riso", "a", "e", "sorriso"): x0, y0 = pts[2]; Q(im).polygon(T((x0 * .62, y0 + 1), (x0 * .92, y0 + .6), (x0 * .76, y0 + 5)), fill=DENTE)
    if boca == "neutra": d.line(T((-7, -.6), (-3, .6), (3, .6), (7, -.8)) if m_ else T((-4, 0), (0, .5), (4, 0)), fill=L, width=w)
    elif boca == "sorriso": d.line(T((-11, -4), (-7, -.5), (0, 1.4), (7, -.5), (11, -4)) if m_ else T((-8, -2), (-3, .8), (3, .8), (9, -2.8)), fill=L, width=w)
    elif boca == "riso": aberta([(-11, -4), (0, -2.6), (11, -4), (9, 4), (4, 8.5), (-4, 8.5), (-9, 4)], [(-10, -4), (0, -2.6), (10, -4), (9, -.4), (0, .8), (-9, -.4)], (0, 8, 6, 4))
    elif boca == "triste": d.line(T((-11, 4), (-7, .6), (-2, .2), (0, 1.8), (2, .2), (7, .6), (11, 4)) if m_ else T((-6, 2.6), (-2, .2), (2, .2), (6, 2.6)), fill=L, width=w)   # nozinho no meio
    elif boca == "presa":   # sorriso torto aberto com uma presa
        aberta([(-9, -2.5), (-3, -.5), (3, -1.5), (9, -5), (8, 2.5), (2, 5), (-4, 3.5)], None, (-1, 5, 5, 3)); d.polygon(T((3.4, -1.4), (7.4, -3.6), (6, 1.6)), fill=DENTE); d.line(T((3.4, -1.2), (6, 1.6), (7.2, -3)), fill=L, width=1)
    elif boca == "osso": d.line(T((-9, 0), (9, 1)), fill=L, width=w); [d.line(T((s * 9, .5), (s * 11.5, .5 + k * 3)), fill=L, width=w) for s in (-1, 1) for k in (-1, 1)]
    elif boca == "trapezio":
        aberta([(-7, -4.5), (-3, -3.2), (3, -5), (7, -4), (11, 5), (4, 3.4), (-4, 4.2), (-11, 5.4)], None, (0, 3, 9, 5)); d.polygon(T((2, -4.6), (6, -4), (4.4, .4)), fill=DENTE)
    elif boca == "onda": d.line(T((-8, 1.6), (-4, 1.4), (0, -.4), (4, -.6), (8, -2)) if m_ else T((-6, 1.2), (-2, 1), (2, -.4), (6, -.8)), fill=L, width=w)
    elif boca == "a": aberta([(-7, -3), (0, -4), (7, -3), (6, 4), (0, 6.5), (-6, 4)], [(-6, -4), (6, -4), (5, -1.6), (-5, -1.6)], (0, 6, 4.5, 3))
    elif boca == "o": aberta([(-3.5, -3), (0, -4.4), (3.5, -3), (4, 1), (2.5, 4.4), (-2.5, 4.4), (-4, 1)])
    elif boca == "e": aberta([(-9, -2), (0, -2.6), (9, -2), (7, 2.6), (0, 3.6), (-7, 2.6)], [(-8, -3), (8, -3), (7, .2), (-7, .2)])
    elif boca == "dentes":   # dentes cerrados, contorno curvo com os cantos puxados
        aberta([(-10.5, -2.6), (-5, -3.4), (0, -3), (5, -3.4), (10.5, -2.6), (8.6, 2.6), (3, 4.4), (-3, 4.4), (-8.6, 2.6)], [(-13, -8), (13, -8), (13, 8), (-13, 8)]); d.line(T((-8.6, .4), (-3, 1.2), (3, 1.2), (8.6, .4)), fill=(150, 128, 130), width=.9)
        for x in (-6, -2, 2, 6): d.line(T((x, -2.4), (x * .92, 3.2)), fill=(190, 174, 174), width=.7)
    elif boca == "torta" and m_: d.line(T((-10, -2), (-6.5, 1.6), (-2.5, 1.4), (0, -1), (2.5, 1.4), (6.5, 1.6), (10, -2)), fill=L, width=w)   # gatinho
    elif boca == "torta": d.line(T((-8, 1.6), (-4, -.8), (0, 1), (4, -.8), (8, 1.2)), fill=L, width=w)
    elif boca == "grito": aberta([(-10, -5), (0, -7), (10, -5), (11, 4), (6, 11), (-6, 11), (-11, 4)], [(-9, -7), (9, -7), (8, -2.6), (-8, -2.6)], (0, 10, 7, 4.5))
    elif boca == "tremida": d.line(T((-9, 0), (-6.5, 1.8), (-4, -.4), (-1.5, 1.8), (1, -.4), (3.5, 1.8), (6, -.4), (9, 1.2)), fill=L, width=w * .9)
    elif boca in ("berro", "presas", "bravata", "gargalhada", "soluco"):   # abertas grandes: (contorno, dentes de cima, dentes de baixo, língua, presas)
        pt, dc, db, li, pr = dict(berro=([(-11, -8), (0, -9), (11, -8), (13, 5), (10, 13), (-10, 13), (-13, 5)], 3.0, 2.4, (0, 12, 7, 4.6), 1), presas=([(-13, -5), (-6, -3.6), (0, -4.4), (6, -3.6), (13, -5), (11, 4), (5, 8.4), (-5, 8.4), (-11, 4)], 2.0, 0, (0, 9, 6, 4), 1), bravata=([(-12, -2), (-4, -5.6), (6, -7), (11, -5), (10, 5), (3, 9), (-7, 8), (-12, 4)], 3.2, 2.0, (0, 8, 5, 3), 1),
            gargalhada=([(-14, -6), (-6, -4.6), (0, -4.2), (6, -4.6), (14, -6), (12, 4), (6, 11), (-6, 11), (-12, 4)], 3.0, 0, (0, 11, 7.4, 5), 0), soluco=([(-8, -3), (-3, -5), (3, -5), (8, -3), (12, 6), (6, 5), (0, 6.6), (-6, 5), (-12, 6)], 1.8, 0, (0, 5, 6, 3), 0))[boca]
        b_ = T(*pt); m = Image.new("L", (384, 384), 0); Q(m).polygon(b_, fill=255); c = Image.new("RGB", (384, 384), (84, 22, 32)); cd = Q(c); x, y, rx, ry = li; cd.ellipse([47.5 + (x - rx) * e, my + (y - ry) * e, 47.5 + (x + rx) * e, my + (y + ry) * e], fill=LING); y0, y1 = min(p[1] for p in b_), max(p[1] for p in b_); cd.rectangle([0, 0, 95, y0 + dc * e + 1], fill=DENTE)
        if db: cd.rectangle([0, y1 - db * e, 95, 95], fill=DENTE)
        if pr: [cd.polygon([(47.5 + s * 4.6 * e, y0), (47.5 + s * 9.4 * e, y0), (47.5 + s * 7.6 * e, y0 + (dc + 5) * e)], fill=DENTE) for s in (-1, 1)]; [cd.polygon([(47.5 + s * 4 * e, y1 + 1), (47.5 + s * 8 * e, y1 + 1), (47.5 + s * 6.4 * e, y1 - (db + 3) * e)], fill=DENTE) for s in ((-1, 1) if db else ())]
        im.paste(c, (0, 0), m); d.line(b_ + b_[:1], fill=L, width=w)
    elif boca == "gelatina": aberta([(-11, 0), (-8, -3.4), (-4.4, -1.8), (-1, -4), (3, -2), (7, -3.8), (11, -.6), (9.4, 4), (5.6, 2.8), (2, 5), (-2, 3), (-6, 5), (-10, 3)], None, (0, 3, 8, 4))
    elif boca == "bico": aberta([(-3.4, 0), (-2, -2.6), (2, -2.6), (3.4, 0), (2, 2.6), (-2, 2.6)], None, (0, 1, 2.6, 2.2))
    elif boca == "rangida":   # dentes à mostra, cantos caídos
        aberta([(-11, 1), (-7, -4), (0, -4.6), (7, -4), (11, 1), (9.6, 5), (4, 3.6), (-4, 3.6), (-9.6, 5)], [(-14, -8), (14, -8), (14, 9), (-14, 9)]); d.line(T((-10, .8), (-4, -.4), (4, -.4), (10, .8)), fill=(116, 92, 96), width=1.1); [d.line(T((x, -3.6), (x * 1.06, 3.4)), fill=(150, 128, 130), width=.8) for x in (-7, -3.5, 0, 3.5, 7)]
    elif boca == "lingua": d.line(T((-9, -2.4), (-3, .6), (3, .6), (9, -2.4)), fill=L, width=w); d.polygon(T((0, .8), (6, .2), (6, 4.6), (3.2, 6.4), (.4, 4.6)), fill=(238, 112, 116)); d.line(T((3.1, 1), (3.1, 4)), fill=(196, 72, 82), width=.9)
    elif boca == "cantinho": d.line(T((-8, .4), (-2, 1.2), (4, .2), (9, -3), (10.4, -5)), fill=L, width=w); d.polygon(T((5, .2), (7.6, -1.6), (7, 2.4)), fill=DENTE)
    elif boca == "reta": d.line(T((-5, 0), (5, 0)), fill=L, width=w); [d.line(T((s * 5.2, -1.2), (s * 5.2, 1.2)), fill=L, width=w * .7) for s in (-1, 1)]
    elif boca == "zigzag": d.line(T(*[(-9 + 3 * k, 1.8 if k % 2 else -1.4) for k in range(7)]), fill=L, width=w * .85)
    elif boca == "largo":   # sorriso comprido demais, dentes fechados
        aberta([(-19, -9), (-10, -2.4), (0, -.6), (10, -2.4), (19, -9), (13, 2.4), (5, 6.4), (-5, 6.4), (-13, 2.4)], [(-24, -14), (24, -14), (24, 12), (-24, 12)]); d.line(T((-16, -4), (-8, 1.4), (0, 2.8), (8, 1.4), (16, -4)), fill=(96, 66, 72), width=1.2); [d.line(T((x, -2.4 - abs(x) * .28), (x * .9, 5.6 - abs(x) * .36)), fill=(130, 104, 108), width=.9) for x in (-12, -9, -6, -3, 0, 3, 6, 9, 12)]
    elif boca == "muxoxo": d.line(T((-5, 2.2), (-2, -.8), (2, -.8), (5, 2.2)), fill=L, width=w); d.line(T((-2, 4.4), (2, 4.4)), fill=tom(PELE, .72), width=1.2)
    elif boca == "ofego": aberta([(-6, -3), (0, -4), (6, -3), (7, 2), (3, 6), (-3, 6), (-7, 2)], None, (0, 4.6, 5.6, 3)); d.line(T((-9, 3), (-11, 6)), fill=tom(PELE, .72), width=1)
    elif boca == "mordida": d.line(T((-8, -.6), (-3, .4), (3, .4), (8, -.6)), fill=L, width=w); d.polygon(T((-4, .6), (4, .6), (3.4, 3), (-3.4, 3)), fill=DENTE); d.line(T((-4.6, 4), (4.6, 4)), fill=L, width=1.2); d.line(T((0, .8), (0, 2.8)), fill=(160, 138, 140), width=.7)
    else: d.line(T((-7, 1), (-2, 1.4), (4, .2), (9, -4)), fill=L, width=w); d.line(T((8, -5), (10.5, -3)), fill=L, width=w * .7)   # canto
    q = np.array(im.resize((C, C), Image.BOX).convert("RGBA")); dif = np.abs(q[..., :3].astype(int) - np.array(PELE)).sum(2); q[..., 3] = np.where(dif > 12, 255, 0); return Image.fromarray(q)
F2 = (1, 1)
# (garota, garoto) quando o valor muda por corpo
OLHOS = {"neutro": dict(sob=((0, -.5), (1, -.8)), lid=(1, 2)), "meio": dict(lid=(8, 5)), "fechado": dict(fechado=F2), "feliz": dict(fechado=F2, feliz=True, sob=((2, -1), (2, -1))), "susto": dict(alto=4, iris=.26, sob=((4, -2), (4, -2))),
         "cansado": dict(lid=(9, 5.5), sob=((-1, -2), (-1, -2)), olheira=True), "esq": dict(olhar=(-5, 0), sob=((0, 0), (3, -1)), lid=(3, 3)), "dir": dict(olhar=(5, 0), sob=((3, -1), (0, 0)), lid=(3, 3)), "bravo": dict(lid=(6, 3.5), incl=4, sob=((-4, 5.5), (-4, 5.5))),
         "choro": dict(sob=((1, -5), (1, -5)), extra="choro", lid=(4, 3), incl=-3), "vergonha": dict(olhar=(4, 2), sob=((1, -4), (1, -4)), extra="vergonha", lid=(3, 2)), "piscadela": dict(fechado=(1, 0), feliz=True, sob=((-1, 1), (3, -1)), lid=(3, 2), olhar=(1, 0)),
         "safado": dict(lid=(7, 4.5), incl=3.5, olhar=(4, 0), sob=((-1, 2.5), (4, -1))), "louco": dict(louco=True, sob=((0, 1), (0, -2)), lid=(2, 2)), "nojo": dict(lid=(10, 6), incl=1.5, bolsa=True, sob=((-3, 2), (-2, 1))), "apertado": dict(fechado=F2, feliz=False, sob=((-3, 4), (-3, 4))),
         "coracao": dict(simb="coracao", sob=((3, -3), (3, -3)), extra="corado"), "partido": dict(simb="partido", sob=((1, -5), (1, -5)), lid=(3, 2), incl=-3, extra="choro"), "raio": dict(simb="raio", lid=(3, 2), incl=2, sob=((-2, 4), (-2, 4))), "espiral": dict(simb="espiral", alto=2, sob=((3, -4), (3, -4)), extra="suor"), "brilho": dict(simb="brilho", alto=1, sob=((4, -1), (4, -1))),
         "ponto": dict(vazio="ponto", alto=1, sob=((2, 0), (2, 0))), "branco": dict(vazio="branco", lid=(3, 2), sob=((3, -3), (3, -3))), "marejado": dict(extra="marejado", alto=1, sob=((2, -6), (2, -6))), "furia": dict(lid=(5, 3), incl=5, iris=.66, sob=((-5, 7), (-5, 7)), sombra=(206, 54, 58, .52)), "sombrio": dict(lid=(5, 3), incl=3, vazio="ponto", sob=((-4, 5), (-4, 5)), sombra=(16, 10, 18, .86)),
         "risada": dict(fechado=F2, feliz=True, sob=((3, -2), (3, -2)), extra="risada"), "suor": dict(lid=(3, 2), incl=-2, olhar=(-4, 1), sob=((1, -4), (3, -4)), extra="suor"), "desdem": dict(lid=(9, 5), olhar=(5, 1), sob=((-1, 1), (3, 0)), bolsa=True), "corado": dict(lid=(4, 2.5), olhar=(-4, 2), sob=((1, -4), (1, -4)), extra="corado"),
         "panico": dict(vazio="anel", alto=3, sob=((4, -5), (4, -5)), extra="panico", sombra=(112, 92, 170, .34)), "superior": dict(lid=(7, 4.5), olhar=(0, 3), sob=((4, 0), (4, 0)))}
assert tuple(OLHOS) == NO; BOCAS = NB
for q in ("garoto", "garota", *NOVOS):
    A = Image.new("RGB", (C * NF, C)); B = Image.new("RGBA", (C * NF, C))
    for i, k in enumerate(OLHOS.values()):
        k = dict(k); k["lid"] = k["lid"][not moca(q)] if "lid" in k else None; A.paste(olhos(q, **k), (C * i, 0))
    for i, k in enumerate(BOCAS): B.paste(bocas(q, k), (C * i, 0))
    A.save(os.path.join(D, q + "_olhos.png")); B.save(os.path.join(D, q + "_boca.png"))

# ---------- cabelo: 8 colunas de 16 px, um tom por mecha; topo da imagem = raiz ----------
def cabelo(quem, cor, luz, cor2=None, ponta=None):
    a = np.zeros((256, 256, 3), np.float32); y = np.arange(256)
    for c in range(8):
        k = a[:, c * 32:c * 32 + 32]; k[:] = np.array(cor2 if cor2 and c > 5 else cor) * (0.70 + 0.08 * c if not (cor2 and c > 5) else (.84, 1.0)[c - 6])
        if ponta:   # pontas coloridas, transição em degraus
            for x in range(0, 32, 4): t = int(rng.integers(176, 212)); k[t:, x:x + 4] = np.array(ponta) * (.62 + .07 * c); k[t - 14:t, x:x + 4] = (np.array(ponta) * .5 + np.array(cor) * .6) * .8
        k *= np.linspace(1.10, 0.74, 256)[:, None, None]
        for x in range(1, 31): k[:, x] *= 1 + rng.normal(0, .055)      # fios
        for x in rng.integers(2, 28, 4): k[:, x:x + 2] *= .80          # sulcos entre mechas
        for t0, f in ((int(rng.integers(62, 84)), 1.0), (int(rng.integers(150, 180)), .5)):   # brilho em faixa, borda em degraus
            for x in range(1, 31, 3): t = t0 + int(rng.integers(-10, 11)); h = int(rng.integers(12, 30)); k[t:t + h, x:x + 3] += np.array(luz) * f * (1.35 if c % 2 else .8)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(D, f"{quem}_cabelo.png"))
cabelo("garoto", (42, 44, 56), (20, 32, 54))   # preto azulado, combina com o fone
for n, c, l in (("castanho", (80, 51, 42), (34, 24, 18)), ("cinza", (150, 154, 170), (34, 36, 42)), ("azul", (48, 82, 140), (28, 48, 70)), ("loiro", (214, 176, 116), (30, 30, 28))): cabelo("cor_" + n, c, l)
cabelo("garota", (46, 43, 58), (26, 30, 46))
for q, p in NOVOS.items(): cabelo(q, *p["cab"], ponta=p["ponta"])

# ---------- roupas: 1 px = 3,3 mm em tudo; tecido em blocos + sombra pintada nas dobras ----------
def dobras(im, n, cor, claro):
    d = ImageDraw.Draw(im); w, h = im.size
    for _ in range(n):   # vincos: cunhas pontudas de um tom só
        x, y, l = int(rng.integers(0, w)), int(rng.integers(0, h)), int(rng.integers(12, 30)); s = int(rng.choice((-1, 1)))
        d.polygon([(x, y), (x + s * 5, y + l // 2), (x + s * 3, y + l)], fill=cor if rng.random() < .65 else claro)
    return im
FW, FH = 128, 180     # tronco: 1 lado
def tile(nome, cor, esc, cla, n=9, v=2.5): dobras(blocos(128, 128, cor, v), n, esc, cla).save(os.path.join(D, nome + ".png"))
def tronco(nome, cor, esc, cla, frente, costas=None, v=2.5):
    im = Image.new("RGB", (FW * 2, FH))
    for lado, fn in ((0, frente), (1, costas)):
        p = blocos(FW, FH, cor, v); d = ImageDraw.Draw(p)
        for s in (1, -1):   # vincos do sovaco e da cintura
            X = lambda x: 64 + s * x
            d.polygon([(X(44), 40), (X(33), 72), (X(46), 62)], fill=esc); d.polygon([(X(50), 112), (X(32), 124), (X(48), 130)], fill=esc); d.polygon([(X(40), 84), (X(28), 100), (X(38), 104)], fill=cla)
        if fn: fn(d, p)
        im.paste(p, (FW * lado, 0))
    im.save(os.path.join(D, nome + ".png"))
def sanfona(d, y0, y1, c1, c2):
    d.rectangle([0, y0, FW, y1], fill=c1)
    for x in range(0, FW, 4): d.line([(x, y0), (x, y1)], fill=c2)
def bolso(d, esc, cla): d.line([(36, 164), (45, 124), (83, 124), (92, 164)], fill=esc, width=2); d.line([(46, 127), (82, 127)], fill=cla)
def camisa(d, y0, y1, larg, gravata, g2, bico=64):
    """abertura em V com camisa branca, sombra das lapelas, dobras e gravata"""
    d.polygon([(64 - larg, y0), (64 + larg, y0), (bico + 2, y1), (bico - 2, y1)], fill=(232, 230, 228))
    for s in (1, -1):
        d.polygon([(64 + s * larg, y0), (64 + s * (larg - 7), y0), (64 + s * 4, y1 - 16), (64 + s * 2, y1)], fill=(188, 184, 192)); d.polygon([(64 + s * 14, y0 + 8), (64 + s * 17, y0 + 8), (64 + s * 10, y0 + 46), (64 + s * 9, y0 + 40)], fill=(204, 200, 206))
    d.polygon([(60, y0), (68, y0), (67, y0 + 9), (61, y0 + 9)], fill=g2); d.polygon([(61, y0 + 9), (67, y0 + 9), (69, y1 - 14), (64, y1 - 4), (59, y1 - 14)], fill=gravata)
    for y in range(y0 + 14, y1 - 16, 9): d.line([(60, y + 3), (68, y)], fill=g2)
AZ, AZ2 = (66, 138, 214), (146, 198, 240)
# --- garoto
PR, PRe, PRc = (50, 51, 62), (39, 40, 50), (62, 63, 76)
def f(d, p):
    for k, c in ((0, AZ), (4, AZ2)): d.line([(44 + i, 78 + k + round(3.2 * np.sin(i / 40 * np.pi * 4))) for i in range(0, 41, 2)], fill=c, width=3 if k == 0 else 1)
    bolso(d, (34, 34, 43), (70, 72, 86)); sanfona(d, 166, FH, (38, 39, 48), (56, 58, 70))
tronco("moletom", PR, PRe, PRc, f, lambda d, p: sanfona(d, 166, FH, (38, 39, 48), (56, 58, 70))); tile("manga", PR, PRe, PRc)
MA, MAe, MAc = (44, 54, 86), (32, 40, 66), (60, 72, 108)
def f(d, p):
    camisa(d, 0, 112, 30, (62, 118, 190), (40, 84, 146)); d.polygon([(64, 132), (56, 180), (72, 180)], fill=(52, 54, 64)); d.line([(64, 112), (64, 134)], fill=MAe, width=2)
    for s in (1, -1): x = 64 + s * 32; d.rectangle([x - 11, 134, x + 11, 141], fill=MAc, outline=MAe)
    d.ellipse([61, 117, 67, 123], fill=(96, 108, 140), outline=(24, 30, 50)); d.line([(0, 177), (128, 177)], fill=MAe, width=2)
tronco("blazer_t", MA, MAe, MAc, f, lambda d, p: (d.line([(64, 20), (64, 180)], fill=MAe, width=2), d.line([(0, 177), (128, 177)], fill=MAe, width=2))); tile("blazer", MA, MAe, MAc)
OL, OLe, OLc = (78, 88, 66), (58, 67, 50), (98, 108, 82)
def f(d, p):
    d.polygon([(36, 0), (92, 0), (76, 180), (52, 180)], fill=(38, 38, 46))
    for s in (1, -1): d.polygon([(64 + s * 28, 0), (64 + s * 33, 0), (64 + s * 17, 180), (64 + s * 12, 180)], fill=OLc); x = 64 + s * 34; d.rectangle([x - 11, 122, x + 11, 146], fill=OLc, outline=OLe); d.rectangle([x - 11, 122, x + 11, 128], fill=OL, outline=OLe)
    for y in (40, 66, 92): d.line([(50, y), (78, y + 5)], fill=(28, 28, 35))
tronco("parka_t", OL, OLe, OLc, f, lambda d, p: d.line([(20, 112), (108, 112)], fill=OLe, width=2), 4); tile("parka", OL, OLe, OLc, 16, 4)
tile("jeans", (76, 82, 98), (60, 65, 80), (92, 98, 114), 12); tile("social", (58, 60, 70), (44, 46, 55), (72, 75, 86), 8, 1.5)
# --- garota
RO, ROe, ROc = (226, 146, 162), (204, 120, 140), (238, 168, 180)
def f(d, p): d.line([(64, 0), (64, FH)], fill=(192, 108, 130), width=2); sanfona(d, 168, FH, (208, 124, 144), (190, 106, 128))
tronco("blusa", RO, ROe, ROc, f, lambda d, p: sanfona(d, 168, FH, (208, 124, 144), (190, 106, 128)), 3); tile("rosa", RO, ROe, ROc, v=3)
def trico(im, c1, c2):   # tricô: canaletas verticais
    a = np.asarray(im, np.float32).copy(); a[:, ::4] -= np.array(c1); a[:, 1::4] += np.array(c2); a[::6] -= 5; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
CR, CRe, CRc = (214, 188, 158), (190, 160, 130), (228, 206, 178)
def f(d, p):
    p.paste(trico(p, (36, 36, 34), (8, 8, 8))); camisa(d, 0, 92, 27, (190, 74, 98), (140, 44, 70)); d.rectangle([60, 92, 68, 180], fill=CRe)
    for y in (100, 124, 148): d.ellipse([61, y, 67, y + 6], fill=(120, 80, 60), outline=(84, 54, 42))
    sanfona(d, 170, FH, CRe, (166, 138, 110))
tronco("cardiga_t", CR, CRe, CRc, f, lambda d, p: (p.paste(trico(p, (36, 36, 34), (8, 8, 8))), sanfona(d, 170, FH, CRe, (166, 138, 110)))); trico(dobras(blocos(128, 128, CR, 2.5), 6, CRe, CRc), (36, 36, 34), (8, 8, 8)).save(os.path.join(D, "cardiga.png"))
BR, BRe, BRc = (236, 230, 226), (206, 196, 202), (246, 242, 238); JD, JDe, JDc = (92, 122, 172), (68, 94, 140), (124, 152, 198)
def alcas(d, costas=False):
    d.rectangle([0, 122, FW, FH], fill=JD)
    for s in (1, -1): d.polygon([(64 + s * 24, 0), (64 + s * 35, 0), (64 + s * (26 if not costas else 14), 126), (64 + s * (15 if not costas else 3), 126)], fill=JD, outline=JDe)
def f(d, p):
    alcas(d); d.polygon([(40, 62), (88, 62), (92, 126), (36, 126)], fill=JD, outline=JDe); d.line([(41, 65), (87, 65)], fill=JDc, width=2); d.rectangle([50, 82, 78, 106], fill=JDc, outline=JDe); d.line([(50, 87), (78, 87)], fill=JDe)
    for s in (1, -1): x = 64 + s * 24; d.rectangle([x - 5, 56, x + 5, 66], fill=(226, 184, 92), outline=(168, 128, 52)); d.rectangle([x - 2, 59, x + 2, 63], fill=JDe)
    d.line([(0, 124), (128, 124)], fill=JDe, width=2)
tronco("jardineira_t", BR, BRe, BRc, f, lambda d, p: alcas(d, True)); tile("branca", BR, BRe, BRc); tile("jeans_claro", JD, JDe, JDc, 12)
LI, LIe, LIc = (176, 154, 214), (150, 126, 192), (196, 178, 228)
def f(d, p):
    for k in range(5): d.ellipse([64 + 9 * np.cos(k * 1.2566 - 1.57) - 5, 78 + 9 * np.sin(k * 1.2566 - 1.57) - 5, 64 + 9 * np.cos(k * 1.2566 - 1.57) + 5, 78 + 9 * np.sin(k * 1.2566 - 1.57) + 5], fill=(244, 236, 244))
    d.ellipse([59, 73, 69, 83], fill=(240, 200, 110)); bolso(d, LIe, LIc); sanfona(d, 166, FH, LIe, LI)
tronco("lilas_t", LI, LIe, LIc, f, lambda d, p: sanfona(d, 166, FH, LIe, LI)); tile("lilas", LI, LIe, LIc)
tile("marinho", (50, 58, 92), (38, 45, 74), (64, 72, 108), 12, 3)
im = blocos(128, 128, (44, 48, 74), 2); d = ImageDraw.Draw(im)   # saia xadrez
for y in (24, 56, 88, 120): d.rectangle([0, y, 128, y + 7], fill=(64, 70, 104)); d.line([(0, y + 10), (128, y + 10)], fill=(196, 128, 148))
im.save(os.path.join(D, "xadrez.png"))
trico(blocos(64, 64, (236, 228, 224), 2), (34, 34, 30), (6, 6, 6)).save(os.path.join(D, "meiao.png"))
for n, c, v in (("branco", (232, 230, 226), 3), ("azul", (58, 124, 204), 4), ("pele", PELE, 1), ("escuro", (36, 37, 46), 2), ("barra", (104, 116, 156), 3), ("couro", (112, 62, 44), 4), ("pelucia", (120, 92, 72), 9), ("preto", (40, 38, 44), 2)): blocos(64, 64, c, v).save(os.path.join(D, n + ".png"))

# --- roupas da segunda leva
DE, DEe, DEc = (92, 118, 158), (70, 94, 132), (122, 148, 186)
def f(d, p):   # jaqueta jeans aberta sobre camiseta branca
    d.polygon([(40, 0), (88, 0), (78, 180), (50, 180)], fill=(234, 232, 228)); d.polygon([(40, 0), (45, 0), (54, 180), (50, 180)], fill=(200, 196, 200)); d.polygon([(88, 0), (83, 0), (74, 180), (78, 180)], fill=(200, 196, 200))
    d.rectangle([44, 66, 84, 76], fill=(66, 138, 214)); d.rectangle([46, 80, 83, 83], fill=(146, 198, 240))
    for s in (1, -1):
        X = lambda x: 64 + s * x
        d.line([(X(24), 0), (X(14), 180)], fill=DEc, width=3); x = X(38); d.rectangle([x - 9, 58, x + 9, 78], fill=DE, outline=DEe); d.polygon([(x - 9, 58), (x + 9, 58), (x, 66)], fill=DEc, outline=DEe); d.line([(X(36), 84), (X(28), 164)], fill=(206, 168, 110))
    d.rectangle([0, 166, 49, 180], fill=DEe); d.rectangle([79, 166, 128, 180], fill=DEe)
def c(d, p): d.line([(10, 44), (118, 44)], fill=(206, 168, 110)); d.line([(40, 44), (46, 166)], fill=(206, 168, 110)); d.line([(88, 44), (82, 166)], fill=(206, 168, 110)); d.rectangle([0, 166, 128, 180], fill=DEe)
tronco("jaqueta_t", DE, DEe, DEc, f, c, 5); tile("denim", DE, DEe, DEc, 12, 5)
def f(d, p):   # camiseta listrada
    for y in range(20, 176, 18): d.rectangle([0, y, 128, y + 6], fill=(62, 92, 150))
tronco("listrada_t", (238, 234, 226), (208, 202, 202), (248, 246, 240), f, f); im = blocos(128, 128, (238, 234, 226), 2.5); f(ImageDraw.Draw(im), im); im.save(os.path.join(D, "listrada.png")); tile("bege", (190, 166, 128), (164, 140, 104), (208, 186, 150), 8)
CE, CEe, CEc = (134, 184, 214), (108, 158, 192), (164, 206, 230)
def flores(im, n):
    d = ImageDraw.Draw(im); w, h = im.size
    for _ in range(n):
        x, y = int(rng.integers(4, w - 6)), int(rng.integers(4, h - 6))
        for u, v in ((-2, 0), (2, 0), (0, -2), (0, 2)): d.rectangle([x + u, y + v, x + u + 1, y + v + 1], fill=(252, 246, 240))
        d.rectangle([x, y, x + 1, y + 1], fill=(246, 200, 96))
def f(d, p): flores(p, 26); d.rectangle([0, 128, 128, 138], fill=(248, 244, 238)); d.line([(64, 0), (64, 128)], fill=CEe)
tronco("vestido_t", CE, CEe, CEc, f, f); im = dobras(blocos(128, 128, CE, 2.5), 6, CEe, CEc); flores(im, 30); im.save(os.path.join(D, "floral.png"))
CA, CAe, CAc = (232, 214, 190), (206, 184, 158), (244, 230, 210)
def f(d, p):   # casaco com fechos de madeira
    d.line([(64, 0), (64, 180)], fill=CAe, width=3)
    for y in (52, 84, 116): d.line([(50, y), (78, y)], fill=(120, 80, 58), width=2); d.rectangle([58, y - 3, 70, y + 3], fill=(150, 98, 66), outline=(104, 66, 46))
    for s in (1, -1): x = 64 + s * 32; d.rectangle([x - 12, 126, x + 12, 152], fill=CAc, outline=CAe); d.rectangle([x - 12, 126, x + 12, 132], fill=CA, outline=CAe)
tronco("casaco_t", CA, CAe, CAc, f, lambda d, p: d.line([(24, 110), (104, 110)], fill=CAe, width=3), 4); tile("casaco", CA, CAe, CAc, 12, 4)
im = trico(blocos(128, 128, (206, 74, 92), 3), (40, 26, 28), (8, 8, 8)); im.save(os.path.join(D, "cachecol.png"))

# --- elenco novo: malha preta com estampa própria (nenhuma marca real)
MP, MPe, MPc = (50, 47, 56), (37, 35, 43), (64, 61, 72); CL = (226, 218, 208); CX, CY = 64, 80
def estrela(d, cx, cy, r, cor): d.polygon([(cx + (r if k % 2 == 0 else r * .42) * np.sin(k * np.pi / 5), cy - (r if k % 2 == 0 else r * .42) * np.cos(k * np.pi / 5)) for k in range(10)], fill=cor)
def caveira(d, cx, cy, e, cor=CL):
    d.ellipse([cx - 12 * e, cy - 12 * e, cx + 12 * e, cy + 8 * e], fill=cor); d.rectangle([cx - 7 * e, cy + 4 * e, cx + 7 * e, cy + 13 * e], fill=cor)
    for s in (-1, 1): d.ellipse([cx + s * 5 * e - 3.4 * e, cy - 4 * e, cx + s * 5 * e + 3.4 * e, cy + 3 * e], fill=MPe); d.line([(cx + s * 2.4 * e, cy + 8 * e), (cx + s * 2.4 * e, cy + 13 * e)], fill=MPe)
    d.polygon([(cx, cy + 3 * e), (cx - 2 * e, cy + 6 * e), (cx + 2 * e, cy + 6 * e)], fill=MPe)
def e_emblema(d, p): estrela(d, CX, CY + 12, 20, (176, 54, 62)); caveira(d, CX, CY + 11, .6); d.line([(CX, CY - 34), (CX, CY - 14)], fill=CL, width=2); d.line([(CX - 7, CY - 27), (CX + 7, CY - 27)], fill=CL, width=2); [d.line([(CX + x, CY - 18), (CX + x, CY - 11)], fill=CL, width=2) for x in range(-24, 25, 6) if x]
def e_raio(d, p): d.polygon([(CX + x * 1.5, CY + y * 1.5) for x, y in ((6, -15), (-8, 2), (-1, 2), (-6, 15), (8, -3), (1, -3))], fill=(236, 202, 116)); [d.rectangle([CX + x, CY + y, CX + x + 3, CY + y + 3], fill=CL) for x, y in ((-24, -14), (19, 12), (20, -18), (-22, 14))]   # raio amarelo com faíscas
def e_caveira(d, p): caveira(d, CX, CY, 1.3)
def e_estrela(d, p): estrela(d, CX, CY, 21, (168, 158, 156))
def e_chama(d, p):
    for x, h, w in ((-16, 26, 8), (-6, 42, 9), (6, 34, 9), (16, 22, 7)): d.polygon([(CX + x - w, CY + 18), (CX + x - w * .7, CY + 2), (CX + x + 2, CY + 18 - h), (CX + x + w * .6, CY + 4), (CX + x + w, CY + 18)], fill=(164, 42, 44)); d.polygon([(CX + x - w * .4, CY + 18), (CX + x, CY + 18 - h * .45), (CX + x + w * .4, CY + 18)], fill=(212, 92, 62))
    d.polygon([(CX - 23, CY + 17), (CX + 23, CY + 17), (CX, CY + 30)], fill=(164, 42, 44))
def e_foto(d, p, tom=(1, 1, 1.05)):
    for y in range(0, 46, 4):
        for x in range(0, 40, 4): v = int(rng.integers(58, 160)); d.rectangle([CX - 20 + x, CY - 22 + y, CX - 17 + x, CY - 19 + y], fill=tuple(min(255, int(v * t)) for t in tom))
def e_gato(d, p):
    c = (150, 138, 146); d.ellipse([CX - 16, CY - 10, CX + 16, CY + 15], fill=c)
    for s in (-1, 1): d.polygon([(CX + s * 15, CY - 20), (CX + s * 15, CY), (CX + s * 3, CY - 8)], fill=c); d.rectangle([CX + s * 7 - 1, CY - 1, CX + s * 7 + 1, CY + 3], fill=(52, 46, 54)); d.line([(CX + s * 11, CY + 6), (CX + s * 21, CY + 4)], fill=(96, 86, 94))
    d.polygon([(CX - 2, CY + 5), (CX + 2, CY + 5), (CX, CY + 8)], fill=(214, 122, 134))
def barra_(d, p=None): sanfona(d, 168, FH, MPe, MPc)
for n, f in (("emblema", e_emblema), ("raio", e_raio), ("caveira", e_caveira), ("estrela", e_estrela), ("chama", e_chama), ("foto", e_foto), ("foto2", lambda d, p: e_foto(d, p, (1.1, .95, .9)))): tronco("t_" + n, MP, MPe, MPc, f)
tile("malha", MP, MPe, MPc, v=2); im = blocos(64, 64, CL, 2.5); d = ImageDraw.Draw(im); [d.rectangle([0, y, 64, y + 7], fill=MP) for y in range(0, 64, 16)]; im.save(os.path.join(D, "listras.png"))
def f(d, p): camisa(d, 0, 104, 28, (44, 42, 52), (28, 26, 34)); d.polygon([(64, 130), (56, 180), (72, 180)], fill=(40, 38, 46)); d.ellipse([61, 110, 67, 116], fill=(96, 92, 104)); [d.rectangle([64 + s * 32 - 11, 134, 64 + s * 32 + 11, 140], fill=MPc, outline=MPe) for s in (1, -1)]
tronco("t_terno", MP, MPe, MPc, f)
def aberto(cor, som, l0=26, l1=16):
    def f(d, p): d.polygon([(64 - l0, 0), (64 + l0, 0), (64 + l1, 180), (64 - l1, 180)], fill=cor); [d.polygon([(64 + s * l0, 0), (64 + s * (l0 - 6), 0), (64 + s * (l1 - 5), 180), (64 + s * l1, 180)], fill=som) for s in (1, -1)]
    return f
tronco("t_aberta", MP, MPe, MPc, aberto((232, 226, 222), (196, 188, 196), 32, 24)); tronco("t_jaqueta", MP, MPe, MPc, aberto((176, 170, 168), (142, 136, 142)))
def f(d, p): d.polygon([(48, 0), (80, 0), (64, 40)], fill=CL); d.polygon([(60, 4), (68, 4), (70, 34), (64, 42), (58, 34)], fill=(36, 34, 42)); barra_(d)
tronco("t_gravata", MP, MPe, MPc, f, lambda d, p: barra_(d))
def f(d, p): d.line([(64, 0), (64, 180)], fill=MPe, width=3); [d.line([(71, y), (71, y + 6)], fill=(150, 144, 150), width=2) for y in range(30, 170, 26)]
tronco("t_casaco", MP, MPe, MPc, f)
def f(d, p): d.line([(64, 0), (64, 180)], fill=MPe, width=2); [d.ellipse([64 + s * 13 - 4, y, 64 + s * 13 + 4, y + 8], fill=(208, 170, 96), outline=(136, 100, 48)) for y in (46, 80, 114) for s in (1, -1)]
tronco("t_botoes", MP, MPe, MPc, f)
tronco("t_capuz", MP, MPe, MPc, lambda d, p: (estrela(d, CX, CY + 4, 17, (176, 160, 146)), bolso(d, MPe, MPc), barra_(d)), lambda d, p: barra_(d))
tronco("t_quadrado", MP, MPe, MPc, lambda d, p: (d.rectangle([34, 0, 94, 36], fill=PELE), d.line([(34, 37), (94, 37)], fill=MPc, width=2), estrela(d, CX, CY + 2, 14, (190, 172, 190))), lambda d, p: d.rectangle([34, 0, 94, 14], fill=PELE))
tronco("t_painel", BR, BRe, BRc, lambda d, p: (d.rectangle([26, 14, 102, 180], fill=MP), d.line([(64, 14), (64, 180)], fill=MPe, width=2), d.line([(40, 30), (88, 30)], fill=MPc)), lambda d, p: d.rectangle([26, 14, 102, 180], fill=MP))
BG, BGe, BGc = (206, 184, 156), (180, 156, 128), (222, 202, 176)
def f(d, p): p.paste(trico(p, (22, 22, 22), (6, 6, 6))); d.rectangle([78, 62, 94, 80], fill=(92, 74, 64)); sanfona(d, 168, FH, BGe, BG)
tronco("t_bege", BG, BGe, BGc, f, lambda d, p: (p.paste(trico(p, (22, 22, 22), (6, 6, 6))), sanfona(d, 168, FH, BGe, BG))); trico(dobras(blocos(128, 128, BG, 2.5), 6, BGe, BGc), (22, 22, 22), (6, 6, 6)).save(os.path.join(D, "sueter.png"))
CM, CMe, CMc = (238, 230, 222), (208, 198, 200), (248, 243, 238); tronco("t_gato", CM, CMe, CMc, lambda d, p: (e_gato(d, p), sanfona(d, 168, FH, CMe, CM)), lambda d, p: sanfona(d, 168, FH, CMe, CM)); tile("creme", CM, CMe, CMc)
JD, JDe, JDc = (98, 100, 114), (74, 76, 90), (126, 128, 142); tile("cinza", JD, JDe, JDc, 12)
def f(d, p):
    alcas(d); d.polygon([(38, 58), (90, 58), (94, 126), (34, 126)], fill=JD, outline=JDe); d.rectangle([48, 78, 80, 104], fill=JDc, outline=JDe); d.line([(48, 84), (80, 84)], fill=JDe); d.line([(0, 124), (128, 124)], fill=JDe, width=2)
    for s in (1, -1): x = 64 + s * 24; d.rectangle([x - 5, 52, x + 5, 62], fill=(196, 188, 176), outline=(120, 112, 108))
tronco("t_jardineira", BR, BRe, BRc, f, lambda d, p: alcas(d, True))
for n, c in (("metal", (196, 194, 200)), ("verde", (58, 128, 96)), ("roxo", (112, 84, 158)), ("vermelho", (176, 54, 62)), ("rosinha", (240, 170, 184))): blocos(32, 32, c, 3).save(os.path.join(D, n + ".png"))

# --- segunda leva
def xad(nome, base, esc, cla, linha):   # xadrez de flanela
    im = blocos(128, 128, base, 3); a = np.asarray(im, np.float32).copy()
    for k in range(0, 128, 32): a[k:k + 14] = a[k:k + 14] * .5 + np.array(esc) * .5; a[:, k:k + 14] = a[:, k:k + 14] * .5 + np.array(esc) * .5; a[k + 22:k + 24] = cla; a[:, k + 22:k + 24] = a[:, k + 22:k + 24] * .4 + np.array(cla) * .6
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im.save(os.path.join(D, nome + ".png")); return im
xad("xadrez_v", (150, 48, 58), (46, 26, 34), (190, 84, 88), None); FL = xad("flanela", (74, 82, 72), (30, 34, 34), (112, 120, 104), None)
im = blocos(64, 64, (196, 160, 142), 2); d = ImageDraw.Draw(im)
for k in range(-64, 64, 6): d.line([(k, 0), (k + 64, 64)], fill=(42, 36, 44)); d.line([(k + 64, 0), (k, 64)], fill=(42, 36, 44))
im.save(os.path.join(D, "rede.png")); RD = im
def f(d, p): p.paste(RD.resize((64, 64)), (0, 0)); p.paste(RD.resize((64, 64)), (64, 0)); d.polygon([(0, 40), (28, 34), (64, 48), (100, 34), (128, 40), (128, 180), (0, 180)], fill=MP); [d.line([(x, 60), (x + 4, 170)], fill=MPe, width=2) for x in (34, 64, 92)]; [d.line([(56, y), (72, y + 8)], fill=(150, 146, 156)) or d.line([(72, y), (56, y + 8)], fill=(150, 146, 156)) for y in range(60, 150, 14)]
tronco("t_renda", MP, MPe, MPc, f); tronco("t_lisa", MP, MPe, MPc, lambda d, p: d.line([(0, 172), (128, 172)], fill=MPe, width=2))
VC, VCe, VCc = (182, 52, 68), (140, 34, 52), (208, 80, 92); tile("vinho_c", VC, VCe, VCc, 12); tile("vinho", (96, 40, 46), (72, 28, 36), (118, 54, 58)); tronco("t_vinho", (96, 40, 46), (72, 28, 36), (118, 54, 58), None)
def f(d, p):
    aberto((236, 234, 232), (200, 198, 206), 27, 17)(d, p)
    for s in (1, -1): X = lambda x: 64 + s * x; d.polygon([(X(28), 0), (X(64), 0), (X(64), 58), (X(25), 46)], fill=MP); d.line([(X(27), 0), (X(17), 180)], fill=(150, 146, 156), width=2); d.line([(X(40), 118), (X(34), 146)], fill=MP, width=5)
    d.rectangle([0, 166, 46, 180], fill=VCe); d.rectangle([82, 166, 128, 180], fill=VCe)
tronco("t_college", VC, VCe, VCc, f, lambda d, p: (d.rectangle([0, 0, 128, 50], fill=MP), d.rectangle([0, 166, 128, 180], fill=VCe)))
def f(d, p):   # parka com forro cinza e alamares
    aberto((92, 92, 102), (66, 66, 76), 30, 20)(d, p)
    for s in (1, -1): x = 64 + s * 40; d.polygon([(x - 13, 116), (x + 13, 116), (x + 13, 128), (x, 134), (x - 13, 128)], fill=OLc, outline=OLe); d.ellipse([x - 3, 122, x + 3, 128], fill=(222, 206, 170)); [d.ellipse([64 + s * 32 - 4, y, 64 + s * 32 + 4, y + 8], fill=(222, 206, 170), outline=(120, 104, 78)) for y in (44, 72, 100)]
tronco("t_parka2", OL, OLe, OLc, f, lambda d, p: d.line([(20, 100), (108, 100)], fill=OLe, width=3), 4)
CV, CVe, CVc = (112, 46, 40), (70, 28, 30), (164, 82, 60); im = blocos(64, 64, (214, 196, 162), 11, (4, 2)); im.save(os.path.join(D, "pelo_claro.png")); tile("couro_v", CV, CVe, CVc, 14, 4)
def f(d, p):
    aberto((62, 54, 64), (46, 40, 50), 24, 20)(d, p)
    for s in (1, -1): X = lambda x: 64 + s * x; d.polygon([(X(24), 0), (X(38), 0), (X(30), 180), (X(20), 180)], fill=(214, 196, 162)); [d.rectangle([min(X(26), X(30)), y, max(X(26), X(30)), y + 3], fill=(186, 164, 128)) for y in range(4, 176, 9)]; d.line([(X(50), 100), (X(40), 128)], fill=CVe, width=4)
    d.line([(64, 10), (64, 44)], fill=(40, 34, 44), width=2)
tronco("t_aviador", CV, CVe, CVc, f, lambda d, p: d.line([(16, 40), (112, 40)], fill=CVe, width=3), 4)
def f(d, p):
    p.paste(FL, (0, 0)); p.paste(FL.crop((0, 0, 128, 52)), (0, 128)); d.polygon([(34, 0), (94, 0), (86, 180), (42, 180)], fill=(42, 40, 48)); d.polygon([(46, 0), (82, 0), (76, 26), (52, 26)], fill=PELE); [d.line([(x, 30), (x, 120)], fill=(34, 32, 40)) for x in range(46, 86, 6)]; d.rectangle([41, 122, 87, 130], fill=(96, 66, 50)); d.rectangle([58, 121, 70, 131], outline=(190, 184, 176), width=2)
tronco("t_flanela", (74, 82, 72), (40, 46, 42), (100, 108, 94), f, lambda d, p: (p.paste(FL, (0, 0)), p.paste(FL.crop((0, 0, 128, 52)), (0, 128))))
tile("lona", (96, 104, 68), (72, 80, 50), (118, 126, 88), 10, 4); tile("mochila_c", (118, 90, 66), (90, 66, 48), (142, 112, 84), 10, 4); tile("placa", (74, 72, 78), (52, 50, 56), (104, 100, 104), 12, 6)
blocos(64, 64, (120, 72, 44), 7).save(os.path.join(D, "madeira.png")); blocos(32, 32, (255, 74, 40), 4).save(os.path.join(D, "brasa.png")); blocos(32, 32, (150, 190, 226), 6).save(os.path.join(D, "tela.png"))

def f(d, p):   # tricô trançado
    p.paste(trico(p, (18, 18, 18), (5, 5, 5)))
    for x in (30, 64, 98):
        for y in range(24, 164, 16): d.line([(x - 6, y), (x + 6, y + 8), (x - 6, y + 16)], fill=BGe, width=2); d.line([(x + 6, y), (x - 6, y + 8), (x + 6, y + 16)], fill=BGc, width=2)
    sanfona(d, 168, FH, BGe, BG)
tronco("t_tricot", BG, BGe, BGc, f, f); xad("xadrez_c", (96, 96, 116), (54, 54, 72), (132, 132, 152), None)
im = blocos(256, 64, (212, 188, 154), 4); d = ImageDraw.Draw(im)   # venda: u = volta da cabeça (0,75 = frente), manchas onde ficam os olhos
for cx in (177, 207):
    d.polygon([(cx + 9 * np.cos(t) * rng.uniform(.7, 1.2), 42 + 9 * np.sin(t) * rng.uniform(.7, 1.2)) for t in np.linspace(0, 6.28, 13)], fill=(200, 158, 130))
    for _ in range(16): x, y = cx + rng.normal(0, 4.5), 44 + rng.normal(0, 6); d.rectangle([x, y, x + int(rng.integers(1, 3)), y + int(rng.integers(1, 4))], fill=(164, 74, 68) if rng.random() < .7 else (140, 50, 52))
for y0, y1 in ((9, 14), (22, 19), (34, 38), (49, 45)): d.line([(0, y0), (150, y0), (192, (y0 + y1) // 2), (256, y1)], fill=(164, 136, 106), width=1); d.line([(0, y0 + 1), (150, y0 + 1), (192, (y0 + y1) // 2 + 1), (256, y1 + 1)], fill=(230, 210, 180), width=1)
im.save(os.path.join(D, "venda.png")); blocos(32, 32, (150, 54, 66), 4).save(os.path.join(D, "aro.png")); blocos(32, 32, (236, 236, 234), 2).save(os.path.join(D, "bengala.png")); blocos(32, 32, (52, 58, 72), 3).save(os.path.join(D, "guarda.png")); blocos(32, 32, (190, 206, 222), 3).save(os.path.join(D, "gota.png"))

# ---------- cenário do teste: calçada à beira do rio no fim da tarde ----------
im = blocos(128, 128, (150, 128, 122), 4); d = ImageDraw.Draw(im)
for k in range(0, 128, 32): d.line([(0, k), (128, k)], fill=(122, 102, 102), width=1); d.line([(k, 0), (k, 128)], fill=(122, 102, 102), width=1)
im.save(os.path.join(D, "calcada.png"))
y = np.linspace(0, 1, 256)[:, None]; ct = np.array([(98, 104, 168), (176, 128, 176), (244, 158, 140), (255, 200, 138), (255, 222, 168)], np.float32); a = np.stack([np.interp(y[:, 0], np.linspace(0, 1, 5), ct[:, i]) for i in range(3)], 1)[:, None].repeat(256, 1)
im = Image.fromarray((a // 6 * 6).astype(np.uint8)); d = ImageDraw.Draw(im)
for cx, cy, w in ((50, 90, 34), (170, 60, 44), (225, 120, 26), (100, 135, 30), (20, 40, 28)):
    for k in range(5): d.ellipse([cx + (k - 2) * w * .3 - w * .28, cy - (2 - abs(k - 2)) * 4 - 5, cx + (k - 2) * w * .3 + w * .28, cy + 6], fill=(255, 214, 200) if k % 2 else (250, 198, 192))
    d.rectangle([cx - w, cy + 3, cx + w, cy + 8], fill=tuple(int(v) for v in np.asarray(im)[cy + 9, 2]))
d.ellipse([84, 150, 112, 178], fill=(255, 246, 214)); im.save(os.path.join(D, "ceu.png"))
im = blocos(128, 32, (120, 122, 166), 5); d = ImageDraw.Draw(im)
for _ in range(60): x, y = int(rng.integers(0, 120)), int(rng.integers(0, 32)); d.line([(x, y), (x + int(rng.integers(3, 12)), y)], fill=(255, 206, 160) if rng.random() < .5 else (92, 96, 144))
im.save(os.path.join(D, "rio.png"))
im = blocos(64, 64, (116, 98, 132), 3); d = ImageDraw.Draw(im)
for x in range(4, 64, 10):
    for y in range(4, 64, 9): d.rectangle([x, y, x + 4, y + 4], fill=(255, 214, 142) if rng.random() < .35 else (86, 74, 108))
im.save(os.path.join(D, "predio.png")); blocos(64, 64, (92, 84, 110), 3).save(os.path.join(D, "ferro.png"))

# ---------- mais céus e cenários ----------
def ceu(nome, cores, nuvem=None, astro=None, estrelas=0):
    ct = np.array(cores, np.float32); a = np.stack([np.interp(np.linspace(0, 1, 256), np.linspace(0, 1, len(cores)), ct[:, i]) for i in range(3)], 1)[:, None].repeat(256, 1); im = Image.fromarray((a // 5 * 5).astype(np.uint8)); d = ImageDraw.Draw(im)
    for _ in range(estrelas): x, y = rng.integers(0, 256, 2); d.point([(int(x), int(y * .7))], fill=(230, 230, 255))
    if astro: d.ellipse(astro[0], fill=astro[1])
    if nuvem:
        for cx, cy, w in ((40, 120, 34), (150, 96, 44), (222, 142, 28), (96, 160, 24), (196, 60, 30)):
            for k in range(5): d.ellipse([cx + (k - 2) * w * .3 - w * .28, cy - (2 - abs(k - 2)) * 4 - 5, cx + (k - 2) * w * .3 + w * .28, cy + 4], fill=nuvem)
    im.save(os.path.join(D, nome + ".png"))
ceu("ceu_dia", [(70, 136, 208), (112, 172, 226), (166, 208, 238), (212, 232, 242)], (246, 250, 252)); ceu("ceu_noite", [(16, 18, 44), (26, 30, 66), (48, 46, 92), (84, 66, 112)], None, ([80, 110, 104, 134], (244, 240, 214)), 160); ceu("ceu_neve", [(150, 160, 180), (176, 184, 200), (204, 210, 220), (226, 230, 236)])
im = blocos(64, 64, (196, 176, 152), 4); d = ImageDraw.Draw(im)
for y in range(0, 64, 8): d.line([(0, y), (64, y)], fill=(176, 156, 134))
for x in (8, 38): d.rectangle([x, 14, x + 17, 38], fill=(92, 122, 146), outline=(238, 232, 220)); d.line([(x + 8, 14), (x + 8, 38)], fill=(238, 232, 220)); d.polygon([(x + 2, 34), (x + 7, 16), (x + 7, 34)], fill=(140, 170, 190))
im.save(os.path.join(D, "casa.png"))
im = blocos(64, 64, (150, 142, 136), 6); d = ImageDraw.Draw(im)
for j, y in enumerate(range(0, 64, 11)):
    d.line([(0, y), (64, y)], fill=(112, 104, 102))
    for x in range((j % 2) * 11, 64, 22): d.line([(x, y), (x, y + 11)], fill=(112, 104, 102))
im.save(os.path.join(D, "muro.png")); blocos(32, 32, (94, 142, 74), 14, (4, 2)).save(os.path.join(D, "folha.png")); blocos(32, 32, (104, 78, 62), 7).save(os.path.join(D, "tronco.png")); blocos(64, 64, (158, 78, 66), 7).save(os.path.join(D, "telha.png")); blocos(128, 128, (226, 232, 242), 3).save(os.path.join(D, "neve.png"))
im = blocos(64, 64, (132, 156, 150), 3); d = ImageDraw.Draw(im)
for x in (0, 32): d.rectangle([x, 0, x + 31, 63], outline=(92, 114, 112)); [d.line([(x + 9, y), (x + 22, y)], fill=(92, 114, 112), width=1) for y in (8, 12, 16)]; d.rectangle([x + 24, 32, x + 26, 38], fill=(208, 204, 190))
im.save(os.path.join(D, "armario.png"))
im = blocos(64, 64, (224, 206, 178), 3); d = ImageDraw.Draw(im); d.rectangle([0, 42, 64, 64], fill=(176, 142, 108)); d.rectangle([10, 6, 54, 36], fill=(255, 238, 200), outline=(150, 112, 82)); d.line([(32, 6), (32, 36)], fill=(150, 112, 82), width=2); d.line([(10, 21), (54, 21)], fill=(150, 112, 82)); im.save(os.path.join(D, "janela.png"))
im = blocos(64, 64, (190, 162, 128), 4); d = ImageDraw.Draw(im); [d.line([(0, k), (64, k)], fill=(164, 136, 106)) or d.line([(k, 0), (k, 64)], fill=(164, 136, 106)) for k in range(0, 64, 16)]; im.save(os.path.join(D, "piso.png")); blocos(64, 64, (232, 226, 214), 3).save(os.path.join(D, "parede.png"))
ceu("ceu_chuva", [(74, 84, 98), (98, 108, 120), (122, 132, 140), (142, 150, 156)])

# ---------- terceira leva (no fim, para não mudar o sorteio das texturas de cima) ----------
tile("manto", (142, 130, 104), (106, 94, 74), (164, 152, 124), 16, 6); tile("cargo", (88, 76, 66), (62, 53, 46), (112, 98, 84), 12, 4); tile("marrom", (84, 62, 52), (62, 45, 38), (104, 80, 66), 10, 4); tile("meia_calca", (64, 52, 50), (54, 43, 42), (78, 64, 60), 5, 2)
im = blocos(64, 64, (216, 204, 184), 4); d = ImageDraw.Draw(im); [d.line([(0, y), (64, y + 6)], fill=(166, 150, 130)) for y in range(-6, 64, 9)]; im.save(os.path.join(D, "atadura.png"))
def correia(d, p):
    d.polygon([(20, 0), (34, 0), (112, 150), (98, 150)], fill=(96, 70, 52)); d.line([(27, 0), (105, 150)], fill=(126, 96, 72)); d.rectangle([54, 58, 72, 74], outline=(190, 182, 170), width=2)
tronco("t_correia", MP, MPe, MPc, correia, lambda d, p: d.polygon([(108, 0), (94, 0), (16, 150), (30, 150)], fill=(96, 70, 52))); tronco("t_branca", BR, BRe, BRc, None)
CH, CHe, CHc = (76, 69, 82), (56, 51, 62), (94, 87, 102); tile("chumbo", CH, CHe, CHc)
def f(d, p):
    aberto((180, 178, 186), (146, 144, 154), 26, 22)(d, p); [d.line([(64 + s * 27, 0), (64 + s * 23, 180)], fill=(150, 146, 156)) for s in (1, -1)]; [d.line([(64 + s * 30, 158), (64 + s * 50, 120)], fill=CHe, width=3) for s in (1, -1)]
tronco("t_ziper", CH, CHe, CHc, f)
VD, VDe, VDc = (66, 94, 70), (46, 68, 50), (86, 116, 88); trico(dobras(blocos(128, 128, VD, 3), 8, VDe, VDc), (12, 14, 12), (4, 4, 4)).save(os.path.join(D, "verde_t.png"))
def ombros(alcas_):   # colo de fora com alças
    def f(d, p):
        d.rectangle([0, 0, 128, 37], fill=PELE); [d.line([(64 + s * 25, 0), (64 + s * 32, 37)], fill=(36, 34, 42), width=5) for s in (1, -1)]
        if alcas_: d.line([(40, 14), (56, 19)], fill=(214, 160, 136)); d.line([(88, 14), (72, 19)], fill=(214, 160, 136))
        d.rectangle([0, 37, 128, 47], fill=VDe); [d.line([(x, 37), (x, 47)], fill=VD) for x in range(0, 128, 4)]; sanfona(d, 168, FH, VDe, VD)
    return f
tronco("t_ombro", VD, VDe, VDc, ombros(1), ombros(0))
PK, PKe, PKc = (112, 104, 146), (84, 78, 114), (138, 130, 172); tile("punk", PK, PKe, PKc)
def rock(crop):
    def f(d, p):
        if crop: d.rectangle([0, 104, 128, 180], fill=PELE); d.rectangle([0, 104, 128, 110], fill=(206, 154, 134)); d.line([(64, 138), (64, 143)], fill=(186, 122, 102), width=2)
        d.polygon([(30, 0), (98, 0), (84, 17), (44, 17)], fill=PELE); [d.line([(64 + s * 22, 0), (64 + s * 27, 14)], fill=(36, 34, 42), width=4) for s in (1, -1)]
        caveira(d, 64, 64, 1.35, (214, 210, 218)); estrela(d, 64, 40, 7, (214, 210, 218))
    return f
tronco("t_punk", PK, PKe, PKc, rock(1), lambda d, p: d.rectangle([0, 104, 128, 180], fill=PELE)); tronco("t_rock", PK, PKe, PKc, rock(0))
im = dobras(blocos(128, 128, (48, 46, 54), 2), 8, (36, 34, 42), (62, 60, 70)); d = ImageDraw.Draw(im)   # jeans rasgado: pele com fios atravessados
for _ in range(11):
    x, y, w, h = int(rng.integers(4, 100)), int(rng.integers(4, 112)), int(rng.integers(14, 26)), int(rng.integers(6, 12)); d.polygon([(x, y + h // 2), (x + 4, y), (x + w - 5, y + 1), (x + w, y + h // 2), (x + w - 4, y + h), (x + 5, y + h - 1)], fill=PELE, outline=(28, 26, 32)); d.line([(x + 2, y + h // 2), (x + w - 2, y + h // 2)], fill=(74, 70, 82))
im.save(os.path.join(D, "rasgada.png"))
VR, VRe, VRc = (156, 34, 54), (112, 22, 40), (186, 56, 76); can = lambda im: trico(im, (30, 12, 14), (10, 4, 4)); can(dobras(blocos(128, 128, VR, 2), 5, VRe, VRc)).save(os.path.join(D, "canelado.png")); tronco("t_canelado", VR, VRe, VRc, lambda d, p: p.paste(can(p)), lambda d, p: p.paste(can(p)))

# ---------- ADM raposa, objetos e estúdio dos bastidores ----------
LJ = (232, 116, 48); blocos(64, 64, LJ, 4).save(os.path.join(D, "laranja.png")); blocos(64, 64, (58, 200, 92), 2).save(os.path.join(D, "chroma.png")); tile("mochila_p", (56, 56, 64), (42, 42, 50), (74, 74, 84), 10, 3)
im = blocos(64, 64, (62, 56, 58), 3); d = ImageDraw.Draw(im); [d.line([(x, 0), (x + 3, 20), (x, 40), (x + 3, 64)], fill=(206, 176, 128), width=1) for x in range(3, 64, 9)]; im.save(os.path.join(D, "gaita.png"))
def f(d, p):
    d.polygon([(18, 0), (32, 0), (110, 150), (96, 150)], fill=(66, 64, 72)); d.rectangle([54, 62, 72, 78], outline=(190, 186, 180), width=2); d.polygon([(84, 96), (104, 92), (100, 120), (88, 126)], fill=LJ); d.line([(36, 164), (45, 130)], fill=CMe, width=2); d.line([(64, 0), (64, 168)], fill=CMe); sanfona(d, 168, FH, CMe, CM)
tronco("t_adm", CM, CMe, CMc, f, lambda d, p: sanfona(d, 168, FH, CMe, CM))
def f(d, p):   # jaqueta branca aberta, forro laranja, zíper
    aberto((46, 46, 56), (34, 34, 42), 28, 14)(d, p)
    for s in (1, -1): X = lambda x: 64 + s * x; d.polygon([(X(28), 0), (X(37), 0), (X(20), 180), (X(14), 180)], fill=LJ); [d.line([(X(28 - 14 * y / 180), y), (X(31 - 14 * y / 180), y)], fill=(40, 38, 46)) for y in range(4, 176, 6)]; d.ellipse([X(46) - 7, 46, X(46) + 7, 60], fill=(40, 40, 50)); d.ellipse([X(46) - 3, 50, X(46) + 3, 56], fill=BR)
tronco("t_adm2", BR, BRe, BRc, f)
im = Image.new("RGB", (880, 720), (246, 242, 236)); d = ImageDraw.Draw(im); K_ = (26, 24, 32)   # máscara vista de frente: 2 px = 1 mm, centro em (440, 400)
for s in (-1, 1):
    pol = lambda P, c: d.polygon([(440 + s * x * 2, 400 - y * 2) for x, y in P], fill=c)
    pol([(150, 186), (222, 200), (222, 120), (182, 112), (168, 140)], LJ); pol([(163, 150), (190, 158), (180, 118), (166, 116)], (190, 82, 30))   # abas laranja
    pol([(30, 34), (52, 60), (92, 80), (140, 86), (128, 62), (98, 40), (62, 30)], K_); pol([(24, 28), (30, 34), (62, 30), (98, 40), (100, 34), (62, 22)], (206, 200, 198))   # olho rasgado e sombra
    pol([(6, 150), (15, 156), (13, 96), (5, 70)], LJ); pol([(24, 144), (38, 156), (34, 116), (50, 126), (42, 96), (22, 74)], LJ); pol([(60, 134), (78, 146), (72, 112), (92, 118), (78, 96), (54, 86)], LJ); pol([(100, 132), (124, 140), (116, 108), (96, 100)], LJ)   # riscos da testa
    pol([(150, 62), (176, 74), (170, 44), (120, 22), (86, 16), (122, 36)], LJ); pol([(150, 22), (156, 4), (112, -14), (78, -18), (110, -2)], K_); pol([(132, -20), (124, -44), (92, -50), (62, -46), (96, -36)], LJ); pol([(96, -66), (86, -84), (52, -74), (74, -68)], K_)   # bochecha
    pol([(0, -92), (24, -88), (14, -100), (0, -104)], LJ)
im.resize((176, 144), Image.BOX).save(os.path.join(D, "mascararaposa.png"))
im = blocos(64, 64, (44, 42, 50), 3); d = ImageDraw.Draw(im); [d.rectangle([x, 0, x + 7, 16], fill=(232, 228, 222)) for x in range(0, 64, 16)]; [d.line([(4, y), (60, y)], fill=(200, 196, 196)) for y in (28, 40, 52)]; im.save(os.path.join(D, "claquete.png"))
im = blocos(64, 64, (92, 86, 96), 3); d = ImageDraw.Draw(im); [d.line([(0, k), (64, k)], fill=(78, 72, 82)) for k in (0, 32)]; d.line([(32, 0), (32, 64)], fill=(78, 72, 82)); im.save(os.path.join(D, "piso_estudio.png")); blocos(64, 64, (98, 92, 112), 4).save(os.path.join(D, "parede_estudio.png")); blocos(32, 32, (232, 230, 236), 4).save(os.path.join(D, "aco.png"))

# ---------- tons de pele e cavaleiro ----------
for q, g in ROSTOS.items():
    if g["pele"]: blocos(64, 64, g["pele"], 1).save(os.path.join(D, "pele_" + q + ".png"))
FE_, FEe, FEc, OU, OUe = (66, 66, 72), (44, 44, 50), (92, 92, 100), (188, 150, 78), (122, 90, 42)
im = dobras(blocos(128, 128, FE_, 5), 14, FEe, FEc); d = ImageDraw.Draw(im); [d.line([(x := int(rng.integers(0, 120)), y := int(rng.integers(0, 120))), (x + int(rng.integers(4, 12)), y - int(rng.integers(2, 8)))], fill=OU if rng.random() < .35 else (120, 120, 128)) for _ in range(22)]; im.save(os.path.join(D, "armadura.png"))
tile("ferro_e", (52, 52, 58), (38, 38, 44), (68, 68, 76), 10, 3); im = blocos(64, 64, OU, 12, (4, 2)); d = ImageDraw.Draw(im); [d.rectangle([x := int(rng.integers(0, 60)), y := int(rng.integers(0, 60)), x + 3, y + 1], fill=(244, 216, 140) if rng.random() < .5 else OUe) for _ in range(40)]; im.save(os.path.join(D, "ouro.png")); blocos(32, 32, (12, 12, 15), 2).save(os.path.join(D, "sombra.png"))
def pano(im, n):   # pano gasto: vincos compridos e manchas
    d = ImageDraw.Draw(im); w, h = im.size
    for _ in range(n): x, y, l = int(rng.integers(0, w)), int(rng.integers(0, h)), int(rng.integers(16, 46)); d.polygon([(x, y), (x + 3, y + l // 2), (x + 1, y + l)], fill=(178, 174, 172) if rng.random() < .6 else (228, 224, 220))
    return im
pano(blocos(128, 128, (206, 202, 198), 5), 22).save(os.path.join(D, "pano_claro.png")); pano(blocos(128, 128, (104, 102, 106), 5), 0).save(os.path.join(D, "pano_cinza.png")); tile("pano_verm", (142, 48, 42), (102, 32, 32), (172, 70, 58), 12, 4)
im = pano(blocos(96, 192, (208, 204, 198), 5), 18); d = ImageDraw.Draw(im)   # tabardo: borda de ouro e florão embaixo (topo da imagem = cintura)
d.rectangle([0, 0, 7, 191], fill=OU); d.rectangle([88, 0, 95, 191], fill=OU); d.line([(9, 0), (9, 191)], fill=OUe); d.line([(86, 0), (86, 191)], fill=OUe); d.polygon([(0, 140), (48, 178), (95, 140), (95, 191), (0, 191)], fill=OU)
d.polygon([(48, 66), (52, 96), (51, 170), (45, 170), (44, 96)], fill=OU)
for s in (-1, 1): X = lambda x: 48 + s * x; d.polygon([(X(2), 104), (X(14), 96), (X(11), 108), (X(2), 116)], fill=OU); d.polygon([(X(2), 128), (X(20), 116), (X(24), 126), (X(14), 134), (X(3), 146)], fill=OU); d.polygon([(X(3), 156), (X(26), 142), (X(38), 128), (X(36), 150), (X(20), 168)], fill=OU); d.line([(X(26), 146), (X(8), 162)], fill=OUe, width=2)
im.save(os.path.join(D, "tabardo.png"))
def f(d, p):   # peitoral: placas em V com filete de ouro
    for y in (58, 92, 122): d.polygon([(0, y - 16), (64, y + 12), (128, y - 16), (128, y - 10), (64, y + 19), (0, y - 10)], fill=FEe); d.line([(0, y - 18), (40, y - 6), (64, y + 10), (88, y - 6), (128, y - 18)], fill=OU, width=3)
    d.line([(64, 0), (64, 180)], fill=FEe, width=2); [d.polygon([(64 + s * 12, 14), (64 + s * 44, 20), (64 + s * 36, 44), (64 + s * 10, 50)], fill=FEc) for s in (1, -1)]
tronco("t_armadura", FE_, FEe, FEc, f, lambda d, p: [d.line([(0, y), (128, y)], fill=FEe, width=3) for y in (50, 90, 130)], 5)
# --- aba de games: Sinal 47 (sempre no fim, para não mudar o sorteio das texturas antigas)
CP, CPe, CPc = (218, 168, 44), (172, 122, 30), (242, 204, 92); tile("capa47", CP, CPe, CPc, 10, 3)
def f(d, p):   # capa de chuva: zíper, faixa refletiva e bolsos com aba
    d.line([(64, 0), (64, 180)], fill=(70, 62, 58), width=4); d.rectangle([0, 92, 128, 104], fill=(206, 212, 214)); d.line([(0, 98), (128, 98)], fill=(150, 158, 164), width=2)
    for s in (1, -1): x = 64 + s * 34; d.rectangle([x - 13, 124, x + 13, 152], fill=CPc, outline=CPe); d.rectangle([x - 13, 124, x + 13, 131], fill=CPe)
tronco("t_capa47", CP, CPe, CPc, f, lambda d, p: (d.rectangle([0, 92, 128, 104], fill=(206, 212, 214)), d.line([(0, 98), (128, 98)], fill=(150, 158, 164), width=2)), 3)
FG, FGe, FGc = (156, 78, 46), (112, 52, 34), (186, 108, 70); tile("macacao47", FG, FGe, FGc, 12, 4)
LT = blocos(128, 128, (214, 208, 194), 3); d = ImageDraw.Draw(LT); [d.rectangle([0, y, 128, y + 6], fill=(58, 82, 88)) for y in range(0, 128, 16)]; LT.save(os.path.join(D, "listra47.png"))
def f(d, p, costas=False):   # macacão ferrugem por cima da camisa listrada
    p.paste(LT, (0, 0)); p.paste(LT, (0, 128)); d.polygon([(34, 54), (94, 54), (104, 96), (128, 104), (128, 180), (0, 180), (0, 104), (24, 96)], fill=FG)
    for s in (1, -1): X = 64 + s * 26; d.rectangle([X - 6, 0, X + 6, 58], fill=FG); (d.rectangle([X - 5, 54, X + 5, 63], fill=(190, 178, 140), outline=FGe) if not costas else None)
    if not costas: d.rectangle([48, 74, 80, 102], fill=FGc, outline=FGe); d.line([(56, 74), (56, 86)], fill=(60, 60, 66), width=3); d.polygon([(20, 140), (34, 132), (40, 150), (28, 158)], fill=(82, 46, 36))
tronco("t_macacao47", FG, FGe, FGc, f, lambda d, p: f(d, p, True), 4)

# ---------- jaqueta curta, meia listrada e farda ----------
VA, VAe, VAc = (44, 134, 126), (28, 94, 90), (78, 174, 162); OV, OVe, OVc = (108, 112, 62), (78, 82, 44), (136, 140, 82); NV, NVe, NVc = (52, 58, 92), (36, 41, 68), (72, 80, 118)
tile("bomber", (44, 44, 50), (30, 30, 36), (62, 62, 70), 16, 3); tile("verde_a", VA, VAe, VAc, 8, 4); tile("oliva", OV, OVe, OVc, 14, 4); tile("caqui", (170, 142, 108), (134, 108, 80), (194, 166, 130), 14, 3); tile("tenis_o", (54, 52, 48), (150, 146, 134), (214, 208, 196), 10, 4); tile("farda", NV, NVe, NVc, 14, 3); tile("colete", (38, 40, 48), (24, 26, 32), (56, 58, 68), 12, 3); tile("colete_c", (50, 53, 62), (32, 34, 42), (72, 75, 86), 8, 3); tile("cinza_m", (150, 150, 158), (118, 118, 128), (178, 178, 186), 8, 3); tile("azul_e", (34, 44, 82), (22, 30, 60), (90, 130, 190), 6, 3)
for nm, a_, b_ in (("barra_j", VA, VAe), ("oliva_e", (92, 96, 52), (66, 70, 38))): im = blocos(64, 64, a_, 3); d = ImageDraw.Draw(im); [d.line([(x, 0), (x, 64)], fill=b_) for x in range(0, 64, 4)]; im.save(os.path.join(D, nm + ".png"))
im = blocos(64, 64, (36, 36, 42), 3); d = ImageDraw.Draw(im); d.rectangle([0, 0, 64, 31], fill=(42, 104, 104)); d.line([(0, 31), (64, 31)], fill=(30, 78, 78), width=2); im.save(os.path.join(D, "meia_l.png"))
def f(d, p):   # corpete verde-água, tule no colo, barriga de fora
    d.rectangle([0, 0, 128, 180], fill=PELE); d.polygon([(14, 0), (114, 0), (106, 44), (64, 58), (22, 44)], fill=(122, 98, 92)); [d.line([(x, 0), (x + 50, 56)], fill=(74, 58, 60)) for x in range(-40, 120, 7)]; [d.line([(x, 0), (x - 50, 56)], fill=(74, 58, 60)) for x in range(10, 170, 7)]
    d.polygon([(8, 26), (34, 30), (64, 52), (94, 30), (120, 26), (124, 104), (72, 108), (64, 92), (56, 108), (4, 104)], fill=VA); d.line([(34, 30), (64, 52), (94, 30)], fill=(28, 28, 34), width=3); d.line([(64, 52), (64, 94)], fill=VAe, width=3); d.polygon([(8, 74), (34, 60), (40, 104), (4, 104)], fill=VAe); d.polygon([(120, 74), (94, 60), (88, 104), (124, 104)], fill=VAe)
    for y in (62, 78): d.line([(56, y), (72, y + 7)], fill=(30, 30, 36), width=2); d.line([(72, y), (56, y + 7)], fill=(30, 30, 36), width=2); d.rectangle([62, y + 1, 66, y + 5], fill=(214, 216, 220))
    d.line([(64, 118), (64, 128)], fill=(222, 170, 144)); d.rectangle([62, 134, 65, 138], fill=(188, 128, 108))
tronco("t_bomber", (44, 44, 50), (30, 30, 36), (62, 62, 70), f, lambda d, p: d.rectangle([0, 96, 128, 180], fill=PELE), 3)
def f(d, p): d.rectangle([0, 0, 128, 180], fill=pele_de("toni")); d.polygon([(30, 0), (42, 0), (50, 30), (64, 36), (78, 30), (86, 0), (98, 0), (122, 34), (126, 102), (2, 102), (6, 34)], fill=(38, 38, 46)); [d.line([(x, 60), (x + 8, 98)], fill=(56, 56, 66)) for x in (22, 48, 84, 104)]; d.line([(2, 100), (126, 100)], fill=(28, 28, 34), width=3); d.line([(64, 114), (64, 128)], fill=(206, 160, 128)); d.rectangle([62, 134, 65, 139], fill=(168, 118, 92))
tronco("t_regata", (38, 38, 46), (28, 28, 34), (56, 56, 66), f, lambda d, p: d.rectangle([0, 102, 128, 180], fill=pele_de("toni")), 3)
tronco("t_farda", NV, NVe, NVc, lambda d, p: (d.line([(64, 0), (64, 180)], fill=NVe, width=3), [d.rectangle([62, y, 66, y + 4], fill=(110, 116, 140)) for y in (120, 146, 170)]), None, 3)

# ---------- blusas novas (guarda_roupa.py): b_ = tronco, bm_ = pano, bf_ = fita ----------
for n_, B_ in BLUSAS.items():
    c0, c1, c2 = B_["cor"]; f0, f1, f2 = B_["fita"]; pl = pele_de(B_["quem"]); tile("bm_" + n_, c0, c1, c2, 12, 3); tile("bf_" + n_, f0, f1, f2, 6, 3); lin = tom(c1, .72)
    def pano(costas, B_=B_, c0=c0, c1=c1, c2=c2, f0=f0, f1=f1, pl=pl, lin=lin):
        def f(d, p):
            alto = DECOTES[B_["decote"]]; pt = B_["pinta"]; fim = B_["barra"] or 180
            if costas and B_["decote"] in ("quadrado", "alcinha", "frenteunica", "reto"): alto = [(0, 52), (128, 52)] if B_["decote"] != "quadrado" else alto
            if costas and B_["decote"] == "umombro": alto = [(128 - x, y) for x, y in reversed(alto)]
            pano_ = p.copy(); d.rectangle([0, 0, 128, 180], fill=pl); m = Image.new("L", p.size, 0); ImageDraw.Draw(m).polygon(alto + [(128, fim), (0, fim)], fill=255); p.paste(pano_, (0, 0), m); d.line(alto, fill=lin, width=2)
            if fim < 180:
                d.line([(0, fim - 5), (128, fim - 5)], fill=c1); d.line([(0, fim), (128, fim)], fill=lin, width=2)
                if "corpete" not in pt and not costas: d.line([(64, fim + 6), (64, 130)], fill=tom(pl, .88)); d.rectangle([62, 134, 65, 138], fill=tom(pl, .70))
            if "franzido" in pt: d.line([(0, 74), (40, 80), (64, 78), (88, 80), (128, 74)], fill=lin, width=2); [d.line([(x, 80), (x + int(rng.integers(-4, 5)), 80 + int(rng.integers(10, 34)))], fill=c1) for x in range(6, 126, 7)]; [d.line([(x, 76), (x + int(rng.integers(-3, 4)), 76 - int(rng.integers(8, 18)))], fill=c1) for x in range(8, 126, 9)]
            if "costura" in pt: [d.line([(64 + s * 26, 48), (64 + s * 30, 90), (64 + s * 22, 170)], fill=c1, width=2) for s in (-1, 1)]; d.line([(64, 54), (64, 170)], fill=c1)
            if "espartilho" in pt or "corpete" in pt:
                y0 = 104 if "corpete" in pt else 118; cc = (38, 36, 44) if "corpete" in pt else c1; d.rectangle([0, y0, 128, 180], fill=cc); [d.line([(x, y0), (x + (64 - x) * .12, 180)], fill=tom(cc, .66), width=2) for x in (12, 32, 96, 116)]; d.line([(0, y0), (128, y0)], fill=tom(cc, .5), width=2)
                if "corpete" in pt and not costas:
                    d.rectangle([54, y0, 74, 180], fill=(24, 22, 28))
                    for y in range(y0 + 6, 172, 12): d.line([(54, y), (74, y + 10)], fill=(150, 146, 156), width=1); d.line([(74, y), (54, y + 10)], fill=(150, 146, 156), width=1); [d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=(200, 200, 208)) for x in (53, 75)]
            if costas: return
            if "botoes" in pt: d.line([(64, 20), (64, fim)], fill=c1, width=2); [d.ellipse([62, y, 67, y + 5], fill=f0) for y in range(34, fim - 8, 18)]
            if "palahalter" in pt: d.polygon([(46, 0), (82, 0), (104, 40), (88, 54), (40, 44), (26, 38)], fill=f0); d.line([(26, 38), (40, 44), (88, 54), (104, 40)], fill=lin, width=2)
            if "gato" in pt: [d.arc([64 + s * 17 - 6, 66, 64 + s * 17 + 6, 76], 180, 360, fill=(60, 44, 48), width=2) for s in (-1, 1)]; d.arc([57, 74, 64, 82], 0, 180, fill=(60, 44, 48), width=2); d.arc([64, 74, 71, 82], 0, 180, fill=(60, 44, 48), width=2); [d.line([(64 + s * 30, y), (64 + s * 42, y + dy)], fill=(60, 44, 48), width=1) for s in (-1, 1) for y, dy in ((74, -3), (79, 0), (84, 3))]
            if "pata" in pt: d.ellipse([56, 78, 73, 92], fill=(70, 50, 58)); [d.ellipse([x - 3, y - 4, x + 3, y + 4], fill=(70, 50, 58)) for x, y in ((53, 74), (60, 68), (69, 68), (76, 74))]
            if "flor" in pt:
                d.line([(64, 0), (74, 22), (100, 40), (120, 56)], fill=f0, width=2); d.line([(96, 128), (84, 104), (90, 88), (78, 72)], fill=(66, 34, 34), width=2); d.line([(86, 98), (72, 92)], fill=(66, 34, 34), width=2)
                for x, y in ((78, 70), (92, 86), (71, 91), (86, 104), (97, 118)): [d.ellipse([x + 4 * np.cos(t) - 2.4, y + 4 * np.sin(t) - 2.4, x + 4 * np.cos(t) + 2.4, y + 4 * np.sin(t) + 2.4], fill=(250, 214, 216)) for t in np.linspace(0, 5.03, 5)]; d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=(232, 176, 84))
        return f
    tronco("b_" + n_, c0, c1, c2, pano(False), pano(True), 3)
tile("casacao", (78, 62, 86), (56, 44, 64), (100, 82, 108), 12, 3)
def f(d, p): d.rectangle([58, 0, 70, 180], fill=(66, 52, 74)); d.line([(58, 0), (58, 180)], fill=(44, 34, 52), width=2); d.line([(70, 0), (70, 180)], fill=(44, 34, 52), width=2); [(d.rectangle([x, 112, x + 34, 152], outline=(44, 34, 52)), d.rectangle([x - 1, 108, x + 35, 119], fill=(90, 74, 98), outline=(44, 34, 52)), d.ellipse([x + 15, 113, x + 19, 117], fill=(176, 160, 176))) for x in (14, 80)]; d.line([(0, 174), (128, 174)], fill=(56, 44, 64))
tronco("t_casacao", (78, 62, 86), (56, 44, 64), (100, 82, 108), f, None, 3)
tile("azul_bebe", (164, 206, 226), (128, 174, 202), (196, 226, 240), 8, 3); tile("rubi", (168, 24, 40), (120, 12, 26), (232, 96, 104), 3, 2)

# dama e maya: máscara de metal, jaqueta de remendos e machado
im = blocos(128, 128, (128, 122, 114), 6); d = ImageDraw.Draw(im); [d.line([(x := int(rng.integers(0, 128)), y := int(rng.integers(0, 128))), (x + int(rng.integers(-16, 17)), y + int(rng.integers(6, 22)))], fill=(104, 98, 92) if k % 2 else (158, 152, 142)) for k in range(34)]; d.polygon([(0, 0), (128, 0), (128, 26), (64, 40), (0, 26)], fill=(144, 138, 128))
for s in (-1, 1): X = lambda x: 64 + s * x; d.polygon([(X(14), 58), (X(24), 50), (X(40), 49), (X(50), 55), (X(40), 63), (X(26), 64)], fill=(14, 12, 14)); d.line([(X(14), 58), (X(24), 50), (X(40), 49), (X(50), 55)], fill=(74, 66, 60), width=2)
d.line([(18, 82), (30, 95), (46, 104), (64, 107), (82, 104), (98, 95), (110, 82)], fill=(28, 18, 18), width=4); d.line([(16, 78), (20, 86)], fill=(28, 18, 18), width=2); d.line([(112, 78), (108, 86)], fill=(28, 18, 18), width=2); d.line([(78, 0), (84, 18), (76, 34), (82, 46)], fill=(40, 32, 32), width=2); im.save(os.path.join(D, "mascara_m.png"))
im = blocos(128, 128, (52, 56, 92), 6); d = ImageDraw.Draw(im); dobras(im, 10, (38, 42, 72), (70, 76, 116)); d = ImageDraw.Draw(im)
for k, c_ in enumerate(((208, 84, 74), (226, 168, 82), (132, 70, 130), (212, 204, 186), (90, 144, 132), (196, 78, 104), (222, 150, 70))):   # remendos: flor, círculo e quadrado costurado
    x, y = 16 + (k * 37) % 100, 14 + (k * 53) % 100
    if k % 3 == 0: [d.ellipse([x + 7 * np.cos(t) - 5, y + 7 * np.sin(t) - 5, x + 7 * np.cos(t) + 5, y + 7 * np.sin(t) + 5], fill=c_) for t in np.linspace(0, 5.03, 5)]; d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(240, 206, 92))
    elif k % 3 == 1: d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=c_); d.line([(x - 4, y + 2), (x, y + 4), (x + 4, y + 2)], fill=(60, 30, 40)); d.point([(x - 3, y - 2), (x + 3, y - 2)], fill=(60, 30, 40))
    else: d.rectangle([x - 8, y - 7, x + 8, y + 7], fill=c_, outline=(28, 28, 44)); d.line([(x - 5, y), (x + 5, y)], fill=(28, 28, 44))
im.save(os.path.join(D, "jaq_maya.png")); tile("madeira_m", (92, 48, 38), (66, 32, 28), (122, 70, 52), 8, 4)
im = blocos(64, 64, (168, 34, 32), 8); d = ImageDraw.Draw(im); d.polygon([(48, 0), (64, 0), (64, 64), (48, 64), (53, 32)], fill=(176, 174, 172)); d.line([(48, 0), (53, 32), (48, 64)], fill=(118, 112, 112), width=2); [d.ellipse([30 + 8 * np.cos(t) - 5, 32 + 8 * np.sin(t) - 5, 30 + 8 * np.cos(t) + 5, 32 + 8 * np.sin(t) + 5], fill=(236, 170, 60)) for t in np.linspace(0, 5.5, 8)]; d.ellipse([24, 26, 36, 38], fill=(244, 214, 110)); d.point([(28, 30), (32, 30)], fill=(70, 30, 20)); d.line([(27, 34), (30, 36), (33, 34)], fill=(70, 30, 20)); im.save(os.path.join(D, "machado.png"))
im = blocos(64, 64, (74, 88, 112), 6); d = ImageDraw.Draw(im); [d.line([(x := int(rng.integers(0, 64)), y := int(rng.integers(0, 64))), (x + int(rng.integers(-3, 4)), y + int(rng.integers(5, 16)))], fill=(56, 68, 92) if k % 2 else (100, 114, 136)) for k in range(46)]; d.line([(0, 32), (64, 32)], fill=(150, 134, 104)); im.save(os.path.join(D, "jaq_vesper.png"))

# Acabamento dos reels por cena, depois do filtro PS1: riscos nas bordas, preto e branco, visão noturna. Uso: python acabamento.py <pasta_da_cena> <nome_da_cena>
import sys, os, glob, random, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
P, N = sys.argv[1], sys.argv[2].removeprefix("c_")
RISCO = {"olhos", "cranio", "passarela", "vagao", "amarelo", "quartinho", "corredor_pb", "maos"}; PB = {"passarela", "corredor_pb", "cranio"}
def _hachura(r, x, y, t, e):   # sombreado cruzado feito à mão: duas camadas de traço, cada linha um pouco torta
    L = []
    for cam in range(r.choice((1, 2, 2))):
        g = r.uniform(0, math.pi); c, s = math.cos(g), math.sin(g); q = r.randint(7, 13)
        for i in range(q): o = (i / (q - 1) - .5) * t * 1.1; m = t * .55 * math.sqrt(max(.08, 1 - (2 * o / t / 1.15) ** 2)) * r.uniform(.8, 1.15); L.append(([(x + c * u * m - s * o + r.uniform(-1, 1) * e, y + s * u * m + c * o + r.uniform(-1, 1) * e) for u in (-1, -.35, .3, 1)], r.uniform(.7, 1.6)))
    return L
def _espiral(r, x, y, t, e): v = r.uniform(3, 5.5); f = r.uniform(0, 6); return [([(x + math.cos(f + u / 60 * v * math.tau) * t * .5 * u / 60 * (1 + r.uniform(-.05, .05)), y + math.sin(f + u / 60 * v * math.tau) * t * .5 * u / 60 * (1 + r.uniform(-.05, .05))) for u in range(61)], 1.5)]
def _olho(r, x, y, t, e):   # olho rabiscado, com cílios e íris riscada
    A = [(x - t * .6 + t * 1.2 * u / 14, y - math.sin(math.pi * u / 14) * t * .34 + r.uniform(-1, 1) * e) for u in range(15)]; B = [(x - t * .6 + t * 1.2 * u / 14, y + math.sin(math.pi * u / 14) * t * .26 + r.uniform(-1, 1) * e) for u in range(15)]; R = [([(x + math.cos(u / 5) * q * t, y + math.sin(u / 5) * q * t) for u in range(33)], 1.5) for q in (.21, .19, .08, .05)]
    return [(A, 2.2), ([(a, b - 2.4 * e) for a, b in A], 1), (B, 1.5)] + R + [([(x + math.cos(g) * t * .09, y + math.sin(g) * t * .09), (x + math.cos(g) * t * .19, y + math.sin(g) * t * .19)], 1) for g in [k * .42 for k in range(15)]] + [([A[k], (A[k][0] + (k - 7) * t * .018, A[k][1] - t * r.uniform(.12, .2))], 1.3) for k in range(2, 13)]
def _cruzes(r, x, y, t, e): return [([(x + dx * t * .42 + a * c, y + dy * t * .42 + b_ * c), (x + dx * t * .42 - a * c, y + dy * t * .42 - b_ * c)], r.uniform(1.4, 2.6)) for dx in (-1, 0, 1) for dy in (-.5, .5) for c in (t * .13,) for a, b_ in ((1, r.uniform(.8, 1.2)), (1, -r.uniform(.8, 1.2)))]
def _conta(r, x, y, t, e): return [([(x + g * t * .5 + k * t * .09 + r.uniform(-1, 1) * e, y - t * .2), (x + g * t * .5 + k * t * .09 + r.uniform(-2, 2) * e, y + t * .2)], 1.7) for g in (-1, 0, 1) for k in range(4)] + [([(x + g * t * .5 - t * .05, y + t * .12), (x + g * t * .5 + t * .33, y - t * .12)], 1.7) for g in (-1, 0, 1)]
def _nervoso(r, x, y, t, e):   # rabisco de caneta sem tirar do papel
    P, g = [(x, y)], r.uniform(0, 6)
    for _ in range(70): g += r.uniform(-1.5, 1.7); a, b_ = P[-1]; a += math.cos(g) * t * .16; b_ += math.sin(g) * t * .11; P.append((x + (a - x) * .93, y + (b_ - y) * .93))
    return [(P, 1.4)]
def _escorre(r, x, y, t, e): return [([(x + d * t * .1 + r.uniform(-1, 1) * e, y + t * .16 * u * q) for u in range(7)], r.uniform(1.2, 3.4)) for d in range(-4, 5) for q in (r.uniform(.3, 1),)]
def _grito(r, x, y, t, e):   # rosto derretendo: órbitas fundas, boca rasgada com dentes, pele riscada. largura negativa = mancha preta por baixo
    M = r.uniform(-.28, .28); c, s_ = math.cos(M), math.sin(M); al, bo = r.uniform(.40, .50), r.uniform(.24, .46); G = lambda u, v: (x + (u * c - v * s_) * t, y + (u * s_ + v * c) * t); L = []
    def forma(cu, cv, a, b, n=30, v=3, tr=.07, w=(.8, 2.0), preto=False):
        P = [(cu + math.cos(i / n * math.tau) * a, cv + math.sin(i / n * math.tau) * b * (1 + .10 * math.sin(i * 1.3))) for i in range(n + 2)]
        if preto: L.append(([G(*q) for q in P], -1))
        for _ in range(v): L.append(([G(u + r.uniform(-tr, tr) * a, w_ + r.uniform(-tr, tr) * b) for u, w_ in P], r.uniform(*w)))
    forma(0, 0, al, .66, 34, 5, .05, preto=True); q_ = r.uniform(.8, 1.35)
    for d in (-1, 1):
        k = q_ if d > 0 else 2.1 - q_; forma(d * .19, -.16, .125 * k, .13 * k, 18, 6, .16, preto=True); L.append(([G(d * .19 + r.uniform(-.09, .09) * k, -.16 + r.uniform(-.09, .09) * k) for _ in range(26)], .8)); forma(d * .19, -.16, .022, .022, 8, 3, .3, (2, 3))   # pupila mínima
        for j in range(7): u0 = d * .19 + (j - 3) * .032 * k; L.append(([G(u0 + r.uniform(-.008, .008), -.05 + .11 * k * i * r.uniform(.6, 1)) for i in range(r.randint(3, 8))], r.uniform(.8, 2.4)))   # escorre
        for j in range(9): L.append(([G(d * (.30 + j * .012), .02 + j * .045), G(d * (.20 + j * .008), .06 + j * .050)], .8))   # bochecha funda
        for j in range(4): L.append(([G(d * (.07 + .07 * j), -.36 - .02 * j + .03 * math.sin(j)), G(d * (.12 + .07 * j), -.33 + .015 * j)], 1.2))
    forma(0, .16 + bo * .5, .17, bo * .55, 28, 4, .08, preto=True); n = 8
    for lado in (-1, 1):
        for i in range(n): u0 = -.14 + .28 * i / (n - 1); v0 = .16 + bo * .5 + lado * bo * .5 * math.sqrt(max(.05, 1 - (u0 / .17) ** 2)); L.append(([G(u0 - .016, v0), G(u0, v0 - lado * bo * r.uniform(.18, .34)), G(u0 + .016, v0)], 1.3))
    for i in range(24): a_ = -2.7 + 2.26 * i / 23; q = r.uniform(.12, .42); L.append(([G(math.cos(a_) * al * (1 + q * j / 3) + r.uniform(-.02, .02), math.sin(a_) * .66 * (1 + q * j / 3)) for j in range(4)], r.uniform(.7, 1.6)))   # cabelo arrepiado
    return L
def _frase(r, x, y, t, e): return [("NÃO OLHE", "ACORDA", "ELES VEEM", "NÃO É REAL", "ESTÁ AQUI", "SAI DAQUI", "QUEM É VOCÊ", "NÃO DORME")[r.randrange(8)]]
def _escrita(r, x, y, t, e):   # a mesma linha escrita sem parar, ilegível, cada vez mais apertada
    L = []
    for n in range(r.randint(5, 8)):
        P = []; yy = y - t * .5 + n * t * .15; g = r.uniform(-.08, .08)
        for u in range(54):
            if u % r.choice((7, 9, 11)) == 0 and len(P) > 3: L.append((P, 1.1)); P = []
            P.append((x - t * .75 + u * t * .028, yy + u * t * .028 * g + math.sin(u * 1.9 + r.uniform(-.5, .5)) * t * .035 * r.uniform(.4, 1.5)))
        len(P) > 1 and L.append((P, 1.1))
    return L
def _mao(r, x, y, t, e):   # mão espalmada arrastada para baixo, com as marcas dos dedos
    L = [([(x + math.cos(u / 3) * t * .2, y + math.sin(u / 3) * t * .22) for u in range(20)], 1.8)] * 2
    for i, a in enumerate((-2.5, -1.98, -1.6, -1.22, -.55)):
        c = t * (.38, .52, .58, .52, .36)[i]; bx, by, px, py = x + math.cos(a) * t * .18, y + math.sin(a) * t * .2, math.cos(a), math.sin(a)
        for d in (-1, 0, 1): L.append(([(bx - py * d * t * .035 + px * c * u / 6 + r.uniform(-1, 1) * e, by + px * d * t * .035 + py * c * u / 6 + r.uniform(-1, 1) * e) for u in range(7)], r.uniform(1.2, 2.4)))
    return L + [([(x + d * t * .09 + r.uniform(-1, 1) * e, y + t * .2 + t * .14 * u) for u in range(r.randint(4, 8))], r.uniform(1, 2.6)) for d in (-2, -1, 0, 1, 2)]
MOTIVOS = (_grito, _grito, _grito, _frase, _frase, _escrita, _mao, _olho, _hachura, _hachura, _hachura, _espiral, _olho, _cruzes, _conta, _nervoso, _nervoso, _escorre)
def _camada(w, h, seed, q, e, louco=0.):   # um desenho inteiro: nasce traço a traço (q de 0 a 1), com grão de carvão
    r = random.Random(seed); m = Image.new("L", (w, h)); d = ImageDraw.Draw(m); T = []
    lado = r.choice("ceedd" + "b"); t = r.uniform(62, 128) * e * (1 + .35 * louco); f = r.uniform(-.1, .10 + .10 * louco)
    x, y = (r.uniform(.1, .9) * w, h * f + t * .3) if lado == "c" else (r.uniform(.1, .9) * w, h * (1 - f) - t * .3) if lado == "b" else (w * f + t * .22, r.uniform(.04, .96) * h) if lado == "e" else (w * (1 - f) - t * .22, r.uniform(.04, .96) * h)
    T = r.choice(MOTIVOS)(r, x, y, t, e); preto = Image.new("L", (w, h)); dp = ImageDraw.Draw(preto)
    if isinstance(T[0], str):   # a mesma frase escrita por cima dela mesma, letra a letra
        txt = T[0]; tam = round(r.uniform(30, 58) * e); f = fonte(tam, "segoeprb"); c = Image.new("L", (round(f.getlength(txt)) + tam, tam * 7)); dc = ImageDraw.Draw(c); vez = r.randint(2, 5); giro = r.uniform(-24, 24); let = int(q * len(txt) * vez + .99)
        for v in range(vez):
            u = tam * .3 + r.uniform(-.2, .2) * tam
            for ch in txt[:max(0, let - v * len(txt))]:
                yy_ = v * tam * .92 + r.uniform(-.08, .08) * tam; dc.text((u, yy_), ch, font=f, fill=235); dc.text((u + r.uniform(-3, 3) * e, yy_ + r.uniform(-3, 3) * e), ch, font=f, fill=130); u += f.getlength(ch)
        c = c.rotate(giro, Image.BICUBIC, expand=True); m.paste(c, (round(min(max(x - c.width / 2, -c.width * .15), w - c.width * .85)), round(y - c.height / 3))); return m, preto, m.getbbox()
    pingos = [(x + r.gauss(0, t * .5), y + r.gauss(0, t * .5), abs(r.gauss(0, 2)) * e) for _ in range(r.randint(6, 16))]   # sorteados antes dos traços, para não mudarem de lugar
    tot = sum(len(P) - 1 for P, _ in T); resta = q * tot
    for P, g in T:
        if resta <= 0: break
        if g < 0: dp.polygon(P, fill=190); continue
        k = int(min(len(P), math.ceil(resta) + 1)); resta -= len(P) - 1; d.line([(a, b) for a, b in P[:k]], fill=255, width=max(1, round(g * e)), joint="curve"); d.line([(a + r.uniform(-2.2, 2.2) * e, b + r.uniform(-2.2, 2.2) * e) for a, b in P[:k]], fill=150, width=1)   # segundo traço tremido: rabisco, não vetor
    for a, b, g in pingos: q > .5 and d.ellipse([a - g, b - g, a + g, b + g], fill=230)   # respingos
    A, B = m.getbbox(), preto.getbbox(); return m, preto, (min(A[0], B[0]), min(A[1], B[1]), max(A[2], B[2]), max(A[3], B[3])) if A and B else A
GRAO = {}
def _veias(w, h, e):   # rachaduras que entram pela borda; cada pedaço guarda a hora em que aparece
    r = random.Random(11 + len(N)); T = []
    def cresce(x, y, g, comp, t0, larg, nivel):
        for i in range(int(comp)):
            g += r.uniform(-.55, .55); a, b = x + math.cos(g) * 9 * e, y + math.sin(g) * 9 * e; T.append((t0, x, y, a, b, larg * (1 - .7 * i / comp))); x, y = a, b; t0 += .017
            if nivel < 3 and r.random() < .20: cresce(x, y, g + r.choice((-1, 1)) * r.uniform(.5, 1.2), comp * r.uniform(.3, .55), t0, larg * .6, nivel + 1)
    for i in range(17):
        l = r.choice("eedd" + "cb"); x, y = {"e": (0, r.uniform(0, h)), "d": (w, r.uniform(0, h)), "c": (r.uniform(0, w), 0), "b": (r.uniform(0, w), h)}[l]; cresce(x, y, math.atan2(h * .5 - y, w * .5 - x) + r.uniform(-.5, .5), r.uniform(9, 20), r.uniform(0, .45), r.uniform(1.6, 3.4) * e, 0)
    return T
def _olhinhos(w, h, e, k, lou):   # dezenas de olhos que abrem no escuro, piscam cada um na sua hora e encaram o rosto
    a, b = Image.new("L", (w, h)), Image.new("L", (w, h)); da, db = ImageDraw.Draw(a), ImageDraw.Draw(b)
    for i in range(46):
        r = random.Random(500 + i * 13 + len(N))   # sorteio próprio de cada olho: nenhum pula de lugar
        x, y, t, fa, gi = r.uniform(.02, .98) * w, r.uniform(.02, .98) * h, r.uniform(9, 30) * e, r.randint(0, 90), r.uniform(-.5, .5); nasce = r.uniform(.05, .9); per = r.randint(50, 90)
        ab = min(1, max(0, (lou - nasce) * 9)); u = (k + fa) % per; ab *= abs(u - 4) / 4 if u < 8 else 1
        if ab < .06: continue
        G = lambda p, q: (x + (p * math.cos(gi) - q * math.sin(gi)) * t, y + (p * math.sin(gi) + q * math.cos(gi)) * t); C = [G(-1 + 2 * j / 12, -math.sin(math.pi * j / 12) * .52 * ab) for j in range(13)]; D = [G(1 - 2 * j / 12, math.sin(math.pi * j / 12) * .42 * ab) for j in range(13)]
        db.polygon([(x + (p - x) * 1.45, y + (q - y) * 1.6) for p, q in C + D], fill=215); da.polygon(C + D, fill=205); vx, vy = w * .5 - x, h * .5 - y; n = math.hypot(vx, vy) or 1; ix, iy = x + vx / n * t * .24, y + vy / n * t * .12 * ab; g = t * .30 * min(1, ab * 1.2)
        da.ellipse([ix - g, iy - g, ix + g, iy + g], fill=0); g *= .28; da.ellipse([ix - g, iy - g, ix + g, iy + g], fill=230); [da.line([G(p, -.02), (x + (ix - x) * .5 + r.uniform(-3, 3) * e, y + r.uniform(-.25, .25) * t * ab)], fill=70, width=1) for p in (-.95, -.8, .8, .95)]
        [da.line(C[:], fill=255, width=max(1, round(1.3 * e)))]; [da.line([C[j], (C[j][0] + (j - 6) * t * .04, C[j][1] - t * .30)], fill=170, width=1) for j in range(2, 11)]
    return a, b
def _maos_borda(w, h, e, k, lou):   # mãos compridas que rastejam da borda para o rosto, dedo por dedo
    a, b = Image.new("L", (w, h)), Image.new("L", (w, h)); da, db = ImageDraw.Draw(a), ImageDraw.Draw(b)
    for i, (x, y) in enumerate(((-.03, .30), (1.03, .22), (-.03, .66), (1.03, .60), (.20, 1.02), (.78, 1.02), (.24, -.02), (.80, -.02))):
        r = random.Random(2100 + i * 17 + len(N)); nasce = (.10, .22, .36, .30, .48, .55, .62, .70)[i]; av = min(1, max(0, (lou - nasce) / .34)); fa = r.uniform(0, 6); esc = r.uniform(.8, 1.15)
        if av <= 0: continue
        x, y = x * w, y * h; g = math.atan2(h * .5 - y, w * .5 - x) + r.uniform(-.25, .25); av = av * av * (3 - 2 * av); L = (20 + 130 * av) * e * esc; px, py = math.cos(g), math.sin(g); cxm, cym = x + px * L, y + py * L; la = 13 * e * esc
        def osso(p, q, l1, l2):
            n = math.atan2(q[1] - p[1], q[0] - p[0]) + math.pi / 2; c, s_ = math.cos(n), math.sin(n); Q = [(p[0] + c * l1, p[1] + s_ * l1), (q[0] + c * l2, q[1] + s_ * l2), (q[0] - c * l2, q[1] - s_ * l2), (p[0] - c * l1, p[1] - s_ * l1)]; db.polygon(Q, fill=250); [db.ellipse([o[0] - l, o[1] - l, o[0] + l, o[1] + l], fill=250) for o, l in ((p, l1), (q, l2))]
            for v in range(2): j = lambda: r.uniform(-1.5, 1.5) * e; [da.line([(A[0] + j(), A[1] + j()), (B[0] + j(), B[1] + j())], fill=r.choice((150, 235)), width=max(1, round(1.2 * e))) for A, B in ((Q[0], Q[1]), (Q[3], Q[2]))]
            m_ = max(2, int(math.hypot(q[0] - p[0], q[1] - p[1]) / (7 * e))); [da.line([(p[0] + (q[0] - p[0]) * v / m_ + c * l1 * .8, p[1] + (q[1] - p[1]) * v / m_ + s_ * l1 * .8), (p[0] + (q[0] - p[0]) * (v + .5) / m_ + c * l1 * .1, p[1] + (q[1] - p[1]) * (v + .5) / m_ + s_ * l1 * .1)], fill=120, width=1) for v in range(m_)]
        osso((x - px * 30 * e, y - py * 30 * e), (cxm, cym), la * 1.2, la * .75); osso((cxm, cym), (cxm + px * 22 * e, cym + py * 22 * e), la, la * 1.5)
        for d in range(5):   # quatro dedos de três ossos e o polegar, com unha
            ab = (d - 1.5) * .27 if d < 4 else -1.05; q = (cxm + px * 26 * e * (d < 4) - py * (d - 1.5) * 9 * e * (d < 4), cym + py * 26 * e * (d < 4) + px * (d - 1.5) * 9 * e * (d < 4)); an = g + ab; cu = .22 + .26 * math.sin(k / 9 + fa + d * .8)
            for j in range(3): l = (34, 28, 24)[j] * e * esc * (1 if d < 4 else .7) * (.55 + .45 * av); n_ = (q[0] + math.cos(an) * l, q[1] + math.sin(an) * l); osso(q, n_, (5.6, 4.4, 3.2)[j] * e, (4.4, 3.2, 1.2)[j] * e); q = n_; an += cu * (1 if d >= 2 else -1) * .8
            da.line([q, (q[0] + math.cos(an) * 9 * e, q[1] + math.sin(an) * 9 * e)], fill=255, width=max(1, round(2 * e)))
    return a, b
def riscos(im, k, total=36):
    """perder a sanidade: começa com pouco risco na borda e vai fechando em volta do rosto. Cada desenho nasce traço a traço e some no seu
    próprio tempo (trocar todos juntos fazia a tela piscar); a imagem começa a dobrar; o rosto nunca é coberto"""
    w, h = im.size; e = w / 540; lou = min(1, k / max(1, total - 1)); lou = lou * lou * (3 - 2 * lou); base = np.asarray(im, np.float32)
    if "g" not in GRAO:
        n = np.random.default_rng(3); g = Image.fromarray((n.random((h // 2, w // 2)) * 255).astype(np.uint8)).resize((w, h)); f = Image.fromarray((n.random((max(2, h // 26), max(2, w // 26))) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC); GRAO["g"] = np.asarray(g, np.float32) / 255; GRAO["yx"] = tuple(np.mgrid[0:h, 0:w].astype(np.float32)); yy, xx = np.mgrid[0:h, 0:w]; GRAO["d"] = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / w; GRAO["d"] = GRAO["d"].astype(np.float32); GRAO["f"] = np.asarray(f, np.float32) / 255; GRAO["v"] = _veias(w, h, e)
        GRAO["livre"] = np.clip((np.sqrt(((xx / w - .5) / .27) ** 2 + ((yy / h - .52) / .20) ** 2) - .85) / .35, 0, 1).astype(np.float32)   # zona do rosto: nada por cima
    g = GRAO["g"]; x = round((3 + 13 * lou * (.6 + .4 * math.sin(k / 7))) * e); y = round(5 * lou * math.sin(k / 9) * e); pe = .10 + .24 * lou   # visão dupla, vai e volta devagar
    base = base * (1 - pe) + (np.roll(base, (y, x), (0, 1)) + np.roll(base, (-y, -x), (0, 1))) * .5 * pe
    yy, xx = GRAO["yx"]; fora = GRAO["livre"].astype(np.float32); ang = .16 * lou * math.sin(k / 13) * fora; dx, dy = xx - w * .5, yy - h * .5; A = 13 * lou * e * fora
    sx = w * .5 + dx * np.cos(ang) - dy * np.sin(ang) + A * np.sin(yy / (38 * e) + k / 8); sy = h * .5 + dx * np.sin(ang) + dy * np.cos(ang) + A * .7 * np.sin(xx / (46 * e) - k / 10); base = base[np.clip(sy, 0, h - 1).astype(np.int32), np.clip(sx, 0, w - 1).astype(np.int32)]   # as paredes ondulam e giram em volta do rosto
    alfa = np.clip(1.15 - GRAO["d"] / (.030 + .02 * lou + (.085 + .06 * lou) * GRAO["f"]), 0, 1) * (.55 + .45 * (g > .35)) * .88; tinta = np.full((h, w), 9, np.float32)   # moldura de carvão que fecha aos poucos
    def poe_im(im_, c, f0, f1, corte):   # imagem inteira, conta só onde há traço
        q = im_.getbbox()
        if q: sl = np.s_[q[1]:q[3], q[0]:q[2]]; poe(np.asarray(im_.crop(q), np.float32) / 255 * (f0 + f1 * (g[sl] > corte)), c, sl)
    def poe(m, c, sl=np.s_[:, :]): m = m * GRAO["livre"][sl]; tinta[sl] = tinta[sl] * (1 - m) + c * m; alfa[sl] = alfa[sl] + m * (1 - alfa[sl])
    for desl, c in ((2.2 * e, 6), (0, 205)):   # veia branca com sombra preta: parece relevo rachado
        m = Image.new("L", (w, h)); d = ImageDraw.Draw(m); [d.line([(a + desl, b + desl), (a2 + desl, b2 + desl)], fill=235, width=max(1, round(l))) for t0, a, b, a2, b2, l in GRAO["v"] if t0 < .12 + .75 * lou]; poe_im(m, c, .34, .51, .30)
    for fn in (_olhinhos, _maos_borda):
        cl, pr = fn(w, h, e, k, lou); poe_im(pr, 5, .94, 0, 0); poe_im(cl, 218, .55, .45, .25)
    n_, vida = 30, 66
    for n in range(n_):
        if n / n_ > .45 + .55 * lou: continue
        t0 = k + (n * 7 % n_) * vida / n_; q = t0 % vida / vida; al = min(1, (1 - q) * 5) * .95; m, pr, cxa = _camada(w, h, int(t0 // vida) * 997 + n * 31 + len(N), min(1, q * 2.6 + .10), e, .5 * round(2 * max(0, min(1, (k - q * vida) / max(1, total - 1))))); c = 212 if n % 5 < 3 else 7   # o tamanho trava quando o desenho nasce: se crescesse a cada quadro, a tela tremeria
        if cxa: cxa = (max(0, cxa[0]), max(0, cxa[1]), cxa[2], cxa[3]); sl = np.s_[cxa[1]:cxa[3], cxa[0]:cxa[2]]; poe(np.asarray(pr.crop(cxa), np.float32) / 255 * al * min(1, q * 4), 5, sl); poe(np.asarray(m.crop(cxa), np.float32) / 255 * al * (.45 + .55 * (g[sl] > .28)), c, sl)
    if lou > .15:   # rabisco obsessivo girando em volta da cabeça
        r = random.Random(77); m = Image.new("L", (w, h)); d = ImageDraw.Draw(m); vt = 9 * (lou - .15) / .85; P = []
        for i in range(int(vt * 40)): u = i / 40 * math.tau; f = .90 + .13 * math.sin(u * .37) + r.uniform(-.025, .025); P.append((w * (.5 + .37 * f * math.cos(u + .2)), h * (.50 + .285 * f * math.sin(u * 1.013))))
        len(P) > 2 and d.line(P, fill=200, width=max(1, round(1.3 * e)), joint="curve"); poe_im(m, 214, .26, .49, .42)
    alfa = alfa[..., None]; return Image.fromarray(np.clip(base * (1 - alfa) + tinta[..., None] * alfa, 0, 255).astype(np.uint8))
_F = {}
def fonte(t, n="consolab"): return _F.setdefault((t, n), None) or _F.__setitem__((t, n), ImageFont.truetype(f"C:/Windows/Fonts/{n}.ttf", t)) or _F[(t, n)]
def noturna(im, k):
    a = np.asarray(im.convert("L"), np.float32) / 255; h, w = a.shape; r = np.random.default_rng(k); y, x = np.mgrid[0:h, 0:w]; v = np.clip(1.25 - (((x / w - .5) * 1.7) ** 2 + ((y / h - .52) * 1.5) ** 2), 0, 1); a = np.clip((a * 1.55 - .06) * v, 0, 1) + r.normal(0, .035, (h // 2 + 1, w // 2 + 1)).repeat(2, 0).repeat(2, 1)[:h, :w]; a = np.clip(a, 0, 1)[..., None]
    im = Image.fromarray((np.clip(a * np.array((.52, 1.0, .66)) + np.array((.01, .05, .03)), 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im); m, t, g = w * .06, w * .09, max(2, w // 270); B = (226, 240, 230)
    for sx in (0, 1):
        for sy in (0, 1): px, py = (w - m if sx else m), (h - m if sy else m); d.line([(px, py), (px - t if sx else px + t, py)], fill=B, width=g); d.line([(px, py), (px, py - t if sy else py + t)], fill=B, width=g)
    F, f2, seg = fonte(max(12, round(w * .038))), fonte(max(10, round(w * .028))), 2538 + k // 24; y0 = m * 1.5; d.text((m * 2.75, y0), "REC", font=F, fill=B)
    if k // 12 % 2 == 0: d.ellipse([m * 1.6, y0 + g, m * 2.35, y0 + g + m * .75], fill=(226, 40, 36))
    x1 = w - m * 1.5; bw = m * 1.9; d.rectangle([x1 - bw, y0 + g, x1, y0 + m * .82], outline=B, width=g); d.rectangle([x1, y0 + m * .3, x1 + g * 2, y0 + m * .6], fill=B); d.rectangle([x1 - bw + g * 2, y0 + g * 3, x1 - bw * .74, y0 + m * .82 - g * 2], fill=(226, 40, 36))
    d.text((m * 1.6, h - m * 2.5), f"{seg // 3600:02d}:{seg // 60 % 60:02d}:{seg % 60:02d}:{k % 24:02d}", font=F, fill=B); T = "IR LIGADO"; d.text((w - m * 1.6 - d.textlength(T, font=f2), h - m * 2.4), T, font=f2, fill=B)
    cx_, cy_, c = w / 2, h / 2, m * .55; [d.line(p, fill=(150, 200, 165), width=max(1, g // 2)) for p in ([(cx_ - c, cy_), (cx_ - c * .35, cy_)], [(cx_ + c * .35, cy_), (cx_ + c, cy_)], [(cx_, cy_ - c), (cx_, cy_ - c * .35)], [(cx_, cy_ + c * .35), (cx_, cy_ + c)])]
    v = np.asarray(im, np.float32).copy(); v[::3] *= .86; b = int((k * 5.5) % (h * 1.5)); q = max(3, h // 60)   # linhas do visor e uma faixa de fita que desce
    if b < h - q: v[b:b + q] = np.roll(v[b:b + q], round(w * .012), 1) * 1.12 + 6
    return Image.fromarray(np.clip(v, 0, 255).astype(np.uint8))
L_ = sorted(glob.glob(os.path.join(P, "*.png"))); FAT = os.environ.get("PS1_PARTE")
if N in RISCO and not FAT and len(L_) > 6:   # riscos são pesados: divide a cena em 3 processos
    import subprocess; R_ = [subprocess.Popen([sys.executable, os.path.abspath(__file__), *sys.argv[1:]], env={**os.environ, "PS1_PARTE": str(i)}).wait for i in range(3)]; sys.exit(max([abs(x()) for x in R_]))
for k, q in enumerate(L_):
    if FAT and k % 3 != int(FAT): continue
    im = Image.open(q).convert("RGB")
    if N in PB: im = im.convert("L").convert("RGB")
    if N == "porao": im = noturna(im, k)
    if N in RISCO: im = riscos(im, k + int(os.environ.get('PS1_K', 0)), int(os.environ.get('PS1_N', len(L_))))
    im.save(q)

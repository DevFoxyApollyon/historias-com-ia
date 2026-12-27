# Camisetas de música: arte original inspirada no clima de cada artista (sem nome, logotipo, foto nem capa de disco). Vestir: personagem.py -- <quem> banda_<nome> ...
# nome -> (cor da camiseta, manga comprida listrada por baixo?)
BANDAS = dict(grunge=((40, 38, 42), None), mascarados=((30, 28, 30), (150, 34, 34)), verdelimao=((34, 36, 36), (136, 206, 48)), sombras=((214, 206, 192), None), trovao=((26, 28, 36), None), libelula=((62, 66, 72), None), aranha=((44, 34, 46), (92, 86, 96)), cavalo=((150, 60, 92), None), desfile=((28, 26, 30), (196, 192, 188)), onda=((24, 24, 28), None), lua=((38, 44, 78), None), rosas=((196, 188, 176), (44, 40, 44)))
CALCA = dict(grunge="rasgada", mascarados="cargo", verdelimao="caqui", sombras="social", trovao="jeans", libelula="jeans", aranha="rasgada", cavalo="jeans_claro", desfile="social", onda="jeans", lua="jeans_claro", rosas="rasgada")
ELENCO_B = dict(grunge="kael", mascarados="nix", verdelimao="jade", sombras="hiro", trovao="caio", libelula="ruan", aranha="raven", cavalo="iris", desfile="zoe", onda="garoto", lua="violeta", rosas="garota")   # quem veste nas cenas
if __name__ == "__main__":
    import os, math, random
    from PIL import Image, ImageDraw
    import texturas_base_ps1 as B
    T = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex"); R = random.Random(5); S = 4
    def P(cx, cy, r, n, f=0, k=1.0): return [(cx + math.cos(f + math.tau * i / n) * r * (1 if i % 2 == 0 else k), cy + math.sin(f + math.tau * i / n) * r * (1 if i % 2 == 0 else k)) for i in range(n)]
    def arte(n, d):   # quadro de 128 x 180; peito entre y 40 e 125
        L = lambda p, c, w=2: d.line([(x * S, y * S) for x, y in p], fill=c, width=int(w * S), joint="curve"); G = lambda p, c: d.polygon([(x * S, y * S) for x, y in p], fill=c); E = lambda x, y, a, b, c: d.ellipse([(x - a) * S, (y - b) * S, (x + a) * S, (y + b) * S], fill=c)
        if n == "grunge":   # fita cassete derretendo, traço de caneta amarela
            c = (240, 206, 70); L([(34, 52), (94, 50), (96, 88), (33, 90), (34, 52)], c, 2.4); L([(44, 60), (84, 59), (85, 74), (44, 75), (44, 60)], c, 1.6); [E(x, 67, 5, 5, c) for x in (54, 75)]; [E(x, 67, 2, 2, (40, 38, 42)) for x in (54, 75)]; [(L([(x, 90), (x + 1, 90 + h)], c, 3), E(x + 1, 90 + h, 2.6, 3.4, c)) for x, h in ((42, 18), (52, 9), (63, 26), (74, 12), (86, 20))]; L([(30, 44), (46, 40), (62, 45), (80, 39), (98, 44)], c, 1.6)
        elif n == "mascarados":   # máscara costurada com fivelas e respingo
            for _ in range(40): a, r_ = R.uniform(0, 6.3), R.uniform(20, 44); E(64 + math.cos(a) * r_, 78 + math.sin(a) * r_ * .9, *(R.uniform(.6, 2.6),) * 2, (160, 24, 26))
            G([(44, 50), (84, 50), (90, 74), (80, 102), (64, 110), (48, 102), (38, 74)], (206, 196, 176)); [E(64 + s * 11, 70, 6.5, 5.5, (20, 16, 18)) for s in (-1, 1)]; L([(64, 48), (64, 108)], (84, 60, 50), 1.4); [L([(60, y), (68, y)], (84, 60, 50), 1.2) for y in range(52, 106, 7)]; L([(52, 92), (76, 92)], (20, 16, 18), 2); [L([(x, 88), (x, 96)], (20, 16, 18), 1.4) for x in (55, 60, 68, 73)]; [L([(38, 80 + k), (26, 74 + k)], (90, 90, 96), 3) for k in (0, 14)]; [L([(90, 80 + k), (102, 74 + k)], (90, 90, 96), 3) for k in (0, 14)]
        elif n == "verdelimao":   # olho chorando tinta preta e aranhinhas
            v = (142, 222, 44); G([(26, 72), (46, 56), (64, 51), (82, 56), (102, 72), (82, 87), (64, 92), (46, 87)], v); E(64, 72, 14, 15, (22, 26, 24)); E(64, 72, 6, 6, v); E(69, 66, 3, 3, (240, 250, 230)); [(L([(x, 86), (x, 86 + h)], v, 2.6), E(x, 86 + h, 2.2, 3.2, v)) for x, h in ((46, 22), (56, 34), (70, 26), (82, 16))]
            for x, y in ((34, 46), (96, 104)): E(x, y, 3, 4, v); [L([(x, y + k), (x + s * 7, y + k * 2.2 - 2), (x + s * 9, y + k * 3 + 3)], v, .9) for s in (-1, 1) for k in (-2, 0, 2)]
        elif n == "sombras":   # silhueta borrada e a própria sombra
            for k in range(6): c = 60 + k * 24; E(58 + k * 6, 62, 11, 13, (c, c - 4, c - 8)); G([(44 + k * 6, 112), (46 + k * 6, 84), (58 + k * 6, 76), (70 + k * 6, 84), (74 + k * 6, 112)], (c, c - 4, c - 8))
            E(56, 62, 11, 13, (32, 28, 32)); G([(40, 114), (43, 84), (56, 75), (69, 84), (72, 114)], (32, 28, 32)); L([(30, 118), (100, 118)], (32, 28, 32), 1.6)
        elif n == "trovao":   # raio partindo uma torre de som
            [(G([(x, 60), (x + 22, 60), (x + 22, 112), (x, 112)], (92, 98, 116)), E(x + 11, 74, 7, 7, (30, 32, 42)), E(x + 11, 96, 9, 9, (30, 32, 42))) for x in (32, 74)]; G([(72, 36), (50, 78), (63, 78), (52, 122), (84, 70), (69, 70), (82, 36)], (226, 236, 250)); G([(72, 42), (57, 74), (68, 74), (60, 104), (78, 73), (65, 73), (77, 42)], (96, 160, 240))
        elif n == "libelula":   # libélula mecânica em estêncil
            c = (206, 74, 44); [G([(64, 62), (64 + s * 40, y0), (64 + s * 44, y0 + 8), (64 + s * 34, y0 + 14)], c) for s in (-1, 1) for y0 in (44, 64)]; L([(64, 50), (64, 116)], (226, 222, 214), 4); E(64, 48, 6, 6, (226, 222, 214)); [L([(58, y), (70, y)], (62, 66, 72), 1.2) for y in range(72, 116, 6)]
        elif n == "aranha":   # teia, lua e aranha pendurada
            E(64, 74, 30, 30, (206, 190, 214)); [L([(64, 74), p], (44, 34, 46), 1.1) for p in P(64, 74, 32, 10)]; [L((q := P(64, 74, r_, 10)) + q[:1], (44, 34, 46), 1.0) for r_ in (8, 15, 23)]; L([(80, 40), (80, 88)], (240, 236, 240), 1); E(80, 92, 5, 7, (180, 30, 44)); [L([(80, 90 + k), (80 + s * 9, 86 + k * 2), (80 + s * 12, 94 + k * 2)], (180, 30, 44), 1.2) for s in (-1, 1) for k in (0, 3, 6)]
        elif n == "cavalo":   # cavalinho de carrossel sob estrelas
            c = (246, 236, 236); G([(38, 82), (46, 72), (74, 72), (80, 56), (88, 50), (94, 58), (99, 66), (94, 70), (87, 68), (84, 84), (78, 92), (80, 108), (75, 108), (70, 92), (50, 92), (42, 108), (37, 108), (42, 90)], c); L([(38, 80), (30, 92)], c, 4); L([(64, 40), (64, 118)], (240, 206, 110), 2); [G(P(x, y, 5, 10, -math.pi / 2, .42), (240, 206, 110)) for x, y in ((38, 54), (54, 46), (100, 92), (28, 72))]
        elif n == "desfile":   # caveira de quepe com baquetas
            E(64, 76, 17, 18, (224, 218, 208)); G([(54, 88), (74, 88), (72, 102), (56, 102)], (224, 218, 208)); [E(64 + s * 7, 77, 4.6, 5.4, (22, 20, 24)) for s in (-1, 1)]; G([(64, 82), (61, 89), (67, 89)], (22, 20, 24)); [L([(x, 93), (x, 102)], (22, 20, 24), 1.1) for x in (59, 64, 69)]; G([(44, 62), (84, 62), (90, 46), (38, 46)], (150, 26, 34)); G([(42, 66), (86, 66), (84, 61), (44, 61)], (206, 176, 90)); E(64, 53, 4, 4, (206, 176, 90)); [(L([(64 - s * 26, 116), (64 + s * 28, 100)], (190, 140, 90), 2.6), E(64 + s * 29, 99, 3, 3, (190, 140, 90))) for s in (-1, 1)]
        elif n == "onda":   # coração que vira onda de som
            p = [(18, 78)] + [(18 + i * 2, 78 - math.sin(i * .95) * 30 * math.exp(-((i - 23) / 9) ** 2)) for i in range(1, 46)] + [(110, 78)]; L(p, (236, 236, 240), 2.2); [L([(x, y + 7) for x, y in p], (90, 130, 220), 1)]
        elif n == "lua":   # lua dormindo em nuvens
            E(62, 70, 25, 25, (240, 226, 170)); E(73, 63, 21, 21, (38, 44, 78)); [E(x, y, a, a * .7, (188, 200, 232)) for x, y, a in ((40, 98, 11), (54, 95, 13), (70, 97, 14), (86, 100, 10))]; L([(47, 72), (51, 75), (55, 73)], (70, 60, 60), 1.6); [G(P(x, y, 4, 8, 0, .35), (240, 240, 250)) for x, y in ((86, 50), (96, 68), (78, 74), (32, 50))]
        elif n == "rosas":   # punhal e rosas
            G([(64, 122), (60, 74), (68, 74)], (120, 124, 134)); L([(50, 72), (78, 72)], (60, 50, 50), 4); L([(64, 72), (64, 50)], (60, 50, 50), 4); E(64, 48, 4, 4, (150, 116, 60))
            for x, y, r_ in ((48, 88, 10), (80, 98, 11)): [E(x + math.cos(a) * r_ * .5, y + math.sin(a) * r_ * .5, r_ * .62, r_ * .62, (166, 28, 42)) for a in (0, 1.25, 2.5, 3.75, 5)]; E(x, y, r_ * .5, r_ * .5, (206, 52, 62)); E(x, y, r_ * .22, r_ * .22, (110, 14, 28)); G([(x - 14, y + 6), (x - 6, y + 12), (x - 4, y + 4)], (62, 92, 56)); G([(x + 14, y + 8), (x + 5, y + 13), (x + 5, y + 5)], (62, 92, 56))
    def costas(n, d):   # nas costas: "datas da turnê" em tracinhos
        c = (222, 218, 210) if sum(BANDAS[n][0]) < 330 else (50, 46, 50); [d.line([((64 - w) * S, y * S), ((64 + w) * S, y * S)], fill=c, width=2 * S) for y, w in [(50, 26)] + [(62 + k * 7, R.randint(10, 24)) for k in range(8)]]
    for n, (cor, manga) in BANDAS.items():
        esc, cla = tuple(int(v * .70) for v in cor), tuple(min(255, int(v * 1.22 + 6)) for v in cor); W = Image.new("RGB", (256, 180))
        for lado, fn in ((0, arte), (1, costas)):
            p = B.pano(128, 180, cor, esc, cla, 40 + lado); g = Image.new("RGBA", (128 * S, 180 * S), (0, 0, 0, 0)); fn(n, ImageDraw.Draw(g)); g = g.resize((128, 180), Image.LANCZOS); px = g.load()
            for _ in range(900): x, y = R.randrange(128), R.randrange(180); q = px[x, y]; px[x, y] = (*q[:3], int(q[3] * .35))   # estampa gasta de lavar
            p.paste(g, (0, 0), g); W.paste(p, (128 * lado, 0))
        W.save(os.path.join(T, f"t_banda_{n}.png")); B.pano(128, 128, cor, esc, cla, 50).save(os.path.join(T, f"banda_{n}.png"))
        if manga: m = B.pano(64, 64, manga, tuple(int(v * .7) for v in manga), manga, 51); d = ImageDraw.Draw(m); [d.rectangle([0, y, 64, y + 7], fill=(26, 24, 28)) for y in range(0, 64, 16)]; m.save(os.path.join(T, f"manga_{n}.png"))
        q = Image.new("RGB", (96, 132), cor); q.paste(Image.open(os.path.join(T, f"t_banda_{n}.png")).crop((16, 30, 112, 130)), (0, 8)); d = ImageDraw.Draw(q); c = (226, 220, 206) if sum(cor) < 330 else (44, 40, 44); d.rectangle([2, 2, 93, 129], outline=c, width=2); [d.rectangle([48 - w, y, 48 + w, y + 3], fill=c) for y, w in ((112, 32), (120, 20))]; q.save(os.path.join(T, f"c_cartaz_{n}.png"))

# Funções dos monstros orgânicos (monstro2.py, monstro4.py e monstro5.py): rosto esculpido, dedos longos e feixes de carne torcida. Usa cano, obj e mat de monstro.py.
# ---------- rosto esculpido: órbitas fundas, nariz fino, bochechas chupadas e boca aberta demais ----------
def rosto(c, rx, ry, rz, na=40, ne=30, boca=1.0, m="cera", olho=1, dentes=11, bw=1.0):
    g = lambda x, y, sx, sy: math.exp(-(x / sx) ** 2 - (y / sy) ** 2); V, tipo = [], []
    for i in range(ne + 1):
        el = -math.pi / 2 + math.pi * i / ne; v = math.sin(el); r = math.cos(el)
        for j in range(na):
            a = math.tau * j / na; x = math.sin(a) * r; y = -math.cos(a) * r; q = 0
            if y < .1:
                q = -.36 * (g(x - .40, v - .16, .19, .15) + g(x + .40, v - .16, .19, .15)) + .20 * g(x, v + .06, .09, .22) - .16 * (g(x - .56, v + .26, .20, .24) + g(x + .56, v + .26, .20, .24)) + .07 * g(x, v - .40, .6, .10) - .62 * boca * g(x, v + .53 - .10 * (bw > 1.5), .23 * bw, .24) + .10 * g(x, v + .92, .3, .12)
            e = 1 + .06 * v if v > 0 else 1 - .22 * (-v) ** 1.6   # queixo fino
            V.append(Vector((c[0] + x * rx * e * (1 + min(0, q) * .3), c[1] + y * ry * (1 + q), c[2] + v * rz * (1.0 if v > -.45 else 1 + .20 * boca * (-v - .45)))))
            tipo.append(q)
    F = [(i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j) for i in range(ne) for j in range(na)]; o = obj("Rosto", V, F, m, ["cabeca"]); o.data.materials.append(mat("breu")); o.data.materials.append(mat("carne"))
    qx = o.vertex_groups.get("queixo") or o.vertex_groups.new(name="queixo"); cb = o.vertex_groups["cabeca"]
    for i, v_ in enumerate(o.data.vertices):
        h = (v_.co.z - c[2]) / rz; k = min(1, max(0, (-.52 - h) / .30)) if v_.co.y < c[1] + ry * .3 else 0
        if k: qx.add([i], k, "REPLACE"); cb.add([i], 1 - k, "REPLACE")
    for p in o.data.polygons:
        f = p.center; h = (f.z - c[2]) / rz; x = (f.x - c[0]) / rx; fr = f.y < c[1]
        if fr and min(((abs(x) - .40) / .165) ** 2 + ((h - .15) / .125) ** 2, (x / .17 / bw) ** 2 + ((h + .55 - .45 * (bw > 1.5) * x * x) / .19) ** 2 / max(.3, boca)) < 1: p.material_index = 1
        elif fr and min(((abs(x) - .40) / .21) ** 2 + ((h - .15) / .165) ** 2, (x / .20 / bw) ** 2 + ((h + .55 - .45 * (bw > 1.5) * x * x) / .235) ** 2 / max(.3, boca)) < 1: p.material_index = 2
    for s in (1, -1) if olho else (): cano([(c[0] + s * rx * .39, c[1] - ry * .60, c[2] + rz * .15, .0060, .0060), (c[0] + s * rx * .39, c[1] - ry * .66, c[2] + rz * .15, .0045, .0045)], "pupila", "cabeca", 6, "Pupila")
    for k in range(dentes):   # dentes finos e desiguais em volta da boca
        t = -1 + 2 * k / (dentes - 1); x = c[0] + rx * .17 * bw * t; q = random.uniform(.6, 1.2); y = c[1] - ry * (.80 - .10 * t * t)
        cano([(x, y, c[2] - rz * (.38 + .08 * t * t), .0052, .0052), (x * .97, y + .004, c[2] - rz * (.38 + .12 * q), .0012, .0012)], "dente", "cabeca", 4, "Dente"); cano([(x * .92, y + .010, c[2] - rz * (.80 - .07 * t * t) * (1 + .08 * boca), .0050, .0050), (x * .92, y + .010, c[2] - rz * (.80 - .13 * q), .0012, .0012)], "dente", "queixo", 4, "Dente")
def dedos(c, osso_m, osso_g, s, l=.24, m=None, n=4):   # dedos longos com nós
    m = m or PELE
    for k in range(n):
        q = (k - (n - 1) / 2); x = c[0] + q * .020; e = 1 - .10 * abs(q); P = [(x, c[1], c[2], .013, .014), (x + q * .012, c[1] - .020, c[2] - l * .30 * e, .010, .010), (x + q * .014, c[1] - .024, c[2] - l * .36 * e, .0135, .0135), (x + q * .020, c[1] - .012, c[2] - l * .66 * e, .009, .009), (x + q * .021, c[1] - .008, c[2] - l * .71 * e, .0115, .0115), (x + q * .024, c[1] + .012, c[2] - l * 1.0 * e, .006, .006), (x + q * .025, c[1] + .022, c[2] - l * 1.22 * e, .0012, .0012)]; cano(P, m, [osso_m, osso_g], 7, "Dedo")
    cano([(c[0] - s * .045, c[1] - .01, c[2] + .06, .013, .013), (c[0] - s * .075, c[1] - .045, c[2] - .02, .010, .010), (c[0] - s * .070, c[1] - .055, c[2] - .10, .002, .002)], m, osso_m, 7, "Polegar")
def no_caminho(P, t):   # ponto e raio no caminho P, t de 0 a 1
    q = t * (len(P) - 1); i = min(len(P) - 2, int(q)); k = q - i; return [a + (b - a) * k for a, b in zip(P[i], P[i + 1])]
def vinhas(P, n, r, m, ossos, volta=1.4, solta=.5):
    """feixe de tendões torcidos por cima de um membro; alguns se soltam na ponta e enrolam para fora"""
    for q in range(n):
        a0 = math.tau * q / n + random.uniform(-.3, .3); g = volta * random.uniform(.5, 1.3) * random.choice((1, 1, -1)); t0, t1 = random.uniform(0, .25), random.uniform(.75, 1); W = []; N_ = 11; sai = random.random() < solta
        for k in range(N_):
            t = t0 + (t1 - t0) * k / (N_ - 1); x, y, z, ra, rb = no_caminho(P, t); d = (Vector(no_caminho(P, min(1, t + .05))[:3]) - Vector(no_caminho(P, max(0, t - .05))[:3])).normalized(); l = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((0, 1, 0))).normalized(); c = l.cross(d).normalized(); a = a0 + g * t * 2 + .25 * math.sin(t * 9 + q); f = 1.0 + (max(0, k - N_ + 4) ** 1.5 * .55 if sai else 0); e = r * random.uniform(.8, 1.25) * (1 if k < N_ - 2 else .45 if k < N_ - 1 else .08); p = Vector((x, y, z)) + (l * math.cos(a) * ra + c * math.sin(a) * rb) * f; W.append((*p, e, e))
        cano(W, m, ossos, 6, "Vinha")
def bola(c, r, m, osso, n=12, h=9, rug=.06):   # massa arredondada
    R_ = r if isinstance(r, tuple) else (r, r, r); return cano([(c[0], c[1], c[2] - R_[2] * math.cos(math.pi * (i + .5) / h), R_[0] * math.sin(math.pi * (i + .5) / h), R_[1] * math.sin(math.pi * (i + .5) / h)) for i in range(h)], m, osso, n, "Bola", rug)
def furos(c, r, n, osso, a0=-3.1, a1=3.1, z0=-.6, z1=.9):   # buracos de colmeia na pele, com borda inchada
    for q in range(n):
        a, h = random.uniform(a0, a1), random.uniform(z0, z1); k = math.sqrt(max(0, 1 - h * h)); d = Vector((math.sin(a) * k * r[0], -math.cos(a) * k * r[1], h * r[2])); p = Vector(c) + d; d.normalize(); e = random.uniform(.006, .014); cano([(*(p - d * .008), e * 1.7, e * 1.7), (*(p + d * .005), e * 1.4, e * 1.4)], "carne", osso, 7, "Borda"); cano([(*p, e, e), (*(p + d * .0065), e * .9, e * .9)], "breu", osso, 7, "Furo")
def trapos(P, n, l, m, ossos, w=.03):   # tiras de pano podre penduradas numa linha P de pontos
    for q in range(n):
        t = (q + random.random()) / n * (len(P) - 1); i = min(len(P) - 2, int(t)); p = Vector(P[i]).lerp(Vector(P[i + 1]), t - i); L_ = l * random.uniform(.45, 1.2); d = random.uniform(-.03, .03); e = w * random.uniform(.5, 1.3); V = [Vector((p.x - e, p.y, p.z)), Vector((p.x + e, p.y, p.z)), Vector((p.x + e * .8 + d, p.y - .010, p.z - L_ * .5)), Vector((p.x - e * .7 + d, p.y - .006, p.z - L_ * .55)), Vector((p.x + d * 2 + e * .2, p.y, p.z - L_)), Vector((p.x + d * 2 - e * .3, p.y, p.z - L_ * .86))]; obj("Trapo", V, [(0, 1, 2, 3), (3, 2, 4, 5)], m, ossos)

# Dois monstros altos de forma orgânica. vigilia: mulher de 2,7 m com manto rasgado que se debruça sobre quem dorme; tecela: corpo humano esticado sobre oito membros de aranha.
# Uso: blender -b -P monstro4.py -- <vigilia|tecela> <pasta_quadros> [frente|lado|cabeca ...]   (aproveita as funções de monstro.py)
import os, sys; AQ0 = os.path.dirname(os.path.abspath(__file__)); FONTE = open(os.path.join(AQ0, "monstro.py"), encoding="utf-8").read(); i0 = FONTE.index('ad = bpy.data.armatures.new'); i1 = FONTE.index('TR = ["quadril"'); i2 = FONTE.index("bpy.ops.file.pack_all()")
QUAL = sys.argv.pop(sys.argv.index("--") + 1); exec(FONTE[:i0]); VIG = QUAL == "vigilia"; H = 0 if VIG else .42   # H: a tecelã é mais alta
J = dict(quadril=((0, .04, 1.42 + H), (0, .02, 1.66 + H), None), peito=((0, .02, 1.66 + H), (0, -.02, 2.12 + H), "quadril"), pescoco=((0, -.02, 2.12 + H), (0, -.08, 2.34 + H), "peito"), cabeca=((0, -.08, 2.34 + H), (0, -.12, 2.70 + H), "pescoco"), queixo=((0, -.12, 2.42 + H), (0, -.24, 2.28 + H), "cabeca"))
PT = ((.30, -.42, 2.62, .62, -.95), (.66, -.12, 2.34, 1.08, -.28), (.60, .44, 2.22, .92, .90))   # joelho (x, y, z) e ponta (x, y) de cada membro de aranha
for s, L in ((1, ".L"), (-1, ".R")):
    if VIG: J["braco" + L] = ((s * .23, -.02, 2.06), (s * .40, .06, 1.56), "peito"); J["antebraco" + L] = ((s * .40, .06, 1.56), (s * .43, -.12, 1.02), "braco" + L); J["mao" + L] = ((s * .43, -.12, 1.02), (s * .43, -.16, .88), "antebraco" + L); J["garra" + L] = ((s * .43, -.16, .88), (s * .43, -.20, .62), "mao" + L)
    J["coxa" + L] = ((s * .11, .04, 1.40 + H), (s * .15, -.03, .80 + H * .5), "quadril"); J["canela" + L] = ((s * .15, -.03, .80 + H * .5), (s * .14, .05, .14), "coxa" + L); J["pe" + L] = ((s * .14, .05, .14), (s * .15, -.04, .01), "canela" + L)
    if not VIG:
        for k, (x, y, z, u, v) in enumerate(PT): J[f"pata{k}" + L] = ((s * .13, -.06 + .09 * k, 1.90), (s * x, y, z), "quadril"); J[f"ponta{k}" + L] = ((s * x, y, z), (s * u, v, .02), f"pata{k}" + L)
exec(FONTE[i0:i1].replace('"criatura", ad', f'"{QUAL}", ad').replace('um = arq in ("bicho", "carne", "baba")', 'um = arq in ("cinza_pele", "carne", "baba", "fio", "raiz")')); ORGANICO = True
TR = ["quadril", "peito", "pescoco"]; PELE = "cinza_pele" if VIG else "raiz"
exec(open(os.path.join(AQ0, "monstro_comum.py"), encoding="utf-8").read())
CZ = 2.50 + H; CC = (0, -.13, CZ)
rosto(CC, .112 if VIG else .100, .135, .190 if VIG else .180, boca=1.15 if VIG else .75)
# ---------- cabelo: fios molhados que descem do couro e cobrem os ombros ----------
def cabelo(n, zf, abre, frente_=.0):
    for k in range(n):
        a = math.tau * k / n + random.uniform(-.05, .05); fr = -math.cos(a); perto = abs(math.sin(a)) < .80 and math.cos(a) > 0
        if perto and random.random() < .95 - frente_: continue
        x, y = math.sin(a), -math.cos(a); r = random.uniform(.92, 1.10); w = random.uniform(.010, .024); z1 = zf + random.uniform(-.22, .26); d = random.uniform(-.03, .03)
        cano([(x * .03, CC[1] + .02 + y * .03, CZ + .192, w * .7, w * .5), (x * .096 * r, CC[1] + .02 + y * .105 * r, CZ + .135, w, w * .6), (x * .138 * r, CC[1] + .02 + y * .150 * r, CZ - .03, w * 1.1, w * .6), (x * (.150 + abre * .3) * r + d, CC[1] + .05 + y * (.155 + abre * .2) * r, CZ - .26, w * 1.1, w * .6), (x * (.165 + abre) * r + d * 2, -.04 + y * (.15 + abre * .8) * r, (CZ - .30 + z1) / 2, w, w * .5), (x * (.17 + abre * .9) * r + d * 3, -.03 + y * (.14 + abre * .8), z1, .002, .002)], "fio", ["cabeca", "pescoco", "peito"], 5, "Fio")
cano([(0, CC[1] + .045, CZ + .200, .030, .030), (0, CC[1] + .030, CZ + .165, .104, .118), (0, CC[1] + .040, CZ + .115, .124, .130), (0, CC[1] + .062, CZ + .06, .126, .118), (0, CC[1] + .065, CZ - .10, .118, .100), (0, CC[1] + .075, CZ - .24, .085, .070)], "fio", "cabeca", 14, "Couro")
if VIG:
    cabelo(110, 1.72, .075, .06); cano([(0, .05, 1.34, .13, .11), (0, .04, 1.50, .15, .12), (0, .02, 1.70, .10, .085), (0, .0, 1.90, .15, .11), (0, -.02, 2.06, .19, .12), (0, -.03, 2.13, .10, .08), (0, -.07, 2.26, .048, .050), (0, -.09, 2.38, .050, .054)], PELE, TR, 14, "Corpo", .03)
    for k in range(6): cano([(s_ * .150, .0, 2.02 - k * .045, .009, .010) if s_ else (0, -.112 + k * .004, 1.96 - k * .045, .008, .009) for s_ in (-1, -.5, 0, .5, 1)], "cinza_pele", "peito", 5, "Costela")
    n = 44; V = []; F = []; M_ = 13   # manto rasgado: gola caída, dobras fundas e barra em farrapos
    PR = [(2.17, .085, .080), (2.13, .150, .115), (2.08, .235, .140), (1.98, .275, .165), (1.84, .300, .185), (1.70, .325, .205), (1.56, .350, .225), (1.42, .372, .245), (1.28, .392, .262), (1.14, .408, .276), (1.02, .420, .286), (.92, .428, .292), (.80, .432, .296)]
    for i, (z, w, f) in enumerate(PR):
        t = i / (M_ - 1)
        for j in range(n): a = math.tau * j / n; d = 1 + t * .10 * math.sin(a * 11 + 1.3) + t * .05 * math.sin(a * 5); ponta = (.34 * (abs(math.sin(j * 1.7)) ** 1.5) - .30 * max(0, math.cos(a)) * -1) if i == M_ - 1 else .12 * abs(math.sin(j * 1.7)) if i == M_ - 2 else 0; V.append(Vector((math.sin(a) * w * d, -math.cos(a) * f * d + .02, z - ponta * .9)))
    for i in range(M_ - 1):
        for j in range(n):
            if i > 8 and (j * 7 + i * 3) % 11 == 0: continue   # rasgos
            F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    obj("Manto", V, F, "trapo", ["peito", "quadril"])
    for lin, (z0, cai, a0, a1) in enumerate(((2.00, .13, -1.15, 1.15), (1.93, .24, -1.0, .2), (1.93, .22, -.15, 1.05))):   # cordões de dentes e contas
        P = []
        for k in range(15): t = k / 14; a = a0 + (a1 - a0) * t; z = z0 - cai * math.sin(math.pi * t); w, f = .285 + .06 * (2.0 - z), .178 + .06 * (2.0 - z); P.append((math.sin(a) * w * 1.05, -math.cos(a) * f * 1.12, z, .0035, .0035))
        cano(P, "osso", "peito", 4, "Cordao")
        for k in range(1, 14, 2):
            x, y, z = P[k][:3]; cano([(x, y - .004, z, .009, .009), (x, y - .006, z - .020, .010, .010), (x, y - .004, z - .032, .004, .004)], "conta" if k % 4 == 1 else "metal", "peito", 6, "Conta"); cano([(x, y - .006, z - .034, .010, .008), (x + .004, y - .012, z - .062, .007, .006), (x, y - .006, z - .088, .001, .001)], "dente", "peito", 5, "DentePreso")
    for s, L in ((1, ".L"), (-1, ".R")):
        cano([(s * .17, -.02, 2.08, .075, .075), (s * .25, -.02, 2.02, .062, .062), (s * .32, .02, 1.82, .040, .042), (s * .385, .055, 1.62, .030, .032), (s * .402, .062, 1.56, .040, .042), (s * .408, .03, 1.46, .034, .036), (s * .42, -.05, 1.22, .024, .026), (s * .43, -.115, 1.03, .021, .024), (s * .43, -.135, .96, .036, .024), (s * .43, -.155, .885, .042, .021)], PELE, ["peito", "braco" + L, "antebraco" + L, "mao" + L], 12, "Braco", .03); dedos((s * .43, -.16, .89), "mao" + L, "garra" + L, s, .30)
        cano([(s * .09, .05, 1.44, .10, .11), (s * .12, .02, 1.24, .080, .090), (s * .145, -.02, .96, .054, .062), (s * .15, -.032, .82, .052, .058), (s * .148, -.01, .70, .050, .060), (s * .143, .04, .48, .040, .048), (s * .14, .055, .26, .024, .027), (s * .14, .035, .12, .022, .024), (s * .145, -.01, .05, .020, .018), (s * .15, -.045, .004, .004, .004)], PELE, ["quadril", "coxa" + L, "canela" + L, "pe" + L], 12, "Perna", .03)   # pernas que acabam em ponta
    for a, z, g in ((-.9, 1.52, .3), (.55, 1.38, -.4), (-.25, 1.22, .1), (1.2, 1.20, .5), (-1.5, 1.16, -.2), (.15, 1.62, .2)):   # mãos de quem ela já visitou, saindo pelos rasgos do manto
        w, f = .36 + (1.6 - z) * .13, .235 + (1.6 - z) * .12; b = Vector((math.sin(a) * w, .02 - math.cos(a) * f, z)); d = Vector((math.sin(a), -math.cos(a) * 1.0, -.25)).normalized(); u = d.cross(Vector((0, 0, 1))).normalized(); cano([(*(b - d * .10), .026, .024), (*(b + d * .03), .020, .019), (*(b + d * .075), .032, .017), (*(b + d * .115), .034, .014)], "cera", "peito" if z > 1.5 else "quadril", 9, "MaoPresa", .05)
        for k in range(5): q = (k - 2) * .014; p = b + d * .11 + u * q; cano([(*p, .0085, .0085), (*(p + d * .040 + u * q * .9), .0075, .0075), (*(p + d * .070 + u * q * 1.3 - Vector((0, 0, .022))), .0060, .0060), (*(p + d * .080 + u * q * 1.4 - Vector((0, 0, .050))), .0012, .0012)], "cera", "peito" if z > 1.5 else "quadril", 6, "DedoPreso")
    for s in (1, -1): [cano([(s * (.022 + k * .012), CC[1] - .122 + k * .006, CC[2] - .072 - k * .006, .0020, .0020), (s * (.030 + k * .012), CC[1] - .124 + k * .006, CC[2] - .126 + k * .004, .0020, .0020)], "breu", "cabeca", 4, "Ponto") for k in range(4)]; vinhas([(s * .046, CC[1] - .095, CC[2] + .02, .012, .008), (s * .050, CC[1] - .110, CC[2] - .06, .010, .006), (s * .046, CC[1] - .100, CC[2] - .16, .008, .004)], 3, .0035, "breu", "cabeca", .3, 0)   # lágrima preta
else:
    cabelo(120, 1.95, .055, .10); cano([(0, .08, 1.62, .05, .05), (0, .06, 1.72, .15, .13), (0, .04, 1.86, .19, .16), (0, .03, 2.00, .15, .13), (0, .02, 2.14, .085, .075), (0, .0, 2.32, .115, .085), (0, -.02, 2.46, .125, .085), (0, -.03, 2.54, .070, .060), (0, -.07, 2.68, .040, .042), (0, -.09, 2.80, .042, .046)], PELE, TR, 14, "Corpo", .05)
    for k in range(5): cano([(s_ * .118, -.02, 2.44 - k * .045, .008, .009) if s_ else (0, -.088, 2.39 - k * .045, .007, .008) for s_ in (-1, -.5, 0, .5, 1)], PELE, "peito", 5, "Costela")
    for s, L in ((1, ".L"), (-1, ".R")):
        cano([(s * .09, .05, 1.80, .070, .075), (s * .12, .02, 1.62, .046, .052), (s * .145, -.02, 1.20, .032, .036), (s * .15, -.032, 1.02, .046, .050), (s * .148, -.01, .90, .030, .034), (s * .143, .04, .50, .022, .026), (s * .14, .055, .20, .019, .022), (s * .145, .02, .10, .030, .024), (s * .15, -.02, .04, .036, .018)], PELE, ["quadril", "coxa" + L, "canela" + L, "pe" + L], 11, "Perna", .06)
        for q in (-1, 0, 1): cano([(s * .15 + q * .022, -.03, .035, .012, .012), (s * .15 + q * .050, -.12, .030, .008, .010), (s * .15 + q * .070, -.21, .004, .002, .002)], PELE, "pe" + L, 6, "Raiz")
        for k, (x, y, z, u, v) in enumerate(PT):
            A, B_, D_ = Vector((s * .13, -.06 + .09 * k, 1.90)), Vector((s * x, y, z)), Vector((s * u, v, .02)); M1, M2, M3 = A.lerp(B_, .5), B_.lerp(D_, .30), B_.lerp(D_, .68); cano([(*A, .062, .062), (*M1, .036, .038), (*A.lerp(B_, .9), .032, .034), (*B_, .050, .052), (*B_.lerp(D_, .08), .036, .038), (*(M2 + Vector((s * .03, 0, 0))), .028, .030), (*B_.lerp(D_, .48), .036, .038), (*M3, .022, .024), (*D_, .003, .003)], PELE, ["quadril", f"pata{k}" + L, f"ponta{k}" + L], 10, "Pata", .09)
            for q in range(7):   # raízes penduradas nos membros
                t = random.uniform(.1, .9); b = A.lerp(B_, t) if q % 2 else B_.lerp(D_, t * .8); l = random.uniform(.12, .42); cano([(*b, .0055, .0055), (b.x + random.uniform(-.05, .05), b.y, b.z - l * .5, .0035, .0035), (b.x + random.uniform(-.08, .08), b.y, max(.01, b.z - l), .001, .001)], "raiz", f"pata{k}" + L if q % 2 else f"ponta{k}" + L, 4, "Fiapo")
            for q in range(3): e = D_ + (B_ - D_) * .10; cano([(*e, .012, .012), (e.x + s * .05 * (q - .5), e.y + (q - 1) * .07, .10, .007, .007), (D_.x + s * .10 * (q - .5), D_.y + (q - 1) * .13, .004, .001, .001)], PELE, f"ponta{k}" + L, 5, "Garra")
    for x, y, z, e in ((-.16, .10, 1.50, 1), (.12, .16, 1.38, .85), (.02, -.02, 1.32, .75)):   # casulos pendurados, com rostos dentro
        cano([(x * .6, y, 1.74, .008, .008), (x, y, z + .16 * e, .012, .012), (x, y, z + .12 * e, .060 * e, .060 * e), (x, y, z, .098 * e, .098 * e), (x, y, z - .12 * e, .070 * e, .070 * e), (x, y, z - .19 * e, .010, .010)], "baba", "quadril", 11, "Casulo", .05); rosto((x, y - .030 * e, z - .005), .066 * e, .086 * e, .096 * e, 26, 20, 1.2, "cera", 0, 5); vinhas([(x, y, z + .15 * e, .03, .03), (x, y, z + .02, .106 * e, .108 * e), (x, y, z - .16 * e, .03, .03)], 9, .0035, "fio", "quadril", 1.2, .3)
    vinhas([(0, .06, 1.72, .15, .13), (0, .04, 1.86, .19, .16), (0, .03, 2.00, .15, .13), (0, .02, 2.14, .085, .075), (0, .0, 2.32, .115, .085), (0, -.02, 2.46, .125, .085), (0, -.07, 2.68, .042, .044)], 16, .010, "raiz", TR, .9, .5)
    for k in range(22): a = math.tau * k / 22; l = random.uniform(.2, .6); cano([(math.sin(a) * .12, .05 - math.cos(a) * .10, 1.72, .006, .006), (math.sin(a) * .13, .05 - math.cos(a) * .11, 1.70 - l * .6, .004, .004), (math.sin(a) * .10, .05 - math.cos(a) * .09, 1.68 - l, .001, .001)], "fio", "quadril", 4, "FiapoVentre")
exec(FONTE[i2:].replace("criatura_base.blend", f"{QUAL}_base.blend").replace("FACES criatura", "FACES " + QUAL).replace('for n, g in (("queixo", 30), ("cabeca", -14), ("pescoco", -8)):', "for n, g in ((\"queixo\", 16),):").replace("frente=((-2.4, -7.2, 1.5), (0, -.1, .98), 62)", "frente=((-1.8, -11.2, 1.7), (0, 0, 1.42 + H * .5), 62)").replace("lado=((-8.4, -.4, 1.4), (0, .30, .98), 60)", "lado=((-11, -2.4, 1.7), (0, 0, 1.42 + H * .5), 60)").replace("cabeca=((-.9, -3.3, 1.30), (0, -.75, 1.40), 80)", "cabeca=((-.5, -2.5, CZ - .10), (0, -.1, CZ - .08), 80)"))

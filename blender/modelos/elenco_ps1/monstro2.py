# Devorador: monstro de carne viva com boca vertical no tronco, olho no peito, rostos nos ombros e pernas de aranha. Gera devorador_base.blend
# Uso: blender -b -P monstro2.py -- <pasta_quadros> [frente|lado|cabeca ...]   (aproveita as funções de monstro.py)
import os; AQ0 = os.path.dirname(os.path.abspath(__file__)); FONTE = open(os.path.join(AQ0, "monstro.py"), encoding="utf-8").read(); i0 = FONTE.index('ad = bpy.data.armatures.new'); i1 = FONTE.index('TR = ["quadril"'); i2 = FONTE.index("bpy.ops.file.pack_all()")
exec(FONTE[:i0])
J = dict(quadril=((0, .15, .70), (0, .08, .98), None), peito=((0, .08, .98), (0, .0, 1.40), "quadril"), pescoco=((0, .0, 1.40), (0, -.05, 1.74), "peito"), cabeca=((0, -.05, 1.74), (0, -.12, 2.02), "pescoco"))
for s, L in ((1, ".L"), (-1, ".R")):
    J["labio" + L] = ((s * .06, .05, .86), (s * .20, -.34, .86), "quadril"); J["braco" + L] = ((s * .30, -.05, 1.12), (s * .66, -.22, .86), "peito"); J["antebraco" + L] = ((s * .66, -.22, .86), (s * .60, -.70, .22), "braco" + L); J["mao" + L] = ((s * .60, -.70, .22), (s * .62, -.94, .03), "antebraco" + L)
    for k, (x, y, x2, y2, h) in enumerate(((.92, .10, 1.22, -.12, 1.30), (.80, .62, 1.12, .95, 1.42))): J[f"pata{k}" + L] = ((s * .26, .14 + .10 * k, .92), (s * x * .82, y, h), "quadril"); J[f"ponta{k}" + L] = ((s * x * .82, y, h), (s * x2, y2, .02), f"pata{k}" + L)
exec(FONTE[i0:i1].replace('"criatura", ad', '"devorador", ad').replace('arq in ("bicho", "carne", "baba")', 'arq in ("carnica", "carne", "baba", "olho_roxo")'))
TR = ["quadril", "peito", "pescoco"]; ORGANICO = True
exec(open(os.path.join(AQ0, "monstro_comum.py"), encoding="utf-8").read())
cano([(0, .16, .34, .20, .16), (0, .14, .48, .33, .27), (0, .10, .72, .40, .33), (0, .06, .98, .37, .30), (0, .02, 1.20, .28, .23), (0, .0, 1.38, .17, .15), (0, -.03, 1.56, .115, .105), (0, -.05, 1.72, .080, .075), (0, -.07, 1.80, .07, .065)], "carnica", TR, 14, "Corpo", .07)
# boca vertical: buraco, gengiva e dentes para dentro
def beira(t, k=1): return Vector((math.cos(t) * .165 * k, -.300 + .05 * abs(math.sin(t)) - .03 * abs(math.cos(t)), .79 + math.sin(t) * .345 * k))
n = 20; V = [beira(math.tau * j / n, 1.0) for j in range(n)] + [beira(math.tau * j / n, .55) + Vector((0, .02, 0)) for j in range(n)] + [Vector((0, -.18, .79))]; obj("Goela", [v + Vector((0, -.012, 0)) for v in V], [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [(n + j, n + (j + 1) % n, 2 * n) for j in range(n)], "breu", ["labio.L", "labio.R"])
for s, L in ((1, ".L"), (-1, ".R")):
    cano([(*(beira(t if s > 0 else math.pi - t, 1.10) + Vector((0, -.012, 0))), .042 + .012 * (q % 2), .046) for q, t in enumerate([-1.5 + 3.0 * k / 12 for k in range(13)])], "carne", "labio" + L, 6, "Gengiva", .15)
    for k in range(17):
        t = -1.42 + 2.84 * k / 16; t = t if s > 0 else math.pi - t; b = beira(t, 1.02) + Vector((0, -.05, 0)); c = Vector((0, -.32, .79 + (b.z - .79) * .75)); d = (c - b); d = d.normalized() * min(.11 + .03 * (k % 3), d.length * .85); cano([(*b, .014, .014), (*(b + d * .5 + Vector((0, -.02, 0))), .010, .010), (*(b + d), .002, .002)], "dente", "labio" + L, 4, "Dente")
        if k % 2: b = beira(t, .80) + Vector((0, .0, 0)); d = (Vector((0, -.24, b.z)) - b) * .7; cano([(*b, .010, .010), (*(b + d), .002, .002)], "dente", "labio" + L, 4, "DenteDentro")
cano([(0, -.18, .52, .045, .02), (.02, -.34, .55, .040, .018), (.05, -.46, .46, .030, .014), (.03, -.52, .30, .016, .010), (-.02, -.54, .20, .003, .003)], "carne", "quadril", 6, "Lingua")
def olho(c, nrm, rr, osso):
    n_ = Vector(nrm).normalized(); u = n_.cross(Vector((0, 0, 1))).normalized(); v = u.cross(n_); c = Vector(c); A = [[c + n_ * d * rr + (u * math.cos(math.tau * j / 12) + v * math.sin(math.tau * j / 12)) * rr * q for j in range(12)] for d, q in ((-.6, .75), (0, 1), (.55, .80), (.80, .42))]
    V = [p for a in A for p in a]; F = [(i * 12 + j, i * 12 + (j + 1) % 12, i * 12 + 12 + (j + 1) % 12, i * 12 + 12 + j) for i in range(3) for j in range(12)] + [tuple(range(36, 48))]; o = obj("Olho", V, F, "olho_roxo", osso); uv = o.data.uv_layers[0]
    for p in o.data.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): q = o.data.vertices[vi].co - c; uv.data[li].uv = (.5 + q.dot(u) / rr * .49, .5 + q.dot(v) / rr * .49)
olho((0, -.215, 1.27), (0, -1, .05), .078, "peito"); cano([(-.10, -.20, 1.27, .02, .03), (-.05, -.25, 1.345, .024, .03), (.05, -.25, 1.345, .024, .03), (.10, -.20, 1.27, .02, .03)], "carnica", "peito", 6, "Palpebra", .1); cano([(-.10, -.20, 1.26, .02, .02), (-.04, -.24, 1.195, .02, .024), (.04, -.24, 1.195, .02, .024), (.10, -.20, 1.26, .02, .02)], "carnica", "peito", 6, "Palpebra", .1)
# cabeça esfolada no alto: crânio comprido, boca rasgada até as orelhas, tendões e olhos fundos
rosto((0, -.10, 1.96), .098, .125, .170, boca=1.5, m="carnica", dentes=15, bw=3.0); vinhas([(0, -.02, 1.60, .10, .09), (0, -.05, 1.74, .078, .074), (0, -.06, 1.88, .098, .110), (0, -.05, 2.02, .092, .100), (0, -.04, 2.11, .040, .040)], 12, .011, "carne", ["pescoco", "cabeca"], .4, .3)
for k in range(9): a_ = -2.2 + k * .55; cano([(math.sin(a_) * .080, -.03 + math.cos(a_) * .07, 2.06, .016, .016), (math.sin(a_) * .13, -.01 + math.cos(a_) * .12, 2.15, .010, .010), (math.sin(a_) * .12, .02 + math.cos(a_) * .14, 2.24, .001, .001)], "osso", "cabeca", 5, "Coroa")
for s, L in ((1, ".L"), (-1, ".R")):
    # braços humanos enrolados no pescoço de carne
    cano([(s * .16, .02, 1.42, .040, .040), (s * .19, -.10, 1.50, .036, .036), (s * .08, -.19, 1.55 + .03 * s, .030, .030), (-s * .08, -.17, 1.50 + .03 * s, .026, .026), (-s * .13, -.10, 1.44 + .03 * s, .030, .018)], "carnica", ["peito", "pescoco"], 7, "BracoPreso", .08)
    for k in range(4): cano([(-s * .12, -.12 + k * .02, 1.44 + .03 * s, .009, .009), (-s * .15, -.12 + k * .03, 1.38 + .03 * s, .008, .008), (-s * .14, -.13 + k * .03, 1.33 + .03 * s, .003, .003)], "carnica", "peito", 4, "Dedo")
    # rosto preso no ombro
    c = Vector((s * .33, -.20, 1.08)); cano([(c.x - s * .05, c.y + .12, c.z, .05, .06), (c.x, c.y + .02, c.z, .092, .115), (c.x + s * .03, c.y - .06, c.z - .005, .075, .098), (c.x + s * .04, c.y - .10, c.z - .01, .040, .058)], "carne", "peito", 10, "RostoPreso", .05)
    for q in (1, -1): cano([(c.x + s * .038 + q * .030, c.y - .070, c.z + .030, .017, .012), (c.x + s * .040 + q * .030, c.y - .098, c.z + .026, .013, .009)], "breu", "peito", 6, "OrbitaPresa")
    cano([(c.x + s * .040, c.y - .070, c.z - .050, .022, .030), (c.x + s * .042, c.y - .100, c.z - .052, .016, .022)], "breu", "peito", 6, "BocaPresa")
    B = ["braco" + L, "antebraco" + L, "mao" + L]
    cano([(s * .24, .0, 1.12, .12, .12), (s * .42, -.10, 1.06, .105, .11), (s * .66, -.22, .86, .080, .085), (s * .67, -.40, .60, .078, .082), (s * .61, -.66, .27, .056, .060), (s * .61, -.80, .13, .095, .050), (s * .62, -.90, .08, .080, .040)], "carnica", ["peito"] + B, 9, "Braco", .12)
    for k in range(4): x = s * .62 + (k - 1.5) * .055; cano([(x, -.88, .09, .026, .028), (x + (k - 1.5) * .025, -1.00, .10, .021, .022), (x + (k - 1.5) * .032, -1.08, .04, .014, .014)], "carnica", "mao" + L, 6, "Dedo", .08); cano([(x + (k - 1.5) * .032, -1.07, .05, .014, .014), (x + (k - 1.5) * .036, -1.17, .005, .002, .002)], "osso", "mao" + L, 4, "Garra")
    for k in range(2):
        A, C, D_ = J[f"pata{k}" + L][0], J[f"pata{k}" + L][1], J[f"ponta{k}" + L][1]; m = [(A[i] + C[i]) / 2 for i in range(3)]; m2 = [(C[i] + D_[i]) / 2 for i in range(3)]
        cano([(*A, .085, .085), (*m, .060, .066), (*C, .062, .066), (m2[0], m2[1], m2[2] + .06, .040, .044), (*D_, .005, .005)], "bicho", ["quadril", f"pata{k}" + L, f"ponta{k}" + L], 6, "Pata", .08); cano([(C[0] - s * .05, C[1], C[2] - .13, .030, .030), (C[0] + s * .05, C[1] + .03, C[2] + .20, .003, .003)], "osso", f"ponta{k}" + L, 5, "Espinho")
for k in range(9): x = -.14 + .035 * k; h = .10 + .16 * abs(math.sin(k * 1.9)); z = .47 - .04 * math.cos(x * 18); cano([(x, -.34, z, .008, .008), (x, -.345, z - h * .6, .003, .003), (x, -.345, z - h, .007, .008)], "baba", "quadril", 4, "Baba")
for k in range(7): a_ = -2.4 + .8 * k; cano([(math.cos(a_) * .10, .04 + math.sin(a_) * .08, 1.45, .022, .022), (math.cos(a_) * .20, .10 + math.sin(a_) * .16, 1.62, .012, .012), (math.cos(a_) * .24, .12 + math.sin(a_) * .18, 1.74, .002, .002)], "osso", "peito", 5, "Costela") if math.sin(a_) > -.3 else None
vinhas([(0, .14, .44, .30, .25), (0, .10, .72, .40, .33), (0, .06, .98, .37, .30), (0, .02, 1.20, .28, .23), (0, .0, 1.38, .17, .15), (0, -.04, 1.66, .10, .09)], 22, .020, "carnica", TR, .5, .3)
for s, L in ((1, ".L"), (-1, ".R")): vinhas([(s * .26, .0, 1.12, .11, .11), (s * .42, -.10, 1.06, .105, .11), (s * .66, -.22, .86, .080, .085), (s * .67, -.40, .60, .078, .082), (s * .61, -.66, .27, .056, .060)], 9, .015, "carne", ["braco" + L, "antebraco" + L], 1.6, .4)
furos((0, .08, .80), (.40, .33, .42), 34, ["quadril", "peito"], .7, 5.5)
for k in range(26): a = random.uniform(-1.9, 1.9); z = random.uniform(.45, 1.25); w = .36 - .5 * max(0, z - .95); bola((math.sin(a) * w, .08 - math.cos(a) * w * .82, z), random.uniform(.018, .050), random.choice(("carne", "carnica", "osso")), "quadril" if z < .95 else "peito", 8, 6, .12)   # tumores
trapos([(math.sin(a) * .36, .10 - math.cos(a) * .30, .62) for a in (-2.6, -1.4, -.5, .5, 1.4, 2.6)], 16, .34, "pano", "quadril")
exec(FONTE[i2:].replace("modelo(\"criatura\")", "modelo(\"devorador\")").replace("FACES criatura", "FACES devorador").replace('for n, g in (("queixo", 30), ("cabeca", -14), ("pescoco", -8)):', "for n, g in ():").replace("frente=((-2.4, -7.2, 1.5), (0, -.1, .98), 62)", "frente=((-1.6, -8.4, 1.5), (0, 0, 1.05), 46)").replace("cabeca=((-.9, -3.3, 1.30), (0, -.75, 1.40), 80)", "cabeca=((-.5, -4.4, 1.35), (0, 0, 1.25), 70)").replace("lado=((-8.4, -.4, 1.4), (0, .30, .98), 60)", "lado=((-6.4, -5.4, 1.6), (0, 0, 1.0), 46)"))

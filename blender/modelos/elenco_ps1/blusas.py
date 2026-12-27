# Geometria das blusas de guarda_roupa.py: mangas soltas, babados, laços, golas, cintos. Carregado dentro de personagem.py (usa tubo, aneis, obj, arame, bloco, disco, cone, frente, TR, K, KR).
FT, PN = "bf_" + BLN, "bm_" + BLN   # material das fitas e do pano
def centro(z):   # linha do meio do braço na altura z
    C_ = ((1.300, .128, 0), (1.272, .168, 0), (1.20, .198, .004), (1.12, .218, .010), (1.055, .231, .012), (.94, .246, 0), (.865, .258, -.020), (.795, .264, -.029), (.70, .266, -.034))
    for (a, xa, ya), (b, xb, yb) in zip(C_, C_[1:]):
        if b <= z <= a: k = (z - b) / (a - b); return xb + (xa - xb) * k, yb + (ya - yb) * k
    return C_[0][1:]
def volta_tr(z):   # largura, frente e costas do tronco na altura z
    for (a, *A), (b, *B_) in zip(TR, TR[1:]):
        if b <= z <= a: k = (z - b) / (a - b); return [q + (p - q) * k for p, q in zip(A, B_)]
    return TR[-1][1:]
def pesob(L):
    def f(i, c):
        if c.z > 1.285: return {"peito": .5, "braco" + L: .5}
        k = min(1, max(0, (1.085 - c.z) / .09)); return {"braco" + L: 1 - k, "antebraco" + L: k}
    return f
def laco3d(c, n, w, m, osso, cauda=.10, nome="Laco"):
    """laço cheio: duas alças gordas, nó e duas pontas caindo; n = para onde olha"""
    n = Vector(n).normalized(); u = n.cross(Vector((0, 0, 1))).normalized(); v = Vector((0, 0, 1)); c = Vector(c) + n * .006; G = lambda x, y, d: c + u * x + v * y + n * d
    for s in (1, -1):
        A = [[G(s * w * a, h * y, d * e_ + .002) for y, e_ in ((1, 0), (.5, 1), (-.5, 1), (-1, 0), (0, -.35))] for a, h, d in ((.10, w * .16, .010), (.55, w * .46, .026), (.95, w * .60, .018), (1.08, w * .40, .006))]
        V, F, U = aneis(A, 5); obj(nome, V, F, PL, m, osso)
        A = [[G(s * (w * a + b * w * .15), -h, d) for b, d in ((-1, .003), (1, .003), (1, -.003), (-1, -.003))] for a, h in ((.05, 0), (.22, cauda * .45), (.34, cauda), (.36, cauda * 1.02))]; V, F, U = aneis(A, 4); obj(nome, V, F, PL, m, osso)
    V, F, U = aneis([[G(x * w * .17 * k, y * w * .19 * k, d) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for d, k in ((0, 1), (.024, 1), (.032, .6))], 4); obj(nome, V, F, PL, m, osso)
def babado(z, alt, abre, m, osso="peito", n=40, amp=.10, corpo=None):   # saiote franzido em volta do tronco
    w, f, b = corpo or volta_tr(z); A = []
    for q in (0, .35, 1.0):
        L_ = anel(z - alt * q, w + .006 + abre * q, f + .006 + abre * q, b + .006 + abre * q, n, 2.3); A.append([(x * (1 + amp * q * (.5 if j % 2 else -.5)), y * (1 + amp * q * (.5 if j % 2 else -.5)), zz + (.008 * q if j % 4 == 1 else 0)) for j, (x, y, zz) in enumerate(L_)])
    V, F, _ = aneis(A, n, (False, False)); obj("Babado", V, F, PL, m, osso)
def cinto3(z, m="escuro", inc=0, fivela=True):
    w, f, b = volta_tr(z); A = [[(x, y, zz + inc * x) for x, y, zz in anel(z + dz, w + e_, f + e_, b + e_, 18, 2.4)] for dz, e_ in ((.014, .002), (.012, .010), (-.012, .010), (-.014, .002))]; V, F, U = aneis(A, 18); obj("Cinto", V, F, U, m, "peito" if z > .92 else "quadril")
    if fivela: arame([(.045 + .017 * a, -f - .014, z + .045 * inc + .017 * b_) for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .0045, "metal", "peito" if z > .92 else "quadril", "Fivela", True)
def estrela(x, z, r, m="metal"):
    y = frente(z, abs(x)) - .010; P = [(x + math.sin(math.tau * k / 10) * r * (1 if k % 2 == 0 else .45), y, z + math.cos(math.tau * k / 10) * r * (1 if k % 2 == 0 else .45)) for k in range(10)]; obj("Estrela", P + [(x, y - .010, z)], [(k, (k + 1) % 10, 10) for k in range(10)], PL, m, "peito")
# ---------- mangas ----------
if BL["manga"]:
    for s, L in ((1, ".L"), (-1, ".R")):
        if BL["decote"] == "umombro" and s > 0 and False: continue
        PM = [];
        for (za, ra), (zb, rb) in zip(MANGAS_[BL["manga"]], MANGAS_[BL["manga"]][1:]): PM += [(za, ra)] + ([((za + zb) / 2, (ra + rb) / 2 * (1.045 if len(PM) % 4 else .965))] if za - zb > .045 and min(ra, rb) > .052 else [])
        PM.append(MANGAS_[BL["manga"]][-1]); P = [((c := centro(z))[0] * s * K, c[1], z, r * KR * .96, r * 1.06 * KR * .96) for z, r in PM]; V, F, U = tubo(P, 14, 2.1); sino = "sino" in BL["manga"]
        V = [(P[i // 14][0] + (x - P[i // 14][0]) * (1 + (.12 if (i % 14) % 2 else -.08) * (i // 14 >= len(P) - 2 if sino else 0)), P[i // 14][1] + (y - P[i // 14][1]) * (1 + (.12 if (i % 14) % 2 else -.08) * (i // 14 >= len(P) - 2 if sino else 0)), z) for i, (x, y, z) in enumerate(V)]
        if sino: F = [f for f in F if len(f) == 4]   # boca aberta
        obj("Manga" + L, V, F, PL, PN, pesob(L))
        if "ombrofrio" in [e[0] for e in BL["extras"]]: V, F, U = tubo([(s * x * K, y, z, a * KR, b_ * KR) for x, y, z, a, b_ in ((.118, 0, 1.304, .040, .060), (.150, 0, 1.284, .056, .074), (.172, .002, 1.262, .062, .078))], 12, 2.1); obj("Ombreira" + L, V, F, PL, PN, "peito")
if BL["barra"] and BLN != "vesper":   # barra de verdade na blusa curta: o pano se afasta da barriga e vira para dentro
    zb = 1.345 - BL["barra"] / 180 * (1.345 - ZB); V, F, U = aneis([anel(z, w + d, f + d, b + d, 22, 2.4) for z, d, (w, f, b) in [(zb + dz, d, volta_tr(zb + dz)) for dz, d in ((.075, .001), (.045, .007), (.012, .013), (-.006, .015), (-.010, .010), (.004, .002))]], 22, (False, False)); obj("BarraCurta", V, F, PL, PN, "peito")
# ---------- peças ----------
for e_, *a_ in BL["extras"]:
    if e_ == "laco": x, z, w, c = a_; laco3d((x, frente(z, abs(x)) - (.016 if "golalarga" in [q[0] for q in BL["extras"]] else .006), z), (x * 2, -1, .1), w, FT if BLN != "laconas" else FT, "peito", c)
    elif e_ == "fitamanga":
        z = a_[0]; r = next((r for q, r in MANGAS_[BL["manga"]] if q <= z + .012), .06) if BL["manga"] else .04
        for s, L in ((1, ".L"), (-1, ".R")): x, y = centro(z); o = pesob(L); q = "braco" + L if z > 1.04 else "antebraco" + L; V, F, U = tubo([(s * x * K, y, z + .008, r * KR * 1.03, r * KR * 1.10), (s * x * K, y, z - .008, r * KR * 1.03, r * KR * 1.10)], 12, 2.1); obj("FitaManga" + L, V, F, PL, FT, q); laco3d((s * (x * K + r * KR * .55), y - r * KR * .95, z), (s * .55, -1, 0), .034, FT, q, .095, "LacoManga" + L)
    elif e_ == "babado": babado(*a_, PN)
    elif e_ == "alcababado":
        for s in (1, -1):
            A = [[(s * (x_ + dx * (1 + .25 * (k % 2))), y, z + dz) for dx, dz in ((-.004, .004), (.030, .012 + .008 * (k % 2)), (.030, .006 + .008 * (k % 2)), (-.004, -.002))] for k, (x_, y, z) in enumerate([(.092 * K / .79 + .004 * math.sin(t * 3), -.108 + .216 * t + 0, 1.268 + .050 * math.sin(math.pi * t)) for t in [q / 11 for q in range(12)]])]; V, F, U = aneis(A, 4); obj("BabadoAlca", V, F, PL, PN, "peito")
    elif e_ == "estrela": estrela(*a_, "metal" if a_[2] < .03 else FT)
    elif e_ == "lacolado": laco3d((-.150 * K, frente(a_[0], .150 * K) - .004, a_[0]), (-.7, -1, 0), .042, FT, "quadril", .17)
    elif e_ == "colarinho":
        gola()
    elif e_ == "gravata":
        P = [(z, w) for z, w in ((1.305, .014), (1.285, .017), (1.278, .012), (1.12, .024), (1.05, .029), (1.015, .003))]; V, F, U = aneis([[(-w, frente(max(.9, z)) - .012, z), (w, frente(max(.9, z)) - .012, z), (w, frente(max(.9, z)) - .022, z), (-w, frente(max(.9, z)) - .022, z)] for z, w in P], 4); obj("Gravata", V, F, PL, FT, "peito")
    elif e_ == "correntecintura":
        for dz in (0, .035): arame([(.02 + .15 * K * t, frente(max(.9, 1.06 - .5 * dz), .02 + .15 * K * t) - .012, 1.055 - dz * .5 - (.055 + dz) * math.sin(math.pi * t)) for t in [k / 9 for k in range(10)]], .0045, "metal", "peito")
    elif e_ == "golalarga":   # gola dobrada caída nos ombros
        w, f, b = volta_tr(1.21); arm_ = .050 * KR; V, F, U = aneis([anel(z, w + arm_ * k + d, f + d, b + d, 22, 2.2) for z, k, d in ((1.236, .85, -.004), (1.246, 1.0, .010), (1.232, 1.25, .024), (1.17, 1.55, .034), (1.145, 1.5, .026), (1.160, 1.2, .004))], 22, (False, False)); obj("GolaLarga", V, F, PL, PN, lambda i, c: {"peito": 1 - (k := min(.55, max(0, (abs(c.x) - .11) / .14))), "braco.L" if c.x > 0 else "braco.R": k})
    elif e_ == "canelado": w, f, b = volta_tr(.80); V, F, U = aneis([anel(z, w + d, f + d, b + d, 24, 2.4) for z, d in ((.86, .004), (.85, .012), (.785, .010), (.775, .002))], 24); obj("Canelado", V, F, lambda c, q: (math.atan2(c.x, -c.y) * 2, c.z * 4), "meiao", "quadril")
    elif e_ in ("golahalter", "mandarim", "golababado", "gargantilhafita"):
        z0, z1 = (1.312, 1.368) if e_ != "gargantilhafita" else (QX - .034, QX - .016); V, F, U = tubo([(0, .010, z1, .056, .054), (0, .010, z0, .060, .058)], 14, 2.1); obj("Gola", V, F, PL, FT if e_ in ("golahalter", "gargantilhafita") else PN, "pescoco" if e_ == "gargantilhafita" else "peito")
        if e_ == "golahalter": arame([(.014 * a, -.062, 1.340 + .013 * b_) for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .004, "metal", "peito", "Fivela", True)
        if e_ == "golababado":
            for q in (0, 1): A = [[(x * (1 + (.09 if j % 2 else -.06) * i), y * (1 + (.09 if j % 2 else -.06) * i), z) for j, (x, y, z) in enumerate(anel((1.352 if q == 0 else 1.318) + dz, .058 + d, .056 + d, .056 + d, 28, 2.0, 0, .010))] for i, (dz, d) in enumerate(((0, 0), ((.026 if q == 0 else -.022), .026)))]; V, F, _ = aneis(A, 28, (False, False)); obj("GolaBabado", V, F, PL, PN, "peito")
        if e_ == "mandarim":
            for x, z in ((.012, 1.300), (.045, 1.268), (.088, 1.236)): y = frente(z, x) - .010; arame([(x - .020, y, z + .010), (x + .020, y, z - .010)], .0055, FT, "peito", "Alamar"); disco((x, y - .002, z), (0, -1, 0), ((-.002, .009), (.008, .006)), "metal", "Botao")
        if e_ == "mandarim":   # debrum claro na gola, nos punhos e na barra
            for z, r in ((1.366, .058),): arame([(math.cos(t) * r, .010 + math.sin(t) * r * .97, z) for t in [math.tau * k / 16 for k in range(16)]], .0045, "ouro", "peito", "Debrum", True)
            w, f, b = volta_tr(ZB + .012); arame([(x, y, z) for x, y, z in anel(ZB + .012, w + .003, f + .003, b + .003, 24, 2.4)], .006, "ouro", "quadril", "Debrum", True)
        if e_ == "gargantilhafita": laco3d((0, -.048, QX - .025), (0, -1, 0), .030, FT, "pescoco", .13)
    elif e_ == "tirapeito":   # tira diagonal com argola
        y = lambda x, z: frente(z, abs(x)) - .010; P = [(-.030 + .150 * K * t / .79, 1.300 - .13 * t) for t in [k / 6 for k in range(7)]]; V, F, U = aneis([[(x + dx, y(x, z) + dy, z + dx) for dx, dy in ((-.010, 0), (.010, 0), (.010, -.006), (-.010, -.006))] for x, z in P], 4); obj("TiraPeito", V, F, PL, FT, "peito"); arame([(P[2][0] + .020 * math.cos(t), y(*P[2]) - .012, P[2][1] - .032 + .020 * math.sin(t)) for t in [math.tau * k / 10 for k in range(10)]], .0045, "metal", "peito", "Argola", True)
    elif e_ == "cinto2": cinto3(.885, FT, .16); cinto3(.845, FT, -.14)
    elif e_ == "borboleta":
        z = 1.165; y = frente(z) - .012; obj("Borboleta", [(0, y, z + .010), (.012, y - .006, z + .036), (.042, y - .008, z + .034), (.034, y - .006, z + .002), (.030, y - .006, z - .022), (.010, y - .004, z - .024), (0, y, z - .012), (-.010, y - .004, z - .024), (-.030, y - .006, z - .022), (-.034, y - .006, z + .002), (-.042, y - .008, z + .034), (-.012, y - .006, z + .036)], [(0, 1, 2, 3), (0, 3, 6), (6, 3, 4, 5), (0, 9, 10, 11), (0, 6, 9), (6, 7, 8, 9)], PL, FT, "peito")
    elif e_ == "coracao": x, z = a_; y = frente(z, x) - .012; arame([(x, y, z + .06), (x, y - .002, z + .015)], .003, "metal", "peito"); H = [(0, -1), (.95, 0), (.95, .55), (.5, .9), (0, .45), (-.5, .9), (-.95, .55), (-.95, 0)]; arame([(x + a * .017, y - .004, z + b_ * .017) for a, b_ in H], .0045, "metal", "peito", "Coracao", True)
    elif e_ == "marinheiro":
        for s in (1, -1): aba([[(s * .046, -.052, 1.362), (s * .086, -.030, 1.340)], [(s * .046, -.104, 1.290), (s * .112, -.088, 1.285)], [(s * .012, frente(1.20) - .012, 1.200), (s * .066, frente(1.21, .066) - .012, 1.215)]], FT, .010, "GolaMar")
        A = [[(x, .098 + .040 * (1.31 - z) / .2 + dy, z) for dy, x in ((0, -w), (0, w), (.010, w), (.010, -w))] for z, w in ((1.340, .075), (1.300, .120), (1.185, .135))]; V, F, U = aneis(A, 4); obj("GolaMarCostas", V, F, PL, FT, "peito")
        for s, L in ((1, ".L"), (-1, ".R")):
            for z in (.905, .880): x, y = centro(z); V, F, U = tubo([(s * x * K, y, z + .006, .089 * KR, .094 * KR), (s * x * K, y, z - .006, .089 * KR, .094 * KR)], 14, 2.1); obj("Listra" + L, V, F, PL, FT, "antebraco" + L)
    elif e_ == "capuzgato":
        capuz(PN, "branco", "branco")
        for s in (1, -1): cone((s * .075, .085, 1.360), (s * .35, .35, 1), .036, .070, PN, "peito")
    # ---------- vesper ----------
    elif e_ == "golaespinho":
        w, f, b = volta_tr(1.205); arm_ = .050 * KR; G_ = lambda z, k, d: anel(z, w + arm_ * k + d, f + d, b + d, 22, 2.2); po = lambda i, c: {"peito": 1 - (k := min(.55, max(0, (abs(c.x) - .11) / .14))), "braco.L" if c.x > 0 else "braco.R": k}
        V, F, U = aneis([G_(*q) for q in ((1.232, .9, -.002), (1.240, 1.0, .012), (1.196, 1.15, .020), (1.188, 1.0, .002))], 22, (False, False)); obj("GolaJeans", V, F, PL, PN, po)
        for j, (x, y, z) in enumerate(G_(1.216, 1.08, .020)):
            if j % 2 == 0: cone((x, y, z), (x, y, .02), .010, .024, "metal", {"peito": .5, "braco.L" if x > 0 else "braco.R": .5} if False else ("peito" if abs(x) < .16 * K / .79 else "braco.L" if x > 0 else "braco.R"))
    elif e_ == "alcassutia":
        for s in (1, -1): A = [[(s * x + dx, y + dy, z) for dx, dy in ((-.011, 0), (.011, 0), (.011, -.006), (-.011, -.006))] for x, y, z in ((.088, -.112, 1.215), (.084, -.098, 1.27), (.080, -.055, 1.318), (.078, .02, 1.330), (.080, .088, 1.285), (.082, .112, 1.22))]; V, F, U = aneis(A, 4); obj("Alca", V, F, PL, FT, "peito")
    elif e_ == "bolsosjeans":
        for s in (1, -1): bloco((s * .075, frente(1.13, .075) - .004, 1.120), (.036, .007, .038), PN, "peito", "Bolso"); bloco((s * .075, frente(1.13, .075) - .010, 1.152), (.039, .007, .012), PN, "peito", "Aba"); disco((s * .075, frente(1.13, .075) - .018, 1.146), (0, -1, 0), ((-.002, .007), (.004, .005)), "metal", "Botao")
        arame([(0, frente(1.20) - .010, 1.205), (0, frente(1.06) - .010, 1.055)], .005, "metal", "peito", "Ziper"); w, f, b = volta_tr(1.045); V, F, U = aneis([anel(z, w + d, f + d, b + d, 18, 2.4) for z, d in ((1.062, .002), (1.058, .016), (1.032, .016), (1.026, .002))], 18); obj("BarraJeans", V, F, PL, PN, "peito")
    elif e_ == "tiracolo":
        P = [(-.105, 1.315), (-.090, 1.255), (-.035, 1.13), (.030, 1.00), (.095, .90), (.135, .82)]; yy = lambda x, z: min(-.03, frente(min(1.33, max(z, .80)), abs(x) * .9)) - .022
        V, F, U = aneis([[(x + dx, yy(x, z) + dy, z + dx * .5) for dx, dy in ((-.016, 0), (.016, 0), (.016, -.007), (-.016, -.007))] for x, z in P], 4); obj("Tiracolo", V, F, PL, FT, lambda i, c: {"peito": (k := min(1, max(0, (c.z - .84) / .18))), "quadril": 1 - k}); bloco((-.050, yy(-.05, 1.165) - .008, 1.165), (.024, .006, .017), "metal", "peito", "Placa", .5)
        V, F, U = aneis([[(x + dx, y + .010, z) for dx, dy in ((-.016, 0), (.016, 0), (.016, .007), (-.016, .007))] for x, y, z in ((-.105, 0, 1.325), (-.090, .110, 1.27), (.02, .135, 1.05), (.12, .115, .85))], 4); obj("TiracoloCostas", V, F, PL, FT, "peito")
    elif e_ == "cintolargo":
        w, f, b = volta_tr(.82); V, F, U = aneis([anel(z, w + d, f + d, b + d, 18, 2.4) for z, d in ((.846, .004), (.842, .014), (.800, .014), (.796, .004))], 18); obj("CintoLargo", V, F, U, "escuro", "quadril"); arame([(.030 * a, -f - .020, .821 + .024 * b_) for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .007, "metal", "quadril", "Fivela", True)
        for j, (x, y, z) in enumerate(anel(.821, w + .015, f + .015, b + .015, 20, 2.4)):
            if abs(x) > .045: [disco((x, y, z + dz), (x, y, 0), ((-.002, .006), (.005, .004)), "metal", "Tacha", "quadril") for dz in (-.010, .010)]
    elif e_ == "correntes":
        for s in (1, -1): [arame([(s * (.060 + .105 * t) * K / .79, -.135 + .085 * t * t - .006, .795 - (.050 + dz) * math.sin(math.pi * t)) for t in [k / 8 for k in range(9)]], .0045, "metal", "quadril", "Corrente") for dz in (0, .030)]
        for z, l in ((1.225, .062), (1.185, .080)): colar(z, l, .0045, "metal")
        for z in (1.262, 1.205): y = frente(min(z, 1.3)) - .014; [arame([(-a, y, z + b_), (a, y, z - b_)], .003, "metal", "peito", "Pingente") for a, b_ in ((.014, .014), (-.014, .014), (.0, .020))]; arame([(.014 * a, y, z + .014 * b_) for a, b_ in ((0, -1), (1, 0), (0, 1), (-1, 0))], .003, "metal", "peito", "Pingente", True)
    elif e_ == "punhaltibia":   # bainha na coxa com punhal de aparência antiga
        x = .185 * K / .79; bloco((x, -.04, .60), (.024, .016, .080), "escuro", "coxa.L", "Bainha", .06); V, F, U = aneis([[(x + dx * w, -.04 + dy * .006, z) for dx, dy in ((-1, 0), (0, -1), (1, 0), (0, 1))] for z, w in ((.675, .013), (.735, .015), (.745, .030), (.752, .012), (.790, .010), (.800, .016), (.812, .003))], 4); obj("Punhal", V, F, PL, "metal", "coxa.L")
        for s, L in ((1, ".L"), (-1, ".R")):
            x, y = centro(.83); V, F, U = tubo([(s * x * K, y, .858, .037, .042), (s * x * K, y - .006, .805, .034, .038)], 10); obj("Munhequeira" + L, V, F, U, "escuro", "antebraco" + L); [disco((s * x * K + .037 * math.cos(t), y - .003 + .041 * math.sin(t), z), (math.cos(t), math.sin(t), 0), ((-.002, .006), (.005, .004)), "metal", "Tacha", "antebraco" + L) for t in (-2.6, -1.8, -1, -.2) for z in (.842, .820)]
    elif e_ == "broche": y = frente(1.285) - .016; disco((0, y, 1.285), (0, -1, 0), ((-.004, .020), (.004, .018), (.012, .010)), "metal", "Broche"); disco((0, y - .008, 1.285), (0, -1, 0), ((0, .011), (.010, .007)), "rubi" if os.path.exists(os.path.join(T, "rubi.png")) else "vermelho", "Pedra")
    elif e_ == "correntelonga":   # corrente da cintura com pingente comprido
        P = [(.075 + .02 * math.sin(t * 5), -.150 - .075 * t, .86 - .34 * t) for t in [k / 10 for k in range(11)]]; arame(P, .0045, "metal", "quadril", "Corrente"); x, y, z = P[-1]; arame([(x, y - .008, z), (x + .018, y - .010, z - .030), (x, y - .012, z - .075), (x - .018, y - .010, z - .030)], .005, "metal", "quadril", "Losango", True); [arame([(x + dx, y - .012, z - .075), (x + dx * 2, y - .020, z - .17)], .004, FT, "quadril", "Franja") for dx in (-.006, 0, .006)]
    elif e_ == "jaquetacaida":   # jaqueta aberta caída nos cotovelos, com forro vermelho
        JQ_, FT = ("jaq_maya", FT) if BLN == "maya" else ("jaq_vesper", "jaq_vesper"); pj = lambda i, c: {"peito": 1 - (k := min(.85, max(0, (abs(c.x) - .13) / .10))), "braco.L" if c.x > 0 else "braco.R": k}
        casca([(1.195, .262 * K, .100, .152), (1.150, .275 * K, .128, .170), (1.05, .262 * K, .140, .168), (.92, .250 * K, .146, .160), (.80, .262 * K, .150, .166)], 38, 322, JQ_, pj, "JaquetaCaida", 24, .05)
        w, f, b = .262 * K, .100, .152; V, F, U = aneis([[(x * k, y * k, z + dz) for x, y, z in [(math.sin(math.radians(a)) * w, -math.cos(math.radians(a)) * (f if abs(a - 180) > 90 else b), 1.195) for a in range(36, 325, 16)]] for k, dz in ((1.0, .000), (1.02, .030), (1.13, .034), (1.18, -.018), (1.10, -.022))], 19, (False, False)); obj("GolaCaida", V, F, PL, FT, pj)
        for s, L in ((1, ".L"), (-1, ".R")):
            P = [(centro(z)[0] * s * K, centro(z)[1], z, r * KR, r * 1.08 * KR) for z, r in ((1.165, .070), (1.13, .084), (1.075, .080), (1.04, .072), (1.00, .082), (.955, .070), (.91, .076), (.875, .068))]; V, F, U = tubo(P, 14, 2.1); obj("MangaJaqueta" + L, V, F, PL, JQ_, pesob(L)); anelado([(s * centro(z)[0] * K, centro(z)[1], z, r * KR, r * 1.08 * KR) for z, r in ((.885, .060), (.875, .070), (.845, .066), (.835, .054))], FT, "antebraco" + L, None, "Punho")
if not BL["baixo"][0] and "vestidao" not in MAIS:   # cós da saia, por cima da barriga
    w, f, b = volta_tr(.845); V, F, U = aneis([anel(z, w * k + d, f * k + d, b * k + d, 24, 2.3) for z, k, d in ((.872, 1, .001), (.870, 1, .008), (.842, 1, .010), (.838, 1, .002))], 24, (False, False)); obj("Cos", V, F, PL, FICHA["saia"] if FICHA else "xadrez", "quadril")

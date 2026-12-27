# Peças do cavaleiro e das roupas de jaqueta curta / tática. Carregado dentro de personagem.py, antes de salvar.
def casca(R_, a0, a1, m, osso, nome, n=20, rasga=0, barra=None):
    """pano ou jaqueta aberta: R_ = [(z, largura, frente, costas)], ângulos em graus medidos da frente (0) dando a volta por +X"""
    A = []
    for i, (z, w, f, b) in enumerate(R_):
        q = i / (len(R_) - 1); linha = []
        for j in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * j / n); x, y = se(a - math.pi / 2, 2.4); linha.append((x * w, y * (b if y > 0 else f), z - rasga * q * q * ((j * 7) % 5) / 5))
        A.append(linha)
    s = n + 1; V = [p for l in A for p in l]; V2 = [(x * .965, y * .965, z) for x, y, z in V]; o = len(V); F = []
    for i in range(len(A) - 1):
        for j in range(n): q = (i * s + j, i * s + j + 1, (i + 1) * s + j + 1, (i + 1) * s + j); F += [q, tuple(o + k for k in reversed(q))]
        F += [(i * s, (i + 1) * s, o + (i + 1) * s, o + i * s), (i * s + n, o + i * s + n, o + (i + 1) * s + n, (i + 1) * s + n)]
    u = (len(A) - 1) * s; F += [(u + j, u + j + 1, o + u + j + 1, o + u + j) for j in range(n)] + [(j, o + j, o + j + 1, j + 1) for j in range(n)]
    obj(nome, V + V2, F, PL, m, osso)
    if barra: arame([(x * 1.008, y * 1.008, z) for x, y, z in A[-1]], .008, barra, osso, "Filete")
    return A
def anelado(P, m, osso, filete=None, nome="Placa", seg=10, r=.006):   # tubo com filete na boca de baixo
    V, F, U = tubo(P, seg, 2.3); obj(nome, V, F, PL, m, osso)
    if filete: x, y, z, rx, ry = P[-1]; arame([(x + (rx + .002) * math.cos(math.tau * j / 12), y + (ry + .002) * math.sin(math.tau * j / 12), z) for j in range(12)], r, filete, osso, "Filete", True)

# ---------- jaqueta curta aberta (jade e toni) ----------
if "jaquetacurta" in MAIS:
    e = K; jq = [(1.318, .125 * e / .79, .092, .098), (1.262, .200 * e, .112, .118), (1.19, .212 * e, .128, .126), (1.10, .216 * e, .134, .128), (1.03, .222 * e, .140, .130)]; pj = lambda i, c: {"peito": 1}
    casca(jq, 27, 333, MAN, pj, "Jaqueta"); casca([(1.040, .214 * e, .134, .126), (1.030, .224 * e, .144, .134), (.990, .222 * e, .142, .132), (.982, .206 * e, .130, .122)], 27, 333, "barra_j" if QUEM == "jade" else "oliva_e", pj, "BarraJaqueta")
    for s in (1, -1): arame([(s * .058, -.104, 1.30), (s * .098, -.122, 1.19), (s * .104, -.132, 1.03), (s * .104, -.134, .985)], .006, "metal", "peito", "Ziper"); bloco((s * .145, -.134, 1.09), (.005, .006, .030), "metal" if QUEM == "toni" else "verde_a", "peito", "Bolso", s * .25)
    if QUEM == "jade": obj("Costas", [(-.055, .132, 1.265), (.055, .132, 1.265), (.115, .138, 1.045), (-.115, .138, 1.045)], [(0, 1, 2, 3)], PL, "verde_a", "peito"); obj("Raio", [(.010, .1385, 1.24), (.050, .140, 1.12), (.006, .140, 1.135), (-.050, .1405, 1.055), (-.012, .139, 1.155)], [(0, 1, 2), (0, 2, 4), (2, 3, 4)], PL, "malha", "peito")
    else: arame([(-.10, .136, 1.17), (.10, .136, 1.17)], .006, "metal", "peito")
    for s, L in ((1, ".L"), (-1, ".R")):
        anelado([(s * .254 * K, -.015, .875, .052 * KR, .056 * KR), (s * .258 * K, -.022, .845, .046 * KR, .050 * KR), (s * .261 * K, -.028, .812, .040 * KR, .045 * KR)], "barra_j" if QUEM == "jade" else "oliva_e", "antebraco" + L, None, "Punho")
        if QUEM == "toni": V, F, U = tubo([(s * (x * K + d), .004 + y, z, .012, .026) for x, d, y, z in ((.172, .050, 0, 1.262), (.206, .056, 0, 1.20), (.218, .050, .004, 1.10), (.232, .046, .008, 1.03), (.246, .044, -.004, .94), (.254, .040, -.014, .885))], 4, 4); obj("Faixa" + L, V, F, PL, "creme", lambda i, c, L=L: {"braco" + L: min(1, max(0, (c.z - 1.0) / .08)), "antebraco" + L: 1 - min(1, max(0, (c.z - 1.0) / .08))})
    bloco((.222 * K + .054, .0, 1.15), (.012, .036, .042), "verde_a" if QUEM == "jade" else "oliva", "braco.L", "BolsoBraco"); bloco((.222 * K + .058, .0, 1.180), (.014, .040, .012), "malha" if QUEM == "jade" else "oliva_e", "braco.L", "AbaBraco")
if "plaqueta" in MAIS: colar(1.185, .070, .003, "escuro"); bloco((0, frente(1.16) - .016, 1.150), (.012, .004, .020), "metal", "peito", "Plaqueta")
if "meialistrada" in MAIS:
    for s, L in ((1, ".L"), (-1, ".R")):
        P = [(s * x * KL, y, z, rx + .004, ry + .004) for x, y, z, rx, ry in ((.081, -.004, .565, .054, .061), (.082, -.007, .52, .049, .055), (.083, -.009, .47, .045, .050), (.083, -.010, .43, .044, .049), (.084, -.002, .36, .046, .052), (.085, .008, .27, .043, .050), (.086, .010, .18, .034, .039))]
        V, F, U = tubo(P, 10, 2.2); obj("MeiaListrada" + L, V, F, lambda c, q: (.5, c.z / .115), "meia_l", lambda i, c, L=L: {"canela" + L: min(1, max(0, (.49 - c.z) / .10)), "coxa" + L: 1 - min(1, max(0, (.49 - c.z) / .10))})
if "tirapendente" in MAIS:
    x = .095 * K / .79; bloco((x, -.176, .66), (.020, .008, .075), "verde_a" if QUEM == "jade" else "escuro", "quadril", "TiraPendente"); arame([(x + .020 * a, -.184, .575 + .022 * b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .005, "verde_a" if QUEM == "jade" else "metal", "quadril", "Fivela", True); arame([(x + .014 * math.cos(t), -.172, .760 + .014 * math.sin(t)) for t in [math.tau * k / 8 for k in range(8)]], .004, "metal", "quadril", "Argola", True)
    arame([(x, -.176, .75), (x + .035, -.186, .66), (x + .085, -.150, .625), (x + .115, -.08, .68), (x + .098, -.02, .78)], .0055, "metal", "quadril", "Corrente")

# ---------- tática (vera): colete com bolsos, cinto cheio, insígnias genéricas ----------
if "tatica" in MAIS:
    e = K; casca([(1.300, .120 * e / .79, .098, .104), (1.235, .176 * e, .126, .124), (1.15, .206 * e, .142, .130), (1.02, .204 * e, .146, .130), (.90, .196 * e, .142, .128)], 14, 346, "colete", "peito", "Colete")
    for s in (1, -1):
        bloco((s * .078, -.146, 1.165), (.046, .016, .040), "colete_c", "peito", "Bolso"); bloco((s * .078, -.160, 1.196), (.049, .008, .013), "colete", "peito", "AbaBolso")
        for z in (1.065, .965): [(bloco((s * x, -.150, z), (.022, .017, .038), "colete_c", "peito", "Bolso"), bloco((s * x, -.166, z + .026), (.024, .006, .012), "colete", "peito", "AbaBolso")) for x in (.052, .102)]
        bloco((s * .105 * e / .79, -.02, 1.318), (.030, .070, .010), "colete", "peito", "Ombreira")
    V, F, U = aneis([anel(z, w * K, f, b, 16, 2.4) for z, w, f, b in ((.868, .206, .144, .134), (.862, .212, .150, .138), (.822, .212, .150, .138), (.816, .206, .144, .134))], 16); obj("CintoLargo", V, F, U, "escuro", "quadril"); bloco((0, -.152, .842), (.030, .008, .020), "colete_c", "quadril", "FivelaCinto")
    for x, y in ((.105, -.130), (.150, -.090), (-.120, -.125), (-.162, -.075), (.12, .125), (-.12, .125)): bloco((x * e / .79, y, .815), (.026, .024, .044), "colete_c", "quadril", "Porta"); bloco((x * e / .79, y - math.copysign(.004, -y), .850), (.028, .028, .012), "colete", "quadril", "TampaPorta")
    y = -.171; obj("Distintivo", [(.050, y, 1.262), (.075, y - .002, 1.252), (.100, y, 1.262), (.098, y, 1.228), (.075, y - .002, 1.206), (.052, y, 1.228)], [(0, 1, 4, 5), (1, 2, 3, 4)], PL, "ouro", "peito"); bloco((.075, y - .004, 1.234), (.009, .003, .010), "azul", "peito", "Centro"); bloco((-.078, y, 1.232), (.020, .003, .008), "ouro", "peito", "Tarja")
    x = .200 * K + .066; [obj("Emblema", [(x + d, .036 * q, 1.205 + .002), (x + d, -.036 * q, 1.205), (x + d + .012, -.040 * q, 1.165), (x + d + .010, 0, 1.165 - .046 * q), (x + d + .012, .040 * q, 1.165)], [(0, 1, 2, 3, 4)], PL, m, "braco.L") for d, q, m in ((0, 1.0, "ouro"), (.003, .74, "azul_e"))]
    for s, L in ((1, ".L"), (-1, ".R")): disco((s * (.236 * K + .040), .012, 1.02), (s, .2, 0), ((-.006, .044), (.006, .040), (.016, .022)), "placa", "Cotovelo", "antebraco" + L); disco((s * .184, -.004, QX + .066), (s, 0, 0), ((-.010, .010), (.0, .015), (.010, .010)), "azul", "Brinco", "cabeca")
    V, F, U = tubo([(0, .008, 1.372, .050, .048), (0, .006, 1.310, .062, .062)], 12, 2.1); obj("GolaInterna", V, F, PL, "cinza_m", "peito")

# ---------- cavaleiro encapuzado ----------
if "cavaleiro" in MAIS:
    G, FE, PA = "ouro", "armadura", "pano_claro"
    def boca_capuz(y, w, cima, baixo_, bico=0, n=20):   # contorno em ovo, com ponta em cima
        r = []
        for j in range(n): a = math.tau * j / n; c, s_ = math.cos(a), math.sin(a); r.append((w * s_ * (1 - .16 * max(0, c)), y + .035 * max(0, -c) * (y < -.1), QX + .16 + (cima * c if c > 0 else baixo_ * c) + bico * max(0, c) ** 14))
        return r
    L_ = [(-.188, .118, .160, .200, .040), (-.196, .148, .200, .225, .060), (-.120, .192, .235, .232, .062), (-.02, .216, .252, .236, .050), (.08, .212, .246, .236, .040), (.165, .172, .205, .225, .030), (.222, .100, .120, .19, .01), (.238, .02, .03, .05, 0)]
    A = [boca_capuz(y, w, c, b, q) for y, w, c, b, q in L_]; V, F, U = aneis(A, 20, (False, True)); obj("Capuz", V, F, PL, PA, "cabeca")
    arame(boca_capuz(-.200, .136, .186, .214, .054), .011, G, "cabeca", "Filete", True); V, F, U = aneis([boca_capuz(-.186, .124, .168, .204, .040), boca_capuz(-.150, .118, .160, .20, .03)], 20, (False, True)); obj("Sombra", V, F, [(.3, .3)] * len(V), "sombra", "cabeca")
    arame([(0, l[0][1], l[0][2] + .004) for l in A[1:7]], .008, "pano_cinza", "cabeca", "Costura")   # costura em relevo no topo
    for s in (1, -1): arame([(s * .070, -.186 + .02 * k, QX + .315 - .012 * k + (.10 - .02 * k) * 0) if k < 0 else (l[2][0] * s, l[2][1], l[2][2] + .003) for k, l in enumerate(A[1:6])], .004, "pano_cinza", "cabeca", "Dobra")
    casca([(1.420, .098, .086, .100), (1.385, .150, .118, .130), (1.330, .215, .142, .150), (1.285, .245, .150, .160)], -180, 180, PA, lambda i, c: {"peito": 1}, "GolaCapuz", 24, .02, G)
    # peitoral com quilha, filetes e medalhões
    for z, l in ((1.215, .15), (1.10, .165), (.985, .155)): arame([(x * l * 1.05, frente(z + abs(x) * .055, x * l) - .008, z + abs(x) * .055) for x in (-1, -.75, -.5, -.25, 0, .25, .5, .75, 1)], .0065, G, "peito", "Filete")
    disco((.050, -.166, 1.245), (.1, -1, .1), ((-.02, .052), (.004, .052), (.010, .040), (.014, .018)), G, "Broche"); disco((.050, -.180, 1.245), (.1, -1, .1), ((0, .016), (.008, .010)), "pano_verm", "Pedra")
    for l, z in ((.120, 1.16), (.135, 1.09)): arame([(.045 - (l + .045) * t, frente(max(.92, z), -.08) - .022, 1.235 - (1.235 - z) * math.sin(math.pi * t * .9) * 1.0 + .02 * t) for t in [k / 8 for k in range(9)]], .0055, G, "peito", "Corrente")
    for x, z in ((-.045, 1.140), (-.10, 1.085)): disco((x, frente(z, x) - .026, z), (0, -1, 0), ((-.006, .024), (.004, .024), (.009, .014)), G, "Medalhao")
    # ombreiras em camadas com espinhos: a da direita (-X) grande, a outra sob a capa
    for s, L, e in ((-1, ".R", 1.0), (1, ".L", .78)):
        x0 = s * .182 * K
        for k, (dx, z, r0, r1, h) in enumerate(((0, 1.345, .045, .128, .085), (.030, 1.285, .085, .138, .080), (.046, 1.220, .080, .126, .075), (.056, 1.158, .070, .108, .066))):
            c = lambda t: (x0 + s * (dx + .012 * t) * e, .002, z - h * t); anelado([(*c(0), r0 * e, r0 * e), (*c(.35), (r0 * .45 + r1 * .55) * e, (r0 * .45 + r1 * .55) * e * 1.02), (*c(1), r1 * e, r1 * e * 1.04)], FE, "braco" + L, G, "Ombreira")
            for q in (-.7, .0, .7): d = Vector((s * math.cos(q), math.sin(q) * .9, .55 - .15 * k)); cone(Vector(c(.62)) + Vector((d.x, d.y, 0)).normalized() * r1 * .86 * e, d, .022 * e, (.115 - .018 * k) * e, FE if k % 2 else "ferro_e", "braco" + L)
        # braço: cotoveleira pontuda e manopla
        anelado([(s * .226 * K, .010, 1.085, .044, .046), (s * .231 * K, .010, 1.04, .064, .066), (s * .238 * K, .004, .985, .052, .055)], FE, "antebraco" + L, G, "Cotoveleira"); cone((s * (.234 * K + .030), .045, 1.03), (s * .7, .9, .25), .030, .15, FE, "antebraco" + L)
        anelado([(s * .262 * K, -.028, .805, .044, .048), (s * .256 * K, -.020, .86, .050, .054), (s * .247 * K, -.006, .945, .064, .070)], FE, "antebraco" + L, G, "Manopla")
        anelado([(s * .262 * K, -.030, .82, .045, .049), (s * .263 * K, -.034, .775, .043, .047), (s * .264 * K, -.036, .745, .040, .044)], "ferro_e", "mao" + L, G, "DorsoMao", r=.004)
        for k in range(4): bloco((s * .268 * K + s * .010, -.062 + k * .017, .728), (.010, .007, .014), FE, "dedosA" + L, "NoDedo")
        # perna: placas da coxa, joelho com bico, greva e bota pontuda
        x = s * .080 * KL; anelado([(x * 1.02, -.004, .70, .082, .092), (x * 1.02, -.004, .58, .080, .090), (x * 1.04, -.008, .52, .076, .084)], FE, "coxa" + L, G, "Coxote")
        kn = "canela" + L; anelado([(x * 1.05, -.016, .505, .062, .068), (x * 1.05, -.020, .465, .078, .086), (x * 1.05, -.014, .415, .066, .074)], FE, kn, G, "Joelheira"); cone((x * 1.05, -.090, .475), (0, -.8, .75), .034, .10, G, kn)
        anelado([(x * 1.06, .0, .40, .064, .072), (x * 1.06, .008, .28, .066, .076), (x * 1.07, .012, .15, .054, .064), (x * 1.07, .010, .10, .066, .078)], FE, kn, G, "Greva"); arame([(x * 1.06, -.078, .39), (x * 1.06, -.074, .28), (x * 1.07, -.060, .13)], .008, G, kn, "Quilha")
        xx = s * .090 * KL
        for k, (y, z, w, h_) in enumerate(((.075, .055, .060, .050), (-.02, .062, .066, .056), (-.10, .046, .058, .044), (-.165, .032, .042, .030))): bloco((xx, y, z), (w, .055, h_), FE if k % 2 else "ferro_e", "pe" + L, "Placa"); arame([(xx - w, y - .055, .012), (xx - w * .8, y - .056, z + h_), (xx + w * .8, y - .056, z + h_), (xx + w, y - .055, .012)], .005, G, "pe" + L)
        cone((xx, -.205, .030), (0, -1, .10), .040, .11, FE, "pe" + L)
        # placas do quadril e pano vermelho
        for k, z in enumerate((.80, .725, .65)): w_ = .070 + .008 * k; aba([[(s * (.135 + .012 * k) * K - w_ * .55 * s, -.142 - .012 * k, z), (s * (.215 + .014 * k) * K, -.030, z + .01)], [(s * (.140 + .012 * k) * K - w_ * .55 * s, -.158 - .014 * k, z - .055), (s * (.232 + .014 * k) * K, -.034, z - .050)], [(s * (.165 + .012 * k) * K - w_ * .2 * s, -.150 - .014 * k, z - .100), (s * (.234 + .014 * k) * K, -.050, z - .085)]], FE, .012, "Escarcela")
        q_ = lambda i, c, L=L: {"quadril": min(1, max(.25, (c.z - .55) / .3)), "coxa" + L: 1 - min(1, max(.25, (c.z - .55) / .3))}
        n_ = 6; V = [(s * (.125 + .115 * j / n_ + .02 * t) * K, (-.10 + .20 * j / n_) * (1 + .3 * t) + .012 * (-1) ** j, .84 - .46 * t - (.035 if j % 2 and t == 1 else 0)) for t in (0, .33, .66, 1) for j in range(n_ + 1)]; obj("PanoVermelho", V, [(i * 7 + j, i * 7 + j + 1, i * 7 + j + 8, i * 7 + j + 7) for i in range(3) for j in range(n_)], PL, "pano_verm", q_)
    # saiote escuro, cintos, tabardo
    n = 32; A = [[(x * (1 - .12 * k * (j % 2)), y * (1 - .12 * k * (j % 2)), z) for j, (x, y, z) in enumerate(anel(z, w * K / .84, f, f, n, 2.2))] for z, w, f, k in ((.86, .165, .120, 0), (.76, .190, .140, .6), (.60, .225, .175, 1), (.47, .250, .200, 1))]
    V, F, _ = aneis(A, n, (False, False)); ps = lambda i, c: {"quadril": (q := min(1, max(.35, (c.z - .50) / .25))), "coxa.L": (1 - q) * (k := min(1, max(0, .5 + c.x / .14))), "coxa.R": (1 - q) * (1 - k)}; obj("Saiote", V, F, PL, "malha", ps)
    for z, d in ((.905, 0), (.845, .010)): V, F, U = aneis([anel(z + h, w * K + d, .134 + d, .126 + d, 16, 2.4) for h, w in ((.018, .190), (.015, .196), (-.015, .196), (-.018, .190))], 16); obj("Cinto", V, F, PL, "marrom", "quadril"); arame([(a * .030 - .055 * (d > 0), -.146 - d, z + b * .022) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .006, G, "quadril", "Fivela", True)
    for x, l in ((-.095, .17), (.080, .13)): bloco((x, -.166, .83 - l / 2), (.013, .006, l / 2), "marrom", "quadril", "Tira"); bloco((x, -.170, .83 - l), (.016, .007, .014), G, "quadril", "Ponteira")
    H = [(.875, .090, -.158), (.76, .100, -.180), (.62, .112, -.205), (.48, .122, -.222), (.34, .128, -.228), (.235, .118, -.228)]; V = [(k * w, y + (.012 if k == 0 else 0) * -1, z) for z, w, y in H for k in (-1, 0, 1)] + [(0, -.232, .150)]; nV = len(H) * 3
    F = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(5) for j in range(2)] + [(15, 16, nV), (16, 17, nV)]; pt = lambda i, c: {"quadril": (q := min(1, max(.30, (c.z - .45) / .35))), "coxa.L": (1 - q) * (k := min(1, max(0, .5 + c.x / .22))), "coxa.R": (1 - q) * (1 - k)}
    obj("Tabardo", V, F, lambda c, q: (.5 + c.x / .262, min(.995, max(.005, (c.z - .150) / .725))), "tabardo", pt); obj("TabardoForro", [(x, y + .006, z) for x, y, z in V], F, PL, "pano_cinza", pt)
    # capa clara sobre o ombro esquerdo e capa cinza rasgada atrás
    def pc(i, c): k = min(.75, max(0, (c.x - .14) / .16)) * min(1, max(0, (c.z - .70) / .2)); return {"peito": 1 - k, "braco.L": k}
    casca([(1.350, .150, .122, .130), (1.300, .262, .160, .160), (1.20, .325, .182, .185), (1.05, .350, .200, .215), (.90, .365, .210, .240), (.74, .375, .215, .262)], 6, 176, PA, pc, "CapaClara", 18, .05, G)
    A = []
    for k in range(9): t = k / 8; A.append([((-1 + 2 * j / 10) * (.20 + .16 * t), .150 + .13 * t + .024 * (j % 2) * (.3 + t), 1.30 - 1.12 * t - (((j * 5) % 7) * .024 if k == 8 else 0)) for j in range(11)])
    pcp = lambda i, c: {"peito": min(1, max(0, (c.z - .70) / .3)), "quadril": 1 - min(1, max(0, (c.z - .70) / .3))}; obj("Capa", [p for a in A for p in a], [(k * 11 + j, k * 11 + j + 1, k * 11 + j + 12, k * 11 + j + 11) for k in range(8) for j in range(10)], PL, "pano_cinza", pcp); obj("CantoOuro", [(A[8][0][0], A[8][0][1] + .004, A[8][0][2]), (A[8][3][0], A[8][3][1] + .004, A[8][3][2]), (A[7][0][0], A[7][0][1] + .004, A[7][0][2])], [(0, 1, 2)], PL, G, "quadril")

# ---------- tico: bicho de pelúcia abraçado e laço na meia ----------
if "meialaco" in MAIS:
    for s, L in ((1, ".L"), (-1, ".R")): x = s * (.086 * KL + .064); [obj("LacoMeia" + L, [(x, -.010, .285), (x + .006, -.010 + d * .034, .285 + .020), (x + .006, -.010 + d * .034, .285 - .020)], [(0, 1, 2)], PL, "rosa", "canela" + L) for d in (-1, 1)]; bloco((x + .002, -.010, .285), (.006, .008, .008), "rosa", "canela" + L, "No")
if "pelucia" in MAIS:
    # casaco: vista com botões, bolsos com aba e punhos
    P_ = [(z, frente(max(z, TR[-1][0] + .001)) - .006) for z in (1.27, 1.10, .92, .78, .64)]; V, F, U = aneis([[(-.024, y, z), (.024, y, z), (.024, y - .010, z), (-.024, y - .010, z)] for z, y in P_], 4); obj("Vista", V, F, PL, "casacao", lambda i, c: {"peito": (k := min(1, max(0, (c.z - .84) / .18))), "quadril": 1 - k})
    for z in (1.22, 1.10, .98, .86): disco((0, frente(z) - .016, z), (0, -1, 0), ((-.002, .011), (.005, .010), (.007, .005)), "lilas", "Botao", "peito" if z > .9 else "quadril")
    for s, L in ((1, ".L"), (-1, ".R")):
        y = frente(.82, .10); bloco((s * .105, y - .004, .800), (.046, .010, .050), "casacao", "quadril", "Bolso"); bloco((s * .105, y - .014, .848), (.050, .008, .014), "casacao", "quadril", "Aba"); disco((s * .105, y - .024, .844), (0, -1, 0), ((-.002, .008), (.005, .006)), "lilas", "Botao", "quadril")
        anelado([(s * (.250 + .014 * t) * K, -.008 - .021 * t, .880 - .075 * t, .066 * KR, .072 * KR) for t in (0, 1)], "casacao", "antebraco" + L, None, "Punho"); aba([[(s * .006, -.076, 1.340), (s * .056, -.050, 1.362)], [(s * .036, -.112, 1.282), (s * .082, -.082, 1.312)]], "branco", .010, "GolaCamisa")
    # bicho de pelúcia: seguro pela patinha, pendurado ao lado da perna
    ox, oy, oz = -.264 * K, -.052, .690; mb = "mao.R"
    bola = lambda c, r, m, n=12, no="Pelucia": obj(no, *aneis([[(ox + c[0] + math.cos(math.tau * j / n) * r[0] * q, oy + c[1] + math.sin(math.tau * j / n) * r[1] * q, oz + c[2] + r[2] * h) for j in range(n)] for h, q in ((-1, .26), (-.80, .62), (-.45, .90), (0, 1), (.45, .90), (.80, .62), (1, .26))], n), m, mb, True)
    arame([(ox, oy, oz + .030), (ox - .012, oy - .004, oz - .030), (ox - .030, oy - .008, oz - .085)], .019, "branco", mb, "PataPresa"); cx_ = -.055
    bola((cx_, -.010, -.225), (.058, .048, .072), "branco"); bola((cx_, -.018, -.112), (.073, .064, .066), "branco"); bola((cx_, .004, -.100), (.083, .066, .076), "azul_bebe", 14, "CapuzPelucia")
    for s in (1, -1):
        cone((ox + cx_ + s * .052, oy, oz - .040), (s * .4, 0, 1), .028, .048, "azul_bebe", mb); bola((cx_ + s * .028, -.078, -.108), (.0110, .007, .0145), "rubi", 8, "Olho"); bola((cx_ + s * .031, -.0835, -.103), (.0034, .003, .0040), "branco", 6, "Brilho"); bola((cx_ + s * .046, -.070, -.130), (.012, .006, .007), "rosa", 8, "Bochecha"); bola((cx_ + s * .034, -.020, -.300), (.024, .030, .034), "branco", 9)
    bola((cx_ - .058, -.022, -.215), (.019, .020, .036), "branco", 9); arame([(ox + cx_ - .009, oy - .0815, oz - .131), (ox + cx_, oy - .083, oz - .126), (ox + cx_ + .009, oy - .0815, oz - .131)], .0024, "escuro", mb, "Boca")

# ---------- dama: máscara de metal com sorriso eterno e orelha torta; maya: machado de bombeiro ----------
if "mascarametal" in MAIS:
    nu, nv = 16, 18; V = []; U = []   # segue o perfil do rosto, do queixo à testa, com nariz e maçãs em relevo
    for i in range(nv + 1):
        h = -.012 + .312 * i / nv; q = max(.0, h); A_, B_ = next((a, b) for a, b in zip(PR, PR[1:]) if a[0] <= q <= b[0]); k = (q - A_[0]) / (B_[0] - A_[0]); w, f = ((A_[t] + (B_[t] - A_[t]) * k) for t in (1, 2)); w = max(w, .070)
        for j in range(nu + 1):
            u = -1 + 2 * j / nu; x = u * w * .93; y = -f * max(0, 1 - abs(u * .93) ** 2.7) ** (1 / 2.3) - .016 - .022 * math.exp(-(u / .15) ** 2 - ((h - .115) / .045) ** 2) - .008 * math.exp(-((abs(u) - .5) / .22) ** 2 - ((h - .10) / .04) ** 2)
            V.append((x * 1.04, y, QX + h)); U.append((.5 + .5 * u, .02 + .96 * i / nv))
    obj("MascaraMetal", V, [(i * (nu + 1) + j, i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j) for i in range(nv) for j in range(nu)], U, "mascara_m", "cabeca", True)
if "orelhatorta" in MAIS:
    for s in (1, -1):
        b = Vector((s * .172, .0, QX + .13)); aba([[tuple(b + Vector((0, -.022, -.030))), tuple(b + Vector((s * .004, .022, -.034)))], [tuple(b + Vector((s * .030, -.026, .010))), tuple(b + Vector((s * .036, .030, .004)))], [tuple(b + Vector((s * .060, -.010, .050))), tuple(b + Vector((s * .066, .034, .050)))], [tuple(b + Vector((s * .092, .026, .100))), tuple(b + Vector((s * .094, .032, .100)))]], "pele", .010, "OrelhaTorta")
        for o in bpy.data.objects:
            if o.name.startswith("OrelhaTorta"): [g.add(range(len(o.data.vertices)), 1, "REPLACE") for g in [o.vertex_groups.get("cabeca") or o.vertex_groups.new(name="cabeca")]]; o.vertex_groups.remove(o.vertex_groups["peito"]) if "peito" in o.vertex_groups else None
        [arame([(b.x + s * q, -.030, b.z + z), (b.x + s * (q + .012), -.030, b.z + z + .004)], .005, "metal", "cabeca", "Argolinha") for q, z in ((.036, .016), (.054, .038))]
if "machadoflor" in MAIS:
    x0 = -.266 * K; A, B_ = Vector((x0 + .004, .020, .80)), Vector((x0 - .035, -.200, .135)); d = (B_ - A).normalized(); A = A - d * .06; u = Vector((0, -1, 0)); u = (u - d * u.dot(d)).normalized(); l = d.cross(u); quad_ = lambda t, a, b: [tuple(A.lerp(B_, t) + u * a * i + l * b * j) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    V, F, U = aneis([quad_(t, a, b) for t, a, b in ((0, .020, .014), (.05, .015, .012), (.5, .013, .011), (.9, .016, .012), (1.0, .015, .012))], 4); obj("Cabo", V, F, PL, "madeira_m", "mao.R"); arame([tuple(A.lerp(B_, t) + u * .016 * math.cos(q) + l * .014 * math.sin(q)) for t, q in [(.10 + .12 * k / 24, k * 1.57) for k in range(25)]], .004, "vermelho", "mao.R", "Fita")
    H_ = A.lerp(B_, .93); C_ = [(-.075, -.030), (-.020, -.030), (.045, -.040), (.125, -.095), (.140, .0), (.125, .095), (.045, .040), (-.020, .030), (-.075, .030)]; V = [tuple(H_ + u * a + d * b + l * e) for e in (.012, -.012) for a, b in C_]; n = len(C_); obj("Lamina", V, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], [(.10 + (a + .075) / .215 * .85, .5 + b / .2) for _ in (0, 1) for a, b in C_], "machado", "mao.R")

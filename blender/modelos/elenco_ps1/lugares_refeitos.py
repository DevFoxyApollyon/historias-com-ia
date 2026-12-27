# Sala de aula, trigal e margem do rio, refeitos com objetos arredondados e luz de fim de tarde. Carregado por cenarios_reels.py.
def tubo_(P, r, m, n=7, v=1):   # cano que segue os pontos; r = raio ou lista de raios
    P = [Vector(p) for p in P]; R = r if isinstance(r, (list, tuple)) else [r] * len(P); A = []; ref = Vector((0, 0, 1))
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = ref - d * ref.dot(d); a = (a if a.length > .05 else Vector((1, 0, 0)) - d * d.x).normalized(); ref = a; b = d.cross(a); A.append([p + (a * math.cos(math.tau * k / n) + b * math.sin(math.tau * k / n)) * R[i] for k in range(n)])
    for a, b in zip(A, A[1:]): [q4([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], m, 1, v) for k in range(n)]
def torno(perfil, m, M=None, n=12, u=1, v=1):   # peça torneada: perfil = (raio, altura)
    M = M or Matrix(); A = [[M @ Vector((math.cos(math.tau * k / n) * r, math.sin(math.tau * k / n) * r, z)) for k in range(n)] for r, z in perfil]
    for a, b in zip(A, A[1:]): [q4([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], m, u, v) for k in range(n)]
def em(x, y, z, rx=0, ry=0, rz=0): return Matrix.Translation((x, y, z)) @ Euler([math.radians(a) for a in (rx, ry, rz)]).to_matrix().to_4x4()
def terreno(x0, x1, y0, y1, fn, m, nx=40, ny=20, u=1.0):   # chão com relevo: fn(x, y) = altura; u = repetições por metro
    me = bpy.data.meshes.new("terreno"); V = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny) for j in range(ny + 1) for i in range(nx + 1)]; F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    V = [(x, y, fn(x, y)) for x, y in V]; me.from_pydata(V, [], F); uv = me.uv_layers.new()
    for p in me.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): uv.data[li].uv = (V[vi][0] * u, V[vi][1] * u)
    me.materials.append(mat(m)); o = bpy.data.objects.new("terreno", me); cena.collection.objects.link(o); return V, F
def onda_(x, y, s=1.0): return (math.sin(x * 1.3 * s + y * .7) + math.sin(x * .57 * s - y * 1.1 + 2) + math.sin(x * 2.9 * s + y * 2.3 + 1) * .4) / 2.4
def chama_janela(m, cor, e):   # emissão lisa sem textura
    k = bpy.data.materials.new(m); k.use_nodes = True; p = k.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (0, 0, 0, 1); p.inputs["Emission Color"].default_value = (*cor, 1); p.inputs["Emission Strength"].default_value = e; return k
def disco_sol(x, y, z, r, cor=(1, .62, .34), e=5):
    n = 28; o = _obj("sol_", [(x + math.cos(math.tau * k / n) * r, y, z + math.sin(math.tau * k / n) * r) for k in range(n)], [tuple(range(n))], chama_janela("sol_", cor, e)); h = _obj("halo", [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [(0, 1, 2, 3)], _mistura("halo", cor, .02)); h.rotation_euler.x = math.pi / 2; h.location = (x, y - .4, z); h.scale = (r * 7, r * 7, 1); h.color = (1, 1, 1, .42); return o
def passaro(x, y, z, s=.3): [q4([(x, y, z), (x + k * s, y, z + s * .42), (x + k * s * 1.9, y, z + s * .20), (x + k * s * .9, y, z + s * .24)], "breu") for k in (-1, 1)]
def sol_baixo(x, y, z, e, cor=(1, .56, .30), sobe=5):   # luz que sai do sol desenhado no céu: contorno, sombra comprida, feixe na bruma
    d = Vector((-x, -y, -(z + sobe))); l = bpy.data.lights.new("sol_baixo", "SUN"); l.energy = e; l.color = cor; l.angle = math.radians(1.2); l.specular_factor = .12; o = bpy.data.objects.new("sol_baixo", l); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); cena.collection.objects.link(o)
def poca(x, y, rx, ry, z=.045):   # poça escura e lisa, com beira de lama; só espelha o céu de raspão
    if "poca" not in bpy.data.materials: m = bpy.data.materials.new("poca"); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (.020, .013, .018, 1); p.inputs["Roughness"].default_value = .05; p.inputs["Specular IOR Level"].default_value = .8
    n = 28; f = ruim(0, 6); R = [1 + .13 * math.sin(2 * math.tau * k / n + f) + .07 * math.sin(3 * math.tau * k / n + 2 * f) for k in range(n)]
    for e, dz, m in ((1.10, 0, "marrom"), (1, .004, bpy.data.materials["poca"])): _obj("poca_", [(x + math.cos(math.tau * k / n) * rx * R[k] * e, y + math.sin(math.tau * k / n) * ry * R[k] * e, z + dz) for k in range(n)], [tuple(range(n))], m if not isinstance(m, str) else mat(m))
def abobora(x, y, r=.2, z=0, g=0):
    n = 20; M = em(x, y, z, ruim(-8, 8), ruim(-8, 8), g); A = [[M @ Vector((math.cos(math.tau * k / n) * q * r * (1 if k % 2 else .90), math.sin(math.tau * k / n) * q * r * (1 if k % 2 else .90), h * r)) for k in range(n)] for q, h in ((.35, .02), (.85, .22), (1.05, .65), (.95, 1.10), (.55, 1.40), (.12, 1.36))]
    for a, b in zip(A, A[1:]): [q4([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], "laranja") for k in range(n)]
    tubo_([M @ Vector(p) for p in ((0, 0, 1.34 * r), (.05 * r, 0, 1.6 * r), (.25 * r, .1 * r, 1.75 * r))], [.12 * r, .09 * r, .07 * r], "verde_a", 6)
def fardo(x, y, r=.62, g=0):   # fardo de feno redondo
    M = em(x, y, r * .96, 90, 0, g); torno([(0, -.5), (r * .93, -.5), (r, -.42), (r, .42), (r * .93, .5), (0, .5)], "c_palha", M, 18, 1, 2)
    for z in (-.506, .506): tubo_([M @ Vector((math.cos(k * .75) * r * .9 * (1 - k / 34), math.sin(k * .75) * r * .9 * (1 - k / 34), z)) for k in range(32)], .012, "c_espiga", 3)
def bola(c, r, n=7):   # malha que só serve para espalhar folhas
    V = [Vector(c) + Vector((math.cos(math.tau * i / n) * math.sin(math.pi * j / 4), math.sin(math.tau * i / n) * math.sin(math.pi * j / 4), math.cos(math.pi * j / 4) * .8)) * r for j in range(5) for i in range(n)]; return V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(4) for i in range(n)]
def folhas_de(cs, dens, m1="v_hera", m2="v_hera2", t=.085):
    V, F = [], []
    for c, r in cs: v, f = bola(c, r); k = len(V); V += v; F += [tuple(q + k for q in w) for w in f]
    espalha(modelo(f"copa_{m1}{t}", [folhagem(9, .15, m1, t), folhagem(7, .13, m2, t), folhagem(8, .17, m1, t * .85)]), V, F, dens, 11, (.8, 1.5), True, .7)
def pato(x, y, z, s=1, g=0):
    M = em(x, y, z, 0, 0, g) @ Matrix.Diagonal((s, s, s, 1)); T = lambda P, r, m, n=7: tubo_([M @ Vector(p) for p in P], r, m, n); T([(-.24, 0, .13), (-.14, 0, .07), (0, 0, .05), (.12, 0, .07), (.17, 0, .11)], [.012, .06, .09, .07, .03], "couro"); T([(.13, 0, .08), (.17, 0, .18), (.17, 0, .25)], [.04, .026, .03], "verde_a"); T([(.13, 0, .26), (.18, 0, .27), (.22, 0, .26)], [.018, .042, .02], "verde_a"); T([(.21, 0, .255), (.28, 0, .245)], [.018, .010], "laranja", 5)
# ---------- bicicleta ----------
def bicicleta(x, y, g=0):
    M = em(x, y, 0, 6, 0, g); T = lambda P, r, m, n=7: tubo_([M @ Vector(p) for p in P], r, m, n)
    for a in (-.52, .52):
        C = lambda r, k, n=22: (a + r * math.cos(math.tau * k / n), 0, .335 + r * math.sin(math.tau * k / n)); T([C(.31, k) for k in range(23)], .021, "escuro", 6); T([C(.283, k) for k in range(23)], .009, "metal", 5); [T([(a, .02 * (-1) ** k, .335), C(.283, k, 16)], .0028, "metal", 3) for k in range(16)]; T([(a, -.05, .335), (a, .05, .335)], .024, "metal", 8)
        T([(a + .35 * math.cos(q), 0, .335 + .35 * math.sin(q)) for q in [math.radians(v) for v in range(20 if a > 0 else 10, 171, 15)]], .017, "vermelho", 5)   # para-lama
    pe, se, di, ca = (-.03, 0, .30), (-.17, 0, .74), (.36, 0, .80), (.385, 0, .70)
    for p, q, r in ((pe, se, .017), (se, di, .016), (pe, ca, .019), ((-.52, .035, .335), se, .010), ((-.52, -.035, .335), se, .010), ((-.52, .035, .335), pe, .011), ((-.52, -.035, .335), pe, .011)): T([p, q], r, "vermelho")
    [T([(.375, s * .01, .74), (.40, s * .045, .62), (.52, s * .045, .335)], .012, "vermelho") for s in (-1, 1)]; T([(.39, 0, .66), (.33, 0, .98)], .015, "metal")
    T([(.20, -.28, .97), (.27, -.24, 1.00), (.34, -.12, 1.01), (.335, 0, .985), (.34, .12, 1.01), (.27, .24, 1.00), (.20, .28, .97)], .011, "metal"); [T([(.20, s * .28, .97), (.11, s * .285, .955)], .018, "couro") for s in (-1, 1)]; T([se, (-.20, 0, .86)], .012, "metal")
    torno([(.0, .0), (.10, .0), (.115, .03), (.09, .06), (.0, .07)], "couro", M @ Matrix.Translation((-.235, 0, .86)) @ Matrix.Diagonal((1.15, .85, .8, 1)), 12); T([(-.18, 0, .885), (-.05, 0, .895)], [.05, .022], "couro")
    torno([(.0, .0), (.095, .0), (.095, .012), (.0, .012)], "metal", M @ em(-.03, -.045, .30, 90), 16); [T([(-.03, s * .06, .30), (-.03 + s * .10, s * .07, .30 - s * .13), (-.03 + s * .10, s * .15, .30 - s * .13)], .010, "metal", 5) for s in (-1, 1)]; [T([(-.03, -.05, .30 + s * .09), (-.52, -.05, .335 + s * .035)], .005, "escuro", 4) for s in (-1, 1)]
    for k in range(5): z = .80 + k * .052; w = .125 + k * .011; T([(.60 + dx * w, dy * w * 1.15, z) for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))], .010, "c_palha", 5)   # cesta de vime
    [T([(.60 + dx * .125, dy * .144, .80), (.60 + dx * .169, dy * .194, 1.01)], .007, "c_palha", 4) for dx in (-1, -.5, 0, .5, 1) for dy in (-1, -.5, 0, .5, 1) if abs(dx) == 1 or abs(dy) == 1]
    T([(-.72, .07, .72), (-.20, .07, .72), (-.20, -.07, .72), (-.72, -.07, .72), (-.72, .07, .72)], .008, "metal", 5); [T([(-.68, s * .07, .72), (-.52, s * .04, .335)], .007, "metal", 4) for s in (-1, 1)]; T([(-.10, .03, .28), (-.16, .20, .03)], .010, "metal", 5); torno([(.0, .0), (.05, .0), (.055, .05), (.0, .07)], "metal", M @ em(.47, 0, .90, 0, 90), 10)
# ---------- trigal ----------
def espiga_(n=5, h=1.25):   # pé de trigo: haste curva, grãos em duas fileiras e barbas
    V, F = [], []
    def q(a, b, c, d): k = len(V); V.extend((a, b, c, d)); F.append((k, k + 1, k + 2, k + 3))
    for _ in range(n):
        a = random.uniform(0, math.tau); o = Vector((random.uniform(-.09, .09), random.uniform(-.09, .09), 0)); t = h * random.uniform(.78, 1.12); D = Vector((math.cos(a), math.sin(a), 0)) * random.uniform(.05, .20); s = Vector((-math.sin(a), math.cos(a), 0)) * .0055; c = lambda k: o + D * k * k + Vector((0, 0, t * k - .06 * k ** 4))
        for i in range(4): q(c(i / 4) - s, c(i / 4) + s, c((i + 1) / 4) + s, c((i + 1) / 4) - s)
        fo = c(.45); q(fo, fo + s * 2, fo + D * 1.2 + Vector((0, 0, .16)), fo + D * 1.2 + Vector((0, 0, .15)))
        for i in range(6):
            p = c(.84 + i * .028); up = (c(1.0) - c(.84)).normalized(); w = s.normalized() * (.017 - i * .0015); e = D.normalized() * (.015 - i * .0013)
            for z in (w, -w, e, -e): q(p, p + z + up * .012, p + z * .7 + up * .046, p + up * .034)
            if i % 2 == 0: q(p + w * .6, p + w * .75, p + w * 3.2 + up * .15, p + w * 3.1 + up * .15); q(p - w * .6, p - w * .75, p - w * 3.2 + up * .15, p - w * 3.1 + up * .15)
    return V, F, "c_espiga"
def espantalho(x, y, g=0, e=1.0):
    """estacas amarradas, casaco rasgado com palha saindo, saco costurado no rosto, chapéu e um corvo no braço"""
    M = em(x, y, 0, -3, 4, g) @ Matrix.Diagonal((e, e, e, 1)); T = lambda P, r, m, n=8: tubo_([M @ Vector(p) for p in P], r, m, n); pal = lambda p, d, k=9, c=.17: [T([Vector(p), Vector(p) + (Vector(d) + Vector((ruim(-.5, .5), ruim(-.5, .5), ruim(-.3, .3)))).normalized() * c * ruim(.6, 1.2)], .006, "c_palha", 3) for _ in range(k)]
    T([(0, .06, 0), (.02, .06, 1.2), (0, .06, 2.05)], .045, "tronco"); T([(-.86, .05, 1.50), (0, .04, 1.56), (.88, .05, 1.47)], .034, "tronco"); [T([(-.07, .0, 1.50 + k * .025), (.07, .12, 1.56 + k * .02)], .012, "c_palha", 5) for k in range(3)]
    T([(0, 0, .74), (0, 0, .92), (0, 0, 1.15), (0, 0, 1.40), (0, 0, 1.60), (0, .01, 1.70)], [.25, .23, .185, .205, .175, .07], "pano", 12)
    for k in range(13): a = math.tau * k / 13; c = Vector((math.cos(a) * .245, math.sin(a) * .245, .76)); w = Vector((-math.sin(a), math.cos(a), 0)) * .055; q4([M @ (c - w), M @ (c + w), M @ (c + w * .5 + Vector((math.cos(a) * .04, math.sin(a) * .04, -ruim(.10, .34)))), M @ (c - w * .3 + Vector((0, 0, -ruim(.05, .22))))], "pano")   # barra em farrapos
    for s in (-1, 1):
        T([(s * .13, 0, 1.58), (s * .36, 0, 1.55), (s * .60, .01, 1.49), (s * .74, .02, 1.45)], [.095, .085, .088, .105], "pano", 9); pal((s * .74, .02, 1.45), (s, -.1, -.35), 22, .24)
        A = [(.13, 0, 1.58, .095), (.36, 0, 1.55, .085), (.60, .01, 1.49, .088), (.74, .02, 1.45, .105)]
        for k in range(8):   # franja que nasce dentro da manga
            x0 = .22 + k * .062; a_, b_ = next((p, q) for p, q in zip(A, A[1:]) if q[0] >= x0); u = (x0 - a_[0]) / (b_[0] - a_[0]); z = a_[2] + (b_[2] - a_[2]) * u - .045; c = Vector((s * x0, .0, z)); q4([M @ (c + Vector((-.036, 0, 0))), M @ (c + Vector((.036, 0, 0))), M @ (c + Vector((.014, -.01, -ruim(.12, .26)))), M @ (c + Vector((-.012, .01, -ruim(.12, .26))))], "pano")
        q4([M @ Vector(p) for p in ((s * .02, -.185, 1.63), (s * .15, -.175, 1.62), (s * .13, -.215, 1.36), (s * .03, -.212, 1.44))], "couro")
    [torno([(0, 0), (.020, 0), (.020, .012), (0, .012)], "osso", M @ em(.0, -.205 - (.0 if z > 1.2 else .01), z, 90), 8) for z in (1.36, 1.20, 1.04)]; q4([M @ Vector(p) for p in ((-.15, -.172, 1.04), (-.04, -.212, 1.03), (-.045, -.206, 1.16), (-.145, -.162, 1.17))], "vermelho"); T([(math.cos(math.tau * k / 14) * .236, math.sin(math.tau * k / 14) * .236, .92) for k in range(15)], .018, "c_palha", 6); T([(.03, -.236, .92), (.05, -.252, .84), (.055, -.258, .72)], .013, "c_palha", 5); pal((0, -.05, 1.66), (0, -1, .1), 12, .10)
    # cabeça: saco amarrado, rosto virado para a câmera, tombada
    H = M @ em(0, -.02, 1.70, -6, 13, 0); A = [(.05, .0), (.085, .03), (.165, .10), (.185, .20), (.165, .30), (.10, .37), (.0, .39)]; n = 16; P = [[H @ Vector((math.sin(math.tau * k / n) * r, -math.cos(math.tau * k / n) * r * .92, z)) for k in range(n + 1)] for r, z in A]; L = TX.setdefault(("c_rosto_pano", 0.0), ([], [], [])); K = TX.setdefault(("c_estopa", 0.0), ([], [], []))
    for j in range(len(P) - 1):
        for k in range(n):
            fr = k < 4 or k >= n - 4; X = L if fr else K; i0 = len(X[0]); kk = lambda c: .5 + ((c + n / 2) % n - n / 2) / 8 if c != n - 4 else 0.0; X[0].extend(tuple(p) for p in (P[j][k], P[j][k + 1], P[j + 1][k + 1], P[j + 1][k])); X[1].append((i0, i0 + 1, i0 + 2, i0 + 3)); a, b = (k / 8 + .5, (k + 1) / 8 + .5) if k < 4 else ((k - n) / 8 + .5, (k + 1 - n) / 8 + .5); X[2].extend(((a, A[j][1] / .39), (b, A[j][1] / .39), (b, A[j + 1][1] / .39), (a, A[j + 1][1] / .39)) if fr else ((0, 0), (1, 0), (1, 1), (0, 1)))
    HT = lambda P_, r, m, n=8: tubo_([H @ Vector(p) for p in P_], r, m, n); HT([(math.cos(math.tau * k / 10) * .075, math.sin(math.tau * k / 10) * .075, .015) for k in range(11)], .014, "c_palha", 5)
    torno([(.36, .27), (.30, .295), (.19, .31), (.165, .34), (.15, .47), (.09, .53), (.0, .52)], "c_palha", H @ em(0, .01, .02, 13, 5), 14); torno([(.36, .27), (.28, .28), (.0, .30)], "couro", H @ em(0, .01, .015, 13, 5), 14); torno([(.172, .33), (.166, .39)], "vermelho", H @ em(0, .01, .02, 13, 5), 14); [HT([(math.cos(a) * .17, math.sin(a) * .17, .27), (math.cos(a) * .21, math.sin(a) * .21, .27 - ruim(.07, .18))], .006, "c_palha", 3) for a in [ruim(-.45, math.pi + .45) for _ in range(26)]]
    C = M @ em(.55, .02, 1.60, 0, 0, 200); S = lambda P_, r, m, n=8: tubo_([C @ Vector(p) for p in P_], r, m, n)   # corvo
    S([(.15, 0, -.02), (.08, 0, .03), (0, 0, .08), (-.06, 0, .15)], [.010, .040, .055, .036], "breu"); S([(-.05, 0, .14), (-.08, 0, .19), (-.115, 0, .195)], [.034, .036, .012], "breu"); S([(-.11, 0, .192), (-.17, 0, .180)], [.013, .002], "chumbo", 5); [S([(.0, s * .02, .05), (-.01, s * .022, -.02)], .005, "chumbo", 4) for s in (-1, 1)]; [q4([C @ Vector(p) for p in ((-.03, s * .05, .13), (.09, s * .055, .07), (.20, s * .02, -.03), (.04, s * .058, .03))], "breu") for s in (-1, 1)]
def moinho(x, y, h=7.5):
    for sx in (-1, 1):
        for sy in (-1, 1): tubo_([(x + sx * .9, y + sy * .9, 0), (x + sx * .16, y + sy * .16, h)], .07, "breu", 4)
    for k in range(5): z = k * h / 5.6 + .5; w = .9 - (.74 * z / h); [tubo_([(x - w, y - w, z), (x + w, y - w, z + h / 5.6)], .035, "breu", 3), tubo_([(x + w, y - w, z), (x - w, y - w, z + h / 5.6)], .035, "breu", 3), tubo_([(x - w, y - w, z), (x + w, y - w, z)], .04, "breu", 3)]
    for k in range(12): a = math.tau * k / 12 + .1; c, s = math.cos(a), math.sin(a); q4([(x + c * .3 - s * .06, y - .5, h + .1 + s * .3 + c * .06), (x + c * .3 + s * .06, y - .45, h + .1 + s * .3 - c * .06), (x + c * 1.5 + s * .22, y - .4, h + .1 + s * 1.5 - c * .22), (x + c * 1.5 - s * .22, y - .55, h + .1 + s * 1.5 + c * .22)], "breu")
    q4([(x, y, h), (x + 1.7, y + .5, h - .2), (x + 2.1, y + .6, h + .7), (x + 1.5, y + .45, h + .4)], "breu")
def celeiro(x, y, e=1):
    w, d, h = 4.6 * e, 6 * e, 3.0 * e; cx(x, y, 0, w, d, h, "vinho", 5, 3); P = [(-w / 2 - .2, h - .1), (-w * .33, h + 1.3 * e), (0, h + 2.0 * e), (w * .33, h + 1.3 * e), (w / 2 + .2, h - .1)]
    for (a, b), (c, f) in zip(P, P[1:]): q4([(x + a, y - d / 2 - .3, b), (x + c, y - d / 2 - .3, f), (x + c, y + d / 2 + .3, f), (x + a, y + d / 2 + .3, b)], "breu", 3, 4); q4([(x + a * .95, y - d / 2 - .02, h), (x + c * .95, y - d / 2 - .02, h), (x + c * .95, y - d / 2 - .02, f), (x + a * .95, y - d / 2 - .02, b)], "vinho", 2, 1)
    cx(x, y - d / 2 - .05, 0, 1.7 * e, .08, 2.1 * e, "breu"); [cx(x, y - d / 2 - .10, z, 1.8 * e, .06, .10, "creme") for z in (0, 1.0 * e, 2.1 * e)]; cx(x, y - d / 2 - .08, h + .5 * e, .55 * e, .06, .6 * e, "laranja", emis=3); torno([(.95 * e, 0), (.95 * e, 5.2 * e), (.7 * e, 5.9 * e), (0, 6.2 * e)], "metal", em(x + w * .82, y, 0), 14)
def l_trigo(t):   # estrada de terra no meio do trigal, espantalho perto, sítio e moinho no horizonte
    morro = lambda x, y: .05 * onda_(x, y) + max(0, y - 20) ** 1.5 * .012 * (1 + .5 * math.sin(x * .07 + 1)); terreno(-60, 60, -8, 60, lambda x, y: morro(x, y) - .05, "c_terra", 60, 34, .5)
    for j in range(17): y0, y1 = -8 + j * 3.2, -4.8 + j * 3.2; c = lambda y: .012 * max(0, y) ** 1.7; w = .95; q4([(c(y0) - w, y0, morro(0, y0) + .035), (c(y0) + w, y0, morro(0, y0) + .035), (c(y1) + w, y1, morro(0, y1) + .035), (c(y1) - w, y1, morro(0, y1) + .035)], "c_trilha_carro", 1, 1)
    L = TX["c_trilha_carro", 0.0]; L[2][:] = [((v[1] + 8) * .4, 0 if i % 4 in (0, 3) else 1) for i, v in enumerate(L[0])]   # sulcos no sentido da estrada
    celeiro(-2.6, 42, 1.0); moinho(6.5, 34, 8.2); [passaro(x, 18, z, s) for x, z, s in ((1.6, 7.2, .22), (2.3, 7.6, .17), (3.1, 7.1, .20), (.8, 8.0, .14))]
    for k in range(9): y = .6 + k * 2.6; tubo_([(2.35 + .012 * y ** 1.7, y, 0), (2.35 + .012 * y ** 1.7 + ruim(-.05, .05), y, 1.02)], .045, "tronco", 6)
    [fio((2.35 + .012 * (.6 + k * 2.6) ** 1.7, .6 + k * 2.6, z), (2.35 + .012 * (3.2 + k * 2.6) ** 1.7, 3.2 + k * 2.6, z), .08, .006) for k in range(8) for z in (.55, .90)]
    [abobora(x, y, r, .02, g) for x, y, r, g in ((-1.02, 1.05, .17, 0), (-1.34, .98, .12, 40), (-.92, 1.42, .11, 80), (1.02, -.55, .15, 20), (1.22, -.30, .10, 70), (-1.10, -1.35, .16, 10))]; [fardo(x, y, r, g) for x, y, r, g in ((3.4, 9.5, .75, 35), (5.0, 12.5, .8, 10), (-3.6, 13, .8, 60))]
    for k in range(7):   # postes de luz acompanham a estrada até o sítio
        y = 5 + k * 6.5; x = -1.55 + .012 * y ** 1.7; z = morro(x, y); tubo_([(x, y, z), (x, y, z + 4.6)], [.085, .06], "tronco", 7); [tubo_([(x - w, y, z + h), (x + w, y, z + h)], .04, "tronco", 5) for w, h in ((.62, 4.25), (.45, 3.9))]; [torno([(.03, 0), (.045, .04), (.02, .11)], "chumbo", em(x + d, y, z + 4.28), 8) for d in (-.55, -.25, .25, .55)]
    [fio((-1.55 + .012 * (5 + k * 6.5) ** 1.7 + d, 5 + k * 6.5, 4.35 + morro(0, 5 + k * 6.5)), (-1.55 + .012 * (11.5 + k * 6.5) ** 1.7 + d, 11.5 + k * 6.5, 4.35 + morro(0, 11.5 + k * 6.5)), .35, .007, "breu") for k in range(6) for d in (-.55, .55)]
    M = em(-.84, 2.6, 0, 0, 5, -14); T = lambda P, r, m, n=7: tubo_([M @ Vector(p) for p in P], r, m, n); T([(0, 0, 0), (0, 0, 1.12)], .045, "tronco"); T([(-.10, -.05, .92), (.44, -.05, .95)], [.075, .075], "c_tabua", 4); T([(0, -.03, 1.08), (-.16, -.05, 1.06)], .012, "ferro", 5); torno([(.0, 0), (.055, 0), (.045, .13), (.06, .14), (.0, .19)], "ferro", M @ em(-.17, -.05, .86), 8); torno([(.040, .015), (.036, .125)], "creme", M @ em(-.17, -.05, .86), 8)   # placa com lampião
    _obj("chama", [tuple(M @ em(-.17, -.05, .87) @ Vector((math.cos(math.tau * k / 8) * .044, math.sin(math.tau * k / 8) * .044, h))) for h in (.02, .115) for k in range(8)], [(k, (k + 1) % 8, 8 + (k + 1) % 8, 8 + k) for k in range(8)], chama_janela("chama", (1, .58, .22), 7)); lampada(-1.02, 2.45, .95, 16, (1, .60, .28), .05)
    [passaro(x, y, .16 + z, .10) for x, y, z in ((-.5, 4.6, 0), (.2, 5.6, 0))]
    espantalho(-1.34, 1.75, 22, 1.06); monta(); lampada(-1.15, -.35, 1.80, 46, (1, .74, .52), .3); lampada(.6, -2.2, 1.9, 30, (1, .80, .66), .4)
    col = modelo("trigo_real", [espiga_(5, 1.05), espiga_(6, 1.12), espiga_(4, .95), espiga_(5, 1.0)]); perto = modelo("trigo_baixo", [espiga_(4, .55), espiga_(3, .48)])
    for s, (a, b) in enumerate(((-9, -1.0), (1.02, 9))): espalha(col, *RET(a, b, 2.45, 13), 30, 7 + s, (.8, 1.2), gira=.10); espalha(col, *RET(a, -1.95 if s == 0 else b, .2, 2.45), 30, 17 + s, (.8, 1.2), gira=.10)
    espalha(col, *RET(-1.0, .3, -2.9, -2.6), 0, 3); espalha(perto, *RET(-1.9, -1.1, .4, 2.0), 22, 5, (.7, 1.2), gira=.12); [espalha(col, *RET(a, b, 13, 34, .2), 9, 27 + a, (1.0, 1.5), gira=.10) for a, b in ((-20, -1.0), (4, 22))]; [espalha(perto, *RET(a, b, -3.4, .4), 26, 37 + a, (.7, 1.2), gira=.12) for a, b in ((-3, -1), (1, 3))]
    [poca(x, y, rx, ry, .048) for x, y, rx, ry in ((-.40, 2.6, .19, .7), (.52, 3.6, .2, .8))]; [espalha(modelo("papoula", [flor("vermelho", .75), flor("vermelho", .95), flor("branco", .7)]), *RET(a, b, -2.6, 8), 3.2, 61 + k, (.8, 1.15), gira=.12) for k, (a, b) in enumerate(((-3.4, -1.0), (1.05, 3.4)))]; matinho(-1.12, -.92, -3, 10, 30, .15, "v_capim", .0, True, 8); matinho(.92, 1.12, -3, 10, 30, .15, "v_capim", .0, True, 9); matinho(-.18, .18, -3, 12, 26, .09, "v_seco", .03, False); entulho(-1, 1, -3, 12, 5, .035, "c_terra", .03); disco_sol(-9, 57, 9.0, 1.9, (1, .50, .30), 3.2); sol_baixo(-9, 57, 9, 7)
# ---------- margem ----------
def agua_rio(x0, x1, y0, y1, z):   # água de verdade: escura, lisa, com ondinhas que quebram o reflexo do céu
    m = bpy.data.materials.new("agua_rio"); m.use_nodes = True; nt = m.node_tree; p = nt.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (.045, .035, .075, 1); p.inputs["Roughness"].default_value = .13; p.inputs["Specular IOR Level"].default_value = .9; p.inputs["Metallic"].default_value = .55; p.inputs["Emission Color"].default_value = (.34, .16, .17, 1); p.inputs["Emission Strength"].default_value = .22
    tc, mp, no, bu = (nt.nodes.new("ShaderNode" + n) for n in ("TexCoord", "Mapping", "TexNoise", "Bump")); mp.inputs["Scale"].default_value = (.55, 3.4, 1); no.inputs["Scale"].default_value = 1.5; no.inputs["Detail"].default_value = 3; bu.inputs["Strength"].default_value = .38; bu.inputs["Distance"].default_value = .25; L = nt.links; L.new(tc.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], no.inputs["Vector"]); L.new(no.outputs[0], bu.inputs["Height"]); L.new(bu.outputs[0], p.inputs["Normal"])
    for f, v in ((1, 0), (60, 1.1)): mp.inputs["Location"].default_value = (v * .3, v, 0); mp.inputs["Location"].keyframe_insert("default_value", frame=f)
    return _obj("rio_", [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m)
def taboa(n=5, h=1.1):   # junco com a ponta marrom
    V, F, _ = laminas(n + 4, h, "v_capim", .010, .035); return list(V), F, "v_capim"
def l_margem(t):   # caminho de terra na beira do rio, píer com barco, cidade acesa e ponte do outro lado
    alt = lambda x, y: (.045 * onda_(x, y, .8) if y < .7 else .012 * onda_(x, y) if y < 2.6 else -.42 * min(1, (y - 2.6) / .9)) + (max(0, -1.5 - y) * .05); V, F = terreno(-24, 24, -7, 3.8, alt, "c_grama", 96, 44, .55)
    borda = lambda x, s: (.72 if s < 0 else 2.52) + .13 * math.sin(x * 1.1 + s) + .07 * math.sin(x * 2.7 + s * 2)
    for i in range(96): a, b = -24 + i * .5, -23.5 + i * .5; q4([(a, borda(a, -1), .035), (b, borda(b, -1), .035), (b, borda(b, 1), .035), (a, borda(a, 1), .035)], "c_trilha_carro")
    L = TX["c_trilha_carro", 0.0]; L[2][:] = [(v[0] * .42, 0 if i % 4 < 2 else 1) for i, v in enumerate(L[0])]
    agua_rio(-90, 90, 3.0, 45, -.32); cx(0, 51, -1, 180, 12, 2.9, "c_pedra_muro", 60, 1); cx(0, 44.9, 1.80, 180, .5, .22, "c_concreto", 60, 1); cx(0, 44.85, -.6, 180, .3, .55, "breu", 60, 1)   # cais: a cidade fica em terra firme
    [cx(x, 45.0, 2.0, .10, .10, .75, "breu") for x in range(-44, 45, 2)]; cx(0, 45.0, 2.72, 90, .08, .08, "breu", 40, 1); [cx(x, 44.7, -.4, 1.2, .5, 2.2, "c_concreto") for x in range(-42, 43, 12)]
    for k in range(9): cx(2.35, 3.0 + k * .30, .10, 1.15, .24, .045, "c_tabua", 2, 1, R=(0, ruim(-1.5, 1.5), ruim(-2, 2)))   # píer
    [tubo_([(2.35 + s * .52, y, -.7), (2.35 + s * .52, y, z)], .055, "tronco", 7) for s in (-1, 1) for y, z in ((3.1, .55), (4.4, .62), (5.6, .70))]; [fio((2.35 + s * .52, 3.1, .48), (2.35 + s * .52, 4.4, .55), .12, .014, "c_palha") for s in (-1, 1)]
    n = 9; q = [(3.15 + math.cos(math.pi * k / (n - 1)) * -.0 + (k / (n - 1)) * 2.3, .40 * math.sin(math.pi * min(1, .12 + k / (n - 1) * .88)), .16 * abs(k / (n - 1) - .5) ** 1.4) for k in range(n)]   # barco a remo
    for (x0, w0, s0), (x1, w1, s1) in zip(q, q[1:]):
        for s in (-1, 1): q4([(x0, 4.7 + s * w0, .12 + s0), (x1, 4.7 + s * w1, .12 + s1), (x1, 4.7 + s * w1 * .6, -.32), (x0, 4.7 + s * w0 * .6, -.32)], "azul", 1, 1); tubo_([(x0, 4.7 + s * w0, .13 + s0), (x1, 4.7 + s * w1, .13 + s1)], .022, "creme", 5)
    [cx(x, 4.7, .0, .22, .72, .035, "c_tabua") for x in (3.8, 4.6)]; tubo_([(3.6, 4.3, .20), (5.1, 5.2, .10)], .018, "c_tabua", 5)
    BE = lambda s, y: .07 + s * (.50 + .02 * (.9 - y)) + .05 * math.sin(y * 3.1 + s) + .03 * math.sin(y * 7.3 + 2 * s); ZE = lambda y: .040 + max(0, .9 - y) * .012 + max(0, -1.5 - y) * .05   # beira torta do caminho
    bicicleta(-1.12, 2.18, 6)
    tubo_([(-2.20, 2.55, -.1), (-2.12, 2.52, .7), (-1.98, 2.50, 1.7), (-1.90, 2.45, 2.6), (-1.70, 2.35, 3.4)], [.30, .20, .16, .13, .09], "tronco", 10, 2); [tubo_([(-2.15, 2.5, .05), (-2.15 + math.cos(a) * .38, 2.5 + math.sin(a) * .38, .03), (-2.15 + math.cos(a) * .72, 2.5 + math.sin(a) * .72, -.05)], [.12, .07, .03], "tronco", 6) for a in (.3, 1.4, 2.6, 3.8, 5.0)]
    for P in ([(-1.96, 2.48, 1.9), (-1.3, 2.3, 2.55), (-.55, 2.1, 2.85), (.1, 1.95, 2.80)], [(-1.9, 2.45, 2.5), (-2.4, 2.2, 3.1), (-2.9, 2.0, 3.4)], [(-1.8, 2.4, 3.0), (-1.1, 2.6, 3.5), (-.3, 2.7, 3.75)], [(-.9, 2.18, 2.72), (-.6, 1.9, 2.55), (-.35, 1.75, 2.35)]): tubo_(P, [.085, .06, .04, .02][:len(P)], "tronco", 7)   # árvore que emoldura o alto
    for x, y, h, g in ((-.55, .62, .52, 4), (-.55, -.45, .55, -5), (-.62, -1.6, .54, 3), (.72, .62, .50, -4), (.78, -.5, .53, 5), (.86, -1.6, .55, -3)): tubo_([(x, y, -.05), (x + math.sin(math.radians(g)) * h, y, h)], .042, "c_tabua", 6)   # cerquinha do caminho que desce até a trilha
    [fio((a[0], a[1], .42), (b[0], b[1], .42), .10, .011, "c_palha") for a, b in (((-.55, .62), (-.55, -.45)), ((-.55, -.45), (-.62, -1.6)), ((.72, .62), (.78, -.5)), ((.78, -.5), (.86, -1.6)))]; [q4([(BE(-1, y), y, ZE(y)), (BE(1, y), y, ZE(y)), (BE(1, y - .2), y - .2, ZE(y - .2)), (BE(-1, y - .2), y - .2, ZE(y - .2))][::-1], "c_terra", 1, .2) for y in [.9 - k * .2 for k in range(38)]]
    T_ = TX["c_terra", 0.0]; T_[2][:] = [(v[0] * .8, v[1] * .8) for v in T_[0]]
    [pato(x, y, -.31, s_, g) for x, y, s_, g in ((-.2, 6.4, 1.15, 170), (.25, 6.9, 1.1, 175), (-.75, 7.0, .8, 165), (-1.0, 7.3, .75, 172))]; [tubo_([(x, y, -.36), (x, y, -.05)], [.16, .10], "vermelho", 9) for x, y in ((-3.4, 13), (6, 16))]; [tubo_([(x, y, -.05), (x, y, .25)], .03, "branco", 6) for x, y in ((-3.4, 13), (6, 16))]
    for x, y, e in ((-6.5, 25, 1.0), (1.2, 29, .8)):   # veleiros
        [q4([(x - 1.1 * e, y + s_ * .3, -.05), (x + 1.2 * e, y + s_ * .3, .05), (x + .8 * e, y + s_ * .1, -.35), (x - .8 * e, y + s_ * .1, -.35)], "creme") for s_ in (-1, 1)]; tubo_([(x, y, -.1), (x, y, 3.1 * e)], .035, "tronco", 5); q4([(x + .06, y, .35), (x + 1.05 * e, y, .35), (x + .5 * e, y + .1, 1.7 * e), (x + .06, y, 3.0 * e)], "branca"); q4([(x - .06, y, .4), (x - .85 * e, y, .3), (x - .45 * e, y + .1, 1.3 * e), (x - .06, y, 2.5 * e)], "vermelho")
    mochila_(-1.72, 1.95, .02, "marinho", 20); torno([(0, 0), (.11, 0), (.13, .22), (.12, .22), (0, .05)], "azul", em(1.95, 2.75, .03), 12); tubo_([(2.05, 3.1, .15), (2.35, 5.4, 1.65)], [.016, .006], "c_tabua", 5); fio((2.35, 5.4, 1.65), (2.5, 7.0, -.3), 0, .003, "branco")
    cx(-3.35, 2.25, .40, 1.5, .11, .045, "c_tabua", 3, 1); cx(-3.35, 2.12, .40, 1.5, .11, .045, "c_tabua", 3, 1); cx(-3.35, 1.99, .40, 1.5, .11, .045, "c_tabua", 3, 1); [cx(-3.35, 2.36 + k * .02, .56 + k * .14, 1.5, .04, .10, "c_tabua", 3, 1, R=(-10, 0, 0)) for k in range(3)]; [tubo_([(-3.35 + d, 2.40, .95), (-3.35 + d, 2.32, .42), (-3.35 + d, 1.95, .40), (-3.35 + d, 1.93, .02)], .022, "ferro", 6) for d in (-.62, .62)]; [tubo_([(-3.35 + d, 2.32, .42), (-3.35 + d, 2.38, .02)], .022, "ferro", 6) for d in (-.62, .62)]
    tubo_([(1.45, 2.60, 0), (1.45, 2.60, .25), (1.45, 2.60, 2.7), (1.45, 2.52, 2.92), (1.45, 2.34, 2.98)], [.075, .040, .032, .028, .024], "ferro", 9); torno([(.02, .10), (.15, .02), (.16, -.03), (.13, -.03)], "ferro", em(1.45, 2.30, 2.93), 12); torno([(.10, 0), (.085, -.07), (0, -.10)], "creme", em(1.45, 2.30, 2.91), 10); lampada(1.45, 2.20, 2.70, 48, (1, .72, .42), .10); _obj("lamp_", [(1.45 + math.cos(math.tau * k / 12) * .10, 2.30 + math.sin(math.tau * k / 12) * .10, 2.86 - (.03 if k % 2 else 0)) for k in range(12)], [tuple(range(12))], chama_janela("lamp_", (1, .74, .42), 9))
    monta()
    # outra margem (não faz sombra: o sol passa por cima da cidade): mata, cidade em três camadas, ponte de arcos, torre de energia, morros
    [cx(x, 56.3, 1.5, 9, 1, ruim(2.5, 4.4), "roxo", emis=.10) for x in range(-60, 61, 8)]
    for cam_, y, h0, h1, w in ((0, 54.5, 4.5, 9.5, 3.2), (1, 52.5, 2.6, 6.2, 2.6), (2, 50.5, 1.4, 3.4, 2.2)):
        for i in range(34):
            x = -46 + i * 2.75 + ruim(-.7, .7); h = ruim(h0, h1); ww = w * ruim(.7, 1.15); h += 1.6; cx(x, y, 1.6, ww, 1.5, h - 1.6, "c_predio_tarde", max(1, round(ww / 2)), max(1, round(h / 3)), .62 - cam_ * .10)
            if i % 4 == cam_: cx(x + .3, y, h - .4, .5, .5, .6, "breu"); tubo_([(x - .4, y, h - .4), (x - .4, y, h + 1.3)], .035, "breu", 3)
    for i in range(70): copa(-46 + i * 1.35, 46.6 + ruim(-.4, .4), 2.7, ruim(.8, 1.35), "folha", 1) if i % 2 else None
    for x in range(-48, 48, 6):   # ponte inteira, de um lado ao outro do quadro, com arcos e pilares na água
        P = [(x + 6 * k / 10, 33, .1 + 1.9 * math.sin(math.pi * k / 10)) for k in range(11)]; [tubo_([(a, 33 + d, b) for a, _, b in P], .15, "c_pedra", 5) for d in (-.5, .5)]; [tubo_([p, (p[0], 33, 2.5)], .07, "c_pedra", 4) for p in P[1:-1:2]]; cx(x, 33, -1, .75, 1.5, 3.5, "c_pedra", 1, 3); cx(x, 32.9, -.5, 1.1, 1.9, .55, "c_concreto")
    cx(0, 33, 2.45, 98, 1.5, .28, "c_concreto", 50, 1); [cx(x * .75, 32.3, 2.73, .05, .05, .42, "breu") for x in range(-64, 65)]; cx(0, 32.3, 3.13, 98, .06, .06, "breu", 40, 1); [(tubo_([(x, 32.4, 2.7), (x, 32.4, 4.2), (x, 32.1, 4.35)], .04, "breu", 4), cx(x, 32.0, 4.26, .24, .24, .12, "creme", emis=5)) for x in range(-45, 46, 6)]; [cx(x, 32.9, 2.73, 1.5, .7, .5, m) for x, m in ((-6.5, "vermelho"), (3.2, "azul"))]; [cx(x, 32.9, 3.2, .85, .6, .35, "breu") for x in (-6.5, 3.2)]
    for x in (13, 27):
        [tubo_([(x + s * 1.1, 47, 1.8), (x + s * .28, 47, 7), (x + s * .12, 47, 11)], .075, "breu", 4) for s in (-1, 1)]; [tubo_([(x - w, 47, z), (x + w, 47, z)], .06, "breu", 4) for z, w in ((7.2, 2.1), (8.8, 1.7), (10.3, 1.2))]; [tubo_([(x - s * (1.1 - k * .13), 47, 1.8 + k * .9), (x + s * (1.1 - (k + 1) * .13), 47, 1.8 + (k + 1) * .9)], .04, "breu", 3) for k in range(6) for s in (-1, 1)]
    [fio((13 + s, 47, z), (27 + s, 47, z), .8, .02, "breu") for z, w in ((7.2, 2.1), (8.8, 1.7), (10.3, 1.2)) for s in (-w, w)]; [passaro(x, 20, z, s) for x, z, s in ((-3.2, 6.3, .26), (-2.4, 6.7, .2), (-4.1, 6.9, .22), (3.0, 7.4, .18))]; monta(False)
    for k in range(17): z = -.29; y = 5 + k * 1.6; w = ruim(.25, 1.0) * (1 + k * .05); x = 5.2 * (y + 7.4) / 65 * .98 + ruim(-.35, .35) * (1 + k * .06); o = _obj("brilho", [(x - w, y, z), (x + w, y, z), (x + w * .7, y + .13 + k * .02, z), (x - w * .8, y + .13 + k * .02, z)], [(0, 1, 2, 3)], BRILHO.setdefault(0, None) or BRILHO.__setitem__(0, chama_janela("brilho", (1, .55, .32), 1.5)) or BRILHO[0])   # caminho de sol na água
    disco_sol(5.2, 57.5, 11.2, 1.5, (1, .52, .30), 3.6); sol_baixo(5.2, 57.5, 11.2, 7)
    folhas_de([((-1.3, 2.3, 2.9), .55), ((-.6, 2.1, 3.05), .5), ((0, 1.95, 2.95), .34), ((-2.3, 2.2, 3.3), .7), ((-1.6, 2.4, 3.7), .8), ((-.7, 2.6, 3.9), .65), ((-.35, 1.75, 2.5), .22), ((-2.9, 2.0, 3.0), .5)], 46); [poca(x, y, rx, ry, .046) for x, y, rx, ry in ((.35, 1.12, .42, .13), (1.75, 1.9, .5, .14), (-.05, -1.2, .20, .12))]; G = ([v for v in V], [f for f in F if V[f[0]][1] < .55 and not -.55 < V[f[0]][0] < .55]); capim = modelo("capim_m", [laminas(10, .13, "v_capim"), laminas(8, .19, "v_capim"), laminas(7, .11, "v_seco"), laminas(9, .15, "v_hera2")]); espalha(capim, *G, 62, 3, (.6, 1.35)); espalha(modelo("flor", [flor("branco"), flor("rosinha"), flor("amarelo_f")]), *G, 3.2, 12); espalha(capim, *RET(-12, 12, 2.55, 3.0, 0), 34, 5, (.7, 1.5)); espalha(capim, *RET(.64, 1.12, -4.2, .55, 0), 70, 31, (.7, 1.4)); espalha(capim, *RET(-.60, -.50, -3.6, .5, 0), 60, 32, (.5, .9)); entulho(-.45, .6, -4.2, .7, 16, .022, "c_pedra", .05); folhinha(-.5, .6, -4, .7, 7, "v_seco", .05)
    espalha(modelo("junco", [taboa(5, .85), taboa(4, 1.05)]), *RET(-9, -4.2, 2.95, 3.6, -.3), 9, 6, (.8, 1.2), gira=.06); espalha(modelo("junco", []), *RET(5.0, 10, 2.95, 3.5, -.3), 9, 7, (.8, 1.2), gira=.06); espalha(modelo("junco", []), *RET(-3.0, -1.7, -4.0, -3.6, 0), 8, 9, (.8, 1.0), gira=.08)
    espalha(modelo("junco", []), *RET(-1.9, -.95, -2.9, -2.3, 0), 14, 21, (.55, .8), gira=.10); espalha(modelo("junco", []), *RET(1.15, 1.9, -2.9, -2.3, 0), 14, 22, (.5, .75), gira=.10); espalha(modelo("flor_alta", [flor("rosinha", .42), flor("amarelo_f", .36), flor("branco", .40), flor("lilas", .45)]), *RET(-2.2, -.6, -2.6, .5, 0), 9, 23, (.7, 1.2)); espalha(modelo("flor_alta", []), *RET(.8, 2.4, -2.6, .5, 0), 9, 24, (.7, 1.2)); entulho(-.5, .6, -3, .7, 9, .04, "c_pedra", .05)
    entulho(-9, 9, 2.75, 3.25, 9, .12, "c_pedra", -.12); entulho(-9, 9, .8, 2.45, 5, .035, "c_pedra", .04); folhinha(-7, 7, .8, 2.4, 5, "v_seco", .045); folhas_(26, "v_seco", .15, .45, .014, area=(3, -2, 4))
BRILHO = {}
# ---------- trilha ----------
def l_trilha(t):   # trilha de terra entre o capim alto e a cerca, rio, ponte de treliça com trem, cidade no cais, sol baixo atrás
    meio = lambda y: .15 - (y + 10) * .072; meia = lambda y: 1.02 - (y + 10) * .012; B = lambda s, y: meio(y) + s * meia(y) + .07 * math.sin(y * 1.9 + s) + .04 * math.sin(y * 5.3 + 2 * s)
    alt = lambda x, y: (.05 * onda_(x, y, .7) + .05) * min(1, max(0, abs(x - meio(y)) - meia(y)) / .5) - .55 * max(0, min(1, (y - 12) / 1.6)); V, F = terreno(-18, 18, -7, 14, alt, "c_grama", 72, 42, .55)
    [q4([(B(-1, y), y, .012), (B(-1, y + .25), y + .25, .012), (B(1, y + .25), y + .25, .012), (B(1, y), y, .012)][::-1], "c_terra", 2, .25) for y in [-7 + k * .25 for k in range(78)]]
    T_ = TX["c_terra", 0.0]; T_[2][:] = [(v[0] * .8, v[1] * .8) for v in T_[0]]
    for s in (-.42, .42):   # sulco das rodas, mais escuro e úmido
        [q4([(meio(y) + s - .11, y, .017), (meio(y + .25) + s - .11, y + .25, .017), (meio(y + .25) + s + .11, y + .25, .017), (meio(y) + s + .11, y, .017)][::-1], "marrom", .3, .3) for y in [1.2 + k * .25 for k in range(44)]]
    for k in range(9):   # cerca de mourão com arame
        y = -1.6 + k * 1.55; x = B(-1, y) - .34; tubo_([(x, y, -.1), (x + ruim(-.05, .05), y, .95)], [.055, .045], "c_tabua", 7); torno([(.0, .97), (.055, .94), (.05, .90)], "tronco", em(x, y, 0), 7)
        if k < 8: x1 = B(-1, y + 1.55) - .34; [fio((x, y, z), (x1, y + 1.55, z), .05, .006, "ferro") for z in (.42, .78)]
    agua_rio(-90, 90, 12.6, 47, -.30); ponte_(38); monta()
    cx(0, 51.5, -1, 180, 9, 2.6, "c_pedra_muro", 60, 1); cx(0, 46.9, 1.5, 180, .5, .22, "c_concreto", 60, 1); [cx(x, 47, 1.7, .10, .10, .7, "breu") for x in range(-40, 41, 2)]; cx(0, 47, 2.36, 90, .07, .07, "breu", 40, 1)
    for cam_, y, h0, h1, w in ((0, 55, 5, 10.5, 3.4), (1, 53, 3, 6.8, 2.7), (2, 51, 1.8, 4.0, 2.3)):
        for i in range(30):
            x = -40 + i * 2.75 + ruim(-.7, .7); h = ruim(h0, h1); ww = w * ruim(.7, 1.15); cx(x, y, 1.5, ww, 1.5, h, "c_predio_tarde", max(1, round(ww / 2)), max(1, round(h / 3)), .60 - cam_ * .10)
            if i % 4 == cam_: cx(x + .3, y, h + 1.4, .5, .5, .6, "breu"); tubo_([(x - .4, y, h + 1.4), (x - .4, y, h + 3)], .035, "breu", 3)
    [copa(-40 + i * 2.4, 48.2, 2.3, ruim(.8, 1.4), "folha", 1) for i in range(34)]
    for x, y, e in ((-9.5, 26, 1.0), (2.6, 30, .8)):   # veleiros
        [q4([(x - 1.1 * e, y + s_ * .3, -.05), (x + 1.2 * e, y + s_ * .3, .05), (x + .8 * e, y + s_ * .1, -.35), (x - .8 * e, y + s_ * .1, -.35)], "creme") for s_ in (-1, 1)]; tubo_([(x, y, -.1), (x, y, 3.1 * e)], .035, "tronco", 5); q4([(x + .06, y, .35), (x + 1.05 * e, y, .35), (x + .5 * e, y + .1, 1.7 * e), (x + .06, y, 3.0 * e)], "branca"); q4([(x - .06, y, .4), (x - .85 * e, y, .3), (x - .45 * e, y + .1, 1.3 * e), (x - .06, y, 2.5 * e)], "creme")
    monta(False); disco_sol(-5.6, 57, 12.4, 1.9, (1, .60, .26), 3.6); sol_baixo(-5.6, 57, 12.4, 6, (1, .58, .30), 4)
    tubo_([(2.55, 4.6, -.1), (2.48, 4.55, 1.1), (2.60, 4.5, 2.3), (2.45, 4.4, 3.4)], [.30, .20, .15, .10], "tronco", 9, 2); [tubo_(P, [.09, .06, .03], "tronco", 6) for P in ([(2.55, 4.5, 2.2), (1.9, 4.2, 2.9), (1.2, 4.0, 3.2)], [(2.5, 4.5, 2.8), (3.2, 4.3, 3.5), (3.7, 4.2, 3.8)], [(2.45, 4.4, 3.3), (2.1, 4.3, 3.9), (1.7, 4.2, 4.2)])]
    folhas_de([((1.8, 4.2, 3.2), .65), ((1.15, 4.0, 3.35), .5), ((2.5, 4.3, 3.8), .9), ((3.4, 4.2, 3.9), .8), ((1.9, 4.2, 4.3), .7), ((2.9, 4.3, 4.6), .7)], 40, "v_seco", "v_hera2", .10)
    [torno([(0, 0), (.02, 0), (.02, .10), (.075, .10), (.055, .15), (.0, .17)], "vermelho" if k % 2 else "creme", em(2.2 + math.cos(k * 1.7) * .34, 4.4 + math.sin(k * 1.7) * .3, .02), 8) for k in range(5)]   # cogumelos no pé da árvore
    mochila_(-.98, .72, .02, "vermelho", 25); livro_(-.74, .58, .02, "azul", 35); poca(-.75, 2.9, .22, .34, .020)
    [passaro(x, 24, z, s_) for x, z, s_ in ((1.2, 8.6, .26), (2.1, 9.0, .2), (.5, 9.3, .22), (3.0, 8.4, .18))]; monta()
    G = (V, [f for f in F if V[f[0]][1] < 11.6 and abs(V[f[0]][0] + .25 - meio(V[f[0]][1])) > meia(V[f[0]][1]) + .28]); capim = modelo("capim_t", [laminas(10, .15, "v_capim"), laminas(8, .22, "v_capim"), laminas(7, .13, "v_seco"), laminas(9, .17, "v_hera2")]); espalha(capim, *G, 46, 3, (.6, 1.4)); espalha(modelo("flor_t", [flor("branco", .2), flor("amarelo_f", .22), flor("rosinha", .2), flor("lilas", .26)]), *G, 4.5, 12)
    alto = modelo("alto_t", [laminas(10, .95, "v_capim", .013, .16), laminas(9, 1.15, "v_capim", .012, .14), laminas(8, 1.05, "v_seco", .012, .18), laminas(9, .85, "v_hera2", .013, .16)]); espalha(alto, *RET(1.55, 6.5, 2.4, 11.5, 0), 15, 6, (.7, 1.25), gira=.10); espalha(alto, *RET(-7, -3.0, 2.0, 11.5, 0), 9, 7, (.5, .9), gira=.10); espalha(modelo("taboa_t", [taboa(5, 1.1), taboa(4, 1.3)]), *RET(-6, 6, 11.4, 12.5, 0), 4, 8, (.8, 1.2), gira=.06)
    for s in (-1, 1): R_ = [(B(s, y) + s * .02, y) for y in [-5 + k * .5 for k in range(34)]]; VB = [(x + d, y, .0) for x, y in R_ for d in (-.09, .13)]; espalha(capim, VB, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(33)], 70, 20 + s, (.5, 1.0))
    entulho(-.9, .9, -3.5, 6, 7, .03, "c_pedra", .01); entulho(-1.4, 1.6, -1, 8, .5, .06, "c_pedra", .0); folhinha(-1.6, 2.8, -3, 8, 6, "v_seco", .055); folhas_(26, "v_seco", .12, .45, .014, area=(3, -2, 4))
# ---------- sala de aula ----------
def mochila_(x, y, z, m, g=0): M = em(x, y, z, 0, 0, g); torno([(.0, .0), (.13, .0), (.15, .06), (.145, .24), (.10, .34), (.0, .37)], m, M @ Matrix.Diagonal((1.05, .68, 1, 1)), 12); torno([(.0, .0), (.10, .0), (.105, .12), (.0, .15)], m, M @ em(0, -.085, .03) @ Matrix.Diagonal((1, .5, 1, 1)), 10); tubo_([M @ Vector(p) for p in ((-.03, 0, .36), (0, 0, .42), (.03, 0, .36))], .011, "escuro", 5)
def livro_(x, y, z, m, g=0, w=.17, d=.23, h=.028): cx(x, y, z, w, d, h, m, R=(0, 0, g)); cx(x + .004, y - .002, z + h * .18, w * .97, d * 1.004, h * .64, "creme", R=(0, 0, g))
def troca_lado():   # o que está encostado numa parede lateral passa para a outra
    for V, _, _ in TX.values(): V[:] = [(-p[0], p[1], p[2]) if abs(p[0]) > 3.6 else p for p in V]
def l_sala(t):   # sala antiga no fim da tarde: janelões à esquerda com sol entrando, madeira, mapa, estante
    chao("c_tabua", 4.4, -5, 9, 0, 8, 12); q4([(-4.4, -5, 3.1), (4.4, -5, 3.1), (4.4, 9, 3.1), (-4.4, 9, 3.1)], "c_teto", 7, 11); q4([(-4.4, 8, .95), (4.4, 8, .95), (4.4, 8, 3.1), (-4.4, 8, 3.1)], "parede", 4, 1); q4([(4.38, -5, .95), (4.38, 8, .95), (4.38, 8, 3.1), (4.38, -5, 3.1)], "parede", 7, 1); q4([(-4.38, -5, 2.65), (-4.38, 8, 2.65), (-4.38, 8, 3.1), (-4.38, -5, 3.1)], "parede", 7, .3)
    q4([(-4.4, 7.98, 0), (4.4, 7.98, 0), (4.4, 7.98, .95), (-4.4, 7.98, .95)], "verde_a", 6, 1); q4([(4.36, -5, 0), (4.36, 8, 0), (4.36, 8, .95), (4.36, -5, .95)], "verde_a", 9, 1); q4([(-4.36, -5, 0), (-4.36, 8, 0), (-4.36, 8, .95), (-4.36, -5, .95)], "verde_a", 9, 1)
    q4([(-4.9, -5, .8), (-4.9, 9, .8), (-4.9, 9, 2.8), (-4.9, -5, 2.8)], "creme", 1, 1, 2.1); troca_lado(); monta(False)   # céu claro lá fora
    for z, h, d in ((.95, .07, .05), (0, .12, .04), (3.0, .10, .06)): cx(0, 7.96, z, 8.8, d, h, "madeira", 12, 1); cx(4.34, 1.5, z, d, 13, h, "madeira", 16, 1); cx(-4.34, 1.5, z, d, 13, h, "madeira", 16, 1)
    for k in range(5):   # janelões com caixilho, peitoril, vaso e cortina
        y = -2.6 + k * 2.4; cx(-4.38, y + 1.2, .95, .12, .42, 1.75, "parede"); [cx(-4.38, y + dy, .97, .07, .05, 1.68, "madeira") for dy in (-.98, -.33, .33, .98)]; [cx(-4.38, y, z, .07, 2.0, .05, "madeira", 3, 1) for z in (.97, 1.95, 2.62)]; cx(-4.28, y, .93, .26, 2.05, .05, "madeira", 3, 1)
        for s in (-1, 1):
            for j in range(6): yy = y + s * (1.02 - j * .055); q4([(-4.22 + .05 * (j % 2), yy, .82), (-4.22 + .05 * ((j + 1) % 2), yy - s * .055, .82), (-4.22 + .03 * ((j + 1) % 2), yy - s * .05, 2.72), (-4.22 + .03 * (j % 2), yy, 2.72)], "creme")
        tubo_([(-4.20, y - 1.12, 2.74), (-4.20, y + 1.12, 2.74)], .018, "ferro", 6)
        if k % 2: torno([(.055, 0), (.08, .13), (.085, .14), (.0, .13)], "telha", em(-4.24, y - .3, .98), 10)
        cx(-4.22, y, .16, .10, 1.5, .62, "creme", 12, 1); [cx(-4.16, y - .70 + j * .155, .18, .05, .07, .58, "branca") for j in range(10)]   # radiador
    cx(0, 7.92, .98, 5.2, .07, 1.42, "madeira", 6, 1); q4([(-2.52, 7.875, 1.04), (2.52, 7.875, 1.04), (2.52, 7.875, 2.34), (-2.52, 7.875, 2.34)], "c_lousa_cheia"); cx(0, 7.82, .96, 5.0, .12, .035, "madeira", 6, 1); [tubo_([(x, 7.80, 1.005), (x + .07, 7.80, 1.005)], .008, m, 5) for x, m in ((-1.2, "branco"), (-.9, "branco"), (.4, "amarelo_f"), (.8, "rosinha"))]; cx(1.4, 7.80, .995, .16, .06, .05, "madeira")
    torno([(.21, 0), (.215, .05), (.19, .06), (.0, .045)], "escuro", em(0, 7.90, 2.72, 90), 20); oval(0, 7.838, 2.72, .175, .175, "c_relogio"); cx(-3.45, 7.94, 1.30, 1.25, .03, .85, "c_mapa"); [tubo_([(-4.1, 7.92, z), (-2.8, 7.92, z)], .018, "madeira", 6) for z in (1.29, 2.16)]; cx(3.45, 7.94, 1.30, 1.2, .03, .82, "c_mural"); cx(2.9, 7.93, 2.45, .30, .10, .24, "madeira"); cx(2.9, 7.87, 2.48, .22, .02, .18, "escuro")
    cx(0, 6.35, .72, 1.7, .72, .05, "c_tabua", 3, 1); cx(0, 6.02, .10, 1.6, .04, .62, "madeira", 3, 1); [cx(s * .72, 6.35, 0, .14, .62, .72, "madeira") for s in (-1, 1)]; [livro_(-.55 + ruim(-.01, .01), 6.3, .77 + j * .03, m, ruim(-9, 9)) for j, m in enumerate(("vermelho", "azul", "verde", "vinho"))]; torno([(.0, .0), (.09, .0), (.09, .012), (.012, .02), (.012, .07)], "ferro", em(.55, 6.3, .77), 12); torno([(.02, -.13), (.09, -.09), (.13, 0), (.09, .09), (.02, .13)], "c_mapa", em(.55, 6.3, .98, 0, 20), 14); torno([(.0, .0), (.04, .0), (.045, .11), (.0, .02)], "vermelho", em(.15, 6.2, .77), 10); cx(-.1, 6.2, .772, .22, .30, .008, "branca", R=(0, 0, 8))
    cx(4.10, 5.2, 0, .46, 2.0, .06, "madeira"); [cx(4.10, 5.2 + s * .98, 0, .46, .05, 1.9, "madeira") for s in (-1, 1)]
    for z in (.45, .90, 1.35, 1.86):
        cx(4.10, 5.2, z, .46, 2.0, .04, "madeira", 3, 1); y = 4.3
        while y < 6.0 and z < 1.8: w = ruim(.04, .08); h = ruim(.24, .34); cx(4.02, y, z + .04, .24, w, h, random.choice(("vermelho", "azul", "vinho", "verde", "creme", "marrom", "marinho")), R=(ruim(-3, 3), 0, 0)); y += w + .006
    torno([(.10, 0), (.13, .20), (.0, .19)], "telha", em(4.1, 4.6, 1.90), 10); torno([(.15, 0), (.17, .36), (.15, .36), (.0, .04)], "metal", em(3.95, 7.4, 0), 12); [tubo_([(3.7 + k * .1, 7.86, .02), (3.72 + k * .1, 7.9, 1.25)], .012, "c_tabua", 5) for k in range(2)]
    cx(4.35, 1.4, 0, .06, 1.05, 2.15, "madeira", 2, 2); cx(4.31, 1.4, 1.35, .03, .5, .55, "creme", emis=.5); torno([(.0, .0), (.03, .0), (.03, .03), (.0, .04)], "ouro", em(4.29, 1.0, 1.05, 0, -90), 8); cx(4.33, -1.4, 1.65, .05, 2.6, .10, "madeira", 4, 1); [(tubo_([(4.30, -2.5 + k * .45, 1.70), (4.20, -2.5 + k * .45, 1.68), (4.19, -2.5 + k * .45, 1.74)], .012, "ferro", 5), mochila_(4.16, -2.5 + k * .45, 1.24, ("vermelho", "marinho", "verde")[k % 3], 90) if k % 2 == 0 else None) for k in range(5)]
    for x in (-2.1, 2.1):   # ventiladores de teto
        tubo_([(x, 3.0, 3.1), (x, 3.0, 2.72)], .018, "ferro", 6); torno([(.0, 0), (.09, .01), (.10, .06), (.03, .10)], "madeira", em(x, 3.0, 2.64), 12); [cx(x + math.cos(math.radians(a)) * .42, 3.0 + math.sin(math.radians(a)) * .42, 2.68, .64, .13, .014, "madeira", 2, 1, R=(8, 0, a)) for a in (20, 110, 200, 290)]
    for y in (.6, 5.0):
        for x in (-2.1, 2.1): cx(x, y, 2.86, 1.5, .26, .07, "branco", emis=1.55); [fio((x + s * .6, y, 3.1), (x + s * .6, y, 2.93), 0, .006, "ferro") for s in (-1, 1)]
    troca_lado()   # janelas do lado para onde a câmera olha
    for i in (-2, -1, 1, 2):
        for j in range(3):
            X, Y = i * 1.15 + ruim(-.03, .03), 1.4 + j * 1.6; carteira(X, Y, 180 + ruim(-2, 2)); cx(X, Y, .56, .54, .36, .02, "ferro"); [livro_(X + ruim(-.1, .1), Y, .60 + k * .03, random.choice(("vermelho", "azul", "vinho", "verde"))) for k in range(random.randint(0, 2))]
            cx(X + .02, Y, .752, .20, .27, .010, "branca", R=(0, 0, ruim(-14, 14))); cx(X - .16, Y + .05, .752, .035, .16, .03, random.choice(("vermelho", "azul", "amarelo_f"))) if (i + j) % 2 else livro_(X - .17, Y + .02, .752, ("vinho", "verde", "azul")[j], ruim(-12, 12)); tubo_([(X + .13, Y - .08, .760), (X + .19, Y + .06, .760)], .005, "amarelo_f", 4)
            if (i * 2 + j) % 3 == 0: mochila_(X + .36, Y - .28, 0, ("marinho", "vermelho", "verde", "couro")[(i + j) % 4], ruim(-40, 40))
    carteira(0, -.02, 180); cx(.02, .0, .752, .30, .22, .012, "branca", R=(0, 0, 6)); cx(-.17, .05, .752, .05, .17, .035, "azul"); tubo_([(.15, -.06, .762), (.21, .08, .762)], .005, "amarelo_f", 4); mochila_(.42, -.42, 0, "marinho", 25); papel(-3, 3, 0, 6, 6); monta()
    [espalha(modelo("vaso", [folhagem(16, .13, "v_hera", .10), folhagem(12, .11, "v_hera2", .09)]), *RET(x - .05, x + .05, y - .05, y + .05, z), 300, 4, (.8, 1.2)) for x, y, z in ((4.24, -.5, 1.12), (4.24, 4.3, 1.12), (-4.1, 4.6, 2.10))]
    for k in range(5): y = -2.6 + k * 2.4; feixe((7.4, y + .6, 4.4), (1.2, y - .7, .1), 8500, (1, .70, .40), 30, .03)   # sol atravessando cada janela
    folhas_(60, "creme", .02, .08, .004, area=(2.4, -1.5, 3.5)); lampada(1.9, -1.9, 1.9, 30, (1, .82, .62), .5)

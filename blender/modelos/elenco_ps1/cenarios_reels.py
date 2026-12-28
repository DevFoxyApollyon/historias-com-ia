# Cenários no estilo dos reels de referência + uma cena do elenco em cada um. Carregado dentro de anima.py (usa mat, camera, Boneco, sentar...).
# Uso: blender -b -P anima.py -- c_<cena> <out> [passo]; salva também o cenário vazio em blender/biblioteca/cenarios/<cena>.blend
TX = {}   # malha acumulada por material: um objeto por textura deixa o arquivo leve
def q4(V, m, u=1, v=1, emis=0.0):
    L = TX.setdefault((m, emis), ([], [], [])); n = len(L[0]); L[0].extend(tuple(p) for p in V); L[1].append(tuple(range(n, n + 4))); L[2].extend(((0, 0), (u, 0), (u, v), (0, v)))
def cx(x, y, z, w, d, h, m, u=1, v=1, emis=0.0, R=None):
    P = [Vector((sx * w / 2, sy * d / 2, sz * h)) for sz in (0, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    if R: M = Euler([math.radians(a) for a in R]).to_matrix(); P = [M @ p for p in P]
    P = [p + Vector((x, y, z)) for p in P]
    for a, b, c, e, uu, vv in ((0, 1, 5, 4, u, v), (1, 2, 6, 5, max(1, u * d / w) if u > 1 else u, v), (2, 3, 7, 6, u, v), (3, 0, 4, 7, max(1, u * d / w) if u > 1 else u, v), (4, 5, 6, 7, u, 1), (3, 2, 1, 0, u, 1)): q4([P[a], P[b], P[c], P[e]], m, uu, vv, emis)
def oval(x, y, z, rx, rz, m, emis=0.0, R=0):   # disco de frente para a câmera com a textura inteira
    n = 14; c, s = math.cos(math.radians(R)), math.sin(math.radians(R)); L = TX.setdefault((m, emis), ([], [], [])); k = len(L[0]); T = [(math.cos(math.tau * i / n), math.sin(math.tau * i / n)) for i in range(n)]
    L[0].extend((x + a * rx * c - b * rz * s, y, z + a * rx * s + b * rz * c) for a, b in T); L[1].append(tuple(range(k, k + n))); L[2].extend((.5 + .5 * a, .5 + .5 * b) for a, b in T)
def monta(sombra=True):
    for (m, e), (V, F, U) in TX.items():
        me = bpy.data.meshes.new("cen_" + m); me.from_pydata(V, [], F); uv = me.uv_layers.new()
        for p in me.polygons:
            for li, vi in zip(p.loop_indices, p.vertices): uv.data[li].uv = U[vi]
        tubo_ = m == "branco" and e >= 1.5 and not PLANO.startswith("c_g47_") and max(min((Vector(V[a[1]]) - Vector(V[a[0]])).length, (Vector(V[a[2]]) - Vector(V[a[1]])).length) for a in F) < .95   # painel de luz do teto vira luminária de tubos
        if tubo_: luminaria(me, 0); m, e = "c_luminaria", e * 1.15
        me.materials.append(mat(m, emis=e)); o = bpy.data.objects.new("cen_" + m, me); cena.collection.objects.link(o); o.visible_shadow = sombra
    TX.clear()
def lampada(x, y, z, e, cor=(1, 1, 1), r=.3): l = bpy.data.lights.new("lampada", "POINT"); l.energy = e; l.color = cor; l.shadow_soft_size = r; o = bpy.data.objects.new("lampada", l); o.location = (x, y, z); cena.collection.objects.link(o)
def fio(a, b, cai=.5, e=.012, m="ferro"):
    a, b = Vector(a), Vector(b); P = [a.lerp(b, k / 8) - Vector((0, 0, cai * 4 * (k / 8) * (1 - k / 8))) for k in range(9)]; s = (b - a).cross(Vector((0, 0, 1))).normalized() * e
    for p, q in zip(P, P[1:]): q4([p - Vector((0, 0, e)), q - Vector((0, 0, e)), q + Vector((0, 0, e)), p + Vector((0, 0, e))], m); q4([p - s, q - s, q + s, p + s], m)
def poste(x, y, h=6.2, lado=1): cx(x, y, 0, .2, .2, h, "c_concreto", 1, 5); [cx(x, y, h - .5 - k * .5, 1.5, .09, .09, "ferro") for k in range(2)]; cx(x + lado * .2, y - .05, h - 1.9, .34, .34, .6, "c_concreto"); cx(x + lado * .6, y, h - 1.3, 1.1, .06, .06, "ferro"); cx(x + lado * 1.1, y, h - 1.38, .4, .16, .09, "branco")
COPAS = []
def copa(x, y, z, r, m="c_copa", n=3):
    if y < 25 and r > .16 and m in ("c_copa", "folha", "c_outono") and not QUEM_C.startswith("g47_"): COPAS.append(((x, y, z + .1 * r), r * 1.12, m == "c_outono", y > 7)); r *= .74   # miolo menor: por fora só folha
    for k in range(n):
        a = math.tau * k / n + x; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r * random.uniform(.62, .85), location=(x + math.cos(a) * r * .5, y + math.sin(a) * r * .4, z + random.uniform(-.2, .4) * r)); o = bpy.context.object; o.name = "copa"; o.data.materials.append(COPA.setdefault(m, None) or COPA.__setitem__(m, mat(m)) or COPA[m])
        for v in o.data.vertices: v.co *= random.uniform(.84, 1.12)
COPA = {}
def tronco_(x, y, h, r=.13, tomba=0): cx(x, y, 0, r * 2, r * 2, h, "tronco", 1, 3, R=(0, tomba, 0)); cx(x, y, h * .62, r, r, h * .5, "tronco", 1, 2, R=(0, tomba + 34, 0)); cx(x, y, h * .66, r, r, h * .46, "tronco", 1, 2, R=(0, tomba - 38, 0))
def chao(m, x=30, y0=-10, y1=58, z=0, u=30, v=34): q4([(-x, y0, z), (x, y0, z), (x, y1, z), (-x, y1, z)], m, u, v)
def folhas_(n, m, v0, v1, tam=.02, cubo=False, area=(2.4, -1.6, 3.5)):   # partículas: folha, bolha, cinza (v negativo sobe)
    mt = mat(m, emis=.8)
    for _ in range(n):
        NEVE.append((random.uniform(-area[0], area[0]), random.uniform(area[1], area[2]), random.uniform(0, 4), random.uniform(v0, v1))); t = tam * random.uniform(.5, 1.5)
        if cubo: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=t); o = bpy.context.object; o.name = "floco"; o.data.materials.append(mt)
        else: quad([(-t, 0, 0), (t, 0, t * .4), (t * .8, 0, t * 1.5), (-t * .6, 0, t * 1.2)], mt, 1, 1); cena.collection.objects[-1].name = "floco"
def capinzal(x0, x1, y0, y1, n, h, m):
    for _ in range(n):
        x, y, t = random.uniform(x0, x1), random.uniform(y0, y1), random.uniform(.7, 1.15) * h; i = random.uniform(-.12, .12) * h; q4([(x - .014, y, 0), (x + .014, y, 0), (x + i + .008, y, t), (x + i - .004, y, t)], m)
def braco_c(x, y, z, h, tomba=0, m="c_cera", e=.055, gira=0):   # braço que sai do chão, mão aberta
    M = Euler((math.radians(gira), math.radians(tomba), 0)).to_matrix(); p = lambda a, b, c: Vector((x, y, z)) + M @ Vector((a, b, c)); cx(x, y, z, e, e, h, m, 1, 3, R=(gira, tomba, 0)); q = p(0, 0, h); cx(*q, e * 1.8, e * .7, e * 2, m, R=(gira, tomba, 0))
    for k in range(4): q = p((k - 1.5) * e * .5, 0, h + e * 1.9); cx(*q, e * .32, e * .32, e * 2.1, m, R=(gira, tomba + (k - 1.5) * 13, 0))
    q = p(e * .8, 0, h + e * .5); cx(*q, e * .32, e * .32, e * 1.5, m, R=(gira, tomba + 50, 0))
# ---------- lugares ----------
def l_escola(t):   # alameda com árvores e o prédio do relógio
    chao("c_terra", 40); q4([(-1.9, -10, .01), (1.9, -10, .01), (1.9, 26, .01), (-1.9, 26, .01)], "c_concreto", 3, 26); cx(0, 30, 0, 26, 6, 7.6, "c_escola", 3, 1); cx(0, 28, 0, 5, 4, 10, "c_escola", .5, 1); cx(0, 30, 7.6, 26.6, 6.6, .3, "c_concreto", 10, 1); cx(0, 28, 10, 5.4, 4.4, .3, "c_concreto"); oval(0, 25.95, 8.9, .75, .75, "c_relogio"); cx(0, 25.9, 0, 2.6, .2, 2.7, "escuro"); [cx(k * .62, 25.78, 0, .06, .06, 2.7, "branco") for k in (-2, -1, 0, 1, 2)]; cx(0, 25.2, 2.8, 4, 2.2, .2, "c_concreto")
    for s in (-1, 1):
        for i in range(6): y = 1.5 + i * 4; tronco_(s * 3.0, y, 2.5, .15, s * 3); copa(s * 3.1, y, 3.6, 1.6, "c_copa" if t != "outono" else "c_outono"); copa(s * 2.4, y + 2, .25, .4, "folha", 2)
        cx(s * 2.05, 8, 0, .16, 34, .2, "c_concreto", 1, 1); [poste_jardim(s * 1.72, y, e) for y, e in ((2.2, 70), (8.5, 60), (15, 0.1))]
    monta()
def abrigo(x, y, giro=0, noite=False):   # ponto de ônibus coberto
    v = "c_verde_metal"
    for dx in (-1.3, 1.3):
        for dy in (0, 1.1): cx(x + dx, y + dy, 0, .08, .08, 2.35, v)
    cx(x, y + 1.15, .25, 2.6, .05, .85, "c_tabua", 3, 1); cx(x, y + .5, 2.35, 3.0, 1.7, .1, "c_tabua", 4, 1); cx(x, y + 1.15, 1.12, 2.6, .07, .07, v); cx(x, y + 1.15, 2.1, 2.6, .07, .07, v); cx(x, y + .78, .40, 2.3, .5, .06, "c_tabua", 3, 1); [cx(x + d, y + .8, 0, .3, .4, .40, "chumbo") for d in (-.9, .9)]
def l_ponto(t):   # rua de lado: casa, muro de blocos e o ponto
    chao("c_concreto", 40, -1.4, 8, 0, 30, 4); chao("c_asfalto", 40, -14, -1.6, -.12, 20, 4); cx(0, -1.5, -.12, 60, .2, .14, "c_faixa", 30, 1); [cx(k * 3, -5, -.12, 1.6, .14, .01, "c_faixa") for k in range(-6, 7)]
    cx(-6, 2.4, 0, 9.0, .3, 1.5, "c_bloco", 5, 1); cx(8.2, 2.4, 0, 9.0, .3, 1.5, "c_bloco", 5, 1); casa_frente(-1.32, 3.5, 4.95, 5.3, "c_parede_a", 1, .55); casa_frente(3.65, 3.5, 4.95, 5.7, "c_tijolinho", 2, .55); tronco_(-5.2, 3.6, 3.6, .2, 5); copa(-5.2, 3.8, 4.6, 1.8); copa(5.5, 3.6, .9, 1.0, "folha")
    abrigo(.2, 1.0); cx(-1.6, 1.4, 0, .4, .4, .7, "chumbo"); poste(4.4, .6); [fio((-20, .6, 5.8 - k * .3), (4.4, .6, 5.8 - k * .3), .5) for k in range(3)]; monta(); folhas_de(VASOS, 120, "v_hera", "v_hera2", .055); VASOS.clear(); lampada(.2, .55, 2.15, 26 if t != "noite" else 1, (1, .80, .55), .2)
    if t == "noite": lampada(.2, .9, 2.1, 60, (.8, 1, .92)); cx(.2, 1.0, 2.28, 1.2, .16, .05, "branco", emis=3); monta()
def onibus(x, y): cx(x, y, .38, 2.2, 7.5, 2.4, "c_onibus", 1, 1); q4([(x - 1.1, y - 3.76, .38), (x + 1.1, y - 3.76, .38), (x + 1.1, y - 3.76, 2.78), (x - 1.1, y - 3.76, 2.78)], "c_onibus_tras"); cx(x, y, 2.78, 2.0, 7.2, .12, "branco"); [cx(x + s * .98, y + d, 0, .28, .85, .85, "escuro") for s in (-1, 1) for d in (-2.3, 2.3)]
def l_onibus(t):   # calçada em profundidade com o ônibus parado
    q4([(-3, -10, 0), (1.3, -10, 0), (1.3, 60, 0), (-3, 60, 0)], "c_concreto", 4, 60); q4([(1.3, -10, -.12), (12, -10, -.12), (12, 60, -.12), (1.3, 60, -.12)], "c_asfalto", 5, 34); cx(1.35, 25, -.12, .16, 70, .14, "c_faixa", 1, 1); chao("c_grama", 60, -10, 60, -.2)
    for i in range(12): cx(-3.0, -5 + i * 4, 0, .3, 4, 1.6, "c_bloco", 1, 1); casa_(-1, i * 5.6, 5.3, 4.9 + i % 3 * .3, ("c_parede_c", "c_tijolinho", "c_parede_b", "c_parede_a")[i % 4], i, None, .5) if i < 9 else None
    for y in (4.2, 6.6): cx(-.3, y, 0, .08, .08, 2.6, "c_verde_metal"); cx(-2.2, y, 0, .08, .08, 2.6, "c_verde_metal")
    cx(-1.2, 5.4, 2.6, 2.6, 3.2, .1, "c_tabua", 3, 1); cx(-2.3, 5.4, .3, .06, 2.4, 1.0, "c_tabua", 3, 1); cx(-1.9, 5.4, .4, .5, 2.2, .06, "c_tabua", 2, 1); cx(-1.3, 8.2, 0, .7, .7, 1.8, "c_maquina"); cx(-2.3, 3.4, 0, .4, .4, .75, "chumbo")
    for i in range(6): poste(1.0, 9 + i * 9, 6.4, 1); [fio((1.0 + k, 9 + i * 9, 6), (1.0 + k, 18 + i * 9, 6), .5) for k in (-.6, 0, .6)]
    onibus(2.9, 9.5); tronco_(-2.7, 1.2, 3.0, .16, 10); copa(-2.3, 2.0, 3.9, 1.1); monta()
def ponte_(y, z=4.2, m="cinza"):
    for zz, e in ((z, .30), (z + 2.2, .14)): cx(0, y, zz, 90, 1.2, e, m, 30, 1)
    for i in range(-15, 16): x = i * 3.0; cx(x, y - .5, z, .12, .12, 2.6, m, R=(0, 32, 0)); cx(x + 3, y - .5, z, .12, .12, 2.6, m, R=(0, -32, 0))
    for i in range(-4, 5): cx(i * 10, y, -2, 1.3, 1.3, z + 2, m, 1, 3)
def galho_(a, b, r0, r1, m="tronco", n=9):   # galho redondo e torto, com nós
    a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat("Z", "Y").to_matrix(); A = []; k = 9; R = random.Random(int(a.x * 100))
    for i in range(k + 1): t = i / k; c = a.lerp(b, t) + Vector((0, .02 * math.sin(t * 7), .012 * math.sin(t * 9 + 1))); r = (r0 + (r1 - r0) * t) * (1 + .10 * R.uniform(-1, 1)); A.append([c + q @ Vector((math.cos(math.tau * j / n) * r, math.sin(math.tau * j / n) * r, 0)) for j in range(n)])
    for i in range(k): [q4([A[i][j], A[i][(j + 1) % n], A[i + 1][(j + 1) % n], A[i + 1][j]], m, .4, .5) for j in range(n)]
def l_galho(t):   # gato na árvore: galho em primeiro plano, copa e casa atrás
    chao("c_concreto", 40, -10, 60, -3.4); cx(.45, .30, -3.4, .34, .34, 5.2, "tronco", 1, 5, R=(0, 6, 0)); [galho_((.95, .20, -.10), (-1.45, .16, -.20), .15, .10), galho_((-.62, .17, -.17), (-1.05, .30, .28), .055, .02), galho_((-.95, .16, -.18), (-1.3, .02, -.42), .045, .015)]; cx(.8, .3, .1, .16, .16, 2.0, "tronco", 1, 3, R=(0, 34, 0)); cx(-.75, .22, -.05, .09, .09, .9, "tronco", 1, 2, R=(0, -60, 0))
    for x, y, z, r in ((-1.0, 1.9, 1.0, 1.0), (.4, 2.4, 1.6, 1.3), (1.6, 1.8, .7, .9), (-.9, 1.2, -.9, .5), (1.4, 1.1, -.8, .5), (-.2, 3.0, .6, 1.0)): copa(x, y, z, r)
    cx(2.5, 9, -3.4, 7, 4, 4.6, "c_casa_b", 2, 1); monta()
def l_aptos(t):   # terraço com blocos de apartamento
    chao("c_concreto", 30, -8, 3); cx(0, 3, 0, 40, .1, .1, "metal", 20, 1); cx(0, 3, 1.05, 40, .08, .08, "metal", 20, 1); [cx(k * .25, 3, 0, .035, .035, 1.05, "metal") for k in range(-24, 25)]
    for i, (x, y, h) in enumerate(((-9, 26, 9), (3, 22, 6.5), (15, 28, 11), (-20, 34, 13), (9, 40, 12))): cx(x, y, -8, 10, 6, h + 8, "c_aptos_rosa" if t == "dia" and i % 2 else "c_aptos", 1, 2)
    monta()
def l_olhos(t):   # parede escura cheia de olhos que observam
    chao("c_treva", 12, -8, 4, 0, 6, 6); q4([(-8, 3, 0), (8, 3, 0), (8, 3, 8), (-8, 3, 8)], "c_treva", 6, 4)
    for i in range(-5, 6):
        for j in range(5): cx(i * .8, 2.8, .1 + j * .95, .62, .3, .74, "escuro")
    for x, z, r, g in ((0, 2.72, .62, 0), (-1.02, 2.40, .42, -9), (1.0, 2.42, .44, 12), (-.75, 3.12, .30, 10), (.85, 3.16, .30, -14), (-.95, 1.72, .26, 24), (1.05, 1.66, .28, -18), (0, 3.45, .34, 4), (-1.3, 1.05, .30, 0), (1.35, 1.0, .30, 8)): oval(x, 2.2 + abs(x) * .1, z, r, r * .60, "c_olho", .55, g)
    monta(); lampada(-1.1, -2.2, 2.4, 70, (.86, .9, 1), .4); lampada(1.6, .9, 2.6, 60, (.7, .8, 1), .3)
def l_passarela(t):   # passarela à noite, prédios e a árvore preta
    q4([(-1.5, -8, 0), (1.5, -8, 0), (1.5, 40, 0), (-1.5, 40, 0)], "c_concreto", 2, 26)
    for s in (-1, 1): cx(s * 1.5, 15, 1.1, .07, 46, .07, "ferro"); cx(s * 1.5, 15, .15, .05, 46, .05, "ferro"); [cx(s * 1.5, -7 + i * .35, 0, .035, .035, 1.1, "ferro") for i in range(100)]; [cx(s * (6 + i % 3 * 2), 8 + i * 5, -12, 5, 4.4, 20 + i * 1.6 % 9, "c_cidade", 1, 3, .7) for i in range(8)]
    for a in range(11): cx(.3, 13, 4 + a * .1, .30, .30, 4.6, "breu", R=(random.uniform(-20, 20), -95 + a * 19, 0))
    cx(.3, 13, -5, .7, .7, 10, "breu"); [copa(random.uniform(-2.8, 3.2), 13, random.uniform(5.2, 8), 1.0, "breu", 2) for _ in range(9)]; monta(); lampada(-1.0, -2.2, 2.2, 75, (.9, .93, 1), .4)
def l_vagao(t):   # vagão branco com bancos, barras e alças
    q4([(-1.35, -5, 0), (1.35, -5, 0), (1.35, 16, 0), (-1.35, 16, 0)], "piso", 2, 14); q4([(-1.35, -5, 2.4), (1.35, -5, 2.4), (1.35, 16, 2.4), (-1.35, 16, 2.4)], "c_teto", 2, 14); q4([(-1.35, 16, 0), (1.35, 16, 0), (1.35, 16, 2.4), (-1.35, 16, 2.4)], "c_vagao")
    for s in (-1, 1): q4([(s * 1.35, -5, 0), (s * 1.35, 16, 0), (s * 1.35, 16, 2.4), (s * 1.35, -5, 2.4)], "c_vagao", 11, 1); cx(s * 1.1, 5.5, .32, .5, 19, .14, "marinho", 1, 1); cx(s * 1.28, 5.5, .46, .12, 19, .5, "marinho"); cx(s * .75, 5.5, 2.05, .04, 21, .04, "metal"); [(cx(s * .75, -4 + i * .55, 1.80, .02, .02, .25, "branco"), cx(s * .75, -4 + i * .55, 1.70, .11, .03, .11, "branco")) for i in range(34)]; [cx(s * .82, -3 + i * 2.4, 0, .04, .04, 2.4, "metal") for i in range(8)]
    q4([(-.22, -5, 2.38), (.22, -5, 2.38), (.22, 16, 2.38), (-.22, 16, 2.38)], "branco", 1, 1, 2.4); monta(False)
def l_plataforma(t):   # plataforma com o trem parado atrás
    chao("piso", 14, -8, 2.2, 0, 12, 5); cx(0, 2.1, 0, 28, .3, .02, "amarelo" if 0 else "c_trigo", 20, 1); cx(0, 4.2, -.6, 27, 3, 3.6, "c_trem", 4, 1); cx(0, 6, -1, 30, .2, 7, "c_treva", 6, 1); q4([(-14, -8, 3.3), (14, -8, 3.3), (14, 2.4, 3.3), (-14, 2.4, 3.3)], "c_teto", 14, 5); [cx(x, .9, 0, .34, .34, 3.3, "c_verde_metal", 1, 3) for x in (-3.2, 3.2)]; [cx(x, .3, 3.2, 1.6, .2, .06, "branco", emis=2.6) for x in (-4, -1.2, 1.6, 4.4)]; monta(False)
def l_escada(t, maos=False):   # escada rolante do shopping subindo ao fundo
    chao("piso", 12, -8, 2.0, 0, 9, 9); n = 30; dy, dz = .42, .26
    for i in range(n): y, z = 2.0 + i * dy, i * dz; q4([(-.62, y, z), (.62, y, z), (.62, y, z + dz), (-.62, y, z + dz)], "c_degrau", 2, 1); q4([(-.62, y, z + dz), (.62, y, z + dz), (.62, y + dy, z + dz), (-.62, y + dy, z + dz)], "c_degrau", 2, 1)
    Y, Z = 2.0 + n * dy, n * dz
    for s in (-1, 1):
        a = s * .66; q4([(a, 1.0, 0), (a, Y, Z - .1), (a, Y, Z + .95), (a, 1.6, .92)], "metal", 6, 1); q4([(a - .10, 1.4, .95), (a + .10, 1.4, .95), (a + .10, Y, Z + 1.0), (a - .10, Y, Z + 1.0)], "escuro", 1, 20); q4([(s * .82, 1.0, 0), (s * .82, Y, Z), (s * 5, Y, Z), (s * 5, 1.0, 0)], "c_cinza_az" if maos else "metal", 4, 8); cx(s * .74, 1.2, 0, .2, 1.0, .9, "metal"); q4([(s * .60, 1.4, .30), (s * .60, Y, Z + .30), (s * .60, Y, Z + .36), (s * .60, 1.4, .36)], "branco", 1, 1, 2)
        if maos:
            for i in range(46): y = 2.4 + (i % 23) * .52; braco_c(s * (1.0 + (i // 23) * .55 + random.uniform(-.1, .12)), y, (y - 1.0) / dy * dz * .94, random.uniform(.6, 1.25), random.uniform(-16, 16) - s * 9, e=.10)
        else: cx(s * 4, 9, 0, 3, 14, 3.2, "c_vitrine", 1, 1); cx(s * 4, 9, 4.6, 3, 14, 3, "c_vitrine", 1, 1)
    cx(0, Y + 3, 0, 14, 5, Z, "c_concreto", 6, 4); cx(0, Y + 5.4, Z, 14, .2, 5, "branca" if not maos else "c_cinza_az", 4, 2); cx(0, Y + 4.8, Z + .2, 3, .1, 2.4, "branco", emis=1.8)
    for i in range(-5, 6): cx(i * .9, 8, 10.6, .07, 24, .10, "cinza", 1, 1)
    for i in range(20): cx(0, -3 + i * 1.1, 10.6, 10, .07, .10, "cinza", 1, 1)
    q4([(-6, -5, 10.9), (6, -5, 10.9), (6, 24, 10.9), (-6, 24, 10.9)], "c_treva" if maos else "branco", 6, 12, .0 if maos else .9); monta(False)
    if maos: lampada(0, -1.6, 3.2, 150, (1, .86, .8), .4); lampada(0, 6, 5.5, 420, (1, .74, .66), .6)
def l_maos(t): l_escada(t, True)
def l_casa(t):   # quintal ao entardecer, janelas acesas
    chao("c_asfalto", 30, -8, 3); cx(-4.6, 8, 0, 6.4, 5, 5.0, "c_casa_tarde", 2, 1); q4([(-8.2, 5.2, 4.9), (-1.0, 5.2, 4.9), (-1.6, 8, 6.4), (-7.6, 8, 6.4)], "telha", 4, 1); cx(4.8, 10, 0, 8, 5, 3.4, "c_casa_tarde", 3, 1); cx(4.8, 10, 3.4, 8.6, 5.6, .3, "telha", 4, 1); cx(0, 4.6, 0, 26, .2, 1.05, "c_bloco", 14, 1); poste(2.6, 4.0); [fio((2.6, 4, 6 - k * .3), (-20, 9, 6 - k * .3), .6) for k in range(3)]; monta()
def l_amarelo(t):   # salas amarelas vazias, luz fluorescente
    chao("c_carpete", 12, -6, 24, 0, 12, 16); q4([(-12, -6, 2.7), (12, -6, 2.7), (12, 24, 2.7), (-12, 24, 2.7)], "c_teto", 20, 24)
    for x, y, w, d in ((-3.4, 3, 2.6, .3), (3.1, 5, 2.0, .3), (-1.6, 8, .4, 4), (2.6, 11, 4, .3), (-5, 13, 6, .3), (0, 20, 22, .3), (-2.35, 0, .3, 6), (4.2, 0, .3, 10), (1.2, 14, .5, .5)): cx(x, y, 0, w, d, 2.7, "c_papel", max(1, round(max(w, d) / 1.4)), 2)
    for x in (-3, 0, 3):
        for y in range(-3, 20, 3): q4([(x - .55, y, 2.68), (x + .55, y, 2.68), (x + .55, y + .6, 2.68), (x - .55, y + .6, 2.68)], "branco", 1, 1, 2.0)
    monta(False)
def l_quartinho(t):   # encostado na parede debaixo da janela, sombra grande
    chao("c_tabua", 8, -6, .6, 0, 6, 4); q4([(-6, .6, 0), (6, .6, 0), (6, .6, 1.55), (-6, .6, 1.55)], "c_reboco", 6, 1); [cx(x, .6, 1.55, .12, .14, 1.9, "tronco") for x in (-1.3, 0, 1.3)]; cx(0, .52, 1.50, 5, .26, .08, "tronco", 4, 1); q4([(-4, 1.6, 1.0), (4, 1.6, 1.0), (4, 1.6, 5), (-4, 1.6, 5)], "c_cinza_az", 2, 2, .8)
    for k in range(120): x = random.gauss(0, .26); q4([(x - .012, 1.2 + random.uniform(-.1, .1), 3.6), (x + .012, 1.2, 3.6), (x * 1.15 + .003, 1.2, 1.75 + random.uniform(0, .5)), (x * 1.15, 1.2, 1.75)], "breu")   # cabelo pendurado do lado de fora
    [cx(1.0 + random.uniform(-.05, .05), .3, 0, .03, .01, random.uniform(.6, 1.1), "folha", R=(random.uniform(-10, 25), random.uniform(-40, 40), 0)) for _ in range(14)]; cx(1.0, .3, 0, .26, .26, .3, "telha"); monta(); lampada(1.2, -2.2, .7, 55, (1, .86, .6), .05)
def l_muro(t):   # muro de pedra à noite, mancha preta escorrendo
    chao("c_concreto", 16, -8, 2.0, 0, 10, 7); cx(0, 2.6, 0, 26, .4, 4.2, "c_pedra", 7, 1); cx(0, 2.3, 0, 26, .5, .5, "c_bloco", 12, 1); cx(0, 2.6, 4.2, 26, .6, .14, "telha", 12, 1); capinzal(-5, 5, 1.85, 2.05, 420, .16, "c_capim")
    for k in range(70): x = random.gauss(.0, .75); z = 2.75 + random.uniform(-.3, .5) - abs(x) * .2; cx(x, 2.36, z - random.uniform(.5, 1.9), random.uniform(.03, .10), .05, 1.2, "breu")
    for x, z, r in ((0, 2.7, .75), (-.7, 2.5, .5), (.75, 2.6, .5), (.2, 3.1, .4)): oval(x, 2.37, z, r, r * .8, "breu")
    monta(); lampada(-1.2, -2.6, 3.0, 220, (1, .80, .52), .2)
def l_porao(t):   # porão filmado com visão noturna
    chao("c_concreto", 5, -6, 12, 0, 7, 12); q4([(-5, -6, 2.3), (5, -6, 2.3), (5, 12, 2.3), (-5, 12, 2.3)], "c_tabua", 5, 12); [cx(0, y, 2.05, 10, .22, .25, "tronco", 6, 1) for y in range(-3, 12, 2)]; q4([(-5, 12, 0), (5, 12, 0), (5, 12, 2.3), (-5, 12, 2.3)], "c_treva", 4, 1)
    for s in (-1, 1): q4([(s * 2.4, -6, 0), (s * 2.4, 12, 0), (s * 2.4, 12, 2.3), (s * 2.4, -6, 2.3)], "c_bloco", 12, 1)
    for k in range(90): a, y = random.uniform(-2.2, 2.2), random.uniform(1.8, 2.1); q4([(a - .02, y, 2.3), (a + .02, y, 2.3), (a + .004, y, 2.3 - random.uniform(.08, .5)), (a, y, 1.9)], "pano")
    for _ in range(70): x, y = random.uniform(-2.2, 2.2), random.uniform(-2, 7); cx(x, y, 0, random.uniform(.02, .12), random.uniform(.02, .12), .02, "branca", R=(0, 0, random.uniform(0, 90)))
    cx(-1.7, 3.4, 0, .7, .7, .7, "madeira", 2, 2); cx(1.6, 5, 0, .8, .8, 1.1, "madeira", 2, 2); monta(False)
def l_mercado(t):   # supermercado: gôndolas e tubos de luz
    chao("piso", 14, -8, 26, 0, 12, 16); q4([(-14, -8, 4), (14, -8, 4), (14, 26, 4), (-14, 26, 4)], "c_teto", 14, 18)
    for x in (-2.6, 2.6, 6, -6): cx(x, 9, 0, 1.0, 14, 2.1, "c_gondola", 1, 1); [q4([(x - s * .505, 2 + i * 2.4, 0), (x - s * .505, 4.4 + i * 2.4, 0), (x - s * .505, 4.4 + i * 2.4, 2.1), (x - s * .505, 2 + i * 2.4, 2.1)], "c_gondola") for s in (-1, 1) for i in range(6)]
    cx(0, 19, 0, 20, 1, 2.2, "c_gondola", 7, 1); [cx(x, y, 3.8, 1.9, .16, .08, "branco", emis=2.6) for x in (-4, 0, 4) for y in range(-2, 20, 2)]; [cx(x, y, 2.6, .9, .06, .45, "c_toldo_v" if x < 0 else "c_toldo_a") for x in (-1.6, 1.6) for y in (6,)]; monta(False)
def l_fogo(t):   # terreno baldio à noite, tambor pegando fogo
    chao("c_terra", 30, -8, 40); cx(0, 6, 0, 26, .12, 2.1, "c_tapume", 5, 1); cx(-4.4, 13, 0, 6, 4, 4.2, "c_treva"); cx(4, 15, 0, 8, 4, 5.2, "c_cidade", .5, .4, .7); poste(-3.6, 5.2); fio((-3.6, 5.2, 5.8), (14, 7, 5.6), .9); [cx(random.uniform(-2.6, 2.8), random.uniform(-.8, 5), .005, random.uniform(.08, .24), random.uniform(.08, .2), .015, "branca", R=(0, 0, random.uniform(0, 90))) for _ in range(40)]
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=.30, depth=.85, location=(-.75, 1.9, .43)); bpy.context.object.data.materials.append(mat("ferro"))
    for a in range(7): q = math.tau * a / 7; h = random.uniform(.45, .95); w = .12; x, y = -.75 + .13 * math.cos(q), 1.9 + .13 * math.sin(q); q4([(x - w, y, .82), (x + w, y, .82), (x + .02, y, .82 + h), (x - .02, y, .82 + h)], "c_fogo", 1, 1, 2.2)
    monta(); lampada(-.75, 1.4, 1.5, 230, (1, .5, .18), .3)
def l_piscina(t):   # fundo de piscina ladrilhada vista de cima, criatura comprida em volta
    q4([(-5, -6, -.05), (5, -6, -.05), (5, 6, -.05), (-5, 6, -.05)], "c_azulejo", 6, 7)
    for i in range(60): a = -1.3 + i * .085; r = 1.35 + .22 * math.sin(i * .3); e = .34 * math.sin(math.pi * min(1, i / 55 + .08)) + .06; x, y = .25 + r * math.cos(a) * 1.0, -.1 + r * 1.35 * math.sin(a); cx(x, y, -.04, e, e, .16 + e * .3, "c_verde_metal", R=(0, 0, math.degrees(a))); (cx(x * 1.0, y, .02, .03, e * 1.5, .05, "c_azulejo", R=(0, 0, math.degrees(a) + 40)) if i % 3 == 0 else None)
    monta()
def l_tvs(t):   # parede curva de televisões no escuro
    chao("c_treva", 12, -8, 12, 0, 8, 8)
    for j in range(13):
        for i in range(-9, 10):
            a = i * .125 + (j % 2) * .05; r = 5.2; x, y = r * math.sin(a), -1.0 + r * math.cos(a); g = -math.degrees(a); h = .30; z = .25 + j * .42; k = random.random(); T = "c_tv_rosto" if k < .34 else "c_tv_olho" if k < .46 else "c_tv_chuvisco"; cx(x, y, z, .54, .3, .37, "escuro", R=(0, 0, g)); M = Matrix.Rotation(math.radians(g), 3, "Z"); q4([Vector((x, y, z)) + M @ Vector(v) for v in ((-.23, -.156, .04), (.23, -.156, .04), (.23, -.156, .33), (-.23, -.156, .33))], T, 1, 1, .95)
    monta(False); lampada(0, 2.4, 1.6, 40, (1, .8, .66), 1.2)
def l_vermelha(t):   # sala com luz de emergência, carteiras viradas e braços
    chao("piso", 7, -6, 12, 0, 8, 10); q4([(-7, -6, 3), (7, -6, 3), (7, 12, 3), (-7, 12, 3)], "c_teto", 8, 12); q4([(-7, 9, 0), (7, 9, 0), (7, 9, 3), (-7, 9, 3)], "parede", 5, 1); [q4([(s * 3.4, -6, 0), (s * 3.4, 9, 0), (s * 3.4, 9, 3), (s * 3.4, -6, 3)], "parede", 6, 1) for s in (-1, 1)]
    for x, y, g, r in ((-1.9, 2.4, 20, 0), (1.9, 3.4, -30, 70), (-1.2, 5.2, 60, 90), (2.2, 6, 10, 0), (-2.6, 6.5, -20, 0)): carteira(x, y, g, r)
    [braco_c(random.uniform(-2.2, 2.2), random.uniform(3.2, 6.5), 0, random.uniform(.9, 1.9), random.uniform(-26, 26), e=.085) for _ in range(26)]; [cx(random.uniform(-1.6, 1.6), random.uniform(-1.4, 2), .005, .21, .29, .006, "branca", R=(0, 0, random.uniform(0, 180))) for _ in range(9)]; monta(False); lampada(0, 2.6, 2.7, 130, (1, .16, .10), .4)
def carteira(x, y, g=0, r=0):
    M = Matrix.Translation((x, y, .35 if r else 0)) @ Euler((0, math.radians(r), math.radians(g))).to_matrix().to_4x4(); ini = {k: len(v[0]) for k, v in TX.items()}; cx(0, 0, .70, .62, .44, .05, "c_tabua"); [cx(dx, dy, 0, .035, .035, .70, "ferro") for dx in (-.27, .27) for dy in (-.18, .18)]; cx(0, .52, .42, .40, .38, .04, "c_tabua"); cx(0, .70, .55, .40, .04, .30, "c_tabua"); [cx(dx, .52 + dy, 0, .03, .03, .42 if dy < 0 else .82, "ferro") for dx in (-.17, .17) for dy in (-.16, .18)]
    for k, L in TX.items():
        for i in range(ini.get(k, 0), len(L[0])): L[0][i] = tuple(M @ Vector(L[0][i]))
def l_corredor_pb(t): cenario_base("corredor", t); [braco_c(s * random.uniform(1.0, 1.5), 2.2 + i * .8, 0, random.uniform(.9, 1.9), random.uniform(-15, 15) - s * 14, "c_cera", .085) for i in range(12) for s in (-1, 1)]; monta(False)
def l_terraco(t):   # beirada do prédio à noite, cidade acesa
    chao("c_cinza_az", 3.4, .2, 9, 0, 3, 5); cx(0, .1, -9, 6.8, .3, 9.25, "c_cidade", 1, 1, .8); cx(2.9, 3.4, 0, 2.4, 2, 2.0, "c_cinza_az", 2, 1); cx(2.9, 2.38, .9, 1.6, .04, .5, "c_trigo", emis=1.6); cx(-2.4, 4, 0, .06, .06, 3.2, "ferro"); [cx(-2.4, 4, 2.2 + k * .3, .9 - k * .2, .04, .04, "ferro") for k in range(3)]
    for i in range(46): y = random.uniform(16, 52); x = random.uniform(-1, 1) * (y * .5 + 4); cx(x, y, -14, random.uniform(2.4, 4.4), 3, 14 + random.uniform(-3, 4.4) + y * .06, "c_cidade", random.choice((.5, .75, 1)), 1, .85)
    monta(); lampada(1.6, -1.6, 2.6, 60, (1, .78, .66), .4)
def l_mar(t):   # debaixo d'água: superfície clara em cima, breu embaixo
    q4([(-9, 8, -5), (9, 8, -5), (9, 8, 5.2), (-9, 8, 5.2)], "c_fundo_mar", 1, 1, 1.0); q4([(-9, -5, 3.0), (9, -5, 3.0), (9, 9, 3.7), (-9, 9, 3.7)], "c_superficie", 3, 3, 1.15)
    for k in range(26): braco_c(random.uniform(-1.6, 1.6), random.uniform(.5, 2.4), -1.7, random.uniform(.6, 1.5), random.uniform(-24, 24), "breu", .06)
    monta(False); folhas_(110, "branco", -1.3, -.5, .022, True, (1.7, -.8, 2.5))
exec(compile(open(os.path.join(AQ, "cenarios_novos.py"), encoding="utf-8").read(), "cenarios_novos.py", "exec"))   # bonde, ruína, viaduto, avenida, deserto, mirante, cobertura, espelho, santuário
exec(compile(open(os.path.join(AQ, "lugares_refeitos.py"), encoding="utf-8").read(), "lugares_refeitos.py", "exec"))   # sala, trigal, margem e a bicicleta
exec(compile(open(os.path.join(AQ, "lugares_rua.py"), encoding="utf-8").read(), "lugares_rua.py", "exec"))   # casas, lojas, postes, van, árvores; rua e parquinho
exec(compile(open(os.path.join(AQ, "natureza.py"), encoding="utf-8").read(), "natureza.py", "exec"))   # árvores, flores, pedras; sakura, jardim e bosque
if not QUEM_C.startswith("g47_"): poste, onibus = poste_vol, onibus_vol
LUGARES = {k[2:]: v for k, v in list(globals().items()) if k.startswith("l_") and callable(v)}
TEMAS.update(cinza=("c_ceu_cinza", 1.9, (.96, .97, 1), 1.1, (.85, .9, 1), (.66, .69, .74), .85), laranja=("c_ceu_laranja", 2.6, (1, .82, .58), 2.2, (1, .55, .35), (.75, .56, .46), .8), rosa=("c_ceu_rosa", 2.0, (1, .86, .82), 1.7, (1, .64, .56), (.62, .54, .60), .8), outono=("ceu", 2.2, (1, .86, .70), 2.0, (1, .62, .42), (.66, .54, .56), .75),
    sala=(None, 1.7, (1, .97, .92), .9, (.85, .9, 1), (.56, .56, .58), .75), claro=(None, 1.9, (1, 1, 1), 1.2, (.85, .93, 1), (.80, .84, .88), .9), penumbra=(None, .55, (.8, .86, 1), .5, (.6, .7, 1), (.12, .13, .17), .5), amarelo=(None, 1.5, (1, .92, .62), .7, (1, .8, .4), (.66, .56, .28), .75), vermelho=(None, .8, (1, .22, .16), .9, (1, .1, .08), (.34, .03, .03), .7), breu=("ceu_noite", .30, (.6, .7, 1), .25, (.6, .6, 1), (.06, .07, .13), .5), agua=(None, 1.5, (.86, 1, 1), .8, (.3, .75, .85), (.20, .46, .52), .95), fundo=(None, 1.8, (.92, 1, 1), 1.0, (.55, .9, .95), (.34, .56, .58), .9))
exec(compile(open(os.path.join(AQ, "detalhes.py"), encoding="utf-8").read(), "detalhes.py", "exec"))   # objetos e mato dos lugares antigos
cenario_base = cenario
def cenario(lugar, tema):
    if lugar not in LUGARES:
        cenario_base(lugar, tema)
        if lugar in DETALHES: DETALHES[lugar](tema)
        if lugar in NEVOA: d, c, m = NEVOA[lugar]; nevoa(d, c, manchas=m, y0=-7, y1=15.9, x=2.2, h=2.95)
        return
    ce, e1, c1, e2, c2, cw, ew = TEMAS[tema] if QUEM_C.startswith("g47_") else sombrio(TEMAS[tema]); TEMA_[0] = tema
    if lugar != "corredor_pb":
        luz_geral(lugar, tema, ce, e1, c1, e2, c2, cw); w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (*cw, 1); w.node_tree.nodes["Background"].inputs[1].default_value = ew
        if ce:   # céu + continuação lisa por cima, com a cor do alto da pintura
            m_ = ceu_mat(ce); quad([(-144, 60, -8), (144, 60, -8), (144, 60, 40), (-144, 60, 40)], m_, 6, 1); cena.collection.objects[-1].visible_shadow = QUEM_C.startswith("g47_"); [setattr(d, "uv", (d.uv[0], min(d.uv[1], .994))) for d in cena.collection.objects[-1].data.uv_layers[0].data]; quad([(-144, 60, 40), (144, 60, 40), (144, 58, 140), (-144, 58, 140)], m_, 6, 1); cena.collection.objects[-1].visible_shadow = QUEM_C.startswith("g47_"); [setattr(d, "uv", (d.uv[0], .994)) for d in cena.collection.objects[-1].data.uv_layers[0].data]
    LUGARES[lugar](tema)
    if MASSAS or PINHOS: planta()
    if lugar in DETALHES and not QUEM_C.startswith("g47_"): DETALHES[lugar](tema)
    if not QUEM_C.startswith("g47_"):   # folhas soltas por cima de cada copa: a árvore deixa de parecer pedra
        for seco in (False, True):
            for longe in (False, True):
                L_ = [(c, r) for c, r, s_, l_ in COPAS if s_ == seco and l_ == longe]
                if L_: folhas_de(L_, 15 if longe else 55, "v_seco" if seco else "v_hera", "v_hera2", .20 if longe else .075)
    if QUEM_C in NEVOA or lugar in NEVOA: d, c, m = NEVOA.get(QUEM_C) or NEVOA[lugar]; nevoa(d, c, manchas=m)
# ---------- cenas: (lugar, tema, quadros, câmera, elenco) ; elenco = (quem, roupa, x, y, giro, ação, [(quadro, olho, boca)...]) ; câmera = "busto" ou (posição, alvo, lente, deslize por quadro)
CENAS = dict(
    rua=("rua", "dia", 34, ((2.15, -4.6, 1.35), (2.75, 0, 1.18), 34, (0, .012, 0)), [("garoto", "moletom", 2.50, 0, 0, "anda", [(0, "neutro", "neutra"), (16, "esq", "sorriso")]), ("garota", "jardineira", 3.16, .15, 0, "anda", [(0, "neutro", "sorriso"), (12, "feliz", "riso")])]),
    comercial=("rua", "cinza", 34, ((2.1, -5.4, 1.45), (2.72, 0, 1.5), 32, (.004, .012, 0)), [("davi", "base", 2.42, .3, 0, "anda", [(0, "cansado", "neutra")]), ("yumi", "base", 3.10, 1.5, 0, "anda", [(0, "neutro", "neutra")]), ("cachorro", "pe", 2.95, -.2, 0, "bicho_frente", [(0, "neutro", "riso")])]),
    escola=("escola", "cinza", 34, ((0, -5.2, 1.5), (0, 0, 1.75), 32, (0, .015, 0)), [("violeta", "base", -.5, 0, 0, "anda", [(0, "neutro", "sorriso")]), ("caio", "base", .5, .25, 0, "anda", [(0, "neutro", "a"), (14, "feliz", "riso")]), ("enzo", "base", 0, 1.6, 0, "anda", [(0, "cansado", "neutra")])]),
    parquinho=("parquinho", "cinza", 34, ((-.3, -5.0, 1.2), (.1, 1, 1.1), 34, (.012, 0, 0)), [("zoe", "base", -.55, .1, 0, "acena", [(0, "neutro", "sorriso"), (12, "feliz", "riso")]), ("leo", "base", .55, .5, -8, "danca", [(0, "feliz", "riso")])]),
    outono=("parquinho", "outono", 30, "busto", [("morgana", "base", 0, 0, 0, "olha", [(0, "nojo", "osso"), (16, "cansado", "osso")])]),
    ponto=("ponto", "cinza", 34, ((.1, -7.2, 1.5), (.1, 0, 1.6), 38, (0, .02, 0)), [("noah", "base", .2, 1.36, 0, "senta", [(0, "cansado", "neutra"), (18, "esq", "neutra")])]),
    ponto_noite=("ponto", "noite", 32, "busto", [("rael", "base", 0, .2, 0, "olha", [(0, "neutro", "neutra"), (15, "dir", "triste")])]),
    onibus=("onibus", "cinza", 34, ((-.15, -4.8, 1.5), (-.25, 0, 1.45), 34, (0, .01, 0)), [("dario", "base", -.4, .0, 0, "cansa", [(0, "cansado", "a"), (16, "apertado", "tremida")]), ("gato", "sentado", -1.05, .7, 14, "bicho", [(0, "neutro", "neutra")])]),
    margem=("margem", "rosa", 48, ((.10, -5.2, .92), (.05, 1, 1.28), 32, (-.006, 0, 0)), [("ren", "base", 1.05, 1.45, -90, "passeia", [(0, "cansado", "neutra"), (22, "dir", "sorriso")])]),
    trilha=("trilha", "laranja", 36, ((-.1, -4.6, 1.3), (.15, 0, .95), 38, (0, .012, 0)), [("lis", "base", -.35, 0, 64, "afaga", [(0, "neutro", "o"), (14, "feliz", "riso")]), ("gato", "sentado", .12, .15, -80, "bicho", [(0, "feliz", "neutra")])]),
    galho=("galho", "cinza", 32, ((-.05, -2.2, .10), (-.05, 0, .26), 50, (0, .008, 0)), [("gato", "sentado", -.12, .22, 6, "bicho", [(0, "neutro", "neutra"), (16, "neutro", "a"), (22, "neutro", "neutra")])]),
    aptos=("aptos", "cinza", 30, "busto", [("lia", "base", 0, 0, 0, "alto", [(0, "neutro", "onda"), (18, "susto", "o")])]),
    olhos=("olhos", "penumbra", 32, "busto", [("iris", "base", 0, 0, 0, "treme", [(0, "cansado", "dentes"), (16, "louco", "trapezio")])]),
    cranio=("olhos", "breu", 30, ((0, -3.3, 1.45), (0, 0, 1.72), 40, (0, .01, 0)), [("nix", "base", 0, 0, 0, "treme", [(0, "apertado", "tremida"), (15, "nojo", "presa")]), ("criatura", "base", .25, 1.75, 0, "monstro", [])]),
    passarela=("passarela", "breu", 30, "busto", [("dante", "base", 0, 0, 0, "olha", [(0, "neutro", "neutra")])]),
    vagao=("vagao", "claro", 34, ((0, -3.0, 1.5), (0, 0, 1.3), 34, (0, .008, 0)), [("hiro", "base", 0, .4, 0, "olha", [(0, "cansado", "neutra"), (18, "dir", "neutra")]), ("scarlet", "base", -.72, 1.7, 90, "senta", [(0, "neutro", "neutra")]), ("theo", "base", .72, 2.4, -90, "senta", [(0, "fechado", "neutra")])]),
    plataforma=("plataforma", "sala", 30, ((-.2, -4.0, 1.5), (0, 0, 1.45), 38, (.008, .008, 0)), [("alan", "base", 0, 0, 0, "olha", [(0, "neutro", "neutra"), (9, "fechado", "neutra"), (22, "neutro", "canto")])]),
    escada=("escada", "claro", 34, ((0, -4.4, 1.5), (0, 0, 1.75), 32, (0, .012, 0)), [("ambar", "base", -.4, 0, 0, "acena", [(0, "neutro", "torta"), (12, "piscadela", "presa")]), ("mel", "base", .42, .1, 0, "danca", [(0, "feliz", "riso")])]),
    casa=("casa", "rosa", 30, "busto", [("kael", "base", 0, 0, 0, "olha", [(0, "dir", "neutra"), (14, "neutro", "sorriso")])]),
    trigo=("trigo", "rosa", 48, ((.12, -4.3, 1.32), (-.18, 0, 1.24), 33, (0, -.008, 0)), [("igor", "base", .60, 1.1, 0, "trigal", [(0, "neutro", "neutra"), (18, "dir", "neutra"), (34, "cansado", "canto")])]),
    amarelo=("amarelo", "amarelo", 34, ((0, -4.6, 1.5), (0, 0, 1.3), 30, (.006, .012, 0)), [("adm", "base", 0, 0, 0, "olha", [(0, "neutro", "neutra"), (12, "susto", "o"), (24, "apertado", "dentes")])]),
    quartinho=("quartinho", "penumbra", 36, ((-.1, -3.7, 1.1), (0, 0, 1.0), 36, (0, .006, 0)), [("bruno", "base", 0, .1, 6, "guarda", [(0, "bravo", "triste"), (12, "susto", "a"), (22, "bravo", "dentes")])]),
    muro=("muro", "breu", 40, ((0, -6.4, 1.4), (0, 0, 1.55), 36, (0, .01, 0)), [("gato", "pe", .9, .4, -90, "bicho_anda", [(0, "neutro", "neutra")]), ("vigilia", "base", -.75, 3.25, 10, "espreita", [])]),
    porao=("porao", "sala", 36, ((0, -4.0, 1.35), (0, 1, 1.1), 28, (0, .02, 0)), [("insepulto", "base", -2.6, 6.2, 60, "relance", [])]),
    mercado=("mercado", "claro", 34, ((-.2, -4.6, 1.5), (0, 0, 1.3), 32, (0, .012, 0)), [("clara", "base", -.5, .2, 14, "conversa", [(0, "neutro", "a"), (8, "neutro", "e"), (14, "feliz", "riso")]), ("nina", "base", .5, .3, -14, "conversa", [(0, "neutro", "sorriso"), (18, "neutro", "a")]), ("cachorro", "sentado", 0, -.5, 0, "bicho", [(0, "neutro", "riso")])]),
    fogo=("fogo", "breu", 34, ((.1, -4.4, 1.3), (0, .4, 1.15), 34, (0, .01, 0)), [("luna", "base", .15, 1.7, 40, "aquece", [(0, "cansado", "neutra")]), ("ruan", "base", -1.0, .6, 200, "aquece", [(0, "neutro", "neutra")]), ("nero", "base", .85, 2.3, 30, "olha", [(0, "neutro", "canto")])]),
    maos=("maos", "penumbra", 36, ((0, -4.4, 1.7), (0, 2, 2.0), 28, (0, .02, 0)), [("adm_mascara", "base", 0, .5, 0, "olha", [(0, "neutro", "neutra")])]),
    piscina=("piscina", "agua", 40, ((0, -.42, 4.6), (0, .02, 0), 38, (0, 0, -.008)), [("garota", "uniforme", 0, -.85, 0, "boia", [(0, "fechado", "sorriso"), (26, "neutro", "sorriso")])]),
    tvs=("tvs", "escuro", 38, ((0, -4.6, 1.5), (0, 1, 1.75), 30, (0, .015, 0)), [("selene", "base", 0, .6, 180, "agacha", [(0, "neutro", "neutra")])]),
    vermelha=("vermelha", "vermelho", 34, ((0, -4.6, 1.1), (0, 0, 1.15), 32, (0, -.03, 0)), [("agente", "base", 0, 1.4, 0, "corre", [(0, "susto", "grito"), (18, "bravo", "dentes")])]),
    sala=("sala", "sala", 54, ((-1.30, -2.55, 1.34), (.10, .42, .98), 30, (.003, .006, 0)), [("garoto", "uniforme", 0, -.18, 180, "senta_vira", [(0, "neutro", "neutra"), (13, "esq", "neutra"), (24, "neutro", "neutra")]), ("violeta", "base", -1.15, 1.24, 180, "senta", [(0, "neutro", "neutra")]), ("caio", "base", 1.15, 1.24, 180, "senta", [(0, "neutro", "neutra")]), ("yumi", "base", -1.15, 2.84, 180, "senta", [(0, "neutro", "neutra")]), ("enzo", "base", 1.15, 2.84, 180, "senta", [(0, "neutro", "neutra")])]),
    corredor_pb=("corredor_pb", "pb", 34, ((0, -4.4, 1.35), (0, 0, 1.25), 30, (0, -.024, 0)), [("raven", "base", 0, .6, 0, "anda", [(0, "susto", "tremida")]), ("tecela", "base", 0, 9.6, 0, "vulto", [])]),
    terraco=("terraco", "noite", 40, ((-.7, -3.6, .85), (0, 0, .62), 36, (.012, 0, 0)), [("espia", "base", -.1, .08, 8, "beirada", [(0, "safado", "neutra"), (18, "neutro", "canto")])]),
    corredor_sol=("corredor", "laranja_dentro", 32, "busto", [("hera", "base", 0, 0, 0, "olha", [(0, "neutro", "onda"), (14, "vergonha", "onda")])]),
    mar=("mar", "fundo", 44, ((0, -5.6, 1.2), (0, 0, 1.35), 38, (0, .006, 0)), [("garoto", "uniforme", -.55, .2, 0, "mergulha", [(0, "neutro", "triste")]), ("garota", "uniforme", .25, 0, 0, "afunda", [(0, "fechado", "neutra"), (28, "neutro", "o")])]),
)
CENAS.update(
    bonde=("bonde", "mata", 40, ((.10, -3.0, 1.35), (-.05, 1.2, 1.12), 27, (-.002, .012, 0)), [("vesper", "base", -.12, .1, 6, "olha", [(0, "cansado", "neutra"), (14, "dir", "cantinho"), (28, "neutro", "sorriso")]), ("jade", "base", .98, 2.92, 0, "senta", [(0, "fechado", "neutra"), (22, "neutro", "neutra")]), ("gato", "sentado", .55, .2, -14, "bicho", [(0, "neutro", "neutra")])]),
    ruina=("ruina", "azul", 40, ((-.7, -5.2, 1.15), (-.2, 0, 1.75), 27, (0, .012, 0)), [("toni", "base", -.55, .3, 0, "anda", [(0, "neutro", "neutra"), (20, "esq", "onda")]), ("vera", "base", .28, .9, 0, "anda", [(0, "cansado", "neutra"), (16, "neutro", "sorriso")])]),
    viaduto=("viaduto", "azul", 38, ((.5, -5.0, 1.05), (.1, 1, 1.95), 28, (-.006, .010, 0)), [("jade", "base", .25, .2, -12, "alto", [(0, "neutro", "neutra"), (18, "brilho", "o")]), ("cachorro", "sentado", -.55, .1, 14, "bicho", [(0, "neutro", "riso")])]),
    avenida=("avenida", "nublado", 44, ((.2, -5.0, 1.25), (0, 0, 1.85), 28, (0, .010, 0)), [("maya", "base", .1, .3, 0, "anda", [(0, "neutro", "cantinho"), (18, "feliz", "riso")]), ("colosso", "base", -4.6, 40, 60, "vulto", [])]),
    deserto=("deserto", "deserto", 40, ((-1.5, -5.2, 1.2), (-1.35, 0, 1.55), 30, (.004, .010, 0)), [("ruan", "base", -1.85, .2, 0, "anda", [(0, "desdem", "neutra"), (20, "cansado", "bico")]), ("cachorro", "pe", -1.0, -.1, 0, "bicho_frente", [(0, "neutro", "ofego")])]),
    mirante=("mirante", "pinhal", 42, ((-.3, -4.4, 1.35), (.35, 1, 1.95), 29, (0, .010, 0)), [("violeta", "base", -.45, .3, 160, "alto", [(0, "neutro", "neutra")]), ("mascarado", "base", 2.6, 12.6, -10, "vulto", [])]),
    cobertura=("cobertura", "poente", 42, ((.3, -4.6, 1.35), (0, 1, 1.45), 30, (-.004, .010, 0)), [("garota", "uniforme", .42, .6, -12, "olha", [(0, "neutro", "sorriso"), (16, "corado", "canto")]), ("garoto", "moletom", -.42, .7, 14, "olha", [(0, "neutro", "neutra"), (20, "esq", "sorriso")])]),
    espelho=("espelho", "espelho", 64, ((0, -5.0, 1.15), (0, 0, 1.12), 32, (0, .006, 0)), [("tico", "base", 0, 2.1, 0, "anda", [(0, "neutro", "neutra"), (18, "brilho", "o")])]),
    santuario=("santuario", "ruinas", 44, ((0, -5.4, 1.0), (0, 0, 1.85), 28, (0, .012, 0)), [("cavaleiro", "base", 0, .4, 0, "olha", []), ("dama", "base", 1.75, 16.6, 0, "vulto", [])]),
    banda1=("garagem", "garagem", 48, ((0, -4.1, 1.42), (0, 1, 1.24), 31, (0, .008, 0)), [("kael", "banda_grunge", -1.12, 0.35, 10, "danca", [(0, "neutro", "sorriso"), (16, "feliz", "riso")]), ("nix", "banda_mascarados", -0.38, -0.05, 4, "olha", [(0, "desdem", "neutra"), (19, "bravo", "neutra")]), ("jade", "banda_verdelimao", 0.4, -0.05, -4, "acena", [(0, "neutro", "neutra"), (22, "esq", "sorriso")]), ("hiro", "banda_sombras", 1.14, 0.35, -10, "olha", [(0, "cansado", "neutra"), (25, "dir", "neutra")]), ("caio", "banda_trovao", -0.97, 1.25, 6, "danca", [(0, "feliz", "riso"), (28, "neutro", "a")]), ("ruan", "banda_libelula", 1.0, 1.25, -6, "olha", [(0, "neutro", "neutra"), (31, "brilho", "o")])]),
    banda2=("garagem", "garagem", 48, ((0, -4.1, 1.42), (0, 1, 1.24), 31, (0, .008, 0)), [("zoe", "banda_desfile", -1.12, 0.35, 10, "danca", [(0, "neutro", "sorriso"), (16, "feliz", "riso")]), ("garoto", "banda_onda", -0.38, -0.05, 4, "olha", [(0, "desdem", "neutra"), (19, "bravo", "neutra")]), ("garota", "banda_rosas", 0.4, -0.05, -4, "acena", [(0, "neutro", "neutra"), (22, "esq", "sorriso")]), ("raven", "banda_aranha", 1.14, 0.35, -10, "olha", [(0, "cansado", "neutra"), (25, "dir", "neutra")]), ("iris", "banda_cavalo", -0.97, 1.25, 6, "danca", [(0, "feliz", "riso"), (28, "neutro", "a")]), ("violeta", "banda_lua", 1.0, 1.25, -6, "olha", [(0, "neutro", "neutra"), (31, "brilho", "o")])]),
    sakura=("sakura", "primavera", 60, ((.05, -5.0, 1.22), (.05, 1, 1.50), 31, (0, .010, 0)), [("garota", "bufante", -.42, .2, 0, "anda", [(0, "neutro", "sorriso"), (18, "feliz", "riso"), (40, "esq", "sorriso")]), ("garoto", "moletom", .46, .3, 0, "anda", [(0, "neutro", "neutra"), (24, "dir", "sorriso")])]),
    jardim=("jardim", "primavera", 60, ((-.35, -4.4, 1.35), (.05, 1.5, 1.22), 31, (.006, .008, 0)), [("mel", "orelhinhas", .02, .9, 6, "olha", [(0, "fechado", "sorriso"), (18, "neutro", "sorriso"), (36, "brilho", "riso")]), ("gato", "sentado", .55, .35, -18, "bicho", [(0, "neutro", "neutra")])]),
    bosque=("bosque", "alvorada", 60, ((.0, -4.6, 1.18), (.0, 1, 1.42), 30, (0, .010, 0)), [("raven", "estrelada", -.18, .5, 0, "anda", [(0, "cansado", "neutra"), (22, "esq", "neutra"), (40, "neutro", "sorriso")]), ("cachorro", "pe", .52, .2, 0, "bicho_frente", [(0, "neutro", "riso")])]),
)
TEMAS["pb"] = (None, 1.0, (1, 1, 1), .8, (.8, .85, 1), (.30, .31, .34), .7); TEMAS["escuro"] = (None, .35, (.8, .86, 1), .4, (.6, .7, 1), (.03, .03, .05), .5)
TEMAS["laranja_dentro"] = (None, 2.4, (1, .66, .34), 2.2, (1, .50, .22), (.80, .48, .24), .75)
def vive(b, f):   # criatura respirando, mandíbula e membros soltos
    P = dict(lombo=(2 * sen(f / 48), 0, 0), peito=(3 * sen(f / 48), 0, 0), pescoco=(3 * sen(f / 48 + .1), 8 * sen(f / 40), 0), cabeca=(4 * sen(f / 24), 12 * sen(f / 40 + .2) + 6 * (random.random() < .1), 0), queixo=(10 + 10 * sen(f / 20), 0, 0))
    for L, k in ((".L", 1), (".R", -1)): P["antebraco" + L] = (8 * sen(f / 36 + .2 * k), 0, 0); P["labio" + L] = (0, 0, k * (8 + 10 * sen(f / 18))); P["atrofia" + L] = (16 * sen(f / 10 + .2 * k), 0, 0)
    for i in range(7): P[f"cauda{i}"] = (0, 0, 9 * sen(f / 40 - i * .12))
    for n, g in P.items():
        if n in b.R: p = b.a.pose.bones[n]; R = b.R[n]; p.rotation_quaternion = (R.inverted() @ Euler([math.radians(w) for w in g]).to_matrix() @ R).to_quaternion(); p.keyframe_insert("rotation_quaternion", frame=f)
# uma cena curta por roupa nova, nos lugares novos, cada uma com um par de expressões diferente
_LU = (("ruina", "azul"), ("cobertura", "poente"), ("avenida", "nublado"), ("deserto", "deserto"), ("santuario", "ruinas"), ("bonde", "mata"), ("viaduto", "azul"), ("espelho", "espelho"))
_EX = (("neutro", "sorriso", "coracao", "gelatina"), ("cansado", "neutra", "desdem", "bico"), ("dir", "neutra", "piscadela", "lingua"), ("neutro", "neutra", "brilho", "gargalhada"), ("sombrio", "reta", "furia", "rangida"), ("esq", "onda", "corado", "cantinho"), ("neutro", "bico", "esq", "sorriso"), ("panico", "o", "risada", "gargalhada"))
from guarda_roupa import BLUSAS as BL_
for k_, (n_, b_) in enumerate([(n, b) for n, b in BL_.items() if n not in ("vesper", "dama", "maya")]):
    e_ = _EX[(k_ * 3) % 8]; CENAS["roupa_" + n_] = (*_LU[k_ % 8], 24, ((-.22, -4.0, 1.22), (0, 0, 1.02), 46, (.004, .008, 0)), [(b_["quem"], n_, 0, .1, 0, ("olha", "acena", "danca", "conversa")[k_ % 4], [(0, e_[0], e_[1]), (11, e_[2], e_[3])])])
ASSENTO = dict(ponto=.46, vagao=.46, sala=.46, bonde=.50)
def age(b, ac, f, i, N, st, BO=()):
    """aplica a ação no quadro f; st guarda a posição do boneco que anda; BO = o elenco da cena, para quem toca em alguém"""
    fa = i * .31; dy, chao_ = 0, True; lugar = CENAS[QUEM_C][0]
    if ac == "monstro": return vive(b, f)
    if ac == "vulto":   # monstro ao longe: parado demais, um tranco de cabeça e só
        if b.quem == "dama": P = parado(f, fa, b=b); soma(P, cabeca=(0, tl(f, [(24, 0), (26, 24)]), 0)); return b.pose(f, P)
        vive(b, f); st[0] += .030 if b.quem == "colosso" else 0; return anda(b, f, *st)
    if ac == "espreita":   # sobe devagar por trás do muro, só cabeça e ombros
        vive(b, f); b.a.location.z = tl(f, [(4, 1.7), (N - 4, 2.95)]); return anda(b, f, *st)
    if ac == "relance":   # passa correndo no fundo e some
        vive(b, f * 3); st[0] += .17 if f > 10 else 0; return anda(b, f, *st)
    if ac in ("bicho", "bicho_frente"):
        if ac == "bicho_frente": P = quatro(f + 5, 14, .9); b.pose(f, P, .01 * abs(sen(f / 14)), False); g = b.a.rotation_euler.z; st[1] -= .034 * math.cos(g); st[0] += .034 * math.sin(g); anda(b, f, *st); return
        b.pose(f, rabinho({"cabeca": (-4 + 3 * sen(f / 28), 14 * sen(f / 88 + fa), 5 * sen(f / 60))}, f, 1.2, 9 if b.quem == "cachorro" else 22), 0, False); return
    if ac == "bicho_anda": b.pose(f, quatro(f, 14, .8), .01 * abs(sen(f / 14)), False); st[0] -= .026; anda(b, f, st[0]); return
    if ac in ("trigal", "passeia"):   # caminhada calma, com o olhar passeando
        P = andar(f, 34 if ac == "trigal" else 30, .72, .75, b=b); P["vento"] = 9; v_ = tl(f, [(12, 0), (24, 1), (38, 1), (N, .3)])
        if ac == "trigal":   # roça as espigas com a mão e olha para o espantalho
            soma(P, cabeca=(3 * v_, -4 * v_, -26 * v_), peito=(0, 0, -8 * v_)); P["alvo.L"] = dict(em="peito", t=(.36, -.05 + .05 * sen(f / 34), b.oz - .40 + .02 * sen(f / 15)), polo=(1, .5, -.2), dedos=(.55, -.55, -.35), palma=(0, 0, -1), w=.85, mola=True); P["punho.L"] = -.15
        else: soma(P, cabeca=(-3 * v_, 4 * v_, 34 * v_), peito=(0, 0, 9 * v_))   # olha o rio
        b.pose(f, P); g = b.a.rotation_euler.z; st[0] += math.sin(g) * b.passo * b.e; st[1] -= math.cos(g) * b.passo * b.e; anda(b, f, *st); return
    if ac in ("anda", "corre"):
        P = andar(f + i * 9, 26, .95, .9, b=b) if ac == "anda" else correr(f + i * 5, 16, b=b); P["vento"] = 3 if ac == "anda" else 12; soma(P, cabeca=(0, 3 * sen(f / 60 + fa), 7 * sen(f / 70 + fa))); b.pose(f, P); g = b.a.rotation_euler.z; st[0] += math.sin(g) * b.passo * b.e; st[1] -= math.cos(g) * b.passo * b.e; anda(b, f, *st); return
    P = parado(f, b.fase + fa, 1 if i % 2 == 0 else -1, b); k = tl(f, [(9, 0), (18, 1)]); P["vento"] = 3; pei = lambda L, t, w=1, **o: P.__setitem__("alvo" + L, dict(dict(em="peito", t=t, polo=((1 if L == ".L" else -1), .3, -.9), w=w), **o))
    if ac == "olha": soma(P, cabeca=(2 * k, tl(f, [(0, -4), (11, -4), (20, 6)]), tl(f, [(0, -12), (11, -12), (20, 10), (N, 6)])), peito=(0, 0, 6 * k), quadril=(0, 0, 2 * k))
    elif ac == "alto": soma(P, cabeca=(tl(f, [(0, -4), (12, -4), (22, -19)]), -4 * k, 5 * sen(f / 60)), peito=(-4 * k, 0, 0))
    elif ac == "treme":
        t = 1.3 * sen(f / 6); soma(P, cabeca=(7, 5 * sen(f / 60), t), peito=(8, 0, t * .5)); P["altura"] -= .03
        for L, s in ((".L", 1), (".R", -1)): pei(L, (s * .075 + .003 * t, -.195, b.oz - .02 + .02 * s), dedos=(-s * .35, -.15, 1), palma=(-s * .5, 1, 0), mola=False); P["punho" + L] = .6
    elif ac == "acena": acenar(P, tl(f, [(3, 0), (11, 1)]), f, b=b)
    elif ac == "danca": P = dancar(f + i * 2, i % 3, fa, b=b)
    elif ac == "conversa":
        g = sen(f / 36 + fa); soma(P, cabeca=(4 * g, 6 * g, 5 * sen(f / 50 + fa)), peito=(0, 3 * g, 0)); L = ".L" if i % 2 else ".R"; s = 1 if i % 2 else -1
        pei(L, (s * (.17 + .05 * g), -.26, b.oz - .20 + .06 * g), tl(f, [(2, 0), (10, 1)]), dedos=(s * .1, -.8, .55), palma=(-s * .4, .3, 1))
    elif ac == "aquece":
        g = .012 * sen(f / 14); soma(P, cabeca=(9, 0, 3 * sen(f / 70)), peito=(5, 0, 0))
        for L, s in ((".L", 1), (".R", -1)): pei(L, (s * (.085 + g * s), -.36, b.oz - .20 + g), dedos=(-s * .15, -1, .25), palma=(0, -.35, -1)); P["punho" + L] = -.1
    elif ac == "cansa":   # mãos nos joelhos, puxando o ar
        r = sen(f / 17); soma(P, peito=(26 + 4 * r, 0, 0), quadril=(17, 0, 0), cabeca=(-26 + 5 * r - 6 * k, 0, 6 * sen(f / 50))); P["altura"] -= .11; P["recuo"] = P.get("recuo", 0) + .08; maos_no_colo(P, b, 1, .0)
    elif ac in ("senta", "senta_vira", "beirada"):
        P = sentar(P, 1, assento=ASSENTO.get(lugar, .46) if ac != "beirada" else .25, b=b, solto=ac == "beirada", f=f); maos_no_colo(P, b); soma(P, cabeca=(4 * sen(f / 60 + fa), 0, 12 * sen(f / 80 + fa)))
        if ac == "senta" and lugar == "sala":   # aula: cada um faz uma coisa
            g = sen(f / 9 + fa); maos = lambda L, x, y, z: pei(L, (x, y, z), dedos=(0, -1, -.25), palma=(0, -.2, -1), mola=False)
            if i % 2: soma(P, cabeca=(16, 5, 0), peito=(12, 0, 0)); maos(".R", -.10 + .018 * g, -.36, b.oz - .24); P["punho.R"] = .75; maos(".L", .12, -.34, b.oz - .24)   # escreve
            else: soma(P, peito=(9, 0, 3), cabeca=(-2, 10, 6 * sen(f / 70))); pei(".L", (.085, -.27, b.oz + .02), polo=(.35, -.5, -1), dedos=(-.2, .1, 1), palma=(-.5, .85, 0), mola=False); P["punho.L"] = .5; maos(".R", -.12, -.34, b.oz - .24)   # queixo na mão
        if ac == "senta_vira":   # coluna reta: os olhos vão antes, o ombro acompanha pouco, a cabeça chega e assenta; mãos no caderno e na coxa
            o_ = tl(f, [(13, 0), (28, 1)]); c_ = tl(f, [(14, 0), (26, 1.05), (33, .98), (40, 1)]); me_ = math.sin(math.pi * max(0, min(1, (f - 13) / 13)))
            soma(P, quadril=(0, 0, 10 * o_), peito=(2 * me_, 0, 30 * o_), cabeca=(6 * me_ - 1 * c_, 2 * c_, 60 * c_ - 12 * sen(f / 80 + fa) * c_))
            P["alvo.L"] = dict(em="mundo", t=(-.215, -.285, .80), polo=(-.25, -.6, -1), dedos=(-.55, .85, -.05), palma=(0, -.1, -1), mola=False); P["punho.L"] = .12
            P["alvo.R"] = dict(em="mundo", t=(.13, -.20, .795), polo=(.8, -.45, -.6), dedos=(-.35, 1, -.10), palma=(0, -.1, -1), mola=False); P["punho.R"] = .12
        if ac == "beirada" and k > .01: soma(P, cabeca=(0, 7 * k, -8 * k))
    elif ac in ("agacha", "afaga"):
        P = agachar(P, .95, 10, b); soma(P, cabeca=(0, 5 * sen(f / 48), 6 * sen(f / 72)))
        bi = next((o for o, *_ in BO if o.quem in ("gato", "cachorro")), None)
        if ac == "afaga" and bi: soma(P, peito=(8, 0, 3)); afagar(P, b, bi, f, ".L", tl(f, [(1, .6), (8, 1)]), 30, (-.05, .04))
        else: maos_no_colo(P, b)
        if ac == "afaga": maos_no_colo(P, b, lados=".R")
    elif ac == "guarda": P = guarda_faca(b, f, tl(f, [(10, 0), (15, -.6), (19, -.4), (30, 0)])); soma(P, cabeca=(0, 0, tl(f, [(0, -14), (10, -14), (14, 10), (26, -4)])))
    elif ac in ("boia", "afunda", "mergulha"):
        s = sen(f / 80 + fa); chao_ = False; P = dict(quadril=(0, 3 * s, 0), peito=(-6 + 3 * s, 0, 4 * s), cabeca=(-8 + 4 * s, 6 * s, 0), vento=10, livre=True)
        for L, q in ((".L", 1), (".R", -1)): P["braco" + L] = (-12 + 6 * s, -q * (74 + 8 * s), 0); P["antebraco" + L] = (-16, -q * 10, 0); P["coxa" + L] = (-10 - 8 * s * q, -q * 6, 0); P["canela" + L] = (22 + 10 * s * q, 0, 0); P["pe" + L] = (30, 0, 0)
        if ac == "afunda": P["braco.R"] = (-20, 132 + 5 * s, 0); P["antebraco.R"] = (-8, 6, 0)
        if ac == "mergulha": P["braco.L"] = (-150 + 5 * s, -14, 0); P["antebraco.L"] = (-8, 0, 0); P["braco.R"] = (-30, 40, 0)
    b.pose(f, P, dy, chao_)
exec(compile(open(os.path.join(AQ, "vida.py"), encoding="utf-8").read(), "vida.py", "exec"))   # mãos vivas, TVs com o elenco, nado, bengala
exec(compile(open(os.path.join(AQ, "mergulho.py"), encoding="utf-8").read(), "mergulho.py", "exec"))   # piscina, afogamento e porão
exec(compile(open(os.path.join(AQ, "perfil_cenas.py"), encoding="utf-8").read(), "perfil_cenas.py", "exec"))   # foto e banner dos canais
def pousa(b):   # desce o bicho até as patas encostarem no que está embaixo (malha de verdade, sem flutuar)
    from mathutils.bvhtree import BVHTree; bpy.context.view_layer.update(); dep = bpy.context.evaluated_depsgraph_get(); T = [BVHTree.FromObject(o, dep) for o in cena.collection.objects if o.type == "MESH" and o.name.startswith("cen_tronco")]; H = []
    for o in [o for o in bpy.data.objects if o.type == "MESH" and (o.parent == b.a or any(m.type == "ARMATURE" and m.object == b.a for m in o.modifiers))]:
        e = o.evaluated_get(dep); me = e.to_mesh(); H += [e.matrix_world @ v.co for v in me.vertices]; e.to_mesh_clear()
    z = min(p.z for p in H); D = [p.z - h.z for p in H if p.z < z + .05 for t_ in T for h in [t_.ray_cast(p + Vector((0, 0, .5)), Vector((0, 0, -1)))[0]] if h]; b.a.location.z -= min(D) + .012 if D else 0; print("POUSA", len(D), round(min(D), 3) if D else "sem apoio")
def p_cen():
    global N_
    lugar, tema, N, CA, EL = CENAS[QUEM_C]; cenario(lugar, tema); 
    if QUEM_C.startswith("perfil_"): luz_perfil()
    if QUEM_C == "outono": folhas_(60, "c_outono", .5, 1.1, .03)
    if QUEM_C == "corredor_sol": folhas_(40, "rosinha", .4, .9, .02)
    cam.location = (0, -6, 1.5); cam.rotation_euler = (math.radians(88), 0, 0); cam.data.lens = 32; p_ = biblioteca.aba("cenarios"); bpy.ops.file.pack_all(); bpy.context.preferences.filepaths.save_version = 0
    if (PASSO == 1 or QUEM_C.startswith("g47_")) and not QUEM_C.startswith("roupa_"): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(p_, QUEM_C + ".blend"), copy=True, compress=True)   # cenário vazio, pronto para outra história
    BO = []
    for i, (q, ro, x, y, g, ac, ex) in enumerate(EL):
        if os.environ.get("PS1_RASCUNHO") and not os.path.exists(biblioteca.modelo(q, ro)): q, ro = "garoto", "moletom"   # prévia do lugar antes de gerar o elenco
        b = Boneco(q, ro, (x, y), g, {"cachorro": 1.1, "colosso": 3.4, "mascarado": 1.15}.get(q, 1.0)) if q in ("gato", "cachorro", "criatura", "devorador", "estatica", "vigilia", "tecela", "insepulto", "hospede", "mascarado", "colosso") else E(q, ro, x, y, g); b.quem = q; BO.append((b, ac, ex, [x, y]))
        if ac == "guarda": na_mao(b, "facao")
        if QUEM_C == "galho": pousa(b)
        if ac == "boia": b.a.rotation_euler.x = math.radians(-90); b.a.location.z = .16
        if ac == "afunda": b.a.rotation_euler = (math.radians(-14), math.radians(-24), 0); b.a.location.z = -.35
        if ac == "mergulha": b.a.rotation_euler = (math.radians(10), math.radians(152), 0); b.a.location.z = 3.15
    if lugar == "espelho": espelha_cena()
    BO.sort(key=lambda t: t[0].quem not in ("gato", "cachorro"))   # o bicho posa antes de quem faz carinho
    foco_ = next((t for t in BO if t[0].humano), BO[0])
    for f in range(1, N + 1):
        for i, (b, ac, ex, st) in enumerate(BO):
            age(b, ac, f, i, N, st, BO)
            if ex: o = degrau(f, [(a, c) for a, c, _ in ex]); b.rosto(f, pisca(f, o, () if o in ("fechado", "apertado") else (7 + i * 5, 25 + i * 3)), degrau(f, [(a, c) for a, _, c in ex]))
        if NEVE: nevar(f)
        if CA == "busto": busto(foco_[0], f)
        else: p, t, l, d = CA; camera(f, tuple(p[k] + d[k] * f for k in range(3)), t, l, 1.2 if QUEM_C != "porao" else 4)
    return N
if os.path.exists(os.path.join(AQ, "cenarios_games.py")): exec(compile(open(os.path.join(AQ, "cenarios_games.py"), encoding="utf-8").read(), "cenarios_games.py", "exec"))   # aba de games

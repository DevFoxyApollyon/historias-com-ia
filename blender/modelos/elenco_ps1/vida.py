# Vida nas cenas c_*: mãos do cenário articuladas, televisões com o elenco, nado, criança cega andando com a bengala, pés batendo na água.
# Carregado no fim de cenarios_reels.py, antes de p_cen (usa mat, cena, lampada, age...).
def _quadros(): return CENAS[QUEM_C][2]
# ---------- mãos: uma malha por braço, com formas (fecha, pulso, lado, curva, vira) animadas fora de fase ----------
def _malha_mao(h, e, G, fecha=0., pulso=0., lado=0., curva=0., vira=0., longo=1.0):
    """braço de h metros e grossura e; G = sorteio fixo do braço (dedos diferentes). Devolve os vértices; as faces são sempre as mesmas"""
    V, F = [], []
    def anel(M, w, d, n=6):
        k = len(V); V.extend(M @ Vector((math.cos(math.tau * i / n + .5) * w, math.sin(math.tau * i / n + .5) * d, 0)) for i in range(n)); return k
    def liga(a, b, n=6): F.extend((a + i, a + (i + 1) % n, b + (i + 1) % n, b + i) for i in range(n))
    R = lambda ax, g: Matrix.Rotation(math.radians(g), 4, ax); M = Matrix.Identity(4); ant = None; N = 7
    for i in range(N):   # antebraço: grosso perto do cotovelo, tendão, pulso fino
        t = i / (N - 1); w = e * (.62 + .30 * math.sin(math.pi * min(1, t * 1.35 + .12)) - .16 * t); k = anel(M, w, w * .82); liga(ant, k) if ant is not None else None; ant = k
        if i < N - 1: M = M @ R("X", curva / (N - 1)) @ R("Y", vira / (N - 1)) @ Matrix.Translation((0, 0, h / (N - 1)))
    M = M @ R("X", pulso) @ R("Y", lado)
    for dz, w, d in ((e * .35, .52, .42), (e * .75, .86, .40), (e * .95, 1.02, .38), (e * .45, .92, .30)): M = M @ Matrix.Translation((0, 0, dz)); k = anel(M, e * w, e * d); liga(ant, k); ant = k   # palma chata e larga
    F.append(tuple(ant + i for i in range(6))); P = M
    for q in range(5):   # quatro dedos de três juntas e o polegar
        pol = q == 4; x = (q - 1.5) * .50; ab, tm, cv = G[q]; c = (fecha * (.8 + .4 * cv)); L = e * longo * ((1.05, 1.22, 1.12, .88)[q] if not pol else .95) * tm; g = e * (.20 if not pol else .24)
        T = P @ (Matrix.Translation((x * e, 0, -.05 * e)) @ R("Y", x * 15 + ab * 5) if not pol else Matrix.Translation((e * .78, -.10 * e, -1.25 * e)) @ R("Y", 52 + ab * 6)); a = None
        for j in range(4):
            k = anel(T, g * (1, .92, .80, .34)[j], g * (1, .92, .80, .34)[j], 4); liga(a, k, 4) if a is not None else None; a = k
            if j < 3: T = T @ R("X", c * (.55, .9, .75)[j] * (1 if not pol else .5)) @ Matrix.Translation((0, 0, L * (.95, .75, .62)[j]))
        F.append(tuple(a + i for i in range(4)))
    return V, F
FORMAS = dict(fecha=dict(fecha=58), pulso=dict(pulso=38), lado=dict(lado=26), curva=dict(curva=34), vira=dict(vira=30)); _MAT_MAO = {}
def braco_c(x, y, z, h, tomba=0, m="c_cera", e=.055, gira=0):
    """braço que sai do chão ou da parede e se mexe sozinho: procura, fecha os dedos, treme; cada um no seu tempo"""
    R = random.Random(int((x * 7.3 + y * 131.7 + h * 17.9) * 1000)); G = [(R.uniform(-1, 1), R.uniform(.9, 1.15), R.uniform(0, 1)) for _ in range(5)]; lg = R.uniform(1.0, 1.35); V, F = _malha_mao(h, e, G, 12, -6, longo=lg)
    me = bpy.data.meshes.new("mao_fundo"); me.from_pydata(V, [], F); uv = me.uv_layers.new()
    for p in me.polygons:
        for k, li in enumerate(p.loop_indices): uv.data[li].uv = ((0, 0), (1, 0), (1, 1), (0, 1), (.5, 1), (0, .5))[k]
    me.materials.append(_MAT_MAO.setdefault(m, None) or _MAT_MAO.__setitem__(m, mat(m)) or _MAT_MAO[m]); o = bpy.data.objects.new("mao_fundo", me); cena.collection.objects.link(o); o.visible_shadow = m != "breu"
    o.shape_key_add(name="base"); K = {}
    for n, d in FORMAS.items():
        k = o.shape_key_add(name=n); a = dict(fecha=12, pulso=-6); a.update({q: a.get(q, 0) + v for q, v in d.items()}); W, _ = _malha_mao(h, e, G, longo=lg, **a); k.slider_min = -1; [setattr(k.data[i], "co", v) for i, v in enumerate(W)]; K[n] = k
    fa, p1, p2 = R.random(), R.uniform(34, 56), R.uniform(20, 32); puxa = R.uniform(.55, 1.0); q0 = R.randint(4, 40); N = _quadros(); o.location = (x, y, z)
    for f in range(1, N + 4, 2):
        s, s2 = sen(f / p1 + fa), sen(f / p2 + fa * 3); ag = max(0, sen((f + q0) / 44)) ** 3   # de vez em quando agarra o ar
        for n, v in (("fecha", .22 + .22 * s2 + .75 * ag), ("pulso", .35 * sen(f / p1 + fa + .18) + .35 * ag), ("lado", .65 * sen(f / p2 + fa)), ("curva", .55 * puxa * s), ("vira", .75 * puxa * sen(f / (p1 * 1.2) + fa + .3))): K[n].value = max(-1, min(1, v)); K[n].keyframe_insert("value", frame=f)
        o.rotation_euler = (math.radians(gira + 5 * s), math.radians(tomba + 7 * puxa * sen(f / (p1 * 1.1) + fa + .1)), 0); o.keyframe_insert("rotation_euler", frame=f); o.scale = (1, 1, 1 + .07 * sen(f / (p1 * 1.4) + fa)); o.keyframe_insert("scale", frame=f)
# ---------- televisões: cada canal é uma cena do elenco em 8 quadros (texturas_tv.py) ----------
def _canal(nome, passo, n=8):
    m = mat(nome, emis=1.0); nt = m.node_tree; t = next(k for k in nt.nodes if k.type == "TEX_IMAGE"); mp, tc = nt.nodes.new("ShaderNodeMapping"), nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(tc.outputs["UV"], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0]); s = mp.inputs["Location"]; R = random.Random(nome)
    for f in range(1, _quadros() + 2, passo):
        i = (f - 1) // passo; s.default_value = ((abs((i + 3) % (2 * n - 2) - (n - 1))) / n, 0, 0) if n > 1 else (R.randrange(16) / 16, R.randrange(16) / 16, 0); s.keyframe_insert("default_value", frame=f)   # vai e volta, sem pulo
    return m
def l_tvs(t):   # parede curva de televisões no escuro: o elenco vivendo as outras cenas
    chao("c_treva", 12, -8, 12, 0, 8, 8); C = sorted(os.path.basename(a)[:-4] for a in __import__("glob").glob(os.path.join(AQ, "tex", "tv_*.png"))); R = random.Random(4); fila = []; M_ = {}; TELAS = {}
    for j in range(8):
        for i in range(-6, 7):
            a = i * .186 + (j % 2) * .07; r = 5.2; x, y = r * math.sin(a), -1.0 + r * math.cos(a); g = -math.degrees(a); z = .22 + j * .67; k = R.random(); M = Matrix.Rotation(math.radians(g), 3, "Z"); cx(x, y, z, .86, .42, .60, "escuro", R=(0, 0, g)); cx(*(Vector((x, y, z + .03)) + M @ Vector((.36, -.215, 0))), .06, .02, .05, "metal", R=(0, 0, g))
            if k < .74:
                if not fila: fila = C[:]; R.shuffle(fila)
                T = fila.pop()
            else: T = "c_tv_chuvisco" if k < .95 else "c_tv_olho"
            TELAS.setdefault(T, []).append([Vector((x, y, z)) + M @ Vector(v) for v in ((-.38, -.222, .07), (.30, -.222, .07), (.30, -.222, .55), (-.38, -.222, .55))])
    for T, L in TELAS.items():
        tv = T.startswith("tv_"); me = bpy.data.meshes.new("tela"); me.from_pydata([v for q in L for v in q], [], [tuple(range(i * 4, i * 4 + 4)) for i in range(len(L))]); uv = me.uv_layers.new(); u = 1 / 8 if tv else 1
        for p in me.polygons:
            for li, c in zip(p.loop_indices, ((.001, 0), (u - .001, 0), (u - .001, 1), (.001, 1))): uv.data[li].uv = c
        me.materials.append(_canal(T, 3) if tv else _canal(T, 4, 1) if "chuvisco" in T else mat(T, emis=.95)); o = bpy.data.objects.new("tela", me); cena.collection.objects.link(o)
    monta(False); lampada(0, 2.4, 1.6, 40, (1, .84, .74), 1.2)
LUGARES["tvs"] = l_tvs
# ---------- ações novas ----------
def _corpo(b, f, rot, loc): b.a.rotation_euler = [math.radians(v) for v in rot]; b.a.location = loc; b.a.keyframe_insert("rotation_euler", frame=f); b.a.keyframe_insert("location", frame=f)
def _pernada(P, f, p, forca, dobra_=26):   # pernas alternadas: a coxa puxa, a canela e o pé vêm atrás
    for L, q, d in ((".L", 1, 0), (".R", -1, .5)): P["coxa" + L] = (-8 - forca * sen(f / p + d), -q * 5, 0); P["canela" + L] = (dobra_ * .8 + dobra_ * .7 * sen(f / p + d + .22), 0, 0); P["pe" + L] = (34 + 16 * sen(f / p + d + .36), 0, 0)
def nada(b, ac, f, N):
    t = f / N
    if ac == "afunda":   # ela desce devagar, acorda e estica a mão para ele
        k = tl(f, [(N * .35, 0), (N * .75, 1)]); a = sen(f / 38); P = dict(quadril=(5 * sen(f / 44), 5 * sen(f / 52), 0), peito=(-9 + 7 * sen(f / 44 + .1), 4 * a, 9 * sen(f / 50)), cabeca=(-12 + 8 * sen(f / 44 + .2) - 8 * k, 11 * sen(f / 50 + .15), 10 * sen(f / 46)), vento=20, livre=True); _pernada(P, f, 34, 17)
        P["braco.L"] = (-16 + 18 * sen(f / 38 + .1), -(66 + 26 * a), 14 * a); P["antebraco.L"] = (-20 - 16 * sen(f / 38 - .15), -10, 0); P["mao.L"] = (18 * sen(f / 38 - .3), 0, 0)
        P["braco.R"] = (-20 - 26 * k, 88 + 14 * sen(f / 38 + .25) + 50 * k, 0); P["antebraco.R"] = (-24 + 18 * k - 8 * a, 6, 0); P["mao.R"] = (14 * sen(f / 30), 0, 0); P["punho.R"] = -.2 * k; P["punho.L"] = .1 + .1 * a
        _corpo(b, f, (-14 + 5 * sen(f / 60), -24 + 9 * sen(f / 70 + .1), 8 * sen(f / 80)), (.42 + .05 * sen(f / 60), 0, -.42 - .20 * t + .03 * sen(f / 30)))
    elif ac == "mergulha":   # ele nada até ela: braçada, pernada e a mão que alcança
        r = f / 30; al = tl(f, [(N * .30, .25), (N * .80, 1)]); P = dict(quadril=(4 * sen(f / 15), 7 * sen(r), 0), peito=(-8 + 6 * sen(r + .1), 0, 14 * sen(r)), cabeca=(-20 + 5 * sen(r + .2), 0, -8 * sen(r)), vento=16, livre=True); _pernada(P, f, 15, 24, 20)
        P["braco.L"] = (-128 - 30 * al + 10 * sen(f / 26), -14 - 10 * (1 - al) * sen(r), 0); P["antebraco.L"] = (-26 + 20 * al, 0, 0); P["punho.L"] = -.2; P["mao.L"] = (10 * sen(f / 24), 0, 0)
        P["braco.R"] = (-62 + 72 * sen(r), 26 + 16 * cos_(r), 0); P["antebraco.R"] = (-30 - 22 * cos_(r), 0, 0)
        _corpo(b, f, (10 + 4 * sen(r), 152 + 5 * sen(f / 44), 6 * sen(r)), (-.86 + .10 * t, .2, 3.36 - .20 * t + .02 * sen(f / 15)))
    else:   # boia: braços abrem e fecham empurrando a água, pernas soltas, o corpo sobe e desce
        a = sen(f / 36); P = dict(quadril=(3 * a, 4 * sen(f / 50), 0), peito=(-7 + 4 * a, 0, 6 * sen(f / 44)), cabeca=(-8 + 4 * a, 12 * sen(f / 58), 8 * sen(f / 50)), vento=14, livre=True); _pernada(P, f, 30, 11, 18)
        for L, q in ((".L", 1), (".R", -1)): w = sen(f / 36 + (q < 0) * .12); P["braco" + L] = (-8 + 10 * w, -q * (72 + 26 * w), 0); P["antebraco" + L] = (-14 - 12 * sen(f / 36 - .15), -q * 10, 0); P["mao" + L] = (16 * sen(f / 36 - .28), 0, 0)
        _corpo(b, f, (-90 + 2 * a, 3 * sen(f / 50), -4 + 10 * t), (.03 * sen(f / 60), -.85, .16 + .022 * a))
    b.pose(f, P, 0, False)
_age = age
def age(b, ac, f, i, N, st, BO=()):
    fa = i * .31
    if ac in ("boia", "afunda", "mergulha"): return nada(b, ac, f, N)
    if ac == "tateia":   # a criança cega anda sozinha, ouvindo o caminho
        P = andar(f + 5, 26, .62, .4, b=b); P["vento"] = 5; v = tl(f, [(N * .35, 0), (N * .5, 1)]); soma(P, cabeca=(-3 + 3 * sen(f / 40), 9 * sen(f / 52) + 6 * v, -8 * sen(f / 44) - 16 * v), peito=(3, 0, 0)); bengala(P, b, f); b.pose(f, P); g = b.a.rotation_euler.z; st[0] += math.sin(g) * b.passo * b.e; st[1] -= math.cos(g) * b.passo * b.e; b.v_ = b.passo * b.e; return anda(b, f, *st)
    if ac == "acompanha":   # o gato anda do lado, no passo de quem ele segue, e olha para cima
        d = next(o for o, *_ in BO if o.humano); v = getattr(d, "v_", .012); P = quatro(f, 20, .62); soma(P, cabeca=(-16 + 4 * sen(f / 40), 0, 24 + 8 * sen(f / 36))); b.pose(f, P, .006 * abs(sen(f / 20)), False); st[1] -= v; return anda(b, f, *st)
    if ac in ("chapinha", "equilibra"):
        if ac == "equilibra":   # anda na água de braços abertos, olhando o próprio reflexo
            k = tl(f, [(N * .25, 0), (N * .42, 1), (N * .78, 1), (N * .95, .2)]); P = andar(f, 28, .86, .5, b=b); P["vento"] = 6; s = sen(f / 28); soma(P, cabeca=(20 * k, 4 * s, 8 * sen(f / 50)), peito=(4 * k, 5 * s * k, 0))
            for L, q in ((".L", 1), (".R", -1)): a = P["braco" + L]; P["braco" + L] = (a[0] * (1 - .6 * k), a[1] - q * k * (46 + 16 * sen(f / 28 + (q < 0) * .5)), a[2]); P["mao" + L] = (0, -q * 24 * k, 0)
            b.pose(f, P); g = b.a.rotation_euler.z; st[0] += math.sin(g) * b.passo * b.e; st[1] -= math.cos(g) * b.passo * b.e; return anda(b, f, *st)
        c = 18; u = f / c + fa; P = parado(f, fa, 1, b); al = [max(0, sen(u + d)) for d in (0, .5)]; P["altura"] += -.02 + .02 * abs(sen(u)); soma(P, cabeca=(12 + 5 * sen(2 * u), 7 * sen(u), 6 * sen(u)), peito=(5, -5 * sen(u), 8 * sen(u)), quadril=(0, 5 * sen(u), -6 * sen(u))); P["vento"] = 8   # bate os pés na água, no lugar
        for L, q, h in ((".L", 1, al[0]), (".R", -1, al[1])): P["pisa" + L] = (q * .075, -.02 - .10 * h, .17 * h, -16 * h, q * 10); P["braco" + L] = (-8, -q * (34 + 18 * sen(u + (q < 0) * .5)), 0); P["antebraco" + L] = (-34 - 12 * sen(2 * u), 0, q * 14); P["mao" + L] = (0, -q * 20, 0)
        b.pose(f, P); b.a.rotation_euler.z = math.radians(tl(f, [(1, -16), (N, 20)])); b.a.keyframe_insert("rotation_euler", frame=f); return
    return _age(b, ac, f, i, N, st, BO)
def _troca(c, quem, ac=None, **k):   # muda ação/posição de alguém numa cena pronta
    C = list(CENAS[c]); C[4] = [tuple([q, ro, k.get("x", x), k.get("y", y), k.get("g", g), ac or a, ex]) if q == quem else (q, ro, x, y, g, a, ex) for q, ro, x, y, g, a, ex in C[4]]; CENAS[c] = tuple(C)
CENAS["trilha"] = ("trilha", "laranja", 60, ((-.05, -4.6, 1.22), (.05, 0, .98), 36, (0, .008, 0)), [("lis", "base", -.12, 1.55, 0, "tateia", [(0, "neutro", "neutra"), (22, "neutro", "o"), (34, "feliz", "sorriso"), (46, "feliz", "riso")]), ("gato", "pe", .36, 1.35, 0, "acompanha", [(0, "neutro", "neutra"), (24, "neutro", "a"), (31, "feliz", "neutra")])])
_troca("espelho", "tico", "equilibra")
for n_, C_ in list(CENAS.items()):   # roupas mostradas na água: batem os pés em vez de ficar paradas
    if n_.startswith("roupa_") and C_[0] == "espelho": CENAS[n_] = (*C_[:2], 36, *C_[3:4], [(q, ro, x, y, g, "chapinha", ex) for q, ro, x, y, g, a, ex in C_[4]])

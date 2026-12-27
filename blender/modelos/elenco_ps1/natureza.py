# Natureza: nove árvores (sakura, bordo, ipê, jacarandá, ginkgo, bétula, salgueiro, carvalho, pinheiro), oito flores, samambaia, cogumelo, rochas com musgo e três lugares (sakura, jardim, bosque).
# Carregado por cenarios_reels.py depois de lugares_rua.py. arvore_de(tipo, x, y) antes de monta(); planta() depois.
nat = random.Random(77)
def _gira(P, c, e): R = Euler(e).to_matrix(); return [Vector(c) + R @ Vector(p) for p in P]
def _folha(forma):   # contorno de uma folha ou flor virada para +y: lista de (pontos, qual material)
    if forma == "folha": return [([(0, -.6, 0), (.42, 0, .10), (0, 1, 0), (-.42, 0, .10)], 0)]
    if forma == "lanca": return [([(0, -1, 0), (.16, 0, .05), (0, 1.5, 0), (-.16, 0, .05)], 0)]
    if forma == "leque": return [([(0, -.8, 0), (.9 * math.sin(a), .7 * math.cos(a), .08), (.9 * math.sin(a + .62), .7 * math.cos(a + .62), .08)], 0) for a in (-1.0, -.31, .38)]
    if forma == "bordo": A = [(0, -.7), (.30, -.25), (.95, -.30), (.55, .12), (.72, .62), (.26, .42), (0, 1.1), (-.26, .42), (-.72, .62), (-.55, .12), (-.95, -.30), (-.30, -.25)]; return [([(0, .05, .06), (*A[k], 0), (*A[(k + 1) % 12], 0)], 0) for k in range(12)]
    if forma == "flor5": return [([(0, 0, 0), (math.sin(a - .52) * .62, math.cos(a - .52) * .62, .20), (math.sin(a) * .95, math.cos(a) * .95, .16), (math.sin(a + .52) * .62, math.cos(a + .52) * .62, .20)], 0) for a in [math.tau * k / 5 for k in range(5)]]
def ramo(n, r, forma, m, t, achata=.5):
    V, F = [], []
    for _ in range(n):
        c = (nat.uniform(-r, r), nat.uniform(-r, r), nat.uniform(0, r * achata)); e = (nat.uniform(-.9, .9), nat.uniform(-.9, .9), nat.uniform(0, 6.3)); s = t * nat.uniform(.7, 1.25)
        for P, _m in _folha(forma): k = len(V); V += _gira([Vector(p) * s for p in P], c, e); F.append(tuple(range(k, k + len(P))))
    return V, F, m
def modelo_m(nome, objetos):   # como modelo(), mas cada objeto pode misturar materiais (caule verde + pétala + miolo)
    if nome in MODELOS: return MODELOS[nome]
    c = bpy.data.collections.new("inst_" + nome)
    for i, pecas in enumerate(objetos):
        V, F, I, Ms = [], [], [], []
        for v, f, m in pecas:
            if m not in Ms: Ms.append(m)
            k = len(V); V += [tuple(p) for p in v]; F += [tuple(q + k for q in w) for w in f]; I += [Ms.index(m)] * len(f)
        me = bpy.data.meshes.new(f"{nome}{i}"); me.from_pydata(V, [], F); uv = me.uv_layers.new()
        for p in me.polygons:
            p.material_index = I[p.index]
            for k, li in enumerate(p.loop_indices): uv.data[li].uv = ((0, 0), (1, 0), (1, 1), (0, 1))[k % 4]
        for m in Ms: me.materials.append(folha_viva(mat(m)) if m.startswith("v_") else mat(m))
        c.objects.link(bpy.data.objects.new(f"{nome}{i}", me))
    MODELOS[nome] = c; return c
# ---------- árvores ----------
# casca, folha, cor 1, cor 2, tamanho da folha, folhas por ramo, abertura dos galhos, quanto sobem, achatamento da massa, densidade
ARV = dict(sakura=("c_tronco_cereja", "flor5", "v_sakura", "v_sakura2", .052, 11, .92, .20, .62, 74), bordo=("tronco", "bordo", "v_bordo", "v_bordo2", .074, 8, .85, .25, .70, 62), ipe=("tronco", "flor5", "v_ipe", "v_ipe2", .062, 9, .75, .35, .75, 66), jacaranda=("tronco", "flor5", "v_jacaranda", "v_jacaranda2", .056, 10, .95, .22, .62, 70), ginkgo=("tronco", "leque", "v_ginkgo", "v_ginkgo2", .066, 9, .60, .55, .95, 62), betula=("c_tronco_betula", "folha", "v_betula", "v_betula2", .058, 8, .50, .60, .95, 44), salgueiro=("tronco", "lanca", "v_salgueiro", "v_salgueiro2", .060, 9, .95, .30, .55, 34), carvalho=("tronco", "folha", "v_carvalho", "v_carvalho2", .080, 10, .90, .28, .75, 60))
MASSAS = {}; PINHOS = []; FIOS = []
def arvore_de(tipo, x, y, h=3.0, R=1.5, tomba=0.0, giro=0.0):
    longe = y > 9
    if tipo == "pinheiro":
        tubo_([(x, y, -.1), (x + .04, y, h * .5), (x, y, h * 1.25)], [.17, .11, .03], "tronco", 7, 3)
        for k in range(7): z = h * (.26 + .145 * k); PINHOS.append(((x, y, z), R * (1 - k / 7.6) * nat.uniform(.88, 1.08), h * .20, longe))
        return
    casca_, _, _, _, _, _, abre, sobe, _, _ = ARV[tipo]; g = .10 + h * .035; g *= .55 if tipo == "betula" else 1; pontas = []
    def galho(p, d, L_, r, niv):
        lado = Vector((nat.uniform(-1, 1), nat.uniform(-1, 1), nat.uniform(-.3, .5))) * L_ * .13; q = p + d * L_ * .5 + lado; e = p + d * L_ + Vector((0, 0, L_ * sobe * .25)); tubo_([p, q, e], [r, r * .78, r * .56], casca_, 8 if niv == 0 else 6, 1)
        if niv >= 1: pontas.append((e, R * nat.uniform(.36, .50) * (1.12 if niv == 1 else .92)))
        if niv == 2 or (longe and niv == 1): return
        n = 5 if niv == 0 else 2; a0 = nat.uniform(0, 6)
        for k in range(n):
            a = a0 + math.tau * k / n + nat.uniform(-.25, .25); u = Vector((math.cos(a), math.sin(a), 0)); dn = (d * (1 - abre * .55) + u * abre + Vector((0, 0, sobe))).normalized(); galho(p + d * L_ * (nat.uniform(.72, 1.0) if niv == 0 else .95) if niv else e - d * L_ * .08 * (k % 3), dn, R * (.62 if niv == 0 else .46), r * .50, niv + 1)
    d0 = Vector((math.sin(tomba) * math.cos(giro), math.sin(tomba) * math.sin(giro), 1)).normalized(); galho(Vector((x, y, -.08)), d0, h * .62, g, 0); topo = Vector((x, y, 0)) + d0 * h * .62; pontas.append((topo + Vector((0, 0, R * .62)), R * .56)); [pontas.append((topo + Vector((math.cos(a) * R * .45, math.sin(a) * R * .45, R * .45)), R * .46)) for a in (.4, 2.5, 4.6)]
    [tubo_([(x, y, .20), (x + math.cos(a) * g * 1.5, y + math.sin(a) * g * 1.5, .06), (x + math.cos(a) * g * 3.4, y + math.sin(a) * g * 3.4, -.06)], [g * .6, g * .4, g * .12], casca_, 6) for a in [nat.uniform(0, .6) + k * 1.25 for k in range(5)]]   # raízes
    MASSAS.setdefault((tipo, longe), []).extend((tuple(p), r) for p, r in pontas)
def planta():   # põe as folhas de tudo o que arvore_de() montou
    for (tipo, longe), L_ in MASSAS.items():
        _, forma, m1, m2, t, n, _, _, ach, dens = ARV[tipo]; e = 2.0 if longe else 1.0; V, F = [], []
        for c, r in L_:
            for q in ((1.0,) if longe else (1.0, .62)): v, f = bola(c, r * q); v = [Vector((a.x, a.y, c[2] + (a.z - c[2]) * ach)) for a in v]; k = len(V); V += v; F += [tuple(i + k for i in w) for w in f]
        espalha(modelo(f"ramo_{tipo}{e}", [ramo(n, .13 * e, forma, m1, t * e), ramo(n, .11 * e, forma, m2, t * e), ramo(n, .15 * e, forma, m1, t * .85 * e)]), V, F, dens / e ** 2, 13, (.8, 1.4), True, .8, "Folhas_" + tipo)
        if tipo == "salgueiro":   # ramos compridos que caem até perto do chão
            def cordao(L__):
                V, F, _ = ramo(0, .1, "lanca", m1, t); z = 0
                while z > -L__: k = len(V); a = nat.uniform(0, 6.3); V += _gira([Vector(p) * t * e * 1.25 for p in _folha("lanca")[0][0]], (.03 * math.cos(a), .03 * math.sin(a), z), (math.radians(-112), 0, a)); F.append((k, k + 1, k + 2, k + 3)); z -= .038 * e
                k = len(V); return V + [(-.004, 0, 0), (.004, 0, 0), (.003, 0, -L__), (-.003, 0, -L__)], F + [(k, k + 1, k + 2, k + 3)], m1
            espalha(modelo(f"cordao{e}", [cordao(1.1), cordao(1.5), cordao(1.9)]), V, F, 13 / e, 17, (.75, 1.2), False, .07, "Cordoes")
    for longe in (False, True):
        V, F = [], []
        for c, r, h_, l_ in PINHOS:
            if l_ == longe:
                for r0, z0, r1, z1 in ((r, -h_ * .45, r * .55, 0), (r * .55, 0, .04, h_ * 1.1)): k = len(V); n = 11; V += [Vector((c[0] + math.cos(math.tau * i / n) * (r0 if q == 0 else r1) * (1.12 if i % 2 else .9), c[1] + math.sin(math.tau * i / n) * (r0 if q == 0 else r1) * (1.12 if i % 2 else .9), c[2] + (z0 if q == 0 else z1))) for q in (0, 1) for i in range(n)]; F += [(k + i, k + (i + 1) % n, k + n + (i + 1) % n, k + n + i) for i in range(n)]
        e = 1.8 if longe else 1.0
        if F: espalha(modelo(f"agulha{e}", [ramo(16, .10 * e, "lanca", "v_pinho", .062 * e, .4), ramo(14, .12 * e, "lanca", "v_hera", .056 * e, .4)]), V, F, 62 / e ** 2, 19, (.8, 1.4), True, .5, "Agulhas")
    MASSAS.clear(); PINHOS.clear()
def chao_de(tipo, x0, x1, y0, y1, dens=26, z=.012): _, forma, m1, m2, t, *_ = ARV[tipo]; espalha(modelo(f"caida_{tipo}", [ramo(3, .10, forma, m1, t * .9, .02), ramo(2, .08, forma, m2, t, .02), ramo(4, .14, forma, m1, t * .8, .02)]), *RET(x0, x1, y0, y1, z), dens, 23, (.7, 1.2), nome="Caidas_" + tipo)   # folhas caídas
# ---------- flores ----------
def _petala(c, a, ini, l, w, sobe, cai=0.0):   # pétala em três partes, presa em c, para o lado a
    d, s = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); u = Vector((0, 0, 1)); c = Vector(c); P = [c + d * ini, c + d * (ini + l * .5) + u * sobe * .7, c + d * (ini + l) + u * (sobe - cai)]
    return [P[0] - s * w * .3, P[0] + s * w * .3, P[1] + s * w, P[1] - s * w, P[2] + s * w * .45, P[2] - s * w * .45], [(0, 1, 2, 3), (3, 2, 4, 5)]
def _junta(L_, m):
    V, F = [], []
    for v, f in L_: k = len(V); V += v; F += [tuple(q + k for q in w) for w in f]
    return V, F, m
def _haste(h, e=.006, folhas=2, lf=.09): V = [(-e, 0, 0), (e, 0, 0), (e * .7 + .012, 0, h), (-e * .7 + .012, 0, h), (0, -e, 0), (0, e, 0), (.012, e * .7, h), (.012, -e * .7, h)]; F = [(0, 1, 2, 3), (4, 5, 6, 7)]; L_ = [(V, F)] + [_petala((0, 0, h * (.12 + .22 * k)), nat.uniform(0, 6.3), .004, lf, lf * .20, lf * .6, lf * .25) for k in range(folhas)]; return _junta(L_, "v_capim")
def _miolo(c, r, m, n=7): c = Vector(c); return [c + Vector((math.cos(math.tau * k / n) * r, math.sin(math.tau * k / n) * r, 0)) for k in range(n)] + [c + Vector((0, 0, r * .7))], [(k, (k + 1) % n, n) for k in range(n)], m
def flor_de(tipo, h, cor=None):
    c = (.012, 0, h); A = lambda n, f=0: [math.tau * k / n + f for k in range(n)]
    if tipo == "margarida": return [_haste(h), _junta([_petala(c, a, .010, .040, .0095, .006, .008) for a in A(11)], cor or "v_pet_branco"), _miolo(c, .014, "v_miolo")]
    if tipo == "girassol": return [_haste(h, .012, 5, .20), _junta([_petala(c, a, .045, .070, .020, .02, .01) for a in A(14)] + [_petala((c[0], 0, h - .006), a, .045, .085, .020, .01, .02) for a in A(14, .22)], "v_pet_amarelo"), _miolo(c, .055, "v_miolo2", 11)]
    if tipo == "tulipa": return [_haste(h, .008, 3, .17), _junta([_petala(c, a, .006, .026, .022, .055, -.022) for a in A(3)] + [_petala(c, a, .004, .018, .020, .050, -.026) for a in A(3, 1.05)], cor or "v_pet_vermelho")]
    if tipo == "papoula": return [_haste(h, .004, 2, .08), _junta([_petala(c, a, .004, .052, .040, .022, -.006) for a in A(4)], cor or "v_pet_vermelho"), _miolo(c, .013, "v_miolo2", 6)]
    if tipo == "lavanda": return [_haste(h, .004, 3, .10), _junta([_petala((c[0], 0, h * (.60 + .058 * k)), a, .001, .017, .008, .012) for k in range(8) for a in A(4, k * .7)], cor or "v_pet_lilas")]
    if tipo == "rosa": return [_haste(h, .007, 4, .09), _junta([_petala((c[0], 0, h - .004 * q), a, .003 + .003 * q, .010 + .010 * q, .013 + .006 * q, .034 - .005 * q, -.006 + .006 * q) for q in range(4) for a in A(3 + q, q * .6)], cor or "v_pet_rosa")]
    if tipo == "hortensia": return [_haste(h, .008, 6, .15), _junta([_petala(p, a, .001, .017, .011, .004) for p in [Vector(c) + Vector((math.cos(t) * math.sin(f), math.sin(t) * math.sin(f), math.cos(f) * .8)) * .062 for t, f in [(k * 2.4, math.acos(1 - 1.5 * (k + .5) / 22)) for k in range(22)]] for a in A(4, p.x * 40)], cor or "v_pet_azul")]
    if tipo == "aranha": return [_haste(h, .006, 0), _junta([_petala((c[0] + math.cos(b) * .03, math.sin(b) * .03, h), b + d, .004, .058, .005, .036, .055) for b in A(6) for d in (-.35, 0, .35)] + [_petala((c[0] + math.cos(b) * .03, math.sin(b) * .03, h), b, .01, .085, .0014, .060, -.02) for b in A(12)], cor or "v_pet_vermelho")]
def canteiro(tipo, x0, x1, y0, y1, dens=18, h=None, cores=(None,), z=0, s=41):
    h = h or dict(margarida=.20, girassol=1.05, tulipa=.30, papoula=.36, lavanda=.42, rosa=.36, hortensia=.42, aranha=.40)[tipo]; espalha(modelo_m(f"flor_{tipo}{h}{cores}", [flor_de(tipo, h * k, c) for c in cores for k in (.85, 1.1)]), *RET(x0, x1, y0, y1, z), dens, s, (.8, 1.25), gira=.16, nome="Flor_" + tipo)
def samambaias(x0, x1, y0, y1, dens=2.5, z=0, s=51):
    def pe(n, l):
        V, F = [], []
        for k in range(n):
            a = math.tau * k / n + nat.uniform(-.3, .3); d, w = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); L_ = l * nat.uniform(.75, 1.15)
            for i in range(1, 11): t = i / 10; p = d * L_ * t + Vector((0, 0, L_ * (1.05 * t - .85 * t * t))); c = .24 * L_ * math.sin(math.pi * (.15 + .85 * t)) + .01; [(V.extend([p, p + w * q * c * .5 + d * .022 * L_, p + w * q * c - Vector((0, 0, c * .22)), p + w * q * c * .5 - d * .030 * L_]), F.append(tuple(range(len(V) - 4, len(V))))) for q in (-1, 1)]
        return V, F, "v_samambaia"
    espalha(modelo("samambaia", [pe(8, .42), pe(7, .55), pe(9, .34)]), *RET(x0, x1, y0, y1, z), dens, s, (.7, 1.3), gira=.12, nome="Samambaia")
def cogumelos(x0, x1, y0, y1, dens=1.2, z=0, s=61):
    def um(h, r):
        n = 9; an = lambda q, zz: [(math.cos(math.tau * k / n) * q, math.sin(math.tau * k / n) * q, zz) for k in range(n)]; L_ = [an(r * .26, 0), an(r * .20, h)]; T_ = [an(r * .22, h * .96), an(r, h), an(r * .82, h + r * .42), an(r * .3, h + r * .66)]; f = lambda A: [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(A) - 1) for k in range(n)]
        return [(sum(L_, []), f(L_), "creme"), (sum(T_, []), f(T_) + [tuple(range(3 * n, 4 * n))], "vermelho")]
    espalha(modelo_m("cogumelo", [um(.07, .035), um(.10, .05), um(.05, .028)]), *RET(x0, x1, y0, y1, z), dens, s, (.8, 1.5), gira=.15, nome="Cogumelo")
def rocha(x, y, r, z=0, musgo=True, s=None):   # pedra grande lapidada, musgo no lado de cima
    g = random.Random(s if s is not None else int(x * 97 + y * 31)); n, A = 9, []
    for q, h in ((.72, -.15), (1.0, .10), (.98, .42), (.74, .74), (.34, .93)): A.append([Vector((x + math.cos(math.tau * k / n + q) * r * q * g.uniform(.80, 1.18), y + math.sin(math.tau * k / n + q) * r * q * .82 * g.uniform(.80, 1.18), z + r * .82 * h * g.uniform(.88, 1.12))) for k in range(n)])
    c = Vector((x, y, z + r * .80)); Q = [[a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]] for a, b in zip(A, A[1:]) for k in range(n)] + [[A[-1][k], A[-1][(k + 1) % n], c, c] for k in range(0, n)]
    for q in Q: no = (q[1] - q[0]).cross(q[2] - q[0]); no = no.normalized() if no.length > 1e-9 else Vector((0, 0, 1)); q4(q, "c_musgo" if musgo and no.z > g.uniform(.55, .80) else "c_rocha", max(.3, r), max(.3, r))
def lanterna_pedra(x, y, e=26):   # lanterna japonesa de pedra, acesa
    torno([(0, 0), (.20, 0), (.20, .08), (.10, .14), (.075, .20), (.075, .62), (.15, .70), (.17, .76), (0, .76)], "c_rocha", em(x, y, 0), 6); [cx(x + a * .10, y + b * .10, .76, .035, .035, .20, "c_rocha") for a in (-1, 1) for b in (-1, 1)]; torno([(0, .94), (.27, .95), (.25, 1.0), (.07, 1.14), (.05, 1.20), (.06, 1.24), (0, 1.30)], "c_rocha", em(x, y, 0), 6); cx(x, y, .77, .13, .13, .17, "c_lampada", 1, 1, 6.0); lampada(x, y - .28, .92, e, (1, .66, .34), .12)
def lago(x0, x1, y0, y1, z=-.10, cor=(.030, .055, .060)):   # água parada, lisa: recebe o reflexo planar
    m = bpy.data.materials.new("lago"); m.use_nodes = True; nt = m.node_tree; p = nt.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (*cor, 1); p.inputs["Roughness"].default_value = .035; p.inputs["Specular IOR Level"].default_value = 1.0; p.inputs["IOR"].default_value = 1.6; n, b, tc = (nt.nodes.new("ShaderNode" + k) for k in ("TexNoise", "Bump", "TexCoord")); n.noise_dimensions = "4D"; n.inputs["Scale"].default_value = 2.2; n.inputs["Detail"].default_value = 2; b.inputs["Strength"].default_value = .05; b.inputs["Distance"].default_value = .10; L = nt.links; L.new(tc.outputs["Object"], n.inputs["Vector"]); L.new(n.outputs[0], b.inputs["Height"]); L.new(b.outputs[0], p.inputs["Normal"])
    for f, v in ((1, 0), (60, 1.2)): n.inputs["W"].default_value = v; n.inputs["W"].keyframe_insert("default_value", frame=f)
    o = _obj("Lago", [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m); LAGOS.append((x0, x1, y0, y1, z)); return o
LAGOS = []
def borboletas(n, x0, x1, y0, y1, z0=.5, z1=1.6):   # duas asas que batem
    for k in range(n):
        x, y, z, m = nat.uniform(x0, x1), nat.uniform(y0, y1), nat.uniform(z0, z1), ("v_pet_amarelo", "v_pet_azul", "v_pet_laranja", "v_pet_branco")[k % 4]; pai = bpy.data.objects.new("Borboleta", None); cena.collection.objects.link(pai); fa = nat.uniform(0, 6)
        for f in range(1, 80, 6): t = f / 24 + fa; pai.location = (x + .35 * math.sin(t * .9), y + .3 * math.cos(t * .7), z + .14 * math.sin(t * 2.3)); pai.keyframe_insert("location", frame=f)
        pai.rotation_euler = (.35, 0, nat.uniform(0, 6))
        for s in (-1, 1):
            o = _obj("Asa", [(0, -.030, 0), (s * .055, -.045, 0), (s * .075, .040, 0), (s * .020, .052, 0), (0, .02, 0)], [(0, 1, 2, 3, 4)], folha_viva(mat(m))); o.parent = pai
            for f in range(1, 80, 2): o.rotation_euler.y = -s * (.15 + .95 * (f // 2 % 2)); o.keyframe_insert("rotation_euler", frame=f)
# ---------- lugares ----------
def l_sakura(t):   # alameda de cerejeiras: caminho de lajes, lanternas de pedra, lago com ponte vermelha, pétalas e bruma baixa
    chao("c_grama", 40, -10, -1.2 + 60, -.02, 40, 60); alt = lambda y: .28 * math.sin(y * .32)
    for i in range(22):
        y = -4.2 + i * 1.02; x = alt(y); g = nat.uniform(-5, 5); [cx(x + dx, y + dy, -.03, w, .92, .055 + nat.uniform(0, .012), "c_laje", 1, 1, 0.0, (0, 0, g)) for dx, dy, w in (((-.46, 0, .84), (.44, .06, .90)) if i % 2 else ((-.62, 0, .52), (.20, -.04, 1.06), (.90, .05, .28)))]
    for y, s, tb in ((.9, -1, .20), (2.6, 1, .24), (5.4, -1, .16), (7.4, 1, .20), (10.5, -1, .1), (12.5, 1, .1), (16, -1, 0), (18, 1, 0), (22, -1, 0), (24, 1, 0)): arvore_de("sakura", s * (2.35 + .1 * (y % 3)), y, 3.3, 1.75, tb, 0 if s < 0 else math.pi)
    [arvore_de("sakura", -11 + k * 3.1, 31 + 2 * math.sin(k * 2.1), 3.6, 2.2) for k in range(8)]; [arvore_de("pinheiro", -20 + k * 4.4, 40 + 2 * math.sin(k * 1.7), 6.0, 2.2) for k in range(10)]
    for x, y in ((-1.35, 1.9), (1.42, 5.0), (-1.30, 9.0), (1.5, 13.5)): lanterna_pedra(x + alt(y), y)
    for x, y, r in ((-1.85, -.55, .34), (-2.35, -.2, .22), (1.75, .75, .30), (1.55, 1.12, .17), (-1.6, 4.2, .26), (2.0, 4.0, .36), (-1.9, 7.4, .3), (1.9, 9.0, .34)): rocha(x, y, r, -.03)
    # ponte vermelha arqueada no fundo
    P = [(-1.5 + 3.0 * k / 12, 26 + 0, .15 + .75 * math.sin(math.pi * k / 12)) for k in range(13)]
    for dy in (-.7, .7): tubo_([(x, y + dy, z + .55) for x, y, z in P], .045, "vermelho", 6); [tubo_([(x, y + dy, z), (x, y + dy, z + .62)], .04, "vermelho", 6) for x, y, z in P[::2]]
    [cx(x, y, z, .27, 1.5, .06, "c_tabua") for x, y, z in P]; monta(); planta(); chao_de("sakura", -4, 4, -4, 14, 30); matinho(-7, -1.05, -4, 14, 26, .14); matinho(1.15, 7, -4, 14, 26, .14, s=3)
    canteiro("hortensia", -2.7, -1.35, -1.8, 1.6, 2.4, cores=("v_pet_azul", "v_pet_lilas", "v_pet_rosa")); canteiro("hortensia", 1.45, 2.8, -1.6, .5, 2.4, cores=("v_pet_rosa", "v_pet_branco"), s=43); canteiro("margarida", -5, -1.2, -3, 9, 5, s=45); canteiro("margarida", 1.3, 5, -3, 9, 5, s=46); samambaias(-3.2, -1.6, 2, 9, 1.0); samambaias(1.7, 3.2, 1.6, 9, 1.0, s=52); folhas_(90, "v_sakura", .35, .8, .022, area=(2.8, -2.4, 6))
def l_jardim(t):   # campo de flores na beira do lago: girassóis, tulipas, lavanda, papoulas, salgueiro, ipê e jacarandá
    chao("c_grama", 40, -10, 11.0, 0, 40, 20); chao("c_grama", 40, 24, 60, .02, 40, 20); lago(-40, 40, 10.9, 24.2, -.14); q4([(-40, 11, 0), (40, 11, 0), (40, 11.3, -.2), (-40, 11.3, -.2)], "c_terra", 40, 1); q4([(-.42, -10, .008), (.42, -10, .008), (.62, 10.6, .008), (-.62, 10.6, .008)], "c_terra", 1, 14)
    arvore_de("salgueiro", -3.6, 8.2, 3.8, 2.0, .1, 0); arvore_de("ipe", 3.5, 7.4, 3.0, 1.7); arvore_de("jacaranda", 6.8, 9.4, 3.4, 2.0); arvore_de("betula", -6.4, 6.0, 4.2, 1.1); arvore_de("betula", -7.2, 7.4, 4.6, 1.2)
    [arvore_de(("carvalho", "ipe", "carvalho", "jacaranda", "sakura", "carvalho")[k % 6], -19 + k * 3.0, 28 + 2 * math.sin(k * 2.3), 3.4, 2.3) for k in range(14)]
    for k in range(9): rocha(-8 + k * 2.0 + nat.uniform(-.4, .4), 10.9, nat.uniform(.2, .42), -.08)
    for x, y, r in ((-.85, -.4, .20), (.92, 1.6, .24), (-1.05, 3.6, .28)): rocha(x, y, r, -.03)
    for k in range(14): cx(-9 + k * 1.45, 5.4, 0, .09, .09, .86, "branco"); cx(-8.28 + k * 1.45, 5.4, .34, 1.45, .035, .09, "branco"); cx(-8.28 + k * 1.45, 5.4, .62, 1.45, .035, .09, "branco")
    monta(); planta(); F_ = (("tulipa", ("v_pet_vermelho", "v_pet_amarelo", "v_pet_rosa"), 24), ("lavanda", (None,), 40), ("papoula", (None, "v_pet_laranja"), 20), ("margarida", (None, "v_pet_amarelo"), 30))
    for s in (-1, 1):
        for k, (n, c, d) in enumerate(F_ if s < 0 else F_[::-1]): y = -3.0 + k * 1.75; canteiro(n, *sorted((s * .62, s * 5.2)), y, y + 1.6, d, cores=c, s=60 + k + s)
        canteiro("girassol", *sorted((s * 1.3, s * 6.5)), 4.2, 5.2, 5.5, s=70 + s); canteiro("rosa", *sorted((s * .7, s * 1.3)), 4.0, 5.2, 9, cores=("v_pet_rosa", "v_pet_vermelho", "v_pet_branco"), s=75 + s); matinho(*sorted((s * .5, s * 7)), -4, 10.8, 22, .13, flores=False, s=80 + s)
    borboletas(7, -1.8, 1.8, -1.2, 3.5); chao_de("ipe", 1.6, 5.5, 5.6, 9.4, 14)
def l_bosque(t):   # bosque de outono de manhã: bordos, ginkgos e bétulas na neblina, riacho, pedras com musgo, samambaias e cogumelos
    lago(-1.0, 40, 3.7, 5.0, -.16, (.05, .045, .035)); lago(-40, -1.0, 3.7, 5.0, -.16, (.05, .045, .035)); chao("c_terra", 40, -10, 3.7, 0, 30, 10); chao("c_terra", 40, 5.0, 60, 0, 30, 30); [q4([(-40, y, 0), (40, y, 0), (40, y + d, -.2), (-40, y + d, -.2)], "c_musgo", 50, 1) for y, d in ((3.7, .10), (5.0, -.10))]
    for x, y, tp in ((-2.3, 1.7, "bordo"), (2.55, 2.3, "ginkgo"), (-3.6, 6.2, "betula"), (-2.7, 6.9, "betula"), (3.2, 6.6, "bordo"), (1.9, 8.4, "betula"), (-4.8, 9.2, "ginkgo"), (-1.9, 11, "bordo"), (2.9, 12, "ginkgo"), (5.4, 10.5, "bordo"), (-6.5, 14, "bordo"), (.9, 16, "betula"), (-3, 18, "ginkgo"), (4, 19, "bordo"), (-7, 22, "carvalho"), (0, 24, "bordo"), (7, 23, "ginkgo")): arvore_de(tp, x, y, 4.2 if tp == "betula" else 3.5, 1.2 if tp == "betula" else 1.8, .08, x)
    [arvore_de("pinheiro", -18 + k * 3.3, 32 + 3 * math.sin(k * 1.9), 7, 2.3) for k in range(12)]
    for x, y, r in ((-1.45, .35, .42), (-1.95, -.35, .26), (1.55, .95, .36), (1.95, .35, .22), (-.95, 3.75, .34), (.95, 3.65, .28), (1.8, 4.9, .42), (-1.9, 5.0, .38), (-.05, 5.6, .30), (3.0, 3.8, .4), (-3.2, 3.7, .36)): rocha(x, y, r, -.05)
    for k in range(4): rocha(-.30 + .16 * (k % 2), 3.85 + k * .32, .19, -.16, False, k)   # pedras para atravessar
    P = [(1.1, -.2, .12), (1.7, .1, .13), (2.6, .5, .15), (3.4, .9, .12)]; tubo_(P, [.15, .16, .15, .13], "tronco", 10, 3); torno([(0, .004), (.145, .004)], "c_tabua", Matrix.Translation((1.1, -.2, .12)) @ Vector((-.9, -.42, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4(), 10)   # tronco caído
    monta(); planta(); [chao_de(tp, x0, x1, y0, y1, d) for tp, x0, x1, y0, y1, d in (("bordo", -5, .8, -4, 3.6, 26), ("ginkgo", -.4, 5, -4, 3.6, 24), ("bordo", -7, 7, 5.1, 14, 14))]; samambaias(-4, -.95, -.6, 3.4, 2.2); samambaias(1.1, 4, 1.0, 3.5, 2.2, s=53); samambaias(-6, 6, 5.2, 12, .9, s=54); cogumelos(1.0, 3.2, -.6, .3, 9, s=62); cogumelos(-2.6, -1.0, -.4, 1.6, 4, s=63); canteiro("aranha", -3.2, -1.1, -1.6, 2.8, 2.6); canteiro("aranha", 1.6, 3.6, 1.4, 3.4, 3.0, s=44); matinho(-6, 6, -4, 3.5, 5, .13, "v_capim", flores=False); folhas_(46, "v_bordo", .3, .7, .030, area=(2.8, -2.2, 6)); feixe((-4.5, 13, 9), (.6, 1.0, 0), 5200, (1, .84, .60), 30)
def guitarra_(x, y, cor, g=0, baixo=False):   # guitarra no suporte
    M = em(x, y, .10, -12, 0, g); L_ = .86 if baixo else .72; C = [(.0, .02), (.13, .0), (.19, .10), (.13, .20), (.17, .32), (.12, .40), (.05, .34), (-.05, .34), (-.13, .42), (-.17, .32), (-.12, .20), (-.18, .10), (-.12, .0)]
    a, b = [M @ Vector((p, -.025, q)) for p, q in C], [M @ Vector((p, .025, q)) for p, q in C]; n = len(C); [q4([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], cor) for k in range(n)]; o_ = M @ Vector((0, -.026, .19)); [q4([o_, a[(k + 1) % n], a[k], o_], cor) for k in range(n)]
    P = lambda x0, x1, z0, z1, d, m: q4([M @ Vector((x0, d, z0)), M @ Vector((x1, d, z0)), M @ Vector((x1, d, z1)), M @ Vector((x0, d, z1))], m)
    tubo_([M @ Vector((0, -.02, .30)), M @ Vector((0, -.02, .34 + L_))], .022, "tronco", 6); P(-.045, .045, .33 + L_, .46 + L_, -.03, cor); P(-.05, .05, .10, .13, -.034, "metal"); P(-.045, .045, .20, .23, -.034, "breu"); [P(-.013 + k * .008, -.012 + k * .008, .12, .38 + L_, -.043, "metal") for k in range(4)]; P(.02, .12, .05, .20, -.031, "creme")
    for s in (-1, 1): tubo_([(x + s * .16, y - .05, 0), (x, y + .08, .34)], .012, "ferro", 5)
def caixa_som(x, y, z=0, w=.62, h=.62, g=0):
    cx(x, y, z, w, .34, h, "breu", 1, 1, 0.0, (0, 0, g)); M = em(x, y, z, 0, 0, g); q4([M @ Vector(p) for p in ((-w * .45, -.172, .04), (w * .45, -.172, .04), (w * .45, -.172, h - .14), (-w * .45, -.172, h - .14))], "chumbo"); [torno([(w * .19, 0), (w * .17, .012), (.05, -.02), (0, -.01)], "escuro", M @ em(s * w * .22, -.174, h * .40, 90), 14) for s in (-1, 1)]; q4([M @ Vector(p) for p in ((-w * .45, -.174, h - .11), (w * .45, -.174, h - .11), (w * .45, -.174, h - .03), (-w * .45, -.174, h - .03))], "metal")
    [torno([(.014, 0), (.012, .02), (0, .02)], "creme", M @ em(-w * .38 + k * w * .12, -.175, h - .07, 90), 8) for k in range(6)]; p = M @ Vector((w * .38, -.18, h - .07)); cx(p.x, p.y, p.z, .02, .01, .02, "vermelho", 1, 1, 6.0)
def bateria_(x, y):
    T_ = lambda a, b, z, r, h, rx, m: (torno([(0, 0), (r, 0), (r * 1.03, .02), (r, .04), (r, h - .04), (r * 1.03, h - .02), (r, h), (0, h)], m, em(x + a, y + b, z, rx), 18), torno([(r * .99, h + .003), (0, h + .004)], "branca", em(x + a, y + b, z, rx), 18))
    T_(0, .30, .30, .30, .42, 90, "vermelho"); T_(-.24, -.02, .66, .15, .18, 14, "vermelho"); T_(.24, -.02, .66, .16, .20, 14, "vermelho"); T_(.58, .12, .14, .22, .40, 0, "vermelho"); T_(-.55, .10, .46, .18, .14, 6, "metal"); [tubo_([(x + a, y + b, 0), (x + a, y + b, z)], .012, "metal", 5) for a, b, z in ((-.80, .25, 1.12), (.78, .30, 1.20), (-.95, 0, .82), (-.55, .15, .46))]; [torno([(.24, 0), (.06, .03), (0, .05)], "amarelo_f", em(x + a, y + b, z, 10, k * 6), 18) for k, (a, b, z) in enumerate(((-.80, .25, 1.12), (.78, .30, 1.20), (-.95, 0, .82)))]; torno([(0, .44), (.17, .44), (.17, .50), (0, .52)], "breu", em(x, y + .95, 0), 14)
def l_garagem(t):   # garagem de ensaio: bateria, guitarras, caixas de som, tapete, cartazes, varal de luzes e neon
    chao("c_concreto", 4.2, -7, 4.6, 0, 6, 8); cx(0, 4.6, 0, 8.4, .2, 3.3, "c_tijolinho", 4, 2); [cx(s * 4.2, -1.2, 0, .2, 11.8, 3.3, "c_tijolinho", 6, 2) for s in (-1, 1)]; cx(0, -1.2, 3.3, 8.6, 11.8, .12, "c_tabua", 4, 6); [cx(0, y, 3.08, 8.4, .16, .22, "tronco", 4, 1) for y in (-3, -.6, 1.8, 4.2)]
    cx(0, 1.6, 0, 5.0, 3.9, .016, "vinho", 1, 1); [cx(a, 1.6, .0, .10, 3.7, .021, "creme") for a in (-2.35, 2.35)]; [cx(0, b, .0, 4.8, .10, .021, "creme") for b in (-.20, 3.40)]; bateria_(0, 3.15); [caixa_som(*a) for a in ((-1.75, 3.75, 0, .74, .74), (-1.75, 3.75, .75, .66, .36), (1.85, 3.75, 0, .74, .74), (1.85, 3.75, .75, .74, .74), (-3.1, 2.6, 0, .62, .62, 28), (3.15, 2.4, 0, .62, .62, -28))]
    guitarra_(-2.45, 3.0, "vermelho", 14); guitarra_(2.55, 3.05, "azul", -12); guitarra_(-3.35, 1.4, "creme", 40, True); [tubo_([(a, b, 0), (a, b, 1.25), (a + .1, b - .18, 1.42)], .012, "ferro", 6) for a, b in ((-1.15, 2.55), (1.2, 2.6))]; [torno([(.0, 0), (.022, .02), (.030, .07), (.0, .11)], "chumbo", em(a + .1, b - .18, 1.40, 60), 8) for a, b in ((-1.15, 2.55), (1.2, 2.6))]
    for k, n in enumerate(("grunge", "mascarados", "aranha", "desfile", "rosas", "onda")): a = -3.45 + k * .86 + (1.75 if k > 2 else 0); z = 1.92 + .10 * math.sin(k * 2.1); q4([(a, 4.485, z), (a + .62, 4.485, z + .01), (a + .61, 4.485, z + .86), (a + .01, 4.485, z + .86)], "c_cartaz_" + n)   # cartazes de show
    P = [(-.62, 0), (-.40, .44), (-.18, 0), (.02, .44), (.24, 0), (.44, .44), (.64, 0)]; [cx(a[0], 4.44, 2.30 + a[1], .035, .03, math.hypot(b[0] - a[0], b[1] - a[1]), "rosinha", 1, 1, 7.0, (0, math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])), 0)) for a, b in zip(P, P[1:])]   # onda de neon
    for s, y0 in ((0, -.4), (1, 1.4)):
        for k in range(17): a = k / 16; x = -4 + 8 * a; z = 2.98 - .34 * math.sin(math.pi * (a * 2 % 1)); cx(x, y0, z - .07, .05, .05, .07, "c_lampada", 1, 1, 7.0); k and fio((x - .5, y0, z0), (x, y0, z), .0, .006); z0 = z
    [tubo_([(a, 2.9, .02), (a * .7, 1.8, .02), (a * .2 + .4, 1.0, .02), (a * .5, .2, .02)], .010, "breu", 5) for a in (-1.7, 1.8)]; cx(-3.5, -.4, 0, .6, .8, .45, "c_tabua", 1, 1); cx(3.55, .2, 0, .7, .5, .9, "c_verde_metal", 1, 1); monta(); lampada(0, 3.9, 2.4, 55, (1, .42, .60), .4); lampada(-2.4, .2, 2.7, 80, (1, .74, .46), .3); lampada(2.4, .2, 2.7, 80, (1, .74, .46), .3); lampada(-1.6, -3.2, 2.7, 210, (1, .86, .70), .35); lampada(1.9, -2.4, 2.5, 90, (1, .60, .66), .35)

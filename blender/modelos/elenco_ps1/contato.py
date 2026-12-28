# O que encosta e o que ilumina: sombra embaixo dos pés, ondas na água, refletores do estúdio. Carregado por anima.py depois de quad() e sol().
def _mistura(nome, cor, raio=None):   # cor chapada com transparência vinda da cor do objeto (e de um degradê redondo)
    m = bpy.data.materials.new(nome); m.use_nodes = True; m.surface_render_method = "BLENDED"; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links
    s, x, tr, em, oi = (N.new("ShaderNode" + n) for n in ("OutputMaterial", "MixShader", "BsdfTransparent", "Emission", "ObjectInfo")); em.inputs[0].default_value = (*cor, 1); L.new(tr.outputs[0], x.inputs[1]); L.new(em.outputs[0], x.inputs[2]); L.new(x.outputs[0], s.inputs[0]); a = oi.outputs["Alpha"]
    if raio:
        tc, ln, mr, mu = N.new("ShaderNodeTexCoord"), N.new("ShaderNodeVectorMath"), N.new("ShaderNodeMapRange"), N.new("ShaderNodeMath"); ln.operation = "LENGTH"; mr.interpolation_type = "SMOOTHSTEP"; mu.operation = "MULTIPLY"
        mr.inputs[1].default_value, mr.inputs[2].default_value, mr.inputs[3].default_value, mr.inputs[4].default_value = raio, 1, 1, 0; L.new(tc.outputs["Object"], ln.inputs[0]); L.new(ln.outputs["Value"], mr.inputs[0]); L.new(mr.outputs[0], mu.inputs[0]); L.new(a, mu.inputs[1]); a = mu.outputs[0]
    L.new(a, x.inputs[0]); return m
def _obj(nome, V, F, m):
    me = bpy.data.meshes.new(nome); me.from_pydata(V, [], F); me.materials.append(m); o = bpy.data.objects.new(nome, me); o.visible_shadow = False; cena.collection.objects.link(o); return o
def _anel(nome, m, larg):   # anel de raio 1, deitado
    n = 30; A = [(math.cos(math.tau * i / n), math.sin(math.tau * i / n)) for i in range(n)]; return _obj(nome, [(x, y, 0) for x, y in A] + [(x * (1 - larg), y * (1 - larg), 0) for x, y in A], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)
def _chave(o, f, a, loc=None, esc=None):
    o.color = (1, 1, 1, a); o.keyframe_insert("color", frame=f)
    if loc is not None: o.location = loc; o.keyframe_insert("location", frame=f)
    if esc is not None: o.scale = esc; o.keyframe_insert("scale", frame=f)
SEM_CHAO = {"c_piscina", "c_mar", "c_terraco", "c_galho"}   # ninguém pisa: flutua ou está com os pés no ar
def contato(N, agua=False):
    """lê os pés já animados: no chão, sombra de contato; na água, ondas e respingo a cada passo"""
    if PLANO in SEM_CHAO: return
    AR = [o for o in cena.collection.objects if o.type == "ARMATURE"]; PES = {o: [b.name for b in o.data.bones if b.name.startswith("pe.")] or [b.name for b in o.data.bones if b.name.startswith(("frente2", "tras2"))] for o in AR}; AR = [o for o in AR if PES[o]]; dep = bpy.context.evaluated_depsgraph_get(); H = {o: [] for o in AR}
    for f in range(1, N + 1):
        cena.frame_set(f)
        for o in AR: e = o.evaluated_get(dep); H[o].append((e.matrix_world.translation.z, [(e.matrix_world @ e.pose.bones[n].head).lerp(e.matrix_world @ e.pose.bones[n].tail, .5) for n in PES[o]]))
    if agua: return ondas(H, PES, N)
    m = _mistura("sombra_contato", (.004, .004, .008), .05); Q = [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)]
    for o in AR:
        bi = len(PES[o]) > 2; S = [_obj("contato", Q, [(0, 1, 2, 3)], m) for _ in PES[o]]; C = _obj("contato", Q, [(0, 1, 2, 3)], m); z0 = [min(p[i].z - z for z, p in H[o]) for i in range(len(S))]; e = o.scale.x
        for f, (z, P) in enumerate(H[o], 1):
            for i, s in enumerate(S): h = max(0, P[i].z - z - z0[i]); k = max(0, 1 - h / .22); r = e * (.09 if bi else .15) * (1 + h * 1.5); _chave(s, f, .92 * k, (P[i].x, P[i].y, z + .012 + i * .0006), (r, r * 1.35, 1))
            c = sum(P, Vector()) / len(P); _chave(C, f, .66, (c.x, c.y + .02, z + .010), (e * (.30 if bi else .40), e * (.42 if bi else .34), 1))
def _gota(m, f0, p):   # pinga do sapato molhado
    s = random.uniform(.005, .009); x, y, z = p.x + random.uniform(-.03, .03), p.y + random.uniform(-.05, .03), max(.03, p.z - .03); o = _obj("pingo", [(-s, 0, 0), (s, 0, 0), (0, 0, s * 3.2), (0, -s, 0), (0, s, 0)], [(0, 1, 2), (3, 4, 2)], m); _chave(o, f0 - 1, 0, (x, y, z)); n = max(2, round((z / .0085) ** .5))
    for t in range(n + 1): _chave(o, f0 + t, .9 if t < n else 0, (x, y, max(0, z - .0085 * t * t)))
def ondas(H, PES, N):
    claro, escuro, gota = _mistura("onda_clara", (.80, .90, 1.0)), _mistura("onda_escura", (.02, .04, .10)), _mistura("respingo", (.92, .97, 1.0)); B = []
    for o in H:
        for i in range(len(PES[o])):
            Z = [p[i].z for _, p in H[o]]; chao = min(Z); alto = [z > chao + .030 for z in Z]; pisa = [k for k in range(1, N) if alto[k - 1] and not alto[k]]
            if pisa: B += [(k + 1, H[o][k][1][i], 1.0) for k in pisa]
            else: B += [(f, H[o][max(0, min(N - 1, f - 1))][1][i], .55) for f in range(-14 + i * 9, N, 19)]   # parado: o corpo respira e a água responde
    R = []   # rastro: anel pequeno a cada poucos quadros por onde o pé passa rente à água, ao sair dela, e gotas que caem do pé erguido
    for o in H:
        for i in range(len(PES[o])):
            C = [p[i] for _, p in H[o]]; chao = min(c.z for c in C)
            for k in range(2, N - 1):
                v = (C[k] - C[k - 1]); v.z = 0; baixo = C[k].z < chao + .085; sai = C[k].z > chao + .03 >= C[k - 1].z
                if sai: R.append((k + 1, C[k - 1], .60, .52, 26)); [_gota(gota, k + 1 + j * 2, C[min(N - 1, k + j * 2)]) for j in range(1, 7)]
                elif baixo and v.length > .012 and (k + i) % 2 == 0: R.append((k + 1, C[k], .34, .26, 16))
    for n, (f0, p, a, raio, D) in enumerate(R):
        o = _anel("rastro", claro, .07); _chave(o, f0 - 1, 0)
        for t in range(0, D + 1, 2): q = t / D; r = .03 + raio * (1 - (1 - q) ** 1.6); _chave(o, f0 + t, a * (1 - q) ** 1.3, (p.x, p.y, .003 + n * .00007), (r, r, 1))
    for n, (f0, p, k) in enumerate(B):
        for j in range(4 if k == 1 else 2):   # anéis que abrem e somem; cada um com um fio escuro por fora
            for m, d, a, la in ((claro, 0, .72, .04), (escuro, .045, .40, .05)):
                o = _anel("onda", m, la); D = 34; t0 = f0 + j * 5
                for t in range(0, D + 1, 3): q = t / D; r = (.05 + (.95 - j * .12) * (1 - (1 - q) ** 1.7)) * (.7 + .3 * k) * (1 + d); _chave(o, t0 + t, a * k * (1 - q) ** 1.4 * (1 - j * .17), (p.x, p.y, .004 + n * .0004 + j * .0001 + (.00005 if d else 0)), (r, r, 1))
                _chave(o, t0 - 1, 0)
        if k == 1:
            for j in range(9):
                g = random.uniform(0, math.tau); v = random.uniform(.010, .022); vz = random.uniform(.030, .052); s = random.uniform(.006, .012); o = _obj("respingo", [(-s, 0, -s), (s, 0, -s), (0, 0, s * 1.6), (0, -s, 0), (0, s, 0)], [(0, 1, 2), (3, 4, 2)], gota); _chave(o, f0 - 1, 0, (p.x, p.y, 0))
                for t in range(0, 15): z = vz * t - .0036 * t * t; _chave(o, f0 + t, .95 if z >= 0 else 0, (p.x + math.cos(g) * (.05 + v * t), p.y + math.sin(g) * (.05 + v * t), max(0, z)))
def refletor(x, y, tipo, aceso=True):
    """tripé com softbox octogonal (tipo 0) ou refletor de lente com abas (tipo 1), virado para o centro do palco"""
    M = Matrix.Translation((x, y, 2.62)) @ Euler((math.radians(12), 0, math.atan2(x, 4.6) * -.75)).to_matrix().to_4x4(); em = 1 if aceso else .008; fe, es, me = mat("ferro"), mat("escuro"), mat("metal")
    def roda(perfil, n, m, sx=1, sz=1, giro=0, tampa=None):   # peça redonda: perfil = (raio, avanço em y)
        V = [M @ Vector((math.cos(a) * r * sx, d, math.sin(a) * r * sz)) for r, d in perfil for a in (math.tau * i / n + giro for i in range(n))]; F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(perfil) - 1) for i in range(n)]
        d = bpy.data.meshes.new("q"); d.from_pydata(V, [], F); u = d.uv_layers.new()
        for p in d.polygons:
            for li, (a, b) in zip(p.loop_indices, ((0, 0), (1, 0), (1, 1), (0, 1))): u.data[li].uv = (a, b)
        d.materials.append(m); o = bpy.data.objects.new("refletor", d); cena.collection.objects.link(o)
    def disco(r, dist, n, m, giro=0):
        A = [(math.cos(math.tau * i / n + giro), math.sin(math.tau * i / n + giro)) for i in range(n)]; d = bpy.data.meshes.new("q"); d.from_pydata([M @ Vector((a * r, dist - (.05 if n == 8 else .03) * 0, b * r)) for a, b in A], [], [tuple(range(n))]); u = d.uv_layers.new()
        for li, (a, b) in enumerate(A): u.data[li].uv = (.5 + a / 2, .5 + b / 2)
        d.materials.append(m); o = bpy.data.objects.new("lente", d); o.visible_shadow = False; cena.collection.objects.link(o)
    def cano(a, b, r, m):
        a, b = Vector(a), Vector(b); q = (b - a).to_track_quat("Z", "Y").to_matrix(); V = [p + q @ Vector((math.cos(math.tau * i / 8) * r, math.sin(math.tau * i / 8) * r, 0)) for p in (a, b) for i in range(8)]; d = bpy.data.meshes.new("q"); d.from_pydata(V, [], [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)]); d.uv_layers.new(); d.materials.append(m); cena.collection.objects.link(bpy.data.objects.new("tripe", d))
    cano((x, y + .1, .30), (x, y + .1, 1.35), .026, fe); cano((x, y + .1, 1.3), (x, y + .1, 2.55), .017, me); cano((x, y + .1, 1.27), (x, y + .1, 1.36), .040, es)
    for k in range(3): a = math.tau * k / 3 + .5; p = (x + math.cos(a) * .46, y + .1 + math.sin(a) * .46, .02); cano((x, y + .1, .78), p, .014, fe); cano((x, y + .1, .34), (x + math.cos(a) * .27, y + .1 + math.sin(a) * .27, .33), .009, me)
    cano((x, y + .1, 1.0), (x + .28, y + .3, .02), .008, es)
    if tipo == 0:
        g = math.pi / 8; roda([(.10, .30), (.13, .16), (.42, -.10), (.44, -.18), (.40, -.18)], 8, es, giro=g); disco(.415, -.165, 8, mat("c_difusor", emis=1.9 * em), g); roda([(.085, .46), (.095, .44), (.095, .28)], 12, me); disco(.085, .46, 12, es)
    else:
        roda([(.11, .30), (.17, .26), (.17, -.06), (.20, -.07), (.20, -.13), (.165, -.13)], 16, es); disco(.168, -.115, 16, mat("c_lente", emis=2.8 * em)); [roda([(.178, d), (.186, d), (.186, d + .02), (.178, d + .02)], 16, me) for d in (.02, .08, .14, .20)]
        for a in range(4):   # abas
            R = Matrix.Rotation(a * math.pi / 2, 4, "Y"); quad([M @ (R @ Vector(v)) for v in ((-.15, -.13, .19), (.15, -.13, .19), (.23, -.34, .34), (-.23, -.34, .34))], es, 1, 1)
    for s in (-1, 1): cano(M @ Vector((s * (.13 if tipo == 0 else .21), .2, 0)), (x, y + .1, 2.36), .012, me)
    if aceso: feixe(tuple(M @ Vector((0, -.22, 0))), (x * .12, -.5, .7), 150 if tipo == 0 else 110, (1, .93, .82), 58, .14)
def luminaria(me, i):   # acerta a textura dos tubos no lado comprido de cada painel aceso
    u = me.uv_layers[0]
    for p in me.polygons:
        V = [me.vertices[k].co for k in p.vertices]; lo = (V[1] - V[0]).length >= (V[2] - V[1]).length
        for li, c in zip(p.loop_indices, ((0, 0), (1, 0), (1, 1), (0, 1)) if lo else ((0, 0), (0, 1), (1, 1), (1, 0))): u.data[li].uv = c

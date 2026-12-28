# Criatura do elenco PS1 (corcunda, chifres para a frente, espinhos, pano, cauda). Gera criatura_base.blend.
# Uso: blender -b -P monstro.py -- <pasta_quadros> [frente|lado|cabeca ...]
import bpy, os, sys, math, random
from mathutils import Vector, Matrix
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); import biblioteca; T = biblioteca.TEXTURAS; a = sys.argv[sys.argv.index("--") + 1:]; OUT, VISTAS = os.path.abspath(a[0]), a[1:]
random.seed(9); bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene; MATS = {}
J = dict(quadril=((0, .28, 1.12), (0, .10, 1.36), None), lombo=((0, .10, 1.36), (0, -.12, 1.58), "quadril"), peito=((0, -.12, 1.58), (0, -.42, 1.66), "lombo"), pescoco=((0, -.42, 1.66), (0, -.66, 1.52), "peito"), cabeca=((0, -.66, 1.52), (0, -.90, 1.22), "pescoco"), queixo=((0, -.70, 1.40), (0, -.86, 1.18), "cabeca"))
for s, L in ((1, ".L"), (-1, ".R")):
    J["braco" + L] = ((s * .26, -.32, 1.62), (s * .50, -.06, 1.12), "peito"); J["antebraco" + L] = ((s * .50, -.06, 1.12), (s * .44, -.52, .46), "braco" + L); J["mao" + L] = ((s * .44, -.52, .46), (s * .44, -.60, .30), "antebraco" + L); J["garra" + L] = ((s * .44, -.60, .30), (s * .44, -.72, .04), "mao" + L)
    J["atrofia" + L] = ((s * .13, -.42, 1.44), (s * .10, -.66, 1.16), "peito")
    J["coxa" + L] = ((s * .13, .26, 1.10), (s * .27, -.02, .66), "quadril"); J["canela" + L] = ((s * .27, -.02, .66), (s * .25, .36, .30), "coxa" + L); J["pe" + L] = ((s * .25, .36, .30), (s * .25, .16, .04), "canela" + L)
CAU = [(0, .32, 1.10), (0, .60, .84), (.05, .88, .50), (.16, 1.16, .22), (.10, 1.50, .09), (-.16, 1.74, .06), (-.46, 1.78, .05), (-.74, 1.62, .04)]
for i in range(7): J[f"cauda{i}"] = (CAU[i], CAU[i + 1], f"cauda{i - 1}" if i else "quadril")
ad = bpy.data.armatures.new("esq"); arm = bpy.data.objects.new("criatura", ad); cena.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
for n, (p, q, pai) in J.items():
    e = ad.edit_bones.new(n); e.head, e.tail = p, q
    if pai: e.parent = ad.edit_bones[pai]
bpy.ops.object.mode_set(mode="OBJECT")
def mat(arq, em=.08):
    if arq in MATS: return MATS[arq]
    m = bpy.data.materials.new(arq); m.use_nodes = True; nt = m.node_tree; p = nt.nodes["Principled BSDF"]; t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(T, arq + ".png")); t.interpolation = "Closest"
    nt.links.new(t.outputs[0], p.inputs["Base Color"]); nt.links.new(t.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = 4 if arq == "pupila" else .02; um = arq in ("bicho", "carne", "baba"); p.inputs["Roughness"].default_value = .34 if um else .8; p.inputs["Specular IOR Level"].default_value = .6 if um else .1; MATS[arq] = m
    if globals().get("ORGANICO") and arq not in ("breu", "pupila", "baba", "fio"):   # relevo fino: poros, veias e rachaduras na luz
        n1 = nt.nodes.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 38; n1.inputs["Detail"].default_value = 4; n2 = nt.nodes.new("ShaderNodeTexVoronoi"); n2.feature = "DISTANCE_TO_EDGE"; n2.inputs["Scale"].default_value = 21; mu = nt.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; co = nt.nodes.new("ShaderNodeTexCoord")
        [nt.links.new(co.outputs["Object"], q.inputs["Vector"]) for q in (n1, n2)]; nt.links.new(n1.outputs[0], mu.inputs[0]); nt.links.new(n2.outputs[0], mu.inputs[1]); bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .75 if um else .5; bu.inputs["Distance"].default_value = .012; nt.links.new(mu.outputs[0], bu.inputs["Height"]); nt.links.new(bu.outputs[0], p.inputs["Normal"])
        if arq in ("lata", "metal"): p.inputs["Metallic"].default_value = .55; p.inputs["Roughness"].default_value = .5
    return m
def dist(p, n): A, B = Vector(J[n][0]), Vector(J[n][1]); d = B - A; t = max(0, min(1, (p - A).dot(d) / d.length_squared)); return (p - A - d * t).length
def obj(nome, V, F, m, ossos, UV=None):
    """ossos: um osso, ou lista: peso pelos dois mais próximos"""
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(v) for v in V], [], F); o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); me.materials.append(mat(m)); uv = me.uv_layers.new(name="UV")
    for p in me.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): c = me.vertices[vi].co; uv.data[li].uv = ((c.x + c.y * .8) / .5, c.z / .5) if UV is None else UV[li]
    for i, v in enumerate(me.vertices):
        if isinstance(ossos, str): W = {ossos: 1}
        else: D = sorted((dist(v.co, n), n) for n in ossos)[:2]; k = [1 / (d + .004) ** 4 for d, _ in D]; W = {n: w / sum(k) for (_, n), w in zip(D, k)}
        for n, w in W.items(): (o.vertex_groups.get(n) or o.vertex_groups.new(name=n)).add([i], w, "REPLACE")
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT"); o.select_set(False)
    if globals().get("ORGANICO"): organico(o, m)
    o.parent = arm; o.modifiers.new("esq", "ARMATURE").object = arm; return o
def organico(o, m):   # carne em vez de bloco: subdivide, enruga com ruído e alisa a luz
    for p in o.data.polygons: p.use_smooth = True
    if len(o.data.vertices) < 30 or m in ("metal", "mascara", "baba", "pupila", "dente", "olho_roxo"): return
    v = o.modifiers.new("carne", "SUBSURF"); v.levels = 1; v.render_levels = 2 if len(o.data.vertices) < 260 else 1
    for nome, tipo, tam, forca in (("rugas", "CLOUDS", .055, .026), ("nos", "MUSGRAVE", .16, .020)):
        t = bpy.data.textures.get(nome) or bpy.data.textures.new(nome, tipo); t.noise_scale = tam; d = o.modifiers.new(nome, "DISPLACE"); d.texture = t; d.texture_coords = "LOCAL"; d.strength = forca * ENRUGA.get(m, 1); d.mid_level = .5
ENRUGA = dict(osso=.5, carne=1.3, carnica=1.8, bicho=1.5, podre=.5, lata=.25, terno_p=1.0, mascara=0, couro_p=.3, camisa_p=.3, pano=.8, trapo=.6, cera=.35, breu=.5, fio=0)
def cano(P, m, ossos, seg=8, nome="Cano", rug=0.0):
    """P: (x, y, z, raio lateral, raio vertical); a seção acompanha a direção"""
    n = len(P); V = []; F = []
    for i, p in enumerate(P):
        c = Vector(p[:3]); d = (Vector(P[min(n - 1, i + 1)][:3]) - Vector(P[max(0, i - 1)][:3])).normalized(); lado = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((0, 1, 0))).normalized(); lado = (ant - d * ant.dot(d)).normalized() if i and globals().get("ORGANICO") else lado; ant = lado; cima = lado.cross(d).normalized()
        for j in range(seg): t = math.tau * (j + .5) / seg; k = 1 + random.uniform(-rug, rug); V.append(c + lado * math.cos(t) * p[3] * k + cima * math.sin(t) * p[4] * k)
    for i in range(n - 1):
        for j in range(seg): F.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    F += [tuple(range(seg)), tuple((n - 1) * seg + j for j in range(seg))]
    if not globals().get("ORGANICO"): return obj(nome, V, F, m, ossos)
    al = [0]; [al.append(al[-1] + (Vector(a[:3]) - Vector(b[:3])).length) for a, b in zip(P, P[1:])]; vo = max(1, round(math.tau * max(p[3] for p in P) / .25)) * .5; U = []   # textura enrolada no tubo: pixel sem esticar
    for f in F:
        for t, k in enumerate(f): j = k % seg; U.append(((seg if len(f) == 4 and j == 0 and t in (1, 2) and seg > 4 else j) / seg * vo, al[k // seg] / .5))
    return obj(nome, V, F, m, ossos, U)
TR = ["quadril", "lombo", "peito", "pescoco"]; ORGANICO = True; exec(open(os.path.join(AQ, "monstro_comum.py"), encoding="utf-8").read()); PELE = "bicho"
cano([(0, .36, 1.04, .08, .09), (0, .27, 1.16, .15, .14), (0, .10, 1.36, .095, .095), (0, -.04, 1.52, .16, .14), (0, -.18, 1.62, .25, .20), (0, -.34, 1.64, .25, .21), (0, -.46, 1.62, .15, .14), (0, -.58, 1.56, .09, .10), (0, -.68, 1.50, .08, .09)], "bicho", TR, 12, "Corpo", .05)
cano([(0, -.40, 1.44, .10, .05), (0, -.20, 1.42, .13, .06), (0, .0, 1.36, .07, .05)], "carne", TR, 8, "Cavidade", .1)
for k in range(7): y = -.44 + k * .070; z = 1.53 - k * .012; w = .205 - .012 * abs(k - 2) - .010 * k; cano([(-w, y + .02, z + .06, .013, .016), (-w * .92, y - .01, z - .09, .013, .016), (-w * .22, y - .05, z - .185 + k * .01, .008, .010)], "osso", TR, 5, "Costela"); cano([(w, y + .02, z + .06, .013, .016), (w * .92, y - .01, z - .09, .013, .016), (w * .22, y - .05, z - .185 + k * .01, .008, .010)], "osso", TR, 5, "Costela")
for k in range(9): t = k / 8; cano([(0, -.46 + .74 * t, 1.80 - .46 * t ** 1.6 - .02, .030, .030), (0, -.45 + .74 * t, 1.86 - .46 * t ** 1.6, .012, .016)], "osso", TR, 5, "Vertebra")
# cabeça: crânio comprido, mandíbula, dentes, chifres
cano([(0, -.62, 1.58, .085, .090), (0, -.70, 1.55, .122, .112), (0, -.79, 1.46, .108, .092), (0, -.87, 1.35, .072, .056), (0, -.96, 1.24, .050, .036), (0, -1.00, 1.18, .026, .020)], "osso", "cabeca", 9, "Cranio", .06)
cano([(0, -.70, 1.45, .080, .050), (0, -.80, 1.36, .066, .034), (0, -.90, 1.25, .040, .020)], "carne", "cabeca", 7, "CeuBoca")
cano([(0, -.66, 1.42, .082, .040), (0, -.72, 1.31, .076, .034), (0, -.81, 1.18, .054, .026), (0, -.88, 1.08, .034, .020), (0, -.90, 1.04, .014, .012)], "osso", "queixo", 7, "Mandibula", .06)
cano([(0, -.70, 1.38, .040, .016), (0, -.80, 1.26, .034, .014), (.02, -.92, 1.17, .022, .010), (.05, -1.02, 1.05, .010, .006), (.04, -1.05, .97, .003, .003)], "carne", "queixo", 6, "Lingua")
for s in (1, -1):
    for k in range(9):   # fileira de fora: agulhas tortas; fileira de dentro: menores
        t = k / 8; b = Vector((s * (.088 - .066 * t), -.800 - .185 * t, 1.385 - .185 * t)); c = .050 + .055 * abs(math.sin(k * 2.1)); q = random.uniform(-.012, .012); cano([(*b, .010, .010), (b.x * .96 + q, b.y - .012, b.z - c * .5, .007, .007), (b.x * .90 + q, b.y + .020, b.z - c, .0015, .0015)], "dente", "cabeca", 4, "Dente")
        b = Vector((s * (.074 - .050 * t), -.700 - .165 * t, 1.350 - .270 * t)); c = .040 + .050 * abs(math.sin(k * 1.7 + 1)); cano([(*b, .009, .009), (b.x * 1.05 + q, b.y - c * .75, b.z + c * .55, .0015, .0015)], "dente", "queixo", 4, "Dente")
        if k % 2: b = Vector((s * (.056 - .040 * t), -.790 - .165 * t, 1.385 - .170 * t)); cano([(*b, .007, .007), (b.x, b.y + .012, b.z - .035, .0015, .0015)], "dente", "cabeca", 4, "Dente2")
    c = Vector((s * .068, -.838, 1.468)); cano([(c.x * .7, c.y + .055, c.z - .01, .030, .034), (c.x, c.y + .012, c.z, .043, .040), (c.x * 1.08, c.y - .014, c.z - .004, .036, .030)], "breu", "cabeca", 7, "Orbita", .1)
    cano([(c.x * 1.08, c.y - .012, c.z - .002, .0075, .0075), (c.x * 1.09, c.y - .024, c.z - .006, .005, .005)], "pupila", "cabeca", 5, "Pupila")
    cano([(s * .016, -.930, 1.315, .010, .020), (s * .018, -.945, 1.300, .008, .014)], "breu", "cabeca", 5, "Nariz")
    for k in range(3): cano([(s * (.080 - k * .012), -.70 - k * .035, 1.43 - k * .05, .006, .006), (s * (.088 - k * .012), -.70 - k * .030, 1.37 - k * .05, .004, .004), (s * (.078 - k * .012), -.68 - k * .035, 1.31 - k * .05, .006, .006)], "carne", ["cabeca", "queixo"], 4, "Tendao")   # carne esticada entre as mandíbulas
    cano([(s * .085, -.68, 1.60, .044, .044), (s * .21, -.70, 1.74, .040, .040), (s * .36, -.84, 1.76, .032, .032), (s * .43, -1.04, 1.62, .020, .020), (s * .40, -1.16, 1.40, .003, .003)], "bicho", "cabeca", 6, "Chifre", .1)
    cano([(s * .100, -.72, 1.50, .030, .030), (s * .22, -.80, 1.50, .026, .026), (s * .30, -.95, 1.40, .017, .017), (s * .28, -1.04, 1.22, .003, .003)], "bicho", "cabeca", 5, "Chifre2", .1)
for k, (x, y, z, h) in enumerate(((.03, -.97, 1.20, .20), (-.035, -.93, 1.25, .28), (.05, -.86, 1.15, .24), (-.02, -.88, 1.08, .30))): cano([(x, y, z, .0045, .0045), (x, y, z - h * .6, .0022, .0022), (x, y, z - h, .005, .006)], "baba", "cabeca" if k < 2 else "queixo", 4, "Baba")
for k in range(16):   # cabelo ralo molhado caindo da nuca
    a = -1.5 + 3 * k / 15; x = .12 * math.sin(a); y = -.62 - .05 * math.cos(a); h = random.uniform(.25, .55); cano([(x, y, 1.62, .012, .010), (x * 1.5, y - .02, 1.50, .012, .008), (x * 1.7 + random.uniform(-.02, .02), y - .01, 1.62 - h, .0015, .0015)], "breu", "cabeca", 4, "Fio")
vinhas([(0, .30, 1.12, .13, .12), (0, .10, 1.36, .10, .10), (0, -.04, 1.52, .16, .14), (0, -.18, 1.62, .25, .20), (0, -.34, 1.64, .25, .21), (0, -.50, 1.60, .13, .13), (0, -.64, 1.54, .085, .09)], 20, .013, "bicho", TR, .8, .4); furos((0, -.20, 1.62), (.25, .24, .20), 26, "peito", .9, 5.3, -.2, .9)
for k in range(18): a_ = random.uniform(.8, 5.4); bola((math.sin(a_) * .22, -.18 - math.cos(a_) * .20, 1.62 + random.uniform(-.02, .16)), random.uniform(.012, .030), random.choice(("carne", "osso", "bicho")), "peito", 7, 6, .12)
for s, L in ((1, ".L"), (-1, ".R")): vinhas([(s * .29, -.27, 1.60, .080, .080), (s * .39, -.18, 1.38, .052, .056), (s * .48, -.08, 1.18, .036, .040), (s * .49, -.18, .94, .044, .044), (s * .46, -.36, .68, .030, .030), (s * .44, -.52, .46, .024, .026)], 6, .009, "bicho", ["braco" + L, "antebraco" + L], 1.4, .5)
# espinhos e crina
for x, y, z, h in ((.12, -.20, 1.80, .42), (-.12, -.20, 1.80, .38), (.07, -.02, 1.70, .34), (-.07, -.02, 1.70, .30), (.05, .12, 1.52, .22), (-.05, .12, 1.52, .24)): cano([(x, y, z - .05, .032, .032), (x * 1.25, y + .03, z + h * .5, .020, .020), (x * 1.1, y - .02, z + h, .003, .003)], "osso", TR, 5, "Espinho")
for k in range(11): t = k / 10; y = -.10 + .46 * t; z = 1.76 - .50 * t; cano([(0, y - .02, z - .05, .014, .05), (random.uniform(-.03, .03), y + .10, z + .07, .010, .032), (random.uniform(-.05, .05), y + .20, z + .04, .002, .003)], "bicho", TR, 4, "Crina")
for s, L in ((1, ".L"), (-1, ".R")):
    B = ["braco" + L, "antebraco" + L, "mao" + L]
    cano([(s * .18, -.30, 1.66, .10, .10), (s * .29, -.27, 1.60, .085, .085), (s * .39, -.18, 1.38, .050, .054), (s * .48, -.08, 1.18, .032, .036), (s * .505, -.06, 1.11, .046, .048), (s * .49, -.18, .94, .042, .042), (s * .46, -.36, .68, .028, .028), (s * .44, -.52, .46, .022, .024), (s * .44, -.57, .37, .046, .026), (s * .44, -.605, .30, .044, .024)], "bicho", ["peito"] + B, 8, "Braco" + L, .10)
    cano([(s * .505, -.04, 1.13, .020, .020), (s * .56, .10, 1.20, .003, .003)], "osso", "antebraco" + L, 5, "EsporaCotovelo")
    for k in range(4): x = s * .44 + (k - 1.5) * .030; q = (k - 1.5) * .022; cano([(x, -.60, .32, .012, .013), (x + q * .5, -.665, .24, .013, .013), (x + q, -.700, .15, .009, .009)], "bicho", ["mao" + L, "garra" + L], 5, "Dedo"); cano([(x + q, -.700, .16, .011, .011), (x + q * 1.2, -.715, .08, .008, .008), (x + q * 1.1, -.670, -.02 + .035, .0015, .0015)], "osso", "garra" + L, 4, "Garra")
    cano([(s * .12, -.40, 1.46, .028, .028), (s * .17, -.50, 1.34, .018, .018), (s * .10, -.62, 1.24, .012, .012), (s * .09, -.66, 1.17, .018, .010)], "carne", "atrofia" + L, 6, "Atrofia", .1)   # bracinho atrofiado
    for k in range(3): cano([(s * .09 + (k - 1) * .013, -.66, 1.17, .006, .006), (s * .09 + (k - 1) * .022, -.70, 1.12, .005, .005), (s * .09 + (k - 1) * .020, -.69, 1.07, .0015, .0015)], "carne", "atrofia" + L, 4, "DedoAtrofia")
    cano([(s * .11, .25, 1.16, .115, .13), (s * .18, .14, .94, .066, .078), (s * .255, .0, .70, .038, .044), (s * .27, -.02, .64, .052, .054), (s * .26, .12, .52, .050, .056), (s * .25, .30, .36, .030, .032), (s * .25, .36, .28, .032, .034), (s * .25, .28, .14, .030, .032), (s * .25, .18, .05, .050, .030)], "bicho", ["quadril", "coxa" + L, "canela" + L, "pe" + L], 8, "Perna" + L, .05)
    for k in (-1, 0, 1): cano([(s * .25 + k * .03, .19, .045, .020, .022), (s * .25 + k * .055, .08, .035, .015, .018), (s * .25 + k * .062, .0, .006, .003, .004)], "osso", "pe" + L, 5, "GarraPe")
cano([(*p, r, r * .95) for p, r in zip(CAU, (.085, .070, .058, .048, .040, .030, .020, .004))], "bicho", ["quadril"] + [f"cauda{i}" for i in range(7)], 8, "Cauda", .06)
# pano rasgado na cintura e corrente
n = 14; V = []; F = []
for i in range(4):
    for j in range(n): t = math.tau * j / n; r = 1 + .16 * i; q = (random.uniform(-.26, .14) if i == 3 else 0); V.append(Vector((math.cos(t) * .175 * r, .21 + math.sin(t) * .19 * r, 1.27 - .17 * i + q + .10 * math.sin(t) * -1 * (i == 0))))
for i in range(3):
    for j in range(n): F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
obj("Pano", V, F, "pano", ["quadril", "coxa.L", "coxa.R"])
cano([(.186 + .030 * math.sin(k / 8 * math.pi), .10 + .24 * k / 8, 1.16 - .15 * math.sin(k / 8 * math.pi), .010 + .004 * (k % 2), .010 + .004 * (k % 2)) for k in range(9)], "metal", "quadril", 4, "Corrente")
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=biblioteca.modelo("criatura")); print("FACES criatura", sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"))
def sol(e, cor, rot): l = bpy.data.lights.new("s", "SUN"); l.energy = e; l.color = cor; o = bpy.data.objects.new("s", l); o.rotation_euler = [math.radians(g) for g in rot]; cena.collection.objects.link(o)
if VISTAS:
    sol(1.5, (.80, .88, 1), (62, 0, -52)); sol(4.2, (.80, .22, .20), (-62, 0, 34)); w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.16, .16, .22, 1)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cena.collection.objects.link(cam); cena.camera = cam; r = cena.render; r.engine = "BLENDER_EEVEE"; r.resolution_x, r.resolution_y = 540, 960; r.film_transparent = True; cena.view_settings.view_transform = "Standard"; os.makedirs(OUT, exist_ok=True)
    CAM = dict(frente=((-2.4, -7.2, 1.5), (0, -.1, .98), 62), lado=((-8.4, -.4, 1.4), (0, .30, .98), 60), cabeca=((-.9, -3.3, 1.30), (0, -.75, 1.40), 80))
    for n, g in (("queixo", 30), ("cabeca", -14), ("pescoco", -8)):   # boca aberta na ficha
        p = arm.pose.bones[n]; h = p.head.copy(); p.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(g), 4, "X") @ Matrix.Translation(-h) @ p.matrix; bpy.context.view_layer.update()
    for i, v in enumerate(VISTAS): p, t, l = CAM[v]; cam.location = p; cam.data.lens = l; cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); r.filepath = os.path.join(OUT, f"f{i + 1:04d}.png"); bpy.ops.render.render(write_still=True)

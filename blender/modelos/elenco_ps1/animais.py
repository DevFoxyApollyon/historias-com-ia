# Gato e cachorro filhotes em estilo PS1: textura, malha e esqueleto. Gera gato_sentado, gato_pe, cachorro_sentado e cachorro_pe (.blend)
# Uso: python animais.py (texturas), depois blender -b -P animais.py -- <gato|cachorro> <sentado|pe> <pasta_quadros> [frente|lado|cabeca ...]
# Rosto: propriedades "olhos" e "boca" do esqueleto, mesma ordem de OLHOS e BOCAS do elenco
import os, sys, math; AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); import biblioteca; T = biblioteca.TEXTURAS
from elenco import OLHOS, BOCAS, NF
try: import bpy
except ImportError: bpy = None
if not bpy:   # ---------- texturas ----------
    import numpy as np; from PIL import Image, ImageDraw
    rng = np.random.default_rng(11); C = 64; E = 4
    def pelo(w, h, cor, var=5):   # pelo: riscos verticais curtos em blocos
        a = np.ones((h, w, 3), np.float32) * np.array(cor, np.float32); a += rng.normal(0, var, (h // 4 + 1, w // 2 + 1)).repeat(4, 0).repeat(2, 1)[:h, :w, None]; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    def franja(m, pts):   # máscara com borda em tufos
        d = ImageDraw.Draw(m); d.polygon(pts, fill=255)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
            n = max(1, int(math.hypot(x1 - x0, y1 - y0) / 7))
            for k in range(n): t = (k + rng.random()) / n; x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t; s = int(rng.integers(4, 9)); d.polygon([(x - 3, y - 3), (x + 3, y - 3), (x + rng.integers(-3, 4), y + s)], fill=255)
        return m
    PRETO, BRANCO, TAN, TANC, NEGRO = (42, 40, 48), (238, 234, 228), (190, 124, 70), (216, 160, 104), (46, 38, 36)
    def rosto(q, olho):
        L = C * E; g = q == "gato"; im = pelo(L, L, PRETO if g else TAN, 5).convert("RGB"); d = ImageDraw.Draw(im); X = lambda x: L / 2 + x * E; Y = lambda y: y * E
        if g: im.paste(pelo(L, L, BRANCO, 3), (0, 0), franja(Image.new("L", (L, L), 0), [(X(-2), Y(12)), (X(3), Y(12)), (X(7), Y(32)), (X(17), Y(43)), (X(20), Y(64)), (X(-20), Y(64)), (X(-17), Y(43)), (X(-6), Y(32))]))
        else:
            im.paste(pelo(L, L, NEGRO, 4), (0, 0), franja(Image.new("L", (L, L), 0), [(X(-30), Y(0)), (X(30), Y(0)), (X(24), Y(17)), (X(13), Y(25)), (X(12), Y(58)), (X(-12), Y(58)), (X(-13), Y(25)), (X(-24), Y(17))]))
            for s in (-1, 1): d.polygon([(X(s * 6), Y(22)), (X(s * 12), Y(18)), (X(s * 17), Y(21)), (X(s * 12), Y(24))], fill=TANC)   # pintas em cima dos olhos
        d = ImageDraw.Draw(im); cy, cx, rx, ry = (34, 14.5, 6.6, 7.2) if g else (31, 13, 5.2, 5.6); IR = ((74, 92, 78), (136, 156, 132), (196, 210, 180)) if g else ((58, 34, 24), (104, 62, 38), (170, 112, 70)); BO = (20, 18, 24) if g else (24, 18, 18); CL = (150, 146, 158) if g else (206, 154, 104)
        for i, s in enumerate((-1, 1)):
            fe = olho in ("fechado", "feliz", "apertado", "risada") or (olho == "piscadela" and i == 0); x = X(s * cx)
            if fe: k = -4 if olho in ("feliz", "piscadela") else 3; d.line([(x - rx * E, Y(cy + 1)), (x, Y(cy + 1 + k)), (x + rx * E, Y(cy + 1))], fill=CL if g else BO, width=9, joint="curve"); continue
            grande = 1.15 if olho in ("susto", "louco", "panico", "ponto", "espiral") else 1; a, b = rx * E * grande, ry * E * grande; y = Y(cy)
            d.ellipse([x - a - 6, y - b - 6, x + a + 6, y + b + 6], fill=CL if g else (92, 62, 44)); d.ellipse([x - a - 2, y - b - 2, x + a + 2, y + b + 2], fill=BO); d.ellipse([x - a + 3, y - b + 3, x + a - 3, y + b - 3], fill=IR[1]); d.pieslice([x - a + 3, y - b + 3, x + a - 3, y + b - 3], 195, 345, fill=IR[0]); d.ellipse([x - a * .5, y + b * .30, x + a * .5, y + b * .78], fill=IR[2])
            ox = {"esq": -a * .3, "dir": a * .3}.get(olho, 0); pr = .30 if olho in ("susto", "louco", "panico", "ponto") else .60; d.ellipse([x + ox - a * pr, y - b * pr * 1.1, x + ox + a * pr, y + b * pr * 1.1], fill=(12, 10, 14)); d.rectangle([x + ox + 2, y - b * .58, x + ox + 11, y - b * .58 + 9], fill=(255, 255, 255)); d.rectangle([x + ox - 9, y + b * .22, x + ox - 5, y + b * .22 + 4], fill=(224, 230, 236))
            if olho in ("meio", "cansado", "nojo", "safado", "bravo", "furia", "sombrio", "desdem", "superior"): d.rectangle([x - a - 6, y - b - 7, x + a + 6, y - b * .15], fill=PRETO if g else NEGRO); d.line([(x - a - 3, y - b * .15 - (6 * s if olho == "bravo" else 0)), (x + a + 3, y - b * .15 + (6 * s if olho == "bravo" else 0))], fill=BO if g else BO, width=7)
        return im.resize((C, C), Image.BOX)
    def boca(q, b):
        L = C * E; g = q == "gato"; im = Image.new("RGBA", (L, L), (0, 0, 0, 0)); d = ImageDraw.Draw(im); X = lambda x: L / 2 + x * E; my = 49 if g else 51.5; Y = lambda y: (my + y) * E; c = (120, 78, 82, 255) if g else (14, 10, 12, 255)
        if b in ("a", "o", "grito", "riso", "e", "presa", "dentes", "trapezio", "berro", "gargalhada", "presas", "bravata", "soluco", "ofego"):
            k = 1.35 if b == "grito" else 1; d.polygon([(X(-6 * k), Y(-1)), (X(6 * k), Y(-1)), (X(4.4 * k), Y(6 * k)), (X(0), Y(8 * k)), (X(-4.4 * k), Y(6 * k))], fill=(118, 40, 48, 255), outline=c); d.ellipse([X(-3.2), Y(2.4), X(3.2), Y(9 if b == "riso" and not g else 6.6)], fill=(236, 130, 132, 255))
            for s in (-1, 1): d.polygon([(X(s * 4.6), Y(-1)), (X(s * 2.8), Y(-1)), (X(s * 3.7), Y(2))], fill=(250, 246, 240, 255))
        d.line([(X(-7.5), Y(-2)), (X(-4), Y(1)), (X(0), Y(-1.4)), (X(4), Y(1)), (X(7.5), Y(-2))], fill=c, width=6, joint="curve"); d.line([(X(0), Y(-4)), (X(0), Y(-1.4))], fill=c, width=5); return im.resize((C, C), Image.NEAREST)
    for q in ("gato", "cachorro"):
        A = Image.new("RGB", (C * NF, C)); B = Image.new("RGBA", (C * NF, C)); [A.paste(rosto(q, o), (C * i, 0)) for i, o in enumerate(OLHOS)]; [B.paste(boca(q, o), (C * i, 0)) for i, o in enumerate(BOCAS)]; A.save(os.path.join(T, q + "_olhos.png")); B.save(os.path.join(T, q + "_boca.png"))
        # corpo: u = volta (0,75 = frente/barriga), v = 0 embaixo/atrás, 1 em cima/pescoço
        g = q == "gato"; im = pelo(256, 128, PRETO if g else NEGRO, 5); im.paste(pelo(256, 128, BRANCO if g else TANC, 4), (0, 0), franja(Image.new("L", (256, 128), 0), [(158, 0), (226, 0), (212, 60), (204, 128), (180, 128), (172, 60)] if g else [(150, 0), (234, 0), (222, 40), (226, 128), (158, 128), (162, 40)])); im.save(os.path.join(T, q + "_corpo.png"))
        im = pelo(64, 128, PRETO if g else TAN, 5); 
        if g: im.paste(pelo(64, 128, BRANCO, 4), (0, 0), franja(Image.new("L", (64, 128), 0), [(-9, 46), (73, 46), (73, 140), (-9, 140)]))
        else: im.paste(pelo(64, 128, NEGRO, 4), (0, 0), franja(Image.new("L", (64, 128), 0), [(-9, -9), (73, -9), (73, 22), (-9, 22)]))
        im.save(os.path.join(T, q + "_perna.png")); pelo(64, 64, PRETO if g else NEGRO, 5).save(os.path.join(T, q + "_pelo.png")); pelo(32, 32, BRANCO if g else TAN, 4).save(os.path.join(T, q + "_pata.png")); pelo(32, 32, (222, 168, 172) if g else (178, 124, 108), 5).save(os.path.join(T, q + "_orelha.png"))
    pelo(32, 32, (232, 144, 152), 3).save(os.path.join(T, "nariz_rosa.png")); pelo(32, 32, (28, 24, 28), 3).save(os.path.join(T, "nariz_preto.png")); print("texturas ok"); sys.exit()

from mathutils import Vector
QUEM, POSE, OUT, *VISTAS = sys.argv[sys.argv.index("--") + 1:]; OUT = os.path.abspath(OUT); G = QUEM == "gato"; SENTA = POSE == "sentado"; ESC = 1.12 if G else 1.38
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene; MATS = {}
def mat(arq):
    if arq in MATS: return MATS[arq]
    m = bpy.data.materials.new(arq); m.use_nodes = True; nt = m.node_tree; p = nt.nodes["Principled BSDF"]
    def tx(a): t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(T, a + ".png")); t.interpolation = "Closest"; return t
    if arq == "rosto":
        uv = nt.nodes.new("ShaderNodeUVMap"); L = []
        for prop in ("olhos", "boca"):
            mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs[3].default_value = (1 / NF, 1, 1); nt.links.new(uv.outputs[0], mp.inputs[0]); t = tx(f"{QUEM}_{prop}"); nt.links.new(mp.outputs[0], t.inputs[0]); L.append(t)
            dr = mp.inputs[1].driver_add("default_value", 0).driver; v = dr.variables.new(); v.name = "v"; v.targets[0].id = arm; v.targets[0].data_path = f'["{prop}"]'; dr.expression = f"v / {NF}"
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; nt.links.new(L[1].outputs[1], mx.inputs[0]); nt.links.new(L[0].outputs[0], mx.inputs[6]); nt.links.new(L[1].outputs[0], mx.inputs[7]); cor = mx.outputs[2]
    else: cor = tx(arq).outputs[0]
    nt.links.new(cor, p.inputs["Base Color"]); nt.links.new(cor, p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = .10; p.inputs["Roughness"].default_value = 1; p.inputs["Specular IOR Level"].default_value = 0; MATS[arq] = m; return m
# ---------- medidas (metros, antes da escala ESC) ----------
if SENTA: CB = Vector((0, -.045, .375 if G else .385)); COL = Vector((0, -.02, .29))
else: CB = Vector((0, -.215, .315 if G else .335)); COL = Vector((0, -.13, .235))
RB = [(.0, .155, .055), (.02, .175, .10), (.065, .16, .125), (.10, .12, .10), (.12, .06, .06)]
J = dict(quadril=((0, .06, .05), (0, .05, .14), None), peito=((0, .04, .14), COL, "quadril"), cabeca=(COL, COL + Vector((0, 0, .14)), "peito")) if SENTA else dict(quadril=((0, .13, .21), (0, .03, .21), None), peito=((0, .03, .21), COL, "quadril"), cabeca=(COL, COL + Vector((0, 0, .14)), "peito"))
if SENTA: RAB = [(0, .13, .03), (.07, .17, .025), (.14, .13, .022), (.17, .05, .02), (.165, -.03, .02), (.13, -.085, .02)] if G else [(0, .14, .035), (.03, .20, .03), (.07, .26, .026), (.12, .31, .024), (.17, .34, .024), (.22, .355, .026)]
else: RAB = [(0, .165, .235), (0, .205, .275), (0, .225, .33), (0, .225, .385), (0, .21, .435), (0, .175, .465)] if G else [(0, .175, .235), (0, .225, .255), (0, .27, .285), (0, .305, .325), (0, .325, .37), (0, .33, .415)]
for i in range(5): J[f"rabo{i}"] = (RAB[i], RAB[i + 1], f"rabo{i - 1}" if i else "quadril")
OX, OZ = (.064, .072) if G else (.070, .082); 
for s, L in ((1, ".L"), (-1, ".R")):
    o = CB + Vector((s * OX, .03, OZ)); J["orelha" + L] = (o, o + Vector((s * .03, 0, .10)), "cabeca")
    if SENTA: J["frente" + L] = ((s * .045, -.05, .19), (s * .048, -.075, .02), "peito")
    else:
        for n, y, pai in (("frente", -.10, "peito"), ("tras", .125, "quadril")): J[n + L] = ((s * .045, y, .19), (s * .046, y + (.0 if n == "frente" else .02), .095), pai); J[n + "2" + L] = ((s * .046, y + (.0 if n == "frente" else .02), .095), (s * .046, y - .005, .015), n + L)
ad = bpy.data.armatures.new("esq"); arm = bpy.data.objects.new(f"{QUEM}_{POSE}", ad); cena.collection.objects.link(arm); arm["olhos"] = 0; arm["boca"] = 0; arm.scale = [1] * 3
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
for n, (a, b, pai) in J.items():
    e = ad.edit_bones.new(n); e.head, e.tail = Vector(a) * ESC, Vector(b) * ESC
    if pai: e.parent = ad.edit_bones[pai]
bpy.ops.object.mode_set(mode="OBJECT")
def obj(nome, V, F, UV, m, peso, liso=False):
    me = bpy.data.meshes.new(nome); me.from_pydata([Vector(v) for v in V], [], F); o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); me.materials.append(mat(m)); uv = me.uv_layers.new(name="UV")
    for p in me.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): uv.data[li].uv = UV(me.vertices[vi].co, p.center) if callable(UV) else UV[vi]
        p.use_smooth = liso
    for i, v in enumerate(me.vertices):
        for b, w in ({peso: 1} if isinstance(peso, str) else peso(i, v.co)).items():
            if w > 0: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([i], w, "REPLACE")
    for v in me.vertices: v.co *= ESC
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT"); o.select_set(False)
    o.parent = arm; o.modifiers.new("esq", "ARMATURE").object = arm; return o
def casca(R, seg):   # anéis com emenda de textura: u = volta, v = comprimento; R = listas de seg pontos
    n = len(R); V = [r[j % seg] for r in R for j in range(seg + 1)]; w = seg + 1; F = [(i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j) for i in range(n - 1) for j in range(seg)]; F += [tuple(range(seg)), tuple((n - 1) * w + j for j in range(seg))]
    return V, F, [(j / seg, .995 - i / (n - 1) * .99) for i in range(n) for j in range(seg + 1)]
def volta(c, rx, ry, seg, eixo="z"):
    P = []
    for j in range(seg):
        a = math.tau * j / seg; x, q = math.cos(a) * rx, math.sin(a) * ry; P.append((c[0] + x, c[1] + q, c[2]) if eixo == "z" else (c[0] + x, c[1], c[2] + q))
    return P
def tubo(P, seg=8, eixo="z"): return casca([volta((x, y, z), a, b, seg, eixo) for x, y, z, a, b in P], seg)
# ---------- corpo ----------
if SENTA:
    g = 1 if G else 1.08; R = [(0, -.022, .315, .058, .058), (0, -.018, .275, .078, .076), (0, -.008, .225, .090 * g, .086), (0, .012, .165, .097 * g, .094), (0, .040, .10, .112 * g, .108), (0, .058, .045, .120 * g, .112), (0, .062, .0, .105 * g, .095)]
    V, F, U = tubo(R, 14); obj("Corpo", V, F, U, QUEM + "_corpo", lambda i, c: {"peito": min(1, max(0, (c.z - .08) / .12)), "quadril": 1 - min(1, max(0, (c.z - .08) / .12))})
else:
    R = [(0, -.165, .262, .052, .056), (0, -.140, .242, .070, .074), (0, -.09, .222, .080, .084), (0, .0, .215, .078, .078), (0, .08, .218, .080, .080), (0, .145, .222, .070, .072), (0, .178, .225, .035, .040)]
    V, F, U = tubo(R, 14, "y"); obj("Corpo", V, F, U, QUEM + "_corpo", lambda i, c: {"peito": min(1, max(0, .5 - (c.y - .02) / .12)), "quadril": 1 - min(1, max(0, .5 - (c.y - .02) / .12))})
grosso = 1 if G else 1.30
def pata(x, y, osso, e=1): V, F, U = casca([volta((x, y - .008, z), a * grosso * e, b * grosso * e, 8) for z, a, b in ((.034, .021, .026), (.020, .029, .038), (.0, .028, .037))], 8); obj("Pata", V, F, U, QUEM + "_pata", osso)
for s, L in ((1, ".L"), (-1, ".R")):
    if SENTA:
        V, F, U = tubo([(s * .050, -.046, .215, .034 * grosso, .040 * grosso), (s * .050, -.062, .14, .030 * grosso, .032 * grosso), (s * .049, -.070, .07, .024 * grosso, .026 * grosso), (s * .049, -.074, .015, .023 * grosso, .025 * grosso)], 8); obj("Perna" + L, V, F, U, QUEM + "_perna", lambda i, c, L=L: {"peito": .5, "frente" + L: .5} if c.z > .2 else {"frente" + L: 1}); pata(s * .049, -.088, "frente" + L)
        V, F, U = tubo([(s * .094, .055, .135, .020, .035), (s * .108, .045, .105, .036, .064), (s * .114, .035, .06, .040, .074), (s * .110, .025, .015, .034, .066), (s * .108, .025, .0, .030, .060)], 8); obj("Coxa" + L, V, F, U, QUEM + "_pelo", "quadril"); pata(s * .104, -.045, "quadril", 1.05)
    else:
        for n, y, dy in (("frente", -.10, 0), ("tras", .125, .02)):
            k = 1 if n == "frente" else 1.2; V, F, U = tubo([(s * .046, y - .004, .225, .032 * grosso * k, .042 * grosso * k), (s * .050, y, .165, .030 * grosso * k, .036 * grosso * k), (s * .047, y + dy, .095, .022 * grosso, .025 * grosso), (s * .046, y, .015, .020 * grosso, .022 * grosso)], 8)
            obj("Perna" + L, V, F, U, QUEM + "_perna", lambda i, c, n=n, L=L: {("peito" if n == "frente" else "quadril"): .6, n + L: .4} if c.z > .2 else {n + L: .5, n + "2" + L: .5} if .08 < c.z < .11 else {n + L: 1} if c.z > .1 else {n + "2" + L: 1}); pata(s * .046, y - .008, n + "2" + L)
# ---------- cauda ----------
gr = (.020, .024, .026, .028, .024, .008) if G else (.026, .034, .038, .036, .028, .008); A = []
for i, p in enumerate(RAB):
    p = Vector(p); d = (Vector(RAB[min(5, i + 1)]) - Vector(RAB[max(0, i - 1)])).normalized(); a = d.cross(Vector((.1, .2, 1)) if SENTA else Vector((1, 0, .1))).normalized(); b = d.cross(a).normalized(); q = p + Vector((0, 0, max(0, gr[i] - p.z)));  A.append([tuple(q + (a * math.cos(math.tau * j / 7) + b * math.sin(math.tau * j / 7)) * gr[i]) for j in range(7)])
V, F, U = casca(A, 7); obj("Rabo", V, F, U, QUEM + "_pelo", lambda i, c: {f"rabo{min(4, i // 8)}": .5, f"rabo{max(0, min(4, i // 8) - 1)}": .5} if i >= 8 else {"quadril": .5, "rabo0": .5})
# ---------- cabeça: anéis da frente para trás, textura projetada de frente ----------
def se(a, n): c, s = math.cos(a), math.sin(a); k = (abs(c) ** n + abs(s) ** n) ** (-1 / n); return c * k, s * k
LX, LZ = (.27, .235) if G else (.27, .25); UVR = lambda c, q: (min(.99, max(.01, .5 + (c.x - CB.x) / LX)), min(.99, max(.01, .5 + (c.z - CB.z) / LZ))) if q.y < CB.y + .035 else (.03, .97)
def frentes(L, seg=14, n=2.3): return casca([[(CB.x + se(math.tau * (j + .5) / seg, n)[0] * w, CB.y + y, CB.z + dz + se(math.tau * (j + .5) / seg, n)[1] * h) for j in range(seg)] for y, w, h, dz in L], seg)
HD = [(-.100, .058, .050, -.010), (-.085, .092, .076, -.004), (-.045, .120, .097, 0), (.005, .126, .102, 0), (.055, .112, .092, 0), (.095, .068, .058, 0)] if G else [(-.092, .062, .062, .004), (-.076, .092, .086, .002), (-.035, .112, .102, 0), (.015, .116, .106, 0), (.062, .102, .094, 0), (.100, .062, .058, 0)]
V, F, _ = frentes(HD); obj("Cabeca", V, F, UVR, "rosto", "cabeca", True)
FU = [(-.122, .022, .014, -.040), (-.116, .038, .024, -.044), (-.090, .046, .032, -.044)] if G else [(-.178, .026, .022, -.036), (-.170, .036, .032, -.040), (-.125, .043, .040, -.040), (-.080, .056, .050, -.036)]
V, F, _ = frentes(FU, 10); obj("Focinho", V, F, UVR, "rosto", "cabeca", True)
y0, z0, e = (-.124, -.026, 1) if G else (-.181, -.020, 1.75); obj("Nariz", [tuple(CB + Vector(p)) for p in ((-.010 * e, y0, z0 + .006 * e), (.010 * e, y0, z0 + .006 * e), (0, y0 + .002, z0 - .007 * e), (0, y0 - .007 * e, z0 + .002 * e), (0, y0 + .012, z0 + .009 * e))], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 4, 1)], [(.3, .3)] * 5, "nariz_rosa" if G else "nariz_preto", "cabeca")
AL, LA = (.105, .046) if G else (.150, .048)
for s, L in ((1, ".L"), (-1, ".R")):   # orelhas em pé, com o lado de dentro rosado
    c = CB + Vector((s * OX, .012, OZ - .010)); up = Vector((s * (.42 if G else .30), 0, 1)).normalized(); la = Vector((up.z, 0, -up.x)); B = [c - la * LA, c + la * LA, c + la * LA * .7 + Vector((0, .040, 0)), c - la * LA * .7 + Vector((0, .040, 0))]; pt = c + up * AL + Vector((0, .012, 0)); m1 = [c + up * AL * .5 - la * LA * .92, c + up * AL * .5 + la * LA * .92]
    obj("Orelha" + L, [tuple(v) for v in (*B, *m1, c + up * AL * .5 + Vector((0, .034, 0)), pt)], [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 6), (2, 3, 6), (4, 5, 7), (5, 6, 7), (6, 4, 7)], [(.2, .2), (.8, .2), (.8, .5), (.2, .5), (.3, .6), (.7, .6), (.5, .7), (.5, .9)], QUEM + "_pelo", "orelha" + L)
    f = Vector((0, -.004, 0)); obj("Dentro" + L, [tuple(v + f) for v in (c - la * LA * .62 + up * .012, c + la * LA * .62 + up * .012, c + up * AL * .5 + la * LA * .58, pt - up * AL * .20 + Vector((0, -.006, 0)), c + up * AL * .5 - la * LA * .58)], [(0, 1, 2, 3, 4)], [(.2, .2), (.8, .2), (.8, .6), (.5, .9), (.2, .6)], QUEM + "_orelha", "orelha" + L)
if G:   # bigodes
    for s in (1, -1):
        for k in range(3): a = CB + Vector((s * .034, -.112, -.040 - k * .008)); b = CB + Vector((s * .150, -.110, -.022 - k * .026)); obj("Bigode", [tuple(a + Vector((0, 0, .0014))), tuple(a - Vector((0, 0, .0014))), tuple(b)], [(0, 1, 2)], [(.5, .5)] * 3, "branco", "cabeca")
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=biblioteca.modelo(QUEM, POSE)); print("FACES", QUEM, POSE, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"))
if VISTAS:
    def sol(e, cor, rot): l = bpy.data.lights.new("s", "SUN"); l.energy = e; l.color = cor; o = bpy.data.objects.new("s", l); o.rotation_euler = [math.radians(a) for a in rot]; cena.collection.objects.link(o)
    sol(2.3, (1, .90, .78), (52, 0, -38)); sol(2.2, (1, .72, .52), (-62, 0, 28)); w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.60, .56, .66, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .85
    cam = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera")); cena.collection.objects.link(cam); cena.camera = cam; cam.data.lens = 60; r = cena.render; r.engine = "BLENDER_EEVEE"; r.resolution_x = r.resolution_y = 540; r.film_transparent = True; cena.view_settings.view_transform = "Standard"; os.makedirs(OUT, exist_ok=True)
    for i, v in enumerate(VISTAS):
        alvo = CB * ESC if v == "cabeca" else Vector((0, 0, .27 * ESC)); cam.location = alvo + Vector({"frente": (-.55, -1.45, .22), "lado": (-1.55, -.15, .15), "cabeca": (-.12, -.85, .04), "costas": (.7, 1.4, .4)}[v]) * ESC; cam.rotation_euler = (alvo - cam.location).to_track_quat("-Z", "Y").to_euler(); r.filepath = os.path.join(OUT, f"f{i + 1:04d}.png"); bpy.ops.render.render(write_still=True)

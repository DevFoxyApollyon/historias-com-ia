# Teste de estilo PS1 no Blender (usuário, 25/12/2026). Referências: reel @lostclayfilms Dg6T8jVyS2t e Short NLZ46rURUyE.
# O que dá o visual: boneco low-poly com proporção de gente (Skin + 1 subdivisão, sombreamento chapado), rosto pintado em
# textura pequena, texturas de 32-128 px com filtro linear (suave, sem cintilar), render em 360x640 e ampliado com suavidade
# + linhas de TV fracas e cor lavada (pos.py). Sem tremido de vértice nem pontilhado (faziam o chão balançar e o fundo piscar).
# Uso: blender -b -P ps1_teste.py -- <pasta_quadros> [quadro ...]   (sem quadros = os 300)
import bpy, bmesh, math, sys
import numpy as np
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SAIDA = args[0] if args else "//quadros"
QUADROS = [int(a) for a in args[1:]]
FIM = 300

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
rng = np.random.default_rng(7)

# ---------------- texturas (numpy -> imagem) ----------------
def imagem(nome, arr):
    h, w = arr.shape[:2]
    rgba = np.ones((h, w, 4), np.float32); rgba[..., :3] = np.clip(arr, 0, 1)
    img = bpy.data.images.new(nome, w, h)
    img.pixels.foreach_set(rgba[::-1].ravel())
    img.pack()
    return img

def cor(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)

def ruido(base, amp, w=32, h=32):
    return cor(base)[None, None] + (rng.random((h, w, 1)) - 0.5) * amp

def tabuas(w=64, h=64):  # piso de madeira
    a = np.zeros((h, w, 3), np.float32)
    for i in range(0, h, 8):
        tom = cor("#7a4b2c") * (0.8 + 0.35 * rng.random())
        a[i:i + 8] = tom
        a[i:i + 8] *= 1 + (rng.random((1, w, 1)) - 0.5) * 0.25
        a[i + 7] *= 0.55
        x = rng.integers(0, w); a[i:i + 8, x] *= 0.6
    return a

def papel_parede(w=32, h=32):
    a = np.zeros((h, w, 3), np.float32) + cor("#5d6b58")
    a[:, ::8] = cor("#4e5b4a"); a[:, 1::8] = cor("#4e5b4a")
    for y in range(4, h, 8):
        for x in range(4, w, 8): a[y, x] = cor("#7d8a6c")
    return a + (rng.random((h, w, 1)) - 0.5) * 0.04

def lombadas(w=128, h=32):  # fileira de livros e fitas
    a = np.zeros((h, w, 3), np.float32) + cor("#1a1410")
    x = 0
    pal = ["#8c2f2a", "#2c4f7c", "#d9c9a3", "#3d6b45", "#b8862f", "#5e3a6e", "#c7c2b8", "#222222", "#a34f2f"]
    while x < w:
        lw = int(rng.integers(3, 7)); top = int(rng.integers(2, 9))
        c = cor(pal[int(rng.integers(0, len(pal)))]) * (0.75 + 0.3 * rng.random())
        a[top:, x:x + lw - 1] = c
        a[top + 6:top + 8, x:x + lw - 1] *= 1.35
        x += lw
    return a

def tapete(w=64, h=64):
    yy, xx = np.mgrid[0:h, 0:w]
    a = np.zeros((h, w, 3), np.float32) + cor("#6e2b2b")
    borda = (xx < 5) | (xx > w - 6) | (yy < 5) | (yy > h - 6)
    a[borda] = cor("#d1b27a")
    losango = (np.abs(xx - w / 2) + np.abs(yy - h / 2)) % 16 < 2
    a[losango & ~borda] = cor("#2e3f5c")
    return a + (rng.random((h, w, 1)) - 0.5) * 0.06

def lencol(w=32, h=32):
    yy, xx = np.mgrid[0:h, 0:w]
    a = np.zeros((h, w, 3), np.float32) + cor("#3e4a6b")
    a[((xx // 4 + yy // 4) % 2) == 0] = cor("#35405e")
    return a + (rng.random((h, w, 1)) - 0.5) * 0.05

def cidade(w=96, h=96):  # vista noturna da janela
    a = np.zeros((h, w, 3), np.float32)
    for y in range(h): a[y] = cor("#0d1630") * (0.6 + 0.8 * y / h)
    x = 0
    while x < w:
        bw = int(rng.integers(6, 14)); bh = int(rng.integers(15, 60))
        a[h - bh:, x:x + bw] = cor("#0a0d16")
        for wy in range(h - bh + 3, h - 2, 4):
            for wx in range(x + 1, min(x + bw - 1, w), 3):
                if rng.random() < 0.35: a[wy:wy + 2, wx] = cor("#f2c46b") * (0.7 + 0.5 * rng.random())
        x += bw + int(rng.integers(0, 3))
    a[int(h * 0.2), int(w * 0.7)] = 1.0; a[int(h * 0.12), int(w * 0.3)] = 0.9  # estrelas
    return a

def tela_tv(w=32, h=24):
    a = np.zeros((h, w, 3), np.float32) + cor("#1e3d8c")
    a[::2] *= 0.75
    a[8:14, 6:26] = cor("#e8e8f0"); a[10:12, 8:24] = cor("#1e3d8c")  # "PRESS START"
    return a

def rosto(piscando, w=128, h=128):
    """UV em volta da cabeça: u = ângulo (frente em u=0,5), v = altura. Rosto anime simples, cabelo atrás e em cima."""
    pele, cab = cor("#e6bf9f"), cor("#1c1512")
    a = np.zeros((h, w, 3), np.float32) + pele
    yy, xx = np.mgrid[0:h, 0:w]
    u, v = xx / w, 1 - yy / h
    ang = np.abs(u - 0.5)
    a[(v > 0.70) | (ang > 0.28) | ((ang > 0.2) & (v > 0.45))] = cab
    a *= (1 - 0.08 * (ang / 0.5))[..., None]
    def elipse(cu, cv, ru, rv, c):
        m = ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 < 1; a[m] = cor(c) if isinstance(c, str) else c
    for s in (-1, 1):
        cu = 0.5 + s * 0.072
        elipse(cu, 0.615, 0.035, 0.012, "#2a1d17")  # sobrancelha
        if piscando:
            elipse(cu, 0.5, 0.032, 0.008, "#20140f")
        else:
            elipse(cu, 0.5, 0.03, 0.06, "#f4efe8")
            elipse(cu + s * 0.004, 0.495, 0.022, 0.05, "#3b2a22")
            elipse(cu + s * 0.004, 0.49, 0.013, 0.03, "#120c0a")
            elipse(cu - 0.008, 0.52, 0.006, 0.012, "#ffffff")
            elipse(cu, 0.555, 0.035, 0.009, "#160f0c")  # cílio de cima
        elipse(cu + s * 0.02, 0.42, 0.025, 0.012, "#e7a294")  # bochecha
    elipse(0.5, 0.43, 0.006, 0.02, "#c99a7e")  # nariz
    elipse(0.5, 0.33, 0.022, 0.006, "#8e4f48")  # boca
    return a

# ---------------- materiais ----------------
def material(nome, c=None, img=None, emissao=0.0, escala=(1, 1), brilho=0.6):
    m = bpy.data.materials.new(nome)
    nt = m.node_tree
    p = nt.nodes.get("Principled BSDF")
    p.inputs["Roughness"].default_value = brilho
    if img is not None:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = img; t.interpolation = "Linear"
        if escala != (1, 1):
            tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
            mp.inputs["Scale"].default_value = (escala[0], escala[1], 1)
            nt.links.new(tc.outputs["UV"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
        if emissao:
            nt.links.new(t.outputs["Color"], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = emissao
    else:
        rgb = cor(c); p.inputs["Base Color"].default_value = (*rgb ** 2.2, 1)
        if emissao:
            p.inputs["Emission Color"].default_value = (*rgb ** 2.2, 1); p.inputs["Emission Strength"].default_value = emissao
    return m

def caixa(nome, tam, pos, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot)
    o = bpy.context.object; o.name = nome; o.scale = tam
    o.data.materials.append(m)
    return o

def cilindro(nome, r, prof, pos, m, lados=8, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=lados, radius=r, depth=prof, location=pos, rotation=rot)
    o = bpy.context.object; o.name = nome; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = False
    return o

# ---------------- quarto (4 x 4 x 2,7 m; câmera do lado -Y) ----------------
M = {
    "piso": material("piso", img=imagem("piso", tabuas()), escala=(4, 4)),
    "parede": material("parede", img=imagem("parede", papel_parede()), escala=(6, 4), brilho=0.9),
    "teto": material("teto", "#8a8579", brilho=0.95),
    "rodape": material("rodape", "#3a2a1e"),
    "madeira": material("madeira", img=imagem("madeira", ruido("#5a3a24", 0.12, 16, 16))),
    "livros": material("livros", img=imagem("livros", lombadas())),
    "tapete": material("tapete", img=imagem("tapete", tapete())),
    "lencol": material("lencol", img=imagem("lencol", lencol()), escala=(2, 2)),
    "travesseiro": material("travesseiro", "#d8d2c4"),
    "cidade": material("cidade", img=imagem("cidade", cidade()), emissao=1.2),
    "caixilho": material("caixilho", "#8f8a7e"),
    "tv": material("tv", "#b9b3a6", brilho=0.5),
    "tela": material("tela", img=imagem("tela", tela_tv()), emissao=2.0),
    "abajur": material("abajur", "#f0c88a", emissao=3.0),
    "metal": material("metal", "#2b2b2b", brilho=0.4),
    "poster": material("poster", img=imagem("poster", ruido("#6a2f4a", 0.3, 16, 24))),
}
caixa("piso", (4, 4, 0.02), (0, 0, -0.01), M["piso"])
caixa("teto", (4, 4, 0.02), (0, 0, 2.71), M["teto"])
caixa("fundo", (4, 0.05, 2.7), (0, 2.02, 1.35), M["parede"])
caixa("esq", (0.05, 4, 2.7), (-2.02, 0, 1.35), M["parede"])
# parede direita com vão de janela (1,2 x 1,1 m, de 0,95 a 2,05 de altura, centro y=0,6)
for nome, tam, pos in [("dir_a", (0.05, 4, 0.95), (2.02, 0, 0.475)), ("dir_b", (0.05, 4, 0.65), (2.02, 0, 2.375)),
                       ("dir_c", (0.05, 1.4, 1.1), (2.02, -1.3, 1.5)), ("dir_d", (0.05, 1.4, 1.1), (2.02, 1.9, 1.5))]:
    caixa(nome, tam, pos, M["parede"])
caixa("cidade", (0.02, 1.2, 1.1), (2.3, 0.6, 1.5), M["cidade"])
for nome, tam, pos in [("cx1", (0.08, 1.3, 0.07), (2.0, 0.6, 0.95)), ("cx2", (0.08, 1.3, 0.07), (2.0, 0.6, 2.05)),
                       ("cx3", (0.08, 0.07, 1.1), (2.0, -0.02, 1.5)), ("cx4", (0.08, 0.07, 1.1), (2.0, 1.22, 1.5)),
                       ("cx5", (0.06, 0.04, 1.1), (2.0, 0.6, 1.5)), ("peitoril", (0.22, 1.4, 0.04), (1.93, 0.6, 0.93))]:
    caixa(nome, tam, pos, M["caixilho"])
for x, y, w, d in [(0, 1.99, 4, 0.02), (-1.99, 0, 0.02, 4)]:
    caixa("rodape", (w, d, 0.1), (x, y, 0.05), M["rodape"])
caixa("poster", (0.02, 0.5, 0.7), (-1.99, -0.6, 1.6), M["poster"])

# estante no fundo à esquerda, com fileiras de livros e fitas
ex, ey = -1.1, 1.8
caixa("estante_l1", (0.04, 0.35, 2.0), (ex - 0.6, ey, 1.0), M["madeira"])
caixa("estante_l2", (0.04, 0.35, 2.0), (ex + 0.6, ey, 1.0), M["madeira"])
caixa("estante_costas", (1.24, 0.02, 2.0), (ex, ey + 0.17, 1.0), M["madeira"])
for k, z in enumerate([0.05, 0.5, 0.95, 1.4, 1.98]):
    caixa(f"prateleira{k}", (1.2, 0.35, 0.04), (ex, ey, z), M["madeira"])
    if z < 1.9:
        caixa(f"livros{k}", (1.14, 0.25, 0.36), (ex, ey + 0.02, z + 0.2), M["livros"])
caixa("caixa_estante", (0.3, 0.25, 0.2), (ex + 0.3, ey - 0.02, 0.17), M["tv"])

# escrivaninha com TV de tubo no fundo à direita, e abajur
dx, dy = 0.75, 1.65
caixa("mesa_tampo", (1.1, 0.6, 0.05), (dx, dy, 0.75), M["madeira"])
for sx in (-0.5, 0.5):
    for sy in (-0.25, 0.25): caixa("perna", (0.05, 0.05, 0.75), (dx + sx, dy + sy, 0.375), M["madeira"])
caixa("tv", (0.45, 0.42, 0.38), (dx + 0.15, dy + 0.02, 0.97), M["tv"])
caixa("tv_tela", (0.36, 0.02, 0.28), (dx + 0.15, dy - 0.2, 0.98), M["tela"])
caixa("console", (0.26, 0.2, 0.06), (dx - 0.3, dy - 0.05, 0.8), M["tv"])
cilindro("abajur_base", 0.06, 0.03, (dx - 0.38, dy + 0.15, 0.79), M["metal"])
cilindro("abajur_haste", 0.012, 0.3, (dx - 0.38, dy + 0.15, 0.94), M["metal"], lados=6)
bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.13, radius2=0.07, depth=0.16, location=(dx - 0.38, dy + 0.15, 1.12))
bpy.context.object.data.materials.append(M["abajur"])

# cama na esquerda, tapete no meio
caixa("cama_base", (1.0, 2.0, 0.3), (-1.45, -0.4, 0.15), M["madeira"])
caixa("colchao", (0.95, 1.95, 0.2), (-1.45, -0.4, 0.4), M["lencol"])
caixa("travesseiro", (0.6, 0.35, 0.12), (-1.45, 0.4, 0.55), M["travesseiro"], rot=(0.2, 0, 0))
caixa("cabeceira", (1.0, 0.06, 0.8), (-1.45, 0.62, 0.4), M["madeira"])
caixa("tapete", (1.6, 1.1, 0.01), (0.15, 0.2, 0.005), M["tapete"])

# ---------------- o garoto (moletom preto, fone azul) ----------------
J = {  # juntas (m); ele olha para -Y
    "pelve": (0, 0, 0.95), "barriga": (0, 0, 1.12), "peito": (0, 0, 1.3), "pescoco": (0, 0, 1.46),
    "quadril.L": (0.09, 0, 0.92), "joelho.L": (0.1, -0.01, 0.5), "tornozelo.L": (0.1, 0.02, 0.09), "pe.L": (0.1, -0.12, 0.04),
    "ombro.L": (0.18, 0, 1.38), "cotovelo.L": (0.24, 0.02, 1.1), "pulso.L": (0.27, -0.01, 0.86), "mao.L": (0.28, -0.02, 0.77),
}
for k in list(J):
    if k.endswith(".L"): x, y, z = J[k]; J[k[:-2] + ".R"] = (-x, y, z)
RAIO = {"pelve": (0.14, 0.1), "barriga": (0.14, 0.1), "peito": (0.17, 0.11), "pescoco": (0.05, 0.05),
        "quadril": (0.085, 0.085), "joelho": (0.062, 0.062), "tornozelo": (0.045, 0.045), "pe": (0.048, 0.055),
        "ombro": (0.07, 0.07), "cotovelo": (0.06, 0.06), "pulso": (0.045, 0.04), "mao": (0.04, 0.022)}
ARESTAS = [("pelve", "barriga"), ("barriga", "peito"), ("peito", "pescoco")]
for s in (".L", ".R"):
    ARESTAS += [("pelve", "quadril" + s), ("quadril" + s, "joelho" + s), ("joelho" + s, "tornozelo" + s),
                ("tornozelo" + s, "pe" + s), ("peito", "ombro" + s), ("ombro" + s, "cotovelo" + s),
                ("cotovelo" + s, "pulso" + s), ("pulso" + s, "mao" + s)]
nomes = list(J)
me = bpy.data.meshes.new("corpo")
me.from_pydata([J[n] for n in nomes], [(nomes.index(a), nomes.index(b)) for a, b in ARESTAS], [])
corpo = bpy.data.objects.new("corpo", me); cena.collection.objects.link(corpo)
sk = corpo.modifiers.new("skin", "SKIN"); sk.branch_smoothing = 0.6
for i, n in enumerate(nomes):
    sv = me.skin_vertices[0].data[i]; sv.radius = RAIO[n.split(".")[0]]; sv.use_root = n == "pelve"
corpo.modifiers.new("sub", "SUBSURF").levels = 1
bpy.context.view_layer.objects.active = corpo; corpo.select_set(True)
for mod in ("skin", "sub"): bpy.ops.object.modifier_apply(modifier=mod)

moletom = material("moletom", img=imagem("moletom", ruido("#1d1d21", 0.05, 16, 16)), brilho=0.9)
calca = material("calca", img=imagem("calca", ruido("#2f3440", 0.06, 16, 16)), brilho=0.9)
pele = material("pele", "#e6bf9f", brilho=0.7)
tenis = material("tenis", "#e3dfd6")
punho = material("punho", "#141417", brilho=0.9)
for m in (moletom, calca, pele, tenis, punho): me.materials.append(m)
for p in me.polygons:
    x, y, z = p.center; ax = abs(x)
    if z < 0.13: p.material_index = 3
    elif ax > 0.2 and z < 0.855: p.material_index = 2
    elif ax > 0.2 and z < 0.9: p.material_index = 4
    elif z < 0.9 and ax < 0.2: p.material_index = 1
    elif 0.86 < z < 0.95 and ax < 0.2: p.material_index = 4  # barra canelada do moletom
    elif z > 1.43: p.material_index = 2  # pescoço
    else: p.material_index = 0
    p.use_smooth = False

# esqueleto
arm_d = bpy.data.armatures.new("esq"); arm = bpy.data.objects.new("esqueleto", arm_d); cena.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
OSSOS = [("quadris", "pelve", "barriga", None), ("coluna", "barriga", "peito", "quadris"), ("peito", "peito", "pescoco", "coluna"),
         ("cabeca", "pescoco", (0, 0, 1.78), "peito")]
for s in (".L", ".R"):
    OSSOS += [("coxa" + s, "quadril" + s, "joelho" + s, "quadris"), ("canela" + s, "joelho" + s, "tornozelo" + s, "coxa" + s),
              ("pe" + s, "tornozelo" + s, "pe" + s, "canela" + s), ("braco" + s, "ombro" + s, "cotovelo" + s, "peito"),
              ("antebraco" + s, "cotovelo" + s, "pulso" + s, "braco" + s), ("mao" + s, "pulso" + s, "mao" + s, "antebraco" + s)]
for nome, a, b, pai in OSSOS:
    eb = arm_d.edit_bones.new(nome); eb.head = J[a] if isinstance(a, str) else a; eb.tail = J[b] if isinstance(b, str) else b
    eb.roll = 0
    if pai: eb.parent = arm_d.edit_bones[pai]; eb.use_connect = False
bpy.ops.object.mode_set(mode="OBJECT")
bpy.ops.object.select_all(action="DESELECT"); corpo.select_set(True); arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type="ARMATURE_AUTO")

def no_osso(o, osso):
    bpy.context.view_layer.update()
    pb = arm.pose.bones[osso]
    o.parent = arm; o.parent_type = "BONE"; o.parent_bone = osso
    o.matrix_parent_inverse = (arm.matrix_world @ pb.matrix @ Matrix.Translation((0, pb.bone.length, 0))).inverted()

# cabeça: esfera low-poly com UV em volta (frente = -Y em u=0,5)
bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=9, radius=1, location=(0, 0, 1.6))
cab = bpy.context.object; cab.name = "cabeca"
bm = bmesh.new(); bm.from_mesh(cab.data); uvl = bm.loops.layers.uv.verify()
for f in bm.faces:
    us = []
    for l in f.loops:
        x, y, z = l.vert.co; us.append(math.atan2(x, -y) / (2 * math.pi) + 0.5)
    if max(us) - min(us) > 0.5: us = [u + 1 if u < 0.5 else u for u in us]
    for l, u in zip(f.loops, us): l[uvl].uv = (u, (l.vert.co.z + 1) / 2)
bm.to_mesh(cab.data); bm.free()
cab.scale = (0.112, 0.118, 0.135)
for p in cab.data.polygons: p.use_smooth = False
mr = bpy.data.materials.new("rosto"); nt = mr.node_tree; pr = nt.nodes.get("Principled BSDF"); pr.inputs["Roughness"].default_value = 0.8
t1 = nt.nodes.new("ShaderNodeTexImage"); t1.image = imagem("rosto", rosto(False))
t2 = nt.nodes.new("ShaderNodeTexImage"); t2.image = imagem("rosto_pisca", rosto(True))
mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
nt.links.new(t1.outputs["Color"], mix.inputs[6]); nt.links.new(t2.outputs["Color"], mix.inputs[7])
nt.links.new(mix.outputs[2], pr.inputs["Base Color"])
cab.data.materials.append(mr)
PISCA = mix.inputs["Factor"]
no_osso(cab, "cabeca")

# cabelo em mechas (icosaedros esticados) + franja
cabelo = material("cabelo", img=imagem("cabelo", ruido("#1c1512", 0.08, 16, 16)), brilho=0.55)
MECHAS = [((0, 0.02, 1.71), (0.13, 0.13, 0.07), (0, 0, 0)), ((0, 0.07, 1.62), (0.12, 0.07, 0.12), (0, 0, 0)),
          ((0.09, 0.02, 1.64), (0.05, 0.11, 0.1), (0, 0.2, 0)), ((-0.09, 0.02, 1.64), (0.05, 0.11, 0.1), (0, -0.2, 0)),
          ((0.05, -0.08, 1.69), (0.07, 0.05, 0.05), (0.4, 0, -0.3)), ((-0.05, -0.08, 1.69), (0.07, 0.05, 0.05), (0.4, 0, 0.3)),
          ((0.1, -0.04, 1.58), (0.03, 0.05, 0.08), (0, 0.15, 0)), ((-0.1, -0.04, 1.58), (0.03, 0.05, 0.08), (0, -0.15, 0)),
          ((0, 0.1, 1.55), (0.09, 0.04, 0.07), (-0.3, 0, 0))]
for pos, esc, rot in MECHAS:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1, location=pos, rotation=rot)
    o = bpy.context.object; o.scale = esc; o.data.materials.append(cabelo); no_osso(o, "cabeca")
for k, x in enumerate((-0.06, -0.02, 0.03, 0.07)):  # franja: pontas caindo na testa
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.035, depth=0.11, location=(x, -0.105, 1.665), rotation=(math.pi + 0.25, 0, 0.1 * (k - 1.5)))
    o = bpy.context.object; o.data.materials.append(cabelo); no_osso(o, "cabeca")

# capuz caído e fone azul no pescoço (passando atrás da nuca)
bpy.ops.mesh.primitive_torus_add(major_segments=10, minor_segments=5, major_radius=0.11, minor_radius=0.035, location=(0, 0.06, 1.42), rotation=(0.35, 0, 0))
o = bpy.context.object; o.data.materials.append(moletom); no_osso(o, "peito")
azul = material("azul", "#2f6fd6", brilho=0.35)
bpy.ops.mesh.primitive_torus_add(major_segments=12, minor_segments=4, major_radius=0.085, minor_radius=0.008, location=(0, 0.03, 1.47), rotation=(0.5, 0, 0))
o = bpy.context.object; o.data.materials.append(azul); no_osso(o, "peito")
for s in (-1, 1):
    o = cilindro("concha", 0.034, 0.03, (s * 0.085, -0.03, 1.44), azul, lados=8, rot=(0, math.pi / 2, 0)); no_osso(o, "peito")

# celular na mão direita, com luz da tela
celular = caixa("celular", (0.05, 0.012, 0.1), J["mao.R"], material("cel", "#151515"))
caixa("cel_tela", (0.044, 0.002, 0.09), (J["mao.R"][0], J["mao.R"][1] - 0.007, J["mao.R"][2]), material("cel_tela", "#9ec4ff", emissao=3.0)).parent = celular
no_osso(celular, "mao.R")

# posição e rumo: no tapete, virado 3/4 para a janela (à direita)
arm.location = (0.15, 0.35, 0); arm.rotation_euler = (0, 0, math.radians(25))

# ---------------- luz ----------------
mundo = bpy.data.worlds.new("mundo"); cena.world = mundo
mundo.node_tree.nodes["Background"].inputs[0].default_value = (0.03, 0.032, 0.05, 1)
def luz(tipo, pos, energia, c, **kw):
    d = bpy.data.lights.new(tipo, tipo); d.energy = energia; d.color = cor(c)
    for k, v in kw.items(): setattr(d, k, v)
    o = bpy.data.objects.new(tipo, d); o.location = pos; cena.collection.objects.link(o); return o
luz("POINT", (dx - 0.38, dy + 0.12, 1.08), 130, "#ffb466", shadow_soft_size=0.15)
lua = luz("AREA", (1.55, 0.6, 1.7), 160, "#7f9cff", size=1.1)
lua.rotation_euler = (0, -math.pi / 2, 0); lua.visible_camera = False
luz("POINT", (dx + 0.15, dy - 0.45, 0.98), 6, "#5f86ff", shadow_soft_size=0.2)
luz("POINT", (-0.5, -1.2, 2.3), 70, "#d8c2a4", shadow_soft_size=0.8)  # preenchimento fraco
luz_cel = luz("POINT", (0, 0, 0), 0, "#9ec4ff", shadow_soft_size=0.05)
luz_cel.parent = celular; luz_cel.location = (0, -6.0, 2.0)

# ---------------- câmera (3 planos, cortes no mesmo quarto) ----------------
cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); cena.collection.objects.link(cam); cena.camera = cam
alvo = bpy.data.objects.new("alvo", None); cena.collection.objects.link(alvo)
tr = cam.constraints.new("TRACK_TO"); tr.target = alvo; tr.track_axis = "TRACK_NEGATIVE_Z"; tr.up_axis = "UP_Y"
PLANOS = [  # (de, até, câmera ini, câmera fim, alvo ini, alvo fim, lente)
    (1, 110, (-0.9, -1.75, 1.45), (-0.75, -1.45, 1.42), (0.1, 0.5, 1.05), (0.12, 0.45, 1.1), 22),
    (111, 205, (-0.55, -1.1, 1.5), (-0.5, -1.0, 1.48), (0.15, 0.3, 1.35), (0.15, 0.3, 1.38), 32),
    (206, 300, (1.0, -0.65, 1.62), (0.95, -0.6, 1.62), (0.15, 0.36, 1.56), (0.15, 0.36, 1.58), 45),
]
for a, b, c0, c1, t0, t1_, lente in PLANOS:
    for f, c, t in ((a, c0, t0), (b, c1, t1_)):
        cam.location = c; cam.keyframe_insert("location", frame=f)
        alvo.location = t; alvo.keyframe_insert("location", frame=f)
        cd.lens = lente; cd.keyframe_insert("lens", frame=f)

# ---------------- atuação ----------------
POSE = {
    "solto": {"braco.L": (0, 0, -0.08), "braco.R": (0, 0, 0.08), "antebraco.L": (-0.15, 0, 0), "antebraco.R": (-0.15, 0, 0)},
    "celular": {"braco.L": (0, 0, -0.08), "antebraco.L": (-0.15, 0, 0),
                "braco.R": (-0.55, 0, 0.25), "antebraco.R": (-1.75, 0, 0), "mao.R": (0.3, 1.3, 0)},
}
CABECA = {"janela": (0.05, 0.6, 0), "celular": (0.42, 0.1, 0), "frente": (0.02, -0.2, 0), "janela_cima": (-0.1, 0.65, 0)}
def pose(f, nome, cabeca, luzcel=0.0):
    for pb in arm.pose.bones:
        pb.rotation_mode = "XYZ"
        r = POSE[nome].get(pb.name, (0, 0, 0))
        if pb.name == "cabeca": r = CABECA[cabeca]
        pb.rotation_euler = r; pb.keyframe_insert("rotation_euler", frame=f)
    luz_cel.data.energy = luzcel; luz_cel.data.keyframe_insert("energy", frame=f)
for f, nome, cabeca, lc in [(1, "solto", "janela", 0), (60, "solto", "janela", 0), (85, "solto", "frente", 0),
                            (100, "solto", "frente", 0), (125, "celular", "celular", 1.2), (195, "celular", "celular", 1.2),
                            (225, "celular", "janela", 0.8), (300, "celular", "janela_cima", 0.8)]:
    pose(f, nome, cabeca, lc)
# respiração e pequeno balanço
col = arm.pose.bones["coluna"]
for f in range(1, FIM + 1, 15):
    col.rotation_euler = (0.03 * math.sin(f / 15 * 1.3), 0, 0.02 * math.sin(f / 15 * 0.7)); col.keyframe_insert("rotation_euler", frame=f)
for f, v in [(1, 0), (70, 0), (71, 1), (74, 1), (75, 0), (255, 0), (256, 1), (259, 1), (260, 0)]:
    PISCA.default_value = v; PISCA.keyframe_insert("default_value", frame=f)

# ---------------- render ----------------
cena.render.engine = "BLENDER_EEVEE"
cena.eevee.taa_render_samples = 16
cena.render.resolution_x, cena.render.resolution_y, cena.render.resolution_percentage = 360, 640, 100
cena.render.fps = 30; cena.frame_start, cena.frame_end = 1, FIM
cena.view_settings.view_transform = "Standard"
cena.render.image_settings.file_format = "PNG"
for f in (QUADROS or range(1, FIM + 1)):
    cena.frame_set(f)
    cena.render.filepath = f"{SAIDA}/q{f:04d}.png"
    bpy.ops.render.render(write_still=True)

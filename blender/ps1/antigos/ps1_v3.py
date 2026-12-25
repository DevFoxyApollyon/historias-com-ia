# Teste PS1 v2 no Blender (usuário, 25/12/2026): referência reel @lostclayfilms DhT7hcey9HU.
# Garoto e garota "boneca" low-poly (cabeça grande, dedos, cabelo em mechas), rosto pintado 256 px com expressões trocadas
# por quadro, roupa por cena, seis lugares do mesmo tipo do reel (rua de subúrbio, corredor amarelo, beco à noite com poste,
# corredor de escola, sala de TVs, debaixo d'água), vários planos de câmera. Tudo é posto quadro a quadro neste script.
# Uso: blender -b -P ps1_v2.py -- <pasta_quadros> [quadro ...]   (sem quadros = todos)
import bpy, bmesh, math, sys
import numpy as np
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SAIDA = args[0] if args else "//quadros"
QUADROS = [int(a) for a in args[1:]]

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
rng = np.random.default_rng(11)
TAU = math.tau

# =============== utilidades ===============
def cor(h):
    h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)

def imagem(nome, arr):
    h, w = arr.shape[:2]
    rgba = np.ones((h, w, 4), np.float32); rgba[..., :3] = np.clip(arr, 0, 1)
    img = bpy.data.images.new(nome, w, h); img.pixels.foreach_set(rgba[::-1].ravel()); img.pack()
    return img

def ruido(base, amp, w=32, h=32):
    return cor(base)[None, None] + (rng.random((h, w, 1)) - 0.5) * amp

def material(nome, c=None, img=None, emissao=0.0, escala=(1, 1), rugosidade=0.7, alfa=None):
    m = bpy.data.materials.new(nome); nt = m.node_tree; p = nt.nodes.get("Principled BSDF")
    p.inputs["Roughness"].default_value = rugosidade
    if img is not None:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = img; t.interpolation = "Linear"
        if escala != (1, 1):
            tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
            mp.inputs["Scale"].default_value = (escala[0], escala[1], 1)
            nt.links.new(tc.outputs["UV"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
        if emissao:
            nt.links.new(t.outputs["Color"], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = emissao
        m["tex"] = t.name
    else:
        rgb = cor(c); p.inputs["Base Color"].default_value = (*rgb ** 2.2, 1)
        if emissao:
            p.inputs["Emission Color"].default_value = (*rgb ** 2.2, 1); p.inputs["Emission Strength"].default_value = emissao
    if alfa is not None:
        p.inputs["Alpha"].default_value = alfa; m.surface_render_method = "BLENDED"
    return m

def caixa(tam, pos, m, rot=(0, 0, 0), nome="caixa"):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot)
    o = bpy.context.object; o.name = nome; o.scale = tam; o.data.materials.append(m); return o

def cilindro(r, prof, pos, m, lados=8, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=lados, radius=r, depth=prof, location=pos, rotation=rot)
    o = bpy.context.object; o.data.materials.append(m); return o

def esfera(r, pos, m, sub=1, esc=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=pos, rotation=rot)
    o = bpy.context.object; o.scale = esc; o.data.materials.append(m); return o

def plano(tam, pos, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=pos, rotation=rot)
    o = bpy.context.object; o.scale = (tam[0], tam[1], 1); o.data.materials.append(m); return o

def luz(tipo, pos, energia, c, alcance=40, rot=(0, 0, 0), **kw):
    d = bpy.data.lights.new(tipo, tipo); d.energy = energia; d.color = cor(c)
    d.use_custom_distance = True; d.cutoff_distance = alcance
    for k, v in kw.items(): setattr(d, k, v)
    o = bpy.data.objects.new(tipo, d); o.location = pos; o.rotation_euler = rot; cena.collection.objects.link(o)
    return o

# =============== texturas ===============
def tijolo(w=64, h=64, base="#7a3f30"):
    a = np.zeros((h, w, 3), np.float32) + cor("#4a4038")
    for r, y in enumerate(range(0, h, 8)):
        off = 0 if r % 2 else 8
        for x in range(-off, w, 16):
            a[y + 1:y + 7, max(0, x + 1):max(0, x + 15)] = cor(base) * (0.75 + 0.35 * rng.random())
    return a + (rng.random((h, w, 1)) - 0.5) * 0.08

def papel_amarelo(w=32, h=64):
    a = np.zeros((h, w, 3), np.float32) + cor("#c9b45e")
    a[:, ::6] = cor("#b8a250")
    for y in range(3, h, 10):
        for x in range(3, w, 6): a[y, x] = cor("#d9c674")
    return a + (rng.random((h, w, 1)) - 0.5) * 0.05

def carpete():
    return ruido("#a89a6a", 0.12, 32, 32)

def ladrilho(w=32, h=32, a1="#cfcac0", a2="#9e9a92"):
    yy, xx = np.mgrid[0:h, 0:w]; a = np.zeros((h, w, 3), np.float32)
    a[((xx // 8 + yy // 8) % 2) == 0] = cor(a1); a[((xx // 8 + yy // 8) % 2) == 1] = cor(a2)
    return a + (rng.random((h, w, 1)) - 0.5) * 0.04

def armario(w=32, h=64):
    a = np.zeros((h, w, 3), np.float32) + cor("#5b7a8c")
    a[:, 0] = a[:, -1] = cor("#3b5260")
    for y in range(8, 20, 3): a[y, 10:22] = cor("#3e5463")  # respiro
    a[34:38, 24:27] = cor("#c9c9c9")  # puxador
    return a + (rng.random((h, w, 1)) - 0.5) * 0.04

def asfalto(base="#4c4a48"):
    return ruido(base, 0.16, 32, 32)

def grama():
    return ruido("#6a7a4a", 0.25, 32, 32)

def tabua(c="#cfc6b2"):
    a = np.zeros((16, 16, 3), np.float32)
    for y in range(16):
        a[y] = cor(c) * (0.92 + 0.12 * rng.random()) * (0.75 if y % 4 == 3 else 1)
    return a

def folhas(c="#5b7a3c"):
    return ruido(c, 0.35, 16, 16)

def xadrez(w=32, h=32, base="#2d3550", l1="#7a2b2b", l2="#c9c2a8"):
    yy, xx = np.mgrid[0:h, 0:w]; a = np.zeros((h, w, 3), np.float32) + cor(base)
    a[(xx % 8 < 2) | (yy % 8 < 2)] = cor(l1); a[(xx % 8 == 4) | (yy % 8 == 4)] = cor(l2)
    return a

def fios(c="#1c1512", brilho="#4a4658"):
    """Mecha pintada: raiz escura, faixa de brilho (anel), riscos de fio claros e escuros, borda escura. v=0 raiz."""
    w, h = 32, 96; yy, xx = np.mgrid[0:h, 0:w]
    t = yy / h
    a = np.zeros((h, w, 3), np.float32) + cor(c)
    a *= (0.7 + 0.45 * t)[..., None]
    anel = np.exp(-((t - 0.3) / 0.07) ** 2)[..., None]
    a = a * (1 - 0.8 * anel) + cor(brilho) * 0.8 * anel
    for x0 in rng.integers(2, w - 2, 7):
        a[:, x0] = a[:, x0] * 0.65
    for x0 in rng.integers(2, w - 2, 4):
        a[int(h * 0.15):int(h * 0.55), x0] = a[int(h * 0.15):int(h * 0.55), x0] * 0.5 + cor(brilho) * 0.6
    borda = np.abs(xx / (w - 1) - 0.5) * 2
    a *= (1 - 0.45 * borda ** 3)[..., None]
    return a[::-1]  # linha 0 da imagem = topo (raiz em v=1 no Blender)

# =============== rosto com expressões (pixel, como a referência) ===============
def rosto(e, garota, pele_hex, cab_hex, iris_hex):
    """Desenhado em 192 px e ampliado 3x sem suavizar: traço de pixel nítido. u = ângulo (frente u=0,5), v = altura."""
    W = 192; yy, xx = np.mgrid[0:W, 0:W]; u, v = (xx + 0.5) / W, 1 - (yy + 0.5) / W
    pele, cab = cor(pele_hex), cor(cab_hex)
    a = np.zeros((W, W, 3), np.float32) + pele
    du = u - 0.5
    a *= (1 - 0.14 * np.clip(np.abs(du) / 0.22, 0, 1) ** 2)[..., None]
    a *= (1 - 0.1 * np.clip((0.27 - v) / 0.12, 0, 1))[..., None]
    a[(v > 0.75) | (np.abs(du) > 0.3)] = cab
    def el(cu, cv, ru, rv): return ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 < 1
    def pinta(m, c, k=1.0):
        cc = cor(c) if isinstance(c, str) else c
        a[m] = a[m] * (1 - k) + cc * k
    def curva(cu, cv, larg, f, esp, c, k=1.0, lado=None):
        x = (u - cu) / larg; m = (np.abs(x) <= 1) & (np.abs(v - (cv + f(x))) < esp)
        if lado is not None: m &= lado(x)
        pinta(m, c, k)
    tinta, marrom = "#1b1110", "#5a3832"
    # blush (com risquinhos quando corado)
    for s in (-1, 1):
        cu = 0.5 + s * 0.085
        pinta(el(cu, 0.385, 0.034, 0.02), "#f08f86", 0.35 if e.get("rubor") else 0.18)
        if e.get("rubor"):
            for k in (-1, 0, 1): pinta((np.abs((u - cu - k * 0.014) + (v - 0.385) * 0.6) < 0.003) & el(cu, 0.385, 0.034, 0.02), "#d9605a")
    ab, pup, olhar = e.get("abertura", 1.0), e.get("pupila", 1.0), e.get("olhar", 0.0)
    th = 0.013 if garota else 0.01
    for s in (-1, 1):
        cu, cv = 0.5 + s * 0.07, 0.47
        ru, rv = 0.043, 0.062 * ab
        tipo = e.get("olho", "aberto")
        if tipo == "feliz":
            curva(cu, cv - 0.005, 0.036, lambda x: 0.03 * (1 - x ** 2), 0.007, tinta)
            pinta((np.abs(u - (cu + s * 0.04)) < 0.004) & (np.abs(v - (cv + 0.006)) < 0.006), tinta)
            continue
        if tipo == "fechado":
            curva(cu, cv - 0.012, 0.038, lambda x: -0.022 * (1 - x ** 2), 0.006, tinta)
            for k in (0.3, 0.7, 1.0): pinta(el(cu + s * k * 0.036, cv - 0.032 + 0.01 * k, 0.003, 0.009), tinta)
            continue
        x = (u - cu) / ru; xs = x * s
        topo = cv + rv * (0.95 - 0.45 * x ** 2) + 0.008 * xs
        base = cv - rv * (0.85 - 0.55 * x ** 2) + 0.004 * xs
        olho = (np.abs(x) < 1) & (v > base) & (v < topo)
        lid = topo - e.get("palpebra", 0.0) * (topo - base) * 0.85
        branco = olho & (v < lid)
        pinta(branco, "#f7f2ec")
        ic = cu + olhar * 0.011
        iris = el(ic, cv - 0.006, 0.029 * pup, 0.05 * pup) & branco
        grad = np.clip((v - (cv - 0.05)) / 0.1, 0, 1)[..., None]
        c_ir = cor(iris_hex)
        a[iris] = (c_ir * 0.35 * grad + np.clip(c_ir * 1.9, 0, 1) * (1 - grad))[iris]
        pinta(iris & ~el(ic, cv - 0.006, 0.024 * pup, 0.043 * pup), cor(iris_hex) * 0.35)  # contorno da íris
        pinta(el(ic, cv - 0.004, 0.011 * pup, 0.024 * pup) & branco, "#0e0808")
        pinta(branco & (v > lid - 0.012), "#000000", 0.28)  # sombra da pálpebra
        if e.get("brilho", True):
            pinta(el(ic - 0.012, cv + 0.016, 0.007, 0.011) & branco, "#ffffff")
            pinta(el(ic + 0.01, cv - 0.03, 0.004, 0.006) & branco, "#ffffff")
        espes = th * (1 + 0.7 * np.clip(xs, 0, 1))
        pinta((np.abs(x) < 1.06) & (v >= lid - 0.002) & (v < lid + espes), tinta)  # cílio de cima grosso
        xa = np.clip(xs - 1, 0, 0.6)  # asa e pontas de cílio para fora
        lid1 = cv + rv * 0.5 + 0.008
        pinta((xs > 0.95) & (xs < 1.5) & (np.abs(v - (lid1 + xa * 0.05)) < th * (1 - xa)), tinta)
        for k, dv in ((0.55, 0.03), (0.8, 0.022)):
            pinta((np.abs(xs - k - (v - lid) * 4) < 0.08) & (v > lid) & (v < lid + dv + th), tinta)
        pinta((np.abs(x) < 0.9) & (np.abs(v - (lid + espes + 0.014 - 0.006 * x ** 2)) < 0.0035) & (xs > -0.4), marrom, 0.7)  # dobra da pálpebra
        pinta((xs > -0.35) & (xs < 1.02) & (np.abs(v - base) < 0.004), marrom)  # linha de baixo
        pinta((xs > 0.75) & (xs < 1.05) & (np.abs(v - base + 0.006 * (xs - 0.75)) < 0.006), tinta)
        if e.get("olheira", True):  # risquinhos embaixo do olho, como na referência
            pinta((xs > -0.05) & (xs < 0.55) & (np.abs(v - (base - 0.02)) < 0.0035), "#b0807a", 0.6)
            pinta((xs > 0.15) & (xs < 0.45) & (np.abs(v - (base - 0.032)) < 0.0035), "#b0807a", 0.4)
        if e.get("lagrima"):
            pinta((np.abs(u - (cu + s * 0.02)) < 0.006) & (v < base) & (v > cv - 0.17), "#9fd0ff", 0.85)
            pinta(el(cu + s * 0.02, cv - 0.17, 0.008, 0.012), "#9fd0ff", 0.85)
        inc = e.get("sobrancelha", 0.0); bv = 0.585 + e.get("sobe", 0.0)
        curva(cu + s * 0.005, bv, 0.042, lambda x: 0.011 * (1 - x ** 2) - inc * 0.018 * x * s, 0.004, "#2a1a16")
    pinta(el(0.493, 0.4, 0.004, 0.006), "#d98c84"); pinta(el(0.507, 0.4, 0.004, 0.006), "#d98c84")  # nariz
    b = e.get("boca", "reta"); mv = 0.325; lab = "#7a3a36"
    if b == "reta": curva(0.5, mv, 0.02, lambda x: 0 * x, 0.0035, lab)
    elif b == "sorriso": curva(0.5, mv, 0.028, lambda x: 0.016 * x ** 2, 0.004, lab)
    elif b == "triste": curva(0.5, mv, 0.022, lambda x: -0.014 * x ** 2, 0.004, lab)
    elif b == "onda": curva(0.5, mv, 0.032, lambda x: 0.006 * math.sin(1) * 0 + 0.006 * np.sin(x * 9.4), 0.0035, lab)
    elif b == "gato":
        for s in (-1, 1): curva(0.5 + s * 0.013, mv, 0.013, lambda x: -0.012 * (1 - x ** 2), 0.004, lab)
    elif b in ("aberta", "riso", "fala", "grito"):
        ru_, rv_ = {"aberta": (0.014, 0.024), "riso": (0.03, 0.024), "fala": (0.015, 0.013), "grito": (0.024, 0.04)}[b]
        boca = el(0.5, mv - (0.006 if b == "riso" else 0), ru_, rv_)
        if b == "riso": boca &= v < mv + 0.006
        pinta(boca, "#4a1a1e")
        pinta(boca & el(0.5, mv - rv_ * 0.75, ru_ * 0.6, rv_ * 0.4), "#d4707a")
        if b in ("riso", "grito"): pinta(boca & (v > mv + 0.006 - 0.008) & (v < mv + 0.006), "#f4eeea")
    a = np.repeat(np.repeat(a, 3, 0), 3, 1)
    return a

EXPR = {
    "neutro": {},
    "pisca": {"olho": "fechado"},
    "fechado": {"olho": "fechado", "boca": "sorriso"},
    "feliz": {"olho": "feliz", "boca": "riso", "rubor": True},
    "sorriso": {"boca": "sorriso", "palpebra": 0.1},
    "maroto": {"palpebra": 0.45, "boca": "gato", "olhar": 1.0, "sobrancelha": -0.3},
    "tedio": {"palpebra": 0.5, "boca": "onda", "olhar": 0.3, "sobrancelha": -0.15},
    "assustado": {"pupila": 0.5, "boca": "grito", "sobrancelha": 0.9, "sobe": 0.02, "brilho": False},
    "triste": {"sobrancelha": 1.0, "boca": "triste", "palpebra": 0.25, "lagrima": True, "olhar": -0.5},
    "fala": {"boca": "fala", "sobrancelha": 0.2},
    "surpresa": {"pupila": 0.8, "boca": "aberta", "sobe": 0.02},
    "corado": {"boca": "gato", "rubor": True, "olhar": -1.0, "palpebra": 0.2, "sobrancelha": 0.5},
    "bravo": {"sobrancelha": -1.0, "palpebra": 0.3, "boca": "triste"},
    "olha_lado": {"olhar": -1.2, "boca": "reta", "palpebra": 0.15},
}

# =============== personagens ===============
PELE = "#efc9ab"
class Boneco:
    def __init__(self, nome, garota):
        self.nome, self.garota = nome, garota
        k = 0.93 if garota else 1.0
        self.k = k
        J = {"pelve": (0, 0, 0.9), "barriga": (0, 0, 1.06), "peito": (0, 0, 1.22), "pescoco": (0, 0, 1.34),
             "quadril.L": (0.085 if not garota else 0.09, 0, 0.88), "joelho.L": (0.09, -0.01, 0.48), "tornozelo.L": (0.09, 0.02, 0.08),
             "pe.L": (0.09, -0.11, 0.035), "ombro.L": (0.16 if not garota else 0.145, 0, 1.29), "cotovelo.L": (0.22, 0.02, 1.03),
             "pulso.L": (0.25, -0.005, 0.8), "palma.L": (0.255, -0.008, 0.745)}
        dedos = {"polegar": ((0.248, -0.03, 0.775), (0.244, -0.055, 0.735)),
                 "indicador": ((0.258, -0.024, 0.725), (0.26, -0.026, 0.672)),
                 "medio": ((0.26, -0.008, 0.722), (0.262, -0.009, 0.662)),
                 "anelar": ((0.259, 0.008, 0.724), (0.261, 0.009, 0.668)),
                 "minimo": ((0.256, 0.022, 0.728), (0.257, 0.024, 0.682))}
        for d, (b, t) in dedos.items():
            J[d + "_b.L"] = b; J[d + "_t.L"] = t
        for n in list(J):
            if n.endswith(".L"): x, y, z = J[n]; J[n[:-2] + ".R"] = (-x, y, z)
        self.J = {n: Vector(p) * k for n, p in J.items()}
        R = {"pelve": (0.13, 0.095) if not garota else (0.135, 0.095), "barriga": (0.115, 0.085), "peito": (0.14, 0.095) if not garota else (0.125, 0.09),
             "pescoco": (0.042, 0.042), "quadril": (0.075, 0.075), "joelho": (0.055, 0.055), "tornozelo": (0.04, 0.04),
             "pe": (0.042, 0.05), "ombro": (0.058, 0.058), "cotovelo": (0.048, 0.048), "pulso": (0.036, 0.032), "palma": (0.034, 0.016)}
        for d in dedos: R[d + "_b"] = (0.0095, 0.0095); R[d + "_t"] = (0.0075, 0.0075)
        A = [("pelve", "barriga"), ("barriga", "peito"), ("peito", "pescoco")]
        for s in (".L", ".R"):
            A += [("pelve", "quadril" + s), ("quadril" + s, "joelho" + s), ("joelho" + s, "tornozelo" + s), ("tornozelo" + s, "pe" + s),
                  ("peito", "ombro" + s), ("ombro" + s, "cotovelo" + s), ("cotovelo" + s, "pulso" + s), ("pulso" + s, "palma" + s)]
            for d in dedos: A += [("palma" + s, d + "_b" + s), (d + "_b" + s, d + "_t" + s)]
        nomes = list(self.J)
        me = bpy.data.meshes.new(nome + "_corpo")
        me.from_pydata([self.J[n] for n in nomes], [(nomes.index(a), nomes.index(b)) for a, b in A], [])
        corpo = bpy.data.objects.new(nome + "_corpo", me); cena.collection.objects.link(corpo)
        sk = corpo.modifiers.new("skin", "SKIN"); sk.branch_smoothing = 0.4
        for i, n in enumerate(nomes):
            sv = me.skin_vertices[0].data[i]; sv.radius = tuple(r * k for r in R[n.split(".")[0]]); sv.use_root = n == "pelve"
        corpo.modifiers.new("sub", "SUBSURF").levels = 1
        bpy.context.view_layer.objects.active = corpo
        bpy.ops.object.select_all(action="DESELECT"); corpo.select_set(True)
        for mod in ("skin", "sub"): bpy.ops.object.modifier_apply(modifier=mod)
        for p in me.polygons: p.use_smooth = False
        self.corpo = corpo
        # esqueleto
        ad = bpy.data.armatures.new(nome + "_esq"); arm = bpy.data.objects.new(nome, ad); cena.collection.objects.link(arm)
        bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
        topo = self.J["pescoco"] + Vector((0, 0, 0.32 * k))
        O = [("quadris", "pelve", "barriga", None), ("coluna", "barriga", "peito", "quadris"), ("peito", "peito", "pescoco", "coluna"),
             ("cabeca", "pescoco", topo, "peito")]
        for s in (".L", ".R"):
            O += [("coxa" + s, "quadril" + s, "joelho" + s, "quadris"), ("canela" + s, "joelho" + s, "tornozelo" + s, "coxa" + s),
                  ("pe" + s, "tornozelo" + s, "pe" + s, "canela" + s), ("braco" + s, "ombro" + s, "cotovelo" + s, "peito"),
                  ("antebraco" + s, "cotovelo" + s, "pulso" + s, "braco" + s), ("mao" + s, "pulso" + s, "palma" + s, "antebraco" + s)]
            for d in dedos: O += [(d + s, d + "_b" + s, d + "_t" + s, "mao" + s)]
        self.ossos = {}
        for on, a, b, pai in O:
            eb = ad.edit_bones.new(on)
            eb.head = self.J[a] if isinstance(a, str) else a
            eb.tail = self.J[b] if isinstance(b, str) else b
            eb.roll = 0
            if pai: eb.parent = ad.edit_bones[pai]
            self.ossos[on] = (Vector(eb.head), Vector(eb.tail))
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.ops.object.select_all(action="DESELECT"); corpo.select_set(True); arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
        self.arm = arm
        for pb in arm.pose.bones: pb.rotation_mode = "XYZ"
        self.partes = [corpo]
        self._regioes()
        self._cabeca(k)
        self.roupas = {}
        self.k = k

    # ---- regiões do corpo (para pintar a roupa por cena) ----
    def _regioes(self):
        segs = [(n, h, t) for n, (h, t) in self.ossos.items() if n != "cabeca"]
        reg = []
        for p in self.corpo.data.polygons:
            c = Vector(p.center); melhor, nm = 9, ""
            for n, h, t in segs:
                d = t - h; s = max(0, min(1, (c - h).dot(d) / d.length_squared)); dist = (h + d * s - c).length
                if dist < melhor: melhor, nm = dist, n
            parte = nm.split(".")[0]
            if parte in ("polegar", "indicador", "medio", "anelar", "minimo"): parte = "mao"
            if parte in ("quadris", "coluna", "peito"): parte = "tronco"
            reg.append((parte, c))
        self.regioes = reg

    def vestir(self, roupa):
        """roupa: dict parte->material; chaves especiais: colarinho, manga_curta, cintura, meia."""
        mats = self.corpo.data.materials
        idx = []
        J = self.J
        for parte, c in self.regioes:
            nome = roupa.get(parte, "pele")
            if parte == "tronco":
                if "colarinho" in roupa and c.z > J["pescoco"].z - 0.07 and c.y < -0.02: nome = roupa["colarinho"]
                if "cintura" in roupa and c.z < J["pelve"].z + 0.04: nome = roupa["cintura"]
            if parte == "pescoco": nome = roupa.get("pescoco", "pele")
            if parte == "braco" and "manga_curta" in roupa:
                nome = roupa["manga_curta"] if c.z > (J["ombro.L"].z + J["cotovelo.L"].z) / 2 else "pele"
            if parte == "canela" and "meia" in roupa and c.z < J["joelho.L"].z - 0.06: nome = roupa["meia"]
            if parte == "antebraco" and "punho" in roupa and c.z < J["pulso.L"].z + 0.04: nome = roupa["punho"]
            if nome not in [m.name for m in mats]: mats.append(MAT[nome])
            idx.append([m.name for m in mats].index(nome))
        self.corpo.data.polygons.foreach_set("material_index", idx)
        for nome, objs in self.roupas.items():
            for o in objs: o.hide_render = nome not in roupa.get("pecas", [])

    # ---- cabeça, rosto e cabelo ----
    def _cabeca(self, k):
        g = self.garota
        self.cab_hex = "#191519"
        rx, ry, rz = 0.145 * k, 0.14 * k, 0.165 * k
        c = self.J["pescoco"] + Vector((0, -0.005, 0.135 * k))
        self.centro, self.raios = c, (rx, ry, rz)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=1, location=c)
        cab = bpy.context.object; cab.name = self.nome + "_cabeca"
        bm = bmesh.new(); bm.from_mesh(cab.data)
        for vt in bm.verts:  # rosto de boneca: frente mais plana, queixo, bochecha
            x, y, z = vt.co
            if y < 0: vt.co.y *= 0.86
            if z < 0: vt.co.x *= 1 - 0.22 * (-z) ** 1.4; vt.co.y *= 1 - 0.1 * (-z)
        uvl = bm.loops.layers.uv.verify()
        for f in bm.faces:
            us = []
            for l in f.loops:
                x, y, z = l.vert.co; us.append(math.atan2(x, -y) / TAU + 0.5)
            if max(us) - min(us) > 0.5: us = [uu + 1 if uu < 0.5 else uu for uu in us]
            for l, uu in zip(f.loops, us):
                z = max(-1, min(1, l.vert.co.z)); l[uvl].uv = (uu, (z + 1) / 2)
        bm.to_mesh(cab.data); bm.free()
        cab.scale = (rx, ry, rz)
        for p in cab.data.polygons: p.use_smooth = False  # facetado, como a referência
        m = bpy.data.materials.new(self.nome + "_rosto"); nt = m.node_tree; pr = nt.nodes.get("Principled BSDF")
        pr.inputs["Roughness"].default_value = 0.8; pr.inputs["Specular IOR Level"].default_value = 0.2
        self.tex_rosto = nt.nodes.new("ShaderNodeTexImage"); self.tex_rosto.interpolation = "Linear"
        nt.links.new(self.tex_rosto.outputs["Color"], pr.inputs["Base Color"])
        cab.data.materials.append(m)
        iris = "#9a5a1c" if g else "#3a5a9a"
        self.rostos = {n: imagem(f"{self.nome}_{n}", rosto(e, g, PELE, self.cab_hex, iris)) for n, e in EXPR.items()}
        self.tex_rosto.image = self.rostos["neutro"]
        self.no_osso(cab, "cabeca"); self.partes.append(cab)
        pele = MAT["pele"]
        for s in (-1, 1):
            o = esfera(1, c + Vector((s * rx * 0.96, 0.01, -0.01)), pele, sub=1, esc=(0.016, 0.028, 0.038)); self.no_osso(o, "cabeca")
        # cabelo: calota + mechas grossas (solidify), sem projetar sombra no rosto
        mc = bpy.data.materials.new(self.nome + "_cabelo"); nt = mc.node_tree; pr = nt.nodes.get("Principled BSDF")
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = imagem(self.nome + "_fios", fios(self.cab_hex, "#55506a" if g else "#4b4a5c"))
        t.interpolation = "Linear"
        nt.links.new(t.outputs["Color"], pr.inputs["Base Color"]); pr.inputs["Roughness"].default_value = 0.55
        pr.inputs["Specular IOR Level"].default_value = 0.25
        self.mcab = mc
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1, location=c)
        cal = bpy.context.object
        bm = bmesh.new(); bm.from_mesh(cal.data)
        fora = [vt for vt in bm.verts if (vt.co.z < 0.45 and vt.co.y < -0.3) or vt.co.z < (-0.6 if g else -0.35)]
        bmesh.ops.delete(bm, geom=fora, context="VERTS")
        uvl = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for l in f.loops: l[uvl].uv = ((math.atan2(l.vert.co.x, l.vert.co.y) / TAU + 0.5) * 6 % 1, (l.vert.co.z + 1) / 2)
        bm.to_mesh(cal.data); bm.free()
        cal.scale = (rx * 1.05, ry * 1.07, rz * 1.04); cal.data.materials.append(mc); self.no_osso(cal, "cabeca")
        cal.visible_shadow = False
        R = lambda a, b: float(rng.uniform(a, b))
        if g:  # preto, comprido passando dos ombros, franja de lado, mecha na frente de cada lado
            for camada, (raio, n) in enumerate(((1.1, 22), (1.18, 18))):
                for az in np.linspace(-112, 112, n):
                    self.mecha([(az, 62, raio - 0.06), (az + R(-4, 4), 22, raio), (az, -18, raio + 0.04)],
                               0.36 + R(0, 0.1) - camada * 0.05, 0.085, 0.02, curva=R(0.01, 0.03))
            for s in (-1, 1):
                for d in (0, 9):
                    self.mecha([(s * (128 + d), 50, 1.05), (s * (132 + d), 10, 1.16), (s * (128 + d), -30, 1.2)], 0.3, 0.07, 0.016, curva=0.02)
            for i, az in enumerate(np.linspace(146, 214, 9)):  # franja varrida para um lado
                self.mecha([(az - 6, 74, 1.03), (az + 6, 42, 1.15), (az + 16, 12 + R(-3, 3), 1.12)], 0.0, 0.075, 0.014, curva=0.015)
            self.mecha([(170, 78, 1.05), (196, 40, 1.17), (214, 5, 1.12)], 0.0, 0.09, 0.02, curva=0.02)
            esfera(1, self.ponto(214, 38, 1.18), material("presilha", "#e8c33a"), esc=(0.022, 0.006, 0.007), rot=(0, 0.6, 0))
            self.no_osso(bpy.context.object, "cabeca")
        else:  # garoto: camadas bagunçadas com pontas, franja varrida, nuca e um fio em pé
            for az in np.arange(0, 360, 22):  # coroa
                self.mecha([(az, 85, 1.0), (az + R(-6, 6), 58, 1.17), (az + R(-10, 10), 28, 1.24)], 0.0, 0.1, 0.012, curva=0.03)
            for s in (-1, 1):  # laterais
                for az in np.linspace(70, 128, 4):
                    self.mecha([(s * az, 52, 1.05), (s * (az + R(-5, 5)), 12, 1.17), (s * az, -18, 1.12)], 0.0, 0.08, 0.012, curva=0.02)
            for az in np.linspace(-55, 55, 6):  # nuca
                self.mecha([(az, 40, 1.06), (az + R(-6, 6), 0, 1.15), (az, -38, 1.08)], 0.0, 0.085, 0.014, curva=0.02)
            for az in np.linspace(140, 216, 9):  # franja
                self.mecha([(az - 8, 76, 1.03), (az + 4, 44, 1.17), (az + 14 + R(-5, 5), 8 + R(-5, 5), 1.13)], 0.0, 0.08, 0.01, curva=0.02)
            self.mecha([(10, 92, 0.98), (5, 98, 1.25), (-25, 92, 1.42)], 0.0, 0.03, 0.006)  # fio em pé

    def ponto(self, az, el, r):
        c, (rx, ry, rz) = self.centro, self.raios
        a, e = math.radians(az), math.radians(el)
        return c + Vector((rx * r * math.cos(e) * math.sin(a), ry * r * math.cos(e) * math.cos(a), rz * r * math.sin(e)))

    def mecha(self, cam, queda, w0, w1, curva=0.0):
        pts = [self.ponto(*p) for p in cam]
        if queda > 0:
            ult = pts[-1]; fora = Vector((ult.x - self.centro.x, ult.y - self.centro.y, 0)).normalized()
            for i in (1, 2, 3, 4): pts.append(ult + fora * 0.01 * i + Vector((0, 0, -queda * i / 4)))
        n = len(pts); bm = bmesh.new(); uvl = bm.loops.layers.uv.verify(); vs = []
        for i, p in enumerate(pts):
            tg = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
            fora = (p - self.centro); fora.z *= 0.3; fora.normalize()
            lado = tg.cross(fora).normalized()
            w = (w0 + (w1 - w0) * (i / (n - 1)) ** 1.3) * self.k
            meio = p + fora * curva * math.sin(math.pi * i / (n - 1)) * 0.0
            # mecha em "V" raso: meio levantado para fora dá volume
            vs.append((bm.verts.new(meio - lado * w / 2), bm.verts.new(meio + fora * curva * 0.5), bm.verts.new(meio + lado * w / 2), i / (n - 1)))
        for i in range(n - 1):
            a0, m0, b0, t0 = vs[i]; a1, m1, b1, t1 = vs[i + 1]
            for (p0, q0, p1, q1, u0, u1) in ((a0, m0, a1, m1, 0, 0.5), (m0, b0, m1, b1, 0.5, 1)):
                f = bm.faces.new((p0, q0, q1, p1))
                for l, uv in zip(f.loops, ((u0, 1 - t0), (u1, 1 - t0), (u1, 1 - t1), (u0, 1 - t1))): l[uvl].uv = uv
        me = bpy.data.meshes.new("mecha"); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new("mecha", me); cena.collection.objects.link(o); me.materials.append(self.mcab)
        sol = o.modifiers.new("vol", "SOLIDIFY"); sol.thickness = 0.008; sol.offset = 0
        o.visible_shadow = False
        self.no_osso(o, "cabeca")

    def no_osso(self, o, osso):
        bpy.context.view_layer.update()
        pb = self.arm.pose.bones[osso]
        o.parent = self.arm; o.parent_type = "BONE"; o.parent_bone = osso
        o.matrix_parent_inverse = (self.arm.matrix_world @ pb.matrix @ Matrix.Translation((0, pb.bone.length, 0))).inverted()

    def peca(self, grupo, objs):
        self.roupas.setdefault(grupo, []).extend(objs)

    # ---- pose e lugar ----
    def pose(self, rot):
        for pb in self.arm.pose.bones:
            pb.rotation_euler = rot.get(pb.name, (0, 0, 0))

    def por(self, pos, rumo_graus):
        self.arm.location = pos; self.arm.rotation_euler = (0, 0, math.radians(rumo_graus))

    def cabeca_mundo(self):
        bpy.context.view_layer.update()
        return self.arm.matrix_world @ (self.arm.pose.bones["cabeca"].matrix @ Vector((0, 0.13 * self.k, 0)))

    def esconder(self):
        self.arm.location = (0, 0, -500)

# =============== materiais de roupa ===============
MAT = {
    "pele": material("pele", PELE, rugosidade=0.75),
    "moletom": material("moletom", img=imagem("moletom", ruido("#1c1c20", 0.05, 16, 16)), rugosidade=0.95),
    "punho_preto": material("punho_preto", "#111114", rugosidade=0.95),
    "jeans": material("jeans", img=imagem("jeans", ruido("#34405a", 0.08, 16, 16)), rugosidade=0.9),
    "tenis": material("tenis", "#e8e4dc"),
    "blazer": material("blazer", img=imagem("blazer", ruido("#1f2a44", 0.05, 16, 16)), rugosidade=0.85),
    "camisa": material("camisa", "#f2f0ea", rugosidade=0.8),
    "calca_cinza": material("calca_cinza", img=imagem("calca_cinza", ruido("#4a4c52", 0.05, 16, 16)), rugosidade=0.85),
    "sapato": material("sapato", "#2b1d16", rugosidade=0.4),
    "cardigan": material("cardigan", img=imagem("cardigan", ruido("#c2a582", 0.07, 16, 16)), rugosidade=0.95),
    "meia": material("meia", "#1d2236", rugosidade=0.9),
    "xadrez": material("xadrez", img=imagem("xadrez", xadrez()), escala=(3, 2), rugosidade=0.9),
    "jardineira": material("jardineira", img=imagem("jardineira", ruido("#6f8a64", 0.07, 16, 16)), rugosidade=0.9),
    "camiseta": material("camiseta", "#f4f1ea", rugosidade=0.85),
    "gravata": material("gravata", "#a3252c", rugosidade=0.6),
    "azul": material("azul", "#2f6fd6", rugosidade=0.35),
    "moletom_roxo": material("moletom_roxo", img=imagem("moletom_roxo", ruido("#4e3348", 0.06, 16, 16)), rugosidade=0.95),
    "legging": material("legging", "#1e1c22", rugosidade=0.8),
    "branco": material("branco", "#e6e6ea", rugosidade=0.4),
}
ROUPA = {
    "moletom": {"tronco": "moletom", "braco": "moletom", "antebraco": "moletom", "punho": "punho_preto", "coxa": "jeans",
                "canela": "jeans", "pe": "tenis", "pecas": ["capuz", "fone"]},
    "uniforme_m": {"tronco": "blazer", "braco": "blazer", "antebraco": "blazer", "colarinho": "camisa", "coxa": "calca_cinza",
                   "canela": "calca_cinza", "pe": "sapato", "pecas": ["gravata", "gola", "fone"]},
    "uniforme_f": {"tronco": "cardigan", "braco": "cardigan", "antebraco": "cardigan", "colarinho": "camisa", "cintura": "xadrez",
                   "coxa": "pele", "canela": "pele", "meia": "meia", "pe": "sapato", "pecas": ["saia", "laco", "gola"]},
    "moletom_f": {"tronco": "moletom_roxo", "braco": "moletom_roxo", "antebraco": "moletom_roxo", "coxa": "legging", "canela": "legging",
                  "pe": "tenis", "pecas": ["capuz_roxo", "fone_branco"]},
    "casual_f": {"tronco": "camiseta", "manga_curta": "camiseta", "antebraco": "pele", "cintura": "jardineira",
                 "coxa": "jardineira", "canela": "jardineira", "pe": "tenis", "pecas": ["peito_jardineira"]},
}

garoto, garota = Boneco("garoto", False), Boneco("garota", True)
for b in (garoto, garota):
    J, k = b.J, b.k
    pz = J["pescoco"].z
    bpy.ops.mesh.primitive_torus_add(major_segments=10, minor_segments=5, major_radius=0.1 * k, minor_radius=0.03 * k, location=(0, 0.05 * k, pz - 0.03), rotation=(0.4, 0, 0))
    o = bpy.context.object; o.data.materials.append(MAT["moletom"]); b.no_osso(o, "peito"); b.peca("capuz", [o])
    bpy.ops.mesh.primitive_torus_add(major_segments=12, minor_segments=4, major_radius=0.078 * k, minor_radius=0.008, location=(0, 0.03, pz + 0.02), rotation=(0.55, 0, 0))
    fone = [bpy.context.object]; fone[0].data.materials.append(MAT["azul"])
    for s in (-1, 1): fone.append(cilindro(0.032 * k, 0.028, (s * 0.078 * k, -0.025, pz - 0.005), MAT["azul"], lados=10, rot=(0, math.pi / 2, 0)))
    for o in fone: b.no_osso(o, "peito")
    b.peca("fone", fone)
    fb = []
    bpy.ops.mesh.primitive_torus_add(major_segments=12, minor_segments=4, major_radius=0.078 * k, minor_radius=0.009, location=(0, 0.03, pz + 0.02), rotation=(0.55, 0, 0))
    fb.append(bpy.context.object); fb[0].data.materials.append(MAT["branco"])
    for s_ in (-1, 1): fb.append(cilindro(0.034 * k, 0.03, (s_ * 0.08 * k, -0.025, pz - 0.005), MAT["branco"], lados=10, rot=(0, math.pi / 2, 0)))
    for o in fb: b.no_osso(o, "peito")
    b.peca("fone_branco", fb)
    bpy.ops.mesh.primitive_torus_add(major_segments=10, minor_segments=5, major_radius=0.1 * k, minor_radius=0.03 * k, location=(0, 0.05 * k, pz - 0.03), rotation=(0.4, 0, 0))
    o = bpy.context.object; o.data.materials.append(MAT["moletom_roxo"]); b.no_osso(o, "peito"); b.peca("capuz_roxo", [o])
    gola = []
    for s in (-1, 1):
        gola.append(caixa((0.05 * k, 0.012, 0.035 * k), (s * 0.03 * k, -0.07 * k, pz - 0.035), MAT["camisa"], rot=(0.3, 0, s * 0.5)))
    for o in gola: b.no_osso(o, "peito")
    b.peca("gola", gola)
    gr = caixa((0.03, 0.012, 0.17), (0, -0.098, J["peito"].z - 0.02), MAT["gravata"], rot=(0.12, 0, 0)); b.no_osso(gr, "peito"); b.peca("gravata", [gr])
    laco = []
    for s in (-1, 1): laco.append(caixa((0.035, 0.012, 0.022), (s * 0.02, -0.088 * k, pz - 0.05), MAT["gravata"], rot=(0.2, s * 0.4, 0)))
    for o in laco: b.no_osso(o, "peito")
    b.peca("laco", laco)
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.24 * k, radius2=0.14 * k, depth=0.27 * k, location=(0, 0.005, J["pelve"].z - 0.09))
    saia = bpy.context.object; saia.data.materials.append(MAT["xadrez"]); b.no_osso(saia, "quadris"); b.peca("saia", [saia])
    jd = [caixa((0.17 * k, 0.03, 0.16 * k), (0, -0.085 * k, J["barriga"].z + 0.04), MAT["jardineira"])]
    for s in (-1, 1): jd.append(caixa((0.025, 0.2 * k, 0.012), (s * 0.06 * k, 0.0, J["peito"].z + 0.075), MAT["jardineira"], rot=(0.0, 0, 0)))
    for o in jd: b.no_osso(o, "peito")
    b.peca("peito_jardineira", jd)

celular = caixa((0.05, 0.01, 0.1), (0, 0, 0), material("cel", "#141414"))
caixa((0.044, 0.002, 0.09), (0, -0.006, 0), material("cel_tela", "#a9cbff", emissao=2.5)).parent = celular
garoto.no_osso(celular, "mao.R")
celular.location = (0.0, 0.0, 0.0)

# =============== lugares (cada um longe do outro em X) ===============
LUGAR = {"rua": 0, "corredor": 300, "beco": 600, "escola": 900, "tvs": 1200, "agua": 1500,
         "quarto": 1800, "estacao": 2100, "ponto": 2400, "terraco": 2700, "praia": 3000}

def rua(X):
    m_asf, m_gr = material("asf", img=imagem("asf", asfalto()), escala=(3, 40)), material("gr", img=imagem("gr", grama()), escala=(20, 60))
    m_calc = material("calc", img=imagem("calc", ruido("#a8a398", 0.12, 16, 16)), escala=(2, 40))
    plano((7, 160), (X, -20, 0.0), m_asf)
    for s in (-1, 1):
        plano((40, 160), (X + s * 24.5, -20, -0.01), m_gr); caixa((1.6, 160, 0.14), (X + s * 4.3, -20, 0.07), m_calc)
    faixa = material("faixa", "#d6c06a")
    for y in range(-90, 50, 5): caixa((0.12, 2, 0.01), (X, y, 0.005), faixa)
    tel = [material(f"telha{i}", img=imagem(f"telha{i}", ruido(c, 0.2, 16, 16))) for i, c in enumerate(("#6b3b33", "#3d4651", "#5a4a3d"))]
    jan = material("jan", "#2a2f36", rugosidade=0.2); cx = material("cx", "#ece8de")
    for s in (-1, 1):
        for i, y in enumerate(range(25, -90, -15)):
            cx_ = X + s * 13
            par = material(f"par{s}{i}", img=imagem(f"par{s}{i}", tabua(("#d8d0bc", "#c7cfc6", "#e0d6b4", "#bfb6a6")[i % 4])), escala=(3, 3))
            caixa((8, 7, 5.4), (cx_, y, 2.7), par)
            forma = bmesh.new()
            v = [forma.verts.new(p) for p in [(-4.4, -3.8, 0), (4.4, -3.8, 0), (0, -3.8, 2.6), (-4.4, 3.8, 0), (4.4, 3.8, 0), (0, 3.8, 2.6)]]
            for f in [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]: forma.faces.new([v[j] for j in f])
            bmesh.ops.recalc_face_normals(forma, faces=forma.faces)
            me = bpy.data.meshes.new("telhado"); forma.to_mesh(me); forma.free()
            t = bpy.data.objects.new("telhado", me); cena.collection.objects.link(t); t.location = (cx_, y, 5.4)
            t.rotation_euler = (0, 0, math.pi / 2); me.materials.append(tel[i % 3])
            uvl = me.uv_layers.new()
            for jz in (1.4, 3.9):
                for jy in (-2, 2):
                    caixa((0.1, 1.2, 1.3), (cx_ - s * 4.02, y + jy, jz), jan); caixa((0.12, 1.4, 0.1), (cx_ - s * 4.04, y + jy, jz - 0.7), cx)
            caixa((0.12, 1.1, 2.1), (cx_ - s * 4.02, y, 1.05), material("porta", "#5a3c2a"))
            caixa((2.5, 7, 0.25), (cx_ - s * 5.25, y, 0.12), cx)  # varanda
            for py in (-3.3, 3.3): caixa((0.12, 0.12, 2.6), (cx_ - s * 6.3, y + py, 1.3), cx)
            caixa((2.6, 7.2, 0.12), (cx_ - s * 5.25, y, 2.65), cx)
            for py in np.arange(-3.4, 3.5, 0.45): caixa((0.06, 0.06, 0.9), (X + s * 6.2, y + py, 0.45), cx)
            caixa((0.05, 7, 0.07), (X + s * 6.2, y, 0.8), cx)
    tronco = material("tronco", "#4a3a2e")
    fol = [material("fol1", img=imagem("fol1", folhas("#5b7a3c"))), material("fol2", img=imagem("fol2", folhas("#3f5a35"))),
           material("fol3", img=imagem("fol3", folhas("#a8723a")))]
    for i, y in enumerate(range(20, -90, -11)):
        for s in (-1, 1):
            x = X + s * (7.4 + rng.random()); yy = y + rng.uniform(-3, 3)
            cilindro(0.22, 4.5, (x, yy, 2.25), tronco, lados=6)
            for j in range(4):
                esfera(1.4 + rng.random() * 0.6, (x + rng.uniform(-1, 1), yy + rng.uniform(-1, 1), 4.6 + rng.uniform(-0.4, 1.4)),
                       fol[(i + j + (s > 0)) % 3], sub=1, rot=tuple(rng.random(3) * 3))
    poste, fio = material("poste", "#5b4a3a"), material("fio", "#151515")
    topos = []
    for y in range(22, -95, -16):
        caixa((0.25, 0.25, 9), (X + 4.6, y, 4.5), poste); caixa((2.2, 0.15, 0.15), (X + 4.6, y, 8.5), poste); topos.append(y)
    for dx in (-0.9, 0, 0.9):
        for a, b_ in zip(topos[:-1], topos[1:]):
            for i in range(8):
                y0, y1 = a + (b_ - a) * i / 8, a + (b_ - a) * (i + 1) / 8
                z0 = 8.5 - math.sin(math.pi * i / 8) * 0.7; z1 = 8.5 - math.sin(math.pi * (i + 1) / 8) * 0.7
                o = cilindro(0.012, abs(y1 - y0) * 1.01, (X + 4.6 + dx, (y0 + y1) / 2, (z0 + z1) / 2), fio, lados=4, rot=(math.pi / 2 + math.atan2(z1 - z0, abs(y1 - y0)), 0, 0))
    luz("SUN", (X, 0, 10), 2.2, "#f3e6cf", alcance=999, rot=(math.radians(55), 0, math.radians(-35)), angle=math.radians(12))

def corredor(X):
    par = material("amarelo", img=imagem("amarelo", papel_amarelo()), escala=(10, 2), rugosidade=0.9)
    plano((8, 60), (X, 0, 0), material("carpete", img=imagem("carpete", carpete()), escala=(8, 60)))
    plano((8, 60), (X, 0, 2.8), material("forro", "#d8d0a8"), rot=(math.pi, 0, 0))
    painel = material("painel", "#fff6d6", emissao=4.0)
    for s in (-1, 1): caixa((0.1, 60, 2.8), (X + s * 1.6, 0, 1.4), par)
    for s in (-1, 1):
        for y in range(-20, 25, 9):
            caixa((0.2, 1.6, 2.4), (X + s * 1.6, y, 1.2), material("vao", "#2a2414"))  # aberturas escuras
    for y in range(-26, 28, 4):
        caixa((0.6, 1.2, 0.02), (X, y, 2.79), painel)
        luz("AREA", (X, y, 2.7), 35, "#fff2c4", alcance=12, rot=(0, 0, 0), size=1.0)
    caixa((3.2, 0.1, 2.8), (X, 28, 1.4), par)

def beco(X):
    tij = material("tij", img=imagem("tij", tijolo()), escala=(10, 4))
    tij2 = material("tij2", img=imagem("tij2", tijolo(base="#5a5a5e")), escala=(10, 4))
    chao = material("chao_molhado", img=imagem("chao_m", asfalto("#2c2c30")), escala=(6, 20), rugosidade=0.18)
    plano((6, 40), (X, 0, 0), chao)
    caixa((0.4, 40, 12), (X - 3, 0, 6), tij); caixa((0.4, 40, 12), (X + 3, 0, 6), tij2)
    poca = material("poca", "#0d0f14", rugosidade=0.02)
    for px, py, sx, sy in [(-0.6, -2, 1.6, 2.4), (1.0, 3, 1.2, 1.8), (-1.2, 6, 1.0, 1.4)]: plano((sx, sy), (X + px, py, 0.003), poca)
    janl = material("janl", "#ffcf7a", emissao=3.0); jane = material("jane", "#1a1c22")
    for s in (-1, 1):
        for y in range(-14, 16, 4):
            for z in (3.5, 6.5, 9.5): caixa((0.05, 1.0, 1.4), (X + s * 2.78, y, z), janl if rng.random() < 0.25 else jane)
    poste = material("poste_b", "#2a2a2a")
    caixa((0.15, 0.15, 6), (X + 2.3, 0, 3), poste); caixa((1.0, 0.12, 0.12), (X + 1.9, 0, 6), poste)
    caixa((0.45, 0.3, 0.12), (X + 1.45, 0, 5.92), material("lampada", "#fff1cc", emissao=12))
    luz("SPOT", (X + 1.45, 0, 5.8), 900, "#ffe2a8", alcance=30, rot=(0, 0, 0), spot_size=math.radians(55), spot_blend=0.5, shadow_soft_size=0.2)
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=2.9, radius2=0.25, depth=5.8, location=(X + 1.45, 0, 2.9))
    global FEIXE
    feixe = FEIXE = bpy.context.object; feixe.data.materials.append(material("feixe", "#ffe7b5", emissao=0.25, alfa=0.025))
    caixa((1.6, 0.9, 1.1), (X - 2.2, 4, 0.55), material("cacamba", "#2f4a3a", rugosidade=0.5))
    for i in range(3): caixa((0.02, 40, 0.02), (X, 0, 8 + i * 0.5), material("fio_b", "#0a0a0a"))
    luz("POINT", (X - 1, -10, 4), 120, "#5a78c8", alcance=25, shadow_soft_size=1)

def escola(X):
    plano((4, 50), (X, 0, 0), material("piso_escola", img=imagem("piso_escola", ladrilho()), escala=(4, 50), rugosidade=0.25))
    plano((4, 50), (X, 0, 3.0), material("forro_e", "#e6e2d8"), rot=(math.pi, 0, 0))
    parede = material("parede_e", "#d9d3c4", rugosidade=0.9); barra = material("barra_e", "#7a8a6e")
    caixa((0.1, 50, 3.0), (X - 2, 0, 1.5), parede); caixa((0.12, 50, 1.0), (X - 1.98, 0, 0.5), barra)
    arm = material("armario", img=imagem("armario", armario()))
    for y in np.arange(-22, 22, 0.45): caixa((0.45, 0.43, 1.8), (X - 1.75, y, 0.9), arm)
    # lado das janelas: parede baixa + vidros claros + pilares
    caixa((0.1, 50, 1.0), (X + 2, 0, 0.5), parede); caixa((0.1, 50, 0.5), (X + 2, 0, 2.75), parede)
    vidro = material("vidro", "#dfeaf2", emissao=2.2)
    for y in range(-24, 25, 3):
        caixa((0.05, 2.6, 1.5), (X + 2.05, y + 1.5, 1.75), vidro); caixa((0.14, 0.2, 3.0), (X + 2, y, 1.5), parede)
    for y in range(-22, 23, 6):
        luz("AREA", (X + 1.7, y, 1.8), 120, "#eaf2ff", alcance=14, rot=(0, -math.pi / 2, 0), size=2.5)
        caixa((0.4, 1.2, 0.04), (X, y, 2.98), material("lamp_e", "#ffffff", emissao=3))
    caixa((0.04, 1.6, 1.0), (X - 1.95, 10, 2.3), material("mural", img=imagem("mural", ruido("#a87a4a", 0.4, 16, 12))))

def tvs(X):
    plano((30, 30), (X, 0, 0), material("chao_tv", "#121214", rugosidade=0.25))
    carc = material("carcaca", "#3a3833", rugosidade=0.6)
    faces = list(garoto.rostos.values())[:6] + list(garota.rostos.values())[:6]
    telas = []
    for i, img in enumerate(faces):  # recorte do rosto como "transmissão"
        px = np.array(img.pixels[:]).reshape(576, 576, 4)[::-1][100:430, 200:376, :3]
        crop = imagem(f"tv{i}", px)
        telas.append(material(f"tela{i}", img=crop, emissao=0.8))
    raio = 4.5
    for row in range(7):
        for col in range(-9, 10):
            a = col * 0.13
            x, y, z = X + 0.3 + raio * math.sin(a), 0.6 + raio * math.cos(a), 0.45 + row * 0.62
            tam = 0.55 + 0.08 * rng.random()
            caixa((tam, 0.45, tam * 0.82), (x, y, z), carc, rot=(0, 0, -a))
            m = telas[int(rng.integers(0, len(telas)))]
            caixa((tam * 0.8, 0.02, tam * 0.62), (x - 0.24 * math.sin(a), y - 0.24 * math.cos(a), z), m, rot=(0, 0, -a))
    luz("AREA", (X + 0.3, 3.6, 2.0), 260, "#ffd2a8", alcance=20, rot=(math.radians(-90), 0, 0), size=5)

def agua(X):
    sup = material("superficie", img=imagem("superficie", ruido("#9fd6e2", 0.5, 32, 32)), emissao=0.9, escala=(4, 4))
    plano((60, 60), (X, 0, 6), sup, rot=(math.pi, 0, 0))
    raio_m = material("raio", "#d9f6ff", emissao=1.5, alfa=0.06)
    for i in range(7):
        plano((0.6, 14), (X + rng.uniform(-4, 4), rng.uniform(-2, 6), 0), raio_m, rot=(math.pi / 2, rng.uniform(-0.25, 0.25), rng.uniform(-0.3, 0.3)))
    luz("SUN", (X, 0, 10), 3.0, "#a9e6ff", alcance=999, rot=(0.2, 0, 0))
    global BOLHAS
    bm = material("bolha", "#e9fbff", emissao=0.8, alfa=0.45)
    BOLHAS = [(esfera(0.015 + 0.03 * rng.random(), (X, 0, 0), bm, sub=1), rng.uniform(-1.5, 1.5), rng.uniform(-1, 1), rng.uniform(-3, 3), rng.uniform(0.6, 1.4)) for _ in range(60)]

def quarto(X):  # quarto à noite: janela grande da cidade, cama, mesa com abajur, pôster, planta, luzinhas
    piso = material("piso_q", img=imagem("piso_q", ruido("#7a4b2c", 0.18, 32, 32)), escala=(5, 5))
    par = material("par_q", img=imagem("par_q", ruido("#5d6b78", 0.05, 16, 16)), escala=(6, 4), rugosidade=0.9)
    plano((4.4, 4), (X, 0, 0), piso); plano((4.4, 4), (X, 0, 2.7), material("teto_q", "#4a4a52"), rot=(math.pi, 0, 0))
    caixa((0.05, 4, 2.7), (X - 2.2, 0, 1.35), par); caixa((0.05, 4, 2.7), (X + 2.2, 0, 1.35), par)
    for tam, pos in [((4.4, 0.05, 0.8), (0, 2, 0.4)), ((4.4, 0.05, 0.5), (0, 2, 2.45)), ((1.0, 0.05, 1.4), (-1.7, 2, 1.5)), ((1.0, 0.05, 1.4), (1.7, 2, 1.5))]:
        caixa(tam, (X + pos[0], pos[1], pos[2]), par)
    cid = np.zeros((96, 192, 3), np.float32)
    for y in range(96): cid[y] = cor("#0b1530") * (0.5 + 1.0 * y / 96)
    x = 0
    while x < 192:
        bw, bh = int(rng.integers(8, 20)), int(rng.integers(20, 70))
        cid[96 - bh:, x:x + bw] = cor("#090c15")
        for wy in range(96 - bh + 3, 94, 4):
            for wx in range(x + 1, min(x + bw - 1, 192), 3):
                if rng.random() < 0.35: cid[wy:wy + 2, wx] = cor("#f2c46b") * (0.7 + 0.5 * rng.random())
        x += bw + 1
    plano((2.6, 1.4), (X, 2.3, 1.5), material("cidade_q", img=imagem("cidade_q", cid[::-1]), emissao=1.4), rot=(math.pi / 2, 0, 0))
    cx = material("cx_q", "#d9d4c7")
    for tam, pos in [((2.5, 0.08, 0.06), (0, 1.98, 0.8)), ((2.5, 0.08, 0.06), (0, 1.98, 2.2)), ((0.06, 0.08, 1.4), (0, 1.98, 1.5))]:
        caixa(tam, (X + pos[0], pos[1], pos[2]), cx)
    mad = material("mad_q", img=imagem("mad_q", ruido("#5a3a24", 0.12, 16, 16)))
    caixa((1.0, 2.0, 0.35), (X - 1.6, 0.6, 0.18), mad)
    caixa((0.95, 1.95, 0.2), (X - 1.6, 0.6, 0.45), material("lencol_q", img=imagem("lencol_q", xadrez(base="#3e4a6b", l1="#2f3a55", l2="#55618a")), escala=(2, 3)))
    caixa((0.6, 0.35, 0.12), (X - 1.6, 1.4, 0.6), material("trav_q", "#d8d2c4"))
    caixa((1.1, 0.6, 0.05), (X + 1.5, 1.6, 0.75), mad)
    for sx in (-0.5, 0.5): caixa((0.05, 0.55, 0.75), (X + 1.5 + sx, 1.6, 0.375), mad)
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.13, radius2=0.07, depth=0.16, location=(X + 1.85, 1.7, 1.08))
    bpy.context.object.data.materials.append(material("abajur_q", "#f0c88a", emissao=4))
    cilindro(0.012, 0.3, (X + 1.85, 1.7, 0.92), material("haste_q", "#2b2b2b"), lados=6)
    caixa((0.02, 0.5, 0.7), (X - 2.18, -0.6, 1.6), material("poster_q", img=imagem("poster_q", ruido("#6a2f4a", 0.4, 16, 24))))
    cilindro(0.12, 0.25, (X + 1.9, -1.5, 0.125), material("vaso_q", "#8a4a32"))
    for i in range(5): esfera(0.14, (X + 1.9 + R0(), -1.5 + R0(), 0.4 + i * 0.08), material("planta_q", img=imagem("planta_q", folhas("#3f6a35"))), sub=1)
    lz = material("luzinha", "#ffd27a", emissao=8)
    for i in range(24): esfera(0.018, (X - 2.15 + i * 0.18, 1.96, 2.45 - 0.06 * math.sin(i * 0.9) ** 2), lz, sub=1)
    luz("POINT", (X + 1.85, 1.65, 1.0), 90, "#ffb466", alcance=10, shadow_soft_size=0.2)
    luz("AREA", (X, 1.7, 1.5), 90, "#7f9cff", alcance=10, rot=(math.radians(-90), 0, 0), size=2.4)
    luz("POINT", (X - 0.5, -1.2, 2.2), 25, "#c9b7a0", alcance=10, shadow_soft_size=0.8)

def R0(): return float(rng.uniform(-0.12, 0.12))

def estacao(X):  # plataforma de trem: faixa amarela, trem parado, colunas, luz fria
    conc = material("conc_e", img=imagem("conc_e", ruido("#8e8c88", 0.1, 32, 32)), escala=(6, 30))
    plano((6, 50), (X - 1, 0, 0), conc)
    caixa((0.4, 50, 0.01), (X + 1.8, 0, 0.005), material("faixa_e", "#e2c23a"))
    caixa((3, 50, 1.2), (X + 3.5, 0, -0.6), material("vala", "#2a2826"))
    trem = material("trem", img=imagem("trem", ruido("#c9ccd0", 0.06, 16, 16)), rugosidade=0.35)
    caixa((2.6, 40, 3.0), (X + 3.5, 0, 1.4), trem)
    caixa((0.05, 40, 0.18), (X + 2.19, 0, 1.0), material("listra_t", "#2d6a4a"))
    jan_t = material("jan_t", "#cfe2ea", emissao=1.6)
    for y in np.arange(-18, 18, 2.5): caixa((0.05, 1.6, 0.8), (X + 2.18, y, 2.0), jan_t)
    for y in np.arange(-17, 18, 7.5): caixa((0.06, 1.3, 2.1), (X + 2.17, y, 1.05), material("porta_t", "#8e959c"))
    for y in np.arange(-20, 21, 5):
        caixa((0.4, 0.4, 3.6), (X - 0.6, y, 1.8), material("coluna", "#b9b6ae"))
        caixa((0.3, 1.4, 0.05), (X + 0.6, y, 3.45), material("lamp_est", "#f2f7ff", emissao=5))
        luz("AREA", (X + 0.6, y, 3.35), 90, "#e6f0ff", alcance=14, size=1.4)
    plano((7, 50), (X + 0.5, 0, 3.6), material("teto_est", "#3a3c40"), rot=(math.pi, 0, 0))
    caixa((0.05, 1.6, 0.5), (X - 0.38, 2.5, 2.4), material("placa", "#1f4f8a", emissao=0.4))
    caixa((1.6, 0.45, 0.06), (X - 2.2, 2.8, 0.45), material("banco", "#6a4a32"))
    caixa((0.05, 50, 3.6), (X - 3.9, 0, 1.8), material("par_est", img=imagem("par_est", ladrilho(a1="#d6d2c4", a2="#c4c0b2")), escala=(40, 3)))

def ponto(X):  # ponto de ônibus na chuva à noite
    chao = material("chao_p", img=imagem("chao_p", asfalto("#2a2a2e")), escala=(6, 30), rugosidade=0.15)
    plano((14, 40), (X, 0, 0), chao)
    caixa((3.5, 40, 0.15), (X - 3.5, 0, 0.075), material("calc_p", img=imagem("calc_p", ruido("#6a6864", 0.1, 16, 16)), escala=(3, 30), rugosidade=0.3))
    vidro = material("vidro_p", "#a8c4d6", rugosidade=0.05, alfa=0.25)
    met = material("met_p", "#3a3e44", rugosidade=0.4)
    for y in (-1.4, 1.4): caixa((0.06, 0.06, 2.5), (X - 4.6, y, 1.35), met); caixa((0.06, 0.06, 2.5), (X - 3.0, y, 1.35), met)
    caixa((1.9, 3.2, 0.08), (X - 3.8, 0, 2.62), met)
    caixa((0.03, 2.8, 2.0), (X - 4.6, 0, 1.3), vidro)
    for y in (-1.4, 1.4): caixa((1.5, 0.03, 2.0), (X - 3.8, y, 1.3), vidro)
    caixa((0.5, 2.2, 0.06), (X - 4.2, 0, 0.6), met)
    caixa((0.04, 0.9, 1.6), (X - 4.55, 0.6, 1.3), material("cartaz_p", img=imagem("cartaz_p", ruido("#d97a4a", 0.5, 12, 18)), emissao=1.2))
    caixa((0.12, 0.12, 5.5), (X - 2.2, -3, 2.75), met); caixa((0.6, 0.25, 0.1), (X - 1.9, -3, 5.45), material("lamp_p", "#ffe8b8", emissao=10))
    luz("SPOT", (X - 1.9, -3, 5.3), 600, "#ffe0a0", alcance=20, spot_size=math.radians(70), spot_blend=0.6, shadow_soft_size=0.3)
    luz("POINT", (X - 3.8, 0, 2.4), 40, "#cfe2ff", alcance=8, shadow_soft_size=0.4)
    janl = material("janl_p", "#ffcf7a", emissao=2.5); jane = material("jane_p", "#15171c")
    for y in range(-18, 19, 3):
        caixa((0.4, 3, 12), (X - 6.5, y, 6), material("predio_p", img=imagem("predio_p", tijolo(base="#4a3a36")), escala=(2, 6)))
        for z in (3, 5.5, 8): caixa((0.05, 1.0, 1.2), (X - 6.28, y, z), janl if rng.random() < 0.3 else jane)
    global CHUVA
    gota = material("gota", "#bcd6ff", emissao=0.6, alfa=0.35)
    CHUVA = [(caixa((0.006, 0.006, 0.35), (X, 0, 0), gota), rng.uniform(-6, 2), rng.uniform(-6, 6), rng.uniform(0, 6)) for _ in range(140)]

def terraco(X):  # telhado ao pôr do sol: mureta, caixa d'água, luzinhas, cidade embaixo
    plano((10, 10), (X, 0, 0), material("conc_t", img=imagem("conc_t", ruido("#9a948c", 0.12, 32, 32)), escala=(5, 5)))
    mur = material("mur_t", "#b4ada2")
    caixa((10, 0.25, 1.1), (X, -4, 0.55), mur); caixa((0.25, 10, 1.1), (X - 5, 0, 0.55), mur); caixa((0.25, 10, 1.1), (X + 5, 0, 0.55), mur)
    cilindro(1.0, 1.6, (X + 3, 3, 2.4), material("caixa_t", "#5a7a8a"), lados=12)
    for sx in (-0.6, 0.6):
        for sy in (-0.6, 0.6): caixa((0.1, 0.1, 1.6), (X + 3 + sx, 3 + sy, 0.8), material("pe_t", "#4a4a4a"))
    caixa((1.2, 1.2, 2.4), (X - 3.6, 3.6, 1.2), mur); caixa((0.05, 0.8, 2.0), (X - 3.0, 3.6, 1.0), material("porta_tt", "#5a4a3a"))
    lz = material("luzinha_t", "#ffd27a", emissao=8)
    for i in range(30):
        tt = i / 29; x = X - 4.6 + tt * 9.2; z = 2.4 - math.sin(tt * math.pi) * 0.6
        esfera(0.025, (x, 2.0, z), lz, sub=1)
    janl = material("janl_t", "#ffcf7a", emissao=2.2); pred = material("pred_t", "#3a3a48")
    for i in range(60):
        x = X + rng.uniform(-40, 40); y = rng.uniform(-60, -12); h = rng.uniform(4, 30)
        caixa((rng.uniform(3, 8), rng.uniform(3, 8), h), (x, y, h / 2 - 25), pred)
        for _ in range(4): caixa((0.8, 0.05, 0.8), (x + rng.uniform(-1.5, 1.5), y + 1.6, rng.uniform(-24, h - 26)), janl)
    luz("SUN", (X, 0, 10), 2.4, "#ff9a5a", alcance=999, rot=(math.radians(80), 0, math.radians(180)), angle=math.radians(4))
    luz("POINT", (X, 2.0, 2.2), 30, "#ffd27a", alcance=8, shadow_soft_size=1)

def praia(X):  # praia de noite: areia, mar com lua, píer, fogueira, coqueiros
    plano((40, 40), (X, 0, 0), material("areia", img=imagem("areia", ruido("#b8a07a", 0.16, 32, 32)), escala=(10, 10)))
    plano((200, 100), (X, -62, -0.05), material("mar", img=imagem("mar", ruido("#10213a", 0.1, 32, 32)), escala=(30, 15), rugosidade=0.08))
    esfera(3, (X + 18, -90, 22), material("lua", "#f2efe0", emissao=6), sub=2)
    mad = material("mad_pi", img=imagem("mad_pi", tabua("#6a5440")), escala=(1, 6))
    caixa((2, 20, 0.15), (X + 6, -18, 0.6), mad)
    for y in np.arange(-27, -8, 3):
        for sx in (-0.9, 0.9): cilindro(0.1, 1.6, (X + 6 + sx, y, -0.1), mad, lados=6)
    for i in range(6): caixa((0.1, 0.9, 0.12), (X - 0.6 + math.cos(i) * 0.3, 1.6 + math.sin(i) * 0.3, 0.08), mad, rot=(0, 0, i))
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.25, depth=0.6, location=(X - 0.6, 1.6, 0.35))
    bpy.context.object.data.materials.append(material("fogo", "#ffa040", emissao=12))
    global FOGO
    FOGO = luz("POINT", (X - 0.6, 1.6, 0.6), 160, "#ff8a3a", alcance=15, shadow_soft_size=0.3)
    tronco = material("tronco_c", img=imagem("tronco_c", ruido("#6a5038", 0.2, 8, 32)))
    folha = material("folha_c", img=imagem("folha_c", folhas("#2f4a2a")))
    for px, py in [(-5, 4), (-7, -2), (5, 6), (8, 1)]:
        base = Vector((X + px, py, 0)); topo = base
        for i in range(6):
            nxt = topo + Vector((0.18, 0, 0.9)); cilindro(0.16 - i * 0.015, 0.95, (topo + nxt) / 2, tronco, lados=6, rot=(0, math.atan2(0.18, 0.9), 0)); topo = nxt
        for j in range(7):
            a = j / 7 * TAU
            plano((0.5, 2.6), topo + Vector((math.cos(a) * 1.2, math.sin(a) * 1.2, -0.3)), folha, rot=(0.5, 0, a - math.pi / 2))
    luz("SUN", (X, 0, 10), 0.35, "#8fa8ff", alcance=999, rot=(math.radians(60), 0, math.radians(20)))

rua(LUGAR["rua"]); corredor(LUGAR["corredor"]); beco(LUGAR["beco"]); escola(LUGAR["escola"]); tvs(LUGAR["tvs"]); agua(LUGAR["agua"])
quarto(LUGAR["quarto"]); estacao(LUGAR["estacao"]); ponto(LUGAR["ponto"]); terraco(LUGAR["terraco"]); praia(LUGAR["praia"])

# =============== câmera, mundo ===============
cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); cena.collection.objects.link(cam); cena.camera = cam
cd.clip_start, cd.clip_end = 0.05, 400
preench = luz("POINT", (0, 0, 0), 6, "#fff1e2", alcance=4, shadow_soft_size=0.5)  # luz de preenchimento na câmera: rosto nunca fica preto
preench.data.use_shadow = False; preench.parent = cam; preench.location = (0.15, 0.25, 0)
mundo = bpy.data.worlds.new("mundo"); cena.world = mundo
fundo = mundo.node_tree.nodes["Background"]
def mira(pos, alvo, lente, rolagem=0.0):
    cam.location = pos; d = Vector(alvo) - Vector(pos)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); cam.rotation_euler.rotate_axis("Z", rolagem); cd.lens = lente

# =============== poses ===============
def andar(t, passo=1.7, amp=1.0):
    p = t * passo * TAU; s = math.sin(p)
    return {"coxa.L": (-0.42 * s * amp, 0, 0), "coxa.R": (0.42 * s * amp, 0, 0),
            "canela.L": (0.55 * max(0, math.sin(p - 1.2)) * amp, 0, 0), "canela.R": (0.55 * max(0, math.sin(p + math.pi - 1.2)) * amp, 0, 0),
            "braco.L": (0.3 * s * amp, 0, -0.1), "braco.R": (-0.3 * s * amp, 0, 0.1),
            "antebraco.L": (-0.25, 0, 0), "antebraco.R": (-0.25, 0, 0), "coluna": (0.04, 0.05 * s, 0)}

def parado(t, extra=None):
    r = {"braco.L": (0.02, 0, -0.08), "braco.R": (0.02, 0, 0.08), "antebraco.L": (-0.22, 0, 0), "antebraco.R": (-0.22, 0, 0),
         "coluna": (0.025 * math.sin(t * 1.4), 0, 0.015 * math.sin(t * 0.7))}
    for s in (".L", ".R"):
        for d, c in (("indicador", 0.35), ("medio", 0.4), ("anelar", 0.45), ("minimo", 0.5), ("polegar", 0.2)): r[d + s] = (c, 0, 0)
    r.update(extra or {}); return r

def misto(a, b, x):
    x = max(0, min(1, x)); x = x * x * (3 - 2 * x); r = {}
    for kk in set(a) | set(b):
        va, vb = a.get(kk, (0, 0, 0)), b.get(kk, (0, 0, 0)); r[kk] = tuple(va[i] + (vb[i] - va[i]) * x for i in range(3))
    return r

def cab(x=0.0, y=0.0, z=0.0): return {"cabeca": (x, y, z)}
def lerp(a, b, x): x = max(0, min(1, x)); x = x * x * (3 - 2 * x); return tuple(a[i] + (b[i] - a[i]) * x for i in range(len(a)))

# =============== planos ===============
# cada plano: (início, fim, lugar, mundo(cor,força), função(t local em s, f) que posiciona tudo)
def p_rua_largo(t, f):
    X = LUGAR["rua"]; y = -2 + t * 1.25
    garoto.vestir_cache("moletom"); garota.vestir_cache("casual_f")
    garoto.por((X - 0.45, -y, 0), 0); garota.por((X + 0.45, -y, 0), 0)
    garoto.pose({**andar(t), **cab(0.0, 0.25 + 0.1 * math.sin(t), 0)}); garota.pose({**andar(t + 0.3), **cab(0.0, -0.35, 0)})
    garoto.expr("neutro"); garota.expr("sorriso" if t > 1 else "neutro")
    mira((X + 0.7, -y - 3.0, 0.5), (X, -y, 1.1), 26)

def p_rua_garota(t, f):
    X = LUGAR["rua"]; garota.por((X + 0.45, -6, 0), 0); garoto.por((X - 0.45, -6, 0), 0)
    garota.pose(parado(t, {**cab(0.08, -0.4, 0.12), "braco.R": (-0.2, 0, 0.3), "antebraco.R": (-1.2, 0, 0)}))
    garoto.pose(parado(t, cab(0, 0.3, 0)))
    garota.expr("pisca" if 1.0 < t < 1.12 else "maroto"); garoto.expr("neutro")
    h = garota.cabeca_mundo(); mira((h.x - 0.6, h.y - 1.2, h.z + 0.05), (h.x, h.y, h.z - 0.02), 58)

def p_rua_garoto(t, f):
    X = LUGAR["rua"]; garota.por((X + 0.45, -6, 0), 0); garoto.por((X - 0.45, -6, 0), 0)
    garoto.pose(parado(t, cab(0.05 - 0.05 * t, -0.15 + 0.35 * min(1, t / 1.2), 0))); garota.pose(parado(t, cab(0, -0.45, 0)))
    garoto.expr("fechado" if t < 0.8 else ("sorriso" if t > 1.3 else "neutro")); garota.expr("maroto")
    h = garoto.cabeca_mundo(); mira((h.x + 0.6, h.y - 1.2, h.z - 0.08), (h.x, h.y, h.z), 60)

def p_corredor_largo(t, f):
    X = LUGAR["corredor"]; garota.esconder(); garoto.vestir_cache("moletom")
    y = 2 + t * 0.9
    garoto.por((X, y, 0), 180); garoto.pose({**andar(t, 1.4, 0.8), **cab(0, 0, 0)}); garoto.expr("neutro")
    mira((X, y - 3.0 - t * 0.5, 1.5), (X, y + 6, 1.3), 24)

def p_corredor_close(t, f):
    X = LUGAR["corredor"]; garoto.por((X, 4.5, 0), 0)
    garoto.pose(parado(t, {**cab(-0.05, 0.12 * math.sin(t * 9) * max(0, 1 - t), 0), "braco.L": (-0.3, 0, -0.2), "antebraco.L": (-1.0, 0, 0)}))
    garoto.expr("surpresa" if t < 0.4 else "assustado")
    h = garoto.cabeca_mundo(); tre = 0.008 * math.sin(f * 2.3)
    mira((h.x + 0.15 + tre, h.y - 1.3, h.z + 0.02), (h.x, h.y, h.z), 55, rolagem=0.06)

def p_beco_alto(t, f):
    X = LUGAR["beco"]; garoto.esconder(); garota.vestir_cache("uniforme_f")
    garota.por((X + 1.35, 0.2, 0), -20)
    garota.pose(parado(t, {**cab(-0.35, 0.1, 0), "braco.L": (-0.15, 0, -0.1), "braco.R": (-0.15, 0, 0.1)}))
    garota.expr("triste" if t > 1.4 else "neutro")
    mira((X - 1.4, -3.6 + t * 0.2, 5.2), (X + 1.25, 0.3, 0.8), 28)

def p_beco_close(t, f):
    X = LUGAR["beco"]; garota.por((X + 1.35, 0.2, 0), -20)
    garota.pose(parado(t, {**cab(-0.3 + 0.12 * t, 0.15, 0.05), "braco.R": (-0.45, 0, 0.25), "antebraco.R": (-1.1, 0, 0)}))
    garota.expr("triste")
    h = garota.cabeca_mundo(); mira((h.x - 0.3, h.y - 1.3, h.z - 0.15), (h.x, h.y, h.z + 0.02), 55)

def p_escola(t, f):
    X = LUGAR["escola"]; garoto.vestir_cache("uniforme_m"); garota.vestir_cache("uniforme_f")
    y = 6 - t * 1.0
    garoto.por((X - 0.4, y, 0), 0); garota.por((X + 0.45, y - 0.15, 0), 0)
    garoto.pose({**andar(t, 1.5, 0.8), **cab(0.0, 0.4, 0)}); garota.pose({**andar(t + 0.25, 1.5, 0.8), **cab(0.02, -0.35, 0)})
    garoto.expr("fala" if int(t * 7) % 2 else "sorriso"); garota.expr("sorriso")
    mira((X + 0.3, y - 3.2 - t * 0.2, 1.35), (X, y, 1.25), 30)

def p_escola_close(t, f):
    X = LUGAR["escola"]; y = 3.6
    garoto.por((X - 0.4, y, 0), 0); garota.por((X + 0.45, y - 0.15, 0), 0)
    garota.pose(parado(t, {**cab(0.1 + 0.05 * math.sin(t * 12), -0.3, 0.1 * math.sin(t * 12)), "braco.L": (-0.5, 0, -0.3), "antebraco.L": (-1.9, 0, 0)}))
    garoto.pose(parado(t, cab(0, 0.4, 0)))
    garota.expr("feliz"); garoto.expr("sorriso")
    h = garota.cabeca_mundo(); mira((h.x - 0.35, h.y - 1.25, h.z), (h.x, h.y, h.z), 58)

def p_tvs_largo(t, f):
    X = LUGAR["tvs"]; garota.esconder(); garoto.vestir_cache("moletom")
    garoto.por((X + 0.3, 0.6, 0), 200)
    garoto.pose(parado(t, cab(-0.2, 0, 0))); garoto.expr("neutro")
    mira((X + 3.0 - t * 0.2, -0.4 - t * 0.15, 0.9), (X - 0.2, 3.2, 1.7), 18)

def p_tvs_close(t, f):
    X = LUGAR["tvs"]; garoto.por((X + 0.3, 0.6, 0), 200)
    garoto.pose(parado(t, cab(-0.18, -0.05, 0)))
    garoto.expr("neutro" if t < 0.8 else ("pisca" if t < 0.92 else "fechado"))
    h = garoto.cabeca_mundo(); mira((h.x - 0.45, h.y + 1.3, h.z + 0.05), (h.x, h.y, h.z), 55)

def p_agua(t, f):
    X = LUGAR["agua"]; garoto.esconder(); garota.vestir_cache("uniforme_f")
    z = 2.0 - t * 0.35
    garota.por((X, 0, z), 0); garota.arm.rotation_euler = (0.35 + 0.05 * math.sin(t), 0.1 * math.sin(t * 0.7), 0.2 * t)
    garota.pose({"braco.L": (-2.7, 0, -0.3), "braco.R": (-2.5, 0, 0.35), "antebraco.L": (-0.3, 0, 0), "antebraco.R": (-0.4, 0, 0),
                 "coxa.L": (-0.3, 0, 0), "canela.L": (0.5, 0, 0), "coxa.R": (0.1, 0, 0), "canela.R": (0.3, 0, 0), **cab(-0.35, 0, 0)})
    garota.expr("fechado")
    for o, bx, by, bz, vel in BOLHAS:
        o.location = (X + bx, by, (bz + t * vel) % 6 - 1.0 + z)
    mira((X + 2.0, -2.2, z + 0.4), (X, 0, z + 0.7), 32)

def p_quarto_largo(t, f):
    X = LUGAR["quarto"]; garota.esconder()
    garoto.por((X + 0.3, 1.1, 0), -15)
    garoto.pose(parado(t, {**cab(-0.1, 0.25 * math.sin(t * 0.8), 0), "braco.R": (-0.25, 0, 0.1)}))
    garoto.expr("neutro" if t < 1.2 else "pisca" if t < 1.32 else "tedio")
    mira((X - 1.2, -1.7, 1.55), (X + 0.3, 1.0, 1.2), 22)

def p_quarto_close(t, f):
    X = LUGAR["quarto"]; garoto.por((X + 0.3, 1.1, 0), -15)
    garoto.pose(parado(t, {**cab(0.35, 0, 0), "braco.R": (-0.55, 0, 0.25), "antebraco.R": (-1.75, 0, 0), "mao.R": (0.3, 1.3, 0)}))
    garoto.expr("neutro" if t < 0.6 else "corado")
    h = garoto.cabeca_mundo(); mira((h.x - 0.4, h.y - 1.25, h.z - 0.1), (h.x, h.y, h.z - 0.05), 55)

def p_estacao(t, f):
    X = LUGAR["estacao"]
    garoto.por((X + 0.4, 0.5, 0), -60); garota.por((X + 0.6, -0.3, 0), -30)
    garoto.pose(parado(t, cab(0, -0.3, 0))); garota.pose(parado(t, {**cab(0.05, 0.3, 0), "braco.L": (-0.2, 0, -0.1)}))
    garoto.expr("neutro"); garota.expr("tedio")
    mira((X - 2.6 + t * 0.15, -3.4, 1.0), (X + 0.6, 0.2, 1.2), 24)

def p_estacao_close(t, f):
    X = LUGAR["estacao"]; garoto.por((X + 0.4, 0.5, 0), -60); garota.por((X + 0.6, -0.3, 0), -30)
    garoto.pose(parado(t, cab(0, -0.3, 0))); garota.pose(parado(t, cab(0.05, -0.1 * min(1, t), 0)))
    garota.expr("tedio" if t < 0.9 else "maroto"); garoto.expr("neutro")
    h = garota.cabeca_mundo(); mira((h.x - 0.7, h.y - 1.1, h.z + 0.02), (h.x, h.y, h.z), 58)

def p_ponto(t, f):
    X = LUGAR["ponto"]; garoto.esconder()
    garota.por((X - 3.7, 0.1, 0), 60)
    garota.pose(parado(t, {**cab(-0.1, 0.4, 0), "braco.L": (-0.4, 0, -0.2), "antebraco.L": (-1.4, 0, 0)}))
    garota.expr("triste" if t > 1.3 else "olha_lado")
    for o, cx, cy, cz in CHUVA:
        o.location = (X + cx, cy, (cz - t * 9) % 6)
    mira((X + 0.8 - t * 0.2, -3.2, 1.3), (X - 3.7, 0.1, 1.2), 26)

def p_terraco(t, f):
    X = LUGAR["terraco"]
    garoto.por((X - 0.5, -3.4, 0), 160); garota.por((X + 0.4, -3.4, 0), 200)
    garoto.pose(parado(t, cab(-0.05, 0.25, 0))); garota.pose(parado(t, cab(-0.05, -0.3, 0)))
    garoto.expr("sorriso"); garota.expr("fala" if int(t * 6) % 2 else "sorriso")
    mira((X + 0.6 - t * 0.2, -0.6, 1.55), (X, -3.4, 1.25), 26)

def p_terraco_close(t, f):
    X = LUGAR["terraco"]; garoto.por((X - 0.5, -3.4, 0), 120); garota.por((X + 0.4, -3.4, 0), 240)
    garoto.pose(parado(t, cab(0.05, 0.1, 0))); garota.pose(parado(t, cab(0, -0.4, 0)))
    garoto.expr("surpresa" if t < 0.5 else "corado"); garota.expr("feliz")
    h = garoto.cabeca_mundo(); mira((h.x + 1.13, h.y + 0.65, h.z), (h.x, h.y, h.z), 55)

def p_praia(t, f):
    X = LUGAR["praia"]
    garoto.por((X - 1.2, 2.3, 0), 40); garota.por((X + 0.1, 2.5, 0), -37)
    garoto.pose(parado(t, cab(0.15, 0.2, 0))); garota.pose(parado(t, {**cab(0.15, -0.2, 0), "braco.R": (-0.4, 0, 0.2), "antebraco.R": (-1.2, 0, 0)}))
    garoto.expr("fala" if int(t * 5) % 2 else "sorriso"); garota.expr("feliz" if t > 1.2 else "sorriso")
    FOGO.data.energy = 160 + 40 * math.sin(f * 1.7) + 25 * math.sin(f * 4.1)
    mira((X - 0.4 + t * 0.2, -1.2, 1.15), (X - 0.5, 2.2, 1.0), 30)

PLANOS = [  # (início, fim, plano, (cor do mundo, força))
    (0, 75, p_rua_largo, ("#cdd5d8", 1.0)), (75, 125, p_rua_garota, ("#cdd5d8", 1.0)), (125, 175, p_rua_garoto, ("#cdd5d8", 1.0)),
    (175, 240, p_quarto_largo, ("#0a0c18", 0.4)), (240, 285, p_quarto_close, ("#0a0c18", 0.4)),
    (285, 350, p_estacao, ("#c8d0d8", 0.5)), (350, 395, p_estacao_close, ("#c8d0d8", 0.5)),
    (395, 460, p_corredor_largo, ("#3a3420", 0.3)), (460, 505, p_corredor_close, ("#3a3420", 0.3)),
    (505, 570, p_beco_alto, ("#0a0d18", 0.6)), (570, 615, p_beco_close, ("#0a0d18", 0.6)),
    (615, 680, p_escola, ("#e8eef2", 0.8)), (680, 725, p_escola_close, ("#e8eef2", 0.8)),
    (725, 790, p_ponto, ("#0c1018", 0.5)),
    (790, 860, p_terraco, ("#e89a7a", 0.9)), (860, 905, p_terraco_close, ("#e89a7a", 0.9)),
    (905, 975, p_praia, ("#0a1228", 0.5)),
    (975, 1040, p_tvs_largo, ("#050506", 0.2)), (1040, 1085, p_tvs_close, ("#050506", 0.2)),
    (1085, 1170, p_agua, ("#145566", 1.0)),
]
FIM = PLANOS[-1][1]
CORTES = sorted({a for a, b, fn, _ in PLANOS if a and fn.__name__.split("_")[1] != [p for p in PLANOS if p[1] == a][0][2].__name__.split("_")[1]})
ROUPA_PLANO = {"rua": ("moletom", "casual_f"), "quarto": ("moletom", "casual_f"), "estacao": ("moletom", "moletom_f"),
               "corredor": ("moletom", "casual_f"), "beco": ("moletom", "uniforme_f"), "escola": ("uniforme_m", "uniforme_f"),
               "ponto": ("moletom", "moletom_f"), "terraco": ("uniforme_m", "uniforme_f"), "praia": ("moletom", "casual_f"),
               "tvs": ("moletom", "casual_f"), "agua": ("moletom", "uniforme_f")}
print("CORTES", ",".join(map(str, CORTES)))

def vestir_cache(self, roupa):
    if getattr(self, "_roupa", None) != roupa: self.vestir(ROUPA[roupa]); self._roupa = roupa
def expr(self, nome): self.tex_rosto.image = self.rostos[nome]
Boneco.vestir_cache, Boneco.expr = vestir_cache, expr

# =============== render ===============
cena.render.engine = "BLENDER_EEVEE"
cena.eevee.taa_render_samples = 12
try: cena.eevee.use_raytracing = True
except Exception: pass
cena.render.resolution_x, cena.render.resolution_y, cena.render.resolution_percentage = 360, 640, 100
cena.render.fps = 30
cena.view_settings.view_transform = "Standard"
cena.render.image_settings.file_format = "PNG"
for f in (QUADROS or range(FIM)):
    for a, b, fn, (mc, forca) in PLANOS:
        if a <= f < b:
            fundo.inputs[0].default_value = (*cor(mc) ** 2.2, 1); fundo.inputs[1].default_value = forca
            garoto.arm.rotation_euler = (0, 0, 0); garota.arm.rotation_euler = (0, 0, 0)
            cena.eevee.use_raytracing = fn in (p_beco_alto, p_beco_close, p_escola, p_tvs_largo, p_ponto, p_praia, p_estacao)
            ga, gb = ROUPA_PLANO.get(fn.__name__.split("_")[1], ("moletom", "casual_f"))
            garoto.vestir_cache(ga); garota.vestir_cache(gb)
            FEIXE.hide_render = fn is p_beco_close
            fn((f - a) / 30, f); break
    bpy.context.view_layer.update()
    cena.render.filepath = f"{SAIDA}/q{f:04d}.png"
    bpy.ops.render.render(write_still=True)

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

def fios(c="#1c1512"):  # textura de mecha: mais escura na raiz e nas bordas, riscos
    w, h = 16, 64; yy, xx = np.mgrid[0:h, 0:w]
    a = np.zeros((h, w, 3), np.float32) + cor(c)
    a *= (0.75 + 0.5 * (yy / h))[..., None]  # v=0 na raiz (linha de cima da imagem invertida no Blender)
    a *= (1 - 0.35 * np.abs(xx / w - 0.5) * 2)[..., None]
    a *= (1 + (rng.random((1, w, 1)) - 0.5) * 0.35)
    return a

# =============== rosto com expressões ===============
def rosto(e, garota, pele_hex, cab_hex, iris_hex):
    """256x256 em volta da cabeça. u = ângulo (frente u=0,5), v = altura. e: dict da expressão."""
    W = 256; yy, xx = np.mgrid[0:W, 0:W]; u, v = (xx + 0.5) / W, 1 - (yy + 0.5) / W
    pele, cab = cor(pele_hex), cor(cab_hex)
    a = np.zeros((W, W, 3), np.float32) + pele
    du = u - 0.5
    a *= (1 - 0.18 * np.clip(np.abs(du) / 0.25, 0, 1) ** 2)[..., None]  # sombra nas laterais
    a *= (1 - 0.12 * np.clip((0.3 - v) / 0.15, 0, 1))[..., None]       # queixo
    a[(v > 0.74) | (np.abs(du) > 0.3)] = cab
    def el(cu, cv, ru, rv): return ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 < 1
    def pinta(m, c, k=1.0): a[m] = a[m] * (1 - k) + cor(c) * k
    def arco(cu, cv, larg, curva, esp, c):  # curva > 0 = ponta para cima (sorriso)
        x = (u - cu) / larg; m = (np.abs(x) < 1) & (np.abs(v - (cv + curva * (x ** 2 - 0.5))) < esp); pinta(m, c)
    # blush
    for s in (-1, 1):
        m = el(0.5 + s * 0.085, 0.385, 0.035, 0.022); a[m] = a[m] * 0.75 + cor("#f08f86") * 0.25 * (1.6 if e.get("rubor") else 1)
    # olhos
    ab, pup, olhar = e.get("abertura", 1.0), e.get("pupila", 1.0), e.get("olhar", 0.0)
    for s in (-1, 1):
        cu, cv = 0.5 + s * 0.072, 0.47
        ru, rv = 0.04, 0.072
        tipo = e.get("olho", "aberto")
        if tipo == "feliz":  # ^ ^
            arco(cu, cv - 0.01, 0.036, 0.05, 0.007, "#1a1210")
        elif tipo == "fechado":  # pálpebra fechada calma, cílios para baixo
            arco(cu, cv - 0.02, 0.038, -0.035, 0.006, "#1a1210")
            for k in (-0.6, 0, 0.6): pinta(el(cu + k * 0.03, cv - 0.04, 0.003, 0.012), "#1a1210")
        else:
            rvv = rv * ab
            branco = el(cu, cv, ru, rvv)
            pinta(branco, "#f6f1ea")
            ic = cu + olhar * 0.012
            iris = el(ic, cv - 0.005, ru * 0.66 * pup, rv * 0.78 * pup) & branco
            grad = np.clip((v - (cv - rv)) / (2 * rv), 0, 1)[..., None]
            a[iris] = (cor(iris_hex) * (0.55 + 0.6 * (1 - grad)))[iris]
            pinta(el(ic, cv - 0.005, ru * 0.3 * pup, rv * 0.36 * pup) & branco, "#0d0908")
            if e.get("brilho", True):
                pinta(el(ic - 0.012, cv + 0.022, 0.009, 0.014) & branco, "#ffffff")
                pinta(el(ic + 0.01, cv - 0.03, 0.004, 0.007) & branco, "#ffffff")
            # pálpebra de cima: tudo acima da linha da pálpebra vira pele (olho meio fechado) + traço grosso
            topo = cv + rvv * (1.0 - 2.0 * e.get("palpebra", 0.0))
            x = (u - cu) / ru
            linha = topo - 0.012 * x ** 2 * 3
            dentro = np.abs(x) < 1.08
            a[dentro & (v > linha) & (v < cv + rv * 1.2)] = pele * 0.98
            cil = dentro & (np.abs(v - linha) < (0.011 if garota else 0.008))
            pinta(cil, "#140d0b")
            asa = (np.abs(u - (cu + s * ru * 1.05)) < 0.012) & (np.abs(v - (linha + 0.006 - s * 0 + (u - cu - s * ru) * s * 0.25)) < 0.006)
            if garota: pinta(asa, "#140d0b")
            pinta(el(cu, cv - rvv * 0.98, ru * 0.75, 0.0035), "#6b4a40")  # linha de baixo
            if e.get("lagrima"):
                pinta((np.abs(u - (cu + s * 0.018)) < 0.006) & (v < cv - rvv * 0.8) & (v > cv - 0.16), "#9fd0ff", 0.8)
        # sobrancelha: inclinação (+ = ponta de dentro para cima, triste/preocupado; - = brava)
        inc = e.get("sobrancelha", 0.0); bv = 0.585 + e.get("sobe", 0.0)
        x = (u - cu) / 0.04
        m = (np.abs(x) < 1) & (np.abs(v - (bv + 0.006 * (1 - x ** 2) + inc * 0.02 * (-x * s))) < 0.006)
        pinta(m, cab_hex if not garota else "#2a1d17")
    # nariz
    pinta(el(0.5, 0.405, 0.006, 0.012), "#c89a80", 0.7)
    # boca
    b = e.get("boca", "reta"); mv = 0.325
    if b == "reta": arco(0.5, mv, 0.02, 0.0, 0.004, "#8e4f48")
    elif b == "sorriso": arco(0.5, mv + 0.005, 0.03, 0.025, 0.0045, "#8e4f48")
    elif b == "triste": arco(0.5, mv - 0.005, 0.025, -0.02, 0.0045, "#8e4f48")
    elif b == "gato":  # :3
        for s in (-1, 1): arco(0.5 + s * 0.014, mv, 0.014, -0.025, 0.0045, "#7a3f3a")
    elif b in ("aberta", "riso", "fala"):
        rv_ = {"aberta": 0.03, "riso": 0.026, "fala": 0.016}[b]; ru_ = {"aberta": 0.014, "riso": 0.032, "fala": 0.016}[b]
        boca = el(0.5, mv - (0.006 if b == "riso" else 0), ru_, rv_)
        if b == "riso": boca &= v < mv + 0.004
        pinta(boca, "#5a1f22")
        pinta(boca & el(0.5, mv - rv_ * 0.7, ru_ * 0.6, rv_ * 0.4), "#d4707a")
    return a

EXPR = {
    "neutro": {},
    "pisca": {"olho": "fechado"},
    "fechado": {"olho": "fechado", "boca": "sorriso"},
    "feliz": {"olho": "feliz", "boca": "riso", "rubor": True},
    "sorriso": {"boca": "sorriso"},
    "maroto": {"palpebra": 0.45, "boca": "gato", "olhar": 1.0, "sobrancelha": -0.3},
    "assustado": {"pupila": 0.55, "boca": "aberta", "sobrancelha": 0.9, "sobe": 0.02, "brilho": False},
    "triste": {"sobrancelha": 1.0, "boca": "triste", "palpebra": 0.2, "lagrima": True, "olhar": -0.5},
    "fala": {"boca": "fala", "sobrancelha": 0.2},
    "surpresa": {"pupila": 0.8, "boca": "aberta", "sobe": 0.02},
    "olha_lado": {"olhar": -1.2, "boca": "reta"},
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
        self.cab_hex = "#1a1414" if True else "#5a3a28"
        rx, ry, rz = 0.135 * k, 0.14 * k, 0.16 * k
        c = self.J["pescoco"] + Vector((0, -0.005, 0.13 * k))
        self.centro, self.raios = c, (rx, ry, rz)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=1, location=c)
        cab = bpy.context.object; cab.name = self.nome + "_cabeca"
        bm = bmesh.new(); bm.from_mesh(cab.data)
        for vt in bm.verts:  # queixo mais fino e bochecha cheia, rosto de boneca
            x, y, z = vt.co
            if z < 0: vt.co.x *= 1 - 0.28 * (-z) ** 1.5; vt.co.y *= 1 - 0.12 * (-z)
            if y < -0.6 and abs(x) < 0.25 and -0.35 < z < -0.05: vt.co.y -= 0.06  # nariz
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
        for p in cab.data.polygons: p.use_smooth = True
        m = bpy.data.materials.new(self.nome + "_rosto"); nt = m.node_tree; pr = nt.nodes.get("Principled BSDF")
        pr.inputs["Roughness"].default_value = 0.75
        self.tex_rosto = nt.nodes.new("ShaderNodeTexImage"); self.tex_rosto.interpolation = "Linear"
        nt.links.new(self.tex_rosto.outputs["Color"], pr.inputs["Base Color"])
        cab.data.materials.append(m)
        iris = "#7a4a2a" if g else "#3d4f7a"
        self.rostos = {n: imagem(f"{self.nome}_{n}", rosto(e, g, PELE, self.cab_hex, iris)) for n, e in EXPR.items()}
        self.tex_rosto.image = self.rostos["neutro"]
        self.no_osso(cab, "cabeca"); self.partes.append(cab)
        # orelhas
        pele = MAT["pele"]
        for s in (-1, 1):
            o = esfera(1, c + Vector((s * rx * 0.97, 0.01, -0.01)), pele, sub=1, esc=(0.018, 0.03, 0.04)); self.no_osso(o, "cabeca")
        # cabelo: calota + mechas
        mc = bpy.data.materials.new(self.nome + "_cabelo"); nt = mc.node_tree; pr = nt.nodes.get("Principled BSDF")
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = imagem(self.nome + "_fios", fios(self.cab_hex)); t.interpolation = "Linear"
        nt.links.new(t.outputs["Color"], pr.inputs["Base Color"]); pr.inputs["Roughness"].default_value = 0.45
        pr.inputs["Specular IOR Level"].default_value = 0.6
        self.mcab = mc
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1, location=c)
        cal = bpy.context.object
        bm = bmesh.new(); bm.from_mesh(cal.data)
        fora = [vt for vt in bm.verts if (vt.co.z < 0.42 and vt.co.y < -0.35) or vt.co.z < (-0.55 if g else -0.3)]
        bmesh.ops.delete(bm, geom=fora, context="VERTS"); bm.to_mesh(cal.data); bm.free()
        cal.scale = (rx * 1.05, ry * 1.06, rz * 1.04); cal.data.materials.append(mc); self.no_osso(cal, "cabeca")
        az0 = 1 if g else 0
        if g:  # cabelo preto comprido passando dos ombros, franja reta
            for az in np.linspace(-108, 108, 24):
                comp = 0.42 + 0.06 * rng.random()
                self.mecha([(az, 60, 1.02), (az, 20, 1.13), (az, -20, 1.16)], comp, 0.05, 0.016)
            for az in (-112, 112, -120, 120):
                self.mecha([(az, 45, 1.04), (az, 5, 1.12), (az, -25, 1.12)], 0.28, 0.04, 0.012)
            for az in np.linspace(152, 208, 9):
                self.mecha([(az, 72, 1.03), (az, 38, 1.13), (az, 14, 1.1)], 0.0, 0.04, 0.012)
            esfera(1, c + Vector((0.09 * k, -0.085 * k, 0.09 * k)), material("presilha", "#e8c33a"), esc=(0.02, 0.008, 0.008))
            self.no_osso(bpy.context.object, "cabeca")
        else:  # bagunçado curto, pontas
            for az in np.linspace(-170, 170, 22):
                el = -25 if abs(az) < 60 else (-5 if abs(az) < 120 else 8)
                self.mecha([(az, 75, 1.02), (az, 40, 1.14), (az, el, 1.12 + 0.05 * rng.random())], 0.0, 0.06, 0.012)
            for az in np.linspace(148, 212, 8):
                self.mecha([(az, 75, 1.03), (az, 42, 1.15), (az + rng.uniform(-8, 8), 10 + rng.uniform(-6, 6), 1.1)], 0.0, 0.05, 0.01)
            for az in (-60, 20, 100):
                self.mecha([(az, 88, 1.0), (az, 70, 1.2)], 0.0, 0.05, 0.01)

    def ponto(self, az, el, r):
        c, (rx, ry, rz) = self.centro, self.raios
        a, e = math.radians(az), math.radians(el)
        return c + Vector((rx * r * math.cos(e) * math.sin(a), ry * r * math.cos(e) * math.cos(a), rz * r * math.sin(e)))

    def mecha(self, cam, queda, w0, w1):
        pts = [self.ponto(*p) for p in cam]
        if queda > 0:
            ult = pts[-1]; fora = Vector((ult.x - self.centro.x, ult.y - self.centro.y, 0)).normalized()
            for i in (1, 2, 3): pts.append(ult + fora * 0.012 * i + Vector((0, 0, -queda * i / 3)))
        n = len(pts); bm = bmesh.new(); uvl = bm.loops.layers.uv.verify(); vs = []
        for i, p in enumerate(pts):
            tg = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
            fora = (p - self.centro); fora.z *= 0.3; fora.normalize()
            lado = tg.cross(fora).normalized()
            w = (w0 + (w1 - w0) * i / (n - 1)) * self.k
            vs.append((bm.verts.new(p - lado * w / 2), bm.verts.new(p + lado * w / 2), i / (n - 1)))
        for i in range(n - 1):
            a0, b0, t0 = vs[i]; a1, b1, t1 = vs[i + 1]
            f = bm.faces.new((a0, b0, b1, a1))
            for l, uv in zip(f.loops, ((0, 1 - t0), (1, 1 - t0), (1, 1 - t1), (0, 1 - t1))): l[uvl].uv = uv
        me = bpy.data.meshes.new("mecha"); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new("mecha", me); cena.collection.objects.link(o); me.materials.append(self.mcab)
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
}
ROUPA = {
    "moletom": {"tronco": "moletom", "braco": "moletom", "antebraco": "moletom", "punho": "punho_preto", "coxa": "jeans",
                "canela": "jeans", "pe": "tenis", "pecas": ["capuz", "fone"]},
    "uniforme_m": {"tronco": "blazer", "braco": "blazer", "antebraco": "blazer", "colarinho": "camisa", "coxa": "calca_cinza",
                   "canela": "calca_cinza", "pe": "sapato", "pecas": ["gravata", "gola", "fone"]},
    "uniforme_f": {"tronco": "cardigan", "braco": "cardigan", "antebraco": "cardigan", "colarinho": "camisa", "cintura": "xadrez",
                   "coxa": "pele", "canela": "pele", "meia": "meia", "pe": "sapato", "pecas": ["saia", "laco", "gola"]},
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
LUGAR = {"rua": 0, "corredor": 300, "beco": 600, "escola": 900, "tvs": 1200, "agua": 1500}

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
        px = np.array(img.pixels[:]).reshape(256, 256, 4)[::-1][40:200, 88:168, :3]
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

rua(LUGAR["rua"]); corredor(LUGAR["corredor"]); beco(LUGAR["beco"]); escola(LUGAR["escola"]); tvs(LUGAR["tvs"]); agua(LUGAR["agua"])

# =============== câmera, mundo ===============
cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); cena.collection.objects.link(cam); cena.camera = cam
cd.clip_start, cd.clip_end = 0.05, 400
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

PLANOS = [
    (0, 80, p_rua_largo, ("#cdd5d8", 1.0)), (80, 135, p_rua_garota, ("#cdd5d8", 1.0)), (135, 190, p_rua_garoto, ("#cdd5d8", 1.0)),
    (190, 265, p_corredor_largo, ("#3a3420", 0.3)), (265, 315, p_corredor_close, ("#3a3420", 0.3)),
    (315, 390, p_beco_alto, ("#0a0d18", 0.6)), (390, 440, p_beco_close, ("#0a0d18", 0.6)),
    (440, 510, p_escola, ("#e8eef2", 0.8)), (510, 560, p_escola_close, ("#e8eef2", 0.8)),
    (560, 630, p_tvs_largo, ("#050506", 0.2)), (630, 680, p_tvs_close, ("#050506", 0.2)),
    (680, 760, p_agua, ("#145566", 1.0)),
]
FIM = PLANOS[-1][1]
ROUPA_PLANO = {"rua": ("moletom", "casual_f"), "corredor": ("moletom", "casual_f"), "beco": ("moletom", "uniforme_f"),
               "escola": ("uniforme_m", "uniforme_f"), "tvs": ("moletom", "casual_f"), "agua": ("moletom", "uniforme_f")}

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
            cena.eevee.use_raytracing = fn in (p_beco_alto, p_beco_close, p_escola, p_tvs_largo)
            ga, gb = ROUPA_PLANO.get(fn.__name__.split("_")[1], ("moletom", "casual_f"))
            garoto.vestir_cache(ga); garota.vestir_cache(gb)
            FEIXE.hide_render = fn is p_beco_close
            fn((f - a) / 30, f); break
    bpy.context.view_layer.update()
    cena.render.filepath = f"{SAIDA}/q{f:04d}.png"
    bpy.ops.render.render(write_still=True)

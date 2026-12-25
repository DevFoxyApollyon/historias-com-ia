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


def tecido(nome, arr, esc=8.0, rugosidade=0.9):
    m = bpy.data.materials.new(nome); nt = m.node_tree; p = nt.nodes.get("Principled BSDF")
    p.inputs["Roughness"].default_value = rugosidade
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (esc, esc, esc)
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = imagem(nome, arr); t.interpolation = "Linear"; t.projection = "BOX"; t.projection_blend = 0.3
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
    nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    return m

def malha(base, w=32, h=32):  # tricô / moletom: colunas de "V"
    yy, xx = np.mgrid[0:h, 0:w]; a = np.zeros((h, w, 3), np.float32) + cor(base)
    v = ((xx % 4) - 1.5) * 0.5 + (yy % 4) * 0.5
    a *= (0.88 + 0.12 * (np.abs(((xx % 4) - 1.5)) < 1))[..., None]
    a *= (0.93 + 0.07 * np.cos(yy * math.pi / 2 + (xx % 4 > 1) * math.pi))[..., None]
    return a + (rng.random((h, w, 1)) - 0.5) * 0.03

def sarja(base, w=32, h=32):  # jeans e calça social: diagonal
    yy, xx = np.mgrid[0:h, 0:w]; a = np.zeros((h, w, 3), np.float32) + cor(base)
    a *= (0.85 + 0.2 * (((xx + yy) % 4) < 2))[..., None]
    return a + (rng.random((h, w, 1)) - 0.5) * 0.06

def algodao(base, w=32, h=32):
    yy, xx = np.mgrid[0:h, 0:w]; a = np.zeros((h, w, 3), np.float32) + cor(base)
    a *= (0.95 + 0.05 * ((xx + (yy % 2)) % 2))[..., None]
    return a + (rng.random((h, w, 1)) - 0.5) * 0.03

def florido(base, flor="#f4f1ea", w=32, h=32):
    a = algodao(base, w, h)
    for _ in range(14):
        x, y = rng.integers(1, w - 1), rng.integers(1, h - 1)
        a[y, x] = cor(flor); a[y - 1, x] = a[y + 1, x] = a[y, x - 1] = a[y, x + 1] = cor(flor) * 0.9
    return a

def acolchoado(base, w=32, h=32):  # jaqueta puffer
    yy, xx = np.mgrid[0:h, 0:w]; a = np.zeros((h, w, 3), np.float32) + cor(base)
    a *= (0.75 + 0.25 * np.sin((yy % 8) / 8 * math.pi))[..., None]
    return a

def estampa_banda(tipo):
    """Arte de camiseta de banda inventada: título em blocos pixelados (não é palavra real) + desenho."""
    W = 48; a = np.zeros((W, W, 4), np.float32)
    def bloco(x, y, w, h, c):
        a[y:y + h, x:x + w, :3] = cor(c); a[y:y + h, x:x + w, 3] = 1
    yy, xx = np.mgrid[0:W, 0:W]; cx, cy = W / 2, W / 2 + 4
    if tipo == "lua":
        d = np.hypot(xx - cx, yy - cy); d2 = np.hypot(xx - cx - 5, yy - cy + 3)
        m = (d < 13) & (d2 > 11); a[m, :3] = cor("#e8e0c8"); a[m, 3] = 1
        for _ in range(10):
            x, y = rng.integers(4, W - 4, 2)
            if np.hypot(x - cx, y - cy) > 15: bloco(int(x), int(y), 1, 1, "#e8e0c8")
        titulo = "#c84a4a"
    elif tipo == "raio":
        d = np.hypot(xx - cx, yy - cy); m = (np.abs(d - 13) < 1.6); a[m, :3] = cor("#d83a3a"); a[m, 3] = 1
        pts = [(28, 14), (19, 27), (25, 27), (19, 40), (31, 24), (25, 24), (30, 14)]
        px, py = xx + 0.5, yy + 0.5; m = np.zeros((W, W), bool)
        for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):  # ponto dentro do polígono (raio horizontal)
            cruza = ((y1 > py) != (y2 > py)) & (px < (x2 - x1) * (py - y1) / (y2 - y1 + 1e-9) + x1); m ^= cruza
        a[m, :3] = cor("#f4f0e0"); a[m, 3] = 1
        titulo = "#f4f0e0"
    else:  # caveira simples de desenho
        d = np.hypot((xx - cx) / 1.0, (yy - cy + 2) / 1.15); m = d < 11; a[m, :3] = cor("#ece6d8"); a[m, 3] = 1
        bloco(int(cx) - 5, int(cy) + 8, 10, 5, "#ece6d8")
        for ox in (-5, 2): bloco(int(cx) + ox, int(cy) - 3, 4, 4, "#111111")
        bloco(int(cx) - 1, int(cy) + 2, 2, 2, "#111111")
        for ox in range(-4, 5, 2): bloco(int(cx) + ox, int(cy) + 9, 1, 3, "#111111")
        titulo = "#7ad0ff"
    x = 6
    for w in (4, 3, 4, 2, 4, 3, 4, 4):  # "letras" de bloco: só forma, sem palavra
        bloco(x, 3, w, 6, titulo); bloco(x + 1, 5, max(1, w - 2), 2, "#000000") if w > 2 else None; x += w + 1
    return a

def imagem_rgba(nome, arr):
    h, w = arr.shape[:2]
    img = bpy.data.images.new(nome, w, h, alpha=True); img.pixels.foreach_set(np.clip(arr[::-1], 0, 1).ravel()); img.pack(); return img

def material_estampa(nome, arr):
    m = bpy.data.materials.new(nome); nt = m.node_tree; p = nt.nodes.get("Principled BSDF")
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = imagem_rgba(nome, arr); t.interpolation = "Closest"
    nt.links.new(t.outputs["Color"], p.inputs["Base Color"]); nt.links.new(t.outputs["Alpha"], p.inputs["Alpha"])
    p.inputs["Roughness"].default_value = 0.9; m.surface_render_method = "DITHERED"
    return m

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
    """Desenhado em 192 px e ampliado 3x sem suavizar: traço de pixel nítido. u = ângulo (frente u=0,5), v = altura.
    Garota: olho grande com cílio grosso, asa e pontas, olheira; garoto: olho mais estreito, cílio fino, sobrancelha grossa e reta."""
    W = 192; yy, xx = np.mgrid[0:W, 0:W]; u, v = (xx + 0.5) / W, 1 - (yy + 0.5) / W
    pele, cab = cor(pele_hex), cor(cab_hex)
    a = np.zeros((W, W, 3), np.float32) + pele
    du = u - 0.5
    a *= (1 - 0.3 * np.clip((np.abs(du) - 0.1) / 0.14, 0, 1))[..., None]  # lateral mais escura: rosto menos redondo
    a *= (1 - 0.1 * np.clip((0.27 - v) / 0.12, 0, 1))[..., None]
    if not garota:  # sombra de mandíbula
        a *= (1 - 0.06 * np.clip((np.abs(du) - 0.07) / 0.08, 0, 1) * np.clip((0.37 - v) / 0.1, 0, 1))[..., None]
    a[(v > 0.75) | (np.abs(du) > 0.3)] = cab
    def el(cu, cv, ru, rv): return ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 < 1
    def pinta(m, c, k=1.0):
        cc = cor(c) if isinstance(c, str) else c
        a[m] = a[m] * (1 - k) + cc * k
    def curva(cu, cv, larg, f, esp, c, k=1.0):
        x = (u - cu) / larg; m = (np.abs(x) <= 1) & (np.abs(v - (cv + f(x))) < esp); pinta(m, c, k)
    tinta, marrom = "#1b1110", "#5a3832"
    for s in (-1, 1):
        cu = 0.5 + s * 0.095
        pinta(el(cu, 0.37, 0.034, 0.02), "#f08f86", (0.35 if e.get("rubor") else 0.18) * (1 if garota else 0.45))
        if e.get("rubor"):
            for k in (-1, 0, 1): pinta((np.abs((u - cu - k * 0.014) + (v - 0.385) * 0.6) < 0.003) & el(cu, 0.385, 0.034, 0.02), "#d9605a")
    ab, pup, olhar = e.get("abertura", 1.0), e.get("pupila", 1.0), e.get("olhar", 0.0)
    if garota: ru, rv0, th, iru, irv = 0.05, 0.07, 0.019, 0.034, 0.058  # olho grande como a referência
    else: ru, rv0, th, iru, irv = 0.046, 0.052, 0.015, 0.03, 0.044
    for s in (-1, 1):
        cu, cv = 0.5 + s * (0.085 if garota else 0.08), 0.455
        rv = rv0 * ab
        tipo = e.get("olho", "aberto")
        if tipo == "feliz":
            curva(cu, cv - 0.005, 0.036, lambda x: 0.03 * (1 - x ** 2), 0.007 if garota else 0.0055, tinta)
            continue
        if tipo == "fechado":
            curva(cu, cv - 0.012, 0.038, lambda x: -0.02 * (1 - x ** 2), 0.006 if garota else 0.005, tinta)
            if garota:
                for k in (0.3, 0.7, 1.0): pinta(el(cu + s * k * 0.036, cv - 0.032 + 0.01 * k, 0.003, 0.009), tinta)
            continue
        x = (u - cu) / ru; xs = x * s
        topo = cv + rv * (0.95 - (0.45 if garota else 0.3) * x ** 2) + (0.008 if garota else 0.003) * xs
        base = cv - rv * (0.85 - 0.55 * x ** 2) + 0.004 * xs
        olho = (np.abs(x) < 1) & (v > base) & (v < topo)
        lid = topo - e.get("palpebra", 0.0 if garota else 0.12) * (topo - base) * 0.85
        branco = olho & (v < lid)
        pinta(branco, "#f7f2ec")
        ic = cu + olhar * 0.011
        iris = el(ic, cv - 0.006, iru * pup, irv * pup) & branco
        grad = np.clip((v - (cv - 0.05)) / 0.1, 0, 1)[..., None]
        c_ir = cor(iris_hex)
        a[iris] = (c_ir * 0.35 * grad + np.clip(c_ir * 1.9, 0, 1) * (1 - grad))[iris]
        pinta(iris & ~el(ic, cv - 0.006, (iru - 0.005) * pup, (irv - 0.007) * pup), cor(iris_hex) * 0.35)
        pinta(el(ic, cv - 0.004, 0.011 * pup, 0.022 * pup) & branco, "#0e0808")
        pinta(branco & (v > lid - 0.012), "#000000", 0.28)
        if e.get("brilho", True):
            pinta(el(ic - 0.011, cv + 0.014, 0.006 if garota else 0.005, 0.01 if garota else 0.008) & branco, "#ffffff")
            if garota: pinta(el(ic + 0.01, cv - 0.03, 0.004, 0.006) & branco, "#ffffff")
        espes = th * (1 + (0.7 if garota else 0.25) * np.clip(xs, 0, 1))
        pinta((np.abs(x) < 1.04) & (v >= lid - 0.002) & (v < lid + espes), tinta)
        if garota:
            xa = np.clip(xs - 1, 0, 0.6)
            lid1 = cv + rv * 0.5 + 0.008
            pinta((xs > 0.95) & (xs < 1.5) & (np.abs(v - (lid1 + xa * 0.05)) < th * (1 - xa)), tinta)
            for k, dv in ((0.55, 0.03), (0.8, 0.022)):
                pinta((np.abs(xs - k - (v - lid) * 4) < 0.08) & (v > lid) & (v < lid + dv + th), tinta)
            pinta((xs > -0.35) & (xs < 1.02) & (np.abs(v - base) < 0.004), marrom)
            pinta((xs > 0.75) & (xs < 1.05) & (np.abs(v - base + 0.006 * (xs - 0.75)) < 0.006), tinta)
        else:
            pinta((xs > 0.2) & (xs < 1.0) & (np.abs(v - base) < 0.0035), marrom, 0.8)
        pinta((np.abs(x) < 0.85) & (np.abs(v - (lid + espes + 0.013 - 0.006 * x ** 2)) < 0.003) & (xs > -0.4), marrom, 0.6 if garota else 0.45)
        if e.get("olheira", garota):
            pinta((xs > -0.05) & (xs < 0.55) & (np.abs(v - (base - 0.02)) < 0.0035), "#b0807a", 0.6)
            pinta((xs > 0.15) & (xs < 0.45) & (np.abs(v - (base - 0.032)) < 0.0035), "#b0807a", 0.4)
        if e.get("lagrima"):
            pinta((np.abs(u - (cu + s * 0.02)) < 0.006) & (v < base) & (v > cv - 0.17), "#9fd0ff", 0.85)
            pinta(el(cu + s * 0.02, cv - 0.17, 0.008, 0.012), "#9fd0ff", 0.85)
        inc = e.get("sobrancelha", 0.0) + (0.0 if garota else -0.25)
        if garota:
            curva(cu + s * 0.005, 0.585 + e.get("sobe", 0.0), 0.042, lambda x: 0.011 * (1 - x ** 2) - inc * 0.018 * x * s, 0.006, "#1a100e")
        else:  # grossa, reta, mais baixa
            curva(cu + s * 0.004, 0.565 + e.get("sobe", 0.0), 0.046, lambda x: 0.004 * (1 - x ** 2) - inc * 0.016 * x * s, 0.0105, "#120c0c")
    if garota:
        pinta(el(0.493, 0.4, 0.004, 0.006), "#d98c84"); pinta(el(0.507, 0.4, 0.004, 0.006), "#d98c84")
    else:
        pinta((np.abs(u - 0.509) < 0.005) & (v > 0.385) & (v < 0.44), "#a8705a", 0.8)
        pinta((np.abs(u - 0.5) < 0.012) & (np.abs(v - 0.383) < 0.0045), "#8a5a48", 0.9)
    b = e.get("boca", "reta"); mv = 0.322 if not garota else 0.325; lab = "#7a3a36" if garota else "#7a4a42"
    if not garota and b == "gato": b = "meio"
    if b == "reta": curva(0.5, mv, 0.02 if garota else 0.026, lambda x: 0 * x, 0.0055, lab)
    elif b == "sorriso": curva(0.5, mv, 0.028, lambda x: 0.016 * x ** 2, 0.004, lab)
    elif b == "meio": curva(0.5, mv, 0.026, lambda x: 0.012 * np.clip(x, 0, 1) ** 2, 0.0055, lab)
    elif b == "triste": curva(0.5, mv, 0.022, lambda x: -0.014 * x ** 2, 0.004, lab)
    elif b == "onda": curva(0.5, mv, 0.032, lambda x: 0.006 * np.sin(x * 9.4), 0.0055, lab)
    elif b == "gato":
        for s in (-1, 1): curva(0.5 + s * 0.013, mv, 0.013, lambda x: -0.012 * (1 - x ** 2), 0.004, lab)
    elif b in ("aberta", "riso", "fala", "grito"):
        ru_, rv_ = {"aberta": (0.014, 0.024), "riso": (0.03, 0.024), "fala": (0.015, 0.013), "grito": (0.024, 0.04)}[b]
        boca = el(0.5, mv - (0.006 if b == "riso" else 0), ru_, rv_)
        if b == "riso": boca &= v < mv + 0.006
        pinta(boca, "#4a1a1e")
        pinta(boca & el(0.5, mv - rv_ * 0.75, ru_ * 0.6, rv_ * 0.4), "#d4707a")
        if b in ("riso", "grito"): pinta(boca & (v > mv - 0.002) & (v < mv + 0.006), "#f4eeea")
    return np.repeat(np.repeat(a, 3, 0), 3, 1)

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
        PERNA = 0.17  # pernas mais curtas (proporção anime de boneca): tudo acima do quadril desce, o joelho acompanha
        for n, (x, y, z) in list(J.items()):
            if z > 0.84: J[n] = (x, y, z - PERNA)
            elif n.startswith("joelho"): J[n] = (x, y, 0.08 + (z - 0.08) * (1 - PERNA / 0.8))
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
            if parte == "coxa" and "bermuda" in roupa: nome = roupa["bermuda"] if c.z > (J["quadril.L"].z + J["joelho.L"].z) / 2 - 0.04 else "pele"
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
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=9, radius=1, location=c)
        cab = bpy.context.object; cab.name = self.nome + "_cabeca"
        bm = bmesh.new(); bm.from_mesh(cab.data)
        for vt in bm.verts:  # low-poly facetado como a referência: caixa arredondada, frente chata, bochecha larga, queixo pequeno
            x, y, z = vt.co
            r = math.hypot(x, y)
            if r > 1e-4:
                q = 1 / max(abs(x) / r, abs(y) / r) ** 0.45; x, y = x * q, y * q
            if y < 0: y *= 0.78
            if -0.75 < z < 0.1: x *= 1 + 0.1 * (1 - abs(z + 0.32) / 0.43)
            if z < -0.35: x *= 1 - (0.38 if g else 0.22) * ((-z - 0.35) / 0.65) ** 1.2; y *= 1 - 0.15 * ((-z - 0.35) / 0.65)
            if z > 0.6: x *= 0.94
            vt.co = (x, y, z)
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
        cal.scale = (rx * 1.07, ry * 1.09, rz * 1.06)
        if g:  # preto, comprido, macio: três camadas, franja varrida e mechas da frente
            for az in np.arange(0, 360, 30):  # topo (esconde a calota)
                self.mecha([(az, 88, 1.0), (az + 8, 62, 1.1), (az + 12, 38, 1.14)], 0.0, 0.08, 0.02, curva=0.015)
            for camada, (raio, n, w) in enumerate(((1.08, 26, 0.07), (1.14, 22, 0.065), (1.2, 16, 0.06))):
                for az in np.linspace(-114, 114, n) + camada * 3:
                    self.mecha([(az, 64, raio - 0.06), (az + R(-4, 4), 24, raio), (az + R(-3, 3), -16, raio + 0.04)],
                               0.4 + R(0, 0.1) - camada * 0.05, w, 0.004, curva=R(0.012, 0.024), onda=R(0.004, 0.01))
            for s in (-1, 1):
                for d in (0, 7, 14):
                    self.mecha([(s * (124 + d), 50, 1.05), (s * (128 + d), 10, 1.17), (s * (124 + d), -30, 1.2)], 0.3 - d * 0.005, 0.055, 0.004,
                               curva=0.015, onda=0.008)
            self.franja(0.075)
            for s in (-1, 1):  # mechas que emolduram o rosto: escondem a bochecha redonda
                for d, w in ((46, 0.085), (55, 0.08), (64, 0.075)):
                    az = 180 + s * d
                    self.mecha([(az - s * 6, 72, 1.06), (az + s * 2, 30, 1.16), (az, -10, 1.15), (az - s * 3, -55, 1.12)], 0.15, w, 0.006,
                               curva=0.02, onda=0.006)
            esfera(1, self.ponto(214, 38, 1.2), material("presilha", "#e8c33a"), esc=(0.022, 0.006, 0.007), rot=(0, 0.6, 0))
            self.no_osso(bpy.context.object, "cabeca")
        else:  # garoto: cheio, bagunçado, em camadas com pontas
            for camada, (passo, el0, raio) in enumerate(((18, 62, 1.18), (24, 46, 1.24), (30, 30, 1.28))):
                for az in np.arange(0, 360, passo) + camada * 7:
                    self.mecha([(az, 89, 1.0), (az + R(-8, 8), el0, raio), (az + R(-14, 14), el0 - 30 + R(-6, 6), raio + 0.06)],
                               0.0, 0.13 - camada * 0.015, 0.003, curva=0.035)
            for s in (-1, 1):
                for az in np.linspace(62, 132, 6):
                    self.mecha([(s * az, 54, 1.06), (s * (az + R(-6, 6)), 14, 1.2), (s * (az + R(-8, 8)), -18, 1.16)], 0.0, 0.09, 0.003, curva=0.025)
            for az in np.linspace(-60, 60, 8):
                self.mecha([(az, 42, 1.07), (az + R(-6, 6), 0, 1.18), (az + R(-8, 8), -36, 1.1)], 0.0, 0.09, 0.003, curva=0.025)
            self.franja(0.095)
            for az in np.arange(0, 360, 26) + 13:  # camada de fora: mais volume
                self.mecha([(az, 86, 1.08), (az + R(-8, 8), 50, 1.34), (az + R(-12, 12), 18 + R(-6, 6), 1.3)], 0.0, 0.12, 0.004, curva=0.04)
            for s in (-1, 1):  # costeletas e mechas laterais na frente: cobrem a bochecha redonda
                for d in (40, 49, 58, 67, 76, 85):
                    az = 180 + s * d
                    self.mecha([(az - s * 10, 72, 1.08), (az - s * 2, 26, 1.17), (az + s * 2, -14, 1.14), (az, -38 + (d - 40) * 0.25, 1.1)],
                               0.0, 0.105, 0.003, curva=0.03)
            self.mecha([(10, 92, 0.98), (5, 98, 1.25), (-25, 92, 1.42)], 0.0, 0.03, 0.003)

    def franja(self, w):
        """Franja de anime: mechas pontudas que nascem no alto da cabeça e descem colladas na testa, comprimentos alternados
        (as das pontas e uma entre os olhos mais longas), pontas curvando para dentro, risca levemente de lado."""
        cortes = [(-46, -12), (-36, 4), (-27, 12), (-19, 2), (-11, 14), (-3, -2), (5, 12), (13, 4), (21, 15), (30, 6), (39, 10), (48, -10)]
        for off, fim in cortes:
            az = 180 + off; raiz = 180 + off * 0.35 - 8  # todas partem de perto da risca, abrindo em leque
            dentro = -math.copysign(4, off) if abs(off) > 6 else 0
            self.mecha([(raiz, 90, 0.98), (raiz + (az - raiz) * 0.55, 66, 1.07), (az, 36, 1.085), (az + dentro, fim, 1.06)],
                       0.0, w * (1.15 if abs(off) > 40 else 1.0), 0.0015, curva=0.022)

    def ponto(self, az, el, r):
        c, (rx, ry, rz) = self.centro, self.raios
        a, e = math.radians(az), math.radians(el)
        return c + Vector((rx * r * math.cos(e) * math.sin(a), ry * r * math.cos(e) * math.cos(a), rz * r * math.sin(e)))

    def mecha(self, cam, queda, w0, w1, curva=0.02, onda=0.0, n=8):  # mecha arredondada e ondulada (corte em arco, sombreado suave)
        ctrl = [self.ponto(*p) for p in cam]
        if queda > 0:
            ult = ctrl[-1]; fora = Vector((ult.x - self.centro.x, ult.y - self.centro.y, 0)).normalized()
            for i in (1, 2, 3): ctrl.append(ult + fora * 0.012 * i + Vector((0, 0, -queda * i / 3)))
        # Catmull-Rom pelos pontos de controle
        cc = [ctrl[0] * 2 - ctrl[1]] + ctrl + [ctrl[-1] * 2 - ctrl[-2]]
        pts = []
        tot = (len(ctrl) - 1) * n
        for i in range(tot + 1):
            sgm = min(i // n, len(ctrl) - 2); tt = (i - sgm * n) / n if i < tot else 1.0
            p0, p1, p2, p3 = cc[sgm], cc[sgm + 1], cc[sgm + 2], cc[sgm + 3]
            pts.append(0.5 * ((2 * p1) + (-p0 + p2) * tt + (2 * p0 - 5 * p1 + 4 * p2 - p3) * tt ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * tt ** 3))
        N = len(pts); bm = bmesh.new(); uvl = bm.loops.layers.uv.verify(); vs = []
        for i, p in enumerate(pts):
            t = i / (N - 1)
            tg = (pts[min(i + 1, N - 1)] - pts[max(i - 1, 0)]).normalized()
            fora = (p - self.centro); fora.z *= 0.3; fora.normalize()
            lado = tg.cross(fora).normalized()
            w = (w0 * (1 - t) ** 0.8 * (0.85 + 0.15 * math.sin(math.pi * min(1, t * 2))) + w1 * t) * self.k
            ond = max(onda, 0.004 * self.k) * (0.3 + t)  # ondulação cresce para a ponta
            fase = self._fase if hasattr(self, "_fase") else 0.0
            p = p + lado * ond * math.sin(t * TAU * 1.6 + fase) + fora * ond * 0.6 * math.cos(t * TAU * 1.6 + fase)
            lado2 = (lado * math.cos(0.5 * math.sin(t * TAU + fase)) + fora * math.sin(0.5 * math.sin(t * TAU + fase))).normalized()  # leve torção
            cur = curva * (1 - t * 0.5)
            vs.append(([bm.verts.new(p + lado2 * w / 2 * x + fora * cur * (1 - x * x)) for x in (-1, -0.5, 0, 0.5, 1)], t))
        self._fase = (self._fase if hasattr(self, "_fase") else 0.0) + 2.3
        for i in range(N - 1):
            r0, t0 = vs[i]; r1, t1 = vs[i + 1]
            for j in range(4):
                u0, u1 = j / 4, (j + 1) / 4
                f = bm.faces.new((r0[j], r0[j + 1], r1[j + 1], r1[j])); f.smooth = True
                for l, uv in zip(f.loops, ((u0, 1 - t0), (u1, 1 - t0), (u1, 1 - t1), (u0, 1 - t1))): l[uvl].uv = uv
        me = bpy.data.meshes.new("mecha"); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new("mecha", me); cena.collection.objects.link(o); me.materials.append(self.mcab)
        sol = o.modifiers.new("vol", "SOLIDIFY"); sol.thickness = 0.005; sol.offset = 0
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
        mov = rot.get("cabeca_mov", (0, 0, 0))
        for pb in self.arm.pose.bones:
            r = rot.get(pb.name, (0, 0, 0))
            if pb.name == "cabeca": r = tuple(r[i] + mov[i] for i in range(3))
            pb.rotation_euler = r
        self.arm.location.z = self._z0 + rot.get("_z", 0.0)

    def por(self, pos, rumo_graus):
        self.arm.location = pos; self.arm.rotation_euler = (0, 0, math.radians(rumo_graus)); self._z0 = pos[2]

    def cabeca_mundo(self):
        bpy.context.view_layer.update()
        return self.arm.matrix_world @ (self.arm.pose.bones["cabeca"].matrix @ Vector((0, 0.13 * self.k, 0)))

    def esconder(self):
        self.arm.location = (0, 0, -500)

# =============== materiais de roupa ===============
MAT = {
    "pele": material("pele", PELE, rugosidade=0.75),
    "moletom": tecido("moletom", malha("#1c1c21")), "punho_preto": tecido("punho_preto", malha("#0f0f12"), 14),
    "jeans": tecido("jeans", sarja("#34405a")), "tenis": material("tenis", "#ece8e0"),
    "blazer": tecido("blazer", sarja("#1f2a44")), "camisa": tecido("camisa", algodao("#f2f0ea")),
    "calca_cinza": tecido("calca_cinza", sarja("#4a4c52")), "sapato": material("sapato", "#2b1d16", rugosidade=0.35),
    "cardigan": tecido("cardigan", malha("#c2a582")), "meia": tecido("meia", malha("#1d2236"), 14),
    "xadrez": material("xadrez", img=imagem("xadrez", xadrez()), escala=(3, 2), rugosidade=0.9),
    "jardineira": tecido("jardineira", sarja("#6f8a64")), "camiseta": tecido("camiseta", algodao("#f4f1ea")),
    "gravata": material("gravata", "#a3252c", rugosidade=0.6), "gravata_azul": material("gravata_azul", "#2a4f8f", rugosidade=0.6),
    "azul": material("azul", "#2f6fd6", rugosidade=0.35),
    "moletom_roxo": tecido("moletom_roxo", malha("#4e3348")), "legging": tecido("legging", algodao("#1e1c22")),
    "branco": material("branco", "#e6e6ea", rugosidade=0.4), "dourado": material("dourado", "#c9a24a", rugosidade=0.3),
    "terno": tecido("terno", sarja("#55585e")), "terno_escuro": tecido("terno_escuro", sarja("#3c3f45")),
    "calca_escura": tecido("calca_escura", sarja("#24262b")), "blusa": tecido("blusa", algodao("#f1ece4")),
    "saia_azul": tecido("saia_azul", sarja("#232a40")),
    "camiseta_azul": tecido("camiseta_azul", algodao("#8fb8d8")), "bermuda": tecido("bermuda", sarja("#b9a47a")),
    "vestido": tecido("vestido", florido("#f2cf5a"), 6), "sandalia": material("sandalia", "#7a4a2a", rugosidade=0.5),
    "palha": tecido("palha", sarja("#d8bf86"), 12),
    "casaco": tecido("casaco", sarja("#5a3f2c")), "luva": tecido("luva", malha("#2a2a2e"), 14), "bota": material("bota", "#2e221c", rugosidade=0.4),
    "cachecol": material("cachecol", img=imagem("cachecol", xadrez(base="#8a2a2a", l1="#2a2a2a", l2="#d8c8a8")), escala=(2, 2)),
    "puffer": tecido("puffer", acolchoado("#ecebe6"), 6), "luva_rosa": tecido("luva_rosa", malha("#e0a0b0"), 14),
    "cachecol_rosa": tecido("cachecol_rosa", malha("#e8a8b8")), "meia_calca": tecido("meia_calca", malha("#2a2430"), 16),
    "gorro": tecido("gorro", malha("#c8c4bc"), 10), "estampa": material("estampa", "#e0563a"), "cracha": material("cracha", "#f4f4f0"),
    "cordao": material("cordao", "#2f4f8f"),
    "camiseta_preta": tecido("camiseta_preta", algodao("#18181c")), "camiseta_cinza": tecido("camiseta_cinza", algodao("#3a3c44")),
    "flanela": material("flanela", img=imagem("flanela", xadrez(base="#7a1e22", l1="#141414", l2="#c86a5a")), escala=(3, 3), rugosidade=0.9),
    "jeans_escuro": tecido("jeans_escuro", sarja("#20263a")), "corrente": material("corrente", "#b8b8c0", rugosidade=0.25),
    "est_lua": material_estampa("est_lua", estampa_banda("lua")), "est_raio": material_estampa("est_raio", estampa_banda("raio")),
    "est_caveira": material_estampa("est_caveira", estampa_banda("caveira")),
}
P_M = ["sola_branca"]; P_E = ["sola_escura"]
ROUPA = {
    "moletom": {"tronco": "moletom", "braco": "moletom", "antebraco": "moletom", "punho": "punho_preto", "coxa": "jeans", "canela": "jeans",
                "pe": "tenis", "pecas": ["capuz", "fone", "cordao_moletom", "bolso_canguru", "barra_moletom"] + P_M},
    "uniforme_m": {"tronco": "blazer", "braco": "blazer", "antebraco": "blazer", "colarinho": "camisa", "coxa": "calca_cinza",
                   "canela": "calca_cinza", "pe": "sapato", "pecas": ["gravata", "gola", "fone", "botoes_blazer", "lapela", "emblema"] + P_E},
    "uniforme_f": {"tronco": "cardigan", "braco": "cardigan", "antebraco": "cardigan", "colarinho": "camisa", "cintura": "xadrez",
                   "coxa": "pele", "canela": "pele", "meia": "meia", "pe": "sapato", "pecas": ["saia", "laco", "gola", "botoes_cardigan"] + P_E},
    "moletom_f": {"tronco": "moletom_roxo", "braco": "moletom_roxo", "antebraco": "moletom_roxo", "coxa": "legging", "canela": "legging",
                  "pe": "tenis", "pecas": ["capuz_roxo", "fone_branco", "cordao_moletom"] + P_M},
    "casual_f": {"tronco": "camiseta", "manga_curta": "camiseta", "antebraco": "pele", "cintura": "jardineira",
                 "coxa": "jardineira", "canela": "jardineira", "pe": "tenis", "pecas": ["peito_jardineira", "botoes_jardineira"] + P_M},
    "trabalho_m": {"tronco": "terno", "braco": "terno", "antebraco": "terno", "colarinho": "camisa", "coxa": "calca_escura",
                   "canela": "calca_escura", "pe": "sapato", "pecas": ["gravata_azul", "gola", "lapela_terno", "botoes_blazer", "cracha", "fone"] + P_E},
    "trabalho_f": {"tronco": "blusa", "braco": "blusa", "antebraco": "blusa", "colarinho": "camisa", "cintura": "saia_azul",
                   "coxa": "pele", "canela": "pele", "pe": "sapato", "pecas": ["saia_lapis", "gola", "cracha", "botoes_cardigan"] + P_E},
    "verao_m": {"tronco": "camiseta_azul", "manga_curta": "camiseta_azul", "antebraco": "pele", "bermuda": "bermuda", "canela": "pele",
                "pe": "tenis", "pecas": ["estampa", "fone"] + P_M},
    "verao_f": {"tronco": "vestido", "braco": "pele", "antebraco": "pele", "cintura": "vestido", "coxa": "pele", "canela": "pele",
                "pe": "sandalia", "pecas": ["vestido", "alcas", "chapeu"] + P_E},
    "inverno_m": {"tronco": "casaco", "braco": "casaco", "antebraco": "casaco", "mao": "luva", "coxa": "calca_escura", "canela": "calca_escura",
                  "pe": "bota", "pecas": ["casaco", "cachecol", "botoes_casaco", "fone"] + P_E},
    "banda_lua": {"tronco": "camiseta_preta", "manga_curta": "camiseta_preta", "antebraco": "pele", "coxa": "jeans_escuro", "canela": "jeans_escuro",
                  "pe": "tenis", "pecas": ["est_lua", "fone", "corrente_calca", "pulseiras"] + P_M},
    "banda_raio": {"tronco": "camiseta_preta", "braco": "flanela", "antebraco": "flanela", "coxa": "jeans", "canela": "jeans",
                   "pe": "tenis", "pecas": ["est_raio", "flanela_aberta", "fone"] + P_M},
    "banda_caveira": {"tronco": "camiseta_cinza", "manga_curta": "camiseta_cinza", "antebraco": "pele", "coxa": "jeans_escuro", "canela": "jeans_escuro",
                      "pe": "bota", "pecas": ["est_caveira", "fone", "corrente_calca", "pulseiras"] + P_E},
    "inverno_f": {"tronco": "puffer", "braco": "puffer", "antebraco": "puffer", "mao": "luva_rosa", "cintura": "xadrez", "coxa": "meia_calca",
                  "canela": "meia_calca", "meia": "bota", "pe": "bota", "pecas": ["cachecol_rosa", "gorro", "saia"] + P_E},
}

garoto, garota = Boneco("garoto", False), Boneco("garota", True)
def detalhes(b):
    J, k = b.J, b.k
    pz, cz, bz, hz = J["pescoco"].z, J["peito"].z, J["barriga"].z, J["pelve"].z
    fy = -0.084 * k  # frente do tronco
    def grupo(nome, objs, osso):
        for o in objs: b.no_osso(o, osso)
        b.peca(nome, objs)
    def toro(R, r, pos, m, rot=(0, 0, 0), seg=(12, 5)):
        bpy.ops.mesh.primitive_torus_add(major_segments=seg[0], minor_segments=seg[1], major_radius=R, minor_radius=r, location=pos, rotation=rot)
        o = bpy.context.object; o.data.materials.append(m); return o
    grupo("capuz", [toro(0.1 * k, 0.03 * k, (0, 0.05 * k, pz - 0.03), MAT["moletom"], (0.4, 0, 0), (10, 5))], "peito")
    grupo("capuz_roxo", [toro(0.1 * k, 0.03 * k, (0, 0.05 * k, pz - 0.03), MAT["moletom_roxo"], (0.4, 0, 0), (10, 5))], "peito")
    for nome, mt in (("fone", MAT["azul"]), ("fone_branco", MAT["branco"])):
        f = [toro(0.078 * k, 0.008, (0, 0.03, pz + 0.02), mt, (0.55, 0, 0), (12, 4))]
        for s in (-1, 1):
            f.append(cilindro(0.033 * k, 0.03, (s * 0.079 * k, -0.025, pz - 0.005), mt, lados=10, rot=(0, math.pi / 2, 0)))
            f.append(cilindro(0.022 * k, 0.034, (s * 0.079 * k, -0.025, pz - 0.005), MAT["punho_preto"], lados=8, rot=(0, math.pi / 2, 0)))
        grupo(nome, f, "peito")
    grupo("cordao_moletom", [cilindro(0.005, 0.15, (s * 0.032 * k, fy - 0.012, pz - 0.1), MAT["branco"], lados=4) for s in (-1, 1)]
          + [esfera(0.008, (s * 0.032 * k, fy - 0.012, pz - 0.18), MAT["branco"]) for s in (-1, 1)], "peito")
    grupo("bolso_canguru", [caixa((0.19 * k, 0.012, 0.09 * k), (0, fy - 0.004, bz - 0.04), MAT["punho_preto"])], "coluna")
    grupo("barra_moletom", [toro(0.118 * k, 0.018 * k, (0, 0, hz + 0.03), MAT["punho_preto"], seg=(14, 4))], "quadris")
    grupo("gola", [caixa((0.05 * k, 0.012, 0.035 * k), (s * 0.03 * k, -0.07 * k, pz - 0.035), MAT["camisa"], rot=(0.3, 0, s * 0.5)) for s in (-1, 1)], "peito")
    grupo("gravata", [caixa((0.03, 0.012, 0.17), (0, fy - 0.014, cz - 0.02), MAT["gravata"], rot=(0.12, 0, 0)),
                      caixa((0.035, 0.016, 0.03), (0, fy - 0.016, pz - 0.05), MAT["gravata"])], "peito")
    grupo("gravata_azul", [caixa((0.03, 0.012, 0.17), (0, fy - 0.014, cz - 0.02), MAT["gravata_azul"], rot=(0.12, 0, 0)),
                           caixa((0.035, 0.016, 0.03), (0, fy - 0.016, pz - 0.05), MAT["gravata_azul"])], "peito")
    grupo("laco", [caixa((0.035, 0.012, 0.022), (s * 0.02, fy - 0.006, pz - 0.05), MAT["gravata"], rot=(0.2, s * 0.4, 0)) for s in (-1, 1)], "peito")
    for nome, mt in (("lapela", MAT["blazer"]), ("lapela_terno", MAT["terno_escuro"])):
        grupo(nome, [caixa((0.045 * k, 0.012, 0.15 * k), (s * 0.045 * k, fy - 0.008, cz - 0.01), mt, rot=(0.12, 0, s * 0.35)) for s in (-1, 1)], "peito")
    grupo("botoes_blazer", [esfera(0.009, (0.012, fy - 0.01, z), MAT["dourado"]) for z in (bz + 0.06, bz - 0.01)], "coluna")
    grupo("emblema", [caixa((0.032, 0.006, 0.036), (0.065 * k, fy - 0.006, cz - 0.0), MAT["dourado"])], "peito")
    grupo("botoes_cardigan", [esfera(0.007, (0, fy - 0.006, z), MAT["branco"]) for z in (cz - 0.04, cz - 0.1, bz + 0.0, bz - 0.06)], "coluna")
    grupo("botoes_jardineira", [esfera(0.01, (s * 0.06 * k, fy - 0.022, bz + 0.11), MAT["dourado"]) for s in (-1, 1)]
          + [caixa((0.07 * k, 0.006, 0.05 * k), (0, fy - 0.026, bz + 0.03), MAT["jardineira"])], "coluna")
    grupo("peito_jardineira", [caixa((0.17 * k, 0.03, 0.16 * k), (0, fy - 0.001, bz + 0.04), MAT["jardineira"])]
          + [caixa((0.025, 0.2 * k, 0.012), (s * 0.06 * k, 0.0, cz + 0.075), MAT["jardineira"]) for s in (-1, 1)], "peito")
    grupo("cracha", [caixa((0.042, 0.005, 0.058), (0.05 * k, fy - 0.02, bz + 0.05), MAT["cracha"]),
                     caixa((0.03, 0.006, 0.012), (0.05 * k, fy - 0.021, bz + 0.065), MAT["cordao"])]
          + [cilindro(0.003, 0.2, (0.05 * k + s * 0.022, fy - 0.016, bz + 0.17), MAT["cordao"], lados=4, rot=(0, s * 0.25, 0)) for s in (-1, 1)], "peito")
    grupo("estampa", [caixa((0.09 * k, 0.006, 0.06 * k), (0, fy - 0.006, cz - 0.03), MAT["estampa"]),
                      caixa((0.05 * k, 0.007, 0.02 * k), (0, fy - 0.008, cz - 0.02), MAT["branco"])], "peito")
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.24 * k, radius2=0.14 * k, depth=0.27 * k, location=(0, 0.005, hz - 0.09))
    o = bpy.context.object; o.data.materials.append(MAT["xadrez"]); grupo("saia", [o], "quadris")
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.155 * k, radius2=0.14 * k, depth=0.42 * k, location=(0, 0.005, hz - 0.17))
    o = bpy.context.object; o.data.materials.append(MAT["saia_azul"]); grupo("saia_lapis", [o], "quadris")
    bpy.ops.mesh.primitive_cone_add(vertices=18, radius1=0.3 * k, radius2=0.135 * k, depth=0.48 * k, location=(0, 0.005, hz - 0.17))
    o = bpy.context.object; o.data.materials.append(MAT["vestido"]); grupo("vestido", [o], "quadris")
    grupo("alcas", [caixa((0.022, 0.2 * k, 0.01), (s * 0.07 * k, 0.0, cz + 0.08), MAT["vestido"]) for s in (-1, 1)], "peito")
    hc = b.centro; rz = b.raios[2]
    grupo("chapeu", [cilindro(0.27 * k, 0.012, hc + Vector((0, 0.0, rz * 0.82)), MAT["palha"], lados=16),
                     cilindro(0.15 * k, 0.1, hc + Vector((0, 0.0, rz * 0.9 + 0.05)), MAT["palha"], lados=12),
                     cilindro(0.152 * k, 0.025, hc + Vector((0, 0.0, rz * 0.9 + 0.02)), MAT["estampa"], lados=12)], "cabeca")
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1, location=hc + Vector((0, 0.005, rz * 0.35)))
    o = bpy.context.object; o.scale = (b.raios[0] * 1.2, b.raios[1] * 1.22, rz * 0.95); o.data.materials.append(MAT["gorro"])
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.05], context="VERTS"); bm.to_mesh(o.data); bm.free()
    grupo("gorro", [o, esfera(0.045, hc + Vector((0, 0, rz * 1.35)), MAT["gorro"], sub=1),
                    toro(b.raios[0] * 1.18, 0.02, hc + Vector((0, 0.005, rz * 0.32)), MAT["gorro"], seg=(14, 4))], "cabeca")
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.25 * k, radius2=0.15 * k, depth=0.36 * k, location=(0, 0.005, hz - 0.13))
    o = bpy.context.object; o.data.materials.append(MAT["casaco"]); grupo("casaco", [o], "quadris")
    grupo("botoes_casaco", [esfera(0.011, (0.0, fy - 0.012, z), MAT["bota"]) for z in (cz - 0.02, bz + 0.03, bz - 0.06)], "coluna")
    for nome, mt in (("cachecol", MAT["cachecol"]), ("cachecol_rosa", MAT["cachecol_rosa"])):
        grupo(nome, [toro(0.07 * k, 0.034 * k, (0, -0.005, pz - 0.01), mt, (0.2, 0, 0), (12, 6)),
                     caixa((0.06 * k, 0.025, 0.2 * k), (0.035 * k, fy - 0.03, cz - 0.04), mt, rot=(0.1, 0, 0.1))], "peito")
    for nome in ("est_lua", "est_raio", "est_caveira"):
        o = plano((0.15 * k, 0.15 * k), (0, fy - 0.012, cz - 0.04), MAT[nome], rot=(math.pi / 2, 0, 0)); grupo(nome, [o], "peito")
    grupo("flanela_aberta", [caixa((0.06 * k, 0.02, 0.36 * k), (s * 0.1 * k, fy - 0.006, cz - 0.08), MAT["flanela"], rot=(0.06, 0, s * 0.12)) for s in (-1, 1)]
          + [caixa((0.05 * k, 0.014, 0.05 * k), (s * 0.06 * k, -0.07 * k, pz - 0.04), MAT["flanela"], rot=(0.3, 0, s * 0.5)) for s in (-1, 1)], "peito")
    grupo("corrente_calca", [cilindro(0.004, 0.2, (0.1 * k + 0.02 * math.sin(i), -0.06 * k, hz - 0.06 - i * 0.03), MAT["corrente"], lados=4, rot=(0, 1.2, 0.3)) for i in range(1)]
          + [toro(0.07 * k, 0.005, (0.1 * k, -0.05 * k, hz - 0.08), MAT["corrente"], (1.3, 0, 0.4), (10, 3))], "quadris")
    for lado in (".L", ".R"):
        pw = J["pulso" + lado]
        grupo("pulseiras", [toro(0.036 * k, 0.006, pw + Vector((0, 0, 0.03 + i * 0.016)), MAT[("gravata", "punho_preto")[i]], seg=(10, 3)) for i in range(2)], "antebraco" + lado)
    for s, lado in ((1, ".L"), (-1, ".R")):
        p0, p1 = J["tornozelo" + lado], J["pe" + lado]
        cen = Vector(((p0.x + p1.x) / 2, (p0.y + p1.y) / 2 - 0.01 * k, 0.012))
        for nome, mt in (("sola_branca", MAT["branco"]), ("sola_escura", MAT["bota"])):
            grupo(nome, [caixa((0.1 * k, 0.215 * k, 0.026), cen, mt)], "pe" + lado)

for b in (garoto, garota): detalhes(b)

celular = caixa((0.05, 0.01, 0.1), (0, 0, 0), material("cel", "#141414"))
caixa((0.044, 0.002, 0.09), (0, -0.006, 0), material("cel_tela", "#a9cbff", emissao=2.5)).parent = celular
garoto.no_osso(celular, "mao.R")
celular.location = (0.0, 0.0, 0.0)

# =============== lugares (cada um longe do outro em X) ===============
LUGAR = {"rua": 0, "corredor": 300, "beco": 600, "escola": 900, "tvs": 1200, "agua": 1500,
         "quarto": 1800, "estacao": 2100, "ponto": 2400, "terraco": 2700, "praia": 3000,
         "escritorio": 3300, "sala": 6000, "parque": 3900, "loja": 4200, "neve": 4500,
         "biblioteca": -300, "fliperama": -600, "quadra": -900, "cozinha": -1200,
         "metro": -1500, "cinema": -1800, "estufa": -2100}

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

def escritorio(X):  # escritório de dia: mesas com monitor, cadeiras, janelões da cidade, painéis de luz, planta, bebedouro
    plano((10, 14), (X, 0, 0), tecido("carpete_e", ruido("#6a6e74", 0.12, 32, 32), 4))
    plano((10, 14), (X, 0, 2.8), material("forro_es", "#e4e2dc"), rot=(math.pi, 0, 0))
    par = material("par_es", "#e8e4dc", rugosidade=0.9)
    caixa((0.1, 14, 2.8), (X - 5, 0, 1.4), par); caixa((10, 0.1, 2.8), (X, 7, 1.4), par)
    vid = material("vidro_es", "#cfe6f6", emissao=2.0)
    caixa((0.05, 14, 2.0), (X + 5, 0, 1.5), vid)
    for y in range(-7, 8, 2): caixa((0.15, 0.15, 2.8), (X + 4.95, y, 1.4), material("pilar_es", "#9aa0a8"))
    mesa = material("mesa_es", "#cbb89a", rugosidade=0.5); met = material("met_es", "#3a3c40", rugosidade=0.4)
    tela = material("tela_es", img=imagem("tela_es", ruido("#5a8ac8", 0.25, 16, 10)), emissao=1.5)
    for ix in (-2.6, 0.0, 2.6):
        for iy in (-3.5, -1.0, 1.5, 4.0):
            caixa((1.4, 0.7, 0.04), (X + ix, iy, 0.74), mesa)
            for sx in (-0.65, 0.65): caixa((0.04, 0.6, 0.72), (X + ix + sx, iy, 0.36), met)
            caixa((0.5, 0.04, 0.32), (X + ix, iy + 0.22, 0.98), met); caixa((0.44, 0.02, 0.26), (X + ix, iy + 0.2, 0.99), tela)
            caixa((0.06, 0.06, 0.18), (X + ix, iy + 0.26, 0.84), met); caixa((0.38, 0.13, 0.02), (X + ix, iy - 0.05, 0.77), met)
            caixa((0.45, 0.45, 0.07), (X + ix, iy - 0.6, 0.47), material("cad_es", "#2a2e3a")); caixa((0.45, 0.06, 0.5), (X + ix, iy - 0.82, 0.75), material("cad_es2", "#2a2e3a"))
            cilindro(0.03, 0.4, (X + ix, iy - 0.6, 0.22), met, lados=6)
    for y in range(-6, 7, 3):
        for x in (-2.6, 0, 2.6):
            caixa((1.2, 0.6, 0.02), (X + x, y, 2.79), material("painel_es", "#ffffff", emissao=3))
            luz("AREA", (X + x, y, 2.7), 50, "#f4f6ff", alcance=10, size=1.2)
    cilindro(0.18, 0.4, (X - 4.4, 6.2, 0.2), material("vaso_es", "#5a5a5a"))
    for i in range(6): esfera(0.2, (X - 4.4 + R0(), 6.2 + R0(), 0.55 + i * 0.12), material("planta_es", img=imagem("planta_es", folhas("#3f6a35"))))
    caixa((0.35, 0.35, 1.0), (X - 4.6, 4.5, 0.5), material("bebedouro", "#e4e4e4")); cilindro(0.15, 0.4, (X - 4.6, 4.5, 1.2), material("galao", "#9fd0ff", alfa=0.6))
    luz("SUN", (X, 0, 10), 1.2, "#fff4e0", alcance=999, rot=(math.radians(60), 0, math.radians(-90)), angle=math.radians(8))

def sala_aula(X):  # sala de aula: carteiras, lousa verde com giz, janelas com sol, mesa do professor
    plano((8, 9), (X, 0, 0), material("piso_sa", img=imagem("piso_sa", tabua("#b08a5a")), escala=(8, 9)))
    plano((8, 9), (X, 0, 3.0), material("forro_sa", "#ecebe4"), rot=(math.pi, 0, 0))
    par = material("par_sa", "#e6dcc4", rugosidade=0.9); barra = material("barra_sa", "#8a7a5a")
    caixa((8, 0.1, 3), (X, 4.5, 1.5), par); caixa((0.1, 9, 3), (X - 4, 0, 1.5), par); caixa((8, 0.1, 3), (X, -4.5, 1.5), par)
    for p_ in ((X - 3.95, 0, 0.5, (0.12, 9, 1.0)), (X, 4.45, 0.5, (8, 0.12, 1.0))): caixa(p_[3], (p_[0], p_[1], p_[2]), barra)
    lousa = np.zeros((48, 128, 3), np.float32) + cor("#2f4a3a")
    for _ in range(9):
        y = int(rng.integers(6, 42)); x0 = int(rng.integers(6, 60)); lousa[y, x0:x0 + int(rng.integers(20, 60))] = cor("#d8dcd0")
    caixa((3.6, 0.05, 1.3), (X, 4.42, 1.7), material("lousa", img=imagem("lousa", lousa)))
    caixa((3.8, 0.1, 0.06), (X, 4.38, 1.02), material("calha", "#7a6a4a"))
    caixa((0.1, 9, 0.9), (X + 4, 0, 0.45), par); caixa((0.1, 9, 0.6), (X + 4, 0, 2.7), par)
    vid = material("vidro_sa", "#ffb070", emissao=3.5)
    for y in np.arange(-3.5, 4, 1.75):
        v_ = caixa((0.05, 1.5, 1.4), (X + 4.3, y, 1.65), vid); v_.visible_shadow = False
        caixa((0.14, 0.15, 3), (X + 4, y + 0.85, 1.5), par); caixa((0.12, 1.5, 0.06), (X + 4, y, 1.65), par)  # pilar e travessa: fazem as faixas de luz
    cortina = material("cortina", "#d8c8a8")
    for y in np.arange(-3.5, 4, 1.75):  # cortina bege juntada no canto de cada janela
        caixa((0.06, 0.3, 2.0), (X + 3.9, y - 0.6, 1.9), cortina)
    luz("SUN", (X, 0, 10), 6.0, "#ff9a4a", alcance=999, rot=(0, math.radians(80), math.radians(18)), angle=math.radians(1.5))
    luz("AREA", (X - 3.0, 0, 2.2), 60, "#6a7ab8", alcance=12, rot=(0, math.pi / 2, 0), size=5)  # fundo frio, contraste
    mad = material("mad_sa", "#c9a46e", rugosidade=0.5); met = material("met_sa", "#4a4c50", rugosidade=0.4)
    for ix in (-2.4, -0.8, 0.8, 2.4):
        for iy in (-2.8, -1.4, 0.0, 1.4):
            caixa((0.6, 0.45, 0.03), (X + ix, iy, 0.72), mad)
            for sx in (-0.27, 0.27): caixa((0.03, 0.4, 0.71), (X + ix + sx, iy, 0.355), met)
            caixa((0.4, 0.38, 0.03), (X + ix, iy - 0.45, 0.44), mad); caixa((0.4, 0.03, 0.35), (X + ix, iy - 0.65, 0.65), mad)
    caixa((1.4, 0.7, 0.75), (X - 1.5, 3.3, 0.38), mad)


def parque(X):  # parque no verão: gramado, balanço, escorregador, árvores, banco, caminho, céu azul e sol forte
    plano((60, 60), (X, 0, 0), material("gr_pq", img=imagem("gr_pq", ruido("#6f9a44", 0.3, 32, 32)), escala=(30, 30)))
    plano((2.4, 60), (X, 0, 0.004), material("caminho", img=imagem("caminho", ruido("#cdbb94", 0.15, 16, 16)), escala=(2, 40)))
    met = material("met_pq", "#c84a3a", rugosidade=0.4); cor_ = material("corrente", "#6a6a6a")
    bx, by = X + 4, 3
    for sx in (-1.6, 1.6):
        for sy in (-0.7, 0.7): cilindro(0.06, 2.6, (bx + sx, by + sy * 0.6, 1.25), met, lados=8, rot=(sy * 0.35, 0, 0))
    cilindro(0.06, 3.4, (bx, by, 2.45), met, lados=8, rot=(0, math.pi / 2, 0))
    for sx in (-0.7, 0.7):
        for dx in (-0.2, 0.2): cilindro(0.01, 1.9, (bx + sx + dx, by, 1.5), cor_, lados=4)
        caixa((0.5, 0.2, 0.04), (bx + sx, by, 0.55), material("assento", "#2a2a2a"))
    caixa((0.6, 2.6, 0.06), (X - 4, 3, 0.8), material("escorr", "#2f7ad6", rugosidade=0.3), rot=(0.55, 0, 0))
    caixa((0.8, 0.8, 1.5), (X - 4, 4.4, 0.75), material("torre", "#e8c33a"))
    tronco = material("tronco_pq", "#5a4232"); fol = material("fol_pq", img=imagem("fol_pq", folhas("#4f8a3a")))
    for px, py in [(-6, -4), (6, -6), (-7, 8), (7, 9), (-9, 2), (9, 2)]:
        cilindro(0.22, 3.6, (X + px, py, 1.8), tronco, lados=6)
        for j in range(5): esfera(1.3 + rng.random() * 0.5, (X + px + rng.uniform(-0.9, 0.9), py + rng.uniform(-0.9, 0.9), 4 + rng.uniform(-0.3, 1.2)), fol, sub=1)
    mad = material("mad_pq", "#8a6040")
    caixa((1.6, 0.4, 0.05), (X - 2, -2, 0.45), mad); caixa((1.6, 0.05, 0.4), (X - 2, -1.8, 0.7), mad)
    luz("SUN", (X, 0, 10), 4.0, "#fff2d6", alcance=999, rot=(math.radians(40), 0, math.radians(30)), angle=math.radians(2))

def loja(X):  # loja de conveniência à noite: prateleiras coloridas, geladeiras acesas, balcão, letreiro neon
    plano((8, 10), (X, 0, 0), material("piso_lj", img=imagem("piso_lj", ladrilho(a1="#e8e6e0", a2="#d0cec8")), escala=(8, 10), rugosidade=0.2))
    plano((8, 10), (X, 0, 2.8), material("forro_lj", "#f0f0ee"), rot=(math.pi, 0, 0))
    par = material("par_lj", "#f2f0ea")
    caixa((0.1, 10, 2.8), (X - 4, 0, 1.4), par); caixa((8, 0.1, 2.8), (X, 5, 1.4), par)
    prod = np.zeros((32, 64, 3), np.float32)
    pal = ["#d93a3a", "#3a8ad9", "#e8c33a", "#3ab86a", "#f08a3a", "#9a4ad9", "#f4f4f0"]
    for y in range(0, 32, 8):
        x = 0
        while x < 64:
            w = int(rng.integers(3, 7)); prod[y + 1:y + 8, x:x + w - 1] = cor(pal[int(rng.integers(0, len(pal)))]) * (0.8 + 0.3 * rng.random()); x += w
    mp = material("produtos", img=imagem("produtos", prod[::-1]))
    for ix in (-1.6, 0.4):
        caixa((0.5, 4.0, 1.6), (X + ix, 1.0, 0.8), material("gondola", "#d8d8d4"))
        for s_ in (-1, 1): caixa((0.02, 3.9, 1.4), (X + ix + s_ * 0.26, 1.0, 0.85), mp)
    gel = material("geladeira", "#eaf6ff", emissao=2.2)
    for y in np.arange(-3, 4.5, 1.1):
        caixa((0.6, 1.0, 2.0), (X - 3.65, y, 1.0), material("gel_corpo", "#c8ccd0")); caixa((0.03, 0.9, 1.8), (X - 3.34, y, 1.05), gel)
    luz("AREA", (X - 3.2, 0.5, 1.2), 150, "#eaf6ff", alcance=10, rot=(0, math.pi / 2, 0), size=6)
    caixa((1.8, 0.6, 1.0), (X + 2.6, -3.0, 0.5), material("balcao", "#8a5a3a")); caixa((0.35, 0.3, 0.3), (X + 2.6, -3.0, 1.15), material("caixa_reg", "#3a3a3a"))
    for y in range(-4, 5, 2):
        caixa((0.2, 1.4, 0.03), (X, y, 2.78), material("lamp_lj", "#ffffff", emissao=4))
        luz("AREA", (X, y, 2.7), 60, "#ffffff", alcance=10, size=1.4)
    caixa((8, 0.05, 2.8), (X, -5, 1.4), material("vitrine", "#0e1420", rugosidade=0.05))
    caixa((1.8, 0.04, 0.35), (X + 0.5, -4.95, 2.3), material("neon", "#ff4a8a", emissao=10))
    luz("POINT", (X + 0.5, -4.6, 2.3), 40, "#ff4a8a", alcance=6, shadow_soft_size=0.5)

def neve(X):  # rua com neve ao entardecer: chão branco, casas com telhado nevado, pinheiros, postes de luz quente, flocos
    plano((40, 60), (X, 0, 0), material("neve_chao", img=imagem("neve_chao", ruido("#e8eef4", 0.08, 32, 32)), escala=(10, 15), rugosidade=0.6))
    plano((5, 60), (X, 0, 0.004), material("rua_neve", img=imagem("rua_neve", ruido("#8a8e96", 0.15, 16, 16)), escala=(3, 30), rugosidade=0.4))
    tel = material("tel_neve", "#f4f6f8")
    for s_ in (-1, 1):
        for i, y in enumerate(range(18, -30, -12)):
            par = material(f"par_nv{s_}{i}", img=imagem(f"par_nv{s_}{i}", tabua(("#a85a4a", "#5a6a8a", "#c8a86a", "#6a8a6a")[i % 4])), escala=(3, 3))
            caixa((6, 6, 4), (X + s_ * 9, y, 2), par)
            forma = bmesh.new()
            v = [forma.verts.new(p) for p in [(-3.4, -3.3, 0), (3.4, -3.3, 0), (0, -3.3, 2.2), (-3.4, 3.3, 0), (3.4, 3.3, 0), (0, 3.3, 2.2)]]
            for fc in [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]: forma.faces.new([v[j] for j in fc])
            bmesh.ops.recalc_face_normals(forma, faces=forma.faces)
            me = bpy.data.meshes.new("tel"); forma.to_mesh(me); forma.free()
            t_ = bpy.data.objects.new("tel", me); cena.collection.objects.link(t_); t_.location = (X + s_ * 9, y, 4); t_.rotation_euler = (0, 0, math.pi / 2)
            me.materials.append(tel)
            for jz in (1.3,):
                for jy in (-1.5, 1.5): caixa((0.08, 1.0, 1.1), (X + s_ * 5.98, y + jy, jz + 0.4), material("jan_nv", "#ffcf7a", emissao=2.5))
    pin = material("pinheiro", img=imagem("pinheiro", folhas("#2f4a3a"))); nev = material("neve_top", "#f4f6f8")
    for i in range(10):
        px = X + (6.5 if i % 2 else -6.5) + rng.uniform(-0.5, 0.5); py = 16 - i * 5
        for j, (r, z) in enumerate(((1.3, 1.2), (1.0, 2.2), (0.7, 3.1))):
            bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=r, depth=1.4, location=(px, py, z)); bpy.context.object.data.materials.append(pin)
            bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=r * 0.6, depth=0.5, location=(px, py, z + 0.5)); bpy.context.object.data.materials.append(nev)
    for y in range(14, -30, -10):
        caixa((0.12, 0.12, 4.5), (X + 3.2, y, 2.25), material("poste_nv", "#2a2a2a"))
        esfera(0.2, (X + 3.2, y, 4.6), material("lamp_nv", "#ffe0a0", emissao=10))
        luz("POINT", (X + 3.2, y, 4.4), 180, "#ffcf8a", alcance=14, shadow_soft_size=0.4)
    luz("SUN", (X, 0, 10), 0.6, "#9ab0e0", alcance=999, rot=(math.radians(70), 0, math.radians(200)))
    global NEVE
    floco = material("floco", "#ffffff", emissao=0.8)
    NEVE = [(esfera(0.012 + 0.01 * rng.random(), (X, 0, 0), floco, sub=0), rng.uniform(-4, 4), rng.uniform(-6, 4), rng.uniform(0, 5), rng.uniform(0.3, 0.7)) for _ in range(160)]

# --- ambientes extras (X negativo; sem SUN, que acenderia todos os lugares) ---
def biblioteca(X):  # biblioteca de dia: estantes altas com lombadas coloridas, mesas longas, janelas altas
    plano((10, 12), (X, 0, 0), material("piso_bb", img=imagem("piso_bb", tabua("#8a6a4a")), escala=(10, 12)))
    plano((10, 12), (X, 0, 3.6), material("forro_bb", "#e8e0d0"), rot=(math.pi, 0, 0))
    par = material("par_bb", "#d8ccb4")
    caixa((10, 0.1, 3.6), (X, 6, 1.8), par); caixa((0.1, 12, 3.6), (X - 5, 0, 1.8), par)
    lomb = np.zeros((40, 64, 3), np.float32) + cor("#3a2a1e")
    pal = ["#8a2a2a", "#2a4a8a", "#3a6a3a", "#c8a040", "#6a3a6a", "#d8d0c0", "#2a2a2a", "#a85a2a"]
    for y0 in range(0, 40, 10):
        x = 0
        while x < 64:
            w = int(rng.integers(1, 4)); hh = int(rng.integers(6, 10))
            lomb[y0 + 10 - hh:y0 + 9, x:x + w] = cor(pal[int(rng.integers(0, len(pal)))]); x += w + (1 if rng.random() < 0.2 else 0)
    ml = material("livros", img=imagem("livros", lomb[::-1]))
    mad = material("mad_bb", "#5a3a24", rugosidade=0.6)
    for ix in (-3.6, -1.8, 2.6, 4.2):
        caixa((0.45, 3.4, 2.6), (X + ix, 3.6, 1.3), mad)
        for sx in (-1, 1): caixa((0.02, 3.3, 2.4), (X + ix + sx * 0.235, 2.6, 1.3), ml)
    for iy in (-1.2, -3.2):
        caixa((3.4, 0.9, 0.05), (X, iy, 0.76), mad)
        for sx in (-1.5, 1.5): caixa((0.08, 0.8, 0.74), (X + sx, iy, 0.37), mad)
        for sx in (-1, 0, 1): cilindro(0.05, 0.25, (X + sx, iy, 0.92), material("abaj_bb", "#2f5a3a"), lados=8); esfera(0.06, (X + sx, iy, 1.1), material("lamp_bb", "#fff0c0", emissao=6))
    vid = material("vid_bb", "#e8f0ff", emissao=3.0)
    for y in (-4.5, -2, 0.5, 3):
        caixa((0.05, 1.4, 2.4), (X + 5.0, y, 2.0), vid)
        luz("AREA", (X + 4.7, y, 2.0), 120, "#eef4ff", alcance=12, rot=(0, -math.pi / 2, 0), size=1.6)
    caixa((0.1, 12, 3.6), (X + 5.05, 0, 1.8), par).hide_render = True
    for y in (-3, 0, 3): luz("POINT", (X, y, 3.3), 45, "#fff2d8", alcance=9, shadow_soft_size=0.8)

def fliperama(X):  # fliperama à noite: máquinas com tela acesa, chão de carpete colorido, neon
    car = np.zeros((32, 32, 3), np.float32) + cor("#1a1430")
    for _ in range(40):
        x, y = rng.integers(0, 32, 2); car[y, x] = cor(["#ff4a8a", "#4af0ff", "#f0e04a"][int(rng.integers(0, 3))])
    plano((10, 12), (X, 0, 0), material("carp_fl", img=imagem("carp_fl", car), escala=(6, 7)))
    plano((10, 12), (X, 0, 3.0), material("forro_fl", "#101018"), rot=(math.pi, 0, 0))
    par = material("par_fl", "#1c1828")
    caixa((10, 0.1, 3), (X, 6, 1.5), par); caixa((0.1, 12, 3), (X - 5, 0, 1.5), par); caixa((0.1, 12, 3), (X + 5, 0, 1.5), par)
    cores = ["#ff4a8a", "#4af0ff", "#f0e04a", "#7aff6a", "#b06aff"]
    for i, y in enumerate(np.arange(-4, 5, 1.0)):
        for sx, rot in ((-4.4, math.pi / 2), (4.4, -math.pi / 2)):
            c = cores[(i + (sx > 0)) % len(cores)]
            caixa((0.8, 0.75, 1.8), (X + sx, y, 0.9), material(f"maq_fl{i}{sx}", "#22223a"))
            tela = np.zeros((12, 16, 3), np.float32) + cor(c) * 0.3
            tela[rng.integers(0, 12, 20), rng.integers(0, 16, 20)] = cor(c)
            caixa((0.02, 0.5, 0.42), (X + sx - math.copysign(0.41, sx), y, 1.3), material(f"tela_fl{i}{sx}", img=imagem(f"tela_fl{i}{sx}", tela), emissao=3))
            caixa((0.06, 0.7, 0.18), (X + sx - math.copysign(0.4, sx), y, 1.72), material(f"letr_fl{i}{sx}", c, emissao=6))
            luz("POINT", (X + sx - math.copysign(0.8, sx), y, 1.3), 10, c, alcance=3, shadow_soft_size=0.3)
    for sx in (-1, 1): caixa((0.05, 10, 0.05), (X + sx * 2.5, 0, 2.95), material(f"neon_fl{sx}", "#ff4a8a" if sx < 0 else "#4af0ff", emissao=12))
    luz("AREA", (X, 0, 2.8), 40, "#8a6aff", alcance=10, size=6)

def quadra(X):  # quadra de basquete no pôr do sol: piso pintado, cesta, alambrado, prédios recortados no laranja
    piso = np.zeros((64, 32, 3), np.float32) + cor("#b0583a")
    piso[[1, 62], :] = piso[:, [1, 30]] = cor("#f0ece0"); piso[31:33, :] = cor("#f0ece0")
    plano((14, 26), (X, 0, 0), material("piso_qd", img=imagem("piso_qd", piso), rugosidade=0.6))
    plano((60, 60), (X, 0, -0.01), material("asf_qd", img=imagem("asf_qd", ruido("#4a4644", 0.15, 32, 32)), escala=(20, 20)))
    met = material("met_qd", "#3a3a3e", rugosidade=0.4)
    for y in (11, -11):
        cilindro(0.08, 3.2, (X, y + math.copysign(0.9, y), 1.6), met, lados=8)
        caixa((1.8, 0.06, 1.1), (X, y, 3.2), material("tabela", "#f0f0f0", alfa=0.7))
        bpy.ops.mesh.primitive_torus_add(major_radius=0.23, minor_radius=0.015, location=(X, y - math.copysign(0.3, y), 2.9)); bpy.context.object.data.materials.append(material("aro", "#e05a2a"))
    ma = material("alambrado", "#5a5a60", alfa=0.3)
    for sx in (-7.5, 7.5): caixa((0.03, 28, 3.5), (X + sx, 0, 1.75), ma)
    sil = material("predio_qd", "#2a1e28")
    for i in range(12):
        caixa((rng.uniform(2, 4), rng.uniform(2, 4), rng.uniform(6, 16)), (X + rng.uniform(-14, 14), 22 + rng.uniform(0, 6), 0), sil)
    caixa((60, 0.1, 30), (X, 34, 15), material("ceu_qd", img=imagem("ceu_qd", np.linspace(cor("#ff8a4a"), cor("#5a3a6a"), 32)[:, None, :].repeat(4, 1)), emissao=1.5))
    luz("AREA", (X, 30, 6), 1500, "#ff9a5a", alcance=999, rot=(math.radians(-80), 0, 0), size=8)
    luz("AREA", (X, -8, 8), 300, "#7a7ab8", alcance=30, rot=(math.radians(30), 0, 0), size=12)

def cozinha(X):  # cozinha de casa de manhã: armários, bancada, geladeira, janela com sol, mesa
    plano((7, 7), (X, 0, 0), material("piso_cz", img=imagem("piso_cz", ladrilho(a1="#e8e0d0", a2="#c8bca8")), escala=(7, 7)))
    plano((7, 7), (X, 0, 2.7), material("forro_cz", "#f4f0e8"), rot=(math.pi, 0, 0))
    par = material("par_cz", "#e8dcc0"); azul = material("azulejo_cz", img=imagem("azulejo_cz", ladrilho(a1="#dfe8ec", a2="#c8d4da")), escala=(10, 2))
    caixa((7, 0.1, 2.7), (X, 3.5, 1.35), par); caixa((0.1, 7, 2.7), (X - 3.5, 0, 1.35), par)
    caixa((5, 0.05, 0.6), (X - 0.5, 3.42, 1.2), azul)
    arm = material("arm_cz", "#8aa88a", rugosidade=0.5); tampo = material("tampo_cz", "#d8d0c4", rugosidade=0.3)
    caixa((5, 0.6, 0.88), (X - 0.5, 3.1, 0.44), arm); caixa((5.05, 0.65, 0.04), (X - 0.5, 3.08, 0.9), tampo)
    caixa((5, 0.35, 0.7), (X - 0.5, 3.25, 1.95), arm)
    for i in range(8): caixa((0.1, 0.02, 0.02), (X - 2.6 + i * 0.6, 2.79, 0.75), material("puxador", "#d8d8d8"))
    caixa((0.8, 0.7, 1.9), (X + 2.7, 3.0, 0.95), material("gel_cz", "#f0f0f0", rugosidade=0.3))
    cilindro(0.15, 0.22, (X - 1.2, 3.0, 1.03), material("chaleira", "#d84a3a"), lados=10)
    caixa((1.4, 0.9, 0.04), (X - 0.6, 0.4, 0.75), material("mesa_cz", "#c8a878"));
    for sx in (-0.6, 0.6):
        for sy in (-0.35, 0.35): caixa((0.05, 0.05, 0.73), (X - 0.6 + sx, 0.4 + sy, 0.37), material("perna_cz", "#a8885a"))
    caixa((0.1, 7, 0.9), (X + 3.5, 0, 0.45), par); caixa((0.1, 7, 0.5), (X + 3.5, 0, 2.45), par)
    for y in (-2, 0.4):
        caixa((0.05, 1.6, 1.3), (X + 3.7, y, 1.55), material("vid_cz", "#fff4d8", emissao=3.0))
        caixa((0.12, 0.08, 1.3), (X + 3.5, y, 1.55), par)
    luz("AREA", (X + 6, -0.8, 3.5), 2500, "#ffe4b0", alcance=20, rot=(0, math.radians(-65), 0), size=3)
    luz("POINT", (X, 0, 2.5), 30, "#fff8ec", alcance=8, shadow_soft_size=1)

def metro(X):  # vagão de metrô à noite: bancos laterais, barras e alças, janelas escuras com luzes passando, luz fria
    plano((3.0, 16), (X, 0, 0), material("piso_mt", img=imagem("piso_mt", ruido("#5a5e66", 0.12, 16, 16)), escala=(3, 16), rugosidade=0.4))
    plano((3.0, 16), (X, 0, 2.3), material("forro_mt", "#d8dce0"), rot=(math.pi, 0, 0))
    par = material("par_mt", "#c8ccd0", rugosidade=0.35); banco = material("banco_mt", "#3a5a9a", rugosidade=0.6)
    met = material("met_mt", "#d0d4d8", rugosidade=0.15)
    for sx in (-1, 1):
        caixa((0.08, 16, 0.9), (X + sx * 1.5, 0, 0.45), par); caixa((0.08, 16, 0.5), (X + sx * 1.5, 0, 2.05), par)
        caixa((0.03, 16, 0.9), (X + sx * 1.52, 0, 1.35), material(f"jan_mt{sx}", "#0a0e18", rugosidade=0.05))
        for y in np.arange(-7, 8, 1.6): caixa((0.1, 0.12, 0.9), (X + sx * 1.48, y, 1.35), par)
        caixa((0.45, 15, 0.12), (X + sx * 1.2, 0, 0.45), banco); caixa((0.1, 15, 0.45), (X + sx * 1.42, 0, 0.7), banco)
        cilindro(0.018, 16, (X + sx * 0.75, 0, 1.95), met, lados=8, rot=(math.pi / 2, 0, 0))
        for y in np.arange(-7, 8, 0.6):
            cilindro(0.005, 0.18, (X + sx * 0.75, y, 1.85), material("alca_mt", "#e8e8e8"), lados=4)
            bpy.ops.mesh.primitive_torus_add(major_radius=0.045, minor_radius=0.008, location=(X + sx * 0.75, y, 1.72), rotation=(0, math.pi / 2, 0))
            bpy.context.object.data.materials.append(material("alca2_mt", "#f0e8c0"))
    for y in np.arange(-6, 7, 3): cilindro(0.02, 2.3, (X, y, 1.15), met, lados=8)
    for y in np.arange(-7, 8, 2):
        caixa((0.5, 1.2, 0.02), (X, y, 2.29), material("lamp_mt", "#f4faff", emissao=4)); luz("AREA", (X, y, 2.2), 25, "#eaf4ff", alcance=6, size=1)
    for sx in (-1, 1):
        caixa((0.02, 3, 0.05), (X + sx * 1.6, 2, 1.5), material(f"luz_fora{sx}", "#ffcf7a", emissao=8))
    caixa((3, 0.1, 2.3), (X, 8, 1.15), par); caixa((1.0, 0.04, 1.9), (X, 7.94, 0.95), material("porta_mt", "#a8acb0"))
    caixa((0.6, 0.02, 0.15), (X, 7.9, 2.05), material("painel_mt", "#ff6a2a", emissao=5))

def cinema(X):  # sala de cinema escura: fileiras de poltronas em degraus, tela grande acesa, luz de corredor
    plano((12, 16), (X, 0, 0), material("carp_cn", img=imagem("carp_cn", ruido("#3a1418", 0.15, 16, 16)), escala=(6, 8)))
    par = material("par_cn", "#1a1014")
    caixa((0.1, 16, 6), (X - 6, 0, 3), par); caixa((0.1, 16, 6), (X + 6, 0, 3), par); caixa((12, 0.1, 6), (X, -8, 3), par)
    plano((12, 16), (X, 0, 6), material("forro_cn", "#0a0608"), rot=(math.pi, 0, 0))
    tela = np.zeros((18, 32, 3), np.float32) + cor("#8ab0d8")
    tela[10:, :] = cor("#3a5a3a"); tela[3:7, 20:24] = cor("#fff4d0")
    caixa((9, 0.05, 4), (X, 7.8, 3.0), material("tela_cn", img=imagem("tela_cn", tela), emissao=2.5))
    luz("AREA", (X, 7.2, 3), 400, "#bcd4f0", alcance=20, rot=(math.radians(90), 0, 0), size=8)
    pol = material("poltrona", "#8a1a22", rugosidade=0.8)
    for i, y in enumerate(np.arange(4.5, -7, -1.1)):
        z = i * 0.25
        if z > 0: caixa((12, 1.1, z), (X, y, z / 2), material("degrau_cn", "#2a1418"))
        for x in np.arange(-4.5, 4.6, 0.62):
            if abs(x) < 0.5: continue
            caixa((0.5, 0.45, 0.12), (X + x, y, z + 0.42), pol); caixa((0.5, 0.12, 0.6), (X + x, y - 0.25, z + 0.7), pol)
        caixa((0.6, 0.6, 0.03), (X, y, z + 0.015), material("corredor_cn", "#4a2a2a"))
        for sx in (-0.4, 0.4): esfera(0.025, (X + sx, y, z + 0.05), material("led_cn", "#ffb060", emissao=8))
    luz("POINT", (X, 0, 0.3), 15, "#ffb060", alcance=10, shadow_soft_size=0.5)

def estufa(X):  # estufa de vidro com sol: plantas, vasos, bancadas, telhado de vidro com estrutura branca
    plano((10, 12), (X, 0, 0), material("piso_es2", img=imagem("piso_es2", ladrilho(a1="#b8a890", a2="#a89878")), escala=(10, 12)))
    est = material("est_es", "#f0f0ee", rugosidade=0.4); vid = material("vidro_es2", "#dff0e8", alfa=0.12)
    for sx in (-5, 5):
        caixa((0.03, 12, 3), (X + sx, 0, 1.5), vid)
        for y in np.arange(-6, 6.1, 1.5): caixa((0.08, 0.08, 3), (X + sx, y, 1.5), est)
    caixa((10, 0.03, 3), (X, 6, 1.5), vid)
    for y in np.arange(-6, 6.1, 1.5):
        for sx in (-1, 1): caixa((5.6, 0.08, 0.08), (X + sx * 2.5, y, 3.6), est, rot=(0, sx * 0.25, 0))
    for sx in (-1, 1): caixa((5.4, 12, 0.02), (X + sx * 2.5, 0, 3.6), vid, rot=(0, sx * 0.25, 0))
    mad = material("banc_es", "#8a6a4a"); vaso = material("vaso_es2", "#b8603a")
    fol = [material(f"fol_es{i}", img=imagem(f"fol_es{i}", folhas(c))) for i, c in enumerate(("#4f8a3a", "#3f7a4a", "#6a9a3a"))]
    for sx in (-3.5, 3.5):
        caixa((1.2, 10, 0.06), (X + sx, 0, 0.8), mad)
        for y in np.arange(-4.5, 4.6, 0.9):
            cilindro(0.16, 0.25, (X + sx, y, 0.95), vaso, lados=8)
            for j in range(3): esfera(0.18 + rng.random() * 0.1, (X + sx + R0(), y + R0(), 1.2 + j * 0.12), fol[j % 3], sub=1)
            if rng.random() < 0.3: esfera(0.05, (X + sx + R0(), y + R0(), 1.45), material("flor_es", ["#e85a8a", "#f0d04a", "#f4f4f4"][int(rng.integers(0, 3))]))
    for px, py in ((-1.5, 4.5), (1.8, 4.2), (0, -5)):
        cilindro(0.35, 0.5, (X + px, py, 0.25), vaso, lados=10)
        for j in range(6): esfera(0.4, (X + px + rng.uniform(-0.4, 0.4), py + rng.uniform(-0.4, 0.4), 0.8 + j * 0.25), fol[j % 3], sub=1)
    luz("AREA", (X + 6, -3, 8), 4000, "#fff0d0", alcance=30, rot=(math.radians(-25), math.radians(35), 0), size=4)
    luz("AREA", (X, 0, 3.4), 80, "#e8fff0", alcance=12, size=8)

quarto(LUGAR["quarto"]); estacao(LUGAR["estacao"]); ponto(LUGAR["ponto"]); terraco(LUGAR["terraco"]); praia(LUGAR["praia"])
escritorio(LUGAR["escritorio"]); sala_aula(LUGAR["sala"]); parque(LUGAR["parque"]); loja(LUGAR["loja"]); neve(LUGAR["neve"])
biblioteca(LUGAR["biblioteca"]); fliperama(LUGAR["fliperama"]); quadra(LUGAR["quadra"]); cozinha(LUGAR["cozinha"])
metro(LUGAR["metro"]); cinema(LUGAR["cinema"]); estufa(LUGAR["estufa"])

# =============== câmera, mundo ===============
cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); cena.collection.objects.link(cam); cena.camera = cam
cd.clip_start, cd.clip_end = 0.05, 400
preench = luz("POINT", (0, 0, 0), 6, "#fff1e2", alcance=4, shadow_soft_size=0.5)  # luz de preenchimento na câmera: rosto nunca fica preto
preench.data.use_shadow = False; preench.parent = cam; preench.location = (0.15, 0.25, 0)
mundo = bpy.data.worlds.new("mundo"); cena.world = mundo
fundo = mundo.node_tree.nodes["Background"]
NEBLINA = {"rua": (0.004, "#d8dce0"), "estacao": (0.02, "#dfe6ee"), "escritorio": (0.015, "#f0f2f6"), "quarto": (0.02, "#9fb0e0"),
           "corredor": (0.03, "#f0e0a0"), "sala": (0.035, "#ffd6a0"), "escola": (0.02, "#f0f4ff"), "beco": (0.045, "#c0c8e0"),
           "ponto": (0.04, "#c0d0e8"), "loja": (0.02, "#f0f0ff"), "parque": (0.006, "#e8f0ff"), "praia": (0.02, "#a0b0d0"),
           "terraco": (0.015, "#ffc8a0"), "neve": (0.035, "#d0dcf0"), "tvs": (0.03, "#ffe0c0"), "agua": (0.09, "#5ab0c8"), "biblioteca": (0.03, "#f0f4ff"), "fliperama": (0.05, "#b090ff"),
           "quadra": (0.006, "#ffb080"), "cozinha": (0.025, "#fff0d0"), "metro": (0.01, "#e0ecff"), "cinema": (0.06, "#a0b8e0"),
           "estufa": (0.03, "#f0fff0")}
def mira(pos, alvo, lente, rolagem=0.0):
    cam.location = pos; d = Vector(alvo) - Vector(pos)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); cam.rotation_euler.rotate_axis("Z", rolagem); cd.lens = lente
    cd.dof.use_dof = True; cd.dof.focus_distance = d.length
    cd.dof.aperture_fstop = 1.8 if lente >= 50 else (4.0 if lente >= 28 else 8.0)  # close = fundo bem desfocado

# =============== poses ===============
def andar(t, passo=1.7, amp=1.0):
    """Ciclo de caminhada: joelho dobra no balanço, pé rola, quadril sobe e desce e gira, tronco contra-gira,
    braço oposto à perna com antebraço atrasado, cabeça compensa. passo = passos completos por segundo."""
    p = t * passo * TAU; s, c = math.sin(p), math.cos(p)
    r = {}
    for lado, fase in ((".L", 0.0), (".R", math.pi)):
        sp, cp = math.sin(p + fase), math.cos(p + fase)
        r["coxa" + lado] = ((-0.42 * sp - 0.06) * amp, 0, 0)
        r["canela" + lado] = ((0.12 + 0.75 * max(0.0, cp) ** 1.4) * amp, 0, 0)  # dobra máxima quando a perna passa
        r["pe" + lado] = ((0.18 * max(0.0, sp) - 0.28 * max(0.0, -cp) * max(0.0, -sp)) * amp, 0, 0)  # calcanhar e ponta
        ar = -sp  # braço oposto
        r["braco" + lado] = (0.32 * ar * amp + 0.04, 0, (-0.12 if lado == ".L" else 0.12))
        r["antebraco" + lado] = (-0.3 - 0.28 * max(0.0, -math.sin(p + fase - 0.5)) * amp, 0, 0)
        r["mao" + lado] = (0.1 * math.sin(p + fase - 0.9), 0, 0)
        for d, cc in (("indicador", 0.4), ("medio", 0.45), ("anelar", 0.5), ("minimo", 0.55), ("polegar", 0.25)): r[d + lado] = (cc, 0, 0)
    r["quadris"] = (0.02, 0.09 * s * amp, 0.035 * c * amp)
    r["coluna"] = (0.05, -0.06 * s * amp, -0.02 * c * amp)
    r["peito"] = (0.02, -0.05 * s * amp, 0)
    r["cabeca_mov"] = (0.025 * math.cos(2 * p), 0.04 * s * amp, 0.02 * c)
    r["_z"] = 0.018 * math.cos(2 * p) * amp - 0.01
    return r

def parado(t, extra=None, fase=0.0):
    """Parado vivo: respiração no peito, peso trocando de perna, braços balançando de leve, dedos soltos, cabeça mexendo um pouco."""
    tt = t + fase
    peso = math.sin(tt * 0.55)
    r = {"quadris": (0, 0.02 * peso, 0.035 * peso), "coluna": (0.03 + 0.02 * math.sin(tt * 1.5), -0.015 * peso, -0.03 * peso),
         "peito": (0.02 * math.sin(tt * 1.5 + 0.4), 0, 0),
         "coxa.L": (-0.03, 0, -0.035 * peso), "coxa.R": (-0.03, 0, -0.035 * peso),
         "canela.L": (0.06 + 0.06 * max(0, -peso), 0, 0), "canela.R": (0.06 + 0.06 * max(0, peso), 0, 0),
         "braco.L": (0.03 + 0.025 * math.sin(tt * 0.9), 0, -0.1), "braco.R": (0.03 + 0.025 * math.sin(tt * 0.9 + 1.3), 0, 0.1),
         "antebraco.L": (-0.28 - 0.04 * math.sin(tt * 0.7), 0, 0), "antebraco.R": (-0.28 - 0.04 * math.sin(tt * 0.7 + 2), 0, 0),
         "mao.L": (0.08, 0, 0.05), "mao.R": (0.08, 0, -0.05),
         "cabeca_mov": (0.02 * math.sin(tt * 0.8), 0.03 * math.sin(tt * 0.45), 0.015 * math.sin(tt * 0.6)),
         "_z": -0.006 * abs(peso)}
    for lado in (".L", ".R"):
        for d, cc in (("indicador", 0.35), ("medio", 0.42), ("anelar", 0.5), ("minimo", 0.58), ("polegar", 0.2)):
            r[d + lado] = (cc + 0.06 * math.sin(tt * 1.1 + len(d)), 0, 0)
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


def p_escritorio(t, f):
    X = LUGAR["escritorio"]
    garoto.por((X - 0.35, -1.7, 0), -10); garota.por((X + 0.45, -1.55, 0), -40)
    garoto.pose(parado(t, {**cab(0, 0.35, 0), "braco.R": (-0.4, 0, 0.25), "antebraco.R": (-1.1, 0, 0)}))
    garota.pose(parado(t, {**cab(0.02, -0.4, 0), "braco.L": (-0.2, 0, -0.15), "antebraco.L": (-1.6, 0, 0)}, fase=2))
    garoto.expr("fala" if int(t * 7) % 3 else "sorriso"); garota.expr("feliz" if t > 1.1 else "sorriso")
    mira((X + 1.1 - t * 0.15, -4.6, 1.45), (X + 0.05, -1.6, 1.15), 28)

def p_escritorio_close(t, f):
    X = LUGAR["escritorio"]; garoto.por((X - 0.35, -1.7, 0), -10); garota.por((X + 0.45, -1.55, 0), -40)
    garoto.pose(parado(t, cab(0.08, 0.1, 0))); garota.pose(parado(t, cab(0, -0.4, 0), fase=2))
    garoto.expr("tedio" if t < 0.9 else "pisca" if t < 1.0 else "meio_sorriso" if "meio_sorriso" in garoto.rostos else "sorriso")
    h = garoto.cabeca_mundo(); mira((h.x + 0.25, h.y - 1.28, h.z), (h.x, h.y, h.z), 58)

def p_sala(t, f):
    X = LUGAR["sala"]
    garota.por((X + 3.2, 0.6, 0), -60)
    garota.pose(parado(t, {**cab(-0.05, -0.2 + 0.35 * min(1, t / 1.5), 0)}))
    d = min(t, 1.6); garoto.por((X + 0.4 + d * 0.9, -2.6 + d * 0.95, 0), 137)
    garoto.pose({**andar(t, 1.5, 0.85 if t < 1.6 else 0.0), **cab(0, -0.25, 0)} if t < 1.6 else parado(t, cab(0, -0.25, 0)))
    garota.expr("olha_lado" if t < 1.2 else "surpresa"); garoto.expr("neutro" if t < 1.2 else "sorriso")
    mira((X - 2.2, -3.6, 1.65), (X + 2.0, -0.2, 1.1), 24)

def p_sala_close(t, f):
    X = LUGAR["sala"]; garota.por((X + 3.2, 0.6, 0), -100); garoto.por((X + 1.84, -1.08, 0), 137)
    garota.pose(parado(t, {**cab(0.12, 0.05, 0.08), "braco.R": (-0.6, 0, 0.3), "antebraco.R": (-1.8, 0, 0)})); garoto.pose(parado(t, cab(0, -0.2, 0)))
    garota.expr("corado"); garoto.expr("sorriso")
    h = garota.cabeca_mundo(); mira((h.x - 1.25, h.y - 0.3, h.z), (h.x, h.y, h.z), 58)

def p_parque(t, f):
    X = LUGAR["parque"]; y = 3 - t * 1.25
    garoto.por((X - 0.4, y, 0), 0); garota.por((X + 0.42, y - 0.1, 0), 0)
    garoto.pose({**andar(t, 1.7), **cab(0, 0.3, 0)}); garota.pose({**andar(t + 0.27, 1.7), **cab(0.03, -0.3, 0)})
    garoto.expr("fala" if int(t * 6) % 2 else "sorriso"); garota.expr("feliz")
    mira((X + 0.5, y - 3.6, 0.7), (X, y, 1.15), 26)

def p_parque_close(t, f):
    X = LUGAR["parque"]; y = 0.4
    garoto.por((X - 0.4, y, 0), 0); garota.por((X + 0.42, y - 0.1, 0), 0)
    garoto.pose(parado(t, {**cab(0.08 * math.sin(t * 11), 0.25, 0.06 * math.sin(t * 11)), "braco.L": (-0.4, 0, -0.3), "antebraco.L": (-1.6, 0, 0)}))
    garota.pose(parado(t, cab(0, -0.35, 0), fase=1)); garoto.expr("feliz"); garota.expr("sorriso")
    h = garoto.cabeca_mundo(); mira((h.x + 0.45, h.y - 1.22, h.z - 0.02), (h.x, h.y, h.z), 56)

def p_loja(t, f):
    X = LUGAR["loja"]
    garoto.por((X - 2.9, 0.3, 0), 90 - 20); garota.por((X - 0.55, -1.6, 0), -30)
    garoto.pose(parado(t, {**cab(0.1, -0.5 + 0.6 * min(1, t / 1.2), 0), "braco.L": (-1.2, 0, -0.2), "antebraco.L": (-0.4, 0, 0)}))
    garota.pose(parado(t, {**cab(0, 0.5, 0), "braco.R": (-0.3, 0, 0.2), "antebraco.R": (-1.4, 0, 0)}, fase=3))
    garoto.expr("neutro" if t < 1.2 else "surpresa"); garota.expr("maroto")
    mira((X + 1.6, -3.9, 1.6), (X - 1.6, 0.0, 1.1), 22)

def p_neve(t, f):
    X = LUGAR["neve"]; y = 6 - t * 1.0
    garoto.por((X - 0.38, y, 0), 0); garota.por((X + 0.4, y + 0.05, 0), 0)
    garoto.pose({**andar(t, 1.4, 0.8), **cab(0, 0.3, 0)}); garota.pose({**andar(t + 0.3, 1.4, 0.8), **cab(0.05, -0.25, 0)})
    garoto.expr("sorriso"); garota.expr("fala" if int(t * 6) % 2 else "sorriso")
    for o, bx, by, bz, vel in NEVE: o.location = (X + bx, y + by, (bz - t * vel) % 5)
    mira((X + 0.3, y - 4.2, 1.2), (X, y, 1.25), 26)

def p_neve_close(t, f):
    X = LUGAR["neve"]; y = 3.4
    garoto.por((X - 0.38, y, 0), 0); garota.por((X + 0.4, y + 0.05, 0), 0)
    garota.pose(parado(t, {**cab(-0.15, -0.2, 0), "braco.L": (-0.7, 0, -0.2), "antebraco.L": (-1.3, 0, 0)}))
    garoto.pose(parado(t, cab(0, 0.3, 0), fase=2)); garota.expr("fechado" if t < 0.7 else "feliz"); garoto.expr("sorriso")
    for o, bx, by, bz, vel in NEVE: o.location = (X + bx, y + by, (bz - t * vel) % 5)
    h = garota.cabeca_mundo(); mira((h.x - 0.35, h.y - 1.25, h.z - 0.05), (h.x, h.y, h.z), 56)

def p_biblioteca(t, f):
    X = LUGAR["biblioteca"]
    garota.por((X - 0.2, 0.9, 0), 90); garoto.por((X + 1.6 - min(t, 1.3) * 0.7, 0.4, 0), 90 + 180 - 20)
    garota.pose(parado(t, {**cab(0.25 - 0.3 * min(1, t / 1.6), 0.3 * min(1, t / 1.6), 0), "braco.L": (-1.1, 0, -0.1), "antebraco.L": (-1.4, 0, 0),
                            "braco.R": (-0.9, 0, 0.1), "antebraco.R": (-1.5, 0, 0)}))
    garoto.pose({**andar(t, 1.4, 0.7), **cab(0, -0.3, 0)} if t < 1.3 else parado(t, cab(0.05, -0.3, 0), fase=1))
    garota.expr("neutro" if t < 1.3 else "corado"); garoto.expr("sorriso")
    mira((X + 1.2, -2.2, 1.25), (X + 0.5, 0.7, 0.9), 30)

def p_fliperama(t, f):
    X = LUGAR["fliperama"]
    garoto.por((X + 3.75, -0.1, 0), 90); garota.por((X + 3.2, 0.75, 0), 120)
    garoto.pose(parado(t, {**cab(0.15, 0, 0), "braco.L": (-1.2, 0, -0.1), "antebraco.L": (-0.6, 0, 0), "braco.R": (-1.2, 0, 0.1),
                           "antebraco.R": (-0.6 - 0.15 * math.sin(t * 14), 0, 0)}))
    garota.pose(parado(t, {**cab(0.1, -0.35, 0), "braco.R": (-0.4, 0, 0.3), "antebraco.R": (-1.7, 0, 0)}, fase=2))
    garoto.expr("bravo" if int(t * 3) % 2 else "surpresa"); garota.expr("feliz")
    h = garoto.cabeca_mundo(); mira((h.x + 0.35, h.y - 1.4, h.z + 0.02), (h.x + 0.05, h.y, h.z - 0.05), 44)

def p_quadra(t, f):
    X = LUGAR["quadra"]; y = 2 + t * 0.6
    garoto.por((X - 0.4, y, 0), 180); garota.por((X + 0.4, y + 0.1, 0), 180)
    garoto.pose({**andar(t, 1.3, 0.75), **cab(0, -0.3, 0)}); garota.pose({**andar(t + 0.3, 1.3, 0.75), **cab(0.05, 0.3, 0)})
    garoto.expr("fala" if int(t * 6) % 2 else "sorriso"); garota.expr("sorriso")
    mira((X + 0.6, y + 3.4, 0.75), (X, y, 1.0), 26)

def p_cozinha(t, f):
    X = LUGAR["cozinha"]
    garota.por((X - 1.2, 2.45, 0), 180 + 10); garoto.por((X + 0.6, 1.4, 0), 120)
    garota.pose(parado(t, {**cab(0.1, -0.5 * min(1, t / 1.0), 0), "braco.R": (-0.8, 0, 0.2), "antebraco.R": (-1.2, 0, 0)}))
    garoto.pose(parado(t, {**cab(0.12 * math.sin(t * 2), 0.3, 0), "braco.L": (-0.3, 0, -0.2), "antebraco.L": (-1.8, 0, 0)}, fase=1))
    garota.expr("neutro" if t < 1 else "feliz"); garoto.expr("pisca" if 0.9 < t < 1.0 else "sorriso")
    mira((X + 2.4, -1.6, 1.35), (X - 0.3, 1.9, 0.95), 26)

def p_metro(t, f):
    X = LUGAR["metro"]; balanco = 0.02 * math.sin(t * 3.1)
    garoto.por((X - 0.7, -0.3, 0), 90); garota.por((X - 0.65, 0.75, 0), 90 + 15)
    garoto.pose(parado(t, {**cab(0.15, 0, balanco), "braco.L": (-2.7, 0, -0.1), "antebraco.L": (-0.2, 0, 0), "coluna": (0.03, 0, balanco)}))
    garota.pose(parado(t, {**cab(0.05, 0.45 * min(1, t / 1.3), 0), "braco.R": (-0.6, 0, 0.2), "antebraco.R": (-1.4, 0, 0)}, fase=2))
    garoto.expr("tedio" if t < 1.3 else "olha_lado"); garota.expr("neutro" if t < 1.3 else "sorriso")
    mira((X + 0.9, -2.6, 1.3), (X - 0.6, 0.3, 1.05), 26, rolagem=balanco)

def p_cinema(t, f):
    X = LUGAR["cinema"]
    garoto.por((X - 0.55, 3.4, 0.25), 180 + 8); garota.por((X + 0.55, 3.4, 0.25), 180 - 8)
    luzc = 0.5 + 0.5 * math.sin(t * 6)
    garoto.pose(parado(t, cab(-0.1, -0.25 * min(1, max(0, t - 0.8) / 0.6), 0))); garota.pose(parado(t, cab(-0.1, 0, 0), fase=1))
    garoto.expr("surpresa" if t < 0.8 else "corado"); garota.expr("feliz" if luzc > 0.5 else "sorriso")
    mira((X + 0.3, 5.9, 1.25), (X, 3.4, 1.0), 30)

def p_estufa(t, f):
    X = LUGAR["estufa"]; y = -3 + t * 0.8
    garoto.por((X - 0.35, y, 0), 180); garota.por((X + 0.4, y + 0.15, 0), 180)
    garoto.pose({**andar(t, 1.3, 0.7), **cab(0, -0.3, 0)}); garota.pose({**andar(t + 0.3, 1.3, 0.7), **cab(-0.1, 0.4, 0)})
    garoto.expr("sorriso"); garota.expr("feliz" if t > 0.8 else "surpresa")
    mira((X - 0.4, y + 3.6, 1.1), (X, y, 1.0), 28)

PLANOS = [  # (início, fim, plano, (cor do mundo, força))
    (0, 75, p_rua_largo, ("#cdd5d8", 1.0)), (75, 125, p_rua_garota, ("#cdd5d8", 1.0)), (125, 175, p_rua_garoto, ("#cdd5d8", 1.0)),
    (175, 240, p_estacao, ("#c8d0d8", 0.5)), (240, 285, p_estacao_close, ("#c8d0d8", 0.5)),
    (285, 350, p_escritorio, ("#e8eef4", 0.8)), (350, 395, p_escritorio_close, ("#e8eef4", 0.8)),
    (395, 460, p_quarto_largo, ("#0a0c18", 0.4)), (460, 505, p_quarto_close, ("#0a0c18", 0.4)),
    (505, 570, p_corredor_largo, ("#3a3420", 0.3)), (570, 615, p_corredor_close, ("#3a3420", 0.3)),
    (615, 680, p_sala, ("#3a3448", 0.5)), (680, 725, p_sala_close, ("#3a3448", 0.5)),
    (725, 790, p_escola, ("#e8eef2", 0.8)), (790, 835, p_escola_close, ("#e8eef2", 0.8)),
    (835, 900, p_beco_alto, ("#0a0d18", 0.6)), (900, 945, p_beco_close, ("#0a0d18", 0.6)),
    (945, 1010, p_ponto, ("#0c1018", 0.5)),
    (1010, 1075, p_loja, ("#0a0a12", 0.4)),
    (1075, 1140, p_parque, ("#8ec0f0", 1.2)), (1140, 1185, p_parque_close, ("#8ec0f0", 1.2)),
    (1185, 1255, p_praia, ("#0a1228", 0.5)),
    (1255, 1325, p_terraco, ("#e89a7a", 0.9)), (1325, 1370, p_terraco_close, ("#e89a7a", 0.9)),
    (1370, 1435, p_neve, ("#6a7aa8", 0.7)), (1435, 1480, p_neve_close, ("#6a7aa8", 0.7)),
    (1480, 1545, p_biblioteca, ("#d8e0ea", 0.6)),
    (1545, 1610, p_fliperama, ("#06040c", 0.2)),
    (1610, 1675, p_quadra, ("#d08a6a", 0.6)),
    (1675, 1740, p_cozinha, ("#f0e8d8", 0.7)),
    (1740, 1805, p_metro, ("#0a0e18", 0.3)),
    (1805, 1870, p_cinema, ("#04020a", 0.1)),
    (1870, 1935, p_estufa, ("#e8f4e8", 0.9)),
    (1935, 2000, p_tvs_largo, ("#050506", 0.2)), (2000, 2045, p_tvs_close, ("#050506", 0.2)),
    (2045, 2130, p_agua, ("#145566", 1.0)),
]
FIM = PLANOS[-1][1]
CORTES = sorted({a for a, b, fn, _ in PLANOS if a and fn.__name__.split("_")[1] != [p for p in PLANOS if p[1] == a][0][2].__name__.split("_")[1]})
ROUPA_PLANO = {"rua": ("moletom", "casual_f"), "estacao": ("trabalho_m", "trabalho_f"), "escritorio": ("trabalho_m", "trabalho_f"),
               "quarto": ("moletom", "casual_f"), "corredor": ("moletom", "casual_f"), "sala": ("uniforme_m", "uniforme_f"),
               "escola": ("uniforme_m", "uniforme_f"), "beco": ("moletom", "moletom_f"), "ponto": ("moletom", "moletom_f"),
               "loja": ("banda_caveira", "moletom_f"), "parque": ("verao_m", "verao_f"), "praia": ("verao_m", "verao_f"),
               "terraco": ("uniforme_m", "uniforme_f"), "neve": ("inverno_m", "inverno_f"), "tvs": ("moletom", "casual_f"),
               "agua": ("moletom", "uniforme_f"), "biblioteca": ("uniforme_m", "uniforme_f"),
               "fliperama": ("banda_raio", "moletom_f"), "quadra": ("banda_lua", "casual_f"), "cozinha": ("moletom", "casual_f"),
               "metro": ("moletom", "trabalho_f"), "cinema": ("banda_caveira", "casual_f"), "estufa": ("verao_m", "verao_f")}
print("CORTES", ",".join(map(str, CORTES)))

def vestir_cache(self, roupa):
    if getattr(self, "_roupa", None) != roupa: self.vestir(ROUPA[roupa]); self._roupa = roupa
def expr(self, nome): self.tex_rosto.image = self.rostos[nome]
Boneco.vestir_cache, Boneco.expr = vestir_cache, expr

# =============== render ===============
cena.render.engine = "BLENDER_EEVEE"
cena.eevee.taa_render_samples = 16
try: cena.eevee.use_raytracing = True
except Exception: pass
cena.render.resolution_x, cena.render.resolution_y, cena.render.resolution_percentage = 270, 480, 100
cena.render.filter_size = 0.6  # borda mais dura, cara de PS1
cena.render.fps = 30
cena.view_settings.view_transform = "AgX"
for _look in ("AgX - Medium High Contrast", "Medium High Contrast"):
    try: cena.view_settings.look = _look; break
    except Exception: pass
cena.view_settings.exposure = 0.6
cena.eevee.volumetric_tile_size = "8"; cena.eevee.volumetric_samples = 64; cena.eevee.shadow_pool_size = "1024"; cena.eevee.volumetric_end = 30
cena.eevee.use_volumetric_shadows = True
cena.render.image_settings.file_format = "PNG"
# neblina: caixa de volume presa à câmera (neblina no mundo é infinita e apaga o sol e o céu)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); _nb = bpy.context.object; _nb.scale = (36, 36, 36)
_nb.parent = cam; _nb.location = (0, 0, -16); _nb.visible_shadow = False
_mn = bpy.data.materials.new("neblina"); _nt = _mn.node_tree; _nt.nodes.remove(_nt.nodes["Principled BSDF"])
_vol = _nt.nodes.new("ShaderNodeVolumePrincipled"); _nt.links.new(_vol.outputs["Volume"], _nt.nodes["Material Output"].inputs["Volume"])
_nb.data.materials.append(_mn)

for f in (QUADROS or range(FIM)):
    for a, b, fn, (mc, forca) in PLANOS:
        if a <= f < b:
            fundo.inputs[0].default_value = (*cor(mc) ** 2.2, 1); fundo.inputs[1].default_value = forca
            garoto.arm.rotation_euler = (0, 0, 0); garota.arm.rotation_euler = (0, 0, 0)
            cena.eevee.use_raytracing = fn in (p_beco_alto, p_beco_close, p_escola, p_tvs_largo, p_ponto, p_praia, p_estacao, p_loja)
            ga, gb = ROUPA_PLANO.get(fn.__name__.split("_")[1], ("moletom", "casual_f"))
            garoto.vestir_cache(ga); garota.vestir_cache(gb)
            FEIXE.hide_render = fn is p_beco_close
            lugar_ = fn.__name__.split("_")[1]
            dens, cneb = NEBLINA.get(lugar_, (0.01, "#ffffff"))
            _vol.inputs["Density"].default_value = dens * 0.5; _vol.inputs["Anisotropy"].default_value = 0.6; _vol.inputs["Color"].default_value = (*cor(cneb) ** 2.2, 1)
            fn((f - a) / 30, f); break
    bpy.context.view_layer.update()
    cena.render.filepath = f"{SAIDA}/q{f:04d}.png"
    bpy.ops.render.render(write_still=True)

# Teste PS1 v2 no Blender (usuário, 25/12/2026): referência reel @lostclayfilms DhT7hcey9HU.
# Garoto e garota "boneca" low-poly (cabeça grande, dedos, cabelo em mechas), rosto pintado 256 px com expressões trocadas
# por quadro, roupa por cena, seis lugares do mesmo tipo do reel (rua de subúrbio, corredor amarelo, beco à noite com poste,
# corredor de escola, sala de TVs, debaixo d'água), vários planos de câmera. Tudo é posto quadro a quadro neste script.
# Uso: blender -b -P ps1_v2.py -- <pasta_quadros> [quadro ...]   (sem quadros = todos)
import bpy, bmesh, math, os, sys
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


def jeans_rasgado(w=32, h=64):  # jeans claro com rasgos (fios brancos e pele aparecendo)
    a = sarja("#4a6890", w, h)
    for (y0, x0, ww) in ((12, 6, 10), (18, 18, 8), (40, 8, 14), (46, 20, 7)):
        a[y0:y0 + 3, x0:x0 + ww] = cor("#e8e4dc"); a[y0 + 1, x0 + 1:x0 + ww - 1] = cor("#e8c2a4")
    return a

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

def estampa_extra(tipo):
    W = 48; a = np.zeros((W, W, 4), np.float32)
    def bloco(x, y, w, h, c):
        a[y:y + h, x:x + w, :3] = cor(c); a[y:y + h, x:x + w, 3] = 1
    if tipo == "monstro":  # monstrinho de pixel (desenho próprio)
        forma = ["..X.....X..", "...X...X...", "..XXXXXXX..", ".XX.XXX.XX.", "XXXXXXXXXXX", "X.XXXXXXX.X", "X.X.....X.X", "...XX.XX..."]
        for y, lin in enumerate(forma):
            for x, ch in enumerate(lin):
                if ch == "X": bloco(8 + x * 3, 12 + y * 3, 3, 3, "#3a3a44")
    else:  # punk: caveira + estrela + "letras" de bloco irregulares
        yy, xx = np.mgrid[0:W, 0:W]; cx, cy = 24, 27
        for k in range(5):
            ang = -math.pi / 2 + k * 2 * math.pi * 2 / 5; ang2 = -math.pi / 2 + (k + 1) * 2 * math.pi * 2 / 5
            for t in np.linspace(0, 1, 40):
                x = int(cx + 17 * ((1 - t) * math.cos(ang) + t * math.cos(ang2))); y = int(cy + 17 * ((1 - t) * math.sin(ang) + t * math.sin(ang2)))
                bloco(x, y, 1, 1, "#c8202a")
        d = np.hypot(xx - cx, (yy - cy) / 1.15); m = d < 8; a[m, :3] = cor("#e8e4dc"); a[m, 3] = 1
        for ox in (-4, 1): bloco(cx + ox, cy - 2, 3, 3, "#111111")
        bloco(cx - 3, cy + 6, 7, 3, "#e8e4dc")
        x = 4
        for w in (3, 5, 2, 4, 3, 5, 3, 4, 3):
            bloco(x, 2 + int(rng.integers(0, 3)), w, 6 + int(rng.integers(0, 3)), "#e8e4dc"); x += w + 1
        for x0 in (8, 14, 22, 30): bloco(x0, 44, 4, 1, "#e8e4dc")
    return a

def cruzes(base="#2a2830", w=32, h=32):  # meia-calça com cruzinhas
    a = malha(base, w, h)
    for y in range(4, h, 10):
        for x in range(4 + (y // 10 % 2) * 5, w, 10):
            a[y - 2:y + 3, x] = cor("#55525c"); a[y, x - 1:x + 2] = cor("#55525c")
    return a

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

def fios_ps1(c="#1c1512", brilho="#4a4658"):
    """Mecha estilo PS1: 16x32 px ampliada sem suavizar, faixas de fio em 4 tons, anel de brilho serrilhado, ponta clara."""
    w, h = 16, 32; yy, xx = np.mgrid[0:h, 0:w]; t = yy / h
    base, br = cor(c), cor(brilho)
    tons = [base * 0.45, base * 0.75, base, base * 0.6 + br * 0.5]
    col = rng.integers(0, 3, w)  # cada coluna é um fio com tom próprio
    idx = np.clip(col[None, :] + (t > 0.55).astype(int) - (t < 0.12).astype(int), 0, 2)
    a = np.stack([tons[i] for i in range(3)])[idx]
    anel = np.abs(t - 0.28 - 0.03 * np.sin(xx * 1.7)) < 0.045  # anel de brilho em zigue-zague
    a[anel] = tons[3]
    a[(xx == 0) | (xx == w - 1)] *= 0.55
    q = np.floor(np.clip(a, 0, 1) * 15 + 0.5) / 15
    return np.repeat(np.repeat(q, 4, 0), 4, 1)[::-1]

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
        pinta(el(cu, 0.365, 0.036, 0.02), "#f08f86", (0.4 if e.get("rubor") else 0.26) * (1 if garota else 0.5))
        if e.get("rubor"):
            for k in (-1, 0, 1): pinta((np.abs((u - cu - k * 0.014) + (v - 0.385) * 0.6) < 0.003) & el(cu, 0.385, 0.034, 0.02), "#d9605a")
    ab, pup, olhar = e.get("abertura", 1.0), e.get("pupila", 1.0), e.get("olhar", 0.0)
    if garota: ru, rv0, th, iru, irv = 0.064, 0.084, 0.032, 0.041, 0.068  # olho bem grande, cílio grosso (rosto do reel de referência)
    else: ru, rv0, th, iru, irv = 0.056, 0.064, 0.026, 0.036, 0.052
    for s in (-1, 1):
        cu, cv = 0.5 + s * (0.092 if garota else 0.086), 0.45
        rv = rv0 * ab
        tipo = e.get("olho", "aberto")
        if tipo == "feliz":
            curva(cu, cv - 0.005, 0.044, lambda x: 0.034 * (1 - x ** 2), 0.011 if garota else 0.008, tinta)
            if garota:
                for k in (0.75, 1.0): pinta((np.abs(u - cu - s * 0.046 * k) < 0.005) & (v > cv - 0.01 - 0.012 * k) & (v < cv + 0.004), tinta)
            continue
        if tipo == "fechado":
            curva(cu, cv - 0.012, 0.044, lambda x: -0.016 * (1 - x ** 2), 0.008 if garota else 0.0065, tinta)
            if garota:
                for k in (0.3, 0.7, 1.0): pinta(el(cu + s * k * 0.036, cv - 0.032 + 0.01 * k, 0.003, 0.009), tinta)
            continue
        x = (u - cu) / ru; xs = x * s
        topo = cv + rv * (0.95 - (0.45 if garota else 0.3) * x ** 2) + (0.008 if garota else 0.003) * xs
        base = cv - rv * (0.85 - 0.55 * x ** 2) + 0.004 * xs
        olho = (np.abs(x) < 1) & (v > base) & (v < topo)
        lid = topo - e.get("palpebra", 0.18 if garota else 0.26) * (topo - base) * 0.85
        branco = olho & (v < lid)
        sombra = (np.abs(x) < 1.15) & (v < base + 0.002) & (v > base - 0.03 + 0.012 * x ** 2) & (xs > -0.7)
        pinta(sombra, "#6a4038", 0.32)  # olheira funda
        pinta((np.abs(x) < 1.2) & (v > lid) & (v < topo + 0.03) & ~olho, "#7a4a44", 0.1)  # sombra de pálpebra
        pinta(branco, "#f7f2ec")
        ic = cu + olhar * 0.011
        iris = el(ic, cv - 0.006, iru * pup, irv * pup) & branco
        grad = np.clip((v - (cv - 0.05)) / 0.1, 0, 1)[..., None]
        c_ir = cor(e.get("iris_cor", iris_hex))
        a[iris] = (c_ir * 0.35 * grad + np.clip(c_ir * 1.9, 0, 1) * (1 - grad))[iris]
        pinta(iris & ~el(ic, cv - 0.006, (iru - 0.005) * pup, (irv - 0.007) * pup), cor(iris_hex) * 0.35)
        pinta(el(ic, cv - 0.004, 0.011 * pup * e.get("pupila_m", 1), 0.022 * pup * e.get("pupila_m", 1)) & branco, "#0e0808")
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
            pinta((xs > 0.1) & (xs < 1.02) & (np.abs(v - base) < 0.0045 + 0.003 * np.clip(xs, 0, 1)), tinta, 0.85)
            pinta((xs > 0.9) & (xs < 1.25) & (np.abs(v - (lid + 0.004 - (xs - 0.9) * 0.02)) < th * 0.7), tinta)  # pontinha de fora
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
    if e.get("sangue"):  # corte na testa escorrendo pelo lado do rosto + nariz sangrando
        sg = "#8a0c10"
        lado = e.get("sangue_lado", 1)
        cu0 = 0.5 + lado * 0.05
        pinta(el(cu0, 0.64, 0.03, 0.01), sg, 0.9)
        for k, (du_, comp) in enumerate(((0.0, 0.3), (0.018, 0.2), (-0.016, 0.14))):
            onda_ = 0.004 * np.sin((v - 0.6) * 60 + k)
            pinta((np.abs(u - (cu0 + lado * du_) - onda_) < 0.0055 - k * 0.001) & (v < 0.64) & (v > 0.64 - comp), sg, 0.85)
            pinta(el(cu0 + lado * du_, 0.64 - comp, 0.007, 0.009), sg, 0.9)
        pinta((np.abs(u - 0.5 - lado * 0.006) < 0.005) & (v < 0.395) & (v > 0.335), sg, 0.85)
        pinta((np.abs(u - 0.5 + lado * 0.025) < 0.004) & (v < 0.32) & (v > 0.26), sg, 0.8)
    if e.get("veias"):
        for s_ in (-1, 1):
            for k_ in range(5):
                ang = -0.9 + k_ * 0.45
                x_ = 0.5 + s_ * (0.09 + 0.06 * math.cos(ang)); y_ = 0.45 + 0.07 * math.sin(ang)
                pinta((np.abs((u - x_) * math.sin(ang) - (v - y_) * math.cos(ang) * s_) < 0.0035) & el(x_, y_, 0.035, 0.035), "#3a2440", 0.75)
    if e.get("hematoma"):
        pinta(el(0.5 - 0.1, 0.42, 0.04, 0.03), "#6a3a6a", 0.35); pinta(el(0.5 - 0.1, 0.42, 0.025, 0.018), "#4a2050", 0.3)
    if e.get("curativo"):
        cm = (np.abs((u - 0.6) * 0.8 + (v - 0.37) * 0.6) < 0.012) & (np.abs((u - 0.6) * 0.6 - (v - 0.37) * 0.8) < 0.03)
        pinta(cm, "#e8c8a0"); pinta(cm & (np.abs((u - 0.6) * 0.6 - (v - 0.37) * 0.8) < 0.01), "#d0a880")
    if e.get("suor"):
        pinta(el(0.5 + 0.16, 0.56, 0.008, 0.014), "#bfe4ff", 0.9); pinta(el(0.5 + 0.16, 0.57, 0.004, 0.006), "#ffffff")
    if e.get("sombra_medo"):  # linhas azuis de pavor na testa
        for k in range(5): pinta((np.abs(u - 0.43 - k * 0.035) < 0.004) & (v > 0.6) & (v < 0.7), "#4a5aa0", 0.55)
    if e.get("cicatriz"):  # risco fino na bochecha
        pinta((np.abs((u - 0.575) + (v - 0.37) * 0.35) < 0.0035) & (np.abs(v - 0.37) < 0.04), "#b07a6a", 0.9)
    if e.get("barba"):  # barba cheia baixa, bigode e costeleta, com pontinhos de pelo
        bc = cor(e["barba"]); r_ = np.random.default_rng(3)
        queixo = (v < 0.36 - 0.25 * du ** 2 * 6) & (np.abs(du) < 0.24) & ~el(0.5, 0.322, 0.03, 0.012)
        bigode = el(0.5, 0.345, 0.045, 0.011)
        mask = queixo | bigode | ((np.abs(du) > 0.17) & (np.abs(du) < 0.24) & (v < 0.5))
        ruido_ = r_.random((W, W)) < 0.75
        a[mask & ruido_] = bc * 0.85; a[mask & ~ruido_] = a[mask & ~ruido_] * 0.5 + bc * 0.5
    if e.get("sardas"):
        r_ = np.random.default_rng(7)
        for _ in range(26):
            su, sv = 0.5 + r_.choice((-1, 1)) * r_.uniform(0.04, 0.14), r_.uniform(0.36, 0.43)
            pinta(el(su, sv, 0.0035, 0.004), "#b5704f", 0.7)
    if garota:
        pinta(el(0.493, 0.4, 0.004, 0.006), "#d98c84"); pinta(el(0.507, 0.4, 0.004, 0.006), "#d98c84")
    else:
        pinta((np.abs(u - 0.509) < 0.005) & (v > 0.385) & (v < 0.44), "#a8705a", 0.8)
        pinta((np.abs(u - 0.5) < 0.012) & (np.abs(v - 0.383) < 0.0045), "#8a5a48", 0.9)
    b = e.get("boca", "reta"); mv = 0.322 if not garota else 0.325; lab = "#2a1614"
    if not garota and b == "gato": b = "meio"
    if b == "dentes":
        dm = (np.abs(u - 0.5) < 0.046) & (np.abs(v - mv) < 0.019)
        pinta(dm, "#f4eeea")
        pinta(dm & ((np.abs(v - mv) > 0.013) | (np.abs(u - 0.5) > 0.041)), lab)
        pinta(dm & (np.abs(v - mv) < 0.002), lab)
        for k in (-2, -1, 0, 1, 2): pinta(dm & (np.abs(u - 0.5 - k * 0.017) < 0.0025), lab)
    elif b == "w":
        curva(0.5, mv, 0.026, lambda x: 0.008 * np.abs(np.sin(x * 3.14159)) - 0.002, 0.0045, lab)
    elif b == "costura":
        curva(0.5, mv, 0.03, lambda x: 0 * x, 0.004, lab)
        for k in (-1, 1): pinta((np.abs(u - 0.5 - k * 0.03) < 0.004) & (np.abs(v - mv) < 0.012), lab)
    elif b == "biquinho":
        curva(0.5, mv, 0.02, lambda x: 0.006 * np.sin(x * 6.3) - 0.004 * (1 - x ** 2), 0.004, lab)
    elif b == "reta": curva(0.5, mv, 0.02 if garota else 0.026, lambda x: 0 * x, 0.0055, lab)
    elif b == "sorriso": curva(0.5, mv, 0.028, lambda x: 0.016 * x ** 2, 0.004, lab)
    elif b == "meio": curva(0.5, mv, 0.026, lambda x: 0.012 * np.clip(x, 0, 1) ** 2, 0.0055, lab)
    elif b == "triste": curva(0.5, mv, 0.022, lambda x: -0.014 * x ** 2, 0.004, lab)
    elif b == "onda": curva(0.5, mv, 0.034, lambda x: 0.007 * np.sin(x * 12.6), 0.0045, lab)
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
    "possuido": {"iris_cor": "#e8e8e8", "pupila_m": 0.0, "brilho": False, "palpebra": 0.1, "veias": True, "boca": "dentes", "sobrancelha": -0.8},
    "raiva": {"sobrancelha": -1.2, "palpebra": 0.45, "boca": "dentes"},
    "fofo": {"olho": "feliz", "boca": "w", "rubor": True},
    "sono": {"palpebra": 0.62, "boca": "reta", "olhar": -0.3},
    "dormindo": {"olho": "fechado", "boca": "reta"},
    "sangrando": {"palpebra": 0.4, "boca": "dentes", "sangue": True, "hematoma": True, "sobrancelha": -0.6},
    "machucado": {"palpebra": 0.3, "boca": "triste", "curativo": True, "hematoma": True},
    "medo": {"pupila_m": 0.45, "brilho": False, "boca": "onda", "suor": True, "sombra_medo": True, "sobrancelha": 0.8},
    "vazio": {"pupila_m": 0.6, "brilho": False, "palpebra": 0.4, "boca": "reta", "sangue": True, "sangue_lado": -1},
    "tedio": {"palpebra": 0.5, "boca": "onda", "olhar": 0.6},
    "emburrado": {"palpebra": 0.35, "sobrancelha": -0.6, "boca": "costura"},
    "bico": {"palpebra": 0.3, "boca": "biquinho", "rubor": True},
    "olha_lado": {"olhar": -1.2, "boca": "reta", "palpebra": 0.15},
}

# =============== personagens ===============
MAT_SOMBRA_PE = material("sombra_pe", "#000000", rugosidade=1.0, alfa=0.45)
PELE = "#efc9ab"
class Boneco:
    def __init__(self, nome, garota, perfil=None):
        self.nome, self.garota, self.perfil = nome, garota, perfil or {}
        k = self.perfil.get("k", 0.93 if garota else 1.0)
        self.pele_hex = self.perfil.get("pele", PELE); self.pele_nome = "pele_" + nome
        MAT[self.pele_nome] = material(self.pele_nome, self.pele_hex, rugosidade=0.75)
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
            if nome == "pele": nome = self.pele_nome
            if nome not in [m.name for m in mats]: mats.append(MAT[nome])
            idx.append([m.name for m in mats].index(nome))
        self.corpo.data.polygons.foreach_set("material_index", idx)
        for nome, objs in self.roupas.items():
            for o in objs: o.hide_render = nome not in roupa.get("pecas", [])
        if hasattr(self, "aneis"):  # anéis nas fronteiras pele/roupa e barra solta da blusa
            def usar(nome, m):
                for o in self.aneis[nome]:
                    o.hide_render = m is None
                    if m: o.data.materials[0] = MAT[self.pele_nome if m == "pele" else m]
            baixo = roupa.get("cintura") or roupa.get("bermuda") or roupa.get("coxa")
            tronco = roupa.get("tronco")
            usar("cos", baixo if baixo and baixo != tronco and baixo != "pele" else None)
            usar("barra", tronco if tronco and baixo != tronco and "vestido" not in roupa.get("pecas", []) and "casaco" not in roupa.get("pecas", []) else None)
            usar("manga", roupa.get("manga_curta"))
            braco_ = roupa.get("braco", roupa.get("manga_curta")); ante = roupa.get("antebraco")
            usar("punho", ante if ante and ante != "pele" else None)
            usar("meia", roupa.get("meia"))
            usar("bermuda", roupa.get("bermuda"))

    # ---- cabeça, rosto e cabelo ----
    def _cabeca(self, k):
        g = self.garota
        self.cab_hex = self.perfil.get("cabelo_cor", "#191519")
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
        self.tex_rosto = nt.nodes.new("ShaderNodeTexImage"); self.tex_rosto.interpolation = "Closest"
        nt.links.new(self.tex_rosto.outputs["Color"], pr.inputs["Base Color"])
        cab.data.materials.append(m)
        iris = self.perfil.get("iris", "#9a5a1c" if g else "#3a5a9a"); base_r = self.perfil.get("rosto", {})
        _args = (base_r, g, self.pele_hex, self.cab_hex, iris)
        class _Rostos(dict):
            def __missing__(d, n):
                d[n] = imagem(f"{self.nome}_{n}", rosto({**_args[0], **EXPR[n]}, *_args[1:])); return d[n]
        self.rostos = _Rostos()
        self.tex_rosto.image = self.rostos["neutro"]
        self.no_osso(cab, "cabeca"); self.partes.append(cab)
        pele = MAT[self.pele_nome]
        for s in (-1, 1):
            o = esfera(1, c + Vector((s * rx * 0.96, 0.01, -0.01)), pele, sub=1, esc=(0.016, 0.028, 0.038)); self.no_osso(o, "cabeca")
        # cabelo: calota + mechas grossas (solidify), sem projetar sombra no rosto
        mc = bpy.data.materials.new(self.nome + "_cabelo"); nt = mc.node_tree; pr = nt.nodes.get("Principled BSDF")
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = imagem(self.nome + "_fios", fios_ps1(self.cab_hex, self.perfil.get("brilho", "#55506a" if g else "#4b4a5c")))
        t.interpolation = "Closest"
        nt.links.new(t.outputs["Color"], pr.inputs["Base Color"]); pr.inputs["Roughness"].default_value = 1.0
        pr.inputs["Specular IOR Level"].default_value = 0.0
        self.mcab = mc
        c2 = self.perfil.get("cabelo_cor2")
        if c2:
            mc2 = bpy.data.materials.new(self.nome + "_cabelo2"); nt2 = mc2.node_tree; pr2 = nt2.nodes.get("Principled BSDF")
            t2 = nt2.nodes.new("ShaderNodeTexImage"); t2.image = imagem(self.nome + "_fios2", fios_ps1(c2, "#fff4d8")); t2.interpolation = "Closest"
            nt2.links.new(t2.outputs["Color"], pr2.inputs["Base Color"]); pr2.inputs["Roughness"].default_value = 1.0; pr2.inputs["Specular IOR Level"].default_value = 0.0
            self.mcab2 = mc2
        else: self.mcab2 = mc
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
        getattr(self, "cabelo_" + self.perfil.get("cabelo", "sofia" if g else "miguel"))()

    # ---- penteados (az 180 = frente/rosto, 0 = nuca; el 90 = topo; r = raio relativo ao crânio) ----
    def cabelo_miguel(self):
        R = lambda a, b: float(rng.uniform(a, b))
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


    def cabelo_sofia(self):  # hime longo: camadas que emolduram o rosto em degraus, franja varrida de lado, fios soltos no topo
        R = lambda a, b: float(rng.uniform(a, b))
        for az in np.arange(0, 360, 24):
            self.mecha([(az, 89, 1.0), (az + 6, 62, 1.1), (az + 10, 36, 1.15)], 0.0, 0.1, 0.0, curva=0.03)
        for camada, (raio, n, w) in enumerate(((1.1, 20, 0.1), (1.16, 16, 0.09))):
            for az in np.linspace(-118, 118, n) + camada * 4:
                self.mecha([(az, 60, raio - 0.05), (az + R(-3, 3), 20, raio), (az + R(-3, 3), -20, raio + 0.04)], 0.55 + R(0, 0.08) - camada * 0.06,
                           w, 0.0, curva=0.035, onda=0.006)
        for s_ in (-1, 1):  # degraus na frente: queixo, peito, cintura
            for d, fim, queda, w in ((38, -48, 0.0, 0.08), (48, -55, 0.18, 0.09), (58, -60, 0.4, 0.1), (68, -40, 0.55, 0.1)):
                az = 180 + s_ * d
                self.mecha([(az - s_ * 8, 76, 1.05), (az, 30, 1.15), (az + s_ * 2, -10, 1.14), (az, fim, 1.12)], queda, w, 0.0, curva=0.03)
        for off, fim in ((-36, 6), (-26, 0), (-16, -6), (-6, -10), (4, -4), (14, 8)):  # franja varrida da risca (az 205) para o lado
            self.mecha([(205, 90, 0.98), (190 + off * 0.4, 70, 1.07), (180 + off, 36, 1.09), (176 + off, fim, 1.07)], 0.0, 0.085, 0.0, curva=0.025)
        for az in (200, 215, 160):  # fios soltos arrepiados
            self.mecha([(az, 90, 1.0), (az + 10, 96, 1.25), (az + 30, 80, 1.42)], 0.0, 0.02, 0.0, curva=0.004)
        esfera(1, self.ponto(214, 38, 1.2), material("presilha", "#e8c33a"), esc=(0.022, 0.006, 0.007), rot=(0, 0.6, 0))
        self.no_osso(bpy.context.object, "cabeca")

    def cabelo_lobo(self):  # wolf cut: topo em camadas curtas, laterais e nuca com pontas viradas para fora, franja cortina
        R = lambda a, b: float(rng.uniform(a, b))
        for camada, (passo, el0, raio) in enumerate(((22, 58, 1.18), (28, 40, 1.24))):
            for az in np.arange(0, 360, passo) + camada * 9:
                self.mecha([(az, 89, 1.0), (az + R(-8, 8), el0, raio), (az + R(-10, 10), el0 - 26, raio + 0.08)], 0.0, 0.12, 0.0, curva=0.04)
        for s_ in (-1, 1):
            for d in (60, 75, 90, 105, 120):
                az = 180 + s_ * d
                self.mecha([(az, 50, 1.08), (az + R(-5, 5), 0, 1.18), (az + s_ * 10, -30, 1.34)], 0.0, 0.1, 0.0, curva=0.03)
        for az in np.linspace(-50, 50, 7):  # nuca comprida (mullet) virando para fora
            self.mecha([(az, 40, 1.08), (az + R(-5, 5), -20, 1.14), (az * 1.2, -62, 1.3)], 0.08, 0.1, 0.0, curva=0.03)
        for s_ in (-1, 1):  # franja cortina: abre do meio
            for d, fim in ((4, 4), (14, -6), (26, -16), (38, -26)):
                self.mecha([(180 + s_ * 2, 90, 0.98), (180 + s_ * d * 0.5, 66, 1.08), (180 + s_ * d, 30, 1.12), (180 + s_ * (d + 12), fim, 1.12)],
                           0.0, 0.085, 0.0, curva=0.03)
        for az in (150, 200, 30):
            self.mecha([(az, 88, 1.0), (az + 10, 90, 1.3), (az + 30, 70, 1.45)], 0.0, 0.025, 0.0, curva=0.004)

    def cabelo_chanel(self):  # chanel com franja reta: tudo termina na mesma altura e vira para dentro
        for az in np.arange(0, 360, 20):
            self.mecha([(az, 89, 1.0), (az + 4, 55, 1.12), (az + 6, 20, 1.17)], 0.0, 0.11, 0.0, curva=0.03)
        for az in np.linspace(-130, 130, 22):
            self.mecha([(az, 50, 1.12), (az, 0, 1.2), (az, -32, 1.2), (az, -44, 1.08)], 0.0, 0.1, 0.02, curva=0.03)
        for az in np.linspace(146, 214, 13):  # franja reta
            self.mecha([(180 + (az - 180) * 0.3, 90, 0.98), (az, 60, 1.08), (az, 30, 1.11), (az, 15, 1.09)], 0.0, 0.07, 0.03, curva=0.02)
        for s_ in (-1, 1):
            for d in (38, 50, 62):
                az = 180 + s_ * d
                self.mecha([(az - s_ * 10, 70, 1.06), (az, 20, 1.17), (az, -32, 1.17), (az - s_ * 4, -44, 1.08)], 0.0, 0.1, 0.02, curva=0.03)

    def cabelo_repicado(self):  # shag de duas cores: camada de baixo clara, de cima escura, franja comprida tapando um olho
        R = lambda a, b: float(rng.uniform(a, b))
        for az in np.linspace(-100, 100, 12):  # de baixo (cor 2), só atrás e nos lados: não cobre o rosto
            self.mecha([(az, 20, 1.12), (az + R(-4, 4), -20, 1.16), (az * 1.05, -55, 1.28)], 0.04, 0.1, 0.0, curva=0.03, mat=self.mcab2)
        for camada, (passo, el0, raio) in enumerate(((20, 56, 1.18), (26, 34, 1.24))):
            for az in np.arange(0, 360, passo) + camada * 8:
                if 150 < (az % 360) < 210: continue
                self.mecha([(az, 89, 1.0), (az + R(-6, 6), el0, raio), (az + R(-12, 12), el0 - 40, raio + 0.08)], 0.0, 0.12, 0.0, curva=0.04)
        for off, fim in ((-32, 12), (-22, 10), (-12, 8), (-2, 6), (8, 2), (18, -10), (28, -16), (38, -8)):
            self.mecha([(200, 90, 0.98), (190 + off * 0.4, 70, 1.08), (182 + off, 34, 1.12), (178 + off, fim, 1.1)], 0.0, 0.085, 0.0, curva=0.03)
        for s_ in (-1, 1):
            for d in (44, 56):
                az = 180 + s_ * d
                self.mecha([(az - s_ * 8, 70, 1.08), (az, 10, 1.17), (az + s_ * 4, -45, 1.22)], 0.0, 0.1, 0.0, curva=0.03)

    def cabelo_curto(self):  # curto espetado (social): topo em pontas para cima e para trás, laterais rentes, franja curta repartida
        R = lambda a, b: float(rng.uniform(a, b))
        for camada, (passo, el0, raio) in enumerate(((22, 70, 1.16), (28, 50, 1.14))):
            for az in np.arange(0, 360, passo) + camada * 11:
                self.mecha([(az, 88, 1.0), (az + R(-8, 8), el0 + R(-4, 6), raio + 0.1), (az + R(-14, 14), el0 - 8, raio + 0.16)], 0.0, 0.13, 0.0, curva=0.05)
        for az in np.arange(-150, 151, 20):
            self.mecha([(az, 40, 1.05), (az + R(-5, 5), 8, 1.09), (az, -12, 1.06)], 0.0, 0.1, 0.0, curva=0.02)
        for off in (-28, -16, -6, 6, 16, 28):
            self.mecha([(180 + off * 0.5, 84, 1.0), (180 + off, 62, 1.12), (180 + off * 1.2, 46, 1.14)], 0.0, 0.08, 0.0, curva=0.03)

    def cabelo_medio(self):  # médio ondulado jogado para trás (sobrevivente): até a nuca, pontas viradas, mechas soltas na testa
        R = lambda a, b: float(rng.uniform(a, b))
        for camada, (passo, el0, raio) in enumerate(((20, 52, 1.16), (26, 22, 1.22))):
            for az in np.arange(0, 360, passo) + camada * 9:
                if 140 < (az % 360) < 220 and camada == 1: continue
                self.mecha([(az, 88, 1.0), (az + R(-8, 8), el0, raio), (az * 0.95 + R(-10, 10), el0 - 42, raio + 0.12)], 0.0, 0.13, 0.0, curva=0.04, onda=0.012)
        for off in (-22, -8, 10, 24):
            self.mecha([(180 + off, 88, 1.0), (180 + off * 1.3, 64, 1.12), (180 + off * 1.8, 38, 1.16)], 0.0, 0.07, 0.0, curva=0.03, onda=0.01)

    def cabelo_bob(self):  # chanel loiro com franja varrida e pontas repicadas para fora (garota normal)
        R = lambda a, b: float(rng.uniform(a, b))
        for camada, (passo, el0, raio) in enumerate(((18, 50, 1.16), (22, 10, 1.22))):
            for az in np.arange(0, 360, passo) + camada * 9:
                if 150 < (az % 360) < 210: continue
                self.mecha([(az, 89, 1.0), (az + R(-5, 5), el0, raio), (az + R(-6, 6), -44 + R(-4, 4), raio + 0.12)], 0.0, 0.12, 0.0, curva=0.04)
        for off, fim in ((-26, 26), (-14, 22), (-2, 18), (10, 14), (22, 10), (34, 18)):
            self.mecha([(195, 90, 0.98), (186 + off * 0.5, 70, 1.08), (180 + off, 36, 1.12), (178 + off, fim, 1.1)], 0.0, 0.085, 0.0, curva=0.03)
        for s_ in (-1, 1):
            self.mecha([(180 + s_ * 48, 70, 1.08), (180 + s_ * 52, 0, 1.16), (180 + s_ * 50, -46, 1.22)], 0.0, 0.1, 0.0, curva=0.03)

    def cabelo_espetado(self):  # low-poly de mechas grossas e pontudas (como as referências PS1), franja sobre os olhos, pontas para os lados
        R = lambda a, b: float(rng.uniform(a, b))
        for az in np.arange(0, 360, 26):
            self.mecha([(az, 89, 1.0), (az + 6, 55, 1.18), (az + 10, 20, 1.24)], 0.0, 0.16, 0.0, curva=0.05)
        for az in np.linspace(-120, 120, 12):
            self.mecha([(az, 40, 1.15), (az + R(-6, 6), -10, 1.22), (az + R(-6, 6), -40, 1.26)], 0.45 + R(-0.1, 0.1), 0.15, 0.0, curva=0.05)
        for s_ in (-1, 1):
            for d, fim, q in ((42, -40, 0.0), (55, -50, 0.25), (68, -45, 0.4)):
                az = 180 + s_ * d
                self.mecha([(az - s_ * 8, 76, 1.06), (az, 20, 1.17), (az + s_ * 3, fim, 1.16)], q, 0.13, 0.0, curva=0.045)
            self.mecha([(180 + s_ * 70, 60, 1.1), (180 + s_ * 85, 45, 1.4), (180 + s_ * 95, 25, 1.75)], 0.0, 0.07, 0.0, curva=0.02)  # pontas para fora
        for off, fim in ((-28, -6), (-14, -14), (0, -4), (14, -16), (28, -8)):
            self.mecha([(180 + off * 0.3, 90, 0.98), (180 + off * 0.7, 62, 1.1), (180 + off, 28, 1.12), (180 + off * 1.1, fim, 1.09)], 0.0, 0.13, 0.0, curva=0.04)

    def cabelo_camadas(self):  # loiro em camadas até o ombro, risca no meio, mechas soltas
        R = lambda a, b: float(rng.uniform(a, b))
        for az in np.arange(0, 360, 22):
            self.mecha([(az, 89, 1.0), (az + 4, 58, 1.12), (az + 8, 26, 1.17)], 0.0, 0.1, 0.0, curva=0.03)
        for az in np.linspace(-125, 125, 18):
            self.mecha([(az, 45, 1.12), (az + R(-6, 6), -5, 1.2), (az + R(-8, 8), -40, 1.24)], 0.1 + R(0, 0.06), 0.1, 0.0, curva=0.03, onda=0.004)
        for s_ in (-1, 1):
            for d, fim in ((22, -10), (34, -30), (46, -45), (58, -50)):
                self.mecha([(180 + s_ * 3, 90, 0.98), (180 + s_ * d * 0.6, 62, 1.1), (180 + s_ * d, 20, 1.15), (180 + s_ * (d + 6), fim, 1.16)],
                           0.05, 0.09, 0.0, curva=0.03, onda=0.004)
        for az in (170, 195, 40):
            self.mecha([(az, 85, 1.05), (az + 15, 70, 1.35), (az + 35, 40, 1.5)], 0.0, 0.02, 0.0, curva=0.004)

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

    def mecha(self, cam, queda, w0, w1, curva=0.02, onda=0.0, n=3, mat=None, chapado=True):  # mecha em arco, pontuda, facetada
        def livre(az, el, r):  # na frente do rosto (|az-180|<40) a mecha não desce abaixo da sobrancelha
            d = abs(((az - 180) + 180) % 360 - 180)
            if d < 40: el = max(el, 24 + (40 - d) * 0.15)
            elif d < 52: el = max(el, 10)
            return az, el, r
        ctrl = [self.ponto(*livre(*p)) for p in cam]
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
            vs.append(([bm.verts.new(p + lado2 * w / 2 * x + fora * cur * (1 - x * x) * 1.6) for x in (-1, 0, 1)], t))
        self._fase = (self._fase if hasattr(self, "_fase") else 0.0) + 2.3
        for i in range(N - 1):
            r0, t0 = vs[i]; r1, t1 = vs[i + 1]
            for j in range(2):
                u0, u1 = j / 2, (j + 1) / 2
                f = bm.faces.new((r0[j], r0[j + 1], r1[j + 1], r1[j])); f.smooth = not chapado
                for l, uv in zip(f.loops, ((u0, 1 - t0), (u1, 1 - t0), (u1, 1 - t1), (u0, 1 - t1))): l[uvl].uv = uv
        me = bpy.data.meshes.new("mecha"); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new("mecha", me); cena.collection.objects.link(o); me.materials.append(mat or self.mcab)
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
        if not hasattr(self, "sombra_pe"):
            bpy.ops.mesh.primitive_circle_add(vertices=10, radius=0.22 * self.k, fill_type="NGON", location=(0, 0, 0))
            o = bpy.context.object; o.data.materials.append(MAT_SOMBRA_PE); o.parent = self.arm; o.location = (0, 0, 0.004)
            o.visible_shadow = False; self.sombra_pe = o

    def cabeca_mundo(self):
        bpy.context.view_layer.update()
        return self.arm.matrix_world @ (self.arm.pose.bones["cabeca"].matrix @ Vector((0, 0.13 * self.k, 0)))

    def esconder(self):
        self.arm.location = (0, 0, -500)

# =============== criatura de horror (folclore da floresta: crânio de cervo com galhada, corpo esquelético, braços até o joelho) ===============
class Criatura:
    def __init__(self, nome="criatura"):
        J = {"pelve": (0, 0.06, 1.5), "barriga": (0, 0.02, 1.78), "peito": (0, -0.06, 2.05), "pescoco": (0, -0.3, 2.22), "nuca": (0, -0.42, 2.26),
             "quadril.L": (0.12, 0.06, 1.47), "joelho.L": (0.15, -0.16, 0.95), "tornozelo.L": (0.13, 0.2, 0.38), "pe.L": (0.13, -0.08, 0.05),
             "dedo.L": (0.13, -0.32, 0.02),
             "ombro.L": (0.25, -0.08, 2.02), "cotovelo.L": (0.31, 0.02, 1.38), "pulso.L": (0.33, -0.1, 0.78), "palma.L": (0.335, -0.13, 0.64)}
        dedos = {f"g{i}": ((0.33 + (i - 1.5) * 0.02, -0.13 - (i - 1.5) * 0.01, 0.62), (0.34 + (i - 1.5) * 0.035, -0.2 - abs(i - 1.5) * 0.02, 0.36 + abs(i - 1.5) * 0.04))
                 for i in range(4)}
        for d, (b, t) in dedos.items(): J[d + "_b.L"] = b; J[d + "_t.L"] = t
        for n in list(J):
            if n.endswith(".L"): x, y, z = J[n]; J[n[:-2] + ".R"] = (-x, y, z)
        self.J = {n: Vector(p) for n, p in J.items()}
        R = {"pelve": (0.12, 0.09), "barriga": (0.075, 0.07), "peito": (0.16, 0.11), "pescoco": (0.045, 0.045), "nuca": (0.04, 0.04),
             "quadril": (0.065, 0.065), "joelho": (0.045, 0.045), "tornozelo": (0.035, 0.04), "pe": (0.03, 0.03), "dedo": (0.015, 0.015),
             "ombro": (0.05, 0.05), "cotovelo": (0.03, 0.03), "pulso": (0.026, 0.022), "palma": (0.03, 0.014)}
        for d in dedos: R[d + "_b"] = (0.009, 0.009); R[d + "_t"] = (0.005, 0.005)
        A = [("pelve", "barriga"), ("barriga", "peito"), ("peito", "pescoco"), ("pescoco", "nuca")]
        for s_ in (".L", ".R"):
            A += [("pelve", "quadril" + s_), ("quadril" + s_, "joelho" + s_), ("joelho" + s_, "tornozelo" + s_), ("tornozelo" + s_, "pe" + s_), ("pe" + s_, "dedo" + s_),
                  ("peito", "ombro" + s_), ("ombro" + s_, "cotovelo" + s_), ("cotovelo" + s_, "pulso" + s_), ("pulso" + s_, "palma" + s_)]
            for d in dedos: A += [("palma" + s_, d + "_b" + s_), (d + "_b" + s_, d + "_t" + s_)]
        nomes = list(self.J)
        me = bpy.data.meshes.new(nome + "_corpo"); me.from_pydata([self.J[n] for n in nomes], [(nomes.index(a), nomes.index(b)) for a, b in A], [])
        corpo = bpy.data.objects.new(nome + "_corpo", me); cena.collection.objects.link(corpo)
        sk = corpo.modifiers.new("skin", "SKIN"); sk.branch_smoothing = 0.2
        for i, n in enumerate(nomes):
            sv = me.skin_vertices[0].data[i]; sv.radius = R[n.split(".")[0]]; sv.use_root = n == "pelve"
        bpy.context.view_layer.objects.active = corpo; bpy.ops.object.select_all(action="DESELECT"); corpo.select_set(True)
        bpy.ops.object.modifier_apply(modifier="skin")  # sem subdivisão: bem low-poly, facetado (PS1)
        for p in me.polygons: p.use_smooth = False
        pele = np.zeros((32, 32, 3), np.float32) + cor("#22201e"); pele += (rng.random((32, 32, 1)) - 0.5) * 0.08
        for y in range(2, 32, 5): pele[y, :] *= 0.7  # estrias secas
        mpele = material("pele_criatura", img=imagem("pele_criatura", pele), rugosidade=0.85); me.materials.append(mpele)
        ad = bpy.data.armatures.new(nome + "_esq"); arm = bpy.data.objects.new(nome, ad); cena.collection.objects.link(arm)
        bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
        frente = self.J["nuca"] + Vector((0, -0.35, -0.05))
        O = [("quadris", "pelve", "barriga", None), ("coluna", "barriga", "peito", "quadris"), ("peito", "peito", "pescoco", "coluna"),
             ("pescoco", "pescoco", "nuca", "peito"), ("cabeca", "nuca", frente, "pescoco")]
        for s_ in (".L", ".R"):
            O += [("coxa" + s_, "quadril" + s_, "joelho" + s_, "quadris"), ("canela" + s_, "joelho" + s_, "tornozelo" + s_, "coxa" + s_),
                  ("pe" + s_, "tornozelo" + s_, "pe" + s_, "canela" + s_), ("dedos" + s_, "pe" + s_, "dedo" + s_, "pe" + s_),
                  ("braco" + s_, "ombro" + s_, "cotovelo" + s_, "peito"), ("antebraco" + s_, "cotovelo" + s_, "pulso" + s_, "braco" + s_),
                  ("mao" + s_, "pulso" + s_, "palma" + s_, "antebraco" + s_)]
            for d in dedos: O += [(d + s_, d + "_b" + s_, d + "_t" + s_, "mao" + s_)]
        for on, a, b, pai in O:
            eb = ad.edit_bones.new(on); eb.head = self.J[a] if isinstance(a, str) else a; eb.tail = self.J[b] if isinstance(b, str) else b; eb.roll = 0
            if pai: eb.parent = ad.edit_bones[pai]
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.ops.object.select_all(action="DESELECT"); corpo.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
        self.arm = arm
        for pb in arm.pose.bones: pb.rotation_mode = "XYZ"
        osso = material("osso", img=imagem("osso", ruido("#c8bca4", 0.12, 16, 16)), rugosidade=0.6); escuro = material("cavidade", "#050404")
        Jn = self.J["nuca"]
        # crânio de cervo: focinho comprido afinando, órbitas fundas, mandíbula
        bm = bmesh.new()
        sec = [(-0.02, 0.0, 0.095, 0.085), (-0.12, 0.0, 0.08, 0.075), (-0.24, -0.02, 0.05, 0.05), (-0.34, -0.05, 0.03, 0.028)]
        anel = []
        for (dy, dz, rx_, rz_) in sec:
            anel.append([bm.verts.new(Jn + Vector((rx_ * math.cos(a), dy, dz + rz_ * math.sin(a)))) for a in np.linspace(0, TAU, 7)[:-1]])
        for a0, a1 in zip(anel, anel[1:]):
            for i in range(6): bm.faces.new((a0[i], a0[(i + 1) % 6], a1[(i + 1) % 6], a1[i]))
        bm.faces.new(anel[0][::-1]); bm.faces.new(anel[-1])
        cr = bpy.data.meshes.new("cranio"); bm.to_mesh(cr); bm.free()
        cranio = bpy.data.objects.new("cranio", cr); cena.collection.objects.link(cranio); cr.materials.append(osso)
        partes = [cranio]
        for s_ in (-1, 1):
            partes.append(esfera(0.026, Jn + Vector((s_ * 0.07, -0.08, 0.035)), escuro, sub=1))  # órbitas
            partes.append(esfera(0.012, Jn + Vector((s_ * 0.022, -0.33, -0.03)), escuro, sub=0))  # narinas
        partes.append(caixa((0.07, 0.28, 0.025), Jn + Vector((0, -0.17, -0.085)), osso, rot=(0.12, 0, 0)))  # mandíbula
        for k in range(6): partes.append(caixa((0.008, 0.012, 0.02), Jn + Vector((-0.025 + k * 0.01, -0.25, -0.065)), osso))  # dentes
        # galhada: cada lado sobe, abre para fora e solta pontas
        def galho(p0, d, comp, raio, nivel):
            p1 = p0 + d * comp
            o = cilindro(raio, comp, (p0 + p1) / 2, osso, lados=5); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); partes.append(o)
            if nivel > 0:
                for k in range(2 if nivel > 1 else 1):
                    dd = (d + Vector((math.copysign(0.4, d.x) * (k + 1) * 0.5, -0.35 + k * 0.5, 0.25))).normalized()
                    galho(p0 + d * comp * (0.45 + k * 0.3), dd, comp * 0.55, raio * 0.65, nivel - 1)
            return p1
        for s_ in (-1, 1):
            base = Jn + Vector((s_ * 0.06, -0.02, 0.07))
            d1 = Vector((s_ * 0.45, 0.15, 1)).normalized(); p1 = galho(base, d1, 0.32, 0.018, 2)
            d2 = Vector((s_ * 0.8, 0.3, 0.6)).normalized(); galho(p1, d2, 0.3, 0.013, 2)
        bpy.context.view_layer.update()
        for o in partes: self._prender(o, "cabeca")
        # costelas e espinha saltadas, pelos nas canelas, garras
        Jp, Jb = self.J["peito"], self.J["barriga"]
        for k in range(6):
            z = Jp.z - 0.04 - k * 0.045; rx_ = 0.15 - k * 0.012
            bpy.ops.mesh.primitive_torus_add(major_segments=10, minor_segments=3, major_radius=1, minor_radius=0.06, location=(0, Jp.y + 0.005, z), rotation=(0.25, 0, 0))
            o = bpy.context.object; o.scale = (rx_, 0.1, 0.1); o.data.materials.append(mpele); self._prender(o, "peito" if k < 3 else "coluna")
        for k in range(10):
            t = k / 9; p = self.J["pelve"].lerp(self.J["pescoco"], t) + Vector((0, 0.1 + 0.03 * math.sin(t * math.pi), 0))
            bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.02, depth=0.05, location=p, rotation=(-1.4, 0, 0)); o = bpy.context.object
            o.data.materials.append(mpele); self._prender(o, "coluna" if t < 0.6 else "peito")
        pelo = material("pelo_criatura", "#151312", rugosidade=0.9)
        for s_, l in ((1, ".L"), (-1, ".R")):
            jt, jj = self.J["tornozelo" + l], self.J["joelho" + l]
            for k in range(9):
                t = rng.uniform(0.3, 1.0); p = jj.lerp(jt, t) + Vector((s_ * rng.uniform(0.01, 0.04), rng.uniform(-0.02, 0.04), 0))
                bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.03, depth=0.16, location=p - Vector((0, 0, 0.05)),
                                                rotation=(math.pi + rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5) + s_ * 0.3, 0))
                o = bpy.context.object; o.data.materials.append(pelo); self._prender(o, "canela" + l)
            for d in dedos:
                tip = self.J[d + "_t" + l]
                bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.008, depth=0.12, location=tip + Vector((0, -0.03, -0.05)), rotation=(math.pi - 0.5, 0, 0))
                o = bpy.context.object; o.data.materials.append(osso); self._prender(o, d + l)
            pt = self.J["dedo" + l]
            for dx in (-0.025, 0, 0.025):
                bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.01, depth=0.09, location=pt + Vector((dx, -0.04, 0.0)), rotation=(-math.pi / 2 - 0.3, 0, 0))
                o = bpy.context.object; o.data.materials.append(osso); self._prender(o, "dedos" + l)
        self._z0 = 0.0

    def _prender(self, o, osso):
        bpy.context.view_layer.update(); pb = self.arm.pose.bones[osso]
        o.parent = self.arm; o.parent_type = "BONE"; o.parent_bone = osso
        o.matrix_parent_inverse = (self.arm.matrix_world @ pb.matrix @ Matrix.Translation((0, pb.bone.length, 0))).inverted()

    def por(self, pos, rumo_graus):
        self.arm.location = pos; self.arm.rotation_euler = (0, 0, math.radians(rumo_graus))
    def esconder(self): self.arm.location = (0, 0, -600)
    def pose(self, rot):
        for pb in self.arm.pose.bones: pb.rotation_euler = rot.get(pb.name, (0, 0, 0))

# =============== criatura 2: "Sorriso" (pálida, tendões à mostra, mãos tapando os olhos, sorriso enorme de dentes) ===============
class Sorriso(Criatura):
    def __init__(self, nome="sorriso"):
        J = {"pelve": (0, 0, 1.02), "barriga": (0, 0.0, 1.22), "peito": (0, -0.01, 1.45), "pescoco": (0, -0.03, 1.62), "nuca": (0, -0.05, 1.86),
             "quadril.L": (0.1, 0, 0.99), "joelho.L": (0.11, -0.03, 0.55), "tornozelo.L": (0.1, 0.04, 0.12), "pe.L": (0.1, -0.06, 0.03),
             "dedo.L": (0.1, -0.24, 0.01),
             "ombro.L": (0.2, 0, 1.47), "cotovelo.L": (0.47, 0.0, 1.42), "pulso.L": (0.73, -0.04, 1.36), "palma.L": (0.8, -0.05, 1.34)}
        dedos = {f"g{i}": ((0.81, -0.05 - (i - 2) * 0.012, 1.34), (0.97, -0.05 - (i - 2) * 0.03, 1.3 - abs(i - 2) * 0.02)) for i in range(5)}
        for d, (b, t) in dedos.items(): J[d + "_b.L"] = b; J[d + "_t.L"] = t
        for n in list(J):
            if n.endswith(".L"): x, y, z = J[n]; J[n[:-2] + ".R"] = (-x, y, z)
        self.J = {n: Vector(p) for n, p in J.items()}
        R = {"pelve": (0.13, 0.09), "barriga": (0.085, 0.07), "peito": (0.14, 0.09), "pescoco": (0.035, 0.035), "nuca": (0.032, 0.032),
             "quadril": (0.075, 0.075), "joelho": (0.045, 0.045), "tornozelo": (0.03, 0.035), "pe": (0.03, 0.03), "dedo": (0.012, 0.012),
             "ombro": (0.05, 0.05), "cotovelo": (0.034, 0.034), "pulso": (0.026, 0.022), "palma": (0.03, 0.014)}
        for d in dedos: R[d + "_b"] = (0.008, 0.008); R[d + "_t"] = (0.005, 0.005)
        A = [("pelve", "barriga"), ("barriga", "peito"), ("peito", "pescoco"), ("pescoco", "nuca")]
        for s_ in (".L", ".R"):
            A += [("pelve", "quadril" + s_), ("quadril" + s_, "joelho" + s_), ("joelho" + s_, "tornozelo" + s_), ("tornozelo" + s_, "pe" + s_), ("pe" + s_, "dedo" + s_),
                  ("peito", "ombro" + s_), ("ombro" + s_, "cotovelo" + s_), ("cotovelo" + s_, "pulso" + s_), ("pulso" + s_, "palma" + s_)]
            for d in dedos: A += [("palma" + s_, d + "_b" + s_), (d + "_b" + s_, d + "_t" + s_)]
        nomes = list(self.J)
        me = bpy.data.meshes.new(nome + "_corpo"); me.from_pydata([self.J[n] for n in nomes], [(nomes.index(a), nomes.index(b)) for a, b in A], [])
        corpo = bpy.data.objects.new(nome + "_corpo", me); cena.collection.objects.link(corpo)
        sk = corpo.modifiers.new("skin", "SKIN"); sk.branch_smoothing = 0.3
        for i, n in enumerate(nomes):
            sv = me.skin_vertices[0].data[i]; sv.radius = R[n.split(".")[0]]; sv.use_root = n == "pelve"
        bpy.context.view_layer.objects.active = corpo; bpy.ops.object.select_all(action="DESELECT"); corpo.select_set(True)
        bpy.ops.object.modifier_apply(modifier="skin")
        for p in me.polygons: p.use_smooth = False
        # pele cinza-pálida com tendões escuros ondulados e riscos vermelhos (32 px, pixel duro)
        w = 32; yy, xx = np.mgrid[0:w, 0:w]
        pele = np.zeros((w, w, 3), np.float32) + cor("#8c8e8a")
        for x0 in range(0, w, 5):
            linha = np.abs(xx - x0 - 1.5 * np.sin(yy * 0.6 + x0)) < 0.8
            pele[linha] = cor("#4a4a48")
        pele[(np.abs(xx - 16 - np.sin(yy * 0.4)) < 0.7) & (yy > 10)] = cor("#5a1c1a")
        pele += (rng.random((w, w, 1)) - 0.5) * 0.06
        mpele = material("pele_sorriso", img=imagem("pele_sorriso", np.clip(pele, 0, 1)), rugosidade=0.7)
        mpele.node_tree.nodes["Image Texture"].interpolation = "Closest" if "Image Texture" in mpele.node_tree.nodes else "Linear"
        me.materials.append(mpele)
        ad = bpy.data.armatures.new(nome + "_esq"); arm = bpy.data.objects.new(nome, ad); cena.collection.objects.link(arm)
        bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
        topo = self.J["nuca"] + Vector((0, 0, 0.26))
        O = [("quadris", "pelve", "barriga", None), ("coluna", "barriga", "peito", "quadris"), ("peito", "peito", "pescoco", "coluna"),
             ("pescoco", "pescoco", "nuca", "peito"), ("cabeca", "nuca", topo, "pescoco")]
        for s_ in (".L", ".R"):
            O += [("coxa" + s_, "quadril" + s_, "joelho" + s_, "quadris"), ("canela" + s_, "joelho" + s_, "tornozelo" + s_, "coxa" + s_),
                  ("pe" + s_, "tornozelo" + s_, "pe" + s_, "canela" + s_), ("dedos" + s_, "pe" + s_, "dedo" + s_, "pe" + s_),
                  ("braco" + s_, "ombro" + s_, "cotovelo" + s_, "peito"), ("antebraco" + s_, "cotovelo" + s_, "pulso" + s_, "braco" + s_),
                  ("mao" + s_, "pulso" + s_, "palma" + s_, "antebraco" + s_)]
            for d in dedos: O += [(d + s_, d + "_b" + s_, d + "_t" + s_, "mao" + s_)]
        for on, a, b, pai in O:
            eb = ad.edit_bones.new(on); eb.head = self.J[a] if isinstance(a, str) else a; eb.tail = self.J[b] if isinstance(b, str) else b; eb.roll = 0
            if pai: eb.parent = ad.edit_bones[pai]
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.ops.object.select_all(action="DESELECT"); corpo.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
        self.arm = arm
        for pb in arm.pose.bones: pb.rotation_mode = "XYZ"
        # cabeça: ovo comprido, boca enorme rasgada de lado a lado com duas fileiras de dentes pontudos
        c = self.J["nuca"] + Vector((0, -0.02, 0.12))
        cab = esfera(1, c, mpele, sub=2, esc=(0.085, 0.095, 0.135)); partes = [cab]
        boca = material("boca_sorriso", "#120606"); dente = material("dente_sorriso", "#e8e2c8", rugosidade=0.5)
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=1, depth=0.02, location=c + Vector((0, -0.085, -0.04)), rotation=(math.pi / 2, 0, 0))
        b_ = bpy.context.object; b_.scale = (0.07, 0.035, 1); b_.data.materials.append(boca); partes.append(b_)
        for fila, (dz, rot) in enumerate(((0.022, math.pi), (-0.022, 0.0))):
            for k in range(13):
                a_ = (k - 6) / 6
                p = c + Vector((a_ * 0.064, -0.093 + 0.02 * a_ ** 2, -0.04 + dz * (1 - 0.35 * a_ ** 2)))
                bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.0065, depth=0.022, location=p - Vector((0, 0, dz * 0.45)), rotation=(rot, 0, 0))
                o = bpy.context.object; o.data.materials.append(dente); partes.append(o)
        for s_ in (-1, 1):  # gengiva/lábio repuxado
            partes.append(esfera(0.012, c + Vector((s_ * 0.07, -0.08, -0.04)), material("labio_sorriso", "#6a2a26"), sub=0))
        # mãos que tapam os olhos, vindas de trás da cabeça: dedos finos com pontas vermelhas
        sangue = material("ponta_sorriso", "#7a1c1a")
        for s_ in (-1, 1):
            for k in range(4):
                z = c.z + 0.03 + k * 0.018
                for seg in range(3):
                    ang = math.radians(60 + seg * 35) * s_
                    p = c + Vector((math.sin(ang) * 0.09 * s_ * s_, -math.cos(ang) * 0.09, z - c.z))
                    p = Vector((c.x + s_ * abs(math.sin(ang)) * 0.092, c.y - math.cos(abs(ang)) * 0.095, z))
                    cl = cilindro(0.008, 0.045, p, sangue if seg == 2 else mpele, lados=4)
                    cl.rotation_euler = (0, math.pi / 2, -s_ * (ang * s_ - math.pi / 2)); partes.append(cl)
        bpy.context.view_layer.update()
        for o in partes: self._prender(o, "cabeca")
        # tendões/costelas saltadas no tronco e garras compridas
        Jp = self.J["peito"]
        for k in range(7):
            z = Jp.z - 0.02 - k * 0.04
            bpy.ops.mesh.primitive_torus_add(major_segments=10, minor_segments=3, major_radius=1, minor_radius=0.05, location=(0, Jp.y, z), rotation=(0.2, 0, 0))
            o = bpy.context.object; o.scale = (0.13 - k * 0.006, 0.085, 0.085); o.data.materials.append(mpele); self._prender(o, "peito" if k < 4 else "coluna")
        for l in (".L", ".R"):
            for d in dedos:
                tip = self.J[d + "_t" + l]; dirx = 1 if l == ".L" else -1
                bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.007, depth=0.07, location=tip + Vector((dirx * 0.03, 0, -0.005)), rotation=(0, dirx * (math.pi / 2 + 0.3), 0))
                o = bpy.context.object; o.data.materials.append(sangue); self._prender(o, d + l)
            pt = self.J["dedo" + l]
            for dx in (-0.03, -0.01, 0.01, 0.03):
                bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.008, depth=0.11, location=pt + Vector((dx, -0.05, 0.0)), rotation=(-math.pi / 2, 0, 0))
                o = bpy.context.object; o.data.materials.append(mpele); self._prender(o, "dedos" + l)
        self._z0 = 0.0

def andar_criatura(t, passo=0.55):
    """Passo lento e torto: perna dobra para trás, braços pendurados balançando atrasados, cabeça trava e vira aos solavancos."""
    p = t * passo * TAU; r = {}
    for l, fase in ((".L", 0.0), (".R", math.pi)):
        sp, cp = math.sin(p + fase), math.cos(p + fase)
        r["coxa" + l] = (-0.3 * sp, 0, 0); r["canela" + l] = (0.25 * max(0, cp), 0, 0); r["pe" + l] = (-0.2 * max(0, -sp), 0, 0)
        r["braco" + l] = (0.18 * math.sin(p + fase + math.pi - 0.8), 0, 0.05 if l == ".L" else -0.05)
        r["antebraco" + l] = (-0.15 - 0.12 * math.sin(p + fase - 1.4), 0, 0)
        r["mao" + l] = (-0.2, 0, 0)
    tranco = math.floor(t * 1.5) / 1.5  # cabeça vira em solavancos
    r["cabeca"] = (0.15 + 0.1 * math.sin(tranco * 2.1), 0.35 * math.sin(tranco * 1.3), 0.25 * math.sin(tranco * 0.9))
    r["pescoco"] = (0.1, 0, 0.05 * math.sin(p))
    r["coluna"] = (0.08, 0.04 * math.sin(p), 0); r["quadris"] = (0, 0.05 * math.sin(p), 0)
    return r

# =============== materiais de roupa ===============
MAT = {
    "pele": material("pele", PELE, rugosidade=0.75),
    "moletom": tecido("moletom", malha("#1c1c21")), "punho_preto": tecido("punho_preto", malha("#0f0f12"), 14),
    "jeans": tecido("jeans", sarja("#34405a")), "tenis": material("tenis", "#ece8e0"),
    "blazer": tecido("blazer", sarja("#1f2a44")), "camisa": tecido("camisa", algodao("#f2f0ea")),
    "calca_cinza": tecido("calca_cinza", sarja("#4a4c52")), "sapato": material("sapato", "#2b1d16", rugosidade=0.35),
    "cardigan": tecido("cardigan", malha("#c2a582")), "cardigan_escuro": tecido("cardigan_escuro", malha("#2c2433")),
    "colete": tecido("colete", sarja("#1c1c20")),
    "colete_resgate": tecido("colete_resgate", sarja("#2a5a62")), "manga_cinza": tecido("manga_cinza", algodao("#8a8a86")),
    "caqui": tecido("caqui", sarja("#a8946a")), "laranja": material("laranja", "#d8661c"), "calca_larga": tecido("calca_larga", sarja("#18181c")),
    "jaqueta_couro": tecido("jaqueta_couro", acolchoado("#4a2a22") if "acolchoado" in globals() else sarja("#4a2a22")),
    "pelo_creme": tecido("pelo_creme", malha("#d8c29a"), 14), "oliva": tecido("oliva", sarja("#4e5a32")),
    "cargo": tecido("cargo", sarja("#2a2826")), "jeans_claro": tecido("jeans_claro", jeans_rasgado()),
    "vermelho_tenis": material("vermelho_tenis", "#b8202a"), "madeira_cabo": material("madeira_cabo", "#7a4a26"),
    "ferro": material("ferro", "#7a6a60", rugosidade=0.4), "joelheira": material("joelheira", "#2a2420", rugosidade=0.5), "meia": tecido("meia", malha("#1d2236"), 14),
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
    "est_monstro": material_estampa("est_monstro", estampa_extra("monstro")), "est_punk": material_estampa("est_punk", estampa_extra("punk")),
    "raglan": tecido("raglan", algodao("#e8e6e2")), "preto": tecido("preto", algodao("#141416")), "saia_escura": tecido("saia_escura", sarja("#24222c")),
    "xadrez_verm": material("xadrez_verm", img=imagem("xadrez_verm", xadrez(base="#a8202a", l1="#2a1416", l2="#e8a0a0")), escala=(3, 2), rugosidade=0.9),
    "meia_cruz": tecido("meia_cruz", cruzes(), 10), "luva_preta": tecido("luva_preta", algodao("#18161a"), 14), "prata": material("prata", "#c8c8d0", rugosidade=0.2),
    "roxo": material("roxo", "#5a4a8a", rugosidade=0.6), "cinza_fone": material("cinza_fone", "#a8a8b0", rugosidade=0.35), "amarelo": material("amarelo", "#e8c83a"),
    "top_cinza": tecido("top_cinza", algodao("#4a4a50")), "couro": material("couro", "#1a1416", rugosidade=0.35), "contas": material("contas", "#6a5a5a", rugosidade=0.3),
    "calca_preta": tecido("calca_preta", sarja("#1a1a20")),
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
    "daniel": {"tronco": "camiseta_preta", "manga_curta": "camiseta_preta", "antebraco": "pele", "coxa": "jeans", "canela": "jeans", "pe": "tenis",
               "pecas": ["est_caveira", "pulseiras"] + P_M},
    "luna": {"tronco": "camiseta_preta", "manga_curta": "camiseta_preta", "antebraco": "pele", "mao": "luva_preta", "cintura": "xadrez_verm",
             "coxa": "meia_cruz", "canela": "meia_cruz", "meia": "bota", "pe": "bota",
             "pecas": ["est_punk", "saia_luna", "choker", "correntes", "presilha_x"] + P_E},
    "alice": {"tronco": "preto", "braco": "preto", "antebraco": "preto", "coxa": "calca_preta", "canela": "calca_preta", "pe": "tenis",
              "pecas": ["est_raio"] + P_M},
    "nina": {"tronco": "raglan", "braco": "preto", "antebraco": "preto", "cintura": "saia_escura", "coxa": "pele", "canela": "pele", "meia": "meia", "pe": "sapato",
             "pecas": ["est_monstro", "alca_transversal", "fone_grande", "saia_nina", "presilha_caveira"] + P_E},
    "valentina": {"tronco": "top_cinza", "braco": "pele", "antebraco": "pele", "coxa": "jeans", "canela": "jeans", "pe": "bota",
                  "pecas": ["alcas_couro", "colar_contas"] + P_E},
    "sofia": {"tronco": "cardigan_escuro", "braco": "cardigan_escuro", "antebraco": "cardigan_escuro", "colarinho": "camisa", "cintura": "xadrez",
              "coxa": "pele", "canela": "meia", "meia": "meia", "pe": "sapato", "pecas": ["saia", "laco", "gola", "botoes_cardigan", "choker"] + P_E},
    "rafael": {"tronco": "colete", "braco": "camisa", "antebraco": "pele", "punho": "camisa", "colarinho": "camisa", "coxa": "calca_larga",
               "canela": "calca_larga", "pe": "tenis", "pecas": ["gravata_preta", "gola", "botoes_colete", "manga_dobrada", "faixa_tenis"] + P_M},
    "bia": {"tronco": "camiseta_preta", "manga_curta": "camiseta_preta", "antebraco": "pele", "cintura": "pele", "coxa": "jeans_claro", "canela": "jeans_claro",
            "pe": "tenis", "pecas": ["cinto_ilhos", "corrente_calca", "argolas"] + P_E},
    "caio": {"tronco": "jaqueta_couro", "braco": "jaqueta_couro", "antebraco": "jaqueta_couro", "mao": "luva_preta", "coxa": "cargo", "canela": "cargo",
             "pe": "bota", "pecas": ["gola_pelo", "punho_pelo", "camiseta_aberta", "crucifixo", "mochila_oliva", "machado", "joelheiras", "cinto_couro", "coldre_perna"] + P_E},
    "social_f": {"tronco": "camisa", "braco": "camisa", "antebraco": "camisa", "colarinho": "camisa", "cintura": "saia_escura", "coxa": "meia_calca",
                 "canela": "meia_calca", "pe": "sapato", "pecas": ["saia_nina", "gravata_preta", "gola", "botoes_colete"] + P_E},
    "esporte_m": {"tronco": "camiseta_azul", "braco": "camiseta_azul", "antebraco": "camiseta_azul", "coxa": "calca_preta", "canela": "calca_preta",
                  "pe": "tenis", "pecas": ["listra_lateral", "faixa_tenis"] + P_M},
    "clara": {"tronco": "colete_resgate", "braco": "manga_cinza", "antebraco": "manga_cinza", "mao": "luva_preta", "coxa": "caqui", "canela": "caqui",
              "pe": "bota", "pecas": ["bolsos_colete", "cruz_resgate", "bolsa_socorro", "cinto_couro", "faixa_braco"] + P_E},
    "inverno_f": {"tronco": "puffer", "braco": "puffer", "antebraco": "puffer", "mao": "luva_rosa", "cintura": "xadrez", "coxa": "meia_calca",
                  "canela": "meia_calca", "meia": "bota", "pe": "bota", "pecas": ["cachecol_rosa", "gorro", "saia"] + P_E},
}

PERFIS = {  # nome: (é garota, perfil)
    "miguel": (False, {"cabelo": "miguel"}),
    "sofia": (True, {"cabelo": "sofia"}),
    "daniel": (False, {"cabelo": "lobo", "cabelo_cor": "#3a2418", "brilho": "#7a5a44", "pele": "#e8b896", "iris": "#5a3a24", "k": 1.03,
                       "rosto": {"palpebra": 0.3}, "roupa": "daniel"}),
    "luna": (True, {"cabelo": "chanel", "cabelo_cor": "#2e1c16", "brilho": "#6a4a3e", "pele": "#f2d6c4", "iris": "#8a2a3a", "k": 0.9,
                    "rosto": {"palpebra": 0.25}, "roupa": "luna"}),
    "alice": (True, {"cabelo": "repicado", "cabelo_cor": "#1a1a1e", "cabelo_cor2": "#d8c89a", "pele": "#f6e2d4", "iris": "#5a5a66", "k": 0.92,
                     "rosto": {"palpebra": 0.35, "olheira": False}, "roupa": "alice"}),
    "nina": (True, {"cabelo": "espetado", "cabelo_cor": "#241c34", "brilho": "#5a4a7a", "pele": "#eec4a4", "iris": "#3a3434", "k": 0.91,
                    "rosto": {"palpebra": 0.45}, "roupa": "nina"}),
    "valentina": (True, {"cabelo": "camadas", "cabelo_cor": "#cdb07a", "brilho": "#f4e4b8", "pele": "#f2d2bc", "iris": "#4a7a4a", "k": 0.94,
                         "rosto": {"sardas": True, "olheira": False}, "roupa": "valentina"}),
}
PERFIS.update({
    "rafael": (False, {"cabelo": "curto", "cabelo_cor": "#121014", "brilho": "#3a3846", "pele": "#f0d2b8", "iris": "#a01818", "k": 1.06,
                       "rosto": {"palpebra": 0.42, "cicatriz": True, "olheira": False}, "roupa": "rafael"}),
    "bia": (True, {"cabelo": "bob", "cabelo_cor": "#e2d6a4", "brilho": "#fff6d0", "pele": "#f6dccb", "iris": "#2a4a8a", "k": 0.95,
                   "rosto": {"palpebra": 0.35, "olheira": False}, "roupa": "bia"}),
    "clara": (True, {"cabelo": "chanel", "cabelo_cor": "#4a2c1c", "brilho": "#8a5a3a", "pele": "#f2d0b4", "iris": "#3a6a5a", "k": 0.92,
                     "rosto": {"palpebra": 0.15, "olheira": False}, "roupa": "clara"}),
    "caio": (False, {"cabelo": "medio", "cabelo_cor": "#3a2416", "brilho": "#6a4a30", "pele": "#d8a888", "iris": "#4a3020", "k": 1.1,
                     "rosto": {"palpebra": 0.3, "barba": "#2a1a10", "sobrancelha": -0.5}, "roupa": "caio"}),
})
_so = [n for n in os.environ.get("PS1_ELENCO", "").split(",") if n]
if _so: PERFIS = {n: v for n, v in PERFIS.items() if n in _so or n in ("miguel", "sofia")}
TODOS = {n: Boneco(n, g, p) for n, (g, p) in PERFIS.items()}
garoto, garota = TODOS["miguel"], TODOS["sofia"]
EXTRAS = [b for n, b in TODOS.items() if n not in ("miguel", "sofia")]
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
    def anel(osso, a, b_, t, R, r, esc=(1, 1, 1)):
        p = J[a].lerp(J[b_], t); d = (J[b_] - J[a]).normalized()
        o = toro(R, r, p, MAT["preto"], seg=(12, 4)); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); o.scale = esc
        b.no_osso(o, osso); return o
    b.aneis = {
        "cos": [toro(0.122 * k, 0.016, (0, 0.0, hz + 0.04), MAT["preto"], seg=(14, 4))],
        "barra": [toro(0.124 * k, 0.012, (0, 0.0, hz + 0.075), MAT["preto"], seg=(14, 4))],
        "manga": [anel("braco" + l, "ombro" + l, "cotovelo" + l, 0.5, 0.052 * k, 0.014) for l in (".L", ".R")],
        "punho": [anel("antebraco" + l, "cotovelo" + l, "pulso" + l, 0.88, 0.04 * k, 0.01) for l in (".L", ".R")],
        "meia": [anel("canela" + l, "joelho" + l, "tornozelo" + l, 0.18, 0.05 * k, 0.012) for l in (".L", ".R")],
        "bermuda": [anel("coxa" + l, "quadril" + l, "joelho" + l, 0.55, 0.068 * k, 0.014) for l in (".L", ".R")],
    }
    for o in b.aneis["cos"] + b.aneis["barra"]: o.scale = (1, 0.78, 1); b.no_osso(o, "quadris")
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
    grupo("bolsos_colete", [caixa((0.06 * k, 0.03, 0.05 * k), (s_ * 0.05 * k, fy - 0.02, bz + dz), MAT["colete_resgate"]) for s_ in (-1, 1) for dz in (0.0, 0.08)]
          + [caixa((0.065 * k, 0.034, 0.012), (s_ * 0.05 * k, fy - 0.022, bz + dz + 0.025), MAT["preto"]) for s_ in (-1, 1) for dz in (0.0, 0.08)], "coluna")
    grupo("cruz_resgate", [caixa((0.045, 0.006, 0.045), (-0.055 * k, fy - 0.014, cz + 0.02), MAT["branco"]),
                           caixa((0.012, 0.008, 0.034), (-0.055 * k, fy - 0.017, cz + 0.02), MAT["laranja"]),
                           caixa((0.034, 0.008, 0.012), (-0.055 * k, fy - 0.017, cz + 0.02), MAT["laranja"])], "peito")
    grupo("bolsa_socorro", [caixa((0.09 * k, 0.06, 0.08 * k), (-0.14 * k, 0.0, hz - 0.02), MAT["laranja"]),
                            caixa((0.03, 0.004, 0.03), (-0.14 * k, -0.031, hz - 0.01), MAT["branco"])], "quadris")
    grupo("faixa_braco", [toro(0.055 * k, 0.012, J["ombro.L"].lerp(J["cotovelo.L"], 0.4), MAT["laranja"], (0, math.pi / 2 - 0.3, 0), (10, 3))], "braco.L")
    grupo("gravata_preta", [caixa((0.026, 0.012, 0.19), (0, fy - 0.016, cz - 0.03), MAT["preto"], rot=(0.1, 0, 0)),
                            caixa((0.03, 0.016, 0.026), (0, fy - 0.018, pz - 0.05), MAT["preto"])], "peito")
    grupo("botoes_colete", [esfera(0.007, (0.0, fy - 0.018, z), MAT["preto"], sub=0) for z in (cz - 0.06, bz + 0.05, bz - 0.01, hz + 0.06)], "coluna")
    for l, s_ in ((".L", 1), (".R", -1)):
        grupo("manga_dobrada", [toro(0.046 * k, 0.016, J["cotovelo" + l].lerp(J["pulso" + l], 0.05), MAT["camisa"], seg=(10, 4))], "antebraco" + l)
        grupo("faixa_tenis", [caixa((0.012, 0.07 * k, 0.025), (J["pe" + l].x + s_ * 0.04 * k, J["pe" + l].y + 0.03, 0.035), MAT["vermelho_tenis"], rot=(0, 0, 0.3 * s_))], "pe" + l)
        grupo("punho_pelo", [toro(0.05 * k, 0.02, J["cotovelo" + l].lerp(J["pulso" + l], 0.9), MAT["pelo_creme"], seg=(10, 4))], "antebraco" + l)
        grupo("joelheiras", [caixa((0.09 * k, 0.05, 0.1 * k), J["joelho" + l] + Vector((0, -0.045, 0)), MAT["joelheira"]),
                             caixa((0.08 * k, 0.04, 0.16 * k), J["joelho" + l].lerp(J["tornozelo" + l], 0.35) + Vector((0, -0.04, 0)), MAT["joelheira"])], "canela" + l)
        grupo("listra_lateral", [caixa((0.012, 0.012, 0.75 * k), (J["quadril" + l].x + s_ * 0.075 * k, 0, J["quadril" + l].z * 0.5), MAT["branco"])], "coxa" + l)
    for s_ in (-1, 1):
        for e_ in b.aneis.get("manga", [])[:0]: pass
    grupo("argolas", [toro(0.02, 0.003, b.ponto(s_ * 92, -28, 1.0) + Vector((0, 0, -0.03)), MAT["prata"], (0, math.pi / 2, 0), (12, 3)) for s_ in (-1, 1)], "cabeca")
    grupo("cinto_ilhos", [toro(0.13 * k, 0.014, (0, 0.0, hz + 0.02), MAT["preto"], seg=(16, 3))]
          + [esfera(0.006, (0.13 * k * math.sin(a_), -0.1 * k * math.cos(a_), hz + 0.02), MAT["prata"], sub=0) for a_ in np.linspace(-1.3, 1.3, 9)]
          + [caixa((0.03, 0.01, 0.024), (0, fy - 0.03, hz + 0.02), MAT["prata"])], "quadris")
    grupo("cinto_couro", [toro(0.13 * k, 0.016, (0, 0.0, hz + 0.02), MAT["couro"], seg=(16, 3)), caixa((0.035, 0.01, 0.028), (0, fy - 0.03, hz + 0.02), MAT["ferro"])], "quadris")
    grupo("coldre_perna", [caixa((0.05, 0.04, 0.12 * k), (0.11 * k, -0.02, hz - 0.12), MAT["preto"]), caixa((0.03, 0.03, 0.06), (0.11 * k, -0.04, hz - 0.04), MAT["preto"])], "coxa.L")
    grupo("gola_pelo", [toro(0.085 * k, 0.03 * k, (0, -0.005, pz - 0.035), MAT["pelo_creme"], (0.35, 0, 0), (12, 5))]
          + [caixa((0.045 * k, 0.02, 0.12 * k), (s_ * 0.05 * k, fy - 0.02, cz + 0.02), MAT["pelo_creme"], rot=(0.15, 0, -0.35 * s_)) for s_ in (-1, 1)], "peito")
    grupo("camiseta_aberta", [caixa((0.075 * k, 0.012, 0.24 * k), (0, fy - 0.006, cz - 0.08), MAT["camiseta"])], "peito")
    grupo("crucifixo", [toro(0.07 * k, 0.0025, (0, -0.012, pz - 0.06), MAT["prata"], (0.55, 0, 0), (14, 3)),
                        caixa((0.006, 0.006, 0.035), (0, fy - 0.02, cz + 0.02), MAT["prata"]), caixa((0.022, 0.006, 0.006), (0, fy - 0.02, cz + 0.028), MAT["prata"])], "peito")
    grupo("mochila_oliva", [caixa((0.24 * k, 0.12 * k, 0.32 * k), (0, 0.15 * k, cz - 0.08), MAT["oliva"]),
                            caixa((0.2 * k, 0.05, 0.12 * k), (0, 0.23 * k, cz - 0.14), MAT["oliva"]),
                            caixa((0.26 * k, 0.1 * k, 0.05), (0, 0.15 * k, cz + 0.09), MAT["oliva"])]
          + [caixa((0.035, 0.03, 0.3 * k), (s_ * 0.075 * k, fy - 0.012, cz - 0.04), MAT["oliva"], rot=(0.05, 0, 0)) for s_ in (-1, 1)], "peito")
    grupo("machado", [cilindro(0.011, 0.5 * k, (-0.09 * k, 0.24 * k, cz + 0.12), MAT["madeira_cabo"], lados=6, rot=(0, 0.35, 0)),
                      caixa((0.1 * k, 0.012, 0.07 * k), (-0.16 * k, 0.24 * k, cz + 0.33), MAT["ferro"], rot=(0, 0.35, 0))], "peito")
    grupo("colar_pingente", [toro(0.075 * k, 0.003, (0, -0.01, pz - 0.05), MAT["couro"], (0.5, 0, 0), (14, 3)),
                             cilindro(0.01, 0.005, (0, fy - 0.014, cz + 0.05), MAT["prata"], lados=8, rot=(math.pi / 2, 0, 0))], "peito")
    grupo("choker", [toro(0.052 * k, 0.012, (0, -0.003, pz + 0.01), MAT["couro"], seg=(14, 4))]
          + [esfera(0.006, (0.052 * k * math.sin(a), -0.003 - 0.052 * k * math.cos(a), pz + 0.01), MAT["prata"], sub=0) for a in np.linspace(-1.2, 1.2, 7)], "peito")
    grupo("correntes", [toro(0.07 * k + i * 0.01, 0.004, (0, -0.006 - i * 0.004, pz - 0.02 - i * 0.015), MAT["prata"], (0.35, 0, 0), (16, 3)) for i in range(2)]
          + [caixa((0.004, 0.004, 0.05), (0, fy - 0.02, cz - 0.02), MAT["prata"]), caixa((0.03, 0.004, 0.004), (0, fy - 0.02, cz - 0.005), MAT["prata"])], "peito")
    grupo("alca_transversal", [caixa((0.035, 0.012, 0.62 * k), (0, fy - 0.014, cz - 0.08), MAT["roxo"], rot=(0.0, -0.75, 0)),
                               caixa((0.04, 0.016, 0.04), (0.04 * k, fy - 0.02, cz - 0.11), MAT["couro"], rot=(0, -0.75, 0))], "peito")
    f_ = [toro(0.078 * k, 0.012, (0, 0.03, pz + 0.02), MAT["cinza_fone"], (0.55, 0, 0), (12, 4))]
    for s in (-1, 1):
        f_.append(cilindro(0.045 * k, 0.045, (s * 0.065 * k, -0.035, pz - 0.035), MAT["cinza_fone"], lados=8, rot=(0, math.pi / 2, 0)))
        f_.append(cilindro(0.02 * k, 0.05, (s * 0.065 * k, -0.035, pz - 0.035), MAT["amarelo"], lados=6, rot=(0, math.pi / 2, 0)))
    grupo("fone_grande", f_, "peito")
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.2 * k, radius2=0.14 * k, depth=0.2 * k, location=(0, 0.005, hz - 0.07))
    o = bpy.context.object; o.data.materials.append(MAT["xadrez_verm"]); grupo("saia_luna", [o], "quadris")
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.22 * k, radius2=0.14 * k, depth=0.24 * k, location=(0, 0.005, hz - 0.08))
    o = bpy.context.object; o.data.materials.append(MAT["saia_escura"]); grupo("saia_nina", [o], "quadris")
    grupo("alcas_couro", [caixa((0.016, 0.2 * k, 0.008), (s * 0.075 * k, 0.0, cz + 0.08), MAT["couro"]) for s in (-1, 1)]
          + [caixa((0.17 * k, 0.012, 0.02), (0, fy - 0.004, cz + 0.02), MAT["couro"])], "peito")
    grupo("colar_contas", [esfera(0.007, (0.07 * k * math.sin(a), -0.07 * k * math.cos(a) - 0.01, pz - 0.05 - 0.04 * math.cos(a)), MAT["contas"], sub=0)
                           for a in np.linspace(-1.3, 1.3, 15)], "peito")
    hc, (rx_, ry_, rz_) = b.centro, b.raios
    grupo("presilha_x", [caixa((0.05, 0.006, 0.008), b.ponto(140, 40, 1.17), MAT["prata"], rot=(0, a_, 0.5)) for a_ in (0.7, -0.7)]
          + [caixa((0.06, 0.006, 0.007), b.ponto(150, 52, 1.16), MAT["prata"], rot=(0, 0.3, 0.6))], "cabeca")
    grupo("presilha_caveira", [esfera(0.02, b.ponto(140, 45, 1.2), MAT["amarelo"], esc=(1, 0.5, 1.1)),
                               caixa((0.006, 0.004, 0.03), b.ponto(140, 33, 1.2), MAT["amarelo"])], "cabeca")
    for nome in ("est_lua", "est_raio", "est_caveira", "est_monstro", "est_punk"):
        o = plano((0.14 * k, 0.14 * k), (0, fy - 0.012, cz - 0.075), MAT[nome], rot=(math.pi / 2, 0, 0)); grupo(nome, [o], "peito")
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

for b in TODOS.values(): detalhes(b)
CRIATURA = Criatura(); CRIATURA.esconder()
SORRISO = Sorriso(); SORRISO.esconder()

celular = caixa((0.05, 0.01, 0.1), (0, 0, 0), material("cel", "#141414"))
caixa((0.044, 0.002, 0.09), (0, -0.006, 0), material("cel_tela", "#a9cbff", emissao=2.5)).parent = celular
garoto.no_osso(celular, "mao.R")
celular.location = (0.0, 0.0, 0.0)

# =============== objetos de cena (low-poly, cores chapadas) ===============
def lixeira(p, c="#2f6a3a"):
    m = material("lixeira_" + c, c, rugosidade=0.5)
    cilindro(0.22, 0.7, (p[0], p[1], 0.35), m, lados=8); cilindro(0.24, 0.06, (p[0], p[1], 0.72), m, lados=8)
def caixa_correio(p, rot=0):
    caixa((0.06, 0.06, 1.0), (p[0], p[1], 0.5), material("cc_haste", "#3a3a3a"))
    caixa((0.25, 0.42, 0.25), (p[0], p[1], 1.1), material("cc", "#c83a2a", rugosidade=0.4), rot=(0, 0, rot))
def bicicleta(p, rot=0, c="#2a6ad8"):
    m = material("bici_" + c, c, rugosidade=0.4); pn = material("pneu", "#141414")
    ca, sa = math.cos(rot), math.sin(rot)
    for d in (-0.5, 0.5):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.32, minor_radius=0.025, major_segments=12, minor_segments=4,
                                         location=(p[0] + d * sa, p[1] + d * ca, 0.34), rotation=(0, math.pi / 2, -rot))
        bpy.context.object.data.materials.append(pn)
    caixa((0.04, 1.0, 0.04), (p[0], p[1], 0.62), m, rot=(0, 0, -rot)); caixa((0.04, 0.04, 0.5), (p[0] + 0.15 * sa, p[1] + 0.15 * ca, 0.55), m)
    caixa((0.4, 0.04, 0.04), (p[0] + 0.45 * sa, p[1] + 0.45 * ca, 0.95), m, rot=(0, 0, -rot + math.pi / 2))
    caixa((0.1, 0.22, 0.05), (p[0] - 0.2 * sa, p[1] - 0.2 * ca, 0.85), pn, rot=(0, 0, -rot))
def maquina_venda(p, rot=0, c="#d8302a"):
    caixa((0.9, 0.75, 1.85), (p[0], p[1], 0.92), material("mv_" + c, c, rugosidade=0.4), rot=(0, 0, rot))
    pr = np.zeros((16, 12, 3), np.float32) + 0.9
    for y in range(1, 16, 4):
        for x in range(1, 12, 3): pr[y:y + 2, x:x + 2] = cor(["#3a8ad9", "#e8c33a", "#3ab86a", "#d93a3a", "#f08a3a"][int(rng.integers(0, 5))])
    fx, fy = -math.sin(rot) * 0.39, -math.cos(rot) * 0.39
    caixa((0.7, 0.02, 1.0), (p[0] + fx, p[1] + fy, 1.2), material("mv_vit", img=imagem("mv_vit" + c, pr), emissao=2.5), rot=(0, 0, rot))
    luz("POINT", (p[0] + fx * 2.2, p[1] + fy * 2.2, 1.2), 15, "#eaf2ff", alcance=3, shadow_soft_size=0.3)
def vaso(p, r=0.18, c_fol="#4a7a3a"):
    cilindro(r, r * 1.4, (p[0], p[1], p[2] + r * 0.7), material("vaso_d", "#b0603a"), lados=8)
    fm = material("fol_d" + c_fol, img=imagem("fol_d" + c_fol, folhas(c_fol)))
    for j in range(3): esfera(r * 1.2, (p[0] + R0() * r * 3, p[1] + R0() * r * 3, p[2] + r * 1.6 + j * r * 0.6), fm, sub=0)
def cartaz(p, tam, rot_z, semente):
    r_ = np.random.default_rng(semente); a = np.zeros((24, 16, 3), np.float32) + cor(["#f0e0c0", "#202030", "#d84a3a", "#3a6ad8"][semente % 4])
    for _ in range(6):
        x, y, w, h = r_.integers(0, 14), r_.integers(0, 22), r_.integers(2, 10), r_.integers(1, 6)
        a[y:y + h, x:x + w] = cor(["#f4f4f0", "#111111", "#e8c33a", "#d83a6a", "#3ab8a8"][int(r_.integers(0, 5))])
    plano(tam, p, material(f"cartaz{semente}", img=imagem(f"cartaz{semente}", a)), rot=(math.pi / 2, 0, rot_z))
def caixote(p, n=1, c="#9a7048"):
    m = material("caixote_" + c, img=imagem("caixote_" + c, tabua(c)))
    for k in range(n): caixa((0.55, 0.55, 0.5), (p[0] + R0() * 0.3, p[1] + R0() * 0.3, 0.25 + k * 0.5), m, rot=(0, 0, R0() * 2))
def saco_lixo(p):
    esfera(0.3, (p[0], p[1], 0.22), material("saco", "#121216", rugosidade=0.15), sub=1, esc=(1, 0.9, 0.75), rot=(0, 0, rng.random() * 3))
def cone_transito(p):
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.16, depth=0.55, location=(p[0], p[1], 0.3)); bpy.context.object.data.materials.append(material("cone_t", "#f06a2a"))
    caixa((0.36, 0.36, 0.04), (p[0], p[1], 0.02), material("cone_b", "#2a2a2a"))
def poste_luz(p, c="#ffe0a0", forca=80):
    caixa((0.1, 0.1, 3.6), (p[0], p[1], 1.8), material("poste_d", "#2a2a2e")); esfera(0.18, (p[0], p[1], 3.7), material("globo_d" + c, c, emissao=8), sub=1)
    luz("POINT", (p[0], p[1], 3.5), forca, c, alcance=10, shadow_soft_size=0.4)
def varal(x0, x1, y, z, n=6):
    caixa((abs(x1 - x0), 0.01, 0.01), ((x0 + x1) / 2, y, z), material("corda", "#d8d8d8"))
    for k in range(n):
        x = x0 + (x1 - x0) * (k + 0.5) / n
        caixa((0.35, 0.02, 0.45), (x, y, z - 0.25), material(f"roupa_v{k % 5}", ["#d84a4a", "#4a7ad8", "#f0e8d8", "#e8c33a", "#6a4a8a"][k % 5]), rot=(0, 0, R0()))
def luzinhas(p0, p1, n=14):
    for k in range(n):
        t = k / (n - 1); q = Vector(p0).lerp(Vector(p1), t); q.z -= 0.25 * math.sin(math.pi * t)
        esfera(0.04, q, material(f"luzinha{k % 4}", ["#ff4a4a", "#4aff6a", "#4a8aff", "#ffd84a"][k % 4], emissao=10), sub=0)

def decorar_rua(X):
    for s_ in (-1, 1):
        for i, y in enumerate(range(25, -90, -15)):
            caixa_correio((X + s_ * 5.7, y + 1.4), 0)
            lixeira((X + s_ * 5.6, y - 2.6), ("#2f6a3a", "#3a4a8a", "#6a6a6a")[i % 3])
            if i % 2 == 0: lixeira((X + s_ * 5.6, y - 3.2), "#8a6a2a")
            if i % 3 == 1: bicicleta((X + s_ * 5.95, y - 1.0), 0, ("#2a6ad8", "#d83a3a", "#e8c33a")[i % 3])
            for py in (-3.0, 3.0): vaso((X + s_ * 7.0, y + py, 0.25))
    maquina_venda((X - 5.5, -8.5), math.pi / 2); maquina_venda((X + 5.5, -40), -math.pi / 2, "#2a6ad8")
    for y in (-14, -30): cone_transito((X + 3.2, y))

def decorar_neve(X):
    for s_ in (-1, 1):
        for i, y in enumerate(range(18, -30, -12)):
            luzinhas((X + s_ * 5.95, y - 3.3, 4.0), (X + s_ * 5.95, y + 3.3, 4.0))
            caixa((0.7, 0.7, 2), (X + s_ * 10, y + 1.5, 6.0), material("chamine_nv", img=imagem("chamine_nv", tijolo()), escala=(1, 2)))
            caixa((0.75, 0.75, 0.12), (X + s_ * 10, y + 1.5, 7.05), material("neve_topo2", "#f4f6f8"))
            caixa_correio((X + s_ * 5.0, y + 2.5), 0)
    for py in (4, -12):  # bonecos de neve
        b = material("neve_bn", "#f4f6f8")
        esfera(0.45, (X - 4.5, py, 0.4), b); esfera(0.32, (X - 4.5, py, 1.05), b); esfera(0.22, (X - 4.5, py, 1.5), b)
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.04, depth=0.2, location=(X - 4.5 + 0.2, py, 1.5), rotation=(0, math.pi / 2, 0))
        bpy.context.object.data.materials.append(material("cenoura", "#f07a2a"))
        caixa((0.5, 0.06, 0.08), (X - 4.5, py, 1.25), material("cachecol_bn", "#c83a3a"))

def decorar_beco(X):
    for y in (-8, -3, 5, 9): saco_lixo((X - 2.3 + R0(), y))
    caixote((X + 2.3, -6), 2); caixote((X + 2.2, 7), 3, "#7a5a3a"); caixote((X - 2.4, 0.8), 1)
    for y in range(-12, 14, 5):
        for s_ in (-1, 1): caixa((0.4, 0.6, 0.45), (X + s_ * 2.6, y, 3.0 + (y % 3)), material("ar_beco", "#c8c8c4"))
    for s_ in (-1, 1): cilindro(0.06, 12, (X + s_ * 2.72, -9 + s_ * 4, 6), material("cano", "#5a5a5e"), lados=6)
    varal(X - 2.7, X + 2.7, 2.5, 5.0); varal(X - 2.7, X + 2.7, -4.5, 6.2, 7)
    for k, y in enumerate((-10, -5.5, 3.5, 11)): cartaz((X - 2.77, y, 1.6), (0.7, 1.0), math.pi / 2, 20 + k)
    for k, y in enumerate((-7.5, 1.5, 8)): cartaz((X + 2.77, y, 1.7), (0.6, 0.9), -math.pi / 2, 30 + k)
    maquina_venda((X + 2.3, 11.5), -math.pi / 2, "#e8e4dc"); bicicleta((X - 2.5, -1.8), 0, "#e8e8e8")
    caixa((0.6, 0.02, 0.25), (X - 2.77, 6.5, 2.6), material("neon_beco", "#ff4a8a", emissao=10), rot=(0, 0, math.pi / 2))

def decorar_parque(X):
    flor = [material(f"flor_pq{i}", c) for i, c in enumerate(("#e85a6a", "#f0d04a", "#f4f4f4", "#b06ad8", "#f08a3a"))]
    arb = material("arb_pq", img=imagem("arb_pq", folhas("#4a7a3a")))
    for s_ in (-1, 1):
        for y in range(-20, 21, 2):
            esfera(0.35 + rng.random() * 0.15, (X + s_ * 1.9, y + R0(), 0.25), arb, sub=1, esc=(1, 1, 0.7))
            for k in range(3): esfera(0.05, (X + s_ * (2.4 + rng.random() * 0.8), y + rng.random() * 2, 0.06), flor[int(rng.integers(0, 5))], sub=0)
        for y in (-12, 0, 12): poste_luz((X + s_ * 1.5, y), "#fff0c0", 20)
        lixeira((X + s_ * 1.5, 6), "#3a6a3a")
    for k in range(6): esfera(0.06, (X + 3 + k * 0.4, 8, 3.5 + math.sin(k) * 0.3), material("balao" + str(k % 3), ["#e83a4a", "#3a8ae8", "#e8d83a"][k % 3]), sub=0)

def decorar_quarto(X):
    for k, (y, z) in enumerate(((-0.8, 1.7), (0.2, 1.9), (-1.4, 1.2))): cartaz((X - 2.16, y, z), (0.5, 0.7), math.pi / 2, 40 + k)
    cartaz((X + 2.16, -0.6, 1.7), (0.6, 0.8), -math.pi / 2, 44)
    mad = material("estante_q", "#4a3020")
    caixa((0.3, 1.0, 0.04), (X + 2.0, -1.0, 1.3), mad); caixa((0.3, 1.0, 0.04), (X + 2.0, -1.0, 1.0), mad)
    for k in range(9): caixa((0.2, 0.05, 0.22 + rng.random() * 0.06), (X + 2.0, -1.45 + k * 0.1, 1.44), material(f"livro_q{k % 4}", ["#8a2a2a", "#2a4a8a", "#3a6a3a", "#c8a040"][k % 4]))
    caixa((0.08, 0.35, 1.0), (X + 2.05, 0.3, 0.55), material("guitarra", "#a83a2a"), rot=(0.15, 0, 0))  # violão encostado
    cilindro(0.17, 0.08, (X + 2.0, 0.3, 0.25), material("guitarra_c", "#a83a2a"), lados=10, rot=(0, math.pi / 2, 0))
    plano((1.4, 1.0), (X + 0.2, -0.6, 0.004), material("tapete_q", img=imagem("tapete_q", xadrez(base="#6a3a4a", l1="#4a2a3a", l2="#c8a0a8")), escala=(2, 2)))
    caixa((0.35, 0.25, 0.4), (X + 0.9, 1.3, 0.2), material("mochila_q", "#2a3a5a"), rot=(0.1, 0, 0.3))
    for k in range(4): caixa((0.4, 0.3, 0.06), (X - 0.6 + R0(), -1.4 + R0(), 0.03 + k * 0.06), material(f"roupa_q{k % 3}", ["#1c1c20", "#e8e4dc", "#3a4a6a"][k % 3]), rot=(0, 0, R0() * 3))
    luzinhas((X - 2.1, 1.9, 2.5), (X + 2.1, 1.9, 2.5), 18)

def decorar_ponto(X):
    for k in range(2): cartaz((X + 0.6 + k * 1.2, 1.18, 1.5), (0.8, 1.2), 0, 50 + k)
    lixeira((X - 2.2, 0.3), "#5a5a5a"); maquina_venda((X + 3.6, 0.6), 0, "#2a8a5a")

def decorar_escola(X):
    for k, y in enumerate(range(-20, 21, 5)): cartaz((X + 1.94, y, 1.6), (0.7, 0.9), -math.pi / 2, 60 + k)
    for y in (-15, 2, 16): vaso((X + 1.7, y, 0), 0.22)
    caixa((0.15, 0.3, 0.5), (X + 1.92, -6, 1.2), material("extintor", "#d8302a"))

def relogio(p, rot_z):
    cilindro(0.18, 0.04, p, material("relogio", "#f4f0e8"), lados=12, rot=(math.pi / 2, 0, rot_z))
    for a, l in ((0.6, 0.11), (2.2, 0.07)):
        caixa((0.015, 0.005, l), (p[0] + math.cos(rot_z) * 0.0, p[1] - math.cos(rot_z) * 0.025, p[2] + l / 2 * 0.8), material("ponteiro", "#141414"), rot=(0, a, rot_z))

def decorar_cozinha(X):
    louca = [material(f"louca{i}", c, rugosidade=0.3) for i, c in enumerate(("#f4f4f0", "#e8c8a0", "#a8c8e8", "#d85a4a"))]
    for k in range(5): cilindro(0.045, 0.1, (X - 2.6 + k * 0.18, 3.0, 0.97), louca[k % 4], lados=8)  # canecas
    for k in range(4): cilindro(0.12, 0.012, (X - 2.0, 3.05, 0.93 + k * 0.014), louca[0], lados=12)  # pilha de pratos
    caixa((0.55, 0.38, 0.32), (X + 1.6, 3.05, 1.08), material("microondas", "#2a2a2e")); caixa((0.3, 0.02, 0.22), (X + 1.5, 2.85, 1.08), material("mo_vidro", "#1a2a3a"))
    caixa((0.28, 0.18, 0.2), (X - 0.2, 3.05, 1.02), material("torradeira", "#c8c8d0", rugosidade=0.2))
    for k in range(4):  # utensílios pendurados
        caixa((0.02, 0.02, 0.28), (X - 0.9 + k * 0.15, 3.38, 1.35), material("utensilio", "#8a8a90", rugosidade=0.25))
    caixa((0.8, 0.03, 0.02), (X - 0.68, 3.39, 1.5), material("barra_ut", "#6a6a70"))
    relogio((X - 1.5, 3.42, 2.05), 0)
    cartaz((X + 0.6, 3.43, 1.9), (0.35, 0.5), 0, 70)  # calendário
    for k in range(6): caixa((0.05, 0.02, 0.05), (X + 2.5 + R0(), 2.64, 1.2 + rng.random() * 0.5), material(f"ima{k % 3}", ["#e83a4a", "#3a8ae8", "#e8d83a"][k % 3]))
    cilindro(0.16, 0.06, (X - 0.6, 0.4, 0.8), louca[2], lados=10)  # fruteira
    for k in range(5): esfera(0.045, (X - 0.6 + R0() * 0.6, 0.4 + R0() * 0.6, 0.86), material(f"fruta{k % 3}", ["#e8402a", "#f0c83a", "#7ab83a"][k % 3]), sub=0)
    for sx in (-0.45, 0.25): cilindro(0.1, 0.012, (X - 0.6 + sx, 0.25, 0.77), louca[0], lados=10)
    for sy in (-0.55, 1.35):  # cadeiras (só enfeite)
        caixa((0.4, 0.4, 0.04), (X - 0.6, 0.4 + sy, 0.45), material("cadeira_cz", "#a8885a"))
        caixa((0.4, 0.04, 0.45), (X - 0.6, 0.4 + sy + (0.2 if sy > 0 else -0.2), 0.7), material("cadeira_cz", "#a8885a"))
        for dx in (-0.17, 0.17):
            for dy in (-0.17, 0.17): caixa((0.03, 0.03, 0.44), (X - 0.6 + dx, 0.4 + sy + dy, 0.22), material("cadeira_cz", "#a8885a"))
    cilindro(0.008, 0.8, (X - 0.6, 0.4, 2.3), material("fio_lustre", "#202020"), lados=4)
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.25, radius2=0.08, depth=0.2, location=(X - 0.6, 0.4, 1.85))
    bpy.context.object.data.materials.append(material("lustre_cz", "#e8d8a0", emissao=3))
    luz("POINT", (X - 0.6, 0.4, 1.7), 25, "#ffe8c0", alcance=5, shadow_soft_size=0.3)
    for y in (-2.0, 0.4): vaso((X + 3.35, y, 0.9), 0.1)
    plano((1.6, 1.0), (X - 0.6, 0.4, 0.004), material("tapete_cz", img=imagem("tapete_cz", xadrez(base="#c8a060", l1="#a87a40", l2="#f0e0b0")), escala=(2, 2)))
    caixa((0.5, 0.3, 0.02), (X - 1.2, 3.0, 0.925), material("tabua_corte", "#b8905a")); cilindro(0.1, 0.12, (X + 0.6, 3.0, 0.98), material("panela", "#3a3a3e", rugosidade=0.3), lados=10)

def decorar_escritorio(X):
    for ix in (-2.6, 0.0, 2.6):
        for iy in (-3.5, -1.0, 1.5, 4.0):
            cilindro(0.04, 0.1, (X + ix + 0.45, iy - 0.1, 0.81), material(f"caneca_es{int(iy) % 3}", ["#f4f4f0", "#3a6ad8", "#d84a3a"][int(iy) % 3]), lados=8)
            for k in range(3): caixa((0.21, 0.29, 0.01), (X + ix - 0.45 + R0(), iy - 0.1 + R0(), 0.77 + k * 0.01), material("papel", "#f4f4f0"), rot=(0, 0, R0() * 2))
            if (int(ix) + int(iy)) % 2: vaso((X + ix - 0.55, iy + 0.2, 0.76), 0.06)
    caixa((0.05, 2.4, 1.2), (X - 4.93, -1.5, 1.6), material("lousa_branca", "#f4f4f2", rugosidade=0.2))
    for k in range(5): caixa((0.02, 0.3 + rng.random() * 0.5, 0.03), (X - 4.9, -2.3 + k * 0.35, 1.3 + rng.random() * 0.8), material(f"marcador{k % 3}", ["#2a4ad8", "#d83a3a", "#1a1a1a"][k % 3]))
    relogio((X - 4.92, 2.5, 2.3), math.pi / 2)
    for k, y in enumerate((-5.5, 5.5)): cartaz((X - 4.93, y, 1.7), (0.7, 1.0), math.pi / 2, 80 + k)
    caixa((0.5, 1.8, 1.0), (X - 4.7, 0.8, 0.5), material("arquivo", "#8a8e94", rugosidade=0.4))

def decorar_sala(X):
    relogio((X, 4.4, 2.6), 0)
    for k, x in enumerate((-3.2, -2.4, 2.6, 3.3)): cartaz((X + x, 4.43, 1.9), (0.5, 0.7), 0, 90 + k)
    for ix in (-2.4, -0.8, 0.8, 2.4):
        for iy in (-2.8, -1.4, 0.0, 1.4):
            if rng.random() < 0.5: caixa((0.3, 0.15, 0.35), (X + ix + 0.32, iy - 0.2, 0.18), material(f"mochila_sa{int(ix) % 3}", ["#2a3a5a", "#7a2a2a", "#2a5a3a"][int(ix) % 3]), rot=(0.2, 0, 0))
            if rng.random() < 0.6:
                caixa((0.25, 0.32, 0.03), (X + ix, iy, 0.75), material("caderno", ["#e8c33a", "#3a8ad9", "#d84a4a"][int(iy) % 3]), rot=(0, 0, R0() * 2))
    caixa((0.35, 2.5, 1.8), (X - 3.8, -1.5, 0.9), material("estante_sa", "#8a6040"))
    for k in range(18): caixa((0.25, 0.08, 0.28), (X - 3.75, -2.6 + k * 0.12, 1.25 + (k % 2) * 0.55), material(f"livro_sa{k % 4}", ["#8a2a2a", "#2a4a8a", "#3a6a3a", "#c8a040"][k % 4]))
    vaso((X - 3.8, 3.5, 0), 0.25)
    cilindro(0.15, 0.1, (X - 1.5, 3.3, 0.8), material("globo_sa", "#3a8ad9"), lados=10)
    esfera(0.14, (X - 1.2, 3.3, 0.95), material("globo_mapa", "#4ab86a"), sub=1)

def decorar_loja(X):
    caixa((0.4, 1.0, 1.4), (X + 3.4, 1.0, 0.7), material("revisteiro", "#5a5a5e"))
    for k in range(8): caixa((0.03, 0.2, 0.28), (X + 3.18, 0.6 + (k % 4) * 0.22, 0.6 + (k // 4) * 0.45), material(f"revista{k % 4}", ["#e83a6a", "#3ab8e8", "#e8d83a", "#f4f4f0"][k % 4]))
    for k, y in enumerate((-2.5, 2.5, 4.0)): cartaz((X + 3.95, y, 1.8), (0.6, 0.9), -math.pi / 2, 100 + k)
    for k in range(5): cilindro(0.04, 0.12, (X + 2.2 + k * 0.1, -3.0, 1.06), material(f"bala{k % 3}", ["#e83a4a", "#3a8ae8", "#e8d83a"][k % 3]), lados=6)
    lixeira((X + 3.5, -4.3), "#3a3a3a"); cone_transito((X - 1.2, -4.2))

def decorar_lavanderia(X):
    for y in (-1.5, 2.5):
        cilindro(0.25, 0.35, (X + 0.3, y, 0.18), material("cesto", "#e8dcb8"), lados=10)
        for k in range(3): esfera(0.12, (X + 0.3 + R0(), y + R0(), 0.36 + k * 0.05), material(f"roupa_lv{k}", ["#e8e4dc", "#3a4a8a", "#d84a4a"][k]), sub=0, esc=(1.4, 1, 0.5))
    for k, y in enumerate((-3, 0.5, 3.5)): cartaz((X + 3.95, y, 1.7), (0.6, 0.9), -math.pi / 2, 110 + k)
    relogio((X + 3.95, -1.2, 2.3), -math.pi / 2); vaso((X + 3.6, 4.3, 0), 0.2)
    maquina_venda((X + 3.5, -4.0), -math.pi / 2, "#3a6ad8")

def decorar_biblioteca(X):
    relogio((X - 4.92, 0, 2.8), math.pi / 2)
    for iy in (-1.2, -3.2):
        for k in range(6): caixa((0.25, 0.32, 0.04 + rng.random() * 0.06), (X - 1.2 + k * 0.5, iy + R0(), 0.8), material(f"livro_bb{k % 4}", ["#8a2a2a", "#2a4a8a", "#3a6a3a", "#c8a040"][k % 4]), rot=(0, 0, R0() * 2))
    vaso((X - 4.5, 5.4, 0), 0.3); vaso((X + 4.5, 5.4, 0), 0.3)
    caixa((1.2, 0.6, 1.0), (X + 3.8, -5.0, 0.5), material("balcao_bb", "#6a4a30"))

# =============== lugares (cada um longe do outro em X) ===============
LUGAR = {"rua": 0, "corredor": 300, "beco": 600, "escola": 900, "tvs": 1200, "agua": 1500,
         "quarto": 1800, "estacao": 2100, "ponto": 2400, "terraco": 2700, "praia": 3000,
         "escritorio": 3300, "sala": 6000, "parque": 3900, "loja": 4200, "neve": 4500,
         "salar": -3300, "biblioteca": -300, "fliperama": -600, "quadra": -900, "cozinha": -1200,
         "metro": -1500, "cinema": -1800, "estufa": -2100,
         "estudio": -2400, "floresta": -2700, "lavanderia": -3000}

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
    cort = np.zeros((16, 12, 3), np.float32) + cor("#ffcf8a"); cort[:, :3] = cort[:, -3:] = cor("#c86a5a"); cort[:2] = cor("#a84a4a")
    JAN = [jan, jan, material("jan_luz", img=imagem("jan_luz", cort), emissao=2.2),
           material("jan_cort", img=imagem("jan_cort", np.where(np.arange(12)[None, :, None] % 4 < 2, cor("#e8e0f0"), cor("#c8c0d8")) * np.ones((16, 12, 3))))]
    tij_ch = material("chamine", img=imagem("chamine", tijolo()), escala=(1, 2)); calha = material("calha_r", "#8a8e94", rugosidade=0.4)
    flor = [material(f"flor_r{i}", c) for i, c in enumerate(("#e85a6a", "#f0d04a", "#f4f4f4", "#b06ad8"))]
    fol_r = [material("fol_r1", img=imagem("fol_r1", folhas("#4a7a3a"))), material("fol_r2", img=imagem("fol_r2", folhas("#3a6a3a")))]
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
                    caixa((0.1, 1.2, 1.3), (cx_ - s * 4.02, y + jy, jz), JAN[int(rng.integers(0, 4))]); caixa((0.12, 1.4, 0.1), (cx_ - s * 4.04, y + jy, jz - 0.7), cx)
                    caixa((0.05, 0.06, 1.3), (cx_ - s * 4.08, y + jy, jz), cx); caixa((0.05, 1.2, 0.06), (cx_ - s * 4.08, y + jy, jz + 0.1), cx)  # caixilho
                    for py in (-0.64, 0.64): caixa((0.08, 0.08, 1.4), (cx_ - s * 4.06, y + jy + py, jz), cx)
                    if jz < 2:  # floreira na janela de baixo
                        caixa((0.25, 1.2, 0.18), (cx_ - s * 4.15, y + jy, jz - 0.82), material("floreira", "#7a4a32"))
                        for k_ in range(5): esfera(0.07, (cx_ - s * 4.17, y + jy - 0.5 + k_ * 0.25, jz - 0.68), flor[(i + k_) % 4], sub=0)
            caixa((0.12, 1.1, 2.1), (cx_ - s * 4.02, y, 1.05), material("porta", ("#5a3c2a", "#2f4a6a", "#7a2a2a", "#3a5a3a")[i % 4]))
            esfera(0.03, (cx_ - s * 4.1, y + 0.42, 1.05), material("macaneta", "#d8b84a"), sub=0)
            caixa((0.06, 0.25, 0.12), (cx_ - s * 4.06, y - 0.8, 2.2), material("numero", "#f4f0e0"))
            caixa((0.12, 0.14, 0.2), (cx_ - s * 4.12, y + 0.8, 2.15), material("arandela", "#ffd890", emissao=5))
            caixa((0.7, 0.7, 2.4), (cx_ + 1.8, y + 1.6, 6.6), tij_ch)  # chaminé
            for sy in (-1, 1): caixa((8.9, 0.12, 0.12), (cx_, y + sy * 3.82, 5.35), calha)  # calhas
            cilindro(0.05, 5.3, (cx_ - s * 4.05, y + 3.75, 2.65), calha, lados=6)
            if i % 3 == 0: cilindro(0.35, 0.05, (cx_ - 1.5, y - 1.5, 6.4), material("antena", "#d8d8d8"), lados=10, rot=(0.6, 0, s * 0.8))  # antena parabólica
            caixa((0.5, 0.7, 0.45), (cx_ + 0.5, y + 3.75, 1.6), material("ar_cond", "#e0e0dc"))  # ar-condicionado
            for k_ in range(9): esfera(0.16 + rng.random() * 0.1, (cx_ - s * 4.4, y - 3.2 + k_ * 0.35 + (1.4 if abs(-3.2 + k_ * 0.35) < 0.7 else 0), 0.18), fol_r[k_ % 2], sub=0)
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

def estudio(X):  # fundo infinito cinza (vitrine dos personagens): chão curvando na parede, luz de estúdio
    cz = material("ciclorama", "#b4b4b8", rugosidade=0.9)
    plano((30, 12), (X, 0, 0), cz)
    for i in range(8):
        a = i / 7 * math.pi / 2
        caixa((30, 0.6, 0.06), (X, 6 + 1.5 * math.sin(a), 1.5 * (1 - math.cos(a))), cz, rot=(a, 0, 0))
    caixa((30, 0.1, 10), (X, 7.5, 6.5), cz)
    luz("AREA", (X - 3, -4, 4), 900, "#fff6ec", alcance=30, rot=(math.radians(55), 0, math.radians(-30)), size=4)
    luz("AREA", (X + 4, -3, 3), 300, "#e8eeff", alcance=30, rot=(math.radians(60), 0, math.radians(40)), size=4)
    luz("AREA", (X, 4, 4), 500, "#ffffff", alcance=30, rot=(math.radians(-60), 0, 0), size=8)

def floresta(X):  # pinheiral com neblina de manhã: troncos altos, copas em camadas, chão de agulhas, raios de luz
    plano((60, 60), (X, 0, 0), material("chao_fl2", img=imagem("chao_fl2", ruido("#4a4232", 0.25, 32, 32)), escala=(20, 20)))
    tr = material("tronco_fl2", img=imagem("tronco_fl2", tabua("#4a3a2e")), escala=(1, 4))
    cop = [material(f"cop_fl2{i}", img=imagem(f"cop_fl2{i}", folhas(c))) for i, c in enumerate(("#3a5a3a", "#2f4a34", "#4a6a42"))]
    for i in range(70):
        px, py = rng.uniform(-14, 14), rng.uniform(-6, 26)
        if abs(px) < 1.6 and py < 12: continue
        h = rng.uniform(10, 16)
        cilindro(0.18 + rng.random() * 0.1, h, (X + px, py, h / 2), tr, lados=6)
        for j in range(5):
            z = h * (0.45 + j * 0.11); r = 1.8 * (1 - j * 0.17)
            bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=r, depth=1.4, location=(X + px, py, z)); bpy.context.object.data.materials.append(cop[(i + j) % 3])
    for i in range(30):
        esfera(0.3 + rng.random() * 0.3, (X + rng.uniform(-6, 6), rng.uniform(-3, 12), 0.15), cop[i % 3], sub=1, esc=(1.4, 1, 0.5))
    luz("AREA", (X + 4, 30, 14), 9000, "#fff2d8", alcance=999, rot=(math.radians(-60), math.radians(10), 0), size=6)
    luz("AREA", (X, -6, 6), 200, "#c8d8e8", alcance=30, rot=(math.radians(50), 0, 0), size=10)

def salar(X):  # Salar de Uyuni ao pôr do sol: deserto de sal branco com fina camada de água espelhando o céu, crosta em hexágonos
    # céu de fim de tarde (gradiente pintado de 64 px) numa cúpula grande; o chão espelha
    w = 64; yy, xx = np.mgrid[0:w, 0:w]; t = yy / (w - 1)
    ceu = np.zeros((w, w, 3), np.float32)
    for (t0, c0), (t1, c1) in zip(((0, "#2a3a6a"), (0.45, "#8a6aa8"), (0.75, "#f0a080"), (1.0, "#ffd8a0")),
                                  ((0.45, "#8a6aa8"), (0.75, "#f0a080"), (1.0, "#ffd8a0"), (1.01, "#ffd8a0"))):
        m = (t >= t0) & (t < t1); k = ((t - t0) / max(1e-3, t1 - t0))[m][..., None]
        ceu[m] = cor(c0) * (1 - k) + cor(c1) * k
    for _ in range(9):  # nuvens chapadas
        cx_, cy_ = rng.integers(0, w), rng.integers(10, 40)
        ceu[(np.abs(xx - cx_) < rng.integers(4, 10)) & (np.abs(yy - cy_) < 2)] = cor("#ffe0d0")
    mceu = material("ceu_salar", img=imagem("ceu_salar", ceu[::-1]), emissao=1.0)
    for nd in mceu.node_tree.nodes:
        if nd.type == "TEX_IMAGE": nd.interpolation = "Closest"
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=120, location=(X, 0, 0))
    domo = bpy.context.object; domo.data.materials.append(mceu)
    for f in domo.data.polygons: f.use_smooth = False
    for pg in domo.data.polygons:
        pass
    # chão espelhado: água rasa (reflexo forte) com placas de sal em hexágono por cima
    agua = material("agua_salar", "#d8c8d0", rugosidade=0.02)
    plano((240, 240), (X, 0, 0), agua)
    sal = material("sal_salar", img=imagem("sal_salar", ruido("#f4f0ea", 0.08, 16, 16)), rugosidade=0.6)
    borda = material("borda_salar", "#c8c0b8", rugosidade=0.7)
    for i in range(-6, 7):
        for j in range(-2, 16):
            hx, hy = X + i * 1.7 + (j % 2) * 0.85, j * 1.5
            if rng.random() < 0.35: continue
            cilindro(0.82, 0.02, (hx, hy, 0.01), sal, lados=6)
            cilindro(0.86, 0.012, (hx, hy, 0.004), borda, lados=6)
    # montanhas baixas no horizonte (low-poly)
    mont = material("mont_salar", "#6a5a7a", rugosidade=0.9)
    for k in range(14):
        a = rng.uniform(-1.2, 1.2); d = rng.uniform(70, 95)
        bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=rng.uniform(8, 16), depth=rng.uniform(3, 7),
                                        location=(X + math.sin(a) * d, math.cos(a) * d, 1.5))
        bpy.context.object.data.materials.append(mont)
    luz("AREA", (X + 8, 40, 6), 40000, "#ffb880", alcance=110, rot=(math.radians(-80), 0, 0), size=20)  # sol baixo no horizonte (sem SUN: ele ilumina todos os lugares)
    luz("AREA", (X, -6, 5), 300, "#ffd8c0", alcance=40, rot=(math.radians(50), 0, 0), size=12)

def decorar_salar(X):  # dreamcore: objetos fora de lugar no meio do sal
    madeira = material("mad_salar", img=imagem("mad_salar", tabua("#8a5a3a")))
    # porta sozinha em pé, aberta
    caixa((0.08, 0.08, 2.1), (X - 2.6, 7, 1.05), madeira); caixa((0.08, 0.08, 2.1), (X - 1.7, 7, 1.05), madeira)
    caixa((1.0, 0.08, 0.08), (X - 2.15, 7, 2.1), madeira)
    caixa((0.86, 0.05, 2.0), (X - 2.55, 6.6, 1.0), material("porta_salar", "#e8e2d4"), rot=(0, 0, -1.1))
    # cadeira escolar, mesinha com TV de tubo ligada, guarda-chuva vermelho caído, bicicleta
    cadeira = material("cad_salar", "#3a6a8a")
    caixa((0.42, 0.4, 0.04), (X + 1.6, 4.0, 0.45), madeira)
    for dx in (-0.18, 0.18):
        for dy in (-0.17, 0.17): caixa((0.03, 0.03, 0.45), (X + 1.6 + dx, 4.0 + dy, 0.22), cadeira)
    caixa((0.42, 0.03, 0.38), (X + 1.6, 4.19, 0.68), madeira)
    caixa((0.7, 0.45, 0.04), (X + 3.0, 6.0, 0.7), madeira)
    for dx in (-0.3, 0.3):
        for dy in (-0.18, 0.18): caixa((0.04, 0.04, 0.7), (X + 3.0 + dx, 6.0 + dy, 0.35), madeira)
    caixa((0.5, 0.42, 0.42), (X + 3.0, 6.0, 0.93), material("tv_salar", "#3a3836"))
    caixa((0.38, 0.02, 0.3), (X + 3.0, 5.78, 0.94), material("tela_salar", "#a0d0ff", emissao=3.0))
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.5, depth=0.25, location=(X - 1.0, 3.0, 0.15), rotation=(1.3, 0, 0.6))
    bpy.context.object.data.materials.append(material("guarda_salar", "#c8202a"))
    cilindro(0.012, 0.8, (X - 0.75, 3.35, 0.12), material("cabo_salar", "#222222"), lados=4, rot=(1.45, 0, 0.6))
    # trilha de pegadas e postes de luz tortos sumindo no horizonte
    for k in range(18):
        caixa((0.08, 0.16, 0.005), (X + 0.15 * (-1) ** k + 0.02 * k, -1 + k * 0.6, 0.022), borda_ := material("pegada_salar", "#b8aca0"))
    for k in range(6):
        y = 12 + k * 9
        cilindro(0.05, 4, (X + 5 + k * 0.8, y, 2), material("poste_salar", "#4a4a4a"), lados=5, rot=(0.04 * k, 0.05, 0))
        esfera(0.12, (X + 5 + k * 0.8, y, 4.05), material(f"lampada_salar", "#ffe8b0", emissao=12), sub=0)

def lavanderia(X):  # lavanderia à noite: fileira de máquinas com porta redonda, luz fluorescente, banco, vitrine para a rua escura
    plano((8, 10), (X, 0, 0), material("piso_lv", img=imagem("piso_lv", ladrilho(a1="#e8e8e4", a2="#9ab0b8")), escala=(8, 10), rugosidade=0.25))
    plano((8, 10), (X, 0, 2.8), material("forro_lv", "#f0f0ee"), rot=(math.pi, 0, 0))
    par = material("par_lv", "#d8e4e4")
    caixa((0.1, 10, 2.8), (X - 4, 0, 1.4), par); caixa((8, 0.1, 2.8), (X, 5, 1.4), par)
    maq = material("maq_lv", "#f0f0f0", rugosidade=0.3); vid = material("vid_lv", "#6a8aa8", rugosidade=0.05); aro = material("aro_lv", "#b8bcc0", rugosidade=0.2)
    for i, y in enumerate(np.arange(-3.5, 4.5, 0.8)):
        for z0 in (0.0, 0.85):
            caixa((0.7, 0.72, 0.8), (X - 3.6, y, z0 + 0.4), maq)
            cilindro(0.24, 0.04, (X - 3.24, y, z0 + 0.42), aro, lados=12, rot=(0, math.pi / 2, 0))
            cilindro(0.19, 0.05, (X - 3.24, y, z0 + 0.42), vid, lados=12, rot=(0, math.pi / 2, 0))
            esfera(0.015, (X - 3.24, y + 0.25, z0 + 0.72), material(f"led_lv{i % 3}", ["#7aff7a", "#ff6a4a", "#7ad0ff"][i % 3], emissao=8), sub=0)
    caixa((0.4, 3, 0.45), (X + 1.0, 1.5, 0.22), material("banco_lv", "#e05a3a"))
    caixa((8, 0.05, 2.8), (X, -5, 1.4), material("vitrine_lv", "#0a1018", rugosidade=0.05))
    caixa((2.2, 0.04, 0.4), (X - 1, -4.95, 2.35), material("neon_lv", "#4af0ff", emissao=10))
    for y in (-3, 0, 3):
        caixa((0.15, 1.6, 0.03), (X - 1.2, y, 2.78), material("tubo_lv", "#f4fff8", emissao=5)); luz("AREA", (X - 1.2, y, 2.7), 70, "#eafff4", alcance=9, size=1.5)
    luz("POINT", (X - 1, -4.5, 2.3), 30, "#4af0ff", alcance=6, shadow_soft_size=0.4)


# construir só os lugares pedidos em PS1_LUGARES (ex.: estudio,floresta) deixa o teste rápido; vazio = todos
ATIVOS = set(os.environ.get("PS1_LUGARES", "").split(",")) - {""}
FEIXE = None
for _n in ['salar', 'rua', 'corredor', 'beco', 'escola', 'tvs', 'agua', 'quarto', 'estacao', 'ponto', 'terraco', 'praia', 'escritorio', ('sala', 'sala_aula'), 'parque', 'loja', 'neve', 'biblioteca', 'fliperama', 'quadra', 'cozinha', 'metro', 'cinema', 'estufa', 'estudio', 'floresta', 'lavanderia']:
    _lugar, _fn = (_n, _n) if isinstance(_n, str) else _n
    if not ATIVOS or _lugar in ATIVOS:
        globals()[_fn](LUGAR[_lugar])
        if "decorar_" + _lugar in globals(): globals()["decorar_" + _lugar](LUGAR[_lugar])

# =============== câmera, mundo ===============
cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); cena.collection.objects.link(cam); cena.camera = cam
cd.clip_start, cd.clip_end = 0.05, 400
preench = luz("POINT", (0, 0, 0), 6, "#fff1e2", alcance=4, shadow_soft_size=0.5)  # luz de preenchimento na câmera: rosto nunca fica preto
preench.data.use_shadow = False; preench.parent = cam; preench.location = (0.15, 0.25, 0)
mundo = bpy.data.worlds.new("mundo"); cena.world = mundo
fundo = mundo.node_tree.nodes["Background"]
NEBLINA = {"salar": (0.003, "#f0c8b8"), "rua": (0.004, "#d8dce0"), "estacao": (0.02, "#dfe6ee"), "escritorio": (0.015, "#f0f2f6"), "quarto": (0.02, "#9fb0e0"),
           "corredor": (0.03, "#f0e0a0"), "sala": (0.035, "#ffd6a0"), "escola": (0.02, "#f0f4ff"), "beco": (0.045, "#c0c8e0"),
           "ponto": (0.04, "#c0d0e8"), "loja": (0.02, "#f0f0ff"), "parque": (0.006, "#e8f0ff"), "praia": (0.02, "#a0b0d0"),
           "terraco": (0.015, "#ffc8a0"), "neve": (0.035, "#d0dcf0"), "tvs": (0.03, "#ffe0c0"), "agua": (0.09, "#5ab0c8"), "biblioteca": (0.03, "#f0f4ff"), "fliperama": (0.05, "#b090ff"),
           "quadra": (0.006, "#ffb080"), "cozinha": (0.025, "#fff0d0"), "metro": (0.01, "#e0ecff"), "cinema": (0.06, "#a0b8e0"),
           "estufa": (0.03, "#f0fff0"), "desfile": (0.004, "#ffffff"), "retrato": (0.002, "#ffffff"),
           "floresta": (0.08, "#e0e8ec"), "lavanderia": (0.01, "#e8fff8"), "criatura": (0.12, "#d8e0e4")}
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

ORDEM_DESFILE = [n for n in ["caio", "nina", "daniel", "luna", "miguel", "sofia", "alice", "valentina", "rafael", "bia", "clara"] if n in TODOS]
def p_desfile(t, f):  # vitrine: todos em fila no estúdio, câmera passando de lado, cada um vira a cabeça quando a câmera chega
    X = LUGAR["estudio"]; cx = X - 4.0 + t * 1.6
    for i, n in enumerate(ORDEM_DESFILE):
        b = TODOS[n]; x = X - 4.0 + i * 0.8
        b.por((x, 0.4 + 0.15 * (i % 2), 0), 0 + (i - 3) * 4)
        olha = max(-0.5, min(0.5, (cx - x) * 0.6))
        extra = {**cab(0.05, -olha, 0.04 * math.sin(t + i))}
        if n == "daniel": extra.update({"braco.R": (-0.3, 0, 0.35), "antebraco.R": (-1.7, 0, 0)})
        if n == "luna": extra.update({"braco.L": (0.1, 0, -0.35), "antebraco.L": (-1.2, 0, 0.3)})
        if n == "nina": extra.update({"braco.R": (-0.25, 0, 0.1), "antebraco.R": (-0.5, 0, 0)})
        b.pose(parado(t, extra, fase=i * 1.7))
        b.expr("pisca" if abs(((t * 0.9 + i * 0.37) % 2.2) - 1.1) < 0.05 else ("sorriso" if abs(cx - x) < 0.5 else "neutro"))
    mira((cx, -2.5, 1.0), (cx + 0.15, 0.4, 0.82), 32)

def p_retrato(t, f):  # um close por personagem (um quadro cada), para a folha de amostra
    X = LUGAR["estudio"]; i = f - 150; n = ORDEM_DESFILE[i % len(ORDEM_DESFILE)]
    for j, m in enumerate(ORDEM_DESFILE):
        b = TODOS[m]
        if m != n: b.esconder(); continue
        b.por((X, 0.4, 0), 0); b.pose(parado(1.0, cab(0.04, 0.12, 0.03), fase=j)); b.expr(["emburrado", "medo", "sono", "raiva", "sangrando", "fofo", "emburrado", "machucado", "tedio", "neutro", "sorriso"][i % 11])
    h = TODOS[n].cabeca_mundo(); mira((h.x + 0.35, h.y - 1.32, h.z - 0.05), (h.x, h.y, h.z - 0.07), 58)

def p_floresta(t, f):
    X = LUGAR["floresta"]; y = 1 - t * 0.7
    garoto.por((X - 0.38, y, 0), 0); garota.por((X + 0.4, y - 0.1, 0), 0)
    garoto.pose({**andar(t, 1.3, 0.7), **cab(0, 0.25, 0)}); garota.pose({**andar(t + 0.3, 1.3, 0.7), **cab(0.15, -0.2, 0)})
    garoto.expr("neutro"); garota.expr("triste" if t < 1 else "neutro")
    mira((X + 0.9, y - 3.4, 1.0), (X, y + 1, 1.2), 24)

def p_lavanderia(t, f):
    X = LUGAR["lavanderia"]
    garota.por((X - 2.8, 0.5, 0), 90); garoto.por((X - 1.2, -0.6, 0), 120)
    garota.pose(parado(t, {**cab(0.2, -0.1, 0), "braco.L": (-0.9, 0, -0.1), "antebraco.L": (-0.8, 0, 0)}))
    garoto.pose(parado(t, {**cab(0.05, 0.4 * min(1, t / 1.2), 0), "braco.R": (-0.2, 0, 0.2), "antebraco.R": (-1.5, 0, 0)}, fase=2))
    garota.expr("tedio" if t < 1.2 else "sorriso"); garoto.expr("neutro" if t < 1.2 else "sorriso")
    mira((X + 1.3, -2.6, 1.3), (X - 2.0, 0.2, 0.9), 26)

def p_criatura(t, f):  # floresta com neblina: a criatura atravessa entre os troncos, para e vira a cabeça para a câmera
    X = LUGAR["floresta"]; t = (f - 160) / 30
    x = X + 2.2 - min(t, 2.6) * 0.75
    CRIATURA.por((x, 6.0, 0), 90 - 10)
    if t < 2.6: CRIATURA.pose(andar_criatura(t))
    else: CRIATURA.pose({**andar_criatura(2.6), "cabeca": (0.2, -0.9, 0.35), "pescoco": (0.2, -0.3, 0)})
    mira((X + 0.3, 1.0, 1.4), (x - 0.2, 6.0, 1.9), 30)

def p_criatura_close(t, f):
    X = LUGAR["floresta"]; t = (f - 250) / 30
    CRIATURA.por((X + 0.25, 6.0, 0), 90 - 10)
    CRIATURA.pose({**andar_criatura(2.6), "cabeca": (0.2 + 0.03 * math.sin(t * 9), -0.9 - min(t, 1) * 0.15, 0.35), "pescoco": (0.2, -0.3, 0)})
    h = CRIATURA.arm.matrix_world @ CRIATURA.arm.pose.bones["cabeca"].head
    mira((h.x - 0.2, h.y - 2.3, h.z - 0.3), (h.x - 0.05, h.y, h.z), 45)

def p_sorriso(t, f):  # foto da criatura do sorriso no estúdio cinza: braços abertos, uma perna cruzando à frente, cabeça inclinada
    X = LUGAR["estudio"]
    SORRISO.por((X, 0.6, 0), 0)
    SORRISO.pose({"braco.L": (0, -0.15, -0.1), "braco.R": (0, 0.15, 0.1), "antebraco.L": (0, 0, 0.25), "antebraco.R": (0, 0, -0.25),
                  "coxa.L": (-0.15, 0, -0.18), "canela.L": (0.25, 0, 0), "coxa.R": (0.05, 0, 0.06), "cabeca": (0.1, 0.25, 0.15), "pescoco": (0.05, 0.1, 0),
                  "coluna": (0, -0.08, 0), "quadris": (0, 0.06, 0)})
    mira((X + 0.4, -3.3, 1.15), (X, 0.6, 1.05), 40)

def p_sorriso_close(t, f):
    X = LUGAR["estudio"]
    SORRISO.por((X, 0.6, 0), 0)
    SORRISO.pose({"cabeca": (0.1, 0.25, 0.15), "pescoco": (0.05, 0.1, 0)})
    h = SORRISO.arm.matrix_world @ SORRISO.arm.pose.bones["cabeca"].head
    mira((h.x + 0.25, h.y - 1.0, h.z + 0.1), (h.x, h.y, h.z + 0.12), 50)

def p_salar(t, f):  # foto: Miguel e Sofia em pé no espelho do salar ao pôr do sol, objetos dreamcore em volta
    X = LUGAR["salar"]
    garoto.por((X - 0.35, 2.0, 0.02), 8); garota.por((X + 0.35, 2.1, 0.02), -8)
    garoto.pose(parado(1.0, cab(0.0, -0.1, 0.0))); garota.pose(parado(1.2, cab(0.0, 0.1, 0.0), fase=1.3))
    garoto.expr("neutro"); garota.expr("sorriso")
    mira((X - 0.9, -2.2, 0.9), (X, 2.4, 1.1), 28)

def p_salar_largo(t, f):
    X = LUGAR["salar"]
    garoto.por((X - 0.35, 2.0, 0.02), 8); garota.por((X + 0.35, 2.1, 0.02), -8)
    garoto.pose(parado(1.0)); garota.pose(parado(1.2, fase=1.3))
    mira((X + 1.2, -5.5, 0.5), (X, 4.0, 1.4), 20)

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
    (1935, 2000, p_floresta, ("#c8d4d8", 0.8)),
    (2000, 2065, p_lavanderia, ("#06080e", 0.2)),
    (2065, 2130, p_tvs_largo, ("#050506", 0.2)), (2130, 2175, p_tvs_close, ("#050506", 0.2)),
    (2175, 2260, p_agua, ("#145566", 1.0)),
]
if os.environ.get("PS1_TESTE"):  # vídeo teste de 5 s (vitrine) + 7 closes de amostra
    PLANOS = [(0, 150, p_desfile, ("#c8c8cc", 0.8)), (150, 161, p_retrato, ("#c8c8cc", 0.8)),
              (161, 250, p_criatura, ("#b8c4c8", 0.7)), (250, 300, p_criatura_close, ("#b8c4c8", 0.7)),
              (300, 301, p_sorriso, ("#9a9e9c", 0.6)), (301, 302, p_sorriso_close, ("#9a9e9c", 0.6)),
              (302, 303, p_salar, ("#f0b090", 0.6)), (303, 304, p_salar_largo, ("#f0b090", 0.6))]
FIM = PLANOS[-1][1]
CORTES = sorted({a for a, b, fn, _ in PLANOS if a and fn.__name__.split("_")[1] != [p for p in PLANOS if p[1] == a][0][2].__name__.split("_")[1]})
ROUPA_PLANO = {"desfile": ("moletom", "sofia"), "retrato": ("moletom", "sofia"), "rua": ("moletom", "casual_f"), "estacao": ("trabalho_m", "trabalho_f"), "escritorio": ("trabalho_m", "trabalho_f"),
               "quarto": ("moletom", "casual_f"), "corredor": ("moletom", "casual_f"), "sala": ("uniforme_m", "uniforme_f"),
               "escola": ("uniforme_m", "uniforme_f"), "beco": ("moletom", "moletom_f"), "ponto": ("moletom", "moletom_f"),
               "loja": ("banda_caveira", "moletom_f"), "parque": ("verao_m", "verao_f"), "praia": ("verao_m", "verao_f"),
               "terraco": ("uniforme_m", "uniforme_f"), "neve": ("inverno_m", "inverno_f"), "tvs": ("moletom", "casual_f"),
               "agua": ("moletom", "uniforme_f"), "biblioteca": ("uniforme_m", "uniforme_f"),
               "fliperama": ("banda_raio", "moletom_f"), "quadra": ("banda_lua", "casual_f"), "cozinha": ("moletom", "casual_f"),
               "metro": ("moletom", "trabalho_f"), "cinema": ("banda_caveira", "casual_f"), "estufa": ("verao_m", "verao_f"),
               "desfile": ("moletom", "sofia"), "retrato": ("moletom", "sofia"), "floresta": ("inverno_m", "inverno_f"),
               "lavanderia": ("banda_lua", "moletom_f"), "criatura": ("moletom", "casual_f")}
print("CORTES", ",".join(map(str, CORTES)))

def vestir_cache(self, roupa):
    if getattr(self, "_roupa", None) != roupa: self.vestir(ROUPA[roupa]); self._roupa = roupa
def expr(self, nome): self.tex_rosto.image = self.rostos[nome]
Boneco.vestir_cache, Boneco.expr = vestir_cache, expr
for b in EXTRAS: b.vestir_cache(b.perfil['roupa']); b.esconder()

# =============== render ===============
cena.render.engine = "BLENDER_EEVEE"
cena.eevee.taa_render_samples = 16
try: cena.eevee.use_raytracing = True
except Exception: pass
cena.render.resolution_x, cena.render.resolution_y, cena.render.resolution_percentage = 216, 384, 100  # baixa como o PS1; 5x exato para 1080x1920

# vertex snapping do PS1: cada vértice dos personagens e criaturas preso a uma grade de 4 mm no mundo, então treme quando se move
def grupo_snap(passo):
    ng = bpy.data.node_groups.new("ps1_snap", "GeometryNodeTree")
    ng.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    N = ng.nodes; L = ng.links
    gi = N.new("NodeGroupInput"); go = N.new("NodeGroupOutput")
    sp = N.new("GeometryNodeSetPosition"); pos = N.new("GeometryNodeInputPosition")
    so = N.new("GeometryNodeSelfObject"); oi = N.new("GeometryNodeObjectInfo")
    t1 = N.new("FunctionNodeTransformPoint"); t2 = N.new("FunctionNodeTransformPoint"); inv = N.new("FunctionNodeInvertMatrix")
    sn = N.new("ShaderNodeVectorMath"); sn.operation = "SNAP"; sn.inputs[1].default_value = (passo, passo, passo)
    L.new(so.outputs[0], oi.inputs["Object"])
    L.new(pos.outputs[0], t1.inputs["Vector"]); L.new(oi.outputs["Transform"], t1.inputs["Transform"])
    L.new(t1.outputs[0], sn.inputs[0])
    L.new(oi.outputs["Transform"], inv.inputs[0]); L.new(sn.outputs[0], t2.inputs["Vector"]); L.new(inv.outputs[0], t2.inputs["Transform"])
    L.new(gi.outputs[0], sp.inputs["Geometry"]); L.new(t2.outputs[0], sp.inputs["Position"]); L.new(sp.outputs[0], go.inputs[0])
    return ng
if not os.environ.get("PS1_SEM_SNAP"):
    _snap = grupo_snap(0.004)
    _rigs = {b.arm for b in TODOS.values()} | {CRIATURA.arm, SORRISO.arm}
    for _o in list(bpy.data.objects):
        if _o.type == "MESH" and (_o.parent in _rigs or any(m.type == "ARMATURE" and m.object in _rigs for m in _o.modifiers)):
            _o.modifiers.new("ps1_snap", "NODES").node_group = _snap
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
# sombras macias como no reel: luz pontual com fonte maior, sol com ângulo largo
for _l in bpy.data.lights:
    if _l.type in ("POINT", "SPOT"): _l.shadow_soft_size = max(_l.shadow_soft_size, 0.6)
    elif _l.type == "SUN": _l.angle = max(_l.angle, math.radians(6))
RAPIDO = bool(os.environ.get("PS1_RAPIDO"))
if RAPIDO:
    cena.eevee.taa_render_samples = 4; cena.eevee.volumetric_samples = 16; cena.eevee.volumetric_tile_size = "16"
# neblina: caixa de volume presa à câmera (neblina no mundo é infinita e apaga o sol e o céu)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); _nb = bpy.context.object; _nb.scale = (36, 36, 36)
_nb.parent = cam; _nb.location = (0, 0, -16); _nb.visible_shadow = False
_mn = bpy.data.materials.new("neblina"); _nt = _mn.node_tree; _nt.nodes.remove(_nt.nodes["Principled BSDF"])
_vol = _nt.nodes.new("ShaderNodeVolumePrincipled"); _nt.links.new(_vol.outputs["Volume"], _nt.nodes["Material Output"].inputs["Volume"])
_nb.data.materials.append(_mn)

for f in (QUADROS or (list(range(0, min(FIM, 150), 2)) + list(range(150, FIM)) if RAPIDO and os.environ.get('PS1_TESTE') else range(0, FIM, 2 if RAPIDO else 1))):
    for a, b, fn, (mc, forca) in PLANOS:
        if a <= f < b:
            fundo.inputs[0].default_value = (*cor(mc) ** 2.2, 1); fundo.inputs[1].default_value = forca
            garoto.arm.rotation_euler = (0, 0, 0); garota.arm.rotation_euler = (0, 0, 0)
            cena.eevee.use_raytracing = (not RAPIDO) and fn in (p_beco_alto, p_beco_close, p_escola, p_tvs_largo, p_ponto, p_praia, p_estacao, p_loja)
            ga, gb = ROUPA_PLANO.get(fn.__name__.split("_")[1], ("moletom", "casual_f"))
            garoto.vestir_cache(ga); garota.vestir_cache(gb)
            for b in EXTRAS: b.esconder(); b.arm.rotation_euler = (0, 0, 0)
            CRIATURA.esconder(); SORRISO.esconder()
            if fn in (p_criatura, p_criatura_close, p_sorriso, p_sorriso_close): garoto.esconder(); garota.esconder()
            if FEIXE: FEIXE.hide_render = fn is p_beco_close
            lugar_ = fn.__name__.split("_")[1]
            dens, cneb = NEBLINA.get(lugar_, (0.01, "#ffffff"))
            _vol.inputs["Density"].default_value = dens * 0.5; _vol.inputs["Anisotropy"].default_value = 0.6; _vol.inputs["Color"].default_value = (*cor(cneb) ** 2.2, 1)
            fn((f - a) / 30, f); break
    bpy.context.view_layer.update()
    cena.render.filepath = f"{SAIDA}/q{f:04d}.png"
    bpy.ops.render.render(write_still=True)

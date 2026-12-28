# Animações do elenco PS1 (24 qps). Ritmo e montagem tirados dos reels: corte a cada 1 a 2 s, busto sempre no mesmo enquadramento,
# rosto troca de uma vez, cabeça sempre inclinada, corpo nunca parado. Cada osso segue a pose por uma mola: atrasa, passa um pouco e assenta.
# Uso: blender -b -P anima.py -- <plano> <pasta_quadros> [passo]   planos: ver PLANOS no fim; novo_<nome> = apresentação de um personagem de elenco.py; look_<quem>_<roupa> = roupa nova do casal; b_* = bastidores; c_<cena> = cenários de cenarios_reels.py; modelo_<nome> = arquivo de trabalho do personagem em personagens/<nome>.blend. Salva animacoes/<plano>.blend
import bpy, os, sys, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import biblioteca   # onde cada .blend e textura mora
from elenco import NOVOS, moca, OLHOS, BOCAS
from mathutils import Vector, Matrix, Euler
AQ = os.path.dirname(os.path.abspath(__file__)); a = sys.argv[sys.argv.index("--") + 1:]; PLANO, OUT = a[0], os.path.abspath(a[1]); PASSO = int(a[2]) if len(a) > 2 else 1
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene; cena.render.fps = 24; random.seed(2)
from movimento import *   # motor: poses, alvos de mão e pé, ações

# ---------- cenário: calçada na beira do rio, fim de tarde ----------
def mat(arq, rep=1, emis=0.0):
    m = bpy.data.materials.new(arq); m.use_nodes = True; nt = m.node_tree; p = nt.nodes["Principled BSDF"]; t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(biblioteca.TEXTURAS, arq + ".png")); t.interpolation = "Closest"
    nt.links.new(t.outputs[0], p.inputs["Base Color"]); p.inputs["Roughness"].default_value = 1; p.inputs["Specular IOR Level"].default_value = 0
    if emis: nt.links.new(t.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = emis; p.inputs["Base Color"].default_value = (0, 0, 0, 1); nt.links.remove(p.inputs["Base Color"].links[0])
    return m
exec(compile(open(os.path.join(AQ, "visual.py"), encoding="utf-8").read(), "visual.py", "exec"))   # PBR, instâncias, bloom, volume, cor
exec(compile(open(os.path.join(AQ, "efeitos.py"), encoding="utf-8").read(), "efeitos.py", "exec"))   # verniz, luz HDR, partículas, borrão, sombras
def quad(V, m, u, v):
    me = bpy.data.meshes.new("q"); me.from_pydata(V, [], [(0, 1, 2, 3)]); l = me.uv_layers.new()
    for i, c in enumerate(((0, 0), (u, 0), (u, v), (0, v))): l.data[i].uv = c
    me.materials.append(m); o = bpy.data.objects.new("q", me); cena.collection.objects.link(o)
def caixa(x, y, z, w, d, h, m, u=1, v=1):
    A = [(x - w / 2, y - d / 2), (x + w / 2, y - d / 2), (x + w / 2, y + d / 2), (x - w / 2, y + d / 2)]
    for i in range(4): p, q = A[i], A[(i + 1) % 4]; quad([(*p, z), (*q, z), (*q, z + h), (*p, z + h)], m, u, v)
    quad([(*p, z + h) for p in A], m, u, 1)
TEMAS = dict(tarde=("ceu", 2.2, (1, .86, .72), 2.6, (1, .62, .42), (.66, .54, .64), .75), noite=("ceu_noite", 2.0, (.92, .88, 1), 1.8, (1, .70, .74), (.34, .36, .62), .85),
             dia=("ceu_dia", 2.6, (1, .95, .86), 1.2, (.8, .9, 1), (.62, .70, .82), .85), neve=("ceu_neve", 1.7, (.94, .95, 1), 1.0, (.8, .86, 1), (.74, .78, .88), .95), terror=(None, .10, (.6, .7, 1), .22, (.7, .2, .2), (.08, .10, .16), .10), chuva=("ceu_chuva", .9, (.80, .88, 1), .7, (.7, .8, 1), (.50, .56, .64), .75), estudio=(None, 1.9, (1, .94, .84), 1.5, (.72, .80, 1), (.46, .44, .52), .72), dentro=(None, 1.6, (1, .90, .74), 2.6, (1, .76, .50), (.80, .68, .60), .70))
def sol(e, cor, rot, ang=2): l = bpy.data.lights.new("sol", "SUN"); l.energy = e; l.color = cor; l.angle = math.radians(ang); o = bpy.data.objects.new("sol", l); o.rotation_euler = [math.radians(v) for v in rot]; cena.collection.objects.link(o)
def arvore(x, y, h=3.2, arq="folha"):
    caixa(x, y, 0, .28, .28, h * .6, mat("tronco"), 1, 3); m = mat(arq)
    for dx, dy, dz, e in ((0, 0, 0, 1.15), (-.75, .1, -.35, .8), (.8, -.1, -.25, .85), (.1, .2, .75, .8)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=e * h / 3.2, location=(x + dx, y + dy, h * .85 + dz)); o = bpy.context.object; o.data.materials.append(m)
        for v in o.data.vertices: v.co *= random.uniform(.86, 1.1)
NEVE = []; TEMA_ = ["estudio"]
exec(compile(open(os.path.join(AQ, "contato.py"), encoding="utf-8").read(), "contato.py", "exec"))   # sombra nos pés, ondas na água, refletores
def cenario(lugar, tema):
    TEMA_[0] = tema
    ce, e1, c1, e2, c2, cw, ew = TEMAS[tema] if PLANO.startswith("c_g47_") else sombrio(TEMAS[tema]); dentro = lugar == "corredor"
    luz_geral(lugar, tema, ce, e1, c1, e2, c2, cw)
    w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (*cw, 1); w.node_tree.nodes["Background"].inputs[1].default_value = ew
    if ce: quad([(-144, 60, -8), (144, 60, -8), (144, 60, 40), (-144, 60, 40)], ceu_mat(ce), 6, 1); cena.collection.objects[-1].visible_shadow = PLANO.startswith("c_g47_"); [setattr(d, "uv", (d.uv[0], min(d.uv[1], .994))) for d in cena.collection.objects[-1].data.uv_layers[0].data]   # o painel do céu não pode tapar o sol
    if lugar == "rio":
        quad([(-30, -12, 0), (30, -12, 0), (30, 2.6, 0), (-30, 2.6, 0)], mat("calcada"), 25, 6); quad([(-80, 3, -1.2), (80, 3, -1.2), (80, 58, -1.2), (-80, 58, -1.2)], mat("rio", emis=.30 if tema == "noite" else .55), 6, 10); pr, fe = mat("predio", emis=.45), mat("ferro")
        for i in range(22): h = random.uniform(2.5, 9); caixa(-44 + i * 4.2 + random.uniform(-.8, .8), 56 + random.uniform(-1, 1), -1.2, random.uniform(2.6, 4), 2, h, pr, 1, h / 4)
        x0 = -.6; pts = [(x0 + 9.5 * math.cos(math.pi * k / 14), 5.4 + 5.0 * math.sin(math.pi * k / 14)) for k in range(15)]   # ponte em arco ao fundo, treliçada
        def viga(a, b, e): d = Vector((b[0] - a[0], 0, b[1] - a[1])).normalized() * e; quad([(a[0] - d.z, 45, a[1] + d.x), (a[0] + d.z, 45, a[1] - d.x), (b[0] + d.z, 45, b[1] - d.x), (b[0] - d.z, 45, b[1] + d.x)], fe, 1, 1)
        viga((-60, 5.3), (60, 5.3), .28); viga((-60, 4.6), (60, 4.6), .10)
        for k in range(14):
            viga(pts[k], pts[k + 1], .20); u, v = ((x0 + (x - x0) * .93, 5.4 + (z - 5.4) * .84) for x, z in (pts[k], pts[k + 1])); viga(u, v, .11); viga(pts[k], v, .06)
            if k: viga(pts[k], (pts[k][0], 5.4), .07)
        for x in (-10.4, 9.2): viga((x, -1.2), (x, 5.4), .55)
        for i in range(-16, 17): caixa(i * 1.8, 2.5, 0, .07, .07, 1.0, fe)
        for z in (.35, .65, .97): caixa(0, 2.5, z, 60, .05, .05, fe, 60, 1)
    elif lugar == "rua":
        nv = tema == "neve"; quad([(-30, -12, 0), (30, -12, 0), (30, 3.4, 0), (-30, 3.4, 0)], mat("neve" if nv else "calcada"), 25, 6); quad([(-60, 3.4, .02), (60, 3.4, .02), (60, 60, .02), (-60, 60, .02)], mat("neve" if nv else "folha"), 40, 40); caixa(0, 3.6, 0, 60, .3, 1.0, mat("muro"), 40, .7); ca, te = mat("casa"), mat("neve" if nv else "telha")
        for i in range(-4, 5):
            x = i * 6.4 + 1.2; caixa(x, 10, 0, 5, 4, 4.4, ca, 2, 1.6); z = 4.4; quad([(x - 2.9, 7.6, z), (x + 2.9, 7.6, z), (x + 2.9, 10, z + 1.8), (x - 2.9, 10, z + 1.8)], te, 3, 1)
        for x in (-7.2, -2.3, 3.1, 8.0): arvore(x, 5.4 + random.uniform(-.4, .6), random.uniform(3.0, 3.8), "neve" if nv else "folha")
        if tema == "chuva":   # gotas finas na frente e atrás; nada entre a câmera e o rosto embaixo do guarda-chuva
            m = mat("gota", emis=.7)
            for k in range(260): fr = k % 4 == 0; NEVE.append((random.uniform(-2.2, 2.2), random.uniform(-2.2, -1.3) if fr else random.uniform(.9, 5), random.uniform(0, 4), random.uniform(150, 190) / 24)); quad([(-.004, 0, 0), (.004, 0, 0), (.004, 0, .20), (-.004, 0, .20)], m, 1, 1); cena.collection.objects[-1].name = "floco"
        if nv:
            m = mat("neve", emis=.8)
            for _ in range(150): NEVE.append((random.uniform(-2.4, 2.4), random.uniform(-2.0, 3), random.uniform(0, 4), random.uniform(.5, 1.0))); quad([(-.012, 0, 0), (.012, 0, 0), (.012, 0, .024), (-.012, 0, .024)], m, 1, 1)
            for o in cena.collection.objects[-150:]: o.name = "floco"
    elif lugar == "estudio":   # bastidores: parede escura, telão pintado, refletores, caixas, câmera
        quad([(-9, -9, 0), (9, -9, 0), (9, 4.4, 0), (-9, 4.4, 0)], mat("piso_estudio"), 14, 10); quad([(-9, 4.4, 0), (9, 4.4, 0), (9, 4.4, 9), (-9, 4.4, 9)], mat("parede_estudio"), 9, 3); fe, es, md = mat("ferro"), mat("escuro"), mat("madeira")
        for x, tela in ((-3.1, "ceu"), (0, "chroma"), (3.1, "ceu_noite")): quad([(x - 1.35, 4.0, .25), (x + 1.35, 4.0, .25), (x + 1.35, 4.0, 3.5), (x - 1.35, 4.0, 3.5)], mat(tela, emis=.55 if tema != "terror" else .008), 1, 1); [caixa(x + dx, 4.05, 0, .09, .09, 3.6, md) for dx in (-1.4, 1.4)]; caixa(x, 4.05, 3.5, 2.9, .09, .10, md, 6, 1)
        for x, y, a in ((-1.85, 2.9, 1), (1.85, 3.0, -1), (-4.6, 2.6, 1), (4.7, 2.7, -1)):   # refletores
            refletor(x, y, int(abs(x) > 3), tema != "terror")
        for x, y, w, h in ((-2.6, 3.3, .7, .55), (-2.5, 3.3, .45, .95), (2.7, 3.4, .8, .6), (5.6, 3.2, .8, .8), (-5.6, 3.3, .9, .7)): caixa(x, y, 0, w, w * .8, h, md, 2, 2)
    else:   # corredor de escola
        quad([(-1.9, -6, 0), (1.9, -6, 0), (1.9, 16, 0), (-1.9, 16, 0)], mat("piso"), 4, 22); quad([(-1.9, -6, 2.9), (1.9, -6, 2.9), (1.9, 16, 2.9), (-1.9, 16, 2.9)], mat("parede"), 2, 10); quad([(-1.9, 16, 0), (1.9, 16, 0), (1.9, 16, 2.9), (-1.9, 16, 2.9)], mat("parede"), 2, 2)
        quad([(-1.9, -6, 0), (-1.9, 16, 0), (-1.9, 16, 2.9), (-1.9, -6, 2.9)], mat("janela", emis=.75 if tema != "terror" else .015), 10, 1); caixa(1.8, 5, 0, .4, 22, 1.95, mat("armario"), 14, 1); quad([(1.89, -6, 1.9), (1.89, 16, 1.9), (1.89, 16, 2.9), (1.89, -6, 2.9)], mat("parede"), 10, 1)
        for o in cena.collection.objects:
            if o.name.startswith("q") : o.visible_shadow = False
        for y in range(-4, 16, 4): quad([(-.35, y, 2.88), (.35, y, 2.88), (.35, y + 1.6, 2.88), (-.35, y + 1.6, 2.88)], mat("c_luminaria", emis=2.4 if tema != "terror" else .02), 1, 1); luminaria(cena.collection.objects[-1].data, 0)
def nevar(f):
    fl = [o for o in bpy.data.objects if o.name.startswith("floco")]
    for o, (x, y, z, v) in zip(fl, NEVE): o.location = (x + .15 * sen(f / 50 + z), y, (z - f * v / 24) % 4); o.keyframe_insert("location", frame=f)
cam = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera")); cena.collection.objects.link(cam); cena.camera = cam
def camera(f, pos, alvo, lente, mao=1.0, gira=0):
    """câmera na mão: tremor lento e pequeno; gira = horizonte inclinado"""
    t = Vector((.010 * sen(f / 47) + .005 * sen(f / 19), 0, .008 * sen(f / 39 + .3) + .004 * sen(f / 17))) * mao; cam.location = Vector(pos) + t; cam.data.lens = lente
    cam.rotation_euler = ((Vector(alvo) + t * .4 - cam.location).to_track_quat("-Z", "Y").to_matrix() @ Matrix.Rotation(math.radians(gira), 3, "Z")).to_euler(); cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_euler", frame=f); cam.data.keyframe_insert("lens", frame=f)

# ---------- planos ----------
def foco(f, d): D = cam.data.dof; D.use_dof = True; D.aperture_fstop = 2.4; D.focus_distance = d; D.keyframe_insert("focus_distance", frame=f)   # fundo macio nos bustos
def busto(b, f, dx=0, perto=0, gira=0): h = b.qz + .133; foco(f, 2.35 - perto); camera(f, (dx - .08, -2.45 + perto + f * .003, h + .06), (dx, 0, h - .10), 62, 1, gira)   # sempre igual: só muda roupa, lugar e rosto
def bracos(P, **k): return soma(P, **k)
def p_blusa(N=34):      # olha, pisca, sorri com a cabeça tombando
    cenario("rua", "dia"); b = Boneco("garota", "blusa", escala=.95)
    for f in range(1, N + 1):
        P = parado(f, .2); P["vento"] = 3; soma(P, cabeca=(tl(f, [(16, 0), (19, 4), (23, -3)]), tl(f, [(0, 6), (15, 6), (20, -9)]), tl(f, [(0, 14), (14, 14), (20, -6)])), peito=(0, tl(f, [(15, 0), (21, 4)]), 0)); b.pose(f, P)
        b.rosto(f, pisca(f, degrau(f, [(0, "dir"), (17, "neutro"), (26, "safado")]), (15,)), degrau(f, [(0, "neutra"), (18, "torta")])); busto(b, f)
    return N
def p_vestido(N=30):    # piscadela com aceno de mão aberta ao lado do rosto
    cenario("rua", "dia"); b = Boneco("garota", "vestido", escala=.95)
    for f in range(1, N + 1):
        k = tl(f, [(4, 0), (6, -.10), (12, 1)]); P = parado(f, .6, -1); P["vento"] = 5; soma(P, cabeca=(-3 * k, 11 * k, -8 * k), peito=(0, -5 * k, 6 * k), braco_L=(-14 * k, -34 * k, 0), antebraco_L=(-10 * k, (-122 + 14 * sen(f / 9)) * k, 0)); P["punho.L"] = -.2 * k; b.pose(f, P)
        b.rosto(f, degrau(f, [(0, "neutro"), (10, "piscadela")]), degrau(f, [(0, "torta"), (10, "presa")])); busto(b, f)
    return N
def p_inverno(N=36):    # neve, encolhida de frio, esfrega as mãos, fica com vergonha
    cenario("rua", "neve"); b = Boneco("garota", "inverno", escala=.95)
    for f in range(1, N + 1):
        fr = 1.1 * sen(f / 3.2) * (f < 22); e = 7 * sen(f / 9) * (f < 24); P = parado(f, .1); P["vento"] = 6; soma(P, cabeca=(9 + fr * .5, tl(f, [(20, -3), (27, 8)]), fr + tl(f, [(20, 0), (27, 14)])), peito=(6, 0, fr), braco_L=(-22 + e * .5, 6, 0), braco_R=(-22 - e * .5, -6, 0), antebraco_L=(-92 + e, 0, -36), antebraco_R=(-92 - e, 0, 36)); P["punho.L"] = P["punho.R"] = .25; b.pose(f, P)
        b.rosto(f, pisca(f, degrau(f, [(0, "apertado"), (10, "neutro"), (22, "vergonha")]), (19,)), degrau(f, [(0, "tremida"), (22, "canto")])); busto(b, f); nevar(f)
    return N
def p_jaqueta(N=36):    # entediado, nota algo, sorri de canto
    cenario("rio", "tarde"); b = Boneco("garoto", "jaqueta")
    for f in range(1, N + 1):
        P = soma(parado(f, .5, -1), cabeca=(tl(f, [(0, 8), (12, 8), (17, -4), (22, 0)]), tl(f, [(0, -6), (12, -6), (18, 7)]), tl(f, [(0, -16), (12, -16), (18, 12), (26, 12), (31, 0)])), peito=(tl(f, [(0, 3), (12, 3), (18, -2)]), 0, tl(f, [(12, 0), (20, 5)]))); b.pose(f, P)
        b.rosto(f, pisca(f, degrau(f, [(0, "cansado"), (14, "neutro"), (18, "dir"), (28, "safado")]), (11, 25)), degrau(f, [(0, "onda"), (14, "neutra"), (28, "canto")])); busto(b, f)
    return N
def _andar(N, pes):
    cenario("rio", "tarde"); b = Boneco("garoto", "uniforme", giro=-90); x = 1.7; xc = x
    for f in range(1, N + 1):
        P = soma(andar(f + pes * 9), cabeca=(tl(f, [(16, 0), (24, 8), (40, 8), (48, 0)]), 0, 0)); b.pose(f, P); x -= b.passo * b.e; xc = x if f == 1 else xc + (x - xc) * .3; b.a.location.x = x; b.a.keyframe_insert("location", frame=f)
        b.rosto(f, pisca(f, "neutro", (14, 40)), "neutra"); camera(f, *(((xc - 1.15, -1.75, .22), (xc - .05, 0, .27), 42, 1.4, -4) if pes else ((xc - 3.3, -4.2, 1.25), (xc - .20, 0, 1.0), 60)))
    return N
def p_andar(): return _andar(54, 0)
def p_pes(): return _andar(28, 1)
def p_corredor(N=54):   # ela vem saltitante pelo corredor
    cenario("corredor", "dentro"); b = Boneco("garota", "uniforme", escala=.95); y = 5.0; yc = y
    for f in range(1, N + 1):
        P = andar(f, 22, .95, 1.25, .5); P["vento"] = 6; soma(P, cabeca=(0, 5 * sen(f / 44) + tl(f, [(26, 0), (34, -8)]), 0)); b.pose(f, P); y -= b.passo * b.e; yc = y if f == 1 else yc + (y - yc) * .25; b.a.location.y = y; b.a.keyframe_insert("location", frame=f)
        b.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (30, "feliz")]), (12,)), degrau(f, [(0, "sorriso"), (30, "riso")])); camera(f, (-.55, yc - 4.0 + f * .012, .95), (0, yc, 1.08), 46, 1.3, 2)
    return N
def p_encontro(N=48):   # por cima do ombro dela: ele leva um susto, coça a nuca com vergonha
    cenario("corredor", "dentro"); e = Boneco("garoto", "uniforme", (-.12, 0), 6); d = Boneco("garota", "uniforme", (.62, -1.0), 172, .95)
    for f in range(1, N + 1):
        P = parado(f, .3); soma(P, cabeca=(0, tl(f, [(20, 0), (28, 8)]), 0)); d.pose(f, P); d.rosto(f, "neutro", "sorriso")
        su = tl(f, [(6, 0), (8, -.25), (11, 1), (20, .7), (26, 0)]); co = tl(f, [(22, 0), (25, -.12), (33, 1)]); tr = random.uniform(-.8, .8) * (9 < f < 20); P = parado(f, .7, -1)
        soma(P, cabeca=(-9 * su + 7 * co + tr, 9 * co, 10 * co + tr), peito=(-6 * su + 3 * co, 0, 5 * co), braco_L=(8 * su, -24 * su, 0), antebraco_L=(-34 * su, 0, 0), braco_R=(8 * su + 14 * co, 24 * su + 98 * co, 0), antebraco_R=(-34 * su + 12 * co + 5 * co * sen(f / 6), 126 * co, 0)); P["punho.R"] = -.3 * su + .35 * co; P["punho.L"] = -.3 * su; e.pose(f, P, .035 * max(0, su))
        e.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (9, "susto"), (26, "vergonha")]), (6, 23, 40)), degrau(f, [(0, "neutra"), (9, "trapezio"), (15, "osso"), (26, "onda")])); camera(f, (.36, -2.95 + f * .002, 1.74), (.02, 0, 1.58), 50)
    return N
def p_risada(N=36):     # gargalhada: ombros e cabeça no ritmo, mão na boca
    cenario("corredor", "dentro"); b = Boneco("garota", "uniforme", escala=.95)
    for f in range(1, N + 1):
        k = tl(f, [(3, 0), (5, -.15), (10, 1)]); h = abs(sen(f / 9)) * k; m = tl(f, [(16, 0), (22, 1)]); P = parado(f, .4); P["vento"] = 2; soma(P, cabeca=(-9 * k + 7 * h + 10 * m, 7 * k, -6 * m), peito=(-4 * k + 7 * h, 0, 0), braco_R=(-46 * m, 4 * m, 0), antebraco_R=(-114 * m, 0, 34 * m)); P["punho.R"] = .45 * m; b.pose(f, P, .012 * h)
        b.rosto(f, degrau(f, [(0, "neutro"), (4, "fechado"), (7, "feliz")]), degrau(f, [(0, "sorriso"), (7, "riso")])); busto(b, f, 0, .12, 3)
    return N
def p_choro(N=44):      # brava, grita, e desaba
    cenario("rio", "noite"); b = Boneco("garota", "moletom", escala=.95)
    for f in range(1, N + 1):
        r = tl(f, [(2, 0), (8, 1), (24, 1), (29, 0)]); c = tl(f, [(26, 0), (33, 1)]); tr = random.uniform(-1.1, 1.1) * (11 < f < 25); so = abs(sen(f / 16)) * c; P = parado(f, .2); P["vento"] = 3
        soma(P, cabeca=(6 * r - tl(f, [(10, 0), (13, 14), (24, 14), (27, 0)]) + 14 * c - 4 * so + tr, 3 * c, tr), peito=(4 * r + 6 * c - 3 * so, 0, 0), braco_L=(-10 * r - 24 * c, -14 * r, 0), braco_R=(-10 * r - 24 * c, 14 * r, 0), antebraco_L=(-58 * r - 84 * c, 0, -30 * c), antebraco_R=(-58 * r - 84 * c, 0, 30 * c)); P["punho.L"] = P["punho.R"] = max(r, .5 * c); b.pose(f, P)
        b.rosto(f, degrau(f, [(0, "nojo"), (5, "bravo"), (26, "apertado"), (29, "choro")]), degrau(f, [(0, "neutra"), (5, "dentes"), (12, "grito"), (26, "triste"), (31, "tremida")])); busto(b, f, 0, .1, tl(f, [(10, 0), (13, -4), (24, -4), (30, 0)]))
    return N
def p_fala(N=54):       # ele explica algo com as mãos
    cenario("rua", "dia"); b = Boneco("garoto", "verao"); fala = "a e o neutra a a e neutra o a e a neutra e a o a neutra e e a neutra".split()
    for f in range(1, N + 1):
        i = tl(f, [(2, 0), (5, -.1), (11, 1), (44, 1), (52, 0)]); q = 1 if 11 < f < 46 else 0; g1, g2 = max(0, sen(f / 16)) * q, max(0, sen(f / 16 + .5)) * q; P = parado(f, .5, -1)
        soma(P, cabeca=(-3 * i + 6 * g1, tl(f, [(8, 0), (14, 7), (26, 7), (32, -7), (44, -7), (50, 5)]), tl(f, [(8, 0), (14, 9), (26, 9), (32, -10), (46, 0)])), peito=(-2 * i, 3 * (g1 - g2), 5 * (g1 - g2)), braco_L=(-20 * i - 14 * g1, -16 * i, 0), braco_R=(-20 * i - 14 * g2, 16 * i, 0), antebraco_L=(-66 * i - 16 * g1, 0, 34 * i), antebraco_R=(-66 * i - 16 * g2, 0, -34 * i), mao_L=(0, -30 * i, 0), mao_R=(0, 30 * i, 0)); P["punho.L"], P["punho.R"] = -.15 * i, -.15 * i; b.pose(f, P)
        b.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (18, "safado"), (28, "esq"), (36, "neutro"), (48, "feliz")]), (9, 24, 42)), fala[(f - 6) // 2] if 6 <= f < 47 else "sorriso" if f >= 48 else "neutra"); camera(f, (.15, -3.3 + f * .004, 1.60), (0, 0, 1.47), 58)
    return N
def p_dupla(N=80):      # noite no rio: ela chama e pula, ele demora, dá de ombros e acena; os dois se olham
    cenario("rio", "noite"); e = Boneco("garoto", "moletom", (-.44, 0), 8); d = Boneco("garota", "moletom", (.44, -.05), -8, .95)
    for f in range(1, N + 1):
        up = tl(f, [(6, 0), (9, -.10), (15, 1), (52, 1), (60, 0)]); on = 24 * sen(f / 10) * (14 < f < 53); P = parado(f, .3); pulo = 0; ag = 0
        for q in (20, 34): ag = max(ag, tl(f, [(q, 0), (q + 4, 1), (q + 6, 0)]), tl(f, [(q + 13, 0), (q + 14, .9), (q + 18, 0)]) if q + 13 < f else 0); pulo = max(pulo, math.sin((f - q - 5) / 9 * math.pi) * .17 if q + 5 <= f <= q + 14 else 0)
        P["vento"] = 2 - pulo * 120; soma(P, braco_L=(-8 * up, -104 * up, 0), antebraco_L=(0, -52 * up + on, 0), braco_R=(-pulo * 60, pulo * 260, 0), cabeca=(-ag * 6 - pulo * 40, -9 * up, tl(f, [(60, 0), (67, 26)])), peito=(ag * 9, 5 * up, 0), **{n + L: g for L in ("_L", "_R") for n, g in (("coxa", (-30 * ag, 0, 0)), ("canela", (56 * ag + pulo * 130, 0, 0)), ("pe", (-26 * ag + pulo * 200, 0, 0)))}); P["punho.L"] = -.25 * up; d.pose(f, P, pulo)
        d.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (14, "feliz"), (54, "neutro"), (64, "esq")]), (5, 58, 74)), degrau(f, [(0, "sorriso"), (14, "riso"), (54, "sorriso")]))
        om = tl(f, [(34, 0), (37, -.12), (41, 1), (46, 1), (50, 0)]); mo = tl(f, [(48, 0), (51, -.12), (57, 1)]); P = soma(parado(f, .8, -1), cabeca=(-3 * om, 9 * om - 5 * mo, tl(f, [(22, 0), (28, 30), (40, 30), (47, 4), (64, 4), (70, 28)])), peito=(-2 * om, 0, 0), braco_L=(-6 * om, -16 * om, 0), antebraco_L=(-54 * om, 0, 40 * om), braco_R=(-6 * om - 12 * mo, 16 * om + 44 * mo, 0), antebraco_R=(-54 * om - 20 * mo, (84 + 12 * sen(f / 11)) * mo, -40 * om)); P["punho.R"] = -.2 * mo; P["punho.L"] = -.2 * om; e.pose(f, P)
        e.rosto(f, pisca(f, degrau(f, [(0, "cansado"), (24, "dir"), (38, "nojo"), (50, "neutro"), (66, "dir")]), (12, 35, 62)), degrau(f, [(0, "neutra"), (38, "onda"), (52, "sorriso")])); camera(f, (-.25 + f * .004, -6.1 + f * .008, 1.15), (.02, 0, 1.08), 56)
    return N
def p_detalhe(N=26):    # close extremo nos olhos dela
    cenario("rio", "noite"); b = Boneco("garota", "moletom", escala=.95)
    for f in range(1, N + 1):
        b.pose(f, soma(parado(f, .5), cabeca=(2, tl(f, [(0, -4), (12, -4), (18, 3)]), 0))); b.rosto(f, pisca(f, degrau(f, [(0, "safado"), (13, "neutro"), (19, "susto")]), (11,)), degrau(f, [(0, "torta"), (13, "neutra"), (19, "trapezio")])); camera(f, (0, -1.1 + f * .002, 1.535), (0, 0, 1.51), 70, .4, 3)
    return N
CARAS = dict(lia=(("safado", "canto"), ("dir", "torta")), nix=(("cansado", "triste"), ("nojo", "dentes")), clara=(("dir", "neutra"), ("piscadela", "presa")), yumi=(("nojo", "neutra"), ("bravo", "dentes")), leo=(("cansado", "neutra"), ("safado", "canto")), violeta=(("meio", "onda"), ("vergonha", "tremida")),
    caio=(("neutro", "neutra"), ("susto", "trapezio")), dante=(("safado", "neutra"), ("safado", "presa")), noah=(("dir", "neutra"), ("feliz", "sorriso")), ruan=(("bravo", "triste"), ("bravo", "dentes")), theo=(("neutro", "neutra"), ("vergonha", "onda")), alan=(("esq", "canto"), ("piscadela", "presa")), davi=(("cansado", "neutra"), ("louco", "osso")),
    enzo=(("neutro", "sorriso"), ("feliz", "riso")), igor=(("cansado", "neutra"), ("nojo", "triste")), ambar=(("esq", "torta"), ("piscadela", "presa")), scarlet=(("neutro", "torta"), ("safado", "presa")), luna=(("cansado", "onda"), ("marejado", "osso")), mel=(("neutro", "torta"), ("feliz", "riso")),
    zoe=(("cansado", "neutra"), ("nojo", "triste")), iris=(("dir", "neutra"), ("vergonha", "onda")), morgana=(("meio", "neutra"), ("safado", "canto")), ren=(("cansado", "neutra"), ("susto", "o")), kael=(("neutro", "canto"), ("piscadela", "presa")), nero=(("nojo", "neutra"), ("bravo", "dentes")),
    agente=(("meio", "neutra"), ("bravo", "triste")), bruno=(("cansado", "neutra"), ("bravo", "dentes")), nina=(("esq", "neutra"), ("safado", "canto")), selene=(("neutro", "neutra"), ("neutro", "sorriso")), lis=(("neutro", "o"), ("neutro", "sorriso")),
    rael=(("cansado", "neutra"), ("bravo", "triste")), dario=(("esq", "neutra"), ("safado", "canto")), hiro=(("cansado", "neutra"), ("neutro", "o")), hera=(("cansado", "triste"), ("vergonha", "onda")), raven=(("bravo", "triste"), ("bravo", "dentes")), espia=(("safado", "neutra"), ("piscadela", "canto")),
    tessa=(("dir", "neutra"), ("susto", "o")), otto=(("cansado", "neutra"), ("nojo", "triste")),
    adm=(("neutro", "neutra"), ("piscadela", "presa")), adm_mascara=(("neutro", "neutra"), ("neutro", "neutra")))
GESTO = dict(clara=1, dante=1, alan=1, mel=4, enzo=4, theo=3, ruan=4, iris=3, violeta=4, kael=1, noah=3, nero=4, hiro=3, raven=4, adm=1)   # 1 acena, 3 mão na nuca, 4 punhos no peito
def p_novo(N=20):   # um personagem novo por corte, mesmo enquadramento: olha de lado, vira e reage
    cenario("rio", "noite" if NOVOS[QUEM]["noite"] else "tarde"); b = Boneco(QUEM, "base", escala=.80 if NOVOS[QUEM]["crianca"] else .95 if moca(QUEM) else 1.0); i = list(NOVOS).index(QUEM); s = 1 if i % 2 else -1; g = i % 6
    # duas expressões por personagem, no tom de cada um (vocabulário dos reels)
    A, B = CARAS[QUEM]; OL, BO = (A[0], B[0]), (A[1], B[1]); g = GESTO.get(QUEM, 0); cega = "cega" in NOVOS[QUEM]["rosto"]
    for f in range(1, N + 1):
        k = tl(f, [(5, 0), (7, -.18), (12, 1)]); P = parado(f, i * .13, s); P["vento"] = 4 + 3 * sen(f / 20 + i)
        soma(P, cabeca=(3 * (1 - k) - 2 * k, s * (-5 + 12 * k), s * (13 - 19 * k)), peito=(-1.5 * k, s * -3 * k, s * 5 * k))
        if g == 1: soma(P, braco_L=(-14 * k, -34 * k, 0), antebraco_L=(-10 * k, (-122 + 14 * sen(f / 9)) * k, 0)); P["punho.L"] = -.2 * k
        elif g == 3: soma(P, braco_R=(14 * k, 96 * k, 0), antebraco_R=(12 * k, 126 * k, 0)); P["punho.R"] = .35 * k
        elif g == 4: soma(P, braco_L=(-22 * k, 0, 0), braco_R=(-22 * k, 0, 0), antebraco_L=(-96 * k, 0, -30 * k), antebraco_R=(-96 * k, 0, 30 * k)); P["punho.L"] = P["punho.R"] = .5 * k
        b.pose(f, P); b.rosto(f, pisca(f, degrau(f, [(0, OL[0]), (8, OL[1])]), () if cega else (7,)), degrau(f, [(0, BO[0]), (9, BO[1])])); busto(b, f, 0, .38)
    return N
def luz(nome, pos, e, cor, raio=.15): l = bpy.data.lights.new(nome, "POINT"); l.energy = e; l.color = cor; l.shadow_soft_size = raio; o = bpy.data.objects.new(nome, l); o.location = pos; cena.collection.objects.link(o); return l
def p_criatura(N=84):   # corredor escuro: só a silhueta e as pupilas; a luz pisca, ela está mais perto; pisca de novo, ela ruge na câmera
    cenario("corredor", "terror"); b = Boneco("criatura", "base", (0, 5), 0); fundo = luz("fundo", (.3, 9.5, 2.2), 170, (.45, .55, .9)); teto = luz("teto", (0, 1.5, 2.75), 0, (.86, .92, 1)); cara = luz("cara", (-.7, -2.2, .55), 0, (1, .42, .34))
    for o in cena.collection.objects:
        if o.name.startswith("q"): o.visible_shadow = True
    def poe(f, P, y):
        for n, g in P.items(): p = b.a.pose.bones[n]; R = b.R[n]; q = Euler([math.radians(v) for v in g]).to_matrix(); p.rotation_quaternion = (R.inverted() @ q @ R).to_quaternion(); p.keyframe_insert("rotation_quaternion", frame=f)
        b.a.location = (0, y, 0); b.a.keyframe_insert("location", frame=f)
    ACESO = set(range(24, 27)) | {29, 30} | set(range(46, 50)) | {52, 53, 54} | set(range(63, 85)) - {66, 71, 72, 79}   # piscadas da lâmpada
    for f in range(1, N + 1):
        on = f in ACESO; teto.energy = 70 if on else 0; teto.keyframe_insert("energy", frame=f); fundo.energy = 40 if on else 170; fundo.keyframe_insert("energy", frame=f); cara.energy = (44 if on else 8) if f >= 63 else 0; cara.keyframe_insert("energy", frame=f)
        y = 5.0 if f < 27 else 2.9 if f < 50 else 1.5 if f < 63 else tl(f, [(63, 1.0), (70, -1.15)]); re = sen(f / 30); es = 7 * (f % 13 == 0) - 5 * (f % 17 == 0); v = tl(f, [(61, 0), (64, -.15), (69, 1)]); tr = random.uniform(-2.2, 2.2) * (f > 67); inc = tl(f, [(28, 0), (45, 24)]) * (1 - max(0, v))   # cabeça tomba devagar demais para o lado
        P = dict(lombo=(2 * re + 9 * v, 0, 0), peito=(3 * re + 8 * v, 0, 4 * sen(f / 60)), pescoco=(-8 - 16 * v, inc * .4, es), cabeca=(-6 - 16 * v + tr, inc + es + tr, 0), queixo=(6 + 3 * re + 40 * max(0, v) + tr, 0, 0))
        for L, s in ((".L", 1), (".R", -1)): P["braco" + L] = (4 * re * s - 34 * v, -s * (2 + 30 * v), 0); P["antebraco" + L] = (4 * re - 30 * v, 0, 0); P["mao" + L] = (22 * v, 0, 0); P["garra" + L] = (-8 * re + 26 * v, 0, 0); P["atrofia" + L] = (14 * sen(f / 7 + .3 * s), 0, 10 * sen(f / 9 + .2 * s))
        for i in range(7): P[f"cauda{i}"] = (3 * sen(f / 34 - i * .10), 0, 8 * sen(f / 34 - i * .13))
        poe(f, P, y); camera(f, (.05, -3.6 + (f * .004 if f < 63 else .25), .95 if f < 63 else .85), (0, 1.0, 1.25 if f < 63 else 1.38), 34, 1.5 + 9 * (f > 67), 4 if f < 63 else -5)
    return N
def p_chuva(N=84):   # a criança cega na chuva: ouve passos, alguém cobre com guarda-chuva, ela percebe que parou de molhar e sorri
    cenario("rua", "chuva"); c = Boneco("lis", "base", (-.20, 0), 14, .80); g = Boneco("garoto", "uniforme", (2.6, .12), -90); m = mat("guarda"); esc = mat("escuro"); G = []
    def peca(V, F, mt): me = bpy.data.meshes.new("gc"); me.from_pydata(V, [], F); o = bpy.data.objects.new("gc", me); cena.collection.objects.link(o); me.materials.append(mt); uv = me.uv_layers.new(name="UV"); [setattr(d, "uv", (.5, .5)) for d in uv.data]; o.parent = g.a; G.append(o)
    ex, ey, top = -.225, -.46, 2.12; V = [(ex, ey - .12, top + .24)]   # copa de 8 gomos, haste e cabo curvo
    for ra, dz in ((.42, .16), (.78, -.06)): V += [(ex + ra * math.cos(math.tau * k / 8), ey - .12 + ra * math.sin(math.tau * k / 8), top + dz - (.0 if k % 1 else 0)) for k in range(8)]
    peca(V, [(0, 1 + k, 1 + (k + 1) % 8) for k in range(8)] + [(1 + k, 9 + k, 9 + (k + 1) % 8, 1 + (k + 1) % 8) for k in range(8)], m)
    P = [(ex, ey - .12, top + .28), (ex, ey, 1.24), (ex, ey - .03, 1.17), (ex, ey - .08, 1.16), (ex, ey - .10, 1.21)]; e = .012; V = [(x + a * e, y + b * e, z) for x, y, z in P for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; peca(V, [(i * 4 + k, i * 4 + (k + 1) % 4, i * 4 + 4 + (k + 1) % 4, i * 4 + 4 + k) for i in range(4) for k in range(4)], esc)
    x = 2.6
    for f in range(1, N + 1):
        an = f < 44; P = andar(f, 26, .85) if an else parado(f, .4); P["vento"] = 2; P["braco.R"] = (-40, 0, 0); P["antebraco.R"] = (-62, 0, 0); P["punho.R"] = .85; soma(P, cabeca=(12, 0, 0)); g.pose(f, P)
        if an: x -= g.passo * g.e
        g.a.location.x = max(.62, x); g.a.keyframe_insert("location", frame=f); g.rosto(f, pisca(f, "neutro", (20, 60)), degrau(f, [(0, "neutra"), (62, "sorriso")]))
        o1 = tl(f, [(12, 0), (20, 1)]); o2 = tl(f, [(46, 0), (56, 1)]); s2 = tl(f, [(60, 0), (68, 1)]); P = parado(f, .2); P["vento"] = 5 - 3 * o2; soma(P, cabeca=(14 - 12 * o1 - 16 * o2 + 6 * s2, 9 * o1 - 5 * s2, 4 + 14 * o1), peito=(4 - 3 * o2, 0, 5 * o1), braco_L=(-14 * o2, -10 * o2, 0), antebraco_L=(-70 * o2, 30 * o2, 0)); P["punho.R"] = .8; P["punho.L"] = -.25 * o2; c.pose(f, P)   # estende a mão para sentir a chuva
        c.rosto(f, degrau(f, [(0, "neutro"), (30, "fechado"), (32, "neutro"), (66, "feliz")]), degrau(f, [(0, "triste"), (16, "o"), (40, "neutra"), (52, "o"), (64, "sorriso")])); camera(f, (-.35, -4.3 + f * .010, 1.22), (.10, 0, 1.12), 50, 1, 2); nevar(f)
    return N
def E(q, roupa="base", x=0, y=0, giro=0): return Boneco(q, roupa, (x, y), giro, .80 if q in NOVOS and NOVOS[q]["crianca"] else .95 if moca(q) else 1.0)
def anda(b, f, x, y=None):
    b.a.location.x = x
    if y is not None: b.a.location.y = y
    b.a.keyframe_insert("location", frame=f)
# ---------- objetos de mão ----------
def malha(nome, V, F, m, u=6): me = bpy.data.meshes.new(nome); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(m); uv = me.uv_layers.new(name="UV"); o = bpy.data.objects.new(nome, me); [setattr(uv.data[li], "uv", ((me.vertices[vi].co.x + me.vertices[vi].co.y) * u % 1 * .98, me.vertices[vi].co.z * u % 1 * .98)) for p in me.polygons for li, vi in zip(p.loop_indices, p.vertices)]; cena.collection.objects.link(o); return o
def prisma(nome, C, esp, m, por, fio=1.0):   # contorno (u, v) com espessura; por(u, v, w) leva para o espaço
    n = len(C); return malha(nome, [por(u, v, -esp / 2) for u, v in C] + [por(u, v, esp / 2) for u, v in C], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)
def na_mao(b, tipo, L=".R"):
    """prende um objeto na mão: faca (cozinha), facao (caça), pistola, pincel, prancheta"""
    k = 1 if L == ".L" else -1; o_ = b.a.data.bones["dedosA" + L].head_local; c = Vector((o_.x - k * .030, o_.y - .004, o_.z - .012)); aco, es, md, pl = mat("aco"), mat("escuro"), mat("madeira"), mat("placa"); FE = lambda u, v, w: c + Vector((w, -u, v)); GU = lambda u, v, w: c + Vector((w, -v, -u)); O = []
    if tipo == "faca": O += [prisma("Cabo", [(-.065, .018), (.055, .016), (.055, -.014), (-.055, -.016), (-.072, -.004)], .024, es, FE), prisma("Lamina", [(.050, .017), (.050, -.034), (.17, -.032), (.24, -.012), (.285, .017)], .006, aco, FE)] + [prisma("Rebite", [(u - .005, .004), (u + .005, .004), (u + .005, -.006), (u - .005, -.006)], .028, aco, FE) for u in (-.04, 0, .036)]
    elif tipo == "facao": O += [prisma("Cabo", [(-.070, .020), (.050, .015), (.050, -.015), (-.070, -.018)], .028, es, FE), prisma("Guarda", [(.048, .046), (.062, .046), (.062, -.046), (.048, -.046)], .030, aco, FE), prisma("Pomo", [(-.088, .026), (-.068, .026), (-.068, -.026), (-.088, -.026)], .032, aco, FE), prisma("Lamina", [(.060, .022), (.060, -.024), (.22, -.026), (.27, -.012), (.315, .020), (.25, .008), (.20, .020), (.185, .012), (.170, .022), (.155, .012), (.140, .022), (.125, .012), (.110, .022)], .008, aco, FE)]
    elif tipo == "pistola": O += [prisma("Ferrolho", [(-.045, .062), (.160, .062), (.160, .024), (-.045, .024)], .030, pl, GU), prisma("Armacao", [(-.036, .024), (.150, .024), (.150, .008), (.060, .002), (-.030, .002)], .024, es, GU), prisma("Punho", [(-.036, .010), (.018, .010), (.002, -.092), (-.056, -.092)], .028, es, GU), prisma("Guarda", [(.018, .004), (.070, .004), (.064, -.030), (.018, -.034), (.018, -.027), (.056, -.024), (.060, -.002), (.018, -.002)], .010, es, GU), prisma("Mira", [(.140, .062), (.154, .062), (.150, .072), (.144, .072)], .008, es, GU)]
    elif tipo == "pincel": O += [prisma("Cabo", [(-.05, .008), (.12, .006), (.12, -.006), (-.05, -.008)], .014, md, FE), prisma("Cerdas", [(.12, .010), (.19, .028), (.19, -.028), (.12, -.010)], .030, mat("pelo_claro"), FE)]
    for o in O:
        o.data.transform(b.a.matrix_world.inverted() @ b.a.matrix_world); o.parent = b.a; g = o.vertex_groups.new(name="mao" + L); g.add(range(len(o.data.vertices)), 1, "REPLACE"); o.modifiers.new("esq", "ARMATURE").object = b.a
        for p in o.data.polygons: p.use_smooth = False
    return O
# ---------- bastidores ----------
def b_camera(x, y, giro=0):   # câmera de cinema no tripé
    es, fe = mat("escuro"), mat("ferro"); n = len(cena.collection.objects); caixa(0, 0, 1.22, .24, .50, .26, es); caixa(0, -.34, 1.27, .15, .20, .16, mat("placa")); caixa(0, -.45, 1.25, .20, .05, .20, es); caixa(0, .05, 1.48, .06, .30, .05, es); caixa(.10, -.05, 1.52, .10, .16, .16, mat("placa")); caixa(-.17, .22, 1.34, .02, .16, .12, mat("tela", emis=1.2)); caixa(.10, .26, 1.44, .03, .02, .03, mat("vermelho", emis=3)); caixa(0, 0, .60, .05, .05, .62, fe)
    for a in range(3): t = math.tau * a / 3 + .5; quad([(-.02, 0, .95), (.02, 0, .95), (.02 + .42 * math.cos(t), .42 * math.sin(t), 0), (-.02 + .42 * math.cos(t), .42 * math.sin(t), 0)], fe, 1, 1)
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(giro), 4, "Z")
    for o in list(cena.collection.objects)[n:]: o.matrix_world = M
exec(compile(open(os.path.join(AQ, "bastidores.py"), encoding="utf-8").read(), "bastidores.py", "exec"))   # planos b_*, bichos, passeio, look_*
def p_modelo(N=48):
    """arquivo de trabalho de um personagem: todas as roupas em coleções, luz, câmera e animações prontas (Action Editor)"""
    ROU = dict(garoto=["moletom", "uniforme", "parka", "jaqueta", "verao", "viajante", "branca", "ziper"], garota=["blusa", "uniforme", "jardineira", "moletom", "vestido", "inverno", "ombro", "rock", "vermelho"], gato=["sentado", "pe"], cachorro=["sentado", "pe"]).get(QUEM, ["base"]) + [k for k, B in __import__("guarda_roupa").BLUSAS.items() if B["quem"] == QUEM and k not in ("vesper", "dama", "maya")]; BI = QUEM in ("gato", "cachorro"); MO = QUEM in ("criatura", "devorador", "estatica", "vigilia", "tecela", "insepulto", "hospede", "mascarado", "colosso"); bs = []; raiz = cena.collection
    for i, ro in enumerate(ROU):
        antes = set(raiz.objects); b = Boneco(QUEM, ro, (i * (.9 if not BI else .7), 0), 0, .80 if QUEM in NOVOS and NOVOS[QUEM]["crianca"] else .95 if moca(QUEM) else 1.0); col = bpy.data.collections.new(ro if len(ROU) > 1 else QUEM); raiz.children.link(col); bs.append(b); b.a.name = f"{QUEM}_{ro}"
        for o in set(raiz.objects) - antes: col.objects.link(o); raiz.objects.unlink(o)
    def grava(b, nome, n, fn, dy=lambda f: 0, chao=True):
        b.a.animation_data_create(); b.a.animation_data.action = None; b.m = {}; b.h = []
        for f in range(-11, n + 1):   # aquece as molas antes do quadro 1
            r_ = fn(f); P, o, bo = r_ if isinstance(r_, tuple) else (r_, "neutro", "neutra"); b.pose(f, P, dy(f), chao)
            if f > 0: b.rosto(f, o, bo)
        ac = b.a.animation_data.action; ac.name = f"{QUEM}_{nome}"; ac.use_fake_user = True; ac.use_frame_range = True; ac.frame_start, ac.frame_end = 1, n; ac.use_cyclic = nome.split("_")[0] in ("andar", "correr", "dancar", "trotar"); return ac
    if BI: s_, p_ = bs; ac0 = grava(s_, "sentado", 56, lambda f: (rabinho({"cabeca": (-4, 14 * sen(f / 56), 0), "peito": (2 * sen(f / 28), 0, 0)}, f, 1, 14), pisca(f, "neutro", (20,)), "neutra"), chao=False); ac1 = grava(p_, "andar", 28, lambda f: quatro(f, 14, .8), chao=False); grava(p_, "correr", 12, lambda f: (galope(f, 12), "feliz", "riso"), chao=False); usa = [(s_, ac0), (p_, ac1)]
    elif MO:
        def vivo(f):
            P = dict(lombo=(2 * sen(f / 48), 0, 0), peito=(3 * sen(f / 48), 0, 0), pescoco=(3 * sen(f / 48 + .1), 6 * sen(f / 48), 0), cabeca=(4 * sen(f / 24), 8 * sen(f / 48 + .2), 0), queixo=(8 + 8 * sen(f / 24), 0, 0))
            for L, k in ((".L", 1), (".R", -1)): P["antebraco" + L] = (6 * sen(f / 48), 0, 0); P["labio" + L] = (0, 0, k * (6 + 8 * sen(f / 24))); P["atrofia" + L] = (14 * sen(f / 12 + .2 * k), 0, 0)
            for i in range(7): P[f"cauda{i}"] = (0, 0, 8 * sen(f / 48 - i * .12))
            return P
        b = bs[0]; b.a.animation_data_create(); b.a.animation_data.action = None
        for f in range(1, 49):
            for n, v in vivo(f).items():
                if n in b.R: p = b.a.pose.bones[n]; R = b.R[n]; p.rotation_quaternion = (R.inverted() @ Euler([math.radians(w) for w in v]).to_matrix() @ R).to_quaternion(); p.keyframe_insert("rotation_quaternion", frame=f)
        ac = b.a.animation_data.action; ac.name = QUEM + "_vivo"; ac.use_fake_user = True; usa = [(b, ac)]
    else:
        b = bs[0]; ac0 = None; CE = CARAS.get(QUEM, (("neutro", "neutra"), ("feliz", "sorriso")))[1]
        for nome, n, fn, dy in (("andar", 26, lambda f: andar(f, 26, b=b), None), ("correr", 16, lambda f: correr(f, 16, b=b), None), ("dancar_1", 48, lambda f: (dancar(f, 0, b=b), "feliz", "riso"), None), ("dancar_2", 48, lambda f: (dancar(f, 1, b=b), "neutro", "sorriso"), None), ("dancar_3", 48, lambda f: (dancar(f, 2, b=b), "feliz", "riso"), None), ("dancar_4", 48, lambda f: (dancar(f, 3, b=b), "safado", "canto"), None),
            ("sentar", 40, lambda f: maos_no_colo(sentar(parado(f, b=b), tl(f, [(4, 0), (20, 1)]), assento=.44 * b.e, b=b), b, tl(f, [(12, 0), (24, 1)])), None), ("agachar", 30, lambda f: agachar(parado(f, b=b), tl(f, [(4, 0), (16, .95)]), b=b), None), ("mirar", 40, lambda f: (mirar(parado(f, b=b), tl(f, [(3, 0), (12, 1)]), b=b, recuo=tl(f, [(20, 0), (21, 1), (28, 0)])), "bravo", "neutra"), None), ("facada", 40, lambda f: (guarda_faca(b, f, tl(f, [(6, 0), (11, -.6), (15, 1), (20, 1), (30, 0)])), "bravo", "dentes"), None),
            ("acenar", 48, lambda f: (acenar(parado(f, b=b), tl(f, [(2, 0), (10, 1), (38, 1), (48, 0)]), f, b=b), pisca(f, CE[0], (24,)), CE[1]), None), ("rostos", 32 * 8, lambda f: (parado(f, b=b), OLHOS[max(0, min(31, (f - 1) // 8))], BOCAS[max(0, min(31, (f - 1) // 8))]), None), ("parado", 96, lambda f: (parado(f, b=b), pisca(f, "neutro", (30, 74)), "neutra"), None)): ac0 = grava(b, nome, n, fn, dy or (lambda f: 0))
        usa = [(b, ac0) for b in bs]
    for b, ac in usa: b.a.animation_data_create(); b.a.animation_data.action = ac; b.a.animation_data.action_slot = ac.slots[0] if hasattr(ac, "slots") else None
    sol(2.3, (1, .90, .78), (52, 0, -38)); sol(2.2, (1, .72, .52), (-62, 0, 28)); w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.60, .56, .66, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .85
    if BI: p, t = (.35, -4.2, .60), (.35, 0, .36)
    elif MO: p, t = (-1.6, -9.0, 1.6), (0, 0, 1.05)
    else: p, t = (-.8, -5.4, 1.4), (0, 0, .98)
    cam.location = p; cam.data.lens = 60; cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); return 96 if not (BI or MO) else 56
QUEM_C = PLANO[2:]; exec(compile(open(os.path.join(AQ, "cenarios_reels.py"), encoding="utf-8").read(), "cenarios_reels.py", "exec")) if PLANO.startswith("c_") else None
PLANOS = {k[2:]: v for k, v in list(globals().items()) if k.startswith("p_")}
MODELO = PLANO.startswith("modelo_"); QUEM = PLANO[7:] if MODELO else PLANO[5:]; N = PLANOS["modelo" if MODELO else "cen" if PLANO.startswith("c_") else PLANO[:4] if PLANO[:5] in ("novo_", "look_") else PLANO]()
if not PLANO.startswith(("c_g47_", "modelo_")): contato(N, PLANO.startswith("c_") and CENAS[QUEM_C][0] == "espelho")
def curvas(ac):
    return [c for l in ac.layers for st in l.strips for cb in st.channelbags for c in cb.fcurves] if hasattr(ac, "layers") else ac.fcurves
for ac in bpy.data.actions:
    for c in curvas(ac):
        for k in c.keyframe_points: k.interpolation = "CONSTANT" if c.data_path in ("energy", "hide_render") or '["' in c.data_path and "pose" not in c.data_path else "LINEAR"
cena.frame_start, cena.frame_end = 1, N; r = cena.render; r.engine = "BLENDER_EEVEE"; r.resolution_x, r.resolution_y = 540, 960; cena.view_settings.view_transform = "Standard"; cena.eevee.taa_render_samples = 16
if not PLANO.startswith(("c_g47_", "modelo_")): aplica_visual(TEMA_[0]); aplica_efeitos(TEMA_[0])
PASTA = os.path.join(AQ, "animacoes"); os.makedirs(PASTA, exist_ok=True); os.makedirs(OUT, exist_ok=True); bpy.ops.file.pack_all(); bpy.context.preferences.filepaths.save_version = 0
if MODELO: PASSO = N; r.resolution_x, r.resolution_y = 270, 480   # só uma miniatura de conferência
if PLANO.startswith("c_perfil_"): tamanho_perfil(r); cena.eevee.taa_render_samples = 64
if os.environ.get("PS1_MINI"): r.resolution_x, r.resolution_y = 200, 356; cena.eevee.taa_render_samples = 1; cena.eevee.use_shadows = False; cena.eevee.use_raytracing = False; r.use_motion_blur = False; cena.compositing_node_group = None   # conferência de movimento
if not os.environ.get("PS1_MINI"): bpy.ops.wm.save_as_mainfile(filepath=biblioteca.trabalho(QUEM) if MODELO else os.path.join(PASTA, PLANO + ".blend"), compress=True)
for f in range(int(os.environ.get("PS1_DE", 1)), N + 1, PASSO): cena.frame_set(f); r.filepath = os.path.join(OUT, f"f{f:04d}.png"); bpy.ops.render.render(write_still=True)
print("PRONTO", PLANO, N)

# Elenco do canal em estilo PS1. Gera <quem>_<roupa>.blend com esqueleto, rosto trocável e cabelo com ossos.
# Uso: blender -b -P personagem.py -- <quem> <roupa> <pasta_quadros> [vista ...]
#   garoto: moletom, uniforme, parka, jaqueta, verao, viajante, branca, ziper        garota: blusa, uniforme, jardineira, moletom, vestido, inverno, ombro, rock, vermelho
#   personagens novos: nomes em elenco.py, roupa sempre "base" (ex. lia base)
#   vistas: rosto, meio, corpo, costas, perfil, ou "olhos/boca" (ex. susto/dentes)
# Rosto no .blend: propriedades "olhos" e "boca" do esqueleto (0 a 11), na ordem de OLHOS e BOCAS; dá para animar com keyframe constante.
import bpy, os, sys, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import biblioteca
from elenco import NOVOS, moca, OLHOS, BOCAS, NF, MAIS_CASAL, ROSTOS
from mathutils import Vector, Matrix
AQ = os.path.dirname(os.path.abspath(__file__)); T = biblioteca.TEXTURAS
args = sys.argv[sys.argv.index("--") + 1:]; QUEM, ROUPA = args[0], args[1]; MOCA = bool(moca(QUEM)); FICHA = NOVOS.get(QUEM); MAIS = FICHA["mais"] if FICHA else MAIS_CASAL.get((QUEM, args[1]), ()); OUT = os.path.abspath(args[2]); VISTAS = args[3:]
random.seed(4); bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene
QX = 1.385 if MOCA else 1.398; ZC = QX + .185   # queixo e centro da cabeça (antes de alongar as pernas)
DL = -.10 if FICHA and FICHA["crianca"] else .27 if QUEM == "cavaleiro" else .16 if MOCA else .18   # quanto a perna cresce: ~5,5 cabeças, medido nos reels
def Z(z): return z if z < .15 else .15 + (z - .15) * (.65 + DL) / .65 if z < .80 else z + DL
K, KL, KR = (.76, .84, .80) if MOCA else (.84, .92, .90)   # largura do tronco, das pernas e grossura de braço/perna
# roupa: tronco, manga, corte, calça, sapato, extras
RP = {("garoto", "moletom"): ("moletom", "manga", "barra", "jeans", "azul", "capuz"), ("garoto", "uniforme"): ("blazer_t", "blazer", "reto", "social", "preto", "terno"),
      ("garoto", "parka"): ("parka_t", "parka", "reto", "jeans", "preto", "parka"), ("garoto", "jaqueta"): ("jaqueta_t", "denim", "barra", "social", "azul", "jaqueta"), ("garoto", "verao"): ("listrada_t", "listrada", "solta", "bege", "azul", "camiseta"),
      ("garota", "vestido"): ("vestido_t", "floral", "justo", None, "branco", "vestido"), ("garota", "inverno"): ("casaco_t", "casaco", "longo", "social", "couro", "inverno"), ("garota", "blusa"): ("blusa", "rosa", "barra", "marinho", "rosa", "gola"),
      ("garota", "uniforme"): ("cardiga_t", "cardiga", "barra", None, "couro", "gola"), ("garota", "jardineira"): ("jardineira_t", "branca", "justo", "jeans_claro", "rosa", "jardineira"),
      ("garota", "moletom"): ("lilas_t", "lilas", "barra", "marinho", "branco", "capuz"),
      ("garoto", "viajante"): ("t_correia", "malha", "justo", "cargo", "bota", "golaalta"), ("garoto", "branca"): ("t_branca", "branca", "camisao", "social", "azul", "sueter"), ("garoto", "ziper"): ("t_ziper", "chumbo", "barra", "jeans", "azul", "capuz"),
      ("garota", "ombro"): ("t_ombro", "verde_t", "barra", "shorts", "couro", "nada"), ("garota", "rock"): ("t_rock", "punk", "solta", "rasgada", "bota", "camiseta"), ("garota", "vermelho"): ("t_canelado", "canelado", "tubinho", "meia_calca", "cano", "golaalta")}; RP = FICHA["roupa"] if FICHA else RP.get((QUEM, ROUPA))
from guarda_roupa import BLUSAS, blusa_de, MANGAS as MANGAS_
from bandas import BANDAS, CALCA
BANDA = ROUPA[6:] if ROUPA.startswith("banda_") else None
if BANDA:   # camiseta de música: larga, com manga listrada por baixo em algumas; o cabelo e os brincos continuam do personagem
    RP = ("t_banda_" + BANDA, "banda_" + BANDA, "solta", CALCA[BANDA], (RP[4] if RP and RP[4] not in ("plataforma", "cano") else "bota"), "camiseta"); MAIS = tuple(m for m in MAIS if m in ("franja_lado", "antena", "presilha", "marias", "brinco", "brincocruz", "rabo", "oculos", "gargantilha", "tranca", "mechabranca", "corrente", "meiocoque")) + (("mangalistrada",) if BANDAS[BANDA][1] else ())
BLN, BL = blusa_de(QUEM, ROUPA, MAIS)
if BL:   # blusa nova: fica só o que é do corpo e do cabelo, o resto vem de blusas.py
    RP = ("b_" + BLN, "bm_" + BLN, BL["corte"], BL["baixo"][0], BL["baixo"][1], "nada"); MAIS = tuple(m for m in MAIS if m in ("franja_lado", "antena", "presilha", "marias", "brinco", "brincocruz", "rabo", "boina", "oculos", "gargantilha", "tranca", "mechabranca", "mascarametal", "saialonga", "vestidao", "luvas", "luvacheia", "machadoflor", "orelhatorta") and not (m in ("luvas", "luvacheia") and BLN != QUEM) and not (m == "gargantilha" and any("gola" in e[0] or e[0] in ("mandarim", "gargantilhafita", "colarinho", "marinheiro") for e in BL["extras"]))) + ("curta",)
TRO, MAN, CORTE, CAL, SAP, EXT = RP; LONGA = EXT == "vestido" or "saialonga" in MAIS; CHAPEU = EXT == "inverno" or "boina" in MAIS
if EXT in ("capuz", "parka", "inverno"): K, KR = (.84, .98) if MOCA else (.90, 1.0)   # roupa fofa: ombro e manga cheios
elif MOCA: K = .79
if FICHA: K *= FICHA["largo"]; KR *= FICHA["largo"]; KL *= (1 + FICHA["largo"]) / 2
MATS = {}; CABELO = os.environ.get("PS1_CABELO", QUEM + "_cabelo")   # PS1_CABELO = testa outra cor sem salvar o .blend
def mat(arq):
    if arq == "pele" and os.path.exists(os.path.join(T, f"pele_{QUEM}.png")): arq = "pele_" + QUEM
    if arq in MATS: return MATS[arq]
    m = bpy.data.materials.new(arq); m.use_nodes = True; nt = m.node_tree; p = nt.nodes["Principled BSDF"]
    def tx(a): t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(T, a + ".png")); t.interpolation = "Closest"; return t
    if arq == "rosto":   # olhos e boca em atlas de 8 estados, escolhidos pelas propriedades do esqueleto
        uv = nt.nodes.new("ShaderNodeUVMap"); L = []
        for prop in ("olhos", "boca"):
            mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs[3].default_value = (1 / NF, 1, 1); nt.links.new(uv.outputs[0], mp.inputs[0]); t = tx(f"{QUEM}_{prop}"); nt.links.new(mp.outputs[0], t.inputs[0]); L.append(t)
            dr = mp.inputs[1].driver_add("default_value", 0).driver; v = dr.variables.new(); v.name = "v"; v.targets[0].id = arm; v.targets[0].data_path = f'["{prop}"]'; dr.expression = f"v / {NF}"
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; nt.links.new(L[1].outputs[1], mx.inputs[0]); nt.links.new(L[0].outputs[0], mx.inputs[6]); nt.links.new(L[1].outputs[0], mx.inputs[7]); cor = mx.outputs[2]
    else: cor = tx(arq).outputs[0]
    nt.links.new(cor, p.inputs["Base Color"]); nt.links.new(cor, p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = .10; p.inputs["Roughness"].default_value = 1; p.inputs["Specular IOR Level"].default_value = 0
    MATS[arq] = m; return m

# ---------- esqueleto ----------
J = dict(quadril=((0, 0, .78), (0, 0, .95), None), peito=((0, 0, .95), (0, 0, 1.33), "quadril"), pescoco=((0, 0, 1.33), (0, 0, QX), "peito"), cabeca=((0, 0, QX), (0, 0, QX + .34), "pescoco"))
for s, L in ((1, ".L"), (-1, ".R")):
    J["braco" + L] = ((s * .165 * K, 0, 1.265), (s * .232 * K, .012, 1.04), "peito"); J["antebraco" + L] = ((s * .232 * K, .012, 1.04), (s * .262 * K, -.03, .80), "braco" + L)
    J["mao" + L] = ((s * .262 * K, -.03, .80), (s * .268 * K, -.04, .69), "antebraco" + L)
    xm = s * .266 * K; J["dedosA" + L] = ((xm, -.038, .737), (xm - s * .002, -.044, .708), "mao" + L); J["dedosB" + L] = ((xm - s * .002, -.044, .708), (xm - s * .006, -.050, .675), "dedosA" + L); J["polegar" + L] = ((xm - s * .004, -.062, .790), (xm - s * .010, -.092, .745), "mao" + L)
    J["coxa" + L] = ((s * .078 * KL, 0, .78), (s * .082 * KL, -.008, .44), "quadril"); J["canela" + L] = ((s * .082 * KL, -.008, .44), (s * .086 * KL, .012, .10), "coxa" + L)
    J["pe" + L] = ((s * .086 * KL, .012, .10), (s * .09 * KL, -.14, .03), "canela" + L)
    if MOCA: J["cab" + L] = ((s * .15, -.06, QX + .08), (s * .17, -.09, QX - .30), "cabeca")
if MOCA: J["cab_c"] = ((0, .13, QX + .08), (0, .15, QX - .38), "cabeca")
CAU = [(0, .10, .84), (.08, .24, .76), (.18, .34, .82), (.26, .36, .96), (.30, .33, 1.12), (.29, .27, 1.27)]
if "cauda" in MAIS:
    for i in range(5): J[f"cauda{i}"] = (CAU[i], CAU[i + 1], f"cauda{i - 1}" if i else "quadril")
ad = bpy.data.armatures.new("esq"); arm = bpy.data.objects.new(f"{QUEM}_{ROUPA}", ad); cena.collection.objects.link(arm)
arm["olhos"] = 0; arm["boca"] = 0
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
for n, (a, b, pai) in J.items():
    e = ad.edit_bones.new(n); e.head, e.tail = (a[0], a[1], Z(a[2])), (b[0], b[1], Z(b[2]))
    if pai: e.parent = ad.edit_bones[pai]
bpy.ops.object.mode_set(mode="OBJECT")

def obj(nome, V, F, UV, m, peso, liso=False):
    if "mascararaposa" in MAIS and nome in ("Cabeca", "Nariz", "Orelha", "Pescoco"): m = "escuro"
    if "cavaleiro" in MAIS and nome in ("Cabeca", "Nariz", "Orelha", "Pescoco"): m = "sombra"
    """UV: lista por vértice ou função(coord, centro da face); peso: osso ou função(índice, coord) -> {osso: peso}"""
    me = bpy.data.meshes.new(nome); me.from_pydata(V, [], F); o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); me.materials.append(mat(m))
    uv = me.uv_layers.new(name="UV")
    for p in me.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): uv.data[li].uv = UV(me.vertices[vi].co, p.center) if callable(UV) else UV[vi]
        p.use_smooth = liso
    for i, v in enumerate(me.vertices):
        for b, w in ({peso: 1} if isinstance(peso, str) else peso(i, v.co)).items():
            if w > 0: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([i], w, "REPLACE")
    for v in me.vertices: v.co.z = Z(v.co.z)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT"); o.select_set(False)
    o.parent = arm; o.modifiers.new("esq", "ARMATURE").object = arm
    return o
PL = lambda c, q: ((c.x + c.y * .8) / .42 + .5, c.z / .42)   # tecido: mesma densidade de pixel no corpo todo
def se(a, n):  # superelipse: n > 2 = mais quadrado
    c, s = math.cos(a), math.sin(a); k = (abs(c) ** n + abs(s) ** n) ** (-1 / n); return c * k, s * k
def aneis(R, seg, fecha=(True, True)):
    """R: lista de anéis (cada um = lista de seg pontos)"""
    V = [p for r in R for p in r]; F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(R) - 1) for j in range(seg)]
    if fecha[0]: F.append(tuple(range(seg)))
    if fecha[1]: F.append(tuple((len(R) - 1) * seg + j for j in range(seg)))
    UV = [(j / seg * 2 % 1.0, i / max(1, len(R) - 1)) for i in range(len(R)) for j in range(seg)]
    return V, F, UV
def anel(z, w, f, b, seg=12, n=2.4, cx=0, cy=0):
    r = []
    for j in range(seg):
        x, y = se(math.tau * (j + .5) / seg, n); r.append((cx + x * w, cy + y * (b if y > 0 else f), z))
    return r
def tubo(P, seg=8, n=2.4):
    """P: (x, y, z, rx, ry) de cima para baixo"""
    return aneis([anel(z, rx, ry, ry, seg, n, x, y) for x, y, z, rx, ry in P], seg)


def bloco(c, t, m, osso, nome="Bloco", rot=0):   # caixa girada no plano XZ
    co, si = math.cos(rot), math.sin(rot); V = [(c[0] + (x * t[0] * co - z * t[2] * si), c[1] + y * t[1], c[2] + (x * t[0] * si + z * t[2] * co)) for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; obj(nome, V, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], PL, m, osso)
def cone(c, d, r, h, m, osso):   # espinho de 4 lados
    d = Vector(d).normalized(); u = d.cross(Vector((.1, .2, 1))).normalized(); v = d.cross(u); c = Vector(c); obj("Espinho", [tuple(c + u * r), tuple(c + v * r), tuple(c - u * r), tuple(c - v * r), tuple(c + d * h)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 1, 2, 3)], [(.3, .3)] * 5, m, osso)
# ---------- cabeça ----------
# poucos planos retos, como nos reels: frente, canto do olho, bochecha, lado e nuca; maxilar com quina. Sem sombra lisa. De lado ainda tem relevo
RT = ROSTOS.get(QUEM, ROSTOS["garoto"]); QJ, BC, AT = RT["cara"]; NZ = RT["nariz"]
PR = [(.000, .066, .108, .010), (.036, .136, .136, .062), (.088, .163, .1395, .114), (.150, .171, .134, .142), (.215, .171, .140, .148), (.265, .160, .134, .138), (.312, .114, .100, .106), (.338, .045, .045, .045)]
if not MOCA: PR = [(z, w * (.97 if z > .03 else 1.06), f + (.004 if z < .04 else 0), b) for z, w, f, b in PR]   # queixo mais marcado
R0 = []
for z, w, f, b in PR:
    k = max(0, min(1, (.10 - z) / .08)); w *= (QJ - 1) * k + 1; w *= (BC - 1) * max(0, 1 - abs(z - .10) / .08) + 1; r = []
    up = .012 if z < .06 else 0; r = [(.32 * w, -f, 0), (.68 * w, -.92 * f, 0), (.91 * w, -.55 * f, 0), (w, -.02, 0), (.96 * w, .55 * b, up), (.58 * w, .95 * b, up)]
    R0.append([(x, y, QX + z + u_) for x, y, u_ in r] + [(-x, y, QX + z + u_) for x, y, u_ in reversed(r)])
V, F, _ = aneis(R0, len(R0[0]))
obj("Cabeca", V, F, lambda c, q: (min(.99, max(.01, .5 + c.x / .34)) if q.y < -.02 else .02, min(.99, max(.01, (c.z - QX) / .34)) if q.y < -.02 else .98), "rosto", "cabeca")
if NZ > .2:   # nariz: ponte que sai da testa, ponta e asas
    e = NZ * (.92 if MOCA else 1.12); nz = QX + (.128 if MOCA else .112); obj("Nariz", [(0, -.131, nz + .050 * min(1.2, e)), (0, -.137 - .010 * e, nz + .022 * e), (0, -.138 - .024 * e, nz + .002), (0, -.138, nz - .011 * e), (-.0085 * e, -.134, nz + .018 * e), (.0085 * e, -.134, nz + .018 * e), (-.0125 * e, -.136, nz - .004 * e), (.0125 * e, -.136, nz - .004 * e)], [(0, 4, 1), (0, 1, 5), (1, 4, 6, 2), (1, 2, 7, 5), (2, 6, 3), (2, 3, 7)], [(.3, .3)] * 8, "pele", "cabeca", True)
# lábio: pequena dobra que só aparece de lado
if "barba" not in MAIS and NZ > .2: zl = QX + (.082 if MOCA else .072) - RT["boca"][1] * .0035; V, F, U = aneis([[(x * q, y, zl + z_) for x, z_ in ((-1, 0), (0, .006), (1, 0), (0, -.005))] for y, q in ((-.134, .016), (-.1425, .009))], 4); obj("Labio", V, F, U, "pele", "cabeca", True) if 0 else None
for s in (1, -1):
    V, F, U = tubo([(s * .168, .015, QX + .165, .012, .022), (s * .176, .018, QX + .145, .018, .03), (s * .170, .012, QX + .105, .010, .016)], 6); obj("Orelha", V, F, U, "pele", "cabeca")
V, F, U = tubo([(0, .012, QX + .05, .046, .044), (0, .012, QX - .13, .05, .048)], 10, 2.1); obj("Pescoco", V, F, U, "pele", "pescoco", True)

# ---------- cabelo: camadas de mechas grossas, cada uma inclinada para dar relevo ----------
def S(az, el, r):  # az 0 = frente (-Y), positivo = +X
    x, y = se(az - math.pi / 2, 2.4); ce = math.cos(el)
    return Vector((x * .172 * ce * r, y * (.160 if y > 0 else .150) * ce * r, ZC + .166 * math.sin(el) * r))
HV, HF, HU = [], [], []; R = random.uniform
def fita(P, larg, esp, col=None, pico=.35, tomba=None):
    if "mechabranca" in MAIS and isinstance(col, int) and col > 5: col -= 3   # colunas 6 e 7 são só das mechas brancas
    col = int(col) if col is not None else random.randrange(6) if "mechabranca" in MAIS else None
    """mecha facetada: 4 lados, quina alta, larga no meio e pontuda no fim; tomba = giro em volta do próprio eixo (telha)"""
    n = len(P) - 1; b = len(HV); u0 = (random.randrange(8) if col is None else col) / 8 + .008; q = R(-.45, .45); tb = R(-.30, .30) if tomba is None else tomba
    larg *= 1.22; esp *= .85
    if CHAPEU: P = [Vector((p.x, p.y, min(p.z, QX + .33 - .6 * max(0, math.hypot(p.x, p.y) - .15)))) if p.z > QX + .24 else p for p in P]; P = [Vector((p.x * min(1, .185 / max(.01, abs(p.x))), p.y * min(1, .172 / max(.01, abs(p.y))), p.z)) if p.z > QX + .24 else p for p in P]
    for i, p in enumerate(P):
        t = i / n; V1 = .995 - t * .98
        if i == n: HV.append(p); HU.append((u0 + .055, V1)); break
        d = (P[i + 1] - P[max(0, i - 1)]).normalized(); fora = Vector((p.x, p.y, max(0, p.z - ZC))).normalized(); lado = d.cross(fora).normalized(); fora = lado.cross(d).normalized()
        lado, fora = lado * math.cos(tb) + fora * math.sin(tb), fora * math.cos(tb) - lado * math.sin(tb)
        w = larg * (.5 + .5 * math.sin(min(1, t / pico) * math.pi / 2)) * (1 if t < pico else 1 - ((t - pico) / (1 - pico)) ** 1.7 * .92); e = esp * (.6 + .4 * math.sin(min(1, t / .3) * math.pi / 2)) * (1 - .55 * t)
        for o, u in ((p - lado * w, 0), (p + fora * e + lado * w * q, .055), (p + lado * w, .109), (p - fora * e * .5, .055)): HV.append(o); HU.append((u0 + u, V1))
    for i in range(n - 1):
        for k in range(4): HF.append((b + i * 4 + k, b + i * 4 + (k + 1) % 4, b + i * 4 + 4 + (k + 1) % 4, b + i * 4 + 4 + k))
    for k in range(4): HF.append((b + (n - 1) * 4 + k, b + (n - 1) * 4 + (k + 1) % 4, b + n * 4))
    HF.append((b, b + 1, b + 2, b + 3))
ESP = 1; VOL = 1.0   # ESP -1 espelha o penteado
def mecha(az0, az1, el0, el1, larg, r0=1.05, r1=1.12, abre=0.0, n=6, esp=.030, col=None, tomba=None):
    if CHAPEU and r0 >= 1.19: return   # sob o gorro só a camada de baixo
    P = []; m8 = math.radians(-8); az0 *= ESP; az1 *= ESP; r0 = 1 + (r0 - 1) * VOL; r1 = 1 + (r1 - 1) * VOL
    for i in range(n + 1):
        t = i / n; el = math.radians(el0 + (el1 - el0) * t); az = math.radians(az0 + (az1 - az0) * t ** .8)
        p = S(az, max(el, m8), r0 + (r1 - r0) * math.sin(t * math.pi * .8) + abre * t ** 3)
        if el < m8: p.z -= .17 * (m8 - el)
        P.append(p)
    fita(P, larg, esp, col, tomba=tomba)
def longa(az, alvo, larg, r=1.10, el0=82, col=None, bojo=.03, onda=.012, esp=.034):
    """mecha comprida: sai do topo, abre no lado do rosto (bojo), ondula e termina com a ponta para fora"""
    P = [S(math.radians(az), math.radians(e), r + (.05 if e < 60 else 0)) for e in (el0, 60, 34, 8)]; a, f = P[-1], Vector(alvo); rad = Vector((math.sin(math.radians(az)), -math.cos(math.radians(az)), 0)); lat = Vector((-rad.y, rad.x, 0)); fase = R(0, 6)
    for t in ((.2, .4, .6, .8, 1) if onda < .04 else [k / 11 for k in range(1, 12)]):
        k = t * t * (3 - 2 * t); P.append(Vector((a.x + (f.x - a.x) * k, a.y + (f.y - a.y) * k, a.z + (f.z - a.z) * t)) + rad * (bojo * math.sin(t * math.pi * .9) + .025 * t ** 4) + lat * onda * math.sin(fase + t * (5 if onda < .04 else 15)))
    fita(P, larg, esp, col, .3, R(-.35, .35))
EST = FICHA["estilo"] if FICHA else "garoto" if not MOCA else "garota"; c5 = lambda *a: random.choice(a)
def topo(alt=1.0, ate=-6, risca=0):   # tábuas largas que saem da risca e cobrem o cocuruto
    for az, c in ((62, 3), (-62, 4), (96, 2), (-96, 3), (134, 5), (-134, 2), (180, 4)): mecha(risca, az, 90, ate - R(0, 6), .074, 1.18, 1.18 + .10 * alt, .02, col=c, esp=.042)
    for az, c in ((80, 5), (-80, 5), (116, 3), (-116, 4), (155, 3), (-155, 5)): mecha(risca, az, 94, ate + 18, .050, 1.27, 1.27 + .10 * alt, .04, col=c, esp=.032)
def franja_lado(baixo=0):   # uma tábua grande jogada de lado + mechas menores, como no reel
    for m, c in (((32, -86, 84, -34 + baixo, .056), 1), ((32, -66, 84, -10 + baixo, .066), 3), ((32, -42, 84, 6, .070), 4), ((32, -14, 82, 14, .060), 2), ((36, 62, 80, -26 + baixo, .058), 3), ((36, 44, 80, 10, .046), 5)): mecha(*m, 1.10, 1.21, .05, col=c)
    mecha(30, -54, 88, 10, .050, 1.22, 1.31, .06, col=5); mecha(34, 70, 84, 6, .044, 1.22, 1.30, .05, col=4)
def franja_reta(z=12):
    for k, az in enumerate(range(-66, 67, 22)): mecha(az * .35, az, 84, z - (26 if abs(az) > 60 else 8 if abs(az) > 40 else 0) + R(-3, 3), .050, 1.11, 1.20, .02, col=1 + (k * 2) % 5)
    for k, az in enumerate((-46, -14, 18, 50)): mecha(az * .35, az, 86, z + 10, .040, 1.21, 1.29, .03, col=(5, 3, 4, 5)[k])
def base(el, larg=.080, abre=.02, r=1.06, passo=26, de=70):   # volta toda, menos o rosto
    for k, az in enumerate(range(-180, 180, passo)):
        if abs(az) >= de: mecha(az, az + R(-6, 6), 74, el - R(0, 8), larg, r, r + .09, abre, col=k % 2 if r < 1.1 else c5(2, 3, 4), esp=.036)
if EST == "armado":   # muito volume, repartido no meio, pontas retas no queixo
    VOL = 1.75; base(-78, .090, .02, 1.08, 24, 62); base(-66, .080, .08, 1.20, 26, 60); base(-48, .066, .12, 1.30, 32, 70)
    for s in (1, -1): mecha(s * 44, s * 60, 74, -74, .056, 1.08, 1.18, .02, col=2); mecha(s * 54, s * 72, 76, -62, .062, 1.18, 1.30, .06, col=4)
    for m, c in (((4, -58, 86, -18, .060), 3), ((4, -40, 86, 2, .054), 2), ((2, -22, 84, 12, .040), 4), ((-4, 58, 86, -18, .060), 4), ((-4, 40, 86, 2, .054), 3), ((-2, 20, 84, 14, .040), 5)): mecha(*m, 1.10, 1.20, .08, col=c)
    topo(1.6, -10); baixo = .02
elif EST == "nenhum": VOL = 1
elif EST == "lateral":   # curto dos lados, franja comprida por cima de um olho
    base(-46, .070, .03); base(-30, .058, .06, 1.15, 30, 76)
    for s in (1, -1): mecha(s * 58, s * 76, 70, -34, .054, 1.08, 1.16, .04, col=2)
    ESP = 1; franja_lado(); mecha(30, -50, 86, -24, .046, 1.16, 1.27, .06, col=5); topo(1.2, 0, 20); baixo = .07
elif EST == "chanel":
    VOL = 1.22 if QUEM == "raven" else 1.14 if QUEM in ("nina", "iris") else 1.0
    base(-74, .086, -.03); base(-62, .066, .02, 1.17, 30, 66)
    for s in (1, -1): mecha(s * 50, s * 66, 72, -72, .056, 1.10, 1.20, -.04, col=2); mecha(s * 60, s * 78, 74, -60, .060, 1.19, 1.29, -.02, col=3)
    (franja_lado if QUEM == "ambar" or "franja_lado" in MAIS else franja_reta)(); topo(1.0, -14); baixo = .03
elif EST in ("comprido", "ondas", "duascores"):
    od = .05 if EST == "ondas" else .014; fim = .90 if EST != "duascores" else 1.02
    if EST == "duascores":   # capa preta cheia por cima, loiro grosso e ondulado por baixo
        VOL = 1.25; base(-60, .088, .05); base(-50, .074, .10, 1.17, 28, 68); base(-28, .058, .14, 1.28, 32, 74)
        for az, x, c in ((168, .05, 7), (-168, -.05, 6), (136, .13, 7), (-136, -.13, 6), (112, .19, 6), (-112, -.19, 7)): longa(az, (x, .185 - abs(x) * .10, .92 + R(-.05, .05)), .064, 1.19, col=c, bojo=.05, onda=.026)
        for s in (1, -1): longa(s * 72, (s * .150, -.135, 1.04), .050, 1.16, col=7, bojo=.04, onda=.026); longa(s * 100, (s * .225, -.04, .96), .058, 1.24, col=6, bojo=.07, onda=.026)
    for az, x, c in ((180, 0, 0), (150, .07, 1), (-150, -.07, 0), (122, .135, 1), (-122, -.135, 0), (100, .175, 0), (-100, -.175, 1)): longa(az, (x, .150 - abs(x) * .10, fim + R(-.03, .05)), .072, 1.09, col=c if EST != "duascores" else 6 + c, onda=od)
    if EST != "duascores":
        for az, x, c in ((166, .04, 3), (-166, -.04, 2), (134, .12, 3), (-134, -.12, 4), (108, .185, 2), (-108, -.185, 3)): longa(az, (x, .190 - abs(x) * .12, fim + .02 + R(-.05, .05)), .058, 1.20, col=c, bojo=.05, onda=od)
    for s in (1, -1):
        k = 6 if EST == "duascores" else 3; longa(s * 80, (s * .165, -.118, 1.12 if EST == "duascores" else 1.02), .046, 1.13, col=k, bojo=.035, onda=od); longa(s * 92, (s * .20, -.08, 1.08 if EST == "duascores" else .98), .050, 1.19, col=k - (k == 3), bojo=.05, onda=od)
        if EST != "duascores": longa(s * 72, (s * .13, -.140, 1.14), .034, 1.20, col=5, bojo=.03, onda=od)
        else: mecha(s * 58, s * 74, 72, -44, .060, 1.12, 1.24, .03, col=2)
    if QUEM == "selene": franja_reta(-4); [mecha(az * .3, az, 86, -2 + abs(az) * -.25, .040, 1.15, 1.24, .02, col=c5(2, 3, 4)) for az in (-34, -12, 10, 32)]
    elif EST == "ondas": franja_lado(-14)
    elif QUEM in ("violeta", "nix") or "franja_reta" in MAIS: franja_reta(6)
    else: franja_lado()
    topo(1.0, -14); baixo = .02
elif EST == "lobo":   # repartido no meio, testa de fora, pontas viradas para fora na nuca
    VOL = 1.15; base(-70, .066, .10); base(-54, .060, .20, 1.16, 24, 66); base(-34, .050, .24, 1.26, 30, 74)
    for s in (1, -1):
        for m, c in (((5, 74, 90, -58, .050), 3), ((5, 60, 88, -26, .044), 4), ((6, 88, 90, -34, .056), 2), ((6, 40, 88, 4, .042), 5), ((6, 24, 88, 20, .032), 4)): mecha(s * m[0], s * m[1], *m[2:], 1.12, 1.27, .16, col=c)
    for az, x, y, z in ((172, .05, .235, 1.27), (-172, -.05, .235, 1.25), (142, .16, .20, 1.29), (-142, -.16, .20, 1.27), (116, .235, .10, 1.32), (-116, -.235, .10, 1.30), (98, .245, .02, 1.36), (-98, -.245, .02, 1.35)): longa(az, (x, y, z), .046, 1.15, col=c5(1, 2, 3), bojo=-.012, onda=.012)
    for s in (1, -1): longa(s * 78, (s * .225, -.085, 1.385), .034, 1.17, col=4, bojo=.0, onda=.010)
    for s in (1, -1): mecha(s * 5, s * 50, 88, -12, .044, 1.14, 1.24, .08, col=3); mecha(s * 6, s * 30, 88, 12, .036, 1.16, 1.26, .07, col=4)
    for s in (1, -1):   # mechas finas que cobrem a testa e abrem em volta dos olhos
        for m, c in (((2, 13, 88, 10, .030), 2), ((3, 25, 88, 2, .032), 3), ((4, 38, 88, -8, .034), 4), ((5, 52, 88, -24, .038), 3)): mecha(s * m[0] + 3, s * m[1] + 3, *m[2:], 1.10, 1.21 + .02 * (c % 2), .05, col=c)
    topo(1.3, -10, 0); baixo = .02
elif EST == "meiocoque":   # metade presa num coque bagunçado, resto solto até o ombro
    for az, x, c in ((180, 0, 0), (150, .07, 1), (-150, -.07, 0), (124, .13, 1), (-124, -.13, 0), (102, .165, 2), (-102, -.165, 1)): longa(az, (x, .165 - abs(x) * .15, 1.20 + R(-.03, .03)), .066, 1.09, col=c, bojo=.045, onda=.024)
    for az, x, c in ((166, .05, 3), (-166, -.05, 2), (136, .13, 3), (-136, -.13, 4), (110, .19, 2), (-110, -.19, 3)): longa(az, (x, .195 - abs(x) * .2, 1.23 + R(-.03, .03)), .046, 1.17, col=c, bojo=.06, onda=.024)
    for s in (1, -1): longa(s * 70, (s * .172, -.110, 1.25), .024, 1.14, col=3, bojo=.03, onda=.02); longa(s * 88, (s * .20, -.05, 1.23), .040, 1.14, col=2, bojo=.04, onda=.02)
    for s in (1, -1): mecha(s * 58, s * 80, 80, -58, .050, 1.09, 1.18, .03, col=2)
    for s, z in ((1, 1.33), (-1, 1.37)): longa(s * 34, (s * .128, -.172, z), .013, 1.12, 40, col=4, bojo=.012, onda=.012)   # fios soltos no rosto
    for s in (1, -1): mecha(s * 4, s * 58, 88, -30, .046, 1.13, 1.23, .05, col=3); mecha(s * 5, s * 42, 88, 0, .044, 1.15, 1.25, .05, col=4); mecha(s * 6, s * 26, 88, 16, .034, 1.17, 1.27, .05, col=2)   # franja repartida cobre a testa
    for s in (1, -1):   # mechas finas que cobrem a testa e abrem em volta dos olhos
        for m, c in (((2, 13, 88, 10, .030), 2), ((3, 25, 88, 2, .032), 3), ((4, 38, 88, -8, .034), 4), ((5, 52, 88, -24, .038), 3)): mecha(s * m[0] + 3, s * m[1] + 3, *m[2:], 1.10, 1.21 + .02 * (c % 2), .05, col=c)
    for k, az in enumerate((-78, -56, -34, -12, 12, 34, 56, 78)): mecha(az, az * 1.7, 34 if abs(az) < 60 else 14, 84, .048, 1.10, 1.17, .0, col=1 + k % 5)
    for az in (180, 140, -140, 108, -108): mecha(az, az, 16, 86, .060, 1.12, 1.18, 0, col=c5(1, 2, 3))
    for k in range(9):
        a = k * 2.4; h = .315 + .010 * k; d = Vector((math.cos(a), math.sin(a), 0)); c = Vector((0, .07, QX + h + .02)); rr = .082 - .004 * k; lt = Vector((-d.y, d.x, 0)); fita([c + d * rr * .35, c + d * rr + Vector((0, 0, .045)), c + (d * .7 + lt * .8) * rr + Vector((0, 0, .065)), c + lt * rr + Vector((0, 0, .045)), c + (lt * .9 - d * .5) * rr + Vector((0, 0, .015))], .034, .034, 1 + k % 5)
    for dx, dz in ((.10, .10), (-.09, .13), (.03, .16)): fita([Vector((dx * .3, .07, QX + .40)), Vector((dx, .08, QX + .37 + dz)), Vector((dx * 1.5, .10, QX + .33 + dz))], .012, .012, 4)
    baixo = .03
elif EST == "maria":   # duas marias altas e bagunçadas, franja de lado
    base(-46, .074, -.01); base(-30, .058, .04, 1.15, 30, 74)
    for s in (1, -1):
        mecha(s * 54, s * 68, 72, -70, .034, 1.10, 1.18, .02, col=2); mecha(s * 66, s * 82, 74, -36, .054, 1.17, 1.26, .04, col=3)
        for k, (dx, y, z, l) in enumerate(((.05, .0, -.13, .046), (.10, .03, -.08, .042), (.02, .05, -.11, .044), (.085, -.04, -.04, .034), (.13, .0, .02, .028))): fita([Vector((s * .165, .03, QX + .225)), Vector((s * (.215 + dx * .5), .03 + y * .5, QX + .245)), Vector((s * (.235 + dx), .03 + y, QX + .16)), Vector((s * (.225 + dx), .03 + y, QX + .03)), Vector((s * (.200 + dx * 1.2), .02 + y, QX + z))], l, .038, 1 + k)
        fita([Vector((s * .18, .03, QX + .23)), Vector((s * .23, .02, QX + .31)), Vector((s * .29, .0, QX + .33))], .020, .018, 4)
    franja_lado(-8); topo(1.1, -4); baixo = .06
elif EST == "coque":
    base(-46, .076, -.01); base(-30, .060, .05, 1.16, 30, 74)
    for s in (1, -1): mecha(s * 56, s * 70, 72, -56, .044, 1.10, 1.20, .04, col=2); mecha(s * 66, s * 82, 74, -40, .054, 1.18, 1.27, .05, col=3)
    franja_reta(10); topo(.8, -4)
    for k in range(9):   # coque alto e bagunçado
        a = k * 2.4; h = .30 + .017 * k; d = Vector((math.cos(a), math.sin(a), 0)); c = Vector((0, .03, QX + h + .02)); r = .115 - .006 * k; lt = Vector((-d.y, d.x, 0)); fita([c + d * r * .35, c + d * r + Vector((0, 0, .06)), c + (d * .7 + lt * .8) * r + Vector((0, 0, .085)), c + (lt * 1.0 - d * .1) * r + Vector((0, 0, .06)), c + (lt * .9 - d * .5) * r + Vector((0, 0, .02))], .046, .044, 1 + k % 5)
    baixo = .06
elif EST == "medio":   # comprido até o queixo, repartido e solto
    ESP = -1 if QUEM in ("noah", "leo") else 1; base(-58, .074, .05); base(-44, .060, .10, 1.17, 28, 72); mecha(180, 180, 74, -66, .092, 1.07, 1.16, .03, col=1); mecha(168, 166, 74, -60, .070, 1.10, 1.18, .04, col=2)
    for s in (1, -1): mecha(s * 52, s * 72, 72, -50, .048, 1.10, 1.21, .04, col=2); mecha(s * 62, s * 84, 76, -38, .056, 1.19, 1.30, .08, col=4)
    for m, c in (((14, -70, 86, -22, .058), 3), ((14, -50, 86, 0, .056), 2), ((14, -26, 86, -3, .040), 4), ((18, 66, 84, -20, .056), 4), ((18, 46, 84, 4, .050), 3), ((16, 20, 84, 2, .034), 5), ((14, -4, 84, 10, .036), 5)): mecha(*m, 1.12, 1.25, .08, col=c)
    topo(1.5, -6, 14 * ESP); baixo = .05
    for m in ((10, -110, 92, 24, .034), (20, 120, 90, 22, .034), (10, 170, 98, 26, .036)): mecha(*m, 1.36, 1.48, .26, 5, .018, col=5)
elif not MOCA or EST == "fofo":
    if FICHA: ESP = -1 if QUEM in ("caio", "davi", "igor") else 1; random.seed(QUEM); VOL = 1.12
    for az in range(-180, 180, 30):   # 1) base escura: nuca
        if abs(az) > 75: mecha(az, az + R(-10, 10), 74, (-54 if abs(az) > 110 else -36) - R(0, 12), .078, 1.05, 1.12, .06, col=random.choice((0, 1)))
    for s in (1, -1):   # têmporas, na frente da orelha
        mecha(s * 60, s * 76, 66, -36, .060, 1.06, 1.13, .04, col=1); mecha(s * 78, s * 94, 66, -30, .066, 1.08, 1.17, .10, col=2); mecha(s * 118, s * 130, 66, -58, .070, 1.06, 1.14, .08, col=1)
    for az in range(-170, 190, 40):   # 2) meio: pontas abertas para trás e para os lados
        if abs(az) > 80: mecha(az + R(-8, 8), az + R(-18, 18), 80, -26 - R(0, 14), .064, 1.14, 1.24, .20, col=random.choice((2, 3)), esp=.034)
    # 3) franja: sai da risca (lado direito da tela) e varre para o outro lado, em dois níveis
    for m, c in (((34, -82, 80, -38, .062), 2), ((40, 78, 72, -38, .058), 1), ((34, -62, 80, -8, .062), 3), ((34, -38, 78, 6, .062), 5), ((34, 62, 74, -10, .054), 3), ((34, -14, 77, 0, .056), 2), ((36, 2, 76, -20, .048), 4), ((36, 40, 74, 10, .050), 6)):
        mecha(*m, 1.09, 1.20, .09, col=c)
    for m, c in (((30, -72, 86, 4, .046), 6), ((32, -26, 82, 16, .040), 7), ((38, 54, 78, 12, .040), 5)): mecha(*m, 1.20, 1.31, .10, col=c, esp=.030)
    # 4) topo: mechas grandes que nascem na risca e passam por cima, com altura
    for m, c in (((40, 120, 70, 0, .074), 4), ((60, 165, 82, -2, .078), 2), ((20, -165, 100, -4, .080), 3), ((30, -125, 92, 0, .078), 5), ((32, -92, 86, 4, .070), 6), ((38, 86, 74, 8, .060), 6)):
        mecha(*m, 1.20, 1.32, .17, col=c, esp=.040)
    for m, c in (((36, -110, 88, 30, .050), 7), ((50, 150, 82, 34, .052), 5), ((24, -150, 98, 26, .054), 6), ((42, 104, 76, 28, .046), 7)): mecha(*m, 1.30, 1.42, .20, col=c, esp=.034)
    for m in ((30, -100, 88, 34, .036), (40, 100, 76, 32, .034), (60, 170, 86, 34, .036), (10, -140, 98, 40, .034), (20, -60, 88, 46, .028), (30, 60, 84, 48, .026)): mecha(*m, 1.36, 1.50, .34, 5, .018, col=5)   # 5) fios soltos
    baixo = .075
    if EST == "fofo":   # tufos gordos por cima
        for k in range(22): az = -180 + k * 16.4; fim = az + R(15, 30); e = R(-16, 44) if abs(fim) > 85 else R(44, 58); mecha(az, fim, e + 34, e - 26, .050, 1.24, 1.42, .06, 5, .036, col=c5(2, 3, 4, 5))
else:
    for az, x, c in ((180, 0, 0), (152, .065, 1), (-152, -.065, 0), (126, .125, 1), (-126, -.125, 1), (104, .165, 0), (-104, -.165, 1)): longa(az, (x, .155 - abs(x) * .10, 1.02 + R(-.03, .03)), .068, 1.09, col=c)   # base escura
    for az, x, c in ((166, .036, 3), (-166, -.036, 2), (138, .10, 3), (-138, -.10, 4), (112, .165, 2), (-112, -.165, 3)): longa(az, (x, .190 - abs(x) * .12, .95 + R(-.05, .05)), .054, 1.19, col=c, bojo=.05)
    for az, x, c in ((180, .01, 5), (150, .075, 6), (-150, -.075, 5), (122, .15, 4), (-122, -.15, 6)): longa(az, (x, .215 - abs(x) * .12, 1.04 + R(-.06, .06)), .034, 1.28, col=c, bojo=.05, onda=.02)
    for s in (1, -1):   # frente: três mechas em alturas diferentes por cima do peito
        longa(s * 84, (s * .165, -.115, 1.08), .046, 1.14, col=1, bojo=.035); longa(s * 74, (s * .135, -.142, 1.15), .032, 1.21, col=4 + s, bojo=.03)
        longa(s * 94, (s * .195, -.085, .99), .036, 1.22, col=3, bojo=.055, onda=.02); longa(s * 98, (s * .205, -.045, 1.27), .048, 1.13, col=0)
    franja_lado(); topo(1.0, -12)
    baixo = .02
if QUEM == "jade":   # mechas verde-água: uma comprida na frente e uma na lateral
    for m in ((30, -58, 84, -66, .030), (32, -48, 84, -34, .020), (40, 74, 82, -30, .026), (36, 58, 80, 4, .018)): mecha(*m, 1.20, 1.30, .02, col=7, esp=.030)
if "mechabranca" in MAIS:   # tufos brancos por baixo, na frente e atrás da orelha
    for s in (1, -1):
        for m in ((58, 62, 34, -44, .022), (74, 80, 30, -52, .020)): mecha(s * m[0], s * m[1], *m[2:], 1.24, 1.27, .02, col=6.0)
if "rabo" in MAIS:   # rabo baixo com mechas soltas
    for k, (dx, z, l) in enumerate(((0, -.10, .060), (.07, -.04, .050), (-.07, -.05, .050), (.03, .02, .044), (-.03, -.01, .044))): fita([Vector((dx * .2, .20, QX + .27)), Vector((dx * .7, .31, QX + .285 - k * .008)), Vector((dx * 1.3, .375, QX + .20)), Vector((dx * 1.7, .365, QX + .08)), Vector((dx * 1.4, .40, QX + z))], l, .050, 1 + k)
if "barba" in MAIS:
    for k, az in enumerate(range(-84, 85, 12)): mecha(az, az * .72, -52 if abs(az) < 34 else -14 if abs(az) > 60 else -36, -98 + abs(az) * .25, .030, 1.06, 1.12, .0, 4, .024, col=k % 3)
    for s in (1, -1): fita([Vector((s * .004, -.146, QX + .098)), Vector((s * .032, -.148, QX + .094)), Vector((s * .060, -.140, QX + .066))], .012, .012, 1, tomba=0)
if "antena" in MAIS:
    for az, l in ((30, .17), (-70, .12), (110, .13)): a_ = math.radians(az); t0 = Vector((0, .01, QX + .37)); fora = Vector((math.sin(a_), -math.cos(a_), 0)); fita([t0, t0 + fora * l * .3 + Vector((0, 0, l * .6)), t0 + fora * l * .8 + Vector((0, 0, l * .75)), t0 + fora * l * 1.25 + Vector((0, 0, l * .45))], .016, .016, 4)
if "marias" in MAIS:   # duas marias-chiquinhas baixas por cima do cabelo solto
    for s in (1, -1):
        for k, (dx, zf, l) in enumerate(((0, .74, .050), (.05, .82, .042), (-.03, .84, .040))): fita([Vector((s * .185, -.02, QX + .04)), Vector((s * (.215 + dx * .5), -.05, QX - .03)), Vector((s * (.275 + dx), -.06, QX - .20)), Vector((s * (.285 + dx), -.05, QX - .38)), Vector((s * (.235 + dx), -.05, zf))], l, .040, 3 + k)
def pcab(i, c):
    k = min(1, max(0, (QX + .10 - c.z) / .22)) if MOCA else 0
    return {"cabeca": 1 - k, "cab_c" if c.y > .06 else "cab.L" if c.x > 0 else "cab.R": k} if k else {"cabeca": 1}
if CHAPEU:   # nenhum vértice do cabelo passa do lado de dentro do chapéu (altura acima do queixo, largura, frente, trás)
    PF = ((.19, .212, .192, .200), (.29, .212, .192, .200), (.36, .165, .147, .155), (.415, .085, .075, .08), (.43, .01, .01, .01)) if EXT == "inverno" else ((.22, .198, .180, .188), (.30, .192, .176, .184), (.37, .180, .165, .170), (.395, .10, .09, .09), (.405, .01, .01, .01))
    for i, v in enumerate(HV):
        h = min(v.z - QX, PF[-1][0])
        if h < PF[0][0]: continue
        for A, B in zip(PF, PF[1:]):
            if A[0] <= h <= B[0]: k = (h - A[0]) / (B[0] - A[0]); w, f, b = (A[j] + (B[j] - A[j]) * k for j in (1, 2, 3)); break
        y = v.y - .012; e = math.hypot(v.x / w, y / (b if y > 0 else f)); q = 1 / max(1, e); HV[i] = Vector((v.x * q, .012 + y * q, QX + h))
if "mascararaposa" in MAIS: HV = [Vector((v.x, max(v.y, -.128), v.z)) if v.z < QX + .31 and abs(v.x) < .19 else v for v in HV]
if HV: obj("Cabelo", HV, HF, HU, CABELO, pcab)
if EST != "nenhum": V, F, U = aneis([anel(QX + z, w, f, b, 14, 2.5) for z, w, f, b in ((baixo, .150, .0, .110), (.13, .166, .0, .140), (.21, .168, .10, .152), (.275, .150, .128, .142), (.32, .098, .085, .097), (.342, .04, .035, .04))], 14); obj("Couro", V, F, [(.03, .4)] * len(V), CABELO, "cabeca")

# ---------- tronco: ombro inclinado que emenda na manga ----------
TR = [(1.345, .060 / K, .055, .062), (1.325, .092 / K, .070, .078), (1.295, .150, .086, .092), (1.255, .186, .100, .104), (1.19, .194, .114, .112), (1.08, .186, .124, .114), (.95, .186, .128, .118)]
TR += {"barra": [(.855, .192, .130, .120), (.825, .178, .118, .110), (.765, .174, .114, .106)], "reto": [(.855, .186, .126, .118), (.80, .192, .128, .122), (.735, .200, .132, .128)], "solta": [(.855, .188, .126, .118), (.80, .190, .126, .118), (.765, .192, .128, .120)], "camisao": [(.855, .200, .138, .130), (.76, .216, .150, .142), (.715, .220, .154, .146)], "longo": [(.855, .196, .130, .124), (.76, .206, .138, .134), (.62, .226, .154, .150)], "tubinho": [(.855, .164, .112, .108), (.76, .186, .126, .122), (.66, .190, .132, .128), (.585, .186, .130, .126)], "justo": [(.875, .160, .112, .106), (.80, .172, .118, .116), (.755, .162, .106, .108)]}[CORTE]
if CORTE in ("justo", "tubinho"): TR = [(z, w - (.012 if z == .95 else .004 if z == 1.08 else 0), f, b) for z, w, f, b in TR]   # cintura fina, sem degrau até o quadril
TR = [(z, w * (K if z > .9 else (K + KL) / 2), f * (.90 if MOCA else .96), b * (.90 if MOCA else .96)) for z, w, f, b in TR]; ZB = TR[-1][0]
V, F, U = aneis([anel(z, w, f, b, 16, 2.4) for z, w, f, b in TR], 16)
def ptronco(i, c):
    k = min(1, max(0, (c.z - .84) / .18))
    if CORTE in ("longo", "tubinho") and c.z < .80: q = .45 + .55 * max(0, (c.z - .62) / .18); d = min(1, max(0, .5 + c.x / .14)); return {"quadril": q, "coxa.L": (1 - q) * d, "coxa.R": (1 - q) * (1 - d)}
    return {"peito": k, "quadril": 1 - k}
obj("Tronco", V, F, lambda c, q: (max(.005, min(.995, .5 + c.x / (.42 * K))) / 2 + (0 if q.y < .02 else .5), max(.002, min(.998, (c.z - ZB) / (1.345 - ZB)))), TRO, ptronco)
def frente(z, x=0):  # y da frente do tronco
    for (a, wa, fa, _), (b, wb, fb, _) in zip(TR, TR[1:]):
        if b <= z <= a: k = (z - b) / (a - b); w, f = wb + (wa - wb) * k, fb + (fa - fb) * k; return -f * max(0, 1 - min(1, abs(x) / w) ** 2.4) ** (1 / 2.4)
def aba(P, m, esp=.012, nome="Lapela"):   # chapa fina: P = contorno (lista de quads em tiras: [esq, dir] por altura)
    n = len(P); V = [q for par in P for q in par]; V += [(x, y + esp, z) for x, y, z in V]; o = n * 2; F = []
    for i in range(n - 1):
        a = i * 2; F += [(a, a + 1, a + 3, a + 2), (o + a, o + a + 2, o + a + 3, o + a + 1), (a, a + 2, o + a + 2, o + a), (a + 1, o + a + 1, o + a + 3, a + 3)]
    F += [(0, o, o + 1, 1), (o - 2, o - 1, 2 * o - 1, 2 * o - 2)]; obj(nome, V, F, PL, m, "peito")
for s, L in ((1, ".L"), (-1, ".R")):
    curta = EXT in ("jardineira", "camiseta", "vestido") or "curta" in MAIS
    P = [(.128, 0, 1.300, .040, .060), (.168, 0, 1.274, .058, .074), (.198, .004, 1.21, .082, .088), (.214, .008, 1.13, .082, .086), (.218, .010, 1.095, .056, .060)] if curta else \
        [(.128, 0, 1.300, .040, .060), (.168, 0, 1.272, .060, .074), (.198, .004, 1.20, .066, .074), (.218, .010, 1.12, .060, .068), (.231, .012, 1.055, .058, .064), (.234, .010, 1.02, .057, .063), (.246, .0, .94, .062, .068)] + \
        ([(.258, -.020, .865, .068, .074), (.263, -.027, .83, .052, .056)] if CORTE == "barra" else [(.258, -.020, .865, .060, .066), (.264, -.029, .795, .058, .064)])
    if EXT == "camiseta": P = [(.128, 0, 1.300, .040, .060), (.168, 0, 1.274, .058, .074), (.196, .004, 1.21, .068, .078), (.216, .010, 1.10, .064, .072), (.222, .012, 1.065, .066, .074)]
    if "mangao" in MAIS: P = [(.128, 0, 1.300, .042, .062), (.170, 0, 1.274, .064, .080), (.206, .004, 1.20, .086, .094), (.240, .010, 1.08, .100, .108), (.250, .012, 1.035, .100, .108)]
    if "ombro" in MAIS:   # ombro de fora: pele em cima, manga começa mais baixo e vai até a mão
        V, F, U = tubo([(s * a * K, y, z, w * KR, d * KR) for a, y, z, w, d in ((.118, 0, 1.302, .036, .054), (.166, 0, 1.272, .052, .062), (.194, .004, 1.205, .052, .058), (.206, .006, 1.16, .046, .052))], 10, 2.2); obj("Ombro" + L, V, F, U, "pele", lambda i, c, L=L: {"peito": .5, "braco" + L: .5} if i < 10 else {"braco" + L: 1}, True)
        P = [(.190, .004, 1.222, .070, .078), (.196, .004, 1.195, .076, .084)] + P[3:]
    P = [(s * x * K, y, z, rx * KR, ry * KR) for x, y, z, rx, ry in P]; V, F, U = tubo(P, 10, 2.2)
    def pb(i, c, L=L):
        r = i // 10
        if r == 0: return {"peito": .5, "braco" + L: .5}
        k = min(1, max(0, (1.085 - c.z) / .09)); return {"braco" + L: 1 - k, "antebraco" + L: k}
    if not BL: obj("Manga" + L, V, F, [(j / 10 * 1.5, V[i * 10][2] / .42) for i in range(len(P)) for j in range(10)] if MAN == "cardiga" else PL, MAN, pb)
    x = s * .264 * K; e = KR
    if curta: V, F, U = tubo([(s * a * K, y, z, w, d) for a, y, z, w, d in (((.118, 0, 1.302, .036, .054), (.166, 0, 1.272, .050, .060), (.194, .004, 1.205, .046, .052)) if BL and (not BL["manga"] or MANGAS_[BL["manga"]][0][0] < 1.25) else ()) + ((.206, .008, 1.17, .036, .038), (.229, .012, 1.065, .032, .034), (.234, .010, 1.02, .032, .034), (.250, -.010, .92, .030, .032), (.264, -.031, .80, .020, .025))], 10, 2.1); obj("Braco" + L, V, F, U if "listras" not in MAIS else [(j / 10, V[i * 10][2] / .30) for i in range(len(V) // 10) for j in range(10)], "pele" if "listras" not in MAIS else "listras", pb, "listras" not in MAIS)
    elif CORTE == "barra": V, F, U = tubo([(x, -.028, .845, .043 * e, .046 * e), (x, -.031, .795, .040 * e, .043 * e)], 8); obj("Punho" + L, V, F, PL, "branco" if ROUPA == "blusa" else {"couro_v": "pelo_claro", "vinho_c": "vinho", "cardiga": "cardiga", "lilas": "lilas", "denim": "denim", "creme": "creme", "sueter": "sueter", "verde_t": "verde_t", "chumbo": "chumbo"}.get(MAN, "escuro"), "antebraco" + L)
    if "mangalistrada" in MAIS: V, F, _ = tubo([(s * a * K, y, z, w * KR, d * KR) for a, y, z, w, d in ((.206, .008, 1.17, .044, .047), (.229, .012, 1.065, .041, .044), (.234, .010, 1.02, .041, .044), (.250, -.010, .92, .038, .041), (.262, -.028, .815, .031, .036), (.262, -.028, .812, .024, .028))], 10, 2.1); obj("MangaListrada" + L, V, F, [(j / 10, V[i * 10][2] * 3.2) for i in range(6) for j in range(10)], "manga_" + BANDA, pb)
    if EXT == "terno": V, F, U = tubo([(x, -.029, .82, .040, .044), (x, -.032, .780, .038, .042)], 8); obj("PunhoCamisa" + L, V, F, U, "branco", "antebraco" + L)
    LUVA = "escuro" if "luvas" in MAIS else "pele"
    # mão: palma + 4 dedos em 2 juntas + polegar (ossos dedosA/dedosB/polegar)
    m = 1.0 if MOCA else 1.12; V, F, U = tubo([(x, -.031, .815, .018, .022), (x + s * .002, -.034, .785, .018 * m, .031 * m), (x + s * .002, -.038, .755, .017 * m, .037 * m), (x + s * .001, -.040, .730, .014 * m, .036 * m)], 8, 2.8); obj("Mao" + L, V, F, U, LUVA, "mao" + L)
    for k, (dy, l) in enumerate(((-.028, .052), (-.0095, .062), (.009, .058), (.0265, .045))):
        g = .0098 * m; yb = -.040 + dy * m; l *= m; P = [(x, yb, .742, g * 1.05, g), (x - s * .001, yb - .002, .742 - l * .48, g, g * .95), (x - s * .003, yb - .003, .742 - l * .56, g * .97, g * .93), (x - s * .006, yb - .004, .742 - l * 1.02, g * .70, g * .66)]
        V, F, U = tubo(P, 5, 2.1); obj(f"Dedo{k}" + L, V, F, U, "escuro" if "luvacheia" in MAIS else "pele", lambda i, c, L=L: {"dedosA" + L: 1} if i < 10 else {"dedosB" + L: 1})
    V, F, U = tubo([(x - s * .004, -.056, .800, .012 * m, .012 * m), (x - s * .008, -.076, .770, .011 * m, .012 * m), (x - s * .012, -.092, .738, .007, .008)], 6, 2.1); obj("Polegar" + L, V, F, U, "escuro" if "luvacheia" in MAIS else "pele", lambda i, c, L=L: {"mao" + L: 1} if i < 6 else {"polegar" + L: 1})
    if "luvas" in MAIS: V, F, U = tubo([(x, -.026, .845, .034 * e, .038 * e), (x, -.032, .790, .027 * e, .032 * e)], 8); obj("PunhoLuva" + L, V, F, U, "escuro", "antebraco" + L)
    if "ataduras" in MAIS: V, F, U = tubo([(s * a * K, y, z, w * KR, d * KR) for a, y, z, w, d in ((.243, .002, .965, .037, .040), (.249, -.008, .925, .041, .043), (.256, -.018, .880, .037, .040), (.262, -.027, .830, .034, .037))], 10, 2.1); obj("Atadura" + L, V, F, PL, "atadura", "antebraco" + L)
    if "braceletes" in MAIS:
        c0 = Vector((s * .260 * K, -.024, .850)); V, F, U = tubo([(c0.x - s * .004, c0.y + .006, .885, .037, .040), (c0.x + s * .002, c0.y - .004, .825, .033, .037)], 10); obj("Bracelete" + L, V, F, U, "escuro", "antebraco" + L)
        for k in range(6): a = math.tau * k / 6 + .3; d_ = Vector((math.cos(a), math.sin(a), 0)); cone(c0 + d_ * .034, d_, .010, .026, "metal", "antebraco" + L)
    if "manguito" in MAIS:   # manguito amassado + tira vermelha com fivela
        PM = [(s * (.231 + .033 * t) * K, .012 - .043 * t, 1.00 - .185 * t, (.046 + .010 * (k % 2)) * KR, (.050 + .010 * (k % 2)) * KR) for k, t in [(k, k / 8) for k in range(9)]]; V, F, U = tubo(PM, 10, 2.2); obj("Manguito" + L, V, F, PL, "malha", "antebraco" + L)
        for y in (-.030, .038): V, F, U = tubo([(s * (.216 + .006) * K, y, 1.125, .012, .009), (s * .240 * K, y * 1.15, 1.05, .012, .009), (s * .250 * K, y * 1.1, .975, .012, .009)], 4, 4); obj("Tira" + L, V, F, U, "vermelho", pb)   # suspensório fino ligando manga e manguito
        V, F, U = tubo([(s * (.236 * K + .012), -.040, 1.060, .013, .010), (s * (.238 * K + .012), -.041, 1.034, .013, .010)], 4, 4); obj("Fivela" + L, V, F, U, "metal", "braco" + L)
    if "bracadeira" in MAIS:
        V, F, U = tubo([(s * .236 * K, .006, 1.035, .046, .048), (s * .240 * K, .002, .985, .050, .052), (s * .244 * K, -.002, .955, .042, .044)], 8); obj("Cotoveleira" + L, V, F, PL, "placa", pb); V, F, U = tubo([(s * .249 * K, -.010, .930, .046, .048), (s * .258 * K, -.022, .855, .038, .042)], 8, 3); obj("Bracal" + L, V, F, PL, "placa", "antebraco" + L)
    if "celular" in MAIS and s < 0:
        V, F, U = aneis([anel(z, .030, .006, .006, 4, 9, x + .022, -.052) for z in (.785, .665)], 4); obj("Celular", V, F, U, "escuro", "mao" + L); obj("Tela", [(x - .004, -.0595, .672), (x + .048, -.0595, .672), (x + .048, -.0595, .778), (x - .004, -.0595, .778)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], "tela", "mao" + L)
    # ---------- pernas ----------
    def pp(i, c, L=L):
        q = min(1, max(0, (c.z - .70) / .10)); k = min(1, max(0, (.49 - c.z) / .10)); return {"quadril": q, "coxa" + L: (1 - q) * (1 - k), "canela" + L: (1 - q) * k}
    if CAL and CAL != "meia_calca": P = [(.078, 0, .825, .076, .100), (.079, 0, .75, .092, .116), (.080, -.001, .69, .087, .106), (.082, -.004, .60, .072, .084), (.083, -.010, .49, .056, .063), (.083, -.010, .44, .054, .061), (.083, -.006, .39, .054, .060), (.085, .004, .28, .053, .062), (.086, .008, .17, .055, .062), (.086, .006, .125, .062, .070), (.086, .008, .095, .056, .064)]; P = [(s * x * KL, y, z, rx * KR, ry * KR) for x, y, z, rx, ry in P]
    if CAL == "caqui": P = [(x, y, z, rx * (1.12 + .30 * min(1, (.82 - z) / .45)), ry * (1.08 + .26 * min(1, (.82 - z) / .45))) for x, y, z, rx, ry in P]   # calça larga
    elif CAL and CAL != "meia_calca": P = [(s * x * KL, y, z, rx, ry) for x, y, z, rx, ry in ((.076, 0, .825, .060, .080), (.078, 0, .75, .074, .098), (.079, -.001, .69, .071, .090), (.081, -.004, .60, .060, .070), (.083, -.009, .49, .050, .056), (.083, -.010, .44, .049, .054), (.084, -.002, .37, .050, .056), (.085, .008, .28, .049, .056), (.086, .010, .16, .046, .052), (.086, .010, .07, .045, .050))]   # calça: mais cheia na coxa, reta até a barra
    else: P = [(s * x * KL, y, z, rx, ry) for x, y, z, rx, ry in ((.076, 0, .825, .060, .072), (.078, 0, .72, .061, .070), (.081, -.004, .60, .054, .061), (.083, -.009, .49, .045, .050), (.083, -.010, .44, .043, .048), (.084, -.002, .37, .045, .051), (.085, .008, .28, .043, .050), (.086, .010, .16, .031, .035), (.086, .010, .07, .030, .034))]
    if CAL == "shorts":
        P2 = [(s * a * KL, y, z, w, d) for a, y, z, w, d in ((.078, 0, .825, .070, .082), (.082, 0, .70, .074, .084), (.086, -.004, .585, .078, .086), (.086, -.004, .57, .066, .074))]; V, F, U = tubo(P2, 10, 2.3); obj("Shorts" + L, V, F, PL, "jeans" if "ombro" in MAIS else ("bm_" + BLN if BLN == "vesper" else "jeans_claro") if BL else "malha", pp)
        P = [(s * a * KL, y, z, w, d) for a, y, z, w, d in ((.082, -.004, .62, .054, .061), (.083, -.009, .49, .045, .050), (.083, -.010, .44, .043, .048), (.084, -.002, .37, .045, .051), (.085, .008, .28, .043, .050), (.086, .010, .10, .034, .038))]; V, F, U = tubo(P, 10, 2.2); obj("Perna" + L, V, F, PL if "meiacalca" in MAIS else U, "meia_calca" if "meiacalca" in MAIS else "pele", pp, True)
    elif ROUPA == "verao":   # bermuda + perna de fora + meia
        P2 = [(s * a * KL, y, z, w, d) for a, y, z, w, d in ((.078, 0, .825, .070, .082), (.082, 0, .70, .074, .084), (.086, -.004, .56, .074, .082), (.088, -.008, .47, .076, .083), (.088, -.008, .455, .066, .072))]; V, F, U = tubo(P2, 10, 2.3); obj("Bermuda" + L, V, F, PL, "bege", pp)
        P = [(s * a * KL, y, z, w, d) for a, y, z, w, d in ((.084, -.004, .56, .052, .058), (.086, -.010, .47, .048, .053), (.086, -.010, .43, .045, .050), (.087, .0, .36, .049, .056), (.088, .008, .27, .046, .053), (.088, .010, .16, .034, .038), (.088, .010, .07, .032, .036))]; V, F, U = tubo(P, 10, 2.2); obj("Perna" + L, V, F, U, "pele", pp, True)
        V, F, U = tubo([(s * .088 * KL, .010, .225, .042, .048), (s * .088 * KL, .010, .12, .040, .044)], 10); obj("Meia" + L, V, F, U, "branco", "canela" + L)
    else: V, F, U = tubo(P, 10, 2.2); obj("Perna" + L, V, F, PL if CAL else U, CAL or "pele", pp, not CAL or CAL == "meia_calca")
    x = s * .086 * KL
    if s > 0 and CAL and CAL != "meia_calca":   # quadril da calça: uma peça só da cintura ao gancho, com cós, passantes e botão
        k_ = (K + KL) / 2; pano_ = CAL if CAL != "shorts" else "jeans" if "ombro" in MAIS else ("bm_" + BLN if BLN == "vesper" else "jeans_claro") if BL else "malha"
        QD = [(.880, .163, .114, .108), (.850, .165, .117, .114), (.800, .170, .121, .123), (.755, .171, .116, .124), (.715, .160, .098, .108), (.690, .120, .066, .078)]
        folga = 1 if CORTE == "justo" else .86   # blusa solta por cima: o quadril fica por dentro da barra
        QD = [(z, w * k_ * folga, f * .94 * folga, b * .94 * folga) for z, w, f, b in QD]; V, F, _ = aneis([anel(z, w, f, b, 18, 2.4) for z, w, f, b in QD], 18); obj("Quadril", V, F, PL, pano_, lambda i, c: {"quadril": 1} if c.z > .76 else {"quadril": .6, "coxa.L": .4 * min(1, max(0, .5 + c.x / .16)), "coxa.R": .4 * min(1, max(0, .5 - c.x / .16))})
        if CORTE == "justo" and EXT != "jardineira":
            w, f, b = QD[0][1:]; V, F, _ = aneis([anel(z, w + d, f + d, b + d, 18, 2.4) for z, d in ((.892, -.002), (.892, .005), (.862, .008), (.862, .001))], 18); obj("CosCalca", V, F, PL, pano_, "quadril")
            for a_ in (-52, -24, 24, 52, 140, 180, 220): bloco((math.sin(math.radians(a_)) * (w + .008), -math.cos(math.radians(a_)) * ((f if abs(a_) < 90 else b) + .008), .877), (.007, .005, .018), pano_, "quadril", "Passante")
            bloco((0, -f - .011, .877), (.008, .004, .008), "metal", "quadril", "Botao")
    if ROUPA in ("blusa", "jardineira"): V, F, U = tubo([(x, .006, .195, .054, .062), (x, .006, .135, .057, .065)], 10, 2.2); obj("Barra" + L, V, F, PL, "barra", "canela" + L)
    if LONGA: V, F, U = tubo([(x, .010, .19, .037, .041), (x, .010, .12, .036, .040)], 10); obj("Meia" + L, V, F, U, "branco", "canela" + L)
    if "polaina" in MAIS:   # polaina gigante, abre para baixo, dobras irregulares
        P = []; n = 12
        for i in range(n + 1): t = i / n; g = .012 * (i % 2); P.append((x + s * (.004 + .016 * t) + R(-.004, .004), .006, .435 - .385 * t, .056 + .030 * t + g, .064 + .044 * t + g))
        V, F, _ = tubo(P, 12, 2.3); obj("Polaina" + L, V, F, PL, "marrom" if "ombro" in MAIS else "malha", "canela" + L)
    elif not CAL and (BL or "pelucia" in MAIS):   # meia lisa três quartos com punho
        V, F, U = tubo([(x + s * dx, y, z, a * 1.10, b * 1.10) for dx, y, z, a, b in ((-.001, .003, .335, .046, .052), (0, .006, .300, .0445, .051), (0, .008, .240, .042, .049), (0, .010, .170, .035, .040), (0, .010, .105, .036, .040))], 12, 2.1); obj("MeiaLisa" + L, V, F, PL, "branco", "canela" + L); V, F, U = tubo([(x - s * .001, .003, z, a, b) for z, a, b in ((.348, .050, .056), (.344, .054, .060), (.318, .054, .060), (.314, .050, .056))], 12, 2.1); obj("PunhoMeia" + L, V, F, PL, "branco", "canela" + L)
        for z in (.337, .326) if BL else (): V, F, U = tubo([(x, .003, z + .003, .0555, .0615), (x, .003, z - .003, .0555, .0615)], 12, 2.1); obj("ListraMeia" + L, V, F, PL, "bf_" + BLN, "canela" + L)
    elif not CAL and not LONGA and "meialistrada" not in MAIS:   # meião de tricô amassado: dobras em sanfona, mais largo embaixo
        P = []; n = 7
        for i in range(n * 2 + 1): z = .315 - i * .235 / (n * 2); b = .048 + .018 * i / (n * 2); P.append((x + R(-.003, .003), .008, z, b + (.009 if i % 2 else 0), b + .007 + (.009 if i % 2 else 0)))
        V, F, _ = tubo(P, 12, 2.1); obj("Meiao" + L, V, F, [(j / 12 * 2, i * .12) for i in range(len(P)) for j in range(12)], "meiao" if QUEM != "morgana" else "malha", "canela" + L)
    if "jogger" in MAIS: V, F, U = tubo([(x, .006, .235, .060, .068), (x, .006, .175, .070, .078), (x, .006, .150, .052, .058), (x, .008, .115, .048, .054)], 10, 2.2); obj("Elastico" + L, V, F, PL, CAL, "canela" + L)
    if CAL in ("cargo", "caqui", "farda"):   # bolso lateral, joelho remendado
        bloco((s * .150 * KL, .0, .60), (.020, .050, .055), CAL, "coxa" + L, "Bolso"); bloco((s * .152 * KL, .0, .645), (.024, .054, .016), "marrom" if CAL == "cargo" else CAL, "coxa" + L, "Aba"); V, F, U = tubo([(s * .083 * KL, -.010, z, w * KR, d * KR) for z, w, d in ((.52, .058, .066), (.50, .064, .072), (.42, .062, .070), (.40, .056, .062))], 10, 2.2); obj("Joelho" + L, V, F, PL, CAL, pp) if CAL == "cargo" else None
    if "fivelas" in MAIS:
        for z in (.29, .20): V, F, U = tubo([(x, .008, z + .012, .060 * KR, .068 * KR), (x, .008, z - .012, .060 * KR, .068 * KR)], 10); obj("Correia" + L, V, F, U, "couro", "canela" + L); bloco((x, .008 - .068 * KR, z), (.014, .006, .014), "metal", "canela" + L, "Fivela")
    x = s * .090 * KL; g = .86 if MOCA else .96
    def pe(A, nome, m): V, F, U = aneis([anel(z, w * g, f * g, b * g, 12, 2.5, x, -.015) for z, w, f, b in A], 12); obj(nome + L, V, F, PL, m, "pe" + L)
    if SAP == "plataforma":
        pe([(0, .074, .170, .092), (.012, .078, .176, .096), (.062, .076, .172, .094)], "Sola", "branco"); pe([(0, .079, .178, .098), (.010, .079, .178, .098)], "Friso", "escuro"); pe([(.060, .072, .168, .090), (.095, .068, .150, .086), (.125, .056, .090, .076), (.150, .048, .050, .066)], "Sapato", "escuro"); pe([(.098, .050, .148, .0), (.108, .046, .130, .0)], "Bico", "branco")
    elif SAP == "cano":   # bota de cano alto justa
        pe([(0, .054, .150, .076), (.020, .056, .154, .078)], "Sola", "escuro"); pe([(.018, .053, .148, .076), (.060, .053, .130, .074), (.095, .046, .076, .066), (.130, .042, .052, .058)], "Bota", "malha"); V, F, U = tubo([(s * a * KL, y, z, w, d) for a, y, z, w, d in ((.084, -.004, .415, .056, .062), (.084, -.003, .40, .053, .059), (.085, .006, .29, .051, .058), (.086, .010, .17, .040, .045), (.087, .010, .11, .041, .047))], 10); obj("Cano" + L, V, F, PL, "malha", "canela" + L)
    elif SAP == "bota":
        BC_ = "botacor" in MAIS; pe([(0, .072, .170, .092), (.050, .075, .174, .096)] if BC_ else [(0, .068, .166, .088), (.034, .071, .170, .092)], "Sola", "verde_a" if BC_ else "escuro"); pe([(.030, .064, .160, .084), (.075, .064, .150, .082), (.105, .056, .100, .076), (.135, .052, .062, .072)], "Bota", "malha"); V, F, U = tubo([(x, .010, .245, .054, .060), (x, .010, .225, .058, .064), (x, .008, .13, .052, .060)], 10); obj("Cano" + L, V, F, PL, "malha", "canela" + L)
        for k in range(5): y = -.054 - (.0 if k > 1 else .030 * (2 - k)); z = .115 + k * .026; V, F, U = tubo([(x, y, z + .005, .026, .008), (x, y, z - .005, .026, .008)], 4, 4); obj("Cadarco" + L, V, F, U, "verde_a" if BC_ else "escuro" if QUEM == "vera" else "pelo_claro", ("canela" if k > 1 else "pe") + L)
    elif SAP in ("couro", "preto"):   # sapato social / mocassim / bota
        pe([(0, .062, .158, .082), (.026, .064, .162, .086)], "Sola", "escuro"); pe([(.024, .060, .154, .082), (.055, .060, .146, .080), (.080, .054, .108, .076), (.105, .047, .056, .070), (.135, .042, .044, .060)], "Sapato", SAP); pe([(.060, .052, .118, .0), (.088, .050, .092, .0)], "Tira", "couro" if SAP == "couro" else "escuro")
    else:
        pe([(0, .066, .158, .084), (.012, .070, .164, .088), (.040, .069, .160, .086)], "Sola", "branco"); pe([(.038, .064, .152, .082), (.070, .063, .144, .080), (.094, .056, .100, .076), (.125, .050, .056, .070), (.150, .048, .048, .066)], "Tenis", SAP); pe([(.036, .060, .166, .0), (.060, .058, .160, .0), (.078, .046, .138, .0)], "Bico", "branco")
        for k in range(3): y, z = -.015 - (.128 - k * .024) * g, .088 + k * .015; V, F, U = tubo([(x, y, z + .006, .028, .010), (x, y, z - .010, .034, .012)], 4, 4); obj("Cadarco" + L, V, F, U, "branco" if SAP != "branco" else "lilas", "pe" + L)
if not CAL and "semsaia" not in MAIS:   # saia de pregas
    n = 36; A = []
    for z, w, f in ((.875, .150, .112), (.80, .172, .134), (.55, .232, .198), (.16, .318, .288)) if "vestidao" in MAIS else ((.875, .130, .098), (.80, .160, .124), (.66, .206, .172), (.52, .250, .216)) if LONGA else ((.852, .160, .118), (.80, .178, .136), (.70, .218, .178), (.615, .250, .212)) if BL else ((.835, .142, .102), (.79, .158, .120), (.70, .196, .160), (.635, .222, .186)):
        k = min(1, (.835 - z) / .2) if not LONGA else max(0, (.80 - z) / .30); A.append([(x * (1 - .13 * k * (j % 2)), y * (1 - .13 * k * (j % 2)), z) for j, (x, y, z) in enumerate(anel(z, w, f, f, n, 2.1))])
    V, F, _ = aneis(A, n, (False, False)); F += [tuple(reversed(f)) for f in []]
    def psaia(i, c): q = min(1, max(.35, (c.z - (.50 if LONGA else .62)) / (.30 if LONGA else .16))); k = min(1, max(0, .5 + c.x / .14)); return {"quadril": q, "coxa.L": (1 - q) * k, "coxa.R": (1 - q) * (1 - k)}
    obj("Saia", V, F, [(j / n * 4, i * .30) for i in range(4) for j in range(n)], "floral" if EXT == "vestido" else FICHA["saia"] if FICHA else "xadrez", psaia)

# ---------- pescoço: capuz, gola, lapela, fone ----------
def arco(raio, a0, a1, n, sec, nome, m, osso, cx=(0, .015)):
    """sec(t) -> lista de (dr, dz): seção ao longo do arco"""
    A = []
    for i in range(n + 1):
        t = i / n; a = math.radians(a0 + (a1 - a0) * t); rx, ry = raio
        A.append([(cx[0] + math.sin(a) * (rx + dr), cx[1] + math.cos(a) * (ry + dr), z) for dr, z in sec(t)])
    V, F, U = aneis(A, len(A[0])); return obj(nome, V, F, U, m, osso)
def disco(c, nrm, raios, m, nome, osso="peito"):
    n = Vector(nrm).normalized(); u = n.cross(Vector((0, 0, 1))).normalized(); v = n.cross(u); A = []
    for d, r in raios: A.append([tuple(Vector(c) + n * d + (u * math.cos(math.tau * j / 10) + v * math.sin(math.tau * j / 10)) * r) for j in range(10)])
    V, F, U = aneis(A, 10); obj(nome, V, F, U, m, osso)
def gola(): 
    arco((.060, .058), -140, 140, 10, lambda t: [(-.006, 1.315), (-.004, 1.366), (.012, 1.368), (.034, 1.311)], "Gola", "branco", "peito")
    for s in (1, -1): aba([[(s * .004, -.078, 1.338), (s * .058, -.050, 1.362)], [(s * .044, -.112, 1.272), (s * .090, -.080, 1.306)]], "branco", .010, "Aba")
def capuz(m, cordao, ponta):
    def sec(t): k = math.sin(t * math.pi); return [(-.012, 1.315), (-.004, 1.350 + .022 * k), (.022 + .02 * k, 1.360 + .018 * k), (.044 + .045 * k, 1.325), (.038 + .05 * k, 1.285 - .06 * k), (.0, 1.285)]
    arco((.070, .066), -158, 158, 12, sec, "Capuz", m, "peito")
    for s in (1, -1):
        P = [(s * a, frente(z, a) - .006, z, .007, .006) for a, z in ((.036, 1.318), (.040, 1.255), (.042, 1.17))]; V, F, U = tubo(P, 4); obj("Cordao", V, F, U, cordao if QUEM != "tico" else m, "peito")
        x, y = P[-1][0], P[-1][1]; V, F, U = tubo([(x, y, 1.173, .009, .008), (x, y, 1.153, .009, .008)], 4); obj("Ponta", V, F, U, ponta if QUEM != "tico" else m, "peito")
def lapela(borda, fora, m):   # dobra a borda da abertura pintada para fora
    for s in (1, -1): aba([[(s * (borda(z) - .004), frente(z, borda(z)) - .014, z), (s * (borda(z) + l), frente(z, borda(z) + l) - .012, z)] for z, l in fora], m)
if EXT == "gola":
    gola()
    if ROUPA == "blusa":
        for z in (1.22, 1.13, 1.04, .95, .87): disco((0, frente(z), z), (0, -1, 0), ((-.004, .011), (.006, .009)), "branco", "Botao")
elif EXT == "capuz":
    capuz(MAN, "laranja" if QUEM.startswith("adm") else "azul" if QUEM == "garoto" else "escuro" if QUEM == "hiro" else "branco", "branco" if QUEM != "hiro" else "escuro")
    if TRO == "t_ziper": arco((.060, .058), -180, 170, 14, lambda t: [(-.006, 1.318), (-.004, 1.344), (.010, 1.344), (.022, 1.318)], "GolaRedonda", "metal", "peito")
elif EXT == "terno":
    gola(); lapela(lambda z: .005 + .078 * max(0, z - .985) / .36, ((1.318, .010), (1.27, .034), (1.235, .050), (1.228, .036), (1.14, .034), (1.05, .020), (.985, .004)), "blazer" if not FICHA else MAN)
elif EXT == "parka":
    V, F, U = tubo([(0, .010, 1.392, .054, .052), (0, .010, 1.33, .060, .058)], 12, 2.1); obj("GolaAlta", V, F, U, "escuro", "peito")
    arco((.074, .070), -140, 140, 12, lambda t: [(-.004, 1.300), (.004, 1.372), (.030, 1.392 + .012 * math.sin(t * 40)), (.062, 1.350), (.060, 1.290), (.02, 1.275)], "GolaPelo", "pelucia" if QUEM != "tico" else "casacao", "peito")
    lapela(lambda z: .030 + .045 * max(0, z - .735) / .61, ((1.300, .030), (1.22, .046), (1.10, .034), (.95, .022), (.75, .018)), MAN if QUEM == "tico" else "parka")
elif EXT == "jaqueta":
    arco((.060, .058), -170, 170, 12, lambda t: [(-.006, 1.318), (-.004, 1.350), (.010, 1.350), (.022, 1.318)], "GolaCamiseta", "branco", "peito")
    arco((.076, .072), -135, 135, 12, lambda t: [(-.004, 1.305), (.0, 1.366), (.012, 1.370), (.046, 1.318), (.040, 1.300)], "GolaJeans", MAN, "peito")
    for s in (1, -1): aba([[(s * .050, -.060, 1.362), (s * .080, -.040, 1.368)], [(s * .062, -.112, 1.262), (s * .112, -.086, 1.290)]], MAN, .010, "Aba")
elif "decote" in MAIS: pass
elif EXT in ("camiseta", "jardineira", "sueter"): arco((.060, .058), -180, 170, 14, lambda t: [(-.006, 1.318), (-.004, 1.348), (.010, 1.348), (.022, 1.318)], "GolaRedonda", "branco" if EXT == "jardineira" else MAN if BANDA or FICHA else "azul", "peito")
elif EXT == "vestido":
    gola(); V, F, U = tubo([(0, -.112, 1.262, .030, .008), (0, -.116, 1.245, .010, .010), (0, -.114, 1.226, .032, .008)], 4, 4); obj("Laco", V, F, U, "azul", "peito")
elif EXT == "inverno":   # cachecol enrolado com duas pontas + gorro com pompom
    for dz, rr in ((0, .0), (.034, -.008)): arco((.074 + rr, .072 + rr), -180, 172, 16, lambda t, dz=dz: [(-.010, 1.322 + dz), (.006, 1.350 + dz), (.034, 1.346 + dz), (.044, 1.322 + dz), (.030, 1.300 + dz), (.0, 1.302 + dz)], "Cachecol", "cachecol", "peito")
    for x0, zf in ((.040, 1.02), (.078, 1.09)):
        V, F, _ = aneis([[(x0 + dx, frente(max(z, .9), x0) - .016 + dy, z) for dx, dy in ((-.026, 0), (.026, 0), (.026, -.014), (-.026, -.014))] for z in (1.325, 1.25, 1.17, zf)], 4); obj("Ponta", V, F, [(j / 4, i * .4) for i in range(4) for j in range(4)], "cachecol", "peito")
    V, F, _ = aneis([anel(QX + z, w, f, b, 16, 2.3, 0, .012) for z, w, f, b in ((.228, .234, .214, .222), (.290, .236, .216, .224), (.296, .224, .204, .212), (.360, .196, .178, .186), (.415, .124, .112, .118), (.436, .03, .03, .03))], 16); obj("Gorro", V, F, [(j / 16 * 5, i * .3) for i in range(6) for j in range(16)], "cachecol", "cabeca")
    V, F, U = aneis([anel(QX + .415 + z, w, w, w, 7, 2, 0, .012) for z, w in ((0, .022), (.022, .044), (.050, .044), (.072, .020))], 7); obj("Pompom", V, F, U, "branco", "cabeca")
elif EXT == "golaalta":
    V, F, U = tubo([(0, .012, 1.382, .056, .054), (0, .012, 1.352, .064, .062), (0, .012, 1.318, .066, .064)], 12, 2.1); obj("GolaAlta", V, F, PL, MAN if MAN == "canelado" else "creme" if MAN != "malha" or QUEM == "violeta" else "malha", "peito")
elif EXT == "golacasaco":   # gola de pé, aberta na frente
    arco((.076, .072), -146, 146, 12, lambda t: [(-.004, 1.300), (.006, 1.392), (.020, 1.398), (.046, 1.330), (.036, 1.295)], "GolaCasaco", MAN, "peito")
    for s in (1, -1): aba([[(s * .046, -.066, 1.385), (s * .086, -.040, 1.395)], [(s * .030, -.112, 1.262), (s * .100, -.094, 1.285)]], MAN, .010, "Aba")
elif EXT == "jaquetacapuz":   # moletom branco por baixo da jaqueta
    capuz("branca", "escuro", "metal")
    for s in (1, -1): aba([[(s * .070, -.075, 1.335), (s * .112, -.050, 1.345)], [(s * .074, -.116, 1.245), (s * .124, -.092, 1.275)]], MAN, .012, "Aba")
elif EXT == "aviador":   # gola, barra e punhos de pelo
    arco((.074, .070), -138, 138, 14, lambda t: [(-.004, 1.300), (.002, 1.392), (.028, 1.404 + .006 * math.sin(t * 50)), (.074, 1.345), (.070, 1.285), (.02, 1.275)], "GolaPelo", "pelo_claro", "peito")
    for s in (1, -1): aba([[(s * .046, -.070, 1.380), (s * .108, -.044, 1.375)], [(s * .040, -.122, 1.262), (s * .126, -.098, 1.262)], [(s * .036, -.126, 1.205), (s * .070, -.122, 1.215)]], "pelo_claro", .016, "Aba")
    V, F, U = aneis([anel(z, w * K, f, b, 16, 2.4) for z, w, f, b in ((.850, .200, .134, .126), (.830, .210, .142, .134), (.785, .208, .140, .132), (.768, .196, .130, .122))], 16); obj("BarraPelo", V, F, PL, "pelo_claro", "quadril")
# ---------- acessórios do elenco novo ----------
def arame(P, r, m, osso, nome="Arame", fecha=False):
    P = [Vector(p) for p in P]; n = len(P); A = []
    for i, p in enumerate(P):
        d = ((P[(i + 1) % n] if fecha or i < n - 1 else p) - (P[i - 1] if fecha or i else p)).normalized(); a = d.cross(Vector((0, .3, 1))).normalized(); b = d.cross(a).normalized(); A.append([tuple(p + a * r), tuple(p + b * r), tuple(p - a * r), tuple(p - b * r)])
    if fecha: A.append(A[0])
    V, F, U = aneis(A, 4, (not fecha, not fecha)); obj(nome, V, F, U, m, osso)
def colar(z, l, r=.0055, m="metal"): arame([(l * math.sin(t), frente(max(.9, z + (1.335 - z) * (1 - math.cos(t)) * .9), min(l * abs(math.sin(t)), .10)) - .010, z + (1.335 - z) * (1 - math.cos(t)) * .9) for t in [(-1.45 + 2.9 * k / 12) for k in range(13)]], r, m, "peito", "Corrente")
if "corrente" in MAIS or "corrente2" in MAIS: colar(1.255, .074, .007)
if "corrente2" in MAIS: colar(1.215, .084)
if "cruz" in MAIS: colar(1.20, .070, .004); y = frente(1.17) - .014; arame([(0, y, 1.205), (0, y, 1.125)], .007, "metal", "peito"); arame([(-.022, y, 1.178), (.022, y, 1.178)], .007, "metal", "peito")
if "contas" in MAIS: colar(1.262, .074, .0065, "couro"); bloco((0, frente(1.262) - .016, 1.250), (.012, .006, .010), "escuro", "peito", "Pingente")
if "espinhos" in MAIS:
    for k in range(-3, 4): a = math.radians(k * 36); d_ = Vector((math.sin(a), -math.cos(a), 0)); cone(Vector((0, .012, QX - .027)) + d_ * .050, d_, .009, .026, "metal", "pescoco")
if "cropped" in MAIS:   # barra solta da camiseta curta
    V, F, _ = aneis([anel(z, w * K, f, b, 16, 2.4) for z, w, f, b in ((1.12, .186, .112, .106), (1.05, .204, .130, .120), (1.012, .210, .136, .126))], 16, (False, False)); obj("BarraCurta", V, F, PL, "punk", "peito")
if "manto" in MAIS:   # lenço grosso no pescoço, pano caído sobre os ombros e capa rasgada atrás
    e = K / .84; n = 24; A = []
    for z, w, f, b in ((1.362, .080, .074, .080), (1.325, .140, .100, .108), (1.268, .236, .128, .134), (1.18, .286, .150, .150), (1.09, .300, .162, .158)):
        q = (1.362 - z) / .272; A.append([(x * (1 + .05 * q * (j % 2)), y * (1 + .07 * q * (j % 2)) - .012 * q, z_ - q * q * (.10 * max(0, x / .3) + .055 * (j % 3 == 0) + .02 * (j % 2))) for j, (x, y, z_) in enumerate(anel(z, w * e, f, b, n, 2.2))])
    V, F, _ = aneis(A, n, (False, False))
    def pmanto(i, c): k = min(.6, max(0, (abs(c.x) - .11) / .16)); return {"peito": 1 - k, "braco.L" if c.x > 0 else "braco.R": k}
    obj("Manto", V, F, PL, "manto", pmanto)
    for dz, rr, tq in ((0, .022, 0), (.036, .010, 2)): arco((.070 + rr, .068 + rr), -180, 172, 16, lambda t, dz=dz, tq=tq: [(-.012, 1.326 + dz), (.004, 1.356 + dz + .010 * math.sin(t * 14 + tq)), (.034, 1.350 + dz + .010 * math.sin(t * 14 + tq)), (.050, 1.322 + dz), (.034, 1.298 + dz), (.0, 1.304 + dz)], "Lenco", "manto", "peito")
    A = []
    for k in range(8):
        t = k / 7; z = 1.27 - t * 1.0; A.append([((-1 + 2 * j / 8) * (.17 + .13 * t) * e, .125 + .075 * t + .022 * (j % 2) * (.3 + t), z + (0 if k < 7 else (0, .12, -.05, .09, .02, .15, -.03, .10, .0)[j])) for j in range(9)])
    obj("Capa", [p for a in A for p in a], [(k * 9 + j, k * 9 + j + 1, k * 9 + j + 10, k * 9 + j + 9) for k in range(7) for j in range(8)], PL, "malha", lambda i, c: {"peito": min(1, max(0, (c.z - .80) / .2)), "quadril": 1 - min(1, max(0, (c.z - .80) / .2))})
    for x, z, dx in ((-.20, 1.275, -.5), (-.235, 1.235, -.9), (.215, 1.265, .6), (.250, 1.215, 1)): cone((x * e, -.02, z), (dx, -.15, .8), .014, .055, "escuro", "peito")
if "bolsa" in MAIS:
    xb = -.205 * K / .84; V, F, U = aneis([anel(z, w, f, b, 10, 3, xb, -.075) for z, w, f, b in ((.80, .060, .040, .045), (.78, .085, .052, .055), (.66, .092, .056, .055), (.62, .075, .044, .045))], 10); obj("Bolsa", V, F, PL, "mochila_c", "quadril"); bloco((xb, -.125, .755), (.080, .012, .038), "marrom", "quadril", "Aba"); bloco((xb, -.140, .715), (.014, .006, .016), "metal", "quadril", "Fivela")
if "arnes" in MAIS:   # suspensório de couro com coldre no braço esquerdo
    for f in (1, -1):
        y_ = lambda z, x: (frente(z, x) - .012) * f + (.010 if f < 0 else 0)
        for s in (1, -1): aba([[(s * (.088 + .010 * t) * K / .79 - .014, y_(z, .09 * K), z), (s * (.088 + .010 * t) * K / .79 + .014, y_(z, .09 * K), z)] for t, z in ((0, 1.315), (.5, 1.25), (1, 1.18))], "escuro", .010, "Arnes")
        aba([[(x, y_(1.19, x) - .002, 1.176), (x, y_(1.19, x) - .002, 1.202)] for x in [-.12 * K / .79 + .024 * K / .79 * k for k in range(11)]], "escuro", .010, "Arnes")
    bloco((.150 * K / .79, -.075, 1.09), (.018, .030, .060), "escuro", "peito", "Coldre"); bloco((.150 * K / .79, -.080, 1.165), (.012, .020, .022), "placa", "peito", "Cabo")
if "coldre" in MAIS:
    xc = .080 * KL
    for z in (.56, .515): V, F, U = tubo([(xc, -.004, z + .009, .062, .070), (xc, -.004, z - .009, .062, .070)], 10); obj("Tira", V, F, U, "escuro", "coxa.L")
    bloco((xc + .070, -.004, .52), (.014, .028, .075), "escuro", "coxa.L", "Coldre"); bloco((xc + .070, -.010, .615), (.010, .018, .026), "placa", "coxa.L", "Cabo")
if "correntinha" in MAIS: xk = -.125 * K; arame([(xk + .06, -.128, .79), (xk + .02, -.142, .70), (xk - .035, -.120, .665), (xk - .070, -.070, .70), (xk - .062, -.030, .79)], .006, "metal", "quadril", "Corrente")
if "gargantilha" in MAIS: V, F, U = tubo([(0, .012, QX - .014, .054, .052), (0, .012, QX - .040, .055, .053)], 12, 2.1); obj("Gargantilha", V, F, U, "escuro", "pescoco"); disco((0, -.044, QX - .030), (0, -1, 0), ((-.002, .009), (.006, .007)), "metal", "Pingente")
for cor in ("roxa", "preta"):
    if "alca_" + cor in MAIS:   # alça atravessada, frente e costas
        for f in (1, -1): P = [(-.105 * K / .8 + .235 * K / .8 * t, 1.318 - .43 * t) for t in [k / 7 for k in range(8)]]; aba([[(x - .024, (frente(max(z, .84), x) - .016) * f + (.012 if f < 0 else 0), z - .012), (x + .024, (frente(max(z, .84), x) - .016) * f + (.012 if f < 0 else 0), z + .012)] for x, z in P], "roxo" if cor == "roxa" else "escuro", .012, "Alca")
if "oculos" in MAIS:
    for s in (1, -1): zc = QX + .157; arame([(s * x, -.158 + .012 * (x > .12), zc + z) for x, z in ((.026, .030), (.136, .030), (.140, .0), (.126, -.034), (.040, -.034), (.026, -.010))], .0048, "escuro", "cabeca", "Oculos", True); arame([(s * .138, -.146, zc + .020), (s * .186, -.05, zc + .016), (s * .184, .02, zc + .004)], .0045, "escuro", "cabeca")
    arame([(-.026, -.158, QX + .170), (.026, -.158, QX + .170)], .005, "escuro", "cabeca")
if "brinco" in MAIS: arame([(-.182, -.004, QX + .098), (-.182, -.004, QX + .050)], .008, "verde" if os.path.exists(os.path.join(T, "verde.png")) else "metal", "cabeca", "Brinco")
if "presilha" in MAIS:
    for a in (1, -1): arame([tuple(S(math.radians(38 - 9 * a), math.radians(38), 1.42)), tuple(S(math.radians(38 + 9 * a), math.radians(22), 1.42))], .009, "metal" if QUEM != "hera" else "escuro", "cabeca", "Presilha")
if "orelhas" in MAIS:
    for s in (1, -1):
        for m, e, dy in ((CABELO, 1, 0), ("rosinha", .62, -.022)): c = Vector((s * .128, .0 + dy, QX + .330)); obj("Orelhinha", [tuple(c + Vector(p) * e) for p in ((-.062, -.030, .010), (.062, -.030, -.012), (.050, .034, -.012), (-.050, .034, .010), (s * .030, -.004, .135))], [(0, 1, 2, 3), (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], [(.05, .4), (.09, .4), (.09, .5), (.05, .5), (.07, .3)], m, "cabeca")
if "boina" in MAIS:
    V, F, _ = aneis([anel(QX + z, w, f, b, 16, 2.1, cx, .015) for z, w, f, b, cx in ((.262, .205, .188, .196, 0), (.292, .206, .190, .198, 0), (.300, .262, .240, .244, .024), (.345, .270, .246, .250, .034), (.392, .200, .180, .186, .034), (.412, .06, .06, .06, .030))], 16); o = obj("Boina", V, F, [(j / 16 * 4, i * .2) for i in range(6) for j in range(16)], "malha", "cabeca"); arame([(.030, .015, QX + .408), (.034, .015, QX + .440)], .010, "malha", "cabeca")
if "mochila" in MAIS:
    LN = "lona" if QUEM == "bruno" else "mochila_p" if QUEM == "adm" else "mochila_c"; V, F, U = aneis([anel(z, w, f, b, 12, 3.2, 0, .205) for z, w, f, b in ((1.345, .100, .06, .05), (1.32, .140, .09, .08), (1.10, .152, .10, .10), (.92, .150, .10, .10), (.89, .130, .09, .08))], 12); obj("Mochila", V, F, PL, LN, "peito")
    V, F, U = aneis([anel(z, w, f, b, 10, 3.2, 0, .305) for z, w, f, b in ((1.09, .095, .02, .035), (1.06, .108, .02, .050), (.945, .108, .02, .050), (.925, .095, .02, .040))], 10); obj("Bolso", V, F, PL, LN, "peito"); V, F, U = tubo([(0, .20, 1.375, .150, .046), (0, .20, 1.345, .150, .046)], 10); obj("Rolo", V, F, PL, LN, "peito")
    for s in (1, -1):
        xs = .105 * K / .84; aba([[(s * xs - .020, y, z), (s * xs + .020, y, z)] for y, z in ((.12, 1.330), (.03, 1.352), (-.05, 1.335), (frente(1.27, xs) - .014, 1.27), (frente(1.12, xs) - .014, 1.12), (frente(1.0, xs) - .012, .99))], LN, .014, "Alca"); disco((s * xs, frente(1.17, xs) - .016, 1.17), (0, -1, 0), ((-.002, .016), (.006, .014)), "metal", "Fivela")
        if QUEM == "nina": V, F, U = tubo([(s * .172, .21, 1.05, .018, .018), (s * .172, .21, 1.03, .018, .018), (s * .172, .21, 1.02, .034, .034), (s * .172, .21, .90, .034, .034)], 8); obj("Garrafa", V, F, U, "tela", "peito")
if QUEM == "adm":   # emblema laranja com X na mochila
    bloco((0, .358, 1.0), (.045, .006, .045), "laranja", "peito", "Emblema"); arame([(-.024, .366, .976), (.024, .366, 1.024)], .006, "branco", "peito"); arame([(.024, .366, .976), (-.024, .366, 1.024)], .006, "branco", "peito")
if "gaita" in MAIS: V, F, U = tubo([(0, .010, 1.400, .064, .062), (0, .010, 1.372, .072, .070), (0, .008, 1.335, .076, .074), (0, .004, 1.300, .070, .078)], 12, 2.1); obj("Gaita", V, F, PL, "gaita", "peito")
if "cauda" in MAIS:   # cauda de raposa, felpuda, ponta clara
    GR = (.040, .080, .108, .112, .080, .008); A = []
    for i, p in enumerate(CAU):
        p = Vector(p); d = (Vector(CAU[min(5, i + 1)]) - Vector(CAU[max(0, i - 1)])).normalized(); a = d.cross(Vector((0, 1, .1))).normalized(); b_ = d.cross(a).normalized(); A.append([tuple(p + (a * math.cos(math.tau * j / 10) + b_ * math.sin(math.tau * j / 10)) * GR[i] * (1.10 if j % 2 else .92)) for j in range(10)])
    pc = lambda de: lambda i, c: {f"cauda{min(4, max(0, i // 10 + de - 1))}": .5, f"cauda{min(4, i // 10 + de)}": .5}
    V, F, U = aneis(A[:5], 10); obj("Cauda", V, F, [(.90 + .06 * (k % 2), .62 + .07 * (k // 10)) for k in range(len(V))], CABELO, pc(0)); A[4] = [tuple(Vector(CAU[4]) + (Vector(q) - Vector(CAU[4])) * 1.03) for q in A[4]]; V, F, U = aneis(A[4:], 10); obj("PontaCauda", V, F, U, "creme", pc(4))
if "orelhasraposa" in MAIS:
    for s in (1, -1):
        c = Vector((s * .150, .02, QX + .300)); up = Vector((s * .34, 0, 1)).normalized(); la = Vector((up.z, 0, -up.x)); W, H = .078, .225; at = lambda t, w, y: c + up * H * t + la * w * W + Vector((0, y, 0)); an = [[at(0, -1, -.035), at(0, 1, -.035), at(0, .8, .045), at(0, -.8, .045)], [at(.6, -.62, -.022), at(.6, .62, -.022), at(.6, .5, .028), at(.6, -.5, .028)], [at(1.0, -.02, 0), at(1.0, .02, 0), at(1.0, .02, .004), at(1.0, -.02, .004)]]
        V, F, U = aneis([[tuple(q) for q in a] for a in an[:2]], 4); obj("OrelhaRaposa", V, F, [(.05, .3), (.1, .3), (.1, .4), (.05, .4)] * 2, CABELO, "cabeca"); V, F, U = aneis([[tuple(q) for q in a] for a in an[1:]], 4); obj("PontaOrelha", V, F, U, "escuro", "cabeca")
        obj("DentroOrelha", [tuple(q) for q in (at(.05, -.60, -.041), at(.05, .60, -.041), at(.55, .40, -.030), at(.80, 0, -.022), at(.55, -.40, -.030))], [(0, 1, 2, 3, 4)], [(.5, .5)] * 5, "branco", "cabeca")
if "mascararaposa" in MAIS:   # contorno de raposa: abas largas em cima, queixo fino, focinho comprido
    cz = QX + .150; CO = [(0, .194), (.060, .196), (.120, .186), (.168, .184), (.216, .204), (.204, .130), (.182, .066), (.164, .010), (.134, -.052), (.092, -.104), (.044, -.136)]; CO = CO + [(0, -.142)] + [(-x, z) for x, z in reversed(CO[1:])]; nc = len(CO)
    def mr(e, y, cv, zc=-.060, ap=1): return [(x * e * ap, y + cv * (abs(x) * e / .2) ** 2, cz + zc + (z - zc) * e) for x, z in CO]
    LM = [mr(.965, -.085, .060), mr(1.0, -.100, .060), mr(.80, -.158, .055), mr(.55, -.188, .050), mr(.36, -.212, .020, -.066, .90), mr(.24, -.250, .010, -.076, .90), mr(.17, -.282, .004, -.084, .95), mr(.09, -.292, .0, -.088)]
    V, F, _ = aneis(LM, nc); obj("Mascara", V, F, lambda c, q: (min(.995, max(.005, .5 + c.x / .44)), min(.995, max(.005, .4444 + (c.z - cz) / .36))), "mascararaposa", "cabeca")
    V, F, U = aneis([[(x * w, y, cz - .072 + z * h) for x, z in ((-1, .6), (0, 1), (1, .6), (.7, -.7), (0, -1), (-.7, -.7))] for y, w, h in ((-.272, .020, .014), (-.292, .025, .018), (-.304, .014, .010))], 6); obj("NarizMascara", V, F, U, "escuro", "cabeca")
    for s in (1, -1):   # orelhas altas: base laranja, fora branca, dentro preta
        c = Vector((s * .112, -.085, cz + .135)); up = Vector((s * .20, .10, 1)).normalized(); la = Vector((up.z, 0, -up.x)).normalized(); at = lambda t, w, y: tuple(c + up * .27 * t + la * w * .064 + Vector((0, y, 0)))
        obj("OrelhaMascara", [at(0, -1, -.012), at(0, 1, -.012), at(0, .5, .062), at(0, -.5, .062), at(.55, -.72, -.010), at(.55, .72, -.010), at(.55, 0, .040), at(1, .10 * s, 0)], [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 6), (2, 3, 6), (4, 5, 7), (5, 6, 7), (6, 4, 7)], [(.05, .5)] * 8, "branca", "cabeca")
        obj("DentroMascara", [at(.05, -.60, -.018), at(.05, .60, -.018), at(.52, .44, -.016), at(.86, .06 * s, -.008), at(.52, -.44, -.016)], [(0, 1, 2, 3, 4)], [(.5, .5)] * 5, "escuro", "cabeca"); V, F, U = tubo([(c.x, c.y + .018, c.z + .040, .074, .050), (c.x, c.y + .018, c.z + .010, .080, .056)], 8); obj("BaseOrelha", V, F, U, "laranja", "cabeca")
if "fonelaranja" in MAIS:
    # a concha encosta na orelha, o arco faz uma curva limpa e o cabelo embaixo deles amassa (nada atravessa); daqui para cima Z(z) = z + DL
    zf = QX + .13; H_ = [o for o in bpy.data.objects if o.type == "MESH" and o.name.split(".")[0] in ("Cabelo", "Couro")]; xf = .232; zb = zf + .05; zt = max(v.co.z - DL for o in H_ for v in o.data.vertices if abs(v.co.y - .02) < .08 and abs(v.co.x) < .10) + .004
    AR_ = lambda t: (math.copysign(abs(math.cos(t)) ** .72, math.cos(t)) * (xf + .008), zb + (zt - zb) * abs(math.sin(t)) ** .72)
    def raio_(a):   # distância do arco ao centro (0, zb) na direção a
        P = [AR_(math.pi * k / 60) for k in range(61)]; return math.hypot(*(lambda p: (p[0], p[1] - zb))(min(P, key=lambda p: abs(math.atan2(p[1] - zb, p[0]) - a))))
    for o in H_:
        for v in o.data.vertices:
            x, y, z = v.co.x, abs(v.co.y - .02), v.co.z - DL; m_ = max(0, min(1, (.17 - y) / .07)); m_ = m_ * m_ * (3 - 2 * m_)
            if m_ <= 0: continue
            if z < zb + .05 and z > zf - .20: lim = xf - .034 + max(0, zf - .09 - z) * .5; x = x + (math.copysign(lim, x) - x) * m_ if abs(x) > lim else x
            if z > zb and CORTE != "coque": r = math.hypot(x, z - zb); a = math.atan2(z - zb, x); lim = raio_(a) - .034; k = 1 + (lim / r - 1) * m_ if r > lim else 1; x, z = x * k, zb + (z - zb) * k
            v.co.x, v.co.z = x, z + DL
    for s in (1, -1): disco((s * xf, .02, zf), (s, 0, 0), ((-.02, .062), (.012, .066), (.030, .050)), "laranja", "Fone", "cabeca"); disco((s * (xf + .031), .02, zf), (s, 0, 0), ((-.002, .030), (.006, .024)), "escuro", "FoneMiolo", "cabeca")
    if CORTE != "coque": arame([(x, .02, z) for x, z in (AR_(math.pi * k / 24) for k in range(25))], .011, "escuro", "cabeca", "FoneArco")
if "machado" in MAIS:
    arame([(-.13, .34, 1.05), (-.215, .30, 1.56)], .014, "madeira", "peito", "Cabo"); o = [(-.196, 1.555), (-.186, 1.465), (-.325, 1.42), (-.350, 1.60)]; V = [(x, y, z) for y in (.285, .315) for x, z in o]; obj("Lamina", V, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], PL, "placa", "peito"); arame([(-.322, .30, 1.41), (-.352, .30, 1.605)], .013, "metal", "peito", "Fio")
if "besta" in MAIS:   # arma presa na mochila
    bloco((.02, .375, 1.12), (.020, .020, .30), "escuro", "peito", "Arma", -.55); bloco((.10, .375, 1.25), (.036, .026, .08), "placa", "peito", "Arma", -.55); bloco((-.09, .375, .94), (.012, .014, .14), "madeira", "peito", "Arma", -.55); bloco((.185, .375, 1.40), (.030, .016, .05), "escuro", "peito", "Coronha", -.55)
if "mascara" in MAIS:   # respirador pendurado no pescoço
    V, F, U = aneis([[(x * w, y - .004, z) for x, y in ((-1, -.085), (-.55, -.135), (.55, -.135), (1, -.085), (.8, -.06), (-.8, -.06))] for z, w in ((1.352, .045), (1.325, .062), (1.285, .054), (1.268, .034))], 6); obj("Mascara", V, F, U, "placa", "peito")
    for s in (1, -1): disco((s * .050, -.118, 1.300), (s * .6, -.8, 0), ((-.01, .022), (.014, .022), (.020, .015)), "metal", "Filtro")
if "joelheira" in MAIS:
    for s, L in ((1, ".L"), (-1, ".R")):
        xk = s * .083 * KL
        for z0, z1, w, parte in ((.70, .60, .066, "coxa"), (.50, .39, .062, "canela"), (.36, .20, .056, "canela")): V, F, U = aneis([anel(z, w * KL * q, .076 * q, .02, 8, 3, xk, -.012) for z, q in ((z0, .86), (z0 - .02, 1.06), (z1 + .02, 1.02), (z1, .84))], 8); obj("Placa" + L, V, F, PL, "placa", parte + L)
    V, F, U = tubo([(-.165 * KL, -.01, .80, .030, .042), (-.170 * KL, -.01, .66, .024, .036)], 6, 3); obj("Coldre", V, F, U, "escuro", "coxa.R")
CZ = .855 if CORTE == "tubinho" else .815
if "cinto" in MAIS: V, F, U = aneis([anel(z, w * K, f, b, 16, 2.4) for z, w, f, b in ((CZ, .186, .128, .122), (CZ - .036, .192, .130, .124))], 16); obj("Cinto", V, F, U, "escuro" if CAL != "cargo" else "couro", "quadril"); bloco((0, -.136, CZ - .018), (.024, .008, .020), "metal", "quadril", "Fivela")
if QUEM in ("bruno", "agente"): V, F, U = aneis([anel(z, w * K, f, b, 16, 2.4) for z, w, f, b in ((.815 if QUEM == "bruno" else .765, .194, .130, .122), (.780 if QUEM == "bruno" else .735, .194, .130, .122))], 16); obj("Cinto", V, F, U, "couro", "quadril"); bloco((0, -.135, .797 if QUEM == "bruno" else .750), (.022, .006, .016), "metal", "quadril", "Fivela")
if "rabo" in MAIS: V, F, U = aneis([[(math.cos(math.tau * j / 8) * r, y, QX + .282 + math.sin(math.tau * j / 8) * r) for j in range(8)] for y, r in ((.255, .040), (.262, .052), (.290, .052), (.297, .040))], 8); obj("Elastico", V, F, U, "escuro", "cabeca")
if "venda" in MAIS:   # faixa larga e lisa cobrindo os olhos inteiros + tira diagonal por cima
    def faixa(alt, ex, inc, v0, v1):
        N_ = 28; A = []
        for j in range(N_ + 1):
            x, y = se(math.tau * (j % N_) / N_, 3.4); fo = Vector((x, y, 0)).normalized(); A.append([Vector((x * (.176 + ex), y * ((.146 if y > 0 else .144) + ex), QX + z + x * inc)) + fo * e for z, e in alt])
        m_ = len(alt); obj("Venda", [tuple(p) for a in A for p in a], [(a * m_ + k, a * m_ + m_ + k, a * m_ + m_ + k + 1, a * m_ + k + 1) for a in range(N_) for k in range(m_ - 1)], [(a / N_, v0 + (v1 - v0) * k / (m_ - 1)) for a in range(N_ + 1) for k in range(m_)], "venda", "cabeca", True)
    faixa(((.250, -.012), (.236, .003), (.180, .005), (.122, .004), (.108, -.008)), .004, .0, .98, .03); faixa(((.236, 0), (.228, .005), (.200, .005), (.192, 0)), .010, -.030, .98, .70)
if "marias" in MAIS:
    for s in (1, -1): V, F, U = tubo([(s * .200, -.035, QX + .012, .040, .040), (s * .210, -.045, QX - .020, .040, .040)], 8); obj("Elastico", V, F, U, "escuro", "cabeca")
if "aureola" in MAIS:
    for ra, e in ((.40, .010), (.315, .006)): arame([(ra * math.cos(math.tau * k / 36), .20, QX + .20 + ra * math.sin(math.tau * k / 36)) for k in range(36)], e, "aro", "cabeca", "Aureola", True)
    for k in range(10):   # raminhos com folhas
        t = math.tau * (k + .5) / 10; c = Vector((.315 * math.cos(t), .19, QX + .20 + .315 * math.sin(t))); tg = Vector((-math.sin(t), 0, math.cos(t))); no = Vector((math.cos(t), 0, math.sin(t))); arame([c + tg * u + no * .014 * math.sin(u * 90) for u in (-.05, -.03, -.01, .01, .03, .05)], .004, "creme", "cabeca")
        for u, q in ((-.035, 1), (.0, -1), (.035, 1)): b_ = c + tg * u; obj("Folha", [tuple(b_), tuple(b_ + no * q * .022 + tg * .012), tuple(b_ + no * q * .044), tuple(b_ + no * q * .022 - tg * .012), tuple(b_ + no * q * .022 + Vector((0, -.008, 0)))], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 1, 2, 3)], [(.5, .5)] * 5, "rosinha", "cabeca")
if "laco" in MAIS:
    for s in (1, -1): y = -.122; arame([(0, y, 1.285), (s * .022, y - .004, 1.308), (s * .044, y, 1.300), (s * .040, y, 1.272), (0, y, 1.283)], .0055, "vermelho", "peito", "Laco"); arame([(0, y, 1.284), (s * .014, y - .008, 1.250), (s * .026, y - .008, 1.215)], .005, "vermelho", "peito")
if "bengala" in MAIS:
    p0, p1 = Vector((-.262 * K, -.075, .80)), Vector((-.262 * K - .05, -.42, .03)); arame([p0, p0.lerp(p1, .22)], .012, "escuro", "mao.R", "Punho"); arame([p0.lerp(p1, .22), p0.lerp(p1, .84)], .0085, "bengala", "mao.R", "Bengala"); arame([p0.lerp(p1, .84), p1], .0085, "vermelho", "mao.R", "Ponteira")
if "rosas" in MAIS:
    for a, e in ((52, 40), (66, 24), (44, 22)):
        c = S(math.radians(a), math.radians(e), 1.36)
        for q in range(3): V, F, U = aneis([anel(c.z + dz, w, w, w, 5, 2, c.x, c.y) for dz, w in ((-.018 + q * .010, .012), (.004 + q * .008, .032 - q * .009), (.012 + q * .010, .010))], 5); obj("Rosa", V, F, U, "vermelho", "cabeca")
if "brincocruz" in MAIS:
    for s in (1, -1): arame([(s * .186, -.02, QX + .10), (s * .186, -.02, QX - .03)], .004, "metal", "cabeca"); arame([(s * .186 - .014, -.02, QX - .008), (s * .186 + .014, -.02, QX - .008)], .004, "metal", "cabeca")
if QUEM == "garoto":   # fone azul do garoto em todas as roupas; a haste passa atrás da nuca
    a = .028 if EXT == "parka" else 0
    arco((.122 + a, .114 + a) if EXT in ("capuz", "parka", "jaqueta") else (.100, .094), -118, 118, 14, lambda t: [(d, z + a + .03 * math.sin(t * math.pi)) for d, z in ((-.008, 1.330), (-.008, 1.354), (.010, 1.354), (.010, 1.330))], "FoneHaste", "azul", "peito")
    for s in (1, -1):
        c, n = (s * ((.104 if EXT in ("capuz", "parka", "jaqueta") else .088) + a), -.078 - a * 1.1, 1.313 + a * .3), (s * .55, -.75, .28)
        disco(c, n, ((-.022, .034), (-.004, .040)), "escuro", "FoneAlmofada"); disco(c, n, ((-.004, .043), (.014, .043), (.022, .032)), "azul", "FoneConcha"); disco(c, n, ((.021, .020), (.026, .016)), "branco", "FoneAro")
if BL: PC_ = open(os.path.join(AQ, "pecas.py"), encoding="utf-8").read(); exec(PC_[:PC_.index("\nif ")])   # casca() e anelado() antes das blusas
if BL: exec(compile(open(os.path.join(AQ, "blusas.py"), encoding="utf-8").read(), "blusas.py", "exec"))   # 16 blusas e a jaqueta da vesper
exec(compile(open(os.path.join(AQ, "pecas.py"), encoding="utf-8").read(), "pecas.py", "exec"))   # cavaleiro, jaqueta curta e farda
if MOCA and not (FICHA and FICHA["crianca"]): from silhueta import silhueta; silhueta(arm)   # cintura fina, quadril cheio e barra da blusa por fora da calça
if "PS1_CABELO" not in os.environ and "PS1_SO_VER" not in os.environ: bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=biblioteca.modelo(QUEM, ROUPA))
print("FACES", QUEM, ROUPA, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"))

# ---------- fichas (só imagem) ----------
if VISTAS:
    def sol(nome, e, cor, rot, ang=2):
        l = bpy.data.lights.new(nome, "SUN"); l.energy = e; l.color = cor; l.angle = math.radians(ang); o = bpy.data.objects.new(nome, l); o.rotation_euler = [math.radians(a) for a in rot]; cena.collection.objects.link(o)
    sol("Chave", 2.3, (1, .90, .78), (52, 0, -38)); sol("Contra", 2.2, (1, .72, .52), (-62, 0, 28))
    w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.60, .56, .66, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .85
    cam = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera")); cena.collection.objects.link(cam); cena.camera = cam
    def olhar(pos, alvo, lente): cam.location = pos; cam.data.lens = lente; cam.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    r = cena.render; r.engine = "BLENDER_EEVEE"; r.resolution_x, r.resolution_y = 540, 960; r.film_transparent = True; cena.view_settings.view_transform = "Standard"; os.makedirs(OUT, exist_ok=True)
    CAM = dict(lado=((-2.2, -.02, QX + .20 + DL), (0, -.02, QX + .06 + DL), 66), tq=((-1.5, -1.5, QX + .20 + DL), (0, 0, QX + .06 + DL), 66), mao=((.2, -1.3, 1.0), (.235, -.03, .93), 75), corpo=((-.8, -5.4, 1.4), (0, 0, .98), 66), meio=((-.4, -2.9, 1.66), (0, 0, 1.42), 62), costas=((1.3, 5.2, 1.5), (0, 0, .98), 66), perfil=((-5.4, -.5, 1.3), (0, 0, .98), 66), tres=((-2.2, -4.9, 1.5), (0, 0, .98), 66))
    def gira(n, eixo, g):
        p = arm.pose.bones[n]; h = p.head.copy(); p.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(g), 4, eixo) @ Matrix.Translation(-h) @ p.matrix; bpy.context.view_layer.update()
    gira("cabeca", "Y", 4 if MOCA else -3)
    for L, k in ((".L", 1), (".R", -1)): gira("dedosA" + L, "Y", 14 * k); gira("dedosB" + L, "Y", 22 * k)
    for L, k in ((".L", 1), (".R", -1)): gira("braco" + L, "X", 4 * k); gira("antebraco" + L, "X", -14); gira("pe" + L, "Z", 12 * k)
    gira("coxa.L", "Y", -4); gira("coxa.L", "X", -5); gira("canela.L", "X", 7)
    for i, v in enumerate(VISTAS):
        olhar(*CAM.get(v, ((-.12, -2.2, 1.54 + DL), (0, 0, 1.45 + DL), 66)))
        o, b = v.split("/") if "/" in v else ("neutro", "neutra" if not MOCA or QUEM in ("zoe", "morgana", "nina", "iris", "hera", "raven", "espia", "vesper") else "sorriso"); arm["olhos"] = OLHOS.index(o); arm["boca"] = BOCAS.index(b); arm.update_tag(); cena.frame_set(cena.frame_current)
        r.filepath = os.path.join(OUT, f"f{i + 1:04d}.png"); bpy.ops.render.render(write_still=True)

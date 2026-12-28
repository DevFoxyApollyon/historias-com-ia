# Carros e motos PS1 do canal, facetados e detalhados, sem marca nem logo (visual nosso, inspirado em cupê e sedã dos anos 70, picape 4x4 e motos).
# Uso dentro de outro script: sys.path + "from veiculos import Veiculo"; v = Veiculo("cupe", cor=..., farol=True); v.poe(f, x, y, giro, andou)
#   tipos: cupe, seda, picape, classica, trilheira, esportiva (motos; piloto=True põe piloto de capacete). Frente do veículo = +X; giro em graus.
# Ficha: blender -b -P veiculos.py -- <pasta> [tipo ...]
import bpy, math, sys, os
from mathutils import Vector as V, Matrix, Euler
MATS = {}
def tinta(nome, cor, emis=0.0, liso=.5, metal=0.0):
    k = (nome, tuple(cor), emis)
    if k not in MATS or MATS[k].name not in bpy.data.materials:
        m = bpy.data.materials.new("vei_" + nome); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (*cor, 1); p.inputs["Roughness"].default_value = liso; p.inputs["Metallic"].default_value = metal; p.inputs["Specular IOR Level"].default_value = .4
        if emis: p.inputs["Emission Color"].default_value = (*cor, 1); p.inputs["Emission Strength"].default_value = emis
        MATS[k] = m
    return MATS[k]
PRETO, BORR, CROMO, VIDRO = lambda: tinta("preto", (.018, .018, .022), 0, .55), lambda: tinta("borracha", (.022, .022, .026), 0, .95), lambda: tinta("cromo", (.62, .64, .68), 0, .25, .35), lambda: tinta("vidro", (.045, .07, .095), 0, .12)
FERRO, CINZA = lambda: tinta("ferro", (.09, .09, .10), 0, .45), lambda: tinta("cinza", (.30, .31, .33), 0, .5)
class Malha:
    def __init__(s): s.v, s.f, s.m, s.ms = [], [], [], []
    def face(s, P, mat):
        if mat not in s.ms: s.ms.append(mat)
        n = len(s.v); s.v += [V(p) for p in P]; s.f.append(tuple(range(n, n + len(P)))); s.m.append(s.ms.index(mat))
    def caixa(s, c, d, mat, R=None, topo=1.0):   # centro, dimensões; topo = afina em cima
        M = Euler([math.radians(a) for a in R]).to_matrix() if R else Matrix.Identity(3); P = [V(c) + M @ V((x * d[0] / 2 * (topo if z > 0 else 1), y * d[1] / 2 * (topo if z > 0 else 1), z * d[2] / 2)) for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)): s.face([P[i] for i in q], mat)
    def tubo(s, a, b, r, mat, n=8, r2=None, tampa=True):
        a, b = V(a), V(b); d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); r2 = r if r2 is None else r2; A, B = ([c + (u * math.cos(math.tau * k / n) + w * math.sin(math.tau * k / n)) * q for k in range(n)] for c, q in ((a, r), (b, r2)))
        for k in range(n): j = (k + 1) % n; s.face([A[k], A[j], B[j], B[k]], mat)
        if tampa: s.face(A[::-1], mat); s.face(B, mat)
    def cano(s, P, r, mat, n=7): [s.tubo(a, b, r, mat, n) for a, b in zip(P, P[1:])]
    def disco(s, c, r, mat, n=16, eixo="y", lado=1, r2=None):
        P = [V((r * math.cos(math.tau * k / n), 0, (r2 or r) * math.sin(math.tau * k / n))) for k in range(n)]; P = [V((0, p.x, p.z)) for p in P] if eixo == "x" else P; s.face([V(c) + p for p in P], mat)
    def pele(s, A, mat, tampas=True, mats=None):   # liga anéis de pontos
        n = len(A[0])
        for i, (a, b) in enumerate(zip(A, A[1:])):
            for k in range(n): j = (k + 1) % n; s.face([a[k], a[j], b[j], b[k]], mats(i, k) if mats else mat)
        if tampas: s.face(A[0][::-1], mat); s.face(A[-1], mat)
    def objeto(s, nome, pai=None):
        me = bpy.data.meshes.new(nome); me.from_pydata(s.v, [], s.f); [me.materials.append(m) for m in s.ms]
        for p, m in zip(me.polygons, s.m): p.material_index = m
        o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); o.parent = pai; return o
def interp(T, x):
    if x <= T[0][0]: return T[0][1:]
    for a, b in zip(T, T[1:]):
        if x <= b[0]: u = (x - a[0]) / (b[0] - a[0]); return tuple(p + (q - p) * u for p, q in zip(a[1:], b[1:]))
    return T[-1][1:]
def roda_carro(tipo, r, l, cor_aro):
    m = Malha(); n = 22; bo = BORR(); ar = cor_aro; P = [[V((q * math.cos(math.tau * k / n), y, q * math.sin(math.tau * k / n))) for k in range(n)] for q, y in ((r * .66, -l / 2), (r * .93, -l / 2), (r, -l * .32), (r, l * .32), (r * .93, l / 2), (r * .66, l / 2))]; m.pele(P, bo, False)
    for s in (-1, 1):
        y = s * l / 2; m.pele([[V((q * math.cos(math.tau * k / n), yy, q * math.sin(math.tau * k / n))) for k in range(n)] for q, yy in ((r * .69, y * 1.01), (r * .69, y * 1.05), (r * .60, y * 1.05), (r * .58, y * .55))], ar if tipo != "4x4" else FERRO(), False); m.disco((0, y * .50, 0), r * .60, PRETO(), n)
        if tipo == "raiada":   # malha de raios cruzados
            for k in range(10):
                a = math.tau * k / 10
                for d in (-.17, .17): m.tubo((r * .13 * math.cos(a), y * .92, r * .13 * math.sin(a)), (r * .61 * math.cos(a + d), y * .86, r * .61 * math.sin(a + d)), r * .024, ar, 4, None, False)
        elif tipo == "disco":   # disco com janelinhas em volta
            m.disco((0, y * .97, 0), r * .60, tinta('aro3', (.42, .42, .44), 0, .35), n)
            for k in range(14): a = math.tau * k / 14; m.caixa((r * .46 * math.cos(a), y * .97, r * .46 * math.sin(a)), (r * .15, l * .03, r * .09), PRETO(), (0, -math.degrees(a), 0))
        else:
            for k in range(8): a = math.tau * k / 8; m.caixa((r * .36 * math.cos(a), y * .84, r * .36 * math.sin(a)), (r * .50, l * .10, r * .13), CINZA(), (0, -math.degrees(a), 0))
            for k in range(16): a = math.tau * k / 16; m.caixa((r * .64 * math.cos(a), y * 1.04, r * .64 * math.sin(a)), (.018, .02, .018), CROMO())
        m.tubo((0, y * .6, 0), (0, y * 1.02, 0), r * .13, ar if tipo != "4x4" else FERRO(), 8); [m.caixa((r * .20 * math.cos(math.tau * k / 5), y * .93, r * .20 * math.sin(math.tau * k / 5)), (.02, .02, .02), CROMO()) for k in range(5)]
    if tipo == "4x4":   # cravos do pneu
        for k in range(26):
            a = math.tau * k / 26
            for s in (-1, 1): b = a + (s > 0) * .12; m.caixa((r * 1.01 * math.cos(b), s * l * .27, r * 1.01 * math.sin(b)), (r * .07, l * .40, r * .13), bo, (0, -math.degrees(b), 0))
    return m
def roda_moto(r, l, cravo=False, liga=False, aro=None):
    m = Malha(); n = 26; bo = BORR(); C = lambda q, y: [V((q * math.cos(math.tau * k / n), y, q * math.sin(math.tau * k / n))) for k in range(n)]; m.pele([C(r * .74, -l * .36), C(r * .86, -l / 2), C(r * .96, -l * .34), C(r, 0), C(r * .96, l * .34), C(r * .86, l / 2), C(r * .74, l * .36)], bo, False); a_ = aro or PRETO(); m.pele([C(r * .76, -l * .34), C(r * .68, -l * .28), C(r * .68, l * .28), C(r * .76, l * .34)], a_, False)
    if cravo:
        for k in range(24):
            a = math.tau * k / 24
            for y, d in ((-.30, 0), (0, .13), (.30, 0)): b = a + d; m.caixa((r * .985 * math.cos(b), y * l, r * .985 * math.sin(b)), (r * .10, l * .25, r * .14), bo, (0, -math.degrees(b), 0))
    m.tubo((0, -l * .42, 0), (0, l * .42, 0), r * .13, FERRO(), 10)
    if liga:
        for k in range(5):
            a = math.tau * k / 5
            for d in (-.16, .16): m.tubo((r * .10 * math.cos(a), 0, r * .10 * math.sin(a)), (r * .71 * math.cos(a + d), 0, r * .71 * math.sin(a + d)), r * .045, a_, 5, r * .03, False)
    else:
        for k in range(22): a = math.tau * k / 22; s = 1 if k % 2 else -1; b = a + (.5 if k % 4 < 2 else -.5); m.tubo((r * .11 * math.cos(b), s * l * .32, r * .11 * math.sin(b)), (r * .70 * math.cos(a), 0, r * .70 * math.sin(a)), .0045, CROMO(), 3, None, False)
    for s in (-1, 1): m.pele([[V((q * math.cos(math.tau * k / 18), s * l * .50, q * math.sin(math.tau * k / 18))) for k in range(18)] for q in (r * .25, r * .46)], CROMO(), False)   # disco de freio
    return m

# medidas: estações (x, z baixo, z cintura, meia largura); vidros em (x base, z base, x teto, z teto)
CARROS = dict(
    cupe=dict(cor=(.020, .115, .060), r=.335, l=.23, eixos=(1.36, -1.30), roda="raiada", E=[(2.28, .40, .74, .76), (2.18, .27, .80, .82), (1.75, .22, .87, .875), (.75, .20, .93, .90), (-.6, .20, .95, .905), (-1.4, .22, .97, .89), (-2.05, .28, .93, .84), (-2.24, .42, .90, .80)], A=(.86, .28, 1.35), C=(-.52, -1.72), vaos=((.62, -.42), (-.52, -1.08)), wt=.63),
    seda=dict(cor=(.10, .105, .115), r=.345, l=.23, eixos=(1.36, -1.32), roda="disco", E=[(2.16, .36, .80, .82), (2.08, .24, .86, .86), (1.6, .20, .90, .885), (.75, .19, .94, .895), (-.6, .19, .95, .895), (-1.5, .20, .95, .885), (-2.05, .26, .93, .86), (-2.14, .38, .90, .84)], A=(.82, .36, 1.42), C=(-.86, -1.30), vaos=((.62, -.14), (-.22, -.98)), wt=.68),
    picape=dict(cor=(.135, .165, .20), r=.43, l=.31, eixos=(1.45, -1.42), roda="4x4", alto=.26, E=[(2.18, .38, .84, .82), (2.10, .28, .92, .85), (1.6, .26, .96, .865), (.75, .25, .98, .87), (-.38, .25, .98, .87), (-.42, .25, .98, .87), (-2.15, .28, .98, .87), (-2.22, .36, .97, .86)], A=(.80, .34, 1.52), C=(-.30, -.40), vaos=((.58, -.24),), wt=.70))
def carro(tipo, cor, farol):
    d = CARROS[tipo]; m = Malha(); E = [(x, a, b, w) for x, a, b, w in d["E"]]; E = E[::-1]; up = d.get("alto", 0); E = [(x, a + up, b + up, w) for x, a, b, w in E]; c = cor or d["cor"]; T, T2 = tinta("lata", c, 0, .28, .15), tinta("lata2", tuple(v * .62 for v in c), 0, .35, .15); P, K, G = PRETO(), CROMO(), VIDRO(); W = lambda x: interp(E, x)[2]; ZB = lambda x: interp(E, x)[0]; ZT = lambda x: interp(E, x)[1]
    X = sorted({e[0] for e in E} | {x + dx for x in d["eixos"] for dx in (-.42, 0, .42)}); A = []
    for x in X: a, b, w = interp(E, x); h = b - a; A.append([V((x, s * w * k, a + h * q)) for s, k, q in ((-1, .90, 0), (-1, .985, .22), (-1, 1.0, .56), (-1, .965, .80), (-1, .86, 1), (1, .86, 1), (1, .965, .80), (1, 1.0, .56), (1, .985, .22), (1, .90, 0))])
    m.pele(A, T, True, lambda i, k: T2 if k in (0, 8) else P if k == 9 else T)
    xa, xt, zt = d["A"]; xc, xb = d["C"]; zt += up; wt = d["wt"]; zA, zC = ZT(xa) - .01, ZT(xb) - .01; wa, wb = W(xa) * .85, W(xb) * .85; B = [V((xa, -wa, zA)), V((xb, -wb, zC)), V((xb, wb, zC)), V((xa, wa, zA))]; R = [V((xt, -wt, zt)), V((xc, -wt, zt - .015)), V((xc, wt, zt - .015)), V((xt, wt, zt))]
    m.pele([B, R], T, False); mid = [V((p.x * .96 + .04 * (xt + xc) / 2, p.y * .86, p.z + .035)) for p in R]; m.pele([R, mid], T, True)
    def placa(q, u0, u1, v0, v1, mt, off):   # retângulo sobre um lado do teto; q = 4 cantos (baixo a, baixo b, cima b, cima a)
        a, b, c_, d_ = q; f = lambda u, v: a.lerp(b, u).lerp(d_.lerp(c_, u), v); nrm = (b - a).cross(d_ - a).normalized(); ce = (a + b + c_ + d_) / 4; nrm = -nrm if nrm.dot(ce - V((0, 0, zA - .3))) < 0 else nrm; m.face([f(u, v) + nrm * off for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], mt)
    for q in ([B[0], B[3], R[3], R[0]], [B[1], B[2], R[2], R[1]]): placa(q, .03, .97, .04, .97, K if tipo != "seda" else P, .004); placa(q, .065, .935, .09, .92, G, .008); placa(q, .20, .34, .12, .90, tinta("reflexo", (.16, .22, .28), 0, .2), .010)
    for s, (b0, b1, r1, r0) in ((-1, (B[0], B[1], R[1], R[0])), (1, (B[3], B[2], R[2], R[3]))):   # vidros laterais: seguem a inclinação das colunas
        L = lambda x, v, o: (lambda zb, yb: V((x, 0, 0)) + V((0, s * (yb + (wt - yb) * v + o), zb + (zt - zb) * v)))(ZT(x) - .01, W(x) * .85)
        fr = lambda v: b0.x + (r0.x - b0.x) * v; tr = lambda v: b1.x + (r1.x - b1.x) * v
        for i, (x0, x1) in enumerate(d["vaos"]):
            for mt, g, o in ((K if tipo != "picape" else P, 0, .005), (G, .022, .010)):
                v0, v1 = .10 + g, .88 - g; F = []
                for x, v in ((x0 - g, v0), (x1 + g, v0), (x1 + g, v1), (x0 - g, v1)): F.append(L(max(tr(v) + .10 + g, min(fr(v) - .09 - g, x)), v, o))
                m.face(F, mt)
    lat = lambda x, z, o=.004: (W(x) + o)
    for s in (-1, 1):
        for ex in d["eixos"]:   # caixa de roda escura e para-lama saltado
            r = d["r"]; n = 14; zc = r; z0 = ZB(ex) - .02; arco = lambda q: [V((ex + q * math.cos(math.pi * (k / n * 1.24 - .12)), 0, zc + q * math.sin(math.pi * (k / n * 1.24 - .12)))) for k in range(n + 1)]; O = [p for p in arco(r * 1.16)]; m.face([V((p.x, s * (lat(ex, 0) + .003), max(p.z, z0))) for p in O], P); fl = P if tipo == "picape" else T; la = .10 if tipo == "picape" else .032; Q, Z = arco(r * 1.15), arco(r * (1.36 if tipo == "picape" else 1.25))
            for k in range(n):
                a, b, e, g = Q[k], Q[k + 1], Z[k + 1], Z[k]
                if min(a.z, b.z) < z0 - .04: continue
                yo, yi = s * (lat(ex, 0) + la), s * (lat(ex, 0) - .05); m.face([V((a.x, yo, a.z)), V((b.x, yo, b.z)), V((e.x, yi, e.z)), V((g.x, yi, g.z))], fl); m.face([V((a.x, yo, a.z)), V((b.x, yo, b.z)), V((b.x, yi, b.z)), V((a.x, yi, a.z))], P)
        zc = (ZB(0) + ZT(0)) / 2; hz = ZT(0) - ZB(0); li = lambda x, z, w, h, mt, o=.006: m.caixa((x, s * (W(x) + o - .004), z), (w, .012, h), mt)
        portas = [d["vaos"][0][0] + .06, d["vaos"][0][1] - .04] + ([d["vaos"][1][1] - .04] if tipo == "seda" else [])
        for x in portas: li(x, zc - .02, .011, hz * .74, P)
        [li(x + (.16), ZT(x) - .17, .15, .026, K) for x in portas[1:]]; li(0, zc + hz * .11, 1.62, .012, K if tipo == "cupe" else T2); li(0, ZB(0) + .05, 1.9, .07, P); li(E[-1][0] - .30, zc + .06, .13, .055, tinta("seta", (1, .38, .05), .8)); li(E[0][0] + .22, zc + .10, .11, .055, tinta("lanterna", (.75, .03, .03), .8)); m.caixa((xa - .16, s * (W(xa) + .10), ZT(xa) + .09), (.10, .17, .11), P if tipo != "cupe" else T, (0, 0, s * 12)); m.tubo((xa - .14, s * W(xa) * .92, ZT(xa) + .01), (xa - .15, s * (W(xa) + .06), ZT(xa) + .06), .014, P, 5); li(-1.0 if tipo != "picape" else -.62, zc + .14, .10, .10, T2, .003)
    x1, x0 = E[-1][0], E[0][0]; za, zb = ZB(x1), ZT(x1); w = W(x1); lz = tinta("farol", (1, .95, .80), 5.0 if farol else 1.1); ve = tinta("freio", (1, .05, .04), 2.4 if farol else .7); br = tinta("placa", (.72, .73, .70), 0, .6); h = zb - za; am = tinta("seta", (1, .38, .05), .8)
    m.caixa((x1 + .012, 0, zb - h * .34), (.03, w * 1.84, h * .52), P)   # grade
    for k in range(5): m.caixa((x1 + .03, 0, zb - h * (.14 + k * .10)), (.012, w * 1.05, .010), K if tipo == "cupe" else CINZA())
    for k in range(9): m.caixa((x1 + .028, (k - 4) * w * .13, zb - h * .34), (.010, .008, h * .46), CINZA())
    for s in (-1, 1):
        zf = zb - h * .34; yf = s * w * .73
        if tipo == "seda": m.caixa((x1 + .025, yf, zf), (.03, w * .42, h * .36), P); [m.caixa((x1 + .045, yf + dy, zf + dz), (.014, a, b), lz) for dy, dz, a, b in ((0, h * .14, w * .38, .024), (0, -h * .14, w * .38, .024), (s * w * .18, 0, .024, h * .28))]; m.disco((x1 + .046, yf - s * .05, zf), h * .10, lz, 12, "x")
        else: m.disco((x1 + .032, yf, zf), h * .275, K, 18, "x"); m.tubo((x1, yf, zf), (x1 + .045, yf, zf), h * .25, P, 16); m.disco((x1 + .048, yf, zf), h * .22, lz, 16, "x"); m.disco((x1 + .050, yf + .02, zf + .02), h * .07, tinta("brilho", (1, 1, 1), 6 if farol else 1.6), 8, "x"); m.caixa((x1 + .035, s * w * .42, zf), (.02, w * .20, h * .16), am if tipo == "cupe" else CINZA()); m.caixa((x1 + .040, s * w * .42, zf), (.02, w * .17, h * .11), K)
    if tipo == "picape":   # para-choque de aço, guincho, ganchos, barra de luz, santantônio, caçamba
        m.caixa((x1 + .12, 0, za + .06), (.24, w * 1.9, .24), FERRO(), None, .9); m.caixa((x1 + .15, 0, za - .08), (.12, w * 1.2, .08), P); [m.tubo((x1 + .25, s * .42, za), (x1 + .25, s * .42, za + .09), .03, tinta("gancho", (.7, .08, .05)), 6) for s in (-1, 1)]; [m.caixa((x1 + .245, s * w * .66, za + .10), (.02, .10, .08), lz) for s in (-1, 1)]; [m.tubo((x1 + .10, s * .45, za + .16), (x1 + .16, s * .40, zb + .04), .024, P, 6) for s in (-1, 1)]; m.tubo((x1 + .16, -.40, zb + .04), (x1 + .16, .40, zb + .04), .024, P, 6)
        m.caixa((xt - .08, 0, zt + .10), (.07, 1.14, .075), P); [m.caixa((xt - .04, (k - 5.5) * .092, zt + .10), (.012, .070, .046), lz) for k in range(12)]; [m.tubo((xt - .10, s * .5, zt), (xt - .08, s * .5, zt + .08), .015, P, 5) for s in (-1, 1)]; m.caixa((-1.34, 0, zb + .005 + up * 0), (1.62, w * 1.55, .03), P)
        for x in (-.58, -.70): [m.tubo((x, s * .66, zb), (x - .04, s * .56, zb + .46), .035, P, 7) for s in (-1, 1)]; m.tubo((x - .04, -.56, zb + .46), (x - .04, .56, zb + .46), .035, P, 7)
        for s in (-1, 1): m.tubo((-.74, s * .56, zb + .46), (-1.40, s * .68, zb + .02), .030, P, 7); m.caixa((-1.34, s * w * .87, zb + .02), (1.70, .07, .05), P); m.tubo((.9, s * (W(0) + .06), ZB(0) + .0), (-.75, s * (W(0) + .06), ZB(0) + .0), .035, P, 7)
        m.tubo((xa - .05, -w * .8, ZT(xa)), (xa - .10, -w * .84, ZT(xa) + .34), .05, P, 7); m.caixa((x0 - .10, 0, ZB(x0) + .05), (.20, w * 1.9, .16), FERRO())
    else:
        pc = K if tipo == "cupe" else T; m.caixa((x1 + .055, 0, za + h * .16), (.10, w * 2.08, h * .20), pc); [m.caixa((x1 - .10, s * (w + .045), za + h * .16), (.36, .06, h * .19), pc) for s in (-1, 1)]; m.caixa((x1 - .02, 0, za - .06), (.20, w * 1.8, .07), P); m.caixa((x0 - .055, 0, ZB(x0) + .10), (.10, W(x0) * 2.08, .11), pc); [m.caixa((x0 + .10, s * (W(x0) + .045), ZB(x0) + .10), (.36, .06, .10), pc) for s in (-1, 1)]; m.caixa((x0 + .02, 0, ZB(x0) - .02), (.16, W(x0) * 1.7, .10), P)
        [m.tubo((x0 + .2, s * .52 + dy, ZB(x0) - .02), (x0 - .10, s * .52 + dy, ZB(x0) - .02), .034, K, 8) for s in (-1, 1) for dy in ((0, .08) if tipo == "cupe" else (0,))]
        if tipo == "cupe":   # faixas pretas no capô, tomada de ar, aerofólio e antena
            for s in (-1, 1):
                Xs = [2.10, 1.75, 1.2, .90]; [m.face([V((a, s * .10, ZT(a) + .004)), V((b, s * .10, ZT(b) + .004)), V((b, s * .34, ZT(b) + .004)), V((a, s * .34, ZT(a) + .004))], P) for a, b in zip(Xs, Xs[1:])]; m.caixa((1.30, s * .46, ZT(1.3) + .025), (.30, .12, .05), T, None, .7); m.caixa((1.46, s * .46, ZT(1.4) + .02), (.02, .10, .035), P)
            m.caixa((x0 + .10, 0, ZT(x0) + .05), (.20, W(x0) * 1.72, .05), T, (0, 14, 0)); m.tubo((1.35, W(1) * .8, ZT(1)), (1.30, W(1) * .8, ZT(1) + .62), .005, K, 4)
        else: m.caixa((1.35, 0, ZT(1.35) + .008), (1.05, .50, .016), T2, None, .9); [m.caixa((x1 + .02, s * w * .85, za + h * .02), (.10, .22, .06), P) for s in (-1, 1)]
    zr = ZT(x0) - .16; m.caixa((x0 - .012, 0, zr), (.02, W(x0) * 1.70, .21), P)
    for s in (-1, 1):
        y = s * W(x0) * .66
        if tipo == "picape": m.caixa((x0 - .02, s * W(x0) * .90, zr - .03), (.03, .13, .30), ve); m.caixa((x0 - .038, s * W(x0) * .90, zr + .03), (.012, .11, .07), am)
        else: m.caixa((x0 - .022, y, zr), (.02, .36, .135), K if tipo == "cupe" else P); m.caixa((x0 - .034, y, zr), (.016, .32, .095), ve) if tipo == "cupe" else [m.caixa((x0 - .036, y, zr + dz), (.014, .32, .022), ve) for dz in (-.042, 0, .042)]; m.caixa((x0 - .040, y - s * .10, zr), (.014, .07, .08), br)
    m.caixa((x0 - .10 if tipo != "picape" else x0 - .21, 0, ZB(x0) + (.22 if tipo != "picape" else .05)), (.016, .36, .12), br); m.caixa((x1 + (.112 if tipo != "picape" else .245), 0, za + .08), (.016, .36, .11), br)
    if tipo != "picape": m.caixa((0, 0, ZB(0) - .01), (3.6, 1.3, .08), P)
    else: m.caixa((0, 0, ZB(0) - .06), (3.9, .8, .14), P); [m.tubo((x, -.75, d["r"]), (x, .75, d["r"]), .06, FERRO(), 8) for x in d["eixos"]]
    ar = tinta("aro", (.60, .61, .62), 0, .3, .3) if tipo == "cupe" else tinta("aro2", (.33, .33, .34), 0, .35, .3); rod = [(roda_carro(d["roda"], d["r"], d["l"], ar), (x, s * (W(x) - d["l"] / 2 + (.075 if tipo == "picape" else .018)), d["r"])) for x in d["eixos"] for s in (-1, 1)]
    return m, rod, d["r"], [(x1, w * .73, zb - h * .34)]
MOTOS = dict(classica=dict(cor=(.020, .020, .024), r=.335, l=.15), trilheira=dict(cor=(.17, .27, .12), r=.335, l=.185), esportiva=dict(cor=(.50, .018, .035), r=.310, l=.145))
def moto(tipo, cor, farol, piloto):
    d = MOTOS[tipo]; m = Malha(); r = d["r"]; T = tinta("tanque", cor or d["cor"], 0, .22, .1); P, F, K, C = PRETO(), FERRO(), CROMO(), CINZA(); xf, xt = .72, -.70; es, tr = tipo == "esportiva", tipo == "trilheira"; lz = tinta("farol", (1, .95, .80), 5.0 if farol else 1.3); ve = tinta("freio", (1, .05, .04), 2.4 if farol else .8)
    topo = V((.40, 0, .98))
    for s in (-1, 1):
        y = s * .105; a, b = V((xf, y, r)), V((.43, y, 1.00)); meio = a.lerp(b, .48); m.tubo(a, meio, .030, K if tr or es else P, 8); m.tubo(meio, b, .038, P, 8); [m.tubo(meio.lerp(b, k * .07), meio.lerp(b, k * .07 + .03), .047, P, 8) for k in range(5 if tipo == "classica" else 1)]; m.tubo((xt, s * .12, r), (-.12, s * .10, .44), .032, F, 6); m.tubo((xt + .04, s * .15, r + .05), (-.42, s * .14, .78), .020, P, 6); [m.tubo(V((xt + .04, s * .15, r + .05)).lerp(V((-.42, s * .14, .78)), .22 + k * .10), V((xt + .04, s * .15, r + .05)).lerp(V((-.42, s * .14, .78)), .27 + k * .10), .037, K if tr else P, 8) for k in range(6)]; m.tubo((.02, s * .13, .40), (.06, s * .23, .40), .018, F, 6); m.cano([(.36, s * .05, .92), (.10, s * .09, .84), (-.45, s * .11, .80), (-.62, s * .08, .84)], .018, P); m.cano([(.36, s * .05, .86), (.28, s * .10, .45), (.05, s * .11, .28), (-.20, s * .10, .36), (-.42, s * .11, .80)], .020, P)
    m.caixa((.44, 0, 1.00), (.07, .28, .035), P); m.caixa((.50, 0, .84), (.07, .27, .035), P)
    m.caixa((.05, 0, .38), (.42, .22, .24), F, None, .85); [m.tubo((.03, s * .11, .38), (.03, s * .155, .38), .105, P if not es else C, 12) for s in (-1, 1)]; [m.tubo((-.13, s * .10, .40), (-.13, s * .145, .40), .065, F, 10) for s in (-1, 1)]; [m.tubo((.03, s * .155, .38), (.03, s * .163, .38), .05, C, 8) for s in (-1, 1)]
    for k in range(7): m.caixa((.10 + k * .012, 0, .52 + k * .030), (.23 - .008 * k, .235 if k < 5 else .19, .014), C if es else F, (0, 14, 0))   # aletas do cilindro
    m.caixa((.14, 0, .61), (.17, .16, .22), F if not es else CINZA(), (0, 14, 0)); m.caixa((-.10, 0, .60), (.20, .20, .17), P); m.caixa((.16, 0, .22), (.36, .20, .10), P, (0, -10, 0)); [m.caixa((.05 + i * .06, s * .104, .22 + i * .010), (.03, .008, .03), F) for i in range(5) for s in (-1, 1)]
    s = -1; ex = [(.24, s * .10, .60), (.34, s * .13, .48), (.30, s * .15, .26), (.02, s * .16, .20), (-.28, s * .17, .26)]; m.cano(ex, .024, K if tr else P); a, b = V((-.26, s * .18, .26)), V((-.72, s * .20, .44 if not es else .52)); m.tubo(a, b, .038, P if not es else C, 10, .058 if not es else .078); m.tubo(b, b + V((-.03, 0, .012)), .040, K, 8); m.caixa(tuple(a.lerp(b, .55) + V((0, s * .055, 0))), (.12, .012, .03), K, (0, 21, 0))
    m.tubo((-.10, .135, .30), (xt, .135, r + .055), .008, C, 4); m.tubo((-.10, .135, .40), (xt, .135, r - .055), .008, C, 4); m.tubo((xt, .125, r), (xt, .145, r), .085, C, 12); m.tubo((-.06, .13, .22), (-.16, .30, .015), .012, F, 5)
    def lofte(S, mat, n=10): m.pele([[V((x, w * math.cos(math.tau * k / n), z + h * math.sin(math.tau * k / n) * (1 if math.sin(math.tau * k / n) > 0 else .65))) for k in range(n)] for x, w, h, z in S], mat)
    lofte([(.38, .06, .05, .93), (.32, .13, .11, .94), (.18, .165, .15, .93), (.02, .155, .14, .92), (-.10, .10, .09, .90), (-.14, .06, .04, .88)], T); m.tubo((.16, 0, 1.07), (.16, 0, 1.095), .038, K, 10); [m.caixa((.13, q * .163, .90), (.20, .010, .07), CINZA() if not tr else P, (0, 6, 0)) for q in (-1, 1)]
    if es:   # carenagem angulosa, rabeta alta, farol em bico
        lofte([(-.08, .11, .03, .90), (-.25, .13, .045, .86), (-.42, .11, .05, .90)], P); lofte([(-.40, .10, .05, .95), (-.58, .09, .045, 1.02), (-.72, .05, .03, 1.09)], P)
        for q in (-1, 1): m.face([V((.40, q * .17, .94)), V((.10, q * .19, .90)), V((.14, q * .18, .66)), V((.38, q * .19, .60))], T); m.face([V((.36, q * .195, .86)), V((.16, q * .20, .84)), V((.20, q * .195, .70)), V((.36, q * .20, .66))], P); m.face([V((-.12, q * .12, .84)), V((-.62, q * .09, 1.00)), V((-.66, q * .06, .94)), V((-.20, q * .13, .70))], T); m.face([V((-.02, q * .15, .72)), V((-.22, q * .15, .66)), V((-.18, q * .13, .34)), V((-.04, q * .13, .36))], tinta("quadro", (.66, .67, .68), 0, .35))
        m.pele([[V((.50, y, z)) for y, z in ((-.13, 1.06), (.13, 1.06), (.12, .84), (-.12, .84))], [V((.66, y, z)) for y, z in ((-.09, .98), (.09, .98), (.06, .80), (-.06, .80))]], T); [m.face([V((.664, q * .085, .955)), V((.672, q * .012, .90)), V((.668, q * .012, .83)), V((.664, q * .055, .84))], lz) for q in (-1, 1)]; m.face([V((.50, -.10, 1.065)), V((.50, .10, 1.065)), V((.44, .08, 1.15)), V((.44, -.08, 1.15))], P)
    else:
        lofte([(-.08, .10, .035, .885), (-.22, .125, .045, .885), (-.42, .125, .05, .89), (-.62, .10, .045, .92), (-.70, .06, .03, .93)] if not tr else [(-.14, .09, .03, .89), (-.30, .105, .04, .89), (-.50, .10, .035, .91), (-.56, .06, .02, .91)], tinta("banco", (.035, .032, .034), 0, .9)); [m.caixa((-.16 - k * .075, 0, .932 + .002 * k), (.010, .20, .008), F) for k in range(6 if not tr else 4)]; q = V((.60, 0, .90)); m.tubo(q - V((.08, 0, 0)), q + V((.04, 0, 0)), .085, P, 14, .105); m.disco(q + V((.043, 0, 0)), .104, K, 18, "x"); m.disco(q + V((.047, 0, 0)), .090, lz, 18, "x"); m.disco(q + V((.050, .02, .025)), .028, tinta("brilho", (1, 1, 1), 6 if farol else 1.6), 8, "x")
        if not tr: [m.caixa((-.32, q * .13, .70), (.26, .02, .17), P, (0, -6, 0)) for q in (-1, 1)]
        else: [m.cano([(-.10, q * .09, .82), (-.30, q * .10, .62), (-.44, q * .09, .84), (-.24, q * .10, .70)], .011, P, 5) for q in (-1, 1)]
    def paralama(cx, cz, q, a0, a1, w, mt):
        n = 7; A = [math.radians(a0 + (a1 - a0) * k / n) for k in range(n + 1)]
        for a, b in zip(A, A[1:]):
            for y0, y1, d0, d1 in ((-w, -w * .5, -.02, 0), (-w * .5, w * .5, 0, 0), (w * .5, w, 0, -.02)): m.face([V((cx + (q + dd) * math.cos(t), y, cz + (q + dd) * math.sin(t))) for t, y, dd in ((a, y0, d0), (b, y0, d0), (b, y1, d1), (a, y1, d1))], mt)
    qf, qt = r * (1.10 if not tr else 1.30), r * (1.12 if not tr else 1.42); af, at = (35, 135) if not tr else (48, 142), (60, 165) if not tr else (62, 150); paralama(xf, r, qf, *af, .085, T if tr or es else P); paralama(xt, r, qt, *at, .085, T if tr else P)
    # tudo preso de verdade: varetas dos para-lamas, suporte do farol, setas, lanterna, placa, banco e escape
    pt = lambda cx, q, g, y: V((cx + q * math.cos(math.radians(g)), y, r + q * math.sin(math.radians(g)))); m.caixa((-.36, 0, .835), (.62, .19, .075), P); m.caixa((.13, 0, .775), (.20, .12, .15), P); m.caixa((.45, 0, .92), (.09, .20, .15), P)
    for q in (-1, 1):
        for g in ((60, 118) if not tr else (62, 125)): m.tubo((xf, q * .105, r), pt(xf, qf - .018, g, q * .082), .009, K if not tr else P, 5)
        m.tubo(pt(xf, .30, 116, q * .105), pt(xf, qf - .01, 116, q * .075), .014, P, 5); m.tubo((xt + .02, q * .125, r + .03), pt(xt, qt - .022, 140, q * .080), .010, P, 5); m.tubo((-.45, q * .11, .80), pt(xt, qt - .022, 72, q * .078), .014, P, 6); m.tubo((-.62, q * .08, .84), (xt - .06, q * .055, .855 if not es else 1.00), .016, P, 6); m.tubo((-.64, q * .06, .845), (xt + .02, q * .15, .84), .011, P, 5)
        m.tubo((.25, q * .08, .80), (.26, q * .185, .76), .016, P, 5)
        if not es: m.tubo((.46, q * .115, .90), (.57, q * .088, .90), .015, P, 6); m.tubo((.46, q * .115, .85), (.50, q * .13, .86), .012, P, 5)
    m.caixa((-.725, 0, .885 if not es else 1.045), (.10, .10, .05), P); m.cano([(-.70, 0, .86), (-.785, 0, .80), (-.795, 0, .70)], .016, P, 6); m.caixa((-.788, 0, .72), (.014, .15, .10), P, (0, -14, 0)); m.tubo((-.45, -.12, .78), (-.52, -.195, .40), .012, P, 5); m.tubo((.42, 0, .84), (.42, 0, 1.06), .040, P, 8)
    for q in (-1, 1): m.tubo((.42, q * .05, 1.00), (.44, q * .06, 1.05), .020, P, 6); m.tubo((.44, q * .05, 1.02), (.50, q * .05, 1.08), .016, P, 5)
    hb = [(.42, -.36, 1.13), (.42, -.18, 1.14), (.45, -.06, 1.04), (.45, .06, 1.04), (.42, .18, 1.14), (.42, .36, 1.13)]; m.cano([(x - .05 * (abs(y) > .1), y, z) for x, y, z in hb], .013, P if not tr else F)
    for q in (-1, 1): m.tubo((.37, q * .26, 1.135), (.37, q * .40, 1.13), .020, BORR(), 8); m.tubo((.41, q * .22, 1.13), (.44, q * .38, 1.12), .007, K, 5); m.tubo((.37, q * .24, 1.14), (.35, q * .33, 1.28), .012, P, 6); m.tubo((.345, q * .33, 1.29), (.360, q * .33, 1.29), .052, P, 12); m.tubo((.50, q * .13, .86), (.50, q * .20, .86), .013, P, 5); m.caixa((.50, q * .22, .86), (.05, .05, .045), tinta("seta", (1, .38, .05), .9)); m.caixa((xt + .02, q * .15, .84), (.05, .05, .045), tinta("seta", (1, .38, .05), .9)); m.tubo((.44, q * .05, 1.05), (.52, q * .05, 1.10), .042, P, 12); m.disco((.523, q * .05, 1.10), .036, C, 10, "x")
    m.caixa((-.76 if not es else -.74, 0, .90 if not es else 1.06), (.05, .13, .055), ve); m.caixa((-.80, 0, .70), (.012, .19, .13), tinta("placa", (.72, .73, .70), 0, .6), (0, -14, 0)); m.cano([(.40, .09, 1.05), (.55, .13, .95), (.66, .12, .55), (.70, .11, r)], .006, P, 4)
    if piloto:   # jaqueta, calça, botas, luvas e capacete fechado
        J, CJ, H = tinta("jaqueta", (.05, .05, .065), 0, .7), tinta("calca", (.07, .09, .15), 0, .9), tinta("capacete", (.62, .10, .08) if not es else (.80, .80, .82), 0, .22); lofte2 = lambda A, mt: m.pele([[c + V((dx * math.cos(math.tau * k / 8), dy * math.sin(math.tau * k / 8), 0)) for k in range(8)] for c, dx, dy in A], mt); lofte2([(V((-.28, 0, .92)), .12, .16), (V((-.22, 0, 1.10)), .12, .16), (V((-.08, 0, 1.34)), .13, .20), (V((-.02, 0, 1.44)), .09, .13), (V((0, 0, 1.49)), .05, .06)], J)
        for q in (-1, 1): m.tubo((-.05, q * .19, 1.38), (.10, q * .29, 1.16), .062, J, 8, .052); m.tubo((.10, q * .29, 1.16), (.33, q * .31, 1.15), .052, J, 8, .040); m.caixa((.37, q * .32, 1.15), (.09, .09, .08), P); m.tubo((-.24, q * .10, .95), (.16, q * .20, .84), .090, CJ, 8, .068); m.tubo((.16, q * .20, .84), (.00, q * .22, .46), .066, CJ, 8, .050); m.caixa((.05, q * .22, .42), (.26, .09, .10), P); m.caixa((-.02, q * .22, .50), (.12, .10, .12), P)
        lofte2([(V((.03, 0, 1.46)), .10, .09), (V((.03, 0, 1.52)), .155, .135), (V((.02, 0, 1.63)), .170, .145), (V((.0, 0, 1.73)), .140, .120), (V((-.01, 0, 1.78)), .070, .060)], H); m.pele([[V((x, y, z)) for x, y in ((.135, -.115), (.198, -.05), (.198, .05), (.135, .115))] for z in (1.575, 1.675)], VIDRO(), False); m.caixa((.17, 0, 1.51), (.07, .14, .07), H)
    ar = P if not es else P; rod = [(roda_moto(r, d["l"] * k, tr or tipo == "classica", tr or es, ar), (x, 0, r)) for x, k in ((xf, .9), (xt, 1.1))]; return m, rod, r, [(.66, 0, .90)]
class Veiculo:
    def __init__(s, tipo, cor=None, farol=False, piloto=False):
        s.tipo = tipo; s.moto = tipo in MOTOS; m, R, s.r, s.farois = moto(tipo, cor, farol, piloto) if s.moto else carro(tipo, cor, farol); s.raiz = bpy.data.objects.new(tipo, None); bpy.context.scene.collection.objects.link(s.raiz); s.corpo = m.objeto(tipo + "_corpo", s.raiz); s.rodas = []
        for i, (w, p) in enumerate(R): o = w.objeto(f"{tipo}_roda{i}", s.raiz); o.location = p; o.rotation_mode = "XYZ"; s.rodas.append(o)
    def poe(s, f, x, y, giro=0, andou=0, z=0, tomba=0):
        """andou = metros percorridos até aqui (gira as rodas); o corpo balança de leve na suspensão"""
        s.raiz.location = (x, y, z); s.raiz.rotation_euler = (math.radians(tomba), 0, math.radians(giro)); [s.raiz.keyframe_insert(k, frame=f) for k in ("location", "rotation_euler")]
        if andou: s.corpo.location.z = .006 * math.sin(andou * 2.3); s.corpo.rotation_euler.y = .004 * math.sin(andou * 1.7); [s.corpo.keyframe_insert(k, frame=f) for k in ("location", "rotation_euler")]
        for o in s.rodas: o.rotation_euler.y = andou / s.r; o.keyframe_insert("rotation_euler", frame=f)
if __name__ == "__main__" and "--" in sys.argv:
    a = sys.argv[sys.argv.index("--") + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True); c = bpy.context.scene; w = bpy.data.worlds.new("w"); c.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.62, .63, .66, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
    for e, rot in ((3.0, (48, 0, -35)), (1.4, (60, 0, 130))): l = bpy.data.lights.new("s", "SUN"); l.energy = e; o = bpy.data.objects.new("s", l); o.rotation_euler = [math.radians(v) for v in rot]; c.collection.objects.link(o)
    ch = Malha(); ch.face([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], tinta("chao", (.38, .38, .40), 0, .9)); ch.objeto("chao"); cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); c.collection.objects.link(cam); c.camera = cam; r = c.render; r.engine = "BLENDER_EEVEE"; r.resolution_x, r.resolution_y = 560, 340; c.view_settings.view_transform = "Standard"; c.eevee.taa_render_samples = 16; os.makedirs(a[0], exist_ok=True); K = {}
    for t in a[1:] or [*CARROS, *MOTOS]: K[t] = Veiculo(t, piloto=t == "esportiva"); K[t].poe(1, 0, 0)
    for t, v in K.items():
        for u in K.values(): [setattr(o, "hide_render", u is not v) for o in (u.corpo, *u.rodas)]
        for i, g in enumerate((-40, -90, -145)): D = 8.2 if not v.moto else 3.9; h = .75 if not v.moto else .72 + .15 * (t == "esportiva"); A = math.radians(g); cam.location = (D * math.cos(A), D * math.sin(A), h + D * .16); cam.data.lens = 55; cam.rotation_euler = (V((0, 0, h)) - cam.location).to_track_quat("-Z", "Y").to_euler(); r.filepath = os.path.join(a[0], f"{t}_{i}.png"); bpy.ops.render.render(write_still=True)
    print("PRONTO")

# Motor de movimento do elenco PS1: pose por ângulos + alvos para mãos e pés (cinemática inversa), molas e jeito de cada um.
# Usado por anima.py e cenarios_reels.py. Medidas dos alvos: "corpo" = metros do boneco antes da escala, frente = -Y; "mundo" = metros da cena.
import bpy, os, math, random, biblioteca
from elenco import NOVOS, moca, OLHOS, BOCAS
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
AQ = os.path.dirname(os.path.abspath(__file__)); V3 = Vector
sen = lambda x: math.sin(math.tau * x)
cos_ = lambda x: math.cos(math.tau * x)
def tl(f, ks, estalo=0):
    """valor na linha do tempo [(quadro, valor), ...] com entrada e saída suaves; estalo = passa do ponto e volta"""
    if f <= ks[0][0]: return ks[0][1]
    for (f0, v0), (f1, v1) in zip(ks, ks[1:]):
        if f <= f1: t = (f - f0) / (f1 - f0); return v0 + (v1 - v0) * (t * t * (3 - 2 * t) + estalo * math.sin(t * math.pi) * t)
    return ks[-1][1]
def tv(f, ks):
    """como tl, para pontos: curva que passa por todos sem parar em cada um"""
    if f <= ks[0][0]: return V3(ks[0][1])
    for i in range(len(ks) - 1):
        (f0, a), (f1, b) = ks[i], ks[i + 1]
        if f <= f1:
            t = (f - f0) / (f1 - f0); a, b = V3(a), V3(b); q = lambda j: V3(ks[max(0, min(len(ks) - 1, j))][1]); m0 = (b - q(i - 1)) * .5 if i else V3((0, 0, 0)); m1 = (q(i + 2) - a) * .5 if i + 2 < len(ks) else V3((0, 0, 0))
            return a * (2 * t ** 3 - 3 * t * t + 1) + m0 * (t ** 3 - 2 * t * t + t) + b * (3 * t * t - 2 * t ** 3) + m1 * (t ** 3 - t * t)
    return V3(ks[-1][1])
def degrau(f, ks): return [v for q, v in ks if q <= f][-1]
def ciclo(t, K):   # curva suave e fechada que passa por todos os valores de K
    n = len(K); t = (t % 1) * n; i = int(t); f = t - i; p0, p1, p2, p3 = (K[(i + k) % n] for k in (-1, 0, 1, 2)); return .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3)
def soma(P, **k):
    for n, g in k.items(): n = n.replace("_L", ".L").replace("_R", ".R"); P[n] = tuple(x + y for x, y in zip(P.get(n, (0, 0, 0)), g))
    return P
def rot(g): return Euler([math.radians(v) for v in g], "XYZ").to_matrix()
def quadro(a, b):   # base ortonormal: primeiro eixo = a, segundo = b endireitado
    a = V3(a).normalized(); b = V3(b); b = b - a * b.dot(a); b = b.normalized() if b.length > 1e-6 else a.orthogonal().normalized(); return Matrix((a, b, a.cross(b))).transposed()
def dobra(S, T, l1, l2, polo):   # dois ossos de S até T, junta puxada para o lado do polo
    d = V3(T) - S; L = max(abs(l1 - l2) + 1e-3, min(d.length, (l1 + l2) * .999)); u = d.normalized(); pl = V3(polo) - u * V3(polo).dot(u); pl = pl.normalized() if pl.length > 1e-5 else u.orthogonal().normalized()
    c = max(-1, min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))); return S + u * l1 * c + pl * l1 * math.sqrt(1 - c * c), S + u * L, pl

# jeito de cada um: energia dos gestos, corcunda, cabeça tombada, abertura dos pés, balanço dos braços, passada
JEITO = dict(ruan=(1.35, -3, 2, 1.2, 1.3, 1.1), davi=(.85, 8, -4, 1.0, .8, .95), hiro=(.7, 9, 3, .9, .6, .9), igor=(.6, 2, 0, 1.0, .5, 1.0), nero=(.9, -2, 5, 1.2, .8, 1.05), dante=(.9, -4, -5, 1.0, .9, 1.05), bruno=(.8, 6, 0, 1.35, .9, 1.0), agente=(1.0, -2, 0, 1.25, .9, 1.05), rael=(.9, 5, -2, 1.3, .8, 1.05),
    mel=(1.4, -2, 7, .75, 1.2, .9), clara=(1.2, -2, 5, .8, 1.1, .95), ambar=(1.15, 0, -6, .9, 1.1, 1.0), zoe=(1.2, 4, 6, 1.2, 1.2, .95), lis=(.75, 5, 5, .65, .6, .8), hera=(.65, 8, -6, .9, .6, .9), violeta=(.65, 5, 4, .75, .6, .9), iris=(.7, 6, 6, .7, .6, .9), raven=(1.1, 3, -4, 1.25, 1.0, 1.05), espia=(.9, -5, -5, .7, .8, 1.05),
    selene=(.6, -2, 4, .7, .5, .9), morgana=(.7, -4, -6, .9, .6, .95), scarlet=(.95, -4, 4, .75, .8, 1.0), luna=(.9, 4, -7, .9, .8, .95), nina=(1.0, 2, 3, 1.15, .9, 1.0), yumi=(.9, -3, -2, .9, .8, 1.0), lia=(.95, 0, 4, .9, .8, 1.0), nix=(.7, 7, 5, .85, .6, .9), leo=(.8, 6, -5, 1.05, .8, 1.0), alan=(1.1, 2, 6, 1.05, 1.1, 1.0), noah=(.7, 5, 3, 1.0, .6, .95), caio=(1.1, 3, 5, 1.0, 1.1, .95), theo=(.8, 4, -3, .8, .7, .95), enzo=(1.1, 1, 4, 1.0, 1.0, 1.0), ren=(.85, 5, -4, 1.1, .8, 1.0), kael=(1.15, 0, -4, 1.15, 1.1, 1.0), dario=(.8, 4, -5, 1.15, .7, 1.0), garoto=(.9, 3, -3, 1.0, .9, 1.0), garota=(1.1, -1, 4, .8, 1.0, .95), adm=(1.2, 0, 5, 1.05, 1.1, 1.0), adm_mascara=(1.1, 1, -4, 1.1, 1.0, 1.0), cavaleiro=(.6, -4, 0, 1.45, .55, 1.0))
def jeito(q): return dict(zip(("energia", "corcunda", "tomba", "abre", "braco", "passada"), JEITO.get(q, (1, 0, 0, 1, 1, 1))))
FASE = lambda q: random.Random(q).random()

MOLA = dict(cabeca=(15, .50), peito=(14, .60), quadril=(12, .7), braco=(13, .55), antebraco=(11, .45), mao=(9, .40), dedosA=(16, .6), dedosB=(14, .6), polegar=(15, .6), cab_c=(7, .35), cab=(8, .35))   # osso: (rapidez, amortecimento)
class Boneco:
    def __init__(s, quem, roupa, pos=(0, 0), giro=0, escala=1):
        cena = bpy.context.scene
        with bpy.data.libraries.load(biblioteca.modelo(quem, roupa)) as (de, para): para.objects = de.objects
        for o in para.objects: cena.collection.objects.link(o)
        s.quem = quem; s.a = [o for o in para.objects if o.type == "ARMATURE"][0]; s.a.location = (*pos, 0); s.a.rotation_euler.z = math.radians(giro); s.a.scale = [escala] * 3; s.e = escala; B = s.a.data.bones; s.moca = bool(moca(quem)) and "cab_c" in B; s.qz = B["cabeca"].head_local.z * escala
        s.ordem = []
        def desce(b): s.ordem.append(b.name); [desce(c) for c in b.children]
        for b in B:
            if not b.parent: desce(b)
        s.pai = {b.name: b.parent.name if b.parent else None for b in B}; s.C = {b.name: V3(b.head_local) for b in B}; s.F = {b.name: V3(b.tail_local) for b in B}
        s.R = {b.name: b.matrix_local.to_3x3() for b in B}; s.h = []; s.m = {}; s.j = jeito(quem); s.fase = FASE(quem); s.passo = 0; s.humano = "dedosA.L" in B; s.malhas = [o for o in para.objects if o.type == "MESH"]; s.casca = None
        for p in s.a.pose.bones: p.rotation_mode = "QUATERNION"
        if s.humano: s.hz = s.C["coxa.L"].z; s.hx = abs(s.C["coxa.L"].x); s.oz = s.C["braco.L"].z; s.ox = abs(s.C["braco.L"].x); s.l1 = (s.C["antebraco.L"] - s.C["braco.L"]).length; s.l2 = (s.C["mao.L"] - s.C["antebraco.L"]).length; s.c1 = (s.C["canela.L"] - s.C["coxa.L"]).length; s.c2 = (s.C["pe.L"] - s.C["canela.L"]).length
    def M(s): return s.a.matrix_basis.copy()
    def fk(s, Q, base, ombro):
        W, p = {}, {}
        for n in s.ordem:
            a = s.pai[n]; q = Q.get(n)
            if a is None: W[n] = q or Matrix.Identity(3); p[n] = s.C[n] + (base if n == "quadril" else V3((0, 0, 0)))
            else: W[n] = W[a] @ q if q else W[a]; p[n] = p[a] + W[a] @ (s.C[n] - s.C[a] + ombro.get(n, V3((0, 0, 0))))
        return W, p
    def ponta(s, n): return s.p[n] + s.W[n] @ (s.F[n] - s.C[n])
    def mundo(s, v): return s.M() @ V3(v)
    def onde(s, osso, ponta=1): return s.mundo(s.ponta(osso) if ponta else s.p[osso])
    def pose(s, f, P, dy=0, chao=True):
        """P: osso -> (rx, ry, rz) em graus nos eixos do boneco (rx negativo leva o membro para a frente).
        "pisa.L" = (x, y, altura, inclina, gira): pé preso naquele ponto do chão; inclina + = calcanhar sobe, - = ponta sobe
        "alvo.L" = dict(t=ponto do pulso ou função(boneco), em="corpo"|"mundo"|"peito", polo=lado do cotovelo, dedos=, palma=, polegar=direções da mão, w=peso, mola=)"""
        P = dict(P); cena = bpy.context.scene
        if s.humano:
            soma(P, peito=(s.j["corcunda"] * .6, 0, 0), cabeca=(-s.j["corcunda"] * .4, s.j["tomba"] * .6, 0))
        cx = P.get("cabeca", (0, 0, 0)); s.h.append(cx); ant = s.h[max(0, len(s.h) - 4)]
        if s.moca:   # cabelo comprido: compensa a inclinação da cabeça, atrasa no giro e balança com o vento
            pt = P.get("peito", (0, 0, 0)); dz_ = P.get("altura", 0) - getattr(s, "alt", 0); s.alt = P.get("altura", 0)
            for n, k in (("cab_c", 0), ("cab.L", .15), ("cab.R", .4)):
                v = P.get("vento", 1.5); P[n] = (-cx[0] * .7 - pt[0] * .5 + v * sen(f / 40 + k) + max(-16, min(16, dz_ * 420)), -(cx[1] + pt[1] * .6) * .75 + v * sen(f / 33 + k), (ant[2] - cx[2]) * .8)
        if "cauda0" in s.R and "queixo" not in s.R:   # cauda de raposa balança em onda
            for i in range(5): P.setdefault(f"cauda{i}", (3 * sen(f / 30 - i * .12), 0, (7 + P.get("rabo", 0)) * sen(f / (30 - P.get("rabo", 0)) - i * .12)))
        for L, k in ((".L", 1), (".R", -1)) if s.humano else ():   # mão: "punho" 0 = aberta e solta, 1 = fechada, -0.3 = dedos esticados
            c = P.get("punho" + L, .12 + .10 * sen(f / 70 + s.fase + (k > 0) * .4)); P.setdefault("dedosA" + L, (0, k * (13 + 62 * c), 0)); P.setdefault("dedosB" + L, (0, k * (20 + 75 * c), 0)); P.setdefault("polegar" + L, (0, k * 45 * max(0, c), 0)); P.setdefault("mao" + L, (0, 0, 0))
        solto = P.get("pernas", False)
        for n in [n for n in P if n in s.R and not isinstance(P[n], (int, float))]:   # mola
            base = n.split(".")[0]
            if base not in MOLA or (solto and base == "quadril"): continue
            w, z = MOLA[base]; x, v = s.m.get(n, (V3(P[n]), V3((0, 0, 0)))); alvo = V3(P[n])
            for _ in range(4): v = v + ((alvo - x) * w * w - v * 2 * z * w) / 96; x = x + v / 96
            s.m[n] = (x, v); P[n] = tuple(x)
        for L in (".L", ".R") if s.humano else ():   # a mão arrasta atrás do antebraço
            v = s.m["antebraco" + L][1] if "antebraco" + L in s.m else V3((0, 0, 0)); m = P["mao" + L]; P["mao" + L] = tuple(q - max(-28, min(28, u * .055)) for q, u in zip(m, v))
        Q = {n: rot(g) for n, g in P.items() if n in s.R and not isinstance(g, (int, float))}; om = {}
        for L in (".L", ".R") if s.humano else ():
            if "ombro" + L in P: om["braco" + L] = V3(P["ombro" + L])
        base = V3((P.get("lado", 0), P.get("recuo", 0), P.get("altura", 0) + dy)); s.passo = P.get("passo", 0)
        if s.humano and "pisa.L" in P: base = s._pernas(P, Q, base, om)
        elif chao and s.humano:   # poses soltas: o pé mais baixo encosta no chão
            W, p = s.fk(Q, base, om); base.z -= min((p["pe" + L] + W["pe" + L] @ (V3((s.C["pe" + L].x, y, 0)) - s.C["pe" + L])).z for L in (".L", ".R") for y in (.06, -.02, -.15))
        s.W, s.p = s.fk(Q, base, om)
        for L, k in ((".L", 1), (".R", -1)) if s.humano else ():
            if "alvo" + L in P: s._braco(P["alvo" + L], L, k, Q, f)
        s.W, s.p = s.fk(Q, base, om)
        for n in s.ordem:
            if n not in Q: continue
            b = s.a.pose.bones[n]; q = (s.R[n].inverted() @ Q[n] @ s.R[n]).to_quaternion(); u = s.m.get("q" + n)
            if u and u.dot(q) < 0: q.negate()
            s.m["q" + n] = q; b.rotation_quaternion = q; b.keyframe_insert("rotation_quaternion", frame=f)
        for n, d in [("quadril", base)] + list(om.items()): b = s.a.pose.bones[n]; b.location = s.R[n].inverted() @ d; b.keyframe_insert("location", frame=f)
    def _pernas(s, P, Q, base, om):
        alvo = {}; ar = max(0, base.z - P.get("altura", 0))   # pulo: os pés sobem junto
        for L, k in ((".L", 1), (".R", -1)):
            x, y, h, inc, gi = P["pisa" + L]; h += ar; r = s.C["pe" + L]; piv = V3((r.x, -.095 if inc > 0 else .065, 0)); We = Matrix.Rotation(math.radians(gi), 3, "Z") @ Matrix.Rotation(math.radians(inc), 3, "X"); alvo[L] = (V3((x, y, h)) + Matrix.Rotation(math.radians(gi), 3, "Z") @ V3((0, piv.y, 0)) + We @ (r - piv), We)
        W, p = s.fk(Q, base, om); lim = (s.c1 + s.c2) * .997; desce = 0
        for L in (".L", ".R"):   # se um pé apoiado não alcança, o quadril baixa
            if P["pisa" + L][2] > .02 or P.get("livre"): continue
            q, t = p["coxa" + L], alvo[L][0]; hh = math.hypot(q.x - t.x, q.y - t.y); desce = max(desce, q.z - t.z - math.sqrt(max(.01, lim * lim - hh * hh)))
        base = base - V3((0, 0, desce)); W, p = s.fk(Q, base, om); s.alvo_pe = alvo
        for L, k in ((".L", 1), (".R", -1)):
            c, j, e = "coxa" + L, "canela" + L, "pe" + L; T, We = alvo[L]; gi = P["pisa" + L][4]; ab = P.get("joelho", 0) * k; po = Matrix.Rotation(math.radians(gi * .7 + ab), 3, "Z") @ V3((0, -1, 0)); S = p[c]; E, T, pl = dobra(S, T, s.c1, s.c2, W["quadril"] @ V3((0, -.25, 0)) + po + V3((0, 0, .25)))
            r1, r2 = s.C[j] - s.C[c], s.C[e] - s.C[j]; W1 = quadro(E - S, pl) @ quadro(r1, (0, -1, 0)).transposed(); W2 = quadro(T - E, pl) @ quadro(r2, (0, -1, 0)).transposed(); pw = W[s.pai[c]]; Q[c] = pw.transposed() @ W1; Q[j] = W1.transposed() @ W2; Q[e] = W2.transposed() @ We
        return base
    def _braco(s, A, L, k, Q, f):
        c, j, m = "braco" + L, "antebraco" + L, "mao" + L; w = A.get("w", 1)
        if w <= .001: s.m.pop("alvo" + L, None); return
        t = A["t"](s) if callable(A["t"]) else V3(A["t"]); em = A.get("em", "corpo"); Mi = s.M().inverted(); g = lambda v: V3(v)
        if em == "mundo": t = Mi @ t; g = lambda v: (Mi.to_3x3() @ V3(v)).normalized()
        elif em == "peito": t = s.p["peito"] + s.W["peito"] @ (t - s.C["peito"]); g = lambda v: s.W["peito"] @ V3(v)
        if A.get("mola", em != "mundo"):   # o pulso chega com um resto de embalo
            x, v = s.m.get("alvo" + L, (t.copy(), V3((0, 0, 0))))
            for _ in range(4): v = v + ((t - x) * 400 - v * 2 * .62 * 20) / 96; x = x + v / 96
            s.m["alvo" + L] = (x, v); t = x
        S = s.p[c]; po = g(A.get("polo", (k * .5, .5, -1)))
        if w < 1: t = s.p[m].lerp(t, w); d = s.p[m] - S; e = s.p[j] - S; e = e - d * (e.dot(d) / max(1e-6, d.length_squared)); po = e.normalized().lerp(po, w) if e.length > .004 else po
        E, T, pl = dobra(S, t, s.l1, s.l2, po); r1, r2 = s.C[j] - s.C[c], s.C[m] - s.C[j]; W1 = quadro(E - S, pl) @ quadro(r1, (0, 1, 0)).transposed(); W2 = quadro(T - E, pl) @ quadro(r2, (0, 1, 0)).transposed()
        ex = {"dedos": V3((0, 0, -1)), "palma": V3((-k, 0, 0)), "polegar": V3((0, -1, 0))}; ks = [q for q in ("dedos", "polegar", "palma") if q in A]
        W3 = s.W[m] if w < 1 and len(ks) < 2 else W2 @ Q.get(m, Matrix.Identity(3))
        if len(ks) > 1: H = quadro(g(A[ks[0]]), g(A[ks[1]])) @ quadro(ex[ks[0]], ex[ks[1]]).transposed(); W3 = s.W[m].to_quaternion().slerp(H.to_quaternion(), w).to_matrix() if w < 1 else H
        pw = s.W[s.pai[c]]; Q[c] = pw.transposed() @ W1; Q[j] = W1.transposed() @ W2; Q[m] = W2.transposed() @ W3
    def rosto(s, f, olho, boca):
        s.a["olhos"], s.a["boca"] = OLHOS.index(olho), BOCAS.index(boca)
        for k in ("olhos", "boca"): s.a.keyframe_insert(f'["{k}"]', frame=f)
    # ---------- contato com a pele de outro boneco ----------
    def toque(s, osso, de, para, fora=("Orelha", "Dentro", "Bigode", "Nariz")):
        """raio na malha presa ao osso, na pose atual: devolve (ponto, normal) no mundo. de/para no espaço de repouso, relativos à cabeça do osso"""
        if s.casca is None: s.casca = {}
        if osso not in s.casca:
            V, F = [], []
            for o in s.malhas:
                g = o.vertex_groups.get(osso)
                if not g or o.name.startswith(fora): continue
                n = len(V); V += [V3(v.co) for v in o.data.vertices]; F += [tuple(n + i for i in q.vertices) for q in o.data.polygons]
            s.casca[osso] = BVHTree.FromPolygons(V, F)
        a, b = s.C[osso] + V3(de), s.C[osso] + V3(para); h = s.casca[osso].ray_cast(a, (b - a).normalized())
        if h[0] is None: h = (b, (a - b).normalized())
        M = s.M(); n = h[1] if h[1].dot(a - b) > 0 else -h[1]; return M @ (s.p[osso] + s.W[osso] @ (h[0] - s.C[osso])), (M.to_3x3() @ s.W[osso] @ n).normalized()

def pisca(f, olho, quando):
    for q in quando:
        if f == q or f == q + 3: return "meio"
        if q < f < q + 3: return "fechado"
    return olho
# ---------- ações ----------
def andar(f, ciclo_=26, amp=1.0, braco=1.0, alegre=0, b=None):
    """pé apoiado anda para trás na mesma velocidade do corpo: não desliza. b = boneco, para usar o jeito dele"""
    j = b.j if b else jeito(""); amp = amp * j["passada"]; braco = braco * j["braco"]; ab = j["abre"]; p = f / ciclo_; A, st = .235 * amp, .61; P = {"pernas": True, "passo": 2 * A / (st * ciclo_)}
    for L, d, k in ((".L", 0, 1), (".R", .5, -1)):
        u = (p + d) % 1
        if u < st: t = u / st; y = -A + 2 * A * t; h = 0; inc = tl(t, [(0, -20), (.16, 0), (.62, 0), (1, 34)])
        else: t = (u - st) / (1 - st); y = A - 2 * A * (t * t * (3 - 2 * t)) - .05 * math.sin(t * math.pi) * amp; h = (.075 + .03 * alegre) * math.sin(math.pi * t ** .8) * amp; inc = tl(t, [(0, 34), (.3, 40), (.72, -6), (1, -20)])
        P["pisa" + L] = (k * (.052 + .022 * ab), y, h, inc, k * 7 * ab)
        c = cos_(p + d); lag = cos_(p + d - .07); P["braco" + L] = (4 + 25 * c * braco, -k * (6 + 4 * ab + 5 * alegre), 0); P["antebraco" + L] = (-(17 + 20 * max(0, -lag) * braco + 22 * alegre), 0, k * 12); P["mao" + L] = (9 * cos_(p + d - .16) * braco, 0, 0)
        P["ombro" + L] = (0, .012 * c * braco, .005 * cos_(2 * p + .1))
    e = cos_(p - .305); v = cos_(2 * (p - .305)); P["lado"] = .024 * e; P["altura"] = -.030 + (.017 + .012 * alegre) * v
    P["quadril"] = (-3, -4.6 * e, -8 * cos_(p) * amp); P["peito"] = (3.5 - 1.6 * v, 5.4 * e, 14 * cos_(p) * amp); P["cabeca"] = (-1 + 2.6 * cos_(2 * (p - .36)), -1.6 * e + 1.5 * sen(f / 61), -5.5 * cos_(p) + 3 * sen(f / 47)); return P
Q_Y, Q_Z, Q_I = (-.17, .02, .24, .40, .36, .10, -.20, -.29), (0, 0, .03, .22, .40, .36, .20, .055), (-8, 0, 34, 72, 82, 48, 8, -12)   # corrida: contato, apoio, impulso, sai, recolhe, passa, joelho alto, desce
def correr(f, ciclo_=16, braco=1.0, b=None):
    j = b.j if b else jeito(""); p = f / ciclo_; am = j["passada"]; P = {"pernas": True, "passo": .205 * am * 8 / ciclo_}
    for L, d, k in ((".L", 0, 1), (".R", .5, -1)):
        u = p + d; P["pisa" + L] = (k * (.050 + .010 * j["abre"]), ciclo(u, Q_Y) * am, max(0, ciclo(u, Q_Z)), ciclo(u, Q_I), k * 4)
        c = cos_(u + .02); P["braco" + L] = (-4 + 46 * c * braco, -k * (17 + 5 * c), 0); P["antebraco" + L] = (-88 - 20 * cos_(u - .05), 0, k * (20 - 10 * c)); P["punho" + L] = .75; P["mao" + L] = (10 * cos_(u - .15), 0, 0); P["ombro" + L] = (0, .02 * c, .012 * cos_(2 * p + .2))
    e = cos_(p - .13); v = cos_(2 * (p - .13)); P["lado"] = .016 * e; P["altura"] = -.050 - .052 * v; P["quadril"] = (12, -4 * e, -12 * cos_(p)); P["peito"] = (7 + 3 * v, 6 * e, 25 * cos_(p)); P["cabeca"] = (-15 - 3.5 * cos_(2 * (p - .20)), -2.5 * e, -11 * cos_(p)); P["vento"] = 16; P["rabo"] = 10; P["joelho"] = 5; return P
def salto(f, ciclo_=16): return 0   # a fase no ar já está em correr
def parado(f, fase=0, peso=1, b=None):
    """em pé: o peso passa de uma perna para a outra, os pés ficam no lugar, o peito respira"""
    j = b.j if b else jeito(""); ab = j["abre"]; r = sen(f / 58 + fase); w = peso * math.tanh(2.4 * cos_(f / 170 + (fase % 1) * .22)); e = .7 + .3 * j["energia"]
    P = {"lado": .028 * w + .003 * sen(f / 37 + fase), "altura": -.016 - .005 * r, "recuo": .004 * sen(f / 51 + fase), "quadril": (-1.5 + .5 * r, -3.6 * w, 4 * w), "peito": (1 - 1.7 * r, 5.2 * w, -5 * w + 1.5 * sen(f / 83 + fase)), "cabeca": (.8 * r + 1.2 * sen(f / 41 + fase), -1.8 * w + 1.2 * sen(f / 67 + fase), 2.5 * sen(f / 91 + fase) * e), "joelho": 6}
    for L, k in ((".L", 1), (".R", -1)):
        q = k == peso; P["pisa" + L] = (k * (.068 + .034 * ab), .012 if q else -.055, 0, 0, k * (9 if q else 22)); P["braco" + L] = (3 * k + 1.6 * sen(f / 58 + fase + .1 * k), -k * (6 + 3 * ab + 1.4 * r), 0); P["antebraco" + L] = (-17 - 2.4 * sen(f / 58 + fase + .12) - (6 if not q else 0), 0, k * 12); P["ombro" + L] = (0, 0, .006 * r)
    return P
def sentar(P, q, abre=5, assento=.44, atras=.37, b=None, solto=0, f=0):
    """q 0 = em pé, 1 = sentado; assento = altura do banco no mundo a partir do pé do boneco; solto = pernas balançando sem chão"""
    e = b.e if b else 1; hz = b.hz if b else .954; z = assento / e + .078; v = math.sin(q * math.pi) if 0 < q < 1 else 0; P["recuo"] = P.get("recuo", 0) * (1 - q) + atras / e * tl(q, [(0, 0), (.75, 1), (1, 1)]) if not solto else 0; P["altura"] = P.get("altura", 0) * (1 - q) + (z - hz) * q; P["lado"] = P.get("lado", 0) * (1 - q); P["joelho"] = abre
    for L, k in ((".L", 1), (".R", -1)):
        x, y, h, inc, gi = P["pisa" + L]; s_ = sen(f / 30 + (k > 0) * .37)
        if solto: P["livre"] = True; P["pisa" + L] = (k * .085, -.36 - .07 * s_, z - .50 + .012 * s_, 24 + 12 * s_, k * 6)
        else: P["pisa" + L] = (x + (k * (.085 + abre * .004) - x) * q, y + ((-.05 if k > 0 else .02) - y) * q, .035 * v * (k > 0), inc, gi + (k * 9 - gi) * q)
    P["quadril"] = tuple(a * (1 - q) + c * q for a, c in zip(P["quadril"], (-7, 0, 0))); return soma(P, quadril=(24 * v, 0, 0), peito=(10 * q + 20 * v, 0, 0), cabeca=(-4 * q - 26 * v, 0, 0))
def maos_no_colo(P, b, w=1, abre=.02, lados=".L.R"):   # cada mão pousa na coxa, perto do joelho
    for L, k in ((".L", 1), (".R", -1)):
        if L not in lados: continue
        def t(s, L=L, k=k): c, j = s.p["coxa" + L], s.p["canela" + L]; d = (c - j).normalized(); up = V3((0, 0, 1)); up = (up - d * up.dot(d)).normalized(); return j + d * .125 + up * .098 + V3((k * abre, 0, 0))
        P["alvo" + L] = dict(t=t, polo=(k * 1.0, .5, -.35), dedos=(-k * .30, -1, -.16), palma=(0, -.12, -1), w=w, mola=False); P["punho" + L] = .08
    return P
def agachar(P, q, abre=16, b=None):
    hz = b.hz if b else .954; P["altura"] = P.get("altura", 0) * (1 - q) - (hz - .335 * hz) * q * 1.0; P["recuo"] = P.get("recuo", 0) * (1 - q) + .135 * q; P["lado"] = P.get("lado", 0) * (1 - q); P["joelho"] = 6 + abre * q
    for L, k in ((".L", 1), (".R", -1)): x, y, h, inc, gi = P["pisa" + L]; P["pisa" + L] = (x + (k * (.085 + abre * .0016) - x) * q, y + ((-.05 if k > 0 else .05) - y) * q, 0, inc + (6 if k > 0 else 26) * max(0, q - .4) / .6, gi + (k * 14 - gi) * q)
    P["quadril"] = tuple(a * (1 - q) + c * q for a, c in zip(P["quadril"], (18, 0, 0))); return soma(P, peito=(16 * q, 0, 0), cabeca=(-20 * q, 0, 0))
def dancar(f, passo=0, fase=0, bpm=12, b=None):
    """bpm = quadros por batida. 0 = braços no alto alternados, 1 = punhos rolando, 2 = passo ao lado com palma, 3 = ombros e peito"""
    j = b.j if b else jeito(""); e = j["energia"]; t = f / bpm + fase; l = math.sin(math.pi * t); lm = math.tanh(2 * l); q = cos_(t); am = .8 + .25 * e
    P = {"pernas": True, "lado": .062 * lm * am, "altura": -.062 - .030 * q * am, "quadril": (-3 + 3 * q, -7.5 * lm * am, 13 * l * am), "peito": (4 + 5 * cos_(t - .12) * am, 10 * lm * am, -17 * l * am), "cabeca": (-3 + 8 * cos_(t - .20) * am, -7 * math.sin(math.pi * (t - .14)) * am, 7 * l), "vento": 10, "rabo": 8, "joelho": 12}
    for L, k in ((".L", 1), (".R", -1)):
        livre = max(0, -k * l); P["pisa" + L] = (k * (.115 + (.075 * lm * k if passo == 2 else 0)), -.02 - .05 * livre, .085 * livre ** 1.5 * (1.3 if passo == 2 else 1), 26 * livre + 5 * max(0, q), k * (16 + 10 * livre)); P["ombro" + L] = (0, 0, .018 * max(0, k * lm) + .008 * q)
        if passo == 0: u = .5 + .5 * k * lm; r = sen(t * .5 + .1 * k); P["alvo" + L] = dict(em="peito", t=(k * (.30 + .05 * r), -.10 - .05 * u, (1.02 if not b else b.oz - .30) + .60 * u), polo=(k, .4, -.6), dedos=(k * .25 * r, -.15, 1) if u > .5 else (k * .2, -.7, .5), palma=(-k * .35, -1, 0)); P["punho" + L] = .15 + .5 * (1 - u)
        elif passo == 1: a = math.tau * t + (k > 0) * math.pi; P["alvo" + L] = dict(em="peito", t=(k * .055, -.27 + .055 * math.cos(a), (1.24 if not b else b.oz - .10) + .06 * math.sin(a)), polo=(k, .1, -.45), dedos=(-k, -.15, .05), palma=(0, 1, -.2)); P["punho" + L] = .9
        elif passo == 2: c = max(0, -cos_(t / 1)); P["alvo" + L] = dict(em="peito", t=(k * (.20 - .165 * c), -.26, (1.28 if not b else b.oz - .06) + .05 * c), polo=(k, .2, -.9), dedos=(-k * .15, -.55, 1), palma=(-k, -.1, 0)); P["punho" + L] = -.12
        else: P["braco" + L] = (-10 + 16 * k * l, -k * (20 + 14 * max(0, k * lm)), 0); P["antebraco" + L] = (-62 - 18 * k * l, 0, k * 22); P["punho" + L] = .55; P["ombro" + L] = (0, -.02 * k * l, .035 * max(0, math.sin(math.pi * t * 2 + (k > 0) * math.pi)))
    return P
def acenar(P, q, f, L=".L", rap=9, b=None):   # mão aberta ao lado do rosto, balança pelo antebraço; ombro sobe e o corpo acompanha
    k = 1 if L == ".L" else -1; s = sen(f / (rap * 1.25)); oz = b.oz if b else 1.42; ox = b.ox if b else .14
    P["alvo" + L] = dict(em="peito", t=(k * (ox + .175 + .050 * s), -.125, oz + .165 - .014 * abs(s)), polo=(k * .9, .25, -1), dedos=(k * (.10 + .42 * s), -.10, 1), palma=(-k * .12, -1, .05), w=q, mola=True); P["punho" + L] = -.14 * q + .1 * (1 - q); P["ombro" + L] = (0, 0, .020 * q)
    return soma(P, peito=(0, k * -4 * q, -k * 5 * q), cabeca=(0, k * (5 * q + 1.5 * s * q), 0))
def mirar(P, q=1, alvo=(0, -6, 1.3), b=None, recuo=0, baixa=0):
    """pistola nas duas mãos: pulso direito estendido na linha do alvo, a esquerda fecha por cima; pés em base de tiro. baixa 1 = arma apontada para o chão"""
    e = b.e if b else 1; oz = b.oz if b else 1.42; Mi = b.M().inverted() if b else Matrix.Identity(4); al = Mi @ V3(alvo); S = V3((-.02, -.36 + .06 * recuo, oz - .035 + .03 * recuo)).lerp(V3((-.03, -.22, oz - .36)), baixa); d = (al - S).normalized().lerp(V3((.10, -.55, -1)).normalized(), baixa); d = (d + V3((0, 0, .30 * recuo))).normalized(); lat = d.cross(V3((0, 0, 1))).normalized(); up = lat.cross(d)
    # d = cano; lat aponta para a esquerda da tela quando a frente é -Y
    P["alvo.R"] = dict(t=S, dedos=d, polegar=up, polo=(-.75, .25, -1), w=q); P["alvo.L"] = dict(t=S + V3((.075, .015, -.035)) + d * .015, dedos=(d + V3((-.62, 0, .05))).normalized(), polegar=up, polo=(.75, .25, -1), w=q); P["punho.R"] = P["punho.L"] = .12 + .72 * q
    for L, k in ((".L", 1), (".R", -1)): x, y, h, inc, gi = P["pisa" + L]; P["pisa" + L] = (x + (k * .135 - x) * q, y + ((-.13 if k > 0 else .10) - y) * q, h, inc, gi + ((-4 if k > 0 else -34) - gi) * q)
    P["altura"] = P.get("altura", 0) - .035 * q; P["joelho"] = 8; return soma(P, quadril=(3 * q, 0, -14 * q), peito=((7 - 6 * recuo) * q, 0, 4 * q), cabeca=((-6 - 5 * recuo) * q + 6 * baixa * q, 3 * q * (1 - baixa), 10 * q), **{"ombro_L": (0, 0, .012 * q), "ombro_R": (0, 0, .014 * q)})
def afagar(P, b, bicho, f, L=".R", q=1, rap=30, curso=(-.075, .035), alto=.0):
    """carinho: a palma acompanha a malha da cabeça do bicho, da testa à nuca, e levanta um pouco na volta. Pose do bicho antes"""
    k = 1 if L == ".L" else -1; u = (f / rap) % 1; vai = u < .62; t = u / .62 if vai else 1 - (u - .62) / .38; t = t * t * (3 - 2 * t); sobe = 0 if vai else .016 * math.sin((u - .62) / .38 * math.pi)
    cb = bicho.C["cabeca"]; ce = bicho.F["cabeca"].z - cb.z; y = curso[0] + (curso[1] - curso[0]) * t; pt, n = bicho.toque("cabeca", (0, y, .60), (0, y, 0)); D = pt - b.mundo(b.C["braco" + L]); D.z = 0; D.normalize(); D = (D - n * D.dot(n)).normalized()
    P["alvo" + L] = dict(em="mundo", t=pt + n * (.026 * b.e + sobe + alto) - D * .085 * b.e, dedos=D - n * .10, palma=-n, polo=(k * .8, .4, -.5), w=q, mola=False); P["punho" + L] = .02 + .16 * t; return P
def quatro(f, c=14, amp=1.0, pulo=0):   # trote: patas em diagonal
    P = {}
    for n, L, d in (("frente", ".L", 0), ("tras", ".R", .04), ("frente", ".R", .5), ("tras", ".L", .54)): a = math.tau * (f / c + d); P[n + L] = (26 * amp * math.sin(a), 0, 0); P[n + "2" + L] = ((-1 if n == "tras" else 1) * 34 * amp * max(0, math.cos(a)), 0, 0)
    P["quadril"] = (3 * sen(2 * f / c) * amp, 3 * sen(f / c) * amp, 4 * sen(f / c) * amp); P["peito"] = (-3 * sen(2 * f / c) * amp, -4 * sen(f / c) * amp, -7 * sen(f / c) * amp); P["cabeca"] = (5 * sen(2 * f / c + .2), 2 * sen(f / c), 4 * sen(f / c)); return rabinho(P, f)
def galope(f, c=12):   # corrida do cachorro: as patas de trás empurram juntas, o lombo dobra e estica
    P = {}; p = f / c
    for n, d in (("frente", 0), ("tras", .46)):
        for L, a in ((".L", 0), (".R", .09)): x = p + d + a; P[n + L] = (46 * sen(x) + (6 if n == "tras" else -4), 0, 0); P[n + "2" + L] = ((-1 if n == "tras" else 1) * 58 * max(0, cos_(x)), 0, 0)
    P["quadril"] = (15 * sen(p + .30), 0, 0); P["peito"] = (-20 * sen(p + .30), 0, 0); P["cabeca"] = (13 * sen(p + .38), 0, 0); P["altura"] = .055 * max(0, sen(p + .12)); return rabinho(P, f, 1.4, 6)
def rabinho(P, f, q=1, c=9):
    for i in range(5): P[f"rabo{i}"] = (0, 0, 13 * q * sen(f / c - i * .10))
    for L, k in ((".L", 0), (".R", .4)): P["orelha" + L] = (6 * sen(f / 21 + k), 10 * max(0, sen(f / 37 + k) - .8) * 5, 0)
    return P

def planta(P, b, f, L, ks, alt=.075, gira=0):
    """pés presos em pontos do mundo: ks = [(quadro, x, y), ...]; entre dois pontos diferentes o pé dá um passo"""
    x, y, h, inc = ks[-1][1], ks[-1][2], 0, 0
    for (f0, x0, y0), (f1, x1, y1) in zip(ks, ks[1:]):
        if f <= f1:
            t = max(0, min(1, (f - f0) / (f1 - f0))); s = t * t * (3 - 2 * t); x, y = x0 + (x1 - x0) * s, y0 + (y1 - y0) * s; h = alt * math.sin(math.pi * t) if (x0, y0) != (x1, y1) else 0; inc = 24 * h / alt * (1 - t); break
    v = b.M().inverted() @ V3((x, y, 0)); P["pisa" + L] = (v.x, v.y, h, inc, (12 if L == ".L" else -12) + gira); return P
def guarda_faca(b, f, at=0, P=None):
    """guarda de luta com faca; at -.6 = arma o golpe, 1 = estocada"""
    P = P or parado(f, b.fase, b=b); g = max(0, at); r = max(0, -at); oz = b.oz; bal = .012 * sen(f / 13)
    P["pisa.L"] = (.10, -.16 - .10 * g, 0, 0, 0); P["pisa.R"] = (-.13, .15, 0, 14 + 16 * g, -34); P["altura"] = -.095 - .035 * g + bal; P["recuo"] = -.10 * g + .05 * r; P["joelho"] = 10; P["lado"] = 0; P["quadril"] = (6, 0, -20 + 26 * g - 10 * r); P["peito"] = (9 + 8 * g, 0, -10 + 34 * g - 22 * r); P["cabeca"] = (-9 - 6 * g, 3, 24 - 46 * g + 26 * r)
    P["alvo.R"] = dict(t=V3((-.15, -.25, oz - .20 + bal)).lerp(V3((.03, -.44, oz - .08)), g).lerp(V3((-.27, .02, oz - .06)), r), polo=(-.8, .4, -.8), dedos=V3((.10, -1, -.35)).lerp(V3((.1, -1, -.1)), g), polegar=V3((.10, -.55, 1)).lerp(V3((.1, -1, .25)), g))
    P["alvo.L"] = dict(t=(.11 + .05 * g, -.21 + .14 * g, oz - .10 - .12 * g), polo=(.9, .3, -.7), dedos=(-.25, -.35, 1), palma=(-.5, -1, 0)); P["punho.R"] = .85; P["punho.L"] = .35; return P

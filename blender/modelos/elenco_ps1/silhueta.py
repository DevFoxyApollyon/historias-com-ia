# Corpo feminino do elenco (pedido do usuário, 28/12/2026): cintura mais fina, quadril e coxa mais cheios, em curva só, sem degrau.
# Vale para qualquer roupa: move os pontos já montados pela altura, então cinto, coldre e bolso acompanham. Criança fica como está.
# personagem.py já chama no fim. Arquivos prontos: blender -b -P silhueta.py -- <arquivo.blend> [<arquivo.blend> ...]
import bpy, sys, os, math
from mathutils import Vector
FORA = ("cabelo", "mecha", "franja", "fone", "cabeca", "rosto", "olho", "orelha")
def g(z, c, l): return math.exp(-((z - c) / l) ** 2)
def _raio(P, ang):   # até onde o contorno vai nesse ângulo
    d = Vector((math.sin(ang), -math.cos(ang))); return max((p.x * d.x + p.y * d.y for p in P if (p.x * d.x + p.y * d.y) > .9 * p.length), default=0)
def aneis_extra(T, mt, Z):   # mais cortes na altura da cintura: com dois anéis a curva saía reta
    import bmesh
    n = mt.inverted(); bm = bmesh.new(); bm.from_mesh(T.data)
    for z in Z: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n @ Vector((0, 0, z)), plane_no=(n.to_3x3() @ Vector((0, 0, 1))).normalized(), dist=1e-4)
    bm.to_mesh(T.data); bm.free()
def silhueta(arm):
    if arm.get("silhueta"): return False
    dz = arm.data.bones["peito"].head_local.z - .95; inv = arm.matrix_world.inverted()   # dz: quanto a perna cresceu
    M = [o for o in bpy.data.objects if o.type == "MESH" and any(m.type == "ARMATURE" and m.object == arm for m in o.modifiers) and not o.name.lower().startswith(FORA)]
    T = next((o for o in M if o.name.startswith("Tronco")), None); S = next((o for o in M if o.name.startswith("Saia")), None); justo = False
    if T:
        mt = inv @ T.matrix_world; zb = min((mt @ v.co).z for v in T.data.vertices); justo = abs(zb - dz - .744) < .004 or zb - dz < .56
        if S:
            topo = max((inv @ S.matrix_world @ v.co).z for v in S.data.vertices)
            if not justo and zb < topo - .05:   # blusa por cima da saia termina no quadril: comprida, ela escondia a saia e abria em sino
                a, b = topo - .045, 1.02 + dz; nt = mt.inverted()
                for v in T.data.vertices:
                    c = mt @ v.co
                    if c.z < b: c.z = a + (c.z - zb) / (b - zb) * (b - a); v.co = nt @ c
        aneis_extra(T, mt, [dz + z for z in (.85, .89, .93, .965, 1.0, 1.035, 1.12, 1.155)] + ([topo - .012] if S and justo else []))
    ax, ay, qx = (-.27, -.13, .10) if justo else (-.22, -.10, .075)   # roupa justa mostra mais a curva
    def cint(z): return g(z, 1.0, .10 if z > 1 else .085)
    for o in M:
        m = inv @ o.matrix_world; n = m.inverted(); G = {v.index: v.name for v in o.vertex_groups}
        for v in o.data.vertices:
            p = min(1, sum(w.weight for w in v.groups if G.get(w.group, "").split(".")[0] in ("peito", "quadril", "coxa")))
            if p <= 0: continue
            c = m @ v.co; z = c.z - dz
            c.x *= 1 + p * (ax * cint(z) + qx * g(z, .79, .085)); c.y *= 1 + p * (ay * cint(z) + .04 * g(z, .79, .085))
            v.co = n @ c
    if S and justo and T:   # a blusa entra por dentro do cós da saia
        ms = inv @ S.matrix_world; P = [(ms @ v.co).xy for v in S.data.vertices if (ms @ v.co).z > topo - .03]; nt = mt.inverted()
        for v in T.data.vertices:
            c = mt @ v.co
            if c.z < topo - .008 and c.xy.length > 1e-4: c.xy *= min(1, .94 * _raio(P, math.atan2(c.x, -c.y)) / c.xy.length); v.co = nt @ c
    barra(arm, M, dz, inv); arm["silhueta"] = 1; return True
def barra(arm, M, dz, inv):   # a barra da blusa solta passa por fora da calça: antes a calça ou a saia furava a barra e ela parecia rasgada
    T = next((o for o in M if o.name.startswith("Tronco")), None); C = [o for o in M if o.name.startswith(("Perna", "Quadril", "Shorts", "Saia"))]
    if not T or not any(o.name.startswith(("Quadril", "Shorts", "Saia")) for o in C): return
    mt = inv @ T.matrix_world; nt = mt.inverted(); zb = min((mt @ v.co).z for v in T.data.vertices)
    if zb - dz < .68 or abs(zb - dz - .744) < .004: return   # casaco comprido cobre a calça toda; corte justo (macacão, vestido) fica por dentro dela
    for o in C:   # a saia entra mais justa por baixo da blusa, para a barra não abrir em sino
        if o.name.startswith("Saia"):
            m = inv @ o.matrix_world; n = m.inverted()
            for v in o.data.vertices: c = m @ v.co; c.xy *= 1 - .13 * min(1, max(0, (c.z - zb + .08) / .08)); v.co = n @ c
    def contorno(L, m, a, b): V = [m @ v.co for v in L.vertices]; return [q.xy for e in L.edges for k in range(9) for q in (V[e.vertices[0]].lerp(V[e.vertices[1]], k / 8),) if a < q.z < b]
    antes = contorno(T.data, mt, zb - .001, zb + .05); P = []
    for o in C:   # pontos da calça na altura da barra, também no meio das arestas
        P += contorno(o.data, inv @ o.matrix_world, zb - .015, zb + .10)
    if not P: return
    for v in T.data.vertices:
        c = mt @ v.co
        if c.z > zb + .15 or c.xy.length < 1e-4: continue
        f = 1 - max(0, (c.z - zb - .06) / .05); r = c.xy.length; alvo = max(_raio(P, math.atan2(c.x, -c.y) + a) for a in (-.12, 0, .12)) + .009
        if alvo > r: c.xy *= 1 + (alvo / r - 1) * max(0, min(1, f)); v.co = nt @ c
    if any(o.name.startswith("Saia") for o in C):   # sobre a saia a blusa desce reta da cintura até a barra, sem sobrar em volta do quadril
        zc = 1.0 + dz; fim = contorno(T.data, mt, zc - .02, zc + .02); lim = [((mt @ v.co).z, v) for v in T.data.vertices]
        for z, v in lim:
            c = mt @ v.co
            if not zb - .001 < z < zc or c.xy.length < 1e-4: continue
            a = math.atan2(c.x, -c.y); u = (z - zb) / (zc - zb); alvo = (_raio(P, a) + .009) * (1 - u) + _raio(fim, a) * u; c.xy *= min(1, alvo / c.xy.length); v.co = nt @ c
    depois = contorno(T.data, mt, zb - .001, zb + .05)
    for o in M:   # cinto, fivela, bolso e corrente por cima da blusa saem junto com a barra
        if o is T or o in C: continue
        m = inv @ o.matrix_world; n = m.inverted(); G = {v.index: v.name for v in o.vertex_groups}
        for v in o.data.vertices:
            c = m @ v.co
            if c.xy.length < 1e-4 or not zb - .02 < c.z < zb + .11 or sum(w.weight for w in v.groups if G.get(w.group) == "quadril") < .5: continue
            a = math.atan2(c.x, -c.y); c.xy *= 1 + (max(1, _raio(depois, a) / max(1e-4, _raio(antes, a))) - 1) * min(1, 1 - max(0, (c.z - zb - .06) / .05)); v.co = n @ c
def femininas(): 
    from elenco import NOVOS, moca
    for a in [o for o in bpy.data.objects if o.type == "ARMATURE" and "peito" in o.data.bones]:
        q = a.name.split("_")[0]
        if q == "garota" or (q in NOVOS and moca(q) and not NOVOS[q]["crianca"]): yield a
if __name__ == "__main__" and "--" in sys.argv and os.path.basename(sys.argv[sys.argv.index("-P") + 1]) == "silhueta.py":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    for f in sys.argv[sys.argv.index("--") + 1:]:
        bpy.ops.wm.open_mainfile(filepath=os.path.abspath(f)); n = sum([silhueta(a) for a in list(femininas())])
        if n: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f), compress=True)
        print("SILHUETA", os.path.basename(f), n)

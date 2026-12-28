# Confere colisão do fone com cabeça/cabelo e crânio aparecendo por cima do cabelo.
# Uso: blender -b <cena ou personagem>.blend -P confere_colisao.py   (imprime COLISAO/CRANIO; nada impresso = limpo)
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
c = bpy.context.scene; dep = bpy.context.evaluated_depsgraph_get()
def arm(o): return o.parent if o.parent and o.parent.type == "ARMATURE" else next((m.object for m in o.modifiers if m.type == "ARMATURE"), None)
def bvh(o):
    e = o.evaluated_get(dep); me = e.to_mesh(); V = [e.matrix_world @ v.co for v in me.vertices]; F = [tuple(p.vertices) for p in me.polygons]; e.to_mesh_clear(); return BVHTree.FromPolygons(V, F), V
def nome(o): return o.name.split(".")[0]
G = {}
for o in c.objects:
    if o.type == "MESH" and arm(o): G.setdefault(arm(o), []).append(o)
passo = max(1, (c.frame_end - c.frame_start) // 12); print("PECAS", sorted({nome(o) for L in G.values() for o in L})[:60])
for a, L in G.items():
    fone = [o for o in L if nome(o).startswith("Fone")]; cab = [o for o in L if nome(o).startswith(("Cabeca", "Cabelo", "Franja", "Mecha", "Rosto", "Rabo", "Couro"))]
    pior = {}
    for f in range(c.frame_start, c.frame_end + 1, passo) if fone and cab else ():
        c.frame_set(f); dep = bpy.context.evaluated_depsgraph_get(); T = [(nome(o), bvh(o)[0]) for o in cab]
        for o in fone:
            b, V = bvh(o)
            for n, t in T:
                k = len(b.overlap(t))
                if k > pior.get((nome(o), n), (0, 0))[0]: pior[(nome(o), n)] = (k, f)
    for (x, y), (k, f) in pior.items(): print("COLISAO", a.name, x, "x", y, "faces", k, "quadro", f)
    pele = [o for o in cab if nome(o).startswith(("Cabeca", "Rosto"))]; cb = [o for o in cab if o not in pele]
    if pele and cb and "frente2.L" not in a.data.bones:   # raios vindos do alto e do alto-frente, no referencial do boneco em pé: o primeiro toque no topo tem de ser cabelo
        c.frame_set(c.frame_start); dep = bpy.context.evaluated_depsgraph_get(); Q = (a.matrix_world.to_3x3() @ a.pose.bones["cabeca"].matrix.to_3x3() @ a.data.bones["cabeca"].matrix_local.to_3x3().inverted()).normalized()
        tp, V = bvh(pele[0]); TC = [bvh(o)[0] for o in cb]; W = [Q.inverted() @ v for v in V]; z = max(v.z for v in W); x0, x1 = min(v.x for v in W), max(v.x for v in W); y0, y1 = min(v.y for v in W), max(v.y for v in W)
        for lado, d in (("cima", Vector((0, 0, -1))), ("frente", Vector((0, .8, -.6)).normalized()), ("tras", Vector((0, -.8, -.6)).normalized())):
            furo = n = 0
            for i in range(26):
                for j in range(26):
                    alvo = Vector((x0 + (x1 - x0) * (i + .5) / 26, y0 + (y1 - y0) * (j + .5) / 26, z - .03)); p = Q @ (alvo - d * 1.5); r = Q @ d; h = tp.ray_cast(p, r)
                    if h[0] is None or (Q.inverted() @ h[0]).z < z - .07: continue
                    n += 1; H = [q[3] for q in (t.ray_cast(p, r) for t in TC) if q[0]]; furo += not H or min(H) > h[3]
            if furo > n * .02: print("CRANIO", a.name, lado, f"{furo}/{n} pontos sem cabelo por cima")

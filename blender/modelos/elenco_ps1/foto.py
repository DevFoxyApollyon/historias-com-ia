# Foto 3x4 de um personagem, monstro ou bicho da biblioteca. Uso: blender -b -P foto.py -- <quem> [<quem> ...]
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import biblioteca
from mathutils import Vector
for quem in sys.argv[sys.argv.index("--") + 1:]:
    p = next((biblioteca.modelo(quem, r) for r in ("base", "ps1") if os.path.exists(biblioteca.modelo(quem, r))), biblioteca.trabalho(quem)); bpy.ops.wm.open_mainfile(filepath=p); c = bpy.context.scene
    for o in list(bpy.data.objects):
        if o.type in ("LIGHT", "CAMERA"): bpy.data.objects.remove(o)
    dg = bpy.context.evaluated_depsgraph_get(); Q = [o.matrix_world @ v.co for o in c.objects if o.type == "MESH" and not o.hide_render for v in o.evaluated_get(dg).data.vertices]
    a, b = (Vector([f(q[i] for q in Q) for i in range(3)]) for f in (min, max)); m, h = (a + b) / 2, max(b.z - a.z, (b.x - a.x) * 1.4)
    for e, rot in ((3.0, (55, 0, -35)), (1.4, (60, 0, 150))): l = bpy.data.lights.new("luz", "SUN"); l.energy = e; o = bpy.data.objects.new("luz", l); o.rotation_euler = [math.radians(v) for v in rot]; c.collection.objects.link(o)
    w = bpy.data.worlds.new("w"); c.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.22, .23, .27, 1); k = bpy.data.objects.new("foto", bpy.data.cameras.new("foto")); c.collection.objects.link(k); c.camera = k; k.data.lens = 70; k.location = m + Vector((h * .55, -h * 2.25, h * .10)); k.rotation_euler = (m - k.location).to_track_quat("-Z", "Y").to_euler()
    r = c.render; r.engine = "BLENDER_EEVEE"; r.resolution_x, r.resolution_y, r.resolution_percentage = 300, 400, 100; r.film_transparent = False; r.use_compositing = False; c.view_settings.view_transform = "Standard"; r.filepath = biblioteca.aba(biblioteca.tipo(quem), quem, "foto.png"); bpy.ops.render.render(write_still=True); print("FOTO", quem)

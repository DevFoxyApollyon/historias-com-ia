# Rua de cidade à noite (ref. TikTok @vicestrellaa), que era do ps1_real.py (26/12/2026), sem os bonecos.
# Prédios-caixa com janelas acesas em textura baixa, asfalto, calçada, poste com luz laranja, lua, outdoor, estrelas, neblina.
# Uso: blender -b -P rua_noite.py -- <pasta_saida>  -> rua_noite.png 270x480
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SAIDA = args[0] if args else "//cenarios"
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
TAU = math.tau

def cor(h):
    h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)

def imagem(nome, arr):
    """arr: linha 0 = topo da peça. RGB ou RGBA, valores sRGB 0..1."""
    h, w = arr.shape[:2]
    rgba = np.ones((h, w, 4), np.float32); rgba[..., :arr.shape[2]] = np.clip(arr, 0, 1)
    img = bpy.data.images.new(nome, w, h, alpha=True); img.pixels.foreach_set(rgba[::-1].ravel()); img.pack()
    return img

def material(nome, img, alfa=False, emis=0.25):
    m = bpy.data.materials.new(nome); nt = m.node_tree; p = nt.nodes.get("Principled BSDF")
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = img; t.interpolation = "Closest"  # pixel nítido do PS1
    nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    nt.links.new(t.outputs["Color"], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = emis
    p.inputs["Roughness"].default_value = 1.0; p.inputs["Specular IOR Level"].default_value = 0.0
    if alfa:
        nt.links.new(t.outputs["Alpha"], p.inputs["Alpha"]); m.surface_render_method = "DITHERED"
    m.use_backface_culling = False
    return m

def grade(w, h):
    yy, xx = np.mgrid[0:h, 0:w]
    u = (xx + 0.5) / w; v = 1 - (yy + 0.5) / h
    return u, v, xx, yy

def ruido(h, w, amp, seed, bloco=1):
    r = np.random.default_rng(seed).random((h // bloco + 1, w // bloco + 1))
    r = np.repeat(np.repeat(r, bloco, 0), bloco, 1)[:h, :w]
    return 1 + (r - 0.5) * amp

def rua_noite():
    """PS1_CENA=rua: rua de cidade à noite (ref. @vicestrellaa): prédios-caixa com janelas acesas em textura baixa,
    asfalto, calçada, poste com luz laranja, outdoor inventado, céu escuro com estrelas, neblina."""
    bg.inputs["Color"].default_value = (0.012, 0.014, 0.03, 1); bg.inputs["Strength"].default_value = 1.0
    rr = np.random.default_rng(21)
    def caixa(nome, loc, dim, img, emis=0.25, rep=(1, 1)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = nome; o.scale = dim
        bpy.ops.object.transform_apply(scale=True)
        bm = bmesh.new(); bm.from_mesh(o.data); uvl = bm.loops.layers.uv.verify()
        for f in bm.faces:  # UV de caixa: cada face mapeia a textura inteira (rep repete)
            nx, ny, nz = (abs(c) for c in f.normal)
            i, j = ((1, 2) if nx >= max(ny, nz) else (0, 2) if ny >= nz else (0, 1))
            for l in f.loops:
                co = l.vert.co; l[uvl].uv = ((co[i] / dim[i] + 0.5) * rep[0], (co[j] / dim[j] + 0.5) * rep[1])
        bm.to_mesh(o.data); bm.free()
        o.data.materials.append(material(nome, img, emis=emis)); return o
    def predio(seed, larg, alt):
        H_, W_ = 128, 64; a = np.zeros((H_, W_, 4), np.float32); a[..., 3] = 1
        r = np.random.default_rng(seed); tom = r.choice([0.14, 0.18, 0.22])
        a[..., :3] = np.array([tom, tom * 0.98, tom * 1.05]) * ruido(H_, W_, 0.25, seed, 2)[..., None]
        for y in range(4, H_ - 4, 8):
            for x in range(3, W_ - 3, 6):
                if r.random() < 0.35: a[y:y + 4, x:x + 3, :3] = cor(r.choice(["#f2c46a", "#e8d8a0", "#9ac0e8", "#f0a050"])) * r.uniform(0.8, 1.2)
                else: a[y:y + 4, x:x + 3, :3] = 0.05
        return imagem(f"predio{seed}", a)
    xs = -9.0
    while xs < 9:  # fileira de prédios atrás
        lg = rr.uniform(2.5, 4.5); al = rr.uniform(6, 16); y = rr.uniform(9, 12)
        caixa("predio", (xs + lg / 2, y + 5, al / 2), (lg, 3, al), predio(int(rr.integers(1e6)), lg, al), emis=1.0)
        xs += lg + rr.uniform(0.1, 0.6)
    ast = np.zeros((64, 64, 4), np.float32); ast[..., 3] = 1; ast[..., :3] = 0.07 * ruido(64, 64, 0.5, 3, 2)[..., None]
    ast[30:33, ::6, :3] = cor("#b8a860") * 0.7  # faixa
    caixa("asfalto", (0, 3, -0.05), (40, 14, 0.1), imagem("asfalto", ast), emis=0.0, rep=(10, 3.5))
    cal = np.zeros((32, 32, 4), np.float32); cal[..., 3] = 1; cal[..., :3] = 0.32 * ruido(32, 32, 0.2, 4, 2)[..., None]
    cal[::16, :, :3] *= 0.75; cal[:, ::16, :3] *= 0.75
    caixa("calcada", (0, -0.4, 0.05), (40, 3, 0.1), imagem("calcada", cal), emis=0.0, rep=(40, 3))
    # poste com luz laranja
    caixa("poste", (1.6, 0.6, 2.2), (0.08, 0.08, 4.4), imagem("poste", np.ones((4, 4, 3), np.float32) * 0.15), emis=0.0)
    caixa("lampada", (1.6, 0.25, 4.35), (0.25, 0.7, 0.12), imagem("lamp", np.broadcast_to(cor("#ffd08a"), (4, 4, 3)).copy()), emis=4.0)
    lz = bpy.data.lights.new("poste", "SPOT"); lz.energy = 900; lz.color = (1.0, 0.62, 0.3); lz.spot_size = math.radians(95); lz.spot_blend = 0.6
    lo = bpy.data.objects.new("poste", lz); cena.collection.objects.link(lo); lo.location = (1.6, 0.2, 4.2); lo.rotation_euler = (math.radians(18), math.radians(12), 0)
    lua = bpy.data.lights.new("lua", "SUN"); lua.energy = 0.9; lua.color = (0.55, 0.65, 1.0)
    lu = bpy.data.objects.new("lua", lua); cena.collection.objects.link(lu); lu.rotation_euler = (math.radians(60), 0, math.radians(150))
    # outdoor inventado (sem marca): lata vermelha + "letras" brancas
    od = np.zeros((48, 96, 4), np.float32); od[..., 3] = 1; od[..., :3] = cor("#1a3a8a")
    od[8:40, 10:26, :3] = cor("#c82830"); od[12:16, 10:26, :3] = cor("#e8e8e8")
    for i in range(6): od[16:30, 34 + i * 9:40 + i * 9, :3] = cor("#f0f0f0")
    od[34:38, 34:88, :3] = cor("#f0c040")
    caixa("outdoor", (-3.5, 13.0, 4.2), (3.2, 0.2, 1.6), imagem("outdoor", od), emis=1.6)
    # estrelas: plano bem atrás
    ce = np.zeros((128, 256, 4), np.float32); ce[..., 3] = 1; ce[..., :3] = cor("#05070f")
    pts = rr.integers(0, [128, 256], size=(160, 2)); ce[pts[:, 0], pts[:, 1], :3] = rr.uniform(0.5, 1, (160, 1))
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 30, 12), rotation=(math.radians(90), 0, 0)); ceu = bpy.context.object
    ceu.scale = (90, 45, 1); ceu.data.materials.append(material("ceu", imagem("ceu", ce), emis=1.0))
    # neblina: volume leve que esconde o fundo
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 8, 6)); nb = bpy.context.object; nb.scale = (40, 30, 14)
    mv = bpy.data.materials.new("neblina"); nt = mv.node_tree; nt.nodes.remove(nt.nodes["Principled BSDF"])
    vs = nt.nodes.new("ShaderNodeVolumeScatter"); vs.inputs["Density"].default_value = 0.06; vs.inputs["Color"].default_value = (0.35, 0.4, 0.6, 1)
    nt.links.new(vs.outputs[0], nt.nodes["Material Output"].inputs["Volume"]); nb.data.materials.append(mv)

mundo = bpy.data.worlds.new("mundo"); cena.world = mundo; bg = mundo.node_tree.nodes.get("Background")
rua_noite()
cam_d = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_d); cena.collection.objects.link(cam); cena.camera = cam
alvo = Vector((0.3, 1.5, 1.4)); cam.location = Vector((-0.6, -3.6, 1.25)); cam_d.lens = 28
cam.rotation_euler = (alvo - cam.location).to_track_quat("-Z", "Y").to_euler()
cena.render.engine = "BLENDER_EEVEE"; cena.eevee.taa_render_samples = 16
cena.render.resolution_x, cena.render.resolution_y = 270, 480; cena.render.filter_size = 0.6
cena.view_settings.view_transform = "AgX"
cena.render.image_settings.file_format = "PNG"
cena.render.filepath = os.path.join(SAIDA, "rua_noite.png"); bpy.ops.render.render(write_still=True)
print("ok rua_noite")

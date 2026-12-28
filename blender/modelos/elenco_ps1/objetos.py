# Um .blend por objeto, árvore, carro e moto em blender/biblioteca/, com foto. Cada arquivo guarda uma coleção com o nome da peça, pronta para reusar.
# Uso: blender -b -P objetos.py -- <nome>    lista: python objetos.py    todos: rodar uma vez por nome (um processo por peça)
# Objeto novo: escreva a função que desenha a peça na origem e ponha uma linha em OBJETOS (ou CARROS_/MOTOS_). Numa cena: biblioteca.traz("bicicleta", x, y, giro)
OBJETOS = dict(
    bicicleta="bicicleta(0, 0)", espantalho="espantalho(0, 0)", moinho="moinho(0, 0)", celeiro="celeiro(0, 0)", abobora="abobora(0, 0)", fardo_de_feno="fardo(0, 0)", pato="pato(0, 0, 0)",
    mochila="mochila_(0, 0, 0, 'vermelho')", livros="[livro_(0, 0, k * .029, m, g) for k, (m, g) in enumerate((('vermelho', 4), ('azul', -9), ('c_verde_metal', 14)))]", carteira_escolar="carteira(0, 0)",
    ponto_de_onibus="abrigo(0, 0)", poste="poste_vol(0, 0)", poste_jardim="poste_jardim(0, 0)", vaso="vaso_(0, 0)", saco_de_lixo="saco(0, 0)", garrafa="garrafa(0, 0)", cone="cone_(0, 0)", varal="varal(-1.6, 1.6, 0, 2.0)",
    vagao_de_trem="trem_v(0, 0, 1)", guitarra="guitarra_(0, 0, 'vermelho')", baixo="guitarra_(0, 0, 'azul', 0, True)", caixa_de_som="caixa_som(0, 0)", bateria="bateria_(0, 0)", lanterna_de_pedra="lanterna_pedra(0, 0)", pedra="rocha(0, 0, .5)",
    refletor_softbox="refletor(0, 0, 0)", refletor_lente="refletor(0, 0, 1)", camera_de_cinema="b_camera(0, 0)", casa="casa_frente(0, 0, 5, 5.2, 'creme')", junco="macico(modelo('taboa', [taboa(), taboa(), taboa()]), 16, .45)",
    estante_de_vidros="_grupo(em(2.17, -1.10, 0), estante_porao)", caldeira="_grupo(em(-1.95, -1.55, 0), caldeira_porao)", bancada_de_oficina="_grupo(em(-1.95, .15, 0), bancada_porao)",
    colchao_velho="colchao(1.35, -6.95)", cadeira_velha="cadeira_velha(0, 0, 0)", boneca="_grupo(em(0, 0, -.40), lambda: boneca(0, 0))", enguia="_bicho_fundo(1, z=.25)",
    faca="arma_('faca')", facao="arma_('facao')", pistola="arma_('pistola')", pincel="arma_('pincel')",
    **{"arvore_" + t: f"arvore_de('{t}', 0, 0)" for t in ("sakura", "bordo", "ipe", "jacaranda", "ginkgo", "betula", "salgueiro", "carvalho", "pinheiro")},
    **{"flor_" + t: f"macico(modelo_m('fl_{t}', [flor_de('{t}', .42), flor_de('{t}', .36), flor_de('{t}', .48)]), 16, .34)" for t in ("margarida", "girassol", "tulipa", "papoula", "lavanda", "rosa", "hortensia", "aranha")})
CARROS_ = dict(van="van_(0, 0)", onibus="onibus_vol(0, 0)", taxi_abandonado="taxi(0, 0)", seda_rua="carro_(0, 0, 0, 'vermelho')", seda_velho="carro_(0, 0, 0, 'creme', True)", cupe="v:cupe", seda="v:seda", picape="v:picape")
MOTOS_ = dict(classica="v:classica", trilheira="v:trilheira", esportiva="v:esportiva")
def aba_de(n): return "objetos" if n in OBJETOS else "carros" if n in CARROS_ else "motos"
TODOS = {**OBJETOS, **CARROS_, **MOTOS_}
import sys
if __name__ == "__main__" and "--" not in sys.argv: print("\n".join(TODOS))
elif __name__ == "__main__":
    import os, tempfile
    NOME = sys.argv[sys.argv.index("--") + 1]; AQ_ = os.path.dirname(os.path.abspath(__file__)); sys.argv = sys.argv[:sys.argv.index("--")] + ["--", "novo_x", tempfile.gettempdir()]; __file__ = os.path.join(AQ_, "anima.py")
    exec(compile(open(__file__, encoding="utf-8").read().split("\nQUEM_C = PLANO")[0], "anima.py", "exec")); QUEM_C = ""
    exec(compile(open(os.path.join(AQ, "cenarios_reels.py"), encoding="utf-8").read(), "cenarios_reels.py", "exec"))
    def arma_(tipo):   # a peça sai da mão: osso falso na origem, sem esqueleto no fim
        ar = bpy.data.objects.new("tmp", bpy.data.armatures.new("tmp")); cena.collection.objects.link(ar); bpy.context.view_layer.objects.active = ar; bpy.ops.object.mode_set(mode="EDIT"); e = ar.data.edit_bones.new("dedosA.R"); e.head, e.tail = (0, 0, 0), (0, 0, .1); bpy.ops.object.mode_set(mode="OBJECT")
        for o in na_mao(type("B", (), {"a": ar})(), tipo): o.modifiers.clear(); o.vertex_groups.clear(); o.parent = None
        bpy.data.objects.remove(ar)
    def macico(col, n, r):   # moita com cópias de verdade (instância por nós não serve para reusar nem para a foto)
        R = random.Random(4); O = list(col.objects)
        for i in range(n): q = O[i % len(O)]; o = bpy.data.objects.new(NOME, q.data); a, d = i * 2.4, r * math.sqrt((i + .3) / n); o.location = (math.cos(a) * d, math.sin(a) * d * .8, 0); o.rotation_euler.z = R.uniform(0, 6.28); o.scale = (R.uniform(.8, 1.15),) * 3; cena.collection.objects.link(o)
    antes = set(bpy.data.objects); faz = TODOS[NOME]
    if faz.startswith("v:"): sys.path.insert(0, os.path.join(AQ, "..", "veiculos")); from veiculos import Veiculo; Veiculo(faz[2:], farol=True)
    else:
        exec(faz)
        if TX: monta()
        if MASSAS or PINHOS: planta()
        if VASOS: folhas_de(VASOS, 120, "v_hera", "v_hera2", .055)
        if COPAS: folhas_de([(c, r) for c, r, _, _ in COPAS], 55, "v_hera", "v_hera2", .075)
    col = bpy.data.collections.new(NOME); novos = [o for o in cena.collection.objects if o not in antes]
    for o in novos: col.objects.link(o); cena.collection.objects.unlink(o)
    cena.collection.children.link(col); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); Q = []
    for o in novos:
        if o.type == "MESH": Q += [o.matrix_world @ Vector(c) for c in o.evaluated_get(dg).bound_box]
    a, b = (Vector([f(p[i] for p in Q) for i in range(3)]) for f in (min, max)); meio, raio = (a + b) / 2, (b - a).length / 2
    luz = bpy.data.collections.new("luz_da_foto"); cena.collection.children.link(luz)
    def poe_(n, d, rot=None): o = bpy.data.objects.new(n, d); luz.objects.link(o); o.rotation_euler = [math.radians(v) for v in rot or (0, 0, 0)]; return o
    for n, e, rot in (("sol", 3.2, (48, 0, -38)), ("contra", 1.2, (62, 0, 140))): l = bpy.data.lights.new(n, "SUN"); l.energy = e; poe_(n, l, rot)
    w = bpy.data.worlds.new("w"); cena.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.36, .37, .42, 1)
    me = bpy.data.meshes.new("piso"); k = raio * 14; me.from_pydata([(-k, -k, a.z - .002), (k, -k, a.z - .002), (k, k, a.z - .002), (-k, k, a.z - .002)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new("piso"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.10, .10, .12, 1); me.materials.append(m); poe_("piso", me)
    cam = poe_("foto", bpy.data.cameras.new("foto")); cena.camera = cam; cam.data.lens = 60; cam.data.clip_end = 2000; g = 90 if raio < 6 or NOME in ("moinho", "celeiro", "casa") else 60; frente = -55 if aba_de(NOME) != "objetos" else -65; d = raio * 3.7; A = math.radians(frente)
    cam.location = meio + Vector((math.cos(A) * d, math.sin(A) * d, d * .24)); cam.rotation_euler = (meio - cam.location).to_track_quat("-Z", "Y").to_euler()
    r = cena.render; r.engine = "BLENDER_EEVEE"; r.resolution_x = r.resolution_y = 320; cena.view_settings.view_transform = "Standard"; cena.eevee.taa_render_samples = 16; cena.frame_set(1)
    bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.file.pack_all(); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=biblioteca.aba(aba_de(NOME), NOME + ".blend"), compress=True)
    r.filepath = biblioteca.aba(aba_de(NOME), "fotos", NOME + ".png"); bpy.ops.render.render(write_still=True); print("PRONTO", NOME, "tamanho", [round(v, 2) for v in b - a])

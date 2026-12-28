# Efeitos de motor de jogo no Eevee: verniz (coat), chão molhado, luz baseada em imagem (HDR), partículas instanciadas, borrão de movimento, mapas de sombra finos, bruma com feixe de luz e brilho HDR.
# Carregado por anima.py depois de visual.py; aplica_efeitos() roda depois de aplica_visual(). Não mexe nas cenas c_g47_.
VERNIZ = (("c_vidro", 1.0, .03), ("c_loja", 1.0, .03), ("c_taxi", .55, .16), ("branco", .6, .10), ("azul", .6, .12), ("vermelho", .7, .10), ("verde_a", .5, .14), ("amarelo_f", .5, .16), ("vinho", .6, .12), ("laranja", .5, .16), ("c_verde_metal", .6, .14), ("c_tabua", .28, .24), ("madeira", .40, .20), ("c_onibus", .8, .08), ("c_maquina", .8, .06), ("couro", .5, .18), ("c_azulejo", .8, .06), ("c_lajota", .5, .12), ("marinho", .3, .25))   # começo do nome -> (camada, aspereza)
SECO = ("carpete", "palha", "folha", "copa")
def molhado(m, k):   # poças finas: verniz só onde a mancha de ruído manda
    nt = m.node_tree; p = nt.nodes["Principled BSDF"]; L = nt.links; g = nt.nodes.new("ShaderNodeNewGeometry"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = .75; n.inputs["Detail"].default_value = 4; r = nt.nodes.new("ShaderNodeMapRange"); r.inputs[1].default_value = .46; r.inputs[2].default_value = .60; r.inputs[4].default_value = k
    L.new(g.outputs["Position"], n.inputs["Vector"]); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], p.inputs["Coat Weight"]); p.inputs["Coat Roughness"].default_value = .06; p.inputs["Coat IOR"].default_value = 1.33
mat_pbr = mat
def mat(arq, rep=1, emis=0.0):
    m = mat_pbr(arq, rep, emis)
    if PLANO.startswith(("c_g47_", "modelo_")) or m.get("verniz"): return m
    m["verniz"] = 1; p = m.node_tree.nodes.get("Principled BSDF"); v = next((v for v in VERNIZ if arq.startswith(v[0])), None)
    if p and v and not any(k in arq for k in SECO): p.inputs["Coat Weight"].default_value = v[1]; p.inputs["Coat Roughness"].default_value = v[2]
    if p and TEMA_[0] in ("cinza", "chuva", "nublado", "noite", "dia") and any(k in arq for k in ("asfalto", "concreto", "rachado")): molhado(m, .9 if TEMA_[0] in ("chuva", "noite") else .6)
    if p and not emis and not arq.startswith("v_"): sujeira(m, p)
    return m
def sujeira(m, p):   # ruído procedural em duas escalas (quebra a repetição da textura) + oclusão de ambiente nos cantos
    nt = m.node_tree; L = nt.links; s = p.inputs["Base Color"]
    if not s.links: return
    de = s.links[0].from_socket; g, n1, n2, ad, mr, mx, ao = (nt.nodes.new("ShaderNode" + k) for k in ("NewGeometry", "TexNoise", "TexNoise", "Math", "MapRange", "Mix", "AmbientOcclusion")); n1.inputs["Scale"].default_value = .55; n1.inputs["Detail"].default_value = 3; n2.inputs["Scale"].default_value = 6.5; n2.inputs["Detail"].default_value = 2; ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = .35
    mr.inputs[1].default_value = .42; mr.inputs[2].default_value = .92; mr.inputs[3].default_value = .80; mr.inputs[4].default_value = 1.14; ao.inputs["Distance"].default_value = .45; ao.samples = 8; mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.clamp_result = False; mx.inputs[0].default_value = 1
    L.new(g.outputs["Position"], n1.inputs["Vector"]); L.new(g.outputs["Position"], n2.inputs["Vector"]); L.new(n2.outputs[0], ad.inputs[0]); L.new(n1.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], mx.inputs[7]); L.new(de, mx.inputs[6]); a2, es = nt.nodes.new("ShaderNodeMix"), nt.nodes.new("ShaderNodeMapRange"); a2.data_type = "RGBA"; a2.blend_type = "MULTIPLY"; a2.inputs[0].default_value = 1; es.inputs[1].default_value = .15; es.inputs[2].default_value = .95; es.inputs[3].default_value = .42; es.inputs[4].default_value = 1
    L.new(ao.outputs["AO"], es.inputs[0]); L.new(mx.outputs[2], a2.inputs[6]); L.new(es.outputs[0], a2.inputs[7]); L.new(a2.outputs[2], s)
# ---------- reflexo planar ----------
REFLEXO = dict(margem=(-14, 14, 3.0, 45, -.32), plataforma=(-6, 6, -4, 2.2, 0), mercado=(-5, 5, -4, 18, 0), vagao=(-1.6, 1.6, -3.5, 9, 0), rua=(-2, 4, -5, 20, 0), ponto=(-6, 6, -6, 2.4, 0))   # x0, x1, y0, y1, altura
def reflexo_planar(lugar):
    L_ = [(max(-14, min(l[0] for l in LAGOS)), min(14, max(l[1] for l in LAGOS)), min(l[2] for l in LAGOS), max(l[3] for l in LAGOS), LAGOS[0][4])] if PLANO.startswith("c_") and LAGOS else [REFLEXO[lugar]] if lugar in REFLEXO else []
    for x0, x1, y0, y1, z in L_: d = bpy.data.lightprobes.new("ReflexoPlanar", "PLANE"); d.influence_distance = .08; d.clip_start = .02; o = bpy.data.objects.new("ReflexoPlanar", d); o.location = ((x0 + x1) / 2, (y0 + y1) / 2, z + .002); o.scale = ((x1 - x0) / 2, (y1 - y0) / 2, 1); cena.collection.objects.link(o)
# ---------- luz baseada em imagem ----------
def ibl(tema):
    w = cena.world
    if not w or not w.use_nodes: return
    ce = TEMAS.get(tema, (None,))[0]; n = "estudio" if not ce else (CEU.get(ce) or ce[2:])[4:]; q = os.path.join(biblioteca.TEXTURAS, f"ibl_{n}.hdr"); nt = w.node_tree; bg = nt.nodes["Background"]; cor = list(bg.inputs[0].default_value)
    if not os.path.exists(q): return
    e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(q, check_existing=True); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.clamp_result = False; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = cor
    lp = nt.nodes.new("ShaderNodeLightPath"); f = nt.nodes.new("ShaderNodeMix"); f.data_type = "RGBA"; f.inputs[7].default_value = cor; L = nt.links; L.new(e.outputs[0], mx.inputs[6]); L.new(lp.outputs["Is Camera Ray"], f.inputs[0]); L.new(mx.outputs[2], f.inputs[6]); L.new(f.outputs[2], bg.inputs[0]); w.sun_threshold = 0   # a câmera continua vendo a cor lisa
# ---------- partículas ----------
PART = dict(poente=(200, .0045, (1, .62, .26), 4.5, (.05, 0, .035), .5, 0), noite=(70, .014, (.95, 1, .35), 16, (0, 0, .02), 1.3, 1), breu=(150, .005, (.62, .74, 1), 2.2, (.02, 0, -.02), .5, 0), dentro=(90, .0045, (1, .88, .66), 3.0, (.02, .01, -.015), .45, 0), agua=(260, .007, (.55, 1, .95), 3.5, (0, 0, .06), .5, 0), dia=(90, .0042, (1, .90, .70), 1.8, (.06, 0, .01), .5, 0), fogo=(150, .008, (1, .36, .08), 26, (.05, 0, .55), .7, 1))   # quantos, raio, cor, brilho, vento, redemoinho, pisca
def particulas(tipo, caixa_=(-2.6, 2.6, -2.6, 6.5, .05, 3.0)):   # nós de geometria: a placa de vídeo desenha uma esfera só, repetida em cada ponto
    n, raio, cor, brilho, vento, rede, pisca = PART[tipo]; R = random.Random(12); x0, x1, y0, y1, z0, z1 = caixa_
    me = bpy.data.meshes.new("Particulas"); me.from_pydata([(R.uniform(x0, x1), R.uniform(y0, y1), R.uniform(z0, z1)) for _ in range(n)], [], []); o = bpy.data.objects.new("Particulas", me); cena.collection.objects.link(o); o.visible_shadow = False
    m = bpy.data.materials.new("particula"); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (0, 0, 0, 1); p.inputs["Emission Color"].default_value = (*cor, 1); p.inputs["Emission Strength"].default_value = brilho
    g = bpy.data.node_groups.new("Particulas", "GeometryNodeTree"); g.interface.new_socket("G", in_out="INPUT", socket_type="NodeSocketGeometry"); g.interface.new_socket("G", in_out="OUTPUT", socket_type="NodeSocketGeometry"); N_ = g.nodes; L = g.links; nv = lambda t, op=None: (lambda k: (setattr(k, "operation", op) if op else None, k)[1])(N_.new(t))
    en, sa, tp, po, sp, ip, es, sm = (nv(t) for t in ("NodeGroupInput", "NodeGroupOutput", "GeometryNodeInputSceneTime", "GeometryNodeInputPosition", "GeometryNodeSetPosition", "GeometryNodeInstanceOnPoints", "GeometryNodeMeshIcoSphere", "GeometryNodeSetMaterial")); es.inputs["Radius"].default_value = raio; sm.inputs["Material"].default_value = m; seg = tp.outputs["Seconds"]
    ve = nv("ShaderNodeVectorMath", "SCALE"); ve.inputs[0].default_value = vento; L.new(seg, ve.inputs["Scale"]); no = nv("ShaderNodeTexNoise"); no.noise_dimensions = "4D"; no.inputs["Scale"].default_value = .8; no.inputs["Detail"].default_value = 1; tw = nv("ShaderNodeMath", "MULTIPLY"); tw.inputs[1].default_value = .35; L.new(seg, tw.inputs[0]); L.new(tw.outputs[0], no.inputs["W"]); L.new(po.outputs[0], no.inputs["Vector"])
    me_ = nv("ShaderNodeVectorMath", "SUBTRACT"); me_.inputs[1].default_value = (.5, .5, .5); L.new(no.outputs["Color"], me_.inputs[0]); am = nv("ShaderNodeVectorMath", "SCALE"); am.inputs["Scale"].default_value = rede; L.new(me_.outputs[0], am.inputs[0]); so = nv("ShaderNodeVectorMath", "ADD"); L.new(ve.outputs[0], so.inputs[0]); L.new(am.outputs[0], so.inputs[1])
    ix, rv, a1, a2, sn, ab, mu = nv("GeometryNodeInputIndex"), nv("FunctionNodeRandomValue"), nv("ShaderNodeMath", "MULTIPLY"), nv("ShaderNodeMath", "MULTIPLY_ADD"), nv("ShaderNodeMath", "SINE"), nv("ShaderNodeMath", "MULTIPLY_ADD"), nv("ShaderNodeMath", "MULTIPLY"); rv.data_type = "FLOAT"; mi, ma = [i for i in rv.inputs if i.type == "VALUE" and i.name in ("Min", "Max")][:2]; mi.default_value, ma.default_value = .45, 1.5
    a1.inputs[1].default_value = 2.4; L.new(ix.outputs[0], a1.inputs[0]); a2.inputs[1].default_value = 3.2; L.new(seg, a2.inputs[0]); L.new(a1.outputs[0], a2.inputs[2]); L.new(a2.outputs[0], sn.inputs[0]); ab.inputs[1].default_value = .5 if pisca else .12; ab.inputs[2].default_value = .55 if pisca else .9; L.new(sn.outputs[0], ab.inputs[0]); L.new(next(s for s in rv.outputs if s.type == "VALUE"), mu.inputs[0]); L.new(ab.outputs[0], mu.inputs[1])
    L.new(en.outputs[0], sp.inputs["Geometry"]); L.new(so.outputs[0], sp.inputs["Offset"]); L.new(sp.outputs[0], ip.inputs["Points"]); L.new(es.outputs[0], ip.inputs["Instance"]); L.new(mu.outputs[0], ip.inputs["Scale"]); L.new(ip.outputs[0], sm.inputs["Geometry"]); L.new(sm.outputs[0], sa.inputs[0]); o.modifiers.new("Particulas", "NODES").node_group = g
SEM_PART = ("espelho", "mirante", "piscina", "galho"); DENTRO_ESC = ("breu", "escuro", "penumbra", "terror", "pb", "vermelho")
def sem_cintilar():
    """textura pontuda vista de longe cintila quando a câmera anda: de 3,5 m a 8 m o pixel duro vira textura filtrada e o relevo enfraquece"""
    def boneco(o): return any(m.type == "ARMATURE" for m in o.modifiers) or (o.parent and (o.parent.type == "ARMATURE" or boneco(o.parent)))
    fora = {m.name for o in bpy.data.objects if o.type == "MESH" and boneco(o) for m in o.data.materials if m}
    for m in bpy.data.materials:
        if m.name in fora or not m.use_nodes or m.name.startswith(("tv_", "c_tv")): continue
        nt = m.node_tree; T = [n for n in nt.nodes if n.type == "TEX_IMAGE" and n.interpolation == "Closest" and n.outputs[0].links]; B = [n for n in nt.nodes if n.type in ("BUMP", "NORMAL_MAP")]
        if not T: continue
        cd, mr = nt.nodes.new("ShaderNodeCameraData"), nt.nodes.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHSTEP"; mr.inputs[1].default_value, mr.inputs[2].default_value = 3.5, 8; nt.links.new(cd.outputs["View Distance"], mr.inputs[0])
        for t in T:
            l = nt.nodes.new("ShaderNodeTexImage"); l.image = t.image; l.interpolation = "Linear"; l.extension = t.extension; de = t.inputs[0].links[0].from_socket if t.inputs[0].links else None; de and nt.links.new(de, l.inputs[0]); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; nt.links.new(mr.outputs[0], mx.inputs[0]); V = [k.to_socket for k in t.outputs[0].links]; nt.links.new(t.outputs[0], mx.inputs[6]); nt.links.new(l.outputs[0], mx.inputs[7]); [nt.links.new(mx.outputs[2], v) for v in V]
        for b in B:
            f = nt.nodes.new("ShaderNodeMapRange"); k = b.inputs["Strength"].default_value; f.inputs[3].default_value, f.inputs[4].default_value = k, k * .2; nt.links.new(mr.outputs[0], f.inputs[0]); nt.links.new(f.outputs[0], b.inputs["Strength"])
def aplica_efeitos(tema):
    lugar = CENAS[QUEM_C][0] if PLANO.startswith("c_") else ""; ce = TEMAS.get(tema, (None,))[0]; ibl(tema); e = cena.eevee; r = cena.render
    if lugar and lugar not in SEM_PART: particulas("fogo" if lugar == "fogo" else "agua" if tema in ("agua", "fundo") else "poente" if tema in POENTE else "noite" if tema == "noite" else "dia" if ce else "breu" if tema in DENTRO_ESC else "dentro")
    if lugar: nevoa(.0035 if ce else .010, (.92, .95, 1) if ce else (1, .95, .88))   # só entra onde ainda não havia bruma
    for l in bpy.data.lights:   # mapa de sombra na resolução máxima; lâmpada desenha halo na bruma
        l.shadow_maximum_resolution = .001 if l.type == "SUN" else .002; l.use_shadow_jitter = l.type != "SUN"
        if l.type == "SUN": l.specular_factor = min(l.specular_factor, .10 if lugar == "cobertura" else .3); l.volume_factor = .3 if lugar == "cobertura" else l.volume_factor   # sol de frente: a névoa não pode virar branco puro
        else: l.volume_factor = 1.8
    for o in cena.collection.objects:   # luz de preenchimento: ilumina o personagem sem virar bola de luz na névoa
        if o.name.startswith("SemHalo"): o.data.volume_factor = o.data.specular_factor = 0
    e.shadow_ray_count = 3; e.shadow_step_count = 8; e.shadow_resolution_scale = 1.0; e.shadow_pool_size = "1024"
    sem_cintilar()
    r.use_motion_blur = True; r.motion_blur_shutter = .42; r.motion_blur_position = "CENTER"; e.motion_blur_steps = 1; e.motion_blur_max = 24   # meio obturador de cinema: borra o gesto, não o rosto parado
    reflexo_planar(lugar); e.fast_gi_method = "GLOBAL_ILLUMINATION"; e.fast_gi_distance = 1.2; e.fast_gi_thickness_near = .25   # luz que rebate + oclusão curta
    g = cena.compositing_node_group; gl = next((n for n in g.nodes if n.type == "GLARE"), None) if g else None
    if gl:
        for k, v in (("Maximum", 9.0), ("Size", .72)):
            if k in gl.inputs: gl.inputs[k].default_value = v
    if g:   # fim da correção de cor: curva em S e dispersão da lente (borda separa vermelho e azul)
        sai = next(n for n in g.nodes if n.type == "GROUP_OUTPUT"); de = sai.inputs[0].links[0].from_socket; cu, le = g.nodes.new("CompositorNodeCurveRGB"), g.nodes.new("CompositorNodeLensdist"); c = cu.mapping.curves[3]; c.points.new(.22, .195); c.points.new(.74, .775); cu.mapping.update(); le.inputs["Dispersion"].default_value = .008; le.inputs["Distortion"].default_value = 0; g.links.new(de, cu.inputs["Image"]); g.links.new(cu.outputs[0], le.inputs["Image"]); g.links.new(le.outputs[0], sai.inputs[0])

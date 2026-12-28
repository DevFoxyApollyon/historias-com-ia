# Visual dos cenários: relevo e brilho por material (PBR), instâncias por nós de geometria, bloom, luz volumétrica, névoa e correção de cor.
# Carregado por anima.py logo depois de mat(). O filtro PS1 (pos.py) continua por cima de tudo.
DET = os.path.join(AQ, "..", "..", "cenarios", "texturas", "ps1")
# pedaço do nome da textura -> (mapa de detalhe, repetição, rugosidade, especular, metálico, relevo)
PBR = (("taxi", None, 1, .34, .55, 0, .05), ("asfalto", "asphalt_02", 6, .72, .35, 0, .7), ("rachado", "asphalt_02", 5, .80, .30, 0, .9), ("concreto", "brushed_concrete", 3, .88, .2, 0, .6), ("calcada", "brushed_concrete", 3, .85, .2, 0, .6), ("bloco", "brick_4", 1, .9, .15, 0, .8), ("muro", "clay_plaster", 2, .9, .15, 0, .6), ("casa", "clay_plaster", 2, .85, .2, 0, .4),
       ("ferrugem", "rusted_shutter", 2, .62, .5, .45, .9), ("trem", "metal_plate", 2, .45, .5, .4, .4), ("metal", "metal_plate", 2, .35, .6, .7, .4), ("ferro", "metal_plate", 2, .45, .5, .7, .4), ("aco", "metal_plate", 2, .28, .6, .85, .2), ("tronco", "bark_brown_01", 1, .95, .1, 0, 1.0), ("tabua", "wood_floor_worn", 1, .6, .3, 0, .6), ("madeira", "wood_floor_worn", 1, .6, .3, 0, .6),
       ("terra", "forest_ground_04", 5, .95, .1, 0, .9), ("grama", "forest_ground_04", 5, .95, .1, 0, .8), ("rocha", "clay_plaster", 2, .92, .2, 0, .9), ("musgo", "forest_ground_04", 3, .98, .05, 0, 1.0), ("laje", "brushed_concrete", 2, .8, .3, 0, .6), ("areia", "coast_sand_01", 5, .95, .1, 0, .7), ("piso", "brown_floor_tiles", 2, .30, .55, 0, .3), ("azulejo", "brown_floor_tiles", 1, .28, .55, 0, .3), ("lajota", "brown_floor_tiles", 1, .34, .5, 0, .5), ("carpete", "dirty_carpet", 4, .98, .05, 0, .8), ("vagao", None, 1, .35, .5, 0, .2), ("onibus", None, 1, .35, .5, .1, .2), ("telha", "clay_plaster", 2, .8, .2, 0, .7), ("predio", "brushed_concrete", 2, .8, .2, 0, .4), ("couro", "brown_leather", 2, .5, .4, 0, .5), ("estofo", "brown_leather", 2, .5, .4, 0, .5))
MOLHADO = set()   # nomes de textura que ficam molhados na cena (rugosidade baixa, reflexo)
def relevo(m, arq):
    e = next((p for p in PBR if p[0] in arq), None)
    if not e: return m
    _, det, rep, ru, es, me, bu = e; nt = m.node_tree; p = nt.nodes["Principled BSDF"]; t = next(n for n in nt.nodes if n.type == "TEX_IMAGE"); L = nt.links; mo = any(k in arq for k in MOLHADO)
    altura = t.outputs[0]
    if det:
        uv = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (rep,) * 3; d = nt.nodes.new("ShaderNodeTexImage"); d.image = bpy.data.images.load(os.path.join(DET, det + ".png"), check_existing=True); d.interpolation = "Closest"; L.new(uv.outputs["UV"], mp.inputs[0]); L.new(mp.outputs[0], d.inputs[0])
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "OVERLAY"; mx.inputs[0].default_value = .45; L.new(t.outputs[0], mx.inputs[6]); L.new(d.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], p.inputs["Base Color"]); altura = mx.outputs[2]
        rr = nt.nodes.new("ShaderNodeMapRange"); rr.inputs[3].default_value = max(.05, (ru - .16) * (.25 if mo else 1)); rr.inputs[4].default_value = min(1, (ru + .16) * (.45 if mo else 1)); L.new(d.outputs[0], rr.inputs[0]); L.new(rr.outputs[0], p.inputs["Roughness"])
    else: p.inputs["Roughness"].default_value = ru
    nm = None
    if det:   # mapa de normais tirado da própria textura de detalhe (texturas_natureza.py)
        ni = nt.nodes.new("ShaderNodeTexImage"); ni.image = bpy.data.images.load(os.path.join(biblioteca.TEXTURAS, "n_" + det + ".png"), check_existing=True); ni.image.colorspace_settings.name = "Non-Color"; L.new(mp.outputs[0], ni.inputs[0]); nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = bu * .9; L.new(ni.outputs[0], nm.inputs["Color"])
    b = nt.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bu; b.inputs["Distance"].default_value = .02; L.new(altura, b.inputs["Height"]); L.new(b.outputs[0], p.inputs["Normal"]); nm and L.new(nm.outputs[0], b.inputs["Normal"]); p.inputs["Specular IOR Level"].default_value = es if not mo else .6; p.inputs["Metallic"].default_value = me; return m
mat_liso = mat
def mat(arq, rep=1, emis=0.0): m = mat_liso(arq, rep, emis); return m if emis else relevo(m, arq)
def folha_viva(m):   # folha fina: o sol de trás atravessa e acende a borda
    nt = m.node_tree; N, L = nt.nodes, nt.links; p = N["Principled BSDF"]; s = next(n for n in N if n.type == "OUTPUT_MATERIAL"); t = next(n for n in N if n.type == "TEX_IMAGE"); tr = N.new("ShaderNodeBsdfTranslucent"); x = N.new("ShaderNodeMixShader"); g = N.new("ShaderNodeGamma"); g.inputs[1].default_value = .75
    L.new(t.outputs[0], g.inputs[0]); L.new(g.outputs[0], tr.inputs[0]); x.inputs[0].default_value = .55; L.new(p.outputs[0], x.inputs[1]); L.new(tr.outputs[0], x.inputs[2]); L.new(x.outputs[0], s.inputs[0]); return m
# ---------- instâncias ----------
MODELOS = {}
def modelo(nome, pecas):
    """coleção de modelos para instanciar; pecas = lista de (vértices, faces, material)"""
    if nome in MODELOS: return MODELOS[nome]
    c = bpy.data.collections.new("inst_" + nome)
    for i, (V, F, m) in enumerate(pecas):
        me = bpy.data.meshes.new(f"{nome}{i}"); me.from_pydata([tuple(v) for v in V], [], F); uv = me.uv_layers.new()
        for p in me.polygons:
            for k, li in enumerate(p.loop_indices): uv.data[li].uv = ((0, 0), (1, 0), (1, 1), (0, 1))[k % 4]
        me.materials.append(m if not isinstance(m, str) else folha_viva(mat(m)) if m.startswith(("v_", "c_espiga")) else mat(m)); c.objects.link(bpy.data.objects.new(f"{nome}{i}", me))
    MODELOS[nome] = c; return c
def laminas(n, h, m, esp=.012, abre=.10):   # touceira de capim
    V, F = [], []
    for _ in range(n): a, r, t = random.uniform(0, math.tau), random.uniform(0, .07), h * random.uniform(.6, 1.1); x, y = r * math.cos(a), r * math.sin(a); dx, dy = abre * h * 4 * math.cos(a) * random.uniform(.2, 1), abre * h * 4 * math.sin(a) * random.uniform(.2, 1); k = len(V); V += [(x - esp, y, 0), (x + esp, y, 0), (x + dx * .4 + esp * .7, y + dy * .4, t * .6), (x + dx * .4 - esp * .7, y + dy * .4, t * .6), (x + dx, y + dy, t)]; F += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
    return V, F, m
def folhagem(n, r, m, t=.07):   # tufo de folhas de hera
    V, F = [], []
    for _ in range(n): c = Vector([random.uniform(-r, r) for _ in "xy"] + [random.uniform(0, r * .5)]); R = Euler([random.uniform(-.8, .8), random.uniform(-.8, .8), random.uniform(0, 6.3)]).to_matrix(); s = t * random.uniform(.6, 1.3); k = len(V); V += [c + R @ Vector(p) * s for p in ((0, -.6, 0), (.6, .1, .12), (0, 1, 0), (-.6, .1, .12))]; F.append((k, k + 1, k + 2, k + 3))
    return V, F, m
def pedra(m, r=.1):
    V = []; F = []; n = 6
    for i, (z, q) in enumerate(((0, .8), (.35, 1), (.7, .6))): V += [(math.cos(math.tau * j / n) * r * q * random.uniform(.75, 1.2), math.sin(math.tau * j / n) * r * q * random.uniform(.75, 1.2), z * r * random.uniform(.8, 1.2)) for j in range(n)]
    for i in (0, 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    return V, F + [tuple(range(2 * n, 3 * n))], m
def flor(m, h=.16): V, F, _ = laminas(3, h, m); c = Vector((0, 0, h)); k = len(V); s = .028; V = list(V) + [c + Vector(p) * s for p in ((-1, 0, 0), (0, -1, .3), (1, 0, 0), (0, 1, .3))]; return V, [(k, k + 1, k + 2, k + 3)], m
def espalha(col, V, F, dens, semente=0, esc=(.7, 1.3), normal=False, gira=.25, nome="espalha"):
    """superfície emissora (V, F) + nós de geometria: pontos ao acaso nas faces, cada um com uma instância da coleção"""
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(v) for v in V], [], F); o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o)
    g = bpy.data.node_groups.new(nome, "GeometryNodeTree"); g.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry"); g.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry"); N_ = g.nodes; L = g.links
    en, sa, di, ip, ci, rs, rr = (N_.new(t) for t in ("NodeGroupInput", "NodeGroupOutput", "GeometryNodeDistributePointsOnFaces", "GeometryNodeInstanceOnPoints", "GeometryNodeCollectionInfo", "FunctionNodeRandomValue", "FunctionNodeRandomValue"))
    di.inputs["Density"].default_value = dens; di.inputs["Seed"].default_value = semente; ci.inputs["Collection"].default_value = col; ci.inputs["Separate Children"].default_value = True; ci.inputs["Reset Children"].default_value = True; ip.inputs["Pick Instance"].default_value = True
    rs.data_type = "FLOAT"; fl = [s for s in rs.inputs if s.type == "VALUE"]; fl[0].default_value, fl[1].default_value = esc; rs.inputs["Seed"].default_value = semente + 1; rr.data_type = "FLOAT_VECTOR"; ve = [s for s in rr.inputs if s.type == "VECTOR"]; ve[0].default_value = (-gira, -gira, 0); ve[1].default_value = (gira, gira, math.tau); rr.inputs["Seed"].default_value = semente + 2
    L.new(en.outputs[0], di.inputs["Mesh"]); L.new(di.outputs["Points"], ip.inputs["Points"]); L.new(ci.outputs[0], ip.inputs["Instance"]); L.new(next(s for s in rs.outputs if s.type == "VALUE" and s.enabled), ip.inputs["Scale"])
    if normal: ro = N_.new("FunctionNodeRotateRotation"); ro.rotation_space = "LOCAL"; L.new(di.outputs["Rotation"], ro.inputs[0]); L.new(next(s for s in rr.outputs if s.type == "VECTOR"), ro.inputs[1]); L.new(ro.outputs[0], ip.inputs["Rotation"])
    else: L.new(next(s for s in rr.outputs if s.type == "VECTOR"), ip.inputs["Rotation"])
    L.new(ip.outputs[0], sa.inputs[0]); o.modifiers.new("instancias", "NODES").node_group = g; return o
RET = lambda x0, x1, y0, y1, z=0: ([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)])
def matinho(x0, x1, y0, y1, dens=14, h=.16, m="v_capim", z=0, flores=True, s=1): espalha(modelo(f"capim{h}{m}", [laminas(9, h, m), laminas(7, h * 1.3, m), laminas(6, h * .7, m)]), *RET(x0, x1, y0, y1, z), dens, s); flores and espalha(modelo("flor", [flor("branco"), flor("rosinha"), flor("amarelo_f")]), *RET(x0, x1, y0, y1, z), dens * .22, s + 9)
def hera(V, F, dens=26, t=.075, s=3, cai=True): espalha(modelo(f"hera{t}", [folhagem(7, .13, "v_hera", t), folhagem(5, .10, "v_hera2", t), folhagem(9, .16, "v_hera", t * .8)]), V, F, dens, s, (.7, 1.5), True, .5)
def entulho(x0, x1, y0, y1, dens=1.2, r=.09, m="c_concreto", z=0, s=5): espalha(modelo(f"pedra{r}{m}", [pedra(m, r), pedra(m, r * .6), pedra(m, r * 1.5)]), *RET(x0, x1, y0, y1, z), dens, s, (.5, 1.6))
# ---------- luz volumétrica e névoa ----------
def nevoa(dens=.02, cor=(1, 1, 1), y0=-14, y1=57, h=14, x=40, aniso=.55, manchas=.0, z0=-1):
    """caixa de volume: a luz do sol e das lâmpadas desenha feixes; manchas = névoa em nuvem baixa"""
    if any(o.name.startswith("Nevoa") for o in cena.collection.objects): return
    P = [(sx * x, y, z) for z in (z0, h) for sx, y in ((-1, y0), (1, y0), (1, y1), (-1, y1))]; me = bpy.data.meshes.new("Nevoa"); me.from_pydata(P, [], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); m = bpy.data.materials.new("nevoa"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); s, v = nt.nodes.new("ShaderNodeOutputMaterial"), nt.nodes.new("ShaderNodeVolumePrincipled"); v.inputs["Color"].default_value = (*cor, 1); v.inputs["Density"].default_value = dens; v.inputs["Anisotropy"].default_value = aniso; nt.links.new(v.outputs[0], s.inputs["Volume"])
    if manchas:
        c, n, r, x_, mu, k = (nt.nodes.new(t) for t in ("ShaderNodeTexCoord", "ShaderNodeTexNoise", "ShaderNodeMapRange", "ShaderNodeSeparateXYZ", "ShaderNodeMath", "ShaderNodeMapRange")); n.inputs["Scale"].default_value = .45; n.inputs["Detail"].default_value = 3; r.inputs[1].default_value = .40; r.inputs[2].default_value = .68; r.inputs[3].default_value = dens * .25; r.inputs[4].default_value = dens + manchas; k.inputs[1].default_value = 2.6; k.inputs[2].default_value = .1; k.inputs[3].default_value = .12; k.inputs[4].default_value = 1; mu.operation = "MULTIPLY"
        nt.links.new(c.outputs["Object"], n.inputs["Vector"]); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(c.outputs["Object"], x_.inputs[0]); nt.links.new(x_.outputs[2], k.inputs[0]); nt.links.new(r.outputs[0], mu.inputs[0]); nt.links.new(k.outputs[0], mu.inputs[1]); nt.links.new(mu.outputs[0], v.inputs["Density"])
    me.materials.append(m); o = bpy.data.objects.new("Nevoa", me); o.visible_shadow = False; cena.collection.objects.link(o)
    e = cena.eevee; e.volumetric_start = .1; e.volumetric_end = min(70, y1 + 10); e.volumetric_samples = 64; e.volumetric_tile_size = "4"; e.use_volumetric_shadows = True; e.volumetric_shadow_samples = 16
def feixe(pos, alvo, e, cor=(1, .92, .78), ang=38, r=.05): l = bpy.data.lights.new("feixe", "SPOT"); l.energy = e; l.color = cor; l.spot_size = math.radians(ang); l.spot_blend = .35; l.shadow_soft_size = r; o = bpy.data.objects.new("feixe", l); o.location = pos; o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y").to_euler(); cena.collection.objects.link(o)
# ---------- correção de cor e bloom ----------
# tema -> (sombra, meio, luz, saturação, força do bloom, limiar)
COR = dict(garagem=((.99, .96, 1.01), (1.02, .99, .98), (1.08, 1.0, .94), 1.14, .85, .75), primavera=((.99, .97, 1.01), (1.03, 1.0, 1.0), (1.06, 1.02, .99), 1.16, .55, .9), alvorada=((.98, .95, 1.03), (1.03, 1.0, .97), (1.10, 1.02, .90), 1.14, .75, .8), tarde=((.97, .95, 1.03), (1.02, .99, .99), (1.10, 1.01, .92), 1.12, .55, .85), noite=((.94, .97, 1.06), (.96, .99, 1.07), (1.03, 1.0, 1.02), 1.08, .9, .7), dia=((.97, .99, 1.02), (1.01, 1.01, .98), (1.07, 1.04, .97), 1.12, .40, .92), neve=((.97, .99, 1.04), (.98, 1, 1.04), (1.02, 1.02, 1.03), .92, .45, .95), chuva=((.95, .98, 1.04), (.96, 1.0, 1.04), (.99, 1.02, 1.05), .85, .5, .8), estudio=((.95, .96, 1.04), (1.02, 1, .97), (1.10, 1.03, .92), 1.10, .6, .9), dentro=((.97, .95, 1), (1.04, 1, .94), (1.10, 1.02, .90), 1.10, .6, .85),
           cinza=((.96, .99, 1.02), (.98, 1.01, 1.0), (1.04, 1.03, 1.0), .96, .35, .9), laranja=((.98, .93, 1.02), (1.05, .98, .93), (1.14, 1.01, .84), 1.18, .8, .8), rosa=((.98, .94, 1.04), (1.04, .98, 1.0), (1.10, .99, .96), 1.12, .6, .85), outono=((.99, .95, .99), (1.05, 1, .93), (1.12, 1.02, .86), 1.18, .5, .85), sala=((.96, .98, 1.03), (1, 1.01, .99), (1.05, 1.03, .98), .98, .4, .95), claro=((.98, 1, 1.02), (1, 1.01, 1.0), (1.03, 1.03, 1.0), .98, .4, 1.0), penumbra=((.92, .96, 1.06), (.94, .99, 1.05), (1.04, 1.02, .98), .85, .7, .6), amarelo=((1, .98, .90), (1.03, 1.02, .88), (1.06, 1.04, .88), 1.05, .5, .85), vermelho=((1.03, .92, .94), (1.06, .92, .92), (1.10, .96, .92), 1.15, .9, .6), breu=((.92, .96, 1.07), (.93, .99, 1.06), (1.04, 1.02, .98), .92, .9, .55),
           agua=((.92, 1, 1.04), (.95, 1.03, 1.03), (1.0, 1.05, 1.02), 1.10, .7, .8), fundo=((.90, 1, 1.05), (.94, 1.03, 1.04), (1.0, 1.05, 1.03), 1.08, .8, .75), escuro=((.92, .97, 1.06), (.95, 1.0, 1.05), (1.04, 1.02, 1.02), .95, 1.0, .5), pb=((1, 1, 1), (1, 1, 1), (1, 1, 1), 1, .8, .6), terror=((.95, .96, 1.03), (.96, .99, 1.02), (1.02, 1, .96), .75, .7, .5), laranja_dentro=((.99, .93, .98), (1.07, .98, .90), (1.16, 1.0, .82), 1.18, .8, .8))
def aplica_visual(tema):
    so, me, lu, sa, fo, li = COR.get(tema, COR["cinza"]); g = bpy.data.node_groups.new("Visual", "CompositorNodeTree"); g.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor"); N_ = g.nodes; L = g.links; so = [min(1.0, .998 + (v - 1) * .22) for v in so]; me = [1 + (v - 1) * .8 for v in me]; sa *= .88   # sombra neutra: nada de preto azulado
    r, gl, cb, hs, sai = (N_.new(t) for t in ("CompositorNodeRLayers", "CompositorNodeGlare", "CompositorNodeColorBalance", "CompositorNodeHueSat", "NodeGroupOutput")); gl.inputs["Type"].default_value = "Bloom"
    for k, v in (("Threshold", li), ("Smoothness", .35), ("Strength", fo), ("Size", .62), ("Maximum", 6.0)):
        if k in gl.inputs: gl.inputs[k].default_value = v
    for s, v in (("Lift", so), ("Gamma", me), ("Gain", lu)): next(i for i in cb.inputs if i.name == s and i.type == "RGBA").default_value = (*v, 1)
    hs.inputs["Saturation"].default_value = sa; L.new(r.outputs["Image"], gl.inputs["Image"]); L.new(gl.outputs[0], cb.inputs["Image"]); L.new(cb.outputs[0], hs.inputs["Image"]); L.new(hs.outputs[0], sai.inputs[0]); cena.compositing_node_group = g; cena.render.use_compositing = True
    e = cena.eevee; e.use_raytracing = True; e.ray_tracing_options.resolution_scale = "2"; e.use_shadows = True; e.shadow_ray_count = 2; e.shadow_step_count = 6
CEU = dict(ceu="ceu_por", ceu_dia="ceu_cinza", ceu_neve="ceu_cinza", ceu_noite="ceu_noite", ceu_chuva="ceu_tempestade")   # céus antigos pintados -> céus de ceus.py
def ceu_mat(ce):
    if PLANO.startswith("c_g47_"): return mat(ce, emis=1.0)
    m = mat("c_" + CEU[ce] if ce in CEU else ce, emis=.92); next(n for n in m.node_tree.nodes if n.type == "TEX_IMAGE").interpolation = "Linear"
    nt = m.node_tree; t = next(n for n in nt.nodes if n.type == "TEX_IMAGE"); alvo = next((s for n in nt.nodes for s in n.inputs if s.name in ("Emission Strength", "Strength") and n.type in ("BSDF_PRINCIPLED", "EMISSION")), None)
    if alvo: bw, mr = nt.nodes.new("ShaderNodeRGBToBW"), nt.nodes.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHSTEP"; mr.inputs[1].default_value = .55; mr.inputs[2].default_value = 1.0; mr.inputs[3].default_value = .92; mr.inputs[4].default_value = 1.15 if PLANO.startswith("c_") and CENAS[QUEM_C][0] == "cobertura" else 1.9; nt.links.new(t.outputs[0], bw.inputs[0]); nt.links.new(bw.outputs[0], mr.inputs[0]); nt.links.new(mr.outputs[0], alvo)   # céu HDR: nuvem iluminada e sol passam de 1 e brilham de verdade
    return m
POENTE = ("tarde", "laranja", "rosa", "outono", "deserto")
SEM_FOLHA = ("sakura", "jardim", "bosque", "espelho", "mar", "terraco", "cobertura", "galho", "aptos", "piscina", "margem", "trigo", "trilha", "bonde", "casa", "deserto", "rio")   # lugares sem árvore por perto ou com luz própria
HORIZONTE = dict(parquinho=(3.2, 5.6), deserto=(2.2, 4.0), ponto=(3.0, 5.2), rua=(3.0, 4.6), onibus=(3.0, 4.6), viaduto=(3.0, 5.0))   # altura das duas camadas de morro
def luz_geral(lugar, tema, ce, e1, c1, e2, c2, cw):
    """ao ar livre: sol de lado e baixo (sombra comprida que desenha o chão) + contraluz que recorta cabelo e ombro; dentro: como era"""
    if not ce or PLANO.startswith("c_g47_"): sol(e1, c1, (50, 0, -38)); sol(e2, c2, (-60, 0, 26)); return
    p = tema in POENTE; c1 = c1 if p else tuple(v * k for v, k in zip(c1, (1.10, .98, .82))); sol(e1 * (1.5 if lugar == "deserto" else .95 if p else 1.35 if lugar == "rua" else 2.0 if tema in ("dia", "cinza") else 1.5), c1, (61, 0, 48 if lugar == "deserto" else -50), 1.0 if p else 3.5); sol(e2 * (.35 if lugar in ("margem", "trigo", "trilha") else 2.0 if p else 1.25), c2, (-70 if p else -58, 0, 28), 1.2)
    for o in cena.collection.objects:
        if o.type == "LIGHT": o.data.specular_factor = .3
    if lugar not in SEM_FOLHA: sombra_folhas()
    if lugar in HORIZONTE: morros(HORIZONTE[lugar], cw)
def sombra_folhas():   # copa fora do quadro: só a sombra dela aparece, em manchas no chão e nas paredes
    R = random.Random(8); d = Euler((math.radians(61), 0, math.radians(-50))).to_matrix() @ Vector((0, 0, 1)); u = d.cross(Vector((0, 0, 1))).normalized(); w = d.cross(u); V, F = [], []
    for _ in range(15):
        c = d * 11 + u * R.uniform(-7, 7) + w * R.uniform(-3.6, 3.6)
        if abs((c - d * 11).dot(u)) < 1.0 and abs((c - d * 11).dot(w)) < 1.0: continue   # rosto do personagem fica livre
        for _ in range(46):
            q = c + u * R.gauss(0, .55) + w * R.gauss(0, .38); g = R.uniform(0, 6.3); a, b = (u * math.cos(g) + w * math.sin(g)) * R.uniform(.09, .17), (w * math.cos(g) - u * math.sin(g)) * .06; k = len(V); V += [q - a, q + b, q + a, q - b]; F.append((k, k + 1, k + 2, k + 3))
        k = len(V); V += [c - u * 1.4, c + u * 1.4 + w * .5, c + u * 1.4 + w * .54, c - u * 1.4 + w * .05]; F.append((k, k + 1, k + 2, k + 3))
    me = bpy.data.meshes.new("SombraFolhas"); me.from_pydata([tuple(q) for q in V], [], F); o = bpy.data.objects.new("SombraFolhas", me); o.visible_camera = False; o.visible_glossy = False; cena.collection.objects.link(o)
def morros(hs, cw):   # duas camadas de morro com a cor do ar: o fundo não acaba numa linha
    R = random.Random(4)
    for k, h in enumerate(sorted(hs, reverse=True)):
        m = bpy.data.materials.new(f"morro{k}"); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]; c = [v * (.42 if k == 0 else .27) for v in cw]; p.inputs["Base Color"].default_value = (0, 0, 0, 1); p.inputs["Specular IOR Level"].default_value = 0; p.inputs["Emission Color"].default_value = (*c, 1); p.inputs["Emission Strength"].default_value = 1
        f = [R.uniform(0, 6) for _ in range(4)]; n = 90; X = [-70 + 140 * i / n for i in range(n + 1)]; H = [h * (.55 + .28 * math.sin(x * .09 + f[0]) + .14 * math.sin(x * .23 + f[1]) + .05 * math.sin(x * .9 + f[2])) + R.uniform(0, .16) for x in X]; y = 59 - k * .8
        me = bpy.data.meshes.new("Morro"); me.from_pydata([(x, y, -1) for x in X] + [(x, y, z) for x, z in zip(X, H)], [], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]); me.materials.append(m); o = bpy.data.objects.new("Morro", me); o.visible_shadow = False; cena.collection.objects.link(o)
def sombrio(T):   # tudo mais escuro: menos sol de frente, contraluz mantido, ambiente frio e baixo
    ce, e1, c1, e2, c2, cw, ew = T; return ce, e1 * .74, tuple(v * k for v, k in zip(c1, (.95, .97, 1.05))), e2 * .85, c2, tuple(v * k for v, k in zip(cw, (.88, .95, 1.06))), ew * .44

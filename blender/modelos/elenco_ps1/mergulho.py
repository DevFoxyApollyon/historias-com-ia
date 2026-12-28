# Água e porão: piscina com a garota boiando na superfície, afogamento com mãos puxando e resgate, porão com portas de verdade.
# Carregado por cenarios_reels.py logo depois de vida.py (usa mat, cx, q4, tubo_, torno, feixe, nevoa, _malha_mao, _anel, _chave...).
def _anda_valor(no, passo, N):   # número que cresce no tempo (move a água)
    s = no.outputs[0] if no.type == "VALUE" else no; [(setattr(s, "default_value", v), s.keyframe_insert("default_value", frame=f)) for f, v in ((1, 0), (N + 1, passo * N))]
def _caustica(nt, esc, vel, N, eixo=("X", "Y"), fio_=False):
    """rede de luz que se mexe; devolve a saída 0..1. Coordenada do mundo, então passa igual no chão e no corpo"""
    n, L = nt.nodes, nt.links; g = n.new("ShaderNodeNewGeometry"); w = n.new("ShaderNodeValue"); _anda_valor(w, vel, N); s = []
    if eixo[1] == "Y": pos = g.outputs["Position"]
    else: a, b = n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeCombineXYZ"); L.new(g.outputs["Position"], a.inputs[0]); L.new(a.outputs[0], b.inputs[0]); L.new(a.outputs[2], b.inputs[1]); pos = b.outputs[0]
    for e, k in ((esc, 1), (esc * 1.7, -1.3)):
        v = n.new("ShaderNodeTexVoronoi"); v.voronoi_dimensions = "4D"; v.feature = "DISTANCE_TO_EDGE" if fio_ else "SMOOTH_F1"; v.inputs["Scale"].default_value = e; fio_ or setattr(v.inputs["Smoothness"], "default_value", .35); m = n.new("ShaderNodeMath"); m.operation = "MULTIPLY"; m.inputs[1].default_value = k; L.new(w.outputs[0], m.inputs[0]); L.new(m.outputs[0], v.inputs["W"]); L.new(pos, v.inputs["Vector"]); r = n.new("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"; r.inputs[1].default_value, r.inputs[2].default_value = (.0, .09) if fio_ else (.50, .86); r.inputs[3].default_value, r.inputs[4].default_value = (1, 0) if fio_ else (0, 1); L.new(v.outputs["Distance"], r.inputs[0]); s.append(r.outputs[0])
    m = n.new("ShaderNodeMath"); m.operation = "ADD"; L.new(s[0], m.inputs[0]); L.new(s[1], m.inputs[1]); return m.outputs[0]
def _molha(m, cor, forca, esc, vel, N, baixo=None, eixo=("X", "Y")):   # soma a rede de luz ao material; baixo = só abaixo dessa altura
    nt = m.node_tree; n, L = nt.nodes, nt.links; s = next(q for q in n if q.type == "OUTPUT_MATERIAL")
    if not s.inputs[0].links: return
    c = _caustica(nt, esc, vel, N, eixo, True); e, a, mu = n.new("ShaderNodeEmission"), n.new("ShaderNodeAddShader"), n.new("ShaderNodeMath"); e.inputs[0].default_value = (*cor, 1); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = forca; L.new(c, mu.inputs[0]); v = mu.outputs[0]
    g, x, r = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeMapRange"); L.new(g.outputs["Normal"], x.inputs[0]); r.inputs[1].default_value, r.inputs[2].default_value = -.1, .8; L.new(x.outputs[2], r.inputs[0]); k = n.new("ShaderNodeMath"); k.operation = "MULTIPLY"; L.new(v, k.inputs[0]); L.new(r.outputs[0], k.inputs[1]); v = k.outputs[0]   # só o que olha para cima recebe
    if baixo is not None: p, x2, r2, k2 = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeMapRange"), n.new("ShaderNodeMath"); L.new(p.outputs["Position"], x2.inputs[0]); r2.inputs[1].default_value, r2.inputs[2].default_value, r2.inputs[3].default_value, r2.inputs[4].default_value = baixo - .04, baixo, 1, 0; L.new(x2.outputs[2], r2.inputs[0]); k2.operation = "MULTIPLY"; L.new(v, k2.inputs[0]); L.new(r2.outputs[0], k2.inputs[1]); v = k2.outputs[0]
    L.new(v, e.inputs[1]); de = s.inputs[0].links[0].from_socket; L.new(de, a.inputs[0]); L.new(e.outputs[0], a.inputs[1]); L.new(a.outputs[0], s.inputs[0])
def _refrata(m, forca, esc, vel, N):   # o que está no fundo balança, visto através da água
    nt = m.node_tree; n, L = nt.nodes, nt.links; uv, ns, w, sb, mu, ad = (n.new("ShaderNode" + k) for k in ("TexCoord", "TexNoise", "Value", "VectorMath", "VectorMath", "VectorMath")); _anda_valor(w, vel, N); ns.noise_dimensions = "4D"; ns.inputs["Scale"].default_value = esc; ns.inputs["Detail"].default_value = 1; sb.operation = "SUBTRACT"; sb.inputs[1].default_value = (.5,) * 3; mu.operation = "SCALE"; mu.inputs["Scale"].default_value = forca
    L.new(uv.outputs["UV"], ns.inputs["Vector"]); L.new(w.outputs[0], ns.inputs["W"]); L.new(ns.outputs["Color"], sb.inputs[0]); L.new(sb.outputs[0], mu.inputs[0]); L.new(uv.outputs["UV"], ad.inputs[0]); L.new(mu.outputs[0], ad.inputs[1])
    for t in [q for q in n if q.type == "TEX_IMAGE" and not q.inputs[0].links]: L.new(ad.outputs[0], t.inputs[0])
def _mats(pref): return {m for o in cena.collection.objects if o.type == "MESH" and o.name.startswith(pref) for m in o.data.materials if m and m.use_nodes}
def _superficie(z, x0, x1, y0, y1, N, tinta_=(.50, .86, .88)):
    """lâmina d'água vista de cima: transparente com cor, ondinhas que quebram o brilho e reflexo só de raspão"""
    m = bpy.data.materials.new("lamina"); m.use_nodes = True; m.surface_render_method = "BLENDED"; nt = m.node_tree; n, L = nt.nodes, nt.links; n.clear(); s, x, tr, gl, fr, b = (n.new("ShaderNode" + k) for k in ("OutputMaterial", "MixShader", "BsdfTransparent", "BsdfGlossy", "Fresnel", "Bump")); tr.inputs[0].default_value = (*tinta_, 1); gl.inputs["Roughness"].default_value = .12; fr.inputs[0].default_value = 1.6; b.inputs["Strength"].default_value = .55; b.inputs["Distance"].default_value = .05
    g, ns, w = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeValue"); _anda_valor(w, .022, N); ns.noise_dimensions = "4D"; ns.inputs["Scale"].default_value = 3.4; ns.inputs["Detail"].default_value = 2.5; L.new(g.outputs["Position"], ns.inputs["Vector"]); L.new(w.outputs[0], ns.inputs["W"]); L.new(ns.outputs[0], b.inputs["Height"]); L.new(b.outputs[0], gl.inputs["Normal"]); L.new(b.outputs[0], fr.inputs["Normal"])
    em, ad = n.new("ShaderNodeEmission"), n.new("ShaderNodeAddShader"); r = n.new("ShaderNodeMapRange"); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[4].default_value = .66, .80, .32; L.new(ns.outputs[0], r.inputs[0]); em.inputs[0].default_value = (.75, 1, 1, 1); L.new(r.outputs[0], em.inputs[1])   # brilho do sol nas cristas
    L.new(fr.outputs[0], x.inputs[0]); L.new(tr.outputs[0], x.inputs[1]); L.new(gl.outputs[0], x.inputs[2]); L.new(x.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1]); L.new(ad.outputs[0], s.inputs[0]); return _obj("lamina", [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m)
def _bicho_fundo(N, raio=1.30, z=-.95):   # corpo comprido e liso que dá voltas embaixo dela; só a silhueta aparece
    m = bpy.data.materials.new("enguia"); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (.010, .022, .024, 1); p.inputs["Roughness"].default_value = .32; n, k = 96, 14; V, F = [], []
    def centro(u, fase): a = -u * 4.0; r = raio + .13 * math.sin(u * 15 + fase) * min(1, u * 3); return Vector((r * math.cos(a), r * 1.0 * math.sin(a), .06 * math.sin(u * 9 + fase)))
    def malha(fase):
        P = []
        for i in range(n):
            u = i / (n - 1); c = centro(u, fase); d = (centro(min(1, u + .01), fase) - centro(max(0, u - .01), fase)).normalized(); l = Vector((-d.y, d.x, 0)); g = .21 * (min(1, u * 9 + .28)) * (1 - u) ** .55 + .008; g *= 1 + .16 * math.exp(-((u - .05) / .03) ** 2)
            for j in range(k): a = math.tau * j / k; P.append(c + l * math.cos(a) * g + Vector((0, 0, math.sin(a) * g * (.80 if math.sin(a) < 0 else .92 + .55 * (j == k // 4)))))   # crista no meio das costas
        return P
    V = malha(0); F = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)] + [tuple(range(k)), tuple((n - 1) * k + j for j in range(k))]; o = _obj("enguia", V, F, m); o.visible_shadow = True; [setattr(q, "use_smooth", True) for q in o.data.polygons]; o.shape_key_add(name="base"); K = []
    for q in range(1, 4): s = o.shape_key_add(name=f"onda{q}"); [setattr(s.data[i], "co", v) for i, v in enumerate(malha(math.tau * q / 4))]; K.append(s)
    o.location = (.05, -.10, z)
    for f in range(1, N + 4, 2):
        t = (f / 44) % 1 * 4; o.rotation_euler.z = math.radians(30 + f * 1.15); o.keyframe_insert("rotation_euler", frame=f)
        for q, s in enumerate(K, 1): s.value = max(0, 1 - abs(t - q)); s.keyframe_insert("value", frame=f)
def l_piscina(t):   # piscina abandonada vista de cima: azulejo no fundo, beirada com escada, algo dando voltas lá embaixo
    N = _quadros(); Z = -1.5; q4([(-4, -5, Z), (4, -5, Z), (4, 1.98, Z), (-4, 1.98, Z)], "c_azulejo", 6, 5); q4([(-4, 1.98, Z), (4, 1.98, Z), (4, 1.98, .10), (-4, 1.98, .10)], "c_azulejo", 6, 1); monta()
    for m in _mats("cen_c_azulejo"): _refrata(m, .030, 5, .05, N); _molha(m, (.55, 1, .95), .27, 1.7, .030, N)
    cx(0, 2.24, .06, 8, .52, .10, "c_pedra_muro", 9, 1); cx(0, 3.4, .02, 8, 1.8, .10, "c_concreto", 5, 2); [tubo_([(x, 2.55, .16), (x, 2.45, .42), (x, 2.1, .52), (x, 1.88, .34), (x, 1.86, -.2), (x, 1.86, -1.25)], .026, "metal", 9) for x in (.42, .86)]; [cx(.64, 1.86, z, .44, .10, .035, "metal") for z in (-.28, -.58, -.88, -1.18)]; monta()
    _bicho_fundo(N); _superficie(.035, -4, 4, -5, 1.98, N); folhinha(-1.4, 1.4, 2.05, 2.6, 16, "v_hera2", .17, 5); folhinha(-2.2, 2.2, -2.4, 1.8, 3, "v_hera2", Z + .02, 8); nevoa(.055, (.60, 1, .95), -5, 3.2, 1.9, 4, .45, 0, Z)
    feixe((-2.6, 2.6, 4.2), (.35, -.5, -1.2), 420, (.80, 1, .95), 26, .04); feixe((2.4, 3.0, 4.4), (.9, .5, -1.4), 260, (.75, 1, .95), 14, .03); R = random.Random(12); _FOLHAS.clear()
    for i in range(15):   # folhas e pétalas que derivam na superfície, girando
        a = R.uniform(0, 360); s = R.uniform(.05, .085) * (.6 if i % 3 == 0 else 1); o = _obj("deriva", [(0, -1, 0), (.42, -.35, .10), (.36, .45, .06), (0, 1.1, 0), (-.36, .45, .06), (-.42, -.35, .10), (0, 0, -.02)], [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)], _FOLHAS.setdefault(i % 3, None) or _FOLHAS.__setitem__(i % 3, mat_cor(("petala", "folha_seca", "folha_verde")[i % 3], ((.95, .62, .70), (.62, .34, .10), (.18, .36, .10))[i % 3])) or _FOLHAS[i % 3]); o.scale = (s,) * 3; x, y = R.uniform(-1.25, 1.25), R.uniform(-1.9, 1.7); x += .25 * (1 if x > 0 else -1); vx, vy, vr = R.uniform(-.0016, .0016), R.uniform(-.0020, .0006), R.uniform(-.7, .7); o.visible_shadow = True
        for f in range(1, N + 4, 6): o.location = (x + vx * f + .015 * sen(f / 60 + i * .3), y + vy * f, .050 + .006 * sen(f / 40 + i * .37)); o.rotation_euler = (math.radians(6 * sen(f / 44 + i * .2)), math.radians(6 * sen(f / 52 + i * .4)), math.radians(a + vr * f)); o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_euler", frame=f)
_FOLHAS = {}
def mat_cor(nome, cor, ru=.6, emis=0.0): m = bpy.data.materials.new(nome); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (*cor, 1); p.inputs["Roughness"].default_value = ru; p.inputs["Emission Color"].default_value = (*cor, 1); p.inputs["Emission Strength"].default_value = emis; return m
def _cabelo_boiando(b, N):
    """abre na superfície o cabelo do próprio modelo: cada mecha sai da cabeça, deita na água e ondula da raiz para a ponta"""
    o = next(q for q in b.malhas if q.name.split(".")[0] == "Cabelo"); me = o.data; W, C = b.W["cabeca"], b.C["cabeca"]; Mi = b.a.matrix_basis.inverted(); cen = b.onde("cabeca", 0).lerp(b.onde("cabeca"), .50); cima = b.onde("cabeca") - b.onde("cabeca", 0); cima.z = 0; cima.normalize(); lado = Vector((cima.y, -cima.x, 0))
    g = o.vertex_groups["cabeca"]; T = [max(0, min(1, (1.66 - v.co.z) / .15)) for v in me.vertices]; T = [t * t * (3 - 2 * t) for t in T]; longos = [v.index for v in me.vertices if T[v.index] > 0]; [q.remove(longos) for q in o.vertex_groups if q != g]; g.add(longos, 1, "REPLACE"); base = [v.co.copy() for v in me.vertices]
    pai = list(range(len(base)))   # ilhas da malha = mechas; cada uma ganha a sua direção e mantém a largura
    def raiz(i):
        while pai[i] != i: pai[i] = pai[pai[i]]; i = pai[i]
        return i
    for e in me.edges: pai[raiz(e.vertices[0])] = raiz(e.vertices[1])
    IL = {}; [IL.setdefault(raiz(i), []).append(i) for i in longos]; R = random.Random(6); O_ = sorted(IL, key=lambda k: sum(base[i].x for i in IL[k]) / len(IL[k])); D = {}
    for n, k in enumerate(O_):
        fi = -1.95 + 3.9 * (n + .5) / len(O_) + R.uniform(-.07, .07); xc = sum(base[i].x for i in IL[k]) / len(IL[k]); fim = max(.05, max(1.66 - base[i].z for i in IL[k])); L_ = .27 + .05 * math.sin(fi * 2.1 + .8) + R.uniform(-.03, .03)
        for i in IL[k]: D[i] = (fi, xc, L_ / fim if fim > .16 else 1)
    print("mechas", len(O_))
    def malha(fase):
        P = []
        for i, (v, t) in enumerate(zip(base, T)):
            if t <= 0: P.append(v); continue
            f0, xc, k_ = D[i]; s_ = max(0, 1.66 - v.z) * k_; u = min(1, s_ / .68); r = .12 + s_; fi = f0 + (v.x - xc) * 2.1 * (1 + .5 * u) / max(.16, r) + 1.0 * u * u * (math.sin(f0 * 1.5 + .9) + .35 * math.sin(f0 * 7)) + .30 * math.sin(u * 5 + f0 * 3) * u + .24 * u * math.sin(fase - u * 3.4 + f0 * 1.2)
            q = cen + lado * (math.sin(fi) * r) + cima * (math.cos(fi) * r); q.z = .046 - .10 * (v.y - .05) * (1 - u) - .012 * u + .005 * math.sin(fase - u * 3 + fi); P.append(v.lerp(C + W.inverted() @ (Mi @ q - b.p["cabeca"]), t))
        return P
    if not me.shape_keys: o.shape_key_add(name="Basis")
    K = [o.shape_key_add(name=f"agua{q}", from_mix=False) for q in range(4)]
    for q, k in enumerate(K): [setattr(k.data[i], "co", v) for i, v in enumerate(malha(math.tau * q / 4))]
    b.mechas = [K]; m = next(q for q in me.materials if q); S = 18   # fios finos em cachos: os do mesmo cacho fazem a mesma curva e se juntam na ponta
    for c_ in range(17):
        a0 = -2.05 + 4.1 * (c_ + .5) / 17 + R.uniform(-.06, .06); Lc = .60 + .12 * math.sin(a0 * 1.9 + 1) + R.uniform(-.07, .09); cv = 1.5 * math.sin(a0 * 1.3 + .7) + R.uniform(-.35, .35); fo = R.uniform(0, 1.2); V, F = [[] for _ in range(4)], []
        for j in range(7):
            da = (j - 3) * .060 + R.uniform(-.02, .02); lj = Lc * R.uniform(.78, 1.08); g_ = R.uniform(.013, .024); z0 = .040 + .0016 * j + .0008 * (c_ % 3); k0 = len(V[0])
            for q in range(4):
                fase = math.tau * q / 4; a = a0 + da; p = cen + lado * (math.sin(a) * .10) + cima * (math.cos(a) * .10)
                for i in range(S):
                    u = i / (S - 1); d = a - da * 1.25 * u + cv * u ** 1.5 + .55 * math.sin(u * 5.2 + fo) * u + .26 * u * math.sin(fase - u * 4 + a0 * 1.2); dr = lado * math.sin(d) + cima * math.cos(d); n_ = lado * math.cos(d) - cima * math.sin(d); w = g_ * (1 if u < .5 else math.sqrt(max(0, 1 - ((u - .5) / .5) ** 2)) * .94 + .06); h = Vector((0, 0, z0 - p.z - .014 * u + .004 * math.sin(fase - u * 3 + a0))); V[q] += [p - n_ * w + h, p + n_ * w + h]; p = p + dr * (lj / (S - 1))
            F += [(k0 + i * 2, k0 + i * 2 + 1, k0 + i * 2 + 3, k0 + i * 2 + 2) for i in range(S - 1)]
        x = _obj("mecha", V[0], F, m); x.visible_shadow = True; uv = x.data.uv_layers.new(); x.shape_key_add(name="Basis"); Q = []
        for p_ in x.data.polygons:
            for li, vi in zip(p_.loop_indices, p_.vertices): uv.data[li].uv = (.1 + .8 * (vi % 2), 1 - (vi // 2 % S) / (S - 1))
        for q in range(4): k = x.shape_key_add(name=f"agua{q}", from_mix=False); [setattr(k.data[i], "co", v) for i, v in enumerate(V[q])]; Q.append(k)
        b.mechas.append(Q); x.parent = None; b.fios = getattr(b, "fios", []) + [x]
    b.cen0 = cen.copy()
def _move_mechas(b, f):
    t = f / 66 % 1 * 4
    for K in b.mechas:
        for q, k in enumerate(K): d = abs((t - q + 2) % 4 - 2); k.value = max(0, 1 - d); k.keyframe_insert("value", frame=f)
    d = b.onde("cabeca", 0).lerp(b.onde("cabeca"), .50) - b.cen0
    for x in b.fios: x.location = (d.x, d.y, d.z); x.keyframe_insert("location", frame=f)
def _ondas_corpo(H, N, z=.038):   # ondinhas fracas só onde a mão e o pé mexem a água; nenhuma passa por cima do corpo
    m = _mistura("onda_boia", (.70, 1, 1))
    for n, (osso, per, tam, k0) in enumerate((("mao.L", 26, .22, 1), ("mao.R", 26, .22, 12), ("pe.L", 30, .16, 6), ("pe.R", 30, .16, 20))):
        for f0 in range(k0 - per, N + 1, per):
            p = H[max(1, min(N, f0))][osso]; fora = Vector((p.x * .10, -.05 if osso[0] == "p" else 0, 0)); o = _anel("onda_b", m, .10); vida = 44
            for q in range(0, 9): u = q / 8; f = f0 + round(vida * u); (_chave(o, f, .16 * (1 - u) ** 1.3 * min(1, u * 6), (p.x + fora.x * u, p.y + fora.y * u, z + .001 * n), (.05 + tam * u ** .8, .04 + tam * .8 * u ** .8, 1)) if -8 <= f <= N + 8 else None)
def _bolhas(o_de, N, jatos, xy=.10, esc=1.0):   # jatos = [(quadro inicial, final, quantas)]; o_de(f) = de onde o ar sai
    R = random.Random(5); m = bpy.data.materials.new("bolha"); m.use_nodes = True; m.surface_render_method = "BLENDED"; nt = m.node_tree; n, L = nt.nodes, nt.links; n.clear(); s, x, tr, em, lw = (n.new("ShaderNode" + k) for k in ("OutputMaterial", "MixShader", "BsdfTransparent", "Emission", "LayerWeight")); em.inputs[0].default_value = (.74, 1, 1, 1); em.inputs[1].default_value = 1.1; lw.inputs[0].default_value = .42; r = n.new("ShaderNodeMapRange"); r.inputs[3].default_value, r.inputs[4].default_value = .16, .95; L.new(lw.outputs["Facing"], r.inputs[0]); L.new(r.outputs[0], x.inputs[0]); L.new(tr.outputs[0], x.inputs[1]); L.new(em.outputs[0], x.inputs[2]); L.new(x.outputs[0], s.inputs[0])
    bm = __import__("bmesh").new(); __import__("bmesh").ops.create_icosphere(bm, subdivisions=2, radius=1); me = bpy.data.meshes.new("bolha"); bm.to_mesh(me); bm.free(); me.materials.append(m); [setattr(p, "use_smooth", True) for p in me.polygons]
    for a, b_, q in jatos:
        for _ in range(q):
            f0 = R.uniform(a, b_); g = min(.050, .010 / max(.18, R.random())) * esc; c = o_de(max(1, min(N, round(f0)))); o = bpy.data.objects.new("bolha", me); cena.collection.objects.link(o); o.visible_shadow = False; dx, dy, v, fa = R.uniform(-xy, xy), R.uniform(-xy, xy * .3) - .04, R.uniform(.020, .034) * (1 + g * 9), R.random()
            for k in range(0, 46, 3):
                f = f0 + k
                if f > N + 4: break
                o.location = (c.x + dx * min(1, k / 9) + .030 * sen(k / 15 + fa) * min(1, k / 8), c.y + dy * min(1, k / 9), c.z + v * k); u = g * min(1, k / 4 + .05) * (1 + .010 * k); o.scale = (u * (1 + .14 * sen(k / 8 + fa)), u, u * (1 - .14 * sen(k / 8 + fa))) if k < 42 else (0, 0, 0); o.keyframe_insert("location", frame=f); o.keyframe_insert("scale", frame=f)
            o.scale = (0, 0, 0); o.keyframe_insert("scale", frame=f0 - 1); o.keyframe_insert("scale", frame=min(f0 + 45, N + 9))
def _boia(b, f, N):   # solta na água: um braço dobrado perto da cabeça, o outro aberto, um joelho caído; só respira e balança com a onda
    a = sen(f / 46); r = sen(f / 46 - .12); P = dict(quadril=(6 + 2 * a, 2 * sen(f / 64), 3), peito=(-7 + 3 * r, 3, -4 + 2 * sen(f / 60)), cabeca=(-5 + 1.2 * r, 7 + 2.5 * sen(f / 70), 9 + 1.5 * sen(f / 66)), vento=4, livre=True)
    P["braco.L"] = (6 + 4 * r, -(70 + 7 * a), 0); P["antebraco.L"] = (-34 - 6 * r, -34, 0); P["mao.L"] = (12 + 8 * sen(f / 46 - .3), 0, 0); P["punho.L"] = .22 + .05 * a
    P["braco.R"] = (10 + 4 * a, 96 + 8 * r, 0); P["antebraco.R"] = (-30 - 6 * sen(f / 46 - .2), 40, 0); P["mao.R"] = (14 + 9 * sen(f / 46 - .34), 0, 0); P["punho.R"] = .16 - .05 * a
    P["coxa.L"] = (2 + 3 * a, -6, -8); P["canela.L"] = (8 + 3 * r, 0, 0); P["pe.L"] = (34 + 4 * a, 0, 0); P["coxa.R"] = (-6 + 4 * r, 11 + 2 * a, 22); P["canela.R"] = (44 + 6 * a, 0, 0); P["pe.R"] = (30 + 5 * r, 0, 0)
    _corpo(b, f, (-90 + 1.5 * a, 2 * sen(f / 70), -9 + 8 * f / N), (-.02 + .025 * sen(f / 70), -.86, .020 + .012 * a)); b.pose(f, P, 0, False)
    if not hasattr(b, "mechas"): _cabelo_boiando(b, N); b.hist = {}
    _move_mechas(b, f); b.hist[f] = {o: b.onde(o, 1).copy() for o in ("mao.L", "mao.R", "pe.L", "pe.R", "cabeca", "quadril")}
    if not hasattr(b, "sombra"):
        m = _mistura("sombra_fundo", (.004, .022, .026), .25); b.sombra = []
        for n in ("cabeca", "peito", "quadril", "canela.L", "canela.R", "mao.L", "mao.R"): k = 24; o = _obj("sombra_fundo", [(math.cos(math.tau * i / k), math.sin(math.tau * i / k), 0) for i in range(k)], [tuple(range(k))], m); b.sombra.append((n, o, dict(cabeca=(.50, .46), peito=(.26, .34), quadril=(.26, .30)).get(n, (.13, .24) if n[0] == "c" else (.12, .12))))
    for i, (n, o, e) in enumerate(b.sombra): p = b.onde(n, 0); _chave(o, f, .62, (p.x + .34, p.y - .30, -1.485 + .002 * i), (*e, 1))
    if f == N: _ondas_corpo(b.hist, N)
# ---------- afogamento ----------
_MAR_CEU = (.30, .66, .70)
def l_mar(t):   # debaixo d'água: a superfície clara some na distância, sem linha; breu embaixo
    N = _quadros(); m = bpy.data.materials.new("fundo_mar"); m.use_nodes = True; nt = m.node_tree; n, L = nt.nodes, nt.links; n.clear(); s, e, r, g, x, mr = (n.new("ShaderNode" + k) for k in ("OutputMaterial", "Emission", "ValToRGB", "NewGeometry", "SeparateXYZ", "MapRange")); mr.inputs[1].default_value, mr.inputs[2].default_value = -4.5, 3.75; L.new(g.outputs["Position"], x.inputs[0]); L.new(x.outputs[2], mr.inputs[0]); L.new(mr.outputs[0], r.inputs[0]); L.new(r.outputs[0], e.inputs[0]); L.new(e.outputs[0], s.inputs[0]); c = r.color_ramp; c.elements[0].color = (.002, .010, .014, 1); c.elements[1].color = (*_MAR_CEU, 1); [setattr(c.elements.new(p), "color", (*k, 1)) for p, k in ((.36, (.006, .050, .064)), (.62, (.022, .150, .172)), (.84, (.085, .340, .370)))]; _obj("fundo_mar", [(-14, 9, -6), (14, 9, -6), (14, 9, 6), (-14, 9, 6)], [(0, 1, 2, 3)], m)
    m = bpy.data.materials.new("superficie"); m.use_nodes = True; nt = m.node_tree; n, L = nt.nodes, nt.links; n.clear(); s, e, x, g, y, mr = (n.new("ShaderNode" + k) for k in ("OutputMaterial", "Emission", "Mix", "NewGeometry", "SeparateXYZ", "MapRange")); x.data_type = "RGBA"; q = _caustica(nt, 1.15, .030, N); r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = (.10, .40, .46, 1); r.color_ramp.elements[1].color = (.72, .98, .98, 1); r.color_ramp.elements[1].position = .85; L.new(q, r.inputs[0]); mr.interpolation_type = "SMOOTHSTEP"; mr.inputs[1].default_value, mr.inputs[2].default_value = -1, 7.5; L.new(g.outputs["Position"], y.inputs[0]); L.new(y.outputs[1], mr.inputs[0]); L.new(mr.outputs[0], x.inputs[0]); L.new(r.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*_MAR_CEU, 1); L.new(x.outputs[2], e.inputs[0]); L.new(e.outputs[0], s.inputs[0]); _obj("superficie", [(-14, -5, 3.55), (14, -5, 3.55), (14, 9.1, 3.75), (-14, 9.1, 3.75)], [(3, 2, 1, 0)], m)
    R = random.Random(3)
    for k in range(30): a = R.uniform(-1.9, 1.9); braco_c(a, R.uniform(.7, 3.0), -1.75, R.uniform(.7, 1.6), -a * 9 + R.uniform(-12, 12), "breu", .058)
    for k in range(12): a = R.uniform(-2.0, 2.0); al_ = R.uniform(1.6, 2.6); fa = R.random() * 6; tubo_([(a + .13 * math.sin(q * .8 + fa) * q / 9, 3.4 + .1 * math.cos(q + fa), -2.2 + al_ * q / 9) for q in range(10)], .026, "breu", 6)   # algas
    monta(False); folhas_(120, "branco", -.35, -.10, .013, True, (1.9, -1.4, 3.2))
    for x_, y_, a, e_ in ((-1.5, 2.2, 8, 900), (-.4, 1.4, 6, 700), (.7, 2.4, 9, 1000), (1.7, 1.2, 6, 600)): feixe((x_ + .9, y_ + .6, 6.4), (x_ - .7, y_ - .5, -2.4), e_, (.72, 1, .97), a, .03)
_PEGA = [(56, 0), (62, 1)]
def _fases_mar(f):   # peso da mão que segura e da segunda mão dele no braço dela
    return tl(f, [(20, 0), (28, 1), (43, 1), (46, 0), (55, 0), (61, 1)]), tl(f, [(62, 0), (70, 1)])
def _ela(b, f, N):   # de frente para a câmera, olhando para ele: um braço sobe pedindo ajuda, o outro bate na água, uma perna presa e a outra chutando
    g1, _ = _fases_mar(f); tr = sum(math.exp(-((f - q) / 3) ** 2) * k for q, k in ((13, .6), (35, .7), (45, 1.2), (76, .8), (88, .6))); pan = tl(f, [(1, 1), (28, .7), (43, .8), (48, 1.2), (60, .7), (N, .55)]); s1, s2 = sen(f / 16), sen(f / 21 + .3)
    P = dict(quadril=(2 + 6 * s1 * pan, 7 + 5 * s2 * pan, 8 * sen(f / 19) * pan), peito=(-9 - 5 * s1 * pan + 9 * tr, -8 - 5 * s2 * pan, -10 * sen(f / 19 + .1) * pan), cabeca=(-16 + 6 * sen(f / 23) * pan + 10 * tr, -10 + 6 * sen(f / 18 + .2) * pan, -20 + 9 * sen(f / 20) * pan), vento=22, livre=True)
    P["braco.R"] = (-34 - 10 * sen(f / 14), 150 + 9 * sen(f / 14 + .2), 0); P["antebraco.R"] = (-20 - 14 * sen(f / 14 - .15), 0, 0); P["mao.R"] = (16 * sen(f / 14 - .3), 0, 0); P["punho.R"] = -.1 + .3 * max(0, sen(f / 14))
    a = f / 17; P["braco.L"] = (-38 - 26 * sen(a), -(82 + 34 * cos_(a) * pan), 0); P["antebraco.L"] = (-52 - 28 * sen(a - .2), -14, 0); P["mao.L"] = (24 * sen(a - .32), 0, 0); P["punho.L"] = .12 + .2 * sen(a)
    P["coxa.R"] = (-4 + 5 * s1, 5, 0); P["canela.R"] = (12 + 7 * s2, 0, 0); P["pe.R"] = (30, 0, 0); u = f / 15; P["coxa.L"] = (-46 - 24 * sen(u) * pan, -9, 0); P["canela.L"] = (70 + 26 * sen(u + .22) * pan, 0, 0); P["pe.L"] = (32 + 12 * sen(u + .35), 0, 0)
    z = tl(f, [(1, -.38), (12, -.40), (15, -.50), (27, -.46), (34, -.38), (38, -.46), (43, -.44), (49, -.74), (58, -.76), (74, -.52), (78, -.60), (87, -.48), (91, -.54), (N, -.48)])
    _corpo(b, f, (-5 + 4 * sen(f / 40), -13 + 4 * sen(f / 34), -10 + 7 * sen(f / 46)), (.42 + .03 * sen(f / 31), 0, z)); return P
def _ele(b, f, N, ela):   # mergulha de perfil, pernada de crawl; estica o braço, perde a mão dela, dá mais braçadas e agarra com as duas
    g1, g2 = _fases_mar(f); r = f / 19; fo = tl(f, [(1, 1), (24, .5), (43, .8), (47, 1.25), (57, 1), (N, 1.1)]); P = dict(quadril=(-4 + 3 * sen(f / 10), 4 * sen(r), 7 * sen(r)), peito=(-12 + 4 * sen(r + .1), 0, 12 * sen(r) * (1 - g2 * .6)), cabeca=(-30 + 4 * sen(r + .2), 0, -34 - 7 * sen(r)), vento=16, livre=True); _pernada(P, f, 12, 22 * fo, 20)
    c = sen(r); P["braco.R"] = (-150 - 16 * c, 10, 0); P["antebraco.R"] = (-14 - 12 * cos_(r), 0, 0); P["mao.R"] = (10 * sen(f / 16), 0, 0); P["punho.R"] = -.2; c = sen(r + .5); P["braco.L"] = (-70 + 78 * c, -(20 + 14 * cos_(r + .5)), 0); P["antebraco.L"] = (-34 - 24 * cos_(r + .5), 0, 0); P["mao.L"] = (12 * sen(f / 15), 0, 0); P["punho.L"] = -.15
    sh = ela.onde("braco.R", 0); perto = tl(f, [(1, 1.95), (12, 1.40), (25, .96), (34, .92), (43, .95), (49, 1.32), (58, .98), (68, .90), (77, .95), (86, .87), (91, .92), (N, .86)]); al = math.radians(35 + 3 * sen(f / 40)); te = math.radians(tl(f, [(1, 152), (28, 141), (49, 150), (64, 138), (N, 134)]) + 3 * sen(r))
    M = Matrix.Rotation(te, 3, "Y") @ Matrix.Rotation(math.radians(40 + 6 * sen(r)), 3, "Z"); e = M.to_euler("XYZ", b.eu) if getattr(b, "eu", None) else M.to_euler("XYZ"); b.eu = e.copy(); loc = sh + Vector((-math.sin(al), .02, math.cos(al))) * perto - M @ (Vector((-b.ox, 0, b.oz)) * b.e); _corpo(b, f, [math.degrees(v) for v in e], tuple(loc)); return P, g1, g2
def _resgate(ela, ele, f, N):
    Pa = _ela(ela, f, N); ela.pose(f, Pa, 0, False); Pb, g1, g2 = _ele(ele, f, N, ela); ele.pose(f, Pb, 0, False)   # primeira passada: onde os ombros estão
    A, B = ela.onde("braco.R", 0), ele.onde("braco.R", 0); D = (B - A).normalized(); C = A.lerp(B, .5) + Vector((-.02, -.05, -.01))   # as duas mãos direitas se prendem pelo pulso
    if g1 > 0:
        Pa["alvo.R"] = dict(em="mundo", t=tuple(C - D * .02), polo=(-.7, .3, -.7), dedos=tuple(D), palma=(.3, -1, .2), w=g1, mola=False); Pa["punho.R"] = .1 + .6 * g1
        Pb["alvo.R"] = dict(em="mundo", t=tuple(C + D * .03), polo=(.5, .5, .7), dedos=tuple(-D), palma=(-.3, 1, -.2), w=g1, mola=False); Pb["punho.R"] = -.1 + .8 * g1
    if g2 > 0: Pb["alvo.L"] = dict(em="mundo", t=tuple(C - D * .06 + Vector((.05, -.05, .05))), polo=(.9, -.3, .6), dedos=tuple(-D + Vector((-.3, 0, 0))), palma=(-.8, .3, -.4), w=g2, mola=False); Pb["punho.L"] = .6 * g2
    ela.pose(f, Pa, 0, False); ele.pose(f, Pb, 0, False)
def _torto(V, h, e, a, b_):   # entorta o antebraço sem mexer no punho: nada de vara reta
    R = []
    for v in V: t_ = max(0, min(1, v.z / h)); k = 1 + .9 * (1 - t_); R.append(Vector((v.x * k + a * math.sin(math.pi * t_) + b_ * math.sin(math.tau * t_), v.y * k, v.z)) if v.z < h * .985 else v)
    return R
def _garras(ela, N):   # braços que sobem do breu e agarram perna, saia e cintura; esticam com ela e às vezes escapam
    m = mat("c_cera"); nt = m.node_tree; p_ = nt.nodes["Principled BSDF"].inputs["Base Color"]; x_ = nt.nodes.new("ShaderNodeMix"); x_.data_type = "RGBA"; x_.blend_type = "MULTIPLY"; x_.inputs[0].default_value = 1; x_.inputs[7].default_value = (.20, .30, .32, 1); nt.links.new(p_.links[0].from_socket, x_.inputs[6]); nt.links.new(x_.outputs[2], p_); next((setattr(p.inputs["Emission Strength"], "default_value", 0) for p in m.node_tree.nodes if p.type == "BSDF_PRINCIPLED"), None); L_ = []
    for i, (osso, u, base, h, e, dx, entra, solta) in enumerate((("pe.L", .1, (.55, .55, -2.3), 1.55, .085, .00, 1, None), ("canela.R", .55, (-.62, .45, -2.3), 1.75, .088, .00, 1, 70), ("canela.L", .15, (.98, .30, -2.2), 1.9, .080, .02, 8, None), ("coxa.R", .55, (-1.05, .50, -2.2), 2.1, .082, -.03, 16, 82), ("quadril", .2, (.40, .62, -2.4), 2.35, .086, .12, 46, None), ("antebraco.L", .8, (1.45, .40, -2.2), 2.7, .076, .02, 50, 64))):
        R = random.Random(40 + i); G = [(R.uniform(-.6, .6), R.uniform(.95, 1.15), R.uniform(.3, 1)) for _ in range(5)]; cur = (R.uniform(.10, .20) * (1 if i % 2 else -1), R.uniform(-.07, .07)); V, F = _malha_mao(h, e, G, 74, 4, longo=1.35); V = _torto(V, h, e, *cur); me = bpy.data.meshes.new("garra_fundo"); me.from_pydata(V, [], F); uv = me.uv_layers.new(); [setattr(uv.data[li], "uv", ((0, 0), (1, 0), (1, 1), (0, 1), (.5, 1), (0, .5))[k]) for p in me.polygons for k, li in enumerate(p.loop_indices)]; me.materials.append(m); o = bpy.data.objects.new("garra_fundo", me); cena.collection.objects.link(o); o.shape_key_add(name="base"); k = o.shape_key_add(name="abre"); W, _ = _malha_mao(h, e, G, 8, -14, longo=1.35); W = _torto(W, h, e, *cur); [setattr(k.data[j], "co", v) for j, v in enumerate(W)]; c = o.shape_key_add(name="curva"); W, _ = _malha_mao(h, e, G, 74, 4, longo=1.35); W = _torto(W, h, e, cur[0] * 2.2, cur[1] - .05); [setattr(c.data[j], "co", v) for j, v in enumerate(W)]; c.slider_min = -1; o.rotation_mode = "QUATERNION"; L_.append((o, k, c, osso, u, Vector(base), h + e * 2.3, dx, entra, solta, R.random()))
    ela.garras = L_
def _move_garras(b, f, N):
    for o, k, c, osso, u, base, alt, dx, entra, solta, fa in b.garras:
        alvo = b.onde(osso, 0).lerp(b.onde(osso), u) + Vector((dx, .035, 0)); p = tl(f, [(entra - 9, 0), (entra + 1, 1)]) if entra > 1 else 1
        if solta: p = min(p, tl(f, [(solta, 1), (solta + 5, .35), (solta + 14, .55)]))
        solto = base + Vector((.20 * sen(f / 33 + fa), 0, alt * .80 + .12 * sen(f / 24 + fa))); t = solto.lerp(alvo, p); d = t - base; o.location = base; z = d.normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); q = Matrix((x, y, z)).transposed().to_quaternion()   # palma virada para a câmera
        if o.get("ok") and o.rotation_quaternion.dot(q) < 0: q.negate()
        o["ok"] = 1; o.rotation_quaternion = q; o.scale = (1, 1, d.length / alt); k.value = 1 - p + .10 * max(0, sen(f / 9 + fa)); c.value = .10 * sen(f / 21 + fa) * (1 - p * .8)
        for s, n in ((o, "location"), (o, "rotation_quaternion"), (o, "scale"), (k, "value"), (c, "value")): s.keyframe_insert(n, frame=f)
def nada(b, ac, f, N, BO=()):
    if ac == "boia": return _boia(b, f, N)
    par = {a: o for o, a, *_ in BO}
    if ac != "afunda" or "mergulha" not in par: return   # os dois são resolvidos juntos, no quadro dela
    if not hasattr(b, "garras"): _garras(b, N); b.hist = {}
    _resgate(b, par["mergulha"], f, N); _move_garras(b, f, N); b.hist[f] = b.onde("cabeca", 0).lerp(b.onde("cabeca"), .28) + Vector((0, -.16, 0)); ele = par["mergulha"]; b.hist[-f] = ele.onde("cabeca", 0).lerp(ele.onde("cabeca"), .28) + Vector((0, -.16, 0))
    if f == N: _bolhas(lambda q: b.hist[q], N, [(1, 9, 26), (13, 18, 14), (34, 38, 10), (44, 54, 34), (73, 78, 14), (87, 91, 8)]); _bolhas(lambda q: b.hist[-q], N, [(2, 5, 7), (45, 49, 9), (66, 70, 5)], .06, .8)
_age_vida = age
def age(b, ac, f, i, N, st, BO=()):
    if ac in ("boia", "afunda", "mergulha"): return nada(b, ac, f, N, BO)
    if ac == "atravessa": return _atravessa(b, f, N, st)
    return _age_vida(b, ac, f, i, N, st, BO)
# ---------- porão ----------
PORTA = (4.6, 5.9)   # as duas paredes têm um vão nesse trecho: quem passa entra por um e sai pelo outro
def _grupo(M, fn):   # monta um móvel na origem dele e leva para o lugar
    ini = {k: len(v[0]) for k, v in TX.items()}; fn()
    for k, L in TX.items():
        for i in range(ini.get(k, 0), len(L[0])): L[0][i] = tuple(M @ Vector(L[0][i]))
def _parede_vao(s):
    a, b = PORTA; x = s * 2.4
    for y0, y1, z0, z1, u in ((-6, a, 0, 2.3, 6), (b, 9, 0, 2.3, 3.4), (a, b, 2.02, 2.3, .9)): P = [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)]; q4(P if s < 0 else P[::-1], "c_bloco", u, (z1 - z0) / 2.3)
    for y in (a, b): cx(x + s * .10, y, 0, .30, .11, 2.05, "madeira", 1, 4)
    cx(x + s * .10, (a + b) / 2, 2.0, .30, b - a + .11, .11, "madeira", 3, 1); cx(x + s * 1.5, b + .06, 0, 2.7, .10, 2.3, "c_bloco", 2, 1); cx(x + s * 1.5, a - .06, 0, 2.7, .10, 2.3, "c_bloco", 2, 1); cx(x + s * 2.9, (a + b) / 2, 0, .1, 1.5, 2.3, "c_treva")
def estante_porao():
    R = random.Random(9)
    [cx(-2.17, y, 0, .42, .05, 1.85, "ferro") for y in (.10, 1.10, 2.10)]
    for z in (.30, .80, 1.30, 1.78):   # estante com vidros
        cx(-2.17, 1.10, z, .42, 2.05, .04, "c_tabua", 1, 4); y = .22
        while y < 2.0 and z < 1.7: h, r = R.uniform(.15, .27), R.uniform(.05, .075); torno([(0, 0), (r, 0), (r, h * .78), (r * .7, h * .88), (r * .7, h), (0, h)], R.choice(("c_verde_metal", "creme", "telha", "vinho", "branca")), em(-2.12 + R.uniform(-.06, .06), y, z + .04), 10); (cx(-2.12, y, z + .04 + h, r * 1.7, r * 1.7, .025, "ferro") if R.random() < .7 else None); y += r * 2 + R.uniform(.02, .12)
def caldeira_porao():
    torno([(0, 0), (.36, 0), (.36, .10), (.33, .12), (.33, 1.42), (.24, 1.60), (0, 1.66)], "c_trem_ferrugem", em(1.95, 1.55, .12), 16, 3, 2); [cx(1.95 + a * .24, 1.55 + b * .24, 0, .06, .06, .16, "ferro") for a in (-1, 1) for b in (-1, 1)]; [torno([(.332, z), (.350, z), (.350, z + .05), (.332, z + .05)], "ferro", em(1.95, 1.55, .12), 16) for z in (.35, .85, 1.30)]; cx(1.62, 1.40, .42, .05, .26, .24, "ferro"); torno([(0, 0), (.07, 0), (.07, .03), (0, .03)], "branca", em(1.60, 1.60, 1.05, 0, -90), 12)
def canos_porao(): tubo_([(1.95, 1.55, 1.75), (1.95, 1.55, 2.12), (1.95, 2.4, 2.14), (1.95, 8.3, 2.14)], .065, "c_trem_ferrugem", 9); tubo_([(1.70, 1.35, 1.2), (1.45, 1.2, 1.5), (1.45, 1.2, 2.16), (-2.1, 1.2, 2.18)], .032, "ferro", 7); tubo_([(-2.28, -4, 1.95), (-2.28, 2.8, 1.95)], .045, "ferro", 7)
def bancada_porao():
    R = random.Random(9)
    cx(1.95, -.15, .78, .75, 1.50, .06, "c_tabua", 1, 3); [cx(1.95 + a * .32, -.15 + b * .68, 0, .07, .07, .78, "madeira") for a in (-1, 1) for b in (-1, 1)]; cx(2.36, -.15, 1.05, .04, 1.4, .80, "c_tabua", 1, 3); [cx(2.31, -.70 + k * .20, 1.30, .02, .035 + .03 * (k % 3), .26 + .08 * (k % 2), ("metal", "ferro", "madeira")[k % 3], R=(R.uniform(-9, 9), 0, 0)) for k in range(6)]; cx(1.75, -.40, .84, .16, .30, .12, "ferro", R=(0, 0, 20)); cx(1.80, .15, .84, .30, .20, .16, "c_estofo")
def cadeira_velha(x, y, g): M = em(x, y, 0, 0, 0, g); ini = {k: len(v[0]) for k, v in TX.items()}; cx(0, 0, .44, .42, .42, .04, "madeira"); [cx(a * .18, b * .18, 0, .04, .04, .44, "madeira") for a in (-1, 1) for b in (-1, 1)]; [cx(a * .18, .19, .46, .04, .04, .52, "madeira") for a in (-1, 1)]; [cx(0, .19, z, .36, .025, .08, "madeira") for z in (.62, .80, .92)]; return [L[0].__setitem__(i, tuple(M @ Vector(L[0][i]))) for k, L in TX.items() for i in range(ini.get(k, 0), len(L[0]))]
def colchao(x, y): cx(x - 1.35, y + 6.95, .0, .95, 1.9, .20, "c_estofo", 2, 3); cx(x - 1.35, y + 7.65, .20, .60, .36, .10, "creme"); cx(x - 1.13, y + 6.75, .20, .85, 1.0, .05, "c_carpete", 2, 2, R=(3, 4, 12))
def boneca(x, y): cx(x, y - .03, .48, .13, .10, .20, "rosinha"); torno([(0, 0), (.075, .02), (.095, .08), (.075, .15), (0, .18)], "creme", em(x, y - .05, .68), 10); [cx(x + a * .04, y - .15, .40, .035, .05, .12, "creme") for a in (-1, 1)]; [cx(x + a * .035, y - .145, .765, .022, .01, .022, "breu") for a in (-1, 1)]
def l_porao(t):   # porão filmado com visão noturna: oficina largada, caldeira, prateleira de vidros, duas portas
    R = random.Random(9); chao("c_concreto", 5.6, -6, 9, 0, 8, 10); q4([(-5.6, -6, 2.3), (5.6, -6, 2.3), (5.6, 9, 2.3), (-5.6, 9, 2.3)], "c_tabua", 6, 10); [cx(0, y, 2.06, 4.8, .16, .24, "tronco", 6, 1) for y in (-2.6, -1.2, .2, 1.6, 2.9, 4.4, 5.8, 7.2)]; q4([(-2.4, 8.4, 0), (2.4, 8.4, 0), (2.4, 8.4, 2.3), (-2.4, 8.4, 2.3)], "c_bloco", 2.6, 1); [_parede_vao(s) for s in (-1, 1)]
    for r in range(4):   # contagem riscada na parede do fundo
        for g in range(5 if r < 2 else 3): X, Z_ = .10 + g * .42, 1.80 - r * .26; [cx(X + k * .075, 8.37, Z_, .016, .02, .17 + R.uniform(-.02, .02), "branca", R=(0, R.uniform(-5, 5), 0)) for k in range(4)]; cx(X + .11, 8.36, Z_ + .075, .34, .02, .015, "branca", R=(0, 24, 0))
    _grupo(em(-1.12, 8.10, 0, 0, 0, -90) @ em(2.17, -1.10, 0), estante_porao); _grupo(em(-.35, 5.55, 0), caldeira_porao); _grupo(em(-.35, 5.55, 0), canos_porao); _grupo(em(-.12, 2.75, 0), bancada_porao)
    colchao(0, 0)   # colchão no chão
    cadeira_velha(.55, 6.8, 168); boneca(.55, 6.8)   # boneca esquecida
    for x, y, n in ((-.62, 2.2, 9), (.95, 4.3, 12), (-1.30, 4.4, 7)):   # correntes
        for k in range(n): cx(x + .012 * math.sin(k), y, 2.04 - k * .085, .045 if k % 2 else .014, .014 if k % 2 else .045, .10, "ferro")
        tubo_([(x, y, 2.04 - n * .085 + .02), (x + .05, y, 2.0 - n * .085), (x + .03, y, 1.93 - n * .085), (x - .04, y, 1.96 - n * .085)], .014, "ferro", 6)
    for x, y, w, h, g in ((-1.92, 3.55, .62, .52, 8), (-1.90, 3.52, .46, .40, -14), (-1.72, 2.75, .5, .42, 22)): cx(x, y, (0 if (x, h) not in ((-1.90, .40), (9, 9)) else (.52 if x < 0 else .7)), w, w, h, "c_caixa" if False else "madeira", 2, 2, R=(0, 0, g))
    cx(-.75, 1.0, 1.72, .010, .010, .34, "breu"); torno([(0, 0), (.035, .03), (.030, .07), (.016, .10), (0, .10)], "branca", em(-.75, 1.0, 1.63), 9); [cano_p([(x, y, 2.28), (x + R.uniform(-.05, .05), y, 2.28 - R.uniform(.15, .5))], .006, "breu") for x, y in [(R.uniform(-2.2, 2.2), R.uniform(-1, 7)) for _ in range(26)]]
    [cx(x_ := R.uniform(-2.1, 2.1), R.uniform(-2, 7), 0, R.uniform(.03, .14), R.uniform(.03, .12), .018, R.choice(("branca", "c_concreto", "madeira")), R=(0, 0, R.uniform(0, 90))) for _ in range(90)]; monta(); poca(-.45, .9, .55, .32, .012); poca(.8, 3.1, .42, .5, .012); papel(-1.9, 1.9, -1, 7, 16); monta(); entulho(-2.2, 2.2, -1, 8, 4, .05)
    feixe((.45, -1.6, 1.45), (-.1, 6.0, .80), 330, (1, 1, 1), 32, .04); [(lampada(x, 3.75, 1.0, 26, (1, 1, 1), .25), setattr(bpy.context.scene.collection.objects[-1], "name", "SemHalo")) for x in (-1.3, 0, 1.3)]; lampada(1.2, 6.6, 1.9, 7, (1, 1, 1), .12); lampada(-3.4, 5.2, 1.6, 90, (1, 1, 1), .2); lampada(3.4, 5.2, 1.6, 60, (1, 1, 1), .2)   # luz infravermelha da câmera e um resto de luz em cada sala
def _atravessa(b, f, N, st):
    """sai da sala da esquerda, para no corredor, vira a cabeça para a câmera e some na porta da direita; pés no chão"""
    if not hasattr(b, "brilho"):   # os olhos devolvem o infravermelho da câmera, como os de bicho
        for q in {m for o in b.malhas for m in o.data.materials if m and m.use_nodes}:   # pele pálida no infravermelho, para sair do fundo
            p_ = q.node_tree.nodes.get("Principled BSDF")
            if p_ and p_.inputs["Base Color"].links: q.node_tree.links.new(p_.inputs["Base Color"].links[0].from_socket, p_.inputs["Emission Color"]); p_.inputs["Emission Strength"].default_value = .9
        m = mat_cor("olho_ir", (1, 1, 1), .5, 9); b.pose(f, {}, 0, False); b.brilho = []
        for x in (-.045, .045):
            q, _ = b.toque("cabeca", (x, -.6, .085), (x, 0, .085)); o = bpy.data.objects.new("olho_ir", bpy.data.meshes.new("olho_ir")); bm = __import__("bmesh").new(); __import__("bmesh").ops.create_icosphere(bm, subdivisions=1, radius=.017); bm.to_mesh(o.data); bm.free(); o.data.materials.append(m); cena.collection.objects.link(o); o.visible_shadow = False; b.brilho.append((o, b.W["cabeca"].inverted() @ (b.a.matrix_basis.inverted() @ q - b.p["cabeca"])))
    vel = tl(f, [(3, 0), (7, 1), (28, 1), (32, 0), (47, 0), (50, 1.7), (N, 1.9)]); st[0] += .140 * vel; b.p_ = getattr(b, "p_", 0) + .140 * vel / 1.25; p = b.p_; an = min(1, vel); olha = tl(f, [(32, 0), (35, 1), (46, 1), (49, 0)]); s = sen(p)
    P = dict(quadril=(12 + 3 * cos_(2 * p), 7 * s * an, 0), peito=(16 + 4 * sen(f / 30), 8 * s * an, 0), pescoco=(6 + 8 * olha, 10 * olha, 0), cabeca=(12 + 6 * olha, 22 * olha + (20 if f in (40, 41, 44) else 0), 5 * sen(f / 11)), queixo=(6 + 24 * olha, 0, 0))
    for L, q, d in ((".L", 1, 0), (".R", -1, .5)): u = p + d; c = cos_(u); sobe = max(0, -sen(u)); P["coxa" + L] = (-26 * c * an - 14 * sobe * an - 6, 0, 0); P["canela" + L] = (12 + 40 * sobe * an, 0, 0); P["pe" + L] = (-6 + 10 * c * an, 0, 0); P["braco" + L] = (18 * c * an * (1 if L == ".L" else .25) + 6, -q * (8 + 22 * olha), 0); P["antebraco" + L] = (-16 - 10 * sen(u + .1), 0, 0); P["mao" + L] = (12 * sen(f / 13 + d), 0, 0)
    for n in list(P):
        if n not in b.R: P.pop(n)
    b.a.rotation_euler.z = math.radians(90 - 78 * olha); b.a.keyframe_insert("rotation_euler", frame=f); b.pose(f, P, 0, False); baixo = min((b.a.matrix_basis.inverted() @ b.onde("pe" + L, 1)).z for L in (".L", ".R")); b.z0 = getattr(b, "z0", None) if getattr(b, "z0", None) is not None else min(b.F["pe.L"].z, b.F["pe.R"].z); b.a.location = (st[0], st[1], (b.z0 - baixo) * b.e); b.a.keyframe_insert("location", frame=f)
    for o, d in b.brilho: o.location = b.mundo(b.p["cabeca"] + b.W["cabeca"] @ d); o.keyframe_insert("location", frame=f)
LUGARES.update(piscina=l_piscina, mar=l_mar, porao=l_porao)
for k in ("piscina", "mar", "porao"): DETALHES.pop(k, None)
NEVOA["porao"] = (.018, (.8, 1, .85), 0); NEVOA["mar"] = (.035, (.50, .92, .96), 0); NEVOA.pop("piscina", None)
CENAS.update(
    olhos=("olhos", "penumbra", 44, "busto", [("iris", "base", 0, 0, 0, "treme", [(0, "cansado", "neutra"), (10, "esq", "tremida"), (20, "dir", "tremida"), (30, "marejado", "o")])]),
    porao=("porao", "sala", 72, ((0, -2.6, 1.40), (0, 1, 1.26), 20, (0, .008, 0)), [("insepulto", "base", -3.35, 5.25, 90, "atravessa", [])]),
    piscina=("piscina", "agua", 60, ((.05, -.42, 4.7), (.02, .10, 0), 38, (0, 0, -.006)), [("garota", "uniforme", 0, -.86, 0, "boia", [(0, "fechado", "neutra"), (34, "meio", "neutra")])]),
    mar=("mar", "fundo", 96, ((0, -5.9, 1.15), (0, 0, 1.45), 38, (0, .003, 0)), [("garota", "uniforme", .10, 0, 0, "afunda", [(0, "marejado", "grito"), (11, "apertado", "tremida"), (21, "marejado", "o"), (34, "apertado", "tremida"), (44, "choro", "grito"), (57, "apertado", "tremida"), (68, "marejado", "o"), (86, "apertado", "tremida")]), ("garoto", "uniforme", -.55, .2, 0, "mergulha", [(0, "neutro", "tremida"), (26, "apertado", "dentes"), (44, "marejado", "grito"), (57, "apertado", "dentes"), (80, "marejado", "tremida")])]))

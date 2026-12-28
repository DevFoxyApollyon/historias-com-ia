# Planos de bastidores do elenco (b_*), bichos, passeio e roupas novas. Carregado dentro de anima.py.
CAB = "neutro", "neutra"
def b_mov(b, f, P, *r): b.pose(f, P); b.rosto(f, *r) if r else None
def p_b_claquete(N=60):   # ADM bate a claquete, aponta e grita ação; atrás a equipe passa
    cenario("estudio", "estudio"); a = E("adm", x=.02); k = E("kael", x=-2.0, y=1.5, giro=90); n = E("nina", x=.95, y=1.9, giro=-60); g = E("agente", x=.48, y=2.0, giro=60); cl, br = mat("claquete"), mat("branco"); b_camera(-1.05, 1.1, 150)
    base = prisma("Claquete", [(-.17, -.14), (.17, -.14), (.17, .10), (-.17, .10)], .016, cl, lambda u, v, w: Vector((u, w, v))); hz = malha("Haste", [(0, -.012, 0), (.34, -.012, 0), (.34, -.012, .045), (0, -.012, .045), (0, .012, 0), (.34, .012, 0), (.34, .012, .045), (0, .012, .045)], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (3, 2, 6, 7), (0, 3, 7, 4), (1, 2, 6, 5)], br); tx = base.data.uv_layers[0]; x = -2.0
    for p in base.data.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): v = base.data.vertices[vi].co; tx.data[li].uv = (.02 + .96 * (v.x + .17) / .34, .02 + .96 * (v.z + .14) / .24)
    for f in range(1, N + 1):
        ap = tl(f, [(30, 0), (37, 1)]); ab = tl(f, [(5, 4), (15, 42), (21, 48), (23, 0)]); ba = tl(f, [(22, 0), (23.5, 1), (30, 0)]); m = tv(f, [(1, (.0, -.34, 1.05)), (9, (.0, -.36, 1.22)), (22, (.0, -.37, 1.21)), (30, (-.02, -.36, 1.20)), (40, (-.17, -.30, 1.00))]) + Vector((.004 * sen(f / 9), 0, -.018 * ba)); inc = tl(f, [(30, 0), (40, -16)])
        P = parado(f, .2, b=a); P["rabo"] = 4 + 8 * ap; R_ = Matrix.Rotation(math.radians(-inc), 3, "Y"); ponta = m + R_ @ (Vector((-.17, 0, .10)) + Matrix.Rotation(math.radians(-ab), 3, "Y") @ Vector((.30, .0, .040))); base.location = m; base.rotation_euler = (0, math.radians(-inc), 0); hz.location = m + R_ @ Vector((-.17, 0, .10)); hz.rotation_euler = (0, math.radians(-ab - inc), 0)
        for o in (base, hz): o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_euler", frame=f)
        P["alvo.R"] = dict(em="mundo", t=m + R_ @ Vector((-.165, .035, -.115)), dedos=(.75, -.5, .35), palma=(.3, -1, .1), polo=(-1, .2, -.8)); P["punho.R"] = .55
        P["alvo.L"] = dict(em="mundo", t=(ponta + Vector((.035, .055, -.02))).lerp(Vector((.30, -.46, 1.44)), ap), dedos=Vector((-.45, -.75, .35)).lerp(Vector((.35, -1, .10)), ap), palma=Vector((-.4, -.4, -1)).lerp(Vector((-.1, 0, -1)), ap), polo=(1, .2, -.8)); P["punho.L"] = .5 - .35 * ap
        soma(P, cabeca=(tl(f, [(17, 0), (22, 8), (27, -6), (40, 0)]), tl(f, [(0, -5), (26, -5), (36, 9)]), 0), peito=(4 * ap + 5 * ba, 0, -12 * ap)); P["altura"] -= .02 * ba; a.pose(f, P)
        a.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (22, "apertado"), (26, "bravo"), (46, "piscadela")]), (9,)), degrau(f, [(0, "neutra"), (26, "a"), (29, "grito"), (40, "a"), (46, "presa")]))
        P = andar(f, 26, .9, b=k); k.pose(f, P); x += k.passo * k.e; anda(k, f, x); k.rosto(f, "neutro", "canto"); P = parado(f, .3, b=n); n.pose(f, soma(P, antebraco_L=(-54 + 16 * sen(f / 17), 0, 10 * sen(f / 23)), cabeca=(0, 5 * sen(f / 19), 0))); n.rosto(f, pisca(f, "neutro", (15, 44)), degrau(f, [(0, "a"), (6, "e"), (12, "neutra"), (20, "a"), (25, "sorriso")])); g.pose(f, soma(parado(f, .7, -1, g), cabeca=(5 * sen(f / 18), 0, 0))); g.rosto(f, pisca(f, "neutro", (30,)), "canto"); foco(f, 3.0); camera(f, (-.15, -3.0 + f * .006, 1.55), (0, 0, 1.38), 48, 1.4, 2)
    return N
def p_b_corre(N=54):   # corre pelo estúdio: o cachorro persegue galopando, a turma foge rindo
    cenario("estudio", "estudio"); T = [(E("davi", giro=-90), .0, .0, "louco", "grito"), (E("luna", giro=-90), .85, .60, "susto", "a"), (E("ruan", giro=-90), 1.55, -.10, "feliz", "riso")]; c = Boneco("cachorro", "pe", (0, 0), -90, 1.15); v = .096
    for f in range(1, N + 1):
        x0 = 3.0 - v * f
        for i, (b, dx, y, o, bo) in enumerate(T):   # a passada de cada um define o ciclo; a velocidade é a mesma
            ci = .205 * 8 * b.j["passada"] * b.e / v; P = correr(f + i * 5, ci, b=b); vi = tl(f, [(18 + i * 8, 0), (24 + i * 8, 1), (34 + i * 8, 1), (40 + i * 8, 0)]); soma(P, cabeca=(0, 0, (34 if i != 1 else -30) * vi), peito=(0, 0, (12 if i != 1 else -10) * vi)); b.pose(f, P); anda(b, f, x0 + dx, y); b.rosto(f, pisca(f, o, (12 + i * 9,)), bo)
        c.pose(f, galope(f, 12), 0, False); anda(c, f, x0 + 2.60 - .30 * tl(f, [(0, 0), (54, 1)]), -.05); c.rosto(f, "feliz" if f % 24 > 12 else "neutro", "riso"); camera(f, (x0 + .75, -6.6, 1.05), (x0 + 1.1, 0, .90), 43, 2.2, -2)
    return N
def p_b_danca(N=96):   # coreografia no fundo verde: quatro passos, cada um com o seu peso
    cenario("estudio", "estudio"); T = [(E("garota", "vestido", 0, -.25), 0), (E("mel", "base", -.74, .35), .0), (E("clara", "base", .74, .35), .0), (E("adm_mascara", "base", -.38, 1.25), .0), (E("ambar", "base", .40, 1.25), .0)]; caixa(0, 1.3, 0, 1.9, .9, .36, mat("madeira"), 4, 1); T[3][0].a.location.z = T[4][0].a.location.z = .36
    for f in range(1, N + 1):
        for i, (b, fa) in enumerate(T):
            g = f - (0, 1, 2, 3, 1)[i]; ps = degrau(f, [(0, 0), (25, 1), (49, 2), (73, 3)]); P = dancar(g, ps, fa, 12, b); gi = tl(f, [(43, 0), (52, 360)]) if i in (0, 3) else 0
            if 43 < f < 52 and gi: P["altura"] += .03; P["alvo.L"] = dict(em="peito", t=(.36, -.10, b.oz - .06), polo=(.3, 1, -.3)); P["alvo.R"] = dict(em="peito", t=(-.36, -.10, b.oz - .06), polo=(-.3, 1, -.3))
            b.a.rotation_euler.z = math.radians(gi); b.pose(f, P); b.a.keyframe_insert("rotation_euler", frame=f)
            b.rosto(f, degrau(f, [(0, ("neutro", "feliz", "piscadela", "neutro", "neutro")[i]), (25, ("feliz", "neutro", "feliz", "neutro", "safado")[i]), (49, ("piscadela", "feliz", "neutro", "neutro", "feliz")[i]), (73, ("safado", "piscadela", "safado", "neutro", "piscadela")[i])]), degrau(f, [(0, "sorriso"), (25, "riso"), (49, ("presa", "riso", "sorriso", "neutra", "riso")[i]), (73, ("canto", "riso", "presa", "neutra", "canto")[i])]))
        camera(f, (-.15 + .004 * f, -6.3 + .010 * f, 1.25), (0, .2, 1.08), 50, 1.4, 3 * sen(f / 48))
    return N
def p_b_armas(N=72):   # ensaio com armas de cena: sobem a arma, dois tiros de festim, abaixam e relaxam
    cenario("estudio", "estudio"); e = E("espia", x=-.46, y=0, giro=14); g = E("agente", x=.50, y=.30, giro=-12); b = E("bruno", x=0, y=1.45); na_mao(e, "pistola"); na_mao(g, "pistola"); na_mao(b, "facao")
    for f in range(1, N + 1):
        rec = lambda *Q: max([tl(f, [(q, 0), (q + 1, 1), (q + 8, 0)]) for q in Q])
        for bo, T_, ini, fim, alvo, fa in ((e, (22, 33), 3, 42, (-1.5, -6, 1.35), .1), (g, (27, 38), 6, 46, (1.7, -6, 1.4), .6)):
            q = tl(f, [(ini, .0), (ini + 9, 1), (fim + 6, 1), (fim + 15, 0)]); bx = tl(f, [(ini, 1), (ini + 9, 0), (fim, 0), (fim + 8, 1)]); r = rec(*T_); P = mirar(parado(f, fa, 1 if bo is e else -1, bo), max(q, .001), alvo, bo, r, bx); P["vento"] = 3 + 9 * r
            if bo is e:   # assopra e encosta a arma no ombro
                al = tl(f, [(fim + 10, 0), (fim + 20, 1)])
                if al > 0: P["alvo.R"] = dict(em="peito", t=(-.25, -.17, bo.oz - .06), dedos=(.10, -.15, 1), polegar=(.2, -1, -.1), polo=(-1, .2, -.8), w=al); P["alvo.L"] = dict(em="peito", t=(.20, -.045, bo.oz - .44), dedos=(-.7, -.4, -.5), palma=(-1, .3, 0), polo=(1, .8, 0), w=al)
                soma(P, cabeca=(0, -8 * al, 0))
            else: al = tl(f, [(fim + 8, 0), (fim + 16, 1)]); soma(P, cabeca=(0, 4 * al, -30 * al))
            P["punho.R"] = .86; bo.pose(f, P)
        e.rosto(f, pisca(f, degrau(f, [(0, "bravo"), (44, "safado"), (60, "piscadela")]), (18,)), degrau(f, [(0, "neutra"), (22, "dentes"), (26, "neutra"), (33, "dentes"), (37, "neutra"), (46, "canto")])); g.rosto(f, pisca(f, degrau(f, [(0, "bravo"), (50, "esq"), (62, "neutro")]), (16, 58)), degrau(f, [(0, "triste"), (27, "dentes"), (31, "triste"), (38, "dentes"), (42, "triste"), (54, "sorriso")]))
        P = parado(f, .4, b=b); v = tl(f, [(8, 0), (18, 1), (50, 1), (60, .3)]); su = rec(22, 27, 33, 38); P["alvo.R"] = dict(em="peito", t=(-.13, -.27, b.oz - .24 + .01 * sen(f / 21)), dedos=(.75, -.65, .1), polegar=(.45 - .3 * v, -.25, 1), polo=(-1, .2, -.6)); P["alvo.L"] = dict(em="peito", t=(.10 + .02 * sen(f / 25), -.27, b.oz - .20 + .10 * v), dedos=(-.75, -.45, .35), palma=(-.3, 0, -1), polo=(1, .2, -.6)); P["punho.R"] = .85; P["punho.L"] = .25; soma(P, cabeca=(10 - 12 * su, 5, 6 - 14 * tl(f, [(46, 0), (54, 1)])), ombro_L=(0, 0, .02 * su), ombro_R=(0, 0, .02 * su)); b.pose(f, P); b.rosto(f, "apertado" if su > .3 else pisca(f, "cansado", (12, 56)), degrau(f, [(0, "neutra"), (22, "dentes"), (42, "neutra"), (52, "riso")])); foco(f, 4.4); camera(f, (.05 - .002 * f, -4.8 + .008 * f, 1.40), (0, 0, 1.18), 48, 1.3 + rec(22, 27, 33, 38) * 2, -3)
    return N
def p_b_facas(N=88):   # duelo coreografado: corte e esquiva, golpe por cima bloqueado lâmina com lâmina, empurrão e risada
    cenario("estudio", "estudio"); a = E("raven", x=-.62, giro=80); b = E("rael", x=.62, giro=-80); s1 = E("iris", x=-1.05, y=2.0, giro=10); s2 = E("scarlet", x=1.0, y=2.1, giro=-12); na_mao(a, "faca"); na_mao(b, "facao"); md = mat("madeira"); caixa(-1.05, 2.36, 0, .6, .5, .44, md, 2, 2); caixa(1.0, 2.46, 0, .6, .5, .44, md, 2, 2); Z = 1.0
    CL = Vector((.0, -.06, 1.30))   # ponto onde as lâminas se encontram
    for f in range(1, N + 1):
        g = .010 * sen(f / 14); tre = (.004 * sen(f / 2.3) if 40 < f < 54 else 0); fim = tl(f, [(60, 0), (70, 1)]); emp = tl(f, [(42, 0), (47, .05), (51, -.05), (54, 0)])
        # --- raven (frente = +X): (quadro, pulso no mundo), direção da lâmina, direção dos dedos
        xa = tl(f, [(1, -.62), (10, -.66), (16, -.44), (22, -.46), (30, -.60), (38, -.52), (53, -.50), (59, -.68)]) + emp * .6; P = guarda_faca(a, f, 0); P["pernas"] = True
        W = tv(f, [(1, (-.32, -.16, 1.10)), (8, (-.44, -.34, 1.22)), (12, (-.42, -.42, 1.30)), (16, (.04, -.20, 1.22)), (20, (-.02, .20, 1.10)), (28, (-.30, -.10, 1.10)), (35, (-.24, -.14, 1.18)), (39, CL + Vector((-.15, .015, -.115))), (53, CL + Vector((-.15, .015, -.115))), (60, (-.42, -.22, 1.00)), (70, (-.60, -.24, .86))]) + Vector((emp, 0, g + tre)); T = tv(f, [(1, (.55, 0, 1)), (12, (-.2, -.7, 1)), (16, (1, -.2, .15)), (20, (.6, 1, .0)), (30, (.55, 0, 1)), (39, (.10, -.62, .80)), (53, (.10, -.62, .80)), (62, (.5, -.2, -.6)), (72, (.35, -.2, -1))]); F_ = tv(f, [(1, (1, 0, -.4)), (12, (.3, -.5, .5)), (16, (.6, 1, 0)), (20, (-.2, 1, 0)), (30, (1, 0, -.4)), (39, (1, .3, .45)), (53, (1, .3, .45)), (62, (.3, 0, -1)), (72, (.1, 0, -1))])
        P["alvo.R"] = dict(em="mundo", t=W, polegar=T, dedos=F_, polo=(-.3, -.6, -1), mola=False); P["alvo.L"] = dict(em="mundo", t=tv(f, [(1, (-.42, .10, 1.18)), (16, (-.58, .24, 1.05)), (30, (-.42, .10, 1.18)), (39, (-.28, .10, 1.22)), (53, (-.24, .10, 1.24)), (62, (-.62, .22, .92)), (72, (-.50, .02, 1.02))]), dedos=(.45, -.1, 1), palma=(1, 0, 0), polo=(-.2, .6, -1), mola=False)
        P["quadril"] = tuple(tv(f, [(1, (6, 0, -18)), (11, (4, 0, -34)), (17, (10, 0, 18)), (30, (6, 0, -18)), (39, (2, 0, -10)), (53, (8, 0, -6)), (64, (0, 0, 0))])); P["peito"] = tuple(tv(f, [(1, (9, 0, -8)), (11, (6, 0, -26)), (17, (16, 0, 24)), (30, (9, 0, -8)), (39, (0, 4, -8)), (53, (12, 4, -4)), (64, (4, 0, 0))])); P["cabeca"] = tuple(tv(f, [(1, (-9, 3, 22)), (11, (-8, 3, 50)), (17, (-14, 0, -34)), (30, (-9, 3, 22)), (39, (-6, 8, 16)), (53, (-8, 6, 12)), (64, (0, -6, -14))])); soma(P, peito=(5 * fim * abs(sen(f / 9)), 0, 0), cabeca=(-9 * fim * abs(sen(f / 9 + .05)), 0, 0)); P["altura"] = tl(f, [(1, -.09), (16, -.14), (30, -.09), (39, -.12), (53, -.10), (64, -.02)]) + g
        planta(P, a, f, ".L", [(1, -.46, .10), (11, -.46, .10), (16, -.22, .10), (21, -.22, .10), (28, -.44, .10), (35, -.44, .10), (39, -.36, .12), (53, -.36, .12), (59, -.62, .10)], gira=-8); planta(P, a, f, ".R", [(1, -.78, -.10), (12, -.78, -.10), (17, -.70, -.12), (24, -.70, -.12), (31, -.80, -.12), (54, -.80, -.12), (61, -.74, -.12)], gira=-14); a.a.location.x = xa; a.pose(f, P); anda(a, f, xa, 0)
        a.rosto(f, pisca(f, degrau(f, [(0, "bravo"), (13, "nojo"), (22, "bravo"), (38, "apertado"), (42, "bravo"), (60, "neutro"), (66, "feliz")]), (26,)), degrau(f, [(0, "neutra"), (13, "dentes"), (22, "triste"), (38, "dentes"), (56, "neutra"), (64, "riso")]))
        # --- rael (frente = -X)
        xb = tl(f, [(1, .62), (12, .60), (17, .80), (26, .78), (34, .60), (38, .46), (53, .50), (59, .74)]) + emp; P = guarda_faca(b, f, 0); P["pernas"] = True
        W = tv(f, [(1, (.34, .16, 1.16)), (14, (.46, .24, 1.12)), (18, (.70, .30, 1.20)), (27, (.62, .22, 1.52)), (32, (.60, .20, 1.72)), (36, (.38, .10, 1.62)), (39, CL + Vector((.21, .05, .115))), (53, CL + Vector((.21, .05, .115))), (60, (.52, .26, 1.10)), (70, (.66, .30, .92))]) + Vector((emp, 0, g + tre)); T = tv(f, [(1, (-.55, 0, 1)), (18, (-.4, 0, 1)), (32, (.35, -.1, 1)), (36, (-.4, -.1, 1)), (39, (-1, -.55, -.10)), (53, (-1, -.55, -.10)), (62, (-.5, .1, -.6)), (72, (-.3, 0, -1))]); F_ = tv(f, [(1, (-1, 0, -.4)), (18, (-1, .2, 0)), (32, (-.5, 0, .7)), (36, (-1, 0, -.3)), (39, (-.55, .3, -1)), (53, (-.55, .3, -1)), (62, (-.3, 0, -1)), (72, (-.1, 0, -1))])
        P["alvo.R"] = dict(em="mundo", t=W, polegar=T, dedos=F_, polo=(.4, .9, -.6), mola=False); P["alvo.L"] = dict(em="mundo", t=tv(f, [(1, (.40, -.14, 1.24)), (17, (.56, -.34, 1.36)), (30, (.40, -.22, 1.24)), (39, (.30, -.20, 1.12)), (53, (.30, -.20, 1.14)), (62, (.66, -.26, 1.0)), (72, (.62, -.20, 1.05))]), dedos=(-.45, .1, 1), palma=(-1, 0, 0), polo=(.2, -.8, -1), mola=False)
        P["quadril"] = tuple(tv(f, [(1, (6, 0, -14)), (12, (4, 0, -14)), (17, (-12, 0, -22)), (32, (-4, 0, -24)), (39, (10, 0, 8)), (53, (8, 0, 6)), (64, (0, 0, 0))])); P["peito"] = tuple(tv(f, [(1, (9, 0, -8)), (12, (8, 0, -10)), (17, (-16, 4, -16)), (32, (-10, 0, -18)), (39, (16, 0, 14)), (53, (12, 0, 12)), (64, (2, 0, 0))])); P["cabeca"] = tuple(tv(f, [(1, (-9, 3, 18)), (12, (-9, 3, 18)), (17, (14, -4, 30)), (32, (4, 0, 34)), (39, (-16, 0, -16)), (53, (-14, 0, -14)), (64, (-3, 6, 14))])); soma(P, peito=(5 * fim * abs(sen(f / 10 + .1)), 0, 0), cabeca=(-8 * fim * abs(sen(f / 10 + .15)), 0, 0)); P["altura"] = tl(f, [(1, -.09), (17, -.07), (32, -.05), (39, -.13), (53, -.11), (64, -.02)]) + g
        planta(P, b, f, ".L", [(1, .44, -.10), (13, .44, -.10), (18, .62, -.12), (32, .62, -.12), (38, .30, -.12), (53, .30, -.12), (59, .66, -.10)], gira=-8); planta(P, b, f, ".R", [(1, .80, .10), (11, .80, .10), (16, 1.00, .12), (34, 1.00, .12), (41, .82, .12), (55, .82, .12), (62, .84, .12)], gira=-14); b.a.location.x = xb; b.pose(f, P); anda(b, f, xb, 0)
        b.rosto(f, pisca(f, degrau(f, [(0, "bravo"), (14, "susto"), (24, "bravo"), (60, "neutro"), (68, "feliz")]), (8, 28)), degrau(f, [(0, "neutra"), (14, "o"), (24, "dentes"), (34, "grito"), (42, "dentes"), (58, "neutra"), (66, "riso")]))
        for i, q in enumerate((s1, s2)):
            su = max(tl(f, [(13, 0), (16, 1), (24, 0)]), tl(f, [(34, 0), (38, 1), (52, .3), (56, 0)])); P = sentar(parado(f, .3 + i * .4, b=q), 1, assento=.44, b=q); pa = tl(f, [(62, 0), (68, 1)]); c = max(0, -cos_(f / 8 + i * .3)); soma(P, peito=(-8 * su, 0, 0), cabeca=(-4 * su, 0, 5 * sen(f / 30 + i)))
            if pa:
                for L, k in ((".L", 1), (".R", -1)): P["alvo" + L] = dict(em="peito", t=(k * (.13 - .098 * c), -.26, q.oz - .12), dedos=(-k * .1, -.5, 1), palma=(-k, 0, 0), polo=(k, .2, -.8)); P["punho" + L] = -.1
            else: maos_no_colo(P, q)
            q.pose(f, P); q.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (14, "susto"), (26, "neutro"), (35, "susto"), (62, "feliz")]), (8,)), degrau(f, [(0, "neutra"), (14, "o"), (26, "tremida"), (35, "a"), (62, "riso")]))
        camera(f, (.20 - .005 * f, -5.6 + .006 * f, 1.10), (0, 0, 1.06), 49, 1.6 + 5 * max(0, tl(f, [(38, 0), (39, 1), (45, 0)])), -3)
    return N
def bengala(P, b, f, w=1.0, p=13, frente=.32):   # a ponta varre de um lado para o outro, um toque por passo; a outra mão tateia o ar
    s = sen(f / (2 * p)); h = b.hz / .68; P["alvo.R"] = dict(em="corpo", t=(-.17 + .055 * s * w, -.15, .47 * h), dedos=(.30 * s * w - (.32 - frente) * .5, -frente, -1), palma=(1, 0, .2 * s), polo=(-1, .5, -.5), mola=False); P["punho.R"] = .8
    P["alvo.L"] = dict(em="peito", t=(.13 + .035 * sen(f / 34), -.25 - .02 * sen(f / 23), b.oz - .24 + .035 * sen(f / 29)), dedos=(-.1, -1, .30 + .2 * sen(f / 21)), palma=(0, -.25, -1), polo=(1, .2, -.8), w=w); P["punho.L"] = -.1 + .12 * sen(f / 17); return P
def p_b_senta(N=84):   # pausa: sentam no banco, a criança faz carinho no cachorro, ele faz carinho no gato
    cenario("estudio", "estudio"); caixa(0, .62, 0, 2.5, .56, .435, mat("madeira"), 5, 1); G = [(E("garoto", "moletom", -.52, .24, 4), 0, 0), (E("hera", "base", .08, .24, 0), .3, 0), (E("selene", "base", .72, .24, -6), .6, 6)]; l = E("lis", "base", -.12, -.70, 74); d = Boneco("cachorro", "sentado", (.42, -.66), -72, 1.1); g = Boneco("gato", "sentado", (-.93, .60), 16, 1.0); g.a.location.z = .435
    for f in range(1, N + 1):
        c = sen(f / 30); d.pose(f, rabinho({"cabeca": (-5 + 3 * c, 5 * sen(f / 37) + tl(f, [(50, 0), (58, 9)]), 3 * c), "peito": (1.5 * sen(f / 18), 0, 0)}, f, 1.8, 7), 0, False); d.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (26, "feliz"), (62, "neutro"), (70, "feliz")]), (12,)), degrau(f, [(0, "neutra"), (20, "riso")])); d.a.keyframe_insert("location", frame=f)
        k = tl(f, [(26, 0), (36, 1)]); g.pose(f, rabinho({"cabeca": (-7 * k + 3 * k * sen(f / 30), 9 * k, -8 * k), "peito": (2 * sen(f / 40), 0, 0)}, f, .5, 26), 0, False); g.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (34, "feliz")]), (16,)), degrau(f, [(0, "neutra"), (22, "a"), (28, "neutra")]))
        for i, (b, fa, ini) in enumerate(G):
            q = tl(f, [(ini, 0), (ini + 17, 1)]) if ini else 1; P = sentar(parado(f, fa, b=b), q, assento=.435, b=b); P["vento"] = 2; maos_no_colo(P, b, tl(q, [(.55, 0), (1, 1)]))
            if i == 0: v = tl(f, [(20, 0), (32, 1)]); soma(P, cabeca=(9 * v, -4 * v, -30 * v), peito=(3 * v, 7 * v, -9 * v)); afagar(P, b, g, f, ".R", v, 34, (-.05, .04)) if v > 0 else None; b.rosto(f, pisca(f, degrau(f, [(0, "cansado"), (22, "esq"), (38, "feliz"), (70, "neutro")]), (12,)), degrau(f, [(0, "neutra"), (30, "sorriso")]))
            elif i == 1: k = tl(f, [(18, 0), (28, 1), (56, 1), (66, 0)]); ge = sen(f / 19); soma(P, cabeca=(3 + 5 * k * sen(f / 13), 6 * k, 20 * k), peito=(0, 0, 6 * k)); P["alvo.L"] = dict(em="peito", t=(.16 + .03 * ge, -.27, b.oz - .20 + .05 * ge), dedos=(.1, -.8, .55), palma=(-.4, .3, 1), polo=(1, .2, -.8), w=k) if k > .01 else P["alvo.L"]; b.rosto(f, pisca(f, degrau(f, [(0, "cansado"), (24, "dir"), (58, "cansado")]), (12, 44)), degrau(f, [(0, "triste")] + [(26 + j * 4, "a e neutra o a e".split()[j % 6]) for j in range(7)] + [(56, "sorriso")]))
            else: k = tl(f, [(40, 0), (50, 1)]); h = abs(sen(f / 10)) * k; soma(P, cabeca=(-3 + 6 * h, -6 * k, -16 * k), peito=(4 * h, 0, -4 * k)); P["alvo.R"] = dict(em="peito", t=(-.035, -.185, b.oz + .075), dedos=(.45, .15, 1), palma=(.1, 1, 0), polo=(-1, .1, -1), w=k) if k > .01 else P["alvo.R"]; P["punho.R"] = .2; b.rosto(f, "neutro", degrau(f, [(0, "neutra"), (34, "sorriso"), (48, "riso")]))
            b.pose(f, P)
        ac_ = tl(f, [(16, 0), (30, 1)]); P = parado(f, .5, b=l); s_ = sen(f / 26) * (1 - ac_); soma(P, peito=(5 + 9 * ac_, 0, 4), cabeca=(-4 + 10 * ac_, 9 * sen(f / 48) + 4 * ac_, 14 * s_ - 4)); bengala(P, l, f, 1 - ac_, frente=-.34)   # em pé: tateia com a bengala, ouve o cachorro e acha a cabeça dele
        if ac_ > .01: afagar(P, l, d, f, ".L", ac_, 30, (-.06, .05))
        l.pose(f, P); l.rosto(f, degrau(f, [(0, "neutro"), (20, "fechado"), (23, "neutro"), (34, "feliz")]), degrau(f, [(0, "o"), (18, "sorriso"), (36, "riso")])); camera(f, (-.12 + .002 * f, -5.5 + .010 * f, 1.20), (-.10, .1, .74), 50, 1.2, 2)
    return N
def p_b_monstros(N=66):   # o estúdio fica no escuro: a luz falha e, por um instante, dá para ver quem está parado atrás
    cenario("estudio", "terror"); m = E("mel", "base", -.34, .10, 12); a = E("yumi", "base", .42, .28, -14); na_mao(m, "pincel"); v = Boneco("vigilia", "base", (.05, 3.0), 0, 1.12); h = Boneco("mascarado", "base", (-1.9, 3.6), 14, 1.1); nevoa(.03, (.75, .82, 1), manchas=.05, y0=-4, y1=4.3, x=8, h=5)
    F_ = bpy.data.lights.new("lanterna", "SPOT"); F_.energy = 210; F_.color = (1, .88, .66); F_.spot_size = math.radians(46); F_.spot_blend = .8; o = bpy.data.objects.new("lanterna", F_); o.location = (.9, -2.6, 2.3); o.rotation_euler = (Vector((0, .2, 1.1)) - o.location).to_track_quat("-Z", "Y").to_euler(); cena.collection.objects.link(o)
    R_ = bpy.data.lights.new("contraluz", "POINT"); R_.color = (.62, .74, 1); R_.shadow_soft_size = .1; o = bpy.data.objects.new("contraluz", R_); o.location = (.4, 4.1, 2.9); cena.collection.objects.link(o)
    for f in range(1, N + 1):
        fal = 34 <= f < 43; F_.energy = 12 if fal else 210; R_.energy = 150 if 35 <= f < 42 else 0; F_.keyframe_insert("energy", frame=f); R_.keyframe_insert("energy", frame=f); vive_(v, f); vive_(h, f)
        su = tl(f, [(24, 0), (29, 1)]); vi = tl(f, [(46, 0), (54, 1)])
        for b, s, i in ((m, 1, 0), (a, -1, 1)):
            P = parado(f, .3 * i, s, b); t = 1.0 * sen(f / 6) * vi; soma(P, cabeca=(4 - 10 * su, 6 * s * su, s * (22 - 14 * su) + s * 52 * vi + t), peito=(-3 * su, 0, s * 20 * vi)); P["altura"] -= .035 * su
            for L, k in ((".L", 1), (".R", -1)): P["alvo" + L] = dict(em="peito", t=(k * .07, -.20, b.oz - .05), dedos=(-k * .3, -.2, 1), palma=(-k * .5, 1, 0), polo=(k, .3, -.9), w=su); P["punho" + L] = .5
            if b is m: P["punho.R"] = .8
            b.pose(f, P); b.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (24, "susto"), (52, "panico")]), (12,)), degrau(f, [(0, "a" if b is m else "sorriso"), (14, "sorriso"), (24, "o"), (52, "berro" if b is m else "ofego")]))
        camera(f, (.05, -4.3 + .010 * f, 1.42), (.02, .4, 1.38), 36, 1.6, 2)
    return N
def vive_(b, f):   # monstro parado demais: respira e inclina a cabeça
    for n, g in dict(peito=(2 * sen(f / 60), 0, 0), pescoco=(0, 5 * sen(f / 90), 0), cabeca=(0, 14 + 5 * sen(f / 80), 0)).items():
        if n in b.R: p = b.a.pose.bones[n]; R = b.R[n]; p.rotation_quaternion = (R.inverted() @ Euler([math.radians(w) for w in g]).to_matrix() @ R).to_quaternion(); p.keyframe_insert("rotation_quaternion", frame=f)
def p_b_mascara(N=48):   # o ADM gira e aparece mascarado
    cenario("estudio", "estudio"); a = E("adm"); m = E("adm_mascara")
    for f in range(1, N + 1):
        gi = tl(f, [(11, 0), (15, -26), (26, 372), (31, 360)]); v = tl(f, [(11, 0), (15, 1), (23, .6), (30, 0)]); pz = tl(f, [(28, 0), (36, 1)])
        for b, ve in ((a, f < 20), (m, f >= 20)):
            for o in cena.collection.objects:
                if o.parent == b.a: o.hide_render = not ve; o.keyframe_insert("hide_render", frame=f)
            P = parado(f, .3, b=b); P["altura"] -= .09 * v; P["rabo"] = 12; giro_ = 1 if 14 < f < 27 else 0; soma(P, cabeca=(tl(f, [(0, 0), (12, 8), (28, 10), (36, -4)]), tl(f, [(0, 0), (30, 0), (38, -13)]), 0), peito=(6 * v, 0, 8 * pz))
            for L, k in ((".L", 1), (".R", -1)): P["alvo" + L] = dict(em="peito", t=(k * (.18 + .20 * giro_), -.14, b.oz - .24 + .10 * giro_), polo=(k * .8, .8, -.4), w=v * (1 - pz)) if pz < .02 else dict(em="peito", t=(-.055, -.235, b.oz + .075) if k < 0 else (.20, -.03, b.oz - .47), dedos=(.55, .1, 1) if k < 0 else (-.7, -.4, -.5), palma=(.25, 1, 0) if k < 0 else (-1, .3, 0), polo=(k, .3 if k < 0 else 1, -.9 if k < 0 else 0), w=pz)
            P["punho.R"] = .1; b.a.rotation_euler.z = math.radians(gi); b.pose(f, P); b.a.keyframe_insert("rotation_euler", frame=f)
        a.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (8, "safado")]), (5,)), degrau(f, [(0, "neutra"), (8, "presa")])); foco(f, 2.6); camera(f, (-.10, -2.75 + .004 * f, 1.62), (0, 0, 1.52), 50, 1.2 + 2 * v, 2)
    return N
def p_b_grupo(N=84):   # foto de fim de gravação: o elenco inteiro
    cenario("estudio", "estudio"); T = []; frente = ["lis", "garoto", "adm", "garota", "mel"]; L = [q for q in NOVOS if q not in frente and q not in ("adm_mascara", "cavaleiro", "dama", "tessa", "otto")]; L.sort(key=lambda q: (not moca(q), q)); md = mat("madeira"); nf = math.ceil(len(L) / 6); W = [frente] + [L[i::nf] for i in range(nf)]; W[-1].insert(len(W[-1]) // 2, "cavaleiro"); topo_ = .44 * nf
    for j, fila in enumerate(W):
        n = len(fila); h = 0 if j < 2 else .44 * (j - 1); y = -1.9 + .56 * j
        if h: caixa(0, y + .1, 0, 3.9, .56, h, md, 7, 1)
        for i, q in enumerate(fila): x = (i - (n - 1) / 2) * (.58 if n < 7 else .54); b = E(q, "moletom" if q in ("garoto", "garota") else "base", x, y, -x * 7); b.a.location.z = h; T.append((b, j, i, q))
    c = Boneco("mascarado", "base", (-1.75, 3.95), 10, 1.15); d = Boneco("vigilia", "base", (1.7, 3.95), -8, 1.15); c.a.location.z = d.a.location.z = topo_ - 1.1; g = Boneco("gato", "sentado", (-.36, -2.5), 6, 1.1); k = Boneco("cachorro", "sentado", (.42, -2.5), -6, 1.1)
    for f in range(1, N + 1):
        for b, j, i, q in T:
            t0 = 6 + (i * 5 + j * 3) % 12; P = parado(f, b.fase, 1 if i % 2 else -1, b); gs = (i * 2 + j * 3) % 5; e = tl(f, [(t0, 0), (t0 + 10, 1)]); P["vento"] = 3; ju = 0
            for q0 in (44, 59): z0 = q0 + int(b.fase * 4); ju = max(ju, math.sin((f - z0) / 10 * math.pi) if z0 < f < z0 + 10 else 0); P["altura"] -= .07 * max(tl(f, [(z0 - 5, 0), (z0 - 1, 1), (z0 + 1, 0)]), tl(f, [(z0 + 9, 0), (z0 + 11, 1), (z0 + 16, 0)]))
            if q == "cavaleiro": gs = 5
            if j == 0: P = agachar(P, .92, 12, b)
            if q == "adm": acenar(P, e, f, ".R", 10, b)
            elif gs in (0, 3): acenar(P, e, f, ".L" if gs == 0 else ".R", 8 + i, b)
            elif gs == 1:
                for S_, s in ((".L", 1), (".R", -1)): P["alvo" + S_] = dict(em="peito", t=(s * (.25 + .03 * sen(f / 13 + b.fase)), -.06, b.oz + .33 + .03 * sen(f / 12 + b.fase + s * .1)), dedos=(s * .1, -.1, 1), palma=(-s * .3, -1, 0), polo=(s, .3, -.3), w=e); P["punho" + S_] = .65
            elif gs == 2:
                for S_, s in ((".L", 1), (".R", -1)): P["alvo" + S_] = dict(em="peito", t=(s * .075, -.235, b.oz - .06 + .012 * sen(f / 14)), dedos=(-s * .2, -.2, 1), palma=(-s * .3, 1, 0), polo=(s, .2, -.9), w=e); P["punho" + S_] = .6
            elif gs == 4: P["alvo.R"] = dict(em="peito", t=(-.20, -.06, b.oz - .46), dedos=(.7, -.4, -.5), palma=(1, .3, 0), polo=(-1, 1, 0), w=e); P["alvo.L"] = dict(em="peito", t=(.15, -.22, b.oz + .10), dedos=(.05, -.1, 1), palma=(0, -1, 0), polo=(1, .2, -1), w=e); P["punho.L"] = .15; soma(P, peito=(0, 4 * sen(f / 24 + b.fase), 0))
            soma(P, cabeca=(5 * abs(sen(f / 21 + b.fase)) * e, 5 * sen(f / 31 + b.fase) * e, 0)); b.pose(f, P, (.15 * b.j["energia"] if j and gs != 5 else 0) * ju); A, B = CARAS.get(q, (("neutro", "sorriso"), ("feliz", "riso"))); b.rosto(f, pisca(f, degrau(f, [(0, A[0]), (t0 + 10, B[0]), (43, "feliz"), (68, B[0])]), (9 + (i * 7 + j * 4) % 30,)), degrau(f, [(0, A[1]), (t0 + 10, B[1]), (43, "riso" if i % 3 else "presa"), (72, "sorriso" if i % 2 else B[1])]))
        vive_(c, f); vive_(d, f)   # no fundo, meio escondidos atrás da última fila
        g.pose(f, rabinho({"cabeca": (0, tl(f, [(20, 0), (28, 16)]), 0)}, f, .5, 26), 0, False); g.rosto(f, pisca(f, "neutro", (30, 62)), degrau(f, [(0, "neutra"), (44, "a"), (52, "neutra")])); k.pose(f, rabinho({"cabeca": (-4, tl(f, [(24, 0), (32, -16)]), 0)}, f, 1.6, 7), 0, False); k.rosto(f, pisca(f, "neutro", (24, 70)), "riso"); camera(f, (0, -11.6 - .010 * f, 2.9), (0, .4, 2.25), 49, .9)
    return N
def p_bichos(N=60):   # gato e cachorro de perto
    cenario("rua", "dia"); g = Boneco("gato", "sentado", (-.24, 0), 8); d = Boneco("cachorro", "sentado", (.25, .06), -8)
    for f in range(1, N + 1):
        i1 = tl(f, [(8, 0), (15, 1), (34, 1), (42, -.6)]); i2 = tl(f, [(14, 0), (21, 1), (38, 1), (46, -1)]); g.pose(f, rabinho({"cabeca": (-4, 18 * i1, 6 * i1), "peito": (1.5 * sen(f / 40), 0, 0)}, f, .5, 28), 0, False); g.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (46, "feliz")]), (6, 30)), degrau(f, [(0, "neutra"), (18, "a"), (27, "neutra")]))
        d.pose(f, rabinho({"cabeca": (-4 + 3 * abs(sen(f / 7)) * (f > 30), -20 * i2, -5 * i2), "peito": (2 * sen(f / 16), 0, 0)}, f, 1.6, 7), 0, False); d.rosto(f, pisca(f, "neutro", (11, 40)), degrau(f, [(0, "neutra"), (30, "riso")])); foco(f, 2.2); camera(f, (-.04, -2.3 + .003 * f, .55), (.01, 0, .37), 46, .6, 1)
    return N
def p_passeio(N=52):   # os dois passeiam com o cachorro e o gato
    cenario("rua", "dia"); b = E("garoto", "branca", giro=-90); a = E("garota", "ombro", giro=-90); d = Boneco("cachorro", "pe", (0, 0), -90, 1.1); g = Boneco("gato", "pe", (0, 0), -90); x = 1.6; xa = x + .62
    for f in range(1, N + 1):
        P = soma(andar(f, 26, b=b), cabeca=(0, 0, tl(f, [(18, 0), (26, 26), (40, 26), (48, 0)]))); b.pose(f, P); x -= b.passo * b.e; anda(b, f, x, .30); b.rosto(f, pisca(f, "neutro", (15, 40)), degrau(f, [(0, "neutra"), (24, "sorriso")])); P = andar(f + 7, 24, 1.0, 1.1, .3, a); P["vento"] = 5; soma(P, cabeca=(0, 0, tl(f, [(20, 0), (28, -24), (42, -24), (50, 0)]))); a.pose(f, P); xa -= a.passo * a.e; anda(a, f, xa, .05); a.rosto(f, pisca(f, degrau(f, [(0, "neutro"), (30, "feliz")]), (10,)), degrau(f, [(0, "torta"), (28, "riso")]))
        d.pose(f, quatro(f, 13, .85), .012 * abs(sen(f / 13)), False); anda(d, f, x - .62, -.25); d.rosto(f, pisca(f, "neutro", (22,)), "riso"); g.pose(f, quatro(f, 12, .75), .008 * abs(sen(f / 12)), False); anda(g, f, x + 1.18, -.25); g.rosto(f, pisca(f, "neutro", (33,)), "neutra"); camera(f, (x - .8, -6.6, 1.10), (x + .28, 0, .88), 50, 1.4)
    return N
def p_look(N=20):   # uma roupa por corte, corpo inteiro
    q, ro = QUEM.split("_"); i = ["viajante", "branca", "ziper", "ombro", "rock", "vermelho"].index(ro); cenario(*(("rio", "tarde"), ("rua", "dia"), ("corredor", "dentro"), ("rua", "dia"), ("corredor", "dentro"), ("rio", "noite"))[i]); b = E(q, ro)
    for f in range(1, N + 1):
        k = tl(f, [(4, 0), (6, -.15), (12, 1)]); s = 1 if i % 2 else -1; P = parado(f, i * .2, s, b); P["vento"] = 5; soma(P, cabeca=(-2 * k, s * 9 * k, s * (12 - 18 * k)), peito=(0, 0, s * (-10 + 14 * k)))
        if i in (1, 5): P["alvo.R"] = dict(em="peito", t=(-.20, -.05, b.oz - .46), dedos=(.7, -.4, -.5), palma=(1, .3, 0), polo=(-1, 1, 0), w=max(0, k))
        else: acenar(P, max(0, k), f, b=b)
        A, B = ((("cansado", "neutra"), ("bravo", "triste")), (("dir", "neutra"), ("neutro", "sorriso")), (("cansado", "onda"), ("safado", "canto")), (("neutro", "torta"), ("feliz", "riso")), (("nojo", "neutra"), ("safado", "presa")), (("dir", "neutra"), ("piscadela", "canto")))[i]; b.pose(f, P); b.rosto(f, pisca(f, degrau(f, [(0, A[0]), (8, B[0])]), (7,)), degrau(f, [(0, A[1]), (9, B[1])])); camera(f, (-.20, -4.35 + f * .008, 1.18), (0, 0, .98), 58, 1, 1)
    return N
def _fila(lado, N=104):   # a câmera passa por metade do elenco; cada um está fazendo uma coisa
    cenario("estudio", "estudio"); L = [q for q in NOVOS if q not in ("adm_mascara", "cavaleiro", "dama", "tessa", "otto")]; L = (["garoto"] if not lado else ["garota"]) + L[lado::2] + (["cavaleiro"] if lado else []); n = len(L); md = mat("madeira"); T = []; ARMA = dict(agente="pistola", espia="pistola", bruno="facao", rael="facao", raven="faca", nina="faca")
    for i, q in enumerate(L):
        x = (i - (n - 1) / 2) * .68; y = .0 if i % 2 else .66; at = "arma" if ARMA.get(q) else "acena" if q in ("garoto", "adm", "lis") else "solene" if q == "cavaleiro" else ("danca", "senta", "acena", "agacha", "ri", "conversa")[(i * 5 + lado) % 6]
        b = E(q, "ziper" if q == "garoto" else "rock" if q == "garota" else "base", x, y, (18 if i % 2 else -14) if at == "conversa" else 0); T.append((b, q, at, i)); na_mao(b, ARMA[q]) if ARMA.get(q) else None
        if at == "senta": caixa(x, y + .42, 0, .54, .54, .44 * b.e, md, 2, 2)
    w = (n - 1) / 2 * .68
    for f in range(1, N + 1):
        xc = tl(f, [(1, -w - .1), (N, w + .1)]) * .35 + (-w - .1 + (2 * w + .2) * (f - 1) / (N - 1)) * .65
        for b, q, at, i in T:
            if abs(b.a.location.x - xc) >= 2.2 and f > 1: continue   # só anima quem está no quadro
            fa = b.fase; A, B = CARAS.get(q, (("neutro", "neutra"), ("feliz", "sorriso"))); viu = b.a.location.x - xc < .75; oi = tl(xc, [(b.a.location.x - 1.3, 0), (b.a.location.x - .5, 1)]); P = parado(f, fa, 1 if i % 2 else -1, b); P["vento"] = 4
            if at == "danca": P = dancar(f + i * 2, i // 2 % 4, 0, 12, b)
            elif at == "senta": P = maos_no_colo(sentar(P, 1, assento=.44 * b.e, b=b), b); acenar(P, oi, f, ".R", b=b) if oi > .05 else None
            elif at == "agacha":
                P = agachar(P, .92, 12, b); up = V3((0, 0, 1))
                for S_, s in ((".L", 1), (".R", -1)): P["alvo" + S_] = dict(t=lambda b, s=s, S_=S_: b.p["canela" + S_] + V3((-s * .03, -.035, .075)), dedos=(-s * .5, -.7, -.6), palma=(0, -.5, -1), polo=(s, .3, -.3), mola=False)
            elif at == "ri": h = abs(sen(f / 9)) * oi; soma(P, cabeca=(-8 * oi + 9 * h, 6 * oi, 0), peito=(5 * oi + 7 * h, 0, 0)); P["alvo.R"] = dict(em="peito", t=(-.05, -.17, b.oz - .30), dedos=(1, -.1, -.1), palma=(0, 1, 0), polo=(-1, .2, -.6), w=max(.01, oi)); B = ("feliz", "riso")
            elif at == "conversa":
                g = sen(f / 19 + fa); soma(P, cabeca=(5 * sen(f / 15 + fa), 6 * g, 0), peito=(0, 0, 5 * g))
                for S_, s in ((".L", 1), (".R", -1)): P["alvo" + S_] = dict(em="peito", t=(s * (.17 + .035 * g * s), -.26, b.oz - .20 + .06 * sen(f / 19 + fa + s * .2)), dedos=(s * .1, -.75, .55), palma=(-s * .5, .2, 1), polo=(s, .2, -.9)); P["punho" + S_] = .05
            elif at == "arma" and ARMA[q] == "pistola": P = mirar(P, 1, (xc, -3.5, 1.42), b, 0, 1 - oi); P["punho.R"] = .86
            elif at == "arma": P = guarda_faca(b, f, .25 * oi * max(0, sen(f / 26)), P)
            elif at == "solene": P["alvo.R"] = dict(em="peito", t=(-.02, -.21, b.oz - .16), dedos=(1, -.1, .1), palma=(0, 1, 0), polo=(-1, .2, -.8), w=max(.01, oi)); soma(P, cabeca=(12 * oi, 0, 0), peito=(6 * oi, 0, 0)); P["punho.R"] = .5
            else: acenar(P, max(.01, oi), f, b=b)
            if at != "danca": soma(P, cabeca=(0, 0, max(-34, min(34, (xc - b.a.location.x) * 24))), peito=(0, 0, max(-9, min(9, (xc - b.a.location.x) * 6))))   # acompanha a câmera com a cabeça
            b.pose(f, P); b.rosto(f, pisca(f, B[0] if viu else A[0], () if q == "lis" else ((i * 7) % 23 + 6, (i * 7) % 23 + 50)), B[1] if viu else A[1])
        camera(f, (xc - .25, -3.5, 1.42), (xc, .3, 1.12), 40, 1.5, 1.5)
    return N
def p_b_fila1(): return _fila(0)
def p_b_fila2(): return _fila(1)

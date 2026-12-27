# Lugares abandonados tirados das imagens de referência + o santuário. Carregado dentro de cenarios_reels.py, antes de LUGARES.
def pt(P): return [Vector(p) for p in P]
def l_bonde(t):   # bonde tomado pelo mato: chão de grama, bancos laranja, hera, sol pelas janelas
    chao("c_grama", 40, -12, 58, -1.0); q4([(-1.4, -5, 0), (1.4, -5, 0), (1.4, 11, 0), (-1.4, 11, 0)], "c_terra", 2, 12); q4([(-1.4, -5, 2.42), (1.4, -5, 2.42), (1.4, 11, 2.42), (-1.4, 11, 2.42)], "c_bonde", 2, 10)
    for s in (-1, 1):
        cx(s * 1.42, 3, 0, .08, 16, .92, "c_bonde", 14, 1); cx(s * 1.42, 3, 1.95, .08, 16, .50, "c_bonde", 14, .5); cx(s * 1.36, 3, .92, .10, 16, .05, "metal", 12, 1); cx(s * .62, 3, 2.02, .035, 15.6, .035, "metal", 12, 1); cx(s * 1.30, 3, 2.28, .22, 16, .16, "c_bonde", 14, .3)
        for i in range(11): cx(s * 1.42, -5 + i * 1.6, .9, .09, .16, 1.1, "c_bonde", .3, 1); cx(s * 1.40, -4.2 + i * 1.6, 1.55, .03, 1.5, .03, "metal")
        for i in range(12): cx(s * .62, -4.7 + i * 1.3, 1.80, .02, .02, .22, "ferro"); cx(s * .62, -4.7 + i * 1.3, 1.68, .11, .03, .12, "ferro")
        for i in range(6):   # bancos em pares, virados para a frente
            y = 1.0 + i * 1.55; cx(s * .98, y, .40, .72, .46, .10, "c_estofo", 2, 1); cx(s * .98, y + .26, .46, .72, .09, .62, "c_estofo", 2, 1, R=(-8, 0, 0)); cx(s * .98, y + .34, 1.06, .76, .05, .05, "metal"); cx(s * .98, y, 0, .10, .34, .40, "metal"); cx(s * .60, y + .28, .3, .04, .04, 1.74, "metal")
    for x in (-1.0, 1.0): cx(x, 11, 0, .84, .08, 2.42, "c_bonde", 1, 2)
    cx(0, 11, 2.0, 1.2, .08, .42, "c_bonde"); cx(-.7, 10.4, 0, .06, .06, 2.42, "metal"); cx(.7, 10.4, 0, .06, .06, 2.42, "metal")
    for i in range(9): copa(random.choice((-1, 1)) * random.uniform(3.4, 5), -2 + i * 2.2, random.uniform(.2, 1.4), random.uniform(1.0, 1.7), "v_hera" if i % 2 else "v_capim")
    copa(0, 17, 1.4, 2.2, "v_capim"); monta(); matinho(-1.3, 1.3, -3.4, 10.8, 34, .17); entulho(-1.3, 1.3, -3, 10, .8, .05)
    for s in (-1, 1): hera(pt([(s * 1.34, -4, 1.9), (s * 1.34, 11, 1.9), (s * 1.2, 11, 2.36), (s * 1.2, -4, 2.36)]), [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 24, .06, 3 + s); hera(pt([(s * 1.36, 2, .1), (s * 1.36, 11, .1), (s * 1.36, 11, 1.0), (s * 1.36, 2, 1.0)]), [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 12, .06, 8 + s)
    hera(pt([(-1.2, 0, 2.39), (1.2, 0, 2.39), (1.2, 11, 2.39), (-1.2, 11, 2.39)]), [(3, 2, 1, 0)], 12, .07, 12)
    for x, y, c in ((-.5, 1.4, .5), (.45, 2.8, .72), (-.35, 4.6, .42), (.3, 6.4, .6)): fio((x, y, 2.42), (x + .01, y, 2.42 - c), 0, .006); cx(x, y, 2.33 - c, .07, .07, .10, "branco", emis=5); lampada(x, y, 2.3 - c, 4, (1, .82, .52), .05)
    monta(False); sol(7, (1, .93, .74), (0, 58, 14), .6)
def predio_v(x, y, w, d, h, k=0, m=None): m = m or ("c_predio_mato", "c_predio_mato2", "c_predio_mato3")[k % 3]; cx(x, y, -.2, w, d, h, m, max(1, round(w / 7)), max(1, round(h / 11))); cx(x, y, h - .2, w + .3, d + .3, .35, "c_concreto", 3, 1); (cx(x + w * .2, y, h, w * .3, d * .3, h * .08, "c_concreto"), copa(x - w * .2, y - d * .3, h + .2, 1.1, "v_hera", 2)) if k % 2 else None
def trem_v(x, y, n=3, giro=0):
    for i in range(n): yy = y + i * 9.4; cx(x, yy, .55, 2.5, 9.0, 2.5, "c_trem_ferrugem", 1, 1, R=(0, giro * (i % 2), 0)); cx(x, yy, 3.05, 2.2, 8.7, .2, "c_trem_ferrugem", 1, .2); [cx(x + s, yy + d, 0, .22, .8, .8, "ferro") for s in (-.75, .75) for d in (-3, -1.9, 1.9, 3)]; cx(x, yy + 4.7, .5, 1.2, .5, .3, "ferro")
    cx(x, y - 4.52, 1.75, 2.0, .06, .95, "escuro"); cx(x, y - 4.54, .9, 2.3, .06, .3, "c_faixa"); [cx(x + s * .85, y - 4.56, 1.2, .26, .06, .22, "branco") for s in (-1, 1)]
def quebrado(x0, x1, y, z, prof, m="c_concreto", ferros=14):   # laje partida: borda dentada, vergalhões e cabos pendurados
    for i in range(12): w = (x1 - x0) / 12; e = random.uniform(-.5, .7); cx(x0 + w * (i + .5), y + prof / 2 + e / 2, z, w * 1.01, prof - e, .55, m, 1, 1)
    for _ in range(ferros): x = random.uniform(x0, x1); a = (x, y + .3, z + random.uniform(.05, .5)); b = (x + random.uniform(-.7, .7), y - random.uniform(.5, 1.5), z - random.uniform(.2, 2.6)); fio(a, b, random.uniform(-.2, .4), .018, "ferro")
def l_ruina(t):   # cidade morta: trilhos, trem enferrujado, viaduto partido
    chao("c_terra", 50, -10, 57, 0, 20, 14); [cx(-1.6 + i, 22, .04, .10, 66, .12, "c_trem_ferrugem", .1, 20) for i in (0, 1.5)]; [cx(-.85, -9 + i * .85, 0, 2.5, .26, .07, "c_tabua", 2, 1) for i in range(60)]; trem_v(2.7, 7.5, 3, 1.5)
    for k, (x, y, w, d, h) in enumerate(((-8.5, 8, 7, 7, 15), (-8, 18, 6, 8, 22), (-9, 30, 8, 9, 17), (10, 12, 7, 8, 19), (11, 25, 8, 9, 27), (-14, 44, 10, 8, 30), (13, 42, 9, 8, 21), (4, 50, 8, 6, 13))): predio_v(x, y, w, d, h, k)
    quebrado(-9, -1.6, 29, 6.4, 3.4); quebrado(3.6, 12, 29, 6.2, 3.4); [cx(x, 30.6, 0, 1.0, 1.6, 6.4, "c_concreto", 1, 3) for x in (-5, 6.6)]; [poste(-3.4, 5 + i * 11, 5.6, 1) for i in range(4)]; [fio((-3.4 + k, 5 + i * 11, 5.2), (-3.4 + k, 16 + i * 11, 5.2), .9) for i in range(3) for k in (-.6, .6)]
    cx(-3.0, 2.2, 0, 1.7, .9, .55, "c_concreto", 1, 1, R=(8, 5, 20)); monta(); matinho(-6, 6, -3, 14, 9, .26); matinho(-6, 6, 14, 34, 3.5, .5, flores=False, s=4); entulho(-5, 5, -3, 20, 1.6, .10); hera(pt([(1.42, 3, .6), (1.42, 30, .6), (1.42, 30, 3.0), (1.42, 3, 3.0)]), [(3, 2, 1, 0)], 5, .12, 5)
def l_viaduto(t):   # leito de rio com pedras, viaduto partido com cabos pendurados
    chao("c_grama", 60, -10, 57); q4([(-60, 9, .03), (60, 9, .03), (60, 24, .03), (-60, 24, .03)], "rio", 14, 4)
    quebrado(-9, 3.4, 8.5, 5.4, 22, ferros=30); [cx(-3.6, 11 + i * 9, 0, 1.7, 1.3, 5.4, "c_concreto", 1, 3) for i in range(3)]; cx(-2.8, 9.4, 5.95, 12.2, .22, .85, "c_concreto", 6, 1, R=(-6, 0, 0)); [fio((-8 + i * 1.3, 8.6, 5.6), (-7.4 + i * 1.3, 7.9, random.uniform(1.4, 3.6)), .1, .022, "ferro") for i in range(9)]
    for x, y, r in ((4.6, 6.4, 24), (7.6, 9, -14)): cx(x, y, -.2, 3.2, 2.2, .6, "c_concreto", 2, 1, R=(r, 16, r)); fio((x, y, .6), (x + .8, y - .9, 1.5), -.2, .02)
    for i in range(18): x = -40 + i * 4.8 + random.uniform(-1, 1); predio_v(x, 50 + random.uniform(-3, 3), random.uniform(3.4, 5), 4, random.uniform(7, 21), i)
    monta(); matinho(-7, 7, -3, 8.4, 12, .20); matinho(-14, 14, 24, 40, 2, .6, flores=False, s=3); entulho(-7, 7, -1, 9, 3.2, .13, "c_concreto"); entulho(-3, 6, 4, 9, 1.0, .34, "c_concreto", s=8); hera(pt([(-9, 8.3, 5.0), (3.4, 8.3, 5.0), (3.4, 8.3, 6.2), (-9, 8.3, 6.2)]), [(0, 1, 2, 3)], 16, .13, 6)
def taxi(x, y, g=0, capo=False):
    M = lambda a, b: (x + a * math.cos(math.radians(g)) - b * math.sin(math.radians(g)), y + a * math.sin(math.radians(g)) + b * math.cos(math.radians(g)))
    for a, b, z, w, d, h, m in ((0, 0, .32, 1.72, 4.2, .52, "c_taxi"), (0, .25, .84, 1.5, 2.1, .52, "escuro"), (0, .25, 1.36, 1.46, 1.9, .07, "c_taxi"), (0, .1, 1.43, .6, .22, .18, "branco"), (0, -2.12, .34, 1.5, .10, .16, "metal"), (-.6, -2.12, .56, .34, .06, .16, "branco"), (.6, -2.12, .56, .34, .06, .16, "branco")): cx(*M(a, b), z, w, d, h, m, 1, 1, R=(0, 0, g))
    [cx(*M(s * .82, d), 0, .2, .66, .66, "escuro", R=(0, 0, g)) for s in (-1, 1) for d in (-1.35, 1.35)]; [cx(*M(s * .72, .25 + d), .84, .07, .08, .52, "c_taxi", R=(0, 0, g)) for s in (-1, 1) for d in (-1.0, 0, 1.0)]
    if capo: cx(*M(0, -1.3), .86, 1.6, 1.2, .05, "c_taxi", R=(38, 0, g))
def l_avenida(t):   # avenida larga, arranha-céus com hera, táxis parados para sempre
    chao("c_rachado", 60, -10, 57, 0, 26, 15); [cx(0, -6 + i * 4, 0, .16, 2.0, .012, "c_faixa") for i in range(15)]
    for s in (-1, 1): cx(s * 6.6, 24, 0, 2.6, 68, .18, "c_concreto", 2, 40); [predio_v(s * (12.4 + (i % 2) * .8), 1 + i * 8.6, 9, 8, (26, 34, 21, 40, 30, 36, 24)[(i + (s > 0) * 3) % 7], i + (s > 0)) for i in range(7)]; [poste(s * 5.6, 4 + i * 10, 6, -s) for i in range(4)]
    for a in ((-2.6, 4.2, 10), (2.7, 6.4, 172, True), (-3.4, 11, -24), (1.6, 14.5, 4), (-1.4, 21, 80), (3.6, 24, 12)): taxi(*a)
    cx(-6.2, 6, .1, .12, .12, 2.7, "ferro"); cx(-5.8, 5.94, 2.3, 1.0, .05, .34, "c_placa_rua"); cx(5.6, 3, 2.6, .34, .3, .95, "amarelo_f"); [cx(5.6, 2.83, 2.7 + k * .28, .2, .04, .2, "escuro") for k in range(3)]
    monta(); matinho(-7.6, 7.6, -3, 18, 3.4, .20); matinho(-7, 7, 18, 44, 1.4, .5, flores=False, s=7); entulho(-7, 7, -3, 26, 1.0, .10); [hera(pt([(s * 7.86, 0, 0), (s * 7.86, 30, 0), (s * 7.86, 30, 9), (s * 7.86, 0, 9)]), [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 2.4, .22, 7 + s) for s in (-1, 1)]
def l_deserto(t):   # rua de cidade fantasma: placas tortas, caixa-d'água, asfalto rachado
    chao("c_areia", 70, -10, 57, -.03, 30, 20); q4([(-2.7, -10, 0), (2.7, -10, 0), (2.7, 57, 0), (-2.7, 57, 0)], "c_rachado", 2, 24); [cx(x, 24, 0, .09, 68, .012, "amarelo_f") for x in (-.12, .12)]
    for s in (-1, 1):
        for i in range(7): y = 1.5 + i * 6.4; h = random.uniform(3, 4.8); x = s * 6.0; cx(x, y, 0, 4.6, 5.4, h, "c_casa_velha", 1, 1); cx(x - s * 2.35, y, h - .1, .14, 5.5, 1.1, "c_tabua", 4, 1); cx(x - s * 3.0, y, 2.35, 1.5, 5.4, .09, "c_tabua", 3, 1, R=(0, s * 7, 0)); [cx(x - s * 3.6, y + d, 0, .12, .12, 2.4, "c_tabua") for d in (-2.4, 0, 2.4)]; cx(x - s * 3.0, y, 0, 1.5, 5.4, .14, "c_tabua", 3, 1)
    for i in range(6): poste(-3.0, -1 + i * 9, 6.4, 1); [fio((-3.0 + k, -1 + i * 9, 6), (-3.0 + k, 8 + i * 9, 6), .8) for k in (-.6, .6)]
    def pl(x, y, z, w, h, m, r=0, haste=True): cx(x, y, z, w, .10, h, m, 1, 1, R=(0, r, 0)); cx(x, y + .12, 0, .10, .10, z + h * .9, "ferro") if haste else None
    pl(3.0, 6.5, 2.7, .95, 3.0, "c_placa_motel", 3); pl(-2.95, 5.2, 2.9, 1.7, .9, "c_placa_bar", -5); pl(3.2, 12, 2.4, 1.7, 1.1, "c_placa_posto", 4); cx(-2.6, 2.6, 0, .07, .07, 1.7, "ferro", R=(0, 6, 0)); cx(-2.42, 2.55, 1.5, .62, .05, .62, "c_placa_losango", R=(0, 51, 0))
    for a in range(4): t_ = math.tau * a / 4 + .78; cx(9 + 1.5 * math.cos(t_), 30 + 1.5 * math.sin(t_), 0, .18, .18, 8.2, "ferro", 1, 4)
    cx(9, 30, 8, 3.6, 3.6, 3, "c_tabua", 5, 1); cx(9, 30, 11, 3.9, 3.9, .3, "ferro"); taxi(3.4, 17, 18); [cx(x, 56, -1, 16, 3, h, "c_areia", 3, 1) for x, h in ((-30, 7), (-14, 5), (24, 8), (38, 5))]
    monta(); espalha(modelo("seco", [laminas(12, .24, "v_seco"), laminas(9, .34, "v_seco"), laminas(8, .15, "v_capim")]), *RET(-6, 6, -3, 30), 1.6, 5); entulho(-4, 4, -2, 22, 2.0, .09, "c_tabua"); entulho(-5, 5, -2, 26, 1.0, .13, "c_concreto", s=8)
def pinho(h):   # pinheiro de três saias, para instanciar
    V, F = [], []
    for z0, z1, r in ((.12, .55, .24), (.36, .78, .18), (.60, 1.0, .12)): k = len(V); V += [(math.cos(math.tau * j / 7) * r * h * random.uniform(.8, 1.15), math.sin(math.tau * j / 7) * r * h * random.uniform(.8, 1.15), z0 * h) for j in range(7)] + [(0, 0, z1 * h)]; F += [(k + j, k + (j + 1) % 7, k + 7) for j in range(7)]
    k = len(V); V += [(math.cos(math.tau * j / 4) * .03 * h, math.sin(math.tau * j / 4) * .03 * h, z * h) for z in (0, .2) for j in range(4)]; return V, F + [(k + j, k + (j + 1) % 4, k + 4 + (j + 1) % 4, k + 4 + j) for j in range(4)], "v_pinho"
def l_mirante(t):   # torre de vigia com janela acesa, morros de pinheiro na névoa, chuva
    chao("c_grama", 14, -10, 5.2, 0, 14, 8); PI = modelo("pinho", [pinho(3.4), pinho(4.4), pinho(2.8)])
    for i, (y0, y1, z0, z1) in enumerate(((5.2, 14, -.2, -4.5), (15, 24, -5.5, -1.0), (26, 36, -4, 1.8), (38, 47, -2, 5.0), (48, 56, 1, 9.0))): V = [(x, y, z + 1.3 * math.sin(x * .17 + i * 2)) for y, z in ((y0, z0), (y1, z1)) for x in range(-40, 41, 8)]; F = [(k, k + 1, 12 + k, 11 + k) for k in range(10)]; TX_ = [q4([V[a] for a in f], "c_grama", 4, 4) for f in F]; espalha(PI, V, F, (.10, .16, .14, .12, .10)[i], i, (.7, 1.3), False, .04)
    x, y, z = 2.1, 10.5, -3.0
    for sx in (-1, 1):
        for sy in (-1, 1): cx(x + sx * 1.0, y + sy * 1.0, z, .20, .20, 8.4, "c_tabua", 1, 6, R=(-sy * 2, sx * 2, 0))
        for k in range(4): cx(x + sx, y - 1, z + k * 2, .10, .10, 2.7, "c_tabua", 1, 2, R=(0, -sx * 45, 0))
    cx(x, y, z + 8.2, 3.4, 3.4, .16, "c_tabua", 5, 1); cx(x, y, z + 8.36, 2.2, 2.2, 2.0, "c_tabua", 3, 1); q4([(x - 2.0, y - 2.0, z + 10.3), (x + 2.0, y - 2.0, z + 10.3), (x, y, z + 11.7), (x, y, z + 11.7)], "telha", 3, 1); q4([(x - 2.0, y + 2.0, z + 10.3), (x - 2.0, y - 2.0, z + 10.3), (x, y, z + 11.7), (x, y, z + 11.7)], "telha", 3, 1); q4([(x + 2.0, y - 2.0, z + 10.3), (x + 2.0, y + 2.0, z + 10.3), (x, y, z + 11.7), (x, y, z + 11.7)], "telha", 3, 1)
    for s in (-1, 1): cx(x + s * 1.65, y, z + 9.2, .06, 3.3, .06, "c_tabua"); cx(x, y + s * 1.65, z + 9.2, 3.3, .06, .06, "c_tabua")
    cx(x, y - 1.12, z + 9.0, 1.1, .05, .8, "amarelo_f", emis=5); cx(x, y - 1.16, z + 9.0, .06, .05, .8, "c_tabua"); cx(x, y - 1.16, z + 9.37, 1.1, .05, .06, "c_tabua")
    for i in range(9): cx(-4 + i, 4.7, 0, .10, .10, .95, "c_tabua")
    [cx(0, 4.7, z_, 8.2, .06, .09, "c_tabua", 8, 1) for z_ in (.45, .82)]; monta(); lampada(x, y - 1.8, z + 9.4, 160, (1, .76, .36), .2); matinho(-6, 6, -3, 5, 22, .20); entulho(-5, 5, -2, 5, .8, .09)
    m = mat("gota", emis=.6)
    for k in range(240): NEVE.append((random.uniform(-3, 3), random.uniform(-2.0, 7), random.uniform(0, 4), random.uniform(150, 190) / 24)); quad([(-.004, 0, 0), (.004, 0, 0), (.040, 0, .22), (.032, 0, .22)], m, 1, 1); cena.collection.objects[-1].name = "floco"
    for x_, z_ in ((-3.2, 9.4), (-2.6, 9.9), (-1.7, 9.5), (-3.9, 10.3), (.2, 10.8)): q4([(x_, 26, z_), (x_ + .22, 26, z_ + .10), (x_ + .20, 26, z_ + .16), (x_, 26, z_ + .05)], "breu"); q4([(x_, 26, z_), (x_ - .22, 26, z_ + .12), (x_ - .20, 26, z_ + .18), (x_, 26, z_ + .05)], "breu")
    monta(False)
def l_cobertura(t):   # terraço no pôr do sol: grade, torres e sombra comprida no ladrilho
    for i, (x, y, w, h) in enumerate(((-7, 20, 4, 5), (-3.4, 26, 3.4, 9.5), (6.2, 22, 4.4, 12), (9.5, 30, 5, 7), (-11, 34, 5, 13), (3.2, 40, 3.8, 6.5), (-6.4, 44, 4.2, 6), (15, 42, 6, 15), (-16, 28, 5, 8))): cx(x, y, -20, w, w, h + 20, "c_aptos_rosa" if i % 3 else "c_aptos", 1, 3); cx(x, y, h, w * .3, w * .3, 1.4, "c_concreto"); cx(x + .3, y, h + 1.4, .07, .07, 2.6, "ferro")
    monta(False)   # as torres não fazem sombra no terraço: o sol baixo passa entre elas
    chao("c_lajota", 12, -9, 4, 0, 16, 9); cx(0, 4.0, 0, 24, .34, .32, "c_concreto", 12, 1); [cx(-9 + i * .22, 4.0, .32, .035, .035, .98, "ferro") for i in range(83)]; cx(0, 4.0, 1.30, 20, .09, .07, "ferro"); cx(0, 4.0, .55, 20, .05, .05, "ferro"); [cx(x, 4, .3, .10, .10, 1.12, "ferro") for x in range(-8, 9, 2)]
    cx(-3.6, 2.6, 0, 1.4, 1.0, 1.0, "metal", 2, 1); cx(-3.6, 2.08, .18, .7, .05, .7, "escuro"); cx(3.9, 3.0, 0, 1.2, 1.2, 2.4, "c_bloco", 1, 1); cx(3.9, 2.38, 0, .72, .05, 1.9, "c_verde_metal"); [cx(x, .9, 0, .34, .34, .32, "telha") for x in (-2.9, 2.9)]; [copa(x, .9, .5, .32, "folha", 2) for x in (-2.9, 2.9)]; [fio((-6, 1.6 + k * .5, 2.5), (6, 2.2 + k * .5, 2.5), .25, .008) for k in range(2)]
    monta(); sol(9, (1, .60, .28), (-77, 0, 14), .5)
def l_espelho(t):   # água sem fim que espelha o céu, uma moldura de porta sozinha
    m = bpy.data.materials.new("agua_lisa"); m.use_nodes = True; m.surface_render_method = "BLENDED"; nt = m.node_tree; nt.nodes.clear(); s, x, tr, em = (nt.nodes.new("ShaderNode" + n) for n in ("OutputMaterial", "MixShader", "BsdfTransparent", "Emission")); tr.inputs[0].default_value = (.66, .76, .92, 1); em.inputs[0].default_value = (.05, .09, .18, 1); ge, sp, mr, mc, mf = (nt.nodes.new("ShaderNode" + n) for n in ("NewGeometry", "SeparateXYZ", "MapRange", "Mix", "Math")); mr.interpolation_type = "SMOOTHSTEP"; mr.inputs[1].default_value, mr.inputs[2].default_value = -4, 22; mc.data_type = "RGBA"; mc.inputs[6].default_value = (.66, .76, .92, 1); mc.inputs[7].default_value = (1, 1, 1, 1); mf.operation = "MULTIPLY_ADD"; mf.inputs[1].default_value, mf.inputs[2].default_value = -.14, .14; nt.links.new(ge.outputs["Position"], sp.inputs[0]); nt.links.new(sp.outputs[1], mr.inputs[0]); nt.links.new(mr.outputs[0], mc.inputs[0]); nt.links.new(mc.outputs[2], tr.inputs[0]); nt.links.new(mr.outputs[0], mf.inputs[0]); nt.links.new(mf.outputs[0], x.inputs[0]); nt.links.new(tr.outputs[0], x.inputs[1]); nt.links.new(em.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], s.inputs[0])
    quad([(-144, -14, 0), (144, -14, 0), (144, 60, 0), (-144, 60, 0)], m, 1, 1); o = cena.collection.objects[-1]; o.name = "Agua"; o.visible_shadow = False
    for o in cena.collection.objects:
        if o.type == "MESH" and o.name != "Agua": o.location.z += 8   # o céu começa na linha da água
    o = _obj("Bruma", [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [(0, 1, 2, 3)], _mistura("bruma", (.17, .235, .36), .1)); o.rotation_euler.x = math.pi / 2; o.scale = (110, 3.6, 1); o.location = (0, 58, 0); o.color = (1, 1, 1, .96)   # o horizonte some na bruma
    for x in (-.62, .62): cx(x, 1.5, 0, .10, .14, 2.3, "branco")
    cx(0, 1.5, 2.3, 1.34, .14, .10, "branco"); monta()
def espelha_cena():   # reflexo exato: a cena inteira instanciada de cabeça para baixo por baixo da água transparente
    c = bpy.data.collections.new("Refletido"); [c.objects.link(o) for o in cena.collection.objects if o.type in ("MESH", "ARMATURE") and o.name != "Agua"]; e = bpy.data.objects.new("Reflexo", None); e.instance_type = "COLLECTION"; e.instance_collection = c; e.scale = (1, 1, -1); cena.collection.objects.link(e)
def l_santuario(t):   # catedral em ruínas: colunas, vitral, feixes de luz, velas, mato
    chao("c_pedra_muro", 14, -10, 24, 0, 10, 14)
    for s in (-1, 1):
        cx(s * 6.4, 8, 0, .8, 34, 5.4, "c_pedra_muro", 12, 4)
        for i in range(6): y = -2 + i * 4.2; cx(s * 6.4, y, 5.4, .8, 2.0, 5.0 if (i + s) % 3 else 2.0, "c_pedra_muro", 1, 4); h = 8.4 if (i * 2 + s) % 5 else 3.4; cx(s * 3.2, y, 0, 1.0, 1.0, .5, "c_pedra_muro"); cx(s * 3.2, y, .5, .66, .66, h, "c_pedra_muro", 1, 6); cx(s * 3.2, y, .5 + h, 1.0, 1.0, .4, "c_pedra_muro") if h > 5 else None; [cx(s * (3.2 - k * .52), y, 8.9 + .62 * math.sin((k + 1) * .5) * 1.9, .66, .6, .6, "c_pedra_muro", R=(0, s * (60 - k * 16), 0)) for k in range(4)] if h > 5 and i % 2 else None
    for x, w in ((-4.2, 4.6), (4.2, 4.6)): cx(x, 23.4, 0, w, .9, 12, "c_pedra_muro", 3, 8)
    cx(0, 23.4, 0, 4, .9, 2.6, "c_pedra_muro", 3, 2); cx(0, 23.4, 10.4, 4, .9, 1.6, "c_pedra_muro", 3, 1); q4([(-1.9, 23.2, 2.6), (1.9, 23.2, 2.6), (1.9, 23.2, 10.4), (-1.9, 23.2, 10.4)], "c_vitral", 1, 2, 1.7)
    for k in range(3): cx(0, 18.6 + k * .5, k * .22, 6 - k, 3 - k * .6, .22, "c_pedra_muro", 5, 1)
    cx(0, 19.6, .66, 2.4, .9, 1.0, "c_pedra_muro", 2, 1); cx(0, 19.6, 1.7, .16, .16, 1.9, "ferro"); cx(0, 19.6, 2.8, 1.0, .16, .16, "ferro"); [cx(s * 1.9, y, .0, 2.0, .5, .5, "c_tabua", 3, 1, R=(0, r, 0)) for s, y, r in ((-1, 5, 3), (1, 5.4, 0), (-1, 7.4, 0), (1, 7.8, -7), (1, 10, 0))]
    for x, y, h in ((-1.6, 1.4, .30), (-1.8, 1.7, .20), (-1.45, 1.8, .14), (1.7, 2.0, .26), (1.9, 2.3, .16), (-1.0, 18.9, .4), (1.0, 18.9, .4)): cx(x, y, 0 if y < 9 else 1.66, .08, .08, h, "creme"); cx(x, y, h if y < 9 else 1.66 + h, .03, .03, .07, "amarelo_f", emis=9); lampada(x, y - .05, (h if y < 9 else 1.66 + h) + .1, 7, (1, .62, .26), .03)
    monta(); matinho(-6, 6, 0, 22, 4, .20, s=2); entulho(-6, 6, -1, 22, 1.6, .13, "c_pedra_muro"); [hera(pt([(s * 5.95, 0, .3), (s * 5.95, 20, .3), (s * 5.95, 20, 8), (s * 5.95, 0, 8)]), [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 5, .16, 3 + s) for s in (-1, 1)]
    for x, y in ((4.6, 1), (4.8, 7), (4.4, 13)): feixe((x + 1.1, y + 1.6, 11.5), (x - 5.2, y - .6, 0), 14000, (1, .88, .66), 16, .06)
# névoa por lugar: (densidade, cor, manchas). Só onde ajuda a cena; o resto fica limpo
NEVOA = dict(sala=(.016, (1, .86, .66), 0), trigo=(.007, (1, .74, .60), .010), margem=(.005, (1, .72, .62), .006), bonde=(.030, (1, .98, .88), 0), ruina=(.006, (.92, .96, 1), 0), avenida=(.020, (.92, .95, 1), .02), mirante=(.030, (.90, 1, .92), .05), cobertura=(.008, (1, .86, .70), 0), santuario=(.020, (.92, .95, 1), 0), deserto=(.004, (1, .92, .78), 0), muro=(.05, (.75, .82, 1), .10), fogo=(.030, (.80, .84, 1), .03), corredor_pb=(.020, (.55, .58, .62), 0), porao=(.03, (.8, 1, .85), 0), passarela=(.012, (.8, .85, 1), 0), escola=(.006, (1, 1, 1), 0), trilha=(.008, (1, .84, .64), 0), quartinho=(.035, (1, .94, .82), 0), cranio=(.04, (.7, .8, 1), 0), vermelha=(.03, (1, .5, .4), 0), corredor=(.022, (1, .82, .60), 0), mar=(.030, (.55, .95, 1), 0), ponto_noite=(.015, (.8, .9, 1), 0))
TEMAS.update(mata=("c_ceu_azul", 1.0, (1, .95, .82), .6, (.75, .9, .8), (.46, .56, .48), .75), azul=("c_ceu_azul", 3.4, (1, .95, .84), 1.2, (.7, .85, 1), (.56, .68, .84), .75), nublado=("c_ceu_cinza", 1.3, (.94, .97, 1), .8, (.8, .88, 1), (.62, .68, .72), .8), deserto=("c_ceu_deserto", 3.6, (1, .90, .70), 1.3, (1, .80, .56), (.70, .66, .60), .75), pinhal=("c_ceu_verde", .9, (.86, .98, .88), .7, (.8, .95, .85), (.52, .62, .54), .8), poente=("c_ceu_por", .9, (.80, .80, 1), .6, (1, .62, .40), (.62, .52, .60), .7), espelho=("c_ceu_espelho", 2.6, (1, .97, .92), 1.2, (.7, .84, 1), (.34, .52, .86), .9), ruinas=("c_ceu_azul", .8, (.8, .88, 1), .3, (.8, .9, 1), (.34, .38, .48), .85))
COR.update(mata=((.96, 1.0, .97), (1.02, 1.03, .95), (1.10, 1.05, .92), 1.14, .7, .85), azul=((.96, .99, 1.04), (1.0, 1.01, .99), (1.08, 1.04, .97), 1.16, .45, .95), nublado=((.95, .99, 1.02), (.97, 1.01, .99), (1.02, 1.03, 1.0), .92, .35, .9), deserto=((1.0, .96, .96), (1.06, 1.0, .91), (1.12, 1.03, .88), 1.06, .5, .92), pinhal=((.94, 1.0, .97), (.96, 1.04, .97), (1.03, 1.04, .98), .78, .8, .7), poente=((.98, .94, 1.04), (1.06, .98, .94), (1.10, 1.0, .90), .98, .9, .8), espelho=((1, 1, 1.02), (1.02, 1.02, 1.02), (1.05, 1.03, 1.0), .98, .5, .92), ruinas=((.94, .97, 1.05), (.98, 1.0, 1.03), (1.08, 1.03, .95), 1.0, .9, .7))

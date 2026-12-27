# Kit de rua com volume (casa, loja, poste, van, vaso, árvore, brinquedos) e os lugares que usam: rua e parquinho.
# Carregado por cenarios_reels.py depois de lugares_refeitos.py. s = lado da rua (-1 esquerda, 1 direita); "fora" = quanto a peça sai da parede.
VASOS = []
def peca(s, y, fora, z, wy, prof, h, m, u=1, v=1, emis=0.0): cx(s * (3.8 - fora), y, z, prof, wy, h, m, u, v, emis)
def parede_q(s, y0, y1, z0, z1, fora, m, emis=0.0, u=1, v=1): P = [(s * (3.8 - fora), y, z) for y, z in ((y0, z0), (y1, z0), (y1, z1), (y0, z1))]; q4(P if s < 0 else [P[1], P[0], P[3], P[2]], m, u, v, emis)
def janela_(s, y, z, w=.95, h=1.15, acesa=False, folha="verde_a"):   # vidro fundo, moldura, travessas, peitoril e folhas abertas
    parede_q(s, y - w / 2, y + w / 2, z, z + h, .012, "c_vidro_aceso" if acesa else "c_vidro", 1.5 if acesa else 0.0)
    for d in (-1, 1): peca(s, y + d * w / 2, .05, z - .04, .08, .10, h + .10, "creme")
    for zz, e in ((z - .06, .08), (z + h, .09)): peca(s, y, .05, zz, w + .12, .10, e, "creme")
    peca(s, y, .035, z, .045, .05, h, "creme"); peca(s, y, .035, z + h * .58, w, .05, .045, "creme"); peca(s, y, .12, z - .12, w + .26, .24, .06, "c_concreto")
    if folha:
        for d in (-1, 1): peca(s, y + d * (w / 2 + .20), .035, z - .02, .30, .05, h + .04, folha); [peca(s, y + d * (w / 2 + .20), .065, z + .06 + k * h / 9, .24, .02, .05, folha) for k in range(9)]
def porta_(s, y, m="c_tabua", luz=False):
    peca(s, y, .02, .12, .92, .05, 2.05, m, 1, 2); [peca(s, y + d * .50, .06, .10, .10, .14, 2.16, "creme") for d in (-1, 1)]; peca(s, y, .06, 2.18, 1.12, .14, .12, "creme"); peca(s, y, .30, 0, 1.2, .55, .12, "c_concreto"); [peca(s, y + dy, .055, z, .30, .03, h, m) for dy in (-.2, .2) for z, h in ((.28, .62), (1.05, .42))]; parede_q(s, y - .34, y + .34, 1.60, 2.02, .05, "c_vidro_aceso" if luz else "c_vidro", 1.4 if luz else 0.0); torno([(0, 0), (.035, .02), (.03, .06), (0, .07)], "ouro", em(s * 3.75, y + .36, 1.08, 0, -90 * s), 8); peca(s, y, .55, .125, .74, .42, .015, "c_estopa")
    tubo_([(s * 3.78, y + .74, 2.0), (s * 3.62, y + .74, 2.06), (s * 3.58, y + .74, 1.98)], .014, "ferro", 6); torno([(.03, .10), (.075, .02), (.075, -.10), (.04, -.13)], "creme", em(s * 3.58, y + .74, 1.9), 8, 1, 1)
def loja_(s, y, w, nome, toldo, i):   # vitrine acesa com prateleiras, toldo com babado, placa, luminárias e caixotes
    a, b = y - w * .44, y + w * .16; parede_q(s, a, b, .55, 2.25, .01, "c_loja", 1.05); [peca(s, yy, .06, .50, .08, .12, 1.8, "escuro") for yy in (a, (a + b) / 2, b)]; [peca(s, (a + b) / 2, .06, z, b - a + .08, .12, .09, "escuro") for z in (.47, 2.24)]; peca(s, (a + b) / 2, .05, .0, b - a, .10, .48, "c_tabua", 5, 1); porta_(s, y + w * .33, "azul" if i % 2 else "vinho", True)
    n = 14
    for k in range(n):   # toldo listrado, curvo
        y0, y1 = y - w * .47 + k * w * .94 / n, y - w * .47 + (k + 1) * w * .94 / n; m = toldo if k % 2 else "branca"
        for (f0, z0), (f1, z1) in (((.02, 2.86), (.42, 2.74)), ((.42, 2.74), (.92, 2.46)), ((.92, 2.46), (.94, 2.28 - .05 * (k % 2)))): q4([(s * (3.8 - f0), y0, z0), (s * (3.8 - f0), y1, z0), (s * (3.8 - f1), y1, z1), (s * (3.8 - f1), y0, z1)], m)
    for yy in (y - w * .46, y + w * .46): tubo_([(s * 3.78, yy, 2.3), (s * 2.90, yy, 2.45)], .015, "ferro", 5)
    peca(s, y, .07, 2.95, w * .72, .10, .46, "escuro"); parede_q(s, y - w * .34, y + w * .34, 2.99, 3.37, .125, nome, .9)
    for d in (-.24, .24): tubo_([(s * 3.76, y + d * w, 3.56), (s * 3.45, y + d * w, 3.66), (s * 3.36, y + d * w, 3.54)], .014, "ferro", 6); torno([(.02, .08), (.10, -.04), (.0, -.02)], "verde_a", em(s * 3.36, y + d * w, 3.50), 9)
    if -3 < y < 12: lampada(s * 3.1, y - .6, 1.9, 46, (1, .68, .36), .35); lampada(s * 3.3, y, 3.25, 9, (1, .80, .55), .1)
    for k in range(3) if y > 3 else ():   # caixotes de fruta na calçada
        yy = a + .35 + k * .52; peca(s, yy, .36, .30, .46, .40, .20, "c_tabua", 2, 1); peca(s, yy, .36, 0, .40, .34, .30, "c_tabua", 2, 1); m = ("vermelho", "laranja", "verde_a")[(k + i) % 3]
        for j in range(12): torno([(0, -.045), (.04, -.02), (.045, .01), (.0, .05)], m, em(s * 3.44 + ruim(-.14, .14), yy + ruim(-.17, .17), .52 + ruim(0, .03)), 6)
    yy = y + w * .33 + .85; M = em(s * 3.15, yy, 0, 0, 0, 90 + s * 12); [q4([M @ Vector(p) for p in ((-.24, d * .20, 0), (.24, d * .20, 0), (.24, d * .02, .82), (-.24, d * .02, .82))], "c_lousa_cheia") for d in (-1, 1)]
def casa_(s, y, w, h, cor, i, loja=None, luz=.3):
    cx(s * 6.0, y, 0, 4.4, w, h, cor, 2, 2); peca(s, y, .03, 0, w, .06, .42, "c_pedra_muro", 5, 1); peca(s, y, .05, 2.66, w, .10, .14, "creme", 4, 1); peca(s, y, .10, h - .06, w + .16, .26, .14, "creme", 5, 1)
    z0, z1, f0, f1 = h + .06, h + 1.15, .50, -2.2; q4([(s * (3.8 - f0), y - w / 2 - .1, z0), (s * (3.8 - f0), y + w / 2 + .1, z0), (s * (3.8 - f1), y + w / 2 + .1, z1), (s * (3.8 - f1), y - w / 2 - .1, z1)], "telha", 6, 3); q4([(s * (3.8 - f1), y - w / 2 - .1, z1), (s * (3.8 - f1), y + w / 2 + .1, z1), (s * 8.4, y + w / 2 + .1, h), (s * 8.4, y - w / 2 - .1, h)], "telha", 6, 3)
    for d in (-1, 1): q4([(s * 3.7, y + d * w / 2, h), (s * 8.3, y + d * w / 2, h), (s * 6.0, y + d * w / 2, z1 - .03), (s * 5.9, y + d * w / 2, z1 - .03)], cor)
    if y < 34: [tubo_([(s * (3.8 - f0 - .02), yy, z0 + .02), (s * (3.8 - f1), yy, z1 + .02)], .045, "telha", 6) for yy in [y - w / 2 + k * w / 15 for k in range(16)]]   # telha capa e canal
    tubo_([(s * 3.24, y - w / 2, h + .03), (s * 3.24, y + w / 2, h + .03)], .055, "ferro", 7); yc = y + w / 2 - .12; tubo_([(s * 3.26, yc, h), (s * 3.70, yc, h - .32), (s * 3.70, yc, .15), (s * 3.55, yc, .06)], .04, "ferro", 7); cx(s * 5.6, y - w * .2, h + .4, .5, .6, 1.3, "c_pedra_muro", 1, 1); torno([(.13, 0), (.16, .22), (.12, .22)], "telha", em(s * 5.6, y - w * .2, h + 1.7), 8)
    fo = ("verde_a", "azul", "c_tabua", "vinho")[i % 4]
    for k, yy in enumerate((y - w * .25, y + w * .23)): janela_(s, yy, 3.30, .92, 1.10, random.random() < luz, fo)
    if i % 3 == 1:   # varanda com grade, vasos e roupa
        peca(s, y, .42, 2.86, w * .86, .84, .12, "c_concreto", 4, 1); [peca(s, y - w * .42 + k * w * .84 / 20, .80, 2.98, .022, .022, .62, "ferro") for k in range(21)]; [peca(s, y, .80, z, w * .86, .05, .05, "ferro") for z in (3.0, 3.60)]; [vaso_(s * 3.12, y + d, 2.98, .11, .26) for d in (-1.1, 1.2)]; [peca(s, y - .5 + k * .34, .80, 3.12, .26, .05, .50, m) for k, m in enumerate(("branca", "azul", "rosinha"))]
    if i % 3 == 2:   # ar-condicionado com cano
        peca(s, y, .20, 3.05, .78, .36, .52, "branco"); torno([(.0, .0), (.20, .0), (.20, .02), (.17, .03)], "escuro", em(s * 3.42, y - .1, 3.31, 0, -90 * s), 14); [peca(s, y - .1, .40, 3.13 + k * .06, .36, .012, .012, "ferro") for k in range(7)]; tubo_([(s * 3.74, y + .42, 3.2), (s * 3.74, y + .55, 3.0), (s * 3.74, y + .55, .5)], .022, "creme", 5)
    if loja: loja_(s, y, w, loja[0], loja[1], i)
    else:
        porta_(s, y - w * .24, ("c_tabua", "azul", "verde_a", "vinho")[i % 4], i % 2 == 0); janela_(s, y + w * .20, 1.05, 1.15, 1.10, random.random() < luz, fo); peca(s, y + w * .20, .20, .74, 1.2, .26, .20, "c_tabua", 2, 1); VASOS.extend(((s * 3.60, y + w * .20 + d, .98), .13) for d in (-.45, -.15, .15, .45)); peca(s, y - w * .24 + .82, .08, 1.15, .26, .14, .34, "vermelho"); cx(s * 3.70, y + w * .44, 1.3, .16, .32, .46, "chumbo"); vaso_(s * 3.52, y - w * .24 - .78, 0, .17, .36, i % 2)
def vaso_(x, y, z=0, r=.17, h=.36, flor_=0):   # vaso torneado com terra, galhinhos e folhagem de verdade
    torno([(0, 0), (r * .66, 0), (r * .92, h * .78), (r * 1.08, h * .78), (r * 1.10, h), (r * .92, h), (r * .88, h * .90), (0, h * .90)], "telha", em(x, y, z), 14, 1, 1); [tubo_([(x, y, z + h * .85), (x + math.cos(a) * r * .5, y + math.sin(a) * r * .5, z + h + r * 1.1), (x + math.cos(a) * r, y + math.sin(a) * r, z + h + r * 1.9)], [.012, .010, .005], "tronco", 5) for a in (.4, 1.7, 2.9, 4.1, 5.3)]; VASOS.append(((x, y, z + h + r * 1.35), r * 1.35)); VASOS.append(((x + r * .4, y - r * .3, z + h + r * .6), r * 1.0))
    if flor_: [torno([(0, 0), (.032, .012), (.028, .03), (0, .02)], "rosinha" if k % 2 else "vermelho", em(x + math.cos(k * 2.1) * r * 1.35, y + math.sin(k * 2.1) * r * 1.35 - .02, z + h + r * (1.0 + .28 * k)), 6) for k in range(7)]
def poste_vol(x, y, h=6.2, lado=1, luz=0):   # concreto afinando, cruzetas com isolador, transformador, luminária acesa e cartaz colado
    tubo_([(x, y, 0), (x, y, h * .5), (x, y, h)], [.15, .125, .09], "c_concreto", 10, 3); torno([(.0, .0), (.24, .0), (.22, .10), (.16, .13)], "c_concreto", em(x, y, 0), 10); [torno([(.156, z), (.156, z + .14)], "amarelo_f" if k % 2 else "breu", em(x, y, 0), 10) for k, z in enumerate((.35, .49, .63, .77))]; [tubo_([(x - .16, y, z), (x + .16, y, z)], .011, "ferro", 4) for z in [1.9 + k * .38 for k in range(9)]]
    for k in range(2):
        z = h - .40 - k * .50; cx(x, y - .1, z, 1.6, .10, .11, "tronco", 3, 1); [tubo_([(x + d * .5, y - .1, z), (x, y - .12, z - .30)], .014, "ferro", 4) for d in (-1, 1)]; [torno([(.0, 0), (.035, .0), (.05, .04), (.03, .06), (.045, .10), (.025, .15), (0, .16)], "creme", em(x + d, y - .1, z + .11), 8) for d in (-.7, -.45, .45, .7)]
    M = em(x + lado * .34, y - .02, h - 2.05); torno([(0, 0), (.21, .0), (.22, .05), (.22, .62), (.23, .64), (.12, .72), (0, .72)], "c_concreto", M, 14); [cx(x + lado * .34 + math.cos(a) * .24, y - .02 + math.sin(a) * .24, h - 1.95, .05, .05, .46, "chumbo") for a in [k * math.tau / 10 for k in range(10)]]; [torno([(.03, 0), (.045, .05), (.02, .14)], "marrom", em(x + lado * .34 + d, y, h - 1.34), 7) for d in (-.10, .0, .10)]; [cx(x + lado * .16, y, h - 1.95 + d, .2, .10, .05, "ferro") for d in (.08, .5)]
    zl = h - 2.4; q = (x + lado * 1.35, y - .05, zl + .48); tubo_([(x, y, zl), (x + lado * .5, y, zl + .42), (x + lado * 1.0, y - .02, zl + .54), q], .032, "ferro", 8); M = em(q[0] + lado * .10, q[1], q[2], 0, lado * 6); torno([(.0, .08), (.10, .06), (.17, -.02), (.15, -.04)], "ferro", M @ Matrix.Diagonal((1.6, 1, 1, 1)), 12)
    torno([(.0, -.075), (.09, -.06), (.14, -.035)], "creme", M @ Matrix.Diagonal((1.6, 1, 1, 1)), 12, 1, 1); L = TX.setdefault(("c_lampada", 0.0 if QUEM_C in ("avenida", "viaduto", "ruina", "deserto") else 5.0), ([], [], [])); k0 = len(L[0]); L[0].extend(tuple(M @ Vector((math.cos(math.tau * k / 10) * .21, math.sin(math.tau * k / 10) * .13, -.078))) for k in range(10)); L[1].append(tuple(range(k0, k0 + 10))); L[2].extend(((.5, .5),) * 10)
    if luz: lampada(q[0] + lado * .1, q[1], q[2] - .28, luz, (1, .80, .52), .12)
    q4([(x - .10, y - .150, 1.25), (x + .10, y - .150, 1.25), (x + .10, y - .150, 1.62), (x - .10, y - .150, 1.62)], "c_mural")
def van_(x, y, cor="branco"):   # vista de trás: lataria arredondada, portas, vidro, lanternas acesas, para-choque e pneus
    def sec(dy, wb, wt, z0, z1): return [(x + a, y + dy, z) for a, z in ((-wb * .94, z0), (-wb, z0 + .14), (-wb, 1.08), (-wt, z1 - .14), (-wt + .12, z1), (wt - .12, z1), (wt, z1 - .14), (wb, 1.08), (wb, z0 + .14), (wb * .94, z0))]
    A = [sec(*p) for p in ((0, .80, .68, .40, 1.92), (.07, .87, .74, .34, 2.02), (1.6, .88, .75, .34, 2.06), (2.75, .88, .74, .34, 2.0), (3.35, .87, .70, .34, 1.42), (3.95, .84, .66, .36, 1.28), (4.05, .76, .56, .42, 1.18))]; n = 10
    for a, b in zip(A, A[1:]): [q4([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], cor) for k in range(n)]
    [q4([S_[0 + k], S_[1 + k], S_[8 - k], S_[9 - k]], cor) for S_ in (A[0], A[-1]) for k in range(4)]; yb = y - .012
    for s in (-1, 1):
        q4([(x + s * .04, yb, 1.18), (x + s * .68, yb, 1.18), (x + s * .60, yb, 1.74), (x + s * .04, yb, 1.74)], "c_vidro"); cx(x + s * .76, y - .01, .72, .13, .07, .46, "vermelho", 1, 1, 1.6); cx(x + s * .76, y - .01, 1.19, .13, .07, .12, "laranja", 1, 1, 1.0); cx(x + s * .12, y - .03, .98, .16, .05, .035, "chumbo"); [cx(x + s * .72, y - .02, z, .05, .05, .10, "chumbo") for z in (1.32, 1.62)]
        q4([(x + s * .885, y + .5, 1.12), (x + s * .885, y + 2.0, 1.12), (x + s * .785, y + 2.0, 1.78), (x + s * .785, y + .5, 1.78)], "c_vidro"); q4([(x + s * .885, y + 2.1, 1.12), (x + s * .880, y + 2.95, 1.12), (x + s * .780, y + 2.65, 1.74), (x + s * .785, y + 2.1, 1.76)], "c_vidro"); tubo_([(x + s * .88, y + 2.8, 1.18), (x + s * 1.02, y + 2.8, 1.22)], .02, "escuro", 5); cx(x + s * 1.08, y + 2.8, 1.12, .16, .08, .24, "escuro"); cx(x + s * .885, y + 1.8, .70, .03, 3.2, .07, "escuro")
        for dy in (.75, 3.2): torno([(.0, .02), (.09, .02), (.16, .0), (.19, .03), (.30, .03), (.33, -.02), (.33, -.18), (.0, -.18)], "breu", em(x + s * .86, y + dy, .33, 0, 90 * s), 18); torno([(.0, .035), (.06, .035), (.17, .015), (.18, .035)], "metal", em(x + s * .86, y + dy, .33, 0, 90 * s), 12)
    cx(x, y - .012, .62, .02, .03, 1.2, "chumbo"); cx(x, y - .08, .36, 1.72, .18, .20, "escuro"); cx(x, y - .05, .74, .46, .03, .15, "branca"); cx(x, y - .07, .77, .36, .02, .07, "breu"); cx(x, y - .02, 1.88, 1.2, .06, .05, "vermelho", 1, 1, .8); tubo_([(x + .5, y - .1, .30), (x + .5, y + .3, .30)], .035, "ferro", 7); cx(x, y + 1.9, .10, 1.5, 3.7, .26, "breu"); [tubo_([(x + s * .5, y + .3, 2.10), (x + s * .5, y + 2.6, 2.12)], .02, "ferro", 5) for s in (-1, 1)]; [tubo_([(x - .55, y + d, 2.11), (x + .55, y + d, 2.11)], .016, "ferro", 5) for d in (.4, 1.2, 2.0)]
def arvore_vol(x, y, h=3.2, R=1.5, m="c_copa", g=0):   # raízes, tronco torto, galhos e copa em cinco massas de folha
    P = [(x + math.sin(k * 1.3 + x) * .07 * k, y + math.cos(k * 1.7 + x) * .05 * k, h * k / 4) for k in range(5)]; tubo_([(x, y, -.1)] + P[0:1] + P[1:], [.30, .21, .155, .135, .11, .08], "tronco", 9, 2); [tubo_([(x, y, .16), (x + math.cos(a) * .26, y + math.sin(a) * .26, .05), (x + math.cos(a) * .55, y + math.sin(a) * .55, -.05)], [.12, .07, .03], "tronco", 6) for a in (x, x + 1.4, x + 2.5, x + 3.9, x + 5.1)]
    for k in range(5):
        a = x * 2 + k * 1.26; b = P[2 + k % 3]; e = (x + math.cos(a) * R * .72, y + math.sin(a) * R * .5, h + R * (.15 + .22 * (k % 3))); tubo_([b, ((b[0] + e[0]) / 2, (b[1] + e[1]) / 2, (b[2] + e[2]) / 2 + .10), e], [.075, .05, .022], "tronco", 6); copa(e[0], e[1], e[2], R * ruim(.50, .64), m, 1)
    copa(x, y, h + R * .82, R * .66, m, 1)
def poste_jardim(x, y, e=40):   # poste de praça com lanterna acesa
    torno([(.0, 0), (.15, 0), (.13, .10), (.07, .16), (.045, .5), (.04, 2.35), (.07, 2.40), (.0, 2.42)], "ferro", em(x, y, 0), 10); torno([(.06, 2.42), (.13, 2.75), (.16, 2.76), (.03, 2.92), (.0, 3.0)], "ferro", em(x, y, 0), 6); torno([(.055, 2.45), (.115, 2.73)], "c_lampada", em(x, y - .012, 0), 6); L = TX.setdefault(("c_lampada", 4.0), ([], [], [])); k0 = len(L[0]); L[0].extend((x + math.cos(math.tau * k / 6) * r, y + math.sin(math.tau * k / 6) * r, z) for r, z in ((.062, 2.45), (.122, 2.73)) for k in range(6)); L[1].extend((k0 + k, k0 + (k + 1) % 6, k0 + 6 + (k + 1) % 6, k0 + 6 + k) for k in range(6)); L[2].extend(((.5, .5),) * 12); lampada(x, y - .3, 2.5, e, (1, .74, .42), .15)
# ---------- rua ----------
def l_rua(t):   # rua estreita com casas, lojas acesas, fios e van; o elenco anda na calçada da direita
    chao("c_concreto", 40, -10, 70, -.02, 30, 30); q4([(-1.75, -10, 0), (1.75, -10, 0), (1.75, 70, 0), (-1.75, 70, 0)], "c_asfalto", 3, 40)
    for x in (-1.6, 1.6): q4([(x - .06, -10, .01), (x + .06, -10, .01), (x + .06, 70, .01), (x - .06, 70, .01)], "c_faixa", 1, 40)
    for i in range(6): q4([(-1.55 + i * .55, 6.4, .012), (-1.23 + i * .55, 6.4, .012), (-1.23 + i * .55, 8.4, .012), (-1.55 + i * .55, 8.4, .012)], "c_faixa", 1, 3)
    CO = ("c_parede_a", "c_parede_b", "c_parede_c", "c_tijolinho", "c_parede_d"); LJ = {(1, 1): ("c_placa_cafe", "vermelho"), (1, 2): ("c_placa_livros", "verde_a"), (1, 5): ("c_placa_flores", "azul"), (-1, 3): ("c_placa_pao", "laranja"), (-1, 4): ("c_placa_flores", "vermelho"), (-1, 6): ("c_placa_cafe", "azul")}
    for s in (-1, 1):
        for i in range(12): casa_(s, -5 + i * 5.2, 4.95, 5.1 + (i * 7 + (s > 0) * 3) % 5 * .22, CO[(i * 2 + (s > 0)) % 5], i + (s > 0), LJ.get((s, i)), .40)
        for i in range(1, 8): poste_vol(s * 2.02, -3 + i * 8, 6.2, -s, 34 if i == 1 and s > 0 else 26 if i == 2 else 0)
        for i in range(7):
            for k in (-.7, -.45, .45, .7): fio((s * 2.02 + k, -3.1 + i * 8, 5.96), (s * 2.02 + k, 4.9 + i * 8, 5.96), .5, .009); fio((s * 2.02 + k, -3.1 + i * 8, 5.46), (s * 2.02 + k, 4.9 + i * 8, 5.46), .7, .009)
            y = -3 + i * 8; fio((s * 2.02, y + 8, 5.3), (s * 3.75, y + 5.5, 4.9), .25, .008); fio((s * 2.02, y + 8, 5.3), (s * 3.75, y + 10.4, 4.7), .25, .008)
    for i in range(7): fio((-2.02, -3 + i * 8, 5.5), (2.02, 1 + i * 8, 5.7), .4)
    cx(-3.3, 4.6, 0, .7, .9, 1.9, "c_maquina"); [cx(k * 1.82, 30, 0, .16, 80, .10, "c_concreto", 1, 60) for k in (-1, 1)]; van_(-.62, 12.6); van_(-.62, 27, "azul")
    [(torno([(0, 0), (.14, 0), (.14, .05), (.10, .07), (.10, .44), (.125, .46), (.10, .56), (.03, .62), (0, .63)], "vermelho", em(x, y, 0), 12), [tubo_([(x + d * .09, y, .34), (x + d * .17, y, .34)], .045, "vermelho", 8) for d in (-1, 1)]) for x, y in ((2.18, 7.4), (-2.2, 9.5))]
    for y in (3.4, 10.2, 19): torno([(0, 0), (.17, 0), (.20, .62), (.22, .64), (.22, .70), (.14, .72), (0, .60)], "c_verde_metal", em(2.12, y, 0), 14); [cx(1.70, y + 1.2, .012, .12, .5, .012, "breu"), [cx(1.70, y + 1.0 + k * .07, .016, .12, .02, .014, "ferro") for k in range(7)]]
    vaso_(3.46, -.75, 0, .19, .38, 1); vaso_(3.50, -.30, 0, .14, .26, 0); vaso_(3.40, 8.3, 0, .20, .40, 0); monta(); folhas_de(VASOS, 120, "v_hera", "v_hera2", .055); VASOS.clear()
# ---------- parquinho ----------
def l_parquinho(t):   # praça: torre com escorregador, balanço, gangorra, caixa de areia, varal de lâmpadas, árvores e casas atrás
    seco = t in ("rosa", "outono"); m = "c_outono" if seco else "c_copa"; alt = lambda x, y: .035 * onda_(x, y, .7) * min(1, abs(y - 1.2)); V, F = terreno(-22, 22, -9, 1.6, alt, "c_grama", 66, 18, .55); chao("c_terra", 40, 1.2, 60, -.01, 20, 20)
    for k, x in enumerate([-8.4 + i * 1.65 for i in range(11)]): torno([(.075, -.1), (.07, .72), (.05, .80), (0, .82)], "tronco", em(x, 1.25, 0, 0, ruim(-3, 3)), 8); [tubo_([(x, 1.19, z), (x + .82, 1.18, z + ruim(-.02, .02)), (x + 1.65, 1.19, z)], .038, "tronco", 7) for z in (.32, .62)]
    X = (-9.5, -6.8, -4.6, -2.3, .1, 2.4, 4.7, 7.0, 9.4)
    TP = ("bordo", "ginkgo", "carvalho", "bordo", "betula", "ginkgo") if seco else ("carvalho", "ipe", "carvalho", "jacaranda", "betula", "sakura")
    [arvore_de(TP[k % 6], x, 8.2 + 1.2 * math.sin(k * 2.3), 3.2 + .5 * math.sin(k * 1.7), 1.75) for k, x in enumerate(X)]; [copa(-10 + k * 1.15, 11.9 + .5 * math.sin(k * 3), .55, .85, m, 2) for k in range(18)]
    for k in range(6):   # casas acesas atrás das árvores
        x = -15 + k * 6; cx(x, 19, 0, 5, 4, 4.2, ("c_parede_a", "c_parede_c", "c_parede_b")[k % 3], 2, 2); q4([(x - 2.8, 16.7, 4.1), (x + 2.8, 16.7, 4.1), (x + 2.2, 19, 5.7), (x - 2.2, 19, 5.7)], "telha", 6, 2); [(cx(x + d, 16.98, z, .95, .05, 1.1, "creme"), cx(x + d, 16.94, z + .07, .80, .04, .96, "c_vidro_aceso" if (k + j) % 2 else "c_vidro", 1, 1, 1.5 if (k + j) % 2 else 0.0)) for j, (d, z) in enumerate(((-1.3, .9), (1.2, .9), (-1.3, 2.7), (1.2, 2.7)))]
    # torre de madeira com telhado e escorregador curvo
    for dx in (-.55, .55):
        for dy in (0, 1.0): tubo_([(-1.7 + dx, 4.9 + dy, 0), (-1.7 + dx, 4.9 + dy, 2.75)], .055, "tronco", 8)
    [cx(-1.7, 4.95 + k * .19, 1.42, 1.2, .17, .05, "c_tabua", 2, 1) for k in range(6)]; [q4([(-2.45, 5.4 + d * .75, 2.62), (-.95, 5.4 + d * .75, 2.62), (-.95, 5.4, 3.35), (-2.45, 5.4, 3.35)], "vermelho", 3, 2) for d in (-1, 1)]; [q4([(-1.7 + d * .75, 4.65, 2.62), (-1.7 + d * .75, 6.15, 2.62), (-1.7 + d * .75, 5.4, 3.35), (-1.7 + d * .75, 5.4, 3.35)], "c_tabua") for d in (-1, 1)]; [cx(-1.7 + d * .58, 5.05 + k * .2, 1.47, .035, .09, .62, "azul" if k % 2 else "amarelo_f") for d in (-1, 1) for k in range(5)]
    C_ = [(4.88, 1.46), (4.45, 1.38), (3.9, .98), (3.35, .55), (2.95, .28), (2.55, .22)]
    for (y0, z0), (y1, z1) in zip(C_, C_[1:]): q4([(-2.05, y0, z0), (-1.35, y0, z0), (-1.35, y1, z1), (-2.05, y1, z1)], "metal", 1, 1); [q4([(x, y0, z0), (x, y1, z1), (x, y1, z1 + .20), (x, y0, z0 + .20)], "vermelho") for x in (-2.05, -1.35)]
    [tubo_([(x, y, z + .20) for y, z in C_], .032, "vermelho", 7) for x in (-2.05, -1.35)]; [tubo_([(x, 2.62, 0), (x, 2.62, .24)], .03, "ferro", 6) for x in (-2.0, -1.4)]; [tubo_([(-2.45 - .06 * k, 5.1, .22 + k * -.0 + .24 * (5 - k)), (-2.45 - .06 * k, 5.7, .22 + .24 * (5 - k))], .022, "ferro", 6) for k in range(6)]; [tubo_([(-2.78, y, 0), (-2.42, y, 1.75)], .028, "ferro", 6) for y in (5.1, 5.7)]
    # balanço com corrente e assento de borracha
    for x in (.45, 3.45): tubo_([(x, 4.75, 0), (x, 5.45, 2.65), (x, 6.15, 0)], .05, "azul", 8); tubo_([(x, 5.0, .95), (x, 5.9, .95)], .03, "azul", 6)
    tubo_([(.40, 5.45, 2.65), (3.5, 5.45, 2.65)], .055, "azul", 8)
    for x, g in ((1.25, .18), (2.55, -.10)):
        for d in (-.22, .22): [tubo_([(x + d, 5.45 + g * k / 14, 2.6 - k * .148), (x + d + (.012 if k % 2 else -.012), 5.45 + g * (k + .5) / 14, 2.6 - (k + .5) * .148), (x + d, 5.45 + g * (k + 1) / 14, 2.6 - (k + 1) * .148)], .010, "ferro", 4) for k in range(14)]
        P = [(x - .24, .06), (x - .12, .0), (x + .12, .0), (x + .24, .06)]; [q4([(a[0], 5.34 + g, .50 + a[1]), (b[0], 5.34 + g, .50 + b[1]), (b[0], 5.56 + g, .50 + b[1]), (a[0], 5.56 + g, .50 + a[1])], "breu") for a, b in zip(P, P[1:])]
    # caixa de areia com monte, castelinho, balde e pá
    for y in (2.35, 3.85): cx(.75, y, 0, 2.4, .14, .24, "c_tabua", 3, 1)
    for x in (-.40, 1.90): cx(x, 3.1, 0, .14, 1.5, .24, "c_tabua", 1, 2)
    q4([(-.35, 2.4, .16), (1.85, 2.4, .16), (1.85, 3.8, .16), (-.35, 3.8, .16)], "c_areia", 2, 1); torno([(.46, .15), (.30, .27), (.14, .36), (0, .39)], "c_areia", em(.35, 3.2, 0), 12); [torno([(.10, .15), (.085, .36), (.11, .36), (0, .38)], "c_areia", em(x, y, 0), 8) for x, y in ((1.25, 3.3), (1.5, 3.25), (1.38, 3.05))]; torno([(0, .16), (.09, .16), (.125, .38), (.11, .38), (0, .20)], "vermelho", em(.98, 2.72, 0), 12); tubo_([(.87, 2.72, .38), (.98, 2.70, .50), (1.09, 2.72, .38)], .009, "creme", 5); tubo_([(.62, 2.7, .18), (.76, 2.6, .30)], .014, "azul", 5); cx(.58, 2.73, .16, .10, .12, .02, "azul")
    tubo_([(4.2, 3.6, .30), (6.4, 3.3, .72)], .06, "amarelo_f", 8); torno([(.22, 0), (.10, .46), (0, .5)], "vermelho", em(5.3, 3.45, 0), 8); torno([(0, -.12), (.085, -.085), (.12, 0), (.085, .085), (0, .12)], "laranja", em(-1.0, 2.1, .12), 12)
    poste_jardim(-1.92, 1.9, 95); poste_jardim(2.35, 2.1, 95); A, B_ = Vector((-1.92, 1.9, 2.95)), Vector((2.35, 2.1, 2.95)); LZ = TX.setdefault(("c_lampada", 6.0), ([], [], []))
    for a, b in ((A, Vector((.2, 2.2, 3.05))), (Vector((.2, 2.2, 3.05)), B_)):   # varal de lâmpadas
        fio(a, b, .42, .008, "breu")
        for k in range(1, 9): u = k / 9; p = a.lerp(b, u) - Vector((0, 0, .42 * 4 * u * (1 - u) + .06)); torno([(.018, .02), (.02, .06)], "breu", em(*p), 6); torno([(0, -.045), (.030, -.02), (.026, .015), (.012, .03)], "creme", em(*p), 6); k0 = len(LZ[0]); LZ[0].extend(tuple(p + Vector(q) * .046) for q in ((1, 0, 0), (0, -1, 0), (-1, 0, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1.3))); LZ[1].extend((k0 + i, k0 + j, k0 + l) for i, j, l in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5))); LZ[2].extend(((.5, .5),) * 6)
    tubo_([(.2, 2.22, 0), (.2, 2.2, 3.08)], .03, "tronco", 7); [lampada(x, 2.0, 2.6, 22, (1, .68, .36), .25) for x in (-.9, 1.3)]; lampada(.2, -1.6, 2.6, 34, (1, .74, .46), .5); monta()
    G = (V, [f for f in F if V[f[0]][1] < 1.0]); espalha(modelo("capim_pq", [laminas(10, .11, "v_capim"), laminas(8, .16, "v_capim"), laminas(8, .10, "v_seco"), laminas(9, .13, "v_hera2")]), *G, 34, 3, (.6, 1.4)); espalha(modelo("flor_pq", [flor("branco", .22), flor("amarelo_f", .24), flor("rosinha", .20), flor("lilas", .27)]), *G, 3.5, 12)
# ---------- carro, ônibus e casa de frente ----------
def giro_z(x, y, g, faz):   # monta a peça na origem e depois gira e leva para o lugar
    ini = {k: len(v[0]) for k, v in TX.items()}; nv = len(VASOS); faz(); M = em(x, y, 0, 0, 0, g)
    for k, L in TX.items():
        for i in range(ini.get(k, 0), len(L[0])): L[0][i] = tuple(M @ Vector(L[0][i]))
    for i in range(nv, len(VASOS)): VASOS[i] = (tuple(M @ Vector(VASOS[i][0])), VASOS[i][1])
def carro_(x, y, g=0, cor="amarelo_f", velho=False, placa=True):   # sedã: traseira em -y; velho = sem luz, pneu murcho, ferrugem
    def faz():
        def sec(dy, wb, wt, z0, zc, z1): return [(a, dy, z) for a, z in ((-wb * .95, z0), (-wb, z0 + .14), (-wb, zc), (-wt, z1 - .06), (-wt + .10, z1), (wt - .10, z1), (wt, z1 - .06), (wb, zc), (wb, z0 + .14), (wb * .95, z0))]
        A = [sec(*p) for p in ((-2.15, .74, .66, .40, .74, .86), (-2.05, .82, .74, .32, .80, .93), (-1.45, .84, .76, .28, .82, .97), (-.95, .85, .62, .28, .84, 1.44), (.35, .85, .62, .28, .84, 1.46), (1.0, .85, .74, .28, .82, .98), (1.95, .82, .72, .30, .76, .86), (2.12, .72, .62, .40, .68, .74))]; n = 10
        for i, (a, b) in enumerate(zip(A, A[1:])):
            for k in range(n): q4([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], "c_ferrugem" if velho and (i * 7 + k * 3) % 5 == 0 else cor)
        for S_ in (A[0], A[-1]): [q4([S_[k], S_[1 + k], S_[8 - k], S_[9 - k]], cor) for k in range(4)]
        q4([(-.66, -1.36, 1.03), (.66, -1.36, 1.03), (.55, -1.00, 1.39), (-.55, -1.00, 1.39)], "c_vidro"); q4([(-.66, .90, 1.05), (.66, .90, 1.05), (.55, .44, 1.41), (-.55, .44, 1.41)], "c_vidro")
        for s in (-1, 1):
            for y0, y1, y2, y3 in ((-1.12, -.36, -.36, -.90), (-.28, .62, .30, -.28)): q4([(s * .845, y0, .92), (s * .845, y1, .92), (s * .660, y2, 1.36), (s * .660, y3, 1.36)], "c_vidro")
            cx(s * .60, -2.13, .62, .28, .06, .13, "vermelho", 1, 1, 0.0 if velho else 1.8); cx(s * .56, 2.10, .56, .26, .06, .13, "creme", 1, 1, 0.0 if velho else 2.2); cx(s * .93, .62, .92, .16, .10, .12, "escuro"); cx(s * .855, -.32, .34, .012, .02, .56, "breu"); cx(s * .86, -.52, .78, .02, .16, .03, "chumbo"); cx(s * .86, 0, .50, .02, 2.2, .05, "escuro")
            for dy in (-1.32, 1.28): torno([(.0, .02), (.08, .02), (.15, .0), (.18, .03), (.27, .03), (.30, -.02), (.30, -.17), (.0, -.17)], "breu", em(s * .83, dy, .24 if velho else .30, 0, 90 * s), 18); torno([(.0, .035), (.05, .035), (.15, .015), (.165, .035)], "c_ferrugem" if velho else "metal", em(s * .83, dy, .24 if velho else .30, 0, 90 * s), 10)
        cx(0, -2.16, .34, 1.56, .14, .16, "chumbo"); cx(0, 2.10, .34, 1.50, .14, .16, "chumbo"); cx(0, -2.17, .62, .42, .03, .13, "branca"); cx(0, 0, .16, 1.4, 3.6, .16, "breu"); cx(0, 2.10, .56, .72, .04, .11, "breu")
        if placa: cx(0, -.3, 1.45, .44, .18, .16, "creme", 1, 1, 0.0 if velho else 1.6)
    giro_z(x, y, g, faz)
def casa_frente(x, y, w, h, cor, i=0, luz=.4): giro_z(x, y - 3.8, 90, lambda: casa_(1, 0, w, h, cor, i, None, luz))   # fachada virada para a câmera, parede em y
def onibus_vol(x, y):   # ônibus de verdade: cantos redondos, janelas com gente apagada, letreiro, lanternas, rodas; traseira em -y
    def sec(dy, wb, z0, z1, r=.16): return [(x + a, y + dy, z) for a, z in ((-wb + .05, z0), (-wb, z0 + .10), (-wb, 1.15), (-wb, z1 - r), (-wb + r, z1), (wb - r, z1), (wb, z1 - r), (wb, 1.15), (wb, z0 + .10), (wb - .05, z0))]
    A = [sec(*p) for p in ((-3.76, .98, .44, 2.72), (-3.66, 1.09, .36, 2.84), (3.55, 1.10, .36, 2.84), (3.74, 1.0, .42, 2.70))]; n = 10; y0 = y - 3.775
    for a, b in zip(A, A[1:]): [q4([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], "branco", 4, 1) for k in range(n)]
    [q4([S_[k], S_[1 + k], S_[8 - k], S_[9 - k]], "branco") for S_ in (A[0], A[-1]) for k in range(4)]; cx(x, y, .92, 2.225, 7.36, .30, "verde_a", 6, 1); cx(x, y0 + .01, .92, 2.0, .05, .30, "verde_a"); cx(x, y, .62, 2.215, 7.34, .06, "verde_a", 6, 1); cx(x, y0 - .01, .36, 2.0, .14, .20, "escuro"); cx(x, y, .16, 1.9, 7.0, .24, "breu")
    cx(x, y0, 1.62, 1.62, .05, .80, "escuro"); q4([(x - .76, y0 - .035, 1.66), (x + .76, y0 - .035, 1.66), (x + .76, y0 - .035, 2.38), (x - .76, y0 - .035, 2.38)], "c_vidro_aceso", 1, 1, .55); cx(x, y0, 2.48, 1.1, .05, .22, "breu"); cx(x, y0 - .03, 2.52, .74, .02, .13, "laranja", 1, 1, 1.8); cx(x, y0 - .01, .66, .52, .03, .16, "branca"); cx(x, y0 - .015, 1.30, 1.1, .03, .24, "chumbo"); [cx(x, y0 - .035, 1.33 + k * .045, 1.02, .02, .02, "escuro") for k in range(5)]
    for s in (-1, 1):
        cx(x + s * .86, y0 - .01, .68, .16, .06, .46, "vermelho", 1, 1, 1.8); cx(x + s * .86, y0 - .01, 1.17, .16, .06, .13, "laranja", 1, 1, 1.0); torno([(0, .0), (.06, 0), (.05, .03), (0, .04)], "vermelho", em(x + s * .80, y0, 2.66, 90), 8)
        for k in range(7):
            yy = y - 2.95 + k * .98; cx(x + s * 1.103, yy, 1.50, .012, .88, .92, "escuro"); q4([(x + s * 1.112, yy - .39, 1.54), (x + s * 1.112, yy + .39, 1.54), (x + s * 1.112, yy + .39, 2.38), (x + s * 1.112, yy - .39, 2.38)], "c_vidro_aceso" if k % 3 else "c_vidro", 1, 1, .8 if k % 3 else 0.0); cx(x + s * 1.118, yy, 1.96, .012, .78, .03, "chumbo")
        for dy in (-2.3, 2.3): torno([(0, .03), (.12, .03), (.20, .0), (.25, .03), (.40, .03), (.44, -.03), (.44, -.26), (0, -.26)], "breu", em(x + s * 1.09, y + dy, .43, 0, 90 * s), 20); torno([(0, .05), (.08, .05), (.22, .02), (.24, .04)], "chumbo", em(x + s * 1.09, y + dy, .43, 0, 90 * s), 12)
        tubo_([(x + s * 1.08, y + 3.5, 2.3), (x + s * 1.30, y + 3.75, 2.25)], .02, "escuro", 5); cx(x + s * 1.36, y + 3.78, 1.95, .20, .08, .36, "escuro")
    cx(x, y + .5, 2.84, 1.5, 2.2, .20, "chumbo", 2, 1); cx(x, y - 2.0, 2.84, .9, .9, .10, "chumbo")

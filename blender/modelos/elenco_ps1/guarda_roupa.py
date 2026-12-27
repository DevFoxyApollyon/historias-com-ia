# Blusas novas (folha de 16 modelos) e as peças dos personagens vesper e tico. Lido por texturas.py e por blusas.py.
# quem: quem veste; cor: pano (base, sombra, luz); fita: cor dos laços e tiras; decote e manga: ver DECOTES e MANGAS; barra: altura da barra (None = até a calça); baixo: calça/saia e sapato
# extras: lista de (peça, ...) desenhada por blusas.py; pinta: desenhos da textura
BRANCO, CREME, ROSA, LILAS, AZULC, VINHO, PRETO, VERDEC, AZULM, CEREJA, CINZAC, DENIM = ((232, 228, 224), (204, 198, 198), (248, 246, 242)), ((226, 212, 188), (198, 180, 156), (242, 232, 212)), ((226, 168, 176), (196, 132, 146), (244, 196, 202)), ((176, 160, 200), (142, 126, 168), (202, 188, 222)), ((150, 178, 206), (118, 146, 178), (182, 206, 228)), ((112, 34, 48), (80, 22, 34), (142, 52, 66)), ((44, 42, 50), (30, 28, 36), (64, 62, 72)), ((142, 168, 138), (110, 136, 108), (172, 194, 166)), ((52, 62, 100), (36, 44, 76), (74, 86, 130)), ((164, 46, 58), (122, 30, 42), (192, 74, 84)), ((150, 150, 160), (120, 120, 132), (178, 178, 188)), ((74, 84, 104), (54, 62, 80), (98, 110, 132))
DECOTES = dict(   # contorno de cima do pano na frente (x 0..128, y para baixo)
    quadrado=[(0, 38), (20, 32), (25, 0), (39, 0), (40, 34), (64, 37), (88, 34), (89, 0), (103, 0), (108, 32), (128, 38)], alcinha=[(0, 50), (22, 44), (30, 0), (35, 0), (36, 42), (50, 46), (64, 54), (78, 46), (92, 42), (93, 0), (98, 0), (106, 44), (128, 50)], caido=[(0, 32), (30, 37), (64, 40), (98, 37), (128, 32)], reto=[(0, 52), (30, 44), (48, 42), (64, 51), (80, 42), (98, 44), (128, 52)],
    frenteunica=[(0, 58), (22, 42), (46, 0), (82, 0), (106, 42), (128, 58)], fechado=[(0, 0), (128, 0)], umombro=[(0, 58), (38, 44), (104, 8), (128, 0)])
MANGAS = dict(   # (altura, raio); "babado" = boca ondulada
    laco=[(1.215, .054), (1.195, .080), (1.12, .088), (1.06, .062), (1.03, .078), (.95, .092), (.88, .086), (.845, .048), (.825, .044), (.805, .056)], balao=[(1.20, .052), (1.18, .074), (1.10, .084), (1.02, .080), (.94, .092), (.875, .088), (.845, .050), (.815, .046)], fofa=[(1.300, .048), (1.272, .084), (1.21, .108), (1.13, .102), (1.095, .058)], fofasino=[(1.300, .048), (1.272, .084), (1.21, .108), (1.13, .102), (1.095, .056), (1.06, .060), (.98, .072), (.90, .096), (.835, .128)],
    sino=[(1.13, .056), (1.10, .060), (1.02, .066), (.93, .084), (.86, .112), (.815, .132)], inteirasino=[(1.300, .046), (1.272, .066), (1.20, .070), (1.10, .064), (1.02, .064), (.94, .080), (.87, .106), (.82, .126)], inteira=[(1.300, .048), (1.272, .070), (1.20, .080), (1.10, .078), (1.00, .082), (.92, .090), (.875, .084), (.845, .050), (.815, .048)], curta=[(1.300, .046), (1.272, .070), (1.20, .082), (1.12, .086), (1.09, .080)],
    fofalonga=[(1.300, .048), (1.272, .084), (1.21, .108), (1.12, .100), (1.075, .054), (1.05, .060), (.97, .078), (.90, .080), (.86, .048), (.82, .044)], cotovelo=[(1.225, .052), (1.205, .082), (1.13, .100), (1.05, .092), (.985, .098), (.955, .058), (.93, .050)], babados=[(1.215, .060), (1.19, .092), (1.13, .122), (1.128, .070), (1.09, .096), (1.03, .118), (1.028, .066), (.96, .076), (.88, .080), (.845, .046), (.82, .054)])
def B(quem, cor, fita, decote, manga, barra=None, baixo=("jeans_claro", "branco"), extras=(), pinta=(), corte="barra"): return dict(quem=quem, cor=cor, fita=fita, decote=decote, manga=manga, barra=barra, baixo=baixo, extras=extras, pinta=pinta, corte=corte)
BLUSAS = dict(
    laco=B("lia", ROSA, PRETO, "quadrado", "laco", None, ("jeans", "couro"), (("alcababado",), ("laco", 0, 1.235, .052, .15), ("fitamanga", 1.045), ("babado", .84, .075, .050)), ("franzido",)),
    estrela=B("nix", PRETO, CEREJA, "alcinha", None, None, ("jeans_claro", "bota"), (("estrela", .072, 1.19, .040), ("estrela", .0, 1.235, .015), ("lacolado", .86)), ("costura",)),
    gravata=B("scarlet", BRANCO, PRETO, "fechado", "inteira", None, (None, "bota"), (("colarinho",), ("gravata",), ("estrela", .080, 1.20, .020)), ("botoes",)),
    ombrocaido=B("clara", CREME, PRETO, "caido", "inteira", None, (None, "couro"), (("golalarga",), ("laco", .070, 1.185, .044, .15), ("canelado",)), ()),
    halter=B("zoe", CINZAC, PRETO, "frenteunica", None, None, ("jeans", "bota"), (("golahalter",), ("tirapeito",), ("cinto2",)), ("costura",)),
    bufante=B("garota", LILAS, PRETO, "quadrado", "fofasino", None, ("marinho", "couro"), (("alcababado",), ("laco", 0, 1.215, .046, .14), ("fitamanga", 1.095), ("babado", .86, .085, .055)), ("franzido",)),
    borboleta=B("morgana", PRETO, LILAS, "alcinha", "sino", None, (None, "bota"), (("borboleta",), ("fitamanga", 1.115), ("babado", .84, .070, .050)), ("franzido",)),
    chinesa=B("yumi", CEREJA, PRETO, "fechado", "inteirasino", None, ("social", "preto"), (("mandarim",), ("fitamanga", 1.055)), ("flor",), "reto"),
    gatinho=B("ambar", CREME, PRETO, "umombro", "balao", None, ("jeans", "branco"), (("fitamanga", 1.03),), ("gato",)),
    estrelada=B("raven", AZULC, PRETO, "frenteunica", "sino", None, ("malha", "bota"), (("golahalter",), ("tirapeito",), ("cinto2",), ("estrela", 0, 1.255, .018), ("fitamanga", 1.125)), ("palahalter", "costura")),
    vitoriana=B("iris", BRANCO, PRETO, "fechado", "fofalonga", None, ("social", "couro"), (("golababado",), ("laco", 0, 1.255, .078, .19), ("fitamanga", 1.062)), ("botoes", "espartilho")),
    babados=B("hera", VERDEC, VINHO, "caido", "babados", None, ("shorts", "couro"), (("golalarga",), ("laco", .070, 1.19, .046, .16), ("coracao", .055, .90)), ("botoes",)),
    marinheiro=B("nina", BRANCO, AZULM, "fechado", "inteira", None, (None, "couro"), (("marinheiro",), ("laco", 0, 1.165, .078, .11), ("estrela", 0, 1.120, .016)), ()),
    renda=B("violeta", BRANCO, PRETO, "fechado", "fofasino", None, ("social", "preto"), (("golababado",), ("gargantilhafita",), ("alcababado",), ("fitamanga", 1.095)), ("franzido",)),
    orelhinhas=B("mel", ROSA, BRANCO, "fechado", "inteira", None, ("jeans_claro", "rosa"), (("capuzgato",),), ("pata",)),
    laconas=B("luna", VINHO, BRANCO, "reto", "sino", None, (None, "preto"), (("laco", 0, 1.195, .115, .26), ("fitamanga", 1.115)), ("costura",)),
    # peças de personagem: jaqueta jeans caída nos ombros com espartilho (vesper)
    vesper=B("vesper", PRETO, PRETO, "alcinha", None, None, ("shorts", "bota"), (("jaquetacaida",), ("cintolargo",), ("colarcruz",)), ("costura",)))
BLUSAS.update(
    dama=B("dama", ((34, 32, 38), (22, 20, 26), (52, 50, 58)), ((20, 18, 22), (12, 10, 14), (40, 38, 44)), "fechado", "fofalonga", None, (None, "bota"), (("golababado",), ("broche",), ("cinto2",), ("correntelonga",)), ("franzido", "costura")),
    maya=B("maya", ((96, 50, 74), (68, 34, 54), (124, 74, 98)), ((120, 34, 40), (88, 22, 30), (152, 54, 58)), "alcinha", None, None, ("rasgada", "malha"), (("jaquetacaida",), ("cintolargo",), ("correntes",)), ("costura",)))
def blusa_de(quem, roupa, mais=()): n = roupa if roupa in BLUSAS else next((m[6:] for m in mais if m.startswith("blusa:")), None); return n, BLUSAS.get(n)

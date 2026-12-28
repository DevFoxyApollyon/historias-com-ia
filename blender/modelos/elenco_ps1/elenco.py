# Elenco novo (nomes provisórios), tirado dos concepts. Lido por texturas.py, personagem.py e anima.py.
# moca: corpo/cílios; olho: 3 tons da íris; cab: cor, brilho (e cor das colunas 6 e 7 da textura); estilo: função de cabelo em personagem.py
# roupa: tronco, manga, corte, calça (None = saia), sapato, extras; mais: acessórios
VERM, CINZA, VERDE, AZUL, AMBAR, CASTANHO, ROXO = ((96, 14, 30), (186, 34, 50), (236, 92, 92)), ((52, 52, 68), (104, 104, 124), (164, 164, 180)), ((44, 62, 34), (98, 124, 62), (164, 184, 104)), ((34, 62, 122), (64, 112, 190), (134, 182, 230)), ((104, 58, 16), (204, 132, 36), (248, 196, 90)), ((56, 32, 28), (112, 68, 52), (172, 118, 88)), ((58, 36, 82), (110, 76, 146), (170, 134, 198))
PRETO, MARROM, LOIRO, PLATINA, CINZENTO, RUIVO = ((44, 38, 44), (30, 26, 34)), ((104, 64, 48), (44, 30, 22)), ((222, 184, 122), (30, 30, 28)), ((226, 206, 172), (24, 26, 30)), ((186, 162, 138), (28, 28, 28)), ((118, 34, 38), (36, 14, 14))
# ponta: cor das pontas do cabelo; rosto: sardas, maquiagem, batom; saia: textura; largo: largura do corpo; noite: apresentado à noite
def P(moca, olho, cab, estilo, roupa, mais=(), ponta=None, rosto=(), saia="xadrez", largo=1, noite=0, crianca=0): return dict(crianca=crianca, moca=moca, olho=olho, cab=cab, estilo=estilo, roupa=roupa, mais=mais, ponta=ponta, rosto=rosto, saia=saia, largo=largo, noite=noite)
# estados do rosto, na ordem do atlas (tirados dos reels): usados por texturas.py, personagem.py e anima.py
OLHOS = ("neutro", "meio", "fechado", "feliz", "susto", "cansado", "esq", "dir", "bravo", "choro", "vergonha", "piscadela", "safado", "louco", "nojo", "apertado",
    "coracao", "partido", "raio", "espiral", "brilho", "ponto", "branco", "marejado", "furia", "sombrio", "risada", "suor", "desdem", "corado", "panico", "superior")
BOCAS = ("neutra", "sorriso", "riso", "triste", "a", "o", "dentes", "torta", "grito", "tremida", "canto", "e", "presa", "osso", "trapezio", "onda",
    "berro", "gelatina", "bico", "gargalhada", "rangida", "lingua", "cantinho", "reta", "zigzag", "soluco", "largo", "muxoxo", "bravata", "presas", "ofego", "mordida")
NF = len(OLHOS)
NOVOS = dict(
    lia=P(1, VERM, MARROM, "chanel", ("t_emblema", "malha", "solta", "social", "preto", "camiseta"), ("corrente2",)),
    nix=P(1, CINZA, (*PRETO, (240, 200, 122)), "duascores", ("t_raio", "malha", "solta", "social", "preto", "camiseta"), ("listras",)),
    clara=P(1, VERDE, LOIRO, "ondas", ("t_jardineira", "branca", "justo", "cinza", "preto", "jardineira"), ()),
    yumi=P(1, VERM, PRETO, "coque", ("t_painel", "branca", "solta", "social", "preto", "sueter"), ()),
    leo=P(0, AZUL, PLATINA, "medio", ("t_foto", "malha", "solta", "jeans", "preto", "camiseta"), ("corrente",)),
    violeta=P(1, CINZA, ((58, 46, 88), (30, 24, 46)), "comprido", ("t_aberta", "malha", "reto", "social", "preto", "golaalta"), ("alca_roxa",)),
    caio=P(0, CASTANHO, MARROM, "fofo", ("t_caveira", "malha", "solta", "jeans", "preto", "camiseta"), ("listras",)),
    dante=P(0, VERM, PRETO, "espetado", ("t_terno", "malha", "reto", "social", "preto", "terno"), ()),
    noah=P(0, CASTANHO, CINZENTO, "medio", ("t_jaqueta", "malha", "reto", "jeans", "preto", "jaqueta"), ("brinco",)),
    ruan=P(0, VERM, RUIVO, "fofo", ("t_chama", "malha", "solta", "social", "preto", "camiseta"), ("gargantilha",)),
    theo=P(0, CASTANHO, PRETO, "medio", ("t_gravata", "malha", "barra", "social", "preto", "gola"), ("oculos",)),
    alan=P(0, AZUL, PLATINA, "fofo", ("t_foto2", "malha", "solta", "social", "preto", "camiseta"), ("corrente2",)),
    davi=P(0, CASTANHO, PRETO, "espetado", ("t_estrela", "malha", "solta", "jeans", "azul", "camiseta"), ("listras",)),
    enzo=P(0, CASTANHO, MARROM, "medio", ("t_bege", "sueter", "barra", "jeans", "couro", "sueter"), ("alca_preta",)),
    igor=P(0, CINZA, PRETO, "espetado", ("t_casaco", "malha", "longo", "social", "preto", "golacasaco"), ("cruz",)),
    ambar=P(1, AMBAR, LOIRO, "chanel", ("t_capuz", "malha", "barra", "jeans", "branco", "capuz"), ()),
    scarlet=P(1, VERDE, ((172, 60, 44), (44, 24, 16)), "comprido", ("t_botoes", "malha", "reto", None, "couro", "golacasaco"), ("boina",)),
    luna=P(1, ROXO, ((78, 52, 92), (30, 24, 40)), "chanel", ("t_quadrado", "malha", "justo", None, "preto", "nada"), ("gargantilha", "presilha")),
    mel=P(1, AZUL, ((236, 142, 164), (20, 34, 32)), "comprido", ("t_gato", "creme", "barra", None, "branco", "golaalta"), ("orelhas",)),
    # segunda leva: ficha da menina, góticas, jaquetas e sobreviventes
    zoe=P(1, CINZA, ((52, 36, 42), (24, 16, 20)), "armado", ("t_emblema", "malha", "camisao", None, "plataforma", "camiseta"), ("mangao", "corrente2", "corrente", "polaina"), saia="xadrez_v"),
    iris=P(1, ROXO, ((40, 32, 50), (26, 18, 36)), "chanel", ("t_terno", "malha", "reto", "social", "preto", "terno"), ("franja_lado",), ponta=(150, 46, 168)),
    morgana=P(1, VERM, ((42, 38, 50), (34, 18, 26)), "comprido", ("t_renda", "rede", "justo", None, "plataforma", "nada"), ("franja_reta", "gargantilha", "cruz", "rosas", "brincocruz"), ponta=(196, 38, 48), rosto=("maquiagem", "batom"), saia="malha"),
    ren=P(0, AMBAR, ((92, 72, 64), (32, 26, 22)), "medio", ("t_college", "vinho_c", "barra", "social", "preto", "jaquetacapuz"), ("rabo", "celular", "cruz")),
    kael=P(0, VERDE, ((150, 84, 50), (44, 28, 18)), "fofo", ("t_parka2", "parka", "longo", "social", "preto", "parka"), ()),
    nero=P(0, CINZA, ((150, 156, 176), (34, 36, 42)), "espetado", ("t_lisa", "malha", "solta", "social", "preto", "golaalta"), ("curta", "manguito")),
    agente=P(0, AZUL, ((158, 116, 74), (44, 34, 24)), "lateral", ("t_aviador", "couro_v", "barra", "social", "bota", "aviador"), ("luvas",), largo=1.08, noite=1),
    bruno=P(0, CASTANHO, ((74, 52, 42), (28, 20, 16)), "medio", ("t_vinho", "vinho", "solta", "social", "bota", "camiseta"), ("barba", "cruz", "luvas", "mochila", "joelheira", "bracadeira", "machado"), largo=1.18, noite=1),
    nina=P(1, VERDE, ((226, 194, 132), (30, 30, 28)), "chanel", ("t_flanela", "flanela", "reto", "shorts", "bota", "jaqueta"), ("franja_reta", "gargantilha", "luvas", "mochila", "mascara", "besta"), rosto=("sardas",), noite=1),
    selene=P(1, CINZA, ((146, 160, 178), (34, 36, 40)), "comprido", ("t_terno", "malha", "camisao", None, "preto", "terno"), ("franja_reta", "gargantilha", "venda", "marias", "saialonga"), ponta=(214, 220, 230), rosto=("lagrimas",), saia="malha", largo=1.04),
    lis=P(1, ((150, 160, 174), (188, 198, 210), (222, 230, 238)), ((44, 42, 46), (26, 26, 28)), "chanel", ("t_tricot", "sueter", "barra", None, "preto", "gola"), ("franja_lado", "antena", "bengala", "laco", "saialonga"), rosto=("cega", "pintas"), saia="xadrez_c", crianca=1),
    # terceira leva: viajante, cabelos compridos, suéter verde, punk e a espiã (adaptação de personagem de jogo)
    rael=P(0, AMBAR, ((46, 42, 44), (28, 26, 26)), "fofo", ("t_correia", "malha", "justo", "cargo", "bota", "golaalta"), ("curta", "manto", "ataduras", "luvas", "bolsa", "cinto", "fivelas"), rosto=("cicatriz",), largo=1.08),
    dario=P(0, AZUL, ((44, 42, 48), (26, 26, 32)), "lobo", ("t_branca", "branca", "camisao", "social", "escuro", "sueter"), ("jogger", "brinco"), largo=1.04),
    hiro=P(0, ((30, 24, 28), (62, 50, 52), (112, 92, 90)), ((62, 48, 54), (32, 24, 28)), "meiocoque", ("t_ziper", "chumbo", "barra", "social", "preto", "capuz"), ()),
    hera=P(1, VERDE, ((88, 66, 56), (34, 26, 22)), "maria", ("t_ombro", "verde_t", "barra", "shorts", "couro", "nada"), ("ombro", "meiacalca", "polaina", "contas", "presilha")),
    raven=P(1, ((70, 84, 104), (128, 146, 170), (188, 202, 216)), ((74, 84, 142), (34, 40, 58)), "chanel", ("t_rock", "punk", "solta", "rasgada", "bota", "camiseta"), ("decote", "franja_lado", "antena", "gargantilha", "espinhos", "braceletes", "luvas", "cinto", "correntinha"), ponta=(42, 42, 66)),
    espia=P(1, CASTANHO, ((40, 36, 40), (30, 28, 32)), "chanel", ("t_canelado", "canelado", "tubinho", "meia_calca", "cano", "golaalta"), ("franja_lado", "luvas", "luvacheia", "arnes", "cinto", "coldre"), rosto=("batom_v",), noite=1),
    # aba de games, piloto original "Sinal 47": operadora de rádio e mecânico do bondinho
    tessa=P(1, AMBAR, ((44, 92, 96), (20, 40, 40)), "coque", ("t_capa47", "capa47", "barra", "jeans", "bota", "capuz"), ("fonelaranja", "bolsa"), rosto=("sardas",), noite=1),
    otto=P(0, AZUL, ((172, 168, 160), (34, 34, 34)), "medio", ("t_macacao47", "listra47", "reto", "macacao47", "bota", "sueter"), ("barba", "oculos", "luvas", "cinto"), largo=1.2, noite=1),
    # ADM do canal: garoto raposa. "adm" = normal, "adm_mascara" = o mesmo garoto com a máscara
    adm=P(0, ((150, 88, 20), (228, 158, 48), (252, 214, 118)), ((226, 116, 58), (30, 34, 26)), "fofo", ("t_adm", "creme", "barra", "social", "branco", "capuz"), ("orelhasraposa", "cauda", "gaita", "mochila"), rosto=("corado",)),
    adm_mascara=P(0, ((150, 88, 20), (228, 158, 48), (252, 214, 118)), ((226, 116, 58), (30, 34, 26)), "fofo", ("t_adm2", "branca", "barra", "social", "laranja", "capuz"), ("mascararaposa", "cauda", "gaita", "fonelaranja"), rosto=("corado",)),
    # quarta leva: jaqueta preta e verde-água, jaqueta oliva com calça cargo, uniforme tático
    jade=P(1, ((18, 70, 72), (38, 142, 138), (128, 214, 202)), ((46, 62, 72), (24, 34, 42), (52, 186, 172)), "chanel", ("t_bomber", "bomber", "justo", None, "bota", "golacasaco"), ("jaquetacurta", "franja_lado", "antena", "gargantilha", "contas", "meialistrada", "coldre", "tirapendente", "brinco", "botacor"), saia="malha", largo=1.02),
    toni=P(1, ((26, 84, 42), (58, 158, 78), (150, 222, 138)), ((106, 44, 58), (38, 18, 26)), "fofo", ("t_regata", "oliva", "justo", "caqui", "tenis_o", "golacasaco"), ("jaquetacurta", "plaqueta", "cinto", "tirapendente"), largo=1.04),
    vera=P(1, ((70, 84, 104), (128, 146, 170), (200, 212, 224)), ((206, 162, 112), (44, 36, 30)), "lateral", ("t_farda", "farda", "reto", "farda", "bota", "golacasaco"), ("tatica", "luvas", "joelheira", "coldre"), largo=1.06, noite=1),
    # cavaleiro encapuzado: armadura escura com filete de ouro, capa clara de um lado só, rosto sempre na sombra
    cavaleiro=P(0, ((60, 60, 66), (92, 92, 100), (150, 150, 160)), PRETO, "nenhum", ("t_armadura", "ferro_e", "reto", "ferro_e", "armadura", "nada"), ("cavaleiro", "luvas", "luvacheia"), largo=1.16, noite=1),
    # sexta leva: dama de máscara de metal (monstro que parece gente) e maya, elétrica, de jaqueta caída e machado de bombeiro
    dama=P(1, CINZA, ((40, 36, 42), (22, 20, 26)), "chanel", ("b_dama", "bm_dama", "reto", None, "bota", "nada"), ("blusa:dama", "mascarametal", "orelhatorta", "saialonga", "vestidao", "luvas", "luvacheia"), saia="bm_dama", noite=1),
    maya=P(1, ((70, 100, 132), (136, 170, 200), (206, 226, 240)), ((232, 216, 176), (22, 22, 20)), "fofo", ("b_maya", "bm_maya", "barra", "rasgada", "malha", "nada"), ("blusa:maya", "antena", "gargantilha", "machadoflor"), ponta=(84, 164, 178), noite=1),
    # quinta leva: vesper (cabelo curto repicado com mechas brancas por baixo, jaqueta caída e espartilho) e tico (criança de casaco com bicho de pelúcia)
    vesper=P(1, ((92, 10, 18), (206, 36, 44), (250, 110, 104)), ((64, 60, 72), (26, 26, 34), (236, 234, 236)), "fofo", ("b_vesper", "bm_vesper", "barra", "shorts", "bota", "nada"), ("blusa:vesper", "antena", "gargantilha", "mechabranca"), rosto=("olheira_g",), largo=1.06, noite=1),
    tico=P(0, ((150, 20, 40), (222, 48, 70), (252, 136, 140)), ((232, 178, 96), (28, 26, 22)), "fofo", ("t_casacao", "casacao", "longo", None, "bota", "capuz"), ("semsaia", "antena", "pelucia", "botaroxa", "meialaco"), rosto=("corado",), crianca=1))
# rosto de cada um. olho: forma (ver FORMAS em texturas.py); ex/ey: largura e altura; sep/alt: afasta do nariz, sobe; canto: canto de fora sobe (+) ou cai (-); iris: tamanho
# palp: pálpebra sempre mais baixa; sobr: (grossura, arco, inclinação, distância do olho); boca: (largura, altura, puxa de um lado); pele: tom; cara: (queixo, bochecha, altura do rosto); nariz: tamanho; marca: pintas, presa etc.
def R_(olho="redondo", ex=1, ey=1, sep=0, alt=0, canto=0, iris=1, palp=0, sobr=(1, 0, 0, 0), boca=(1, 0, 0), pele=None, cara=(1, 1, 1), nariz=1, marca=()): return dict(olho=olho, ex=ex, ey=ey, sep=sep, alt=alt, canto=canto, iris=iris, palp=palp, sobr=sobr, boca=boca, pele=pele, cara=cara, nariz=nariz, marca=marca)
PALIDA, ROSADA, MOREN, BRONZE, OLIVA = (246, 218, 204), (248, 206, 186), (222, 170, 134), (206, 150, 112), (232, 190, 156)
ROSTOS = dict(
    garoto=R_("fino", 1, 1, 0, 0, 0, 1, 0, (1.1, 0, 0, 0)), garota=R_("redondo", 1, 1, 0, 0, 1.5, 1.05, 0, (.9, .8, 0, 0)),
    lia=R_("felino", 1.0, 1.0, 0, 0, 1, 1.06, .6, (1, .6, .8, 0), (.95, 0, 1), None, (.96, 1, 1), .85, ("pinta_boca",)), nix=R_("sereno", 1.0, 1.02, 0, 0, -.6, 1.05, 1.6, (.8, .4, -1.4, .6), (.8, 1, 0), PALIDA, (.97, 1.02, 1), .75, ("olheira",)), clara=R_("grande", 1.04, 1.06, 1, 0, 0, 1.12, 0, (.8, 1.8, -1, 1.5), (1.2, 0, 0), ROSADA, (1.02, 1.05, .98), .8, ("blush",)),
    yumi=R_("felino", 1.0, .98, 0, 0, 1.2, 1.06, .4, (1, .6, .8, 0), (.85, 0, 0), None, (.95, 1.01, 1), .85, ()), violeta=R_("meigo", 1.0, 1.06, 0, 0, -.8, 1.12, .8, (.7, .8, -2, 1), (.75, 0, 0), PALIDA, (.97, 1.03, 1), .7, ("pinta_olho", "blush")), ambar=R_("redondo", .92, .95, -1, 0, 1, 1.15, 0, (1.25, 1, 0, .5), (1.25, 0, 1), OLIVA, (1.03, 1.04, .97), 1, ("sardinhas",)),
    scarlet=R_("felino", 1.0, 1.0, 0, 0, .8, 1.05, .8, (.9, 1.6, 0, .6), (.95, 0, 1), PALIDA, (.94, 1, 1.01), 1, ("sardinhas",)), luna=R_("meigo", 1.0, 1.0, 0, 0, 1.4, 1.06, .8, (.9, .8, .8, .2), (1, 0, 1), PALIDA, (.96, 1.03, 1), .8, ("presa",)), mel=R_("grande", 1.0, 1.10, 1, 1, 0, 1.2, 0, (.7, 1.6, -1, 2), (1.05, -1, 0), ROSADA, (1.04, 1.07, .95), .7, ("blush", "presa")),
    zoe=R_("sereno", 1.03, 1.0, 1, 0, -.4, 1.02, 1.8, (1.15, .2, .4, -.2), (1, 1, -1), None, (1, 1.01, 1), .9, ("band",)), iris=R_("grande", .94, 1.04, 0, -1, -2, .9, 0, (.7, .8, -4, 1.5), (.8, 1, 0), PALIDA, (.93, 1.02, 1), .75, ("olheira",)), morgana=R_("felino", 1.0, 1.0, 0, 0, 1.4, 1.04, 1.2, (.7, 2.0, .4, 1), (.9, 0, 0), PALIDA, (.93, .99, 1.02), .85, ()),
    nina=R_("redondo", 1, .84, 0, 0, 1, .92, 1, (1.4, 0, 1.5, -1), (1, 0, 1), ROSADA, (.98, 1.02, 1), 1.1, ("corte",)), selene=R_(cara=(.92, 1, 1.02), nariz=.6), lis=R_("grande", 1, 1.02, 1, -1, -1.5, 1.1, 0, (.8, .8, -2, 1.5), (.9, 0, 0), PALIDA, (1.05, 1.08, .93), .65, ("blush",)), hera=R_("sereno", 1.02, .98, 0, 0, -1, 1.02, 1.8, (1.05, .2, -.6, 0), (1, 0, -1), OLIVA, (1, 1.04, .98), 1, ("sardinhas",)),
    raven=R_("felino", 1.02, 1.0, 0, 0, 1.8, 1.02, .6, (1.1, .4, 1.4, -.4), (1, 0, 1), PALIDA, (.94, 1, 1.01), .85, ("presa",)), espia=R_("sereno", 1.04, .98, 0, 0, 1.6, 1.05, .8, (.85, 1.4, .4, .4), (.85, 0, 1), None, (.93, .99, 1.01), .95, ("pinta_boca",)),
    leo=R_("fino", 1.05, .86, 0, 0, -1.5, .92, 1.5, (.8, .5, -1, 1), (1.1, 0, 1), PALIDA, (.95, 1, 1.02), 1), caio=R_("largo", 1, 1.12, 0, 0, 0, 1.1, 0, (1.3, 1, -1.5, .5), (1.2, 0, 0), BRONZE, (1.04, 1.05, .98), 1.1), dante=R_("afiado", 1.10, .82, 0, 0, 4, .85, 1, (1.2, .4, 4, -1), (1.1, 0, 2), PALIDA, (.90, .95, 1.03), 1.1, ("presa",)), noah=R_("caido", 1, .92, 1, -1, -3, 1, 1.5, (1, .4, -2.5, 1), (.9, 1, 0), None, (.96, 1, 1), 1, ("pinta_olho",)),
    ruan=R_("afiado", 1.06, .96, -1, 0, 2.5, .82, 0, (1.7, 0, 5, -1.5), (1.35, 0, 0), None, (.98, 1.02, .98), 1.1, ("presa", "band")), theo=R_("largo", .88, .94, 1, 0, 0, .95, 0, (.9, 1, -2, 1), (.8, 0, 0), OLIVA, (.94, 1, 1.02), 1.2), alan=R_("fino", 1.02, 1.02, 0, 0, 1.5, 1.05, 0, (.8, 1.2, 0, 1), (1.3, 0, 2), ROSADA, (.96, 1, 1), 1, ("sardinhas",)), davi=R_("largo", 1.08, 1, 1, -1, -1.5, .78, 2.5, (1.4, -.4, 0, 0), (1.2, 1, -1), MOREN, (1, 1.02, 1.02), 1.15, ("olheira",)),
    enzo=R_("largo", 1.02, 1.05, 0, 0, 0, 1.12, 0, (1.5, .8, 0, .5), (1.25, 0, 0), MOREN, (1.05, 1.06, .97), 1.2), igor=R_("afiado", 1.10, .72, 0, 0, 2, .85, 1.5, (1, 0, 2, -1), (.8, 1, 0), PALIDA, (.92, .94, 1.05), 1.3), ren=R_("fino", 1.06, .90, 0, 0, 2.5, .95, 1.5, (1, 0, 1.5, 0), (.95, 0, 1), OLIVA, (.94, .98, 1.02), 1.1, ("pinta_boca",)), kael=R_("largo", 1, .98, 0, 0, 1, 1, 0, (1.5, .5, 1, 0), (1.3, 0, 1.5), BRONZE, (1.03, 1, 1), 1.25, ("sardinhas",)),
    nero=R_("afiado", 1, .80, -1, 0, 3.5, .75, 1, (1.1, 0, 4.5, -1.5), (.95, 0, 0), PALIDA, (.94, .96, 1.02), 1.05, ("corte",)), agente=R_("fino", 1.10, .88, 0, 0, 1.5, .95, .5, (1.5, 0, 2.5, -1), (1, 1, 0), None, (1.05, .98, 1.04), 1.35), bruno=R_("caido", .98, .78, 0, 0, -2, .85, 1.5, (2, 0, 1.5, -1.5), (1, 0, 0), BRONZE, (1.10, 1.03, 1.03), 1.6), rael=R_("afiado", 1.06, .86, 0, 0, 1.5, .88, 1, (1.6, 0, 3, -1), (1, 0, 0), BRONZE, (1.02, .98, 1.02), 1.4),
    dario=R_("fino", 1.10, .82, 0, 0, 3, .95, 2, (1, .6, 1.5, 0), (1.1, 0, 2), None, (.93, .96, 1.03), 1.15), hiro=R_("caido", 1.06, .74, 1, 0, -1.5, 1, 2, (1.2, 0, -1.5, .5), (.85, 1, 0), OLIVA, (.96, 1.01, 1.02), 1.1, ("olheira",)), adm=R_("vivo", 1.06, 1.08, 0, 0, 1, 1.12, 0, (1.05, 1, 0, .8), (1.15, 0, 1), ROSADA, (.98, 1.05, .97), .75, ("presa",)), adm_mascara=R_("afiado", pele=ROSADA, nariz=.1),
    jade=R_("felino", 1.02, 1.0, 0, 0, 1.6, 1.05, .6, (1.1, .5, 1.6, -.4), (1.05, 0, 1.5), None, (.95, 1, 1), .9, ("presa",)), toni=R_("meigo", 1.0, 1.0, 0, 0, 1.4, 1.06, 0, (1.35, 0, 1.8, -.4), (1.25, 0, 1), OLIVA, (.98, 1.02, .99), .95, ("presa",)), vera=R_("sereno", 1.02, .96, 0, 0, 1, 1.0, .8, (1, .2, 1.4, -.4), (.85, 0, 0), PALIDA, (.95, .98, 1.02), 1.05, ()), cavaleiro=R_(nariz=.9),
    dama=R_("sereno", pele=(196, 176, 168), nariz=.2), maya=R_("felino", 1.04, 1.04, 0, 0, 1.2, .96, 0, (1.1, .4, 1, -.2), (1.25, 0, 1.5), PALIDA, (.97, 1.02, 1), .9, ("presa", "olheira")),
    vesper=R_("sereno", 1.02, .94, 0, 0, -.6, .92, 2.2, (1, .3, -.6, .2), (.8, 0, 0), (248, 228, 226), (.95, .98, 1.02), .9, ("olheira",)), tico=R_("largo", 1.02, 1.16, 1, 0, 0, 1.2, 0, (1, 0, 2.5, -.5), (.75, 0, 0), ROSADA, (1.04, 1.10, .93), .6, ("blush",)),
    tessa=R_("grande", 1.02, .92, 0, 0, 1, 1.05, 1, (1.2, .8, 0, .5), (.95, 0, 1), MOREN, (1.0, 1.03, .99), 1, ("sardinhas",)), otto=R_("caido", .92, .78, 0, 0, -2, .85, 2, (1.9, .4, -1, 0), (1, 0, 0), ROSADA, (1.10, 1.05, 1.02), 1.7))
# roupas extras do casal que usam acessórios do elenco novo
MAIS_CASAL = {("garoto", "viajante"): ("curta", "manto", "ataduras", "luvas", "bolsa", "cinto", "fivelas"), ("garoto", "branca"): ("jogger",), ("garoto", "ziper"): ("corrente",),
              ("garota", "ombro"): ("ombro", "meiacalca", "polaina", "contas"), ("garota", "rock"): ("decote", "gargantilha", "braceletes", "cinto", "correntinha"), ("garota", "vermelho"): ("cinto",)}
def moca(q): return NOVOS[q]["moca"] if q in NOVOS else q == "garota"

# --- Little Dark Age: avô do conserto e beto, o amigo ruivo de jaqueta amarela (roupas em texturas_avo_beto.py) ---
NOVOS["avo"] = P(0, CASTANHO, ((214, 212, 206), (30, 30, 30)), "lateral", ("t_cardiga_avo", "cardiga_avo", "reto", "bege", "couro", "sueter"), ("barba", "oculos"), largo=1.06)
NOVOS["beto"] = P(0, VERDE, ((186, 84, 34), (60, 30, 14)), "fofo", ("t_beto", "manga_beto", "barra", "jeans", "branco", "jaqueta"), ())
ROSTOS["avo"] = R_("caido", .92, .80, 0, 0, -2, .9, 1.2, (1.7, .8, -1.5, 0), (1, 0, 0), ROSADA, (1.05, 1.05, 1.02), 1.5, ())
ROSTOS["beto"] = R_("largo", 1, 1.05, 0, 0, 0, 1.05, 0, (1.3, 1, -1, .5), (1.2, 0, 0), ROSADA, (1.02, 1.04, .98), 1.05, ("sardinhas",))

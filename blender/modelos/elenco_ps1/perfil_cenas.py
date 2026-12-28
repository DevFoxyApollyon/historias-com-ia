# Identidade dos canais: foto de perfil (quadrada) e banner (2560x1440) com o ADM, uma versão para cada tipo de história.
# Carregado por cenarios_reels.py. Render e montagem: python perfil.py (textos e tamanhos ficam lá).
_FP = lambda q, olho, boca, x=0, giro=0, ac="pose": (q, "base", x, 0, giro, ac, [(0, olho, boca)])
_CF = ((.42, -2.55, 1.80), (0, 0, 1.70), 108, (0, 0, 0)); _CB = ((0, -4.0, 1.80), (0, 0, 1.755), 42, (0, 0, 0))
def _gente(*L): return [(q, r, x, y, g, ac, [(0, o, b)] if o else []) for q, r, x, y, g, ac, o, b in L]
CENAS.update(
    perfil_foto_principal=("terraco", "noite", 10, _CF, [_FP("adm", "neutro", "sorriso", giro=10)]),
    perfil_foto_games=("tvs", "escuro", 10, _CF, [_FP("adm", "safado", "presa", giro=10)]),
    perfil_foto_musica=("garagem", "garagem", 10, _CF, [_FP("adm", "feliz", "riso", giro=10)]),
    perfil_foto_terror=("olhos", "breu", 10, _CF, [_FP("adm_mascara", "neutro", "neutra", giro=10)]),
    perfil_banner_principal=("cobertura", "poente", 10, _CB, _gente(("adm", "base", -.52, 0, 8, "pose", "neutro", "sorriso"), ("garoto", "moletom", -1.12, .55, 14, "pose", "neutro", "sorriso"), ("garota", "vestido", -1.62, .85, 20, "acena", "feliz", "riso"), ("agente", "base", 1.40, .55, -14, "pose", "bravo", "neutra"), ("vigilia", "base", 1.95, 1.9, -16, "monstro", None, None))),
    perfil_banner_games=("tvs", "escuro", 10, _CB, _gente(("adm", "base", -.52, 0, 8, "pose", "safado", "presa"), ("agente", "base", -1.18, .5, 14, "pose", "bravo", "neutra"), ("cavaleiro", "base", -1.75, 1.0, 20, "pose", None, None), ("vera", "base", 1.36, .5, -14, "pose", "neutro", "cantinho"), ("espia", "base", 1.90, .9, -20, "pose", "esq", "neutra"))),
    perfil_banner_musica=("garagem", "garagem", 10, _CB, _gente(("adm", "base", -.52, 0, 8, "acena", "feliz", "riso"), ("garoto", "moletom", -1.12, .5, 14, "pose", "neutro", "sorriso"), ("nix", "banda_mascarados", -1.62, .85, 18, "pose", "desdem", "neutra"), ("garota", "banda_rosas", 1.36, .5, -14, "danca", "feliz", "riso"), ("jade", "banda_verdelimao", 1.86, .85, -18, "pose", "neutro", "cantinho"))),
    perfil_banner_terror=("olhos", "breu", 10, _CB, _gente(("adm_mascara", "base", -.52, 0, 8, "pose", "neutro", "neutra"), ("vigilia", "base", -1.55, 1.3, 14, "monstro", None, None), ("mascarado", "base", 1.45, 1.2, -10, "monstro", None, None), ("insepulto", "base", 1.95, 1.7, -20, "monstro", None, None))))
CENAS["perfil_capa_estilo"] = ("cobertura", "poente", 10, ((.25, -3.3, 1.62), (0, 0, 1.42), 46, (0, 0, 0)), _gente(("adm", "base", 0, 0, 6, "acena", "feliz", "riso"), ("garoto", "moletom", -.62, .75, 12, "pose", "neutro", "sorriso"), ("garota", "vestido", .66, .75, -12, "pose", "feliz", "riso"), ("adm_mascara", "base", -.42, 1.7, 8, "pose", "neutro", "neutra"), ("jade", "banda_verdelimao", .52, 1.7, -8, "pose", "neutro", "cantinho"), ("vigilia", "base", 0, 3.0, 0, "monstro", None, None)))   # capa do vídeo que apresenta o estilo
def tamanho_perfil(r): r.resolution_x, r.resolution_y = (1600, 900) if "banner" in PLANO else (720, 1280) if "capa" in PLANO else (800, 800)
def luz_perfil():   # luz de rosto e contorno: o ADM lê bem mesmo na miniatura; não clareia o ar
    esc = {"games": 1.0, "terror": .55}.get(PLANO.split("_")[-1], .30); b_ = "banner" in PLANO
    for i, (p, e, cor) in enumerate((((-1.5, -2.4, 2.5), 95, (1, .93, .84)), ((1.9, .9, 2.4), 60, {"games": (.35, 1, .6), "terror": (1, .16, .12)}.get(PLANO.split("_")[-1], (1, .7, .45))))):
        lampada(*p, e * esc * (1.8 if b_ else 1), cor, .25); l = cena.collection.objects[-1]; l.name = l.data.name = f"SemHaloPerfil{i}"; l.data.volume_factor = 0; l.data.specular_factor = 0

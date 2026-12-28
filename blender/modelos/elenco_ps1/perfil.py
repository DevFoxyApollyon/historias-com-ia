# Monta foto de perfil, banner, destaque e textos dos canais em perfil/<rede>/<tipo>/ (pasta só do PC).
# Uso: python perfil.py <pasta_com_os_quadros c_perfil_*.png>. Os quadros saem de: PS1_DE=4 blender -b -P anima.py -- c_perfil_banner_games <pasta> 500
import sys, os, subprocess, shutil, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageFilter
AQ = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.normpath(os.path.join(AQ, "..", "..", "..", "perfil")); DE = sys.argv[1]
F = lambda t, n="ariblk": ImageFont.truetype(f"C:/Windows/Fonts/{n}.ttf", t)
AMARELO = (255, 208, 40)
YT, IG = "https://www.youtube.com/@Foxyapollyon-l2c", "https://www.instagram.com/foxyapollyon.m/"
T = dict(
    principal=dict(l1="FOXY", l2="HISTÓRIAS EM ANIMAÇÃO", l3="games  •  música  •  terror", cor=(255, 150, 60), destaque="FOXY",
        yt="Foxy | Histórias em Animação", ig="Foxy | Histórias em Animação",
        desc="Oi, eu sou o Foxy, a raposa que conta histórias.\nAqui cada vídeo é uma história curta em animação 3D no estilo dos jogos de PS1.\n🎮 Games: a história do jogo do começo ao fim, mesmo para quem nunca jogou.\n🎧 Música: a história que a música conta, com personagens próprios.\n👁 Terror: histórias originais para ver com a luz acesa.\nComenta qual história você quer ver contada aqui 👇",
        bio="🦊 Histórias curtas em animação estilo PS1\n🎮 Games  🎧 Música  👁 Terror\n👇 Comenta a próxima história", tags="histórias em animação, animação 3d, estilo ps1, low poly, história dos games, história de música, história de terror"),
    games=dict(l1="FOXY GAMES", l2="A HISTÓRIA DOS JOGOS", l3="do começo ao fim, em 1 minuto", cor=(90, 235, 140), destaque="GAMES",
        yt="Foxy | A História dos Games", ig="A História dos Games | Foxy",
        desc="A história dos jogos, contada em 1 minuto e em animação 3D no estilo PS1.\nComeçamos por Resident Evil, em ordem. Depois vêm The Last of Us, Silent Hill e outros.\nDá para entender sem ter jogado: começo, meio e fim.\nComenta qual jogo você quer ver contado aqui 👇",
        bio="🎮 A história do jogo em 1 minuto\n🕹 Animação estilo PS1\n👇 Comenta o próximo jogo", tags="história dos games, resident evil, the last of us, silent hill, lore, animação, estilo ps1, história em 1 minuto"),
    musica=dict(l1="FOXY MÚSICA", l2="MÚSICAS EM ANIMAÇÃO", l3="a história que cada música conta", cor=(255, 96, 150), destaque="MÚSICA",
        yt="Foxy | Músicas em Animação", ig="Músicas em Animação | Foxy",
        desc="A história que cada música conta, em animação 3D no estilo PS1.\nPersonagens próprios, uma história completa por vídeo e um fato real da música.\nComenta a próxima música 👇",
        bio="🎧 A história que cada música conta\n🎬 Animação estilo PS1\n👇 Comenta a próxima música", tags="história da música, músicas em animação, significado da música, animação 3d, estilo ps1"),
    terror=dict(l1="FOXY TERROR", l2="HISTÓRIAS DE TERROR", l3="não assista no escuro", cor=(255, 60, 52), destaque="TERROR",
        yt="Foxy | Histórias de Terror", ig="Histórias de Terror | Foxy",
        desc="Histórias originais de terror, curtas e em animação 3D no estilo dos jogos de PS1.\nMonstros próprios, finais que ficam na cabeça e nada de susto barato.\nComenta do que você tem medo. Pode virar o próximo vídeo 👇",
        bio="👁 Histórias de terror originais\n📼 Animação estilo PS1\n👇 Comenta do que você tem medo", tags="histórias de terror, terror em animação, creepypasta, analog horror, estilo ps1, animação 3d"))
def filtro(nome, tam, tipo):   # mesmo filtro PS1 dos vídeos; no terror, os riscos por cima
    a, b = tempfile.mkdtemp(), tempfile.mkdtemp(); shutil.copy(os.path.join(DE, nome + ".png"), os.path.join(a, "f0001.png")); subprocess.run([sys.executable, os.path.join(AQ, "..", "..", "cenarios", "pos.py"), a, b], env={**os.environ, "PS1_ESTILO": "games", "PS1_SEM_FADE": "1", "PS1_TAM": tam, "PS1_PROC": "1"}, check=True, stdout=subprocess.DEVNULL)
    if tipo == "terror": subprocess.run([sys.executable, os.path.join(AQ, "acabamento.py"), b, "c_olhos"], env={**os.environ, "PS1_K": "26" if "foto" in nome else "15", "PS1_N": "44"}, check=True)
    im = Image.open(os.path.join(b, "f0001.png")).convert("RGB"); im.load(); shutil.rmtree(a); shutil.rmtree(b); return im
def cabe(txt, larg, t0, n="ariblk"):
    while F(t0, n).getlength(txt) > larg: t0 -= 2
    return F(t0, n)
def escreve(im, x, y, larg, d_, altura):   # três linhas centradas na altura: nome grande, título, frase
    A = cabe(d_["l1"], larg, 170); B = cabe(d_["l2"], larg, 78); C = cabe(d_["l3"], larg, 50, "segoeuib"); H = [f.getbbox("ÁG")[3] - f.getbbox("ÁG")[1] for f in (A, B, C)]; tot = sum(H) + 22 + 30; y = y + (altura - tot) // 2
    som = Image.new("L", im.size, 0); s = ImageDraw.Draw(som); s.rounded_rectangle((x - 40, y - 30, x + larg + 30, y + tot + 40), 60, fill=165); im.paste(Image.new("RGB", im.size, (6, 6, 12)), (0, 0), som.filter(ImageFilter.GaussianBlur(46))); d = ImageDraw.Draw(im)
    for f, h, t_, c, g in ((A, H[0], d_["l1"], (255, 255, 255), 9), (B, H[1], d_["l2"], AMARELO, 6), (C, H[2], d_["l3"], d_["cor"], 4)): d.text((x, y - f.getbbox("ÁG")[1]), t_, font=f, fill=c, stroke_width=g, stroke_fill=(0, 0, 0)); y += h + (22 if h == H[0] else 30)
    return im
for tipo, d in T.items():
    if not all(os.path.exists(os.path.join(DE, f"c_perfil_{q}_{tipo}.png")) for q in ("foto", "banner")): print("falta quadro de", tipo); continue
    for rede in ("youtube", "instagram"): os.makedirs(os.path.join(RAIZ, rede, tipo), exist_ok=True)
    y, g = os.path.join(RAIZ, "youtube", tipo), os.path.join(RAIZ, "instagram", tipo); foto = filtro(f"c_perfil_foto_{tipo}", "1080x1080", tipo); foto.save(os.path.join(y, "foto.png")); foto.save(os.path.join(g, "foto.jpg"), quality=94)
    ban = escreve(filtro(f"c_perfil_banner_{tipo}", "2560x1440", tipo), 1160, 508, 860, d, 423); ban.save(os.path.join(y, "banner.jpg"), quality=93)   # faixa segura do YouTube: 1546x423 no meio
    k = foto.resize((1920, 1920)).crop((420, 0, 1500, 1920)).filter(ImageFilter.GaussianBlur(26)).point(lambda v: int(v * .55)); m = Image.new("L", (1080, 1080), 0); ImageDraw.Draw(m).ellipse((130, 130, 950, 950), fill=255); k.paste(foto, (0, 420), m); q = ImageDraw.Draw(k); q.ellipse((126, 546, 954, 1374), outline=d["cor"], width=14); f = cabe(d["destaque"], 760, 120); q.text((540, 1500), d["destaque"], font=f, fill=(255, 255, 255), stroke_width=8, stroke_fill=(0, 0, 0), anchor="ma"); k.save(os.path.join(g, "destaque.jpg"), quality=93)
    fx = ban.crop((0, 151, 2560, 1289)).resize((3240, 1440), Image.LANCZOS); [fx.crop((1080 * i, 0, 1080 * i + 1080, 1440)).save(os.path.join(g, f"grade_{i + 1}.jpg"), quality=93) for i in range(3)]
    fx.save(os.path.join(g, "banner_inteiro.jpg"), quality=92); assert len(d["bio"]) <= 150 and len(d["ig"]) <= 64, tipo
    open(os.path.join(y, "textos.txt"), "w", encoding="utf-8").write(f"NOME DO CANAL\n{d['yt']}\n\nDESCRIÇÃO\n{d['desc']}\n\nLINK\n{IG}\n\nPALAVRAS-CHAVE\n{d['tags']}\n")
    open(os.path.join(g, "textos.txt"), "w", encoding="utf-8").write(f"NOME\n{d['ig']}\n\nBIO\n{d['bio']}\n\nLINK\n{YT}\n\nBANNER NA GRADE (o Instagram não tem banner)\nPostar nesta ordem: grade_3.jpg, grade_2.jpg, grade_1.jpg. Os três juntos formam o banner no topo do perfil.\n")
    print("ok", tipo)

# Onde mora cada peça 3D do canal: blender/biblioteca/<aba>/. Todo script que salva ou carrega um .blend pergunta aqui,
# então personagem, roupa, cenário, objeto, veículo e textura novos caem sempre na aba certa.
import os
RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "biblioteca"))
ABAS = ("personagens", "monstros", "animais", "roupas", "cenarios", "objetos", "carros", "motos", "texturas")
MONSTROS = ("criatura", "devorador", "estatica", "vigilia", "tecela", "insepulto", "hospede", "mascarado", "colosso")
ANIMAIS = ("gato", "cachorro")
TEXTURAS = os.path.join(RAIZ, "texturas")
def aba(nome, *resto):   # caminho dentro de uma aba; cria a pasta que faltar
    assert nome in ABAS, f"aba desconhecida: {nome}"
    p = os.path.join(RAIZ, nome, *resto); os.makedirs(os.path.dirname(p) if os.path.splitext(p)[1] else p, exist_ok=True); return p
def tipo(quem): return "monstros" if quem in MONSTROS else "animais" if quem in ANIMAIS else "personagens"
def modelo(quem, roupa="base"):   # corpo padrão em personagens/<quem>/; outra roupa em roupas/<quem>_<roupa>.blend; bicho: a "roupa" é a pose
    f = f"{quem}_{roupa}.blend"
    return aba(tipo(quem), quem, f) if tipo(quem) != "personagens" or roupa in ("base", "ps1") else aba("roupas", f)
def trabalho(quem): return aba(tipo(quem), quem, quem + ".blend")   # arquivo com as ações prontas (plano modelo_<quem>)
def traz(nome, x=0, y=0, giro=0, z=0, escala=1, de="objetos"):   # dentro do Blender: põe na cena uma peça guardada (objetos, carros ou motos) e devolve o pai dela
    import bpy, math
    with bpy.data.libraries.load(aba(de, nome + ".blend")) as (tem, quer): quer.collections = [nome]
    pai = bpy.data.objects.new(nome, None); c = bpy.context.scene.collection; c.objects.link(pai); L = list(quer.collections[0].objects)
    for o in L:
        c.objects.link(o)
        if o.parent is None: o.parent = pai
    pai.location = (x, y, z); pai.rotation_euler.z = math.radians(giro); pai.scale = [escala] * 3; return pai
def lista():   # refaz blender/biblioteca/LEIA-ME.md com o que existe em cada aba
    DIZ = dict(personagens="uma pasta por pessoa: `<quem>_base.blend` (corpo), `<quem>.blend` (com as ações prontas) e `foto.png`", monstros="mesma arrumação dos personagens", animais="mesma arrumação dos personagens", roupas="`<quem>_<roupa>.blend`: o personagem já vestido", cenarios="lugar vazio, pronto para receber gente", objetos="um arquivo por peça, foto em `fotos/`", carros="um arquivo por carro, foto em `fotos/`", motos="um arquivo por moto, foto em `fotos/`", texturas="todas as imagens usadas nos materiais")
    T = ["# Biblioteca 3D do canal", "", "Tudo que já foi feito e pode ser usado de novo. **Regra:** antes de criar, procurar aqui; o que for novo entra na aba certa, com foto.", "Os `.blend` ficam só no PC (são grandes); saem de novo pelo código em `blender/modelos/elenco_ps1/`. Lista feita por `python biblioteca.py`.", ""]
    for a in ABAS:
        p = os.path.join(RAIZ, a); N = sorted(n for n in os.listdir(p) if n != "fotos"); N = [n for n in N if os.path.isdir(os.path.join(p, n)) or n.endswith((".blend", ".png", ".hdr", ".exr"))]
        T += [f"## {a} ({len(N)})", DIZ[a] + ".", ""] + ([", ".join(f"`{os.path.splitext(n)[0]}`" for n in N if not n.startswith(("g47", "otto", "tessa", "estatica"))) + ".", ""] if a != "texturas" else [])
    open(os.path.join(RAIZ, "LEIA-ME.md"), "w", encoding="utf-8", newline="\n").write("\n".join(T)); return T
if __name__ == "__main__": print("\n".join(lista()))

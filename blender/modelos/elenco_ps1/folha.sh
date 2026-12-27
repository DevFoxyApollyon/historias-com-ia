# bash folha.sh <garoto|garota> <roupa> <pasta_temp> <vista...>  -> gera o .blend, renderiza e junta numa folha
Q="$1"; P="$2"; S="$3/${1}_$2"; shift 3; mkdir -p "$S/q"; rm -f "$S"/q/*.png
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b -P personagem.py -- "$Q" "$P" "$S/q" "$@" 2>&1 | grep -E "Error|error|line |FACES"
[ $# -gt 0 ] && python -c "
import sys,glob;from PIL import Image
f=[Image.open(p).convert('RGB').resize((405,720)) for p in sorted(glob.glob(sys.argv[1]+'/q/*.png'))]
o=Image.new('RGB',(405*len(f),720));[o.paste(i,(405*k,0)) for k,i in enumerate(f)];o.save(sys.argv[1]+'/folha.png')" "$S"

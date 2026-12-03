# usage: python sheet.py <dir> <out.jpg> <frame,frame,...>  (contact sheet of s<frame>.jpg stills)
import sys
from PIL import Image, ImageDraw
d, out, fr = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(",")]
ims = [Image.open(f"{d}/s{f}.jpg") for f in fr]
w, h = ims[0].size; tw, th = w // 2, h // 2; cols = min(6, len(ims)); rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (tw * cols, th * rows), "black"); dr = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(fr, ims)):
    x, y = (i % cols) * tw, (i // cols) * th; sheet.paste(im.resize((tw, th)), (x, y)); dr.text((x + 5, y + 5), str(f), fill="yellow")
sheet.save(out, quality=85)

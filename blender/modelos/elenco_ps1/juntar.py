# Junta quadros já filtrados de vários planos em vídeo 1080x1920, 24 qps. Uso: python juntar.py <pasta_dos_planos> <saida.mp4> plano1 plano2 ...
import sys, os, glob, subprocess, tempfile
P, S = sys.argv[1:3]; L = [q for n in sys.argv[3:] for q in sorted(glob.glob(os.path.join(P, n, "*.png")))]
faltam = [n for n in sys.argv[3:] if not glob.glob(os.path.join(P, n, "*.png"))]
if faltam: sys.exit("sem quadros: " + ", ".join(faltam))
with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as t: t.writelines(f"file '{os.path.abspath(q).replace(os.sep, '/')}'\nduration {1 / 24:.6f}\n" for q in L)
os.makedirs(os.path.dirname(os.path.abspath(S)), exist_ok=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", t.name, "-r", "24", "-frames:v", str(len(L)), "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", S], check=True); os.remove(t.name); print(S, len(L), "quadros")

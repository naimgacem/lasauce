"""Contact sheets: 4 screenshots per sheet (2x2), 960x540 each. usage: sheet.py <dir> [prefix]"""
import sys, glob, os
from PIL import Image, ImageDraw
d = sys.argv[1]; prefix = sys.argv[2] if len(sys.argv) > 2 else "slide-"
files = sorted(glob.glob(os.path.join(d, prefix + "*.png")))
for k in range(0, len(files), 4):
    sheet = Image.new("RGB", (1930, 1090), (90, 90, 90))
    for j, f in enumerate(files[k:k + 4]):
        im = Image.open(f).convert("RGB").resize((960, 540))
        x, y = (j % 2) * 970, (j // 2) * 550
        sheet.paste(im, (x, y))
        ImageDraw.Draw(sheet).text((x + 8, y + 6), os.path.basename(f), fill=(255, 0, 0))
    sheet.save(os.path.join(d, f"sheet-{k // 4 + 1:02d}.jpg"), quality=85)
print(len(files), "files")

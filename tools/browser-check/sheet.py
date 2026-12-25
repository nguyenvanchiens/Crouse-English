"""The pictures of walk.mjs or shot.mjs side by side: python tools/browser-check/sheet.py <folder> [columns] [on a sheet]"""
import glob
import os
import sys

from PIL import Image

folder = sys.argv[1]
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 5
per = int(sys.argv[3]) if len(sys.argv) > 3 else 10
files = sorted(f for f in glob.glob(f"{folder}/*.png") if not os.path.basename(f).startswith("sheet-"))
for k in range(0, len(files), per):
    ims = [Image.open(f).convert("RGB") for f in files[k : k + per]]
    w, h = max(i.width for i in ims) + 12, max(i.height for i in ims) + 12
    sheet = Image.new("RGB", (cols * w, -(-len(ims) // cols) * h), (90, 90, 90))
    for n, im in enumerate(ims):
        sheet.paste(im, (n % cols * w + 6, n // cols * h + 6))
    sheet.save(f"{folder}/sheet-{k // per}.png")
    print(f"{folder}/sheet-{k // per}.png", sheet.size, [os.path.basename(f) for f in files[k : k + per]])

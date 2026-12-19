# Pasa el arte del instalador (ui_src/*.png) a BMP en ui/ (lo que lee Inno Setup). Los ov_*.png ya vienen premultiplicados.
import os, struct, shutil
from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(A, 'ui_src'); D = os.path.join(A, 'ui'); os.makedirs(D, exist_ok=True)
for f in sorted(os.listdir(S)):
    p = os.path.join(S, f)
    if f.endswith('.png') and f.startswith('ov_'):
        im = Image.open(p).convert('RGBA'); w, h = im.size
        r, g, b, a = im.split(); data = Image.merge('RGBA', (b, g, r, a)).transpose(Image.FLIP_TOP_BOTTOM).tobytes()
        hdr = struct.pack('<IiiHHIIiiII', 40, w, h, 1, 32, 0, w * h * 4, 2835, 2835, 0, 0)
        open(os.path.join(D, f[:-4] + '.bmp'), 'wb').write(b'BM' + struct.pack('<IHHI', 54 + w * h * 4, 0, 0, 54) + hdr + data)
    elif f.endswith('.png'):
        Image.open(p).convert('RGB').save(os.path.join(D, f[:-4] + '.bmp'))
    else:
        shutil.copy(p, os.path.join(D, f))
print('arte listo:', len(os.listdir(D)), 'archivos')

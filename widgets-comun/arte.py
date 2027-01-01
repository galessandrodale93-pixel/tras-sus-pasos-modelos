# Arma los fondos de los widgets con las fotos que ya usa la web. python3 widgets-comun/arte.py (desde la raíz del repositorio)
import numpy as np
from PIL import Image, ImageFilter
W = 'habitat-web/'; S = 'widgets-comun/res/drawable-nodpi/'
VERDE = np.array([16, 37, 29.]); HONDO = np.array([9, 24, 19.])
def foto(f, caja, tam): return Image.open(W + f).convert('RGB').crop(caja).resize(tam, Image.LANCZOS)
def velo(im, fx):  # fx(x, y) en 0..1 → cuánto verde tapa la foto
    a = np.asarray(im, float); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; k = np.clip(fx(x / w, y / h), 0, 1)[..., None]
    return Image.fromarray((a * (1 - k) + HONDO * k).astype('uint8'))
def sal(im, n, q=86): im.save(S + n + '.webp', quality=q, method=6); print(n, im.size)
T = (900, 560)
# versículo: la biblioteca de la portada, con la ventana a la derecha
b = Image.open(W + 'biblioteca/img6/biblioteca-m.webp').convert('RGB'); print(b.size)
v = b.crop((0, 470, 900, 1030)); sal(velo(v, lambda x, y: .58 + .30 * np.clip(1 - x * 1.15, 0, 1) + .12 * (y > .75) * (y - .75) * 4), 'fondo_versiculo')
# esdras: la misma biblioteca, fuera de foco y cálida
e = b.crop((0, 300, 900, 860)).filter(ImageFilter.GaussianBlur(9)); sal(velo(e, lambda x, y: .46 + .40 * np.clip(1 - x * 1.3, 0, 1)), 'fondo_esdras')
c = Image.open(W + 'biblioteca/img6/esdras-cerca.webp').convert('RGBA'); c = c.crop(c.getbbox()); c.thumbnail((520, 520)); c.save(S + 'esdras.webp', quality=88, method=6); print('esdras', c.size)
# pregunta: el lago al atardecer, muy tapado
p = foto('biblioteca/img6/por-mon.webp', (420, 0, 1248, 515), T).filter(ImageFilter.GaussianBlur(2)); sal(velo(p, lambda x, y: .70 + .24 * y), 'fondo_pregunta')
# lámpara: noche con la luz tibia
h, w = 560, 900; y, x = np.mgrid[0:h, 0:w]; d = np.hypot((x - 205) / 420, (y - 210) / 330); g = np.clip(1 - d, 0, 1)[..., None] ** 1.6
for n, f in (('fondo_lampara', .62), ('fondo_lampara_apagada', .12)):
    a = HONDO * (1 - g * f) + np.array([196, 138, 62.]) * g * f + (VERDE - HONDO) * (1 - (y / h))[..., None] * .9
    r = np.random.default_rng(3).normal(0, 1.3, (h, w, 1)); sal(Image.fromarray(np.clip(a + r, 0, 255).astype('uint8')), n, 92)
# Habitat: el mar de la portada y el alba de Mi año
m = foto('biblioteca/img6/mar.webp', (100, 0, 1346, 775), T); sal(velo(m, lambda x, y: .56 + .34 * np.clip(1 - x * .95, 0, 1) + .12 * y), 'fondo_mar')
a = foto('assets/app/mi-anio-alba.webp', (0, 100, 1040, 747), T); sal(velo(a, lambda x, y: .46 + .22 * np.clip(1 - x * 1.2, 0, 1) + .22 * y), 'fondo_alba')

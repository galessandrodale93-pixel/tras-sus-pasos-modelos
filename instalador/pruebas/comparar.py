# comparar.py <juego de referencia> <carpeta instalada>: cuenta archivos que faltan o difieren
import filecmp, os, sys
a, b = sys.argv[1:3]; n = [os.path.relpath(os.path.join(r, f), a) for r, _, fs in os.walk(a) for f in fs]
x = [f for f in n if not os.path.exists(os.path.join(b, f)) or not filecmp.cmp(os.path.join(a, f), os.path.join(b, f), False)]
print(a, len(n), 'archivos,', len(x), 'distintos', [ascii(f) for f in x[:3]])

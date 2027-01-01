#!/usr/bin/env python3
"""Concordancia de Everoom: cuántas veces aparece cada palabra original, contado del texto hebreo y griego que se ve en pantalla.

Los números viven repetidos en g/sg-*.json y g/sh-*.json (ficha) y en datos/lexico.json (búsqueda). Salen todos de g/or-*.json.
  python3 tools/web/everoom_concordancia.py          dice cuántos no coinciden (sale con 1 si hay alguno)
  python3 tools/web/everoom_concordancia.py --arma   los vuelve a escribir. Después hay que subir ?v= en biblioteca.html y predicar/pasaje.js

Ficha: [número, palabra, lectura, veces, versículos, [traducciones], [citas, hasta 120], equivalencia, explicación, veces que están solo en parte de los manuscritos]
"""
import glob, json, os, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../habitat-web/biblioteca/')
lee = lambda f: json.load(open(f, encoding='utf8'))
V, Q, P = {}, {}, {}                     # veces, citas, veces solo en parte de los manuscritos
for b in range(66):
    for c, v, W in lee(f'{D}g/or-{b}.json'):
        if (b, c, v) in {(63, 1, 15), (65, 12, 18)}: c, v = (1, 14) if b == 63 else (13, 1)   # la casa no tiene esos dos versículos
        for w in W:
            k = w[2]
            if not k: continue
            V[k] = V.get(k, 0) + 1
            L = Q.setdefault(k, [])
            if [b, c, v] not in L[-1:]: L.append([b, c, v])
            if len(w) > 5 and w[5]: P[k] = P.get(k, 0) + 1
arma, mal, fichas = '--arma' in sys.argv, [], set()
for f in sorted(glob.glob(D + 'g/s[gh]-*.json')):
    L = lee(f)
    for x in L:
        k = x[0]; fichas.add(k); n = [V.get(k, 0), len(Q.get(k, []))]
        bien = x[3:5] == n and x[6] == Q[k][:120] and (x[9] if len(x) > 9 else 0) == P.get(k, 0)
        if bien: continue
        mal.append(k); x[3:5] = n; x[6] = Q[k][:120]; del x[9:]
        if P.get(k): x += [0] * (9 - len(x)) + [P[k]]
    if arma: open(f, 'w', encoding='utf8').write(json.dumps(L, ensure_ascii=False, separators=(',', ':')))
L = lee(D + 'datos/lexico.json')
for x in L:
    if x[4] != V.get(x[0], 0): mal.append(x[0] + ' (búsqueda)'); x[4] = V.get(x[0], 0)
if arma: open(D + 'datos/lexico.json', 'w', encoding='utf8').write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in L) + '\n]')
print(f'{sum(V.values())} palabras en el texto, {len(fichas)} fichas, {len(mal)} diferencias' + (' (corregidas)' if arma and mal else ''), mal[:8])
print('en el texto y todavía sin ficha:', ' '.join(sorted(k for k in V if k not in fichas)))
sys.exit(1 if mal and not arma else 0)

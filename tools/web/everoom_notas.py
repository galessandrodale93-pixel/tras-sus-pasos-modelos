#!/usr/bin/env python3
"""Notas de estudio de Everoom: saca las remisiones a las «Notas Temáticas» de Tyndale, que la biblioteca no tiene. No toca nada más de la nota.

  python3 tools/web/everoom_notas.py           muestra cada cambio, antes y después (sale con 1 si queda alguno por hacer)
  python3 tools/web/everoom_notas.py --arma    los escribe. Después hay que subir ?v= en biblioteca.html y predicar/pasaje.js
Una nota que era solo la remisión deja de estar.
"""
import glob, json, os, re, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../habitat-web/biblioteca/g/')
T = r'(?:“[^”]+”|"[^"]+")'                                                                          # el título, entre comillas
N0 = r'nota (?:temática|(?:de|del|sobre el) tema)'
N = rf'(?:(?:la )?{N0}(?: sobre| titulada)? {T}|{T}(?: en la)? {N0})'                                # la remisión
V = r'(?:ver|véase|consulta)(?: también)?'
U = r'(?:⟦|ver|véase|cf|cp|nota)'
def limpia(t):
    s = lambda p, r, t: re.sub(p, r, t, flags=re.I)
    t = s(rf'\s*\({V} {N}\)', '', t)                                                                # (ver N)
    t = s(rf'\(({V}) {N}[;,] (?={U})(?:{V} )?(cf\. |cp\. )?', lambda m: '(' + (m[2] or m[1].split()[0] + ' '), t)   # (ver N; ver también ⟦…⟧)
    t = s(rf'[;,] (?:{V} )?{N}(?=\)|\.)', '', t)                                                    # (ver ⟦…⟧; N)
    t = s(rf'(?:, )?(⟧) {V} {N}(?=\))', r'\1', t)
    t = s(rf', {V} {N}$', '.', t)
    P, R = [], t.split('•')
    for i, b in enumerate(R):                                                                          # cada renglón de la nota
        c = s(rf'({V}) {N} ?; {V} (?={U})', r'\1 ', b)                                              # Véase N; véase también ⟦…⟧
        c = s(rf'\s*{V} {N}\.', '', c)                                                              # Ver N.
        if c != b and (not c.strip() or re.fullmatch(r'(?:[^.;]|\.\.\.|\. (?=Haz))+:', c.strip())):  # quedaba solo la frase que presentaba
            if c.strip() and i + 1 < len(R) and not re.match(r'[^.;]{1,60}:', R[i + 1].strip()): R[i + 1] = ' ' + c.strip() + ' ' + R[i + 1].strip()   # lo que sigue habla de esa misma frase
            continue
        P.append(c)
    t = '•'.join(P)
    return t.strip()
arma, n, sac, queda = '--arma' in sys.argv, 0, 0, []
for b in range(66):
    f = f'{D}no-{b}.json'; L = json.load(open(f, encoding='utf8')); O = []
    for x in L:
        if not re.search(N0, x[6], re.I): O.append(x); continue
        n += 1; t = limpia(x[6])
        if re.search(N0, t, re.I): queda.append((b, x[:4], t))
        if not arma: print(f'\n{n}. {b} {x[:4]}\n  - {x[6]}\n  + {t or "(la nota era solo eso)"}')
        if t: O.append([*x[:6], t, *x[7:]])
        else: sac += 1
    if arma and O != L: open(f, 'w', encoding='utf8').write(json.dumps(O, ensure_ascii=False, separators=(',', ':')))
print(f'\n{n} notas con la remisión, {sac} eran solo eso, {len(queda)} sin resolver'); [print(q) for q in queda]
sys.exit(1 if n and not arma else 0)

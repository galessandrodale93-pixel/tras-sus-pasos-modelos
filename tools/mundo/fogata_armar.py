#!/usr/bin/env python3
"""Arma tools/mundo/fogata.js (preguntas de la fogata del multijugador) desde app/exams/hero/*.json.
Uso: python3 tools/mundo/fogata_armar.py   (desde la raíz del repo)"""
import json
ETAPAS = ['nacimiento', 'infancia', 'bautismo', 'galilea', 'parabolas', 'milagros', 'jerusalen', 'cruz', 'resurreccion']
out = []
for f in ETAPAS:
    for q in json.load(open(f'app/exams/hero/{f}.json', encoding='utf-8'))['questions']:
        if q.get('t') != 'mc' or not isinstance(q.get('o'), list) or not isinstance(q.get('a'), int): continue
        if not (3 <= len(q['o']) <= 4) or len(q['q']) > 150 or any(len(o) > 90 for o in q['o']): continue
        if any(w in q['q'].lower() for w in ['ninguna', 'todas las anteriores']): continue
        out.append([q['q'], q['o'], q['a'], q.get('ref', ''), q.get('exp', '')[:200]])
js = ("// Tras sus pasos · preguntas para la fogata del multijugador: las de opción múltiple de los Desafíos de cada etapa (Hero).\n"
      "// Se arma solo con tools/mundo/fogata_armar.py desde app/exams/hero/*.json. [pregunta, opciones, correcta, cita, explicación]\n"
      "export const FOG_Q = " + json.dumps(out, ensure_ascii=False) + ";\n")
open('tools/mundo/fogata.js', 'w', encoding='utf-8').write(js)
print(len(out), 'preguntas')

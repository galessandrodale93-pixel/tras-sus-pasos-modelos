#!/usr/bin/env bash
# Todo el ensayo de una vez: levanta la web con datos inventados, hace los recorridos y mira cada página. Si algo falla, termina con error.
# Uso: bash ensayo/corre.sh [carpeta para las capturas]    Para usarla a mano: node ensayo/sirve.mjs y abrir http://localhost:4400/ensayo
set -u; cd "$(dirname "$0")/.."; export NO_PROXY='*' ENSAYO=http://localhost:4400
node ensayo/sirve.mjs 4400 > /tmp/ensayo.log 2>&1 & P=$!; trap 'kill $P 2>/dev/null' EXIT
for i in $(seq 40); do sleep 1; curl -sf "$ENSAYO/ensayo" > /dev/null && break; done; curl -sf "$ENSAYO/ensayo" > /dev/null || { cat /tmp/ensayo.log; echo "El ensayo no levantó"; exit 1; }
node --test ensayo/recorridos.mjs > /tmp/recorridos.log 2>&1; a=$?; grep -E "^(not )?ok " /tmp/recorridos.log; [ $a = 0 ] || grep -A12 "^not ok" /tmp/recorridos.log
curl -sf "$ENSAYO/ensayo/cero" > /dev/null; python3 ensayo/mira.py "${1:--}"; b=$?
python3 ensayo/sesion.py; c=$?
[ $a = 0 ] && [ $b = 0 ] && [ $c = 0 ] && echo "Ensayo: todo bien" || { tail -5 /tmp/ensayo.log; echo "Ensayo: hay fallas"; exit 1; }

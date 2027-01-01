#!/bin/bash
# Abre la app armada en un iPhone de prueba (simulador) y saca capturas. iphone.sh <Everoom.app> <carpeta de salida>
set -u; APP="$1"; SAL="$2"; ID=org.habitatcfm.everoom; mkdir -p "$SAL"
DEV=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; L=[x for k,v in d.items() if 'iOS' in k for x in v]; print(next((x['udid'] for n in ('iPhone 16 Pro Max','iPhone 16 Plus','iPhone 16') for x in L if x['name']==n), L[0]['udid']))")
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b > /dev/null
xcrun simctl status_bar "$DEV" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
xcrun simctl install "$DEV" "$APP"
ver() { xcrun simctl terminate "$DEV" $ID 2>/dev/null; xcrun simctl launch "$DEV" $ID "${@:3}"; sleep "$2"; xcrun simctl io "$DEV" screenshot "$SAL/$1.png"; }
ver 01-primera-vez 25
ver 02-versiculo 15 -abrir 42.3.16
ver 03-guardada-inicio 14 -local 1
ver 04-guardada-versiculo 14 -local 1 -abrir 42.3.16
xcrun simctl openurl "$DEV" everoom://versiculo/18.23.1; sleep 6; xcrun simctl io "$DEV" screenshot "$SAL/05-desde-el-widget.png"
xcrun simctl spawn "$DEV" log show --last 4m --predicate 'process == "Everoom" AND messageType == fault' --style compact 2>/dev/null | tail -30 > "$SAL/avisos-del-sistema.txt"
xcrun simctl launch "$DEV" $ID > /dev/null && sleep 3 && xcrun simctl spawn "$DEV" launchctl list | grep -q everoom && echo "BIEN sigue abierta" > "$SAL/resultado.txt" || echo "MAL se cierra" > "$SAL/resultado.txt"

# Memoria compartida de los agentes de la web

Una sola para los tres. Se lee entera antes de cada ronda. Cada entrada: qué se probó, qué pasó y por qué. Nunca se pierde un «falló».

## Punto de partida (26/12/2026)

- Últimos 7 días, sin testers y sin la app de PC: Android, 29 partidas, mediana 26 cuadros y 13 debajo de 25. iPhone, 8 partidas, mediana 58 y ninguna debajo de 25. Windows, 2 partidas, 59.
- Los más lentos que se vieron: placas Mali-G57 y PowerVR GE8320, con 2 a 4 GB, en calidad «Auto · Bajo» (10 a 23 cuadros).
- La versión en línea desde el 25/12 a las 18:18 (`12a530ba`) ya trae dos mejoras de otra conversación: la gente se arma al acercarse (la memoria baja de 783 a 522 MB) y se quitó el mapa 2D viejo que seguía animándose detrás. No rehacerlas: primero medir si alcanzaron, comparando las partidas de antes y después de esa hora.

## Funcionó

## Falló

## Trampas de método

- La nube no tiene placa de video: sus cuadros por segundo no sirven para decidir.
- Comparar con y sin el cambio, una prueba detrás de la otra (aprendido en Unreal).
- Antes de culpar a lo nuevo, mirar si el jugador ya tenía la versión nueva: comparar la hora de la partida con la de la versión.

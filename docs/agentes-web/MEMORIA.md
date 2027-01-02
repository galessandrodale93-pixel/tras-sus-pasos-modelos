# Memoria compartida de los agentes de la web

Una sola para los tres. Se lee entera antes de cada ronda. Cada entrada: qué se probó, qué pasó y por qué. Nunca se pierde un «falló».

## Punto de partida (26/12/2026)

- Últimos 7 días, sin testers y sin la app de PC: Android, 29 partidas, mediana 26 cuadros y 13 debajo de 25. iPhone, 8 partidas, mediana 58 y ninguna debajo de 25. Windows, 2 partidas, 59.
- Los más lentos que se vieron: placas Mali-G57 y PowerVR GE8320, con 2 a 4 GB, en calidad «Auto · Bajo» (10 a 23 cuadros).
- La versión en línea desde el 25/12 a las 18:18 (`12a530ba`) ya trae dos mejoras de otra conversación: la gente se arma al acercarse (la memoria baja de 783 a 522 MB) y se quitó el mapa 2D viejo que seguía animándose detrás. No rehacerlas: primero medir si alcanzaron, comparando las partidas de antes y después de esa hora.

## Ronda 1 · 26/12/2026 (base 877783ab, en línea desde las 07:15 de ese día)

- **¿La versión del 25/12 a las 18:18 mejoró los celulares flojos?** Parece que sí y no está demostrado. Android después de esa hora: 7 partidas, mediana 33 cuadros, 3 debajo de 25 (Mali-G57 de 2 y 4 GB: 13, 20 y 23). La semana entera da 26 y la anterior 13,5. Por modelo es mixto: moto e20 de 11 a 20, SM-A245M de 43 a 56, moto g04s de 26 a 23. El aparato más lento (PowerVR GE8320, 2 GB, 10 cuadros) no volvió a jugar.
- Gasto por cuadro en Bajo liviano, Jordán Hero: 1,06 millones de triángulos y 415 dibujos. Gente con esqueleto 25 %, multitud 27 %, terreno 17 % (30 dibujos con el material caro), ramas secas 4 %.

## Ronda 2 · 27/12/2026 (base 1e1286fd, en línea desde las 22:28 del 26/12)

- **¿Mejoró Android desde el 25/12 a las 18:18? Sí en el conjunto; los más flojos siguen sin saberse.** Después de esa hora: 14 partidas, mediana 45 cuadros, 3 debajo de 25 (13, 20 y 23, todos Mali-G57 de 2 a 4 GB). Los 7 días: 36 partidas, mediana 37, 13 debajo de 25. Los 7 anteriores: 36, mediana 13, 26 debajo de 25. Desde el 26/12 a las 10:50: 7 partidas, mediana 50, ninguna debajo de 25, pero ninguna de un aparato de los más flojos.
- **Casi toda partida real pasa en el camino del inicio**, y ese lugar no se medía. Ya está en `medir.py` («Inicio»). Ahí el terreno con el material caro era lo más pesado: 35 % de los triángulos en Hero.
- Los cuatro cambios juntos, Inicio en celular flojo: Hero 342.741 → 264.451 triángulos (−23 %), Kids 353.889 → 278.579 (−21 %), con los mismos dibujos. Sin errores de consola. **Nada probado en un celular real.**

## Ronda 3 · 28/12/2026 (base da9bb788, en línea desde las 22:17 del 27/12)

- **Android 7 días: 42 partidas, mediana 35, 15 debajo de 25. Los 7 anteriores: 24, mediana 13,5, 18 debajo.** Desde el 25/12 a las 18:18: 20 partidas, mediana 44,5, 5 debajo (13, 20, 20, 21 y 23).
- Desde lo publicado el 27/12 a las 04:58: 6 partidas, mediana 43, 2 debajo de 25. Muy pocas. El moto g17 (Mali-G52 MC2, 4 GB) dio 20 y 30; el 14/12 el mismo modelo dio 10. El Redmi 12 (Mali-G52 MC2) dio 21. Kids en un Adreno 710: 56 a 59.
- Las lentas de ahora son primeras partidas de 1 a 1,5 minutos en el Inicio, con la mitad de las muestras lentas. La adaptación de calidad tarda unos 10 s (simulada), así que no lo explica sola. Sospecha sin demostrar: la carga con el jugador ya adentro.
- `fps` en `KhStats` es la mediana de las muestras, no el valor final.
- **Los tres aceptados por Control, publicados el 28/12 (ver «Publicado»):** túnica azul (`640f99db`), flecha del piso (`bd6ffc67`) y reintento del suelo pintado (`83f21a1b`). Pasaron las pruebas de código, `celular`, `guiakidscel`, `kids` y `kidscurso` (tarda 6 minutos: no ponerle un tope menor). **Nada probado en un celular real.**

## Ronda 4 · 29/12/2026 (base b6575cbc, en línea desde las 19:19 del 28/12)

- **Android 7 días: 49 partidas, mediana 40, 15 debajo de 25. Los 7 anteriores: 18, mediana 13, 13 debajo.** Desde el 25/12 a las 18:18: 27 partidas, mediana 53, 5 debajo (13, 20, 20, 21 y 23). iPhone 7 días: 7 partidas, mediana 58, ninguna debajo.
- **Desde lo publicado el 28/12 a las 08:20: 7 partidas, mediana 62, ninguna debajo de 25.** Muy pocas: 4 son del mismo modelo (SM-A165M, Mali-G57 MC2, 4 GB: 53 a 90). Un moto g06 (Mali-G52 MC2, 4 GB) dio 39 con un cierre anotado, sin causa. Los más flojos de antes (Mali-G57 de 2 GB, PowerVR GE8320) no volvieron a jugar.
- **Los tres aceptados por Control, publicados el 29/12 (ver «Publicado»):** Kids en el agua honda, cámara contra un muro (Hero y Kids) y pasar de Kids a Hero con un juego de entrada en marcha. Pasaron las 10 pruebas de código, `celular`, `kids`, `arranque`, `guiakidscel`, `jope` y `kidscurso`. **Nada probado en un celular real.**

## Ronda 5 · 30/12/2026 (base 78d9ee50, en línea desde las 06:53 del 29/12)

- **Android 7 días: 50 partidas, mediana 40, 15 debajo de 25. Los 7 anteriores: 12, mediana 12, 9 debajo.** Desde el 25/12 a las 18:18: 30, mediana 51, 5 debajo. Desde el 28/12 a las 08:20: 10, mediana 54,5, ninguna debajo. Desde lo publicado el 29/12: 3, mediana 41, ninguna debajo (moto g71 52, Elite T10 PRO con Mali-G57 41, moto g06 32). iPhone 7 días: 5, mediana 58. Los más flojos (Mali-G57 de 2 GB, PowerVR GE8320) siguen sin volver.
- **El problema visible ya no son solo los cuadros: 10 de las 12 partidas desde el 28/12 terminan en «Tu primer camino, 0 o 1 de 3».** Que sea por no saber moverse es una sospecha, no un dato.
- **Tres aceptados por Control, publicados el 30/12 (ver «Publicado»):** joystick que late y cartel corto para el jugador nuevo (`31126a18`), globo que espera al juego de entrada (`a8692427`) y emblema quieto en Bajo (`883c62d3`). La prueba rara quedó abierta y salió de la rama (`6ac20630`, ver «Abierto»). Pasaron las 10 pruebas de código, `inicio`, `iniciokids`, `celular`, `kids`, `guiakidscel`, `arranque` y `arranquevoz`. `kidscurso` no se corrió. **Nada probado en un celular real.**
- Tiempo de código en Hero flojo, de a pares: Inicio 23 → 33 ms, Jordán 63 → 57, Getsemaní 30 → 30. Se tomó como ruido, sin demostrarlo. Volver a mirarlo. Hero en computadora no terminó `medir.py`.

## Ronda 6 · 31/12/2026 (base 08c72670, en línea desde las 08:49 del 30/12)

- **Android 7 días: 50 partidas, mediana 40, 15 debajo de 25. Los 7 anteriores: 4, mediana 22,5, 2 debajo.** Desde el 25/12 a las 18:18: 30, mediana 51, 5 debajo. Desde el 28/12 a las 08:20: 10, mediana 54,5, ninguna debajo. iPhone 7 días: 5, mediana 58.
- **Desde lo publicado el 30/12, ninguna partida.** Hubo 5 visitas y ninguna pasó la primera pantalla. No se puede comparar «0 o 1 de 3» todavía. El juego con ese código abre y se juega en la nube; la página en línea no se pudo abrir desde acá.
- **Dato nuevo: `KhPasos` (embudo anónimo, desde el 23/12) dice dónde se va la gente.** Android, 217 visitas: 24 se fueron con la descarga completa y 20 con «mundo y flora» alcanzado, antes de poder jugar; 59 jugaron. De «mundo y flora» a poder jugar: mediana cerca de 42 s, y unos 34 desde que se entra solo (28/12). En la nube ese tramo es casi todo código del juego. **La carga pierde más gente que los cuadros.**
- **Tres aceptados por Control, publicados el 31/12 (ver «Publicado»):** casas descartadas (`60e7abc4`), ruido del relieve (`838963e0`) y «Seguí la luz» (`9c4a7e02`). La prueba rara volvió atrás (`b405aa41`). Pasaron las 10 pruebas de código, `inicio`, `iniciokids`, `celular`, `kids`, `arranque` y `guiakidscel`. `kidscurso` corrió con la prueba rara puesta y `arranquevoz` no terminó. **Nada probado en un celular real.**
- De «Jugar» al control, en la nube sin placa: Hero 21,4 → 18,7 s (dos parejas), Kids 21,4 → 19,7 (cinco). Kids no llegó a los 2 s pedidos: no se anuncia que entra más rápido. Esas corridas tenían la prueba rara puesta.
- Lo del 30/12 que Control no había juzgado (relato cortado y aviso de calidad) no se juzgó esta noche: sin partidas nuevas no había con qué.

## Ronda 7 · 02/01/2027 (base 015967cc, en línea desde las 17:20 del 01/01)

- **Android 7 días: 27 partidas, mediana 53, 2 debajo de 25. Los 7 anteriores: 28, mediana 26, 13 debajo.** Desde el 25/12 a las 18:18: 33, mediana 52, 5 debajo. Desde el 28/12: 13, mediana 56, ninguna debajo. Desde el 31/12 a las 05:47: 3 (moto g200 57, edge 60 pro 60, moto g32 con Adreno 610 y 4 GB 30, la mitad de las muestras lentas). iPhone 7 días: 3, mediana 59. Los más flojos (Mali-G57 de 2 GB, PowerVR GE8320) siguen sin volver.
- **De «mundo y flora» a jugar en Android: 18, 20 y 77 s** (antes, mediana 41 en 60). Tres visitas: no demuestra nada. De 14 visitas de Android, 8 se fueron en la primera pantalla y una en la carga.
- «Tu primer camino»: las 3 de Android terminan en 1 de 3; un iPhone llegó a terminarlo. Sin reportes ni errores.
- El 01/01 otra conversación publicó unas 60 correcciones y la pesca durante la carga. No rehacerlas.
- **Uno aceptado por Control: alturas guardadas de la tierra lejana (`f58176a0`), en la rama, sin publicar.** Tres quedaron afuera por la vara (ver «Falló»). No hubo prueba rara: la elegida dependía de un cambio que no pasó. Pasaron las 10 pruebas de código, `inicio`, `iniciokids`, `celular`, `kids`, `guiakidscel` y `arranque`. `kidscurso` no se corrió. **Nada probado en un celular real.**

## Publicado

- 26/12/2026, 10:50, con el sí de Gui: Getsemaní de noche y la tecla «(E)» (`3387086b` en `carga-viva`). Vuelta atrás: `877783ab`. En la próxima ronda, comparar las partidas de antes y después de esa hora.
- 27/12/2026, 04:58, con el sí de Gui: suelo más liviano, globo de pensamiento y manchas del Jordán (`329b3c9c` en `carga-viva`). Vuelta atrás: `1e1286fd`. En la próxima ronda, comparar las partidas de antes y después de esa hora, sobre todo Mali-G57 de 2 a 4 GB en el camino del inicio.
- 28/12/2026, 08:20, con el sí de Gui: túnica azul de Kids, flecha que sigue la pendiente y suelo pintado que se vuelve a pedir (`5df5eeeb` en `carga-viva`). Vuelta atrás: `da9bb788`. En la próxima ronda, comparar las partidas de antes y después de esa hora.
- 29/12/2026, 06:53, con el sí de Gui: Kids en el agua honda, cámara contra un muro y paso de Kids a Hero (`78d9ee50` en `carga-viva`). Vuelta atrás: `b6575cbc`. En la próxima ronda, comparar las partidas de antes y después de esa hora.
- 30/12/2026, 07:05, con el sí de Gui: jugador nuevo que no camina, globo en los juegos de Kids y emblema quieto en Bajo (`370d9e8b` en `carga-viva`). Vuelta atrás: `78d9ee50`. En la próxima ronda, comparar cuántas partidas pasan de «Tu primer camino, 0 o 1 de 3» (antes: 2 de 12).
- 30/12/2026, 08:49, con el sí de Gui: relato cortado por otra voz y aviso de calidad que tapaba la historia de Hero (`08c72670` en `carga-viva`). Vuelta atrás: `370d9e8b`. Control no los juzgó: mirarlos en la próxima ronda. Comparar las partidas de antes y después de esa hora.
- 31/12/2026, 05:47, con el sí de Gui: casas descartadas, ruido del relieve y «Seguí la luz» (`e2bc9768` en `carga-viva`). Vuelta atrás: `08c72670`. En la próxima ronda, comparar en `KhPasos` cuántas visitas de Android se van entre «mundo y flora» y poder jugar (antes: 20 de 79) y cuánto tarda ese tramo (antes: unos 34 s).
- Trampa al publicar: si otra conversación sube un cambio en el mismo minuto, los dos avisos se pisan y la versión no queda en «probadas» aunque todo diga que pasó. Mirar la lista y, si falta, repetir solo el paso «avisar». Nunca escribir la lista a mano.

## Abierto

- **Suelo pintado fuera del hilo del juego (`6ac20630`, segundo intento `644a1cd3`, revertido).** Gasta 98 % menos (Hero 523 y 575 → 5 y 6 ms, Kids 409 y 438 → 8 y 1) y, cerrando la imagen al soltar la franja, no queda ninguna suelta en 20 franjas (`pintado_vivas.py`). **Volvió atrás por la imagen:** en celulares flojos el camino y el pasto quedan borrosos. Hoy esas franjas se ven a 2048: el achique a 512 nunca las alcanza, porque busca la textura en el material y está en `userData`. «Diferencia 0» comparaba 512 contra 512, no contra lo que se ve. **Para retomarla:** el mismo cambio sin achicar, 50 % menos y foto igual a la base.
- **Primera candidata: multitud horneada (`parches/2027-01-02-multitud.patch`).** Está hecha y el mundo queda idéntico (`huella.py`, 0 diferencias en Hero y Kids). Baja de 1.185 a 700 ms: 40 % menos. Quedó afuera por 15 a 19 ms, porque la vara pedía 500. Control tiene que poner la vara de nuevo antes de volver a medir, y falta comparar cerca a la gente de Belén y Jerusalén.
- **Getsemaní en Kids, casi negro: lo mejor que se vio es subir 2,5 veces el mínimo de luz de luna (`nq` en `pintTint`), solo en Kids.** Pasto de 13 a 33, azulado, los pastores casi iguales (59,5 a 60,7) y la loma sigue de noche. No pasa «sin aplanar» (desvío 16,8 a 11), pero ese desvío venía del negro contra las piedras: hace falta otra medida. Foto `2027-01-02-getsemani-kids-luna.jpg`. Falta mirar de cerca el ángel y las antorchas.
- **Tierra lejana, lo que falta:** los tramos siguen siendo de 90 a 135 ms en la nube y de 350 a 625 con el procesador 4 veces más lento. Cortarlos por tiempo ya está escrito (`parches/2027-01-02-tierra-lejana-por-tiempo.patch`, peor tramo 30 a 44 ms, malla idéntica), pero el horizonte tarda 3 a 5 s más. Idea: empezarlo detrás de la pantalla de carga. Trampa: `lejana.py` frena el procesador recién después de entrar, así que ese resultado saldría favorecido.
- **La calidad se decide también mientras la pesca tapa el mundo:** `loop` llama a `qFrame` aunque siga `v3lb`, y esas muestras entran en `KhStats`. Visto en el código, sin medir: `__fxKeep=1` lo apaga en los guiones. Hace falta un guion propio, con `__noLobby` sacado.
- Con el mundo ya listo, la pesca hace esperar hasta 11 s al jugador nuevo y 4 al que vuelve (topes del código, sin medir). Es obra del 01/01 pedida por Gui: pregunta para él.
- Agua casi blanca en Medio: 61 % de píxeles casi blancos en Galilea Kids. Candidata: pasar a luz lineal los colores de `waterEnv`.
- En Hero, desde que termina el primer camino, «¡Feliz Navidad! Abrí la ventana» va antes que la historia. En Kids va después.
- Hero: de un salto de Getsemaní a la tumba o al Gólgota queda la noche puesta. `dayTick` no vuelve a pintar si el número de la noche no cambió. Visto con el teletransporte de las pruebas; falta ver si pasa viajando en el juego.
- En Hero, dos carteles iguales arriba («Nazaret · 64 m» y «64 pasos») tapan buena parte de la luz. Esconder la brújula solo si marca el mismo lugar que la flecha.
- La luz del destino ahora se nota también detrás de los personajes en la historia de entrada de Hero. Ver si conviene bajarla ahí.

## Funcionó

- **La tierra lejana calculaba unas 3 veces las mismas alturas.** Cada punto mira 5, 81 o 169 lugares y los vecinos miran los mismos. Ahora se guardan en 25 filas que se pisan al avanzar. Malla idéntica (`lejana.py`, huella de posición, normal, color, mezcla e índices, Hero y Kids). Trabajo total 61 a 66 % menor; la peor traba recién entrado, Hero 371-376 → 127-136 ms y Kids 273 → 83-91 (con el procesador 4 veces más lento, 1.609-1.670 → 472-625 y 1.206-1.233 → 352-354); el horizonte aparece en la mitad del tiempo. De paso, un armado viejo ya no se mete en el mundo nuevo al pasar de Kids a Hero. **Son tirones más cortos, no resueltos.**
- **La carga armaba 4.254 casas para dejar 172** (Kids 4.051 para 164): construía cada casa entera antes de saber si entraba. Ahora anota las piezas y arma solo las que quedan: 1,7 a 2 s menos en la nube. Mundo idéntico (`huella.py`, 0 diferencias en unos 9.000 objetos, choques y adornos).
- **El relieve recalculaba siempre las mismas esquinas del ruido.** Tabla fija de 48 KB y no calcular lo que se multiplica por cero: 1,05 a 1,25 s menos de cuentas en la nube. 0 valores distintos en 4 millones y huella 0.
- **«Seguí la luz» y la luz más fuerte era otra.** El haz de Nazaret medía 1 px y a 11 m brillaba el pedernal; también un faro de curso y el haz navideño de la estrella de Belén. Hasta terminar la primera parada solo se ve la del destino, más ancha cuanto más lejos. Contra el rival más fuerte: Hero 0,02 → 3,13 veces, Kids 0,57 → 9,82. `luz.py`. El pedernal vuelve al terminar esa parada, no el primer camino entero: quien queda en «2 de 3» tiene que poder prender fuego. Se juzga con los jugadores.
- **Relato cortado por otra voz: el cartel quedaba pegado y la música baja.** Se mira si la frase que suena sigue siendo la del relato, sin tocar el motor de voces ni las grabaciones. Antes: ni el cartel ni la música se soltaban en 14 s, y abrir una ventana callaba la voz nueva. Ahora: música a los 0,1 s, cartel a los 7 s (lo que lleva leerlo), la voz nueva sigue. Dos relatos seguidos: queda el segundo. Hero y Kids. `relato.py` (audio simulado).
- **El aviso de calidad baja tapaba la historia de entrada de Hero.** Se retira cuando empieza una escena y vuelve a salir después. Encima de la escena: 51 de 51 muestras → 1 de 54. Kids igual. `aviso.py`.

- **Al jugador nuevo nadie le decía cómo moverse hasta los 60 s quieto,** y cada toque de la pantalla volvía la cuenta a cero. Ahora, a los 6 s de tener el control sin caminar, late el joystick y sale «Mové el joystick para caminar» (en computadora, las flechas). Hero y Kids: 0 px pisados, se va al primer paso y no vuelve en 60 s. Espera a que se vaya la pista «Tu misión» y se pausa en la historia de entrada de Hero. **Vara original (cartel entre 6 y 8 s) no cumplida: 7,5 y 8,8 s; Control la corrigió por contradictoria** (pedía a la vez esperar a la pista, que dura 9 s). `mueve.py`. Se juzga con los jugadores: cuántos pasan de «0 o 1 de 3».
- **El globo de pensamiento salía en los juegos de entrada de Kids,** tapado por su cartel y con su voz. Durante el juego nadie cuenta como quieto: 0 globos, 0 ayudas y 0 frases en 40 s en los 5 juegos (antes, en los 5), y vuelve a los 28 a 30 s de terminar. Hero igual. `quieto.py`.
- **El emblema del nivel se repintaba en cada cuadro, siempre.** En Bajo sus tres animaciones paran (3 → 0) y se saca el brillo, que quieto quedaba como mancha. En Medio siguen las 3. No se sabe cuántos cuadros gana: ocurre fuera de lo que mide la nube. `EMBLEMA=1 quieto.py`.
- **Kids desaparecía en el agua honda.** El cuerpo se hundía 1,3 m y el personaje mide cerca de 1,3. Ahora camina y flota hundido 1,05 por su altura (comparada con Hero) y nada 12 cm bajo el agua. Cabeza sobre el agua, mínimo: −0,45 → 0,11 m, con las tres alturas (6, 9 y 11 años). Hero idéntico. No se escaló el límite del fondo: en el Jordán (1,27 m) empezaría a nadar en el bautismo. `agua.py`.
- **Contra un muro el personaje quedaba fuera de la pantalla (Hero y Kids).** La cámara se acercaba y seguía mirando lejos. Ahora baja la mira hasta el personaje: en Belén, de 22 a 48 de 48 casos a la vista (en el Inicio ya se veía siempre). Tres intentos: acercar el punto de mira cabeceaba; con freno, también movía el rumbo; quedó bajar solo la mira, 36° por segundo como mucho, sin tocar las escenas. Con la cámara libre, idéntica. Contra el muro se ve casi todo suelo: se puede mejorar bajando también la cámara. `camara.py`.
- **De Kids a Hero en la misma pestaña con un juego de entrada en marcha, Hero quedaba trabado:** las paradas no abrían y el cartel del juego seguía arriba. El juego se suelta al cambiar de mundo: 0 de 5 → 5 de 5, y al volver a Kids arranca. `cambio.py` (la sala se simula).
- **Kids sin cuenta parecía sin ropa.** La túnica naranja, que el juego aclara, tenía el tono de la piel. Pasó a azul, y la foto de la entrada se rehízo con el mismo rostro y encuadre. Azul menos rojo en la falda: Belén −104 → 28, Gólgota −152 → 6. De noche se ve gris lavanda. Para rehacer la foto alcanza con `avatarPreview` y una cámara de 320 px.
- **Flecha del piso enterrada en las subidas (guía principal de Kids desde el 27/12).** Ahora sigue la pendiente de frente y de costado y se levanta lo justo. `flecha.py`: 32 de 32 casos bien en Inicio, Belén, Getsemaní y Gólgota, en los dos modos. Inclinarla solo de frente no alcanzó: en laderas de costado un ala flotaba 75 cm. Queda la orilla del Jordán, donde roza la barranca (Kids 2 de 8, Hero 3 de 8; antes en Kids 8 de 8).
- **Una falla de red dejaba el piso caro toda la partida.** La lista del suelo pintado y las parcelas de afuera se vuelven a pedir a los 3, 9, 27 y 60 s, y sin conexión esperan. `cortes.py`: con dos cortes quedan 4 franjas y 6 parcelas, igual que sin cortes; antes, 0. Son fallas poco frecuentes: el guardado de archivos ya prueba varios servidores.
- **Getsemaní negro en celular (Hero y Kids).** El suelo pintado trae la sombra de mediodía de los olivos y de noche quedaba en cero. Primer intento, aclarar solo la imagen: no alcanzó (72 % seguía negro), porque el tinte de la noche también es muy bajo. Segundo, un mínimo de luz de luna en el resultado, solo de noche: el piso pasa de 1 a 11-15 (de 255) sin tocar la tumba ni el Gólgota.
- **«(E)» en los botones del celular (Hero y Kids).** Se quitó con pantalla táctil; en la computadora sigue. De paso, en inglés y portugués algunos de esos botones ya se traducen.
- **Tierra lejana en bloques.** Era una sola pieza de 45.792 triángulos dibujada entera siempre. En bloques de 384 m que comparten puntos y normales quedan unos 3.500. Imagen idéntica en 12 rumbos, también desde la cumbre. Cuesta 5 a 10 dibujos más (unos 15 en el Jordán, 38 en la cumbre). Necesita `monte: 1`, o el ahorro la borra desde la cumbre.
- **Prueba rara: recortar las franjas del suelo por su caja**, no solo por la esfera: 25.000 triángulos menos mirando al camino en el Inicio y 34.000 a 30 m. Imagen idéntica, también en el primer cuadro después de un salto de cámara.
- **Manchas negras del Jordán.** Era la sombra redonda, dibujada a la altura de los pies, abajo del agua. Ahora se achica al entrar y desaparece. Celular flojo: cumple en los dos modos (Hero 98,8 %; la primera corrida dio 93,4 %). **Control la deja abierta en computadora:** ahí la vara (95 %) no se alcanzó, porque el recuadro toma agua oscura que sigue igual con la sombra apagada. Falta medir con otro recuadro y filmar la entrada al agua.
- **Globo de pensamiento tapado o fuera de pantalla.** `offsetParent` da siempre null en un elemento fijo: la brújula y «Tu próximo paso» nunca contaban. Usar `topVis`. Primero se acomodan los carteles y después se ubica el globo; si no entra, se esconde.

## Falló

- **Tierra lejana cortada por tiempo.** El tirón desaparece (30 a 44 ms), pero con el procesador 4 veces más lento el horizonte tarda más: Hero 15 → 19,5-38 s, Kids 11 → 13,6-29, según el tramo sea de 8, 28 o 36 ms. La vara permitía 2 s más.
- **Multitud, multiplicar cada hueso una sola vez.** Solo eso gana 95 ms de 1.190, no los 500 a 800 estimados: el tiempo se iba en leer los puntos de a uno y en las normales. El segundo intento, con números sueltos, ganó 480 (ver «Abierto»).
- **Kids, noche más clara con la luz general (`f3b58732`, revertido).** Getsemaní cumplía los números (13 → 34), pero los pastores de Belén quedaban como un día nublado (84 → 132) y la loma de atrás, verde de día bajo cielo negro. La luz general toca todo; hay que tocar solo el suelo pintado.
- **Prueba rara: primer minuto en calma (franjas de plantas lejanas de a una por segundo en aparatos flojos).** El pico baja 2 % en Hero y 9 % en Kids; se pedía 40 %. El pico lo dan las franjas cercanas, que no pueden esperar, y la franja vacía cerca duró más. Una pareja por modo, sin guardar en la rama.
- **El cartel de ayuda pisa el botón de comer (Hero) y el álbum (Kids).** Sumar esos botones a los obstáculos los libera, pero la ayuda sube 22 px y en Kids, con el cartel de la estación y un relato abiertos, el relato queda encimado con «Tu próximo paso». Volvió atrás. Para volver a probar: acomodar los tres carteles juntos y medir cartel contra cartel, no solo contra botones; los botones sueltos son `.v3surv .sv-btn`, `.v3kalb` y `.v3kbld`.
- **Prueba rara: mirar a los cuatro lados detrás de la sala, antes de jugar**, para que el primer giro no prepare cosas nuevas. Se pedía 50 % menos y no llegó: programas 7 y 7 → 5 y 5 en Hero, 10 y 8 → 9 y 6 en Kids; texturas 22 y 34 → 24 y 29, y 23 y 22 → 17 y 17. Casi todo lo nuevo llega por descarga después de entrar, no por girar. Nunca se guardó en la rama.
- **Prueba rara: gente hasta 30 m en vez de 40 en los más ahogados (ahorro 2 y 3).** Hero baja 5,6 % de los dibujos y Kids 3,1 %; la vara pedía 5 % en los dos.

## Pendientes, con causa vista en el código

- Franjas a más de 190 m con un cuarto de los triángulos: quedaría cerca de 20.000 menos en el Inicio. Cambia la imagen: antes hay que medir el error de altura máximo con el cañón y la cantera, y mirar el salto a 174 y 191 m.
- **Los cierres por memoria se cuentan mal.** Dos partes del juego usan la misma marca `tsp:vivo` (una guarda la hora y la otra un código): `corteAntes` sale `true` en 73 de 80 partidas y no sirve, y un cierre real casi no se detecta. Al separarlas se activa un castigo dormido (calidad Bajo por varias partidas) y dos pestañas abiertas pueden contar como cierre: resolver eso antes. Va junto con anotar versión, ahorro y resolución al final de `corteUlt`, el único campo libre que el servidor guarda.
- La pista del botón dorado dice «caminás solo hasta la próxima parada» y hoy el botón solo marca el camino. Cambiar el texto la deja sin voz: decide Gui.
- La ayuda larga del joystick a los 60 s pisa el álbum y el botón de comer.
- Kids, jugador nuevo: el arranque prepara cosas de juegos que todavía no va a jugar (`arrCalienta` corre antes de mirar si terminó el primer camino). Ganancia sin medir; no tocar `ARR.need`. `ARR.pre` no tiene que quedar marcado, o al volver a entrar no prepara nada.
- Agua del lago casi blanca en calidad Medio (reflejo del cielo). Causa probable: `waterEnv` escribe colores de pantalla sin pasarlos a luz lineal. Falta probarlo.
- Hero flotando quieto asoma solo la cabeza (7 a 15 cm).
- Kids: con la flecha puesta no se ve «Tu próximo paso», y ahí viven el Adviento y el desafío del día. Idea: que tocar el cartel de la flecha abra la lista, sin que la ✕ también la abra.
- Las bandas de plantas que vienen vacías por una falla de red no se rearman (`phBuild` marca la banda antes de bajar), y los animales se piden una sola vez. Reintentar por especie y no hacer aparecer una roca encima del jugador.
- El suelo pintado no está en la descarga de la sala: la primera vez llega jugando. Sumar solo las franjas del modo elegido serían unos 0,6 MB. Medir antes si ayuda en el primer minuto.
- Anotar en la estadística el ahorro, la resolución y la versión: hoy no se sabe si un aparato lento llegó al ahorro máximo.
- Kids de noche: nubes casi blancas sobre cielo oscuro en Getsemaní.
- La ayuda ocupa casi todo el ancho y tapa al personaje. Es lo que más molesta a un jugador nuevo: en el Inicio tapa comer y construir unos 9 segundos.
- La sombra redonda pide cuatro alturas por persona en cada cuadro. En el Inicio casi no hay gente: prioridad baja.
- Las estadísticas no guardan qué versión tenía el jugador: por eso el antes y después se calcula por la hora.

## Trampas de método

- Esperar con `grep` sobre un guion largo no muestra nada hasta que termina: dejarlo en segundo plano con su registro. Así se perdieron 10 minutos dos veces.
- Una ganancia estimada mirando una sola función no sirve de vara: primero mirar el perfil (`carga.py` deja el `.cpuprofile`) y ver qué parte se puede sacar.
- Hero flojo en Jerusalén varía solo de 755 mil a 1,04 millones de triángulos, y en Getsemaní, de 478 a 629 mil.
- Al comparar una imagen «sin pérdida», la referencia es lo que el jugador ve hoy, no lo que el código dice que hace. Mirar siempre la foto.
- `carga.py` con `SIN_PLACA=1` varía hasta 3 s entre corridas iguales: dos parejas no alcanzan para el total; para una función sola sí.
- `huella.py`: si dos corridas de la base no coinciden, una descarga llegó antes. Repetir hasta tener dos iguales.
- `luz.py` con la máquina cargada puede sacar la foto en medio de la historia de Hero: mirar la foto antes de creer el número.
- El tercer navegador a la vez volvió a dejar la máquina sin memoria.
- `medir.py` marca el primer camino como terminado: ninguna de sus fotos muestra lo que ve un jugador nuevo. Para eso, `mueve.py`.
- En Hero nuevo, a los 3 s de «Seguí la luz» se abre sola la historia de entrada: una prueba tiene que elegir opciones y saltearla, o espera para siempre.
- `iniciokids` dio una vez una distancia absurda del regalo (7,5 millones de metros) y al repetir pasó. **Causa demostrada:** la prueba reiniciaba el regalo y no su reloj; si ya venía volando, daba distancias absurdas también en la versión en línea. Corregida en `tools/e2e`.
- `guiakidscel` falla uno o dos pasos (la ✕ y el emblema de la lectura) si corre después de `arranque` en la misma pestaña, también en la versión en línea. Sola pasa. Correrla sola.
- Para probar voces en la nube hay que tocar la pantalla una vez, simular el audio y no dejar que cargue la grabación falsa (ver `relato.py`).
- Con el procesador simulado 4 veces más lento, entrar al juego tarda más de 5 minutos: frenar recién después de entrar (ver `pintado.py`).
- No editar los archivos del juego mientras corre una prueba: usar una copia (`git worktree`) y `REPO_JUEGO`.
- `tools/e2e/node_modules` es un enlace a `/home/claude/wvivo/tools/e2e`. Si esa carpeta no existe, el juego no arranca y `medir.py` espera sin decir nada: `npm i three@0.160.0` ahí.
- Al llamar los cuadros a mano, el juego suma los suyos en el medio y cada tanto el paso es doble. Para medir movimiento, reloj propio de 33 ms y `requestAnimationFrame` anulado (ver `camara.py`): la corrida se repite exacta.
- Los juegos de entrada de Kids corren durante `medir.py`: en Inicio salen en la foto y en otros lugares aparece «¡Otro juego!» con distancias enormes, por el teletransporte.
- En Belén, Hero bajó de 447 a 217 dibujos porque la cámara mira al suelo en ese punto. No es un ahorro.
- La prueba «celular» de `tools/e2e` dio una vez «renderer de null» al preparar las texturas (línea que no se tocó). Repetida pasó, con los cambios y con la versión en línea. Aparece con la máquina cargada; si vuelve, mirar si el mundo se cerró mientras cargaba.

- **Los triángulos y dibujos de «Inicio» no sirven solos para decidir.** Con el mismo código dieron 287 a 355 mil (Hero flojo) y 256 a 297 dibujos (Kids bueno). Es el primer lugar y las plantas se arman según el tiempo. Siempre repetir de a pares, base y cambio, uno detrás del otro. El −23 % de la ronda 2 en Inicio tiene ese margen; el ahorro medido con `giro.py` sí vale.
- `medir.py` fuerza el cartel «Desafío de hoy»: verlo en una foto no prueba que salga en el juego.
- Para un cambio «sin pérdida», `giro.py` compara con y sin el cambio en la misma sesión congelada. Hay que calentar 20 cuadros: la gente de lejos se simplifica de a poco y daba 60 píxeles distintos que no eran del cambio.
- `inst:/` en el desglose son sobre todo matas y pasto de relleno, porque en la nube faltan los paquetes comprados. No optimizarlo con esos números.
- El contenedor se detiene cuando no hay un comando en curso: las mediciones largas avanzan solo mientras se espera.

- `medir.py`: entrar una sola vez. El «entrar» de las pruebas llama dos veces al mundo, y si todavía se armaba salen errores y faltan texturas que en el juego real no pasan.
- En la nube, 15 s reales son menos de 1 s de juego: hay que adelantar el reloj, o el piso y las plantas no llegan a cargar.
- Los modelos comprados (olivos, palmeras, pasto) no están en el repositorio: su falta en las fotos no es un defecto, y el gasto real es mayor que el medido.
- Como mucho dos navegadores a la vez: con tres, la máquina se queda sin memoria y las pruebas fallan sin motivo.
- La base cambia sola entre corridas en el Jordán (1,06 a 1,47 millones de triángulos). Repetir antes de culpar a un cambio, y siempre con el mismo guion de los dos lados.

- La nube no tiene placa de video: sus cuadros por segundo no sirven para decidir.
- Comparar con y sin el cambio, una prueba detrás de la otra (aprendido en Unreal).
- Antes de culpar a lo nuevo, mirar si el jugador ya tenía la versión nueva: comparar la hora de la partida con la de la versión.

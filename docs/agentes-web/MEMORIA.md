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

## Publicado

- 26/12/2026, 10:50, con el sí de Gui: Getsemaní de noche y la tecla «(E)» (`3387086b` en `carga-viva`). Vuelta atrás: `877783ab`. En la próxima ronda, comparar las partidas de antes y después de esa hora.
- 27/12/2026, 04:58, con el sí de Gui: suelo más liviano, globo de pensamiento y manchas del Jordán (`329b3c9c` en `carga-viva`). Vuelta atrás: `1e1286fd`. En la próxima ronda, comparar las partidas de antes y después de esa hora, sobre todo Mali-G57 de 2 a 4 GB en el camino del inicio.
- Trampa al publicar: si otra conversación sube un cambio en el mismo minuto, los dos avisos se pisan y la versión no queda en «probadas» aunque todo diga que pasó. Mirar la lista y, si falta, repetir solo el paso «avisar». Nunca escribir la lista a mano.

## Funcionó

- **Getsemaní negro en celular (Hero y Kids).** El suelo pintado trae la sombra de mediodía de los olivos y de noche quedaba en cero. Primer intento, aclarar solo la imagen: no alcanzó (72 % seguía negro), porque el tinte de la noche también es muy bajo. Segundo, un mínimo de luz de luna en el resultado, solo de noche: el piso pasa de 1 a 11-15 (de 255) sin tocar la tumba ni el Gólgota.
- **«(E)» en los botones del celular (Hero y Kids).** Se quitó con pantalla táctil; en la computadora sigue. De paso, en inglés y portugués algunos de esos botones ya se traducen.
- **Tierra lejana en bloques.** Era una sola pieza de 45.792 triángulos dibujada entera siempre. En bloques de 384 m que comparten puntos y normales quedan unos 3.500. Imagen idéntica en 12 rumbos, también desde la cumbre. Cuesta 5 a 10 dibujos más (unos 15 en el Jordán, 38 en la cumbre). Necesita `monte: 1`, o el ahorro la borra desde la cumbre.
- **Prueba rara: recortar las franjas del suelo por su caja**, no solo por la esfera: 25.000 triángulos menos mirando al camino en el Inicio y 34.000 a 30 m. Imagen idéntica, también en el primer cuadro después de un salto de cámara.
- **Manchas negras del Jordán.** Era la sombra redonda, dibujada a la altura de los pies, abajo del agua. Ahora se achica al entrar y desaparece. Celular flojo: cumple en los dos modos (Hero 98,8 %; la primera corrida dio 93,4 %). **Control la deja abierta en computadora:** ahí la vara (95 %) no se alcanzó, porque el recuadro toma agua oscura que sigue igual con la sombra apagada. Falta medir con otro recuadro y filmar la entrada al agua.
- **Globo de pensamiento tapado o fuera de pantalla.** `offsetParent` da siempre null en un elemento fijo: la brújula y «Tu próximo paso» nunca contaban. Usar `topVis`. Primero se acomodan los carteles y después se ubica el globo; si no entra, se esconde.

## Falló

- **El cartel de ayuda pisa el botón de comer (Hero) y el álbum (Kids).** Sumar esos botones a los obstáculos los libera, pero la ayuda sube 22 px y en Kids, con el cartel de la estación y un relato abiertos, el relato queda encimado con «Tu próximo paso». Volvió atrás. Para volver a probar: acomodar los tres carteles juntos y medir cartel contra cartel, no solo contra botones; los botones sueltos son `.v3surv .sv-btn`, `.v3kalb` y `.v3kbld`.
- **Prueba rara: gente hasta 30 m en vez de 40 en los más ahogados (ahorro 2 y 3).** Hero baja 5,6 % de los dibujos y Kids 3,1 %; la vara pedía 5 % en los dos.

## Pendientes, con causa vista en el código

- Franjas a más de 190 m con un cuarto de los triángulos: quedaría cerca de 20.000 menos en el Inicio. Cambia la imagen: antes hay que medir el error de altura máximo con el cañón y la cantera, y mirar el salto a 174 y 191 m.
- **Primera candidata de la próxima ronda.** Fallas de red que duran toda la partida: si `franjas.json` falla una vez, no se vuelve a pedir y el piso queda con el material caro. Lo mismo con las parcelas, los cargadores y las plantas. Pide una prueba con cortes simulados.
- La ayuda ocupa casi todo el ancho y tapa al personaje. Es lo que más molesta a un jugador nuevo: en el Inicio tapa comer y construir unos 9 segundos.
- La sombra redonda pide cuatro alturas por persona en cada cuadro; se podría guardar la pendiente un rato. Sin medir.
- Las estadísticas no guardan qué versión tenía el jugador: por eso el antes y después se calcula por la hora.

## Trampas de método

- La prueba «celular» de `tools/e2e` dio una vez «renderer de null» al preparar las texturas (línea que no se tocó). Repetida pasó, con los cambios y con la versión en línea. Aparece con la máquina cargada; si vuelve, mirar si el mundo se cerró mientras cargaba.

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

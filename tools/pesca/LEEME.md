# Dibujos de la pesca (portada y carga)
`app/pesca/escena.js` dibuja en 2D con las figuras de `app/pesca/dib/`. Esas figuras se sacan de la escena en 3D original, que está acá (`escena.js`, `hero.glb`, `kids.glb`, `cielo.jpg`) y que el juego ya no usa.
Necesita node con `gl`, `three@0.160.0`, `sharp`, `pngjs` y `@napi-rs/canvas`, y `xvfb-run`. Las rutas del principio de `monta.mjs` y `foto.mjs` hay que ajustarlas.
- `RAMA=kids S=140 node sprites.mjs salida/` y `RAMA=hero S=125 node sprites.mjs salida/`: personajes, barca, peces y red. `SIN_GENTE=1 node red-hero.mjs salida/`: la red de Hero.
- `node fondos.mjs salida/`: cielo, lago, agua de abajo y dónde queda la mano en cada cuadro.
- `node foto.mjs`: la foto quieta (`foto-alta.jpg`, `foto-ancha.jpg`). La web usa copias: `habitat-juego/src/lago-*.jpg`.
- Las medidas de cada hoja quedan en `app/pesca/dib.js`.

# The Imitation War Game

Juego de estrategia geopolítica simultáneo para una televisión y varios móviles. De 2 a 6 países; los que no tienen jugador se juegan solos.

- **Televisión**: `index.html`. Guarda la partida, resuelve las rondas y manda a cada móvil solo lo que ese jugador puede ver.
- **Móvil**: `movil.html`. Se entra con el QR o con el código de 4 letras.
- **Un solo móvil**: `movil.html` lleva dentro `index.html?movil=1`, en un marco, y se hablan sin red (`RedLocal` en `net/red.js`). La partida se guarda aparte de la de la televisión.
- **Modo Reposado**: `reposado.html`, un jugador en un móvil o en un ordenador (desde 900 px de ancho, el mapa y el panel se ven a la vez). Reglas propias y más cortas en `src/reposo.js` (objetivo único, oro, 2 acciones, satélites y silos) y pantallas en `src/reposado.js`. No usa `motor.js` ni la red.
- La conexión es directa entre aparatos (PeerJS); hace falta internet para encontrarse. No hay cuentas ni servidor propio.

## Código

- `src/mapa.js` crea el mundo, `src/motor.js` contiene todas las reglas y los países automáticos, `src/dibujo.js` pinta el atlas.
- `src/insignias.js` son las banderas y los dibujos de las tropas; `src/consejos.js`, los consejos y las cuentas del móvil; `src/sonido.js`, los sonidos.
- `src/tele.js` y `src/movil.js` son las dos pantallas; `src/llegada.js`, la escena final.
- `app.js`, `movil.js`, `peerjs.js` y `llegada/llegada.js` se generan con `npm run construir`, traducidos para navegadores desde Chrome 61. No se editan.
- `npm test` pasa las pruebas del motor. Con `?peer=máquina:puerto` se usa otro servidor de conexión y con `?rapido=8` el reloj va más deprisa.

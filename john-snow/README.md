# John Snow

Juego de mesa cooperativo sobre el brote de cólera del Soho de Londres en 1854. JavaScript sin dependencias ni compilación.

- `engine/`: reglas, sin pantallas. `partida.js` recibe una partida y una jugada y devuelve la partida siguiente. La pantalla solo usa `vista()`, que no lleva secretos. Los números ajustables están en `reglas.js`. `epidemia.js` lleva los contagios por calles y se puede probar por separado.
- `data/`: plano (ver `LICENCIA.md`) y preguntas.
- `ui/`: tablero, fichas, pantallas, escenas de las acciones (`estampas.js`), corcho de pistas (`corcho.js`), bombas de colección (`bombas.js`) y sonido generado al momento (`sonido.js`).
- `herramientas/`: `simular.js` juega partidas automáticas para comprobar el equilibrio; `construir_mapa.py` genera el plano.

`npm test` pasa las pruebas. `node herramientas/simular.js 300` tarda unos dos minutos.

## Preguntas

Cada una lleva categoría, nivel (`nino` o `adulto`), dificultad (1 normal, 2 para las pruebas de las bombas de colección), cuatro respuestas, la posición de la correcta, explicación, fuente y estado. Solo salen las que están en estado `revisada`. Una partida usa un solo nivel o el modo familiar, en el que el equipo elige Niño o Adulto antes de cada pregunta. Para retirar una, cambia su estado a `retirada`.

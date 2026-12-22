# John Snow

Juego de mesa cooperativo sobre el brote de cólera del Soho de Londres en 1854. JavaScript sin dependencias ni compilación.

- `engine/`: reglas, sin pantallas. `partida.js` recibe una partida y una jugada y devuelve la partida siguiente. La pantalla solo usa `vista()`, que no lleva secretos. Los números ajustables están en `reglas.js`. `epidemia.js` lleva los contagios por calles y se puede probar por separado.
- `data/`: plano (ver `LICENCIA.md`) y preguntas.
- `ui/`: tablero, fichas, pantallas, escenas de las acciones (`estampas.js`), corcho de pistas (`corcho.js`), bombas de colección (`bombas.js`) y sonido generado al momento (`sonido.js`).
- `net/`: la sala de móviles. `sala.js` es solo lógica (portavoz, votos, qué puede pedir cada móvil) y se prueba sin red. `red.js` es la conexión, con PeerJS. `peerjs.min.js` (PeerJS 1.5.4) y `qrcode.js` (qrcode-generator 2.0.4) son bibliotecas de terceros con licencia MIT.
- `herramientas/`: `simular.js` juega partidas automáticas para comprobar el equilibrio; `construir_mapa.py` genera el plano.

`npm test` pasa las pruebas. `node herramientas/simular.js 300` tarda unos dos minutos.

## Jugar con móviles

La tele abre `index.html` y pulsa «Jugar con móviles»; los móviles escanean el QR, que lleva a `movil.html?sala=CÓDIGO`. La partida vive solo en la tele. Los móviles reciben la vista pública y envían votos, y la tele comprueba cada uno con las reglas.

- Categoría, nivel, respuesta y acciones se votan. Se cierra cuando votan todos los conectados, cuando se acaba el tiempo o cuando lo decide el portavoz, que cambia cada día. Gana la mayoría y el portavoz desempata.
- Con un solo móvil, su voto se aplica al momento: hace de mando.
- Si un móvil se corta, no se le espera y vuelve solo a su sitio. Si se recarga la tele, la sala sigue con el mismo código durante 12 horas.
- Hace falta internet, porque los dispositivos se encuentran con el servicio público de PeerJS. Sin él se puede jugar desde la tele.

Para probar sin ese servicio: `npx peerjs --port 9000 --path /` y abrir `index.html?peer=localhost:9000`.

## Preguntas

Cada una lleva categoría, nivel (`nino` o `adulto`), dificultad (1 normal, 2 para las pruebas de las bombas de colección), cuatro respuestas, la posición de la correcta, explicación, fuente y estado. Solo salen las que están en estado `revisada`. Una partida usa un solo nivel o el modo familiar, en el que el equipo elige Niño o Adulto antes de cada pregunta. Para retirar una, cambia su estado a `retirada`.

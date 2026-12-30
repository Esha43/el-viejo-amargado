# John Snow

Juego de mesa cooperativo sobre el brote de cólera del Soho de Londres en 1854. JavaScript sin dependencias ni compilación.

- `engine/`: reglas, sin pantallas. `partida.js` recibe una partida y una jugada y devuelve la partida siguiente. La pantalla solo usa `vista()`, que no lleva secretos. Los números ajustables están en `reglas.js`. `equipos.js` lleva los equipos guardados y `archivos.js` lo que se importa y se exporta. `epidemia.js` lleva los contagios por calles y se puede probar por separado.
- `data/`: plano (ver `LICENCIA.md`) y preguntas.
- `ui/`: tablero, fichas, pantallas, escenas de las acciones (`estampas.js`), corcho de pistas (`corcho.js`), bombas de colección (`bombas.js`) y sonido generado al momento (`sonido.js`). `guion.js` saca de esos textos lo que se lee en voz alta, y `voz.js` lo dice con la voz en español del aparato; si no tiene ninguna, el botón no sale.
- `net/`: la sala de móviles. `sala.js` es solo lógica (portavoz, votos, qué puede pedir cada móvil) y se prueba sin red. `red.js` es la conexión, con PeerJS. `peerjs.min.js` (PeerJS 1.5.4) y `qrcode.js` (qrcode-generator 2.0.4) son bibliotecas de terceros con licencia MIT.
- `fonts/`: IM Fell English y Old Standard TT, con licencia SIL Open Font (ver los archivos de licencia).
- `herramientas/`: `version.js` prepara la copia para jugar sin internet; `simular.js` juega partidas automáticas para comprobar el equilibrio; `construir_mapa.py` genera el plano.

`npm test` pasa las pruebas en unos veinte segundos. Entre ellas hay partidas jugadas al azar (`tests/azar.test.js`), que buscan estados imposibles, y un control del equilibrio (`tests/equilibrio.test.js`).

## Equilibrio

`node herramientas/simular.js 500` juega 500 partidas de cada caso, repartidas entre los núcleos, en alrededor de un minuto. El equipo automático solo mira lo que vería un equipo de verdad. Con los números actuales gana:

- Según lo que acierta, en Normal: con el 50 % de aciertos, el 26 %; con el 65 %, alrededor del 64 %; con el 80 %, el 80 %.
- Según la dificultad, con el 65 % de aciertos: Fácil 79 %, Normal 64 %, Difícil 46 %.
- Según la fuente contaminada: entre el 60 y el 70 %.
- Una mejora de higiene, asistencia o agua comprada pronto sube las victorias unos 8 puntos. Tres seguidas no ayudan, porque retrasan la investigación.
- Clausurar a ojo, sin investigar, baja las victorias a cerca del 45 %.

Son partidas simuladas. Un grupo de personas puede ir mejor o peor. Para cambiar la dificultad general, lo más directo es `porAgua` y la tabla `DIFICULTADES` de `engine/reglas.js`.

## Jugar con móviles

La tele abre `index.html` y pulsa «Jugar con móviles»; los móviles escanean el QR, que lleva a `movil.html?sala=CÓDIGO`. La partida vive solo en la tele. Los móviles reciben la vista pública y envían votos, y la tele comprueba cada uno con las reglas.

- Categoría, nivel, respuesta y acciones se votan. Se cierra cuando votan todos los conectados, cuando se acaba el tiempo o cuando lo decide el portavoz, que cambia cada día. Gana la mayoría y el portavoz desempata.
- Con un solo móvil, su voto se aplica al momento: hace de mando.
- Si un móvil se corta, no se le espera y vuelve solo a su sitio. Si se recarga la tele, la sala sigue con el mismo código durante 12 horas.
- Hace falta internet, porque los dispositivos se encuentran con el servicio público de PeerJS. Sin él se puede jugar desde la tele.

Para probar sin ese servicio: `npx peerjs --port 9000 --path /` y abrir `index.html?peer=localhost:9000`.

## Instalar y jugar sin internet

`manifest.json` y `sw.js` permiten instalar el juego y abrirlo sin conexión. La primera visita guarda el juego entero, letras incluidas. Sin internet se juega desde la tele; los móviles sí lo necesitan.

- **Después de cambiar cualquier archivo del juego hay que ejecutar `npm run version`.** Escribe en `sw.js` la lista de archivos y una versión que sale de su contenido. Si se olvida, los aparatos seguirían con la versión anterior; una prueba falla para avisarlo.
- `npm run version` necesita antes `npm install`, porque también traduce el juego para teles antiguas.
- La versión nueva se descarga aparte y la portada enseña «Actualizar». Nunca cambia a mitad de partida. Los móviles que ya tienen copia se ponen al día solos.
- En una dirección local no se guarda copia, para no estorbar al programar. Se activa con `index.html?copia`.
- En la misma web hay otros juegos. Cada `sw.js` borra solo sus propias copias.

## Manejo en la tele

`ui/mando.js` mueve el foco con las flechas a lo más cercano, y OK pulsa. Al elegir una calle, una casa o una fuente en el plano, el foco pasa a la acción que sirve para ella. La tecla de volver cierra lo que está delante o lleva a las acciones. En pantalla completa caben más cosas: hay un botón junto al del sonido. Mientras hay una partida abierta se pide a la pantalla que no se apague.

## Teles antiguas

Las teles llevan navegadores de hace años. `ui/arranque.js` mira qué entiende el navegador y carga el juego tal como está escrito o la copia de `antiguo/`, traducida con esbuild y postcss. Esa carpeta se genera con `npm run version` y no se edita a mano. Lo que falta en esos navegadores se añade en `herramientas/apoyo.js`, y los arreglos de aspecto, en `herramientas/antiguo.js`.

Las LG de 2016 y 2017 (webOS 3) llevan Chromium 38, que no tiene ni rejilla ni variables de estilo. Para ellas hay otra copia, solo con la pantalla de la tele: los archivos de `antiguo/` que empiezan por `tele-`. El JavaScript pasa además por TypeScript hasta ES5; lo que falta se añade en `herramientas/apoyo-tele.js` (con core-js, licencia MIT), y la rejilla se rehace con cajas flexibles en `herramientas/antiguo-tele.js`. Si el navegador no tiene `RTCPeerConnection`, no se ofrece jugar con móviles. `prueba-tele.html` dice qué sabe hacer el navegador de una tele.

Probado con Chromium 68, 79, 85, 87 y 94, que se pueden descargar de `chromium-browser-snapshots`. Por debajo de Chrome 61 no funciona. Si falta la rejilla de CSS, sale un aviso que propone usar otro aparato.

## Equipos

La tele guarda en su navegador (`localStorage`, clave `john-snow:equipos`) todos los equipos. Cada uno tiene su nombre, hasta cinco partidas a medias, sus resultados y su historial de preguntas. No se comparte nada entre equipos ni sale del aparato, salvo que se guarde en un archivo desde «Equipos y preguntas».

- Al terminar o borrar una partida, cada pregunta usada suma 1 a su exposición `e`, y las demás de su categoría y nivel la bajan un 20 %. El peso para volver a salir es `1/(1+e)⁴`. En Adulto, con 100 preguntas por categoría, en la tercera partida se repite cerca del 2 % y en la quinta, el 5 %. En Niño, con 60, es el 3 % en la tercera y el 8 % en la quinta.
- Al importar equipos, si uno ya está, queda la copia que jugó hace menos. Lo que no tiene la forma esperada se rechaza.
- La partida única que se guardaba hasta la Fase 5 pasa sola a su equipo.

## Preguntas

Hay 800. En cada categoría, 100 son de adultos y 60 de niños. Se pueden añadir otras en JSON o CSV desde «Equipos y preguntas». El CSV lleva las columnas `id`, `categoria`, `nivel`, `dificultad`, `enunciado`, `respuesta_correcta`, `respuesta_2` a `respuesta_4`, `explicacion`, `fuente`, `etiquetas` y `estado`; las obligatorias son de `categoria` a `respuesta_4`. Las añadidas se guardan en ese navegador, y con el mismo `id` sustituyen a la del juego.

Cada una lleva categoría, nivel (`nino` o `adulto`), dificultad (1 normal, 2 para las pruebas de las bombas de colección), cuatro respuestas, la posición de la correcta, explicación, fuente y estado. Solo salen las que están en estado `revisada`. Una partida usa un solo nivel o el modo familiar, en el que el equipo elige Niño o Adulto antes de cada pregunta. Para retirar una, cambia su estado a `retirada`.

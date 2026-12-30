// Elige qué versión del juego carga cada navegador. Escrito en JavaScript antiguo, porque tiene que entenderlo cualquiera.
// Las teles llevan navegadores de hace años: esos cargan la copia traducida de la carpeta antiguo/, que hace `npm run version`.
(function () {
  var raiz = document.documentElement, juego = document.currentScript.getAttribute("data-juego");
  var moderno = "structuredClone" in window && "hasOwn" in Object && "at" in Array.prototype;

  function aviso(texto) {
    if (document.getElementById("fallo") || !document.body) return;
    var p = document.createElement("p"); p.id = "fallo"; p.setAttribute("role", "alert"); p.textContent = texto;
    p.style.cssText = "position:fixed;z-index:9;left:14px;right:14px;top:14px;margin:0;padding:12px 18px;background:#8a1c1c;color:#fff6e2;font-size:20px";
    document.body.appendChild(p);
  }
  // En una tele no hay otra manera de saber qué ha pasado.
  window.addEventListener("error", function (e) { if (e.error) aviso("Algo ha fallado en este navegador: " + e.message); });

  var puede = window.CSS && CSS.supports, rejilla = puede && CSS.supports("display", "grid") && "fetch" in window;
  // Las LG de 2016 y 2017 no tienen rejilla: llevan una copia aparte, solo con la pantalla de la tele.
  var tele = !rejilla && puede && juego === "app" && CSS.supports("display", "flex") && "WeakMap" in window && "Symbol" in window;
  if (tele || (rejilla && !moderno)) {
    var hojas = document.querySelectorAll('link[href^="css/"]');
    for (var i = 0; i < hojas.length; i++) hojas[i].href = hojas[i].getAttribute("href").replace("css/", tele ? "antiguo/tele-" : "antiguo/");
    // El hueco entre elementos en fila no se puede preguntar: hay que medirlo.
    var f = document.createElement("div"); f.style.cssText = "position:absolute;display:flex;flex-direction:column;row-gap:1px";
    f.appendChild(document.createElement("i")); f.appendChild(document.createElement("i"));
    raiz.appendChild(f); if (f.scrollHeight !== 1) raiz.className += " sin-hueco"; raiz.removeChild(f);
  }
  document.addEventListener("DOMContentLoaded", function () {
    if (!rejilla && !tele) return aviso("El navegador de este aparato es demasiado antiguo para el juego. Abridlo en otro y conectadlo a la tele con un cable HDMI o compartiendo la pantalla.");
    var s = document.createElement("script");
    if (moderno) { s.type = "module"; s.src = "ui/" + juego + ".js"; } else s.src = "antiguo/" + (tele ? "tele-" : "") + juego + ".js";
    document.body.appendChild(s);
  });
})();

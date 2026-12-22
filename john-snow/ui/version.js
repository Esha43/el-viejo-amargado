// La copia para jugar sin internet y el aviso de que hay una versión nueva.

/** Instala la copia. `alHaber` recibe la función que cambia a la versión nueva, que recarga la página. */
export async function guardarCopia(alHaber) {
  // En pruebas locales no se guarda nada, salvo con ?copia en la dirección. Tampoco dentro de otra página.
  const probando = new URLSearchParams(location.search).has("copia");
  if (!("serviceWorker" in navigator) || window.top !== window || !(probando || location.protocol === "https:")) return;
  try { vigilar(await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }), alHaber); } catch { /* sin copia se juega igual, con internet */ }
}

/** En los móviles no se instala nada, pero si ya hay copia se pone al día sola. */
export async function ponerAlDia() {
  if (!navigator.serviceWorker?.controller) return;
  vigilar(await navigator.serviceWorker.getRegistration(), (actualizar) => actualizar());
}

function vigilar(registro, alHaber) {
  if (!registro) return;
  const avisar = () => registro.waiting && navigator.serviceWorker.controller && alHaber(() => {
    navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
    registro.waiting ? registro.waiting.postMessage("actualizar") : location.reload();
  });
  registro.addEventListener("updatefound", () => { const nueva = registro.installing; nueva?.addEventListener("statechange", () => nueva.state === "installed" && avisar()); });
  avisar();
  // Una tele puede pasar días sin cerrar el juego.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) registro.update().catch(() => {}); });
}

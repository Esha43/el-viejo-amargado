// Fichas: texto que aparece al tocar un caso, una fuente o una calle.
// Durante la partida nunca dicen si una fuente es histórica o inventada: eso solo se cuenta al terminar.
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const corto = (n) => n.replace(/ (Street|Lane)$/, "");
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** Junta los casos por domicilio, en el orden en que se descubrieron. */
export function agruparCasos(casos) {
  const m = new Map();
  for (const c of casos) m.has(c.domicilio) ? m.get(c.domicilio).push(c) : m.set(c.domicilio, [c]);
  return m;
}

const barras = (filas) => `<div class="barras">${filas.map(([n, p]) => `<span>${esc(n)}</span><i><b style="width:${p}%"></b></i><strong>${p} %</strong>`).join("")}</div>`;
const buscar = (lista, id) => lista.find((x) => x.id === id);

/** Barras con las fuentes de una calle. */
export const repartoHTML = (abasto, soho) => barras(abasto.map((a) => [corto(buscar(soho.fuentes, a.fuente).nombre), a.pct]));

/** Texto de una carta de excepción. */
export function cartaHTML(c, soho) {
  const n = c.fuentes.map((f) => `<b>${esc(buscar(soho.fuentes, f).nombre)}</b>`);
  return c.tipo === "sanos" ? `${esc(c.grupo)} beben solo de la fuente de ${n[0]} y ninguna persona del grupo ha enfermado.`
    : `Una persona ha muerto de cólera en ${esc(c.lugar)}, muy lejos de aquí. Solo mandaba traer agua de dos fuentes del Soho: ${n[0]} y ${n[1]}.`;
}

export function fichaHTML(sel, vista, soho) {
  const cartas = vista.cartas ?? [];
  if (!sel) {
    return cartas.length ? `<h2>Cartas de excepción</h2><ul class="cartas">${cartas.map((c) => `<li>${cartaHTML(c, soho)}</li>`).join("")}</ul>`
      : '<h2>Elige algo en el plano</h2><p class="tenue">Toca un caso, una fuente o una calle para ver su ficha. Aquí se guardarán también las cartas de excepción.</p>';
  }
  const reparto = (calle) => {
    const hoy = vista.abastoHoy?.[calle];
    return `${repartoHTML(vista.abasto[calle], soho)}${hoy ? `<p class="tenue">Desde la clausura</p>${hoy.length ? repartoHTML(hoy, soho) : "<p>No le queda ninguna fuente.</p>"}` : ""}`;
  };
  if (sel.tipo === "casa") {
    const d = buscar(soho.domicilios, sel.id), calle = buscar(soho.calles, d.calle), cs = vista.casos.filter((c) => c.domicilio === sel.id);
    return `<h2>${esc(calle.nombre)}, ${d.num}</h2><ul class="casos">${cs.map((c) => `<li><b>${esc(c.nombre)}</b>, ${plural(c.edad, "año", "años")}<br><span class="tenue">${c.oficio ? `Trabajaba en ${esc(c.oficio)}. ` : ""}Falleció el día&nbsp;${c.dia}.</span></li>`).join("")}</ul>
      ${vista.abasto[d.calle] ? `<p class="tenue">De dónde bebía la calle al empezar el brote</p>${reparto(d.calle)}` : '<p class="tenue">Todavía no se sabe de dónde bebía esta calle.</p>'}`;
  }
  if (sel.tipo === "calle") {
    const n = vista.casos.filter((c) => buscar(soho.domicilios, c.domicilio).calle === sel.id).length;
    return `<h2>${esc(buscar(soho.calles, sel.id).nombre)}</h2>${vista.abasto[sel.id] ? `<p class="tenue">De dónde bebía la calle al empezar el brote</p>${reparto(sel.id)}` : '<p class="tenue">Calle sin investigar.</p>'}<p>${n ? `${plural(n, "fallecimiento descubierto", "fallecimientos descubiertos")} aquí.` : "Ningún fallecimiento descubierto aquí."}</p>`;
  }
  const f = buscar(soho.fuentes, sel.id), dia = vista.clausuradas[sel.id];
  const usan = Object.entries(vista.abasto).map(([c, de]) => [buscar(soho.calles, c).nombre, de.find((a) => a.fuente === sel.id)?.pct]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return `<h2>Fuente de ${esc(f.nombre)}</h2>${dia ? `<p class="cierre">Clausurada el día ${dia}.</p>` : ""}${vista.culpable ? `<p>${vista.culpable === f.id ? "<b>Era la fuente contaminada.</b> " : ""}${f.origen === "historica" ? "Esta fuente aparece en el plano de John Snow." : "Esta fuente es inventada para el juego."}</p>` : ""}${cartas.filter((c) => c.fuentes.includes(sel.id)).map((c) => `<p>${cartaHTML(c, soho)}</p>`).join("")}${usan.length ? `<p class="tenue">Calles que bebían de ella</p>${barras(usan)}` : '<p class="tenue">Ninguna calle investigada bebía de ella.</p>'}`;
}

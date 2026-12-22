// Fichas: texto que aparece al tocar un caso, una fuente o una calle.
// Nunca dicen si una fuente es histórica o inventada: eso solo se cuenta al terminar la partida.
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const corto = (n) => n.replace(/ (Street|Lane)$/, "");

/** Junta los casos por domicilio, en el orden en que se descubrieron. */
export function agruparCasos(casos) {
  const m = new Map();
  for (const c of casos) m.has(c.domicilio) ? m.get(c.domicilio).push(c) : m.set(c.domicilio, [c]);
  return m;
}

const barras = (filas) => `<div class="barras">${filas.map(([n, p]) => `<span>${esc(n)}</span><i><b style="width:${p}%"></b></i><strong>${p} %</strong>`).join("")}</div>`;
const buscar = (lista, id) => lista.find((x) => x.id === id);

export function fichaHTML(sel, vista, soho) {
  if (!sel) return '<h2>Elige algo en el plano</h2><p class="tenue">Toca un caso, una fuente o una calle investigada para ver su ficha.</p>';
  if (sel.tipo === "casa") {
    const d = buscar(soho.domicilios, sel.id), calle = buscar(soho.calles, d.calle), cs = vista.casos.filter((c) => c.domicilio === sel.id);
    const agua = vista.abasto[d.calle];
    return `<h2>${esc(calle.nombre)}, ${d.num}</h2><ul class="casos">${cs.map((c) => `<li><b>${esc(c.nombre)}</b>, ${c.edad} ${c.edad === 1 ? "año" : "años"}<br><span class="tenue">${c.oficio ? `Trabajaba en ${esc(c.oficio)}. ` : ""}Falleció el día ${c.dia}.</span></li>`).join("")}</ul>
      ${agua ? `<p class="tenue">De dónde bebe la calle</p>${barras(agua.map((a) => [corto(buscar(soho.fuentes, a.fuente).nombre), a.pct]))}` : '<p class="tenue">Todavía no se sabe de dónde bebe esta calle.</p>'}`;
  }
  if (sel.tipo === "calle") {
    const n = vista.casos.filter((c) => buscar(soho.domicilios, c.domicilio).calle === sel.id).length;
    return `<h2>${esc(buscar(soho.calles, sel.id).nombre)}</h2><p class="tenue">De dónde bebe la calle</p>${barras(vista.abasto[sel.id].map((a) => [corto(buscar(soho.fuentes, a.fuente).nombre), a.pct]))}<p>${n ? `${n} ${n === 1 ? "fallecido descubierto" : "fallecidos descubiertos"} aquí.` : "Ningún fallecido descubierto aquí."}</p>`;
  }
  const usan = Object.entries(vista.abasto).map(([c, de]) => [buscar(soho.calles, c).nombre, de.find((a) => a.fuente === sel.id)?.pct]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const dia = vista.clausuradas[sel.id];
  return `<h2>Fuente de ${esc(buscar(soho.fuentes, sel.id).nombre)}</h2>${dia ? `<p class="cierre">Clausurada el día ${dia}.</p>` : ""}${usan.length ? `<p class="tenue">Calles investigadas que beben de ella</p>${barras(usan)}` : '<p class="tenue">Ninguna calle investigada bebe de ella.</p>'}`;
}

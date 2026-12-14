// Pinta en el navegador un dibujo SVG descrito como datos (src/lib/svg-datos.ts),
// igual que Svg.astro en el build: createElementNS, setAttribute y textContent,
// nunca marcado armado con texto. Vuelve a comprobar las listas blancas (lo que
// llega aquí lo armó el propio código, pero el costo es nulo).

import { ATRIBUTOS_SVG, ETIQUETAS_SVG, type ElementoSvg } from '../lib/svg-datos.ts';

const NS = 'http://www.w3.org/2000/svg';

export function crearSvg(el: ElementoSvg): SVGElement {
  if (!(ETIQUETAS_SVG as readonly string[]).includes(el.etiqueta)) {
    throw new Error(`SVG: etiqueta fuera de la lista blanca («${el.etiqueta}»).`);
  }
  const nodo = document.createElementNS(NS, el.etiqueta);
  for (const [nombre, valor] of Object.entries(el.atributos)) {
    if (!ATRIBUTOS_SVG.has(nombre)) {
      throw new Error(`SVG: atributo fuera de la lista blanca («${nombre}»).`);
    }
    nodo.setAttribute(nombre, valor);
  }
  if (el.texto !== undefined) nodo.textContent = el.texto;
  for (const hijo of el.hijos ?? []) nodo.append(crearSvg(hijo));
  return nodo;
}

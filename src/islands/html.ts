// Pinta en el navegador un trozo de HTML descrito como datos
// (src/lib/html-datos.ts), igual que Html.astro en el build: createElement,
// setAttribute y textContent, nunca marcado armado con texto. Vuelve a
// comprobar las listas blancas; un hijo SVG lo pinta crearSvg (svg.ts).

import { comprobarHtml, esSvg, type ElementoHtml } from '../lib/html-datos.ts';
import { crearSvg } from './svg.ts';

export function crearHtml(el: ElementoHtml): HTMLElement {
  comprobarHtml(el.etiqueta, el.atributos);
  const nodo = document.createElement(el.etiqueta);
  for (const [nombre, valor] of Object.entries(el.atributos)) nodo.setAttribute(nombre, valor);
  if (el.texto !== undefined) nodo.textContent = el.texto;
  for (const hijo of el.hijos ?? [])
    nodo.append(esSvg(hijo) ? crearSvg(hijo.svg) : crearHtml(hijo));
  return nodo;
}

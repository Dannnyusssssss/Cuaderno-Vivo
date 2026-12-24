// Pintado común de las islas de Estadística (calculadora y explorador): gráficos
// con createElementNS desde un árbol de nodos (lista blanca) y código R coloreado
// con spans y textContent. Nada de HTML armado con datos.

import { ATRIBUTOS_SVG, ETIQUETAS_SVG, type NodoSvg } from '../../lib/estadistica/nodo-svg.ts';
import { CLASE_TOKEN_R, tokenizarR } from '../../lib/estadistica/tokenizador-r.ts';

const SVG = 'http://www.w3.org/2000/svg';

function crearNodo(nodo: NodoSvg): SVGElement {
  if (!(ETIQUETAS_SVG as readonly string[]).includes(nodo.etiqueta)) {
    throw new Error(`Gráfico: etiqueta no permitida «${nodo.etiqueta}».`);
  }
  const el = document.createElementNS(SVG, nodo.etiqueta);
  for (const [nombre, valor] of Object.entries(nodo.atributos)) {
    if (!(ATRIBUTOS_SVG as readonly string[]).includes(nombre) || typeof valor !== 'string') {
      throw new Error(`Gráfico: atributo no permitido «${nombre}».`);
    }
    el.setAttribute(nombre, valor);
  }
  if (nodo.texto !== undefined) el.textContent = nodo.texto;
  for (const hijo of nodo.hijos ?? []) el.appendChild(crearNodo(hijo));
  return el;
}

export function pintarGrafico(svg: SVGElement | null, nodo: NodoSvg, descripcion: string): void {
  if (svg === null) return;
  svg.replaceChildren(crearNodo(nodo));
  svg.setAttribute('aria-label', descripcion);
}

export function pintarCodigo(destino: Element | null, texto: string): void {
  if (destino === null) return;
  const piezas = tokenizarR(texto).map((t) => {
    const clase = CLASE_TOKEN_R[t.tipo];
    if (clase === undefined) return document.createTextNode(t.texto);
    const span = document.createElement('span');
    span.className = clase;
    span.textContent = t.texto;
    return span;
  });
  destino.replaceChildren(...piezas);
}

// Isla de la calculadora descriptiva (src/components/estadistica/CalculadoraDescriptiva.astro):
// monta sobre el HTML del build, que ya muestra el ejemplo. Al pulsar «Calcular»
// (o Ctrl+Enter en el campo) lee los datos por el borde de validación, recalcula
// con la misma lógica pura que usó el build y pinta: medidas con textContent,
// gráficos con createElementNS desde el plan de nodos (lista blanca) y el código
// R coloreado con spans. Nada de HTML armado con datos. No guarda nada.

import {
  ATRIBUTOS_SVG,
  ETIQUETAS_SVG,
  codigoR,
  descripcionGraficos,
  planGraficos,
  resumirMuestra,
  textosDelResumen,
  type NodoSvg,
} from '../../lib/estadistica/calculadora.ts';
import { leerDatos } from '../../lib/estadistica/entrada-datos.ts';
import { CLASE_TOKEN_R, tokenizarR } from '../../lib/estadistica/tokenizador-r.ts';

const SVG = 'http://www.w3.org/2000/svg';

function crearNodo(nodo: NodoSvg): SVGElement {
  if (!(ETIQUETAS_SVG as readonly string[]).includes(nodo.etiqueta)) {
    throw new Error(`Calculadora: etiqueta no permitida «${nodo.etiqueta}».`);
  }
  const el = document.createElementNS(SVG, nodo.etiqueta);
  for (const [nombre, valor] of Object.entries(nodo.atributos)) {
    if (!(ATRIBUTOS_SVG as readonly string[]).includes(nombre) || typeof valor !== 'string') {
      throw new Error(`Calculadora: atributo no permitido «${nombre}».`);
    }
    el.setAttribute(nombre, valor);
  }
  if (nodo.texto !== undefined) el.textContent = nodo.texto;
  for (const hijo of nodo.hijos ?? []) el.appendChild(crearNodo(hijo));
  return el;
}

function pintarGrafico(svg: SVGElement | null, nodo: NodoSvg, descripcion: string): void {
  if (svg === null) return;
  svg.replaceChildren(crearNodo(nodo));
  svg.setAttribute('aria-label', descripcion);
}

function pintarCodigo(destino: Element | null, texto: string): void {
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

export function montarCalculadora(raiz: HTMLElement): void {
  const entrada = raiz.querySelector<HTMLTextAreaElement>('[data-entrada]');
  const boton = raiz.querySelector<HTMLButtonElement>('[data-calcular]');
  const error = raiz.querySelector<HTMLElement>('[data-error]');
  const resultados = raiz.querySelector<HTMLElement>('[data-resultados]');
  if (entrada === null || boton === null || error === null || resultados === null) return;

  const calcular = (): void => {
    const leido = leerDatos(entrada.value);
    if (!leido.ok) {
      error.textContent = `${leido.error} Los resultados de abajo son los del cálculo anterior.`;
      entrada.setAttribute('aria-invalid', 'true');
      // Los resultados anteriores ya no corresponden a lo escrito.
      resultados.setAttribute('data-desactualizado', '');
      return;
    }
    error.textContent = '';
    entrada.removeAttribute('aria-invalid');
    resultados.removeAttribute('data-desactualizado');
    const resumen = resumirMuestra(leido.valores);
    const textos = textosDelResumen(resumen);
    for (const celda of raiz.querySelectorAll<HTMLElement>('[data-valor]')) {
      const clave = celda.dataset['valor'] ?? '';
      celda.textContent = textos[clave] ?? '';
    }
    const plan = planGraficos(leido.valores, resumen);
    const descripcion = descripcionGraficos(resumen);
    pintarGrafico(raiz.querySelector('[data-grafico="puntos"]'), plan.puntos, descripcion.puntos);
    pintarGrafico(raiz.querySelector('[data-grafico="caja"]'), plan.caja, descripcion.caja);
    pintarCodigo(raiz.querySelector('[data-codigo]'), codigoR(leido.valores));
  };

  boton.addEventListener('click', calcular);
  entrada.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) {
      evento.preventDefault();
      calcular();
    }
  });
  boton.setAttribute('aria-disabled', 'false');
}

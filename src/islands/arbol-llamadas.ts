// Isla del árbol de llamadas (src/components/ArbolLlamadas.astro): paso a paso,
// reproducir y «tus datos» (n de 1 a 6, validado en src/lib/validation.ts). Pinta
// el mismo marcado y las mismas clases que el build, con createElementNS y
// textContent (nunca HTML en texto). La lógica está en src/engines/arbol-llamadas.ts.

import {
  TOPES_ARBOL,
  arbolDeFibonacci,
  descripcionDelArbol,
  dibujoDelArbol,
  estadoDelArbol,
  textoVez,
  type Arbol,
  type EstadoArbol,
  type Orientacion,
} from '../engines/arbol-llamadas.ts';
import { validarEnteroEnRango } from '../lib/validation.ts';
import { prepararControles } from './controles-recursion.ts';

const SVG = 'http://www.w3.org/2000/svg';

function nodoSvg<K extends keyof SVGElementTagNameMap>(
  etiqueta: K,
  atributos: Readonly<Record<string, string | number>>,
  texto?: string,
): SVGElementTagNameMap[K] {
  const nodo = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, String(v));
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

/** Pinta el árbol en un paso dentro de un SVG (reemplaza lo anterior). */
function pintarSvg(svg: SVGSVGElement, arbol: Arbol, estado: EstadoArbol, o: Orientacion): void {
  const d = dibujoDelArbol(arbol, o);
  svg.setAttribute('viewBox', `0 0 ${String(d.ancho)} ${String(d.alto)}`);
  svg.setAttribute('width', String(d.ancho));
  svg.setAttribute('height', String(d.alto));
  svg.setAttribute('aria-label', descripcionDelArbol(arbol, estado));
  const hijos: SVGElement[] = d.ramas
    .filter((r) => estado.estados[r.hijo] !== 'pendiente')
    .map((r) => nodoSvg('line', { class: 'arbol__rama', x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2 }));
  for (const p of d.nodos) {
    const l = arbol.llamadas[p.id];
    const est = estado.estados[p.id];
    if (l === undefined || est === undefined) continue;
    const caja = { x: p.x, y: p.y, width: d.nodoAncho, height: d.nodoAlto, rx: 8 };
    if (est === 'pendiente') {
      hijos.push(nodoSvg('rect', { class: 'arbol__hueco', ...caja }));
      continue;
    }
    const g = nodoSvg('g', { class: 'arbol__nodo', 'data-estado': est });
    if (l.vecesAntes > 0) g.setAttribute('data-repetida', '');
    const centro = p.x + d.nodoAncho / 2;
    const devuelto = est === 'hecha' || est === 'vuelve';
    g.append(
      nodoSvg('rect', caja),
      nodoSvg('text', { class: 'arbol__llamada', x: centro, y: p.y + 16 }, `f(${String(l.n)})`),
      nodoSvg(
        'text',
        { class: 'arbol__valor', x: centro, y: p.y + 32 },
        devuelto ? `= ${String(l.valor)}` : '…',
      ),
    );
    const vez = o === 'vertical' ? textoVez(l) : undefined;
    if (vez !== undefined)
      g.append(nodoSvg('text', { class: 'arbol__vez', x: centro, y: p.y + 47 }, vez));
    hijos.push(g);
  }
  svg.replaceChildren(...hijos);
}

export function montarArbol(raiz: HTMLElement): void {
  const vivo = raiz.querySelector<HTMLElement>('[data-arbol-cara="vivo"]');
  const cuenta = vivo?.querySelector<HTMLElement>('[data-rec-cuenta]');
  const mensaje = vivo?.querySelector<HTMLElement>('[data-rec-mensaje]');
  const pila = vivo?.querySelector<HTMLElement>('[data-rec-pila]');
  const svgs = [...(vivo?.querySelectorAll<SVGSVGElement>('svg[data-arbol-svg]') ?? [])];
  const inicial = validarEnteroEnRango(raiz.dataset['n'] ?? '', TOPES_ARBOL.nMin, TOPES_ARBOL.nMax);
  if (
    vivo === null ||
    cuenta === null ||
    cuenta === undefined ||
    mensaje === null ||
    mensaje === undefined ||
    pila === null ||
    pila === undefined ||
    svgs.length !== 2 ||
    !inicial.ok
  ) {
    // Falta una pieza del build: mejor la versión estática que un bloque a medias.
    console.error('Árbol de llamadas: falta una pieza del build; queda la versión estática.');
    raiz.dataset['sinIsla'] = '';
    return;
  }
  let arbol = arbolDeFibonacci(inicial.valor);

  const controles = prepararControles(raiz, vivo, {
    total: () => arbol.eventos.length,
    pintar: (paso) => {
      const e = estadoDelArbol(arbol, paso);
      cuenta.textContent = `Paso ${String(e.paso)} de ${String(e.total)} · ${String(e.llamadasHechas)} llamadas de ${String(arbol.llamadas.length)} · ${String(e.repetidas)} repetidas`;
      mensaje.textContent = e.mensaje;
      pila.textContent =
        e.enPila.length === 0
          ? e.paso === 0
            ? 'nada todavía.'
            : 'nada: ya terminó.'
          : e.enPila.map((k) => `fib(${String(arbol.llamadas[k]?.n ?? '')})`).join(' → ');
      for (const svg of svgs) {
        pintarSvg(svg, arbol, e, svg.dataset['arbolSvg'] === 'lateral' ? 'lateral' : 'vertical');
      }
    },
    datos: {
      validar: (texto) => validarEnteroEnRango(texto, TOPES_ARBOL.nMin, TOPES_ARBOL.nMax),
      usar: (n) => {
        arbol = arbolDeFibonacci(n);
      },
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }
  raiz.dataset['montado'] = '';
}

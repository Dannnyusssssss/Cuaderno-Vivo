// Isla de la maqueta del cambio de monedas (Hito 11 A0; solo con `astro dev`).
// Reutiliza los controles del árbol de Fibonacci y pinta con createElementNS y
// textContent. Conjunto y monto salen de selectores y se comprueban contra la
// lista cerrada antes de generar el árbol.

import { prepararControles } from '../islands/controles-recursion.ts';
import {
  arbolDeCambio,
  conjuntoDeCambio,
  descripcionDelCambio,
  esFormaCambio,
  estadoDelCambio,
  pinturaDelCambio,
  type FormaCambio,
  type Pieza,
} from '../engines/cambio-monedas.ts';

const SVG = 'http://www.w3.org/2000/svg';

function crear(pieza: Pieza): SVGElement {
  const nodo = document.createElementNS(SVG, pieza.etiqueta);
  for (const [k, v] of Object.entries(pieza.atributos)) nodo.setAttribute(k, String(v));
  if (pieza.texto !== undefined) nodo.textContent = pieza.texto;
  nodo.append(...(pieza.hijos ?? []).map(crear));
  return nodo;
}

export function montarCambio(raiz: HTMLElement): void {
  const vivo = raiz.querySelector<HTMLElement>('[data-arbol-cara="vivo"]');
  const cuenta = vivo?.querySelector<HTMLElement>('[data-rec-cuenta]');
  const mensaje = vivo?.querySelector<HTMLElement>('[data-rec-mensaje]');
  const pila = vivo?.querySelector<HTMLElement>('[data-rec-pila]');
  const selConjunto = vivo?.querySelector<HTMLSelectElement>('[data-cambio-conjunto]');
  const selMonto = vivo?.querySelector<HTMLSelectElement>('[data-cambio-monto]');
  const tope = vivo?.querySelector<HTMLElement>('[data-cambio-tope]');
  const formaInicial = raiz.dataset['forma'];
  if (!vivo || !cuenta || !mensaje || !pila || !selConjunto || !selMonto || !tope) return;
  if (!esFormaCambio(formaInicial)) return;
  const svgs = [...vivo.querySelectorAll<SVGSVGElement>('svg[data-arbol-svg]')];
  const pastillas = [...vivo.querySelectorAll<HTMLButtonElement>('[data-cambio-forma]')];
  let forma: FormaCambio = formaInicial;
  let datos = { conjunto: selConjunto.value, monto: Number(selMonto.value) };
  let arbol = arbolDeCambio(forma, datos.conjunto, datos.monto);

  const leyenda = () => {
    for (const li of raiz.querySelectorAll<HTMLElement>('[data-leyenda]')) {
      li.hidden = !(li.dataset['leyenda'] ?? '').split(' ').includes(forma);
    }
  };

  const controles = prepararControles(raiz, vivo, {
    total: () => arbol.eventos.length,
    pintar: (paso) => {
      const e = estadoDelCambio(arbol, paso);
      cuenta.textContent = e.cuenta;
      mensaje.textContent = e.mensaje;
      pila.textContent = e.pila;
      for (const svg of svgs) {
        const o = svg.dataset['arbolSvg'] === 'lateral' ? 'lateral' : 'vertical';
        const p = pinturaDelCambio(arbol, e, o);
        svg.setAttribute('viewBox', `0 0 ${String(p.ancho)} ${String(p.alto)}`);
        svg.setAttribute('width', String(p.ancho));
        svg.setAttribute('height', String(p.alto));
        svg.setAttribute('aria-label', descripcionDelCambio(arbol, e));
        svg.replaceChildren(...p.piezas.map(crear));
      }
    },
    datos: {
      leer: () => `${selConjunto.value}|${selMonto.value}`,
      validar: (texto) => {
        const [id = '', monto = ''] = texto.split('|');
        const conjunto = conjuntoDeCambio(id);
        const m = Number(monto);
        if (conjunto === undefined || !/^[1-9]$/.test(monto) || m > conjunto.montoMax) {
          return { ok: false, error: 'Elige un conjunto y un monto de la lista.' };
        }
        return { ok: true, valor: { conjunto: conjunto.id, monto: m } };
      },
      campoConError: () => selMonto,
      usar: (valor) => {
        datos = valor;
        arbol = arbolDeCambio(forma, datos.conjunto, datos.monto);
      },
    },
  });
  if (controles === undefined) return;

  // Cada conjunto ofrece solo los montos cuyo árbol cabe.
  selConjunto.addEventListener('change', () => {
    const conjunto = conjuntoDeCambio(selConjunto.value);
    if (conjunto === undefined) return;
    const antes = Number(selMonto.value);
    selMonto.replaceChildren(
      ...Array.from({ length: conjunto.montoMax }, (_, i) => {
        const opcion = document.createElement('option');
        opcion.value = String(i + 1);
        opcion.textContent = String(i + 1);
        return opcion;
      }),
    );
    selMonto.value = String(Math.min(antes, conjunto.montoMax));
    tope.textContent = `(de 1 a ${String(conjunto.montoMax)})`;
  });
  for (const pastilla of pastillas) {
    pastilla.addEventListener('click', () => {
      const nueva = pastilla.dataset['cambioForma'];
      if (!esFormaCambio(nueva) || nueva === forma) return;
      controles.parar();
      forma = nueva;
      arbol = arbolDeCambio(forma, datos.conjunto, datos.monto);
      for (const p of pastillas) p.setAttribute('aria-pressed', String(p === pastilla));
      leyenda();
      controles.irA(0);
    });
  }
  leyenda();
  raiz.dataset['montado'] = '';
}

// Isla del árbol de llamadas del cambio de monedas (src/components/ArbolCambio.astro):
// paso a paso, reproducir, «Cómo buscar» y «tus datos» (dos selectores). Pinta las
// mismas piezas que el build (pinturaDelCambio), con createElementNS y textContent
// (nunca HTML en texto). Lo elegido, con su lista blanca, está en
// src/lib/eleccion-cambio.ts; la lógica, en src/engines/arbol-cambio.ts.

import {
  descripcionDelCambio,
  estadoDelCambio,
  pinturaDelCambio,
  type Pieza,
} from '../engines/arbol-cambio.ts';
import {
  crearEleccionCambio,
  type CampoCambio,
  type SelectoresCambio,
} from '../lib/eleccion-cambio.ts';
import { prepararControles } from './controles-recursion.ts';

const SVG = 'http://www.w3.org/2000/svg';

function crear(pieza: Pieza): SVGElement {
  const nodo = document.createElementNS(SVG, pieza.etiqueta);
  for (const [k, v] of Object.entries(pieza.atributos)) nodo.setAttribute(k, String(v));
  if (pieza.texto !== undefined) nodo.textContent = pieza.texto;
  nodo.append(...(pieza.hijos ?? []).map(crear));
  return nodo;
}

export function montarArbolCambio(raiz: HTMLElement): void {
  /** Mejor la versión estática que un bloque a medias: el CSS oculta la cara viva entera. */
  const quedarEstatica = (porque: string): void => {
    console.error(`Árbol del cambio de monedas: ${porque}; queda la versión estática.`);
    raiz.dataset['sinIsla'] = '';
  };
  const vivo = raiz.querySelector<HTMLElement>('[data-arbol-cara="vivo"]');
  const cuenta = vivo?.querySelector<HTMLElement>('[data-rec-cuenta]');
  const mensaje = vivo?.querySelector<HTMLElement>('[data-rec-mensaje]');
  const pila = vivo?.querySelector<HTMLElement>('[data-rec-pila]');
  const errorDatos = vivo?.querySelector<HTMLElement>('[data-rec-error]');
  const selMonedas = vivo?.querySelector<HTMLSelectElement>('select[data-cambio-monedas]');
  const selMonto = vivo?.querySelector<HTMLSelectElement>('select[data-cambio-monto]');
  const tope = vivo?.querySelector<HTMLElement>('[data-cambio-tope]');
  const svgs = [...(vivo?.querySelectorAll<SVGSVGElement>('svg[data-arbol-svg]') ?? [])];
  const pastillas = [
    ...(vivo?.querySelectorAll<HTMLButtonElement>('button[data-cambio-forma]') ?? []),
  ];
  if (
    !vivo ||
    !cuenta ||
    !mensaje ||
    !pila ||
    !errorDatos ||
    !selMonedas ||
    !selMonto ||
    !tope ||
    svgs.length !== 2 ||
    pastillas.length !== 3
  ) {
    quedarEstatica('falta una pieza del build');
    return;
  }
  const eleccion = crearEleccionCambio(
    raiz.dataset['forma'],
    raiz.dataset['monedas'],
    raiz.dataset['monto'],
  );
  if (eleccion === undefined) {
    quedarEstatica('los datos iniciales no están en la lista');
    return;
  }

  /** Escribe los selectores; las opciones de «Monto» solo se rehacen si cambian. */
  const escribirSelectores = (s: SelectoresCambio): void => {
    selMonedas.value = s.conjunto;
    const valores = s.montos.map(String);
    if ([...selMonto.options].map((o) => o.value).join() !== valores.join()) {
      selMonto.replaceChildren(
        ...valores.map((v) => {
          const opcion = document.createElement('option');
          opcion.value = v;
          opcion.textContent = v;
          return opcion;
        }),
      );
    }
    selMonto.value = String(s.monto);
    tope.textContent = s.tope;
  };
  const escribirForma = (): void => {
    const { forma } = eleccion.arbol();
    for (const p of pastillas) {
      p.setAttribute('aria-pressed', String(p.dataset['cambioForma'] === forma));
    }
    for (const li of vivo.querySelectorAll<HTMLElement>('[data-leyenda]')) {
      li.hidden = !(li.dataset['leyenda'] ?? '').split(' ').includes(forma);
    }
  };

  let campo: CampoCambio = 'monto';
  const controles = prepararControles(raiz, vivo, {
    total: () => eleccion.arbol().eventos.length,
    pintar: (paso) => {
      const arbol = eleccion.arbol();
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
      // Los dos selectores se leen aparte: nada se junta en un texto que haya que partir.
      leer: () => '',
      validar: () => {
        const r = eleccion.validar(selMonedas.value, selMonto.value);
        campo = r.campo;
        return r.resultado;
      },
      campoConError: () => (campo === 'monedas' ? selMonedas : selMonto),
      usar: eleccion.usar,
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }

  // «Monto» ofrece solo lo que cabe con esas monedas, al instante; el árbol espera a «Usar».
  selMonedas.addEventListener('change', () => {
    const s = eleccion.alCambiarMonedas(selMonedas.value, selMonto.value);
    if (s !== undefined) escribirSelectores(s);
  });
  for (const pastilla of pastillas) {
    pastilla.addEventListener('click', () => {
      const cambio = eleccion.cambiarForma(pastilla.dataset['cambioForma']);
      // Lo marcado sin «Usar» se descarta: los selectores vuelven a lo dibujado.
      escribirSelectores(eleccion.aplicados());
      errorDatos.textContent = '';
      selMonedas.removeAttribute('aria-invalid');
      selMonto.removeAttribute('aria-invalid');
      if (!cambio) return;
      controles.parar();
      escribirForma();
      controles.irA(0);
    });
  }
  escribirSelectores(eleccion.aplicados());
  escribirForma();
  raiz.dataset['montado'] = '';
}

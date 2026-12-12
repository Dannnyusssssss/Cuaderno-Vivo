// Isla de las cintas de mezcla (src/components/CintasMezcla.astro): paso a
// paso, reproducir, «Tus datos» (validados en src/lib/validation.ts con
// TOPES_MEZCLA) y ejemplos. Pinta el mismo marcado y las mismas clases que
// EscenaCintas.astro, con createElement y textContent; el estado sale de
// src/lib/vista-mezcla.ts. La línea de Mezcla.cpp de cada paso se copia del
// <template> que dejó el build (nunca se arma HTML con texto).

import {
  ALGORITMOS_MEZCLA,
  EJEMPLOS_MEZCLA,
  LINEAS_MEZCLA,
  TOPES_MEZCLA,
  pasosMezcla,
  type AlgoritmoMezcla,
  type PasoMezcla,
} from '../engines/mezcla.ts';
import { validarListaEnteros } from '../lib/validation.ts';
import { textoCuentaMezcla, vistaMezcla, type CintaVista } from '../lib/vista-mezcla.ts';
import { elemento, fallar, piezas, pintarCodigo, prepararEjemplos } from './comun-ordenacion.ts';
import { prepararControles } from './controles-recursion.ts';

/** El mismo marcado que las filas de EscenaCintas.astro. */
function cintasDe(cintas: readonly CintaVista[]): HTMLElement[] {
  return cintas.map((c) => {
    const fila = elemento('div', 'orden__cinta');
    const tramos = elemento('dd', 'orden__tramos');
    tramos.append(elemento('span', 'visualmente-oculto', c.descripcion));
    if (c.tramos.length === 0) {
      const vacia = elemento('span', 'orden__vacia', 'vacía');
      vacia.setAttribute('aria-hidden', 'true');
      tramos.append(vacia);
    }
    for (const t of c.tramos) {
      const tramo = elemento('span', 'orden__tramo');
      if (t.abierto) tramo.dataset['abierto'] = '';
      tramo.setAttribute('aria-hidden', 'true');
      for (const celda of t.celdas) {
        const el = elemento('span', 'orden__celda');
        el.dataset['estado'] = celda.estado;
        el.append(
          elemento('span', 'orden__celda-valor', celda.texto),
          elemento('span', 'orden__celda-marca', celda.marca),
        );
        tramo.append(el);
      }
      tramos.append(tramo);
    }
    fila.append(elemento('dt', 'orden__cinta-nombre', c.nombre), tramos);
    return fila;
  });
}

export function montarCintas(raiz: HTMLElement): void {
  const algoritmo = raiz.dataset['algoritmo'];
  if (!(ALGORITMOS_MEZCLA as readonly (string | undefined)[]).includes(algoritmo)) {
    fallar(raiz, 'Cintas de mezcla');
    return;
  }
  const alg = algoritmo as AlgoritmoMezcla;
  const p = piezas(raiz, LINEAS_MEZCLA[alg]);
  const escena = p?.vivo.querySelector<HTMLElement>('[data-orden-cintas]') ?? null;
  const ejemplos = EJEMPLOS_MEZCLA[alg].map((e) => e.valores);
  const inicial = ejemplos[0];
  if (p === undefined || escena === null || inicial === undefined) {
    fallar(raiz, 'Cintas de mezcla');
    return;
  }
  let pasos: PasoMezcla[] = pasosMezcla(alg, inicial);

  const controles = prepararControles(raiz, p.vivo, {
    total: () => pasos.length - 1,
    pintar: (k) => {
      const paso = pasos[k];
      if (paso === undefined) {
        console.error(`Cintas de mezcla: no hay paso ${String(k)}.`);
        return;
      }
      const vista = vistaMezcla(paso);
      p.cuenta.textContent = textoCuentaMezcla(k, pasos.length - 1, paso);
      p.mensaje.textContent = paso.mensaje;
      pintarCodigo(p, paso.linea);
      escena.replaceChildren(...cintasDe(vista.cintas));
      p.variables.textContent = vista.variables;
    },
    datos: {
      validar: (texto) => validarListaEnteros(texto, TOPES_MEZCLA),
      usar: (valores) => {
        pasos = pasosMezcla(alg, valores);
      },
      mostrar: (valores) => valores.join(' '),
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }
  prepararEjemplos(p, ejemplos);
  raiz.dataset['montado'] = '';
}

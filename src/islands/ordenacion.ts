// Isla de las barras de ordenación y las cubetas (src/components/
// BarrasOrdenacion.astro y Cubetas.astro): paso a paso, reproducir, «Tus datos»
// (validados en src/lib/validation.ts con los topes de cada motor) y ejemplos.
// Pinta el mismo marcado y las mismas clases que EscenaBarras.astro y
// EscenaCubetas.astro, con createElement y textContent; el estado sale de
// src/lib/vista-ordenacion.ts. La línea de código de cada paso se copia del
// <template> que dejó el build (nunca se arma HTML con texto), con las piezas
// comunes de islands/comun-ordenacion.ts.

import {
  ALGORITMOS_CUBETAS,
  EJEMPLOS_CUBETAS,
  LINEAS_CUBETAS,
  TOPES_CUBETAS,
  pasosCubetas,
  type AlgoritmoCubetas,
  type PasoCubetas,
} from '../engines/cubetas.ts';
import {
  ALGORITMOS_BARRAS,
  EJEMPLOS_BARRAS,
  LINEAS_BARRAS,
  TOPES_BARRAS,
  pasosBarras,
  type AlgoritmoBarras,
  type PasoBarras,
} from '../engines/ordenacion.ts';
import { validarListaEnteros } from '../lib/validation.ts';
import {
  textoCuenta,
  vistaBarras,
  vistaCubetas,
  type PartesDigito,
  type VistaBarras,
  type VistaCubetas,
} from '../lib/vista-ordenacion.ts';
import { elemento, fallar, piezas, pintarCodigo, prepararEjemplos } from './comun-ordenacion.ts';
import { prepararControles } from './controles-recursion.ts';

// --- Barras ---------------------------------------------------------------

/** El mismo marcado que EscenaBarras.astro. */
function barrasDe(vista: VistaBarras): HTMLElement[] {
  return vista.barras.map((b, k) => {
    const barra = elemento('div', 'orden__barra');
    barra.dataset['estado'] = b.estado;
    barra.dataset['alto'] = String(b.alto);
    const area = elemento('div', 'orden__area');
    if (vista.pivote !== null) {
      const linea = elemento('span', 'orden__linea');
      linea.dataset['alto'] = String(vista.pivote.alto);
      linea.setAttribute('aria-hidden', 'true');
      area.append(linea);
    }
    area.append(
      elemento('span', 'orden__valor', String(b.valor)),
      elemento('span', 'orden__relleno'),
    );
    barra.append(area, elemento('span', 'orden__indice', String(k)));
    for (const m of b.marcas) barra.append(elemento('span', 'orden__marca', m));
    return barra;
  });
}

export function montarBarras(raiz: HTMLElement): void {
  const algoritmo = raiz.dataset['algoritmo'];
  if (!(ALGORITMOS_BARRAS as readonly (string | undefined)[]).includes(algoritmo)) {
    fallar(raiz, 'Barras de ordenación');
    return;
  }
  const alg = algoritmo as AlgoritmoBarras;
  const p = piezas(raiz, LINEAS_BARRAS[alg]);
  const escena = p?.vivo.querySelector<HTMLElement>('[data-orden-barras]') ?? null;
  const rotulo = p?.vivo.querySelector<HTMLElement>('[data-orden-rotulo]') ?? null;
  const ejemplos = EJEMPLOS_BARRAS[alg].map((e) => e.valores);
  const inicial = ejemplos[0];
  if (p === undefined || escena === null || inicial === undefined) {
    fallar(raiz, 'Barras de ordenación');
    return;
  }
  let pasos: PasoBarras[] = pasosBarras(alg, inicial);
  let mayor = Math.max(...inicial);

  const controles = prepararControles(raiz, p.vivo, {
    total: () => pasos.length - 1,
    pintar: (k) => {
      const paso = pasos[k];
      if (paso === undefined) return;
      const vista = vistaBarras(alg, paso, mayor);
      p.cuenta.textContent = textoCuenta(k, pasos.length - 1);
      p.mensaje.textContent = paso.mensaje;
      pintarCodigo(p, paso.linea);
      escena.setAttribute('aria-label', vista.descripcion);
      escena.replaceChildren(...barrasDe(vista));
      if (rotulo !== null) {
        // La línea del pivote dibujada con guiones: el lector de pantalla no la lee.
        const linea = document.createElement('span');
        linea.textContent = '- - - ';
        linea.setAttribute('aria-hidden', 'true');
        rotulo.replaceChildren(...(vista.pivote === null ? [] : [linea]), vista.rotulo);
      }
      p.variables.textContent = vista.variables;
    },
    datos: {
      validar: (texto) => validarListaEnteros(texto, TOPES_BARRAS),
      usar: (valores) => {
        pasos = pasosBarras(alg, valores);
        mayor = Math.max(...valores);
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

// --- Cubetas --------------------------------------------------------------

/** El número con el dígito de la pasada subrayado, como en EscenaCubetas.astro. */
function conDigito(contenedor: HTMLElement, valor: number, d: PartesDigito | null): void {
  if (d === null) {
    contenedor.textContent = String(valor);
    return;
  }
  // Solo los textos no vacíos, como el build (Astro no emite nodos de texto vacíos).
  if (d.antes !== '') contenedor.append(d.antes);
  contenedor.append(elemento('span', 'orden__digito', d.digito));
  if (d.despues !== '') contenedor.append(d.despues);
}

/** El mismo marcado que la tira de EscenaCubetas.astro. */
function celdasDe(vista: VistaCubetas): HTMLElement[] {
  return vista.celdas.map((c, k) => {
    const li = elemento('li', 'orden__celda');
    li.dataset['estado'] = c.estado;
    const valor = elemento('span', 'orden__celda-valor');
    conDigito(valor, c.valor, c.digito);
    li.append(valor, elemento('span', 'orden__celda-indice', String(k)));
    return li;
  });
}

/** El mismo marcado que las cubetas de EscenaCubetas.astro. */
function cubetasDe(vista: VistaCubetas): HTMLElement[] {
  return vista.cubetas.map((cubeta) => {
    const li = elemento('li', 'orden__cubeta');
    if (cubeta.activa) li.dataset['activa'] = '';
    const cola = elemento('span', 'orden__cola');
    if (cubeta.elementos.length === 0) {
      cola.append(elemento('span', 'orden__vacia', 'vacía'));
    } else {
      for (const e of cubeta.elementos) {
        const el = elemento('span', 'orden__elemento');
        if (e.nuevo) el.dataset['nuevo'] = '';
        conDigito(el, e.valor, e.digito);
        cola.append(el);
      }
    }
    li.append(elemento('span', 'orden__cubeta-num', String(cubeta.numero)), cola);
    return li;
  });
}

export function montarCubetas(raiz: HTMLElement): void {
  const algoritmo = raiz.dataset['algoritmo'];
  if (!(ALGORITMOS_CUBETAS as readonly (string | undefined)[]).includes(algoritmo)) {
    fallar(raiz, 'Cubetas');
    return;
  }
  const alg = algoritmo as AlgoritmoCubetas;
  const p = piezas(raiz, LINEAS_CUBETAS[alg]);
  const tira = p?.vivo.querySelector<HTMLElement>('[data-orden-tira]') ?? null;
  const cubetas = p?.vivo.querySelector<HTMLElement>('[data-orden-cubetas]') ?? null;
  const ejemplos = EJEMPLOS_CUBETAS[alg].map((e) => e.valores);
  const inicial = ejemplos[0];
  if (p === undefined || tira === null || cubetas === null || inicial === undefined) {
    fallar(raiz, 'Cubetas');
    return;
  }
  let pasos: PasoCubetas[] = pasosCubetas(alg, inicial);
  let mayor = Math.max(...inicial);

  const controles = prepararControles(raiz, p.vivo, {
    total: () => pasos.length - 1,
    pintar: (k) => {
      const paso = pasos[k];
      if (paso === undefined) return;
      const vista = vistaCubetas(alg, paso, mayor);
      p.cuenta.textContent = textoCuenta(k, pasos.length - 1);
      p.mensaje.textContent = paso.mensaje;
      pintarCodigo(p, paso.linea);
      tira.setAttribute('aria-label', vista.descripcion);
      tira.replaceChildren(...celdasDe(vista));
      cubetas.replaceChildren(...cubetasDe(vista));
      p.variables.textContent = vista.variables;
    },
    datos: {
      validar: (texto) => validarListaEnteros(texto, TOPES_CUBETAS[alg]),
      usar: (valores) => {
        pasos = pasosCubetas(alg, valores);
        mayor = Math.max(...valores);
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

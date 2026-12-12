// Isla de la tira de búsqueda (src/components/TiraBusqueda.astro): paso a paso,
// reproducir, «Tus datos» (la lista, validada en src/lib/validation.ts con
// TOPES_BUSQUEDA, y el número que se busca) y ejemplos. Pinta el mismo marcado y
// las mismas clases que EscenaTira.astro, con createElement y textContent; el
// estado sale de src/lib/vista-busqueda.ts. La línea de Busqueda.cpp de cada
// paso se copia del <template> que dejó el build (nunca se arma HTML con texto).

import {
  ALGORITMOS_BUSQUEDA,
  LINEAS_BUSQUEDA,
  TOPES_BUSQUEDA,
  pasosBusqueda,
  type AlgoritmoBusqueda,
  type PasoBusqueda,
} from '../engines/busqueda.ts';
import { error, ok, validarEnteroConSigno, validarListaEnteros } from '../lib/validation.ts';
import {
  AVISO_COPIA_ORDENADA,
  EJEMPLOS_TIRA,
  estaOrdenada,
  vistaBusqueda,
  type CeldaTira,
} from '../lib/vista-busqueda.ts';
import { textoCuenta } from '../lib/vista-ordenacion.ts';
import { elemento, fallar, piezas, pintarCodigo } from './comun-ordenacion.ts';
import { prepararControles } from './controles-recursion.ts';

interface Datos {
  readonly valores: readonly number[];
  readonly x: number;
}

/** El mismo marcado que las celdas de EscenaTira.astro. */
function celdasDe(celdas: readonly CeldaTira[]): HTMLElement[] {
  return celdas.map((c, k) => {
    const li = elemento('li', 'orden__celda');
    li.dataset['estado'] = c.estado;
    const marca = elemento('span', 'orden__celda-marca');
    marca.setAttribute('aria-hidden', 'true');
    marca.append(...c.marca.map((r) => elemento('span', 'orden__marca-renglon', r)));
    li.append(
      elemento('span', 'orden__celda-valor', String(c.valor)),
      elemento('span', 'orden__celda-indice', String(k)),
      marca,
    );
    return li;
  });
}

export function montarTira(raiz: HTMLElement): void {
  const algoritmo = raiz.dataset['algoritmo'];
  if (!(ALGORITMOS_BUSQUEDA as readonly (string | undefined)[]).includes(algoritmo)) {
    fallar(raiz, 'Tira de búsqueda');
    return;
  }
  const alg = algoritmo as AlgoritmoBusqueda;
  const p = piezas(raiz, LINEAS_BUSQUEDA[alg]);
  const tira = p?.vivo.querySelector<HTMLElement>('[data-orden-tira]') ?? null;
  const campoX = p?.vivo.querySelector<HTMLInputElement>('[data-orden-buscado]') ?? null;
  const aviso = p?.vivo.querySelector<HTMLElement>('[data-orden-aviso]') ?? null;
  const ejemplos = EJEMPLOS_TIRA[alg];
  const inicial = ejemplos[0];
  if (
    p === undefined ||
    tira === null ||
    campoX === null ||
    aviso === null ||
    inicial === undefined
  ) {
    fallar(raiz, 'Tira de búsqueda');
    return;
  }
  let x = inicial.buscado;
  let pasos: PasoBusqueda[] = pasosBusqueda(alg, inicial.valores, x);
  // El campo que falló la última validación (la lista o el número que se busca).
  let campoConError: HTMLInputElement = p.entrada;

  const controles = prepararControles(raiz, p.vivo, {
    total: () => pasos.length - 1,
    pintar: (k) => {
      const paso = pasos[k];
      if (paso === undefined) {
        console.error(`Tira de búsqueda: no hay paso ${String(k)}.`);
        return;
      }
      const vista = vistaBusqueda(alg, paso, x);
      p.cuenta.textContent = textoCuenta(k, pasos.length - 1);
      p.mensaje.textContent = paso.mensaje;
      pintarCodigo(p, paso.linea);
      tira.setAttribute('aria-label', vista.descripcion);
      tira.replaceChildren(...celdasDe(vista.celdas));
      p.variables.textContent = vista.variables;
    },
    datos: {
      validar: (texto) => {
        const lista = validarListaEnteros(texto, TOPES_BUSQUEDA);
        if (!lista.ok) {
          campoConError = p.entrada;
          return lista;
        }
        const buscado = validarEnteroConSigno(campoX.value, TOPES_BUSQUEDA.min, TOPES_BUSQUEDA.max);
        if (!buscado.ok) {
          campoConError = campoX;
          return error<Datos>(`Buscar x: ${buscado.error}`);
        }
        return ok<Datos>({ valores: lista.valor, x: buscado.valor });
      },
      usar: (datos) => {
        pasos = pasosBusqueda(alg, datos.valores, datos.x);
        x = datos.x;
        campoX.value = String(datos.x);
        aviso.textContent =
          alg === 'binaria' && !estaOrdenada(datos.valores) ? AVISO_COPIA_ORDENADA : '';
      },
      mostrar: (datos) => datos.valores.join(' '),
      campoConError: () => campoConError,
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }
  // Ejemplos: escriben la lista y el número en sus campos y envían (misma validación).
  for (const b of p.ejemplos) {
    b.addEventListener('click', () => {
      const k = Number(b.dataset['ordenEjemplo']);
      const ejemplo = Number.isSafeInteger(k) ? ejemplos[k] : undefined;
      if (ejemplo === undefined) return;
      p.entrada.value = ejemplo.valores.join(' ');
      campoX.value = String(ejemplo.buscado);
      p.form.requestSubmit();
    });
  }
  raiz.dataset['montado'] = '';
}

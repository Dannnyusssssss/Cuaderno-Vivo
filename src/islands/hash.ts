// Isla de la tabla hash (src/components/CasillasHash.astro): paso a paso,
// reproducir, «Tus datos» (las claves con TOPES_HASH, el tamaño m de la lista
// blanca TAMANOS_TABLA y la clave que se busca, validados en validarDatosHash con
// los validadores de src/lib/validation.ts) y ejemplos. Pinta el mismo marcado y las mismas clases que
// EscenaHash.astro, con createElement y textContent; el estado sale de
// src/lib/vista-hash.ts. La línea de TablaHash.cpp o TablaLineal.cpp de cada paso
// se copia del <template> que dejó el build (nunca se arma HTML con texto).

import {
  LINEAS_HASH,
  METODOS_HASH,
  pasosHash,
  type MetodoHash,
  type PasoHash,
  type TamanoTabla,
} from '../engines/hash.ts';
import { error, ok } from '../lib/validation.ts';
import {
  EJEMPLOS_HASH,
  avisoHash,
  validarDatosHash,
  vistaHash,
  type CasillaVista,
  type DatosHash,
} from '../lib/vista-hash.ts';
import { textoCuenta } from '../lib/vista-ordenacion.ts';
import { elemento, fallar, piezas, pintarCodigo } from './comun-ordenacion.ts';
import { prepararControles } from './controles-recursion.ts';

/** El mismo marcado que las filas de EscenaHash.astro. */
function casillasDe(metodo: MetodoHash, casillas: readonly CasillaVista[]): HTMLElement[] {
  return casillas.map((c) => {
    const li = elemento('li', 'orden__casilla');
    li.dataset['estado'] = c.estado;
    const caja = elemento('span', 'orden__casilla-caja');
    for (const nodo of c.nodos) {
      const pastilla = elemento('span', 'orden__nodo', String(nodo.valor));
      if (nodo.marca !== null) pastilla.dataset['marca'] = nodo.marca;
      if (metodo === 'encadenamiento') {
        const flecha = elemento('span', 'orden__flecha', '→');
        flecha.setAttribute('aria-hidden', 'true');
        const eslabon = elemento('span', 'orden__eslabon');
        eslabon.append(pastilla, flecha);
        caja.append(eslabon);
      } else {
        caja.append(pastilla);
      }
    }
    if (metodo === 'encadenamiento') caja.append(elemento('span', 'orden__null', 'NULL'));
    else if (c.nodos.length === 0) caja.append(elemento('span', 'orden__libre', 'libre'));
    if (c.nota !== null) caja.append(elemento('span', 'orden__nota', c.nota));
    li.append(elemento('span', 'orden__casilla-num', String(c.numero)), caja);
    return li;
  });
}

export function montarHash(raiz: HTMLElement): void {
  const valor = raiz.dataset['metodo'];
  if (!(METODOS_HASH as readonly (string | undefined)[]).includes(valor)) {
    fallar(raiz, 'Tabla hash');
    return;
  }
  const metodo = valor as MetodoHash;
  const p = piezas(raiz, LINEAS_HASH[metodo]);
  const tabla = p?.vivo.querySelector<HTMLElement>('[data-orden-hash]') ?? null;
  const campoX = p?.vivo.querySelector<HTMLInputElement>('input[data-orden-buscado]') ?? null;
  const selector = p?.vivo.querySelector<HTMLSelectElement>('select[data-orden-tamano]') ?? null;
  const aviso = p?.vivo.querySelector<HTMLElement>('[data-orden-aviso]') ?? null;
  const ejemplos = EJEMPLOS_HASH[metodo];
  const inicial = ejemplos[0];
  if (
    p === undefined ||
    tabla === null ||
    campoX === null ||
    selector === null ||
    aviso === null ||
    inicial === undefined
  ) {
    fallar(raiz, 'Tabla hash');
    return;
  }
  let m: TamanoTabla = inicial.m;
  let pasos: PasoHash[] = pasosHash(metodo, m, inicial.claves, inicial.buscada);
  // Los campos, con los datos de la tabla pintada (el navegador pudo restaurar otros al recargar).
  p.entrada.value = inicial.claves.join(' ');
  selector.value = String(inicial.m);
  campoX.value = String(inicial.buscada);
  // El campo que falló la última validación (las claves, el tamaño o la buscada).
  let campoConError: HTMLInputElement | HTMLSelectElement = p.entrada;

  const controles = prepararControles(raiz, p.vivo, {
    total: () => pasos.length - 1,
    pintar: (k) => {
      const paso = pasos[k];
      if (paso === undefined) {
        console.error(`Tabla hash: no hay paso ${String(k)}.`);
        return;
      }
      const vista = vistaHash(metodo, paso, m);
      p.cuenta.textContent = textoCuenta(k, pasos.length - 1);
      p.mensaje.textContent = paso.mensaje;
      pintarCodigo(p, paso.linea);
      tabla.setAttribute('aria-label', vista.descripcion);
      tabla.replaceChildren(...casillasDe(metodo, vista.casillas));
      p.variables.textContent = vista.variables;
    },
    datos: {
      validar: (texto) => {
        const r = validarDatosHash(texto, selector.value, campoX.value);
        if (r.ok) return ok<DatosHash>(r.valor);
        campoConError = { claves: p.entrada, tamano: selector, buscada: campoX }[r.campo];
        return error<DatosHash>(r.error);
      },
      usar: (datos) => {
        // Los pasos y su m cambian juntos (si el motor lanzara, no cambia ninguno).
        const nuevos = pasosHash(metodo, datos.m, datos.claves, datos.x);
        [pasos, m] = [nuevos, datos.m];
        selector.value = String(datos.m);
        campoX.value = String(datos.x);
        aviso.textContent = avisoHash(metodo, datos.m, datos.claves);
      },
      mostrar: (datos) => datos.claves.join(' '),
      campoConError: () => campoConError,
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }
  // Ejemplos: escriben las claves, el tamaño y la buscada y envían (misma validación).
  for (const b of p.ejemplos) {
    b.addEventListener('click', () => {
      const k = Number(b.dataset['ordenEjemplo']);
      const ejemplo = Number.isSafeInteger(k) ? ejemplos[k] : undefined;
      if (ejemplo === undefined) return;
      p.entrada.value = ejemplo.claves.join(' ');
      selector.value = String(ejemplo.m);
      campoX.value = String(ejemplo.buscada);
      p.form.requestSubmit();
    });
  }
  raiz.dataset['montado'] = '';
}

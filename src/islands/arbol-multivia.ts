// Isla del árbol B y del B+ (src/components/ArbolMultivia.astro): paso a paso,
// reproducir, «Tus datos» (las claves con TOPES_ARBOL y el orden m de la lista
// blanca ORDENES_ARBOL_B, validados en validarDatosArbolMultivia con los
// validadores de src/lib/validation.ts) y ejemplos. Pinta en cada lienzo el
// mismo dibujo que el build (src/lib/vista-arbol.ts → islands/svg.ts). La línea
// de ArbolB.cpp de cada paso se copia del <template> que dejó el build (el B+ no
// tiene programa ni línea).

import type { OperacionClave } from '../engines/arbol-comun.ts';
import type { OrdenArbolB } from '../engines/arbol-b.ts';
import { error, ok } from '../lib/validation.ts';
import {
  EJEMPLOS_MULTIVIA,
  NOMBRES_LINEA,
  TIPOS_MULTIVIA,
  avisoOperaciones,
  marcoMultivia,
  pasosMultivia,
  svgMultivia,
  textosMultivia,
  validarDatosArbolMultivia,
  type DatosArbolMultivia,
  type MarcoMultivia,
  type PasoMultivia,
  type TipoMultivia,
} from '../lib/vista-arbol.ts';
import { textoCuenta } from '../lib/vista-ordenacion.ts';
import { fallar, piezas, pintarCodigo } from './comun-ordenacion.ts';
import { prepararControles } from './controles-recursion.ts';
import { crearSvg } from './svg.ts';

/** El id del bloque, que da nombre a las puntas de flecha (lo deja el build). */
const ID_BLOQUE = /^arbolm-(?:b|bmas)-[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface Corrida {
  readonly pasos: readonly PasoMultivia[];
  readonly marco: MarcoMultivia;
}

function correr(
  tipo: TipoMultivia,
  m: OrdenArbolB,
  claves: readonly number[],
  ops: readonly OperacionClave[],
): Corrida {
  const pasos = pasosMultivia(tipo, m, claves, ops);
  return { pasos, marco: marcoMultivia(pasos) };
}

export function montarArbolMultivia(raiz: HTMLElement): void {
  const valor = raiz.dataset['tipoArbol'];
  const id = raiz.dataset['id'] ?? '';
  if (!(TIPOS_MULTIVIA as readonly (string | undefined)[]).includes(valor) || !ID_BLOQUE.test(id)) {
    fallar(raiz, 'Árbol B');
    return;
  }
  const tipo = valor as TipoMultivia;
  const p = piezas(raiz, NOMBRES_LINEA[tipo]);
  const ancho = p?.vivo.querySelector<HTMLElement>('[data-arboles-lienzo="ancho"]') ?? null;
  const estrecho = p?.vivo.querySelector<HTMLElement>('[data-arboles-lienzo="estrecho"]') ?? null;
  const selector = p?.vivo.querySelector<HTMLSelectElement>('select[data-orden-tamano]') ?? null;
  const aviso = p?.vivo.querySelector<HTMLElement>('[data-orden-aviso]') ?? null;
  const ejemplos = EJEMPLOS_MULTIVIA[tipo];
  const inicial = ejemplos[0];
  if (
    p === undefined ||
    ancho === null ||
    estrecho === null ||
    selector === null ||
    aviso === null ||
    inicial === undefined
  ) {
    fallar(raiz, 'Árbol B');
    return;
  }
  let corrida = correr(tipo, inicial.m, inicial.claves, inicial.operaciones);
  // Los campos, con los datos del árbol pintado (el navegador pudo restaurar otros al recargar).
  p.entrada.value = inicial.claves.join(' ');
  selector.value = String(inicial.m);
  aviso.textContent = avisoOperaciones(inicial.operaciones, 1);
  // Las operaciones de un ejemplo viajan aparte (el formulario solo tiene claves y orden).
  let delEjemplo: readonly OperacionClave[] | null = null;
  let campoConError: HTMLInputElement | HTMLSelectElement = p.entrada;
  const punta = (modo: string) => `${id}-vivo-${modo}-punta`;

  const controles = prepararControles(raiz, p.vivo, {
    total: () => corrida.pasos.length - 1,
    pintar: (k) => {
      const paso = corrida.pasos[k];
      if (paso === undefined) {
        console.error(`Árbol B: no hay paso ${String(k)}.`);
        return;
      }
      p.cuenta.textContent = textoCuenta(k, corrida.pasos.length - 1);
      p.mensaje.textContent = paso.mensaje;
      pintarCodigo(p, paso.linea);
      ancho.replaceChildren(crearSvg(svgMultivia(paso, 'arriba', corrida.marco, punta('arriba'))));
      estrecho.replaceChildren(crearSvg(svgMultivia(paso, 'lado', corrida.marco, punta('lado'))));
      p.variables.textContent = textosMultivia(paso).variables;
    },
    datos: {
      validar: (texto) => {
        const r = validarDatosArbolMultivia(texto, selector.value);
        const extra = delEjemplo;
        delEjemplo = null;
        if (!r.ok) {
          campoConError = r.campo === 'orden' ? selector : p.entrada;
          return error<DatosArbolMultivia>(r.error);
        }
        return ok<DatosArbolMultivia>(
          extra === null ? r.valor : { ...r.valor, operaciones: extra },
        );
      },
      usar: (datos) => {
        // Si el motor lanzara, la corrida no cambia.
        corrida = correr(tipo, datos.m, datos.claves, datos.operaciones);
        selector.value = String(datos.m);
        aviso.textContent = avisoOperaciones(datos.operaciones, 1);
      },
      mostrar: (datos) => datos.claves.join(' '),
      campoConError: () => campoConError,
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }
  // Ejemplos: escriben las claves y el orden y envían (misma validación).
  for (const b of p.ejemplos) {
    b.addEventListener('click', () => {
      const k = Number(b.dataset['ordenEjemplo']);
      const ejemplo = Number.isSafeInteger(k) ? ejemplos[k] : undefined;
      if (ejemplo === undefined) return;
      p.entrada.value = ejemplo.claves.join(' ');
      selector.value = String(ejemplo.m);
      delEjemplo = ejemplo.operaciones;
      p.form.requestSubmit();
    });
  }
  raiz.dataset['montado'] = '';
}

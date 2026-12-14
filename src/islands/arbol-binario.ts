// Isla del árbol binario de búsqueda y del AVL (src/components/ArbolBinario.astro):
// paso a paso, reproducir, «Tus datos» (las claves con TOPES_ARBOL, la operación
// de la lista blanca y su clave, validados en validarDatosArbolBinario con los
// validadores de src/lib/validation.ts) y ejemplos. Pinta en cada lienzo el mismo
// dibujo que el build (src/lib/vista-arbol.ts → islands/svg.ts). La línea de
// ABB.cpp o AVL.cpp de cada paso se copia del <template> que dejó el build (nunca
// se arma HTML con texto).

import type { OperacionBinaria } from '../engines/arbol-comun.ts';
import { error, ok } from '../lib/validation.ts';
import {
  EJEMPLOS_BINARIO,
  MEDIDAS_ANCHO,
  MEDIDAS_ESTRECHO,
  NOMBRES_LINEA,
  TIPOS_BINARIO,
  avisoOperaciones,
  claveInicial,
  marcoBinario,
  pasosBinario,
  svgBinario,
  validarDatosArbolBinario,
  valorOperacion,
  vistaBinaria,
  type DatosArbolBinario,
  type MarcoBinario,
  type PasoBinario,
  type TipoBinario,
  type VistaBinaria,
} from '../lib/vista-arbol.ts';
import { textoCuenta } from '../lib/vista-ordenacion.ts';
import { fallar, piezas, pintarCodigo } from './comun-ordenacion.ts';
import { prepararControles } from './controles-recursion.ts';
import { crearSvg } from './svg.ts';

interface Corrida {
  readonly pasos: readonly PasoBinario[];
  readonly vistas: readonly VistaBinaria[];
  readonly marco: MarcoBinario;
}

function correr(
  tipo: TipoBinario,
  claves: readonly number[],
  ops: readonly OperacionBinaria[],
): Corrida {
  const pasos = pasosBinario(tipo, claves, ops);
  const vistas = pasos.map((_, k) => vistaBinaria(tipo, pasos, k));
  return { pasos, vistas, marco: marcoBinario(vistas) };
}

export function montarArbolBinario(raiz: HTMLElement): void {
  const valor = raiz.dataset['tipoArbol'];
  if (!(TIPOS_BINARIO as readonly (string | undefined)[]).includes(valor)) {
    fallar(raiz, 'Árbol binario');
    return;
  }
  const tipo = valor as TipoBinario;
  const p = piezas(raiz, NOMBRES_LINEA[tipo]);
  const ancho = p?.vivo.querySelector<HTMLElement>('[data-arboles-lienzo="ancho"]') ?? null;
  const estrecho = p?.vivo.querySelector<HTMLElement>('[data-arboles-lienzo="estrecho"]') ?? null;
  const operacion =
    p?.vivo.querySelector<HTMLSelectElement>('select[data-orden-operacion]') ?? null;
  const campoClave = p?.vivo.querySelector<HTMLInputElement>('input[data-orden-buscado]') ?? null;
  const aviso = p?.vivo.querySelector<HTMLElement>('[data-orden-aviso]') ?? null;
  const ejemplos = EJEMPLOS_BINARIO[tipo];
  const inicial = ejemplos[0];
  if (
    p === undefined ||
    ancho === null ||
    estrecho === null ||
    operacion === null ||
    campoClave === null ||
    aviso === null ||
    inicial === undefined
  ) {
    fallar(raiz, 'Árbol binario');
    return;
  }
  let corrida = correr(tipo, inicial.claves, inicial.operaciones);
  // Los campos, con los datos del árbol pintado (el navegador pudo restaurar otros al recargar).
  const escribirCampos = (claves: readonly number[], ops: readonly OperacionBinaria[]) => {
    p.entrada.value = claves.join(' ');
    operacion.value = valorOperacion(ops);
    campoClave.value = String(claveInicial(claves, ops));
  };
  escribirCampos(inicial.claves, inicial.operaciones);
  aviso.textContent = avisoOperaciones(inicial.operaciones, 2);
  // Un ejemplo con varias operaciones: el formulario no puede escribirlas, viajan aparte.
  let delEjemplo: readonly OperacionBinaria[] | null = null;
  // El campo que falló la última validación.
  let campoConError: HTMLInputElement | HTMLSelectElement = p.entrada;

  const controles = prepararControles(raiz, p.vivo, {
    total: () => corrida.pasos.length - 1,
    pintar: (k) => {
      const paso = corrida.pasos[k];
      const vista = corrida.vistas[k];
      if (paso === undefined || vista === undefined) {
        console.error(`Árbol binario: no hay paso ${String(k)}.`);
        return;
      }
      p.cuenta.textContent = textoCuenta(k, corrida.pasos.length - 1);
      p.mensaje.textContent = paso.mensaje;
      pintarCodigo(p, paso.linea);
      ancho.replaceChildren(crearSvg(svgBinario(vista, corrida.marco, MEDIDAS_ANCHO)));
      estrecho.replaceChildren(crearSvg(svgBinario(vista, corrida.marco, MEDIDAS_ESTRECHO)));
      p.variables.textContent = vista.variables;
    },
    datos: {
      validar: (texto) => {
        const r = validarDatosArbolBinario(texto, operacion.value, campoClave.value);
        const extra = delEjemplo;
        delEjemplo = null;
        if (!r.ok) {
          campoConError = { claves: p.entrada, operacion, clave: campoClave, orden: p.entrada }[
            r.campo
          ];
          return error<DatosArbolBinario>(r.error);
        }
        return ok<DatosArbolBinario>(extra === null ? r.valor : { ...r.valor, operaciones: extra });
      },
      usar: (datos) => {
        // Si el motor lanzara, la corrida no cambia.
        corrida = correr(tipo, datos.claves, datos.operaciones);
        aviso.textContent = avisoOperaciones(datos.operaciones, 2);
      },
      mostrar: (datos) => datos.claves.join(' '),
      campoConError: () => campoConError,
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }
  // Ejemplos: escriben los campos y envían (misma validación); sus operaciones viajan aparte.
  for (const b of p.ejemplos) {
    b.addEventListener('click', () => {
      const k = Number(b.dataset['ordenEjemplo']);
      const ejemplo = Number.isSafeInteger(k) ? ejemplos[k] : undefined;
      if (ejemplo === undefined) return;
      escribirCampos(ejemplo.claves, ejemplo.operaciones);
      delEjemplo = ejemplo.operaciones;
      p.form.requestSubmit();
    });
  }
  raiz.dataset['montado'] = '';
}

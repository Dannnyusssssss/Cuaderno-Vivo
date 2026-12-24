// Lo elegido en el árbol del cambio de monedas (src/islands/arbol-cambio.ts): la
// forma de buscar, el conjunto de monedas y el monto. Separa lo aplicado (lo que
// está dibujado) de lo que marcan los selectores sin «Usar» todavía, para que los
// controles nunca contradigan al árbol. Sin DOM: la isla solo escribe lo que esto dice.

import {
  CONJUNTOS_CAMBIO,
  arbolDeCambio,
  esFormaCambio,
  type ArbolCambio,
  type ConjuntoCambio,
  type FormaCambio,
} from '../engines/arbol-cambio.ts';
import { validarConjuntoMonedas, validarMontoCambio, type Resultado } from './validation.ts';

/** Lo que deben mostrar los dos selectores y el tope escrito. */
export interface SelectoresCambio {
  readonly conjunto: ConjuntoCambio['id'];
  readonly montos: readonly number[];
  readonly monto: number;
  readonly tope: string;
}

export interface DatosCambio {
  readonly conjunto: ConjuntoCambio;
  readonly monto: number;
}

export type CampoCambio = 'monedas' | 'monto';

/** Los selectores para un conjunto: solo sus montos; uno mayor baja al más alto que cabe. */
export function selectoresDeCambio(conjunto: ConjuntoCambio, monto: number): SelectoresCambio {
  return {
    conjunto: conjunto.id,
    montos: Array.from({ length: conjunto.montoMax }, (_, i) => i + 1),
    monto: Math.min(monto, conjunto.montoMax),
    tope: `(de 1 a ${String(conjunto.montoMax)})`,
  };
}

export interface EleccionCambio {
  /** El árbol de lo aplicado. */
  readonly arbol: () => ArbolCambio;
  /** Los selectores de lo aplicado. */
  readonly aplicados: () => SelectoresCambio;
  /** Cambió «Monedas»: qué ofrece «Monto» (undefined si el texto no está en la lista). */
  readonly alCambiarMonedas: (monedas: unknown, monto: unknown) => SelectoresCambio | undefined;
  /** El borde de «Usar»; si falla, `campo` dice qué selector. */
  readonly validar: (
    monedas: unknown,
    monto: unknown,
  ) => { readonly resultado: Resultado<DatosCambio>; readonly campo: CampoCambio };
  readonly usar: (datos: DatosCambio) => void;
  /** Cambia la forma sin tocar los datos aplicados; false si no está en la lista o ya era esa. */
  readonly cambiarForma: (forma: unknown) => boolean;
}

/** undefined si algo de lo inicial no está en la lista blanca. */
export function crearEleccionCambio(
  forma: unknown,
  monedas: unknown,
  monto: unknown,
): EleccionCambio | undefined {
  const inicial = validarCambio(monedas, monto).resultado;
  if (!esFormaCambio(forma) || !inicial.ok) return undefined;
  let actual: FormaCambio = forma;
  let datos = inicial.valor;
  const generar = (f: FormaCambio, d: DatosCambio) => arbolDeCambio(f, d.conjunto.id, d.monto);
  let arbol = generar(actual, datos);
  return {
    arbol: () => arbol,
    aplicados: () => selectoresDeCambio(datos.conjunto, datos.monto),
    alCambiarMonedas: (textoMonedas, textoMonto) => {
      const c = validarConjuntoMonedas(textoMonedas, CONJUNTOS_CAMBIO);
      if (!c.ok) return undefined;
      // Lo marcado en «Monto» se conserva si está en alguna de las listas; si no, lo aplicado.
      const tope = Math.max(...CONJUNTOS_CAMBIO.map((k) => k.montoMax));
      const m = validarMontoCambio(textoMonto, tope);
      return selectoresDeCambio(c.valor, m.ok ? m.valor : datos.monto);
    },
    validar: validarCambio,
    usar: (nuevos) => {
      // Primero se genera: si el motor no lo acepta, lo aplicado queda como estaba.
      arbol = generar(actual, nuevos);
      datos = nuevos;
    },
    cambiarForma: (nueva) => {
      if (!esFormaCambio(nueva) || nueva === actual) return false;
      arbol = generar(nueva, datos);
      actual = nueva;
      return true;
    },
  };
}

function validarCambio(
  monedas: unknown,
  monto: unknown,
): { resultado: Resultado<DatosCambio>; campo: CampoCambio } {
  const c = validarConjuntoMonedas(monedas, CONJUNTOS_CAMBIO);
  if (!c.ok) return { resultado: c, campo: 'monedas' };
  const conjunto = c.valor;
  const m = validarMontoCambio(monto, conjunto.montoMax);
  if (!m.ok) return { resultado: m, campo: 'monto' };
  return { resultado: { ok: true, valor: { conjunto, monto: m.valor } }, campo: 'monto' };
}

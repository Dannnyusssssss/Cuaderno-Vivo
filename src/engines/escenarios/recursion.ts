// Escenarios de recursión del simulador de memoria (1.2; DOMAIN.md §6): la pila
// de llamadas con un marco por llamada, su línea de retorno y el valor devuelto
// que viaja al marco que llamó. Factorial y potencia, con sus topes (decisión del
// usuario, Hito 4: n ≤ 8, para que la pila quepa y los valores no se desborden).
//
// Las líneas del código no se fijan aquí: las recibe cada escenario, porque el
// ejercicio de cpp/ llega con la unidad 1.2; allí un test comprueba que cada
// línea contiene lo que se espera, como en el intercambio.

import type { Escenario, Operacion } from '../memoria.ts';

/** Topes de «tus datos». |base| ≤ 5: 5⁸ = 390 625 cabe en el tope de valores del motor. */
export const TOPES_RECURSION = {
  factorial: { min: 0, max: 8 },
  potencia: { baseMin: -5, baseMax: 5, exponenteMin: 0, exponenteMax: 8 },
} as const;

/** Líneas del archivo que se muestra (`factorial` o `potencia` entera) y la de la llamada en main.cpp. */
export interface LineasRecursion {
  /** Cuántas líneas tiene el código que se muestra. */
  readonly total: number;
  /** `int factorial(int n) {` */
  readonly cabecera: number;
  /** `if (n <= 1) {` (o `if (exponente == 0) {`) */
  readonly condicion: number;
  /** `return 1;` */
  readonly base: number;
  /** `return n * factorial(n - 1);` */
  readonly recursivo: number;
  /** Línea de main.cpp con `int r = factorial(n);` (a donde vuelve la primera llamada). */
  readonly llamadaMain: number;
}

function comprobarRango(n: number, min: number, max: number, que: string): void {
  if (!Number.isSafeInteger(n) || n < min || n > max) {
    throw new Error(`${que}: va de ${String(min)} a ${String(max)}.`);
  }
}

/**
 * `int r = factorial(n);` con n de 0 a 8. Cada llamada apila un marco; el caso
 * base devuelve 1 y cada marco devuelve n · lo recibido, hasta llegar a r.
 */
export function escenarioFactorial(n: number, lineas: LineasRecursion): Escenario {
  const { min, max } = TOPES_RECURSION.factorial;
  comprobarRango(n, min, max, 'factorial');
  const ops: Operacion[] = [
    {
      op: 'nota',
      linea: lineas.cabecera,
      mensaje: `main llama a factorial(${String(n)}) en su línea ${String(lineas.llamadaMain)}: int r = factorial(${String(n)});`,
    },
  ];
  // Bajada: una llamada por cada k, de n hasta el caso base (k ≤ 1), que corta el bucle.
  for (let k = n; ; k--) {
    ops.push({
      op: 'llamar',
      linea: lineas.cabecera,
      funcion: 'factorial',
      etiqueta: `factorial(${String(k)})`,
      vuelveA: k === n ? lineas.llamadaMain : lineas.recursivo,
      parametros: [{ nombre: 'n', tipo: 'int', valor: { entero: k } }],
    });
    if (k <= 1) {
      ops.push({
        op: 'nota',
        linea: lineas.condicion,
        mensaje: `¿n <= 1? Sí, n vale ${String(k)}: es el caso base. Aquí la recursión deja de bajar.`,
      });
      break;
    }
    ops.push({
      op: 'nota',
      linea: lineas.condicion,
      mensaje: `¿n <= 1? No, n vale ${String(k)}. Para calcular ${String(k)} · factorial(${String(k - 1)}) primero hay que llamar a factorial(${String(k - 1)}).`,
    });
  }
  // Subida: el caso base devuelve 1; cada marco multiplica y devuelve.
  let acumulado = 1;
  for (let k = Math.min(n, 1); k <= n; k++) {
    if (k <= 1) {
      ops.push({ op: 'devolver', linea: lineas.base, valor: { entero: 1 } });
    } else {
      const recibido = acumulado;
      acumulado = k * recibido;
      ops.push({
        op: 'devolver',
        linea: lineas.recursivo,
        valor: { entero: acumulado },
        mensaje: `factorial(${String(k)}) ya tiene lo que esperaba: ${String(k)} · ${String(recibido)} = ${String(acumulado)}. Lo devuelve.`,
      });
    }
    ops.push(
      k === n
        ? { op: 'volver', linea: k <= 1 ? lineas.base : lineas.recursivo, declara: 'r' }
        : { op: 'volver', linea: k <= 1 ? lineas.base : lineas.recursivo },
    );
  }
  return { lineas: lineas.total, funcion: 'main', operaciones: ops };
}

/**
 * `int r = potencia(base, exponente);` con |base| ≤ 5 y exponente de 0 a 8:
 * potencia(b, e) = b · potencia(b, e − 1), con potencia(b, 0) = 1.
 */
export function escenarioPotencia(
  base: number,
  exponente: number,
  lineas: LineasRecursion,
): Escenario {
  const t = TOPES_RECURSION.potencia;
  comprobarRango(base, t.baseMin, t.baseMax, 'potencia (base)');
  comprobarRango(exponente, t.exponenteMin, t.exponenteMax, 'potencia (exponente)');
  const b = String(base);
  const ops: Operacion[] = [
    {
      op: 'nota',
      linea: lineas.cabecera,
      mensaje: `main llama a potencia(${b}, ${String(exponente)}) en su línea ${String(lineas.llamadaMain)}.`,
    },
  ];
  for (let e = exponente; e >= 0; e--) {
    ops.push({
      op: 'llamar',
      linea: lineas.cabecera,
      funcion: 'potencia',
      etiqueta: `potencia(${b}, ${String(e)})`,
      vuelveA: e === exponente ? lineas.llamadaMain : lineas.recursivo,
      parametros: [
        { nombre: 'base', tipo: 'int', valor: { entero: base } },
        { nombre: 'exponente', tipo: 'int', valor: { entero: e } },
      ],
    });
    ops.push({
      op: 'nota',
      linea: lineas.condicion,
      mensaje:
        e === 0
          ? '¿exponente == 0? Sí: es el caso base, cualquier número elevado a 0 vale 1.'
          : `¿exponente == 0? No, vale ${String(e)}: primero hay que calcular potencia(${b}, ${String(e - 1)}).`,
    });
  }
  let acumulado = 1;
  for (let e = 0; e <= exponente; e++) {
    if (e === 0) {
      ops.push({ op: 'devolver', linea: lineas.base, valor: { entero: 1 } });
    } else {
      const recibido = acumulado;
      acumulado = base * recibido;
      ops.push({
        op: 'devolver',
        linea: lineas.recursivo,
        valor: { entero: acumulado },
        mensaje: `potencia(${b}, ${String(e)}) ya tiene lo que esperaba: ${b} · ${String(recibido)} = ${String(acumulado)}. Lo devuelve.`,
      });
    }
    ops.push(
      e === exponente
        ? { op: 'volver', linea: e === 0 ? lineas.base : lineas.recursivo, declara: 'r' }
        : { op: 'volver', linea: e === 0 ? lineas.base : lineas.recursivo },
    );
  }
  return { lineas: lineas.total, funcion: 'main', operaciones: ops };
}

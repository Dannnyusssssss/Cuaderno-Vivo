// Escenarios de recursión del simulador de memoria (1.2; DOMAIN.md §6): la pila
// de llamadas con un marco por llamada, su línea de retorno y el valor devuelto
// que viaja al marco que llamó. Factorial y potencia, con sus topes (decisión del
// usuario, Hito 4: n ≤ 8, para que la pila quepa y los valores no se desborden),
// y la trampa de olvidar el caso base (la pila crece sin fin).
//
// El código que se muestra es la función de FactorialPotencia.cpp del ejercicio
// «factorial-potencia»; la llamada está en su main.cpp. Un test comprueba que
// cada línea contiene lo que se espera y que el resultado es el del caso 1.

import { ErrorEscenario, type Escenario, type Operacion } from '../memoria.ts';

/** Topes de «tus datos». |base| ≤ 5: 5⁸ = 390 625 cabe en el tope de valores del motor. */
export const TOPES_RECURSION = {
  factorial: { min: 0, max: 8 },
  potencia: { baseMin: -5, baseMax: 5, exponenteMin: 0, exponenteMax: 8 },
} as const;

/** Líneas del archivo que se muestra (`factorial` o `potencia` entera) y la de la llamada en main.cpp. */
export interface LineasRecursion {
  /** Cuántas líneas tiene el código (la última línea que se muestra). */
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
  /** La variable de main que recibe el resultado (`r` en `int r = factorial(n);`). */
  readonly variable: string;
}

/** El ejercicio de cpp/ que muestran los escenarios. */
export const EJERCICIO_FACTORIAL_POTENCIA =
  'estructura-de-datos/1-2-recursividad/factorial-potencia';

/** factorial entera en FactorialPotencia.cpp; la llamada, en main.cpp. */
export const LINEAS_FACTORIAL: LineasRecursion = {
  total: 10,
  cabecera: 3,
  condicion: 5,
  base: 6,
  recursivo: 9,
  llamadaMain: 38,
  variable: 'r',
};

/** potencia entera en FactorialPotencia.cpp; la llamada, en main.cpp. */
export const LINEAS_POTENCIA: LineasRecursion = {
  total: 19,
  cabecera: 12,
  condicion: 14,
  base: 15,
  recursivo: 18,
  llamadaMain: 48,
  variable: 'p',
};

/** Tramos del archivo que se muestran (la función entera). */
export const CODIGO_FACTORIAL = {
  ejercicio: EJERCICIO_FACTORIAL_POTENCIA,
  archivo: 'FactorialPotencia.cpp',
  desde: LINEAS_FACTORIAL.cabecera,
  hasta: LINEAS_FACTORIAL.total,
} as const;

export const CODIGO_POTENCIA = {
  ejercicio: EJERCICIO_FACTORIAL_POTENCIA,
  archivo: 'FactorialPotencia.cpp',
  desde: LINEAS_POTENCIA.cabecera,
  hasta: LINEAS_POTENCIA.total,
} as const;

/** Lo que debe contener cada línea (de FactorialPotencia.cpp y de main.cpp). */
export const TEXTO_LINEAS_RECURSION = {
  cpp: {
    3: 'int factorial(int n) {',
    5: 'if (n <= 1) {',
    6: 'return 1;',
    9: 'return n * factorial(n - 1);',
    10: '}',
    12: 'int potencia(int base, int exponente) {',
    14: 'if (exponente == 0) {',
    15: 'return 1;',
    18: 'return base * potencia(base, exponente - 1);',
    19: '}',
  },
  main: {
    38: 'int r = factorial(n);',
    48: 'int p = potencia(base, exponente);',
  },
} as const;

/** «Tus datos» de factorial: n (el valor del caso 1 por defecto). */
export const DATOS_FACTORIAL = {
  cantidad: 1,
  min: TOPES_RECURSION.factorial.min,
  max: TOPES_RECURSION.factorial.max,
  porDefecto: [4] as const,
  porValor: [{ nombre: 'n', ...TOPES_RECURSION.factorial }] as const,
} as const;

/** «Tus datos» de potencia: base y exponente, cada uno con su rango. */
export const DATOS_POTENCIA = {
  cantidad: 2,
  min: TOPES_RECURSION.potencia.baseMin,
  max: TOPES_RECURSION.potencia.exponenteMax,
  porDefecto: [2, 5] as const,
  porValor: [
    {
      nombre: 'base',
      min: TOPES_RECURSION.potencia.baseMin,
      max: TOPES_RECURSION.potencia.baseMax,
    },
    {
      nombre: 'exponente',
      min: TOPES_RECURSION.potencia.exponenteMin,
      max: TOPES_RECURSION.potencia.exponenteMax,
    },
  ] as const,
} as const;

function comprobarRango(n: number, min: number, max: number, que: string): void {
  if (!Number.isSafeInteger(n) || n < min || n > max) {
    throw new ErrorEscenario(`${que}: va de ${String(min)} a ${String(max)}.`);
  }
}

/**
 * `int r = factorial(n);` con n de 0 a 8. Cada llamada apila un marco; el caso
 * base devuelve 1 y cada marco devuelve n · lo recibido, hasta llegar a r.
 */
export function escenarioFactorial(n: number, lineas: LineasRecursion): Escenario {
  const { min, max } = TOPES_RECURSION.factorial;
  comprobarRango(n, min, max, 'factorial');
  const v = lineas.variable;
  const ops: Operacion[] = [
    {
      op: 'nota',
      linea: lineas.cabecera,
      mensaje: `main llama a factorial(${String(n)}) en su línea ${String(lineas.llamadaMain)}: int ${v} = factorial(n); con n = ${String(n)}.`,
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
        ? { op: 'volver', linea: k <= 1 ? lineas.base : lineas.recursivo, declara: v }
        : { op: 'volver', linea: k <= 1 ? lineas.base : lineas.recursivo },
    );
  }
  return { lineas: lineas.total, funcion: 'main', operaciones: ops };
}

/**
 * `int p = potencia(base, exponente);` con |base| ≤ 5 y exponente de 0 a 8:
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
      mensaje: `main llama a potencia(${b}, ${String(exponente)}) en su línea ${String(lineas.llamadaMain)}: int ${lineas.variable} = potencia(base, exponente);`,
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
        ? {
            op: 'volver',
            linea: e === 0 ? lineas.base : lineas.recursivo,
            declara: lineas.variable,
          }
        : { op: 'volver', linea: e === 0 ? lineas.base : lineas.recursivo },
    );
  }
  return { lineas: lineas.total, funcion: 'main', operaciones: ops };
}

// ---------------------------------------------------------------------------
// Trampa: factorial sin caso base

/** Código propio de la trampa: factorial sin el if del caso base. */
export const CODIGO_SIN_CASO_BASE = [
  '// factorial SIN caso base: nada detiene la recursion',
  'int factorial(int n) {',
  '    return n * factorial(n - 1);',
  '}',
  '// en main: int r = factorial(3);',
] as const;

/** Llamadas que se dibujan antes de cortar (la pila del motor admite 16 marcos). */
export const LLAMADAS_SIN_CASO_BASE = 8;

/**
 * factorial(3) sin caso base: cada marco llama al siguiente con n − 1 (3, 2, 1,
 * 0, −1…) y ninguno vuelve. Tras unas cuantas llamadas se corta con la
 * explicación: en el programa real la pila se llena y el programa se cae.
 */
export function escenarioSinCasoBase(): Escenario {
  const ops: Operacion[] = [
    {
      op: 'nota',
      linea: 5,
      mensaje:
        'main llama a factorial(3). Este factorial no tiene caso base: siempre se vuelve a llamar.',
    },
  ];
  for (let i = 0; i < LLAMADAS_SIN_CASO_BASE; i++) {
    const k = 3 - i;
    ops.push(
      {
        op: 'llamar',
        linea: 2,
        funcion: 'factorial',
        etiqueta: `factorial(${String(k)})`,
        vuelveA: i === 0 ? 5 : 3,
        parametros: [{ nombre: 'n', tipo: 'int', valor: { entero: k } }],
      },
      {
        op: 'nota',
        linea: 3,
        mensaje:
          k === 1
            ? 'n vale 1 y aquí debería parar, pero no hay if: llama a factorial(0).'
            : k === 0
              ? 'n vale 0: sigue llamando con -1. Ya pasó el lugar donde debía parar y n solo se aleja.'
              : `n vale ${String(k)}: para calcular n · factorial(${String(k - 1)}) se llama otra vez. Ningún marco ha devuelto nada.`,
      },
    );
  }
  ops.push({
    op: 'nota',
    linea: 3,
    mensaje: `Y así sin fin: cada llamada apila un marco y ninguna vuelve. La pila es pequeña: tras miles de marcos se llena (desbordamiento de pila, stack overflow) y el programa se cae. Aquí se corta en ${String(LLAMADAS_SIN_CASO_BASE)} llamadas.`,
  });
  return { lineas: CODIGO_SIN_CASO_BASE.length, funcion: 'main', operaciones: ops };
}

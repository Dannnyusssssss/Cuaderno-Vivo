// Escenario «contar-ciclos» del simulador de memoria (3.2.2; DOMAIN.md §3): una
// función que cuenta en `ops` cuántas veces corre el cuerpo de su ciclo, paso a
// paso, para ver crecer la cuenta con n. Tres formas: un ciclo (n vueltas), dos
// anidados (n · n) y uno que parte k a la mitad (⌊log₂ n⌋ vueltas).
//
// El código que se muestra es la función de Conteo.cpp (ejercicio
// «3-2-analisis/conteo»); la llamada está en su main.cpp. Las líneas llegan
// como parámetro (`LineasConteo`): un test comprueba, con el archivo real, que
// cada una contiene lo que dice TEXTO_CONTEO.
//
// Topes de «tus datos» (decisión del usuario, Hito 10): n de 1 a 5 en las dos
// primeras (los dos ciclos de 5 son 25 vueltas y caben en las 200 operaciones
// del motor) y de 1 a 64 en `mitades` (64 se parte 6 veces).

import { ErrorEscenario, type Escenario, type Operacion } from '../memoria.ts';

export const FORMAS_CONTEO = ['lineal', 'cuadratica', 'mitades'] as const;
export type FormaConteo = (typeof FORMAS_CONTEO)[number];

export const TOPES_CONTEO: Readonly<
  Record<FormaConteo, { readonly min: number; readonly max: number }>
> = {
  lineal: { min: 1, max: 5 },
  cuadratica: { min: 1, max: 5 },
  mitades: { min: 1, max: 64 },
};

/** Lo que vale n si el estudiante no cambia nada. */
const POR_DEFECTO: Readonly<Record<FormaConteo, number>> = {
  lineal: 4,
  cuadratica: 3,
  mitades: 16,
};

/** «Tus datos» de cada forma: solo n, con su rango. */
export function datosConteo(forma: FormaConteo) {
  const { min, max } = TOPES_CONTEO[forma];
  return {
    cantidad: 1,
    min,
    max,
    porDefecto: [POR_DEFECTO[forma]] as const,
    porValor: [{ nombre: 'n', min, max }] as const,
  } as const;
}

/** Líneas de la función que se muestra (números del archivo) y la llamada en main.cpp. */
export interface LineasConteo {
  /** La última línea que se muestra (la `}` de la función). */
  readonly total: number;
  /** `int lineal(int n) {` */
  readonly cabecera: number;
  /** `int ops = 0;` */
  readonly contador: number;
  /** El `for` de fuera (en `mitades`, el único). */
  readonly externo: number;
  /** El `for` de dentro: solo en `cuadratica`. */
  readonly interno?: number;
  /** `ops++;` */
  readonly cuerpo: number;
  /** `return ops;` */
  readonly retorno: number;
  /** Línea de main.cpp con `int r = lineal(n);`. */
  readonly llamadaMain: number;
  /** La variable de main que recibe el resultado. */
  readonly variable: string;
}

/** Lo que debe contener cada línea de Conteo.cpp, por forma (el C++ se escribe con esto). */
export const TEXTO_CONTEO: Readonly<
  Record<FormaConteo, Readonly<Partial<Record<keyof LineasConteo, string>>>>
> = {
  lineal: {
    cabecera: 'int lineal(int n) {',
    contador: 'int ops = 0;',
    externo: 'for (int i = 0; i < n; i++) {',
    cuerpo: 'ops++;',
    retorno: 'return ops;',
  },
  cuadratica: {
    cabecera: 'int cuadratica(int n) {',
    contador: 'int ops = 0;',
    externo: 'for (int i = 0; i < n; i++) {',
    interno: 'for (int j = 0; j < n; j++) {',
    cuerpo: 'ops++;',
    retorno: 'return ops;',
  },
  mitades: {
    cabecera: 'int mitades(int n) {',
    contador: 'int ops = 0;',
    externo: 'for (int k = n; k > 1; k = k / 2) {',
    cuerpo: 'ops++;',
    retorno: 'return ops;',
  },
};

/** El ejercicio de cpp/ que muestra el escenario. */
export const EJERCICIO_CONTEO = 'estructura-de-datos/3-2-analisis/conteo';

/**
 * Líneas de cada función en Conteo.cpp y de su llamada en main.cpp
 * (`int vueltas = lineal(n);`). Un test comprueba que cada una dice lo de TEXTO_CONTEO.
 */
export const LINEAS_CONTEO: Readonly<Record<FormaConteo, LineasConteo>> = {
  lineal: {
    total: 9,
    cabecera: 3,
    contador: 4,
    externo: 5,
    cuerpo: 6,
    retorno: 8,
    llamadaMain: 68,
    variable: 'vueltas',
  },
  cuadratica: {
    total: 19,
    cabecera: 11,
    contador: 12,
    externo: 13,
    interno: 14,
    cuerpo: 15,
    retorno: 18,
    llamadaMain: 71,
    variable: 'vueltas',
  },
  mitades: {
    total: 27,
    cabecera: 21,
    contador: 22,
    externo: 23,
    cuerpo: 24,
    retorno: 26,
    llamadaMain: 74,
    variable: 'vueltas',
  },
};

/** El tramo de Conteo.cpp que se muestra: la función entera. */
export function codigoConteo(forma: FormaConteo) {
  return {
    tipo: 'archivo',
    ejercicio: EJERCICIO_CONTEO,
    archivo: 'Conteo.cpp',
    desde: LINEAS_CONTEO[forma].cabecera,
    hasta: LINEAS_CONTEO[forma].total,
  } as const;
}

/** Las vueltas del cuerpo: n, n · n y ⌊log₂ n⌋ (lo que debe devolver la función). */
export function vueltasConteo(forma: FormaConteo, n: number): number {
  comprobarN(forma, n);
  if (forma === 'lineal') return n;
  if (forma === 'cuadratica') return n * n;
  let vueltas = 0;
  for (let k = n; k > 1; k = Math.floor(k / 2)) vueltas++;
  return vueltas;
}

function comprobarN(forma: FormaConteo, n: number): void {
  const { min, max } = TOPES_CONTEO[forma];
  if (!Number.isSafeInteger(n) || n < min || n > max) {
    throw new ErrorEscenario(`${forma}: n va de ${String(min)} a ${String(max)}.`);
  }
}

const veces = (k: number) => (k === 1 ? '1 vez' : `${String(k)} veces`);

/** Un `for (int x = 0; x < n; x++)`: declara x, mira la condición y corre `cuerpo` n veces. */
function cicloHastaN(
  ops: Operacion[],
  x: string,
  n: number,
  linea: number,
  cuerpo: (vuelta: number) => void,
  donde: string,
): void {
  const N = String(n);
  ops.push(
    { op: 'declarar', linea, nombre: x, tipo: 'int', valor: { entero: 0 }, agrupar: true },
    {
      op: 'nota',
      linea,
      mensaje: `El for ${donde}empieza con ${x} = 0. ¿${x} < n? 0 < ${N}: sí, entra al cuerpo.`,
    },
  );
  for (let v = 0; v < n; v++) {
    cuerpo(v);
    const siguiente = v + 1;
    const S = String(siguiente);
    ops.push(
      { op: 'asignar', linea, nombre: x, valor: { entero: siguiente }, agrupar: true },
      {
        op: 'nota',
        linea,
        mensaje:
          siguiente < n
            ? `${x}++ deja ${x} en ${S}. ¿${S} < ${N}? Sí: otra vuelta.`
            : `${x}++ deja ${x} en ${S}. ¿${S} < ${N}? No: el for ${donde}termina. Su cuerpo corrió ${veces(n)}, y la condición se miró ${String(n + 1)}: una más, la que sale.`,
      },
    );
  }
  ops.push({ op: 'fuera', linea, nombre: x, agrupar: true });
}

/**
 * `int r = lineal(n);` (o `cuadratica`, `mitades`): `ops` empieza en 0 y suma 1
 * cada vez que corre el cuerpo; al final la función devuelve la cuenta.
 */
export function escenarioConteo(forma: FormaConteo, n: number, lineas: LineasConteo): Escenario {
  comprobarN(forma, n);
  if (forma === 'cuadratica' && lineas.interno === undefined) {
    throw new ErrorEscenario('cuadratica: falta la línea del for de dentro.');
  }
  const N = String(n);
  const ops: Operacion[] = [
    {
      op: 'nota',
      linea: lineas.cabecera,
      mensaje: `main llama a ${forma}(${N}) en su línea ${String(lineas.llamadaMain)}: int ${lineas.variable} = ${forma}(n); con n = ${N}. La función cuenta en ops cuántas veces corre su cuerpo.`,
    },
    {
      op: 'llamar',
      linea: lineas.cabecera,
      funcion: forma,
      etiqueta: `${forma}(${N})`,
      vuelveA: lineas.llamadaMain,
      parametros: [{ nombre: 'n', tipo: 'int', valor: { entero: n } }],
    },
    { op: 'declarar', linea: lineas.contador, nombre: 'ops', tipo: 'int', valor: { entero: 0 } },
  ];
  let cuenta = 0;
  const sumar = () => {
    cuenta++;
    ops.push({ op: 'asignar', linea: lineas.cuerpo, nombre: 'ops', valor: { entero: cuenta } });
  };

  if (forma === 'lineal') {
    cicloHastaN(ops, 'i', n, lineas.externo, sumar, '');
  } else if (forma === 'cuadratica') {
    const interno = lineas.interno ?? lineas.externo;
    cicloHastaN(
      ops,
      'i',
      n,
      lineas.externo,
      () => {
        cicloHastaN(ops, 'j', n, interno, sumar, 'de dentro ');
      },
      'de fuera ',
    );
  } else {
    // for (int k = n; k > 1; k = k / 2)
    const L = lineas.externo;
    ops.push(
      { op: 'declarar', linea: L, nombre: 'k', tipo: 'int', valor: { entero: n }, agrupar: true },
      {
        op: 'nota',
        linea: L,
        mensaje:
          n > 1
            ? `El for empieza con k = n = ${N}. ¿k > 1? ${N} > 1: sí, entra al cuerpo.`
            : `El for empieza con k = n = 1. ¿k > 1? No: el cuerpo no corre ni una vez.`,
      },
    );
    for (let k = n; k > 1;) {
      sumar();
      const mitad = Math.floor(k / 2);
      const resto = k % 2 === 1 ? ' (la división entre enteros descarta el resto)' : '';
      ops.push(
        { op: 'asignar', linea: L, nombre: 'k', valor: { entero: mitad }, agrupar: true },
        {
          op: 'nota',
          linea: L,
          mensaje:
            mitad > 1
              ? `k = k / 2 deja k en ${String(mitad)}${resto}. ¿${String(mitad)} > 1? Sí: otra vuelta.`
              : `k = k / 2 deja k en ${String(mitad)}${resto}. ¿${String(mitad)} > 1? No: el for termina tras ${veces(cuenta)}.`,
        },
      );
      k = mitad;
    }
    ops.push({ op: 'fuera', linea: L, nombre: 'k', agrupar: true });
  }

  const esperado = vueltasConteo(forma, n);
  if (cuenta !== esperado) throw new ErrorEscenario(`${forma}: la cuenta no cuadra.`);
  const porque =
    forma === 'lineal'
      ? `tantas como n`
      : forma === 'cuadratica'
        ? `n · n = ${N} · ${N}: por cada vuelta de fuera, n de dentro`
        : `las veces que ${N} se parte a la mitad antes de llegar a 1, log₂ de n redondeado hacia abajo`;
  ops.push(
    {
      op: 'devolver',
      linea: lineas.retorno,
      valor: { variable: 'ops' },
      mensaje: `${forma}(${N}) devuelve ops = ${String(cuenta)}: el cuerpo corrió ${veces(cuenta)}, ${porque}.`,
    },
    { op: 'volver', linea: lineas.retorno, declara: lineas.variable },
  );
  return { lineas: lineas.total, funcion: 'main', operaciones: ops };
}

// ---------------------------------------------------------------------------
// «¿Y si multiplico dos ciclos seguidos?» (la trampa de la 3.2: dos ciclos de n
// en secuencia se dan por n · n). El código es propio, con n fijo: la cuenta
// muestra que en secuencia los costos se suman.

/** Dos ciclos de n, uno después del otro; la llamada de main va en un comentario. */
export const CODIGO_SECUENCIA = [
  '// Dos ciclos de n, uno despues del otro (no uno dentro del otro)',
  'int secuencia(int n) {',
  '    int ops = 0;',
  '    for (int i = 0; i < n; i++) {',
  '        ops++;',
  '    }',
  '    for (int j = 0; j < n; j++) {',
  '        ops++;',
  '    }',
  '    return ops;',
  '}',
  '// en main: int vueltas = secuencia(4);',
] as const;

/** El n de la trampa: 4 + 4 = 8 vueltas frente a las 16 de n · n. */
export const N_SECUENCIA = 4;

/** secuencia(4): cada ciclo suma n a ops; al final, 2n = 8, no n · n = 16. */
export function escenarioSecuencia(): Escenario {
  const n = N_SECUENCIA;
  const N = String(n);
  const ops: Operacion[] = [
    {
      op: 'nota',
      linea: 2,
      mensaje: `main llama a secuencia(${N}). Tiene dos ciclos de n vueltas: ¿son n · n = ${String(n * n)}? Cuenta y lo ves.`,
    },
    {
      op: 'llamar',
      linea: 2,
      funcion: 'secuencia',
      etiqueta: `secuencia(${N})`,
      vuelveA: 12,
      parametros: [{ nombre: 'n', tipo: 'int', valor: { entero: n } }],
    },
    { op: 'declarar', linea: 3, nombre: 'ops', tipo: 'int', valor: { entero: 0 } },
  ];
  let cuenta = 0;
  const sumarEn = (linea: number) => () => {
    cuenta++;
    ops.push({ op: 'asignar', linea, nombre: 'ops', valor: { entero: cuenta } });
  };
  cicloHastaN(ops, 'i', n, 4, sumarEn(5), 'de arriba ');
  ops.push({
    op: 'nota',
    linea: 7,
    mensaje: `El for de arriba ya terminó con ops = ${String(cuenta)}. El de abajo empieza después, no dentro: no se repite por cada vuelta del primero.`,
  });
  cicloHastaN(ops, 'j', n, 7, sumarEn(8), 'de abajo ');
  if (cuenta !== 2 * n) throw new ErrorEscenario('secuencia: la cuenta no cuadra.');
  ops.push(
    {
      op: 'devolver',
      linea: 10,
      valor: { variable: 'ops' },
      mensaje: `secuencia(${N}) devuelve ops = ${String(cuenta)}: ${N} + ${N} = 2n, no n · n = ${String(n * n)}. Uno después del otro, los costos se suman: Θ(n). Solo se multiplican si uno va dentro del otro.`,
    },
    { op: 'volver', linea: 10, declara: 'vueltas' },
  );
  return { lineas: CODIGO_SECUENCIA.length, funcion: 'main', operaciones: ops };
}

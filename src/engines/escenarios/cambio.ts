// Escenarios «cambio-voraz» y «cambio-pd» del simulador de memoria (3.1.2 y
// 3.1.4): pagar un monto con la menor cantidad de monedas.
//
// - voraz: toma siempre la mayor moneda que cabe. Con 1, 5, 10 y 25 da lo mínimo;
//   con 1, 3 y 4 falla en 6 (4 + 1 + 1 frente a 3 + 3).
// - dinamica: llena en el heap la tabla dp, celda por celda, desde dp[0]. Lo que
//   todavía no se sabe pagar guarda INF (el `infinito` del motor de memoria).
//
// El código que se muestra es la función de CambioMonedas.cpp (ejercicio
// «3-1-metodologias/cambio-monedas»); la llamada está en su main.cpp. Las líneas
// llegan como parámetro: un test comprueba, con el archivo real, que cada una dice
// lo de TEXTO_VORAZ o TEXTO_DINAMICA (sin contar el comentario del final). Los topes de «tus datos» dejan margen en las 200
// operaciones del motor con cualquier monto permitido (hay un test que los recorre).

import { pagoMinimo, tablaDeCambio, vorazDeCambio } from '../cambio-monedas.ts';
import { en, plural } from '../lista-numeros.ts';
import { ErrorEscenario, type Escenario, type Operacion } from '../memoria.ts';

/** Lo que las dos funciones tienen en común: dónde se llaman y a dónde llega el resultado. */
interface LineasFuncion {
  /** La última línea que se muestra (la `}` de la función). */
  readonly total: number;
  readonly cabecera: number;
  readonly retorno: number;
  /** Línea de main.cpp con la llamada. */
  readonly llamadaMain: number;
  /** La variable de main que recibe el resultado. */
  readonly variable: string;
}

export interface LineasVoraz extends LineasFuncion {
  readonly contador: number;
  readonly queda: number;
  /** El `for` que va de la moneda mayor a la menor. */
  readonly ciclo: number;
  /** El `while` que repite la moneda mientras quepa. */
  readonly cabe: number;
  readonly resta: number;
  readonly suma: number;
}

export interface LineasDinamica extends LineasFuncion {
  readonly reserva: number;
  readonly base: number;
  /** Dentro del primer `for`: cada celda empieza en INF. */
  readonly infinito: number;
  /** El `for` de los montos. */
  readonly montos: number;
  /** El `for` de dentro, el de las monedas. */
  readonly prueba: number;
  /** El `if` que compara. */
  readonly compara: number;
  readonly guarda: number;
  readonly resultado: number;
  readonly libera: number;
}

type Textos<L> = Readonly<Record<Exclude<keyof L, 'total' | 'llamadaMain' | 'variable'>, string>>;

/** Lo que contiene cada línea de `voraz` (monedas de menor a mayor). */
export const TEXTO_VORAZ: Textos<LineasVoraz> = {
  cabecera: 'int voraz(int* monedas, int k, int m) {',
  contador: 'int usadas = 0;',
  queda: 'int queda = m;',
  ciclo: 'for (int i = k - 1; i >= 0; i--) {',
  cabe: 'while (*(monedas + i) <= queda) {',
  resta: 'queda = queda - *(monedas + i);',
  suma: 'usadas++;',
  retorno: 'return usadas;',
};

/** Lo que contiene cada línea de `dinamica`. */
export const TEXTO_DINAMICA: Textos<LineasDinamica> = {
  cabecera: 'int dinamica(int* monedas, int k, int m) {',
  reserva: 'int* dp = new int[m + 1];',
  base: '*(dp + 0) = 0;',
  infinito: '*(dp + j) = INF;',
  montos: 'for (int j = 1; j <= m; j++) {',
  prueba: 'for (int i = 0; i < k; i++) {',
  compara: 'if (*(monedas + i) <= j && *(dp + j - *(monedas + i)) + 1 < *(dp + j)) {',
  guarda: '*(dp + j) = *(dp + j - *(monedas + i)) + 1;',
  resultado: 'int minimo = *(dp + m);',
  libera: 'delete[] dp;',
  retorno: 'return minimo;',
};

/** El ejercicio de cpp/ que muestran los dos escenarios. */
export const EJERCICIO_CAMBIO = 'estructura-de-datos/3-1-metodologias/cambio-monedas';

/** Líneas de `voraz` en CambioMonedas.cpp y de su llamada en main.cpp. */
export const LINEAS_VORAZ: LineasVoraz = {
  total: 31,
  cabecera: 21,
  contador: 22,
  queda: 23,
  ciclo: 24,
  cabe: 25,
  resta: 26,
  suma: 27,
  retorno: 30,
  llamadaMain: 94,
  variable: 'total',
};

/** Líneas de `dinamica` en CambioMonedas.cpp y de su llamada en main.cpp. */
export const LINEAS_DINAMICA: LineasDinamica = {
  total: 82,
  cabecera: 65,
  reserva: 66,
  base: 67,
  infinito: 69,
  montos: 71,
  prueba: 72,
  compara: 74,
  guarda: 75,
  resultado: 79,
  libera: 80,
  retorno: 81,
  llamadaMain: 104,
  variable: 'total',
};

/** El tramo de CambioMonedas.cpp que se muestra: la función entera. */
export function codigoCambio(lineas: LineasFuncion) {
  return {
    tipo: 'archivo',
    ejercicio: EJERCICIO_CAMBIO,
    archivo: 'CambioMonedas.cpp',
    desde: lineas.cabecera,
    hasta: lineas.total,
  } as const;
}

/** `const int INF = 100000;`: más que cualquier cantidad de monedas posible. */
export const INF_CAMBIO = 100_000;

export const FORMAS_VORAZ = ['acierta', 'falla'] as const;
export type FormaVoraz = (typeof FORMAS_VORAZ)[number];

/** El conjunto de cada variante, con el rango del monto y su valor por defecto. */
export const VORAZ: Readonly<
  Record<FormaVoraz, { readonly monedas: readonly number[] } & RangoMonto>
> = {
  acierta: { monedas: [1, 5, 10, 25], min: 1, max: 99, porDefecto: 41 },
  falla: { monedas: [1, 3, 4], min: 1, max: 99, porDefecto: 6 },
};

/** Hasta 10: con 11 son 176 operaciones y un paso más por comparación ya no cabría. */
export const DINAMICA = { monedas: [1, 3, 4], min: 1, max: 10, porDefecto: 6 } as const;

interface RangoMonto {
  readonly min: number;
  readonly max: number;
  readonly porDefecto: number;
}

/** «Tus datos» de un escenario del cambio: solo el monto, con su rango. */
export function datosCambio({ min, max, porDefecto }: RangoMonto) {
  return {
    cantidad: 1,
    min,
    max,
    porDefecto: [porDefecto] as const,
    porValor: [{ nombre: 'm', min, max }] as const,
  } as const;
}

function comprobarMonto(m: number, { min, max }: RangoMonto): void {
  if (!Number.isSafeInteger(m) || m < min || m > max) {
    throw new ErrorEscenario(`cambio: m va de ${String(min)} a ${String(max)}.`);
  }
}

/** «2 de 3», «1 de 4 y 2 de 1»: un pago, contado por moneda. */
function textoPago(pago: readonly number[]): string {
  const partes = [...new Set(pago)].map(
    (c) => `${String(pago.filter((x) => x === c).length)} de ${String(c)}`,
  );
  const ultima = partes.pop() ?? '';
  return partes.length === 0 ? ultima : `${partes.join(', ')} y ${ultima}`;
}

const monedasDe = (n: number) => plural(n, 'moneda', 'monedas');

/** main ya creó el arreglo de monedas y llama a la función. */
function entrar(
  funcion: string,
  monedas: readonly number[],
  m: number,
  lineas: LineasFuncion,
  idea: string,
): Operacion[] {
  const linea = lineas.cabecera;
  const k = String(monedas.length);
  return [
    { op: 'nuevoArreglo', linea, nombre: 'monedas', valores: monedas, agrupar: true },
    {
      op: 'nota',
      linea,
      mensaje: `main ya guardó las ${k} monedas en el heap y llama a ${funcion} en su línea ${String(lineas.llamadaMain)}: int ${lineas.variable} = ${funcion}(monedas, k, m); con k = ${k} y m = ${String(m)}. ${idea}`,
    },
    {
      op: 'llamar',
      linea,
      funcion,
      vuelveA: lineas.llamadaMain,
      parametros: [
        { nombre: 'monedas', tipo: 'int*', valor: { variable: 'monedas' } },
        { nombre: 'k', tipo: 'int', valor: { entero: monedas.length } },
        { nombre: 'm', tipo: 'int', valor: { entero: m } },
      ],
    },
  ];
}

/** `voraz(monedas, k, m)`: la mayor moneda que cabe, una y otra vez. */
export function escenarioVoraz(forma: FormaVoraz, m: number, lineas: LineasVoraz): Escenario {
  // La forma puede llegar de fuera del tipo: solo valen las de la lista.
  if (!FORMAS_VORAZ.includes(forma)) throw new ErrorEscenario('voraz: forma fuera de la lista.');
  const { monedas } = VORAZ[forma];
  comprobarMonto(m, VORAZ[forma]);
  const M = String(m);
  const ops = entrar('voraz', monedas, m, lineas, 'La idea: tomar siempre la mayor que quepa.');
  ops.push(
    { op: 'declarar', linea: lineas.contador, nombre: 'usadas', tipo: 'int', valor: { entero: 0 } },
    {
      op: 'declarar',
      linea: lineas.queda,
      nombre: 'queda',
      tipo: 'int',
      valor: { variable: 'm' },
    },
  );
  let queda = m;
  let usadas = 0;
  for (let i = monedas.length - 1; i >= 0; i--) {
    const moneda = en(monedas, i);
    const C = String(moneda);
    const I = String(i);
    const primera = i === monedas.length - 1;
    ops.push(
      primera
        ? {
            op: 'declarar',
            linea: lineas.ciclo,
            nombre: 'i',
            tipo: 'int',
            valor: { entero: i },
            agrupar: true,
          }
        : { op: 'asignar', linea: lineas.ciclo, nombre: 'i', valor: { entero: i }, agrupar: true },
      {
        op: 'nota',
        linea: lineas.ciclo,
        mensaje: primera
          ? `El for empieza en i = k - 1 = ${I}, la última celda: la moneda mayor, de ${C}.`
          : `i-- deja i en ${I}: ahora prueba con la moneda de ${C}.`,
      },
    );
    for (;;) {
      const cabe = moneda <= queda;
      ops.push(
        { op: 'leer', linea: lineas.cabe, puntero: 'monedas', indice: i, agrupar: true },
        {
          op: 'nota',
          linea: lineas.cabe,
          mensaje: `¿Cabe la moneda de ${C}? ¿${C} <= ${String(queda)}? ${cabe ? 'Sí: se toma.' : 'No: el while termina.'}`,
        },
      );
      if (!cabe) break;
      const antes = queda;
      queda -= moneda;
      usadas++;
      ops.push(
        {
          op: 'asignar',
          linea: lineas.resta,
          nombre: 'queda',
          valor: { entero: queda },
          agrupar: true,
        },
        {
          op: 'nota',
          linea: lineas.resta,
          mensaje: `queda = ${String(antes)} - ${C} = ${String(queda)}: ${queda === 0 ? 'ya no falta nada por pagar' : `falta pagar ${String(queda)}`}.`,
        },
        { op: 'asignar', linea: lineas.suma, nombre: 'usadas', valor: { entero: usadas } },
      );
    }
  }
  const tomadas = vorazDeCambio(monedas, m);
  if (usadas !== tomadas.length || queda !== 0) {
    throw new ErrorEscenario('voraz: la cuenta no cuadra.');
  }
  const minimo = pagoMinimo(monedas, m);
  ops.push(
    { op: 'fuera', linea: lineas.ciclo, nombre: 'i', agrupar: true },
    {
      op: 'devolver',
      linea: lineas.retorno,
      valor: { variable: 'usadas' },
      mensaje: `voraz devuelve ${String(usadas)}: pagó ${M} con ${monedasDe(usadas)} (${textoPago(tomadas)}). ${
        usadas === minimo.length
          ? 'Es lo mínimo para este monto.'
          : `No es lo mínimo: alcanza con ${monedasDe(minimo.length)} (${textoPago(minimo)}). Tomar la mayor primero no siempre da lo mejor.`
      }`,
    },
    { op: 'volver', linea: lineas.retorno, declara: lineas.variable },
  );
  return { lineas: lineas.total, funcion: 'main', operaciones: ops };
}

/** `dinamica(monedas, k, m)`: dp[j] = la menor cantidad de monedas que pagan j. */
export function escenarioDinamica(m: number, lineas: LineasDinamica): Escenario {
  const { monedas } = DINAMICA;
  comprobarMonto(m, DINAMICA);
  const M = String(m);
  const ops = entrar(
    'dinamica',
    monedas,
    m,
    lineas,
    'La idea: resolver primero los montos chicos y guardarlos en dp.',
  );
  ops.push(
    {
      op: 'nuevoArreglo',
      linea: lineas.reserva,
      nombre: 'dp',
      valores: Array.from({ length: m + 1 }, () => null),
    },
    { op: 'escribir', linea: lineas.base, puntero: 'dp', indice: 0, valor: 0, agrupar: true },
    {
      op: 'nota',
      linea: lineas.base,
      mensaje: 'dp[0] = 0: pagar 0 no necesita ninguna moneda. Es el caso base.',
    },
    ...Array.from({ length: m }, (_, k): Operacion => ({
      op: 'escribir',
      linea: lineas.infinito,
      puntero: 'dp',
      indice: k + 1,
      valor: INF_CAMBIO,
      agrupar: true,
    })),
    {
      op: 'nota',
      linea: lineas.infinito,
      mensaje: `El primer for deja ${m === 1 ? 'dp[1]' : `de dp[1] a dp[${M}]`} en INF (infinito: ${String(INF_CAMBIO)}, un monto que todavía no se sabe pagar).`,
    },
  );
  const dp = [0, ...Array.from({ length: m }, () => INF_CAMBIO)];
  const leida = (n: number) => (n === INF_CAMBIO ? 'INF' : String(n));
  for (let j = 1; j <= m; j++) {
    const J = String(j);
    // Cada vuelta de j crea su propia i en el mismo lugar de la pila: volver a
    // ponerla en 0 se ve igual que quitarla y crearla, con una operación menos.
    ops.push(
      ...(['j', 'i'] as const).map((nombre): Operacion => {
        const comun = {
          linea: nombre === 'j' ? lineas.montos : lineas.prueba,
          nombre,
          valor: { entero: nombre === 'j' ? j : 0 },
          agrupar: true,
        };
        return j === 1 ? { op: 'declarar', tipo: 'int', ...comun } : { op: 'asignar', ...comun };
      }),
      {
        op: 'nota',
        linea: lineas.montos,
        mensaje: `j = ${J}: se busca dp[${J}], lo mínimo para pagar ${J}. El for de dentro empieza en i = 0 y prueba cada moneda como la última que se pone.`,
      },
    );
    monedas.forEach((moneda, i) => {
      const C = String(moneda);
      if (i > 0) {
        ops.push({
          op: 'asignar',
          linea: lineas.prueba,
          nombre: 'i',
          valor: { entero: i },
          agrupar: true,
        });
      }
      if (moneda > j) {
        ops.push({
          op: 'nota',
          linea: lineas.compara,
          mensaje: `La moneda de ${C} no cabe en ${J}: se salta.`,
        });
        return;
      }
      const resto = j - moneda;
      const R = String(resto);
      const antes = en(dp, j);
      const nuevo = en(dp, resto) + 1;
      const N = String(nuevo);
      const mejora = nuevo < antes;
      ops.push(
        { op: 'leer', linea: lineas.compara, puntero: 'dp', indice: resto, agrupar: true },
        {
          op: 'nota',
          linea: lineas.compara,
          mensaje: `Con la moneda de ${C} ${resto === 1 ? 'queda' : 'quedan'} ${R} por pagar: dp[${R}] + 1 = ${N}. ¿${N} < dp[${J}] = ${leida(antes)}? ${mejora ? 'Sí: mejora.' : 'No: dp no cambia.'}`,
        },
      );
      if (!mejora) return;
      dp[j] = nuevo;
      ops.push(
        {
          op: 'escribir',
          linea: lineas.guarda,
          puntero: 'dp',
          indice: j,
          valor: nuevo,
          agrupar: true,
        },
        {
          op: 'nota',
          linea: lineas.guarda,
          mensaje: `dp[${J}] pasa de ${antes === INF_CAMBIO ? 'INF (infinito)' : String(antes)} a ${N}: con la moneda de ${C}, dp[${R}] + 1 = ${N}.`,
        },
      );
    });
  }
  if (tablaDeCambio(monedas, m).some((v, j) => v !== dp[j])) {
    throw new ErrorEscenario('dinamica: la tabla no cuadra.');
  }
  const minimo = en(dp, m);
  ops.push(
    { op: 'fuera', linea: lineas.resultado, nombre: 'i', agrupar: true },
    { op: 'fuera', linea: lineas.resultado, nombre: 'j', agrupar: true },
    {
      op: 'declarar',
      linea: lineas.resultado,
      nombre: 'minimo',
      tipo: 'int',
      valor: { apuntado: 'dp', indice: m },
    },
    { op: 'liberar', linea: lineas.libera, puntero: 'dp', arreglo: true },
    {
      op: 'devolver',
      linea: lineas.retorno,
      valor: { variable: 'minimo' },
      mensaje: `dinamica devuelve ${String(minimo)}: ${M} se paga con ${monedasDe(minimo)} (${textoPago(pagoMinimo(monedas, m))}) y no hay forma de usar menos. La tabla quedó: ${dp.join(' ')}.`,
    },
    { op: 'volver', linea: lineas.retorno, declara: lineas.variable },
  );
  return {
    lineas: lineas.total,
    funcion: 'main',
    infinito: INF_CAMBIO,
    operaciones: ops,
  };
}

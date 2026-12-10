// Motores de ordenación con barras (DOMAIN.md §3, 2.1; DESIGN.md §5, «Barras
// de ordenación»): intercambio, burbuja, quicksort y shellsort, portados de los
// generadores del HTML «Ordenamientos a lápiz y papel» (DOMAIN.md §13) con los
// mismos pasos y en el mismo orden. Cada paso trae el estado entero que se
// dibuja (ARCHITECTURE.md §3, regla 8): el arreglo, la línea del programa (su
// nombre, que la unidad traduce a la línea real del .cpp), el mensaje y qué se
// compara, qué se movió, qué ya quedó fijo, los marcadores y las variables.
//
// Lógica pura: sin DOM, sin azar, sin reloj. La entrada se comprueba aquí (el
// texto ya llega validado por src/lib/validation.ts); fuera de los topes lanza
// ErrorOrdenacion antes de generar nada.

import { comprobarLista, en, plural, rango, type TopesLista } from './lista-numeros.ts';

export class ErrorOrdenacion extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorOrdenacion';
  }
}

export const ALGORITMOS_BARRAS = ['intercambio', 'burbuja', 'quicksort', 'shellsort'] as const;
export type AlgoritmoBarras = (typeof ALGORITMOS_BARRAS)[number];

/** Topes del HTML original: hasta 10 números de 0 a 99. */
export const TOPES_BARRAS: TopesLista = { min: 0, max: 99, maxCantidad: 10, minCantidad: 1 };

/** Tope defensivo de pasos (con 10 números, el peor caso no llega a 400). */
export const MAX_PASOS_BARRAS = 1000;

/** Nombre de cada línea del programa que puede quedar activa, por algoritmo. */
export const LINEAS_BARRAS = {
  intercambio: ['head', 'fori', 'cmp', 's1', 's2', 's3', 'end'],
  burbuja: ['head', 'init', 'forp', 'reset', 'cmp', 's1', 's2', 's3', 'flag', 'end'],
  quicksort: [
    'head',
    'ij',
    'piv',
    'wi',
    'wj',
    'ifij',
    's1',
    's2',
    's3',
    'inc',
    'dec',
    'wend',
    'recL',
    'recR',
    'end',
  ],
  shellsort: ['head', 'fors', 'fori', 'temp', 'jini', 'wh', 'shift', 'jdec', 'put', 'end'],
} as const satisfies Record<AlgoritmoBarras, readonly string[]>;

export type LineaBarras = (typeof LINEAS_BARRAS)[AlgoritmoBarras][number];

/** Ejemplos del HTML (el «Ejemplo del documento» es aquí «Ejemplo de clase»). */
export const EJEMPLOS_BARRAS: Readonly<
  Record<
    AlgoritmoBarras,
    readonly { readonly nombre: string; readonly valores: readonly number[] }[]
  >
> = {
  intercambio: [
    { nombre: 'Ejemplo de clase', valores: [5, 3, 8, 1, 9, 2] },
    { nombre: 'Inverso', valores: [6, 5, 4, 3, 2, 1] },
    { nombre: 'Ya ordenado', valores: [1, 2, 3, 4, 5] },
  ],
  burbuja: [
    { nombre: 'Ejemplo de clase', valores: [5, 3, 8, 1, 9, 2] },
    { nombre: 'Casi ordenado (mira la bandera)', valores: [2, 1, 3, 4, 5] },
    { nombre: 'Inverso (peor caso)', valores: [6, 5, 4, 3, 2, 1] },
  ],
  quicksort: [
    { nombre: 'Ejemplo de clase', valores: [38, 27, 43, 3, 9, 82, 10] },
    { nombre: 'Ejemplo corto', valores: [5, 3, 8, 1, 9, 2] },
    { nombre: 'Repetidos', valores: [4, 7, 4, 1, 7, 4] },
  ],
  shellsort: [
    { nombre: 'Ejemplo de clase', valores: [23, 12, 45, 8, 31, 17, 4, 26] },
    { nombre: 'Desordenado', valores: [9, 7, 5, 3, 1, 8, 6, 4] },
    { nombre: 'Inverso', valores: [8, 7, 6, 5, 4, 3, 2, 1] },
  ],
};

export type Variables = Readonly<Record<string, number | string>>;

export interface PasoBarras {
  readonly arreglo: readonly number[];
  readonly linea: LineaBarras;
  readonly mensaje: string;
  /** Posiciones que se comparan (o que intervienen en el intercambio). */
  readonly compara: readonly number[];
  /** Posiciones que se acaban de escribir. */
  readonly mueve: readonly number[];
  /** Posiciones que ya quedaron en su sitio. */
  readonly fijos: readonly number[];
  /** Marcadores bajo las barras: nombre → posición («i», «j», «j+1», «izq»…). */
  readonly marcas: Readonly<Record<string, number>>;
  readonly variables: Variables;
  /** Quicksort: el tramo [izq, der] de la llamada en curso. */
  readonly tramo: readonly [number, number] | null;
  /** Quicksort: la posición del pivote (su valor va en `variables.pivote`). */
  readonly pivote: number | null;
  /** Shellsort: el salto (los grupos son las posiciones con el mismo resto). */
  readonly salto: number | null;
  /** Shellsort: la posición que quedó vacía al sacar `temp`. */
  readonly hueco: number | null;
}

type Extra = Partial<Omit<PasoBarras, 'arreglo' | 'linea' | 'mensaje'>>;

/** Copias de los campos con arreglos u objetos: cada paso es dueño de los suyos. */
function copias(extra: Extra): Extra {
  const c: { -readonly [K in keyof Extra]: Extra[K] } = {};
  if (extra.compara) c.compara = [...extra.compara];
  if (extra.mueve) c.mueve = [...extra.mueve];
  if (extra.fijos) c.fijos = [...extra.fijos];
  if (extra.marcas) c.marcas = { ...extra.marcas };
  if (extra.variables) c.variables = { ...extra.variables };
  if (extra.tramo) c.tramo = [extra.tramo[0], extra.tramo[1]];
  return c;
}

/** El arreglo de trabajo y la lista de pasos, como rec() del HTML. */
function grabador(valores: readonly number[]) {
  const a = [...valores];
  const pasos: PasoBarras[] = [];
  const paso = (linea: LineaBarras, mensaje: string, extra: Extra = {}): void => {
    if (pasos.length >= MAX_PASOS_BARRAS) throw new ErrorOrdenacion('Demasiados pasos.');
    pasos.push({
      arreglo: [...a],
      linea,
      mensaje,
      compara: [],
      mueve: [],
      fijos: [],
      marcas: {},
      variables: {},
      tramo: null,
      pivote: null,
      salto: null,
      hueco: null,
      ...extra,
      ...copias(extra),
    });
  };
  return { a, pasos, paso };
}

type Grabador = ReturnType<typeof grabador>;

/**
 * Intercambio con variable auxiliar en tres pasos (swap3 del HTML): guardar,
 * copiar y soltar. `pivoteDespues` es dónde queda el pivote tras el cambio.
 */
function intercambiar(
  g: Grabador,
  i: number,
  j: number,
  base: Extra,
  pivoteDespues?: number | null,
): void {
  const { a, paso } = g;
  const aux = en(a, i);
  const vars = { ...base.variables, aux };
  paso(
    's1',
    `aux = a[${String(i)}]: guardamos el ${String(aux)} en una variable auxiliar para no perderlo.`,
    {
      ...base,
      compara: [i, j],
      variables: vars,
    },
  );
  a[i] = en(a, j);
  const copiado = String(en(a, j));
  paso(
    's2',
    `a[${String(i)}] = a[${String(j)}]: copiamos el ${copiado} a la posición ${String(i)}. Por un instante el ${copiado} aparece dos veces; es normal.`,
    { ...base, mueve: [i], compara: [j], variables: vars },
  );
  a[j] = aux;
  paso(
    's3',
    `a[${String(j)}] = aux: soltamos el ${String(aux)} en la posición ${String(j)}. Intercambio completo.`,
    {
      ...base,
      mueve: [i, j],
      variables: vars,
      pivote: pivoteDespues === undefined ? (base.pivote ?? null) : pivoteDespues,
    },
  );
}

function intercambio(g: Grabador): void {
  const { a, paso } = g;
  const n = a.length;
  paso(
    'head',
    `Empezamos con ${String(n)} números. i será el «jefe» de una posición y j visitará a todos los que están a su derecha.`,
  );
  for (let i = 0; i < n - 1; i++) {
    const fijos = rango(0, i);
    paso(
      'fori',
      `i = ${String(i)}. ${i > 0 ? `Las posiciones 0 a ${String(i - 1)} ya quedaron fijas. ` : ''}Vamos a dejar en la posición ${String(i)} el menor de los que faltan.`,
      { fijos, marcas: { i }, variables: { i } },
    );
    for (let j = i + 1; j < n; j++) {
      const ai = en(a, i);
      const aj = en(a, j);
      const cambia = ai > aj;
      paso(
        'cmp',
        `j = ${String(j)}. ¿a[${String(i)}] > a[${String(j)}]? ¿${String(ai)} > ${String(aj)}? ${cambia ? 'Sí: el de la izquierda es mayor, hay que intercambiar.' : 'No: ya están en orden, no se hace nada.'}`,
        { fijos, compara: [i, j], marcas: { i, j }, variables: { i, j } },
      );
      if (cambia) intercambiar(g, i, j, { fijos, marcas: { i, j }, variables: { i, j } });
    }
  }
  paso(
    'end',
    `¡Ordenado! Se hicieron ${plural((n * (n - 1)) / 2, 'comparación', 'comparaciones')} sin importar cómo venía el arreglo: n(n − 1)/2.`,
    { fijos: rango(0, n) },
  );
}

function burbuja(g: Grabador): void {
  const { a, paso } = g;
  const n = a.length;
  const bandera = (b: boolean) => (b ? 'true' : 'false');
  paso(
    'head',
    `Empezamos con ${String(n)} números. En cada pasada compararemos vecinos: a[j] con a[j+1].`,
  );
  let cambio = true;
  paso('init', 'cambio = true: la bandera arranca en true para que entre a la primera pasada.', {
    variables: { cambio: 'true' },
  });
  let p = 0;
  for (p = 0; p < n - 1 && cambio; p++) {
    const fijos = rango(n - p, n);
    paso(
      'forp',
      `Pasada ${String(p + 1)} (p = ${String(p)}). ${p > 0 ? `${p === 1 ? 'El último ya está' : `Los ${String(p)} últimos ya están`} en su lugar. ` : ''}Compararemos ${plural(n - 1 - p, 'par', 'pares')}.`,
      { fijos, variables: { p, cambio: 'true' } },
    );
    cambio = false;
    paso('reset', 'cambio = false: si en esta pasada nadie se mueve, ya terminamos.', {
      fijos,
      variables: { p, cambio: 'false' },
    });
    for (let j = 0; j < n - 1 - p; j++) {
      const aj = en(a, j);
      const sig = en(a, j + 1);
      const c = aj > sig;
      const marcas = { j, 'j+1': j + 1 };
      paso(
        'cmp',
        `j = ${String(j)}. ¿a[${String(j)}] > a[${String(j + 1)}]? ¿${String(aj)} > ${String(sig)}? ${c ? 'Sí: están al revés, se intercambian.' : 'No: están bien, seguimos.'}`,
        { fijos, compara: [j, j + 1], marcas, variables: { p, j, cambio: bandera(cambio) } },
      );
      if (c) {
        intercambiar(g, j, j + 1, { fijos, marcas, variables: { p, j, cambio: bandera(cambio) } });
        cambio = true;
        paso('flag', 'cambio = true: hubo un intercambio, así que esta pasada no fue en vano.', {
          fijos,
          marcas,
          variables: { p, j, cambio: 'true' },
        });
      }
    }
  }
  paso(
    'forp',
    n < 2
      ? 'Con un solo número no hay pares que comparar: ya está ordenado.'
      : cambio
        ? `Se completaron las n − 1 = ${String(n - 1)} pasadas (p llegó a ${String(p)}), el for termina.`
        : 'La pasada anterior no hizo ningún intercambio: cambio es false, el for se detiene. ¡Ya está ordenado!',
    { fijos: rango(0, n), variables: { p, cambio: bandera(cambio) } },
  );
  paso(
    'end',
    n < 2
      ? '¡Ordenado! Con un solo número no hizo falta ninguna pasada.'
      : p < n - 1
        ? `¡Ordenado en ${plural(p, 'pasada', 'pasadas')} de ${String(n - 1)}! La bandera ahorró ${plural(n - 1 - p, 'pasada', 'pasadas')}.`
        : `¡Ordenado! Hizo ${n === 2 ? 'su única pasada' : `las ${String(n - 1)} pasadas`}: con estos datos, la bandera no ahorró ninguna.`,
    {
      fijos: rango(0, n),
    },
  );
}

function quicksort(g: Grabador): void {
  const { a, paso } = g;
  const n = a.length;
  let posPivote = -1;
  const Q = (izq: number, der: number, nivel: number): void => {
    const tramo = [izq, der] as const;
    const prefijo = nivel > 0 ? `(nivel ${String(nivel)}) ` : '';
    paso(
      'head',
      `${prefijo}quicksort(a, ${String(izq)}, ${String(der)}): trabajamos solo con las posiciones ${String(izq)} a ${String(der)}.`,
      { tramo, variables: { izq, der } },
    );
    let i = izq;
    let j = der;
    paso('ij', `i = ${String(izq)} (dedo izquierdo) y j = ${String(der)} (dedo derecho).`, {
      tramo,
      marcas: { i, j },
      variables: { izq, der, i, j },
    });
    const medio = Math.floor((izq + der) / 2);
    const pivote = en(a, medio);
    posPivote = medio;
    paso(
      'piv',
      `pivote = a[(${String(izq)} + ${String(der)}) / 2] = a[${String(medio)}] = ${String(pivote)}. Guardamos el valor, no la posición.`,
      { tramo, pivote: posPivote, marcas: { i, j }, variables: { i, j, pivote } },
    );
    const comun = (): Extra => ({
      tramo,
      pivote: posPivote,
      marcas: { i, j },
      variables: { i, j, pivote },
    });
    do {
      while (en(a, i) < pivote) {
        paso(
          'wi',
          `¿a[${String(i)}] < pivote? ¿${String(en(a, i))} < ${String(pivote)}? Sí → i++`,
          {
            ...comun(),
            compara: [i],
          },
        );
        i++;
      }
      paso(
        'wi',
        `¿a[${String(i)}] < pivote? ¿${String(en(a, i))} < ${String(pivote)}? No → i se detiene en ${String(i)}.`,
        {
          ...comun(),
          compara: [i],
        },
      );
      while (en(a, j) > pivote) {
        paso(
          'wj',
          `¿a[${String(j)}] > pivote? ¿${String(en(a, j))} > ${String(pivote)}? Sí → j--`,
          {
            ...comun(),
            compara: [j],
          },
        );
        j--;
      }
      paso(
        'wj',
        `¿a[${String(j)}] > pivote? ¿${String(en(a, j))} > ${String(pivote)}? No → j se detiene en ${String(j)}.`,
        {
          ...comun(),
          compara: [j],
        },
      );
      if (i <= j) {
        paso(
          'ifij',
          `¿i <= j? ¿${String(i)} <= ${String(j)}? Sí: a[${String(i)}] y a[${String(j)}] están del lado equivocado, los intercambiamos.`,
          { ...comun(), compara: [i, j] },
        );
        const nuevo = posPivote === i ? j : posPivote === j ? i : posPivote;
        intercambiar(g, i, j, comun(), nuevo);
        posPivote = nuevo;
        i++;
        paso('inc', `i++ → i = ${String(i)}.`, comun());
        j--;
        paso('dec', `j-- → j = ${String(j)}.`, comun());
      } else {
        paso(
          'ifij',
          `¿i <= j? ¿${String(i)} <= ${String(j)}? No: los dedos ya se cruzaron, no se intercambia.`,
          comun(),
        );
      }
      paso(
        'wend',
        `¿i <= j? ¿${String(i)} <= ${String(j)}? ${i <= j ? 'Sí → otra vuelta del do-while.' : 'No → termina la partición.'}`,
        comun(),
      );
    } while (i <= j);
    const fin = (): Extra => ({ tramo, marcas: { i, j }, variables: { izq, der, i, j } });
    paso(
      'recL',
      izq < j
        ? `¿izq < j? ¿${String(izq)} < ${String(j)}? Sí → ordenamos la parte izquierda: quicksort(a, ${String(izq)}, ${String(j)}).`
        : `¿izq < j? ¿${String(izq)} < ${String(j)}? No → a la izquierda queda 0 o 1 elemento, no hay nada que ordenar.`,
      fin(),
    );
    if (izq < j) Q(izq, j, nivel + 1);
    paso(
      'recR',
      i < der
        ? `¿i < der? ¿${String(i)} < ${String(der)}? Sí → ordenamos la parte derecha: quicksort(a, ${String(i)}, ${String(der)}).`
        : `¿i < der? ¿${String(i)} < ${String(der)}? No → a la derecha queda 0 o 1 elemento.`,
      fin(),
    );
    if (i < der) Q(i, der, nivel + 1);
  };
  if (n > 1) Q(0, n - 1, 0);
  paso(
    'end',
    '¡Ordenado! Cada llamada dejó el pivote y los de su lado en la zona correcta; al juntar todas las llamadas queda todo en orden.',
    { fijos: rango(0, n) },
  );
}

function shellsort(g: Grabador): void {
  const { a, paso } = g;
  const n = a.length;
  paso(
    'head',
    `Empezamos con ${String(n)} números. Primero compararemos elementos lejanos y luego iremos acercando el salto hasta 1.`,
  );
  for (let salto = Math.floor(n / 2); salto > 0; salto = Math.floor(salto / 2)) {
    paso(
      'fors',
      `salto = ${String(salto)}. Los elementos separados por ${plural(salto, 'posición', 'posiciones')} forman un grupo y se ordenan entre sí.`,
      { salto, variables: { salto } },
    );
    for (let i = salto; i < n; i++) {
      const temp = en(a, i);
      let j = i;
      paso(
        'fori',
        `i = ${String(i)}: vamos a insertar a[${String(i)}] = ${String(temp)} dentro de su grupo.`,
        {
          salto,
          marcas: { i },
          variables: { salto, i },
        },
      );
      paso(
        'temp',
        `temp = a[${String(i)}] = ${String(temp)}. Sacamos el valor «de la mesa» y en la posición ${String(i)} queda un hueco.`,
        { salto, hueco: i, marcas: { i }, variables: { salto, i, temp } },
      );
      paso('jini', `j = i = ${String(j)}: j marca dónde está el hueco.`, {
        salto,
        hueco: j,
        marcas: { j },
        variables: { salto, i, j, temp },
      });
      for (;;) {
        const anterior = j >= salto ? en(a, j - salto) : null;
        const sigue = anterior !== null && anterior > temp;
        if (anterior === null) {
          paso(
            'wh',
            `¿j >= salto? ¿${String(j)} >= ${String(salto)}? No → el hueco ya no puede subir más en su grupo.`,
            { salto, hueco: j, marcas: { j }, variables: { salto, i, j, temp } },
          );
        } else {
          paso(
            'wh',
            `¿a[${String(j - salto)}] > temp? ¿${String(anterior)} > ${String(temp)}? ${sigue ? 'Sí → corremos ese valor hacia el hueco.' : 'No → el hueco ya está en su lugar.'}`,
            {
              salto,
              hueco: j,
              compara: [j - salto],
              marcas: { j, 'j-salto': j - salto },
              variables: { salto, i, j, temp },
            },
          );
        }
        if (!sigue) break;
        a[j] = anterior;
        paso(
          'shift',
          `a[${String(j)}] = a[${String(j - salto)}]: copiamos ${String(anterior)} una «casilla de grupo» a la derecha.`,
          {
            salto,
            mueve: [j],
            hueco: j - salto,
            marcas: { j, 'j-salto': j - salto },
            variables: { salto, i, j, temp },
          },
        );
        j -= salto;
        paso('jdec', `j -= salto → j = ${String(j)}. El hueco subió.`, {
          salto,
          hueco: j,
          marcas: { j },
          variables: { salto, i, j, temp },
        });
      }
      a[j] = temp;
      paso('put', `a[${String(j)}] = temp: soltamos el ${String(temp)} en el hueco.`, {
        salto,
        mueve: [j],
        marcas: { j },
        variables: { salto, i, j, temp },
      });
    }
  }
  paso(
    'end',
    '¡Ordenado! El último salto, 1, es una inserción normal: los saltos anteriores ya dejaron cada elemento cerca de su sitio.',
    { fijos: rango(0, n) },
  );
}

const MOTORES: Readonly<Record<AlgoritmoBarras, (g: Grabador) => void>> = {
  intercambio,
  burbuja,
  quicksort,
  shellsort,
};

/** Comprueba la entrada y genera todos los pasos del algoritmo. */
export function pasosBarras(algoritmo: AlgoritmoBarras, entrada: unknown): PasoBarras[] {
  if (!ALGORITMOS_BARRAS.includes(algoritmo)) {
    throw new ErrorOrdenacion('Algoritmo desconocido.');
  }
  const valores = comprobarLista(entrada, TOPES_BARRAS, (m) => new ErrorOrdenacion(m));
  const g = grabador(valores);
  MOTORES[algoritmo](g);
  return g.pasos;
}

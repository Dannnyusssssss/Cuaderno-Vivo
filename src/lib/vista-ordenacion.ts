// Qué se dibuja en un paso de las barras de ordenación y de las cubetas
// (DESIGN.md §5, «Barras de ordenación» y «Cubetas»). Lógica pura compartida
// por el build (BarrasOrdenacion.astro, Cubetas.astro) y la isla
// (islands/ordenacion.ts), para que los dos codifiquen igual cada estado.
// Nada depende solo del color: cada estado tiene su trazo y el mensaje lo dice.

import type { AlgoritmoCubetas, PasoCubetas } from '../engines/cubetas.ts';
import type { AlgoritmoBarras, PasoBarras } from '../engines/ordenacion.ts';

/** Escalones de alto de una barra (0..50: 51 alturas, sin estilos en línea). */
export const ESCALONES = 50;

/** Alto de la barra de `valor` cuando el mayor del arreglo es `mayor`. */
export function altoDe(valor: number, mayor: number): number {
  if (!(mayor > 0) || !(valor > 0)) return 0;
  return Math.min(ESCALONES, Math.max(1, Math.round((valor / mayor) * ESCALONES)));
}

export type EstadoBarra = 'normal' | 'compara' | 'intercambia' | 'fijo' | 'fuera' | 'hueco';

/**
 * Filas fijas de marcadores bajo las barras: cada marcador tiene siempre su fila.
 * En una fila van juntos los que casi nunca coinciden; si coinciden, se escriben
 * en la misma celda («↑ i/j»).
 */
export const FILAS_MARCAS: Readonly<Record<AlgoritmoBarras, readonly (readonly string[])[]>> = {
  intercambio: [['i', 'j']],
  burbuja: [['j', 'j+1']],
  quicksort: [
    ['izq', 'der'],
    ['i', 'j'],
  ],
  shellsort: [['i'], ['j'], ['j-salto']],
};

/** Qué dice cada trazo, en el orden de la leyenda (solo los del algoritmo). */
export function leyendaBarras(algoritmo: AlgoritmoBarras): string[] {
  const leyenda = [
    'sin tocar',
    'borde de 2 px y resaltador: se compara',
    'borde de 3 px y resaltador: se escribe o se intercambia',
    'relleno del color de la materia: ya en su sitio',
  ];
  if (algoritmo === 'quicksort') leyenda.push('borde punteado gris: fuera del tramo');
  if (algoritmo === 'shellsort') {
    leyenda.push('borde punteado gris: de otro grupo');
    leyenda.push('borde discontinuo de color: el hueco que dejó temp');
  }
  return leyenda;
}

export const LEYENDA_CUBETAS: readonly string[] = [
  'celda con resaltador: la que se lee o se escribe',
  'celda discontinua: ya repartida',
  'cada cubeta es una cola: se recoge desde la izquierda (frente)',
];
export const LEYENDA_RADIX = 'dígito subrayado: el de esta pasada';

export interface BarraVista {
  readonly valor: number;
  readonly alto: number;
  readonly estado: EstadoBarra;
  /** Un texto por fila de marcadores («↑ i», «↑ i/j» o vacío). */
  readonly marcas: readonly string[];
}

export interface VistaBarras {
  readonly barras: readonly BarraVista[];
  /** Quicksort: la línea del pivote, a la altura de su valor. */
  readonly pivote: { readonly valor: number; readonly alto: number } | null;
  /**
   * Debajo de la escena: el pivote o el grupo de shellsort (vacío si no hay). Con
   * pivote, el dibujo de la línea («- - - ») va delante, oculto al lector de pantalla.
   */
  readonly rotulo: string;
  /** «izq = 1 · der = 6 · pivote = 38 · i = 3 · j = 4». */
  readonly variables: string;
  /** Texto de la escena para el lector de pantalla. */
  readonly descripcion: string;
}

/** «a = 1 · b = 2» con las variables del paso, en el orden del motor. */
export function textoVariables(variables: Readonly<Record<string, number | string>>): string {
  return Object.entries(variables)
    .map(([nombre, valor]) => `${nombre} = ${String(valor)}`)
    .join(' · ');
}

/** «posición 3», «posiciones 2 y 6», «posiciones 0, 2, 4 y 6». */
export function textoPosiciones(posiciones: readonly number[]): string {
  const nums = posiciones.map(String);
  if (nums.length === 1) return `posición ${nums[0] ?? ''}`;
  return `posiciones ${nums.slice(0, -1).join(', ')} y ${nums.at(-1) ?? ''}`;
}

/** Shellsort: el resto de las posiciones del grupo del paso, o null si no hay grupo. */
function grupoDe(paso: PasoBarras): number | null {
  if (paso.salto === null) return null;
  const ancla = paso.marcas['i'] ?? paso.marcas['j'] ?? paso.hueco;
  return ancla === null ? null : ancla % paso.salto;
}

function estadoBarra(paso: PasoBarras, k: number, grupo: number | null): EstadoBarra {
  if (paso.hueco === k) return 'hueco';
  if (paso.mueve.includes(k)) return 'intercambia';
  if (paso.compara.includes(k)) return 'compara';
  if (paso.fijos.includes(k)) return 'fijo';
  if (paso.tramo !== null && (k < paso.tramo[0] || k > paso.tramo[1])) return 'fuera';
  if (paso.salto !== null && grupo !== null && k % paso.salto !== grupo) return 'fuera';
  return 'normal';
}

/** Lo que se dibuja en un paso de las barras. `mayor` fija la escala (el mayor del arreglo). */
export function vistaBarras(
  algoritmo: AlgoritmoBarras,
  paso: PasoBarras,
  mayor: number,
): VistaBarras {
  const posiciones: Record<string, number> = { ...paso.marcas };
  if (paso.tramo !== null) {
    posiciones['izq'] = paso.tramo[0];
    posiciones['der'] = paso.tramo[1];
  }
  const grupo = grupoDe(paso);
  const barras = paso.arreglo.map((valor, k) => ({
    valor,
    alto: altoDe(valor, mayor),
    estado: estadoBarra(paso, k, grupo),
    marcas: FILAS_MARCAS[algoritmo].map((fila) => {
      const aqui = fila.filter((nombre) => posiciones[nombre] === k);
      return aqui.length === 0 ? '' : `↑ ${aqui.join('/')}`;
    }),
  }));

  const valorPivote = paso.variables['pivote'];
  const pivote =
    paso.pivote !== null && typeof valorPivote === 'number'
      ? { valor: valorPivote, alto: altoDe(valorPivote, mayor) }
      : null;
  let rotulo = '';
  if (pivote !== null) {
    rotulo = `pivote = ${String(pivote.valor)}: lo menor va a la izquierda, lo mayor a la derecha`;
  } else if (paso.salto !== null && grupo !== null) {
    const delGrupo = paso.arreglo.map((_, k) => k).filter((k) => k % (paso.salto ?? 1) === grupo);
    rotulo = `salto ${String(paso.salto)}: ${textoPosiciones(delGrupo)}`;
  }
  return {
    barras,
    pivote,
    rotulo,
    variables: textoVariables(paso.variables),
    descripcion: `Arreglo de ${String(paso.arreglo.length)} números: ${paso.arreglo.join(', ')}.`,
  };
}

/** Un número partido para subrayar el dígito de la pasada de radix. */
export interface PartesDigito {
  readonly antes: string;
  readonly digito: string;
  readonly despues: string;
}

/**
 * El número con el dígito de `exp` (1, 10, 100) separado. Si el número tiene
 * menos cifras, se completa con ceros delante hasta la cifra de la pasada y se
 * subraya el primero («02» en las decenas, «002» y «045» en las centenas).
 */
export function partesDigito(valor: number, exp: number): PartesDigito {
  const cifras = String(exp).length;
  const texto = String(valor).padStart(cifras, '0');
  const k = texto.length - cifras;
  return { antes: texto.slice(0, k), digito: texto.charAt(k), despues: texto.slice(k + 1) };
}

export type EstadoCelda = 'normal' | 'lee' | 'hecha';

export interface CeldaVista {
  readonly valor: number;
  readonly estado: EstadoCelda;
  readonly digito: PartesDigito | null;
}

export interface ElementoVista {
  readonly valor: number;
  readonly nuevo: boolean;
  readonly digito: PartesDigito | null;
}

export interface CubetaVista {
  readonly numero: number;
  readonly activa: boolean;
  readonly elementos: readonly ElementoVista[];
}

export interface VistaCubetas {
  readonly celdas: readonly CeldaVista[];
  readonly cubetas: readonly CubetaVista[];
  readonly variables: string;
  readonly descripcion: string;
}

/** Líneas en las que se reparte (se lee el arreglo) y en las que se recoge. */
const REPARTIR = new Set(['v', 'enc', 'd']);
const RECOGER = new Set(['pos', 'fork', 'wh', 'deq', 'posinc']);

function estadoCelda(paso: PasoCubetas, k: number): EstadoCelda {
  if (paso.actual === k) return 'lee';
  if (REPARTIR.has(paso.linea) && paso.actual !== null && k < paso.actual) return 'hecha';
  if (RECOGER.has(paso.linea) && !paso.escritas.includes(k)) return 'hecha';
  return 'normal';
}

/** Lo que se dibuja en un paso de las cubetas. `mayor` es el mayor del arreglo. */
export function vistaCubetas(
  algoritmo: AlgoritmoCubetas,
  paso: PasoCubetas,
  mayor: number,
): VistaCubetas {
  const exp = paso.variables['exp'];
  // El dígito se subraya mientras dura su pasada (no en el exp que ya no entra).
  const expPasada =
    algoritmo === 'radix' && typeof exp === 'number' && exp > 0 && Math.floor(mayor / exp) > 0
      ? exp
      : null;
  const digito = (valor: number): PartesDigito | null =>
    expPasada === null ? null : partesDigito(valor, expPasada);
  const celdas = paso.arreglo.map((valor, k) => ({
    valor,
    estado: estadoCelda(paso, k),
    digito: digito(valor),
  }));
  const cubetas = paso.cubetas.map((cola, numero) => {
    const activa = paso.cubeta === numero;
    return {
      numero,
      activa,
      elementos: cola.map((valor, k) => ({
        valor,
        nuevo: activa && paso.linea === 'enc' && k === cola.length - 1,
        digito: digito(valor),
      })),
    };
  });
  return {
    celdas,
    cubetas,
    variables: textoVariables(paso.variables),
    descripcion: `Arreglo de ${String(paso.arreglo.length)} números: ${paso.arreglo.join(', ')}.`,
  };
}

/** «Paso k de N». */
export const textoCuenta = (paso: number, total: number): string =>
  `Paso ${String(paso)} de ${String(total)}`;

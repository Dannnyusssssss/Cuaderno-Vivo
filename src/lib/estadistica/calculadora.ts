// Calculadora descriptiva (bloque vivo de la unidad 1.1): lo que se muestra para
// una muestra. Lógica pura, sin DOM, la usan el componente (en el build) y la
// isla (en el navegador), así el primer pintado y el recálculo dan lo mismo.
//   - resumirMuestra: las medidas con el motor de Estadística (reglas de R);
//   - codigoR: el código R que da los mismos resultados;
//   - planGraficos: los diagramas de puntos y de caja como árbol de nodos SVG
//     (etiquetas y atributos de una lista blanca), que se pintan con Astro o con
//     createElementNS, nunca con HTML armado.

import {
  asimetria,
  curtosis,
  cuantilManual,
  cuantilR,
  desviacion,
  media,
  mediana,
  modas,
  rango,
  varianza,
} from '../../engines/estadistica/index.ts';
import { literal } from './entrada-datos.ts';
import {
  apilar,
  cincoNumeros,
  datosCaja,
  escalaLineal,
  f,
  formatoNumero,
  marcasEje,
} from './graficos.ts';

export interface Resumen {
  readonly n: number;
  readonly minimo: number;
  readonly maximo: number;
  readonly media: number;
  readonly mediana: number;
  readonly modas: readonly number[];
  readonly rango: number;
  readonly varianza: number;
  readonly desviacion: number;
  /** Q1 con las tres reglas: a mano p·(n + 1), quantile() por defecto y boxplot(). */
  readonly q1: { readonly mano: number; readonly quantile: number; readonly boxplot: number };
  /** Lo que dibuja boxplot(): bisagras, bigotes, vallas y atípicos. */
  readonly caja: {
    readonly bisagras: readonly [number, number];
    readonly mediana: number;
    readonly bigotes: readonly [number, number];
    readonly vallas: readonly [number, number];
    readonly atipicos: readonly number[];
  };
  /** Asimetría y curtosis como psych::describe; null si los datos son constantes. */
  readonly asimetria: number | null;
  readonly curtosis: number | null;
}

export function resumirMuestra(valores: readonly number[]): Resumen {
  const constante = new Set(valores).size === 1;
  const [, h1, med, h3] = cincoNumeros(valores);
  const caja = datosCaja(valores);
  const ri = h3 - h1;
  return {
    n: valores.length,
    minimo: Math.min(...valores),
    maximo: Math.max(...valores),
    media: media(valores),
    mediana: mediana(valores),
    modas: modas(valores),
    rango: rango(valores),
    varianza: varianza(valores),
    desviacion: desviacion(valores),
    q1: {
      mano: cuantilManual(valores, 0.25),
      quantile: cuantilR(valores, 0.25),
      boxplot: h1,
    },
    caja: {
      bisagras: [h1, h3],
      mediana: med,
      bigotes: [caja.estadisticos[0], caja.estadisticos[4]],
      vallas: [h1 - 1.5 * ri, h3 + 1.5 * ri],
      atipicos: caja.atipicos,
    },
    asimetria: constante ? null : asimetria(valores),
    curtosis: constante ? null : curtosis(valores),
  };
}

/** Las medidas listas para mostrar (clave del dato → texto con coma decimal). */
export function textosDelResumen(r: Resumen): Readonly<Record<string, string>> {
  const num = (v: number) => formatoNumero(v, 4);
  const lista = (vs: readonly number[], vacio: string) =>
    vs.length === 0 ? vacio : vs.map(num).join('; ');
  return {
    n: String(r.n),
    media: num(r.media),
    mediana: num(r.mediana),
    moda: lista(r.modas, 'no hay (ningún valor se repite más que otro)'),
    rango: num(r.rango),
    varianza: num(r.varianza),
    desviacion: num(r.desviacion),
    asimetria: r.asimetria === null ? '— (datos constantes)' : num(r.asimetria),
    curtosis: r.curtosis === null ? '— (datos constantes)' : num(r.curtosis),
    'q1-mano': num(r.q1.mano),
    'q1-quantile': num(r.q1.quantile),
    'q1-boxplot': num(r.q1.boxplot),
    vallas: `${num(r.caja.vallas[0])} y ${num(r.caja.vallas[1])}`,
    atipicos: lista(r.caja.atipicos, 'ninguno'),
  };
}

/** Claves de textosDelResumen, en el orden en que se muestran. */
export const CLAVES_RESUMEN = [
  'n',
  'media',
  'mediana',
  'moda',
  'rango',
  'varianza',
  'desviacion',
  'asimetria',
  'curtosis',
  'q1-mano',
  'q1-quantile',
  'q1-boxplot',
  'vallas',
  'atipicos',
] as const;

/** El vector de R con los datos, partido en líneas de unos 72 caracteres. */
function vectorR(valores: readonly number[]): string {
  const lineas: string[] = [];
  let actual = 'x <- c(';
  valores.forEach((v, i) => {
    const pieza = literal(v) + (i < valores.length - 1 ? ',' : ')');
    if (actual.length + pieza.length + 1 > 72 && !actual.endsWith('(')) {
      lineas.push(actual);
      actual = `  ${pieza}`;
    } else {
      actual += actual.endsWith('(') ? pieza : ` ${pieza}`;
    }
  });
  lineas.push(actual);
  return lineas.join('\n');
}

/**
 * Expresiones de R de cada medida: las que muestra el código equivalente y las
 * que check:r evalúa en R para comprobar que dan lo mismo que la calculadora.
 */
export const EXPRESIONES_R = {
  media: 'mean(x)',
  mediana: 'median(x)',
  modas: 'table(x)[table(x) == max(table(x))]',
  rango: 'diff(range(x))',
  varianza: 'var(x)',
  desviacion: 'sd(x)',
  q1Mano: 'quantile(x, 0.25, type = 6)',
  q1Quantile: 'quantile(x, 0.25)',
  q1Boxplot: 'fivenum(x)[2]',
  atipicos: 'boxplot.stats(x)$out',
} as const;

const conComentario = (expresion: string, comentario: string) =>
  `${expresion.padEnd(36)}# ${comentario}`;

/** El código R que da las mismas medidas y gráficos que la calculadora. */
export function codigoR(valores: readonly number[]): string {
  const e = EXPRESIONES_R;
  return [
    vectorR(valores),
    '',
    e.media,
    e.mediana,
    conComentario(e.modas, 'modas (sin repetidos, no hay)'),
    conComentario(e.rango, 'rango'),
    e.varianza,
    e.desviacion,
    '',
    conComentario(e.q1Mano, 'Q1 a mano: p * (n + 1)'),
    conComentario(e.q1Quantile, 'Q1 de quantile()'),
    conComentario(e.q1Boxplot, 'Q1 de boxplot()'),
    conComentario(e.atipicos, 'atípicos de boxplot()'),
    '',
    conComentario('psych::describe(x)', 'con asimetría y curtosis'),
    'stripchart(x, method = "stack")',
    'boxplot(x, horizontal = TRUE)',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Plan de los gráficos

export const ETIQUETAS_SVG = ['g', 'line', 'rect', 'circle', 'text', 'title'] as const;
export const ATRIBUTOS_SVG = [
  'class',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'cx',
  'cy',
  'r',
  'width',
  'height',
  'text-anchor',
  'dominant-baseline',
] as const;
export type EtiquetaSvg = (typeof ETIQUETAS_SVG)[number];
export type AtributoSvg = (typeof ATRIBUTOS_SVG)[number];

export interface NodoSvg {
  readonly etiqueta: EtiquetaSvg;
  readonly atributos: Readonly<Partial<Record<AtributoSvg, string>>>;
  readonly texto?: string;
  readonly hijos?: readonly NodoSvg[];
}

/** Lienzos de los dos gráficos (unidades del viewBox). */
export const LIENZO_PUNTOS = { ancho: 360, alto: 110 } as const;
export const LIENZO_CAJA = { ancho: 360, alto: 110 } as const;
const ANCHO = 360;
const IZQUIERDA = 18;
const DERECHA = 18;

const nodo = (
  etiqueta: EtiquetaSvg,
  atributos: NodoSvg['atributos'],
  extra: { texto?: string; hijos?: NodoSvg[] } = {},
): NodoSvg => ({ etiqueta, atributos, ...extra });

const conTitulo = (base: NodoSvg, titulo: string): NodoSvg => ({
  ...base,
  hijos: [...(base.hijos ?? []), nodo('title', {}, { texto: titulo })],
});

/** Eje x común a los dos gráficos: marcas limpias que cubren datos y vallas. */
function ejeComun(valores: readonly number[], r: Resumen) {
  const min = Math.min(...valores, r.caja.vallas[0]);
  const max = Math.max(...valores, r.caja.vallas[1]);
  const marcas = marcasEje(min, max, 5);
  const x = escalaLineal([marcas[0] ?? min, marcas.at(-1) ?? max], [IZQUIERDA, ANCHO - DERECHA]);
  return { marcas, x };
}

function eje(marcas: readonly number[], x: (v: number) => number, base: number): NodoSvg {
  return nodo(
    'g',
    { class: 'grafico-vivo__eje' },
    {
      hijos: [
        nodo('line', { x1: f(IZQUIERDA), x2: f(ANCHO - DERECHA), y1: f(base), y2: f(base) }),
        ...marcas.flatMap((m) => [
          nodo('line', { x1: f(x(m)), x2: f(x(m)), y1: f(base), y2: f(base + 4) }),
          nodo(
            'text',
            { class: 'grafico-vivo__marca', x: f(x(m)), y: f(base + 18), 'text-anchor': 'middle' },
            { texto: formatoNumero(m) },
          ),
        ]),
      ],
    },
  );
}

/** Diagramas de puntos y de caja de la muestra, con el mismo eje x. */
export function planGraficos(valores: readonly number[], r: Resumen = resumirMuestra(valores)) {
  const { marcas, x } = ejeComun(valores, r);

  // Puntos: los repetidos se apilan; si no caben, se juntan más.
  const basePuntos = LIENZO_PUNTOS.alto - 28;
  const apilados = apilar(valores);
  const niveles = Math.max(...apilados.map((p) => p.nivel)) + 1;
  const separacion = Math.min(11, (basePuntos - 10) / niveles);
  const radio = Math.max(1.5, Math.min(4.5, separacion / 2 - 0.5));
  const puntos = nodo(
    'g',
    {},
    {
      hijos: [
        eje(marcas, x, basePuntos),
        ...apilados.map((p) =>
          conTitulo(
            nodo('circle', {
              class: 'grafico-vivo__punto',
              cx: f(x(p.valor)),
              cy: f(basePuntos - 8 - p.nivel * separacion),
              r: f(radio),
            }),
            formatoNumero(p.valor),
          ),
        ),
      ],
    },
  );

  // Caja: bisagras, mediana, bigotes, vallas (punteadas) y atípicos.
  const baseCaja = LIENZO_CAJA.alto - 28;
  const centro = baseCaja / 2;
  const mitad = 16;
  const [h1, h3] = r.caja.bisagras;
  const [b1, b2] = r.caja.bigotes;
  const [v1, v2] = r.caja.vallas;
  const linea = (clase: string, x1: number, x2: number, y1: number, y2: number) =>
    nodo('line', { class: clase, x1: f(x1), x2: f(x2), y1: f(y1), y2: f(y2) });
  const caja = nodo(
    'g',
    {},
    {
      hijos: [
        eje(marcas, x, baseCaja),
        conTitulo(
          linea('grafico-vivo__valla', x(v1), x(v1), 6, baseCaja - 4),
          `Valla inferior: ${formatoNumero(v1)}`,
        ),
        conTitulo(
          linea('grafico-vivo__valla', x(v2), x(v2), 6, baseCaja - 4),
          `Valla superior: ${formatoNumero(v2)}`,
        ),
        linea('grafico-vivo__trazo', x(b1), x(h1), centro, centro),
        linea('grafico-vivo__trazo', x(h3), x(b2), centro, centro),
        linea('grafico-vivo__trazo', x(b1), x(b1), centro - mitad / 2, centro + mitad / 2),
        linea('grafico-vivo__trazo', x(b2), x(b2), centro - mitad / 2, centro + mitad / 2),
        conTitulo(
          nodo('rect', {
            class: 'grafico-vivo__caja',
            x: f(x(h1)),
            y: f(centro - mitad),
            width: f(Math.max(0, x(h3) - x(h1))),
            height: f(mitad * 2),
          }),
          `Caja de ${formatoNumero(h1)} a ${formatoNumero(h3)}`,
        ),
        conTitulo(
          linea(
            'grafico-vivo__mediana',
            x(r.caja.mediana),
            x(r.caja.mediana),
            centro - mitad,
            centro + mitad,
          ),
          `Mediana: ${formatoNumero(r.caja.mediana)}`,
        ),
        ...r.caja.atipicos.map((a) =>
          conTitulo(
            nodo('circle', {
              class: 'grafico-vivo__atipico',
              cx: f(x(a)),
              cy: f(centro),
              r: '4.5',
            }),
            `Atípico: ${formatoNumero(a)}`,
          ),
        ),
      ],
    },
  );
  return { puntos, caja };
}

/** Texto alternativo de cada gráfico (para aria-label del SVG). */
export function descripcionGraficos(r: Resumen): { puntos: string; caja: string } {
  const num = (v: number) => formatoNumero(v, 4);
  return {
    puntos: `Diagrama de puntos de ${String(r.n)} datos, de ${num(r.minimo)} a ${num(r.maximo)}.`,
    caja: `Diagrama de caja: de ${num(r.caja.bisagras[0])} a ${num(r.caja.bisagras[1])}, mediana ${num(r.caja.mediana)}, vallas en ${num(r.caja.vallas[0])} y ${num(r.caja.vallas[1])}, ${r.caja.atipicos.length === 0 ? 'sin atípicos' : r.caja.atipicos.length === 1 ? '1 atípico' : `${String(r.caja.atipicos.length)} atípicos`}.`,
  };
}

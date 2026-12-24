// Geometría de los gráficos de Estadística (lógica pura, sin DOM): validación de
// datos con topes, escalas, marcas de eje «limpias», conteo de un histograma y
// los números de una caja como los calcula R (boxplot.stats con fivenum).
// Los componentes de src/components/estadistica/graficos/ solo dibujan esto.

export const DATOS_MAXIMOS = 500;
export const CATEGORIAS_MAXIMAS = 12;
export const SECTORES_MAXIMOS = 5;
export const PUNTOS_CURVA_MAXIMOS = 400;
export const MAGNITUD_MAXIMA = 1e9;

/** Lienzo común (unidades del viewBox) y márgenes para los ejes. */
export const LIENZO = { ancho: 480, alto: 260, izquierda: 48, derecha: 16, arriba: 16, abajo: 40 };

export class ErrorGrafico extends Error {
  constructor(componente: string, motivo: string) {
    super(`${componente}: ${motivo}`);
    this.name = 'ErrorGrafico';
  }
}

/** Lista de números finitos, de 1 a `maximo` elementos, acotados en magnitud. */
export function numerosValidos(
  valor: unknown,
  componente: string,
  campo: string,
  maximo = DATOS_MAXIMOS,
): number[] {
  if (!Array.isArray(valor))
    throw new ErrorGrafico(componente, `«${campo}» debe ser una lista de números.`);
  if (valor.length === 0 || valor.length > maximo) {
    throw new ErrorGrafico(componente, `«${campo}» lleva de 1 a ${String(maximo)} números.`);
  }
  return valor.map((v, i) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > MAGNITUD_MAXIMA) {
      throw new ErrorGrafico(
        componente,
        `«${campo}».${String(i)} no es un número finito y acotado.`,
      );
    }
    return v;
  });
}

export interface Escala {
  (valor: number): number;
  readonly dominio: readonly [number, number];
}

/** Escala lineal del dominio al rango; un dominio de ancho 0 se abre ±1. */
export function escalaLineal(
  dominio: readonly [number, number],
  rango: readonly [number, number],
): Escala {
  let [d0, d1] = dominio;
  if (d0 === d1) {
    d0 -= 1;
    d1 += 1;
  }
  const [r0, r1] = rango;
  const f = (valor: number) => r0 + ((valor - d0) / (d1 - d0)) * (r1 - r0);
  return Object.assign(f, { dominio: [d0, d1] as const });
}

/** Paso «limpio» (1, 2 o 5 × 10^k) cercano a ancho / partes. */
export function pasoLimpio(ancho: number, partes: number): number {
  if (!(ancho > 0) || !(partes > 0)) return 1;
  const bruto = ancho / partes;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const relativo = bruto / potencia;
  const factor = relativo < 1.5 ? 1 : relativo < 3 ? 2 : relativo < 7 ? 5 : 10;
  return factor * potencia;
}

/** Redondeo que quita el ruido binario (0,30000000000000004 → 0,3). */
export function limpiar(valor: number): number {
  return Number.parseFloat(valor.toPrecision(12));
}

/** Marcas de eje limpias que cubren [min, max], con unas `partes` divisiones. */
export function marcasEje(min: number, max: number, partes = 5): number[] {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const paso = pasoLimpio(max - min, partes);
  const inicio = Math.floor(min / paso) * paso;
  const fin = Math.ceil(max / paso) * paso;
  const marcas: number[] = [];
  for (let k = 0; inicio + k * paso <= fin + paso * 1e-9 && k <= 50; k += 1) {
    marcas.push(limpiar(inicio + k * paso));
  }
  return marcas;
}

/** Número con coma decimal y a lo sumo `decimales` cifras (sin ceros de más). */
export function formatoNumero(valor: number, decimales = 4): string {
  const redondeado = limpiar(Number(valor.toFixed(decimales)));
  return String(redondeado).replace('-', '−').replace('.', ',');
}

export interface Clase {
  readonly desde: number;
  readonly hasta: number;
  readonly frecuencia: number;
}

/**
 * Frecuencias por clase con los cortes dados (crecientes). Como `hist()` de R
 * por defecto: intervalos (a, b] y el primero cerrado también a la izquierda.
 * Un dato fuera de los cortes detiene el build.
 */
export function contarClases(datos: readonly number[], cortes: readonly number[]): Clase[] {
  if (cortes.length < 2) throw new ErrorGrafico('Histograma', 'hacen falta al menos 2 cortes.');
  for (let k = 1; k < cortes.length; k += 1) {
    if (!((cortes[k] ?? 0) > (cortes[k - 1] ?? 0))) {
      throw new ErrorGrafico('Histograma', 'los cortes deben ser estrictamente crecientes.');
    }
  }
  const clases = cortes
    .slice(1)
    .map((hasta, k) => ({ desde: cortes[k] ?? 0, hasta, frecuencia: 0 }));
  for (const x of datos) {
    const k = clases.findIndex((c, i) => (i === 0 ? x >= c.desde : x > c.desde) && x <= c.hasta);
    if (k === -1)
      throw new ErrorGrafico('Histograma', `el dato ${String(x)} queda fuera de los cortes.`);
    const clase = clases[k];
    if (clase !== undefined) clases[k] = { ...clase, frecuencia: clase.frecuencia + 1 };
  }
  return clases;
}

/** Los cinco números de Tukey, como `fivenum()` de R. */
export function cincoNumeros(datos: readonly number[]): [number, number, number, number, number] {
  const x = [...datos].sort((a, b) => a - b);
  const n = x.length;
  if (n === 0) throw new ErrorGrafico('Caja', 'sin datos.');
  const n4 = Math.floor((n + 3) / 2) / 2;
  const d = [1, n4, (n + 1) / 2, n + 1 - n4, n];
  const valor = (p: number) => 0.5 * ((x[Math.floor(p) - 1] ?? 0) + (x[Math.ceil(p) - 1] ?? 0));
  return d.map(valor) as [number, number, number, number, number];
}

export interface DatosCaja {
  /** Bigote inferior, bisagra inferior, mediana, bisagra superior, bigote superior. */
  readonly estadisticos: readonly [number, number, number, number, number];
  readonly atipicos: readonly number[];
}

/**
 * Lo que dibuja `boxplot()` de R (boxplot.stats, coef = 1,5): bisagras de
 * Tukey, bigotes hasta el dato más extremo dentro de 1,5 × (Q3 − Q1) y el resto
 * como atípicos. Las bisagras pueden diferir de quantile() (otra regla).
 */
export function datosCaja(datos: readonly number[], coef = 1.5): DatosCaja {
  const [, q1, mediana, q3] = cincoNumeros(datos);
  const ri = q3 - q1;
  const bajo = q1 - coef * ri;
  const alto = q3 + coef * ri;
  const dentro = datos.filter((x) => x >= bajo && x <= alto);
  const atipicos = datos.filter((x) => x < bajo || x > alto).sort((a, b) => a - b);
  return {
    estadisticos: [Math.min(...dentro), q1, mediana, q3, Math.max(...dentro)],
    atipicos,
  };
}

/** Datos repetidos apilados: cada valor con su altura (0, 1, 2…) para el diagrama de puntos. */
export function apilar(datos: readonly number[]): { valor: number; nivel: number }[] {
  const vistos = new Map<number, number>();
  return [...datos]
    .sort((a, b) => a - b)
    .map((valor) => {
      const nivel = vistos.get(valor) ?? 0;
      vistos.set(valor, nivel + 1);
      return { valor, nivel };
    });
}

/** Camino SVG de un sector circular (ángulos en radianes, 0 = arriba, sentido horario). */
export function caminoSector(
  cx: number,
  cy: number,
  r: number,
  desde: number,
  hasta: number,
): string {
  const punto = (a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)] as const;
  if (hasta - desde >= 2 * Math.PI - 1e-9) {
    // Círculo completo: dos semicírculos (un arco de 360° no se dibuja).
    const [x0, y0] = punto(0);
    const [x1, y1] = punto(Math.PI);
    return `M ${f(x0)} ${f(y0)} A ${f(r)} ${f(r)} 0 1 1 ${f(x1)} ${f(y1)} A ${f(r)} ${f(r)} 0 1 1 ${f(x0)} ${f(y0)} Z`;
  }
  const [x0, y0] = punto(desde);
  const [x1, y1] = punto(hasta);
  const grande = hasta - desde > Math.PI ? 1 : 0;
  return `M ${f(cx)} ${f(cy)} L ${f(x0)} ${f(y0)} A ${f(r)} ${f(r)} 0 ${String(grande)} 1 ${f(x1)} ${f(y1)} Z`;
}

/** Coordenada con dos decimales para el SVG. */
export function f(valor: number): string {
  return String(Math.round(valor * 100) / 100);
}

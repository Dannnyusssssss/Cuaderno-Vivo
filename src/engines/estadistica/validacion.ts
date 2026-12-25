// Borde de validación del motor de Estadística: cada función comprueba sus
// argumentos con estas reglas (lista blanca de tipos, rangos y topes) y lanza
// un RangeError en español. Los bloques vivos atrapan ese error y lo muestran.

/** Tope de tamaños (n de la binomial, m y n de la hipergeométrica…). */
export const ENTERO_MAXIMO = 10_000;
/** Tope de valores de x en las discretas (Poisson, geométrica…). */
export const X_MAXIMO = 100_000;
/** Tope de magnitud de un real (x, media, desviación, tasa). */
export const REAL_MAXIMO = 1e9;
/** Tope de la tasa de Poisson y la exponencial. */
export const TASA_MAXIMA = 10_000;
/** Tope de los grados de libertad de t, χ² y F. */
export const GL_MAXIMO = 10_000;
/** Tope de datos de una muestra. */
export const DATOS_MAXIMOS = 5_000;

export function real(
  valor: unknown,
  nombre: string,
  min = -REAL_MAXIMO,
  max = REAL_MAXIMO,
): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < min || valor > max) {
    throw new RangeError(`«${nombre}» debe ser un número entre ${String(min)} y ${String(max)}.`);
  }
  return valor;
}

export function entero(valor: unknown, nombre: string, min = 0, max = ENTERO_MAXIMO): number {
  const v = real(valor, nombre, min, max);
  if (!Number.isInteger(v)) throw new RangeError(`«${nombre}» debe ser un número entero.`);
  return v;
}

/** Probabilidad en [0, 1] (o en el intervalo abierto, si se pide). */
export function probabilidad(valor: unknown, nombre: string, abierta = false): number {
  const p = real(valor, nombre, 0, 1);
  if (abierta && (p === 0 || p === 1)) {
    throw new RangeError(`«${nombre}» debe estar estrictamente entre 0 y 1.`);
  }
  return p;
}

export function positivo(valor: unknown, nombre: string, max = REAL_MAXIMO): number {
  const v = real(valor, nombre, 0, max);
  if (v === 0) throw new RangeError(`«${nombre}» debe ser mayor que 0.`);
  return v;
}

/** Muestra de 1 (o `minimo`) a DATOS_MAXIMOS números finitos y acotados. */
export function muestra(valor: unknown, nombre = 'datos', minimo = 1): number[] {
  if (!Array.isArray(valor) || valor.length < minimo || valor.length > DATOS_MAXIMOS) {
    throw new RangeError(
      `«${nombre}» debe ser una lista de ${String(minimo)} a ${String(DATOS_MAXIMOS)} números.`,
    );
  }
  return valor.map((v, i) => real(v, `${nombre}[${String(i + 1)}]`));
}

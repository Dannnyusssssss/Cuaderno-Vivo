// Borde de validación de la calculadora descriptiva: convierte lo que escribe el
// lector en una lista de números, con lista blanca y topes. Lógica pura y total
// (nunca lanza): devuelve los valores o un error claro con la posición.
//
// Reglas (las dice la etiqueta del campo):
//   - los valores se separan con espacios, saltos de línea, tabuladores o «;»;
//   - el decimal puede ser coma o punto (12,5 o 12.5), sin separador de miles;
//   - signo opcional; sin notación científica ni otros caracteres.

export const VALORES_MAXIMOS = 500;
export const VALORES_MINIMOS = 2;
export const LARGO_MAXIMO = 20_000;
export const MAGNITUD_MAXIMA = 1e9;

const NUMERO = /^[+-]?\d{1,12}(?:[.,]\d{1,12})?$/;

export type Entrada =
  | { readonly ok: true; readonly valores: number[] }
  | { readonly ok: false; readonly error: string };

export function leerDatos(texto: unknown): Entrada {
  if (typeof texto !== 'string') return { ok: false, error: 'Escribe los datos como texto.' };
  if (texto.length > LARGO_MAXIMO) {
    return {
      ok: false,
      error: `El texto es demasiado largo (máximo ${String(LARGO_MAXIMO)} caracteres).`,
    };
  }
  const piezas = texto.split(/[\s;]+/).filter((p) => p !== '');
  if (piezas.length > VALORES_MAXIMOS) {
    return {
      ok: false,
      error: `Hay ${String(piezas.length)} valores: el máximo es ${String(VALORES_MAXIMOS)}.`,
    };
  }
  const valores: number[] = [];
  for (const [i, pieza] of piezas.entries()) {
    const posicion = `el valor ${String(i + 1)}`;
    if (!NUMERO.test(pieza)) {
      const pista =
        /^[+-]?\d+(?:,\d+){2,}$/.test(pieza) || /^[+-]?\d+[.,]\d+[.,]/.test(pieza)
          ? ' ¿Separaste con comas? La coma es el decimal: separa con espacios o «;».'
          : ' Usa solo dígitos, un signo y una coma o un punto decimal.';
      return { ok: false, error: `«${recortar(pieza)}» (${posicion}) no es un número.${pista}` };
    }
    const valor = Number(pieza.replace(',', '.'));
    if (!Number.isFinite(valor) || Math.abs(valor) > MAGNITUD_MAXIMA) {
      return {
        ok: false,
        error: `«${recortar(pieza)}» (${posicion}) es demasiado grande (máximo ${String(MAGNITUD_MAXIMA)} en valor absoluto).`,
      };
    }
    valores.push(valor);
  }
  if (valores.length < VALORES_MINIMOS) {
    const conComa = piezas.length === 1 && (piezas[0] ?? '').includes(',');
    return {
      ok: false,
      error: conComa
        ? `Solo hay un número (${piezas[0] ?? ''}): la coma es el decimal. Para separar valores usa espacios, saltos de línea o «;».`
        : `Escribe al menos ${String(VALORES_MINIMOS)} números para calcular las medidas.`,
    };
  }
  return { ok: true, valores };
}

/** Muestra en el mensaje como mucho 20 caracteres de lo escrito. */
function recortar(pieza: string): string {
  return pieza.length > 20 ? `${pieza.slice(0, 20)}…` : pieza;
}

/**
 * Un número como literal sin notación científica, con punto decimal (lo que lee
 * R y lo que vuelve a aceptar leerDatos con la coma cambiada): 0.0000001, no 1e-7.
 */
export function literal(valor: number): string {
  const corto = String(valor);
  if (!/e/i.test(corto)) return corto;
  return valor.toFixed(12).replace(/\.?0+$/, '');
}

/** Los valores como texto para el campo: separados por espacios, con coma decimal. */
export function escribirDatos(valores: readonly number[]): string {
  return valores.map((v) => literal(v).replace('.', ',')).join(' ');
}

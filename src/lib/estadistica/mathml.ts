// Fórmulas en MathML a partir de una sintaxis corta parecida a la de LaTeX.
// Lógica pura: devuelve un árbol de nodos con etiquetas y atributos de una lista
// blanca; el componente Mat.astro lo pinta con Astro (el texto se escapa), sin
// set:html. Una expresión mal escrita detiene el build con su posición.
//
// Sintaxis (lista cerrada):
//   números      12  3,5  0.25     (la coma pegada a dígitos es decimal; para una
//                                  lista, deja un espacio: «1, 2, 3»)
//   letras       x  n  P           (cada letra es una variable)
//   operadores   + - = < > ( ) [ ] | , ; : / ! ' *   y  \{ \}
//   grupos       { … }
//   índices      x_i  x^2  x_{i}^{2}
//   comandos     \frac{a}{b} \sqrt{a} \bar{x} \hat{p} \binom{n}{x} \text{palabras}
//                \op{Sop} (nombre de función en recta) \sum \int \prod \, (espacio)
//                griegas: \mu \sigma \lambda \pi \theta \alpha \beta \chi \rho \Sigma …
//                símbolos: \le \ge \ne \approx \cdot \times \infty \in \notin \subset
//                \cup \cap \emptyset \to \pm \ldots \mid
// Fuera de \text{…} y \op{…} solo se admite ASCII: una «μ» escrita tal cual se
// rechaza con su posición (se escribe \mu).

import { tieneCaracteresDeControl } from '../esquemas-contenido.ts';

export type EtiquetaHoja = 'mi' | 'mn' | 'mo' | 'mtext';
export type EtiquetaCaja =
  'mrow' | 'mfrac' | 'msqrt' | 'msub' | 'msup' | 'msubsup' | 'munderover' | 'mover' | 'mspace';

export const ATRIBUTOS_PERMITIDOS = [
  'mathvariant',
  'linethickness',
  'width',
  'accent',
  'largeop',
  'movablelimits',
  'stretchy',
] as const;
export type Atributo = (typeof ATRIBUTOS_PERMITIDOS)[number];
export type Atributos = Partial<Record<Atributo, string>>;

export type NodoMat =
  | { readonly tipo: EtiquetaHoja; readonly texto: string; readonly atributos?: Atributos }
  | {
      readonly tipo: EtiquetaCaja;
      readonly hijos: readonly NodoMat[];
      readonly atributos?: Atributos;
    };

export const ETIQUETAS_HOJA: readonly EtiquetaHoja[] = ['mi', 'mn', 'mo', 'mtext'];
export const ETIQUETAS_CAJA: readonly EtiquetaCaja[] = [
  'mrow',
  'mfrac',
  'msqrt',
  'msub',
  'msup',
  'msubsup',
  'munderover',
  'mover',
  'mspace',
];

export const LARGO_MAXIMO = 400;
export const PROFUNDIDAD_MAXIMA = 12;
export const NODOS_MAXIMOS = 500;

const GRIEGAS: Readonly<Record<string, string>> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  theta: 'θ',
  lambda: 'λ',
  mu: 'μ',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  phi: 'φ',
  chi: 'χ',
  omega: 'ω',
  Delta: 'Δ',
  Sigma: 'Σ',
  Phi: 'Φ',
  Omega: 'Ω',
};

const SIMBOLOS: Readonly<Record<string, string>> = {
  le: '≤',
  ge: '≥',
  ne: '≠',
  approx: '≈',
  cdot: '·',
  times: '×',
  infty: '∞',
  in: '∈',
  notin: '∉',
  subset: '⊂',
  cup: '∪',
  cap: '∩',
  emptyset: '∅',
  to: '→',
  pm: '±',
  ldots: '…',
  mid: '|',
};

const GRANDES: Readonly<Record<string, string>> = { sum: '∑', int: '∫', prod: '∏' };

/** Operadores de un carácter: el que se escribe → el que se muestra. */
const OPERADORES: Readonly<Record<string, string>> = {
  '+': '+',
  '-': '−',
  '=': '=',
  '<': '<',
  '>': '>',
  '(': '(',
  ')': ')',
  '[': '[',
  ']': ']',
  '|': '|',
  ',': ',',
  ';': ';',
  ':': ':',
  '/': '/',
  '!': '!',
  "'": '′',
  '*': '·',
};

/** Texto de \text{…} y \op{…}: letras (con tildes), dígitos, espacios y puntuación simple. */
const TEXTO_PERMITIDO = /^[\p{L}\p{N} .,;:%()-]{1,60}$/u;

export class ErrorMat extends Error {
  constructor(expresion: string, posicion: number, motivo: string) {
    super(`Fórmula «${expresion}», posición ${String(posicion + 1)}: ${motivo}`);
    this.name = 'ErrorMat';
  }
}

interface Opciones {
  /** En bloque, \sum y \prod llevan los límites arriba y abajo. */
  readonly bloque?: boolean;
}

/** Convierte la expresión en un árbol MathML (raíz: mrow). */
export function analizarMat(expresion: string, opciones: Opciones = {}): NodoMat {
  if (typeof expresion !== 'string') throw new Error('Fórmula: la expresión debe ser un texto.');
  const fuente = expresion.trim();
  if (fuente === '') throw new Error('Fórmula vacía.');
  if (fuente.length > LARGO_MAXIMO) {
    throw new Error(`Fórmula demasiado larga (máximo ${String(LARGO_MAXIMO)} caracteres).`);
  }
  if (tieneCaracteresDeControl(fuente)) {
    throw new Error('Fórmula con caracteres de control o invisibles.');
  }

  let i = 0;
  let nodos = 0;
  const bloque = opciones.bloque === true;

  const fallar = (motivo: string, en = i): never => {
    throw new ErrorMat(fuente, en, motivo);
  };
  const contar = <T extends NodoMat>(nodo: T): T => {
    nodos += 1;
    if (nodos > NODOS_MAXIMOS) fallar('la fórmula es demasiado grande.');
    return nodo;
  };
  const saltarEspacios = () => {
    while (fuente[i] === ' ') i += 1;
  };

  function leerNombre(): string {
    const inicio = i;
    while (i < fuente.length && /[A-Za-z]/.test(fuente[i] ?? '')) i += 1;
    if (i === inicio) fallar('falta el nombre del comando después de «\\».');
    return fuente.slice(inicio, i);
  }

  function leerTextoEntreLlaves(comando: string): string {
    saltarEspacios();
    if (fuente[i] !== '{') fallar(`\\${comando} necesita su texto entre llaves.`);
    const inicio = i + 1;
    const fin = fuente.indexOf('}', inicio);
    if (fin === -1) fallar('falta cerrar la llave «}».', inicio - 1);
    const contenido = fuente.slice(inicio, fin);
    if (!TEXTO_PERMITIDO.test(contenido)) {
      fallar(
        `el texto de \\${comando} solo admite letras, dígitos, espacios y . , ; : % ( ) -.`,
        inicio,
      );
    }
    i = fin + 1;
    return contenido;
  }

  /** Un argumento obligatorio: { … } o un solo átomo. */
  function argumento(comando: string, profundidad: number): NodoMat {
    saltarEspacios();
    if (i >= fuente.length || fuente[i] === '}') fallar(`a \\${comando} le falta un argumento.`);
    return atomo(profundidad);
  }

  function secuencia(profundidad: number, hastaLlave: boolean): NodoMat {
    if (profundidad > PROFUNDIDAD_MAXIMA) fallar('demasiados niveles anidados.');
    const hijos: NodoMat[] = [];
    for (;;) {
      saltarEspacios();
      if (i >= fuente.length) {
        if (hastaLlave) fallar('falta cerrar la llave «}».');
        break;
      }
      if (fuente[i] === '}') {
        if (!hastaLlave) fallar('sobra una llave «}».');
        break;
      }
      hijos.push(conIndices(atomo(profundidad), profundidad));
    }
    return contar({ tipo: 'mrow', hijos: ajustarParentesis(hijos) });
  }

  function conIndices(base: NodoMat, profundidad: number): NodoMat {
    let abajo: NodoMat | undefined;
    let arriba: NodoMat | undefined;
    for (;;) {
      saltarEspacios();
      const c = fuente[i];
      if (c !== '_' && c !== '^') break;
      i += 1;
      if (c === '_') {
        if (abajo !== undefined) fallar('índice «_» repetido.', i - 1);
        abajo = argumento('_', profundidad + 1);
      } else {
        if (arriba !== undefined) fallar('exponente «^» repetido.', i - 1);
        arriba = argumento('^', profundidad + 1);
      }
    }
    if (abajo === undefined && arriba === undefined) return base;
    const grande = base.tipo === 'mo' && base.atributos?.largeop === 'true';
    if (grande && bloque && 'texto' in base && base.texto !== '∫') {
      return contar({
        tipo: 'munderover',
        hijos: [base, abajo ?? vacio(), arriba ?? vacio()],
      });
    }
    if (abajo !== undefined && arriba !== undefined) {
      return contar({ tipo: 'msubsup', hijos: [base, abajo, arriba] });
    }
    if (abajo !== undefined) return contar({ tipo: 'msub', hijos: [base, abajo] });
    return contar({ tipo: 'msup', hijos: [base, arriba ?? vacio()] });
  }

  function vacio(): NodoMat {
    return contar({ tipo: 'mrow', hijos: [] });
  }

  function atomo(profundidad: number): NodoMat {
    if (profundidad > PROFUNDIDAD_MAXIMA) fallar('demasiados niveles anidados.');
    saltarEspacios();
    const c = fuente[i] ?? '';

    if (c === '{') {
      i += 1;
      const grupo = secuencia(profundidad + 1, true);
      i += 1; // la «}»
      // Un grupo de un solo elemento no necesita su propia fila.
      if ('hijos' in grupo && grupo.hijos.length === 1 && grupo.hijos[0] !== undefined) {
        return grupo.hijos[0];
      }
      return grupo;
    }

    if (/[0-9]/.test(c)) {
      const resto = fuente.slice(i);
      const numero = /^[0-9]+(?:[.,][0-9]+)?/.exec(resto)?.[0] ?? c;
      i += numero.length;
      return contar({ tipo: 'mn', texto: numero });
    }

    if (/[A-Za-z]/.test(c)) {
      i += 1;
      return contar({ tipo: 'mi', texto: c });
    }

    const operador = OPERADORES[c];
    if (operador !== undefined) {
      i += 1;
      return contar({ tipo: 'mo', texto: operador });
    }

    if (c === '\\') {
      const inicio = i;
      i += 1;
      const siguiente = fuente[i] ?? '';
      if (siguiente === '{' || siguiente === '}') {
        i += 1;
        return contar({ tipo: 'mo', texto: siguiente });
      }
      if (siguiente === ',') {
        i += 1;
        return contar({ tipo: 'mspace', hijos: [], atributos: { width: '0.17em' } });
      }
      const nombre = leerNombre();
      const griega = GRIEGAS[nombre];
      if (griega !== undefined) return contar({ tipo: 'mi', texto: griega });
      const simbolo = SIMBOLOS[nombre];
      if (simbolo !== undefined) return contar({ tipo: 'mo', texto: simbolo });
      const grande = GRANDES[nombre];
      if (grande !== undefined) {
        return contar({
          tipo: 'mo',
          texto: grande,
          atributos: { largeop: 'true', movablelimits: bloque ? 'false' : 'true' },
        });
      }
      switch (nombre) {
        case 'frac':
          return contar({
            tipo: 'mfrac',
            hijos: [argumento(nombre, profundidad + 1), argumento(nombre, profundidad + 1)],
          });
        case 'binom': {
          const arriba = argumento(nombre, profundidad + 1);
          const abajo = argumento(nombre, profundidad + 1);
          return contar({
            tipo: 'mrow',
            hijos: [
              contar({ tipo: 'mo', texto: '(' }),
              contar({ tipo: 'mfrac', hijos: [arriba, abajo], atributos: { linethickness: '0' } }),
              contar({ tipo: 'mo', texto: ')' }),
            ],
          });
        }
        case 'sqrt':
          return contar({ tipo: 'msqrt', hijos: [argumento(nombre, profundidad + 1)] });
        case 'bar':
        case 'hat':
          return contar({
            tipo: 'mover',
            hijos: [
              argumento(nombre, profundidad + 1),
              contar({
                tipo: 'mo',
                texto: nombre === 'bar' ? '¯' : '^',
                atributos: { stretchy: 'true' },
              }),
            ],
            atributos: { accent: 'true' },
          });
        case 'text':
          // El navegador recorta los espacios de los bordes: «a \text{ y } b» saldría «ayb».
          return contar({
            tipo: 'mtext',
            texto: leerTextoEntreLlaves(nombre).replace(/^ +| +$/g, '\u00a0'),
          });
        case 'op':
          return contar({
            tipo: 'mi',
            texto: leerTextoEntreLlaves(nombre),
            atributos: { mathvariant: 'normal' },
          });
        default:
          return fallar(`comando desconocido «\\${nombre}».`, inicio);
      }
    }

    if (c === '_' || c === '^') return fallar(`«${c}» sin nada antes.`);
    return fallar(`carácter no permitido «${c}».`);
  }

  const raiz = secuencia(0, false);
  if (raiz.tipo === 'mrow' && raiz.hijos.length === 0) fallar('la fórmula no tiene contenido.');
  return raiz;
}

// Un intervalo semiabierto, «[0, 1)», abre con uno y cierra con el otro.
const ABREN: readonly string[] = ['(', '['];
const CIERRAN: readonly string[] = [')', ']'];

/** El operador de un nodo, también si lleva un exponente o un subíndice encima. */
function operadorDe(nodo: NodoMat): string | undefined {
  if (nodo.tipo === 'mo') return nodo.texto;
  if (!['msup', 'msub', 'msubsup'].includes(nodo.tipo) || !('hijos' in nodo)) return undefined;
  const base = nodo.hijos[0];
  return base?.tipo === 'mo' ? base.texto : undefined;
}

/** ¿Hay dentro algo más alto que un renglón (fracción, binomio, sumatoria)? */
const esAlto = (nodo: NodoMat): boolean =>
  nodo.tipo === 'mfrac' ||
  nodo.atributos?.largeop === 'true' ||
  ('hijos' in nodo && nodo.hijos.some(esAlto));

function sinEstirar(nodo: NodoMat): NodoMat {
  if ('texto' in nodo) return { ...nodo, atributos: { ...nodo.atributos, stretchy: 'false' } };
  const [base, ...resto] = nodo.hijos;
  return base === undefined ? nodo : { ...nodo, hijos: [sinEstirar(base), ...resto] };
}

/**
 * MathML estira los paréntesis hasta lo más alto de su fila: en «f(x) = a/b», los
 * de f(x) crecerían como la fracción. Aquí solo crecen los que encierran algo alto.
 */
function ajustarParentesis(hijos: readonly NodoMat[]): NodoMat[] {
  const salida = [...hijos];
  const abiertos: number[] = [];
  hijos.forEach((nodo, i) => {
    const operador = operadorDe(nodo);
    if (operador === undefined) return;
    if (ABREN.includes(operador)) {
      abiertos.push(i);
      return;
    }
    if (!CIERRAN.includes(operador)) return;
    const inicio = abiertos.pop();
    if (inicio === undefined) return;
    if (hijos.slice(inicio + 1, i).some(esAlto)) return;
    for (const k of [inicio, i]) salida[k] = sinEstirar(hijos[k] ?? nodo);
  });
  return salida;
}

/** Texto plano equivalente (para tests y para un aria-label si hiciera falta). */
export function textoDeMat(nodo: NodoMat): string {
  if ('texto' in nodo) return nodo.texto;
  return nodo.hijos.map(textoDeMat).join('');
}

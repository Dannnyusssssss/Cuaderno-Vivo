// Tokenizador de R para colorear el código de los ejercicios en el build, con
// las mismas clases que el de C++ (codigo.css). Lógica pura y total: todo
// carácter cae en algún token y concatenarlos devuelve el texto original.

export type TipoTokenR = 'comentario' | 'cadena' | 'numero' | 'clave' | 'constante' | 'texto';

export interface TokenR {
  readonly tipo: TipoTokenR;
  readonly texto: string;
}

/** Clase de color de cada tipo (las de codigo.css); el texto normal va sin clase. */
export const CLASE_TOKEN_R: Readonly<Partial<Record<TipoTokenR, string>>> = {
  comentario: 'c-comment',
  cadena: 'c-string',
  numero: 'c-number',
  clave: 'c-keyword',
  constante: 'c-type',
};

const CLAVES = new Set([
  'if',
  'else',
  'for',
  'while',
  'repeat',
  'function',
  'return',
  'next',
  'break',
  'in',
]);
const CONSTANTES = new Set(['TRUE', 'FALSE', 'NULL', 'NA', 'NaN', 'Inf', 'T', 'F']);

const NUMERO = /^(?:0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)L?/;
const NOMBRE = /^(?:[A-Za-z]|\.(?![0-9]))[A-Za-z0-9._]*/;

export function tokenizarR(texto: string): TokenR[] {
  const tokens: TokenR[] = [];
  const agregar = (tipo: TipoTokenR, t: string) => {
    const ultimo = tokens.at(-1);
    if (tipo === 'texto' && ultimo?.tipo === 'texto') {
      tokens[tokens.length - 1] = { tipo, texto: ultimo.texto + t };
    } else {
      tokens.push({ tipo, texto: t });
    }
  };
  let i = 0;
  while (i < texto.length) {
    const resto = texto.slice(i);
    const c = texto[i] ?? '';
    if (c === '#') {
      const fin = texto.indexOf('\n', i);
      const t = fin === -1 ? resto : texto.slice(i, fin);
      agregar('comentario', t);
      i += t.length;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < texto.length && texto[j] !== c && texto[j] !== '\n') {
        j += texto[j] === '\\' ? 2 : 1;
      }
      const t = texto.slice(i, Math.min(j + 1, texto.length));
      agregar('cadena', t);
      i += t.length;
      continue;
    }
    const numero = /[0-9.]/.test(c) ? NUMERO.exec(resto)?.[0] : undefined;
    if (numero !== undefined) {
      agregar('numero', numero);
      i += numero.length;
      continue;
    }
    const nombre = NOMBRE.exec(resto)?.[0];
    if (nombre !== undefined) {
      agregar(
        CLAVES.has(nombre) ? 'clave' : CONSTANTES.has(nombre) ? 'constante' : 'texto',
        nombre,
      );
      i += nombre.length;
      continue;
    }
    agregar('texto', c);
    i += 1;
  }
  return tokens;
}

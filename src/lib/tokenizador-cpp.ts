// Tokenizador propio de C++ para el resaltado de código y para leer las
// declaraciones de los .h (test del diagrama de clases). Lineal: recorre el
// texto una vez, sin expresiones regulares con retroceso. Cubre el C++ de los
// ejercicios del curso (C++11); no pretende ser un compilador.
//
// El resaltado usa clases (c-keyword, c-type…), nunca estilos en línea: la CSP
// bloquea el atributo style.

export type TipoToken =
  | 'comentario'
  | 'preprocesador'
  | 'cadena'
  | 'numero'
  | 'palabra-clave'
  | 'tipo'
  | 'identificador'
  | 'texto';

export interface Token {
  readonly tipo: TipoToken;
  readonly texto: string;
}

/** Palabras reservadas de C++11 (más NULL, que en el curso se usa como tal). */
const PALABRAS_CLAVE = new Set([
  'alignas',
  'alignof',
  'and',
  'and_eq',
  'asm',
  'auto',
  'bitand',
  'bitor',
  'bool',
  'break',
  'case',
  'catch',
  'char',
  'char16_t',
  'char32_t',
  'class',
  'compl',
  'const',
  'constexpr',
  'const_cast',
  'continue',
  'decltype',
  'default',
  'delete',
  'do',
  'double',
  'dynamic_cast',
  'else',
  'enum',
  'explicit',
  'export',
  'extern',
  'false',
  'float',
  'for',
  'friend',
  'goto',
  'if',
  'inline',
  'int',
  'long',
  'mutable',
  'namespace',
  'new',
  'noexcept',
  'not',
  'not_eq',
  'nullptr',
  'operator',
  'or',
  'or_eq',
  'private',
  'protected',
  'public',
  'register',
  'reinterpret_cast',
  'return',
  'short',
  'signed',
  'sizeof',
  'static',
  'static_assert',
  'static_cast',
  'struct',
  'switch',
  'template',
  'this',
  'thread_local',
  'throw',
  'true',
  'try',
  'typedef',
  'typeid',
  'typename',
  'union',
  'unsigned',
  'using',
  'virtual',
  'void',
  'volatile',
  'wchar_t',
  'while',
  'xor',
  'xor_eq',
  'NULL',
]);

/** Tipos de la biblioteca estándar que aparecen en el curso. */
const TIPOS_ESTANDAR = new Set([
  'std',
  'string',
  'size_t',
  'istream',
  'ostream',
  'ifstream',
  'ofstream',
  'fstream',
]);

/** Clase CSS de cada tipo de token (los que no la tienen usan el color base). */
export const CLASE_TOKEN: Readonly<Partial<Record<TipoToken, string>>> = {
  comentario: 'c-comment',
  preprocesador: 'c-preprocessor',
  cadena: 'c-string',
  numero: 'c-number',
  'palabra-clave': 'c-keyword',
  tipo: 'c-type',
};

const esLetra = (c: string) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
const esDigito = (c: string) => c >= '0' && c <= '9';
const esMayuscula = (c: string) => c >= 'A' && c <= 'Z';
const esMinuscula = (c: string) => c >= 'a' && c <= 'z';

/** Nombre de clase del curso: PascalCase («Nodo», «ListaDoble»), no MAYÚSCULAS. */
function pareceClase(palabra: string): boolean {
  const [primera = '', segunda = ''] = palabra;
  return esMayuscula(primera) && esMinuscula(segunda);
}

function clasificar(palabra: string): TipoToken {
  if (PALABRAS_CLAVE.has(palabra)) return 'palabra-clave';
  if (TIPOS_ESTANDAR.has(palabra) || pareceClase(palabra)) return 'tipo';
  return 'identificador';
}

/** Posición donde termina una cadena o un carácter que empieza en `inicio`. */
function finDeLiteral(texto: string, inicio: number, comilla: string): number {
  let i = inicio + 1;
  while (i < texto.length) {
    const c = texto[i];
    if (c === '\\') {
      i += 2;
      continue;
    }
    if (c === comilla) return i + 1;
    if (c === '\n') return i;
    i += 1;
  }
  return texto.length;
}

/** Divide el código en tokens; concatenar sus textos devuelve el original. */
export function tokenizar(texto: string): Token[] {
  const tokens: Token[] = [];
  const agregar = (tipo: TipoToken, fragmento: string) => {
    const ultimo = tokens[tokens.length - 1];
    if (tipo === 'texto' && ultimo?.tipo === 'texto') {
      tokens[tokens.length - 1] = { tipo, texto: ultimo.texto + fragmento };
    } else {
      tokens.push({ tipo, texto: fragmento });
    }
  };

  let i = 0;
  let inicioDeLinea = true;
  let despuesDeInclude = false;

  while (i < texto.length) {
    const c = texto[i] ?? '';
    const siguiente = texto[i + 1] ?? '';

    if (c === '\n') {
      agregar('texto', c);
      i += 1;
      inicioDeLinea = true;
      despuesDeInclude = false;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') {
      agregar('texto', c);
      i += 1;
      continue;
    }

    if (c === '/' && siguiente === '/') {
      const fin = texto.indexOf('\n', i);
      const hasta = fin === -1 ? texto.length : fin;
      agregar('comentario', texto.slice(i, hasta));
      i = hasta;
      continue;
    }
    if (c === '/' && siguiente === '*') {
      const fin = texto.indexOf('*/', i + 2);
      const hasta = fin === -1 ? texto.length : fin + 2;
      agregar('comentario', texto.slice(i, hasta));
      i = hasta;
      inicioDeLinea = false;
      continue;
    }

    if (c === '#' && inicioDeLinea) {
      let fin = i + 1;
      while (fin < texto.length && esLetra(texto[fin] ?? '')) fin += 1;
      const directiva = texto.slice(i, fin);
      agregar('preprocesador', directiva);
      despuesDeInclude = directiva === '#include';
      i = fin;
      inicioDeLinea = false;
      continue;
    }
    inicioDeLinea = false;

    if (c === '<' && despuesDeInclude) {
      // Solo el primer «<» de la línea, y buscando «>» hasta el fin de línea: lineal.
      despuesDeInclude = false;
      let fin = i + 1;
      while (fin < texto.length && texto[fin] !== '>' && texto[fin] !== '\n') fin += 1;
      if (texto[fin] === '>') {
        agregar('cadena', texto.slice(i, fin + 1));
        i = fin + 1;
        continue;
      }
    }

    if (c === '"' || c === "'") {
      const fin = finDeLiteral(texto, i, c);
      agregar('cadena', texto.slice(i, fin));
      i = fin;
      continue;
    }

    if (esDigito(c) || (c === '.' && esDigito(siguiente))) {
      let fin = i + 1;
      while (fin < texto.length) {
        const d = texto[fin] ?? '';
        if (esDigito(d) || esLetra(d) || d === '.' || d === "'") fin += 1;
        else break;
      }
      agregar('numero', texto.slice(i, fin));
      i = fin;
      continue;
    }

    if (esLetra(c)) {
      let fin = i + 1;
      while (fin < texto.length && (esLetra(texto[fin] ?? '') || esDigito(texto[fin] ?? ''))) {
        fin += 1;
      }
      const palabra = texto.slice(i, fin);
      agregar(clasificar(palabra), palabra);
      i = fin;
      continue;
    }

    agregar('texto', c);
    i += 1;
  }

  return tokens;
}

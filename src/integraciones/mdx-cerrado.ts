// Plugin de compilación del MDX: el contenido de una unidad solo puede usar los
// componentes registrados (src/config/mdx.ts) y Markdown. Detiene el build, con
// el archivo, la línea y el motivo, ante:
//   - import/export dentro del MDX (traería componentes o código sin registrar);
//   - expresiones {…} que ejecutan código (se permiten solo los comentarios);
//   - etiquetas HTML sueltas (<div>, <span style>…) y fragmentos <>…</>;
//   - componentes que no están en el registro, o con nombre compuesto (a.b);
//   - atributos {...spread}, style, class, on*, directivas con «:» y valores
//     {…} que no sean datos literales en JSON;
//   - enlaces a javascript:, data: u otros esquemas (solo rutas, #, https y
//     mailto) e imágenes que no sean archivos propios;
//   - cualquier tipo de nodo que no esté en la lista blanca (directivas…).
//
// Trabaja sobre el árbol mdast que da el procesador de Markdown de Astro. Los
// tipos son locales y mínimos: describen solo lo que se lee del árbol.

import { fileURLToPath } from 'node:url';
import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';
import { COMPONENTES_MDX, COMPONENTES_MDX_ESTADISTICA } from '../config/mdx.ts';

interface Posicion {
  readonly start?: { readonly line?: number; readonly column?: number };
}

interface ValorExpresion {
  readonly type: string;
  readonly value: string;
}

interface Atributo {
  readonly type: string;
  readonly name?: string;
  readonly value?: string | ValorExpresion | null | undefined;
}

export interface NodoMdx {
  readonly type: string;
  readonly name?: string | null;
  readonly value?: unknown;
  /** Destino de link, image y definition. */
  readonly url?: unknown;
  /** Lista en los elementos JSX; objeto en las directivas (no se leen). */
  readonly attributes?: unknown;
  readonly children?: readonly NodoMdx[];
  readonly position?: Posicion | undefined;
}

export interface ProblemaMdx {
  readonly linea: number | undefined;
  readonly motivo: string;
}

const ATRIBUTO_PROHIBIDO = /^(style|class|classname|on[a-z]+)$/i;

/**
 * Nodos de Markdown permitidos tal cual (los de MDX se revisan aparte). Todo
 * tipo que no esté aquí se rechaza: si un día se activan las directivas u otra
 * extensión del procesador, el registro no se abre sin aviso.
 */
const NODOS_MARKDOWN = new Set([
  'root',
  'yaml',
  'toml',
  'paragraph',
  'heading',
  'thematicBreak',
  'blockquote',
  'list',
  'listItem',
  'code',
  'text',
  'emphasis',
  'strong',
  'delete',
  'inlineCode',
  'break',
  'table',
  'tableRow',
  'tableCell',
  'linkReference',
  'imageReference',
  'footnoteDefinition',
  'footnoteReference',
]);

/** Quita lo que el navegador ignora en una URL (espacios y controles ASCII). */
function normalizarUrl(url: string): string {
  let limpia = '';
  for (const caracter of url) {
    const codigo = caracter.codePointAt(0) ?? 0;
    if (codigo > 0x20 && codigo !== 0x7f) limpia += caracter;
  }
  return limpia.toLowerCase();
}

const CON_ESQUEMA = /^[a-z][a-z0-9+.-]*:/;

/**
 * ¿Destino permitido para un enlace? Rutas relativas, anclas «#…», https y
 * mailto. Nada de javascript:, data:, vbscript: ni otros esquemas.
 */
export function esDestinoDeEnlacePermitido(url: string): boolean {
  const limpia = normalizarUrl(url);
  // «//host/…» lleva a otro sitio sin decir el esquema: se pide https:// explícito.
  if (limpia.startsWith('//')) return false;
  if (!CON_ESQUEMA.test(limpia)) return true;
  return limpia.startsWith('https://') || limpia.startsWith('mailto:');
}

/** ¿Fuente permitida para una imagen? Solo propias (rutas relativas): nada externo. */
export function esFuenteDeImagenPermitida(url: string): boolean {
  const limpia = normalizarUrl(url);
  return limpia !== '' && !limpia.startsWith('//') && !CON_ESQUEMA.test(limpia);
}

/**
 * ¿La expresión {…} solo tiene comentarios? «/* … *\/» repetidos y espacios.
 * El cuerpo del comentario no puede contener «*\/»: así no se cuela código entre
 * dos comentarios.
 */
const SOLO_COMENTARIOS = /^\s*(?:\/\*(?:[^*]|\*(?!\/))*\*\/\s*)*$/;

export function soloComentarios(expresion: unknown): boolean {
  return typeof expresion === 'string' && SOLO_COMENTARIOS.test(expresion);
}

/**
 * ¿El valor {…} de un atributo es un literal de datos? Se acepta solo si es
 * JSON válido (número, texto, booleano, null, lista u objeto): JSON es un
 * subconjunto de las expresiones de JavaScript sin identificadores, llamadas
 * ni funciones, así que compila al mismo dato y no ejecuta nada.
 */
export function esLiteralDeDatos(expresion: string): boolean {
  try {
    // En un literal de objeto de JavaScript, la clave «__proto__» cambia el
    // prototipo (en JSON es una clave más). Se revisa la clave ya decodificada:
    // así tampoco pasa escrita con escapes Unicode.
    JSON.parse(expresion, (clave: string, valor: unknown) => {
      if (clave === '__proto__') throw new Error('__proto__');
      return valor;
    });
    return true;
  } catch {
    return false;
  }
}

function esAtributo(valor: unknown): valor is Atributo {
  return (
    typeof valor === 'object' && valor !== null && typeof (valor as Atributo).type === 'string'
  );
}

function revisarAtributos(nodo: NodoMdx, nombre: string, problemas: ProblemaMdx[]): void {
  const linea = nodo.position?.start?.line;
  const atributos: readonly unknown[] = Array.isArray(nodo.attributes) ? nodo.attributes : [];
  for (const atributo of atributos) {
    if (
      !esAtributo(atributo) ||
      atributo.type !== 'mdxJsxAttribute' ||
      typeof atributo.name !== 'string'
    ) {
      problemas.push({ linea, motivo: `<${nombre}> tiene un atributo {...} que no se permite.` });
      continue;
    }
    const nombreAtributo = atributo.name;
    if (nombreAtributo.includes(':') || ATRIBUTO_PROHIBIDO.test(nombreAtributo)) {
      problemas.push({
        linea,
        motivo: `<${nombre}> usa el atributo «${nombreAtributo}», que no se permite en el contenido.`,
      });
      continue;
    }
    const valor = atributo.value;
    if (typeof valor === 'object' && valor !== null && !esLiteralDeDatos(valor.value)) {
      problemas.push({
        linea,
        motivo: `<${nombre} ${nombreAtributo}={…}> solo admite datos literales en JSON (números, textos entre comillas dobles, listas u objetos).`,
      });
    }
  }
}

/** Recorre el árbol y devuelve cada uso no permitido, en orden de aparición. */
export function revisarArbolMdx(
  raiz: NodoMdx,
  permitidos: ReadonlySet<string> = new Set(COMPONENTES_MDX),
): ProblemaMdx[] {
  const problemas: ProblemaMdx[] = [];
  const pendientes: NodoMdx[] = [raiz];

  while (pendientes.length > 0) {
    const nodo = pendientes.pop();
    if (nodo === undefined) break;
    const linea = nodo.position?.start?.line;

    switch (nodo.type) {
      case 'mdxjsEsm':
        problemas.push({ linea, motivo: 'import y export no se permiten en el contenido.' });
        break;
      case 'mdxFlowExpression':
      case 'mdxTextExpression':
        if (!soloComentarios(nodo.value)) {
          problemas.push({
            linea,
            motivo:
              'Las expresiones {…} no se permiten en el contenido (solo comentarios {/* … */}).',
          });
        }
        break;
      case 'html':
        problemas.push({ linea, motivo: 'El HTML suelto no se permite en el contenido.' });
        break;
      case 'mdxJsxFlowElement':
      case 'mdxJsxTextElement': {
        const nombre = nodo.name;
        if (nombre === null || nombre === undefined) {
          problemas.push({
            linea,
            motivo: 'Los fragmentos <>…</> no se permiten en el contenido.',
          });
        } else if (!permitidos.has(nombre)) {
          const esHtml = /^[a-z]/.test(nombre);
          problemas.push({
            linea,
            motivo: esHtml
              ? `La etiqueta HTML <${nombre}> no se permite en el contenido: usa Markdown o un componente registrado.`
              : `<${nombre}> no está en el registro de componentes MDX (src/config/mdx.ts).`,
          });
        } else {
          revisarAtributos(nodo, nombre, problemas);
        }
        break;
      }
      case 'link':
      case 'definition':
        if (typeof nodo.url !== 'string' || !esDestinoDeEnlacePermitido(nodo.url)) {
          problemas.push({
            linea,
            motivo:
              'El destino del enlace no se permite: usa una ruta del sitio, #ancla, https:// o mailto:.',
          });
        }
        break;
      case 'image':
        if (typeof nodo.url !== 'string' || !esFuenteDeImagenPermitida(nodo.url)) {
          problemas.push({
            linea,
            motivo: 'La imagen debe ser un archivo propio (ruta relativa): nada externo ni data:.',
          });
        }
        break;
      default:
        if (!NODOS_MARKDOWN.has(nodo.type)) {
          problemas.push({
            linea,
            motivo: `El tipo de contenido «${nodo.type}» no está permitido en el contenido.`,
          });
        }
        break;
    }

    const hijos = nodo.children ?? [];
    for (let i = hijos.length - 1; i >= 0; i -= 1) {
      const hijo = hijos[i];
      if (hijo !== undefined) pendientes.push(hijo);
    }
  }

  return problemas;
}

/** Mensaje de error con todos los problemas de un archivo. */
export function mensajeDeProblemas(ruta: string, problemas: readonly ProblemaMdx[]): string {
  const detalle = problemas
    .map((p) => `  línea ${p.linea === undefined ? '?' : String(p.linea)}: ${p.motivo}`)
    .join('\n');
  return `Contenido MDX no permitido en ${ruta}:\n${detalle}`;
}

/**
 * Componentes que admite un archivo: el registro común y, en el contenido de
 * Estadística (sus unidades, su borrador y su unidad de prueba), también los suyos.
 */
export function permitidosPara(archivo: URL | undefined): ReadonlySet<string> {
  const ruta = archivo === undefined ? '' : fileURLToPath(archivo).replaceAll('\\', '/');
  return /\/(src\/content|tests\/fixtures)\/estadistica\//.test(ruta)
    ? new Set<string>([...COMPONENTES_MDX, ...COMPONENTES_MDX_ESTADISTICA])
    : new Set<string>(COMPONENTES_MDX);
}

/** Revisa un documento y, si hay problemas, lanza un error con todos ellos. */
export function exigirMdxCerrado(raiz: NodoMdx, archivo: URL | undefined): void {
  const problemas = revisarArbolMdx(raiz, permitidosPara(archivo));
  if (problemas.length === 0) return;
  const ruta = archivo === undefined ? '(archivo MDX)' : fileURLToPath(archivo);
  throw new Error(mensajeDeProblemas(ruta, problemas));
}

type PluginMdast = NonNullable<SatteriProcessorOptions['mdastPlugins']>[number];

/**
 * Plugin para el procesador de Markdown de Astro (satteri, `mdastPlugins`):
 * revisa el árbol antes que cualquier otro paso y detiene la compilación.
 */
export const mdxCerrado = {
  name: 'mdx-cerrado',
  // Pide las posiciones para poder informar la línea.
  options: { position: true },
  before: (raiz, contexto) => {
    exigirMdxCerrado(raiz, contexto.fileURL);
  },
} satisfies PluginMdast;

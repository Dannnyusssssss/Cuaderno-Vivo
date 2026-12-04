// Claves y bloques críticos de una unidad (interruptor «Resaltar claves»).
//
// En el MDX, `<Clave significa="…">término</Clave>` marca un término clave dentro
// de una frase y `<Critico>…</Critico>` un bloque que no se puede saltar. Este
// módulo revisa su uso sobre el árbol mdast (lógica pura, probada aparte) y arma
// la lista «Claves de este subtema» que el build añade al final de cada subtema
// con al menos una clave. El plugin de compilación está en
// src/integraciones/claves-subtema.ts.
//
// Un subtema empieza en un título h2 o h3 de la raíz que lleva su número
// («## 0.3 Punteros…») y termina en el siguiente título con número o en el
// siguiente h2 sin número (o en un h1). Las claves y los bloques críticos solo van dentro de
// un subtema: la lista tiene que tener dónde ir.

import { anclaDeSubtema } from './anclas.ts';
import { tieneCaracteresDeControl } from './esquemas-contenido.ts';

/** Topes del marcado: si todo es clave, nada destaca. */
export const TOPES_CLAVES = {
  /** Caracteres del término (el texto de <Clave>). */
  termino: 60,
  /** Caracteres de `significa` (los mismos que la frase corta de Estudio). */
  significa: 200,
  /** Claves por subtema. */
  clavesPorSubtema: 8,
  /** Bloques críticos por subtema. */
  criticosPorSubtema: 2,
} as const;

export const TITULO_LISTA_CLAVES = 'Claves de este subtema';

interface Posicion {
  readonly start?: { readonly line?: number };
}

/** Nodo mdast tal como se lee: tipos locales y mínimos. */
export interface NodoClaves {
  readonly type: string;
  readonly name?: string | null;
  readonly value?: unknown;
  readonly depth?: unknown;
  readonly attributes?: unknown;
  readonly children?: readonly NodoClaves[];
  readonly position?: Posicion | undefined;
}

/** Nodo que el build inserta (nodo propio de mdast con `data.hName`, o texto/código). */
export interface NodoGenerado {
  readonly type: string;
  readonly value?: string;
  readonly children?: readonly NodoGenerado[];
  readonly data?: {
    readonly hName: string;
    readonly hProperties?: Readonly<Record<string, string | readonly string[]>>;
  };
}

export interface ClaveEncontrada {
  /** Texto del término, para la comprobación de repetidas y los mensajes. */
  readonly texto: string;
  /** Hijos del término (texto, `código` o *énfasis*), para repetirlo con su formato. */
  readonly termino: readonly NodoGenerado[];
  readonly significa: string;
}

export interface SeccionConClaves {
  /** Ancla del subtema («0-3»). */
  readonly ancla: string;
  /**
   * Índice, entre los hijos de la raíz, del nodo antes del que va la lista (el
   * título que cierra el subtema), o null si el subtema llega al final.
   */
  readonly antesDe: number | null;
  readonly claves: readonly ClaveEncontrada[];
}

export interface ProblemaClaves {
  readonly linea: number | undefined;
  readonly motivo: string;
}

export interface RevisionClaves {
  readonly problemas: readonly ProblemaClaves[];
  /** Subtemas con al menos una clave, en orden. */
  readonly secciones: readonly SeccionConClaves[];
  /** ¿Hay alguna clave o bloque crítico en el documento? */
  readonly hayMarcas: boolean;
}

interface Contexto {
  readonly enTitulo: boolean;
  readonly enEnlace: boolean;
  readonly enResaltador: boolean;
  readonly enCritico: boolean;
  /** Dentro de una nota al margen o una nota adhesiva. */
  readonly enApartado: boolean;
}

interface Seccion {
  readonly ancla: string;
  readonly linea: number | undefined;
  readonly claves: ClaveEncontrada[];
  readonly vistas: Set<string>;
  criticos: number;
}

const ES_ELEMENTO = new Set(['mdxJsxFlowElement', 'mdxJsxTextElement']);

const linea = (nodo: NodoClaves): number | undefined => nodo.position?.start?.line;

/** Texto plano de un nodo: sus textos y su código en línea. */
export function textoDeNodo(nodo: NodoClaves): string {
  if (nodo.type === 'text' || nodo.type === 'inlineCode') {
    return typeof nodo.value === 'string' ? nodo.value : '';
  }
  return (nodo.children ?? []).map(textoDeNodo).join('');
}

/** Clave de comparación de un término: sin mayúsculas ni espacios de más. */
export function normalizarTermino(texto: string): string {
  return texto.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
}

/**
 * Copia los hijos de <Clave> para repetirlos en la lista: solo texto, `código`
 * y *énfasis* con texto o código. Devuelve null si hay otra cosa.
 */
export function copiarTermino(hijos: readonly NodoClaves[]): NodoGenerado[] | null {
  const copia: NodoGenerado[] = [];
  for (const hijo of hijos) {
    if ((hijo.type === 'text' || hijo.type === 'inlineCode') && typeof hijo.value === 'string') {
      copia.push({ type: hijo.type, value: hijo.value });
    } else if (hijo.type === 'emphasis') {
      const dentro = copiarTermino(hijo.children ?? []);
      if (dentro === null || dentro.some((n) => n.type === 'emphasis')) return null;
      copia.push({ type: 'emphasis', children: dentro });
    } else {
      return null;
    }
  }
  return copia;
}

interface AtributoLeido {
  readonly type?: unknown;
  readonly name?: unknown;
  readonly value?: unknown;
}

function atributos(nodo: NodoClaves): readonly AtributoLeido[] {
  return Array.isArray(nodo.attributes) ? (nodo.attributes as readonly AtributoLeido[]) : [];
}

/** Revisa un texto obligatorio de una línea. Devuelve el texto limpio o el motivo del fallo. */
function textoValido(
  valor: string,
  maximo: number,
  nombre: string,
): { ok: true; texto: string } | { ok: false; motivo: string } {
  const limpio = valor.trim().replace(/\s+/g, ' ');
  if (limpio === '') return { ok: false, motivo: `${nombre} está vacío.` };
  if (limpio.length > maximo) {
    return {
      ok: false,
      motivo: `${nombre} tiene ${String(limpio.length)} caracteres (máximo ${String(maximo)}).`,
    };
  }
  if (tieneCaracteresDeControl(limpio)) {
    return { ok: false, motivo: `${nombre} tiene caracteres de control.` };
  }
  return { ok: true, texto: limpio };
}

/**
 * Revisa las claves y los bloques críticos de un documento MDX y reúne, por
 * subtema, lo que irá en su lista. No cambia el árbol.
 */
export function revisarClaves(raiz: NodoClaves): RevisionClaves {
  const problemas: ProblemaClaves[] = [];
  const secciones: SeccionConClaves[] = [];
  let hayMarcas = false;
  let actual: Seccion | null = null;

  const problema = (nodo: NodoClaves, motivo: string): void => {
    problemas.push({ linea: linea(nodo), motivo });
  };

  const cerrar = (antesDe: number | null): void => {
    if (actual === null) return;
    const seccion: Seccion = actual;
    if (seccion.claves.length > TOPES_CLAVES.clavesPorSubtema) {
      problemas.push({
        linea: seccion.linea,
        motivo: `El subtema ${seccion.ancla.replaceAll('-', '.')} tiene ${String(seccion.claves.length)} claves (máximo ${String(TOPES_CLAVES.clavesPorSubtema)}): si todo es clave, nada destaca.`,
      });
    }
    if (seccion.criticos > TOPES_CLAVES.criticosPorSubtema) {
      problemas.push({
        linea: seccion.linea,
        motivo: `El subtema ${seccion.ancla.replaceAll('-', '.')} tiene ${String(seccion.criticos)} bloques <Critico> (máximo ${String(TOPES_CLAVES.criticosPorSubtema)}).`,
      });
    }
    if (seccion.claves.length > 0) {
      secciones.push({ ancla: seccion.ancla, antesDe, claves: seccion.claves });
    }
    actual = null;
  };

  const revisarClave = (nodo: NodoClaves, ctx: Contexto): void => {
    if (nodo.type === 'mdxJsxFlowElement') {
      problema(
        nodo,
        '<Clave> va dentro de una frase, no sola en su línea (al empezar una línea o un elemento de lista, Prettier la separa: pon texto antes).',
      );
      return;
    }
    if (ctx.enTitulo) problema(nodo, '<Clave> no va en un título.');
    if (ctx.enEnlace) problema(nodo, '<Clave> no va dentro de un enlace.');
    if (ctx.enResaltador) problema(nodo, '<Clave> no va dentro de <Resaltador>.');

    let significa: string | null = null;
    if (atributos(nodo).filter((a) => a.name === 'significa').length > 1) {
      problema(nodo, '<Clave> repite «significa».');
    }
    for (const atributo of atributos(nodo)) {
      if (atributo.type !== 'mdxJsxAttribute' || atributo.name !== 'significa') {
        const nombre = typeof atributo.name === 'string' ? atributo.name : '{…}';
        problema(nodo, `<Clave> solo admite «significa» (sobra «${nombre}»).`);
      } else if (typeof atributo.value !== 'string') {
        problema(nodo, '<Clave significa> debe ser un texto entre comillas.');
      } else {
        const revisado = textoValido(atributo.value, TOPES_CLAVES.significa, '«significa»');
        if (revisado.ok) significa = revisado.texto;
        else problema(nodo, `<Clave>: ${revisado.motivo}`);
      }
    }
    if (significa === null && !atributos(nodo).some((a) => a.name === 'significa')) {
      problema(nodo, '<Clave> necesita «significa»: lo que se repite en la lista del subtema.');
    }

    const termino = copiarTermino(nodo.children ?? []);
    if (termino === null) {
      problema(nodo, '<Clave> solo admite texto, `código` o *énfasis* dentro.');
      return;
    }
    const revisado = textoValido(textoDeNodo(nodo), TOPES_CLAVES.termino, 'el término');
    if (!revisado.ok) {
      problema(nodo, `<Clave>: ${revisado.motivo}`);
      return;
    }
    if (actual === null) {
      problema(
        nodo,
        `<Clave> «${revisado.texto}» está fuera de un subtema (va tras un título con número).`,
      );
      return;
    }
    hayMarcas = true;
    const normal = normalizarTermino(revisado.texto);
    if (actual.vistas.has(normal)) {
      problema(
        nodo,
        `<Clave> «${revisado.texto}» ya es clave en ${actual.ancla.replaceAll('-', '.')}: márcala una sola vez, donde se explica.`,
      );
      return;
    }
    actual.vistas.add(normal);
    if (significa !== null) actual.claves.push({ texto: revisado.texto, termino, significa });
  };

  const revisarCritico = (nodo: NodoClaves, ctx: Contexto): void => {
    if (nodo.type === 'mdxJsxTextElement') {
      problema(nodo, '<Critico> va en su propio bloque, no dentro de una frase.');
    }
    if (ctx.enCritico) problema(nodo, '<Critico> no va dentro de otro <Critico>.');
    if (ctx.enApartado) problema(nodo, '<Critico> no va en una nota: tiene que estar en el texto.');
    for (const atributo of atributos(nodo)) {
      const nombre = typeof atributo.name === 'string' ? atributo.name : '{…}';
      problema(nodo, `<Critico> no admite atributos (sobra «${nombre}»).`);
    }
    if (textoDeNodo(nodo).trim() === '') problema(nodo, '<Critico> está vacío.');
    if (actual === null) {
      problema(nodo, '<Critico> está fuera de un subtema (va tras un título con número).');
    } else {
      hayMarcas = true;
      actual.criticos += 1;
    }
  };

  const recorrer = (nodo: NodoClaves, ctx: Contexto): void => {
    let siguiente = ctx;
    if (ES_ELEMENTO.has(nodo.type)) {
      switch (nodo.name) {
        case 'Clave':
          revisarClave(nodo, ctx);
          return;
        case 'Critico':
          revisarCritico(nodo, ctx);
          siguiente = { ...ctx, enCritico: true };
          break;
        case 'Resaltador':
          siguiente = { ...ctx, enResaltador: true };
          break;
        case 'Margen':
        case 'NotaAdhesiva':
          siguiente = { ...ctx, enApartado: true };
          break;
        default:
          break;
      }
    } else if (nodo.type === 'heading') {
      siguiente = { ...ctx, enTitulo: true };
    } else if (nodo.type === 'link' || nodo.type === 'linkReference') {
      siguiente = { ...ctx, enEnlace: true };
    }
    for (const hijo of nodo.children ?? []) recorrer(hijo, siguiente);
  };

  const inicial: Contexto = {
    enTitulo: false,
    enEnlace: false,
    enResaltador: false,
    enCritico: false,
    enApartado: false,
  };

  const hijos = raiz.children ?? [];
  hijos.forEach((hijo, i) => {
    if (hijo.type === 'heading' && hijo.depth === 1) {
      cerrar(i);
    } else if (hijo.type === 'heading' && (hijo.depth === 2 || hijo.depth === 3)) {
      const ancla = anclaDeSubtema(textoDeNodo(hijo));
      if (ancla !== null) {
        cerrar(i);
        actual = { ancla, linea: linea(hijo), claves: [], vistas: new Set(), criticos: 0 };
      } else if (hijo.depth === 2) {
        cerrar(i);
      }
    }
    recorrer(hijo, inicial);
  });
  cerrar(null);

  return { problemas, secciones, hayMarcas };
}

/** Nodo propio de mdast que se pinta como el elemento `hName`. */
function elemento(
  type: string,
  hName: string,
  children: readonly NodoGenerado[],
  hProperties?: Readonly<Record<string, string | readonly string[]>>,
): NodoGenerado {
  return {
    type,
    children,
    data: hProperties === undefined ? { hName } : { hName, hProperties },
  };
}

/**
 * La lista «Claves de este subtema» (HTML del build, sin JS): una lista de
 * definiciones con cada término y su significado, visible en Completo y
 * Esencial, que se imprime.
 */
export function listaDeClaves(claves: readonly ClaveEncontrada[]): NodoGenerado {
  const filas = claves.flatMap((c) => [
    elemento('clavesTermino', 'dt', c.termino),
    elemento('clavesSignificado', 'dd', [{ type: 'text', value: c.significa }]),
  ]);
  return elemento(
    'clavesSubtema',
    'div',
    [
      elemento('clavesTitulo', 'p', [{ type: 'text', value: TITULO_LISTA_CLAVES }], {
        className: ['claves-subtema__titulo'],
      }),
      elemento('clavesLista', 'dl', filas, { className: ['claves-subtema__lista'] }),
    ],
    { className: ['claves-subtema'], dataEsencial: '', dataClavesSubtema: '' },
  );
}

/** Mensaje de error con todos los problemas de un archivo. */
export function mensajeDeProblemasClaves(
  ruta: string,
  problemas: readonly ProblemaClaves[],
): string {
  const detalle = problemas
    .map((p) => `  línea ${p.linea === undefined ? '?' : String(p.linea)}: ${p.motivo}`)
    .join('\n');
  return `Claves o bloques críticos no válidos en ${ruta}:\n${detalle}`;
}

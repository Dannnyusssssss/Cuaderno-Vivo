// «Encuentra el bug» (Hito 3.3 C). La fuente es `<archivo>.bug`: una copia del
// archivo real de cpp/ con una sola línea cambiada, marcada al final con
// `⟦culpable⟧`. El build (y check:cpp) exigen que, sin la marca, todo lo demás
// sea idéntico al real: lo que se muestra es el código que se compila con un
// único fallo. La unidad elige el tramo (6 a 10 líneas) y explica, línea por
// línea, qué hace de verdad cada una. Cualquier dato incoherente detiene el build.

/** Marca de la línea culpable, al final de la línea del `.bug`. */
export const MARCA_CULPABLE = '⟦culpable⟧';
export const TRAMO_MIN = 6;
export const TRAMO_MAX = 10;
/** Tope del archivo `.bug` (los del curso pesan pocos KB). */
const TOPE_CARACTERES = 200_000;
/** El mismo tope en bytes, para comprobarlo antes de leer (UTF-8: hasta 4 bytes por carácter). */
export const TOPE_BUG_BYTES = TOPE_CARACTERES * 4;

export class ErrorBug extends Error {}

export interface ArchivoBug {
  /** Número de la línea culpable (desde 1). */
  readonly linea: number;
  /** La línea con el fallo (sin la marca) y la del archivo real. */
  readonly conFallo: string;
  readonly correcta: string;
  /** El archivo con el fallo, sin la marca. */
  readonly texto: string;
}

/**
 * ¿Se puede elegir? No: en blanco, una llave sola (`{`, `}`, `};`) o un
 * comentario (`//`, `/*`, la continuación ` * …` y el cierre `*\/`). Una
 * desreferencia como `*p = 5;` sí se elige.
 */
export function lineaElegible(linea: string): boolean {
  const recortada = linea.trim();
  return (
    recortada !== '' &&
    !/^[{}]\s*;?$/.test(recortada) &&
    !/^(?:\/\/|\/\*|\*\/|\*(?:\s|$))/.test(recortada)
  );
}

/** Líneas de un texto, sin la línea vacía que deja el salto final. */
export function lineasDe(texto: string): string[] {
  const lineas = texto.replace(/\r\n?/g, '\n').split('\n');
  if (lineas.length > 1 && lineas.at(-1) === '') lineas.pop();
  return lineas;
}

/**
 * Lee un `.bug` contra el archivo real: mismas líneas, una sola con la marca al
 * final, y solo esa distinta del real (y que no sea un comentario ni una llave).
 */
export function bugDe(texto: string, real: string): ArchivoBug {
  if (texto.length > TOPE_CARACTERES) throw new ErrorBug('el archivo es demasiado grande.');
  // Fin de línea de Windows o no: se compara línea por línea.
  const lineas = texto.replace(/\r\n?/g, '\n').split('\n');
  const reales = real.replace(/\r\n?/g, '\n').split('\n');
  if (lineas.length !== reales.length) {
    throw new ErrorBug(
      `tiene ${String(lineas.length)} líneas y el archivo real ${String(reales.length)}: solo se cambia una línea, no se agregan ni se quitan.`,
    );
  }
  const marcadas = lineas.flatMap((l, i) => (l.includes(MARCA_CULPABLE) ? [i] : []));
  if (marcadas.length !== 1) {
    throw new ErrorBug(
      `debe haber una sola línea marcada con ${MARCA_CULPABLE} (hay ${String(marcadas.length)}).`,
    );
  }
  const indice = marcadas[0] ?? 0;
  const marcada = lineas[indice] ?? '';
  if (marcada.split(MARCA_CULPABLE).length !== 2) {
    throw new ErrorBug(`línea ${String(indice + 1)}: la marca ${MARCA_CULPABLE} va una sola vez.`);
  }
  if (!marcada.trimEnd().endsWith(MARCA_CULPABLE)) {
    throw new ErrorBug(`línea ${String(indice + 1)}: la marca ${MARCA_CULPABLE} va al final.`);
  }
  const conFallo = marcada.slice(0, marcada.lastIndexOf(MARCA_CULPABLE)).trimEnd();
  const limpio = lineas.map((l, i) => (i === indice ? conFallo : l));
  const distintas = limpio.flatMap((l, i) => (l === reales[i] ? [] : [i]));
  if (distintas.length !== 1 || distintas[0] !== indice) {
    const otras = distintas.filter((i) => i !== indice).map((i) => String(i + 1));
    throw new ErrorBug(
      otras.length > 0
        ? `solo puede cambiar la línea marcada; también cambian: ${otras.join(', ')}.`
        : `la línea marcada (${String(indice + 1)}) es igual a la del archivo real.`,
    );
  }
  if (!lineaElegible(conFallo) || !lineaElegible(reales[indice] ?? '')) {
    throw new ErrorBug(
      `línea ${String(indice + 1)}: la culpable no puede ser un comentario, una llave ni estar en blanco.`,
    );
  }
  return {
    linea: indice + 1,
    conFallo,
    correcta: reales[indice] ?? '',
    texto: limpio.join('\n'),
  };
}

export interface DatosBug {
  readonly ejercicio: string;
  readonly archivo: string;
  /** El segundo fallo del mismo archivo (`<archivo>.bug2`); sin él, el `.bug`. */
  readonly fallo?: 2 | undefined;
  readonly desde: number;
  readonly hasta: number;
  readonly titulo: string;
  readonly pregunta: string;
  /** Por qué falla la culpable y cómo se corrige (se muestra al acertar). */
  readonly causa: string;
  /** Qué hace de verdad cada línea elegible del tramo, salvo la culpable. */
  readonly lineas: readonly { readonly linea: number; readonly que: string }[];
}

export interface LineaBug {
  readonly numero: number;
  readonly texto: string;
  readonly elegible: boolean;
  readonly culpable: boolean;
  /** Qué hace (o, en la culpable, la causa). Vacío si no se elige. */
  readonly explicacion: string;
}

/** El tramo que se muestra, con lo que explica cada línea. */
export function construirBug(datos: DatosBug, bug: ArchivoBug): LineaBug[] {
  const clave = `${datos.ejercicio}/${datos.archivo}${datos.fallo === 2 ? ' (fallo 2)' : ''}`;
  const falla = (motivo: string): never => {
    throw new ErrorBug(`«Encuentra el bug» de ${clave}: ${motivo}.`);
  };
  // Sin la línea vacía del salto final: el tramo no puede terminar en una fila fantasma.
  const lineas = lineasDe(bug.texto);
  const { desde, hasta } = datos;
  if (!Number.isInteger(desde) || !Number.isInteger(hasta) || desde < 1 || hasta > lineas.length) {
    falla(`el tramo ${String(desde)}–${String(hasta)} no está en el archivo`);
  }
  const largo = hasta - desde + 1;
  if (largo < TRAMO_MIN || largo > TRAMO_MAX) {
    falla(
      `el tramo debe tener de ${String(TRAMO_MIN)} a ${String(TRAMO_MAX)} líneas (tiene ${String(largo)})`,
    );
  }
  if (bug.linea < desde || bug.linea > hasta) {
    falla(`la línea culpable (${String(bug.linea)}) queda fuera del tramo`);
  }
  const tramo = lineas.slice(desde - 1, hasta).map((texto, i) => ({ numero: desde + i, texto }));
  const elegibles = tramo
    .filter((l) => lineaElegible(l.texto) && l.numero !== bug.linea)
    .map((l) => l.numero);
  const explicadas = datos.lineas.map((l) => l.linea);
  if (explicadas.join(',') !== elegibles.join(',')) {
    falla(
      `hay que explicar, en orden, las líneas ${elegibles.join(', ')} (se explican: ${explicadas.join(', ') || 'ninguna'})`,
    );
  }
  const que = new Map(datos.lineas.map((l) => [l.linea, l.que]));
  return tramo.map((l) => {
    const culpable = l.numero === bug.linea;
    const elegible = lineaElegible(l.texto);
    return {
      ...l,
      elegible,
      culpable,
      explicacion: culpable ? datos.causa : (que.get(l.numero) ?? ''),
    };
  });
}

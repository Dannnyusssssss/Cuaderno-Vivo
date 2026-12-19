// «Encuentra el bug» (Hito 3.3 C): el .bug es el archivo real con una sola línea
// cambiada y marcada; el tramo de la unidad explica cada línea elegible; la isla
// usa el teclado de Estudio y solo escribe texto.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  archivoBug,
  fallosDe,
  leerArchivo,
  leerBugDe,
  tieneBug,
} from '../src/lib/ejercicios-cpp.ts';
import {
  bugDe,
  construirBug,
  lineaElegible,
  lineasDe,
  MARCA_CULPABLE,
  type ArchivoBug,
  type DatosBug,
} from '../src/lib/encuentra-bug.ts';
import { leerHuecos } from '../src/lib/huecos.ts';

const RUTA = 'estructura-de-datos/00-bases/nodo-cadena';
const real = leerArchivo(RUTA, 'main.cpp');
const lineas = real.split('\n');
/** Una copia del real con la línea `n` (desde 1) cambiada por `texto`. */
const conLinea = (n: number, texto: string, base: readonly string[] = lineas): string =>
  base.map((l, i) => (i === n - 1 ? texto : l)).join('\n');

describe('bugDe: el .bug contra el archivo real', () => {
  it('el main.cpp.bug real: solo cambia la 61, y la marca no queda en el texto', () => {
    expect(tieneBug(RUTA, 'main.cpp')).toBe(true);
    const bug = leerBugDe(RUTA, 'main.cpp');
    expect(bug.linea).toBe(61);
    expect(bug.conFallo).toBe('        aux = aux->getSig();');
    expect(bug.correcta).toBe('        aux = siguiente;');
    expect(bug.texto).not.toContain(MARCA_CULPABLE);
    expect(bug.texto.split('\n').filter((l, i) => l !== lineas[i])).toEqual([bug.conFallo]);
  });

  it('acepta espacios tras la marca y fin de línea de Windows en cualquiera de los dos', () => {
    const texto = conLinea(61, `        aux = aux->getSig(); ${MARCA_CULPABLE}   `);
    expect(bugDe(texto, real).linea).toBe(61);
    expect(bugDe(texto.replaceAll('\n', '\r\n'), real).linea).toBe(61);
    expect(bugDe(texto, real.replaceAll('\n', '\r\n')).texto).not.toContain('\r');
  });

  it('la marca va una sola vez en la línea (con su mensaje propio)', () => {
    expect(() => bugDe(conLinea(61, `aux = x; ${MARCA_CULPABLE} ${MARCA_CULPABLE}`), real)).toThrow(
      /va una sola vez/,
    );
  });

  it('falla si el archivo es demasiado grande, o si falta el .bug del archivo', () => {
    expect(() => bugDe('x'.repeat(200_001), real)).toThrow(/demasiado grande/);
    expect(tieneBug(RUTA, 'Nodo.cpp')).toBe(false);
    expect(() => leerBugDe(RUTA, 'Nodo.cpp')).toThrow(/falta «Nodo\.cpp\.bug»/);
    expect(() => leerBugDe(RUTA, 'NoListado.cpp')).toThrow(/no está en la lista de archivos/);
  });

  it('falla si cambia la cantidad de líneas', () => {
    expect(() => bugDe(`${conLinea(61, `x; ${MARCA_CULPABLE}`)}\nextra`, real)).toThrow(
      /líneas y el archivo real/,
    );
  });

  it('falla sin marca, con dos marcas o con la marca en medio', () => {
    expect(() => bugDe(conLinea(61, 'aux = aux->getSig();'), real)).toThrow(
      /una sola línea marcada/,
    );
    const dos = conLinea(
      60,
      `delete aux; ${MARCA_CULPABLE}`,
      conLinea(61, `x; ${MARCA_CULPABLE}`).split('\n'),
    );
    expect(() => bugDe(dos, real)).toThrow(/hay 2/);
    expect(() => bugDe(conLinea(61, `aux ${MARCA_CULPABLE} = x;`), real)).toThrow(/va al final/);
  });

  it('falla si cambia otra línea además de la marcada, o si la marcada no cambia', () => {
    const otra = conLinea(
      61,
      `        aux = aux->getSig(); ${MARCA_CULPABLE}`,
      conLinea(57, '    Nodo* aux = segundo;').split('\n'),
    );
    expect(() => bugDe(otra, real)).toThrow(/también cambian: 57/);
    expect(() => bugDe(conLinea(61, `        aux = siguiente; ${MARCA_CULPABLE}`), real)).toThrow(
      /es igual a la del archivo real/,
    );
  });

  it('la culpable no puede ser un comentario, una llave ni una línea en blanco', () => {
    expect(() => bugDe(conLinea(62, `    }; ${MARCA_CULPABLE}`), real)).toThrow(
      /comentario, una llave/,
    );
    expect(() => bugDe(conLinea(61, `        // nada ${MARCA_CULPABLE}`), real)).toThrow(
      /comentario, una llave/,
    );
  });

  it('lineaElegible: ni en blanco, ni solo llave, ni comentario', () => {
    expect(lineaElegible('    delete aux;')).toBe(true);
    expect(lineaElegible('    }')).toBe(false);
    expect(lineaElegible('};')).toBe(false);
    expect(lineaElegible('   ')).toBe(false);
    expect(lineaElegible('    // comentario')).toBe(false);
    expect(lineaElegible('    } else {')).toBe(true);
    // Llave de apertura suelta y comentarios de bloque: no; una desreferencia, sí.
    expect(lineaElegible('    {')).toBe(false);
    expect(lineaElegible('    /* inicio')).toBe(false);
    expect(lineaElegible('     * sigue')).toBe(false);
    expect(lineaElegible('     */')).toBe(false);
    expect(lineaElegible('    *p = 5;')).toBe(true);
    expect(lineaElegible('    *(a + i) = 0;')).toBe(true);
  });

  it('lineasDe: sin la línea vacía del salto final y con CRLF normalizado', () => {
    expect(lineasDe('a\r\nb\r\n')).toEqual(['a', 'b']);
    expect(lineasDe('a\nb')).toEqual(['a', 'b']);
    expect(lineasDe('')).toEqual(['']);
  });
});

describe('construirBug: el tramo y sus explicaciones', () => {
  const bug: ArchivoBug = leerBugDe(RUTA, 'main.cpp');
  const que = (linea: number) => ({ linea, que: `Qué hace la ${String(linea)}.` });
  const DATOS: DatosBug = {
    ejercicio: RUTA,
    archivo: 'main.cpp',
    desde: 57,
    hasta: 65,
    titulo: 'Liberar la cadena',
    pregunta: '¿Cuál es?',
    causa: 'La causa.',
    lineas: [57, 58, 59, 60, 63, 64, 65].map(que),
  };

  it('arma el tramo: la llave no se elige y la culpable lleva la causa', () => {
    const tramo = construirBug(DATOS, bug);
    expect(tramo.map((l) => l.numero)).toEqual([57, 58, 59, 60, 61, 62, 63, 64, 65]);
    expect(tramo.filter((l) => !l.elegible).map((l) => l.numero)).toEqual([62]);
    expect(tramo.find((l) => l.culpable)?.explicacion).toBe('La causa.');
    expect(tramo.find((l) => l.numero === 59)?.explicacion).toBe('Qué hace la 59.');
  });

  it('el tramo va de 6 a 10 líneas, dentro del archivo, y con la culpable dentro', () => {
    expect(() => construirBug({ ...DATOS, desde: 60, hasta: 64 }, bug)).toThrow(/de 6 a 10 líneas/);
    expect(() => construirBug({ ...DATOS, desde: 55, hasta: 65 }, bug)).toThrow(/de 6 a 10 líneas/);
    // El archivo tiene 68 líneas: la «69» es la vacía que deja el salto final.
    expect(lineasDe(bug.texto)).toHaveLength(68);
    expect(() => construirBug({ ...DATOS, desde: 63, hasta: 69, lineas: [] }, bug)).toThrow(
      /no está en el archivo/,
    );
    expect(() => construirBug({ ...DATOS, desde: 62, hasta: 900 }, bug)).toThrow(
      /no está en el archivo/,
    );
    expect(() => construirBug({ ...DATOS, desde: 44, hasta: 51, lineas: [] }, bug)).toThrow(
      /fuera del tramo/,
    );
  });

  it('exige explicar justo las líneas elegibles (sin la culpable), en orden', () => {
    expect(() => construirBug({ ...DATOS, lineas: DATOS.lineas.slice(1) }, bug)).toThrow(
      /las líneas 57, 58, 59, 60, 63, 64, 65/,
    );
    expect(() => construirBug({ ...DATOS, lineas: [...DATOS.lineas, que(61)] }, bug)).toThrow();
    expect(() => construirBug({ ...DATOS, lineas: [...DATOS.lineas].reverse() }, bug)).toThrow(
      /en orden/,
    );
    expect(() => construirBug({ ...DATOS, lineas: [...DATOS.lineas, que(62)] }, bug)).toThrow();
  });
});

describe('isla de «Encuentra el bug»', () => {
  const fuente = readFileSync('src/islands/encuentra-bug.ts', 'utf8');

  it('navega con el teclado de Estudio y solo escribe texto', () => {
    expect(fuente).toContain("from '../lib/estudio-teclado.ts'");
    expect(fuente).toMatch(/tramoTrasTecla\(lineas\.length, actual, e\.key\)/);
    expect(fuente).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML/);
  });

  it('valida los números de línea que lee del HTML y lanza si falta una pieza', () => {
    expect(fuente).toMatch(/NUMERO\.test\(culpable\)/);
    expect(fuente).toMatch(/throw new Error\('Encuentra el bug: faltan partes/);
  });
});

describe('EncuentraBug.astro: qué cara se ve', () => {
  const componente = readFileSync('src/components/EncuentraBug.astro', 'utf8');
  const css = componente.split('<style>')[1] ?? '';

  it('base: la viva oculta; con JS, la viva; al imprimir y sin isla, la estática', () => {
    expect(css).toMatch(/\.bug__vivo \{\s*display: none;/);
    const conJs = css.indexOf('@media (scripting: enabled) {');
    const impresion = css.indexOf('@media print {');
    expect(conJs).toBeGreaterThan(-1);
    expect(impresion).toBeGreaterThan(conJs);
    expect(css.slice(impresion)).toMatch(
      /\.bug:not\(\[data-sin-isla\]\) \.bug__vivo \{\s*display: none;/,
    );
    expect(componente).toMatch(/el\.dataset\['sinIsla'\] = '';/);
  });

  it('al imprimir, el código en tinta sobre papel', () => {
    const final = css.slice(css.lastIndexOf('@media print {'));
    expect(final).toMatch(/background: none;[^}]*color: var\(--color-text-dark\);/);
    expect(final).toMatch(/:global\(span\) \{\s*color: inherit;/);
  });
});

// Hito 6 P8: la etiqueta fija no puede decir «de memoria»: casi todos los bugs
// de 1.2 a 1.5 son de lógica. El .bug cambia una sola línea, así que vale para todos.
describe('etiqueta de la cabecera', () => {
  const ETIQUETA = 'Encuentra el bug · una línea falla';

  it('el componente y DESIGN.md §5 dicen lo mismo, sin «de memoria»', () => {
    const componente = readFileSync('src/components/EncuentraBug.astro', 'utf8');
    expect(componente).toMatch(/<p class="bug__etiqueta vivo__etiqueta">([^<]*)<\/p>/);
    expect(/<p class="bug__etiqueta vivo__etiqueta">([^<]*)<\/p>/.exec(componente)?.[1]).toBe(
      ETIQUETA,
    );
    const fila = readFileSync('DESIGN.md', 'utf8')
      .split('\n')
      .find((l) => l.startsWith('| Encuentra el bug |'));
    expect(fila).toContain(`«${ETIQUETA}»`);
    for (const texto of [componente, fila ?? '']) {
      expect(texto).not.toContain('Encuentra el bug · un fallo de memoria');
    }
  });

  it('la pregunta de la Unidad 0, que sí es de memoria, no cambia', () => {
    expect(readFileSync('src/content/unidades/estructura-de-datos/00-bases.mdx', 'utf8')).toContain(
      "pregunta: 'Este trozo de main.cpp debería liberar los tres nodos. Compila, pero tiene un fallo de memoria en una línea. ¿Cuál es?'",
    );
  });
});

describe('los huecos no adelantan un «Encuentra el bug»', () => {
  // Si la línea culpable de un .bug es hueco en el .huecos del mismo archivo, quien
  // completa el código ve la corrección exacta antes de buscar el fallo.
  const conBug = readdirSync('cpp', { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.bug') || f.endsWith('.bug2'))
    .map((f) => f.replaceAll('\\', '/'));

  it('hay .bug que revisar', () => {
    expect(conBug.length).toBeGreaterThanOrEqual(17);
  });

  it.each(conBug)('%s: su línea culpable no es hueco', (bug) => {
    const ruta = bug.slice(0, bug.lastIndexOf('/'));
    const fallo = bug.endsWith('.bug2') ? 2 : 1;
    const archivo = bug.slice(bug.lastIndexOf('/') + 1, bug.lastIndexOf('.bug'));
    const huecos = `cpp/${ruta}/${archivo}.huecos`;
    if (!existsSync(huecos)) return;
    const { linea } = leerBugDe(ruta, archivo, undefined, fallo);
    const segmentos = leerHuecos(readFileSync(huecos, 'utf8')).lineas[linea - 1] ?? [];
    expect(segmentos.some((s) => s.tipo === 'hueco')).toBe(false);
  });
});

describe('segundo fallo por archivo (.bug2)', () => {
  it('el nombre del archivo de cada fallo', () => {
    expect(archivoBug('GrafoLista.cpp')).toBe('GrafoLista.cpp.bug');
    expect(archivoBug('GrafoLista.cpp', 1)).toBe('GrafoLista.cpp.bug');
    expect(archivoBug('GrafoLista.cpp', 2)).toBe('GrafoLista.cpp.bug2');
  });

  it('qué fallos tiene cada archivo de la 2.5, y cada uno en su línea', () => {
    const lista = 'estructura-de-datos/2-5-grafos/grafo-lista';
    const matriz = 'estructura-de-datos/2-5-grafos/grafo-matriz';
    expect(fallosDe(lista, 'GrafoLista.cpp')).toEqual([1, 2]);
    expect(fallosDe(matriz, 'GrafoMatriz.cpp')).toEqual([1]);
    expect(fallosDe(lista, 'main.cpp')).toEqual([]);
    expect(tieneBug(lista, 'GrafoLista.cpp', undefined, 2)).toBe(true);
    expect(tieneBug(matriz, 'GrafoMatriz.cpp', undefined, 2)).toBe(false);
    // Los dos fallos de GrafoLista.cpp son archivos distintos, en líneas distintas.
    expect(leerBugDe(lista, 'GrafoLista.cpp').linea).toBe(163);
    expect(leerBugDe(lista, 'GrafoLista.cpp', undefined, 2).linea).toBe(146);
  });
});

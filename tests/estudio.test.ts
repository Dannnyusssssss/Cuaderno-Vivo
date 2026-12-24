// «Estudio» (Hito 3.1 C): preparación contra el archivo real, validaciones que
// detienen el build, el HTML del componente y la lógica del teclado. Recoge
// también los casos de «línea por línea», a la que sustituye.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import Estudio from '../src/components/Estudio.astro';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import { ESTUDIOS, esEstudioUml, esIdEstudio } from '../src/explicaciones/estudio/index.ts';
import { ESTUDIO_NODO_H } from '../src/explicaciones/estudio/nodo-h.ts';
import {
  type DefinicionEstudioCodigo,
  esLineaDeCodigo,
  normalizarLinea,
  prepararEstudioCodigo,
  referenciaDe,
  segmentosDe,
  TOPES_ESTUDIO,
  type TramoEstudio,
} from '../src/lib/estudio.ts';
import { tramoTrasTecla, tramoTrasToque } from '../src/lib/estudio-teclado.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { prepararEstudioUml } from '../src/lib/estudio-uml.ts';

/** Copia de Nodo.h con un tramo cambiado (los demás quedan como están). */
function conTramo(i: number, cambio: Partial<TramoEstudio>): DefinicionEstudioCodigo {
  return {
    ...ESTUDIO_NODO_H,
    tramos: ESTUDIO_NODO_H.tramos.map((t, k) => (k === i ? { ...t, ...cambio } : t)),
  };
}

describe('prepararEstudioCodigo con Nodo.h', () => {
  const preparado = prepararEstudioCodigo(ESTUDIO_NODO_H, 'nodo-h');
  const fuente = leerArchivo(ESTUDIO_NODO_H.ejercicio, ESTUDIO_NODO_H.archivo)
    .replace(/\n$/, '')
    .split('\n');

  it('una fila por línea del archivo y un tramo por cada línea de código', () => {
    expect(preparado.filas).toHaveLength(fuente.length);
    preparado.filas.forEach((f, i) => {
      expect(f.tramo !== undefined, `línea ${String(i + 1)}`).toBe(
        esLineaDeCodigo(fuente[i] ?? ''),
      );
    });
  });

  it('las entradas van en orden, con referencia, tipo, frase corta y «Más teoría»', () => {
    expect(preparado.entradas).toHaveLength(ESTUDIO_NODO_H.tramos.length);
    expect(preparado.entradas[0]?.referencia).toBe('Líneas 1, 2 y 23');
    expect(preparado.entradas[0]?.tipo).toBe('Directiva');
    const sig = preparado.entradas.find((e) => e.referencia === 'Línea 8');
    expect(sig?.corta.some((s) => s.codigo && s.texto === 'sig')).toBe(true);
    expect(sig?.mas.map((m) => m.titulo)).toEqual([
      'Por qué',
      'Cómo funciona',
      'Memoria',
      'Error que evita',
    ]);
  });

  it('la sangría colgante sale de los espacios de la línea', () => {
    expect(preparado.filas[7]?.sangria).toBe(4);
    expect(preparado.filas[0]?.sangria).toBe(0);
  });
});

describe('validaciones de Estudio (el build se detiene)', () => {
  const falla = (def: DefinicionEstudioCodigo, motivo: RegExp) => {
    expect(() => prepararEstudioCodigo(def, 'prueba')).toThrow(motivo);
  };

  it('una línea que cambió en el archivo', () => {
    falla(conTramo(3, { lineas: [{ n: 8, texto: '    Nodo* siguiente;' }] }), /cambió/);
  });

  it('una línea de código en dos tramos, o sin tramo', () => {
    // La 7 ya está en el tramo 3 (private: + dato): ponerla también en el 4 la solapa.
    falla(conTramo(3, { lineas: [{ n: 7, texto: '    int dato;' }] }), /ya está en otro tramo/);
    const sinSig: DefinicionEstudioCodigo = {
      ...ESTUDIO_NODO_H,
      tramos: ESTUDIO_NODO_H.tramos.filter((_, i) => i !== 3),
    };
    falla(sinSig, /no está en ningún tramo/);
  });

  it('líneas sin orden, repetidas, inexistentes, vacías o de comentario', () => {
    falla(
      conTramo(0, {
        lineas: [
          { n: 2, texto: '#define NODO_H' },
          { n: 1, texto: '#ifndef NODO_H' },
        ],
      }),
      /en orden/,
    );
    falla(conTramo(0, { lineas: [{ n: 400, texto: 'x' }] }), /no existe/);
    falla(conTramo(0, { lineas: [] }), /entre 1 y/);
    falla(
      conTramo(1, {
        lineas: [
          { n: 4, texto: '// Un nodo guarda un dato y un puntero al siguiente nodo de la cadena.' },
        ],
      }),
      /no tiene código/,
    );
  });

  it('tramos fuera del orden de lectura', () => {
    falla({ ...ESTUDIO_NODO_H, tramos: [...ESTUDIO_NODO_H.tramos].reverse() }, /orden de lectura/);
  });

  it('frase corta vacía o demasiado larga, y apartados vacíos, largos o desconocidos', () => {
    falla(conTramo(3, { corta: '  ' }), /frase corta/);
    falla(conTramo(3, { corta: 'a'.repeat(TOPES_ESTUDIO.corta + 1) }), /frase corta/);
    falla(conTramo(3, { mas: { como: '' } }), /Cómo funciona/);
    falla(
      conTramo(3, { mas: { error: 'a'.repeat(TOPES_ESTUDIO.apartado + 1) } }),
      /Error que evita/,
    );
    falla(conTramo(3, { mas: { historia: 'x' } as never }), /desconocidos/);
  });

  it('tipo desconocido y comillas invertidas sin cerrar', () => {
    falla(conTramo(3, { tipo: 'cosa' as never }), /tipo desconocido/);
    falla(conTramo(3, { corta: 'Un `sig sin cerrar.' }), /sin cerrar/);
  });
});

describe('más comprobaciones de anclaje (heredadas de «línea por línea»)', () => {
  it('realinear el comentario de una línea no detiene el build; cambiar la sangría sí', () => {
    expect(normalizarLinea('    *(v + i) = 0;      // v[i] = 0;')).toBe(
      '    *(v + i) = 0; // v[i] = 0;',
    );
    expect(() =>
      prepararEstudioCodigo(
        conTramo(2, {
          lineas: [
            { n: 6, texto: 'private:' },
            { n: 7, texto: 'int dato;' },
          ],
        }),
        'x',
      ),
    ).toThrow(/la línea 7 cambió/);
  });

  it('números de línea que no son enteros positivos', () => {
    for (const malo of [0, -1, 1.5, Number.NaN]) {
      expect(() =>
        prepararEstudioCodigo(conTramo(0, { lineas: [{ n: malo, texto: 'x' }] }), 'x'),
      ).toThrow(/no existe/);
    }
  });

  it('comillas invertidas: pares → código; vacías o sin cerrar → error', () => {
    expect(segmentosDe('usa `p->sig` aquí', 'x')).toEqual([
      { texto: 'usa ', codigo: false },
      { texto: 'p->sig', codigo: true },
      { texto: ' aquí', codigo: false },
    ]);
    expect(() => segmentosDe('sin `cerrar', 'x')).toThrow(/sin cerrar/);
    expect(() => segmentosDe('vacío `` aquí', 'x')).toThrow(/código vacío/);
  });

  it('un archivo fuera del ejercicio o un ejercicio inexistente', () => {
    expect(() => prepararEstudioCodigo({ ...ESTUDIO_NODO_H, archivo: '../main.cpp' }, 'x')).toThrow(
      /no está en la lista de archivos de meta\.json/,
    );
    expect(() =>
      prepararEstudioCodigo({ ...ESTUDIO_NODO_H, ejercicio: '../../package.json' }, 'x'),
    ).toThrow(/Ruta de ejercicio inválida/);
  });
});

describe('registro de Estudios', () => {
  it('solo ids de la lista y todos se preparan sin errores', () => {
    expect(esIdEstudio('nodo-h')).toBe(true);
    for (const malo of ['../nodo-h', 'toString', '__proto__', 'constructor', '', 1, null]) {
      expect(esIdEstudio(malo)).toBe(false);
    }
    for (const [id, def] of Object.entries(ESTUDIOS)) {
      if (esEstudioUml(def)) expect(() => prepararEstudioUml(def, id)).not.toThrow();
      else expect(() => prepararEstudioCodigo(def, id)).not.toThrow();
    }
  });

  it('cubre los archivos de la Unidad 0, de la 1.3, de la 1.4, de la 1.5, de la 2.1, de la 2.2, de la 2.3, de la 2.4, de la 2.5, de la 3.1 y de la 3.2, con toda línea de código en un tramo', () => {
    const deCodigo = Object.entries(ESTUDIOS).flatMap(([id, def]) =>
      esEstudioUml(def) ? [] : [[id, def] as const],
    );
    expect(deCodigo.map(([, d]) => d.archivo)).toEqual([
      'Nodo.h',
      'Nodo.cpp',
      'main.cpp',
      'Arreglo.h',
      'Arreglo.cpp',
      'ListaSimple.h',
      'ListaSimple.cpp',
      'NodoDoble.h',
      'ListaDoble.cpp',
      'ListaCircular.cpp',
      'Polinomio.cpp',
      'PilaEstatica.h',
      'PilaEstatica.cpp',
      'PilaDinamica.cpp',
      'Pila.h',
      'Factorial.cpp',
      'Parentesis.cpp',
      'ColaCircular.h',
      'ColaCircular.cpp',
      'ColaDinamica.cpp',
      'Bicola.cpp',
      'ColaPrioridad.cpp',
      'Ordenamiento.cpp',
      'Mezcla.cpp',
      'Busqueda.cpp',
      'TablaHash.cpp',
      'TablaLineal.cpp',
      'ABB.cpp',
      'AVL.cpp',
      'ArbolB.cpp',
      'GrafoMatriz.cpp',
      'GrafoLista.cpp',
      'Conteo.cpp',
      'Recurrencias.cpp',
      'CambioMonedas.cpp',
      'OrdenMezcla.cpp',
      'Reinas.cpp',
    ]);
    for (const [id, def] of deCodigo) {
      const { filas } = prepararEstudioCodigo(def, id);
      const lineas = leerArchivo(def.ejercicio, def.archivo).replace(/\n$/, '').split('\n');
      expect(filas).toHaveLength(lineas.length);
      for (const f of filas) {
        expect(f.tramo !== undefined, `${def.archivo}:${String(f.numero)}`).toBe(
          esLineaDeCodigo(lineas[f.numero - 1] ?? ''),
        );
      }
    }
  });

  it('Estudio está en el registro cerrado de MDX', () => {
    expect(COMPONENTES_MDX).toContain('Estudio');
  });
});

describe('Estudio (build)', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });

  it('una fila por línea y una entrada por tramo; sin estilos en línea; nada elegido', async () => {
    const html = await contenedor.renderToString(Estudio, { props: { estudio: 'nodo-h' } });
    const todas = etiquetas(html);
    expect(todas.some((e) => e.atributos.has('style'))).toBe(false);
    const filas = todas.filter(
      (e) => e.nombre === 'li' && e.atributos.get('class')?.split(' ').includes('estudio__linea'),
    );
    const lineas = leerArchivo(ESTUDIO_NODO_H.ejercicio, 'Nodo.h').replace(/\n$/, '').split('\n');
    expect(filas).toHaveLength(lineas.length);
    expect(todas.filter((e) => e.atributos.has('data-entrada'))).toHaveLength(
      ESTUDIO_NODO_H.tramos.length,
    );
    // Las comillas invertidas salen como <code>, nunca como HTML del texto.
    expect(html).toMatch(/<code[^>]*>NODO_H<\/code>/);
    // Ayuda y aviso sin `hidden`: los oculta el CSS sin JS y los muestra con JS
    // desde el primer pintado (Hito 4 P1). Código con foco propio, nada elegido.
    for (const pieza of ['data-estudio-ayuda', 'data-estudio-vacio'])
      expect(todas.find((e) => e.atributos.has(pieza))?.atributos.has('hidden'), pieza).toBe(false);
    expect(
      todas.find((e) => e.atributos.has('data-estudio-artefacto'))?.atributos.get('tabindex'),
    ).toBe('0');
    expect(todas.some((e) => e.atributos.has('data-activa'))).toBe(false);
    // «Más teoría» es un <details> nativo (se abre sin JS).
    expect(todas.filter((e) => e.nombre === 'details').length).toBeGreaterThan(0);
  });

  it('solo las líneas con *(a + i) traen su vista con corchetes; las demás, una sola', async () => {
    const html = await contenedor.renderToString(Estudio, { props: { estudio: 'arreglo-cpp' } });
    const vistas = etiquetas(html)
      .filter((e) => e.nombre === 'code')
      .map((e) => e.atributos.get('data-vista'))
      .filter((v) => v !== undefined);
    const cpp = leerArchivo(ESTUDIOS['arreglo-cpp'].ejercicio, 'Arreglo.cpp').split('\n');
    const conPunteros = cpp.filter((l) => /\*\(\w+(\.\w+)? \+ /.test(l)).length;
    expect(vistas.filter((v) => v === 'punteros')).toHaveLength(conPunteros);
    expect(vistas.filter((v) => v === 'corchetes')).toHaveLength(conPunteros);
    // La vista con corchetes trae `datos[i]` en el código (no solo en el comentario
    // que ya tiene el archivo): su texto, sin las etiquetas del resaltado, empieza así.
    const textosCorchetes = [
      ...html.matchAll(/<code[^>]*data-vista="corchetes"[^>]*>([\s\S]*?)<\/code>/g),
    ].map((m) => (m[1] ?? '').replace(/<[^>]+>/g, '').trim());
    expect(textosCorchetes.some((t) => t.startsWith('datos[i] = 0;'))).toBe(true);
  });

  it('la lista con su rol, las líneas en blanco sin anunciar y el número leído como «Línea N»', async () => {
    const html = await contenedor.renderToString(Estudio, { props: { estudio: 'nodo-h' } });
    const todas = etiquetas(html);
    expect(
      todas.filter((e) => e.nombre === 'ol').every((e) => e.atributos.get('role') === 'list'),
    ).toBe(true);
    expect(html).toContain('Línea ');
    expect(todas.filter((e) => e.atributos.get('aria-hidden') === 'true').length).toBeGreaterThan(
      0,
    );
  });

  it('diagrama: una <g> por parte, etiqueta en la primera de cada tramo y nada elegido', async () => {
    const html = await contenedor.renderToString(Estudio, { props: { estudio: 'nodo-uml' } });
    const todas = etiquetas(html);
    expect(todas.some((e) => e.atributos.has('style'))).toBe(false);
    const partes = todas.filter(
      (e) => e.nombre === 'g' && e.atributos.get('class')?.split(' ').includes('uml__parte'),
    );
    expect(partes.map((e) => e.atributos.get('data-tramo'))).toEqual(
      // En el orden de recorrido: la clase, sus miembros y, al final, la relación.
      ['0', '1', '2', '3', '4', '4', '5', '5', '6'],
    );
    const conEtiqueta = partes.filter((e) => e.atributos.has('data-etiqueta'));
    expect(conEtiqueta).toHaveLength(7);
    expect(partes.filter((e) => !e.atributos.has('data-etiqueta'))).toHaveLength(2);
    expect(conEtiqueta.map((e) => e.atributos.get('data-etiqueta'))).toContain(
      'Atributo: - sig : Nodo* (privado sig de tipo puntero a Nodo)',
    );
    // Cada parte con su marco; sin JS el SVG es una imagen y el diagrama tiene foco propio.
    expect(todas.filter((e) => e.atributos.get('class') === 'uml__marco')).toHaveLength(9);
    expect(todas.find((e) => e.nombre === 'svg')?.atributos.get('role')).toBe('img');
    const artefacto = todas.find((e) => e.atributos.has('data-estudio-artefacto'));
    expect(artefacto?.atributos.get('tabindex')).toBe('0');
    expect(artefacto?.atributos.get('data-tapa')).toBe('petroleo');
    expect(todas.find((e) => e.atributos.has('data-estudio-debajo'))?.nombre).toBe('div');
    expect(todas.filter((e) => e.atributos.has('data-entrada'))).toHaveLength(7);
    expect(todas.some((e) => e.atributos.has('data-activa'))).toBe(false);
    // «Más teoría» empieza con el puente al .h, con la firma como código.
    expect(html).toMatch(/<dt[^>]*>En Nodo\.h<\/dt>/);
    expect(html).toMatch(/<code[^>]*>int getDato\(\) const;<\/code>/);
    // Ids únicos (marcadores, título y descripción del SVG incluidos).
    const ids = todas.map((e) => e.atributos.get('id')).filter((i) => i !== undefined);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('un id desconocido, «esencial» con valor o una prop de más detienen el build', async () => {
    await expect(
      contenedor.renderToString(Estudio, { props: { estudio: 'toString' } }),
    ).rejects.toThrow(/estudio desconocido/);
    await expect(
      contenedor.renderToString(Estudio, { props: { estudio: 'nodo-h', esencial: 'sí' } }),
    ).rejects.toThrow(/esencial/);
    await expect(
      contenedor.renderToString(Estudio, { props: { estudio: 'nodo-h', extra: 1 } }),
    ).rejects.toThrow(/extra/);
  });
});

describe('referenciaDe', () => {
  it('una, dos o varias líneas', () => {
    expect(referenciaDe([8])).toBe('Línea 8');
    expect(referenciaDe([6, 7])).toBe('Líneas 6 y 7');
    expect(referenciaDe([1, 2, 23])).toBe('Líneas 1, 2 y 23');
  });
});

describe('tramoTrasTecla', () => {
  it('↓ y ↑ avanzan y retroceden sin dar la vuelta', () => {
    expect(tramoTrasTecla(6, 2, 'ArrowDown')).toBe(3);
    expect(tramoTrasTecla(6, 5, 'ArrowDown')).toBe(5);
    expect(tramoTrasTecla(6, 2, 'ArrowUp')).toBe(1);
    expect(tramoTrasTecla(6, 0, 'ArrowUp')).toBe(0);
  });

  it('sin selección, ↑ o ↓ eligen la línea que tiene el foco (también tras Esc)', () => {
    expect(tramoTrasTecla(6, null, 'ArrowDown', 0)).toBe(0);
    expect(tramoTrasTecla(6, null, 'ArrowDown', 3)).toBe(3);
    expect(tramoTrasTecla(6, null, 'ArrowUp', 3)).toBe(3);
    // Con algo elegido manda la selección, no el foco.
    expect(tramoTrasTecla(6, 2, 'ArrowDown', 4)).toBe(3);
  });

  it('sin selección ni foco válido, ↓ elige el primero y ↑ el último; Inicio y Fin, los extremos', () => {
    expect(tramoTrasTecla(6, null, 'ArrowDown')).toBe(0);
    expect(tramoTrasTecla(6, null, 'ArrowUp')).toBe(5);
    expect(tramoTrasTecla(6, null, 'ArrowDown', 9)).toBe(0);
    expect(tramoTrasTecla(6, null, 'ArrowDown', 1.5)).toBe(0);
    expect(tramoTrasTecla(6, 3, 'Home')).toBe(0);
    expect(tramoTrasTecla(6, 3, 'End')).toBe(5);
  });

  it('otras teclas y totales inválidos no hacen nada', () => {
    expect(tramoTrasTecla(6, 3, 'ArrowLeft')).toBeNull();
    expect(tramoTrasTecla(6, 3, 'a')).toBeNull();
    expect(tramoTrasTecla(0, null, 'ArrowDown')).toBeNull();
    expect(tramoTrasTecla(Number.NaN, null, 'ArrowDown')).toBeNull();
  });
});

describe('tramoTrasToque', () => {
  it('tocar un tramo lo elige; tocar el elegido lo suelta', () => {
    expect(tramoTrasToque(null, 2)).toBe(2);
    expect(tramoTrasToque(1, 2)).toBe(2);
    expect(tramoTrasToque(2, 2)).toBeNull();
  });
});

// Hito 4 P1: la cara viva sale del build (como el simulador, 3.3 A1) y las líneas
// se eligen con un <button> real (Lighthouse: `li role="button"` dejaba el árbol
// de accesibilidad mal formado). Pruebas de forma sobre el fuente.
describe('Estudio: qué cara se ve y botones de las líneas (Hito 4 P1)', () => {
  const componente = readFileSync('src/components/Estudio.astro', 'utf8');
  const css = componente.split('<style>')[1] ?? '';
  const isla = readFileSync('src/islands/estudio.ts', 'utf8');
  const bloque = (cabecera: string): string => {
    const inicio = css.indexOf(cabecera);
    expect(inicio, cabecera).toBeGreaterThan(-1);
    const resto = css.slice(inicio + cabecera.length);
    return resto.slice(0, resto.search(/\n {2}\}\n/));
  };

  it('sin JS: ayuda y aviso ocultos; con JS (sin data-sin-isla): ayuda, aviso y solo la elegida', () => {
    expect(css).toMatch(/\.estudio__ayuda,\s*\.estudio__vacio \{\s*display: none;/);
    const conJs = bloque('@media (scripting: enabled) {');
    expect(conJs).toMatch(/\.estudio:not\(\[data-sin-isla\]\) \.estudio__ayuda,/);
    expect(conJs).toMatch(/\.estudio:not\(\[data-sin-isla\]\) \.estudio__vacio:not\(\[hidden\]\)/);
    expect(conJs).toMatch(
      /\.estudio:not\(\[data-sin-isla\]\) \.estudio__entrada:not\(\[data-activa\]\) \{\s*display: none;/,
    );
    // El panel de la cara viva no espera a la isla (antes dependía de [data-vivo]).
    expect(bloque('@media (min-width: 64rem) and (scripting: enabled) {')).toMatch(
      /\.estudio:not\(\[data-sin-isla\]\) \.estudio__panel \{\s*position: sticky;/,
    );
    expect(bloque('@media (width < 64rem) and (scripting: enabled) {')).toMatch(
      /\.estudio:not\(\[data-sin-isla\]\) \.estudio__panel \{\s*display: none;/,
    );
    expect(css).not.toMatch(/\[data-vivo\] \.estudio__(entrada|panel)/);
  });

  it('al imprimir, todas las explicaciones (con los mismos selectores, después)', () => {
    const impresion = css.slice(css.lastIndexOf('@media print {'));
    expect(impresion).toMatch(
      /\.estudio:not\(\[data-sin-isla\]\) \.estudio__entrada:not\(\[data-activa\]\) \{\s*display: grid;/,
    );
    expect(css.lastIndexOf('@media print {')).toBeGreaterThan(
      css.indexOf('@media (scripting: enabled) {'),
    );
  });

  it('si la isla no carga o falta una pieza del build, vuelve a la versión sin JS', () => {
    expect(componente).toMatch(/el\.dataset\['sinIsla'\] = '';/);
    expect(isla).toMatch(/raiz\.dataset\['sinIsla'\] = '';/);
    expect(isla.match(/sinIsla\(\);/g)?.length).toBe(2);
  });

  it('el código usa un <button type="button"> por tramo; la lista sigue siendo lista', () => {
    expect(isla).toContain("document.createElement('button')");
    expect(isla).toContain("b.type = 'button'");
    expect(isla).not.toContain("setAttribute('role', 'none')");
    // role="button" solo para las partes del diagrama (en un SVG no cabe un <button>).
    expect(isla).toMatch(/if \(esDiagrama\) b\.setAttribute\('role', 'button'\);/);
    expect(isla).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML/);
    // Espacio al soltar no vuelve a activar el botón (el keydown ya eligió).
    expect(isla).toMatch(/addEventListener\('keyup'/);
  });

  it('el botón ocupa la línea con subgrid, sin aspecto propio, y el foco se dibuja en la línea', () => {
    expect(css).toMatch(
      /\.estudio__linea > :global\(\.estudio__boton\) \{[^}]*grid-template-columns: subgrid;[^}]*background: none;/,
    );
    expect(css).toMatch(
      /\.estudio__linea:has\(> :global\(\.estudio__boton:focus-visible\)\) \{\s*outline: var\(--foco-grosor\) solid var\(--color-foco\);/,
    );
  });
});

describe('las unidades usan los Estudios que las motivaron', () => {
  const usados = (archivo: string) =>
    [
      ...readFileSync(`src/content/unidades/estructura-de-datos/${archivo}`, 'utf8').matchAll(
        /<Estudio estudio="([a-z0-9-]+)"/g,
      ),
    ].map((m) => m[1] ?? '');

  it.each([
    [
      '1-4-pilas.mdx',
      [
        'pila-estatica-h',
        'pila-estatica-cpp',
        'pila-dinamica-cpp',
        'pila-h',
        'factorial-cpp',
        'parentesis-cpp',
      ],
    ],
    [
      '1-5-colas.mdx',
      [
        'cola-circular-h',
        'cola-circular-cpp',
        'cola-dinamica-cpp',
        'bicola-cpp',
        'cola-prioridad-cpp',
      ],
    ],
  ])('%s usa sus Estudios, todos registrados y en orden de lectura', (archivo, esperados) => {
    const ids = usados(archivo);
    expect(ids).toEqual(esperados);
    for (const id of ids) expect(esIdEstudio(id), id).toBe(true);
  });
});

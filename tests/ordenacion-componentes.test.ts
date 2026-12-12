// Barras de ordenación, cubetas, cintas de mezcla, tira de búsqueda y tabla hash
// pintadas en el build (DESIGN.md §5): las dos caras (la viva en el paso 0 del
// primer ejemplo, con los controles y los ejemplos inactivos hasta montar; la
// estática con el inicio y el final, o la tabla final), la línea de
// Ordenamiento.cpp, Mezcla.cpp, Busqueda.cpp, TablaHash.cpp o TablaLineal.cpp
// bajo el mensaje
// y una por cada nombre del motor en el <template>, sin estilos en línea (CSP)
// y con las props en lista blanca.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import BarrasOrdenacion from '../src/components/BarrasOrdenacion.astro';
import CasillasHash from '../src/components/CasillasHash.astro';
import CintasMezcla from '../src/components/CintasMezcla.astro';
import Cubetas from '../src/components/Cubetas.astro';
import TiraBusqueda from '../src/components/TiraBusqueda.astro';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import { ALGORITMOS_BUSQUEDA, LINEAS_BUSQUEDA, pasosBusqueda } from '../src/engines/busqueda.ts';
import { LINEAS_HASH, METODOS_HASH, TAMANOS_TABLA, pasosHash } from '../src/engines/hash.ts';
import {
  ALGORITMOS_CUBETAS,
  EJEMPLOS_CUBETAS,
  LINEAS_CUBETAS,
  pasosCubetas,
} from '../src/engines/cubetas.ts';
import {
  ALGORITMOS_BARRAS,
  EJEMPLOS_BARRAS,
  LINEAS_BARRAS,
  pasosBarras,
} from '../src/engines/ordenacion.ts';
import {
  ALGORITMOS_MEZCLA,
  EJEMPLOS_MEZCLA,
  LINEAS_MEZCLA,
  pasosMezcla,
} from '../src/engines/mezcla.ts';
import { lineasDeBusqueda } from '../src/lib/lineas-busqueda.ts';
import { lineasDeHash } from '../src/lib/lineas-hash.ts';
import { lineasDeMezcla } from '../src/lib/lineas-mezcla.ts';
import { EJEMPLOS_TIRA } from '../src/lib/vista-busqueda.ts';
import { EJEMPLOS_HASH } from '../src/lib/vista-hash.ts';
import { lineasDeOrdenamiento } from '../src/lib/lineas-ordenamiento.ts';

const pintar = async (
  componente: Parameters<AstroContainer['renderToString']>[0],
  props: Record<string, unknown>,
): Promise<string> => {
  const contenedor = await AstroContainer.create();
  return contenedor.renderToString(componente, { props });
};

const caras = (html: string) => ({
  vivo: html.slice(
    html.indexOf('data-orden-cara="vivo"'),
    html.indexOf('data-orden-cara="estatico"'),
  ),
  estatico: html.slice(html.indexOf('data-orden-cara="estatico"')),
});

const contar = (texto: string, patron: RegExp) => texto.match(patron)?.length ?? 0;

/**
 * Los enganches que busca la isla (piezas() de src/islands/ordenacion.ts): uno de
 * cada en la cara viva y ninguno en la estática. Si uno se renombra, la isla
 * quedaría en la versión estática con los tests en verde; aquí no.
 */
const ENGANCHES = [
  'data-rec-cuenta',
  'data-rec-mensaje',
  'data-rec-entrada',
  'data-rec-datos',
  'data-rec-error',
  'data-orden-codigo',
  'data-orden-lineas',
  'data-orden-variables',
  'data-rec-accion="anterior"',
  'data-rec-accion="siguiente"',
  'data-rec-accion="reproducir"',
];
function comprobarEnganches(html: string, propios: readonly string[], ejemplos: number): void {
  const { vivo, estatico } = caras(html);
  for (const enganche of [...ENGANCHES, ...propios]) {
    expect(vivo.split(enganche).length - 1, enganche).toBe(1);
    expect(estatico, enganche).not.toContain(enganche);
  }
  expect(contar(vivo, /data-orden-ejemplo="\d+"/g)).toBe(ejemplos);
  expect(vivo).toMatch(/<template data-orden-lineas/);
}

describe('BarrasOrdenacion', () => {
  it.each(ALGORITMOS_BARRAS)(
    '%s: paso 0 del ejemplo de clase, controles inactivos, línea del código y cara estática',
    async (alg) => {
      const html = await pintar(BarrasOrdenacion, { titulo: `Prueba ${alg}`, algoritmo: alg });
      const todas = etiquetas(html);
      expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
      expect(
        todas
          .filter((e) => e.atributos.has('data-orden-cara'))
          .map((e) => e.atributos.get('data-orden-cara')),
      ).toEqual(['vivo', 'estatico']);
      // Anterior, Siguiente, Reproducir, Usar y una pastilla por ejemplo: todo inactivo.
      const botones = todas.filter((e) => e.nombre === 'button');
      expect(botones).toHaveLength(4 + EJEMPLOS_BARRAS[alg].length);
      comprobarEnganches(
        html,
        alg === 'quicksort' || alg === 'shellsort'
          ? ['data-orden-barras', 'data-orden-rotulo']
          : ['data-orden-barras'],
        EJEMPLOS_BARRAS[alg].length,
      );
      expect(botones.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);
      expect(botones.every((b) => b.atributos.get('tabindex') === '-1')).toBe(true);

      const ejemplo = EJEMPLOS_BARRAS[alg][0]?.valores ?? [];
      const pasos = pasosBarras(alg, ejemplo);
      const { vivo, estatico } = caras(html);
      expect(vivo).toContain(`Paso 0 de ${String(pasos.length - 1)}`);
      expect(vivo).toContain('hasta 10 números de 0 a 99');
      expect(vivo).toContain(`value="${ejemplo.join(' ')}"`);
      expect(contar(vivo, /class="orden__barra"/g)).toBe(ejemplo.length);
      // La línea del paso 0 (la cabecera del método) y una plantilla por nombre del motor.
      const lineas = lineasDeOrdenamiento(alg);
      expect(vivo).toContain(`Ordenamiento.cpp · línea ${String(lineas[0]?.numero)}`);
      expect(contar(vivo, /<p data-linea="/g)).toBe(LINEAS_BARRAS[alg].length);
      expect(vivo.includes('data-orden-rotulo')).toBe(alg === 'quicksort' || alg === 'shellsort');
      // Estática: inicio y final (todas ya en su sitio) con el mensaje final.
      expect(estatico).toContain(`Al terminar: ${String(pasos.length - 1)} pasos`);
      expect(estatico).toContain('¡Ordenado!');
      expect(contar(estatico, /data-estado="fijo"/g)).toBe(ejemplo.length);
      expect(estatico).not.toContain('data-orden-barras');
      // Altos solo de la escala de 51 escalones.
      for (const e of todas.filter((x) => x.atributos.has('data-alto'))) {
        const alto = Number(e.atributos.get('data-alto'));
        expect(Number.isInteger(alto) && alto >= 0 && alto <= 50).toBe(true);
      }
    },
  );

  it('quicksort trae la línea del pivote solo cuando hay pivote (no en el paso 0)', async () => {
    const html = await pintar(BarrasOrdenacion, { titulo: 'q', algoritmo: 'quicksort' });
    expect(caras(html).vivo).not.toContain('orden__linea');
  });

  it.each([
    { titulo: 'x', algoritmo: 'radix' },
    { titulo: 'x', algoritmo: 'Burbuja' },
    { titulo: 'x' },
    { titulo: '', algoritmo: 'burbuja' },
    { titulo: '¡¡¡!!!', algoritmo: 'burbuja' },
    { titulo: 'x', algoritmo: 'burbuja', otra: 1 },
    { titulo: 'x', algoritmo: 'burbuja', esencial: 'si' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(BarrasOrdenacion, props)).rejects.toThrow();
  });
});

describe('Cubetas', () => {
  it.each(ALGORITMOS_CUBETAS)(
    '%s: tira y diez cubetas en el paso 0, tope escrito y cara estática',
    async (alg) => {
      const html = await pintar(Cubetas, { titulo: `Prueba ${alg}`, algoritmo: alg });
      const todas = etiquetas(html);
      expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
      const botones = todas.filter((e) => e.nombre === 'button');
      expect(botones).toHaveLength(4 + EJEMPLOS_CUBETAS[alg].length);
      comprobarEnganches(
        html,
        ['data-orden-tira', 'data-orden-cubetas'],
        EJEMPLOS_CUBETAS[alg].length,
      );
      expect(botones.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);

      const ejemplo = EJEMPLOS_CUBETAS[alg][0]?.valores ?? [];
      const pasos = pasosCubetas(alg, ejemplo);
      const { vivo, estatico } = caras(html);
      expect(vivo).toContain(`Paso 0 de ${String(pasos.length - 1)}`);
      expect(vivo).toContain(
        alg === 'radix' ? 'hasta 10 números de 0 a 999' : 'hasta 12 números de 0 a 9',
      );
      expect(contar(vivo, /class="orden__celda"/g)).toBe(ejemplo.length);
      expect(contar(vivo, /class="orden__cubeta"/g)).toBe(10);
      expect(contar(vivo, />vacía</g)).toBe(10);
      expect(contar(vivo, /<p data-linea="/g)).toBe(LINEAS_CUBETAS[alg].length);
      expect(vivo.includes('dígito subrayado')).toBe(alg === 'radix');
      // Estática: solo la tira, al empezar y al terminar (ordenada).
      expect(contar(estatico, /class="orden__cubeta"/g)).toBe(0);
      expect(estatico).toContain(`Al terminar: ${String(pasos.length - 1)} pasos`);
      const ordenado = [...ejemplo].sort((a, b) => a - b);
      const valores = [...estatico.matchAll(/class="orden__celda-valor"[^>]*>([^<]*)</g)].map((m) =>
        Number((m[1] ?? '').trim()),
      );
      expect(valores.slice(ejemplo.length)).toEqual(ordenado);
    },
  );

  it.each([
    { titulo: 'x', algoritmo: 'burbuja' },
    { titulo: 'x' },
    { titulo: 'x', algoritmo: 'radix', otra: 1 },
    { titulo: '   ', algoritmo: 'radix' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(Cubetas, props)).rejects.toThrow();
  });
});

describe('CintasMezcla', () => {
  it.each(ALGORITMOS_MEZCLA)(
    '%s: paso 0 del ejemplo, F1 y F2 vacías, línea de Mezcla.cpp y F al empezar y al terminar',
    async (alg) => {
      const html = await pintar(CintasMezcla, { titulo: `Prueba ${alg}`, algoritmo: alg });
      const todas = etiquetas(html);
      expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
      const botones = todas.filter((e) => e.nombre === 'button');
      expect(botones).toHaveLength(4 + EJEMPLOS_MEZCLA[alg].length);
      comprobarEnganches(html, ['data-orden-cintas'], EJEMPLOS_MEZCLA[alg].length);
      expect(botones.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);
      expect(botones.every((b) => b.atributos.get('tabindex') === '-1')).toBe(true);

      const ejemplo = EJEMPLOS_MEZCLA[alg][0]?.valores ?? [];
      const pasos = pasosMezcla(alg, ejemplo);
      const total = pasos.length - 1;
      const pasadas = pasos.at(-1)?.pasadas ?? 0;
      const { vivo, estatico } = caras(html);
      expect(html).toContain('Experimenta · Mezcla en archivos');
      expect(vivo).toContain(`Paso 0 de ${String(total)} · pasada 0 de ${String(pasadas)}`);
      expect(vivo).toContain('hasta 8 números de 0 a 99');
      expect(vivo).toContain(`value="${ejemplo.join(' ')}"`);
      // Tres cintas; en el paso 0, F1 y F2 vacías y F con los números del ejemplo.
      expect(contar(vivo, /class="orden__cinta"/g)).toBe(3);
      expect(contar(vivo, />\s*vacía\s*</g)).toBe(2);
      expect(contar(vivo, /class="orden__celda"/g)).toBe(ejemplo.length);
      expect(vivo).not.toContain('data-abierto');
      // La línea del paso 0 (la cabecera del método) y una plantilla por nombre del motor.
      const lineas = lineasDeMezcla(alg);
      expect(vivo).toContain(`Mezcla.cpp · línea ${String(lineas[0]?.numero)}`);
      expect(vivo).not.toContain('Ordenamiento.cpp');
      expect(contar(vivo, /<p data-linea="/g)).toBe(LINEAS_MEZCLA[alg].length);
      // El dibujo es aria-hidden; cada cinta se describe en texto.
      expect(contar(vivo, /class="visualmente-oculto"/g)).toBe(3);
      expect(todas.filter((e) => e.atributos.get('class') === 'orden__tramo')).not.toHaveLength(0);
      expect(
        todas
          .filter((e) => e.atributos.get('class') === 'orden__tramo')
          .every((e) => e.atributos.get('aria-hidden') === 'true'),
      ).toBe(true);
      // Estática: solo F, al empezar (sus tramos) y al terminar (un tramo ordenado).
      expect(contar(estatico, /class="orden__cinta"/g)).toBe(2);
      expect(estatico).toContain('F al empezar');
      expect(estatico).toMatch(
        new RegExp(`F al terminar: ${String(pasadas)} pasada${pasadas === 1 ? '' : 's'}`),
      );
      expect(estatico).toContain(pasos.at(-1)?.mensaje ?? '¡Ordenado');
      const valores = [...estatico.matchAll(/class="orden__celda-valor"[^>]*>([^<]*)</g)].map((m) =>
        Number((m[1] ?? '').trim()),
      );
      expect(valores.slice(0, ejemplo.length)).toEqual(ejemplo);
      expect(valores.slice(ejemplo.length)).toEqual([...ejemplo].sort((a, b) => a - b));
      expect(contar(estatico, /class="orden__tramo"/g)).toBe(
        (pasos[0]?.cintas.F.tramos.length ?? 0) + 1,
      );
    },
  );

  it.each([
    { titulo: 'x', algoritmo: 'radix' },
    { titulo: 'x', algoritmo: 'Directa' },
    { titulo: 'x' },
    { titulo: '', algoritmo: 'directa' },
    { titulo: '¡¡¡!!!', algoritmo: 'natural' },
    { titulo: 'x', algoritmo: 'natural', otra: 1 },
    { titulo: 'x', algoritmo: 'directa', esencial: 'si' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(CintasMezcla, props)).rejects.toThrow();
  });

  it('los trazos de las cintas usan los colores que mide contraste.ts', () => {
    const hoja = readFileSync('src/styles/ordenacion.css', 'utf8');
    const regla = (selector: string) => {
      const desde = hoja.indexOf(`${selector} {`);
      expect(desde, selector).toBeGreaterThan(-1);
      return hoja.slice(desde, hoja.indexOf('}', desde));
    };
    expect(regla('.orden__tramo')).toMatch(/border: 1\.5px solid var\(--color-text-dark\)/);
    expect(regla('.orden__tramo[data-abierto]')).toMatch(/border-style: dashed;/);
    expect(regla('.orden__tramo[data-abierto]')).toMatch(/border-color: var\(--materia-texto\)/);
    const vacia = regla(".orden__celda[data-estado='vacia'] .orden__celda-valor");
    expect(vacia).toMatch(/border-style: dotted;/);
    expect(vacia).toMatch(/border-color: var\(--color-muted-paper\)/);
  });
});

describe('TiraBusqueda', () => {
  it.each(ALGORITMOS_BUSQUEDA)(
    '%s: paso 0 del ejemplo de clase, campo de x, línea de Busqueda.cpp y cara estática',
    async (alg) => {
      const html = await pintar(TiraBusqueda, { titulo: `Prueba ${alg}`, algoritmo: alg });
      const todas = etiquetas(html);
      expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
      const botones = todas.filter((e) => e.nombre === 'button');
      expect(botones).toHaveLength(4 + EJEMPLOS_TIRA[alg].length);
      comprobarEnganches(
        html,
        ['data-orden-tira', 'data-orden-buscado', 'data-orden-aviso'],
        EJEMPLOS_TIRA[alg].length,
      );
      expect(botones.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);
      expect(botones.every((b) => b.atributos.get('tabindex') === '-1')).toBe(true);

      const ejemplo = EJEMPLOS_TIRA[alg][0];
      const valores = ejemplo?.valores ?? [];
      const pasos = pasosBusqueda(alg, valores, ejemplo?.buscado);
      const { vivo, estatico } = caras(html);
      expect(html).toContain('Experimenta · Búsqueda');
      expect(vivo).toContain(`Paso 0 de ${String(pasos.length - 1)}`);
      expect(vivo).toContain('hasta 14 números de -999 a 999');
      expect(vivo).toContain(`value="${valores.join(' ')}"`);
      expect(vivo).toContain(`value="${String(ejemplo?.buscado)}"`);
      // Los dos campos, con teclado de texto (admiten el signo menos) e inactivos.
      const campos = todas.filter((e) => e.nombre === 'input');
      expect(campos).toHaveLength(2);
      for (const c of campos) {
        expect(c.atributos.get('inputmode')).toBe('text');
        expect(c.atributos.get('aria-disabled')).toBe('true');
        expect(c.atributos.get('aria-describedby')).toBe(
          `tira-prueba-${alg}-error tira-prueba-${alg}-aviso`,
        );
      }
      expect(vivo).toMatch(/<label[^>]*for="tira-prueba-\w+-buscado"[^>]*>\s*Buscar x\s*</);
      expect(contar(vivo, /class="orden__celda"/g)).toBe(valores.length);
      // Paso 0: la secuencial no marca nada; la binaria, «↑ izq» y «↑ der» en los extremos.
      expect(contar(vivo, /class="orden__marca-renglon"/g)).toBe(alg === 'binaria' ? 4 : 0);
      expect(vivo).not.toContain('data-estado="encontrado"');
      const lineas = lineasDeBusqueda(alg);
      expect(vivo).toContain(`Busqueda.cpp · línea ${String(lineas[0]?.numero)}`);
      expect(vivo).not.toContain('Ordenamiento.cpp');
      expect(contar(vivo, /<p data-linea="/g)).toBe(LINEAS_BUSQUEDA[alg].length);
      // Estática: el arreglo al empezar y al terminar, con «✓ encontrado» y el mensaje final.
      expect(estatico).toContain(`Al empezar: buscamos x = ${String(ejemplo?.buscado)}`);
      expect(estatico).toContain(`Al terminar: ${String(pasos.length - 1)} pasos`);
      expect(estatico).toContain(pasos.at(-1)?.mensaje ?? 'return');
      expect(contar(estatico, /data-estado="encontrado"/g)).toBe(1);
      expect(estatico).toMatch(/>✓<\/span>\s*<span class="orden__marca-renglon">encontrado</);
      expect(contar(estatico, /class="orden__celda"/g)).toBe(2 * valores.length);
      // Las marcas no se leen: la tira se describe en su aria-label.
      expect(
        todas
          .filter((e) => e.atributos.get('class') === 'orden__celda-marca')
          .every((e) => e.atributos.get('aria-hidden') === 'true'),
      ).toBe(true);
      expect(estatico).toMatch(
        /aria-label="Arreglo de \d+ números: [^"]*Encontrado en la posición/,
      );
    },
  );

  it.each([
    { titulo: 'x', algoritmo: 'radix' },
    { titulo: 'x', algoritmo: 'Binaria' },
    { titulo: 'x' },
    { titulo: '', algoritmo: 'binaria' },
    { titulo: '¡¡¡!!!', algoritmo: 'secuencial' },
    { titulo: 'x', algoritmo: 'secuencial', otra: 1 },
    { titulo: 'x', algoritmo: 'binaria', esencial: 'si' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(TiraBusqueda, props)).rejects.toThrow();
  });

  it('las barras, las cubetas y las cintas no traen el campo de x ni el aviso', async () => {
    for (const html of [
      await pintar(BarrasOrdenacion, { titulo: 'b', algoritmo: 'burbuja' }),
      await pintar(Cubetas, { titulo: 'c', algoritmo: 'radix' }),
      await pintar(CintasMezcla, { titulo: 'm', algoritmo: 'directa' }),
    ]) {
      expect(html).not.toContain('data-orden-buscado');
      expect(html).not.toContain('data-orden-aviso');
      expect(html).toContain('inputmode="numeric"');
    }
  });

  it('la celda encontrada usa el color que mide contraste.ts', () => {
    const hoja = readFileSync('src/styles/ordenacion.css', 'utf8');
    const selector = ".orden__celda[data-estado='encontrado'] .orden__celda-valor {";
    const desde = hoja.indexOf(selector);
    expect(desde).toBeGreaterThan(-1);
    expect(hoja.slice(desde, hoja.indexOf('}', desde))).toMatch(
      /outline: 3px solid var\(--color-success\)/,
    );
  });
});

describe('CasillasHash', () => {
  it.each(METODOS_HASH)(
    '%s: paso 0 del ejemplo de clase, selector de m, campo de x, línea del .cpp y tabla final',
    async (metodo) => {
      const html = await pintar(CasillasHash, { titulo: `Prueba ${metodo}`, metodo });
      const todas = etiquetas(html);
      expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
      const botones = todas.filter((e) => e.nombre === 'button');
      expect(botones).toHaveLength(4 + EJEMPLOS_HASH[metodo].length);
      comprobarEnganches(
        html,
        ['data-orden-hash', 'data-orden-buscado', 'data-orden-aviso', 'data-orden-tamano'],
        EJEMPLOS_HASH[metodo].length,
      );
      const id = `hash-prueba-${metodo}`;
      // Todo inactivo hasta montar: botones, campos y el selector.
      const controles = todas.filter((e) => ['button', 'input', 'select'].includes(e.nombre));
      expect(controles.every((c) => c.atributos.get('aria-disabled') === 'true')).toBe(true);
      expect(controles.every((c) => c.atributos.get('tabindex') === '-1')).toBe(true);

      const ejemplo = EJEMPLOS_HASH[metodo][0];
      const pasos = pasosHash(metodo, ejemplo?.m, ejemplo?.claves, ejemplo?.buscada);
      const { vivo, estatico } = caras(html);
      expect(html).toContain('Experimenta · Tabla hash');
      expect(vivo).toContain(`Paso 0 de ${String(pasos.length - 1)}`);
      expect(vivo).toContain('hasta 12 claves de 0 a 999');
      expect(vivo).toContain(`value="${(ejemplo?.claves ?? []).join(' ')}"`);
      // Las claves y la buscada no llevan signo: teclado numérico.
      const campos = todas.filter((e) => e.nombre === 'input');
      expect(campos).toHaveLength(2);
      for (const c of campos) {
        expect(c.atributos.get('inputmode')).toBe('numeric');
        expect(c.atributos.get('aria-describedby')).toBe(`${id}-error ${id}-aviso`);
      }
      expect(vivo).toMatch(new RegExp(`<label[^>]*for="${id}-buscado"[^>]*>\\s*Buscar x\\s*<`));
      // El selector: solo los tamaños de la lista blanca, con el del ejemplo elegido.
      expect(vivo).toMatch(new RegExp(`<label[^>]*for="${id}-tamano"[^>]*>\\s*Tamaño m\\s*<`));
      const opciones = todas.filter((e) => e.nombre === 'option');
      expect(opciones.map((o) => o.atributos.get('value'))).toEqual(TAMANOS_TABLA.map(String));
      expect(
        opciones.filter((o) => o.atributos.has('selected')).map((o) => o.atributos.get('value')),
      ).toEqual([String(ejemplo?.m)]);
      // Paso 0: todas las casillas, vacías.
      expect(contar(vivo, /class="orden__casilla"/g)).toBe(ejemplo?.m);
      expect(vivo).not.toContain('class="orden__nodo"');
      expect(contar(vivo, metodo === 'encadenamiento' ? />NULL</g : />libre</g)).toBe(ejemplo?.m);
      expect(vivo).toContain(`n = 0 · m = ${String(ejemplo?.m)} · α = n / m`);
      const archivo = metodo === 'encadenamiento' ? 'TablaHash.cpp' : 'TablaLineal.cpp';
      const lineas = lineasDeHash(metodo);
      expect(vivo).toContain(`${archivo} · línea ${String(lineas[0]?.numero)}`);
      expect(vivo).not.toContain('Ordenamiento.cpp');
      expect(contar(vivo, /<p data-linea="/g)).toBe(LINEAS_HASH[metodo].length);
      // Estática: la tabla final con la búsqueda escrita.
      expect(estatico).toContain(`Al terminar: ${String(pasos.length - 1)} pasos`);
      expect(estatico).toContain(`buscamos x = ${String(ejemplo?.buscada)}`);
      expect(estatico).toContain(pasos.at(-1)?.mensaje ?? 'return');
      expect(contar(estatico, /class="orden__casilla"/g)).toBe(ejemplo?.m);
      expect(contar(estatico, /data-marca="encontrado"/g)).toBe(1);
      expect(contar(estatico, />✓ encontrado</g)).toBe(1);
      expect(estatico).toContain('α = n / m = 6 / 7 ≈ 0,86');
      expect(estatico).toMatch(/aria-label="Tabla de 7 casillas por [^"]*Encontrada en la casilla/);
      // Las flechas son dibujo: no se leen.
      expect(
        todas
          .filter((e) => e.atributos.get('class') === 'orden__flecha')
          .every((e) => e.atributos.get('aria-hidden') === 'true'),
      ).toBe(true);
    },
  );

  it.each([
    { titulo: 'x', metodo: 'cuadratico' },
    { titulo: 'x', metodo: 'Sondeo' },
    { titulo: 'x' },
    { titulo: '', metodo: 'sondeo' },
    { titulo: '¡¡¡!!!', metodo: 'encadenamiento' },
    { titulo: 'x', metodo: 'sondeo', m: 13 },
    { titulo: 'x', metodo: 'encadenamiento', esencial: 'si' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(CasillasHash, props)).rejects.toThrow();
  });

  it('las barras, las cubetas, las cintas y la tira no traen el selector de m', async () => {
    for (const html of [
      await pintar(BarrasOrdenacion, { titulo: 'b', algoritmo: 'burbuja' }),
      await pintar(Cubetas, { titulo: 'c', algoritmo: 'radix' }),
      await pintar(CintasMezcla, { titulo: 'm', algoritmo: 'directa' }),
      await pintar(TiraBusqueda, { titulo: 't', algoritmo: 'binaria' }),
    ]) {
      expect(html).not.toContain('data-orden-tamano');
      expect(html).not.toContain('<select');
    }
  });

  it('el nodo encontrado usa el color que mide contraste.ts sobre su casilla', () => {
    const hoja = readFileSync('src/styles/ordenacion.css', 'utf8');
    const selector = ".orden__nodo[data-marca='encontrado'] {";
    const desde = hoja.indexOf(selector);
    expect(desde).toBeGreaterThan(-1);
    expect(hoja.slice(desde, hoja.indexOf('}', desde))).toMatch(
      /outline: 3px solid var\(--color-success\)/,
    );
    expect(readFileSync('src/config/contraste.ts', 'utf8')).toMatch(
      /'contorno del nodo encontrado de la tabla hash, sobre su casilla',\s*'--color-success',\s*'--color-surface'/,
    );
  });
});

describe('tabla hash: la isla pinta el mismo marcado que el build', () => {
  const isla = readFileSync('src/islands/hash.ts', 'utf8');
  const escena = readFileSync('src/components/EscenaHash.astro', 'utf8');

  it('cada clase que crea la isla está en EscenaHash.astro', () => {
    const clases = [...isla.matchAll(/elemento\('\w+', '([\w-]+)'/g)].map((m) => m[1] ?? '');
    expect([...new Set(clases)].sort()).toEqual(
      [
        'orden__casilla',
        'orden__casilla-caja',
        'orden__casilla-num',
        'orden__eslabon',
        'orden__flecha',
        'orden__libre',
        'orden__nodo',
        'orden__nota',
        'orden__null',
      ].sort(),
    );
    for (const clase of clases) expect(escena, clase).toContain(`class="${clase}"`);
  });

  it('los mismos atributos y textos, sacados de vista-hash.ts en las dos', () => {
    for (const [enIsla, enEscena] of [
      ["dataset['estado'] = c.estado", 'data-estado={c.estado}'],
      ["dataset['marca'] = nodo.marca", 'data-marca={nodo.marca ?? undefined}'],
      ["setAttribute('aria-hidden', 'true')", 'aria-hidden="true"'],
      ["setAttribute('aria-label', vista.descripcion)", 'aria-label={vista.descripcion}'],
      ['String(nodo.valor)', '{nodo.valor}'],
      ['String(c.numero)', '{c.numero}'],
      ['c.nota', '{c.nota}'],
      ["'→'", '→'],
      ["'NULL'", '>NULL<'],
      ["'libre'", '>libre<'],
    ]) {
      expect(isla, enIsla).toContain(enIsla);
      expect(escena, enEscena).toContain(enEscena);
    }
  });
});

describe('registro', () => {
  it('al imprimir se ve la cara estática, no la viva', () => {
    const hoja = readFileSync('src/styles/ordenacion.css', 'utf8');
    const impresion = hoja.slice(hoja.indexOf('@media print'));
    expect(impresion).toMatch(/\.orden \.orden__vivo \{\s*display: none !important;/);
    expect(impresion).toMatch(/\.orden \.orden__estatico \{\s*display: grid !important;/);
  });

  it('las cinco están en el MDX cerrado', () => {
    expect(COMPONENTES_MDX).toContain('BarrasOrdenacion');
    expect(COMPONENTES_MDX).toContain('Cubetas');
    expect(COMPONENTES_MDX).toContain('CintasMezcla');
    expect(COMPONENTES_MDX).toContain('TiraBusqueda');
    expect(COMPONENTES_MDX).toContain('CasillasHash');
    // Ningún componente se llama como la clase de C++ que dibuja.
    expect(COMPONENTES_MDX as readonly string[]).not.toContain('TablaHash');
  });
});

describe('cintas: la isla pinta el mismo marcado que el build', () => {
  // Sin DOM en los tests: se compara el texto de las dos fuentes.
  const isla = readFileSync('src/islands/mezcla.ts', 'utf8');
  const escena = readFileSync('src/components/EscenaCintas.astro', 'utf8');

  it('cada clase que crea la isla está en EscenaCintas.astro', () => {
    const clases = [...isla.matchAll(/elemento\('\w+', '([\w-]+)'/g)].map((m) => m[1] ?? '');
    expect([...new Set(clases)].sort()).toEqual(
      [
        'orden__celda',
        'orden__celda-marca',
        'orden__celda-valor',
        'orden__cinta',
        'orden__cinta-nombre',
        'orden__tramo',
        'orden__tramos',
        'orden__vacia',
        'visualmente-oculto',
      ].sort(),
    );
    for (const clase of clases) expect(escena, clase).toContain(`class="${clase}"`);
  });

  it('los mismos atributos y textos, sacados de vista-mezcla.ts en las dos', () => {
    for (const [enIsla, enEscena] of [
      ["dataset['abierto'] = ''", 'data-abierto='],
      ["dataset['estado'] = celda.estado", 'data-estado={celda.estado}'],
      ["setAttribute('aria-hidden', 'true')", 'aria-hidden="true"'],
      ['celda.texto', '{celda.texto}'],
      ['celda.marca', '{celda.marca}'],
      ['c.descripcion', '{c.descripcion}'],
    ]) {
      expect(isla, enIsla).toContain(enIsla);
      expect(escena, enEscena).toContain(enEscena);
    }
    // Las dos ocultan los dos dibujos (la cinta vacía y cada tramo) al lector de pantalla.
    expect(isla.split("setAttribute('aria-hidden', 'true')").length - 1).toBe(2);
    expect(escena.split('aria-hidden="true"').length - 1).toBe(2);
  });
});

describe('tira de búsqueda: la isla pinta el mismo marcado que el build', () => {
  const isla = readFileSync('src/islands/busqueda.ts', 'utf8');
  const escena = readFileSync('src/components/EscenaTira.astro', 'utf8');

  it('cada clase que crea la isla está en EscenaTira.astro', () => {
    const clases = [...isla.matchAll(/elemento\('\w+', '([\w-]+)'/g)].map((m) => m[1] ?? '');
    expect([...new Set(clases)].sort()).toEqual(
      [
        'orden__celda',
        'orden__celda-indice',
        'orden__celda-marca',
        'orden__celda-valor',
        'orden__marca-renglon',
      ].sort(),
    );
    for (const clase of clases) expect(escena, clase).toContain(`class="${clase}"`);
  });

  it('los mismos atributos y textos, sacados de vista-busqueda.ts en las dos', () => {
    for (const [enIsla, enEscena] of [
      ["dataset['estado'] = c.estado", 'data-estado={c.estado}'],
      ["setAttribute('aria-hidden', 'true')", 'aria-hidden="true"'],
      ["setAttribute('aria-label', vista.descripcion)", 'aria-label={vista.descripcion}'],
      ['String(c.valor)', '{c.valor}'],
      ['c.marca.map(', 'c.marca.map('],
    ]) {
      expect(isla, enIsla).toContain(enIsla);
      expect(escena, enEscena).toContain(enEscena);
    }
  });
});

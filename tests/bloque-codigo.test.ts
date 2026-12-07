// Notación (`cuaderno:v1:notacion`), bloque de código completo, su isla y los
// archivos de descarga del build.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import BloqueCodigo from '../src/components/BloqueCodigo.astro';
import { getStaticPaths } from '../src/pages/descargas/[...archivo].ts';
import { leerArchivo, leerMeta, listarEjercicios } from '../src/lib/ejercicios-cpp.ts';
import { aCorchetes } from '../src/lib/notacion-cpp.ts';
import { CLAVE_NOTACION, NOTACIONES, rutaDescarga } from '../src/lib/notacion.ts';
import { type Almacen, borrarTodo, claveCompleta, escribir, leer } from '../src/lib/storage.ts';
import { etiquetas } from '../scripts/lib/dist.ts';

const RUTA = 'estructura-de-datos/00-bases/nodo-cadena';

class AlmacenFalso implements Almacen {
  readonly datos = new Map<string, string>();
  get length(): number {
    return this.datos.size;
  }
  key(i: number): string | null {
    return [...this.datos.keys()][i] ?? null;
  }
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

describe('clave cuaderno:v1:notacion', () => {
  it('se llama cuaderno:v1:notacion y por defecto es «punteros»', () => {
    expect(claveCompleta(CLAVE_NOTACION)).toBe('cuaderno:v1:notacion');
    expect(leer(CLAVE_NOTACION, new AlmacenFalso())).toBe('punteros');
    expect(leer(CLAVE_NOTACION, null)).toBe('punteros');
  });

  it('guarda y lee cada notación de la lista blanca', () => {
    for (const notacion of NOTACIONES) {
      const almacen = new AlmacenFalso();
      expect(escribir(CLAVE_NOTACION, notacion, almacen)).toBe(true);
      expect(leer(CLAVE_NOTACION, almacen)).toBe(notacion);
    }
  });

  it.each([
    '"Corchetes"',
    '"a[i]"',
    '1',
    'null',
    '{"notacion":"corchetes"}',
    'no es JSON',
    `"${'c'.repeat(20_000)}"`,
  ])('un valor manipulado (%s) se descarta, se borra y queda «punteros»', (crudo) => {
    const almacen = new AlmacenFalso();
    almacen.setItem('cuaderno:v1:notacion', crudo);
    expect(leer(CLAVE_NOTACION, almacen)).toBe('punteros');
    expect(almacen.getItem('cuaderno:v1:notacion')).toBeNull();
  });

  it('no escribe una notación desconocida y el borrado del sitio la quita', () => {
    const almacen = new AlmacenFalso();
    expect(escribir(CLAVE_NOTACION, 'otra' as never, almacen)).toBe(false);
    escribir(CLAVE_NOTACION, 'corchetes', almacen);
    almacen.setItem('otro-sitio:notacion', 'x');
    expect(borrarTodo(almacen)).toBe(1);
    expect(almacen.getItem('cuaderno:v1:notacion')).toBeNull();
    expect(almacen.getItem('otro-sitio:notacion')).toBe('x');
  });
});

describe('BloqueCodigo', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });
  const pintar = (props: Record<string, unknown>) =>
    contenedor.renderToString(BloqueCodigo, { props });

  it('una pestaña por archivo, en el orden de meta.json, cada una con su panel', async () => {
    const todas = etiquetas(await pintar({ ejercicio: RUTA }));
    const lista = todas.find((e) => e.atributos.get('role') === 'tablist');
    expect(lista?.atributos.has('hidden')).toBe(true);
    const pestanas = todas.filter((e) => e.atributos.get('role') === 'tab');
    expect(pestanas).toHaveLength(leerMeta(RUTA).archivos.length);
    const paneles = todas.filter((e) => e.atributos.has('data-panel'));
    expect(paneles.map((p) => p.atributos.get('data-archivo'))).toEqual(leerMeta(RUTA).archivos);
    pestanas.forEach((pestana, i) => {
      expect(pestana.atributos.get('aria-controls')).toBe(paneles[i]?.atributos.get('id'));
      expect(pestana.atributos.get('aria-selected')).toBe(i === 0 ? 'true' : 'false');
      expect(pestana.atributos.get('tabindex')).toBe(i === 0 ? '0' : '-1');
    });
    // Sin JavaScript se ven todos los paneles.
    expect(paneles.some((p) => p.atributos.has('hidden'))).toBe(false);
  });

  it('con JS, el alto final desde el principio: pestañas, un archivo y el sitio de copiar (P6)', async () => {
    // La clase que activa las pestañas va solo con 2 archivos o más (con uno, la isla no las monta).
    const conVarios = etiquetas(await pintar({ ejercicio: RUTA })).find((e) =>
      e.atributos.has('data-bloque-codigo'),
    );
    expect(conVarios?.atributos.get('class')).toContain('bloque-codigo--pestanas');
    const conUno = etiquetas(
      await pintar({ ejercicio: 'estructura-de-datos/1-3-listas/primera-victoria' }),
    ).find((e) => e.atributos.has('data-bloque-codigo'));
    expect(conUno?.atributos.get('class')).not.toContain('bloque-codigo--pestanas');
    // Solo en pantalla con scripting: sin JS y al imprimir siguen todos los archivos.
    const fuente = readFileSync('src/components/BloqueCodigo.astro', 'utf8');
    const regla = /@media screen and \(scripting: enabled\) \{([\s\S]*?)\n {2}\}\n/.exec(
      fuente,
    )?.[1];
    expect(regla).toBeDefined();
    expect(regla).toContain('.bloque-codigo--pestanas .bloque-codigo__pestanas[hidden]');
    expect(regla?.replace(/\s+/g, ' ')).toContain(
      '.bloque-codigo--pestanas:not([data-bloque-listo]) .bloque-codigo__panel ~ .bloque-codigo__panel { display: none; }',
    );
    expect(regla).toMatch(
      /\[data-copiar\]\[hidden\]\s*\{\s*display: inline-flex;\s*visibility: hidden;/,
    );
    // La isla marca cada bloque como listo después de preparar pestañas, notación y copiar.
    const isla = readFileSync('src/islands/bloque-codigo.ts', 'utf8');
    expect(isla).toMatch(/prepararCopiar\(bloque\);\s*bloque\.dataset\['bloqueListo'\] = '';/);
  });

  it('sin estilos en línea, copiar oculto hasta la isla y una región viva', async () => {
    const html = await pintar({ ejercicio: RUTA });
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
    const copiar = todas.filter((e) => e.atributos.has('data-copiar'));
    expect(copiar.length).toBe(leerMeta(RUTA).archivos.length);
    expect(copiar.every((e) => e.atributos.has('hidden'))).toBe(true);
    expect(todas.some((e) => e.atributos.get('aria-live') === 'polite')).toBe(true);
  });

  it('marca el núcleo de examen en los archivos de sus clases', async () => {
    const html = await pintar({ ejercicio: RUTA });
    expect(leerMeta(RUTA).nucleo).toEqual(['Nodo']);
    const paneles = html.split('data-panel').slice(1);
    const conMarca = paneles.map((p) => p.includes('lo que te piden escribir'));
    expect(conMarca).toEqual(leerMeta(RUTA).archivos.map((a) => a.startsWith('Nodo.')));
    expect(html.match(/\(núcleo de examen\)/g)).toHaveLength(2);
  });

  it('con funciones libres en el núcleo, marca el .h que las declara y su .cpp', async () => {
    const intercambio = 'estructura-de-datos/00-bases/intercambio';
    const html = await pintar({ ejercicio: intercambio });
    const paneles = html.split('data-panel').slice(1);
    expect(paneles.map((p) => p.includes('lo que te piden escribir'))).toEqual([true, true, false]);
    // El orden de las pestañas es el de meta.json: main.cpp, al final, no lleva la marca.
    expect(paneles[2]).toContain('main.cpp');
  });

  it('cada archivo se descarga del build con su nombre (sin blob:)', async () => {
    const html = await pintar({ ejercicio: RUTA });
    expect(html).not.toContain('blob:');
    const enlaces = etiquetas(html).filter((e) => e.nombre === 'a');
    for (const archivo of leerMeta(RUTA).archivos) {
      const enlace = enlaces.find((e) => e.atributos.get('download') === archivo);
      expect(enlace?.atributos.get('href')).toMatch(
        new RegExp(`/${rutaDescarga(RUTA, 'punteros', archivo).replaceAll('.', '\\.')}$`),
      );
    }
  });

  it('en cada ejercicio real: dos vistas y dos descargas solo en los archivos que cambian', async () => {
    for (const ejercicio of listarEjercicios()) {
      const html = await pintar({ ejercicio });
      const todas = etiquetas(html);
      const archivos = leerMeta(ejercicio).archivos;
      const cambian = archivos.filter((a) => {
        const texto = leerArchivo(ejercicio, a);
        return aCorchetes(texto) !== texto;
      });
      const pre = todas.filter((e) => e.nombre === 'pre');
      expect(pre).toHaveLength(archivos.length + cambian.length);
      expect(pre.filter((e) => e.atributos.get('data-vista') === 'corchetes')).toHaveLength(
        cambian.length,
      );
      const control = todas.some((e) => e.atributos.has('data-notacion-control'));
      expect(control, ejercicio).toBe(cambian.length > 0);
    }
  });

  it('una prop desconocida o un ejercicio inválido detienen el build', async () => {
    await expect(pintar({ ejercicio: RUTA, extra: 1 })).rejects.toThrow(/prop desconocida/);
    await expect(pintar({})).rejects.toThrow(/falta la prop/);
    await expect(pintar({ ejercicio: '../../src' })).rejects.toThrow(/Ruta de ejercicio inválida/);
  });

  it('«esencial» marca el bloque para el modo Esencial y va sin valor', async () => {
    const raiz = (html: string) =>
      /<section class="bloque-codigo[^"]*"[^>]*>/.exec(html)?.[0] ?? '';
    expect(raiz(await pintar({ ejercicio: RUTA, esencial: true }))).toContain('data-esencial');
    expect(raiz(await pintar({ ejercicio: RUTA }))).not.toContain('data-esencial');
    expect(raiz(await pintar({ ejercicio: RUTA, esencial: false }))).not.toContain('data-esencial');
    await expect(pintar({ ejercicio: RUTA, esencial: 'si' })).rejects.toThrow(/va sin valor/);
  });
});

describe('isla del bloque de código', () => {
  const ISLA = readFileSync('src/islands/bloque-codigo.ts', 'utf8');

  it('no arma HTML, no toca el almacenamiento por fuera de storage.ts y no lee el portapapeles', () => {
    for (const prohibido of [
      'innerHTML',
      'outerHTML',
      'insertAdjacentHTML',
      'localStorage',
      'sessionStorage',
      'readText',
      'clipboard.read',
      "setAttribute('style'",
      'cssText',
    ]) {
      expect(ISLA, prohibido).not.toContain(prohibido);
    }
  });

  it('lee la notación validada, escribe por storage.ts y solo acepta la lista blanca', () => {
    expect(ISLA).toContain('aplicarNotacion(leer(CLAVE_NOTACION))');
    expect(ISLA).toContain('escribir(CLAVE_NOTACION, elegida)');
    expect(ISLA).toContain("NOTACIONES.find((n) => n === boton.dataset['notacionOpcion'])");
    // Copiar solo en contexto seguro y con la API presente.
    expect(ISLA).toContain('window.isSecureContext');
  });
});

describe('archivos de descarga', () => {
  it('cada archivo de cada ejercicio, idéntico al de cpp/ o a la vista con corchetes', () => {
    const rutas = getStaticPaths();
    for (const ejercicio of listarEjercicios()) {
      for (const archivo of leerMeta(ejercicio).archivos) {
        const texto = leerArchivo(ejercicio, archivo);
        const buscar = (notacion: 'punteros' | 'corchetes') =>
          rutas.find(
            (r) => `descargas/${r.params.archivo}` === rutaDescarga(ejercicio, notacion, archivo),
          );
        expect(buscar('punteros')?.props.contenido).toBe(texto);
        const corchetes = aCorchetes(texto);
        expect(buscar('corchetes')?.props.contenido).toBe(
          corchetes === texto ? undefined : corchetes,
        );
      }
    }
  });
});

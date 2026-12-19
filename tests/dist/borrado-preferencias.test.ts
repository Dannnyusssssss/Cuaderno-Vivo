// Borrar los datos desde el pie, en la misma página y sin recargar: el modo de
// lectura y la notación vuelven a los de por defecto (lo que queda guardado) y se
// pueden volver a elegir y guardar. Islas reales sobre el HTML publicado de una
// unidad, sin navegador (DOM mínimo).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Elemento, leerElemento } from '../fixtures/dom-minimo.ts';

const HTML = readFileSync(
  // La 1.1 tiene bloques de código con las dos notaciones.
  join(process.cwd(), 'dist/materias/estructura-de-datos/1-1/index.html'),
  'utf8',
);
const CUERPO = HTML.indexOf('<body');

/**
 * El elemento que abre `desde`, con todo lo que contiene, dentro de un <div>: el
 * DOM mínimo busca entre los descendientes, no en el propio elemento.
 */
function elementoDesde(desde: number): Elemento {
  const nombre = /^<([a-z]+)/.exec(HTML.slice(desde))?.[1] ?? '';
  const apertura = new RegExp(`<${nombre}[\\s>]|</${nombre}>`, 'g');
  apertura.lastIndex = desde + 1;
  let profundidad = 1;
  for (let m = apertura.exec(HTML); m !== null; m = apertura.exec(HTML)) {
    profundidad += m[0].startsWith('</') ? -1 : 1;
    if (profundidad === 0) {
      return leerElemento(`<div>${HTML.slice(desde, m.index + m[0].length)}</div>`);
    }
  }
  throw new Error(`<${nombre}> sin cerrar`);
}

function elementoCon(inicio: string, condicion: (el: Elemento) => boolean = () => true): Elemento {
  for (let i = HTML.indexOf(inicio, CUERPO); i !== -1; i = HTML.indexOf(inicio, i + 1)) {
    const el = elementoDesde(i);
    if (condicion(el)) return el;
  }
  throw new Error(`Falta ${inicio}`);
}

const pie = elementoCon('<footer class="pie"');
const modos = elementoCon('<div class="modos" role="group"');
const bloque = elementoCon(
  '<section class="bloque-codigo',
  (el) => el.querySelector('[data-notacion-control]') !== null,
);
const partes = [pie, modos, bloque];

const datos = new Map<string, string>();
const almacen = {
  get length() {
    return datos.size;
  },
  key: (i: number) => [...datos.keys()][i] ?? null,
  getItem: (clave: string) => datos.get(clave) ?? null,
  setItem: (clave: string, valor: string) => {
    datos.set(clave, valor);
  },
  removeItem: (clave: string) => {
    datos.delete(clave);
  },
};

const raiz = { dataset: {} as Record<string, string | undefined> };
const desplazado: number[] = [];

beforeAll(async () => {
  const documento = Object.assign(new EventTarget(), {
    documentElement: raiz,
    // Las listas de bloques diferidos y de cabeceras no hacen falta aquí (y el DOM
    // mínimo no lee selectores compuestos): vacías.
    querySelectorAll: (selector: string) =>
      /[,:]/.test(selector) ? [] : partes.flatMap((p) => p.querySelectorAll(selector)),
    querySelector: (selector: string) =>
      partes.map((p) => p.querySelector(selector)).find((el) => el !== null) ?? null,
    getElementById: () => null,
  });
  const ventana = Object.assign(new EventTarget(), {
    localStorage: almacen,
    confirm: () => true,
    getSelection: () => null,
    matchMedia: () => ({ matches: false, addEventListener: () => undefined }),
    innerHeight: 800,
    isSecureContext: false,
    setTimeout: (f: () => void) => setTimeout(f, 0),
    clearTimeout: (id: ReturnType<typeof setTimeout>) => {
      clearTimeout(id);
    },
    scrollBy: ({ top }: { top: number }) => desplazado.push(top),
  });
  Object.assign(ventana, { top: ventana, self: ventana });
  vi.stubGlobal('document', documento);
  vi.stubGlobal('window', ventana);
  vi.stubGlobal('localStorage', almacen);
  vi.stubGlobal('location', { hash: '' });
  vi.stubGlobal('requestAnimationFrame', () => 0);
  await import('../../src/islands/preferencias.ts');
  await import('../../src/islands/modos.ts');
  await import('../../src/islands/bloque-codigo.ts');
});

const boton = (parte: Elemento, selector: string): Elemento => {
  const el = parte.querySelector(selector);
  if (el === null) throw new Error(`Falta ${selector}`);
  return el;
};
const pulsado = (parte: Elemento, selector: string): string | null =>
  boton(parte, selector).getAttribute('aria-pressed');

describe('borrar los datos desde el pie, en la misma página', () => {
  it('las islas montan con lo de por defecto y sin guardar nada', () => {
    expect(raiz.dataset['modo']).toBeUndefined();
    expect(raiz.dataset['notacion']).toBeUndefined();
    expect(boton(modos, '[data-modos-control]').hidden).toBe(false);
    expect(datos.size).toBe(0);
  });

  it('el modo y la notación vuelven a los de por defecto, y se pueden volver a guardar', () => {
    datos.set('otro-sitio:x', '1');
    boton(modos, '[data-modo-opcion="esencial"]').click();
    boton(bloque, '[data-notacion-opcion="corchetes"]').click();
    expect(raiz.dataset['modo']).toBe('esencial');
    expect(raiz.dataset['notacion']).toBe('corchetes');
    expect(datos.has('cuaderno:v1:modo')).toBe(true);
    expect(datos.has('cuaderno:v1:notacion')).toBe(true);

    boton(pie, '[data-borrar-datos]').click();
    expect([...datos.keys()]).toEqual(['otro-sitio:x']);
    expect(raiz.dataset['modo']).toBeUndefined();
    expect(raiz.dataset['notacion']).toBeUndefined();
    expect(pulsado(modos, '[data-modo-opcion="completo"]')).toBe('true');
    expect(pulsado(modos, '[data-modo-opcion="esencial"]')).toBe('false');
    expect(pulsado(bloque, '[data-notacion-opcion="punteros"]')).toBe('true');
    expect(pulsado(bloque, '[data-notacion-opcion="corchetes"]')).toBe('false');
    expect(boton(modos, '[data-modos-estado]').textContent).toBe('');

    // Antes del arreglo, «corchetes» seguía puesta por dentro y este clic no guardaba.
    boton(bloque, '[data-notacion-opcion="corchetes"]').click();
    boton(modos, '[data-modo-opcion="esencial"]').click();
    expect(datos.get('cuaderno:v1:notacion')).toContain('corchetes');
    expect(datos.get('cuaderno:v1:modo')).toContain('esencial');
  });
});

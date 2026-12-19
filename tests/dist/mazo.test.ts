// La isla del mazo montada sobre el HTML publicado, sin navegador (DOM mínimo): qué
// anota cada respuesta, qué avisa, a dónde va el foco y qué pasa al borrar los datos
// con el botón real del pie.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TARJETAS_POR_RONDA, VUELVE_TRAS } from '../../src/lib/tarjetas.ts';
import { Elemento, leerElemento } from '../fixtures/dom-minimo.ts';

const HTML = readFileSync(
  join(process.cwd(), 'dist/materias/estructura-de-datos/repaso/index.html'),
  'utf8',
);
const CLAVE = 'cuaderno:v1:tarjetas:estructura-de-datos';

/** El trozo del HTML desde `inicio` hasta el primer `cierre`, ya leído. */
function trozo(inicio: string, cierre: string): Elemento {
  const desde = HTML.indexOf(inicio);
  expect(desde, inicio).toBeGreaterThan(0);
  return leerElemento(HTML.slice(desde, HTML.indexOf(cierre, desde) + cierre.length));
}

const datos = new Map<string, string>();
let lleno = false;
const almacen = {
  get length() {
    return datos.size;
  },
  key: (i: number) => [...datos.keys()][i] ?? null,
  getItem: (clave: string) => datos.get(clave) ?? null,
  setItem: (clave: string, valor: string) => {
    if (lleno) throw new DOMException('cuota llena', 'QuotaExceededError');
    datos.set(clave, valor);
  },
  removeItem: (clave: string) => {
    datos.delete(clave);
  },
};

const pie = trozo('<footer class="pie"', '</footer>');
let ventana: EventTarget;
let documento: EventTarget;
let montarMazo: (raiz: HTMLElement) => void;

beforeAll(async () => {
  documento = Object.assign(new EventTarget(), {
    documentElement: { dataset: {} },
    querySelectorAll: (selector: string) => pie.querySelectorAll(selector),
  });
  ventana = Object.assign(new EventTarget(), {
    localStorage: almacen,
    confirm: () => true,
    getSelection: () => null,
    matchMedia: () => ({ matches: false, addEventListener: () => undefined }),
  });
  Object.assign(ventana, { top: ventana, self: ventana });
  vi.stubGlobal('document', documento);
  vi.stubGlobal('window', ventana);
  vi.stubGlobal('localStorage', almacen);
  await import('../../src/islands/preferencias.ts');
  ({ montarMazo } = await import('../../src/islands/mazo.ts'));
});

describe('la isla del mazo', () => {
  let mazo: Elemento;
  const pieza = (selector: string): Elemento => {
    const el = mazo.querySelector(selector);
    if (el === null) throw new Error(`Falta ${selector}`);
    return el;
  };
  const texto = (selector: string): string => pieza(selector).textContent.trim();
  const voltear = (): void => {
    pieza('[data-mazo-voltear]').click();
  };
  const responder = (cual: 'lo-se' | 'repasar'): void => {
    pieza(`[data-mazo-responder="${cual}"]`).click();
  };
  const cuentas = (): number[] =>
    ['0', '1', '2', '3'].map((n) => Number(texto(`[data-mazo-cuenta="${n}"]`)));
  const cajas = (): string[][] => JSON.parse(datos.get(CLAVE) ?? '[[],[],[]]') as string[][];
  const montar = (): void => {
    mazo = trozo('<section class="mazo"', '</section>');
    montarMazo(mazo as unknown as HTMLElement);
  };
  let total = 0;

  beforeEach(() => {
    datos.clear();
    lleno = false;
    Elemento.enfocado = undefined;
    montar();
    total = mazo.querySelectorAll('[data-tarjeta]').length;
  });

  it('empieza por la primera tarjeta sin ver, con el dorso inerte y sin guardar nada', () => {
    expect(cuentas()).toEqual([total, 0, 0, 0]);
    expect(texto('[data-cara="frente"] [data-mazo-pregunta]')).toBe(
      texto('[data-tarjeta] [data-pregunta]'),
    );
    expect(pieza('[data-cara="dorso"]').inert).toBe(true);
    expect(datos.size).toBe(0);
  });

  it('no anota sin voltear antes la tarjeta', () => {
    responder('lo-se');
    expect(datos.size).toBe(0);
    expect(texto('[data-mazo-estado]')).toMatch(/Primero mira la respuesta/);
  });

  it('al voltear cambia la cara activa y anuncia la respuesta', () => {
    voltear();
    expect(pieza('[data-cara="frente"]').inert).toBe(true);
    expect(pieza('[data-cara="dorso"]').inert).toBe(false);
    expect(texto('[data-mazo-lectura]')).toBe(texto('[data-tarjeta] [data-respuesta]'));
    voltear();
    expect(pieza('[data-cara="dorso"]').inert).toBe(true);
    expect(texto('[data-mazo-lectura]')).toBe('');
  });

  it('«Repasar» va a la caja 1 y la tarjeta vuelve tras otras pocas', () => {
    const primera = texto('[data-mazo-pregunta]');
    voltear();
    responder('repasar');
    expect(cajas().map((c) => c.length)).toEqual([1, 0, 0]);
    expect(cuentas()).toEqual([total - 1, 1, 0, 0]);
    expect(Elemento.enfocado).toBe(pieza('[data-mazo-voltear]'));
    for (let i = 0; i < VUELVE_TRAS; i++) {
      expect(texto('[data-mazo-pregunta]')).not.toBe(primera);
      voltear();
      responder('lo-se');
    }
    expect(texto('[data-mazo-pregunta]')).toBe(primera);
    expect(texto('[data-mazo-caja]')).toBe('Caja 1');
  });

  it('al terminar la ronda ofrece otra, con el foco en el botón y sin respuesta vieja', () => {
    for (let i = 0; i < TARJETAS_POR_RONDA; i++) {
      voltear();
      responder('lo-se');
    }
    expect(pieza('[data-mazo-mesa]').hidden).toBe(true);
    expect(pieza('[data-mazo-fin]').hidden).toBe(false);
    expect(texto('[data-mazo-fin-texto]')).toBe('Terminaste la ronda: 12 tarjetas.');
    expect(texto('[data-mazo-lectura]')).toBe('');
    expect(Elemento.enfocado).toBe(pieza('[data-mazo-otra]'));
    pieza('[data-mazo-otra]').click();
    expect(pieza('[data-mazo-mesa]').hidden).toBe(false);
    expect(Elemento.enfocado).toBe(pieza('[data-mazo-voltear]'));
  });

  it('el filtro por unidad deja solo sus tarjetas', () => {
    const unidad = pieza('[data-mazo-unidad]');
    unidad.value = '2.4';
    unidad.disparar('change');
    expect(texto('[data-mazo-rotulo]')).toMatch(/^2\.4 · /);
    expect(cuentas()[0]).toBe(mazo.querySelectorAll('[data-grupo="2.4"] [data-tarjeta]').length);
  });

  it('con la cuota llena sigue funcionando y avisa que no se guardó', () => {
    lleno = true;
    voltear();
    responder('lo-se');
    expect(texto('[data-mazo-estado]')).toMatch(/No se pudo guardar/);
    expect(cuentas()).toEqual([total - 1, 0, 1, 0]);
    expect(datos.size).toBe(0);
  });

  it('un dato corrupto se descarta y se borra', () => {
    datos.set(CLAVE, '[["<img src=x>"],[],[]]');
    montar();
    expect(cuentas()).toEqual([total, 0, 0, 0]);
    expect(datos.has(CLAVE)).toBe(false);
  });

  it('el botón de borrar del pie vacía las cajas y reinicia el mazo a la vista', () => {
    datos.set('otro-sitio:x', '1');
    voltear();
    responder('repasar');
    expect(cuentas()[1]).toBe(1);
    pie.querySelector('[data-borrar-datos]')?.click();
    expect([...datos.keys()]).toEqual(['otro-sitio:x']);
    expect(cuentas()).toEqual([total, 0, 0, 0]);
    voltear();
    responder('lo-se');
    expect(cajas().map((c) => c.length)).toEqual([0, 1, 0]);
  });

  it('si otra pestaña anota, actualiza las cuentas; si borra, empieza de cero', () => {
    const avisar = (key: string | null, newValue: string | null, storageArea: unknown): void => {
      ventana.dispatchEvent(Object.assign(new Event('storage'), { key, newValue, storageArea }));
    };
    const id = pieza('[data-tarjeta]').getAttribute('data-tarjeta') ?? '';
    const valor = JSON.stringify([[], [], [id]]);
    datos.set(CLAVE, valor);
    avisar(null, null, {}); // sessionStorage: no es lo nuestro.
    expect(cuentas()).toEqual([total, 0, 0, 0]);
    avisar(CLAVE, valor, almacen);
    expect(cuentas()).toEqual([total - 1, 0, 0, 1]);
    datos.clear();
    avisar(CLAVE, null, almacen);
    expect(cuentas()).toEqual([total, 0, 0, 0]);
  });
});

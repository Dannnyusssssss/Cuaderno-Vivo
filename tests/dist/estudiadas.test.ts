// El botón «Estudiado» y el mapa del sílabo montados sobre el HTML publicado, sin
// navegador (DOM mínimo): qué guardan, qué dicen y qué pasa al borrar los datos con
// el botón real del pie.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Elemento, leerElemento } from '../fixtures/dom-minimo.ts';

const CLAVE = 'cuaderno:v1:progreso:estructura-de-datos';
const pagina = (ruta: string): string =>
  readFileSync(
    join(process.cwd(), 'dist/materias/estructura-de-datos', ruta, 'index.html'),
    'utf8',
  );
const UNIDADES = readdirSync(join(process.cwd(), 'dist/materias/estructura-de-datos')).filter(
  (carpeta) => /^\d+(-\d+)?$/.test(carpeta),
);
const UNIDAD = pagina('1-1');
const ABIERTO = pagina('abrir');

/** El trozo del HTML desde `inicio` hasta el primer `cierre`, ya leído. */
function trozo(html: string, inicio: string, cierre: string): Elemento {
  const desde = html.indexOf(inicio);
  expect(desde, inicio).toBeGreaterThan(0);
  return leerElemento(html.slice(desde, html.indexOf(cierre, desde) + cierre.length));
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

const pie = trozo(UNIDAD, '<footer class="pie"', '</footer>');
let ventana: EventTarget;
let isla: typeof import('../../src/islands/estudiadas.ts');

beforeAll(async () => {
  const documento = Object.assign(new EventTarget(), {
    documentElement: { dataset: {} },
    querySelectorAll: (selector: string) => pie.querySelectorAll(selector),
  });
  ventana = Object.assign(new EventTarget(), {
    localStorage: almacen,
    confirm: () => true,
    matchMedia: () => ({ matches: false, addEventListener: () => undefined }),
  });
  Object.assign(ventana, { top: ventana, self: ventana });
  vi.stubGlobal('document', documento);
  vi.stubGlobal('window', ventana);
  vi.stubGlobal('localStorage', almacen);
  await import('../../src/islands/preferencias.ts');
  isla = await import('../../src/islands/estudiadas.ts');
});

beforeEach(() => {
  datos.clear();
  lleno = false;
});

const falta = (selector: string): never => {
  throw new Error(`Falta ${selector}`);
};
const pieza = (raiz: Elemento, selector: string): Elemento =>
  raiz.querySelector(selector) ?? falta(selector);

describe('el HTML publicado', () => {
  it.each(UNIDADES)('la unidad %s lleva un solo botón, con su número', (carpeta) => {
    const numeros = [...pagina(carpeta).matchAll(/data-estudiado="([^"]*)"/g)].map((m) => m[1]);
    expect(numeros).toEqual([carpeta.replace('-', '.')]);
  });

  it('el mapa tiene una parada por unidad publicada, y ninguna más', () => {
    const numeros = [...ABIERTO.matchAll(/data-parada="([^"]*)"/g)].map((m) => m[1]);
    expect(numeros.length).toBeGreaterThan(5);
    expect(numeros.toSorted()).toEqual(UNIDADES.map((c) => c.replace('-', '.')).toSorted());
  });
});

describe('el botón de la unidad', () => {
  const montar = (): { raiz: Elemento; boton: Elemento; estado: () => string } => {
    const raiz = trozo(UNIDAD, '<div class="estudiado"', '</div>');
    expect(raiz.hidden).toBe(true); // Sin JavaScript no se ve.
    isla.montarBoton(raiz as unknown as HTMLElement);
    return {
      raiz,
      boton: pieza(raiz, '[data-estudiado-boton]'),
      estado: () => pieza(raiz, '[data-estudiado-estado]').textContent,
    };
  };

  it('aparece sin marcar y no guarda nada hasta pulsarlo', () => {
    const { raiz, boton } = montar();
    expect(raiz.hidden).toBe(false);
    expect(boton.getAttribute('aria-pressed')).toBe('false');
    expect(datos.size).toBe(0);
  });

  it('marca y desmarca su unidad sin tocar las demás', () => {
    datos.set(CLAVE, '["2.4"]');
    const { boton, estado } = montar();
    boton.click();
    expect(boton.getAttribute('aria-pressed')).toBe('true');
    expect(datos.get(CLAVE)).toBe('["1.1","2.4"]');
    expect(estado()).toBe('Marcada como estudiada.');
    boton.click();
    expect(boton.getAttribute('aria-pressed')).toBe('false');
    expect(datos.get(CLAVE)).toBe('["2.4"]');
  });

  it('con la cuota llena no se marca y lo dice', () => {
    const { boton, estado } = montar();
    lleno = true;
    boton.click();
    expect(boton.getAttribute('aria-pressed')).toBe('false');
    expect(estado()).toMatch(/No se pudo guardar/);
  });

  it('el botón de borrar del pie la desmarca a la vista', () => {
    const { boton, estado } = montar();
    boton.click();
    pie.querySelector('[data-borrar-datos]')?.click();
    expect(datos.size).toBe(0);
    expect(boton.getAttribute('aria-pressed')).toBe('false');
    expect(estado()).toBe('');
  });
});

describe('el mapa del sílabo', () => {
  const montar = () => {
    const raiz = trozo(ABIERTO, '<section class="mapa"', '</section>');
    isla.montarMapa(raiz as unknown as HTMLElement);
    const paradas = raiz.querySelectorAll('[data-parada]');
    return {
      paradas,
      avance: (): string[] => paradas.map((p) => p.getAttribute('data-avance') ?? ''),
      resumen: () => pieza(raiz, '[data-mapa-resumen]').textContent,
    };
  };
  const avisar = (tipo: string, propiedades: object): void => {
    ventana.dispatchEvent(Object.assign(new Event(tipo), propiedades));
  };

  it('dice en cada parada si está estudiada o por estudiar, y cuántas faltan', () => {
    datos.set(CLAVE, '["0","1.1"]');
    const { paradas, avance, resumen } = montar();
    expect(paradas.length).toBeGreaterThan(5);
    expect(avance().slice(0, 3)).toEqual(['estudiada', 'estudiada', 'pendiente']);
    const texto = (i: number): string => paradas[i]?.textContent.replace(/\s+/g, ' ') ?? '';
    expect(texto(1)).toContain('Publicada · ✓ Estudiada');
    expect(texto(2)).toContain('Publicada · Por estudiar');
    expect(resumen()).toBe(
      `Llevas 2 de ${String(paradas.length)} unidades estudiadas. Te faltan ${String(paradas.length - 2)}; la primera es 1.2 Recursividad.`,
    );
  });

  it('un dato corrupto vale por ninguna estudiada', () => {
    datos.set(CLAVE, '["1.1","<img src=x>"]');
    const { avance, resumen } = montar();
    expect(new Set(avance())).toEqual(new Set(['pendiente']));
    expect(resumen()).toMatch(/^Todavía no marcas ninguna unidad/);
  });

  it('se pone al día con otra pestaña, al volver atrás y al borrar los datos', () => {
    const { avance } = montar();
    datos.set(CLAVE, '["0"]');
    avisar('storage', { key: 'otra', storageArea: almacen });
    avisar('storage', { key: CLAVE, storageArea: {} });
    avisar('pageshow', { persisted: false });
    expect(avance()[0]).toBe('pendiente');
    avisar('storage', { key: CLAVE, storageArea: almacen });
    expect(avance()[0]).toBe('estudiada');
    datos.set(CLAVE, '["0","1.1"]');
    avisar('pageshow', { persisted: true });
    expect(avance()[1]).toBe('estudiada');
    datos.clear();
    avisar('storage', { key: null, storageArea: almacen });
    expect(new Set(avance())).toEqual(new Set(['pendiente']));
    datos.set(CLAVE, '["0"]');
    avisar('pageshow', { persisted: true });
    expect(avance()[0]).toBe('estudiada');
    pie.querySelector('[data-borrar-datos]')?.click();
    expect(new Set(avance())).toEqual(new Set(['pendiente']));
  });

  it('en una materia sin unidades publicadas no hace nada', () => {
    const vacio = leerElemento(
      '<section data-mapa-materia="estructura-de-datos"><ol></ol></section>',
    );
    expect(() => {
      isla.montarMapa(vacio as unknown as HTMLElement);
    }).not.toThrow();
  });
});

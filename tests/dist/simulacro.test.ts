// La isla del simulacro montada sobre el HTML publicado, sin navegador (DOM mínimo): qué
// avisa, cómo corrige cada tipo, qué guarda (nunca lo escrito), el reloj y qué pasa al
// borrar los datos con el botón real del pie.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { separarFormas } from '../../src/lib/huecos-vivos.ts';
import { Elemento, leerElemento } from '../fixtures/dom-minimo.ts';

const leer = (parcial: number): string =>
  readFileSync(
    join(
      process.cwd(),
      `dist/materias/estructura-de-datos/repaso/simulacro-${String(parcial)}/index.html`,
    ),
    'utf8',
  );

/** El elemento que empieza en `inicio`, con todo lo suyo (cuenta aperturas y cierres). */
function trozo(html: string, inicio: string, etiqueta: string): Elemento {
  const desde = html.indexOf(inicio);
  expect(desde, inicio).toBeGreaterThan(0);
  let nivel = 0;
  for (const m of html.slice(desde).matchAll(new RegExp(`<(/?)${etiqueta}[\\s>]`, 'g'))) {
    nivel += m[1] === '/' ? -1 : 1;
    if (nivel === 0) {
      return leerElemento(html.slice(desde, desde + m.index + etiqueta.length + 3));
    }
  }
  throw new Error(`Sin cierre: ${inicio}`);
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

const pie = trozo(leer(1), '<footer class="pie"', 'footer');
let confirmado = '';
let ventana: EventTarget;
let montarSimulacro: (raiz: HTMLElement) => void;

beforeAll(async () => {
  const documento = Object.assign(new EventTarget(), {
    documentElement: { dataset: {} },
    querySelectorAll: (selector: string) => pie.querySelectorAll(selector),
  });
  Object.defineProperty(documento, 'activeElement', { get: () => Elemento.enfocado ?? null });
  ventana = Object.assign(new EventTarget(), {
    localStorage: almacen,
    confirm: (texto: string) => {
      confirmado = texto;
      return true;
    },
    matchMedia: () => ({ matches: false, addEventListener: () => undefined }),
    setInterval: (f: () => void, ms: number) => setInterval(f, ms),
    clearInterval: (id: ReturnType<typeof setInterval> | undefined) => {
      clearInterval(id);
    },
  });
  Object.assign(ventana, { top: ventana, self: ventana });
  vi.stubGlobal('document', documento);
  vi.stubGlobal('window', ventana);
  vi.stubGlobal('localStorage', almacen);
  await import('../../src/islands/preferencias.ts');
  ({ montarSimulacro } = await import('../../src/islands/simulacro.ts'));
});

describe.each([1, 2, 3])('la isla del simulacro %i', (parcial) => {
  const CLAVE = `cuaderno:v1:simulacro:estructura-de-datos:${String(parcial)}`;
  const html = leer(parcial);
  let raiz: Elemento;
  const pieza = (selector: string, en: Elemento = raiz): Elemento => {
    const el = en.querySelector(selector);
    if (el === null) throw new Error(`Falta ${selector}`);
    return el;
  };
  const texto = (selector: string): string =>
    pieza(selector).textContent.replace(/\s+/g, ' ').trim();
  const items = (): Elemento[] => raiz.querySelectorAll('[data-item]');
  const ids = (): string[] => items().map((i) => i.dataset['item'] ?? '');
  const corregir = (): void => {
    pieza('[data-corregir]').click();
  };
  const corregirIgual = (): void => {
    expect(pieza('[data-corregir-igual]').hidden).toBe(false);
    pieza('[data-corregir-igual]').click();
  };
  const escrito = (): string[] =>
    raiz
      .querySelectorAll('[data-campo]')
      .map((campo, i) => (campo.value === '' ? String(i) : campo.value));

  /** Responde una pregunta, bien o mal. */
  const responder = (item: Elemento, bien: boolean): void => {
    if (item.dataset['tipo'] === 'teoria') {
      const correcta = Number(item.dataset['correcta']);
      const radios = item.querySelectorAll('input');
      const radio = radios[bien ? correcta : (correcta + 1) % 4];
      if (radio === undefined) throw new Error('Falta la opción');
      radio.checked = true;
    } else if (item.dataset['tipo'] === 'traza') {
      pieza('[data-campo]', item).value = bien ? (item.dataset['esperada'] ?? '') : '99';
    } else {
      for (const campo of item.querySelectorAll('[data-campo]')) {
        campo.value = bien ? (separarFormas(campo.dataset['aceptadas'] ?? '').at(-1) ?? '') : 'zz';
      }
    }
    raiz.disparar('input');
  };
  const montar = (): void => {
    raiz = trozo(html, '<div class="simulacro"', 'div');
    montarSimulacro(raiz as unknown as HTMLElement);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    datos.clear();
    lleno = false;
    Elemento.enfocado = undefined;
    montar();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('se activa sin guardar nada ni decir un intento que no hay', () => {
    expect(items()).toHaveLength(16);
    expect(pieza('[data-corregir]').hasAttribute('aria-disabled')).toBe(false);
    expect(pieza('[data-reloj-accion]').hasAttribute('aria-disabled')).toBe(false);
    expect(texto('[data-intento]')).toBe('');
    expect(datos.size).toBe(0);
  });

  it('en blanco no corrige ni guarda, por más que se pulse', () => {
    corregir();
    corregir();
    expect(texto('[data-aviso]')).toBe('Todavía no has respondido nada.');
    expect(raiz.hasAttribute('data-corregido')).toBe(false);
    expect(datos.size).toBe(0);
  });

  it('todo bien: 16 de 16, campos bloqueados y solo identificadores guardados', () => {
    for (const i of items()) responder(i, true);
    corregir();
    expect(texto('[data-panel-titulo]')).toBe('Resultado: 16 de 16');
    expect(Elemento.enfocado).toBe(pieza('[data-panel-titulo]'));
    expect(pieza('[data-panel]').hidden).toBe(false);
    expect(pieza('[data-corregir]').hidden).toBe(true);
    expect(texto('[data-intento]')).toBe('Tu último intento: 16 de 16. No fallaste ninguna.');
    expect([...datos]).toEqual([[CLAVE, JSON.stringify({ bien: ids(), mal: [] })]]);
    for (const i of items()) {
      expect(pieza('[data-resultado]', i).textContent).toMatch(/^✓ /);
      expect(pieza('[data-respuesta]', i).hasAttribute('open')).toBe(false);
      for (const c of i.querySelectorAll('input')) expect(c.readOnly || c.disabled).toBe(true);
    }
    const cuentas = raiz.querySelectorAll('[data-cuenta]');
    // Una por unidad: el 3.er parcial tiene dos.
    expect(cuentas).toHaveLength(parcial === 3 ? 2 : 5);
    for (const c of cuentas) {
      const total = c.dataset['total'] ?? '';
      expect(pieza('[data-cuenta-texto]', c).textContent).toBe(`: ${total} de ${total} bien`);
    }
  });

  it('todo mal: abre cada respuesta y nada de lo escrito queda guardado', () => {
    for (const i of items()) responder(i, false);
    corregir();
    expect(texto('[data-panel-titulo]')).toBe('Resultado: 0 de 16');
    expect(datos.get(CLAVE)).toBe(JSON.stringify({ bien: [], mal: ids() }));
    for (const lo of escrito()) expect(datos.get(CLAVE)).not.toContain(`"${lo}"`);
    for (const i of items()) {
      expect(pieza('[data-resultado]', i).textContent).toMatch(/^✗ /);
      expect(pieza('[data-respuesta]', i).hasAttribute('open')).toBe(true);
    }
  });

  it('con preguntas sin responder avisa cuáles; una doble pulsación no corrige, «Corregir igual» sí', () => {
    const [primera, segunda] = items();
    if (primera === undefined || segunda === undefined) throw new Error('Faltan preguntas');
    expect(pieza('[data-corregir-igual]').hidden).toBe(true);
    responder(primera, true);
    corregir();
    corregir();
    expect(texto('[data-aviso]')).toMatch(/^Te faltan la 2, la 3, .* y la 16\. Si corriges ya/);
    expect(raiz.hasAttribute('data-corregido')).toBe(false);
    expect(datos.size).toBe(0);
    // Al seguir respondiendo, el aviso se vuelve a hacer.
    responder(segunda, true);
    expect(texto('[data-aviso]')).toBe('');
    expect(pieza('[data-corregir-igual]').hidden).toBe(true);
    corregir();
    expect(datos.size).toBe(0);
    corregirIgual();
    expect(pieza('[data-corregir-igual]').hidden).toBe(true);
    expect(texto('[data-panel-titulo]')).toBe('Resultado: 2 de 16');
    expect(pieza('[data-resultado]', items()[15]).textContent).toBe('✗ Sin responder.');
  });

  it('un código a medias falla y dice cuántos huecos están bien', () => {
    for (const i of items()) responder(i, true);
    const ultimo = items()[15];
    const campo = ultimo?.querySelector('[data-campo]');
    if (ultimo === undefined || campo == null) throw new Error('Falta el código');
    campo.value = '';
    corregir();
    expect(texto('[data-aviso]')).toMatch(/^Te falta la 16\./);
    corregirIgual();
    const n = ultimo.querySelectorAll('[data-campo]').length;
    expect(pieza('[data-resultado]', ultimo).textContent).toBe(
      `✗ ${String(n - 1)} de ${String(n)} huecos bien.`,
    );
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    expect(pieza('[data-marca]', ultimo).textContent).toBe('✗');
  });

  it('un error típico de una traza se explica', () => {
    const t = items()[10];
    const tipico = t?.querySelector('[data-fichas]');
    if (t === undefined || tipico == null) throw new Error('Falta el error típico');
    pieza('[data-campo]', t).value = tipico.dataset['fichas'] ?? '';
    corregir();
    corregirIgual();
    expect(pieza('[data-resultado]', t).textContent).toBe(
      `✗ No es eso. ${tipico.textContent.trim()}`,
    );
  });

  // Solo el 3.er parcial tiene una traza con INF.
  if (parcial === 3) {
    it('la tabla del cambio acepta INF, inf e infinito como la misma respuesta', () => {
      const t = items()[10];
      if (t === undefined) throw new Error('Falta la primera traza');
      expect(t.dataset['esperada']).toBe('0 1 2 1 1 2 2 3 INF');
      for (const [inf, bien] of [
        ['INF', true],
        ['inf', true],
        ['infinito', true],
        ['Infinito', true],
        ['100000', false],
      ] as const) {
        montar();
        for (const i of items()) responder(i, true);
        const item = items()[10];
        if (item === undefined) throw new Error('Falta la primera traza');
        pieza('[data-campo]', item).value = `0 1 2 1 1 2 2 3 ${inf}`;
        corregir();
        expect(texto('[data-panel-titulo]'), inf).toContain(bien ? '16 de 16' : '15 de 16');
        if (!bien) {
          expect(pieza('[data-resultado]', item).textContent).toContain('Aquí se escribe INF');
        }
      }
    });
  }

  it('«Empezar otra vez» limpia todo y conserva el último intento', () => {
    for (const i of items()) responder(i, false);
    corregir();
    pieza('[data-otra-vez]').click();
    expect(raiz.hasAttribute('data-corregido')).toBe(false);
    expect(pieza('[data-panel]').hidden).toBe(true);
    expect(pieza('[data-corregir]').hidden).toBe(false);
    expect(Elemento.enfocado).toBe(items()[0]);
    for (const i of items()) {
      expect(pieza('[data-resultado]', i).textContent).toBe('');
      expect(pieza('[data-respuesta]', i).hasAttribute('open')).toBe(false);
      for (const c of i.querySelectorAll('input')) {
        expect([c.checked, c.disabled, c.readOnly]).toEqual([false, false, false]);
        expect(c.hasAttribute('aria-invalid')).toBe(false);
        if (c.hasAttribute('data-campo')) expect(c.value).toBe('');
      }
      for (const o of i.querySelectorAll('[data-opcion]')) {
        expect(o.hasAttribute('data-estado')).toBe(false);
      }
    }
    expect(texto('[data-intento]')).toMatch(/^Tu último intento: 0 de 16\./);
    corregir();
    expect(texto('[data-aviso]')).toBe('Todavía no has respondido nada.');
  });

  it('al volver a la página dice el último intento; uno corrupto o de otras preguntas, no', () => {
    const [una = '', ...resto] = ids();
    datos.set(CLAVE, JSON.stringify({ bien: resto, mal: [una] }));
    montar();
    expect(texto('[data-intento]')).toBe('Tu último intento: 15 de 16. Fallaste la 1.');
    for (const malo of ['{', JSON.stringify({ bien: [una], mal: [] }), '{"bien":"<b>"}']) {
      datos.set(CLAVE, malo);
      montar();
      expect(texto('[data-intento]'), malo).toBe('');
    }
  });

  it('si no se puede guardar, lo dice, corrige igual y no muestra el intento anterior', () => {
    datos.set(CLAVE, JSON.stringify({ bien: [], mal: ids() }));
    montar();
    expect(texto('[data-intento]')).toMatch(/0 de 16/);
    lleno = true;
    for (const i of items()) responder(i, true);
    corregir();
    expect(texto('[data-panel-titulo]')).toBe('Resultado: 16 de 16');
    expect(texto('[data-panel-guardado]')).toMatch(/^No se pudo guardar/);
    expect(texto('[data-intento]')).toBe('');
  });

  it('el botón del pie lo nombra y lo borra, y la página deja de mostrarlo', () => {
    for (const i of items()) responder(i, true);
    corregir();
    const borrar = pie.querySelectorAll('button').find((b) => b.textContent.includes('Borrar'));
    borrar?.click();
    expect(confirmado).toMatch(/simulacros/);
    expect(datos.size).toBe(0);
    expect(texto('[data-intento]')).toBe('');
    expect(texto('[data-panel-guardado]')).toBe('');
  });

  it('el reloj inicia, pausa, sigue, avisa y acaba sin cerrar nada', () => {
    const accion = pieza('[data-reloj-accion]');
    const reloj = pieza('[data-reloj]');
    pieza('[data-reloj-minutos]').value = '45';
    accion.click();
    expect([accion.textContent, texto('[data-reloj-tiempo]')]).toEqual(['Pausar', '45:00']);
    expect(reloj.hasAttribute('data-en-marcha')).toBe(true);
    vi.advanceTimersByTime(60_000);
    expect(texto('[data-reloj-tiempo]')).toBe('44:00');
    accion.click();
    vi.advanceTimersByTime(600_000);
    expect([accion.textContent, texto('[data-reloj-tiempo]')]).toEqual(['Seguir', '44:00']);
    expect(reloj.hasAttribute('data-en-marcha')).toBe(false);
    accion.click();
    vi.advanceTimersByTime(34 * 60_000);
    expect(texto('[data-reloj-aviso]')).toBe('Quedan 10 minutos.');
    accion.focus();
    vi.advanceTimersByTime(10 * 60_000);
    expect(texto('[data-reloj-tiempo]')).toBe('0:00');
    expect(texto('[data-reloj-aviso]')).toMatch(/^Se acabó el tiempo/);
    expect(accion.hidden).toBe(true);
    expect(Elemento.enfocado).toBe(pieza('[data-reloj-quitar]'));
    expect(raiz.hasAttribute('data-corregido')).toBe(false);
    pieza('[data-reloj-quitar]').click();
    expect([accion.hidden, accion.textContent]).toEqual([false, 'Iniciar']);
    expect(Elemento.enfocado).toBe(accion);
    expect(datos.size).toBe(0);
  });

  it('al corregir, el reloj queda parado y sin botones; al empezar otra vez, como al principio', () => {
    const accion = pieza('[data-reloj-accion]');
    pieza('[data-reloj-minutos]').value = 'no es un número';
    accion.click();
    vi.advanceTimersByTime(5000);
    for (const i of items()) responder(i, true);
    corregir();
    vi.advanceTimersByTime(60_000);
    expect(texto('[data-reloj-tiempo]')).toBe('59:55');
    expect(pieza('[data-reloj]').hasAttribute('data-en-marcha')).toBe(false);
    expect([accion.hidden, pieza('[data-reloj-quitar]').hidden]).toEqual([true, true]);
    pieza('[data-otra-vez]').click();
    expect([accion.hidden, accion.textContent]).toEqual([false, 'Iniciar']);
    expect(pieza('[data-reloj-tiempo]').hidden).toBe(true);
    expect(pieza('[data-reloj-duracion]').hidden).toBe(false);
  });

  it('corregir con el tiempo acabado, o sin haber puesto el reloj', () => {
    pieza('[data-reloj-minutos]').value = '45';
    pieza('[data-reloj-accion]').click();
    vi.advanceTimersByTime(45 * 60_000);
    for (const i of items()) responder(i, true);
    corregir();
    expect(texto('[data-panel-titulo]')).toBe('Resultado: 16 de 16');
    expect(texto('[data-reloj-tiempo]')).toBe('0:00');
    pieza('[data-otra-vez]').click();
    for (const i of items()) responder(i, true);
    corregir();
    expect(pieza('[data-reloj]').hidden).toBe(true);
    pieza('[data-otra-vez]').click();
    expect(pieza('[data-reloj]').hidden).toBe(false);
  });

  it('se pone al día si cambia en otra pestaña o al volver atrás; otra clave no la toca', () => {
    const avisar = (tipo: string, campos: object): void => {
      ventana.dispatchEvent(Object.assign(new Event(tipo), campos));
    };
    for (const i of items()) responder(i, true);
    corregir();
    const guardado = datos.get(CLAVE) ?? '';
    datos.clear();
    avisar('storage', { storageArea: almacen, key: 'cuaderno:v1:modo' });
    avisar('storage', { storageArea: {}, key: CLAVE });
    avisar('pageshow', { persisted: false });
    expect(texto('[data-intento]')).toMatch(/16 de 16/);
    avisar('storage', { storageArea: almacen, key: CLAVE });
    expect(texto('[data-intento]')).toBe('');
    expect(texto('[data-panel-guardado]')).toBe('');
    datos.set(CLAVE, guardado);
    avisar('pageshow', { persisted: true });
    expect(texto('[data-intento]')).toMatch(/16 de 16/);
  });
});

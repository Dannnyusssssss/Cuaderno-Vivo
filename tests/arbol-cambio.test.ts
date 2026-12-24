// Árbol de llamadas del cambio de monedas (DESIGN.md §5; 3.1): el borde de sus dos
// selectores, lo elegido frente a lo aplicado, el bloque que pinta el build y la
// isla montada sobre ese mismo HTML (tests/fixtures/dom-controles.ts).

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import ArbolCambio from '../src/components/ArbolCambio.astro';
import {
  CONJUNTOS_CAMBIO,
  FORMAS_CAMBIO,
  TOPE_LLAMADAS_CAMBIO,
  arbolDeCambio,
  type FormaCambio,
} from '../src/engines/arbol-cambio.ts';
import { tablaDeCambio } from '../src/engines/cambio-monedas.ts';
import { BLOQUES_DIFERIDOS } from '../src/lib/bloques-diferidos.ts';
import { crearEleccionCambio, selectoresDeCambio } from '../src/lib/eleccion-cambio.ts';
import { validarConjuntoMonedas, validarMontoCambio } from '../src/lib/validation.ts';
import { Elemento, Entrada, Selector, crearElemento, leerHtml } from './fixtures/dom-controles.ts';

const FORMAS = Object.keys(FORMAS_CAMBIO) as FormaCambio[];
const [C134, C125] = CONJUNTOS_CAMBIO;

/** Lo que alguien podría poner en un <option> o un data-* con las herramientas del navegador. */
const HOSTILES: unknown[] = [
  '',
  ' ',
  '0',
  '-1',
  '06',
  ' 6',
  '6 ',
  '6\n',
  '6.0',
  '1e0',
  '0x6',
  '６',
  '٦',
  '10',
  '99',
  '1,3,4',
  '1-3-4 ',
  '1-3-4\u200B',
  '1-5-10',
  'NaN',
  'Infinity',
  '__proto__',
  'constructor',
  'toString',
  '<img src=x onerror=alert(1)>',
  '9'.repeat(100_000),
  0,
  6,
  -1,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  null,
  undefined,
  true,
  ['6'],
  ['1-3-4'],
  { id: '1-3-4' },
  { toString: () => '6' },
];

describe('el borde: validarConjuntoMonedas y validarMontoCambio', () => {
  it('solo los textos exactos de la lista', () => {
    expect(validarConjuntoMonedas('1-3-4', CONJUNTOS_CAMBIO)).toEqual({ ok: true, valor: C134 });
    expect(validarConjuntoMonedas('1-2-5', CONJUNTOS_CAMBIO)).toEqual({ ok: true, valor: C125 });
    for (let m = 1; m <= 6; m++) {
      expect(validarMontoCambio(String(m), 6)).toEqual({ ok: true, valor: m });
    }
  });

  it.each(HOSTILES)('rechaza %o en los dos', (x) => {
    expect(validarConjuntoMonedas(x, CONJUNTOS_CAMBIO)).toEqual({
      ok: false,
      error: 'Elige las monedas de la lista: 1, 3, 4 · 1, 2, 5.',
    });
    expect(validarMontoCambio(x, 6)).toEqual({ ok: false, error: 'Elige un monto de 1 a 6.' });
  });

  it('el tope del monto es exacto, y uno sin sentido no admite nada', () => {
    expect(validarMontoCambio('6', 5).ok).toBe(false);
    expect(validarMontoCambio('5', 5).ok).toBe(true);
    for (const tope of [0, -1, Number.NaN]) expect(validarMontoCambio('1', tope).ok).toBe(false);
  });

  it('los 33 árboles que se pueden pedir caben en 25 llamadas y 7 columnas', () => {
    const arboles = CONJUNTOS_CAMBIO.flatMap((c) =>
      Array.from({ length: c.montoMax }, (_, i) => i + 1).flatMap((m) =>
        FORMAS.map((f) => arbolDeCambio(f, c.id, m)),
      ),
    );
    expect(arboles).toHaveLength(33);
    for (const a of arboles) {
      expect(a.nodos.length).toBeLessThanOrEqual(TOPE_LLAMADAS_CAMBIO);
      expect(a.profundidad + 1).toBeLessThanOrEqual(7);
    }
  });
});

describe('crearEleccionCambio', () => {
  const nueva = (forma: unknown = 'todas', monedas: unknown = '1-3-4', monto: unknown = '6') => {
    const e = crearEleccionCambio(forma, monedas, monto);
    if (e === undefined) throw new Error('no creó la elección');
    return e;
  };

  it('de 1, 3, 4 con monto 6 a 1, 2, 5: ofrece 1 a 5, marca 5 y no toca el árbol', () => {
    const e = nueva();
    const antes = e.arbol();
    expect(e.alCambiarMonedas('1-2-5', '6')).toEqual({
      conjunto: '1-2-5',
      montos: [1, 2, 3, 4, 5],
      monto: 5,
      tope: '(de 1 a 5)',
    });
    expect(e.arbol()).toBe(antes);
    expect(e.aplicados()).toEqual(selectoresDeCambio(C134, 6));
  });

  it('un monto que cabe se conserva, y a la vuelta ofrece otra vez hasta 6', () => {
    const e = nueva();
    expect(e.alCambiarMonedas('1-2-5', '3')?.monto).toBe(3);
    const vuelta = e.alCambiarMonedas('1-3-4', '3');
    expect([vuelta?.montos.length, vuelta?.monto, vuelta?.tope]).toEqual([6, 3, '(de 1 a 6)']);
  });

  it('cambiar de forma conserva lo aplicado', () => {
    const e = nueva();
    e.alCambiarMonedas('1-2-5', '2');
    expect(e.cambiarForma('poda')).toBe(true);
    const a = e.arbol();
    expect([a.forma, a.conjunto.id, a.monto]).toEqual(['poda', '1-3-4', 6]);
    expect(e.cambiarForma('poda')).toBe(false);
    expect(e.arbol()).toBe(a);
  });

  it('«Usar» aplica lo validado con la forma actual', () => {
    const e = nueva('tabla');
    const r = e.validar('1-2-5', '4').resultado;
    if (!r.ok) throw new Error(r.error);
    e.usar(r.valor);
    expect([e.arbol().forma, e.arbol().conjunto.id, e.arbol().monto]).toEqual([
      'tabla',
      '1-2-5',
      4,
    ]);
    expect(e.aplicados()).toEqual(selectoresDeCambio(C125, 4));
  });

  it('dice qué campo falla: 6 no va con 1, 2, 5', () => {
    const e = nueva();
    expect(e.validar('1-2-5', '6')).toEqual({
      resultado: { ok: false, error: 'Elige un monto de 1 a 5.' },
      campo: 'monto',
    });
    expect(e.validar('1-5-10', '6').campo).toBe('monedas');
  });

  it.each(HOSTILES)('con %o no cambia nada ni se crea', (x) => {
    const e = nueva();
    const antes = e.arbol();
    expect(e.alCambiarMonedas(x, '6')).toBeUndefined();
    expect(e.alCambiarMonedas('1-2-5', x)?.monto).toBe(5);
    expect(e.cambiarForma(x)).toBe(false);
    expect(e.validar(x, '6').resultado.ok).toBe(false);
    expect(e.validar('1-3-4', x).resultado.ok).toBe(false);
    expect(e.arbol()).toBe(antes);
    expect(crearEleccionCambio(x, '1-3-4', '6')).toBeUndefined();
    expect(crearEleccionCambio('todas', x, '6')).toBeUndefined();
    expect(crearEleccionCambio('todas', '1-3-4', x)).toBeUndefined();
  });

  it('si el motor falla al usar, lo aplicado queda como estaba', () => {
    const e = nueva();
    const antes = e.arbol();
    expect(() => {
      e.usar({ conjunto: C125, monto: 6 });
    }).toThrow();
    expect(e.arbol()).toBe(antes);
    expect(e.aplicados()).toEqual(selectoresDeCambio(C134, 6));
  });
});

const pintar = async (props: Record<string, unknown>): Promise<string> => {
  const contenedor = await AstroContainer.create();
  return contenedor.renderToString(ArbolCambio, { props });
};
const buscar = (e: Elemento, selector: string): Elemento => {
  const x = e.querySelector(selector);
  if (x === null) throw new Error(`Falta ${selector}`);
  return x;
};
const selector = (e: Elemento, s: string): Selector => {
  const x = buscar(e, s);
  if (!(x instanceof Selector)) throw new Error(`${s} no es un <select>`);
  return x;
};
const visibles = (cara: Elemento) =>
  cara
    .querySelectorAll('li[data-leyenda]')
    .filter((li) => !li.hidden)
    .map((li) => li.dataset['leyenda']);
const LEYENDA: Readonly<Record<FormaCambio, readonly string[]>> = {
  todas: ['todas tabla', 'todas'],
  tabla: ['todas tabla', 'tabla'],
  poda: ['poda', 'poda', 'poda', 'poda'],
};

describe('ArbolCambio en el build', () => {
  it.each(FORMAS)(
    '%s: viva en el paso 0 e inactiva; estática terminada, con su tabla',
    async (f) => {
      const html = await pintar({ titulo: 'c(6)', forma: f, monedas: '1-3-4', monto: 6 });
      expect(etiquetas(html).filter((e) => e.atributos.has('style'))).toEqual([]);
      const seccion = buscar(leerHtml(html), 'section[data-arbol-cambio]');
      const vivo = buscar(seccion, '[data-arbol-cara="vivo"]');
      const estatico = buscar(seccion, '[data-arbol-cara="estatico"]');
      const arbol = arbolDeCambio(f, '1-3-4', 6);

      const controles = ['button', 'select'].flatMap((n) => vivo.querySelectorAll(`${n}[class]`));
      expect(controles).toHaveLength(9);
      for (const c of controles) {
        expect([c.getAttribute('aria-disabled'), c.getAttribute('tabindex')]).toEqual([
          'true',
          '-1',
        ]);
      }
      // «Cómo buscar»: un grupo con nombre y una sola pastilla pulsada, la de la forma.
      const grupo = vivo.querySelectorAll('div[role="group"]')[0];
      expect(grupo?.getAttribute('aria-label')).toBe('Cómo buscar');
      const pastillas = grupo?.querySelectorAll('button[data-cambio-forma]') ?? [];
      expect(pastillas.map((p) => [p.textContent.trim(), p.getAttribute('aria-pressed')])).toEqual(
        FORMAS.map((x) => [FORMAS_CAMBIO[x], String(x === f)]),
      );
      // El mensaje se anuncia solo en la viva.
      expect(buscar(vivo, '[data-rec-mensaje]').getAttribute('aria-live')).toBe('polite');
      expect(buscar(estatico, '[data-rec-mensaje]').getAttribute('aria-live')).toBeNull();

      expect(vivo.querySelectorAll('rect[class="arbol__hueco"]')).toHaveLength(
        arbol.nodos.length * 2,
      );
      expect(vivo.querySelectorAll('g[data-nodo]')).toHaveLength(0);
      expect(estatico.querySelectorAll('g[data-nodo]')).toHaveLength(arbol.nodos.length * 2);
      expect(estatico.querySelectorAll('button[type]')).toEqual([]);
      expect(estatico.querySelectorAll('select[class]')).toEqual([]);
      const tabla = buscar(estatico, 'table[class="cambio__tabla"]');
      expect(tabla.textContent.replace(/\s+/g, ' ')).toContain('La tabla de c(0) a c(6)');
      const filas = tabla.elementos.at(-1)?.elementos ?? [];
      expect(
        filas.map((r) =>
          r.elementos.filter((c) => c.nombre === 'td').map((c) => Number(c.textContent)),
        ),
      ).toEqual([[0, 1, 2, 3, 4, 5, 6], tablaDeCambio([1, 3, 4], 6)]);
      expect(filas.map((r) => r.elementos[0]?.getAttribute('scope'))).toEqual(['row', 'row']);
      expect([visibles(vivo), visibles(estatico)]).toEqual([LEYENDA[f], LEYENDA[f]]);
    },
  );

  it('por defecto abre con 1, 3, 4 y el mayor monto; con 1, 2, 5, hasta 5', async () => {
    const datos = async (props: Record<string, unknown>) => {
      const s = buscar(
        leerHtml(await pintar({ titulo: 'x', forma: 'tabla', ...props })),
        'section[data-arbol-cambio]',
      );
      return [
        s.dataset['monedas'],
        s.dataset['monto'],
        buscar(s, '[data-cambio-tope]').textContent.trim(),
        s.querySelectorAll('select[data-cambio-monto]')[0]?.elementos.length,
      ];
    };
    expect(await datos({})).toEqual(['1-3-4', '6', '(de 1 a 6)', 6]);
    expect(await datos({ monedas: '1-2-5' })).toEqual(['1-2-5', '5', '(de 1 a 5)', 5]);
  });

  it.each([
    { titulo: 'x' },
    { titulo: 'x', forma: 'voraz' },
    { titulo: 'x', forma: '__proto__' },
    { titulo: 'x', forma: 'todas', monedas: '1-5-10' },
    { titulo: 'x', forma: 'todas', monedas: [1, 3, 4] },
    { titulo: 'x', forma: 'todas', monedas: null },
    { titulo: 'x', forma: 'todas', monto: null },
    { titulo: 'x', forma: 'todas', monto: 7 },
    { titulo: 'x', forma: 'todas', monto: 0 },
    { titulo: 'x', forma: 'todas', monto: '6' },
    { titulo: 'x', forma: 'todas', monedas: '1-2-5', monto: 6 },
    { titulo: 'x', forma: 'todas', otra: 1 },
    { titulo: '', forma: 'todas' },
    { titulo: '¡¡¡!!!', forma: 'todas' },
    { titulo: 'x', forma: 'todas', esencial: 'si' },
  ])('rechaza props fuera de la lista blanca o del tope (%o)', async (props) => {
    await expect(pintar(props)).rejects.toThrow(/ArbolCambio|Cambio de monedas/);
  });

  it('va entre los bloques diferidos, así que la isla de modos lo libera tras pintar', async () => {
    const s = buscar(
      leerHtml(await pintar({ titulo: 'x', forma: 'todas' })),
      'section[data-arbol-cambio]',
    );
    const clases = (s.getAttribute('class') ?? '').split(' ');
    expect(BLOQUES_DIFERIDOS.filter((b) => clases.includes(b))).toEqual(['arbol']);
  });
});

describe('la isla, sobre el HTML del build', () => {
  const documento = {
    hidden: false,
    addEventListener: () => undefined,
    createElement: crearElemento,
    createElementNS: (_ns: string, n: string) => crearElemento(n),
  };
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('document', documento);
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('HTMLInputElement', Entrada);
    vi.stubGlobal('HTMLSelectElement', Selector);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const preparar = async (props: Record<string, unknown> = {}) =>
    buscar(
      leerHtml(await pintar({ titulo: 'c(6)', forma: 'todas', ...props })),
      'section[data-arbol-cambio]',
    );
  const montar = async (raiz: Elemento) => {
    const { montarArbolCambio } = await import('../src/islands/arbol-cambio.ts');
    montarArbolCambio(raiz as unknown as HTMLElement);
  };
  const piezas = (raiz: Elemento) => {
    const vivo = buscar(raiz, '[data-arbol-cara="vivo"]');
    const boton = (a: string) => buscar(vivo, `[data-rec-accion="${a}"]`);
    const texto = (s: string) => buscar(vivo, s).textContent.trim();
    return {
      vivo,
      monedas: selector(vivo, 'select[data-cambio-monedas]'),
      monto: selector(vivo, 'select[data-cambio-monto]'),
      forma: (f: string) => buscar(vivo, `button[data-cambio-forma="${f}"]`),
      boton,
      usar: () => buscar(vivo, 'form[data-rec-datos]').lanzar('submit'),
      cuenta: () => texto('[data-rec-cuenta]'),
      error: () => texto('[data-rec-error]'),
      tope: () => texto('[data-cambio-tope]'),
      etiqueta: () =>
        buscar(vivo, 'svg[data-arbol-svg="vertical"]').getAttribute('aria-label') ?? '',
      nodos: () => vivo.querySelectorAll('g[data-nodo]').length / 2,
    };
  };
  const montado = async (props: Record<string, unknown> = {}) => {
    const raiz = await preparar(props);
    await montar(raiz);
    return { raiz, ...piezas(raiz) };
  };
  const elegir = (s: Selector, valor: string) => {
    s.value = valor;
    s.lanzar('change');
  };

  it('al montar, activa los controles y pinta lo mismo que el build en el paso 0', async () => {
    const antes = piezas(await preparar());
    const p = await montado();
    expect(p.raiz.dataset['montado']).toBe('');
    expect(p.cuenta()).toBe(antes.cuenta());
    expect(p.etiqueta()).toBe(antes.etiqueta());
    expect(p.vivo.querySelectorAll('[aria-disabled]').map((b) => b.dataset['recAccion'])).toEqual([
      'anterior',
    ]);
    expect(p.vivo.querySelectorAll('[tabindex]')).toEqual([]);
  });

  it('el último paso de la isla dibuja lo mismo que la cara estática del build', async () => {
    for (const forma of FORMAS) {
      const p = await montado({ forma });
      const estatico = buscar(p.raiz, '[data-arbol-cara="estatico"]');
      while (p.boton('siguiente').getAttribute('aria-disabled') !== 'true') {
        p.boton('siguiente').lanzar('click');
      }
      const plano = (e: Elemento): unknown => [
        e.nombre,
        [...e.atributos].map(([k, v]) => `${k}=${v}`).sort(),
        e.elementos.length === 0 ? e.textContent.trim() : e.elementos.map(plano),
      ];
      for (const o of ['vertical', 'lateral']) {
        const s = `svg[data-arbol-svg="${o}"]`;
        expect(plano(buscar(p.vivo, s)), `${forma} ${o}`).toEqual(plano(buscar(estatico, s)));
      }
      expect(p.cuenta()).toBe(buscar(estatico, '[data-rec-cuenta]').textContent.trim());
    }
  });

  it('cambiar «Monedas» rehace «Monto» al instante, sin tocar ese selector ni el árbol', async () => {
    const p = await montado();
    const etiqueta = p.etiqueta();
    const opciones = p.monedas.options;
    elegir(p.monedas, '1-2-5');
    expect(p.monto.options.map((o) => o.value)).toEqual(['1', '2', '3', '4', '5']);
    expect([p.monto.value, p.tope()]).toEqual(['5', '(de 1 a 5)']);
    // El foco sigue en «Monedas»: el selector y sus opciones son los mismos nodos.
    expect(p.monedas.options).toEqual(opciones);
    expect(p.monedas.options.every((o, i) => o === opciones[i])).toBe(true);
    expect(p.etiqueta()).toBe(etiqueta);
    p.usar();
    expect(p.etiqueta()).toContain('c(5) con monedas de 1, 2, 5');
    expect(p.error()).toBe('');
  });

  it('una pastilla conserva lo aplicado y devuelve los selectores a lo dibujado', async () => {
    const p = await montado();
    elegir(p.monedas, '1-2-5');
    elegir(p.monto, '2');
    p.forma('poda').lanzar('click');
    expect(p.etiqueta()).toContain('c(6) con monedas de 1, 3, 4, con poda');
    expect([p.monedas.value, p.monto.value, p.tope()]).toEqual(['1-3-4', '6', '(de 1 a 6)']);
    expect(p.monto.options).toHaveLength(6);
    expect(FORMAS.map((f) => p.forma(f).getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
    ]);
    expect(visibles(p.vivo)).toEqual(LEYENDA.poda);
    // La estática sigue siendo de la forma con que abre (es la que se imprime).
    expect(visibles(buscar(p.raiz, '[data-arbol-cara="estatico"]'))).toEqual(LEYENDA.todas);
  });

  it('la pastilla ya pulsada también re-sincroniza, sin volver a empezar', async () => {
    const p = await montado();
    p.boton('siguiente').lanzar('click');
    const cuenta = p.cuenta();
    elegir(p.monto, '2');
    p.forma('todas').lanzar('click');
    expect([p.monto.value, p.cuenta()]).toEqual(['6', cuenta]);
  });

  it('cambiar de forma o de datos para la reproducción y vuelve al paso 0', async () => {
    const p = await montado();
    p.boton('reproducir').lanzar('click');
    vi.advanceTimersByTime(2000);
    expect(p.nodos()).toBe(2);
    p.forma('tabla').lanzar('click');
    expect([p.nodos(), p.boton('reproducir').textContent]).toEqual([0, 'Reproducir']);
    vi.advanceTimersByTime(5000);
    expect(p.nodos()).toBe(0);

    p.boton('reproducir').lanzar('click');
    vi.advanceTimersByTime(2000);
    expect(p.nodos()).toBe(2);
    elegir(p.monedas, '1-2-5');
    p.usar();
    expect([p.nodos(), p.boton('reproducir').textContent]).toEqual([0, 'Reproducir']);
    vi.advanceTimersByTime(5000);
    expect(p.nodos()).toBe(0);
    expect(p.etiqueta()).toContain('c(5) con monedas de 1, 2, 5, con tabla');
  });

  it('las flechas mueven el paso, salvo dentro de un selector', async () => {
    const p = await montado();
    p.forma('todas').lanzar('keydown', { key: 'ArrowRight' });
    expect(p.nodos()).toBe(1);
    for (const s of [p.monedas, p.monto]) {
      expect(s.lanzar('keydown', { key: 'ArrowRight' }).defaultPrevented).toBe(false);
    }
    expect(p.nodos()).toBe(1);
    p.forma('todas').lanzar('keydown', { key: 'ArrowLeft' });
    expect(p.nodos()).toBe(0);
  });

  it.each(['7', '99', '__proto__', '<b>6</b>'])(
    'una opción alterada a mano (%s) se rechaza, se escribe como texto y se limpia con una pastilla',
    async (valor) => {
      const p = await montado();
      const etiqueta = p.etiqueta();
      const [o] = p.monto.options;
      if (o === undefined) throw new Error('sin opciones');
      o.value = valor;
      p.monto.value = valor;
      expect(p.usar().defaultPrevented).toBe(true);
      expect(p.error()).toBe('✗ Elige un monto de 1 a 6.');
      expect(p.monto.getAttribute('aria-invalid')).toBe('true');
      expect(p.etiqueta()).toBe(etiqueta);
      p.forma('tabla').lanzar('click');
      expect([p.error(), p.monto.getAttribute('aria-invalid')]).toEqual(['', null]);
      expect([p.monto.value, p.monto.options.length]).toEqual(['6', 6]);
    },
  );

  it('con unas monedas alteradas, el error marca ese selector', async () => {
    const p = await montado();
    const [o] = p.monedas.options;
    if (o === undefined) throw new Error('sin opciones');
    o.value = '1-5-10';
    elegir(p.monedas, '1-5-10');
    p.usar();
    expect(p.error()).toMatch(/^✗ Elige las monedas de la lista/);
    expect([p.monedas, p.monto].map((s) => s.getAttribute('aria-invalid'))).toEqual(['true', null]);
  });

  it.each([
    '[data-rec-cuenta]',
    '[data-rec-mensaje]',
    '[data-rec-pila]',
    '[data-rec-error]',
    '[data-rec-datos]',
    '[data-rec-accion="reproducir"]',
    'select[data-cambio-monedas]',
    'select[data-cambio-monto]',
    '[data-cambio-tope]',
    'svg[data-arbol-svg="lateral"]',
    'button[data-cambio-forma="poda"]',
  ])('sin %s, avisa y queda la cara estática, con los controles sin activar', async (selector) => {
    const aviso = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const raiz = await preparar();
    const vivo = buscar(raiz, '[data-arbol-cara="vivo"]');
    const quitar = buscar(vivo, selector);
    if (quitar.padre === null) throw new Error('sin padre');
    quitar.padre.hijos = quitar.padre.hijos.filter((h) => h !== quitar);
    await montar(raiz);
    expect(aviso).toHaveBeenCalledOnce();
    expect([raiz.dataset['sinIsla'], raiz.dataset['montado']]).toEqual(['', undefined]);
    for (const c of ['button', 'select'].flatMap((n) => vivo.querySelectorAll(`${n}[class]`))) {
      expect([c.getAttribute('aria-disabled'), c.getAttribute('tabindex')]).toEqual(['true', '-1']);
    }
  });

  it.each([
    ['forma', 'voraz'],
    ['monedas', '1-5-10'],
    ['monto', '99'],
  ])('con data-%s alterado (%s), también', async (clave, valor) => {
    const aviso = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const raiz = await preparar();
    raiz.dataset[clave] = valor;
    await montar(raiz);
    expect(aviso).toHaveBeenCalledOnce();
    expect([raiz.dataset['sinIsla'], raiz.dataset['montado']]).toEqual(['', undefined]);
  });

  it('su hoja: codos sin relleno, poda con puntos y rama discontinua, y nada fuera de .cambio', () => {
    const css = readFileSync('src/styles/arbol-cambio.css', 'utf8').replace(
      /\/\*[\s\S]*?\*\//g,
      '',
    );
    const reglas = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => [
      (m[1] ?? '').replace(/\s+/g, ' ').trim(),
      (m[2] ?? '').replace(/\s+/g, ' ').trim(),
    ]);
    const de = (s: string) => reglas.find(([r]) => r === s)?.[1];
    expect(de('.cambio .arbol__rama')).toBe('fill: none;');
    expect(de(".cambio .arbol__nodo[data-clase='podada'] rect")).toBe(
      'stroke: var(--color-muted-paper); stroke-dasharray: 2 3;',
    );
    expect(de('.cambio .arbol__rama[data-podada]')).toBe('stroke-dasharray: 4 3;');
    for (const [selector] of reglas) expect(selector).toMatch(/^\.cambio(?:__|[ .])/);
  });

  it('sin isla, el CSS oculta la cara viva entera (con sus controles) y muestra la estática', () => {
    const css = readFileSync('src/styles/recursion.css', 'utf8').replace(/\s+/g, ' ');
    expect(css).toContain('.arbol__vivo, .hanoi__vivo, .pexp__vivo { display: none; }');
    expect(css).toContain(
      ':is(.arbol, .hanoi, .pexp):not([data-sin-isla]) :is(.arbol__vivo, .hanoi__vivo, .pexp__vivo) { display: grid; }',
    );
  });
});

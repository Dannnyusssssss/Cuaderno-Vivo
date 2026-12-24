// La isla del explorador de distribuciones, montada sobre el HTML que pinta su
// componente (tests/fixtures/dom-controles.ts): elegir distribución y evento,
// calcular con el botón y con Enter, y lo que pasa con un campo inválido. Las
// probabilidades esperadas se calcularon en R 4.6.2, no con el motor del sitio.

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import ExploradorDistribuciones from '../../src/components/estadistica/ExploradorDistribuciones.astro';
import { montarExplorador } from '../../src/islands/estadistica/explorador-distribuciones.ts';
import {
  DISTRIBUCIONES,
  type NombreDistribucion,
} from '../../src/lib/estadistica/distribuciones.ts';
import { EVENTOS, type Evento } from '../../src/lib/estadistica/explorador.ts';
import { Elemento, Entrada, Selector, crearElemento, leerHtml } from '../fixtures/dom-controles.ts';

const ANTERIORES = 'Los resultados de abajo son los del cálculo anterior.';

let contenedor: AstroContainer;
beforeAll(async () => {
  contenedor = await AstroContainer.create();
});
beforeEach(() => {
  vi.stubGlobal('document', {
    createElement: crearElemento,
    createElementNS: (_ns: string, nombre: string) => crearElemento(nombre),
    createTextNode: (texto: string) => texto,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const buscar = (raiz: Elemento, selector: string): Elemento => {
  const e = raiz.querySelector(selector);
  if (e === null) throw new Error(`Falta ${selector}.`);
  return e;
};
const entrada = (raiz: Elemento, selector: string): Entrada => {
  const e = buscar(raiz, selector);
  if (!(e instanceof Entrada)) throw new Error(`${selector} no es un campo.`);
  return e;
};
const lista = (raiz: Elemento, selector: string): Selector => {
  const e = buscar(raiz, selector);
  if (!(e instanceof Selector)) throw new Error(`${selector} no es una lista.`);
  return e;
};

/**
 * Un nodo como datos: nombre, atributos y texto o hijos. Sin la marca de alcance de
 * Astro, que solo llevan los nodos del build: los colores salen de clases globales.
 */
const plano = (e: Elemento): unknown => [
  e.nombre,
  [...e.atributos]
    .filter(([k]) => !k.startsWith('data-astro-cid-'))
    .map(([k, v]) => `${k}=${v}`)
    .sort(),
  e.elementos.length === 0 ? e.textContent.trim() : e.elementos.map(plano),
];

/** Todo lo que la isla puede cambiar en los resultados. */
const resultados = (raiz: Elemento) => ({
  textos: raiz
    .querySelectorAll('[data-valor]')
    .map((e) => [e.dataset['valor'], e.textContent.trim()]),
  grafico: plano(buscar(raiz, '[data-grafico]')),
  codigo: buscar(raiz, '[data-codigo]').textContent,
  colores: buscar(raiz, '[data-codigo]').elementos.map(plano),
});

async function preparar(distribucion: NombreDistribucion, evento?: Evento): Promise<Elemento> {
  const html = await contenedor.renderToString(ExploradorDistribuciones, {
    props: { id: 'explorador', distribucion, ...(evento === undefined ? {} : { evento }) },
  });
  return buscar(leerHtml(html), 'section[data-explorador]');
}

async function montado(distribucion: NombreDistribucion = 'binomial', evento?: Evento) {
  const raiz = await preparar(distribucion, evento);
  montarExplorador(raiz as unknown as HTMLElement);
  const elegir = (selector: string, valor: string) => {
    const l = lista(raiz, selector);
    l.value = valor;
    l.lanzar('change');
  };
  return {
    raiz,
    distribucion: (d: string) => {
      elegir('[data-distribucion]', d);
    },
    evento: (e: string) => {
      elegir('[data-evento]', e);
    },
    a: entrada(raiz, '[data-valor-a]'),
    b: entrada(raiz, '[data-valor-b]'),
    parametro: (d: NombreDistribucion, clave: string) =>
      entrada(buscar(raiz, `[data-parametros="${d}"]`), `[data-parametro="${clave}"]`),
    calcular: () => buscar(raiz, 'button[data-calcular]').lanzar('click'),
    valor: (clave: string) => buscar(raiz, `[data-valor="${clave}"]`).textContent,
    codigo: () => buscar(raiz, '[data-codigo]').textContent,
    error: () => buscar(raiz, '[data-error]').textContent,
    invalidos: () =>
      raiz.querySelectorAll('[aria-invalid="true"]').map((e) => e.getAttribute('id')),
    extremos: () =>
      raiz
        .querySelectorAll('[data-extremo]')
        .filter((e) => !e.hidden)
        .map((e) => e.dataset['extremo']),
    grupos: () =>
      raiz
        .querySelectorAll('[data-parametros]')
        .filter((e) => !e.hidden)
        .map((e) => e.dataset['parametros']),
  };
}

describe('al montar', () => {
  it.each(DISTRIBUCIONES)(
    '%s: activa el botón y no cambia nada de lo que pintó el build',
    async (d) => {
      for (const evento of EVENTOS) {
        const build = await preparar(d, evento);
        const { raiz, error } = await montado(d, evento);
        expect(resultados(raiz), evento).toEqual(resultados(build));
        expect(buscar(build, 'button').getAttribute('aria-disabled')).toBe('true');
        expect(buscar(raiz, 'button').getAttribute('aria-disabled')).toBe('false');
        expect(error()).toBe('');
      }
    },
  );

  it('si falta una pieza, no monta a medias ni lanza', async () => {
    const raiz = await preparar('binomial');
    buscar(raiz, '[data-error]').removeAttribute('data-error');
    montarExplorador(raiz as unknown as HTMLElement);
    expect(buscar(raiz, 'button').getAttribute('aria-disabled')).toBe('true');
  });

  it('respeta la elección que el navegador restaura al volver a la página', async () => {
    const raiz = await preparar('binomial');
    lista(raiz, '[data-evento]').value = 'menor';
    montarExplorador(raiz as unknown as HTMLElement);
    expect(buscar(raiz, '[data-valor="probabilidad"]').textContent).toBe(
      'P(X ≤ 4) = 0,8939 (89,39 %)',
    );
    expect(buscar(raiz, '[data-extremo="a"]').hidden).toBe(true);
  });
});

describe('elegir distribución', () => {
  // Valores de R: pbinom, pgeom, phyper, ppois, punif, pnorm y pexp.
  it.each([
    ['binomial', '2', '4', 'P(2 ≤ X ≤ 4) = 0,7248', '2,8', '1,82'],
    ['geometrica', '0', '3', 'P(0 ≤ X ≤ 3) = 0,6836', '3', '12'],
    ['hipergeometrica', '1', '2', 'P(1 ≤ X ≤ 2) = 0,7396', '1,5', '0,8289'],
    ['poisson', '4', '7', 'P(4 ≤ X ≤ 7) = 0,5928', '6', '6'],
    ['uniforme', '3', '9', 'P(3 ≤ X ≤ 9) = 0,5', '6', '12'],
    ['normal', '494', '510', 'P(494 ≤ X ≤ 510) = 0,6677', '500', '64'],
    ['exponencial', '5', '15', 'P(5 ≤ X ≤ 15) = 0,3834', '10', '100'],
  ] as const)(
    '%s: pone su ejemplo, muestra solo sus campos y recalcula en el acto',
    async (d, a, b, probabilidad, media, varianza) => {
      const p = await montado(d === 'binomial' ? 'normal' : 'binomial');
      p.distribucion(d);
      expect(p.grupos()).toEqual([d]);
      expect([p.a.value, p.b.value]).toEqual([a, b]);
      expect(p.valor('probabilidad').startsWith(`${probabilidad} (`)).toBe(true);
      expect([p.valor('media'), p.valor('varianza')]).toEqual([media, varianza]);
      expect(p.error()).toBe('');
      // Gráfico, código y textos, iguales a los del build con esa distribución.
      expect(resultados(p.raiz)).toEqual(resultados(await preparar(d)));
    },
  );

  it('un valor que no está en la lista no cambia nada', async () => {
    const p = await montado();
    const antes = resultados(p.raiz);
    lista(p.raiz, '[data-distribucion]').options[0]?.setAttribute('value', '__proto__');
    p.distribucion('__proto__');
    expect(resultados(p.raiz)).toEqual(antes);
    expect([p.a.value, p.b.value]).toEqual(['2', '4']);
  });
});

describe('elegir la probabilidad que se busca', () => {
  it.each([
    ['menor', ['b'], 'P(X ≤ 4) = 0,8939', 'pbinom(4, 8, 0.35)'],
    ['mayor', ['a'], 'P(X ≥ 2) = 0,8309', '1 - pbinom(1, 8, 0.35)'],
    ['entre', ['a', 'b'], 'P(2 ≤ X ≤ 4) = 0,7248', 'pbinom(4, 8, 0.35) - pbinom(1, 8, 0.35)'],
    ['igual', ['a'], 'P(X = 2) = 0,2587', 'dbinom(2, 8, 0.35)'],
  ] as const)(
    '%s: muestra sus extremos, su valor y su llamada de R',
    async (e, extremos, p0, r) => {
      const p = await montado('binomial', e === 'entre' ? 'menor' : 'entre');
      p.evento(e);
      expect(p.extremos()).toEqual(extremos);
      expect(p.valor('probabilidad').startsWith(`${p0} (`)).toBe(true);
      expect(p.codigo().split('\n').at(-1)).toBe(r);
      expect(resultados(p.raiz)).toEqual(resultados(await preparar('binomial', e)));
    },
  );

  it('no lee el extremo que está oculto', async () => {
    const p = await montado();
    p.a.value = 'nada';
    p.evento('menor');
    expect(p.valor('probabilidad')).toBe('P(X ≤ 4) = 0,8939 (89,39 %)');
    expect([p.error(), p.invalidos()]).toEqual(['', []]);
  });
});

describe('calcular', () => {
  it('los números esperan al botón, y el botón recalcula todo', async () => {
    const p = await montado();
    const antes = resultados(p.raiz);
    p.parametro('binomial', 'n').value = '12';
    expect(resultados(p.raiz)).toEqual(antes);
    p.calcular();
    expect(p.valor('probabilidad')).toBe('P(2 ≤ X ≤ 4) = 0,5409 (54,09 %)');
    expect(['media', 'varianza', 'desviacion'].map(p.valor)).toEqual(['4,2', '2,73', '1,6523']);
    expect(p.codigo()).toContain('pbinom(4, 12, 0.35) - pbinom(1, 12, 0.35)');
    const grafico = buscar(p.raiz, '[data-grafico]');
    expect(grafico.getAttribute('aria-label')).toContain('0,5409');
    // Una barra por valor posible, de 0 a 12, con las del evento resaltadas.
    const barras = grafico.querySelectorAll('rect[class]').map((r) => r.getAttribute('class'));
    expect(barras).toHaveLength(13);
    expect(barras.flatMap((c, i) => (c === 'grafico-vivo__caja' ? [i] : []))).toEqual([2, 3, 4]);
  });

  it('Enter en cualquier campo calcula y no envía nada; otra tecla no', async () => {
    const p = await montado();
    for (const [campo, valor, esperado] of [
      [p.parametro('binomial', 'n'), '12', 'P(2 ≤ X ≤ 4) = 0,5409 (54,09 %)'],
      [p.a, '4', 'P(4 ≤ X ≤ 4) = 0,2367 (23,67 %)'],
      [p.b, '6', 'P(4 ≤ X ≤ 6) = 0,5687 (56,87 %)'],
    ] as const) {
      const antes = resultados(p.raiz);
      campo.value = valor;
      expect(campo.lanzar('keydown', { key: '1' }).defaultPrevented).toBe(false);
      expect(resultados(p.raiz)).toEqual(antes);
      expect(campo.lanzar('keydown', { key: 'Enter' }).defaultPrevented).toBe(true);
      expect(p.valor('probabilidad')).toBe(esperado);
    }
  });

  it('acepta coma o punto decimal', async () => {
    const p = await montado('exponencial', 'mayor');
    p.a.value = '10';
    for (const tasa of ['0,1', '0.1']) {
      p.parametro('exponencial', 'tasa').value = tasa;
      p.calcular();
      expect(p.valor('probabilidad')).toBe('P(X ≥ 10) = 0,3679 (36,79 %)');
    }
  });
});

describe('un campo inválido', () => {
  it.each(['', 'abc', '1e3', '٦', '<img src=x onerror=alert(1)>', '1234567890'])(
    '«%s»: marca el campo, avisa y deja los resultados anteriores',
    async (malo) => {
      const p = await montado();
      const antes = resultados(p.raiz);
      p.a.value = malo;
      p.calcular();
      expect(p.invalidos()).toEqual(['explorador-a']);
      expect(p.error()).toMatch(/^Escribe un número en cada campo/);
      expect(p.error().endsWith(ANTERIORES)).toBe(true);
      // Lo que escribió el lector no se repite en la página.
      if (malo !== '') expect(p.error()).not.toContain(malo);
      expect(resultados(p.raiz)).toEqual(antes);
    },
  );

  it.each([
    ['binomial', 'n', '101', 'explorador-binomial-n', /entre 1 y 100/],
    ['binomial', 'n', '2,5', 'explorador-binomial-n', /número entero/],
    ['poisson', 'tasa', '0', 'explorador-poisson-tasa', /entre 0,1 y 50/],
    ['uniforme', 'max', '0', 'explorador-uniforme-max', /máximo debe ser mayor/],
  ] as const)('%s: %s = %s señala ese campo y su tope', async (d, clave, valor, id, mensaje) => {
    const p = await montado(d);
    const antes = resultados(p.raiz);
    p.parametro(d, clave).value = valor;
    p.calcular();
    expect(p.invalidos()).toEqual([id]);
    expect(p.error()).toMatch(mensaje);
    expect(p.error().endsWith(ANTERIORES)).toBe(true);
    expect(resultados(p.raiz)).toEqual(antes);
  });

  it('señala a cuando pasa de b, y b cuando no es un entero en una discreta', async () => {
    const p = await montado();
    p.a.value = '5';
    p.calcular();
    expect(p.invalidos()).toEqual(['explorador-a']);
    expect(p.error()).toContain('a no puede ser mayor que b.');
    p.a.value = '2';
    p.b.value = '4,5';
    p.calcular();
    expect(p.invalidos()).toEqual(['explorador-b']);
    expect(p.error()).toContain('b debe ser un entero');
  });

  it('al corregirlo, quita la marca y el aviso, y calcula', async () => {
    const p = await montado();
    p.a.value = 'x';
    p.calcular();
    p.a.value = '3';
    p.calcular();
    expect([p.invalidos(), p.error()]).toEqual([[], '']);
    expect(p.valor('probabilidad').startsWith('P(3 ≤ X ≤ 4) = 0,4661')).toBe(true);
  });
});

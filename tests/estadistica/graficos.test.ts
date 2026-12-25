// Gráficos de Estadística: la geometría (contra valores sacados de R 4.6.1 con
// datos propios) y el HTML de cada componente (nombre accesible, tabla de datos,
// marcas con su <title>, props validadas, sin estilos en línea ni scripts).

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import ArbolProbabilidad from '../../src/components/estadistica/graficos/ArbolProbabilidad.astro';
import Barras from '../../src/components/estadistica/graficos/Barras.astro';
import Caja from '../../src/components/estadistica/graficos/Caja.astro';
import Dispersion from '../../src/components/estadistica/graficos/Dispersion.astro';
import Funcion from '../../src/components/estadistica/graficos/Funcion.astro';
import Histograma from '../../src/components/estadistica/graficos/Histograma.astro';
import Puntos from '../../src/components/estadistica/graficos/Puntos.astro';
import Sectores from '../../src/components/estadistica/graficos/Sectores.astro';
import { etiquetas } from '../../scripts/lib/dist.ts';
import { categoriasValidas } from '../../src/lib/estadistica/categorias.ts';
import {
  apilar,
  caminoSector,
  cincoNumeros,
  contarClases,
  datosCaja,
  escalaLineal,
  formatoNumero,
  marcasEje,
  numerosValidos,
  pasoLimpio,
} from '../../src/lib/estadistica/graficos.ts';

// Datos propios para las pruebas (no son de clase).
const A = [12, 15, 15, 17, 18, 19, 21, 22, 22, 22, 25, 41];
const B = [3.2, 4.1, 4.4, 5.0, 5.3, 5.9, 6.0];

describe('geometría: como R', () => {
  // Salidas de R 4.6.1: fivenum(), boxplot.stats()$stats y $out, hist()$counts.
  it('cincoNumeros = fivenum()', () => {
    expect(cincoNumeros(A)).toEqual([12, 16, 20, 22, 41]);
    expect(cincoNumeros(B)).toEqual([3.2, 4.25, 5, 5.6, 6]);
    expect(cincoNumeros([1, 2, 3, 4])).toEqual([1, 1.5, 2.5, 3.5, 4]);
    expect(cincoNumeros([7])).toEqual([7, 7, 7, 7, 7]);
  });

  it('datosCaja = boxplot.stats()', () => {
    expect(datosCaja(A)).toEqual({ estadisticos: [12, 16, 20, 22, 25], atipicos: [41] });
    expect(datosCaja(B)).toEqual({ estadisticos: [3.2, 4.25, 5, 5.6, 6], atipicos: [] });
  });

  it('contarClases = hist(..., breaks)$counts: (a, b] y el primero cerrado', () => {
    expect(contarClases(A, [10, 15, 20, 25, 30, 35, 40, 45]).map((c) => c.frecuencia)).toEqual([
      3, 3, 5, 0, 0, 0, 1,
    ]);
    expect(contarClases(A, [10, 20, 30, 40, 50]).map((c) => c.frecuencia)).toEqual([6, 5, 0, 1]);
    expect(contarClases([10, 20, 20, 30], [10, 20, 30]).map((c) => c.frecuencia)).toEqual([3, 1]);
  });

  it('contarClases rechaza cortes malos y datos fuera', () => {
    expect(() => contarClases(A, [10])).toThrow(/al menos 2 cortes/);
    expect(() => contarClases(A, [10, 10, 50])).toThrow(/estrictamente crecientes/);
    expect(() => contarClases(A, [15, 50])).toThrow(/12 queda fuera/);
  });
});

describe('geometría: escalas, marcas y formato', () => {
  it('escala lineal y dominio de ancho cero', () => {
    const e = escalaLineal([0, 10], [100, 200]);
    expect(e(5)).toBe(150);
    expect(escalaLineal([3, 3], [0, 10])(3)).toBe(5);
  });

  it('pasos y marcas limpias', () => {
    expect(pasoLimpio(29, 5)).toBe(5);
    expect(pasoLimpio(0.3, 5)).toBe(0.05);
    expect(marcasEje(12, 41, 6)).toEqual([10, 15, 20, 25, 30, 35, 40, 45]);
    expect(marcasEje(0, 0.4, 4)).toEqual([0, 0.1, 0.2, 0.3, 0.4]);
    expect(marcasEje(5, 5)).toEqual([4, 4.5, 5, 5.5, 6]);
  });

  it('formato con coma decimal, sin ceros de más y con signo menos', () => {
    expect(formatoNumero(0.16666666)).toBe('0,1667');
    expect(formatoNumero(2.5)).toBe('2,5');
    expect(formatoNumero(-1.25)).toBe('−1,25');
    expect(formatoNumero(0.1 + 0.2)).toBe('0,3');
  });

  it('apilar repetidos', () => {
    expect(apilar([2, 1, 2, 2])).toEqual([
      { valor: 1, nivel: 0 },
      { valor: 2, nivel: 0 },
      { valor: 2, nivel: 1 },
      { valor: 2, nivel: 2 },
    ]);
  });

  it('sector completo y medio sector', () => {
    expect(caminoSector(0, 0, 10, 0, 2 * Math.PI)).toMatch(/A 10 10 0 1 1 .* A 10 10 0 1 1/);
    expect(caminoSector(0, 0, 10, 0, Math.PI)).toBe('M 0 0 L 0 -10 A 10 10 0 0 1 0 10 Z');
  });
});

describe('validación de datos', () => {
  it('numerosValidos: tipo, largo y magnitud', () => {
    expect(() => numerosValidos('1,2', 'X', 'datos')).toThrow(/lista de números/);
    expect(() => numerosValidos([], 'X', 'datos')).toThrow(/de 1 a 500/);
    expect(() => numerosValidos(Array(501).fill(1), 'X', 'datos')).toThrow(/de 1 a 500/);
    expect(() => numerosValidos([1, Number.NaN], 'X', 'datos')).toThrow(/«datos».1/);
    expect(() => numerosValidos([1, '2'], 'X', 'datos')).toThrow(/«datos».1/);
    expect(() => numerosValidos([1e12], 'X', 'datos')).toThrow(/acotado/);
  });

  it('categoriasValidas: forma, nombres y valores', () => {
    expect(categoriasValidas([{ nombre: ' Sí ', valor: 3 }], 'X')).toEqual([
      { nombre: 'Sí', valor: 3 },
    ]);
    expect(() => categoriasValidas([], 'X')).toThrow(/de 1 a 12/);
    expect(() => categoriasValidas([{ nombre: 'a', valor: 1, color: 'red' }], 'X')).toThrow(
      /solo lleva/,
    );
    expect(() => categoriasValidas([{ nombre: 'a', valor: -1 }], 'X')).toThrow(/no negativo/);
    expect(() =>
      categoriasValidas(
        [
          { nombre: 'A', valor: 1 },
          { nombre: 'a', valor: 2 },
        ],
        'X',
      ),
    ).toThrow(/repetido/);
    expect(() => categoriasValidas([{ nombre: 'x'.repeat(25), valor: 1 }], 'X')).toThrow(
      /24 caracteres/,
    );
  });
});

describe('componentes de gráficos', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });
  type Componente = Parameters<AstroContainer['renderToString']>[0];
  const pintar = (c: Componente, props: Record<string, unknown>) =>
    contenedor.renderToString(c, { props });

  /** Comprobaciones comunes de un gráfico bien hecho. */
  function comun(html: string, titulo: string) {
    const lista = etiquetas(html);
    const svg = lista.find((e) => e.nombre === 'svg');
    expect(svg?.atributos.get('role')).toBe('img');
    expect(svg?.atributos.get('aria-label')).toMatch(new RegExp(`^${titulo}\\. `));
    expect(lista.some((e) => e.nombre === 'figcaption')).toBe(true);
    expect(lista.some((e) => e.nombre === 'details')).toBe(true);
    expect(lista.some((e) => e.nombre === 'table')).toBe(true);
    expect(lista.some((e) => e.nombre === 'script')).toBe(false);
    expect(lista.some((e) => e.atributos.has('style'))).toBe(false);
    return lista;
  }

  it('Histograma', async () => {
    const html = await pintar(Histograma, {
      titulo: 'Tiempos de espera',
      datos: A,
      cortes: [10, 20, 30, 40, 50],
      nombreX: 'Minutos',
    });
    const lista = comun(html, 'Tiempos de espera');
    // Tres clases con datos (la vacía no dibuja barra).
    expect(lista.filter((e) => e.nombre === 'rect')).toHaveLength(3);
    expect(html).toContain('[10; 20]: 6');
    expect(html).toContain('(20; 30]: 5');
    expect(html).toContain('Minutos');
  });

  it('Caja: bisagras de Tukey y el atípico', async () => {
    const html = await pintar(Caja, { titulo: 'Caja de A', datos: A });
    const lista = comun(html, 'Caja de A');
    expect(lista.filter((e) => e.nombre === 'circle')).toHaveLength(1);
    expect(html).toContain('Atípico: 41');
    expect(html).toContain('Mediana: 20');
    await expect(pintar(Caja, { titulo: 'X', datos: A, nombreY: 'y' })).rejects.toThrow(
      /no tiene eje y/,
    );
  });

  it('Puntos: uno por dato, apilados', async () => {
    const html = await pintar(Puntos, { titulo: 'Puntos de A', datos: A });
    const lista = comun(html, 'Puntos de A');
    expect(lista.filter((e) => e.nombre === 'circle')).toHaveLength(A.length);
  });

  it('Barras: una por categoría, con su valor', async () => {
    const html = await pintar(Barras, {
      titulo: 'Medio de transporte',
      categorias: [
        { nombre: 'Bus', valor: 18 },
        { nombre: 'Auto', valor: 7 },
        { nombre: 'A pie', valor: 5 },
      ],
    });
    const lista = comun(html, 'Medio de transporte');
    expect(lista.filter((e) => e.nombre === 'rect')).toHaveLength(3);
    expect(html).toContain('Bus: 18');
  });

  it('Sectores: porcentajes y tope de 5', async () => {
    const html = await pintar(Sectores, {
      titulo: 'Reparto',
      categorias: [
        { nombre: 'Bus', valor: 18 },
        { nombre: 'Auto', valor: 7 },
        { nombre: 'A pie', valor: 5 },
      ],
    });
    const lista = comun(html, 'Reparto');
    expect(lista.filter((e) => e.nombre === 'path')).toHaveLength(3);
    expect(html).toContain('Bus 60 %');
    expect(html).toContain('16,67 %');
    const seis = Array.from({ length: 6 }, (_, i) => ({ nombre: `C${String(i)}`, valor: 1 }));
    await expect(pintar(Sectores, { titulo: 'X', categorias: seis })).rejects.toThrow(/de 1 a 5/);
    await expect(
      pintar(Sectores, { titulo: 'X', categorias: [{ nombre: 'a', valor: 0 }] }),
    ).rejects.toThrow(/mayor que 0/);
  });

  it('Funcion: masa con bastones resaltados y densidad con área', async () => {
    const masa = await pintar(Funcion, {
      titulo: 'Masa',
      tipo: 'masa',
      x: [0, 1, 2, 3],
      y: [0.1, 0.4, 0.3, 0.2],
      resaltar: [1, 2],
    });
    const lista = comun(masa, 'Masa');
    const circulos = lista.filter((e) => e.nombre === 'circle');
    expect(
      circulos.filter((c) => c.atributos.get('class')?.includes('grafico__relleno')),
    ).toHaveLength(2);
    expect(masa).toContain('f(1) = 0,4');

    const xs = Array.from({ length: 41 }, (_, i) => -2 + i * 0.1);
    const densidad = await pintar(Funcion, {
      titulo: 'Densidad',
      tipo: 'densidad',
      x: xs,
      y: xs.map((v) => Math.exp((-v * v) / 2) / Math.sqrt(2 * Math.PI)),
      resaltar: [-1, 1],
    });
    const caminos = comun(densidad, 'Densidad').filter((e) => e.nombre === 'path');
    expect(caminos).toHaveLength(2);
  });

  it('Funcion rechaza datos imposibles', async () => {
    const base = { titulo: 'X', tipo: 'masa', x: [0, 1], y: [0.5, 0.5] };
    await expect(pintar(Funcion, { ...base, tipo: 'barras' })).rejects.toThrow(/«tipo»/);
    await expect(pintar(Funcion, { ...base, y: [0.5] })).rejects.toThrow(/mismo largo/);
    await expect(pintar(Funcion, { ...base, y: [0.5, -0.1] })).rejects.toThrow(/negativos/);
    await expect(pintar(Funcion, { ...base, x: [1, 0] })).rejects.toThrow(/creciente/);
    await expect(pintar(Funcion, { ...base, resaltar: [2, 1] })).rejects.toThrow(/a ≤ b/);
  });

  it('props comunes: título obligatorio y nada desconocido', async () => {
    await expect(pintar(Puntos, { datos: A })).rejects.toThrow(/«titulo»/);
    await expect(pintar(Puntos, { titulo: 'X', datos: A, color: 'red' })).rejects.toThrow(
      /prop desconocida «color»/,
    );
    await expect(pintar(Puntos, { titulo: 'X', datos: A, esencial: 'sí' })).rejects.toThrow(
      /va sin valor/,
    );
  });

  it('el texto del contenido se escapa', async () => {
    const html = await pintar(Barras, {
      titulo: 'T <b>',
      categorias: [{ nombre: '<i>x</i>', valor: 1 }],
    });
    // Ninguna etiqueta del contenido se cuela como elemento; en el texto va escapada
    // (dentro de un atributo entre comillas, «<» es solo texto).
    const nombres = etiquetas(html).map((e) => e.nombre);
    expect(nombres).not.toContain('b');
    expect(nombres).not.toContain('i');
    expect(html).toContain('&lt;i&gt;x&lt;/i&gt;');
  });
});

describe('gráficos de probabilidad y de dos variables', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });
  type Componente = Parameters<AstroContainer['renderToString']>[0];
  const pintar = (c: Componente, props: Record<string, unknown>) =>
    contenedor.renderToString(c, { props });

  it('Funcion toma los puntos de una distribución notable', async () => {
    const html = await pintar(Funcion, {
      titulo: 'Binomial',
      distribucion: 'binomial',
      parametros: [4, 0.5],
    });
    expect(html).toContain('0,375');
    const normal = await pintar(Funcion, {
      titulo: 'Normal',
      distribucion: 'normal',
      parametros: [0, 1],
      resaltar: [-1, 1],
    });
    expect(etiquetas(normal).some((e) => e.nombre === 'path')).toBe(true);
    expect(normal).not.toMatch(/NaN|Infinity/);
  });

  it('Funcion dibuja t, χ² y F, también con el pico infinito en 0', async () => {
    for (const [distribucion, parametros] of [
      ['t', [12.4]],
      ['chi-cuadrado', [1]],
      ['f', [1, 9]],
    ] as const) {
      const html = await pintar(Funcion, {
        titulo: 'Curva',
        distribucion,
        parametros,
        resaltar: [2, 4],
      });
      expect(etiquetas(html).filter((e) => e.nombre === 'path')).toHaveLength(2);
      expect(html).not.toMatch(/NaN|Infinity/);
    }
    await expect(
      pintar(Funcion, { titulo: 'X', distribucion: 't', parametros: [0] }),
    ).rejects.toThrow(/entre 1 y 1000/);
  });

  it('Funcion no mezcla la distribución con puntos propios ni admite una desconocida', async () => {
    const base = { titulo: 'X', parametros: [4, 0.5] };
    await expect(pintar(Funcion, { ...base, distribucion: 'beta' })).rejects.toThrow(/desconocida/);
    await expect(
      pintar(Funcion, { ...base, distribucion: 'binomial', x: [0], y: [1] }),
    ).rejects.toThrow(/sobran/);
    await expect(
      pintar(Funcion, { titulo: 'X', distribucion: 'binomial', parametros: [4, 2] }),
    ).rejects.toThrow(RangeError);
  });

  it('Dispersion: un punto por par, nombre accesible y tabla', async () => {
    const html = await pintar(Dispersion, {
      titulo: 'Pares',
      x: [1, 2, 3],
      y: [2, 4, 5],
      nombreX: 'Horas',
      nombreY: 'Nota',
    });
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.nombre === 'circle')).toHaveLength(3);
    expect(todas.filter((e) => e.nombre === 'td')).toHaveLength(6);
    expect(html).toContain('Diagrama de dispersión de 3 pares: Horas de 1 a 3');
    expect(todas.some((e) => e.atributos.has('style'))).toBe(false);
    await expect(pintar(Dispersion, { titulo: 'X', x: [1, 2], y: [1] })).rejects.toThrow(
      /misma cantidad/,
    );
  });

  it('ArbolProbabilidad: caminos, total y tabla', async () => {
    const hojas = (p: number) => [
      { evento: 'E', p },
      { evento: 'E′', p: 1 - p },
    ];
    const html = await pintar(ArbolProbabilidad, {
      titulo: 'Rutas',
      ramas: [
        { evento: 'A', p: 0.6, hojas: hojas(0.1) },
        { evento: 'B', p: 0.4, hojas: hojas(0.2) },
      ],
    });
    expect(html).toContain('P(E) = 0,14');
    expect(html).toContain('0,6 · 0,1');
    expect(etiquetas(html).some((e) => e.atributos.has('style'))).toBe(false);
  });
});

// Piezas de la página de unidad de Estadística: el coloreado de R, el código R de
// un ejercicio (con el de prueba de tests/fixtures/r-ejercicios), los
// propuestos con sus pistas, las funciones de R y la hoja de fórmulas.

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { join } from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import CodigoR from '../../src/components/estadistica/CodigoR.astro';
import FuncionesR from '../../src/components/estadistica/FuncionesR.astro';
import HojaFormulas from '../../src/components/estadistica/HojaFormulas.astro';
import PropuestosR from '../../src/components/estadistica/PropuestosR.astro';
import { etiquetas } from '../../scripts/lib/dist.ts';
import { tokenizarR } from '../../src/lib/estadistica/tokenizador-r.ts';

const FIXTURE = join(import.meta.dirname, '..', 'fixtures', 'r-ejercicios');
const RUTA = 'estadistica/1-1/tiempos-espera';
const original = process.cwd();
afterEach(() => {
  process.chdir(original);
});

describe('tokenizador de R', () => {
  const texto =
    'x <- c(1.5, 2e3, .5, 10L) # datos\nif (TRUE) mean(x, na.rm = TRUE)\ns <- "a \\" b"\nf <- function(a) a + 1\npsych::describe(x)\n';

  it('no pierde ni agrega caracteres', () => {
    expect(
      tokenizarR(texto)
        .map((t) => t.texto)
        .join(''),
    ).toBe(texto);
    expect(tokenizarR('')).toEqual([]);
  });

  it('reconoce comentarios, cadenas, números, palabras clave y constantes', () => {
    const de = (tipo: string) =>
      tokenizarR(texto)
        .filter((t) => t.tipo === tipo)
        .map((t) => t.texto);
    expect(de('comentario')).toEqual(['# datos']);
    expect(de('cadena')).toEqual(['"a \\" b"']);
    expect(de('numero')).toEqual(['1.5', '2e3', '.5', '10L', '1']);
    expect(de('clave')).toEqual(['if', 'function']);
    expect(de('constante')).toEqual(['TRUE', 'TRUE']);
  });

  it('un nombre con punto no es un número; una cadena sin cerrar termina en la línea', () => {
    expect(tokenizarR('na.rm .x')).toEqual([{ tipo: 'texto', texto: 'na.rm .x' }]);
    expect(tokenizarR('"abc\nx').map((t) => t.tipo)).toEqual(['cadena', 'texto']);
  });
});

describe('componentes', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });
  type Componente = Parameters<AstroContainer['renderToString']>[0];
  const pintar = (c: Componente, props: Record<string, unknown>) =>
    contenedor.renderToString(c, { props });

  it('CodigoR: el script real coloreado, su salida y las descargas', async () => {
    process.chdir(FIXTURE);
    const html = await pintar(CodigoR, { ejercicio: RUTA });
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.nombre === 'pre')).toHaveLength(2);
    expect(html).toContain('class="c-comment"');
    expect(html).toMatch(/<samp[^>]*>\[1\] 20\.75/);
    const enlaces = todas.filter((e) => e.atributos.has('download'));
    expect(enlaces.map((e) => e.atributos.get('download'))).toEqual(['script.R', 'tiempos.csv']);
    expect(enlaces[0]?.atributos.get('href')).toMatch(
      /\/materias\/estadistica\/descargas\/1-1\/tiempos-espera\/script\.R$/,
    );
    expect(todas.some((e) => e.atributos.has('style'))).toBe(false);
    const sin = await pintar(CodigoR, { ejercicio: RUTA, sinSalida: true });
    expect(sin).not.toMatch(/<samp/);
  });

  it('CodigoR rechaza rutas inválidas, inexistentes y props desconocidas', async () => {
    process.chdir(FIXTURE);
    await expect(pintar(CodigoR, { ejercicio: '../cpp/x' })).rejects.toThrow(/inválido/);
    await expect(pintar(CodigoR, { ejercicio: 'estadistica/1-1/no-existe' })).rejects.toThrow(
      /no existe/,
    );
    await expect(pintar(CodigoR, { ejercicio: RUTA, color: 'x' })).rejects.toThrow(
      /prop desconocida/,
    );
    await expect(pintar(CodigoR, { ejercicio: RUTA, sinSalida: 'no' })).rejects.toThrow(
      /va sin valor/,
    );
    // Solo se toleran los atributos de alcance que pone Astro, nada parecido.
    await expect(
      pintar(CodigoR, { ejercicio: RUTA, 'data-astro-cid-abc123': '' }),
    ).resolves.toContain('codigo-r');
    await expect(pintar(CodigoR, { ejercicio: RUTA, 'data-astro-x': '' })).rejects.toThrow(
      /prop desconocida/,
    );
  });

  it('PropuestosR: nivel del meta.json, tres pistas en orden y la solución en R', async () => {
    process.chdir(FIXTURE);
    const pistas = { identifica: 'Datos.', planteo: 'Regla.', enR: 'Función.' };
    const html = await pintar(PropuestosR, {
      propuestos: [{ ejercicio: 'estadistica/1-1/rango-notas', pistas }],
    });
    expect(html).toContain('Nivel: Básico');
    expect(html).toContain('Rango y varianza de unas notas');
    const niveles = etiquetas(html)
      .filter((e) => e.nombre === 'details' && e.atributos.has('data-nivel'))
      .map((e) => e.atributos.get('data-nivel'));
    expect(niveles).toEqual(['identifica', 'planteo', 'enR']);
    expect(html).toMatch(/<samp[^>]*>\[1\] {2}9 18/);
    // Un ejercicio «ejemplo» de la teoría no puede ser un propuesto.
    await expect(
      pintar(PropuestosR, { propuestos: [{ ejercicio: RUTA, pistas }] }),
    ).rejects.toThrow(/es un ejemplo/);
  });

  it('FuncionesR y HojaFormulas', async () => {
    const funciones = [
      { funcion: 'mean', uso: 'Promedio.' },
      { funcion: 'psych::describe', uso: 'Resumen.' },
    ];
    const f = await pintar(FuncionesR, { funciones });
    expect(f).toMatch(/<code[^>]*>psych::describe\(\)<\/code>/);
    const hoja = await pintar(HojaFormulas, {
      formulas: [{ expr: '\\bar{x} = \\frac{\\sum x}{n}', descripcion: 'Media muestral' }],
      funciones,
    });
    const todas = etiquetas(hoja);
    const seccion = todas.find((e) => e.atributos.get('id') === 'hoja-formulas');
    expect(seccion?.atributos.get('data-modos')).toBe('repaso');
    expect(todas.some((e) => e.nombre === 'mfrac')).toBe(true);
    expect(hoja).toContain('Media muestral');
  });
});

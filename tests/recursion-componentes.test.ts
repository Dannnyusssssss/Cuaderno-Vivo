// Árbol de llamadas y Torres de Hanói pintados en el build (DESIGN.md §5): las
// dos caras (viva con los controles inactivos hasta montar; estática terminada),
// sin estilos en línea (CSP), y las props validadas con lista blanca y topes.

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import ArbolLlamadas from '../src/components/ArbolLlamadas.astro';
import DibujoMemoria from '../src/components/DibujoMemoria.astro';
import Hanoi from '../src/components/Hanoi.astro';
import { escenarioFactorial } from '../src/engines/escenarios/recursion.ts';
import { generarPasos } from '../src/engines/memoria.ts';

const pintar = async (
  componente: Parameters<AstroContainer['renderToString']>[0],
  props: Record<string, unknown>,
): Promise<string> => {
  const contenedor = await AstroContainer.create();
  return contenedor.renderToString(componente, { props });
};

describe('ArbolLlamadas', () => {
  it('cara viva en el paso 0 con controles inactivos; cara estática terminada', async () => {
    const html = await pintar(ArbolLlamadas, { titulo: 'fib(5)', n: 5 });
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
    const caras = todas.filter((e) => e.atributos.has('data-arbol-cara'));
    expect(caras.map((e) => e.atributos.get('data-arbol-cara'))).toEqual(['vivo', 'estatico']);
    // Los controles nacen inactivos y fuera del orden de Tab.
    const botones = todas.filter((e) => e.nombre === 'button');
    expect(botones.length).toBe(4);
    expect(botones.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);
    expect(botones.every((b) => b.atributos.get('tabindex') === '-1')).toBe(true);
    // Paso 0: todos los nodos son huecos en la cara viva; 15 llamadas en fib(5).
    const vivo = html.slice(
      html.indexOf('data-arbol-cara="vivo"'),
      html.indexOf('data-arbol-cara="estatico"'),
    );
    expect(vivo).toContain('Paso 0 de 30 · 0 llamadas de 15 · 0 repetidas');
    expect(vivo.match(/class="arbol__hueco"/g)?.length).toBe(30);
    expect(vivo).not.toContain('class="arbol__nodo"');
    // La estática: el árbol terminado (dos orientaciones) y las repetidas marcadas.
    const estatico = html.slice(html.indexOf('data-arbol-cara="estatico"'));
    // 15 llamadas para 6 valores distintos de n (0 a 5): 9 repetidas.
    expect(estatico).toContain('Paso 30 de 30 · 15 llamadas de 15 · 9 repetidas');
    expect(estatico.match(/class="arbol__nodo"/g)?.length).toBe(30);
    expect(estatico).toContain('2.ª vez');
    expect(html).toContain('data-n="5"');
  });

  it.each([
    { titulo: 'x', n: 7 },
    { titulo: 'x', n: 0 },
    { titulo: 'x', n: '5' },
    { titulo: '' },
    { titulo: 'x', otra: 1 },
    { titulo: '¡¡¡!!!' },
  ])('rechaza props fuera de la lista blanca o del tope (%o)', async (props) => {
    await expect(pintar(ArbolLlamadas, props)).rejects.toThrow();
  });
});

describe('Hanoi', () => {
  it('cara viva al empezar con controles inactivos; estática con inicio, final y movimientos', async () => {
    const html = await pintar(Hanoi, { titulo: 'Tres discos', discos: 3 });
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
    const botones = todas.filter((e) => e.nombre === 'button');
    expect(botones.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);
    expect(html).toContain('Movimiento 0 de 7 (2³ − 1)');
    expect(todas.filter((e) => e.atributos.has('data-poste'))).toHaveLength(3);
    // Al empezar ninguna llamada mueve todavía.
    expect(todas.filter((e) => e.atributos.has('data-actual'))).toEqual([]);
    const estatico = html.slice(html.indexOf('data-hanoi-cara="estatico"'));
    expect(estatico).toContain('Al terminar: 7 movimientos');
    expect(estatico.match(/<li>\s*Disco/g)?.length).toBe(7);
  });

  it.each([
    { titulo: 'x', discos: 5 },
    { titulo: 'x', discos: 0 },
    { titulo: 'x', discos: 2.5 },
    { titulo: 'x', color: 'rojo' },
    { titulo: '···' },
  ])('rechaza props fuera de la lista blanca o del tope (%o)', async (props) => {
    await expect(pintar(Hanoi, props)).rejects.toThrow();
  });
});

// La recursión en el dibujo de memoria del build (la isla usa las mismas funciones
// de src/lib/dibujo-memoria.ts): DESIGN.md §5, «Estados del simulador», Recursión.
describe('DibujoMemoria con recursión', () => {
  const LINEAS = {
    total: 6,
    cabecera: 1,
    condicion: 2,
    base: 3,
    recursivo: 5,
    llamadaMain: 9,
    variable: 'r',
  };
  const pasos = generarPasos(escenarioFactorial(8, LINEAS));

  it('con la pila llena: main y la llamada en curso completas; las de en medio, en una línea', async () => {
    const lleno = pasos.find((p) => p.pila.length === 9);
    if (lleno === undefined) throw new Error('no llega a 9 marcos');
    const html = await pintar(DibujoMemoria, { paso: lleno, heap: false });
    expect(html.match(/class="marco marco--compacto"/g)?.length).toBe(7);
    expect(html.match(/data-activo/g)?.length).toBe(1);
    expect(html).toContain('factorial(7) · n = 7 · vuelve a factorial(8) · línea 5');
    expect(html).toContain('vuelve a factorial(2) · línea 5');
    expect(html).toContain('en curso');
    expect(etiquetas(html).filter((e) => e.atributos.has('style'))).toEqual([]);
  });

  it('«↩ devuelve» en el return y «recibió» donde llega el valor', async () => {
    const devuelve = pasos.find((p) => p.pila.at(-1)?.devuelve === 1);
    const fin = pasos.at(-1);
    if (devuelve === undefined || fin === undefined) throw new Error('faltan pasos');
    const html = await pintar(DibujoMemoria, { paso: devuelve, heap: false });
    expect(html).toMatch(
      /class="marco__devuelve"><span aria-hidden="true">↩ <\/span>devuelve <strong>1<\/strong>/,
    );
    const final = await pintar(DibujoMemoria, { paso: fin, heap: false });
    expect(final).toContain('recibió 40320 de factorial(8)');
    expect(final).not.toContain('marco__retorno');
  });
});

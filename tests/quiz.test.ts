// Quiz: componente del build (se lee y se responde sin JS) y reglas de la isla.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Quiz from '../src/components/Quiz.astro';
import { etiquetas } from '../scripts/lib/dist.ts';

const preguntas = [
  {
    pregunta: '¿Qué guarda un puntero?',
    opciones: ['Un valor entero', 'Una dirección de memoria', 'Un nodo', 'Nada'],
    correcta: 1,
    explicacion: 'Guarda la dirección de otra variable; el valor se lee con *p.',
  },
  {
    pregunta: '¿Qué hace delete p?',
    opciones: ['Borra p', 'Pone p en NULL', 'Libera el bloque al que apunta p', 'Nada'],
    correcta: 2,
    explicacion: 'Libera el bloque del heap; p sigue con la dirección (queda colgante).',
  },
];

describe('Quiz (build)', () => {
  let html = '';
  beforeAll(async () => {
    const contenedor = await AstroContainer.create();
    html = await contenedor.renderToString(Quiz, { props: { id: 'quiz-u', preguntas } });
  });

  it('un grupo con leyenda por pregunta y 4 opciones con id y name propios', () => {
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.nombre === 'fieldset')).toHaveLength(2);
    expect(todas.filter((e) => e.nombre === 'legend')).toHaveLength(2);
    const radios = todas.filter((e) => e.atributos.get('type') === 'radio');
    expect(radios).toHaveLength(8);
    expect(new Set(radios.map((r) => r.atributos.get('id'))).size).toBe(8);
    expect(radios.slice(0, 4).every((r) => r.atributos.get('name') === 'quiz-u-p1')).toBe(true);
    expect(radios.slice(4).every((r) => r.atributos.get('name') === 'quiz-u-p2')).toBe(true);
  });

  it('sin JS: «Ver la respuesta» con la correcta y el porqué; «Comprobar» sin hidden e inactivo', () => {
    expect(html).toContain('Correcta: Una dirección de memoria.');
    expect(html).toContain('Libera el bloque del heap; p sigue con la dirección');
    const vivos = etiquetas(html).filter((e) => e.atributos.has('data-quiz-vivo'));
    expect(vivos).toHaveLength(2);
    // Lo oculta el CSS sin JS y lo muestra con JS desde el primer pintado (Hito 4 P1).
    expect(vivos.some((v) => v.atributos.has('hidden'))).toBe(false);
    const comprobar = etiquetas(html).filter((e) => e.atributos.get('data-accion') === 'comprobar');
    expect(comprobar).toHaveLength(2);
    expect(comprobar.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);
    expect(etiquetas(html).filter((e) => e.atributos.has('style'))).toEqual([]);
  });

  it('el texto de las preguntas se escapa (viene del contenido, nunca como HTML)', async () => {
    const contenedor = await AstroContainer.create();
    const raro = [{ ...preguntas[0], pregunta: '<img src=x onerror=alert(1)>' }];
    const salida = await contenedor.renderToString(Quiz, { props: { id: 'q', preguntas: raro } });
    expect(salida).not.toContain('<img');
    expect(salida).toContain('&lt;img');
  });
});

describe('isla del quiz (reglas)', () => {
  const fuente = readFileSync('src/islands/practica.ts', 'utf8');
  it('compara con el índice correcto del build y abre la explicación', () => {
    expect(fuente).toContain("getAttribute('data-correcta')");
    expect(fuente).toContain('respuesta.open = true');
  });

  it('al montar solo activa «Comprobar» (no lo muestra: ya viene pintado)', () => {
    expect(fuente).toContain("comprobar.removeAttribute('aria-disabled')");
    // Si falta una pieza, el quiz vuelve entero a la versión sin JS (sin botón muerto).
    expect(fuente).toMatch(/raiz\.dataset\['sinIsla'\] = '';/);
  });
});

describe('Quiz.astro: qué se ve (Hito 4 P1)', () => {
  const componente = readFileSync('src/components/Quiz.astro', 'utf8');
  const css = componente.split('<style>')[1] ?? '';
  it('sin JS oculto; con JS (sin data-sin-isla) visible; al imprimir, oculto con el mismo selector', () => {
    expect(css).toMatch(/\.quiz__vivo \{\s*display: none;/);
    const conJs = css.slice(css.indexOf('@media (scripting: enabled) {'));
    expect(conJs).toMatch(/\.quiz:not\(\[data-sin-isla\]\) \.quiz__vivo \{\s*display: flex;/);
    const impresion = css.slice(css.lastIndexOf('@media print {'));
    expect(impresion).toMatch(/\.quiz:not\(\[data-sin-isla\]\) \.quiz__vivo \{\s*display: none;/);
    expect(css.lastIndexOf('@media print {')).toBeGreaterThan(
      css.indexOf('@media (scripting: enabled) {'),
    );
  });

  it('la carga perezosa vuelve a la versión sin JS si la isla falla', () => {
    expect(componente).toMatch(/el\.dataset\['sinIsla'\] = '';/);
  });
});

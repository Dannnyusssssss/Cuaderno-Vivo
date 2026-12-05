// Ejercicios propuestos (campo `propuestos` de la unidad): orden por nivel, datos
// sacados de meta.json, pistas que se abren de a una sin JS y la solución con
// BloqueCodigo («uso: solucion») sin chocar con el código completo de la página.

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import BloqueCodigo from '../src/components/BloqueCodigo.astro';
import Pistas from '../src/components/Pistas.astro';
import Propuestos from '../src/components/Propuestos.astro';
import { leerMeta } from '../src/lib/ejercicios-cpp.ts';
import { ordenarPorNivel } from '../src/lib/propuestos.ts';
import { etiquetas } from '../scripts/lib/dist.ts';

const BASE = 'estructura-de-datos/00-bases';
/** Pistas por nivel de prueba (el texto de cada nivel lleva su nombre). */
const pistas = (sufijo: string) => ({
  papel: `papel ${sufijo}`,
  memoria: `memoria ${sufijo}`,
  estructura: `estructura ${sufijo}`,
});
/** Los 3 ejercicios básicos de la Unidad 0 (opción a). */
const UNIDAD0 = [
  { ejercicio: `${BASE}/intercambio`, pistas: pistas('intercambio') },
  { ejercicio: `${BASE}/arreglo-copia`, pistas: pistas('arreglo') },
  { ejercicio: `${BASE}/nodo-cadena`, pistas: pistas('nodo') },
] as const;

let contenedor: AstroContainer;
beforeAll(async () => {
  contenedor = await AstroContainer.create();
});

describe('Propuestos (build)', () => {
  it('cada ejercicio con su nivel, título y enunciado de meta.json, y su solución', async () => {
    const html = await contenedor.renderToString(Propuestos, { props: { propuestos: UNIDAD0 } });
    for (const p of UNIDAD0) {
      const meta = leerMeta(p.ejercicio);
      expect(html).toContain(meta.titulo);
      expect(html).toContain(meta.enunciado.replaceAll('"', '&quot;').slice(0, 60));
    }
    expect(html.match(/Nivel: Básico/g)).toHaveLength(3);
    expect(html.match(/Solución · código completo/g)).toHaveLength(3);
    expect(html.match(/Solución: /g)).toHaveLength(3);
    // Sin estilos en línea; la única isla es la del bloque de código.
    expect(etiquetas(html).some((e) => e.atributos.has('style'))).toBe(false);
  });

  it('las pistas van anidadas: la siguiente solo está dentro de la anterior', async () => {
    const html = await contenedor.renderToString(Pistas, {
      props: { pistas: { papel: 'uno', memoria: 'dos', estructura: 'tres' } },
    });
    // <details> abre tres veces antes de cerrar ninguna.
    const orden = [...html.matchAll(/<\/?details/g)].map((m) => m[0]);
    expect(orden).toEqual([
      '<details',
      '<details',
      '<details',
      '</details',
      '</details',
      '</details',
    ]);
    expect(html).toContain('Pista 1 de 3');
    expect(html).toContain('Pista 3 de 3');
    expect(html.indexOf('uno')).toBeLessThan(html.indexOf('Pista 2 de 3'));
    // «dos» y «tres» están dentro del primer <details>: antes de su cierre hay 3 aperturas.
    const profundidad = (texto: string) => {
      const antes = html.slice(0, html.indexOf(texto));
      return (antes.match(/<details/g) ?? []).length - (antes.match(/<\/details/g) ?? []).length;
    };
    expect([profundidad('uno'), profundidad('dos'), profundidad('tres')]).toEqual([1, 2, 3]);
  });

  it('cada resumen dice, antes de abrir, el nivel y qué ayuda da (orden fijo)', async () => {
    const html = await contenedor.renderToString(Pistas, {
      props: { pistas: { estructura: 'tres', papel: 'uno', memoria: 'dos' } },
    });
    const resumenes = [...html.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/g)].map((m) =>
      (m[1] ?? '').replace(/<[^>]+>/g, ''),
    );
    expect(resumenes).toEqual([
      'Pista 1 de 3 · En papel (la idea, sin código)',
      'Pista 2 de 3 · En memoria (punteros y quién libera)',
      'Pista 3 de 3 · Estructura (esqueleto o condición clave)',
    ]);
    // El orden lo fija el componente, no el del objeto.
    expect(html.indexOf('uno')).toBeLessThan(html.indexOf('dos'));
    expect(html.indexOf('dos')).toBeLessThan(html.indexOf('tres'));
    expect([...html.matchAll(/data-nivel="([a-z]+)"/g)].map((m) => m[1])).toEqual([
      'papel',
      'memoria',
      'estructura',
    ]);
  });

  it('una pista vacía o que falta, o un «desde» fuera de rango, detienen el build', async () => {
    const pintar = (props: Record<string, unknown>) => contenedor.renderToString(Pistas, { props });
    await expect(pintar({ pistas: { papel: 'a', memoria: 'b' } })).rejects.toThrow(
      /falta la pista «estructura»/,
    );
    await expect(pintar({ pistas: { papel: ' ', memoria: 'b', estructura: 'c' } })).rejects.toThrow(
      /falta la pista «papel»/,
    );
    await expect(pintar({ pistas: pistas('x'), desde: 3 })).rejects.toThrow(/desde/);
    await expect(pintar({ pistas: pistas('x'), desde: 0.5 })).rejects.toThrow(/desde/);
  });

  it('la ficha «Antes de tocar el teclado» va entre el enunciado y las pistas', async () => {
    const antes = {
      entra: 'Entran x e y.',
      memoria: 'Todo en la pila.',
      trampa: 'Por valor no cambia nada.',
      dibujo: 'Dos cajas y dos flechas.',
      figura: 'intercambio',
    } as const;
    const [primero] = UNIDAD0;
    const html = await contenedor.renderToString(Propuestos, {
      props: { propuestos: [{ ...primero, antes }] },
    });
    const ficha = html.indexOf('Antes de tocar el teclado');
    expect(ficha).toBeGreaterThan(html.indexOf(leerMeta(primero.ejercicio).titulo));
    expect(ficha).toBeLessThan(html.indexOf('Pista 1 de 3'));
    for (const texto of Object.values(antes).slice(0, 4)) expect(html).toContain(texto);
    // Sin ficha en el frontmatter, no hay ficha.
    const sin = await contenedor.renderToString(Propuestos, { props: { propuestos: [primero] } });
    expect(sin).not.toContain('Antes de tocar el teclado');
  });

  it('un ejercicio «ejemplo» de la teoría no puede ser un propuesto', async () => {
    await expect(
      contenedor.renderToString(Propuestos, {
        props: {
          propuestos: [{ ejercicio: `${BASE}/primera-victoria`, pistas: pistas('x') }],
        },
      }),
    ).rejects.toThrow(/es un ejemplo de la teoría/);
  });

  it('ordena por nivel (básico → reto) y, dentro de un nivel, deja el orden escrito', () => {
    const lista = [
      { id: 'r', nivel: 'reto' },
      { id: 'b1', nivel: 'basico' },
      { id: 'e', nivel: 'examen' },
      { id: 'b2', nivel: 'basico' },
      { id: 'i', nivel: 'intermedio' },
      { id: 'b3', nivel: 'basico' },
    ] as const;
    expect(ordenarPorNivel(lista).map((x) => x.id)).toEqual(['b1', 'b2', 'b3', 'i', 'e', 'r']);
  });

  it('el componente respeta el orden del frontmatter dentro del mismo nivel', async () => {
    const html = await contenedor.renderToString(Propuestos, {
      props: { propuestos: [...UNIDAD0].reverse() },
    });
    const titulos = [...UNIDAD0].reverse().map((p) => html.indexOf(leerMeta(p.ejercicio).titulo));
    expect([...titulos].sort((a, b) => a - b)).toEqual(titulos);
    // La solución nace cerrada.
    expect(etiquetas(html).some((e) => e.nombre === 'details' && e.atributos.has('open'))).toBe(
      false,
    );
  });

  it('la solución y el código completo del mismo ejercicio no repiten ids', async () => {
    const solucion = await contenedor.renderToString(Propuestos, {
      props: { propuestos: [UNIDAD0[2]] },
    });
    const completo = await contenedor.renderToString(BloqueCodigo, {
      props: { ejercicio: `${BASE}/nodo-cadena` },
    });
    const ids = etiquetas(solucion + completo)
      .map((e) => e.atributos.get('id'))
      .filter((id): id is string => id !== undefined);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((id) => id.startsWith('solucion-'))).toBe(true);
  });

  it('un ejercicio que no existe o un «uso» desconocido detienen el build', async () => {
    await expect(
      contenedor.renderToString(Propuestos, {
        props: { propuestos: [{ ejercicio: `${BASE}/no-existe`, pistas: pistas('x') }] },
      }),
    ).rejects.toThrow(/meta\.json/);
    await expect(
      contenedor.renderToString(BloqueCodigo, {
        props: { ejercicio: `${BASE}/nodo-cadena`, uso: 'otro' },
      }),
    ).rejects.toThrow(/solo puede ser «solucion»/);
  });
});

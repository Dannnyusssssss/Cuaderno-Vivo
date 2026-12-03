// Huecos: lector de `<archivo>.huecos`, comprobación contra el archivo real,
// componente del build y reglas de la isla de práctica.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Huecos from '../src/components/Huecos.astro';
import { etiquetas } from '../scripts/lib/dist.ts';
import { leerArchivo, leerHuecosDe, tieneHuecos } from '../src/lib/ejercicios-cpp.ts';
import { ErrorHuecos, huecosDe, leerHuecos, sinMarcas } from '../src/lib/huecos.ts';
import { revisarHueco } from '../src/lib/practica.ts';
import { formasAceptadas } from '../src/lib/practica-build.ts';
import { convertirExpresiones } from '../src/lib/notacion-cpp.ts';

const RUTA = 'estructura-de-datos/00-bases/nodo-cadena';

describe('leerHuecos', () => {
  it('separa texto y huecos de cada nivel, y sin marcas devuelve el texto', () => {
    const h = leerHuecos('if (x ⟦>⟧ 0) {\n    ⟪y = x;⟫\n}\n');
    expect(h.cantidad).toEqual({ 1: 1, 2: 1 });
    expect(h.lineas[0]).toEqual([
      { tipo: 'texto', texto: 'if (x ' },
      { tipo: 'hueco', nivel: 1, respuesta: '>' },
      { tipo: 'texto', texto: ' 0) {' },
    ]);
    expect(sinMarcas(h)).toBe('if (x > 0) {\n    y = x;\n}');
  });

  it.each([
    ['x ⟦a\nb⟧', /línea 1: un hueco sin cerrar/],
    ['x ⟦⟧', /línea 1: hueco vacío/],
    ['x ⟦  ⟧', /hueco vacío/],
    ['x ⟦a ⟪b⟫⟧', /anidadas o cruzadas/],
    ['x ⟦a⟫', /anidadas o cruzadas/],
    ['x a⟧', /«⟧» sin su apertura/],
    ['x ⟪solo nivel 2⟫', /ningún hueco del nivel 1/],
    [`x ⟦${'a'.repeat(121)}⟧`, /más de 120 caracteres/],
    ['x ⟦/* nota */⟧', /hueco vacío \(o solo un comentario\)/],
  ])('rechaza %j', (texto, error) => {
    expect(() => leerHuecos(texto)).toThrow(ErrorHuecos);
    expect(() => leerHuecos(texto)).toThrow(error);
  });

  it('un hueco de 120 caracteres justos es válido', () => {
    expect(leerHuecos(`x ⟦${'a'.repeat(120)}⟧`).cantidad[1]).toBe(1);
  });

  it('huecosDe exige que sin marcas sea el archivo real, con la primera línea distinta', () => {
    expect(() => huecosDe('a\nb ⟦c⟧\n', 'a\nb c\n')).not.toThrow();
    expect(() => huecosDe('a\nb ⟦c⟧\n', 'a\nb d\n')).toThrow(/línea 2: .*«b c» frente a «b d»/);
    expect(() => huecosDe('a ⟦b⟧\n', 'a b\nmás\n')).toThrow(/línea 2/);
  });
});

describe('archivos de huecos de cpp/', () => {
  it('el de Nodo.cpp coincide con el archivo real y tiene huecos de los dos niveles', () => {
    expect(tieneHuecos(RUTA, 'Nodo.cpp')).toBe(true);
    expect(tieneHuecos(RUTA, 'main.cpp')).toBe(false);
    expect(tieneHuecos(RUTA, 'meta.json')).toBe(false);
    const h = leerHuecosDe(RUTA, 'Nodo.cpp');
    expect(sinMarcas(h)).toBe(leerArchivo(RUTA, 'Nodo.cpp').replace(/\n$/, ''));
    expect(h.cantidad[1]).toBeGreaterThan(0);
    expect(h.cantidad[2]).toBeGreaterThan(0);
  });

  it.each([
    ['estructura-de-datos/00-bases/intercambio', 'Intercambio.cpp', 7, 4],
    ['estructura-de-datos/00-bases/arreglo-copia', 'Arreglo.cpp', 6, 6],
  ])('%s/%s: coincide con el real, con sus huecos por nivel', (ruta, archivo, n1, n2) => {
    const h = leerHuecosDe(ruta, archivo);
    expect(sinMarcas(h)).toBe(leerArchivo(ruta, archivo).replace(/\n$/, ''));
    expect(h.cantidad).toEqual({ 1: n1, 2: n2 });
    // Cada hueco acepta su propia respuesta, también escrita con corchetes.
    for (const segmentos of h.lineas) {
      for (const s of segmentos) {
        if (s.tipo !== 'hueco') continue;
        const aceptadas = formasAceptadas(s.respuesta);
        expect(revisarHueco(s.respuesta, aceptadas), s.respuesta).toBe('bien');
        if (s.respuesta.includes('*(')) {
          expect(revisarHueco(convertirExpresiones(s.respuesta), aceptadas), s.respuesta).toBe(
            'bien',
          );
        }
      }
    }
  });

  it('pedir los huecos de un archivo sin ellos, o no listado, detiene el build', () => {
    expect(() => leerHuecosDe(RUTA, 'main.cpp')).toThrow(/falta «main\.cpp\.huecos»/);
    expect(() => leerHuecosDe(RUTA, 'Otro.cpp')).toThrow(/no está en la lista/);
    expect(() => leerHuecosDe('../x/y', 'Nodo.cpp')).toThrow(/Ruta de ejercicio inválida/);
  });
});

describe('Huecos (build)', () => {
  let html = '';
  beforeAll(async () => {
    const contenedor = await AstroContainer.create();
    html = await contenedor.renderToString(Huecos, {
      props: { ejercicio: RUTA, archivo: 'Nodo.cpp' },
    });
  });
  const todas = () => etiquetas(html);

  it('sin estilos en línea; la parte viva nace oculta y la estática no', () => {
    expect(todas().filter((e) => e.atributos.has('style'))).toEqual([]);
    const vivo = todas().find((e) => e.atributos.has('data-huecos-vivo'));
    const estatico = todas().find((e) => e.atributos.has('data-huecos-estatico'));
    expect(vivo?.atributos.has('hidden')).toBe(true);
    expect(estatico?.atributos.has('hidden')).toBe(false);
  });

  it('nivel 1 y nivel 2: un campo con etiqueta por hueco, ids únicos, respuestas en dos formas', () => {
    const campos = todas().filter((e) => e.atributos.has('data-aceptadas') && e.nombre === 'input');
    // 4 del nivel 1 en su panel, y 4 + 4 en el del nivel 2.
    expect(campos).toHaveLength(12);
    const ids = campos.map((c) => c.atributos.get('id') ?? '');
    expect(new Set(ids).size).toBe(12);
    for (const id of ids) expect(html).toContain(`for="${id}"`);
    for (const c of campos) {
      expect(c.atributos.get('maxlength')).toBe('120');
      expect(c.atributos.get('autocomplete')).toBe('off');
      const aceptadas = (c.atributos.get('data-aceptadas') ?? '').split(' ');
      expect(revisarHueco(c.atributos.get('data-respuesta') ?? '', aceptadas)).toBe('bien');
    }
    expect(html).toContain('Hueco 1 de 4, línea 5');
    expect(html).toContain('Hueco 8 de 8, línea 22');
  });

  it('nivel 3: área de texto con etiqueta y las líneas esperadas', () => {
    const [area] = todas().filter((e) => e.nombre === 'textarea');
    const id = area?.atributos.get('id') ?? '';
    expect(html).toContain(`for="${id}"`);
    expect(area?.atributos.get('maxlength')).toBe('8000');
    const lineas = leerArchivo(RUTA, 'Nodo.cpp').replace(/\n$/, '').split('\n');
    const esperadas = todas().filter((e) => e.nombre === 'li' && e.atributos.has('data-aceptadas'));
    expect(esperadas).toHaveLength(lineas.length);
  });

  it('una ruta inválida o un archivo sin huecos detienen el build', async () => {
    const contenedor = await AstroContainer.create();
    await expect(
      contenedor.renderToString(Huecos, { props: { ejercicio: RUTA, archivo: 'main.cpp' } }),
    ).rejects.toThrow(/falta «main\.cpp\.huecos»/);
  });
});

describe('isla de práctica (reglas)', () => {
  const fuente = readFileSync('src/islands/practica.ts', 'utf8');

  it('solo textContent y atributos; no guarda nada ni toca la URL', () => {
    expect(fuente).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
    expect(fuente).not.toMatch(/localStorage|sessionStorage|storage\.ts|location|history\./);
  });

  it('corrige con src/lib/practica.ts (topes y recorrido lineal), sin regex propias', () => {
    expect(fuente).toContain("from '../lib/practica.ts'");
    expect(fuente).not.toMatch(/new RegExp|\.match\(|\.replace\(\//);
  });
});

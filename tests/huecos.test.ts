// Huecos: lector de `<archivo>.huecos`, comprobación contra el archivo real,
// componente del build y reglas de la isla de práctica.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Huecos from '../src/components/Huecos.astro';
import { etiquetas } from '../scripts/lib/dist.ts';
import { leerArchivo, leerHuecosDe, tieneHuecos } from '../src/lib/ejercicios-cpp.ts';
import { ErrorHuecos, huecosDe, leerHuecos, lineasConColor, sinMarcas } from '../src/lib/huecos.ts';
import { CLASE_TOKEN } from '../src/lib/tokenizador-cpp.ts';
import { funcionesParaPracticar } from '../src/lib/tramos-codigo.ts';
import { TOPES_PRACTICA } from '../src/lib/validation.ts';
import { revisarHueco } from '../src/lib/practica.ts';
import { formasAceptadas, lineasEsperadas } from '../src/lib/practica-build.ts';
import { aCorchetes, convertirExpresiones } from '../src/lib/notacion-cpp.ts';
import {
  camposDeNivel,
  esperadasDeVistas,
  separarFormas,
  unirFormas,
  type HuecoLeido,
} from '../src/lib/huecos-vivos.ts';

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

describe('lineasConColor', () => {
  const CLASES = new Set(Object.values(CLASE_TOKEN));
  const texto = (piezas: readonly { texto: string }[]) => piezas.map((p) => p.texto).join('');

  it('cada línea, unida, es la línea real; las clases son solo las del tokenizador', () => {
    for (const [ruta, archivo] of [
      [RUTA, 'Nodo.cpp'],
      ['estructura-de-datos/1-1-tda/fraccion', 'Fraccion.cpp'],
      ['estructura-de-datos/1-1-tda/vector', 'Vector.h'],
    ] as const) {
      const h = leerHuecosDe(ruta, archivo);
      const reales = sinMarcas(h).split('\n');
      lineasConColor(h).forEach((linea, i) => {
        expect(
          linea.partes.map((p) => texto(p.piezas)).join(''),
          `${archivo}:${String(i + 1)}`,
        ).toBe(reales[i]);
        for (const p of linea.partes) {
          for (const f of p.piezas) {
            if (f.clase !== undefined) expect(CLASES.has(f.clase), f.clase).toBe(true);
          }
        }
      });
    }
  });

  it('el color sale del archivo entero: un hueco dentro de una cadena o un comentario lo conserva', () => {
    const [linea] = lineasConColor(leerHuecos('x = "⟦ab⟧c"; // ⟪nota⟫ larga\n'));
    const huecos = linea?.partes.filter((p) => p.tipo === 'hueco') ?? [];
    expect(huecos.map((p) => p.piezas.map((f) => f.clase))).toEqual([['c-string'], ['c-comment']]);
    const [primero] = linea?.partes ?? [];
    expect(primero?.piezas.at(-1)).toEqual({ texto: '"', clase: 'c-string' });
  });

  it('la sangría de cada línea es la de lineas-cpp (par y con tope)', () => {
    const lineas = lineasConColor(leerHuecos('a;\n    ⟦b⟧;\n\tc;\n'));
    expect(lineas.map((l) => l.sangria)).toEqual([0, 4, 4]);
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

  it('cada hueco va una sola vez, en la estática, con sus respuestas; sin campos en el HTML', () => {
    const huecos = todas().filter((e) => e.atributos.has('data-hueco'));
    expect(huecos.map((h) => h.atributos.get('data-hueco'))).toEqual(
      leerHuecosDe(RUTA, 'Nodo.cpp').lineas.flatMap((l) =>
        l.flatMap((s) => (s.tipo === 'hueco' ? [String(s.nivel)] : [])),
      ),
    );
    // 4 de cada nivel.
    expect(huecos).toHaveLength(8);
    for (const h of huecos) {
      const aceptadas = separarFormas(h.atributos.get('data-aceptadas') ?? '');
      expect(revisarHueco(h.atributos.get('data-respuesta') ?? '', aceptadas)).toBe('bien');
    }
    expect(todas().filter((e) => e.atributos.get('class') === 'huecos__campo')).toEqual([]);
    // Los dos niveles traen su grupo con nombre, vacío: el código lo arma la isla.
    const grupos = todas().filter((e) => e.atributos.has('data-huecos-lineas'));
    expect(grupos.map((g) => g.atributos.get('aria-label'))).toEqual([
      'Nodo.cpp, nivel 1',
      'Nodo.cpp, nivel 2',
    ]);
    expect(html.match(/data-huecos-lineas[^>]*><\/div>/g)).toHaveLength(2);
  });

  it('el código completo va una sola vez (en las respuestas); la solución nace vacía', () => {
    expect(todas().filter((e) => e.atributos.get('class') === 'codigo')).toHaveLength(1);
    expect(html).toMatch(/data-solucion[^>]*><\/div>/);
  });

  it('nivel 3: área de texto con etiqueta, aviso y la revisión oculta', () => {
    const [area] = todas().filter((e) => e.nombre === 'textarea');
    const id = area?.atributos.get('id') ?? '';
    expect(html).toContain(`for="${id}"`);
    expect(area?.atributos.get('maxlength')).toBe('8000');
    // El aviso de lo que no importa, siempre a la vista y unido al área.
    expect(area?.atributos.get('aria-describedby')).toMatch(/-aviso$/);
    expect(html).toContain(
      'La sangría, los espacios, las líneas en blanco y los comentarios no importan',
    );
    // La revisión nace oculta, con «Colapsar» marcado.
    expect(
      todas()
        .find((e) => e.atributos.has('data-revision'))
        ?.atributos.has('hidden'),
    ).toBe(true);
    expect(
      todas()
        .find((e) => e.atributos.has('data-plegar'))
        ?.atributos.has('checked'),
    ).toBe(true);
  });

  it('nivel 3: el selector ofrece el archivo completo y cada función con su rango', () => {
    const lineas = leerArchivo(RUTA, 'Nodo.cpp').replace(/\n$/, '').split('\n');
    const opciones = todas().filter((e) => e.nombre === 'option');
    const funciones = funcionesParaPracticar(lineas);
    expect(funciones.length).toBeGreaterThanOrEqual(2);
    expect(opciones.map((o) => o.atributos.get('value'))).toEqual([
      '',
      ...funciones.map((f) => `${String(f.desde)}-${String(f.hasta)}`),
    ]);
    expect(opciones.slice(1).map((o) => o.atributos.get('data-nombre'))).toEqual(
      funciones.map((f) => f.etiqueta),
    );
    const selector = todas().find((e) => e.nombre === 'select');
    expect(html).toContain(`for="${selector?.atributos.get('id') ?? ''}"`);
  });

  it.each([
    ['estructura-de-datos/1-4-pilas/expresiones', 'Expresion.cpp'],
    ['estructura-de-datos/2-5-grafos/grafo-matriz', 'GrafoMatriz.cpp'],
  ])(
    'nivel 3 de %s: no cabe entero, así que solo ofrece sus funciones',
    async (ejercicio, archivo) => {
      const lineas = leerArchivo(ejercicio, archivo).replace(/\n$/, '').split('\n');
      expect(lineas.join('\n').length).toBeGreaterThan(TOPES_PRACTICA.memoria.caracteres);
      const contenedor = await AstroContainer.create();
      const propio = await contenedor.renderToString(Huecos, { props: { ejercicio, archivo } });
      const funciones = funcionesParaPracticar(lineas);
      const opciones = etiquetas(propio).filter((e) => e.nombre === 'option');
      expect(propio).not.toContain('Archivo completo');
      expect(opciones.map((o) => o.atributos.get('value'))).toEqual(
        funciones.map((f) => `${String(f.desde)}-${String(f.hasta)}`),
      );
      // El rótulo nombra desde el principio la función elegida, que es la primera.
      expect(propio.replace(/\s+/g, ' ')).toMatch(
        new RegExp(`data-que-nombre[^>]*> ?${archivo}: `),
      );
    },
  );

  it('el código va con color (clases c-…) y sus líneas se parten', () => {
    const clases = new Set(Object.values(CLASE_TOKEN));
    const conColor = todas().filter((e) =>
      clases.has(e.atributos.get('class')?.split(' ')[0] ?? ''),
    );
    expect(conColor.length).toBeGreaterThan(20);
    const lineas = todas().filter((e) =>
      (e.atributos.get('class') ?? '').includes('huecos__linea'),
    );
    expect(lineas.length).toBeGreaterThan(0);
    for (const l of lineas) expect(l.atributos.get('class')).toContain('linea-partida');
    // La sangría colgante, en las líneas que la llevan: la isla la copia de aquí.
    expect(
      lineas.filter((l) => l.atributos.get('data-sangria') !== undefined).length,
    ).toBeGreaterThan(0);
  });

  it('una ruta inválida o un archivo sin huecos detienen el build', async () => {
    const contenedor = await AstroContainer.create();
    await expect(
      contenedor.renderToString(Huecos, { props: { ejercicio: RUTA, archivo: 'main.cpp' } }),
    ).rejects.toThrow(/falta «main\.cpp\.huecos»/);
  });
});

describe('huecos vivos (lo que arma la isla)', () => {
  const huecos: HuecoLeido[] = [
    { nivel: 1, linea: 5, respuesta: '>', aceptadas: '>' },
    { nivel: 2, linea: 7, respuesta: 'a'.repeat(90), aceptadas: 'a' },
    { nivel: 1, linea: 7, respuesta: 'NULL', aceptadas: 'NULL nullptr' },
  ];

  it('nivel 1: solo los suyos, numerados entre ellos; el del nivel 2 queda como código', () => {
    expect(camposDeNivel(huecos, 1, 'h')).toEqual([
      {
        id: 'h-n1-h1',
        etiqueta: 'Hueco 1 de 2, línea 5',
        aceptadas: '>',
        respuesta: '>',
        tamano: 3,
      },
      undefined,
      {
        id: 'h-n1-h2',
        etiqueta: 'Hueco 2 de 2, línea 7',
        aceptadas: 'NULL nullptr',
        respuesta: 'NULL',
        tamano: 5,
      },
    ]);
  });

  it('nivel 2: todos, en orden, con ids propios y el ancho con tope', () => {
    const campos = camposDeNivel(huecos, 2, 'h');
    expect(campos.map((c) => c?.id)).toEqual(['h-n2-h1', 'h-n2-h2', 'h-n2-h3']);
    expect(campos.map((c) => c?.etiqueta)).toEqual([
      'Hueco 1 de 3, línea 5',
      'Hueco 2 de 3, línea 7',
      'Hueco 3 de 3, línea 7',
    ]);
    expect(campos[1]?.tamano).toBe(40);
  });

  it('las formas van y vuelven enteras, también con espacios dentro de una cadena', () => {
    for (const respuesta of ['" "', 'cout << " -> "', 'a[i] = NULL', '*(a + i)']) {
      const formas = formasAceptadas(respuesta);
      expect(separarFormas(unirFormas(formas)), respuesta).toEqual(formas);
      expect(revisarHueco(respuesta, separarFormas(unirFormas(formas))), respuesta).toBe('bien');
    }
  });

  it('las esperadas salen de las dos vistas, con su sangría; sin las mismas líneas, lanza', () => {
    const real = leerArchivo('estructura-de-datos/00-bases/arreglo-copia', 'Arreglo.cpp');
    const esperadas = esperadasDeVistas(real, aCorchetes(real));
    expect(esperadas).toEqual(lineasEsperadas(real));
    expect(esperadas.some((e) => e.aceptadas.length > 1)).toBe(true);
    expect(esperadas.map((e) => e.texto)).toEqual(
      real
        .replace(/\n$/, '')
        .split('\n')
        .map((l) => l.trim()),
    );
    expect(esperadasDeVistas('    x = NULL;\n', '    x = NULL;\n')).toEqual([
      { texto: 'x = NULL;', aceptadas: ['x=NULL;', 'x=nullptr;'], sangria: 4 },
    ]);
    expect(() => esperadasDeVistas('a;\nb;', 'a;')).toThrow(/mismas líneas/);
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

  it('pinta lo escrito con el tokenizador propio: solo clases de CLASE_TOKEN y texto', () => {
    expect(fuente).toContain("from '../lib/tokenizador-cpp.ts'");
    expect(fuente).toMatch(/CLASE_TOKEN\[token\.tipo\]/);
    // Ninguna clase ni estilo sale de lo escrito: className solo con constantes o CLASE_TOKEN.
    expect(fuente).not.toMatch(/\.style\b|setAttribute\('style'|setAttribute\('class'/);
  });

  it('cambiar de función quita la revisión anterior pero no lo escrito', () => {
    const cambio = fuente.slice(fuente.indexOf("selector?.addEventListener('change'"));
    const cuerpo = cambio.slice(0, cambio.indexOf('\n  });'));
    expect(cuerpo).toContain('limpiar()');
    expect(cuerpo).not.toMatch(/area\.value\s*=/);
    // limpiar() tampoco toca el área de texto.
    const limpiar = fuente.slice(fuente.indexOf('const limpiar'), fuente.indexOf('const dibujar'));
    expect(limpiar).not.toContain('area');
  });
});

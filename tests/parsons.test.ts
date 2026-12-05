// Problemas de Parsons (Hito 3.3 B): bloques sacados del archivo real, orden
// único (pares conmutables juntos o fijados por el curso), distractores que no
// están en el código, desorden determinista y la corrección de la isla.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { aCorchetes } from '../src/lib/notacion-cpp.ts';
import {
  BLOQUES_TOPE,
  corregirParsons,
  resumenParsons,
  subsecuenciaCreciente,
} from '../src/lib/parsons-evaluar.ts';
import {
  bienDesordenado,
  construirParsons,
  dependen,
  desordenar,
  efectosDe,
  largoCreciente,
  type DatosParsons,
} from '../src/lib/parsons.ts';

const ARREGLO: DatosParsons = {
  ejercicio: 'estructura-de-datos/00-bases/arreglo-copia',
  archivo: 'Arreglo.cpp',
  funcion: 'Arreglo& Arreglo::operator=(const Arreglo& otro) {',
  titulo: 'El operator= de Arreglo',
  consigna: 'Ordena el cuerpo.',
  juntar: [['datos = nuevo;', 'tam = otro.tam;']],
  ordenDelCurso: [{ antes: 'for (int i = 0; i < otro.tam; i++) {', despues: 'delete[] datos;' }],
  distractores: [
    { codigo: 'delete datos;', porque: 'Sin corchetes.' },
    { codigo: 'datos = otro.datos;', porque: 'Copia la dirección.' },
  ],
  explicacion: 'Copiar antes de liberar.',
};
const real = leerArchivo(ARREGLO.ejercicio, ARREGLO.archivo);
const construir = (datos: DatosParsons, texto = real) =>
  construirParsons(datos, texto, aCorchetes(texto), aCorchetes);

describe('construirParsons con Arreglo.cpp real', () => {
  const p = construir(ARREGLO);

  it('saca seis bloques del cuerpo, sin los comentarios de línea entera, y en su orden', () => {
    expect(p.solucion.map((b) => b.nombre)).toEqual([
      'if (this == &otro) {',
      'int* nuevo = new int[otro.tam];',
      'for (int i = 0; i < otro.tam; i++) {',
      'delete[] datos;',
      'datos = nuevo;',
      'return *this;',
    ]);
    expect(p.solucion.map((b) => b.lugar)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(p.solucion.flatMap((b) => b.punteros).some((l) => l.trim().startsWith('//'))).toBe(
      false,
    );
  });

  it('cada bloque es el texto del archivo, sin la sangría del cuerpo', () => {
    const lineas = real.split('\n');
    for (const b of p.solucion) {
      for (const l of b.punteros) {
        expect(lineas).toContain(`    ${l}`);
      }
    }
    expect(p.solucion[0]?.punteros).toEqual(['if (this == &otro) {', '    return *this;', '}']);
    expect(p.solucion[4]?.punteros).toEqual(['datos = nuevo;', 'tam = otro.tam;']);
  });

  it('trae la vista con corchetes de las mismas líneas (y la cabecera y el cierre fijos)', () => {
    const corchetes = p.solucion.flatMap((b) => b.corchetes).join('\n');
    expect(corchetes).toContain('nuevo[i] = otro.datos[i];');
    expect(p.cabecera.punteros).toBe(ARREGLO.funcion);
    expect(p.cierre).toBe('}');
  });

  it('el desorden tiene todos los bloques, es el mismo cada vez y está bien desordenado', () => {
    expect(p.desorden).toHaveLength(8);
    expect(new Set(p.desorden)).toEqual(new Set([...p.solucion, ...p.distractores]));
    expect(construir(ARREGLO).desorden.map((b) => b.nombre)).toEqual(
      p.desorden.map((b) => b.nombre),
    );
    expect(bienDesordenado(p.desorden.map((b) => b.lugar))).toBe(true);
  });

  it('los distractores llevan su porqué y su vista con corchetes', () => {
    expect(p.distractores.map((d) => [d.nombre, d.lugar, d.porque])).toEqual([
      ['delete datos;', null, 'Sin corchetes.'],
      ['datos = otro.datos;', null, 'Copia la dirección.'],
    ]);
  });
});

describe('construirParsons: orden único', () => {
  it('falla si dos sentencias conmutables no van juntas', () => {
    expect(() => construir({ ...ARREGLO, juntar: undefined })).toThrow(
      /«datos = nuevo;» y «tam = otro.tam;» podrían ir en cualquier orden/,
    );
  });

  it('falla si el curso no fija el orden de un par conmutable', () => {
    expect(() => construir({ ...ARREGLO, ordenDelCurso: undefined })).toThrow(
      /«for \(int i = 0; i < otro.tam; i\+\+\) \{» y «delete\[\] datos;»/,
    );
  });

  it('falla si ordenDelCurso nombra un par que no se puede conmutar (dato viejo)', () => {
    const datos = {
      ...ARREGLO,
      ordenDelCurso: [
        ...(ARREGLO.ordenDelCurso ?? []),
        {
          antes: 'int* nuevo = new int[otro.tam];',
          despues: 'for (int i = 0; i < otro.tam; i++) {',
        },
      ],
    };
    expect(() => construir(datos)).toThrow(/no es un par contiguo que se pueda conmutar/);
  });

  it('juntar exige sentencias del cuerpo, consecutivas y en orden', () => {
    expect(() =>
      construir({ ...ARREGLO, juntar: [['tam = otro.tam;', 'datos = nuevo;']] }),
    ).toThrow(/no son consecutivas/);
    expect(() => construir({ ...ARREGLO, juntar: [['datos = nuevo;', 'no existe;']] })).toThrow(
      /no son sentencias del cuerpo/,
    );
  });
});

describe('construirParsons: datos inválidos', () => {
  it('la cabecera debe estar una sola vez y terminar en «{»', () => {
    expect(() => construir({ ...ARREGLO, funcion: 'void noExiste() {' })).toThrow(/una sola vez/);
    expect(() => construir({ ...ARREGLO, funcion: 'int Arreglo::getTam() const' })).toThrow();
  });

  it('un distractor no puede estar en el código ni repetirse, y es una línea ASCII', () => {
    const con = (codigo: string) =>
      construir({ ...ARREGLO, distractores: [{ codigo, porque: 'x' }] });
    expect(() => con('delete[]   datos;')).toThrow(/sí está en el código/);
    expect(() => con('dátos = 0;')).toThrow(/ASCII/);
    expect(() => con('x'.repeat(81))).toThrow(/ASCII/);
    expect(() =>
      construir({
        ...ARREGLO,
        distractores: [...ARREGLO.distractores, { codigo: 'a;', porque: 'x' }],
      }),
    ).toThrow(/de 1 a 2 distractores/);
    expect(() => construir({ ...ARREGLO, distractores: [] })).toThrow(/de 1 a 2 distractores/);
  });

  it('rechaza tabuladores, comentarios /* */, poca sangría y demasiados o pocos bloques', () => {
    const fn = (cuerpo: string) => `int f() {\n${cuerpo}\n}\n`;
    const datos = { ...ARREGLO, funcion: 'int f() {', juntar: undefined, ordenDelCurso: undefined };
    expect(() => construir(datos, fn('\tint a = 0;'))).toThrow(/tabuladores/);
    expect(() => construir(datos, fn('    int a = 0; /* x */'))).toThrow(/comentario/);
    expect(() => construir(datos, fn('  int a = 0;'))).toThrow(/menos sangría/);
    expect(() => construir(datos, fn('    return 0;'))).toThrow(/de 3 a 8 bloques/);
    const nueve = Array.from({ length: 9 }, (_, i) => `    a = a + ${String(i)};`).join('\n');
    expect(() => construir(datos, fn(nueve))).toThrow(/de 3 a 8 bloques/);
  });

  it('dos bloques que empiezan igual no se distinguen', () => {
    const datos = { ...ARREGLO, funcion: 'int f() {', juntar: undefined, ordenDelCurso: undefined };
    expect(() =>
      construir(datos, 'int f() {\n    a = a + 1;\n    a = a + 1;\n    return a;\n}\n'),
    ).toThrow(/misma línea/);
  });
});

describe('efectosDe y dependen', () => {
  it('asignación, declaración, delete, incremento y llamada a método escriben', () => {
    expect([...efectosDe('datos = nuevo;').escribe]).toEqual(['datos']);
    expect([...efectosDe('int* nuevo = new int[otro.tam];').escribe]).toEqual(['nuevo']);
    expect([...efectosDe('delete[] datos;').escribe]).toEqual(['datos']);
    expect([...efectosDe('i++;').escribe]).toEqual(['i']);
    expect([...efectosDe('primero->setSig(segundo);').escribe]).toEqual(['primero']);
    expect([...efectosDe('this->tam = n;').escribe]).toEqual(['tam']);
    expect([...efectosDe('cout << x << endl;').escribe]).toContain('cout');
  });

  it('una comparación no escribe; los comentarios y las cadenas no cuentan', () => {
    expect([...efectosDe('if (a == b && c != d && e <= f) {').escribe]).toEqual([]);
    expect([...efectosDe('// datos = otro;').lee]).toEqual([]);
    expect([...efectosDe('x = "datos";').lee]).toEqual(['x']);
  });

  it('`datos` y `otro.datos` son nombres distintos; `a` y `a.b`, no', () => {
    expect(dependen(efectosDe('delete[] datos;'), efectosDe('x = otro.datos;'))).toBe(false);
    expect(dependen(efectosDe('a = 1;'), efectosDe('y = a.b;'))).toBe(true);
  });

  it('return, break, continue y throw no se mueven', () => {
    for (const corte of ['return x;', 'break;', 'continue;', 'throw 1;']) {
      expect(dependen(efectosDe(corte), efectosDe('y = 2;')), corte).toBe(true);
    }
  });
});

describe('desorden determinista', () => {
  const bloques = [0, 1, 2, 3, 4, 5, null, null].map((lugar) => ({ lugar }));

  it('misma clave, mismo desorden; otra clave, otro desorden', () => {
    const a = desordenar(bloques, 'uno').map((b) => b.lugar);
    expect(desordenar(bloques, 'uno').map((b) => b.lugar)).toEqual(a);
    expect(desordenar(bloques, 'dos').map((b) => b.lugar)).not.toEqual(a);
  });

  it('bienDesordenado: el primero no abre, nada queda tras su anterior, a lo sumo la mitad en orden', () => {
    expect(bienDesordenado([0, 2, 1])).toBe(false);
    expect(bienDesordenado([2, 0, 1])).toBe(false);
    expect(bienDesordenado([3, 1, null, 0, 2])).toBe(true);
    expect(bienDesordenado([null, null])).toBe(false);
    expect(largoCreciente([3, 1, 0, 2])).toBe(2);
  });

  it('lanza si no hay forma de desordenar', () => {
    expect(() => desordenar([{ lugar: 0 }], 'uno')).toThrow(/no se pudo desordenar/);
  });
});

describe('corregirParsons (isla)', () => {
  const b = (lugar: number | null, descartado = false) => ({ lugar, descartado });

  it('en orden y con los distractores descartados: completo', () => {
    const c = corregirParsons([b(0), b(null, true), b(1), b(2)]);
    expect(c.completo).toBe(true);
    expect(c.veredictos).toEqual(['bien', 'bien', 'bien', 'bien']);
    expect(resumenParsons(c)).toMatch(/^✓ Ordenado/);
  });

  it('marca solo lo que sobra de la subsecuencia ordenada más larga', () => {
    const c = corregirParsons([b(1), b(2), b(3), b(0)]);
    expect(c.veredictos).toEqual(['bien', 'bien', 'bien', 'fuera']);
    expect(c.fuera).toBe(1);
  });

  it('distractor en el código: sobra; bloque real descartado: falta', () => {
    const c = corregirParsons([b(0), b(null), b(1, true), b(2)]);
    expect(c.veredictos).toEqual(['bien', 'sobra', 'falta', 'bien']);
    expect(resumenParsons(c)).toBe(
      '✗ Todavía no: 1 que no va, 1 que sí va. Las demás ya están bien.',
    );
  });

  it('lanza con un estado incoherente o fuera de tope', () => {
    expect(() => corregirParsons([])).toThrow();
    expect(() => corregirParsons([b(0), b(0)])).toThrow(/sin repetir/);
    expect(() => corregirParsons([b(1)])).toThrow(/de 0 a n - 1/);
    expect(() => corregirParsons(Array.from({ length: BLOQUES_TOPE + 1 }, (_, i) => b(i)))).toThrow(
      /fuera de rango/,
    );
  });

  it('subsecuenciaCreciente devuelve índices de una subsecuencia creciente más larga', () => {
    expect([...subsecuenciaCreciente([2, 0, 1, 3])].sort()).toEqual([1, 2, 3]);
    expect(subsecuenciaCreciente([]).size).toBe(0);
  });
});

describe('isla de Parsons', () => {
  const fuente = readFileSync('src/islands/parsons.ts', 'utf8');

  it('corrige con src/lib/parsons-evaluar.ts y solo escribe texto', () => {
    expect(fuente).toContain("from '../lib/parsons-evaluar.ts'");
    expect(fuente).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML/);
  });

  it('valida los lugares que lee del HTML y lanza si falta una pieza', () => {
    expect(fuente).toMatch(/LUGAR\.test/);
    expect(fuente).toMatch(/throw new Error\('Parsons: faltan partes/);
  });
});

describe('Parsons.astro: qué cara se ve', () => {
  const css = readFileSync('src/components/Parsons.astro', 'utf8').split('<style>')[1] ?? '';
  const bloque = (cabecera: string): string => {
    const inicio = css.indexOf(cabecera);
    expect(inicio, cabecera).toBeGreaterThan(-1);
    const resto = css.slice(inicio + cabecera.length);
    return resto.slice(0, resto.search(/\n {2}\}\n/));
  };

  it('base: la viva oculta; con JS (y sin data-sin-isla), la viva y sin la estática', () => {
    expect(css).toMatch(/\.parsons__vivo \{\s*display: none;/);
    const conJs = bloque('@media (scripting: enabled) {');
    expect(conJs).toMatch(
      /\.parsons:not\(\[data-sin-isla\]\) \.parsons__vivo \{\s*display: block;/,
    );
    expect(conJs).toMatch(/\.parsons:not\(\[data-sin-isla\]\) \.parsons__estatico,/);
  });

  it('al imprimir, la estática (con el mismo selector, así gana a la de JS)', () => {
    const impresion = bloque('@media print {');
    expect(impresion).toMatch(
      /\.parsons:not\(\[data-sin-isla\]\) \.parsons__vivo \{\s*display: none;/,
    );
    expect(impresion).toMatch(/\.parsons:not\(\[data-sin-isla\]\) \.parsons__estatico,/);
    expect(css.indexOf('@media print {')).toBeGreaterThan(
      css.indexOf('@media (scripting: enabled) {'),
    );
  });

  it('al imprimir, el código en tinta sobre papel (sin fondo ink)', () => {
    const final = css.slice(css.lastIndexOf('@media print {'));
    expect(final).toMatch(
      /\.parsons__codigo \{[^}]*background: none;[^}]*color: var\(--color-text-dark\);/,
    );
    expect(final).toMatch(/\.parsons__codigo :global\(span\) \{\s*color: inherit;/);
  });

  it('la carga perezosa vuelve a la estática si la isla falla', () => {
    expect(readFileSync('src/components/Parsons.astro', 'utf8')).toMatch(
      /el\.dataset\['sinIsla'\] = '';/,
    );
  });
});

describe('efectosDe: casos que no deben crear dependencias de más', () => {
  it('dos lecturas del mismo nombre no dependen', () => {
    expect(dependen(efectosDe('x = a;'), efectosDe('y = a;'))).toBe(false);
  });

  it('el índice se lee, no se escribe: v[i] = 0 y *(p + i) = 0 escriben v y p', () => {
    expect([...efectosDe('v[i] = 0;').escribe]).toEqual(['v']);
    expect([...efectosDe('*(p + i) = 0;').escribe]).toEqual(['p']);
    expect(dependen(efectosDe('v[i] = 0;'), efectosDe('w[i] = 1;'))).toBe(false);
  });

  it('a = b = c escribe a y b; los literales numéricos no aportan nombres', () => {
    expect([...efectosDe('a = b = c;').escribe].sort()).toEqual(['a', 'b']);
    expect([...efectosDe('x = 1e5 + 0x1F;').lee]).toEqual(['x']);
  });

  it('un getter (get…) solo lee su objeto; otro método lo escribe', () => {
    expect([...efectosDe('n = aux->getSig();').escribe]).toEqual(['n']);
    expect([...efectosDe('aux->setSig(b);').escribe]).toEqual(['aux']);
  });
});

describe('sentencias del cuerpo: else, catch y do-while', () => {
  const datos: DatosParsons = {
    ...ARREGLO,
    funcion: 'int f(int a) {',
    juntar: undefined,
    ordenDelCurso: undefined,
  };

  it('un else en su propia línea sigue a su if (no abre otro bloque)', () => {
    const texto = [
      'int f(int a) {',
      '    int r = 0;',
      '    if (a > 0) {',
      '        r = a;',
      '    }',
      '    else {',
      '        r = -a;',
      '    }',
      '    return r;',
      '}',
      '',
    ].join('\n');
    const p = construir(datos, texto);
    expect(p.solucion.map((b) => b.nombre)).toEqual(['int r = 0;', 'if (a > 0) {', 'return r;']);
    expect(p.solucion[1]?.punteros).toContain('else {');
  });

  it('el while de un do va con su do', () => {
    const texto = [
      'int f(int a) {',
      '    int r = 0;',
      '    do {',
      '        r = r + a;',
      '    }',
      '    while (r < 10);',
      '    return r;',
      '}',
      '',
    ].join('\n');
    expect(construir(datos, texto).solucion.map((b) => b.nombre)).toEqual([
      'int r = 0;',
      'do {',
      'return r;',
    ]);
  });
});

describe('desorden de Arreglo.cpp (fijo de un build a otro)', () => {
  it('es exactamente este orden', () => {
    expect(construir(ARREGLO).desorden.map((b) => b.nombre)).toEqual([
      'datos = nuevo;',
      'datos = otro.datos;',
      'for (int i = 0; i < otro.tam; i++) {',
      'return *this;',
      'int* nuevo = new int[otro.tam];',
      'delete[] datos;',
      'delete datos;',
      'if (this == &otro) {',
    ]);
  });
});

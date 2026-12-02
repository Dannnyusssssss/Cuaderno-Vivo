// Corrección de la práctica: normalización lineal sin regex sobre el texto del
// lector, las dos notaciones, topes y entradas hostiles.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { formasAceptadas, lineasEsperadas } from '../src/lib/practica-build.ts';
import { formasPorLinea, normalizar, revisarHueco, revisarMemoria } from '../src/lib/practica.ts';
import { TOPES_PRACTICA, validarTextoPractica } from '../src/lib/validation.ts';

const RUTA = 'estructura-de-datos/00-bases/nodo-cadena';

describe('normalizar', () => {
  it.each([
    ['  int  aux = *(a + i) ;', 'intaux=*(a+i);'],
    ['x\t=\r\n1;', 'x=1;'],
    ['x = 1; // comentario', 'x=1;'],
    ['x /* nota */ = 1;', 'x=1;'],
    ['x = 1; /* sin cerrar', 'x=1;'],
    ['cout << "a  b // c";', 'cout<<"a  b // c";'],
    ["char c = ' ';", "charc=' ';"],
    ['s = "comilla \\" y //";  // fin', 's="comilla \\" y //";'],
    ['x = 1;', 'x=1;'],
    ['', ''],
    ['   ', ''],
  ])('%j → %j', (entrada, esperado) => {
    expect(normalizar(entrada)).toBe(esperado);
  });

  it('una cadena sin cerrar termina en el fin de línea (no se traga el resto)', () => {
    expect(normalizar('x = "abc\ny = 2;')).toBe('x="abc\ny=2;');
  });

  it('no usa expresiones regulares (el texto del lector se recorre carácter a carácter)', () => {
    const fuente = readFileSync('src/lib/practica.ts', 'utf8');
    expect(fuente).not.toMatch(/new RegExp|\.replace\(|\.match\(|\.test\(|\.split\(\//);
  });

  it('es lineal: 1 millón de caracteres en poco tiempo', () => {
    const enorme = 'a /* b */ "c" // d\n'.repeat(55_000);
    const inicio = performance.now();
    normalizar(enorme);
    expect(performance.now() - inicio).toBeLessThan(1000);
  });
});

describe('revisarHueco', () => {
  const aceptadas = formasAceptadas('*(a + i)');

  it('acepta las dos notaciones y no le importan los espacios', () => {
    expect(aceptadas).toEqual(['*(a+i)', 'a[i]']);
    for (const escrito of ['*(a + i)', '*(a+i)', 'a[i]', ' a [ i ] ']) {
      expect(revisarHueco(escrito, aceptadas), escrito).toBe('bien');
    }
  });

  it('vacío, mal escrito, demasiado largo o de otro tipo', () => {
    expect(revisarHueco('', aceptadas)).toBe('vacio');
    expect(revisarHueco('   ', aceptadas)).toBe('vacio');
    expect(revisarHueco('// a[i]', aceptadas)).toBe('vacio');
    expect(revisarHueco('a[j]', aceptadas)).toBe('mal');
    expect(revisarHueco('*a + i', aceptadas)).toBe('mal');
    expect(revisarHueco('a[i]'.padEnd(500, ' '), aceptadas)).toBe('mal');
    expect(revisarHueco('a[i]\nb', aceptadas)).toBe('mal');
    expect(revisarHueco(undefined, aceptadas)).toBe('vacio');
    expect(revisarHueco(42, aceptadas)).toBe('vacio');
  });

  it('entradas hostiles no rompen nada y nunca aciertan por accidente', () => {
    for (const hostil of ['\0', '<img src=x onerror=alert(1)>', '‮[i]a', '😀', '"', "'"]) {
      expect(revisarHueco(hostil, aceptadas), hostil).toBe('mal');
    }
  });
});

describe('revisarMemoria', () => {
  const archivo = leerArchivo(RUTA, 'Nodo.cpp');
  const esperadas = lineasEsperadas(archivo);

  it('las llaves solas, las vacías y los comentarios no cuentan', () => {
    const neutras = esperadas.filter((l) => l.aceptadas.length === 0).map((l) => l.texto);
    expect(neutras.every((t) => ['', '{', '}', '};'].includes(t))).toBe(true);
  });

  it('el archivo entero, en cualquier orden y con otros espacios, acierta todo', () => {
    const desordenado = archivo
      .split('\n')
      .reverse()
      .map((l) => `  ${l.trim()}   `)
      .join('\n');
    const r = revisarMemoria(desordenado, esperadas);
    expect(r.error).toBeUndefined();
    expect(r.bien).toBe(r.total);
    expect(r.total).toBeGreaterThan(5);
  });

  it('marca las líneas que faltan o están mal', () => {
    const sinUna = archivo.replace('sig = siguiente;', 'sig = sig;');
    const r = revisarMemoria(sinUna, esperadas);
    expect(r.bien).toBe(r.total - 1);
    expect(r.lineas.find((l) => l.estado === 'mal')?.texto).toBe('sig = siguiente;');
  });

  it('acepta la notación con corchetes línea por línea', () => {
    const esperadasPunteros = lineasEsperadas('int x = *(a + i);\n');
    expect(esperadasPunteros[0]?.aceptadas).toEqual(['intx=*(a+i);', 'intx=a[i];']);
    expect(revisarMemoria('int x = a[i];', esperadasPunteros).bien).toBe(1);
  });

  it('vacío: nada acertado; demasiado largo o con demasiadas líneas: error y nada se corrige', () => {
    expect(revisarMemoria('', esperadas).bien).toBe(0);
    const largo = revisarMemoria('x'.repeat(TOPES_PRACTICA.memoria.caracteres + 1), esperadas);
    expect(largo.error).toMatch(/demasiado largo/);
    expect(largo.lineas).toEqual([]);
    const lineas = revisarMemoria('\n'.repeat(TOPES_PRACTICA.memoria.lineas), esperadas);
    expect(lineas.error).toMatch(/demasiadas líneas/);
  });
});

/** Une líneas con salto de línea (más legible que escribir \n en cada texto). */
const L = (...lineas: string[]) => lineas.join('\n');

describe('correcciones de la revisión', () => {
  it('nivel 3: una línea repetida en el archivo hay que escribirla tantas veces', () => {
    const esperadas = lineasEsperadas(L('delete aux;', 'x = 1;', 'delete aux;', ''));
    expect(revisarMemoria(L('delete aux;', 'x = 1;'), esperadas)).toMatchObject({
      bien: 2,
      total: 3,
    });
    expect(revisarMemoria(L('delete aux;', 'delete aux;', 'x = 1;'), esperadas).bien).toBe(3);
  });

  it('un comentario de varias líneas no cuenta como código, ni en el archivo ni en lo escrito', () => {
    expect(formasPorLinea(L('a;', '/* uno', '  b = 2;', '*/ c;', 'd; // x', 'e;'))).toEqual([
      'a;',
      '',
      '',
      'c;',
      'd;',
      'e;',
    ]);
    const esperadas = lineasEsperadas(L('x = 1;', '/*', '  y = 2;', '*/', ''));
    // «x = 1;» se escribe igual en las dos notaciones: una sola forma aceptada.
    expect(esperadas.map((l) => l.aceptadas.length)).toEqual([1, 0, 0, 0]);
    expect(revisarMemoria(L('/* x = 1;', '*/'), lineasEsperadas('x = 1;')).bien).toBe(0);
  });

  it('con NULL también vale nullptr (palabra entera), en los huecos y en el nivel 3', () => {
    expect(formasAceptadas('NULL')).toEqual(['NULL', 'nullptr']);
    expect(formasAceptadas('NULLA')).toEqual(['NULLA']);
    expect(revisarHueco('nullptr', formasAceptadas('NULL'))).toBe('bien');
    expect(revisarMemoria('sig = nullptr;', lineasEsperadas('sig = NULL;')).bien).toBe(1);
  });

  it('bordes exactos de los topes', () => {
    const justo = 'x'.repeat(TOPES_PRACTICA.hueco.caracteres);
    expect(revisarHueco(justo, [justo])).toBe('bien');
    const lineas = '\n'.repeat(TOPES_PRACTICA.memoria.lineas - 1);
    expect(revisarMemoria(lineas, []).error).toBeUndefined();
    expect(revisarMemoria(`${lineas}\n`, []).error).toMatch(/demasiadas líneas/);
  });
});

describe('validarTextoPractica', () => {
  it('topes de caracteres y de líneas; solo texto', () => {
    expect(validarTextoPractica('abc', TOPES_PRACTICA.hueco)).toEqual({ ok: true, valor: 'abc' });
    expect(validarTextoPractica('a\nb', TOPES_PRACTICA.hueco).ok).toBe(false);
    expect(validarTextoPractica(null, TOPES_PRACTICA.hueco).ok).toBe(false);
    expect(validarTextoPractica({ length: 1 }, TOPES_PRACTICA.hueco).ok).toBe(false);
    const justo = 'x'.repeat(TOPES_PRACTICA.hueco.caracteres);
    expect(validarTextoPractica(justo, TOPES_PRACTICA.hueco).ok).toBe(true);
    expect(validarTextoPractica(`${justo}x`, TOPES_PRACTICA.hueco).ok).toBe(false);
  });
});

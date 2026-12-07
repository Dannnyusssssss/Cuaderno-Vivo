// Corrección de la práctica: normalización lineal sin regex sobre el texto del
// lector, las dos notaciones, topes y entradas hostiles.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { formasAceptadas, lineasEsperadas } from '../src/lib/practica-build.ts';
import {
  formasPorLinea,
  normalizar,
  plegarFilas,
  revisarHueco,
  revisarMemoria,
  type FilaRevision,
} from '../src/lib/practica.ts';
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

describe('revisarMemoria (nivel 3: en orden, sin efecto dominó)', () => {
  const archivo = leerArchivo(RUTA, 'Nodo.cpp');
  const esperadas = lineasEsperadas(archivo);
  const unir = (...l: string[]) => l.join('\n');
  /** Estados de las filas que cuentan o sobran (sin las neutras). */
  const estados = (filas: readonly FilaRevision[]) =>
    filas.filter((f) => f.estado !== 'neutra').map((f) => f.estado);

  it('las llaves solas, las vacías y los comentarios no cuentan', () => {
    const neutras = esperadas.filter((l) => l.aceptadas.length === 0).map((l) => l.texto);
    expect(neutras.every((t) => ['', '{', '}', '};'].includes(t))).toBe(true);
  });

  it('el archivo entero con otra sangría, otros espacios y líneas en blanco de más acierta todo', () => {
    const escrito = archivo
      .split('\n')
      .map((l) => `    ${l.trim()}   \n`)
      .join('\n');
    const r = revisarMemoria(escrito, esperadas);
    expect(r.error).toBeUndefined();
    expect(r.total).toBeGreaterThan(5);
    expect(r).toMatchObject({ bien: r.total, conError: 0, faltan: 0, deMas: 0 });
    // Una fila por línea del archivo, en orden, con su número real.
    expect(r.filas.map((f) => f.numero)).toEqual(esperadas.map((_, i) => i + 1));
  });

  it('el orden importa: el archivo al revés no acierta todo', () => {
    const alReves = archivo.split('\n').reverse().join('\n');
    expect(revisarMemoria(alReves, esperadas).bien).toBeLessThan(esperadas.length / 2);
  });

  it('olvidar una línea solo marca esa: el resto sigue bien (sin efecto dominó)', () => {
    const e = lineasEsperadas(unir('a = 1;', 'b = 2;', 'c = 3;', 'd = 4;', 'e = 5;'));
    const r = revisarMemoria(unir('a = 1;', 'c = 3;', 'd = 4;', 'e = 5;'), e);
    expect(estados(r.filas)).toEqual(['bien', 'falta', 'bien', 'bien', 'bien']);
    expect(r).toMatchObject({ bien: 4, total: 5, faltan: 1, conError: 0, deMas: 0 });
  });

  it('una línea de más se marca aparte, detrás de la anterior, sin mover las demás', () => {
    const e = lineasEsperadas(unir('a = 1;', 'b = 2;', 'c = 3;'));
    const r = revisarMemoria(unir('a = 1;', 'z = 9;', 'b = 2;', 'c = 3;'), e);
    expect(r.filas.map((f) => [f.estado, f.escrita])).toEqual([
      ['bien', 'a = 1;'],
      ['sobra', 'z = 9;'],
      ['bien', 'b = 2;'],
      ['bien', 'c = 3;'],
    ]);
    expect(r).toMatchObject({ bien: 3, deMas: 1 });
    // Una línea de más antes de todas va al principio.
    expect(
      revisarMemoria(unir('z = 9;', 'a = 1;'), lineasEsperadas('a = 1;')).filas[0],
    ).toMatchObject({
      estado: 'sobra',
      numero: 0,
    });
  });

  it('una línea mal escrita en su sitio es «mal» y guarda lo que escribió', () => {
    const sinUna = archivo.replace('sig = siguiente;', 'sig = sig;');
    const r = revisarMemoria(sinUna, esperadas);
    expect(r.bien).toBe(r.total - 1);
    const mal = r.filas.filter((f) => f.estado === 'mal');
    expect(mal).toHaveLength(1);
    expect(mal[0]?.escrita).toBe('sig = sig;');
    expect(esperadas[mal[0]?.esperada ?? -1]?.texto).toBe('sig = siguiente;');
  });

  it('dos líneas cambiadas de orden: una queda bien y la otra se marca, no las dos', () => {
    const e = lineasEsperadas(unir('a = 1;', 'b = 2;', 'c = 3;'));
    const r = revisarMemoria(unir('b = 2;', 'a = 1;', 'c = 3;'), e);
    expect(r.bien).toBe(2);
    expect(r.faltan + r.conError).toBe(1);
  });

  it('una línea repetida en el archivo hay que escribirla tantas veces como aparece', () => {
    const e = lineasEsperadas(unir('delete aux;', 'x = 1;', 'delete aux;', ''));
    expect(revisarMemoria(unir('delete aux;', 'x = 1;'), e)).toMatchObject({ bien: 2, total: 3 });
    expect(revisarMemoria(unir('delete aux;', 'x = 1;', 'delete aux;'), e).bien).toBe(3);
  });

  it('por función: solo cuenta el rango y los números son los del archivo real', () => {
    const e = lineasEsperadas(
      unir('int f() {', '  return 1;', '}', 'int g() {', '  return 2;', '}'),
    );
    const r = revisarMemoria(unir('int g() {', 'return 2;', '}'), e, { desde: 4, hasta: 6 });
    expect(r).toMatchObject({ bien: 2, total: 2, deMas: 0 });
    expect(r.filas.map((f) => f.numero)).toEqual([4, 5, 6]);
    // Escribir la otra función en ese rango: todo de más o faltante, nada «bien».
    expect(
      revisarMemoria(unir('int f() {', 'return 1;', '}'), e, { desde: 4, hasta: 6 }).bien,
    ).toBe(0);
    // Un rango fuera del archivo se recorta.
    expect(revisarMemoria('', e, { desde: 5, hasta: 99 }).total).toBe(1);
  });

  it('acepta la notación con corchetes línea por línea', () => {
    const esperadasPunteros = lineasEsperadas('int x = *(a + i);\n');
    expect(esperadasPunteros[0]?.aceptadas).toEqual(['intx=*(a+i);', 'intx=a[i];']);
    expect(revisarMemoria('int x = a[i];', esperadasPunteros).bien).toBe(1);
  });

  it('vacío: todo falta; demasiado largo o con demasiadas líneas: error y nada se corrige', () => {
    const vacio = revisarMemoria('', esperadas);
    expect(vacio).toMatchObject({ bien: 0, faltan: vacio.total });
    const largo = revisarMemoria('x'.repeat(TOPES_PRACTICA.memoria.caracteres + 1), esperadas);
    expect(largo.error).toMatch(/demasiado largo/);
    expect(largo.filas).toEqual([]);
    const lineas = revisarMemoria('\n'.repeat(TOPES_PRACTICA.memoria.lineas), esperadas);
    expect(lineas.error).toMatch(/demasiadas líneas/);
  });

  it('texto hostil: HTML y caracteres raros son solo texto que no coincide', () => {
    const r = revisarMemoria(
      unir('<img src=x onerror=alert(1)>', '‮}; drop', 'sig = siguiente;'),
      esperadas,
    );
    expect(r.error).toBeUndefined();
    expect(r.filas.find((f) => f.escrita?.startsWith('<img'))?.estado).toMatch(/mal|sobra/);
    expect(r.bien).toBe(1);
  });

  it('un rango sin líneas que cuenten no se revisa (nunca «0 de 0» como acierto)', () => {
    const e = lineasEsperadas(unir('int f() {', '}', '// nota', 'x = 1;'));
    expect(revisarMemoria('', e, { desde: 2, hasta: 3 }).error).toMatch(/no tiene líneas/);
    expect(revisarMemoria('x = 1;', e, { desde: 4, hasta: 2 }).error).toMatch(/no tiene líneas/);
    expect(revisarMemoria('x = 1;', e, { desde: 50, hasta: 60 }).error).toMatch(/no tiene líneas/);
    expect(revisarMemoria('x', lineasEsperadas('}\n')).error).toMatch(/no tiene líneas/);
  });

  it('líneas de más antes de la primera, con rango: van al principio del rango', () => {
    const e = lineasEsperadas(unir('a = 1;', 'b = 2;', 'c = 3;'));
    const r = revisarMemoria(unir('z = 9;', 'c = 3;'), e, { desde: 3, hasta: 3 });
    expect(r.filas.map((f) => [f.estado, f.numero])).toEqual([
      // Número de la línea tras la que va (la anterior al rango): solo ordena.
      ['sobra', 2],
      ['bien', 3],
    ]);
  });

  it('en un tramo con más escritas que esperadas: «mal» en orden y el resto «sobra»', () => {
    const e = lineasEsperadas(unir('a = 1;', 'b = 2;', 'c = 3;'));
    const r = revisarMemoria(unir('a = 1;', 'x = 0;', 'y = 0;', 'c = 3;'), e);
    expect(r.filas.map((f) => [f.estado, f.escrita])).toEqual([
      ['bien', 'a = 1;'],
      ['mal', 'x = 0;'],
      ['sobra', 'y = 0;'],
      ['bien', 'c = 3;'],
    ]);
  });

  it('en un tramo con más esperadas que escritas: «mal» en orden y el resto «falta»', () => {
    const e = lineasEsperadas(unir('a = 1;', 'b = 2;', 'c = 3;', 'd = 4;'));
    const r = revisarMemoria(unir('a = 1;', 'x = 0;', 'd = 4;'), e);
    expect(estados(r.filas)).toEqual(['bien', 'mal', 'falta', 'bien']);
    expect(r).toMatchObject({ conError: 1, faltan: 1, deMas: 0 });
  });

  it('solo líneas de más (nada coincide y hay más escritas): todas «mal» o «sobra»', () => {
    const e = lineasEsperadas(unir('a = 1;', 'b = 2;'));
    const r = revisarMemoria(unir('x;', 'y;', 'z;'), e);
    expect(r).toMatchObject({ bien: 0, conError: 2, faltan: 0, deMas: 1 });
  });

  it('en el tope (300 líneas contra el archivo más largo) responde rápido', () => {
    const largo = leerArchivo('estructura-de-datos/1-1-tda/vector', 'Vector.h');
    const e = lineasEsperadas(largo);
    const escrito = Array.from(
      { length: TOPES_PRACTICA.memoria.lineas - 1 },
      (_, i) => `x${String(i)};`,
    ).join('\n');
    const inicio = performance.now();
    const r = revisarMemoria(escrito, e);
    expect(performance.now() - inicio).toBeLessThan(200);
    expect(r.deMas + r.conError).toBe(TOPES_PRACTICA.memoria.lineas - 1);
  });
});

describe('plegarFilas', () => {
  const fila = (estado: FilaRevision['estado'], i: number): FilaRevision => ({
    estado,
    numero: i + 1,
    esperada: i,
  });
  const filas = (...e: FilaRevision['estado'][]) => e.map((x, i) => fila(x, i));

  it('deja una línea de contexto arriba y abajo de cada error y pliega lo demás', () => {
    const f = filas(
      'bien',
      'bien',
      'bien',
      'bien',
      'mal',
      'bien',
      'bien',
      'bien',
      'bien',
      'neutra',
    );
    expect(plegarFilas(f)).toEqual([
      { tipo: 'pliegue', desde: 0, hasta: 2 },
      { tipo: 'fila', indice: 3 },
      { tipo: 'fila', indice: 4 },
      { tipo: 'fila', indice: 5 },
      { tipo: 'pliegue', desde: 6, hasta: 9 },
    ]);
  });

  it('un tramo de menos de 3 filas no se pliega', () => {
    const f = filas('bien', 'bien', 'falta', 'bien', 'bien', 'sobra', 'bien');
    expect(plegarFilas(f).every((e) => e.tipo === 'fila')).toBe(true);
  });

  it('sin errores, todo es un pliegue; sin filas, nada', () => {
    expect(plegarFilas(filas('bien', 'neutra', 'bien'))).toEqual([
      { tipo: 'pliegue', desde: 0, hasta: 2 },
    ]);
    expect(plegarFilas([])).toEqual([]);
  });

  it('cada fila aparece una sola vez, a la vista o en un pliegue', () => {
    const f = filas('mal', 'bien', 'bien', 'bien', 'bien', 'bien', 'falta', 'bien');
    const cubiertas = plegarFilas(f).flatMap((e) =>
      e.tipo === 'fila'
        ? [e.indice]
        : Array.from({ length: e.hasta - e.desde + 1 }, (_, k) => e.desde + k),
    );
    expect(cubiertas).toEqual(f.map((_, i) => i));
  });
});

/** Une líneas con salto de línea (más legible que escribir \n en cada texto). */
const L = (...lineas: string[]) => lineas.join('\n');

describe('correcciones de la revisión', () => {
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
    const una = lineasEsperadas('x = 1;');
    expect(revisarMemoria(lineas, una).error).toBeUndefined();
    expect(revisarMemoria(`${lineas}\n`, una).error).toMatch(/demasiadas líneas/);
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

// Pila de expresiones (Hito 5 A): borde de validación, tokenizador propio,
// infija → postfija y prefija, evaluación de postfija y paréntesis. Con entradas
// hostiles, un fuzz determinista de 2000 cadenas (que además compara contra un
// evaluador de referencia) y un test de tiempo con entradas largas.
import { describe, expect, it } from 'vitest';
import {
  EJEMPLOS,
  PESTANAS,
  TAREAS,
  TOPES_EXPRESION,
  comprobarInfija,
  operar,
  recorrerExpresion,
  recorridoDeEjemplo,
  tareaDe,
  tokenizar,
  type Operador,
  type Recorrido,
  type Tarea,
} from '../src/engines/expresiones.ts';
import {
  MAX_CARACTERES_EXPRESION,
  codigoUnicode,
  validarExpresion,
  type ModoExpresion,
} from '../src/lib/validation.ts';

const recorrer = (texto: unknown, tarea: Tarea): Recorrido => {
  const r = recorrerExpresion(texto, tarea);
  if (!r.ok) throw new Error(`no válida: ${r.error}`);
  return r.valor;
};
const fallo = (texto: unknown, tarea: Tarea): string => {
  const r = recorrerExpresion(texto, tarea);
  if (r.ok) throw new Error(`se esperaba un error con ${JSON.stringify(texto)}`);
  return r.error;
};
const resultado = (texto: string, tarea: Tarea) => recorrer(texto, tarea).resultado.texto;

describe('validarExpresion (borde: tipo, tope, lista blanca por modo)', () => {
  const modos: ModoExpresion[] = ['infija', 'postfija', 'parentesis'];

  it.each(modos)('%s: rechaza lo que no es texto', (modo) => {
    for (const x of [undefined, null, 5, {}, [], ['a'], true, Symbol('a')]) {
      expect(validarExpresion(x, modo).ok).toBe(false);
    }
  });

  it('el tope de 60 va antes de recorrer (un texto enorme no se analiza)', () => {
    expect(validarExpresion('a'.repeat(MAX_CARACTERES_EXPRESION), 'parentesis').ok).toBe(true);
    const r = validarExpresion(`${'a'.repeat(1_000_000)}<`, 'infija');
    expect(r).toEqual({
      ok: false,
      error: 'Es demasiado larga: como máximo 60 caracteres (tiene 1000001).',
    });
  });

  it('vacía o solo espacios: pide una expresión', () => {
    expect(validarExpresion('', 'infija')).toEqual({ ok: false, error: 'Escribe una expresión.' });
    expect(validarExpresion('     ', 'postfija')).toEqual({
      ok: false,
      error: 'Escribe una expresión.',
    });
  });

  it('dice qué tecla usar con los signos tipográficos', () => {
    expect(fallo('a − b', 'postfija')).toBe('«−» (posición 3) no se admite: usa el guion -.');
    expect(fallo('a × b', 'postfija')).toBe('«×» (posición 3) no se admite: usa el asterisco *.');
    expect(fallo('8 ÷ 2', 'postfija')).toBe('«÷» (posición 3) no se admite: usa la barra /.');
    expect(fallo('“a”', 'postfija')).toBe(
      '«“» (posición 1) no se admite: escribe la expresión sin comillas.',
    );
    expect(fallo('a – b', 'postfija')).toContain('usa el guion -');
  });

  it('nombra lo invisible, de control o de otro alfabeto como U+XXXX (nunca tal cual)', () => {
    expect(codigoUnicode(0x200b)).toBe('U+200B');
    for (const [c, nombre] of [
      ['​', 'U+200B'],
      ['‮', 'U+202E'],
      ['\u0000', 'U+0000'],
      ['\t', 'U+0009'],
      ['\n', 'U+000A'],
      [' ', 'U+00A0'],
      ['﻿', 'U+FEFF'],
      ['😀', 'U+1F600'],
      ['\ud800', 'U+D800'],
      ['а', 'U+0430'], // a cirílica
    ] as const) {
      const e = fallo(`a ${c} b`, 'postfija');
      expect(e).toContain(`El carácter ${nombre} (posición 3)`);
      expect(e).not.toContain(c);
    }
  });

  it('letras con tilde: lo dice; HTML y signos raros: no se admiten', () => {
    expect(fallo('á + b', 'postfija')).toBe(
      '«á» (posición 1) no se admite: usa letras sin tilde ni ñ.',
    );
    expect(fallo('a + <b', 'postfija')).toMatch(
      /^«<» \(posición 5\) no se admite\. Letras sueltas/,
    );
    for (const x of [
      '<script>',
      'a&b',
      'a;b',
      'a=b',
      'a%b',
      'a.b',
      'a,b',
      '`a`',
      'a\\b',
      '$a',
      '#a',
      '@a',
      '!a',
    ]) {
      expect(recorrerExpresion(x, 'postfija').ok, x).toBe(false);
    }
  });

  it('por modo: evaluar solo números y operadores; paréntesis y conversión, también letras y ( ) [ ] { }', () => {
    expect(fallo('2 a +', 'evaluar')).toBe(
      '«a» (posición 3): para evaluar hacen falta números; una letra no tiene valor.',
    );
    expect(fallo('(2 3 +)', 'evaluar')).toBe('«(» (posición 1): la postfija no lleva paréntesis.');
    expect(recorrerExpresion('{ a * [ b + (c - d) ] }', 'postfija').ok).toBe(true);
    expect(recorrerExpresion('{ a * [ b + (c - d) ] }', 'parentesis').ok).toBe(true);
  });

  it('un modo desconocido es un error de programación (lanza)', () => {
    expect(() => validarExpresion('a', 'otro' as ModoExpresion)).toThrow();
    expect(() => recorrerExpresion('a', 'otra' as Tarea)).toThrow();
  });
});

describe('tokenizador propio', () => {
  it('parte números (de 0 a 999), letras sueltas, operadores y paréntesis con su posición', () => {
    const r = tokenizar('12+ab*(007)');
    expect(r.ok && r.valor.map((t) => [t.tipo, t.texto, t.posicion])).toEqual([
      ['numero', '12', 1],
      ['operador', '+', 3],
      ['letra', 'a', 4],
      ['letra', 'b', 5],
      ['operador', '*', 6],
      ['abre', '(', 7],
      ['numero', '7', 8],
      ['cierra', ')', 11],
    ]);
  });

  it('un número de 4 cifras o más es un error', () => {
    expect(tokenizar('1000')).toEqual({
      ok: false,
      error:
        'El número que empieza en la posición 1 tiene más de 3 cifras: usa números de 0 a 999.',
    });
    expect(tokenizar('99999999999999999999').ok).toBe(false);
  });

  it(`tope de ${String(TOPES_EXPRESION.simbolos)} símbolos`, () => {
    expect(tokenizar('1+'.repeat(15).slice(0, 29)).ok).toBe(true);
    const r = tokenizar('1+'.repeat(16));
    expect(r.ok).toBe(false);
  });

  it('defensivo: lo que no está en la lista blanca no se interpreta', () => {
    expect(tokenizar('a<b').ok).toBe(false);
    expect(tokenizar('١').ok).toBe(false); // dígito arábigo
  });
});

describe('sintaxis de la infija', () => {
  const error = (t: string) => {
    const tokens = tokenizar(t);
    if (!tokens.ok) return tokens.error;
    const r = comprobarInfija(tokens.valor);
    return r.ok ? '' : r.error;
  };

  it('sin menos unario: dice cómo escribirlo', () => {
    for (const t of ['-5', 'a * -b', '(-a)', '- a']) {
      expect(error(t), t).toMatch(/Sin signo menos delante de un número: escribe \(0 - 5\)\./);
    }
  });

  it('operadores repetidos, operandos seguidos, al final o al principio', () => {
    expect(error('a + * b')).toBe('Falta un operando antes de «*» (posición 5).');
    expect(error('a ++ b')).toBe('Falta un operando antes de «+» (posición 4).');
    expect(error('* a')).toBe('Falta un operando antes de «*» (posición 1).');
    expect(error('a b')).toBe('Falta un operador entre «a» y «b» (posición 3).');
    expect(error('2(a)')).toBe('Falta un operador antes de «(» (posición 2).');
    expect(error('a +')).toBe('Falta un operando al final, después de «+» (posición 3).');
  });

  it('paréntesis sin cerrar, sin abrir, cruzados, vacíos y demasiado hondos', () => {
    expect(error('(a + b')).toBe('Falta cerrar «(» (posición 1).');
    expect(error('a + b)')).toBe('«)» (posición 6) cierra y no hay nada abierto.');
    expect(error('[a + b)')).toBe('«)» (posición 7) no cierra a «[» (posición 1): cierra a «(».');
    expect(error('a + ()')).toMatch(/encierran nada/);
    expect(error(`${'('.repeat(10)}a${')'.repeat(10)}`)).toBe('');
    expect(error(`${'('.repeat(11)}a${')'.repeat(11)}`)).toMatch(/como máximo 10/);
  });
});

describe('infija → postfija y prefija', () => {
  const casos: [string, string, string][] = [
    ['a + b * (c - d)', 'a b c d - * +', '+ a * b - c d'],
    ['a + b * c - d', 'a b c * + d -', '- + a * b c d'],
    ['a - b - c', 'a b - c -', '- - a b c'],
    ['a / b * c', 'a b / c *', '* / a b c'],
    ['a ^ b ^ c', 'a b c ^ ^', '^ a ^ b c'],
    ['a ^ b ^ c * d', 'a b c ^ ^ d *', '* ^ a ^ b c d'],
    ['(a + b) * (c + d)', 'a b + c d + *', '* + a b + c d'],
    ['{ a * [ b + (c - d) ] }', 'a b c d - + *', '* a + b - c d'],
    ['12 + 3 * 400', '12 3 400 * +', '+ 12 * 3 400'],
    ['a', 'a', 'a'],
  ];

  it.each(casos)('%s → %s | %s', (infija, postfija, prefija) => {
    expect(resultado(infija, 'postfija')).toBe(`Postfija: ${postfija}`);
    expect(resultado(infija, 'prefija')).toBe(`Salida invertida → prefija: ${prefija}`);
  });

  it('la tabla del ejemplo de clase: una fila por símbolo y la del final', () => {
    const r = recorrer('a + b * (c - d)', 'postfija');
    expect(r.filas.map((f) => [f.simbolo, f.pila.join(' '), f.columna])).toEqual([
      ['a', '', 'a'],
      ['+', '+', 'a'],
      ['b', '+', 'a b'],
      ['*', '+ *', 'a b'],
      ['(', '+ * (', 'a b'],
      ['c', '+ * (', 'a b c'],
      ['-', '+ * ( -', 'a b c'],
      ['d', '+ * ( -', 'a b c d'],
      [')', '+ *', 'a b c d -'],
      ['fin', '', 'a b c d - * +'],
    ]);
    expect(r.filas[6]?.mensaje).toBe(
      '«-» es un operador y en la cima hay «(»: dentro de un paréntesis no se saca nada, así que se apila.',
    );
  });

  it('prefija: se lee de derecha a izquierda con «(» y «)» cambiados', () => {
    const r = recorrer('a + b * (c - d)', 'prefija');
    expect(r.filas[0]).toMatchObject({ simbolo: ')→(', pila: ['('] });
    expect(r.filas[0]?.mensaje).toMatch(/^Se lee de derecha a izquierda/);
    expect(r.filas[4]).toMatchObject({ simbolo: '(→)', pila: [], columna: 'd c -' });
    expect(r.filas.at(-1)?.mensaje).toContain('La salida se invierte: + a * b - c d.');
  });
});

describe('evaluar postfija (enteros, como int en C++)', () => {
  it('suma, resta, producto, división entera hacia cero y ^ por la derecha', () => {
    expect(resultado('6 2 3 + * 4 -', 'evaluar')).toBe('Resultado: 26');
    expect(resultado('7 2 /', 'evaluar')).toBe('Resultado: 3');
    expect(resultado('0 7 - 2 /', 'evaluar')).toBe('Resultado: -3');
    expect(resultado('0 1 - 5 /', 'evaluar')).toBe('Resultado: 0'); // -0 se escribe 0
    expect(resultado('2 3 2 ^ ^', 'evaluar')).toBe('Resultado: 512');
    expect(resultado('0 0 ^', 'evaluar')).toBe('Resultado: 1');
    expect(resultado('999 999 *', 'evaluar')).toBe('Resultado: 998001');
  });

  it('operar: la cuenta de cada operador con sus límites', () => {
    expect(operar(-7, '/', 2)).toEqual({ ok: true, valor: -3 });
    expect(operar(1, '/', 0)).toEqual({ ok: false, motivo: 'división entre cero' });
    expect(operar(2, '^', 10)).toEqual({ ok: false, motivo: 'el exponente va de 0 a 9' });
    expect(operar(2, '^', -1).ok).toBe(false);
    expect(operar(999, '^', 9)).toEqual({ ok: false, motivo: 'el resultado pasa de 999 999' });
    expect(operar(999_999, '+', 1).ok).toBe(false);
  });

  it('división entre cero: la fila del error dice por qué y el resultado dónde se detiene', () => {
    const r = recorrer('8 4 4 - /', 'evaluar');
    expect(r.filas).toHaveLength(5);
    expect(r.filas[4]).toMatchObject({
      simbolo: '/',
      columna: '✗ 8 / 0: división entre cero',
      error: true,
    });
    expect(r.resultado).toEqual({
      ok: false,
      texto: '✗ No se puede dividir entre cero: la evaluación se detiene en el paso 5.',
    });
  });

  it('faltan o sobran números', () => {
    expect(resultado('+', 'evaluar')).toBe(
      '✗ «+» necesita dos números y en la pila no hay ninguno: la evaluación se detiene en el paso 1.',
    );
    expect(resultado('2 +', 'evaluar')).toMatch(/solo hay uno/);
    expect(resultado('1 2', 'evaluar')).toBe(
      '✗ Sobran números: falta un operador (quedan 2 en la pila).',
    );
  });

  it('demasiado grande: se detiene', () => {
    expect(resultado('999 999 * 999 *', 'evaluar')).toBe(
      '✗ 998001 * 999: el resultado pasa de 999 999: la evaluación se detiene en el paso 5.',
    );
  });
});

describe('paréntesis balanceados', () => {
  it('balanceados, cruzados, sin abrir y sin cerrar', () => {
    expect(resultado('{ a * [ b + (c - d) ] }', 'parentesis')).toBe(
      '✓ Están balanceados: la pila termina vacía.',
    );
    expect(resultado('( [ ) ]', 'parentesis')).toBe('✗ No están balanceados: «)» no cierra a «[».');
    expect(resultado('a )', 'parentesis')).toBe(
      '✗ No están balanceados: «)» (posición 3) cierra y no hay nada abierto.',
    );
    expect(resultado('( ( a + b )', 'parentesis')).toBe(
      '✗ No están balanceados: falta cerrar «(».',
    );
    expect(resultado('a + b', 'parentesis')).toBe('✓ Están balanceados: la pila termina vacía.');
  });

  it('la fila del error es la última, con su porqué', () => {
    const r = recorrer('( [ ) ]', 'parentesis');
    expect(r.filas).toHaveLength(3);
    expect(r.filas[2]).toMatchObject({
      columna: '✗ cierra «)» pero en la cima está «[»',
      error: true,
    });
  });

  it('topes: 10 abiertos a la vez y 30 paréntesis', () => {
    expect(recorrerExpresion('('.repeat(10), 'parentesis').ok).toBe(true);
    expect(fallo('('.repeat(11), 'parentesis')).toMatch(/como máximo 10/);
    expect(fallo('()'.repeat(16), 'parentesis')).toMatch(/como máximo 30/);
  });
});

describe('ejemplos del bloque', () => {
  it.each(PESTANAS)('%s: tres ejemplos válidos y sin errores de entrada', (p) => {
    expect(EJEMPLOS[p]).toHaveLength(3);
    for (const e of EJEMPLOS[p]) {
      expect(e.expresion.length).toBeLessThanOrEqual(MAX_CARACTERES_EXPRESION);
      const tareas =
        p === 'convertir' ? [tareaDe(p, false), tareaDe(p, true)] : [tareaDe(p, false)];
      for (const t of tareas) expect(() => recorridoDeEjemplo(e.expresion, t)).not.toThrow();
    }
  });

  it('un ejemplo inválido detiene el build', () => {
    expect(() => recorridoDeEjemplo('a +', 'postfija')).toThrow(/Ejemplo de expresión inválido/);
  });
});

// ---------------------------------------------------------------------------
// Fuzz determinista

/** Generador pseudoaleatorio con semilla (mulberry32): mismas cadenas en cada corrida. */
function generador(semilla: number): () => number {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Evaluador de referencia de un árbol (otra forma de hacer la cuenta, sin pila). */
type Arbol = number | { o: Operador; a: Arbol; b: Arbol };
function valorDe(t: Arbol): number | undefined {
  if (typeof t === 'number') return t;
  const a = valorDe(t.a);
  if (a === undefined) return undefined;
  const b = valorDe(t.b);
  if (b === undefined) return undefined;
  const r = operar(a, t.o, b);
  return r.ok ? r.valor : undefined;
}
/** Prefija evaluada de derecha a izquierda (para comprobar la conversión). */
function evaluarPrefija(texto: string): number | undefined {
  const pila: number[] = [];
  for (const s of texto.split(' ').reverse()) {
    if (['+', '-', '*', '/', '^'].includes(s)) {
      const a = pila.pop();
      const b = pila.pop();
      if (a === undefined || b === undefined) return undefined;
      const r = operar(a, s as Operador, b);
      if (!r.ok) return undefined;
      pila.push(r.valor);
    } else pila.push(Number(s));
  }
  return pila.length === 1 ? pila[0] : undefined;
}

describe('fuzz determinista (2000 cadenas)', () => {
  const ALFABETO = [
    ...Array.from('abcxyz0123456789'),
    ...Array.from('+-*/^'),
    ...Array.from('()[]{}'),
    ' ',
    ' ',
    '<',
    '>',
    '&',
    '"',
    '−',
    '×',
    '​',
    '‮',
    '😀',
    'ñ',
    '\t',
  ];

  it('nunca lanza: devuelve un recorrido acotado o un error con texto', () => {
    const azar = generador(20261206);
    let validas = 0;
    for (let k = 0; k < 2000; k += 1) {
      const largo = Math.floor(azar() * 70);
      let texto = '';
      for (let i = 0; i < largo; i += 1)
        texto += ALFABETO[Math.floor(azar() * ALFABETO.length)] ?? '';
      for (const tarea of TAREAS) {
        const r = recorrerExpresion(texto, tarea);
        if (!r.ok) {
          expect(r.error.length).toBeGreaterThan(0);
          expect(r.error.length).toBeLessThan(300);
          // Lo invisible o de otro alfabeto nunca vuelve tal cual en el mensaje.
          for (const c of ['​', '‮', '😀', '\t']) expect(r.error).not.toContain(c);
          continue;
        }
        validas += 1;
        expect(r.valor.filas.length).toBeGreaterThan(0);
        expect(r.valor.filas.length).toBeLessThanOrEqual(TOPES_EXPRESION.simbolos + 1);
        expect(r.valor.filas.filter((f) => f.error === true).length).toBeLessThanOrEqual(1);
        for (const f of r.valor.filas)
          expect(f.pila.length).toBeLessThanOrEqual(TOPES_EXPRESION.simbolos);
      }
    }
    expect(validas).toBeGreaterThan(50);
  });

  it('infijas de números al azar: evaluar su postfija y su prefija da lo mismo que el árbol', () => {
    const azar = generador(7);
    const OPS: Operador[] = ['+', '-', '*', '/', '^'];
    const arbol = (hondo: number): Arbol =>
      hondo === 0 || azar() < 0.3
        ? Math.floor(azar() * 10)
        : {
            o: OPS[Math.floor(azar() * OPS.length)] ?? '+',
            a: arbol(hondo - 1),
            b: arbol(hondo - 1),
          };
    // Con paréntesis en cada subexpresión y, a veces, con los tres tipos.
    const escribir = (t: Arbol): string => {
      if (typeof t === 'number') return String(t);
      const par = (['()', '[]', '{}'] as const)[Math.floor(azar() * 3)] ?? '()';
      return `${par.charAt(0)}${escribir(t.a)} ${t.o} ${escribir(t.b)}${par.charAt(1)}`;
    };
    let comparadas = 0;
    for (let k = 0; k < 2000; k += 1) {
      const t = arbol(3);
      const infija = escribir(t);
      const postfija = recorrerExpresion(infija, 'postfija');
      if (!postfija.ok) {
        // Solo por los topes: más de 60 caracteres o de 30 símbolos.
        expect(postfija.error).toMatch(/como máximo/);
        continue;
      }
      const textoPost = postfija.valor.resultado.texto.replace('Postfija: ', '');
      const evaluada = recorrerExpresion(textoPost, 'evaluar');
      const esperado = valorDe(t);
      if (!evaluada.ok) {
        expect(evaluada.error).toMatch(/como máximo/);
        continue;
      }
      comparadas += 1;
      expect(evaluada.valor.resultado.ok, infija).toBe(esperado !== undefined);
      if (esperado !== undefined)
        expect(evaluada.valor.resultado.texto, infija).toBe(`Resultado: ${String(esperado)}`);
      const prefija = recorrer(infija, 'prefija').resultado.texto.replace(
        'Salida invertida → prefija: ',
        '',
      );
      expect(evaluarPrefija(prefija), infija).toBe(esperado);
    }
    expect(comparadas).toBeGreaterThan(500);
  });
});

describe('fuzz sin paréntesis: prioridad y asociatividad contra un analizador de referencia', () => {
  /** Precedencia por escalada (otra forma de hacerlo, recursiva): ^ por la derecha. */
  function referencia(fichas: readonly string[]): number | undefined {
    let k = 0;
    const PRI: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
    const expr = (minimo: number): number | undefined => {
      let izq: number | undefined = Number(fichas[k++]);
      for (;;) {
        const o = fichas[k];
        if (o === undefined || (PRI[o] ?? 0) < minimo || izq === undefined) return izq;
        k += 1;
        const der = expr(o === '^' ? (PRI[o] ?? 0) : (PRI[o] ?? 0) + 1);
        if (der === undefined) return undefined;
        const r = operar(izq, o as Operador, der);
        izq = r.ok ? r.valor : undefined;
      }
    };
    return expr(1);
  }

  it('2000 infijas sin paréntesis: su postfija evaluada da lo mismo', () => {
    const azar = generador(1206);
    const OPS = ['+', '-', '*', '/', '^'];
    let ok = 0;
    for (let n = 0; n < 2000; n += 1) {
      const largo = 1 + Math.floor(azar() * 6);
      const fichas = [String(Math.floor(azar() * 10))];
      for (let i = 0; i < largo; i += 1)
        fichas.push(OPS[Math.floor(azar() * OPS.length)] ?? '+', String(Math.floor(azar() * 10)));
      const infija = fichas.join(' ');
      const post = recorrer(infija, 'postfija').resultado.texto.replace('Postfija: ', '');
      const evaluada = recorrer(post, 'evaluar').resultado;
      const esperado = referencia(fichas);
      expect(evaluada.ok, infija).toBe(esperado !== undefined);
      if (esperado !== undefined) {
        ok += 1;
        expect(evaluada.texto, infija).toBe(`Resultado: ${String(esperado)}`);
      }
      const pre = recorrer(infija, 'prefija').resultado.texto.replace(
        'Salida invertida → prefija: ',
        '',
      );
      expect(evaluarPrefija(pre), infija).toBe(esperado);
    }
    expect(ok).toBeGreaterThan(1000);
  });
});

describe('tiempo con entradas largas', () => {
  it('las peores de 60 caracteres se recorren rápido (sin retroceso ni crecimiento)', () => {
    const peores = [
      '('.repeat(10) + 'a' + ')'.repeat(10) + ' + a'.repeat(9),
      'a ^ '.repeat(14) + 'a',
      '9 '.repeat(29) + '+',
      '1 '.repeat(15) + '+ '.repeat(14),
      '{[('.repeat(3) + ')]}'.repeat(3) + '()'.repeat(9),
      'a'.repeat(60),
      '1'.repeat(60),
      ' '.repeat(59) + 'a',
      '-'.repeat(60),
    ];
    const inicio = performance.now();
    for (let k = 0; k < 300; k += 1) {
      for (const p of peores) for (const tarea of TAREAS) recorrerExpresion(p, tarea);
    }
    // 300 × 9 × 4 = 10 800 recorridos; generoso para no fallar en una máquina lenta.
    expect(performance.now() - inicio).toBeLessThan(3000);
  });
});

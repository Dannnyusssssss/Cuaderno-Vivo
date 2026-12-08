// El C++ de las expresiones (1.4) y el motor de la página no divergen: cada
// expresión que leen los casos de expresiones, parentesis y calculadora da, en la
// salida esperada del caso (la que check:cpp exige al programa), el mismo
// resultado que recorrerExpresion: la misma postfija y prefija, el mismo valor y
// el mismo veredicto (acepta o rechaza). Los topes del C++ son los del motor.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { recorrerExpresion, TOPES_EXPRESION, type Tarea } from '../src/engines/expresiones.ts';
import {
  carpetaEjercicio,
  leerArchivo,
  leerMeta,
  listarEjercicios,
} from '../src/lib/ejercicios-cpp.ts';
import { lexemas } from '../src/lib/uml.ts';
import { MAX_CARACTERES_EXPRESION } from '../src/lib/validation.ts';

const BASE = 'estructura-de-datos/1-4-pilas';

/** Las líneas de la salida esperada de cada caso del ejercicio. */
function salidas(ejercicio: string): { caso: string; lineas: string[] }[] {
  const ruta = `${BASE}/${ejercicio}`;
  return leerMeta(ruta).casos.map((c) => ({
    caso: `${ejercicio}, caso ${c.id}`,
    lineas: readFileSync(join(carpetaEjercicio(ruta), 'casos', `${c.id}.salida.txt`), 'utf8')
      .split('\n')
      .map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l)),
  }));
}

/** Lo que sigue a la marca en la línea, o undefined si no la tiene. */
function tras(linea: string, marca: string): string | undefined {
  const k = linea.indexOf(marca);
  return k < 0 ? undefined : linea.slice(k + marca.length);
}

/** El resultado del motor (lo que sigue a «: »), o null si rechaza la entrada o la cuenta falla. */
function motor(expresion: string, tarea: Tarea): string | null {
  const r = recorrerExpresion(expresion, tarea);
  if (!r.ok || !r.valor.resultado.ok) return null;
  const texto = r.valor.resultado.texto;
  return texto.slice(texto.lastIndexOf(': ') + 2);
}

/**
 * Cada expresión leída (la línea con la marca) con las líneas que la siguen. La
 * marca se busca sin el espacio final: si un editor recorta el de una línea vacía
 * («Infija leida:»), esa expresión no se pierde en silencio.
 */
function bloques(ejercicio: string, marca: string) {
  return salidas(ejercicio).flatMap(({ caso, lineas }) =>
    lineas.flatMap((linea, k) => {
      const resto = tras(linea, marca);
      if (resto === undefined) return [];
      const expresion = resto.startsWith(' ') ? resto.slice(1) : resto;
      return [{ donde: `${caso}, «${expresion}»`, expresion, despues: lineas.slice(k + 1, k + 4) }];
    }),
  );
}

/** ¿Alguna expresión tiene un número con ceros a la izquierda («007»)? El motor lo escribe 7. */
function conCeroDelante(expresiones: readonly string[]): boolean {
  const cifra = (c: string) => c >= '0' && c <= '9';
  return expresiones.some((e) => {
    for (let i = 0; i < e.length; i += 1) {
      if (e.charAt(i) === '0' && cifra(e.charAt(i + 1)) && !cifra(e.charAt(i - 1))) return true;
    }
    return false;
  });
}

const ERROR = /^Error: \S/;

describe('expresiones: conversor y evaluador', () => {
  it('cada infija leída da la misma postfija y prefija que el motor, o los dos la rechazan', () => {
    const leidas = bloques('expresiones', 'Infija leida: ');
    let validas = 0;
    for (const { donde, expresion, despues } of leidas) {
      const postfija = motor(expresion, 'postfija');
      const prefija = motor(expresion, 'prefija');
      expect(postfija === null, donde).toBe(prefija === null);
      if (postfija === null) {
        expect(despues[0], donde).toMatch(ERROR);
      } else {
        validas += 1;
        expect(despues[0], donde).toBe(`Postfija: ${postfija}`);
        expect(despues[1], donde).toBe(`Prefija: ${prefija ?? ''}`);
      }
    }
    expect(validas).toBeGreaterThanOrEqual(5);
    expect(leidas.length - validas).toBeGreaterThanOrEqual(5);
    // El borde que ya divergió una vez (007 → 7) sigue en los casos.
    expect(conCeroDelante(leidas.map((l) => l.expresion))).toBe(true);
  });

  it('cada postfija leída da el mismo valor que el motor, o los dos fallan', () => {
    const leidas = bloques('expresiones', 'Postfija leida: ');
    let validas = 0;
    for (const { donde, expresion, despues } of leidas) {
      const valor = motor(expresion, 'evaluar');
      if (valor === null) expect(despues[0], donde).toMatch(ERROR);
      else {
        validas += 1;
        expect(despues[0], donde).toBe(`Resultado: ${valor}`);
      }
    }
    expect(validas).toBeGreaterThanOrEqual(4);
    expect(leidas.length - validas).toBeGreaterThanOrEqual(5);
  });
});

describe('parentesis: verificador', () => {
  it('cada texto leído tiene el mismo veredicto que el motor', () => {
    const leidas = bloques('parentesis', 'Texto leido: ');
    let balanceados = 0;
    for (const { donde, expresion, despues } of leidas) {
      if (motor(expresion, 'parentesis') === null) {
        expect(despues[0], donde).toMatch(/^No balanceados: \S/);
      } else {
        balanceados += 1;
        expect(despues[0], donde).toBe('Balanceados.');
      }
    }
    expect(balanceados).toBeGreaterThanOrEqual(3);
    expect(leidas.length - balanceados).toBeGreaterThanOrEqual(5);
  });
});

describe('calculadora: los tres pasos, cada uno como el motor', () => {
  it('paréntesis, postfija y resultado coinciden con el motor y se detiene en el mismo paso', () => {
    const leidas = bloques('calculadora', 'Expresion leida: ');
    const pasos = { parentesis: 0, postfija: 0, valor: 0, resultado: 0 };
    for (const { donde, expresion, despues } of leidas) {
      if (motor(expresion, 'parentesis') === null) {
        pasos.parentesis += 1;
        expect(despues[0], donde).toMatch(/^Parentesis: \S/);
        expect(despues[0], donde).not.toBe('Parentesis: balanceados.');
        continue;
      }
      expect(despues[0], donde).toBe('Parentesis: balanceados.');
      const postfija = motor(expresion, 'postfija');
      if (postfija === null) {
        pasos.postfija += 1;
        expect(despues[1], donde).toMatch(ERROR);
        continue;
      }
      expect(despues[1], donde).toBe(`Postfija: ${postfija}`);
      const valor = motor(postfija, 'evaluar');
      if (valor === null) {
        pasos.valor += 1;
        expect(despues[2], donde).toMatch(ERROR);
      } else {
        pasos.resultado += 1;
        expect(despues[2], donde).toBe(`Resultado: ${valor}`);
      }
    }
    // Hay casos que se detienen en cada paso y casos que llegan al resultado,
    // con los bordes atados al motor: línea vacía, 31 símbolos, tabulador, 0 ^ 0 y 007.
    expect(pasos.parentesis).toBeGreaterThanOrEqual(2);
    const expresiones = leidas.map((l) => l.expresion);
    expect(expresiones).toContain('');
    expect(expresiones).toContain('0 ^ 0');
    expect(expresiones.some((e) => e.includes('\t'))).toBe(true);
    expect(conCeroDelante(expresiones)).toBe(true);
    expect(pasos.postfija).toBeGreaterThanOrEqual(2);
    expect(pasos.valor).toBeGreaterThanOrEqual(3);
    expect(pasos.resultado).toBeGreaterThanOrEqual(4);
  });
});

describe('los topes del C++ son los del motor', () => {
  /** El valor de `const int NOMBRE = n;` en el archivo. */
  function constante(ejercicio: string, archivo: string, nombre: string): number {
    const texto = leerArchivo(`${BASE}/${ejercicio}`, archivo);
    const linea = texto.split('\n').find((l) => l.startsWith(`const int ${nombre} = `));
    if (linea === undefined) throw new Error(`${ejercicio}/${archivo}: falta ${nombre}`);
    return Number(linea.slice(`const int ${nombre} = `.length, linea.indexOf(';')));
  }

  it.each(['expresiones', 'calculadora'])('%s/Expresion.h', (ejercicio) => {
    expect(constante(ejercicio, 'Expresion.h', 'MAX_CARACTERES')).toBe(MAX_CARACTERES_EXPRESION);
    expect(constante(ejercicio, 'Expresion.h', 'MAX_SIMBOLOS')).toBe(TOPES_EXPRESION.simbolos);
    expect(constante(ejercicio, 'Expresion.h', 'MAX_ABIERTOS')).toBe(TOPES_EXPRESION.profundidad);
    expect(constante(ejercicio, 'Expresion.h', 'MAX_VALOR')).toBe(TOPES_EXPRESION.valor);
    expect(constante(ejercicio, 'Expresion.h', 'MAX_EXPONENTE')).toBe(TOPES_EXPRESION.exponente);
  });

  it('parentesis/Parentesis.h y el tope de paréntesis de la calculadora', () => {
    expect(constante('parentesis', 'Parentesis.h', 'MAX_CARACTERES')).toBe(
      MAX_CARACTERES_EXPRESION,
    );
    expect(constante('parentesis', 'Parentesis.h', 'MAX_PARENTESIS')).toBe(
      TOPES_EXPRESION.simbolos,
    );
    expect(constante('parentesis', 'Parentesis.h', 'MAX_ABIERTOS')).toBe(
      TOPES_EXPRESION.profundidad,
    );
    expect(constante('calculadora', 'Expresion.h', 'MAX_PARENTESIS')).toBe(
      TOPES_EXPRESION.simbolos,
    );
  });

  it('las tres copias de Pila.h son la misma (lo que se practica en una vale en las otras)', () => {
    const original = leerArchivo(`${BASE}/expresiones`, 'Pila.h');
    expect(leerArchivo(`${BASE}/parentesis`, 'Pila.h')).toBe(original);
    expect(leerArchivo(`${BASE}/calculadora`, 'Pila.h')).toBe(original);
  });
});

describe('regla del curso en la 1.4: nada de vector', () => {
  it('ningún archivo de la unidad usa std::vector ni una clase llamada Vector', () => {
    const rutas = listarEjercicios().filter((r) => r.startsWith(`${BASE}/`));
    expect(rutas).toHaveLength(6);
    for (const ruta of rutas) {
      for (const archivo of leerMeta(ruta).archivos) {
        const piezas = lexemas(leerArchivo(ruta, archivo));
        expect(piezas.includes('vector') || piezas.includes('Vector'), `${ruta}/${archivo}`).toBe(
          false,
        );
      }
    }
  });
});

// Escenarios del simulador de memoria de la Unidad 1.4 (pilas): atados a
// PilaEstatica.cpp, PilaDinamica.cpp y Factorial.cpp reales (cada línea usada
// contiene lo esperado), la pila final coincide con el modelo de
// src/engines/estructuras/pila.ts con cualquier dato, el factorial da n! por las
// dos vías, y las trampas muestran el desbordamiento, la fuga y el colgante.

import { describe, expect, it } from 'vitest';
import {
  ErrorEscenario,
  esCampoArreglo,
  generarPasos,
  type Paso,
  type Variable,
} from '../src/engines/memoria.ts';
import { ESCENARIOS_MEMORIA, type Variante } from '../src/engines/escenarios/index.ts';
import {
  CAPACIDAD_PILA,
  EJERCICIO_FACTORIAL_PILA,
  EJERCICIO_PILA_DINAMICA,
  EJERCICIO_PILA_ESTATICA,
  LINEAS_FACTORIAL_PILA,
  LINEAS_PILA_DINAMICA,
  LINEAS_PILA_ESTATICA,
  LLAMADAS_MAIN_FACTORIAL,
  MAX_N_FACTORIAL,
  textoPila,
} from '../src/engines/escenarios/pilas.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { validarPausas } from '../src/lib/pausas.ts';
import { comprobarDatosVariante } from '../src/lib/tus-datos.ts';

type IdPila = 'pila-estatica' | 'pila-dinamica' | 'factorial-pila';
const IDS: readonly IdPila[] = ['pila-estatica', 'pila-dinamica', 'factorial-pila'];

const variante = (escenario: IdPila, id: string): Variante => {
  const variantes: readonly Variante[] = ESCENARIOS_MEMORIA[escenario].variantes;
  const v = variantes.find((x) => x.id === id);
  if (v === undefined) throw new Error(`falta la variante ${escenario}/${id}`);
  return v;
};
const pasosDe = (escenario: IdPila, id: string, datos: readonly number[] = []): Paso[] =>
  generarPasos(variante(escenario, id).construir(datos));
const ultimo = (pasos: readonly Paso[]): Paso => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};
const enMain = (p: Paso, nombre: string): Variable => {
  const v = p.pila[0]?.variables.find((x) => x.nombre === nombre);
  if (v === undefined) throw new Error(`main sin ${nombre}`);
  return v;
};
const entero = (v: Variable): number => {
  if (v.forma !== 'simple' || v.valor.tipo !== 'entero') throw new Error(`${v.nombre} no es int`);
  return v.valor.n;
};

/** Los datos que cuentan en la PilaEstatica de main (del fondo a la cima) y su tope. */
function estatica(p: Paso): { datos: number[]; tope: number } {
  const pila = enMain(p, 'pila');
  if (pila.forma !== 'objeto') throw new Error('pila no es un objeto');
  const datos = pila.campos.find((c) => c.nombre === 'datos');
  const tope = pila.campos.find((c) => c.nombre === 'tope');
  if (datos === undefined || !esCampoArreglo(datos)) throw new Error('sin datos');
  if (tope === undefined || esCampoArreglo(tope) || tope.valor.tipo !== 'entero')
    throw new Error('sin tope');
  const t = tope.valor.n;
  const celdas = datos.celdas.slice(0, t + 1).map((c) => {
    if (c.valor.tipo !== 'entero') throw new Error('celda sin entero');
    return c.valor.n;
  });
  return { datos: celdas, tope: t };
}

/** Los datos de la PilaDinamica de main, de la cima al fondo, siguiendo sig desde tope. */
function dinamica(p: Paso): number[] {
  const pila = enMain(p, 'pila');
  if (pila.forma !== 'objeto') throw new Error('pila no es un objeto');
  const tope = pila.campos.find((c) => c.nombre === 'tope');
  if (tope === undefined || esCampoArreglo(tope) || tope.valor.tipo !== 'puntero')
    throw new Error('sin tope');
  const datos: number[] = [];
  let dir = tope.valor.dir;
  while (dir !== null && datos.length < 10) {
    const b = p.heap.find((x) => x.dir === dir && !x.liberado);
    const dato = b?.campos.find((c) => c.nombre === 'dato')?.valor;
    const sig = b?.campos.find((c) => c.nombre === 'sig')?.valor;
    if (dato?.tipo !== 'entero' || sig?.tipo !== 'puntero') throw new Error('nodo roto');
    datos.push(dato.n);
    dir = sig.dir;
  }
  return datos;
}

describe('escenarios de la 1.4: atados al código real', () => {
  const casos: [string, string, Readonly<Record<number, string>>][] = [
    [EJERCICIO_PILA_ESTATICA, 'PilaEstatica.cpp', LINEAS_PILA_ESTATICA],
    [EJERCICIO_PILA_DINAMICA, 'PilaDinamica.cpp', LINEAS_PILA_DINAMICA],
    [EJERCICIO_FACTORIAL_PILA, 'Factorial.cpp', LINEAS_FACTORIAL_PILA],
  ];
  for (const [ejercicio, archivo, lineas] of casos) {
    it(`cada línea usada de ${archivo} dice lo esperado`, () => {
      const texto = leerArchivo(ejercicio, archivo).split('\n');
      for (const [n, esperado] of Object.entries(lineas)) {
        expect(texto[Number(n) - 1]?.trim(), `${archivo}:${n}`).toBe(esperado);
      }
    });
  }

  it('las constantes y las llamadas de main son las del C++', () => {
    expect(leerArchivo(EJERCICIO_PILA_ESTATICA, 'PilaEstatica.h')).toContain(
      `const int MAX_PILA = ${String(CAPACIDAD_PILA)};`,
    );
    expect(leerArchivo(EJERCICIO_FACTORIAL_PILA, 'PilaEstatica.h')).toContain(
      `const int MAX_PILA = ${String(CAPACIDAD_PILA)};`,
    );
    expect(leerArchivo(EJERCICIO_FACTORIAL_PILA, 'Factorial.h')).toContain(
      'const int MAX_N = MAX_PILA + 1;',
    );
    const main = leerArchivo(EJERCICIO_FACTORIAL_PILA, 'main.cpp').split('\n');
    expect(main[LLAMADAS_MAIN_FACTORIAL.recursivo - 1]).toContain('factorialRecursivo(n)');
    expect(main[LLAMADAS_MAIN_FACTORIAL.conPila - 1]).toContain('factorialConPila(n)');
  });

  it('cada operación de una variante de archivo cae en su tramo y en una línea anotada', () => {
    const anotadas: Record<string, Readonly<Record<number, string>>> = {
      'PilaEstatica.cpp': LINEAS_PILA_ESTATICA,
      'PilaDinamica.cpp': LINEAS_PILA_DINAMICA,
      'Factorial.cpp': LINEAS_FACTORIAL_PILA,
    };
    for (const id of IDS) {
      for (const v of ESCENARIOS_MEMORIA[id].variantes as readonly Variante[]) {
        if (v.codigo.tipo !== 'archivo' || v.datos === undefined) continue;
        const { desde, hasta, archivo } = v.codigo;
        const otros =
          id === 'factorial-pila'
            ? Array.from({ length: MAX_N_FACTORIAL + 1 }, (_, n) => [n])
            : [v.datos.porDefecto.map(() => -99), v.datos.porDefecto.map(() => 99)];
        for (const datos of [v.datos.porDefecto, ...otros]) {
          const donde = `${id}/${v.id} con ${datos.join(',')}`;
          for (const op of v.construir(datos).operaciones) {
            expect(op.linea, donde).toBeGreaterThanOrEqual(desde);
            expect(op.linea, donde).toBeLessThanOrEqual(hasta);
            expect(
              anotadas[archivo]?.[op.linea],
              `${donde} línea ${String(op.linea)}`,
            ).toBeDefined();
          }
        }
      }
    }
  });

  it('«tus datos» y pausas bien definidos (las pausas salen con cualquier dato)', () => {
    for (const id of IDS) {
      for (const v of ESCENARIOS_MEMORIA[id].variantes as readonly Variante[]) {
        if (v.datos !== undefined) comprobarDatosVariante(v.datos, `${id}/${v.id}`);
        if (v.pausas === undefined || v.codigo.tipo !== 'archivo' || v.datos === undefined)
          continue;
        const pasos = generarPasos(v.construir(v.datos.porDefecto));
        validarPausas(
          v.pausas,
          {
            desde: v.codigo.desde,
            hasta: v.codigo.hasta,
            lineasDePasos: pasos.map((p) => p.linea),
          },
          `${id}/${v.id}`,
        );
      }
    }
  });
});

describe('la pila final coincide con el modelo', () => {
  const valores = [-99, -1, 0, 5, 99];

  it('estática: apilar sube tope y escribe la celda; nada más cambia', () => {
    for (const v of valores) {
      const fin = ultimo(pasosDe('pila-estatica', 'apilar', [5, 8, 3, v]));
      expect(estatica(fin)).toEqual({ datos: [5, 8, 3, v], tope: 3 });
      expect(fin.avisos).toEqual([]);
    }
  });

  it('estática: desapilar deja la cima en la x de main y baja tope; la celda sigue escrita', () => {
    for (const v of valores) {
      const fin = ultimo(pasosDe('pila-estatica', 'desapilar', [5, 8, v]));
      expect(entero(enMain(fin, 'x'))).toBe(v);
      expect(estatica(fin)).toEqual({ datos: [5, 8], tope: 1 });
      const pila = enMain(fin, 'pila');
      if (pila.forma !== 'objeto') throw new Error('pila no es un objeto');
      const datos = pila.campos.find((c) => c.nombre === 'datos');
      if (datos === undefined || !esCampoArreglo(datos)) throw new Error('sin datos');
      expect(datos.celdas[2]?.valor).toMatchObject({ tipo: 'entero', n: v });
      expect(datos.fuera).toContain(2);
    }
  });

  it('dinámica: apilar pone el nuevo nodo arriba; desapilar lo saca y lo libera', () => {
    for (const v of valores) {
      const apilada = ultimo(pasosDe('pila-dinamica', 'apilar', [5, 8, 3, v]));
      expect(dinamica(apilada)).toEqual([v, 3, 8, 5]);
      expect(apilada.avisos).toEqual([]);
      const sacada = ultimo(pasosDe('pila-dinamica', 'desapilar', [5, 8, v]));
      expect(dinamica(sacada)).toEqual([8, 5]);
      expect(entero(enMain(sacada, 'x'))).toBe(v);
      expect(sacada.heap.filter((b) => b.liberado)).toHaveLength(1);
      // aux muere con el método: no queda ningún aviso.
      expect(sacada.avisos).toEqual([]);
    }
  });

  it('el mensaje del final dice la pila que queda, de la cima al fondo', () => {
    const msj = (id: IdPila, vid: string, d: number[]) =>
      pasosDe(id, vid, d)
        .map((p) => p.mensaje)
        .join(' ');
    expect(msj('pila-estatica', 'apilar', [5, 8, 3, 7])).toContain(textoPila([5, 8, 3, 7]));
    expect(textoPila([5, 8, 3, 7])).toBe('7 3 8 5');
    expect(msj('pila-dinamica', 'desapilar', [5, 8, 3])).toContain('la pila queda 8 5');
    expect(textoPila([])).toBe('(vacía)');
  });
});

describe('factorial: la pila de llamadas junto a una pila explícita', () => {
  const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

  it('las dos variantes llegan a n! con cualquier n de 0 a 6', () => {
    for (let n = 0; n <= MAX_N_FACTORIAL; n += 1) {
      const rec = pasosDe('factorial-pila', 'recursivo', [n]);
      expect(rec.map((p) => p.mensaje).join(' '), `recursivo ${String(n)}`).toContain(
        `factorialRecursivo(${String(n)}) = ${String(factorial(n))}`,
      );
      const con = pasosDe('factorial-pila', 'con-pila', [n]);
      expect(con.map((p) => p.mensaje).join(' '), `con pila ${String(n)}`).toContain(
        `devuelve ${String(factorial(n))}`,
      );
      expect(ultimo(rec).pila).toHaveLength(1);
      expect(ultimo(con).pila).toHaveLength(1);
    }
  });

  it('recursivo: un marco por llamada, n + 1 a la vez en lo más hondo (con main)', () => {
    const pasos = pasosDe('factorial-pila', 'recursivo', [4]);
    expect(Math.max(...pasos.map((p) => p.pila.length))).toBe(5);
  });

  it('con pila: un solo marco y la pila explícita con n..2 en lo más hondo', () => {
    const pasos = pasosDe('factorial-pila', 'con-pila', [MAX_N_FACTORIAL]);
    expect(Math.max(...pasos.map((p) => p.pila.length))).toBe(2);
    // Con n = 6 se apilan 6, 5, 4, 3 y 2: las 5 celdas, sin desbordar.
    const lleno = pasos.find((p) => p.mensaje.startsWith('pila.apilar(2)'));
    expect(lleno?.avisos).toEqual([]);
    expect(pasos.every((p) => p.avisos.length === 0)).toBe(true);
  });
});

describe('las trampas', () => {
  it('sin estaLlena: tope pasa a 5 y escribir datos[5] deja el aviso de desbordamiento', () => {
    const pasos = pasosDe('pila-estatica', 'sin-esta-llena');
    const desborde = pasos.find((p) => p.avisos.some((a) => a.tipo === 'desbordamiento'));
    expect(desborde?.avisos[0]?.texto).toBe(
      `desbordamiento: tope = ${String(CAPACIDAD_PILA)} y datos solo llega hasta [${String(CAPACIDAD_PILA - 1)}].`,
    );
    expect(ultimo(pasos).mensaje).toBe(
      'Termina apilar: su marco sale de la pila con sus variables.',
    );
  });

  it('tope antes que aux: el 3 queda en fuga desde que tope baja y tope queda colgante', () => {
    const pasos = pasosDe('pila-dinamica', 'tope-antes-que-aux');
    const primeraFuga = pasos.findIndex((p) => p.avisos.some((a) => a.tipo === 'fuga'));
    expect(pasos[primeraFuga]?.linea).toBe(6);
    const fin = ultimo(pasos);
    expect(fin.avisos.some((a) => a.tipo === 'fuga')).toBe(true);
    expect(fin.avisos.some((a) => a.tipo === 'colgante')).toBe(true);
    expect(entero(enMain(fin, 'x'))).toBe(8);
  });

  it('con el orden correcto no hay fuga ni colgante al terminar (contraste)', () => {
    expect(ultimo(pasosDe('pila-dinamica', 'desapilar', [5, 8, 3])).avisos).toEqual([]);
  });
});

describe('«tus datos» hostiles', () => {
  it('cantidad equivocada, fuera de rango o no enteros: ErrorEscenario', () => {
    const malos: readonly (readonly number[])[] = [
      [],
      [5, 8],
      [5, 8, 3, 100],
      [5, 8, 3, -100],
      [5, 8, 3, Number.NaN],
      [5, 8, 3, 1.5],
      [5, 8, 3, 7, 1],
    ];
    for (const [id, vid] of [
      ['pila-estatica', 'apilar'],
      ['pila-dinamica', 'apilar'],
    ] as const) {
      for (const d of malos) {
        expect(() => variante(id, vid).construir(d), `${vid} ${String(d)}`).toThrow(ErrorEscenario);
      }
    }
    for (const d of [[], [5, 8], [5, 8, 3, 1], [5, 8, 100]]) {
      expect(() => variante('pila-estatica', 'desapilar').construir(d)).toThrow(ErrorEscenario);
      expect(() => variante('pila-dinamica', 'desapilar').construir(d)).toThrow(ErrorEscenario);
    }
    for (const n of [-1, MAX_N_FACTORIAL + 1, 2.5, Number.NaN]) {
      for (const vid of ['recursivo', 'con-pila']) {
        expect(() => variante('factorial-pila', vid).construir([n]), `${vid} ${String(n)}`).toThrow(
          ErrorEscenario,
        );
      }
    }
  });

  it('-0 se guarda como 0', () => {
    const fin = ultimo(pasosDe('pila-estatica', 'apilar', [5, 8, 3, -0]));
    expect(Object.is(estatica(fin).datos[3], 0)).toBe(true);
  });

  it('los datos por defecto generan pasos en todas las variantes', () => {
    for (const id of IDS) {
      for (const v of ESCENARIOS_MEMORIA[id].variantes as readonly Variante[]) {
        const datos = v.datos === undefined ? [] : v.datos.porDefecto;
        expect(() => generarPasos(v.construir(datos)), `${id}/${v.id}`).not.toThrow();
      }
    }
  });
});

describe('bordes de los datos (revisión de C2)', () => {
  it('factorial con n = 0 y n = 1: un solo marco encima de main, en singular, y sin apilar nada', () => {
    for (const n of [0, 1]) {
      const rec = pasosDe('factorial-pila', 'recursivo', [n]);
      expect(Math.max(...rec.map((p) => p.pila.length)), `recursivo ${String(n)}`).toBe(2);
      expect(rec.map((p) => p.mensaje).join(' ')).toContain('hay 1 marco encima de main.');
      const con = pasosDe('factorial-pila', 'con-pila', [n]);
      expect(con.some((p) => p.mensaje.startsWith('pila.apilar('))).toBe(false);
      expect(con.map((p) => p.mensaje).join(' ')).toContain(
        `No se apiló nada: ${String(n)}! vale 1.`,
      );
    }
    expect(
      pasosDe('factorial-pila', 'recursivo', [4])
        .map((p) => p.mensaje)
        .join(' '),
    ).toContain('hay 4 marcos encima de main.');
  });

  it('-0 se guarda como 0 también en la dinámica y en el factorial', () => {
    expect(dinamica(ultimo(pasosDe('pila-dinamica', 'apilar', [5, 8, 3, -0])))[0]).toBe(0);
    expect(
      Object.is(dinamica(ultimo(pasosDe('pila-dinamica', 'apilar', [5, 8, 3, -0])))[0], 0),
    ).toBe(true);
    expect(() => pasosDe('factorial-pila', 'con-pila', [-0])).not.toThrow();
    expect(
      pasosDe('factorial-pila', 'recursivo', [-0])
        .map((p) => p.mensaje)
        .join(' '),
    ).toContain('factorialRecursivo(0) = 1');
  });

  it('los mensajes de desapilar dicen la cima de los datos (-99, 0 y 99)', () => {
    for (const v of [-99, 0, 99]) {
      const est = pasosDe('pila-estatica', 'desapilar', [5, 8, v])
        .map((p) => p.mensaje)
        .join(' ');
      expect(est).toContain(`x de main vale ${String(v)} y la pila queda 8 5.`);
      expect(est).toContain(`El ${String(v)} sigue escrito en datos[2]`);
      const din = pasosDe('pila-dinamica', 'desapilar', [5, 8, v])
        .map((p) => p.mensaje)
        .join(' ');
      expect(din).toContain(`x de main vale ${String(v)} y la pila queda 8 5.`);
      const ap = pasosDe('pila-estatica', 'apilar', [-99, 0, 99, v])
        .map((p) => p.mensaje)
        .join(' ');
      expect(ap).toContain(`la pila queda ${String(v)} 99 0 -99 (de la cima al fondo)`);
    }
  });
});

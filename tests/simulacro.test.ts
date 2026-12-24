// Simulacros por parcial: lista blanca del último intento, el resumen, el reloj, el
// esquema del contenido, el código a completar contra su archivo real y la respuesta de
// cada traza, que sale de los motores.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { pagoMinimo, tablaDeCambio, vorazDeCambio } from '../src/engines/cambio-monedas.ts';
import { operaciones, tiempoA1e9 } from '../src/engines/crecimiento.ts';
import { INF_CAMBIO } from '../src/engines/escenarios/cambio.ts';
import { resolverMochila } from '../src/engines/mochila.ts';
import { cotaTheta, valor } from '../src/engines/recurrencias.ts';
import { esSegura } from '../src/engines/reinas.ts';
import {
  prepararCualquiera,
  prepararTraza,
  type DefinicionCualquiera,
} from '../src/engines/trazas/index.ts';
import {
  esIdTrazaSimulacro,
  prepararTrazaSimulacro,
  TRAZAS_SIMULACRO,
  type IdTrazaSimulacro,
} from '../src/engines/trazas/simulacros.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { crearEsquemaSimulacro, type Materia } from '../src/lib/esquemas-contenido.ts';
import { parcialesDe } from '../src/lib/hoja-parcial.ts';
import { separarFormas } from '../src/lib/huecos-vivos.ts';
import { indiceDeMateria } from '../src/lib/indice.ts';
import { revisarHueco, revisarTraza } from '../src/lib/practica.ts';
import {
  avisoReloj,
  claveSimulacro,
  formatoReloj,
  guardarIntento,
  leerIntento,
  MAX_PREGUNTAS,
  resumenIntento,
  segundosQueFaltan,
  validarIntento,
} from '../src/lib/simulacro.ts';
import { conSimulacro, prepararCodigo, prepararSimulacro } from '../src/lib/simulacros-build.ts';
import { borrarTodo, claveCompleta, contarPropias, type Almacen } from '../src/lib/storage.ts';

const MATERIA = 'estructura-de-datos';
const GUIA = { anotar: [], marcar: [], comprobaciones: ['', ''] };
const CLAVE = 'cuaderno:v1:simulacro:estructura-de-datos:1';
const [A, B, C] = ['0000000a', '0000000b', '0000000c'] as const;

class AlmacenFalso implements Almacen {
  readonly datos = new Map<string, string>();
  lleno = false;
  get length(): number {
    return this.datos.size;
  }
  key(indice: number): string | null {
    return [...this.datos.keys()][indice] ?? null;
  }
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    if (this.lleno) throw new DOMException('cuota llena', 'QuotaExceededError');
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

describe('lista blanca del último intento', () => {
  it('acepta las dos listas, también vacías, y devuelve una copia', () => {
    for (const v of [
      { bien: [], mal: [] },
      { bien: [A, B], mal: [C] },
    ]) {
      expect(validarIntento(v)).toEqual({ ok: true, valor: v });
    }
  });

  const muchas = Array.from({ length: MAX_PREGUNTAS + 1 }, (_, i) =>
    i.toString(16).padStart(8, '0'),
  );
  it.each([
    ['null', null],
    ['un texto', A],
    ['una lista', [[A], [B]]],
    ['un objeto vacío', {}],
    ['sin la lista «mal»', { bien: [A] }],
    ['un campo de más', { bien: [A], mal: [B], texto: 'lo que escribí' }],
    ['una lista que es texto', { bien: A, mal: [] }],
    ['una lista que es objeto', { bien: { length: 1, 0: A }, mal: [] }],
    ['un número en la lista', { bien: [12345678], mal: [] }],
    ['repetida en una lista', { bien: [A, A], mal: [] }],
    ['en las dos listas', { bien: [A], mal: [A] }],
    ['en mayúsculas', { bien: ['0000000A'], mal: [] }],
    ['de otro largo', { bien: ['00a'], mal: [] }],
    ['con salto de línea al final', { bien: [`${A}\n`], mal: [] }],
    ['HTML', { bien: ['<img src=x onerror=alert(1)>'], mal: [] }],
    ['una clave de prototipo', { bien: ['__proto__'], mal: [] }],
    ['una lista dentro', { bien: [[A]], mal: [] }],
    ['demasiadas', { bien: muchas, mal: [] }],
    ['demasiadas entre las dos', { bien: muchas.slice(0, 30), mal: muchas.slice(30) }],
  ])('rechaza %s', (_, valor) => {
    expect(validarIntento(valor).ok).toBe(false);
  });

  it('un campo heredado no cuenta como propio', () => {
    const heredado = Object.create({ bien: [], mal: [] }) as object;
    expect(validarIntento(heredado).ok).toBe(false);
  });
});

describe('guardar y leer el último intento', () => {
  const clave = claveSimulacro(MATERIA, 1);

  it('la clave lleva materia y parcial, y no admite otra cosa', () => {
    expect(claveCompleta(clave)).toBe(CLAVE);
    expect(() => claveSimulacro('no existe', 1)).toThrow(/materia no válida/);
    expect(() => claveSimulacro('__proto__', 1)).toThrow(/materia no válida/);
    for (const n of [0, 10, 1.5, Number.NaN]) {
      expect(() => claveSimulacro(MATERIA, n)).toThrow(/parcial no válido/);
    }
  });

  it('guarda solo identificadores, reemplaza el anterior y cada parcial va aparte', () => {
    const almacen = new AlmacenFalso();
    expect(leerIntento(clave, [A, B], almacen)).toBeUndefined();
    expect(guardarIntento(clave, { bien: [], mal: [A, B] }, almacen)).toBe(true);
    expect(guardarIntento(clave, { bien: [A], mal: [B] }, almacen)).toBe(true);
    expect([...almacen.datos]).toEqual([[CLAVE, JSON.stringify({ bien: [A], mal: [B] })]]);
    expect(leerIntento(clave, [A, B], almacen)).toEqual({ bien: [A], mal: [B] });
    expect(leerIntento(claveSimulacro(MATERIA, 2), [A, B], almacen)).toBeUndefined();
  });

  it('un intento de otras preguntas no se muestra (el simulacro cambió)', () => {
    const almacen = new AlmacenFalso();
    guardarIntento(clave, { bien: [A], mal: [B] }, almacen);
    expect(leerIntento(clave, [A, C], almacen)).toBeUndefined();
    expect(leerIntento(clave, [A, B, C], almacen)).toBeUndefined();
    expect(leerIntento(clave, [A], almacen)).toBeUndefined();
    expect(leerIntento(clave, [], new AlmacenFalso())).toBeUndefined();
  });

  it('lo corrupto se descarta entero y sin almacén no falla', () => {
    const almacen = new AlmacenFalso();
    for (const malo of ['{', '"x"', '{"bien":["0000000a"],"mal":["0000000a"]}']) {
      almacen.datos.set(CLAVE, malo);
      expect(leerIntento(clave, [A], almacen), malo).toBeUndefined();
    }
    almacen.lleno = true;
    expect(guardarIntento(clave, { bien: [A], mal: [] }, almacen)).toBe(false);
    expect(leerIntento(clave, [A], null)).toBeUndefined();
    expect(guardarIntento(clave, { bien: [A], mal: [] }, null)).toBe(false);
  });

  it('el botón del pie lo borra, sin tocar lo de otros sitios', () => {
    const almacen = new AlmacenFalso();
    guardarIntento(clave, { bien: [A], mal: [] }, almacen);
    guardarIntento(claveSimulacro(MATERIA, 2), { bien: [], mal: [B] }, almacen);
    almacen.datos.set('otro-sitio', '1');
    expect(contarPropias(almacen)).toBe(2);
    borrarTodo(almacen);
    expect([...almacen.datos.keys()]).toEqual(['otro-sitio']);
  });
});

describe('resumen del intento', () => {
  it.each([
    [[A, B, C], [], '3 de 3. No fallaste ninguna.'],
    [[A, C], [B], '2 de 3. Fallaste la 2.'],
    [[B], [C, A], '1 de 3. Fallaste la 1 y la 3.'],
    [[], [A, B, C], '0 de 3. Fallaste la 1, la 2 y la 3.'],
  ])('%j bien y %j mal', (bien, mal, texto) => {
    expect(resumenIntento({ bien, mal }, [A, B, C])).toBe(`Tu último intento: ${texto}`);
  });
});

describe('reloj', () => {
  it.each([
    [0, '0:00'],
    [9, '0:09'],
    [60, '1:00'],
    [3599, '59:59'],
    [3600, '1:00:00'],
    [5400, '1:30:00'],
  ])('%i segundos se escriben %s', (s, texto) => {
    expect(formatoReloj(s)).toBe(texto);
  });

  it('cuenta hacia arriba el segundo empezado y nunca baja de 0', () => {
    expect(segundosQueFaltan(10_000, 0)).toBe(10);
    expect(segundosQueFaltan(10_000, 1)).toBe(10);
    expect(segundosQueFaltan(10_000, 9_999)).toBe(1);
    expect(segundosQueFaltan(10_000, 10_000)).toBe(0);
    expect(segundosQueFaltan(10_000, 99_999)).toBe(0);
  });

  it('avisa una sola vez a los 10, 5 y 1 minutos y al acabar', () => {
    const avisos: string[] = [];
    for (let s = 3600; s > 0; s -= 1) avisos.push(...[avisoReloj(s, s - 1) ?? []].flat());
    expect(avisos).toEqual([
      'Quedan 10 minutos.',
      'Quedan 5 minutos.',
      'Queda 1 minuto.',
      'Se acabó el tiempo. Nada se cierra: termina lo que quieras y corrige.',
    ]);
  });

  it('si la pestaña durmió y se cruzaron varios, dice solo el último', () => {
    expect(avisoReloj(1200, 250)).toBe('Quedan 5 minutos.');
    expect(avisoReloj(1200, 30)).toBe('Queda 1 minuto.');
    expect(avisoReloj(1200, 0)).toMatch(/^Se acabó/);
    expect(avisoReloj(0, 0)).toBeUndefined();
  });
});

describe('trazas de los simulacros', () => {
  // Cada respuesta se hizo a mano en papel; aquí se fija lo que calculan los motores.
  const ESPERADAS: Readonly<Record<IdTrazaSimulacro, string>> = {
    'simulacro-potencia': '2',
    'simulacro-eliminar-lista': '2 9',
    'simulacro-evaluar-postfija': '3 8 4',
    'simulacro-bicola': '7 4 9',
    'simulacro-shellsort': '8 2 6 1 9 4 7 3',
    'simulacro-mezcla-natural': '9 14 25 30 41 6 11 17',
    'simulacro-avl': '40 30 10 35 50 60',
    'simulacro-dijkstra': '6',
    'simulacro-tabla-cambio': '0 1 2 1 1 2 2 3 INF',
    'simulacro-quicksort': '1 2 4 9 8 7 6',
    'simulacro-cuadratica': '1',
    'simulacro-mitades': '3',
  };

  it('están todas', () => {
    expect(Object.keys(TRAZAS_SIMULACRO).sort()).toEqual(Object.keys(ESPERADAS).sort());
    expect(esIdTrazaSimulacro('toString')).toBe(false);
  });

  it.each(Object.entries(ESPERADAS))('%s: %s', (id, esperada) => {
    const t = prepararTrazaSimulacro(id as IdTrazaSimulacro);
    const { pregunta: p } = t;
    expect(p.esperada).toBe(esperada);
    // Lo que se muestra como respuesta se acepta al escribirlo (sin la aclaración del
    // tamaño del bloque, que no es parte de lo que se pide).
    const bloque = / \(un bloque de (\d+) int\)$/.exec(p.respuesta);
    if (bloque !== null) expect(Number(bloque[1])).toBe(p.esperada.split(' ').length);
    const mostrada = p.respuesta.replace(bloque?.[0] ?? '', '');
    expect(revisarTraza(mostrada, p.esperada, p.cadena, p.errores, p.expresion).estado).toBe(
      'bien',
    );
    expect(Object.keys(p.errores).length).toBeGreaterThan(0);
    expect(Object.keys(p.errores)).not.toContain(p.esperada);
  });

  it('la tabla del cambio acepta INF e infinito, sin distinguir mayúsculas, y explica 100000', () => {
    const { pregunta: p } = prepararTrazaSimulacro('simulacro-tabla-cambio');
    const revisar = (escrito: string) =>
      revisarTraza(escrito, p.esperada, p.cadena, p.errores, p.expresion);
    expect(p.texto).toMatch(/ El infinito se escribe INF\.$/);
    for (const inf of ['INF', 'inf', 'Inf', 'infinito', 'Infinito', 'INFINITO']) {
      expect(revisar(`0 1 2 1 1 2 2 3 ${inf}`), inf).toEqual({ estado: 'bien' });
      expect(revisar(`0,1,2,1,1,2,2,3,${inf}`), inf).toEqual({ estado: 'bien' });
    }
    const conNumero = revisar(`0 1 2 1 1 2 2 3 ${String(INF_CAMBIO)}`);
    expect(conNumero).toMatchObject({ estado: 'mal' });
    expect(conNumero).toHaveProperty('significa', expect.stringMatching(/Aquí se escribe INF/));
    for (const mal of ['0 1 2 1 1 2 2 3', '0 1 2 1 1 2 2 3 infinitos', '0 1 2 1 1 2 2 INF 3']) {
      expect(revisar(mal).estado, mal).toBe('mal');
    }
  });

  it('el 3.er parcial: los números de los contextos y de los errores salen de los motores', () => {
    /** La respuesta de una traza del examen si se preguntara otra línea, otra vez u otra variable. */
    const tras = (id: IdTrazaSimulacro, despuesDeLinea: number, vez: number, variable?: string) => {
      const { definicion } = TRAZAS_SIMULACRO[id];
      const [q] = definicion.preguntas;
      const consulta = variable === undefined ? q.consulta : { tipo: 'valor', variable };
      const preguntas = [{ ...q, despuesDeLinea, vez, consulta, errores: [] }];
      const datos = { ...definicion, guia: GUIA, preguntas } as unknown as DefinicionCualquiera;
      return prepararCualquiera(datos, id).preguntas[0]?.esperada ?? '';
    };
    const significados = (id: IdTrazaSimulacro) => prepararTrazaSimulacro(id).pregunta.errores;
    const casos: readonly (readonly [IdTrazaSimulacro, string, RegExp])[] = [
      ['simulacro-tabla-cambio', tras('simulacro-tabla-cambio', 75, 9), /^Ese es el noveno/],
      ['simulacro-tabla-cambio', tras('simulacro-tabla-cambio', 75, 11), /^Ese es el undécimo/],
      ['simulacro-tabla-cambio', tablaDeCambio([1, 3, 4], 8).join(' '), /tabla terminada/],
      ['simulacro-quicksort', tras('simulacro-quicksort', 41, 1), /tras el primer intercambio/],
      ['simulacro-quicksort', '1 2 4 6 7 8 9', /arreglo ordenado/],
      ['simulacro-cuadratica', tras('simulacro-cuadratica', 15, 12, 'i'), /^Ese es i/],
      ['simulacro-cuadratica', tras('simulacro-cuadratica', 15, 12, 'ops'), /^Ese es ops/],
      ['simulacro-cuadratica', tras('simulacro-cuadratica', 15, 11), /vuelta 11/],
      ['simulacro-mitades', tras('simulacro-mitades', 24, 4), /cuarta vuelta/],
      ['simulacro-mitades', '1', /después de la quinta/],
    ];
    for (const [id, forma, mensaje] of casos) {
      expect(significados(id)[forma], `${id}: ${forma}`).toMatch(mensaje);
    }
    expect(tras('simulacro-mitades', 26, 1, 'vueltas')).toBe('5');
    // La práctica de la 3.1 ya preguntó la tabla: ninguna de sus respuestas es la del examen.
    const practica = prepararTraza('cambio-tabla').preguntas.map((q) =>
      q.esperada.split(' ').slice(0, 9),
    );
    expect(practica).not.toContainEqual('0 1 2 1 1 2 2 3 INF'.split(' '));
    // Las líneas que nombran los contextos dicen lo que se les atribuye.
    const linea = (ejercicio: string, archivo: string, n: number) =>
      leerArchivo(`${MATERIA}/${ejercicio}`, archivo).split('\n')[n - 1] ?? '';
    const cambio = (n: number) => linea('3-1-metodologias/cambio-monedas', 'CambioMonedas.cpp', n);
    expect(cambio(69)).toContain('*(dp + j) = INF;');
    expect(cambio(74)).toContain('if (*(monedas + i) <= j');
    expect(cambio(75)).toContain('*(dp + j) = *(dp + j - *(monedas + i)) + 1;');
    expect(linea('2-1-ordenacion-interna/ordenamiento', 'Ordenamiento.cpp', 41)).toContain(
      '} while (i <= j);',
    );
    expect(linea('3-2-analisis/conteo', 'Conteo.cpp', 15)).toContain('ops++;');
    expect(linea('3-2-analisis/conteo', 'Conteo.cpp', 24)).toContain('ops++;');
    expect(linea('3-2-analisis/conteo', 'Conteo.cpp', 23)).toContain('k = k / 2');
  });
});

describe('teoría del 3.er parcial', () => {
  // El archivo es la fuente de lo que se muestra; las cifras, de los motores.
  const yaml = readFileSync(
    join(process.cwd(), 'src/content/simulacros/estructura-de-datos/parcial-3.yaml'),
    'utf8',
  );
  /** Las preguntas de teoría, en orden: su enunciado, sus opciones y la correcta. */
  const teoria = (yaml.split(/^trazas:$/m)[0] ?? '')
    .split(/^ {2}- unidad: /m)
    .slice(1)
    .map((bloque) => {
      const opciones = [...bloque.matchAll(/^ {6}- '(.*)'$/gm)].map((m) => m[1] ?? '');
      return {
        unidad: /^'([\d.]+)'/.exec(bloque)?.[1],
        bloque,
        opciones,
        correcta: opciones[Number(/correcta: (\d)/.exec(bloque)?.[1])] ?? 'ninguna',
      };
    });
  const pregunta = (n: number) => {
    const p = teoria[n - 1];
    if (p === undefined) throw new Error(`Falta la pregunta ${String(n)}`);
    return p;
  };

  it('son cinco de la 3.1 y cinco de la 3.2, y las correctas no siguen un patrón', () => {
    expect(teoria.map((p) => p.unidad)).toEqual([
      ...Array<string>(5).fill('3.1'),
      ...Array<string>(5).fill('3.2'),
    ]);
    const veces = [0, 1, 2, 3].map(
      (i) => teoria.filter((p) => p.opciones.indexOf(p.correcta) === i).length,
    );
    for (const v of veces) expect(v).toBeGreaterThanOrEqual(2);
  });

  it('6 lugares en todos los órdenes', () => {
    expect(pregunta(1).bloque).toContain('Hay que visitar 6 lugares');
    expect(pregunta(1).correcta).toBe(String(operaciones('fact', 6).entero));
  });

  it('el voraz falla solo con el conjunto de la respuesta, y en el monto del ejemplo', () => {
    const { opciones, correcta, bloque } = pregunta(2);
    for (const o of opciones) {
      const monedas = (o.match(/\d+/g) ?? []).map(Number);
      const falla = Array.from({ length: 99 }, (_, i) => i + 1).filter(
        (m) => vorazDeCambio(monedas, m).length !== pagoMinimo(monedas, m).length,
      );
      expect(falla.length > 0, o).toBe(o === correcta);
    }
    expect(vorazDeCambio([1, 7, 10], 14)).toEqual([10, 1, 1, 1, 1]);
    expect(pagoMinimo([1, 7, 10], 14)).toEqual([7, 7]);
    expect(bloque).toContain('Para 14 toma la de 10 y cuatro de 1: 5 monedas, cuando 7 + 7 son 2.');
  });

  it('la mochila del enunciado existe y su celda es la de la respuesta', () => {
    const { tabla } = resolverMochila([4, 2, 2], [8, 2, 7], 6);
    expect([tabla[2]?.[6], tabla[2]?.[4]]).toEqual([10, 8]);
    expect(pregunta(4).bloque).toContain(
      't[2][6] = 10 y t[2][4] = 8. El objeto 3 pesa 2 y vale 7.',
    );
    expect(pregunta(4).correcta).toBe(String(tabla[3]?.[6]));
  });

  it('con reinas en las columnas 0 y 2, la fila 2 no tiene lugar y la fila 1 sigue con la 3', () => {
    expect([0, 1, 2, 3].map((c) => esSegura([0, 2], c))).toEqual([false, false, false, false]);
    expect([1, 2, 3].map((c) => esSegura([0], c))).toEqual([false, true, true]);
    expect(pregunta(5).bloque).toContain(
      'en la fila 0, columna 0, y otra en la fila 1, columna 2.',
    );
    expect(pregunta(5).correcta).toContain('vuelve a la fila 1 y sigue con la columna 3');
  });

  // Dos conjuntos cumplen la división, uno no y aun así es canónico: la condición no regala la respuesta.
  it('en la 2, que una moneda no divida a la siguiente no alcanza para descartar un conjunto', () => {
    const sinDividir = pregunta(2).opciones.filter((o) => {
      const m = (o.match(/\d+/g) ?? []).map(Number);
      return m.some((x, i) => i > 0 && x % (m[i - 1] ?? 1) !== 0);
    });
    expect(sinDividir).toHaveLength(2);
  });

  it.each([
    [3, 'Comparar los dos mayores: Θ(1)'],
    [6, '3n veces: Θ(n)'],
    [7, 'Es Ω(n) y O(n²)'],
    [8, 'Θ(n log n)'],
  ])('la %i se responde razonando: «%s»', (n, correcta) => {
    expect(pregunta(n).correcta).toBe(correcta);
  });

  it('los tiempos de 2ⁿ y la recurrencia de una sola mitad', () => {
    const tiempo = (n: number) => tiempoA1e9(operaciones('exp', n));
    expect([tiempo(30), tiempo(40), tiempo(50)]).toEqual(['≈ 1,1 s', '≈ 18 min', '≈ 13 días']);
    expect(pregunta(9).bloque).toContain('Con n = 30 tarda cerca de 1,1 segundos.');
    expect(pregunta(9).bloque).toContain('con n = 40?');
    expect(pregunta(9).correcta).toBe('18 minutos');
    const mitad = { forma: 'divide', a: 1, b: 2, c: 1, p: 1, t1: 1 } as const;
    expect(pregunta(10).correcta).toBe(`T(n) = T(n/2) + n: ${cotaTheta(mitad)}`);
    expect(valor(mitad, 1024)).toBeLessThan(2048n);
  });
});

describe('código a completar', () => {
  const base = {
    titulo: 'estaVacio',
    consigna: 'Complétalo.',
    ejercicio: 'estructura-de-datos/1-3-listas/polinomios',
    archivo: 'Polinomio.cpp',
  };
  const TEXTO = 'bool Polinomio::estaVacio() const {\n    return ⟦primero == NULL⟧;\n}\n';

  it('acepta la respuesta del archivo, sus variantes y las de «tambien»', () => {
    const { aceptadas } = prepararCodigo({
      ...base,
      texto: TEXTO,
      tambien: [{ hueco: 1, respuesta: '!primero' }],
    });
    const formas = separarFormas(aceptadas[0] ?? '');
    for (const bien of ['primero == NULL', 'primero==nullptr', ' ! primero ']) {
      expect(revisarHueco(bien, formas), bien).toBe('bien');
    }
    expect(revisarHueco('primero', formas)).toBe('mal');
    expect(revisarHueco('  ', formas)).toBe('vacio');
  });

  it.each([
    ['no está en el archivo', { texto: TEXTO.replace('bool', 'int') }, /tal cual/],
    ['es solo un trozo de la línea', { texto: 'primero == ⟦NULL⟧\n' }, /tal cual/],
    ['está varias veces en el archivo', { texto: '        ⟦return⟧;' }, /una vez, tal cual/],
    ['tiene un hueco vacío', { texto: '⟦⟧' }, /hueco vacío/],
    ['usa el nivel 2', { texto: TEXTO.replace('bool', '⟪bool⟫') }, /no hay niveles/],
    [
      'otra respuesta de un hueco que no hay',
      { tambien: [{ hueco: 2, respuesta: 'x' }] },
      /no hay un hueco 2/,
    ],
    [
      'otra respuesta que ya vale',
      { tambien: [{ hueco: 1, respuesta: 'primero==NULL' }] },
      /ya se acepta/,
    ],
  ])('falla si %s', (_, cambio, mensaje) => {
    expect(() => prepararCodigo({ ...base, texto: TEXTO, ...cambio })).toThrow(mensaje);
  });
});

describe('esquema y preparación de un simulacro', () => {
  let materia: Materia;
  let esquema: ReturnType<typeof crearEsquemaSimulacro>;
  const pregunta = (i: number) => ({
    unidad: `1.${String((i % 5) + 1)}`,
    pregunta: `¿Pregunta ${String(i)}?`,
    opciones: ['a', 'b', 'c', 'd'],
    correcta: i % 4,
    explicacion: 'Porque sí.',
  });
  const codigo = (titulo: string) => ({
    unidad: '1.3',
    titulo,
    consigna: 'Complétalo.',
    ejercicio: 'estructura-de-datos/1-3-listas/polinomios',
    archivo: 'Polinomio.cpp',
    texto: `bool Polinomio::estaVacio() const {\n    return ⟦primero == NULL⟧;\n}${titulo === 'b' ? '\n' : ''}`,
  });
  const valido = () => ({
    materia: MATERIA,
    parcial: 1,
    teoria: Array.from({ length: 10 }, (_, i) => pregunta(i)),
    trazas: [
      'simulacro-potencia',
      'simulacro-eliminar-lista',
      'simulacro-evaluar-postfija',
      'simulacro-bicola',
    ],
    codigo: [codigo('a'), codigo('b')],
  });
  const errores = (datos: unknown): string => {
    const r = esquema.safeParse(datos);
    return r.success ? '' : r.error.issues.map((i) => i.message).join(' | ');
  };

  beforeAll(async () => {
    const { default: datos } =
      (await import('../src/content/materias/estructura-de-datos.json')) as unknown as {
        default: Materia;
      };
    materia = datos;
    esquema = crearEsquemaSimulacro(new Map([[MATERIA, materia]]));
  });

  it('acepta uno con 10, 4 y 2 de las unidades de su parcial', () => {
    expect(errores(valido())).toBe('');
  });

  it.each([
    ['9 preguntas', { teoria: Array.from({ length: 9 }, (_, i) => pregunta(i)) }, /exactamente 10/],
    ['3 trazas', { trazas: valido().trazas.slice(1) }, /exactamente 4/],
    ['1 código', { codigo: [codigo('a')] }, /exactamente 2/],
    [
      'una traza que no es de un simulacro',
      { trazas: [...valido().trazas.slice(1), 'burbuja-pasadas'] },
      /registro de los simulacros/,
    ],
    [
      'una traza repetida',
      { trazas: [...valido().trazas.slice(0, 3), 'simulacro-potencia'] },
      /repetida/,
    ],
    [
      'una unidad de otro parcial',
      { teoria: [{ ...pregunta(0), unidad: '2.1' }, ...valido().teoria.slice(1)] },
      /no es del parcial 1/,
    ],
    [
      'la Unidad 0',
      { teoria: [{ ...pregunta(0), unidad: '0' }, ...valido().teoria.slice(1)] },
      /no es del parcial 1/,
    ],
    [
      'una unidad que no existe',
      { codigo: [{ ...codigo('a'), unidad: '1.9' }, codigo('b')] },
      /no es del parcial 1/,
    ],
    ['un campo desconocido', { nota: 10 }, /./],
  ])('rechaza %s', (_, cambio, mensaje) => {
    expect(errores({ ...valido(), ...cambio })).toMatch(mensaje);
  });

  it('numera de 1 a 16, con identificadores únicos y la cuenta de cada unidad', () => {
    const indice = indiceDeMateria(
      MATERIA,
      materia.unidades,
      materia.unidades.map((u) => u.numero),
    );
    const parciales = parcialesDe(MATERIA, indice);
    const datos = esquema.parse(valido());
    expect(conSimulacro(MATERIA, parciales, [datos]).map((p) => p.numero)).toEqual([1]);
    const parcial = parciales[0];
    if (parcial === undefined) throw new Error('Falta el 1.er parcial');
    const s = prepararSimulacro(datos, parcial);
    const todas = [...s.teoria, ...s.trazas, ...s.codigo];
    expect(todas.map((p) => p.numero)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    expect(new Set(todas.map((p) => p.id)).size).toBe(16);
    expect(s.unidades.reduce((suma, u) => suma + u.total, 0)).toBe(16);
    // Una unidad sin preguntas o sin publicar detiene el build.
    const sinLa5 = {
      ...datos,
      teoria: datos.teoria.map((p) => ({ ...p, unidad: p.unidad === '1.5' ? '1.1' : p.unidad })),
      trazas: datos.trazas.slice(0, 3),
    };
    expect(() => prepararSimulacro(sinLa5, parcial)).toThrow(/no pregunta nada de la 1\.5/);
    const deOtro = { ...datos, trazas: ['simulacro-dijkstra' as const, ...datos.trazas.slice(1)] };
    expect(() => prepararSimulacro(deOtro, parcial)).toThrow(/2\.5 no está publicada/);
  });
});

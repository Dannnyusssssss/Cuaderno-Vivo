// Trazas a mano: respuestas del lector reducidas a fichas (lineal, sin regex),
// respuestas esperadas calculadas por el motor de memoria, componente del build
// y modo «Lápiz / Sin pista» en la isla.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Traza from '../src/components/Traza.astro';
import { etiquetas } from '../scripts/lib/dist.ts';
import { LINEAS_NODO_CADENA } from '../src/engines/escenarios/nodo-cadena.ts';
import { LINEAS_INTERCAMBIO } from '../src/engines/escenarios/intercambio.ts';
import { LINEAS_ARREGLO_COPIA } from '../src/engines/escenarios/arreglo-copia.ts';
import { LINEAS_VECTOR } from '../src/engines/escenarios/tda.ts';
import { TEXTO_LINEAS_RECURSION } from '../src/engines/escenarios/recursion.ts';
import { LINEAS_LISTA_DOBLE, LINEAS_LISTA_SIMPLE } from '../src/engines/escenarios/listas.ts';
import { LINEAS_FACTORIAL_PILA } from '../src/engines/escenarios/pilas.ts';
import { LINEAS_COLA_CIRCULAR, LINEAS_COLA_PRIORIDAD } from '../src/engines/escenarios/colas.ts';
import {
  INF_CAMBIO,
  LINEAS_DINAMICA,
  LINEAS_VORAZ,
  TEXTO_DINAMICA,
  TEXTO_VORAZ,
} from '../src/engines/escenarios/cambio.ts';
import { tablaDeCambio, vorazDeCambio } from '../src/engines/cambio-monedas.ts';
import { LINEAS_CONTEO, TEXTO_CONTEO } from '../src/engines/escenarios/conteo.ts';
import type { IdEscenarioMemoria } from '../src/engines/escenarios/index.ts';
import { generarPasos, type Operacion, type Paso, type Valor } from '../src/engines/memoria.ts';
import { escenarioNodoCadena } from '../src/engines/escenarios/nodo-cadena.ts';
import {
  buscarValor,
  destino,
  esIdTraza,
  pasoDespuesDe,
  prepararDefinicion,
  prepararTraza,
  TRAZAS,
  valoresDelBloque,
  type DefinicionCualquiera,
  type DefinicionTraza,
} from '../src/engines/trazas/index.ts';
import { fichasTraza, revisarTraza, sinNullFinal } from '../src/lib/practica.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';

describe('fichasTraza y revisarTraza', () => {
  it.each([
    ['5 -> 8 -> 3 -> NULL', '5 8 3 NULL'],
    ['5→8→3', '5 8 3'],
    ['5, 8, 3', '5 8 3'],
    ['nullptr', 'NULL'],
    ['Null', 'NULL'],
    ['INF', 'INF'],
    ['0, inf, Infinito; INFINITO', '0 INF INF INF'],
    ['infinitos', 'INFINITOS'],
    ['-INF', 'INF'],
    ['1INF', '1 INF'],
    ['  colgante ', 'COLGANTE'],
    ['-4', '-4'],
    ['x-4', 'X 4'],
    ['007', '7'],
    ['5-8-3', '5 8 3'],
    ['(-4)', '-4'],
    ['-0', '0'],
    ['', ''],
    ['¿?', ''],
  ])('%j → %j', (entrada, esperado) => {
    expect(fichasTraza(entrada)).toBe(esperado);
  });

  it('en una cadena el NULL final es opcional', () => {
    expect(sinNullFinal('5 8 3 NULL')).toBe('5 8 3');
    expect(sinNullFinal('NULL')).toBe('NULL');
    expect(revisarTraza('5 -> 8 -> 3', '5 8 3', true).estado).toBe('bien');
    expect(revisarTraza('5 8 3 NULL', '5 8 3', true).estado).toBe('bien');
    expect(revisarTraza('5 8 3 NULL', '5 8 3', false).estado).toBe('mal');
  });

  it('vacío, mal, error típico con su explicación y topes', () => {
    const errores = { NULL: 'delete no cambia el puntero.' };
    expect(revisarTraza('', 'COLGANTE', false, errores)).toEqual({ estado: 'vacio' });
    expect(revisarTraza('colgante', 'COLGANTE', false, errores)).toEqual({ estado: 'bien' });
    expect(revisarTraza('nullptr', 'COLGANTE', false, errores)).toEqual({
      estado: 'mal',
      significa: 'delete no cambia el puntero.',
    });
    expect(revisarTraza('7', 'COLGANTE', false, errores)).toEqual({ estado: 'mal' });
    expect(revisarTraza('x'.repeat(121), 'X', false).estado).toBe('mal');
    expect(revisarTraza('5\n8', '5 8', true).estado).toBe('mal');
    // Una clave heredada no se toma como error típico.
    expect(revisarTraza('constructor', 'X', false, errores)).toEqual({ estado: 'mal' });
  });

  it('es lineal (sin retroceso): 120 caracteres raros en poco tiempo, sin regex en la fuente', () => {
    const inicio = performance.now();
    for (let i = 0; i < 10_000; i += 1) fichasTraza('-'.repeat(60) + '9'.repeat(60));
    expect(performance.now() - inicio).toBeLessThan(2000);
    const fuente = readFileSync('src/lib/practica.ts', 'utf8');
    expect(fuente).not.toMatch(/new RegExp|\.replace\(|\.match\(|\.test\(|\.split\(\//);
  });
});

describe('respuestas calculadas por el motor', () => {
  it('pasoDespuesDe: la última de la racha de esa vez', () => {
    const pasos = generarPasos(escenarioNodoCadena([5, 8, 3]));
    // La línea 37 asigna a y b (dos pasos seguidos): «después» es el segundo.
    const tras37 = pasoDespuesDe(pasos, 37);
    expect(tras37).toBe(pasos[4]);
    expect(pasoDespuesDe(pasos, 61, 3)?.linea).toBe(61);
    expect(pasoDespuesDe(pasos, 61, 4)).toBeUndefined();
    expect(pasoDespuesDe(pasos, 999)).toBeUndefined();
  });

  it('la traza de nodo-cadena: cada respuesta sale del motor', () => {
    const t = prepararTraza('nodo-cadena');
    expect(t.preguntas.map((p) => p.esperada)).toEqual(['3', '5 8 3', 'COLGANTE', 'NULL']);
    expect(t.preguntas.map((p) => p.respuesta)).toEqual([
      'al nodo con dato 3',
      '5 → 8 → 3 → NULL',
      'colgante (apunta al nodo liberado que tenía el dato 5)',
      'NULL',
    ]);
    expect(t.preguntas[2]?.errores['NULL']).toMatch(/delete no cambia ningún puntero/);
  });

  it('las trazas de la 1.3: cada respuesta sale del motor (el método sigue en la pila)', () => {
    expect(prepararTraza('lista-posicion').preguntas.map((p) => p.esperada)).toEqual([
      '8',
      '7 3',
      '5 8 7 3',
    ]);
    expect(prepararTraza('lista-doble-eliminar').preguntas.map((p) => p.esperada)).toEqual([
      '3',
      '5 3',
      'COLGANTE',
    ]);
  });

  it('la traza de factorial con pila de la 1.4: cada respuesta sale del motor', () => {
    // Tres respuestas distintas: si dos preguntas leyeran la misma variable, se notaría.
    expect(prepararTraza('factorial-con-pila').preguntas.map((p) => p.esperada)).toEqual([
      '1',
      '2',
      '6',
    ]);
  });

  it('las trazas de la 1.5: cada respuesta sale del motor y la de prioridad dice que 0 es la más urgente', () => {
    // Tres respuestas distintas en la circular: fin dio la vuelta, cantidad subió y frente no se movió.
    expect(prepararTraza('cola-circular').preguntas.map((p) => p.esperada)).toEqual([
      '0',
      '4',
      '2',
    ]);
    // aux se detiene en el 5 (el 8 es menos urgente) y el 6 queda entre el 5 y el 8.
    const prioridad = prepararTraza('cola-prioridad');
    expect(prioridad.preguntas.map((p) => p.esperada)).toEqual(['5', '5 6 8 3']);
    expect(prioridad.titulo).toContain('0 es la más urgente');
    expect(prioridad.guia.marcar.join(' ')).toMatch(/número menor es el más urgente/);
  });

  it('la traza de mitades de la 3.2: k sin decimales y las vueltas sin contar k = 1', () => {
    // Tres respuestas distintas: el k de la tercera vuelta, el de la cuarta (5 / 2 entre
    // enteros) y lo que devuelve mitades(20).
    expect(prepararTraza('mitades-veinte').preguntas.map((p) => p.esperada)).toEqual([
      '5',
      '2',
      '4',
    ]);
  });

  it('las trazas de la 3.1: la tabla dp con sus INF y el voraz que no da lo mínimo', () => {
    const tabla = tablaDeCambio([1, 3, 4], 9);
    const inf = (n: number) => Array.from({ length: n }, () => 'INF');
    const [antes, durante, minimo] = prepararTraza('cambio-tabla').preguntas;
    expect(antes?.esperada).toBe([...tabla.slice(0, 6), ...inf(4)].join(' '));
    expect(antes?.respuesta).toBe(`${antes?.esperada ?? ''} (un bloque de 10 int)`);
    // El primer candidato de dp[6] es dp[5] + 1 = 3; el de la moneda de 3 lo mejora después.
    expect(durante?.esperada).toBe([...tabla.slice(0, 6), 3, ...inf(3)].join(' '));
    expect(tabla[6]).toBe(2);
    expect(minimo?.esperada).toBe(String(tabla[9]));
    const voraz = prepararTraza('cambio-voraz-diez');
    expect(voraz.preguntas.map((p) => p.esperada)).toEqual(['2', '1', '4']);
    expect(vorazDeCambio([1, 3, 4], 10)).toHaveLength(4);
    expect(tablaDeCambio([1, 3, 4], 10)[10]).toBe(3);
  });

  it('el infinito se escribe INF: se avisa en la pregunta y 100000 recibe su explicación', () => {
    for (const p of prepararTraza('cambio-tabla').preguntas) {
      expect(p.texto).toMatch(/ El infinito se escribe INF\.$/);
      expect(`${p.esperada} ${p.respuesta}`).not.toContain(String(INF_CAMBIO));
    }
    // Sin infinito en el escenario, ni aviso ni explicación: las demás trazas no cambian.
    for (const id of ['cambio-voraz-diez', 'arreglo-copia', 'mitades-veinte'] as const) {
      for (const p of prepararTraza(id).preguntas) {
        expect(p.texto).not.toContain('INF');
        expect(Object.keys(p.errores).join(' ')).not.toContain(String(INF_CAMBIO));
      }
    }
    const [p] = prepararTraza('cambio-tabla').preguntas;
    if (p === undefined) throw new Error('falta la pregunta');
    const revisar = (texto: unknown) => revisarTraza(texto, p.esperada, p.cadena, p.errores);
    for (const bien of [
      '0 1 2 1 1 2 INF INF INF INF',
      '0,1,2,1,1,2,inf,Inf,INFINITO,infinito',
      '{0, 1, 2, 1, 1, 2, infinito, infinito, infinito, infinito}',
    ]) {
      expect(revisar(bien).estado, bien).toBe('bien');
    }
    const numero = revisar('0 1 2 1 1 2 100000 100000 100000 100000');
    expect(numero.estado).toBe('mal');
    expect(numero.significa).toMatch(/Los valores están bien.*se escribe INF/);
    // Entradas hostiles o a medias: mal o vacío, nunca un fallo ni la explicación de otra.
    for (const [raro, estado] of [
      ['0 1 2 1 1 2 INF INF INF', 'mal'],
      ['0 1 2 1 1 2 INF INF INF INF INF', 'mal'],
      ['0 1 2 1 1 2 100000 INF 100000 INF', 'mal'],
      ['0 1 2 1 1 2 1e5 1e5 1e5 1e5', 'mal'],
      ['0 1 2 1 1 2 ∞ ∞ ∞ ∞', 'mal'],
      ['Infinity', 'mal'],
      ['__proto__', 'mal'],
      ['constructor', 'mal'],
      ['<b>INF</b>', 'mal'],
      ['INF\nINF', 'mal'],
      ['INF '.repeat(31), 'mal'],
      ['∞', 'vacio'],
      ['   ', 'vacio'],
      [null, 'vacio'],
      [{ toString: () => p.esperada }, 'vacio'],
    ] as const) {
      expect(revisar(raro), String(raro)).toEqual({ estado });
    }
  });

  it('un valor suelto: el infinito es INF y uno sin iniciar no se pregunta', () => {
    const paso = generarPasos(escenarioNodoCadena([5, 8, 3]))[0];
    if (paso === undefined) throw new Error('falta el paso');
    const con = { tipo: 'entero', n: INF_CAMBIO, rotulo: 'INF' } as const;
    expect(destino(paso, con)).toEqual({ fichas: 'INF', palabras: 'INF' });
    expect(destino(paso, { tipo: 'entero', n: INF_CAMBIO }).fichas).toBe(String(INF_CAMBIO));
    for (const texto of ['INF', 'inf', 'Infinito', ' infinito ']) {
      expect(revisarTraza(texto, 'INF', false).estado, texto).toBe('bien');
    }
    expect(revisarTraza('100000', 'INF', false).estado).toBe('mal');
    expect(() => destino(paso, { tipo: 'entero', n: 0, sinIniciar: true })).toThrow(
      /todavía no tiene un valor conocido/,
    );
  });

  it('cada pregunta de cada traza pregunta por una línea que el escenario usa', () => {
    const lineasDe: Partial<Record<IdEscenarioMemoria, Readonly<Record<number, string>>>> = {
      'nodo-cadena': LINEAS_NODO_CADENA,
      intercambio: LINEAS_INTERCAMBIO,
      'arreglo-copia': LINEAS_ARREGLO_COPIA,
      'vector-crece': LINEAS_VECTOR,
      'pila-recursion': TEXTO_LINEAS_RECURSION.cpp,
      'lista-simple': LINEAS_LISTA_SIMPLE,
      'lista-doble': LINEAS_LISTA_DOBLE,
      'factorial-pila': LINEAS_FACTORIAL_PILA,
      // La traza de cola-estatica usa la variante circular (ColaCircular.cpp).
      'cola-estatica': LINEAS_COLA_CIRCULAR,
      'cola-prioridad': LINEAS_COLA_PRIORIDAD,
      // La traza de contar-ciclos usa la variante mitades (Conteo.cpp).
      'contar-ciclos': {
        [LINEAS_CONTEO.mitades.cabecera]: TEXTO_CONTEO.mitades.cabecera ?? '',
        [LINEAS_CONTEO.mitades.contador]: TEXTO_CONTEO.mitades.contador ?? '',
        [LINEAS_CONTEO.mitades.externo]: TEXTO_CONTEO.mitades.externo ?? '',
        [LINEAS_CONTEO.mitades.cuerpo]: TEXTO_CONTEO.mitades.cuerpo ?? '',
        [LINEAS_CONTEO.mitades.retorno]: TEXTO_CONTEO.mitades.retorno ?? '',
      },
      'cambio-pd': {
        [LINEAS_DINAMICA.montos]: TEXTO_DINAMICA.montos,
        [LINEAS_DINAMICA.guarda]: TEXTO_DINAMICA.guarda,
        [LINEAS_DINAMICA.resultado]: TEXTO_DINAMICA.resultado,
      },
      'cambio-voraz': {
        [LINEAS_VORAZ.resta]: TEXTO_VORAZ.resta,
        [LINEAS_VORAZ.suma]: TEXTO_VORAZ.suma,
        [LINEAS_VORAZ.retorno]: TEXTO_VORAZ.retorno,
      },
    };
    // Las trazas de expresión, de ordenación, de mezcla, de búsqueda y de hash no tienen
    // escenario de memoria (tienen sus tests).
    const todas: [string, DefinicionCualquiera][] = Object.entries(TRAZAS);
    const deMemoria = todas.filter((e): e is [string, DefinicionTraza] => 'escenario' in e[1]);
    expect(deMemoria.length).toBeGreaterThanOrEqual(8);
    for (const [id, def] of deMemoria) {
      const lineas = lineasDe[def.escenario];
      if (lineas === undefined) throw new Error(`${id}: escenario sin tabla de líneas en el test`);
      for (const p of def.preguntas) {
        expect(Object.hasOwn(lineas, p.despuesDeLinea), `${id}: ${String(p.despuesDeLinea)}`).toBe(
          true,
        );
      }
      expect(def.guia.comprobaciones).toHaveLength(2);
      expect(() => prepararTraza(id as keyof typeof TRAZAS)).not.toThrow();
    }
  });

  it('intercambio por referencia: a y b se siguen hasta xr e yr de main', () => {
    const t = prepararTraza('intercambio');
    expect(t.codigo).toMatchObject({ archivo: 'Intercambio.cpp', desde: 12, hasta: 17 });
    // Cuentas a mano con x = 3 e y = 8: a = b deja xr en 8 y b (yr) en 8; b = aux, yr en 3.
    expect(t.preguntas.map((p) => p.esperada)).toEqual(['8', '8', '3', '8']);
    expect(t.preguntas[1]?.texto).toBe('Después de la línea 15: ¿cuánto vale b?');
    expect(t.preguntas[0]?.errores['3']).toMatch(/a es xr/);
  });

  it('una referencia se pregunta por su nombre y vale lo que su original', () => {
    const def: DefinicionTraza = {
      ...TRAZAS.intercambio,
      preguntas: [
        { despuesDeLinea: 15, consulta: { tipo: 'valor', variable: 'a' }, pista: 'p' },
        { despuesDeLinea: 15, consulta: { tipo: 'valor', variable: 'xr' }, pista: 'p' },
      ],
    };
    const [a, xr] = prepararDefinicion(def, 'prueba').preguntas;
    expect(a?.esperada).toBe('8');
    expect(a?.esperada).toBe(xr?.esperada);
    // Fuera de la función, a ya no existe.
    expect(() =>
      prepararDefinicion(
        {
          ...def,
          preguntas: [
            { despuesDeLinea: 17, consulta: { tipo: 'valor', variable: 'a' }, pista: 'p' },
          ],
        },
        'prueba',
      ),
    ).toThrow(/«a» no existe/);
  });

  it('sin datos, la traza usa los datos por defecto de su variante', () => {
    const { titulo, escenario, variante, guia, preguntas } = TRAZAS.intercambio;
    const sinDatos: DefinicionTraza = { titulo, escenario, variante, guia, preguntas };
    expect(prepararDefinicion(sinDatos, 'prueba').preguntas.map((p) => p.esperada)).toEqual([
      '8',
      '8',
      '3',
      '8',
    ]);
  });

  it('arreglo-copia: valores de cada bloque por la ruta objeto.campo, también a través de mismo', () => {
    const t = prepararTraza('arreglo-copia');
    // Cuentas a mano con 5 8 3 1: la copia nace igual; el 9 va solo a copia; intercambiar(0, 3)
    // deja 1 8 3 5 en original; otro copia a copia; otro = mismo no cambia nada.
    expect(t.preguntas.map((p) => p.esperada)).toEqual([
      '5 8 3 1',
      '5 8 3 1',
      '1 8 3 5',
      '5 8 9 1',
      '5 8 9 1',
    ]);
    expect(t.preguntas[0]?.respuesta).toBe('5 8 3 1 (un bloque de 4 int)');
    expect(t.preguntas[0]?.cadena).toBe(false);
    expect(t.preguntas[4]?.errores['COLGANTE']).toMatch(/this == &otro/);
  });

  it('consultas de objetos, campos y arreglos mal hechas detienen el build', () => {
    const base: DefinicionTraza = TRAZAS['arreglo-copia'];
    const con = (consulta: DefinicionTraza['preguntas'][number]['consulta'], linea = 83) =>
      prepararDefinicion(
        { ...base, preguntas: [{ despuesDeLinea: linea, consulta, pista: 'p' }] },
        'prueba',
      );
    expect(con({ tipo: 'valor', variable: 'otro.tam' }).preguntas[0]?.esperada).toBe('4');
    expect(con({ tipo: 'valor', variable: 'mismo.tam' }, 89).preguntas[0]?.esperada).toBe('4');
    expect(() => con({ tipo: 'valor', variable: 'original' })).toThrow(/es un objeto/);
    expect(() => con({ tipo: 'valor', variable: 'mismo' }, 89)).toThrow(/es un objeto/);
    expect(() => con({ tipo: 'valor', variable: 'n.tam' })).toThrow(/no es un objeto/);
    expect(() => con({ tipo: 'valor', variable: 'otro.nada' })).toThrow(/no tiene el campo/);
    expect(() => con({ tipo: 'arreglo', puntero: 'otro.tam' })).toThrow(/pide un puntero/);
    expect(() => con({ tipo: 'valor', variable: 'otro.datos' })).toThrow(/no apunta a un nodo/);
    expect(() => con({ tipo: 'cadena', desde: 'otro.datos' })).toThrow(/nodo liberado o sin/);
    // Un puntero a un nodo no es un arreglo.
    expect(() =>
      prepararDefinicion(
        {
          ...TRAZAS['nodo-cadena'],
          preguntas: [
            { despuesDeLinea: 47, consulta: { tipo: 'arreglo', puntero: 'tercero' }, pista: 'p' },
          ],
        },
        'prueba',
      ),
    ).toThrow(/no apunta al inicio de un arreglo/);
  });

  describe('ramas del motor de trazas, con escenarios propios del test', () => {
    const ultimo = (operaciones: Operacion[]): Paso => {
      const pasos = generarPasos({ lineas: operaciones.length, funcion: 'main', operaciones });
      const fin = pasos.at(-1);
      if (fin === undefined) throw new Error('sin pasos');
      return fin;
    };
    const valor = (paso: Paso, ruta: string): Valor => {
      const v = buscarValor(paso, ruta);
      if (v === undefined) throw new Error(`sin ${ruta}`);
      return v;
    };

    it('valoresDelBloque: NULL, colgante, basura, puntero a la pila y a mitad de bloque', () => {
      const paso = ultimo([
        { op: 'nuevoArreglo', linea: 1, nombre: 'v', valores: [1, 2, 3] },
        { op: 'nuevoArreglo', linea: 2, nombre: 'b', valores: [null, 4] },
        { op: 'declarar', linea: 3, nombre: 'x', tipo: 'int', valor: { entero: 5 } },
        { op: 'declarar', linea: 4, nombre: 'px', tipo: 'int*', valor: { direccionDe: 'x' } },
        { op: 'declarar', linea: 5, nombre: 'p', tipo: 'int*', valor: { nulo: true } },
        { op: 'liberar', linea: 6, puntero: 'v', arreglo: true },
      ]);
      expect(valoresDelBloque(paso, valor(paso, 'p'))).toEqual({
        fichas: 'NULL',
        palabras: 'NULL',
      });
      expect(valoresDelBloque(paso, valor(paso, 'v'))).toEqual({
        fichas: 'COLGANTE',
        palabras: 'colgante (apunta al bloque liberado que tenía 1 2 3)',
      });
      expect(() => valoresDelBloque(paso, valor(paso, 'b'))).toThrow(/casillas sin un entero/);
      expect(() => valoresDelBloque(paso, valor(paso, 'px'))).toThrow(/no apunta al inicio/);
      const v = valor(paso, 'v');
      if (v.tipo !== 'puntero' || v.dir === null) throw new Error('v no es un puntero');
      const mitad = v.dir + 4;
      expect(() => valoresDelBloque(paso, { tipo: 'puntero', dir: mitad })).toThrow(
        /no apunta al inicio/,
      );
      expect(() => valoresDelBloque(paso, valor(paso, 'x'))).toThrow(/pide un puntero/);
    });

    it('referencias: a otra referencia, colgante y sin original resoluble', () => {
      const paso = ultimo([
        { op: 'declarar', linea: 1, nombre: 'x', tipo: 'int', valor: { entero: 7 } },
        { op: 'declarar', linea: 2, nombre: 'r', tipo: 'int&', valor: { variable: 'x' } },
        { op: 'declarar', linea: 3, nombre: 'r2', tipo: 'int&', valor: { variable: 'r' } },
        { op: 'asignar', linea: 4, nombre: 'r2', valor: { entero: 9 } },
      ]);
      expect(valor(paso, 'r2')).toEqual(valor(paso, 'x'));
      expect(valor(paso, 'x')).toMatchObject({ tipo: 'entero', n: 9 });
      const conRef = (id: string): Paso => ({
        ...paso,
        pila: [
          {
            funcion: 'main',
            variables: [
              {
                forma: 'referencia',
                id: 'r',
                nombre: 'r',
                tipo: 'int&',
                de: { id, nombre: 'x', funcion: 'main' },
              },
            ],
          },
        ],
      });
      expect(() => buscarValor(conRef(''), 'r')).toThrow(/«r» está colgante/);
      expect(() => buscarValor(conRef('main@0.nadie'), 'r')).toThrow(/no se pudo resolver/);
    });

    it('el error de una pregunta nombra la traza, la pregunta y la variable', () => {
      expect(() =>
        prepararDefinicion(
          {
            ...TRAZAS['arreglo-copia'],
            preguntas: [
              {
                despuesDeLinea: 83,
                consulta: { tipo: 'arreglo', puntero: 'otro.tam' },
                pista: 'p',
              },
            ],
          },
          'prueba',
        ),
      ).toThrow('traza «prueba», pregunta 1 («otro.tam»): la consulta de arreglo pide un puntero.');
    });
  });

  it('los «línea N» que citan guías, pistas y errores existen y dicen lo que se cuenta', () => {
    const textos = (id: 'intercambio' | 'arreglo-copia'): string[] => {
      const def: DefinicionTraza = TRAZAS[id];
      return [
        ...def.guia.anotar,
        ...def.guia.marcar,
        ...def.guia.comprobaciones,
        ...def.preguntas.flatMap((p) => [p.pista, ...(p.errores ?? []).map((e) => e.significa)]),
      ];
    };
    const citas = (texto: string) => [...texto.matchAll(/línea (\d+)( de Arreglo\.cpp)?/g)];
    const arreglo = leerArchivo('estructura-de-datos/00-bases/arreglo-copia', 'Arreglo.cpp').split(
      '\n',
    );
    let vistas = 0;
    for (const id of ['intercambio', 'arreglo-copia'] as const) {
      const tabla = id === 'intercambio' ? LINEAS_INTERCAMBIO : LINEAS_ARREGLO_COPIA;
      for (const t of textos(id)) {
        for (const [, n, deArreglo] of citas(t)) {
          vistas += 1;
          if (deArreglo === undefined)
            expect(Object.hasOwn(tabla, Number(n)), `${id}: ${t}`).toBe(true);
          // «el for de la línea 20 de Arreglo.cpp» (constructor de copia).
          else expect(arreglo[Number(n) - 1]).toContain('for (int i = 0; i < tam; i++)');
        }
      }
    }
    expect(vistas).toBeGreaterThanOrEqual(4);
  });

  it('una definición rota detiene el build con su motivo', () => {
    const base: DefinicionTraza = TRAZAS['nodo-cadena'];
    const con = (pregunta: DefinicionTraza['preguntas'][number]) =>
      prepararDefinicion({ ...base, preguntas: [pregunta] }, 'prueba');
    const p = base.preguntas[0];
    if (p === undefined) throw new Error('falta la pregunta');
    // La 40 está en el tramo que se muestra, pero ninguna operación la ejecuta.
    expect(() => con({ ...p, despuesDeLinea: 40 })).toThrow(/la línea 40 no se ejecuta/);
    expect(() => con({ ...p, despuesDeLinea: 999 })).toThrow(/no está en el código que se muestra/);
    expect(() => con({ ...p, consulta: { tipo: 'valor', variable: 'nadie' } })).toThrow(
      /«nadie» no existe/,
    );
    expect(() => con({ ...p, errores: [{ respuesta: '3', significa: 'x' }] })).toThrow(
      /un error típico es la respuesta correcta/,
    );
    expect(() =>
      con({
        ...p,
        errores: [
          { respuesta: 'NULL', significa: 'a' },
          { respuesta: 'nullptr', significa: 'b' },
        ],
      }),
    ).toThrow(/dos errores típicos dicen lo mismo/);
    // El error del infinito con su número se genera solo: escribirlo a mano se avisa aparte.
    const conInf: DefinicionTraza = TRAZAS['cambio-tabla'];
    const repetido = conInf.preguntas.map((q) => ({
      ...q,
      errores: [{ respuesta: `0 1 2 1 1 2${` ${String(INF_CAMBIO)}`.repeat(4)}`, significa: 'x' }],
    }));
    expect(() => prepararDefinicion({ ...conInf, preguntas: repetido }, 'prueba')).toThrow(
      /ya se genera solo/,
    );
    expect(() => con({ ...p, despuesDeLinea: 10 })).toThrow(/no está en el código que se muestra/);
    expect(() => prepararDefinicion({ ...base, variante: 'otra' }, 'prueba')).toThrow(
      /variante desconocida/,
    );
    expect(esIdTraza('nodo-cadena')).toBe(true);
    expect(esIdTraza('toString')).toBe(false);
  });
});

describe('Traza (build)', () => {
  let html = '';
  beforeAll(async () => {
    const contenedor = await AstroContainer.create();
    html = await contenedor.renderToString(Traza, { props: { traza: 'nodo-cadena' } });
  });

  it('guía de papel, código con números de línea y sin estilos en línea', () => {
    expect(html).toContain('Antes de empezar, en tu hoja:');
    expect(html).toContain('Cada new agrega exactamente una caja');
    expect(html).toContain('main.cpp con números de línea (33–68)');
    expect(etiquetas(html).filter((e) => e.atributos.has('style'))).toEqual([]);
  });

  it('sin JS: preguntas con su respuesta y pista; la parte viva nace oculta', () => {
    expect(html).toContain('Respuesta: al nodo con dato 3.');
    const vivos = etiquetas(html).filter((e) => e.atributos.has('data-traza-vivo'));
    expect(vivos.length).toBe(5);
    expect(vivos.every((v) => v.atributos.has('hidden'))).toBe(true);
  });

  it('cada campo se nombra con su enunciado (aria-labelledby a un id que existe)', () => {
    const campos = etiquetas(html).filter((e) => e.nombre === 'input');
    expect(campos).toHaveLength(4);
    for (const c of campos) {
      const ref = c.atributos.get('aria-labelledby') ?? '';
      expect(html).toContain(`id="${ref}"`);
      expect(c.atributos.get('maxlength')).toBe('120');
    }
  });

  it.each([
    ['intercambio', 'Intercambio.cpp con números de línea (12–17)', 4, 'Respuesta: 8.'],
    [
      'arreglo-copia',
      'main.cpp con números de línea (25–95)',
      5,
      'Respuesta: 1 8 3 5 (un bloque de 4 int).',
    ],
  ])('la traza %s se arma en el build', async (traza, codigo, campos, respuesta) => {
    const contenedor = await AstroContainer.create();
    const h = await contenedor.renderToString(Traza, { props: { traza } });
    expect(h).toContain(codigo);
    expect(h).toContain(respuesta);
    expect(etiquetas(h).filter((e) => e.nombre === 'input')).toHaveLength(campos);
    expect(etiquetas(h).filter((e) => e.atributos.has('style'))).toEqual([]);
  });

  it('una traza desconocida detiene el build', async () => {
    const contenedor = await AstroContainer.create();
    await expect(
      contenedor.renderToString(Traza, { props: { traza: 'no-existe' } }),
    ).rejects.toThrow(/no está en el registro de trazas/);
  });
});

describe('isla de la traza (reglas)', () => {
  const fuente = readFileSync('src/islands/practica.ts', 'utf8');
  it('modo «Lápiz / Sin pista» activo al empezar; la pista se destapa al comprobar', () => {
    expect(fuente).toContain('aplicarLapiz(true)');
    // La pista se escribe al destaparla (región viva) y el error típico va en el anuncio.
    expect(fuente).toContain('destaparPista();');
    expect(fuente).toContain('Error típico: ${r.significa}');
  });
});

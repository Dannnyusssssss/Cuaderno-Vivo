// Escenarios «cambio-voraz» y «cambio-pd» de la 3.1: corren en el motor de memoria
// con todo monto de su rango, dan lo mismo que el motor del cambio, dejan margen en
// los topes y rechazan las entradas hostiles (con líneas de prueba); después, atados
// a CambioMonedas.cpp y main.cpp reales y registrados en ESCENARIOS_MEMORIA.

import { describe, expect, it } from 'vitest';
import { pagoMinimo, tablaDeCambio, vorazDeCambio } from '../src/engines/cambio-monedas.ts';
import {
  DINAMICA,
  EJERCICIO_CAMBIO,
  FORMAS_VORAZ,
  INF_CAMBIO,
  LINEAS_DINAMICA,
  LINEAS_VORAZ,
  TEXTO_DINAMICA,
  TEXTO_VORAZ,
  VORAZ,
  codigoCambio,
  datosCambio,
  escenarioDinamica,
  escenarioVoraz,
  type FormaVoraz,
  type LineasDinamica,
  type LineasVoraz,
} from '../src/engines/escenarios/cambio.ts';
import { ESCENARIOS_MEMORIA, type Variante } from '../src/engines/escenarios/index.ts';
import {
  ErrorEscenario,
  TOPES,
  generarPasos,
  textoDeValor,
  type Escenario,
  type Paso,
} from '../src/engines/memoria.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';

const LINEAS_V: LineasVoraz = {
  total: 11,
  cabecera: 1,
  contador: 2,
  queda: 3,
  ciclo: 4,
  cabe: 5,
  resta: 6,
  suma: 7,
  retorno: 10,
  llamadaMain: 30,
  variable: 'total',
};
const LINEAS_D: LineasDinamica = {
  total: 17,
  cabecera: 1,
  reserva: 2,
  base: 3,
  infinito: 5,
  montos: 7,
  prueba: 8,
  compara: 9,
  guarda: 10,
  resultado: 14,
  libera: 15,
  retorno: 16,
  llamadaMain: 33,
  variable: 'total',
};

const montos = ({ min, max }: { min: number; max: number }) =>
  Array.from({ length: max - min + 1 }, (_, i) => min + i);
const voraces = FORMAS_VORAZ.flatMap((f) =>
  montos(VORAZ[f]).map((m): [FormaVoraz, number] => [f, m]),
);

const variable = (p: Paso | undefined, marco: number, nombre: string): string | undefined => {
  const v = p?.pila[marco]?.variables.find((x) => x.nombre === nombre);
  return v?.forma === 'simple' ? textoDeValor(v.valor) : undefined;
};
const dpDe = (p: Paso | undefined) => p?.heap[1]?.campos.map((c) => textoDeValor(c.valor));

/** Lo que todo escenario cumple; devuelve sus pasos. */
function correr(e: Escenario): Paso[] {
  const pasos = generarPasos(e);
  expect(Math.max(...pasos.map((p) => p.mensaje.length))).toBeLessThanOrEqual(TOPES.mensaje);
  expect(pasos.at(-1)?.pila).toHaveLength(1);
  return pasos;
}

describe('cambio-voraz', () => {
  it.each(voraces)('%s, m = %i: toma las monedas del motor y devuelve cuántas son', (forma, m) => {
    const { monedas } = VORAZ[forma];
    const pasos = correr(escenarioVoraz(forma, m, LINEAS_V));
    const tomadas = vorazDeCambio(monedas, m);
    expect(variable(pasos.at(-1), 0, 'total')).toBe(String(tomadas.length));
    const restas = pasos
      .filter((p) => p.linea === LINEAS_V.resta)
      .map((p) => Number(/ - (\d+) = /u.exec(p.mensaje)?.[1]));
    expect(restas).toEqual(tomadas);
    // Lo que falta y lo usado, tras cada moneda, en la pila de verdad.
    const sumas = pasos.filter((p) => p.linea === LINEAS_V.suma);
    let queda = m;
    tomadas.forEach((c, i) => {
      queda -= c;
      expect(variable(sumas[i], 1, 'queda')).toBe(String(queda));
      expect(variable(sumas[i], 1, 'usadas')).toBe(String(i + 1));
    });
    // Solo dice que es lo mínimo cuando lo es.
    const final = pasos.at(-2)?.mensaje ?? '';
    expect(final.includes('Es lo mínimo')).toBe(tomadas.length === pagoMinimo(monedas, m).length);
  });

  it('cada pregunta resalta la moneda que mira, con la i de la pila', () => {
    const pasos = correr(escenarioVoraz('falla', 6, LINEAS_V));
    const preguntas = pasos.filter((p) => p.linea === LINEAS_V.cabe);
    expect(preguntas).toHaveLength(6);
    for (const p of preguntas) {
      const celda = p.heap[0]?.campos[Number(variable(p, 1, 'i'))];
      expect(p.cambios).toContain(celda?.id);
      expect(p.mensaje).toContain(
        `moneda de ${textoDeValor(celda?.valor ?? { tipo: 'puntero', dir: null })}?`,
      );
    }
  });

  it('de principio a fin con m = 1: qué moneda prueba, qué queda y cuándo termina', () => {
    const pasos = correr(escenarioVoraz('falla', 1, LINEAS_V));
    expect(pasos.slice(4, 13).map((p) => p.mensaje)).toEqual([
      'El for empieza en i = k - 1 = 2, la última celda: la moneda mayor, de 4.',
      '¿Cabe la moneda de 4? ¿4 <= 1? No: el while termina.',
      'i-- deja i en 1: ahora prueba con la moneda de 3.',
      '¿Cabe la moneda de 3? ¿3 <= 1? No: el while termina.',
      'i-- deja i en 0: ahora prueba con la moneda de 1.',
      '¿Cabe la moneda de 1? ¿1 <= 1? Sí: se toma.',
      'queda = 1 - 1 = 0: ya no falta nada por pagar.',
      'usadas ahora guarda 1.',
      '¿Cabe la moneda de 1? ¿1 <= 0? No: el while termina.',
    ]);
    const resta = correr(escenarioVoraz('falla', 5, LINEAS_V)).find(
      (p) => p.linea === LINEAS_V.resta,
    );
    expect(resta?.mensaje).toBe('queda = 5 - 4 = 1: falta pagar 1.');
  });

  it('41 con 1, 5, 10 y 25 acierta; 6 con 1, 3 y 4 falla y lo dice', () => {
    const final = (forma: FormaVoraz, m: number) =>
      correr(escenarioVoraz(forma, m, LINEAS_V)).at(-2)?.mensaje;
    expect(final('acierta', 41)).toBe(
      'voraz devuelve 4: pagó 41 con 4 monedas (1 de 25, 1 de 10, 1 de 5 y 1 de 1). Es lo mínimo para este monto.',
    );
    expect(final('falla', 6)).toBe(
      'voraz devuelve 3: pagó 6 con 3 monedas (1 de 4 y 2 de 1). No es lo mínimo: alcanza con 2 monedas (2 de 3). Tomar la mayor primero no siempre da lo mejor.',
    );
  });
});

describe('cambio-pd', () => {
  it.each(montos(DINAMICA))('m = %i: la tabla se llena como la del motor, de INF a c(j)', (m) => {
    const dp = tablaDeCambio(DINAMICA.monedas, m);
    const pasos = correr(escenarioDinamica(m, LINEAS_D));
    expect(variable(pasos.at(-1), 0, 'total')).toBe(String(dp[m]));
    const lleno = pasos.find((p) => p.linea === LINEAS_D.infinito);
    expect(dpDe(lleno)).toEqual(['0', ...Array.from({ length: m }, () => 'INF')]);
    // Al empezar cada j, lo anterior ya es definitivo y lo demás sigue en INF.
    const vueltas = pasos.filter((p) => p.linea === LINEAS_D.montos);
    expect(vueltas).toHaveLength(m);
    vueltas.forEach((p, k) => {
      expect(variable(p, 1, 'j')).toBe(String(k + 1));
      expect(dpDe(p)).toEqual(dp.map((v, j) => (j <= k ? String(v) : 'INF')));
    });
    // Una comparación por moneda y monto, con la i de la pila en esa moneda.
    const compara = pasos.filter((p) => p.linea === LINEAS_D.compara);
    expect(compara.map((p) => variable(p, 1, 'i'))).toEqual(
      montos({ min: 1, max: m }).flatMap(() => DINAMICA.monedas.map((_, i) => String(i))),
    );
    expect(dpDe(pasos.find((p) => p.linea === LINEAS_D.resultado))).toEqual(dp.map(String));
    // El único bloque que queda vivo es el de las monedas, que es de main.
    expect(pasos.at(-1)?.heap.map((b) => b.liberado)).toEqual([false, true]);
    expect(pasos.at(-1)?.avisos).toEqual([]);
  });

  it('cada comparación resalta la celda que lee, dp[j - moneda], y la nombra', () => {
    const pasos = correr(escenarioDinamica(6, LINEAS_D));
    const compara = pasos.filter(
      (p) => p.linea === LINEAS_D.compara && p.mensaje.startsWith('Con'),
    );
    expect(compara).toHaveLength(6 + 4 + 3);
    for (const p of compara) {
      const resto =
        Number(variable(p, 1, 'j')) - (DINAMICA.monedas[Number(variable(p, 1, 'i'))] ?? Number.NaN);
      expect(p.cambios).toContain(p.heap[1]?.campos[resto]?.id);
      expect(p.mensaje).toContain(
        `${resto === 1 ? 'queda' : 'quedan'} ${String(resto)} por pagar: dp[${String(resto)}] + 1`,
      );
    }
  });

  it('m = 1: una sola celda en INF', () => {
    const mensajes = correr(escenarioDinamica(1, LINEAS_D)).map((p) => p.mensaje);
    expect(mensajes).toContain(
      'El primer for deja dp[1] en INF (infinito: 100000, un monto que todavía no se sabe pagar).',
    );
    expect(mensajes.at(-2)).toContain('1 se paga con 1 moneda (1 de 1)');
  });

  it('INF se nombra con su número una vez, y al mejorar se dice con qué moneda', () => {
    const mensajes = correr(escenarioDinamica(6, LINEAS_D)).map((p) => p.mensaje);
    expect(mensajes.filter((x) => x.includes(String(INF_CAMBIO)))).toEqual([
      'El primer for deja de dp[1] a dp[6] en INF (infinito: 100000, un monto que todavía no se sabe pagar).',
    ]);
    expect(mensajes).toContain(
      'dp[4] pasa de INF (infinito) a 2: con la moneda de 1, dp[3] + 1 = 2.',
    );
    expect(mensajes).toContain('dp[4] pasa de 2 a 1: con la moneda de 4, dp[0] + 1 = 1.');
    expect(mensajes.at(-2)).toBe(
      'dinamica devuelve 2: 6 se paga con 2 monedas (2 de 3) y no hay forma de usar menos. La tabla quedó: 0 1 2 1 1 2 2.',
    );
  });
});

describe('los topes', () => {
  // Con cualquier monto permitido sobra lugar para un paso más por vuelta: 40 operaciones.
  const MARGEN = 40;
  it('el peor monto de cada escenario deja margen en las 200 operaciones', () => {
    const peor = (de: (m: number) => Escenario, rango: { min: number; max: number }) =>
      Math.max(...montos(rango).map((m) => de(m).operaciones.length));
    const peores = {
      acierta: peor((m) => escenarioVoraz('acierta', m, LINEAS_V), VORAZ.acierta),
      falla: peor((m) => escenarioVoraz('falla', m, LINEAS_V), VORAZ.falla),
      dinamica: peor((m) => escenarioDinamica(m, LINEAS_D), DINAMICA),
    };
    expect(peores).toEqual({ acierta: 69, falla: 150, dinamica: 160 });
    expect(Math.max(...Object.values(peores))).toBeLessThanOrEqual(TOPES.operaciones - MARGEN);
  });

  it.each([0, -1, 100, 1.5, Number.NaN, Infinity])('rechaza m = %s', (m) => {
    for (const f of FORMAS_VORAZ) {
      expect(() => escenarioVoraz(f, m, LINEAS_V)).toThrow(ErrorEscenario);
    }
    expect(() => escenarioDinamica(m, LINEAS_D)).toThrow(ErrorEscenario);
  });
  it.each(['x', '', '__proto__', 'toString'])('rechaza la forma %j', (forma) => {
    expect(() => escenarioVoraz(forma as FormaVoraz, 6, LINEAS_V)).toThrow(ErrorEscenario);
  });
  it('cambio-pd no pasa de 10', () => {
    expect(() => escenarioDinamica(11, LINEAS_D)).toThrow(/de 1 a 10/u);
  });

  it('«tus datos»: un monto, con el rango y el valor por defecto de cada uno', () => {
    expect(datosCambio(VORAZ.acierta)).toEqual({
      cantidad: 1,
      min: 1,
      max: 99,
      porDefecto: [41],
      porValor: [{ nombre: 'm', min: 1, max: 99 }],
    });
    expect(datosCambio(VORAZ.falla).porDefecto).toEqual([6]);
    expect(datosCambio(DINAMICA)).toMatchObject({ max: 10, porDefecto: [6] });
  });
});

describe('atados a CambioMonedas.cpp y main.cpp reales', () => {
  /** La línea sin sangría ni el comentario del final (la vista con corchetes). */
  const codigo = (linea: string | undefined) => (linea ?? '').replace(/\s*\/\/.*$/u, '').trim();
  const lineas = (archivo: string) => leerArchivo(EJERCICIO_CAMBIO, archivo).split('\n');
  const cpp = lineas('CambioMonedas.cpp');
  const main = lineas('main.cpp');
  const FUNCIONES = [
    ['voraz', LINEAS_VORAZ, TEXTO_VORAZ],
    ['dinamica', LINEAS_DINAMICA, TEXTO_DINAMICA],
  ] as const;

  it.each(FUNCIONES)('%s: cada línea citada dice lo esperado', (funcion, l, textos) => {
    const numeros = new Map<string, unknown>(Object.entries(l));
    for (const [rol, texto] of Object.entries(textos)) {
      const n = Number(numeros.get(rol));
      expect(codigo(cpp[n - 1]), `${funcion}.${rol}`).toBe(texto);
    }
    // El tramo es una sola función: su primera llave de cierre es la última línea.
    expect(cpp.indexOf('}', l.cabecera - 1)).toBe(l.total - 1);
    expect(codigo(main[l.llamadaMain - 1])).toBe(`int ${l.variable} = ${funcion}(monedas, k, m);`);
  });

  it('el for de los montos es el segundo: el primero solo pone INF', () => {
    const { infinito, montos, prueba } = LINEAS_DINAMICA;
    expect(codigo(cpp[infinito - 2])).toBe(TEXTO_DINAMICA.montos);
    expect(montos).toBeGreaterThan(infinito);
    expect(prueba).toBe(montos + 1);
  });

  it('INF vale lo mismo en CambioMonedas.h', () => {
    expect(leerArchivo(EJERCICIO_CAMBIO, 'CambioMonedas.h')).toContain(
      `const int INF = ${String(INF_CAMBIO)};`,
    );
  });

  it('registrados con su tramo y su monto; todo paso cae dentro del código que se muestra', () => {
    const voraz: readonly Variante[] = ESCENARIOS_MEMORIA['cambio-voraz'].variantes;
    const pd: readonly Variante[] = ESCENARIOS_MEMORIA['cambio-pd'].variantes;
    expect(voraz.map((v) => v.id)).toEqual([...FORMAS_VORAZ]);
    expect(voraz.map((v) => v.datos)).toEqual(FORMAS_VORAZ.map((f) => datosCambio(VORAZ[f])));
    expect(pd.map((v) => v.datos)).toEqual([datosCambio(DINAMICA)]);
    const resultados = [
      ...voraz.map((v) => ({ v, l: LINEAS_VORAZ })),
      ...pd.map((v) => ({ v, l: LINEAS_DINAMICA })),
    ].map(({ v, l }) => {
      expect(v.codigo).toEqual(codigoCambio(l));
      const pasos = correr(v.construir(v.datos?.porDefecto ?? []));
      for (const p of pasos) {
        expect(p.linea).toBeGreaterThanOrEqual(l.cabecera);
        expect(p.linea).toBeLessThanOrEqual(l.total);
      }
      expect(() => v.construir([])).toThrow(ErrorEscenario);
      return variable(pasos.at(-1), 0, 'total');
    });
    expect(resultados).toEqual(['4', '3', '2']);
  });
});

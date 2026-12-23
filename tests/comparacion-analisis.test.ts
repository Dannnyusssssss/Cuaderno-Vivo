// Tablas y cifras de la teoría de la Unidad 3.2: el MDX es estático, así que
// todo se recalcula aquí con los motores (crecimiento, recurrencias, búsqueda,
// ordenación y el escenario de conteo) y con la salida real de Conteo.cpp. Si
// cambia un motor o alguien toca un número a mano, este test falla. También
// cuida el presupuesto de la unidad (≤ 3 bloques vivos y ≤ 2 Estudios) y que
// los enlaces a las líneas del Estudio y a otras unidades lleguen a algo que
// existe. El borrador vive en src/dev/ hasta que la unidad se publique.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  FUNCIONES_CRECIMIENTO,
  NOMBRE_FUNCION,
  agruparCifras,
  evaluarPolinomio,
  menorN0,
  tablaCrecimiento,
} from '../src/engines/crecimiento.ts';
import {
  CATALOGO_RECURRENCIAS,
  cotaTheta,
  niveles,
  teoremaMaestro,
  textoRecurrencia,
  valor,
  type Recurrencia,
} from '../src/engines/recurrencias.ts';
import { pasosBusqueda } from '../src/engines/busqueda.ts';
import { pasosBarras } from '../src/engines/ordenacion.ts';
import { vueltasConteo } from '../src/engines/escenarios/conteo.ts';
import { EJEMPLOS_TIRA } from '../src/lib/vista-busqueda.ts';
import { ESTUDIOS, esIdEstudio, esEstudioUml } from '../src/explicaciones/estudio/index.ts';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';

const ARCHIVO = 'src/content/unidades/estructura-de-datos/3-2-analisis.mdx';
const MDX = readFileSync(ARCHIVO, 'utf8');
/** Frontmatter y cuerpo (la teoría), por separado. */
const [, FRENTE_MDX = '', ...RESTO] = MDX.split(/^---\s*$/m);
/** Cada grupo de espacios y saltos como un espacio: reajustar líneas no rompe nada. */
const plano = (t: string) => t.replace(/\s+/g, ' ');
const FRENTE = plano(FRENTE_MDX);
const CUERPO_MDX = RESTO.join('---');
const CUERPO = plano(CUERPO_MDX);

/**
 * Filas de la tabla de la `<Figura>` cuyo pie empieza con `pie` (con la cabecera
 * y el separador). Las celdas numéricas llevan espacios de no separación, para
 * que «1 000 000» no se parta en tres renglones a 320 px: aquí vuelven a ser
 * espacios, los del motor.
 */
function tabla(pie: string): string[][] {
  const inicio = MDX.indexOf(`<Figura pie="${pie}`);
  expect(inicio, `falta la figura «${pie}»`).toBeGreaterThan(-1);
  const fin = MDX.indexOf('</Figura>', inicio);
  expect(fin).toBeGreaterThan(inicio);
  return MDX.slice(inicio, fin)
    .split('\n')
    .filter((l) => l.startsWith('| '))
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => c.replace(/\u00a0/gu, ' ').trim()),
    );
}
const cuerpoDe = (pie: string) => tabla(pie).slice(2);
const cabeceraDe = (pie: string) => tabla(pie)[0] ?? [];
const sinNegrita = (c: string) => c.replace(/\*\*/g, '');

describe('3.2.5: la tabla de crecimiento sale del motor', () => {
  const filas = tablaCrecimiento();

  it('las operaciones, celda por celda', () => {
    const pie = 'Cuántas operaciones hace cada función de n.';
    expect(cabeceraDe(pie).slice(1)).toEqual(FUNCIONES_CRECIMIENTO.map((f) => NOMBRE_FUNCION[f]));
    expect(cuerpoDe(pie)).toEqual(
      filas.map((f) => [f.nTexto, ...f.celdas.map((c) => c.operaciones)]),
    );
  });

  it('el tiempo a 10⁹ operaciones por segundo, celda por celda, con la suposición escrita', () => {
    const pie = 'Cuánto tardarían a 10⁹ operaciones por segundo.';
    expect(cabeceraDe(pie).slice(1)).toEqual(FUNCIONES_CRECIMIENTO.map((f) => NOMBRE_FUNCION[f]));
    expect(cuerpoDe(pie)).toEqual(filas.map((f) => [f.nTexto, ...f.celdas.map((c) => c.tiempo)]));
    expect(CUERPO).toContain('**mil millones de operaciones elementales por segundo**');
    expect(CUERPO).toContain('una máquina real hace más o menos según la operación');
  });

  it('las cifras del texto que comenta la tabla', () => {
    const celda = (n: number, f: string) =>
      filas.find((x) => x.n === n)?.celdas.find((c) => c.funcion === f)?.tiempo;
    expect(CUERPO).toContain(`con n = 50 son ${(celda(50, 'exp') ?? '?').replace('≈ ', '')}`);
    expect(CUERPO).toContain(`n = 20 ya tarda ${(celda(20, 'fact') ?? '?').replace('≈ ', '')}`);
    // «casi 10⁴⁸ años» es ≈ 9,6 · 10⁴⁷: la mantisa de la tabla pasa de 9.
    expect(celda(50, 'fact')).toMatch(/≈ 9,\d · 10⁴⁷ años$/);
    expect(CUERPO).toContain('n = 50, casi 10⁴⁸ años');
  });
});

describe('3.2.3: 3n² + 5n + 2 frente a 4n²', () => {
  const f = [3, 5, 2];
  const n2 = [1, 0, 0];

  it('cada fila con el polinomio y el «¿Cumple?» de verdad', () => {
    const filas = cuerpoDe('3n² + 5n + 2 frente a 4n²');
    expect(filas.length).toBeGreaterThanOrEqual(8);
    for (const [nTexto = '', fTexto, gTexto, cumple] of filas) {
      const n = Number(nTexto);
      const fn = evaluarPolinomio(f, n);
      const gn = 4n * evaluarPolinomio(n2, n);
      expect(fTexto, `n = ${nTexto}`).toBe(agruparCifras(String(fn)));
      expect(gTexto, `n = ${nTexto}`).toBe(agruparCifras(String(gn)));
      expect(cumple, `n = ${nTexto}`).toBe(fn <= gn ? 'Sí' : 'No');
    }
    // Las filas de 1 a 7 seguidas: el cambio de «No» a «Sí» se ve en la tabla.
    expect(filas.slice(0, 7).map((r) => r[0])).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });

  it('n₀ = 6 con c = 4, n₀ = 1 con c = 10 y ninguno con c = 3, como dice el texto', () => {
    expect(menorN0(f, n2, 4, 10_000)).toBe(6);
    expect(menorN0(f, n2, 10, 10_000)).toBe(1);
    expect(menorN0(f, n2, 3, 10_000)).toBeNull();
    expect(CUERPO).toContain('Con c = 4, n₀ = 6');
    // Los dos lados del cambio, escritos en el texto: en Esencial la tabla no se ve.
    const lados = (n: number) => [evaluarPolinomio(f, n), 4n * evaluarPolinomio(n2, n)] as const;
    const [f5, g5] = lados(5);
    const [f6, g6] = lados(6);
    expect(f5 > g5 && f6 <= g6).toBe(true);
    expect(CUERPO).toContain(`en n = 5 todavía no se cumple (${String(f5)} > ${String(g5)})`);
    expect(CUERPO).toContain(`en n = 6 ya sí (${String(f6)} ≤ ${String(g6)})`);
    expect(CUERPO).toContain('con c = 10 se cumple desde n₀ = 1 (3 + 5 + 2 = 10)');
    expect(CUERPO).toContain('Con c = 3 no se cumple nunca');
    expect(CUERPO_MDX).toContain('3n² + 5n + 2 frente a 4n²: desde n = 6 queda siempre debajo.');
  });
});

/** T(n) con la convención del cuaderno: asignación, comparación, aritmética y return = 1. */
function contarLineal(n: number): number {
  let t = 1; // int ops = 0;
  t += 1; // int i = 0
  for (let i = 0; ; i++) {
    t += 1; // i < n
    if (!(i < n)) break;
    t += 1; // ops++;
    t += 1; // i++
  }
  return t + 1; // return ops;
}

function contarCuadratica(n: number): number {
  let t = 1 + 1;
  for (let i = 0; ; i++) {
    t += 1;
    if (!(i < n)) break;
    t += 1; // int j = 0
    for (let j = 0; ; j++) {
      t += 1;
      if (!(j < n)) break;
      t += 2; // ops++ y j++
    }
    t += 1; // i++
  }
  return t + 1;
}

/** Las funciones de Conteo.cpp, línea por línea (solo el cuerpo cuenta). */
const CONTEO: Readonly<Record<string, (n: number) => number>> = {
  lineal: (n) => n,
  cuadratica: (n) => n * n,
  mitades: (n) => {
    let v = 0;
    for (let k = n; k > 1; k = Math.floor(k / 2)) v++;
    return v;
  },
  nLogN: (n) => n * (CONTEO['mitades']?.(n) ?? Number.NaN),
  cubica: (n) => n * n * n,
};

describe('3.2.2: contar un ciclo', () => {
  it('T(n) de lineal y de cuadratica, contados con la convención', () => {
    for (let n = 0; n <= 40; n++) {
      expect(contarLineal(n), `lineal(${String(n)})`).toBe(3 * n + 4);
      expect(contarCuadratica(n), `cuadratica(${String(n)})`).toBe(3 * n * n + 4 * n + 4);
    }
    expect(CUERPO).toContain('**T(n) = 3n + 4**');
    expect(CUERPO).toContain('sale 3n² + 4n + 4');
    expect(CUERPO).toContain('cuesta 3n + 2 y se repite una vez por cada vuelta de fuera');
  });

  it('la tabla de vueltas coincide con Conteo.cpp: su salida real (n = 8), el escenario y el C++ copiado', () => {
    const pie = 'Vueltas del cuerpo en cada función de Conteo.cpp';
    const nombres = cabeceraDe(pie).slice(1);
    expect(nombres).toEqual(['lineal', 'cuadratica', 'mitades', 'nLogN', 'cubica']);
    const salida = readFileSync(
      'cpp/estructura-de-datos/3-2-analisis/conteo/casos/1.salida.txt',
      'utf8',
    );
    const filas = cuerpoDe(pie);
    expect(filas.map((f) => f[0])).toEqual(['8', '16', '1000']);
    for (const [nTexto = '', ...celdas] of filas) {
      const n = Number(nTexto);
      nombres.forEach((nombre, i) => {
        const vueltas = CONTEO[nombre]?.(n) ?? Number.NaN;
        expect(celdas[i], `${nombre}(${nTexto})`).toBe(agruparCifras(String(vueltas)));
        if (n === 8) {
          expect(salida).toContain(`${nombre}(8): el cuerpo corrio ${String(vueltas)} `);
        }
        // El escenario del simulador cuenta igual donde acepta n.
        if (nombre === 'mitades' && n <= 64) expect(vueltasConteo('mitades', n)).toBe(vueltas);
      });
    }
  });
});

describe('3.2.1 y 3.2.2: búsqueda y burbuja con sus motores', () => {
  /** Las comparaciones del peor caso: todo valor presente y uno ausente entre cada par. */
  function peorCaso(alg: 'secuencial' | 'binaria', valores: readonly number[]): number {
    const ordenados = [...valores].sort((a, b) => a - b);
    const buscar = [...valores, ...ordenados.map((v) => v + 1), (ordenados[0] ?? 0) - 1].filter(
      (x) => x >= -999 && x <= 999,
    );
    return Math.max(
      ...buscar.map((x) => pasosBusqueda(alg, [...valores], x).at(-1)?.comparaciones ?? -1),
    );
  }

  it('la tabla de comparaciones: secuencial n, binaria ⌊log₂ n⌋ + 1, comprobado con el motor', () => {
    const filas = cuerpoDe('Comparaciones en el peor caso');
    const binaria = (n: number) => Math.floor(Math.log2(n)) + 1;
    for (const [nTexto = '', sec, bin] of filas) {
      const n = Number(nTexto.replace(/ /g, ''));
      expect(sec, nTexto).toBe(agruparCifras(String(n)));
      expect(bin, nTexto).toBe(String(binaria(n)));
    }
    // Con los ejemplos del bloque vivo (7 y 14 datos), el motor da lo mismo.
    const clase = EJEMPLOS_TIRA.binaria.find((e) => e.nombre === 'Ejemplo de clase');
    const catorce = EJEMPLOS_TIRA.binaria.find((e) => e.nombre === '14 números');
    const catorceSec = EJEMPLOS_TIRA.secuencial.find((e) => e.nombre === '14 números');
    if (!clase || !catorce || !catorceSec) throw new Error('faltan ejemplos de la tira');
    expect(clase.valores).toHaveLength(7);
    expect(peorCaso('binaria', clase.valores)).toBe(binaria(7));
    expect(peorCaso('secuencial', clase.valores)).toBe(7);
    expect(catorce.valores).toHaveLength(14);
    expect(peorCaso('binaria', catorce.valores)).toBe(4);
    expect(peorCaso('secuencial', catorceSec.valores)).toBe(14);
    expect(CUERPO).toContain('con 4 comparaciones como mucho');
    expect(CUERPO).toContain('las revisa todas: 14');
    expect(CUERPO).toContain('la secuencial hace un millón de comparaciones y la binaria, 20');
  });

  it('la burbuja: pasadas, comparaciones e intercambios de cada entrada', () => {
    for (const [entrada = '', , pasadas, comparaciones, intercambios] of cuerpoDe(
      'La burbuja de la 2.1 con la bandera',
    )) {
      const pasos = pasosBarras('burbuja', entrada.split(' ').map(Number));
      const cuantas = (linea: string) => pasos.filter((p) => p.linea === linea).length;
      expect(pasadas, entrada).toBe(String(cuantas('reset')));
      expect(comparaciones, entrada).toBe(String(cuantas('cmp')));
      expect(intercambios, entrada).toBe(String(cuantas('s1')));
    }
    // Mejor n − 1 y peor n(n − 1)/2 con n = 6, como dice el texto.
    const cmp = (v: number[]) => pasosBarras('burbuja', v).filter((p) => p.linea === 'cmp').length;
    expect(cmp([1, 2, 3, 4, 5, 6])).toBe(5);
    expect(cmp([6, 5, 4, 3, 2, 1])).toBe(15);
    expect(CUERPO).toContain('n(n − 1)/2: con n = 6, 15');
    // Lo que el texto pide escribir en «Tus datos» es la fila de la tabla, y lo
    // que dice del ejemplo «Casi ordenado» (5 datos) es lo que trae el bloque.
    expect(CUERPO).toContain(
      'escribe en «Tus datos» 2 1 3 4 5 6 y compáralo con «Inverso (peor caso)»',
    );
    expect(CUERPO).toContain('(Su ejemplo «Casi ordenado» trae 5 datos, no 6.)');
    expect(cmp([2, 1, 3, 4, 5, 6])).toBe(9);
  });
});

/** «T(n) = 2 · T(n/2) + n», sin el caso base que agrega textoRecurrencia. */
const recurrenciaSinBase = (r: Recurrencia) => textoRecurrencia(r).replace(/, T\(.*$/, '');

describe('3.2.6: recurrencias con el motor', () => {
  it('la tabla de recurrencias: forma, caso base, valor y Θ', () => {
    const filas = cuerpoDe('Recurrencias de las unidades anteriores');
    const cerradas: Readonly<Record<string, (n: number) => bigint>> = {
      n: (n) => BigInt(n),
      'log₂ n + 1': (n) => BigInt(Math.log2(n) + 1),
      'n(n + 1)/2': (n) => BigInt((n * (n + 1)) / 2),
      '2ⁿ − 1': (n) => 2n ** BigInt(n) - 1n,
      'n log₂ n': (n) => BigInt(n * Math.log2(n)),
    };
    const usadas = ['factorial', 'binaria', 'suma', 'hanoi', 'mezcla'] as const;
    expect(filas).toHaveLength(usadas.length);
    filas.forEach(([, rec, base, cerrada = '', nTexto = '', tTexto, theta], i) => {
      const nombre = usadas[i];
      if (nombre === undefined) throw new Error('fila de más');
      const r = CATALOGO_RECURRENCIAS[nombre];
      const n = Number(nTexto);
      expect(rec, nombre).toBe(recurrenciaSinBase(r));
      expect(base, nombre).toBe(`T(1) = ${String(r.t1)}`);
      expect(tTexto, nombre).toBe(String(valor(r, n)));
      expect(cerradas[cerrada]?.(n), `${nombre}: ${cerrada}`).toBe(valor(r, n));
      expect(theta, nombre).toBe(cotaTheta(r));
    });
  });

  it('la tabla por niveles de la mezcla con n = 16', () => {
    const r = CATALOGO_RECURRENCIAS.mezcla;
    const filas = cuerpoDe('T(n) = 2 · T(n/2) + n con n = 16 y T(1) = 0');
    const nivelesMotor = niveles(r, 16);
    const total = filas.at(-1) ?? [];
    expect(sinNegrita(total[0] ?? '')).toBe('Total');
    expect(sinNegrita(total[4] ?? '')).toBe(String(valor(r, 16)));
    expect(filas.slice(0, -1)).toEqual(
      nivelesMotor.map((v) => [
        v.hojas ? `${String(v.nivel)} (hojas)` : String(v.nivel),
        String(v.llamadas),
        String(v.tamano),
        String(v.costoLlamada),
        String(v.costoNivel),
      ]),
    );
    expect(nivelesMotor.reduce((s, v) => s + v.costoNivel, 0n)).toBe(valor(r, 16));
    expect(CUERPO).toContain(`Con T(1) = 0, 16 · 4 = ${String(valor(r, 16))}`);
    expect(cotaTheta(r)).toBe('Θ(n log n)');
  });

  it('el teorema maestro aplicado: comparación y resultado de cada fila', () => {
    const filas = cuerpoDe('El teorema aplicado');
    expect(filas.length).toBeGreaterThanOrEqual(5);
    for (const [rec = '', comparacion, resultado] of filas) {
      const m = /^T\(n\) = (?:(\d) · )?T\(n\/(\d)\) \+ (1|n|n²)$/u.exec(rec);
      if (!m) throw new Error(`recurrencia que el test no lee: ${rec}`);
      const p = { '1': 0, n: 1, 'n²': 2 }[m[3] as '1' | 'n' | 'n²'];
      const r: Recurrencia = {
        forma: 'divide',
        a: Number(m[1] ?? 1),
        b: Number(m[2]),
        c: 1,
        p,
        t1: 1,
      };
      expect(rec).toBe(recurrenciaSinBase(r));
      const t = teoremaMaestro(r);
      expect(comparacion, rec).toBe(t.comparacion);
      const esperado =
        t.kAproximado === null ? t.theta : `${t.theta}, con k = ${t.k ?? '?'} ≈ ${t.kAproximado}`;
      expect(resultado, rec).toBe(esperado);
    }
  });

  it('las llamadas de fib(n): 2 · fib(n + 1) − 1', () => {
    const [cabecera = [], , fila = []] = tabla('Llamadas de fib(n) recursivo');
    const ns = cabecera.slice(1).map(Number);
    expect(ns.length).toBeGreaterThanOrEqual(4);
    expect(fila.slice(1)).toEqual(
      ns.map((n) => agruparCifras(String(valor(CATALOGO_RECURRENCIAS.fibonacci, n)))),
    );
    expect(cotaTheta(CATALOGO_RECURRENCIAS.fibonacci)).toBe('Θ(φⁿ)');
    expect(CUERPO).toContain('Eso es Θ(φⁿ)');
  });
});

describe('presupuesto y enlaces', () => {
  const usados = (nombre: string) =>
    [...CUERPO_MDX.matchAll(new RegExp(`<${nombre}[\\s/>]`, 'gu'))].length;

  it('a lo sumo 3 bloques vivos montados y 2 Estudios', () => {
    const vivos = [
      'SimuladorMemoria',
      'ArbolLlamadas',
      'Hanoi',
      'PilaExpresiones',
      'BarrasOrdenacion',
      'Cubetas',
      'CintasMezcla',
      'TiraBusqueda',
      'CasillasHash',
      'ArbolBinario',
      'ArbolMultivia',
      'GrafoVivo',
    ];
    for (const v of vivos) expect(COMPONENTES_MDX, v).toContain(v);
    expect(vivos.reduce((s, v) => s + usados(v), 0)).toBe(3);
    expect(usados('Estudio')).toBe(2);
  });

  it('cada enlace a una línea del Estudio cae en el primer renglón de un tramo, y el texto la nombra', () => {
    const enlaces = [...CUERPO_MDX.matchAll(/\[([^\]]+)\]\(#estudio-([a-z0-9-]+)-l(\d+)\)/gu)];
    expect(enlaces.length).toBeGreaterThanOrEqual(8);
    for (const [, texto = '', id = '', linea = ''] of enlaces) {
      expect(esIdEstudio(id), id).toBe(true);
      const def = ESTUDIOS[id as keyof typeof ESTUDIOS];
      if (esEstudioUml(def)) throw new Error(`${id} es de diagrama`);
      const primeras = def.tramos.map((t) => t.lineas[0]?.n);
      expect(primeras, `${id} l${linea}`).toContain(Number(linea));
      expect(texto, `${id} l${linea}`).toContain(linea);
      expect(CUERPO_MDX).toContain(`<Estudio estudio="${id}"`);
    }
  });

  it('los enlaces a otras unidades van a un subtema que existe', () => {
    const enlaces = [...CUERPO_MDX.matchAll(/\]\(\.\.\/(\d)-(\d)\/#(\d)-(\d)-(\d)\)/gu)];
    expect(enlaces.length).toBeGreaterThanOrEqual(3);
    const archivos: Readonly<Record<string, string>> = {
      '1-2': '1-2-recursividad.mdx',
      '2-1': '2-1-ordenacion-interna.mdx',
      '2-2': '2-2-ordenacion-externa.mdx',
      '2-3': '2-3-busqueda.mdx',
    };
    for (const [enlace, u1, u2, s1, s2, s3] of enlaces) {
      expect(`${s1 ?? ''}-${s2 ?? ''}`, enlace).toBe(`${u1 ?? ''}-${u2 ?? ''}`);
      const archivo = archivos[`${u1 ?? ''}-${u2 ?? ''}`];
      if (archivo === undefined) throw new Error(`unidad sin archivo en el test: ${enlace}`);
      const texto = readFileSync(`src/content/unidades/estructura-de-datos/${archivo}`, 'utf8');
      expect(texto, enlace).toMatch(
        new RegExp(`^## ${s1 ?? ''}\\.${s2 ?? ''}\\.${s3 ?? ''} `, 'mu'),
      );
    }
  });

  it('el frontmatter declara sinChips y no inventa chips', () => {
    expect(FRENTE).toContain("sinChips: 'La 3.2 enseña a calcular los chips");
    expect(FRENTE).not.toMatch(/^chips:/mu);
  });
});

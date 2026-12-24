// Tablas y cifras de la teoría de la Unidad 3.1: el MDX es estático, así que todo
// se recalcula aquí con los motores (cambio de monedas y su árbol, mochila,
// reinas y recurrencias) y con las salidas reales de los programas. Si cambia un
// motor o alguien toca un número a mano, este test falla. También cuida el
// presupuesto de la unidad (≤ 4 bloques vivos y ≤ 3 Estudios), que lo visible en
// Esencial no remita a algo oculto, los enlaces, y que ni la teoría ni los
// Estudios cuenten los dos fallos de «Encuentra el bug» de estos programas. El
// borrador vive en src/dev/ hasta que la unidad se publique.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  cuentasDeCambio,
  pagoMinimo,
  tablaDeCambio,
  vorazDeCambio,
} from '../src/engines/cambio-monedas.ts';
import { arbolDeCambio } from '../src/engines/arbol-cambio.ts';
import { agruparCifras } from '../src/engines/crecimiento.ts';
import { resolverMochila } from '../src/engines/mochila.ts';
import { CATALOGO_RECURRENCIAS, valor } from '../src/engines/recurrencias.ts';
import { contarReinas } from '../src/engines/reinas.ts';
import { ESCENARIOS_MEMORIA } from '../src/engines/escenarios/index.ts';
import { ESTUDIOS, esIdEstudio, esEstudioUml } from '../src/explicaciones/estudio/index.ts';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import { leerBugDe } from '../src/lib/ejercicios-cpp.ts';

const ARCHIVO = 'src/dev/unidad-3-1.mdx';
const MDX = readFileSync(ARCHIVO, 'utf8');
const [, FRENTE_MDX = '', ...RESTO] = MDX.split(/^---\s*$/m);
/** Cada grupo de espacios (también los de no separación) como uno solo. */
const plano = (t: string) => t.replace(/\s+/g, ' ');
const FRENTE = plano(FRENTE_MDX);
const CUERPO_MDX = RESTO.join('---');
const CUERPO = plano(CUERPO_MDX);

const MONEDAS = [1, 3, 4];
const PESOS = [3, 4, 2, 5];
const VALORES = [4, 5, 3, 5];
const CAPACIDAD = 7;
const EJERCICIOS = 'cpp/estructura-de-datos/3-1-metodologias';

/** El trozo del MDX de la `<Figura>` cuyo pie empieza con `pie`. */
function figura(pie: string): string {
  const inicio = MDX.indexOf(`pie="${pie}`);
  expect(inicio, `falta la figura «${pie}»`).toBeGreaterThan(-1);
  return MDX.slice(inicio, MDX.indexOf('</Figura>', inicio));
}
/** Sus filas, sin la cabecera ni el separador; el espacio de no separación vuelve a ser espacio. */
const filasDe = (pie: string): string[][] =>
  figura(pie)
    .split('\n')
    .filter((l) => l.startsWith('| '))
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => plano(c).trim()),
    );
const cabeceraDe = (pie: string) => filasDe(pie)[0] ?? [];
const cuerpoDe = (pie: string) => filasDe(pie).slice(2);
const cifra = (n: number) => agruparCifras(String(n));
const suma = (pago: readonly number[]) => pago.join(' + ');

describe('cambio de monedas: el motor manda', () => {
  const seis = cuentasDeCambio(MONEDAS, 6);

  it('la tabla de llamadas, celda por celda', () => {
    const pie = 'Llamadas para calcular c(m)';
    expect(cabeceraDe(pie)).toEqual([
      'm',
      'Todas',
      'Con tabla',
      'Vuelta atrás sin poda',
      'Vuelta atrás con poda',
    ]);
    const filas = cuerpoDe(pie);
    expect(filas.map((f) => f[0])).toEqual(['6', '10', '20', '30']);
    for (const [m = '', ...celdas] of filas) {
      const c = cuentasDeCambio(MONEDAS, Number(m));
      expect(celdas, `m = ${m}`).toEqual([c.todas, c.tabla, c.sinPoda, c.poda].map(cifra));
    }
  });

  it('las cifras de c(6) en el texto', () => {
    expect(CUERPO).toContain(`Son **${cifra(seis.todas)} llamadas** para un monto de 6`);
    expect(CUERPO).toContain(`las ${cifra(seis.todas)} llamadas bajan a **${cifra(seis.tabla)}**`);
    expect(CUERPO).toContain(
      `Son **${cifra(seis.poda)} llamadas**; sin la poda serían ${cifra(seis.sinPoda)}.`,
    );
    expect(CUERPO).toContain(`Y no ${cifra(seis.todas)}, como en 3.1.1`);
    expect(CUERPO).toContain(
      `con m = 30 ya son ${cifra(cuentasDeCambio(MONEDAS, 30).todas)} llamadas`,
    );
    expect(FRENTE).toContain(
      `${cifra(seis.todas)} en c(6) con 1, 3 y 4, en vez de ${cifra(seis.tabla)}`,
    );
  });

  it('c(2) se calcula tantas veces como nodos tiene el árbol', () => {
    const arbol = arbolDeCambio('todas', '1-3-4', 6);
    const veces = arbol.nodos.filter((n) => n.m === 2).length;
    expect(CUERPO).toContain(`c(2) se calcula ${String(veces)} veces`);
    expect(CUERPO).toContain(`c(2) aparece ${String(veces)} veces`);
  });

  it('cada unidad de monto multiplica las llamadas por 1,6, como dice el texto', () => {
    const razon = cuentasDeCambio(MONEDAS, 30).todas / cuentasDeCambio(MONEDAS, 29).todas;
    expect(razon.toFixed(1)).toBe('1.6');
    expect(CUERPO).toContain('multiplica las llamadas por 1,6 más o menos');
  });

  it('el recorrido con poda: las soluciones y las dos ramas cortadas, en ese orden', () => {
    const { nodos } = arbolDeCambio('poda', '1-3-4', 6);
    const hojas = nodos
      .filter((n) => n.clase === 'solucion' || n.clase === 'podada')
      .map((n) => [n.clase, n.usadas, n.m]);
    expect(hojas).toEqual([
      ['solucion', 3, 0],
      ['solucion', 2, 0],
      ['podada', 2, 2],
      ['podada', 1, 5],
    ]);
    expect(CUERPO).toContain('4, 4 + 1 y 4 + 1 + 1: primera solución, con 3 monedas.');
    expect(CUERPO).toContain('3 y 3 + 3: segunda solución, con 2.');
    expect(CUERPO).toContain('prueba 3 + 1: falta pagar 2,');
    expect(CUERPO).toContain('1: falta pagar 5,');
  });

  it('voraz frente al mínimo: pagos y veredicto', () => {
    const filas = cuerpoDe('Lo que paga el voraz frente al pago mínimo.');
    expect(filas.length).toBe(3);
    for (const [conjunto = '', monto = '', voraz, minimo, acierta] of filas) {
      const monedas = (conjunto.match(/\d+/g) ?? []).map(Number);
      const v = vorazDeCambio(monedas, Number(monto));
      const p = pagoMinimo(monedas, Number(monto));
      expect([voraz, minimo], `${conjunto}, ${monto}`).toEqual([suma(v), suma(p)]);
      expect(acierta, `${conjunto}, ${monto}`).toBe(v.length === p.length ? 'Sí' : 'No');
    }
    expect(filas.map((f) => f[4])).toContain('No');
  });

  it('cuándo acierta: con 1, 3 y 4 falla por primera vez en 6; 1, 5, 10 y 25 y 1, 5, 10 y 50, nunca', () => {
    const fallos = (monedas: number[]) =>
      Array.from({ length: 99 }, (_, i) => i + 1).filter(
        (m) => vorazDeCambio(monedas, m).length !== tablaDeCambio(monedas, m)[m],
      );
    expect(fallos(MONEDAS)[0]).toBe(6);
    expect(FRENTE).toContain('acierta en todos los montos del 1 al 5 y falla en el 6');
    expect(fallos([1, 5, 10, 25])).toEqual([]);
    expect(fallos([1, 5, 10, 50])).toEqual([]);
    const divide = (m: number[]) => m.every((c, i) => i === 0 || c % (m[i - 1] ?? 0) === 0);
    expect([divide([1, 5, 10, 50]), divide([1, 5, 10, 25])]).toEqual([true, false]);
    expect(CUERPO).toContain('cada moneda divide a la siguiente, como 1, 5, 10 y 50');
    expect(CUERPO).toContain('1, 5, 10 y 25 es canónico, aunque 10 no divide a 25');
    expect(CUERPO).toContain('O(k + monedas entregadas)');
    expect(FRENTE).toContain('O(k + monedas entregadas)');
  });

  it('la tabla dp, sus pagos y los tres candidatos del 6', () => {
    const pie = 'La tabla dp con monedas de 1, 3 y 4';
    const dp = tablaDeCambio(MONEDAS, 6);
    expect(cabeceraDe(pie)).toEqual(['j', ...dp.map((_, j) => String(j))]);
    const [fila, pagos] = cuerpoDe(pie);
    expect(fila?.slice(1)).toEqual(dp.map(String));
    expect(pagos?.slice(1)).toEqual(
      dp.map((_, j) => (j === 0 ? '—' : suma(pagoMinimo(MONEDAS, j)))),
    );
    const candidato = (d: number) =>
      `\`dp[${String(6 - d)}] + 1\` = ${String((dp[6 - d] ?? Number.NaN) + 1)}`;
    expect(CUERPO).toContain(`${candidato(1)}, ${candidato(3)} y ${candidato(4)}`);
  });

  it('la tabla final: lo que cuesta c(6) con cada método', () => {
    const c6 = new Map(cuerpoDe('Los cinco métodos').map((f) => [f[0], f[3]]));
    const minimo = String(pagoMinimo(MONEDAS, 6).length);
    expect(c6.get('Búsqueda exhaustiva')).toBe(`${minimo} monedas, ${cifra(seis.todas)} llamadas`);
    expect(c6.get('Voraz')).toBe(
      `${String(vorazDeCambio(MONEDAS, 6).length)} monedas, sin recursión`,
    );
    expect(c6.get('Programación dinámica')).toBe(
      `${minimo} monedas, ${String(tablaDeCambio(MONEDAS, 6).length)} celdas`,
    );
    expect(c6.get('Backtracking')).toBe(`${minimo} monedas, ${cifra(seis.poda)} llamadas`);
    expect(c6.size).toBe(5);
  });
});

describe('3.1.3: la mezcla', () => {
  const salida = readFileSync(`${EJERCICIOS}/orden-mezcla/casos/1.salida.txt`, 'utf8');
  const numeros = (rotulo: string) =>
    (new RegExp(`${rotulo}\\s*([\\d ]+)`, 'u').exec(salida)?.[1] ?? '')
      .trim()
      .split(' ')
      .map(Number);
  const entrada = numeros('Antes:');

  it('la tabla por niveles: los tramos ordenados y lo que pasa por la mezcla', () => {
    const pie = `${entrada.join(' ')} por mezcla`;
    const filas = cuerpoDe(pie);
    const total = filas.pop();
    expect(filas.map((f) => f[0])).toEqual(['1', '2', '4', '8']);
    for (const [largo = '', tramos] of filas) {
      const n = Number(largo);
      const esperado: string[] = [];
      for (let i = 0; i < entrada.length; i += n) {
        esperado.push(
          entrada
            .slice(i, i + n)
            .sort((a, b) => a - b)
            .join(' '),
        );
      }
      expect(tramos, `tramos de ${largo}`).toBe(esperado.join(' · '));
    }
    expect(filas.at(-1)?.[1]).toBe(numeros('Despues:').join(' '));
    expect(filas.map((f) => Number(f[2]))).toEqual([0, 8, 8, 8]);
    expect(total?.[2]).toBe('**24**');
  });

  it('24 elementos: la salida real del programa y T(8) de la recurrencia', () => {
    expect(salida).toContain('Elementos que pasaron por la mezcla: 24.');
    expect(Number(valor(CATALOGO_RECURRENCIAS.mezcla, 8))).toBe(24);
    expect(CUERPO).toContain('Con n = 8 son 8 · log₂ 8 = 24');
  });
});

describe('3.1.4: la mochila', () => {
  const { tabla, valor: mejor, peso, elegidos } = resolverMochila(PESOS, VALORES, CAPACIDAD);
  const t = (i: number, w: number) => String(tabla[i]?.[w]);

  it('la tabla, celda por celda, con el peso y el valor de cada objeto', () => {
    const pie = 'La mochila con capacidad 7';
    expect(cabeceraDe(pie).slice(1)).toEqual((tabla[0] ?? []).map((_, w) => String(w)));
    expect(cuerpoDe(pie)).toEqual(
      tabla.map((fila, i) => [
        i === 0
          ? 'Ninguno'
          : `${String(i)}: pesa ${String(PESOS[i - 1])}, vale ${String(VALORES[i - 1])}`,
        ...fila.map(String),
      ]),
    );
  });

  it('es el caso 1 del programa', () => {
    const entrada = readFileSync(`${EJERCICIOS}/mochila/casos/1.entrada.txt`, 'utf8');
    const datos = PESOS.flatMap((p, i) => [p, VALORES[i]]);
    expect(entrada.trim().split(/\s+/).map(Number)).toEqual([1, CAPACIDAD, 4, ...datos, 0]);
  });

  it('las celdas que lee el texto y los objetos que se llevan', () => {
    expect(CUERPO).toContain(
      `La celda \`t[2][7]\`: sin el objeto 2, ${t(1, 7)}; con él, \`t[1][3] + 5\` = ${t(1, 3)} + 5 = ${t(2, 7)}. Gana ${t(2, 7)}.`,
    );
    expect(CUERPO).toContain(`\`t[4][7]\` = ${String(mejor)}`);
    expect([t(4, 7) === t(3, 7), t(3, 7) === t(2, 7), t(2, 7) === t(1, 7)]).toEqual([
      true,
      true,
      false,
    ]);
    expect(CUERPO).toContain(`el 2 está (${t(2, 7)} frente a ${t(1, 7)})`);
    expect(CUERPO).toContain(`En \`t[1][3]\` pasa de ${t(0, 3)} a ${t(1, 3)}`);
    expect(CUERPO).toContain(`Son los objetos ${elegidos.join(' y ')}, que pesan ${String(peso)}.`);
  });

  it('el voraz por unidad de peso se queda en 7; el objeto repetido daría 8 en vez de 4', () => {
    const vorazPor = (clave: (i: number) => number) => {
      let queda = CAPACIDAD;
      const lleva: number[] = [];
      for (const i of [0, 1, 2, 3].sort((a, b) => clave(b) - clave(a))) {
        if ((PESOS[i] ?? 0) > queda) continue;
        queda -= PESOS[i] ?? 0;
        lleva.push(i + 1);
      }
      return { lleva, total: lleva.reduce((s, i) => s + (VALORES[i - 1] ?? 0), 0) };
    };
    expect(vorazPor((i) => (VALORES[i] ?? 0) / (PESOS[i] ?? 1))).toEqual({
      lleva: [3, 1],
      total: 7,
    });
    expect(CUERPO).toContain(
      'se lleva el 3 y el 1, ya no cabe ninguno de los otros y se queda en 7',
    );
    expect(resolverMochila([3], [4], 7).valor).toBe(4);
    expect(FRENTE).toContain('pesa 3 y vale 4, y capacidad 7, la tabla dice 8 en lugar de 4');
  });
});

describe('3.1.5: las reinas', () => {
  it('la tabla: tableros, llamadas y soluciones', () => {
    const filas = cuerpoDe('Las n reinas: tableros');
    expect(filas.map((f) => f[0])).toEqual(['4', '5', '6', '8']);
    for (const [n = '', ...celdas] of filas) {
      const r = contarReinas(Number(n));
      expect(celdas, `n = ${n}`).toEqual(
        [Number(n) ** Number(n), r.llamadas, r.soluciones].map(cifra),
      );
    }
  });

  it('lo que crecen con poda, como dice el texto', () => {
    const [cuatro, ocho] = [4, 8].map((n) => String(contarReinas(n).llamadas));
    expect(CUERPO).toContain(
      `pasan de ${cuatro ?? ''} llamadas con n = 4 a ${ocho ?? ''} con n = 8`,
    );
  });

  it('n = 4: las soluciones y la primera', () => {
    const { soluciones, primera } = contarReinas(4);
    expect(CUERPO).toContain(`Con n = 4 hay ${String(soluciones)} soluciones.`);
    const [ultima, ...antes] = [...(primera ?? [])].reverse();
    expect(CUERPO).toContain(
      `en las columnas ${antes.reverse().join(', ')} y ${String(ultima)}, contando desde 0`,
    );
  });
});

/** Las explicaciones de un Estudio de código, en texto. */
function notasDe(id: 'cambio-monedas-cpp' | 'orden-mezcla-cpp' | 'reinas-cpp'): string[] {
  return ESTUDIOS[id].tramos.flatMap((t) => [t.corta, ...Object.values(t.mas ?? {})]);
}

describe('las cifras de los Estudios', () => {
  it('las llamadas, el monto 9 y los elementos de la mezcla', () => {
    const c = cuentasDeCambio(MONEDAS, 6);
    const cambio = notasDe('cambio-monedas-cpp').join('\n');
    expect(cambio).toContain(`al terminar vale ${String(c.todas)}`);
    expect(cambio).toContain(`hace ${String(c.tabla)} llamadas en vez de ${String(c.todas)}`);
    expect(vorazDeCambio(MONEDAS, 9).filter((m) => m === 4)).toHaveLength(2);
    expect(cambio).toContain('el monto 9 toma dos veces la de 4');
    expect(cambio).toContain(
      `devuelve ${String(vorazDeCambio(MONEDAS, 6).length)} y alcanza con ${String(pagoMinimo(MONEDAS, 6).length)}`,
    );
    expect(notasDe('orden-mezcla-cpp').join('\n')).toContain('24 con 8 valores');
    expect(notasDe('reinas-cpp').join('\n')).toContain(
      `Con \`n = 4\` se llama ${String(contarReinas(4).llamadas)} veces`,
    );
  });
});

describe('presupuesto, Esencial y enlaces', () => {
  const usados = (nombre: string) =>
    [...CUERPO_MDX.matchAll(new RegExp(`<${nombre}[\\s/>]`, 'gu'))].length;
  /** Lo que se ve en Esencial: los bloques marcados, sin sus etiquetas de apertura. */
  const visibles = [
    ...CUERPO_MDX.matchAll(/<(Esencial|Critico)>([\s\S]*?)<\/\1>/gu),
    ...CUERPO_MDX.matchAll(/<(Definicion|Figura|Formula)\b[^>]*\besencial\s*>([\s\S]*?)<\/\1>/gu),
  ].map((m) => plano(m[2] ?? ''));

  it('4 bloques vivos montados y 3 Estudios, todos en Esencial', () => {
    const vivos = [
      'SimuladorMemoria',
      'ArbolLlamadas',
      'ArbolCambio',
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
    expect(vivos.reduce((s, v) => s + usados(v), 0)).toBe(4);
    expect([usados('ArbolCambio'), usados('SimuladorMemoria')]).toEqual([2, 2]);
    expect(usados('Estudio')).toBe(3);
    const bloques = CUERPO_MDX.match(/<(ArbolCambio|SimuladorMemoria|Estudio)\s[^>]*>/gu) ?? [];
    expect(bloques).toHaveLength(7);
    for (const b of bloques) expect(b).toMatch(/ esencial \/>$/u);
  });

  it('del código completo, solo la mochila (la que no tiene Estudio) va en Esencial', () => {
    const codigos = [
      ...CUERPO_MDX.matchAll(/<BloqueCodigo ejercicio="[^"]*\/([a-z-]+)"([^>]*)>/gu),
    ];
    expect(codigos.map((m) => m[1])).toEqual([
      'mochila',
      'cambio-monedas',
      'orden-mezcla',
      'reinas',
    ]);
    expect(codigos.filter((m) => m[2]?.includes('esencial')).map((m) => m[1])).toEqual(['mochila']);
  });

  it('cada subtítulo tiene algo que ver en Esencial', () => {
    const secciones = CUERPO_MDX.split(/^(?=#{2,3} )/mu).filter((s) => s.startsWith('#'));
    expect(secciones.length).toBeGreaterThanOrEqual(15);
    for (const s of secciones) {
      expect(s, s.split('\n')[0]).toMatch(/<Esencial>|<Critico>|\besencial\s*\/?>/u);
    }
  });

  it('lo visible en Esencial no remite a lo que solo está en Completo', () => {
    expect(visibles.length).toBeGreaterThan(25);
    for (const v of visibles) {
      expect(v).not.toMatch(
        /(tabla|figura|lista|párrafo|texto) (de (arriba|abajo)|anterior|siguiente)/iu,
      );
      expect(v).not.toMatch(/otros tres programas|#codigo-|código completo/iu);
    }
  });

  it('cada enlace a una línea cae en el primer renglón de un tramo de un Estudio visible en Esencial', () => {
    const enlaces = [...CUERPO_MDX.matchAll(/\[([^\]]+)\]\(#estudio-([a-z0-9-]+)-l(\d+)\)/gu)];
    expect(enlaces.length).toBeGreaterThanOrEqual(16);
    for (const [, texto = '', id = '', linea = ''] of enlaces) {
      if (!esIdEstudio(id)) throw new Error(`Estudio desconocido: ${id}`);
      const def = ESTUDIOS[id];
      if (esEstudioUml(def)) throw new Error(`${id} es de diagrama`);
      const tramo = def.tramos.find((t) => t.lineas[0]?.n === Number(linea));
      expect(tramo, `${id} l${linea}`).toBeDefined();
      // El texto nombra la primera línea y la última del tramo («líneas 25 a 28»).
      const citadas = (texto.match(/\d+/gu) ?? []).map(Number);
      expect(citadas[0], texto).toBe(Number(linea));
      expect(citadas.at(-1), texto).toBe(tramo?.lineas.at(-1)?.n);
      expect(CUERPO_MDX).toContain(`<Estudio estudio="${id}" esencial />`);
    }
  });

  it('los enlaces a otras unidades y a esta van a un subtema que existe', () => {
    const archivos: Readonly<Record<string, string>> = {
      '1-2': '1-2-recursividad.mdx',
      '2-1': '2-1-ordenacion-interna.mdx',
      '2-2': '2-2-ordenacion-externa.mdx',
      '2-3': '2-3-busqueda.mdx',
      '2-5': '2-5-grafos.mdx',
      '3-2': '3-2-analisis.mdx',
    };
    const enlaces = [...CUERPO_MDX.matchAll(/\]\(\.\.\/(\d-\d)\/#(\d)-(\d)-(\d)\)/gu)];
    expect(new Set(enlaces.map((e) => e[1]))).toEqual(new Set(Object.keys(archivos)));
    for (const [enlace, unidad = '', s1 = '', s2 = '', s3 = ''] of enlaces) {
      expect(`${s1}-${s2}`, enlace).toBe(unidad);
      const texto = readFileSync(
        `src/content/unidades/estructura-de-datos/${archivos[unidad] ?? ''}`,
        'utf8',
      );
      expect(texto, enlace).toMatch(new RegExp(`^## ${s1}\\.${s2}\\.${s3} `, 'mu'));
    }
    const propios = [...CUERPO_MDX.matchAll(/\]\(#(\d-\d-\d)\)/gu)];
    expect(propios.length).toBeGreaterThan(0);
    for (const [, ancla = ''] of propios) {
      expect(CUERPO_MDX).toMatch(new RegExp(`^## ${ancla.replaceAll('-', '\\.')} `, 'mu'));
    }
    // Ningún enlace queda sin mirar: todos son de línea, de subtema o de otra unidad.
    const todos = CUERPO_MDX.match(/\]\([^)]*\)/gu) ?? [];
    const deLinea = CUERPO_MDX.match(/\]\(#estudio-[^)]*\)/gu) ?? [];
    expect(todos).toHaveLength(enlaces.length + propios.length + deLinea.length);
  });

  it('las pestañas que cita el encabezado existen en su simulador', () => {
    const titulos = [
      ...ESCENARIOS_MEMORIA['cambio-voraz'].variantes,
      ...ESCENARIOS_MEMORIA['cambio-pd'].variantes,
    ].map((v) => v.titulo);
    const citadas = [...MDX.matchAll(/«(¿Y si [^»]+)»/gu)].map((m) => m[1]);
    expect(citadas.length).toBeGreaterThanOrEqual(2);
    for (const c of citadas) expect(titulos).toContain(c);
  });

  it('fórmulas de 30 caracteres o menos, con su descripción', () => {
    const formulas = [...CUERPO_MDX.matchAll(/<Formula([^>]*)>([\s\S]*?)<\/Formula>/gu)];
    expect(formulas).toHaveLength(4);
    for (const [, atributos = '', expresion = ''] of formulas) {
      expect(plano(expresion).trim().length, expresion).toBeLessThanOrEqual(30);
      expect(atributos).toContain('descripcion=');
    }
  });

  it('las cifras con miles van con espacios de no separación, para no partirse a 320 px', () => {
    expect(MDX).not.toMatch(/\d \d{3}(?!\d)(?= \||\s+llamadas| \d{3})/u);
    expect(MDX.match(/\u00a0\d{3}/gu)).toHaveLength(8);
  });

  it('declara sinChips y no inventa chips', () => {
    expect(FRENTE_MDX).toMatch(/^sinChips: /mu);
    expect(FRENTE_MDX).not.toMatch(/^chips:/mu);
  });
});

describe('nada cuenta los dos fallos de «Encuentra el bug»', () => {
  // El código correcto está en la página, como en todas las unidades; lo que no
  // puede estar es una explicación o una trampa que señale la línea o el síntoma.
  const PISTAS: readonly RegExp[] = [
    /\babs\b|valor absoluto|\bsigno\b|en positivo/iu,
    /(dos|ambas|otra|cada|una sola|misma) diagonal(es)? (y|e|ni) |(dos|ambas) diagonales|otra diagonal|hacia (la|un) (izquierda|derecha|lado)/iu,
    /(la|las|los) separan?\b|separación|recorre la primera (mitad|y)/iu,
    /medio \+ 1|j = medio|(después|a la derecha|siguiente) (del|al) medio|empieza (justo )?(después|en la siguiente)/iu,
    /(repit|repet|duplic|pierd|perd|falta)\w* (un |algún |el |los |unos )?(valor|elemento|dato|número)/iu,
    /7 soluciones|33 llamadas|5 5 5/u,
  ];
  const TEXTOS: readonly (readonly [string, string])[] = [
    ['el encabezado', FRENTE],
    ['la teoría', CUERPO],
    ...(['cambio-monedas-cpp', 'orden-mezcla-cpp', 'reinas-cpp'] as const).map(
      (id) => [`el Estudio ${id}`, notasDe(id).join('\n')] as const,
    ),
  ];

  it('las pistas vigiladas son las de los .bug reales', () => {
    const mezcla = leerBugDe(
      'estructura-de-datos/3-1-metodologias/orden-mezcla',
      'OrdenMezcla.cpp',
    );
    const reinas = leerBugDe('estructura-de-datos/3-1-metodologias/reinas', 'Reinas.cpp');
    expect([mezcla.linea, mezcla.conFallo.trim()]).toEqual([25, 'int j = medio;']);
    expect(reinas.linea).toBe(39);
    expect(reinas.conFallo).not.toContain('abs(');
  });

  it.each(TEXTOS)('%s', (_nombre, texto) => {
    // La mochila habla de flechas y columnas; de las reinas y la mezcla no se dice hacia dónde.
    const revisado = texto.replace('corrida a la izquierda tantas columnas como pesa', '');
    expect(revisado.length).toBeGreaterThan(200);
    for (const pista of PISTAS) expect(revisado).not.toMatch(pista);
  });
});

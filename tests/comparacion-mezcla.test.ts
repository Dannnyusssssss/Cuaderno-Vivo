// Tabla «Directa contra natural con las mismas entradas» de la Unidad 2.2 (2.2.2)
// y las cifras de su teoría: el MDX es estático, así que todo se recalcula aquí
// con el motor de mezcla. Si cambia el motor o alguien toca un número a mano,
// este test falla. También comprueba, sobre todas las listas pequeñas, las
// propiedades que la teoría afirma (pasadas, escrituras, tramos que no se juntan
// al releer F). El borrador vive en src/dev/ hasta que la unidad se publique.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ESTUDIO_MEZCLA_CPP } from '../src/explicaciones/estudio/mezcla-cpp.ts';
import {
  EJEMPLOS_MEZCLA,
  pasadasDirecta,
  pasosMezcla,
  tramosNaturales,
  type AlgoritmoMezcla,
  type PasoMezcla,
} from '../src/engines/mezcla.ts';

const ARCHIVO = 'src/content/unidades/estructura-de-datos/2-2-ordenacion-externa.mdx';
const MDX = readFileSync(ARCHIVO, 'utf8');
/** Frontmatter (trampas, papel) y cuerpo (la teoría), por separado. */
const [, FRENTE_MDX = '', ...RESTO] = MDX.split(/^---\s*$/m);
/** Cada grupo de espacios y saltos como un espacio: reajustar líneas no rompe nada. */
const plano = (t: string) => t.replace(/\s+/g, ' ');
const FRENTE = plano(FRENTE_MDX);
const CUERPO = plano(RESTO.join('---'));

/** Cada número que se graba en F1, F2 o F mientras ordena (sin la primera escritura de F). */
const escrituras = (pasos: readonly PasoMezcla[]) =>
  pasos.filter((p) => Object.values(p.cintas).some((c) => c.escribe !== null)).length;
const pasadas = (pasos: readonly PasoMezcla[]) => pasos.at(-1)?.pasadas ?? -1;
const correr = (alg: AlgoritmoMezcla, lista: readonly number[]) => pasosMezcla(alg, [...lista]);
const log2Arriba = (n: number) => (n <= 1 ? 0 : Math.ceil(Math.log2(n)));

/** El bloque de la tabla: desde su `<Figura>` hasta el cierre. */
function figura(): string {
  const inicio = MDX.indexOf('<Figura pie="Directa contra natural');
  expect(inicio, 'falta la figura de la comparación').toBeGreaterThan(-1);
  const fin = MDX.indexOf('</Figura>', inicio);
  expect(fin).toBeGreaterThan(inicio);
  return MDX.slice(inicio, fin);
}

/** Filas de la tabla: celdas sin los bordes ni el relleno. */
function filas(): string[][] {
  return figura()
    .split('\n')
    .filter((l) => l.startsWith('| '))
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim()),
    );
}

/**
 * Filas del cuerpo, con cada «pasadas · escrituras» partido en dos celdas:
 * entrada, n (contado), pasadas y escrituras de la directa, pasadas y escrituras de la natural.
 */
function cuerpo(): { lista: number[]; celdas: string[] }[] {
  return filas()
    .slice(2)
    .map((fila) => {
      for (const par of fila.slice(1)) expect(par, fila.join(' | ')).toMatch(/^\d+ · \d+$/);
      const lista = (fila[0] ?? '').split(' ').map(Number);
      const pares = fila.slice(1).flatMap((par) => par.split(' · '));
      return { lista, celdas: [fila[0] ?? '', String(lista.length), ...pares] };
    });
}

/** Todas las listas de 1 a 6 números de 0 a 3 (5460): cubren empates, bajadas y rachas. */
function* listasPequenas(): Generator<number[]> {
  for (let n = 1; n <= 6; n++) {
    for (let k = 0; k < 4 ** n; k++) {
      yield Array.from({ length: n }, (_, i) => Math.floor(k / 4 ** i) % 4);
    }
  }
}

describe('comparación de la mezcla directa y la natural (2.2.2)', () => {
  it('la tabla tiene la cabecera y una fila por entrada, todas válidas para el motor', () => {
    const [cabecera, separador] = filas();
    expect(cabecera).toEqual(['Entrada', 'Directa', 'Natural']);
    expect(separador?.every((c) => /^-+$/.test(c))).toBe(true);
    const listas = cuerpo();
    expect(listas.length).toBeGreaterThanOrEqual(5);
    for (const { lista, celdas } of listas) {
      expect(lista.every((v) => Number.isInteger(v))).toBe(true);
      expect(celdas).toHaveLength(6);
    }
  });

  it('cada fila da las pasadas y escrituras del motor, y escrituras = 2 · n · pasadas', () => {
    for (const { lista, celdas } of cuerpo()) {
      const directa = correr('directa', lista);
      const natural = correr('natural', lista);
      const donde = celdas.join(' | ');
      expect(Number(celdas[2]), donde).toBe(pasadas(directa));
      expect(Number(celdas[3]), donde).toBe(escrituras(directa));
      expect(Number(celdas[4]), donde).toBe(pasadas(natural));
      expect(Number(celdas[5]), donde).toBe(escrituras(natural));
      expect(Number(celdas[3])).toBe(2 * lista.length * Number(celdas[2]));
      expect(Number(celdas[5])).toBe(2 * lista.length * Number(celdas[4]));
    }
  });

  it('las entradas incluyen los ejemplos del bloque vivo, el inverso y un solo número', () => {
    const entradas = cuerpo().map((f) => f.lista.join(' '));
    const ejemplos = [...EJEMPLOS_MEZCLA.directa, ...EJEMPLOS_MEZCLA.natural].map((e) =>
      e.valores.join(' '),
    );
    for (const e of new Set(ejemplos)) expect(entradas).toContain(e);
    expect(entradas).toContain('45 33 19 12 8 7 5 2');
    expect(entradas.some((e) => !e.includes(' '))).toBe(true);
  });

  it('«Cómo leerla» y «Cuánto cuesta» dicen las cifras del motor', () => {
    const fila = (lista: string) => {
      const f = cuerpo().find((x) => x.lista.join(' ') === lista);
      expect(f, lista).toBeDefined();
      return f?.celdas ?? [];
    };
    const ordenado = fila('2 5 7 8 12 19 33 45');
    expect(CUERPO).toContain(
      `con F ya ordenado, ${ordenado[5] ?? ''} escrituras contra ${ordenado[3] ?? ''}`,
    );
    const juntan = fila('5 1 8 6 11 9 12');
    expect(CUERPO).toContain(
      `«Tramos que se juntan», ${juntan[5] ?? ''} contra ${juntan[3] ?? ''}`,
    );
    // La directa: las mismas pasadas con 7 u 8 números.
    expect(pasadasDirecta(7)).toBe(3);
    expect(pasadasDirecta(8)).toBe(3);
    expect(CUERPO).toContain('3 pasadas con 7 u 8 números');
    expect(CUERPO).toContain(
      `${String(pasadasDirecta(8))} con 8 números, también ${String(pasadasDirecta(5))} con 5, y ninguna con 1`,
    );
    expect(pasadasDirecta(1)).toBe(0);
    // El «Ejemplo de la unidad»: 5 tramos naturales y 3 pasadas, como la directa.
    const unidad = EJEMPLOS_MEZCLA.natural.find((e) => e.nombre === 'Ejemplo de la unidad');
    const tramos = tramosNaturales(unidad?.valores ?? []);
    expect(tramos.map((t) => t.join(' ')).join(' | ')).toBe('12 | 5 33 | 7 19 | 2 45 | 8');
    expect(CUERPO).toContain('12 | 5 33 | 7 19 | 2 45 | 8: cinco en vez de ocho');
    expect(pasadas(correr('natural', unidad?.valores ?? []))).toBe(3);
    expect(CUERPO).toContain(`sus ${String(tramos.length)} tramos piden 3 pasadas`);
  });

  it('los tramos que se juntan al repartir son los que muestra el motor', () => {
    const lista = [5, 1, 8, 6, 11, 9, 12];
    const pasos = correr('natural', lista);
    expect(
      tramosNaturales(lista)
        .map((t) => t.join(' '))
        .join(' | '),
    ).toBe('5 | 1 8 | 6 11 | 9 12');
    expect(CUERPO).toContain('F tiene 4 tramos: 5 | 1 8 | 6 11 | 9 12.');
    // Al empezar la mezcla, F1 y F2 tienen un tramo cada uno: se juntaron.
    const par = pasos.find((p) => p.linea === 'par');
    expect(par?.cintas.F1.tramos).toEqual([[5, 6, 11]]);
    expect(par?.cintas.F2.tramos).toEqual([[1, 8, 9, 12]]);
    expect(CUERPO).toContain('F1 queda 5 6 11: un solo tramo');
    expect(CUERPO).toContain('F2 queda 1 8 9 12: un solo tramo');
    expect(pasos.at(-1)?.cintas.F.tramos).toEqual([[1, 5, 6, 8, 9, 11, 12]]);
    expect(CUERPO).toContain('escribe 1 5 6 8 9 11 12: un tramo, ordenado en una pasada');
    expect(pasadas(pasos)).toBe(1);
  });

  it('el contraejemplo de estabilidad de la natural: el 6′ sale de F1 antes que el 6 de F2', () => {
    // 5 3 6 8 6′: el 6′ (último) cae en F1, junto al 5; el 6 (tercero), en F2.
    const pasos = correr('natural', [5, 3, 6, 8, 6]);
    const par = pasos.find((p) => p.linea === 'par');
    expect(par?.cintas.F1.tramos).toEqual([[5, 6]]);
    expect(par?.cintas.F2.tramos).toEqual([[3, 6, 8]]);
    const escrituraEnF = pasos.filter((p) => p.cintas.F.escribe !== null).map((p) => p.linea);
    // 3 de F2, 5 de F1, el 6′ de F1 (gana el empate), y el resto de F2: 6 y 8.
    expect(escrituraEnF).toEqual(['f2', 'f1', 'f1', 'r2', 'r2']);
    expect(CUERPO).toContain('F1 queda 5 6′ y F2, 3 6 8');
    expect(CUERPO).toContain('la mezcla escribe 3 5 6′ 6 8');
  });

  it('en todas las listas pequeñas se cumple lo que afirma la teoría', () => {
    let revisadas = 0;
    for (const lista of listasPequenas()) {
      const n = lista.length;
      const directa = correr('directa', lista);
      const natural = correr('natural', lista);
      const pd = pasadas(directa);
      const pn = pasadas(natural);
      const r = tramosNaturales(lista).length;
      const donde = lista.join(' ');
      // Directa: ⌈log₂ n⌉ pasadas; las dos, 2n escrituras por pasada.
      expect(pd, donde).toBe(log2Arriba(n));
      expect(escrituras(directa), donde).toBe(2 * n * pd);
      expect(escrituras(natural), donde).toBe(2 * n * pn);
      // Natural: al menos 1, como mucho ⌈log₂ r⌉, y nunca más que la directa con n ≥ 2.
      expect(pn, donde).toBeGreaterThanOrEqual(1);
      expect(pn, donde).toBeLessThanOrEqual(Math.max(1, log2Arriba(r)));
      if (n >= 2) expect(pn, donde).toBeLessThanOrEqual(pd);
      if (r === 1) expect(pn, donde).toBe(1);
      // Cada pasada deja como mucho la mitad (arriba) de los tramos, y los tramos
      // que escribe en F son los que se ven al releerlo: no se juntan.
      let antes = r;
      const cuentas = natural.filter((s) => s.linea === 'cuenta');
      expect(cuentas, donde).toHaveLength(pn);
      for (const p of cuentas) {
        const valores = p.cintas.F.tramos.flat();
        expect(valores.includes(null), donde).toBe(false);
        const escritos = p.cintas.F.tramos.length;
        expect(tramosNaturales(valores as number[]).length, donde).toBe(escritos);
        expect(escritos, donde).toBeLessThanOrEqual(Math.ceil(antes / 2));
        antes = escritos;
      }
      revisadas++;
    }
    expect(revisadas).toBe(5460);
  });
});

/**
 * Réplica mínima de Mezcla.cpp con los defectos de las trampas (el motor solo
 * corre el código correcto). Sin defecto, debe dar lo mismo que el motor.
 */
type Defecto = 'iMod2' | 'sinLimiteT' | 'yEnPares' | 'leerAntes' | null;

function directaReplica(lista: readonly number[], defecto: Defecto = null): number[] {
  let f = [...lista];
  for (let t = 1; t < lista.length; t *= 2) {
    const f1: number[] = [];
    const f2: number[] = [];
    f.forEach((x, i) =>
      ((defecto === 'iMod2' ? i : Math.floor(i / t)) % 2 === 0 ? f1 : f2).push(x),
    );
    const sale: number[] = [];
    let ia = 0;
    let ib = 0;
    const hayA = () => ia < f1.length;
    const hayB = () => ib < f2.length;
    while (defecto === 'yEnPares' ? hayA() && hayB() : hayA() || hayB()) {
      let i = 0;
      let j = 0;
      while (hayA() && hayB() && (defecto === 'sinLimiteT' || (i < t && j < t))) {
        if ((f1[ia] ?? 0) <= (f2[ib] ?? 0)) {
          sale.push(f1[ia++] ?? 0);
          i++;
        } else {
          sale.push(f2[ib++] ?? 0);
          j++;
        }
      }
      for (; hayA() && i < t; i++) sale.push(f1[ia++] ?? 0);
      for (; hayB() && j < t; j++) sale.push(f2[ib++] ?? 0);
    }
    f = sale;
  }
  return f;
}

function naturalReplica(lista: readonly number[], defecto: Defecto = null) {
  let f = [...lista];
  let pasadas = 0;
  let tramos = 0;
  do {
    const f1: number[] = [];
    const f2: number[] = [];
    let aF1 = true;
    f.forEach((x, i) => {
      if (i > 0 && x < (f[i - 1] ?? 0)) aF1 = !aF1;
      (aF1 ? f1 : f2).push(x);
    });
    const sale: number[] = [];
    const archivos: [{ datos: number[]; i: number }, { datos: number[]; i: number }] = [
      { datos: f1, i: 0 },
      { datos: f2, i: 0 },
    ];
    /** Escribe el actual del archivo, lee el siguiente y dice si su tramo terminó. */
    const avanzar = (k: 0 | 1): boolean => {
      const a = archivos[k];
      const actual = a.datos[a.i] ?? 0;
      sale.push(actual);
      a.i++;
      const siguiente = a.datos[a.i];
      // Con el defecto, «anterior» se guarda después de leer: es el mismo número.
      const anterior = defecto === 'leerAntes' ? (siguiente ?? actual) : actual;
      return siguiente === undefined || siguiente < anterior;
    };
    const hay = (k: 0 | 1) => archivos[k].i < archivos[k].datos.length;
    const valor = (k: 0 | 1) => archivos[k].datos[archivos[k].i] ?? 0;
    tramos = 0;
    while (hay(0) || hay(1)) {
      tramos++;
      let finA = !hay(0);
      let finB = !hay(1);
      while (!finA && !finB) {
        if (valor(0) <= valor(1)) finA = avanzar(0);
        else finB = avanzar(1);
      }
      while (!finA) finA = avanzar(0);
      while (!finB) finB = avanzar(1);
    }
    f = sale;
    pasadas++;
  } while (tramos > 1 && pasadas < 20);
  return { f, pasadas };
}

describe('las cifras de las trampas, el papel y los enlaces de la 2.2', () => {
  it('la réplica sin defecto da lo mismo que el motor en todas las listas pequeñas', () => {
    for (const lista of listasPequenas()) {
      const finalDe = (alg: AlgoritmoMezcla) => correr(alg, lista).at(-1)?.cintas.F.tramos.flat();
      expect(directaReplica(lista), lista.join(' ')).toEqual(finalDe('directa'));
      const natural = naturalReplica(lista);
      expect(natural.f, lista.join(' ')).toEqual(finalDe('natural'));
      expect(natural.pasadas, lista.join(' ')).toBe(pasadas(correr('natural', lista)));
    }
  });

  it('cada trampa con un resultado dice lo que da el código con su defecto', () => {
    const texto = (xs: readonly number[]) => xs.join(' ');
    expect(texto(directaReplica([12, 5, 33, 7, 19, 2, 45, 8], 'iMod2'))).toBe(
      '5 7 12 2 19 33 8 45',
    );
    expect(FRENTE).toContain('con 12 5 33 7 19 2 45 8 sale 5 7 12 2 19 33 8 45');
    expect(texto(directaReplica([1, 2, 0], 'sinLimiteT'))).toBe('1 0 2');
    expect(FRENTE).toContain('Con 1 2 0 sale 1 0 2');
    expect(directaReplica([38, 27, 43, 3, 9, 82, 10], 'yEnPares')).toEqual([]);
    expect(FRENTE).toContain('con 38 27 43 3 9 82 10, F termina vacío');
    // Con 8 números puede salir bien y esconder el error.
    expect(texto(directaReplica([12, 5, 33, 7, 19, 2, 45, 8], 'yEnPares'))).toBe(
      '2 5 7 8 12 19 33 45',
    );
    const leerAntes = naturalReplica([12, 5, 33, 7, 19, 2, 45, 8], 'leerAntes');
    expect(texto(leerAntes.f)).toBe('5 12 7 19 8 33 2 45');
    expect(leerAntes.pasadas).toBe(1);
    expect(FRENTE).toContain('Con 12 5 33 7 19 2 45 8 sale 5 12 7 19 8 33 2 45');
  });

  it('las demás cifras del texto salen del motor', () => {
    // Trampa de los tramos que se juntan y «Cómo leerla»: 4 tramos se leen como 2.
    const juntan = correr('natural', [5, 1, 8, 6, 11, 9, 12]);
    const par = juntan.find((p) => p.linea === 'par');
    expect(tramosNaturales([5, 1, 8, 6, 11, 9, 12])).toHaveLength(4);
    expect((par?.cintas.F1.tramos.length ?? 0) + (par?.cintas.F2.tramos.length ?? 0)).toBe(2);
    expect(CUERPO).toContain('los 4 tramos se juntan en 2 al repartir');
    expect(FRENTE).toContain('F tiene 4 tramos, F1 lee 5 6 11 y F2 lee 1 8 9 12: una pasada');
    // Con F ya ordenado, F2 no recibe nada.
    const ordenado = correr('natural', [2, 5, 7, 8, 12, 19, 33, 45]);
    expect(ordenado.find((p) => p.linea === 'par')?.cintas.F2.tramos).toEqual([]);
    expect(CUERPO).toContain('una pasada, 2n escrituras, y F2 queda vacío');
    // Al revés: un tramo por número y las mismas pasadas.
    const inverso = [45, 33, 19, 12, 8, 7, 5, 2];
    expect(tramosNaturales(inverso)).toHaveLength(8);
    expect(pasadas(correr('natural', inverso))).toBe(3);
    expect(pasadas(correr('directa', inverso))).toBe(3);
    expect(CUERPO).toContain(
      '8 tramos de un número, como los de la directa, y las mismas 3 pasadas',
    );
    expect(FRENTE).toContain('hace las mismas: 3 con 8 números');
    // Papel: pasadas de la directa con 8 y con 5.
    expect([pasadasDirecta(8), pasadasDirecta(5)]).toEqual([3, 3]);
    expect(FRENTE).toContain('Con 8 números son 3 pasadas; con 5, también 3');
  });

  it('cada enlace de las recetas va al principio de un tramo del Estudio y su rango cierra un tramo', () => {
    const inicios = new Set(ESTUDIO_MEZCLA_CPP.tramos.map((t) => t.lineas[0]?.n));
    const finales = ESTUDIO_MEZCLA_CPP.tramos.map((t) => ({
      desde: t.lineas[0]?.n ?? 0,
      hasta: t.lineas.at(-1)?.n ?? 0,
    }));
    const enlaces = [
      ...MDX.matchAll(/\[líneas? (\d+)(?:( a | y )(\d+))?\]\(#estudio-mezcla-cpp-l(\d+)\)/g),
    ];
    expect(enlaces.length).toBeGreaterThanOrEqual(20);
    // Ningún enlace al Estudio con otra forma que la regex no vea.
    expect(enlaces.length).toBe(MDX.split('#estudio-mezcla-cpp-l').length - 1);
    for (const [todo, a, sep, b, ancla] of enlaces) {
      expect(Number(ancla), todo).toBe(Number(a));
      expect(inicios.has(Number(ancla)), `${todo}: no empieza un tramo`).toBe(true);
      if (b !== undefined) {
        // «líneas a a b»: b cierra un tramo que empieza en a o después.
        // «líneas a y b»: dos líneas sueltas, b es el principio o el final de un tramo.
        const valida =
          sep === ' a '
            ? finales.some((f) => f.hasta === Number(b) && f.desde >= Number(a))
            : finales.some((f) => f.desde === Number(b) || f.hasta === Number(b));
        expect(valida, `${todo}: ${b} no cierra un tramo`).toBe(true);
      }
    }
  });

  it('los enlaces, en orden, van a las líneas que describe cada paso de la receta', () => {
    // Si Mezcla.cpp cambia, las líneas se corren: este test avisa que hay que revisar los enlaces.
    const esperados: [number, string][] = [
      [16, 'ifstream f("F.txt");'],
      [8, 'ofstream f("F.txt");'],
      [12, 'return static_cast<bool>(f);'],
      [29, 'int Mezcla::directa(int n) {'],
      [31, 'for (int t = 1; t < n; t *= 2) {'],
      [42, 'ifstream f("F.txt");'],
      [47, 'while (f >> x) {'],
      [58, 'ifstream f1("F1.txt");'],
      [65, 'while (hayA || hayB) {'],
      [68, 'while (hayA && hayB && i < t && j < t) {'],
      [79, 'while (hayA && i < t) {'],
      [34, 'pasadas++;'],
      [92, 'int Mezcla::natural() {'],
      [95, 'do {'],
      [107, 'ifstream f("F.txt");'],
      [114, 'while (f >> x) {'],
      [118, 'if (aF1) {'],
      [129, 'ifstream f1("F1.txt");'],
      [137, 'while (hayA || hayB) {'],
      [141, 'while (!finA && !finB) {'],
      [154, 'while (!finA) {'],
      [167, 'return tramos;'],
    ];
    const cpp = readFileSync(
      'cpp/estructura-de-datos/2-2-ordenacion-externa/mezcla/Mezcla.cpp',
      'utf8',
    ).split(/\r?\n/);
    const anclas = [...MDX.matchAll(/#estudio-mezcla-cpp-l(\d+)/g)].map((m) => Number(m[1]));
    expect(anclas).toEqual(esperados.map(([n]) => n));
    for (const [n, texto] of esperados) {
      expect((cpp[n - 1] ?? '').replace(/\s*\/\/.*$/, '').trim(), `línea ${String(n)}`).toBe(texto);
    }
  });
});

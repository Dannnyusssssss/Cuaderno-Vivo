// El C++ de las colas (1.5) y los modelos del simulador (estructuras/cola.ts) no
// divergen: cada caso se vuelve a correr sobre el modelo con las mismas
// operaciones (las que dice la entrada) y cada línea de la salida esperada —la
// que check:cpp exige al programa— tiene que decir lo mismo que el modelo: qué
// entra o no, qué sale, el frente, los índices y el contenido. Una línea que el
// test no reconoce lo hace fallar (así no pasa vacío). Los modelos de la cola
// dinámica y la bicola tienen el tope de nodos del simulador; un caso que lo
// supera a propósito (la dinámica no se llena) inserta a mano más allá del tope
// y se sigue comparando hasta el final con el modelo.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  bicolaVacia,
  celdasPerdidas,
  colaCircularVacia,
  colaDinamicaVacia,
  colaLinealVacia,
  colaPrioridadVacia,
  contenidoCircular,
  contenidoLineal,
  desencolarCircular,
  desencolarDinamica,
  desencolarLineal,
  desencolarPrioridad,
  eliminarFin,
  eliminarFrente,
  encolarCircular,
  encolarDinamica,
  encolarLineal,
  encolarPrioridad,
  insertarFin,
  insertarFrente,
  type Bicola,
  type ColaCircular,
  type ColaDinamica,
  type ColaLineal,
  type ColaPrioridad,
} from '../src/engines/estructuras/cola.ts';
import { TOPES_ESTRUCTURAS } from '../src/engines/estructuras/comun.ts';
import { carpetaEjercicio, leerMeta, listarEjercicios } from '../src/lib/ejercicios-cpp.ts';

const BASE = 'estructura-de-datos/1-5-colas';
const raiz = process.cwd();

const PROMPTS = ['Opcion: ', 'Valor: ', 'Prioridad (0 = la mas urgente, 9 = la menos): '] as const;
type Prompt = (typeof PROMPTS)[number];
const PRIORIDAD: Prompt = 'Prioridad (0 = la mas urgente, 9 = la menos): ';

const leer = (ejercicio: string, archivo: string) =>
  readFileSync(join(carpetaEjercicio(`${BASE}/${ejercicio}`), archivo), 'utf8');

/** El valor de `const int NOMBRE = n;` en un archivo del ejercicio. */
function constante(ejercicio: string, archivo: string, nombre: string): number {
  const m = new RegExp(`const int ${nombre} = (\\d+);`).exec(leer(ejercicio, archivo));
  if (m === null) throw new Error(`falta ${nombre} en ${ejercicio}/${archivo}`);
  return Number(m[1]);
}

const MAX_LINEAL = constante('cola-estatica', 'ColaLineal.h', 'MAX_LINEAL');
const MAX_CIRCULAR = constante('cola-estatica', 'ColaCircular.h', 'MAX_CIRCULAR');

/** Una línea de la salida sin sus avisos de entrada. */
interface Linea {
  /** Los avisos de esta línea, con el dato que leyó cada uno. */
  readonly leidos: ReadonlyMap<Prompt, string | undefined>;
  /** El último dato leído por cada aviso hasta esta línea (incluida). */
  readonly ultimos: ReadonlyMap<Prompt, string | undefined>;
  readonly resto: string;
}

/**
 * Las líneas de la salida esperada de un caso. Cada aviso («Opcion: », «Valor: »…)
 * consume el siguiente dato de la entrada, en orden (como cin >>), y se quita de
 * la línea.
 */
function lineasDelCaso(ejercicio: string, caso: string): Linea[] {
  const carpeta = carpetaEjercicio(`${BASE}/${ejercicio}`);
  const leerCaso = (archivo: string) =>
    readFileSync(join(carpeta, 'casos', archivo), 'utf8').replaceAll('\r', '');
  const datos = leerCaso(`${caso}.entrada.txt`)
    .split(/\s+/)
    .filter((d) => d !== '');
  let siguiente = 0;
  const ultimos = new Map<Prompt, string | undefined>();
  return leerCaso(`${caso}.salida.txt`)
    .split('\n')
    .map((cruda) => {
      const leidos = new Map<Prompt, string | undefined>();
      let resto = cruda;
      for (;;) {
        const prompt = PROMPTS.find((p) => resto.startsWith(p));
        if (prompt === undefined) break;
        leidos.set(prompt, datos[siguiente]);
        ultimos.set(prompt, datos[siguiente]);
        siguiente += 1;
        resto = resto.slice(prompt.length);
      }
      return { leidos, ultimos: new Map(ultimos), resto };
    });
}

/** El último dato leído por un aviso, como número (falla si no hay o no es un entero). */
function numero(linea: Linea, prompt: Prompt): number {
  const dato = linea.ultimos.get(prompt);
  const n = Number(dato);
  if (dato === undefined || !Number.isInteger(n)) {
    throw new Error(`se esperaba un número leído por «${prompt}» y hay «${String(dato)}»`);
  }
  return n;
}

/** Falla con un mensaje claro si una comparación no da. */
function igual(obtenido: unknown, esperado: unknown, que: string): void {
  if (obtenido !== esperado) {
    throw new Error(`${que}: el modelo da «${String(esperado)}» y el C++ «${String(obtenido)}»`);
  }
}

/** El mensaje corresponde a la opción del menú que se eligió. */
function deLaOpcion(linea: Linea, opciones: readonly number[], que: string): void {
  const opcion = numero(linea, 'Opcion: ');
  if (!opciones.includes(opcion)) {
    throw new Error(`${que}: sale con la opción ${String(opcion)}`);
  }
}

/**
 * Líneas que no dicen nada del estado (menú, avisos de entrada, fin). «Opcion
 * invalida» tiene que nombrar el rango de este menú y la opción leída tiene que
 * estar fuera de él.
 */
function esNeutra(linea: Linea, maxOpcion: number): boolean {
  const r = linea.resto;
  if (r.startsWith('Opcion invalida: ')) {
    igual(r, `Opcion invalida: elige de 0 a ${String(maxOpcion)}.`, 'rango del menú');
    const opcion = numero(linea, 'Opcion: ');
    if (opcion >= 0 && opcion <= maxOpcion) {
      throw new Error(`la opción ${String(opcion)} es válida y se rechazó`);
    }
    return true;
  }
  return (
    r === '' ||
    /^\d\. /.test(r) ||
    r === 'Fin.' ||
    r === 'No hay mas datos.' ||
    r === 'Entrada invalida: escribe un numero entero.' ||
    r === 'La prioridad va de 0 (la mas urgente) a 9 (la menos urgente).'
  );
}

/** Del texto de mostrar(): «(vacia)» es la lista vacía. */
const comoTexto = (datos: readonly (number | string)[]) =>
  datos.length === 0 ? '(vacia)' : datos.join(' ');

const textoPrioridad = (c: ColaPrioridad) =>
  comoTexto(c.datos.map((e) => `${String(e.valor)}(p${String(e.prioridad)})`));

/** Corre un caso sobre el intérprete del ejercicio; devuelve cuántas líneas con estado comparó. */
function correr(
  ejercicio: string,
  caso: string,
  maxOpcion: number,
  interpretar: (linea: Linea) => boolean,
): number {
  let comparadas = 0;
  for (const [k, linea] of lineasDelCaso(ejercicio, caso).entries()) {
    try {
      if (esNeutra(linea, maxOpcion)) continue;
      if (!interpretar(linea)) throw new Error(`línea sin reconocer: «${linea.resto}»`);
      comparadas += 1;
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : String(e);
      throw new Error(`${ejercicio}, caso ${caso}, línea ${String(k + 1)}: ${mensaje}`, {
        cause: e,
      });
    }
  }
  return comparadas;
}

/**
 * Corre todos los casos de principio a fin. Los casos 1 y 2 existen y comparan 5
 * líneas o más; los demás (bordes que terminan antes), 3 o más.
 */
function comprobarEjercicio(
  ejercicio: string,
  maxOpcion: number,
  crear: () => (linea: Linea) => boolean,
): void {
  const ids = leerMeta(`${BASE}/${ejercicio}`).casos.map((c) => c.id);
  expect(ids).toEqual(expect.arrayContaining(['1', '2']));
  for (const caso of ids) {
    const comparadas = correr(ejercicio, caso, maxOpcion, crear());
    const principal = caso === '1' || caso === '2';
    expect(comparadas, `${ejercicio}, caso ${caso}`).toBeGreaterThanOrEqual(principal ? 5 : 3);
  }
}

/**
 * Inserta en una estructura dinámica del modelo; si el modelo dice «llena» con su
 * tope ya alcanzado (el del dibujo, no el del C++), lo inserta a mano y lo cuenta.
 * Antes del tope, un rechazo del modelo es un error.
 */
function insertarConTope<E extends { readonly datos: readonly number[] }>(
  estado: E,
  valor: number,
  tope: number,
  insertar: (e: E, v: number) => { ok: true; estado: E } | { ok: false; motivo: string },
  aMano: (e: E, v: number) => E,
  contar: () => void,
): E {
  const op = insertar(estado, valor);
  if (op.ok) return op.estado;
  if (op.motivo !== 'llena' || estado.datos.length < tope) {
    throw new Error(`el modelo no lo deja entrar (${op.motivo}, ${String(estado.datos.length)})`);
  }
  contar();
  return aMano(estado, valor);
}

describe('cola-estatica: ColaLineal y ColaCircular contra sus modelos', () => {
  it('cada línea de cada caso dice lo mismo que los modelos', () => {
    comprobarEjercicio('cola-estatica', 4, () => {
      let lineal: ColaLineal = colaLinealVacia(MAX_LINEAL);
      let circular: ColaCircular = colaCircularVacia(MAX_CIRCULAR);
      type Cual = 'lineal' | 'circular';
      const contenido = (cual: Cual) =>
        cual === 'lineal' ? contenidoLineal(lineal) : contenidoCircular(circular);
      /** Encola en el modelo; si entra, devuelve la celda donde quedó. */
      const encolar = (cual: Cual, valor: number): number | string => {
        if (cual === 'lineal') {
          const op = encolarLineal(lineal, valor);
          if (!op.ok) return op.motivo;
          lineal = op.estado;
          return lineal.fin;
        }
        const op = encolarCircular(circular, valor);
        if (!op.ok) return op.motivo;
        circular = op.estado;
        return circular.fin;
      };
      /** Desencola en el modelo; devuelve el valor o el motivo. */
      const desencolar = (cual: Cual): number | string => {
        if (cual === 'lineal') {
          const op = desencolarLineal(lineal);
          if (!op.ok) return op.motivo;
          lineal = op.estado;
          return op.valor;
        }
        const op = desencolarCircular(circular);
        if (!op.ok) return op.motivo;
        circular = op.estado;
        return op.valor;
      };
      return (linea) => {
        const r = linea.resto;
        if (r === 'Cada operacion se hace en las dos colas, con los mismos datos.') return true;
        const cual: Cual | undefined = r.startsWith('Lineal')
          ? 'lineal'
          : r.startsWith('Circular')
            ? 'circular'
            : undefined;
        if (cual === undefined) return false;
        let m = /^(?:Lineal|Circular) +\(frente (-?\d+), fin (-?\d+), (\d+) de (\d+)\): (.*)$/.exec(
          r,
        );
        if (m !== null) {
          const estado = cual === 'lineal' ? lineal : circular;
          igual(Number(m[1]), estado.frente, `${cual}: frente`);
          igual(Number(m[2]), estado.fin, `${cual}: fin`);
          igual(Number(m[3]), contenido(cual).length, `${cual}: cantidad`);
          igual(Number(m[4]), estado.datos.length, `${cual}: capacidad`);
          igual(m[5], comoTexto(contenido(cual)), `${cual}: contenido`);
          return true;
        }
        m = /^(?:Lineal|Circular): entra el (-?\d+) en \[(\d+)\]\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [1], 'entra');
          const valor = numero(linea, 'Valor: ');
          igual(Number(m[1]), valor, `${cual}: valor encolado`);
          igual(Number(m[2]), encolar(cual, valor), `${cual}: celda donde entra`);
          return true;
        }
        m =
          /^Lineal: no cabe el (-?\d+): fin ya esta en \[(\d+)\] aunque hay (\d+) celdas? libres? delante\.$/.exec(
            r,
          );
        if (m !== null) {
          deLaOpcion(linea, [1], 'no cabe');
          const valor = numero(linea, 'Valor: ');
          igual(Number(m[1]), valor, 'lineal: valor que no cabe');
          igual(encolar('lineal', valor), 'llena', 'lineal: encolar');
          igual(Number(m[2]), MAX_LINEAL - 1, 'lineal: última celda');
          igual(Number(m[3]), celdasPerdidas(lineal), 'lineal: celdas perdidas');
          return true;
        }
        m = /^(?:Lineal|Circular): esta llena: no cabe el (-?\d+)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [1], 'llena');
          const valor = numero(linea, 'Valor: ');
          igual(Number(m[1]), valor, `${cual}: valor que no cabe`);
          igual(encolar(cual, valor), 'llena', `${cual}: encolar`);
          if (cual === 'lineal') igual(celdasPerdidas(lineal), 0, 'lineal: sin celdas perdidas');
          return true;
        }
        m = /^(?:Lineal|Circular): sale el (-?\d+)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [2], 'sale');
          igual(Number(m[1]), desencolar(cual), `${cual}: el que sale`);
          return true;
        }
        if (/^(?:Lineal|Circular): esta vacia: no hay nada que desencolar\.$/.test(r)) {
          deLaOpcion(linea, [2], 'nada que desencolar');
          igual(desencolar(cual), 'vacia', `${cual}: vacía`);
          return true;
        }
        if (/^(?:Lineal|Circular): esta vacia: no tiene frente\.$/.test(r)) {
          deLaOpcion(linea, [3], 'no tiene frente');
          igual(contenido(cual).length, 0, `${cual}: vacía`);
          return true;
        }
        m = /^(?:Lineal|Circular): al frente esta el (-?\d+)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [3], 'al frente');
          igual(Number(m[1]), contenido(cual)[0], `${cual}: frente`);
          return true;
        }
        return false;
      };
    });
  });
});

describe('cola-dinamica: ColaDinamica contra su modelo', () => {
  it('cada línea de cada caso dice lo mismo que el modelo', () => {
    let masAllaDelTope = 0;
    comprobarEjercicio('cola-dinamica', 5, () => {
      let cola: ColaDinamica = colaDinamicaVacia();
      return (linea) => {
        const r = linea.resto;
        let m = /^Cola \((\d+) nodos?(?:; frente (-?\d+), fin (-?\d+))?\): (.*)$/.exec(r);
        if (m !== null) {
          if (linea.leidos.has('Valor: ')) {
            deLaOpcion(linea, [1], 'encolar');
            cola = insertarConTope(
              cola,
              numero(linea, 'Valor: '),
              TOPES_ESTRUCTURAS.nodos,
              encolarDinamica,
              (c, v) => ({ datos: [...c.datos, v] }),
              () => (masAllaDelTope += 1),
            );
          }
          igual(Number(m[1]), cola.datos.length, 'cantidad');
          igual(m[2] === undefined ? undefined : Number(m[2]), cola.datos[0], 'frente');
          igual(m[3] === undefined ? undefined : Number(m[3]), cola.datos.at(-1), 'fin');
          igual(m[4], comoTexto(cola.datos), 'contenido');
          return true;
        }
        m = /^Sale el (-?\d+)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [2], 'sale');
          const op = desencolarDinamica(cola);
          if (!op.ok) throw new Error('el modelo dice que está vacía');
          igual(Number(m[1]), op.valor, 'el que sale');
          cola = op.estado;
          return true;
        }
        if (r === 'La cola esta vacia: no hay nada que desencolar.') {
          deLaOpcion(linea, [2], 'nada que desencolar');
          igual(cola.datos.length, 0, 'vacía');
          return true;
        }
        if (r === 'La cola esta vacia: no tiene frente.') {
          deLaOpcion(linea, [3], 'no tiene frente');
          igual(cola.datos.length, 0, 'vacía');
          return true;
        }
        m = /^Al frente esta el (-?\d+)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [3], 'al frente');
          igual(Number(m[1]), cola.datos[0], 'frente');
          return true;
        }
        if (r === 'Se liberaron todos los nodos.') {
          deLaOpcion(linea, [5], 'vaciar');
          cola = colaDinamicaVacia();
          return true;
        }
        return false;
      };
    });
    // El caso 3 pasa el tope a propósito (siete encolar seguidos y dos más después).
    expect(masAllaDelTope).toBeGreaterThan(0);
  });
});

describe('bicola: Bicola contra su modelo', () => {
  it('cada línea de cada caso dice lo mismo que el modelo (de ida y de vuelta)', () => {
    let masAllaDelTope = 0;
    comprobarEjercicio('bicola', 7, () => {
      let bicola: Bicola = bicolaVacia();
      return (linea) => {
        const r = linea.resto;
        let m = /^Bicola \((\d+) nodos?\), del frente al fin: (.*)$/.exec(r);
        if (m !== null) {
          if (linea.leidos.has('Valor: ')) {
            deLaOpcion(linea, [1, 2], 'insertar');
            const alFrente = numero(linea, 'Opcion: ') === 1;
            bicola = insertarConTope(
              bicola,
              numero(linea, 'Valor: '),
              TOPES_ESTRUCTURAS.nodosDobles,
              alFrente ? insertarFrente : insertarFin,
              (b, v) => ({ datos: alFrente ? [v, ...b.datos] : [...b.datos, v] }),
              () => (masAllaDelTope += 1),
            );
          }
          igual(Number(m[1]), bicola.datos.length, 'cantidad');
          igual(m[2], comoTexto(bicola.datos), 'del frente al fin');
          return true;
        }
        m = /^Del fin al frente: (.*)$/.exec(r);
        if (m !== null) {
          igual(m[1], comoTexto([...bicola.datos].reverse()), 'del fin al frente');
          return true;
        }
        m = /^Sale del (frente|final) el (-?\d+)\.$/.exec(r);
        if (m !== null) {
          const delFrente = m[1] === 'frente';
          deLaOpcion(linea, [delFrente ? 3 : 4], `sacar del ${String(m[1])}`);
          const op = delFrente ? eliminarFrente(bicola) : eliminarFin(bicola);
          if (!op.ok) throw new Error('el modelo dice que está vacía');
          igual(Number(m[2]), op.valor, `el que sale del ${String(m[1])}`);
          bicola = op.estado;
          return true;
        }
        if (r === 'La bicola esta vacia: no hay nada que sacar.') {
          deLaOpcion(linea, [3, 4], 'nada que sacar');
          igual(bicola.datos.length, 0, 'vacía');
          return true;
        }
        if (r === 'La bicola esta vacia: no tiene extremos.') {
          deLaOpcion(linea, [5], 'sin extremos');
          igual(bicola.datos.length, 0, 'vacía');
          return true;
        }
        m = /^Al frente esta el (-?\d+) y al final el (-?\d+)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [5], 'extremos');
          igual(Number(m[1]), bicola.datos[0], 'frente');
          igual(Number(m[2]), bicola.datos.at(-1), 'fin');
          return true;
        }
        if (r === 'Se liberaron todos los nodos.') {
          deLaOpcion(linea, [7], 'vaciar');
          bicola = bicolaVacia();
          return true;
        }
        return false;
      };
    });
    // El caso 3 pasa el tope a propósito (seis al frente y dos más al final).
    expect(masAllaDelTope).toBeGreaterThan(0);
  });
});

describe('cola-prioridad: ColaPrioridad contra su modelo (número menor primero, estable)', () => {
  it('cada línea de cada caso dice lo mismo que el modelo', () => {
    comprobarEjercicio('cola-prioridad', 5, () => {
      let cola = colaPrioridadVacia();
      return (linea) => {
        const r = linea.resto;
        if (r === 'Sale primero el numero de prioridad menor: 0 es el mas urgente.') return true;
        let m = /^Cola \((\d+) nodos?, en el orden en que saldran\): (.*)$/.exec(r);
        if (m !== null) {
          if (linea.leidos.has(PRIORIDAD)) {
            deLaOpcion(linea, [1], 'encolar');
            // El valor es el último «Valor: » leído: está en una línea anterior si la
            // prioridad se pidió más de una vez.
            const op = encolarPrioridad(cola, numero(linea, 'Valor: '), numero(linea, PRIORIDAD));
            if (!op.ok) throw new Error(`el modelo no lo deja entrar (${op.motivo})`);
            cola = op.estado;
          }
          igual(Number(m[1]), cola.datos.length, 'cantidad');
          igual(m[2], textoPrioridad(cola), 'orden de salida');
          return true;
        }
        m = /^Sale el (-?\d+) \(prioridad (\d)\)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [2], 'sale');
          const op = desencolarPrioridad(cola);
          if (!op.ok) throw new Error('el modelo dice que está vacía');
          igual(Number(m[1]), op.valor.valor, 'el que sale');
          igual(Number(m[2]), op.valor.prioridad, 'su prioridad');
          cola = op.estado;
          return true;
        }
        if (r === 'La cola esta vacia: no hay nada que desencolar.') {
          deLaOpcion(linea, [2], 'nada que desencolar');
          igual(cola.datos.length, 0, 'vacía');
          return true;
        }
        if (r === 'La cola esta vacia: no tiene frente.') {
          deLaOpcion(linea, [3], 'no tiene frente');
          igual(cola.datos.length, 0, 'vacía');
          return true;
        }
        m = /^Al frente esta el (-?\d+) \(prioridad (\d)\)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [3], 'al frente');
          igual(Number(m[1]), cola.datos[0]?.valor, 'frente');
          igual(Number(m[2]), cola.datos[0]?.prioridad, 'prioridad del frente');
          return true;
        }
        if (r === 'Se liberaron todos los nodos.') {
          deLaOpcion(linea, [5], 'vaciar');
          cola = colaPrioridadVacia();
          return true;
        }
        return false;
      };
    });
  });

  it('la prioridad fuera de 0..9 se vuelve a pedir (caso 2) y el orden es estable', () => {
    const lineas = lineasDelCaso('cola-prioridad', '2').map((l) => l.resto);
    expect(
      lineas.filter((l) => l === 'La prioridad va de 0 (la mas urgente) a 9 (la menos urgente).'),
    ).toHaveLength(2);
    expect(lineas).toContain('Cola (3 nodos, en el orden en que saldran): 1(p5) 2(p5) 3(p5)');
  });
});

describe('turnos: Banco contra los modelos de sus dos colas', () => {
  it('cada línea de cada caso dice lo mismo que los modelos', () => {
    comprobarEjercicio('turnos', 4, () => {
      let normales: ColaCircular = colaCircularVacia(MAX_CIRCULAR);
      let preferentes = colaPrioridadVacia();
      let siguiente = 1;
      let atendidos = 0;
      const esperando = () => contenidoCircular(normales).length + preferentes.datos.length;
      return (linea) => {
        const r = linea.resto;
        if (
          r === 'Pasan primero los turnos con prioridad (0 = el mas urgente); los normales' ||
          r === `esperan en una sala de ${String(MAX_CIRCULAR)} sillas.`
        ) {
          return true;
        }
        let m = /^Turno (\d+) \(normal\): espera en la sala\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [1], 'llega normal');
          const op = encolarCircular(normales, siguiente);
          if (!op.ok) throw new Error('el modelo dice que la sala está llena');
          igual(Number(m[1]), siguiente, 'número de turno');
          normales = op.estado;
          siguiente += 1;
          return true;
        }
        if (r === 'La sala esta llena: el cliente no recibe turno.') {
          deLaOpcion(linea, [1], 'sala llena');
          const op = encolarCircular(normales, siguiente);
          igual(op.ok ? 'entra' : op.motivo, 'llena', 'sala');
          return true;
        }
        m = /^Turno (\d+) \(prioridad (\d)\): espera\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [2], 'llega con prioridad');
          const prioridad = numero(linea, PRIORIDAD);
          igual(Number(m[2]), prioridad, 'prioridad leída');
          const op = encolarPrioridad(preferentes, siguiente, prioridad);
          if (!op.ok) throw new Error(`el modelo no lo deja entrar (${op.motivo})`);
          igual(Number(m[1]), siguiente, 'número de turno');
          preferentes = op.estado;
          siguiente += 1;
          return true;
        }
        m = /^Pasa el turno (\d+) \(prioridad (\d)\)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [3], 'atender');
          const op = desencolarPrioridad(preferentes);
          if (!op.ok) throw new Error('el modelo no tiene a nadie con prioridad');
          igual(Number(m[1]), op.valor.valor, 'turno que pasa');
          igual(Number(m[2]), op.valor.prioridad, 'su prioridad');
          preferentes = op.estado;
          atendidos += 1;
          return true;
        }
        m = /^Pasa el turno (\d+) \(normal\)\.$/.exec(r);
        if (m !== null) {
          deLaOpcion(linea, [3], 'atender');
          igual(preferentes.datos.length, 0, 'un normal pasa solo sin nadie con prioridad');
          const op = desencolarCircular(normales);
          if (!op.ok) throw new Error('el modelo dice que la sala está vacía');
          igual(Number(m[1]), op.valor, 'turno que pasa');
          normales = op.estado;
          atendidos += 1;
          return true;
        }
        if (r === 'No hay nadie esperando.') {
          deLaOpcion(linea, [3], 'atender sin nadie');
          igual(esperando(), 0, 'nadie esperando');
          return true;
        }
        m = /^Con prioridad: (.*)$/.exec(r);
        if (m !== null) {
          igual(m[1], textoPrioridad(preferentes), 'cola con prioridad');
          return true;
        }
        m = /^Normales: (.*)$/.exec(r);
        if (m !== null) {
          igual(m[1], comoTexto(contenidoCircular(normales)), 'sala');
          return true;
        }
        m =
          /^(?:Esperando: (\d+); atendidos: (\d+)\.|Fin\. Atendidos: (\d+); quedaron (\d+) esperando\.)$/.exec(
            r,
          );
        if (m !== null) {
          igual(Number(m[1] ?? m[4]), esperando(), 'esperando');
          igual(Number(m[2] ?? m[3]), atendidos, 'atendidos');
          return true;
        }
        return false;
      };
    });
  });

  it('el caso 2 hace dar la vuelta a la sala (el 7 entra en la celda 0)', () => {
    let sala: ColaCircular = colaCircularVacia(MAX_CIRCULAR);
    for (const t of [1, 2, 3, 4, 5]) {
      const op = encolarCircular(sala, t);
      if (op.ok) sala = op.estado;
    }
    const sale = desencolarCircular(sala);
    if (!sale.ok) throw new Error('vacía');
    const entra = encolarCircular(sale.estado, 7);
    expect(entra.ok && entra.estado.fin).toBe(0);
    expect(lineasDelCaso('turnos', '2').map((l) => l.resto)).toContain('Normales: 2 3 4 5 7');
  });
});

describe('los ejercicios de la 1.5 en conjunto', () => {
  const ejercicios = listarEjercicios(raiz).filter((r) => r.startsWith(`${BASE}/`));

  it('son los cinco del plan', () => {
    expect(ejercicios.map((r) => r.slice(BASE.length + 1)).sort()).toEqual(
      ['bicola', 'cola-dinamica', 'cola-estatica', 'cola-prioridad', 'turnos'].sort(),
    );
  });

  it('las copias que usa turnos son iguales a sus originales', () => {
    for (const [archivo, origen] of [
      ['ColaCircular.h', 'cola-estatica'],
      ['ColaCircular.cpp', 'cola-estatica'],
      ['NodoPrioridad.h', 'cola-prioridad'],
      ['NodoPrioridad.cpp', 'cola-prioridad'],
      ['ColaPrioridad.h', 'cola-prioridad'],
      ['ColaPrioridad.cpp', 'cola-prioridad'],
    ] as const) {
      expect(leer('turnos', archivo), archivo).toBe(leer(origen, archivo));
    }
  });

  it('los nodos copiados son los de la 1.3 y la 1.4', () => {
    const otra = (ruta: string, archivo: string) =>
      readFileSync(join(carpetaEjercicio(ruta), archivo), 'utf8');
    for (const archivo of ['Nodo.h', 'Nodo.cpp']) {
      expect(leer('cola-dinamica', archivo), archivo).toBe(
        otra('estructura-de-datos/1-4-pilas/pila-dinamica', archivo),
      );
    }
    for (const archivo of ['NodoDoble.h', 'NodoDoble.cpp']) {
      expect(leer('bicola', archivo), archivo).toBe(
        otra('estructura-de-datos/1-3-listas/lista-doble', archivo),
      );
    }
  });

  it('los topes del C++ caben en los del motor', () => {
    expect(MAX_LINEAL).toBeLessThanOrEqual(TOPES_ESTRUCTURAS.capacidad);
    expect(MAX_CIRCULAR).toBeLessThanOrEqual(TOPES_ESTRUCTURAS.capacidad);
    expect(constante('cola-prioridad', 'ColaPrioridad.h', 'PRIORIDAD_MAX')).toBe(
      TOPES_ESTRUCTURAS.prioridad,
    );
  });

  it('dice que el número menor es la mayor prioridad (0 = el más urgente)', () => {
    // Texto literal a propósito: si se reformula, se revisa aquí que siga diciéndolo.
    expect(leer('cola-prioridad', 'ColaPrioridad.h')).toContain('0 = el mas urgente');
    for (const ejercicio of ['cola-prioridad', 'turnos']) {
      expect(leer(ejercicio, 'main.cpp')).toContain('0 = la mas urgente, 9 = la menos');
    }
  });

  it('ningún archivo nombra vector ni Vector', () => {
    for (const ruta of ejercicios) {
      for (const archivo of leerMeta(ruta).archivos) {
        const texto = readFileSync(join(carpetaEjercicio(ruta), archivo), 'utf8');
        expect(/\bvector\b/i.test(texto), `${ruta}/${archivo}`).toBe(false);
      }
    }
  });
});

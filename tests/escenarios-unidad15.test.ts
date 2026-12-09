// Escenarios del simulador de memoria de la Unidad 1.5 (colas): atados a
// ColaLineal.cpp, ColaCircular.cpp, ColaDinamica.cpp, Bicola.cpp y
// ColaPrioridad.cpp reales (cada línea usada contiene lo esperado); el estado
// final coincide con los modelos de src/engines/estructuras/cola.ts con cualquier
// dato; las trampas muestran el desbordamiento, el colgante y la fuga; y la cola
// de prioridad dice que el número menor es la mayor prioridad (0 = la más urgente).

import { describe, expect, it } from 'vitest';
import {
  ErrorEscenario,
  esCampoArreglo,
  generarPasos,
  type Paso,
  type Valor,
  type Variable,
} from '../src/engines/memoria.ts';
import { ESCENARIOS_MEMORIA, type Variante } from '../src/engines/escenarios/index.ts';
import {
  CAPACIDAD_COLA,
  DATOS_TURNOS,
  EJERCICIO_BICOLA,
  EJERCICIO_COLA_DINAMICA,
  EJERCICIO_COLA_ESTATICA,
  EJERCICIO_COLA_PRIORIDAD,
  LINEAS_BICOLA,
  LINEAS_COLA_CIRCULAR,
  LINEAS_COLA_DINAMICA,
  LINEAS_COLA_LINEAL,
  LINEAS_COLA_PRIORIDAD,
  PARTIDA_PRIORIDAD,
  PRIORIDAD_MAX,
} from '../src/engines/escenarios/colas.ts';
import {
  colaCircularVacia,
  colaPrioridadVacia,
  contenidoCircular,
  desencolarCircular,
  encolarCircular,
  encolarPrioridad,
} from '../src/engines/estructuras/cola.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { comprobarDatosVariante } from '../src/lib/tus-datos.ts';

type IdCola = 'cola-estatica' | 'cola-dinamica' | 'bicola' | 'cola-prioridad';
const IDS: readonly IdCola[] = ['cola-estatica', 'cola-dinamica', 'bicola', 'cola-prioridad'];

const variante = (escenario: IdCola, id: string): Variante => {
  const variantes: readonly Variante[] = ESCENARIOS_MEMORIA[escenario].variantes;
  const v = variantes.find((x) => x.id === id);
  if (v === undefined) throw new Error(`falta la variante ${escenario}/${id}`);
  return v;
};
const pasosDe = (escenario: IdCola, id: string, datos: readonly number[] = []): Paso[] =>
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

/** Un campo de valor del objeto cola de main. */
function campoCola(p: Paso, nombre: string): Valor {
  const cola = enMain(p, 'cola');
  if (cola.forma !== 'objeto') throw new Error('cola no es un objeto');
  const c = cola.campos.find((x) => x.nombre === nombre);
  if (c === undefined || esCampoArreglo(c)) throw new Error(`cola sin ${nombre}`);
  return c.valor;
}
const enteroCola = (p: Paso, nombre: string): number => {
  const v = campoCola(p, nombre);
  if (v.tipo !== 'entero') throw new Error(`${nombre} no es int`);
  return v.n;
};

/** Las celdas del arreglo datos de la cola de main (null: sin iniciar). */
function celdas(p: Paso): (number | null)[] {
  const cola = enMain(p, 'cola');
  if (cola.forma !== 'objeto') throw new Error('cola no es un objeto');
  const datos = cola.campos.find((x) => x.nombre === 'datos');
  if (datos === undefined || !esCampoArreglo(datos)) throw new Error('sin datos');
  return datos.celdas.map((c) =>
    c.valor.tipo === 'entero' && c.valor.sinIniciar !== true ? c.valor.n : null,
  );
}

/** Los nodos vivos siguiendo `enlace` desde un puntero: dato (y prioridad si la hay). */
function cadena(
  p: Paso,
  desde: Valor,
  enlace: 'sig' | 'ant',
): { dato: number; prioridad?: number }[] {
  const nodos: { dato: number; prioridad?: number }[] = [];
  let actual = desde;
  while (actual.tipo === 'puntero' && actual.dir !== null) {
    if (nodos.length > 10) throw new Error('la cadena no termina');
    const dir = actual.dir;
    const b = p.heap.find((x) => x.dir === dir);
    if (b === undefined || b.liberado) throw new Error(`la cadena pasa por un nodo liberado`);
    const dato = b.campos.find((c) => c.nombre === 'dato')?.valor;
    const prioridad = b.campos.find((c) => c.nombre === 'prioridad')?.valor;
    const siguiente = b.campos.find((c) => c.nombre === enlace)?.valor;
    if (dato?.tipo !== 'entero' || siguiente === undefined) throw new Error('nodo roto');
    nodos.push(
      prioridad?.tipo === 'entero' ? { dato: dato.n, prioridad: prioridad.n } : { dato: dato.n },
    );
    actual = siguiente;
  }
  return nodos;
}
const datosDe = (nodos: readonly { dato: number }[]) => nodos.map((n) => n.dato);

/** Tipos de aviso de un paso. */
const avisos = (p: Paso) => p.avisos.map((a) => a.tipo);

describe('escenarios de la 1.5: atados al código real', () => {
  const casos: [string, string, Readonly<Record<number, string>>][] = [
    [EJERCICIO_COLA_ESTATICA, 'ColaLineal.cpp', LINEAS_COLA_LINEAL],
    [EJERCICIO_COLA_ESTATICA, 'ColaCircular.cpp', LINEAS_COLA_CIRCULAR],
    [EJERCICIO_COLA_DINAMICA, 'ColaDinamica.cpp', LINEAS_COLA_DINAMICA],
    [EJERCICIO_BICOLA, 'Bicola.cpp', LINEAS_BICOLA],
    [EJERCICIO_COLA_PRIORIDAD, 'ColaPrioridad.cpp', LINEAS_COLA_PRIORIDAD],
  ];
  for (const [ejercicio, archivo, lineas] of casos) {
    it(`cada línea usada de ${archivo} dice lo esperado`, () => {
      const texto = leerArchivo(ejercicio, archivo).split('\n');
      for (const [n, esperado] of Object.entries(lineas)) {
        expect(texto[Number(n) - 1]?.trim(), `${archivo}:${n}`).toBe(esperado);
      }
    });
  }

  it('las constantes son las del C++', () => {
    expect(leerArchivo(EJERCICIO_COLA_ESTATICA, 'ColaLineal.h')).toContain(
      `const int MAX_LINEAL = ${String(CAPACIDAD_COLA)};`,
    );
    expect(leerArchivo(EJERCICIO_COLA_ESTATICA, 'ColaCircular.h')).toContain(
      `const int MAX_CIRCULAR = ${String(CAPACIDAD_COLA)};`,
    );
    expect(leerArchivo(EJERCICIO_COLA_PRIORIDAD, 'ColaPrioridad.h')).toContain(
      `const int PRIORIDAD_MAX = ${String(PRIORIDAD_MAX)};`,
    );
  });

  it('cada operación de una variante de archivo cae en su tramo y en una línea anotada', () => {
    const anotadas: Record<string, Readonly<Record<number, string>>> = {
      'ColaLineal.cpp': LINEAS_COLA_LINEAL,
      'ColaCircular.cpp': LINEAS_COLA_CIRCULAR,
      'ColaDinamica.cpp': LINEAS_COLA_DINAMICA,
      'Bicola.cpp': LINEAS_BICOLA,
      'ColaPrioridad.cpp': LINEAS_COLA_PRIORIDAD,
    };
    for (const id of IDS) {
      for (const v of ESCENARIOS_MEMORIA[id].variantes as readonly Variante[]) {
        if (v.codigo.tipo !== 'archivo' || v.datos === undefined) continue;
        const { desde, hasta, archivo } = v.codigo;
        const def = v.datos;
        const rango = (i: number) => def.porValor?.[i] ?? def;
        const extremos = [
          def.porDefecto.map((_, i) => rango(i).min),
          def.porDefecto.map((_, i) => rango(i).max),
          def.porDefecto.map((_, i) => (i % 2 === 0 ? rango(i).min : rango(i).max)),
        ];
        for (const datos of [def.porDefecto, ...extremos]) {
          const donde = `${id}/${v.id} con ${datos.join(',')}`;
          for (const p of generarPasos(v.construir(datos))) {
            expect(p.linea, donde).toBeGreaterThanOrEqual(desde);
            expect(p.linea, donde).toBeLessThanOrEqual(hasta);
            expect(
              Object.hasOwn(anotadas[archivo] ?? {}, p.linea),
              `${donde}: ${String(p.linea)}`,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('«tus datos» de cada variante son coherentes', () => {
    for (const id of IDS) {
      for (const v of ESCENARIOS_MEMORIA[id].variantes as readonly Variante[]) {
        if (v.datos !== undefined) comprobarDatosVariante(v.datos, `${id}/${v.id}`);
      }
    }
  });
});

describe('cola estática: lineal y circular contra el modelo', () => {
  it('desencolar de la lineal saca el segundo que llegó y pierde las celdas de delante', () => {
    for (const llegaron of [
      [5, 8, 3, 7, 9],
      [-99, 99, -99, 99, 0],
      [1, 1, 1, 1, 1],
    ]) {
      const fin = ultimo(pasosDe('cola-estatica', 'lineal-desencolar', llegaron));
      expect(entero(enMain(fin, 'x'))).toBe(llegaron[1]);
      expect(enteroCola(fin, 'frente')).toBe(2);
      expect(enteroCola(fin, 'fin')).toBe(CAPACIDAD_COLA - 1);
      // Las celdas siguen escritas: nada se borra ni se corre.
      expect(celdas(fin)).toEqual(llegaron);
    }
  });

  it('encolar de la circular da la vuelta a [0] con cualquier dato', () => {
    for (const datos of [
      [5, 8, 3, 7, 9, 1],
      [-99, -99, -99, -99, -99, 99],
      [0, 0, 0, 0, 0, -0],
    ]) {
      const llegaron = datos.slice(0, CAPACIDAD_COLA);
      const v = datos[CAPACIDAD_COLA] ?? 0;
      let c = colaCircularVacia(CAPACIDAD_COLA);
      for (const d of llegaron) {
        const r = encolarCircular(c, d);
        if (r.ok) c = r.estado;
      }
      // Ya salieron dos.
      for (let k = 0; k < 2; k++) {
        const r = desencolarCircular(c);
        if (r.ok) c = r.estado;
      }
      const r = encolarCircular(c, v);
      if (!r.ok) throw new Error('el modelo no deja encolar');
      const fin = ultimo(pasosDe('cola-estatica', 'circular-encolar', datos));
      expect(enteroCola(fin, 'fin')).toBe(0);
      expect(enteroCola(fin, 'frente')).toBe(r.estado.frente);
      expect(enteroCola(fin, 'cantidad')).toBe(r.estado.cantidad);
      expect(celdas(fin)).toEqual(r.estado.datos.map((d) => (d === 0 ? 0 : d)));
      expect(contenidoCircular(r.estado)).toHaveLength(4);
      // -0 se guarda como 0: el dibujo y el texto dicen lo mismo.
      expect(Object.is(celdas(fin)[0], -0)).toBe(false);
    }
  });

  it('la trampa sin módulo escribe fuera del arreglo y lo avisa', () => {
    const pasos = pasosDe('cola-estatica', 'sin-modulo');
    expect(pasos.some((p) => avisos(p).includes('desbordamiento'))).toBe(true);
    expect(ultimo(pasos).mensaje).toBe(
      'Termina encolar: su marco sale de la pila con sus variables.',
    );
    expect(pasos.map((p) => p.mensaje).join(' ')).toMatch(/fin = \(fin \+ 1\) % MAX_CIRCULAR/);
  });
});

describe('cola dinámica contra el modelo', () => {
  const cabeza = (p: Paso) => campoCola(p, 'frente');

  it('encolar engancha el nuevo detrás de fin, que pasa a ser el último', () => {
    for (const datos of [
      [5, 8, 3, 7],
      [-99, -99, -99, 99],
    ]) {
      const fin = ultimo(pasosDe('cola-dinamica', 'encolar', datos));
      expect(datosDe(cadena(fin, cabeza(fin), 'sig'))).toEqual(datos);
      expect(datosDe(cadena(fin, campoCola(fin, 'fin'), 'sig'))).toEqual([datos[3]]);
      expect(enteroCola(fin, 'cantidad')).toBe(4);
    }
  });

  it('desencolar saca el primero que llegó; con un solo nodo, frente y fin vuelven a NULL', () => {
    const fin = ultimo(pasosDe('cola-dinamica', 'desencolar', [5, 8, 3]));
    expect(entero(enMain(fin, 'x'))).toBe(5);
    expect(datosDe(cadena(fin, cabeza(fin), 'sig'))).toEqual([8, 3]);
    expect(datosDe(cadena(fin, campoCola(fin, 'fin'), 'sig'))).toEqual([3]);

    const unico = ultimo(pasosDe('cola-dinamica', 'desencolar-ultimo', [-99]));
    expect(entero(enMain(unico, 'x'))).toBe(-99);
    expect(cabeza(unico)).toMatchObject({ tipo: 'puntero', dir: null });
    expect(campoCola(unico, 'fin')).toMatchObject({ tipo: 'puntero', dir: null });
    expect(enteroCola(unico, 'cantidad')).toBe(0);
  });

  it('la trampa sin fin = NULL deja fin colgante; el programa correcto, no', () => {
    const trampa = ultimo(pasosDe('cola-dinamica', 'sin-fin-null'));
    expect(trampa.avisos.some((a) => a.tipo === 'colgante' && a.texto.includes('cola.fin'))).toBe(
      true,
    );
    for (const p of pasosDe('cola-dinamica', 'desencolar-ultimo', [3])) {
      expect(p.avisos.some((a) => a.texto.includes('cola.fin'))).toBe(false);
    }
  });
});

describe('bicola contra el modelo', () => {
  it('insertarFrente: de ida y de vuelta, sin recorrer', () => {
    for (const datos of [
      [5, 8, 3, 7],
      [99, -99, 0, -99],
    ]) {
      const fin = ultimo(pasosDe('bicola', 'insertar-frente', datos));
      const esperado = [datos[3], datos[0], datos[1], datos[2]];
      expect(datosDe(cadena(fin, campoCola(fin, 'frente'), 'sig'))).toEqual(esperado);
      expect(datosDe(cadena(fin, campoCola(fin, 'fin'), 'ant'))).toEqual([...esperado].reverse());
    }
  });

  it('eliminarFin saca el último y corta el sig del nuevo último', () => {
    const fin = ultimo(pasosDe('bicola', 'eliminar-fin', [5, 8, 3]));
    expect(entero(enMain(fin, 'x'))).toBe(3);
    expect(datosDe(cadena(fin, campoCola(fin, 'frente'), 'sig'))).toEqual([5, 8]);
    expect(datosDe(cadena(fin, campoCola(fin, 'fin'), 'ant'))).toEqual([8, 5]);
    // Sin avisos más que el de aux, que muere al salir.
    expect(fin.avisos).toEqual([]);
  });

  it('la trampa sin cortar el sig deja un sig colgante', () => {
    const pasos = pasosDe('bicola', 'sin-cortar-sig');
    expect(
      ultimo(pasos).avisos.some((a) => a.tipo === 'colgante' && a.texto.startsWith('sig')),
    ).toBe(true);
  });
});

describe('cola de prioridad contra el modelo (0 es la más urgente)', () => {
  it('encolar inserta donde dice el modelo, con cualquier prioridad de 0 a 9 (estable)', () => {
    for (let prioridad = 0; prioridad <= PRIORIDAD_MAX; prioridad++) {
      for (const valor of [7, -99, 99]) {
        const r = encolarPrioridad({ datos: PARTIDA_PRIORIDAD }, valor, prioridad);
        if (!r.ok) throw new Error('el modelo no deja encolar');
        const fin = ultimo(pasosDe('cola-prioridad', 'encolar', [valor, prioridad]));
        expect(cadena(fin, campoCola(fin, 'frente'), 'sig'), `p ${String(prioridad)}`).toEqual(
          r.estado.datos.map((e) => ({ dato: e.valor, prioridad: e.prioridad })),
        );
        expect(enteroCola(fin, 'cantidad')).toBe(PARTIDA_PRIORIDAD.length + 1);
      }
    }
  });

  it('con prioridad 0 pasa al frente; con la misma que otros, queda detrás de ellos', () => {
    const urgente = ultimo(pasosDe('cola-prioridad', 'encolar', [7, 0]));
    expect(datosDe(cadena(urgente, campoCola(urgente, 'frente'), 'sig'))).toEqual([7, 5, 8, 3]);
    const igual = ultimo(pasosDe('cola-prioridad', 'encolar', [7, 3]));
    expect(datosDe(cadena(igual, campoCola(igual, 'frente'), 'sig'))).toEqual([5, 8, 3, 7]);
  });

  it('atender por turnos: pasan en el orden del modelo y la cola queda vacía', () => {
    for (const prioridades of [
      [2, 0, 2, 1],
      [0, 0, 0, 0],
      [9, 9, 9, 9],
      [9, 0, 9, 0],
    ]) {
      let c = colaPrioridadVacia();
      prioridades.forEach((p, k) => {
        const r = encolarPrioridad(c, k + 1, p);
        if (r.ok) c = r.estado;
      });
      const pasos = pasosDe('cola-prioridad', 'turnos', prioridades);
      // El turno de main después de cada return true (línea 57).
      const pasaron = pasos.filter((p) => p.linea === 57).map((p) => entero(enMain(p, 'turno')));
      expect(pasaron, prioridades.join(',')).toEqual(c.datos.map((e) => e.valor));
      const fin = ultimo(pasos);
      expect(campoCola(fin, 'frente')).toMatchObject({ tipo: 'puntero', dir: null });
      expect(fin.linea).toBe(49);
      expect(fin.avisos.filter((a) => a.tipo === 'fuga')).toEqual([]);
    }
  });

  it('la trampa sin mover frente deja al nuevo en fuga; el programa correcto, no', () => {
    expect(
      ultimo(pasosDe('cola-prioridad', 'sin-mover-frente')).avisos.map((a) => a.tipo),
    ).toContain('fuga');
    for (const p of pasosDe('cola-prioridad', 'encolar', [7, 0])) {
      expect(avisos(p)).not.toContain('fuga');
    }
  });

  it('dice que el número menor es la mayor prioridad: título, notas y pausas', () => {
    expect(ESCENARIOS_MEMORIA['cola-prioridad'].titulo).toContain('0 es la más urgente');
    const textos = (id: string, datos: readonly number[] = []) =>
      pasosDe('cola-prioridad', id, datos)
        .map((p) => p.mensaje)
        .join(' ');
    expect(textos('encolar', [7, 3])).toMatch(/0 \(la más urgente\)/);
    expect(textos('turnos', DATOS_TURNOS.porDefecto)).toMatch(/0 es la más urgente/);
    expect(textos('sin-mover-frente')).toMatch(/prioridad 0 es la más urgente/);
    const pausas = [
      ...(variante('cola-prioridad', 'encolar').pausas ?? []),
      ...(variante('cola-prioridad', 'turnos').pausas ?? []),
    ];
    // Cada pausa lo dice en la opción correcta o en su porqué.
    for (const p of pausas) {
      const o = p.opciones[p.correcta];
      expect(`${o.texto} ${o.porque}`, p.pregunta).toMatch(
        /0 es (?:el|la) más urgente|número menor|número de prioridad menor/,
      );
    }
    expect(variante('cola-prioridad', 'turnos').titulo).toContain('0 = la más urgente');
  });
});

describe('las cifras de las notas salen de los datos y de los modelos', () => {
  const mensajes = (escenario: IdCola, id: string, datos: readonly number[] = []) =>
    pasosDe(escenario, id, datos).map((p) => p.mensaje);

  it('lineal: la cola que queda, las celdas perdidas y las libres', () => {
    for (const llegaron of [
      [5, 8, 3, 7, 9],
      [-99, 99, -99, 99, -99],
    ]) {
      const texto = mensajes('cola-estatica', 'lineal-desencolar', llegaron).join(' ');
      expect(texto).toContain(`x de main vale ${String(llegaron[1])}`);
      expect(texto).toContain(`la cola queda ${llegaron.slice(2).join(' ')}.`);
      expect(texto).toContain('las celdas [0] y [1] ya no se usan');
      expect(texto).toContain('aunque hay 2 libres');
    }
  });

  it('circular: la cola que da la vuelta; sin módulo, mostrar() volvería a contar al primero', () => {
    const texto = mensajes('cola-estatica', 'circular-encolar', [4, 6, 2, 1, 5, 9]).join(' ');
    expect(texto).toContain('fin = (4 + 1) % 5 = 0');
    expect(texto).toContain('la cola queda 2 1 5 9, de [2] a [0]');
    expect(mensajes('cola-estatica', 'sin-modulo').join(' ')).toContain('mostrar() daría 3 7 9 5');
  });

  it('turnos: cuántos quedan y quién pasa, en cada vuelta', () => {
    const texto = mensajes('cola-prioridad', 'turnos', [2, 0, 2, 1]);
    expect(texto.filter((m) => m.startsWith('¿estaVacia()? No:'))).toEqual([
      '¿estaVacia()? No: quedan 4.',
      '¿estaVacia()? No: quedan 3.',
      '¿estaVacia()? No: quedan 2.',
      '¿estaVacia()? No: queda 1.',
    ]);
    expect(texto.filter((m) => m.startsWith('return true'))).toEqual([
      'return true: pasa el turno 2 (prioridad 0). Esperan: 4(p1) 1(p2) 3(p2).',
      'return true: pasa el turno 4 (prioridad 1). Esperan: 1(p2) 3(p2).',
      'return true: pasa el turno 1 (prioridad 2). Esperan: 3(p2).',
      'return true: pasa el turno 3 (prioridad 2). Esperan: (vacía).',
    ]);
  });

  it('prioridad: el orden final y los que tienen la misma prioridad', () => {
    const texto = mensajes('cola-prioridad', 'encolar', [7, 3]).join(' ');
    expect(texto).toContain('5(p1) 8(p3) 3(p3) 7(p3)');
    expect(texto).toContain('detrás de los 2 que tienen su misma prioridad');
    expect(mensajes('cola-prioridad', 'encolar', [7, 1]).join(' ')).toContain(
      'detrás del que tiene su misma prioridad, porque llegó antes',
    );
  });

  it('ningún mensaje pasa de 300 caracteres con los datos más anchos', () => {
    for (const id of IDS) {
      for (const v of ESCENARIOS_MEMORIA[id].variantes as readonly Variante[]) {
        const def = v.datos;
        const listas =
          def === undefined ? [[]] : [def.porDefecto.map((_, i) => (def.porValor?.[i] ?? def).min)];
        for (const datos of listas) {
          for (const p of generarPasos(v.construir(datos))) {
            expect(p.mensaje.length, `${id}/${v.id}`).toBeLessThanOrEqual(300);
          }
        }
      }
    }
  });
});

describe('«tus datos» hostiles', () => {
  const conDatos = IDS.flatMap((id) =>
    (ESCENARIOS_MEMORIA[id].variantes as readonly Variante[]).flatMap((v) =>
      v.datos === undefined ? [] : [{ clave: `${id}/${v.id}`, v, def: v.datos }],
    ),
  );

  it.each(conDatos)(
    '$clave: cantidad y, en cada posición, rango, NaN, Infinity y decimales fallan',
    ({ v, def }) => {
      const base = def.porDefecto;
      const cambiar = (k: number, x: number) => base.map((d, i) => (i === k ? x : d));
      const malos: number[][] = [[], [...base, 1], base.slice(1)];
      base.forEach((_, k) => {
        const r = def.porValor?.[k] ?? def;
        malos.push(
          cambiar(k, r.max + 1),
          cambiar(k, r.min - 1),
          cambiar(k, Number.NaN),
          cambiar(k, Number.POSITIVE_INFINITY),
          cambiar(k, 1.5),
        );
      });
      for (const datos of malos) {
        expect(() => v.construir(datos), datos.join(',')).toThrow(ErrorEscenario);
      }
    },
  );

  it('la prioridad 10 y la -1 fallan; -0 vale como 0', () => {
    const encolar = variante('cola-prioridad', 'encolar');
    expect(() => encolar.construir([7, 10])).toThrow(ErrorEscenario);
    expect(() => encolar.construir([7, -1])).toThrow(ErrorEscenario);
    expect(generarPasos(encolar.construir([7, -0]))).toEqual(
      generarPasos(encolar.construir([7, 0])),
    );
  });
});

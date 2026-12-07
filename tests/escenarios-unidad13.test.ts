// Escenarios del simulador de memoria de la Unidad 1.3 (listas): atados a
// ListaSimple.cpp, ListaDoble.cpp y ListaCircular.cpp reales (cada línea usada
// contiene lo esperado), la lista final coincide con el modelo de
// src/engines/estructuras/lista.ts con cualquier dato, y las trampas muestran la
// fuga, el puntero colgante y el recorrido sin fin.

import { describe, expect, it } from 'vitest';
import { ErrorEscenario, esCampoArreglo, generarPasos, type Paso } from '../src/engines/memoria.ts';
import {
  ESCENARIOS_MEMORIA,
  type DatosVariante,
  type Variante,
} from '../src/engines/escenarios/index.ts';
import {
  CODIGO_ORDEN_EQUIVOCADO,
  EJERCICIO_LISTA_CIRCULAR,
  EJERCICIO_LISTA_DOBLE,
  EJERCICIO_LISTA_SIMPLE,
  LINEAS_LISTA_CIRCULAR,
  LINEAS_LISTA_DOBLE,
  LINEAS_LISTA_SIMPLE,
  textoCircular,
  textoLista,
} from '../src/engines/escenarios/listas.ts';
import {
  eliminarInicio,
  eliminarValor,
  insertarFinal,
  insertarInicio,
  listaCon,
  type Lista,
} from '../src/engines/estructuras/lista.ts';
import type { Operacion as OperacionModelo } from '../src/engines/estructuras/comun.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { validarPausas } from '../src/lib/pausas.ts';
import { comprobarDatosVariante } from '../src/lib/tus-datos.ts';

type IdLista = 'lista-simple' | 'lista-doble' | 'lista-circular';

const variante = (escenario: IdLista, id: string): Variante => {
  const variantes: readonly Variante[] = ESCENARIOS_MEMORIA[escenario].variantes;
  const v = variantes.find((x) => x.id === id);
  if (v === undefined) throw new Error(`falta la variante ${escenario}/${id}`);
  return v;
};
const datosDe = (v: Variante): DatosVariante => {
  if (v.datos === undefined) throw new Error(`${v.id} sin datos`);
  return v.datos;
};
const ultimo = (pasos: readonly Paso[]): Paso => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};
/** Las líneas anotadas del archivo de cada escenario. */
const anotadas13 = (id: IdLista): Readonly<Record<number, string>> =>
  ({
    'lista-simple': LINEAS_LISTA_SIMPLE,
    'lista-doble': LINEAS_LISTA_DOBLE,
    'lista-circular': LINEAS_LISTA_CIRCULAR,
  })[id];
const estado = (r: OperacionModelo<Lista, unknown>): readonly number[] => {
  if (!r.ok) throw new Error(`el modelo falló: ${r.motivo}`);
  return r.estado.datos;
};

/** Datos de la lista del paso: desde el campo de `lista` (primero o ultimo->sig), siguiendo sig. */
function datosDelPaso(p: Paso, circular = false): number[] {
  const lista = p.pila[0]?.variables.find((v) => v.nombre === 'lista');
  if (lista?.forma !== 'objeto') throw new Error('sin lista');
  const campo = lista.campos.find((c) => c.nombre === (circular ? 'ultimo' : 'primero'));
  if (campo === undefined || esCampoArreglo(campo) || campo.valor.tipo !== 'puntero') {
    throw new Error('sin campo puntero');
  }
  const bloque = (dir: number | null) => p.heap.find((b) => b.dir === dir && !b.liberado);
  const sigDe = (dir: number | null): number | null => {
    const v = bloque(dir)?.campos.find((c) => c.nombre === 'sig')?.valor;
    return v?.tipo === 'puntero' ? v.dir : null;
  };
  const datoDe = (dir: number | null): number => {
    const v = bloque(dir)?.campos.find((c) => c.nombre === 'dato')?.valor;
    if (v?.tipo !== 'entero') throw new Error('nodo sin dato');
    return v.n;
  };
  const inicio = circular ? sigDe(campo.valor.dir) : campo.valor.dir;
  const datos: number[] = [];
  let dir = inicio;
  while (dir !== null && datos.length < 10) {
    datos.push(datoDe(dir));
    dir = sigDe(dir);
    if (circular && dir === inicio) break;
  }
  return datos;
}

describe('escenarios de la 1.3: atados al código real', () => {
  const casos: [string, string, Readonly<Record<number, string>>][] = [
    [EJERCICIO_LISTA_SIMPLE, 'ListaSimple.cpp', LINEAS_LISTA_SIMPLE],
    [EJERCICIO_LISTA_DOBLE, 'ListaDoble.cpp', LINEAS_LISTA_DOBLE],
    [EJERCICIO_LISTA_CIRCULAR, 'ListaCircular.cpp', LINEAS_LISTA_CIRCULAR],
  ];
  for (const [ejercicio, archivo, lineas] of casos) {
    it(`cada línea usada de ${archivo} dice lo esperado`, () => {
      const texto = leerArchivo(ejercicio, archivo).split('\n');
      for (const [n, esperado] of Object.entries(lineas)) {
        expect(texto[Number(n) - 1]?.trim(), `${archivo}:${n}`).toBe(esperado);
      }
    });
  }

  it('cada operación de una variante de archivo cae en su tramo y en una línea anotada', () => {
    const anotadas: Record<string, Readonly<Record<number, string>>> = {
      'ListaSimple.cpp': LINEAS_LISTA_SIMPLE,
      'ListaDoble.cpp': LINEAS_LISTA_DOBLE,
      'ListaCircular.cpp': LINEAS_LISTA_CIRCULAR,
    };
    // Además de los datos por defecto, las otras ramas: el valor que no está, las
    // posiciones de los extremos, un repetido, y el primero y el último.
    const otrosDatos: Readonly<Record<string, readonly (readonly number[])[]>> = {
      'lista-simple/insertar-posicion': [
        [5, 8, 3, 1, 7],
        [5, 8, 3, 3, 7],
      ],
      'lista-simple/eliminar': [
        [5, 8, 3, 7],
        [5, 8, 3, 5],
        [5, 8, 3, 3],
        [4, 4, 9, 4],
      ],
      'lista-doble/eliminar': [
        [5, 8, 3, 7],
        [5, 8, 3, 5],
        [5, 8, 3, 3],
        [4, 4, 9, 4],
      ],
    };
    for (const id of ['lista-simple', 'lista-doble', 'lista-circular'] as const) {
      for (const v of ESCENARIOS_MEMORIA[id].variantes as readonly Variante[]) {
        if (v.codigo.tipo !== 'archivo' || v.datos === undefined) continue;
        const { desde, hasta, archivo } = v.codigo;
        for (const datos of [v.datos.porDefecto, ...(otrosDatos[`${id}/${v.id}`] ?? [])]) {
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

  it('el valor que no está termina en el return false de su archivo', () => {
    for (const [id, linea] of [
      ['lista-simple', 123],
      ['lista-doble', 51],
    ] as const) {
      const ops = variante(id, 'eliminar').construir([5, 8, 3, 7]).operaciones;
      expect(ops.at(-1), id).toMatchObject({ op: 'volver', linea });
      expect(anotadas13(id)[linea], id).toBe('return false;');
    }
  });

  it('«tus datos» y pausas bien definidos', () => {
    for (const id of ['lista-simple', 'lista-doble', 'lista-circular'] as const) {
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

describe('la lista final coincide con el modelo', () => {
  const valores = [-99, -1, 0, 5, 99];

  it('insertarInicio, con cualquier valor', () => {
    for (const x of valores) {
      const fin = ultimo(
        generarPasos(variante('lista-simple', 'insertar-inicio').construir([5, 8, 3, x])),
      );
      expect(datosDelPaso(fin)).toEqual(estado(insertarInicio(listaCon('simple', [5, 8, 3]), x)));
      expect(fin.avisos).toEqual([]);
      expect(fin.pila).toHaveLength(1);
    }
  });

  it('insertarEnPosicion en las posiciones 1, 2 y 3 (la 3 queda al final)', () => {
    for (const p of [1, 2, 3]) {
      const fin = ultimo(
        generarPasos(variante('lista-simple', 'insertar-posicion').construir([5, 8, 3, p, 7])),
      );
      const esperado = [5, 8, 3];
      esperado.splice(p, 0, 7);
      expect(datosDelPaso(fin), `posición ${String(p)}`).toEqual(esperado);
      expect(fin.avisos).toEqual([]);
    }
  });

  it('eliminar el primero, el del medio, el último, uno repetido y uno que no está', () => {
    for (const [datos, x] of [
      [[5, 8, 3], 5],
      [[5, 8, 3], 8],
      [[5, 8, 3], 3],
      [[4, 4, 9], 4],
      [[5, 8, 3], 7],
    ] as const) {
      for (const id of ['lista-simple', 'lista-doble'] as const) {
        const pasos = generarPasos(variante(id, 'eliminar').construir([...datos, x]));
        const fin = ultimo(pasos);
        const modelo = eliminarValor(listaCon('simple', datos), x);
        expect(datosDelPaso(fin), `${id} quita ${String(x)}`).toEqual(
          modelo.ok ? modelo.estado.datos : datos,
        );
        expect(fin.avisos, `${id} quita ${String(x)}`).toEqual([]);
        expect(fin.heap.filter((b) => !b.liberado)).toHaveLength(modelo.ok ? 2 : 3);
      }
    }
  });

  it('la doble queda coherente: ant de cada nodo es el anterior y ultimo es el último', () => {
    for (const [construir, datos] of [
      [variante('lista-doble', 'insertar-final'), [5, 8, 3, 9]],
      [variante('lista-doble', 'eliminar'), [5, 8, 3, 5]],
      [variante('lista-doble', 'eliminar'), [5, 8, 3, 3]],
      [variante('lista-doble', 'eliminar'), [5, 8, 3, 8]],
    ] as const) {
      const fin = ultimo(generarPasos(construir.construir(datos)));
      const vivos = fin.heap.filter((b) => !b.liberado);
      const dirDe = (b: (typeof vivos)[number], campo: string) => {
        const v = b.campos.find((c) => c.nombre === campo)?.valor;
        return v?.tipo === 'puntero' ? v.dir : undefined;
      };
      for (const b of vivos) {
        const sig = dirDe(b, 'sig');
        if (sig === null) continue;
        const siguiente = vivos.find((x) => x.dir === sig);
        expect(siguiente && dirDe(siguiente, 'ant')).toBe(b.dir);
      }
      expect(fin.avisos).toEqual([]);
    }
    const fin = ultimo(
      generarPasos(variante('lista-doble', 'insertar-final').construir([5, 8, 3, 9])),
    );
    expect(datosDelPaso(fin)).toEqual(estado(insertarFinal(listaCon('doble', [5, 8, 3]), 9)));
  });

  it('la circular: insertar al final y eliminar el primero (también el único)', () => {
    const insertar = ultimo(
      generarPasos(variante('lista-circular', 'insertar-final').construir([5, 8, 3, 9])),
    );
    expect(datosDelPaso(insertar, true)).toEqual(
      estado(insertarFinal(listaCon('circular', [5, 8, 3]), 9)),
    );
    expect(insertar.avisos).toEqual([]);
    const eliminar = ultimo(
      generarPasos(variante('lista-circular', 'eliminar-inicio').construir([5, 8, 3])),
    );
    expect(datosDelPaso(eliminar, true)).toEqual(
      estado(eliminarInicio(listaCon('circular', [5, 8, 3]))),
    );
    expect(eliminar.avisos).toEqual([]);
    expect(eliminar.heap.filter((b) => !b.liberado)).toHaveLength(2);
    const unico = ultimo(generarPasos(variante('lista-circular', 'eliminar-unico').construir([7])));
    const lista = unico.pila[0]?.variables.find((v) => v.nombre === 'lista');
    expect(lista?.forma === 'objeto' && lista.campos[0]).toMatchObject({
      valor: { tipo: 'puntero', dir: null },
    });
    expect(unico.heap.every((b) => b.liberado)).toBe(true);
    expect(unico.avisos).toEqual([]);
  });

  it('los mensajes dicen la lista que queda', () => {
    expect(textoLista([5, 7, 8])).toBe('5 -> 7 -> 8 -> NULL');
    expect(textoCircular([5, 8])).toBe('5 -> 8 -> (vuelve a 5)');
    const pasos = generarPasos(
      variante('lista-simple', 'insertar-posicion').construir([5, 8, 3, 2, 7]),
    );
    expect(pasos.some((p) => p.mensaje.includes('5 -> 8 -> 7 -> 3 -> NULL'))).toBe(true);
    const alFinal = generarPasos(
      variante('lista-simple', 'insertar-posicion').construir([5, 8, 3, 3, 7]),
    );
    expect(alFinal.some((p) => p.mensaje.includes('quedó al final'))).toBe(true);
  });
});

describe('las trampas', () => {
  it('orden equivocado: el 7 se apunta a sí mismo y el 8 y el 3 quedan en fuga desde la línea 9', () => {
    const v = variante('lista-simple', 'orden-equivocado');
    expect(v.codigo).toEqual({ tipo: 'trampa', lineas: CODIGO_ORDEN_EQUIVOCADO });
    const pasos = generarPasos(v.construir([]));
    const enLinea9 = pasos.find((p) => p.linea === 9);
    expect(enLinea9?.avisos.filter((a) => a.tipo === 'fuga')).toHaveLength(2);
    const fin = ultimo(pasos);
    const siete = fin.heap.find((b) =>
      b.campos.some((c) => c.nombre === 'dato' && c.valor.tipo === 'entero' && c.valor.n === 7),
    );
    const sig = siete?.campos.find((c) => c.nombre === 'sig')?.valor;
    expect(sig?.tipo === 'puntero' && sig.dir).toBe(siete?.dir);
    expect(fin.avisos.filter((a) => a.tipo === 'fuga')).toHaveLength(2);
    // Contraste: con el mismo re-enlace en el orden correcto (7 en la posición 1) no
    // hay fuga en ningún paso, así que las dos de la trampa no son espurias.
    const bien = generarPasos(
      variante('lista-simple', 'insertar-posicion').construir([5, 8, 3, 1, 7]),
    );
    expect(bien.flatMap((p) => p.avisos)).toEqual([]);
    expect(datosDelPaso(ultimo(bien))).toEqual([5, 7, 8, 3]);
  });

  it('sin ant: después del delete, el ant del 3 es colgante', () => {
    const pasos = generarPasos(variante('lista-doble', 'sin-ant').construir([]));
    const tras = pasos.find((p) => p.linea === 14);
    expect(tras?.avisos.some((a) => a.tipo === 'colgante' && a.texto.startsWith('ant'))).toBe(true);
    expect(ultimo(pasos).avisos.some((a) => a.tipo === 'colgante')).toBe(true);
  });

  it('recorrer con NULL: da una vuelta entera y el último paso dice que no termina', () => {
    const pasos = generarPasos(variante('lista-circular', 'recorrer-con-null').construir([]));
    expect(pasos.filter((p) => p.linea === 5)).toHaveLength(3);
    expect(ultimo(pasos).mensaje).toContain('sin fin');
  });
});

describe('«tus datos» hostiles', () => {
  it('cantidad equivocada, fuera de rango o no enteros: ErrorEscenario', () => {
    const malos: readonly (readonly number[])[] = [
      [],
      [5, 8, 3],
      [5, 8, 3, 100],
      [5, 8, 3, Number.NaN],
      [5, 8, 3, 1.5],
    ];
    for (const [id, vid] of [
      ['lista-simple', 'insertar-inicio'],
      ['lista-simple', 'eliminar'],
      ['lista-doble', 'insertar-final'],
      ['lista-circular', 'insertar-final'],
    ] as const) {
      for (const d of malos) {
        expect(() => variante(id, vid).construir(d), `${vid} ${String(d)}`).toThrow(ErrorEscenario);
      }
    }
    for (const p of [0, 4, -1]) {
      expect(() =>
        variante('lista-simple', 'insertar-posicion').construir([5, 8, 3, p, 7]),
      ).toThrow(ErrorEscenario);
    }
    // Cada variante de la circular admite solo su cantidad de nodos.
    for (const d of [[5, 8], [7], [5, 8, 3, 1]]) {
      expect(() => variante('lista-circular', 'eliminar-inicio').construir(d)).toThrow(
        ErrorEscenario,
      );
    }
    for (const d of [[], [5, 8], [5, 8, 3]]) {
      expect(() => variante('lista-circular', 'eliminar-unico').construir(d)).toThrow(
        ErrorEscenario,
      );
    }
  });

  it('los datos por defecto generan pasos en todas las variantes', () => {
    for (const id of ['lista-simple', 'lista-doble', 'lista-circular'] as const) {
      for (const v of ESCENARIOS_MEMORIA[id].variantes as readonly Variante[]) {
        const datos = v.datos === undefined ? [] : datosDe(v).porDefecto;
        expect(() => generarPasos(v.construir(datos)), `${id}/${v.id}`).not.toThrow();
      }
    }
  });
});

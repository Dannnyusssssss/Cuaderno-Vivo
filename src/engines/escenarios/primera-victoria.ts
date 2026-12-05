// «Primera victoria en 60 segundos» (DESIGN.md §5): ejemplos de pocas líneas al
// inicio de un subtema. Cada línea es un paso: una pregunta para predecir y la
// respuesta (la frase del motor, la idea del paso y el dibujo de la memoria).
//
// El código es un tramo de un ejercicio «ejemplo» de cpp/ (lo compila y prueba
// check-cpp); un test comprueba que cada línea dice lo que espera su paso.

import type { Escenario } from '../memoria.ts';

export interface PasoVictoria {
  /** Lo que debe contener la línea del archivo (lo comprueba un test). */
  readonly linea: string;
  readonly pregunta: string;
  /** La idea que deja el paso, después de la frase del motor. */
  readonly idea: string;
}

export interface PrimeraVictoria {
  readonly titulo: string;
  readonly codigo: {
    readonly ejercicio: string;
    readonly archivo: string;
    readonly desde: number;
    readonly hasta: number;
  };
  readonly pasos: readonly PasoVictoria[];
  /** Una operación con paso propio por línea mostrada. */
  readonly escenario: Escenario;
}

export const PRIMERAS_VICTORIAS = {
  punteros: {
    titulo: 'Cambia una variable sin escribir su nombre',
    codigo: {
      ejercicio: 'estructura-de-datos/00-bases/primera-victoria',
      archivo: 'main.cpp',
      desde: 6,
      hasta: 9,
    },
    pasos: [
      {
        linea: 'int x = 5;',
        pregunta: '¿Qué aparece en la pila?',
        idea: 'Una variable es una casilla con nombre, tipo, valor y dirección.',
      },
      {
        linea: 'int* p = &x;',
        pregunta: '¿Qué guarda p?',
        idea: 'p no guarda un 5, guarda dónde está x. En el dibujo, compara el valor de p con la dirección de x.',
      },
      {
        linea: '*p = 9;',
        pregunta: '¿Qué casilla cambia?',
        idea: 'p no cambió: sigue guardando la dirección de x.',
      },
      {
        linea: 'cout << x << endl;',
        pregunta: '¿Qué imprime, si nunca escribiste x = 9?',
        idea: 'Cambiaste x sin escribir su nombre: usaste su dirección. Ir de p a x con *p se llama desreferenciar.',
      },
    ],
    escenario: {
      lineas: 4,
      funcion: 'main',
      operaciones: [
        { op: 'declarar', linea: 1, nombre: 'x', tipo: 'int', valor: { entero: 5 } },
        { op: 'direccion', linea: 2, nombre: 'p', de: 'x' },
        { op: 'escribir', linea: 3, puntero: 'p', valor: 9 },
        { op: 'nota', linea: 4, mensaje: 'Imprime 9.' },
      ],
    },
  },
} as const satisfies Readonly<Record<string, PrimeraVictoria>>;

export type IdPrimeraVictoria = keyof typeof PRIMERAS_VICTORIAS;

export function esIdPrimeraVictoria(id: unknown): id is IdPrimeraVictoria {
  return typeof id === 'string' && Object.hasOwn(PRIMERAS_VICTORIAS, id);
}

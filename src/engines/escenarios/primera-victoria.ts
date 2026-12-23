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
  're-enlazar': {
    titulo: 'Engancha un nodo al principio sin perder la lista',
    codigo: {
      ejercicio: 'estructura-de-datos/1-3-listas/primera-victoria',
      archivo: 'main.cpp',
      desde: 29,
      hasta: 33,
    },
    pasos: [
      {
        linea: 'Nodo* primero = new Nodo(8);',
        pregunta: '¿Qué aparece en el heap y qué guarda primero?',
        idea: 'primero no es el nodo: guarda la dirección del nodo con 8. Es la única forma de llegar a la lista.',
      },
      {
        linea: 'Nodo* nuevo = new Nodo(5);',
        pregunta: '¿Ya están enlazados el 5 y el 8?',
        idea: 'Todavía no: el sig del 5 es NULL. Crear un nodo no lo mete en la lista.',
      },
      {
        linea: 'nuevo->setSig(primero);',
        pregunta: '¿A dónde apunta ahora el sig del 5?',
        idea: 'Al 8. El nuevo se engancha primero al resto, que sigue a salvo porque primero todavía lo apunta.',
      },
      {
        linea: 'primero = nuevo;',
        pregunta: '¿Se perdió el 8?',
        idea: 'No: el 8 sigue enganchado al 5. Si primero = nuevo fuera antes, nadie apuntaría al 8: se perdería.',
      },
      {
        linea: 'cout << primero->getDato() << " " << primero->getSig()->getDato() << endl;',
        pregunta: '¿Qué imprime?',
        idea: 'Imprime 5 8: el nuevo quedó al principio. Ese orden, primero enganchar y después mover primero, es insertarInicio.',
      },
    ],
    escenario: {
      lineas: 5,
      funcion: 'main',
      operaciones: [
        {
          op: 'nuevo',
          linea: 1,
          nombre: 'primero',
          tipo: 'Nodo',
          campos: [
            { nombre: 'dato', valor: { entero: 8 } },
            { nombre: 'sig', valor: { nulo: true } },
          ],
        },
        {
          op: 'nuevo',
          linea: 2,
          nombre: 'nuevo',
          tipo: 'Nodo',
          campos: [
            { nombre: 'dato', valor: { entero: 5 } },
            { nombre: 'sig', valor: { nulo: true } },
          ],
        },
        { op: 'campo', linea: 3, puntero: 'nuevo', campo: 'sig', valor: { variable: 'primero' } },
        { op: 'asignar', linea: 4, nombre: 'primero', valor: { variable: 'nuevo' } },
        { op: 'nota', linea: 5, mensaje: 'Imprime 5 8.' },
      ],
    },
  },
  'contar-vueltas': {
    titulo: 'Cuenta las vueltas de un for sin reloj',
    codigo: {
      ejercicio: 'estructura-de-datos/3-2-analisis/primera-victoria',
      archivo: 'main.cpp',
      desde: 7,
      hasta: 11,
    },
    pasos: [
      {
        linea: 'int n = 4;',
        pregunta: '¿Qué aparece en la pila?',
        idea: 'n es el tamaño de la entrada: lo que, al crecer, hace crecer el trabajo.',
      },
      {
        linea: 'int ops = 0;',
        pregunta: '¿Para qué sirve ops?',
        idea: 'Para contar: cada vez que corra el cuerpo del for, sumará 1. Así se mide un algoritmo sin reloj.',
      },
      {
        linea: 'for (int i = 0; i < n; i++) {',
        pregunta: '¿Cuántas veces se mira la condición i < n?',
        idea: 'Con i = 0, 1, 2 y 3 da sí, y con i = 4 da no y el for termina: 5 veces, n + 1.',
      },
      {
        linea: 'ops = ops + 1;',
        pregunta: 'Cuando el for termina, ¿cuánto vale ops?',
        idea: 'El cuerpo corrió una vez por cada i de 0 a 3: n = 4 veces. Con n = 1000 serían 1000: el trabajo crece al mismo ritmo que n.',
      },
      {
        linea: '}',
        pregunta: '¿Qué queda al cerrar el for?',
        idea: 'i deja de existir; queda la cuenta. El cuerpo corrió n veces y la condición se miró n + 1: eso es contar un ciclo. Imprime 4.',
      },
    ],
    escenario: {
      lineas: 5,
      funcion: 'main',
      operaciones: [
        { op: 'declarar', linea: 1, nombre: 'n', tipo: 'int', valor: { entero: 4 } },
        { op: 'declarar', linea: 2, nombre: 'ops', tipo: 'int', valor: { entero: 0 } },
        { op: 'declarar', linea: 3, nombre: 'i', tipo: 'int', valor: { entero: 0 } },
        // Al terminar el for, i ya vale 4 (la condición dio no): se ve antes de salir de su ámbito.
        { op: 'asignar', linea: 4, nombre: 'i', valor: { entero: 4 }, agrupar: true },
        { op: 'asignar', linea: 4, nombre: 'ops', valor: { entero: 4 } },
        { op: 'fuera', linea: 5, nombre: 'i' },
      ],
    },
  },
} as const satisfies Readonly<Record<string, PrimeraVictoria>>;

export type IdPrimeraVictoria = keyof typeof PRIMERAS_VICTORIAS;

export function esIdPrimeraVictoria(id: unknown): id is IdPrimeraVictoria {
  return typeof id === 'string' && Object.hasOwn(PRIMERAS_VICTORIAS, id);
}

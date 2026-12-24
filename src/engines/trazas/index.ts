// Registro cerrado de trazas a mano (DOMAIN.md §9): «¿cómo queda la memoria
// después de…?». Cada traza usa un escenario del simulador de memoria; la
// respuesta esperada la calcula el motor (generarPasos), nunca se escribe a mano.
//
// Cada traza trae además (mejoras didácticas acordadas, sin campos nuevos del
// contenido): la guía para trazar en papel (qué anotar, cómo marcar y dos
// comprobaciones rápidas) y, por pregunta, la pista que el modo «Lápiz / Sin
// pista» tapa hasta comprobar, y los errores típicos con qué significan.

import {
  ESCENARIOS_MEMORIA,
  type CodigoVariante,
  type IdEscenarioMemoria,
  type Variante,
} from '../escenarios/index.ts';
import {
  esCampoArreglo,
  generarPasos,
  textoDeValor,
  type Paso,
  type Valor,
  type Variable,
  type VariableObjeto,
  type VariableSimple,
} from '../memoria.ts';
import { recorrerExpresion, type Tarea } from '../expresiones.ts';
import { fichasExpresion, fichasTraza, PILA_VACIA, sinNullFinal } from '../../lib/practica.ts';
import { prepararDefinicionOrdenacion, type DefinicionTrazaOrdenacion } from './ordenacion.ts';
import { prepararDefinicionMezcla, type DefinicionTrazaMezcla } from './mezcla.ts';
import {
  prepararDefinicionBusqueda,
  prepararDefinicionHash,
  type DefinicionTrazaBusqueda,
  type DefinicionTrazaHash,
} from './busqueda.ts';
import { prepararDefinicionArbol, type DefinicionTrazaArbol } from './arboles.ts';
import { prepararDefinicionGrafo, type DefinicionTrazaGrafo } from './grafos.ts';

// Donde se nombra una variable vale también la ruta «objeto.campo» (un campo de un
// objeto de la pila); una referencia se sigue hasta la variable original.
export type Consulta =
  /** El valor de una variable entera, o a qué apunta un puntero (dato del nodo, NULL o colgante). */
  | { readonly tipo: 'valor'; readonly variable: string }
  /** Los datos de la cadena desde un puntero, siguiendo `sig` hasta NULL. */
  | { readonly tipo: 'cadena'; readonly desde: string }
  /** Los valores del arreglo del heap al que apunta un puntero (NULL o colgante si no hay). */
  | { readonly tipo: 'arreglo'; readonly puntero: string };

export interface PreguntaTraza {
  /** Después de ejecutar esta línea del código… */
  readonly despuesDeLinea: number;
  /** …la vez número `vez` que se ejecuta (por defecto, la primera). */
  readonly vez?: number;
  readonly consulta: Consulta;
  /** La explicación que destapa el modo «Lápiz / Sin pista» al comprobar. */
  readonly pista: string;
  /** Respuestas equivocadas frecuentes → qué pasó y cómo se corrige. */
  readonly errores?: readonly { readonly respuesta: string; readonly significa: string }[];
}

export interface GuiaPapel {
  /** Qué columnas o variables anotar. */
  readonly anotar: readonly string[];
  /** Cómo marcar estados o punteros. */
  readonly marcar: readonly string[];
  /** Dos comprobaciones rápidas al terminar. */
  readonly comprobaciones: readonly [string, string];
}

export interface DefinicionTraza {
  readonly titulo: string;
  readonly escenario: IdEscenarioMemoria;
  /** Variante del escenario (la primera, el programa correcto, si no se dice). */
  readonly variante?: string;
  /** Datos para la variante (si acepta «tus datos»); por defecto, los suyos. */
  readonly datos?: readonly number[];
  readonly guia: GuiaPapel;
  readonly preguntas: readonly PreguntaTraza[];
}

/** Cualquier definición del registro: de memoria, de expresión, de ordenación, de mezcla, de búsqueda, de hash, de árbol o de grafo. */
export type DefinicionCualquiera =
  | DefinicionTraza
  | DefinicionTrazaExpresion
  | DefinicionTrazaOrdenacion
  | DefinicionTrazaMezcla
  | DefinicionTrazaBusqueda
  | DefinicionTrazaHash
  | DefinicionTrazaArbol
  | DefinicionTrazaGrafo;

export const TRAZAS = {
  'nodo-cadena': {
    titulo: 'Traza a mano: la cadena de tres nodos',
    escenario: 'nodo-cadena',
    datos: [5, 8, 3],
    guia: {
      anotar: [
        'Una columna por variable de main: a, b, c, primero, segundo, tercero, aux y siguiente.',
        'Una caja por nodo del heap, con su dirección de ejemplo, su dato y su sig.',
      ],
      marcar: [
        'Un puntero es una flecha desde su casilla hasta la caja del nodo; NULL es una raya.',
        'Un nodo liberado se tacha con una X; las flechas que aún llegan a él quedan colgantes.',
      ],
      comprobaciones: [
        'Cada new agrega exactamente una caja y cada delete tacha exactamente una.',
        'Al terminar no queda ninguna caja sin tachar: si quedara, sería una fuga.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 47,
        consulta: { tipo: 'valor', variable: 'tercero' },
        pista: 'new Nodo(c) crea el tercer nodo con el dato de c, y tercero guarda su dirección.',
        errores: [
          {
            respuesta: 'NULL',
            significa:
              'Lo que vale NULL es el sig del nodo nuevo, no tercero: tercero apunta al nodo recién creado. Corrige: sigue la flecha de tercero hasta su caja.',
          },
        ],
      },
      {
        despuesDeLinea: 51,
        consulta: { tipo: 'cadena', desde: 'primero' },
        pista:
          'Tras los dos setSig, el sig del primero apunta al segundo y el del segundo al tercero; el del tercero sigue en NULL.',
        errores: [
          {
            respuesta: '5',
            significa:
              'Te quedaste en el primer nodo: sin setSig cada nodo queda suelto. Corrige: dibuja la flecha de sig que pone cada setSig.',
          },
          {
            respuesta: '5 8',
            significa:
              'Falta segundo->setSig(tercero): sin esa línea el segundo nodo termina la cadena. Corrige: aplica también la línea 51.',
          },
        ],
      },
      {
        despuesDeLinea: 60,
        consulta: { tipo: 'valor', variable: 'primero' },
        pista:
          'delete aux libera el primer nodo, pero primero conserva su dirección: queda colgante. Por eso el programa lo pone en NULL al final.',
        errores: [
          {
            respuesta: 'NULL',
            significa:
              'delete no cambia ningún puntero: primero sigue guardando la dirección del bloque liberado. Corrige: táchalo y marca colgante, no NULL.',
          },
          {
            respuesta: '5',
            significa:
              'Ese nodo ya se liberó: leer su dato es un error aunque a veces parezca funcionar. Corrige: escribe colgante.',
          },
        ],
      },
      {
        despuesDeLinea: 61,
        vez: 3,
        consulta: { tipo: 'valor', variable: 'aux' },
        pista:
          'En la última vuelta, siguiente guarda el sig del tercer nodo, que es NULL; aux = siguiente lo copia y el while termina.',
        errores: [
          {
            respuesta: '3',
            significa:
              'Te quedaste en el tercer nodo, que ya se liberó en esta vuelta: aux toma el valor de siguiente. Corrige: copia el sig del tercer nodo (NULL).',
          },
        ],
      },
    ],
  },
  intercambio: {
    titulo: 'Traza a mano: intercambiar por referencia',
    escenario: 'intercambio',
    variante: 'referencia',
    datos: [3, 8],
    guia: {
      anotar: [
        'Una columna por variable de main que se pasa: xr e yr, con su valor.',
        'Debajo, el marco de intercambiarReferencia: a y b sin casilla propia (escribe «a es xr» y «b es yr») y aux con su casilla.',
      ],
      marcar: [
        'Una referencia es una flecha con la etiqueta «es»: lo que se escribe en a va a la casilla de xr.',
        'Al volver, tacha el marco de la función (a, b y aux); xr e yr quedan con lo último que se escribió en ellas.',
      ],
      comprobaciones: [
        'Después de la línea 15, a y b valen lo mismo: si no, olvidaste que a = b no toca b.',
        'Al terminar, xr e yr están intercambiados; si siguen igual, trazaste por valor.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 15,
        consulta: { tipo: 'valor', variable: 'xr' },
        pista: 'a es otro nombre de xr: a = b copia el 8 de b (que es yr) en la casilla de xr.',
        errores: [
          {
            respuesta: '3',
            significa:
              'Trazaste a como una copia, que es lo que pasa en intercambiarValor. Aquí a es xr: escribir en a escribe en xr. Corrige: a no tiene casilla propia; anota el 8 en la de xr.',
          },
        ],
      },
      {
        despuesDeLinea: 15,
        consulta: { tipo: 'valor', variable: 'b' },
        pista:
          'a = b solo cambia lo que está a la izquierda del =: b, que es yr, sigue con su 8. Por eso aux guardó antes el 3.',
        errores: [
          {
            respuesta: '3',
            significa:
              'a = b no es un intercambio: copia b en a y b no cambia. Corrige: en cada asignación, cambia solo la casilla de la izquierda.',
          },
        ],
      },
      {
        despuesDeLinea: 16,
        consulta: { tipo: 'valor', variable: 'yr' },
        pista: 'b = aux escribe en yr (b es yr) el 3 que aux guardó en la línea 14.',
        errores: [
          {
            respuesta: '8',
            significa:
              'Falta aplicar b = aux sobre yr: b es otro nombre de yr. Corrige: escribe en la casilla de yr el valor de aux.',
          },
        ],
      },
      {
        despuesDeLinea: 17,
        consulta: { tipo: 'valor', variable: 'xr' },
        pista:
          'Al volver desaparecen a, b y aux, pero los cambios se hicieron en xr e yr: quedan intercambiados.',
        errores: [
          {
            respuesta: '3',
            significa:
              'Eso pasa por valor, donde la función cambia copias que se borran al volver. Por referencia, a y b eran xr e yr. Corrige: al volver, tacha a, b y aux sin tocar xr ni yr.',
          },
        ],
      },
    ],
  },
  'arreglo-copia': {
    titulo: 'Traza a mano: el Arreglo con copia profunda',
    escenario: 'arreglo-copia',
    datos: [5, 8, 3, 1],
    guia: {
      anotar: [
        'Una caja por objeto de main (original, copia y otro) con sus dos campos: datos (una flecha) y tam.',
        'Un bloque por cada new int[], con su dirección de ejemplo y sus casillas en fila.',
      ],
      marcar: [
        'datos es una flecha desde el campo hasta su bloque; dos flechas al mismo bloque son la señal de una copia superficial.',
        'Un bloque liberado se tacha con una X (como el viejo de otro tras operator=); mismo no es una caja: escribe «mismo es otro» al lado de otro.',
      ],
      comprobaciones: [
        'Ninguna flecha de datos comparte bloque con otra: cada objeto tiene el suyo.',
        'Al final cuentas cuatro new[] (tres constructores y operator=) y cuatro delete[] (operator= y tres destructores): ningún bloque sin tachar.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 53,
        consulta: { tipo: 'arreglo', puntero: 'copia.datos' },
        pista:
          'El constructor de copia pide un bloque nuevo para copia y copia en él los 4 valores de original, uno por uno.',
        errores: [
          {
            respuesta: '0 0 0 0',
            significa:
              'Pedir el bloque no basta: el constructor de copia también copia cada valor (el for de la línea 20 de Arreglo.cpp). Corrige: llena el bloque nuevo con los valores de original.',
          },
        ],
      },
      {
        despuesDeLinea: 71,
        consulta: { tipo: 'arreglo', puntero: 'original.datos' },
        pista:
          'copia.asignar(2, 9) escribe en el bloque de copia; el de original es otro bloque y no cambia.',
        errores: [
          {
            respuesta: '5 8 9 1',
            significa:
              'Eso pasaría con una copia superficial: los dos objetos compartirían un bloque. El constructor de copia le dio a copia el suyo. Corrige: escribe el 9 solo en el bloque de copia.',
          },
        ],
      },
      {
        despuesDeLinea: 77,
        consulta: { tipo: 'arreglo', puntero: 'original.datos' },
        pista:
          'intercambiar(0, 3) cambia el primero (5) con el último (1) en el bloque de original.',
        errores: [
          {
            respuesta: '5 8 3 1',
            significa:
              'intercambiar sí modifica el bloque de original: escribe en las posiciones 0 y n - 1. Corrige: cambia de lugar el primero y el último.',
          },
          {
            respuesta: '8 5 3 1',
            significa:
              'Intercambiaste las posiciones 0 y 1. n - 1 es la última posición (3 con cuatro elementos). Corrige: cambia el 5 con el 1.',
          },
        ],
      },
      {
        despuesDeLinea: 83,
        consulta: { tipo: 'arreglo', puntero: 'otro.datos' },
        pista:
          'operator= pide un bloque nuevo, copia en él los valores de copia, libera el bloque viejo de otro y guarda la dirección nueva en otro.datos.',
        errores: [
          {
            respuesta: '0',
            significa:
              'Ese era el bloque viejo de otro (un solo 0): operator= lo liberó con delete[] y otro.datos ya apunta al bloque nuevo. Corrige: tacha el viejo y mueve la flecha.',
          },
          {
            respuesta: '5 8 3 1',
            significa:
              'otro = copia copia desde copia, que ya tenía el 9 en la posición 2 (línea 71). Corrige: copia el bloque de copia, no el de original.',
          },
        ],
      },
      {
        despuesDeLinea: 89,
        consulta: { tipo: 'arreglo', puntero: 'mismo.datos' },
        pista:
          'mismo es otro nombre de otro: dentro de operator=, this == &otro, así que no se copia ni se libera nada.',
        errores: [
          {
            respuesta: 'colgante',
            significa:
              'Pasaría si operator= liberara el bloque antes de copiar y no tuviera el if: otro se borraría sus propios datos. Con el if (this == &otro) no se toca nada. Corrige: deja el bloque como estaba.',
          },
        ],
      },
    ],
  },
  'vector-crece': {
    titulo: 'Traza a mano: el Vector que crece',
    escenario: 'vector-crece',
    datos: [3, 8, 5, 1, 7],
    guia: {
      anotar: [
        'Una caja por Vector de main (v, copia y otro) con sus tres campos: datos (una flecha), cantidad y capacidad.',
        'Un bloque por cada new int[], con tantas casillas como su capacidad; las que todavía no tienen valor llevan «?».',
      ],
      marcar: [
        'Cuando cantidad llega a capacidad y llega otro valor: dibuja el bloque del doble, copia los valores, tacha el viejo con una X y mueve la flecha de datos.',
        'cantidad cuenta los valores guardados y capacidad las casillas del bloque: anota los dos después de cada agregar.',
      ],
      comprobaciones: [
        'La capacidad solo toma los valores 2, 4, 8…: se duplica, nunca suma de a uno.',
        'Cada bloque tachado tiene otro bloque nuevo con sus valores copiados, y al final no queda ningún bloque sin tachar.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 48,
        vez: 3,
        consulta: { tipo: 'valor', variable: 'v.capacidad' },
        pista:
          'Al agregar el tercero, v estaba lleno (cantidad 2 de capacidad 2): crecer() pidió un bloque del doble antes de guardar el valor.',
        errores: [
          {
            respuesta: '2',
            significa:
              'Te faltó crecer: con cantidad igual a capacidad no hay lugar para el tercero. Corrige: agregar llama primero a crecer, que duplica la capacidad.',
          },
          {
            respuesta: '3',
            significa:
              'Este Vector no crece de a uno: duplica. Crecer de a uno copiaría todo en cada agregar. Corrige: 2 · 2 = 4.',
          },
        ],
      },
      {
        despuesDeLinea: 48,
        vez: 4,
        consulta: { tipo: 'arreglo', puntero: 'v.datos' },
        pista:
          'El bloque de 4 recibió el 3 y el 8 copiados al crecer, después el 5 y ahora el 1: queda lleno.',
        errores: [
          {
            respuesta: '3 8',
            significa:
              'Ese era el bloque viejo, ya liberado: datos apunta al bloque nuevo desde que creció. Corrige: sigue la flecha de datos hasta el bloque de 4.',
          },
          {
            respuesta: '5 1',
            significa:
              'Al crecer, los valores viejos se copian al bloque nuevo; no se pierden. Corrige: el 3 y el 8 van primero.',
          },
        ],
      },
      {
        despuesDeLinea: 64,
        consulta: { tipo: 'valor', variable: 'otro.capacidad' },
        pista:
          'operator= copia también la capacidad de copia, que nació con la de v (8): otro pide un bloque de 8 y libera el suyo de 2.',
        errores: [
          {
            respuesta: '2',
            significa:
              'Esa era la capacidad con la que nació otro. operator= le da un bloque nuevo como el de copia. Corrige: copia la capacidad de copia.',
          },
          {
            respuesta: '5',
            significa:
              '5 es la cantidad (los valores guardados), no la capacidad (las casillas del bloque). Corrige: cuenta las casillas del bloque de copia.',
          },
        ],
      },
    ],
  },
  'factorial-pila': {
    titulo: 'Traza a mano: la pila de factorial(4)',
    escenario: 'pila-recursion',
    variante: 'factorial',
    datos: [4],
    guia: {
      anotar: [
        'Un marco por llamada, apilado encima del que llama: factorial(4), factorial(3)… con su propio n.',
        'Junto a cada marco, a qué línea vuelve; al volver, el valor que devuelve.',
      ],
      marcar: [
        'Al llamar, dibuja un marco nuevo arriba; los de abajo quedan esperando, sin borrarse.',
        'Al volver, tacha el marco de arriba y escribe con una flecha el valor que baja al de abajo.',
      ],
      comprobaciones: [
        'La pila llega a tener tantos marcos de factorial como valores de n, de 4 a 1.',
        'Al terminar no queda ningún marco de factorial y r vale 1 · 2 · 3 · 4.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 5,
        vez: 3,
        consulta: { tipo: 'valor', variable: 'n' },
        pista:
          'Cada llamada apila un marco con su propio n: la primera pregunta es en factorial(4), la segunda en factorial(3) y la tercera en factorial(2).',
        errores: [
          {
            respuesta: '4',
            significa:
              'Ese es el n del primer marco. Cada llamada tiene su propio n y la pregunta se hace en el de arriba. Corrige: cuenta tres marcos.',
          },
          {
            respuesta: '1',
            significa:
              'Ese es el caso base, la cuarta vez. Corrige: la tercera pregunta todavía no llega al final.',
          },
        ],
      },
      {
        despuesDeLinea: 6,
        consulta: { tipo: 'valor', variable: 'n' },
        pista:
          'return 1 termina factorial(1): su marco sale de la pila. Arriba queda factorial(2), con su n, esperando ese 1.',
        errores: [
          {
            respuesta: '1',
            significa:
              'Ese era el n de factorial(1), y su marco ya salió de la pila al volver. Corrige: tacha el marco de arriba y lee el n del que queda.',
          },
        ],
      },
      {
        despuesDeLinea: 9,
        consulta: { tipo: 'valor', variable: 'r' },
        pista:
          'Al subir, cada marco multiplica su n por lo que recibe: 2 · 1 = 2, 3 · 2 = 6 y 4 · 6 = 24, que llega a r en main.',
        errores: [
          {
            respuesta: '1',
            significa:
              'Ese 1 es lo que devuelve el caso base. Corrige: cada marco lo multiplica por su n al volver.',
          },
          {
            respuesta: '4',
            significa:
              'Es el n de la primera llamada, no su resultado. Corrige: sigue el valor que sube marco a marco.',
          },
        ],
      },
    ],
  },
  'lista-posicion': {
    titulo: 'Traza a mano: insertar el 7 en la posición 2',
    escenario: 'lista-simple',
    variante: 'insertar-posicion',
    datos: [5, 8, 3, 2, 7],
    guia: {
      anotar: [
        'En main, la caja de lista con primero y cantidad; en el marco de insertarEnPosicion, posicion, valor, aux, i y nuevo.',
        'Una caja por nodo del heap, con su dato y su sig, en el orden de la lista.',
      ],
      marcar: [
        'Cada puntero es una flecha hasta su caja; al cambiar un sig, tacha la flecha vieja antes de dibujar la nueva.',
        'Marca con un círculo el nodo donde se detiene aux: es el anterior a la posición.',
      ],
      comprobaciones: [
        'Antes de tachar una flecha, otra flecha tiene que llegar al nodo que apuntaba; si no, ese nodo se pierde.',
        'Al final, siguiendo sig desde primero se pasa por cantidad nodos y se llega a NULL.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 74,
        consulta: { tipo: 'valor', variable: 'aux' },
        pista:
          'El for corre posicion - 1 = 1 vez: aux pasa del 5 al 8, el nodo anterior a la posición 2.',
        errores: [
          {
            respuesta: '5',
            significa:
              'Ese es aux antes de la vuelta: la línea 74 ya lo movió una vez. Corrige: sigue el sig del 5.',
          },
          {
            respuesta: '3',
            significa:
              'Diste una vuelta de más: con posicion 2 el for corre posicion - 1 veces. Corrige: aux tiene que quedar antes del lugar del nuevo.',
          },
        ],
      },
      {
        despuesDeLinea: 78,
        consulta: { tipo: 'cadena', desde: 'nuevo' },
        pista:
          'nuevo->setSig(aux->getSig()) engancha el 7 al 3. El 7 todavía no está en la lista: solo nuevo lo apunta.',
        errores: [
          {
            respuesta: '7',
            significa:
              'El sig del 7 ya no es NULL: esta línea lo apuntó al que seguía a aux. Corrige: sigue la flecha nueva hasta el 3.',
          },
        ],
      },
      {
        despuesDeLinea: 79,
        consulta: { tipo: 'cadena', desde: 'lista.primero' },
        pista:
          'aux->setSig(nuevo) cambia el sig del 8 al 7, y el 7 ya apuntaba al 3: nadie quedó suelto.',
        errores: [
          {
            respuesta: '5 8 3',
            significa:
              'Falta aplicar la línea 79: el 8 ahora apunta al 7. Corrige: tacha la flecha del 8 al 3 y dibuja la del 8 al 7.',
          },
          {
            respuesta: '5 8 7',
            significa:
              'El 7 no es el último: su sig apunta al 3 desde la línea 78. Corrige: sigue también el sig del 7.',
          },
        ],
      },
    ],
  },
  'lista-doble-eliminar': {
    titulo: 'Traza a mano: eliminar el 8 de la lista doble',
    escenario: 'lista-doble',
    variante: 'eliminar',
    datos: [5, 8, 3, 8],
    guia: {
      anotar: [
        'En main, la caja de lista con primero y ultimo; en el marco de eliminar, valor, aux, izquierda y derecha.',
        'Una caja por nodo con tres casillas: ant, dato y sig.',
      ],
      marcar: [
        'Dibuja sig con flechas hacia la derecha y ant con flechas hacia la izquierda, de otro color.',
        'El nodo liberado se tacha con una X; un puntero que todavía llega a él queda colgante.',
      ],
      comprobaciones: [
        'Para cada nodo vivo, el ant de su siguiente es él mismo.',
        'De ida y de vuelta se leen los mismos datos, en orden contrario.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 55,
        consulta: { tipo: 'valor', variable: 'derecha' },
        pista: 'derecha es el sig de aux: el nodo que sigue al 8, el 3.',
        errores: [
          {
            respuesta: '8',
            significa:
              'Ese es aux. derecha guarda aux->getSig(), su vecino. Corrige: sigue la flecha sig del 8.',
          },
          {
            respuesta: '5',
            significa:
              'El 5 es izquierda (aux->getAnt()). Corrige: derecha sale del sig, no del ant.',
          },
        ],
      },
      {
        despuesDeLinea: 60,
        consulta: { tipo: 'cadena', desde: 'lista.primero' },
        pista:
          'izquierda->setSig(derecha) hace que el 5 salte por encima del 8: de ida ya se lee 5 y 3.',
        errores: [
          {
            respuesta: '5 8 3',
            significa:
              'La línea 60 ya cambió el sig del 5. Corrige: tacha la flecha del 5 al 8 y dibuja la del 5 al 3.',
          },
        ],
      },
      {
        despuesDeLinea: 68,
        consulta: { tipo: 'valor', variable: 'aux' },
        pista:
          'delete aux libera el 8, pero aux sigue guardando su dirección: queda colgante hasta que el método termina.',
        errores: [
          {
            respuesta: 'NULL',
            significa:
              'delete no cambia ningún puntero. Corrige: aux conserva la dirección del bloque liberado.',
          },
          {
            respuesta: '8',
            significa:
              'Ese bloque ya se liberó: leer su dato es un error. Corrige: escribe colgante.',
          },
        ],
      },
    ],
  },
  'factorial-con-pila': {
    titulo: 'Traza a mano: 4! con una pila explícita',
    escenario: 'factorial-pila',
    variante: 'con-pila',
    datos: [4],
    guia: {
      anotar: [
        'En el marco de factorialConPila: n, resultado y valor; y la caja de pila con sus 5 celdas (datos[0] a datos[4]) y tope.',
        'Debajo de las celdas, el índice de cada una; tope empieza en -1.',
      ],
      marcar: [
        'Al apilar, sube tope una celda y escribe el número en ella; marca la cima con una flecha.',
        'Al desapilar, baja tope y tacha la celda con una raya suave: el número sigue escrito, pero ya no cuenta.',
      ],
      comprobaciones: [
        'Al terminar la bajada, la pila guarda los números de n a 2 y la cima es el último que entró.',
        'Al terminar la subida, tope vuelve a -1 y resultado es 4 · 3 · 2 = 24.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 24,
        vez: 2,
        consulta: { tipo: 'valor', variable: 'pila.tope' },
        pista:
          'tope empieza en -1 y cada pila.apilar lo sube una vez: después de apilar el 4 y el 3 vale 1, el índice de la celda del 3.',
        errores: [
          {
            respuesta: '2',
            significa:
              'Ese es cuántos datos hay. tope es el índice de la cima, y los índices empiezan en 0. Corrige: tope = cantidad - 1.',
          },
          {
            respuesta: '-1',
            significa:
              'Ese es tope con la pila vacía, antes de apilar. Corrige: súbelo una vez por cada apilar.',
          },
        ],
      },
      {
        despuesDeLinea: 30,
        consulta: { tipo: 'valor', variable: 'valor' },
        pista:
          'El primer desapilar saca la cima: el 2, el último que entró. Sale primero lo último, como vuelve primero la última llamada recursiva.',
        errores: [
          {
            respuesta: '4',
            significa:
              'El 4 fue el primero en entrar: está en el fondo y sale último. Corrige: una pila saca primero la cima.',
          },
        ],
      },
      {
        despuesDeLinea: 31,
        vez: 2,
        consulta: { tipo: 'valor', variable: 'resultado' },
        pista:
          'resultado empieza en 1 y en cada vuelta se multiplica por lo que sale: 1 · 2 = 2 y después 2 · 3 = 6.',
        errores: [
          {
            respuesta: '24',
            significa:
              'Ese es el resultado final, tras la tercera vuelta. Corrige: la pregunta es en la segunda; todavía falta el 4.',
          },
          {
            respuesta: '12',
            significa:
              'Multiplicaste 4 · 3: tomaste los números en el orden en que entraron. Corrige: salen al revés, primero el 2 y después el 3.',
          },
        ],
      },
    ],
  },
  expresion: {
    titulo: 'Traza a mano: postfija y prefija de a * (b + c) - d',
    codigo: {
      tipo: 'archivo',
      ejercicio: 'estructura-de-datos/1-4-pilas/expresiones',
      archivo: 'Expresion.cpp',
      desde: 169,
      hasta: 264,
    },
    guia: {
      anotar: [
        'Tres columnas: el símbolo que se lee, la pila de operadores (del fondo a la cima) y la salida.',
        'Para la prefija, escribe antes la expresión al revés: d - ( c + b ) * a, con cada paréntesis cambiado por el otro.',
      ],
      marcar: [
        'Cuando un operador saca a otro de la pila, táchalo en la pila y escríbelo en la salida.',
        'Un paréntesis que cierra saca todo hasta su pareja; los dos paréntesis se tachan y nunca van a la salida.',
      ],
      comprobaciones: [
        'Al final la pila queda vacía y la salida tiene todas las letras y todos los operadores, sin paréntesis.',
        'En la postfija las letras quedan en el mismo orden que en la infija: a, b, c, d.',
      ],
    },
    preguntas: [
      {
        consulta: {
          tipo: 'expresion',
          tarea: 'postfija',
          expresion: 'a * (b + c) - d',
          simbolo: 5,
        },
        pista:
          'El ( se apiló encima del *, y dentro de un paréntesis no se saca nada: el + se apila encima del (.',
        errores: [
          {
            respuesta: '* +',
            significa:
              'Falta el (: también va a la pila y se queda hasta que llega su ). Corrige: el + queda encima del (.',
          },
          {
            respuesta: '+',
            significa:
              'El + no saca al * porque entre los dos está el (: dentro de un paréntesis no sale nada. Corrige: deja el * y el ( debajo.',
          },
        ],
      },
      {
        consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a * (b + c) - d' },
        pista:
          'El ) saca el +; el - saca al *, que tiene más prioridad; al final sale el -. Queda a b c + * d -.',
        errores: [
          {
            respuesta: 'a b c + d - *',
            significa:
              'El * salió al final: cuando llega el -, el * de la cima tiene más prioridad y sale antes de apilar el -.',
          },
          {
            respuesta: 'a b + c * d -',
            significa:
              'Eso es (a + b) * c - d: sumaste a con b. El + del paréntesis junta b y c, y sale cuando llega el ), después de b y c.',
          },
        ],
      },
      {
        consulta: {
          tipo: 'expresion',
          tarea: 'prefija',
          expresion: 'a * (b + c) - d',
          simbolo: 3,
        },
        pista:
          'Al leer de derecha a izquierda, los paréntesis se leen cambiados: el ) hace de ( y se apila encima del -. En la pila nunca hay un ).',
        errores: [
          {
            respuesta: '- )',
            significa:
              'Al leer al revés, el ) se apila como (: hace de paréntesis que abre. Corrige: escribe ( encima del -.',
          },
          {
            respuesta: '-',
            significa:
              'El ) también entra en la pila (cambiado por un (). Corrige: queda encima del -.',
          },
        ],
      },
      {
        consulta: { tipo: 'expresion', tarea: 'prefija', expresion: 'a * (b + c) - d' },
        pista:
          'Al revés la salida queda d c b + a * -; invertida, - * a + b c d. El operador va antes de sus dos operandos.',
        errores: [
          {
            respuesta: 'd c b + a * -',
            significa:
              'Esa es la salida antes de invertirla. Corrige: el último paso de la prefija es leerla al revés.',
          },
        ],
      },
    ],
  },
  'cola-circular': {
    titulo: 'Traza a mano: encolar el 9 en la cola circular',
    escenario: 'cola-estatica',
    variante: 'circular-encolar',
    // Llegaron 4 6 2 1 5 y ya salieron el 4 y el 6: frente en [2], fin en [4]. Llega el 9.
    datos: [4, 6, 2, 1, 5, 9],
    guia: {
      anotar: [
        'En main, la caja de cola con sus 5 celdas (datos[0] a datos[4]), frente, fin y cantidad; en el marco de encolar, valor.',
        'Debajo de cada celda, su índice; una flecha marca frente y otra marca fin.',
      ],
      marcar: [
        'Las celdas de los que ya salieron se tachan con una raya suave: el número sigue escrito, pero no cuenta.',
        'Al mover un índice, borra su flecha vieja y dibuja la nueva.',
      ],
      comprobaciones: [
        'cantidad cuenta las celdas que hay de frente a fin, dando la vuelta.',
        'Anota qué campos cambia cada línea y cuáles quedan igual.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 37,
        consulta: { tipo: 'valor', variable: 'cola.fin' },
        pista:
          'fin estaba en la última celda, la [4]: (4 + 1) % 5 = 0. Después de la última celda sigue la primera.',
        errores: [
          {
            respuesta: '5',
            significa:
              'Eso es fin + 1 sin el módulo, y datos[5] no existe. Corrige: (fin + 1) % MAX_CIRCULAR.',
          },
          {
            respuesta: '4',
            significa:
              'Ese es fin antes de la línea 37. Corrige: avánzalo una celda, con la vuelta.',
          },
        ],
      },
      {
        despuesDeLinea: 39,
        consulta: { tipo: 'valor', variable: 'cola.cantidad' },
        pista: 'Había 3 (el 2, el 1 y el 5) y entró el 9: cantidad pasa a 4.',
        errores: [
          {
            respuesta: '5',
            significa:
              'Contaste a los que ya salieron. Corrige: cuentan solo las celdas de frente a fin.',
          },
        ],
      },
      {
        despuesDeLinea: 39,
        consulta: { tipo: 'valor', variable: 'cola.frente' },
        pista: 'encolar no toca frente: sigue en la [2], donde espera el 2, el primero en salir.',
        errores: [
          {
            respuesta: '0',
            significa:
              'Movió fin, no frente: el 9 entró en la [0], pero sale último. Corrige: frente cambia solo al desencolar.',
          },
          {
            respuesta: '3',
            significa:
              'frente avanza al desencolar, y aquí se encoló. Corrige: déjalo donde estaba.',
          },
        ],
      },
    ],
  },
  'cola-prioridad': {
    titulo: 'Traza a mano: encolar el 6 con prioridad 2 (0 es la más urgente)',
    escenario: 'cola-prioridad',
    variante: 'encolar',
    datos: [6, 2],
    guia: {
      anotar: [
        'En main, la caja de cola con frente y cantidad; en el marco de encolar, valor, prioridad, nuevo y aux.',
        'Una caja por nodo del heap con su dato, su prioridad y su sig, en el orden en que saldrán: 5 (prioridad 1), 8 (prioridad 3) y 3 (prioridad 3).',
      ],
      marcar: [
        'Escribe la prioridad junto a cada dato y recuerda que el número menor es el más urgente: 0 sale primero y 9 al final.',
        'Marca con un círculo el nodo donde se detiene aux: el nuevo se engancha justo después.',
      ],
      comprobaciones: [
        'Siguiendo sig desde frente, los números de prioridad nunca bajan.',
        'Entre dos con la misma prioridad, va primero el que llegó antes.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 40,
        consulta: { tipo: 'valor', variable: 'aux' },
        pista:
          'aux empieza en el 5 (prioridad 1). El siguiente es el 8, con prioridad 3: ¿3 <= 2? No, es menos urgente, así que aux no avanza y el 6 va justo después del 5.',
        errores: [
          {
            respuesta: '8',
            significa:
              'aux avanza solo si el siguiente es igual o más urgente. El 8 tiene prioridad 3, menos urgente que 2. Corrige: aux se queda en el 5.',
          },
          {
            respuesta: '3',
            significa:
              'Así lo pondrías al final, como en una cola simple. Corrige: aux para antes del primero menos urgente.',
          },
        ],
      },
      {
        despuesDeLinea: 41,
        consulta: { tipo: 'cadena', desde: 'cola.frente' },
        pista:
          'aux->setSig(nuevo) engancha el 6 detrás del 5, y el 6 ya apuntaba al 8. En orden de salida, las prioridades quedan 1, 2, 3, 3.',
        errores: [
          {
            respuesta: '6 5 8 3',
            significa:
              'Pusiste el 6 delante del 5, pero su prioridad 2 es menos urgente que 1: el número menor es la mayor prioridad. Corrige: delante solo pasa un número menor que el del frente.',
          },
          {
            respuesta: '5 8 3 6',
            significa:
              'Lo pusiste al final, como en una cola simple. Corrige: entra antes del primero menos urgente, el 8 (prioridad 3).',
          },
        ],
      },
    ],
  },
  'burbuja-pasadas': {
    titulo: 'Traza a mano: burbuja con 5 3 8 1 9 2, pasada por pasada',
    algoritmo: 'burbuja',
    entrada: [5, 3, 8, 1, 9, 2],
    guia: {
      anotar: [
        'Una fila por pasada con los 6 valores y, al lado, p y cambio.',
        'Junto a cada fila, cuántas comparaciones hace esa pasada: n - 1 - p.',
      ],
      marcar: [
        'Encierra los dos vecinos que se comparan y une con una flecha los que se cambian.',
        'Al terminar cada pasada, subraya los que ya quedaron fijos al final.',
      ],
      comprobaciones: [
        'Después de la pasada 1, el mayor (el 9) está en la última posición.',
        'Cada pasada fija uno más al final: tras la pasada k, los k mayores están en su sitio.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 17,
        vez: 2,
        consulta: { tipo: 'arreglo' },
        pista:
          'La vez 2 de cambio = false es el comienzo de la pasada 2: la primera ya terminó. En ella se compararon los 5 pares de vecinos y el 9 empujó hasta el final.',
        errores: [
          {
            respuesta: '3 5 8 1 9 2',
            significa:
              'Solo cambiaste el primer par. La pasada compara todos los vecinos hasta el final: también se cambian el 8 con el 1 y el 9 con el 2.',
          },
          {
            respuesta: '1 5 8 3 9 2',
            significa:
              'Eso es intercambio: lleva el menor a la posición 0. Burbuja compara vecinos, y en cada pasada sube el mayor al final.',
          },
        ],
      },
      {
        despuesDeLinea: 17,
        vez: 3,
        consulta: { tipo: 'arreglo' },
        pista:
          'Es lo que dejó la pasada 2: el 9 ya no se toca (j < n - 1 - p) y el 8 sube hasta la penúltima posición. Los demás vecinos se acomodan de a pares.',
        errores: [
          {
            respuesta: '1 3 2 5 8 9',
            significa:
              'Ese es el arreglo tras la pasada 3. La vez 3 de esta línea es el comienzo de la tercera pasada: van dos hechas.',
          },
        ],
      },
    ],
  },
  'radix-pasadas': {
    titulo: 'Traza a mano: radix con 170 45 75 90 802 24 2 66',
    algoritmo: 'radix',
    entrada: [170, 45, 75, 90, 802, 24, 2, 66],
    guia: {
      anotar: [
        'Los 8 números completados con ceros: 170, 045, 075, 090, 802, 024, 002 y 066.',
        'Una tabla de cubetas del 0 al 9 por pasada y, debajo, el arreglo recogido.',
      ],
      marcar: [
        'Subraya el dígito de la pasada en cada número antes de repartir.',
        'Escribe cada número en su cubeta a la derecha del anterior: el frente queda a la izquierda.',
      ],
      comprobaciones: [
        'Después de cada pasada, el arreglo queda ordenado por los dígitos ya vistos.',
        'Son tantas pasadas como dígitos tiene el mayor: 802 tiene 3.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 85,
        vez: 2,
        consulta: { tipo: 'arreglo' },
        pista:
          'La vez 2 del for de exp es el comienzo de la pasada de las decenas: ya se repartió y se recogió por las unidades. Cubeta 0: 170 y 90; 2: 802 y 2; 4: 24; 5: 45 y 75; 6: 66.',
        errores: [
          {
            respuesta: '90 170 2 802 24 75 45 66',
            significa:
              'Sacaste cada cubeta como una pila. Es una cola: sale primero el que entró primero, el 170 antes que el 90.',
          },
          {
            respuesta: '2 24 45 66 75 90 170 802',
            significa:
              'Ese es el resultado final, después de las tres pasadas. La pregunta es tras la primera, la de las unidades.',
          },
        ],
      },
      {
        despuesDeLinea: 85,
        vez: 3,
        consulta: { tipo: 'arreglo' },
        pista:
          'Decenas: 802 y 2 tienen un 0 (002), 24 un 2, 45 un 4, 66 un 6, 170 y 75 un 7, y 90 un 9. Los empates salen en el orden de la pasada anterior: 802 antes que 2 y 170 antes que 75.',
        errores: [
          {
            respuesta: '2 802 24 45 66 75 170 90',
            significa:
              'Ordenaste los empates por su valor. Radix no compara: en cada cubeta salen en el orden en que quedaron en la pasada anterior.',
          },
        ],
      },
      {
        despuesDeLinea: 85,
        vez: 4,
        consulta: { tipo: 'valor', variable: 'exp' },
        pista:
          'Tras la pasada de las centenas, exp *= 10 lo deja en 1000; 802 / 1000 es 0, la condición falla y el for termina. Fueron 3 pasadas, una por dígito de 802.',
        errores: [
          {
            respuesta: '100',
            significa:
              'Ese es el exp de la última pasada. Después se multiplica por 10, y es ese 1000 el que hace fallar la condición.',
          },
        ],
      },
    ],
  },
  'mezcla-directa-pasadas': {
    titulo: 'Traza a mano: mezcla directa con 40 15 62 8 33 27 5',
    mezcla: 'directa',
    entrada: [40, 15, 62, 8, 33, 27, 5],
    guia: {
      anotar: [
        'Tres filas por pasada, F1, F2 y F, con t al lado: 1, 2 y 4.',
        'Los tramos de cada fila separados con una barra: con 7 números, el último tramo es más corto.',
      ],
      marcar: [
        'Encierra cada tramo de t en F antes de repartirlo y escribe debajo a qué archivo va.',
        'Al mezclar un par, tacha en F1 o F2 el número que ya pasó a F.',
      ],
      comprobaciones: [
        'Tras cada pasada, F tiene tramos ordenados de 2t; el último puede ser más corto.',
        'Con 7 números son 3 pasadas: t = 1, 2 y 4; con t = 8, el for termina.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 47,
        consulta: { tipo: 'cinta', cinta: 'F2' },
        pista:
          '«Después de la línea 47» es al terminar ese while: el primer reparto completo, con t = 1. Cada número es un tramo y (i / t) % 2 alterna F1 y F2. Los de las posiciones 1, 3 y 5 van a F2.',
        errores: [
          {
            respuesta: '40 62 33 5',
            significa: 'Ese es F1: las posiciones 0, 2, 4 y 6. La pregunta es por F2.',
          },
          {
            respuesta: '33 27 5',
            significa:
              'Mandaste los cuatro primeros a F1 y los tres últimos a F2. La directa reparte tramos de t alternando: con t = 1, un número a F1 y el siguiente a F2.',
          },
        ],
      },
      {
        despuesDeLinea: 31,
        vez: 2,
        consulta: { tipo: 'cinta', cinta: 'F' },
        pista:
          'La vez 2 de la cabecera del for es el comienzo de la pasada 2: la pasada 1 ya mezcló 40 con 15, 62 con 8 y 33 con 27, y el 5 quedó solo. Cada par sale ordenado.',
        errores: [
          {
            respuesta: '40 62 33 5 15 8 27',
            significa:
              'Copiaste F1 y después F2, sin mezclar. Mezclar es tomar un tramo de cada archivo e ir escribiendo el menor de los dos.',
          },
          {
            respuesta: '5 8 15 27 33 40 62',
            significa:
              'Ese es F al terminar, tras la pasada 3. La vez 2 de esta línea llega después de la pasada 1.',
          },
        ],
      },
      {
        despuesDeLinea: 31,
        vez: 3,
        consulta: { tipo: 'cinta', cinta: 'F' },
        pista:
          'Es lo que dejó la pasada 2, con t = 2: F1 recibió 15 40 y 27 33; F2, 8 62 y el 5. Se mezcla 15 40 con 8 62, y 27 33 con el 5.',
        errores: [
          {
            respuesta: '15 40 8 62 27 33 5',
            significa:
              'Ese es F tras la pasada 1. La vez 3 de la cabecera del for llega después de dos pasadas.',
          },
          {
            respuesta: '8 15 40 62 27 33 5',
            significa:
              'El 5 es un tramo más corto, pero también se mezcla: el segundo par es 27 33 de F1 con el 5 de F2, y el 5 va primero.',
          },
        ],
      },
      {
        despuesDeLinea: 31,
        vez: 4,
        consulta: { tipo: 'valor', variable: 't' },
        pista:
          'Tras la pasada 3, t *= 2 lo deja en 8: 8 < 7 es falso y el for termina. Fueron 3 pasadas.',
        errores: [
          {
            respuesta: '4',
            significa:
              'Ese es el t de la última pasada. Después se duplica, y es ese 8 el que hace fallar t < n.',
          },
        ],
      },
    ],
  },
  'mezcla-natural-tramos': {
    titulo: 'Traza a mano: mezcla natural con 21 10 40 23 18 48 19',
    mezcla: 'natural',
    entrada: [21, 10, 40, 23, 18, 48, 19],
    guia: {
      anotar: [
        'F con sus tramos naturales separados por una barra: se corta donde un número baja.',
        'F1 y F2 tras el reparto, también con barras: dos tramos seguidos en un mismo archivo pueden quedar como uno.',
      ],
      marcar: [
        'Encierra los tramos de F y escribe debajo F1 o F2, por turno.',
        'En F1 y F2, une con un arco dos tramos seguidos si el segundo empieza en un número mayor o igual que el último del primero.',
      ],
      comprobaciones: [
        'La mezcla escribe en F un tramo por cada par de tramos que lee de F1 y F2: esa es la cuenta.',
        'El do-while para cuando la cuenta es 1: F quedó ordenado.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 114,
        consulta: { tipo: 'cinta', cinta: 'F1' },
        pista:
          '«Después de la línea 114» es al terminar ese while: el reparto completo. Tramos de F: 21 | 10 40 | 23 | 18 48 | 19. Van por turno: el 1.º, el 3.º y el 5.º a F1. El 21 y el 23 quedan seguidos en F1.',
        errores: [
          {
            respuesta: '21 40 18 19',
            significa:
              'Repartiste de a uno por posición, como la directa con t = 1. La natural cambia de archivo solo donde un número baja.',
          },
          {
            respuesta: '10 40 18 48',
            significa: 'Ese es F2: el 2.º y el 4.º tramo. La pregunta es por F1.',
          },
        ],
      },
      {
        despuesDeLinea: 102,
        consulta: { tipo: 'cinta', cinta: 'F' },
        pista:
          'Primer par: 21 23 de F1 con 10 40 de F2 da 10 21 23 40. Segundo par: el 19 con 18 48 da 18 19 48.',
        errores: [
          {
            respuesta: '10 18 19 21 23 40 48',
            significa:
              'Ese es F al terminar, tras la pasada 2. Tras la primera quedan 2 tramos: 10 21 23 40 y 18 19 48.',
          },
          {
            respuesta: '10 21 40 18 23 48 19',
            significa:
              'Mezclaste los tramos de F de dos en dos, tal como estaban. Primero se reparten: en F1, 21 y 23 quedan juntos y se mezclan como un tramo con 10 40.',
          },
        ],
      },
      {
        despuesDeLinea: 102,
        consulta: { tipo: 'valor', variable: 'tramos' },
        pista:
          'En F1, 21 23 es un tramo (no baja) y el 19 otro; en F2, 10 40 y 18 48. Se mezclan de a pares: dos pares, dos tramos escritos en F.',
        errores: [
          {
            respuesta: '3',
            significa:
              'Esperabas la mitad de los 5 tramos de F, redondeada hacia arriba. Pero el 21 y el 23 se juntaron en F1: F1 tiene 2 tramos, F2 tiene 2, y salen 2.',
          },
          {
            respuesta: '5',
            significa:
              'Esos son los tramos de F antes de repartir. tramos cuenta los que escribe la mezcla.',
          },
        ],
      },
    ],
  },
  'busqueda-binaria-tramo': {
    titulo: 'Traza a mano: binaria de 44 en 12 números',
    busqueda: 'binaria',
    entrada: [3, 8, 11, 15, 19, 24, 30, 36, 41, 47, 52, 60],
    buscado: 44,
    guia: {
      anotar: [
        'Una fila por vuelta con columnas izq, der, med y a[med]; la primera, con izq = 0 y der = 11.',
        'Al lado de cada fila, < o > según a[med] contra 44, y qué mitad se descarta.',
      ],
      marcar: [
        'En el arreglo, tacha en cada vuelta med junto con la mitad descartada.',
        'Una comparación por cada med: la columna a[med] tiene tantas filas como comparaciones.',
      ],
      comprobaciones: [
        'med se calcula con división entera: (0 + 11) / 2 = 5.',
        'Con 12 números, a lo sumo ⌊log₂ 12⌋ + 1 = 4 comparaciones.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 17,
        consulta: { tipo: 'valor', variable: 'izq' },
        pista:
          'Primera vuelta: med = (0 + 11) / 2 = 5 y a[5] = 24, menor que 44. x solo puede estar a la derecha de med, y el 24 ya se comparó.',
        errores: [
          {
            respuesta: '5',
            significa:
              'Ese es med. izq pasa a med + 1: el 24 ya se comparó y no hace falta volver a mirarlo.',
          },
        ],
      },
      {
        despuesDeLinea: 17,
        vez: 2,
        consulta: { tipo: 'valor', variable: 'izq' },
        pista:
          'Segunda vuelta: el tramo va de 6 a 11. Calcula med = (6 + 11) / 2 con división entera y compara a[med] con 44.',
        errores: [
          {
            respuesta: '6',
            significa:
              'Redondeaste (6 + 11) / 2 hacia arriba, a 9. La división entera da 8, y a[8] = 41 es menor que 44: izq se mueve.',
          },
          {
            respuesta: '8',
            significa: 'Ese es med. izq pasa a med + 1.',
          },
        ],
      },
      {
        despuesDeLinea: 19,
        consulta: { tipo: 'valor', variable: 'der' },
        pista:
          'Tercera vuelta: el tramo va de 9 a 11, med = 10 y a[10] = 52, mayor que 44. x solo puede estar a la izquierda de med.',
        errores: [
          {
            respuesta: '10',
            significa: 'Ese es med. der pasa a med - 1: el 52 ya se comparó.',
          },
          {
            respuesta: '11',
            significa:
              'Ese es el der de antes. Como 52 > 44, se descarta la mitad derecha junto con med, y der se mueve.',
          },
        ],
      },
      {
        despuesDeLinea: 21,
        consulta: { tipo: 'comparaciones' },
        pista:
          'Cuenta las filas de tu tabla: una comparación por cada med, con su a[med]. El 44 no está, así que se compara hasta que no queda tramo.',
        errores: [
          {
            respuesta: '12',
            significa:
              'Esas son todas las celdas: lo que haría la secuencial. La binaria solo compara x con el del medio de cada tramo.',
          },
          {
            respuesta: '8',
            significa:
              'Contaste el == y el < de cada med por separado. Se cuentan las celdas comparadas: una por med.',
          },
        ],
      },
    ],
  },
  'hash-sondeo-ruta': {
    titulo: 'Traza a mano: sondeo lineal con 12 5 19 9 26 y m = 7',
    hash: 'sondeo',
    m: 7,
    claves: [12, 5, 19, 9, 26],
    buscada: 26,
    guia: {
      anotar: [
        'Las 7 casillas en columna, de 0 a 6, y al lado de cada clave su cuenta: 19 % 7 = 5.',
        'Cada casilla probada y ocupada, con «1.ª prueba», «2.ª prueba»…',
      ],
      marcar: [
        'Una flecha de cada casilla ocupada a la siguiente; desde la 6, la flecha vuelve a la 0.',
        'Al buscar, tacha cada clave que no es x: las tachadas más la acertada son las comparaciones.',
      ],
      comprobaciones: [
        'Cada clave queda en su casilla o más adelante en su ruta, dando la vuelta si hace falta.',
        'Con 5 claves en 7 casillas, quedan 2 libres: α = 5 / 7.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 28,
        vez: 3,
        consulta: { tipo: 'valor', variable: 'pos' },
        pista:
          'La línea 28 corre cada vez que la casilla probada está ocupada. La 1.ª vez es del 5 (la casilla 5 tiene al 12); la 2.ª y la 3.ª, del 19, que también da 5.',
        errores: [
          {
            respuesta: '7',
            significa:
              'Sumaste 1 sin % m: después de la 6 no hay casilla 7. (6 + 1) % 7 vuelve a la 0.',
          },
          {
            respuesta: '6',
            significa:
              'Ese es el pos de la 2.ª vez. La 3.ª es del 19 en la casilla 6, que tiene al 5.',
          },
        ],
      },
      {
        despuesDeLinea: 25,
        vez: 5,
        consulta: { tipo: 'valor', variable: 'pos' },
        pista:
          'La línea 25 guarda una clave cada vez: la 5.ª es el 26. 26 % 7 = 5, y la ruta sigue mientras la casilla esté ocupada.',
        errores: [
          {
            respuesta: '5',
            significa:
              '26 % 7 = 5 es donde empieza la ruta, pero la 5, la 6 y la 0 ya tienen al 12, al 5 y al 19.',
          },
        ],
      },
      {
        despuesDeLinea: 39,
        consulta: { tipo: 'comparaciones' },
        pista:
          'Buscar sigue la misma ruta que siguió el 26 al insertarse, desde la casilla 26 % 7 = 5. Cuenta cada clave que no es 26, y también la acertada.',
        errores: [
          {
            respuesta: '1',
            significa:
              'Miraste solo la casilla 26 % 7 = 5. El 26 chocó al insertarse: hay que seguir su ruta.',
          },
          {
            respuesta: '3',
            significa:
              'Te faltó la acertada: el 12, el 5 y el 19 no son, y el 26 sí también cuenta.',
          },
        ],
      },
    ],
  },
  'abb-eliminar-casos': {
    titulo: 'Traza a mano: los tres casos de eliminar en un ABB',
    arbol: 'abb',
    claves: [45, 25, 70, 15, 35, 60, 85, 30, 65],
    operaciones: [
      { tipo: 'eliminar', clave: 15 },
      { tipo: 'eliminar', clave: 25 },
      { tipo: 'eliminar', clave: 45 },
    ],
    desde: 'NodoArbol* ABB::eliminar(',
    hasta: 'NodoArbol* ABB::eliminar(',
    guia: {
      anotar: [
        'Dibuja el árbol de 45 25 70 15 35 60 85 30 65, insertando una clave por vez y comparando desde la raíz.',
        'Para cada eliminación, el camino desde la raíz («15 < 45 → izq») y cuántos hijos tiene el nodo que se quita.',
      ],
      marcar: [
        'Tacha el nodo que se quita y dibuja con otro color el enlace que lo reemplaza.',
        'Con dos hijos, marca el sucesor: un paso a la derecha y después todo a la izquierda.',
      ],
      comprobaciones: [
        'Después de cada eliminación, el inorden sigue saliendo de menor a mayor.',
        'Cada eliminación quita un solo nodo: con 9 claves y 3 eliminaciones quedan 6.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 51,
        consulta: { tipo: 'preorden' },
        pista:
          'La primera vez que la línea 51 encuentra r sin hijo izquierdo es al eliminar el 15, una hoja: su padre, el 25, pasa a apuntar a NULL. Escribe el preorden del árbol sin el 15.',
        errores: [
          {
            respuesta: '45 25 15 35 30 70 60 65 85',
            significa:
              'Ese es el árbol de antes: el 15 ya no está. Una hoja se quita y nada más se mueve.',
          },
        ],
      },
      {
        despuesDeLinea: 51,
        vez: 2,
        consulta: { tipo: 'preorden' },
        pista:
          'La segunda vez es al eliminar el 25, que ya no tiene hijo izquierdo: su único hijo, el 35, sube a su lugar con todo su subárbol (el 30 sigue colgando a su izquierda).',
        errores: [
          {
            respuesta: '45 30 35 70 60 65 85',
            significa:
              'Subiste el 30, el menor del subárbol. Con un solo hijo no se busca a nadie: ese hijo, el 35, ocupa el lugar del 25 con su subárbol entero.',
          },
          {
            respuesta: '45 35 70 60 65 85',
            significa:
              'Perdiste el 30. El 35 sube con todo su subárbol: el 30 sigue siendo su hijo izquierdo.',
          },
        ],
      },
      {
        despuesDeLinea: 64,
        consulta: { tipo: 'raiz' },
        pista:
          'El 45 tiene dos hijos. Su sucesor es el menor del subárbol derecho: un paso a la derecha, al 70, y después todo a la izquierda. La línea 64 copia esa clave en la raíz.',
        errores: [
          {
            respuesta: '35',
            significa:
              'Ese es el predecesor, el mayor de la izquierda. También dejaría un ABB, pero este código usa el sucesor: minimo(r->getDer()).',
          },
          {
            respuesta: '70',
            significa:
              'Ese es el hijo derecho, pero no es el menor de ese lado: desde el 70 se sigue bajando a la izquierda mientras se pueda.',
          },
          {
            respuesta: '65',
            significa:
              'El 65 es el hijo derecho del 60. El menor del subárbol derecho es el que no tiene hijo izquierdo: el 60.',
          },
        ],
      },
    ],
  },
  'avl-rotacion-doble': {
    titulo: 'Traza a mano: AVL con 50 20 70 10 30 25 (un codo)',
    arbol: 'avl',
    claves: [50, 20, 70, 10, 30, 25],
    desde: 'NodoAVL* AVL::balancear(',
    hasta: 'NodoAVL* AVL::insertar(',
    guia: {
      anotar: [
        'Inserta como en un ABB y, junto a cada nodo del camino, su altura y su fe = altura izquierda − altura derecha, de abajo hacia arriba.',
        'Al primer nodo con fe ±2, escribe z; a su hijo del lado alto, y; y al hijo alto de y, x.',
      ],
      marcar: [
        'Rodea z, y y x: si al bajar de z a y y de y a x se dobla de lado, es un codo (rotación doble).',
        'Dibuja el árbol después de cada rotación, no solo al final.',
      ],
      comprobaciones: [
        'Antes de insertar el 25, todos los fe están entre −1 y 1: las primeras cinco no rotan.',
        'Al terminar, el inorden es 10 20 25 30 50 70 y todos los fe están entre −1 y 1.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 49,
        consulta: { tipo: 'fe', clave: 50 },
        pista:
          'El 25 baja por 50, 20 y 30 y queda a la izquierda del 30. Subiendo, mide alturas: el subárbol izquierdo del 50 (20 con 10, 30 y 25) tiene 3 niveles; el derecho (70), 1.',
        errores: [
          {
            respuesta: '-2',
            significa:
              'Restaste al revés. fe = altura izquierda − altura derecha: 3 − 1 = +2, pesado a la izquierda.',
          },
          {
            respuesta: '1',
            significa:
              'Contaste la altura de antes de insertar el 25. Con el 25, el lado izquierdo creció a 3 niveles.',
          },
        ],
      },
      {
        despuesDeLinea: 49,
        consulta: { tipo: 'fe', clave: 20 },
        pista:
          'y es el 20, el hijo del lado alto de z. Su izquierdo (10) mide 1; su derecho (30 con el 25), 2. El signo dice para qué lado se inclina y.',
        errores: [
          {
            respuesta: '1',
            significa:
              'El signo está al revés: 1 − 2 = −1. El 20 se inclina a la derecha mientras z se inclina a la izquierda: eso es un codo.',
          },
          {
            respuesta: '0',
            significa:
              'El 10 y el 30 no pesan igual: el 30 tiene al 25 debajo, así que el derecho mide 2.',
          },
        ],
      },
      {
        despuesDeLinea: 52,
        consulta: { tipo: 'preorden' },
        pista:
          'Es un codo (fe(z) = +2 y fe(y) = −1): la línea 52 endereza con una rotación a la izquierda sobre y = 20. x = 30 sube al lugar del 20, el 20 baja a su izquierda y se queda con el 25, el hijo izquierdo que tenía el 30.',
        errores: [
          {
            respuesta: '30 20 10 25 50 70',
            significa:
              'Ese es el árbol final, después de las dos rotaciones. La línea 52 es solo la primera: el 50 todavía es la raíz.',
          },
          {
            respuesta: '50 30 20 10 70 25',
            significa:
              'El 25 no puede quedar a la derecha del 50: es menor. Al subir el 30, su hijo izquierdo, el 25, pasa a ser el hijo derecho del 20.',
          },
        ],
      },
      {
        despuesDeLinea: 53,
        consulta: { tipo: 'raiz' },
        pista:
          'La línea 53 rota a la derecha sobre z = 50: sube su hijo izquierdo, que después de la línea 52 ya no es el 20. En un codo, el que termina arriba es x.',
        errores: [
          {
            respuesta: '20',
            significa:
              'Eso pasaría con una rotación simple sobre el 50, sin enderezar antes. En un codo sube x, el 30.',
          },
          {
            respuesta: '50',
            significa: 'La rotación a la derecha sobre el 50 lo baja: sube su hijo izquierdo.',
          },
        ],
      },
    ],
  },
  'arbol-b-division': {
    titulo: 'Traza a mano: árbol B de orden 3 con 10 20 30 40 50 60 70',
    arbol: 'arbol-b',
    m: 3,
    claves: [10, 20, 30, 40, 50, 60, 70],
    desde: 'bool ArbolB::insertar(NodoB* p,',
    hasta: 'bool ArbolB::insertar(NodoB* p,',
    guia: {
      anotar: [
        'Cada nodo como una caja con m − 1 = 2 casilleros. Inserta siempre en la hoja que corresponde.',
        'Si una clave no cabe, escribe las 3 afuera de la caja, subraya la del medio y anota a qué nodo sube.',
      ],
      marcar: [
        'Al dividir, una flecha de la clave subrayada al padre; si no hay padre, dibuja una raíz nueva.',
        'Con un color, las claves que suben; nunca quedan también abajo.',
      ],
      comprobaciones: [
        'Al terminar cada inserción, cada nodo tiene 1 o 2 claves y todas las hojas están al mismo nivel.',
        'Con 7 claves en orden y m = 3, el árbol termina con 3 niveles.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 47,
        consulta: { tipo: 'nodo', clave: 30 },
        pista:
          'El 30 entra en la hoja [10 20], en orden. La línea 47 corre solo si la hoja quedó con m = 3 claves: el desborde se ve antes de dividir.',
        errores: [
          {
            respuesta: '30',
            significa:
              'Todavía no se dividió: la línea 47 es el desborde, con las tres claves juntas en la hoja.',
          },
          {
            respuesta: '20',
            significa:
              'El 20 es el que va a subir, pero en la línea 47 todavía no subió: la hoja tiene las tres.',
          },
        ],
      },
      {
        despuesDeLinea: 36,
        consulta: { tipo: 'raiz' },
        pista:
          'La línea 36 pone en el padre la clave que subió de un hijo dividido. La primera vez es al insertar el 50: la hoja [30 40 50] se divide y su clave del medio sube a la raíz, que tenía al 20.',
        errores: [
          {
            respuesta: '20 30 40',
            significa:
              'La raíz no se queda con el 30: al dividir, solo la del medio sube. El 30 queda en la hoja de la izquierda.',
          },
          {
            respuesta: '20 50',
            significa:
              'Sube la clave del medio de [30 40 50], el 40, no la que acabas de insertar.',
          },
        ],
      },
      {
        despuesDeLinea: 47,
        vez: 4,
        consulta: { tipo: 'nodo', clave: 40 },
        pista:
          'Cuenta los desbordes: al insertar el 30, el 50 y el 70 se desborda una hoja. Con el 70, el 60 sube a la raíz [20 40], que ahora también se desborda: esa es la vez 4.',
        errores: [
          {
            respuesta: '40',
            significa:
              'Ese es el árbol después de crear la raíz nueva. En la línea 47 la raíz todavía no se dividió: tiene las tres claves.',
          },
          {
            respuesta: '20 40',
            significa:
              'Te faltó el 60: al dividirse la hoja [50 60 70], su clave del medio sube a la raíz antes de que la raíz se revise.',
          },
        ],
      },
    ],
  },
  'bfs-quien-descubre': {
    titulo: 'Traza a mano: BFS desde A, ¿quién descubre a F?',
    grafo: 'bfs',
    entrada: {
      vertices: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
      aristas: [
        { desde: 'A', hacia: 'B' },
        { desde: 'A', hacia: 'D' },
        { desde: 'B', hacia: 'C' },
        { desde: 'B', hacia: 'E' },
        { desde: 'D', hacia: 'E' },
        { desde: 'C', hacia: 'F' },
        { desde: 'E', hacia: 'F' },
        { desde: 'F', hacia: 'G' },
      ],
      dirigido: false,
      ponderado: false,
    },
    origen: 'A',
    desde: 'void GrafoLista::bfs(int s) const {',
    hasta: 'void GrafoLista::bfs(int s) const {',
    guia: {
      anotar: [
        'Las listas de vecinos en orden alfabético: A: B D; B: A C E; C: B F; D: A E; E: B D F; F: C E G; G: F.',
        'La cola en una línea horizontal y, junto a cada vértice que entra, su nivel y su padre.',
      ],
      marcar: [
        'Tacha por la izquierda el que sale y escríbelo en el orden de visita.',
        'Marca un vértice como visto al encolarlo, no al sacarlo: si ya está marcado, no vuelve a entrar.',
      ],
      comprobaciones: [
        'Cada vértice entra una sola vez a la cola: con 7 vértices hay 7 encolados.',
        'El nivel de cada uno es el de su padre más 1, y su padre salió de la cola antes que él.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 118,
        vez: 4,
        consulta: { tipo: 'cola' },
        pista:
          'A encoló a B y a D. Después salió B, que tiene a A (ya visto), a C y a E: los dos nuevos entran por el final, detrás de D. La cuarta vez que se encola es la de E.',
        errores: [
          {
            respuesta: 'C E',
            significa:
              'Sacaste también a D. De la cola solo salió B: D sigue esperando en el frente.',
          },
          {
            respuesta: 'C E D',
            significa:
              'Pusiste a D al final. Una cola no se reordena: D entró antes que C y E, así que sale antes.',
          },
        ],
      },
      {
        despuesDeLinea: 110,
        vez: 4,
        consulta: { tipo: 'orden' },
        pista:
          'Salen en el orden en que entraron: A, después B y D (los dos de nivel 1, en el orden en que los encoló A) y luego C, el primero que encoló B.',
        errores: [
          {
            respuesta: 'A B C D',
            significa:
              'Ese es el orden alfabético, o el de un recorrido en profundidad. D entró a la cola antes que C (lo encoló A), así que sale antes.',
          },
        ],
      },
      {
        despuesDeLinea: 118,
        vez: 5,
        consulta: { tipo: 'padre', vertice: 'F' },
        pista:
          'F es vecino de C y de E, los dos de nivel 2. Sale primero C, porque entró antes que E, y encuentra a F sin marcar: lo marca y anota padre[F] = C. Cuando sale E, F ya está visto y no se toca.',
        errores: [
          {
            respuesta: 'E',
            significa:
              'E también es vecino de F, pero salió de la cola después de C. Cuando E lo mira, F ya está marcado: su padre no cambia.',
          },
        ],
      },
      {
        despuesDeLinea: 118,
        vez: 6,
        consulta: { tipo: 'nivel', vertice: 'G' },
        pista:
          'G lo encola F, que tiene nivel 3: nivel[G] = nivel[F] + 1 = 4. Son las aristas del camino más corto A → B → C → F → G.',
        errores: [
          {
            respuesta: '3',
            significa: 'Ese es el nivel de F, su padre. G está una arista más lejos que F.',
          },
          {
            respuesta: '5',
            significa:
              'Contaste los vértices del camino, no las aristas: A → B → C → F → G tiene 5 vértices y 4 aristas.',
          },
        ],
      },
    ],
  },
  'dfs-tiempos': {
    titulo: 'Traza a mano: DFS desde A con los tiempos d y f',
    grafo: 'dfs',
    entrada: {
      vertices: ['A', 'B', 'C', 'D', 'E'],
      aristas: [
        { desde: 'A', hacia: 'B' },
        { desde: 'A', hacia: 'C' },
        { desde: 'B', hacia: 'D' },
        { desde: 'C', hacia: 'D' },
        { desde: 'D', hacia: 'E' },
      ],
      dirigido: false,
      ponderado: false,
    },
    origen: 'A',
    desde: 'void GrafoLista::dfsVisitar(int u,',
    hasta: 'void GrafoLista::dfs(int s) {',
    guia: {
      anotar: [
        'Las listas en orden alfabético: A: B C; B: A D; C: A D; D: B C E; E: D.',
        'La pila de llamadas en una columna y, junto a cada vértice, d/f con un solo reloj que suma 1 al descubrir y al terminar.',
      ],
      marcar: [
        'Pinta de gris al descubrir (su llamada entra a la pila) y de negro al terminar (sale).',
        'Solo se baja por un vecino blanco: uno gris o negro ya se descubrió.',
      ],
      comprobaciones: [
        'Con 5 vértices el reloj llega a 2 · 5 = 10, y el último en terminar es el origen.',
        'Si v cuelga de u en el árbol, el intervalo d/f de v queda dentro del de u.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 154,
        vez: 4,
        consulta: { tipo: 'pila' },
        pista:
          'A baja a B, su primer vecino; B baja a D (A ya está gris) y D, que tiene a B gris, baja a C. Ninguna de esas llamadas terminó: las cuatro siguen abiertas.',
        errores: [
          {
            respuesta: 'A C',
            significa:
              'Eso pasaría si A siguiera con su segundo vecino, como en un BFS. En el DFS, A no vuelve a mirar a C hasta que termina toda la rama de B.',
          },
        ],
      },
      {
        despuesDeLinea: 154,
        vez: 4,
        consulta: { tipo: 'descubre', vertice: 'C' },
        pista:
          'El reloj suma 1 en cada descubrimiento: A 1, B 2, D 3 y C 4. C es vecino de A, pero se llega a él por la rama de B y D.',
        errores: [
          {
            respuesta: '2',
            significa:
              'Lo tomaste como el segundo descubierto, como si A pasara a C enseguida. Antes, A baja por B y B baja por D.',
          },
          {
            respuesta: '3',
            significa: 'Ese es d[D]. C se descubre después, desde D.',
          },
        ],
      },
      {
        despuesDeLinea: 171,
        consulta: { tipo: 'termina', vertice: 'C' },
        pista:
          'C mira a A (gris) y a D (gris, su padre): ningún vecino blanco. Termina: f[C] = ++tiempo = 5, el número que sigue a d[C] = 4.',
      },
      {
        despuesDeLinea: 171,
        vez: 3,
        consulta: { tipo: 'termina', vertice: 'D' },
        pista:
          'Cuando C termina, D sigue con su siguiente vecino, E: d[E] = 6, y E termina enseguida con f[E] = 7. Entonces a D no le quedan vecinos blancos: f[D] = 8.',
        errores: [
          {
            respuesta: '6',
            significa:
              'Olvidaste a E. Cuando C termina, D todavía tiene que bajar a E antes de terminar.',
          },
        ],
      },
    ],
  },
  'dijkstra-siete': {
    titulo: 'Traza a mano: Dijkstra desde A en un grafo de 7 vértices',
    grafo: 'dijkstra',
    entrada: {
      vertices: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
      aristas: [
        { desde: 'A', hacia: 'B', peso: 2 },
        { desde: 'A', hacia: 'C', peso: 5 },
        { desde: 'B', hacia: 'C', peso: 1 },
        { desde: 'B', hacia: 'D', peso: 4 },
        { desde: 'C', hacia: 'D', peso: 2 },
        { desde: 'C', hacia: 'E', peso: 6 },
        { desde: 'D', hacia: 'F', peso: 3 },
        { desde: 'E', hacia: 'F', peso: 1 },
        { desde: 'E', hacia: 'G', peso: 4 },
        { desde: 'F', hacia: 'G', peso: 2 },
      ],
      dirigido: false,
      ponderado: true,
    },
    origen: 'A',
    desde: 'void GrafoMatriz::dijkstra(int s) const {',
    hasta: 'void GrafoMatriz::dijkstra(int s) const {',
    guia: {
      anotar: [
        'Una columna por vértice (A a G) y una fila por elegido; en cada celda, distancia,predecesor.',
        'Las aristas de cada vértice con su peso, en orden alfabético: así revisas los vecinos en el mismo orden que el programa.',
      ],
      marcar: [
        'Pon un asterisco en el elegido de cada fila y rayas debajo de él: ya es definitivo.',
        'Si una celda no mejora, copia la de arriba; si baja, escribe la nueva con su predecesor.',
      ],
      comprobaciones: [
        'Las distancias de los elegidos, fila tras fila, nunca bajan.',
        'La distancia de cada vértice es la de su predecesor más el peso de la arista que los une.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 192,
        vez: 2,
        consulta: { tipo: 'distancia', vertice: 'C' },
        pista:
          'B se elige con d = 2. Llegar a C pasando por B cuesta 2 + 1 = 3, menos que el 5 que dejó A: d[C] baja a 3 y pi[C] pasa a ser B.',
        errores: [
          {
            respuesta: '5',
            significa:
              'Ese es el valor de la fila de A. Al revisar las aristas de B, B–C da 2 + 1 = 3, que es menor: se relaja.',
          },
        ],
      },
      {
        despuesDeLinea: 192,
        vez: 3,
        consulta: { tipo: 'distancia', vertice: 'D' },
        pista:
          'C se elige con d = 3. C–D da 3 + 2 = 5, menos que el 6 que había dejado B (2 + 4): d[D] baja a 5.',
        errores: [
          {
            respuesta: '6',
            significa: 'Ese es el camino por B. Pasando por C cuesta 3 + 2 = 5, que es menor.',
          },
        ],
      },
      {
        despuesDeLinea: 177,
        vez: 5,
        consulta: { tipo: 'definitivos' },
        pista:
          'Antes de la quinta vuelta ya están A (0), B (2), C (3) y D (5). De los que faltan, F tiene 8 (por D) y E tiene 9 (por C): se elige F, el de menor d.',
        errores: [
          {
            respuesta: 'A B C D E',
            significa:
              'E tenía 9 y F tenía 8: se elige el de menor distancia. El orden alfabético solo decide los empates.',
          },
        ],
      },
      {
        despuesDeLinea: 192,
        vez: 5,
        consulta: { tipo: 'predecesor', vertice: 'E' },
        pista:
          'Desde F, E costaría 8 + 1 = 9, lo mismo que ya tenía por C. Relajar pide un camino estrictamente menor: con un empate nada cambia y pi[E] sigue siendo C.',
        errores: [
          {
            respuesta: 'F',
            significa:
              'Pasar por F cuesta lo mismo, 9, no menos. Con <, un empate deja el camino que ya estaba.',
          },
        ],
      },
    ],
  },
  'mitades-veinte': {
    titulo: 'Traza a mano: cuántas veces se parte 20 a la mitad',
    escenario: 'contar-ciclos',
    variante: 'mitades',
    datos: [20],
    guia: {
      anotar: [
        'Dos columnas, k y ops, con una fila por vuelta; la primera, k = 20 y ops = 0.',
        'Al final de cada fila, la condición k > 1 con su respuesta: sí o no.',
      ],
      marcar: [
        'Al dividir, tacha el k viejo y escribe al lado k / 2 sin decimales: la división entre enteros descarta el resto.',
        'Rodea la fila en la que k > 1 da no: ahí termina el for, y su k ya no suma.',
      ],
      comprobaciones: [
        '¿ops coincide con ⌊log₂ 20⌋? Busca la potencia de 2 más grande que cabe en 20.',
        '¿La condición se miró una vez más que las vueltas, y la última vez con k = 1?',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 24,
        vez: 3,
        consulta: { tipo: 'valor', variable: 'k' },
        pista:
          'Cuenta las filas desde k = 20: ops++ corre antes de partir k, así que en cada vuelta se ve el k de antes de dividir.',
        errores: [
          {
            respuesta: '2',
            significa:
              'Ese k ya se partió tres veces. Corrige: ops++ va antes de k = k / 2, así que en la tercera vuelta k todavía es 5.',
          },
          {
            respuesta: '10',
            significa: 'Ese es el k de la segunda vuelta. Corrige: cuenta tres filas desde k = 20.',
          },
        ],
      },
      {
        despuesDeLinea: 24,
        vez: 4,
        consulta: { tipo: 'valor', variable: 'k' },
        pista: 'k es un int: ¿qué pasa con el resto cuando se divide un número impar entre 2?',
        errores: [
          {
            respuesta: '2.5',
            significa:
              'k es un int: 5 / 2 da 2 y se descarta el resto. Corrige: escribe la división sin decimales.',
          },
          {
            respuesta: '3',
            significa: 'La división entre enteros no redondea: descarta el resto. 5 / 2 da 2.',
          },
        ],
      },
      {
        despuesDeLinea: 26,
        consulta: { tipo: 'valor', variable: 'vueltas' },
        pista:
          'Cada k con el que la condición k > 1 da sí suma una vuelta; el k con el que da no, no suma. Lo que devuelve mitades(20) llega a vueltas en main.',
        errores: [
          {
            respuesta: '5',
            significa:
              'Contaste también k = 1, pero ahí la condición k > 1 da no y el cuerpo no corre. Corrige: 5 son las veces que se mira la condición, no las vueltas.',
          },
          {
            respuesta: '10',
            significa:
              'Eso sería n / 2. El ciclo no resta: parte a la mitad, así que da unas log₂ n vueltas.',
          },
        ],
      },
    ],
  },
  'cambio-tabla': {
    titulo: 'La tabla dp, a mano: monedas de 1, 3 y 4, monto 9',
    escenario: 'cambio-pd',
    datos: [9],
    guia: {
      anotar: [
        'Una fila con los montos del 0 al 9 y, debajo, la celda dp de cada uno: 0 en la primera e INF en las demás.',
        'Para cada j, los candidatos en orden: con la moneda de 1, con la de 3 y con la de 4, si caben.',
      ],
      marcar: [
        'Cuando un candidato es menor que lo que hay en la celda, tacha el valor viejo y escribe el nuevo: cada tachón es una pasada por la línea 75.',
        'Si el candidato empata o es mayor, no escribas nada: el if da no.',
      ],
      comprobaciones: [
        '¿Alguna celda subió? No puede: dp[j] solo cambia por un valor menor.',
        '¿Queda algún INF al terminar? No: con la moneda de 1 se paga cualquier monto.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 71,
        vez: 6,
        consulta: { tipo: 'arreglo', puntero: 'dp' },
        pista:
          'La vuelta 6 empieza con j = 6 y todavía no toca dp[6]. Las celdas del 0 al 5 ya están resueltas; las que siguen, no.',
        errores: [
          {
            respuesta: '0 1 2 1 1 2 2 INF INF INF',
            significa:
              'Eso es al terminar la vuelta de j = 6. Corrige: la línea 71 solo pone j en 6; dp[6] se calcula después.',
          },
          {
            respuesta: '0 1 2 1 1 2 0 0 0 0',
            significa:
              'Las celdas sin calcular no valen 0: el primer for las llenó con INF. Un 0 diría que ese monto se paga sin monedas.',
          },
          {
            respuesta: '0 1 2 3 4 5 INF INF INF INF',
            significa:
              'Solo usaste la moneda de 1. Corrige: en cada monto prueba también la de 3 y la de 4, y quédate con el menor.',
          },
        ],
      },
      {
        despuesDeLinea: 75,
        vez: 8,
        consulta: { tipo: 'arreglo', puntero: 'dp' },
        pista:
          'Cuenta los tachones de izquierda a derecha hasta el octavo: una celda puede cambiar más de una vez, y un empate no cuenta.',
        errores: [
          {
            respuesta: '0 1 2 1 1 2 2 INF INF INF',
            significa:
              'Ese es el noveno cambio. Corrige: con la moneda de 1, dp[6] pasa primero por dp[5] + 1; después la de 3 lo mejora.',
          },
          {
            respuesta: '0 1 2 1 1 2 INF INF INF INF',
            significa:
              'Te quedaste en el séptimo cambio, el de dp[5]. Falta uno: el primer candidato de dp[6].',
          },
        ],
      },
      {
        despuesDeLinea: 79,
        consulta: { tipo: 'valor', variable: 'minimo' },
        pista:
          'minimo es la última celda. Sus candidatos son dp[8] + 1, dp[6] + 1 y dp[5] + 1, y los tres salen de celdas ya resueltas.',
        errores: [
          {
            respuesta: '2',
            significa:
              'Con dos monedas de 1, 3 o 4 se llega como mucho a 8. Corrige: al valor que lees súmale 1, por la moneda que pones.',
          },
          {
            respuesta: '9',
            significa:
              'Ese es el monto, o el pago con nueve monedas de 1. minimo guarda la menor cantidad de monedas.',
          },
        ],
      },
    ],
  },
  'cambio-voraz-diez': {
    titulo: 'El voraz, a mano: monedas de 1, 3 y 4, monto 10',
    escenario: 'cambio-voraz',
    variante: 'falla',
    datos: [10],
    guia: {
      anotar: [
        'Tres columnas: la moneda que se prueba, queda y usadas. La primera fila, queda = 10 y usadas = 0.',
        'Una fila nueva cada vez que el while da sí.',
      ],
      marcar: [
        'Cuando el while da no, traza una raya: i baja y esa moneda ya no se vuelve a probar.',
        'Rodea el momento en que queda deja de ser mayor o igual que la moneda.',
      ],
      comprobaciones: [
        '¿Las monedas que tomaste suman 10?',
        '¿Hay un pago con menos monedas? Búscalo a mano y compáralo con lo que devuelve la función.',
      ],
    },
    preguntas: [
      {
        despuesDeLinea: 26,
        vez: 2,
        consulta: { tipo: 'valor', variable: 'queda' },
        pista:
          'La primera moneda que se prueba es la de 4, y el while la repite mientras quepa. Anota queda después de cada resta.',
        errores: [
          {
            respuesta: '6',
            significa: 'Ese es queda después de la primera resta. Corrige: el while se repite.',
          },
          {
            respuesta: '3',
            significa:
              'Tomaste una de 4 y una de 3. Corrige: el while no pasa a la de 3 mientras la de 4 quepa, y en 6 todavía cabe.',
          },
        ],
      },
      {
        despuesDeLinea: 27,
        vez: 3,
        consulta: { tipo: 'valor', variable: 'queda' },
        pista:
          'La línea 27 corre una vez por moneda tomada: averigua cuál es la tercera y réstala. Antes de tomarla, el while comprueba que quepa.',
        errores: [
          {
            respuesta: '2',
            significa: 'Ese es queda antes de tomar la tercera moneda. Corrige: réstala también.',
          },
          {
            respuesta: '-1',
            significa:
              'Tomaste la de 3 sin que cupiera. Corrige: el while compara antes de restar, así que queda nunca baja de 0.',
          },
          {
            respuesta: '0',
            significa: 'Ese es queda al terminar. La vez 3 todavía falta tomar otra moneda.',
          },
        ],
      },
      {
        despuesDeLinea: 30,
        consulta: { tipo: 'valor', variable: 'total' },
        pista:
          'voraz devuelve usadas al terminar el for, con queda ya en 0, y ese número llega a total en main. No es lo mínimo que se puede pagar: es lo que pagó el voraz.',
        errores: [
          {
            respuesta: '3',
            significa:
              'Ese es el mínimo, 3 + 3 + 4, pero el voraz no lo encuentra: después de dos de 4 ya no puede volver atrás.',
          },
          {
            respuesta: '0',
            significa: 'Ese es queda al terminar. La función devuelve usadas.',
          },
        ],
      },
    ],
  },
} as const satisfies Record<string, DefinicionCualquiera>;

export type IdTraza = keyof typeof TRAZAS;

export function esIdTraza(id: unknown): id is IdTraza {
  return typeof id === 'string' && Object.hasOwn(TRAZAS, id);
}

/** Una pregunta lista para el componente: texto, respuesta esperada y errores en fichas. */
export interface PreguntaPreparada {
  readonly texto: string;
  /** Respuesta esperada en fichas (lo que compara la isla). */
  readonly esperada: string;
  /** La respuesta dicha con palabras (versión sin JS y tras comprobar). */
  readonly respuesta: string;
  readonly cadena: boolean;
  /** La respuesta es una expresión o una pila de símbolos (se compara con fichasExpresion). */
  readonly expresion: boolean;
  readonly pista: string;
  /** Errores típicos: fichas de la respuesta equivocada → qué significa. */
  readonly errores: Readonly<Record<string, string>>;
  /** La línea del código tras la que se pregunta (las trazas de expresión no la tienen). */
  readonly linea?: number;
}

// ---------------------------------------------------------------------------
// Trazas de expresión (1.4.3): «convierte a postfija», «¿qué hay en la pila
// después del símbolo k?». La respuesta la calcula el motor de expresiones
// (recorrerExpresion, con su borde de validación), nunca se escribe a mano.

/** Las tareas que admite una traza de expresión (paréntesis no: su respuesta es un sí o un no). */
export type TareaTrazaExpresion = Extract<Tarea, 'postfija' | 'prefija' | 'evaluar'>;

export interface ConsultaExpresion {
  readonly tipo: 'expresion';
  readonly tarea: TareaTrazaExpresion;
  readonly expresion: string;
  /** Pregunta por la pila después de leer el símbolo número `simbolo` (desde 1); sin él, por el resultado. */
  readonly simbolo?: number;
}

export interface PreguntaTrazaExpresion {
  readonly consulta: ConsultaExpresion;
  readonly pista: string;
  readonly errores?: readonly { readonly respuesta: string; readonly significa: string }[];
}

export interface DefinicionTrazaExpresion {
  readonly titulo: string;
  /** El código que se muestra con números de línea (el tramo del archivo real). */
  readonly codigo: CodigoVariante;
  readonly guia: GuiaPapel;
  readonly preguntas: readonly PreguntaTrazaExpresion[];
}

const TAREAS_TRAZA: readonly TareaTrazaExpresion[] = ['postfija', 'prefija', 'evaluar'];

/** Cómo se presenta la expresión en el enunciado de cada tarea. */
const INTRO_TRAZA: Readonly<Record<TareaTrazaExpresion, (e: string) => string>> = {
  postfija: (e) => `Al convertir «${e}» a postfija`,
  prefija: (e) => `Al convertir «${e}» a prefija (leyendo de derecha a izquierda)`,
  evaluar: (e) => `Al evaluar la postfija «${e}»`,
};

/** La pregunta por el resultado de cada tarea, con cómo escribirlo. */
const PREGUNTA_RESULTADO: Readonly<Record<TareaTrazaExpresion, (e: string) => string>> = {
  postfija: (e) =>
    `Convierte «${e}» a postfija. ¿Cuál es la postfija? Escribe los símbolos separados por espacios (por ejemplo «a b +»).`,
  prefija: (e) =>
    `Convierte «${e}» a prefija. ¿Cuál es la prefija (la salida ya invertida)? Escribe los símbolos separados por espacios (por ejemplo «+ a b»).`,
  evaluar: (e) => `Evalúa la postfija «${e}». ¿Cuál es el resultado? Escribe solo el número.`,
};

/** Lo que sigue a «Salida invertida → prefija: », «Postfija: » o «Resultado: ». */
function despuesDeDosPuntos(texto: string): string {
  const k = texto.lastIndexOf(': ');
  if (k < 0) throw new Error('traza: el resultado del motor no tiene el formato esperado.');
  return texto.slice(k + 2);
}

/** Fichas de una respuesta de expresión; falla si no se puede leer (un dato del repo mal escrito). */
function fichasDelRepo(texto: string, donde: string): string {
  const f = fichasExpresion(texto);
  if (f === null || f === '')
    throw new Error(`${donde}: «${texto}» no se puede leer como respuesta.`);
  return f;
}

/** Prepara una traza de expresión en el build: corre el motor y calcula cada respuesta. */
export function prepararDefinicionExpresion(
  def: DefinicionTrazaExpresion,
  id: string,
): TrazaPreparada {
  if (
    def.codigo.tipo === 'archivo' &&
    !(def.codigo.desde >= 1 && def.codigo.hasta >= def.codigo.desde)
  ) {
    throw new Error(`traza «${id}»: el tramo de código no es válido.`);
  }
  if (def.codigo.tipo === 'trampa' && def.codigo.lineas.length === 0) {
    throw new Error(`traza «${id}»: el código no tiene líneas.`);
  }
  if (def.titulo.trim() === '') throw new Error(`traza «${id}»: no tiene título.`);
  if (def.preguntas.length === 0) throw new Error(`traza «${id}»: no tiene preguntas.`);
  const preguntas = def.preguntas.map((p, k): PreguntaPreparada => {
    const en = `traza «${id}», pregunta ${String(k + 1)}`;
    if (p.pista.trim() === '') throw new Error(`${en}: no tiene pista.`);
    const c = p.consulta;
    if (!TAREAS_TRAZA.includes(c.tarea)) throw new Error(`${en}: tarea desconocida.`);
    const r = recorrerExpresion(c.expresion, c.tarea);
    if (!r.ok) throw new Error(`${en}: la expresión no pasa el borde: ${r.error}`);
    if (!r.valor.resultado.ok) {
      throw new Error(`${en}: la expresión termina con un error: ${r.valor.resultado.texto}`);
    }
    const filas = r.valor.filas;
    let texto: string;
    let esperada: string;
    let respuesta: string;
    if (c.simbolo === undefined) {
      texto = PREGUNTA_RESULTADO[c.tarea](c.expresion);
      respuesta = despuesDeDosPuntos(r.valor.resultado.texto);
      esperada = fichasDelRepo(respuesta, en);
    } else {
      // Una fila por símbolo leído y, al final, la fila «fin».
      const simbolos = filas.filter((f) => f.simbolo !== 'fin').length;
      if (!Number.isSafeInteger(c.simbolo) || c.simbolo < 1 || c.simbolo > simbolos) {
        throw new Error(
          `${en}: la expresión tiene ${String(simbolos)} símbolos; no hay un ${String(c.simbolo)}.`,
        );
      }
      const fila = filas[c.simbolo - 1];
      if (fila === undefined) throw new Error(`${en}: no hay fila para ese símbolo.`);
      // En la prefija, «)→(» se lee como «)»: se nombra el carácter de la expresión.
      const leido = fila.simbolo.split('→')[0] ?? fila.simbolo;
      texto = `${INTRO_TRAZA[c.tarea](c.expresion)}: después de leer el símbolo ${String(c.simbolo)} («${leido}»), ¿qué hay en la pila, del fondo a la cima? Escribe los símbolos separados por espacios (por ejemplo «${c.tarea === 'evaluar' ? '6 5' : '+ * ('}»), o «vacía».`;
      respuesta = fila.pila.length === 0 ? 'vacía' : fila.pila.join(' ');
      esperada = fila.pila.length === 0 ? PILA_VACIA : fichasDelRepo(respuesta, en);
    }
    const errores: Record<string, string> = {};
    for (const e of p.errores ?? []) {
      const fichas = fichasDelRepo(e.respuesta, en);
      if (fichas === esperada) throw new Error(`${en}: un error típico es la respuesta correcta.`);
      if (Object.hasOwn(errores, fichas))
        throw new Error(`${en}: dos errores típicos dicen lo mismo.`);
      errores[fichas] = e.significa;
    }
    return { texto, esperada, respuesta, cadena: false, expresion: true, pista: p.pista, errores };
  });
  return { titulo: def.titulo, guia: def.guia, codigo: def.codigo, preguntas };
}

/**
 * El paso justo después de la `vez`-ésima ejecución de la línea (la última de esa
 * racha). Límite: dos ejecuciones seguidas de la misma línea, sin otra en medio,
 * cuentan como una sola vez.
 */
export function pasoDespuesDe(pasos: readonly Paso[], linea: number, vez = 1): Paso | undefined {
  let rachas = 0;
  for (let i = 0; i < pasos.length; i += 1) {
    const actual = pasos[i];
    if (actual?.linea !== linea) continue;
    if (pasos[i - 1]?.linea !== linea) rachas += 1;
    if (rachas === vez && pasos[i + 1]?.linea !== linea) return actual;
  }
  return undefined;
}

/** Una referencia se sigue hasta la variable original (simple u objeto). */
function sinReferencia(paso: Paso, v: Variable): VariableSimple | VariableObjeto {
  if (v.forma !== 'referencia') return v;
  if (v.de.id === '')
    throw new Error(`traza: la referencia «${v.nombre}» está colgante en ese paso.`);
  const original = paso.pila.flatMap((marco) => marco.variables).find((x) => x.id === v.de.id);
  if (original === undefined || original.forma === 'referencia') {
    throw new Error(
      `traza: no se pudo resolver la referencia «${v.nombre}» (solo se siguen hasta variables de la pila).`,
    );
  }
  return original;
}

/**
 * El valor de la variable (o de la ruta «objeto.campo») en el marco más alto que la
 * tenga. Una referencia se sigue hasta la original; un objeto entero no tiene un
 * valor que preguntar (se pregunta por uno de sus campos).
 */
export function buscarValor(paso: Paso, ruta: string): Valor | undefined {
  const punto = ruta.indexOf('.');
  const nombre = punto < 0 ? ruta : ruta.slice(0, punto);
  const campo = punto < 0 ? undefined : ruta.slice(punto + 1);
  for (let m = paso.pila.length - 1; m >= 0; m -= 1) {
    const v = paso.pila[m]?.variables.find((x) => x.nombre === nombre);
    if (v === undefined) continue;
    const original = sinReferencia(paso, v);
    if (campo === undefined) {
      if (original.forma === 'objeto')
        throw new Error(`traza: «${nombre}» es un objeto, no tiene un valor.`);
      return original.valor;
    }
    if (original.forma !== 'objeto')
      throw new Error(`traza: «${nombre}» no es un objeto (no tiene campos).`);
    const c = original.campos.find((x) => x.nombre === campo);
    if (c === undefined) throw new Error(`traza: «${nombre}» no tiene el campo «${campo}».`);
    if (esCampoArreglo(c))
      throw new Error(`traza: «${nombre}.${campo}» es un arreglo: se pregunta por una celda.`);
    return c.valor;
  }
  return undefined;
}

/** Los valores del arreglo del heap al que apunta un puntero, en fichas y en palabras. */
export function valoresDelBloque(paso: Paso, valor: Valor): { fichas: string; palabras: string } {
  if (valor.tipo !== 'puntero') throw new Error('traza: la consulta de arreglo pide un puntero.');
  if (valor.dir === null) return { fichas: 'NULL', palabras: 'NULL' };
  const dir = valor.dir;
  const bloque = valor.local === undefined ? paso.heap.find((b) => b.dir === dir) : undefined;
  if (bloque?.arreglo !== true) {
    throw new Error('traza: el puntero no apunta al inicio de un arreglo del heap.');
  }
  const datos = bloque.campos.map((c) => {
    if (c.valor.tipo !== 'entero' || c.valor.sinIniciar === true) {
      throw new Error('traza: el arreglo tiene casillas sin un entero conocido.');
    }
    return textoDeValor(c.valor);
  });
  const lista = datos.join(' ');
  if (bloque.liberado) {
    return {
      fichas: 'COLGANTE',
      palabras: `colgante (apunta al bloque liberado que tenía ${lista})`,
    };
  }
  const cuantos = datos.length === 1 ? '1 int' : `${String(datos.length)} int`;
  return { fichas: lista, palabras: `${lista} (un bloque de ${cuantos})` };
}

/** A qué apunta un puntero, en fichas y en palabras. */
export function destino(paso: Paso, valor: Valor): { fichas: string; palabras: string } {
  if (valor.tipo === 'entero') {
    if (valor.sinIniciar === true) {
      throw new Error('traza: la variable todavía no tiene un valor conocido.');
    }
    const texto = textoDeValor(valor);
    return { fichas: texto, palabras: texto };
  }
  if (valor.dir === null) return { fichas: 'NULL', palabras: 'NULL' };
  const bloque = paso.heap.find((b) => b.dir === valor.dir);
  const dato = bloque?.campos.find((c) => c.nombre === 'dato')?.valor;
  if (bloque === undefined || dato?.tipo !== 'entero') {
    throw new Error('traza: el puntero no apunta a un nodo con dato entero.');
  }
  if (bloque.liberado) {
    return {
      fichas: 'COLGANTE',
      palabras: `colgante (apunta al nodo liberado que tenía el dato ${String(dato.n)})`,
    };
  }
  return { fichas: String(dato.n), palabras: `al nodo con dato ${String(dato.n)}` };
}

/** Datos de la cadena desde un puntero (con tope: nunca se cuelga ante un ciclo). */
function cadenaDesde(paso: Paso, valor: Valor): number[] {
  const datos: number[] = [];
  let actual = valor;
  for (let i = 0; i < 32; i += 1) {
    if (actual.tipo !== 'puntero' || actual.dir === null) return datos;
    const dir = actual.dir;
    const bloque = paso.heap.find((b) => b.dir === dir);
    const dato = bloque?.campos.find((c) => c.nombre === 'dato')?.valor;
    const sig = bloque?.campos.find((c) => c.nombre === 'sig')?.valor;
    if (bloque === undefined || bloque.liberado || dato?.tipo !== 'entero' || sig === undefined) {
      throw new Error('traza: la cadena pasa por un nodo liberado o sin dato y sig.');
    }
    datos.push(dato.n);
    actual = sig;
  }
  throw new Error('traza: la cadena no termina en NULL (¿un ciclo?).');
}

export interface TrazaPreparada {
  readonly titulo: string;
  readonly guia: GuiaPapel;
  /** El código de la variante (sus números de línea son los de las preguntas). */
  readonly codigo: CodigoVariante;
  readonly preguntas: readonly PreguntaPreparada[];
}

/** Prepara una traza en el build: corre el escenario y calcula cada respuesta. */
export function prepararTraza(id: IdTraza): TrazaPreparada {
  return prepararCualquiera(TRAZAS[id], id);
}

/** Lo mismo con una definición de cualquier tipo (la usan también las trazas de los simulacros). */
export function prepararCualquiera(def: DefinicionCualquiera, id: string): TrazaPreparada {
  if ('grafo' in def) return prepararDefinicionGrafo(def, id);
  if ('arbol' in def) return prepararDefinicionArbol(def, id);
  if ('busqueda' in def) return prepararDefinicionBusqueda(def, id);
  if ('hash' in def) return prepararDefinicionHash(def, id);
  if ('mezcla' in def) return prepararDefinicionMezcla(def, id);
  if ('algoritmo' in def) return prepararDefinicionOrdenacion(def, id);
  return 'escenario' in def ? prepararDefinicion(def, id) : prepararDefinicionExpresion(def, id);
}

/** Igual que prepararTraza, para una definición cualquiera (los tests la usan con definiciones rotas). */
export function prepararDefinicion(def: DefinicionTraza, id: string): TrazaPreparada {
  const escenario = ESCENARIOS_MEMORIA[def.escenario];
  const variantes: readonly Variante[] = escenario.variantes;
  const variante =
    def.variante === undefined ? variantes[0] : variantes.find((v) => v.id === def.variante);
  if (variante === undefined) throw new Error(`traza «${id}»: variante desconocida.`);
  const armado = variante.construir(def.datos ?? variante.datos?.porDefecto ?? []);
  const { infinito } = armado;
  const pasos = generarPasos(armado);
  const preguntas: PreguntaPreparada[] = def.preguntas.map((p, k) => {
    const en = `traza «${id}», pregunta ${String(k + 1)}`;
    // La línea debe estar en el tramo de código que muestra la traza.
    const desde = variante.codigo.tipo === 'archivo' ? variante.codigo.desde : 1;
    const hasta =
      variante.codigo.tipo === 'archivo' ? variante.codigo.hasta : variante.codigo.lineas.length;
    if (p.despuesDeLinea < desde || p.despuesDeLinea > hasta) {
      throw new Error(
        `${en}: la línea ${String(p.despuesDeLinea)} no está en el código que se muestra.`,
      );
    }
    const paso = pasoDespuesDe(pasos, p.despuesDeLinea, p.vez);
    if (paso === undefined) {
      throw new Error(`${en}: la línea ${String(p.despuesDeLinea)} no se ejecuta esa vez.`);
    }
    const c = p.consulta;
    const nombre = c.tipo === 'valor' ? c.variable : c.tipo === 'cadena' ? c.desde : c.puntero;
    const vez = p.vez !== undefined && p.vez > 1 ? ` (la vez ${String(p.vez)})` : '';
    const momento = `Después de la línea ${String(p.despuesDeLinea)}${vez}`;
    let texto: string;
    let esperada: string;
    let respuesta: string;
    // Todo el cálculo de la respuesta: cualquier fallo sale con la traza, la pregunta y el nombre.
    try {
      const valor = buscarValor(paso, nombre);
      if (valor === undefined) throw new Error(`«${nombre}» no existe en ese paso.`);
      if (c.tipo === 'cadena') {
        const datos = cadenaDesde(paso, valor);
        texto = `${momento}: ¿qué datos se recorren desde ${nombre} siguiendo sig? Escríbelos en orden (por ejemplo «1 2 3»).`;
        esperada = datos.length === 0 ? 'NULL' : datos.map(String).join(' ');
        respuesta = [...datos.map(String), 'NULL'].join(' → ');
      } else if (c.tipo === 'arreglo') {
        const d = valoresDelBloque(paso, valor);
        texto = `${momento}: ¿qué valores guarda, en orden, el bloque al que apunta ${nombre}? Escríbelos separados por espacios (por ejemplo «1 2 3»), o NULL o «colgante».`;
        esperada = d.fichas;
        respuesta = d.palabras;
      } else {
        const d = destino(paso, valor);
        texto =
          valor.tipo === 'entero'
            ? `${momento}: ¿cuánto vale ${nombre}?`
            : `${momento}: ¿a qué apunta ${nombre}? Escribe el dato de ese nodo, NULL o «colgante».`;
        esperada = d.fichas;
        respuesta = d.palabras;
      }
    } catch (e) {
      const motivo = (e instanceof Error ? e.message : String(e)).replace(/^traza: /, '');
      throw new Error(`${en} («${nombre}»): ${motivo}`, { cause: e });
    }
    // Con infinito en el escenario se avisa cómo se escribe, haya o no uno en la respuesta.
    if (infinito !== undefined) texto += ' El infinito se escribe INF.';
    const cadena = p.consulta.tipo === 'cadena';
    const errores: Record<string, string> = {};
    let conNumero: string | undefined;
    if (infinito !== undefined && esperada.split(' ').includes('INF')) {
      conNumero = esperada
        .split(' ')
        .map((f) => (f === 'INF' ? String(infinito) : f))
        .join(' ');
      errores[conNumero] =
        `Los valores están bien: INF es la constante del programa que vale ${String(infinito)}. Aquí se escribe INF, para distinguir «todavía no se sabe» de una cantidad.`;
    }
    for (const e of p.errores ?? []) {
      const fichas = cadena ? sinNullFinal(fichasTraza(e.respuesta)) : fichasTraza(e.respuesta);
      if (fichas === esperada) throw new Error(`${en}: un error típico es la respuesta correcta.`);
      if (fichas === conNumero)
        throw new Error(`${en}: ese error típico ya se genera solo (el infinito con su número).`);
      if (Object.hasOwn(errores, fichas))
        throw new Error(`${en}: dos errores típicos dicen lo mismo.`);
      errores[fichas] = e.significa;
    }
    return {
      texto,
      esperada,
      respuesta,
      cadena,
      expresion: false,
      pista: p.pista,
      errores,
      linea: p.despuesDeLinea,
    };
  });
  return { titulo: def.titulo, guia: def.guia, codigo: variante.codigo, preguntas };
}

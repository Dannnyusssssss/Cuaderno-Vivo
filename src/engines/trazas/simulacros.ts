// Trazas de los simulacros de parcial: un registro cerrado aparte del de las unidades
// (una unidad no puede citar una traza de examen). Cada una lleva una sola pregunta y
// datos que no salen en ninguna unidad. La respuesta la calcula el motor en el build,
// como en las demás; aquí solo se escriben los datos, la pista y los errores típicos.

import {
  prepararCualquiera,
  type DefinicionCualquiera,
  type PreguntaPreparada,
  type TrazaPreparada,
} from './index.ts';

/** Una definición sin la guía para el papel: en un examen nadie te la da. */
type SinGuia<T> = T extends unknown ? Omit<T, 'guia'> : never;

export interface TrazaSimulacro {
  readonly unidad: string;
  /** De qué datos parte el programa: lo que hay que dibujar en la hoja. */
  readonly contexto: string;
  readonly definicion: SinGuia<DefinicionCualquiera>;
}

export const TRAZAS_SIMULACRO = {
  // -------------------------------------------------------------------------
  // 1.er parcial
  'simulacro-potencia': {
    unidad: '1.2',
    contexto: 'main llama a potencia(3, 5). Cada llamada tiene su propio marco, con su exponente.',
    definicion: {
      titulo: 'La pila de potencia(3, 5)',
      escenario: 'pila-recursion',
      variante: 'potencia',
      datos: [3, 5],
      preguntas: [
        {
          despuesDeLinea: 14,
          vez: 4,
          consulta: { tipo: 'valor', variable: 'exponente' },
          pista:
            'La línea 14 corre una vez por llamada: con exponente 5, 4, 3 y, la vez 4, con 2. Ese es el valor en el marco de arriba; los de abajo conservan el suyo.',
          errores: [
            {
              respuesta: '1',
              significa:
                'Restaste una vez de más: la vez 1 es la llamada original, con 5 sin restar nada. La vez 4 lleva tres restas.',
            },
            {
              respuesta: '5',
              significa:
                'Ese es el exponente del primer marco, que sigue abajo en la pila. Se pregunta por la llamada que está corriendo, la de arriba.',
            },
            {
              respuesta: '4',
              significa:
                'Ese es el número de la vez, o el exponente de la vez 2. El exponente empieza en 5 y baja de a uno en cada llamada.',
            },
          ],
        },
      ],
    },
  },
  'simulacro-eliminar-lista': {
    unidad: '1.3',
    contexto: 'La lista simple tiene 6 → 2 → 9 → NULL y main llama a eliminar(2).',
    definicion: {
      titulo: 'eliminar(2) en una lista simple',
      escenario: 'lista-simple',
      variante: 'eliminar',
      datos: [6, 2, 9, 2],
      preguntas: [
        {
          despuesDeLinea: 129,
          consulta: { tipo: 'cadena', desde: 'aux' },
          pista:
            'La línea 129 cambia el sig del 6, no el del 2: el 6 ya apunta al 9, pero aux sigue en el nodo del 2 y su sig todavía lleva al 9. El nodo desaparece recién con el delete.',
          errores: [
            {
              respuesta: '6 9',
              significa:
                'Eso es lo que se recorre desde primero: la lista ya puenteada. Se pregunta desde aux, que está en el nodo del 2.',
            },
            {
              respuesta: '2',
              significa:
                'Puentear no toca el nodo que sale: nadie cambió su sig, así que desde él todavía se llega al 9.',
            },
            {
              respuesta: 'colgante',
              significa:
                'El delete aux viene después. En la línea 129 el nodo del 2 sigue vivo en el heap.',
            },
          ],
        },
      ],
    },
  },
  'simulacro-evaluar-postfija': {
    unidad: '1.4',
    contexto: 'Se evalúa una postfija de números con una pila, de izquierda a derecha.',
    definicion: {
      titulo: 'La pila al evaluar una postfija',
      codigo: {
        tipo: 'archivo',
        ejercicio: 'estructura-de-datos/1-4-pilas/expresiones',
        archivo: 'Expresion.cpp',
        desde: 302,
        hasta: 366,
      },
      preguntas: [
        {
          consulta: {
            tipo: 'expresion',
            tarea: 'evaluar',
            expresion: '9 2 3 * - 8 4 / +',
            simbolo: 7,
          },
          pista:
            'El * saca 3 y 2 y apila 6; el - saca 6 y después 9, y apila 9 - 6 = 3. El 8 y el 4 se apilan encima: 3 8 4.',
          errores: [
            {
              respuesta: '-3 8 4',
              significa:
                'Restaste al revés: el primero que sale es b, el de la derecha. Es a - b = 9 - 6, no 6 - 9.',
            },
            {
              respuesta: '4 8 3',
              significa:
                'Esa es la pila de la cima al fondo. Se pide del fondo a la cima: el 3 entró primero.',
            },
            {
              respuesta: '9 2 3 8 4',
              significa: 'Solo apilaste los números. Cada operador saca dos y apila su resultado.',
            },
          ],
        },
      ],
    },
  },
  'simulacro-bicola': {
    unidad: '1.5',
    contexto: 'La bicola tiene 7 4 9, del frente al fin, y main llama a eliminarFin(x).',
    definicion: {
      titulo: 'eliminarFin(x) en una bicola',
      escenario: 'bicola',
      variante: 'eliminar-fin',
      datos: [7, 4, 9],
      preguntas: [
        {
          despuesDeLinea: 73,
          consulta: { tipo: 'cadena', desde: 'cola.frente' },
          pista:
            'La línea 73 solo mueve fin al nodo del 4. Su sig todavía apunta al 9, así que desde frente se recorren los tres. El enlace se corta después, con fin->setSig(NULL).',
          errores: [
            {
              respuesta: '7 4',
              significa:
                'Así queda al terminar el método. En la línea 73 nadie cortó todavía el sig del 4: mover fin no cambia los enlaces.',
            },
            {
              respuesta: '4 9',
              significa: 'Sale el del fin, no el del frente: frente sigue en el nodo del 7.',
            },
          ],
        },
      ],
    },
  },
  // -------------------------------------------------------------------------
  // 2.º parcial
  'simulacro-shellsort': {
    unidad: '2.1',
    contexto: 'shellsort recibe 9 4 7 1 8 2 6 3: son 8 números, así que el primer salto es 4.',
    definicion: {
      titulo: 'La primera pasada de shellsort',
      algoritmo: 'shellsort',
      entrada: [9, 4, 7, 1, 8, 2, 6, 3],
      preguntas: [
        {
          despuesDeLinea: 47,
          vez: 2,
          consulta: { tipo: 'arreglo' },
          pista:
            'La vez 2 de la línea 47 es el comienzo del salto 2: el salto 4 ya comparó 9 con 8, 4 con 2, 7 con 6 y 1 con 3. Solo la última pareja estaba en orden.',
          errores: [
            {
              respuesta: '1 2 3 4 6 7 8 9',
              significa:
                'Ese es el arreglo al final, después del salto 1. Aquí solo terminó el salto 4: cada número se comparó con el que está 4 lugares antes.',
            },
            {
              respuesta: '4 9 1 7 2 8 3 6',
              significa:
                'Comparaste vecinos. Con salto 4, cada número se compara con el que está 4 lugares antes.',
            },
            {
              respuesta: '8 2 6 3 9 4 7 1',
              significa:
                'Cambiaste todas las parejas. El 1 y el 3 ya estaban en orden: el while no entra y no se mueven.',
            },
          ],
        },
      ],
    },
  },
  'simulacro-mezcla-natural': {
    unidad: '2.2',
    contexto: 'F.txt tiene 14 30 9 25 41 6 17 11 y se llama a la mezcla natural.',
    definicion: {
      titulo: 'La primera pasada de la mezcla natural',
      mezcla: 'natural',
      entrada: [14, 30, 9, 25, 41, 6, 17, 11],
      preguntas: [
        {
          despuesDeLinea: 102,
          consulta: { tipo: 'cinta', cinta: 'F' },
          pista:
            'Los tramos son 14 30 | 9 25 41 | 6 17 | 11. A F1 van 14 30 y 6 17; a F2, 9 25 41 y 11. El primer par da 9 14 25 30 41 y el segundo, 6 11 17.',
          errores: [
            {
              respuesta: '14 30 9 25 6 41 11 17',
              significa:
                'Mezclaste de a un número, como la directa con t = 1. La natural mezcla tramos enteros: cada uno termina donde un número baja.',
            },
            {
              respuesta: '6 9 11 14 17 25 30 41',
              significa:
                'Ese es F ordenado, después de la segunda pasada. La primera deja dos tramos: 9 14 25 30 41 y 6 11 17.',
            },
            {
              respuesta: '14 30 6 17 9 25 41 11',
              significa:
                'Pusiste F1 y después F2, sin mezclar. Cada tramo de F1 se mezcla con el tramo de F2 que le toca.',
            },
          ],
        },
      ],
    },
  },
  'simulacro-avl': {
    unidad: '2.4',
    contexto: 'En un AVL vacío se insertan 30, 10, 50, 40, 60 y 35, en ese orden.',
    definicion: {
      titulo: 'Una inserción que desequilibra la raíz',
      arbol: 'avl',
      claves: [30, 10, 50, 40, 60, 35],
      desde: 'NodoAVL* AVL::balancear(',
      hasta: 'NodoAVL* AVL::insertar(',
      preguntas: [
        {
          despuesDeLinea: 58,
          consulta: { tipo: 'preorden' },
          pista:
            'Al insertar el 35, el 30 queda con fe = -2 y el 50 con fe = +1: es un codo. La línea 57 rota el 50 a la derecha y la 58 rota el 30 a la izquierda: el 40 sube a la raíz y el 35 pasa a ser el hijo derecho del 30.',
          errores: [
            {
              respuesta: '50 30 10 40 35 60',
              significa:
                'Hiciste una sola rotación a la izquierda sobre el 30. En un codo no alcanza, solo cambia el desequilibrio de lado: el 50 queda de raíz con fe = +2.',
            },
            {
              respuesta: '30 10 50 40 35 60',
              significa:
                'Ese es el árbol antes de rotar, con el 30 en fe = -2. Se pregunta después de la línea 58.',
            },
            {
              respuesta: '30 10 40 35 50 60',
              significa:
                'Ese es el árbol tras la primera rotación, la del 50 (línea 57). Falta la segunda, sobre el 30.',
            },
          ],
        },
      ],
    },
  },
  'simulacro-dijkstra': {
    unidad: '2.5',
    contexto:
      'Un grafo sin flechas con las aristas A–B 7, A–C 2, B–C 3, B–D 1, C–D 8 y D–E 4. Dijkstra empieza en A.',
    definicion: {
      titulo: 'Una distancia que mejora en Dijkstra',
      grafo: 'dijkstra',
      entrada: {
        dirigido: false,
        ponderado: true,
        vertices: ['A', 'B', 'C', 'D', 'E'],
        aristas: [
          { desde: 'A', hacia: 'B', peso: 7 },
          { desde: 'A', hacia: 'C', peso: 2 },
          { desde: 'B', hacia: 'C', peso: 3 },
          { desde: 'B', hacia: 'D', peso: 1 },
          { desde: 'C', hacia: 'D', peso: 8 },
          { desde: 'D', hacia: 'E', peso: 4 },
        ],
      },
      origen: 'A',
      desde: 'void GrafoMatriz::dijkstra(int s) const {',
      hasta: 'void GrafoMatriz::dijkstra(int s) const {',
      preguntas: [
        {
          despuesDeLinea: 192,
          vez: 3,
          consulta: { tipo: 'distancia', vertice: 'D' },
          pista:
            'Se eligen A (0), C (2) y B (2 + 3 = 5). Con C, D valía 2 + 8 = 10; al relajar desde B baja a 5 + 1 = 6, y pi[D] pasa a ser B.',
          errores: [
            {
              respuesta: '10',
              significa:
                'Ese es el valor de la vez 2, llegando por C. En la vez 3 se elige B, y por B cuesta menos: 5 + 1.',
            },
            {
              respuesta: '8',
              significa:
                'Sumaste la arista A–B de 7 más 1. B ya no cuesta 7: por C cuesta 2 + 3 = 5.',
            },
            {
              respuesta: '1',
              significa:
                'Ese es solo el peso de B–D. La distancia es desde el origen: suma también lo que cuesta llegar a B.',
            },
          ],
        },
      ],
    },
  },
  // -------------------------------------------------------------------------
  // 3.er parcial
  'simulacro-tabla-cambio': {
    unidad: '3.1',
    contexto:
      'main llama a dinamica con las monedas 1, 3 y 4, en ese orden, y el monto 8. La línea 75 corre solo cuando el if de la 74 da sí: la vez 10 es su décima asignación en toda la llamada, contando desde j = 1. Las de la línea 69, que ponen INF, no se cuentan.',
    definicion: {
      titulo: 'La tabla dp, a medio llenar',
      escenario: 'cambio-pd',
      datos: [8],
      preguntas: [
        {
          despuesDeLinea: 75,
          vez: 10,
          consulta: { tipo: 'arreglo', puntero: 'dp' },
          pista:
            'Los nueve primeros cambios resuelven dp[1] a dp[6]; dp[3], dp[4] y dp[6] cambian dos veces. El décimo es el primer candidato de dp[7], con la moneda de 1: dp[6] + 1 = 3. La moneda de 3 lo baja a 2 después, y dp[8] sigue en INF.',
          errores: [
            {
              respuesta: '0 1 2 1 1 2 2 INF INF',
              significa:
                'Ese es el noveno cambio, el que deja dp[6] en 2. Falta uno: el primer candidato de dp[7].',
            },
            {
              respuesta: '0 1 2 1 1 2 2 2 INF',
              significa:
                'Ese es el undécimo cambio. Antes, con la moneda de 1, dp[7] pasa por dp[6] + 1 = 3; la de 3 lo mejora después.',
            },
            {
              respuesta: '0 1 2 1 1 2 2 2 2',
              significa:
                'Esa es la tabla terminada. En el décimo cambio dp[7] tiene solo su primer candidato y dp[8] todavía no se tocó.',
            },
            {
              respuesta: '0 1 2 1 1 2 2 3 0',
              significa:
                'La celda sin calcular no vale 0: el primer for la llenó con INF. Un 0 diría que 8 se paga sin monedas.',
            },
          ],
        },
      ],
    },
  },
  'simulacro-quicksort': {
    unidad: '3.1',
    contexto:
      'Es el quicksort de la 2.1.3, con el pivote al medio. main lo llama con 7 2 9 4 8 1 6, izq = 0 y der = 6. La vez 2 de la línea 41 es la segunda vez que el do-while mira su condición, todavía en esa primera llamada: antes de las dos llamadas recursivas.',
    definicion: {
      titulo: 'Dividir: la primera partición de quicksort',
      algoritmo: 'quicksort',
      entrada: [7, 2, 9, 4, 8, 1, 6],
      preguntas: [
        {
          despuesDeLinea: 41,
          vez: 2,
          consulta: { tipo: 'arreglo' },
          pista:
            'El pivote es el 4, el de la posición 3. Primero se intercambian el 7 y el 1; después, el 9 y el 4. Entonces i = 3 y j = 2: la condición da no y termina la partición. A la izquierda quedan 1 2 4, los que no pasan del pivote, y después no hay nada que combinar.',
          errores: [
            {
              respuesta: '1 2 9 4 8 7 6',
              significa:
                'Ese es el arreglo tras el primer intercambio, la vez 1. Con i = 1 y j = 4 la condición da sí, y todavía falta cambiar el 9 con el 4.',
            },
            {
              respuesta: '1 2 4 6 7 8 9',
              significa:
                'Ese es el arreglo ordenado, al final de todas las llamadas. Se pregunta por el final de la primera partición: la parte derecha todavía está desordenada.',
            },
            {
              respuesta: '6 2 1 4 8 9 7',
              significa:
                'Usaste de pivote el 7, el primero. Este quicksort toma el del medio: la posición (0 + 6) / 2 = 3, donde está el 4.',
            },
          ],
        },
      ],
    },
  },
  'simulacro-cuadratica': {
    unidad: '3.2',
    contexto:
      'main llama a cuadratica(5). La vez 12 de la línea 15 es la duodécima que corre ops++ desde que empezó la llamada: la cuenta no vuelve a empezar cuando cambia i. Se pregunta por el momento en que ese ops++ acaba de correr, antes de cualquier otro paso.',
    definicion: {
      titulo: 'Dónde va el for de dentro',
      escenario: 'contar-ciclos',
      variante: 'cuadratica',
      datos: [5],
      preguntas: [
        {
          despuesDeLinea: 15,
          vez: 12,
          consulta: { tipo: 'valor', variable: 'j' },
          pista:
            'Cada vuelta de i da 5 de j: con i = 0 y con i = 1 van 10. La 11 es i = 2 con j = 0, y la 12, i = 2 con j = 1.',
          errores: [
            {
              respuesta: '2',
              significa:
                'Ese es i, o contaste j desde 1. Las dos variables empiezan en 0: la segunda vuelta de j es j = 1.',
            },
            {
              respuesta: '0',
              significa: 'Ese es el j de la vuelta 11, la primera con i = 2. Falta una.',
            },
            {
              respuesta: '12',
              significa: 'Ese es ops, que cuenta todas las vueltas. j vuelve a 0 con cada i.',
            },
          ],
        },
      ],
    },
  },
  'simulacro-mitades': {
    unidad: '3.2',
    contexto:
      'main llama a mitades(50). La vez 5 de la línea 24 es la quinta que corre ops++; la primera es con k = 50. Se pregunta por el momento en que ese ops++ acaba de correr, antes de cualquier otro paso.',
    definicion: {
      titulo: 'Partir 50 a la mitad',
      escenario: 'contar-ciclos',
      variante: 'mitades',
      datos: [50],
      preguntas: [
        {
          despuesDeLinea: 24,
          vez: 5,
          consulta: { tipo: 'valor', variable: 'k' },
          pista:
            'k vale 50, 25, 12, 6 y 3 en las cinco vueltas: 25 / 2 da 12, sin decimales. Después k pasa a 1 y el for termina: son ⌊log₂ 50⌋ = 5 vueltas.',
          errores: [
            {
              respuesta: '1',
              significa:
                'Ese es k después de la quinta vuelta. En la línea 24 todavía no se partió: ops++ corre antes que k = k / 2.',
            },
            {
              respuesta: '6',
              significa:
                'Ese es el k de la cuarta vuelta. La primera corre con k = 50, sin partir.',
            },
            {
              respuesta: '3.125',
              significa:
                'k es un int: cada división descarta el resto. 25 / 2 da 12, no 12.5, y así hasta 3.',
            },
          ],
        },
      ],
    },
  },
} as const satisfies Record<string, TrazaSimulacro>;

export type IdTrazaSimulacro = keyof typeof TRAZAS_SIMULACRO;

export function esIdTrazaSimulacro(id: unknown): id is IdTrazaSimulacro {
  return typeof id === 'string' && Object.hasOwn(TRAZAS_SIMULACRO, id);
}

export interface TrazaSimulacroPreparada {
  readonly unidad: string;
  readonly titulo: string;
  readonly contexto: string;
  readonly codigo: TrazaPreparada['codigo'];
  readonly pregunta: PreguntaPreparada;
}

const SIN_GUIA = { anotar: [], marcar: [], comprobaciones: ['', ''] } as const;

/** Prepara una traza del registro: corre el motor y exige que lleve una sola pregunta. */
export function prepararTrazaSimulacro(id: IdTrazaSimulacro): TrazaSimulacroPreparada {
  const t: TrazaSimulacro = TRAZAS_SIMULACRO[id];
  const { titulo, codigo, preguntas } = prepararCualquiera({ ...t.definicion, guia: SIN_GUIA }, id);
  const [pregunta] = preguntas;
  if (pregunta === undefined || preguntas.length !== 1) {
    throw new Error(`traza «${id}»: en un simulacro lleva exactamente una pregunta.`);
  }
  return { unidad: t.unidad, titulo, contexto: t.contexto, codigo, pregunta };
}

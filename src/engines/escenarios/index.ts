// Registro cerrado de escenarios del simulador de memoria. El componente los
// pide por id (lista blanca) y la isla los regenera con «tus datos». Cada
// escenario tiene variantes: el programa correcto y sus trampas («¿Y si me equivoco?»).

import type { Escenario } from '../memoria.ts';
import {
  DINAMICA,
  LINEAS_DINAMICA,
  LINEAS_VORAZ,
  VORAZ,
  codigoCambio,
  datosCambio,
  escenarioDinamica,
  escenarioVoraz,
  type FormaVoraz,
} from './cambio.ts';
import {
  CODIGO_SECUENCIA,
  LINEAS_CONTEO,
  codigoConteo,
  datosConteo,
  escenarioConteo,
  escenarioSecuencia,
  type FormaConteo,
} from './conteo.ts';
import {
  CODIGO_DOBLE_DELETE,
  CODIGO_NODO_CADENA,
  CODIGO_SIN_DELETE,
  DATOS_NODO_CADENA,
  escenarioDobleDelete,
  escenarioNodoCadena,
  escenarioSinDelete,
} from './nodo-cadena.ts';
import {
  CODIGO_ARITMETICA,
  CODIGO_MEMORIA_BASICA,
  DATOS_MEMORIA_BASICA,
  escenarioAritmetica,
  escenarioMemoriaBasica,
} from './memoria-basica.ts';
import {
  DATOS_INTERCAMBIO,
  EJERCICIO_INTERCAMBIO,
  FORMAS_INTERCAMBIO,
  escenarioIntercambio,
  type FormaIntercambio,
} from './intercambio.ts';
import {
  CODIGO_ARREGLO_COPIA,
  CODIGO_COPIA_SUPERFICIAL,
  DATOS_ARREGLO_COPIA,
  escenarioArregloCopia,
  escenarioCopiaSuperficial,
} from './arreglo-copia.ts';
import {
  PAUSAS_ARREGLO_COPIA,
  PAUSAS_FACTORIAL,
  PAUSAS_MEMORIA_BASICA,
  PAUSAS_NODO_CADENA,
  PAUSAS_VECTOR_CRECE,
} from './pausas.ts';
import {
  CODIGO_CRECER_SIN_DELETE,
  CODIGO_FRACCION,
  CODIGO_VECTOR,
  DATOS_FRACCION,
  DATOS_VECTOR,
  escenarioCrecerSinDelete,
  escenarioFraccion,
  escenarioVector,
} from './tda.ts';
import {
  CODIGO_FACTORIAL,
  CODIGO_POTENCIA,
  CODIGO_SIN_CASO_BASE,
  DATOS_FACTORIAL,
  DATOS_POTENCIA,
  LINEAS_FACTORIAL,
  LINEAS_POTENCIA,
  escenarioFactorial,
  escenarioPotencia,
  escenarioSinCasoBase,
} from './recursion.ts';
import {
  CODIGO_ELIMINAR_DOBLE,
  CODIGO_ELIMINAR_INICIO_CIRCULAR,
  CODIGO_ELIMINAR_SIMPLE,
  CODIGO_INSERTAR_FINAL_CIRCULAR,
  CODIGO_INSERTAR_FINAL_DOBLE,
  CODIGO_INSERTAR_INICIO,
  CODIGO_INSERTAR_POSICION,
  CODIGO_ORDEN_EQUIVOCADO,
  CODIGO_RECORRER_CON_NULL,
  CODIGO_SIN_ANT,
  DATOS_LISTA_ELIMINAR,
  DATOS_LISTA_INSERTAR,
  DATOS_LISTA_POSICION,
  DATOS_LISTA_TRES,
  DATOS_LISTA_UNO,
  PAUSAS_INSERTAR_POSICION,
  escenarioEliminarDoble,
  escenarioEliminarInicioCircular,
  escenarioEliminarSimple,
  escenarioEliminarUnicoCircular,
  escenarioInsertarFinalCircular,
  escenarioInsertarFinalDoble,
  escenarioInsertarInicio,
  escenarioInsertarPosicion,
  escenarioOrdenEquivocado,
  escenarioRecorrerConNull,
  escenarioSinAnt,
} from './listas.ts';
import {
  CODIGO_APILAR_DINAMICA,
  CODIGO_APILAR_ESTATICA,
  CODIGO_DESAPILAR_DINAMICA,
  CODIGO_DESAPILAR_ESTATICA,
  CODIGO_FACTORIAL_CON_PILA,
  CODIGO_FACTORIAL_RECURSIVO,
  CODIGO_SIN_ESTA_LLENA,
  CODIGO_TOPE_ANTES_QUE_AUX,
  DATOS_FACTORIAL_PILA,
  DATOS_PILA_APILAR,
  DATOS_PILA_DESAPILAR,
  PAUSAS_DESAPILAR_DINAMICA,
  PAUSAS_DESAPILAR_ESTATICA,
  PAUSAS_FACTORIAL_CON_PILA,
  escenarioApilarDinamica,
  escenarioApilarEstatica,
  escenarioDesapilarDinamica,
  escenarioDesapilarEstatica,
  escenarioFactorialConPila,
  escenarioFactorialRecursivo,
  escenarioSinEstaLlena,
  escenarioTopeAntesQueAux,
} from './pilas.ts';
import {
  CODIGO_BICOLA_ELIMINAR_FIN,
  CODIGO_BICOLA_INSERTAR_FRENTE,
  CODIGO_CIRCULAR_ENCOLAR,
  CODIGO_DINAMICA_DESENCOLAR,
  CODIGO_DINAMICA_ENCOLAR,
  CODIGO_LINEAL_DESENCOLAR,
  CODIGO_PRIORIDAD_DESENCOLAR,
  CODIGO_PRIORIDAD_ENCOLAR,
  CODIGO_SIN_CORTAR_SIG,
  CODIGO_SIN_FIN_NULL,
  CODIGO_SIN_MODULO,
  CODIGO_SIN_MOVER_FRENTE,
  DATOS_CIRCULAR_ENCOLAR,
  DATOS_LINEAL_DESENCOLAR,
  DATOS_NODO_UNICO,
  DATOS_NODOS_INSERTAR,
  DATOS_NODOS_SACAR,
  DATOS_PRIORIDAD_ENCOLAR,
  DATOS_TURNOS,
  PAUSAS_BICOLA_ELIMINAR_FIN,
  PAUSAS_CIRCULAR_ENCOLAR,
  PAUSAS_DINAMICA_DESENCOLAR,
  PAUSAS_LINEAL_DESENCOLAR,
  PAUSAS_PRIORIDAD_ENCOLAR,
  PAUSAS_TURNOS,
  escenarioBicolaEliminarFin,
  escenarioBicolaInsertarFrente,
  escenarioCircularEncolar,
  escenarioDinamicaDesencolar,
  escenarioDinamicaDesencolarUltimo,
  escenarioDinamicaEncolar,
  escenarioLinealDesencolar,
  escenarioPrioridadEncolar,
  escenarioSinCortarSig,
  escenarioSinFinNull,
  escenarioSinModulo,
  escenarioSinMoverFrente,
  escenarioTurnos,
} from './colas.ts';

/**
 * Tramo de relleno de un código de archivo (lectura y validación de datos con
 * leerEntero): en la vista enfocada colapsa en una línea con este resumen. Lo
 * valida `validarRelleno` (src/lib/relleno.ts) en el build y en los tests.
 */
export interface TramoRelleno {
  readonly desde: number;
  readonly hasta: number;
  readonly resumen: string;
}

/** Una opción de una pausa de predicción, con el porqué que se muestra al elegirla. */
export interface OpcionPausa {
  readonly texto: string;
  readonly porque: string;
}

/**
 * Pausa de predicción (PRIMM, Hito 3.3 A2): antes de mostrar el primer paso de
 * `linea`, el simulador pregunta qué pasará en la memoria, con tres opciones y
 * una correcta. La valida `validarPausas` (src/lib/pausas.ts) en el build y en
 * los tests. El texto no depende de «tus datos».
 */
export interface PausaPrediccion {
  readonly linea: number;
  readonly pregunta: string;
  readonly opciones: readonly [OpcionPausa, OpcionPausa, OpcionPausa];
  readonly correcta: 0 | 1 | 2;
}

/** Código de una variante: un tramo de un archivo de cpp/ o el código propio de una trampa. */
export type CodigoVariante =
  | {
      readonly tipo: 'archivo';
      readonly ejercicio: string;
      readonly archivo: string;
      readonly desde: number;
      readonly hasta: number;
      /** Tramos de relleno (vista enfocada), en orden y sin solaparse. */
      readonly relleno?: readonly TramoRelleno[];
    }
  | { readonly tipo: 'trampa'; readonly lineas: readonly string[] };

/** Nombre y rango de un valor de «tus datos», cuando cada uno tiene el suyo. */
export interface ValorDatos {
  readonly nombre: string;
  readonly min: number;
  readonly max: number;
}

export interface DatosVariante {
  readonly cantidad: number;
  /** Rango de todos los valores (con `porValor`, el que los abarca a todos). */
  readonly min: number;
  readonly max: number;
  readonly porDefecto: readonly number[];
  /**
   * Un nombre y un rango por valor, en orden (potencia: base de -5 a 5 y
   * exponente de 0 a 8). Lo comprueba validarDatosPorValor (validation.ts).
   */
  readonly porValor?: readonly ValorDatos[];
}

export interface Variante {
  readonly id: string;
  readonly titulo: string;
  readonly codigo: CodigoVariante;
  /** Solo si la variante acepta «tus datos». */
  readonly datos?: DatosVariante;
  /** Pausas de predicción (2 o 3), en orden de línea. */
  readonly pausas?: readonly PausaPrediccion[];
  readonly construir: (datos: readonly number[]) => Escenario;
}

export interface DefinicionEscenario {
  readonly titulo: string;
  readonly variantes: readonly Variante[];
}

const TITULOS_INTERCAMBIO: Readonly<Record<FormaIntercambio, string>> = {
  valor: 'Por valor',
  referencia: 'Por referencia',
  puntero: 'Por puntero',
};

/** Una variante por función de Intercambio.cpp, cada una con su tramo del archivo. */
function varianteIntercambio(forma: FormaIntercambio): Variante {
  const f = FORMAS_INTERCAMBIO[forma];
  return {
    id: forma,
    titulo: TITULOS_INTERCAMBIO[forma],
    codigo: {
      tipo: 'archivo',
      ejercicio: EJERCICIO_INTERCAMBIO,
      archivo: 'Intercambio.cpp',
      desde: f.desde,
      hasta: f.hasta,
    },
    datos: DATOS_INTERCAMBIO,
    construir: (datos) => escenarioIntercambio(forma, datos),
  };
}

/** Una variante por función de Conteo.cpp (3.2), cada una con su tramo y su n. */
function varianteConteo(forma: FormaConteo): Variante {
  return {
    id: forma,
    titulo: `${forma}(n)`,
    codigo: codigoConteo(forma),
    datos: datosConteo(forma),
    construir: ([n]) => escenarioConteo(forma, n ?? Number.NaN, LINEAS_CONTEO[forma]),
  };
}

/** Las dos variantes de `voraz` (3.1): el mismo código con otro conjunto de monedas. */
function varianteVoraz(forma: FormaVoraz, titulo: string): Variante {
  return {
    id: forma,
    titulo,
    codigo: codigoCambio(LINEAS_VORAZ),
    datos: datosCambio(VORAZ[forma]),
    construir: ([m]) => escenarioVoraz(forma, m ?? Number.NaN, LINEAS_VORAZ),
  };
}

export const ESCENARIOS_MEMORIA = {
  'nodo-cadena': {
    titulo: 'La cadena de tres nodos, en la memoria',
    variantes: [
      {
        id: 'correcto',
        titulo: 'El programa',
        codigo: { tipo: 'archivo', ...CODIGO_NODO_CADENA },
        datos: DATOS_NODO_CADENA,
        pausas: PAUSAS_NODO_CADENA,
        construir: escenarioNodoCadena,
      },
      {
        id: 'sin-delete',
        titulo: '¿Y si olvido el delete?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SIN_DELETE },
        construir: () => escenarioSinDelete(),
      },
      {
        id: 'doble-delete',
        titulo: '¿Y si libero dos veces?',
        codigo: { tipo: 'trampa', lineas: CODIGO_DOBLE_DELETE },
        construir: () => escenarioDobleDelete(),
      },
    ],
  },
  'memoria-basica': {
    titulo: 'Memoria: pila, heap, new y delete',
    variantes: [
      {
        id: 'correcto',
        titulo: 'El programa',
        codigo: { tipo: 'archivo', ...CODIGO_MEMORIA_BASICA },
        datos: DATOS_MEMORIA_BASICA,
        pausas: PAUSAS_MEMORIA_BASICA,
        construir: escenarioMemoriaBasica,
      },
    ],
  },
  aritmetica: {
    titulo: 'Aritmética de punteros: v + i',
    variantes: [
      {
        id: 'correcto',
        titulo: 'mostrarArreglo',
        codigo: { tipo: 'archivo', ...CODIGO_ARITMETICA },
        datos: DATOS_MEMORIA_BASICA,
        construir: escenarioAritmetica,
      },
    ],
  },
  intercambio: {
    titulo: 'Intercambiar dos enteros: por valor, por referencia y por puntero',
    variantes: (['valor', 'referencia', 'puntero'] as const).map((forma) =>
      varianteIntercambio(forma),
    ),
  },
  'arreglo-copia': {
    titulo: 'El Arreglo en la memoria: copia profunda y destructores',
    variantes: [
      {
        id: 'correcto',
        titulo: 'El programa',
        codigo: { tipo: 'archivo', ...CODIGO_ARREGLO_COPIA },
        datos: DATOS_ARREGLO_COPIA,
        pausas: PAUSAS_ARREGLO_COPIA,
        construir: escenarioArregloCopia,
      },
      {
        id: 'copia-superficial',
        titulo: '¿Y si no escribo el constructor de copia?',
        codigo: { tipo: 'trampa', lineas: CODIGO_COPIA_SUPERFICIAL },
        construir: () => escenarioCopiaSuperficial(),
      },
    ],
  },
  'fraccion-suma': {
    titulo: 'a + b es a.operator+(b): la llamada en la memoria',
    variantes: [
      {
        id: 'correcto',
        titulo: 'El programa',
        codigo: { tipo: 'archivo', ...CODIGO_FRACCION },
        datos: DATOS_FRACCION,
        construir: escenarioFraccion,
      },
    ],
  },
  'vector-crece': {
    titulo: 'El Vector que crece: bloque nuevo, copia y delete[] del viejo',
    variantes: [
      {
        id: 'correcto',
        titulo: 'El programa',
        codigo: { tipo: 'archivo', ...CODIGO_VECTOR },
        datos: DATOS_VECTOR,
        pausas: PAUSAS_VECTOR_CRECE,
        construir: escenarioVector,
      },
      {
        id: 'crecer-sin-delete',
        titulo: '¿Y si crecer no libera el bloque viejo?',
        codigo: { tipo: 'trampa', lineas: CODIGO_CRECER_SIN_DELETE },
        construir: () => escenarioCrecerSinDelete(),
      },
    ],
  },
  'pila-recursion': {
    titulo: 'La pila de llamadas: factorial y potencia',
    variantes: [
      {
        id: 'factorial',
        titulo: 'factorial(n)',
        codigo: { tipo: 'archivo', ...CODIGO_FACTORIAL },
        datos: DATOS_FACTORIAL,
        pausas: PAUSAS_FACTORIAL,
        construir: ([n]) => escenarioFactorial(n ?? Number.NaN, LINEAS_FACTORIAL),
      },
      {
        id: 'potencia',
        titulo: 'potencia(base, exponente)',
        codigo: { tipo: 'archivo', ...CODIGO_POTENCIA },
        datos: DATOS_POTENCIA,
        construir: ([base, exponente]) =>
          escenarioPotencia(base ?? Number.NaN, exponente ?? Number.NaN, LINEAS_POTENCIA),
      },
      {
        id: 'sin-caso-base',
        titulo: '¿Y si olvido el caso base?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SIN_CASO_BASE },
        construir: () => escenarioSinCasoBase(),
      },
    ],
  },
  'lista-simple': {
    titulo: 'La lista simple en la memoria: insertar y eliminar re-enlazando',
    variantes: [
      {
        id: 'insertar-inicio',
        titulo: 'insertarInicio(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_INSERTAR_INICIO },
        datos: DATOS_LISTA_INSERTAR,
        construir: escenarioInsertarInicio,
      },
      {
        id: 'insertar-posicion',
        titulo: 'insertarEnPosicion(posicion, valor)',
        codigo: { tipo: 'archivo', ...CODIGO_INSERTAR_POSICION },
        datos: DATOS_LISTA_POSICION,
        pausas: PAUSAS_INSERTAR_POSICION,
        construir: escenarioInsertarPosicion,
      },
      {
        id: 'eliminar',
        titulo: 'eliminar(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_ELIMINAR_SIMPLE },
        datos: DATOS_LISTA_ELIMINAR,
        construir: escenarioEliminarSimple,
      },
      {
        id: 'orden-equivocado',
        titulo: '¿Y si re-enlazo en el orden equivocado?',
        codigo: { tipo: 'trampa', lineas: CODIGO_ORDEN_EQUIVOCADO },
        construir: () => escenarioOrdenEquivocado(),
      },
    ],
  },
  'lista-doble': {
    titulo: 'La lista doble en la memoria: ant y sig',
    variantes: [
      {
        id: 'insertar-final',
        titulo: 'insertarFinal(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_INSERTAR_FINAL_DOBLE },
        datos: DATOS_LISTA_INSERTAR,
        construir: escenarioInsertarFinalDoble,
      },
      {
        id: 'eliminar',
        titulo: 'eliminar(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_ELIMINAR_DOBLE },
        datos: DATOS_LISTA_ELIMINAR,
        construir: escenarioEliminarDoble,
      },
      {
        id: 'sin-ant',
        titulo: '¿Y si olvido el ant del vecino?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SIN_ANT },
        construir: () => escenarioSinAnt(),
      },
    ],
  },
  'lista-circular': {
    titulo: 'La lista circular en la memoria: el último apunta al primero',
    variantes: [
      {
        id: 'insertar-final',
        titulo: 'insertarFinal(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_INSERTAR_FINAL_CIRCULAR },
        datos: DATOS_LISTA_INSERTAR,
        construir: escenarioInsertarFinalCircular,
      },
      {
        id: 'eliminar-inicio',
        titulo: 'eliminarInicio()',
        codigo: { tipo: 'archivo', ...CODIGO_ELIMINAR_INICIO_CIRCULAR },
        datos: DATOS_LISTA_TRES,
        construir: escenarioEliminarInicioCircular,
      },
      {
        id: 'eliminar-unico',
        titulo: 'eliminarInicio() con un solo nodo',
        codigo: { tipo: 'archivo', ...CODIGO_ELIMINAR_INICIO_CIRCULAR },
        datos: DATOS_LISTA_UNO,
        construir: escenarioEliminarUnicoCircular,
      },
      {
        id: 'recorrer-con-null',
        titulo: '¿Y si la recorro esperando NULL?',
        codigo: { tipo: 'trampa', lineas: CODIGO_RECORRER_CON_NULL },
        construir: () => escenarioRecorrerConNull(),
      },
    ],
  },
  'pila-estatica': {
    titulo: 'La pila estática en la memoria: el arreglo y tope',
    variantes: [
      {
        id: 'apilar',
        titulo: 'apilar(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_APILAR_ESTATICA },
        datos: DATOS_PILA_APILAR,
        construir: escenarioApilarEstatica,
      },
      {
        id: 'desapilar',
        titulo: 'desapilar(x)',
        codigo: { tipo: 'archivo', ...CODIGO_DESAPILAR_ESTATICA },
        datos: DATOS_PILA_DESAPILAR,
        pausas: PAUSAS_DESAPILAR_ESTATICA,
        construir: escenarioDesapilarEstatica,
      },
      {
        id: 'sin-esta-llena',
        titulo: '¿Y si apilo sin mirar si está llena?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SIN_ESTA_LLENA },
        construir: () => escenarioSinEstaLlena(),
      },
    ],
  },
  'pila-dinamica': {
    titulo: 'La pila dinámica en la memoria: nodos y tope',
    variantes: [
      {
        id: 'apilar',
        titulo: 'apilar(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_APILAR_DINAMICA },
        datos: DATOS_PILA_APILAR,
        construir: escenarioApilarDinamica,
      },
      {
        id: 'desapilar',
        titulo: 'desapilar(x)',
        codigo: { tipo: 'archivo', ...CODIGO_DESAPILAR_DINAMICA },
        datos: DATOS_PILA_DESAPILAR,
        pausas: PAUSAS_DESAPILAR_DINAMICA,
        construir: escenarioDesapilarDinamica,
      },
      {
        id: 'tope-antes-que-aux',
        titulo: '¿Y si muevo tope antes de guardar aux?',
        codigo: { tipo: 'trampa', lineas: CODIGO_TOPE_ANTES_QUE_AUX },
        construir: () => escenarioTopeAntesQueAux(),
      },
    ],
  },
  'factorial-pila': {
    titulo: 'Factorial: la pila de llamadas junto a una pila explícita',
    variantes: [
      {
        id: 'recursivo',
        titulo: 'factorialRecursivo(n)',
        codigo: { tipo: 'archivo', ...CODIGO_FACTORIAL_RECURSIVO },
        datos: DATOS_FACTORIAL_PILA,
        construir: escenarioFactorialRecursivo,
      },
      {
        id: 'con-pila',
        titulo: 'factorialConPila(n)',
        codigo: { tipo: 'archivo', ...CODIGO_FACTORIAL_CON_PILA },
        datos: DATOS_FACTORIAL_PILA,
        pausas: PAUSAS_FACTORIAL_CON_PILA,
        construir: escenarioFactorialConPila,
      },
    ],
  },
  'cola-estatica': {
    titulo: 'La cola en un arreglo: lineal y circular',
    variantes: [
      {
        id: 'lineal-desencolar',
        titulo: 'Lineal: desencolar(x)',
        codigo: { tipo: 'archivo', ...CODIGO_LINEAL_DESENCOLAR },
        datos: DATOS_LINEAL_DESENCOLAR,
        pausas: PAUSAS_LINEAL_DESENCOLAR,
        construir: escenarioLinealDesencolar,
      },
      {
        id: 'circular-encolar',
        titulo: 'Circular: encolar(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_CIRCULAR_ENCOLAR },
        datos: DATOS_CIRCULAR_ENCOLAR,
        pausas: PAUSAS_CIRCULAR_ENCOLAR,
        construir: escenarioCircularEncolar,
      },
      {
        id: 'sin-modulo',
        titulo: '¿Y si avanzo fin sin el módulo?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SIN_MODULO },
        construir: () => escenarioSinModulo(),
      },
    ],
  },
  'cola-dinamica': {
    titulo: 'La cola dinámica en la memoria: nodos, frente y fin',
    variantes: [
      {
        id: 'encolar',
        titulo: 'encolar(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_DINAMICA_ENCOLAR },
        datos: DATOS_NODOS_INSERTAR,
        construir: escenarioDinamicaEncolar,
      },
      {
        id: 'desencolar',
        titulo: 'desencolar(x)',
        codigo: { tipo: 'archivo', ...CODIGO_DINAMICA_DESENCOLAR },
        datos: DATOS_NODOS_SACAR,
        pausas: PAUSAS_DINAMICA_DESENCOLAR,
        construir: escenarioDinamicaDesencolar,
      },
      {
        id: 'desencolar-ultimo',
        titulo: 'desencolar(x) con un solo nodo',
        codigo: { tipo: 'archivo', ...CODIGO_DINAMICA_DESENCOLAR },
        datos: DATOS_NODO_UNICO,
        construir: escenarioDinamicaDesencolarUltimo,
      },
      {
        id: 'sin-fin-null',
        titulo: '¿Y si no pongo fin en NULL al sacar el último?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SIN_FIN_NULL },
        construir: () => escenarioSinFinNull(),
      },
    ],
  },
  bicola: {
    titulo: 'La bicola en la memoria: nodos dobles por los dos extremos',
    variantes: [
      {
        id: 'insertar-frente',
        titulo: 'insertarFrente(valor)',
        codigo: { tipo: 'archivo', ...CODIGO_BICOLA_INSERTAR_FRENTE },
        datos: DATOS_NODOS_INSERTAR,
        construir: escenarioBicolaInsertarFrente,
      },
      {
        id: 'eliminar-fin',
        titulo: 'eliminarFin(x)',
        codigo: { tipo: 'archivo', ...CODIGO_BICOLA_ELIMINAR_FIN },
        datos: DATOS_NODOS_SACAR,
        pausas: PAUSAS_BICOLA_ELIMINAR_FIN,
        construir: escenarioBicolaEliminarFin,
      },
      {
        id: 'sin-cortar-sig',
        titulo: '¿Y si no corto el sig del nuevo último?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SIN_CORTAR_SIG },
        construir: () => escenarioSinCortarSig(),
      },
    ],
  },
  'cola-prioridad': {
    titulo: 'La cola de prioridad en la memoria (0 es la más urgente)',
    variantes: [
      {
        id: 'encolar',
        titulo: 'encolar(valor, prioridad)',
        codigo: { tipo: 'archivo', ...CODIGO_PRIORIDAD_ENCOLAR },
        datos: DATOS_PRIORIDAD_ENCOLAR,
        pausas: PAUSAS_PRIORIDAD_ENCOLAR,
        construir: escenarioPrioridadEncolar,
      },
      {
        id: 'turnos',
        titulo: 'Atender por turnos (0 = la más urgente)',
        codigo: { tipo: 'archivo', ...CODIGO_PRIORIDAD_DESENCOLAR },
        datos: DATOS_TURNOS,
        pausas: PAUSAS_TURNOS,
        construir: escenarioTurnos,
      },
      {
        id: 'sin-mover-frente',
        titulo: '¿Y si inserto delante sin mover frente?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SIN_MOVER_FRENTE },
        construir: () => escenarioSinMoverFrente(),
      },
    ],
  },
  'contar-ciclos': {
    titulo: 'Contar vueltas: un ciclo, dos anidados y uno que parte a la mitad',
    variantes: [
      varianteConteo('lineal'),
      varianteConteo('cuadratica'),
      varianteConteo('mitades'),
      {
        id: 'secuencia',
        titulo: '¿Y si multiplico dos ciclos seguidos?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SECUENCIA },
        construir: () => escenarioSecuencia(),
      },
    ],
  },
  'cambio-voraz': {
    titulo: 'Cambio de monedas: siempre la mayor que cabe',
    variantes: [
      varianteVoraz('acierta', 'Con 1, 5, 10 y 25'),
      varianteVoraz('falla', '¿Y si son 1, 3 y 4?'),
    ],
  },
  'cambio-pd': {
    titulo: 'Cambio de monedas: la tabla, celda por celda',
    variantes: [
      {
        id: 'dinamica',
        titulo: 'Con 1, 3 y 4',
        codigo: codigoCambio(LINEAS_DINAMICA),
        datos: datosCambio(DINAMICA),
        construir: ([m]) => escenarioDinamica(m ?? Number.NaN, LINEAS_DINAMICA),
      },
    ],
  },
} as const satisfies Record<string, DefinicionEscenario>;

export type IdEscenarioMemoria = keyof typeof ESCENARIOS_MEMORIA;

export function esIdEscenarioMemoria(id: unknown): id is IdEscenarioMemoria {
  return typeof id === 'string' && Object.hasOwn(ESCENARIOS_MEMORIA, id);
}

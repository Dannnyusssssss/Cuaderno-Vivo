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
import { generarPasos, type Paso, type Valor } from '../memoria.ts';
import { fichasTraza, sinNullFinal } from '../../lib/practica.ts';

export type Consulta =
  /** El valor de una variable entera, o a qué apunta un puntero (dato del nodo, NULL o colgante). */
  | { readonly tipo: 'valor'; readonly variable: string }
  /** Los datos de la cadena desde un puntero, siguiendo `sig` hasta NULL. */
  | { readonly tipo: 'cadena'; readonly desde: string };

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
} as const satisfies Record<string, DefinicionTraza>;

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
  readonly pista: string;
  /** Errores típicos: fichas de la respuesta equivocada → qué significa. */
  readonly errores: Readonly<Record<string, string>>;
  readonly linea: number;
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

function buscarVariable(paso: Paso, nombre: string) {
  for (let m = paso.pila.length - 1; m >= 0; m -= 1) {
    const v = paso.pila[m]?.variables.find((x) => x.nombre === nombre);
    if (v !== undefined) return v;
  }
  return undefined;
}

/** A qué apunta un puntero, en fichas y en palabras. */
function destino(paso: Paso, valor: Valor): { fichas: string; palabras: string } {
  if (valor.tipo === 'entero') return { fichas: String(valor.n), palabras: String(valor.n) };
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
  return prepararDefinicion(TRAZAS[id], id);
}

/** Igual que prepararTraza, para una definición cualquiera (los tests la usan con definiciones rotas). */
export function prepararDefinicion(def: DefinicionTraza, id: string): TrazaPreparada {
  const escenario = ESCENARIOS_MEMORIA[def.escenario];
  const variantes: readonly Variante[] = escenario.variantes;
  const variante =
    def.variante === undefined ? variantes[0] : variantes.find((v) => v.id === def.variante);
  if (variante === undefined) throw new Error(`traza «${id}»: variante desconocida.`);
  const pasos = generarPasos(variante.construir(def.datos ?? []));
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
    const nombre = p.consulta.tipo === 'valor' ? p.consulta.variable : p.consulta.desde;
    const variable = buscarVariable(paso, nombre);
    if (variable === undefined) throw new Error(`${en}: «${nombre}» no existe en ese paso.`);
    const vez = p.vez !== undefined && p.vez > 1 ? ` (la vez ${String(p.vez)})` : '';
    const momento = `Después de la línea ${String(p.despuesDeLinea)}${vez}`;
    let texto: string;
    let esperada: string;
    let respuesta: string;
    if (p.consulta.tipo === 'cadena') {
      const datos = cadenaDesde(paso, variable.valor);
      texto = `${momento}: ¿qué datos se recorren desde ${nombre} siguiendo sig? Escríbelos en orden (por ejemplo «1 2 3»).`;
      esperada = datos.length === 0 ? 'NULL' : datos.map(String).join(' ');
      respuesta = [...datos.map(String), 'NULL'].join(' → ');
    } else {
      const d = destino(paso, variable.valor);
      texto =
        variable.valor.tipo === 'entero'
          ? `${momento}: ¿cuánto vale ${nombre}?`
          : `${momento}: ¿a qué apunta ${nombre}? Escribe el dato de ese nodo, NULL o «colgante».`;
      esperada = d.fichas;
      respuesta = d.palabras;
    }
    const cadena = p.consulta.tipo === 'cadena';
    const errores: Record<string, string> = {};
    for (const e of p.errores ?? []) {
      const fichas = cadena ? sinNullFinal(fichasTraza(e.respuesta)) : fichasTraza(e.respuesta);
      if (fichas === esperada) throw new Error(`${en}: un error típico es la respuesta correcta.`);
      if (Object.hasOwn(errores, fichas))
        throw new Error(`${en}: dos errores típicos dicen lo mismo.`);
      errores[fichas] = e.significa;
    }
    return { texto, esperada, respuesta, cadena, pista: p.pista, errores, linea: p.despuesDeLinea };
  });
  return { titulo: def.titulo, guia: def.guia, codigo: variante.codigo, preguntas };
}

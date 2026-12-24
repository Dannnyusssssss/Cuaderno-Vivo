// Esquemas del contenido: materias, unidades y trabajos. Los usa
// src/content.config.ts y los prueban los tests sin pasar por Astro.
//
// Un contenido inválido detiene el build: Astro muestra el archivo y, por cada
// problema, el campo («tarjetas: …», «subtemas.2: …») con el mensaje de aquí.
// Los objetos son estrictos: un campo mal escrito («tarjeta») también falla.
//
// Anatomía de una unidad: una pieza que no tiene sentido en una unidad se
// declara con su motivo (sinChips, sinBloqueVivo), nunca se omite en silencio.

import { z } from 'astro/zod';
import { SITE, esSlugMateria, type SlugArea } from '../config/site.ts';
import { TAPAS } from '../config/tapas.ts';
import { esIdTraza } from '../engines/trazas/index.ts';
import { esIdTrazaSimulacro } from '../engines/trazas/simulacros.ts';
import { NOMBRE_ARCHIVO_CPP, RUTA_EJERCICIO } from './nombres-cpp.ts';

// Mensajes de Zod en español para lo que no tiene mensaje propio. Es una
// configuración global del proceso (también alcanza a los mensajes internos de
// Astro que usan Zod). Astro pasa además su propio mapa de errores al validar
// el contenido; los mensajes definidos en cada esquema tienen prioridad sobre
// ambos, por eso los casos frecuentes llevan mensaje propio (ver `tipo`).
z.config(z.locales.es());

// ---------------------------------------------------------------------------
// Piezas comunes

/**
 * Mensajes propios para un campo que falta, tiene otro tipo o no existe en el
 * esquema. Sin esto, Astro muestra «Required» (en inglés) cuando falta un campo.
 */
function tipo(esperado: string) {
  return {
    error: (problema: {
      readonly code?: string;
      readonly input?: unknown;
      readonly keys?: readonly string[];
    }) => {
      if (problema.code === 'unrecognized_keys' && problema.keys !== undefined) {
        const claves = problema.keys.map((k) => `«${k}»`).join(', ');
        return `Campo desconocido (¿mal escrito o de más?): ${claves}.`;
      }
      if (problema.input === undefined) return 'Falta este campo (es obligatorio).';
      if (problema.code === 'invalid_type') return `Debe ser ${esperado}.`;
      return undefined;
    },
  };
}

const LISTA = tipo('una lista');
const OBJETO = tipo('un objeto con sus campos');

/**
 * Mensajes para un campo que debe ser una de las opciones de una lista cerrada.
 * `desconocido` es la frase completa («Área desconocida»), con su género.
 */
function opcionDe(opciones: readonly string[], desconocido: string) {
  return {
    error: (problema: { readonly input?: unknown }) =>
      problema.input === undefined
        ? 'Falta este campo (es obligatorio).'
        : `${desconocido}: usa una de ${opciones.join(', ')}.`,
  };
}

/**
 * Corre una comprobación entre campos en cuanto esos campos tienen la forma
 * correcta, aunque fallen otros: así el build informa todos los problemas de
 * una vez. Solo la frenan los errores de forma (tipo, formato, largo); los de
 * las comprobaciones propias («repetido», «[COMPLETAR]», materia desconocida…)
 * son de código «custom»: el valor ya tiene su tipo, y cada comprobación entre
 * campos descarta por su cuenta lo que esas marcas dejan inválido.
 */
function cuandoValidos(...campos: readonly string[]) {
  return {
    when: (carga: {
      readonly value: unknown;
      readonly issues: readonly {
        readonly code?: string;
        readonly path?: readonly PropertyKey[] | undefined;
      }[];
    }) =>
      typeof carga.value === 'object' &&
      carga.value !== null &&
      !carga.issues.some((p) => p.code !== 'custom' && campos.includes(String(p.path?.[0]))),
  };
}

/** Marca de dato pendiente: nunca en un archivo público. */
const MARCA_PENDIENTE = '[COMPLETAR';

/**
 * ¿Es un carácter de control o invisible? Controles C0 y C1, DEL, separadores de
 * línea y párrafo, espacios de ancho cero, BOM y controles bidireccionales (con
 * estos se puede mostrar un texto distinto del que hay: «Trojan Source»).
 */
function esInvisible(codigo: number): boolean {
  return (
    codigo < 0x20 ||
    (codigo >= 0x7f && codigo <= 0x9f) ||
    (codigo >= 0x200b && codigo <= 0x200f) ||
    (codigo >= 0x2028 && codigo <= 0x202e) ||
    (codigo >= 0x2060 && codigo <= 0x2069) ||
    codigo === 0xfeff
  );
}

/** Caracteres de control e invisibles que no tienen lugar en un texto de contenido. */
export function tieneCaracteresDeControl(texto: string): boolean {
  for (const caracter of texto) {
    if (esInvisible(caracter.codePointAt(0) ?? 0)) return true;
  }
  return false;
}

/** Texto de una línea, recortado, con largo acotado y sin datos pendientes. */
export function texto(maximo: number) {
  return z
    .string(tipo('un texto'))
    .trim()
    .min(1, 'No puede estar vacío.')
    .max(maximo, `Es demasiado largo (máximo ${String(maximo)} caracteres).`)
    .refine((t) => !tieneCaracteresDeControl(t), 'Tiene caracteres de control o invisibles.')
    .refine(
      (t) => !t.includes(MARCA_PENDIENTE),
      'Tiene un dato pendiente «[COMPLETAR]»: en un archivo público no va; si falta el dato, quita el campo.',
    );
}

/** Busca repetidos (comparando sin mayúsculas ni espacios extremos). */
function indicesRepetidos(valores: readonly string[]): number[] {
  const vistos = new Set<string>();
  const repetidos: number[] = [];
  valores.forEach((valor, indice) => {
    const clave = valor.trim().toLocaleLowerCase('es');
    if (vistos.has(clave)) repetidos.push(indice);
    vistos.add(clave);
  });
  return repetidos;
}

/** Comprobación de lista: marca cada elemento repetido (según `clave`). */
function sinRepetidos<T>(clave: (elemento: T) => string, mensaje: string, subcampo?: string) {
  return (lista: readonly T[], ctx: z.RefinementCtx<readonly T[]>) => {
    for (const i of indicesRepetidos(lista.map(clave))) {
      ctx.addIssue({
        code: 'custom',
        path: subcampo === undefined ? [i] : [i, subcampo],
        message: mensaje,
      });
    }
  };
}

/** Motivo de por qué una pieza de la anatomía no aplica a la unidad. */
const motivo = texto(300).refine(
  (t) => t.length >= 15,
  'Explica el motivo en una frase (al menos 15 caracteres).',
);

/** Número de unidad del sílabo: «0», «1.1», «2.5». */
const NUMERO_UNIDAD = /^(0|[1-9][0-9]?)(\.[1-9][0-9]?)?$/;
/** Número de subtema: el de su unidad más un nivel («0.3», «1.3.2»). */
const NUMERO_SUBTEMA = /^(0|[1-9][0-9]?)(\.[1-9][0-9]?){1,2}$/;

const numeroUnidad = z
  .string(tipo('un texto'))
  .regex(NUMERO_UNIDAD, 'Número de unidad inválido (ej.: «0», «1.3»).');
const numeroSubtema = z
  .string(tipo('un texto'))
  .regex(NUMERO_SUBTEMA, 'Número de subtema inválido (ej.: «0.2», «1.3.2»).');

/** ¿El subtema pertenece a esa unidad? «1.3.2» → «1.3»; «0.4» → «0». */
export function esSubtemaDe(subtema: string, unidad: string): boolean {
  if (!subtema.startsWith(`${unidad}.`)) return false;
  const resto = subtema.slice(unidad.length + 1);
  return /^[1-9][0-9]?$/.test(resto);
}

/**
 * Fecha AAAA-MM-DD. En YAML sin comillas llega como Date; entre comillas, como
 * texto; y el `frontmatter` que exporta un MDX importado la trae serializada
 * («2026-11-29T00:00:00.000Z», siempre a medianoche UTC).
 */
const fecha = z
  .union(
    [
      z.date(),
      z.iso.date(),
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/)
        // Sin esto, «2026-02-30T…» pasaría como 2 de marzo.
        .refine((t) => !Number.isNaN(Date.parse(t)) && new Date(t).toISOString() === t),
    ],
    {
      error: (problema) =>
        problema.input === undefined
          ? 'Falta este campo (es obligatorio).'
          : 'Escribe la fecha como AAAA-MM-DD.',
    },
  )
  .transform((valor) => {
    if (typeof valor !== 'string') return valor;
    return new Date(valor.length === 10 ? `${valor}T00:00:00Z` : valor);
  })
  .refine((valor) => !Number.isNaN(valor.getTime()), 'Fecha inválida.');

const slugMateria = z
  .string(tipo('un texto'))
  .refine(esSlugMateria, `Materia desconocida: usa una de ${SITE.materiasVisibles.join(', ')}.`);

// ---------------------------------------------------------------------------
// Materias (src/content/materias/<slug>.json). El color no va aquí: la materia
// nombra su tapa; materias.css da a cada tapa su color, cuyos valores viven solo
// en tokens.css.

/** Semestres de la malla (1.º a 10.º). */
export const SEMESTRE_MAXIMO = 10;

const SLUGS_AREA = SITE.areas.map((a) => a.slug) as [SlugArea, ...SlugArea[]];

const subtemaDelSilabo = z.strictObject(
  {
    numero: numeroSubtema,
    titulo: texto(100),
  },
  OBJETO,
);

const unidadDelSilabo = z
  .strictObject(
    {
      numero: numeroUnidad,
      titulo: texto(80),
      /**
       * La unidad no es del sílabo (la Unidad 0, prerrequisito). En las demás, el
       * parcial es el primer número («1.3» → 1.er parcial): no se guarda aparte.
       */
      fueraDelSilabo: z.literal(true).optional(),
      subtemas: z
        .array(subtemaDelSilabo, LISTA)
        .min(1, 'La unidad necesita sus subtemas.')
        .max(12)
        .superRefine(sinRepetidos((s) => s.numero, 'Subtema repetido.', 'numero')),
    },
    OBJETO,
  )
  .superRefine(
    (unidad, ctx) => {
      unidad.subtemas.forEach((subtema, i) => {
        if (!esSubtemaDe(subtema.numero, unidad.numero)) {
          ctx.addIssue({
            code: 'custom',
            path: ['subtemas', i, 'numero'],
            message: `El subtema «${subtema.numero}» no pertenece a la unidad ${unidad.numero}.`,
          });
        }
      });
    },
    cuandoValidos('numero', 'subtemas'),
  );

export const esquemaMateria = z
  .strictObject(
    {
      nombre: texto(60),
      /** abierta: tiene contenido; en-preparacion: cuaderno cerrado, sin datos inventados. */
      estado: z.enum(['abierta', 'en-preparacion'], tipo('«abierta» o «en-preparacion»')),
      /** Nombre para la franja del estante y el menú, donde el completo no cabe. */
      nombreCorto: texto(22),
      semestre: z
        .int(tipo('un número entero'))
        .min(1, `El semestre va de 1 a ${String(SEMESTRE_MAXIMO)}.`)
        .max(SEMESTRE_MAXIMO, `El semestre va de 1 a ${String(SEMESTRE_MAXIMO)}.`),
      area: z.enum(SLUGS_AREA, opcionDe(SLUGS_AREA, 'Área desconocida')),
      /** Nombre de la tapa de la paleta: decide el color (materias.css y tokens.css). */
      tapa: z.enum(TAPAS, opcionDe(TAPAS, 'Tapa desconocida')),
      // Datos de la ficha: opcionales; se muestran solo cuando hay un dato real.
      // El nombre del docente no se publica (es un dato personal de otra persona):
      // no hay campo para él, así que un «docente» detiene el build.
      creditos: z.int(tipo('un número entero')).min(1).max(30).optional(),
      horario: texto(120).optional(),
      descripcion: texto(600).optional(),
      objetivos: z.array(texto(300), LISTA).min(1).max(10).optional(),
      /** Unidades del sílabo, en orden. Alimenta el índice y el anillo de la ficha. */
      unidades: z
        .array(unidadDelSilabo, LISTA)
        .max(30)
        .superRefine(sinRepetidos((u) => u.numero, 'Unidad repetida.', 'numero')),
    },
    OBJETO,
  )
  .superRefine(
    (materia, ctx) => {
      if (materia.estado === 'abierta' && materia.unidades.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['unidades'],
          message: 'Una materia abierta necesita la lista de unidades del sílabo.',
        });
      }
    },
    cuandoValidos('estado', 'unidades'),
  );

export type Materia = z.infer<typeof esquemaMateria>;

/**
 * Temarios por slug a partir de los JSON de materias (ruta → contenido). Los
 * que no pasan el esquema se omiten aquí: su error lo informa la colección
 * `materias`, y la unidad que los cite dirá que no encuentra su materia.
 */
export function construirTemarios(
  archivos: Readonly<Record<string, unknown>>,
): Map<string, Materia> {
  const temarios = new Map<string, Materia>();
  for (const [ruta, datos] of Object.entries(archivos)) {
    const slug = /([^/\\]+)\.json$/.exec(ruta)?.[1];
    const resultado = esquemaMateria.safeParse(datos);
    if (slug !== undefined && resultado.success) temarios.set(slug, resultado.data);
  }
  return temarios;
}

// ---------------------------------------------------------------------------
// Unidades (src/content/unidades/<materia>/<archivo>.mdx): la anatomía completa
// de una unidad en el frontmatter.

/**
 * Dibujos de la memoria que puede traer «Antes de tocar el teclado» (lista
 * blanca): cada uno es un escenario de src/engines/escenarios/figuras.ts.
 */
export const FIGURAS_MEMORIA = [
  'nodo',
  'arreglo',
  'intercambio',
  'nodo-cadena',
  'arreglo-copia',
  'fraccion',
  'vector',
  'pila-factorial',
  'actividades',
] as const;
export type FiguraMemoria = (typeof FIGURAS_MEMORIA)[number];

/**
 * «Antes de tocar el teclado» (DESIGN.md §5): la respuesta corta a cada una de
 * las cuatro preguntas fijas y el dibujo de la cuarta. Lo usan el frontmatter de
 * un propuesto y el componente en la teoría (que valida sus props con esto).
 */
export const esquemaAntesDelTeclado = z.strictObject(
  {
    entra: texto(240),
    memoria: texto(240),
    trampa: texto(240),
    dibujo: texto(300),
    figura: z.enum(FIGURAS_MEMORIA, 'Figura de memoria desconocida.'),
  },
  OBJETO,
);
export type AntesDelTeclado = z.infer<typeof esquemaAntesDelTeclado>;

export const MINIMOS_UNIDAD = {
  idea: [3, 5],
  trampas: 3,
  papel: 2,
  quiz: 5,
  recordar: [5, 10],
  tarjetas: 8,
} as const;

/** Notación asintótica: «O(1)», «O(n log n)», «Θ(n²)». */
const notacion = texto(40).regex(/^[OΘΩ]\(.+\)$/, 'Escribe la complejidad como O(…), Θ(…) u Ω(…).');

const chip = z.discriminatedUnion(
  'tipo',
  [
    z.strictObject({
      tipo: z.literal('complejidad'),
      caso: z.enum(
        ['mejor', 'promedio', 'peor', 'siempre'],
        tipo('mejor, promedio, peor o siempre'),
      ),
      valor: notacion,
    }),
    z.strictObject({ tipo: z.literal('memoria'), valor: notacion }),
    z.strictObject({ tipo: z.literal('estable'), valor: z.boolean(tipo('true o false')) }),
  ],
  { error: () => 'El chip necesita «tipo»: complejidad, memoria o estable.' },
);

const preguntaQuiz = z.strictObject(
  {
    pregunta: texto(300),
    opciones: z
      .array(texto(200), LISTA)
      .length(4, 'El quiz lleva exactamente 4 opciones.')
      .superRefine(sinRepetidos((o: string) => o, 'Opción repetida.')),
    /** Índice de la opción correcta (0 a 3). */
    correcta: z.int(tipo('un número entero de 0 a 3')).min(0).max(3),
    /** Por qué la correcta lo es (y por qué tientan las otras). */
    explicacion: texto(600),
  },
  OBJETO,
);

const camposUnidad = z.strictObject(
  {
    materia: slugMateria,
    /** Número de la unidad en el sílabo de su materia. */
    unidad: numeroUnidad,
    titulo: texto(80),
    /** Subtemas del sílabo que cubre: todos los de su unidad, sin ajenos. */
    subtemas: z
      .array(numeroSubtema, LISTA)
      .min(1, 'Lista los subtemas del sílabo que cubre.')
      .max(12)
      .superRefine(sinRepetidos((s: string) => s, 'Subtema repetido.')),
    /** Fecha del sello «Última revisión». */
    revisado: fecha,
    /** Unidades anteriores que conviene saber antes ([] si ninguna). */
    prerrequisitos: z
      .array(numeroUnidad, LISTA)
      .max(6)
      .superRefine(sinRepetidos((p: string) => p, 'Prerrequisito repetido.')),
    /** Una oración para recordar la forma de la idea o del código. */
    frase: texto(200),
    /** La idea en 3 a 5 líneas: una oración por elemento. */
    idea: z
      .array(texto(240), LISTA)
      .min(MINIMOS_UNIDAD.idea[0], 'La idea lleva de 3 a 5 líneas.')
      .max(MINIMOS_UNIDAD.idea[1], 'La idea lleva de 3 a 5 líneas.'),
    chips: z
      .array(chip, LISTA)
      .min(1)
      .max(6)
      .superRefine(
        sinRepetidos(
          (c: z.infer<typeof chip>) =>
            c.tipo === 'complejidad' ? `complejidad-${c.caso}` : c.tipo,
          'Chip repetido.',
        ),
      )
      .optional(),
    sinChips: motivo.optional(),
    /** Solo si la unidad no tiene bloque vivo: por qué. */
    sinBloqueVivo: motivo.optional(),
    /** Errores típicos que bajan nota. */
    trampas: z
      .array(z.strictObject({ error: texto(160), explicacion: texto(600) }, OBJETO), LISTA)
      .min(MINIMOS_UNIDAD.trampas, 'Hacen falta al menos 3 errores típicos.')
      .max(12),
    /** Cómo dibujarlo en el papel. */
    papel: z
      .array(texto(300), LISTA)
      .min(MINIMOS_UNIDAD.papel, 'Hacen falta al menos 2 consejos de papel.')
      .max(10),
    quiz: z
      .array(preguntaQuiz, LISTA)
      .min(MINIMOS_UNIDAD.quiz, 'El quiz necesita al menos 5 preguntas.')
      .max(20),
    /**
     * Practica (paso 7, solo en Completo): huecos sobre archivos reales de cpp/
     * (cada uno con su `<archivo>.huecos`) y trazas del registro cerrado. El quiz
     * va en `quiz`. Que los archivos existan lo comprueba el build.
     */
    practica: z.strictObject(
      {
        /**
         * Problemas de Parsons (Hito 3.3 B): el cuerpo de una función real, por
         * bloques. Que la función exista, que el orden sea único y que los
         * distractores no estén en el código lo comprueba el build
         * (src/lib/parsons.ts).
         */
        parsons: z
          .array(
            z.strictObject(
              {
                ejercicio: z
                  .string(tipo('un texto'))
                  .regex(
                    RUTA_EJERCICIO,
                    'Ruta de ejercicio inválida (ej.: «estructura-de-datos/00-bases/nodo-cadena»).',
                  ),
                archivo: z
                  .string(tipo('un texto'))
                  .regex(NOMBRE_ARCHIVO_CPP, 'Nombre de archivo inválido (ej.: «Nodo.cpp»).'),
                funcion: texto(120),
                // Cuál de las cabeceras iguales, si se repite en el archivo (src/lib/parsons.ts).
                vez: z.number(tipo('un número')).int().min(1).max(9).optional(),
                titulo: texto(80),
                consigna: texto(300),
                juntar: z
                  .array(z.array(texto(120), LISTA).min(2).max(4), LISTA)
                  .max(4)
                  .optional(),
                ordenDelCurso: z
                  .array(z.strictObject({ antes: texto(120), despues: texto(120) }, OBJETO), LISTA)
                  .max(3)
                  .optional(),
                distractores: z
                  .array(z.strictObject({ codigo: texto(80), porque: texto(240) }, OBJETO), LISTA)
                  .min(1, 'Hace falta al menos un distractor.')
                  .max(2, 'Como mucho 2 distractores.'),
                explicacion: texto(700),
              },
              OBJETO,
            ),
            LISTA,
          )
          .max(2)
          .superRefine(
            sinRepetidos(
              // Uno por archivo: el id del bloque sale del ejercicio y el archivo.
              (p: { ejercicio: string; archivo: string }) => `${p.ejercicio}/${p.archivo}`,
              'Parsons repetido (va uno por archivo).',
            ),
          )
          .optional(),
        huecos: z
          .array(
            z.strictObject(
              {
                ejercicio: z
                  .string(tipo('un texto'))
                  .regex(
                    RUTA_EJERCICIO,
                    'Ruta de ejercicio inválida (ej.: «estructura-de-datos/00-bases/nodo-cadena»).',
                  ),
                archivo: z
                  .string(tipo('un texto'))
                  .regex(NOMBRE_ARCHIVO_CPP, 'Nombre de archivo inválido (ej.: «Nodo.cpp»).'),
              },
              OBJETO,
            ),
            LISTA,
          )
          .min(1, 'Hace falta al menos un código con huecos.')
          // Uno por clase de la unidad: la 1.3 tiene cuatro (tres listas y el polinomio).
          .max(4, 'Como mucho 4 códigos con huecos.')
          .superRefine(
            sinRepetidos(
              (h: { ejercicio: string; archivo: string }) => `${h.ejercicio}/${h.archivo}`,
              'Huecos repetidos.',
            ),
          ),
        trazas: z
          .array(
            z
              .string(tipo('un texto'))
              .refine(esIdTraza, 'Esa traza no está en el registro de trazas.'),
            LISTA,
          )
          .min(1, 'Hace falta al menos una traza a mano.')
          .max(4)
          .superRefine(sinRepetidos((t: string) => t, 'Traza repetida.')),
        /**
         * «Encuentra el bug» (Hito 3.3 C): un tramo de 6 a 10 líneas de
         * `<archivo>.bug` o `<archivo>.bug2` (el real con una línea cambiada y
         * marcada; hasta dos fallos por archivo). Que el
         * `.bug` coincida con el real, que la culpable caiga en el tramo y que
         * se expliquen justo las líneas elegibles lo comprueba el build
         * (src/lib/encuentra-bug.ts).
         */
        bugs: z
          .array(
            z.strictObject(
              {
                ejercicio: z
                  .string(tipo('un texto'))
                  .regex(
                    RUTA_EJERCICIO,
                    'Ruta de ejercicio inválida (ej.: «estructura-de-datos/00-bases/nodo-cadena»).',
                  ),
                archivo: z
                  .string(tipo('un texto'))
                  .regex(NOMBRE_ARCHIVO_CPP, 'Nombre de archivo inválido (ej.: «Nodo.cpp»).'),
                /** El segundo fallo del mismo archivo (`<archivo>.bug2`); sin él, el `.bug`. */
                fallo: z
                  .literal(2, 'El segundo fallo de un archivo se marca con «fallo: 2».')
                  .optional(),
                desde: z.number(tipo('un número')).int().min(1).max(5000),
                hasta: z.number(tipo('un número')).int().min(1).max(5000),
                titulo: texto(80),
                pregunta: texto(240),
                causa: texto(400),
                lineas: z
                  .array(
                    z.strictObject(
                      {
                        linea: z.number(tipo('un número')).int().min(1).max(5000),
                        que: texto(240),
                      },
                      OBJETO,
                    ),
                    LISTA,
                  )
                  .min(1)
                  .max(9),
              },
              OBJETO,
            ),
            LISTA,
          )
          .max(3, 'Como mucho 3 «Encuentra el bug».')
          .superRefine(
            sinRepetidos(
              // Uno por archivo de fallo: el id del bloque sale del ejercicio, el archivo y el fallo.
              (b: { ejercicio: string; archivo: string; fallo?: 2 | undefined }) =>
                `${b.ejercicio}/${b.archivo}/${String(b.fallo ?? 1)}`,
              '«Encuentra el bug» repetido (va uno por archivo de fallo: .bug o .bug2).',
            ),
          )
          .optional(),
      },
      OBJETO,
    ),
    /**
     * Ejercicios propuestos (paso 7, solo en Completo): cada uno es un ejercicio de
     * cpp/ con sus casos; el nivel, el título y el enunciado salen de su meta.json.
     * Las pistas se abren de a una; la solución es su código completo. Que el
     * ejercicio exista lo comprueba el build.
     */
    propuestos: z
      .array(
        z.strictObject(
          {
            ejercicio: z
              .string(tipo('un texto'))
              .regex(
                RUTA_EJERCICIO,
                'Ruta de ejercicio inválida (ej.: «estructura-de-datos/00-bases/nodo-cadena»).',
              ),
            /**
             * Escalera de pistas: tres niveles fijos y en este orden;
             * cada resumen dice qué ayuda da antes de abrirla.
             */
            pistas: z.strictObject(
              { papel: texto(300), memoria: texto(300), estructura: texto(300) },
              OBJETO,
            ),
            /** «Antes de tocar el teclado»: entre el enunciado y las pistas. */
            antes: esquemaAntesDelTeclado.optional(),
          },
          OBJETO,
        ),
        LISTA,
      )
      .min(1, 'Hace falta al menos un ejercicio propuesto.')
      .max(8, 'Como mucho 8 ejercicios propuestos.')
      .superRefine(
        sinRepetidos((p: { ejercicio: string }) => p.ejercicio, 'Ejercicio propuesto repetido.'),
      ),
    /**
     * Ejercicios de la unidad que van en la «Hoja del código núcleo» además de los
     * propuestos (que entran solos). Que existan y tengan núcleo lo comprueba el
     * build (src/lib/hoja-nucleo.ts).
     */
    nucleo: z
      .array(
        z
          .string(tipo('un texto'))
          .regex(
            RUTA_EJERCICIO,
            'Ruta de ejercicio inválida (ej.: «estructura-de-datos/00-bases/nodo-cadena»).',
          ),
        LISTA,
      )
      .min(1, 'Quita «nucleo» si la hoja solo lleva los propuestos.')
      .max(6, 'Como mucho 6 ejercicios además de los propuestos.')
      .superRefine(sinRepetidos((r: string) => r, 'Ejercicio repetido.'))
      .optional(),
    /** Lo que tienes que recordar. */
    recordar: z
      .array(texto(240), LISTA)
      .min(MINIMOS_UNIDAD.recordar[0], '«Lo que tienes que recordar» lleva de 5 a 10 puntos.')
      .max(MINIMOS_UNIDAD.recordar[1], '«Lo que tienes que recordar» lleva de 5 a 10 puntos.'),
    /** Tarjetas de repaso (alimentan /repaso). */
    tarjetas: z
      .array(z.strictObject({ pregunta: texto(200), respuesta: texto(400) }, OBJETO), LISTA)
      .min(MINIMOS_UNIDAD.tarjetas, 'Hacen falta al menos 8 tarjetas de repaso.')
      .max(40)
      .superRefine(sinRepetidos((t) => t.pregunta, 'Tarjeta repetida.', 'pregunta')),
  },
  OBJETO,
);

export type Unidad = z.infer<typeof camposUnidad>;

type Contexto = z.RefinementCtx;

function revisarChips(unidad: Pick<Unidad, 'chips' | 'sinChips'>, ctx: Contexto): void {
  if ((unidad.chips === undefined) === (unidad.sinChips === undefined)) {
    ctx.addIssue({
      code: 'custom',
      path: ['chips'],
      message:
        'Pon los chips (complejidad, estable, memoria) o «sinChips» con el motivo, uno de los dos.',
    });
  }
}

/** Los de «nucleo» son de esta unidad (su carpeta de cpp/) y no están ya en los propuestos. */
function revisarNucleo(
  unidad: Pick<Unidad, 'materia' | 'unidad' | 'nucleo' | 'propuestos'>,
  ctx: Contexto,
): void {
  const numero = unidad.unidad === '0' ? '00' : unidad.unidad.replaceAll('.', '-');
  const propuestos = new Set(unidad.propuestos.map((p) => p.ejercicio));
  (unidad.nucleo ?? []).forEach((ruta, i) => {
    if (!ruta.startsWith(`${unidad.materia}/${numero}-`)) {
      ctx.addIssue({
        code: 'custom',
        path: ['nucleo', i],
        message: `El ejercicio «${ruta}» no es de la unidad ${unidad.unidad}.`,
      });
    }
    if (propuestos.has(ruta)) {
      ctx.addIssue({
        code: 'custom',
        path: ['nucleo', i],
        message: 'Ya es un ejercicio propuesto: entra solo en la hoja.',
      });
    }
  });
}

function revisarContraSilabo(
  unidad: Pick<Unidad, 'materia' | 'unidad' | 'subtemas' | 'prerrequisitos'>,
  temarios: ReadonlyMap<string, Materia>,
  ctx: Contexto,
): void {
  // Una materia desconocida ya tiene su error en el campo: no se repite.
  if (!esSlugMateria(unidad.materia)) return;
  const materia = temarios.get(unidad.materia);
  if (materia === undefined) {
    ctx.addIssue({
      code: 'custom',
      path: ['materia'],
      message: `No hay datos válidos de la materia en src/content/materias/${unidad.materia}.json.`,
    });
    return;
  }
  if (materia.estado !== 'abierta') {
    ctx.addIssue({
      code: 'custom',
      path: ['materia'],
      message: 'La materia está «en preparación»: no puede tener unidades publicadas.',
    });
    return;
  }

  const posicion = materia.unidades.findIndex((u) => u.numero === unidad.unidad);
  const delSilabo = materia.unidades[posicion];
  if (delSilabo === undefined) {
    ctx.addIssue({
      code: 'custom',
      path: ['unidad'],
      message: `La unidad ${unidad.unidad} no está en el sílabo de ${materia.nombre}.`,
    });
    return;
  }

  const delTemario = new Set(delSilabo.subtemas.map((s) => s.numero));
  const cubiertos = new Set(unidad.subtemas);
  unidad.subtemas.forEach((numero, i) => {
    if (!delTemario.has(numero)) {
      ctx.addIssue({
        code: 'custom',
        path: ['subtemas', i],
        message: `El subtema «${numero}» no está en el sílabo de la unidad ${unidad.unidad}.`,
      });
    }
  });
  for (const subtema of delSilabo.subtemas) {
    if (!cubiertos.has(subtema.numero)) {
      ctx.addIssue({
        code: 'custom',
        path: ['subtemas'],
        message: `Falta el subtema del sílabo «${subtema.numero} ${subtema.titulo}».`,
      });
    }
  }

  const anteriores = new Set(materia.unidades.slice(0, posicion).map((u) => u.numero));
  unidad.prerrequisitos.forEach((numero, i) => {
    if (!anteriores.has(numero)) {
      ctx.addIssue({
        code: 'custom',
        path: ['prerrequisitos', i],
        message: `El prerrequisito «${numero}» debe ser una unidad anterior del sílabo.`,
      });
    }
  });
}

/**
 * Esquema de una unidad, comprobado contra los temarios de las materias: la
 * unidad existe en el sílabo, cubre todos sus subtemas y ninguno ajeno, y sus
 * prerrequisitos son unidades anteriores. Cada comprobación entre campos corre
 * en cuanto sus campos son válidos, aunque fallen otros.
 */
export function crearEsquemaUnidad(temarios: ReadonlyMap<string, Materia>) {
  return camposUnidad
    .superRefine(
      (unidad, ctx) => {
        revisarChips(unidad, ctx);
      },
      cuandoValidos('chips', 'sinChips'),
    )
    .superRefine(
      (unidad, ctx) => {
        revisarNucleo(unidad, ctx);
      },
      cuandoValidos('materia', 'unidad', 'nucleo', 'propuestos'),
    )
    .superRefine(
      (unidad, ctx) => {
        revisarContraSilabo(unidad, temarios, ctx);
      },
      cuandoValidos('materia', 'unidad', 'subtemas', 'prerrequisitos'),
    );
}

// ---------------------------------------------------------------------------
// Trabajos (src/content/trabajos/<slug>.md): solo trabajos reales del
// responsable, con los enlaces https que aporte.

/** Enlace https absoluto, sin usuario ni contraseña en la URL. */
export function esEnlaceSeguro(valor: string): boolean {
  // «https:ejemplo.com» también se resolvería, pero se pide la forma completa.
  if (!valor.toLowerCase().startsWith('https://') || !URL.canParse(valor)) return false;
  const url = new URL(valor);
  return (
    url.protocol === 'https:' && url.username === '' && url.password === '' && url.hostname !== ''
  );
}

const enlace = z.strictObject(
  {
    texto: texto(80),
    url: z
      .string(tipo('un texto'))
      .trim()
      .max(500)
      .refine(
        esEnlaceSeguro,
        'El enlace debe ser una URL https:// completa, sin usuario ni contraseña.',
      ),
  },
  OBJETO,
);

export const esquemaTrabajo = z.strictObject(
  {
    titulo: texto(100),
    materia: slugMateria,
    fecha,
    descripcion: texto(600),
    /** Qué aprendí haciéndolo. */
    aprendido: texto(600),
    enlaces: z.array(enlace, LISTA).max(5).optional(),
  },
  OBJETO,
);

export type Trabajo = z.infer<typeof esquemaTrabajo>;

// ---------------------------------------------------------------------------
// Simulacros (src/content/simulacros/<materia>/parcial-<n>.yaml): uno por parcial.

/** Cuántas preguntas lleva cada simulacro, por tipo. */
export const FORMATO_SIMULACRO = { teoria: 10, trazas: 4, codigo: 2 } as const;

const cuantas = (n: number, que: string) => `Un simulacro lleva exactamente ${String(n)} ${que}.`;

const codigoSimulacro = z.strictObject(
  {
    unidad: numeroUnidad,
    titulo: texto(80),
    consigna: texto(300),
    ejercicio: z
      .string(tipo('un texto'))
      .regex(
        RUTA_EJERCICIO,
        'Ruta de ejercicio inválida (ej.: «estructura-de-datos/00-bases/nodo-cadena»).',
      ),
    archivo: z
      .string(tipo('un texto'))
      .regex(NOMBRE_ARCHIVO_CPP, 'Nombre de archivo inválido (ej.: «Nodo.cpp»).'),
    /**
     * Un tramo del archivo con sus huecos entre ⟦ y ⟧. Que sin las marcas esté tal
     * cual en el archivo lo comprueba el build (src/lib/simulacros-build.ts).
     */
    texto: z.string(tipo('un texto')).min(1, 'No puede estar vacío.').max(2000),
    /** Otras formas correctas de un hueco (por su número), además de la del archivo. */
    tambien: z
      .array(
        z.strictObject(
          {
            hueco: z.int(tipo('un número entero')).min(1).max(20),
            respuesta: texto(120),
          },
          OBJETO,
        ),
        LISTA,
      )
      .max(20)
      .optional(),
  },
  OBJETO,
);

const camposSimulacro = z.strictObject(
  {
    materia: slugMateria,
    /** El primer número de sus unidades: «1.3» es del parcial 1. */
    parcial: z.int(tipo('un número entero')).min(1).max(9),
    teoria: z
      .array(preguntaQuiz.extend({ unidad: numeroUnidad }), LISTA)
      .length(FORMATO_SIMULACRO.teoria, cuantas(FORMATO_SIMULACRO.teoria, 'preguntas de teoría'))
      .superRefine(sinRepetidos((p) => p.pregunta, 'Pregunta repetida.', 'pregunta')),
    trazas: z
      .array(
        z
          .string(tipo('un texto'))
          .refine(esIdTrazaSimulacro, 'Esa traza no está en el registro de los simulacros.'),
        LISTA,
      )
      .length(FORMATO_SIMULACRO.trazas, cuantas(FORMATO_SIMULACRO.trazas, 'trazas'))
      .superRefine(sinRepetidos((t: string) => t, 'Traza repetida.')),
    codigo: z
      .array(codigoSimulacro, LISTA)
      .length(FORMATO_SIMULACRO.codigo, cuantas(FORMATO_SIMULACRO.codigo, 'códigos a completar'))
      .superRefine(sinRepetidos((c) => c.titulo, 'Código repetido.', 'titulo')),
  },
  OBJETO,
);

export type Simulacro = z.infer<typeof camposSimulacro>;

/** Esquema de un simulacro: cada pregunta es de una unidad del sílabo y de su parcial. */
export function crearEsquemaSimulacro(temarios: ReadonlyMap<string, Materia>) {
  return camposSimulacro.superRefine((simulacro, ctx) => {
    const materia = temarios.get(simulacro.materia);
    if (materia === undefined) return;
    const delSilabo = new Set(
      materia.unidades.filter((u) => u.fueraDelSilabo !== true).map((u) => u.numero),
    );
    for (const campo of ['teoria', 'codigo'] as const) {
      simulacro[campo].forEach(({ unidad }, i) => {
        if (delSilabo.has(unidad) && unidad.startsWith(`${String(simulacro.parcial)}.`)) return;
        ctx.addIssue({
          code: 'custom',
          path: [campo, i, 'unidad'],
          message: `La unidad ${unidad} no es del parcial ${String(simulacro.parcial)}.`,
        });
      });
    }
  });
}

// ---------------------------------------------------------------------------
// Piezas comunes para los esquemas de unidad de otras materias (por ejemplo,
// src/lib/estadistica/esquema-unidad.ts). Se reexportan tal cual: cambiarlas
// aquí cambia también esos esquemas.
export {
  tipo,
  LISTA,
  OBJETO,
  cuandoValidos,
  sinRepetidos,
  motivo,
  numeroUnidad,
  numeroSubtema,
  fecha,
  slugMateria,
  preguntaQuiz,
};

// Esquema de una unidad de Estadística (src/content/estadistica/unidades/*.mdx,
// desde E1.B). Misma anatomía que las unidades de C++ sin lo propio de C++
// (chips de complejidad, ejercicios de cpp/, diagramas de clases): en su lugar,
// las funciones de R de la unidad y ejercicios propuestos que son scripts de R.
// Se prueba sin Astro (tests/estadistica/esquema-unidad.test.ts).

import { z } from 'astro/zod';
import {
  LISTA,
  MINIMOS_UNIDAD,
  OBJETO,
  cuandoValidos,
  fecha,
  motivo,
  numeroSubtema,
  numeroUnidad,
  preguntaQuiz,
  sinRepetidos,
  texto,
  tipo,
  type Materia,
} from '../esquemas-contenido.ts';
import { analizarMat } from './mathml.ts';

export const SLUG_ESTADISTICA = 'estadistica';

/** Nombre de una función de R, con su paquete si hace falta: «dbinom», «psych::describe». */
export const NOMBRE_FUNCION_R = /^([A-Za-z][A-Za-z0-9.]{0,30}::)?[A-Za-z.][A-Za-z0-9._]{0,30}$/;

/**
 * Ruta de un ejercicio de R: «estadistica/<unidad con guion>/<nombre>», por
 * ejemplo «estadistica/1-1/medidas-centrales». Que exista lo comprueba el build.
 */
export const RUTA_EJERCICIO_R = /^estadistica\/[1-9][0-9]?-[1-9][0-9]?\/[a-z0-9]+(-[a-z0-9]+)*$/;

export const NIVELES = ['basico', 'intermedio', 'examen', 'reto'] as const;

const funcionR = z.strictObject(
  {
    funcion: z
      .string(tipo('un texto'))
      .regex(
        NOMBRE_FUNCION_R,
        'Nombre de función de R inválido (ej.: «dbinom», «psych::describe»).',
      ),
    /** Para qué sirve en esta unidad, en una frase. */
    uso: texto(200),
  },
  OBJETO,
);

const propuesto = z.strictObject(
  {
    ejercicio: z
      .string(tipo('un texto'))
      .regex(
        RUTA_EJERCICIO_R,
        'Ruta de ejercicio inválida (ej.: «estadistica/1-1/medidas-centrales»).',
      ),
    /**
     * Escalera de tres pistas, en este orden (DOMAIN-estadistica.md §5): qué datos
     * hay y qué se pide; qué regla o fórmula aplica; qué función de R y con qué
     * argumentos. El nivel, el título y el enunciado salen de su meta.json.
     */
    pistas: z.strictObject(
      { identifica: texto(300), planteo: texto(300), enR: texto(300) },
      OBJETO,
    ),
  },
  OBJETO,
);

/** Fórmula de la hoja de Repaso: en la sintaxis de Mat (se comprueba al validar). */
const formula = z.strictObject(
  {
    expr: texto(400).superRefine((expr, ctx) => {
      try {
        analizarMat(expr, { bloque: true });
      } catch (e) {
        ctx.addIssue({ code: 'custom', message: e instanceof Error ? e.message : String(e) });
      }
    }),
    descripcion: texto(200),
  },
  OBJETO,
);

const camposUnidadEstadistica = z.strictObject(
  {
    materia: z.literal(SLUG_ESTADISTICA, tipo('«estadistica»')),
    unidad: numeroUnidad,
    titulo: texto(80),
    subtemas: z
      .array(numeroSubtema, LISTA)
      .min(1, 'Lista los subtemas del sílabo que cubre.')
      .max(12)
      .superRefine(sinRepetidos((s: string) => s, 'Subtema repetido.')),
    revisado: fecha,
    prerrequisitos: z
      .array(numeroUnidad, LISTA)
      .max(6)
      .superRefine(sinRepetidos((p: string) => p, 'Prerrequisito repetido.')),
    frase: texto(200),
    idea: z
      .array(texto(240), LISTA)
      .min(MINIMOS_UNIDAD.idea[0], 'La idea lleva de 3 a 5 líneas.')
      .max(MINIMOS_UNIDAD.idea[1], 'La idea lleva de 3 a 5 líneas.'),
    /** Funciones de R de la unidad (en lugar de los chips de complejidad). */
    funcionesR: z
      .array(funcionR, LISTA)
      .min(1)
      .max(15)
      .superRefine(
        sinRepetidos((f: { funcion: string }) => f.funcion, 'Función repetida.', 'funcion'),
      )
      .optional(),
    sinFuncionesR: motivo.optional(),
    sinBloqueVivo: motivo.optional(),
    /** Fórmulas clave para la hoja de Repaso rápido (opcional). */
    formulas: z.array(formula, LISTA).min(1).max(20).optional(),
    trampas: z
      .array(z.strictObject({ error: texto(160), explicacion: texto(600) }, OBJETO), LISTA)
      .min(MINIMOS_UNIDAD.trampas, 'Hacen falta al menos 3 errores típicos.')
      .max(12),
    /** Cómo resolverlo a mano, en el papel. */
    papel: z
      .array(texto(300), LISTA)
      .min(MINIMOS_UNIDAD.papel, 'Hacen falta al menos 2 consejos de papel.')
      .max(10),
    quiz: z
      .array(preguntaQuiz, LISTA)
      .min(MINIMOS_UNIDAD.quiz, 'El quiz necesita al menos 5 preguntas.')
      .max(20),
    propuestos: z
      .array(propuesto, LISTA)
      .min(1, 'Hace falta al menos un ejercicio propuesto.')
      .max(8, 'Como mucho 8 ejercicios propuestos.')
      .superRefine(
        sinRepetidos((p: { ejercicio: string }) => p.ejercicio, 'Ejercicio propuesto repetido.'),
      ),
    recordar: z
      .array(texto(240), LISTA)
      .min(MINIMOS_UNIDAD.recordar[0], '«Lo que tienes que recordar» lleva de 5 a 10 puntos.')
      .max(MINIMOS_UNIDAD.recordar[1], '«Lo que tienes que recordar» lleva de 5 a 10 puntos.'),
    tarjetas: z
      .array(z.strictObject({ pregunta: texto(200), respuesta: texto(400) }, OBJETO), LISTA)
      .min(MINIMOS_UNIDAD.tarjetas, 'Hacen falta al menos 8 tarjetas de repaso.')
      .max(40)
      .superRefine(sinRepetidos((t) => t.pregunta, 'Tarjeta repetida.', 'pregunta')),
  },
  OBJETO,
);

export type UnidadEstadistica = z.infer<typeof camposUnidadEstadistica>;

type Contexto = z.RefinementCtx;

function revisarFuncionesR(
  unidad: Pick<UnidadEstadistica, 'funcionesR' | 'sinFuncionesR'>,
  ctx: Contexto,
): void {
  if ((unidad.funcionesR === undefined) === (unidad.sinFuncionesR === undefined)) {
    ctx.addIssue({
      code: 'custom',
      path: ['funcionesR'],
      message:
        'Pon las funciones de R de la unidad o «sinFuncionesR» con el motivo, uno de los dos.',
    });
  }
}

function revisarContraSilabo(
  unidad: Pick<UnidadEstadistica, 'unidad' | 'subtemas' | 'prerrequisitos'>,
  temarios: ReadonlyMap<string, Materia>,
  ctx: Contexto,
): void {
  const materia = temarios.get(SLUG_ESTADISTICA);
  if (materia === undefined) {
    ctx.addIssue({
      code: 'custom',
      path: ['materia'],
      message: `No hay datos válidos de la materia en src/content/materias/${SLUG_ESTADISTICA}.json.`,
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
 * Esquema de una unidad de Estadística, comprobado contra el temario de la
 * materia: la unidad existe en el sílabo, cubre todos sus subtemas y ninguno
 * ajeno, y sus prerrequisitos son unidades anteriores.
 */
export function crearEsquemaUnidadEstadistica(temarios: ReadonlyMap<string, Materia>) {
  return camposUnidadEstadistica
    .superRefine(
      (unidad, ctx) => {
        revisarFuncionesR(unidad, ctx);
      },
      cuandoValidos('funcionesR', 'sinFuncionesR'),
    )
    .superRefine(
      (unidad, ctx) => {
        revisarContraSilabo(unidad, temarios, ctx);
      },
      cuandoValidos('unidad', 'subtemas', 'prerrequisitos'),
    );
}

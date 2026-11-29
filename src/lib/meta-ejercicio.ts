// Esquema de meta.json: los datos de cada ejercicio de C++
// (cpp/<materia>/<unidad>/<ejercicio>/). Lo usan check-cpp (qué compilar y qué
// casos correr), el generador del diagrama de clases y el test que compara el
// diagrama con las declaraciones del .h.

import { z } from 'astro/zod';
import { texto } from './esquemas-contenido.ts';

/** Nombre de archivo de un ejercicio: «Nodo.h», «ListaSimple.cpp», «main.cpp». */
export const NOMBRE_ARCHIVO_CPP = /^[A-Za-z][A-Za-z0-9_]{0,40}\.(h|cpp)$/;

const IDENTIFICADOR = /^[A-Za-z_][A-Za-z0-9_]{0,40}$/;
/** Nombre de operación: identificador, destructor («~Nodo») u operador («operator+»). */
const NOMBRE_OPERACION =
  /^(~?[A-Za-z_][A-Za-z0-9_]{0,40}|operator(\+|-|\*|\/|==|!=|<|>|<=|>=|=|<<|>>|\[\]|\(\)))$/;
/** Tipo de C++ tal como se escribe en el .h: «int», «Nodo*», «const Fraccion&», «T». */
const TIPO = /^[A-Za-z_][A-Za-z0-9_:<>, *&[\]]{0,59}$/;

const identificador = z.string().regex(IDENTIFICADOR, 'Identificador de C++ inválido.');
const tipoCpp = z.string().regex(TIPO, 'Tipo de C++ inválido.');
const visibilidad = z.enum(['+', '-', '#']);

const atributo = z.strictObject({
  visibilidad,
  nombre: identificador,
  tipo: tipoCpp,
  /** static: uno para toda la clase (en UML va subrayado). */
  estatico: z.literal(true).optional(),
});

const parametro = z.strictObject({ nombre: identificador, tipo: tipoCpp });

const operacion = z.strictObject({
  visibilidad,
  nombre: z.string().regex(NOMBRE_OPERACION, 'Nombre de operación inválido.'),
  parametros: z.array(parametro).max(8),
  /** Tipo devuelto; falta en constructores y destructores. */
  retorno: tipoCpp.optional(),
  /** Método const (no cambia el objeto): los getters. */
  consulta: z.literal(true).optional(),
  estatico: z.literal(true).optional(),
  /** Virtual pura («= 0»): la clase es abstracta. */
  abstracta: z.literal(true).optional(),
});

const clase = z.strictObject({
  nombre: identificador,
  /** Parámetro de plantilla («T») si la clase es genérica. */
  plantilla: identificador.optional(),
  atributos: z.array(atributo).max(20),
  operaciones: z.array(operacion).max(40),
});

const relacion = z.strictObject({
  tipo: z.enum(['composicion', 'agregacion', 'asociacion', 'dependencia', 'generalizacion']),
  /** En composición y agregación, el todo; en generalización, la clase hija. */
  desde: identificador,
  hasta: identificador,
  /** Nombre del extremo «hasta» (p. ej. el atributo «sig»). */
  rol: identificador.optional(),
  multiplicidadDesde: z
    .string()
    .regex(/^(\d+|\*|\d+\.\.(\d+|\*))$/)
    .optional(),
  multiplicidadHasta: z
    .string()
    .regex(/^(\d+|\*|\d+\.\.(\d+|\*))$/)
    .optional(),
});

export const esquemaUml = z
  .strictObject({
    clases: z.array(clase).min(1).max(8),
    relaciones: z.array(relacion).max(16),
  })
  .superRefine((uml, ctx) => {
    const nombres = new Set<string>();
    uml.clases.forEach((c, i) => {
      if (nombres.has(c.nombre)) {
        ctx.addIssue({ code: 'custom', path: ['clases', i, 'nombre'], message: 'Clase repetida.' });
      }
      nombres.add(c.nombre);
    });
    uml.relaciones.forEach((r, i) => {
      for (const extremo of ['desde', 'hasta'] as const) {
        if (!nombres.has(r[extremo])) {
          ctx.addIssue({
            code: 'custom',
            path: ['relaciones', i, extremo],
            message: `La clase «${r[extremo]}» no está en el diagrama.`,
          });
        }
      }
    });
  });

export type Uml = z.infer<typeof esquemaUml>;
export type ClaseUml = Uml['clases'][number];
export type OperacionUml = ClaseUml['operaciones'][number];
export type RelacionUml = Uml['relaciones'][number];

const caso = z.strictObject({
  /** Número del caso: casos/<id>.entrada.txt y casos/<id>.salida.txt. */
  id: z.string().regex(/^[1-9][0-9]?$/, 'El caso se numera 1, 2, 3…'),
  descripcion: texto(200),
  /** Caso de borde (vacío, un elemento, lleno, entrada inválida…). */
  borde: z.literal(true).optional(),
});

export const esquemaMetaEjercicio = z
  .strictObject({
    titulo: texto(100),
    nivel: z.enum(['basico', 'intermedio', 'examen', 'reto']),
    enunciado: texto(1000),
    /** Archivos en el orden de las pestañas; se compilan todos los .cpp. */
    archivos: z
      .array(z.string().regex(NOMBRE_ARCHIVO_CPP, 'Nombre de archivo inválido (ej.: «Nodo.h»).'))
      .min(2)
      .max(16),
    /** Lo que suelen pedir escribir en el examen: «Nodo» o «Nodo::getDato». */
    nucleo: z
      .array(z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*(::~?[A-Za-z_][A-Za-z0-9_]*)?$/))
      .min(1)
      .max(20),
    casos: z.array(caso).min(2, 'Hacen falta al menos 2 casos.').max(20),
    uml: esquemaUml,
  })
  .superRefine((meta, ctx) => {
    if (!meta.archivos.includes('main.cpp')) {
      ctx.addIssue({ code: 'custom', path: ['archivos'], message: 'Falta main.cpp.' });
    }
    if (new Set(meta.archivos).size !== meta.archivos.length) {
      ctx.addIssue({ code: 'custom', path: ['archivos'], message: 'Archivo repetido.' });
    }
    if (new Set(meta.casos.map((c) => c.id)).size !== meta.casos.length) {
      ctx.addIssue({ code: 'custom', path: ['casos'], message: 'Caso repetido.' });
    }
    if (!meta.casos.some((c) => c.borde === true)) {
      ctx.addIssue({
        code: 'custom',
        path: ['casos'],
        message: 'Al menos un caso debe ser de borde («borde»: true).',
      });
    }
    const clases = new Map(meta.uml.clases.map((c) => [c.nombre, c]));
    meta.nucleo.forEach((simbolo, i) => {
      const [nombreClase = '', miembro] = simbolo.split('::');
      const deClase = clases.get(nombreClase);
      const existe =
        deClase !== undefined &&
        (miembro === undefined || deClase.operaciones.some((o) => o.nombre === miembro));
      if (!existe) {
        ctx.addIssue({
          code: 'custom',
          path: ['nucleo', i],
          message: `«${simbolo}» no está en el diagrama de clases.`,
        });
      }
    });
  });

export type MetaEjercicio = z.infer<typeof esquemaMetaEjercicio>;

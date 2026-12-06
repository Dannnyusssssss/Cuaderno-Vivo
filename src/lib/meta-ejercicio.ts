// Esquema de meta.json: los datos de cada ejercicio de C++
// (cpp/<materia>/<unidad>/<ejercicio>/). Lo usan check-cpp (qué compilar y qué
// casos correr), el generador del diagrama de clases y el test que compara el
// diagrama con las declaraciones del .h.

import { z } from 'astro/zod';
import { texto } from './esquemas-contenido.ts';
import { NOMBRE_ARCHIVO_CPP } from './nombres-cpp.ts';

export { NOMBRE_ARCHIVO_CPP };

const IDENTIFICADOR = /^[A-Za-z_][A-Za-z0-9_]{0,40}$/;
/** Operadores que se pueden sobrecargar en los ejercicios (lista blanca). */
const OPERADORES = String.raw`operator(?:\+|-|\*|\/|==|!=|<|>|<=|>=|=|<<|>>|\[\]|\(\))`;
/** Nombre de operación: identificador, destructor («~Nodo») u operador («operator+»). */
const NOMBRE_OPERACION = new RegExp(String.raw`^(~?[A-Za-z_][A-Za-z0-9_]{0,40}|${OPERADORES})$`);
/**
 * Símbolo del núcleo de examen: una clase («Nodo»), un miembro («Nodo::getDato»,
 * «Nodo::~Nodo», «Fraccion::operator+») o una función libre, también un operador
 * («intercambiar», «operator<<»).
 */
export const SIMBOLO_NUCLEO = new RegExp(
  String.raw`^(?:[A-Za-z_][A-Za-z0-9_]*(?:::(?:~?[A-Za-z_][A-Za-z0-9_]*|${OPERADORES}))?|${OPERADORES})$`,
);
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

/** «1», «*», «0..1», «1..*», «0..10»; hasta 3 cifras por extremo. */
const MULTIPLICIDAD = /^(\d{1,3}|\*|\d{1,3}\.\.(\d{1,3}|\*))$/;
const multiplicidad = z.string().regex(MULTIPLICIDAD, 'Multiplicidad inválida (ej.: «0..1»).');

/** ¿El mínimo no pasa del máximo? «5..2» no; «0..*» y «3» sí. */
export function multiplicidadOrdenada(texto: string): boolean {
  const [minimo = '', maximo] = texto.split('..');
  return maximo === undefined || maximo === '*' || Number(minimo) <= Number(maximo);
}

/** Relaciones estructurales: la clase «desde» guarda un atributo (el rol) de la clase «hasta». */
export const RELACIONES_ESTRUCTURALES = ['composicion', 'agregacion', 'asociacion'] as const;

const relacion = z
  .strictObject({
    tipo: z.enum(['composicion', 'agregacion', 'asociacion', 'dependencia', 'generalizacion']),
    /** En composición y agregación, el todo; en generalización, la clase hija. */
    desde: identificador,
    hasta: identificador,
    /** Nombre del extremo «hasta»: el atributo de «desde» que la guarda (p. ej. «sig»). */
    rol: identificador.optional(),
    multiplicidadDesde: multiplicidad.optional(),
    multiplicidadHasta: multiplicidad.optional(),
  })
  .superRefine((r, ctx) => {
    for (const extremo of ['multiplicidadDesde', 'multiplicidadHasta'] as const) {
      const valor = r[extremo];
      // Un formato inválido ya lo informa la expresión regular.
      if (valor !== undefined && MULTIPLICIDAD.test(valor) && !multiplicidadOrdenada(valor)) {
        ctx.addIssue({
          code: 'custom',
          path: [extremo],
          message: 'El mínimo pasa del máximo.',
        });
      }
    }
    const estructural = (RELACIONES_ESTRUCTURALES as readonly string[]).includes(r.tipo);
    if (estructural) {
      if (r.rol === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['rol'],
          message: 'Falta el rol: el atributo de «desde» que guarda a «hasta».',
        });
      }
      if (r.multiplicidadHasta === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['multiplicidadHasta'],
          message: 'Falta la multiplicidad del extremo «hasta».',
        });
      }
    } else {
      for (const campo of ['rol', 'multiplicidadDesde', 'multiplicidadHasta'] as const) {
        if (r[campo] !== undefined) {
          ctx.addIssue({
            code: 'custom',
            path: [campo],
            message: 'La dependencia y la herencia no llevan rol ni multiplicidad.',
          });
        }
      }
    }
    // Composición: cada parte pertenece a un solo todo.
    if (
      r.tipo === 'composicion' &&
      r.multiplicidadDesde !== undefined &&
      !['1', '0..1'].includes(r.multiplicidadDesde)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['multiplicidadDesde'],
        message: 'En una composición el todo es «1» o «0..1».',
      });
    }
    if (r.tipo !== 'asociacion' && r.desde === r.hasta) {
      ctx.addIssue({
        code: 'custom',
        path: ['hasta'],
        message: 'Solo la asociación puede ser reflexiva.',
      });
    }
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
    /**
     * Ejemplo de la teoría (como «Primera victoria»): un main.cpp de pocas líneas
     * sin entrada, que se muestra y se compila pero no se pide escribir. Solo él
     * puede tener un único archivo, ningún núcleo y un solo caso.
     */
    ejemplo: z.literal(true).optional(),
    /** Archivos en el orden de las pestañas; se compilan todos los .cpp. */
    archivos: z
      .array(z.string().regex(NOMBRE_ARCHIVO_CPP, 'Nombre de archivo inválido (ej.: «Nodo.h»).'))
      .min(1)
      .max(16),
    /**
     * Lo que suelen pedir escribir en el examen: una clase («Nodo»), un método
     * («Nodo::getDato») o una función libre declarada en un .h («intercambiar»,
     * «operator<<»).
     */
    nucleo: z.array(z.string().regex(SIMBOLO_NUCLEO)).max(20),
    casos: z.array(caso).min(1).max(20),
    /** Diagrama de clases; falta solo si ningún .h declara una clase (ejercicios-cpp.ts). */
    uml: esquemaUml.optional(),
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
    if (meta.ejemplo === true) {
      // Un ejemplo es solo main.cpp, sin núcleo de examen, sin diagrama y con un caso.
      if (meta.archivos.length !== 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['archivos'],
          message: 'Un ejemplo es solo main.cpp.',
        });
      }
      if (meta.nucleo.length > 0) {
        ctx.addIssue({ code: 'custom', path: ['nucleo'], message: 'Un ejemplo no tiene núcleo.' });
      }
      if (meta.casos.length !== 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['casos'],
          message: 'Un ejemplo tiene un solo caso.',
        });
      }
      if (meta.uml !== undefined) {
        ctx.addIssue({ code: 'custom', path: ['uml'], message: 'Un ejemplo no tiene diagrama.' });
      }
      return;
    }
    if (meta.archivos.length < 2) {
      ctx.addIssue({
        code: 'custom',
        path: ['archivos'],
        message: 'Hacen falta al menos 2 archivos (solo un ejemplo es un main.cpp suelto).',
      });
    }
    if (meta.nucleo.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['nucleo'], message: 'Falta el núcleo de examen.' });
    }
    if (meta.casos.length < 2) {
      ctx.addIssue({ code: 'custom', path: ['casos'], message: 'Hacen falta al menos 2 casos.' });
    }
    if (!meta.casos.some((c) => c.borde === true)) {
      ctx.addIssue({
        code: 'custom',
        path: ['casos'],
        message: 'Al menos un caso debe ser de borde («borde»: true).',
      });
    }
    // «Clase::miembro» se comprueba aquí contra el diagrama; un nombre solo puede
    // ser también una función libre, y eso se comprueba con los .h (uml.ts).
    const clases = new Map((meta.uml?.clases ?? []).map((c) => [c.nombre, c]));
    meta.nucleo.forEach((simbolo, i) => {
      const [nombreClase = '', miembro] = simbolo.split('::');
      if (miembro === undefined) return;
      const deClase = clases.get(nombreClase);
      const existe = deClase?.operaciones.some((o) => o.nombre === miembro) === true;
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

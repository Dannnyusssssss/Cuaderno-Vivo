// Esquema propio de las unidades de Estadística y el temario de la materia
// (src/content/materias/estadistica.json): una unidad válida pasa, y cada forma
// de contenido inválido da el campo y un mensaje claro.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  construirTemarios,
  esquemaMateria,
  type Materia,
} from '../../src/lib/esquemas-contenido.ts';
import {
  crearEsquemaUnidadEstadistica,
  NOMBRE_FUNCION_R,
  RUTA_EJERCICIO_R,
} from '../../src/lib/estadistica/esquema-unidad.ts';

const RUTA_JSON = join(
  import.meta.dirname,
  '..',
  '..',
  'src',
  'content',
  'materias',
  'estadistica.json',
);
const datosReales = JSON.parse(readFileSync(RUTA_JSON, 'utf8')) as unknown;

function problemas(
  esquema: {
    safeParse: (d: unknown) => {
      success: boolean;
      error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] };
    };
  },
  datos: unknown,
): { campo: string; mensaje: string }[] {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return [];
  return (resultado.error?.issues ?? []).map((i) => ({
    campo: i.path.map(String).join('.'),
    mensaje: i.message,
  }));
}

/** El temario real, pero «abierto» (como quedará al publicar la primera unidad). */
function temarioAbierto(): Map<string, Materia> {
  const materia = esquemaMateria.parse(datosReales);
  return new Map([['estadistica', { ...materia, estado: 'abierta' as const }]]);
}

const quiz = Array.from({ length: 5 }, (_, i) => ({
  pregunta: `Pregunta ${String(i + 1)}`,
  opciones: ['a', 'b', 'c', 'd'],
  correcta: 0,
  explicacion: 'Porque sí, y las otras tientan por un motivo.',
}));

const PISTAS = { identifica: 'Datos y pedido.', planteo: 'La regla.', enR: 'La función.' };

const base = {
  materia: 'estadistica',
  unidad: '1.1',
  titulo: 'Análisis exploratorio de datos',
  subtemas: ['1.1.1', '1.1.2'],
  revisado: '2026-12-08',
  prerrequisitos: [],
  frase: 'Primero mira los datos; después resume.',
  idea: ['Una.', 'Dos.', 'Tres.'],
  funcionesR: [
    { funcion: 'mean', uso: 'Promedio muestral.' },
    { funcion: 'psych::describe', uso: 'Resumen completo de una variable.' },
  ],
  trampas: [
    { error: 'E1', explicacion: 'X' },
    { error: 'E2', explicacion: 'X' },
    { error: 'E3', explicacion: 'X' },
  ],
  papel: ['P1', 'P2'],
  quiz,
  propuestos: [{ ejercicio: 'estadistica/1-1/medidas-centrales', pistas: PISTAS }],
  recordar: ['R1', 'R2', 'R3', 'R4', 'R5'],
  tarjetas: Array.from({ length: 8 }, (_, i) => ({
    pregunta: `T${String(i)}`,
    respuesta: 'R',
  })),
};

const con = (cambios: Record<string, unknown>) => ({ ...structuredClone(base), ...cambios });

describe('temario de Estadística (JSON real)', () => {
  it('pasa el esquema de materias, sigue «en preparación» y lista las unidades del sílabo', () => {
    const materia = esquemaMateria.parse(datosReales);
    expect(materia.estado).toBe('en-preparacion');
    expect(materia.unidades.map((u) => u.numero)).toEqual([
      '1.1',
      '1.2',
      '2.1',
      '2.2',
      '2.3',
      '3.1',
      '3.2',
      '3.3',
      '3.4',
    ]);
    const subtemas = materia.unidades.flatMap((u) => u.subtemas.map((s) => s.numero));
    expect(subtemas).toHaveLength(37);
    expect(materia.unidades.find((u) => u.numero === '1.2')?.subtemas).toHaveLength(5);
  });

  it('construirTemarios lo incluye', () => {
    const temarios = construirTemarios({ './content/materias/estadistica.json': datosReales });
    expect(temarios.get('estadistica')?.unidades).toHaveLength(9);
  });

  it('no trae datos que no se publican', () => {
    const claves = Object.keys(datosReales as object);
    expect(claves).not.toContain('docente');
    expect(JSON.stringify(datosReales)).not.toMatch(/@|COMPLETAR/);
  });
});

describe('esquema de unidad de Estadística', () => {
  const esquema = crearEsquemaUnidadEstadistica(temarioAbierto());

  it('una unidad completa pasa', () => {
    expect(problemas(esquema, base)).toEqual([]);
  });

  it('con la materia real «en preparación», un solo error en «materia»', () => {
    const real = crearEsquemaUnidadEstadistica(
      construirTemarios({ './content/materias/estadistica.json': datosReales }),
    );
    expect(problemas(real, base)).toEqual([
      {
        campo: 'materia',
        mensaje: 'La materia está «en preparación»: no puede tener unidades publicadas.',
      },
    ]);
  });

  it('sin temario: lo dice en «materia»', () => {
    const vacio = crearEsquemaUnidadEstadistica(new Map());
    expect(problemas(vacio, base)[0]?.campo).toBe('materia');
  });

  it('rechaza otra materia', () => {
    expect(problemas(esquema, con({ materia: 'estructura-de-datos' }))[0]?.campo).toBe('materia');
  });

  it('subtemas: ajeno, faltante y repetido', () => {
    expect(problemas(esquema, con({ subtemas: ['1.1.1', '1.1.2', '1.2.1'] }))).toContainEqual({
      campo: 'subtemas.2',
      mensaje: 'El subtema «1.2.1» no está en el sílabo de la unidad 1.1.',
    });
    const falta = problemas(esquema, con({ subtemas: ['1.1.1'] }));
    expect(falta).toHaveLength(1);
    expect(falta[0]?.mensaje).toMatch(/^Falta el subtema del sílabo «1\.1\.2 /);
    expect(problemas(esquema, con({ subtemas: ['1.1.1', '1.1.1'] }))[0]?.mensaje).toBe(
      'Subtema repetido.',
    );
  });

  it('unidad fuera del sílabo y prerrequisito que no es anterior', () => {
    expect(problemas(esquema, con({ unidad: '4.1', subtemas: ['4.1.1'] }))).toEqual([
      { campo: 'unidad', mensaje: 'La unidad 4.1 no está en el sílabo de Estadística.' },
    ]);
    expect(
      problemas(
        esquema,
        con({
          unidad: '1.2',
          subtemas: ['1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5'],
          prerrequisitos: ['1.1', '2.1'],
        }),
      ),
    ).toEqual([
      {
        campo: 'prerrequisitos.1',
        mensaje: 'El prerrequisito «2.1» debe ser una unidad anterior del sílabo.',
      },
    ]);
  });

  it('funciones de R: las dos piezas o ninguna fallan; nombre inválido y repetido', () => {
    const ninguna = con({});
    delete (ninguna as Partial<typeof base>).funcionesR;
    expect(problemas(esquema, ninguna)[0]?.campo).toBe('funcionesR');
    expect(
      problemas(esquema, con({ sinFuncionesR: 'Esta unidad no usa R en absoluto.' }))[0]?.campo,
    ).toBe('funcionesR');
    expect(
      problemas(esquema, con({ funcionesR: [{ funcion: 'system("rm")', uso: 'x' }] }))[0]?.campo,
    ).toBe('funcionesR.0.funcion');
    expect(
      problemas(
        esquema,
        con({
          funcionesR: [
            { funcion: 'mean', uso: 'a' },
            { funcion: 'mean', uso: 'b' },
          ],
        }),
      ),
    ).toContainEqual({ campo: 'funcionesR.1.funcion', mensaje: 'Función repetida.' });
    const sinR = con({ sinFuncionesR: 'Unidad de solo teoría, sin código.' });
    delete (sinR as Partial<typeof base>).funcionesR;
    expect(problemas(esquema, sinR)).toEqual([]);
  });

  it('mínimos de la anatomía', () => {
    expect(problemas(esquema, con({ idea: ['Una.', 'Dos.'] }))[0]?.campo).toBe('idea');
    expect(problemas(esquema, con({ trampas: base.trampas.slice(0, 2) }))[0]?.campo).toBe(
      'trampas',
    );
    expect(problemas(esquema, con({ papel: ['P1'] }))[0]?.campo).toBe('papel');
    expect(problemas(esquema, con({ quiz: quiz.slice(0, 4) }))[0]?.campo).toBe('quiz');
    expect(problemas(esquema, con({ recordar: ['R1'] }))[0]?.campo).toBe('recordar');
    expect(problemas(esquema, con({ tarjetas: base.tarjetas.slice(0, 7) }))[0]?.campo).toBe(
      'tarjetas',
    );
    expect(problemas(esquema, con({ propuestos: [] }))[0]?.campo).toBe('propuestos');
  });

  it('campos de C++ o desconocidos no pasan', () => {
    expect(problemas(esquema, con({ chips: [] }))[0]?.mensaje).toMatch(/Campo desconocido/);
    expect(problemas(esquema, con({ practica: {} }))[0]?.mensaje).toMatch(/Campo desconocido/);
  });

  it('textos con «[COMPLETAR]» o caracteres invisibles no pasan', () => {
    expect(problemas(esquema, con({ frase: 'Dato [COMPLETAR]' }))[0]?.campo).toBe('frase');
    expect(problemas(esquema, con({ frase: 'Oculto‮texto' }))[0]?.campo).toBe('frase');
  });

  it('propuestos: ruta y las tres pistas', () => {
    expect(
      problemas(esquema, con({ propuestos: [{ ejercicio: '../cpp/x', pistas: PISTAS }] }))[0]
        ?.campo,
    ).toBe('propuestos.0.ejercicio');
    expect(
      problemas(
        esquema,
        con({
          propuestos: [
            { ejercicio: 'estadistica/1-1/a', pistas: { identifica: 'a', planteo: 'b' } },
          ],
        }),
      )[0]?.campo,
    ).toBe('propuestos.0.pistas.enR');
    expect(
      problemas(
        esquema,
        con({ propuestos: [{ ejercicio: 'estadistica/1-1/a', pistas: PISTAS, nivel: 'basico' }] }),
      )[0]?.mensaje,
    ).toMatch(/Campo desconocido/);
  });

  it('fórmulas de la hoja: opcionales, en la sintaxis de Mat', () => {
    const formulas = [{ expr: '\\bar{x} = \\frac{\\sum x}{n}', descripcion: 'Media muestral' }];
    expect(problemas(esquema, con({ formulas }))).toEqual([]);
    const mala = problemas(esquema, con({ formulas: [{ expr: '\\foo', descripcion: 'X' }] }));
    expect(mala[0]?.campo).toBe('formulas.0.expr');
    expect(mala[0]?.mensaje).toMatch(/comando desconocido/);
    expect(problemas(esquema, con({ formulas: [] }))[0]?.campo).toBe('formulas');
  });
});

describe('expresiones de nombres', () => {
  it('funciones de R', () => {
    for (const ok of ['mean', 'prop.table', 'psych::describe', 'is.na', '.f'])
      expect(NOMBRE_FUNCION_R.test(ok), ok).toBe(true);
    for (const mal of ['', '1x', 'a b', 'x(', 'a:::b', 'eval(parse())', 'a;b'])
      expect(NOMBRE_FUNCION_R.test(mal), mal).toBe(false);
  });

  it('rutas de ejercicio', () => {
    expect(RUTA_EJERCICIO_R.test('estadistica/1-2/binomial-defectos')).toBe(true);
    for (const mal of [
      'estadistica/1-2/../x',
      'estadistica/1.2/x',
      'cpp/1-2/x',
      'estadistica/1-2/X',
    ])
      expect(RUTA_EJERCICIO_R.test(mal), mal).toBe(false);
  });
});

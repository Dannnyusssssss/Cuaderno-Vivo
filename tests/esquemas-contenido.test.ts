// Esquemas del contenido: los datos reales de las materias, la unidad de prueba
// (tests/fixtures, no se publica) y cada forma de contenido inválido que debe
// detener el build con el campo y un mensaje claro.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { SITE } from '../src/config/site.ts';
import {
  construirTemarios,
  crearEsquemaUnidad,
  esEnlaceSeguro,
  esSubtemaDe,
  esquemaMateria,
  esquemaTrabajo,
  tieneCaracteresDeControl,
  type Materia,
} from '../src/lib/esquemas-contenido.ts';

const CARPETA_MATERIAS = join(import.meta.dirname, '..', 'src', 'content', 'materias');

function leerMaterias(): Record<string, unknown> {
  const archivos: Record<string, unknown> = {};
  for (const nombre of readdirSync(CARPETA_MATERIAS)) {
    archivos[`./content/materias/${nombre}`] = JSON.parse(
      readFileSync(join(CARPETA_MATERIAS, nombre), 'utf8'),
    ) as unknown;
  }
  return archivos;
}

interface Problema {
  readonly campo: string;
  readonly mensaje: string;
}

/** Problemas como los muestra Astro: «campo: mensaje». */
function problemas(
  esquema: {
    safeParse: (d: unknown) => {
      success: boolean;
      error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] };
    };
  },
  datos: unknown,
): Problema[] {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return [];
  return (resultado.error?.issues ?? []).map((i) => ({
    campo: i.path.map(String).join('.'),
    mensaje: i.message,
  }));
}

const clonar = <T>(valor: T): T => structuredClone(valor);

// ---------------------------------------------------------------------------

describe('materias (src/content/materias)', () => {
  const archivos = leerMaterias();

  it('hay un JSON por cada materia visible y ninguno más', () => {
    const slugs = Object.keys(archivos)
      .map((ruta) => /([^/]+)\.json$/.exec(ruta)?.[1])
      .sort();
    expect(slugs).toEqual([...SITE.materiasVisibles].sort());
  });

  it('cada JSON pasa el esquema', () => {
    for (const [ruta, datos] of Object.entries(archivos)) {
      expect(problemas(esquemaMateria, datos), ruta).toEqual([]);
    }
  });

  it('Estructura de Datos tiene las unidades y subtemas del sílabo ', () => {
    const temarios = construirTemarios(archivos);
    const ed = temarios.get('estructura-de-datos');
    expect(ed?.estado).toBe('abierta');
    const resumen = ed?.unidades.map((u) => [u.numero, u.subtemas.length]);
    expect(resumen).toEqual([
      ['0', 7],
      ['1.1', 5],
      ['1.2', 4],
      ['1.3', 3],
      ['1.4', 5],
      ['1.5', 4],
      ['2.1', 6],
      ['2.2', 2],
      ['2.3', 3],
      ['2.4', 3],
      ['2.5', 4],
      ['3.1', 5],
      ['3.2', 6],
    ]);
    // Solo la Unidad 0 está fuera del sílabo.
    expect(ed?.unidades.filter((u) => u.fueraDelSilabo === true).map((u) => u.numero)).toEqual([
      '0',
    ]);
  });

  it('las demás materias están «en preparación», sin unidades ni datos de ficha', () => {
    const temarios = construirTemarios(archivos);
    for (const [slug, materia] of temarios) {
      if (slug === 'estructura-de-datos') continue;
      // Estadística ya tiene su temario (lo prueba tests/estadistica/esquema-unidad.test.ts).
      if (slug === 'estadistica') continue;
      expect(materia.estado, slug).toBe('en-preparacion');
      expect(materia.unidades, slug).toEqual([]);
      expect(Object.keys(materia).sort(), slug).toEqual([
        'area',
        'estado',
        'nombre',
        'nombreCorto',
        'semestre',
        'tapa',
        'unidades',
      ]);
    }
  });

  it('semestre, área y tapa de cada materia', () => {
    const temarios = construirTemarios(archivos);
    const resumen = Object.fromEntries(
      [...temarios].map(([slug, m]) => [slug, [m.semestre, m.area, m.tapa, m.nombreCorto]]),
    );
    expect(resumen).toEqual({
      'estructura-de-datos': [3, 'computacion', 'petroleo', 'Estructura de Datos'],
      estadistica: [3, 'ciencias-exactas', 'mostaza', 'Estadística'],
      'metodos-numericos': [3, 'ciencias-exactas', 'ciruela', 'Métodos Numéricos'],
      'modelos-discretos': [3, 'computacion', 'vino', 'Modelos Discretos'],
      usabilidad: [4, 'computacion', 'terracota', 'Usabilidad'],
      'modelos-de-procesos': [4, 'computacion', 'verde-botella', 'Modelos de Procesos'],
    });
  });

  describe('rechaza', () => {
    const base = {
      nombre: 'Materia',
      nombreCorto: 'Materia',
      estado: 'abierta',
      semestre: 3,
      area: 'computacion',
      tapa: 'petroleo',
      unidades: [{ numero: '1.1', titulo: 'Uno', subtemas: [{ numero: '1.1.1', titulo: 'A' }] }],
    };

    /** La materia base sin uno de sus campos. */
    function sinCampo(campo: string): Record<string, unknown> {
      const copia: Record<string, unknown> = { ...base };
      Reflect.deleteProperty(copia, campo);
      return copia;
    }

    it('semestre fuera de rango, decimal o ausente', () => {
      for (const semestre of [0, 11]) {
        expect(problemas(esquemaMateria, { ...base, semestre })).toEqual([
          { campo: 'semestre', mensaje: 'El semestre va de 1 a 10.' },
        ]);
      }
      expect(problemas(esquemaMateria, { ...base, semestre: 3.5 })).toEqual([
        { campo: 'semestre', mensaje: 'Debe ser un número entero.' },
      ]);
      expect(problemas(esquemaMateria, { ...base, semestre: '3' })).toEqual([
        { campo: 'semestre', mensaje: 'Debe ser un número entero.' },
      ]);
      expect(problemas(esquemaMateria, sinCampo('semestre'))).toEqual([
        { campo: 'semestre', mensaje: 'Falta este campo (es obligatorio).' },
      ]);
    });

    it('(acepta los bordes: semestres 1 y 10, nombre corto de 22 caracteres)', () => {
      expect(problemas(esquemaMateria, { ...base, semestre: 1 })).toEqual([]);
      expect(problemas(esquemaMateria, { ...base, semestre: 10 })).toEqual([]);
      expect(problemas(esquemaMateria, { ...base, nombreCorto: 'x'.repeat(22) })).toEqual([]);
    });

    it('un área o una tapa desconocidas, con las opciones válidas', () => {
      expect(problemas(esquemaMateria, { ...base, area: 'Computación' })).toEqual([
        {
          campo: 'area',
          mensaje: 'Área desconocida: usa una de ciencias-exactas, computacion.',
        },
      ]);
      const [tapa] = problemas(esquemaMateria, { ...base, tapa: '#1F4E5F' });
      expect(tapa?.campo).toBe('tapa');
      expect(tapa?.mensaje).toMatch(/^Tapa desconocida: usa una de petroleo, mostaza, /);
      expect(problemas(esquemaMateria, sinCampo('tapa'))).toEqual([
        { campo: 'tapa', mensaje: 'Falta este campo (es obligatorio).' },
      ]);
      expect(problemas(esquemaMateria, sinCampo('area'))).toEqual([
        { campo: 'area', mensaje: 'Falta este campo (es obligatorio).' },
      ]);
      expect(problemas(esquemaMateria, { ...base, area: null })).toEqual([
        { campo: 'area', mensaje: 'Área desconocida: usa una de ciencias-exactas, computacion.' },
      ]);
    });

    it('un nombre corto largo, vacío o con un dato pendiente', () => {
      expect(
        problemas(esquemaMateria, { ...base, nombreCorto: 'Modelos Discretos para IS' }),
      ).toEqual([{ campo: 'nombreCorto', mensaje: 'Es demasiado largo (máximo 22 caracteres).' }]);
      expect(problemas(esquemaMateria, { ...base, nombreCorto: '   ' })).toEqual([
        { campo: 'nombreCorto', mensaje: 'No puede estar vacío.' },
      ]);
      expect(problemas(esquemaMateria, { ...base, nombreCorto: '[COMPLETAR]' })).toEqual([
        {
          campo: 'nombreCorto',
          mensaje:
            'Tiene un dato pendiente «[COMPLETAR]»: en un archivo público no va; si falta el dato, quita el campo.',
        },
      ]);
    });

    it('una materia abierta sin unidades', () => {
      expect(problemas(esquemaMateria, { ...base, unidades: [] })).toContainEqual({
        campo: 'unidades',
        mensaje: 'Una materia abierta necesita la lista de unidades del sílabo.',
      });
    });

    it('un subtema que no pertenece a su unidad y uno repetido', () => {
      const datos = clonar(base);
      datos.unidades[0]?.subtemas.push(
        { numero: '1.2.1', titulo: 'B' },
        { numero: '1.1.1', titulo: 'C' },
      );
      const lista = problemas(esquemaMateria, datos);
      expect(lista).toContainEqual({
        campo: 'unidades.0.subtemas.1.numero',
        mensaje: 'El subtema «1.2.1» no pertenece a la unidad 1.1.',
      });
      expect(lista).toContainEqual({
        campo: 'unidades.0.subtemas.2.numero',
        mensaje: 'Subtema repetido.',
      });
    });

    it('una unidad repetida', () => {
      const datos = clonar(base);
      const primera = datos.unidades[0];
      if (primera) datos.unidades.push(clonar(primera));
      expect(problemas(esquemaMateria, datos)).toContainEqual({
        campo: 'unidades.1.numero',
        mensaje: 'Unidad repetida.',
      });
    });

    it('un campo desconocido (objeto estricto) y el color, que vive en tokens.css', () => {
      expect(problemas(esquemaMateria, { ...base, docnte: 'X' })).toEqual([
        { campo: '', mensaje: 'Campo desconocido (¿mal escrito o de más?): «docnte».' },
      ]);
      expect(problemas(esquemaMateria, { ...base, color: '#1F4E5F' })).toHaveLength(1);
    });

    it('el nombre del docente (no se publica: no hay campo para él)', () => {
      expect(problemas(esquemaMateria, { ...base, docente: 'Nombre Apellido' })).toEqual([
        { campo: '', mensaje: 'Campo desconocido (¿mal escrito o de más?): «docente».' },
      ]);
    });

    it('un dato pendiente [COMPLETAR], créditos fuera de rango y números mal formados', () => {
      expect(
        problemas(esquemaMateria, { ...base, horario: '[COMPLETAR: horario]' })[0]?.campo,
      ).toBe('horario');
      expect(problemas(esquemaMateria, { ...base, creditos: 0 })[0]?.campo).toBe('creditos');
      expect(problemas(esquemaMateria, { ...base, creditos: 2.5 })[0]?.campo).toBe('creditos');
      const datos = clonar(base);
      if (datos.unidades[0]) datos.unidades[0].numero = '1.01';
      expect(problemas(esquemaMateria, datos).map((p) => p.campo)).toContain('unidades.0.numero');
    });
  });
});

// ---------------------------------------------------------------------------

describe('construirTemarios', () => {
  it('usa el nombre del archivo como slug y omite los JSON inválidos', () => {
    const temarios = construirTemarios({
      './content/materias/buena.json': {
        nombre: 'Buena',
        nombreCorto: 'Buena',
        estado: 'en-preparacion',
        semestre: 1,
        area: 'ciencias-exactas',
        tapa: 'mostaza',
        unidades: [],
      },
      'C:\\x\\mala.json': { nombre: '' },
    });
    expect([...temarios.keys()]).toEqual(['buena']);
  });
});

describe('esSubtemaDe', () => {
  it('exige exactamente un nivel más', () => {
    expect(esSubtemaDe('1.3.2', '1.3')).toBe(true);
    expect(esSubtemaDe('0.4', '0')).toBe(true);
    expect(esSubtemaDe('1.3', '1')).toBe(true);
    expect(esSubtemaDe('1.3.2', '1')).toBe(false);
    expect(esSubtemaDe('1.31', '1.3')).toBe(false);
    expect(esSubtemaDe('10.1', '1')).toBe(false);
  });
});

// ---------------------------------------------------------------------------

describe('unidades', () => {
  let temarios: Map<string, Materia>;
  let esquema: ReturnType<typeof crearEsquemaUnidad>;
  let valida: Record<string, unknown>;

  beforeAll(async () => {
    temarios = construirTemarios(leerMaterias());
    esquema = crearEsquemaUnidad(temarios);
    // Vite compila la fixture con la misma configuración del sitio (incluido el
    // plugin que hace cumplir el registro MDX) y expone su frontmatter.
    const modulo = (await import('./fixtures/contenido/unidad-completa.mdx')) as {
      frontmatter: Record<string, unknown>;
    };
    valida = modulo.frontmatter;
  });

  const con = (cambios: Record<string, unknown>) => ({ ...clonar(valida), ...cambios });
  const sin = (campo: string) =>
    Object.fromEntries(Object.entries(clonar(valida)).filter(([clave]) => clave !== campo));

  it('la unidad de prueba completa pasa', () => {
    expect(problemas(esquema, valida)).toEqual([]);
  });

  it('propuestos: obligatorios, con ruta válida, tres pistas por nivel y sin repetir', () => {
    const ejercicio = 'estructura-de-datos/00-bases/intercambio';
    const pistas = { papel: 'a', memoria: 'b', estructura: 'c' };
    const conPropuestos = (propuestos: unknown) => problemas(esquema, con({ propuestos }));
    expect(problemas(esquema, sin('propuestos'))).toEqual([
      { campo: 'propuestos', mensaje: 'Falta este campo (es obligatorio).' },
    ]);
    expect(conPropuestos([])[0]?.mensaje).toBe('Hace falta al menos un ejercicio propuesto.');
    // Las tres, con su nivel: ni lista suelta, ni una de menos, ni un nivel inventado.
    expect(conPropuestos([{ ejercicio, pistas: ['a', 'b', 'c'] }])[0]?.campo).toBe(
      'propuestos.0.pistas',
    );
    expect(conPropuestos([{ ejercicio, pistas: { papel: 'a', memoria: 'b' } }])[0]?.campo).toBe(
      'propuestos.0.pistas.estructura',
    );
    expect(conPropuestos([{ ejercicio, pistas: { ...pistas, solucion: 'd' } }])[0]?.campo).toBe(
      'propuestos.0.pistas',
    );
    expect(conPropuestos([{ ejercicio: '../secreto', pistas }])[0]?.campo).toBe(
      'propuestos.0.ejercicio',
    );
    expect(
      conPropuestos([
        { ejercicio, pistas },
        { ejercicio, pistas },
      ])[0]?.mensaje,
    ).toBe('Ejercicio propuesto repetido.');
    expect(conPropuestos([{ ejercicio, pistas, nivel: 'reto' }])[0]?.campo).toBe('propuestos.0');
    const nueve = Array.from({ length: 9 }, (_, i) => ({
      ejercicio: `estructura-de-datos/00-bases/ejercicio-${String(i)}`,
      pistas,
    }));
    expect(conPropuestos(nueve)[0]?.mensaje).toBe('Como mucho 8 ejercicios propuestos.');
    expect(
      conPropuestos([{ ejercicio, pistas: { ...pistas, memoria: 'x'.repeat(301) } }])[0]?.campo,
    ).toBe('propuestos.0.pistas.memoria');
    expect(conPropuestos([{ ejercicio, pistas }])).toEqual([]);
  });

  it('nucleo: opcional, solo ejercicios de la unidad, sin repetir ni sumar un propuesto', () => {
    const carpeta = 'estructura-de-datos/1-3-listas';
    const pistas = { papel: 'a', memoria: 'b', estructura: 'c' };
    const propuestos = [{ ejercicio: `${carpeta}/intercambio`, pistas }];
    const conNucleo = (nucleo: unknown) => problemas(esquema, con({ propuestos, nucleo }));
    expect(conNucleo([`${carpeta}/nodo-cadena`, `${carpeta}/arreglo-copia`])).toEqual([]);
    expect(conNucleo([])[0]?.mensaje).toContain('Quita «nucleo»');
    expect(conNucleo('nodo-cadena')[0]?.campo).toBe('nucleo');
    const varios = (n: number) => Array.from({ length: n }, (_, i) => `${carpeta}/e${String(i)}`);
    expect(conNucleo(varios(6))).toEqual([]);
    expect(conNucleo(varios(7))).toEqual([
      { campo: 'nucleo', mensaje: 'Como mucho 6 ejercicios además de los propuestos.' },
    ]);
    expect(conNucleo([`${carpeta}/nodo-cadena`, `${carpeta}/nodo-cadena`])).toEqual([
      { campo: 'nucleo.1', mensaje: 'Ejercicio repetido.' },
    ]);
    expect(conNucleo([`${carpeta}/intercambio`])).toEqual([
      { campo: 'nucleo.0', mensaje: 'Ya es un ejercicio propuesto: entra solo en la hoja.' },
    ]);
    // De otra unidad o de otra materia, aunque la ruta esté bien escrita.
    for (const ajena of [
      'estructura-de-datos/1-1-tda/fraccion',
      'estructura-de-datos/1-31-otra/nodo-cadena',
      'estadistica/1-3-listas/nodo-cadena',
    ]) {
      expect(conNucleo([ajena]), ajena).toEqual([
        { campo: 'nucleo.0', mensaje: `El ejercicio «${ajena}» no es de la unidad 1.3.` },
      ]);
    }
    // La carpeta de la Unidad 0 empieza con «00-».
    const enCero = (ruta: string) =>
      problemas(esquema, con({ unidad: '0', propuestos, nucleo: [ruta] })).filter((p) =>
        p.campo.startsWith('nucleo'),
      );
    expect(enCero('estructura-de-datos/00-bases/nodo-cadena')).toEqual([]);
    expect(enCero(`${carpeta}/nodo-cadena`)).toHaveLength(1);
    // Nada que salga de cpp/ ni que no sea una ruta de ejercicio.
    for (const mala of [
      '../../package.json',
      `${carpeta}/../../../package.json`,
      `${carpeta}/..`,
      `${carpeta}\\nodo-cadena`,
      `/${carpeta}/nodo-cadena`,
      `C:/${carpeta}/nodo-cadena`,
      `${carpeta}/nodo-cadena/`,
      `${carpeta}/nodo-cadena\n`,
      `${carpeta}/nodo-cadena\0`,
      `${carpeta}/%2e%2e`,
      'https://example.com/a/b',
      '',
      7,
      null,
      {},
    ]) {
      expect(conNucleo([mala])[0]?.campo, JSON.stringify(mala)).toBe('nucleo.0');
    }
  });

  it('propuestos: «antes» opcional, con sus cuatro respuestas y una figura conocida', () => {
    const ejercicio = 'estructura-de-datos/00-bases/intercambio';
    const pistas = { papel: 'a', memoria: 'b', estructura: 'c' };
    const antes = { entra: 'e', memoria: 'm', trampa: 't', dibujo: 'd', figura: 'intercambio' };
    const conAntes = (a: unknown) =>
      problemas(esquema, con({ propuestos: [{ ejercicio, pistas, antes: a }] }));
    expect(conAntes(antes)).toEqual([]);
    expect(conAntes({ ...antes, figura: 'otra' })[0]?.campo).toBe('propuestos.0.antes.figura');
    expect(conAntes({ ...antes, trampa: '' })[0]?.campo).toBe('propuestos.0.antes.trampa');
    expect(conAntes({ ...antes, entra: 'x'.repeat(241) })[0]?.campo).toBe(
      'propuestos.0.antes.entra',
    );
    expect(conAntes({ ...antes, extra: 'x' })[0]?.campo).toBe('propuestos.0.antes');
  });

  it('practica: obligatoria, con huecos (ruta y archivo válidos) y trazas del registro', () => {
    const huecos = [{ ejercicio: 'estructura-de-datos/00-bases/nodo-cadena', archivo: 'Nodo.cpp' }];
    const conPractica = (practica: unknown) => problemas(esquema, con({ practica }));
    expect(problemas(esquema, sin('practica'))).toEqual([
      { campo: 'practica', mensaje: 'Falta este campo (es obligatorio).' },
    ]);
    expect(conPractica({ huecos: [], trazas: ['nodo-cadena'] })[0]?.mensaje).toBe(
      'Hace falta al menos un código con huecos.',
    );
    expect(conPractica({ huecos, trazas: [] })[0]?.mensaje).toBe(
      'Hace falta al menos una traza a mano.',
    );
    expect(conPractica({ huecos, trazas: ['no-existe'] })).toEqual([
      { campo: 'practica.trazas.0', mensaje: 'Esa traza no está en el registro de trazas.' },
    ]);
    expect(conPractica({ huecos, trazas: ['nodo-cadena', 'nodo-cadena'] })[0]?.campo).toBe(
      'practica.trazas.1',
    );
    expect(
      conPractica({
        huecos: [{ ejercicio: '../../src', archivo: 'Nodo.cpp' }],
        trazas: ['nodo-cadena'],
      })[0]?.campo,
    ).toBe('practica.huecos.0.ejercicio');
    expect(
      conPractica({
        huecos: [{ ...huecos[0], archivo: 'Nodo.cpp.huecos' }],
        trazas: ['nodo-cadena'],
      })[0]?.campo,
    ).toBe('practica.huecos.0.archivo');
    expect(conPractica({ huecos, trazas: ['nodo-cadena'], extra: 1 })[0]?.campo).toBe('practica');
  });

  it('practica: hasta 4 códigos con huecos y 3 «Encuentra el bug» (uno por clase de la 1.3)', () => {
    const conPractica = (practica: unknown) => problemas(esquema, con({ practica }));
    const huecos = (n: number) =>
      Array.from({ length: n }, (_, i) => ({
        ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
        archivo: `Clase${String(i)}.cpp`,
      }));
    const bug = (i: number) => ({
      ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
      archivo: `Clase${String(i)}.cpp`,
      desde: 1,
      hasta: 6,
      titulo: 'Un bug',
      pregunta: '¿Qué línea falla?',
      causa: 'La causa.',
      lineas: [{ linea: 1, que: 'Es correcta.' }],
    });
    const bugs = (n: number) => Array.from({ length: n }, (_, i) => bug(i));
    expect(conPractica({ huecos: huecos(4), trazas: ['nodo-cadena'], bugs: bugs(3) })).toEqual([]);
    expect(conPractica({ huecos: huecos(5), trazas: ['nodo-cadena'] })).toEqual([
      { campo: 'practica.huecos', mensaje: 'Como mucho 4 códigos con huecos.' },
    ]);
    expect(conPractica({ huecos: huecos(1), trazas: ['nodo-cadena'], bugs: bugs(4) })).toEqual([
      { campo: 'practica.bugs', mensaje: 'Como mucho 3 «Encuentra el bug».' },
    ]);
  });

  it('practica: dos «Encuentra el bug» del mismo archivo solo si el segundo es «fallo: 2»', () => {
    const conPractica = (practica: unknown) => problemas(esquema, con({ practica }));
    const bug = {
      ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
      archivo: 'Clase.cpp',
      desde: 1,
      hasta: 6,
      titulo: 'Un bug',
      pregunta: '¿Qué línea falla?',
      causa: 'La causa.',
      lineas: [{ linea: 1, que: 'Es correcta.' }],
    };
    const huecos = [{ ejercicio: bug.ejercicio, archivo: 'Clase.cpp' }];
    const base = { huecos, trazas: ['nodo-cadena'] };
    expect(conPractica({ ...base, bugs: [bug, { ...bug, fallo: 2 }] })).toEqual([]);
    // El aviso va en el segundo, el que repite.
    const repetido = {
      campo: 'practica.bugs.1',
      mensaje: '«Encuentra el bug» repetido (va uno por archivo de fallo: .bug o .bug2).',
    };
    expect(conPractica({ ...base, bugs: [bug, bug] })).toEqual([repetido]);
    expect(
      conPractica({
        ...base,
        bugs: [
          { ...bug, fallo: 2 },
          { ...bug, fallo: 2 },
        ],
      }),
    ).toEqual([repetido]);
    expect(conPractica({ ...base, bugs: [{ ...bug, fallo: 1 }] })[0]?.campo).toBe(
      'practica.bugs.0.fallo',
    );
    expect(conPractica({ ...base, bugs: [{ ...bug, fallo: 3 }] })[0]?.mensaje).toBe(
      'El segundo fallo de un archivo se marca con «fallo: 2».',
    );
  });

  it('falta la frase → campo «frase»', () => {
    const lista = problemas(esquema, sin('frase'));
    expect(lista).toHaveLength(1);
    expect(lista[0]?.campo).toBe('frase');
  });

  it('falta un campo → mensaje propio en español (no «Required»)', () => {
    expect(problemas(esquema, sin('frase'))).toEqual([
      { campo: 'frase', mensaje: 'Falta este campo (es obligatorio).' },
    ]);
    expect(problemas(esquema, con({ frase: 12 }))).toEqual([
      { campo: 'frase', mensaje: 'Debe ser un texto.' },
    ]);
    expect(problemas(esquema, sin('tarjetas'))).toEqual([
      { campo: 'tarjetas', mensaje: 'Falta este campo (es obligatorio).' },
    ]);
  });

  it('los tres problemas del criterio del hito salen juntos, en una sola pasada', () => {
    const datos = {
      ...sin('frase'),
      subtemas: ['1.3.1', '1.3.3'],
      tarjetas: (valida['tarjetas'] as unknown[]).slice(0, 7),
    };
    expect(problemas(esquema, datos)).toEqual([
      { campo: 'frase', mensaje: 'Falta este campo (es obligatorio).' },
      { campo: 'tarjetas', mensaje: 'Hacen falta al menos 8 tarjetas de repaso.' },
      { campo: 'subtemas', mensaje: 'Falta el subtema del sílabo «1.3.2 Operaciones básicas».' },
    ]);
  });

  it('falta un subtema del sílabo → lo nombra', () => {
    expect(problemas(esquema, con({ subtemas: ['1.3.1', '1.3.3'] }))).toEqual([
      { campo: 'subtemas', mensaje: 'Falta el subtema del sílabo «1.3.2 Operaciones básicas».' },
    ]);
  });

  it('menos de 8 tarjetas → campo «tarjetas»', () => {
    const tarjetas = (valida['tarjetas'] as unknown[]).slice(0, 7);
    expect(problemas(esquema, con({ tarjetas }))).toEqual([
      { campo: 'tarjetas', mensaje: 'Hacen falta al menos 8 tarjetas de repaso.' },
    ]);
  });

  it('un subtema ajeno o repetido', () => {
    const lista = problemas(
      esquema,
      con({ subtemas: ['1.3.1', '1.3.2', '1.3.3', '1.4.1', '1.3.1'] }),
    );
    expect(lista).toContainEqual({
      campo: 'subtemas.3',
      mensaje: 'El subtema «1.4.1» no está en el sílabo de la unidad 1.3.',
    });
    expect(lista).toContainEqual({ campo: 'subtemas.4', mensaje: 'Subtema repetido.' });
  });

  it('una unidad que no está en el sílabo', () => {
    expect(problemas(esquema, con({ unidad: '1.9' }))).toEqual([
      { campo: 'unidad', mensaje: 'La unidad 1.9 no está en el sílabo de Estructura de Datos.' },
    ]);
  });

  it('prerrequisitos que no son unidades anteriores', () => {
    const lista = problemas(esquema, con({ prerrequisitos: ['0', '1.3', '2.1', '0'] }));
    expect(lista.map((p) => p.campo).sort()).toEqual([
      'prerrequisitos.1',
      'prerrequisitos.2',
      'prerrequisitos.3',
    ]);
    expect(lista).toContainEqual({ campo: 'prerrequisitos.3', mensaje: 'Prerrequisito repetido.' });
  });

  it('una materia desconocida o «en preparación»: un solo error, sin mensajes engañosos', () => {
    expect(problemas(esquema, con({ materia: 'quimica' }))).toEqual([
      {
        campo: 'materia',
        mensaje:
          'Materia desconocida: usa una de estructura-de-datos, estadistica, metodos-numericos, modelos-discretos, usabilidad, modelos-de-procesos.',
      },
    ]);
    expect(problemas(esquema, con({ materia: 'metodos-numericos' }))).toEqual([
      {
        campo: 'materia',
        mensaje: 'La materia está «en preparación»: no puede tener unidades publicadas.',
      },
    ]);
  });

  it('la idea fuera de 3 a 5 líneas y «recordar» fuera de 5 a 10', () => {
    expect(problemas(esquema, con({ idea: ['Una.', 'Dos.'] }))[0]?.campo).toBe('idea');
    expect(problemas(esquema, con({ idea: ['1', '2', '3', '4', '5', '6'] }))[0]?.campo).toBe(
      'idea',
    );
    expect(problemas(esquema, con({ recordar: ['1', '2', '3', '4'] }))[0]?.campo).toBe('recordar');
  });

  it('menos de 3 trampas, de 2 consejos de papel o de 5 preguntas', () => {
    const recortar = (campo: string, n: number) =>
      problemas(esquema, con({ [campo]: (valida[campo] as unknown[]).slice(0, n) }))[0]?.campo;
    expect(recortar('trampas', 2)).toBe('trampas');
    expect(recortar('papel', 1)).toBe('papel');
    expect(recortar('quiz', 4)).toBe('quiz');
  });

  it('preguntas del quiz mal formadas', () => {
    const quiz = clonar(valida['quiz']) as Record<string, unknown>[];
    const primera = { ...quiz[0] };
    const variantes = [
      { ...primera, opciones: ['a', 'b', 'c'] },
      { ...primera, correcta: 4 },
      { ...primera, opciones: ['a', 'b', 'A ', 'c'] },
      { ...primera, explicacion: undefined },
    ];
    const campos = variantes.map(
      (v) => problemas(esquema, con({ quiz: [v, ...quiz.slice(1)] }))[0]?.campo,
    );
    expect(campos).toEqual([
      'quiz.0.opciones',
      'quiz.0.correcta',
      'quiz.0.opciones.2',
      'quiz.0.explicacion',
    ]);
  });

  it('chips: o los chips o «sinChips» con motivo, sin repetir', () => {
    expect(problemas(esquema, sin('chips'))[0]?.campo).toBe('chips');
    expect(
      problemas(esquema, con({ sinChips: 'La unidad no tiene un algoritmo que medir.' }))[0]?.campo,
    ).toBe('chips');
    const sinChips = { ...sin('chips'), sinChips: 'La unidad no tiene un algoritmo que medir.' };
    expect(problemas(esquema, sinChips)).toEqual([]);
    const repetidos = [
      { tipo: 'memoria', valor: 'O(n)' },
      { tipo: 'memoria', valor: 'O(1)' },
    ];
    expect(problemas(esquema, con({ chips: repetidos }))[0]?.campo).toBe('chips.1');
    expect(problemas(esquema, con({ chips: [{ tipo: 'memoria', valor: 'n' }] }))[0]?.campo).toBe(
      'chips.0.valor',
    );
  });

  it('sinBloqueVivo necesita un motivo de verdad', () => {
    expect(problemas(esquema, con({ sinBloqueVivo: 'No.' }))[0]?.campo).toBe('sinBloqueVivo');
    expect(
      problemas(esquema, con({ sinBloqueVivo: 'Es una unidad de lectura sobre el método.' })),
    ).toEqual([]);
  });

  it('un campo mal escrito (objeto estricto)', () => {
    const lista = problemas(esquema, { ...sin('tarjetas'), tarjeta: valida['tarjetas'] });
    expect(lista.map((p) => p.campo).sort()).toEqual(['', 'tarjetas']);
  });

  it('tarjetas repetidas', () => {
    const tarjetas = clonar(valida['tarjetas']) as unknown[];
    tarjetas.push(tarjetas[0]);
    expect(problemas(esquema, con({ tarjetas }))).toEqual([
      { campo: 'tarjetas.8.pregunta', mensaje: 'Tarjeta repetida.' },
    ]);
  });

  it('textos con [COMPLETAR], vacíos o con caracteres invisibles', () => {
    expect(problemas(esquema, con({ frase: 'La frase es [COMPLETAR].' }))[0]?.campo).toBe('frase');
    expect(problemas(esquema, con({ titulo: '   ' }))[0]?.campo).toBe('titulo');
    const separador = String.fromCharCode(0x2028);
    expect(problemas(esquema, con({ titulo: `Lis${separador}tas` }))[0]?.campo).toBe('titulo');
  });

  it('la fecha de revisión: AAAA-MM-DD, con o sin comillas', () => {
    expect(problemas(esquema, con({ revisado: '2026-11-29' }))).toEqual([]);
    expect(problemas(esquema, con({ revisado: '29/11/2026' }))[0]?.campo).toBe('revisado');
    expect(problemas(esquema, con({ revisado: '2026-02-30' }))[0]?.campo).toBe('revisado');
    expect(problemas(esquema, con({ revisado: '2026-02-30T00:00:00.000Z' }))[0]?.campo).toBe(
      'revisado',
    );
    expect(problemas(esquema, con({ revisado: '2026-11-29T00:00:00.000Z' }))).toEqual([]);
  });

  it('devuelve la fecha como Date', () => {
    const resultado = esquema.safeParse(con({ revisado: '2026-11-29' }));
    expect(resultado.success && resultado.data.revisado.toISOString()).toBe(
      '2026-11-29T00:00:00.000Z',
    );
  });
});

// ---------------------------------------------------------------------------

describe('trabajos', () => {
  const trabajo = {
    titulo: 'Simulador de pilas',
    materia: 'estructura-de-datos',
    fecha: '2026-11-29',
    descripcion: 'Un simulador hecho para la clase.',
    aprendido: 'A separar la lógica de la interfaz.',
    enlaces: [{ texto: 'Código', url: 'https://example.com/pilas' }],
  };

  it('un trabajo válido pasa', () => {
    expect(problemas(esquemaTrabajo, trabajo)).toEqual([]);
  });

  it('rechaza enlaces que no son https completos o llevan credenciales', () => {
    for (const url of [
      'http://example.com',
      // Armado por partes: el literal entero lo marca la regla no-script-url.
      ['javascript', 'alert(1)'].join(':'),
      '//example.com',
      '/ruta',
      // Credenciales falsas armadas por partes, como en tests/scripts.test.ts:
      // el literal entero lo marca check-secrets.
      ['https://usuario', 'clave@example.com'].join(':'),
      'data:text/html,hola',
    ]) {
      expect(
        problemas(esquemaTrabajo, { ...trabajo, enlaces: [{ texto: 'X', url }] })[0]?.campo,
        url,
      ).toBe('enlaces.0.url');
    }
  });

  it('rechaza una materia desconocida', () => {
    expect(problemas(esquemaTrabajo, { ...trabajo, materia: 'quimica' })[0]?.campo).toBe('materia');
  });
});

describe('ayudantes', () => {
  it('esEnlaceSeguro', () => {
    expect(esEnlaceSeguro('https://example.com/a?b=c')).toBe(true);
    expect(esEnlaceSeguro('HTTPS://EXAMPLE.COM')).toBe(true);
    expect(esEnlaceSeguro('https:example.com')).toBe(false);
    expect(esEnlaceSeguro('ftp://example.com')).toBe(false);
    expect(esEnlaceSeguro('no es una url')).toBe(false);
  });

  it('tieneCaracteresDeControl', () => {
    expect(tieneCaracteresDeControl('Texto normal, con tildes: ñ á ü.')).toBe(false);
    for (const codigo of [
      0x00, 0x09, 0x0a, 0x1b, 0x7f, 0x85, 0x9f, 0x200b, 0x200f, 0x2028, 0x2029, 0x202e, 0x2066,
      0x2069, 0xfeff,
    ]) {
      expect(
        tieneCaracteresDeControl(`a${String.fromCharCode(codigo)}b`),
        codigo.toString(16),
      ).toBe(true);
    }
  });
});

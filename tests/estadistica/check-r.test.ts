// check:r sin depender de R: estructura de los ejercicios, meta.json, revisión
// estática de los scripts, comparación de salidas y la elección de Rscript. Si R
// está instalado, además corre el ejercicio de prueba (tests/fixtures/r-ejercicios).

import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  casosDistribuciones,
  casosMuestrales,
  coinciden,
  generador,
  localizarRscript,
  muestrasCalculadora,
  muestrasDescriptivas,
  normalizarSalida,
  primeraDiferencia,
  pruebaCalculadora,
  pruebaDiferencial,
  verificarDatosR,
  verificarEjercicioR,
} from '../../scripts/lib/r.ts';
import {
  archivosDescargables,
  listarEjerciciosR,
  revisarCarpetaR,
  revisarScriptR,
  csvDeLaUnidad,
  listarUnidadesConDatos,
  revisarCarpetaDatos,
  validarMetaR,
} from '../../src/lib/estadistica/ejercicios-r.ts';

const FIXTURE = join(import.meta.dirname, '..', 'fixtures', 'r-ejercicios');
const RUTA = 'estadistica/1-1/tiempos-espera';
const UNIDAD = 'estadistica/1-1';

const temporales: string[] = [];
afterAll(() => {
  for (const t of temporales) rmSync(t, { recursive: true, force: true });
});

/** Copia del fixture en una carpeta temporal, para romperla a propósito. */
function copia(): string {
  const raiz = mkdtempSync(join(tmpdir(), 'cuaderno-r-test-'));
  temporales.push(raiz);
  cpSync(FIXTURE, raiz, { recursive: true });
  return raiz;
}

describe('estructura de los ejercicios', () => {
  it('lista los ejercicios y sus descargables', () => {
    expect(listarEjerciciosR(FIXTURE)).toEqual(['estadistica/1-1/rango-notas', RUTA]);
    expect(archivosDescargables(RUTA, FIXTURE)).toEqual(['script.R', 'tiempos.csv']);
    expect(listarEjerciciosR(join(FIXTURE, 'no-existe'))).toEqual([]);
  });

  it('la carpeta del fixture es válida', () => {
    expect(revisarCarpetaR(RUTA, FIXTURE)).toEqual([]);
  });

  it('rechaza archivos de más, faltantes o con nombre inválido', () => {
    const raiz = copia();
    const dir = join(raiz, 'r', RUTA);
    writeFileSync(join(dir, 'notas.txt'), 'x');
    writeFileSync(join(dir, 'Datos.CSV'), 'x');
    rmSync(join(dir, 'salida.txt'));
    const errores = revisarCarpetaR(RUTA, raiz);
    expect(errores).toContain('falta salida.txt.');
    expect(errores).toContain('archivo no permitido «notas.txt».');
    expect(errores).toContain('archivo no permitido «Datos.CSV».');
  });

  it('rechaza archivos demasiado grandes o con caracteres invisibles', () => {
    const raiz = copia();
    const dir = join(raiz, 'r', RUTA);
    writeFileSync(join(dir, 'grande.csv'), 'x'.repeat(200_001));
    writeFileSync(join(dir, 'oculto.csv'), 'a\u202Eb');
    const errores = revisarCarpetaR(RUTA, raiz);
    expect(errores).toContain('«grande.csv» supera 200000 bytes.');
    expect(errores).toContain('«oculto.csv» tiene caracteres de control o invisibles.');
  });
});

describe('meta.json', () => {
  const valido = { titulo: 'T', nivel: 'basico', enunciado: 'E', paquetes: ['psych'] };

  it('acepta uno válido (paquetes opcional)', () => {
    expect(validarMetaR(valido).errores).toEqual([]);
    expect(validarMetaR({ titulo: 'T', nivel: 'basico', enunciado: 'E' }).meta?.paquetes).toEqual(
      [],
    );
  });

  it('rechaza campos desconocidos, niveles y paquetes fuera de lista', () => {
    expect(validarMetaR({ ...valido, autor: 'x' }).errores[0]).toMatch(/campos desconocidos autor/);
    expect(validarMetaR({ ...valido, nivel: 'facil' }).errores[0]).toMatch(/«nivel»/);
    expect(validarMetaR({ ...valido, paquetes: ['ISLR'] }).errores[0]).toMatch(/solo admite psych/);
    expect(validarMetaR({ ...valido, titulo: '' }).errores[0]).toMatch(/«titulo»/);
    expect(validarMetaR({ ...valido, enunciado: 'Dato [COMPLETAR]' }).errores[0]).toMatch(
      /pendiente/,
    );
    expect(validarMetaR([]).errores).toEqual(['meta.json: debe ser un objeto.']);
  });
});

describe('revisión estática de script.R', () => {
  it('un script normal pasa', () => {
    expect(
      revisarScriptR(
        'x <- read.csv("datos.csv")$v\nmean(x)\nlibrary(psych)\ndescribe(x)\nstats::sd(x) # url( en comentario\n',
        ['psych'],
      ),
    ).toEqual([]);
  });

  const prohibidos: [string, RegExp][] = [
    ['install.packages("x")', /instalar paquetes/],
    ['download.file("a", "b")', /usar la red/],
    ['read.csv("https://x.org/d.csv")', /usar la red/],
    ['con <- url("x")', /usar la red/],
    ['system("dir")', /llamar al sistema/],
    ['system2("ls")', /llamar al sistema/],
    ['shell.exec("a")', /llamar al sistema/],
    ['setwd("..")', /cambiar de carpeta/],
    ['source("otro.R")', /cargar código/],
    ['unlink("a")', /tocar archivos/],
    ['eval(parse(text = "1"))', /ejecutar texto/],
    ['Sys.getenv("HOME")', /leer el entorno/],
    ['library(ISLR)', /paquete no declarado «ISLR»/],
    ['ISLR::Auto', /paquete no declarado «ISLR»/],
    ['base:::f', /funciones internas/],
  ];
  it.each(prohibidos)('%s', (linea, motivo) => {
    const errores = revisarScriptR(`x <- 1\n${linea}\n`, []);
    expect(errores.join('\n')).toMatch(motivo);
    expect(errores[0]).toMatch(/^script\.R:2:/);
  });

  it('psych sin declarar en meta.json no pasa', () => {
    expect(revisarScriptR('psych::describe(1:3)', [])[0]).toMatch(/«psych»/);
  });
});

describe('comparación de salidas', () => {
  it('normaliza finales de línea y espacios al final', () => {
    expect(normalizarSalida('[1] 2  \r\n[1] 3\r\n\r\n')).toBe('[1] 2\n[1] 3');
  });

  it('señala la primera línea distinta', () => {
    expect(primeraDiferencia('[1] 2\n[1] 3\n', '[1] 2\r\n[1] 3\r\n')).toBeNull();
    expect(primeraDiferencia('[1] 2\n[1] 3', '[1] 2\n[1] 4')).toBe(
      'línea 2: esperada «[1] 3», obtenida «[1] 4»',
    );
    expect(primeraDiferencia('[1] 2', '[1] 2\n[1] 9')).toMatch(/esperada «\(nada\)»/);
  });

  it('tolerancia del diferencial', () => {
    expect(coinciden(1, 1 + 1e-12, false)).toBe(true);
    expect(coinciden(1, 1 + 1e-7, false)).toBe(false);
    expect(coinciden(1e-300, 0, false)).toBe(true);
    expect(coinciden(3, 3, true)).toBe(true);
    expect(coinciden(3, 4, true)).toBe(false);
    expect(coinciden(Number.NaN, Number.NaN, false)).toBe(true);
    expect(coinciden(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, false)).toBe(true);
  });

  it('casos y muestras reproducibles (misma semilla, mismos casos)', () => {
    expect(generador(1)()).toBe(generador(1)());
    expect(casosDistribuciones(40)).toEqual(casosDistribuciones(40));
    expect(muestrasDescriptivas(5)).toEqual(muestrasDescriptivas(5));
    expect(new Set(casosDistribuciones(19).map((c) => c.funcion)).size).toBe(19);
  });
});

describe('Rscript', () => {
  it('RSCRIPT debe ser un Rscript que exista', () => {
    expect(localizarRscript({ RSCRIPT: 'C:\\Windows\\System32\\cmd.exe' })).toBeInstanceOf(Error);
    expect(localizarRscript({ RSCRIPT: 'C:\\no-existe\\Rscript.exe' })).toBeInstanceOf(Error);
  });

  const rscript = localizarRscript();
  const hayR = !(rscript instanceof Error);

  it.skipIf(!hayR)('con R: el ejercicio de prueba da su salida', () => {
    expect(verificarEjercicioR(RUTA, rscript as string, FIXTURE)).toEqual([]);
  });

  it.skipIf(!hayR)('con R: una salida distinta o un warning fallan', () => {
    const raiz = copia();
    const dir = join(raiz, 'r', RUTA);
    writeFileSync(join(dir, 'salida.txt'), '[1] 0\n');
    expect(verificarEjercicioR(RUTA, rscript as string, raiz)[0]).toMatch(/no coincide/);
    writeFileSync(join(dir, 'script.R'), 'as.integer("a")\n');
    expect(verificarEjercicioR(RUTA, rscript as string, raiz)[0]).toMatch(/error \(o un warning\)/);
  });

  it.skipIf(!hayR)('con R: la calculadora da lo mismo que el código R que muestra', () => {
    const muestras = muestrasCalculadora(4);
    expect(muestras).toEqual(muestrasCalculadora(4));
    expect(muestras.length).toBe(10);
    const { comparados, discrepancias } = pruebaCalculadora(rscript as string, muestras);
    expect(discrepancias).toEqual([]);
    expect(comparados).toBe(10 * 14 + 2);
  });

  it.skipIf(!hayR)('con R: t, χ² y F dan lo mismo, y un error de 1e-7 en cualquiera se ve', () => {
    const casos = casosMuestrales(180);
    expect(casos).toEqual(casosMuestrales(180));
    expect(new Set(casos.map((c) => c.funcion)).size).toBe(9);
    const muestras = muestrasDescriptivas(1);
    expect(pruebaDiferencial(rscript as string, casos, muestras).discrepancias).toEqual([]);
    // Donde el valor es 0 o infinito, multiplicarlo no lo cambia; en qf cerca de 0 la
    // referencia de R está redondeada, y de eso se ocupa el caso de vuelta con pf.
    const alterables = casos.filter(
      (c) => c.funcion !== 'qf' && Number.isFinite(c.motor) && Math.abs(c.motor) > 1e-290,
    );
    const alterados = alterables.map((c) => ({ ...c, motor: c.motor * (1 + 1e-7) }));
    const { discrepancias } = pruebaDiferencial(rscript as string, alterados, muestras);
    expect(alterados.length).toBeGreaterThan(2500);
    expect(discrepancias).toHaveLength(alterados.length);

    // Un qf con error de 1e-6 lo delata el pf de vuelta, que va justo detrás de cada qf.
    const vueltas = casos.flatMap((c, i) => {
      const vuelta = casos[i + 1];
      if (c.funcion !== 'qf' || vuelta === undefined) return [];
      expect(vuelta.funcion).toBe('pf');
      expect(vuelta.args[0]).toBe(c.motor);
      return [{ ...vuelta, args: [c.motor * (1 + 1e-6), ...vuelta.args.slice(1)] }];
    });
    expect(vueltas.length).toBeGreaterThan(700);
    expect(pruebaDiferencial(rscript as string, vueltas, muestras).discrepancias).toHaveLength(
      vueltas.length,
    );
  });

  it.skipIf(!hayR)('con R: los CSV de los ejercicios son los que genera _datos/generar.R', () => {
    expect(verificarDatosR(UNIDAD, rscript as string, FIXTURE)).toEqual({
      errores: [],
      comprobados: 1,
    });
  });

  it.skipIf(!hayR)('con R: un CSV editado a mano o que no se genera falla', () => {
    const raiz = copia();
    const dir = join(raiz, 'r', RUTA);
    writeFileSync(join(dir, 'tiempos.csv'), 'minutos\n12\n99\n');
    writeFileSync(join(dir, 'otros.csv'), 'x\n1\n');
    const { errores } = verificarDatosR(UNIDAD, rscript as string, raiz);
    expect(errores).toContain(
      `${RUTA}/tiempos.csv no coincide con lo que genera generar.R (¿datos editados a mano?).`,
    );
    expect(errores).toContain(`${RUTA}/otros.csv no lo genera _datos/generar.R.`);
  });
});

describe('carpeta de datos', () => {
  it('lista las unidades con datos y los CSV de cada ejercicio', () => {
    expect(listarUnidadesConDatos(FIXTURE)).toEqual([UNIDAD]);
    expect(csvDeLaUnidad(UNIDAD, FIXTURE)).toEqual(new Map([['tiempos.csv', [RUTA]]]));
    expect(revisarCarpetaDatos(UNIDAD, FIXTURE)).toEqual([]);
  });

  it('solo generar.R, con su semilla y sin llamadas prohibidas', () => {
    const raiz = copia();
    const dir = join(raiz, 'r', UNIDAD, '_datos');
    writeFileSync(join(dir, 'notas.txt'), 'x');
    writeFileSync(join(dir, 'generar.R'), 'write.csv(data.frame(a = 1), "a.csv")\n');
    const errores = revisarCarpetaDatos(UNIDAD, raiz);
    expect(errores).toContain('_datos: archivo no permitido «notas.txt».');
    expect(errores.join(' ')).toMatch(/fijar la semilla/);
  });

  it.skipIf(localizarRscript() instanceof Error)(
    'un generador con llamadas prohibidas no se ejecuta',
    () => {
      const raiz = copia();
      writeFileSync(
        join(raiz, 'r', UNIDAD, '_datos', 'generar.R'),
        'set.seed(1)\ndownload.file("https://x.org/d.csv", "d.csv")\n',
      );
      const { errores } = verificarDatosR(UNIDAD, localizarRscript() as string, raiz);
      expect(errores[0]).toMatch(/^_datos\/generar\.R:2: no se permite usar la red/);
    },
  );
});

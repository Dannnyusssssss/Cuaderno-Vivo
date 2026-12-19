// Ejercicio `mezcla` de la 2.2 (Hito 6 C1).
//
// 1) Sus casos contra el motor de mezcla: check:cpp ya exige que el programa dé
//    exactamente las salidas de casos/, así que si cada «Pasada k» de esas
//    salidas coincide con F al cerrar la pasada k del motor (y el número de
//    pasadas, los tramos y el resultado), el C++ y el bloque vivo hacen lo mismo.
// 2) La guardia de archivos (SECURITY.md §20.1): en todo cpp/, los programas solo
//    abren F.txt, F1.txt y F2.txt, por su nombre fijo y relativo, sin modos, sin
//    rutas y sin borrar, renombrar ni ejecutar nada.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EJEMPLOS_MEZCLA,
  pasosMezcla,
  TOPES_MEZCLA,
  type AlgoritmoMezcla,
  type PasoMezcla,
} from '../src/engines/mezcla.ts';
import {
  archivoBug,
  carpetaEjercicio,
  fallosDe,
  leerArchivo,
  leerMeta,
  listarEjercicios,
} from '../src/lib/ejercicios-cpp.ts';
import { lexemas } from '../src/lib/uml.ts';

const RUTA = 'estructura-de-datos/2-2-ordenacion-externa/mezcla';
const carpeta = carpetaEjercicio(RUTA);
const casos = leerMeta(RUTA).casos.map((c) => ({
  id: c.id,
  salida: readFileSync(join(carpeta, 'casos', `${c.id}.salida.txt`), 'utf8').replace(
    /\r\n?/g,
    '\n',
  ),
}));

interface Corrida {
  readonly algoritmo: AlgoritmoMezcla;
  readonly inicial: number[] | null;
  readonly pasadas: { readonly etiqueta: string; readonly f: number[] }[];
  readonly total: number | null;
  readonly final: number[] | null;
}

const numeros = (texto: string): number[] =>
  texto.trim() === '' ? [] : texto.trim().split(/\s+/).map(Number);

/** Parte una salida en corridas («Mezcla: directa|natural» hasta la siguiente). */
function corridas(salida: string): Corrida[] {
  const out: Corrida[] = [];
  let actual: {
    algoritmo: AlgoritmoMezcla;
    inicial: number[] | null;
    pasadas: { etiqueta: string; f: number[] }[];
    total: number | null;
    final: number[] | null;
  } | null = null;
  for (const linea of salida.split('\n')) {
    const inicio = /Mezcla: (directa|natural)$/.exec(linea);
    if (inicio) {
      if (actual) out.push(actual);
      actual = {
        algoritmo: inicio[1] as AlgoritmoMezcla,
        inicial: null,
        pasadas: [],
        total: null,
        final: null,
      };
      continue;
    }
    if (actual === null) continue;
    // Las listas nunca vienen vacías: al menos un número.
    const empezar = /F al empezar: (\d[\d ]*)$/.exec(linea);
    const pasada = /^Pasada (\d+) \(([^)]*)\): (\d[\d ]*)$/.exec(linea);
    const total = /^Pasadas: (\d+)$/.exec(linea);
    const final = /^F ordenado: (\d[\d ]*)$/.exec(linea);
    if (empezar) actual.inicial = numeros(empezar[1] ?? '');
    else if (pasada) {
      expect(Number(pasada[1])).toBe(actual.pasadas.length + 1);
      actual.pasadas.push({ etiqueta: pasada[2] ?? '', f: numeros(pasada[3] ?? '') });
    } else if (total) actual.total = Number(total[1]);
    else if (final) actual.final = numeros(final[1] ?? '');
  }
  if (actual) out.push(actual);
  return out;
}

/** F al cerrar cada pasada en el motor, con su etiqueta como la imprime el C++. */
function pasadasDelMotor(
  alg: AlgoritmoMezcla,
  pasos: readonly PasoMezcla[],
): { etiqueta: string; f: number[] }[] {
  const cierre = alg === 'directa' ? 'dup' : 'cuenta';
  return pasos
    .filter((p) => p.linea === cierre)
    .map((p) => {
      const tramos = p.variables['tramos'] ?? 0;
      return {
        etiqueta:
          alg === 'directa'
            ? `tramos de ${String(p.variables['t'])}`
            : `${String(tramos)} ${tramos === 1 ? 'tramo' : 'tramos'}`,
        f: p.cintas.F.tramos.flat().map((x) => x ?? Number.NaN),
      };
    });
}

const todas = casos.flatMap((c) => corridas(c.salida).map((r) => ({ caso: c.id, ...r })));
const completas = todas.filter((r) => r.inicial !== null);

describe('mezcla: los casos del C++ contra el motor, pasada a pasada', () => {
  it('cada corrida completa da las mismas pasadas, el mismo total y el mismo final que el motor', () => {
    expect(completas.length).toBeGreaterThanOrEqual(15);
    for (const r of completas) {
      const inicial = r.inicial ?? [];
      const nombre = `caso ${r.caso}: ${r.algoritmo} con ${inicial.join(' ')}`;
      const pasos = pasosMezcla(r.algoritmo, inicial);
      expect(r.pasadas, nombre).toEqual(pasadasDelMotor(r.algoritmo, pasos));
      expect(r.total, nombre).toBe(pasos[0]?.pasadas);
      expect(r.final, nombre).toEqual(pasos.at(-1)?.cintas.F.tramos.flat());
      expect(r.final, nombre).toEqual([...inicial].sort((a, b) => a - b));
    }
  });

  it('el caso 1 trae el ejemplo de la unidad en las dos y «Tramos que se juntan» en la natural', () => {
    const uno = completas.filter((r) => r.caso === '1');
    const ejemplo = (alg: AlgoritmoMezcla, nombre: string) =>
      EJEMPLOS_MEZCLA[alg].find((e) => e.nombre === nombre)?.valores;
    expect(uno.map((r) => [r.algoritmo, r.inicial])).toEqual([
      ['directa', ejemplo('directa', 'Ejemplo de la unidad')],
      ['natural', ejemplo('natural', 'Ejemplo de la unidad')],
      ['natural', ejemplo('natural', 'Tramos que se juntan')],
    ]);
    expect(uno.map((r) => r.total)).toEqual([3, 3, 1]);
  });

  it('el caso 2 cubre los bordes en las dos mezclas', () => {
    const dos = completas.filter((r) => r.caso === '2');
    const hay = (alg: AlgoritmoMezcla, v: number[]) =>
      dos.some((r) => r.algoritmo === alg && JSON.stringify(r.inicial) === JSON.stringify(v));
    for (const alg of ['directa', 'natural'] as const) {
      expect(hay(alg, [7]), `${alg} con un número`).toBe(true);
      expect(hay(alg, [2, 5, 7, 8, 12, 19, 33, 45]), `${alg} ya ordenado`).toBe(true);
      expect(hay(alg, [8, 7, 6, 5, 4, 3, 2, 1]), `${alg} inverso`).toBe(true);
      expect(hay(alg, [3, 3, 1, 1, 2, 2]), `${alg} repetidos`).toBe(true);
    }
    expect(hay('directa', [38, 27, 43, 3, 9, 82, 10])).toBe(true);
    // Con un número, la directa no hace ninguna pasada y la natural una.
    const uno = dos.filter((r) => JSON.stringify(r.inicial) === '[7]');
    expect(uno.map((r) => [r.algoritmo, r.total])).toEqual([
      ['directa', 0],
      ['natural', 1],
    ]);
    // Los extremos de los topes llegan al programa.
    expect(dos.some((r) => r.inicial?.includes(TOPES_MEZCLA.min))).toBe(true);
    expect(dos.some((r) => r.inicial?.includes(TOPES_MEZCLA.max))).toBe(true);
    expect(dos.some((r) => r.inicial?.length === TOPES_MEZCLA.maxCantidad)).toBe(true);
  });

  it('el caso 3 rechaza lo que el motor no admite y termina limpio al acabarse la entrada', () => {
    const tres = casos.find((c) => c.id === '3')?.salida ?? '';
    expect(tres).toContain('Entrada invalida: escribe un numero entero.');
    expect(tres).toContain('Opcion invalida: elige 0, 1 o 2.');
    expect(tres.match(/Fuera de rango\./g)?.length).toBe(4); // cantidad 0 y 9, valores 100 y -1
    expect(tres.trimEnd().endsWith('No hay mas datos.')).toBe(true);
    // La última corrida se corta a mitad de la lista: no llega a escribir F. Es la
    // única incompleta de los tres casos (ninguna otra se descarta en silencio).
    const incompletas = todas.filter((r) => r.inicial === null);
    expect(incompletas).toHaveLength(1);
    expect(todas.filter((r) => r.caso === '3').at(-1)?.inicial).toBeNull();
  });

  it('cada corrida empieza con la lista que escribe la entrada del caso (casos 1 y 2)', () => {
    for (const id of ['1', '2']) {
      const entrada = readFileSync(join(carpeta, 'casos', `${id}.entrada.txt`), 'utf8');
      // En estos casos todo es válido: opción, cantidad y los n números, hasta el 0.
      const nums = numeros(entrada);
      const esperadas: [AlgoritmoMezcla, number[]][] = [];
      let i = 0;
      while (i < nums.length && nums[i] !== 0) {
        const opcion = nums[i++];
        const n = nums[i++] ?? 0;
        esperadas.push([opcion === 1 ? 'directa' : 'natural', nums.slice(i, i + n)]);
        i += n;
      }
      expect(nums[i]).toBe(0);
      const leidas = completas.filter((r) => r.caso === id).map((r) => [r.algoritmo, r.inicial]);
      expect(leidas, `caso ${id}`).toEqual(esperadas);
    }
  });

  it('las constantes del main son los topes del motor', () => {
    const main = leerArchivo(RUTA, 'main.cpp');
    expect(main).toContain(`const int MAX_ELEMENTOS = ${String(TOPES_MEZCLA.maxCantidad)};`);
    expect(main).toContain(`const int MAX_VALOR = ${String(TOPES_MEZCLA.max)};`);
    expect(main).toContain(
      `leerEnRango("Cantidad de elementos", 0, ${String(TOPES_MEZCLA.minCantidad)}, MAX_ELEMENTOS, n)`,
    );
    expect(main).toContain(
      `leerEnRango("Elemento", i + 1, ${String(TOPES_MEZCLA.min)}, MAX_VALOR,`,
    );
  });
});

// ---------------------------------------------------------------------------
// Guardia de archivos (SECURITY.md §20.1): lista blanca, no lista negra.
// El C++ de cpp/ es nuestro; la guardia atrapa un descuido nuestro antes de que
// un ejercicio que el estudiante descarga y corre toque otros archivos.
// ---------------------------------------------------------------------------

/** Los únicos archivos que un ejercicio puede abrir, por su nombre fijo y relativo. */
const NOMBRES_PERMITIDOS = new Set(['"F.txt"', '"F1.txt"', '"F2.txt"']);
/** Cabeceras del sistema permitidas (DOMAIN.md §7); <fstream>, solo en la 2.2. */
const CABECERAS = new Set(['iostream', 'fstream', 'string', 'cstddef', 'iomanip', 'cstdlib']);
/** Flujos que se pueden nombrar: los de consola en todo cpp/; los de archivo, solo en la 2.2. */
const FLUJOS_CONSOLA = new Set(['cin', 'cout', 'cerr', 'istream', 'ostream']);
const FLUJOS_ARCHIVO = new Set(['ifstream', 'ofstream']);
/** Cualquier otro nombre con forma de flujo, búfer o archivo de C. */
const FORMA_DE_FLUJO = /stream|buf$|^FILE$|^basic_|^std(?:in|out|err)$/;
/** Llamadas que abren, borran, renombran o ejecutan, con sus variantes (_w…, …_s, …A/W). */
const LLAMADA_PROHIBIDA =
  /^_*w?(?:system|spawn\w*|exec\w*|popen|fopen\w*|fsopen|freopen\w*|open|creat|remove|rename|unlink|rmdir|mkdir|chdir|truncate|symlink|link|fork|tmpnam\w*|tmpfile\w*)$|^(?:CreateFile|CreateProcess|ShellExecute|WinExec|DeleteFile|MoveFile|CopyFile|posix_spawn)\w*$|^filesystem$/;

/** Problemas de un archivo de C++ frente a la guardia (vacío si cumple). */
function revisarArchivosCpp(
  codigo: string,
  puedeUsarArchivos: boolean,
  cabecerasLocales: ReadonlySet<string> = new Set(),
): string[] {
  const problemas: string[] = [];

  // 1) Preprocesador: solo #include permitidos y las guardas NOMBRE_H sin valor.
  for (const linea of codigo.split('\n')) {
    const recortada = linea.trim();
    if (/^(?:%:|\?\?=)/.test(recortada)) problemas.push('directiva con dígrafo o trígrafo');
    if (!recortada.startsWith('#')) continue;
    const sistema = /^#\s*include\s*<([^>]+)>\s*$/.exec(recortada)?.[1];
    const local = /^#\s*include\s*"([^"]+)"\s*$/.exec(recortada)?.[1];
    if (sistema !== undefined) {
      if (!CABECERAS.has(sistema)) problemas.push(`incluye <${sistema}>`);
      else if (sistema === 'fstream' && !puedeUsarArchivos)
        problemas.push('incluye <fstream> fuera de la 2.2');
    } else if (local !== undefined) {
      if (!cabecerasLocales.has(local))
        problemas.push(`incluye "${local}", que no es un .h del ejercicio`);
    } else if (!/^#\s*(?:ifndef|define)\s+[A-Z][A-Z0-9_]*_H\s*$|^#\s*endif\b/.test(recortada)) {
      problemas.push(`directiva no permitida: ${recortada.slice(0, 40)}`);
    }
  }
  if (/\b(?:u8|u|U|L)?R"/.test(codigo)) problemas.push('cadena cruda R"(...)"');

  // 2) Piezas del código, sin comentarios ni directivas.
  const t = lexemas(codigo);
  for (let i = 0; i < t.length; i++) {
    const pieza = t[i] ?? '';
    if (LLAMADA_PROHIBIDA.test(pieza)) problemas.push(`usa ${pieza}`);
    if (pieza.startsWith('"')) {
      if (/\\(?:x|u|U|[0-7])/.test(pieza)) problemas.push(`cadena con escape ${pieza}`);
      // Con forma de ruta: unidad de disco, barra seguida de un nombre o «..» como tramo.
      // (Un "/" suelto, como el de una fracción, no es una ruta.)
      if (
        /^"(?:[A-Za-z]:[\\/]|[\\/]{1,2}[A-Za-z_.])/.test(pieza) ||
        /(?:^"|[\\/])\.\.(?:[\\/]|")/.test(pieza)
      ) {
        problemas.push(`ruta ${pieza}`);
      }
      if (/\.[A-Za-z0-9]{1,4}"$/.test(pieza) && !NOMBRES_PERMITIDOS.has(pieza)) {
        problemas.push(`nombre de archivo ${pieza}`);
      }
      continue;
    }
    if (FLUJOS_ARCHIVO.has(pieza)) {
      if (!puedeUsarArchivos) problemas.push(`usa ${pieza} fuera de la 2.2`);
      // Declaración: TIPO nombre ( "F.txt" ) ;  — nada más (ni modo, ni variable, ni alias).
      const [nombre, abre, literal, cierra, fin] = t.slice(i + 1, i + 6);
      const declaracion =
        nombre !== undefined &&
        /^[A-Za-z_]\w*$/.test(nombre) &&
        abre === '(' &&
        literal !== undefined &&
        NOMBRES_PERMITIDOS.has(literal) &&
        cierra === ')' &&
        fin === ';';
      if (!declaracion) problemas.push(`${pieza} que no se abre con F.txt, F1.txt o F2.txt`);
    } else if (FORMA_DE_FLUJO.test(pieza) && !FLUJOS_CONSOLA.has(pieza)) {
      problemas.push(`usa ${pieza}`);
    }
  }
  return problemas;
}

describe('guardia de archivos (SECURITY.md §20.1)', () => {
  const ejercicios = listarEjercicios();
  const revisar = (ruta: string) => {
    const meta = leerMeta(ruta);
    const locales = new Set(meta.archivos.filter((a) => a.endsWith('.h')));
    const archivos = [
      ...meta.archivos,
      ...meta.archivos.flatMap((a) => fallosDe(ruta, a).map((f) => archivoBug(a, f))),
    ];
    return archivos.map((archivo) => ({
      archivo: `${ruta}/${archivo}`,
      problemas: revisarArchivosCpp(
        readFileSync(join(carpetaEjercicio(ruta), archivo), 'utf8'),
        ruta.startsWith('estructura-de-datos/2-2-ordenacion-externa/'),
        locales,
      ),
    }));
  };

  it('todos los ejercicios de cpp/ (y sus .bug) cumplen', () => {
    expect(ejercicios.length).toBeGreaterThan(30);
    for (const ruta of ejercicios) {
      for (const { archivo, problemas } of revisar(ruta)) expect(problemas, archivo).toEqual([]);
    }
  });

  it('el ejercicio de mezcla abre exactamente F.txt, F1.txt y F2.txt, y main.cpp ninguno', () => {
    const codigo = leerArchivo(RUTA, 'Mezcla.cpp');
    const abiertos = new Set(
      [...codigo.matchAll(/\b(?:if|of)stream \w+\(("[^"]+")\);/g)].map((m) => m[1]),
    );
    expect([...abiertos].sort()).toEqual(['"F.txt"', '"F1.txt"', '"F2.txt"']);
    expect(leerArchivo(RUTA, 'main.cpp')).not.toMatch(/fstream/);
  });

  const H = new Set(['Mezcla.h']);
  it.each([
    ['ruta absoluta', String.raw`ofstream f("C:\\datos\\F.txt");`],
    ['ruta absoluta con /', 'ofstream f("/tmp/F.txt");'],
    ['subir de carpeta', 'ifstream f("../F.txt");'],
    ['subir de carpeta con barra invertida', String.raw`ifstream f("..\\F.txt");`],
    ['ruta de red', String.raw`ofstream f("\\\\servidor\\F.txt");`],
    ['otro nombre', 'ofstream f("notas.txt");'],
    ['nombre en una variable', 'ofstream f(nombre);'],
    ['nombre en dos trozos', 'ofstream f("F" ".txt");'],
    ['con llaves', 'ofstream f{"F.txt"};'],
    ['con =', 'ofstream f = ofstream("F.txt");'],
    ['dos en una línea', 'ofstream f("F.txt"), g("x.txt");'],
    ['sin nombre y .open', 'ofstream f;\nf.open("F.txt");'],
    ['->open', 'p->open("F.txt");'],
    ['con modo de agregar', 'ofstream f("F.txt", ios::app);'],
    ['fstream de lectura y escritura', 'fstream f("F.txt");'],
    ['wofstream', 'wofstream f("F.txt");'],
    ['basic_ofstream', 'basic_ofstream<char> f("F.txt");'],
    ['filebuf', 'filebuf b;'],
    ['FILE*', 'FILE* p = 0;'],
    ['alias con using', 'using Salida = ofstream;'],
    ['alias con typedef', 'typedef ofstream Salida;'],
    ['puntero a flujo', 'ofstream* p = 0;'],
    ['borrar', 'remove("F1.txt");'],
    ['borrar con std::', 'std::remove("F2.txt");'],
    ['borrar en Windows', '_unlink("F1.txt");'],
    ['renombrar', 'rename("F1.txt", "F.txt");'],
    ['ejecutar', 'system("del F1.txt");'],
    ['ejecutar con std:: y en ancho', 'std::system("x"); _wsystem(L"x");'],
    ['abrir con fopen', 'p = fopen("F.txt", "w");'],
    ['abrir con _wfopen y fopen_s', '_wfopen(L"F.txt", L"w"); fopen_s(&p, "F.txt", "w");'],
    ['abrir con open', 'int d = open("F.txt", 1);'],
    ['CreateFileW', 'CreateFileW(0, 0, 0, 0, 0, 0, 0);'],
    ['ShellExecuteW', 'ShellExecuteW(0, 0, 0, 0, 0, 0);'],
    ['_spawnl', '_spawnl(0, "x", "x", 0);'],
    ['escape hexadecimal', String.raw`ofstream f("\x2e\x2e/F.txt");`],
    ['cadena cruda', 'const char* x = R"(../F.txt)";'],
    ['cabecera cstdio', '#include <cstdio>\nint x = 0;'],
    ['cabecera filesystem', '#include <filesystem>\nint x = 0;'],
    ['cabecera de Windows', '#include <windows.h>\nint x = 0;'],
    ['cabecera fcntl.h', '#include <fcntl.h>\nint x = 0;'],
    ['include local que no es del ejercicio', '#include "../../otro.cpp"\nint x = 0;'],
    ['macro con valor', '#define O ofstream\nO f(nombre);'],
    ['macro que arma un nombre', '#define S(x) sys##x\nS(tem)("x");'],
    ['#undef', '#undef MEZCLA_H'],
    ['#pragma', '#pragma once'],
    ['#if', '#if 1\n#endif'],
    ['dígrafo', '%:include <cstdio>'],
  ])('rechaza: %s', (_n, codigo) => {
    expect(revisarArchivosCpp(codigo, true, H).length).toBeGreaterThan(0);
  });

  it('acepta lo que usan los ejercicios', () => {
    const permitido = [
      '#ifndef MEZCLA_H',
      '#define MEZCLA_H',
      '#include <iostream>',
      '#include <fstream>',
      '#include "Mezcla.h"',
      'ifstream f("F.txt");',
      'ofstream f1("F1.txt");',
      'std::ofstream f2("F2.txt");',
      'bool ok = static_cast<bool>(f >> x);',
      'ostream& operator<<(ostream& salida, const Fraccion& f);',
      'entrada.setstate(ios::failbit);',
      "cin.ignore(10000, '\\n');",
      'cout << a << "/" << b << endl;',
      '// no se usa remove ni system: los comentarios no cuentan',
      '#endif',
    ].join('\n');
    expect(revisarArchivosCpp(permitido, true, H)).toEqual([]);
  });

  it('fuera de la 2.2, los flujos de archivo y <fstream> se rechazan', () => {
    expect(revisarArchivosCpp('ifstream f("F.txt");', false)).toEqual([
      'usa ifstream fuera de la 2.2',
    ]);
    expect(revisarArchivosCpp('#include <fstream>\nint x = 0;', false)).toEqual([
      'incluye <fstream> fuera de la 2.2',
    ]);
    expect(revisarArchivosCpp('ifstream f("F.txt");', true)).toEqual([]);
  });
});

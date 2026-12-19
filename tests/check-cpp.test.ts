// Tubería de C++: piezas puras y, si hay compilador, compilación real con
// mutaciones (warning, salida alterada, ciclo infinito, código de salida).
//
// Las mutaciones se compilan en una copia temporal del propio ejercicio del
// repo, creada y borrada por el test: nunca código traído de fuera.

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  argumentosCompilacion,
  BANDERAS_GCC,
  BANDERAS_SANITIZERS,
  compiladorDisponible,
  cabecerasSinIncluir,
  describirFallo,
  elegirCompilador,
  primeraDiferencia,
  sanear,
  verificarEjercicio,
  type Compilador,
} from '../scripts/lib/cpp.ts';
import { aCorchetes, ErrorNotacion } from '../src/lib/notacion-cpp.ts';

const RUTA = 'estructura-de-datos/00-bases/nodo-cadena';

describe('elegirCompilador', () => {
  const hay = (lista: Compilador[]) => (c: Compilador) => lista.includes(c);

  it('CXX solo de la lista blanca y disponible', () => {
    expect(elegirCompilador('clang++', hay(['clang++']))).toBe('clang++');
    expect(elegirCompilador('g++ -v', hay(['g++']))).toBeInstanceOf(Error);
    expect(elegirCompilador('/usr/bin/g++', hay(['g++']))).toBeInstanceOf(Error);
    expect(elegirCompilador('cl', hay(['g++']))).toBeInstanceOf(Error);
  });

  it('sin CXX: g++ y, si no, cl; sin ninguno, un error que dice qué instalar', () => {
    expect(elegirCompilador(undefined, hay(['g++', 'cl']))).toBe('g++');
    expect(elegirCompilador('', hay(['cl']))).toBe('cl');
    const error = elegirCompilador(undefined, hay([]));
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/g\+\+.*Developer PowerShell/);
  });
});

describe('argumentosCompilacion', () => {
  it('g++ con warnings como errores y, a pedido, sanitizers', () => {
    expect(argumentosCompilacion('g++', ['a.cpp'], 'p', 't', false)).toEqual([
      ...BANDERAS_GCC,
      '-o',
      'p',
      'a.cpp',
    ]);
    expect(argumentosCompilacion('g++', ['a.cpp'], 'p', 't', true)).toEqual([
      ...BANDERAS_GCC,
      ...BANDERAS_SANITIZERS,
      '-o',
      'p',
      'a.cpp',
    ]);
  });

  it('MSVC con /W4 /WX /permissive- y la salida en la carpeta temporal', () => {
    const args = argumentosCompilacion('cl', ['a.cpp'], 't\\p.exe', 't', false);
    expect(args).toEqual(
      expect.arrayContaining([
        '/W4',
        '/WX',
        '/permissive-',
        '/std:c++14',
        '/Fe:t\\p.exe',
        '/Fo:t\\',
        'a.cpp',
      ]),
    );
  });

  it('cpp/compile_flags.txt (para el editor) usa las mismas banderas', () => {
    const lineas = readFileSync(join('cpp', 'compile_flags.txt'), 'utf8')
      .split('\n')
      .filter((l) => l !== '');
    expect(lineas).toEqual(['-xc++', ...BANDERAS_GCC]);
  });
});

describe('describirFallo', () => {
  const privadas: [string, string][] = [['C:\\Users\\ana\\tmp\\x', '<tmp>']];

  it('distingue tiempo agotado, salida enorme, señal y código de salida', () => {
    expect(
      describirFallo({ code: 'ETIMEDOUT', signal: 'SIGTERM', status: null }, '1', 5000, privadas),
    ).toBe('caso 1: tardó más de 5 s (¿ciclo infinito o espera más entrada?).');
    expect(
      describirFallo({ code: 'ENOBUFS', signal: 'SIGTERM', status: null }, '2', 5000, privadas),
    ).toBe('caso 2: la salida pasa de 1 MiB (¿un ciclo que imprime sin parar?).');
    // Una señal que no es por tiempo (doble delete en Linux): se informa con su diagnóstico.
    expect(
      describirFallo(
        {
          signal: 'SIGABRT',
          status: null,
          stderr: 'free(): double free en C:\\Users\\ana\\tmp\\x\\p',
        },
        '3',
        5000,
        privadas,
      ),
    ).toBe('caso 3: el programa terminó por SIGABRT:\nfree(): double free en <tmp>\\p');
    expect(describirFallo({ signal: null, status: 2, stderr: '' }, '4', 5000, privadas)).toBe(
      'caso 4: terminó con código 2.',
    );
  });
});

describe('cabecerasSinIncluir', () => {
  it('encuentra los .h que ningún .cpp incluye', () => {
    const fuentes: Record<string, string> = {
      'Nodo.cpp': '#include "Nodo.h"\n#include <cstddef>\n',
      'main.cpp': '  #  include "Lista.h"\n// #include "Comentado.h" no cuenta\n',
    };
    const leer = (a: string) => fuentes[a] ?? '';
    expect(
      cabecerasSinIncluir(['Nodo.h', 'Lista.h', 'Comentado.h', 'Nodo.cpp', 'main.cpp'], leer),
    ).toEqual(['Comentado.h']);
  });
});

describe('primeraDiferencia y sanear', () => {
  it('señala la línea y la columna con el texto alrededor', () => {
    expect(primeraDiferencia('a\nb\n', 'a\nb\n')).toBeUndefined();
    expect(primeraDiferencia('uno\ndos 0 tres\n', 'uno\ndos 1 tres\n')).toBe(
      'línea 2, columna 5: se esperaba "dos 0 tres" y salió "dos 1 tres"',
    );
    expect(primeraDiferencia('a\n', 'a\nextra\n')).toMatch(/línea 2.*se esperaba ""/);
    expect(primeraDiferencia('a\nb', 'a\n')).toMatch(
      /línea 2, columna 1: se esperaba "b" y salió ""/,
    );
  });

  it('recorta líneas largas alrededor de la diferencia', () => {
    const larga = `${'x'.repeat(100)}A${'y'.repeat(100)}`;
    const mensaje = primeraDiferencia(larga, larga.replace('A', 'B')) ?? '';
    expect(mensaje).toContain('columna 101');
    expect(mensaje).toContain('…xxxxxxxxxxxxxxxxxxxxxxxxxAyyyyyyyyyyyyyyyyyyyyyyyy…');
  });

  it('quita rutas con barras de los dos tipos', () => {
    const texto = 'C:\\Users\\ana\\repo\\cpp\\a.cpp y C:/Users/ana/repo/x';
    expect(sanear(texto, [['C:\\Users\\ana\\repo', '.']])).toBe('.\\cpp\\a.cpp y ./x');
  });
});

const compilador = (['g++', 'clang++'] as const).find((c) => compiladorDisponible(c));

describe.runIf(compilador !== undefined)(
  `compilación real (${compilador ?? 'sin compilador'})`,
  () => {
    const cc = compilador ?? 'g++';
    let raiz = '';
    let carpeta = '';
    let original: Record<string, string> = {};

    beforeAll(() => {
      raiz = mkdtempSync(join(tmpdir(), 'cuaderno-cpp-test-'));
      carpeta = join(raiz, 'cpp', ...RUTA.split('/'));
      cpSync(join('cpp', ...RUTA.split('/')), carpeta, { recursive: true });
      // Sin el .bug: estos tests cambian main.cpp y el .bug dejaría de coincidir.
      rmSync(join(carpeta, 'main.cpp.bug'));
      original = {
        main: readFileSync(join(carpeta, 'main.cpp'), 'utf8'),
        salida: readFileSync(join(carpeta, 'casos', '2.salida.txt'), 'utf8'),
      };
    });
    afterAll(() => {
      rmSync(raiz, { recursive: true, force: true });
    });

    const verificar = (tiempoCasoMs?: number) =>
      verificarEjercicio(RUTA, {
        compilador: cc,
        sanitizers: false,
        raiz,
        ...(tiempoCasoMs === undefined ? {} : { tiempoCasoMs }),
      });
    const restaurar = () => {
      writeFileSync(join(carpeta, 'main.cpp'), original['main'] ?? '');
      writeFileSync(join(carpeta, 'casos', '2.salida.txt'), original['salida'] ?? '');
    };

    it('el ejercicio tal cual compila y pasa sus 3 casos', () => {
      expect(verificar()).toEqual({
        ruta: RUTA,
        casos: 3,
        errores: [],
        avisos: [],
        corchetes: 'sin-cambios',
      });
    });

    it('un .h listado que ningún .cpp incluye lo hace fallar sin compilar', () => {
      writeFileSync(join(carpeta, 'Suelto.h'), '#ifndef SUELTO_H\n#define SUELTO_H\n#endif\n');
      const metaRuta = join(carpeta, 'meta.json');
      const metaOriginal = readFileSync(metaRuta, 'utf8');
      writeFileSync(metaRuta, metaOriginal.replace('"archivos": [', '"archivos": ["Suelto.h", '));
      const { errores } = verificar();
      writeFileSync(metaRuta, metaOriginal);
      rmSync(join(carpeta, 'Suelto.h'));
      expect(errores).toEqual(['ningún .cpp incluye «Suelto.h»: se mostraría sin compilarse.']);
    });

    it('sin diagrama teniendo una clase, o con un núcleo que no existe, falla sin compilar', () => {
      const metaRuta = join(carpeta, 'meta.json');
      const metaOriginal = readFileSync(metaRuta, 'utf8');
      const datos = JSON.parse(metaOriginal) as Record<string, unknown>;
      writeFileSync(metaRuta, JSON.stringify({ ...datos, uml: undefined }));
      const sinDiagrama = verificar();
      writeFileSync(metaRuta, JSON.stringify({ ...datos, nucleo: ['crearCadena'] }));
      const nucleo = verificar();
      writeFileSync(metaRuta, metaOriginal);
      expect(sinDiagrama.casos).toBe(0);
      expect(sinDiagrama.errores).toEqual([
        'el diagrama o el núcleo de examen no coinciden con los .h:\n  El .h declara la clase «Nodo», pero meta.json no tiene diagrama («uml»): solo un ejercicio sin clases puede ir sin él.',
      ]);
      expect(nucleo.errores).toEqual([
        'el diagrama o el núcleo de examen no coinciden con los .h:\n  El núcleo de examen nombra «crearCadena», que no es una clase del diagrama ni una función declarada en un .h.',
      ]);
    });

    it('un .huecos que no coincide con el real, o de un archivo no listado, lo hace fallar', () => {
      const huecos = join(carpeta, 'Nodo.cpp.huecos');
      const textoHuecos = readFileSync(huecos, 'utf8');
      writeFileSync(huecos, textoHuecos.replace('⟦NULL⟧', '⟦nullptr⟧'));
      const distinto = verificar().errores;
      writeFileSync(huecos, textoHuecos);
      expect(distinto).toHaveLength(1);
      expect(distinto[0]).toMatch(
        /^Nodo\.cpp\.huecos: línea 6: sin las marcas no coincide con el archivo real/,
      );
      writeFileSync(join(carpeta, 'Otro.cpp.huecos'), 'x ⟦y⟧\n');
      const suelto = verificar().errores;
      rmSync(join(carpeta, 'Otro.cpp.huecos'));
      expect(suelto).toEqual(['«Otro.cpp.huecos» no está en la lista de archivos de meta.json.']);
    });

    it('un .bug que cambia otra línea, o de un archivo no listado, lo hace fallar', () => {
      // La copia de trabajo no trae el .bug (otros tests cambian main.cpp): se trae aquí.
      const bug = join(carpeta, 'main.cpp.bug');
      const textoBug = readFileSync(join('cpp', ...RUTA.split('/'), 'main.cpp.bug'), 'utf8');
      writeFileSync(bug, textoBug);
      const bien = verificar().errores;
      writeFileSync(bug, textoBug.replace('Nodo* aux = primero;', 'Nodo* aux = segundo;'));
      const distinto = verificar().errores;
      rmSync(bug);
      expect(bien).toEqual([]);
      expect(distinto).toHaveLength(1);
      expect(distinto[0]).toMatch(/^main\.cpp\.bug: solo puede cambiar la línea marcada/);
      writeFileSync(join(carpeta, 'Otro.cpp.bug'), 'x\n');
      const suelto = verificar().errores;
      rmSync(join(carpeta, 'Otro.cpp.bug'));
      expect(suelto).toEqual(['«Otro.cpp.bug» no está en la lista de archivos de meta.json.']);
    });

    it('un .bug2 (el segundo fallo del archivo) se valida igual que el .bug', () => {
      const textoBug = readFileSync(join('cpp', ...RUTA.split('/'), 'main.cpp.bug'), 'utf8');
      const bug1 = join(carpeta, 'main.cpp.bug');
      const bug2 = join(carpeta, 'main.cpp.bug2');
      // Un segundo fallo en otra línea: la del primero vuelve a ser la real.
      const lineaBug = textoBug.split('\n').findIndex((l) => l.includes('⟦culpable⟧'));
      const real = original['main'] ?? '';
      const lineas = real.split('\n');
      const otra = lineas.findIndex((l, i) => i !== lineaBug && l.trim().startsWith('delete '));
      expect(otra).toBeGreaterThan(-1);
      const conFallo = lineas.map((l, i) =>
        i === otra ? `${l.replace('delete', 'delete ')} ⟦culpable⟧` : l,
      );
      const suelto2 = join(carpeta, 'Otro.cpp.bug2');
      // La limpieza va en finally: si verificar() lanza, no quedan copias para los demás tests.
      try {
        writeFileSync(bug1, textoBug);
        writeFileSync(bug2, conFallo.join('\n'));
        const bien = verificar().errores;
        rmSync(bug1);
        // Solo el segundo fallo, sin .bug: se admite (un archivo puede tener el 1, el 2 o los dos).
        const soloSegundo = verificar().errores;
        writeFileSync(bug2, conFallo.join('\n').replace(lineas[0] ?? '', `${lineas[0] ?? ''} `));
        const distinto = verificar().errores;
        rmSync(bug2);
        expect(bien).toEqual([]);
        expect(soloSegundo).toEqual([]);
        expect(distinto).toHaveLength(1);
        expect(distinto[0]).toMatch(/^main\.cpp\.bug2: /);
        writeFileSync(suelto2, 'x\n');
        const suelto = verificar().errores;
        expect(suelto).toEqual(['«Otro.cpp.bug2» no está en la lista de archivos de meta.json.']);
      } finally {
        rmSync(bug1, { force: true });
        rmSync(bug2, { force: true });
        rmSync(suelto2, { force: true });
      }
    });

    it('un warning lo hace fallar (sin mostrar rutas personales)', () => {
      writeFileSync(
        join(carpeta, 'main.cpp'),
        (original['main'] ?? '').replace('int a = 0;', 'int a = 0;\n    int sinUso = 1;'),
      );
      const { errores } = verificar();
      restaurar();
      expect(errores).toHaveLength(1);
      expect(errores[0]).toMatch(/no compila sin warnings[\s\S]*sinUso/);
      expect(errores[0]).not.toContain(raiz);
      expect(errores[0]).not.toContain(tmpdir());
    });

    it('una salida esperada alterada lo hace fallar', () => {
      writeFileSync(
        join(carpeta, 'casos', '2.salida.txt'),
        (original['salida'] ?? '').replace('-5 -> 0', '-5 -> 1'),
      );
      const { errores } = verificar();
      restaurar();
      expect(errores).toEqual([
        'caso 2: línea 2, columna 82: se esperaba "…rcer nodo: Cadena: -5 -> 1 -> 7 -> NULL" y salió "…rcer nodo: Cadena: -5 -> 0 -> 7 -> NULL".',
      ]);
    });

    it('un ciclo infinito agota el tiempo máximo', () => {
      writeFileSync(
        join(carpeta, 'main.cpp'),
        (original['main'] ?? '').replace('int main() {', 'int main() {\n    while (true) {\n    }'),
      );
      const { errores } = verificar(1000);
      restaurar();
      expect(errores.length).toBeGreaterThan(0);
      expect(errores[0]).toMatch(/tardó más de 1 s/);
    });

    it('un código de salida distinto de 0 lo hace fallar', () => {
      writeFileSync(
        join(carpeta, 'main.cpp'),
        (original['main'] ?? '').replace('    return 0;\n}', '    return 3;\n}'),
      );
      const { errores } = verificar();
      restaurar();
      // El caso 3 sale antes, por la rama de fin de entrada, con 0.
      expect(errores).toEqual(['caso 1: terminó con código 3.', 'caso 2: terminó con código 3.']);
    });

    it('cada caso corre en su propia carpeta de trabajo, nueva y vacía', () => {
      // El programa sale con 4 si encuentra la marca que dejó un caso anterior y,
      // si no, la deja. Con una carpeta compartida, los casos 2 y 3 fallarían.
      const sonda = [
        'int main() {',
        '    {',
        '        ifstream previa("marca.txt");',
        '        if (previa) return 4;',
        '    }',
        '    {',
        '        ofstream marca("marca.txt");',
        '        marca << 1;',
        '    }',
      ].join('\n');
      writeFileSync(
        join(carpeta, 'main.cpp'),
        (original['main'] ?? '')
          .replace('#include <iostream>', '#include <iostream>\n#include <fstream>')
          .replace('int main() {', sonda),
      );
      const resultado = verificar();
      restaurar();
      expect(resultado.errores).toEqual([]);
      expect(resultado.casos).toBe(3);
    });

    it('«casos» que no es una carpeta da un error claro', () => {
      const casos = join(carpeta, 'casos');
      const respaldo = join(raiz, 'casos-respaldo');
      cpSync(casos, respaldo, { recursive: true });
      rmSync(casos, { recursive: true });
      writeFileSync(casos, 'no soy una carpeta');
      const { errores } = verificar();
      rmSync(casos);
      cpSync(respaldo, casos, { recursive: true });
      expect(errores).toEqual(['«casos» debe ser una carpeta.']);
      expect(verificar().errores).toEqual([]);
    });

    it('un archivo de más en la carpeta o un caso que falta lo hacen fallar sin compilar', () => {
      writeFileSync(join(carpeta, 'Extra.cpp'), 'int x;\n');
      expect(verificar().errores).toEqual([
        '«Extra.cpp» no está en la lista de archivos de meta.json.',
      ]);
      rmSync(join(carpeta, 'Extra.cpp'));
      rmSync(join(carpeta, 'casos', '2.salida.txt'));
      expect(verificar().errores).toEqual(['falta casos/2.salida.txt.']);
      restaurar();
      expect(verificar().errores).toEqual([]);
    });
  },
);

// Vista con corchetes: un ejercicio de prueba (no se publica) que usa *(a + i).
const RAIZ_PRUEBA = join('tests', 'fixtures', 'cpp');
const RUTA_PRUEBA = 'estructura-de-datos/00-bases/suma-punteros';

describe.runIf(compilador !== undefined)(
  `vista con corchetes (${compilador ?? 'sin compilador'})`,
  () => {
    const cc = compilador ?? 'g++';
    const verificar = (convertir?: (texto: string) => string) =>
      verificarEjercicio(RUTA_PRUEBA, {
        compilador: cc,
        sanitizers: false,
        raiz: RAIZ_PRUEBA,
        ...(convertir === undefined ? {} : { convertir }),
      });

    it('compila las dos notaciones y exige la misma salida', () => {
      expect(verificar()).toEqual({
        ruta: RUTA_PRUEBA,
        casos: 3,
        errores: [],
        avisos: [],
        corchetes: 'misma-salida',
      });
    });

    it('una conversión que cambia la salida hace fallar el ejercicio', () => {
      const rota = (texto: string) => aCorchetes(texto).replace('i >= 0', 'i > 0');
      const { errores, corchetes } = verificar(rota);
      expect(corchetes).toBeNull();
      expect(errores).toHaveLength(2);
      expect(errores[0]).toMatch(/^con corchetes: caso 1: .*se esperaba "Al reves: 6 5 4"/);
    });

    it('una conversión que no compila hace fallar el ejercicio', () => {
      const rota = (texto: string) => aCorchetes(texto).replace('v[i] = 0;', 'v[i] = ;');
      const { errores } = verificar(rota);
      expect(errores).toHaveLength(1);
      expect(errores[0]).toMatch(/^con corchetes: no compila sin warnings/);
    });

    it('un comentario de equivalencia equivocado lo explica sin compilar', () => {
      const lanza = () => {
        throw new ErrorNotacion('línea 15: el comentario «v[j]» no dice lo mismo que el código.');
      };
      expect(verificar(lanza).errores).toEqual([
        'vista con corchetes: línea 15: el comentario «v[j]» no dice lo mismo que el código.',
      ]);
    });
  },
);

// Diagrama de clases con composición, lazo y dependencia: el ejercicio de
// prueba también compila sin warnings y pasa sus casos.
describe.runIf(compilador !== undefined)(
  `ejercicio de prueba lista-reporte (${compilador ?? 'sin compilador'})`,
  () => {
    it('compila sus tres clases y pasa sus casos', () => {
      const ruta = 'estructura-de-datos/00-bases/lista-reporte';
      expect(
        verificarEjercicio(ruta, {
          compilador: compilador ?? 'g++',
          sanitizers: false,
          raiz: RAIZ_PRUEBA,
        }),
      ).toEqual({ ruta, casos: 3, errores: [], avisos: [], corchetes: 'sin-cambios' });
    });
  },
);

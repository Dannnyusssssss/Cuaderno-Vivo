// Vista enfocada del simulador (Hito 3.3 A1): los tramos de relleno se validan
// con lista blanca y topes, y los del registro real cumplen el criterio aprobado
// (lectura de datos con leerEntero; los cout del programa quedan a la vista).

import { describe, expect, it } from 'vitest';
import { ESCENARIOS_MEMORIA, type TramoRelleno } from '../src/engines/escenarios/index.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { RESUMEN_RELLENO_MAX, TRAMOS_RELLENO_MAX, validarRelleno } from '../src/lib/relleno.ts';

// Código de prueba: líneas 1 a 12, con leerEntero en la 3 y en la 8.
const LINEAS = [
  'int main() {',
  '    int n = 0;',
  '    if (!leerEntero("n: ", n)) {',
  '        return 0;',
  '    }',
  '    cout << n << endl;',
  '    int m = 0;',
  '    while (!leerEntero("m: ", m)) {',
  '        cout << "otra vez" << endl;',
  '    }',
  '    return 0;',
  '}',
];
const texto = (n: number): string => LINEAS[n - 1] ?? '';
const CODIGO = { desde: 1, hasta: 12 };
const validar = (tramos: unknown): void => {
  validarRelleno(tramos as readonly TramoRelleno[], CODIGO, texto, 'prueba');
};

describe('validarRelleno', () => {
  it('acepta tramos bien escritos y la ausencia de relleno', () => {
    expect(() => {
      validar(undefined);
    }).not.toThrow();
    expect(() => {
      validar([
        { desde: 3, hasta: 5, resumen: 'lee n (si no hay más datos, termina)' },
        { desde: 8, hasta: 10, resumen: 'lee m hasta que sea válido' },
      ]);
    }).not.toThrow();
  });

  it.each([
    ['lista vacía', []],
    ['no es lista', { desde: 3, hasta: 5, resumen: 'lee n' }],
    ['una sola línea', [{ desde: 3, hasta: 3, resumen: 'lee n' }]],
    ['al revés', [{ desde: 5, hasta: 3, resumen: 'lee n' }]],
    ['antes del código', [{ desde: 0, hasta: 5, resumen: 'lee n' }]],
    ['después del código', [{ desde: 8, hasta: 13, resumen: 'lee m' }]],
    ['no entero', [{ desde: 3.5, hasta: 5, resumen: 'lee n' }]],
    ['texto en vez de número', [{ desde: '3', hasta: 5, resumen: 'lee n' }]],
    ['NaN', [{ desde: Number.NaN, hasta: 5, resumen: 'lee n' }]],
    [
      'solapados',
      [
        { desde: 3, hasta: 8, resumen: 'lee n' },
        { desde: 8, hasta: 10, resumen: 'lee m' },
      ],
    ],
    [
      'desordenados',
      [
        { desde: 8, hasta: 10, resumen: 'lee m' },
        { desde: 3, hasta: 5, resumen: 'lee n' },
      ],
    ],
    ['sin resumen', [{ desde: 3, hasta: 5 }]],
    ['resumen vacío', [{ desde: 3, hasta: 5, resumen: '' }]],
    ['resumen con espacio al final', [{ desde: 3, hasta: 5, resumen: 'lee n ' }]],
    ['resumen con etiqueta', [{ desde: 3, hasta: 5, resumen: 'lee <b>n</b>' }]],
    ['resumen con salto de línea', [{ desde: 3, hasta: 5, resumen: 'lee\nn' }]],
    ['resumen con comillas', [{ desde: 3, hasta: 5, resumen: 'lee "n"' }]],
    ['resumen largo', [{ desde: 3, hasta: 5, resumen: 'a'.repeat(RESUMEN_RELLENO_MAX + 1) }]],
    ['no lee datos (esconde un cout)', [{ desde: 5, hasta: 7, resumen: 'imprime n' }]],
    [
      'no empieza en la lectura (esconde una declaración)',
      [{ desde: 2, hasta: 5, resumen: 'lee n' }],
    ],
    ['no termina en la llave del bloque', [{ desde: 3, hasta: 4, resumen: 'lee n' }]],
    ['abarca un cout entre dos lecturas', [{ desde: 3, hasta: 10, resumen: 'lee n y m' }]],
  ])('rechaza: %s', (_caso, tramos) => {
    expect(() => {
      validar(tramos);
    }).toThrow(/prueba: relleno inválido/);
  });

  it('solo cuentan como lectura leerEntero y leerFraccion (lista blanca)', () => {
    const tramo = [{ desde: 1, hasta: 2, resumen: 'lee' }];
    const codigo = { desde: 1, hasta: 2 };
    const con = (lectura: string) => (n: number) => (n === 1 ? `if (!${lectura}) {` : '}');
    for (const bueno of ['leerEntero("n: ", n)', 'leerFraccion("a: ", a)']) {
      expect(() => {
        validarRelleno(tramo, codigo, con(bueno), 'prueba');
      }, bueno).not.toThrow();
    }
    for (const malo of ['leerTexto("s: ", s)', 'cin >> n', 'miLeerEntero(n)']) {
      expect(() => {
        validarRelleno(tramo, codigo, con(malo), 'prueba');
      }, malo).toThrow(/no lee datos/);
    }
  });

  it('tiene tope de tramos por variante', () => {
    const muchos = Array.from({ length: TRAMOS_RELLENO_MAX + 1 }, (_, i) => ({
      desde: 1 + i * 2,
      hasta: 2 + i * 2,
      resumen: 'lee',
    }));
    const largo = { desde: 1, hasta: muchos.length * 2 };
    expect(() => {
      validarRelleno(muchos, largo, () => 'leerEntero(x)', 'prueba');
    }).toThrow(/más de 10 tramos/);
  });

  it('la regex del resumen, con entrada adversa dentro del tope, no se cuelga', () => {
    // Dentro del tope de largo, para que llegue a la regex (y falle en el último carácter).
    const adverso = `a${' ,'.repeat((RESUMEN_RELLENO_MAX - 2) / 2)}!`;
    expect(adverso.length).toBeLessThanOrEqual(RESUMEN_RELLENO_MAX);
    const inicio = Date.now();
    expect(() => {
      validar([{ desde: 3, hasta: 5, resumen: adverso }]);
    }).toThrow(/caracteres no permitidos/);
    expect(Date.now() - inicio).toBeLessThan(200);
  });
});

describe('relleno del registro de escenarios', () => {
  const conRelleno = Object.entries(ESCENARIOS_MEMORIA).flatMap(([id, def]) =>
    def.variantes.flatMap((v) =>
      v.codigo.tipo === 'archivo' && 'relleno' in v.codigo
        ? [{ id: `${id}/${v.id}`, codigo: v.codigo }]
        : [],
    ),
  );

  it('los escenarios aprobados tienen relleno y ningún otro', () => {
    expect(conRelleno.map((c) => c.id).sort()).toEqual([
      'arreglo-copia/correcto',
      'fraccion-suma/correcto',
      'memoria-basica/correcto',
      'nodo-cadena/correcto',
      'vector-crece/correcto',
    ]);
  });

  it.each(conRelleno)('$id: pasa la validación contra su archivo real', ({ id, codigo }) => {
    const lineas = leerArchivo(codigo.ejercicio, codigo.archivo).split('\n');
    expect(() => {
      validarRelleno(codigo.relleno, codigo, (n) => lineas[n - 1] ?? '', id);
    }).not.toThrow();
    // Ningún cout del programa queda escondido salvo dentro de un bucle o comprobación de lectura.
    for (const t of codigo.relleno ?? []) {
      expect(lineas.slice(t.desde - 1, t.hasta).join('\n'), `${id} ${String(t.desde)}`).toMatch(
        /leer(Entero|Fraccion)\(/,
      );
      // El tramo empieza en la sentencia de lectura y termina en su llave de cierre.
      expect(lineas[t.desde - 1]?.trim(), `${id} ${String(t.desde)}`).toMatch(/^(while|if) \(/);
      expect(lineas[t.hasta - 1]?.trim(), `${id} ${String(t.hasta)}`).toBe('}');
    }
  });
});

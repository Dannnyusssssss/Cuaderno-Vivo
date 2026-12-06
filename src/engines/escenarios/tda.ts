// Escenarios del simulador de memoria de la Unidad 1.1 (TDA):
// - «fraccion-suma»: main.cpp de «fraccion», donde a + b es la llamada
//   a.operator+(b): un marco nuevo con this (apunta a a) y otra (es b), la cuenta
//   y el objeto que vuelve; el resto de los operadores, paso a paso en main.
// - «vector-crece»: main.cpp de «vector», con el Vector<int> en la pila y su bloque
//   en el heap: cada vez que se llena, crecer() pide uno del doble, copia y libera
//   el viejo; después el constructor de copia, operator= y los destructores. Y la
//   trampa de crecer sin el delete[] (fuga).
//
// Las líneas son las del archivo; un test comprueba que cada una contiene lo que
// se espera. Los números de los mensajes salen de los datos, nunca a mano.

import { ErrorEscenario, type Escenario, type Operacion } from '../memoria.ts';

// ---------------------------------------------------------------------------
// Fraccion: a + b es a.operator+(b)

export const CODIGO_FRACCION = {
  ejercicio: 'estructura-de-datos/1-1-tda/fraccion',
  archivo: 'main.cpp',
  /** Tramo del archivo que se muestra (int main() … }). */
  desde: 30,
  hasta: 65,
  relleno: [
    { desde: 33, hasta: 36, resumen: 'lee a (si no hay más datos, termina)' },
    { desde: 37, hasta: 40, resumen: 'lee b (si no hay más datos, termina)' },
  ],
} as const;

/** «Tus datos»: numerador y denominador de a y de b (positivos: b nunca es 0). */
export const DATOS_FRACCION = {
  cantidad: 4,
  min: 1,
  max: 9,
  porDefecto: [1, 2, 3, 4] as const,
} as const;

/** Lo que debe contener cada línea usada por el escenario. */
export const LINEAS_FRACCION: Readonly<Record<number, string>> = {
  31: 'Fraccion a;',
  32: 'Fraccion b;',
  33: 'leerFraccion("Primera fraccion (ej. 1/2): ", a)',
  37: 'leerFraccion("Segunda fraccion (ej. 3/4): ", b)',
  44: 'Fraccion suma = a + b;',
  45: 'cout << a << " + " << b << " = " << suma << endl;',
  46: 'Fraccion resta = a - b;',
  47: 'cout << a << " - " << b << " = " << resta << endl;',
  48: 'Fraccion producto = a * b;',
  49: 'cout << a << " * " << b << " = " << producto << endl;',
  52: 'if (b == Fraccion()) {',
  55: 'Fraccion cociente = a / b;',
  56: 'cout << a << " / " << b << " = " << cociente << endl;',
  57: '}',
  59: 'if (a == b) {',
  60: 'cout << a << " y " << b << " son iguales." << endl;',
  62: 'cout << a << " y " << b << " son distintas." << endl;',
  64: 'return 0;',
  65: '}',
};

/** Máximo común divisor (Euclides), como Fraccion::simplificar. */
function mcd(x: number, y: number): number {
  // Solo enteros y nunca los dos en 0 (con NaN el ciclo no terminaría).
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || (x === 0 && y === 0)) {
    throw new ErrorEscenario('mcd: hacen falta dos enteros que no sean los dos 0.');
  }
  let a = Math.abs(x);
  let b = Math.abs(y);
  while (b !== 0) {
    const resto = a % b;
    a = b;
    b = resto;
  }
  return a;
}

interface Par {
  readonly num: number;
  readonly den: number;
}

/** La fracción como la deja el constructor: simplificada y con el signo en num. */
export function simplificada(num: number, den: number): Par {
  if (den === 0) throw new ErrorEscenario('simplificada: el denominador no puede ser 0.');
  const signo = den < 0 ? -1 : 1;
  const m = mcd(num, den);
  return { num: (signo * num) / m, den: (signo * den) / m };
}

const texto = (f: Par): string => `${String(f.num)}/${String(f.den)}`;

/** Un Fraccion en la pila con sus dos campos (no tiene destructor propio). */
const fraccion = (linea: number, nombre: string, f: Par, agrupar: boolean): Operacion => ({
  op: 'objeto',
  linea,
  nombre,
  tipo: 'Fraccion',
  campos: [
    { nombre: 'num', tipo: 'int', valor: { entero: f.num } },
    { nombre: 'den', tipo: 'int', valor: { entero: f.den } },
  ],
  agrupar,
});

/** Lo que hace leerFraccion: operator>> guarda en el objeto la fracción ya simplificada. */
function leer(linea: number, nombre: string, crudo: Par): Operacion[] {
  const f = simplificada(crudo.num, crudo.den);
  const igual = f.num === crudo.num && f.den === crudo.den;
  return [
    { op: 'asignar', linea, nombre: `${nombre}.num`, valor: { entero: f.num }, agrupar: true },
    { op: 'asignar', linea, nombre: `${nombre}.den`, valor: { entero: f.den }, agrupar: true },
    {
      op: 'nota',
      linea,
      mensaje: `Lee «${texto(crudo)}». cin >> ${nombre} es operator>>(cin, ${nombre}): guarda en ${nombre} la fracción ${igual ? 'tal cual, que ya está simplificada' : `simplificada, ${texto(f)}`}.`,
    },
  ];
}

/** El programa con los cuatro números ya validados. */
export function escenarioFraccion(datos: readonly number[]): Escenario {
  if (datos.length !== DATOS_FRACCION.cantidad) {
    throw new ErrorEscenario('escenarioFraccion: hacen falta exactamente cuatro números.');
  }
  // Un denominador 0 (o un valor que no es entero) haría dividir por 0 al simplificar.
  if (
    !datos.every((d) => Number.isInteger(d) && d >= DATOS_FRACCION.min && d <= DATOS_FRACCION.max)
  ) {
    throw new ErrorEscenario(
      `escenarioFraccion: cada número va de ${String(DATOS_FRACCION.min)} a ${String(DATOS_FRACCION.max)}.`,
    );
  }
  const [an, ad, bn, bd] = datos;
  if (an === undefined || ad === undefined || bn === undefined || bd === undefined) {
    throw new ErrorEscenario('escenarioFraccion: faltan números.');
  }
  const a = simplificada(an, ad);
  const b = simplificada(bn, bd);
  const sumaCruda = { num: a.num * b.den + b.num * a.den, den: a.den * b.den };
  const suma = simplificada(sumaCruda.num, sumaCruda.den);
  const resta = simplificada(a.num * b.den - b.num * a.den, a.den * b.den);
  const producto = simplificada(a.num * b.num, a.den * b.den);
  const cocienteCrudo = { num: a.num * b.den, den: a.den * b.num };
  const cociente = simplificada(cocienteCrudo.num, cocienteCrudo.den);
  const iguales = a.num === b.num && a.den === b.den;
  const m = mcd(sumaCruda.num, sumaCruda.den);
  const cuenta = (f: Par) =>
    m === 1
      ? 'la deja igual, porque ya está simplificada'
      : `la simplifica por ${String(m)}: ${texto(f)}`;

  const ops: Operacion[] = [
    fraccion(31, 'a', { num: 0, den: 1 }, false),
    fraccion(32, 'b', { num: 0, den: 1 }, false),
    ...leer(33, 'a', { num: an, den: ad }),
    ...leer(37, 'b', { num: bn, den: bd }),
    {
      op: 'nota',
      linea: 44,
      mensaje: `a + b no es magia: el compilador lo traduce a a.operator+(b). Se llama al método de a, que recibe b como parámetro.`,
    },
    {
      op: 'llamar',
      linea: 44,
      funcion: 'operator+',
      parametros: [
        { nombre: 'this', tipo: 'const Fraccion*', valor: { direccionDe: 'a' } },
        { nombre: 'otra', tipo: 'const Fraccion&', valor: { variable: 'b' } },
      ],
    },
    {
      op: 'nota',
      linea: 44,
      mensaje: `Dentro de operator+, num y den son los de a (this apunta a a) y otra es b: num * otra.den + otra.num * den = ${String(a.num)} · ${String(b.den)} + ${String(b.num)} · ${String(a.den)} = ${String(sumaCruda.num)}, y den * otra.den = ${String(a.den)} · ${String(b.den)} = ${String(sumaCruda.den)}.`,
    },
    {
      op: 'nota',
      linea: 44,
      mensaje: `return Fraccion(${String(sumaCruda.num)}, ${String(sumaCruda.den)}): el constructor ${cuenta(suma)}. Como el método es const, this es const Fraccion*: a no puede cambiar.`,
    },
    { op: 'volver', linea: 44, agrupar: true },
    fraccion(44, 'suma', suma, true),
    {
      op: 'nota',
      linea: 44,
      mensaje: `operator+ termina y su marco sale de la pila. El Fraccion que devolvió es suma = ${texto(suma)}; a y b siguen igual.`,
    },
    {
      op: 'nota',
      linea: 45,
      mensaje: `Imprime «${texto(a)} + ${texto(b)} = ${texto(suma)}». Cada cout << a es otra llamada, operator<<(cout, a), que devuelve cout para seguir la cadena.`,
    },
    fraccion(46, 'resta', resta, true),
    {
      op: 'nota',
      linea: 46,
      mensaje: `a - b es a.operator-(b): (${String(a.num)} · ${String(b.den)} − ${String(b.num)} · ${String(a.den)}) / (${String(a.den)} · ${String(b.den)}), simplificada: resta = ${texto(resta)}.`,
    },
    {
      op: 'nota',
      linea: 47,
      mensaje: `Imprime «${texto(a)} - ${texto(b)} = ${texto(resta)}».`,
    },
    fraccion(48, 'producto', producto, true),
    {
      op: 'nota',
      linea: 48,
      mensaje: `a * b es a.operator*(b): (${String(a.num)} · ${String(b.num)}) / (${String(a.den)} · ${String(b.den)}), simplificada: producto = ${texto(producto)}.`,
    },
    {
      op: 'nota',
      linea: 49,
      mensaje: `Imprime «${texto(a)} * ${texto(b)} = ${texto(producto)}».`,
    },
    {
      op: 'nota',
      linea: 52,
      mensaje: `b == Fraccion() es b.operator==(Fraccion()): crea un 0/1 temporal y compara num y den. ¿${texto(b)} es 0/1? No: se puede dividir.`,
    },
    fraccion(55, 'cociente', cociente, true),
    {
      op: 'nota',
      linea: 55,
      mensaje: `a / b es a.operator/(b): multiplica por la inversa, (${String(a.num)} · ${String(b.den)}) / (${String(a.den)} · ${String(b.num)}), simplificada: cociente = ${texto(cociente)}.`,
    },
    {
      op: 'nota',
      linea: 56,
      mensaje: `Imprime «${texto(a)} / ${texto(b)} = ${texto(cociente)}».`,
    },
    { op: 'fuera', linea: 57, nombre: 'cociente' },
    {
      op: 'nota',
      linea: 59,
      mensaje: `a == b es a.operator==(b): ¿${texto(a)} y ${texto(b)} tienen el mismo num y el mismo den? ${iguales ? 'Sí' : 'No'}.`,
    },
    iguales
      ? {
          op: 'nota',
          linea: 60,
          mensaje: `Imprime «${texto(a)} y ${texto(b)} son iguales».`,
        }
      : {
          op: 'nota',
          linea: 62,
          mensaje: `Imprime «${texto(a)} y ${texto(b)} son distintas».`,
        },
    {
      op: 'nota',
      linea: 64,
      mensaje:
        'return 0: main termina. Fraccion no pidió memoria al heap, así que no necesita destructor propio.',
    },
    { op: 'volver', linea: 65 },
  ];
  return { lineas: CODIGO_FRACCION.hasta, funcion: 'main', operaciones: ops };
}

// ---------------------------------------------------------------------------
// Vector<int>: el arreglo dinámico que crece

export const CODIGO_VECTOR = {
  ejercicio: 'estructura-de-datos/1-1-tda/vector',
  archivo: 'main.cpp',
  desde: 25,
  hasta: 77,
  relleno: [
    { desde: 27, hasta: 36, resumen: 'lee n hasta que esté entre 1 y 10' },
    { desde: 43, hasta: 47, resumen: 'lee valor (si no hay más datos, termina)' },
  ],
} as const;

/** «Tus datos»: los valores que se agregan (n es su cantidad). */
export const DATOS_VECTOR = {
  cantidad: 5,
  min: -999,
  max: 999,
  porDefecto: [3, 8, 5, 1, 7] as const,
} as const;

/** Capacidad con la que nace cada Vector (CAPACIDAD_INICIAL de Vector.h). */
export const CAPACIDAD_INICIAL = 2;

export const LINEAS_VECTOR: Readonly<Record<number, string>> = {
  26: 'int n = 0;',
  28: 'leerEntero("Cuantos valores (1 a 10): ", n)',
  32: 'if (n >= 1 && n <= MAX_CANTIDAD) {',
  39: 'Vector<int> v;',
  40: 'cout << "Al crear: cantidad " << v.getCantidad()',
  41: 'for (int i = 0; i < n; i++) {',
  42: 'int valor = 0;',
  43: 'leerEntero("Valor: ", valor)',
  48: 'v.agregar(valor);',
  49: 'cout << "Agregado: cantidad " << v.getCantidad()',
  50: '}',
  52: 'v.mostrar();',
  55: 'Vector<int> copia = v;',
  56: 'copia.asignar(0, 0);',
  58: 'copia.mostrar();',
  60: 'v.mostrar();',
  63: 'Vector<int> otro;',
  64: 'otro = copia;',
  65: 'otro.agregar(99);',
  67: 'otro.mostrar();',
  70: 'Vector<int>& mismo = otro;',
  71: 'otro = mismo;',
  73: 'otro.mostrar();',
  76: 'return 0;',
  77: '}',
};

const lista = (valores: readonly number[]): string => valores.map(String).join(' ');

/** «3, 8 y 5». */
const enumerar = (valores: readonly number[]): string => {
  const textos = valores.map(String);
  const ultimo = textos.pop();
  return textos.length === 0 ? (ultimo ?? '') : `${textos.join(', ')} y ${ultimo ?? ''}`;
};

/** Los valores y, hasta la capacidad, los lugares sin iniciar (null: new[] no los limpia). */
const bloque = (valores: readonly number[], capacidad: number): (number | null)[] => [
  ...valores,
  ...Array.from({ length: capacidad - valores.length }, () => null),
];

/**
 * Un Vector<int> en la pila: sus tres campos y su bloque del heap (`datos = new
 * int[capacidad]`), con el destructor que lo libera con delete[]. El campo nace en
 * NULL y en el mismo paso recibe el bloque, que puede traer lugares sin iniciar.
 */
function vector(linea: number, nombre: string, valores: readonly number[], capacidad: number) {
  return [
    {
      op: 'objeto',
      linea,
      nombre,
      tipo: 'Vector<int>',
      campos: [
        { nombre: 'datos', tipo: 'int*', valor: { nulo: true } },
        { nombre: 'cantidad', tipo: 'int', valor: { entero: valores.length } },
        { nombre: 'capacidad', tipo: 'int', valor: { entero: capacidad } },
      ],
      destructor: { libera: 'datos', arreglo: true },
      agrupar: true,
    },
    {
      op: 'nuevoArreglo',
      linea,
      nombre: `${nombre}.datos`,
      valores: bloque(valores, capacidad),
      agrupar: true,
    },
  ] as const satisfies readonly Operacion[];
}

/**
 * agregar(valor): si está lleno, primero crece (un paso: el bloque nuevo con la
 * copia y el viejo liberado); después escribe al final y suma 1 a cantidad.
 */
function agregar(
  linea: number,
  nombre: string,
  guardados: number[],
  capacidad: { valor: number },
  valor: number,
): Operacion[] {
  const ops: Operacion[] = [];
  if (guardados.length === capacidad.valor) {
    const nueva = capacidad.valor * 2;
    // Vector.h pide el bloque nuevo, copia y después libera el viejo. Aquí se libera
    // primero porque el campo es el único que guarda la dirección vieja; el grupo solo
    // muestra el estado final (las direcciones del heap no se reutilizan) y la nota
    // cuenta el orden real.
    ops.push(
      { op: 'liberar', linea, puntero: `${nombre}.datos`, arreglo: true, agrupar: true },
      {
        op: 'nuevoArreglo',
        linea,
        nombre: `${nombre}.datos`,
        valores: bloque(guardados, nueva),
        agrupar: true,
      },
      {
        op: 'asignar',
        linea,
        nombre: `${nombre}.capacidad`,
        valor: { entero: nueva },
        agrupar: true,
      },
      {
        op: 'nota',
        linea,
        mensaje: `agregar(${String(valor)}): está lleno (cantidad ${String(guardados.length)} = capacidad ${String(capacidad.valor)}). crecer() pide un bloque de ${String(nueva)}, copia ${enumerar(guardados)} uno por uno, libera el viejo con delete[] y guarda en datos la dirección nueva.`,
      },
    );
    capacidad.valor = nueva;
  }
  const posicion = guardados.length;
  guardados.push(valor);
  ops.push(
    { op: 'escribir', linea, puntero: `${nombre}.datos`, indice: posicion, valor, agrupar: true },
    {
      op: 'asignar',
      linea,
      nombre: `${nombre}.cantidad`,
      valor: { entero: guardados.length },
      agrupar: true,
    },
    {
      op: 'nota',
      linea,
      mensaje: `${ops.length > 0 ? 'Ahora hay' : `agregar(${String(valor)}): hay`} lugar (cantidad ${String(posicion)} < capacidad ${String(capacidad.valor)}): datos[${String(posicion)}] = ${String(valor)} y cantidad pasa a ${String(guardados.length)}.`,
    },
  );
  return ops;
}

/** El programa correcto con los valores ya validados. */
export function escenarioVector(datos: readonly number[]): Escenario {
  if (datos.length !== DATOS_VECTOR.cantidad) {
    throw new ErrorEscenario('escenarioVector: hacen falta exactamente cinco valores.');
  }
  if (!datos.every((d) => Number.isInteger(d) && d >= DATOS_VECTOR.min && d <= DATOS_VECTOR.max)) {
    throw new ErrorEscenario(
      `escenarioVector: cada valor va de ${String(DATOS_VECTOR.min)} a ${String(DATOS_VECTOR.max)}.`,
    );
  }
  const n = datos.length;
  const v: number[] = [];
  const capacidadV = { valor: CAPACIDAD_INICIAL };
  const ops: Operacion[] = [
    { op: 'declarar', linea: 26, nombre: 'n', tipo: 'int', valor: { entero: 0 } },
    { op: 'asignar', linea: 28, nombre: 'n', valor: { entero: n } },
    {
      op: 'nota',
      linea: 32,
      mensaje: `¿${String(n)} está entre 1 y 10? Sí: sale del ciclo con n = ${String(n)}.`,
    },
    ...vector(39, 'v', [], CAPACIDAD_INICIAL),
    {
      op: 'nota',
      linea: 39,
      mensaje: `v vive en la pila con cantidad 0 y capacidad ${String(CAPACIDAD_INICIAL)}. Su constructor pide ${String(CAPACIDAD_INICIAL)} int al heap con new[] (sin valor todavía) y guarda la dirección en datos.`,
    },
    {
      op: 'nota',
      linea: 40,
      mensaje: `Imprime «Al crear: cantidad 0, capacidad ${String(CAPACIDAD_INICIAL)}».`,
    },
  ];
  datos.forEach((valor, i) => {
    ops.push(
      i === 0
        ? { op: 'declarar', linea: 41, nombre: 'i', tipo: 'int', valor: { entero: 0 } }
        : { op: 'asignar', linea: 41, nombre: 'i', valor: { entero: i } },
      { op: 'declarar', linea: 42, nombre: 'valor', tipo: 'int', valor: { entero: 0 } },
      { op: 'asignar', linea: 43, nombre: 'valor', valor: { entero: valor } },
      ...agregar(48, 'v', v, capacidadV, valor),
      {
        op: 'nota',
        linea: 49,
        mensaje: `Imprime «Agregado: cantidad ${String(v.length)}, capacidad ${String(capacidadV.valor)}».`,
      },
      { op: 'fuera', linea: 50, nombre: 'valor' },
    );
  });
  ops.push(
    { op: 'asignar', linea: 41, nombre: 'i', valor: { entero: n }, agrupar: true },
    { op: 'fuera', linea: 41, nombre: 'i', agrupar: true },
    {
      op: 'nota',
      linea: 41,
      mensaje: `i llega a ${String(n)}: ¿${String(n)} < ${String(n)}? No. El ciclo termina e i deja de existir.`,
    },
    { op: 'nota', linea: 52, mensaje: `Imprime «Vector: ${lista(v)}».` },
  );

  const copia = [...v];
  const capacidadCopia = capacidadV.valor;
  ops.push(...vector(55, 'copia', copia, capacidadCopia), {
    op: 'nota',
    linea: 55,
    mensaje: `Constructor de copia: copia pide su propio bloque de ${String(capacidadCopia)} y copia ${enumerar(copia)}. v y copia no comparten nada.`,
  });
  copia[0] = 0;
  ops.push(
    { op: 'escribir', linea: 56, puntero: 'copia.datos', indice: 0, valor: 0 },
    { op: 'nota', linea: 58, mensaje: `Imprime «Copia con el primero en 0: ${lista(copia)}».` },
    {
      op: 'nota',
      linea: 60,
      mensaje: `Imprime «Original igual: ${lista(v)}»: el bloque de v no se tocó.`,
    },
    ...vector(63, 'otro', [], CAPACIDAD_INICIAL),
    {
      op: 'nota',
      linea: 63,
      mensaje: `otro nace vacío, con su propio bloque de ${String(CAPACIDAD_INICIAL)}.`,
    },
    // operator=: Vector.h pide el bloque nuevo, copia y después libera el viejo (ver agregar).
    { op: 'liberar', linea: 64, puntero: 'otro.datos', arreglo: true, agrupar: true },
    {
      op: 'nuevoArreglo',
      linea: 64,
      nombre: 'otro.datos',
      valores: bloque(copia, capacidadCopia),
      agrupar: true,
    },
    {
      op: 'asignar',
      linea: 64,
      nombre: 'otro.cantidad',
      valor: { variable: 'copia.cantidad' },
      agrupar: true,
    },
    {
      op: 'asignar',
      linea: 64,
      nombre: 'otro.capacidad',
      valor: { variable: 'copia.capacidad' },
      agrupar: true,
    },
    {
      op: 'nota',
      linea: 64,
      mensaje: `otro ya existe, así que se usa operator=: pide un bloque de ${String(capacidadCopia)}, copia ${enumerar(copia)}, libera con delete[] el bloque viejo de otro y copia cantidad y capacidad.`,
    },
  );
  const otro = [...copia];
  const capacidadOtro = { valor: capacidadCopia };
  ops.push(...agregar(65, 'otro', otro, capacidadOtro, 99), {
    op: 'nota',
    linea: 67,
    mensaje: `Imprime «Otro, copia de la copia con 99 al final: ${lista(otro)}».`,
  });
  ops.push(
    {
      op: 'declarar',
      linea: 70,
      nombre: 'mismo',
      tipo: 'Vector<int>&',
      valor: { variable: 'otro' },
    },
    {
      op: 'nota',
      linea: 71,
      mensaje:
        'otro = mismo: mismo es otro, así que dentro de operator= this == &otro y no se copia ni se libera nada.',
    },
    {
      op: 'nota',
      linea: 73,
      mensaje: `Imprime «Otro despues de asignarse a si mismo: ${lista(otro)}».`,
    },
    {
      op: 'nota',
      linea: 76,
      mensaje:
        'return 0: main termina. Al cerrar la llave corren los destructores, en orden inverso: cada uno libera su bloque con delete[].',
    },
    { op: 'volver', linea: 77 },
  );
  return { lineas: CODIGO_VECTOR.hasta, funcion: 'main', operaciones: ops };
}

/** Trampa: crecer() sin el delete[] del bloque viejo (código propio de la trampa). */
export const CODIGO_CRECER_SIN_DELETE = [
  '// crecer() SIN delete[] datos; antes de datos = nuevo;',
  'Vector<int> v;      // capacidad 2',
  'v.agregar(3);',
  'v.agregar(8);',
  'v.agregar(5);       // crece: datos pasa al bloque de 4',
  'return 0;           // el destructor libera solo el bloque de 4',
  '}',
] as const;

export function escenarioCrecerSinDelete(): Escenario {
  const guardados: number[] = [];
  const ops: Operacion[] = [
    {
      op: 'nota',
      linea: 1,
      mensaje: 'Este crecer() copia en el bloque nuevo, pero olvida liberar el viejo.',
    },
    ...vector(2, 'v', [], CAPACIDAD_INICIAL),
    {
      op: 'nota',
      linea: 2,
      mensaje: 'v nace con un bloque de 2 en el heap.',
    },
  ];
  [3, 8].forEach((valor, i) => {
    guardados.push(valor);
    ops.push(
      { op: 'escribir', linea: 3 + i, puntero: 'v.datos', indice: i, valor, agrupar: true },
      {
        op: 'asignar',
        linea: 3 + i,
        nombre: 'v.cantidad',
        valor: { entero: guardados.length },
        agrupar: true,
      },
      {
        op: 'nota',
        linea: 3 + i,
        mensaje: `Hay lugar: datos[${String(i)}] = ${String(valor)} y cantidad pasa a ${String(i + 1)}.`,
      },
    );
  });
  ops.push(
    // Sin el delete[]: el campo pasa al bloque nuevo y el viejo queda sin nadie que lo apunte.
    { op: 'nuevoArreglo', linea: 5, nombre: 'v.datos', valores: [3, 8, 5, null], agrupar: true },
    { op: 'asignar', linea: 5, nombre: 'v.capacidad', valor: { entero: 4 }, agrupar: true },
    { op: 'asignar', linea: 5, nombre: 'v.cantidad', valor: { entero: 3 }, agrupar: true },
    {
      op: 'nota',
      linea: 5,
      mensaje:
        'Está lleno: crecer() pide un bloque de 4 y copia 3 y 8, pero no libera el de 2. datos ya apunta al nuevo: nadie guarda la dirección del viejo y queda perdido (fuga).',
    },
    {
      op: 'nota',
      linea: 6,
      mensaje:
        'main termina: el destructor libera el bloque de 4, el único que conoce. El de 2 nunca se libera.',
    },
    { op: 'volver', linea: 7 },
  );
  return { lineas: CODIGO_CRECER_SIN_DELETE.length, funcion: 'main', operaciones: ops };
}

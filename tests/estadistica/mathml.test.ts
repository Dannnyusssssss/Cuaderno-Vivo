// Fórmulas en MathML: el analizador (árbol, lista blanca, errores con posición)
// y el HTML del componente Mat (sin set:html, texto escapado, props validadas).

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Mat from '../../src/components/estadistica/Mat.astro';
import { etiquetas } from '../../scripts/lib/dist.ts';
import {
  analizarMat,
  ATRIBUTOS_PERMITIDOS,
  ETIQUETAS_CAJA,
  ETIQUETAS_HOJA,
  textoDeMat,
  type NodoMat,
} from '../../src/lib/estadistica/mathml.ts';

function etiquetasDe(nodo: NodoMat): string[] {
  if ('texto' in nodo) return [nodo.tipo];
  return [nodo.tipo, ...nodo.hijos.flatMap(etiquetasDe)];
}

function atributosDe(nodo: NodoMat): string[] {
  const propios = Object.keys(nodo.atributos ?? {});
  if ('texto' in nodo) return propios;
  return [...propios, ...nodo.hijos.flatMap(atributosDe)];
}

/** Forma compacta del árbol para comparar: «mfrac(mi:a,mi:b)». */
function forma(nodo: NodoMat): string {
  if ('texto' in nodo) return `${nodo.tipo}:${nodo.texto}`;
  return `${nodo.tipo}(${nodo.hijos.map(forma).join(',')})`;
}

describe('analizarMat: fórmulas de la Unidad 1', () => {
  const casos: [string, string][] = [
    ['\\bar{x}', 'x¯'],
    ['s^2', 's2'],
    ['P(A \\cup B)', 'P(A∪B)'],
    ['P(B|A)', 'P(B|A)'],
    ['\\binom{n}{x} p^x (1-p)^{n-x}', '(nx)px(1−p)n−x'],
    ['\\mu = E[X]', 'μ=E[X]'],
    ['\\sigma^2 = V[X]', 'σ2=V[X]'],
    ["P(A') = 1 - P(A)", 'P(A′)=1−P(A)'],
    ['F(x) = 1 - e^{-\\lambda x}', 'F(x)=1−e−λx'],
    ['\\op{Sop}(X) = \\{0, 1, 2\\}', 'Sop(X)={0,1,2}'],
    ['0,1667', '0,1667'],
    ['\\text{número de éxitos}', 'número de éxitos'],
  ];
  it.each(casos)('%s', (expr, texto) => {
    expect(textoDeMat(analizarMat(expr))).toBe(texto);
  });

  it('fracciones, raíces, sumas e integrales', () => {
    expect(forma(analizarMat('\\frac{a}{b}'))).toBe('mrow(mfrac(mi:a,mi:b))');
    expect(forma(analizarMat('\\sqrt{s^2}'))).toBe('mrow(msqrt(msup(mi:s,mn:2)))');
    expect(forma(analizarMat('\\sum_{i=1}^{n} x_i'))).toBe(
      'mrow(msubsup(mo:∑,mrow(mi:i,mo:=,mn:1),mi:n),msub(mi:x,mi:i))',
    );
    // En bloque, la suma lleva los límites arriba y abajo; la integral, no.
    expect(forma(analizarMat('\\sum_{i=1}^{n} x_i', { bloque: true }))).toMatch(
      /^mrow\(munderover/,
    );
    expect(forma(analizarMat('\\int_a^b f(x) dx', { bloque: true }))).toMatch(/^mrow\(msubsup/);
  });

  it('el coeficiente binomial no dibuja la raya de fracción', () => {
    const raiz = analizarMat('\\binom{n}{x}');
    expect(JSON.stringify(raiz)).toContain('"linethickness":"0"');
  });

  it('números: la coma pegada a dígitos es decimal; con espacio, separa', () => {
    expect(forma(analizarMat('3,5'))).toBe('mrow(mn:3,5)');
    expect(forma(analizarMat('3, 5'))).toBe('mrow(mn:3,mo:,,mn:5)');
    expect(forma(analizarMat('2.25'))).toBe('mrow(mn:2.25)');
  });

  it('solo produce etiquetas y atributos de la lista blanca', () => {
    const todo = analizarMat(
      '\\frac{\\sum_{i=1}^{n}(x_i - \\bar{x})^2}{n-1} \\, \\hat{p} \\binom{N}{n} \\sqrt{2} \\op{DE} \\text{y}',
      { bloque: true },
    );
    const permitidas = new Set<string>([...ETIQUETAS_HOJA, ...ETIQUETAS_CAJA]);
    for (const e of etiquetasDe(todo)) expect(permitidas.has(e), e).toBe(true);
    const atributos = new Set<string>(ATRIBUTOS_PERMITIDOS);
    for (const a of atributosDe(todo)) expect(atributos.has(a), a).toBe(true);
  });
});

describe('analizarMat: rechaza con posición', () => {
  const malos: [string, RegExp][] = [
    ['', /vacía/],
    ['   ', /vacía/],
    ['\\frac{a}', /falta un argumento/],
    ['{a', /falta cerrar la llave/],
    ['a}', /sobra una llave/],
    ['\\foo', /comando desconocido «\\foo»/],
    ['\\', /falta el nombre del comando/],
    ['x^2^3', /exponente «\^» repetido/],
    ['^2', /sin nada antes/],
    ['μ', /carácter no permitido «μ»/],
    ['a & b', /carácter no permitido «&»/],
    ['a"b', /carácter no permitido/],
    ['\\text{<b>}', /solo admite letras/],
    ['\\text{a}b}', /sobra una llave/],
    ['\\text{abc', /falta cerrar la llave/],
    ['\\text{x\\y}', /solo admite letras/],
    ['a‮b', /control o invisibles/],
  ];
  it.each(malos)('«%s»', (expr, motivo) => {
    expect(() => analizarMat(expr)).toThrow(motivo);
  });

  it('«<script>» es solo texto matemático: operadores y letras, nada más', () => {
    const raiz = analizarMat('<script>');
    expect(new Set(etiquetasDe(raiz))).toEqual(new Set(['mrow', 'mo', 'mi']));
  });

  it('el mensaje dice la posición (1 = primer carácter)', () => {
    expect(() => analizarMat('ab\\foo')).toThrow(/posición 3/);
  });

  it('topes de largo, profundidad y tamaño', () => {
    expect(() => analizarMat('x'.repeat(401))).toThrow(/demasiado larga/);
    expect(() => analizarMat(`${'{'.repeat(20)}x${'}'.repeat(20)}`)).toThrow(/niveles anidados/);
    expect(() => analizarMat('\\sqrt{'.repeat(15) + 'x' + '}'.repeat(15))).toThrow(
      /niveles anidados/,
    );
    expect(() => analizarMat('x+'.repeat(199) + 'x')).not.toThrow();
  });

  it('una entrada que no es texto', () => {
    expect(() => analizarMat(42 as unknown as string)).toThrow(/debe ser un texto/);
  });
});

describe('componente Mat', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });
  const pintar = (props: Record<string, unknown>) => contenedor.renderToString(Mat, { props });

  it('en línea: <math> sin display, con el árbol', async () => {
    const html = await pintar({ expr: '\\bar{x} = \\frac{\\sum x}{n}' });
    const lista = etiquetas(html);
    const math = lista.filter((e) => e.nombre === 'math');
    expect(math).toHaveLength(1);
    expect(math[0]?.atributos.has('display')).toBe(false);
    expect(lista.some((e) => e.nombre === 'mfrac')).toBe(true);
    expect(lista.some((e) => e.nombre === 'mover')).toBe(true);
    expect(html).not.toContain('<figure');
  });

  it('en bloque: figura centrada con pie y marca esencial', async () => {
    const html = await pintar({
      expr: 's^2 = \\frac{\\sum (x - \\bar{x})^2}{n - 1}',
      bloque: true,
      descripcion: 'Varianza muestral',
      esencial: true,
    });
    const lista = etiquetas(html);
    expect(lista.find((e) => e.nombre === 'math')?.atributos.get('display')).toBe('block');
    expect(lista.find((e) => e.nombre === 'figure')?.atributos.get('data-esencial')).toBe('');
    expect(html).toContain('Varianza muestral');
  });

  it('el texto se escapa', async () => {
    const html = await pintar({ expr: 'a < b' });
    expect(html).toContain('&lt;');
    expect(html).not.toMatch(/<\s*b\b/);
  });

  it('props inválidas detienen el build', async () => {
    await expect(pintar({ expr: 'x', estilo: 'rojo' })).rejects.toThrow(/prop desconocida/);
    await expect(pintar({ expr: 'x', descripcion: 'pie' })).rejects.toThrow(/solo van con/);
    await expect(pintar({ expr: 'x', esencial: true })).rejects.toThrow(/solo van con/);
    await expect(pintar({ expr: 'x', bloque: 'sí' })).rejects.toThrow(/va sin valor/);
    await expect(pintar({ expr: '\\foo' })).rejects.toThrow(/comando desconocido/);
    await expect(pintar({})).rejects.toThrow(/debe ser un texto/);
  });
});

it('conserva los espacios de los bordes de \\text', () => {
  expect(textoDeMat(analizarMat('a \\text{ y } b'))).toBe('a\u00a0y\u00a0b');
  expect(textoDeMat(analizarMat('\\text{dos palabras}'))).toBe('dos palabras');
});

describe('paréntesis', () => {
  const estirables = (expr: string): boolean[] => {
    const lista: boolean[] = [];
    const recorrer = (n: NodoMat): void => {
      if ('texto' in n) {
        if (n.tipo === 'mo' && '()[]'.includes(n.texto)) {
          lista.push(n.atributos?.stretchy !== 'false');
        }
      } else n.hijos.forEach(recorrer);
    };
    recorrer(analizarMat(expr));
    return lista;
  };

  it('solo crecen los que encierran algo alto', () => {
    expect(estirables('f(x) = \\frac{a}{b}')).toEqual([false, false]);
    expect(estirables('(\\frac{a}{b})^2 + V[X]')).toEqual([true, true, false, false]);
    expect(estirables('(1 - p)^{n - x}')).toEqual([false, false]);
    expect(estirables('([0, 1)) + \\frac{a}{b}')).toEqual([false, false, false, false]);
    expect(estirables('((\\frac{a}{b}) + (c))')).toEqual([true, true, true, false, false, true]);
  });

  it('uno sin pareja queda como estaba', () => {
    expect(estirables('a) + (b')).toEqual([true, true]);
  });
});

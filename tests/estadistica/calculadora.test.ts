// Calculadora descriptiva: el borde de validación de la entrada (válidas,
// inválidas y bordes), el resumen (contra R), el código R equivalente, el plan
// de los gráficos (lista blanca) y el HTML del componente. La isla solo pinta
// lo que estas funciones calculan; su prueba en el navegador está en el informe.

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import CalculadoraDescriptiva from '../../src/components/estadistica/CalculadoraDescriptiva.astro';
import { etiquetas } from '../../scripts/lib/dist.ts';
import {
  CLAVES_RESUMEN,
  codigoR,
  descripcionGraficos,
  planGraficos,
  resumirMuestra,
  textosDelResumen,
} from '../../src/lib/estadistica/calculadora.ts';
import { ATRIBUTOS_SVG, ETIQUETAS_SVG, type NodoSvg } from '../../src/lib/estadistica/nodo-svg.ts';
import {
  LARGO_MAXIMO,
  VALORES_MAXIMOS,
  escribirDatos,
  leerDatos,
  literal,
} from '../../src/lib/estadistica/entrada-datos.ts';

const A = [12, 15, 15, 17, 18, 19, 21, 22, 22, 22, 25, 41];

function valoresDe(texto: string): number[] {
  const r = leerDatos(texto);
  if (!r.ok) throw new Error(r.error);
  return r.valores;
}
function errorDe(texto: unknown): string {
  const r = leerDatos(texto);
  if (r.ok) throw new Error('Se esperaba un error.');
  return r.error;
}

describe('entrada: lo que se acepta', () => {
  it('espacios, saltos de línea, tabuladores y punto y coma separan', () => {
    expect(valoresDe('1 2\n3\t4;5 ; 6')).toEqual([1, 2, 3, 4, 5, 6]);
    expect(valoresDe('  7;;8  \r\n')).toEqual([7, 8]);
  });

  it('coma o punto decimal, con signo', () => {
    expect(valoresDe('12,5 12.5 -3,25 +4 0,1')).toEqual([12.5, 12.5, -3.25, 4, 0.1]);
  });

  it('bordes: exactamente 2 y exactamente 500 valores; magnitud 1e9', () => {
    expect(valoresDe('1 2')).toHaveLength(2);
    expect(valoresDe(Array(VALORES_MAXIMOS).fill('3').join(' '))).toHaveLength(VALORES_MAXIMOS);
    expect(valoresDe('1000000000 -1000000000')).toEqual([1e9, -1e9]);
  });
});

describe('entrada: lo que se rechaza, con un mensaje claro', () => {
  it('comas como separador: lo dice', () => {
    expect(errorDe('1,2,3')).toMatch(/¿Separaste con comas\?/);
    expect(errorDe('4 1,5,2')).toMatch(/«1,5,2» \(el valor 2\)/);
    expect(errorDe('1.5.2 3')).toMatch(/¿Separaste con comas\?/);
    expect(errorDe('1,2')).toMatch(/Solo hay un número \(1,2\): la coma es el decimal/);
  });

  it('caracteres, notación científica, separadores de miles y vacíos', () => {
    expect(errorDe('1 2 tres')).toMatch(/«tres» \(el valor 3\) no es un número/);
    expect(errorDe('1e5 2')).toMatch(/no es un número/);
    expect(errorDe('1 2 <b>')).toMatch(/no es un número/);
    expect(errorDe('1 NaN')).toMatch(/no es un número/);
    expect(errorDe('1 Infinity')).toMatch(/no es un número/);
    expect(errorDe('1 .5')).toMatch(/no es un número/);
    expect(errorDe('1 2,')).toMatch(/no es un número/);
    expect(errorDe('')).toMatch(/al menos 2/);
    expect(errorDe('   ;  ')).toMatch(/al menos 2/);
    expect(errorDe('7')).toMatch(/al menos 2/);
  });

  it('topes: más de 500 valores, texto demasiado largo, magnitud', () => {
    expect(
      errorDe(
        Array(VALORES_MAXIMOS + 1)
          .fill('1')
          .join(' '),
      ),
    ).toMatch(/el máximo es 500/);
    expect(errorDe('1 '.repeat(LARGO_MAXIMO))).toMatch(/demasiado largo/);
    expect(errorDe('1 1000000001')).toMatch(/demasiado grande/);
    expect(errorDe(`1 ${'9'.repeat(13)}`)).toMatch(/no es un número/);
  });

  it('lo que no es texto', () => {
    expect(errorDe(42)).toMatch(/como texto/);
    expect(errorDe(null)).toMatch(/como texto/);
  });

  it('el mensaje recorta lo escrito', () => {
    expect(errorDe(`1 ${'x'.repeat(100)}`)).toContain(`«${'x'.repeat(20)}…»`);
  });
});

describe('escribir los datos', () => {
  it('literales sin notación científica, y la vuelta da lo mismo', () => {
    expect(literal(1e-7)).toBe('0.0000001');
    expect(literal(-2.5)).toBe('-2.5');
    expect(literal(1e9)).toBe('1000000000');
    const datos = [12.5, -3.25, 0.0000001, 1e9, 7];
    expect(escribirDatos(datos)).toBe('12,5 -3,25 0,0000001 1000000000 7');
    expect(valoresDe(escribirDatos(datos))).toEqual(datos);
  });
});

describe('resumen (valores de R 4.6.1)', () => {
  it('medidas, tres Q1 y lo que dibuja boxplot()', () => {
    const r = resumirMuestra(A);
    expect(r.n).toBe(12);
    expect(r.media).toBe(20.75);
    expect(r.mediana).toBe(20);
    expect(r.modas).toEqual([22]);
    expect(r.rango).toBe(29);
    expect(r.q1).toEqual({ mano: 15.5, quantile: 16.5, boxplot: 16 });
    expect(r.caja).toEqual({
      bisagras: [16, 22],
      mediana: 20,
      bigotes: [12, 25],
      vallas: [7, 31],
      atipicos: [41],
    });
    expect(r.asimetria).toBeCloseTo(1.500338, 6);
    expect(r.curtosis).toBeCloseTo(1.947836, 6);
  });

  it('datos constantes: sin asimetría ni curtosis, varianza 0', () => {
    const r = resumirMuestra([5, 5, 5]);
    expect(r.varianza).toBe(0);
    expect(r.asimetria).toBeNull();
    expect(textosDelResumen(r)['asimetria']).toMatch(/datos constantes/);
    expect(textosDelResumen(r)['atipicos']).toBe('ninguno');
  });

  it('textos: todas las claves, con coma decimal; sin moda si nada se repite', () => {
    const t = textosDelResumen(resumirMuestra([1.5, 2, 3]));
    expect(Object.keys(t).sort()).toEqual([...CLAVES_RESUMEN].sort());
    expect(t['media']).toBe('2,1667');
    expect(t['moda']).toMatch(/^no hay/);
  });
});

describe('código R equivalente', () => {
  it('trae los datos exactos, con punto decimal, en líneas de hasta 72 caracteres', () => {
    const datos = Array.from({ length: 60 }, (_, i) => Number((i * 1.37 - 20).toFixed(2)));
    const codigo = codigoR(datos);
    const vector = codigo.slice(0, codigo.indexOf(')') + 1);
    for (const linea of vector.split('\n')) expect(linea.length).toBeLessThanOrEqual(72);
    const leidos = vector
      .replace('x <- c(', '')
      .replace(')', '')
      .split(',')
      .map((v) => Number(v.trim()));
    expect(leidos).toEqual(datos);
    expect(codigo).toContain('quantile(x, 0.25, type = 6)');
    expect(codigo).toContain('fivenum(x)[2]');
    expect(codigo).toContain('boxplot.stats(x)$out');
    expect(codigo).not.toMatch(/,\d/); // sin coma decimal en R
  });
});

describe('plan de los gráficos', () => {
  const todos = (n: NodoSvg): NodoSvg[] => [n, ...(n.hijos ?? []).flatMap(todos)];

  it('un punto por dato, un círculo por atípico, dos vallas', () => {
    const plan = planGraficos(A);
    const puntos = todos(plan.puntos).filter((n) => n.atributos.class === 'grafico-vivo__punto');
    expect(puntos).toHaveLength(A.length);
    const caja = todos(plan.caja);
    expect(caja.filter((n) => n.atributos.class === 'grafico-vivo__atipico')).toHaveLength(1);
    expect(caja.filter((n) => n.atributos.class === 'grafico-vivo__valla')).toHaveLength(2);
    expect(caja.some((n) => n.texto === 'Atípico: 41')).toBe(true);
  });

  it('solo etiquetas y atributos de la lista blanca; coordenadas finitas', () => {
    for (const datos of [A, [5, 5, 5], [-1e9, 1e9], Array.from({ length: 500 }, (_, i) => i % 7)]) {
      const plan = planGraficos(datos);
      for (const n of [...todos(plan.puntos), ...todos(plan.caja)]) {
        expect((ETIQUETAS_SVG as readonly string[]).includes(n.etiqueta)).toBe(true);
        for (const [nombre, valor] of Object.entries(n.atributos)) {
          expect((ATRIBUTOS_SVG as readonly string[]).includes(nombre), nombre).toBe(true);
          if (/^(x|y|cx|cy|r|x1|x2|y1|y2|width|height)$/.test(nombre)) {
            expect(Number.isFinite(Number(valor)), `${nombre}=${valor}`).toBe(true);
          }
        }
      }
    }
  });

  it('descripciones para lectores de pantalla', () => {
    const d = descripcionGraficos(resumirMuestra(A));
    expect(d.puntos).toBe('Diagrama de puntos de 12 datos, de 12 a 41.');
    expect(d.caja).toMatch(/vallas en 7 y 31, 1 atípico\./);
  });
});

describe('componente', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });
  const pintar = (props: Record<string, unknown>) =>
    contenedor.renderToString(CalculadoraDescriptiva, { props });

  it('pinta el ejemplo desde el build, con la etiqueta de la entrada y todo listo para montar', async () => {
    const html = await pintar({ id: 'calc-prueba', datos: A, esencial: true });
    const todas = etiquetas(html);
    const raiz = todas.find((e) => e.atributos.has('data-calculadora'));
    expect(raiz?.atributos.get('data-esencial')).toBe('');
    const campo = todas.find((e) => e.nombre === 'textarea');
    expect(campo?.atributos.get('id')).toBe('calc-prueba-entrada');
    expect(campo?.atributos.get('aria-describedby')).toBe('calc-prueba-ayuda calc-prueba-error');
    expect(todas.find((e) => e.nombre === 'label')?.atributos.get('for')).toBe(
      'calc-prueba-entrada',
    );
    expect(html).toContain('punto y coma (;)');
    expect(html).toContain('coma o punto: 12,5 o 12.5');
    expect(html).toContain('12 15 15 17 18 19 21 22 22 22 25 41</textarea');
    const boton = todas.find((e) => e.atributos.has('data-calcular'));
    expect(boton?.atributos.get('aria-disabled')).toBe('true');
    expect(boton?.atributos.get('type')).toBe('button');
    const valores = todas
      .filter((e) => e.atributos.has('data-valor'))
      .map((e) => e.atributos.get('data-valor'));
    expect([...valores].sort()).toEqual([...CLAVES_RESUMEN].sort());
    expect(html).toMatch(/data-valor="q1-mano"[^>]*>\s*15,5/);
    expect(html).toMatch(/data-valor="q1-quantile"[^>]*>\s*16,5/);
    expect(html).toMatch(/data-valor="q1-boxplot"[^>]*>\s*16\s*</);
    expect(
      todas.filter((e) => e.nombre === 'svg' && e.atributos.get('role') === 'img'),
    ).toHaveLength(2);
    expect(todas.filter((e) => e.nombre === 'circle').length).toBe(A.length + 1);
    expect(html).toContain('class="c-number"');
    expect(todas.some((e) => e.atributos.has('style'))).toBe(false);
    expect(todas.some((e) => e.atributos.get('role') === 'alert')).toBe(true);
  });

  it('props inválidas detienen el build', async () => {
    await expect(pintar({ id: 'Calc', datos: A })).rejects.toThrow(/«id»/);
    await expect(pintar({ datos: A })).rejects.toThrow(/«id»/);
    await expect(pintar({ id: 'c', datos: '1 2' })).rejects.toThrow(/debe ser una lista/);
    await expect(pintar({ id: 'c', datos: [1] })).rejects.toThrow(/al menos 2/);
    await expect(pintar({ id: 'c', datos: [1, 'x'] })).rejects.toThrow(/no es un número/);
    await expect(pintar({ id: 'c', datos: Array(501).fill(1) })).rejects.toThrow(/máximo es 500/);
    await expect(pintar({ id: 'c', datos: A, color: 'rojo' })).rejects.toThrow(/prop desconocida/);
  });
});

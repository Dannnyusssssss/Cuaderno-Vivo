// Trazas de expresión (Hito 5 C0): la respuesta la calcula el motor de
// expresiones; el lector escribe los símbolos separados por espacios y la
// corrección no lo penaliza por el formato (espacios de más, mayúsculas, comas).

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Traza from '../src/components/Traza.astro';
import { etiquetas } from '../scripts/lib/dist.ts';
import {
  prepararDefinicionExpresion,
  TRAZAS,
  type DefinicionTrazaExpresion,
  type PreguntaTrazaExpresion,
} from '../src/engines/trazas/index.ts';
import {
  FORMATO_EXPRESION,
  fichasExpresion,
  PILA_VACIA,
  revisarTraza,
} from '../src/lib/practica.ts';

const GUIA = {
  anotar: ['Tres columnas: símbolo, pila y salida.'],
  marcar: ['La cima a la derecha.'],
  comprobaciones: ['La pila termina vacía.', 'La salida tiene todos los operandos.'],
} as const;

const def = (...preguntas: PreguntaTrazaExpresion[]): DefinicionTrazaExpresion => ({
  titulo: 'Traza de prueba',
  codigo: { tipo: 'trampa', lineas: ['// conversor'] },
  guia: GUIA,
  preguntas,
});

const una = (p: PreguntaTrazaExpresion) => {
  const q = prepararDefinicionExpresion(def(p), 'prueba').preguntas[0];
  if (q === undefined) throw new Error('sin pregunta');
  return q;
};

describe('fichasExpresion', () => {
  it.each([
    ['a b c d - * +', 'A B C D - * +'],
    ['  a  b   c d - * +  ', 'A B C D - * +'],
    ['A B C D - * +', 'A B C D - * +'],
    ['abcd-*+', 'A B C D - * +'],
    ['a, b, c', 'A B C'],
    ['+ * (', '+ * ('],
    ['{ [ (', '{ [ ('],
    ['6 2 3 + * 4 -', '6 2 3 + * 4 -'],
    ['26', '26'],
    ['-4', '-4'],
    ['30 -4', '30 -4'],
    ['8 4 -', '8 4 -'],
    ['007', '7'],
    ['-0', '0'],
    // Pegado de otro sitio: espacio duro, finos y saltos de línea separan.
    ['a b c d　+', 'A B C D +'],
    ['a b\r\nc', 'A B C'],
    ['a -> b -> +', 'A B +'],
    ['a → b', 'A B'],
    // Tras un operando, «-» separa; si no, es el signo.
    ['6-4', '6 - 4'],
    ['8 4-2', '8 4 - 2'],
    ['a-4', 'A - 4'],
    ['(-4)', '( -4 )'],
    // Una tira enorme no pasa a notación exponencial: queda tal cual (nunca coincide).
    ['9'.repeat(120), '9'.repeat(120)],
    ['12345678', '12345678'],
    ['vacía', PILA_VACIA],
    [' vacía ', PILA_VACIA],
    ['  Vacia ', PILA_VACIA],
    ['', ''],
    ['   ', ''],
  ])('%j → %j', (entrada, esperado) => {
    expect(fichasExpresion(entrada)).toBe(esperado);
  });

  it.each(['a ; b', 'a = b', 'á b', '<b>', 'a​b', '1 % 2', 'vacía a'])(
    '%j no se puede leer (null)',
    (entrada) => {
      expect(fichasExpresion(entrada)).toBeNull();
    },
  );

  it('es lineal y sin regex: 100 000 caracteres en poco tiempo', () => {
    // Holgado a propósito (CI lento): un recorrido cuadrático tardaría segundos.
    const largo = 'a + -1 '.repeat(14_000);
    const t0 = performance.now();
    expect(fichasExpresion(largo)).not.toBeNull();
    expect(performance.now() - t0).toBeLessThan(1000);
    const fuente = readFileSync('src/lib/practica.ts', 'utf8');
    const cuerpo = fuente.slice(fuente.indexOf('export function fichasExpresion'));
    const fin = cuerpo.indexOf('\n}\n');
    expect(cuerpo.slice(0, fin)).not.toMatch(
      /\/[^/\s*][^/\n]*\/[gimsuy]*\.(test|exec)|\.replace\(|\.match\(|\.split\(/,
    );
  });
});

describe('revisarTraza con expresión', () => {
  it('espacios de más, mayúsculas y comas no penalizan', () => {
    for (const escrito of [
      'a b c d - * +',
      '  a  b c  d - * + ',
      'A B C D - * +',
      'a,b,c,d,-,*,+',
    ]) {
      expect(revisarTraza(escrito, 'A B C D - * +', false, {}, true).estado).toBe('bien');
    }
  });

  it('el orden y los operadores sí cuentan', () => {
    expect(revisarTraza('a b c d + * -', 'A B C D - * +', false, {}, true).estado).toBe('mal');
    expect(revisarTraza('a b c d', 'A B C D - * +', false, {}, true).estado).toBe('mal');
  });

  it('vacío, ilegible y error típico', () => {
    expect(revisarTraza('   ', 'A B', false, {}, true).estado).toBe('vacio');
    // Un carácter que no se lee es un problema de formato, no un intento equivocado.
    expect(revisarTraza('a ; b', 'A B', false, {}, true)).toEqual({
      estado: 'mal',
      ilegible: true,
    });
    expect(revisarTraza('A B +.', 'A B +', false, {}, true)).toEqual({
      estado: 'mal',
      ilegible: true,
    });
    expect(FORMATO_EXPRESION).toContain('separados por espacios');
    // Lo que no es texto no se lee (como en las trazas de memoria).
    expect(revisarTraza(42, 'A B', false, {}, true).estado).toBe('vacio');
    expect(revisarTraza('a'.repeat(500), 'A B', false, {}, true).estado).toBe('mal');
    expect(revisarTraza('b a', 'A B', false, { 'B A': 'Al revés.' }, true)).toEqual({
      estado: 'mal',
      significa: 'Al revés.',
    });
  });

  it('sin el indicador de expresión, la traza de memoria sigue igual', () => {
    expect(revisarTraza('5 -> 8 -> 3', '5 8 3', true).estado).toBe('bien');
  });
});

describe('prepararDefinicionExpresion: respuestas del motor', () => {
  it('postfija del ejemplo de clase', () => {
    const q = una({
      consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a + b * (c - d)' },
      pista: 'p',
    });
    expect(q.esperada).toBe('A B C D - * +');
    expect(q.respuesta).toBe('a b c d - * +');
    expect(q.texto).toContain('separados por espacios');
    expect(q.expresion).toBe(true);
    expect(q.cadena).toBe(false);
    expect('linea' in q).toBe(false);
  });

  it('prefija (la salida ya invertida) y ^ por la derecha', () => {
    expect(
      una({
        consulta: { tipo: 'expresion', tarea: 'prefija', expresion: 'a + b * (c - d)' },
        pista: 'p',
      }).esperada,
    ).toBe('+ A * B - C D');
    expect(
      una({
        consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a ^ b ^ c' },
        pista: 'p',
      }).esperada,
    ).toBe('A B C ^ ^');
  });

  it('evaluar: el resultado es un número', () => {
    const q = una({
      consulta: { tipo: 'expresion', tarea: 'evaluar', expresion: '6 2 3 + * 4 -' },
      pista: 'p',
    });
    expect(q.esperada).toBe('26');
    expect(q.texto).toContain('Escribe solo el número');
  });

  it('la pila tras el símbolo k, del fondo a la cima', () => {
    const q = una({
      consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a + b * (c - d)', simbolo: 7 },
      pista: 'p',
    });
    expect(q.esperada).toBe('+ * ( -');
    expect(q.texto).toContain('después de leer el símbolo 7 («-»)');
    expect(q.texto).toContain('del fondo a la cima');
    expect(q.texto).toContain('separados por espacios');
    expect(q.texto).toContain('«vacía»');
  });

  it('la pila vacía se pregunta y se responde con «vacía»', () => {
    const q = una({
      consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a + b * (c - d)', simbolo: 1 },
      pista: 'p',
    });
    expect(q.esperada).toBe(PILA_VACIA);
    expect(q.respuesta).toBe('vacía');
    expect(revisarTraza(' Vacia ', q.esperada, false, {}, true).estado).toBe('bien');
  });

  it('en la prefija se nombra el carácter que se lee, no «)→(»', () => {
    const q = una({
      consulta: { tipo: 'expresion', tarea: 'prefija', expresion: 'a + b * (c - d)', simbolo: 1 },
      pista: 'p',
    });
    expect(q.texto).toContain('(«)»)');
    expect(q.esperada).toBe('(');
  });

  it('los errores típicos se guardan en fichas', () => {
    const q = una({
      consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a + b * c' },
      pista: 'p',
      errores: [{ respuesta: 'a b + c *', significa: 'Prioridad al revés.' }],
    });
    expect(q.errores).toEqual({ 'A B + C *': 'Prioridad al revés.' });
  });
});

describe('prepararDefinicionExpresion: definiciones rotas detienen el build', () => {
  const rota = (p: PreguntaTrazaExpresion, re: RegExp) => {
    expect(() => prepararDefinicionExpresion(def(p), 'rota')).toThrow(re);
  };

  it('expresiones que no pasan el borde o que terminan en error', () => {
    rota(
      { consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a + <b>' }, pista: 'p' },
      /borde/,
    );
    rota(
      { consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a +' }, pista: 'p' },
      /borde|error/,
    );
    rota(
      { consulta: { tipo: 'expresion', tarea: 'evaluar', expresion: '8 4 4 - /' }, pista: 'p' },
      /error/,
    );
    rota(
      { consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'x'.repeat(61) }, pista: 'p' },
      /borde/,
    );
  });

  it('tarea desconocida o paréntesis', () => {
    rota(
      {
        consulta: { tipo: 'expresion', tarea: 'parentesis', expresion: '( )' } as never,
        pista: 'p',
      },
      /tarea/,
    );
    rota(
      { consulta: { tipo: 'expresion', tarea: '__proto__', expresion: 'a' } as never, pista: 'p' },
      /tarea/,
    );
  });

  it('un símbolo que no existe', () => {
    for (const simbolo of [0, -1, 1.5, 8, Number.NaN]) {
      rota(
        {
          consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a + b * c', simbolo },
          pista: 'p',
        },
        /símbolos/,
      );
    }
  });

  it('un error típico igual a la correcta, repetido o ilegible', () => {
    const consulta = { tipo: 'expresion', tarea: 'postfija', expresion: 'a + b' } as const;
    rota({ consulta, pista: 'p', errores: [{ respuesta: 'A  B +', significa: 's' }] }, /correcta/);
    rota(
      {
        consulta,
        pista: 'p',
        errores: [
          { respuesta: 'a + b', significa: 's' },
          { respuesta: 'a+b', significa: 't' },
        ],
      },
      /lo mismo/,
    );
    rota(
      { consulta, pista: 'p', errores: [{ respuesta: 'a ; b', significa: 's' }] },
      /no se puede leer/,
    );
  });

  it('sin preguntas o con un tramo de código inválido', () => {
    expect(() => prepararDefinicionExpresion({ ...def(), preguntas: [] }, 'rota')).toThrow(
      /preguntas/,
    );
    expect(() =>
      prepararDefinicionExpresion(
        {
          ...def({
            consulta: { tipo: 'expresion', tarea: 'postfija', expresion: 'a + b' },
            pista: 'p',
          }),
          codigo: { tipo: 'archivo', ejercicio: 'x', archivo: 'y.cpp', desde: 5, hasta: 2 },
        },
        'rota',
      ),
    ).toThrow(/tramo/);
  });
});

describe('prepararDefinicionExpresion: más definiciones rotas', () => {
  const consulta = { tipo: 'expresion', tarea: 'postfija', expresion: 'a + b' } as const;
  it('código sin líneas, pista o título vacíos', () => {
    expect(() =>
      prepararDefinicionExpresion(
        { ...def({ consulta, pista: 'p' }), codigo: { tipo: 'trampa', lineas: [] } },
        'rota',
      ),
    ).toThrow(/no tiene líneas/);
    expect(() => prepararDefinicionExpresion(def({ consulta, pista: '  ' }), 'rota')).toThrow(
      /no tiene pista/,
    );
    expect(() =>
      prepararDefinicionExpresion({ ...def({ consulta, pista: 'p' }), titulo: '' }, 'rota'),
    ).toThrow(/título/);
  });
});

describe('isla: la traza de expresión llega a revisarTraza', () => {
  // El componente se prueba renderizado (más abajo); la isla no corre en estas pruebas
  // (sin DOM), así que su cableado se fija en la fuente.
  const isla = readFileSync('src/islands/practica.ts', 'utf8');
  it('la isla lee data-expresion y lo pasa a revisarTraza', () => {
    expect(isla).toContain("pregunta.getAttribute('data-expresion') === 'si'");
    expect(isla).toContain('revisarTraza(campo.value, esperada, cadena, errores, expresion)');
  });
  it('un carácter ilegible avisa del formato y no destapa la pista ni la respuesta', () => {
    const rama = isla.slice(isla.indexOf('if (r.ilegible === true)'));
    expect(rama.slice(0, rama.indexOf('return;'))).toContain('FORMATO_EXPRESION');
    expect(rama.slice(0, rama.indexOf('return;'))).not.toContain('destaparPista');
  });
});

describe('Traza (build) con la traza de expresión registrada', () => {
  let expresion = '';
  let memoria = '';
  beforeAll(async () => {
    const contenedor = await AstroContainer.create();
    expresion = await contenedor.renderToString(Traza, { props: { traza: 'expresion' } });
    memoria = await contenedor.renderToString(Traza, { props: { traza: 'factorial-con-pila' } });
  });
  const marcas = (html: string) =>
    etiquetas(html)
      .filter((e) => e.atributos.has('data-pregunta'))
      .map((e) => e.atributos.get('data-expresion'));
  it('cada pregunta de la traza de expresión llega al DOM con data-expresion="si"', () => {
    expect(marcas(expresion)).toEqual(['si', 'si', 'si', 'si']);
    expect(marcas(memoria)).toEqual(['no', 'no', 'no']);
  });
  it('«Ver la respuesta» pone los símbolos entre comillas solo en la de expresión', () => {
    expect(expresion).toContain('«a b c + * d -»');
    expect(expresion).not.toContain('«2»');
  });
});

describe('revisarTraza con una respuesta de expresión', () => {
  // La esperada llega normalizada (en mayúsculas), como la deja el build en data-esperada.
  it('un carácter ilegible no cuenta como intento; espacios y flechas no importan', () => {
    expect(revisarTraza('a % b', 'A B +', false, {}, true).ilegible).toBe(true);
    expect(revisarTraza('  a  →  b → + ', 'A B +', false, {}, true).estado).toBe('bien');
    expect(revisarTraza('a + b', 'A B +', false, {}, true).estado).toBe('mal');
  });
});

describe('trazas de expresión registradas', () => {
  it('cada pregunta de pila de una prefija avisa en la pista que los paréntesis se leen cambiados', () => {
    let vistas = 0;
    for (const def of Object.values(TRAZAS)) {
      if (
        'escenario' in def ||
        'algoritmo' in def ||
        'mezcla' in def ||
        'busqueda' in def ||
        'hash' in def ||
        'arbol' in def ||
        'grafo' in def
      )
        continue;
      for (const p of def.preguntas) {
        if (p.consulta.tarea === 'prefija' && 'simbolo' in p.consulta) {
          vistas += 1;
          expect(p.pista).toMatch(/cambiad/);
        }
      }
    }
    expect(vistas).toBeGreaterThanOrEqual(1);
  });
});

// Trazas a mano: respuestas del lector reducidas a fichas (lineal, sin regex),
// respuestas esperadas calculadas por el motor de memoria, componente del build
// y modo «Lápiz / Sin pista» en la isla.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Traza from '../src/components/Traza.astro';
import { etiquetas } from '../scripts/lib/dist.ts';
import { LINEAS_NODO_CADENA } from '../src/engines/escenarios/nodo-cadena.ts';
import { generarPasos } from '../src/engines/memoria.ts';
import { escenarioNodoCadena } from '../src/engines/escenarios/nodo-cadena.ts';
import {
  esIdTraza,
  pasoDespuesDe,
  prepararDefinicion,
  prepararTraza,
  TRAZAS,
  type DefinicionTraza,
} from '../src/engines/trazas/index.ts';
import { fichasTraza, revisarTraza, sinNullFinal } from '../src/lib/practica.ts';

describe('fichasTraza y revisarTraza', () => {
  it.each([
    ['5 -> 8 -> 3 -> NULL', '5 8 3 NULL'],
    ['5→8→3', '5 8 3'],
    ['5, 8, 3', '5 8 3'],
    ['nullptr', 'NULL'],
    ['Null', 'NULL'],
    ['  colgante ', 'COLGANTE'],
    ['-4', '-4'],
    ['x-4', 'X 4'],
    ['007', '7'],
    ['5-8-3', '5 8 3'],
    ['(-4)', '-4'],
    ['-0', '0'],
    ['', ''],
    ['¿?', ''],
  ])('%j → %j', (entrada, esperado) => {
    expect(fichasTraza(entrada)).toBe(esperado);
  });

  it('en una cadena el NULL final es opcional', () => {
    expect(sinNullFinal('5 8 3 NULL')).toBe('5 8 3');
    expect(sinNullFinal('NULL')).toBe('NULL');
    expect(revisarTraza('5 -> 8 -> 3', '5 8 3', true).estado).toBe('bien');
    expect(revisarTraza('5 8 3 NULL', '5 8 3', true).estado).toBe('bien');
    expect(revisarTraza('5 8 3 NULL', '5 8 3', false).estado).toBe('mal');
  });

  it('vacío, mal, error típico con su explicación y topes', () => {
    const errores = { NULL: 'delete no cambia el puntero.' };
    expect(revisarTraza('', 'COLGANTE', false, errores)).toEqual({ estado: 'vacio' });
    expect(revisarTraza('colgante', 'COLGANTE', false, errores)).toEqual({ estado: 'bien' });
    expect(revisarTraza('nullptr', 'COLGANTE', false, errores)).toEqual({
      estado: 'mal',
      significa: 'delete no cambia el puntero.',
    });
    expect(revisarTraza('7', 'COLGANTE', false, errores)).toEqual({ estado: 'mal' });
    expect(revisarTraza('x'.repeat(121), 'X', false).estado).toBe('mal');
    expect(revisarTraza('5\n8', '5 8', true).estado).toBe('mal');
    // Una clave heredada no se toma como error típico.
    expect(revisarTraza('constructor', 'X', false, errores)).toEqual({ estado: 'mal' });
  });

  it('es lineal (sin retroceso): 120 caracteres raros en poco tiempo, sin regex en la fuente', () => {
    const inicio = performance.now();
    for (let i = 0; i < 10_000; i += 1) fichasTraza('-'.repeat(60) + '9'.repeat(60));
    expect(performance.now() - inicio).toBeLessThan(2000);
    const fuente = readFileSync('src/lib/practica.ts', 'utf8');
    expect(fuente).not.toMatch(/new RegExp|\.replace\(|\.match\(|\.test\(|\.split\(\//);
  });
});

describe('respuestas calculadas por el motor', () => {
  it('pasoDespuesDe: la última de la racha de esa vez', () => {
    const pasos = generarPasos(escenarioNodoCadena([5, 8, 3]));
    // La línea 37 asigna a y b (dos pasos seguidos): «después» es el segundo.
    const tras37 = pasoDespuesDe(pasos, 37);
    expect(tras37).toBe(pasos[4]);
    expect(pasoDespuesDe(pasos, 61, 3)?.linea).toBe(61);
    expect(pasoDespuesDe(pasos, 61, 4)).toBeUndefined();
    expect(pasoDespuesDe(pasos, 999)).toBeUndefined();
  });

  it('la traza de nodo-cadena: cada respuesta sale del motor', () => {
    const t = prepararTraza('nodo-cadena');
    expect(t.preguntas.map((p) => p.esperada)).toEqual(['3', '5 8 3', 'COLGANTE', 'NULL']);
    expect(t.preguntas.map((p) => p.respuesta)).toEqual([
      'al nodo con dato 3',
      '5 → 8 → 3 → NULL',
      'colgante (apunta al nodo liberado que tenía el dato 5)',
      'NULL',
    ]);
    expect(t.preguntas[2]?.errores['NULL']).toMatch(/delete no cambia ningún puntero/);
  });

  it('cada pregunta de cada traza pregunta por una línea que el escenario usa', () => {
    for (const [id, def] of Object.entries(TRAZAS)) {
      for (const p of def.preguntas) {
        expect(
          Object.hasOwn(LINEAS_NODO_CADENA, p.despuesDeLinea),
          `${id}: ${String(p.despuesDeLinea)}`,
        ).toBe(true);
      }
      expect(def.guia.comprobaciones).toHaveLength(2);
      expect(() => prepararTraza(id as keyof typeof TRAZAS)).not.toThrow();
    }
  });

  it('una definición rota detiene el build con su motivo', () => {
    const base: DefinicionTraza = TRAZAS['nodo-cadena'];
    const con = (pregunta: DefinicionTraza['preguntas'][number]) =>
      prepararDefinicion({ ...base, preguntas: [pregunta] }, 'prueba');
    const p = base.preguntas[0];
    if (p === undefined) throw new Error('falta la pregunta');
    // La 40 está en el tramo que se muestra, pero ninguna operación la ejecuta.
    expect(() => con({ ...p, despuesDeLinea: 40 })).toThrow(/la línea 40 no se ejecuta/);
    expect(() => con({ ...p, despuesDeLinea: 999 })).toThrow(/no está en el código que se muestra/);
    expect(() => con({ ...p, consulta: { tipo: 'valor', variable: 'nadie' } })).toThrow(
      /«nadie» no existe/,
    );
    expect(() => con({ ...p, errores: [{ respuesta: '3', significa: 'x' }] })).toThrow(
      /un error típico es la respuesta correcta/,
    );
    expect(() =>
      con({
        ...p,
        errores: [
          { respuesta: 'NULL', significa: 'a' },
          { respuesta: 'nullptr', significa: 'b' },
        ],
      }),
    ).toThrow(/dos errores típicos dicen lo mismo/);
    expect(() => con({ ...p, despuesDeLinea: 10 })).toThrow(/no está en el código que se muestra/);
    expect(() => prepararDefinicion({ ...base, variante: 'otra' }, 'prueba')).toThrow(
      /variante desconocida/,
    );
    expect(esIdTraza('nodo-cadena')).toBe(true);
    expect(esIdTraza('toString')).toBe(false);
  });
});

describe('Traza (build)', () => {
  let html = '';
  beforeAll(async () => {
    const contenedor = await AstroContainer.create();
    html = await contenedor.renderToString(Traza, { props: { traza: 'nodo-cadena' } });
  });

  it('guía de papel, código con números de línea y sin estilos en línea', () => {
    expect(html).toContain('Antes de empezar, en tu hoja:');
    expect(html).toContain('Cada new agrega exactamente una caja');
    expect(html).toContain('main.cpp con números de línea (33–68)');
    expect(etiquetas(html).filter((e) => e.atributos.has('style'))).toEqual([]);
  });

  it('sin JS: preguntas con su respuesta y pista; la parte viva nace oculta', () => {
    expect(html).toContain('Respuesta: al nodo con dato 3.');
    const vivos = etiquetas(html).filter((e) => e.atributos.has('data-traza-vivo'));
    expect(vivos.length).toBe(5);
    expect(vivos.every((v) => v.atributos.has('hidden'))).toBe(true);
  });

  it('cada campo se nombra con su enunciado (aria-labelledby a un id que existe)', () => {
    const campos = etiquetas(html).filter((e) => e.nombre === 'input');
    expect(campos).toHaveLength(4);
    for (const c of campos) {
      const ref = c.atributos.get('aria-labelledby') ?? '';
      expect(html).toContain(`id="${ref}"`);
      expect(c.atributos.get('maxlength')).toBe('120');
    }
  });

  it('una traza desconocida detiene el build', async () => {
    const contenedor = await AstroContainer.create();
    await expect(
      contenedor.renderToString(Traza, { props: { traza: 'no-existe' } }),
    ).rejects.toThrow(/no está en el registro de trazas/);
  });
});

describe('isla de la traza (reglas)', () => {
  const fuente = readFileSync('src/islands/practica.ts', 'utf8');
  it('modo «Lápiz / Sin pista» activo al empezar; la pista se destapa al comprobar', () => {
    expect(fuente).toContain('aplicarLapiz(true)');
    // La pista se escribe al destaparla (región viva) y el error típico va en el anuncio.
    expect(fuente).toContain('destaparPista();');
    expect(fuente).toContain('Error típico: ${r.significa}');
  });
});

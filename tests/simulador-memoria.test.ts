// Simulador de memoria: componente del build (versión estática y parte viva
// nacida oculta), estados del dibujo, código por líneas y reglas de la isla.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import SimuladorMemoria from '../src/components/SimuladorMemoria.astro';
import { etiquetas } from '../scripts/lib/dist.ts';
import { esSimple, generarPasos } from '../src/engines/memoria.ts';
import {
  escenarioDobleDelete,
  escenarioNodoCadena,
  escenarioSinDelete,
} from '../src/engines/escenarios/nodo-cadena.ts';
import { errorDeBloque, estadoBloque, estadoValor, textoAviso } from '../src/lib/dibujo-memoria.ts';
import { lineasResaltadas, SANGRIA_MAXIMA, sangriaDe } from '../src/lib/lineas-cpp.ts';

let contenedor: AstroContainer;
beforeAll(async () => {
  contenedor = await AstroContainer.create();
});

describe('SimuladorMemoria (build)', () => {
  it('modo «Lápiz / Sin pista»: apagado al empezar y «Ver pista» oculto', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'nodo-cadena' },
    });
    const todas = etiquetas(html);
    const lapiz = todas.find((e) => e.atributos.has('data-sim-lapiz'));
    const verPista = todas.find((e) => e.atributos.has('data-sim-ver-pista'));
    expect(lapiz?.atributos.get('aria-pressed')).toBe('false');
    expect(verPista?.atributos.has('hidden')).toBe(true);
    const isla = readFileSync('src/islands/simulador-memoria.ts', 'utf8');
    // Cada paso nuevo llega tapado mientras el modo está activo; nada se guarda.
    expect(isla).toContain('mensaje.textContent = lapiz ? TEXTO_TAPADO : paso.mensaje;');
    expect(isla).not.toMatch(/localStorage|storage.ts/);
  });

  it('cada control tiene id (único) y el selector de velocidad, además, name', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'nodo-cadena' },
    });
    const controles = etiquetas(html).filter((e) =>
      ['input', 'select', 'textarea'].includes(e.nombre),
    );
    expect(controles.length).toBeGreaterThan(0);
    const ids = controles.map((c) => c.atributos.get('id'));
    expect(ids.every((id) => id !== undefined && id !== '')).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    const [velocidad] = controles.filter((c) => c.atributos.has('data-sim-velocidad'));
    expect(velocidad?.atributos.get('id')).toBe('sim-nodo-cadena-velocidad');
    expect(velocidad?.atributos.get('name')).toBe('velocidad');
  });

  it('pinta la versión estática de cada variante y la parte viva oculta', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'nodo-cadena' },
    });
    const todas = etiquetas(html);
    const con = (atributo: string) => todas.filter((e) => e.atributos.has(atributo));
    expect(con('data-sim-panel')).toHaveLength(3);
    // Sin JS se ven los tres paneles, con su versión estática.
    expect(con('data-sim-panel').every((e) => !e.atributos.has('hidden'))).toBe(true);
    expect(con('data-sim-estatico').every((e) => !e.atributos.has('hidden'))).toBe(true);
    for (const oculto of [
      'data-sim-vivo',
      'data-sim-controles',
      'data-sim-variantes',
      'data-sim-datos',
    ]) {
      expect(con(oculto).length, oculto).toBeGreaterThan(0);
      expect(
        con(oculto).every((e) => e.atributos.has('hidden')),
        oculto,
      ).toBe(true);
    }
    // El aviso de direcciones de ejemplo, el momento del error y el código real.
    expect(html).toContain('Direcciones de ejemplo: las reales cambian en cada ejecución.');
    expect(html).toContain('El momento del error');
    expect(html).toContain('Código con el error (no es parte del ejercicio)');
    expect(todas.filter((e) => e.atributos.get('data-linea') === '45')).toHaveLength(1);
    // Sin estilos en línea ni manejadores.
    for (const e of todas) {
      expect(e.atributos.has('style')).toBe(false);
      for (const n of e.atributos.keys()) expect(n).not.toMatch(/^on[a-z]+$/);
    }
  });

  it.each([['otro'], ['toString'], ['__proto__'], ['']])(
    'rechaza el escenario «%s»',
    async (escenario) => {
      await expect(
        contenedor.renderToString(SimuladorMemoria, { props: { escenario } }),
      ).rejects.toThrow(/escenario desconocido/);
    },
  );

  it('rechaza props desconocidas', async () => {
    await expect(
      contenedor.renderToString(SimuladorMemoria, {
        props: { escenario: 'nodo-cadena', auto: true },
      }),
    ).rejects.toThrow(/prop desconocida/);
  });

  it('«esencial» marca el bloque vivo para el modo Esencial y va sin valor', async () => {
    const raiz = async (props: Record<string, unknown>) =>
      /<section class="sim"[^>]*>/.exec(
        await contenedor.renderToString(SimuladorMemoria, { props }),
      )?.[0] ?? '';
    expect(await raiz({ escenario: 'nodo-cadena', esencial: true })).toContain('data-esencial');
    expect(await raiz({ escenario: 'nodo-cadena' })).not.toContain('data-esencial');
    expect(await raiz({ escenario: 'nodo-cadena', esencial: false })).not.toContain(
      'data-esencial',
    );
    await expect(
      contenedor.renderToString(SimuladorMemoria, {
        props: { escenario: 'nodo-cadena', esencial: 1 },
      }),
    ).rejects.toThrow(/va sin valor/);
  });
});

describe('estados del dibujo', () => {
  it('liberado, colgante, NULL y normal', () => {
    const pasos = generarPasos(escenarioDobleDelete());
    const trasPrimerDelete = pasos[2];
    if (trasPrimerDelete === undefined) throw new Error('sin paso');
    const bloque = trasPrimerDelete.heap[0];
    const p = trasPrimerDelete.pila[0]?.variables.find(esSimple);
    if (bloque === undefined || p === undefined) throw new Error('sin datos');
    expect(estadoBloque(trasPrimerDelete, bloque)).toBe('liberado');
    expect(estadoValor(trasPrimerDelete, p.id, p.valor)).toBe('colgante');
    expect(textoAviso(trasPrimerDelete, p.id)).toBe('✗ colgante');
    const sig = bloque.campos[1];
    if (sig === undefined) throw new Error('sin campo');
    expect(estadoValor(trasPrimerDelete, sig.id, sig.valor)).toBe('nulo');
    const doble = pasos[3];
    if (doble === undefined) throw new Error('sin paso');
    expect(errorDeBloque(doble, bloque.id)).toBe('✗ doble liberación');
  });

  it('fuga', () => {
    const fin = generarPasos(escenarioSinDelete()).at(-1);
    const bloque = fin?.heap[0];
    if (fin === undefined || bloque === undefined) throw new Error('sin datos');
    expect(estadoBloque(fin, bloque)).toBe('fuga');
  });

  it('el programa correcto termina sin estados de error', () => {
    const fin = generarPasos(escenarioNodoCadena([1, 2, 3])).at(-1);
    expect(
      fin?.heap.every((b) => fin.avisos.length === 0 && estadoBloque(fin, b) === 'liberado'),
    ).toBe(true);
  });
});

describe('código por líneas', () => {
  it('parte los tokens en los saltos de línea, también dentro de un comentario', () => {
    const lineas = lineasResaltadas('int a = 0;\n/* uno\ndos */\nreturn a;');
    expect(lineas).toHaveLength(4);
    expect(lineas[1]?.map((f) => f.texto).join('')).toBe('/* uno');
    expect(lineas[2]?.map((f) => f.texto).join('')).toBe('dos */');
    expect(lineas[0]?.some((f) => f.clase !== undefined)).toBe(true);
  });

  it('una línea vacía queda como lista vacía', () => {
    expect(lineasResaltadas('a;\n\nb;')[1]).toEqual([]);
  });

  describe('sangría colgante', () => {
    const sangria = (texto: string) => sangriaDe(lineasResaltadas(texto)[0] ?? []);

    it('cuenta los espacios iniciales, aunque caigan en fragmentos distintos', () => {
      expect(sangria('int a;')).toBe(0);
      expect(sangria('    int a;')).toBe(4);
      expect(sangria('        // comentario')).toBe(8);
      expect(
        sangriaDe([
          { texto: '  ', clase: undefined },
          { texto: '  x', clase: undefined },
        ]),
      ).toBe(4);
    });

    it('un tabulador vale 4 y la sangría impar baja al par', () => {
      expect(sangria('\tint a;')).toBe(4);
      expect(sangria('   int a;')).toBe(2);
      expect(sangria(' x')).toBe(0);
    });

    it('una línea vacía o de solo espacios no rompe nada', () => {
      expect(sangriaDe([])).toBe(0);
      expect(sangria('      ')).toBe(6);
    });

    it('tiene tope: una sangría enorme no crea valores que el CSS no conoce', () => {
      expect(sangria(' '.repeat(200) + 'x')).toBe(SANGRIA_MAXIMA);
      expect(sangria('\t'.repeat(50) + 'x')).toBe(SANGRIA_MAXIMA);
    });
  });
});

describe('isla del simulador', () => {
  const ISLA = readFileSync('src/islands/simulador-memoria.ts', 'utf8');
  const DIBUJO = readFileSync('src/islands/dibujo-memoria.ts', 'utf8');
  const COMPONENTE = readFileSync('src/components/SimuladorMemoria.astro', 'utf8');

  it('no arma HTML con texto ni toca el almacenamiento ni la URL', () => {
    for (const fuente of [ISLA, DIBUJO]) {
      for (const prohibido of [
        'innerHTML',
        'outerHTML',
        'insertAdjacentHTML',
        'localStorage',
        'sessionStorage',
        'location',
        'history.',
        "setAttribute('style'",
        'cssText',
        'eval(',
      ]) {
        expect(fuente, prohibido).not.toContain(prohibido);
      }
    }
  });

  it('valida «tus datos» con el borde único antes de llegar al motor', () => {
    expect(ISLA).toContain("from '../lib/validation.ts'");
    expect(ISLA).toContain('validarListaEnteros(entrada.value');
  });

  it('nunca arranca solo: al montar solo elige la variante, sin reproducir', () => {
    const montaje = ISLA.slice(ISLA.lastIndexOf('elegirVariante(variantes[0]'));
    expect(montaje).not.toContain('reproducir()');
    expect(ISLA).toContain('if (document.hidden) pausar();');
  });

  it('el escenario de la isla sale del registro cerrado (lista blanca)', () => {
    expect(ISLA).toContain('if (!esIdEscenarioMemoria(id)) return;');
  });

  it('se descarga al entrar en pantalla (import dinámico)', () => {
    expect(COMPONENTE).toContain('IntersectionObserver');
    expect(COMPONENTE).toContain("import('../islands/simulador-memoria.ts')");
    expect(COMPONENTE).not.toContain('is:inline');
  });
});

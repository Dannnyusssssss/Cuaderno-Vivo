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

  it('pinta las dos caras: la estática de cada variante y la viva, sin hidden', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'nodo-cadena' },
    });
    const todas = etiquetas(html);
    const con = (atributo: string) => todas.filter((e) => e.atributos.has(atributo));
    expect(con('data-sim-panel')).toHaveLength(3);
    // Sin JS se ven los tres paneles, con su versión estática (lo decide el CSS).
    expect(con('data-sim-panel').every((e) => !e.atributos.has('hidden'))).toBe(true);
    expect(con('data-sim-estatico').every((e) => !e.atributos.has('hidden'))).toBe(true);
    // Con JS, solo el primer panel antes de montar: los demás llevan la marca.
    expect(con('data-sim-secundario')).toHaveLength(2);
    // La cara viva ya existe en el build (sin hidden: el CSS la muestra con JS).
    for (const viva of [
      'data-sim-vivo',
      'data-sim-controles',
      'data-sim-variantes',
      'data-sim-datos',
    ]) {
      expect(con(viva).length, viva).toBeGreaterThan(0);
      expect(
        con(viva).every((e) => !e.atributos.has('hidden')),
        viva,
      ).toBe(true);
    }
    // El dibujo del paso 1 ya está en la cara viva: la isla lo reemplaza sin cambiar el alto.
    const vivo = html.slice(html.indexOf('data-sim-vivo'));
    expect(vivo.slice(0, vivo.indexOf('</figure>'))).toContain('memoria');
    expect(html).toMatch(/data-sim-contador[^>]*>\s*Paso 1 de \d+\s*</);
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
      /<section class="sim[ "][^>]*>/.exec(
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

describe('SimuladorMemoria: controles, caja del código y vista enfocada (Hito 3.3 A1)', () => {
  const COMPONENTE = readFileSync('src/components/SimuladorMemoria.astro', 'utf8');

  it('controles arriba: pestañas, controles y después los paneles; lápiz y velocidad al pie', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'arreglo-copia' },
    });
    const pos = (marca: string) => html.indexOf(marca);
    expect(pos('data-sim-variantes')).toBeLessThan(pos('data-sim-controles'));
    expect(pos('data-sim-controles')).toBeLessThan(pos('data-sim-panel'));
    expect(pos('data-sim-panel')).toBeLessThan(pos('data-sim-lapiz'));
    expect(pos('data-sim-panel')).toBeLessThan(pos('data-sim-velocidad'));
    // «Siguiente» es el botón principal; «Reproducir» nace con su etiqueta (nunca arranca solo).
    expect(html).toMatch(/sim__boton--principal[^>]*data-sim-accion="siguiente"/);
    expect(html).toMatch(/data-sim-accion="reproducir"[^>]*>\s*Reproducir\s*</);
  });

  it('antes de montar, los controles dicen que están inactivos y la isla lo quita', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'arreglo-copia' },
    });
    const controles = etiquetas(html).filter(
      (e) =>
        ['button', 'input', 'select'].includes(e.nombre) &&
        // Los botones que nacen ocultos (pista y pausa) no se ven antes de montar.
        ![
          'data-sim-ver-pista',
          'data-sim-pausa-opcion',
          'data-sim-pausa-seguir',
          'data-sim-pausa-saltar',
        ].some((a) => e.atributos.has(a)),
    );
    expect(controles.length).toBeGreaterThan(10);
    for (const c of controles) {
      expect(c.atributos.get('aria-disabled'), c.nombre).toBe('true');
      expect(c.atributos.has('data-sim-inactivo'), c.nombre).toBe(true);
      // Fuera del orden de Tab hasta montar: no se escribe en «Tus datos» antes de tiempo.
      expect(c.atributos.get('tabindex'), c.nombre).toBe('-1');
    }
    const isla = readFileSync('src/islands/simulador-memoria.ts', 'utf8');
    expect(isla).toMatch(
      /querySelectorAll\('\[data-sim-inactivo\]'\)\) \{\s*control\.removeAttribute\('aria-disabled'\);\s*control\.removeAttribute\('tabindex'\);/,
    );
    // Y el formulario no se envía antes de montar (Intro no recarga la página).
    expect(COMPONENTE).toContain(
      "if (s.dataset['montado'] === undefined) evento.preventDefault();",
    );
  });

  it('caja del código: enfocable, con nombre, y la lista sin parada de Tab', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'arreglo-copia' },
    });
    const todas = etiquetas(html);
    const cajas = todas.filter((e) => e.atributos.has('data-sim-caja'));
    expect(cajas).toHaveLength(2);
    for (const c of cajas) {
      expect(c.atributos.get('tabindex')).toBe('0');
      expect(c.atributos.get('role')).toBe('region');
      expect(c.atributos.get('aria-label')).toMatch(/^Código: /);
    }
    expect(todas.filter((e) => e.nombre === 'ol' && e.atributos.has('tabindex'))).toEqual([]);
  });

  it('vista enfocada: una línea resumen por tramo, antes de su primera línea', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'arreglo-copia' },
    });
    const todas = etiquetas(html);
    const resumenes = todas.filter((e) => e.atributos.has('data-sim-resumen'));
    expect(resumenes.map((e) => e.atributos.get('data-sim-resumen'))).toEqual([
      '27-36',
      '42-46',
      '56-65',
      '67-70',
    ]);
    const relleno = todas.filter((e) => e.atributos.has('data-relleno'));
    expect(relleno).toHaveLength(10 + 5 + 10 + 4);
    expect(html).toContain('lee n hasta que esté entre 1 y 10 (líneas 27–36)');
    // El resumen va justo antes de la línea 27 y las líneas del tramo siguen en el HTML.
    expect(html.indexOf('data-sim-resumen="27-36"')).toBeLessThan(html.indexOf('data-linea="27"'));
    const completo = todas.filter((e) => e.atributos.has('data-sim-completo'));
    expect(completo).toHaveLength(1);
    expect(completo[0]?.atributos.get('aria-pressed')).toBe('false');
    // Las trampas no tienen relleno ni interruptor.
    const trampa = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'intercambio' },
    });
    expect(trampa).not.toContain('data-sim-resumen');
    expect(trampa).not.toContain('data-sim-completo');
  });

  it('el esqueleto vuelve a mostrar todo lo que la cara estática oculta por defecto', () => {
    const lista = (texto: string): string[] =>
      texto
        .split(',')
        .map((x) => x.trim())
        .filter((x) => x !== '');
    // Lo que la base oculta sin montar: la lista del :is() de `.sim:not([data-montado])`.
    const base = /\.sim:not\(\[data-montado\]\)\s*:is\(([^)]*)\)\s*\{\s*display: none;/.exec(
      COMPONENTE,
    );
    expect(base).not.toBeNull();
    const ocultos = lista(base?.[1] ?? '');
    expect(ocultos).toContain('[data-sim-vivo]');
    expect(ocultos).toContain('.sim__controles');
    // En el bloque `scripting: enabled`, cada uno vuelve a mostrarse antes de montar.
    const inicio = COMPONENTE.indexOf('@media (scripting: enabled) {');
    // El bloque termina en la primera llave de cierre sin sangría interior («\n  }\n»).
    const bloque = COMPONENTE.slice(inicio, COMPONENTE.indexOf('\n  }\n', inicio));
    const mostrados = [
      ...bloque.matchAll(
        /\.sim:not\(\[data-montado\], \[data-sin-isla\]\)\s*(:is\(([^)]*)\)|(\S+))\s*\{\s*display: (block|grid|flex|inline-block);/g,
      ),
    ].flatMap((m) => (m[2] !== undefined ? lista(m[2]) : [m[3] ?? '']));
    for (const o of ocultos) expect(mostrados, o).toContain(o);
  });

  it('al imprimir salen todas las variantes, también con la isla montada', () => {
    const impresion = COMPONENTE.slice(COMPONENTE.indexOf('@media print'));
    expect(impresion).toMatch(
      /\.sim \.sim__variante-panel\[hidden\] \{\s*display: block !important;/,
    );
  });

  it('el «⋯» del resumen no se lee suelto', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'nodo-cadena' },
    });
    expect(html).toMatch(/<span class="sim__numero"[^>]*aria-hidden="true"[^>]*>⋯<\/span>/);
  });

  it('la isla no se queda callada: si no puede montar, lanza (y cargarIsla vuelve a lo estático)', () => {
    const isla = readFileSync('src/islands/simulador-memoria.ts', 'utf8');
    expect(isla).toContain('escenario fuera del registro');
    expect(isla).toContain('falta un control del build');
    expect(isla).toContain('no se pudo preparar la primera variante');
    // Los guardas de montaje lanzan; solo el doble montaje (o la cara estática ya elegida) sale sin error.
    expect(isla).not.toContain('if (!esIdEscenarioMemoria(id)) return;');
    expect(isla).toMatch(/selectorVariantes === null\s*\) \{\s*throw new Error/);
    expect(isla).toContain(
      "if (raiz.dataset['montado'] !== undefined || raiz.dataset['sinIsla'] !== undefined) return;",
    );
    // El scroll de la caja sale de la función pura probada aparte.
    expect(isla).toContain("from '../lib/seguir-linea.ts'");
  });

  it('el CSS decide la cara: estática por defecto, viva con JS antes de montar y al montar', () => {
    expect(COMPONENTE).toContain('@media (scripting: enabled)');
    expect(COMPONENTE).toContain('.sim:not([data-montado], [data-sin-isla])');
    expect(COMPONENTE).toContain('.sim[data-montado] [data-sim-estatico]');
    expect(COMPONENTE).toContain('.sim[data-montado]:not([data-completo]) [data-relleno]');
    // Tope de alto: escritorio y celular (6 líneas, código encima del dibujo).
    expect(COMPONENTE).toContain('max-block-size: min(60vh, 30rem);');
    expect(COMPONENTE).toContain(
      'max-block-size: calc(6 * 1.6 * 0.8125rem + 2 * var(--espacio-3));',
    );
    expect(COMPONENTE).toMatch(/\.sim__codigo \{\s*order: -1;/);
    // Al imprimir, la cara estática con el código entero y sin tope.
    const impresion = COMPONENTE.slice(COMPONENTE.indexOf('@media print'));
    expect(impresion).toContain('[data-sim-estatico]');
    expect(impresion).toContain('max-block-size: none;');
  });

  it('la isla sigue la línea dentro de la caja, nunca mueve la página', () => {
    const isla = readFileSync('src/islands/simulador-memoria.ts', 'utf8');
    expect(isla).toContain('caja.scrollTo(');
    expect(isla).not.toContain('scrollIntoView');
    expect(isla).not.toMatch(/window\.scroll|document\.documentElement\.scroll/);
    expect(isla).toContain("behavior: movimientoReducido() ? 'instant' : 'smooth'");
    // «Código completo» no se guarda; el resumen hace de línea activa con aria-current.
    expect(isla).toContain("raiz.toggleAttribute('data-completo', completo);");
    expect(isla).toContain('[data-sim-resumen]');
    // data-montado se pone al final, ya con la variante elegida.
    expect(isla.trimEnd().endsWith("raiz.dataset['montado'] = '';\n}")).toBe(true);
  });
});

describe('SimuladorMemoria: pausas de predicción (Hito 3.3 A2)', () => {
  const ISLA = readFileSync('src/islands/simulador-memoria.ts', 'utf8');

  it('con pausas: la tarjeta nace oculta en el sitio del mensaje, con tres opciones', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'memoria-basica' },
    });
    const todas = etiquetas(html);
    const caja = todas.filter((e) => e.atributos.has('data-sim-pausa'));
    expect(caja).toHaveLength(1);
    expect(caja[0]?.atributos.has('hidden')).toBe(true);
    expect(caja[0]?.atributos.get('role')).toBe('group');
    expect(caja[0]?.atributos.get('aria-labelledby')).toBe('sim-memoria-basica-pausa-pregunta');
    expect(todas.filter((e) => e.atributos.has('data-sim-pausa-opcion'))).toHaveLength(3);
    // Al marcar ✓ o ✗ las opciones no se releen: dentro de la zona viva, van con aria-live="off".
    expect(html).toMatch(/class="sim__pausa-opciones"[^>]*aria-live="off"/);
    // Dentro de la zona que se anuncia (aria-live) y después del mensaje.
    const anuncio = html.slice(html.indexOf('data-sim-anuncio'), html.indexOf('data-sim-panel'));
    expect(anuncio).toContain('data-sim-pausa');
    expect(anuncio.indexOf('data-sim-mensaje')).toBeLessThan(anuncio.indexOf('data-sim-pausa'));
    const seguir = todas.find((e) => e.atributos.has('data-sim-pausa-seguir'));
    expect(seguir?.atributos.has('hidden')).toBe(true);
  });

  it('el interruptor «Preguntarme antes de avanzar» va al pie, activo e inactivo hasta montar', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'arreglo-copia' },
    });
    const interruptor = etiquetas(html).find((e) => e.atributos.has('data-sim-preguntar'));
    expect(interruptor?.atributos.get('type')).toBe('checkbox');
    expect(interruptor?.atributos.has('checked')).toBe(true);
    expect(interruptor?.atributos.get('id')).toBe('sim-arreglo-copia-preguntar');
    expect(interruptor?.atributos.get('aria-disabled')).toBe('true');
    expect(html.indexOf('data-sim-preguntar')).toBeGreaterThan(html.indexOf('data-sim-lapiz'));
    expect(html).toContain('Preguntarme antes de avanzar');
    expect(html).toContain('(en una pausa, → la salta)');
  });

  it('sin JS: cada pregunta con sus opciones a la vista y la respuesta plegada', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'nodo-cadena' },
    });
    const estatico = html.slice(html.indexOf('data-sim-estatico'), html.indexOf('data-sim-vivo'));
    expect((estatico.match(/class="sim__predice-item"/g) ?? []).length).toBe(3);
    expect((estatico.match(/<details class="sim__predice-respuesta"/g) ?? []).length).toBe(3);
    expect(estatico).not.toMatch(/<details[^>]*\sopen/);
    expect(estatico).toContain('Línea 50.');
    expect(estatico).toContain('¿Qué cambia al ejecutar primero-&gt;setSig(segundo)?');
    // La respuesta va dentro del <details>, no a la vista.
    const respuesta = estatico.slice(estatico.indexOf('<details'));
    expect(respuesta).toContain(
      'El sig del primer nodo apunta al segundo nodo. Con -&gt; se llega al nodo',
    );
  });

  it('sin pausas (aritmética, intercambio): ni tarjeta, ni interruptor, ni preguntas', async () => {
    for (const escenario of ['aritmetica', 'intercambio']) {
      const html = await contenedor.renderToString(SimuladorMemoria, { props: { escenario } });
      expect(html, escenario).not.toContain('data-sim-pausa');
      expect(html, escenario).not.toContain('data-sim-preguntar');
      expect(html, escenario).not.toContain('sim__predice');
      expect(html, escenario).not.toContain('en una pausa');
    }
  });

  it('la isla: textContent, Reproducir se detiene, Inicio reinicia y nada se guarda', () => {
    expect(ISLA).toContain("from '../lib/pausas.ts'");
    expect(ISLA).toContain(
      'pausaAntesDe(lineasDePasos, actual, destino, variante?.pausas, pausasVistas)',
    );
    // Reproducir se detiene en cada pausa.
    expect(ISLA).toMatch(
      /if \(!avanzar\(actual \+ 1\) \|\| actual >= pasos\.length - 1\) pausar\(\);/,
    );
    // Siguiente y → pasan por la misma función (con la pausa a la vista, la saltan).
    expect(ISLA).toContain("accion('siguiente')?.addEventListener('click', siguiente);");
    expect(ISLA).toMatch(
      /evento\.key === 'ArrowRight'\) \{\s*evento\.preventDefault\(\);\s*siguiente\(\);/,
    );
    // Inicio es otra pasada: las pausas vuelven a preguntar.
    expect(ISLA).toMatch(/accion\('inicio'\)[\s\S]{0,160}pausasVistas\.clear\(\);/);
    // El resultado se escribe con ✓ o ✗ (nunca solo color).
    expect(ISLA).toContain('`✓ Sí. ${porque}`');
    expect(ISLA).toContain('`✗ No. ${porque} La correcta: ${correcta.texto}.`');
    expect(ISLA).not.toMatch(/innerHTML|localStorage|sessionStorage/);
    // Si el build no trae los controles de las pausas, la isla lanza (vuelve lo estático).
    expect(ISLA).toContain('faltan los controles de las pausas');
    // El foco no se pierde al cerrar la tarjeta: pasa a «Siguiente».
    expect(ISLA).toMatch(
      /const focoEnTarjeta = cajaPausa\?\.contains\(document\.activeElement\) === true;[\s\S]{0,120}if \(focoEnTarjeta\) accion\('siguiente'\)\?\.focus\(\{ preventScroll: true \}\);/,
    );
    // La casilla y el estado coinciden al montar (aunque el navegador restaure el formulario).
    expect(ISLA).toContain('interruptorPreguntar.checked = true;');
    // El lápiz no hace desaparecer una pausa a la vista.
    expect(ISLA).toContain('if (pausaActiva === null) ir(actual);');
    // Saltar una pausa del último paso con Reproducir no vuelve a empezar.
    expect(ISLA).toMatch(/seguirTrasPausa\(\);\s*if \(actual >= pasos\.length - 1\) return;/);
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
    expect(ISLA).toMatch(/if \(!esIdEscenarioMemoria\(id\)\) \{\s*throw new Error/);
  });

  it('se descarga al entrar en pantalla (import dinámico)', () => {
    expect(COMPONENTE).toContain('IntersectionObserver');
    expect(COMPONENTE).toContain("import('../islands/simulador-memoria.ts')");
    expect(COMPONENTE).not.toContain('is:inline');
  });
});

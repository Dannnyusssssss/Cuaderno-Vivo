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

describe('SimuladorMemoria: controles, caja del código y tramos (Hito 3.3 A1, 3.4 B)', () => {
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

  it('función del paso a paso: una línea resumen por tramo de relleno, antes de su primera línea', async () => {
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
    // Ya no hay interruptor «Código completo»: lo sustituyen los tramos con nombre.
    expect(html).not.toContain('data-sim-completo');
    expect(html).not.toContain('Código completo');
  });

  it('tramos con nombre: la función del paso a paso, las que llama y el archivo entero', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'arreglo-copia' },
    });
    const todas = etiquetas(html);
    // El archivo entero está en el HTML (sin JS se ve todo): main.cpp tiene 95 líneas.
    const lineasPrograma = html.slice(
      html.indexOf('data-sim-panel="correcto"'),
      html.indexOf('data-sim-panel="copia-superficial"'),
    );
    expect(etiquetas(lineasPrograma).filter((e) => e.atributos.has('data-linea'))).toHaveLength(95);
    // Lo de fuera de main() (líneas 1–24) va marcado: con JS no se ve hasta elegir otro tramo.
    const fuera = etiquetas(lineasPrograma).filter((e) => e.atributos.has('data-fuera'));
    expect(fuera.map((e) => e.atributos.get('data-linea'))).toEqual(
      Array.from({ length: 24 }, (_, i) => String(i + 1)),
    );
    const tramos = todas.filter((e) => e.atributos.has('data-sim-tramo'));
    expect(tramos.map((e) => e.atributos.get('data-sim-tramo'))).toEqual([
      '25-95',
      '10-23',
      '1-95',
    ]);
    expect(tramos.map((e) => e.atributos.get('aria-pressed'))).toEqual(['true', 'false', 'false']);
    // Solo la función del paso a paso colapsa el relleno.
    expect(tramos.map((e) => e.atributos.has('data-resumir'))).toEqual([true, false, false]);
    expect(tramos.map((e) => e.atributos.get('data-rango'))).toEqual([
      'main() · líneas 25–95 de 95',
      'leerEntero() · líneas 10–23 de 95',
      'Archivo entero · 95 líneas',
    ]);
    expect(html).toMatch(/data-sim-tramo="25-95"[^>]*>\s*main\(\)\s*</);
    expect(html).toMatch(/data-sim-tramo="1-95"[^>]*>\s*Archivo entero\s*</);
    expect(tramos[0]?.atributos.get('data-antes')).toBe(
      'Líneas 1–24: #include, MAX_TAM y leerEntero(). Elige «Archivo entero» para verlas.',
    );
    expect(tramos[0]?.atributos.get('data-despues')).toBe('');
    expect(tramos[1]?.atributos.get('data-despues')).toBe(
      'Líneas 24–95: main(). Elige «Archivo entero» para verlas.',
    );
    // Encabezado: el rango real con JS y «Archivo entero» sin JS; la fila de arriba, ya escrita.
    expect(html).toMatch(/data-sim-rango-codigo[^>]*>\s*main\(\) · líneas 25–95 de 95\s*</);
    expect(html).toMatch(/class="sim__rango-estatico"[^>]*>Archivo entero · 95 líneas</);
    const antes = todas.filter((e) => e.atributos.has('data-sim-antes'));
    expect(antes.every((e) => !e.atributos.has('hidden'))).toBe(true);
    expect(html).toContain('Líneas 1–24: #include, MAX_TAM y leerEntero().');
    // El grupo dice qué elige; las trampas (código propio) no tienen tramos.
    expect(html).toContain('aria-label="Qué parte de main.cpp ver"');
    expect(todas.filter((e) => e.atributos.get('class') === 'sim__tramos')).toHaveLength(1);
    // Sin relleno (intercambio): tramos sí, resumen no.
    const intercambio = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'intercambio' },
    });
    expect(intercambio).not.toContain('data-sim-resumen');
    expect(intercambio).toContain('data-sim-tramo="4-10"');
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
        /\.sim:not\(\[data-montado\], \[data-sin-isla\]\)\s*(:is\(([^)]*)\)|(\S+))\s*\{\s*display: (block|grid|flex|inline-block|inline);/g,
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
    expect(COMPONENTE).toContain(
      '.sim[data-montado] :is([data-sim-estatico], .sim__rango-estatico, [data-fuera])',
    );
    expect(COMPONENTE).toContain('.sim[data-montado] [data-resumir] [data-relleno]');
    expect(COMPONENTE).toContain(
      '.sim[data-montado] .sim__lineas:not([data-resumir]) .sim__resumen',
    );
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
    // El tramo elegido no se guarda; el resumen hace de línea activa con aria-current.
    expect(isla).toContain(
      "lista.toggleAttribute('data-resumir', boton.dataset['resumir'] !== undefined);",
    );
    expect(isla).toContain("linea.toggleAttribute('data-fuera', n < desde || n > hasta);");
    // Un rango de tramo roto en el build no oculta líneas sin aviso: la isla no monta.
    expect(isla).toContain('tramo de código con un rango inválido');
    expect(isla).toContain('[data-sim-resumen]');
    // Los textos del tramo los escribe el build: la isla los copia con textContent.
    expect(isla).toContain("rangoCodigo.textContent = boton.dataset['rango'] ?? '';");
    // data-montado se pone al final, ya con la variante elegida.
    expect(isla.trimEnd().endsWith("raiz.dataset['montado'] = '';\n}")).toBe(true);
  });
});

describe('SimuladorMemoria: pausas de predicción y modos (Hito 3.3 A2, 3.4 B)', () => {
  const ISLA = readFileSync('src/islands/simulador-memoria.ts', 'utf8');
  const COMPONENTE = readFileSync('src/components/SimuladorMemoria.astro', 'utf8');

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

  it('«Cómo recorrerlo» va arriba: tres radios, Guiado al empezar e inactivos hasta montar', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'arreglo-copia' },
    });
    const todas = etiquetas(html);
    const modos = todas.filter((e) => e.atributos.has('data-sim-modo'));
    expect(modos.map((e) => e.atributos.get('value'))).toEqual(['guiado', 'practicar', 'continuo']);
    for (const m of modos) {
      expect(m.atributos.get('type')).toBe('radio');
      expect(m.atributos.get('name')).toBe('sim-arreglo-copia-modo');
      expect(m.atributos.get('aria-disabled')).toBe('true');
      expect(m.atributos.get('aria-describedby')).toBe(`${m.atributos.get('id') ?? ''}-ayuda`);
    }
    expect(modos.map((e) => e.atributos.has('checked'))).toEqual([true, false, false]);
    // Solo la ayuda del modo elegido se ve.
    const ayudas = todas.filter((e) => e.atributos.has('data-sim-modo-ayuda'));
    expect(ayudas.map((e) => e.atributos.has('hidden'))).toEqual([false, true, true]);
    expect(html).toMatch(/<legend class="sim__modos-titulo"[^>]*>Cómo recorrerlo<\/legend>/);
    // Arriba: bajo la cabecera y antes de los controles; la casilla del pie ya no existe.
    expect(html.indexOf('data-sim-modos')).toBeGreaterThan(html.indexOf('vivo__cabecera'));
    expect(html.indexOf('data-sim-modos')).toBeLessThan(html.indexOf('data-sim-controles'));
    expect(html).not.toContain('data-sim-preguntar');
    expect(html).not.toContain('Preguntarme antes de avanzar');
    expect(html).toContain(
      '(en Practicar, → salta la pregunta; en «Cómo recorrerlo», cambian de modo)',
    );
    // La nota del Guiado: una por variante con pausas, dentro de la zona que se anuncia y
    // tras el mensaje; el bloque nace en Guiado (el CSS la muestra solo en ese modo).
    const guia = todas.filter((e) => e.atributos.has('data-sim-guia'));
    expect(guia.map((e) => e.atributos.get('data-sim-guia'))).toEqual(['correcto']);
    expect(guia[0]?.atributos.has('hidden')).toBe(false);
    expect(html).toMatch(/<section class="sim[ "][^>]*data-recorrido="guiado"/);
    const anuncio = html.slice(html.indexOf('data-sim-anuncio'), html.indexOf('data-sim-panel'));
    expect(anuncio.indexOf('data-sim-mensaje')).toBeLessThan(anuncio.indexOf('data-sim-guia'));
  });

  it('el mensaje del paso sin copias invisibles: alto mínimo de dos líneas y crece lo que mida (Hito 3.5 A)', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'memoria-basica' },
    });
    const celda = html.slice(
      html.indexOf('data-sim-mensaje-celda'),
      html.indexOf('data-sim-avisos'),
    );
    // Un solo texto en la celda: el del paso 1, el mismo que la isla escribe al montar.
    expect(celda.match(/class="sim__paso-texto"/g) ?? []).toHaveLength(1);
    expect(celda).not.toContain('aria-hidden="true"');
    expect(celda).not.toContain('Pista tapada: anota en tu papel');
    expect(celda).toMatch(/data-sim-mensaje[^-][^>]*>\s*Se crea x \(int\) en la pila/);
    expect(COMPONENTE).not.toContain('sim__mensaje-medida');
    expect(COMPONENTE).toMatch(/\.sim__mensaje \{\s*min-block-size: 3\.3em;/);
    // La pausa de Practicar tapa la celda entera.
    expect(ISLA).toContain('celdaMensaje.hidden = true;');
  });

  it('la nota del Guiado sin copias invisibles: nace con la de entre preguntas (Hito 3.5 A)', async () => {
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'memoria-basica' },
    });
    const nota = html.slice(html.indexOf('data-sim-guia='), html.indexOf('data-sim-panel'));
    expect(nota.match(/class="sim__guia-nota"/g) ?? []).toHaveLength(1);
    expect(nota).not.toContain('aria-hidden="true"');
    expect(nota).toMatch(/Salen con su respuesta al llegar a las líneas \d+, \d+ y \d+\./);
    // La nota a la vista es la de entre preguntas (la isla escribe la misma al montar).
    const viva = nota.slice(nota.indexOf('data-sim-guia-viva'));
    expect(viva).toMatch(/^data-sim-guia-viva[^>]*data-nota="entre"/);
    expect(viva).toMatch(/>Preguntas clave</);
    expect(viva).not.toContain('sim__pausa-pregunta');
    // La isla cambia la nota con nodos nuevos (textContent) solo cuando cambia de pregunta.
    expect(ISLA).toContain("if (viva.dataset['nota'] === clave) continue;");
    expect(ISLA).toContain('viva.replaceChildren(');
    // Los párrafos que crea la isla no llevan el ámbito de Astro: sus estilos van con :global.
    expect(COMPONENTE).toContain('.sim :global(.sim__pausa-etiqueta)');
    expect(COMPONENTE).toContain('.sim .sim__guia-nota > :global(p)');
    expect(COMPONENTE).not.toContain('sim__guia-medida');
    expect(COMPONENTE).toContain(".sim:not([data-recorrido='guiado']) .sim__guia");
  });

  it('heap condicional: sin new en ningún paso, ni el dibujo del build ni la isla pintan el heap (Hito 3.5 A)', async () => {
    const intercambio = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'intercambio' },
    });
    expect(intercambio).not.toContain('memoria__heap');
    expect(intercambio).toContain('memoria memoria--sin-heap');
    expect(intercambio).toContain('memoria__pila');
    // En la cara estática, el momento es el encabezado y «Pila» va como texto: el índice
    // de encabezados no encadena «Pila», «Pila»… (en la viva sigue siendo h4).
    const estatico = intercambio.slice(
      intercambio.indexOf('data-sim-estatico'),
      intercambio.indexOf('data-sim-vivo'),
    );
    expect(estatico).toMatch(/<h4 class="sim__estado-titulo"[^>]*>Al empezar<\/h4>/);
    expect(estatico).toMatch(/<p class="memoria__titulo"[^>]*>Pila<\/p>/);
    expect(estatico).not.toMatch(/<h4 class="memoria__titulo"/);
    const vivo = intercambio.slice(intercambio.indexOf('data-sim-vivo'));
    expect(vivo).toMatch(/<h4 class="memoria__titulo"[^>]*>Pila<\/h4>/);
    const basica = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'memoria-basica' },
    });
    // Estado inicial, final y el dibujo vivo del paso 1: los tres con su heap.
    expect((basica.match(/class="memoria__zona memoria__heap"/g) ?? []).length).toBe(3);
    expect(basica).not.toContain('memoria--sin-heap');
    // La isla aplica la misma regla a los pasos que genera.
    expect(ISLA).toContain('usaHeap = nuevos.some((p) => p.heap.length > 0);');
    expect(ISLA).toContain('dibujarPaso(lienzo, paso, usaHeap);');
    const dibujo = readFileSync('src/islands/dibujo-memoria.ts', 'utf8');
    expect(dibujo).toContain("conHeap ? 'memoria' : 'memoria memoria--sin-heap'");
    expect(readFileSync('src/styles/memoria.css', 'utf8')).toMatch(
      /\.memoria\.memoria\.memoria--sin-heap \{\s*grid-template-columns: minmax\(0, 1fr\);/,
    );
  });

  it('escritorio: memoria ~42 % y código ~58 %, pila sobre heap; recordatorio de flechas solo con ratón (Hito 3.5 A)', async () => {
    expect(COMPONENTE).toMatch(
      /\.sim__escena \{[^}]*grid-template-columns: minmax\(0, 21fr\) minmax\(0, 29fr\);/,
    );
    expect(COMPONENTE).toMatch(
      /@media \(min-width: 48\.0625rem\) \{[\s\S]*?\.sim__dibujo :global\(\.memoria\.memoria\) \{\s*grid-template-columns: minmax\(0, 1fr\);/,
    );
    const html = await contenedor.renderToString(SimuladorMemoria, {
      props: { escenario: 'intercambio' },
    });
    // Dentro de los controles (sin JS no se ven) y fuera del árbol accesible: el pie
    // ya dice los atajos con palabras.
    const controles = html.slice(
      html.indexOf('data-sim-controles'),
      html.indexOf('data-sim-anuncio'),
    );
    expect(controles).toMatch(
      /<p class="sim__teclas"[^>]*aria-hidden="true"[^>]*>\s*<kbd[^>]*>←<\/kbd>\s*<kbd[^>]*>→<\/kbd>/,
    );
    expect(COMPONENTE).toMatch(
      /@media \(hover: hover\) and \(pointer: fine\) and \(min-width: 48\.0625rem\) \{\s*\.sim \.sim__teclas \{\s*display: block;/,
    );
    expect(COMPONENTE).toMatch(/\.sim \.sim__teclas \{\s*display: none;/);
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
      expect(html, escenario).not.toContain('data-sim-modos');
      expect(html, escenario).not.toContain('data-sim-guia');
      expect(html, escenario).not.toContain('sim__predice');
      expect(html, escenario).not.toContain('en Practicar');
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
    // El radio y el estado coinciden al montar (aunque el navegador restaure el formulario).
    expect(ISLA).toContain(
      'for (const radio of radiosModo) radio.checked = radio.value === MODO_INICIAL;',
    );
    // Solo Practicar frena; Guiado muestra la pregunta con su respuesta sin frenar.
    expect(ISLA).toMatch(/modo === 'practicar'\s*\?\s*pausaAntesDe/);
    expect(ISLA).toContain(
      "modo === 'guiado' ? pausaGuiada(lineasDePasos, actual, variante?.pausas) : undefined;",
    );
    // Los textos de la nota salen de las funciones de src/lib/pausas.ts; la de entre
    // preguntas, la misma en el build y en la isla.
    expect(ISLA).toContain('etiquetaGuia(pausa)');
    expect(ISLA).toContain('respuestaGuia(pausa)');
    expect(COMPONENTE).toContain('{textoEntrePreguntas(v.pausas)}');
    expect(ISLA).toContain("raiz.dataset['recorrido'] = nuevo;");
    // Reproducir se queda el doble en el paso con la pregunta clave a la vista.
    expect(ISLA).toContain('const espera = preguntaGuiaVisible ? base * 2 : base;');
    // Cambiar de modo con una pregunta de Practicar a la vista muestra el paso que esperaba.
    expect(ISLA).toContain("if (pausaActiva !== null && nuevo !== 'practicar') seguirTrasPausa();");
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
    expect(ISLA).toContain("from '../lib/tus-datos.ts'");
    expect(ISLA).toContain('validarTusDatos(entrada.value');
    const tusDatos = readFileSync('src/lib/tus-datos.ts', 'utf8');
    expect(tusDatos).toContain("from './validation.ts'");
    expect(tusDatos).toContain('validarListaEnteros(entrada');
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

// Cierre del Hito 3.4 (Lighthouse): sobre el resaltador no llegan a AA ni el
// texto atenuado ni, en el papel de noche, el color de puntero; lo que cambió va
// entero en text-dark (los pares «cambió» con text-dark se miden en contraste.ts).
describe('lo que cambió en el paso, legible sobre el resaltador', () => {
  const MEMORIA = readFileSync('src/styles/memoria.css', 'utf8');

  it('todo su texto pasa a text-dark, salvo los errores', () => {
    const regla =
      /\.memoria\.memoria\s+:is\(\.var, \.campo, \.bloque\)\[data-cambio\]\s+:is\(([^)]*\([^)]*\)[^)]*)\)\s*\{\s*color: var\(--color-text-dark\);/.exec(
        MEMORIA,
      );
    expect(regla, 'regla de lo que cambió').not.toBeNull();
    for (const clase of ['.var__tipo', '.var__dir', '.var__valor', 'dd', '.bloque__dir']) {
      expect(regla?.[1], clase).toContain(clase);
    }
    expect(regla?.[1]).toContain('.etiqueta:not(.etiqueta--error)');
  });

  it('un campo que cambió dentro de algo que también cambió no repite el resaltador (Hito 5 C4)', () => {
    // Dos capas de highlight-noche (30 %) dejaban el texto de noche en 3,2:1.
    expect(MEMORIA).toMatch(
      /\.memoria\.memoria\s+:is\(\.var, \.campo, \.bloque\)\[data-cambio\]\s+:is\(\.var, \.campo, \.bloque\)\[data-cambio\]\s*\{\s*background: transparent;\s*\}/,
    );
  });

  it('la dirección de una variable va en el color de puntero (no atenuada)', () => {
    expect(MEMORIA).toMatch(
      /\.memoria\.memoria :is\(\.var__dir, \.bloque__dir, \[data-puntero\]\) \{\s*color: var\(--color-pointer\);/,
    );
    expect(MEMORIA).not.toMatch(
      /:is\(\.var__tipo, \.var__dir\)\s*\{\s*color: var\(--color-muted-paper\)/,
    );
  });
});

// Cierre del Hito 3.4 (matriz a 320 px): con una columna auto, la barra del paso
// (280 px de mínimo) ensanchaba la rejilla y la cabecera de borde a borde pasaba
// el borde de la página.
describe('el simulador cabe a 320 px', () => {
  const COMPONENTE = readFileSync('src/components/SimuladorMemoria.astro', 'utf8');

  it('el bloque y sus controles usan columnas minmax(0, 1fr), no auto', () => {
    expect(COMPONENTE).toMatch(/\n  \.sim \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(COMPONENTE).toMatch(
      /\n  \.sim__controles \{[^}]*grid-template-columns: minmax\(0, 1fr\);/,
    );
    // El deslizador puede encoger.
    expect(COMPONENTE).toMatch(/\.sim__rango \{[^}]*min-inline-size: 0;/);
  });
});

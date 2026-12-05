// «Primera victoria en 60 segundos» y «Antes de tocar el teclado» (DESIGN.md §5):
// bloques estáticos que pinta el build con el motor del simulador. El código de
// la primera victoria es el ejercicio «ejemplo» que compila check-cpp, y cada
// línea dice lo que espera su paso.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import AntesDelTeclado from '../src/components/AntesDelTeclado.astro';
import PrimeraVictoria from '../src/components/PrimeraVictoria.astro';
import { FIGURAS } from '../src/engines/escenarios/figuras.ts';
import {
  PRIMERAS_VICTORIAS,
  esIdPrimeraVictoria,
} from '../src/engines/escenarios/primera-victoria.ts';
import { generarPasos } from '../src/engines/memoria.ts';
import { leerArchivo, leerMeta } from '../src/lib/ejercicios-cpp.ts';
import { FIGURAS_MEMORIA } from '../src/lib/esquemas-contenido.ts';
import { etiquetas } from '../scripts/lib/dist.ts';

let contenedor: AstroContainer;
beforeAll(async () => {
  contenedor = await AstroContainer.create();
});

/** Texto visible: sin etiquetas y con las entidades que escapa Astro decodificadas. */
const sinEtiquetas = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&');

describe('registro de primeras victorias', () => {
  it('cada línea del tramo es la del archivo, y el ejercicio es un «ejemplo»', () => {
    for (const [id, v] of Object.entries(PRIMERAS_VICTORIAS)) {
      expect(leerMeta(v.codigo.ejercicio).ejemplo, id).toBe(true);
      const lineas = leerArchivo(v.codigo.ejercicio, v.codigo.archivo).split('\n');
      const tramo = lineas.slice(v.codigo.desde - 1, v.codigo.hasta);
      expect(
        tramo.map((l) => l.trim()),
        id,
      ).toEqual(v.pasos.map((p) => p.linea));
      expect(generarPasos(v.escenario), id).toHaveLength(tramo.length);
    }
  });

  it('lista blanca de ids', () => {
    expect(esIdPrimeraVictoria('punteros')).toBe(true);
    expect(esIdPrimeraVictoria('toString')).toBe(false);
    expect(esIdPrimeraVictoria(undefined)).toBe(false);
  });
});

describe('PrimeraVictoria (build)', () => {
  it('un paso por línea: código, pregunta y respuesta plegada con la frase del motor y el dibujo', async () => {
    const html = await contenedor.renderToString(PrimeraVictoria, { props: { id: 'punteros' } });
    const v = PRIMERAS_VICTORIAS.punteros;
    const pasos = generarPasos(v.escenario);
    const texto = sinEtiquetas(html);
    expect(texto).toContain('Primera victoria · 60 segundos');
    expect(texto).toContain(v.titulo);
    expect(html.match(/<details/g)).toHaveLength(v.pasos.length);
    expect(html.match(/Ver la respuesta/g)).toHaveLength(v.pasos.length);
    expect(html.match(/class="memoria"/g)).toHaveLength(v.pasos.length);
    // Cada línea, sin la sangría de main: el número y el código, sin espacios de más.
    const codigos = [...html.matchAll(/<pre class="victoria__codigo[^>]*>([\s\S]*?)<\/pre>/g)].map(
      (m) => sinEtiquetas(m[1] ?? ''),
    );
    // El número se ve (oculto al lector) y el lector oye «Línea N:» antes del código.
    expect(codigos).toEqual(
      v.pasos.map((p, i) => `${String(i + 1)}Línea ${String(i + 1)}: ${p.linea}`),
    );
    expect(pasos).toHaveLength(v.pasos.length);
    v.pasos.forEach((p, i) => {
      const paso = pasos[i];
      if (paso === undefined) throw new Error(`falta el paso ${String(i + 1)}`);
      expect(texto).toContain(p.linea);
      expect(texto).toContain(p.pregunta);
      expect(texto).toContain(`${paso.mensaje} ${p.idea}`);
    });
    // Pila y heap van como grupos con nombre, no como regiones repetidas.
    expect(html).not.toMatch(/<section[^>]*aria-label="(Pila|Heap)"/);
    expect(html.match(/role="group" aria-label="Pila"/g)).toHaveLength(v.pasos.length);
    // Visible en Esencial, nada abierto de entrada, sin estilos en línea.
    const todas = etiquetas(html);
    expect(todas.find((e) => e.nombre === 'section')?.atributos.has('data-esencial')).toBe(true);
    expect(todas.some((e) => e.nombre === 'details' && e.atributos.has('open'))).toBe(false);
    expect(todas.some((e) => e.atributos.has('style'))).toBe(false);
    // Las cuatro líneas viven en la pila: el dibujo se queda sin heap.
    expect(html.match(/data-solo-pila/g)).toHaveLength(v.pasos.length);
  });

  it('un id desconocido o una prop de más detienen el build', async () => {
    await expect(
      contenedor.renderToString(PrimeraVictoria, { props: { id: 'otra' } }),
    ).rejects.toThrow(/id desconocido/);
    await expect(
      contenedor.renderToString(PrimeraVictoria, { props: { id: 'punteros', esencial: true } }),
    ).rejects.toThrow(/esencial/);
  });
});

describe('AntesDelTeclado (build)', () => {
  const props = {
    entra: 'Entra un int.',
    memoria: 'En la pila, p; en el heap, el nodo.',
    trampa: 'sig sin inicializar.',
    dibujo: 'p apunta a una caja con dato y sig.',
    figura: 'nodo',
  } as const;

  it('las cuatro preguntas fijas, en orden, con su respuesta plegada; el dibujo en la cuarta', async () => {
    const html = await contenedor.renderToString(AntesDelTeclado, { props });
    const resumenes = [...html.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/g)].map((m) =>
      sinEtiquetas(m[1] ?? '')
        .replace(/\s+/g, ' ')
        .trim(),
    );
    expect(resumenes).toEqual([
      '1. ¿Qué entra y qué sale?',
      '2. ¿Qué vive en la pila y qué en el heap?',
      '3. ¿Cuál es el caso trampa?',
      '4. Dibújalo en cajas y flechas.',
    ]);
    for (const t of [props.entra, props.memoria, props.trampa, props.dibujo]) {
      expect(html).toContain(t);
    }
    // El dibujo va dentro de la última respuesta, sin el acento de «cambió en este paso».
    const ultima = html.slice(html.lastIndexOf('<details'));
    expect(ultima).toContain('class="memoria"');
    expect(html).not.toContain('data-cambio');
    // Solo en Completo (sin data-esencial) y sin estilos en línea.
    const todas = etiquetas(html);
    expect(todas.some((e) => e.atributos.has('data-esencial'))).toBe(false);
    expect(todas.some((e) => e.atributos.has('style'))).toBe(false);
  });

  it('props validadas: figura conocida, textos con tope y sin props de más', async () => {
    const pintar = (p: Record<string, unknown>) =>
      contenedor.renderToString(AntesDelTeclado, { props: p });
    await expect(pintar({ ...props, figura: 'otra' })).rejects.toThrow(/figura/);
    await expect(pintar({ ...props, trampa: 'x'.repeat(241) })).rejects.toThrow(/trampa/);
    await expect(pintar({ ...props, esencial: true })).rejects.toThrow(/AntesDelTeclado/);
    // Solo se tolera el atributo de alcance que añade Astro dentro de un componente con estilos.
    await expect(pintar({ ...props, 'data-astro-cid-abc123': '' })).resolves.toContain('antes');
    await expect(pintar({ ...props, 'data-otro': '' })).rejects.toThrow(/data-otro/);
    const sinDibujo = Object.fromEntries(Object.entries(props).filter(([k]) => k !== 'dibujo'));
    await expect(pintar(sinDibujo)).rejects.toThrow(/dibujo/);
  });
});

describe('hoja compartida del dibujo de la memoria', () => {
  const leer = (ruta: string) => readFileSync(join(process.cwd(), ruta), 'utf8');

  it('la importan el dibujo y el simulador; el simulador ya no repite sus reglas', () => {
    expect(leer('src/components/DibujoMemoria.astro')).toContain("import '../styles/memoria.css';");
    expect(leer('src/components/SimuladorMemoria.astro')).toContain(
      "import '../styles/memoria.css';",
    );
    const simulador = leer('src/components/SimuladorMemoria.astro');
    for (const clase of ['.memoria)', '.marco)', '.var)', '.bloque)', '.campo)']) {
      expect(simulador, clase).not.toContain(`:global(${clase}`);
    }
    // Las reglas cuelgan de .memoria.memoria (no pierden frente a .teoria :is(p, ul, …)).
    const hoja = leer('src/styles/memoria.css');
    const selectores = [...hoja.matchAll(/^([^\s@/*}][^{]*)\{/gm)].map((m) => (m[1] ?? '').trim());
    expect(selectores.length).toBeGreaterThan(20);
    for (const s of selectores) expect(s, s).toMatch(/^\.memoria\.memoria\b/);
  });
});

describe('figuras de la memoria', () => {
  it('hay una por id de la lista blanca, y ninguna deja avisos (fugas, colgantes…)', () => {
    expect(Object.keys(FIGURAS).sort()).toEqual([...FIGURAS_MEMORIA].sort());
    for (const id of FIGURAS_MEMORIA) {
      const ultimo = generarPasos(FIGURAS[id]).at(-1);
      expect(ultimo, id).toBeDefined();
      expect(ultimo?.avisos, id).toEqual([]);
    }
  });

  it('la copia profunda dibuja dos bloques; la cadena, tres nodos enlazados hasta NULL', () => {
    const copia = generarPasos(FIGURAS['arreglo-copia']).at(-1);
    expect(copia?.heap).toHaveLength(2);
    const cadena = generarPasos(FIGURAS['nodo-cadena']).at(-1);
    const sigs = cadena?.heap.map((b) => b.campos.find((c) => c.nombre === 'sig')?.valor);
    expect(sigs?.map((v) => (v?.tipo === 'puntero' ? v.dir : 'no'))).toEqual([
      cadena?.heap[1]?.dir,
      cadena?.heap[2]?.dir,
      null,
    ]);
  });
});

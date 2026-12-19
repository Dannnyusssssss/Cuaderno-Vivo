// HTML del estante (contenedor de Astro) y análisis estático de su isla y de la portada.

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import Estante from '../src/components/Estante.astro';
import { etiquetas } from '../scripts/lib/dist.ts';
import { SITE } from '../src/config/site.ts';
import { esquemaMateria } from '../src/lib/esquemas-contenido.ts';
import { ordenarMaterias, type MateriaConSlug } from '../src/lib/materias.ts';

const RAIZ = join(import.meta.dirname, '..');
const leer = (...partes: string[]): string => readFileSync(join(RAIZ, ...partes), 'utf8');

function materiasReales(): MateriaConSlug[] {
  const carpeta = join(RAIZ, 'src', 'content', 'materias');
  const lista = readdirSync(carpeta).map((archivo) => {
    const slug = archivo.replace(/\.json$/, '');
    const datos = esquemaMateria.parse(JSON.parse(leer('src', 'content', 'materias', archivo)));
    return { ...datos, slug } as MateriaConSlug;
  });
  return ordenarMaterias(lista);
}

let contenedor: AstroContainer;

beforeAll(async () => {
  contenedor = await AstroContainer.create();
});

const pintar = (materias: readonly MateriaConSlug[]): Promise<string> =>
  contenedor.renderToString(Estante, { props: { materias } });

describe('Estante: HTML', () => {
  const materias = materiasReales();
  let html = '';
  let todas: ReturnType<typeof etiquetas> = [];

  beforeAll(async () => {
    html = await pintar(materias);
    todas = etiquetas(html);
  });

  it('pinta un li por materia, en orden, con data-n', () => {
    expect(materias).toHaveLength(6);
    const items = todas.filter((e) => e.nombre === 'li');
    expect(items.map((e) => e.atributos.get('data-i'))).toEqual(['0', '1', '2', '3', '4', '5']);
    const [fila] = todas.filter((e) => e.atributos.has('data-estante-fila'));
    expect(fila?.atributos.get('data-n')).toBe('6');
    expect(items.map((e) => e.atributos.get('data-semestre'))).toEqual(
      materias.map((m) => String(m.semestre)),
    );
  });

  it('cada enlace va a la ficha de su materia', () => {
    const enlaces = todas.filter((e) => e.atributos.get('class') === 'estante__enlace');
    // En Vitest la base es «/»; que el build use SITE.base lo prueba el test de dist/.
    expect(enlaces.map((e) => e.atributos.get('href'))).toEqual(
      materias.map((m) => `${import.meta.env.BASE_URL}materias/${m.slug}/`),
    );
    expect(SITE.base).toBe('/Cuaderno-Vivo/');
  });

  it('el texto accesible, el lomo con el nombre corto y la tapa decorativa son los esperados', () => {
    expect(html).toContain('Estructura de Datos. Computación, 3.er semestre, disponible.');
    for (const m of materias) {
      expect(html, m.slug).toMatch(
        new RegExp(`class="libro__lomo-texto"[^>]*>${m.nombreCorto}</span>`),
      );
    }
    const tapas = todas.filter((e) => e.atributos.get('class') === 'estante__tapa');
    expect(tapas).toHaveLength(6);
    for (const tapa of tapas) expect(tapa.atributos.get('aria-hidden')).toBe('true');
  });

  it('no usa atributos style', () => {
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it('el enlace «Saltar el estante» apunta a un destino que existe', () => {
    const saltar = todas.find((e) => e.atributos.get('class') === 'estante__saltar');
    expect(saltar?.atributos.get('href')).toBe('#despues-del-estante');
    expect(html).toMatch(/Saltar el estante/);
    expect(todas.some((e) => e.atributos.get('id') === 'despues-del-estante')).toBe(true);
  });
});

describe('Estante: límites', () => {
  const [base] = materiasReales();
  if (base === undefined) throw new Error('Sin materias de prueba');

  it('sin materias lanza error', async () => {
    await expect(pintar([])).rejects.toThrow(/Estante/);
  });

  it('más de SITE.maxMaterias lanza error', async () => {
    const demasiadas = Array.from({ length: SITE.maxMaterias + 1 }, () => base);
    await expect(pintar(demasiadas)).rejects.toThrow(/Estante/);
  });
});

describe('Isla del estante: análisis estático', () => {
  const fuente = leer('src', 'islands', 'estante.ts');

  it('setProperty escribe solo --alza o --giro con toFixed(2)', () => {
    const llamadas = fuente.match(/setProperty\(/g) ?? [];
    expect(llamadas.length).toBeGreaterThan(0);
    const validas = fuente.match(/setProperty\('--(?:alza|giro)', [^\n;]*\.toFixed\(2\)\)/g) ?? [];
    expect(validas).toHaveLength(llamadas.length);
  });

  it.each(['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'localStorage', 'sessionStorage'])(
    'no usa %s',
    (prohibido) => {
      expect(fuente).not.toContain(prohibido);
    },
  );

  it('no escribe el atributo style ni style.cssText', () => {
    expect(fuente).not.toMatch(/setAttribute\(\s*['"`]style/);
    expect(fuente).not.toContain('.style.cssText');
  });
});

describe('Estante: controles de la fila', () => {
  it('«Anterior» y «Siguiente» van por encima de la fila, que se monta en ellos', () => {
    // Sin position, la fila (posicionada) tapaba medio botón y el toque caía en un libro.
    const regla = /\.estante :global\(\.estante__flecha\) \{([^}]*)\}/.exec(
      leer('src', 'components', 'Estante.astro'),
    )?.[1];
    expect(regla).toMatch(/position: relative;/);
  });
});

describe('Portada', () => {
  const pagina = leer('src', 'pages', 'index.astro');

  it('importa la fuente de la portada', () => {
    expect(pagina).toMatch(/import\s+'\.\.\/styles\/fuente-portada\.css'/);
  });

  it('el h1 lleva la última palabra del nombre dentro de <em>', () => {
    const ultima = SITE.name.split(' ').pop() ?? '';
    expect(ultima).not.toBe('');
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(pagina)?.[1] ?? '';
    expect(h1).toMatch(/<em>\{ultima\}<\/em>/);
    expect(pagina).toMatch(/const ultima = palabras\.pop\(\)/);
    expect(pagina).toMatch(/const palabras = SITE\.name\.split\(' '\)/);
  });
});

// Citas a documentos: si un archivo del repo nombra un .md, ese documento está en
// el repo. Una cita a un documento que solo existe en una computadora no le sirve
// a quien lee el código: ahí se describe la regla.
//
// Se compara con la lista de Git, no con el disco: un documento local sin
// versionar no cuenta como existente. Un nombre sin carpeta («DESIGN.md») vale si
// algún documento del repo se llama así; con carpeta, la ruta debe ser exacta
// (desde la raíz o desde el archivo que cita). Los enlaces a otros sitios no se
// miran.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decodificarTexto, esBinarioConocido } from '../scripts/lib/secretos.ts';

/** Separada del nombre en los ejemplos de abajo: así este archivo no cita nada. */
const MD = '.md';

/** Rutas inventadas que un test usa como datos, no como citas. */
const DATOS: Readonly<Record<string, readonly string[]>> = {
  // La segunda es el final de una ruta con espacio, que el test rechaza.
  'tests/trabajos.test.ts': [`src/content/trabajos/mi-trabajo${MD}`, `Trabajo${MD}`],
};

/** Los .md que nombra un texto, sin los de enlaces a otros sitios. */
function citas(texto: string): string[] {
  return (
    texto
      .replace(/https?:\/\/[^\s"'`<>()]+/g, ' ')
      .split(/[^\p{L}\p{N}_./-]+/u)
      // El punto final de la frase no es parte del nombre.
      .map((palabra) => palabra.replace(/\.+$/, ''))
      .filter((palabra) => /[^./]\.md$/i.test(palabra))
      // Enlace al propio repo armado con su dirección: queda la ruta del archivo.
      .map((palabra) => palabra.replace(/^\/?blob\/main\//, ''))
  );
}

/** ¿La cita que hace `desde` apunta a un documento de la lista? */
function existe(cita: string, desde: string, documentos: ReadonlySet<string>): boolean {
  if (!cita.includes('/')) {
    return [...documentos].some((d) => posix.basename(d) === cita);
  }
  return [cita, posix.join(posix.dirname(desde), cita)].some((ruta) =>
    documentos.has(posix.normalize(ruta)),
  );
}

/** Versionados y nuevos sin ignorar: un archivo nuevo se revisa antes del commit. */
function archivosDelRepo(): string[] {
  return execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
  })
    .split('\0')
    .filter((ruta) => ruta !== '' && existsSync(ruta));
}

describe('citas a documentos', () => {
  const archivos = archivosDelRepo();
  const documentos = new Set(archivos.filter((ruta) => ruta.endsWith(MD)));
  const citasDe = new Map(
    archivos
      .filter((ruta) => !esBinarioConocido(ruta))
      .map((ruta) => [ruta, citas(decodificarTexto(readFileSync(ruta)) ?? '')]),
  );

  it('la lista de Git trae los documentos y las citas (el test no pasa por vacío)', () => {
    expect(documentos).toContain('DESIGN.md');
    expect(documentos).toContain('docs/ARCHITECTURE.md');
    expect([...citasDe.values()].flat().length).toBeGreaterThan(100);
  });

  it('ningún archivo cita un documento que no está en el repo', () => {
    const rotas = [...citasDe].flatMap(([ruta, nombres]) =>
      nombres
        .filter((c) => !existe(c, ruta, documentos) && !(DATOS[ruta] ?? []).includes(c))
        .map((c) => `${ruta}: ${c}`),
    );
    expect(rotas).toEqual([]);
  });

  it.each(Object.entries(DATOS))('las rutas de ejemplo de %s se siguen usando', (ruta, rutas) => {
    expect(citasDe.get(ruta)).toEqual(expect.arrayContaining([...rutas]));
  });

  it('encuentra la cita en un comentario, un enlace, un texto o al final de la frase', () => {
    for (const texto of [
      `// La regla (Guía-1${MD} §3): sigue`,
      `[la guía](Guía-1${MD}#parte)`,
      `const a = 'Guía-1${MD}';`,
      `Está en Guía-1${MD}.`,
    ]) {
      expect(citas(texto), texto).toEqual([`Guía-1${MD}`]);
    }
  });

  it('no confunde un enlace a otro sitio, un patrón ni otra extensión con una cita', () => {
    for (const texto of [
      `https://example.com/docs/guia${MD}`,
      `[guía](https://example.com/guia${MD}#parte)`,
      `glob({ pattern: '*${MD}' })`,
      `unidad${MD}x`,
      `la extensión ${MD} de los documentos`,
    ]) {
      expect(citas(texto), texto).toEqual([]);
    }
  });

  it('resuelve por nombre, desde la raíz, desde el archivo y en un enlace al propio repo', () => {
    const lista = new Set([`docs/guia${MD}`]);
    expect(existe(`guia${MD}`, 'src/a.ts', lista)).toBe(true);
    expect(existe(`docs/guia${MD}`, 'src/a.ts', lista)).toBe(true);
    expect(existe(`../docs/guia${MD}`, 'src/a.ts', lista)).toBe(true);
    expect(citas(`\${sitio}/blob/main/docs/guia${MD}`)).toEqual([`docs/guia${MD}`]);

    expect(existe(`otra${MD}`, 'src/a.ts', lista)).toBe(false);
    expect(existe(`notas/guia${MD}`, 'src/a.ts', lista)).toBe(false);
    expect(existe(`Guia${MD}`, 'src/a.ts', lista)).toBe(false);
  });
});

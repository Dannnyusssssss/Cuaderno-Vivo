// Lo que la página de Privacidad dice que se guarda = lo que guarda el código =
// docs/PRIVACY-INVENTORY.md = README.md.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listarArchivos } from '../scripts/lib/dist.ts';
import { CLAVES_GUARDADAS } from '../src/config/claves-guardadas.ts';
import { claveProgreso } from '../src/lib/estudiadas.ts';
import { CLAVE_MODO } from '../src/lib/modos.ts';
import { CLAVE_NOTACION } from '../src/lib/notacion.ts';
import { CLAVE_MOVIMIENTO } from '../src/lib/preferencias.ts';
import { claveSimulacro } from '../src/lib/simulacro.ts';
import { CLAVE_PRUEBA, claveCompleta } from '../src/lib/storage.ts';
import { claveTarjetas } from '../src/lib/tarjetas.ts';

const MATERIA = 'estructura-de-datos';
const ordenadas = (claves: Iterable<string>): string[] => [...new Set(claves)].sort();
const leer = (archivo: string): string => readFileSync(join(process.cwd(), archivo), 'utf8');

/** Las definiciones del código, por el nombre con el que se exportan. */
const DEL_CODIGO: Readonly<Record<string, string>> = {
  CLAVE_MOVIMIENTO: claveCompleta(CLAVE_MOVIMIENTO),
  CLAVE_MODO: claveCompleta(CLAVE_MODO),
  CLAVE_NOTACION: claveCompleta(CLAVE_NOTACION),
  claveTarjetas: claveCompleta(claveTarjetas(MATERIA)).replace(MATERIA, '<materia>'),
  claveProgreso: claveCompleta(claveProgreso(MATERIA)).replace(MATERIA, '<materia>'),
  claveSimulacro: claveCompleta(claveSimulacro(MATERIA, 1))
    .replace(MATERIA, '<materia>')
    .replace(/:1$/, ':<parcial>'),
};
const clavesDelCodigo = ordenadas(Object.values(DEL_CODIGO));

/** Claves escritas como código en un documento; las de una materia concreta no cuentan. */
const clavesDelDocumento = (texto: string): string[] =>
  ordenadas(
    [...texto.matchAll(/`(cuaderno:v\d+:[^`]+)`/g)]
      .map((m) => m[1] ?? '')
      .filter((c) => !c.includes(MATERIA)),
  );

describe('lo que el sitio guarda en el navegador', () => {
  it('este test conoce todas las claves que define el código', () => {
    const definidas = listarArchivos('src')
      .filter((a) => a.endsWith('.ts') && a !== 'lib/storage.ts')
      .flatMap((a) => [
        ...leer(`src/${a}`).matchAll(
          /export (?:const|function) (\w+)(?:\([^)]*\))?: DefinicionClave</g,
        ),
      ])
      .map((m) => m[1] ?? '');
    expect(definidas.sort()).toEqual(Object.keys(DEL_CODIGO).sort());
  });

  it('ningún otro archivo define una clave con otra forma', () => {
    // Una clave sin exportar o escrita dentro de una isla se escaparía del test anterior.
    const conVersion = listarArchivos('src')
      .filter((a) => /\.(ts|astro)$/.test(a) && a !== 'lib/storage.ts')
      .filter((a) => /\bversion: \d+,\s+validar\b/.test(leer(`src/${a}`)));
    expect(conVersion).toEqual([
      'lib/estudiadas.ts',
      'lib/modos.ts',
      'lib/notacion.ts',
      'lib/preferencias.ts',
      'lib/simulacro.ts',
      'lib/tarjetas.ts',
    ]);
  });

  it('la lista de la página de Privacidad coincide con el código, sin repetir', () => {
    expect(CLAVES_GUARDADAS.map((c) => c.clave).sort()).toEqual(clavesDelCodigo);
  });

  it.each(['docs/PRIVACY-INVENTORY.md', 'README.md'])('%s nombra las mismas claves', (doc) => {
    expect(clavesDelDocumento(leer(doc))).toEqual(clavesDelCodigo);
  });

  it('el inventario explica la marca de prueba, que se borra al instante', () => {
    const inventario = leer('docs/PRIVACY-INVENTORY.md').replace(/\s+/g, ' ');
    expect(inventario).toContain(
      `cada página escribe \`${CLAVE_PRUEBA}\` con el valor \`1\` y la borra al instante`,
    );
  });
});

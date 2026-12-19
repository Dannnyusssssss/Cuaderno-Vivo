// Las órdenes que vigilan el proyecto (lint, tests, escáneres) y la configuración
// de npm que bloquea los scripts de instalación. El CI solo comprueba que las
// órdenes existan: si alguien cambia lo que hacen (`"check:secrets": "node
// --version"`), todo saldría en verde. Fijarlas aquí obliga a que ese cambio se
// vea también en este archivo al revisar el diff.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = process.cwd();
const paquete = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};

const IGNORAR =
  '--ignore-path .gitignore --ignore-path .prettierignore --ignore-path .git/info/exclude';

const ORDENES: Readonly<Record<string, string>> = {
  lint: `astro sync && eslint . && prettier --check . ${IGNORAR}`,
  check: 'astro check',
  test: 'vitest run',
  'test:dist': 'vitest run --config vitest.dist.config.ts',
  'check:publish': 'node scripts/check-publish.ts',
  'check:secrets': 'node scripts/check-secrets.ts',
  'check:cpp': 'node scripts/check-cpp.ts',
  'build:publish': 'npm run build && npm run check:publish && npm run test:dist',
  verify: 'npm run lint && npm run check && npm run test && npm run check:cpp',
};

describe('las órdenes que vigilan el proyecto', () => {
  it.each(Object.entries(ORDENES))('«%s» hace lo de siempre', (nombre, orden) => {
    expect(paquete.scripts[nombre]).toBe(orden);
  });

  it('ninguna orden de instalación corre código de paquetes', () => {
    for (const nombre of ['preinstall', 'install', 'postinstall', 'prepare', 'prepublish']) {
      expect(paquete.scripts[nombre], nombre).toBeUndefined();
    }
  });
});

describe('.npmrc', () => {
  const lineas = readFileSync(join(RAIZ, '.npmrc'), 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim());

  it.each(['ignore-scripts=true', 'save-exact=true'])('contiene %s', (linea) => {
    expect(lineas).toContain(linea);
  });

  it('no vuelve a activar los scripts de instalación más abajo', () => {
    const ignorar = lineas.filter((l) => /^ignore-scripts\s*=/.test(l));
    expect(ignorar).toEqual(['ignore-scripts=true']);
  });
});

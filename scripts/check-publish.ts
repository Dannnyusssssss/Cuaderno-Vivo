// Bloquea la publicación si dist/ tiene datos pendientes sin completar o carga
// recursos externos, o si un documento público tiene datos pendientes.
// Uso: node scripts/check-publish.ts (después de `astro build`)

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  cargasExternasDist,
  esArchivoDeTexto,
  listarArchivos,
  marcadoresPendientes,
} from './lib/dist.ts';
import type { Hallazgo } from './lib/dist.ts';

const RAIZ = process.cwd();
const DIST = join(RAIZ, 'dist');
const DOCUMENTOS_PUBLICOS = ['README.md', 'LICENSE', 'DESIGN.md'];

if (!existsSync(DIST)) {
  console.error('check-publish: no existe dist/. Ejecuta antes `npm run build`.');
  process.exit(1);
}

const archivosDist = listarArchivos(DIST);
if (!archivosDist.some((a) => a.endsWith('.html'))) {
  console.error('check-publish: dist/ no tiene ninguna página HTML.');
  process.exit(1);
}

const documentos = DOCUMENTOS_PUBLICOS.filter((d) => existsSync(join(RAIZ, d)));
const docs = existsSync(join(RAIZ, 'docs'))
  ? listarArchivos(join(RAIZ, 'docs')).map((d) => `docs/${d}`)
  : [];

const hallazgos: Hallazgo[] = [
  ...marcadoresPendientes(DIST, archivosDist.filter(esArchivoDeTexto)).map((h) => ({
    ...h,
    archivo: `dist/${h.archivo}`,
  })),
  ...marcadoresPendientes(RAIZ, [...documentos, ...docs]),
  ...cargasExternasDist(DIST).map((h) => ({ ...h, archivo: `dist/${h.archivo}` })),
];

if (hallazgos.length > 0) {
  for (const h of hallazgos) {
    console.error(`${h.archivo}: ${h.motivo}`);
  }
  console.error(`\ncheck-publish: ${String(hallazgos.length)} problema(s); no se puede publicar.`);
  process.exit(1);
}
console.log(
  `check-publish: ${String(archivosDist.length)} archivos de dist/ revisados, listos para publicar.`,
);

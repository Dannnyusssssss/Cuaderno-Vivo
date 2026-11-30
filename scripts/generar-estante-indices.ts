// Escribe src/styles/estante-indices.css a partir de SITE.maxMaterias.
// Uso: node scripts/generar-estante-indices.ts (npm run gen:estante)

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SITE } from '../src/config/site.ts';
import { cssIndicesEstante } from '../src/lib/estante-indices.ts';

const destino = join(process.cwd(), 'src', 'styles', 'estante-indices.css');
writeFileSync(destino, cssIndicesEstante(SITE.maxMaterias), 'utf8');
console.log(`gen:estante: escrito ${destino}`);

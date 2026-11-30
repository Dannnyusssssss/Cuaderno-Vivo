// Escribe src/styles/transiciones.css a partir de SITE.materiasVisibles.
// Uso: node scripts/generar-transiciones.ts (npm run gen:transiciones)

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SITE } from '../src/config/site.ts';
import { cssTransiciones } from '../src/lib/transiciones.ts';

const destino = join(process.cwd(), 'src', 'styles', 'transiciones.css');
writeFileSync(destino, cssTransiciones(SITE.materiasVisibles), 'utf8');
console.log(`gen:transiciones: escrito ${destino}`);

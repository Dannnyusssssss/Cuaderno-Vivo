// Huella de los pasos de todos los escenarios publicados (simulador, figuras de
// «Antes de tocar el teclado» y «Primera victoria»): un sha-256 por escenario.
// La compara tests/escenarios-publicados.test.ts con la línea base
// huellas-escenarios-publicados.json, generada antes del Hito 5 A.
import { createHash } from 'node:crypto';
import { ESCENARIOS_MEMORIA } from '../../src/engines/escenarios/index.ts';
import { FIGURAS } from '../../src/engines/escenarios/figuras.ts';
import { PRIMERAS_VICTORIAS } from '../../src/engines/escenarios/primera-victoria.ts';
import { generarPasos, type Escenario } from '../../src/engines/memoria.ts';

const huella = (e: Escenario): string =>
  createHash('sha256')
    .update(JSON.stringify(generarPasos(e)))
    .digest('hex');

export function huellasPublicadas(): Record<string, string> {
  const huellas: Record<string, string> = {};
  for (const [id, def] of Object.entries(ESCENARIOS_MEMORIA)) {
    for (const v of def.variantes) {
      const datos: readonly number[] = 'datos' in v ? v.datos.porDefecto : [];
      huellas[`simulador:${id}:${v.id}`] = huella(v.construir(datos));
    }
  }
  for (const [id, e] of Object.entries(FIGURAS)) huellas[`figura:${id}`] = huella(e);
  for (const [id, pv] of Object.entries(PRIMERAS_VICTORIAS))
    huellas[`primera-victoria:${id}`] = huella(pv.escenario);
  return huellas;
}

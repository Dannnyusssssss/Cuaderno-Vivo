// Busca secretos en los archivos que irían al repo (versionados y nuevos no
// ignorados) y en dist/ si existe. Imprime archivo, línea y tipo; nunca el valor.
// Uso: node scripts/check-secrets.ts

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { listarArchivos } from './lib/dist.ts';
import {
  buscarSecretos,
  decodificarTexto,
  esArchivoProhibido,
  esBinarioConocido,
} from './lib/secretos.ts';

const RAIZ = process.cwd();
const TAMANO_MAXIMO = 5 * 1024 * 1024;

function archivosDelRepo(): string[] {
  // Sin shell y con argumentos fijos. --exclude-standard respeta .gitignore y
  // las exclusiones locales del repo.
  const salida = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    {
      cwd: RAIZ,
      encoding: 'utf8',
    },
  );
  return salida.split('\0').filter((ruta) => ruta !== '' && existsSync(join(RAIZ, ruta)));
}

const archivos = archivosDelRepo();
if (existsSync(join(RAIZ, 'dist'))) {
  archivos.push(...listarArchivos(join(RAIZ, 'dist')).map((a) => `dist/${a}`));
}

let problemas = 0;
for (const ruta of archivos) {
  if (esArchivoProhibido(ruta)) {
    console.error(`${ruta}: archivo que no debe publicarse`);
    problemas++;
    continue;
  }
  const absoluta = join(RAIZ, ruta);
  if (statSync(absoluta).size > TAMANO_MAXIMO) {
    console.error(`${ruta}: archivo de más de 5 MB sin revisar; revísalo a mano`);
    problemas++;
    continue;
  }
  if (esBinarioConocido(ruta)) {
    continue;
  }
  const texto = decodificarTexto(readFileSync(absoluta));
  if (texto === null) {
    // Falla cerrado: un binario que no es imagen ni fuente no se publica sin mirarlo.
    console.error(`${ruta}: archivo binario que no se puede revisar; revísalo a mano o quítalo`);
    problemas++;
    continue;
  }
  for (const { linea, tipo } of buscarSecretos(texto)) {
    console.error(`${ruta}:${String(linea)}: posible ${tipo}`);
    problemas++;
  }
}

if (problemas > 0) {
  console.error(
    `\ncheck-secrets: ${String(problemas)} problema(s). Si es un secreto real, rótalo: borrarlo no basta.`,
  );
  process.exit(1);
}
console.log(`check-secrets: ${String(archivos.length)} archivos revisados, sin secretos.`);

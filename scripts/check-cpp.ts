// Compila cada ejercicio de cpp/ sin warnings y corre sus casos, también en
// la vista con corchetes (misma salida exigida).
// Uso: node scripts/check-cpp.ts
//   CXX=g++|clang++|cl      elige el compilador (lista blanca); si falta, g++ o cl.
//   CHECK_CPP_SANITIZERS=1  agrega -fsanitize=address,undefined (CI, Linux).
// Sale con código 1 si algún ejercicio falla o si no hay compilador.

import { listarEjercicios } from '../src/lib/ejercicios-cpp.ts';
import { compiladorDisponible, elegirCompilador, verificarEjercicio } from './lib/cpp.ts';

const raiz = process.cwd();
const compilador = elegirCompilador(process.env['CXX'], compiladorDisponible);
if (compilador instanceof Error) {
  console.error(`check-cpp: ${compilador.message}`);
  process.exit(1);
}

const sanitizers = process.env['CHECK_CPP_SANITIZERS'] === '1';
if (sanitizers && compilador === 'cl') {
  console.error('check-cpp: los sanitizers solo se usan con g++ o clang++.');
  process.exit(1);
}

const ejercicios = listarEjercicios(raiz);
if (ejercicios.length === 0) {
  console.error('check-cpp: no hay ejercicios en cpp/ (carpetas con meta.json).');
  process.exit(1);
}

let fallidos = 0;
for (const ruta of ejercicios) {
  const resultado = verificarEjercicio(ruta, { compilador, sanitizers, raiz });
  for (const aviso of resultado.avisos) console.warn(`  ! ${ruta}: ${aviso}`);
  if (resultado.errores.length === 0) {
    const corchetes =
      resultado.corchetes === 'misma-salida' ? 'corchetes: misma salida' : 'corchetes: sin cambios';
    console.log(`  ✓ ${ruta} (${String(resultado.casos)} casos; ${corchetes})`);
  } else {
    fallidos += 1;
    console.error(`  ✗ ${ruta}`);
    for (const error of resultado.errores) console.error(`    ${error.replaceAll('\n', '\n    ')}`);
  }
}

const modo = sanitizers ? 'con sanitizers' : 'sin sanitizers';
if (fallidos > 0) {
  console.error(
    `check-cpp: ${String(fallidos)} de ${String(ejercicios.length)} ejercicios fallan (${compilador}, ${modo}).`,
  );
  process.exit(1);
}
console.log(
  `check-cpp: ${String(ejercicios.length)} ejercicios compilan sin warnings y pasan sus casos (${compilador}, ${modo}).`,
);

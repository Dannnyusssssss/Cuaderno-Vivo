// Ejecuta cada ejercicio de R de r/ y compara su salida con salida.txt (sin
// errores ni warnings), y corre la prueba diferencial del motor de Estadística
// contra R. No instala paquetes ni usa la red.
// Uso: node scripts/check-r.ts
//   RSCRIPT=<ruta de Rscript>   elige el Rscript; si falta, el del PATH o el de Windows.
// Sale con código 1 si algún ejercicio falla, si el motor difiere de R o si no hay R.

import {
  csvDeLaUnidad,
  listarEjerciciosR,
  listarUnidadesConDatos,
} from '../src/lib/estadistica/ejercicios-r.ts';
import {
  casosDistribuciones,
  casosMuestrales,
  localizarRscript,
  consultasExplorador,
  muestrasCalculadora,
  muestrasDescriptivas,
  pruebaCalculadora,
  pruebaExplorador,
  pruebaDiferencial,
  verificarDatosR,
  verificarEjercicioR,
} from './lib/r.ts';

const raiz = process.cwd();
const rscript = localizarRscript();
if (rscript instanceof Error) {
  console.error(`check-r: ${rscript.message}`);
  process.exit(1);
}

let fallos = 0;
const ejercicios = listarEjerciciosR(raiz);
for (const ruta of ejercicios) {
  const errores = verificarEjercicioR(ruta, rscript, raiz);
  if (errores.length === 0) {
    console.log(`  ✓ ${ruta}`);
  } else {
    fallos += 1;
    console.error(`  ✗ ${ruta}`);
    for (const error of errores) console.error(`    ${error.replaceAll('\n', '\n    ')}`);
  }
}

// Datos sintéticos: toda unidad con CSV debe tener su generador, y lo que genera
// debe coincidir con los CSV de sus ejercicios.
const conDatos = new Set(listarUnidadesConDatos(raiz));
const unidades = new Set(ejercicios.map((e) => e.split('/').slice(0, 2).join('/')));
for (const unidad of unidades) {
  if (csvDeLaUnidad(unidad, raiz).size > 0 && !conDatos.has(unidad)) {
    fallos += 1;
    console.error(`  ✗ ${unidad}: tiene CSV pero no _datos/generar.R con su semilla.`);
  }
}
for (const unidad of conDatos) {
  const { errores, comprobados } = verificarDatosR(unidad, rscript, raiz);
  if (errores.length === 0) {
    console.log(`  ✓ ${unidad}/_datos: ${String(comprobados)} CSV iguales a los generados`);
  } else {
    fallos += 1;
    console.error(`  ✗ ${unidad}/_datos`);
    for (const error of errores) console.error(`    ${error.replaceAll('\n', '\n    ')}`);
  }
}

const casos = [...casosDistribuciones(3800), ...casosMuestrales(3600)];
const muestras = muestrasDescriptivas(400);
const { comparados, discrepancias } = pruebaDiferencial(rscript, casos, muestras);
if (discrepancias.length === 0) {
  console.log(`  ✓ motor = R en ${String(comparados)} comparaciones`);
} else {
  fallos += 1;
  console.error(
    `  ✗ el motor difiere de R en ${String(discrepancias.length)} de ${String(comparados)}:`,
  );
  for (const d of discrepancias.slice(0, 20)) console.error(`    ${d}`);
}

const calculadora = pruebaCalculadora(rscript, muestrasCalculadora(60));
if (calculadora.discrepancias.length === 0) {
  console.log(
    `  ✓ calculadora = código R equivalente en ${String(calculadora.comparados)} comparaciones`,
  );
} else {
  fallos += 1;
  console.error(
    `  ✗ la calculadora difiere de su código R en ${String(calculadora.discrepancias.length)} casos:`,
  );
  for (const d of calculadora.discrepancias.slice(0, 20)) console.error(`    ${d}`);
}

const explorador = pruebaExplorador(rscript, consultasExplorador(60));
if (explorador.discrepancias.length === 0) {
  console.log(
    `  ✓ explorador = código R equivalente en ${String(explorador.comparados)} comparaciones`,
  );
} else {
  fallos += 1;
  console.error(
    `  ✗ el explorador difiere de su código R en ${String(explorador.discrepancias.length)} casos:`,
  );
  for (const d of explorador.discrepancias.slice(0, 20)) console.error(`    ${d}`);
}

if (fallos > 0) {
  console.error(`check-r: ${String(fallos)} fallos.`);
  process.exit(1);
}
console.log(
  `check-r: ${String(ejercicios.length)} ejercicios de R dan su salida sin warnings y el motor coincide con R.`,
);

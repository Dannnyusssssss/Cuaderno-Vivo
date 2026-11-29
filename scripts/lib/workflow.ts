// Revisión estática del workflow de CI (.github/workflows/verify.yml).
// El archivo es pequeño y de formato fijo, así que se lee por líneas, sin un
// analizador de YAML: cada línea debe ser `clave: valor` (o `- clave: valor`),
// con la ruta completa de la clave en una lista blanca. Cualquier construcción
// de YAML que una lectura por líneas no entendería (valores en varias líneas,
// flujo {…} o […], anclas, alias, bloques | y >) se rechaza. Devuelve la lista
// de problemas (vacía si cumple).

/** Únicas acciones admitidas, y en este orden al inicio del job. */
export const ACCIONES_PERMITIDAS = ['actions/checkout', 'actions/setup-node'] as const;

/** Órdenes del job, en este orden exacto. */
export const PASOS_ESPERADOS = [
  'npm ci',
  'npm audit --audit-level=high',
  'npm run lint',
  'npm run check',
  'npm run test',
  'npm run check:cpp',
  'npm run build:publish',
  'npm run check:secrets',
] as const;

const PASO = 'jobs.verify.steps[]';

/**
 * Rutas de clave admitidas. Fuera de esta lista no entra nada: ni `shell`,
 * `defaults`, `if`, `continue-on-error`, `container`, `services`, otros jobs
 * o jobs reutilizables, otros disparadores, `repository` o `ref` en checkout,
 * ni variables de entorno como NODE_OPTIONS.
 */
const RUTAS_PERMITIDAS = new Set([
  'name',
  'on',
  'on.push',
  'on.pull_request',
  'permissions',
  'permissions.contents',
  'concurrency',
  'concurrency.group',
  'concurrency.cancel-in-progress',
  'jobs',
  'jobs.verify',
  'jobs.verify.runs-on',
  'jobs.verify.timeout-minutes',
  'jobs.verify.env',
  'jobs.verify.env.ASTRO_TELEMETRY_DISABLED',
  'jobs.verify.steps',
  `${PASO}.name`,
  `${PASO}.uses`,
  `${PASO}.run`,
  `${PASO}.with`,
  `${PASO}.with.persist-credentials`,
  `${PASO}.with.node-version`,
  `${PASO}.with.package-manager-cache`,
  `${PASO}.env`,
  `${PASO}.env.CXX`,
  `${PASO}.env.CHECK_CPP_SANITIZERS`,
]);

/** Claves de `with` y `env` que admite cada tipo de paso. */
const WITH_DE: Record<string, readonly string[]> = {
  'actions/checkout': ['persist-credentials'],
  'actions/setup-node': ['node-version', 'package-manager-cache'],
};
const ENV_DE: Record<string, readonly string[]> = {
  'npm run check:cpp': ['CXX', 'CHECK_CPP_SANITIZERS'],
};

/** Expresiones `${{ }}` admitidas: ninguna toma texto del evento (inyección en `run`). */
const EXPRESIONES_PERMITIDAS = new Set(['github.ref']);

/** `uses: dueño/accion@<hash de 40> # vX.Y.Z` */
const USES_FIJADO = /^([\w.-]+\/[\w.-]+)@([0-9a-f]{40}) # v\d+\.\d+\.\d+$/;

/** `clave:` o `- clave:`, seguida de un espacio y su valor, o de nada (abre un bloque). */
const LINEA_CLAVE = /^(\s*)(- )?([\w-]+):(?: (.*))?$/;

export interface Entrada {
  /** Ruta completa, con `[]` por cada elemento de lista: `jobs.verify.steps[].run`. */
  ruta: string;
  /** Valor sin comentario ni comillas (vacío si la clave abre un bloque). */
  valor: string;
  /** Valor tal como está escrito, con su comentario. */
  crudo: string;
  linea: number;
  /** Índice del paso al que pertenece, si está dentro de `steps`. */
  paso: number | undefined;
}

export interface Paso {
  uses: string | undefined;
  run: string | undefined;
  with: Map<string, string>;
  env: Map<string, string>;
}

/** Quita el comentario de una línea (` # …` o una línea que empieza con `#`). */
function sinComentario(linea: string): string {
  if (linea.trimStart().startsWith('#')) return '';
  const i = linea.search(/\s#/);
  return (i < 0 ? linea : linea.slice(0, i)).trimEnd();
}

function sinComillas(v: string): string {
  return /^(['"]).*\1$/.test(v) ? v.slice(1, -1) : v;
}

/** Lee el workflow como una lista de claves con su ruta. */
export function leerWorkflow(texto: string): { entradas: Entrada[]; problemas: string[] } {
  const entradas: Entrada[] = [];
  const problemas: string[] = [];
  const pila: { sangria: number; nombre: string }[] = [];
  let anterior: { sangria: number; abreBloque: boolean } | undefined;
  let pasos = -1;

  texto.split(/\r?\n/).forEach((original, i) => {
    const n = String(i + 1);
    // Solo ASCII imprimible y letras latinas (tildes, ñ, «»), también en los
    // comentarios. Fuera quedan tabulaciones, \r suelto, U+0085, U+2028/2029,
    // BOM y controles bidireccionales: el lector de GitHub puede tomar algunos
    // como salto de línea y ver claves que esta lectura no ve.
    if (!/^[\x20-\x7E¡-ÿ]*$/.test(original)) {
      problemas.push(`línea ${n}: carácter no permitido (tabulación, control o separador)`);
      return;
    }
    const linea = sinComentario(original);
    if (linea.trim() === '') return;
    const m = LINEA_CLAVE.exec(linea);
    if (!m?.[3]) {
      problemas.push(`línea ${n}: no es una clave «nombre: valor»`);
      return;
    }
    const sangria = m[1]?.length ?? 0;
    const esElemento = m[2] !== undefined;
    const sangriaClave = esElemento ? sangria + 2 : sangria;
    const valorLinea = (m[4] ?? '').trim();

    // Una línea más adentro que una clave con valor continúa ese valor en YAML.
    if (anterior && sangriaClave > anterior.sangria && !anterior.abreBloque) {
      problemas.push(`línea ${n}: valor en varias líneas`);
    }
    if (/^[{[&*!|>]/.test(valorLinea)) {
      problemas.push(`línea ${n}: valor con sintaxis YAML no permitida`);
    }
    // Sin escapes (\x24 sería «$» para GitHub y escondería una expresión) y con
    // las comillas cerradas en la misma línea.
    if (valorLinea.includes('\\')) problemas.push(`línea ${n}: «\\» en un valor no permitido`);
    if (/^['"]/.test(valorLinea) && !/^(?:'[^']*'|"[^"]*")$/.test(valorLinea)) {
      problemas.push(`línea ${n}: comillas sin cerrar en la misma línea`);
    }

    while (
      pila.length > 0 &&
      (pila.at(-1)?.sangria ?? 0) >= (esElemento ? sangria : sangriaClave)
    ) {
      pila.pop();
    }
    if (esElemento) pila.push({ sangria, nombre: '[]' });
    const padre = pila.map((p) => p.nombre).join('.');
    const ruta = (padre ? `${padre}.` : '') + m[3];
    const rutaNormal = ruta.replace(/\.\[\]/g, '[]');
    pila.push({ sangria: sangriaClave, nombre: m[3] });
    if (esElemento && padre === 'jobs.verify.steps.[]') pasos++;

    const crudoLinea = (LINEA_CLAVE.exec(original.trimEnd())?.[4] ?? '').trim();
    // Un « #» entre comillas no es comentario en YAML, pero aquí cortaría el valor
    // (y podría esconder una expresión). Solo se admite el `# vX.Y.Z` de `uses`.
    const comentarioUses = m[3] === 'uses' && /^[^#]* # v\d+\.\d+\.\d+$/.test(crudoLinea);
    if (crudoLinea.includes('#') && !comentarioUses) {
      problemas.push(`línea ${n}: «#» en un valor o comentario en línea no permitido`);
    }
    entradas.push({
      ruta: rutaNormal,
      valor: sinComillas(valorLinea),
      crudo: crudoLinea,
      linea: i + 1,
      paso: rutaNormal.startsWith(`${PASO}.`) ? pasos : undefined,
    });
    anterior = { sangria: sangriaClave, abreBloque: valorLinea === '' };
  });

  // Claves repetidas en el mismo nivel (YAML se quedaría con una de ellas).
  const vistas = new Set<string>();
  for (const e of entradas) {
    const id = `${String(e.paso ?? '')}|${e.ruta}`;
    if (vistas.has(id)) problemas.push(`línea ${String(e.linea)}: clave repetida: ${e.ruta}`);
    vistas.add(id);
  }
  return { entradas, problemas };
}

/** Pasos del job, con sus claves directas. */
export function pasos(entradas: Entrada[]): Paso[] {
  const lista: Paso[] = [];
  for (const e of entradas) {
    if (e.paso === undefined) continue;
    const paso = (lista[e.paso] ??= {
      uses: undefined,
      run: undefined,
      with: new Map(),
      env: new Map(),
    });
    const clave = e.ruta.slice(PASO.length + 1);
    if (clave === 'uses') paso.uses = e.crudo;
    else if (clave === 'run') paso.run = e.valor;
    else if (clave.startsWith('with.')) paso.with.set(clave.slice(5), e.valor);
    else if (clave.startsWith('env.')) paso.env.set(clave.slice(4), e.valor);
  }
  return lista;
}

export function revisarWorkflow(texto: string, versionNode: string): string[] {
  const { entradas, problemas } = leerWorkflow(texto);
  const valorDe = (ruta: string) => entradas.find((e) => e.ruta === ruta)?.valor;

  for (const e of entradas) {
    if (!RUTAS_PERMITIDAS.has(e.ruta)) {
      problemas.push(`línea ${String(e.linea)}: clave no permitida: ${e.ruta}`);
    }
    for (const m of e.crudo.matchAll(/\$\{\{\s*(.*?)\s*\}\}/g)) {
      if (!EXPRESIONES_PERMITIDAS.has(m[1] ?? '')) {
        problemas.push(`línea ${String(e.linea)}: expresión no permitida: \${{ ${m[1] ?? ''} }}`);
      }
    }
  }

  // Disparadores: push y pull request (otros no están en la lista blanca).
  for (const evento of ['push', 'pull_request']) {
    if (valorDe(`on.${evento}`) !== '') problemas.push(`falta el disparador ${evento}`);
  }
  if (valorDe('permissions.contents') !== 'read') {
    problemas.push('permissions de la raíz debe ser exactamente «contents: read»');
  }
  if (valorDe('jobs.verify.runs-on') !== 'ubuntu-24.04') {
    problemas.push('runs-on debe ser ubuntu-24.04');
  }
  if (valorDe('jobs.verify.env.ASTRO_TELEMETRY_DISABLED') !== '1') {
    problemas.push('falta ASTRO_TELEMETRY_DISABLED=1');
  }

  // Pasos: primero las acciones fijadas, después las órdenes en su orden exacto.
  const lista = pasos(entradas);
  const acciones: string[] = [];
  const ordenes: string[] = [];
  lista.forEach((paso, i) => {
    let tipo: string | undefined;
    if (paso.uses !== undefined && paso.run === undefined) {
      const accion = USES_FIJADO.exec(paso.uses)?.[1];
      if (!accion) {
        problemas.push(`acción sin fijar por hash con su versión: ${paso.uses}`);
      } else if (!(ACCIONES_PERMITIDAS as readonly string[]).includes(accion)) {
        problemas.push(`acción no permitida: ${accion}`);
      } else {
        if (i !== acciones.length) problemas.push(`${accion} debe ir antes de las órdenes`);
        acciones.push(accion);
        tipo = accion;
      }
    } else if (paso.run !== undefined && paso.uses === undefined && paso.run !== '') {
      ordenes.push(paso.run);
      tipo = paso.run;
    } else {
      problemas.push(`paso ${String(i + 1)}: debe tener una acción fijada o una orden, no ambas`);
    }
    const withPermitido = WITH_DE[tipo ?? ''] ?? [];
    const envPermitido = ENV_DE[tipo ?? ''] ?? [];
    for (const clave of paso.with.keys()) {
      if (!withPermitido.includes(clave))
        problemas.push(`paso ${String(i + 1)}: with.${clave} no va aquí`);
    }
    for (const clave of paso.env.keys()) {
      if (!envPermitido.includes(clave))
        problemas.push(`paso ${String(i + 1)}: env.${clave} no va aquí`);
    }
  });

  if (acciones.join() !== ACCIONES_PERMITIDAS.join()) {
    problemas.push(`las acciones deben ser ${ACCIONES_PERMITIDAS.join(' y ')}, en ese orden`);
  }
  if (ordenes.join('\n') !== PASOS_ESPERADOS.join('\n')) {
    problemas.push(`orden de pasos distinto del esperado: ${ordenes.join(' → ')}`);
  }

  const conUses = (accion: string) => lista.find((p) => p.uses?.startsWith(`${accion}@`));
  if (conUses('actions/checkout')?.with.get('persist-credentials') !== 'false') {
    problemas.push('checkout debe usar persist-credentials: false');
  }
  const node = conUses('actions/setup-node');
  if (node?.with.get('node-version') !== versionNode) {
    problemas.push(`node-version debe ser ${versionNode}`);
  }
  if (node?.with.get('package-manager-cache') !== 'false') {
    problemas.push('setup-node sin caché de dependencias (package-manager-cache: false)');
  }
  const cpp = lista.find((p) => p.run === 'npm run check:cpp');
  if (cpp?.env.get('CXX') !== 'g++' || cpp.env.get('CHECK_CPP_SANITIZERS') !== '1') {
    problemas.push('check:cpp debe correr con CXX=g++ y CHECK_CPP_SANITIZERS=1');
  }

  return problemas;
}

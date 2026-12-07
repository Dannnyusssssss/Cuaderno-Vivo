// Motor de la pila de expresiones (DOMAIN.md §3, 1.4.3; DESIGN.md §5, «Pila de
// expresiones»): convierte una infija a postfija o a prefija, evalúa una
// postfija y comprueba paréntesis balanceados, paso a paso, con la pila y la
// salida de cada símbolo.
//
// Seguridad (SECURITY.md §20.2): la entrada es texto libre corto. Primero pasa
// por el borde de src/lib/validation.ts (tipo, tope de 60 antes de recorrer,
// lista blanca por modo); después, un tokenizador propio carácter por carácter
// (sin regex sobre la entrada) con topes de símbolos, profundidad, valor y
// pasos. Nunca se evalúa texto como código: las cuentas las hace un `switch`.
//
// Lógica pura: sin DOM, sin azar, sin reloj.

import { error, ok, validarExpresion, type Resultado } from '../lib/validation.ts';

export type Operador = '+' | '-' | '*' | '/' | '^';
type Abre = '(' | '[' | '{';
type Cierra = ')' | ']' | '}';

export type Token =
  | {
      readonly tipo: 'numero';
      readonly valor: number;
      readonly texto: string;
      readonly posicion: number;
    }
  | { readonly tipo: 'letra'; readonly texto: string; readonly posicion: number }
  | { readonly tipo: 'operador'; readonly texto: Operador; readonly posicion: number }
  | { readonly tipo: 'abre'; readonly texto: Abre; readonly posicion: number }
  | { readonly tipo: 'cierra'; readonly texto: Cierra; readonly posicion: number };

export const TOPES_EXPRESION = {
  /** Símbolos (operandos, operadores y paréntesis) de una expresión. */
  simbolos: 30,
  /** Paréntesis abiertos a la vez. */
  profundidad: 10,
  /** Valor absoluto de un resultado intermedio al evaluar. */
  valor: 999_999,
  /** Mayor número que se escribe. */
  numero: 999,
  /** Exponente de ^ (de 0 a 9). */
  exponente: 9,
  /** Filas de una tabla (una por símbolo más la del final). */
  pasos: 200,
} as const;

/** Qué hace el bloque con la expresión. */
export type Tarea = 'postfija' | 'prefija' | 'evaluar' | 'parentesis';
export const TAREAS: readonly Tarea[] = ['postfija', 'prefija', 'evaluar', 'parentesis'];

/** Las tres pestañas del bloque (convertir tiene dos tareas: postfija y prefija). */
export type Pestana = 'convertir' | 'evaluar' | 'parentesis';
export const PESTANAS: readonly Pestana[] = ['convertir', 'evaluar', 'parentesis'];
export const NOMBRE_PESTANA: Readonly<Record<Pestana, string>> = {
  convertir: 'Convertir',
  evaluar: 'Evaluar postfija',
  parentesis: 'Paréntesis',
};

/** El modo de validación de cada tarea (qué caracteres admite). */
export const MODO_DE_TAREA = {
  postfija: 'infija',
  prefija: 'infija',
  evaluar: 'postfija',
  parentesis: 'parentesis',
} as const satisfies Record<Tarea, 'infija' | 'postfija' | 'parentesis'>;

/** Título de la última columna de la tabla. */
export const COLUMNA: Readonly<Record<Tarea, string>> = {
  postfija: 'Salida',
  prefija: 'Salida',
  evaluar: 'Operación',
  parentesis: 'Qué pasa',
};

/** Ejemplos de cada pestaña (el primero es el que se muestra al empezar). */
export const EJEMPLOS: Readonly<
  Record<Pestana, readonly { readonly nombre: string; readonly expresion: string }[]>
> = {
  convertir: [
    { nombre: 'Ejemplo de clase', expresion: 'a + b * (c - d)' },
    { nombre: 'Sin paréntesis', expresion: 'a + b * c - d' },
    { nombre: 'Con ^', expresion: 'a ^ b ^ c * d' },
  ],
  evaluar: [
    { nombre: 'Ejemplo de clase', expresion: '6 2 3 + * 4 -' },
    { nombre: 'Con ^', expresion: '2 3 2 ^ ^' },
    { nombre: 'División entre cero', expresion: '8 4 4 - /' },
  ],
  parentesis: [
    { nombre: 'Balanceados', expresion: '{ a * [ b + (c - d) ] }' },
    { nombre: 'Cruzados', expresion: '( [ ) ]' },
    { nombre: 'Sin cerrar', expresion: '( ( a + b )' },
  ],
};

/** Una fila de la tabla: el símbolo, la pila después (del fondo a la cima) y la última columna. */
export interface FilaExpresion {
  /** «a», «)→(» (prefija: se lee al revés con los paréntesis cambiados) o «fin». */
  readonly simbolo: string;
  readonly pila: readonly string[];
  /** Salida, operación o qué pasa. */
  readonly columna: string;
  /** El mensaje del paso (en lenguaje claro). */
  readonly mensaje: string;
  /** La fila donde se detiene con un error (la última). */
  readonly error?: true;
}

export interface Recorrido {
  readonly tarea: Tarea;
  readonly filas: readonly FilaExpresion[];
  /** «Postfija: a b c d - * +», «Resultado: 26» o el error escrito («✗ …»). */
  readonly resultado: { readonly ok: boolean; readonly texto: string };
}

// ---------------------------------------------------------------------------
// Tokenizador (carácter por carácter, sin regex)

const PAREJA: Readonly<Record<Cierra, Abre>> = { ')': '(', ']': '[', '}': '{' };
const CIERRE: Readonly<Record<Abre, Cierra>> = { '(': ')', '[': ']', '{': '}' };

function clasificar(
  c: string,
): 'digito' | 'letra' | 'operador' | 'abre' | 'cierra' | 'espacio' | 'otro' {
  switch (c) {
    case ' ':
      return 'espacio';
    case '+':
    case '-':
    case '*':
    case '/':
    case '^':
      return 'operador';
    case '(':
    case '[':
    case '{':
      return 'abre';
    case ')':
    case ']':
    case '}':
      return 'cierra';
    default: {
      const n = c.charCodeAt(0);
      if (c.length !== 1) return 'otro';
      if (n >= 0x30 && n <= 0x39) return 'digito';
      if ((n >= 0x41 && n <= 0x5a) || (n >= 0x61 && n <= 0x7a)) return 'letra';
      return 'otro';
    }
  }
}

/**
 * Parte un texto ya validado en símbolos. Un número son sus cifras seguidas (de
 * 0 a 999); una letra es un operando de una sola letra. Defensivo: si llega algo
 * fuera de la lista blanca, devuelve un error (nunca lo interpreta).
 */
export function tokenizar(texto: string): Resultado<Token[]> {
  const tokens: Token[] = [];
  let i = 0;
  while (i < texto.length) {
    const c = texto.charAt(i);
    const posicion = i + 1;
    const clase = clasificar(c);
    if (clase === 'espacio') {
      i += 1;
      continue;
    }
    if (tokens.length >= TOPES_EXPRESION.simbolos) {
      return error(
        `Tiene demasiados símbolos: como máximo ${String(TOPES_EXPRESION.simbolos)} (operandos, operadores y paréntesis).`,
      );
    }
    switch (clase) {
      case 'digito': {
        let fin = i;
        while (fin < texto.length && clasificar(texto.charAt(fin)) === 'digito' && fin - i < 4) {
          fin += 1;
        }
        const cifras = texto.slice(i, fin);
        if (cifras.length > 3) {
          return error(
            `El número que empieza en la posición ${String(posicion)} tiene más de 3 cifras: usa números de 0 a ${String(TOPES_EXPRESION.numero)}.`,
          );
        }
        let valor = 0;
        for (const d of cifras) valor = valor * 10 + (d.charCodeAt(0) - 0x30);
        tokens.push({ tipo: 'numero', valor, texto: String(valor), posicion });
        i = fin;
        break;
      }
      case 'letra':
        tokens.push({ tipo: 'letra', texto: c, posicion });
        i += 1;
        break;
      case 'operador':
        tokens.push({ tipo: 'operador', texto: c as Operador, posicion });
        i += 1;
        break;
      case 'abre':
        tokens.push({ tipo: 'abre', texto: c as Abre, posicion });
        i += 1;
        break;
      case 'cierra':
        tokens.push({ tipo: 'cierra', texto: c as Cierra, posicion });
        i += 1;
        break;
      default:
        return error(`El carácter de la posición ${String(posicion)} no se admite.`);
    }
  }
  return ok(tokens);
}

const en = (t: Token): string => `«${t.texto}» (posición ${String(t.posicion)})`;
const esOperando = (t: Token | undefined): boolean => t?.tipo === 'numero' || t?.tipo === 'letra';

/**
 * ¿Es una infija bien escrita? Operando y operador se alternan, sin signo menos
 * delante, con los paréntesis emparejados (cada uno con el suyo) y sin pasar de
 * la profundidad. El error dice qué falta y dónde.
 */
export function comprobarInfija(tokens: readonly Token[]): Resultado<true> {
  const abiertos: Token[] = [];
  let anterior: Token | undefined;
  for (const t of tokens) {
    const esperaOperando =
      anterior === undefined || anterior.tipo === 'operador' || anterior.tipo === 'abre';
    switch (t.tipo) {
      case 'numero':
      case 'letra':
        if (!esperaOperando && anterior !== undefined)
          return error(`Falta un operador entre «${anterior.texto}» y ${en(t)}.`);
        break;
      case 'abre':
        if (!esperaOperando) return error(`Falta un operador antes de ${en(t)}.`);
        abiertos.push(t);
        if (abiertos.length > TOPES_EXPRESION.profundidad)
          return error(
            `Demasiados paréntesis abiertos a la vez: como máximo ${String(TOPES_EXPRESION.profundidad)}.`,
          );
        break;
      case 'operador':
        if (esperaOperando) {
          const donde =
            anterior?.tipo === 'operador'
              ? `va justo después de «${anterior.texto}»`
              : 'no tiene operando a su izquierda';
          return error(
            t.texto === '-'
              ? `${en(t)} ${donde}. Sin signo menos delante de un número: escribe (0 - 5).`
              : `Falta un operando antes de ${en(t)}.`,
          );
        }
        break;
      case 'cierra': {
        if (anterior?.tipo === 'abre')
          return error(`${en(anterior)} y ${en(t)} encierran nada: dentro va una expresión.`);
        if (esperaOperando) return error(`Falta un operando antes de ${en(t)}.`);
        const abierto = abiertos.pop();
        if (abierto === undefined) return error(`${en(t)} cierra y no hay nada abierto.`);
        if (abierto.texto !== PAREJA[t.texto])
          return error(`${en(t)} no cierra a ${en(abierto)}: cierra a «${PAREJA[t.texto]}».`);
        break;
      }
    }
    anterior = t;
  }
  if (anterior === undefined) return error('Escribe una expresión.');
  if (!esOperando(anterior) && anterior.tipo !== 'cierra')
    return error(`Falta un operando al final, después de ${en(anterior)}.`);
  const sinCerrar = abiertos.at(-1);
  if (sinCerrar !== undefined) return error(`Falta cerrar ${en(sinCerrar)}.`);
  return ok(true);
}

// ---------------------------------------------------------------------------
// Infija → postfija o prefija (con una pila de operadores)

const PRIORIDAD: Readonly<Record<Operador, number>> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };

const lista = (simbolos: readonly string[]): string => {
  const partes = simbolos.map((s) => `«${s}»`);
  if (partes.length <= 1) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
};

function convertir(tokens: readonly Token[], prefija: boolean): Recorrido {
  // Prefija: se lee de derecha a izquierda, con los paréntesis cambiados, y al final se invierte la salida.
  const secuencia: Token[] = prefija
    ? [...tokens].reverse().map((t): Token => {
        if (t.tipo === 'abre')
          return { tipo: 'cierra', texto: CIERRE[t.texto], posicion: t.posicion };
        if (t.tipo === 'cierra')
          return { tipo: 'abre', texto: PAREJA[t.texto], posicion: t.posicion };
        return t;
      })
    : [...tokens];
  const original = prefija ? [...tokens].reverse() : tokens;
  const pila: string[] = [];
  const salida: string[] = [];
  const filas: FilaExpresion[] = [];
  const fila = (simbolo: string, mensaje: string) => {
    filas.push({ simbolo, pila: [...pila], columna: salida.join(' '), mensaje });
  };
  const alReves = 'Se lee de derecha a izquierda: ';
  secuencia.forEach((t, k) => {
    const leido = original[k]?.texto ?? t.texto;
    const simbolo = leido === t.texto ? t.texto : `${leido}→${t.texto}`;
    const prefijo = prefija && k === 0 ? alReves : '';
    switch (t.tipo) {
      case 'numero':
      case 'letra':
        salida.push(t.texto);
        fila(simbolo, `${prefijo}«${t.texto}» es un operando: va directo a la salida.`);
        break;
      case 'abre':
        pila.push(t.texto);
        fila(
          simbolo,
          leido === t.texto
            ? `${prefijo}«${t.texto}» abre un paréntesis: se apila.`
            : `${alReves}«${leido}» hace de «${t.texto}»: se apila.`,
        );
        break;
      case 'cierra': {
        const salen: string[] = [];
        let cima = pila.pop();
        while (cima !== undefined && cima !== PAREJA[t.texto]) {
          salida.push(cima);
          salen.push(cima);
          cima = pila.pop();
        }
        const que =
          leido === t.texto ? `«${t.texto}» cierra` : `«${leido}» hace de «${t.texto}» y cierra`;
        fila(
          simbolo,
          salen.length === 0
            ? `${que}: no queda ningún operador dentro; se descarta «${PAREJA[t.texto]}».`
            : `${que}: ${salen.length === 1 ? 'sale' : 'salen'} ${lista(salen)} a la salida hasta «${PAREJA[t.texto]}», que se descarta.`,
        );
        break;
      }
      case 'operador': {
        const o = t.texto;
        const derecha = o === '^';
        // Postfija: salen los de prioridad mayor, y los de igual si o se asocia por la izquierda.
        // Prefija (leyendo al revés): al revés; las iguales se quedan salvo con ^.
        const sacaIguales = prefija ? derecha : !derecha;
        const salen: string[] = [];
        for (;;) {
          const cima = pila.at(-1);
          if (cima === undefined || !(cima in PRIORIDAD)) break;
          const p = PRIORIDAD[cima as Operador];
          if (p > PRIORIDAD[o] || (p === PRIORIDAD[o] && sacaIguales)) {
            pila.pop();
            salida.push(cima);
            salen.push(cima);
          } else break;
        }
        const cima = pila.at(-1);
        pila.push(o);
        let mensaje: string;
        if (salen.length > 0) {
          const razon = sacaIguales ? 'más o la misma prioridad' : 'más prioridad';
          mensaje = `En la cima ${salen.length === 1 ? 'está' : 'están'} ${lista(salen)}, con ${razon} que «${o}»: ${salen.length === 1 ? 'sale' : 'salen'} a la salida. Después se apila «${o}».`;
        } else if (cima === undefined) {
          mensaje = `«${o}» es un operador y la pila está vacía: se apila.`;
        } else if (!(cima in PRIORIDAD)) {
          mensaje = `«${o}» es un operador y en la cima hay «${cima}»: dentro de un paréntesis no se saca nada, así que se apila.`;
        } else if (PRIORIDAD[cima as Operador] < PRIORIDAD[o]) {
          mensaje = `«${o}» tiene más prioridad que «${cima}» de la cima: se apila encima.`;
        } else {
          mensaje = derecha
            ? `«${o}» tiene la misma prioridad que «${cima}», pero se asocia por la derecha: se apila encima.`
            : `«${o}» tiene la misma prioridad que «${cima}»; al leer al revés, las iguales se quedan: se apila encima.`;
        }
        fila(simbolo, `${prefijo}${mensaje}`);
        break;
      }
    }
  });
  const quedan = [...pila].reverse();
  while (pila.length > 0) salida.push(pila.pop() ?? '');
  const final = prefija ? [...salida].reverse().join(' ') : salida.join(' ');
  fila(
    'fin',
    (quedan.length === 0
      ? 'Fin de la expresión: la pila ya está vacía.'
      : `Fin de la expresión: sale lo que queda en la pila, de la cima al fondo: ${lista(quedan)}.`) +
      (prefija ? ` La salida se invierte: ${final}.` : ''),
  );
  return {
    tarea: prefija ? 'prefija' : 'postfija',
    filas,
    resultado: {
      ok: true,
      texto: prefija ? `Salida invertida → prefija: ${final}` : `Postfija: ${final}`,
    },
  };
}

// ---------------------------------------------------------------------------
// Evaluar una postfija (enteros, división entera como en C++)

type Cuenta =
  { readonly ok: true; readonly valor: number } | { readonly ok: false; readonly motivo: string };

/** La cuenta de un operador, como `int` en C++: la división trunca hacia cero. */
export function operar(a: number, o: Operador, b: number): Cuenta {
  let r: number;
  switch (o) {
    case '+':
      r = a + b;
      break;
    case '-':
      r = a - b;
      break;
    case '*':
      r = a * b;
      break;
    case '/':
      if (b === 0) return { ok: false, motivo: 'división entre cero' };
      r = Math.trunc(a / b);
      break;
    case '^':
      if (b < 0 || b > TOPES_EXPRESION.exponente)
        return { ok: false, motivo: `el exponente va de 0 a ${String(TOPES_EXPRESION.exponente)}` };
      r = 1;
      for (let k = 0; k < b; k += 1) {
        r *= a;
        if (Math.abs(r) > TOPES_EXPRESION.valor) break;
      }
      break;
  }
  if (Math.abs(r) > TOPES_EXPRESION.valor)
    return { ok: false, motivo: 'el resultado pasa de 999 999' };
  // + 0: -0 (de -1 / 5) se escribe 0.
  return { ok: true, valor: r + 0 };
}

function evaluar(tokens: readonly Token[]): Recorrido {
  const pila: number[] = [];
  const filas: FilaExpresion[] = [];
  const fila = (simbolo: string, columna: string, mensaje: string, conError = false) => {
    filas.push({
      simbolo,
      pila: pila.map(String),
      columna,
      mensaje,
      ...(conError ? { error: true as const } : {}),
    });
  };
  const detiene = (k: number, porque: string): Recorrido => ({
    tarea: 'evaluar',
    filas,
    resultado: {
      ok: false,
      texto: `✗ ${porque}: la evaluación se detiene en el paso ${String(k)}.`,
    },
  });
  for (const [k, t] of tokens.entries()) {
    const paso = k + 1;
    if (t.tipo === 'numero') {
      pila.push(t.valor);
      fila(t.texto, '', `${t.texto} es un número: se apila.`);
      continue;
    }
    if (t.tipo !== 'operador') {
      // La validación de la postfija ya rechaza letras y paréntesis.
      fila(
        t.texto,
        `✗ «${t.texto}» no es un número ni un operador`,
        `✗ «${t.texto}» no se puede evaluar.`,
        true,
      );
      return detiene(paso, `«${t.texto}» no se puede evaluar`);
    }
    if (pila.length < 2) {
      const hay = pila.length === 0 ? 'no hay ninguno' : 'solo hay uno';
      fila(
        t.texto,
        '✗ faltan números',
        `✗ «${t.texto}» necesita dos números y en la pila ${hay}: a la postfija le falta un número antes de este operador.`,
        true,
      );
      return detiene(paso, `«${t.texto}» necesita dos números y en la pila ${hay}`);
    }
    const b = pila.pop() ?? 0;
    const a = pila.pop() ?? 0;
    const cuenta = operar(a, t.texto, b);
    const texto = `${String(a)} ${t.texto} ${String(b)}`;
    if (!cuenta.ok) {
      pila.push(a, b);
      fila(
        t.texto,
        `✗ ${texto}: ${cuenta.motivo}`,
        `✗ «${t.texto}» saca ${String(b)} (la cima) y ${String(a)}: ${texto} no se puede hacer (${cuenta.motivo}). La evaluación se detiene.`,
        true,
      );
      return detiene(
        paso,
        cuenta.motivo === 'división entre cero'
          ? 'No se puede dividir entre cero'
          : `${texto}: ${cuenta.motivo}`,
      );
    }
    pila.push(cuenta.valor);
    const entera =
      t.texto === '/' && a % b !== 0 ? ' (división entera: se descarta la parte decimal)' : '';
    fila(
      t.texto,
      `${texto} = ${String(cuenta.valor)}`,
      `«${t.texto}» saca ${String(b)} (la cima) y después ${String(a)}, y hace ${texto} = ${String(cuenta.valor)}${entera}, que se apila.`,
    );
  }
  if (pila.length === 1) {
    const r = String(pila[0]);
    fila('fin', `resultado ${r}`, `Fin: en la pila queda un solo número, ${r}: es el resultado.`);
    return { tarea: 'evaluar', filas, resultado: { ok: true, texto: `Resultado: ${r}` } };
  }
  const n = String(pila.length);
  fila(
    'fin',
    `✗ sobran ${n} números`,
    `✗ Fin: quedan ${n} números en la pila (${pila.join(', ')}): a la postfija le falta un operador.`,
    true,
  );
  return {
    tarea: 'evaluar',
    filas,
    resultado: {
      ok: false,
      texto: `✗ Sobran números: falta un operador (quedan ${n} en la pila).`,
    },
  };
}

// ---------------------------------------------------------------------------
// Paréntesis balanceados (solo cuentan ( ) [ ] { }; lo demás se salta)

function parentesis(texto: string): Resultado<Recorrido> {
  const pila: Abre[] = [];
  const filas: FilaExpresion[] = [];
  const fila = (simbolo: string, columna: string, mensaje: string, conError = false) => {
    filas.push({
      simbolo,
      pila: [...pila],
      columna,
      mensaje,
      ...(conError ? { error: true as const } : {}),
    });
  };
  const termina = (okFinal: boolean, textoFinal: string): Resultado<Recorrido> =>
    ok({ tarea: 'parentesis', filas, resultado: { ok: okFinal, texto: textoFinal } });
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto.charAt(i);
    const clase = clasificar(c);
    if (clase === 'abre') {
      if (filas.length >= TOPES_EXPRESION.simbolos)
        return error(
          `Tiene demasiados paréntesis: como máximo ${String(TOPES_EXPRESION.simbolos)}.`,
        );
      const a = c as Abre;
      pila.push(a);
      if (pila.length > TOPES_EXPRESION.profundidad)
        return error(
          `Demasiados paréntesis abiertos a la vez: como máximo ${String(TOPES_EXPRESION.profundidad)}.`,
        );
      fila(a, 'abre: se apila', `«${a}» abre: se apila y espera su pareja «${CIERRE[a]}».`);
    } else if (clase === 'cierra') {
      if (filas.length >= TOPES_EXPRESION.simbolos)
        return error(
          `Tiene demasiados paréntesis: como máximo ${String(TOPES_EXPRESION.simbolos)}.`,
        );
      const z = c as Cierra;
      const cima = pila.at(-1);
      if (cima === undefined) {
        fila(
          z,
          `✗ «${z}» sin pareja: la pila está vacía`,
          `✗ «${z}» cierra, pero la pila está vacía: no hay nada abierto que cerrar.`,
          true,
        );
        return termina(
          false,
          `✗ No están balanceados: «${z}» (posición ${String(i + 1)}) cierra y no hay nada abierto.`,
        );
      }
      if (cima !== PAREJA[z]) {
        fila(
          z,
          `✗ cierra «${z}» pero en la cima está «${cima}»`,
          `✗ «${z}» cierra, pero en la cima está «${cima}», que se cierra con «${CIERRE[cima]}»: están cruzados.`,
          true,
        );
        return termina(false, `✗ No están balanceados: «${z}» no cierra a «${cima}».`);
      }
      pila.pop();
      fila(
        z,
        `cierra a «${cima}»: se desapila`,
        `«${z}» cierra y en la cima está «${cima}», su pareja: se desapila.`,
      );
    }
  }
  if (pila.length === 0) {
    fila(
      'fin',
      '✓ pila vacía',
      filas.length === 0
        ? 'Fin: no hay paréntesis; la pila queda vacía.'
        : 'Fin: la pila quedó vacía: cada uno se cerró con su pareja, en orden.',
    );
    return termina(true, '✓ Están balanceados: la pila termina vacía.');
  }
  const faltan = [...pila].reverse();
  fila(
    'fin',
    `✗ queda ${lista(faltan)} sin cerrar`,
    `✗ Fin: en la pila queda ${lista(faltan)}: falta cerrarlo.`,
    true,
  );
  return termina(false, `✗ No están balanceados: falta cerrar ${lista(faltan)}.`);
}

// ---------------------------------------------------------------------------
// Entrada pública

/**
 * Recorre una expresión escrita (entrada externa) para una tarea. Un error de
 * entrada (caracteres, largo, sintaxis) vuelve como Resultado de error, sin
 * pasos; un error al evaluar (división entre cero…) es la última fila.
 */
export function recorrerExpresion(entrada: unknown, tarea: Tarea): Resultado<Recorrido> {
  if (!TAREAS.includes(tarea)) throw new Error('Tarea de expresión desconocida');
  const valida = validarExpresion(entrada, MODO_DE_TAREA[tarea]);
  if (!valida.ok) return valida;
  let recorrido: Resultado<Recorrido>;
  if (tarea === 'parentesis') {
    recorrido = parentesis(valida.valor);
  } else {
    const tokens = tokenizar(valida.valor);
    if (!tokens.ok) return tokens;
    if (tarea === 'evaluar') {
      recorrido = ok(evaluar(tokens.valor));
    } else {
      const sintaxis = comprobarInfija(tokens.valor);
      if (!sintaxis.ok) return sintaxis;
      recorrido = ok(convertir(tokens.valor, tarea === 'prefija'));
    }
  }
  // Con el tope de símbolos hay como mucho 31 filas: esta guarda es defensa en profundidad.
  if (recorrido.ok && recorrido.valor.filas.length > TOPES_EXPRESION.pasos)
    return error('La expresión es demasiado larga para recorrerla.');
  return recorrido;
}

/** Recorrido de un ejemplo del repo (lanza si no es válido: es un dato del build). */
export function recorridoDeEjemplo(expresion: string, tarea: Tarea): Recorrido {
  const r = recorrerExpresion(expresion, tarea);
  if (!r.ok) throw new Error(`Ejemplo de expresión inválido («${expresion}»): ${r.error}`);
  return r.valor;
}

/** La tarea de una pestaña (convertir: postfija o prefija). */
export function tareaDe(pestana: Pestana, prefija: boolean): Tarea {
  if (pestana === 'convertir') return prefija ? 'prefija' : 'postfija';
  return pestana;
}

// ---------------------------------------------------------------------------
// Textos del bloque en cada paso (los usan el build y la isla)

/** Lo que dice el mensaje en el paso 0, antes de leer ningún símbolo. */
export const INTRO: Readonly<Record<Tarea, string>> = {
  postfija:
    'Se lee la infija de izquierda a derecha: los operandos van directo a la salida y los operadores esperan en la pila. Pulsa Siguiente.',
  prefija:
    'Para la prefija se lee de derecha a izquierda, con «(» y «)» cambiados, y al final se invierte la salida. Pulsa Siguiente.',
  evaluar:
    'Se lee la postfija de izquierda a derecha: cada número se apila y cada operador saca dos, hace la cuenta y apila el resultado. Pulsa Siguiente.',
  parentesis:
    'Cada paréntesis que abre se apila; cada uno que cierra tiene que encontrar su pareja en la cima. Pulsa Siguiente.',
};

/** Rótulo de la tabla (para el lector de pantalla). */
export const ROTULO_TABLA: Readonly<Record<Tarea, string>> = {
  postfija: 'Conversión de infija a postfija, paso a paso',
  prefija: 'Conversión de infija a prefija, paso a paso',
  evaluar: 'Evaluación de la postfija, paso a paso',
  parentesis: 'Comprobación de paréntesis, paso a paso',
};

/**
 * Texto de una celda de la tabla: una vacía lleva un espacio duro para tener su
 * línea (sin la columna Paso, en celular, una fila vacía sería más baja y la
 * tabla crecería al avanzar).
 */
export function textoDeCelda(texto: string): string {
  return texto === '' ? '\u00a0' : texto;
}

/** Cómo se ve una fila en el paso `paso` (0 = antes de leer nada). */
export function estadoDeFila(
  recorrido: Recorrido,
  indice: number,
  paso: number,
): 'hecho' | 'actual' | 'error' | 'falta' {
  if (indice >= paso) return 'falta';
  if (recorrido.filas[indice]?.error === true) return 'error';
  return indice === paso - 1 ? 'actual' : 'hecho';
}

/** «Paso 7 de 10 · símbolo «-»», «Paso 10 de 10 · fin» o «Paso 0 de 10». */
export function cuentaDePaso(recorrido: Recorrido, paso: number): string {
  const total = String(recorrido.filas.length);
  const fila = recorrido.filas[paso - 1];
  if (paso === 0 || fila === undefined) return `Paso 0 de ${total}`;
  const simbolo = fila.simbolo === 'fin' ? 'fin' : `símbolo «${fila.simbolo}»`;
  return `Paso ${String(paso)} de ${total} · ${simbolo}`;
}

/** El mensaje del paso. */
export function mensajeDePaso(recorrido: Recorrido, paso: number): string {
  return recorrido.filas[paso - 1]?.mensaje ?? INTRO[recorrido.tarea];
}

const ETIQUETA_RESULTADO: Readonly<Record<Tarea, string>> = {
  postfija: 'Postfija:',
  prefija: 'Prefija:',
  evaluar: 'Resultado:',
  parentesis: '¿Balanceados?',
};

/**
 * El resultado bajo la tabla: antes de terminar, la etiqueta y «(al terminar)»;
 * al terminar, el texto del resultado (o el error escrito).
 */
export function resultadoDePaso(
  recorrido: Recorrido,
  paso: number,
): {
  readonly estado: 'pendiente' | 'ok' | 'error';
  readonly etiqueta: string;
  readonly texto: string;
} {
  if (paso < recorrido.filas.length)
    return {
      estado: 'pendiente',
      etiqueta: ETIQUETA_RESULTADO[recorrido.tarea],
      texto: '(al terminar)',
    };
  return {
    estado: recorrido.resultado.ok ? 'ok' : 'error',
    etiqueta: '',
    texto: recorrido.resultado.texto,
  };
}

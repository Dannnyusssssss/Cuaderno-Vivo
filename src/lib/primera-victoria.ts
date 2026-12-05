// «Primera victoria» (Hito 3.2 C): la validación del build, separada del
// componente para poder probar cada rama de error. Recibe el texto del archivo
// y los pasos ya generados; devuelve las líneas del tramo resaltadas y sin la
// sangría común, emparejadas con su paso del motor y su texto. Cualquier
// incoherencia lanza (detiene el build) con el id en el mensaje.

import { lineasResaltadas, type Fragmento } from './lineas-cpp.ts';

export interface FilaVictoria<P, T> {
  readonly numero: number;
  readonly fragmentos: readonly Fragmento[];
  readonly paso: P;
  readonly texto: T;
}

export interface EntradaVictoria<P, T> {
  readonly id: string;
  readonly ejercicio: string;
  /** ¿El ejercicio es un «ejemplo» (solo main.cpp y un caso)? */
  readonly esEjemplo: boolean;
  /** Texto del archivo (ya leído de cpp/). */
  readonly texto: string;
  readonly desde: number;
  readonly hasta: number;
  /** Un paso del motor y un texto por línea mostrada. */
  readonly pasos: readonly P[];
  readonly textos: readonly T[];
}

export function filasDeVictoria<P, T>(e: EntradaVictoria<P, T>): FilaVictoria<P, T>[] {
  const falla = (motivo: string): never => {
    throw new Error(`PrimeraVictoria «${e.id}»: ${motivo}`);
  };
  if (!e.esEjemplo) falla(`${e.ejercicio} no es un ejercicio «ejemplo».`);
  const todas = lineasResaltadas(e.texto.replace(/\r\n?/g, '\n').replace(/\n$/, ''));
  if (
    !Number.isInteger(e.desde) ||
    !Number.isInteger(e.hasta) ||
    e.desde < 1 ||
    e.hasta > todas.length ||
    e.desde > e.hasta
  ) {
    falla('tramo de código fuera del archivo.');
  }
  const tramo = todas.slice(e.desde - 1, e.hasta);
  // Un paso del motor y un texto por línea mostrada; si sobra o falta alguno, se detiene el build.
  if (e.pasos.length !== tramo.length || e.textos.length !== tramo.length) {
    falla(
      `${String(tramo.length)} líneas, ${String(e.pasos.length)} pasos del motor y ${String(e.textos.length)} textos; hace falta uno de cada por línea.`,
    );
  }
  const textoDe = (l: readonly Fragmento[]) => l.map((f) => f.texto).join('');
  if (tramo.some((l) => textoDe(l).trim() === '')) {
    falla('el tramo tiene una línea en blanco (cada línea es un paso).');
  }
  // El tramo va dentro de main: se le quita la sangría común (cada línea se ve suelta).
  const comun = Math.min(...tramo.map((l) => /^ */.exec(textoDe(l))?.[0].length ?? 0));
  return tramo.map((l, i) => {
    let quitar = comun;
    const fragmentos = l
      .map((f) => {
        const corte = Math.min(quitar, f.texto.length - f.texto.trimStart().length);
        quitar -= corte;
        return { ...f, texto: f.texto.slice(corte) };
      })
      .filter((f) => f.texto !== '');
    const paso = e.pasos[i];
    const texto = e.textos[i];
    // Las longitudes ya se comprobaron: esto solo estrecha el tipo.
    if (paso === undefined || texto === undefined) return falla(`falta el paso ${String(i + 1)}.`);
    return { numero: i + 1, fragmentos, paso, texto };
  });
}

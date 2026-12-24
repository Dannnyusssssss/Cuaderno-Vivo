// Isla del explorador de distribuciones
// (src/components/estadistica/ExploradorDistribuciones.astro): monta sobre el HTML
// del build, que ya muestra el ejemplo. Lee cada campo por el borde de validación,
// recalcula con la misma lógica pura que usó el build y pinta con textContent y
// createElementNS. Cambiar de distribución o de evento recalcula en el acto; los
// números, con «Calcular» o Enter. No guarda nada.

import { CATALOGO, ErrorDeCampo, esDistribucion } from '../../lib/estadistica/distribuciones.ts';
import {
  USA,
  calcular,
  codigoExplorador,
  descripcionExplorador,
  esEvento,
  escribirNumero,
  leerNumero,
  planExplorador,
  textosExplorador,
} from '../../lib/estadistica/explorador.ts';
import { pintarCodigo, pintarGrafico } from './comun.ts';

const ANTERIORES = 'Los resultados de abajo son los del cálculo anterior.';

export function montarExplorador(raiz: HTMLElement): void {
  const distribucion = raiz.querySelector<HTMLSelectElement>('[data-distribucion]');
  const evento = raiz.querySelector<HTMLSelectElement>('[data-evento]');
  const campoA = raiz.querySelector<HTMLInputElement>('[data-valor-a]');
  const campoB = raiz.querySelector<HTMLInputElement>('[data-valor-b]');
  const boton = raiz.querySelector<HTMLButtonElement>('[data-calcular]');
  const error = raiz.querySelector<HTMLElement>('[data-error]');
  if (
    distribucion === null ||
    evento === null ||
    campoA === null ||
    campoB === null ||
    boton === null ||
    error === null
  ) {
    return;
  }
  const grupos = [...raiz.querySelectorAll<HTMLElement>('[data-parametros]')];

  const mostrarCampos = (): void => {
    for (const grupo of grupos) {
      grupo.hidden = grupo.dataset['parametros'] !== distribucion.value;
    }
    const usa = esEvento(evento.value) ? USA[evento.value] : USA.entre;
    for (const extremo of raiz.querySelectorAll<HTMLElement>('[data-extremo]')) {
      extremo.hidden = extremo.dataset['extremo'] === 'a' ? !usa.a : !usa.b;
    }
  };

  const recalcular = (): void => {
    const nombre = distribucion.value;
    const cual = evento.value;
    if (!esDistribucion(nombre) || !esEvento(cual)) return;
    const grupo = grupos.find((g) => g.dataset['parametros'] === nombre);
    const campos = [...(grupo?.querySelectorAll<HTMLInputElement>('[data-parametro]') ?? [])];
    const usa = USA[cual];
    const leidos = [...campos, ...(usa.a ? [campoA] : []), ...(usa.b ? [campoB] : [])];
    let malo = false;
    for (const campo of leidos) {
      const invalido = leerNumero(campo.value) === null;
      malo ||= invalido;
      if (invalido) campo.setAttribute('aria-invalid', 'true');
      else campo.removeAttribute('aria-invalid');
    }
    if (malo) {
      error.textContent = `Escribe un número en cada campo, con coma o punto decimal y hasta 9 cifras a cada lado. ${ANTERIORES}`;
      return;
    }
    try {
      const resultado = calcular({
        distribucion: nombre,
        parametros: campos.map((c) => leerNumero(c.value) ?? Number.NaN),
        evento: cual,
        a: leerNumero(campoA.value) ?? 0,
        b: leerNumero(campoB.value) ?? 0,
      });
      const textos = textosExplorador(resultado);
      for (const celda of raiz.querySelectorAll<HTMLElement>('[data-valor]')) {
        celda.textContent = textos[celda.dataset['valor'] ?? ''] ?? '';
      }
      pintarGrafico(
        raiz.querySelector('[data-grafico]'),
        planExplorador(resultado),
        descripcionExplorador(resultado),
      );
      pintarCodigo(raiz.querySelector('[data-codigo]'), codigoExplorador(resultado));
      error.textContent = '';
    } catch (e: unknown) {
      if (!(e instanceof RangeError)) throw e;
      if (e instanceof ErrorDeCampo) {
        const { campo } = e;
        const malo =
          campo === 'a' && usa.a
            ? campoA
            : campo === 'b' && usa.b
              ? campoB
              : campos.find((c) => c.dataset['parametro'] === campo);
        malo?.setAttribute('aria-invalid', 'true');
      }
      error.textContent = `${e.message} ${ANTERIORES}`;
    }
  };

  distribucion.addEventListener('change', () => {
    if (!esDistribucion(distribucion.value)) return;
    const { a, b } = CATALOGO[distribucion.value];
    campoA.value = escribirNumero(a);
    campoB.value = escribirNumero(b);
    mostrarCampos();
    recalcular();
  });
  evento.addEventListener('change', () => {
    mostrarCampos();
    recalcular();
  });
  boton.addEventListener('click', recalcular);
  for (const campo of raiz.querySelectorAll<HTMLInputElement>('input')) {
    campo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        recalcular();
      }
    });
  }
  boton.setAttribute('aria-disabled', 'false');
  // El navegador puede restaurar una elección anterior al volver a la página.
  mostrarCampos();
  recalcular();
}

// Isla de la calculadora descriptiva (src/components/estadistica/CalculadoraDescriptiva.astro):
// monta sobre el HTML del build, que ya muestra el ejemplo. Al pulsar «Calcular»
// (o Ctrl+Enter en el campo) lee los datos por el borde de validación, recalcula
// con la misma lógica pura que usó el build y pinta: medidas con textContent,
// gráficos con createElementNS desde el plan de nodos (lista blanca) y el código
// R coloreado con spans. Nada de HTML armado con datos. No guarda nada.

import {
  codigoR,
  descripcionGraficos,
  planGraficos,
  resumirMuestra,
  textosDelResumen,
} from '../../lib/estadistica/calculadora.ts';
import { leerDatos } from '../../lib/estadistica/entrada-datos.ts';
import { pintarCodigo, pintarGrafico } from './comun.ts';

export function montarCalculadora(raiz: HTMLElement): void {
  const entrada = raiz.querySelector<HTMLTextAreaElement>('[data-entrada]');
  const boton = raiz.querySelector<HTMLButtonElement>('[data-calcular]');
  const error = raiz.querySelector<HTMLElement>('[data-error]');
  const resultados = raiz.querySelector<HTMLElement>('[data-resultados]');
  if (entrada === null || boton === null || error === null || resultados === null) return;

  const calcular = (): void => {
    const leido = leerDatos(entrada.value);
    if (!leido.ok) {
      error.textContent = `${leido.error} Los resultados de abajo son los del cálculo anterior.`;
      entrada.setAttribute('aria-invalid', 'true');
      // Los resultados anteriores ya no corresponden a lo escrito.
      resultados.setAttribute('data-desactualizado', '');
      return;
    }
    error.textContent = '';
    entrada.removeAttribute('aria-invalid');
    resultados.removeAttribute('data-desactualizado');
    const resumen = resumirMuestra(leido.valores);
    const textos = textosDelResumen(resumen);
    for (const celda of raiz.querySelectorAll<HTMLElement>('[data-valor]')) {
      const clave = celda.dataset['valor'] ?? '';
      celda.textContent = textos[clave] ?? '';
    }
    const plan = planGraficos(leido.valores, resumen);
    const descripcion = descripcionGraficos(resumen);
    pintarGrafico(raiz.querySelector('[data-grafico="puntos"]'), plan.puntos, descripcion.puntos);
    pintarGrafico(raiz.querySelector('[data-grafico="caja"]'), plan.caja, descripcion.caja);
    pintarCodigo(raiz.querySelector('[data-codigo]'), codigoR(leido.valores));
  };

  boton.addEventListener('click', calcular);
  entrada.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) {
      evento.preventDefault();
      calcular();
    }
  });
  boton.setAttribute('aria-disabled', 'false');
}

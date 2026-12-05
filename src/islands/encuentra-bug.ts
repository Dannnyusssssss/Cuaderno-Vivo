// Isla de «Encuentra el bug» (Hito 3.3 C): las líneas se eligen como en Estudio,
// con una sola parada de Tab (↑ ↓ Inicio Fin para recorrerlas, Intro o clic
// para elegir). Si no es la culpable, se marca ✗ y se explica qué hace de
// verdad; si lo es, ✓, la causa y la corrección. El HTML ya trae la cara viva
// con las líneas inactivas (src/components/EncuentraBug.astro); montar solo las
// activa. Solo textContent y atributos. Si falta una pieza, lanza: cargarIsla
// deja la versión estática.

import { tramoTrasTecla } from '../lib/estudio-teclado.ts';

const NUMERO = /^\d{1,4}$/;

export function montarEncuentraBug(raiz: HTMLElement): void {
  // Una sola vez: un segundo montaje duplicaría los oyentes.
  if (raiz.hasAttribute('data-montado')) return;
  const lista = raiz.querySelector<HTMLElement>('[data-bug-lista]');
  const veredicto = raiz.querySelector<HTMLElement>('[data-veredicto]');
  const arreglo = raiz.querySelector<HTMLElement>('[data-arreglo]');
  const reiniciar = raiz.querySelector<HTMLButtonElement>('[data-accion="reiniciar"]');
  const culpable = raiz.dataset['culpable'] ?? '';
  if (lista === null || veredicto === null || arreglo === null || reiniciar === null) {
    throw new Error('Encuentra el bug: faltan partes del bloque.');
  }
  const lineas = [...lista.querySelectorAll<HTMLButtonElement>('[data-linea]')];
  if (lineas.some((l) => !NUMERO.test(l.dataset['linea'] ?? ''))) {
    throw new Error('Encuentra el bug: número de línea inválido.');
  }
  if (
    lineas.some(
      (l) =>
        l.querySelector('[data-marca]') === null || l.querySelector('[data-estado-texto]') === null,
    )
  ) {
    throw new Error('Encuentra el bug: a una línea le falta su marca o su estado.');
  }
  if (!NUMERO.test(culpable) || !lineas.some((l) => l.dataset['linea'] === culpable)) {
    throw new Error('Encuentra el bug: la línea culpable no está entre las elegibles.');
  }
  let resuelto = false;

  const enfocar = (destino: HTMLButtonElement): void => {
    lineas.forEach((l) => {
      l.tabIndex = l === destino ? 0 : -1;
    });
    destino.focus();
  };

  /** El veredicto que espera al cuadro siguiente; se cancela si se reinicia antes. */
  let pendiente = 0;

  const decir = (estado: 'bien' | 'mal' | 'neutro', fuerte: string, texto: string): void => {
    const negrita = document.createElement('strong');
    negrita.textContent = fuerte;
    if (estado === 'neutro') delete veredicto.dataset['estado'];
    else veredicto.dataset['estado'] = estado;
    // Se vacía y se escribe en el cuadro siguiente: si el texto es el mismo de
    // antes (la misma línea otra vez), el lector lo vuelve a anunciar.
    veredicto.replaceChildren();
    cancelAnimationFrame(pendiente);
    pendiente = requestAnimationFrame(() => {
      veredicto.replaceChildren(negrita, document.createTextNode(` ${texto}`));
    });
  };

  const marcar = (linea: HTMLButtonElement, estado: 'bien' | 'mal'): void => {
    linea.dataset['estado'] = estado;
    const marca = linea.querySelector('[data-marca]');
    if (marca !== null) marca.textContent = estado === 'bien' ? '✓' : '✗';
    const texto = linea.querySelector('[data-estado-texto]');
    if (texto !== null)
      texto.textContent = estado === 'bien' ? ', es la culpable' : ', no es la culpable';
  };

  const elegir = (linea: HTMLButtonElement): void => {
    const numero = linea.dataset['linea'] ?? '';
    const explicacion = linea.dataset['explicacion'] ?? '';
    if (numero === culpable) {
      resuelto = true;
      marcar(linea, 'bien');
      decir('bien', `✓ Esa es, la ${numero}.`, explicacion);
      arreglo.hidden = false;
    } else if (resuelto) {
      // A propósito: ya resuelto, elegir otra línea solo la explica (repaso), sin
      // marcarla como fallo: el ejercicio terminó.
      decir('neutro', `Línea ${numero}:`, explicacion);
    } else {
      marcar(linea, 'mal');
      decir('mal', `✗ La ${numero} no es.`, `${explicacion} Prueba otra.`);
    }
  };

  lista.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const linea = e.target.closest<HTMLButtonElement>('[data-linea]');
    if (linea === null || !lineas.includes(linea)) return;
    enfocar(linea);
    elegir(linea);
  });

  lista.addEventListener('keydown', (e) => {
    if (!(e.target instanceof HTMLButtonElement)) return;
    const actual = lineas.indexOf(e.target);
    if (actual === -1 || e.altKey || e.ctrlKey || e.metaKey) return;
    const indice = tramoTrasTecla(lineas.length, actual, e.key);
    const destino = indice === null ? undefined : lineas[indice];
    if (destino === undefined) return;
    e.preventDefault();
    enfocar(destino);
  });

  reiniciar.addEventListener('click', () => {
    cancelAnimationFrame(pendiente);
    resuelto = false;
    for (const l of lineas) {
      delete l.dataset['estado'];
      const marca = l.querySelector('[data-marca]');
      if (marca !== null) marca.textContent = '';
      const texto = l.querySelector('[data-estado-texto]');
      if (texto !== null) texto.textContent = '';
    }
    veredicto.replaceChildren();
    delete veredicto.dataset['estado'];
    arreglo.hidden = true;
  });

  // Activar: una sola parada de Tab para las líneas (la primera); el resto, con las flechas.
  raiz.querySelectorAll<HTMLElement>('[data-bug-inactivo]').forEach((b) => {
    b.removeAttribute('data-bug-inactivo');
    b.setAttribute('aria-disabled', 'false');
    b.tabIndex = b.hasAttribute('data-linea') && !b.hasAttribute('data-primera') ? -1 : 0;
  });
  raiz.dataset['montado'] = '';
}

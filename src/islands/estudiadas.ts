// «Estudiado»: el botón de cada unidad y lo que muestra el mapa del sílabo. Las
// reglas y lo guardado viven en src/lib/estudiadas.ts; los textos se ponen con
// textContent. Sin JavaScript, o sin almacenamiento, no aparece nada de esto: la
// unidad y el mapa se leen igual.

import {
  claveProgreso,
  leerEstudiadas,
  marcarEstudiada,
  resumenEstudiadas,
} from '../lib/estudiadas.ts';
import { EVENTO_DATOS_BORRADOS } from '../lib/preferencias.ts';
import { claveCompleta, esDeLocalStorage, obtenerAlmacen } from '../lib/storage.ts';

function pieza(raiz: ParentNode, selector: string): HTMLElement {
  const el = raiz.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`Estudiado: falta ${selector}.`);
  return el;
}

/**
 * Pinta ahora y cada vez que lo guardado cambia fuera de aquí: al borrar los datos
 * desde el pie, en otra pestaña o al volver atrás con la página congelada.
 */
function mantenerAlDia(materia: string, pintar: () => void): void {
  const clave = claveCompleta(claveProgreso(materia));
  document.addEventListener(EVENTO_DATOS_BORRADOS, pintar);
  window.addEventListener('storage', (evento) => {
    if (!esDeLocalStorage(evento.storageArea)) return;
    if (evento.key === null || evento.key === clave) pintar();
  });
  window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) pintar();
  });
  pintar();
}

/** El botón del final de una unidad. */
export function montarBoton(raiz: HTMLElement): void {
  const materia = raiz.dataset['materia'] ?? '';
  const numero = raiz.dataset['estudiado'] ?? '';
  const boton = pieza(raiz, '[data-estudiado-boton]');
  const estado = pieza(raiz, '[data-estudiado-estado]');
  const esta = (): boolean => leerEstudiadas(materia).includes(numero);

  mantenerAlDia(materia, () => {
    boton.setAttribute('aria-pressed', String(esta()));
    estado.textContent = '';
  });
  boton.addEventListener('click', () => {
    const nuevo = !esta();
    const seGuardo = marcarEstudiada(materia, numero, nuevo);
    boton.setAttribute('aria-pressed', String(esta()));
    estado.textContent = !seGuardo
      ? 'No se pudo guardar en este navegador.'
      : nuevo
        ? 'Marcada como estudiada.'
        : 'Ya no está marcada.';
  });
  raiz.hidden = false;
}

/** Las paradas del mapa del sílabo y su línea de resumen. */
export function montarMapa(raiz: HTMLElement): void {
  const materia = raiz.dataset['mapaMateria'] ?? '';
  const paradas = [...raiz.querySelectorAll<HTMLElement>('[data-parada]')].map((el) => ({
    el,
    numero: el.dataset['parada'] ?? '',
    titulo: el.dataset['titulo'] ?? '',
    avance: pieza(el, '[data-parada-avance]'),
  }));
  // Una materia sin unidades publicadas no lleva ni paradas ni resumen.
  if (paradas.length === 0) return;
  const resumen = pieza(raiz, '[data-mapa-resumen]');

  mantenerAlDia(materia, () => {
    const estudiadas = leerEstudiadas(materia);
    for (const { el, numero, avance } of paradas) {
      const hecha = estudiadas.includes(numero);
      el.setAttribute('data-avance', hecha ? 'estudiada' : 'pendiente');
      avance.textContent = hecha ? ' · ✓ Estudiada' : ' · Por estudiar';
    }
    resumen.textContent = resumenEstudiadas(paradas, estudiadas);
  });
}

if (obtenerAlmacen() !== null) {
  for (const el of document.querySelectorAll<HTMLElement>('[data-estudiado]')) montarBoton(el);
  for (const el of document.querySelectorAll<HTMLElement>('[data-mapa-materia]')) montarMapa(el);
} else {
  // Sin dónde guardar no hay avance que contar: fuera el sitio reservado a su línea.
  for (const el of document.querySelectorAll<HTMLElement>('[data-mapa-resumen]')) el.hidden = true;
}

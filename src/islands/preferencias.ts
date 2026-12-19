// Preferencias del pie: «Reducir movimiento» (se guarda en
// cuaderno:v1:movimiento) y «Borrar datos guardados en este navegador» (solo
// las claves del sitio, con confirmación). Sin almacenamiento utilizable no se
// muestran: no habría nada que guardar ni que borrar.
//
// Seguridad: el botón de borrar no aparece si la página está dentro de un marco
// (contra el clickjacking; GitHub Pages no permite frame-ancestors). La
// comprobación falla cerrada: ante cualquier duda, se considera enmarcada.
// Solo textContent; nada de HTML.
import { CLAVE_MOVIMIENTO, EVENTO_DATOS_BORRADOS } from '../lib/preferencias.ts';
import { borrarTodo, contarPropias, escribir, obtenerAlmacen } from '../lib/storage.ts';
import { alCambiarMovimiento, aplicarMovimiento, reducidoPorSitio } from './movimiento.ts';

function estaEnmarcada(): boolean {
  try {
    return window.top !== window.self;
  } catch {
    return true;
  }
}

function iniciar(raiz: HTMLElement): void {
  const movimiento = raiz.querySelector<HTMLButtonElement>('[data-movimiento-boton]');
  const borrar = raiz.querySelector<HTMLButtonElement>('[data-borrar-datos]');
  const estado = raiz.querySelector<HTMLElement>('[data-preferencias-estado]');
  if (movimiento === null || borrar === null || estado === null) {
    console.error('Pie: faltan los controles de preferencias; quedan ocultos.');
    return;
  }
  if (obtenerAlmacen() === null) return;

  const reflejar = (): void => {
    movimiento.setAttribute('aria-pressed', String(reducidoPorSitio()));
  };
  reflejar();
  alCambiarMovimiento(reflejar);

  movimiento.addEventListener('click', () => {
    const nuevo = reducidoPorSitio() ? 'auto' : 'reducido';
    aplicarMovimiento(nuevo);
    if (!escribir(CLAVE_MOVIMIENTO, nuevo)) {
      estado.textContent = 'No se pudo guardar la preferencia: vale solo para esta página.';
    } else {
      estado.textContent =
        nuevo === 'reducido'
          ? 'Movimiento reducido en todo el sitio.'
          : 'El movimiento vuelve a seguir la preferencia del sistema.';
    }
  });

  borrar.hidden = estaEnmarcada();
  borrar.addEventListener('click', () => {
    if (estaEnmarcada()) return;
    const seguro = window.confirm(
      '¿Borrar lo que este sitio guardó en este navegador (preferencias, cajas de las tarjetas, unidades estudiadas y último intento de los simulacros)? No afecta a otros sitios.',
    );
    if (!seguro) return;
    // El mensaje se basa en lo que queda después, no en lo que se intentó borrar.
    const antes = contarPropias();
    borrarTodo();
    document.dispatchEvent(new Event(EVENTO_DATOS_BORRADOS));
    const despues = contarPropias();
    if (despues === null || despues > 0) {
      estado.textContent = 'No se pudieron borrar todos los datos de este navegador.';
      return;
    }
    aplicarMovimiento('auto');
    estado.textContent = antes === 0 ? 'No había datos guardados.' : 'Datos borrados.';
  });

  raiz.hidden = false;
}

for (const raiz of document.querySelectorAll<HTMLElement>('[data-preferencias]')) {
  iniciar(raiz);
}

// Interruptor «Resaltar claves» de la página de unidad (DESIGN.md §5): pone o
// quita <html data-resaltar-claves> y aria-pressed en el botón; el CSS
// (src/styles/claves.css) atenúa el resto de la teoría y deja las claves y los
// bloques críticos resaltados en su sitio. No guarda nada: cada visita empieza
// con la lectura normal. Si la unidad no tiene claves ni bloques críticos, el
// botón sigue oculto (el CSS ya lo quita con :has).

const control = document.querySelector<HTMLElement>('[data-claves-control]');
const boton = control?.querySelector<HTMLButtonElement>('[data-resaltar-claves-boton]');
const hayMarcas = document.querySelector('[data-clave], [data-critico]') !== null;

if (control !== null && boton instanceof HTMLButtonElement && hayMarcas) {
  boton.addEventListener('click', () => {
    const activo = boton.getAttribute('aria-pressed') !== 'true';
    document.documentElement.toggleAttribute('data-resaltar-claves', activo);
    boton.setAttribute('aria-pressed', String(activo));
  });
  control.hidden = false;
}

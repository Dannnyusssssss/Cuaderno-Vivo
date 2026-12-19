// Filtro por materia de la galería de trabajos (DESIGN.md §4.6). El build ya trae
// los botones (solo con dos materias o más) y todas las tarjetas: aquí se ocultan
// las de otras materias y se dice cuántas quedan. Nada se guarda.

/** Conecta el filtro. Sin botones (galería vacía o de una sola materia) no hace nada. */
export function montarFiltro(raiz: HTMLElement): void {
  const botones = [...raiz.querySelectorAll<HTMLButtonElement>('[data-filtro]')];
  const tarjetas = [...raiz.querySelectorAll<HTMLElement>('[data-trabajo]')];
  const estado = raiz.querySelector<HTMLElement>('[data-filtro-estado]');
  if (botones.length === 0 || estado === null) return;
  for (const boton of botones) {
    boton.addEventListener('click', () => {
      const materia = boton.getAttribute('data-filtro') ?? '';
      let visibles = 0;
      for (const tarjeta of tarjetas) {
        const entra = materia === '' || tarjeta.getAttribute('data-materia') === materia;
        tarjeta.hidden = !entra;
        if (entra) visibles += 1;
      }
      for (const b of botones) b.setAttribute('aria-pressed', String(b === boton));
      // Con el nombre del filtro, el mensaje cambia aunque la cuenta sea la misma.
      const cuenta =
        visibles === 1 ? 'se muestra 1 trabajo.' : `se muestran ${String(visibles)} trabajos.`;
      estado.textContent = `${boton.textContent.trim()}: ${cuenta}`;
    });
  }
}

// Escapado para texto que se inserta en HTML o en atributos generados en el
// build (por ejemplo, SVG armado como texto). En el navegador no se arma HTML
// con texto: se usa textContent.

const REEMPLAZOS: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

/** Escapa los caracteres con significado en HTML y en atributos entre comillas. */
export function escaparHtml(texto: string): string {
  return texto.replace(/[&<>"'`]/g, (c) => REEMPLAZOS[c] ?? c);
}

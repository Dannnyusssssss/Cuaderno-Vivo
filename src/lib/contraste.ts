// Contraste de color según WCAG 2.1 (luminancia relativa en sRGB).

export type Rgb = readonly [number, number, number];

/** Convierte «#rrggbb» en [r, g, b] de 0 a 255. */
export function hexARgb(hex: string): Rgb {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (m === null) {
    throw new Error(`Color inválido: ${hex}`);
  }
  return [
    Number.parseInt(m[1] ?? '', 16),
    Number.parseInt(m[2] ?? '', 16),
    Number.parseInt(m[3] ?? '', 16),
  ];
}

function canalLineal(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminancia([r, g, b]: Rgb): number {
  return 0.2126 * canalLineal(r) + 0.7152 * canalLineal(g) + 0.0722 * canalLineal(b);
}

/** Relación de contraste entre dos colores (de 1 a 21). */
export function contraste(a: string | Rgb, b: string | Rgb): number {
  const la = luminancia(typeof a === 'string' ? hexARgb(a) : a);
  const lb = luminancia(typeof b === 'string' ? hexARgb(b) : b);
  const [claro, oscuro] = la > lb ? [la, lb] : [lb, la];
  return (claro + 0.05) / (oscuro + 0.05);
}

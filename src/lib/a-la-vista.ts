// ¿Un elemento se ve en la ventana? Lógica pura para la isla del resaltador:
// el estado al cargar se decide con la posición real, sin el margen del
// IntersectionObserver (que solo sirve para decidir cuándo empezar a pintar).

export interface Rectangulo {
  readonly top: number;
  readonly bottom: number;
}

export function estaALaVista(rect: Rectangulo, altoVentana: number): boolean {
  return rect.bottom > 0 && rect.top < altoVentana;
}

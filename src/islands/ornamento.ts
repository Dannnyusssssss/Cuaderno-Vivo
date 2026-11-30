// Ornamento del título: las ramas se inclinan un poco hacia el puntero. Solo con
// puntero fino y sin «reducir movimiento»; sin bucle propio: escribe dos números
// por cuadro como mucho y la transición de CSS los suaviza. Al salir de la
// portada, vuelven a reposo.
//
// Seguridad: solo style.setProperty con números formateados aquí.
import { alCambiarMovimiento, reducidoPorSitio } from './movimiento.ts';

const CONSULTA = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

const acotar = (valor: number): number => Math.max(-1, Math.min(1, valor));

function iniciar(raiz: SVGSVGElement): void {
  const zona = raiz.closest<HTMLElement>('.portada');
  if (zona === null) return;
  const consulta = window.matchMedia(CONSULTA);
  let pedido = 0;
  let x = 0;
  let y = 0;

  const aplicar = (): void => {
    pedido = 0;
    raiz.style.setProperty('--orn-x', x.toFixed(3));
    raiz.style.setProperty('--orn-y', y.toFixed(3));
  };
  const pedir = (): void => {
    if (pedido === 0) pedido = requestAnimationFrame(aplicar);
  };

  zona.addEventListener('pointermove', (evento) => {
    if (!consulta.matches || reducidoPorSitio() || evento.pointerType !== 'mouse') return;
    const caja = raiz.getBoundingClientRect();
    if (caja.width === 0 || caja.height === 0) return;
    x = acotar((evento.clientX - (caja.left + caja.width / 2)) / (caja.width / 2));
    y = acotar((evento.clientY - (caja.top + caja.height / 2)) / caja.height);
    pedir();
  });
  zona.addEventListener('pointerleave', () => {
    x = 0;
    y = 0;
    pedir();
  });
  const reposo = (): void => {
    x = 0;
    y = 0;
    pedir();
  };
  consulta.addEventListener('change', reposo);
  alCambiarMovimiento(reposo);
}

for (const raiz of document.querySelectorAll<SVGSVGElement>('svg[data-ornamento]')) {
  iniciar(raiz);
}

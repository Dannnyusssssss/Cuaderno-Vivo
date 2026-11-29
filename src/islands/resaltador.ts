// Pinta cada resaltador una sola vez al entrar en pantalla. Los que ya se ven
// al cargar (aunque sea en el borde) se quedan pintados, sin parpadeo. Sin
// IntersectionObserver o con «reducir movimiento» no hace nada: el CSS los deja
// pintados.
import { estaALaVista } from '../lib/a-la-vista.ts';

const PENDIENTE = 'resaltador--pendiente';
const PINTANDO = 'resaltador--pintando';

function iniciar(): void {
  if (!('IntersectionObserver' in window)) {
    return;
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const revisados = new WeakSet<Element>();
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        const elemento = entrada.target;
        if (!revisados.has(elemento)) {
          // Primera llamada: estado al cargar, con la posición real (sin margen).
          revisados.add(elemento);
          if (estaALaVista(entrada.boundingClientRect, window.innerHeight)) {
            observador.unobserve(elemento);
          } else {
            elemento.classList.add(PENDIENTE);
          }
          continue;
        }
        if (entrada.isIntersecting) {
          elemento.classList.remove(PENDIENTE);
          elemento.classList.add(PINTANDO);
          observador.unobserve(elemento);
        }
      }
    },
    // Empieza a pintar cuando la frase ya subió un poco desde el borde inferior.
    { rootMargin: '0px 0px -15% 0px' },
  );

  for (const elemento of document.querySelectorAll('[data-resaltador]')) {
    observador.observe(elemento);
  }
}

iniciar();

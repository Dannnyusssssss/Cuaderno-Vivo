// Isla de las Torres de Hanói (src/components/Hanoi.astro): paso a paso,
// reproducir y «tus datos» (discos de 1 a 4, validados en src/lib/validation.ts).
// Pinta el mismo marcado y las mismas clases que el build, con createElement y
// textContent. La lógica está en src/engines/hanoi.ts.

import {
  POSTES,
  TOPES_HANOI,
  descripcionDeHanoi,
  estadoDeHanoi,
  superindice,
  torresDeHanoi,
} from '../engines/hanoi.ts';
import { validarEnteroEnRango } from '../lib/validation.ts';
import { prepararControles } from './controles-recursion.ts';

export function montarHanoi(raiz: HTMLElement): void {
  const vivo = raiz.querySelector<HTMLElement>('[data-hanoi-cara="vivo"]');
  const cuenta = vivo?.querySelector<HTMLElement>('[data-rec-cuenta]') ?? null;
  const mensaje = vivo?.querySelector<HTMLElement>('[data-rec-mensaje]') ?? null;
  const tablero = vivo?.querySelector<HTMLElement>('[data-hanoi-tablero]') ?? null;
  const lista = vivo?.querySelector<HTMLElement>('[data-hanoi-pila]') ?? null;
  const postes = POSTES.map((p) => {
    const poste = tablero?.querySelector<HTMLElement>(`[data-poste="${p}"]`) ?? null;
    return {
      p,
      discos: poste?.querySelector<HTMLElement>('[data-hanoi-discos]') ?? null,
      marca: poste?.querySelector<HTMLElement>('[data-hanoi-marca]') ?? null,
    };
  });
  const inicial = validarEnteroEnRango(
    raiz.dataset['discos'] ?? '',
    TOPES_HANOI.discosMin,
    TOPES_HANOI.discosMax,
  );
  if (
    vivo === null ||
    cuenta === null ||
    mensaje === null ||
    tablero === null ||
    lista === null ||
    postes.some((x) => x.discos === null || x.marca === null) ||
    !inicial.ok
  ) {
    console.error('Torres de Hanói: falta una pieza del build; queda la versión estática.');
    raiz.dataset['sinIsla'] = '';
    return;
  }
  let hanoi = torresDeHanoi(inicial.valor);

  const controles = prepararControles(raiz, vivo, {
    total: () => hanoi.movimientos.length,
    pintar: (k) => {
      const e = estadoDeHanoi(hanoi, k);
      cuenta.textContent = `Movimiento ${String(e.movimiento)} de ${String(e.total)} (2${superindice(hanoi.discos)} − 1)`;
      mensaje.textContent = e.mensaje;
      tablero.setAttribute('aria-label', descripcionDeHanoi(e));
      for (const { p, discos, marca } of postes) {
        if (discos === null || marca === null) continue;
        discos.replaceChildren(
          ...e.postes[p].map((d) => {
            const li = document.createElement('li');
            li.className = 'hanoi__disco';
            li.dataset['disco'] = String(d);
            li.dataset['de'] = String(hanoi.discos);
            if (e.actual?.disco === d && e.actual.hasta === p) li.dataset['movido'] = '';
            li.textContent = String(d);
            return li;
          }),
        );
        marca.textContent = e.actual?.desde === p ? 'sale' : e.actual?.hasta === p ? 'llega' : '';
      }
      lista.replaceChildren(
        ...e.pila.map((l, i) => {
          const li = document.createElement('li');
          li.textContent = l;
          if (i === e.pila.length - 1 && e.actual !== undefined) {
            li.dataset['actual'] = '';
            const mueve = document.createElement('span');
            mueve.className = 'hanoi__mueve';
            mueve.textContent = ' ← mueve';
            li.append(mueve);
          }
          return li;
        }),
      );
    },
    datos: {
      validar: (texto) => validarEnteroEnRango(texto, TOPES_HANOI.discosMin, TOPES_HANOI.discosMax),
      usar: (n) => {
        hanoi = torresDeHanoi(n);
      },
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }
  raiz.dataset['montado'] = '';
}

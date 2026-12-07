// Dibujo de la memoria en el navegador: el mismo marcado y las mismas clases que
// src/components/DibujoMemoria.astro, creado con createElement y textContent
// (nunca HTML en texto), más las flechas de los punteros en un SVG encima.

import {
  esCampoArreglo,
  hex,
  textoDeValor,
  type CampoArreglo,
  type Paso,
  type Valor,
} from '../engines/memoria.ts';
import {
  errorDeArreglo,
  errorDeBloque,
  filaDeMarca,
  filasDeMarcas,
  rotuloDeArreglo,
  estadoBloque,
  estadoValor,
  estadoVariable,
  marcoCompacto,
  marcoEnCurso,
  nombreDeMarco,
  textoAviso,
  textoDeReferencia,
  textoMarcoCompacto,
  textoRecibido,
  esHeapQueSube,
  textoRetorno,
  trazoDeFlecha,
} from '../lib/dibujo-memoria.ts';

const SVG = 'http://www.w3.org/2000/svg';

function el<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  clase?: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(etiqueta);
  if (clase !== undefined) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function marcar(nodo: HTMLElement, id: string, cambios: ReadonlySet<string>): void {
  nodo.dataset['id'] = id;
  if (cambios.has(id)) nodo.dataset['cambio'] = '';
}

/**
 * Pinta el paso dentro de `contenedor` (reemplaza lo anterior). Con `conHeap`
 * en false (el escenario no usa new en ningún paso) no pinta la zona del heap.
 */
export function dibujarPaso(contenedor: HTMLElement, paso: Paso, conHeap = true): void {
  const cambios = new Set(paso.cambios);
  const memoria = el('div', conHeap ? 'memoria' : 'memoria memoria--sin-heap');

  const pila = el('section', 'memoria__zona memoria__pila');
  pila.setAttribute('aria-label', 'Pila');
  pila.append(el('h4', 'memoria__titulo', 'Pila'));
  paso.pila.forEach((marco, indice) => {
    if (marcoCompacto(paso, indice)) {
      const compacto = el('div', 'marco marco--compacto');
      compacto.append(el('p', 'marco__compacto', textoMarcoCompacto(marco)));
      pila.append(compacto);
      return;
    }
    const caja = el('div', 'marco');
    const titulo = el('p', 'marco__funcion', nombreDeMarco(marco));
    if (marcoEnCurso(paso, indice)) {
      caja.dataset['activo'] = '';
      titulo.append(el('span', 'marco__activo', 'en curso'));
    }
    caja.append(titulo);
    const retorno = textoRetorno(marco);
    if (retorno !== undefined) caja.append(el('p', 'marco__retorno', retorno));
    if (marco.variables.length === 0) {
      caja.append(el('p', 'memoria__vacio', 'Sin variables.'));
    } else {
      const lista = el('ul', 'marco__variables');
      for (const v of marco.variables) {
        const fila = el('li', v.forma === 'simple' ? 'var' : `var var--${v.forma}`);
        marcar(fila, v.id, cambios);
        fila.dataset['estado'] = estadoVariable(paso, v);
        fila.append(el('span', 'var__nombre', v.nombre), el('span', 'var__tipo', v.tipo));
        if (v.forma === 'simple') {
          const valor = el('span', 'var__valor', textoDeValor(v.valor));
          apuntaA(valor, v.valor);
          fila.append(valor);
        } else if (v.forma === 'referencia') {
          fila.append(el('span', 'var__valor', textoDeReferencia(v, marco)));
        }
        // Una referencia no tiene dirección propia: ninguna flecha llega a ella.
        if (v.forma === 'referencia') {
          fila.append(el('span', 'var__dir', 'otro nombre: sin dirección propia'));
        } else {
          fila.append(el('span', 'var__dir', `en ${hex(v.dir)}`));
          fila.dataset['dir'] = String(v.dir);
        }
        if (v.forma === 'objeto') {
          const campos = el('dl', 'var__campos');
          for (const c of v.campos) {
            if (esCampoArreglo(c)) {
              campos.append(campoArreglo(paso, c, cambios));
              continue;
            }
            const campo = el('div', 'campo');
            marcar(campo, c.id, cambios);
            campo.dataset['estado'] = estadoValor(paso, c.id, c.valor);
            const nombre = el('dt', undefined, `${c.nombre} `);
            nombre.append(el('span', 'var__tipo', c.tipo));
            const valor = el('dd', undefined, textoDeValor(c.valor));
            apuntaA(valor, c.valor);
            campo.append(nombre, valor);
            // El colgante de un campo lleva también su texto (nunca solo color).
            const avisoCampo = textoAviso(paso, c.id);
            if (avisoCampo !== undefined)
              campo.append(el('span', 'etiqueta etiqueta--error', avisoCampo));
            campos.append(campo);
          }
          fila.append(campos);
        }
        const aviso = textoAviso(paso, v.id);
        if (aviso !== undefined) fila.append(el('span', 'etiqueta etiqueta--error', aviso));
        const recibe = textoRecibido(paso, v.id);
        if (recibe !== undefined) fila.append(el('span', 'var__recibe', recibe));
        lista.append(fila);
      }
      caja.append(lista);
    }
    if (marco.devuelve !== undefined) {
      const devuelve = el('p', 'marco__devuelve');
      const flecha = el('span', undefined, '↩ ');
      flecha.setAttribute('aria-hidden', 'true');
      devuelve.append(flecha, 'devuelve ', el('strong', undefined, String(marco.devuelve)));
      caja.append(devuelve);
    }
    pila.append(caja);
  });

  const heap = el('section', 'memoria__zona memoria__heap');
  heap.setAttribute('aria-label', 'Heap');
  heap.append(el('h4', 'memoria__titulo', 'Heap'));
  if (paso.heap.length === 0) {
    heap.append(el('p', 'memoria__vacio', 'Vacío: todavía no se usó new.'));
  } else {
    const lista = el('ul', 'memoria__bloques');
    for (const b of paso.heap) {
      const caja = el('li', 'bloque');
      marcar(caja, b.id, cambios);
      const estado = estadoBloque(paso, b);
      caja.dataset['estado'] = estado;
      caja.dataset['dir'] = String(b.dir);
      const cabecera = el('p', 'bloque__cabecera');
      cabecera.append(el('span', 'bloque__dir', hex(b.dir)), el('span', 'bloque__tipo', b.tipo));
      const campos = el('dl', 'bloque__campos');
      for (const c of b.campos) {
        const fila = el('div', 'campo');
        marcar(fila, c.id, cambios);
        fila.dataset['estado'] = estadoValor(paso, c.id, c.valor);
        const valor = el('dd', undefined, textoDeValor(c.valor));
        // Los punteros de un bloque liberado ya no cuentan: sin flecha.
        if (!b.liberado) apuntaA(valor, c.valor);
        fila.append(el('dt', undefined, c.nombre), valor);
        campos.append(fila);
      }
      caja.append(cabecera, campos);
      const errorBloque = errorDeBloque(paso, b.id);
      if (errorBloque !== undefined) {
        caja.dataset['error'] = '';
        caja.append(el('p', 'etiqueta etiqueta--error', errorBloque));
      }
      if (estado !== 'vivo') {
        caja.append(
          el(
            'p',
            estado === 'liberado' ? 'etiqueta' : 'etiqueta etiqueta--error',
            estado === 'liberado' ? 'liberado' : '✗ fuga',
          ),
        );
      }
      lista.append(caja);
    }
    heap.append(lista);
  }

  if (conHeap) memoria.append(pila, heap);
  else memoria.append(pila);
  contenedor.replaceChildren(memoria, crearSvg());
}

/**
 * Un arreglo dentro de un objeto: el mismo marcado que DibujoMemoria.astro (la
 * tira de celdas con su índice, los marcadores en su fila, las notas y el error).
 */
function campoArreglo(paso: Paso, c: CampoArreglo, cambios: ReadonlySet<string>): HTMLElement {
  const campo = el('div', 'campo campo--arreglo');
  marcar(campo, c.id, cambios);
  const nombre = el('dt', undefined, `${c.nombre} `);
  nombre.append(el('span', 'var__tipo', c.tipo));
  const dd = el('dd');
  const tira = el('ol', 'arreglo');
  tira.dataset['n'] = String(c.celdas.length);
  tira.dataset['filasMarca'] = String(filasDeMarcas(c).length);
  tira.setAttribute('aria-label', rotuloDeArreglo(c));
  c.celdas.forEach((celda, k) => {
    const li = el('li', 'arreglo__celda');
    marcar(li, celda.id, cambios);
    if (c.fuera.includes(k)) li.dataset['fuera'] = '';
    // El índice dice qué es para el lector de pantalla («índice 2»); a la vista, solo el número.
    const indice = el('span', 'arreglo__indice');
    indice.append(el('span', 'visualmente-oculto', 'índice '), String(k));
    li.append(el('span', 'arreglo__valor', textoDeValor(celda.valor)), indice);
    for (const m of c.marcas.filter((x) => x.indice === k)) {
      const marca = el('span', 'arreglo__marca');
      marca.dataset['fila'] = String(filaDeMarca(c, m.nombre));
      const flecha = el('span', undefined, '↑');
      flecha.setAttribute('aria-hidden', 'true');
      marca.append(flecha, m.nombre);
      li.append(marca);
    }
    tira.append(li);
  });
  dd.append(tira);
  for (const t of c.notas) dd.append(el('p', 'arreglo__nota', t));
  const error = errorDeArreglo(paso, c.id);
  if (error !== undefined) dd.append(el('p', 'etiqueta etiqueta--error', error));
  campo.append(nombre, dd);
  return campo;
}

/**
 * Un puntero con dirección: data-apunta para su flecha y data-puntero para su
 * color (la misma condición que esPuntero, que usa el dibujo del build).
 */
function apuntaA(nodo: HTMLElement, valor: Valor): void {
  if (valor.tipo === 'puntero' && valor.dir !== null) {
    nodo.dataset['apunta'] = String(valor.dir);
    nodo.dataset['puntero'] = '';
  }
}

function crearSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'memoria__flechas');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const defs = document.createElementNS(SVG, 'defs');
  for (const [id, clase] of [
    ['punta', 'flecha__punta'],
    ['punta-colgante', 'flecha__punta flecha__punta--colgante'],
  ] as const) {
    const marcador = document.createElementNS(SVG, 'marker');
    marcador.setAttribute('id', `${id}-${String(contadorSvg)}`);
    marcador.setAttribute('viewBox', '0 0 8 8');
    marcador.setAttribute('refX', '7');
    marcador.setAttribute('refY', '4');
    marcador.setAttribute('markerWidth', '7');
    marcador.setAttribute('markerHeight', '7');
    marcador.setAttribute('orient', 'auto');
    const punta = document.createElementNS(SVG, 'path');
    punta.setAttribute('d', 'M0,0 L8,4 L0,8 z');
    punta.setAttribute('class', clase);
    marcador.append(punta);
    defs.append(marcador);
  }
  svg.dataset['n'] = String(contadorSvg);
  contadorSvg += 1;
  svg.append(defs);
  return svg;
}
let contadorSvg = 0;

/**
 * Dibuja una flecha desde cada valor que guarda una dirección hasta su destino
 * (un bloque del heap o una variable de la pila). Se llama tras pintar y al
 * cambiar el tamaño. Un puntero colgante lleva la flecha discontinua.
 */
export function dibujarFlechas(contenedor: HTMLElement): void {
  const svg = contenedor.querySelector<SVGSVGElement>('.memoria__flechas');
  if (svg === null) return;
  const n = svg.dataset['n'] ?? '0';
  for (const vieja of svg.querySelectorAll('path.flecha')) vieja.remove();
  const base = contenedor.getBoundingClientRect();
  for (const origen of contenedor.querySelectorAll<HTMLElement>('[data-apunta]')) {
    const dir = origen.dataset['apunta'];
    // Primero se valida el dato; el destino se busca comparando, sin armar selectores con él.
    if (dir === undefined || !/^[0-9]+$/.test(dir)) continue;
    const destino =
      [...contenedor.querySelectorAll<HTMLElement>('.bloque')].find(
        (b) => b.dataset['dir'] === dir,
      ) ??
      [...contenedor.querySelectorAll<HTMLElement>('.var')].find((v) => v.dataset['dir'] === dir);
    if (destino === undefined) continue;
    const relativa = (r: DOMRect) => ({
      left: r.left - base.left,
      right: r.right - base.left,
      top: r.top - base.top,
      height: r.height,
    });
    const a = relativa(origen.getBoundingClientRect());
    const b = relativa(destino.getBoundingClientRect());
    // Variante C: de un bloque del heap a otro que está más arriba (ant, la vuelta de una circular).
    const bloqueOrigen = origen.closest('.bloque');
    const heapQueSube = esHeapQueSube(
      bloqueOrigen !== null,
      destino.classList.contains('bloque'),
      bloqueOrigen === destino,
      b.top,
      a.top,
    );
    const colgante = origen.closest('[data-estado="colgante"]') !== null;
    const linea = document.createElementNS(SVG, 'path');
    linea.setAttribute('d', trazoDeFlecha(a, b, base.width, heapQueSube));
    linea.setAttribute('class', colgante ? 'flecha flecha--colgante' : 'flecha');
    linea.setAttribute('marker-end', `url(#${colgante ? 'punta-colgante' : 'punta'}-${n})`);
    svg.append(linea);
  }
}

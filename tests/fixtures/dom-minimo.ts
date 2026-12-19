// DOM mínimo para probar sin navegador el código de una isla que arma nodos: lo
// justo que usa la práctica (selectores simples, clonar, reemplazar, eventos). Lee
// el HTML del build, que está bien formado; lanza si una etiqueta queda sin cerrar.

import { decodificarEntidades, etiquetas } from '../../scripts/lib/dist.ts';

const VACIAS = new Set(['input', 'br', 'hr', 'img', 'wbr', 'path', 'circle', 'line', 'rect']);

type Evento = Record<string, unknown>;

abstract class Nodo {
  padre: Elemento | undefined;

  abstract get textContent(): string;
  abstract cloneNode(profundo: boolean): Nodo;

  quitar(): void {
    if (this.padre !== undefined) this.padre.hijos = this.padre.hijos.filter((h) => h !== this);
    this.padre = undefined;
  }

  replaceWith(...nuevos: Nodo[]): void {
    const padre = this.padre;
    if (padre === undefined) return;
    for (const n of nuevos) n.quitar();
    const i = padre.hijos.indexOf(this);
    padre.hijos.splice(i, 1, ...nuevos);
    for (const n of nuevos) n.padre = padre;
    this.padre = undefined;
  }
}

class Texto extends Nodo {
  texto: string;

  constructor(texto: string) {
    super();
    this.texto = texto;
  }

  override get textContent(): string {
    return this.texto;
  }

  override cloneNode(): Texto {
    return new Texto(this.texto);
  }
}

export class Elemento extends Nodo {
  readonly nombre: string;
  readonly atributos = new Map<string, string>();
  hijos: Nodo[] = [];
  value = '';
  checked = false;
  disabled = false;
  readOnly = false;
  private readonly oyentes = new Map<string, ((e: Evento) => void)[]>();

  constructor(nombre: string) {
    super();
    this.nombre = nombre;
  }

  get childNodes(): Nodo[] {
    return this.hijos;
  }
  get firstChild(): Nodo | null {
    return this.hijos[0] ?? null;
  }
  get children(): Elemento[] {
    return this.hijos.filter((h) => h instanceof Elemento);
  }
  get nextElementSibling(): Elemento | null {
    const hermanos = this.padre?.children ?? [];
    return hermanos[hermanos.indexOf(this) + 1] ?? null;
  }
  override get textContent(): string {
    return this.hijos.map((h) => h.textContent).join('');
  }
  override set textContent(texto: string) {
    this.replaceChildren(...(texto === '' ? [] : [texto]));
  }
  get className(): string {
    return this.getAttribute('class') ?? '';
  }
  set className(clase: string) {
    this.setAttribute('class', clase);
  }
  get id(): string {
    return this.getAttribute('id') ?? '';
  }
  set id(id: string) {
    this.setAttribute('id', id);
  }
  get hidden(): boolean {
    return this.hasAttribute('hidden');
  }
  set hidden(oculto: boolean) {
    if (oculto) this.setAttribute('hidden', '');
    else this.removeAttribute('hidden');
  }

  getAttribute(nombre: string): string | null {
    return this.atributos.get(nombre) ?? null;
  }
  hasAttribute(nombre: string): boolean {
    return this.atributos.has(nombre);
  }
  setAttribute(nombre: string, valor: string): void {
    this.atributos.set(nombre, valor);
  }
  removeAttribute(nombre: string): void {
    this.atributos.delete(nombre);
  }

  toggleAttribute(nombre: string, poner: boolean): void {
    if (poner) this.setAttribute(nombre, '');
    else this.removeAttribute(nombre);
  }
  /** Solo lectura: «data-mazo-responder» se lee como `mazoResponder`. */
  get dataset(): Record<string, string> {
    return Object.fromEntries(
      [...this.atributos]
        .filter(([nombre]) => nombre.startsWith('data-'))
        .map(([nombre, valor]) => [
          nombre.slice(5).replace(/-([a-z])/g, (_, letra: string) => letra.toUpperCase()),
          valor,
        ]),
    );
  }
  get inert(): boolean {
    return this.hasAttribute('inert');
  }
  set inert(inerte: boolean) {
    this.toggleAttribute('inert', inerte);
  }
  getBoundingClientRect(): Record<string, number> {
    return {};
  }
  /** Último elemento que recibió el foco (en la página sería `document.activeElement`). */
  static enfocado: Elemento | undefined;
  focus(): void {
    Elemento.enfocado = this;
  }

  append(...nuevos: (Nodo | string)[]): void {
    for (const n of nuevos) {
      const nodo = typeof n === 'string' ? new Texto(n) : n;
      nodo.quitar();
      nodo.padre = this;
      this.hijos.push(nodo);
    }
  }
  replaceChildren(...nuevos: (Nodo | string)[]): void {
    for (const h of [...this.hijos]) h.quitar();
    this.append(...nuevos);
  }
  override cloneNode(profundo: boolean): Elemento {
    const copia = new Elemento(this.nombre);
    for (const [nombre, valor] of this.atributos) copia.setAttribute(nombre, valor);
    if (profundo) copia.append(...this.hijos.map((h) => h.cloneNode(true)));
    return copia;
  }
  normalize(): void {
    const juntos: Nodo[] = [];
    for (const h of this.hijos) {
      const ultimo = juntos.at(-1);
      if (h instanceof Elemento) h.normalize();
      if (h instanceof Texto && ultimo instanceof Texto) ultimo.texto += h.texto;
      else juntos.push(h);
    }
    this.hijos = juntos;
  }

  addEventListener(tipo: string, oyente: (e: Evento) => void): void {
    this.oyentes.set(tipo, [...(this.oyentes.get(tipo) ?? []), oyente]);
  }
  disparar(tipo: string): void {
    for (const o of this.oyentes.get(tipo) ?? []) o({ currentTarget: this });
  }
  click(): void {
    this.disparar('click');
  }

  private descendientes(): Elemento[] {
    return this.children.flatMap((h) => [h, ...h.descendientes()]);
  }
  /** «tag.clase[atributo="valor"]», y varios separados por un espacio (descendiente). */
  querySelectorAll(selector: string): Elemento[] {
    return selector
      .split(' ')
      .reduce<Elemento[]>(
        (ambitos, parte) => [
          ...new Set(ambitos.flatMap((a) => a.descendientes().filter((e) => cumple(e, parte)))),
        ],
        [this],
      );
  }
  querySelector(selector: string): Elemento | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

function cumple(e: Elemento, parte: string): boolean {
  const m = /^([a-z0-9]*)((?:\.[\w-]+|\[[\w-]+(?:="[^"]*")?\])*)$/.exec(parte);
  if (m === null) throw new Error(`dom-minimo: selector sin soporte («${parte}»).`);
  if (m[1] !== '' && m[1] !== e.nombre) return false;
  return [...(m[2] ?? '').matchAll(/\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)].every(
    ([, clase, atributo = '', valor]) =>
      clase === undefined
        ? e.hasAttribute(atributo) && (valor === undefined || e.getAttribute(atributo) === valor)
        : e.className.split(' ').includes(clase),
  );
}

/** El primer elemento del HTML, con todo lo que tiene dentro. */
export function leerElemento(html: string): Elemento {
  const raiz = new Elemento('raiz');
  const pila = [raiz];
  for (const [trozo] of html.matchAll(/<(?:"[^"]*"|[^">])*>|[^<]+/g)) {
    const actual = pila.at(-1) ?? raiz;
    if (!trozo.startsWith('<')) {
      actual.append(decodificarEntidades(trozo));
      continue;
    }
    if (trozo.startsWith('<!')) continue;
    const cierre = /^<\/([a-z0-9]+)/i.exec(trozo)?.[1];
    if (cierre !== undefined) {
      if (actual.nombre !== cierre) {
        throw new Error(`dom-minimo: </${cierre}> cierra <${actual.nombre}>.`);
      }
      pila.pop();
      continue;
    }
    const [etiqueta] = etiquetas(trozo);
    if (etiqueta === undefined) throw new Error(`dom-minimo: etiqueta ilegible («${trozo}»).`);
    const nuevo = new Elemento(etiqueta.nombre);
    for (const [nombre, valor] of etiqueta.atributos) nuevo.setAttribute(nombre, valor);
    actual.append(nuevo);
    if (!VACIAS.has(etiqueta.nombre) && !trozo.endsWith('/>')) pila.push(nuevo);
  }
  const [primero] = raiz.children;
  if (primero === undefined || pila.length !== 1) throw new Error('dom-minimo: HTML sin cerrar.');
  return primero;
}

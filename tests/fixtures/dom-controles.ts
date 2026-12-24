// DOM de prueba para una isla con controles, sobre el HTML que pinta su componente, sin
// navegador ni dependencias: árbol de elementos, atributos, dataset, eventos que
// suben, <select> y los selectores simples que usan las islas. No es un DOM
// completo: lo que no entiende (un selector raro) lanza un error, no lo inventa.
// Aparte de dom-minimo.ts (nodos que se clonan y reemplazan) porque aquí hacen falta
// eventos que suben, dataset que se escribe y selectores con sus opciones.

type Escucha = (evento: EventoMinimo) => void;

export interface EventoMinimo {
  readonly type: string;
  readonly target: Elemento;
  readonly key?: string;
  defaultPrevented: boolean;
  preventDefault: () => void;
}

const guion = (clave: string) => `data-${clave.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`)}`;

export class Elemento {
  readonly atributos = new Map<string, string>();
  hijos: (Elemento | string)[] = [];
  padre: Elemento | null = null;
  private readonly escuchas = new Map<string, Escucha[]>();

  readonly nombre: string;

  constructor(nombre: string) {
    this.nombre = nombre;
  }

  readonly dataset: Record<string, string | undefined> = new Proxy(
    {},
    {
      get: (_o, k) => this.atributos.get(guion(String(k))),
      has: (_o, k) => this.atributos.has(guion(String(k))),
      set: (_o, k, v) => {
        this.atributos.set(guion(String(k)), String(v));
        return true;
      },
    },
  );

  getAttribute(n: string): string | null {
    return this.atributos.get(n) ?? null;
  }
  setAttribute(n: string, v: string): void {
    this.atributos.set(n, v);
  }
  removeAttribute(n: string): void {
    this.atributos.delete(n);
  }
  get hidden(): boolean {
    return this.atributos.has('hidden');
  }
  set hidden(si: boolean) {
    if (si) this.atributos.set('hidden', '');
    else this.atributos.delete('hidden');
  }
  get elementos(): Elemento[] {
    return this.hijos.filter((h) => h instanceof Elemento);
  }
  get textContent(): string {
    return this.hijos.map((h) => (typeof h === 'string' ? h : h.textContent)).join('');
  }
  set textContent(texto: string) {
    this.replaceChildren(texto);
  }
  append(...nuevos: (Elemento | string)[]): void {
    for (const n of nuevos) if (n instanceof Elemento) n.padre = this;
    this.hijos.push(...nuevos);
  }
  appendChild(nuevo: Elemento): void {
    this.append(nuevo);
  }
  get className(): string {
    return this.atributos.get('class') ?? '';
  }
  set className(clase: string) {
    this.atributos.set('class', clase);
  }
  replaceChildren(...nuevos: (Elemento | string)[]): void {
    this.hijos = [];
    this.append(...nuevos);
  }
  querySelectorAll(selector: string): Elemento[] {
    const partes = /^([a-z]*)((?:\[[a-z-]+(?:="[^"]*")?\])*)$/.exec(selector);
    if (partes === null || selector === '') throw new Error(`Selector no admitido: ${selector}`);
    const pedidos = [...(partes[2] ?? '').matchAll(/\[([a-z-]+)(?:="([^"]*)")?\]/g)];
    const cumple = (e: Elemento) =>
      (partes[1] === '' || partes[1] === e.nombre) &&
      pedidos.every(
        ([, n = '', v]) => e.atributos.has(n) && (v === undefined || e.atributos.get(n) === v),
      );
    return this.elementos.flatMap((e) => [
      ...(cumple(e) ? [e] : []),
      ...e.querySelectorAll(selector),
    ]);
  }
  querySelector(selector: string): Elemento | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  addEventListener(tipo: string, escucha: Escucha): void {
    this.escuchas.set(tipo, [...(this.escuchas.get(tipo) ?? []), escucha]);
  }
  private recibir(evento: EventoMinimo): void {
    for (const f of this.escuchas.get(evento.type) ?? []) f(evento);
    this.padre?.recibir(evento);
  }
  /** Lanza un evento que sube hasta la raíz. */
  lanzar(type: string, extra: { key?: string } = {}): EventoMinimo {
    const evento: EventoMinimo = {
      type,
      target: this,
      ...extra,
      defaultPrevented: false,
      preventDefault: () => {
        evento.defaultPrevented = true;
      },
    };
    this.recibir(evento);
    return evento;
  }
}

/** Un <input>: `value` empieza en el atributo y luego es lo que escribe el lector. */
export class Entrada extends Elemento {
  private escrito: string | undefined;
  get value(): string {
    return this.escrito ?? this.atributos.get('value') ?? '';
  }
  set value(v: string) {
    this.escrito = v;
  }
}

export class Opcion extends Elemento {
  get value(): string {
    return this.atributos.get('value') ?? this.textContent;
  }
  set value(v: string) {
    this.atributos.set('value', v);
  }
}

/** Como el del navegador: poner un valor que no está entre las opciones lo deja vacío. */
export class Selector extends Elemento {
  private elegida: Opcion | null | undefined;
  get options(): Opcion[] {
    return this.elementos.filter((e) => e instanceof Opcion);
  }
  private get actual(): Opcion | undefined {
    if (this.elegida === null) return undefined;
    if (this.elegida !== undefined && this.options.includes(this.elegida)) return this.elegida;
    return this.options.find((o) => o.atributos.has('selected')) ?? this.options[0];
  }
  get value(): string {
    return this.actual?.value ?? '';
  }
  set value(v: string) {
    this.elegida = this.options.find((o) => o.value === v) ?? null;
  }
}

export function crearElemento(nombre: string): Elemento {
  if (nombre === 'select') return new Selector(nombre);
  if (nombre === 'option') return new Opcion(nombre);
  if (nombre === 'input') return new Entrada(nombre);
  return new Elemento(nombre);
}

const ENTIDADES: Readonly<Record<string, string>> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#34;': '"',
  '&#39;': "'",
};
const decodificar = (t: string) =>
  t.replace(/&(?:amp|lt|gt|quot|#34|#39);/g, (e) => ENTIDADES[e] ?? e);

/** Lee el HTML bien formado que pinta un componente (sin <script>). */
export function leerHtml(html: string): Elemento {
  const raiz = new Elemento('#raiz');
  let actual = raiz;
  const limpio = html.replace(/<!--[\s\S]*?-->|<!doctype[^>]*>|<script[\s\S]*?<\/script>/gi, '');
  for (const [, cierre, nombre = '', atributos = '', solo, texto] of limpio.matchAll(
    /<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g,
  )) {
    if (texto !== undefined) {
      actual.append(decodificar(texto));
      continue;
    }
    if (cierre === '/') {
      if (actual.nombre !== nombre || actual.padre === null) {
        throw new Error(`Cierre inesperado: </${nombre}>.`);
      }
      actual = actual.padre;
      continue;
    }
    const e = crearElemento(nombre);
    for (const [, n = '', v = ''] of atributos.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) {
      e.setAttribute(n, decodificar(v));
    }
    actual.append(e);
    if (solo !== '/' && nombre !== 'input' && nombre !== 'link') actual = e;
  }
  if (actual !== raiz) throw new Error(`Falta cerrar <${actual.nombre}>.`);
  return raiz;
}

// Plugin codigo-cpp: color de los bloques ```cpp del Markdown/MDX con el
// tokenizador propio y clases (sin style), y registro cerrado de lenguajes.

import { describe, expect, it, vi } from 'vitest';
import {
  codigoCpp,
  esLenguajeCodigo,
  lenguajeDeClase,
  nodosDeCodigoCpp,
} from '../src/integraciones/codigo-cpp.ts';
import { CLASE_TOKEN } from '../src/lib/tokenizador-cpp.ts';

const CLASES = new Set(Object.values(CLASE_TOKEN));

type Nodo = ReturnType<typeof nodosDeCodigoCpp>[number];
const texto = (nodos: readonly Nodo[]) =>
  nodos.map((n) => (n.type === 'text' ? n.value : n.children[0].value)).join('');
type Span = Extract<Nodo, { type: 'element' }>;
const spans = (nodos: readonly Nodo[]) => nodos.filter((n): n is Span => n.type === 'element');

describe('lenguajeDeClase', () => {
  it('lee el lenguaje de la clase del <code>, como lista o como texto', () => {
    expect(lenguajeDeClase(['language-cpp'])).toBe('cpp');
    expect(lenguajeDeClase('language-text')).toBe('text');
    expect(lenguajeDeClase(['otra', 'language-python'])).toBe('python');
    expect(lenguajeDeClase([1, 'language-cpp'])).toBe('cpp');
  });

  it('sin clase de lenguaje devuelve null', () => {
    expect(lenguajeDeClase(undefined)).toBeNull();
    expect(lenguajeDeClase(['otra'])).toBeNull();
    expect(lenguajeDeClase(42)).toBeNull();
  });

  it('solo admite cpp y text', () => {
    expect(esLenguajeCodigo('cpp')).toBe(true);
    expect(esLenguajeCodigo('text')).toBe(true);
    expect(esLenguajeCodigo('c++')).toBe(false);
    expect(esLenguajeCodigo('js')).toBe(false);
    expect(esLenguajeCodigo(null)).toBe(false);
  });
});

describe('nodosDeCodigoCpp', () => {
  const codigo = '#include <iostream>\nint main() {\n    int n = 5; // cinco\n    return 0;\n}\n';
  const nodos = nodosDeCodigoCpp(codigo);

  it('conserva el texto exacto (concatenar devuelve el original)', () => {
    expect(texto(nodos)).toBe(codigo);
  });

  it('pinta con las clases del tokenizador y nada más', () => {
    const usadas = spans(nodos).map((n) => n.properties.className);
    expect(usadas.length).toBeGreaterThan(0);
    for (const clases of usadas) {
      expect(clases).toHaveLength(1);
      expect(CLASES.has(clases[0] ?? '')).toBe(true);
    }
    const porClase = (c: string) =>
      spans(nodos)
        .filter((n) => n.properties.className[0] === c)
        .map((n) => n.children[0].value);
    expect(porClase('c-preprocessor').join('')).toContain('#include');
    expect(porClase('c-number')).toContain('5');
    expect(porClase('c-comment')).toContain('// cinco');
  });

  it('solo crea <span> con clase y texto: sin style ni otros atributos', () => {
    for (const n of spans(nodos)) {
      expect(n.tagName).toBe('span');
      expect(Object.keys(n.properties)).toEqual(['className']);
    }
  });

  it('el HTML del código queda como texto (lo escapa el procesador)', () => {
    const hostil = '<script>alert(1)</script>\n<img src=x onerror=alert(1)> "\u202E" &amp;';
    const resultado = nodosDeCodigoCpp(hostil);
    expect(texto(resultado)).toBe(hostil);
    for (const n of spans(resultado)) expect(n.tagName).toBe('span');
  });

  it('un bloque vacío no produce nodos', () => {
    expect(nodosDeCodigoCpp('')).toEqual([]);
  });
});

describe('plugin codigo-cpp', () => {
  const visitar = codigoCpp.element.visit as unknown as (nodo: unknown, ctx: unknown) => void;
  const contexto = (padre: unknown, contenido = 'int a = 1;\n') => ({
    parent: () => padre,
    textContent: () => contenido,
    setField: vi.fn(),
    fileURL: new URL('file:///C:/repo/src/content/unidades/u.mdx'),
  });
  const pre = { type: 'element', tagName: 'pre' };
  const codigo = (className: unknown) => ({
    type: 'element',
    tagName: 'code',
    properties: { className },
  });

  it('solo mira los <code>', () => {
    expect(codigoCpp.element.filter).toEqual(['code']);
  });

  it('da color a un bloque cpp', () => {
    const ctx = contexto(pre);
    visitar(codigo(['language-cpp']), ctx);
    expect(ctx.setField).toHaveBeenCalledTimes(1);
    expect(ctx.setField).toHaveBeenCalledWith(
      expect.anything(),
      'children',
      nodosDeCodigoCpp('int a = 1;\n'),
    );
  });

  it('deja un bloque text tal cual', () => {
    const ctx = contexto(pre);
    visitar(codigo(['language-text']), ctx);
    expect(ctx.setField).not.toHaveBeenCalled();
  });

  it('no toca el código en línea (sin <pre>)', () => {
    const ctx = contexto({ type: 'element', tagName: 'p' });
    visitar(codigo(undefined), ctx);
    expect(ctx.setField).not.toHaveBeenCalled();
  });

  it('detiene el build con un lenguaje no admitido, con la ruta y la salida', () => {
    expect(() => {
      visitar(codigo(['language-js']), contexto(pre));
    }).toThrow(/u\.mdx: bloque de código con lenguaje «js»\. Escribe ```cpp o ```text/);
  });

  it('detiene el build con un bloque sin lenguaje', () => {
    expect(() => {
      visitar(codigo(undefined), contexto(pre));
    }).toThrow(/bloque de código sin lenguaje/);
  });
});

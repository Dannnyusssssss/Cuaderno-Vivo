import { describe, expect, it } from 'vitest';
import { escaparHtml } from '../src/lib/escape.ts';
import { esEnlaceExternoSeguro, unirRuta } from '../src/lib/url.ts';

// Armada en tiempo de ejecución: el lint prohíbe escribir URL javascript: literales.
const URL_JS = ['javascript', 'alert(1)'].join(':');

describe('escaparHtml', () => {
  it('escapa los caracteres con significado en HTML y atributos', () => {
    expect(escaparHtml(`<img src="x" onerror='alert(1)'>&\``)).toBe(
      '&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt;&amp;&#96;',
    );
  });

  it('deja intacto el texto normal, tildes y emojis', () => {
    expect(escaparHtml('Árbol binario: nodo → hijo 😀')).toBe('Árbol binario: nodo → hijo 😀');
  });

  it('escapa también el & de una entidad ya escrita (se aplica una sola vez)', () => {
    expect(escaparHtml('&amp;')).toBe('&amp;amp;');
  });
});

describe('unirRuta', () => {
  const BASE = '/Cuaderno-Vivo/';

  it.each([
    ['', '/Cuaderno-Vivo/'],
    ['materias/estructura-de-datos/', '/Cuaderno-Vivo/materias/estructura-de-datos/'],
    ['/repaso/', '/Cuaderno-Vivo/repaso/'],
    ['favicon.svg', '/Cuaderno-Vivo/favicon.svg'],
  ])('une «%s»', (ruta, esperado) => {
    expect(unirRuta(BASE, ruta)).toBe(esperado);
  });

  it('acepta una base sin barra final', () => {
    expect(unirRuta('/Cuaderno-Vivo', 'repaso/')).toBe('/Cuaderno-Vivo/repaso/');
  });

  it.each([
    'https://sitio-ajeno.com/',
    '//sitio-ajeno.com/',
    URL_JS,
    'data:text/html,x',
    '../secreto',
    'materias/../../x',
    'a//b',
    'a\\b',
    'a b',
    '<script>',
    'repaso?x=1',
  ])('rechaza «%s»', (ruta) => {
    expect(() => unirRuta(BASE, ruta)).toThrow(/Ruta interna inválida/);
  });
});

describe('esEnlaceExternoSeguro', () => {
  it.each([
    ['https://es.wikipedia.org/wiki/Pila', true],
    ['http://ejemplo.com/', false],
    [URL_JS, false],
    ['data:text/html,x', false],
    // Armada en dos partes para que check-secrets no la tome por una credencial real.
    ['https://usuario:' + 'clave@ejemplo.com/', false],
    ['//ejemplo.com/', false],
    ['no es una url', false],
  ])('%s → %s', (url, esperado) => {
    expect(esEnlaceExternoSeguro(url)).toBe(esperado);
  });
});

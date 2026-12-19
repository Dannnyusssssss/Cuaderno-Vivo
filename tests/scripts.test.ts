import { describe, expect, it } from 'vitest';
import {
  MARCADOR_PENDIENTE,
  cargasExternasCss,
  cargasExternasHtml,
  cargasExternasJs,
  esUrlExterna,
  etiquetas,
  hijosDirectos,
} from '../scripts/lib/dist.ts';
import {
  buscarSecretos,
  decodificarTexto,
  esArchivoProhibido,
  esBinarioConocido,
} from '../scripts/lib/secretos.ts';

// Los secretos de prueba se arman en tiempo de ejecución para que este archivo
// no contenga ninguno literal (check-secrets también lo revisa).
const repetir = (c: string, n: number) => c.repeat(n);
const FALSOS: [string, string][] = [
  ['clave privada', ['-----BEGIN', 'PRIVATE', 'KEY-----'].join(' ')],
  ['clave de acceso de AWS', `AKIA${repetir('Q', 16)}`],
  ['token de GitHub', `ghp_${repetir('a1', 18)}`],
  ['token de GitHub (fine-grained)', `github_pat_${repetir('b2', 33)}`],
  ['token de Slack', `xoxb-${repetir('1', 12)}-abc`],
  ['clave de API de Google', `AIza${repetir('c', 35)}`],
  ['clave secreta de Stripe', `sk_live_${repetir('d', 24)}`],
  ['clave de API con prefijo sk-', `sk-${repetir('e', 40)}`],
  ['token de npm', `npm_${repetir('f', 36)}`],
  ['JWT', `eyJ${repetir('g', 20)}.eyJ${repetir('h', 20)}.${repetir('i', 20)}`],
  ['asignación de secreto', `const api_key = "${repetir('j', 20)}";`],
  ['asignación de secreto', `"password": "${repetir('k', 16)}"`],
  ['URL con credenciales', `https://usuario:${repetir('l', 10)}@ejemplo.com/`],
  ['asignación de secreto', `AWS_SECRET_ACCESS_KEY = "${repetir('m', 40)}"`],
  ['asignación de secreto', `DB_PASSWORD="${repetir('n', 16)}"`],
  ['asignación de secreto', `MY_SECRET: "${repetir('o', 16)}"`],
  ['asignación de secreto', `GITHUB_TOKEN='${repetir('p', 16)}'`],
  ['clave de API de Google', `AIza${repetir('c', 34)}-`],
  ['clave de API con prefijo sk-', `sk-${repetir('e', 39)}-`],
  // Sin comillas, como en un archivo de entorno, YAML o INI.
  ['asignación de secreto', `password: hunter2${repetir('h', 8)}`],
  ['asignación de secreto', `SECRET_KEY=${repetir('a1', 10)}`],
  ['asignación de secreto', `DB_PASSWORD = ${repetir('z9', 8)}  `],
  ['asignación de secreto', `api_key: ${repetir('Qw3', 6)}\r`],
  ['secreto de cliente OAuth de Google', `GOCSPX-${repetir('q', 28)}`],
  ['token de GitLab', `glpat-${repetir('r', 20)}`],
];

describe('buscarSecretos', () => {
  it.each(FALSOS)('detecta %s', (tipo, texto) => {
    expect(buscarSecretos(`linea uno\n${texto}\n`)).toContainEqual({ linea: 2, tipo });
  });

  it.each([
    'const tokenizador = crearTokenizador();',
    '| Token | Valor | Uso |',
    'password: string;',
    '"integrity": "sha512-abc"',
    'https://dannnyusssssss.github.io/Cuaderno-Vivo/',
    'token = obtenerToken()',
    'readonly token: TokenDeAccesoLargo;',
    'password: leerClaveDelEntorno(clave1)',
    'GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}',
    'token === tokenAnterior2024',
    'const secreto = 12345678901234;',
  ])('no da falsos positivos con «%s»', (texto) => {
    expect(buscarSecretos(texto)).toEqual([]);
  });

  // Entradas adversas que empiezan cada patrón y no lo completan.
  it.each([
    ['JWT', 'eyJ' + 'a'.repeat(100_000)],
    ['Slack', ('xoxb-' + 'a'.repeat(240) + '-').repeat(400)],
    ['asignación', ('token="' + 'a'.repeat(511)).repeat(200)],
    ['asignación con prefijo', ('MY_SECRET_' + 'a'.repeat(30) + '=').repeat(2000)],
    ['URL con credenciales', ('https://' + 'a'.repeat(60) + ':').repeat(2000)],
    ['clave privada', '-----BEGIN '.repeat(20_000)],
  ])('no tarda con una entrada adversa (%s)', (_nombre, texto) => {
    const inicio = performance.now();
    buscarSecretos(texto);
    expect(performance.now() - inicio).toBeLessThan(500);
  });
});

describe('esArchivoProhibido', () => {
  it.each([
    '.env',
    '.env.local',
    'config/.env.production',
    'clave.pem',
    'a.key',
    'credentials.json',
    'service-account-x.json',
  ])('prohíbe %s', (ruta) => {
    expect(esArchivoProhibido(ruta)).toBe(true);
  });
  it.each(['id_ecdsa', '.ssh/id_dsa', 'id_ed25519_sk', 'ID_RSA'])(
    'prohíbe la clave SSH %s',
    (ruta) => {
      expect(esArchivoProhibido(ruta)).toBe(true);
    },
  );
  it.each(['.env.example', 'src/lib/storage.ts', 'keyboard.ts', 'package.json', 'id_rsa.pub'])(
    'permite %s',
    (ruta) => {
      expect(esArchivoProhibido(ruta)).toBe(false);
    },
  );
});

describe('lectura de archivos para buscar secretos', () => {
  const token = `ghp_${repetir('a1', 18)}`;
  const tipo = 'token de GitHub';

  it.each([
    ['UTF-16 LE con BOM', Buffer.from(`\uFEFFx = 1\n${token}\n`, 'utf16le')],
    ['UTF-16 LE sin BOM', Buffer.from(`x = 1\n${token}\n`, 'utf16le')],
    ['UTF-16 BE con BOM', Buffer.from(`\uFEFFx = 1\n${token}\n`, 'utf16le').swap16()],
    ['UTF-8', Buffer.from(`x = 1\n${token}\n`, 'utf8')],
  ])('lee %s y encuentra el secreto', (_nombre, bytes) => {
    const texto = decodificarTexto(bytes);
    expect(texto).not.toBeNull();
    expect(buscarSecretos(texto ?? '')).toContainEqual({ linea: 2, tipo });
  });

  it('un binario de verdad no se toma por texto', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49]);
    expect(decodificarTexto(png)).toBeNull();
  });

  it('solo imágenes y fuentes se saltan sin leer', () => {
    for (const ruta of ['a.jpg', 'b.JPEG', 'c.woff2', 'd.avif', 'e.png']) {
      expect(esBinarioConocido(ruta)).toBe(true);
    }
    for (const ruta of ['a.bin', 'b.pdf', 'c.zip', 'claves', 'd.txt']) {
      expect(esBinarioConocido(ruta)).toBe(false);
    }
  });
});

describe('análisis de dist/', () => {
  it('lee etiquetas con atributos entre comillas, sin comillas y sin valor', () => {
    const [etq] = etiquetas('<script type=module src="/a.js" defer>');
    expect(etq?.nombre).toBe('script');
    expect(etq?.atributos.get('type')).toBe('module');
    expect(etq?.atributos.get('src')).toBe('/a.js');
    expect(etq?.atributos.has('defer')).toBe(true);
  });

  it('lee atributos pegados tras una comilla o separados por «/», y decodifica entidades', () => {
    const [a] = etiquetas('<img/src="https://x.com/a.png">');
    expect(a?.atributos.get('src')).toBe('https://x.com/a.png');
    const [b] = etiquetas('<img alt="a"src="https://x.com/b.png">');
    expect(b?.atributos.get('src')).toBe('https://x.com/b.png');
    const [c] = etiquetas('<IMG SRC="&#47;&#47;x.com/c.png">');
    expect(c?.nombre).toBe('img');
    expect(c?.atributos.get('src')).toBe('//x.com/c.png');
  });

  it('cierra los comentarios donde los cierra el navegador', () => {
    const nombres = (html: string) => etiquetas(html).map((e) => e.nombre);
    expect(nombres('<!----><p>')).toEqual(['p']);
    expect(nombres('<!-- <img> --!><p>')).toEqual(['p']);
    expect(nombres('<!--><p>-->')).toEqual(['p']);
    expect(nombres('<!-- a -- b --><p>')).toEqual(['p']);
    expect(nombres('<!-- sin cerrar <img>')).toEqual([]);
  });

  it('no mira etiquetas dentro de comentarios ni de <script> o <style>', () => {
    const lista = etiquetas('<!-- <img src="x"> --><script>if (a<b) { "<p>" }</script><p>');
    expect(lista.map((e) => e.nombre)).toEqual(['script', 'p']);
  });

  it('es lineal con muchas etiquetas sin cerrar', () => {
    const inicio = performance.now();
    etiquetas('<a b'.repeat(50_000));
    etiquetas('<a b="'.repeat(50_000));
    expect(performance.now() - inicio).toBeLessThan(1000);
  });

  it.each([
    ['https://cdn.ejemplo.com/x.js', true],
    ['http://ejemplo.com', true],
    ['//cdn.ejemplo.com/x.css', true],
    ['\\\\x.com/a.js', true],
    ['http:x.com/a.js', true],
    ['ht\ttps://x.com/a.js', true],
    ['https://dannnyusssssss.github.io/otro-repo/x.js', true],
    ['/otro-repo/x.js', true],
    ['ftp://x.com/a', true],
    ['/Cuaderno-Vivo/_astro/x.js', false],
    ['https://dannnyusssssss.github.io/Cuaderno-Vivo/x.js', false],
    ['_astro/x.js', false],
    ['data:image/svg+xml,x', false],
    ['#ancla', false],
  ])('esUrlExterna(%s) = %s', (url, esperado) => {
    expect(esUrlExterna(url)).toBe(esperado);
  });

  it.each([
    '<script src="https://cdn.ejemplo.com/x.js"></script>',
    '<link rel="stylesheet" href="https://fonts.ejemplo.com/css">',
    '<link rel="preconnect" href="https://fonts.ejemplo.com">',
    '<link rel="icon" href="//ejemplo.com/favicon.ico">',
    '<img src="https://ejemplo.com/a.png" alt="">',
    '<img srcset="/a.png 1x, https://ejemplo.com/b.png 2x" alt="">',
    '<iframe src="https://ejemplo.com"></iframe>',
    '<video poster="https://ejemplo.com/p.jpg"></video>',
    '<form action="https://ejemplo.com/enviar"></form>',
    '<meta http-equiv="refresh" content="0;url=https://ejemplo.com">',
    '<style>body{background:url(https://ejemplo.com/a.png)}</style>',
    '<img/src="https://x.com/a.png">',
    '<img alt="a"src="https://x.com/a.png">',
    '<svg><image href="https://x.com/a.png"/></svg>',
    '<svg><use xlink:href="https://x.com/s.svg#a"/></svg>',
    '<base href="https://x.com/">',
    '<link rel="preload" as="image" imagesrcset="https://x.com/a.png 1x">',
    '<object data="https://x.com/a.swf"></object>',
    '<embed src="https://x.com/a">',
    '<a href="/x" ping="https://x.com/rastreo">x</a>',
    '<div style="background:url(https://x.com/a.png)"></div>',
    '<style>a::before{content:"<"}body{background:url(https://x.com/a.png)}</style>',
    '<script type="module">import("https://x.com/m.js")</script>',
    '<img src="&#104;ttps://x.com/a.png">',
    // Comentarios que el navegador cierra antes de lo que parece.
    '<!--><img src="https://x.com/a.png">-->',
    '<!---><img src="https://x.com/a.png">-->',
    '<!-- a --!><img src="https://x.com/a.png">-->',
    '<iframe srcdoc="<img src=&quot;https://x.com/a.png&quot;>"></iframe>',
  ])('detecta la carga externa en %s', (html) => {
    expect(cargasExternasHtml(html).length).toBeGreaterThan(0);
  });

  it('no confunde enlaces de navegación ni recursos propios con cargas externas', () => {
    const html = [
      '<a href="https://es.wikipedia.org/wiki/Pila" rel="noopener noreferrer">Pila</a>',
      '<link rel="canonical" href="https://dannnyusssssss.github.io/Cuaderno-Vivo/">',
      '<meta property="og:url" content="https://dannnyusssssss.github.io/Cuaderno-Vivo/">',
      '<script type="module" src="/Cuaderno-Vivo/_astro/a.js"></script>',
      '<link rel="stylesheet" href="/Cuaderno-Vivo/_astro/a.css">',
      '<img src="data:image/svg+xml,%3Csvg%3E" alt="">',
    ].join('\n');
    expect(cargasExternasHtml(html)).toEqual([]);
  });

  it('detecta cargas externas en CSS y JS', () => {
    expect(cargasExternasCss('@import "https://ejemplo.com/a.css";')).toHaveLength(1);
    expect(cargasExternasCss("@font-face{src:url('//ejemplo.com/f.woff2')}")).toHaveLength(1);
    expect(cargasExternasCss('a{background:url(/Cuaderno-Vivo/x.png)}')).toEqual([]);
    expect(cargasExternasCss('@import"https://x.com/a.css";')).toHaveLength(1);
    expect(cargasExternasCss('@import url(https://x.com/a.css);')).toHaveLength(1);
    expect(cargasExternasCss('a{background:url("https://x.com/a b.png")}')).toHaveLength(1);
    expect(cargasExternasCss('a{background:url(\\68ttps://x.com/a.png)}')).toHaveLength(1);
    expect(cargasExternasCss('a{background:image-set("https://x.com/a.png" 1x)}')).toHaveLength(1);
    expect(
      cargasExternasCss('/* https://x.com/licencia */ a{font-family:"IBM Plex Sans"}'),
    ).toEqual([]);
    expect(cargasExternasJs('import("https://ejemplo.com/m.js")')).toHaveLength(1);
    expect(cargasExternasJs('import x from "https://ejemplo.com/m.js"')).toHaveLength(1);
    expect(cargasExternasJs('import x from "./m.js"; const u = "https://ejemplo.com";')).toEqual(
      [],
    );
  });

  it('el marcador de dato pendiente es el esperado', () => {
    expect(MARCADOR_PENDIENTE).toBe('[' + 'COMPLETAR');
  });
});

describe('hijosDirectos', () => {
  const hijos = (html: string, id: string) => {
    const padre = etiquetas(html).find((e) => e.atributos.get('id') === id);
    if (padre === undefined) throw new Error('sin padre');
    return hijosDirectos(html, padre).map((e) => e.atributos.get('id') ?? e.nombre);
  };

  it('solo los hijos directos, no los nietos', () => {
    const html =
      '<main><section id="t"><h2 id="a">A</h2><div id="b"><p id="nieto" data-esencial>x</p></div>' +
      '<figure id="c"><img src="i.png" alt=""><svg><path d="M0 0"/><title>t</title></svg></figure></section><p id="fuera"></p></main>';
    expect(hijos(html, 't')).toEqual(['a', 'b', 'c']);
  });

  it('salta comentarios, texto crudo y valores con «>»', () => {
    const html =
      '<section id="t"><!-- <div> --><p id="a" aria-label="primero -> segundo">a</p>' +
      '<script>if (1 < 2) { "</div>"; }</script><br><p id="b"></p></section>';
    expect(hijos(html, 't')).toEqual(['a', 'script', 'br', 'b']);
  });

  it('falla si el elemento no se cierra', () => {
    expect(() => hijos('<section id="t"><p>', 't')).toThrow(/no se cierra/);
  });
});

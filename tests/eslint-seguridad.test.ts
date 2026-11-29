import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

// Usa la configuración real del proyecto. Solo se apagan las reglas con
// información de tipos en los archivos «reales» de prueba, que no existen en
// disco. Los archivos virtuales de los <script> de un .astro
// (Componente.astro/1_1.ts) NO se tocan: así el test ve lo mismo que `npm run lint`.
const eslint = new ESLint({
  overrideConfig: [
    { ...tseslint.configs.disableTypeChecked, files: ['src/islands/**/*.ts', '**/*.astro'] },
  ],
});

// Los fragmentos de código de abajo son texto que ESLint analiza; nunca se ejecutan.
async function reglasQueFallan(codigo: string, archivo = 'src/islands/prueba.ts') {
  const [resultado] = await eslint.lintText(codigo, { filePath: archivo });
  return (resultado?.messages ?? []).map((m) => m.ruleId ?? m.message);
}

const ASTRO = 'src/components/Prueba.astro';
const enScript = (codigo: string) => `<p id="x">x</p>\n<script>\n${codigo}\n</script>\n`;

describe('ESLint prohíbe las APIs peligrosas del DOM', () => {
  const casos: [string, string, string][] = [
    ['innerHTML', "document.body.innerHTML = '<b>x</b>';", 'no-restricted-syntax'],
    ['outerHTML', "document.body.outerHTML = 'x';", 'no-restricted-syntax'],
    ['outerHTML con corchetes', "document.body['outerHTML'] = 'x';", 'no-restricted-syntax'],
    [
      'insertAdjacentHTML',
      "document.body.insertAdjacentHTML('beforeend', 'x');",
      'no-restricted-syntax',
    ],
    ['srcdoc', "document.createElement('iframe').srcdoc = 'x';", 'no-restricted-syntax'],
    ['setHTMLUnsafe', "document.body.setHTMLUnsafe('x');", 'no-restricted-syntax'],
    ['parseHTMLUnsafe', "Document.parseHTMLUnsafe('x');", 'no-restricted-syntax'],
    [
      'createContextualFragment',
      "new Range().createContextualFragment('x');",
      'no-restricted-syntax',
    ],
    ['cssText', "document.body.style.cssText = 'color: red';", 'no-restricted-syntax'],
    ['asignar style', "document.body.style = 'color: red';", 'no-restricted-syntax'],
    [
      'Object.assign con innerHTML',
      "Object.assign(document.body, { innerHTML: 'x' });",
      'no-restricted-syntax',
    ],
    [
      'clave entre comillas',
      "Object.assign(document.body, { 'outerHTML': 'x' });",
      'no-restricted-syntax',
    ],
    [
      'clave en una variable',
      "const k = 'innerHTML';\ndocument.body[k] = 'x';",
      'no-restricted-syntax',
    ],
    ['Reflect.set', "Reflect.set(document.body, 'innerHTML', 'x');", 'no-restricted-syntax'],
    ['clave en template literal', "document.body[`innerHTML`] = 'x';", 'no-restricted-syntax'],
    ['document.write', "document.write('x');", 'no-restricted-properties'],
    ['document.writeln', "document.writeln('x');", 'no-restricted-properties'],
    ['eval', "eval('1 + 1');", 'no-eval'],
    ['window.eval', "window.eval('1 + 1');", 'no-restricted-properties'],
    ['self.eval', "self.eval('1 + 1');", 'no-restricted-properties'],
    ['globalThis.eval', "globalThis.eval('1 + 1');", 'no-eval'],
    ['new Function', "new Function('return 1');", 'no-new-func'],
    ['DOMParser', 'new DOMParser();', 'no-restricted-globals'],
    ['window.DOMParser', 'new window.DOMParser();', 'no-restricted-properties'],
    [
      'setAttribute style',
      "document.body.setAttribute('style', 'color: red');",
      'no-restricted-syntax',
    ],
    [
      'setAttribute style en template literal',
      "document.body.setAttribute(`style`, 'color: red');",
      'no-restricted-syntax',
    ],
    [
      'setAttributeNS style',
      "document.body.setAttributeNS(null, 'style', 'color: red');",
      'no-restricted-syntax',
    ],
    [
      'setAttribute srcdoc',
      "document.createElement('iframe').setAttribute('srcdoc', 'x');",
      'no-restricted-syntax',
    ],
    [
      'setAttribute onclick',
      "document.body.setAttribute('onclick', 'alert(1)');",
      'no-restricted-syntax',
    ],
    ['URL javascript:', "location.href = 'javascript:alert(1)';", 'no-script-url'],
    [
      'ClientRouter',
      "import { ClientRouter } from 'astro:transitions';\nexport { ClientRouter };",
      'no-restricted-imports',
    ],
    [
      'ClientRouter con alias',
      "import { ClientRouter as CR } from 'astro:transitions';\nexport { CR };",
      'no-restricted-imports',
    ],
    [
      'astro:transitions completo',
      "import * as T from 'astro:transitions';\nexport { T };",
      'no-restricted-imports',
    ],
  ];

  it.each(casos)('rechaza %s', async (_nombre, codigo, regla) => {
    expect(await reglasQueFallan(codigo)).toContain(regla);
  });

  it('acepta el DOM seguro: createElement, textContent, clases y style.setProperty', async () => {
    const codigo = [
      "const nodo = document.createElement('p');",
      "nodo.textContent = 'Hola';",
      "nodo.setAttribute('class', 'nota');",
      "nodo.classList.add('activa');",
      "nodo.style.setProperty('--avance', '50%');",
      'document.body.append(nodo);',
      '',
    ].join('\n');
    expect(await reglasQueFallan(codigo)).toEqual([]);
  });
});

describe('ESLint revisa el código de los <script> de los componentes Astro', () => {
  it('rechaza innerHTML dentro de <script>', async () => {
    const codigo = enScript(
      "const el = document.getElementById('x');\nif (el) el.innerHTML = location.hash;",
    );
    expect(await reglasQueFallan(codigo, ASTRO)).toContain('no-restricted-syntax');
  });

  it('rechaza eval dentro de <script>', async () => {
    expect(await reglasQueFallan(enScript('eval(location.hash);'), ASTRO)).toContain('no-eval');
  });

  it('rechaza setTimeout con texto dentro de <script>', async () => {
    expect(await reglasQueFallan(enScript("setTimeout('alert(1)', 1);"), ASTRO)).toContain(
      'no-implied-eval',
    );
  });

  it('acepta un <script> seguro (Astro lo procesa y la CSP lo cubre por hash)', async () => {
    const codigo = enScript(
      "const p = document.createElement('p');\np.textContent = 'ok';\ndocument.body.append(p);",
    );
    expect(await reglasQueFallan(codigo, ASTRO)).toEqual([]);
  });
});

describe('ESLint prohíbe lo inseguro en las plantillas Astro', () => {
  it('rechaza <script is:inline>', async () => {
    const codigo = '<script is:inline>console.log(1);</script>\n';
    expect(await reglasQueFallan(codigo, ASTRO)).toContain('no-restricted-syntax');
  });

  it('rechaza <script is:inline src>', async () => {
    const codigo = '<script is:inline src="/x.js"></script>\n';
    expect(await reglasQueFallan(codigo, ASTRO)).toContain('no-restricted-syntax');
  });

  it('rechaza set:html', async () => {
    const codigo = '---\nconst html = "<b>x</b>";\n---\n<div set:html={html} />\n';
    expect(await reglasQueFallan(codigo, ASTRO)).toContain('astro/no-set-html-directive');
  });

  it('rechaza set:html en un Fragment', async () => {
    const codigo = '---\nconst html = "<b>x</b>";\n---\n<Fragment set:html={html} />\n';
    expect(await reglasQueFallan(codigo, ASTRO)).toContain('astro/no-set-html-directive');
  });
});

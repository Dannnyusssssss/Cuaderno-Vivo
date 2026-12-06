// Conversor de notación del build: `*(a + i)` ↔ `a[i]`.

import { describe, expect, it } from 'vitest';
import { leerArchivo, leerMeta, listarEjercicios } from '../src/lib/ejercicios-cpp.ts';
import { tokenizar } from '../src/lib/tokenizador-cpp.ts';
import {
  aCorchetes,
  aPunteros,
  cambiaConCorchetes,
  convertirExpresiones,
  ErrorNotacion,
  TOPE_ANIDAMIENTO,
  TOPE_CARACTERES,
} from '../src/lib/notacion-cpp.ts';

describe('convertirExpresiones', () => {
  it.each([
    ['*(a + i)', 'a[i]'],
    ['int aux = *(a + i);', 'int aux = a[i];'],
    ['*(a + j) = *(a + j + 1);', 'a[j] = a[j + 1];'],
    ['int pivote = *(a + (izq + der) / 2);', 'int pivote = a[(izq + der) / 2];'],
    ['while (j >= salto && *(a + j - salto) > temp)', 'while (j >= salto && a[j - salto] > temp)'],
    ['*(*(m + i) + j) = 0;', 'm[i][j] = 0;'],
    ['(*(cubetas + d))->encolar(*(a + i));', 'cubetas[d]->encolar(a[i]);'],
    ['while (!(*(cubetas + k))->estaVacia()) {', 'while (!cubetas[k]->estaVacia()) {'],
    ['delete *(cubetas + k);', 'delete cubetas[k];'],
    ['return *(datos + i);', 'return datos[i];'],
    ['*(datos + i) = *(o.datos + i);', 'datos[i] = o.datos[i];'],
    ['*(this->datos + i) = v;', 'this->datos[i] = v;'],
    ['Nodo* aux = *(tabla + hash(x));', 'Nodo* aux = tabla[hash(x)];'],
    ['if (i < n) *(a + i) = 0;', 'if (i < n) a[i] = 0;'],
    ['cin >> *(a + i);', 'cin >> a[i];'],
    ['x = y * *(a + i);', 'x = y * a[i];'],
    ['++*(a + i);', '++a[i];'],
    ['x = -*(a + i);', 'x = -a[i];'],
    ['*(a+i) = 1;', 'a[i] = 1;'],
    ['x = *(a[0] + i);', 'x = a[0][i];'],
  ])('%s → %s', (entrada, salida) => {
    expect(convertirExpresiones(entrada)).toBe(salida);
  });

  it.each([
    ['*(p) = 1;', 'sin desplazamiento'],
    ['*(a - 1) = 1;', 'resta'],
    ['x = *(a + i ? 1 : 2);', 'operador de menor precedencia'],
    ['x = *(a + i, b);', 'coma'],
    ['x = b *(a + i);', 'multiplicación tras un nombre'],
    ['x = f(y) *(a + i);', 'multiplicación tras una llamada'],
    ['x = v[0] *(a + i);', 'multiplicación tras un índice'],
    ['x = n++ *(a + i);', 'multiplicación tras un incremento'],
    ['x = 2 *(a + i);', 'multiplicación tras un número'],
    ['x = *(a++ + i);', 'la base no es un nombre solo'],
    ['x = *(new int + 1);', 'la base es una palabra reservada'],
    ['x = *(3 + a);', 'la base es un número'],
    ['x = *(a[0 + i);', 'un índice sin cerrar en la base'],
    ['cout << "*(a + i)";', 'dentro de una cadena'],
    ["char c = '*';", 'un carácter'],
    ['x = 1; // *(a + i)', 'dentro de un comentario de línea'],
    ['/* *(a + i) */ x = 1;', 'dentro de un comentario de bloque'],
    ['y = f(a[i])->x;', 'paréntesis de una llamada antes de ->'],
    ['x = *(a + i)->dato;', 'la flecha se aplica antes que el *'],
    ['x = *(a + i) ->dato;', 'la flecha, con espacio'],
    ['x = *(a + i).dato;', 'el punto se aplica antes que el *'],
    ['x = *(a + i)[0];', 'el índice se aplica antes que el *'],
    ['x = *(f + i)(2);', 'la llamada se aplica antes que el *'],
  ])('no convierte: %s (%s)', (entrada) => {
    expect(convertirExpresiones(entrada)).toBe(entrada);
  });

  it('quita los paréntesis de agrupar antes de ->, no los de una llamada', () => {
    expect(convertirExpresiones('x = (a[i])->dato;')).toBe('x = a[i]->dato;');
    expect(convertirExpresiones('x = (m[i][j])->dato;')).toBe('x = m[i][j]->dato;');
    expect(convertirExpresiones('x = (a[i] + 1)->dato;')).toBe('x = (a[i] + 1)->dato;');
  });

  it('no pierde ni agrega saltos de línea', () => {
    const codigo = 'int x = *(a +\n i);\n/* uno\ndos */ y = *(b + j);\n';
    const convertido = convertirExpresiones(codigo);
    expect(convertido.split('\n')).toHaveLength(codigo.split('\n').length);
    expect(convertido).toBe('int x = a[\n i];\n/* uno\ndos */ y = b[j];\n');
  });

  it('un «*(» sin cerrar, un texto enorme o un anidamiento excesivo son ErrorNotacion', () => {
    expect(() => convertirExpresiones('x = *(a + i;')).toThrow(ErrorNotacion);
    expect(() => convertirExpresiones('x'.repeat(TOPE_CARACTERES + 1))).toThrow(ErrorNotacion);
    const profundo = `${'*('.repeat(TOPE_ANIDAMIENTO + 2)}a${')'.repeat(TOPE_ANIDAMIENTO + 2)}`;
    expect(() => convertirExpresiones(profundo)).toThrow(ErrorNotacion);
  });

  it('el anidamiento justo en el tope se convierte', () => {
    const anidado = `${'*('.repeat(TOPE_ANIDAMIENTO)}m${' + i)'.repeat(TOPE_ANIDAMIENTO)}`;
    expect(convertirExpresiones(anidado)).toBe(`m${'[i]'.repeat(TOPE_ANIDAMIENTO)}`);
  });

  it('un texto largo sin paréntesis es lineal (no se cuelga)', () => {
    const largo = '*(a + i) = 0; '.repeat(10_000);
    const inicio = performance.now();
    expect(convertirExpresiones(largo)).toBe('a[i] = 0; '.repeat(10_000));
    expect(performance.now() - inicio).toBeLessThan(2000);
  });
});

describe('aPunteros (comentarios de equivalencia)', () => {
  it.each([
    ['a[i]', '*(a + i)'],
    ['a[j + 1]', '*(a + j + 1)'],
    ['int pivote = a[(izq + der) / 2];', 'int pivote = *(a + (izq + der) / 2);'],
    ['m[i][j]', '*(*(m + i) + j)'],
    ['cubetas[d]->encolar(a[i]);', '(*(cubetas + d))->encolar(*(a + i));'],
    ['!cubetas[k]->estaVacia()', '!(*(cubetas + k))->estaVacia()'],
    ['datos[i] = o.datos[i];', '*(datos + i) = *(o.datos + i);'],
    ['this->datos[i] = v;', '*(this->datos + i) = v;'],
    ['Nodo* aux = tabla[hash(x)];', 'Nodo* aux = *(tabla + hash(x));'],
    ['cout << "a[i]";', 'cout << "a[i]";'],
  ])('%s → %s', (entrada, salida) => {
    expect(aPunteros(entrada)).toBe(salida);
  });

  it('ida y vuelta: convertir a corchetes y volver da lo mismo', () => {
    for (const expresion of [
      '*(a + i)',
      '*(a + j - salto) > temp',
      '*(*(m + i) + j)',
      '(*(cubetas + d))->encolar(*(a + i));',
      '*(datos + i) = *(o.datos + i);',
    ]) {
      expect(aPunteros(convertirExpresiones(expresion))).toBe(expresion);
    }
  });
});

describe('aCorchetes (archivo entero)', () => {
  it('convierte el código y pasa el comentario a punteros con el // en la misma columna', () => {
    const codigo = [
      '        int aux = *(a + i);               // int aux = a[i];',
      '        *(a + i) = *(a + j);              // a[i] = a[j];',
      '        if (*(a + i) == x)                // a[i] == x',
      '            return i;',
    ].join('\n');
    const lineas = aCorchetes(codigo).split('\n');
    expect(lineas).toEqual([
      '        int aux = a[i];                   // int aux = *(a + i);',
      '        a[i] = a[j];                      // *(a + i) = *(a + j);',
      '        if (a[i] == x)                    // *(a + i) == x',
      '            return i;',
    ]);
    const columna = (linea: string) => linea.indexOf('//');
    expect(columna(lineas[0] ?? '')).toBe(columna(codigo.split('\n')[0] ?? ''));
  });

  it('un comentario que no es de equivalencia queda igual', () => {
    expect(aCorchetes('cout << *(a + i) << " "; // muestra el dato')).toBe(
      'cout << a[i] << " "; // muestra el dato',
    );
  });

  it('un comentario de equivalencia equivocado detiene el build con su línea', () => {
    const codigo = 'int x;\n*(a + i) = 0;   // a[j] = 0;';
    expect(() => aCorchetes(codigo)).toThrow(ErrorNotacion);
    expect(() => aCorchetes(codigo)).toThrow(/línea 2/);
    // Solo se ignoran los espacios: una letra de más o de menos es un error.
    expect(() => aCorchetes('*(as + i) = 0;   // a[i] = 0;')).toThrow(ErrorNotacion);
    expect(aCorchetes('*(a + i) = 0;   // a[i]=0;')).toBe('a[i] = 0;       // *(a + i)=0;');
  });

  it('si el código no cambia, devuelve el mismo texto', () => {
    const codigo = 'Nodo* n = new Nodo(1); // a[i] es otra cosa\n';
    expect(aCorchetes(codigo)).toBe(codigo);
    expect(cambiaConCorchetes(codigo)).toBe(false);
  });

  it('cada archivo real se convierte sin error y conserva sus líneas', () => {
    const ejercicios = listarEjercicios();
    expect(ejercicios.length).toBeGreaterThan(0);
    for (const ruta of ejercicios) {
      for (const archivo of leerMeta(ruta).archivos) {
        const codigo = leerArchivo(ruta, archivo);
        const corchetes = aCorchetes(codigo);
        expect(corchetes.split('\n'), `${ruta}/${archivo}`).toHaveLength(codigo.split('\n').length);
        // En el código no queda ningún *(…); la forma con punteros pasa al comentario.
        const sinComentarios = tokenizar(corchetes)
          .filter((t) => t.tipo !== 'comentario')
          .map((t) => t.texto)
          .join('')
          // «operator*(» es el nombre del operador, no una desreferencia.
          .replace(/operator\s*\*\s*\(/g, '');
        expect(sinComentarios.includes('*('), `${ruta}/${archivo}`).toBe(false);
      }
    }
  });
});

// Estudio de Ordenamiento.cpp (ejercicio ordenamiento, Unidad 2.1): los seis
// métodos, cada uno partido en los pasos de su receta. La teoría de cada subtema
// enlaza las líneas de su método. Cada línea guarda su texto: si el archivo
// cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_ORDENAMIENTO_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-1-ordenacion-interna/ordenamiento',
  archivo: 'Ordenamiento.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include "Ordenamiento.h"' },
        { n: 2, texto: '#include "Cola.h"' },
      ],
      tipo: 'directiva',
      corta:
        'La declaración de la clase y la de `Cola`: distribución y radix crean colas dentro de sus métodos, así que este archivo la necesita.',
      mas: {
        porque:
          '`Ordenamiento.h` no incluye `Cola.h`: ninguna firma de la clase nombra una cola, que solo se usa por dentro, aquí en el `.cpp`. Por eso el diagrama de clases no dibuja la dependencia de `Ordenamiento` hacia `Cola` (2.1.5).',
      },
    },
    {
      lineas: [
        { n: 4, texto: 'void Ordenamiento::intercambio(int* a, int n) {' },
        { n: 12, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Recibe la dirección de la primera celda y cuántas hay: con `*(a + i)` llega a cualquiera. No devuelve nada: ordena el mismo arreglo que le pasan.',
      mas: {
        memoria:
          '`a` es una copia del puntero, pero apunta al arreglo de `main`: lo que se escribe en `*(a + i)` cambia ese arreglo. No se crea otro arreglo: la memoria extra es O(1), solo `i`, `j` y `aux`.',
      },
    },
    {
      lineas: [{ n: 5, texto: '    for (int i = 0; i < n - 1; i++)' }],
      tipo: 'sentencia',
      corta:
        '`i` es la posición que se va a fijar, de 0 a n - 2: el último queda solo y ya está en su sitio. Por eso `i < n - 1`.',
    },
    {
      lineas: [{ n: 6, texto: '        for (int j = i + 1; j < n; j++)' }],
      tipo: 'sentencia',
      corta:
        '`j` visita a todos los que están a la derecha de `i`: siempre arranca un paso adelante, en `i + 1`, y llega hasta n - 1.',
      mas: {
        error:
          'Con `j = 0`, `j` vuelve a pasar por las posiciones ya fijas y deshace el orden: con 3 1 2, en la vuelta de i = 1 el 3 regresa a la posición 0.',
      },
    },
    {
      lineas: [
        { n: 7, texto: '            if (*(a + i) > *(a + j)) { // a[i] > a[j]' },
        { n: 11, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si el de la posición fija es mayor que el que visita, están al revés y se cambian. Con `>`, queda de menor a mayor.',
      mas: {
        error:
          'Con `<` se ordena de mayor a menor sin darte cuenta. Y sin paréntesis, `*a + i` suma i al valor de la primera celda: no es `*(a + i)`.',
      },
    },
    {
      lineas: [
        { n: 8, texto: '                int aux = *(a + i); // int aux = a[i];' },
        { n: 9, texto: '                *(a + i) = *(a + j); // a[i] = a[j];' },
        { n: 10, texto: '                *(a + j) = aux; // a[j] = aux;' },
      ],
      tipo: 'sentencia',
      corta: 'El intercambio en tres líneas con `aux`: guardar, copiar, soltar.',
      mas: {
        error:
          'Sin `aux`, `a[i] = a[j]; a[j] = a[i];` deja el mismo valor en las dos celdas: el de `a[i]` se perdió en la primera línea.',
      },
    },
    {
      lineas: [
        { n: 14, texto: 'void Ordenamiento::burbuja(int* a, int n) {' },
        { n: 26, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Los mismos parámetros que intercambio. Compara vecinos y lleva una bandera que la deja parar antes si el arreglo ya quedó ordenado.',
    },
    {
      lineas: [{ n: 15, texto: '    bool cambio = true;' }],
      tipo: 'sentencia',
      corta: 'La bandera arranca en `true` para que entre a la primera pasada.',
    },
    {
      lineas: [
        { n: 16, texto: '    for (int p = 0; p < n - 1 && cambio; p++) {' },
        { n: 25, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Una pasada por vuelta, como mucho n - 1, y solo mientras la anterior haya cambiado algo: las dos condiciones van juntas con `&&`.',
      mas: {
        como: '`p` cuenta las pasadas hechas: al terminar la pasada `p`, los `p + 1` mayores ya están al final, en su sitio.',
      },
    },
    {
      lineas: [{ n: 17, texto: '        cambio = false;' }],
      tipo: 'sentencia',
      corta:
        'Al empezar cada pasada, la bandera baja: si nadie se mueve en esta pasada, el `for` no da otra vuelta.',
      mas: {
        error:
          'Sin reiniciarla, `cambio` queda en `true` desde la primera pasada y la bandera ya no ahorra nada: siempre hace las n - 1 pasadas.',
      },
    },
    {
      lineas: [{ n: 18, texto: '        for (int j = 0; j < n - 1 - p; j++)' }],
      tipo: 'sentencia',
      corta:
        '`j < n - 1 - p`: el `- 1` porque se mira `a[j + 1]`; el `- p` porque los últimos p ya están en su sitio.',
      mas: {
        error:
          'Con `j < n - p`, en la primera pasada `j` llega a n - 1 y `*(a + j + 1)` lee `a[n]`, fuera del arreglo.',
      },
    },
    {
      lineas: [
        { n: 19, texto: '            if (*(a + j) > *(a + j + 1)) { // a[j] > a[j + 1]' },
        { n: 24, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        'Compara vecinos: `a[j]` con `a[j + 1]`. Con `>` estricto, dos iguales no se cambian: por eso burbuja es estable.',
      mas: {
        error:
          'Comparar `a[j]` con `a[j + 2]` salta al vecino: los pares que quedan en medio nunca se comparan.',
      },
    },
    {
      lineas: [
        { n: 20, texto: '                int aux = *(a + j); // int aux = a[j];' },
        { n: 21, texto: '                *(a + j) = *(a + j + 1); // a[j] = a[j + 1];' },
        { n: 22, texto: '                *(a + j + 1) = aux; // a[j + 1] = aux;' },
      ],
      tipo: 'sentencia',
      corta: 'El mismo intercambio con `aux`, ahora entre dos vecinos.',
    },
    {
      lineas: [{ n: 23, texto: '                cambio = true;' }],
      tipo: 'sentencia',
      corta: 'Hubo un cambio: la bandera sube. Va dentro del `if`, justo después del intercambio.',
      mas: {
        error:
          'Fuera del `if`, `cambio` se pone en `true` en cada comparación y la bandera nunca deja parar antes.',
      },
    },
    {
      lineas: [
        { n: 28, texto: 'void Ordenamiento::quicksort(int* a, int izq, int der) {' },
        { n: 44, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Ordena solo el tramo de `izq` a `der`: las posiciones de su primera y de su última celda, no un tamaño. Se llama a sí misma con cada lado.',
    },
    {
      lineas: [{ n: 29, texto: '    int i = izq, j = der;' }],
      tipo: 'sentencia',
      corta: 'Los dos dedos: `i` empieza en la izquierda del tramo y `j` en la derecha.',
    },
    {
      lineas: [
        {
          n: 30,
          texto: '    int pivote = *(a + (izq + der) / 2); // int pivote = a[(izq + der) / 2];',
        },
      ],
      tipo: 'sentencia',
      corta:
        'Guarda el VALOR de la celda del medio del tramo, no su posición: con los intercambios, el pivote puede cambiar de celda.',
      mas: {
        error:
          'Si guardas la posición, `int p = (izq + der) / 2;`, y comparas con `*(a + p)`, después de un intercambio en esa celda estás comparando contra otro número.',
      },
    },
    {
      lineas: [
        { n: 31, texto: '    do {' },
        { n: 41, texto: '    } while (i <= j);' },
      ],
      tipo: 'sentencia',
      corta:
        'La partición se repite mientras los dedos no se crucen. Es un `do`-`while`: la primera vuelta se hace siempre.',
    },
    {
      lineas: [
        { n: 32, texto: '        while (*(a + i) < pivote) i++; // while (a[i] < pivote) i++;' },
      ],
      tipo: 'sentencia',
      corta:
        '`i` salta los menores que el pivote (`<`) y se para en uno mayor o igual: un valor que está del lado equivocado.',
      mas: {
        como: 'No le hace falta `i <= der`: siempre hay algo que lo detiene dentro del tramo. En la primera vuelta, el propio pivote; después, el valor que se acaba de pasar a la derecha.',
      },
    },
    {
      lineas: [
        { n: 33, texto: '        while (*(a + j) > pivote) j--; // while (a[j] > pivote) j--;' },
      ],
      tipo: 'sentencia',
      corta: '`j` salta los mayores que el pivote (`>`) y se para en uno menor o igual.',
    },
    {
      lineas: [
        { n: 34, texto: '        if (i <= j) {' },
        { n: 40, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si los dedos no se cruzaron, cada uno está sobre un valor del lado equivocado y se cambian. Con `<=`, también cuando están en la misma celda.',
      mas: {
        error:
          'Con `if (i < j)`, cuando `i == j` los dedos no avanzan y el `while (i <= j)` repite la misma vuelta para siempre.',
      },
    },
    {
      lineas: [
        { n: 35, texto: '            int aux = *(a + i); // int aux = a[i];' },
        { n: 36, texto: '            *(a + i) = *(a + j); // a[i] = a[j];' },
        { n: 37, texto: '            *(a + j) = aux; // a[j] = aux;' },
      ],
      tipo: 'sentencia',
      corta: 'El intercambio con `aux` de los dos valores mal ubicados.',
    },
    {
      lineas: [
        { n: 38, texto: '            i++;' },
        { n: 39, texto: '            j--;' },
      ],
      tipo: 'sentencia',
      corta: 'Después de cambiar, los dos dedos avanzan: esos dos valores ya están en su lado.',
      mas: {
        error:
          'Sin `i++` y `j--`, si los dos valores son iguales al pivote, los `while` no los saltan y el `do`-`while` no termina.',
      },
    },
    {
      lineas: [
        { n: 42, texto: '    if (izq < j) quicksort(a, izq, j);' },
        { n: 43, texto: '    if (i < der) quicksort(a, i, der);' },
      ],
      tipo: 'sentencia',
      corta:
        'Al cruzarse, lo menor quedó de `izq` a `j` y lo mayor de `i` a `der`. Cada lado se ordena con una llamada, solo si tiene 2 celdas o más.',
      mas: {
        error:
          'Sin los `if`, también se llama con un lado vacío (`izq > der`): esa llamada puede leer fuera del tramo, o fuera del arreglo, y llamarse sin fin.',
        memoria:
          'Cada llamada guarda en la pila sus `izq`, `der`, `i`, `j` y `pivote`. Si el pivote parte el tramo más o menos por la mitad, la profundidad es del orden de log n; si cae siempre en un extremo, de n.',
      },
    },
    {
      lineas: [
        { n: 46, texto: 'void Ordenamiento::shellsort(int* a, int n) {' },
        { n: 57, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Inserción con saltos: primero ordena grupos de celdas lejanas entre sí y termina con salto 1, una inserción normal sobre un arreglo casi ordenado.',
    },
    {
      lineas: [{ n: 47, texto: '    for (int salto = n / 2; salto > 0; salto /= 2)' }],
      tipo: 'sentencia',
      corta:
        'El salto empieza en la mitad, `n / 2`, y se parte a la mitad hasta 1: con n = 8, los saltos son 4, 2 y 1.',
    },
    {
      lineas: [
        { n: 48, texto: '        for (int i = salto; i < n; i++) {' },
        { n: 56, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        '`i` arranca en `salto`, no en 1, y llega al final: cada celda se inserta en su grupo, entre las que están a `salto`, a dos saltos… a su izquierda.',
    },
    {
      lineas: [
        { n: 49, texto: '            int temp = *(a + i); // int temp = a[i];' },
        { n: 50, texto: '            int j = i;' },
      ],
      tipo: 'sentencia',
      corta: 'Saca el naipe: guarda `a[i]` en `temp` y deja el hueco en `j = i`.',
    },
    {
      lineas: [
        {
          n: 51,
          texto:
            '            while (j >= salto && *(a + j - salto) > temp) { // j >= salto && a[j - salto] > temp',
        },
        { n: 54, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        'Mientras haya alguien a un salto a la izquierda y sea mayor que `temp`. Primero `j >= salto`: así nunca se lee una posición negativa.',
      mas: {
        error:
          'Con el `&&` al revés, cuando `j < salto` se lee `*(a + j - salto)`, antes del arreglo. Y con `j > salto`, nunca se compara con la primera celda del grupo.',
      },
    },
    {
      lineas: [
        { n: 52, texto: '                *(a + j) = *(a + j - salto); // a[j] = a[j - salto];' },
        { n: 53, texto: '                j -= salto;' },
      ],
      tipo: 'sentencia',
      corta: 'Corre el mayor al hueco y el hueco baja un salto entero, `salto` posiciones.',
      mas: {
        error:
          'Con `j--` el hueco se sale de su grupo y se mezclan celdas que todavía no tocaba comparar.',
      },
    },
    {
      lineas: [{ n: 55, texto: '            *(a + j) = temp; // a[j] = temp;' }],
      tipo: 'sentencia',
      corta: 'Suelta el naipe en el hueco.',
      mas: {
        error:
          'Sin esta línea, el valor de `temp` se pierde y queda repetido el último que se corrió.',
      },
    },
    {
      lineas: [
        { n: 59, texto: 'void Ordenamiento::distribucion(int* a, int n, int rango) {' },
        { n: 76, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Recibe además el `rango`: los valores van de 0 a `rango - 1`. No compara: reparte cada valor en su cola y las recoge en orden.',
      mas: {
        error:
          'Un valor fuera del rango, como un 10 con `rango` 10, usa `*(cubetas + 10)`, fuera del arreglo de punteros. Por eso el `main` solo acepta valores de 0 a 9.',
      },
    },
    {
      lineas: [{ n: 60, texto: '    Cola** cubetas = new Cola*[rango];' }],
      tipo: 'sentencia',
      corta:
        'Un arreglo de `rango` punteros a `Cola`, en el heap con `new[]`, porque su tamaño llega como parámetro.',
      mas: {
        memoria:
          '`cubetas` vive en la pila del método; el arreglo de punteros y cada `Cola`, en el heap. Cada número repartido es además un `Nodo` en el heap hasta que se recoge.',
      },
    },
    {
      lineas: [
        { n: 61, texto: '    for (int k = 0; k < rango; k++)' },
        { n: 62, texto: '        *(cubetas + k) = new Cola(); // cubetas[k] = new Cola();' },
      ],
      tipo: 'sentencia',
      corta: 'Cada casilla apunta a una cola nueva y vacía: una cubeta por valor posible.',
    },
    {
      lineas: [
        { n: 63, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 66, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Repartir: recorre el arreglo de izquierda a derecha.',
    },
    {
      lineas: [
        { n: 64, texto: '        int v = *(a + i); // int v = a[i];' },
        { n: 65, texto: '        (*(cubetas + v))->encolar(v); // cubetas[v]->encolar(v);' },
      ],
      tipo: 'sentencia',
      corta:
        'El valor dice su cubeta: el `v` va a la cola número `v`. Entra por el fin, así que los iguales quedan en el orden en que llegaron.',
      mas: {
        porque:
          'Ese orden de llegada es lo que hace estable a la distribución: al recoger, dos 3 salen en el mismo orden en que estaban. Con enteros solos no se nota; importa cuando cada número lleva datos asociados.',
      },
    },
    {
      lineas: [{ n: 67, texto: '    int pos = 0;' }],
      tipo: 'sentencia',
      corta: '`pos` es el cursor de escritura: la próxima celda del arreglo que se va a llenar.',
    },
    {
      lineas: [{ n: 68, texto: '    for (int k = 0; k < rango; k++)' }],
      tipo: 'sentencia',
      corta:
        'Recoger: las cubetas de la 0 en adelante. Ese orden es el que deja el arreglo de menor a mayor.',
    },
    {
      lineas: [
        {
          n: 69,
          texto: '        while (!(*(cubetas + k))->estaVacia()) { // !cubetas[k]->estaVacia()',
        },
        { n: 72, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Vacía la cubeta entera antes de pasar a la siguiente.',
    },
    {
      lineas: [
        {
          n: 70,
          texto:
            '            *(a + pos) = (*(cubetas + k))->desencolar(); // a[pos] = cubetas[k]->desencolar();',
        },
        { n: 71, texto: '            pos++;' },
      ],
      tipo: 'sentencia',
      corta: 'Saca el del frente, lo escribe en `a[pos]` y avanza el cursor.',
      mas: {
        error: 'Sin `pos++`, todos se escriben en la celda 0 y el arreglo queda casi como estaba.',
      },
    },
    {
      lineas: [
        { n: 73, texto: '    for (int k = 0; k < rango; k++)' },
        { n: 74, texto: '        delete *(cubetas + k); // delete cubetas[k];' },
        { n: 75, texto: '    delete[] cubetas;' },
      ],
      tipo: 'sentencia',
      corta:
        'Libera cada cola con `delete` y el arreglo de punteros con `delete[]`: lo que se creó con `new[]` se libera con `delete[]`.',
      mas: {
        memoria:
          'Las colas ya están vacías, así que sus destructores no tienen nodos que liberar; pero cada objeto `Cola` ocupa heap y hay que devolverlo.',
      },
    },
    {
      lineas: [
        { n: 78, texto: 'void Ordenamiento::radix(int* a, int n) {' },
        { n: 99, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Distribución repetida, una vez por dígito: unidades, decenas, centenas… Solo para enteros mayores o iguales que 0, y al menos uno.',
    },
    {
      lineas: [
        { n: 79, texto: '    int mayor = *a; // int mayor = a[0];' },
        { n: 80, texto: '    for (int i = 1; i < n; i++)' },
        {
          n: 81,
          texto:
            '        if (*(a + i) > mayor) mayor = *(a + i); // if (a[i] > mayor) mayor = a[i];',
        },
      ],
      tipo: 'sentencia',
      corta: 'Busca el mayor: sus dígitos dicen cuántas pasadas hacen falta.',
      mas: {
        como: 'Empieza con el primero, `*a` (es decir, `a[0]`), y lo cambia por cualquiera más grande. Por eso hace falta al menos un número.',
      },
    },
    {
      lineas: [{ n: 82, texto: '    Cola* cubetas[10];' }],
      tipo: 'sentencia',
      corta:
        'Siempre 10 cubetas, una por dígito del 0 al 9. El tamaño es fijo, así que el arreglo de punteros vive en la pila, sin `new[]`.',
    },
    {
      lineas: [
        { n: 83, texto: '    for (int k = 0; k < 10; k++)' },
        { n: 84, texto: '        *(cubetas + k) = new Cola(); // cubetas[k] = new Cola();' },
      ],
      tipo: 'sentencia',
      corta: 'Cada casilla apunta a una cola nueva y vacía.',
    },
    {
      lineas: [
        { n: 85, texto: '    for (int exp = 1; mayor / exp > 0; exp *= 10) {' },
        { n: 96, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: '`exp` vale 1, 10, 100…: una pasada por dígito, mientras `mayor / exp > 0`.',
      mas: {
        error:
          'Con `mayor > 0` en vez de `mayor / exp > 0`, la condición nunca cambia y el `for` no termina. Con 802 pasan exp = 1, 10 y 100; con 1000, 802 / 1000 es 0 y para.',
      },
    },
    {
      lineas: [
        { n: 86, texto: '        for (int i = 0; i < n; i++) {' },
        { n: 89, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Repartir por el dígito de esta pasada, de izquierda a derecha.',
    },
    {
      lineas: [
        {
          n: 87,
          texto: '            int d = (*(a + i) / exp) % 10; // int d = (a[i] / exp) % 10;',
        },
      ],
      tipo: 'sentencia',
      corta:
        'El dígito: `(x / exp) % 10`. Dividir corre el número a la derecha y `% 10` se queda con la última cifra: 802 con exp = 10 da 80 % 10 = 0.',
      mas: {
        error: 'Con `*(a + i) % 10`, sin dividir entre `exp`, siempre se miran las unidades.',
      },
    },
    {
      lineas: [
        {
          n: 88,
          texto: '            (*(cubetas + d))->encolar(*(a + i)); // cubetas[d]->encolar(a[i]);',
        },
      ],
      tipo: 'sentencia',
      corta: 'Encola el número entero, no el dígito, en la cubeta de su dígito.',
    },
    {
      lineas: [{ n: 90, texto: '        int pos = 0;' }],
      tipo: 'sentencia',
      corta: 'El cursor de escritura vuelve a 0 en cada pasada.',
    },
    {
      lineas: [{ n: 91, texto: '        for (int k = 0; k < 10; k++)' }],
      tipo: 'sentencia',
      corta: 'Recoger, como en distribución: las cubetas de la 0 a la 9.',
    },
    {
      lineas: [
        {
          n: 92,
          texto: '            while (!(*(cubetas + k))->estaVacia()) { // !cubetas[k]->estaVacia()',
        },
        { n: 95, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        'Vacía la cubeta entera antes de pasar a la siguiente: si quedara alguno, se mezclaría con la pasada siguiente.',
    },
    {
      lineas: [
        {
          n: 93,
          texto:
            '                *(a + pos) = (*(cubetas + k))->desencolar(); // a[pos] = cubetas[k]->desencolar();',
        },
        { n: 94, texto: '                pos++;' },
      ],
      tipo: 'sentencia',
      corta: 'Saca el del frente, lo escribe en `a[pos]` y avanza el cursor.',
    },
    {
      lineas: [
        { n: 97, texto: '    for (int k = 0; k < 10; k++)' },
        { n: 98, texto: '        delete *(cubetas + k); // delete cubetas[k];' },
      ],
      tipo: 'sentencia',
      corta:
        'Libera las 10 colas con `delete`. No hay `delete[]`: el arreglo de punteros no se creó con `new[]`.',
    },
  ],
};

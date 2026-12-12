// Estudio de Mezcla.cpp (ejercicio mezcla, Unidad 2.2): los métodos de la
// mezcla directa y de la natural, cada uno partido en los pasos de su receta. La
// teoría de cada subtema enlaza las líneas de su método. Cada línea guarda su
// texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_MEZCLA_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-2-ordenacion-externa/mezcla',
  archivo: 'Mezcla.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <iostream>' },
        { n: 2, texto: '#include <fstream>' },
        { n: 3, texto: '#include "Mezcla.h"' },
      ],
      tipo: 'directiva',
      corta:
        '`<iostream>` para `cout`, `<fstream>` para los archivos (`ifstream` lee, `ofstream` escribe) y la declaración de la clase.',
    },
    {
      lineas: [{ n: 5, texto: 'using namespace std;' }],
      tipo: 'directiva',
      corta: 'Permite escribir `ifstream`, `ofstream` y `cout` sin `std::` delante.',
    },
    {
      lineas: [
        { n: 7, texto: 'bool Mezcla::escribirF(const int* a, int n) {' },
        { n: 13, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Guarda en F.txt los n números del arreglo, separados por un espacio. Devuelve `false` si no pudo escribir.',
      mas: {
        memoria:
          'Recibe `const int*`: lee el arreglo de `main` sin cambiarlo. Los números quedan en el disco, no en memoria: desde aquí, los métodos de la clase trabajan solo con los archivos.',
      },
    },
    {
      lineas: [{ n: 8, texto: '    ofstream f("F.txt"); // abrir para escribir vacía el archivo' }],
      tipo: 'sentencia',
      corta:
        'Abre F.txt para escribir: si no existe lo crea y, si existe, lo vacía antes de escribir. El nombre es relativo: queda en la carpeta donde corre el programa.',
      mas: {
        error:
          'Abrir con `ofstream` un archivo que todavía hay que leer lo deja vacío: los datos se pierden sin ningún aviso. Por eso F solo se abre para escribir cuando lo que tenía ya está en F1 y F2.',
      },
    },
    {
      lineas: [
        { n: 9, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 10, texto: '        f << *(a + i) << " "; // a[i]' },
        { n: 11, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Escribe cada número seguido de un espacio: así, al leer con `>>`, cada número queda separado del siguiente.',
      mas: {
        error:
          'Sin el `" "`, los números se pegan: 12 y 5 quedan escritos como 125, y al leer sale un solo número.',
      },
    },
    {
      lineas: [
        {
          n: 12,
          texto: '    return static_cast<bool>(f); // false si no se abrió o falló al escribir',
        },
      ],
      tipo: 'sentencia',
      corta:
        'Un flujo convertido a `bool` dice si todo salió bien: `false` si el archivo no se abrió o falló una escritura.',
    },
    {
      lineas: [
        { n: 15, texto: 'void Mezcla::mostrarF() const {' },
        { n: 27, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Muestra F.txt en una línea. Es `const`: lee el archivo y no cambia nada.',
    },
    {
      lineas: [{ n: 16, texto: '    ifstream f("F.txt");' }],
      tipo: 'sentencia',
      corta:
        'Abre F.txt para leer, desde el principio. Leer no cambia el archivo: se puede abrir para leer las veces que haga falta.',
    },
    {
      lineas: [
        { n: 17, texto: '    int x = 0;' },
        { n: 18, texto: '    bool primero = true;' },
      ],
      tipo: 'sentencia',
      corta: '`x` recibe cada número leído; `primero` evita el espacio antes del primero.',
    },
    {
      lineas: [
        { n: 19, texto: '    while (f >> x) {' },
        { n: 25, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Lee un número por vuelta: `f >> x` vale `true` si pudo leer y `false` al llegar al final. Es la forma de recorrer el archivo de principio a fin.',
      mas: {
        error:
          'Con `while (!f.eof())`, el final se descubre solo después de una lectura fallida: la última vuelta usa el `x` anterior y el último número sale dos veces. Se pregunta con la lectura misma: `while (f >> x)`.',
      },
    },
    {
      lineas: [
        { n: 20, texto: '        if (!primero) {' },
        { n: 21, texto: '            cout << " ";' },
        { n: 22, texto: '        }' },
        { n: 23, texto: '        cout << x;' },
        { n: 24, texto: '        primero = false;' },
      ],
      tipo: 'sentencia',
      corta: 'Un espacio antes de cada número, salvo el primero, y el número.',
    },
    {
      lineas: [{ n: 26, texto: '    cout << endl;' }],
      tipo: 'sentencia',
      corta: 'Termina la línea.',
    },
    {
      lineas: [
        { n: 29, texto: 'int Mezcla::directa(int n) {' },
        { n: 39, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'La mezcla directa: ordena F.txt y devuelve cuántas pasadas hizo. Necesita n, cuántos números hay, para saber cuándo parar.',
    },
    {
      lineas: [{ n: 30, texto: '    int pasadas = 0;' }],
      tipo: 'sentencia',
      corta: 'Cuenta las pasadas: cada pasada es repartir y mezclar una vez.',
    },
    {
      lineas: [
        { n: 31, texto: '    for (int t = 1; t < n; t *= 2) {' },
        { n: 37, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        '`t` es el tamaño de tramo: 1, 2, 4… Sigue mientras `t < n`; cuando un tramo tiene los n números, F ya está ordenado.',
      mas: {
        porque:
          'Cada pasada duplica el tamaño de los tramos ordenados. Con 8 números: t = 1, 2 y 4, tres pasadas. Con 5: t = 1, 2 y 4 (4 < 5), también tres. Son ⌈log₂ n⌉ pasadas, vengan como vengan los datos.',
        error:
          'Con `t <= n` hace una pasada de más cuando n es potencia de 2: con 8, también t = 8, que reparte todo a F1 y lo copia igual.',
      },
    },
    {
      lineas: [{ n: 32, texto: '        repartirDirecta(t);' }],
      tipo: 'sentencia',
      corta: 'Reparte F en F1 y F2 en tramos de t.',
    },
    {
      lineas: [{ n: 33, texto: '        mezclarDirecta(t);' }],
      tipo: 'sentencia',
      corta: 'Mezcla los tramos de F1 y F2 de a dos y los escribe en F, ya en tramos de 2t.',
    },
    {
      lineas: [
        { n: 34, texto: '        pasadas++;' },
        {
          n: 35,
          texto: '        cout << "Pasada " << pasadas << " (tramos de " << 2 * t << "): ";',
        },
        { n: 36, texto: '        mostrarF();' },
      ],
      tipo: 'sentencia',
      corta: 'Cuenta la pasada y muestra cómo quedó F, con el tamaño de los tramos nuevos, 2t.',
    },
    {
      lineas: [{ n: 38, texto: '    return pasadas;' }],
      tipo: 'sentencia',
      corta: 'Devuelve las pasadas: 0 con un solo número, porque el `for` ni entra.',
    },
    {
      lineas: [
        { n: 41, texto: 'void Mezcla::repartirDirecta(int t) {' },
        { n: 55, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Reparte F en F1 y F2: un tramo de t a cada archivo, por turno.',
    },
    {
      lineas: [
        { n: 42, texto: '    ifstream f("F.txt");' },
        { n: 43, texto: '    ofstream f1("F1.txt");' },
        { n: 44, texto: '    ofstream f2("F2.txt");' },
      ],
      tipo: 'sentencia',
      corta:
        'F se abre para leer; F1 y F2, para escribir: se crean o se vacían, así que lo que tenían de la pasada anterior se borra.',
      mas: {
        porque:
          'Cada `ofstream` se cierra solo al terminar el método (su destructor): ahí se termina de grabar lo escrito. Por eso repartir y mezclar son métodos separados: cuando `mezclarDirecta` abre F1 y F2 para leer, ya están completos en el disco.',
      },
    },
    {
      lineas: [
        { n: 45, texto: '    int x = 0;' },
        { n: 46, texto: '    int i = 0; // posición del valor en F' },
      ],
      tipo: 'sentencia',
      corta:
        '`x`, el número leído, e `i`, su posición en F (0, 1, 2…), que dice a qué tramo pertenece.',
    },
    {
      lineas: [
        { n: 47, texto: '    while (f >> x) {' },
        { n: 54, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Lee F de principio a fin, un número por vuelta.',
    },
    {
      lineas: [
        { n: 48, texto: '        if ((i / t) % 2 == 0) { // tramos 0, 2, 4... a F1' },
        { n: 49, texto: '            f1 << x << " ";' },
        { n: 50, texto: '        } else { // tramos 1, 3, 5... a F2' },
        { n: 51, texto: '            f2 << x << " ";' },
        { n: 52, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        '`i / t` es el número de tramo; si es par (0, 2, 4…) el número va a F1 y, si es impar, a F2.',
      mas: {
        como: 'Con t = 2: las posiciones 0 y 1 son el tramo 0 (a F1), 2 y 3 el tramo 1 (a F2), 4 y 5 el tramo 2 (a F1). La división entera agrupa de a t y `% 2` alterna.',
        error:
          'Con `i % 2` en vez de `(i / t) % 2`, reparte uno y uno en todas las pasadas: los tramos de 2 o de 4 se parten y F puede terminar desordenado.',
      },
    },
    {
      lineas: [{ n: 53, texto: '        i++;' }],
      tipo: 'sentencia',
      corta: 'Pasa a la posición siguiente de F.',
    },
    {
      lineas: [
        { n: 57, texto: 'void Mezcla::mezclarDirecta(int t) {' },
        { n: 90, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Mezcla de a dos los tramos de t de F1 y F2 y los escribe en F, en tramos de 2t.',
    },
    {
      lineas: [
        { n: 58, texto: '    ifstream f1("F1.txt");' },
        { n: 59, texto: '    ifstream f2("F2.txt");' },
        { n: 60, texto: '    ofstream f("F.txt");' },
      ],
      tipo: 'sentencia',
      corta:
        'F1 y F2 se abren para leer y F para escribir: F se vacía, pero sus números ya están todos en F1 y F2.',
    },
    {
      lineas: [
        { n: 61, texto: '    int a = 0;' },
        { n: 62, texto: '    int b = 0;' },
        {
          n: 63,
          texto: '    bool hayA = static_cast<bool>(f1 >> a); // ¿se pudo leer un valor de F1?',
        },
        { n: 64, texto: '    bool hayB = static_cast<bool>(f2 >> b);' },
      ],
      tipo: 'sentencia',
      corta:
        'Lee el primer número de cada archivo: `a` el de F1 y `b` el de F2. `hayA` y `hayB` dicen si se pudo leer, es decir, si al archivo le queda algo.',
      mas: {
        como: 'Siempre hay un número leído y esperando de cada archivo: el próximo candidato. Cuando uno se escribe en F, se lee el siguiente de su mismo archivo.',
      },
    },
    {
      lineas: [
        { n: 65, texto: '    while (hayA || hayB) {' },
        { n: 89, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Cada vuelta mezcla un par de tramos, uno de F1 y uno de F2. Sigue mientras a alguno de los dos le queden números.',
      mas: {
        porque:
          'Con `&&` pararía cuando se acaba F2, y lo que queda en F1 nunca llegaría a F. Con un número impar de tramos, el último de F1 no tiene pareja: esa vuelta solo lo copia.',
      },
    },
    {
      lineas: [
        { n: 66, texto: '        int i = 0; // cuántos van del tramo de F1' },
        { n: 67, texto: '        int j = 0; // y del tramo de F2' },
      ],
      tipo: 'sentencia',
      corta: '`i` cuenta cuántos van del tramo de F1, y `j` del de F2. Vuelven a 0 en cada par.',
    },
    {
      lineas: [
        { n: 68, texto: '        while (hayA && hayB && i < t && j < t) {' },
        { n: 78, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Compara mientras los dos tramos tengan números: hay de los dos archivos y ninguno escribió ya sus t.',
      mas: {
        error:
          'Sin `i < t && j < t`, la mezcla sigue con el tramo siguiente del mismo archivo: junta números de dos tramos distintos y F queda desordenado.',
      },
    },
    {
      lineas: [
        { n: 69, texto: '            if (a <= b) {' },
        { n: 70, texto: '                f << a << " ";' },
        { n: 71, texto: '                i++;' },
        { n: 72, texto: '                hayA = static_cast<bool>(f1 >> a);' },
      ],
      tipo: 'sentencia',
      corta: 'Si el de F1 es menor o igual, F lo escribe, se cuenta y F1 lee el siguiente.',
      mas: {
        porque:
          'Con `<=`, ante dos iguales gana el de F1, que venía antes en F: dos iguales nunca cambian de orden y la mezcla directa es estable.',
      },
    },
    {
      lineas: [
        { n: 73, texto: '            } else {' },
        { n: 74, texto: '                f << b << " ";' },
        { n: 75, texto: '                j++;' },
        { n: 76, texto: '                hayB = static_cast<bool>(f2 >> b);' },
        { n: 77, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta: 'Si no, F escribe el de F2, se cuenta y F2 lee el siguiente.',
    },
    {
      lineas: [
        { n: 79, texto: '        while (hayA && i < t) { // lo que queda del tramo de F1' },
        { n: 80, texto: '            f << a << " ";' },
        { n: 81, texto: '            i++;' },
        { n: 82, texto: '            hayA = static_cast<bool>(f1 >> a);' },
        { n: 83, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Un tramo terminó: se copia lo que queda del tramo de F1, sin comparar, hasta sus t o hasta que F1 se acabe.',
    },
    {
      lineas: [
        { n: 84, texto: '        while (hayB && j < t) { // lo que queda del tramo de F2' },
        { n: 85, texto: '            f << b << " ";' },
        { n: 86, texto: '            j++;' },
        { n: 87, texto: '            hayB = static_cast<bool>(f2 >> b);' },
        { n: 88, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Lo mismo con lo que queda del tramo de F2. Solo uno de los dos copia algo.',
      mas: {
        error:
          'Olvidar estos dos `while` deja el programa en un ciclo sin fin: cuando un archivo se acaba, el otro todavía tiene un número leído que nadie escribe, y el `while` de afuera da vueltas sin avanzar.',
      },
    },
    {
      lineas: [
        { n: 92, texto: 'int Mezcla::natural() {' },
        { n: 104, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'La mezcla natural: ordena F.txt aprovechando los tramos que ya vienen ordenados. No necesita n: para cuando queda un solo tramo.',
    },
    {
      lineas: [
        { n: 93, texto: '    int pasadas = 0;' },
        { n: 94, texto: '    int tramos = 0;' },
      ],
      tipo: 'sentencia',
      corta: 'Las pasadas y los tramos que escribió la última mezcla.',
    },
    {
      lineas: [
        { n: 95, texto: '    do {' },
        { n: 102, texto: '    } while (tramos > 1);' },
      ],
      tipo: 'sentencia',
      corta:
        'Un `do-while`: siempre hace al menos una pasada, porque solo sabe cuántos tramos hay después de mezclar. Repite mientras queden más de uno.',
      mas: {
        porque:
          'Los tramos que escribe la mezcla son los mismos que se ven al volver a leer F: cada tramo termina en un valor mayor que el primero del siguiente. Por eso la cuenta de `mezclarNatural` sirve para decidir si seguir.',
      },
    },
    {
      lineas: [{ n: 96, texto: '        repartirNatural();' }],
      tipo: 'sentencia',
      corta: 'Reparte F en F1 y F2, cambiando de archivo donde un valor baja.',
    },
    {
      lineas: [{ n: 97, texto: '        tramos = mezclarNatural();' }],
      tipo: 'sentencia',
      corta: 'Mezcla los tramos de F1 y F2 en F y guarda cuántos tramos escribió.',
    },
    {
      lineas: [
        { n: 98, texto: '        pasadas++;' },
        {
          n: 99,
          texto:
            '        cout << "Pasada " << pasadas << " (" << tramos << (tramos == 1 ? " tramo" : " tramos")',
        },
        { n: 100, texto: '             << "): ";' },
        { n: 101, texto: '        mostrarF();' },
      ],
      tipo: 'sentencia',
      corta: 'Cuenta la pasada y muestra cuántos tramos quedaron y cómo quedó F.',
    },
    {
      lineas: [{ n: 103, texto: '    return pasadas;' }],
      tipo: 'sentencia',
      corta: 'Devuelve las pasadas: 1 si F ya venía ordenado.',
    },
    {
      lineas: [
        { n: 106, texto: 'void Mezcla::repartirNatural() {' },
        { n: 126, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Reparte F en F1 y F2: los números van al mismo archivo mientras no bajen; donde uno baja, empieza otro tramo y cambia de archivo.',
    },
    {
      lineas: [
        { n: 107, texto: '    ifstream f("F.txt");' },
        { n: 108, texto: '    ofstream f1("F1.txt");' },
        { n: 109, texto: '    ofstream f2("F2.txt");' },
      ],
      tipo: 'sentencia',
      corta: 'F para leer; F1 y F2 para escribir, vacíos.',
    },
    {
      lineas: [
        { n: 110, texto: '    int x = 0;' },
        { n: 111, texto: '    int anterior = 0;' },
        { n: 112, texto: '    bool primero = true;' },
        { n: 113, texto: '    bool aF1 = true;' },
      ],
      tipo: 'sentencia',
      corta:
        '`anterior` guarda el último número leído; `primero` evita comparar el primero con nada; `aF1` dice a qué archivo va el tramo actual.',
    },
    {
      lineas: [
        { n: 114, texto: '    while (f >> x) {' },
        { n: 125, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Lee F de principio a fin, un número por vuelta.',
    },
    {
      lineas: [
        { n: 115, texto: '        if (!primero && x < anterior) { // bajó: empieza otro tramo' },
        { n: 116, texto: '            aF1 = !aF1;' },
        { n: 117, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si el número es menor que el anterior, el tramo terminó: el siguiente va al otro archivo.',
      mas: {
        porque:
          'Un tramo natural es una racha que no baja: con `x < anterior`, dos iguales seguidos quedan en el mismo tramo.',
        como: 'F1 recibe un tramo sí y uno no, pero en el archivo quedan pegados: si el último de un tramo es menor o igual que el primero del siguiente que le toca, al leer F1 se ven como uno solo. No es un fallo: la mezcla los toma juntos y queda un tramo menos.',
      },
    },
    {
      lineas: [
        { n: 118, texto: '        if (aF1) {' },
        { n: 119, texto: '            f1 << x << " ";' },
        { n: 120, texto: '        } else {' },
        { n: 121, texto: '            f2 << x << " ";' },
        { n: 122, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe el número en el archivo del tramo actual.',
    },
    {
      lineas: [
        { n: 123, texto: '        anterior = x;' },
        { n: 124, texto: '        primero = false;' },
      ],
      tipo: 'sentencia',
      corta: 'Este número pasa a ser el anterior del siguiente.',
    },
    {
      lineas: [
        { n: 128, texto: 'int Mezcla::mezclarNatural() {' },
        { n: 168, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Mezcla los tramos de F1 y F2 de a dos, tal como vienen, y devuelve cuántos tramos escribió en F.',
    },
    {
      lineas: [
        { n: 129, texto: '    ifstream f1("F1.txt");' },
        { n: 130, texto: '    ifstream f2("F2.txt");' },
        { n: 131, texto: '    ofstream f("F.txt");' },
      ],
      tipo: 'sentencia',
      corta: 'F1 y F2 para leer; F para escribir: se vacía, y sus números ya están en F1 y F2.',
    },
    {
      lineas: [
        { n: 132, texto: '    int a = 0;' },
        { n: 133, texto: '    int b = 0;' },
        { n: 134, texto: '    bool hayA = static_cast<bool>(f1 >> a);' },
        { n: 135, texto: '    bool hayB = static_cast<bool>(f2 >> b);' },
      ],
      tipo: 'sentencia',
      corta: 'Lee el primer número de cada archivo y anota si se pudo, como en la directa.',
    },
    {
      lineas: [{ n: 136, texto: '    int tramos = 0;' }],
      tipo: 'sentencia',
      corta: 'Cuenta los tramos que se escriben en F.',
    },
    {
      lineas: [
        { n: 137, texto: '    while (hayA || hayB) {' },
        { n: 166, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Cada vuelta mezcla un tramo de F1 con uno de F2 y escribe un tramo en F. Sigue mientras a alguno le queden números.',
    },
    {
      lineas: [{ n: 138, texto: '        tramos++;' }],
      tipo: 'sentencia',
      corta: 'Empieza un tramo nuevo en F.',
    },
    {
      lineas: [
        { n: 139, texto: '        bool finA = !hayA; // ¿terminó el tramo de F1?' },
        { n: 140, texto: '        bool finB = !hayB;' },
      ],
      tipo: 'sentencia',
      corta:
        '`finA` y `finB` dicen si el tramo de cada archivo ya terminó. Si un archivo se acabó, su tramo está vacío desde el principio.',
      mas: {
        porque:
          'Aquí no hay un tamaño t que contar: el tramo termina donde el archivo se acaba o donde el valor baja.',
      },
    },
    {
      lineas: [
        { n: 141, texto: '        while (!finA && !finB) {' },
        { n: 153, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Compara mientras ninguno de los dos tramos haya terminado.',
    },
    {
      lineas: [
        { n: 142, texto: '            if (a <= b) {' },
        { n: 143, texto: '                f << a << " ";' },
        { n: 144, texto: '                int anterior = a;' },
        { n: 145, texto: '                hayA = static_cast<bool>(f1 >> a);' },
        {
          n: 146,
          texto: '                finA = !hayA || a < anterior; // se acabó F1 o el valor bajó',
        },
      ],
      tipo: 'sentencia',
      corta:
        'Si el de F1 es menor o igual, F lo escribe; se guarda como `anterior` y F1 lee el siguiente. El tramo de F1 terminó si F1 se acabó o el nuevo es menor.',
      mas: {
        error:
          'Si se lee antes de guardar `anterior`, se compara el número nuevo consigo mismo: `a < a` nunca es cierto, los tramos no terminan y se mezclan con los siguientes.',
      },
    },
    {
      lineas: [
        { n: 147, texto: '            } else {' },
        { n: 148, texto: '                f << b << " ";' },
        { n: 149, texto: '                int anterior = b;' },
        { n: 150, texto: '                hayB = static_cast<bool>(f2 >> b);' },
        { n: 151, texto: '                finB = !hayB || b < anterior;' },
        { n: 152, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si no, lo mismo con F2: F escribe `b`, F2 lee el siguiente y se mira si su tramo terminó.',
    },
    {
      lineas: [
        { n: 154, texto: '        while (!finA) { // lo que queda del tramo de F1' },
        { n: 155, texto: '            f << a << " ";' },
        { n: 156, texto: '            int anterior = a;' },
        { n: 157, texto: '            hayA = static_cast<bool>(f1 >> a);' },
        { n: 158, texto: '            finA = !hayA || a < anterior;' },
        { n: 159, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'El tramo de F2 terminó: se copia lo que queda del de F1, hasta que baje o se acabe.',
    },
    {
      lineas: [
        { n: 160, texto: '        while (!finB) { // lo que queda del tramo de F2' },
        { n: 161, texto: '            f << b << " ";' },
        { n: 162, texto: '            int anterior = b;' },
        { n: 163, texto: '            hayB = static_cast<bool>(f2 >> b);' },
        { n: 164, texto: '            finB = !hayB || b < anterior;' },
        { n: 165, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Lo mismo con lo que queda del tramo de F2.',
    },
    {
      lineas: [{ n: 167, texto: '    return tramos;' }],
      tipo: 'sentencia',
      corta: 'Devuelve los tramos escritos: 1 quiere decir que F quedó ordenado.',
    },
  ],
};

// Estudio de Arreglo.cpp (ejercicio arreglo-copia). Hito 3.2 B: cada llave de
// cierre va con su apertura, cada ciclo es una entrada y cada método de una sola
// sentencia también; aparte, las líneas de la regla de tres que se preguntan en
// el examen (`new int[tam]`, `this == &otro`, `delete[]`, `return *this`). Cada
// línea guarda su texto: si el archivo cambia, el build se detiene.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_ARREGLO_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/00-bases/arreglo-copia',
  archivo: 'Arreglo.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <iostream>' },
        { n: 2, texto: '#include "Arreglo.h"' },
        { n: 4, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta:
        'Trae `cout` y `endl` (`<iostream>`) y la declaración de la clase. `using namespace std;` permite escribir `cout` en lugar de `std::cout`.',
      mas: {
        porque:
          '`using namespace std;` va en el `.cpp` y nunca en el `.h`: un `.h` se pega en todos los archivos que lo incluyen y les impondría esos nombres a todos.',
        error:
          'Sin `#include "Arreglo.h"`, cada `Arreglo::` es un error: en este archivo el compilador no conoce la clase.',
      },
    },
    {
      lineas: [
        { n: 6, texto: 'Arreglo::Arreglo(int n) {' },
        { n: 13, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'Cuerpo del constructor `Arreglo(int n)`: deja el objeto listo con un bloque de `n` enteros en 0. `Arreglo::` dice que pertenece a la clase.',
      mas: {
        como: 'Tres pasos: guardar el tamaño, pedir el bloque y llenarlo. Al terminar, `datos` y `tam` concuerdan, y los demás métodos pueden confiar en eso.',
        memoria:
          'Cuando el cuerpo empieza, el objeto ya existe (en `main`, en la pila). El constructor pide el bloque del heap y llena los atributos.',
      },
    },
    {
      lineas: [{ n: 7, texto: '    tam = n;' }],
      tipo: 'sentencia',
      corta: 'Guarda el tamaño pedido en el atributo `tam`.',
      mas: {
        porque: 'Se guarda antes del `new` porque la línea siguiente lo usa: `new int[tam]`.',
        error:
          'Sin `tam = n;`, `tam` tendría basura: el `new` pediría un tamaño cualquiera y todos los ciclos recorrerían un tamaño equivocado.',
      },
    },
    {
      lineas: [{ n: 8, texto: '    datos = new int[tam];' }],
      tipo: 'sentencia',
      corta: 'Pide `tam` enteros seguidos en el heap. `datos` guarda la dirección del primero.',
      mas: {
        porque:
          'El tamaño no se conoce hasta que corre el programa (lo escribe el usuario): por eso el bloque va en el heap y no en un arreglo de tamaño fijo.',
        como: '`new int[tam]` reserva `tam` enteros seguidos y devuelve la dirección del primero; los demás están 1, 2, 3… elementos después.',
        memoria:
          'Los enteros nuevos no tienen valor inicial: guardan lo que hubiera en esos bytes. Por eso el ciclo de abajo los pone en 0 antes de que alguien los lea.',
        error:
          'Lo pedido con `new[]` se libera con `delete[]` (en el destructor). Liberarlo con `delete`, sin corchetes, es comportamiento indefinido.',
      },
    },
    {
      lineas: [
        { n: 10, texto: '    for (int i = 0; i < tam; i++) {' },
        { n: 11, texto: '        *(datos + i) = 0; // datos[i] = 0;' },
        { n: 12, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Recorre las posiciones de 0 a `tam - 1` y pone 0 en cada una. `*(datos + i)` es lo mismo que `datos[i]`.',
      mas: {
        porque: '`new[]` no limpia el bloque: sin este ciclo, `mostrar` imprimiría basura.',
        como: '`datos + i` avanza `i` enteros (no `i` bytes) desde el primero, y el `*` llega a esa casilla para escribir en ella.',
        error:
          '`*datos + i = 0` no compila (no se puede asignar a una suma), e `i <= tam` escribiría una casilla después del final del bloque.',
      },
    },
    {
      lineas: [
        { n: 15, texto: 'Arreglo::Arreglo(const Arreglo& otro) {' },
        { n: 23, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'Cuerpo del constructor de copia. `otro` es el objeto que se copia, recibido por referencia `const`: ni se copia al pasarlo ni se cambia.',
      mas: {
        porque:
          'Dentro de la clase se pueden leer `otro.tam` y `otro.datos` aunque sean privados: lo privado es de la clase, no de cada objeto.',
        como: 'Corre al crear un objeto nuevo a partir de otro. El objeto nuevo todavía no tiene bloque: no hay nada viejo que liberar, a diferencia de `operator=`.',
      },
    },
    {
      lineas: [{ n: 16, texto: '    tam = otro.tam;' }],
      tipo: 'sentencia',
      corta: 'Copia el tamaño del original.',
      mas: {
        como: 'Un `int` se copia por valor: el `tam` del objeto nuevo y el de `otro` son dos casillas distintas.',
        error:
          'Pedir el bloque antes de esta línea: `tam` todavía tendría basura y `new int[tam]` pediría un tamaño cualquiera.',
      },
    },
    {
      lineas: [{ n: 19, texto: '    datos = new int[tam];' }],
      tipo: 'sentencia',
      corta:
        'Pide un bloque propio. Si solo se copiara el puntero, los dos objetos compartirían el bloque y lo liberarían dos veces.',
      mas: {
        porque:
          'Esta es la línea que hace profunda la copia: cada objeto con su bloque y cada destructor con lo suyo.',
        memoria:
          'Después de esta línea hay dos bloques en el heap, el del original y el de la copia, con direcciones distintas. El nuevo, todavía sin valores: los pone el ciclo.',
        error:
          '`datos = otro.datos;` es la copia superficial: compila, pero al terminar `main` los dos destructores hacen `delete[]` sobre la misma dirección (doble liberación).',
      },
    },
    {
      lineas: [
        { n: 20, texto: '    for (int i = 0; i < tam; i++) {' },
        { n: 21, texto: '        *(datos + i) = *(otro.datos + i); // datos[i] = otro.datos[i];' },
        { n: 22, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Copia valor por valor del bloque de `otro` al nuevo: eso es la copia profunda.',
      mas: {
        como: 'En cada vuelta, `*(otro.datos + i)` lee la casilla `i` del original y `*(datos + i)` escribe en la misma casilla del bloque nuevo.',
        memoria:
          'Al terminar, los dos bloques tienen los mismos números pero son independientes: cambiar la copia no cambia el original.',
      },
    },
    {
      lineas: [
        { n: 25, texto: 'Arreglo& Arreglo::operator=(const Arreglo& otro) {' },
        { n: 41, texto: '}' },
      ],
      tipo: 'operador',
      corta:
        'Cuerpo de `operator=`: el objeto de la izquierda ya existe y ya tiene un bloque propio, que hay que reemplazar.',
      mas: {
        porque:
          'A diferencia del constructor de copia, aquí hay un bloque viejo: si no se libera, queda una fuga cada vez que se asigna.',
        como: 'Cuatro pasos: descartar `a = a`, copiar en un bloque nuevo, liberar el viejo y quedarse con el nuevo. Termina devolviendo `*this`.',
      },
    },
    {
      lineas: [
        { n: 29, texto: '    if (this == &otro) {' },
        { n: 30, texto: '        return *this;' },
        { n: 31, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si el objeto se asigna a sí mismo (`a = a`), no hay nada que copiar: devuelve el objeto tal cual.',
      mas: {
        porque:
          'Con este orden (copiar primero y liberar después), `a = a` funcionaría igual sin el `if`: solo copiaría en balde. Si se liberara primero, `a = a` borraría sus propios datos antes de copiarlos.',
        como: '`this` es la dirección del objeto de la izquierda y `&otro`, la del de la derecha. Si son iguales, es el mismo objeto.',
        error:
          '`*this == otro` no compila: `Arreglo` no tiene `operator==`. Se comparan direcciones, no contenidos.',
      },
    },
    {
      lineas: [{ n: 33, texto: '    int* nuevo = new int[otro.tam];' }],
      tipo: 'sentencia',
      corta:
        'Primero pide el bloque nuevo, del tamaño del otro, y guarda su dirección en el puntero local `nuevo`.',
      mas: {
        porque:
          'Se pide antes de liberar el viejo: si `new` fallara, el objeto conservaría sus datos de antes en vez de quedar a medias.',
        memoria:
          '`nuevo` es una variable local, en la pila. El bloque al que apunta está en el heap y sigue vivo después del método, porque `datos` se quedará con su dirección.',
      },
    },
    {
      lineas: [
        { n: 34, texto: '    for (int i = 0; i < otro.tam; i++) {' },
        { n: 35, texto: '        *(nuevo + i) = *(otro.datos + i); // nuevo[i] = otro.datos[i];' },
        { n: 36, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Copia cada valor del otro al bloque nuevo.',
      mas: {
        como: 'El ciclo va hasta `otro.tam`, no hasta `tam`: los dos tamaños pueden ser distintos, y manda el del objeto que se copia.',
        error:
          'Usar `tam` en el ciclo: si el otro es más corto, se lee fuera de su bloque; si es más largo, faltan valores.',
      },
    },
    {
      lineas: [{ n: 37, texto: '    delete[] datos;' }],
      tipo: 'sentencia',
      corta: 'Solo ahora libera el bloque viejo, con `delete[]` porque se creó con `new[]`.',
      mas: {
        porque:
          'El bloque viejo ya no sirve y nadie más lo apunta: si no se libera aquí, se pierde (fuga).',
        memoria:
          'Tras esta línea, `datos` queda colgante un instante: la siguiente le da la dirección del bloque nuevo, así que nunca se usa colgante.',
        error:
          '`delete datos;`, sin corchetes, es comportamiento indefinido con un bloque pedido con `new[]`.',
      },
    },
    {
      lineas: [
        { n: 38, texto: '    datos = nuevo;' },
        { n: 39, texto: '    tam = otro.tam;' },
      ],
      tipo: 'sentencia',
      corta: 'Se queda con el bloque nuevo y con el tamaño del otro.',
      mas: {
        memoria:
          '`datos = nuevo;` copia una dirección: desde ahora el objeto es dueño del bloque nuevo. Al terminar el método, `nuevo` desaparece de la pila; el bloque sigue, apuntado por `datos`.',
        error:
          'Olvidar `tam = otro.tam;`: el objeto tendría el bloque del tamaño del otro pero recordaría el tamaño viejo, y sus ciclos se saldrían del bloque o se quedarían cortos.',
      },
    },
    {
      lineas: [{ n: 40, texto: '    return *this;' }],
      tipo: 'sentencia',
      corta: 'Devuelve el propio objeto (`*this`), para poder encadenar `a = b = c`.',
      mas: {
        como: '`this` es la dirección del objeto; `*this` es el objeto mismo. Como el método devuelve `Arreglo&`, entrega una referencia a él, sin copiarlo.',
        error:
          'Devolver `Arreglo` por valor, sin `&` (cambiando también el `.h`), compila, pero haría una copia en cada asignación: un bloque nuevo y su destructor, en balde.',
      },
    },
    {
      lineas: [
        { n: 43, texto: 'Arreglo::~Arreglo() {' },
        { n: 45, texto: '    delete[] datos;' },
        { n: 46, texto: '}' },
      ],
      tipo: 'destructor',
      corta:
        'Cuerpo del destructor: libera el bloque con `delete[]`. Cada objeto libera el suyo; por eso cada uno necesita un bloque propio.',
      mas: {
        porque:
          'El objeto pidió el bloque en su constructor; el destructor es su pareja y lo devuelve cuando el objeto muere.',
        memoria:
          'En `main`, los tres objetos (`original`, `copia` y `otro`) mueren al salir de `main`, en orden inverso al de creación, y cada destructor libera un bloque distinto.',
        error:
          'Con la copia superficial, el segundo destructor haría `delete[]` sobre un bloque ya liberado (doble liberación).',
      },
    },
    {
      lineas: [
        { n: 48, texto: 'int Arreglo::getTam() const {' },
        { n: 49, texto: '    return tam;' },
        { n: 50, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`getTam` devuelve el tamaño. Es `const`: solo lee.',
      mas: {
        como: 'Devuelve una copia de `tam`: quien la recibe no puede cambiar el atributo a través de ella.',
        error:
          'Si la cabecera de aquí no lleva el `const` que tiene en el `.h`, el cuerpo no coincide con ninguna declaración y el compilador da error.',
      },
    },
    {
      lineas: [
        { n: 52, texto: 'bool Arreglo::indiceValido(int indice) const {' },
        { n: 53, texto: '    return indice >= 0 && indice < tam;' },
        { n: 54, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Devuelve `true` solo si `indice` está entre 0 y `tam - 1`.',
      mas: {
        como: '`&&` exige las dos condiciones: `indice >= 0` descarta los negativos e `indice < tam` descarta `tam` y los mayores.',
        error: '`indice <= tam` aceptaría `tam`, que es una casilla después del final del bloque.',
      },
    },
    {
      lineas: [
        { n: 56, texto: 'void Arreglo::asignar(int indice, int valor) {' },
        { n: 57, texto: '    *(datos + indice) = valor; // datos[indice] = valor;' },
        { n: 58, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`asignar` escribe `valor` en la posición `indice`: `*(datos + indice)` es `datos[indice]`.',
      mas: {
        memoria:
          'Escribe dentro del bloque del heap. El objeto no cambia: `datos` sigue apuntando al mismo bloque.',
        error:
          'No comprueba el índice: si llega fuera de rango, escribe en memoria ajena. Por eso quien llama se asegura antes de que el índice sea válido.',
      },
    },
    {
      lineas: [
        { n: 60, texto: 'int Arreglo::obtener(int indice) const {' },
        { n: 61, texto: '    return *(datos + indice); // return datos[indice];' },
        { n: 62, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`obtener` lee la posición `indice` y devuelve una copia de su valor. Es `const`: no cambia el arreglo.',
      mas: {
        como: '`*(datos + indice)` llega a la casilla y la lee; el `return` copia ese `int` para quien llamó.',
        error:
          'Como `asignar`, no comprueba el índice: un índice fuera de rango lee basura de fuera del bloque.',
      },
    },
    {
      lineas: [
        { n: 64, texto: 'void Arreglo::intercambiar(int i, int j) {' },
        { n: 65, texto: '    int aux = *(datos + i); // int aux = datos[i];' },
        { n: 66, texto: '    *(datos + i) = *(datos + j); // datos[i] = datos[j];' },
        { n: 67, texto: '    *(datos + j) = aux; // datos[j] = aux;' },
        { n: 68, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`intercambiar` usa `aux`: guarda el valor de `i`, copia el de `j` en `i` y pone en `j` lo guardado.',
      mas: {
        porque:
          'Sin `aux`, al copiar el valor de `j` en `i` se pierde el de `i`: las dos casillas quedarían con el valor de `j`.',
        memoria:
          '`aux` es un `int` local, en la pila; los valores se mueven entre dos casillas del mismo bloque del heap, que no cambia de lugar.',
      },
    },
    {
      lineas: [
        { n: 70, texto: 'void Arreglo::mostrar() const {' },
        { n: 71, texto: '    for (int i = 0; i < tam; i++) {' },
        { n: 72, texto: '        if (i > 0) {' },
        { n: 73, texto: '            cout << " ";' },
        { n: 74, texto: '        }' },
        { n: 75, texto: '        cout << *(datos + i); // datos[i]' },
        { n: 76, texto: '    }' },
        { n: 77, texto: '    cout << endl;' },
        { n: 78, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`mostrar` escribe cada valor y, antes de cada uno salvo el primero, un espacio. Al final, `endl` termina la línea.',
      mas: {
        porque:
          'Es `const`: solo lee, así que se puede llamar sobre cualquier `Arreglo`, también uno recibido como `const Arreglo&`.',
        como: 'El `if (i > 0)` pone el espacio entre valores, no antes del primero ni después del último: así la salida es exacta, como piden los casos de prueba.',
      },
    },
  ],
};

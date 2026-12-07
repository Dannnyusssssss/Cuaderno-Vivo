// Estudio de Polinomio.cpp (ejercicio polinomios, Unidad 1.3.3): una aplicación
// de la lista simple ordenada, con regla de tres porque `sumar` devuelve un
// Polinomio por valor. Cada línea guarda su texto: si el archivo cambia, el
// build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_POLINOMIO_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-3-listas/polinomios',
  archivo: 'Polinomio.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include "Polinomio.h"' },
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include <iostream>' },
      ],
      tipo: 'directiva',
      corta: 'La declaración de la clase (que trae `Termino.h`), `NULL` y `cout`.',
    },
    {
      lineas: [{ n: 5, texto: 'using namespace std;' }],
      tipo: 'directiva',
      corta: 'Para escribir `cout` sin `std::`; solo en el `.cpp`.',
    },
    {
      lineas: [
        { n: 7, texto: 'Polinomio::Polinomio() {' },
        { n: 8, texto: '    primero = NULL;' },
        { n: 9, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'El polinomio 0: una lista sin términos.',
    },
    {
      lineas: [
        { n: 11, texto: 'Polinomio::Polinomio(const Polinomio& otro) {' },
        { n: 12, texto: '    primero = NULL;' },
        { n: 13, texto: '    copiarDe(otro);' },
        { n: 14, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'Constructor de copia: términos nuevos en el heap con los mismos valores. Lo usan `Polinomio r(p);` y `sumar`, que empieza copiando `*this`.',
      mas: {
        porque:
          'Sin él, C++ copia campo a campo: la copia tendría el mismo `primero` y los dos polinomios compartirían los términos. Al destruirse ambos, cada término se liberaría dos veces.',
        como: '`primero = NULL;` va antes de copiar: el objeto nuevo arranca vacío, y `copiarDe` engancha el primer término copiado en `primero`.',
      },
    },
    {
      lineas: [
        { n: 16, texto: 'Polinomio::~Polinomio() {' },
        { n: 17, texto: '    vaciar();' },
        { n: 18, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Libera todos los términos. Es la primera de las tres de la regla de tres.',
    },
    {
      lineas: [
        { n: 20, texto: 'Polinomio& Polinomio::operator=(const Polinomio& otro) {' },
        { n: 21, texto: '    if (this != &otro) {' },
        { n: 22, texto: '        vaciar();' },
        { n: 23, texto: '        copiarDe(otro);' },
        { n: 24, texto: '    }' },
        { n: 25, texto: '    return *this;' },
        { n: 26, texto: '}' },
      ],
      tipo: 'operador',
      corta:
        'Asignación con copia profunda: libera lo que tenía y copia los términos del otro. Con el destructor y la copia, completa la regla de tres.',
      mas: {
        porque:
          'En `p = q;` el objeto `p` ya existe y tiene sus términos: hay que liberarlos (si no, fuga) antes de copiar los de `q`.',
        error:
          'Sin `if (this != &otro)`, `p = p;` vaciaría `p` y después copiaría de un polinomio ya vacío: `p` perdería todos sus términos.',
      },
    },
    {
      lineas: [
        { n: 28, texto: 'void Polinomio::copiarDe(const Polinomio& otro) {' },
        { n: 42, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`copiarDe` (privado) copia los términos de `otro` en su orden. Lo comparten el constructor de copia y `operator=`.',
    },
    {
      lineas: [
        { n: 30, texto: '    Termino* fin = NULL;' },
        { n: 31, texto: '    Termino* aux = otro.primero;' },
      ],
      tipo: 'sentencia',
      corta:
        '`aux` recorre el original; `fin` recuerda el último término copiado. `otro.primero` es privado, pero un método de `Polinomio` puede leerlo.',
      mas: {
        porque:
          'Con `fin`, cada copia se engancha al final sin recorrer la lista nueva desde el principio: la copia entera es O(n), no O(n²).',
      },
    },
    {
      lineas: [
        { n: 32, texto: '    while (aux != NULL) {' },
        {
          n: 33,
          texto:
            '        Termino* nuevo = new Termino(aux->getCoeficiente(), aux->getExponente());',
        },
        { n: 40, texto: '        aux = aux->getSig();' },
        { n: 41, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Por cada término del original, uno nuevo con el mismo coeficiente y exponente. Se copian los valores, no la dirección.',
    },
    {
      lineas: [
        { n: 34, texto: '        if (fin == NULL) {' },
        { n: 35, texto: '            primero = nuevo;' },
        { n: 36, texto: '        } else {' },
        { n: 37, texto: '            fin->setSig(nuevo);' },
        { n: 38, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'El primero copiado va en `primero`; los demás, detrás del último copiado. Es `insertarFinal` sin recorrer.',
    },
    {
      lineas: [{ n: 39, texto: '        fin = nuevo;' }],
      tipo: 'sentencia',
      corta: 'El nuevo pasa a ser el último de la copia.',
    },
    {
      lineas: [
        { n: 44, texto: 'bool Polinomio::estaVacio() const {' },
        { n: 45, texto: '    return primero == NULL;' },
        { n: 46, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'El polinomio 0 no tiene términos.',
    },
    {
      lineas: [
        { n: 48, texto: 'void Polinomio::agregarTermino(int coef, int exp) {' },
        { n: 83, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`agregarTermino` suma `coef·x^exp` al polinomio: lo inserta en su lugar, lo junta con el de su exponente o lo quita si se anulan.',
      mas: {
        como: 'Es `insertarOrdenado` de la lista simple con dos casos más: el exponente ya está (se suman los coeficientes) y la suma da 0 (el término sale).',
      },
    },
    {
      lineas: [
        { n: 49, texto: '    if (coef == 0) {' },
        { n: 50, texto: '        return;' },
        { n: 51, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Un término con coeficiente 0 no suma nada: no se guarda.',
    },
    {
      lineas: [
        { n: 53, texto: '    Termino* anterior = NULL;' },
        { n: 54, texto: '    Termino* aux = primero;' },
        { n: 55, texto: '    while (aux != NULL && aux->getExponente() > exp) {' },
        { n: 56, texto: '        anterior = aux;' },
        { n: 57, texto: '        aux = aux->getSig();' },
        { n: 58, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Avanzan juntos mientras el exponente sea mayor. Al salir, `aux` está en el primero con exponente menor o igual (o en `NULL`).',
      mas: {
        como: 'En `3x^4 + 2x - 5` y `exp` = 2: `aux` pasa el 3x^4 y se detiene en 2x (exponente 1). `anterior` queda en 3x^4: el nuevo irá entre los dos.',
      },
    },
    {
      lineas: [
        { n: 59, texto: '    if (aux != NULL && aux->getExponente() == exp) {' },
        { n: 74, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        '¿Ya hay un término con ese exponente? Entonces no se crea otro: dos términos con el mismo exponente se juntan.',
    },
    {
      lineas: [{ n: 61, texto: '        int suma = aux->getCoeficiente() + coef;' }],
      tipo: 'sentencia',
      corta: 'Se suman los coeficientes: 3x^2 + 4x^2 = 7x^2.',
    },
    {
      lineas: [
        { n: 62, texto: '        if (suma != 0) {' },
        { n: 63, texto: '            aux->setCoeficiente(suma);' },
        { n: 64, texto: '            return;' },
        { n: 65, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si la suma no es 0, el término se queda con el coeficiente nuevo. Ningún enlace cambia.',
    },
    {
      lineas: [
        { n: 67, texto: '        if (anterior == NULL) {' },
        { n: 68, texto: '            primero = aux->getSig();' },
        { n: 69, texto: '        } else {' },
        { n: 70, texto: '            anterior->setSig(aux->getSig());' },
        { n: 71, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si se anulan (2x - 2x), el término sale de la lista: se puentea igual que en `eliminar` de la lista simple.',
      mas: {
        error:
          'Dejar el término con coeficiente 0: `mostrar` escribiría `+ 0x` y la lista ya no tendría solo términos que cuentan.',
      },
    },
    {
      lineas: [
        { n: 72, texto: '        delete aux;' },
        { n: 73, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Fuera de la lista, se libera.',
    },
    {
      lineas: [{ n: 76, texto: '    Termino* nuevo = new Termino(coef, exp);' }],
      tipo: 'sentencia',
      corta: 'El exponente no estaba: un término nuevo.',
    },
    {
      lineas: [{ n: 77, texto: '    nuevo->setSig(aux);' }],
      tipo: 'sentencia',
      corta:
        'El nuevo apunta a `aux`, el primero con exponente menor (o `NULL` si va al final). Primero se engancha lo nuevo.',
    },
    {
      lineas: [
        { n: 78, texto: '    if (anterior == NULL) {' },
        { n: 79, texto: '        primero = nuevo;' },
        { n: 80, texto: '    } else {' },
        { n: 81, texto: '        anterior->setSig(nuevo);' },
        { n: 82, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Después, quien estaba antes apunta al nuevo: `anterior` o, si va al principio, `primero`.',
    },
    {
      lineas: [
        { n: 85, texto: 'Polinomio Polinomio::sumar(const Polinomio& otro) const {' },
        { n: 93, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`sumar` devuelve un polinomio nuevo; los dos sumandos no cambian (`const` y `const Polinomio&`).',
    },
    {
      lineas: [{ n: 86, texto: '    Polinomio resultado(*this);' }],
      tipo: 'sentencia',
      corta:
        'El resultado empieza como una copia de este polinomio (`*this`): usa el constructor de copia.',
      mas: {
        porque:
          'Sumar P + Q es tomar P y agregarle cada término de Q. Empezar con una copia deja a P intacto.',
      },
    },
    {
      lineas: [
        { n: 87, texto: '    Termino* aux = otro.primero;' },
        { n: 88, texto: '    while (aux != NULL) {' },
        {
          n: 89,
          texto: '        resultado.agregarTermino(aux->getCoeficiente(), aux->getExponente());',
        },
        { n: 90, texto: '        aux = aux->getSig();' },
        { n: 91, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Cada término de `otro` se agrega al resultado: `agregarTermino` lo pone en su lugar, lo junta o lo anula.',
    },
    {
      lineas: [{ n: 92, texto: '    return resultado;' }],
      tipo: 'sentencia',
      corta:
        'Se devuelve por valor: quien llama recibe su propio polinomio. Por eso la clase necesita la regla de tres.',
      mas: {
        memoria:
          '`resultado` es local y se destruye al salir. Lo que recibe quien llama es una copia (o el mismo objeto, si el compilador evita la copia): nunca términos ya liberados.',
      },
    },
    {
      lineas: [
        { n: 95, texto: 'int Polinomio::evaluar(int x) const {' },
        { n: 107, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`evaluar` calcula el valor del polinomio para un `x`.',
    },
    {
      lineas: [
        { n: 96, texto: '    int total = 0;' },
        { n: 97, texto: '    Termino* aux = primero;' },
      ],
      tipo: 'sentencia',
      corta: 'La suma arranca en 0 y `aux` en el primer término.',
    },
    {
      lineas: [
        { n: 98, texto: '    while (aux != NULL) {' },
        { n: 99, texto: '        int potencia = 1;' },
        { n: 100, texto: '        for (int i = 0; i < aux->getExponente(); i++) {' },
        { n: 101, texto: '            potencia = potencia * x;' },
        { n: 102, texto: '        }' },
        { n: 103, texto: '        total = total + aux->getCoeficiente() * potencia;' },
        { n: 104, texto: '        aux = aux->getSig();' },
        { n: 105, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Por cada término: `x` elevado al exponente (multiplicando, sin `pow`), por el coeficiente, sumado al total.',
      mas: {
        como: 'Con `3x^4 + 2x - 5` y x = 2: 3 · 16 + 2 · 2 − 5 = 48 + 4 − 5 = 47. El término −5 tiene exponente 0: el `for` no da vueltas y `potencia` queda en 1.',
        memoria:
          'Con los topes del ejercicio (coeficiente hasta 99, exponente hasta 6, x hasta 5) el valor cabe en un `int`.',
      },
    },
    {
      lineas: [{ n: 106, texto: '    return total;' }],
      tipo: 'sentencia',
      corta: 'El valor del polinomio. El polinomio 0 vale 0 para cualquier `x`.',
    },
    {
      lineas: [
        { n: 109, texto: 'void Polinomio::mostrar() const {' },
        { n: 142, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`mostrar` escribe el polinomio como en el papel: `3x^4 + 2x - 5`. Es largo por los signos y los unos, no por la lista.',
    },
    {
      lineas: [
        { n: 110, texto: '    if (primero == NULL) {' },
        { n: 111, texto: '        cout << "0" << endl;' },
        { n: 112, texto: '        return;' },
        { n: 113, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Sin términos, el polinomio es 0.',
    },
    {
      lineas: [
        { n: 114, texto: '    Termino* aux = primero;' },
        { n: 115, texto: '    while (aux != NULL) {' },
        { n: 116, texto: '        int coef = aux->getCoeficiente();' },
        { n: 117, texto: '        int exp = aux->getExponente();' },
        { n: 139, texto: '        aux = aux->getSig();' },
        { n: 140, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El recorrido de siempre; en cada término, su coeficiente y su exponente.',
    },
    {
      lineas: [
        { n: 119, texto: '        if (aux == primero) {' },
        { n: 120, texto: '            if (coef < 0) {' },
        { n: 121, texto: '                cout << "-";' },
        { n: 122, texto: '            }' },
        { n: 123, texto: '        } else if (coef < 0) {' },
        { n: 124, texto: '            cout << " - ";' },
        { n: 125, texto: '        } else {' },
        { n: 126, texto: '            cout << " + ";' },
        { n: 127, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'El signo: el primer término solo lleva `-` si es negativo, pegado; los demás llevan ` + ` o ` - ` con espacios.',
    },
    {
      lineas: [{ n: 128, texto: '        int valor = coef < 0 ? -coef : coef;' }],
      tipo: 'sentencia',
      corta: 'El signo ya se escribió: se muestra el valor sin signo.',
    },
    {
      lineas: [
        { n: 130, texto: '        if (valor != 1 || exp == 0) {' },
        { n: 131, texto: '            cout << valor;' },
        { n: 132, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'El 1 no se escribe delante de x (`x^2`, no `1x^2`), salvo en el término sin x.',
    },
    {
      lineas: [
        { n: 133, texto: '        if (exp >= 1) {' },
        { n: 134, texto: '            cout << "x";' },
        { n: 135, texto: '        }' },
        { n: 136, texto: '        if (exp >= 2) {' },
        { n: 137, texto: '            cout << "^" << exp;' },
        { n: 138, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'La x aparece desde el exponente 1, y el `^` desde el 2: `2x`, no `2x^1`; `-5`, no `-5x^0`.',
    },
    {
      lineas: [{ n: 141, texto: '    cout << endl;' }],
      tipo: 'sentencia',
      corta: 'Fin de la línea.',
    },
    {
      lineas: [
        { n: 144, texto: 'void Polinomio::vaciar() {' },
        { n: 145, texto: '    while (primero != NULL) {' },
        { n: 146, texto: '        Termino* aux = primero;' },
        { n: 147, texto: '        primero = primero->getSig();' },
        { n: 148, texto: '        delete aux;' },
        { n: 149, texto: '    }' },
        { n: 150, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`vaciar`, igual que en la lista simple: guardar, avanzar y liberar. Al salir, `primero` es `NULL`: el polinomio 0.',
    },
  ],
};

#ifndef BUSQUEDA_H
#define BUSQUEDA_H

// Algoritmos de busqueda. La clase no guarda datos: cada metodo busca x en el
// arreglo que recibe (a apunta a su primera celda) y devuelve su posicion, o -1.
class Busqueda {
public:
    // Revisa las celdas de izquierda a derecha y devuelve la primera donde esta x.
    int secuencial(const int* a, int n, int x) const;
    // El arreglo debe estar ordenado de menor a mayor: cada vuelta descarta la mitad.
    int binaria(const int* a, int n, int x) const;
    // La misma busqueda en el tramo [izq, der], con una llamada por cada mitad.
    int binariaRec(const int* a, int izq, int der, int x) const;
};

#endif

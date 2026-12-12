#ifndef BUSQUEDAREPETIDOS_H
#define BUSQUEDAREPETIDOS_H

// Busqueda binaria en un arreglo ordenado que puede tener valores repetidos.
// La clase no guarda datos: a apunta a la primera celda del arreglo que recibe.
class BusquedaRepetidos {
public:
    // El arreglo debe estar ordenado de menor a mayor. Devuelve la posicion de
    // la primera aparicion de x (la de mas a la izquierda), o -1 si no esta.
    int primera(const int* a, int n, int x) const;
};

#endif

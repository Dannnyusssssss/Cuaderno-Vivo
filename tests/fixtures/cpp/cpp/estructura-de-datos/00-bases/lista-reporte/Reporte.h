#ifndef REPORTE_H
#define REPORTE_H

#include "Lista.h"

// Un reporte recibe la lista solo para leerla (dependencia): no la guarda.
class Reporte {
public:
    // Muestra los datos de la lista en una linea.
    void mostrar(const Lista& lista) const;
    // Devuelve la suma de los datos de la lista.
    int suma(const Lista& lista) const;
};

#endif

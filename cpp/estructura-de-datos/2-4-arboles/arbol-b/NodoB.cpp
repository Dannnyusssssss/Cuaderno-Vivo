#include "NodoB.h"
#include <cstddef>

NodoB::NodoB(int orden, bool esHoja) {
    n = 0;
    hoja = esHoja;
    claves = new int[orden];                          // una de sobra para el desborde
    hijos = new NodoB*[orden + 1];
    for (int i = 0; i <= orden; i++)
        *(hijos + i) = NULL;                          // hijos[i] = NULL;
}

NodoB::~NodoB() {
    for (int i = 0; i <= n; i++)
        if (*(hijos + i) != NULL)                     // hijos[i] != NULL
            delete *(hijos + i);                      // delete hijos[i];
    delete[] claves;
    delete[] hijos;
}

int NodoB::getN() const {
    return n;
}

void NodoB::setN(int cantidad) {
    n = cantidad;
}

int NodoB::getClave(int i) const {
    return *(claves + i);                             // claves[i]
}

void NodoB::setClave(int i, int valor) {
    *(claves + i) = valor;                            // claves[i] = valor;
}

NodoB* NodoB::getHijo(int i) const {
    return *(hijos + i);                              // hijos[i]
}

void NodoB::setHijo(int i, NodoB* hijo) {
    *(hijos + i) = hijo;                              // hijos[i] = hijo;
}

bool NodoB::esHoja() const {
    return hoja;
}

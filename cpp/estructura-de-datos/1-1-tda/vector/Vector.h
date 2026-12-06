#ifndef VECTOR_H
#define VECTOR_H

#include <iostream>

// Capacidad con la que nace cada Vector; despues se duplica cada vez que se llena.
const int CAPACIDAD_INICIAL = 2;

// Un arreglo de elementos de tipo T en el heap que crece solo: cuando se llena, pide un
// bloque del doble, copia los elementos y libera el viejo. Guarda memoria dinamica, asi
// que cumple la regla de tres. Por ser una plantilla, va entera en este .h.
template <typename T>
class Vector {
private:
    T* datos;
    int cantidad;
    int capacidad;
    // Pide un bloque del doble de capacidad, copia los elementos y libera el viejo.
    void crecer();

public:
    // Crea un vector vacio con CAPACIDAD_INICIAL lugares en el heap.
    Vector();
    // Constructor de copia: un bloque propio con los mismos elementos (copia profunda).
    Vector(const Vector<T>& otro);
    // Asignacion: copia los elementos del otro en un bloque nuevo y libera el anterior.
    Vector<T>& operator=(const Vector<T>& otro);
    // Libera el bloque del heap con delete[].
    ~Vector();
    // Devuelve cuantos elementos tiene.
    int getCantidad() const;
    // Devuelve cuantos caben sin crecer.
    int getCapacidad() const;
    // Devuelve true si indice esta entre 0 y cantidad - 1.
    bool indiceValido(int indice) const;
    // Agrega valor al final; si esta lleno, primero crece.
    void agregar(const T& valor);
    // Devuelve el elemento de la posicion indice (indice valido).
    T obtener(int indice) const;
    // Cambia el elemento de la posicion indice (indice valido).
    void asignar(int indice, const T& valor);
    // Muestra los elementos separados por un espacio.
    void mostrar() const;
};

template <typename T>
Vector<T>::Vector() {
    cantidad = 0;
    capacidad = CAPACIDAD_INICIAL;
    datos = new T[capacidad];
}

template <typename T>
Vector<T>::Vector(const Vector<T>& otro) {
    cantidad = otro.cantidad;
    capacidad = otro.capacidad;
    // Un bloque propio: si solo se copiara el puntero, los dos lo liberarian.
    datos = new T[capacidad];
    for (int i = 0; i < cantidad; i++) {
        *(datos + i) = *(otro.datos + i);       // datos[i] = otro.datos[i];
    }
}

template <typename T>
Vector<T>& Vector<T>::operator=(const Vector<T>& otro) {
    if (this == &otro) {
        return *this;
    }
    // Primero se copia en un bloque nuevo y despues se libera el anterior.
    T* nuevo = new T[otro.capacidad];
    for (int i = 0; i < otro.cantidad; i++) {
        *(nuevo + i) = *(otro.datos + i);       // nuevo[i] = otro.datos[i];
    }
    delete[] datos;
    datos = nuevo;
    cantidad = otro.cantidad;
    capacidad = otro.capacidad;
    return *this;
}

template <typename T>
Vector<T>::~Vector() {
    delete[] datos;
}

template <typename T>
void Vector<T>::crecer() {
    int nuevaCapacidad = capacidad * 2;
    T* nuevo = new T[nuevaCapacidad];
    // Cada elemento pasa al bloque nuevo: crecer recorre los cantidad elementos.
    for (int i = 0; i < cantidad; i++) {
        *(nuevo + i) = *(datos + i);            // nuevo[i] = datos[i];
    }
    delete[] datos;
    datos = nuevo;
    capacidad = nuevaCapacidad;
}

template <typename T>
int Vector<T>::getCantidad() const {
    return cantidad;
}

template <typename T>
int Vector<T>::getCapacidad() const {
    return capacidad;
}

template <typename T>
bool Vector<T>::indiceValido(int indice) const {
    return indice >= 0 && indice < cantidad;
}

template <typename T>
void Vector<T>::agregar(const T& valor) {
    if (cantidad == capacidad) {
        crecer();
    }
    *(datos + cantidad) = valor;                // datos[cantidad] = valor;
    cantidad++;
}

template <typename T>
T Vector<T>::obtener(int indice) const {
    return *(datos + indice);                   // return datos[indice];
}

template <typename T>
void Vector<T>::asignar(int indice, const T& valor) {
    *(datos + indice) = valor;                  // datos[indice] = valor;
}

template <typename T>
void Vector<T>::mostrar() const {
    for (int i = 0; i < cantidad; i++) {
        if (i > 0) {
            std::cout << " ";
        }
        std::cout << *(datos + i);              // datos[i]
    }
    std::cout << std::endl;
}

#endif

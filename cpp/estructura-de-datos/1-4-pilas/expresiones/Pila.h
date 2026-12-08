#ifndef PILA_H
#define PILA_H

#include <cstddef>

// Un nodo de la pila: guarda un dato de tipo T y apunta al nodo de abajo.
template <typename T>
class NodoPila {
private:
    T dato;
    NodoPila<T>* sig;

public:
    // Crea un nodo con el dato dado y sin nodo debajo (sig queda en NULL).
    NodoPila(const T& valor);
    // Devuelve el dato guardado.
    T getDato() const;
    // Devuelve el nodo de abajo, o NULL si este es el fondo.
    NodoPila<T>* getSig() const;
    // Engancha este nodo sobre otro.
    void setSig(NodoPila<T>* siguiente);
};

// La misma pila con nodos para cualquier tipo T: Pila<char> guarda operadores y
// parentesis, Pila<int> guarda numeros. Por ser una plantilla, la clase y sus
// metodos van enteros en este .h.
template <typename T>
class Pila {
private:
    NodoPila<T>* tope;
    int cantidad;

public:
    // Crea una pila vacia (tope en NULL).
    Pila();
    // Libera todos los nodos.
    ~Pila();
    // Devuelve true si no tiene datos.
    bool estaVacia() const;
    // Devuelve cuantos datos tiene.
    int getCantidad() const;
    // Pone valor en un nodo nuevo, encima de la cima.
    void apilar(const T& valor);
    // Quita el nodo de la cima, deja su dato en valor y lo libera; devuelve false si esta vacia.
    bool desapilar(T& valor);
    // Deja en valor el dato de la cima sin quitarlo; devuelve false si esta vacia.
    bool cima(T& valor) const;
};

template <typename T>
NodoPila<T>::NodoPila(const T& valor) {
    dato = valor;
    sig = NULL;
}

template <typename T>
T NodoPila<T>::getDato() const {
    return dato;
}

template <typename T>
NodoPila<T>* NodoPila<T>::getSig() const {
    return sig;
}

template <typename T>
void NodoPila<T>::setSig(NodoPila<T>* siguiente) {
    sig = siguiente;
}

template <typename T>
Pila<T>::Pila() {
    tope = NULL;
    cantidad = 0;
}

template <typename T>
Pila<T>::~Pila() {
    while (tope != NULL) {
        NodoPila<T>* aux = tope;
        tope = tope->getSig();
        delete aux;
    }
}

template <typename T>
bool Pila<T>::estaVacia() const {
    return tope == NULL;
}

template <typename T>
int Pila<T>::getCantidad() const {
    return cantidad;
}

template <typename T>
void Pila<T>::apilar(const T& valor) {
    NodoPila<T>* nuevo = new NodoPila<T>(valor);
    nuevo->setSig(tope);
    tope = nuevo;
    cantidad++;
}

template <typename T>
bool Pila<T>::desapilar(T& valor) {
    if (estaVacia()) {
        return false;
    }
    NodoPila<T>* aux = tope;
    valor = aux->getDato();
    tope = tope->getSig();
    delete aux;
    cantidad--;
    return true;
}

template <typename T>
bool Pila<T>::cima(T& valor) const {
    if (estaVacia()) {
        return false;
    }
    valor = tope->getDato();
    return true;
}

#endif

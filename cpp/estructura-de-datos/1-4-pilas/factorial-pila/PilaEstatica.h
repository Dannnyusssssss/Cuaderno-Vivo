#ifndef PILAESTATICA_H
#define PILAESTATICA_H

// Cuantos datos caben en la pila: el arreglo es estatico y no crece.
const int MAX_PILA = 5;

// Una pila de enteros en un arreglo estatico dentro del objeto: el ultimo que
// entra es el primero que sale. tope es el indice de la cima (-1 si esta vacia).
class PilaEstatica {
private:
    int datos[MAX_PILA];
    int tope;

public:
    // Crea una pila vacia (tope en -1).
    PilaEstatica();
    // Devuelve true si no tiene datos.
    bool estaVacia() const;
    // Devuelve true si ya no cabe ninguno mas.
    bool estaLlena() const;
    // Devuelve cuantos datos tiene.
    int getCantidad() const;
    // Pone valor en la cima; devuelve false si la pila esta llena.
    bool apilar(int valor);
    // Quita el dato de la cima y lo deja en valor; devuelve false si esta vacia.
    bool desapilar(int& valor);
    // Deja en valor el dato de la cima sin quitarlo; devuelve false si esta vacia.
    bool cima(int& valor) const;
    // Muestra los datos de la cima al fondo: 3 8 5.
    void mostrar() const;
};

#endif

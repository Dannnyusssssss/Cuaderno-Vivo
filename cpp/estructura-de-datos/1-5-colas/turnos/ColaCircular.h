#ifndef COLACIRCULAR_H
#define COLACIRCULAR_H

// Cuantos datos caben en la cola circular: el arreglo es estatico y no crece.
const int MAX_CIRCULAR = 5;

// Una cola de enteros en un arreglo estatico dentro del objeto, usado en circulo:
// despues de la ultima celda sigue la 0. frente es el primero que sale, fin el
// ultimo que entro y cantidad dice cuantos hay (asi se distingue vacia de llena).
class ColaCircular {
private:
    int datos[MAX_CIRCULAR];
    int frente;
    int fin;
    int cantidad;

public:
    // Crea una cola vacia: frente en 0, fin en -1 y cantidad en 0.
    ColaCircular();
    // Devuelve true si no tiene datos.
    bool estaVacia() const;
    // Devuelve true si estan ocupadas todas las celdas.
    bool estaLlena() const;
    // Devuelve cuantos datos tiene.
    int getCantidad() const;
    // Devuelve el indice del primero que sale.
    int getFrente() const;
    // Devuelve el indice del ultimo que entro (-1 si aun no entro ninguno).
    int getFin() const;
    // Pone valor al final, dando la vuelta si hace falta; false si esta llena.
    bool encolar(int valor);
    // Quita el del frente y lo deja en valor; devuelve false si esta vacia.
    bool desencolar(int& valor);
    // Deja en valor el del frente sin quitarlo; devuelve false si esta vacia.
    bool verFrente(int& valor) const;
    // Muestra los datos del frente al fin, dando la vuelta: 3 7 9 1.
    void mostrar() const;
};

#endif

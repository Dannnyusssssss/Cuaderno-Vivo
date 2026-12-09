#ifndef COLALINEAL_H
#define COLALINEAL_H

// Cuantos datos caben en la cola lineal: el arreglo es estatico y no crece.
const int MAX_LINEAL = 5;

// Una cola de enteros en un arreglo estatico dentro del objeto: se entra por fin
// y se sale por frente. Los dos indices solo avanzan, asi que las celdas que
// quedan delante de frente ya no se vuelven a usar (el espacio perdido).
class ColaLineal {
private:
    int datos[MAX_LINEAL];
    int frente;
    int fin;

public:
    // Crea una cola vacia: frente en 0 y fin en -1.
    ColaLineal();
    // Devuelve true si no tiene datos (fin quedo antes que frente).
    bool estaVacia() const;
    // Devuelve true si fin llego a la ultima celda, aunque haya libres delante.
    bool estaLlena() const;
    // Devuelve cuantos datos tiene.
    int getCantidad() const;
    // Devuelve el indice del primero que sale.
    int getFrente() const;
    // Devuelve el indice del ultimo que entro (-1 si aun no entro ninguno).
    int getFin() const;
    // Pone valor al final; devuelve false si fin ya esta en la ultima celda.
    bool encolar(int valor);
    // Quita el del frente y lo deja en valor; devuelve false si esta vacia.
    bool desencolar(int& valor);
    // Deja en valor el del frente sin quitarlo; devuelve false si esta vacia.
    bool verFrente(int& valor) const;
    // Muestra los datos del frente al fin: 5 8 3.
    void mostrar() const;
};

#endif

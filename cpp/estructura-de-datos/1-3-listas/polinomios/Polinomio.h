#ifndef POLINOMIO_H
#define POLINOMIO_H

#include "Termino.h"

// Polinomio de una variable como lista enlazada de terminos, con los exponentes
// de mayor a menor y sin dos terminos con el mismo exponente.
class Polinomio {
private:
    Termino* primero;
    // Copia al final de este polinomio (vacio) los terminos de otro, en su orden.
    void copiarDe(const Polinomio& otro);

public:
    // Crea el polinomio 0 (sin terminos).
    Polinomio();
    // Copia profunda: terminos nuevos con los mismos valores.
    Polinomio(const Polinomio& otro);
    // Libera todos los terminos.
    ~Polinomio();
    // Asignacion con copia profunda (libera los terminos que tenia).
    Polinomio& operator=(const Polinomio& otro);
    // Devuelve true si es el polinomio 0.
    bool estaVacio() const;
    // Suma coef * x^exp: lo inserta en su lugar o lo junta con el del mismo exponente.
    void agregarTermino(int coef, int exp);
    // Devuelve un polinomio nuevo con la suma de este y otro.
    Polinomio sumar(const Polinomio& otro) const;
    // Devuelve el valor del polinomio para x.
    int evaluar(int x) const;
    // Muestra el polinomio: 3x^4 + 2x - 5.
    void mostrar() const;
    // Libera todos los terminos y lo deja en 0.
    void vaciar();
};

#endif

#include "Polinomio.h"
#include <cstddef>
#include <iostream>

using namespace std;

Polinomio::Polinomio() {
    primero = NULL;
}

Polinomio::Polinomio(const Polinomio& otro) {
    primero = NULL;
    copiarDe(otro);
}

Polinomio::~Polinomio() {
    vaciar();
}

Polinomio& Polinomio::operator=(const Polinomio& otro) {
    if (this != &otro) {
        vaciar();
        copiarDe(otro);
    }
    return *this;
}

void Polinomio::copiarDe(const Polinomio& otro) {
    // fin recuerda el ultimo termino copiado, para enganchar el siguiente sin recorrer.
    Termino* fin = NULL;
    Termino* aux = otro.primero;
    while (aux != NULL) {
        Termino* nuevo = new Termino(aux->getCoeficiente(), aux->getExponente());
        if (fin == NULL) {
            primero = nuevo;
        } else {
            fin->setSig(nuevo);
        }
        fin = nuevo;
        aux = aux->getSig();
    }
}

bool Polinomio::estaVacio() const {
    return primero == NULL;
}

void Polinomio::agregarTermino(int coef, int exp) {
    if (coef == 0) {
        return;
    }
    // anterior queda en el ultimo termino con exponente mayor que exp.
    Termino* anterior = NULL;
    Termino* aux = primero;
    while (aux != NULL && aux->getExponente() > exp) {
        anterior = aux;
        aux = aux->getSig();
    }
    if (aux != NULL && aux->getExponente() == exp) {
        // Ya hay un termino con ese exponente: se suman los coeficientes.
        int suma = aux->getCoeficiente() + coef;
        if (suma != 0) {
            aux->setCoeficiente(suma);
            return;
        }
        // Se anulan: el termino sale de la lista.
        if (anterior == NULL) {
            primero = aux->getSig();
        } else {
            anterior->setSig(aux->getSig());
        }
        delete aux;
        return;
    }
    // Termino nuevo entre anterior y aux.
    Termino* nuevo = new Termino(coef, exp);
    nuevo->setSig(aux);
    if (anterior == NULL) {
        primero = nuevo;
    } else {
        anterior->setSig(nuevo);
    }
}

Polinomio Polinomio::sumar(const Polinomio& otro) const {
    Polinomio resultado(*this);
    Termino* aux = otro.primero;
    while (aux != NULL) {
        resultado.agregarTermino(aux->getCoeficiente(), aux->getExponente());
        aux = aux->getSig();
    }
    return resultado;
}

int Polinomio::evaluar(int x) const {
    int total = 0;
    Termino* aux = primero;
    while (aux != NULL) {
        int potencia = 1;
        for (int i = 0; i < aux->getExponente(); i++) {
            potencia = potencia * x;
        }
        total = total + aux->getCoeficiente() * potencia;
        aux = aux->getSig();
    }
    return total;
}

void Polinomio::mostrar() const {
    if (primero == NULL) {
        cout << "0" << endl;
        return;
    }
    Termino* aux = primero;
    while (aux != NULL) {
        int coef = aux->getCoeficiente();
        int exp = aux->getExponente();
        // El signo: el primer termino lo escribe pegado y solo si es negativo.
        if (aux == primero) {
            if (coef < 0) {
                cout << "-";
            }
        } else if (coef < 0) {
            cout << " - ";
        } else {
            cout << " + ";
        }
        int valor = coef < 0 ? -coef : coef;
        // El 1 no se escribe delante de x (x^2, no 1x^2), salvo en el termino independiente.
        if (valor != 1 || exp == 0) {
            cout << valor;
        }
        if (exp >= 1) {
            cout << "x";
        }
        if (exp >= 2) {
            cout << "^" << exp;
        }
        aux = aux->getSig();
    }
    cout << endl;
}

void Polinomio::vaciar() {
    while (primero != NULL) {
        Termino* aux = primero;
        primero = primero->getSig();
        delete aux;
    }
}

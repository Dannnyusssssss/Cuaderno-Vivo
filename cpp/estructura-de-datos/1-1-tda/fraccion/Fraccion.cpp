#include <iostream>
#include "Fraccion.h"

using namespace std;

Fraccion::Fraccion() {
    num = 0;
    den = 1;
}

Fraccion::Fraccion(int numerador, int denominador) {
    num = numerador;
    den = denominador;
    simplificar();
}

void Fraccion::simplificar() {
    // El signo va en el numerador: 3/-4 queda -3/4.
    if (den < 0) {
        num = -num;
        den = -den;
    }
    // Maximo comun divisor por el algoritmo de Euclides, con los valores positivos.
    int a = num < 0 ? -num : num;
    int b = den;
    while (b != 0) {
        int resto = a % b;
        a = b;
        b = resto;
    }
    // a es el mcd; con num = 0 vale den, y la fraccion queda 0/1.
    num = num / a;
    den = den / a;
}

int Fraccion::getNum() const {
    return num;
}

int Fraccion::getDen() const {
    return den;
}

Fraccion Fraccion::operator+(const Fraccion& otra) const {
    // a/b + c/d = (a*d + c*b) / (b*d); el constructor simplifica.
    return Fraccion(num * otra.den + otra.num * den, den * otra.den);
}

Fraccion Fraccion::operator-(const Fraccion& otra) const {
    return Fraccion(num * otra.den - otra.num * den, den * otra.den);
}

Fraccion Fraccion::operator*(const Fraccion& otra) const {
    return Fraccion(num * otra.num, den * otra.den);
}

Fraccion Fraccion::operator/(const Fraccion& otra) const {
    // Dividir es multiplicar por la inversa: (a/b) / (c/d) = (a*d) / (b*c).
    return Fraccion(num * otra.den, den * otra.num);
}

bool Fraccion::operator==(const Fraccion& otra) const {
    // Las dos estan simplificadas: basta comparar numerador y denominador.
    return num == otra.num && den == otra.den;
}

ostream& operator<<(ostream& salida, const Fraccion& f) {
    salida << f.getNum() << "/" << f.getDen();
    return salida;
}

istream& operator>>(istream& entrada, Fraccion& f) {
    int numerador = 0;
    int denominador = 1;
    char barra = ' ';
    entrada >> numerador >> barra >> denominador;
    // Sin la barra o con denominador 0 no es una fraccion: se marca el error.
    if (entrada && (barra != '/' || denominador == 0)) {
        entrada.setstate(ios::failbit);
    }
    if (entrada) {
        f = Fraccion(numerador, denominador);
    }
    return entrada;
}

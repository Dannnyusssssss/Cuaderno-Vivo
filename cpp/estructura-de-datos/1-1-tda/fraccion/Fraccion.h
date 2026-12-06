#ifndef FRACCION_H
#define FRACCION_H

#include <iostream>

// Una fraccion num/den, siempre simplificada y con el denominador positivo. No pide
// memoria dinamica: la copia que pone C++ (campo a campo) le basta.
class Fraccion {
private:
    int num;
    int den;
    // Divide num y den por su maximo comun divisor y deja el signo en num.
    void simplificar();

public:
    // Crea la fraccion 0/1.
    Fraccion();
    // Crea numerador/denominador ya simplificada (denominador distinto de 0: main lo comprueba).
    Fraccion(int numerador, int denominador);
    // Devuelve el numerador.
    int getNum() const;
    // Devuelve el denominador (siempre positivo).
    int getDen() const;
    // a + b: devuelve la suma, sin cambiar a ni b.
    Fraccion operator+(const Fraccion& otra) const;
    // a - b: devuelve la resta.
    Fraccion operator-(const Fraccion& otra) const;
    // a * b: devuelve el producto.
    Fraccion operator*(const Fraccion& otra) const;
    // a / b: devuelve el cociente (otra distinta de 0: main lo comprueba).
    Fraccion operator/(const Fraccion& otra) const;
    // a == b: devuelve true si las dos representan el mismo numero.
    bool operator==(const Fraccion& otra) const;
};

// cout << f: escribe la fraccion como num/den.
std::ostream& operator<<(std::ostream& salida, const Fraccion& f);
// cin >> f: lee num/den; si falta la barra o den es 0, marca el error en entrada.
std::istream& operator>>(std::istream& entrada, Fraccion& f);

#endif

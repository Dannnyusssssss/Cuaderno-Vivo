#ifndef POTENCIA_H
#define POTENCIA_H

// Las dos calculan b elevado a e y suman en mult cada multiplicacion que hacen.
// Precondicion: e >= 0 y el resultado cabe en un long long.

// Multiplica b por si mismo e veces: e multiplicaciones, Theta(e).
long long potenciaLenta(long long b, int e, int& mult);

// b^e = (b^(e/2))^2, por b si e es impar: T(e) = T(e / 2) + 1 o 2, Theta(log e).
long long potenciaRapida(long long b, int e, int& mult);

#endif

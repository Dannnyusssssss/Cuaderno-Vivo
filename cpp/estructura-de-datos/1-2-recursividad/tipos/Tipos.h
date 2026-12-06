#ifndef TIPOS_H
#define TIPOS_H

// Dice si n es par llamando a esImpar (recursion indirecta). Precondicion: n >= 0.
bool esPar(int n);
// Dice si n es impar llamando a esPar (recursion indirecta). Precondicion: n >= 0.
bool esImpar(int n);
// Funcion de Ackermann: un argumento de la llamada es otra llamada (recursion anidada).
// Precondicion: m >= 0 y n >= 0; crece muy rapido, por eso main pone topes chicos.
int ackermann(int m, int n);

#endif

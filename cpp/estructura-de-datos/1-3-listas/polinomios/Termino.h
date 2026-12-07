#ifndef TERMINO_H
#define TERMINO_H

// Un termino de un polinomio (coeficiente * x^exponente) y el puntero al siguiente.
class Termino {
private:
    int coeficiente;
    int exponente;
    Termino* sig;

public:
    // Crea un termino sin siguiente (sig queda en NULL).
    Termino(int coef, int exp);
    // Devuelve el coeficiente.
    int getCoeficiente() const;
    // Devuelve el exponente.
    int getExponente() const;
    // Devuelve el siguiente termino, o NULL si este es el ultimo.
    Termino* getSig() const;
    // Cambia el coeficiente (al sumar un termino del mismo exponente).
    void setCoeficiente(int coef);
    // Enlaza este termino con el siguiente.
    void setSig(Termino* siguiente);
};

#endif

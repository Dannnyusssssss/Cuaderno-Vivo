#ifndef ARREGLO_H
#define ARREGLO_H

// Un arreglo de enteros en el heap que administra su propia memoria (regla de tres: destructor,
// constructor de copia y operator=).
class Arreglo {
private:
    int* datos;
    int tam;

public:
    // Crea un arreglo de n enteros en el heap, todos en 0 (n debe ser mayor que 0:
    // main lo comprueba antes).
    Arreglo(int n);
    // Constructor de copia: pide un bloque propio y copia cada valor (copia profunda).
    Arreglo(const Arreglo& otro);
    // Asignacion: copia los valores del otro en un bloque nuevo y libera el anterior.
    Arreglo& operator=(const Arreglo& otro);
    // Libera el bloque del heap con delete[].
    ~Arreglo();
    // Devuelve cuantos enteros tiene.
    int getTam() const;
    // Devuelve true si indice esta entre 0 y tam - 1.
    bool indiceValido(int indice) const;
    // Escribe valor en la posicion indice (indice valido).
    void asignar(int indice, int valor);
    // Devuelve el valor de la posicion indice (indice valido).
    int obtener(int indice) const;
    // Intercambia los valores de las posiciones i y j (indices validos).
    void intercambiar(int i, int j);
    // Muestra los valores separados por un espacio.
    void mostrar() const;
};

#endif

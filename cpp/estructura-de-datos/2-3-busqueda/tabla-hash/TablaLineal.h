#ifndef TABLALINEAL_H
#define TABLALINEAL_H

// Tabla hash con sondeo lineal (direccionamiento abierto): las claves van en
// el mismo arreglo; si su casilla esta ocupada, prueban la siguiente.
// Las claves son enteros >= 0: -1 marca una casilla libre.
class TablaLineal {
private:
    int* tabla;
    int m;
    // Devuelve la casilla de la clave: el residuo de dividirla entre m.
    int hash(int x) const;

public:
    // Crea una tabla de tam casillas, todas libres (-1).
    TablaLineal(int tam);
    // Libera el arreglo.
    ~TablaLineal();
    // Guarda la clave en su casilla o en la siguiente libre, dando la vuelta.
    // Devuelve false si la tabla esta llena.
    bool insertar(int x);
    // Devuelve la casilla donde esta la clave, o -1 si no esta.
    // Para en la primera casilla libre: la clave no pudo quedar despues.
    int buscar(int x) const;
    // Muestra cada casilla con su clave, o "-" si esta libre.
    void mostrar() const;
};

#endif

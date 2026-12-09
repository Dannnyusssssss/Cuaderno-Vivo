#ifndef BANCO_H
#define BANCO_H

#include "ColaCircular.h"
#include "ColaPrioridad.h"

// Atencion por turnos con dos colas: los clientes con prioridad (0 = el mas
// urgente) pasan antes que los normales, y los normales esperan en una sala de
// MAX_CIRCULAR sillas. Cada cliente recibe un numero de turno: 1, 2, 3...
class Banco {
private:
    ColaCircular normales;
    ColaPrioridad preferentes;
    int siguienteTurno;
    int atendidos;

public:
    // Abre el banco sin nadie esperando; el primer turno es el 1.
    Banco();
    // Da un turno normal y devuelve su numero; -1 si la sala esta llena.
    int llegaNormal();
    // Da un turno con prioridad (0 = el mas urgente) y devuelve su numero;
    // -1 si la prioridad no va de 0 a PRIORIDAD_MAX.
    int llegaConPrioridad(int prioridad);
    // Atiende al siguiente: el de numero de prioridad menor (el mas urgente) y, si no
    // hay, el primero de la sala. Deja su turno y su prioridad (-1 si era normal: sin prioridad);
    // false si no hay nadie.
    bool atender(int& turno, int& prioridad);
    // Devuelve cuantos clientes esperan, en las dos colas.
    int getEsperando() const;
    // Devuelve cuantos clientes se atendieron.
    int getAtendidos() const;
    // Muestra las dos colas en el orden en que pasaran.
    void mostrar() const;
};

#endif

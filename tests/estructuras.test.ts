// Modelos de listas, pilas y colas (Hito 5 A): bordes (vacía, llena, un
// elemento), topes aprobados (6 nodos; 5 en doble y bicola; arreglos de 1 a 6
// con valores de −99 a 99), la circular con módulo y la prioridad estable.
import { describe, expect, it } from 'vitest';
import { TOPES_ESTRUCTURAS, type Operacion } from '../src/engines/estructuras/comun.ts';
import * as L from '../src/engines/estructuras/lista.ts';
import * as P from '../src/engines/estructuras/pila.ts';
import * as C from '../src/engines/estructuras/cola.ts';

/** El estado de una operación que tenía que salir bien. */
const bien = <E, V>(r: Operacion<E, V>): { estado: E; valor: V } => {
  if (!r.ok) throw new Error(`falló: ${r.motivo}`);
  return { estado: r.estado, valor: r.valor };
};
/** Aplica una operación varias veces. */
const varias = <E>(inicio: E, n: number, f: (e: E, k: number) => Operacion<E, unknown>): E => {
  let e = inicio;
  for (let k = 0; k < n; k += 1) e = bien(f(e, k)).estado;
  return e;
};

describe('topes aprobados', () => {
  it('6 nodos; 5 en doble y bicola; capacidad 1 a 6; celdas de −99 a 99', () => {
    expect(TOPES_ESTRUCTURAS).toMatchObject({
      nodos: 6,
      nodosDobles: 5,
      capacidad: 6,
      valorCelda: 99,
    });
    expect(L.topeDeLista('simple')).toBe(6);
    expect(L.topeDeLista('circular')).toBe(6);
    expect(L.topeDeLista('doble')).toBe(5);
  });

  it('valores fuera de rango o no enteros: lanzan (vienen validados del borde)', () => {
    expect(() => L.insertarInicio(L.listaVacia('simple'), 1000)).toThrow();
    expect(() => L.insertarInicio(L.listaVacia('simple'), 1.5)).toThrow();
    expect(() => L.insertarInicio(L.listaVacia('simple'), Number.NaN)).toThrow();
    expect(() => P.apilarEstatica(P.pilaEstaticaVacia(3), 100)).toThrow();
    expect(() => P.pilaEstaticaVacia(0)).toThrow();
    expect(() => P.pilaEstaticaVacia(7)).toThrow();
    expect(() => C.colaCircularVacia(7)).toThrow();
    expect(() => C.encolarPrioridad(C.colaPrioridadVacia(), 1, 10)).toThrow();
    expect(() => L.listaCon('doble', [1, 2, 3, 4, 5, 6])).toThrow();
    // Llena o vacía no esconden un valor inválido.
    const llena = varias(P.pilaEstaticaVacia(1), 1, (p) => P.apilarEstatica(p, 1));
    expect(() => P.apilarEstatica(llena, 100)).toThrow();
    const cola = varias(C.colaCircularVacia(1), 1, (c) => C.encolarCircular(c, 1));
    expect(() => C.encolarCircular(cola, 100)).toThrow();
    expect(() => L.eliminarValor(L.listaVacia('simple'), 5000)).toThrow();
  });
});

describe('listas', () => {
  it.each(['simple', 'doble', 'circular'] as const)('%s: vacía, un elemento y llena', (tipo) => {
    const vacia = L.listaVacia(tipo);
    expect(L.eliminarInicio(vacia)).toEqual({ ok: false, motivo: 'vacia' });
    expect(L.eliminarFinal(vacia)).toEqual({ ok: false, motivo: 'vacia' });
    expect(L.eliminarValor(vacia, 1)).toEqual({ ok: false, motivo: 'vacia' });
    expect(L.buscar(vacia, 1)).toEqual({ posicion: -1, visitados: 0 });
    const uno = bien(L.insertarFinal(vacia, 7)).estado;
    expect(L.recorrer(uno)).toEqual([7]);
    expect(bien(L.eliminarFinal(uno))).toEqual({ estado: vacia, valor: 7 });
    expect(bien(L.eliminarInicio(uno))).toEqual({ estado: vacia, valor: 7 });
    const tope = L.topeDeLista(tipo);
    const llena = varias(vacia, tope, (l, k) => L.insertarFinal(l, k));
    expect(L.recorrer(llena)).toHaveLength(tope);
    expect(L.insertarFinal(llena, 1)).toEqual({ ok: false, motivo: 'llena' });
    expect(L.insertarInicio(llena, 1)).toEqual({ ok: false, motivo: 'llena' });
    expect(L.insertarOrdenado(llena, 1)).toEqual({ ok: false, motivo: 'llena' });
  });

  it('insertar al inicio, al final y ordenado; eliminar por valor; buscar', () => {
    let l = L.listaCon('simple', [3, 8]);
    l = bien(L.insertarInicio(l, 1)).estado;
    l = bien(L.insertarFinal(l, 9)).estado;
    const ordenado = bien(L.insertarOrdenado(l, 5));
    expect(ordenado.valor).toBe(2);
    expect(L.recorrer(ordenado.estado)).toEqual([1, 3, 5, 8, 9]);
    expect(L.buscar(ordenado.estado, 8)).toEqual({ posicion: 3, visitados: 4 });
    expect(L.buscar(ordenado.estado, 4)).toEqual({ posicion: -1, visitados: 5 });
    expect(L.eliminarValor(ordenado.estado, 4)).toEqual({ ok: false, motivo: 'no-esta' });
    expect(L.recorrer(bien(L.eliminarValor(ordenado.estado, 5)).estado)).toEqual([1, 3, 8, 9]);
    // Con repetidos, el ordenado entra después de los iguales y se elimina el primero.
    const rep = L.listaCon('simple', [2, 2]);
    expect(bien(L.insertarOrdenado(rep, 2)).valor).toBe(2);
  });

  it('doble: se recorre al revés; las otras no', () => {
    expect(L.recorrerAlReves(L.listaCon('doble', [1, 2, 3]))).toEqual([3, 2, 1]);
    expect(() => L.recorrerAlReves(L.listaCon('simple', [1]))).toThrow();
  });

  it('circular: después del último vuelve al primero', () => {
    const c = L.listaCon('circular', [3, 5, 8]);
    expect(L.siguienteCircular(c, 2)).toBe(0);
    expect(L.siguienteCircular(c, 0)).toBe(1);
    expect(() => L.siguienteCircular(L.listaVacia('circular'), 0)).toThrow();
    expect(() => L.siguienteCircular(L.listaCon('simple', [1]), 0)).toThrow();
  });
});

describe('pila estática', () => {
  it('vacía, un elemento, llena; lo desapilado sigue escrito', () => {
    const vacia = P.pilaEstaticaVacia(3);
    expect(P.estaVaciaEstatica(vacia)).toBe(true);
    expect(P.desapilarEstatica(vacia)).toEqual({ ok: false, motivo: 'vacia' });
    expect(P.cimaEstatica(vacia)).toBeUndefined();
    const uno = bien(P.apilarEstatica(vacia, 4)).estado;
    expect(uno).toEqual({ datos: [4, null, null], tope: 0 });
    expect(P.cimaEstatica(uno)).toBe(4);
    const llena = varias(vacia, 3, (p, k) => P.apilarEstatica(p, k + 1));
    expect(P.estaLlenaEstatica(llena)).toBe(true);
    expect(P.apilarEstatica(llena, 9)).toEqual({ ok: false, motivo: 'llena' });
    const d = bien(P.desapilarEstatica(llena));
    expect(d.valor).toBe(3);
    expect(d.estado).toEqual({ datos: [1, 2, 3], tope: 1 });
    expect(P.contenidoEstatica(d.estado)).toEqual([1, 2]);
    // Apilar encima de lo que quedó escrito lo pisa.
    expect(bien(P.apilarEstatica(d.estado, -99)).estado.datos).toEqual([1, 2, -99]);
  });

  it('capacidad 1: llena con un elemento', () => {
    const p = bien(P.apilarEstatica(P.pilaEstaticaVacia(1), 5)).estado;
    expect(P.estaLlenaEstatica(p) && !P.estaVaciaEstatica(p)).toBe(true);
  });
});

describe('pila dinámica', () => {
  it('vacía, un elemento y el tope de 6 nodos', () => {
    const vacia = P.pilaDinamicaVacia();
    expect(P.desapilarDinamica(vacia)).toEqual({ ok: false, motivo: 'vacia' });
    expect(P.cimaDinamica(bien(P.apilarDinamica(vacia, 8)).estado)).toBe(8);
    const llena = varias(vacia, 6, (p, k) => P.apilarDinamica(p, k));
    expect(P.apilarDinamica(llena, 1)).toEqual({ ok: false, motivo: 'llena' });
    expect(bien(P.desapilarDinamica(llena)).valor).toBe(5);
  });
});

describe('cola lineal', () => {
  it('vacía, un elemento, llena y el espacio perdido', () => {
    const vacia = C.colaLinealVacia(3);
    expect(C.estaVaciaLineal(vacia)).toBe(true);
    expect(C.desencolarLineal(vacia)).toEqual({ ok: false, motivo: 'vacia' });
    const uno = bien(C.encolarLineal(vacia, 4)).estado;
    expect(uno).toMatchObject({ frente: 0, fin: 0 });
    const llena = varias(vacia, 3, (c, k) => C.encolarLineal(c, k + 1));
    expect(C.encolarLineal(llena, 9)).toEqual({ ok: false, motivo: 'llena' });
    const despues = bien(C.desencolarLineal(llena));
    expect(despues.valor).toBe(1);
    // Hay una celda libre delante, pero fin ya llegó al final: sigue «llena».
    expect(C.celdasPerdidas(despues.estado)).toBe(1);
    expect(C.encolarLineal(despues.estado, 9)).toEqual({ ok: false, motivo: 'llena' });
    expect(C.contenidoLineal(despues.estado)).toEqual([2, 3]);
    const sinNada = varias(despues.estado, 2, (c) => C.desencolarLineal(c));
    expect(C.estaVaciaLineal(sinNada)).toBe(true);
  });
});

describe('cola circular', () => {
  it('vacía, un elemento, llena y la vuelta con módulo', () => {
    const vacia = C.colaCircularVacia(5);
    expect(C.desencolarCircular(vacia)).toEqual({ ok: false, motivo: 'vacia' });
    const uno = bien(C.encolarCircular(vacia, 4)).estado;
    expect(uno).toMatchObject({ frente: 0, fin: 0, cantidad: 1 });
    let c = varias(vacia, 5, (x, k) => C.encolarCircular(x, [4, 7, 2, 9, 1][k] ?? 0));
    expect(C.estaLlenaCircular(c)).toBe(true);
    expect(C.encolarCircular(c, 6)).toEqual({ ok: false, motivo: 'llena' });
    c = varias(c, 3, (x) => C.desencolarCircular(x));
    expect(c).toMatchObject({ frente: 3, fin: 4, cantidad: 2 });
    // El ejemplo de la maqueta: encolar el 6 da la vuelta (fin = (4 + 1) % 5 = 0).
    c = bien(C.encolarCircular(c, 6)).estado;
    expect(c).toMatchObject({ datos: [6, 7, 2, 9, 1], frente: 3, fin: 0, cantidad: 3 });
    expect(C.contenidoCircular(c)).toEqual([9, 1, 6]);
    // Vaciarla del todo: frente sigue dando la vuelta.
    c = varias(c, 3, (x) => C.desencolarCircular(x));
    expect(c).toMatchObject({ frente: 1, cantidad: 0 });
    expect(C.estaVaciaCircular(c)).toBe(true);
  });

  it('capacidad 1: entra uno, sale uno, otra vez', () => {
    let c = C.colaCircularVacia(1);
    for (const x of [5, -99, 99]) {
      c = bien(C.encolarCircular(c, x)).estado;
      expect(C.encolarCircular(c, 0)).toEqual({ ok: false, motivo: 'llena' });
      const s = bien(C.desencolarCircular(c));
      expect(s.valor).toBe(x);
      c = s.estado;
    }
  });
});

describe('cola dinámica y bicola', () => {
  it('cola dinámica: FIFO, vacía y tope de 6', () => {
    const llena = varias(C.colaDinamicaVacia(), 6, (c, k) => C.encolarDinamica(c, k));
    expect(C.encolarDinamica(llena, 1)).toEqual({ ok: false, motivo: 'llena' });
    expect(bien(C.desencolarDinamica(llena)).valor).toBe(0);
    expect(C.desencolarDinamica(C.colaDinamicaVacia())).toEqual({ ok: false, motivo: 'vacia' });
  });

  it('bicola: entra y sale por los dos extremos; tope de 5', () => {
    let b = C.bicolaVacia();
    b = bien(C.insertarFin(b, 2)).estado;
    b = bien(C.insertarFrente(b, 1)).estado;
    b = bien(C.insertarFin(b, 3)).estado;
    expect(b.datos).toEqual([1, 2, 3]);
    expect(bien(C.eliminarFin(b)).valor).toBe(3);
    expect(bien(C.eliminarFrente(b)).valor).toBe(1);
    const llena = varias(C.bicolaVacia(), 5, (x, k) => C.insertarFin(x, k));
    expect(C.insertarFrente(llena, 1)).toEqual({ ok: false, motivo: 'llena' });
    expect(C.insertarFin(llena, 1)).toEqual({ ok: false, motivo: 'llena' });
    expect(C.eliminarFrente(C.bicolaVacia())).toEqual({ ok: false, motivo: 'vacia' });
    expect(C.eliminarFin(C.bicolaVacia())).toEqual({ ok: false, motivo: 'vacia' });
    const una = bien(C.insertarFin(C.bicolaVacia(), 7)).estado;
    expect(bien(C.eliminarFrente(una)).estado.datos).toEqual([]);
  });
});

describe('cola de prioridad', () => {
  it('número menor primero; entre iguales, el que llegó antes (estable)', () => {
    let c = C.colaPrioridadVacia();
    const llegan: [number, number][] = [
      [10, 2],
      [20, 1],
      [30, 2],
      [40, 0],
      [50, 1],
    ];
    for (const [v, p] of llegan) c = bien(C.encolarPrioridad(c, v, p)).estado;
    const salen: number[] = [];
    while (c.datos.length > 0) {
      const s = bien(C.desencolarPrioridad(c));
      salen.push(s.valor.valor);
      c = s.estado;
    }
    expect(salen).toEqual([40, 20, 50, 10, 30]);
  });

  it('vacía, un elemento, tope de 6 y la posición donde entra', () => {
    expect(C.desencolarPrioridad(C.colaPrioridadVacia())).toEqual({ ok: false, motivo: 'vacia' });
    const uno = bien(C.encolarPrioridad(C.colaPrioridadVacia(), 5, 3));
    expect(uno.valor).toBe(0);
    expect(bien(C.encolarPrioridad(uno.estado, 6, 3)).valor).toBe(1);
    expect(bien(C.encolarPrioridad(uno.estado, 6, 0)).valor).toBe(0);
    const llena = varias(C.colaPrioridadVacia(), 6, (c, k) => C.encolarPrioridad(c, k, k % 3));
    expect(C.encolarPrioridad(llena, 1, 1)).toEqual({ ok: false, motivo: 'llena' });
  });
});

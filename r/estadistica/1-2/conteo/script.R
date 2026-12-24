# Regla del producto: dos letras (26) y dos dígitos (10).
26^2 * 10^2                   # con repetición
26 * 25 * 10 * 9              # sin repetir ninguno

# Permutaciones: el orden importa (oro, plata y bronce entre 8 corredores).
factorial(8) / factorial(8 - 3)

# Combinaciones: el orden no importa (comisión de 3 entre 10 personas).
choose(10, 3)

# Casos favorables entre casos posibles: exactamente 2 mujeres de 6 y 1 hombre de 4.
favorables <- choose(6, 2) * choose(4, 1)
favorables
favorables / choose(10, 3)

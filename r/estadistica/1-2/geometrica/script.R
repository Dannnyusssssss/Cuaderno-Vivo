p <- 0.25

# Primera victoria en el intento 4: tres fracasos y un éxito.
round((1 - p)^3 * p, 4)
round(dgeom(3, p), 4)           # R cuenta los fracasos: 4 - 1 = 3

# A más tardar en el intento 4: como mucho 3 fracasos.
round(pgeom(3, p), 4)
round(1 - (1 - p)^4, 4)

# Si se pone el número de intentos, sale otra probabilidad.
round(dgeom(4, p), 4)

c(intentos = 1 / p, fracasos = (1 - p) / p, varianza = (1 - p) / p^2)

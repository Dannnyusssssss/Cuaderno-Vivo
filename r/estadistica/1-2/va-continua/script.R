# La constante: el área total debe ser 1.
area <- integrate(function(x) x^2, 0, 3)$value
area
f <- function(x) x^2 / 9
integrate(f, 0, 3)$value

# Una probabilidad es un área.
round(integrate(f, 1, 2)$value, 4)

# E[X] y V[X]: sumas que ahora son integrales.
media <- integrate(function(x) x * f(x), 0, 3)$value
ex2 <- integrate(function(x) x^2 * f(x), 0, 3)$value
c(media = media, ex2 = ex2, varianza = ex2 - media^2)

# Una densidad no es una probabilidad: f(3) vale 1 y, aun así, P(X = 3) = 0.
f(3)

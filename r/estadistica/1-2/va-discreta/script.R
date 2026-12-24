x <- 0:3
f <- c(0.50, 0.25, 0.15, 0.10)
sum(f)                         # una f.d.p. suma 1
cumsum(f)                      # f.d.a.: F(x) = P(X <= x)

media <- sum(x * f)            # E[X]
media
ex2 <- sum(x^2 * f)            # E[X^2]
ex2
varianza <- ex2 - media^2      # V[X] = E[X^2] - E[X]^2
varianza
round(sqrt(varianza), 4)       # DE[X]

# Costo = 2 + 1.5 * X: la constante mueve la media, no la varianza.
2 + 1.5 * media
1.5^2 * varianza

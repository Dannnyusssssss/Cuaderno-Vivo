N <- 20    # población
R <- 6     # éxitos en la población (cables de fibra)
n <- 5     # muestra, sin devolver

# Exactamente 2: a mano y con dhyper(x, éxitos, fracasos, muestra).
round(choose(R, 2) * choose(N - R, n - 2) / choose(N, n), 4)
round(dhyper(2, R, N - R, n), 4)

round(1 - dhyper(0, R, N - R, n), 4)   # al menos uno

q <- R / N
c(media = n * q, varianza = round(n * q * (1 - q) * (N - n) / (N - 1), 4))

# Con devolución sería una binomial con p = R / N, y daría otra cosa.
round(dbinom(2, n, q), 4)

n <- 8
p <- 0.35

# Exactamente 3: a mano y con dbinom().
round(choose(n, 3) * p^3 * (1 - p)^(n - 3), 4)
round(dbinom(3, n, p), 4)

round(pbinom(2, n, p), 4)       # a lo sumo 2: P(X <= 2)
round(1 - pbinom(2, n, p), 4)   # al menos 3: P(X >= 3) = 1 - P(X <= 2)

c(media = n * p, varianza = n * p * (1 - p))

# Toda la distribución.
round(dbinom(0:n, n, p), 4)

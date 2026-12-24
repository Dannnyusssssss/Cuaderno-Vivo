tasa <- 1 / 10        # lambda = 1 / media: 0.1 mensajes por minuto
tasa

round(1 - exp(-tasa * 5), 4)       # P(X <= 5), a mano
round(pexp(5, tasa), 4)
round(1 - pexp(15, tasa), 4)       # P(X > 15)
round(qexp(0.5, tasa), 4)          # mediana, menor que la media

# Sin memoria: P(X > 15 | X > 5) es igual a P(X > 10).
round((1 - pexp(15, tasa)) / (1 - pexp(5, tasa)), 4)
round(1 - pexp(10, tasa), 4)

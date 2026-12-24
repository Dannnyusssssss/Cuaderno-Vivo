lambda <- 9 * 10 / 60             # llegadas esperadas en 10 minutos
lambda
round(dpois(0, lambda), 4)        # (a)
round(1 - ppois(2, lambda), 4)    # (b) al menos 3 = 1 - P(X <= 2)

tasa <- 9 / 60                    # llegadas por minuto
tasa
round(1 - pexp(10, tasa), 4)      # (c) igual que (a): nadie en 10 minutos
round(pexp(4, tasa), 4)           # (d)
round(qexp(0.9, tasa), 2)         # (e) minutos

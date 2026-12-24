# 15 por hora equivale a 2.5 en 10 minutos: la tasa va con el intervalo.
lambda <- 15 * 10 / 60
lambda

round(exp(-lambda) * lambda^3 / factorial(3), 4)   # exactamente 3, a mano
round(dpois(3, lambda), 4)
round(ppois(1, lambda), 4)        # a lo sumo 1
round(1 - ppois(1, lambda), 4)    # al menos 2

# Usar la tasa de una hora para 10 minutos da otra probabilidad.
round(dpois(3, 15), 4)

# Con n grande y p pequeña, la binomial se parece a la Poisson de media n * p.
round(dbinom(3, 1000, 0.0025), 4)

z <- (c(992, 1008) - 1000) / 5
z
aceptada <- pnorm(1008, 1000, 5) - pnorm(992, 1000, 5)
round(aceptada, 4)                          # (a)

# Cada botella es un ensayo: binomial con n = 10 y esa p.
round(dbinom(10, 10, aceptada), 4)          # (b)
round(1 - pbinom(8, 10, aceptada), 4)       # (c)

# (d) 992 debe quedar en z = qnorm(0.01): mu = 992 - z * sigma.
round(qnorm(0.01), 4)
round(992 - qnorm(0.01) * 5, 2)

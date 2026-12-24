previa <- c(A = 0.5, B = 0.3, C = 0.2)       # P(servidor)
falla  <- c(A = 0.01, B = 0.03, C = 0.08)    # P(falla | servidor)

# Regla del producto: un camino del árbol por servidor.
conjunta <- previa * falla
conjunta

# Probabilidad total: la suma de los caminos que terminan en falla.
total <- sum(conjunta)
total

# Bayes: la parte de cada camino dentro del total.
posterior <- conjunta / total
round(posterior, 4)
sum(posterior)

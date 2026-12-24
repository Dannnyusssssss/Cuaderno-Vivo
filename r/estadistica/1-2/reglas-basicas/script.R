# Biblioteca: 50 visitantes, 30 piden libro (L), 20 usan computadora (C), 14 ambas.
n <- 50
p_l <- 30 / n
p_c <- 20 / n
p_ambas <- 14 / n
c(L = p_l, C = p_c, ambas = p_ambas)

1 - p_l                          # complemento: no pide libro

p_union <- p_l + p_c - p_ambas   # regla de la suma: la intersección se resta una vez
p_union
1 - p_union                      # ni libro ni computadora

round(p_ambas / p_l, 4)          # condicional: P(C | L)

# ¿Independientes? Se compara P(L y C) con P(L) * P(C).
p_l * p_c
isTRUE(all.equal(p_ambas, p_l * p_c))

a <- 0.90
b <- 0.80
ambos <- 0.75

al_menos_uno <- a + b - ambos
al_menos_uno                       # (a)
1 - al_menos_uno                   # (b)
al_menos_uno - ambos               # (c)
round(ambos / a, 4)                # (d) P(B | A)
a * b                              # (e) no da 0.75: no son independientes
isTRUE(all.equal(ambos, a * b))

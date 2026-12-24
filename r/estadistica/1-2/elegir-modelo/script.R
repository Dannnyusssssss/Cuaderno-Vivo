round(dbinom(2, 12, 0.15), 4)    # (a) binomial: n fijo, ensayos independientes
round(dgeom(2, 0.4), 4)          # (b) geométrica: 2 fracasos y un éxito
round(dhyper(1, 5, 10, 4), 4)    # (c) hipergeométrica: sin devolver
round(ppois(1, 3), 4)            # (d) Poisson: eventos por unidad

premio <- c(100, 20, 0)
f <- c(1, 4, 95) / 100
x <- premio - 3                     # ganancia neta: premio menos boleto
data.frame(x, f)                    # (a)

media <- sum(x * f)
media                               # (b) se pierde, en promedio, por boleto
varianza <- sum(x^2 * f) - media^2
varianza                            # (c)
round(sqrt(varianza), 4)
sum(premio * f)                     # (d) precio justo: el premio esperado

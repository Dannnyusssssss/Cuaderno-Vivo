a <- 0
b <- 12

round(dunif(5, a, b), 4)                   # densidad: 1 / (b - a), una altura
punif(9, a, b) - punif(3, a, b)            # P(3 < X < 9)
round(1 - punif(10, a, b), 4)              # P(X > 10)

c(media = (a + b) / 2, varianza = (b - a)^2 / 12)
round(sqrt((b - a)^2 / 12), 4)
qunif(0.75, a, b)                          # el 75 % espera como mucho esto

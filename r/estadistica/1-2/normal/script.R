mu <- 500
sigma <- 8

# A mano: z = (x - mu) / sigma y tabla de la normal estándar.
z <- (490 - mu) / sigma
z
round(pnorm(z), 4)

# R hace la estandarización: se le da la media y la desviación estándar.
round(pnorm(490, mu, sigma), 4)                          # P(X < 490)
(512 - mu) / sigma
round(pnorm(512, mu, sigma), 4)
round(1 - pnorm(512, mu, sigma), 4)                      # P(X > 512)
c((494 - mu) / sigma, (510 - mu) / sigma)
round(pnorm(c(494, 510), mu, sigma), 4)
round(pnorm(510, mu, sigma) - pnorm(494, mu, sigma), 4)  # P(494 < X < 510)
0.8944 - 0.2266     # con la tabla: se redondeó antes de restar

# Al revés: el peso que deja el 95 % por debajo.
round(qnorm(0.95), 4)
round(qnorm(0.95, mu, sigma), 2)

# A 1, 2 y 3 desviaciones de la media.
round(pnorm(1:3) - pnorm(-(1:3)), 4)

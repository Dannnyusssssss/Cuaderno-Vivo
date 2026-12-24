# d: f(x)    p: P(X <= x)    q: el valor que acumula p    r: simular
round(dbinom(2, 8, 0.35), 4)
round(pbinom(2, 8, 0.35), 4)
qbinom(0.5, 8, 0.35)          # el menor x con P(X <= x) de al menos 0.5

# En una continua, d es una altura; p y q son inversas.
round(dnorm(0), 4)
round(pnorm(1.96), 4)
round(qnorm(0.975), 4)
qnorm(pnorm(1.25))

# Simular con semilla para que el resultado se pueda repetir.
set.seed(2412)
simulados <- rbinom(10000, 8, 0.35)
c(simulada = mean(simulados), teorica = 8 * 0.35)
c(simulada = mean(simulados <= 2), teorica = round(pbinom(2, 8, 0.35), 4))
hist(rnorm(500, 500, 8), xlab = "Gramos", main = "500 fundas simuladas")

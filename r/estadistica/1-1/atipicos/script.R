datos <- read.csv("tiempos-atencion.csv")
m <- datos$minutos

# Cuartiles con la regla de clase, p * (n + 1): type = 6.
q1 <- quantile(m, 0.25, type = 6, names = FALSE)
q3 <- quantile(m, 0.75, type = 6, names = FALSE)
riq <- q3 - q1
c(Q1 = q1, Q3 = q3, RIQ = riq)

# Vallas: lo que cae fuera es atípico.
valla_inferior <- q1 - 1.5 * riq
valla_superior <- q3 + 1.5 * riq
c(valla_inferior, valla_superior)
sort(m[m < valla_inferior | m > valla_superior])

# boxplot() usa sus propias bisagras, pero aquí marca los mismos atípicos.
fivenum(m)[c(2, 4)]
boxplot.stats(m)$out
boxplot(m, horizontal = TRUE, xlab = "Minutos")

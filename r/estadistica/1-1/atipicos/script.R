datos <- read.csv("tiempos-atencion.csv")
m <- datos$minutos

q1 <- quantile(m, 0.25, names = FALSE)
q3 <- quantile(m, 0.75, names = FALSE)
riq <- q3 - q1
c(Q1 = q1, Q3 = q3, RIQ = riq)

# Vallas: lo que cae fuera es atípico.
valla_inferior <- q1 - 1.5 * riq
valla_superior <- q3 + 1.5 * riq
c(valla_inferior, valla_superior)
sort(m[m < valla_inferior | m > valla_superior])

# boxplot() usa sus propias bisagras (fivenum), pero aquí marca los mismos.
boxplot.stats(m)$out
boxplot(m, horizontal = TRUE, xlab = "Minutos")

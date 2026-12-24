datos <- read.csv("tiempos-atencion.csv")

# cut() reparte cada dato en su clase: (0,5] son los mayores que 0 y hasta 5.
clases <- cut(datos$minutos, breaks = seq(0, 40, by = 5))
f <- as.vector(table(clases))

data.frame(
  clase = levels(clases),
  f = f,                                  # frecuencia absoluta
  f_acum = cumsum(f),                     # absoluta acumulada
  fr = f / sum(f),                        # relativa
  fr_acum = cumsum(f) / sum(f)            # relativa acumulada
)

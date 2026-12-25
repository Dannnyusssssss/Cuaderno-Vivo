# Prueba diferencial de check:r (scripts/lib/r.ts): calcula en R lo mismo que el
# motor de Estadística para los casos de casos.csv y las muestras de
# muestras.csv, y escribe un resultado por línea con 17 cifras.

options(warn = 2)
num <- function(v) sprintf("%.17g", v)

casos <- readLines("casos.csv")
for (linea in casos) {
  partes <- strsplit(linea, ",", fixed = TRUE)[[1]]
  f <- partes[1]
  a <- as.numeric(partes[-1])
  cola <- function(i) a[i] == 1
  v <- switch(f,
    dbinom = dbinom(a[1], a[2], a[3]),
    pbinom = pbinom(a[1], a[2], a[3], lower.tail = cola(4)),
    qbinom = qbinom(a[1], a[2], a[3]),
    dhyper = dhyper(a[1], a[2], a[3], a[4]),
    phyper = phyper(a[1], a[2], a[3], a[4], lower.tail = cola(5)),
    dpois = dpois(a[1], a[2]),
    ppois = ppois(a[1], a[2], lower.tail = cola(3)),
    qpois = qpois(a[1], a[2]),
    dgeom = dgeom(a[1], a[2]),
    pgeom = pgeom(a[1], a[2], lower.tail = cola(3)),
    dnbinom = dnbinom(a[1], a[2], a[3]),
    pnbinom = pnbinom(a[1], a[2], a[3], lower.tail = cola(4)),
    punif = punif(a[1], a[2], a[3], lower.tail = cola(4)),
    qunif = qunif(a[1], a[2], a[3]),
    pexp = pexp(a[1], a[2], lower.tail = cola(3)),
    qexp = qexp(a[1], a[2]),
    dnorm = dnorm(a[1], a[2], a[3]),
    pnorm = pnorm(a[1], a[2], a[3], lower.tail = cola(4)),
    qnorm = qnorm(a[1], a[2], a[3]),
    dt = dt(a[1], a[2]),
    pt = pt(a[1], a[2], lower.tail = cola(3)),
    qt = qt(a[1], a[2]),
    dchisq = dchisq(a[1], a[2]),
    pchisq = pchisq(a[1], a[2], lower.tail = cola(3)),
    qchisq = qchisq(a[1], a[2]),
    df = df(a[1], a[2], a[3]),
    pf = pf(a[1], a[2], a[3], lower.tail = cola(4)),
    qf = qf(a[1], a[2], a[3]),
    stop(paste("función desconocida:", f))
  )
  cat(num(v), "\n", sep = "")
}

muestras <- readLines("muestras.csv")
for (linea in muestras) {
  partes <- strsplit(linea, ";", fixed = TRUE)[[1]]
  p <- as.numeric(partes[1])
  x <- as.numeric(strsplit(partes[2], " ", fixed = TRUE)[[1]])
  y <- as.numeric(strsplit(partes[3], " ", fixed = TRUE)[[1]])
  constante <- length(unique(x)) == 1 || length(unique(y)) == 1
  d <- psych::describe(x)
  medidas <- c(
    mean(x), median(x), var(x), sd(x),
    quantile(x, p, type = 6, names = FALSE),
    quantile(x, p, names = FALSE),
    IQR(x),
    if (constante) NA else d$skew,
    if (constante) NA else d$kurtosis,
    mean(x, trim = 0.1), mad(x),
    if (constante) NA else cor(x, y)
  )
  cat(paste(ifelse(is.na(medidas), "NA", num(medidas)), collapse = " "), "\n", sep = "")
}

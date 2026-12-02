# Sedes

Los gimnasios donde entrenan las clientas y cuánto vale 1 kg de cada máquina suya en
**Focus Novum**, el gimnasio donde se calibraron los estándares de fuerza. Diseño:
`docs/superpowers/specs/2026-10-27-sedes-gimnasio-design.md`.

- `sedes.json`: id de la sede → `{ nombre, factores: { [ejercicioId]: factor } }`. Una máquina
  que no está en `factores` vale lo mismo que en Focus (×1). Solo cuentan los ejercicios de peso.
- Se carga a Firestore (`sedes/{id}`) con `node scripts/cargarSedes.mjs` desde `functions/`
  (`--prueba` solo valida). Reemplaza los factores de cada sede: lo que se quite del archivo se
  quita del banco.
- A cada cliente se le asigna la sede en su ficha de la app (`clientes/{id}.sede`); sin sede
  cuenta como Focus Novum.

## Smart Fit Barrancos: calibrada con Said (2026-12-02)

Said (Focus) entrenó un día en Smart Fit Barrancos, el 2026-10-30. Cada factor es la mediana de su
mejor 1RM estimado en Focus en las 4 semanas antes y después de ese día, dividida entre lo que hizo
en Smart Fit. Ese día su peso libre salió igual que siempre (laterales ×0.94, curl inclinado ×0.99),
así que la diferencia en las máquinas es de las máquinas.

| Máquina | Smart Fit (1RM) | Focus, mediana | Factor |
|---|---|---|---|
| `extension-triceps-cuerda` → **toda la estación de poleas** | 35.7 kg | 61.7 kg | 1.728 |
| `press-pecho-maquina` | 92.0 kg | 53.7 kg | 0.584 |
| `press-militar-maquina` | 66.1 kg | 39.3 kg | 0.594 |
| `pec-deck` | 92.5 kg | 34.2 kg | 0.37 (un solo registro en Focus) |
| `remo-sentado-polea` | 56.0 kg | 58.8 kg | 1.05 |
| `jalon-agarre-abierto` | 69.0 kg | 77.7 kg | 1.126 |

Los 15 ejercicios de la estación de poleas (los de `POLEA_DOBLE` en
`docs/estandares-fuerza/proponer.py`: extensiones de tríceps, face pull, curl en polea, cruce y
aperturas en polea, pullover, crunch y giro en polea, etc.) van todos con el factor del tríceps con
cuerda, face pull incluido. Los jalones y el remo sentado en polea no cuentan como esa estación.
Antes de esto la estación iba a ×1.958 y el face pull a ×1.731, tomados de Said Armando.

Como la sede es del cliente y no de cada sesión, la sesión del 2026-10-30 de Said se guardó
convertida a kilos de Focus con estos factores (las series de máquina y polea; el peso libre no
cambia).

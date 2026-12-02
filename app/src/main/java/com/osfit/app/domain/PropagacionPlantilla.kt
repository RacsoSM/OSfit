package com.osfit.app.domain

import com.osfit.app.data.model.Rutina

/**
 * La copia de una plantilla que le llega a una clienta que la sigue cuando el entrenador la
 * edita (`RutinaRepository.propagarASeguidoras`).
 *
 * La casilla "Reiniciar los lunes al Día 1" es de la plantilla **salvo que la clienta la haya
 * elegido ella** en Mi rutina: entonces viaja en su documento como `reinicioSemanalElegido` y
 * gana. Sin ese campo (las que asignó el entrenador) manda la plantilla, como siempre. Ver
 * `docs/superpowers/specs/2026-12-02-mi-rutina-design.md`.
 */
object PropagacionPlantilla {
    const val CAMPO_REINICIO_ELEGIDO = "reinicioSemanalElegido"

    fun copiaPara(plantilla: Rutina, reinicioElegido: Boolean?): Rutina =
        if (reinicioElegido == null) plantilla else plantilla.copy(reinicioSemanal = reinicioElegido)
}

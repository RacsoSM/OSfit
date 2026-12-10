package com.osfit.app.domain

import com.osfit.app.data.model.Sexo

/**
 * La carita del check-in "¿Cómo llegas hoy?" que la clienta toca en la web antes de entrenar
 * (2026-12-10, ver `docs/superpowers/specs/2026-12-10-check-in-como-llegas-design.md`).
 *
 * GEMELO: `EstadoDia` en `web/src/estadoDia.ts`. Las claves son las que guarda la función
 * `guardarEstadoDia` en `estadosDia/{clienteId}_{fecha}`.
 */
enum class EstadoDia(val clave: String) {
    CANSADO("cansado"),
    NORMAL("normal"),
    ENERGIA("energia");

    companion object {
        /** Null con una clave que no se conoce: una versión más nueva de la web no rompe la app. */
        fun deClave(clave: String?): EstadoDia? = entries.firstOrNull { it.clave == clave }
    }
}

object EstadoDiaTextos {
    /** Los mismos textos que la web: "Cansado / Normal / Con energía", en femenino para ellas. */
    fun etiqueta(estado: EstadoDia, sexo: String?): String = when (estado) {
        EstadoDia.CANSADO -> if (sexo == Sexo.MUJER) "Cansada" else "Cansado"
        EstadoDia.NORMAL -> "Normal"
        EstadoDia.ENERGIA -> "Con energía"
    }

    /** "Llegó cansada", para la fila de Tomar asistencia. */
    fun llego(estado: EstadoDia, sexo: String?): String = "Llegó " + etiqueta(estado, sexo).replaceFirstChar { it.lowercase() }

    /**
     * La más reciente de [porFecha] (fecha AAAA-MM-DD → carita), para el detalle de la clienta.
     * Las fechas ISO se ordenan como texto.
     */
    fun ultima(porFecha: Map<String, EstadoDia>): Pair<String, EstadoDia>? =
        porFecha.maxByOrNull { it.key }?.toPair()
}

package com.osfit.app.data.model

data class Ejercicio(
    val nombre: String = "",
    val series: Int = 0,
    val repeticiones: String = "",
    val pesoONota: String = "",
    /** Marca de biserie ("b1"): los dos ejercicios de una biserie la comparten y van seguidos. Vacía = suelto. */
    val biserie: String = ""
)

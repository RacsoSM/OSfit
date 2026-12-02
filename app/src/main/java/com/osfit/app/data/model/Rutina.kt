package com.osfit.app.data.model

data class Rutina(
    val id: String = "",
    val nombre: String = "",
    val dias: List<DiaRutina> = emptyList(),
    /**
     * El ciclo se reinicia cada lunes en vez de rodar sin fin.
     *
     * Existe para las rutinas cuyo primer y último día trabajan la misma parte del cuerpo
     * —día 1 "Pierna (cuádriceps)", día 5 "Pierna completa"—: con el ciclo rodante, una
     * falta los deja en días consecutivos. Con esto activado, el día que toca es la
     * N-ésima asistencia de la semana y **el último día solo se hace si vino la semana
     * completa**. Ver `docs/superpowers/specs/2026-09-21-reinicio-semanal-rutina-design.md`.
     *
     * Nace en `false`: toda rutina anterior a este campo conserva el ciclo rodante.
     */
    val reinicioSemanal: Boolean = false,
    /**
     * "Mostrar en Mi rutina": la clienta la puede elegir en la ventana Mi rutina de su página y
     * se le puede recomendar. Solo tiene sentido en una plantilla (`rutinas/{id}`); en la copia
     * que viaja a `rutinaAsignada` es un dato muerto. Ver
     * `docs/superpowers/specs/2026-12-02-mi-rutina-design.md`.
     */
    val visibleClientes: Boolean = false,
    /** Una línea para la tarjeta de la recomendación. */
    val descripcion: String = "",
    /** Con qué se recomienda en Mi rutina. */
    val etiquetas: EtiquetasRutina = EtiquetasRutina()
)

/**
 * Los datos con que la web decide a quién recomendarle una plantilla (`recomendarRutina.ts`).
 * Los valores son los ids de [OpcionesMiRutina]; vacío = sin elegir.
 */
data class EtiquetasRutina(
    /** grasa | musculo | fuerza | tonificar | salud */
    val objetivos: List<String> = emptyList(),
    /** principiante | intermedio | avanzado */
    val nivel: String = "",
    /** pierna | superior | parejo */
    val zona: String = "",
    /** rodilla | hombro | espalda: no se le recomienda a quien marque esa molestia. */
    val evita: List<String> = emptyList(),
    /** Duración aproximada de una sesión; 0 = sin dato. */
    val minutos: Int = 0
)

/** Las opciones de [EtiquetasRutina]: id que se guarda → texto que se ve. */
object OpcionesMiRutina {
    val OBJETIVOS = listOf(
        "grasa" to "Bajar grasa", "musculo" to "Ganar músculo", "fuerza" to "Fuerza",
        "tonificar" to "Tonificar", "salud" to "Salud general"
    )
    val NIVELES = listOf("principiante" to "Principiante", "intermedio" to "Intermedio", "avanzado" to "Avanzado")
    val ZONAS = listOf("pierna" to "Pierna y glúteo", "superior" to "Superior", "parejo" to "Parejo")
    val MOLESTIAS = listOf("rodilla" to "Rodilla", "hombro" to "Hombro", "espalda" to "Espalda baja")
    val MINUTOS = listOf(45, 60, 90)
}

package com.osfit.app.domain

/**
 * Los entrenamientos que la clienta registró en la web (`clientes/{cid}/sesiones`), para que el
 * entrenador los revise y borre series mal anotadas (entrenador, 2026-12-02: "quiero poder
 * eliminar algunas series de los clientes de cuando se equivocan y ponen pesos exagerados").
 *
 * Puro, sin Firebase, para probarlo. Las series se cambian sobre el mapa crudo del documento,
 * así no se pierde nada de lo que la app no conoce (bajadas de dropset, biseries, cardio).
 */
object EntrenamientosCliente {

    data class Serie(val reps: Int, val peso: Double?)
    data class Ejercicio(val ejercicioId: String, val nombre: String, val series: List<Serie>)
    data class Sesion(val id: String, val fecha: String, val ejercicios: List<Ejercicio>)

    /** Una serie dentro de una sesión: la sesión, el ejercicio y la serie, por posición. */
    data class Lugar(val sesionId: String, val ejercicio: Int, val serie: Int)

    /** Arriba de estas reps la fórmula de Epley deja de servir (igual que la web). */
    private const val REPS_MAX_ESTIMACION = 15

    /** Con más entrenamientos que estos se marcan las series exageradas (igual que la web). */
    const val MIN_ENTRENOS_ALERTA = 3
    const val MARGEN_ALERTA = 1.2

    /** 1RM estimado con Epley, como en la web (`pesoSugerido.ts`). */
    fun unoRm(peso: Double, reps: Int): Double = peso * (1 + minOf(reps, REPS_MAX_ESTIMACION) / 30.0)

    @Suppress("UNCHECKED_CAST")
    fun desdeDocumento(id: String, datos: Map<String, Any?>): Sesion {
        val ejercicios = (datos["ejercicios"] as? List<Map<String, Any?>>).orEmpty().map { e ->
            Ejercicio(
                ejercicioId = e["ejercicioId"] as? String ?: "",
                nombre = e["nombre"] as? String ?: (e["ejercicioId"] as? String ?: ""),
                series = (e["series"] as? List<Map<String, Any?>>).orEmpty().map { s ->
                    Serie(reps = (s["reps"] as? Number)?.toInt() ?: 0, peso = (s["peso"] as? Number)?.toDouble())
                }
            )
        }
        return Sesion(id = id, fecha = datos["fecha"] as? String ?: "", ejercicios = ejercicios)
    }

    /**
     * Las series que pasan en más de 20 % el mejor 1RM que hizo en ese ejercicio en sus otros
     * entrenamientos (la misma regla de la alerta de la web), para encontrar rápido las que se
     * anotaron mal. Con pocos entrenamientos no se marca nada.
     */
    fun exageradas(sesiones: List<Sesion>): Set<Lugar> {
        if (sesiones.size <= MIN_ENTRENOS_ALERTA) return emptySet()
        val res = mutableSetOf<Lugar>()
        for (s in sesiones) {
            s.ejercicios.forEachIndexed { iE, e ->
                val mejorDeOtras = sesiones.filter { it.id != s.id }
                    .flatMap { o -> o.ejercicios.filter { it.ejercicioId == e.ejercicioId }.flatMap { it.series } }
                    .filter { (it.peso ?: 0.0) > 0 && it.reps in 1..REPS_MAX_ESTIMACION }
                    .maxOfOrNull { unoRm(it.peso!!, it.reps) } ?: return@forEachIndexed
                e.series.forEachIndexed { iS, serie ->
                    val peso = serie.peso ?: 0.0
                    if (peso > 0 && serie.reps >= 1 && unoRm(peso, serie.reps) > mejorDeOtras * MARGEN_ALERTA) res += Lugar(s.id, iE, iS)
                }
            }
        }
        return res
    }

    /**
     * Los ejercicios del documento sin esa serie. Si el ejercicio se queda sin series, sale
     * también. Lo demás de cada ejercicio y serie se conserva tal cual.
     */
    @Suppress("UNCHECKED_CAST")
    fun sinSerie(ejercicios: List<Map<String, Any?>>, iEjercicio: Int, iSerie: Int): List<Map<String, Any?>> {
        if (iEjercicio !in ejercicios.indices) return ejercicios
        val e = ejercicios[iEjercicio]
        val series = (e["series"] as? List<Any?>).orEmpty()
        if (iSerie !in series.indices) return ejercicios
        val quedan = series.filterIndexed { k, _ -> k != iSerie }
        return if (quedan.isEmpty()) ejercicios.filterIndexed { k, _ -> k != iEjercicio }
        else ejercicios.mapIndexed { k, x -> if (k == iEjercicio) x + ("series" to quedan) else x }
    }

    /** "60 kg × 8"; sin peso, "× 8". */
    fun texto(serie: Serie): String {
        val p = serie.peso
        if (p == null || p <= 0) return "× ${serie.reps}"
        val kg = if (p % 1.0 == 0.0) p.toInt().toString() else "%.1f".format(p).trimEnd('0').trimEnd('.', ',')
        return "$kg kg × ${serie.reps}"
    }
}

package com.osfit.app.domain

import com.osfit.app.domain.EntrenamientosCliente.Ejercicio
import com.osfit.app.domain.EntrenamientosCliente.Lugar
import com.osfit.app.domain.EntrenamientosCliente.Serie
import com.osfit.app.domain.EntrenamientosCliente.Sesion
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class EntrenamientosClienteTest {

    private fun sesion(id: String, vararg series: Serie, ejercicio: String = "triceps") =
        Sesion(id, "2026-11-$id", listOf(Ejercicio(ejercicio, "Tríceps", series.toList())))

    @Test
    fun `marca las series que pasan en mas de 20 por ciento su maximo`() {
        val sesiones = listOf(
            sesion("10", Serie(6, 59.0)), sesion("11", Serie(6, 58.0)), sesion("12", Serie(6, 57.0)),
            sesion("13", Serie(6, 590.0), Serie(6, 59.0)),
        )
        assertEquals(setOf(Lugar("13", 0, 0)), EntrenamientosCliente.exageradas(sesiones))
    }

    @Test
    fun `con 3 entrenamientos o menos no marca nada`() {
        val sesiones = listOf(sesion("10", Serie(6, 59.0)), sesion("11", Serie(6, 58.0)), sesion("13", Serie(6, 590.0)))
        assertTrue(EntrenamientosCliente.exageradas(sesiones).isEmpty())
    }

    @Test
    fun `quitar una serie conserva lo demas y saca el ejercicio si se queda vacio`() {
        val ejercicios = listOf(
            mapOf("ejercicioId" to "a", "biserie" to "b1", "series" to listOf(mapOf("reps" to 8, "peso" to 20, "caidas" to listOf(mapOf("reps" to 4))), mapOf("reps" to 6, "peso" to 25))),
            mapOf("ejercicioId" to "b", "series" to listOf(mapOf("reps" to 10, "peso" to 5))),
        )
        val sinSegunda = EntrenamientosCliente.sinSerie(ejercicios, 0, 1)
        assertEquals(1, (sinSegunda[0]["series"] as List<*>).size)
        assertEquals("b1", sinSegunda[0]["biserie"])
        assertEquals(listOf(mapOf("reps" to 4)), (sinSegunda[0]["series"] as List<Map<*, *>>)[0]["caidas"])
        val sinB = EntrenamientosCliente.sinSerie(ejercicios, 1, 0)
        assertEquals(listOf("a"), sinB.map { it["ejercicioId"] })
        // Fuera de rango, no cambia nada.
        assertEquals(ejercicios, EntrenamientosCliente.sinSerie(ejercicios, 5, 0))
    }

    @Test
    fun `texto de la serie`() {
        assertEquals("60 kg × 8", EntrenamientosCliente.texto(Serie(8, 60.0)))
        assertEquals("12.5 kg × 6", EntrenamientosCliente.texto(Serie(6, 12.5)).replace(',', '.'))
        assertEquals("× 10", EntrenamientosCliente.texto(Serie(10, null)))
    }
}

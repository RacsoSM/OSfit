package com.osfit.app.domain

import com.osfit.app.data.model.EjercicioBanco
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SelectorBancoTest {

    private val banco = listOf(
        EjercicioBanco(id = "hip", nombre = "Hip thrust", grupo = "gluteo", alias = listOf("Empuje de cadera")),
        EjercicioBanco(id = "abd", nombre = "Abducción en máquina", grupo = "gluteo"),
        EjercicioBanco(id = "bul", nombre = "Sentadilla búlgara", grupo = "cuadriceps"),
        EjercicioBanco(id = "pb", nombre = "Press de banca", grupo = "pecho"),
        EjercicioBanco(id = "raro", nombre = "Ejercicio sin grupo", grupo = "")
    )

    @Test
    fun `lo nombrado directo va antes que lo que sale de una palabra general`() {
        assertEquals(
            listOf("gluteo", "cuadriceps", "femoral", "pantorrilla"),
            SelectorBanco.gruposDelDia("Pierna (Glúteo)")
        )
    }

    @Test
    fun `un nombre sin grupos no da ninguno`() {
        assertEquals(emptyList<String>(), SelectorBanco.gruposDelDia("Día 1"))
    }

    @Test
    fun `los grupos del dia salen primero y marcados`() {
        val s = SelectorBanco.secciones("Glúteo", banco, null)
        assertEquals("Glúteo", s.first().titulo)
        assertTrue(s.first().delDia)
        assertFalse(s[1].delDia)
    }

    @Test
    fun `lo que no esta en ningun grupo sale en Otros al final`() {
        val s = SelectorBanco.secciones("Día 1", banco, null)
        assertEquals("Otros", s.last().titulo)
        assertEquals(listOf("raro"), s.last().ejercicios.map { it.id })
    }

    @Test
    fun `las secciones vacias no salen`() {
        val s = SelectorBanco.secciones("Día 1", banco, null)
        assertTrue(s.none { it.ejercicios.isEmpty() })
        assertTrue(s.none { it.grupo == "espalda" })
    }

    @Test
    fun `la configuracion del entrenador manda sobre el grupo del banco`() {
        val s = SelectorBanco.secciones("Glúteo", banco, mapOf("gluteo" to listOf("abd")))
        assertEquals(listOf("abd"), s.first().ejercicios.map { it.id })
        // Hip thrust ya no quedó en ningún grupo, así que se puede elegir desde "Otros".
        assertTrue(s.last().ejercicios.any { it.id == "hip" })
    }

    @Test
    fun `el buscador ignora acentos y mayusculas y busca en los alias`() {
        assertEquals(
            listOf("bul"),
            SelectorBanco.secciones("", banco, null, "BULGARA").flatMap { it.ejercicios }.map { it.id }
        )
        assertEquals(
            listOf("hip"),
            SelectorBanco.secciones("", banco, null, "empuje de").flatMap { it.ejercicios }.map { it.id }
        )
    }

    @Test
    fun `delBanco liga por nombre o alias y no inventa`() {
        assertEquals("hip", SelectorBanco.delBanco("hip  THRUST", banco)?.id)
        assertEquals("hip", SelectorBanco.delBanco("Empuje de cadera", banco)?.id)
        assertNull(SelectorBanco.delBanco("Algo escrito a mano", banco))
        assertNull(SelectorBanco.delBanco("", banco))
    }
}

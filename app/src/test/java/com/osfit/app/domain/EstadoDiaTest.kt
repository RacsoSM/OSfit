package com.osfit.app.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class EstadoDiaTest {
    @Test
    fun `lee las tres claves de la web y descarta las desconocidas`() {
        assertEquals(EstadoDia.CANSADO, EstadoDia.deClave("cansado"))
        assertEquals(EstadoDia.NORMAL, EstadoDia.deClave("normal"))
        assertEquals(EstadoDia.ENERGIA, EstadoDia.deClave("energia"))
        assertNull(EstadoDia.deClave("feliz"))
        assertNull(EstadoDia.deClave(null))
    }

    @Test
    fun `cansada para ellas y cansado para los demas`() {
        assertEquals("Cansada", EstadoDiaTextos.etiqueta(EstadoDia.CANSADO, "M"))
        assertEquals("Cansado", EstadoDiaTextos.etiqueta(EstadoDia.CANSADO, "H"))
        assertEquals("Cansado", EstadoDiaTextos.etiqueta(EstadoDia.CANSADO, null))
        assertEquals("Llegó con energía", EstadoDiaTextos.llego(EstadoDia.ENERGIA, "M"))
        assertEquals("Llegó cansada", EstadoDiaTextos.llego(EstadoDia.CANSADO, "M"))
    }

    @Test
    fun `la ultima es la de fecha mas reciente`() {
        val porFecha = mapOf("2026-12-08" to EstadoDia.CANSADO, "2026-12-10" to EstadoDia.NORMAL, "2026-11-30" to EstadoDia.ENERGIA)
        assertEquals("2026-12-10" to EstadoDia.NORMAL, EstadoDiaTextos.ultima(porFecha))
        assertNull(EstadoDiaTextos.ultima(emptyMap()))
    }
}

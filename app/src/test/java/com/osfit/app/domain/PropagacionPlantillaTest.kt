package com.osfit.app.domain

import com.osfit.app.data.model.Rutina
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PropagacionPlantillaTest {

    private val plantilla = Rutina(id = "p", nombre = "Glúteo 4 días", reinicioSemanal = true)

    @Test
    fun `sin eleccion propia manda la plantilla`() {
        assertEquals(plantilla, PropagacionPlantilla.copiaPara(plantilla, null))
    }

    @Test
    fun `la eleccion de la clienta gana sobre la plantilla`() {
        assertFalse(PropagacionPlantilla.copiaPara(plantilla, false).reinicioSemanal)
        assertTrue(PropagacionPlantilla.copiaPara(plantilla.copy(reinicioSemanal = false), true).reinicioSemanal)
    }

    @Test
    fun `solo cambia la casilla`() {
        val copia = PropagacionPlantilla.copiaPara(plantilla, false)
        assertEquals(plantilla.copy(reinicioSemanal = false), copia)
    }
}

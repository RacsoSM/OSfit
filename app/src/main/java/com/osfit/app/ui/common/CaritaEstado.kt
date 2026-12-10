package com.osfit.app.ui.common

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.osfit.app.domain.EstadoDia

/**
 * La carita de "¿Cómo llegas hoy?", dibujada igual que en la web (`carita()` en
 * `web/src/ui/hojaEstado.ts`, viewBox de 60): círculo de color, dos ojos y la boca hacia abajo,
 * recta o hacia arriba. Los colores son los de la paleta de la web (`--rojo`, `--ambar`, `--verde`).
 */
private val ROJO = Color(0xFFC4453D)
private val AMBAR = Color(0xFFC99A2E)
private val VERDE = Color(0xFF2E9E4F)
private val TINTA = Color(0xFF121212)

fun colorEstado(estado: EstadoDia): Color = when (estado) {
    EstadoDia.CANSADO -> ROJO
    EstadoDia.NORMAL -> AMBAR
    EstadoDia.ENERGIA -> VERDE
}

@Composable
fun CaritaEstado(estado: EstadoDia, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier.semantics { contentDescription = "Llegó: ${estado.clave}" }) {
        val u = size.minDimension / 60f
        fun p(x: Float, y: Float) = Offset(x * u, y * u)
        drawCircle(colorEstado(estado), radius = 27f * u, center = p(30f, 30f))
        drawCircle(TINTA, radius = 3.6f * u, center = p(21f, 25f))
        drawCircle(TINTA, radius = 3.6f * u, center = p(39f, 25f))
        val boca = Path().apply {
            when (estado) {
                EstadoDia.CANSADO -> { moveTo(19f * u, 43f * u); quadraticTo(30f * u, 33f * u, 41f * u, 43f * u) }
                EstadoDia.NORMAL -> { moveTo(20f * u, 40f * u); lineTo(40f * u, 40f * u) }
                EstadoDia.ENERGIA -> { moveTo(18f * u, 36f * u); quadraticTo(30f * u, 48f * u, 42f * u, 36f * u) }
            }
        }
        drawPath(boca, TINTA, style = Stroke(width = 4f * u, cap = StrokeCap.Round))
    }
}

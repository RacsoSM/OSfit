package com.osfit.app.ui.rutinas

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.osfit.app.data.model.EjercicioBanco
import com.osfit.app.data.model.Ejercicio
import com.osfit.app.ui.common.GifEjercicio

/**
 * Un ejercicio en el editor de rutinas: su GIF y su nombre del banco (ya no se escribe), con
 * series, reps y peso o nota editables. Lo demás va en el menú ⋮. Un ejercicio viejo escrito a
 * mano que no está en el banco sale sin GIF y con un aviso; se arregla con "Cambiar ejercicio".
 */
@Composable
fun EjercicioBancoRow(
    ejercicio: Ejercicio,
    delBanco: EjercicioBanco?,
    /** False solo si ya cargó el banco y el nombre no está: entonces se avisa. */
    enBanco: Boolean,
    onChange: (Ejercicio) -> Unit,
    onCambiar: () -> Unit,
    onEliminar: () -> Unit,
    onSubir: (() -> Unit)?,
    onBajar: (() -> Unit)?
) {
    var menu by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxWidth()) {
        HorizontalDivider()
        Row(
            Modifier.fillMaxWidth().padding(vertical = 8.dp),
            verticalAlignment = Alignment.Top,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            GifEjercicio(delBanco?.gifRuta, 44.dp, Modifier.padding(top = 4.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    ejercicio.nombre.ifBlank { "Sin ejercicio" },
                    style = MaterialTheme.typography.bodyLarge,
                    fontWeight = FontWeight.SemiBold
                )
                if (!enBanco && ejercicio.nombre.isNotBlank()) {
                    Text(
                        "No está en el banco: sin GIF. Usa «Cambiar ejercicio».",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error
                    )
                }
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedTextField(
                        value = if (ejercicio.series == 0) "" else ejercicio.series.toString(),
                        onValueChange = { onChange(ejercicio.copy(series = it.toIntOrNull() ?: 0)) },
                        label = { Text("Series") },
                        singleLine = true,
                        modifier = Modifier.width(78.dp)
                    )
                    OutlinedTextField(
                        value = ejercicio.repeticiones,
                        onValueChange = { onChange(ejercicio.copy(repeticiones = it)) },
                        label = { Text("Reps") },
                        singleLine = true,
                        modifier = Modifier.width(92.dp)
                    )
                }
                OutlinedTextField(
                    value = ejercicio.pesoONota,
                    onValueChange = { onChange(ejercicio.copy(pesoONota = it)) },
                    label = { Text("Peso o nota (la clienta lo ve)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            Box {
                IconButton(onClick = { menu = true }) {
                    Icon(Icons.Filled.MoreVert, contentDescription = "Opciones de ${ejercicio.nombre}")
                }
                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                    DropdownMenuItem(text = { Text("Cambiar ejercicio") }, onClick = { menu = false; onCambiar() })
                    if (onSubir != null) {
                        DropdownMenuItem(text = { Text("Subir") }, onClick = { menu = false; onSubir() })
                    }
                    if (onBajar != null) {
                        DropdownMenuItem(text = { Text("Bajar") }, onClick = { menu = false; onBajar() })
                    }
                    DropdownMenuItem(text = { Text("Quitar") }, onClick = { menu = false; onEliminar() })
                }
            }
        }
    }
}

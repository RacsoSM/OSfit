package com.osfit.app.ui.rutinas

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.osfit.app.data.model.EtiquetasRutina
import com.osfit.app.data.model.OpcionesMiRutina
import com.osfit.app.data.model.Rutina

/** El resumen de una línea que sale en el editor: "Sí · Intermedio · Pierna y glúteo · 60 min". */
fun resumenMiRutina(rutina: Rutina): String {
    if (!rutina.visibleClientes) return "No se muestra a las clientas"
    val e = rutina.etiquetas
    val partes = listOfNotNull(
        "Sí",
        OpcionesMiRutina.NIVELES.firstOrNull { it.first == e.nivel }?.second,
        OpcionesMiRutina.ZONAS.firstOrNull { it.first == e.zona }?.second,
        e.minutos.takeIf { it > 0 }?.let { "$it min" }
    )
    return partes.joinToString(" · ")
}

/** La fila del editor que abre [MostrarEnMiRutinaDialog]. */
@Composable
fun FilaMostrarEnMiRutina(rutina: Rutina, onAbrir: () -> Unit) {
    Card(modifier = Modifier.fillMaxWidth().clickable(onClick = onAbrir)) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(
                if (rutina.visibleClientes) Icons.Filled.Visibility else Icons.Filled.VisibilityOff,
                contentDescription = null
            )
            Column(Modifier.weight(1f)) {
                Text("Mostrar en Mi rutina", style = MaterialTheme.typography.bodyLarge)
                Text(
                    resumenMiRutina(rutina),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null)
        }
    }
}

/**
 * Si la plantilla sale en la ventana Mi rutina de la web y con qué datos se recomienda. Lo que
 * se cambia aquí se guarda con el "Guardar rutina" del editor, junto con todo lo demás.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MostrarEnMiRutinaDialog(
    rutina: Rutina,
    onVisible: (Boolean) -> Unit,
    onDescripcion: (String) -> Unit,
    onEtiquetas: (EtiquetasRutina) -> Unit,
    onCerrar: () -> Unit
) {
    val e = rutina.etiquetas
    Dialog(onDismissRequest = onCerrar, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(Modifier.fillMaxSize()) {
                Row(
                    Modifier.fillMaxWidth().padding(start = 4.dp, top = 8.dp, end = 16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(onClick = onCerrar) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Volver al editor")
                    }
                    Text("Mostrar en Mi rutina", style = MaterialTheme.typography.titleLarge)
                }
                Column(
                    Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(18.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Mostrar en Mi rutina", style = MaterialTheme.typography.bodyLarge)
                            Text(
                                "Las clientas la pueden elegir en su página y se les puede recomendar.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(checked = rutina.visibleClientes, onCheckedChange = onVisible)
                    }

                    OutlinedTextField(
                        value = rutina.descripcion,
                        onValueChange = { onDescripcion(it.take(120)) },
                        label = { Text("Descripción corta") },
                        placeholder = { Text("Enfocada en pierna y glúteo, con un día de tren superior.") },
                        modifier = Modifier.fillMaxWidth()
                    )

                    Grupo("Objetivos (puedes marcar varios)") {
                        OpcionesMiRutina.OBJETIVOS.forEach { (id, texto) ->
                            FilterChip(
                                selected = id in e.objetivos,
                                onClick = { onEtiquetas(e.copy(objetivos = alternar(e.objetivos, id))) },
                                label = { Text(texto) }
                            )
                        }
                    }
                    Grupo("Nivel") {
                        OpcionesMiRutina.NIVELES.forEach { (id, texto) ->
                            FilterChip(
                                selected = e.nivel == id,
                                onClick = { onEtiquetas(e.copy(nivel = if (e.nivel == id) "" else id)) },
                                label = { Text(texto) }
                            )
                        }
                    }
                    Grupo("Zona") {
                        OpcionesMiRutina.ZONAS.forEach { (id, texto) ->
                            FilterChip(
                                selected = e.zona == id,
                                onClick = { onEtiquetas(e.copy(zona = if (e.zona == id) "" else id)) },
                                label = { Text(texto) }
                            )
                        }
                    }
                    Grupo("No recomendar si tiene molestia en") {
                        OpcionesMiRutina.MOLESTIAS.forEach { (id, texto) ->
                            FilterChip(
                                selected = id in e.evita,
                                onClick = { onEtiquetas(e.copy(evita = alternar(e.evita, id))) },
                                label = { Text(texto) }
                            )
                        }
                    }
                    Grupo("Duración aproximada") {
                        OpcionesMiRutina.MINUTOS.forEach { m ->
                            FilterChip(
                                selected = e.minutos == m,
                                onClick = { onEtiquetas(e.copy(minutos = if (e.minutos == m) 0 else m)) },
                                label = { Text("$m min") }
                            )
                        }
                    }
                    Text(
                        "Se guarda con «Guardar rutina».",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

private fun alternar(lista: List<String>, id: String): List<String> =
    if (id in lista) lista - id else lista + id

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Grupo(titulo: String, contenido: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(titulo, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) { contenido() }
    }
}

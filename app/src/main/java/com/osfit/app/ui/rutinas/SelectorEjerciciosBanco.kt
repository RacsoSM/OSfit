package com.osfit.app.ui.rutinas

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.osfit.app.data.model.EjercicioBanco
import com.osfit.app.domain.NombresBanco
import com.osfit.app.domain.SelectorBanco
import com.osfit.app.ui.common.GifEjercicio

/**
 * El selector de ejercicios del editor de rutinas (diseño "Selector A — Lista por grupo"): el
 * banco acomodado por grupo muscular, con los grupos del día primero, y un buscador arriba.
 *
 * [unoSolo] es "Cambiar ejercicio": tocar uno lo elige y cierra. Si no, se marcan varios y se
 * agregan con el botón de abajo. Los que ya están en el día salen marcados y no se pueden volver
 * a agregar desde aquí.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun SelectorEjerciciosBanco(
    nombreDia: String,
    estado: BancoEditor,
    yaEnElDia: List<String>,
    unoSolo: Boolean,
    onElegir: (List<String>) -> Unit,
    onCerrar: () -> Unit
) {
    var busqueda by remember { mutableStateOf("") }
    // Los ids en el orden en que se marcaron: así se agregan.
    val marcados = remember { mutableStateListOf<String>() }
    val claves = remember(yaEnElDia) { yaEnElDia.map { NombresBanco.clave(it) }.toSet() }
    val secciones = remember(nombreDia, estado, busqueda) {
        SelectorBanco.secciones(nombreDia, estado.banco, estado.config, busqueda)
    }
    fun estaEnElDia(e: EjercicioBanco) =
        NombresBanco.clave(e.nombre) in claves || e.alias.any { NombresBanco.clave(it) in claves }

    Dialog(onDismissRequest = onCerrar, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(Modifier.fillMaxSize()) {
                Row(
                    Modifier.fillMaxWidth().padding(start = 4.dp, end = 16.dp, top = 8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(onClick = onCerrar) { Icon(Icons.Filled.Close, contentDescription = "Cerrar") }
                    Column(Modifier.weight(1f)) {
                        Text(
                            if (unoSolo) "Cambiar ejercicio" else "Agregar ejercicios",
                            style = MaterialTheme.typography.titleLarge
                        )
                        if (nombreDia.isNotBlank()) {
                            Text(
                                nombreDia,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
                OutlinedTextField(
                    value = busqueda,
                    onValueChange = { busqueda = it },
                    placeholder = { Text("Buscar en el banco") },
                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp)
                )

                Box(Modifier.weight(1f).fillMaxWidth()) {
                    when {
                        estado.cargando -> CircularProgressIndicator(Modifier.align(Alignment.Center))
                        estado.error -> Text(
                            "No se pudo cargar el banco de ejercicios.",
                            modifier = Modifier.align(Alignment.Center).padding(24.dp)
                        )
                        secciones.isEmpty() -> Text(
                            "Ningún ejercicio coincide con «${busqueda.trim()}».",
                            modifier = Modifier.align(Alignment.Center).padding(24.dp)
                        )
                        else -> LazyColumn(Modifier.fillMaxSize()) {
                            secciones.forEach { seccion ->
                                stickyHeader(key = "h-${seccion.titulo}") {
                                    Row(
                                        Modifier.fillMaxWidth()
                                            .background(MaterialTheme.colorScheme.background)
                                            .padding(start = 16.dp, end = 16.dp, top = 14.dp, bottom = 6.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text(
                                            seccion.titulo.uppercase(),
                                            style = MaterialTheme.typography.labelLarge,
                                            fontWeight = FontWeight.Bold,
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                        if (seccion.delDia) {
                                            Text(
                                                "Del día",
                                                style = MaterialTheme.typography.labelSmall,
                                                modifier = Modifier
                                                    .background(
                                                        MaterialTheme.colorScheme.secondaryContainer,
                                                        MaterialTheme.shapes.extraLarge
                                                    )
                                                    .padding(horizontal = 8.dp, vertical = 3.dp)
                                            )
                                        }
                                    }
                                }
                                // Un ejercicio puede estar en dos grupos; la llave lleva la sección.
                                items(seccion.ejercicios, key = { "${seccion.titulo}-${it.id}" }) { e ->
                                    val enElDia = estaEnElDia(e)
                                    val marcado = enElDia || e.id in marcados
                                    val alTocar = {
                                        when {
                                            unoSolo -> onElegir(listOf(e.nombre))
                                            enElDia -> Unit
                                            e.id in marcados -> marcados.remove(e.id)
                                            else -> marcados.add(e.id)
                                        }
                                    }
                                    Row(
                                        Modifier.fillMaxWidth().heightIn(min = 56.dp)
                                            .clickable(enabled = unoSolo || !enElDia) { alTocar() }
                                            .padding(horizontal = 16.dp, vertical = 4.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        if (!unoSolo) {
                                            Checkbox(
                                                checked = marcado,
                                                onCheckedChange = { alTocar() },
                                                enabled = !enElDia
                                            )
                                        }
                                        GifEjercicio(e.gifRuta, 44.dp)
                                        Text(e.nombre, modifier = Modifier.weight(1f))
                                        if (enElDia) {
                                            Text(
                                                "En el día",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (!unoSolo) {
                    Surface(tonalElevation = 3.dp) {
                        Row(
                            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                when (marcados.size) {
                                    0 -> "Marca los que quieras agregar"
                                    1 -> "1 seleccionado"
                                    else -> "${marcados.size} seleccionados"
                                },
                                modifier = Modifier.weight(1f)
                            )
                            Button(
                                onClick = {
                                    val porId = estado.banco.associateBy { it.id }
                                    onElegir(marcados.mapNotNull { porId[it]?.nombre })
                                },
                                enabled = marcados.isNotEmpty()
                            ) { Text(if (marcados.isEmpty()) "Agregar" else "Agregar ${marcados.size}") }
                        }
                    }
                }
            }
        }
    }
}

package com.osfit.app.ui.clientes

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.osfit.app.data.repository.SesionRepository
import com.osfit.app.domain.EntrenamientosCliente
import com.osfit.app.domain.EntrenamientosCliente.Lugar
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class EntrenamientosClienteViewModel(
    private val clienteId: String,
    private val repositorio: SesionRepository = SesionRepository()
) : ViewModel() {
    val error = MutableStateFlow<String?>(null)
    val sesiones: StateFlow<List<EntrenamientosCliente.Sesion>?> = repositorio.observar(clienteId)
        .catch { error.value = "No se pudieron cargar sus entrenamientos." }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    fun quitarSerie(lugar: Lugar) {
        viewModelScope.launch {
            try {
                repositorio.quitarSerie(clienteId, lugar.sesionId, lugar.ejercicio, lugar.serie)
            } catch (e: Exception) {
                error.value = "No se pudo borrar la serie. Intenta de nuevo."
            }
        }
    }
}

/**
 * Los entrenamientos que la clienta registró en la web, serie por serie, para borrar las que
 * anotó mal (entrenador, 2026-12-02). Las que pasan en más de 20 % su máximo van marcadas.
 */
@Composable
fun EntrenamientosClienteScreen(clienteId: String) {
    val viewModel: EntrenamientosClienteViewModel = viewModel(
        factory = viewModelFactory { initializer { EntrenamientosClienteViewModel(clienteId) } }
    )
    val sesiones by viewModel.sesiones.collectAsState()
    val error by viewModel.error.collectAsState()
    val exageradas = remember(sesiones) { EntrenamientosCliente.exageradas(sesiones.orEmpty()) }
    var porBorrar by remember { mutableStateOf<Pair<Lugar, String>?>(null) }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { Text("Entrenamientos", style = MaterialTheme.typography.headlineSmall) }
        item {
            Text(
                "Toca la ✕ de una serie para borrarla. Las marcadas con ⚠️ pasan en más de 20 % su máximo.",
                style = MaterialTheme.typography.bodySmall
            )
        }
        error?.let { item { Text(it, color = MaterialTheme.colorScheme.error) } }
        when {
            sesiones == null -> item { Text("Cargando…") }
            sesiones!!.isEmpty() -> item { Text("Todavía no registra entrenamientos en la web.") }
            else -> items(sesiones!!, key = { it.id }) { sesion ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(sesion.fecha, style = MaterialTheme.typography.titleMedium)
                        sesion.ejercicios.forEachIndexed { iE, e ->
                            Text(e.nombre, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium)
                            e.series.forEachIndexed { iS, serie ->
                                val lugar = Lugar(sesion.id, iE, iS)
                                val marcada = lugar in exageradas
                                Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                                    Text(
                                        "${iS + 1}. ${EntrenamientosCliente.texto(serie)}${if (marcada) "  ⚠️" else ""}",
                                        modifier = Modifier.weight(1f).padding(start = 8.dp),
                                        color = if (marcada) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface
                                    )
                                    IconButton(onClick = { porBorrar = lugar to "${e.nombre}: ${EntrenamientosCliente.texto(serie)} (${sesion.fecha})" }) {
                                        Icon(Icons.Filled.Close, contentDescription = "Borrar serie ${iS + 1} de ${e.nombre}")
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    porBorrar?.let { (lugar, descripcion) ->
        AlertDialog(
            onDismissRequest = { porBorrar = null },
            title = { Text("¿Borrar esta serie?") },
            text = { Text("$descripcion\n\nSe quita de su historial y ya no cuenta para su fuerza ni su peso sugerido.") },
            confirmButton = {
                TextButton(onClick = { viewModel.quitarSerie(lugar); porBorrar = null }) { Text("Borrar") }
            },
            dismissButton = { TextButton(onClick = { porBorrar = null }) { Text("Cancelar") } }
        )
    }
}

package com.osfit.app.ui.clientes

import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material3.OutlinedTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FitnessCenter
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Store
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.Payments
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.VideoLibrary
import androidx.compose.material3.Card
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.TextButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.osfit.app.data.AppContainer
import com.osfit.app.data.model.AvisoAutomatico
import com.osfit.app.data.model.Cliente
import com.osfit.app.data.repository.ClienteRepository
import com.osfit.app.data.repository.DispositivoRepository
import com.osfit.app.data.repository.Sede
import com.osfit.app.data.repository.SedeRepository
import com.osfit.app.ui.common.AccionCard
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class WebClienteViewModel(
    private val clienteId: String,
    private val clienteRepository: ClienteRepository = AppContainer.clienteRepository,
    dispositivoRepository: DispositivoRepository = AppContainer.dispositivoRepository,
    sedeRepository: SedeRepository = AppContainer.sedeRepository
) : ViewModel() {

    private val _cliente = MutableStateFlow<Cliente?>(null)
    val cliente: StateFlow<Cliente?> = _cliente

    /** En cuántos teléfonos activó las notificaciones; un error de red cuenta como cero. */
    val dispositivos: StateFlow<Int> = dispositivoRepository.contarDispositivos(clienteId)
        .catch { emit(0) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), 0)

    /** Los gimnasios para escoger; vacía sin red, y entonces el selector solo enseña la actual. */
    val sedes: StateFlow<List<Sede>> = sedeRepository.observarSedes()
        .catch { emit(emptyList()) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    init {
        viewModelScope.launch {
            // Un error de red deja el interruptor apagado y deshabilitado (cliente null); el
            // resto de la pantalla, que solo navega, se sigue pudiendo usar.
            clienteRepository.observarCliente(clienteId)
                .catch { }
                .collect { _cliente.value = it }
        }
    }

    fun cambiarRecordatorioPago(activo: Boolean) {
        // Optimista, como la paleta: el interruptor se mueve al tocar y el listener confirma.
        _cliente.value = _cliente.value?.copy(recordatorioPago = activo)
        viewModelScope.launch {
            runCatching { clienteRepository.actualizarRecordatorioPago(clienteId, activo) }
        }
    }

    fun cambiarFacturacionWeb(activo: Boolean) {
        _cliente.value = _cliente.value?.copy(facturacionWeb = activo)
        viewModelScope.launch {
            runCatching { clienteRepository.actualizarFacturacionWeb(clienteId, activo) }
        }
    }

    /** Null la borra: la web usa entonces el monto de su último pago. */
    fun cambiarMensualidad(mensualidad: Double?) {
        _cliente.value = _cliente.value?.copy(mensualidad = mensualidad)
        viewModelScope.launch {
            runCatching { clienteRepository.actualizarMensualidad(clienteId, mensualidad) }
        }
    }

    fun cambiarAvisoAutomatico(aviso: AvisoAutomatico, activo: Boolean) {
        _cliente.value = _cliente.value?.let {
            it.copy(avisosAutomaticos = it.avisosAutomaticos + (aviso.llave to activo))
        }
        viewModelScope.launch {
            runCatching { clienteRepository.actualizarAvisoAutomatico(clienteId, aviso, activo) }
        }
    }

    fun cambiarEntrenaADistancia(aDistancia: Boolean) {
        _cliente.value = _cliente.value?.copy(entrenaADistancia = aDistancia)
        viewModelScope.launch {
            runCatching { clienteRepository.actualizarEntrenaADistancia(clienteId, aDistancia) }
        }
    }

    /** Null la regresa a Focus Novum, la sede base. */
    fun cambiarSede(sede: String?) {
        _cliente.value = _cliente.value?.copy(sede = sede)
        viewModelScope.launch {
            runCatching { clienteRepository.actualizarSede(clienteId, sede) }
        }
    }

    /** El interruptor dice "Acceso": prendido es `sinAccesoAmigos = false`. */
    fun cambiarAccesoAmigos(acceso: Boolean) {
        _cliente.value = _cliente.value?.copy(sinAccesoAmigos = !acceso)
        viewModelScope.launch {
            runCatching { clienteRepository.actualizarSinAccesoAmigos(clienteId, !acceso) }
        }
    }

    /** El interruptor dice "Avisar": prendido es `sinAvisoPago = false`. */
    fun cambiarAvisoPago(avisar: Boolean) {
        _cliente.value = _cliente.value?.copy(sinAvisoPago = !avisar)
        viewModelScope.launch {
            runCatching { clienteRepository.actualizarSinAvisoPago(clienteId, !avisar) }
        }
    }

    fun cambiarNotificacionesWeb(habilitada: Boolean) {
        _cliente.value = _cliente.value?.copy(notificacionesWeb = habilitada)
        viewModelScope.launch {
            runCatching { clienteRepository.actualizarNotificacionesWeb(clienteId, habilitada) }
        }
    }
}

/**
 * Agrupa todo lo que el entrenador administra de la página web de una clienta.
 *
 * La ficha de la clienta ya tiene una rejilla larga de acciones, así que lo de la web entra
 * por aquí y no por ahí. Cuando haya que administrar algo más de la web, se agrega un elemento
 * a [seccionesWeb] y la ficha no se toca — que es exactamente como entró la paleta.
 *
 * Lo que navega entra por [seccionesWeb]. Los sí/no (recordatorio de pago, notificaciones) se
 * cambian ahí mismo y no abren ninguna pantalla, así que van como tarjetas con interruptor
 * debajo de la rejilla.
 */
@Composable
fun WebClienteScreen(
    clienteId: String,
    onVerVideosWeb: (String) -> Unit,
    onVerPaletaWeb: (String) -> Unit,
    onVerRutinaWeb: (String) -> Unit
) {
    val viewModel: WebClienteViewModel = viewModel(
        factory = viewModelFactory { initializer { WebClienteViewModel(clienteId) } }
    )
    val cliente by viewModel.cliente.collectAsState()
    val dispositivos by viewModel.dispositivos.collectAsState()
    val sedes by viewModel.sedes.collectAsState()
    val secciones = seccionesWeb(
        onVerVideosWeb = onVerVideosWeb,
        onVerPaletaWeb = onVerPaletaWeb,
        onVerRutinaWeb = onVerRutinaWeb
    )
    Scaffold { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item { Text("Web", style = MaterialTheme.typography.headlineSmall) }
            // De dos en dos para que la rejilla se vea igual que la de la ficha; el hueco
            // final mantiene el ancho de la tarjeta cuando el total es impar.
            items(secciones.chunked(2)) { fila ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    fila.forEach { seccion ->
                        AccionCard(
                            icono = seccion.icono,
                            texto = seccion.texto,
                            modifier = Modifier.weight(1f),
                            onClick = { seccion.alAbrir(clienteId) }
                        )
                    }
                    if (fila.size == 1) Spacer(modifier = Modifier.weight(1f))
                }
            }
            // No es una sección de la rejilla: un sí/no no navega a ningún lado.
            item {
                FilaRecordatorioPago(
                    activo = cliente?.recordatorioPago == true,
                    tieneFechaPago = cliente?.fechaProximoPago != null,
                    habilitado = cliente != null,
                    onCambiar = viewModel::cambiarRecordatorioPago
                )
            }
            item {
                FilaFacturacion(
                    activo = cliente?.facturacionWeb == true,
                    mensualidad = cliente?.mensualidad,
                    habilitado = cliente != null,
                    onCambiar = viewModel::cambiarFacturacionWeb,
                    onGuardarMensualidad = viewModel::cambiarMensualidad
                )
            }
            item {
                FilaNotificaciones(
                    habilitada = cliente?.notificacionesWeb == true,
                    dispositivos = dispositivos,
                    habilitado = cliente != null,
                    onCambiar = viewModel::cambiarNotificacionesWeb
                )
            }
            item {
                FilaAvisoPago(
                    avisar = cliente?.sinAvisoPago != true,
                    notificacionesPrendidas = cliente?.notificacionesWeb == true,
                    habilitado = cliente != null,
                    onCambiar = viewModel::cambiarAvisoPago
                )
            }
            item {
                FilaADistancia(
                    aDistancia = cliente?.entrenaADistancia == true,
                    habilitado = cliente != null,
                    onCambiar = viewModel::cambiarEntrenaADistancia
                )
            }
            item {
                FilaSede(
                    sede = cliente?.sede,
                    sedes = sedes,
                    habilitado = cliente != null,
                    onCambiar = viewModel::cambiarSede
                )
            }
            item {
                FilaAmigos(
                    acceso = cliente?.sinAccesoAmigos != true,
                    eleccion = cliente?.visibilidadAmigos ?: when (cliente?.mostrarEnAmigos) {
                        true -> "todos"
                        false -> "nadie"
                        null -> null
                    },
                    compartidoCon = cliente?.compartirAmigosCon?.size ?: 0,
                    habilitado = cliente != null,
                    onCambiar = viewModel::cambiarAccesoAmigos
                )
            }
            item {
                TarjetaAvisosAutomaticos(
                    activos = cliente?.avisosAutomaticos.orEmpty(),
                    notificacionesPrendidas = cliente?.notificacionesWeb == true,
                    habilitado = cliente != null,
                    onCambiar = viewModel::cambiarAvisoAutomatico
                )
            }
        }
    }
}

private class SeccionWeb(
    val icono: ImageVector,
    val texto: String,
    val alAbrir: (String) -> Unit
)

private fun seccionesWeb(
    onVerVideosWeb: (String) -> Unit,
    onVerPaletaWeb: (String) -> Unit,
    onVerRutinaWeb: (String) -> Unit
) = listOfNotNull(
    // Primera de la lista: es lo que la clienta abre a diario, a diferencia de los videos
    // (quincenales) y de la paleta (se elige una vez).
    SeccionWeb(
        icono = Icons.Filled.FitnessCenter,
        texto = "Rutina y variaciones",
        alAbrir = onVerRutinaWeb
    ),
    // Apagados con los resúmenes en video (`FuncionesActivas.VIDEOS_RESUMEN`).
    if (com.osfit.app.FuncionesActivas.VIDEOS_RESUMEN) SeccionWeb(
        icono = Icons.Filled.VideoLibrary,
        texto = "Videos en la web",
        alAbrir = onVerVideosWeb
    ) else null,
    SeccionWeb(
        icono = Icons.Filled.Palette,
        texto = "Paleta de colores",
        alAbrir = onVerPaletaWeb
    )
)

@Composable
private fun FilaRecordatorioPago(
    activo: Boolean,
    tieneFechaPago: Boolean,
    habilitado: Boolean,
    onCambiar: (Boolean) -> Unit
) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(Icons.Filled.Notifications, contentDescription = null)
            Column(modifier = Modifier.weight(1f)) {
                Text("Tarjeta de pago en su inicio", style = MaterialTheme.typography.titleMedium)
                Text(
                    // Sin fecha, prenderlo no muestra nada; se dice para que no parezca roto.
                    if (tieneFechaPago) "Muestra en su inicio cuántos días le quedan cuando faltan 2 o menos."
                    else "Sin fecha de pago registrada: no se mostrará nada todavía.",
                    style = MaterialTheme.typography.bodySmall
                )
            }
            Switch(checked = activo, onCheckedChange = onCambiar, enabled = habilitado)
        }
    }
}

/**
 * El apartado Facturación de su web (2026-11-26): si lo ve y cuánto paga al mes. Las fechas de
 * pago salen de los pagos que se registran en "Pagos", como siempre: la web muestra el último
 * (lo copia la función `alCambiarPago`).
 */
@Composable
private fun FilaFacturacion(
    activo: Boolean,
    mensualidad: Double?,
    habilitado: Boolean,
    onCambiar: (Boolean) -> Unit,
    onGuardarMensualidad: (Double?) -> Unit
) {
    // El texto se edita aparte y se guarda con el botón: guardar en cada tecla mandaría un
    // "7", luego "70", luego "700" a la clienta.
    var texto by remember(mensualidad) {
        mutableStateOf(mensualidad?.let { if (it % 1.0 == 0.0) it.toLong().toString() else it.toString() } ?: "")
    }
    val valor = texto.trim().replace(",", ".").toDoubleOrNull()
    val valido = texto.isBlank() || (valor != null && valor > 0)
    val cambio = (if (texto.isBlank()) null else valor) != mensualidad
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Icon(Icons.AutoMirrored.Filled.ReceiptLong, contentDescription = null)
                Column(modifier = Modifier.weight(1f)) {
                    Text("Pagos en su web", style = MaterialTheme.typography.titleMedium)
                    Text(
                        if (activo) "Ve su periodo, su último pago, cuándo vence y cómo pagar."
                        else "Apagado: ve \"no tienes acceso a este apartado\".",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
                Switch(checked = activo, onCheckedChange = onCambiar, enabled = habilitado)
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(
                    value = texto,
                    onValueChange = { texto = it },
                    label = { Text("Mensualidad") },
                    prefix = { Text("$") },
                    placeholder = { Text("La de su último pago") },
                    isError = !valido,
                    singleLine = true,
                    enabled = habilitado,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    modifier = Modifier.weight(1f)
                )
                TextButton(
                    onClick = { onGuardarMensualidad(if (texto.isBlank()) null else valor) },
                    enabled = habilitado && valido && cambio
                ) { Text("Guardar") }
            }
        }
    }
}

/**
 * Para quien entrena por su cuenta, sin venir al gimnasio: la web no le muestra "Hoy no voy a
 * poder ir", que no tiene sentido si no hay a dónde faltar.
 */
/**
 * El aviso "Tu pago de $X fue acreditado" que le llega al registrarle un pago. Prendido por
 * defecto; apagarlo no cambia nada del pago, solo que no le avisa. Con Notificaciones apagado
 * no se puede mover: esa llave manda sobre todo.
 */
@Composable
private fun FilaAvisoPago(
    avisar: Boolean,
    notificacionesPrendidas: Boolean,
    habilitado: Boolean,
    onCambiar: (Boolean) -> Unit
) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(Icons.Filled.Payments, contentDescription = null)
            Column(modifier = Modifier.weight(1f)) {
                Text("Avisar pagos registrados", style = MaterialTheme.typography.titleMedium)
                Text(
                    when {
                        !notificacionesPrendidas -> "Prende Notificaciones para poder avisarle."
                        avisar -> "Al registrarle un pago le llega \"Tu pago fue acreditado\"."
                        else -> "Sus pagos se registran sin avisarle."
                    },
                    style = MaterialTheme.typography.bodySmall
                )
            }
            Switch(
                checked = avisar,
                onCheckedChange = onCambiar,
                enabled = habilitado && notificacionesPrendidas
            )
        }
    }
}

@Composable
private fun FilaADistancia(
    aDistancia: Boolean,
    habilitado: Boolean,
    onCambiar: (Boolean) -> Unit
) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(Icons.Filled.Place, contentDescription = null)
            Column(modifier = Modifier.weight(1f)) {
                Text("Entrena a distancia", style = MaterialTheme.typography.titleMedium)
                Text(
                    if (aDistancia) "No viene al gimnasio: ve el entrenamiento guiado y no ve \"Hoy no voy a poder ir\"."
                    else "Viene al gimnasio: no ve el entrenamiento guiado. Préndelo si entrena por su cuenta.",
                    style = MaterialTheme.typography.bodySmall
                )
            }
            Switch(checked = aDistancia, onCheckedChange = onCambiar, enabled = habilitado)
        }
    }
}

/** La sede base: sin factores, y la que cuenta cuando el cliente no tiene ninguna. */
private const val SEDE_BASE = "focus-novum"

/**
 * Su gimnasio (`docs/sedes/`): las máquinas de cada uno pesan distinto, y con su sede la web
 * pasa sus kilos de máquina a kilos de Focus al calcular su nivel. Sus kilos no cambian.
 */
@Composable
private fun FilaSede(
    sede: String?,
    sedes: List<Sede>,
    habilitado: Boolean,
    onCambiar: (String?) -> Unit
) {
    var abierto by remember { mutableStateOf(false) }
    val actual = sede ?: SEDE_BASE
    val nombre = sedes.firstOrNull { it.id == actual }?.nombre
        ?: if (actual == SEDE_BASE) "Focus Novum" else actual
    Card(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(Icons.Filled.Store, contentDescription = null)
            Column(modifier = Modifier.weight(1f)) {
                Text("Gimnasio", style = MaterialTheme.typography.titleMedium)
                Text(
                    "Sus kilos de máquina se miden con las máquinas de su gimnasio al calcular su nivel.",
                    style = MaterialTheme.typography.bodySmall
                )
            }
            Box {
                TextButton(onClick = { abierto = true }, enabled = habilitado && sedes.isNotEmpty()) {
                    Text(nombre)
                }
                DropdownMenu(expanded = abierto, onDismissRequest = { abierto = false }) {
                    sedes.forEach { s ->
                        DropdownMenuItem(
                            text = { Text(s.nombre) },
                            onClick = {
                                abierto = false
                                // La base se guarda como "sin sede", igual que quien nunca tuvo.
                                onCambiar(if (s.id == SEDE_BASE) null else s.id)
                            }
                        )
                    }
                }
            }
        }
    }
}

/**
 * "Amigos" en Músculos de la web: la lista de clientas con su rango y sus cuerpos lado a lado.
 * El entrenador decide quién entra; si los demás la ven lo decide ella en la web, y aquí solo
 * se muestra lo que eligió.
 */
@Composable
private fun FilaAmigos(
    acceso: Boolean,
    eleccion: String?,
    compartidoCon: Int,
    habilitado: Boolean,
    onCambiar: (Boolean) -> Unit
) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(Icons.Filled.Groups, contentDescription = null)
            Column(modifier = Modifier.weight(1f)) {
                Text("Acceso a Amigos", style = MaterialTheme.typography.titleMedium)
                Text(
                    when {
                        !acceso -> "No puede entrar a Amigos ni sale en la lista de los demás."
                        eleccion == "todos" -> "Puede entrar. Eligió mostrar sus músculos a todos."
                        eleccion == "algunos" ->
                            "Puede entrar. Eligió mostrar sus músculos solo a " +
                                if (compartidoCon == 1) "1 persona." else "$compartidoCon personas."
                        eleccion == "nadie" -> "Puede entrar. Eligió ocultar sus músculos, así que tampoco ve a los demás."
                        else -> "Puede entrar. Todavía no elige si los demás la ven; mientras, no sale."
                    },
                    style = MaterialTheme.typography.bodySmall
                )
            }
            Switch(checked = acceso, onCheckedChange = onCambiar, enabled = habilitado)
        }
    }
}

@Composable
private fun FilaNotificaciones(
    habilitada: Boolean,
    dispositivos: Int,
    habilitado: Boolean,
    onCambiar: (Boolean) -> Unit
) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(Icons.Filled.NotificationsActive, contentDescription = null)
            Column(modifier = Modifier.weight(1f)) {
                Text("Notificaciones", style = MaterialTheme.typography.titleMedium)
                Text(
                    // Prendido no basta: también ella tiene que activarlas en su teléfono. Se dice
                    // aquí para que el entrenador sepa si de verdad le van a llegar los avisos.
                    when {
                        !habilitada -> "Apagado: no recibe los avisos que mandes desde Avisos."
                        dispositivos == 0 -> "Todavía no las activó en su teléfono. En iPhone tiene que instalar la página en su inicio y abrirla desde ahí."
                        dispositivos == 1 -> "Activadas en 1 teléfono."
                        else -> "Activadas en $dispositivos teléfonos."
                    },
                    style = MaterialTheme.typography.bodySmall
                )
            }
            Switch(checked = habilitada, onCheckedChange = onCambiar, enabled = habilitado)
        }
    }
}

/**
 * Los avisos que salen solos cada mañana. Uno por fila, cada uno con su interruptor: se
 * prenden clienta por clienta. Agregar un tipo es agregarlo a [AvisoAutomatico].
 *
 * Con Notificaciones apagado los interruptores se ven pero no se pueden mover: esa llave manda
 * sobre todo, y la función tampoco los mandaría.
 */
@Composable
private fun TarjetaAvisosAutomaticos(
    activos: Map<String, Boolean>,
    notificacionesPrendidas: Boolean,
    habilitado: Boolean,
    onCambiar: (AvisoAutomatico, Boolean) -> Unit
) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Icon(Icons.Filled.Schedule, contentDescription = null)
                Column {
                    Text("Avisos automáticos", style = MaterialTheme.typography.titleMedium)
                    Text(
                        if (notificacionesPrendidas) "Le llegan solos, a las 9:00 am."
                        else "Prende Notificaciones para poder activarlos.",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
            AvisoAutomatico.entries.forEach { aviso ->
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(aviso.titulo, style = MaterialTheme.typography.bodyLarge)
                        Text(aviso.descripcion, style = MaterialTheme.typography.bodySmall)
                    }
                    Switch(
                        checked = activos[aviso.llave] == true,
                        onCheckedChange = { onCambiar(aviso, it) },
                        enabled = habilitado && notificacionesPrendidas
                    )
                }
            }
        }
    }
}

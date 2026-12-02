package com.osfit.app.data.fake

import com.google.firebase.Timestamp
import com.osfit.app.data.model.AvisoAutomatico
import com.osfit.app.data.model.Cliente
import com.osfit.app.data.model.DiaDenormalizado
import com.osfit.app.data.model.DiaRutina
import com.osfit.app.data.model.Ejercicio
import com.osfit.app.data.model.Rutina
import com.osfit.app.data.repository.ClienteRepository
import com.osfit.app.domain.RutinaProgressCalculator
import java.time.LocalDate
import java.util.concurrent.atomic.AtomicInteger
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update

/**
 * Implementación 100% en memoria de [ClienteRepository], usada por el modo sandbox
 * para probar manualmente el avance de día de rutina sin tocar Firestore.
 */
class FakeClienteRepository : ClienteRepository {

    private fun ejercicios(prefijo: String): List<Ejercicio> = listOf(
        Ejercicio(nombre = "$prefijo 1", series = 4, repeticiones = "8-10", pesoONota = ""),
        Ejercicio(nombre = "$prefijo 2", series = 3, repeticiones = "10-12", pesoONota = "")
    )

    private fun rutinaDe4Dias(nombre: String): Rutina = Rutina(
        id = "rutina-$nombre",
        nombre = nombre,
        dias = listOf(
            DiaRutina(nombreDia = "Empuje", ejercicios = ejercicios("Press")),
            DiaRutina(nombreDia = "Tirón", ejercicios = ejercicios("Remo")),
            DiaRutina(nombreDia = "Pierna", ejercicios = ejercicios("Sentadilla")),
            DiaRutina(nombreDia = "Full Body", ejercicios = ejercicios("Peso muerto"))
        )
    )

    private fun rutinaDe3Dias(nombre: String): Rutina = Rutina(
        id = "rutina-$nombre",
        nombre = nombre,
        dias = listOf(
            DiaRutina(nombreDia = "Empuje", ejercicios = ejercicios("Press")),
            DiaRutina(nombreDia = "Tirón", ejercicios = ejercicios("Remo")),
            DiaRutina(nombreDia = "Pierna", ejercicios = ejercicios("Sentadilla"))
        )
    )

    /**
     * El caso que motivó el reinicio semanal: el primer día y el último trabajan pierna.
     * Con el ciclo rodante, una falta los deja en días consecutivos.
     */
    private fun rutinaDe5DiasConReinicio(nombre: String): Rutina = Rutina(
        id = "rutina-$nombre",
        nombre = nombre,
        reinicioSemanal = true,
        dias = listOf(
            DiaRutina(nombreDia = "Pierna (cuádriceps)", ejercicios = ejercicios("Sentadilla")),
            DiaRutina(nombreDia = "Espalda", ejercicios = ejercicios("Remo")),
            DiaRutina(nombreDia = "Pecho", ejercicios = ejercicios("Press")),
            DiaRutina(nombreDia = "Hombro y brazo", ejercicios = ejercicios("Press militar")),
            DiaRutina(nombreDia = "Pierna completa", ejercicios = ejercicios("Peso muerto"))
        )
    )

    private val idCounter = AtomicInteger(6)

    private val clientesIniciales: List<Cliente> = listOf(
        // a. A mitad de ciclo, con ancla propia y sin asistencias posteriores.
        Cliente(
            id = "1",
            nombre = "Ana Mitad de Ciclo",
            telefono = "555-0001",
            activo = true,
            rutinaAsignada = rutinaDe4Dias("Ana"),
            plantillaOrigenId = "rutina-Ana",
            diaActualIndex = 1,
            diaAnclaFecha = RutinaProgressCalculator.FECHA_CORTE
        ),
        // b. En el último día de su ciclo: sirve para probar el wraparound a día 0.
        Cliente(
            id = "2",
            nombre = "Beto Último Día",
            telefono = "555-0002",
            activo = true,
            rutinaAsignada = rutinaDe3Dias("Beto"),
            plantillaOrigenId = "rutina-Beto",
            diaActualIndex = 2,
            diaAnclaFecha = RutinaProgressCalculator.FECHA_CORTE
        ),
        // c. Cliente anterior al cambio: sin ancla propia y con los campos pendientes
        //    viejos. Su día debe quedar congelado en el pendiente ya vencido (día 1).
        Cliente(
            id = "3",
            nombre = "Carla Cliente Viejo",
            telefono = "555-0003",
            activo = true,
            rutinaAsignada = rutinaDe4Dias("Carla"),
            plantillaOrigenId = "rutina-Carla",
            diaActualIndex = 0,
            diaAnclaFecha = null,
            diaPendienteIndex = 1,
            diaPendienteFecha = LocalDate.parse(RutinaProgressCalculator.FECHA_CORTE).minusDays(3).toString()
        ),
        // d. Sin rutina asignada.
        Cliente(
            id = "4",
            nombre = "Diego Sin Rutina",
            telefono = "555-0004",
            activo = true,
            rutinaAsignada = null,
            plantillaOrigenId = "",
            diaActualIndex = 0,
            diaAnclaFecha = null
        ),
        // e. Rutina de 5 días con reinicio semanal, anclada al día 1 en la fecha de corte.
        //    Es el caso de "Mujeres básicos": día 1 y día 5 son pierna.
        Cliente(
            id = "5",
            nombre = "Elena Semana Completa",
            telefono = "555-0005",
            activo = true,
            rutinaAsignada = rutinaDe5DiasConReinicio("Elena"),
            plantillaOrigenId = "rutina-Elena",
            diaActualIndex = 0,
            diaAnclaFecha = RutinaProgressCalculator.FECHA_CORTE
        )
    )

    private val clientesFlow = MutableStateFlow(clientesIniciales)

    override fun observarClientes(): Flow<List<Cliente>> = clientesFlow.asStateFlow()

    override fun observarCliente(clienteId: String): Flow<Cliente?> =
        clientesFlow.asStateFlow().map { lista -> lista.firstOrNull { it.id == clienteId } }

    override suspend fun crearCliente(nombre: String, telefono: String): String {
        val id = "fake-${idCounter.getAndIncrement()}"
        val cliente = Cliente(
            id = id,
            nombre = nombre,
            telefono = telefono,
            activo = true,
            diaActualIndex = 0
        )
        clientesFlow.update { it + cliente }
        return id
    }

    override suspend fun asignarRutina(clienteId: String, rutina: Rutina) {
        actualizarCliente(clienteId) {
            it.copy(
                rutinaAsignada = rutina,
                plantillaOrigenId = rutina.id,
                diaActualIndex = 0,
                diaAnclaFecha = null
            )
        }
    }

    override suspend fun guardarRutinaPropia(clienteId: String, rutina: Rutina) {
        actualizarCliente(clienteId) {
            it.copy(rutinaAsignada = rutina, plantillaOrigenId = "")
        }
    }

    override suspend fun actualizarDatosPersonales(
        clienteId: String,
        nombre: String,
        telefono: String,
        peso: Double?,
        altura: Double?,
        anioNacimiento: Int?,
        porcentajeGrasa: Double?,
        grasaFecha: String?,
        sexo: String?,
        segundosPorEjercicio: Int?,
        minutosDescanso: Double?
    ) {
        actualizarCliente(clienteId) {
            it.copy(
                nombre = nombre,
                telefono = telefono,
                peso = peso,
                altura = altura,
                anioNacimiento = anioNacimiento,
                porcentajeGrasa = porcentajeGrasa,
                grasaFecha = grasaFecha,
                sexo = sexo,
                segundosPorEjercicio = segundosPorEjercicio,
                minutosDescanso = minutosDescanso
            )
        }
    }

    override suspend fun actualizarActivo(clienteId: String, activo: Boolean) {
        actualizarCliente(clienteId) { it.copy(activo = activo) }
    }

    override suspend fun actualizarRecordatorioPago(clienteId: String, activo: Boolean) {
        actualizarCliente(clienteId) { it.copy(recordatorioPago = activo) }
    }

    override suspend fun actualizarFacturacionWeb(clienteId: String, activo: Boolean) {
        actualizarCliente(clienteId) { it.copy(facturacionWeb = activo) }
    }

    override suspend fun actualizarMensualidad(clienteId: String, mensualidad: Double?) {
        actualizarCliente(clienteId) { it.copy(mensualidad = mensualidad) }
    }

    override suspend fun actualizarEntrenaADistancia(clienteId: String, aDistancia: Boolean) {
        actualizarCliente(clienteId) { it.copy(entrenaADistancia = aDistancia) }
    }

    override suspend fun actualizarSede(clienteId: String, sede: String?) {
        actualizarCliente(clienteId) { it.copy(sede = sede) }
    }

    override suspend fun actualizarSinAvisoPago(clienteId: String, sinAviso: Boolean) {
        actualizarCliente(clienteId) { it.copy(sinAvisoPago = sinAviso) }
    }

    override suspend fun actualizarSinAccesoAmigos(clienteId: String, sinAcceso: Boolean) {
        actualizarCliente(clienteId) { it.copy(sinAccesoAmigos = sinAcceso) }
    }

    override suspend fun actualizarNotificacionesWeb(clienteId: String, habilitada: Boolean) {
        actualizarCliente(clienteId) { it.copy(notificacionesWeb = habilitada) }
    }

    override suspend fun actualizarAvisoAutomatico(clienteId: String, aviso: AvisoAutomatico, activo: Boolean) {
        actualizarCliente(clienteId) { it.copy(avisosAutomaticos = it.avisosAutomaticos + (aviso.llave to activo)) }
    }

    override suspend fun actualizarCancion(
        clienteId: String,
        archivo: String?,
        ruta: String?,
        inicioSegundos: Int?
    ) {
        actualizarCliente(clienteId) {
            it.copy(
                cancionArchivo = archivo,
                cancionRuta = ruta,
                cancionInicioSegundos = inicioSegundos
            )
        }
    }

    override suspend fun actualizarCancionRuta(clienteId: String, ruta: String?) {
        actualizarCliente(clienteId) { it.copy(cancionRuta = ruta) }
    }

    override suspend fun asignarDiaAncla(clienteId: String, diaIndex: Int, fecha: String) {
        actualizarCliente(clienteId) {
            it.copy(diaActualIndex = diaIndex, diaAnclaFecha = fecha)
        }
    }

    override suspend fun actualizarProximoPago(clienteId: String, fecha: Timestamp) {
        actualizarCliente(clienteId) { it.copy(fechaProximoPago = fecha) }
    }

    override suspend fun actualizarFechaIngreso(clienteId: String, fecha: Timestamp) {
        actualizarCliente(clienteId) { it.copy(fechaIngreso = fecha) }
    }

    override suspend fun actualizarEjercicioFavorito(clienteId: String, diaIndex: Int, ejercicio: String) {
        actualizarCliente(clienteId) {
            it.copy(ejercicioFavoritoPorDia = it.ejercicioFavoritoPorDia + (diaIndex.toString() to ejercicio))
        }
    }

    override suspend fun actualizarPesosPropios(clienteId: String, pesos: Map<String, String>) {
        actualizarCliente(clienteId) { it.copy(pesoPorEjercicio = pesos) }
    }

    override suspend fun actualizarDiaFavorito(clienteId: String, diaIndex: Int) {
        actualizarCliente(clienteId) { it.copy(diaFavoritoIndex = diaIndex) }
    }

    override suspend fun actualizarDiaDenormalizado(clienteId: String, valor: DiaDenormalizado) {
        actualizarCliente(clienteId) {
            it.copy(
                ultimoDia = valor.dia,
                ultimoDiaFecha = valor.fecha,
                ultimoDiaEsAncla = valor.esAncla
            )
        }
    }

    override suspend fun actualizarTieneAccesoWeb(clienteId: String, tiene: Boolean) {
        actualizarCliente(clienteId) { it.copy(tieneAccesoWeb = tiene) }
    }

    override suspend fun eliminarCliente(clienteId: String) {
        clientesFlow.update { lista -> lista.filterNot { it.id == clienteId } }
    }



    private fun actualizarCliente(clienteId: String, transform: (Cliente) -> Cliente) {
        clientesFlow.update { lista ->
            lista.map { cliente -> if (cliente.id == clienteId) transform(cliente) else cliente }
        }
    }
}

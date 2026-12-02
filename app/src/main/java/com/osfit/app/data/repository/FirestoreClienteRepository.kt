package com.osfit.app.data.repository

import com.google.firebase.Timestamp
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.osfit.app.data.model.AvisoAutomatico
import com.osfit.app.data.model.Cliente
import com.osfit.app.data.model.DiaDenormalizado
import com.osfit.app.data.model.Rutina
import com.osfit.app.domain.PropagacionPlantilla
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await

class FirestoreClienteRepository(
    private val db: FirebaseFirestore = FirebaseFirestore.getInstance()
) : ClienteRepository {
    private val coleccion = db.collection("clientes")

    override fun observarClientes(): Flow<List<Cliente>> = callbackFlow {
        val registro = coleccion.addSnapshotListener { snapshot, error ->
            if (error != null) {
                close(error)
                return@addSnapshotListener
            }
            val clientes = snapshot?.documents?.mapNotNull { doc ->
                doc.toObject(Cliente::class.java)?.copy(id = doc.id)
            } ?: emptyList()
            trySend(clientes)
        }
        awaitClose { registro.remove() }
    }

    override fun observarCliente(clienteId: String): Flow<Cliente?> = callbackFlow {
        val registro = coleccion.document(clienteId).addSnapshotListener { snapshot, error ->
            if (error != null) {
                close(error)
                return@addSnapshotListener
            }
            trySend(snapshot?.toObject(Cliente::class.java)?.copy(id = snapshot.id))
        }
        awaitClose { registro.remove() }
    }

    override suspend fun crearCliente(nombre: String, telefono: String): String {
        val cliente = Cliente(nombre = nombre, telefono = telefono, activo = true, diaActualIndex = 0)
        val ref = coleccion.add(cliente).await()
        return ref.id
    }

    override suspend fun asignarRutina(clienteId: String, rutina: Rutina) {
        coleccion.document(clienteId).update(
            mapOf(
                "rutinaAsignada" to rutina,
                "plantillaOrigenId" to rutina.id,
                "diaActualIndex" to 0,
                "diaAnclaFecha" to null,
                // Lo asigna el entrenador: la casilla del lunes vuelve a ser la de la plantilla
                // (ver `PropagacionPlantilla`).
                PropagacionPlantilla.CAMPO_REINICIO_ELEGIDO to FieldValue.delete()
            )
        ).await()
    }

    override suspend fun guardarRutinaPropia(clienteId: String, rutina: Rutina) {
        coleccion.document(clienteId).update(
            mapOf(
                "rutinaAsignada" to rutina,
                "plantillaOrigenId" to ""
            )
        ).await()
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
        coleccion.document(clienteId).update(
            mapOf(
                "nombre" to nombre,
                "telefono" to telefono,
                "peso" to peso,
                "altura" to altura,
                "anioNacimiento" to anioNacimiento,
                "porcentajeGrasa" to porcentajeGrasa,
                "grasaFecha" to grasaFecha,
                "sexo" to sexo,
                "segundosPorEjercicio" to segundosPorEjercicio,
                "minutosDescanso" to minutosDescanso
            )
        ).await()
    }

    override suspend fun actualizarActivo(clienteId: String, activo: Boolean) {
        coleccion.document(clienteId).update("activo", activo).await()
    }

    override suspend fun actualizarRecordatorioPago(clienteId: String, activo: Boolean) {
        coleccion.document(clienteId).update("recordatorioPago", activo).await()
    }

    override suspend fun actualizarFacturacionWeb(clienteId: String, activo: Boolean) {
        coleccion.document(clienteId).update("facturacionWeb", activo).await()
    }

    override suspend fun actualizarMensualidad(clienteId: String, mensualidad: Double?) {
        coleccion.document(clienteId)
            .update("mensualidad", mensualidad ?: FieldValue.delete())
            .await()
    }

    override suspend fun actualizarEntrenaADistancia(clienteId: String, aDistancia: Boolean) {
        coleccion.document(clienteId).update("entrenaADistancia", aDistancia).await()
    }

    override suspend fun actualizarSede(clienteId: String, sede: String?) {
        // Focus se guarda borrando el campo: así queda igual que quien nunca tuvo sede.
        coleccion.document(clienteId).update("sede", sede ?: FieldValue.delete()).await()
    }

    override suspend fun actualizarSinAvisoPago(clienteId: String, sinAviso: Boolean) {
        coleccion.document(clienteId).update("sinAvisoPago", sinAviso).await()
    }

    override suspend fun actualizarSinAccesoAmigos(clienteId: String, sinAcceso: Boolean) {
        coleccion.document(clienteId).update("sinAccesoAmigos", sinAcceso).await()
    }

    override suspend fun actualizarNotificacionesWeb(clienteId: String, habilitada: Boolean) {
        coleccion.document(clienteId).update("notificacionesWeb", habilitada).await()
    }

    override suspend fun actualizarAvisoAutomatico(clienteId: String, aviso: AvisoAutomatico, activo: Boolean) {
        // Por ruta con punto: cambia solo esa llave y deja las demás del mapa como estaban.
        coleccion.document(clienteId).update("avisosAutomaticos.${aviso.llave}", activo).await()
    }

    override suspend fun actualizarCancion(
        clienteId: String,
        archivo: String?,
        ruta: String?,
        inicioSegundos: Int?
    ) {
        coleccion.document(clienteId).update(
            mapOf(
                "cancionArchivo" to archivo,
                "cancionRuta" to ruta,
                "cancionInicioSegundos" to inicioSegundos
            )
        ).await()
    }

    override suspend fun actualizarCancionRuta(clienteId: String, ruta: String?) {
        coleccion.document(clienteId).update("cancionRuta", ruta).await()
    }

    override suspend fun asignarDiaAncla(clienteId: String, diaIndex: Int, fecha: String) {
        coleccion.document(clienteId).update(
            mapOf("diaActualIndex" to diaIndex, "diaAnclaFecha" to fecha)
        ).await()
    }

    override suspend fun actualizarProximoPago(clienteId: String, fecha: Timestamp) {
        coleccion.document(clienteId).update("fechaProximoPago", fecha).await()
    }

    override suspend fun actualizarFechaIngreso(clienteId: String, fecha: Timestamp) {
        coleccion.document(clienteId).update("fechaIngreso", fecha).await()
    }

    override suspend fun actualizarEjercicioFavorito(clienteId: String, diaIndex: Int, ejercicio: String) {
        coleccion.document(clienteId).update("ejercicioFavoritoPorDia.$diaIndex", ejercicio).await()
    }

    override suspend fun actualizarPesosPropios(clienteId: String, pesos: Map<String, String>) {
        coleccion.document(clienteId).update("pesoPorEjercicio", pesos).await()
    }

    override suspend fun actualizarDiaFavorito(clienteId: String, diaIndex: Int) {
        coleccion.document(clienteId).update("diaFavoritoIndex", diaIndex).await()
    }

    override suspend fun actualizarDiaDenormalizado(clienteId: String, valor: DiaDenormalizado) {
        coleccion.document(clienteId).update(
            mapOf(
                "ultimoDia" to valor.dia,
                "ultimoDiaFecha" to valor.fecha,
                "ultimoDiaEsAncla" to valor.esAncla
            )
        ).await()
    }

    override suspend fun actualizarTieneAccesoWeb(clienteId: String, tiene: Boolean) {
        coleccion.document(clienteId).update("tieneAccesoWeb", tiene).await()
    }

    override suspend fun eliminarCliente(clienteId: String) {
        coleccion.document(clienteId).delete().await()
    }
}

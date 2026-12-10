package com.osfit.app.data.repository

import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import com.osfit.app.domain.EstadoDia
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow

/**
 * Las caritas de "¿Cómo llegas hoy?" (`estadosDia/{clienteId}_{fecha}`). Solo lectura: las
 * escribe la función `guardarEstadoDia`, nunca la app. Se leen los campos a mano y no con un
 * data class porque `estado` es una clave que se convierte a [EstadoDia].
 */
class EstadoDiaRepository(
    db: FirebaseFirestore = FirebaseFirestore.getInstance()
) {
    private val coleccion = db.collection("estadosDia")

    /** clienteId → carita de esa fecha, para Tomar asistencia. */
    fun observarPorFecha(fecha: String): Flow<Map<String, EstadoDia>> =
        observar(coleccion.whereEqualTo("fecha", fecha)) { d ->
            val cliente = d.getString("clienteId") ?: return@observar null
            EstadoDia.deClave(d.getString("estado"))?.let { cliente to it }
        }

    /** fecha → carita de esa clienta, para su detalle. */
    fun observarPorCliente(clienteId: String): Flow<Map<String, EstadoDia>> =
        observar(coleccion.whereEqualTo("clienteId", clienteId)) { d ->
            val fecha = d.getString("fecha") ?: return@observar null
            EstadoDia.deClave(d.getString("estado"))?.let { fecha to it }
        }

    private fun observar(
        consulta: Query,
        par: (DocumentSnapshot) -> Pair<String, EstadoDia>?
    ): Flow<Map<String, EstadoDia>> = callbackFlow {
        val registro = consulta.addSnapshotListener { snapshot, error ->
            if (error != null) {
                close(error)
                return@addSnapshotListener
            }
            trySend(snapshot?.documents?.mapNotNull(par)?.toMap() ?: emptyMap())
        }
        awaitClose { registro.remove() }
    }
}

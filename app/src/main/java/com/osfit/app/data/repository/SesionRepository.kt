package com.osfit.app.data.repository

import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import com.osfit.app.domain.EntrenamientosCliente
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await

/**
 * Los entrenamientos registrados por la clienta (`clientes/{cid}/sesiones`). Los escribe la
 * función `registrarSesion`; el entrenador (las reglas se lo permiten) solo borra series mal
 * anotadas.
 */
class SesionRepository(
    private val db: FirebaseFirestore = FirebaseFirestore.getInstance()
) {
    private fun coleccion(clienteId: String) = db.collection("clientes").document(clienteId).collection("sesiones")

    /** Los últimos `limite`, de nuevo a viejo. */
    fun observar(clienteId: String, limite: Long = 60): Flow<List<EntrenamientosCliente.Sesion>> = callbackFlow {
        val registro = coleccion(clienteId).orderBy("fecha", Query.Direction.DESCENDING).limit(limite)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    close(error)
                    return@addSnapshotListener
                }
                trySend(snapshot?.documents?.map { EntrenamientosCliente.desdeDocumento(it.id, it.data.orEmpty()) } ?: emptyList())
            }
        awaitClose { registro.remove() }
    }

    /**
     * Borra una serie: en una transacción, por si la clienta lo está corrigiendo al mismo tiempo.
     * Si el entrenamiento se queda sin ejercicios, se borra entero.
     */
    @Suppress("UNCHECKED_CAST")
    suspend fun quitarSerie(clienteId: String, sesionId: String, iEjercicio: Int, iSerie: Int) {
        val ref = coleccion(clienteId).document(sesionId)
        db.runTransaction { tx ->
            val doc = tx.get(ref)
            val ejercicios = (doc.get("ejercicios") as? List<Map<String, Any?>>).orEmpty()
            val quedan = EntrenamientosCliente.sinSerie(ejercicios, iEjercicio, iSerie)
            if (quedan.isEmpty()) tx.delete(ref) else tx.update(ref, "ejercicios", quedan)
            null
        }.await()
    }
}

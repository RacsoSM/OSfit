package com.osfit.app.domain

import com.osfit.app.data.model.EjercicioBanco
import java.text.Collator
import java.util.Locale

/**
 * Las secciones del selector de ejercicios del editor de rutinas: el banco acomodado por grupo
 * muscular, con los grupos del día primero, y el buscador.
 *
 * GEMELO: `gruposDelDia` y `seccionesRegistro` en `web/src/grupos.ts`. La app y la web acomodan
 * el banco igual para que el entrenador vea lo mismo que ve la clienta en Registro.
 */
data class SeccionBanco(
    val titulo: String,
    /** Id del grupo ([GruposEjercicio.TODOS]); null en "Otros". */
    val grupo: String?,
    /** Es uno de los grupos que se leen en el nombre del día. */
    val delDia: Boolean,
    val ejercicios: List<EjercicioBanco>
)

object SelectorBanco {

    /** Palabra del nombre del día (ya con [NombresBanco.clave]) → grupo. */
    private val PALABRAS: Map<String, String> = mapOf(
        "pecho" to "pecho", "pectoral" to "pecho", "pectorales" to "pecho",
        "espalda" to "espalda", "dorsal" to "espalda", "dorsales" to "espalda",
        "hombro" to "hombro", "hombros" to "hombro", "deltoides" to "hombro",
        "trapecio" to "trapecio", "trapecios" to "trapecio", "traps" to "trapecio",
        "biceps" to "biceps",
        "triceps" to "triceps",
        "antebrazo" to "antebrazo", "antebrazos" to "antebrazo",
        "cuadriceps" to "cuadriceps", "cuads" to "cuadriceps",
        "gluteo" to "gluteo", "gluteos" to "gluteo", "pompa" to "gluteo",
        "femoral" to "femoral", "femorales" to "femoral", "isquios" to "femoral", "isquiotibiales" to "femoral",
        "pantorrilla" to "pantorrilla", "pantorrillas" to "pantorrilla", "gemelos" to "pantorrilla",
        "abdomen" to "abdomen", "abdominal" to "abdomen", "abdominales" to "abdomen", "abs" to "abdomen", "core" to "abdomen",
        "cardio" to "cardio", "funcional" to "cardio"
    )

    private val PIERNA = listOf("cuadriceps", "gluteo", "femoral", "pantorrilla")
    private val SUPERIOR = listOf("pecho", "espalda", "hombro", "biceps", "triceps")
    private val BRAZO = listOf("biceps", "triceps", "antebrazo")

    /** Palabras que nombran varios grupos a la vez. */
    private val EXPANSIONES: Map<String, List<String>> = mapOf(
        "pierna" to PIERNA, "piernas" to PIERNA, "inferior" to PIERNA,
        "superior" to SUPERIOR, "torso" to SUPERIOR,
        "brazo" to BRAZO, "brazos" to BRAZO
    )

    private val porNombre: Comparator<EjercicioBanco> =
        compareBy(Collator.getInstance(Locale.forLanguageTag("es"))) { it.nombre }

    /**
     * Los grupos de un día leídos de su nombre, en el orden en que aparecen: lo nombrado directo
     * primero y lo que sale de una palabra general después ("Pierna (Glúteo)" → Glúteo, luego el
     * resto de la pierna). "Día 1" no da ninguno.
     */
    fun gruposDelDia(nombreDia: String): List<String> {
        val palabras = NombresBanco.clave(nombreDia).replace(Regex("[^a-z]+"), " ")
            .split(" ").filter { it.isNotEmpty() }
        val directos = mutableListOf<String>()
        val generales = mutableListOf<String>()
        for (p in palabras) {
            PALABRAS[p]?.let { if (it !in directos) directos += it }
            EXPANSIONES[p].orEmpty().forEach { if (it !in generales) generales += it }
        }
        return directos + generales.filter { it !in directos }
    }

    /** Encuentra por nombre o alias, sin acentos ni mayúsculas. Vacío encuentra todo. */
    fun coincide(ejercicio: EjercicioBanco, busqueda: String): Boolean {
        val q = NombresBanco.clave(busqueda)
        if (q.isEmpty()) return true
        return NombresBanco.clave(ejercicio.nombre).contains(q) ||
            ejercicio.alias.any { NombresBanco.clave(it).contains(q) }
    }

    /**
     * Los grupos del día, luego los demás en el orden de [GruposEjercicio.TODOS], y al final
     * "Otros" con lo del banco que no quedó en ningún grupo, para que todo se pueda elegir. Con
     * [busqueda] cada sección se queda con lo que coincide. Las secciones vacías no salen.
     */
    fun secciones(
        nombreDia: String,
        banco: List<EjercicioBanco>,
        config: Map<String, List<String>>?,
        busqueda: String = ""
    ): List<SeccionBanco> {
        val delDia = gruposDelDia(nombreDia)
        val orden = delDia + GruposEjercicio.TODOS.map { it.id }.filter { it !in delDia }
        val porGrupo = orden.map { id ->
            SeccionBanco(
                titulo = GruposEjercicio.TODOS.firstOrNull { it.id == id }?.nombre ?: id,
                grupo = id,
                delDia = id in delDia,
                ejercicios = GruposEjercicio.listaDeGrupo(id, config, banco)
            )
        }
        val usados = porGrupo.flatMap { s -> s.ejercicios.map { it.id } }.toSet()
        val otros = SeccionBanco(
            titulo = "Otros",
            grupo = null,
            delDia = false,
            ejercicios = banco.filter { it.id !in usados }.sortedWith(porNombre)
        )
        return (porGrupo + otros)
            .map { s -> s.copy(ejercicios = s.ejercicios.filter { coincide(it, busqueda) }) }
            .filter { it.ejercicios.isNotEmpty() }
    }

    /**
     * El ejercicio del banco con ese nombre o alias, para mostrar su GIF en el editor. Null si
     * es un nombre escrito a mano que no está en el banco.
     */
    fun delBanco(nombre: String, banco: List<EjercicioBanco>): EjercicioBanco? {
        val c = NombresBanco.clave(nombre)
        if (c.isEmpty()) return null
        return banco.firstOrNull { NombresBanco.clave(it.nombre) == c }
            ?: banco.firstOrNull { e -> e.alias.any { NombresBanco.clave(it) == c } }
    }
}

package com.osfit.app.data.model

import com.google.firebase.Timestamp

data class Cliente(
    val id: String = "",
    val nombre: String = "",
    val telefono: String = "",
    val activo: Boolean = true,
    val rutinaAsignada: Rutina? = null,
    val plantillaOrigenId: String = "",
    // Ancla de "Asignar día": el día asignado manualmente y desde cuándo vale. El día que
    // le toca al cliente se deduce del historial de asistencias (Calendario-Rutina); el
    // ancla solo manda mientras no haya asistencias posteriores a su fecha.
    val diaActualIndex: Int = 0,
    val diaAnclaFecha: String? = null,
    // Obsoletos: ya no se escriben. Se conservan solo para congelar el día de los clientes
    // que existían antes de que Calendario-Rutina pasara a ser la fuente de verdad.
    // Ver RutinaProgressCalculator.FECHA_CORTE.
    @Deprecated("Reemplazado por la derivación desde asistencias")
    val diaPendienteIndex: Int? = null,
    @Deprecated("Reemplazado por la derivación desde asistencias")
    val diaPendienteFecha: String? = null,
    val fechaProximoPago: Timestamp? = null,
    val fechaIngreso: Timestamp? = null,
    val ejercicioFavoritoPorDia: Map<String, String> = emptyMap(),
    /**
     * Peso o nota **de esta clienta** para un ejercicio, indexado por el nombre normalizado
     * (ver `domain/PesosPropios.kt`). Existe porque `pesoONota` vive dentro de la plantilla y
     * por tanto es el mismo para todas las que la siguen: el ejercicio es del programa, pero el
     * peso es de la persona.
     *
     * **Sólo se aplica mientras [plantillaOrigenId] tenga valor.** En rutina propia manda
     * [rutinaAsignada], y aplicarlo encima pisaría lo que el entrenador escribió en su editor.
     * Se conserva aunque se desprenda, para que vuelva a servir si algún día regresa al grupo.
     */
    val pesoPorEjercicio: Map<String, String> = emptyMap(),
    val diaFavoritoIndex: Int? = null,
    val peso: Double? = null,
    val altura: Double? = null,
    // Obsoleto: ya no se escribe. Quedaba viejo cada año y nunca se llenó; lo reemplaza
    // [anioNacimiento]. Se conserva para que los documentos que lo traen se sigan leyendo.
    @Deprecated("Reemplazado por anioNacimiento")
    val edad: Int? = null,
    /**
     * Año de nacimiento, para el factor por edad del mapa de fuerza de la web (`factorEdad` en
     * `web/src/fuerza.ts`): a los 52 no se compara igual que a los 25. El año y no la edad
     * para que no se quede viejo. null = sin capturar; la web no ajusta nada.
     */
    val anioNacimiento: Int? = null,
    /**
     * Porcentaje de grasa corporal medido (3 a 60), y la fecha AAAA-MM-DD de esa medición. Con
     * él, la web compara la fuerza contra la masa magra (`pesoParaFuerza` en
     * `web/src/fuerza.ts`); sin él, contra el peso total. No caduca: la fecha es informativa.
     * Al cambiar el porcentaje, la app pone la fecha de hoy.
     */
    val porcentajeGrasa: Double? = null,
    val grasaFecha: String? = null,
    /**
     * "H" o "M": qué mapa muscular le toca en la web (frente y espalda de hombre o de mujer).
     * Lo elige el entrenador en "Editar cliente". null = clienta anterior al campo o sin
     * elegir; la web le muestra un aviso en vez del mapa. Ver [Sexo].
     */
    val sexo: String? = null,
    val segundosPorEjercicio: Int? = null,
    val minutosDescanso: Double? = null,
    // Nombre del archivo dentro de filesDir/canciones/ (no la URI original: se copia al
    // elegirla para no depender de un permiso de content:// que puede revocarse).
    val cancionArchivo: String? = null,
    // Ruta del respaldo en Storage, `canciones/<clienteId>.<ext>`. Se guarda la ruta y no la
    // URL de descarga por el mismo motivo que los resúmenes: una URL permanente dentro del
    // documento vale sin sesión. null = clienta anterior a este campo, o subida que falló;
    // en los dos casos no hay nada que restaurar.
    val cancionRuta: String? = null,
    val cancionInicioSegundos: Int? = null,
    // Resultado denormalizado de RutinaProgressCalculator.denormalizar(), solo para que la
    // web no reimplemente el cálculo. La app **no** lee estos campos: sigue llamando al
    // calculador. Así un valor viejo degrada la web pero no puede corromper nada.
    val ultimoDia: Int? = null,
    val ultimoDiaFecha: String? = null,
    val ultimoDiaEsAncla: Boolean = false,
    // Comodidad de UI: si está desincronizado, la ficha ofrece "Compartir" en vez de
    // "Copiar link". La verdad sobre el acceso vive en la colección accesosWeb.
    val tieneAccesoWeb: Boolean = false,
    // Si la web le muestra la tarjeta "Tu periodo vence en X días". Apagado por defecto: el
    // entrenador lo prende solo para las clientas a las que quiere recordarles el pago.
    val recordatorioPago: Boolean = false,
    // Si la web le muestra el apartado Facturación. Apagado por defecto: sin él, la clienta ve
    // "no tienes acceso a este apartado" (entrenador, 2026-11-26).
    val facturacionWeb: Boolean = false,
    // Cuánto paga al mes, para Facturación en la web. Null: la web usa el monto de su último pago.
    val mensualidad: Double? = null,
    // Llave del entrenador para las notificaciones de la web. Apagada por defecto: solo
    // reciben avisos las clientas que él habilite, además de que ellas den permiso en su
    // teléfono. La función `enviarNotificacion` la vuelve a revisar al enviar.
    val notificacionesWeb: Boolean = false,
    // Qué avisos automáticos le llegan, por llave de [AvisoAutomatico]. Ausente = apagado. Solo
    // salen además con [notificacionesWeb] prendido: esa llave sigue mandando sobre todo.
    val avisosAutomaticos: Map<String, Boolean> = emptyMap(),
    // El entrenador le apagó el aviso "Tu pago fue acreditado" que sale al registrarle un pago
    // (función `alCambiarPago`). Apagado por defecto: le llega. El pago se registra igual.
    val sinAvisoPago: Boolean = false,
    // Entrena por su cuenta, sin venir al gimnasio. Apagado por defecto. Con él la web no le
    // muestra "Hoy no voy a poder ir" y la función `avisarFalta` lo rechaza.
    val entrenaADistancia: Boolean = false,
    // Su gimnasio: id de `sedes/{id}` (ver `docs/sedes/`). Sus kilos de máquina se miden con los
    // factores de esa sede. Null = Focus Novum, el gimnasio base, sin factores.
    val sede: String? = null,
    // El entrenador le quitó "Amigos" en la web (comparar músculos con los demás). Apagado
    // por defecto: tiene acceso. Sin acceso ni ve la lista ni sale en ella.
    val sinAccesoAmigos: Boolean = false,
    // El revive extra (y la llama azul) dado a mano, sin haber llegado a una racha de 30: la
    // excepción de Said, 2026-10-17. Ver `CupoRevivesCalculator.tieneReviveExtra`.
    val reviveExtraOtorgado: Boolean = false,
    // Lo que ella eligió en la web: quién ve sus músculos en Amigos ("todos", "algunos" o
    // "nadie"; con "nadie" tampoco ve a los demás). Null mientras no elija, y entonces no sale.
    // Solo lo escribe la función `elegirMostrarEnAmigos`; aquí se lee para mostrárselo al
    // entrenador. `mostrarEnAmigos` es la primera versión (sí/no), de respaldo.
    val visibilidadAmigos: String? = null,
    val compartirAmigosCon: List<String> = emptyList(),
    val mostrarEnAmigos: Boolean? = null,
    // Cuándo se le revocó el acceso web por última vez. Lo escribe la función
    // `alRevocarAcceso`, nunca la app: las reglas rechazan toda sesión iniciada antes. La
    // ficha lo muestra cuando ya no tiene acceso.
    val accesoRevocadoEn: Timestamp? = null
)

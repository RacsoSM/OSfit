import { collection, doc, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import type { FirestoreError, Timestamp } from "firebase/firestore";
import { db, renovarCredencial } from "./firebase";
import type { PaletaWeb } from "./paleta";
import type { Tirada } from "./tirada";
import { factoresDesdeDoc } from "./sede";
import type { ResumenMensual } from "./resumenMensual";
import type { PlantillaVisible } from "./recomendarRutina";

export interface Ejercicio {
  nombre: string; series: number; repeticiones: string; pesoONota: string;
  /** Los dos ejercicios de una biserie llevan la misma marca ("b1") y van seguidos. */
  biserie?: string;
}
/**
 * Envuelve la lista porque Firestore no admite arreglos anidados: un `Ejercicio[][]` no se
 * puede guardar, un arreglo de mapas sí. Espejo de `VariacionDia` en Kotlin.
 */
export interface VariacionDia { ejercicios: Ejercicio[]; }

export interface DiaRutina {
  nombreDia: string;
  ejercicios: Ejercicio[];
  /**
   * Invariante: exactamente una de las dos listas está llena. Vacía o ausente → manda
   * `ejercicios`, que es el estado de todo lo anterior al 2026-09-15 y de toda plantilla
   * compartida. Opcional por la misma razón que los campos de `Asistencia`: Firestore omite
   * los que nunca se escribieron.
   */
  variaciones?: VariacionDia[];
}
export interface Rutina {
  id: string; nombre: string; dias: DiaRutina[]; reinicioSemanal?: boolean;
  /**
   * Las etiquetas de la plantilla, que Mi rutina copia con lo demás. Aquí solo se lee `cuida`
   * (rodilla B14 a B17, hombro B18 a B21, espalda B22 a B25) para el aviso amarillo por molestia
   * (`cuidaMolestia.ts`).
   */
  etiquetas?: { cuida?: string[] };
}

/**
 * Un ejercicio del banco, `ejercicios/{id}`: el catálogo con el que se ligan por nombre los
 * ejercicios de las rutinas (ver `banco.ts`). Lo carga el entrenador con
 * `functions/scripts/cargarBancoEjercicios.mjs`.
 */
export interface EjercicioBanco {
  id: string;
  nombre: string;
  /** Otras formas de escribirlo ("bulgaras", "split squat"). Opcional: un doc a mano puede no traerlo. */
  alias?: string[];
  /** `cardio`: las máquinas (caminadora, escaladora…); su serie única lleva los minutos en `reps`. */
  tipo: "peso" | "corporal" | "tiempo" | "cardio";
  /** Su grupo en el grid de Registro (ver `grupos.ts`). Opcional: los docs anteriores no lo traen. */
  grupo?: string;
  /** Grupo del SVG (`data-musculo`) → 1 principal, 0.5 secundario. */
  musculos: Record<string, number>;
  /** Ruta en Storage, no URL (como los videos). Ausente o null = todavía sin GIF. */
  gifRuta?: string | null;
  /**
   * Video corto en bucle (`ejercicios/<id>.mp4`), de mejor calidad que el GIF. Opcional: hoy
   * solo algunos lo tienen. Se usa donde el ejercicio se ve en grande; el resto usa el GIF.
   */
  videoRuta?: string | null;
  /** El crédito que piden los dueños del GIF; acompaña a la imagen donde se muestre. */
  atribucion?: string | null;
  /**
   * Sus 8 marcas por sexo para el mapa de fuerza (1RM ÷ peso corporal, o reps en los
   * corporales). Las carga `functions/scripts/cargarEstandares.mjs` desde
   * `docs/estandares-fuerza/`. Opcional: los de tiempo y algunos más no tienen.
   */
  estandares?: Record<Sexo, number[]> | null;
  /**
   * El peso se anota por mancuerna (una sola), como lo piden sus estándares; Registro se lo
   * recuerda. Lo carga el mismo script. Opcional por la razón de siempre.
   */
  pesoPorMancuerna?: boolean;
  /**
   * Los músculos que este ejercicio pinta en el mapa: los de la lista del entrenador
   * (`docs/estandares-fuerza/pintan.json`, 2026-10-27), que solo deja a los básicos decidir el
   * color. Lo carga `cargarEstandares.mjs`. Ausente = pinta todos sus × 1, como antes.
   */
  pinta?: string[] | null;
  /**
   * Los músculos que este ejercicio no pinta nunca, ni de respaldo
   * (`docs/estandares-fuerza/nuncaPintan.json`, 2026-11-16). Lo carga `cargarEstandares.mjs`.
   */
  nuncaPinta?: string[] | null;
  /**
   * Los músculos que pinta solo de respaldo, a quien no hizo ninguno de la lista, y con tope en
   * Avanzado: nunca le da Élite (`docs/estandares-fuerza/respaldo.json`, entrenador, 2026-11-27:
   * el pec deck y el press de pecho en máquina). Lo carga `cargarEstandares.mjs`.
   */
  respaldo?: string[] | null;
  /**
   * Cómo se anota el peso cuando no es lo de siempre, por ejemplo "Ingresa el peso del disco."
   * en las elevaciones frontales, que en el gimnasio se hacen con disco. Registro lo muestra
   * debajo del peso. Opcional por la razón de siempre.
   */
  notaPeso?: string;
}

/** "H" o "M". Gemelo de `Sexo` en `data/model/Sexo.kt`. */
export type Sexo = "H" | "M";

export interface Cliente {
  nombre: string;
  activo: boolean;
  rutinaAsignada: Rutina | null;
  /**
   * Con valor, sigue una plantilla compartida; vacío o ausente, la rutina es suya. Lo único que
   * decide si `pesoPorEjercicio` se aplica.
   */
  plantillaOrigenId?: string;
  /**
   * Sus pesos y notas propios, por nombre de ejercicio normalizado. Opcional por la razón de
   * siempre: Firestore omite los campos que nunca se escribieron.
   */
  pesoPorEjercicio?: Record<string, string>;
  /**
   * La rutina que tenía antes de cambiarse en Mi rutina, para "Regresar a…". Solo una, la
   * inmediata. La escriben `elegirRutina` y `volverARutinaAnterior`.
   */
  rutinaAnterior?: { rutina: Rutina; plantillaOrigenId: string } | null;
  ultimoDia: number | null;
  ultimoDiaFecha: string | null;
  ultimoDiaEsAncla: boolean;
  /**
   * La paleta que el entrenador le eligió desde la app. Opcional: una clienta a la que nunca
   * se le asignó una no tiene el campo, y entonces la página se queda con el morado de :root.
   */
  paletaWeb?: PaletaWeb;
  /**
   * El estilo que ella eligió en Ajustes, guardado en su cuenta por la función `guardarEstilo`.
   * Opcional: quien nunca eligió uno no tiene el campo. `string` y no `IdEstilo` porque puede
   * traer un estilo que ya se quitó; lo filtra `decidirEstiloDeLaCuenta`.
   */
  estiloWeb?: string;
  /**
   * Si el entrenador le prendió la tarjeta "Tu periodo vence en X días". Opcional por la razón
   * de siempre: Firestore omite los campos que nunca se escribieron, y ausente es "no".
   */
  recordatorioPago?: boolean;
  /** Cuándo vence su periodo. Lo escribe la app al registrar un pago; puede no existir. */
  fechaProximoPago?: Timestamp | null;
  /**
   * Si ve el apartado Facturación (entrenador, 2026-11-26). Lo prende o apaga el entrenador
   * desde la app; ausente es "no": ve "no tienes acceso a este apartado".
   */
  facturacionWeb?: boolean;
  /** Cuánto paga al mes. Lo pone el entrenador en la app; ausente, se usa el monto del último pago. */
  mensualidad?: number | null;
  /**
   * Su último pago: fecha (AAAA-MM-DD), monto y hasta cuándo le alcanza. Lo copia la función
   * `alCambiarPago` de sus pagos, que ella no puede leer (traen la nota del entrenador).
   */
  ultimoPago?: { fecha: string; monto: number; vence: string | null } | null;
  /**
   * La llave del entrenador para las notificaciones. Opcional por la razón de siempre:
   * Firestore omite los campos que nunca se escribieron, y ausente es "no habilitada".
   */
  notificacionesWeb?: boolean;
  /**
   * Qué mapa muscular le toca. Lo elige el entrenador en "Editar cliente". Opcional por la
   * razón de siempre; ausente, la ventana Músculos le avisa en vez de adivinar.
   */
  sexo?: Sexo | null;
  /**
   * Su peso corporal en kg: contra él se mide su fuerza en Músculos (1RM ÷ peso). Lo escribe
   * el entrenador en "Editar cliente" o ella misma con `guardarPeso`. Opcional por la razón de
   * siempre; ausente, Músculos le pide anotarlo antes de dejarla pasar.
   */
  peso?: number | null;
  /**
   * Año de nacimiento: el mapa de fuerza ajusta su nivel por edad (`factorEdad`). Lo escribe
   * el entrenador en "Editar cliente". Opcional por la razón de siempre; ausente, no se ajusta.
   */
  anioNacimiento?: number | null;
  /**
   * % de grasa medido y su fecha (AAAA-MM-DD). Con él, el mapa compara contra la masa magra
   * (`pesoParaFuerza`); la medición no caduca, la fecha es solo informativa. Los escribe el entrenador en "Editar
   * cliente". Opcionales por la razón de siempre.
   */
  porcentajeGrasa?: number | null;
  grasaFecha?: string | null;
  /**
   * Entrena por su cuenta, sin venir al gimnasio. Lo prende el entrenador en la app; ausente es
   * "no". Con él no ve "Hoy no voy a poder ir".
   */
  entrenaADistancia?: boolean;
  /**
   * Su gimnasio (`sedes/{id}`, ver `sede.ts`): sus kilos de máquina se miden con los factores de
   * esa sede. Lo asigna el entrenador en la app; ausente es Focus Novum, sin factores.
   */
  sede?: string | null;
  /** El entrenador le quitó Amigos desde la app. Ausente es "tiene acceso". */
  sinAccesoAmigos?: boolean;
  /**
   * El revive extra (y la llama azul) dado a mano por el entrenador, sin haber llegado a una
   * racha de 30. Solo lo escribe él (`firestore.rules`). Ver `tieneReviveExtra` en `cupo.ts`.
   */
  reviveExtraOtorgado?: boolean;
  /**
   * Primera versión de la elección de Amigos (sí/no). Se lee como "todos"/"nadie" mientras no
   * haya `visibilidadAmigos`.
   */
  mostrarEnAmigos?: boolean;
  /**
   * Quién ve sus músculos en Amigos. Lo elige ella la primera vez que entra
   * (`elegirMostrarEnAmigos`); ausente es "todavía no elige", y mientras tanto no sale ni ve.
   */
  visibilidadAmigos?: ModoAmigos;
  /** Con "algunos": los ids de las clientas que sí la ven. */
  compartirAmigosCon?: string[];
  /**
   * Administrador de Amigos: ve a todos, sin importar lo que eligieron (hoy solo el perfil de
   * Said). Se pone a mano en Firestore; ausente es "no".
   */
  adminAmigos?: boolean;
  /**
   * Ve Mi espacio mientras se prueba (backlog 2, punto 29): hoy solo el perfil del entrenador.
   * Se pone a mano en Firestore; ausente es "no".
   */
  pruebasEspacio?: boolean;
  /**
   * Ve Mi rutina mientras se prueba (entrenador, 2026-12-03): hoy solo el perfil de Oscar Said.
   * Se pone a mano en Firestore; ausente es "no".
   */
  pruebasMiRutina?: boolean;
  /**
   * Enciende la ventana emergente "Es momento de renovar tu rutina" (entrenador, 2026-12-12): el
   * id de la campaña, por ejemplo "2026-12". Sale una vez por campaña y por teléfono. Se pone a
   * mano en Firestore; ausente es "no".
   */
  avisoCambioRutina?: string;
  /**
   * Ve la ventana Administrador (entrenador, 2026-12-03): hoy solo el perfil de Oscar Said.
   * Se pone a mano en Firestore; ausente es "no". `datosAdministrador` lo vuelve a revisar.
   */
  esAdministrador?: boolean;
  /**
   * Es el perfil de demostración al que entra quien abre el link sin código: ve pocas
   * ventanas y no puede guardar nada (las funciones se lo niegan).
   */
  esInvitada?: boolean;
  /**
   * La semana del ciclo de RPE que eligió ella misma (`cambiarSemana`): esa semana (su lunes) es
   * la `semana` elegida y de ahí el ciclo sigue contando. Ausente = el ciclo de siempre.
   */
  cicloAjuste?: { semana: number; lunes: string } | null;
}

/** GEMELO: `ModoAmigos` de `functions/src/comparar.ts`. Con "nadie" tampoco ve a los demás. */
export type ModoAmigos = "todos" | "algunos" | "nadie";

export interface Asistencia {
  fecha: string;
  asistio: boolean;
  justificada: boolean;
  /** "registro": la marcó la web al empezar un entrenamiento. Ausente: el entrenador. */
  marcadaDesde?: string;
  /**
   * La justificó el cliente desde la web. Solo estas gastan su cupo mensual.
   *
   * Opcional a propósito: Firestore omite los campos que nunca se escribieron, así que
   * toda asistencia anterior a esta etapa llega sin él. Ver el commit bf5463c.
   */
  justificadaPorCliente?: boolean;
  /**
   * La justificó el cliente ganando la ruleta. Deliberadamente SEPARADA de
   * `justificadaPorCliente`: si compartieran bandera, `gastadosEnElMes` contaría el premio
   * como un revive usado y el premio se cobraría a sí mismo.
   *
   * Opcional por la razón de siempre: Firestore omite los campos que nunca se escribieron.
   */
  ganadaEnRuleta?: boolean;
  /**
   * Opcional por la misma razon que `justificadaPorCliente`: las asistencias anteriores al
   * cronometro (commit 473220e) nunca lo escribieron y llegan sin el campo.
   */
  duracionMinutos?: number | null;
  /**
   * Qué variación del día se hizo. Opcional por la misma razón que los dos de arriba: nada
   * anterior al 2026-09-15 la escribió, así que llega `undefined` y no `null`. Vale 0, que es
   * lo correcto: cuando esas asistencias se guardaron no había variaciones que preservar.
   */
  variacionRealizada?: number | null;
  diaRutinaRealizado?: number | null;
}

/**
 * Adónde van los fallos de los listeners.
 *
 * Ninguno tenía manejador de error, y eso fue un agujero caro: `onSnapshot` se queda callado
 * cuando el servidor le dice que no, así que un listener podía morirse —reglas, red, el caché
 * local roto— sin que la página se enterara. Con el del cliente muerto y los demás vivos, la
 * pantalla decía "No encontramos tus datos" para siempre, que suena a que la clienta no
 * existe cuando lo que pasó fue que la lectura falló.
 *
 * Es un solo punto de reporte y no un parámetro por observador porque quien lo escucha es
 * uno solo: la pantalla, que solo necesita saber que algo falló y qué dijo Firestore.
 */
let reportarFallo: (origen: string, error: FirestoreError) => void = () => {};
let reportarVuelta: (origen: string) => void = () => {};

export function alFallarDatos(escucha: (origen: string, error: FirestoreError) => void): void {
  reportarFallo = escucha;
}

let reportarPerdida: () => void = () => {};

/**
 * El acceso se perdió de verdad: denegado, y ni renovando ni canjeando otra vez se recupera.
 * Es el entrenador que lo revocó. La pantalla pone el candado; los listeners dejan de
 * insistir.
 */
export function alPerderAcceso(escucha: () => void): void {
  reportarPerdida = escucha;
}

/** El otro lado: un listener que se había caído y volvió. La pantalla borra su error. */
export function alVolverDatos(escucha: (origen: string) => void): void {
  reportarVuelta = escucha;
}

/**
 * Un listener que se vuelve a parar cuando se cae.
 *
 * `onSnapshot` es terminal: al primer error se muere y no vuelve nunca. Eso convierte
 * cualquier tropiezo de medio segundo en una página rota hasta que la clienta recargue, y el
 * tropiezo existe: al arrancar, la sesión recién canjeada tarda en llegarle al cliente de
 * Firestore, así que las primeras lecturas pueden salir sin credencial y volver como
 * `permission-denied`. Visto en un iPhone: el documento del cliente denegado, con su regla de
 * una línea, mientras la sesión estaba perfectamente viva.
 *
 * Reintenta cuatro veces, separándolas cada vez más, y reporta cada caída para que la
 * pantalla pueda decir qué pasó. Si vuelve, avisa que volvió. Después de eso se rinde: si la
 * regla de verdad deniega, reintentar para siempre no la va a convencer.
 */
function escuchar(
  origen: string,
  suscribir: (alLlegar: () => void, alFallar: (e: FirestoreError) => void) => () => void
): () => void {
  let intentos = 0;
  let vivo = true;
  let cancelar = () => {};
  const conectar = (): void => {
    cancelar = suscribir(
      () => reportarVuelta(origen),
      (error) => {
        reportarFallo(origen, error);
        if (!vivo || intentos >= 4) return;
        intentos += 1;
        // Un permiso denegado no se arregla insistiendo con la misma credencial: o está
        // vencida, o nunca llegó. Se renueva antes de volver a colgarse, y solo el primer
        // reintento paga ese viaje —si con credencial nueva sigue denegado, el problema es
        // la regla y no el token.
        const listo =
          error.code === "permission-denied" && intentos === 1
            ? renovarCredencial()
            : Promise.resolve("lista");
        listo.then((estado) => {
          // Sin acceso: revocado. Insistir no lo va a cambiar.
          if (estado === "sin-acceso") {
            vivo = false;
            reportarPerdida();
            return;
          }
          setTimeout(() => vivo && conectar(), 400 * intentos);
        });
      }
    );
  };
  conectar();
  return () => {
    vivo = false;
    cancelar();
  };
}

/**
 * `delServidor` dice si el documento viene del servidor o del caché de IndexedDB (ver
 * `firebase.ts`). Casi nadie lo necesita; el estilo sí: un caché viejo sin `estiloWeb` no
 * prueba que la cuenta no tenga estilo.
 */
export function observarCliente(
  clienteId: string,
  alCambiar: (c: Cliente | null, delServidor: boolean) => void
) {
  return escuchar("cliente", (alLlegar, alFallar) =>
    onSnapshot(
      doc(db, "clientes", clienteId),
      (snap) => {
        // Sin red y sin copia en el teléfono (la primera visita, mientras se prueba la señal:
        // ver `arrancar` en `main.ts`), el documento "no existe" solo porque todavía no se trajo.
        // Eso no es "no encontramos tus datos": se espera al servidor con el esqueleto puesto.
        if (!snap.exists() && snap.metadata.fromCache) return;
        alLlegar();
        alCambiar(snap.exists() ? (snap.data() as Cliente) : null, !snap.metadata.fromCache);
      },
      alFallar
    )
  );
}

/**
 * Qué ejercicios salen en cada grupo del grid de Registro, en orden: `configEjercicios/grupos`.
 * Lo edita el entrenador desde la app. Un grupo ausente usa los del banco (ver `grupos.ts`).
 */
export interface ConfigGrupos { porGrupo?: Record<string, string[]>; }

/** La configuración de grupos, o null si el entrenador todavía no configura ninguno. */
export function observarConfigGrupos(alCambiar: (c: ConfigGrupos | null) => void) {
  return escuchar("configGrupos", (alLlegar, alFallar) =>
    onSnapshot(
      doc(db, "configEjercicios", "grupos"),
      (snap) => {
        alLlegar();
        alCambiar(snap.exists() ? (snap.data() as ConfigGrupos) : null);
      },
      alFallar
    )
  );
}

/**
 * Los factores de su sede (`sedes/{id}`, ver `sede.ts`): cuánto vale 1 kg de cada máquina de su
 * gimnasio en Focus Novum. Vacío si la sede no existe.
 */
export function observarSede(sedeId: string, alCambiar: (factores: Record<string, number>) => void) {
  return escuchar("sede", (alLlegar, alFallar) =>
    onSnapshot(
      doc(db, "sedes", sedeId),
      (snap) => {
        alLlegar();
        alCambiar(factoresDesdeDoc(snap.data()));
      },
      alFallar
    )
  );
}

/**
 * Una serie como la guarda `registrarSesion`. En los de tiempo, `reps` son segundos.
 * `caidas` son las bajadas de un dropset, hechas sin descanso después de la serie: cuentan para
 * el volumen pero no para la fuerza (decisión del entrenador, 2026-10-15), que solo lee
 * `reps` y `peso`. Ausente en una serie normal.
 */
export interface SerieSesion {
  reps: number;
  peso: number | null;
  caidas?: { reps: number; peso: number | null }[];
  /** Serie de calentamiento: se guarda y se ve, pero no cuenta para la fuerza ni las estadísticas. */
  calentamiento?: true;
  /** Solo en cardio (`reps` son los minutos): lo que marcó la máquina. Opcionales. */
  inclinacion?: number;
  velocidad?: number;
  /** Solo en Indoor (`indoor.ts`): con qué coach y qué tanto se cansó, del 1 al 10. */
  coach?: string;
  cansancio?: number;
}

/**
 * Lo que registró en un entrenamiento: `clientes/{cid}/sesiones/{id}`. Lo escribe solo la
 * función `registrarSesion`; `nombre` es copia del banco al momento de guardar.
 */
export interface Sesion {
  id: string;
  fecha: string;
  /** Cuándo la terminó (al guardar). */
  creada?: Timestamp | null;
  /** Cuándo tocó "Iniciar entrenamiento". Opcional: las primeras sesiones no la tienen. */
  iniciada?: Timestamp | null;
  origen: "manual" | "guiado";
  /**
   * `biserie`: los dos ejercicios de una biserie (alternados sin descanso) llevan la misma
   * marca y van juntos, el A primero. Ausente en un ejercicio suelto.
   */
  ejercicios: { ejercicioId: string; nombre: string; series: SerieSesion[]; biserie?: string }[];
}

/**
 * Sus últimas sesiones, de la más nueva a la más vieja. Con 140 (20 semanas a diario) alcanza
 * para el historial, para prellenar lo que hizo la última vez y para las 20 semanas del mapa de
 * fuerza (`fuerzaPorMusculo`): solo quien entrene más de una vez al día se quedaría sin sus
 * primeras semanas.
 */
export function observarSesiones(clienteId: string, alCambiar: (s: Sesion[]) => void) {
  const consulta = query(
    collection(db, "clientes", clienteId, "sesiones"),
    orderBy("creada", "desc"),
    limit(140)
  );
  return escuchar("sesiones", (alLlegar, alFallar) =>
    onSnapshot(
      consulta,
      (snap) => {
        alLlegar();
        alCambiar(snap.docs.map((d) => ({ ...(d.data() as Omit<Sesion, "id">), id: d.id })));
      },
      alFallar
    )
  );
}

/**
 * Todo su historial, para Estadísticas (backlog 2, punto 22). Aparte de `observarSesiones` y
 * solo al abrir esa ventana: las demás pantallas abren con las últimas 60 y no pagan cientos
 * de lecturas en cada apertura. Después de la primera carga solo cuestan los cambios.
 */
export function observarHistorial(clienteId: string, alCambiar: (s: Sesion[]) => void) {
  const consulta = query(collection(db, "clientes", clienteId, "sesiones"), orderBy("creada", "desc"));
  return escuchar("historial", (alLlegar, alFallar) =>
    onSnapshot(
      consulta,
      (snap) => {
        alLlegar();
        alCambiar(snap.docs.map((d) => ({ ...(d.data() as Omit<Sesion, "id">), id: d.id })));
      },
      alFallar
    )
  );
}

/**
 * Un mes cerrado tal como lo guardó `cerrarMes`. `generado` es la hora del servidor al
 * congelarlo; solo informativo.
 */
/**
 * Una notificación que se le mandó, del buzón (`clientes/{id}/buzon/{idAviso}`). La escribe
 * `enviarNotificacion` al mandar el aviso; `fecha` es la de creación del aviso (null un
 * instante, mientras el servidor la pone).
 */
export interface EntradaBuzon {
  id: string;
  titulo: string;
  texto: string;
  fecha: Timestamp | null;
  abrir?: { ventana: string; mes?: string };
}

/** Su buzón, del aviso más nuevo al más viejo. Cien de sobra: es un aviso de vez en cuando. */
export function observarBuzon(clienteId: string, alCambiar: (b: EntradaBuzon[]) => void) {
  const consulta = query(collection(db, "clientes", clienteId, "buzon"), orderBy("fecha", "desc"), limit(100));
  return escuchar("buzon", (alLlegar, alFallar) =>
    onSnapshot(
      consulta,
      (snap) => {
        alLlegar();
        alCambiar(snap.docs.map((d) => {
          const x = d.data({ serverTimestamps: "estimate" }) as Omit<EntradaBuzon, "id">;
          return { ...x, id: d.id, titulo: x.titulo ?? "OSfit", texto: x.texto ?? "", fecha: x.fecha ?? null };
        }));
      },
      alFallar
    )
  );
}

export type ResumenMensualGuardado = ResumenMensual & { generado?: Timestamp | null };

/**
 * Sus meses cerrados (`clientes/{cid}/resumenesMensuales`), para Resumen mensual. Solo al abrir
 * esa ventana, como el historial: son documentos chicos, uno por mes con actividad, y después
 * de la primera carga solo cuestan los cambios.
 */
export function observarResumenesMensuales(clienteId: string, alCambiar: (r: ResumenMensualGuardado[]) => void) {
  return escuchar("resumenesMensuales", (alLlegar, alFallar) =>
    onSnapshot(
      collection(db, "clientes", clienteId, "resumenesMensuales"),
      (snap) => {
        alLlegar();
        alCambiar(snap.docs.map((d) => ({ ...(d.data() as ResumenMensualGuardado), mes: d.id })));
      },
      alFallar
    )
  );
}

/**
 * Las plantillas que el entrenador marcó "Mostrar en Mi rutina". El filtro no es opcional: las
 * reglas solo le dejan leer esas, y validan la consulta entera, no documento por documento. Se
 * piden al abrir la ventana, como el historial.
 */
export function observarPlantillasVisibles(alCambiar: (p: PlantillaVisible[]) => void) {
  const consulta = query(collection(db, "rutinas"), where("visibleClientes", "==", true));
  return escuchar("plantillasVisibles", (alLlegar, alFallar) =>
    onSnapshot(
      consulta,
      (snap) => {
        alLlegar();
        alCambiar(snap.docs.map((d) => {
          const x = d.data() as Omit<PlantillaVisible, "id">;
          return { ...x, id: d.id, nombre: x.nombre ?? "", dias: x.dias ?? [] };
        }));
      },
      alFallar
    )
  );
}

/**
 * El banco completo. Son menos de cien documentos y casi nunca cambian: con el caché en
 * IndexedDB de `firebase.ts`, desde la segunda visita sale del teléfono sin gastar lecturas.
 */
export function observarBanco(alCambiar: (b: EjercicioBanco[]) => void) {
  return escuchar("banco", (alLlegar, alFallar) =>
    onSnapshot(
      collection(db, "ejercicios"),
      (snap) => {
        alLlegar();
        alCambiar(snap.docs.map((d) => ({ ...(d.data() as Omit<EjercicioBanco, "id">), id: d.id })));
      },
      alFallar
    )
  );
}

/**
 * La query filtra por clienteId porque las reglas validan documento por documento: sin el
 * filtro, Firestore rechaza la consulta entera en vez de devolver solo lo permitido.
 */
/**
 * Todas sus caritas de "¿Cómo llegas hoy?", por fecha (`estadoDia.ts`): la de hoy ajusta el peso
 * sugerido, las de la semana corrigen su sugerencia de RPE y todas salen en su historial. Las
 * escribe solo la función `guardarEstadoDia`. Son una por día que entrena: pocas lecturas.
 */
export function observarEstadosDia(clienteId: string, alCambiar: (e: Record<string, string>) => void) {
  const consulta = query(collection(db, "estadosDia"), where("clienteId", "==", clienteId));
  return escuchar("estadosDia", (alLlegar, alFallar) =>
    onSnapshot(
      consulta,
      (snap) => {
        alLlegar();
        const e: Record<string, string> = {};
        for (const d of snap.docs) {
          const fecha = d.get("fecha"), estado = d.get("estado");
          if (typeof fecha === "string" && typeof estado === "string") e[fecha] = estado;
        }
        alCambiar(e);
      },
      alFallar
    )
  );
}

/**
 * Sus calificaciones de "¿Qué tan pesado estuvo tu entrenamiento?" (1 a 10), por id de sesión:
 * el RPE que reportó, para compararlo con el objetivo de la semana (`ciclo.ts`). Las escribe
 * solo la función `guardarEsfuerzo`; ella las lee. Las últimas 40 bastan: se usan las de esta
 * semana.
 */
export function observarEsfuerzos(clienteId: string, alCambiar: (e: Record<string, number>) => void) {
  const consulta = query(collection(db, "clientes", clienteId, "esfuerzos"), orderBy("actualizado", "desc"), limit(40));
  return escuchar("esfuerzos", (alLlegar, alFallar) =>
    onSnapshot(
      consulta,
      (snap) => {
        alLlegar();
        const e: Record<string, number> = {};
        for (const d of snap.docs) {
          const v = d.get("esfuerzo");
          if (typeof v === "number") e[d.id] = v;
        }
        alCambiar(e);
      },
      alFallar
    )
  );
}

/** Cómo pagar (`configFacturacion/datos`): los mismos datos para todas, renglón por renglón. */
export interface ConfigFacturacion { lineas: { etiqueta: string; valor: string }[]; nota?: string }

export function observarConfigFacturacion(alCambiar: (c: ConfigFacturacion | null) => void) {
  return escuchar("configFacturacion", (alLlegar, alFallar) =>
    onSnapshot(
      doc(db, "configFacturacion", "datos"),
      (snap) => {
        alLlegar();
        const d = snap.data() as Partial<ConfigFacturacion> | undefined;
        const lineas = Array.isArray(d?.lineas)
          ? d.lineas.filter((l): l is { etiqueta: string; valor: string } =>
              typeof l?.etiqueta === "string" && typeof l?.valor === "string")
          : [];
        alCambiar(lineas.length > 0 ? { lineas, nota: typeof d?.nota === "string" ? d.nota : undefined } : null);
      },
      alFallar
    )
  );
}

export function observarAsistencias(clienteId: string, alCambiar: (a: Asistencia[]) => void) {
  const consulta = query(collection(db, "asistencias"), where("clienteId", "==", clienteId));
  return escuchar("asistencias", (alLlegar, alFallar) =>
    onSnapshot(
      consulta,
      (snap) => {
        alLlegar();
        alCambiar(snap.docs.map((d) => d.data() as Asistencia));
      },
      alFallar
    )
  );
}

/**
 * Si el cliente ya avisó que hoy no viene. Se observa en vez de guardarse solo en memoria
 * para que el botón siga escondido si recarga la página o la abre en otro dispositivo: el
 * aviso es del día, no de la pestaña.
 */
export function observarAvisoFalta(
  clienteId: string,
  hoy: string,
  alCambiar: (yaAviso: boolean) => void
) {
  return escuchar("avisoFalta", (alLlegar, alFallar) =>
    onSnapshot(
      doc(db, "avisosFalta", `${clienteId}_${hoy}`),
      (snap) => {
        alLlegar();
        alCambiar(snap.exists());
      },
      alFallar
    )
  );
}

/**
 * Lo que ya se le otorgó, no el catálogo: el catálogo es solo del entrenador y ahí vive la
 * imagen original. Por eso `imagenUrl` viaja copiada dentro de cada otorgada, igual que el
 * nombre, y es opcional: lo otorgado antes de que existieran las insignias llega sin campo.
 */
export interface MedallaOtorgada {
  rangoInicio: string;
  medallaId: string;
  nombreMedalla: string;
  encabezadoRango: string;
  fueAjustadaManualmente: boolean;
  imagenUrl?: string | null;
}

export interface LogroPersonalOtorgado {
  id: string;
  rangoInicio: string;
  logroId: string;
  nombreLogro: string;
  mensaje: string;
  encabezadoRango: string;
  orden: number;
  imagenUrl?: string | null;
}

/**
 * El video de resumen de una quincena. Guarda la RUTA en Storage, no la URL: a diferencia
 * de las insignias, el video es personal, así que la URL de descarga se pide al SDK recién
 * al pintar (ver `tarjetaVideos`), y solo la sesión de esa clienta puede pedirla.
 */
export interface VideoResumen {
  rangoInicio: string;
  encabezadoRango: string;
  rutaStorage: string;
  duracionSegundos: number;
}

export function observarVideos(clienteId: string, alCambiar: (v: VideoResumen[]) => void) {
  return escuchar("videos", (alLlegar, alFallar) =>
    onSnapshot(
      collection(db, "clientes", clienteId, "videos"),
      (snap) => {
        alLlegar();
        alCambiar(snap.docs.map((d) => d.data() as VideoResumen));
      },
      alFallar
    )
  );
}

export function observarMedallas(clienteId: string, alCambiar: (m: MedallaOtorgada[]) => void) {
  return escuchar("medallas", (alLlegar, alFallar) =>
    onSnapshot(
      collection(db, "clientes", clienteId, "medallas"),
      (snap) => {
        alLlegar();
        alCambiar(snap.docs.map((d) => d.data() as MedallaOtorgada));
      },
      alFallar
    )
  );
}

export function observarLogrosPersonales(
  clienteId: string,
  alCambiar: (l: LogroPersonalOtorgado[]) => void
) {
  return escuchar("logrosPersonales", (alLlegar, alFallar) =>
    onSnapshot(
      collection(db, "clientes", clienteId, "logrosPersonales"),
      (snap) => {
        alLlegar();
        // El id no se guarda dentro del documento; se rellena al leer, como en la app.
        alCambiar(snap.docs.map((d) => ({ ...(d.data() as LogroPersonalOtorgado), id: d.id })));
      },
      alFallar
    )
  );
}

/**
 * La tirada de ruleta de un mes, o `null` si no jugó. Se observa para dos cosas: saber si ya
 * gastó su tirada de este mes, y saber si el mes pasado perdió (lo que le quita un revive).
 *
 * Lo normal es que el documento NO exista: casi nadie juega. Por eso la regla de `ruletas`
 * autoriza por el id del documento y no por `resource.data` — ver entrada 23 de
 * `docs/backlog.md`, donde esto mismo llenaba la consola de `permission-denied` en
 * `avisosFalta` y mataba el listener en cada carga.
 */
export function observarTirada(
  clienteId: string,
  mes: string,
  alCambiar: (t: Tirada | null) => void
) {
  return onSnapshot(doc(db, "ruletas", `${clienteId}_${mes}`), (snap) => {
    alCambiar(snap.exists() ? (snap.data() as Tirada) : null);
  });
}

/**
 * Lo que devuelve la función `obtenerRanking`. GEMELO de los tipos de
 * `functions/src/ranking.ts`: son proyectos npm separados y no se importan entre sí.
 */
export interface FilaRanking {
  puesto: number;
  nombre: string;
  racha: number;
  esTuyo: boolean;
  /** Alguna vez llegó a una racha de 30: su llama va azul. Opcional: un servidor viejo no la manda. */
  llamaAzul?: boolean;
}

export interface Ranking {
  /** Solo clientes activos. */
  actual: FilaRanking[];
  /** Todos, activos e inactivos. */
  historica: FilaRanking[];
}

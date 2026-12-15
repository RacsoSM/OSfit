import type { HistorialRobos, ListaRobos, ResultadoRobo } from "./ui/robosArcade";
import type { RanuraAspecto } from "./aspectosArcade";
import type { EnvioPartida, RespuestaPartida, TablaDiscos } from "./ui/juegoDiscos";
import { httpsCallable, type HttpsCallableResult } from "firebase/functions";
import type { Candidato, EleccionAmigos, PersonaComparar } from "./ui/comparar";
import { functions } from "./firebase";
import type { Ranking } from "./datos";
import type { DatosBatalla } from "./batalla";
import type { Envio } from "./registro";
import type { EnvioRutinaPropia } from "./ui/armarRutina";
import { avisarBloqueo, errorSinDatos, modoSinDatos } from "./sinDatos";
import type { CodigoWhatsapp, EstadoWhatsapp } from "./ui/botWhatsapp";

/**
 * Las llamadas a funciones que puede hacer el cliente: las escrituras y la lectura del
 * ranking. Nadie más llama a `httpsCallable`: el día que cambie la firma de una función hay
 * un solo sitio que tocar, y la página nunca escribe en Firestore por su cuenta — las reglas
 * la dejan en solo lectura a propósito.
 */

/**
 * Una función del servidor que, con el modo sin datos puesto (`sinDatos.ts`), falla al
 * instante como sin red en vez de salir a internet. Al ser el único sitio que llama a
 * `httpsCallable`, basta con revisarlo aquí para que ninguna acción gaste datos.
 *
 * `deFondo`: la llama la página sola, no un toque de la clienta. Esas no le ofrecen apagar el
 * modo: sería una franja que sale sin que ella haya hecho nada.
 */
function llamable<A, R>(nombre: string, deFondo = false): (datos: A) => Promise<HttpsCallableResult<R>> {
  const llamar = httpsCallable<A, R>(functions, nombre);
  return (datos) => {
    if (!modoSinDatos()) return llamar(datos);
    if (!deFondo) avisarBloqueo();
    return Promise.reject(errorSinDatos());
  };
}

/**
 * De fondo: el cambio de día se guarda en el teléfono y se manda cuando hay señal
 * (`cambioDia.ts`), así que con el modo sin datos no hay nada que avisar: se manda al quitarlo.
 */
export const cambiarDia = llamable<
  { diaIndex: number; fecha: string; motivo?: string },
  { ok: true; diaIndex: number }
>("cambiarDia", true);

/** Cambiar en qué semana del bloque del ciclo de RPE va (`ciclo.ts`, `ui/rpe.ts`). */
export const cambiarSemana = llamable<{ semana: number; desde: number }, { ok: true; semana: number; lunes: string }>("cambiarSemana");

/** `comodin`: sin cupo del mes, pagar con un comodín extra de la tienda del Arcade. */
export const revivirRacha = llamable<
  { fecha: string; comodin?: boolean },
  { ok: true; disponibles: number; comodines?: number }
>("revivirRacha");

/**
 * Avisar que hoy no se puede. No lleva argumentos: la fecha la pone el servidor, porque el
 * aviso es siempre sobre hoy.
 */
export const avisarFalta = llamable<
  Record<string, never>,
  { ok: true; fecha: string }
>("avisarFalta");

/**
 * La ruleta. Manda el color apostado y recibe en cuál cayó.
 *
 * El servidor decide el resultado: acá no hay ni un `Math.random()` que valga, porque un
 * sorteo hecho en el navegador se gana siempre desde la consola.
 */
export const jugarRuleta = llamable<
  { color: string },
  { gano: boolean; color: string }
>("jugarRuleta");

/**
 * El estilo elegido en Ajustes, para que la clienta lo vea igual en cualquier teléfono. El
 * servidor lo valida contra su catálogo y lo escribe en su documento como `estiloWeb`.
 *
 * `deFondo`: si falla o está en modo sin datos, no interrumpe con el aviso de sin datos (el
 * estilo igual quedó en `localStorage`).
 */
export const guardarEstilo = llamable<
  { estilo: string },
  { ok: true; estilo: string }
>("guardarEstilo", true);

/**
 * El ranking de rachas. Es una lectura, pero pasa por una función porque necesita las
 * asistencias de todos, y las reglas solo le dejan al cliente leer las suyas.
 */
export const obtenerRanking = llamable<Record<string, never>, Ranking>("obtenerRanking");

/**
 * Amigos: todas las que tienen algún músculo con rango, con su nivel por músculo. Lo arma
 * el servidor porque cada clienta solo puede leer sus propias sesiones.
 */
export const compararMusculos = llamable<Record<string, never>, { personas: PersonaComparar[]; candidatos: Candidato[] }>("compararMusculos");

/** Amigos: quién ve sus músculos. `con` solo con "algunos": los ids de las escogidas. */
export const elegirMostrarEnAmigos = llamable<EleccionAmigos, { ok: true }>("elegirMostrarEnAmigos");

/** Batalla en Amigos: las mejores series de las dos en los ejercicios que tienen en común. */
export const batallaAmigos = llamable<{ nombre: string }, DatosBatalla>("batallaAmigos");

/**
 * Guarda el token de notificaciones de este teléfono. Si el entrenador no la habilitó, el
 * servidor responde `failed-precondition` y no guarda nada.
 */
export const registrarDispositivo = llamable<
  { token: string; plataforma: "ios" | "android" | "otro" },
  { ok: true }
>("registrarDispositivo", true);

/**
 * Anota que la página se abrió, con el teléfono, para las "Últimas entradas" de la ficha del
 * entrenador. La página no la espera ni se entera si falla.
 */
export const registrarEntrada = llamable<
  { plataforma: "ios" | "android" | "otro" },
  { ok: true }
>("registrarEntrada", true);

/**
 * Guarda lo que anotó en Registro. El servidor valida contra el banco y pone la fecha; el id
 * viene del borrador, así que reintentar después de un error no duplica la sesión.
 */
export const registrarSesion = llamable<Envio, { ok: true; id: string; fecha: string }>("registrarSesion", true);

/**
 * Marca su asistencia de hoy al iniciar un entrenamiento en Registro, para que el entrenador
 * la vea en su app. La página no la espera; si falla (sin internet), la marca `registrarSesion`
 * cuando llegue el entrenamiento.
 */
/** La copia del entrenamiento abierto (`respaldoEntrenamiento.ts`). De fondo: se reintenta solo. */
export const respaldarEntrenamiento = llamable<import("./respaldoEntrenamiento").Respaldo, { ok: true }>("respaldarEntrenamiento", true);
export const marcarAsistencia = llamable<Record<string, never>, { ok: true; marcada: boolean }>("marcarAsistencia", true);

/** Corrige un entrenamiento ya guardado; conserva su fecha y sus horas. */
export const editarSesion = llamable<Envio, { ok: true; id: string }>("editarSesion");

/** Borra un entrenamiento de su historial. */
export const borrarSesion = llamable<{ id: string }, { ok: true; id: string }>("borrarSesion");

/** Su peso corporal en kg, para Músculos. El servidor rechaza lo que no sea de 25 a 300 kg. */
export const guardarPeso = llamable<{ peso: number }, { ok: true; peso: number }>("guardarPeso");

/** Quejas y sugerencias: le llega al entrenador como notificación (`functions/src/sugerencias.ts`). */
export const enviarSugerencia = llamable<{ texto: string }, { ok: true }>("enviarSugerencia");

/** Bot WhatsApp: si ya ligó su número, y el código para ligarlo (`registroVozFunciones.ts`). */
export const miWhatsapp = llamable<Record<string, never>, EstadoWhatsapp>("miWhatsapp", true);
export const codigoWhatsapp = llamable<Record<string, never>, CodigoWhatsapp>("codigoWhatsapp");

/** "¿Qué tan pesado estuvo tu entrenamiento?" (1 a 10) de una sesión (`functions/src/esfuerzo.ts`). */
export const guardarEsfuerzo = llamable<{ sesionId: string; esfuerzo: number }, { ok: true }>("guardarEsfuerzo");
/** "¿Cómo llegas hoy?" (`estadoDia.ts`). De fondo: sin datos se queda apuntada y se manda después. */
export const guardarEstadoDia = llamable<{ fecha: string; estado: "cansado" | "normal" | "energia" }, { ok: true }>("guardarEstadoDia", true);

/** Torre de discos: guarda la partida (el servidor revisa que sea posible) y devuelve la tabla. */
export const guardarPartidaDiscos = llamable<EnvioPartida, RespuestaPartida>("guardarPartidaDiscos");

/** Kettlebell Bird: guarda la partida y devuelve su tabla (`functions/src/juegoDiscos.ts`). */
export const guardarPartidaKettlebell = llamable<EnvioPartida, RespuestaPartida>("guardarPartidaKettlebell");

/** Box Jump: guarda la partida (metros) y devuelve su tabla. */
export const guardarPartidaBoxJump = llamable<EnvioPartida, RespuestaPartida>("guardarPartidaBoxJump");

/** La tabla de puntuaciones de Box Jump. */
export const tablaBoxJump = llamable<Record<string, never>, TablaDiscos>("tablaBoxJump");

/** Correle pa: guarda la partida (metros + batidos) y devuelve su tabla. */
export const guardarPartidaPesaRun = llamable<EnvioPartida, RespuestaPartida>("guardarPartidaPesaRun");

/** La tabla de puntuaciones de Correle pa. */
export const tablaPesaRun = llamable<Record<string, never>, TablaDiscos>("tablaPesaRun");

/** Turbo Shake: guarda la partida (metros + scoops) y devuelve su tabla. */
export const guardarPartidaTurboShake = llamable<EnvioPartida, RespuestaPartida>("guardarPartidaTurboShake");

/** La tabla de puntuaciones de Turbo Shake. */
export const tablaTurboShake = llamable<Record<string, never>, TablaDiscos>("tablaTurboShake");

/** Hit It: guarda el nivel que pasó (el servidor revisa que sea posible y paga los jefes). */
export const guardarPartidaHitIt = llamable<EnvioPartida, RespuestaPartida>("guardarPartidaHitIt");

/** Hit It: avisa que se venció a un jefe; la primera vez da su cuchillo. */
export const jefeVencidoHitIt = llamable<{ jefe: string; nivel: number }, { nuevo: boolean; cuchillo: string | null; vencidos?: string[] }>("jefeVencidoHitIt");

/** La tabla de puntuaciones de Hit It (nivel más alto). */
export const tablaHitIt = llamable<Record<string, never>, TablaDiscos>("tablaHitIt");

/** Reclama al instante una moneda o vida extra encontrada en una partida del Arcade. */
export const reclamarPremioPartida = llamable<{ tipo: "moneda" | "vida" }, { ok: boolean }>("reclamarPremioPartida");

/** La tabla de puntuaciones de Kettlebell Bird. */
export const tablaKettlebell = llamable<Record<string, never>, TablaDiscos>("tablaKettlebell");

/** La tabla de puntuaciones de Torre de discos: este mes y la histórica. */
export const tablaDiscos = llamable<Record<string, never>, TablaDiscos>("tablaDiscos");

/** Lo de Mi espacio que guarda el servidor: saldo, inventario, acomodo y precios de la tienda. */
export interface EstadoEspacio {
  saldo: number;
  infinitas: boolean;
  inventario: Record<string, number>;
  colocados: { item: string; i: number; j: number }[];
  suelo: string | null;
  ambiente: string | null;
  mascotas: string[];
  precios: Record<string, number>;
  quitados: number[];
  limpios: number[];
  precioArbol: number;
  precioMaleza: number;
  /** Lugares secundarios desbloqueados y sus precios; opcional por cachés previos. */
  lugares?: string[];
  preciosLugares?: Record<string, number>;
  /** Construcciones y limpiezas en curso (terminan a la hora `termina`, en ms del servidor). */
  obras: { item: string; termina: number }[];
  esperas: { tipo: "arbol" | "maleza"; n: number; termina: number }[];
  nombres: Record<string, string>;
  /**
   * Monedas sueltas que dejó una limpieza (se ven al terminar su cronómetro, hasta recogerlas).
   * Opcional por cachés de antes.
   */
  sueltas?: { tipo: "arbol" | "maleza"; n: number; cantidad: number; termina: number }[];
  /** Las mejoras compradas de cada lugar secundario y sus precios. Opcionales por cachés de antes. */
  mejoras?: Record<string, string[]>;
  /** Dónde está cada edificio que tiene (la casa siempre). Opcional por cachés de antes. */
  posiciones?: Partial<Record<string, { i: number; j: number }>>;
  preciosMejoras?: Record<string, Record<string, number>>;
  /** La hora del servidor al responder (ms). */
  ahora: number;
}
/** Mi espacio: leer, comprar y guardar el acomodo (`functions/src/espacioTienda.ts`). */
export const miEspacio = llamable<Record<string, never>, EstadoEspacio>("miEspacio");
export const comprarEspacio = llamable<{ item: string; nombre?: string; cantidad?: number }, EstadoEspacio>("comprarEspacio");
export const nombrarMascota = llamable<{ item: string; nombre: string }, EstadoEspacio>("nombrarMascota");
export const limpiarEspacio = llamable<{ tipo: "arbol" | "maleza"; n: number }, EstadoEspacio & { regalo?: string }>("limpiarEspacio");
export const recogerMonedas = llamable<{ tipo: "arbol" | "maleza"; n: number }, EstadoEspacio & { recogidas: number }>("recogerMonedas");
export const mejorarLugar = llamable<{ lugar: string; mejora: string }, EstadoEspacio>("mejorarLugar");
export const desbloquearLugar = llamable<{ lugar: string; i?: number; j?: number }, EstadoEspacio>("desbloquearLugar");
export const guardarEspacio = llamable<{ colocados: EstadoEspacio["colocados"]; suelo: string | null; ambiente: string | null; mascotas: string[]; posiciones?: EstadoEspacio["posiciones"] }, Pick<EstadoEspacio, "colocados" | "suelo" | "ambiente" | "mascotas" | "obras" | "ahora" | "posiciones">>("guardarEspacio");

/**
 * Mi rutina: usar una plantilla del entrenador o regresar a la anterior. (La casilla del lunes
 * ya solo se cambia al editar la rutina, con `guardarRutinaPropia`.) El servidor revisa que la plantilla esté en Mi rutina y le avisa al entrenador.
 */
export const elegirRutina = llamable<{ plantillaId: string; reinicioSemanal: boolean }, { ok: true }>("elegirRutina");
export const volverARutinaAnterior = llamable<Record<string, never>, { ok: true; nombre: string }>("volverARutinaAnterior");

/** "Armar la mía" o "Editar mi rutina". El servidor pone los nombres desde el banco. */
export const guardarRutinaPropia = llamable<EnvioRutinaPropia, { ok: true; nombre: string }>("guardarRutinaPropia");

/** Cuenta una entrada al Arcade o a Mi rutina para el administrador (`functions/src/uso.ts`). */
export const registrarVisita = llamable<{ ventana: "arcade" | "miRutina" }, { ok: true }>("registrarVisita", true);

export interface VisitasUso { veces: number; ultima: number | null }
export interface FilaUso {
  id: string;
  nombre: string;
  /** Las veces que abrió la app y la última. */
  app: VisitasUso;
  arcade: VisitasUso;
  miRutina: VisitasUso;
  intentos: Record<string, number>;
  /** Intentos por fecha (AAAA-MM-DD) y juego. */
  porDia: Record<string, Record<string, number>>;
}
export interface DatosAdministrador {
  juegos: { clave: string; nombre: string }[];
  filas: FilaUso[];
}
/** Lo que ve el administrador: solo responde a quien tiene `esAdministrador`. */
export const datosAdministrador = llamable<Record<string, never>, DatosAdministrador>("datosAdministrador");

/** La tienda del Arcade (`functions/src/tiendaArcade.ts`); por ahora solo para el administrador. */
/** `exclusivos`: los banners que no se venden y esta cuenta sí puede ponerse (el del administrador). */
/** Un premio del cofre: de la tabla semanal del Arcade o del gym. */
export interface PremioCofre { id: string; tipo: "arcade" | "entreno" | "semana" | "mes" | "regalo" | "jefe"; texto: string; monedas: number; vidas: number; comodines?: number; banners?: number; /** Al abrirlo: los banners que le tocaron. */ bannersDados?: string[] }
/** Una mascota adoptada: única, con nombre que no cambia (null solo antes de nombrarla). */
export interface MascotaAdoptada { id: string; raza: string; nombre: string | null }
export interface CarteraArcade { monedas: number; banners: string[]; banner: string | null; exclusivos?: string[]; mascotas?: MascotaAdoptada[]; /** El id de la líder (la única con poder). */ mascota?: string | null; /** Las que acompañan (ids, con la líder; máximo 3). */ manada?: string[]; /** Premios por abrir (`functions/src/cofre.ts`). */ cofre?: PremioCofre[]; /** Al abrir el cofre: lo que traía. */ abiertos?: PremioCofre[]; /** El id de la que acaba de tocar al comprar. */ nueva?: string; /** Vidas extra guardadas. */ vidas?: number; /** Comodines extra para revivir la racha. */ comodines?: number;
  /** Poderes de las mascotas: la racha de poderes de hoy (la calcula el servidor). */ rachaPoderes?: number;
  /** Golden: compras desde la última gratis. */ comprasGolden?: number;
  /** Pug: el día en que ya usó la revivida gratis. */ siestaUsada?: string | null;
  /** Hoy en el gimnasio, para comparar con `siestaUsada`. */ hoy?: string;
  /** La compra salió gratis por el Golden. */ gratis?: boolean;
  /** La revivida fue la gratis del Pug. */ siesta?: boolean;
  /** Aspectos estéticos comprados/robados y puestos por ranura. */
  aspectos?: string[];
  aspectoPuesto?: Partial<Record<RanuraAspecto, string>>;
  /** Hit It: los jefes que ya venció (solo lo trae `miTiendaArcade`). */
  hitItJefes?: string[]; }
export const miTiendaArcade = llamable<Record<string, never>, CarteraArcade>("miTiendaArcade", true);
export const comprarBanner = llamable<{ banner: string }, CarteraArcade>("comprarBanner");
export const ponerBanner = llamable<{ banner: string | null }, CarteraArcade>("ponerBanner");
export const comprarMascota = llamable<{ especie: string }, CarteraArcade>("comprarMascota");
export const ponerMascota = llamable<{ mascota: string | null }, CarteraArcade>("ponerMascota");
/** `solo`: "jefe" abre los cofres de Hit It; "otros" abre los demás premios (el Arcade). */
export const abrirCofre = llamable<{ solo?: "jefe" | "otros" }, CarteraArcade>("abrirCofre");
export const acompanarMascota = llamable<{ mascota: string; si: boolean }, CarteraArcade>("acompanarMascota");
export const nombrarMascotaArcade = llamable<{ mascota: string; nombre: string }, CarteraArcade>("nombrarMascotaArcade");
export const comprarVida = llamable<Record<string, never>, CarteraArcade>("comprarVida");
export const listaRobos = llamable<Record<string, never>, ListaRobos>("listaRobos");

/** Misiones del Arcade (`functions/src/misionesFunciones.ts`). */
export interface PremioMision { monedas: number; vidas: number }
export interface MisionVista {
  id: string; texto: string; avance: number; meta: number; premio: PremioMision; cumplida: boolean; reclamada: boolean;
  /** Solo "1er lugar 8 horas" sin cumplir: cuándo se cumple si sigues de líder, o null si no vas primero. */
  completaEn?: string | null;
  /** Para avisar a mitad de la partida: el juego del día, su X, los juegos o días que ya cuentan. */
  detalle?: { juego?: string; umbral?: number; juegos?: string[] };
}
export interface MisMisiones { hoy: MisionVista[]; semana: MisionVista[]; renuevaDia: string; renuevaSemana: string; porReclamar: number; /** El día de Mazatlán (AAAA-MM-DD). */ fecha?: string }
/** Lo que avanzó una misión con una partida o un robo, para el aviso de 3 s. */
export interface AvanceMision { id: string; texto: string; avance: number; meta: number; cumplida: boolean }
export const misMisiones = llamable<Record<string, never>, MisMisiones>("misMisiones", true);
export const reclamarMision = llamable<{ id: string }, { premio: PremioMision; monedas: number; vidas: number }>("reclamarMision");

/** Un renglón del historial de monedas (`functions/src/movimientosMonedas.ts`); `creado` en ISO. */
export interface MovimientoMonedas { monedas: number; texto: string; creado: string }
export const historialMonedas = llamable<Record<string, never>, { movimientos: MovimientoMonedas[] }>("historialMonedas", true);

/** Pedir monedas (`functions/src/pedidosMonedas.ts`). El tope vive en `ui/tiendaArcade.ts`. */
export type EstadoPedido = "pendiente" | "dado" | "rechazado" | "vencido";
export interface JugadorArcade { id: string; nombre: string; monedas: number }
export interface MisPedidos {
  /** Los que me hicieron, todavía pendientes. */
  paraMi: { de: string; nombre: string; cuantas: number; vence: string; mensaje?: string }[];
  /** Los que hice en los últimos días. */
  mios: { para: string; nombre: string; cuantas: number; estado: EstadoPedido; dadas: number; gracias: boolean; creado?: string; mensaje?: string }[];
  /** Mi saldo, para el pop-up de "te piden monedas" (`ui/pedidoPopup.ts`). */
  monedas?: number;
}
export const jugadoresArcade = llamable<Record<string, never>, { jugadores: JugadorArcade[] }>("jugadoresArcade", true);
export const misPedidos = llamable<Record<string, never>, MisPedidos>("misPedidos", true);
export const pedirMonedas = llamable<{ para: string; cuantas: number; mensaje?: string }, { ok: boolean }>("pedirMonedas");
export const responderPedido = llamable<{ de: string; dar: number; mensaje?: string }, { dadas: number; monedas: number }>("responderPedido");
export const graciasPedido = llamable<{ para: string }, { ok: boolean }>("graciasPedido");
export const historialRobos = llamable<Record<string, never>, HistorialRobos>("historialRobos");
export const mensajeRobo = llamable<{ robo: string; texto: string }, { ok: boolean }>("mensajeRobo");
export const ofrecerRescate = llamable<{ robo: string; monedas: number }, { ok: boolean }>("ofrecerRescate");
export const responderRescate = llamable<{ robo: string; acepta: boolean }, { resultado: string; monedas?: number }>("responderRescate");
export const intentarRobo = llamable<{ victima: string; tipo: string; id: string }, ResultadoRobo>("intentarRobo");
export const comprarComodin = llamable<Record<string, never>, CarteraArcade>("comprarComodin");
export const usarVida = llamable<{ comprar: boolean }, CarteraArcade>("usarVida");
export const comprarAspecto = llamable<{ aspecto: string }, CarteraArcade>("comprarAspecto");
export const ponerAspecto = llamable<{ ranura: RanuraAspecto; aspecto: string | null }, CarteraArcade>("ponerAspecto");

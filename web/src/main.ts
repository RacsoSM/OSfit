import {
  alFallarDatos,
  alPerderAcceso,
  alVolverDatos,
  observarCliente,
  observarAsistencias,
  observarAvisoFalta,
  observarMedallas,
  observarLogrosPersonales,
  observarVideos,
  observarTirada,
  observarBanco,
  observarSesiones,
  observarConfigGrupos,
  observarHistorial,
  observarSede,
  observarResumenesMensuales,
  observarBuzon,
  observarPlantillasVisibles,
  observarEsfuerzos,
  observarEstadosDia,
  observarConfigFacturacion,
} from "./datos";
import { bancoEnSede } from "./sede";
import type {
  Cliente,
  Asistencia,
  MedallaOtorgada,
  LogroPersonalOtorgado,
  VideoResumen,
  EjercicioBanco,
  Sesion,
  ConfigFacturacion,
  ConfigGrupos,
  ResumenMensualGuardado,
  EntradaBuzon,
} from "./datos";
import { horaEnMazatlan, hoyEnMazatlan } from "./fecha";
import { mesAnterior, type Tirada } from "./tirada";
import { guardarAspectosLocal } from "./ui/aspectosJuego";
import {
  batallaAmigos, borrarSesion, cambiarDia, cambiarSemana, enviarSugerencia, guardarEsfuerzo, guardarEstadoDia,
  guardarEstilo as guardarEstiloEnLaCuenta, guardarPartidaBoxJump, guardarPartidaDiscos,
  guardarPartidaHitIt, jefeVencidoHitIt, guardarPartidaKettlebell, guardarPartidaPesaRun, guardarPartidaTurboShake, tablaBoxJump, tablaHitIt, tablaPesaRun, tablaTurboShake, tablaDiscos,
  tablaKettlebell, compararMusculos, editarSesion, elegirMostrarEnAmigos, guardarPeso,
  marcarAsistencia, obtenerRanking, registrarEntrada, registrarSesion, respaldarEntrenamiento,
  elegirRutina, volverARutinaAnterior, guardarRutinaPropia, registrarVisita, datosAdministrador, miTiendaArcade, comprarBanner, ponerBanner, comprarAspecto, ponerAspecto, comprarMascota, ponerMascota, acompanarMascota, abrirCofre, nombrarMascotaArcade, comprarVida, usarVida, comprarComodin, historialMonedas, jugadoresArcade, misPedidos, misMisiones, reclamarMision, pedirMonedas, responderPedido, graciasPedido, listaRobos, historialRobos, mensajeRobo, ofrecerRescate, responderRescate, intentarRobo,
  type CarteraArcade,
} from "./acciones";
import { modalRuleta, conectarRuleta } from "./ui/ruleta";
import { revisarPedidos, type ApiPopupPedido } from "./ui/pedidoPopup";
import { avisarMisiones } from "./ui/avisoMisiones";
import { ponerCuentaMonedas } from "./monedasGuardadas";
import type { AvanceMision } from "./acciones";
import { conectarAdministrador, pedirAdministrador } from "./ui/administrador";
import { companeroTriste, manadaGuardada, ponerManada } from "./ui/companero";
import { manadaDe, poderActivo, siestaDisponible } from "./poderesMascota";
import { avisarGloton } from "./ui/avisoGloton";
import { conectarRanking, type EstadoRanking } from "./ui/tarjetaRanking";
import { conectarAjustes } from "./ui/tarjetaAjustes";
import { estadoNotificaciones, plataforma } from "./notificaciones";
import { activarNotificaciones, entornoDelNavegador, sincronizarToken } from "./notificacionesNavegador";
import { conectarNotificaciones } from "./ui/tarjetaNotificaciones";
import { conectarAvisoReviveExtra } from "./ui/avisoReviveExtra";
import { conectarAvisoNavidad, navidadActiva, ponerAmbienteNavidad } from "./ui/navidadInicio";
import { HORA_AVISO, conectarAvisoResumen, resumenPorAvisar } from "./ui/avisoResumen";
import { almacenDeEstilo, pausarFondoAnimado, ponerEstilo } from "./ui/cambioDeEstilo";
import {
  decidirEstiloDeLaCuenta, estiloGuardado, guardarEstilo, type IdEstilo,
} from "./estilo";
import { cerrarSesion, credencialLista, huellaDeLaSesion, iniciarSesion, redDeFirestore, urlDeDescarga } from "./firebase";
import { conPlazo, esperarRed, hayRed } from "./senal";
import { crearRespaldo, respaldoDeBorrador, respaldoDeEnvio } from "./respaldoEntrenamiento";
import { VIGENCIA_ENVIADO_MS, anotarCambio, borrarCambio, conCambio, esRechazoDefinitivo, leerCambio } from "./cambioDia";
import {
  alBloquear, almacenDelNavegador, conexionDelNavegador, esWifi, guardarFaltantes, guardarModoSinDatos, modoSinDatos,
  sugerirApagar,
} from "./sinDatos";
import { conectarAutollenado, conectarDescanso } from "./ui/tarjetaUnidadPeso";
import { conectarSinDatos } from "./ui/tarjetaSinDatos";
import { avisoResumenActivo } from "./lanzamiento";
import { abrirDelMensaje, abrirDeLaDireccion, direccionSinAbrir, type Abrir } from "./abrirDesdeAviso";
import { avisarAhorroEnergia } from "./ui/ahorroEnergia";
import { mostrarAvisoSinDatos, quitarAvisoSinDatos } from "./ui/avisoSinDatos";
import { almacenesDelNavegador, saludDeLosAlmacenes } from "./sesion";
import type { MotivoSinAcceso, ResultadoSesion } from "./sesion";
import { aplicarPaleta } from "./paleta";
import { almacenCola, encolar, enviarPendientes, pendientesDe } from "./cola";
import type { EnvioPartida, RespuestaPartida } from "./ui/juegoDiscos";
import { almacenColaArcade, enviarColaArcade, enviarOGuardar, type JuegoArcade, type Tarea } from "./colaArcade";
import type { Envio } from "./registro";
import { indiceBanco, urlGif, type IndiceBanco } from "./banco";
import { saludo, conectarSaludo, actualizarNombre } from "./ui/saludo";
import { avisarRechazoCambio, conectarAccionDia, mensajeDeError } from "./ui/accionDia";
import { indiceDeHoy } from "./ui/tarjetaDia";
import { conectarAccionFalta, ponerComodinesTienda } from "./ui/accionFalta";
import { moverMes } from "./ui/calendario";
import { rachaCabecera } from "./ui/tuSemana";
import { tarjetaVideos, ultimosRangoDescendente, firmaVideos, MAXIMO_VIDEOS } from "./ui/tarjetaVideos";
import {
  BARRA, MS_ESPERA_ESTADISTICAS, VENTANAS, contenidoDe, datosRegistro, fuerzaDelCliente, puedeVer, tituloCabecera, ventana, type IdVentana,
} from "./ventanas";
import {
  avisarCambiosDelBorrador, borradorAbierto, cabeceraRegistro, cerrarSiVencido, conectarRegistro, empezarEnBlanco, empezarGuiado, entrenamientoAbierto, vistaDesdeHistorial,
} from "./ui/registro";
import type { DatosRegistro } from "./ui/registro";
import { alSalirDelJuego, soltarMarcoJuego } from "./ui/marcoJuego";
import { barraInferior, conectarBarra, marcarSexoBarra } from "./ui/barraInferior";
import { archivosMapa, conectarMapa, type EstadoSvg } from "./ui/mapaMuscular";
import { conectarPeso } from "./ui/pesoCorporal";
import { conectarDeslizarMenu } from "./ui/deslizarMenu";
import { vigilarTeclado } from "./ui/teclado";
import {
  abrirMenu, abrirVentana, alRetrocederSub, cerrarMenu, historialDelNavegador, iniciarNavegacion, irSub, marcarSub,
  menuAbierto,
  ventanaActiva, ventanaDeBarra,
} from "./navegacion";
import type { EstadoComparar } from "./ui/comparar";
import {
  alCargar, cargando, parteArcade, parteBoxJump, partePesaRun, parteTurboShake, parteComparar, parteDiscos, parteEspacio, parteEstadisticas,
  parteHitIt, parteKettlebell, parteResumen,
} from "./perezoso";
import { marcarBotonAtras } from "./ui/botonAtras";
import { versionNuevaLista } from "./ui/avisoVersion";
import { vigilarVersion } from "./version";
import { anotarLugar, lugarARetomar } from "./retomar";
import {
  actualizarCabecera, aplicarMenuAbierto, cabecera, conectarCabecera, conectarMenu, marcarCampana, marcarRacha,
  marcarSinDatos, marcarVentanaActiva, panelMenu,
} from "./ui/menuLateral";
import type { VideoConUrl } from "./ui/tarjetaVideos";
import { iniciarCronometros } from "./ui/cronometro";
import { conectarSugerencias, reiniciarSugerencias } from "./ui/sugerencias";
import { conectarMiRutina, empezarTestRutina, reiniciarMiRutina } from "./ui/miRutina";
import { conectarAvisoCambioRutina, cambioRutinaPorAvisar } from "./ui/avisoCambioRutina";
import { cancelarEspera, empezarEspera } from "./ui/orbita";
import type { PlantillaVisible } from "./recomendarRutina";
import { calificarEsfuerzo, esfuerzosPendientes, reenviarEsfuerzos } from "./esfuerzo";
import { anotarEstado, ESTADOS, estadosPendientes, reenviarEstados, textoAvisoEstado, type EstadoDia } from "./estadoDia";
import { preguntarEstado } from "./ui/hojaEstado";
import { avisarEstado } from "./ui/avisoEstado";
import { conectarRpe } from "./ui/rpe";
import { conectarFacturacion } from "./ui/facturacion";
import { conectarBuzon, leerVisto, marcarVistas, resaltarAviso, sinLeer } from "./ui/buzon";

const app = document.querySelector<HTMLElement>("#app")!;

/**
 * El estilo se pone antes que nada, incluso antes de la sesión: así el candado y la pantalla
 * de sin conexión también salen en el estilo que eligió. El atributo ya lo puso el script de
 * `index.html`; esto agrega lo que el CSS del estilo necesita (fuentes, paisaje).
 */
let estilo: IdEstilo = estiloGuardado(almacenDeEstilo());
ponerEstilo(estilo);

/**
 * Lo guarda en su cuenta para que la siga a cualquier teléfono. Si falla (sin señal), el
 * estilo se queda igual en este teléfono, que ya lo tiene en `localStorage`; no vale la pena
 * interrumpirla con un error por algo que vuelve a intentar la próxima vez que lo cambie.
 */
/** Lo que los juegos necesitan de la cartera del Arcade para seguir con una vida. */
const bolsa = (c: CarteraArcade) => ({ vidas: c.vidas ?? 0, monedas: c.monedas, siesta: siestaDisponible(c) });

function subirEstilo(id: IdEstilo): void {
  guardarEstiloEnLaCuenta({ estilo: id }).catch((error) => {
    console.warn("No se pudo guardar el estilo en la cuenta", error);
  });
}

/**
 * De qué bundle salió esta pantalla.
 *
 * Va junto al motivo porque sin esto no se puede saber si un reporte viene del código de
 * hoy o de uno que el navegador tenía guardado: hosting servía el `index.html` con una hora
 * de caché, así que un teléfono podía seguir corriendo el bundle viejo mucho después del
 * deploy y el candado se veía idéntico. El nombre del archivo lleva el hash del build.
 */
function versionDelBundle(): string {
  const src = document.querySelector<HTMLScriptElement>('script[src*="/assets/"]')?.src ?? "";
  return src.split("/").pop()?.replace(/^index-|\.js$/g, "") ?? "?";
}

/**
 * El candado, con una línea que dice cuál de los tres escalones falló.
 *
 * La clienta no necesita el código, pero el entrenador sí cuando ella le manda la captura:
 * `sin-rastro` en una recarga significa que se perdieron sesión y token a la vez —el
 * callejón que ya arreglamos, y que no debería reaparecer—, mientras que
 * `recordado-rechazado` o `link-rechazado` son un acceso de verdad revocado. Antes los tres
 * se veían igual y la única forma de distinguirlos era adivinando.
 */
function mostrarEnlaceInvalido(motivo?: MotivoSinAcceso): void {
  // `sin-rastro` no es un link muerto: es haber llegado sin él. Pasa al abrir el navegador
  // de cero y entrar al sitio sin tocar el link —ahí no hay nada que diga quién es ella— y
  // mandarla a pedir uno nuevo sería mentirle, porque el suyo sigue vivo. Lo único que
  // necesita es volver a abrirlo.
  const perdida = motivo === "sin-rastro";
  // Revocado con la página abierta: lo decidió el entrenador, y se dice tal cual.
  const revocado = motivo === "revocado";
  app.innerHTML = `
    <div class="tarjeta vacio">
      <div class="vacio-emoji">${perdida ? "🔗" : "🔒"}</div>
      <p>${
        perdida
          ? "Abre tu link otra vez."
          : revocado
            ? "Tu acceso ya no está activo."
            : "Este enlace ya no es válido."
      }</p>
      <p style="color: var(--texto-tenue); font-size: 14px">
        ${
          perdida
            ? "Búscalo en tu chat de WhatsApp con tu entrenador: el mismo de siempre sirve."
            : revocado
              ? "Pídele a tu entrenador un link nuevo."
              : "Pídele a tu entrenador que te comparta uno nuevo."
        }
      </p>
      <p style="color: var(--texto-tenue); font-size: 11px; opacity: 0.7">
        ${motivo ?? "desconocido"} · ${versionDelBundle()} · ${saludDeLosAlmacenes(almacenesDelNavegador())} · h${history.state ? "+" : "-"}f${location.hash ? "+" : "-"}
      </p>
    </div>`;
}

/**
 * La red, que no es lo mismo que un link muerto.
 *
 * Antes las dos cosas caían en la pantalla del candado, y el precio lo pagaba la clienta:
 * un bache de señal la mandaba a pedirle al entrenador un link nuevo que no necesitaba,
 * cuando lo único que hacía falta era volver a intentar. De ahí el botón: el reintento
 * está acá y no en su chat de WhatsApp.
 */
function mostrarSinConexion(): void {
  app.innerHTML = `
    <div class="tarjeta vacio">
      <div class="vacio-emoji">📡</div>
      <p>No pudimos conectarte.</p>
      <p style="color: var(--texto-tenue); font-size: 14px">
        Revisa tu conexión e inténtalo de nuevo. Tu enlace sigue sirviendo.
      </p>
      <button class="boton" id="reintentar">Reintentar</button>
    </div>`;
  const boton = document.querySelector<HTMLButtonElement>("#reintentar");
  boton?.addEventListener("click", () => {
    // Se deshabilita en vez de repintar la pantalla entera: así el toque se siente
    // atendido sin que la página parpadee, y no se pueden encimar dos arranques.
    boton.disabled = true;
    boton.textContent = "Conectando…";
    arrancar();
  });
}

/**
 * Si de verdad hay internet (`senal.ts`): `/version.json` es chiquito y va siempre a la red. Con
 * el modo sin datos ni se pregunta: el service worker lo bloquearía.
 */
function probarRed(): Promise<boolean> {
  if (modoSinDatos()) return Promise.resolve(false);
  return hayRed(() => fetch("/version.json", { cache: "no-store" }));
}

async function arrancar(): Promise<void> {
  // En paralelo con la sesión: con red llega mucho antes de que haga falta, y sin ella ya se
  // sabe cuando los listeners están por salir.
  const pruebaDeRed = probarRed();
  let sesion: ResultadoSesion;
  try {
    sesion = await iniciarSesion();
  } catch {
    // `iniciarSesion` devuelve sus fallas como estado, así que llegar acá es una falla que
    // no previmos. Se trata como red: deja reintentar, que es lo peor que puede pasar, en
    // vez de mandarla a pedir un link que a lo mejor no tiene nada malo.
    mostrarSinConexion();
    return;
  }
  if (sesion.estado === "sin-acceso") {
    mostrarEnlaceInvalido(sesion.motivo);
    return;
  }
  if (sesion.estado === "sin-conexion") {
    mostrarSinConexion();
    return;
  }
  const clienteId = sesion.clienteId;
  // Las últimas monedas guardadas en el teléfono son de cada cuenta (`monedasGuardadas.ts`).
  ponerCuentaMonedas(clienteId);
  // Después de la sesión, no antes: limpia `history.state`, y la pantalla del candado lo lee
  // para su diagnóstico.
  iniciarNavegacion(historialDelNavegador(), () => pintar());
  // "Atrás" también recorre las pantallas de Registro: al llegar a una, Registro se pone en ella.
  alRetrocederSub((v, s) => {
    if (v === "registro") vistaDesdeHistorial(s);
    // "Atrás" con la historia del resumen abierta la cierra y deja la lista de meses.
    if (v === "resumenMensual" && s === null) parteResumen.listo()?.cerrarHistoria();
  });
  const hoy = hoyEnMazatlan();

  let cliente: Cliente | null = null;
  let asistencias: Asistencia[] = [];
  let mesVisible = hoy.slice(0, 7);
  /** "Tu semana" desplegada con el mes completo; al cerrarla, el mes vuelve al actual. */
  let semanaAbierta = false;
  /** "Ver N ejercicios más" del día desplegado. */
  let ejerciciosAbiertos = false;
  let yaAviso = false;
  let medallas: MedallaOtorgada[] = [];
  let logros: LogroPersonalOtorgado[] = [];
  let videos: VideoConUrl[] = [];
  let tiradaEsteMes: Tirada | null = null;
  let tiradaMesAnterior: Tirada | null = null;
  let ranking: EstadoRanking = { estado: "cargando" };
  /** Número del último pedido: una respuesta de un pedido viejo no pisa a la más nueva. */
  let pedidoRanking = 0;
  /** Lo de Amigos; se pide cada vez que se entra, como el ranking. */
  let comparacion: EstadoComparar = { estado: "cargando" };
  let pedidoComparar = 0;
  /** Los SVG del mapa muscular ya pedidos, por archivo. Viven lo que dura la página. */
  const mapas: Record<string, EstadoSvg> = {};
  /** El banco de ejercicios, y por nombre y alias normalizados; vacíos hasta que llega. */
  let banco: EjercicioBanco[] = [];
  /**
   * El banco como llega, y los factores de su sede (`sede.ts`). `banco` es este con los
   * estándares de las máquinas ajustados a su gimnasio: todo lo que calcula niveles lo usa así.
   */
  let bancoCrudo: EjercicioBanco[] = [];
  let factoresSede: Record<string, number> = {};
  let sedeSeguida: string | null = null;
  let dejarSede = () => {};

  /** Escucha la sede del cliente; si el entrenador se la cambia, deja la anterior. */
  function seguirSede(sede: string | null): void {
    if (sede === sedeSeguida) return;
    sedeSeguida = sede;
    dejarSede();
    dejarSede = () => {};
    const aplicar = (f: Record<string, number>) => {
      factoresSede = f;
      banco = bancoEnSede(bancoCrudo, f);
      pintar();
    };
    if (!sede) { aplicar({}); return; }
    dejarSede = observarSede(sede, aplicar);
  }
  let indice: IndiceBanco = new Map();
  /** Sus sesiones de Registro; null hasta que llegan. */
  let sesiones: Sesion[] | null = null;
  /** Sus calificaciones de RPE por sesión (`observarEsfuerzos`), para la sugerencia del ciclo. */
  let esfuerzos: Record<string, number> = {};
  /** Sus caritas de "¿Cómo llegas hoy?" por fecha (`observarEstadosDia`). */
  let estadosDia: Record<string, EstadoDia> = {};
  /** Cómo pagar, para Facturación (`observarConfigFacturacion`). */
  let configFacturacion: ConfigFacturacion | null = null;
  /**
   * Todo su historial, para Estadísticas. Se pide la primera vez que entra a esa ventana y
   * sigue escuchando: las demás pantallas abren con las últimas 140 (`sesiones`).
   */
  let historial: Sesion[] | null = null;
  let historialPedido = false;
  /**
   * Sus meses cerrados, para Resumen mensual y la ventana emergente de Inicio que avisa del
   * último. Se escuchan desde el arranque.
   */
  let resumenes: ResumenMensualGuardado[] | null = null;
  /**
   * Su buzón, para Notificaciones y el numerito de la campana: se escucha desde el arranque.
   * `buzonVisto` es hasta qué aviso ya vio (lo guarda el teléfono, `leerVisto`).
   */
  let buzon: EntradaBuzon[] | null = null;
  /** Las plantillas de Mi rutina: se piden la primera vez que abre esa ventana. */
  let plantillasVisibles: PlantillaVisible[] | null = null;
  let plantillasPedidas = false;
  function pedirPlantillas(): void {
    if (plantillasPedidas) return;
    plantillasPedidas = true;
    observarPlantillasVisibles((p) => { plantillasVisibles = p; pintar(); });
  }
  const almacenBuzon = (() => { try { return localStorage; } catch { return null; } })();
  let buzonVisto = leerVisto(almacenBuzon);
  /** El último número que se puso en el ícono de la app, para no repetirlo en cada repintado. */
  let numeroIcono = -1;
  /** Los ejercicios por grupo del grid de Registro; null si el entrenador no configura ninguno. */
  let configGrupos: ConfigGrupos | null = null;
  /** Los entrenamientos que se terminaron sin internet, en el teléfono (`cola.ts`). */
  const cola = almacenCola((() => { try { return localStorage; } catch { return null; } })());

  /**
   * El Arcade sin internet (`colaArcade.ts`): las partidas y los jefes de Hit It que no se pudieron mandar
   * se guardan en el teléfono y salen solos al volver la señal.
   */
  const colaArcade = almacenColaArcade((() => { try { return localStorage; } catch { return null; } })());
  const mandarArcade = (t: Tarea): Promise<{ data: unknown }> => {
    if (t.tipo === "jefe") return jefeVencidoHitIt({ jefe: t.jefe, nivel: t.nivel });
    const guardarDe: Record<JuegoArcade, (p: EnvioPartida) => Promise<{ data: unknown }>> = {
      discos: guardarPartidaDiscos, kettlebell: guardarPartidaKettlebell, boxjump: guardarPartidaBoxJump,
      pesarun: guardarPartidaPesaRun, turboshake: guardarPartidaTurboShake, hitit: guardarPartidaHitIt,
    };
    return guardarDe[t.juego](t.envio);
  };
  const sinRedArcade = (): boolean => modoSinDatos() || senalDudosa || navigator.onLine === false;
  /** Manda la partida, o la guarda en el teléfono si no hay red (el juego recibe `errorEnCola`). */
  const guardarArcade = (juego: JuegoArcade) => async <R>(p: Parameters<typeof guardarPartidaDiscos>[0]): Promise<R> =>
    (await enviarOGuardar(colaArcade, clienteId, { tipo: "partida", juego, envio: p }, mandarArcade, sinRedArcade)).data as R;
  let enviandoArcade = false;
  function enviarArcade(): void {
    if (enviandoArcade || sinRedArcade()) return;
    enviandoArcade = true;
    void enviarColaArcade(colaArcade, clienteId, mandarArcade).finally(() => { enviandoArcade = false; });
  }
  let pendientes = pendientesDe(cola.leer(), clienteId).length;
  let enviandoCola = false;
  let otraVuelta = false;
  /**
   * Wi-Fi o datos prendidos pero sin internet (`senal.ts`). Firestore va sin red y la cola
   * espera, como con el modo sin datos, hasta que la prueba vuelva a pasar.
   */
  let senalDudosa = false;

  /**
   * Manda los entrenamientos que esperan internet. Se llama al abrir, al volver la señal y
   * cada minuto mientras quede alguno: en iOS el evento `online` no siempre llega.
   */
  /**
   * El cambio de día anotado en el teléfono (`cambioDia.ts`), hacia el servidor. Se llama al
   * elegir otro día, al abrir, al volver la señal y cada minuto, como `enviarCola`. Si no hay
   * internet se queda anotado; si el servidor lo rechaza para siempre (ya entrenó hoy, era de
   * otro día…) se descarta y se le dice por qué. Mandado, se queda marcado como `enviado`
   * hasta que el documento de la clienta ya diga ese día: borrarlo antes haría que la tarjeta
   * volviera un instante al día viejo, mientras llega el snapshot.
   */
  const almacenCambio = (() => { try { return localStorage; } catch { return null; } })();
  let enviandoCambio = false;
  async function enviarCambioDia(): Promise<void> {
    const c = leerCambio(almacenCambio);
    if (!c || c.enviado) return;
    if (c.fecha !== hoy) { borrarCambio(almacenCambio); pintar(); return; }
    if (enviandoCambio || modoSinDatos() || senalDudosa) return;
    enviandoCambio = true;
    try {
      await conPlazo(cambiarDia({ diaIndex: c.diaIndex, fecha: c.fecha }), 15_000);
      const ahora = leerCambio(almacenCambio);
      if (ahora && ahora.diaIndex === c.diaIndex && ahora.fecha === c.fecha) anotarCambio(almacenCambio, { ...c, enviado: true, enviadoEn: Date.now() });
    } catch (error) {
      if (esRechazoDefinitivo(error)) {
        borrarCambio(almacenCambio);
        avisarRechazoCambio(mensajeDeError(error));
      }
    } finally {
      enviandoCambio = false;
      pintar();
    }
    // Si eligió otro día mientras se mandaba este, va el nuevo.
    const otro = leerCambio(almacenCambio);
    if (otro && !otro.enviado && otro.diaIndex !== c.diaIndex) void enviarCambioDia();
  }

  function enviarCola(): void {
    // Con el modo sin datos esperan a que lo apague (`cambiarSinDatos` la vuelve a llamar).
    if (pendientes === 0 || modoSinDatos() || senalDudosa) return;
    // Uno que entra a la cola mientras se manda otra tanda se manda al terminar esa, no un
    // minuto después: es el que la clienta acaba de terminar.
    if (enviandoCola) { otraVuelta = true; return; }
    enviandoCola = true;
    otraVuelta = false;
    enviarPendientes(cola, clienteId, (envio) => registrarSesion(envio))
      .then((quedan) => {
        const cambio = quedan !== pendientes;
        pendientes = quedan;
        if (cambio) pintar();
      })
      .finally(() => {
        enviandoCola = false;
        if (otraVuelta) enviarCola();
      });
  }

  /** Guarda en la cola del teléfono un entrenamiento terminado, para mandarlo (`cola.ts`). */
  function encolarEnvio(envio: Envio): void {
    cola.guardar(encolar(cola.leer(), { clienteId, envio }));
    pendientes = pendientesDe(cola.leer(), clienteId).length;
    // Si no llega (sin señal y no vuelve a abrir la app), el servidor lo guarda con esta copia.
    ultimoEncolado = envio.id;
    const r = respaldoDeEnvio(envio);
    if (r) respaldo.anotar(r);
  }

  /**
   * La copia del entrenamiento abierto en el servidor (`respaldoEntrenamiento.ts`): si no toca
   * "Terminar" ni vuelve a abrir la app, el servidor lo cierra solo a las 4 horas.
   */
  const respaldo = crearRespaldo({
    clienteId,
    almacen: (() => { try { return localStorage; } catch { return null; } })(),
    enviar: (r) => conPlazo(respaldarEntrenamiento(r), 15_000),
    puede: () => !modoSinDatos() && !senalDudosa && navigator.onLine !== false,
  });
  let ultimoEncolado: string | null = null;
  avisarCambiosDelBorrador((b, antes) => {
    if (b) {
      const r = respaldoDeBorrador(b);
      if (r) respaldo.anotar(r);
    } else if (antes && !antes.edicion && antes.id !== ultimoEncolado) {
      // Lo descartó (o se cerró sin nada completo): la copia sobra.
      respaldo.anotar({ borrar: true, id: antes.id });
    }
  });

  /**
   * Un entrenamiento abierto más de 4 horas (`HORAS_CIERRE`) se cierra solo (`cerrarSiVencido`). Vive solo en el
   * teléfono, así que se revisa al abrir, al volver a la página y cada minuto.
   */
  function revisarCierreAutomatico(): void {
    if (cerrarSiVencido({ encolar: encolarEnvio, enviarAhora: enviarCola })) pintar();
  }

  /** Para saber si hay Wi-Fi; null en los navegadores que no lo dicen (Safari, iPhone). */
  const conexion = conexionDelNavegador();
  /** Dijo "Ahora no" a apagar el modo en este Wi-Fi. Se olvida al salir del Wi-Fi. */
  let wifiDescartado = false;
  /** Los últimos videos que llegaron, para pedir sus URL al apagar el modo sin datos. */
  let videosCrudos: VideoResumen[] = [];

  /** Mientras se bajan los GIF al prender el modo sin datos: el avance que ve en Ajustes. */
  let guardandoGifs: { hechos: number; total: number } | null = null;
  let avisoGifs: string | null = null;

  /** Prende o apaga el modo sin datos (`sinDatos.ts`), desde Ajustes o desde la franja. */
  async function cambiarSinDatos(activo: boolean): Promise<void> {
    if (activo) {
      if (guardandoGifs) return;
      // Antes de cortar la red, los GIF del banco que falten (entrenador, 2026-10-20): sin datos
      // solo se ve lo guardado, y el service worker solo guarda los que se mostraron.
      const urls = banco.flatMap((b) => urlGif(b.gifRuta) ?? []);
      guardandoGifs = { hechos: 0, total: 0 };
      pintar();
      const { fallidos } = await guardarFaltantes(urls, almacenDelNavegador(), (hechos, total) => {
        guardandoGifs = { hechos, total };
        pintar();
      });
      guardandoGifs = null;
      avisoGifs = fallidos === 0 ? null
        : `${fallidos === 1 ? "1 ejercicio no se pudo guardar" : `${fallidos} ejercicios no se pudieron guardar`}: sin datos se verán sin imagen. Desactívalo y actívalo con internet para reintentar.`;
    }
    await guardarModoSinDatos(activo);
    wifiDescartado = false;
    quitarAvisoSinDatos();
    pintar();
    if (activo) {
      await redDeFirestore(false).catch(() => {});
      return;
    }
    // Con señal dudosa la red la vuelve a prender `esperarRed`, cuando de verdad la haya.
    if (senalDudosa) return;
    // El token pudo vencer mientras tanto (duran una hora): primero la credencial, luego la
    // red, igual que al arrancar.
    await credencialLista().catch(() => {});
    await redDeFirestore(true).catch(() => {});
    void enviarCambioDia();
    enviarCola();
    resolverVideos(videosCrudos);
  }

  /**
   * Con el modo puesto y el teléfono en Wi-Fi, ofrece apagarlo. Si dice "Ahora no", no
   * insiste hasta que vuelva a entrar a un Wi-Fi.
   */
  function revisarWifi(): void {
    if (!esWifi(conexion?.type)) {
      wifiDescartado = false;
      return;
    }
    if (!sugerirApagar(modoSinDatos(), conexion?.type, wifiDescartado)) return;
    mostrarAvisoSinDatos(
      "📶 Estás en Wi-Fi. ¿Desactivar el modo sin datos?",
      () => { cambiarSinDatos(false); },
      () => { wifiDescartado = true; }
    );
  }

  /** Llave en el navegador para "Ahora no". Se pierde si borran datos: vuelve a salir, no es grave. */
  const LLAVE_INVITACION = "osfit:notificaciones-descartada";
  let invitacionDescartada = (() => {
    try { return localStorage.getItem(LLAVE_INVITACION) === "1"; } catch { return false; }
  })();
  let activandoNotificaciones = false;
  /** El token se resincroniza una vez por carga, no en cada snapshot del cliente. */
  let tokenSincronizado = false;

  function alActivarNotificaciones(): void {
    // Sin `await` antes de `activarNotificaciones`: ahí adentro, `requestPermission` tiene
    // que ser lo primero para que iOS lo cuente como respuesta al toque.
    const intento = activarNotificaciones();
    activandoNotificaciones = true;
    pintar();
    intento.finally(() => {
      activandoNotificaciones = false;
      pintar();
    });
  }

  /** Llave en el navegador para el aviso del revive extra. Igual que la invitación: si se pierde, sale otra vez. */
  // La versión sube con cada cambio del aviso (ver `avisoReviveExtra.ts`): v2 anunció la llama
  // azul, v3 lo llamó "comodín para revivir la racha", v4 lo volvió ventana emergente.
  const LLAVE_REVIVE_EXTRA = "osfit:revive-extra-visto-v4";
  let reviveExtraVisto = (() => {
    try { return localStorage.getItem(LLAVE_REVIVE_EXTRA) === "1"; } catch { return false; }
  })();

  function alCerrarReviveExtra(): void {
    reviveExtraVisto = true;
    try { localStorage.setItem(LLAVE_REVIVE_EXTRA, "1"); } catch { /* se pierde el recuerdo, no la página */ }
    pintar();
  }

  /** Llave en el navegador para la ventana de Feliz Navidad 2026 (una vez por teléfono). */
  const LLAVE_NAVIDAD = "osfit:navidad-2026-visto";
  let navidadVisto = (() => {
    try { return localStorage.getItem(LLAVE_NAVIDAD) === "1"; } catch { return false; }
  })();

  function alCerrarNavidad(): void {
    navidadVisto = true;
    try { localStorage.setItem(LLAVE_NAVIDAD, "1"); } catch { /* se pierde el recuerdo, no la página */ }
    pintar();
  }

  /**
   * El mes que pidió una notificación del resumen al tocarla: la ventana emergente sale con él
   * aunque ya la hubiera visto (entrenador, 2026-11-24: la notificación lleva al aviso, no
   * directo al resumen).
   */
  let resumenPedido: string | null = null;
  // La ventana emergente se enciende hasta el 1 de diciembre (`lanzamiento.ts`); el diseño ya está.
  const resumenDelAviso = (): string | null =>
    avisoResumenActivo(hoy) ? resumenPedido ?? resumenPorAvisar(resumenes, hoy, resumenVisto, horaEnMazatlan()) : null;
  // El día 1 con la página abierta antes de las 9:00: a esa hora se repinta y sale sola.
  if (hoy.endsWith("-01") && horaEnMazatlan() < HORA_AVISO) {
    const [h, m] = horaEnMazatlan().split(":").map(Number);
    const [hh, mm] = HORA_AVISO.split(":").map(Number);
    setTimeout(() => pintar(), ((hh * 60 + mm) - (h * 60 + m)) * 60_000 + 5_000);
  }

  /** Abre Resumen mensual con la historia de ese mes ya abierta. */
  function verHistoria(mes: string): void {
    // La historia vive en su propia parte (`perezoso.ts`): se abre cuando llega.
    void parteResumen.pedir().then((m) => {
      m.abrirHistoria(mes);
      abrirVentana("resumenMensual");
      irSub("historia", "adelante");
      pintar();
    }).catch(() => {});
  }

  /** El último mes cuyo resumen ya vio (o descartó): la ventana emergente sale una vez por mes. */
  const LLAVE_RESUMEN_VISTO = "osfit:resumen-visto";
  let resumenVisto = (() => {
    try { return localStorage.getItem(LLAVE_RESUMEN_VISTO); } catch { return null; }
  })();

  function marcarResumenVisto(mes: string): void {
    if (resumenVisto === mes) return;
    resumenVisto = mes;
    try { localStorage.setItem(LLAVE_RESUMEN_VISTO, mes); } catch { /* sale otra vez, no es grave */ }
  }

  /** La campaña de "renovar tu rutina" que ya contestó (cualquiera de los dos botones). */
  const LLAVE_CAMBIO_RUTINA = "osfit:cambio-rutina-visto";
  let cambioRutinaVisto = (() => {
    try { return localStorage.getItem(LLAVE_CAMBIO_RUTINA); } catch { return null; }
  })();

  function marcarCambioRutinaVisto(): void {
    const campana = cambioRutinaPorAvisar(cliente?.avisoCambioRutina, cambioRutinaVisto);
    if (!campana) return;
    cambioRutinaVisto = campana;
    try { localStorage.setItem(LLAVE_CAMBIO_RUTINA, campana); } catch { /* sale otra vez, no es grave */ }
  }

  function alDescartarInvitacion(): void {
    invitacionDescartada = true;
    try { localStorage.setItem(LLAVE_INVITACION, "1"); } catch { /* se pierde el recuerdo, no la página */ }
    pintar();
  }

  /**
   * Pide los dos mapas que le tocan, solo la primera vez: una vez listos se quedan en `mapas`
   * y los repintados ya no van a la red. Si falla, se reintenta solo al volver a entrar
   * (`reintentar`): reintentar en cada repintado sería un ciclo, porque el fallo repinta.
   */
  /** Los mapas de su sexo; en Amigos, también los del sexo de con quién se compara. */
  function cargarMapas(reintentar: boolean, sexos?: readonly ("H" | "M")[]): void {
    const sexo = cliente?.sexo;
    const todos = sexos ?? (sexo === "H" || sexo === "M" ? [sexo] : []);
    for (const archivo of todos.flatMap((s) => Object.values(archivosMapa(s)))) {
      const e = mapas[archivo];
      if (e && (e.estado !== "error" || !reintentar)) continue;
      mapas[archivo] = { estado: "cargando" };
      fetch(archivo)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
        .then(
          (svg) => { mapas[archivo] = { estado: "listo", svg }; },
          () => { mapas[archivo] = { estado: "error" }; }
        )
        .finally(() => pintar());
    }
  }

  /**
   * Pide el ranking cada vez que se entra a la ventana: no hay listener que lo mantenga al día,
   * así que entrar es refrescar. Si ya había datos se siguen mostrando mientras llega la
   * respuesta, y si el refresco falla también se quedan: una lista de hace un rato sirve más
   * que una pantalla de error. No repinta al arrancar: quien lo llama ya está pintando.
   */
  /** Mismo patrón que `cargarRanking`: lo viejo se queda a la vista mientras llega lo nuevo. */
  function cargarComparacion(): void {
    const pedido = ++pedidoComparar;
    if (comparacion.estado === "error") comparacion = { estado: "cargando" };
    compararMusculos({}).then(
      (r) => {
        if (pedido !== pedidoComparar) return;
        comparacion = { estado: "listo", personas: r.data.personas, candidatos: r.data.candidatos };
        pintar();
      },
      () => {
        if (pedido !== pedidoComparar) return;
        if (comparacion.estado !== "listo") comparacion = { estado: "error" };
        pintar();
      }
    );
  }

  /** Las subventanas de los juegos: volver de ellas al Arcade no cuenta como entrar. */
  const JUEGOS_DEL_ARCADE: ReadonlySet<IdVentana> = new Set(["juego", "kettlebell", "boxjump", "pesarun", "turboshake", "hitit"]);

  function cargarAdministrador(): void {
    pedirAdministrador(async () => (await datosAdministrador({})).data, pintar);
  }

  function cargarRanking(): void {
    const pedido = ++pedidoRanking;
    if (ranking.estado === "error") ranking = { estado: "cargando" };
    obtenerRanking({}).then(
      (r) => {
        if (pedido !== pedidoRanking) return;
        ranking = { estado: "listo", datos: r.data };
        pintar();
      },
      () => {
        if (pedido !== pedidoRanking) return;
        if (ranking.estado !== "listo") ranking = { estado: "error" };
        pintar();
      }
    );
  }

  /**
   * Resuelve la URL de cada video ANTES de pintar (decisión del brief): así el HTML se arma
   * síncrono y puro. Se limita a los últimos `MAXIMO_VIDEOS` antes de pedirle nada a Storage,
   * no después, para no gastar una llamada por cada quincena del historial. Un `getDownloadURL`
   * que falla (blob borrado, retención a medias) no tumba a los demás: cada uno atrapa su
   * propio error y esa tarjeta queda con `url: null`.
   */
  async function resolverVideos(crudos: VideoResumen[]): Promise<void> {
    videosCrudos = crudos;
    const recientes = ultimosRangoDescendente(crudos, MAXIMO_VIDEOS);
    videos = await Promise.all(
      recientes.map(async (v) => {
        // Sin datos no se pide: la tarjeta queda sin video hasta que apague el modo.
        if (modoSinDatos()) return { ...v, url: null };
        try {
          const url = await urlDeDescarga(v.rutaStorage);
          return { ...v, url };
        } catch {
          return { ...v, url: null };
        }
      })
    );
    pintar();
  }

  /**
   * El saludo vive FUERA de lo que se repinta, y no es un capricho de orden.
   *
   * `observarCliente` y `observarAsistencias` llegan casi a la vez — medido: 2 ms de
   * diferencia — y cada uno repinta. Con el saludo dentro, el segundo repintado borraba el
   * elemento que estaba animándose y lo reemplazaba por uno ya terminado: la máquina de
   * escribir arrancaba y moría a los 2 ms, así que el saludo aparecía de golpe. Sacándolo de
   * ahí, el nodo sobrevive a los repintados y la animación llega hasta el final.
   */
  function prepararEstructura(nombre: string): void {
    if (document.querySelector("#contenido")) return;
    iniciarCronometros();
    // La cabecera (☰ + saludo) y el menú viven fuera de `#contenido` por lo mismo que el
    // saludo: sus nodos tienen estado (la animación, la transición del panel) que un
    // repintado destruiría.
    const barra = barraInferior(BARRA.map(ventana));
    app.innerHTML = `${cabecera(saludo(nombre))}<div id="contenido"></div>` +
      `<div id="videos" hidden></div><div id="juego" hidden></div><div id="kettlebell" hidden></div><div id="boxjump" hidden></div><div id="pesarun" hidden></div><div id="turboshake" hidden></div><div id="hitit" hidden></div><div id="barra">${barra}</div>` +
      `<div id="menu"></div><div id="ruleta"></div>`;
    conectarSaludo();
    conectarCabecera(abrirMenu, () => abrirVentana("ajustes"), () => abrirVentana("notificaciones"));
    // El ← y "Salir al Arcade" de la pausa de los juegos.
    alSalirDelJuego(() => abrirVentana("arcade"));
    conectarBarra(abrirVentana);
    // Jalar desde la orilla derecha abre el menú, solo en las pestañas de la barra.
    conectarDeslizarMenu(() => !menuAbierto() && BARRA.includes(ventanaActiva()), abrirMenu);
    // Con el teclado abierto, la barra de abajo se esconde (en iPhone flotaba a media pantalla).
    vigilarTeclado();
  }

  /** Lo último que se pintó en `#videos`; `null` mientras no se pintó nada. */
  let firmaPintada: string | null = null;

  /**
   * Los videos van FUERA de lo que se repinta, por lo mismo que el saludo: el `<video>` tiene
   * estado propio (posición, buffer ya descargado) y `innerHTML` lo destruye. Con seis
   * listeners vivos más los dos botones de mes, basta con que el entrenador marque una
   * asistencia para que el video que está viendo vuelva a empezar y se recargue con dato móvil.
   *
   * Por eso cambiar de ventana solo oculta el contenedor y nunca lo vacía: al volver, el video
   * sigue donde estaba. Lo que sí se hace al salir es pausarlo, para que no siga sonando
   * detrás de otra ventana.
   */
  function pintarVideos(visible: boolean): void {
    const caja = document.querySelector<HTMLElement>("#videos");
    if (!caja) return;
    if (caja.hidden === visible) {
      caja.hidden = !visible;
      if (!visible) caja.querySelectorAll("video").forEach((v) => v.pause());
    }
    const firma = firmaVideos(videos);
    if (firma === firmaPintada) return;
    firmaPintada = firma;
    caja.innerHTML = tarjetaVideos(videos);
  }

  /** Lo último que se pintó en `#ruleta`; `null` mientras no se pintó nada. */
  let firmaRuletaPintada: string | null = null;

  /**
   * La ruleta se repinta APARTE, por lo mismo que el saludo y los videos: `pintar()` rehace el
   * `innerHTML` de `#contenido` en cada snapshot de Firestore, y una rueda a media vuelta se
   * moriría en cuanto el entrenador marcara una asistencia. Acá el nodo solo se toca cuando
   * cambia el estado del propio modal — igual que `pintarVideos`, comparando contra lo último
   * pintado, porque `pintar()` llama a esta función en CADA snapshot (asistencias, avisos,
   * medallas, logros, cliente, las dos tiradas), y `jugarRuleta` escribe en Firestore antes de
   * responder: esos snapshots pueden llegar a mitad del giro libre o del frenado. Sin la
   * guardia, ese repintado reemplaza el nodo de la rueda por uno sin la clase `.girando` ni el
   * `transform` que `ruletaGiro.ts` le puso a mano, y la rueda se congela en seco.
   */
  function pintarRuleta(): void {
    const caja = document.querySelector<HTMLElement>("#ruleta");
    if (!caja) return;
    const html = modalRuleta();
    if (html === firmaRuletaPintada) return;
    firmaRuletaPintada = html;
    // `innerHTML` reemplaza `#ruleta-rueda` por un nodo nuevo, sin el `transform` que
    // `frenar()` le dejó puesto a mano (ese estilo vive en el DOM, no en el string de
    // `modalRuleta()`). Sin rescatarlo, justo el repintado que muestra el acuse ("cayó en...")
    // haría que la rueda brincara de golpe a su ángulo de reposo, delatando la animación en el
    // instante en que la clienta más está mirando el resultado.
    const ruedaVieja = caja.querySelector<HTMLElement>("#ruleta-rueda");
    const anguloVivo = ruedaVieja ? getComputedStyle(ruedaVieja).transform : null;
    caja.innerHTML = html;
    const ruedaNueva = caja.querySelector<HTMLElement>("#ruleta-rueda");
    if (ruedaNueva && anguloVivo && anguloVivo !== "none") {
      ruedaNueva.style.transition = "none";
      ruedaNueva.style.transform = anguloVivo;
    }
    conectarRuleta(pintarRuleta);
  }

  /** Lo último que se pintó en `#menu`; `null` mientras no se pintó nada. */
  let firmaMenuPintada: string | null = null;

  /**
   * El panel solo se repinta si cambia el nombre. Abrirlo, cerrarlo y cambiar la ventana
   * activa se hacen sobre los nodos que ya están: rehacerlos cortaría la transición, y elegir
   * una ventana cierra el panel justo cuando la activa cambia.
   */
  function pintarMenu(activa: IdVentana, nombre: string): void {
    const caja = document.querySelector<HTMLElement>("#menu");
    if (!caja) return;
    const html = panelMenu(VENTANAS.filter((v) => puedeVer(v, cliente ?? {})), nombre);
    if (html !== firmaMenuPintada) {
      firmaMenuPintada = html;
      caja.innerHTML = html;
      conectarMenu({ abrirVentana, cerrarMenu });
    }
    marcarVentanaActiva(caja.querySelectorAll<HTMLElement>("[data-ventana]"), activa);
    aplicarMenuAbierto(menuAbierto());
  }

  /** La ventana que se pintó la última vez, para volver arriba solo al cambiar de ventana. */
  let ventanaPintada: IdVentana | null = null;
  // El scroll de donde se quedó (`retomar.ts`): se aplica en cuanto la página es tan alta, y se
  // deja de intentar a los pocos segundos (los datos pueden llegar en partes).
  let scrollPorRetomar: { y: number; hasta: number } | null = null;
  // Al llegar una parte que se carga aparte (un juego, el Arcade…), se repinta con ella.
  alCargar(() => pintar());

  function pintar(): void {
    // Con el candado de revocado puesto, ningún listener rezagado lo tapa.
    if (accesoPerdido) return;
    if (!cliente) {
      // Se tira la estructura entera, así que las firmas de videos y ruleta dejan de
      // describir nada.
      firmaPintada = null;
      firmaRuletaPintada = null;
      firmaMenuPintada = null;
      ventanaPintada = null;
      // Callarse mientras el cliente no llegó. Los ocho listeners repintan al llegar, y el de
      // las medallas o el de las asistencias puede ganarle al del cliente —otorgarle algo
      // desde la app es la forma más fácil de provocarlo—: pintar ahí "No encontramos tus
      // datos" es decirle que no existe cuando lo único que pasa es que su documento todavía
      // viene en camino. El esqueleto de carga del HTML aguanta hasta que llegue.
      if (!clienteLlego && !falloDatos) return;
      app.innerHTML = falloDatos
        ? `<div class="tarjeta vacio">
             <div class="vacio-emoji">📡</div>
             <p>No pudimos traer tus datos.</p>
             <p style="color: var(--texto-tenue); font-size: 14px">
               Revisa tu conexión y vuelve a entrar desde tu link.
             </p>
             <p style="color: var(--texto-tenue); font-size: 11px; opacity: 0.7">
               ${falloDatos}${falloSecundario ? ` · ${falloSecundario}` : ""}${huella ? `<br>${huella}` : ""}
             </p>
           </div>`
        : `<div class="tarjeta vacio">
             <p>No encontramos tus datos.</p>
             ${
               falloSecundario
                 ? `<p style="color: var(--texto-tenue); font-size: 11px; opacity: 0.7">${falloSecundario}</p>`
                 : ""
             }
           </div>`;
      return;
    }
    prepararEstructura(cliente.nombre);
    actualizarNombre(cliente.nombre);
    marcarSexoBarra(cliente.sexo);
    // La invitada no ve el botón de Registro (no puede guardar series).
    if (cliente.esInvitada === true) document.querySelector<HTMLElement>('#barra [data-ventana="registro"]')?.setAttribute("hidden", "");
    marcarSinDatos(modoSinDatos());
    const contenido = document.querySelector<HTMLElement>("#contenido");
    if (!contenido) return;

    // Una ventana de pruebas (Mi espacio) que este perfil no tiene: se queda en Inicio.
    const pedida = ventana(ventanaActiva());
    const activa = puedeVer(pedida, cliente) ? pedida : ventana("inicio");
    // Al entrar a Ranking se pide antes de pintar, así un error viejo ya sale como "cargando".
    if (activa.id === "ranking" && activa.id !== ventanaPintada) cargarRanking();
    // El registro de uso del administrador (entrenador, 2026-12-03): cada entrada al Arcade o a
    // Mi rutina. Regresar de un juego al Arcade no es entrar otra vez.
    if ((activa.id === "arcade" || activa.id === "miRutina") && activa.id !== ventanaPintada &&
        !(activa.id === "arcade" && ventanaPintada !== null && JUEGOS_DEL_ARCADE.has(ventanaPintada))) {
      void registrarVisita({ ventana: activa.id }).catch(() => {});
    }
    if (activa.id === "administrador" && activa.id !== ventanaPintada) cargarAdministrador();
    // Al entrar al Arcade se piden las tablas de los juegos (para sus campeones).
    if (activa.id === "arcade" && activa.id !== ventanaPintada) {
      void parteArcade.pedir().then((m) => m.cargarArcade({
        "osfit:torre-tabla": async () => (await tablaDiscos({})).data,
        "osfit:kettlebell-tabla": async () => (await tablaKettlebell({})).data,
        "osfit:boxjump-tabla": async () => (await tablaBoxJump({})).data,
        "osfit:pesarun-tabla": async () => (await tablaPesaRun({})).data,
        "osfit:turboshake-tabla": async () => (await tablaTurboShake({})).data,
        ...(cliente?.esAdministrador === true ? { "osfit:hitit-tabla": async () => (await tablaHitIt({})).data } : {}),
      }, () => { if (ventanaActiva() === "arcade") pintar(); })).catch(() => {});
    }
    // Cada vez y no solo al entrar: si el entrenador le pone el sexo con la ventana abierta,
    // el snapshot del cliente llega aquí y el mapa aparece sin salir y volver.
    if (activa.id === "musculos") cargarMapas(activa.id !== ventanaPintada);
    // La historia de Fuerza del resumen pinta el mismo mapa del cuerpo.
    if (activa.id === "resumenMensual") cargarMapas(false);
    if (activa.id === "comparar") {
      // Sin acceso no se pide: la función lo rechazaría, y la ventana ya lo dice.
      if (activa.id !== ventanaPintada) { parteComparar.listo()?.reiniciarComparar(); if (cliente.sinAccesoAmigos !== true || cliente.adminAmigos === true) cargarComparacion(); }
      cargarMapas(false, parteComparar.listo()?.sexosAComparar(comparacion, cliente.sexo));
    }
    // Resumen mensual también lo usa: la gráfica de kilos por semana de los meses viejos.
    if ((activa.id === "estadisticas" || activa.id === "resumenMensual") && !historialPedido) {
      historialPedido = true;
      observarHistorial(clienteId, (s) => { historial = s; pintar(); });
    }
    // Entrar a Resumen mensual, por donde sea, cuenta como haber visto el del mes que terminó.
    const porAvisar = resumenPorAvisar(resumenes, hoy, resumenVisto, horaEnMazatlan());
    if (activa.id === "resumenMensual" && porAvisar) marcarResumenVisto(porAvisar);
    // Con Notificaciones abierta, todo lo que hay (y lo que llegue mientras) queda leído.
    if (activa.id === "notificaciones" && buzon) buzonVisto = marcarVistas(buzon, almacenBuzon, buzonVisto);
    const noLeidas = sinLeer(buzon, buzonVisto);
    marcarCampana(activa.id === "inicio", noLeidas);
    marcarRacha(activa.id === "inicio" ? rachaCabecera(asistencias, hoy, cliente.reviveExtraOtorgado === true) : null);
    if (noLeidas !== numeroIcono) {
      // El número también en el ícono de la app instalada, donde el teléfono lo permite.
      numeroIcono = noLeidas;
      const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
      (noLeidas > 0 ? nav.setAppBadge?.(noLeidas) : nav.clearAppBadge?.())?.catch(() => {});
    }
    // Al salir de Quejas y sugerencias después de enviar, la próxima vez abre con el campo vacío.
    if (ventanaPintada === "sugerencias" && activa.id !== "sugerencias") reiniciarSugerencias();
    // Al salir de Mi rutina, la próxima vez abre en su rutina y no a media pregunta.
    if (ventanaPintada === "miRutina" && activa.id !== "miRutina") reiniciarMiRutina();
    // Estadísticas abre con unos segundos de órbita (entrenador, 2026-12-03); al salir se olvida.
    if (activa.id === "estadisticas" && ventanaPintada !== "estadisticas") empezarEspera("estadisticas", MS_ESPERA_ESTADISTICAS, pintar);
    if (ventanaPintada === "estadisticas" && activa.id !== "estadisticas") cancelarEspera("estadisticas");
    if (activa.id === "miRutina") pedirPlantillas();
    // Al salir de Notificaciones se olvida el aviso marcado.
    if (ventanaPintada === "notificaciones" && activa.id !== "notificaciones") resaltarAviso(null);
    // Al salir de Resumen mensual se olvida el mes: la próxima vez abre en el mes en curso.
    if (ventanaPintada === "resumenMensual" && activa.id !== "resumenMensual") {
      parteResumen.listo()?.reiniciarResumenMensual();
      document.body.classList.remove("historia-abierta");
    }
    actualizarCabecera(tituloCabecera(activa));
    // El cambio de día hecho en el teléfono manda sobre el documento hasta que el servidor lo
    // tenga; cuando el documento ya dice ese día, se olvida (`enviarCambioDia`).
    const cambio = leerCambio(almacenCambio);
    if (cambio && (cambio.fecha !== hoy || (cambio.enviado &&
      (indiceDeHoy(cliente, hoy) === cambio.diaIndex || Date.now() - (cambio.enviadoEn ?? 0) > VIGENCIA_ENVIADO_MS)))) {
      borrarCambio(almacenCambio);
    }
    const cambioVigente = leerCambio(almacenCambio);
    const datos = {
      cliente: conCambio(cliente, cambioVigente, hoy),
      cambioDiaPendiente: cambioVigente !== null && !cambioVigente.enviado,
      // Lo que ya llegó al servidor y lo calificado en este teléfono que todavía no.
      esfuerzos: { ...esfuerzos, ...esfuerzosPendientes() },
      // Igual: la carita tocada en este teléfono manda mientras el servidor no la tenga.
      estadosDia: { ...estadosDia, ...estadosPendientes() },
      configFacturacion,
      hoy, asistencias, mesVisible, semanaAbierta, ejerciciosAbiertos, yaAviso, medallas, logros,
      tiradaEsteMes, tiradaMesAnterior, ranking, estilo,
      notificaciones: estadoNotificaciones(cliente.notificacionesWeb === true, entornoDelNavegador()),
      invitacionDescartada,
      reviveExtraVisto,
      navidadVisto,
      resumenPorAvisar: resumenDelAviso(),
      cambioRutinaPorAvisar: cambioRutinaPorAvisar(cliente.avisoCambioRutina, cambioRutinaVisto),
      activandoNotificaciones,
      mapas,
      banco,
      indiceBanco: indice,
      sesiones,
      configGrupos,
      pendientes,
      comparacion,
      sinDatos: modoSinDatos(),
      avisaWifi: conexion?.type !== undefined,
      guardandoGifs,
      avisoGifs,
      historial,
      resumenes,
      buzon,
      plantillasVisibles,
    };
    // Al cambiar de ventana, el teclado se cierra antes de borrar el campo donde escribía: si se
    // borra con el teclado arriba, iOS puede dejar la vista corrida (ver `ui/marcoJuego.ts`).
    if (activa.id !== ventanaPintada) {
      const enfocado = document.activeElement;
      if (enfocado instanceof HTMLElement && contenido.contains(enfocado)) enfocado.blur();
    }
    contenido.innerHTML = contenidoDe(activa, datos);
    marcarBotonAtras(contenido);
    pintarVideos(activa.contenedorPropio === "videos");
    // Los juegos son partes aparte (`perezoso.ts`): se piden al abrir uno; mientras llega,
    // "Cargando…". Cerrados, solo se les avisa si ya habían llegado.
    const juego = <M,>(parte: { ya(): M | null; listo(): M | null }, id: string): M | null => {
      if (activa.contenedorPropio !== id) return parte.listo();
      const m = parte.ya();
      if (!m) contenido.innerHTML = cargando();
      return m;
    };
    // En el Arcade y sus juegos no va la barra de abajo: a media partida la tocaban sin querer
    // y se salían del juego (entrenador, 2026-12-01). Antes de montar el juego, para que su
    // marco (`ui/marcoJuego.ts`) se mida ya sin la barra y llegue hasta abajo.
    document.body.classList.toggle("sin-barra", ventanaDeBarra(activa.id) === "arcade");
    // Vidas extra para seguir al morir (con la tienda, para todos desde 2026-12-07).
    const vidas = {
      cargar: async () => bolsa((await miTiendaArcade({})).data),
      usar: async (comprar: boolean) => bolsa((await usarVida({ comprar })).data),
    };
    const cajaJuego = document.querySelector<HTMLElement>("#juego");
    const mDiscos = juego(parteDiscos, "juego");
    if (cajaJuego && mDiscos) mDiscos.mostrarJuego(cajaJuego, activa.contenedorPropio === "juego", { guardar: async (p) => avisarGloton(await guardarArcade("discos")<RespuestaPartida>(p)), tabla: async () => (await tablaDiscos({})).data, nombre: cliente.nombre ?? "", vidas });
    const cajaKettlebell = document.querySelector<HTMLElement>("#kettlebell");
    const mKettlebell = juego(parteKettlebell, "kettlebell");
    if (cajaKettlebell && mKettlebell) mKettlebell.mostrarKettlebell(cajaKettlebell, activa.contenedorPropio === "kettlebell", { guardar: async (p) => avisarGloton(await guardarArcade("kettlebell")<RespuestaPartida>(p)), tabla: async () => (await tablaKettlebell({})).data, nombre: cliente.nombre ?? "", vidas });
    const cajaBoxJump = document.querySelector<HTMLElement>("#boxjump");
    const mBoxJump = juego(parteBoxJump, "boxjump");
    if (cajaBoxJump && mBoxJump) mBoxJump.mostrarBoxJump(cajaBoxJump, activa.contenedorPropio === "boxjump", { guardar: async (p) => avisarGloton(await guardarArcade("boxjump")<RespuestaPartida>(p)), tabla: async () => (await tablaBoxJump({})).data, nombre: cliente.nombre ?? "", vidas });
    const cajaPesaRun = document.querySelector<HTMLElement>("#pesarun");
    const mPesaRun = juego(partePesaRun, "pesarun");
    if (cajaPesaRun && mPesaRun) mPesaRun.mostrarPesaRun(cajaPesaRun, activa.contenedorPropio === "pesarun", { guardar: async (p) => avisarGloton(await guardarArcade("pesarun")<RespuestaPartida>(p)), tabla: async () => (await tablaPesaRun({})).data, nombre: cliente.nombre ?? "", vidas });
    const cajaTurboShake = document.querySelector<HTMLElement>("#turboshake");
    const mTurboShake = juego(parteTurboShake, "turboshake");
    if (cajaTurboShake && mTurboShake) mTurboShake.mostrarTurboShake(cajaTurboShake, activa.contenedorPropio === "turboshake", { guardar: async (p) => avisarGloton(await guardarArcade("turboshake")<RespuestaPartida>(p)), tabla: async () => (await tablaTurboShake({})).data, nombre: cliente.nombre ?? "", vidas });
    const cajaHitIt = document.querySelector<HTMLElement>("#hitit");
    const mHitIt = juego(parteHitIt, "hitit");
    if (cajaHitIt && mHitIt) mHitIt.mostrarHitIt(cajaHitIt, activa.contenedorPropio === "hitit", { guardar: async (p) => avisarGloton(await guardarArcade("hitit")<RespuestaPartida>(p)), tabla: async () => (await tablaHitIt({})).data, vidas, jefeVencido: async (jefe, nivel) => (await enviarOGuardar(colaArcade, clienteId, { tipo: "jefe", jefe, nivel }, mandarArcade, sinRedArcade)).data as { nuevo: boolean; cuchillo: string | null; vencidos?: string[] }, abrirCofreJefe: async () => { const c = (await abrirCofre({ solo: "jefe" })).data; ponerComodinesTienda(c.comodines ?? 0); return c.abiertos ?? []; }, nombre: cliente.nombre ?? "", ponerCuchillo: async (id) => { guardarAspectosLocal((await ponerAspecto({ ranura: "cuchillo", aspecto: id })).data.aspectoPuesto); }, coleccion: async () => { const c = (await miTiendaArcade({})).data; return { aspectos: c.aspectos ?? [], jefes: c.hitItJefes ?? [], puesto: c.aspectoPuesto?.cuchillo ?? null }; } });
    // Con un juego abierto la página no se mueve (el juego es toda la pestaña).
    const conJuego = activa.contenedorPropio === "juego" || activa.contenedorPropio === "kettlebell" || activa.contenedorPropio === "boxjump" || activa.contenedorPropio === "pesarun" || activa.contenedorPropio === "turboshake" || activa.contenedorPropio === "hitit";
    document.body.classList.toggle("con-juego", conJuego);
    pausarFondoAnimado(conJuego);
    // El estilo Navidad de Ajustes ya trae su propio paisaje.
    ponerAmbienteNavidad(activa.id === "inicio" && !conJuego && estilo !== "navidad" && navidadActiva(hoy));
    // Mi espacio también va a toda la pantalla, pero con el ☰ a la vista.
    document.body.classList.toggle("con-espacio", activa.id === "espacio");
    if (!conJuego && activa.id !== "espacio") soltarMarcoJuego();
    pintarMenu(activa.id, cliente.nombre);
    marcarVentanaActiva(document.querySelectorAll<HTMLElement>("#barra [data-ventana]"), ventanaDeBarra(activa.id));
    pintarRuleta();
    if (scrollPorRetomar) {
      const { y, hasta } = scrollPorRetomar;
      if (Date.now() > hasta) scrollPorRetomar = null;
      else requestAnimationFrame(() => {
        window.scrollTo(0, y);
        if (Math.abs(window.scrollY - y) < 4) scrollPorRetomar = null;
      });
    }
    if (activa.id !== ventanaPintada) {
      // Cada ventana arranca arriba. Solo al cambiar: un snapshot no debe mover el scroll.
      if (ventanaPintada !== null) window.scrollTo(0, 0);
      ventanaPintada = activa.id;
    }

    // Las acciones y los meses del calendario solo existen en Inicio. Los listeners se vuelven
    // a colgar en cada repintado: `innerHTML` tira los anteriores junto con los elementos. El
    // estado de las dos acciones no vive acá, sino dentro de sus módulos, justo para que un
    // snapshot a destiempo no lo borre.
    if (activa.id === "espacio") {
      const m = parteEspacio.listo();
      if (m) {
        m.conectarEspacio();
        m.acomodarEspacio();
        requestAnimationFrame(() => m.acomodarEspacio());
      }
    }
    if (activa.id === "musculos") {
      conectarMapa(cliente.sexo, fuerzaDelCliente(datos), cliente.peso ?? null);
      conectarPeso(pintar, (peso) => guardarPeso({ peso }));
      document.querySelector("#abrir-comparar")?.addEventListener("click", () => abrirVentana("comparar"));
      return;
    }
    if (activa.id === "comparar") {
      parteComparar.listo()?.conectarComparar(
        pintar,
        () => { cargarComparacion(); pintar(); },
        () => abrirVentana("musculos"),
        // Lo que ve cambia con lo que eligió (con "nadie" no ve a nadie): se vuelve a pedir.
        (eleccion) => elegirMostrarEnAmigos(eleccion).then((r) => { cargarComparacion(); return r; }),
        (nombre) => batallaAmigos({ nombre }).then((r) => r.data)
      );
      return;
    }
    if (activa.id === "registro") {
      // Después de pintar: `ventanaRegistro` decide en qué vista queda (con un entrenamiento
      // abierto se va a él), y de eso depende lo que va en la cabecera.
      const enCurso = cabeceraRegistro();
      if (enCurso) actualizarCabecera(enCurso.titulo, enCurso.detalle);
      conectarRegistro(datosRegistro(datos), pintar, {
        guardar: (envio) => registrarSesion(envio),
        editar: (envio) => editarSesion(envio),
        borrar: (id) => borrarSesion({ id }),
        encolar: encolarEnvio,
        enviarAhora: enviarCola,
        // Sin esperarla ni avisar si falla: sin internet la marca el entrenamiento al llegar.
        alIniciar: () => { marcarAsistencia({}).catch(() => {}); },
        antesDeIniciar: () => antesDeEntrenar(datosRegistro(datos), datos.cliente.sexo),
        // Inicio es la pantalla de entrada (null): así "volver" a ella retrocede.
        navegar: (vista, modo) => {
          const s = vista === "inicio" ? null : vista;
          if (modo === "marcar") marcarSub(s);
          else irSub(s, modo);
        },
        verMusculos: () => abrirVentana("musculos"),
        apagarSinDatos: () => { cambiarSinDatos(false); },
        calificar: (sesionId, esfuerzo) => { void calificarEsfuerzo(sesionId, esfuerzo, (d) => guardarEsfuerzo(d)); },
      });
      return;
    }
    if (activa.id === "estadisticas") {
      parteEstadisticas.listo()?.conectarEstadisticas(pintar, () => abrirVentana("registro"));
      return;
    }
    if (activa.id === "resumenMensual") {
      parteResumen.listo()?.conectarResumenMensual(pintar, {
        alAbrir: () => irSub("historia", "adelante"),
        alCerrar: () => irSub(null, "volver"),
      });
      return;
    }
    if (activa.id === "notificaciones") {
      // El botón de un aviso que lleva a otra ventana (el resumen del mes que cerró).
      conectarBuzon((v, mes) => {
        if (!VENTANAS.some((x) => x.id === v && !x.oculta)) return;
        if (v === "resumenMensual" && mes) verHistoria(mes);
        else abrirVentana(v as IdVentana);
      });
      return;
    }
    if (activa.id === "facturacion") {
      conectarFacturacion();
      return;
    }
    if (activa.id === "administrador") {
      conectarAdministrador(() => { cargarAdministrador(); pintar(); });
      return;
    }
    if (activa.id === "miRutina") {
      conectarMiRutina(pintar, {
        elegir: (plantillaId, reinicioSemanal) => elegirRutina({ plantillaId, reinicioSemanal }),
        regresar: async () => (await volverARutinaAnterior({})).data,
        guardarPropia: async (envio) => (await guardarRutinaPropia(envio)).data,
        datosArmar: () => ({ rutina: cliente?.rutinaAsignada ?? null, plantillaOrigenId: cliente?.plantillaOrigenId, indiceBanco: indice, banco }),
        pedirPlantillas,
        plantilla: (id) => plantillasVisibles?.find((p) => p.id === id) ?? null,
      });
      return;
    }
    if (activa.id === "sugerencias") {
      conectarSugerencias(pintar, (texto) => enviarSugerencia({ texto }));
      return;
    }
    if (activa.id === "arcade") {
      // La tienda del Arcade (entrenador, 2026-12-03), para todos desde 2026-12-07.
      const tienda = {
        cargar: async () => (await miTiendaArcade({})).data,
        comprar: async (banner: string) => (await comprarBanner({ banner })).data,
        poner: async (banner: string | null) => (await ponerBanner({ banner })).data,
        comprarAspecto: async (aspecto: string) => (await comprarAspecto({ aspecto })).data,
        ponerAspecto: async (ranura: Parameters<typeof ponerAspecto>[0]["ranura"], aspecto: string | null) => (await ponerAspecto({ ranura, aspecto })).data,
        comprarMascota: async (especie: string) => (await comprarMascota({ especie })).data,
        ponerMascota: async (mascota: string | null) => (await ponerMascota({ mascota })).data,
        acompanarMascota: async (mascota: string, si: boolean) => (await acompanarMascota({ mascota, si })).data,
        abrirCofre: async () => {
          const c = (await abrirCofre({ solo: "otros" })).data;
          ponerComodinesTienda(c.comodines ?? 0);
          return c;
        },
        nombrarMascota: async (mascota: string, nombre: string) => (await nombrarMascotaArcade({ mascota, nombre })).data,
        comprarVida: async () => (await comprarVida({})).data,
        comprarComodin: async () => {
          const c = (await comprarComodin({})).data;
          ponerComodinesTienda(c.comodines ?? 0);
          return c;
        },
        alPonerMascota: ponerManada,
        historialMonedas: async () => (await historialMonedas({})).data.movimientos,
        cuenta: clienteId,
        jugadoresArcade: async () => (await jugadoresArcade({})).data.jugadores,
        misPedidos: async () => (await misPedidos({})).data,
        pedirMonedas: async (para: string, cuantas: number, mensaje: string) => { await pedirMonedas({ para, cuantas, ...(mensaje ? { mensaje } : {}) }); },
        graciasPedido: async (para: string) => { await graciasPedido({ para }); },
        repintar: pintar,
      };
      const robos = {
        lista: async () => (await listaRobos({})).data,
        historial: async () => (await historialRobos({})).data,
        mensaje: async (robo: string, texto: string) => (await mensajeRobo({ robo, texto })).data,
        ofrecer: async (robo: string, monedas: number) => (await ofrecerRescate({ robo, monedas })).data,
        responder: async (robo: string, acepta: boolean) => (await responderRescate({ robo, acepta })).data,
        robar: async (o: { victima: string; tipo: string; id: string }) => {
          const d = (await intentarRobo({ victima: o.victima, tipo: o.tipo, id: o.id })).data as Awaited<ReturnType<typeof intentarRobo>>["data"] & { avances?: AvanceMision[] };
          // El aviso de misiones espera a que la ruleta frene: "Logra 2 robos exitosos" no debe adelantar el resultado.
          if (d.avances?.length) { parteArcade.listo()?.misionesDesactualizadas(); window.setTimeout(() => avisarMisiones(d.avances), 4000); }
          return d;
        },
        alRobar: () => parteArcade.listo()?.recargarTiendaArcade(),
      };
      const misiones = {
        cargar: async () => (await misMisiones({})).data,
        reclamar: async (id: string) => (await reclamarMision({ id })).data,
        alReclamar: () => parteArcade.listo()?.recargarTiendaArcade(),
        repintarArcade: () => { if (activa.id === "arcade") pintar(); },
      };
      parteArcade.listo()?.conectarArcade((v) => abrirVentana(v), () => abrirVentana("inicio"), tienda, robos, misiones);
      void avisarAhorroEnergia();
      return;
    }
    if (activa.id === "ranking") {
      conectarRanking(pintar, () => {
        cargarRanking();
        pintar();
      });
      return;
    }
    if (activa.id === "ajustes") {
      conectarAjustes(estilo, (nuevo) => {
        estilo = nuevo;
        subirEstilo(nuevo);
        pintar();
      });
      conectarSinDatos((activo) => { cambiarSinDatos(activo); });
      conectarAutollenado(pintar);
      conectarDescanso(pintar);
      conectarNotificaciones(alActivarNotificaciones, alDescartarInvitacion);
      return;
    }
    if (activa.id !== "inicio") return;
    // El entrenamiento guiado vive en Registro: se arma ahí y se abre esa ventana, así
    // "atrás" regresa a Inicio y lo anotado queda en el mismo borrador que Registro.
    const empezarDesdeInicio = async () => {
      let r = datosRegistro(datos);
      // Sin entrenar a distancia no hay guiado: abre el entrenamiento en blanco, como "Iniciar
      // entrenamiento" de Registro (con su check-in y su asistencia), o el que ya lleve abierto.
      if (datos.cliente.entrenaADistancia !== true) {
        if (entrenamientoAbierto() === "edicion") {
          alert("Estás editando un entrenamiento pasado. Guarda o cancela esos cambios en Registro primero.");
          abrirVentana("registro");
          return;
        }
        if (!entrenamientoAbierto()) {
          if (!(await antesDeEntrenar(r, datos.cliente.sexo))) return;
          if (empezarEnBlanco(r)) marcarAsistencia({}).catch(() => {});
        } else {
          empezarEnBlanco(r);
        }
        abrirVentana("registro");
        return;
      }
      // Sin el banco no se puede ligar ningún ejercicio y saldría un entrenamiento vacío.
      if (!entrenamientoAbierto() && r.banco.length === 0) {
        alert("Todavía estamos cargando tus ejercicios. Intenta otra vez en un momento.");
        return;
      }
      if (entrenamientoAbierto() === "edicion") {
        alert("Estás editando un entrenamiento pasado. Guarda o cancela esos cambios en Registro primero.");
        abrirVentana("registro");
        return;
      }
      if (!entrenamientoAbierto()) {
        if (!(await antesDeEntrenar(r, datos.cliente.sexo))) return;
        // Con la carita recién tocada: el entrenamiento se arma con su peso sugerido ajustado.
        r = datosRegistro({ ...datos, estadosDia: { ...estadosDia, ...estadosPendientes() } });
      }
      if (empezarGuiado(r)) marcarAsistencia({}).catch(() => {});
      abrirVentana("registro");
    };
    const botonEmpezar = document.querySelector("#empezar-entrenamiento");
    botonEmpezar?.addEventListener("click", empezarDesdeInicio);
    // Tocar la carta de hoy (entrenador, 2026-12-18): a distancia es como pulsar "Empezar
    // entrenamiento guiado"; los demás abren Registro vacío. Los botones y enlaces de la carta
    // (ver más, RPE, cambiar el día, hoy no voy) siguen con lo suyo.
    const cartaHoy = document.querySelector<HTMLElement>(".dia-hoy");
    cartaHoy?.classList.add("dh-tocable");
    cartaHoy?.addEventListener("click", (e) => {
      const t = e.target as HTMLElement;
      if (t.closest("button, a, input, select, textarea, label, [role='button']")) return;
      if (botonEmpezar) void empezarDesdeInicio();
      else abrirVentana("registro");
    });
    conectarRpe(pintar, async (semana, desde) => (await conPlazo(cambiarSemana({ semana, desde }), 15_000)).data);
    conectarAccionDia(pintar, (diaIndex) => {
      anotarCambio(almacenCambio, { diaIndex, fecha: hoy });
      void enviarCambioDia();
    });
    conectarAccionFalta(hoy, asistencias, pintar);
    conectarNotificaciones(alActivarNotificaciones, alDescartarInvitacion);
    conectarAvisoReviveExtra(alCerrarReviveExtra);
    conectarAvisoNavidad(alCerrarNavidad);
    conectarAvisoResumen(
      () => {
        const mes = resumenDelAviso();
        if (!mes) return;
        resumenPedido = null;
        marcarResumenVisto(mes);
        verHistoria(mes);
      },
      () => {
        const mes = resumenDelAviso();
        resumenPedido = null;
        if (mes) marcarResumenVisto(mes);
        pintar();
      }
    );
    conectarAvisoCambioRutina(
      () => {
        marcarCambioRutinaVisto();
        empezarTestRutina();
        abrirVentana("miRutina");
        pintar();
      },
      () => {
        marcarCambioRutinaVisto();
        pintar();
      }
    );
    document.querySelector("#dh-mas")?.addEventListener("click", () => {
      ejerciciosAbiertos = !ejerciciosAbiertos;
      pintar();
    });
    document.querySelector("#semana-boton")?.addEventListener("click", () => {
      semanaAbierta = !semanaAbierta;
      if (!semanaAbierta) mesVisible = hoy.slice(0, 7);
      pintar();
      // Desplegado, el mes queda abajo de la pantalla: se recorre lo justo para verlo entero.
      if (semanaAbierta) document.querySelector(".tu-semana")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    document.querySelector("#mes-anterior")?.addEventListener("click", () => {
      mesVisible = moverMes(mesVisible, -1);
      pintar();
    });
    document.querySelector("#mes-siguiente")?.addEventListener("click", () => {
      mesVisible = moverMes(mesVisible, 1);
      pintar();
    });
  }

  /**
   * Si el listener del cliente ya contestó alguna vez, exista o no su documento. Es lo que
   * separa "Firestore dijo que no está" de "todavía no llegó", que hasta hoy se veían igual
   * en pantalla y son cosas distintas.
   */
  let clienteLlego = false;
  /** Lo último que falló del cliente, como `cliente:permission-denied`; `null` si todo va. */
  let falloDatos: string | null = null;
  /** Lo que falló de los listeners de al lado. No tapa la página; se muestra si no hay otra. */
  let falloSecundario: string | null = null;
  /** Qué traía la sesión cuando denegaron. Se pide una sola vez, y solo si deniegan. */
  let huella: string | null = null;
  /** El entrenador revocó el acceso con la página abierta: queda el candado y nada más. */
  let accesoPerdido = false;

  // La credencial antes que los listeners: pedir datos en el hueco entre entrar y que el
  // cliente de Firestore se entere vuelve como `permission-denied`. Sin internet no se puede
  // renovar, y no importa: Firestore muestra lo que tiene guardado en el teléfono.
  // Con el modo sin datos, Firestore ni sale a la red: los listeners entregan lo guardado en el
  // teléfono y la credencial no hace falta hasta que lo apague.
  //
  // Con señal dudosa, igual que con el modo: Firestore sin red. Si no, con la red "prendida"
  // espera unos 10 s a convencerse de que no hay antes de dar lo guardado, y la renovación de
  // la credencial otros tantos. Se vuelve a probar sola hasta que haya internet de verdad.
  //
  // Lo guardado no espera a la prueba (2026-11-26): antes, con señal dudosa, la página se
  // quedaba hasta 3 s (`PLAZO_PRUEBA_MS`) en el esqueleto antes de mostrar nada. Ahora Firestore
  // arranca sin red, los listeners entregan al instante lo que el teléfono tiene guardado, y la
  // prueba corre por detrás: si hay internet, credencial primero y luego la red (el mismo orden
  // de siempre, así nada sale sin credencial); si no, se queda sin red y sigue probando sola.
  // Mientras se prueba cuenta como señal dudosa: la cola no intenta mandar nada todavía.
  if (modoSinDatos()) await redDeFirestore(false).catch(() => {});
  else {
    senalDudosa = true;
    await redDeFirestore(false).catch(() => {});
    const conRed = async (): Promise<void> => {
      senalDudosa = false;
      // Con el modo puesto mientras tanto, la red la prende `cambiarSinDatos` al quitarlo.
      if (modoSinDatos()) return;
      await credencialLista().catch(() => {});
      await redDeFirestore(true).catch(() => {});
      void enviarCambioDia();
      enviarCola();
    };
    void pruebaDeRed.then((hay) => {
      if (hay) { void conRed(); return; }
      esperarRed(probarRed, () => { void conRed(); }, {
        cada: (f, ms) => { const reloj = setInterval(f, ms); return () => clearInterval(reloj); },
        alVolver: (f) => {
          window.addEventListener("online", f);
          document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") f();
          });
        },
      });
    });
  }

  // Lo que se terminó sin internet sale en cuanto hay señal.
  enviarCola();
  window.addEventListener("online", enviarCola);
  setInterval(enviarCola, 60_000);
  // Lo del Arcade hecho sin internet, igual (`colaArcade.ts`).
  enviarArcade();
  window.addEventListener("online", enviarArcade);
  setInterval(enviarArcade, 60_000);
  // El cambio de día hecho sin internet, igual.
  void enviarCambioDia();
  window.addEventListener("online", () => { void enviarCambioDia(); });
  setInterval(() => { void enviarCambioDia(); }, 60_000);

  revisarCierreAutomatico();
  setInterval(revisarCierreAutomatico, 60_000);
  // La copia del entrenamiento abierto: la pendiente, y la del que ya estaba abierto al entrar.
  {
    const abierto = borradorAbierto();
    const r = abierto ? respaldoDeBorrador(abierto) : null;
    if (r) respaldo.anotar(r); else void respaldo.mandar();
  }
  window.addEventListener("online", () => { void respaldo.mandar(); });
  setInterval(() => { void respaldo.mandar(); }, 60_000);
  document.addEventListener("visibilitychange", () => { void respaldo.mandar(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") revisarCierreAutomatico();
  });

  alBloquear(() => mostrarAvisoSinDatos(
    "Esto necesita internet y tienes el modo sin datos.",
    () => { cambiarSinDatos(false); },
    () => {}
  ));
  conexion?.addEventListener("change", revisarWifi);
  revisarWifi();

  // Una vez por carga y sin esperarla: es para la ficha del entrenador, no para ella. Si
  // falla, esta apertura no queda anotada y nada más.
  registrarEntrada({ plataforma: plataforma(navigator.userAgent) }).catch(() => {});

  alVolverDatos((origen) => {
    // Volvió: se borra su error. Sin esto, un tropiezo al arrancar dejaría la pantalla de la
    // antena puesta aunque los datos ya estuvieran llegando.
    if (origen === "cliente") falloDatos = null;
    else if (falloSecundario?.startsWith(`${origen}:`)) falloSecundario = null;
  });

  alPerderAcceso(() => {
    if (accesoPerdido) return;
    accesoPerdido = true;
    cerrarSesion();
    mostrarEnlaceInvalido("revocado");
  });

  alFallarDatos((origen, error) => {
    const marca = `${origen}:${error.code}`;
    // Solo el cliente se lleva la pantalla. Que muera un listener de al lado —un aviso que
    // todavía no existe, unos videos que no cargan— no es razón para taparle la página
    // entera: se anota, se ve si de todos modos no hay nada que pintar, y ya.
    if (origen !== "cliente") {
      falloSecundario = marca;
      return;
    }
    falloDatos = marca;
    pintar();
    // La huella llega tarde a propósito: leer el token es asíncrono y la pantalla no puede
    // esperarla. Cuando llega, se repinta con ella.
    if (error.code === "permission-denied" && !huella) {
      huellaDeLaSesion().then((h) => {
        huella = h;
        pintar();
      });
    }
  });

  // Al tocar una notificación se abre Notificaciones con ese aviso marcado (`sw.js`): por la
  // dirección si la página estaba cerrada, por mensaje del service worker si estaba abierta.
  // Ver `abrirDesdeAviso.ts`. Aquí y no antes: `pintar()` usa el estado declarado arriba.
  // Notificaciones va oculta del menú (se entra por la campana), pero un aviso sí la abre.
  const idsVentanas = VENTANAS.filter((v) => !v.oculta || v.id === "notificaciones").map((v) => v.id);
  const abrirDesdeAviso = (a: Abrir | null): void => {
    if (!a) return;
    // La notificación del resumen abre Inicio con la ventana emergente de ese mes (`sw.js`).
    if (a.ventana === "inicio" && a.mes) {
      // Antes del 1 de diciembre no hay ventana emergente: la notificación abre ese mes directo.
      if (!avisoResumenActivo(hoy)) { verHistoria(a.mes); return; }
      resumenPedido = a.mes;
    }
    if (a.ventana === "resumenMensual" && a.mes) { verHistoria(a.mes); return; }
    if (a.ventana === "notificaciones") resaltarAviso(a.aviso);
    if (ventanaActiva() === a.ventana) pintar();
    else abrirVentana(a.ventana as IdVentana);
  };
  const deLaDireccion = abrirDeLaDireccion(location.search, idsVentanas);
  if (location.search.includes("abrir=")) {
    // Antes de abrir la ventana: su entrada nueva hereda la dirección, y no debe llevar el `?abrir`.
    history.replaceState(history.state, "", direccionSinAbrir(location.pathname, location.search, location.hash));
  }
  abrirDesdeAviso(deLaDireccion);
  // Si el teléfono la cerró estando en el fondo y se vuelve a abrir pronto, se retoma donde se
  // quedó (`retomar.ts`). Un aviso tocado manda sobre esto.
  const almacenLugar = (() => { try { return localStorage; } catch { return null; } })();
  const lugar = deLaDireccion ? null : lugarARetomar(almacenLugar, Date.now(), VENTANAS.map((v) => v.id));
  if (lugar) {
    abrirVentana(lugar.ventana as IdVentana);
    if (lugar.scroll > 0) {
      scrollPorRetomar = { y: lugar.scroll, hasta: Date.now() + 6000 };
      // Si ella ya movió la página, no se la regresa.
      const soltar = (): void => { scrollPorRetomar = null; };
      window.addEventListener("touchstart", soltar, { once: true, passive: true });
      window.addEventListener("wheel", soltar, { once: true, passive: true });
    }
  }
  const anotar = (): void => anotarLugar(almacenLugar, ventanaActiva(), window.scrollY, Date.now());
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") anotar(); });
  window.addEventListener("pagehide", anotar);
  navigator.serviceWorker?.addEventListener("message", (e) => abrirDesdeAviso(abrirDelMensaje(e.data, idsVentanas)));

  /**
   * El check-in "¿Cómo llegas hoy?" antes de empezar un entrenamiento nuevo (2026-12-10): la hoja
   * de las caritas, en cada entrenamiento nuevo y no una vez al día (entrenador: si borra el
   * entrenamiento e inicia otro, que vuelva a preguntar). Con uno abierto no se llama. Guarda la carita (que ya ajusta el peso
   * sugerido en el siguiente pintado) y, ya en el entrenamiento, el aviso de la esquina. False si
   * cerró la hoja: no se empieza.
   */

  async function antesDeEntrenar(d: DatosRegistro, sexo: "H" | "M" | null | undefined): Promise<boolean> {
    const r = await preguntarEstado(sexo);
    if (r === null) return false;
    void anotarEstado(hoy, r, (x) => guardarEstadoDia(x));
    // `d.semana` es la de la semana, sin ajuste: todavía no había carita.
    const texto = d.semana ? textoAvisoEstado(d.semana, r) : textoAvisoEstado({ objetivo: 0, fase: "base" }, "normal");
    // Después de abrir el entrenamiento, para que el aviso salga sobre él.
    window.setTimeout(() => avisarEstado(r, texto), 350);
    return true;
  }

  // "¿Qué tan pesado estuvo?" que se calificó sin internet: se manda ahora y al volver la señal.
  const reenviar = () => {
    void reenviarEsfuerzos((d) => guardarEsfuerzo(d));
    void reenviarEstados((d) => guardarEstadoDia(d));
  };
  reenviar();
  window.addEventListener("online", reenviar);

  let mascotaRevisada = false;
  /** Lo último que dijo su documento del estilo; ver `decidirEstiloDeLaCuenta`. */
  let estiloDeLaCuenta: string | undefined;
  let yaContestoElServidor = false;
  observarCliente(clienteId, (c, delServidor) => {
    cliente = c;
    clienteLlego = true;
    // Las mascotas que acompañan (entrenador, 2026-12-06), para todos desde 2026-12-07: salen con
    // las que quedaron en el teléfono y luego se confirman con el servidor.
    if (c && !mascotaRevisada) {
      mascotaRevisada = true;
      ponerManada(manadaGuardada());
      miTiendaArcade({}).then((r) => {
        ponerManada(manadaDe(r.data));
        companeroTriste(!poderActivo(r.data));
        // Los comodines extra de la tienda, para la tarjeta de revivir la racha.
        ponerComodinesTienda(r.data.comodines ?? 0);
        pintar();
      }, () => {});
    }
    seguirSede(c?.sede ?? null);
    // Antes de pintar: así el primer repintado ya sale con los colores buenos y la página no
    // parpadea de morado al color de la clienta.
    aplicarPaleta(c?.paletaWeb, document.documentElement);
    if (c) {
      const { aplicar, subir } = decidirEstiloDeLaCuenta(
        c.estiloWeb, estiloDeLaCuenta, delServidor && !yaContestoElServidor, estilo
      );
      estiloDeLaCuenta = c.estiloWeb;
      if (delServidor) yaContestoElServidor = true;
      // Sin transición: no lo eligió ella en este momento, solo se está poniendo al día.
      if (aplicar && aplicar !== estilo) {
        estilo = aplicar;
        ponerEstilo(aplicar);
      }
      if (aplicar) guardarEstilo(aplicar, almacenDeEstilo());
      if (subir) subirEstilo(subir);
    }
    // Con el permiso ya dado, se manda el token vigente una vez por carga: FCM puede rotarlo
    // y así el servidor nunca se queda con uno muerto. Si falla, no se le muestra nada a la
    // clienta; la próxima carga lo vuelve a intentar.
    if (!tokenSincronizado && c?.notificacionesWeb === true &&
        estadoNotificaciones(true, entornoDelNavegador()) === "activadas") {
      tokenSincronizado = true;
      sincronizarToken().catch(() => {});
    }
    pintar();
  });
  // "Te están pidiendo monedas" (entrenador, 2026-12-08): al abrir la app y al volver a ella, en
  // cualquier pantalla, una vez por pedido (`ui/pedidoPopup.ts`).
  const apiPopup: ApiPopupPedido = {
    cargar: async () => (await misPedidos({})).data,
    responder: async (de, dar, mensaje) => (await responderPedido({ de, dar, ...(mensaje ? { mensaje } : {}) })).data,
    // Al dar: el contador del Arcade baja al instante y luego se confirma con el servidor.
    alResponder: (dadas) => {
      const arcade = parteArcade.listo();
      arcade?.restarMonedasTienda(dadas);
      arcade?.recargarTiendaArcade();
    },
  };
  revisarPedidos(apiPopup, true);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") revisarPedidos(apiPopup); });
  observarAsistencias(clienteId, (a) => { asistencias = a; pintar(); });
  observarAvisoFalta(clienteId, hoy, (a) => { yaAviso = a; pintar(); });
  observarMedallas(clienteId, (m) => { medallas = m; pintar(); });
  observarLogrosPersonales(clienteId, (l) => { logros = l; pintar(); });
  observarVideos(clienteId, (v) => { resolverVideos(v); });
  observarBanco((b) => {
    bancoCrudo = b;
    banco = bancoEnSede(b, factoresSede);
    indice = indiceBanco(b);
    pintar();
  });
  observarSesiones(clienteId, (s) => { sesiones = s; pintar(); });
  observarEsfuerzos(clienteId, (e) => { esfuerzos = e; pintar(); });
  observarEstadosDia(clienteId, (e) => {
    estadosDia = Object.fromEntries(Object.entries(e).filter((x): x is [string, EstadoDia] => (ESTADOS as readonly string[]).includes(x[1])));
    pintar();
  });
  observarConfigFacturacion((c) => { configFacturacion = c; pintar(); });
  observarBuzon(clienteId, (b) => { buzon = b; pintar(); });
  // Desde el arranque y no al abrir la ventana: la ventana emergente de Inicio necesita saber
  // si ya cerró el mes. Son pocos documentos (uno por mes).
  observarResumenesMensuales(clienteId, (r) => { resumenes = r; pintar(); });
  observarConfigGrupos((c) => { configGrupos = c; pintar(); });
  observarTirada(clienteId, hoy.slice(0, 7), (t) => { tiradaEsteMes = t; pintar(); });
  observarTirada(clienteId, mesAnterior(hoy.slice(0, 7)), (t) => {
    tiradaMesAnterior = t;
    pintar();
  });
}

// Siempre vertical. Turbo Shake no necesita girar la pantalla: ya se dibuja rotado 90° por dentro.
// `lock` solo existe en Android (iPhone no lo permite; ahí el aviso de CSS tapa la pantalla).
(screen.orientation as { lock?: (o: string) => Promise<void> } | undefined)?.lock?.("portrait")?.catch(() => {});
document.body.insertAdjacentHTML("beforeend", '<div id="aviso-vertical" aria-hidden="true">Gira el teléfono a vertical</div>');

/**
 * El service worker guarda la página en el teléfono para que abra sin internet (`sw.js`).
 * Antes solo se registraba al activar los avisos; ahora siempre, y después de cargar para no
 * competir con el arranque.
 */
// Con el modo sin datos no se registra: registrar revisa en la red si hay un `sw.js` nuevo, y
// el que ya está instalado sigue sirviendo la página.
if ("serviceWorker" in navigator && !modoSinDatos()) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

// Con la página abierta desde antes de un deploy, ofrecer actualizar (`version.ts`).
vigilarVersion(__VERSION__, () => versionNuevaLista(ventanaActiva));
// La página abre de lo guardado y el service worker revisa por detrás: si guardó una versión
// nueva, avisa para ofrecer actualizar (`public/sw.js`).
navigator.serviceWorker?.addEventListener("message", (e) => {
  if ((e.data as { tipo?: string } | null)?.tipo === "version-lista") versionNuevaLista(ventanaActiva);
});

arrancar();

import type {
  Asistencia, Cliente, ConfigFacturacion, ConfigGrupos, EjercicioBanco, EntradaBuzon, LogroPersonalOtorgado, MedallaOtorgada, ResumenMensualGuardado, Sesion,
} from "./datos";
import { enEspera, vistaEspera } from "./ui/orbita";
import { ventanaBuzon } from "./ui/buzon";
import { ventanaFacturacion } from "./ui/facturacion";
import type { IdEstilo } from "./estilo";
import type { Tirada } from "./tirada";
import { recordatorioPago } from "./pago";
import { botonEntrenar, diaDeHoy, indiceDeHoy, tarjetaDia } from "./ui/tarjetaDia";
import { entrenamientoAbierto, ventanaRegistro, type DatosRegistro } from "./ui/registro";
import { molestiasQueCuida } from "./cuidaMolestia";
import type { IndiceBanco } from "./banco";
import { tarjetaRecordatorioPago } from "./ui/tarjetaRecordatorioPago";
import { tarjetaSemana } from "./ui/tuSemana";
import { accionDia, diaCambiable, modalCambioDia } from "./ui/accionDia";
import { inicioDelCiclo, semanaDelCiclo, sugerencia } from "./ciclo";
import { esfuerzoCorregido, semanaDelDia, type EstadoDia } from "./estadoDia";
import { ajusteVigente, barraCiclo, modalRpe, notaRpe, pastillaRpe } from "./ui/rpe";
import { accionHoyNoPuedo, tarjetaRevivir } from "./ui/accionFalta";
import { tarjetaAutollenado, tarjetaDescanso } from "./ui/tarjetaUnidadPeso";
import { descansoActivo } from "./descanso";
import { autollenarActivo } from "./autollenado";
import { seccionVacia, tarjetaLogrosPersonales, tarjetaMedallas } from "./ui/tarjetaInsignias";
import { tarjetaRanking, type EstadoRanking } from "./ui/tarjetaRanking";
import { tarjetaAjustes } from "./ui/tarjetaAjustes";
import { tarjetaSinDatos } from "./ui/tarjetaSinDatos";
import type { DatosEstadisticas } from "./ui/estadisticas";
import { ventanaSugerencias } from "./ui/sugerencias";
import { ventanaMiRutina } from "./ui/miRutina";
import { ventanaAdministrador } from "./ui/administrador";
import type { PlantillaVisible } from "./recomendarRutina";
import type { DatosResumenMensual, MesDeLista } from "./ui/resumenMensual";
import { cargando, parteArcade, parteComparar, parteEspacio, parteEstadisticas, parteResumen } from "./perezoso";
import { compararFuerza, kgPorSemana, mejoresAntes, mesAnterior, mesesConActividad, resumenDelMes, ultimoDiaDe, type ResumenMensual } from "./resumenMensual";
import { invitacionNotificaciones, seccionNotificaciones } from "./ui/tarjetaNotificaciones";
import type { EstadoNotificaciones } from "./notificaciones";
import { archivosMapa, tarjetaMusculos, type EstadoSvg } from "./ui/mapaMuscular";
import { bloquePeso } from "./ui/pesoCorporal";
import type { EstadoComparar } from "./ui/comparar";
import { promedioMinutos } from "./racha";
import { avisoReviveExtra } from "./ui/avisoReviveExtra";
import { avisoFelizNavidad } from "./ui/navidadInicio";
import { avisoResumen } from "./ui/avisoResumen";
import { avisoCambioRutina } from "./ui/avisoCambioRutina";
import { resumenSemana } from "./registro";
import { edadEn, fuerzaPorMusculo, pesoParaFuerza, type FuerzaMusculo } from "./fuerza";

/**
 * Las ventanas de la página y lo que pinta cada una.
 *
 * Es el único lugar que dice qué ventanas existen: el menú lateral se arma de esta lista y
 * `pintar()` en `main.ts` solo pregunta cuál está activa. Agregar una ventana es sumar su id
 * al tipo y una entrada a `VENTANAS`; si necesita datos nuevos, un campo en `DatosCliente` y
 * su listener en `main.ts`. Ver `docs/superpowers/specs/2026-09-24-menu-lateral-ventanas-design.md`.
 */

export type IdVentana =
  | "inicio" | "musculos" | "registro" | "comparar" | "miRutina" | "estadisticas"
  | "ranking" | "medallas" | "logros" | "videos" | "ajustes" | "resumenMensual" | "notificaciones" | "sugerencias" | "facturacion" | "arcade" | "juego" | "kettlebell" | "boxjump" | "pesarun" | "turboshake" | "hitit" | "espacio" | "administrador";

/** Todo lo que los listeners de Firestore tienen a mano en cada repintado. */
export interface DatosCliente {
  cliente: Cliente;
  /** Hay un cambio de día hecho sin internet que todavía no llega al servidor (`cambioDia.ts`). */
  cambioDiaPendiente?: boolean;
  /** Cómo pagar (`configFacturacion/datos`), igual para todas; null mientras no se configure. */
  configFacturacion?: ConfigFacturacion | null;
  /** Sus calificaciones de RPE ("¿Qué tan pesado estuvo?") por id de sesión. */
  esfuerzos?: Record<string, number>;
  /** Sus caritas de "¿Cómo llegas hoy?" por fecha (`estadoDia.ts`), con las que no se han mandado. */
  estadosDia?: Record<string, EstadoDia>;
  hoy: string;
  asistencias: Asistencia[];
  mesVisible: string;
  /** Si "Tu semana" está desplegada con el mes completo. */
  semanaAbierta?: boolean;
  /** Si la lista de ejercicios del día está desplegada completa ("Ver N ejercicios más"). */
  ejerciciosAbiertos?: boolean;
  yaAviso: boolean;
  medallas: MedallaOtorgada[];
  logros: LogroPersonalOtorgado[];
  tiradaEsteMes: Tirada | null;
  tiradaMesAnterior: Tirada | null;
  /** Lo último que devolvió `obtenerRanking`; lo carga `main.ts` al entrar a la ventana. */
  ranking: EstadoRanking;
  /** El estilo elegido en Ajustes: el de su cuenta, o el que este navegador recuerda mientras llega. */
  estilo: IdEstilo;
  /** Qué ofrecerle sobre notificaciones; lo calcula `main.ts` en cada repintado. */
  notificaciones: EstadoNotificaciones;
  /** Si ya dijo "Ahora no" a la invitación de Inicio. Lo guarda el navegador. */
  invitacionDescartada: boolean;
  /** Si ya cerró el aviso del revive extra por racha de 30. Lo guarda el navegador. */
  reviveExtraVisto: boolean;
  /** Si ya cerró la ventana de "¡Feliz Navidad!" de 2026. Lo guarda el navegador. */
  navidadVisto?: boolean;
  /** El mes cuyo resumen hay que anunciar con la ventana emergente de Inicio; null si ninguno. */
  resumenPorAvisar?: string | null;
  /** La campaña de "renovar tu rutina" por anunciar con la ventana emergente de Inicio; null si ninguna. */
  cambioRutinaPorAvisar?: string | null;
  /** Mientras el permiso y el registro están en curso: el botón se deshabilita. */
  activandoNotificaciones: boolean;
  /** Los SVG del mapa muscular por archivo; los pide `main.ts` al entrar a Músculos. */
  mapas: Readonly<Record<string, EstadoSvg>>;
  /** El banco de ejercicios; vacío mientras no llega. */
  banco: readonly EjercicioBanco[];
  indiceBanco: IndiceBanco;
  /** Sus últimas sesiones registradas; null mientras no llegan. */
  sesiones: Sesion[] | null;
  /** Los ejercicios por grupo que configuró el entrenador; null si no hay configuración. */
  configGrupos: ConfigGrupos | null;
  /** Entrenamientos terminados sin internet que esperan a mandarse (`cola.ts`). */
  pendientes?: number;
  /** Lo que devolvió `compararMusculos`; lo pide `main.ts` al entrar a Amigos. */
  comparacion?: EstadoComparar;
  /** El modo sin datos de Ajustes (`sinDatos.ts`). Lo guarda el navegador. */
  sinDatos?: boolean;
  /** Si este navegador dice cuándo hay Wi-Fi (en iPhone no). */
  avisaWifi?: boolean;
  /** Al prender el modo sin datos, el avance de los GIF que se bajan antes de cortar la red. */
  guardandoGifs?: { hechos: number; total: number } | null;
  /** Cuántos GIF no se pudieron guardar la última vez, en palabras; null si todo salió. */
  avisoGifs?: string | null;
  /** Todo su historial, para Estadísticas; null mientras no llega (se pide al abrir esa ventana). */
  historial?: Sesion[] | null;
  /** Sus meses cerrados, para Resumen mensual; null mientras no llegan (se piden al abrir esa ventana). */
  resumenes?: ResumenMensualGuardado[] | null;
  /** Las notificaciones que se le mandaron; null mientras llegan (se piden al abrir esa ventana). */
  buzon?: EntradaBuzon[] | null;
  /** Las plantillas de Mi rutina; null mientras llegan (se piden al abrir esa ventana). */
  plantillasVisibles?: PlantillaVisible[] | null;
}

/** Lo que necesita Estadísticas. Mientras llega el historial completo, usa las últimas que ya hay. */
export function datosEstadisticas(d: DatosCliente): DatosEstadisticas {
  const { sexo, peso, porcentajeGrasa, anioNacimiento } = d.cliente;
  const conSexo = sexo === "H" || sexo === "M";
  const perfil = conSexo && peso
    ? { sexo, peso: pesoParaFuerza(peso, sexo, porcentajeGrasa), edad: edadEn(anioNacimiento, d.hoy) }
    : null;
  return {
    sesiones: d.historial ?? d.sesiones,
    cargandoHistorial: !d.historial,
    banco: d.banco,
    hoy: d.hoy,
    sexo: conSexo ? sexo : null,
    perfil,
    fuerza: fuerzaDelCliente(d),
    peso: peso ?? null,
  };
}

/**
 * Lo que necesita Resumen mensual. Los meses cerrados salen de lo que guardó `cerrarMes`; el mes
 * en curso se calcula aquí con el mismo módulo, con corte en hoy. El mes que acaba de cerrar
 * también se calcula aquí mientras `cerrarMes` no lo congela (de 00:00 a 00:30 del día 1, o si
 * la corrida falló): con las sesiones que hay alcanza para un mes. Más atrás no, porque la página
 * no tiene todo su historial y saldría incompleto.
 */
/** Los SVG del mapa del cuerpo (frente y espalda) de su sexo, si ya llegaron. */
function mapaDe(d: DatosCliente, sexo: "H" | "M"): { frente: string; espalda: string } | null {
  const { frente, espalda } = archivosMapa(sexo);
  const f = d.mapas[frente];
  const e = d.mapas[espalda];
  return f?.estado === "listo" && e?.estado === "listo" ? { frente: f.svg, espalda: e.svg } : null;
}

export function datosResumenMensual(d: DatosCliente, elegido: string | null): DatosResumenMensual {
  const mesDeHoy = d.hoy.slice(0, 7);
  const recienCerrado = mesAnterior(mesDeHoy);
  const sesiones = d.historial ?? d.sesiones ?? [];
  const guardados = new Map((d.resumenes ?? []).map((r) => [r.mes, r]));
  const conActividad = new Set(mesesConActividad(d.asistencias, sesiones));

  const cerrados = new Set([...guardados.keys()].filter((m) => m < mesDeHoy));
  if (conActividad.has(recienCerrado)) cerrados.add(recienCerrado);
  const meses: MesDeLista[] = [
    ...(conActividad.has(mesDeHoy) ? [{ mes: mesDeHoy, enCurso: true }] : []),
    ...[...cerrados].sort().reverse().map((mes) => ({ mes, enCurso: false })),
  ];

  const { sexo, peso, porcentajeGrasa, anioNacimiento, rutinaAsignada } = d.cliente;
  const perfil = {
    sexo: sexo === "H" || sexo === "M" ? sexo : null,
    peso: peso ?? null,
    porcentajeGrasa: porcentajeGrasa ?? null,
    anioNacimiento: anioNacimiento ?? null,
    nombresDias: (rutinaAsignada?.dias ?? []).map((dia, i) => dia.nombreDia?.trim() || `Día ${i + 1}`),
  };
  const resumenDe = (mes: string): ResumenMensual | null => {
    const guardado = guardados.get(mes);
    if (guardado) return guardado;
    if (mes !== mesDeHoy && mes !== recienCerrado) return null;
    return resumenDelMes({
      mes, corte: mes === mesDeHoy ? d.hoy : ultimoDiaDe(mes),
      asistencias: d.asistencias, sesiones, banco: d.banco, perfil,
    });
  };

  const i = Math.max(0, meses.findIndex((m) => m.mes === elegido));
  const actual = meses[i] ?? null;
  const resumen = actual ? resumenDe(actual.mes) : null;
  const previo = meses[i + 1] ? resumenDe(meses[i + 1].mes) : null;
  return {
    cargando: d.resumenes == null,
    meses,
    mes: actual?.mes ?? null,
    resumen,
    enCurso: actual?.enCurso ?? false,
    hoy: d.hoy,
    sexo: perfil.sexo,
    cambios: compararFuerza(resumen?.fuerza ?? null, previo?.fuerza ?? null),
    // El "+X % vs <mes>": solo contra el mes de justo antes y con el elegido ya cerrado.
    anterior: actual && !actual.enCurso
      ? (meses[i + 1]?.mes === mesAnterior(actual.mes) ? previo : null)
      : null,
    // Récords: contra todo su historial anterior, así que solo con el historial completo.
    previas: resumen && d.historial ? mejoresAntes(actual!.mes, d.historial, d.banco, resumen.marcas.map((m) => m.ejercicioId)) : null,
    nombre: d.cliente.nombre,
    // El mapa del cuerpo para la historia de Fuerza: los SVG que ya carga Músculos.
    mapa: perfil.sexo ? mapaDe(d, perfil.sexo) : null,
    // La gráfica de kilos por semana sale de las sesiones crudas: con el historial completo
    // (se pide al abrir la ventana) o, mientras llega, con las últimas que ya hay.
    semanas: actual && resumen && resumen.entrenamiento.sesiones > 0
      ? kgPorSemana(actual.mes, actual.enCurso ? d.hoy : ultimoDiaDe(actual.mes), sesiones, d.banco)
      : null,
  };
}

/** Lo que necesita Registro, armado de lo que hay en cada repintado. Lo usa también `main.ts`. */
export function datosRegistro(d: DatosCliente): DatosRegistro {
  return {
    hoy: d.hoy,
    dia: diaDeHoy(d.cliente, d.hoy, d.asistencias),
    banco: d.banco,
    indice: d.indiceBanco,
    sesiones: d.sesiones,
    config: d.configGrupos,
    pendientes: d.pendientes ?? 0,
    promedioMinutos: promedioMinutos(d.asistencias),
    fuerza: (sesiones) => fuerzaDelCliente({ ...d, sesiones: [...sesiones] }),
    sexo: d.cliente.sexo === "H" || d.cliente.sexo === "M" ? d.cliente.sexo : null,
    // Para el peso sugerido de cada serie (`pesoSugerido.ts`).
    // Con la carita de hoy ("¿Cómo llegas hoy?"): mueve el RPE con que se calcula.
    semana: semanaDelDia(rpeDeLaSemana(d).semana, d.estadosDia?.[d.hoy]),
    estadoHoy: d.estadosDia?.[d.hoy] ?? null,
    estadosDia: d.estadosDia ?? {},
    esfuerzos: d.esfuerzos ?? {},
    cuida: molestiasQueCuida(d.cliente.rutinaAsignada),
    sede: d.cliente.sede ?? null,
  };
}

export interface Ventana {
  id: IdVentana;
  titulo: string;
  icono: string;
  /**
   * `pie` se pega al fondo del menú, separado del resto. `barra` no sale en el menú: vive solo
   * en la barra de abajo (ver `BARRA`). `sub` tampoco: se abre desde dentro de otra ventana
   * (`PADRE` en `navegacion.ts`).
   */
  grupo: "principal" | "pie" | "barra" | "sub";
  /** No sale en el menú: la función está apagada pero su código se queda. */
  oculta?: boolean;
  /**
   * Solo la ve quien tiene ese interruptor en su perfil (para probar algo antes de darlo a
   * todos). Sin él no sale en el menú y tampoco se abre: se queda en Inicio.
   */
  soloCon?: "pruebasEspacio" | "pruebasMiRutina" | "esAdministrador";
  /** Se puede abrir, pero todavía muestra "Muy pronto". */
  proximamente?: boolean;
  /** Lo que va dentro de `#contenido`. */
  pintar?: (d: DatosCliente) => string;
  /**
   * La ventana vive en un contenedor fuera del repintado: los videos (el `<video>` tiene estado
   * propio que `innerHTML` destruiría, ver `pintarVideos` en `main.ts`) y el minijuego (su
   * canvas a media partida, ver `mostrarJuego`).
   */
  contenedorPropio?: "videos" | "juego" | "kettlebell" | "boxjump" | "pesarun" | "turboshake" | "hitit";
}

/**
 * Lo que hoy es "hoy": el recordatorio de pago (si toca), el día con "▶ Empezar
 * entrenamiento" y sus dos acciones, la
 * invitación a activar las notificaciones (si toca), "Tu semana" (que se despliega al mes) y
 * revivir la racha, en ese orden. La racha va junto al nombre, en la cabecera
 * (`rachaCabecera`). El recordatorio va primero porque es lo único de la página con fecha
 * límite. Cada acción vive junto al dato del que habla: cambiar el día y avisar que hoy no se
 * puede van dentro de la tarjeta del día.
 */
/** El RPE de la semana y la sugerencia según lo que reportó (`ciclo.ts`). */
function rpeDeLaSemana(d: DatosCliente) {
  const semana = semanaDelCiclo(inicioDelCiclo(d.asistencias, d.sesiones), d.hoy, d.asistencias, ajusteVigente(d.cliente.cicloAjuste));
  const fechaDe = new Map((d.sesiones ?? []).map((s) => [s.id, s.fecha] as const));
  const reportes = Object.entries(d.esfuerzos ?? {})
    .map(([id, esfuerzo]) => ({ fecha: fechaDe.get(id) ?? "", esfuerzo }))
    .filter((r) => r.fecha !== "")
    // Corregido por la carita de ese día: un día "Cansado" ligero a propósito no es "muy ligero".
    .map((r) => ({ ...r, esfuerzo: esfuerzoCorregido(r.esfuerzo, semana, d.estadosDia?.[r.fecha]) }));
  return { semana, sugerencia: sugerencia(reportes, semana, d.hoy) };
}

function inicio(d: DatosCliente): string {
  const rpe = rpeDeLaSemana(d);
  // Empezar un entrenamiento marca la asistencia, pero el día se puede cambiar hasta guardarlo
  // (`diaCambiable`).
  const acciones = `
      ${accionDia(d.cliente, d.hoy, !diaCambiable(d.asistencias, d.sesiones, d.hoy), d.cambioDiaPendiente === true)}
      ${d.cliente.entrenaADistancia === true ? "" : accionHoyNoPuedo(d.cliente, d.hoy, d.yaAviso)}`;
  return `
      ${tarjetaRecordatorioPago(recordatorioPago(d.cliente, d.hoy))}
      ${tarjetaDia(d.cliente, d.hoy, acciones, d.asistencias,
        // El modo guiado, solo para quien entrena a distancia (entrenador, 2026-10-21): en el
        // gimnasio lo guía él. Los demás tienen el mismo botón, que abre Registro vacío
        // (entrenador, 2026-12-18).
        botonEntrenar(diaDeHoy(d.cliente, d.hoy, d.asistencias), entrenamientoAbierto(), d.cliente.entrenaADistancia === true),
        d.indiceBanco,
        { pastilla: pastillaRpe(rpe.semana), barra: barraCiclo(rpe.semana), nota: notaRpe(rpe.sugerencia, rpe.semana) },
        d.ejerciciosAbiertos === true)}
      ${invitacionNotificaciones(d.notificaciones, d.invitacionDescartada)}
      ${tarjetaSemana(d.asistencias, d.hoy, d.sesiones ? resumenSemana(d.sesiones, d.hoy).entrenamientos : null,
        d.semanaAbierta === true, d.mesVisible)}
      ${avisoEmergente(d)}
      ${tarjetaRevivir(d.cliente, d.hoy, d.asistencias, d.tiradaEsteMes, d.tiradaMesAnterior)}
      ${modalCambioDia(d.cliente, indiceDeHoy(d.cliente, d.hoy))}
      ${modalRpe(rpe.semana)}
    `;
}

/**
 * Una sola ventana emergente a la vez en Inicio: primero la de Feliz Navidad (solo en la temporada),
 * luego la del revive extra, que es un premio
 * de una vez en la vida; la del resumen espera a que la cierre, y la de renovar la rutina va después.
 */
function avisoEmergente(d: DatosCliente): string {
  const navidad = avisoFelizNavidad(d.hoy, d.navidadVisto === true);
  const revive = navidad || avisoReviveExtra(d.asistencias, d.reviveExtraVisto, d.cliente.reviveExtraOtorgado === true);
  return revive || avisoResumen(d.resumenPorAvisar ?? null) || avisoCambioRutina(d.cambioRutinaPorAvisar ?? null);
}

/**
 * El nivel de cada músculo para el mapa. Vacío (todo gris) sin sexo, sin peso o mientras no
 * llegan las sesiones. Lo usan el pintado y `conectarMapa`, que tienen que decir lo mismo.
 */
export function fuerzaDelCliente(
  d: Pick<DatosCliente, "cliente" | "sesiones" | "banco" | "hoy">
): Record<string, FuerzaMusculo> {
  const { sexo, peso } = d.cliente;
  if ((sexo !== "H" && sexo !== "M") || !peso || !d.sesiones) return {};
  const { porcentajeGrasa, anioNacimiento } = d.cliente;
  const pesoFuerza = pesoParaFuerza(peso, sexo, porcentajeGrasa);
  return fuerzaPorMusculo(d.sesiones, d.banco, sexo, pesoFuerza, d.hoy, edadEn(anioNacimiento, d.hoy));
}

/** Cuánto dura la órbita al entrar a Estadísticas (entrenador, 2026-12-03). */
export const MS_ESPERA_ESTADISTICAS = 3000;

export const VENTANAS: readonly Ventana[] = [
  { id: "inicio", titulo: "Inicio", icono: "🏠", grupo: "principal", pintar: inicio },
  // Los avisos de los coaches, con su fecha. Se entra por la campana de la cabecera de Inicio
  // (no por el menú, 2026-11-16) o tocando una notificación del teléfono.
  {
    id: "notificaciones", titulo: "Notificaciones", icono: "🔔", grupo: "principal", oculta: true,
    pintar: (d) => ventanaBuzon(d.buzon ?? null, d.hoy),
  },
  {
    id: "musculos", titulo: "Músculos", icono: "💪", grupo: "barra",
    // Sin sexo el mapa ya avisa que falta su perfil; con él, sin peso no deja pasar.
    pintar: (d) => tarjetaMusculos(d.cliente.sexo, d.mapas, fuerzaDelCliente(d), d.cliente.peso ?? null,
      d.cliente.sexo === "H" || d.cliente.sexo === "M" ? bloquePeso(d.cliente.peso) : "",
      d.cliente.sinAccesoAmigos !== true),
  },
  {
    id: "registro", titulo: "Registro", icono: "📝", grupo: "barra",
    pintar: (d) => ventanaRegistro(datosRegistro(d)),
  },
  {
    id: "comparar", titulo: "Amigos", icono: "👥", grupo: "sub",
    pintar: (d) => parteComparar.ya()?.ventanaComparar(d.comparacion ?? { estado: "cargando" }, d.cliente.sexo, d.mapas, d.cliente) ?? cargando(),
  },
  // Mi rutina (entrenador, 2026-12-02; para todos desde 2026-12-03), justo arriba de Estadísticas: ver, cambiar o regresar
  // de rutina (`ui/miRutina.ts`).
  {
    id: "miRutina", titulo: "Mi rutina", icono: "📋", grupo: "principal",
    pintar: (d) => ventanaMiRutina({
      cliente: d.cliente, indiceHoy: indiceDeHoy(d.cliente, d.hoy), indiceBanco: d.indiceBanco,
      plantillas: d.plantillasVisibles ?? null, banco: d.banco, configGrupos: d.configGrupos,
    }),
  },
  {
    id: "estadisticas", titulo: "Estadísticas", icono: "📈", grupo: "principal",
    pintar: (d) => enEspera("estadisticas")
      ? vistaEspera("estadisticas", "Analizando tu progreso")
      : parteEstadisticas.ya()?.ventanaEstadisticas(datosEstadisticas(d)) ?? cargando(),
  },
  // Sin emoji (entrenador, 2026-10-28): el menú pinta solo el título, e `icono` va vacío porque
  // el tipo lo pide y solo se usa en "Muy pronto".
  {
    id: "resumenMensual", titulo: "Resumen mensual", icono: "", grupo: "principal",
    pintar: (d) => {
      const m = parteResumen.ya();
      return m ? m.ventanaResumenMensual(datosResumenMensual(d, m.mesElegidoResumen())) : cargando();
    },
  },
  {
    id: "ranking", titulo: "Ranking", icono: "🏆", grupo: "principal",
    pintar: (d) => tarjetaRanking(d.ranking),
  },
  // Quejas y sugerencias (entrenador, 2026-11-24): un campo de texto que le llega como notificación.
  { id: "facturacion", titulo: "Pagos", icono: "💳", grupo: "principal", pintar: (d) => ventanaFacturacion(d.cliente, d.hoy, d.configFacturacion ?? null) },
  { id: "sugerencias", titulo: "Quejas y sugerencias", icono: "💬", grupo: "principal", pintar: () => ventanaSugerencias() },
  // Solo para el administrador (entrenador, 2026-12-03): uso del Arcade y de Mi rutina.
  { id: "administrador", titulo: "Administrador", icono: "🛡️", grupo: "principal", soloCon: "esAdministrador", pintar: () => ventanaAdministrador() },
  // El Arcade (entrenador, 2026-11-24), debajo de Quejas y sugerencias: reúne los minijuegos.
  { id: "arcade", titulo: "Arcade", icono: "🕹️", grupo: "principal", pintar: (d) => parteArcade.ya()?.ventanaArcade(undefined, d.cliente.nombre ?? "", d.cliente.esAdministrador === true) ?? cargando() },
  // Mi espacio (entrenador, 2026-11-25; backlog 2, punto 29): por ahora solo para probarlo.
  { id: "espacio", titulo: "Mi espacio", icono: "🏠", grupo: "principal", soloCon: "pruebasEspacio", pintar: (d) => parteEspacio.ya()?.ventanaEspacio(d.cliente.nombre ?? "", d.cliente.sexo) ?? cargando() },
  // Los juegos, subventanas del Arcade (`PADRE` en `navegacion.ts`). En su propio contenedor: un
  // repintado a media partida tiraría el canvas (`ui/juegoDiscos.ts`, `ui/kettlebellBird.ts`).
  { id: "juego", titulo: "Torre de discos", icono: "🏋️", grupo: "sub", contenedorPropio: "juego" },
  { id: "kettlebell", titulo: "Fit Bird", icono: "🏋️", grupo: "sub", contenedorPropio: "kettlebell" },
  { id: "boxjump", titulo: "Jumper", icono: "🏋️", grupo: "sub", contenedorPropio: "boxjump" },
  { id: "pesarun", titulo: "Correle pa", icono: "🏋️", grupo: "sub", contenedorPropio: "pesarun" },
  { id: "turboshake", titulo: "Turbo Shake", icono: "🚀", grupo: "sub", contenedorPropio: "turboshake" },
  { id: "hitit", titulo: "Hit It", icono: "🎯", grupo: "sub", contenedorPropio: "hitit" },
  // Medallas y Logros personales, ocultas del menú (decisión del entrenador, 2026-10-21). Las
  // ventanas siguen existiendo: volver a mostrarlas es quitar `oculta`.
  {
    id: "medallas", titulo: "Medallas", icono: "🏅", grupo: "principal", oculta: true,
    pintar: (d) => tarjetaMedallas(d.medallas),
  },
  {
    id: "logros", titulo: "Logros personales", icono: "⭐", grupo: "principal", oculta: true,
    pintar: (d) => tarjetaLogrosPersonales(d.logros),
  },
  // Oculta con los resúmenes en video (decisión del entrenador, 2026-10-17; ver
  // `FuncionesActivas.VIDEOS_RESUMEN` en la app). La ventana sigue existiendo.
  { id: "videos", titulo: "Videos", icono: "🎬", grupo: "principal", contenedorPropio: "videos", oculta: true },
  {
    id: "ajustes", titulo: "Ajustes", icono: "⚙️", grupo: "pie",
    pintar: (d) => tarjetaAjustes(d.estilo) + tarjetaAutollenado(autollenarActivo()) + tarjetaDescanso(descansoActivo()) + tarjetaSinDatos(d.sinDatos ?? false, d.avisaWifi ?? false, d.guardandoGifs ?? null, d.avisoGifs ?? null) + seccionNotificaciones(d.notificaciones, d.activandoNotificaciones),
  },
];

/**
 * Lo que va en la barra de abajo, en ese orden. Es lo fuerte de la app y por eso está a la
 * vista y no en el menú. Entrenar (el modo guiado) no va aquí: se abre desde la tarjeta del
 * día de Inicio, que ya sabe qué día toca.
 */
export const BARRA: readonly IdVentana[] = ["inicio", "musculos", "registro"];

/**
 * Qué va en la cabecera junto al ☰: `null` es el saludo (Inicio), `""` es nada y un texto es el
 * título de la ventana. Las de la barra de abajo van sin título (decisión del entrenador,
 * 2026-10-10): la pestaña marcada ya dice dónde está, y el espacio es del contenido.
 */
export function tituloCabecera(v: Ventana): string | null {
  if (v.id === "inicio") return null;
  return v.grupo === "barra" ? "" : v.titulo;
}

/** Si esta persona puede ver la ventana (las que piden un interruptor del perfil). */
export function puedeVer(v: Ventana, cliente: Pick<Cliente, "pruebasEspacio" | "pruebasMiRutina" | "esAdministrador" | "esInvitada">): boolean {
  if (cliente.esInvitada === true) return VENTANAS_INVITADA.includes(v.id);
  return !v.soloCon || cliente[v.soloCon] === true;
}

/**
 * Lo único que abre la invitada (link sin código, demo): ventanas que solo leen. Registro,
 * Arcade, Pagos, Quejas y demás guardan algo y las funciones se lo negarían.
 */
export const VENTANAS_INVITADA: readonly IdVentana[] = ["inicio", "musculos", "estadisticas", "ajustes"];

/** Un id que no está en el registro (un `history.state` viejo, por ejemplo) cae en Inicio. */
export function ventana(id: IdVentana): Ventana {
  return VENTANAS.find((v) => v.id === id) ?? VENTANAS[0];
}

/** Lo que va en `#contenido`. Vacío para las ventanas con contenedor propio. */
export function contenidoDe(v: Ventana, d: DatosCliente): string {
  if (v.pintar) return v.pintar(d);
  if (v.proximamente) {
    return seccionVacia(v.titulo, v.icono, "Muy pronto", "Estamos preparando esta sección.");
  }
  return "";
}

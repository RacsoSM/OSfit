import { describe, expect, it } from "vitest";
import type { Timestamp } from "firebase/firestore";
import type { Asistencia, Cliente } from "./datos";
import { BARRA, VENTANAS, contenidoDe, datosResumenMensual, puedeVer, tituloCabecera, ventana, type DatosCliente, type IdVentana } from "./ventanas";
import type { ResumenMensualGuardado } from "./datos";
import { resumenDelMes } from "./resumenMensual";

const HOY = "2026-09-18"; // viernes

/** Sin rutina: la tarjeta del día pinta su estado vacío, que sirve de marca para el orden. */
const cliente = { nombre: "Ana", activo: true, rutinaAsignada: null, ultimoDia: null,
  ultimoDiaFecha: null, ultimoDiaEsAncla: false } as Cliente;

/** La falta del jueves 17 rompe la racha y es reparable: así aparece la tarjeta de revivir. */
const conFaltaRota: Asistencia[] = [
  { fecha: "2026-09-01", asistio: true, justificada: false },
  { fecha: "2026-09-17", asistio: false, justificada: false },
];

function datos(campos: Partial<DatosCliente> = {}): DatosCliente {
  return {
    cliente, hoy: HOY, asistencias: conFaltaRota, mesVisible: "2026-09", yaAviso: false,
    medallas: [], logros: [], tiradaEsteMes: null, tiradaMesAnterior: null,
    ranking: { estado: "cargando" }, estilo: "clasico",
    notificaciones: "no-habilitada", invitacionDescartada: false, reviveExtraVisto: false,
    activandoNotificaciones: false,
    mapas: {}, banco: [], indiceBanco: new Map(), sesiones: null, configGrupos: null,
    ...campos,
  };
}

describe("el registro de ventanas", () => {
  it("tiene ids únicos", () => {
    const ids = VENTANAS.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("va Inicio, Notificaciones, Músculos, Registro, Amigos, Mi rutina, Estadísticas, Resumen mensual, Ranking, Medallas, Logros, Videos y Ajustes al final", () => {
    expect(VENTANAS.map((v) => v.id)).toEqual(
      ["inicio", "notificaciones", "musculos", "registro", "comparar", "miRutina", "estadisticas", "resumenMensual", "ranking", "facturacion", "sugerencias", "administrador", "arcade", "espacio", "juego", "kettlebell", "boxjump", "pesarun", "turboshake", "hitit", "medallas", "logros", "videos", "ajustes"]
    );
  });

  it("la barra de abajo lleva Inicio, Músculos y Registro, y nada más", () => {
    expect(BARRA).toEqual(["inicio", "musculos", "registro"]);
    for (const id of BARRA) expect(ventana(id).id).toBe(id);
  });

  it("Músculos y Registro viven solo en la barra, no en el menú", () => {
    expect(VENTANAS.filter((v) => v.grupo === "barra").map((v) => v.id))
      .toEqual(["musculos", "registro"]);
  });

  it("Ajustes es la única del pie", () => {
    expect(VENTANAS.filter((v) => v.grupo === "pie").map((v) => v.id)).toEqual(["ajustes"]);
  });

  it("ya no queda ninguna ventana por venir", () => {
    expect(VENTANAS.filter((v) => v.proximamente).map((v) => v.id)).toEqual([]);
  });

  it("toda ventana tiene con qué pintarse", () => {
    for (const v of VENTANAS) {
      expect(Boolean(v.pintar || v.contenedorPropio || v.proximamente), v.id).toBe(true);
    }
  });

  it("un id desconocido cae en Inicio", () => {
    expect(ventana("nada" as IdVentana).id).toBe("inicio");
  });
});

describe("la ventana Inicio", () => {
  const html = contenidoDe(ventana("inicio"), datos());

  it("quien entrena a distancia no ve \"Hoy no voy a poder ir\"", () => {
    // Con rutina: sin ella la tarjeta del día no pinta sus botones.
    const conRutina = { ...cliente, ultimoDia: 0, ultimoDiaFecha: "2026-09-14", ultimoDiaEsAncla: true, rutinaAsignada: { id: "r1", nombre: "R", dias: [{ nombreDia: "Pierna", ejercicios: [{ nombre: "Sentadilla", series: 4, repeticiones: "10", pesoONota: "" }] }] } } as Cliente;
    expect(contenidoDe(ventana("inicio"), datos({ cliente: conRutina }))).toContain('id="falta-hoy"');
    const lejos = contenidoDe(ventana("inicio"), datos({ cliente: { ...conRutina, entrenaADistancia: true } }));
    expect(lejos).not.toContain('id="falta-hoy"');
  });

  it("el botón de entrenar sale a todas: guiado a distancia, Registro vacío si no", () => {
    const conRutina = { ...cliente, ultimoDia: 0, ultimoDiaFecha: "2026-09-14", ultimoDiaEsAncla: true, rutinaAsignada: { id: "r1", nombre: "R", dias: [{ nombreDia: "Pierna", ejercicios: [{ nombre: "Sentadilla", series: 4, repeticiones: "10", pesoONota: "" }] }] } } as Cliente;
    const presencial = contenidoDe(ventana("inicio"), datos({ cliente: conRutina }));
    expect(presencial).toContain('id="empezar-entrenamiento"');
    expect(presencial).toContain("Iniciar entrenamiento");
    const adistancia = contenidoDe(ventana("inicio"), datos({ cliente: { ...conRutina, entrenaADistancia: true } }));
    expect(adistancia).toContain('id="empezar-entrenamiento"');
    expect(adistancia).toContain("Empezar entrenamiento guiado");
  });

  it("el recordatorio de pago va arriba de todo, antes de la tarjeta del día", () => {
    const conRecordatorio = {
      ...cliente,
      recordatorioPago: true,
      fechaProximoPago: { toDate: () => new Date("2026-09-19T19:00:00Z") } as Timestamp,
    } as Cliente;
    const h = contenidoDe(ventana("inicio"), datos({ cliente: conRecordatorio }));
    const aviso = h.indexOf("Tu periodo de entrenamiento vence en 1 día");
    const dia = h.indexOf("Todavía no tienes rutina");
    expect(aviso).toBeGreaterThan(-1);
    expect(aviso).toBeLessThan(dia);
  });

  it("sin el interruptor no aparece", () => {
    expect(html).not.toContain("recordatorio-pago");
  });

  it("va día, tu semana y revivir, en ese orden", () => {
    const dia = html.indexOf("Todavía no tienes rutina");
    const semana = html.indexOf("Tu semana");
    const revivir = html.indexOf("Revivir mi racha");
    expect([dia, semana, revivir].every((i) => i > -1)).toBe(true);
    expect(dia).toBeLessThan(semana);
    expect(semana).toBeLessThan(revivir);
  });

  it("ya no trae las tarjetas de racha y de esta semana, y el mes va cerrado", () => {
    expect(html).not.toContain("Tu racha");
    expect(html).not.toContain("Esta semana");
    expect(html).not.toContain(`id="mes-anterior"`);
    expect(contenidoDe(ventana("inicio"), datos({ semanaAbierta: true }))).toContain(`id="mes-anterior"`);
  });

  it("ya no trae medallas, logros ni videos", () => {
    expect(html).not.toContain("Tus medallas");
    expect(html).not.toContain("Tus logros personales");
    expect(html).not.toContain("Tus videos de resumen");
  });
});

describe("las demás ventanas", () => {
  it("Medallas y Logros pintan su tarjeta", () => {
    expect(contenidoDe(ventana("medallas"), datos())).toContain("Tus medallas");
    expect(contenidoDe(ventana("logros"), datos())).toContain("Tus logros personales");
  });

  it("Ajustes trae el combo del estilo, con el elegido marcado", () => {
    const html = contenidoDe(ventana("ajustes"), datos({ estilo: "pixel" }));
    expect(html).not.toContain("Muy pronto");
    expect(html).toContain(`id="selector-estilo"`);
    expect(html).toContain(`<option value="pixel" selected>`);
  });

  it("Ajustes muestra la sección de notificaciones solo si está habilitada", () => {
    expect(contenidoDe(ventana("ajustes"), datos())).not.toContain("Notificaciones");
    expect(contenidoDe(ventana("ajustes"), datos({ notificaciones: "pedir-permiso" })))
      .toContain(`id="activar-notificaciones"`);
  });

  it("Ranking pinta la tarjeta del ranking con lo que haya llegado", () => {
    const html = contenidoDe(ventana("ranking"), datos({
      ranking: { estado: "listo", datos: { actual: [{ puesto: 1, nombre: "Ana", racha: 5, esTuyo: true }], historica: [] } },
    }));
    expect(html).not.toContain("Muy pronto");
    expect(html).toContain("Tú · Ana");
  });

  it("Videos no pinta nada en #contenido: vive en su propio contenedor", () => {
    expect(contenidoDe(ventana("videos"), datos())).toBe("");
  });
});

describe("la ventana Músculos", () => {
  it("sin sexo avisa en vez de adivinar el mapa", () => {
    const h = contenidoDe(ventana("musculos"), datos());
    expect(h).toContain("Tu entrenador tiene que completar tu perfil");
    expect(h).not.toContain("mapa-vistas");
  });

  it("con sexo pinta el cuerpo, con sus dos lados y el botón para girarlo", () => {
    const h = contenidoDe(ventana("musculos"), datos({ cliente: { ...cliente, sexo: "M" } }));
    expect(h).toContain("mapa-cara-frente");
    expect(h).toContain("mapa-cara-espalda");
    expect(h).toContain('id="girar-mapa"');
  });
});

describe("la ventana Registro", () => {
  it("abre con el botón para iniciar un entrenamiento", () => {
    const html = contenidoDe(ventana("registro"), datos({ sesiones: [] }));
    expect(html).toContain("Iniciar entrenamiento");
    expect(html).not.toContain("Muy pronto");
  });
});

describe("tituloCabecera", () => {
  it("Inicio lleva el saludo, Músculos y Registro nada, y las del menú su título", () => {
    expect(tituloCabecera(ventana("inicio"))).toBeNull();
    expect(tituloCabecera(ventana("musculos"))).toBe("");
    expect(tituloCabecera(ventana("registro"))).toBe("");
    expect(tituloCabecera(ventana("ranking"))).toBe("Ranking");
    expect(tituloCabecera(ventana("miRutina"))).toBe("Mi rutina");
  });
});

describe("datosResumenMensual", () => {
  const asistencias: Asistencia[] = [
    { fecha: "2026-07-03", asistio: true, justificada: false },
    { fecha: "2026-08-04", asistio: true, justificada: false },
    { fecha: "2026-09-01", asistio: true, justificada: false },
    { fecha: "2026-09-17", asistio: false, justificada: false },
  ];
  const guardado = (mes: string): ResumenMensualGuardado => resumenDelMes({
    mes, corte: `${mes}-28`, asistencias, sesiones: [], banco: [],
    perfil: { sexo: null, peso: null, porcentajeGrasa: null, anioNacimiento: null, nombresDias: [] },
  });

  it("el mes en curso arriba (en vivo, cortado en hoy) y luego los guardados, del más nuevo al más viejo", () => {
    const d = datosResumenMensual(datos({ asistencias, resumenes: [guardado("2026-07"), guardado("2026-08")] }), null);
    expect(d.meses).toEqual([
      { mes: "2026-09", enCurso: true }, { mes: "2026-08", enCurso: false }, { mes: "2026-07", enCurso: false },
    ]);
    expect([d.mes, d.enCurso, d.cargando]).toEqual(["2026-09", true, false]);
    expect(d.resumen?.asistencia).toMatchObject({ entreno: 1, faltas: 1 });
  });

  it("el mes que acaba de cerrar se calcula aquí mientras cerrarMes no lo congela; más atrás, no", () => {
    const d = datosResumenMensual(datos({ asistencias, resumenes: [] }), null);
    expect(d.meses.map((m) => m.mes)).toEqual(["2026-09", "2026-08"]);
  });

  it("abre en el mes elegido si sigue en la lista; si no, en el primero", () => {
    const resumenes = [guardado("2026-08")];
    expect(datosResumenMensual(datos({ asistencias, resumenes }), "2026-08")).toMatchObject({ mes: "2026-08", enCurso: false });
    expect(datosResumenMensual(datos({ asistencias, resumenes }), "2025-01").mes).toBe("2026-09");
  });

  it("compara contra el mes de justo antes, solo con el elegido ya cerrado", () => {
    const resumenes = [guardado("2026-07"), guardado("2026-08")];
    expect(datosResumenMensual(datos({ asistencias, resumenes }), "2026-08").anterior?.mes).toBe("2026-07");
    // El mes en curso no se compara: medio mes contra uno completo engaña.
    expect(datosResumenMensual(datos({ asistencias, resumenes }), "2026-09").anterior).toBeNull();
    // Si el anterior de la lista no es el mes de justo antes (hubo un mes sin nada), tampoco.
    expect(datosResumenMensual(datos({ asistencias, resumenes: [guardado("2026-06"), guardado("2026-08")] }), "2026-08").anterior).toBeNull();
  });

  it("mientras llegan los meses cerrados dice que carga", () => {
    expect(datosResumenMensual(datos({ asistencias }), null).cargando).toBe(true);
  });
});

describe("Mi espacio, solo para pruebas", () => {
  it("Mi rutina ya la ve todo el mundo", () => {
    expect(puedeVer(ventana("miRutina"), {})).toBe(true);
  });

  it("Administrador solo lo ve quien tiene esAdministrador", () => {
    expect(puedeVer(ventana("administrador"), {})).toBe(false);
    expect(puedeVer(ventana("administrador"), { esAdministrador: true })).toBe(true);
  });

  it("solo la ve quien tiene pruebasEspacio en su perfil", () => {
    const espacio = VENTANAS.find((v) => v.id === "espacio")!;
    expect(puedeVer(espacio, {})).toBe(false);
    expect(puedeVer(espacio, { pruebasEspacio: false })).toBe(false);
    expect(puedeVer(espacio, { pruebasEspacio: true })).toBe(true);
    // Las demás ventanas no piden nada.
    expect(VENTANAS.filter((v) => !["espacio", "administrador"].includes(v.id)).every((v) => puedeVer(v, {}))).toBe(true);
    expect(puedeVer(ventana("turboshake"), {})).toBe(true);
    // Turbo Shake ahora es visible para todos
    // Hit It ya es para todas (2026-12-11).
    expect(puedeVer(ventana("hitit"), {})).toBe(true);
  });

  it("la invitada solo abre las ventanas que leen, aunque sea administradora", () => {
    const invitada = { esInvitada: true, esAdministrador: true };
    for (const id of ["inicio", "musculos", "estadisticas", "ajustes"] as const) {
      expect(puedeVer(ventana(id), invitada)).toBe(true);
    }
    for (const id of ["registro", "arcade", "facturacion", "sugerencias", "administrador", "ranking", "hitit"] as const) {
      expect(puedeVer(ventana(id), invitada)).toBe(false);
    }
  });
});

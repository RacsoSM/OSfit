import { beforeEach, describe, expect, it } from "vitest";
import type { EjercicioBanco, Sesion } from "../datos";
import { indiceBanco } from "../banco";
import { agregarBiserie, agregarCaida, agregarEjercicio, borradorDeSesion, marcarCompleto, nuevoBorrador, paraEnviar, type Borrador } from "../registro";
import { avisoReps, avisoTerminadoSinDatos, cerrarSiVencido, cabeceraRegistro, empezarEnBlanco, empezarGuiado, entrenamientoAbierto, ponerBusquedaRegistro, ponerGrupoAbierto, marcarPremioResumen, ponerEstadoRegistro, ventanaRegistro, type DatosRegistro } from "./registro";

const press: EjercicioBanco = {
  id: "press-banca", nombre: "Press de banca", alias: ["press banca"], tipo: "peso", grupo: "pecho",
  musculos: { pecho: 1 }, gifRuta: "ejercicios/press-banca.webp",
};
const plancha: EjercicioBanco = {
  id: "plancha", nombre: "Plancha", tipo: "tiempo", grupo: "abdomen", musculos: { abdomen: 1 }, gifRuta: null,
};
const banco = [press, plancha];

function datos(campos: Partial<DatosRegistro> = {}): DatosRegistro {
  return {
    hoy: "2026-10-12",
    dia: { nombreDia: "Pecho", ejercicios: [{ nombre: "Press banca", series: 4, repeticiones: "10", pesoONota: "" }] },
    banco,
    indice: indiceBanco(banco),
    sesiones: [],
    config: null,
    ...campos,
  };
}

beforeEach(() => ponerEstadoRegistro({ vista: "inicio", borrador: null }));

/** Un Timestamp de Firestore de mentiras: la vista solo usa `toDate()`. */
const ts = (iso: string) => ({ toDate: () => new Date(iso) }) as unknown as Sesion["creada"];

describe("inicio", () => {
  it("sin entrenamiento abierto ofrece iniciarlo y no deja agregar ejercicios sueltos", () => {
    const html = ventanaRegistro(datos());
    expect(html).toContain("▶ Iniciar entrenamiento");
    expect(html).not.toContain("+ Agregar ejercicio");
  });

  it("lleva al historial desde sus entrenamientos recientes", () => {
    const sesiones: Sesion[] = [
      { id: "s2", fecha: "2026-10-12", origen: "manual", ejercicios: [] },
      { id: "s1", fecha: "2026-10-09", origen: "manual", ejercicios: [] },
    ];
    const html = ventanaRegistro(datos({ sesiones }));
    expect(html).toContain('data-accion="historial"');
    expect(html).toContain("Ver todo · 2 entrenamientos");
    expect(html.indexOf("LUN")).toBeLessThan(html.indexOf("VIE"));
  });

  it("Recientes trae todos en su espacio deslizable, no solo tres", () => {
    const sesiones: Sesion[] = Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, fecha: `2026-10-0${i + 1}`, origen: "manual" as const, ejercicios: [] }));
    const html = ventanaRegistro(datos({ sesiones }));
    expect(html).toContain('class="registro-recientes-lista desliza"');
    expect(html.match(/class="tarjeta registro-reciente"/g)).toHaveLength(6);
    const pocas = ventanaRegistro(datos({ sesiones: sesiones.slice(0, 2) }));
    expect(pocas).not.toContain("desliza");
  });

  it("muestra su semana con lo que anotó y el día que le toca en el botón", () => {
    const sesiones: Sesion[] = [{
      id: "s1", fecha: "2026-10-12", origen: "manual",
      iniciada: ts("2026-10-12T13:05:00Z"), creada: ts("2026-10-12T13:57:00Z"),
      ejercicios: [
        { ejercicioId: "press-banca", nombre: "Press de banca", series: [{ reps: 10, peso: 40 }, { reps: 8, peso: 42.5 }] },
        { ejercicioId: "plancha", nombre: "Plancha", series: [{ reps: 45, peso: null }] },
      ],
    }];
    const html = ventanaRegistro(datos({ hoy: "2026-10-13", sesiones, promedioMinutos: 47 }));
    expect(html).toContain("Tu semana");
    expect(html).toContain("▶ Iniciar entrenamiento · Pecho");
    expect(html).toMatch(/registro-semana-num hecho" aria-label="lunes, 12 de octubre, entrenaste"><svg/);
    expect(html).toMatch(/registro-semana-num es-hoy[^>]*>13</);
    expect(html).toContain("<strong>47 min</strong><span>promedio por sesión");
    expect(html).toContain("<strong>52 min</strong>");
    expect(html).toContain("<strong>3</strong><span>series");
    expect(html).toContain("Press de banca y Plancha");
  });

  it("sin día que le toque, el botón no inventa uno", () => {
    const html = ventanaRegistro(datos({ dia: null }));
    expect(html).toContain("▶ Iniciar entrenamiento</button>");
  });

  it("con un entrenamiento abierto, Registro se abre en él", () => {
    ponerEstadoRegistro({ vista: "inicio", borrador: nuevoBorrador("b1234567", "2026-10-12", Date.UTC(2026, 9, 12, 17, 32)) });
    const html = ventanaRegistro(datos());
    expect(html).toContain("Agrega tu primer ejercicio");
    expect(html).not.toContain("Iniciar entrenamiento");
    // Arriba no va título: lo primero es la tira de ejercicios (entrenador, 2026-12-10).
    expect(html).not.toContain("Entrenamiento en curso");
    expect(cabeceraRegistro()).toBeNull();
  });

  it("sin entrenamiento abierto la cabecera queda vacía", () => {
    ventanaRegistro(datos());
    expect(cabeceraRegistro()).toBeNull();
  });
});

describe("historial", () => {
  it("cada entrenamiento con su fecha, horario, duración y series; las de tiempo en segundos", () => {
    ponerEstadoRegistro({ vista: "historial", borrador: null });
    const sesiones: Sesion[] = [{
      id: "s1", fecha: "2026-10-12", origen: "manual",
      iniciada: ts("2026-10-12T17:32:00Z"), creada: ts("2026-10-12T18:20:00Z"),
      ejercicios: [
        { ejercicioId: "press-banca", nombre: "Press de banca", series: [{ reps: 10, peso: 40 }, { reps: 8, peso: 42.5 }] },
        { ejercicioId: "plancha", nombre: "Plancha", series: [{ reps: 45, peso: null }] },
      ],
    }];
    const html = ventanaRegistro(datos({ sesiones }));
    expect(html).toContain("Tu historial");
    expect(html).toContain("lunes, 12 de octubre");
    expect(html).toMatch(/10:32.*–.*11:20.*· 48 min/);
    expect(html).toMatch(/3 series · 2 ejercicios/);
    // El más nuevo abre desplegado: cada serie en su pastilla.
    expect(html).toContain("<span>40 kg × 10</span><span>42.5 kg × 8</span>");
    expect(html).toContain("<span>45 s</span>");
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("data-editar=\"s1\"");
  });

  it("va por semanas con su total, y solo el más nuevo abre desplegado", () => {
    ponerEstadoRegistro({ vista: "historial", borrador: null });
    const sesion = (id: string, fecha: string): Sesion => ({
      id, fecha, origen: "manual",
      ejercicios: [{ ejercicioId: "press-banca", nombre: "Press de banca", series: [{ reps: 10, peso: 40 }, { reps: 8, peso: 40 }] }],
    });
    const html = ventanaRegistro(datos({ hoy: "2026-10-14", sesiones: [sesion("a", "2026-10-13"), sesion("b", "2026-10-12"), sesion("c", "2026-10-08"), sesion("d", "2026-09-29")] }));
    expect(html).toMatch(/Esta semana<\/p>\s*<span>2 entrenamientos · 4 series/);
    expect(html).toMatch(/Semana pasada<\/p>\s*<span>1 entrenamiento · 2 series/);
    expect(html).toContain("Semana del 28 de septiembre");
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(html.match(/data-editar=/g)).toHaveLength(1);
  });

  it("debajo del RPE va la carita de cómo llegó ese día; sin check-in, nada", () => {
    ponerEstadoRegistro({ vista: "historial", borrador: null });
    const sesion = (id: string, fecha: string): Sesion => ({ id, fecha, origen: "manual", ejercicios: [] });
    const html = ventanaRegistro(datos({
      hoy: "2026-10-14", sesiones: [sesion("a", "2026-10-13"), sesion("b", "2026-10-12")],
      esfuerzos: { a: 6, b: 8 }, estadosDia: { "2026-10-13": "cansado" },
    }));
    expect(html).toMatch(/RPE 6<\/span><span class="registro-hist-carita"[^>]*>\s*<svg class="carita carita-cansado"/);
    expect(html.match(/registro-hist-carita/g)).toHaveLength(1);
  });

  it("en Recientes también va la carita debajo del RPE", () => {
    const sesiones: Sesion[] = [{ id: "a", fecha: "2026-10-12", origen: "manual", ejercicios: [] }];
    const html = ventanaRegistro(datos({ sesiones, esfuerzos: { a: 7 }, estadosDia: { "2026-10-12": "energia" } }));
    expect(html).toMatch(/registro-reciente[\s\S]*RPE 7<\/span><span class="registro-hist-carita"[^>]*>\s*<svg class="carita carita-energia"/);
  });

  it("una sesión vieja sin hora de inicio muestra solo cuándo terminó", () => {
    ponerEstadoRegistro({ vista: "historial", borrador: null });
    const sesiones: Sesion[] = [{ id: "s1", fecha: "2026-10-12", origen: "manual", creada: ts("2026-10-12T18:20:00Z"), ejercicios: [] }];
    expect(ventanaRegistro(datos({ sesiones }))).toMatch(/Terminado a las 11:20/);
  });
});

describe("elegir", () => {
  it("agrupa por los grupos del día, con el GIF de cada ejercicio, y luego los demás", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    const html = ventanaRegistro(datos());
    expect(html).not.toContain("Hoy te toca");
    expect(html).not.toContain("¿Qué ejercicio hiciste?");
    expect(html.indexOf(">Pecho<")).toBeLessThan(html.indexOf(">Abdomen<"));
    expect(html).toContain("ejercicios%2Fpress-banca.webp");
    expect(html).toContain('data-agregar="plancha"');
    expect(html).toContain("registro-sin-gif");
    expect(html).not.toContain("Gym visual");
    // La barra de búsqueda volvió (entrenador, 2026-10-31; se había quitado el 2026-10-10).
    expect(html).toContain('id="registro-buscar"');
    expect(html).toContain('placeholder="Buscar ejercicio"');
  });

  it("la pantalla de elegir no lleva barra fija; el reloj va en el menú solo con entrenamiento iniciado", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    const html = ventanaRegistro(datos());
    expect(html).not.toContain('id="registro-barra"');
    expect(html).not.toContain("cronometro-menu");
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12", Date.UTC(2026, 9, 12, 17, 32)) });
    expect(ventanaRegistro(datos())).toContain('class="cronometro-menu en-elegir"');
  });

  it("los grupos son menús plegables: todos cerrados al entrar y solo uno abierto", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    ponerGrupoAbierto(null);
    const cerrados = ventanaRegistro(datos());
    expect(cerrados).not.toContain('aria-expanded="true"');
    expect(cerrados).toMatch(/class="registro-grid" hidden/);
    expect(cerrados).not.toMatch(/class="registro-grid">/);
    ponerGrupoAbierto("Pecho");
    const abierto = ventanaRegistro(datos());
    ponerGrupoAbierto(null);
    expect(abierto.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(abierto.match(/class="registro-grid">/g)).toHaveLength(1);
  });

  it("al buscar se abren todos los grupos con coincidencias", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    ponerGrupoAbierto(null);
    ponerBusquedaRegistro("PLANCH");
    const html = ventanaRegistro(datos());
    ponerBusquedaRegistro("");
    expect(html).toContain('aria-expanded="true"');
    expect(html).toMatch(/class="registro-grid">\s*<button[^>]*data-agregar="plancha"/);
  });

  it("la búsqueda deja solo lo que coincide y esconde los grupos que quedan vacíos", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    ponerBusquedaRegistro("PLANCH");
    const html = ventanaRegistro(datos());
    ponerBusquedaRegistro("");
    expect(html).toContain('value="PLANCH"');
    expect(html).toMatch(/data-agregar="plancha"[^>]*data-buscar="plancha[^"]*">/);
    expect(html).toMatch(/data-agregar="press-banca"[^>]*data-buscar="[^"]*" hidden>/);
    expect(html).toMatch(/id="registro-sin-resultados" hidden/);
  });

  it("si no coincide nada, lo dice", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    ponerBusquedaRegistro("zzz");
    const html = ventanaRegistro(datos());
    ponerBusquedaRegistro("");
    expect(html).not.toMatch(/id="registro-sin-resultados" hidden/);
    expect(html).toContain("No encontramos ese ejercicio");
  });

  it("respeta la lista que configuró el entrenador para cada grupo", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    const html = ventanaRegistro(datos({ config: { porGrupo: { pecho: ["plancha"] } } }));
    const pecho = html.slice(html.indexOf(">Pecho<"), html.indexOf(">Abdomen<"));
    expect(pecho).toContain('data-agregar="plancha"');
    expect(pecho).not.toContain('data-agregar="press-banca"');
  });

  it("con día de hoy: tarjeta grande de Hoy, Abdomen a la vista y el resto tras Mostrar más grupos", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    const curl: EjercicioBanco = { id: "curl", nombre: "Curl", tipo: "peso", grupo: "biceps", musculos: { biceps: 1 }, gifRuta: null };
    const b = [press, plancha, curl];
    const html = ventanaRegistro(datos({ banco: b, indice: indiceBanco(b) }));
    expect(html).toContain("registro-grupo-hoy-tarjeta");
    expect(html).toContain("registro-hoy-minis");
    const boton = html.indexOf("Mostrar más grupos");
    expect(boton).toBeGreaterThan(html.indexOf(">Abdomen<"));
    expect(html.indexOf('data-grupo="Bíceps"')).toBeGreaterThan(boton);
    expect(html).toMatch(/class="registro-mas" hidden/);
    // Buscando, se muestran todos y el botón se esconde.
    ponerBusquedaRegistro("curl");
    const buscando = ventanaRegistro(datos({ banco: b, indice: indiceBanco(b) }));
    ponerBusquedaRegistro("");
    expect(buscando).toMatch(/class="registro-mas">/);
    expect(buscando).toMatch(/id="registro-mas-boton"[^>]* hidden>/);
  });

  it("lo que ya está en el entrenamiento sale deshabilitado", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 1) });
    const html = ventanaRegistro(datos());
    expect(html).toMatch(/class="registro-opcion agregado" data-agregar="press-banca"\s+disabled/);
    expect(html).toContain("✓ Ya en tu entrenamiento");
    expect(html).not.toMatch(/data-agregar="plancha"\s+disabled/);
  });
});

describe("aviso por molestia", () => {
  const prensa: EjercicioBanco = {
    id: "prensa", nombre: "Prensa de piernas", tipo: "peso", grupo: "pierna", musculos: { cuadriceps: 1 }, gifRuta: null,
  };
  const capturando = (e: EjercicioBanco, cuida: ("rodilla" | "hombro" | "espalda")[]) => {
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), e, null, 2), activo: 0 });
    return ventanaRegistro(datos({ banco: [prensa, press], indice: indiceBanco([prensa, press]), cuida }));
  };

  it("sale en los ejercicios que cargan la molestia que cuida su rutina", () => {
    expect(capturando(prensa, ["rodilla"])).toContain('class="registro-aviso-molestia"');
    expect(capturando(prensa, ["rodilla"])).toContain("podría ser incómodo para tu rodilla");
    expect(capturando(press, ["hombro"])).toContain("podría ser incómodo para tu hombro");
  });

  it("no sale si su rutina no cuida esa molestia, ni en los que no la cargan", () => {
    expect(capturando(prensa, [])).not.toContain("registro-aviso-molestia");
    expect(capturando(press, ["rodilla"])).not.toContain("registro-aviso-molestia");
    expect(capturando(prensa, ["hombro"])).not.toContain("registro-aviso-molestia");
  });
});

describe("capturar", () => {
  it("el activo va en grande con sus campos; todos van en la tira de arriba", () => {
    let b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 2);
    b = agregarEjercicio(b, plancha, null, 1);
    b = agregarEjercicio(b, { ...press, id: "otro", nombre: "Otro" }, null, 1);
    ponerEstadoRegistro({ vista: "capturar", borrador: b, activo: 1 });
    const html = ventanaRegistro(datos());
    // Solo la plancha (activa) tiene campos: segundos y sin kg.
    expect(html.match(/data-campo="reps"/g)).toHaveLength(1);
    expect(html).not.toContain('data-campo="peso"');
    expect(html).toContain(">seg<");
    // Los tres en la tira, en orden y antes del activo; el abierto marcado.
    const tira = html.indexOf('id="registro-tira"');
    expect(tira).toBeGreaterThan(-1);
    expect(tira).toBeLessThan(html.indexOf("registro-ejercicio activo"));
    expect(html.match(/class="registro-tira-ej [a-z]+( abierto)?" data-activar="\d"/g)).toEqual([
      'class="registro-tira-ej pendiente" data-activar="0"',
      'class="registro-tira-ej actual abierto" data-activar="1"',
      'class="registro-tira-ej pendiente" data-activar="2"',
    ]);
    expect(html).toContain("2 de 3");
    // "+ Agregar" va al final de la tira y también como botón abajo.
    expect(html).toContain('class="registro-tira-ej registro-tira-mas" data-accion="agregar"');
    expect(html).toContain("+ Agregar ejercicio");
    expect(html).toContain('class="registro-tira arriba"');
  });

  it("con reloj, el reloj va escondido en el ☰ y la tira sube sola a su renglón", () => {
    const b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12", Date.UTC(2026, 9, 12, 17, 32)), press, null, 2);
    ponerEstadoRegistro({ vista: "capturar", borrador: b, activo: 0 });
    const html = ventanaRegistro(datos());
    expect(html).toContain('class="cronometro-menu"');
    expect(html).toContain('class="registro-tira arriba" id="registro-tira"');
    expect(html.indexOf("cronometro-menu")).toBeLessThan(html.indexOf("registro-tira"));
  });

  it("la biserie va pegada en la tira y la cuenta es por ejercicio", () => {
    let b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 2);
    b = agregarBiserie(b, { e: plancha, previas: null, seriesRutina: 2 }, { e: { ...press, id: "otro", nombre: "Otro" }, previas: null, seriesRutina: 2 });
    ponerEstadoRegistro({ vista: "capturar", borrador: b, activo: 1 });
    const html = ventanaRegistro(datos());
    expect(html).toMatch(/registro-tira-bis">\s*<button[^>]*data-activar="1"[\s\S]*?data-activar="1"/);
    expect(html).toContain("2 y 3 de 3");
  });

  it("con nota de peso del banco (disco), la muestra en lugar de la de mancuerna", () => {
    const frontales: EjercicioBanco = {
      id: "elevaciones-frontales", nombre: "Elevaciones frontales con disco", tipo: "peso", grupo: "hombro",
      musculos: { hombro: 1 }, gifRuta: null, notaPeso: "Ingresa el peso del disco.", pesoPorMancuerna: true,
    };
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), frontales, null, 2) });
    const html = ventanaRegistro(datos({ banco: [frontales], indice: indiceBanco([frontales]) }));
    expect(html).toContain("Ingresa el peso del disco.");
    expect(html).not.toContain("el peso de una mancuerna");
  });

  it("sin elegir uno, el activo es el último agregado", () => {
    let b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 2);
    b = agregarEjercicio(b, plancha, null, 1);
    ponerEstadoRegistro({ vista: "capturar", borrador: b });
    const html = ventanaRegistro(datos());
    expect(html).toMatch(/registro-ejercicio activo" data-indice="1"/);
    expect(html).toContain('data-activar="0"');
  });

  it("con un solo ejercicio no muestra Anterior/Siguiente", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 2) });
    const html = ventanaRegistro(datos());
    expect(html).not.toContain("Siguiente");
    expect(html.match(/data-campo="peso"/g)).toHaveLength(2);
  });

  it("termina el entrenamiento en vez de solo guardarlo", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 1) });
    const html = ventanaRegistro(datos());
    expect(html).toContain("Terminar entrenamiento");
    // Eliminar es el bote de basura, en el mismo renglón que Terminar (2026-12-10).
    expect(html).toMatch(/registro-final[\s\S]*registro-basura[\s\S]*aria-label="Eliminar entrenamiento"[\s\S]*Terminar entrenamiento/);
    // El cardio ya no tiene su botón: se agrega desde la lista de ejercicios.
    expect(html).not.toContain('data-accion="cardio"');
  });

  it("sin ejercicios, la basura va en la esquina de «Agrega tu primer ejercicio»", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    const html = ventanaRegistro(datos());
    expect(html).toMatch(/tarjeta vacio[\s\S]*registro-basura esquina/);
    expect(html).not.toContain("registro-final");
  });

  it("sin entrenamiento abierto no hay qué capturar: vuelve al inicio", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: null });
    expect(ventanaRegistro(datos())).toContain("Iniciar entrenamiento");
  });
});

describe("video del ejercicio", () => {
  const conVideo: EjercicioBanco = { ...press, videoRuta: "ejercicios/press-banca.mp4" };

  it("el activo con video lo reproduce en bucle, sin sonido y en línea, con el GIF de póster", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 1) });
    const html = ventanaRegistro(datos({ banco: [conVideo, plancha], indice: indiceBanco([conVideo, plancha]) }));
    expect(html).toMatch(/<video[^>]*class="registro-ej-gif registro-ej-video"/);
    expect(html).toContain("ejercicios%2Fpress-banca.mp4?alt=media");
    for (const attr of ["autoplay", "muted", "loop", "playsinline"]) expect(html).toMatch(new RegExp(`<video[^>]*\\s${attr}[\\s>]`));
    expect(html).toMatch(/<video[^>]*poster="[^"]*press-banca\.webp/);
  });

  it("toma el video del banco aunque el entrenamiento se haya empezado antes de que existiera", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 1) });
    expect(ventanaRegistro(datos({ banco: [conVideo], indice: indiceBanco([conVideo]) }))).toContain("<video");
  });

  it("sin video sigue el GIF, y el grid nunca carga videos", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 1) });
    expect(ventanaRegistro(datos())).not.toContain("<video");
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    expect(ventanaRegistro(datos({ banco: [conVideo], indice: indiceBanco([conVideo]) }))).not.toContain("<video");
  });
});

describe("editar y eliminar del historial", () => {
  const guardada: Sesion = {
    id: "sesion123abc", fecha: "2026-10-10", origen: "manual",
    ejercicios: [{ ejercicioId: "press-banca", nombre: "Press de banca", series: [{ reps: 10, peso: 40 }] }],
  };

  it("cada entrenamiento del historial trae Editar y Eliminar", () => {
    ponerEstadoRegistro({ vista: "historial", borrador: null });
    const html = ventanaRegistro(datos({ sesiones: [guardada] }));
    expect(html).toContain(`data-editar="sesion123abc"`);
    expect(html).toContain(`data-borrar="sesion123abc"`);
  });

  it("editando: guarda cambios en vez de terminar, y la cabecera dice qué día se corrige", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: borradorDeSesion(guardada, banco) });
    const html = ventanaRegistro(datos({ sesiones: [guardada] }));
    expect(html).toContain("Guardar cambios");
    expect(html).toContain("Cancelar cambios");
    expect(html).not.toContain("Terminar entrenamiento");
    expect(cabeceraRegistro()).toEqual({ titulo: "Editando entrenamiento", detalle: "sábado, 10 de octubre" });
  });
});

describe("avisoReps", () => {
  it("dice cuántas reps escribió y trae los dos botones", () => {
    const html = avisoReps(25);
    expect(html).toContain("¿Estás seguro que hiciste 25 reps?");
    expect(html).toContain("No es que desconfíe de ti o algo, pero son muchas.");
    expect(html).toMatch(/data-reps="corregir">No, me equivoqué</);
    expect(html).toMatch(/data-reps="seguir">Sí, continuar</);
  });
});

describe("entrenamientos sin internet", () => {
  it("avisa cuántos esperan internet para enviarse", () => {
    expect(ventanaRegistro(datos({ pendientes: 1 }))).toContain("1 entrenamiento espera internet para enviarse.");
    expect(ventanaRegistro(datos({ pendientes: 3 }))).toContain("3 entrenamientos esperan internet para enviarse.");
    expect(ventanaRegistro(datos())).not.toContain("registro-pendientes");
  });
});

describe("promedio por sesión", () => {
  it("sin sesiones medidas dice —, y pasando de una hora usa horas", () => {
    expect(ventanaRegistro(datos())).toContain("<strong>—</strong><span>promedio por sesión");
    expect(ventanaRegistro(datos({ promedioMinutos: 65 }))).toContain("<strong>1 h 05</strong><span>promedio por sesión");
  });
});


describe("entrenamiento guiado", () => {
  it("abre la captura con el ejercicio del día en grande, su GIF y lo que pide la rutina", () => {
    expect(empezarGuiado(datos(), Date.UTC(2026, 9, 12, 17, 0))).toBe(true);
    expect(entrenamientoAbierto()).toBe("nuevo");
    const html = ventanaRegistro(datos());
    expect(html).toContain("registro-ejercicio activo");
    expect(html).toContain("Press de banca");
    expect(html).toContain("ejercicios%2Fpress-banca.webp");
    expect(html).toContain("Tu rutina: 4 × 10");
    expect(html.match(/data-campo="reps"/g)).toHaveLength(4);
    expect(cabeceraRegistro()).toBeNull();
  });

  it("con uno abierto no arma otro", () => {
    const b = nuevoBorrador("b1234567", "2026-10-12");
    ponerEstadoRegistro({ vista: "inicio", borrador: b });
    expect(empezarGuiado(datos())).toBe(false);
    expect(ventanaRegistro(datos())).toContain("Agrega tu primer ejercicio");
  });

  it("en blanco abre la captura sin ejercicios cargados, y con uno abierto no arma otro", () => {
    expect(empezarEnBlanco(datos())).toBe(true);
    expect(entrenamientoAbierto()).toBe("nuevo");
    expect(ventanaRegistro(datos())).toContain("Agrega tu primer ejercicio");
    expect(empezarEnBlanco(datos())).toBe(false);
  });

  it("avisa de los ejercicios de la rutina que no están en el banco", () => {
    const dia = { nombreDia: "Pecho", ejercicios: [{ nombre: "Máquina inventada", series: 3, repeticiones: "12", pesoONota: "" }] };
    empezarGuiado(datos({ dia }));
    expect(ventanaRegistro(datos({ dia }))).toContain("Máquina inventada");
  });
});

describe("marcar ejercicio como completo", () => {
  const guiado = () => {
    let b: Borrador = { ...nuevoBorrador("b1234567", "2026-10-12"), guiado: { nombreDia: "Pecho", sinLigar: [] } };
    b = agregarEjercicio(b, press, null, 2);
    b = agregarEjercicio(b, plancha, null, 2);
    return b;
  };

  it("ofrece el botón en la tarjeta abierta y, marcado, la pinta de verde", () => {
    const b = guiado();
    ponerEstadoRegistro({ vista: "capturar", borrador: b, activo: 0 });
    let html = ventanaRegistro(datos());
    expect(html).toContain('data-completo="0"');
    expect(html).toContain("Completar");
    expect(html).not.toContain("registro-ejercicio activo completo");
    ponerEstadoRegistro({ vista: "capturar", borrador: marcarCompleto(b, 0, true), activo: 0 });
    html = ventanaRegistro(datos());
    expect(html).toContain("registro-ejercicio activo completo");
    expect(html).toContain("Completado");
  });

  it("en la tira, el que ya se completó lleva palomita y cuenta en los hechos", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: marcarCompleto(guiado(), 0, true), activo: 1 });
    const html = ventanaRegistro(datos());
    expect(html).toContain('class="registro-tira-ej hecho" data-activar="0"');
    expect(html).toContain("registro-tira-palomita");

  });

  it("se desmarca y no viaja al guardar", () => {
    const b = marcarCompleto(guiado(), 0, true);
    expect(b.ejercicios[0].completo).toBe(true);
    expect(marcarCompleto(b, 0, false).ejercicios[0].completo).toBeUndefined();
    const conSerie = { ...b, ejercicios: b.ejercicios.map((e) => ({ ...e, series: [{ reps: "10", peso: "40" }] })) };
    const r = paraEnviar(conSerie);
    expect(r.ok).toBe(true);
    if (r.ok) expect(JSON.stringify(r.datos)).not.toContain("completo");
  });

  it("en una biserie marca los dos", () => {
    let b: Borrador = { ...nuevoBorrador("b1234567", "2026-10-12"), guiado: { nombreDia: "Pecho", sinLigar: [] } };
    b = agregarBiserie(b, { e: press, previas: null, seriesRutina: 2 }, { e: plancha, previas: null, seriesRutina: 2 });
    const m = marcarCompleto(b, 1, true);
    expect(m.ejercicios.map((e) => e.completo)).toEqual([true, true]);
  });

  it("también sale en un entrenamiento armado en Registro", () => {
    const b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 2);
    ponerEstadoRegistro({ vista: "capturar", borrador: b });
    expect(ventanaRegistro(datos())).toContain('data-completo="0"');
    ponerEstadoRegistro({ vista: "capturar", borrador: marcarCompleto(b, 0, true) });
    expect(ventanaRegistro(datos())).toContain("registro-ejercicio activo completo");
  });

  it("la palomita va arriba, junto al video del ejercicio", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: guiado(), activo: 0 });
    const html = ventanaRegistro(datos());
    expect(html.indexOf('data-completo="0"')).toBeLessThan(html.indexOf("registro-activo-nombre"));
  });

  it("no sale al corregir un entrenamiento ya guardado", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: { ...agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 2), edicion: true } });
    expect(ventanaRegistro(datos())).not.toContain("data-completo");
  });
});

describe("cardio dentro de la lista de ejercicios", () => {
  const caminadora: EjercicioBanco = { id: "caminadora", nombre: "Caminadora", tipo: "cardio", grupo: "cardio", musculos: {}, gifRuta: null };
  const conCardio = (campos: Partial<DatosRegistro> = {}) => datos({ banco: [...banco, caminadora], indice: indiceBanco([...banco, caminadora]), ...campos });

  it("sale como un grupo «Cardio» y se agrega de un toque", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    const html = ventanaRegistro(conCardio());
    expect(html).toContain("Cardio");
    expect(html.match(/data-agregar="caminadora"/g)).toHaveLength(1);
  });

  it("no sale en modo biserie", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12"), modoElegir: "biserie" });
    expect(ventanaRegistro(conCardio())).not.toContain('data-agregar="caminadora"');
  });
});

describe("cronómetro", () => {
  it("corre desde que inició el entrenamiento, en la captura y también al elegir", () => {
    const inicio = Date.UTC(2026, 9, 12, 17, 0);
    ponerEstadoRegistro({ vista: "capturar", borrador: nuevoBorrador("b1234567", "2026-10-12", inicio) });
    expect(ventanaRegistro(datos())).toContain(`data-desde="${inicio}"`);
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12", inicio) });
    expect(ventanaRegistro(datos())).toContain(`data-desde="${inicio}"`);
  });
  it("no sale al corregir uno ya guardado", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: { ...nuevoBorrador("b1234567", "2026-10-12", 1000), edicion: true } });
    expect(ventanaRegistro(datos())).not.toContain("data-desde");
  });
});

describe("resumen al terminar", () => {
  const resumen = {
    minutos: 48, ejercicios: 2, series: 7, kilos: 1240,
    musculos: [{ musculo: "pecho", nombre: "Pecho", principal: true }, { musculo: "hombro", nombre: "Hombros", principal: false }],
    subidas: [{ musculo: "pecho", nombre: "Pecho", antes: 2, despues: 3, nivel: 4.1 }],
    enTelefono: false, guiado: true, dia: "Pecho y hombro",
  };
  it("muestra duración, lo que hizo y lo que subió de rango, sin «Músculos que trabajaste»", () => {
    ponerEstadoRegistro({ vista: "resumen", borrador: null, resumen });
    const html = ventanaRegistro(datos({ sexo: "M" }));
    expect(html).toContain("¡Entrenamiento terminado!");
    expect(html).toContain("Pecho y hombro");
    expect(html).toContain("<strong>48 min</strong>");
    expect(html).toContain("1,240 kg");
    expect(html).toContain("¡Subiste de rango!");
    expect(html).toContain("En forma → Intermedio");
    expect(html).not.toContain("Músculos que trabajaste");
    expect(html).toContain('data-accion="listo"');
    expect(html).not.toContain("se enviará solo");
  });
  it("el premio (entrada escalonada) sale una sola vez, solo si se pidió", () => {
    ponerEstadoRegistro({ vista: "resumen", borrador: null, resumen });
    expect(ventanaRegistro(datos())).not.toContain("con-premio");
    marcarPremioResumen();
    expect(ventanaRegistro(datos())).toContain('class="registro con-premio"');
    expect(ventanaRegistro(datos())).not.toContain("con-premio");
  });
  it("un récord pinta su renglón entero de dorado", () => {
    const filas = [
      { ejercicioId: "a", nombre: "Press", gifRuta: null, series: "80×8", etiqueta: { tipo: "record" as const, texto: "Récord" } },
      { ejercicioId: "b", nombre: "Remo", gifRuta: null, series: "60×10", etiqueta: null },
    ];
    ponerEstadoRegistro({ vista: "resumen", borrador: null, resumen: { ...resumen, filas } });
    const html = ventanaRegistro(datos());
    expect(html.match(/class="resumen-ej record"/g)).toHaveLength(1);
  });
  it("sin internet avisa que se guardó en el teléfono", () => {
    ponerEstadoRegistro({ vista: "resumen", borrador: null, resumen: { ...resumen, enTelefono: true, subidas: [] } });
    const html = ventanaRegistro(datos());
    expect(html).toContain("se enviará solo");
    expect(html).not.toContain("Subiste de rango");
  });
  it("sin resumen regresa al inicio de Registro", () => {
    ponerEstadoRegistro({ vista: "resumen", borrador: null });
    expect(ventanaRegistro(datos())).toContain("Tu semana");
  });
});

describe("biseries y dropsets", () => {
  const remo: EjercicioBanco = { id: "remo", nombre: "Remo con barra", tipo: "peso", grupo: "espalda", musculos: { espalda: 1 }, gifRuta: null };
  const conRemo = (campos: Partial<DatosRegistro> = {}) => datos({ banco: [press, plancha, remo], indice: indiceBanco([press, plancha, remo]), ...campos });
  const biserie = () => agregarCaida(agregarBiserie(nuevoBorrador("b1234567", "2026-10-12", Date.now()),
    { e: press, previas: null, seriesRutina: 1 },
    { e: remo, previas: null, seriesRutina: 1 }), 0, 0);

  it("el selector abre en un ejercicio; en biserie marca A y B y habilita agregarlas", () => {
    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12") });
    let html = ventanaRegistro(conRemo());
    expect(html).toMatch(/data-modo="uno" aria-pressed="true"/);
    expect(html).toContain('data-agregar="remo"');
    expect(html).not.toContain("Agregar biserie");

    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12"), modoElegir: "biserie", seleccion: ["press-banca"] });
    html = ventanaRegistro(conRemo());
    expect(html).toContain('data-biserie-elegir="remo"');
    expect(html).not.toContain('data-agregar="remo"');
    expect(html).toMatch(/registro-opcion marcada" data-biserie-elegir="press-banca"/);
    expect(html).toMatch(/data-accion="agregar-biserie" disabled/);

    ponerEstadoRegistro({ vista: "elegir", borrador: nuevoBorrador("b1234567", "2026-10-12"), modoElegir: "biserie", seleccion: ["press-banca", "remo"] });
    html = ventanaRegistro(conRemo());
    expect(html).toMatch(/data-accion="agregar-biserie" >/);
    expect(html).toContain('aria-label="Ejercicio B">B<');
  });

  it("la biserie se captura en un bloque, por rondas A y B, con sus bajadas", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: biserie(), activo: 1 });
    const html = ventanaRegistro(conRemo());
    expect(html).toContain("<span>Biserie</span>");
    expect(html).not.toContain("🔗");
    expect(html).toContain("Ronda 1");
    expect(html).toMatch(/registro-serie-num letra tocable[^>]*data-menu-serie="0:0"[^>]*>A</);
    expect(html).toMatch(/data-menu-serie="1:0"[^>]*>B</);
    expect(html).toContain('data-caida="0" data-campo="peso"');
    expect(html).toContain('data-agregar-ronda="0"');
    expect(html).not.toContain("data-quitar-serie");
  });

  it("la unidad ya no tiene fila en la tarjeta: se cambia dentro de la rueda (entrenador, 2026-12-14)", () => {
    const b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12", Date.now()), press, null, 1);
    ponerEstadoRegistro({ vista: "capturar", borrador: b });
    const html = ventanaRegistro(datos());
    expect(html).not.toContain("data-unidad");
    expect(html).not.toContain("registro-unidad");
    expect(html).toContain("<span>kg</span>");
  });

  it("peso y reps se eligen en la rueda: los campos son de solo lectura", () => {
    const b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12", Date.now()), press, null, 1);
    ponerEstadoRegistro({ vista: "capturar", borrador: b });
    const html = ventanaRegistro(datos());
    expect(html).toMatch(/<label class="registro-campo selector">\s*<input inputmode="none" readonly[^>]*data-campo="peso"/);
    expect(html).toMatch(/<label class="registro-campo selector">\s*<input inputmode="none" readonly[^>]*data-campo="reps"/);
  });

  it("un corporal no lleva kg hasta agregar peso extra", () => {
    const b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12", Date.now()), { ...plancha, tipo: "corporal", nombre: "Lagartijas" }, null, 1);
    ponerEstadoRegistro({ vista: "capturar", borrador: b });
    const html = ventanaRegistro(datos());
    expect(html).not.toContain('data-campo="peso"');
    expect(html).toContain('data-peso-extra="0"');
  });

  it("tocar el número de la serie ofrece agregar una bajada", () => {
    const b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12", Date.now()), press, null, 1);
    ponerEstadoRegistro({ vista: "capturar", borrador: b });
    expect(ventanaRegistro(datos())).not.toContain("data-agregar-caida");
    ponerEstadoRegistro({ vista: "capturar", borrador: b, menuSerie: "0:0" });
    expect(ventanaRegistro(datos())).toContain('data-agregar-caida="0:0"');
  });

  it("los de tiempo no tienen dropset", () => {
    const b = agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12", Date.now()), plancha, null, 1);
    ponerEstadoRegistro({ vista: "capturar", borrador: b });
    expect(ventanaRegistro(datos())).not.toContain("data-menu-serie");
  });

  it("el historial marca la biserie y pega las bajadas a su serie", () => {
    ponerEstadoRegistro({ vista: "historial", borrador: null });
    const sesiones: Sesion[] = [{
      id: "s1", fecha: "2026-10-12", origen: "manual", ejercicios: [
        { ejercicioId: "press-banca", nombre: "Press de banca", biserie: "b1", series: [{ reps: 10, peso: 40, caidas: [{ reps: 8, peso: 30 }] }] },
        { ejercicioId: "remo", nombre: "Remo con barra", biserie: "b1", series: [{ reps: 12, peso: 30 }] },
      ],
    }];
    const html = ventanaRegistro(conRemo({ sesiones }));
    expect(html).toContain('ejercicio A">A</span>Press de banca');
    expect(html).toContain('ejercicio B">B</span>Remo con barra');
    expect(html).toContain("40 kg × 10 ↓ 30 kg × 8");
  });
});

describe("aviso al terminar con el modo sin datos", () => {
  it("dice que hace falta internet y recomienda quitar el modo al tener conexión", () => {
    const html = avisoTerminadoSinDatos(true);
    expect(html).toContain("se necesita conexión a internet");
    expect(html).toContain("quites el modo sin datos");
    expect(html).toContain(`role="alertdialog"`);
    expect(html).toContain(`data-sin-datos-fin="entendido"`);
  });

  it("ofrece quitar el modo solo si hay quien lo apague", () => {
    expect(avisoTerminadoSinDatos(true)).toContain(`data-sin-datos-fin="apagar"`);
    expect(avisoTerminadoSinDatos(false)).not.toContain(`data-sin-datos-fin="apagar"`);
  });
});

describe("cierre automático de un entrenamiento olvidado", () => {
  const inicio = Date.UTC(2026, 9, 12, 15, 0);
  const abierto = () => ({
    ...nuevoBorrador("b1234567", "2026-10-12", inicio),
    ejercicios: [{ ejercicioId: "press-banca", nombre: "Press de banca", tipo: "peso" as const, gifRuta: null, series: [{ reps: "10", peso: "40" }] }],
  });

  it("a las 4 horas lo manda por la cola, lo quita de la pantalla y lo dice en Registro", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: abierto() });
    const encolados: unknown[] = [];
    let enviado = false;
    const cerro = cerrarSiVencido({ encolar: (e) => encolados.push(e), enviarAhora: () => { enviado = true; } }, inicio + 4 * 3_600_000);
    expect(cerro).toBe(true);
    expect(encolados).toHaveLength(1);
    expect(enviado).toBe(true);
    expect(entrenamientoAbierto()).toBeNull();
    expect(ventanaRegistro(datos())).toContain("lo cerramos solo");
  });

  it("antes de las 4 horas no lo toca", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: abierto() });
    expect(cerrarSiVencido({ encolar: () => {}, enviarAhora: () => {} }, inicio + 4 * 3_600_000 - 1)).toBe(false);
    expect(entrenamientoAbierto()).toBe("nuevo");
  });
});

describe("intento de récord en la última serie (semana de fuerza)", () => {
  const fuerza = { numero: 3, total: 4, fase: "fuerza" as const, rpe: "8–9", objetivo: 8.5 };
  const previa = (id: string, fecha: string): Sesion => ({ id, fecha, origen: "manual", ejercicios: [{ ejercicioId: "press-banca", nombre: "Press de banca", series: [{ reps: 10, peso: 40 }] }] });
  const tres = [previa("s3", "2026-10-08"), previa("s2", "2026-10-05"), previa("s1", "2026-10-01")];

  it("la última serie sugiere su mejor peso con una rep más; las demás, el sugerido normal", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 3), activo: 0 });
    const html = ventanaRegistro(datos({ sesiones: tres, semana: fuerza }));
    expect(html).toContain("Última serie: intento de récord");
    expect(html).toMatch(/intento de récord<\/span> <strong>40 kg<\/strong> <span class="registro-sugerido-reps">× 11 reps/);
    const pesos = [...html.matchAll(/data-campo="peso"\s+value="" placeholder="([^"]+)"/g)].map((m) => m[1]);
    expect(pesos).toEqual(["37.5", "37.5", "40"]);
    expect(html).toMatch(/data-serie="2" data-campo="reps"\s+value="" placeholder="11"/);
  });

  it("no en otra semana, ni si ya lo hizo esta semana", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 3), activo: 0 });
    expect(ventanaRegistro(datos({ sesiones: tres, semana: { ...fuerza, numero: 2, fase: "carga", rpe: "8", objetivo: 8 } }))).not.toContain("intento de récord");
    // datos().hoy es lunes 2026-10-12: una sesión de hoy mismo ya cuenta como "esta semana".
    expect(ventanaRegistro(datos({ sesiones: [previa("s4", "2026-10-12"), ...tres], semana: fuerza }))).not.toContain("intento de récord");
  });

  it("no si su rutina cuida una molestia que el ejercicio carga", () => {
    ponerEstadoRegistro({ vista: "capturar", borrador: agregarEjercicio(nuevoBorrador("b1234567", "2026-10-12"), press, null, 3), activo: 0 });
    expect(ventanaRegistro(datos({ sesiones: tres, semana: fuerza, cuida: ["hombro"] }))).not.toContain("intento de récord");
  });
});

describe("biserie: el peso sugerido va a lo ancho, con su letra", () => {
  it("fuera de las columnas, debajo de los dos ejercicios", () => {
    const sentadilla: EjercicioBanco = { id: "sentadilla", nombre: "Sentadilla", tipo: "peso", grupo: "pierna", musculos: { cuadriceps: 1 }, gifRuta: null };
    const previa: Sesion = { id: "s1", fecha: "2026-10-08", origen: "manual", ejercicios: [{ ejercicioId: "press-banca", nombre: "Press de banca", series: [{ reps: 10, peso: 40 }] }] };
    ponerEstadoRegistro({ vista: "capturar", activo: 0, borrador: agregarBiserie(nuevoBorrador("b1234567", "2026-10-12"), { e: press, previas: null, seriesRutina: 2 }, { e: sentadilla, previas: null, seriesRutina: 2 }) });
    const html = ventanaRegistro(datos({ banco: [press, sentadilla], indice: indiceBanco([press, sentadilla]), sesiones: [previa], semana: { numero: 2, total: 4, fase: "carga", rpe: "8", objetivo: 8 } }));
    const columnas = html.slice(html.indexOf("registro-biserie-ejs"), html.indexOf("registro-biserie-notas"));
    expect(columnas).not.toContain("Peso sugerido");
    const notas = html.slice(html.indexOf("registro-biserie-notas"));
    expect(notas).toMatch(/<span class="registro-letra">A<\/span><span class="registro-sugerido-titulo">Peso sugerido/);
    expect(notas).toMatch(/<span class="registro-letra">B<\/span>Semana de carga/);
  });
});

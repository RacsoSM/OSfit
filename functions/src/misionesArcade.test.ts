import { describe, expect, it } from "vitest";
import {
  DIARIAS, PREMIOS, SEMANALES, alDia, avanceDe, avancesEntre, contarPartida, contarRegalo, contarRobo, contadoresVacios, hazanasDePartida, juegoDelDia, misionesDeLaSemana, misionesDelDia,
  MAX_MINUTOS_SESION, META_MINUTOS_SEMANA, completaLider, detalleDe, ejercicioDeLaSemana, lleva8h, puedeReclamar, redondearUmbral, renovaciones, siguienteLider, sortear, textoDe,
} from "./misionesArcade";

const extra = { juego: "kettlebellBird", umbral: 320, liderAhora8h: false };

describe("sorteo de misiones", () => {
  it("con la misma semilla sale lo mismo, sin repetir", () => {
    const a = sortear(["a", "b", "c", "d", "e"], 3, "2026-12-08");
    expect(a).toEqual(sortear(["a", "b", "c", "d", "e"], 3, "2026-12-08"));
    expect(new Set(a).size).toBe(3);
  });

  it("3 diarias y 3 semanales de su lista", () => {
    const d = misionesDelDia("2026-12-08");
    expect(d).toHaveLength(3);
    expect(d.every((x) => DIARIAS.includes(x))).toBe(true);
    const s = misionesDeLaSemana("2026-12-07");
    expect(s).toHaveLength(5);
    expect(s.slice(0, 3).every((x) => SEMANALES.includes(x))).toBe(true);
    // Las 2 de entrenamiento salen todas las semanas.
    expect(s.slice(3)).toEqual(["recordEjercicio", "horasSemana"]);
    expect(misionesDeLaSemana("2026-12-14").slice(3)).toEqual(["recordEjercicio", "horasSemana"]);
  });

  it("el juego del día es uno de los 5 y el mismo todo el día", () => {
    expect(juegoDelDia("2026-12-08")).toEqual(juegoDelDia("2026-12-08"));
    expect(["torreDiscos", "kettlebellBird", "boxJump", "pesaRun", "turboShake"]).toContain(juegoDelDia("2026-12-08").clave);
  });
});

describe("premios y umbral", () => {
  it("premios chicos: vida, 1 o 2 monedas", () => {
    expect(PREMIOS.alcanzaX).toEqual({ monedas: 1, vidas: 0 });
    expect(PREMIOS.lider8h).toEqual({ monedas: 2, vidas: 0 });
    expect(PREMIOS.cincoJuegos).toEqual({ monedas: 0, vidas: 1 });
    expect(PREMIOS.veintePartidas).toEqual({ monedas: 0, vidas: 1 });
  });

  it("el promedio se redondea a un número limpio; sin datos, 1", () => {
    expect(redondearUmbral(87)).toBe(85);
    expect(redondearUmbral(342)).toBe(340);
    expect(redondearUmbral(1234)).toBe(1250);
    expect(redondearUmbral(0)).toBe(1);
    expect(redondearUmbral(Number.NaN)).toBe(1);
  });
});

describe("avance", () => {
  const c = { ...contadoresVacios("2026-12-08", "2026-12-07"), juegosDia: ["a", "b", "c"], mejorDiaPorJuego: { kettlebellBird: 330 } };

  it("juega los 5 juegos: cuántos distintos llevas", () => {
    expect(avanceDe("cincoJuegos", c, extra)).toEqual({ avance: 3, meta: 5 });
  });

  it("alcanza X: cumplida cuando tu mejor de hoy en ese juego llega a X", () => {
    expect(avanceDe("alcanzaX", c, extra)).toEqual({ avance: 1, meta: 1 });
    expect(avanceDe("alcanzaX", c, { ...extra, umbral: 400 })).toEqual({ avance: 0, meta: 1 });
  });

  it("el texto lleva el juego y el número", () => {
    expect(textoDe("alcanzaX", { juegoNombre: "Fit Bird", umbral: 320 })).toBe("Alcanza 320 puntos en Fit Bird");
    expect(textoDe("tresDelJuego", { juegoNombre: "Fit Bird", umbral: 320 })).toBe("Juega 3 partidas de Fit Bird");
  });
});

describe("contarPartida", () => {
  const base = contadoresVacios("2026-12-08", "2026-12-07");
  const p = { juego: "turboShake", puntos: 120, record: false, hoy: "2026-12-08", lunes: "2026-12-07" };

  it("suma día y semana, el juego una vez, el mejor de hoy por juego y el día de la semana una vez", () => {
    let c = contarPartida(base, p);
    c = contarPartida(c, { ...p, puntos: 90 });
    expect(c.partidasDia).toBe(2);
    expect(c.partidasSemana).toBe(2);
    expect(c.juegosDia).toEqual(["turboShake"]);
    expect(c.partidasPorJuegoDia.turboShake).toBe(2);
    expect(c.mejorDiaPorJuego.turboShake).toBe(120);
    expect(c.diasSemana).toEqual(["2026-12-08"]);
  });

  it("un récord suma al día y a los juegos distintos de la semana, sin repetir", () => {
    let c = contarPartida(base, { ...p, record: true });
    c = contarPartida(c, { ...p, record: true });
    expect(c.recordDia).toBe(2);
    expect(c.juegosRecordSemana).toEqual(["turboShake"]);
  });

  it("una partida guardada pasada la medianoche cuenta para el día nuevo", () => {
    const ayer = contarPartida(base, p);
    const hoy = contarPartida(ayer, { ...p, hoy: "2026-12-09" });
    expect(hoy.partidasDia).toBe(1);
    expect(hoy.partidasSemana).toBe(2);
    expect(hoy.diasSemana).toEqual(["2026-12-08", "2026-12-09"]);
  });
});

describe("contarRobo", () => {
  it("todo intento cuenta hoy; los exitosos, en la semana", () => {
    let c = contarRobo(contadoresVacios("2026-12-08", "2026-12-07"), { exito: false, hoy: "2026-12-08", lunes: "2026-12-07" });
    c = contarRobo(c, { exito: true, hoy: "2026-12-08", lunes: "2026-12-07" });
    expect(c.robosDia).toBe(2);
    expect(c.robosExitososSemana).toBe(1);
  });
});

describe("avancesEntre: lo que se avisa", () => {
  const antes = contadoresVacios("2026-12-08", "2026-12-07");
  const despues = { ...antes, partidasDia: 4, partidasSemana: 4 };
  const ex = { ...extra, juegoNombre: "Fit Bird" };

  it("solo las que subieron, con su texto y si ya se cumplió", () => {
    expect(avancesEntre(antes, despues, ["ochoPartidas", "unRobo"], ex)).toEqual([
      { id: "ochoPartidas", texto: "Juega 8 partidas en cualquier juego", avance: 4, meta: 8, cumplida: false },
    ]);
    const llena = { ...antes, partidasDia: 8 };
    expect(avancesEntre(antes, llena, ["ochoPartidas"], ex)[0]!.cumplida).toBe(true);
  });

  it("una ya reclamada no vuelve a avisar", () => {
    const reclamada = { ...despues, reclamadas: ["2026-12-08:ochoPartidas"] };
    expect(avancesEntre(antes, reclamada, ["ochoPartidas"], ex)).toEqual([]);
  });

  it("una ya cumplida que sigue sumando no vuelve a avisar", () => {
    const ya = { ...antes, partidasDia: 8 }, mas = { ...antes, partidasDia: 9 };
    expect(avancesEntre(ya, mas, ["ochoPartidas"], ex)).toEqual([]);
  });
});

describe("1er lugar 8 horas", () => {
  const T0 = "2026-12-08T10:00:00.000Z";
  const mas = (h: number, m = 0) => new Date(Date.parse(T0) + h * 3_600_000 + m * 60_000).toISOString();
  const previo = { lider: "ana", puntos: 100, desde: T0 };

  it("sin líder, el mejor lo es desde ahora", () => {
    expect(siguienteLider(null, { clienteId: "ana", puntos: 100 }, T0)).toEqual({ lider: previo, cumplioAnterior: null });
  });

  it("un empate no cambia el líder", () => {
    expect(siguienteLider(previo, { clienteId: "bety", puntos: 100 }, mas(9))).toEqual({ lider: previo, cumplioAnterior: null });
  });

  it("superarlo lo cambia; si el anterior duró 8 h exactas, la cumplió", () => {
    expect(siguienteLider(previo, { clienteId: "bety", puntos: 101 }, mas(8))).toEqual({ lider: { lider: "bety", puntos: 101, desde: mas(8) }, cumplioAnterior: "ana" });
    expect(siguienteLider(previo, { clienteId: "bety", puntos: 101 }, mas(7, 59)).cumplioAnterior).toBeNull();
  });

  it("si el líder mejora su propio puntaje sigue contando desde que llegó", () => {
    expect(siguienteLider(previo, { clienteId: "ana", puntos: 150 }, mas(2))).toEqual({ lider: { ...previo, puntos: 150 }, cumplioAnterior: null });
  });

  it("lleva8h: solo el líder y con 8 h; sirve aunque nadie más juegue", () => {
    expect(lleva8h(previo, "ana", Date.parse(mas(8)))).toBe(true);
    expect(lleva8h(previo, "ana", Date.parse(mas(7, 59)))).toBe(false);
    expect(lleva8h(previo, "bety", Date.parse(mas(20)))).toBe(false);
    expect(lleva8h(null, "ana", Date.parse(mas(20)))).toBe(false);
  });
});

describe("completaLider: cuándo se cumplen tus 8 h de 1er lugar", () => {
  const ahora = Date.parse("2026-12-08T15:00:00.000Z");
  it("si vas primero en algún juego, cuándo cumples (el más cercano); si no, null", () => {
    const lideres = [
      { lider: "ana", puntos: 10, desde: "2026-12-08T10:00:00.000Z" },
      { lider: "bety", puntos: 10, desde: "2026-12-08T09:00:00.000Z" },
      { lider: "ana", puntos: 10, desde: "2026-12-08T12:00:00.000Z" },
      null,
    ];
    expect(completaLider(lideres, "ana", ahora)).toBe("2026-12-08T18:00:00.000Z");
    expect(completaLider(lideres, "carlos", ahora)).toBeNull();
  });
});

describe("detalleDe: lo que la app necesita para avisar a mitad de la partida", () => {
  const c = { ...contadoresVacios("2026-12-08", "2026-12-07"), juegosDia: ["boxJump"], juegosRecordSemana: ["pesaRun"], diasSemana: ["2026-12-07"] };
  it("el juego del día y su X; los juegos o días que ya cuentan", () => {
    expect(detalleDe("alcanzaX", c, extra)).toEqual({ juego: "kettlebellBird", umbral: 320 });
    expect(detalleDe("tresDelJuego", c, extra)).toEqual({ juego: "kettlebellBird" });
    expect(detalleDe("cincoJuegos", c, extra)).toEqual({ juegos: ["boxJump"] });
    expect(detalleDe("recordTres", c, extra)).toEqual({ juegos: ["pesaRun"] });
    expect(detalleDe("cuatroDias", c, extra)).toEqual({ juegos: ["2026-12-07"] });
    expect(detalleDe("ochoPartidas", c, extra)).toEqual({});
  });
});

describe("regaloDia: consigue que alguien te regale mínimo una moneda", () => {
  it("cuenta al recibir monedas regaladas, paga 1 moneda y se reinicia con el día", () => {
    const c = contarRegalo(contadoresVacios("2026-12-09", "2026-12-07"), { hoy: "2026-12-09", lunes: "2026-12-07" });
    expect(avanceDe("regaloDia", c, extra)).toEqual({ avance: 1, meta: 1 });
    expect(PREMIOS.regaloDia).toEqual({ monedas: 1, vidas: 0 });
    expect(textoDe("regaloDia", { juegoNombre: "", umbral: 1 })).toBe("Consigue que alguien te regale mínimo una moneda");
    expect(alDia(c, "2026-12-10", "2026-12-07").regalosDia).toBe(0);
  });

  it("entra al sorteo desde el 2026-12-09: no cambia las misiones de hoy", () => {
    const nuevas = ["regaloDia", "todosPoderes", "todosVehiculos", "tresDorados"];
    expect(misionesDelDia("2026-12-08")).toEqual(sortear(DIARIAS.filter((x) => !nuevas.includes(x)), 3, "dia:2026-12-08"));
    const desde = Array.from({ length: 60 }, (_, i) => misionesDelDia(`2027-01-${String((i % 28) + 1).padStart(2, "0")}`)).flat();
    expect(desde).toContain("regaloDia");
  });
});

describe("misiones de una sola partida (2026-12-10)", () => {
  const hoy = "2026-12-11", lunes = "2026-12-07";
  const jugar = (c: ReturnType<typeof contadoresVacios>, juego: string, p: { poderes?: number; vehiculos?: number; dorados?: number }) =>
    contarPartida(c, { juego, puntos: 100, record: false, hoy, lunes, hazanas: hazanasDePartida(juego, p) });

  it("cada juego cuenta solo la suya", () => {
    expect(hazanasDePartida("pesaRun", { poderes: 3 })).toEqual({ todosPoderes: 3 });
    expect(hazanasDePartida("turboShake", { vehiculos: 4 })).toEqual({ todosVehiculos: 4 });
    expect(hazanasDePartida("boxJump", { dorados: 2 })).toEqual({ tresDorados: 2 });
    expect(hazanasDePartida("boxJump", { poderes: 4 })).toEqual({});
    expect(hazanasDePartida("pesaRun", {})).toEqual({});
  });

  it("cuenta la mejor partida del día, no la suma", () => {
    let c = contadoresVacios(hoy, lunes);
    c = jugar(c, "boxJump", { dorados: 2 });
    c = jugar(c, "boxJump", { dorados: 2 });
    expect(avanceDe("tresDorados", c, extra)).toEqual({ avance: 2, meta: 3 });
    c = jugar(c, "boxJump", { dorados: 5 });
    expect(avanceDe("tresDorados", c, extra)).toEqual({ avance: 3, meta: 3 });
    c = jugar(c, "pesaRun", { poderes: 4 });
    expect(avanceDe("todosPoderes", c, extra)).toEqual({ avance: 4, meta: 4 });
    expect(avanceDe("todosVehiculos", c, extra)).toEqual({ avance: 0, meta: 4 });
    expect(alDia(c, "2026-12-12", lunes).hazanasDia).toEqual({});
  });

  it("textos, premio y juego para el aviso", () => {
    const t = { juegoNombre: "", umbral: 1 };
    expect(textoDe("todosPoderes", t)).toBe("Agarra los 4 poderes en una sola partida de Correle pa");
    expect(textoDe("todosVehiculos", t)).toBe("Súbete a los 4 vehículos en una sola partida de Turbo Shake");
    expect(textoDe("tresDorados", t)).toBe("Rebota en 3 resortes dorados en una sola partida de Jumper");
    expect(PREMIOS.tresDorados).toEqual({ monedas: 1, vidas: 0 });
    expect(detalleDe("todosVehiculos", contadoresVacios(hoy, lunes), extra)).toEqual({ juego: "turboShake" });
  });

  it("entran al sorteo desde el 2026-12-11", () => {
    const antes = Array.from({ length: 10 }, (_, i) => misionesDelDia(`2026-12-${String(i + 1).padStart(2, "0")}`)).flat();
    expect(antes.some((x) => ["todosPoderes", "todosVehiculos", "tresDorados"].includes(x))).toBe(false);
    const despues = Array.from({ length: 60 }, (_, i) => misionesDelDia(`2027-02-${String((i % 28) + 1).padStart(2, "0")}`)).flat();
    expect(despues).toEqual(expect.arrayContaining(["todosPoderes", "todosVehiculos", "tresDorados"]));
  });
});

describe("puedeReclamar", () => {
  const c = contadoresVacios("2026-12-08", "2026-12-07");
  it("no vigente, no cumplida, ya reclamada (doble toque) o se puede", () => {
    expect(puedeReclamar("ochoPartidas", c, ["unRobo"], true)).toBe("no_vigente");
    expect(puedeReclamar("ochoPartidas", c, ["ochoPartidas"], false)).toBe("no_cumplida");
    expect(puedeReclamar("ochoPartidas", { ...c, reclamadas: ["2026-12-08:ochoPartidas"] }, ["ochoPartidas"], true)).toBe("ya_reclamada");
    expect(puedeReclamar("ochoPartidas", c, ["ochoPartidas"], true)).toBeNull();
    // Una semanal se reclama una vez por semana.
    expect(puedeReclamar("dosRobos", { ...c, reclamadas: ["2026-12-07:dosRobos"] }, ["dosRobos"], true)).toBe("ya_reclamada");
  });
});

describe("renovaciones: cuándo se renuevan (medianoche de Mazatlán, UTC-7)", () => {
  it("la del día a las 07:00 UTC del día siguiente; la de la semana, el lunes que sigue", () => {
    expect(renovaciones("2026-12-08", "2026-12-07")).toEqual({ dia: "2026-12-09T07:00:00.000Z", semana: "2026-12-14T07:00:00.000Z" });
  });
});

describe("alDia: lo del día y la semana empieza de cero cuando cambian", () => {
  it("día nuevo: cero lo diario, se queda lo semanal", () => {
    const c = { ...contadoresVacios("2026-12-08", "2026-12-07"), partidasDia: 5, partidasSemana: 9, reclamadas: ["2026-12-08:ochoPartidas"] };
    const d = alDia(c, "2026-12-09", "2026-12-07");
    expect(d.partidasDia).toBe(0);
    expect(d.partidasSemana).toBe(9);
    expect(d.dia).toBe("2026-12-09");
  });

  it("semana nueva: cero también lo semanal", () => {
    const c = { ...contadoresVacios("2026-12-13", "2026-12-07"), partidasSemana: 9, lider8h: true };
    const d = alDia(c, "2026-12-14", "2026-12-14");
    expect(d.partidasSemana).toBe(0);
    expect(d.lider8h).toBe(false);
  });
});

describe("misiones de entrenamiento", () => {
  const tipos = new Map([["sentadilla", "peso"], ["dominadas", "corporal"], ["bici", "cardio"]]);
  const ses = (fecha: string, ejercicios: { ejercicioId: string; series: { reps: number; peso: number | null; caidas?: { reps: number; peso: number | null }[] }[] }[], creada = 0, iniciada = 0) => ({ fecha, creada, iniciada, ejercicios });
  const lunes = "2026-12-07", hoy = "2026-12-09";

  it("los minutos: de iniciar a terminar, solo de esta semana, con tope por entrenamiento", () => {
    const min = 60_000, sentadilla = [{ ejercicioId: "sentadilla", series: [{ reps: 10, peso: 40 }] }];
    const r = ejercicioDeLaSemana([
      ses("2026-12-01", sentadilla, 200 * min, 100 * min),
      ses("2026-12-07", sentadilla, 90 * min, 0),
      ses("2026-12-08", sentadilla, 1000 * min, 1000 * min - 95 * min),
      ses("2026-12-09", sentadilla, 0, 0),
    ], tipos, lunes, hoy);
    // El de la semana pasada y el que no sabe cuándo empezó no suman.
    expect(r.minutos).toBe(95);
    expect(ejercicioDeLaSemana([ses("2026-12-08", sentadilla, 10 * 60 * min, 1)], tipos, lunes, hoy).minutos).toBe(MAX_MINUTOS_SESION);
  });

  it("récord: supera su mejor 1RM de antes; la primera vez no cuenta", () => {
    const antes = ses("2026-12-01", [{ ejercicioId: "sentadilla", series: [{ reps: 10, peso: 60 }] }]);
    expect(ejercicioDeLaSemana([antes, ses("2026-12-08", [{ ejercicioId: "sentadilla", series: [{ reps: 10, peso: 60 }] }])], tipos, lunes, hoy).records).toBe(0);
    expect(ejercicioDeLaSemana([antes, ses("2026-12-08", [{ ejercicioId: "sentadilla", series: [{ reps: 11, peso: 60 }] }])], tipos, lunes, hoy).records).toBe(1);
    // Nuevo esta semana: el lunes es la primera vez, el miércoles lo supera.
    const r = ejercicioDeLaSemana([
      ses("2026-12-09", [{ ejercicioId: "dominadas", series: [{ reps: 9, peso: null }] }], 2),
      ses("2026-12-07", [{ ejercicioId: "dominadas", series: [{ reps: 8, peso: null }] }], 1),
    ], tipos, lunes, hoy);
    expect(r.records).toBe(1);
    expect(ejercicioDeLaSemana([ses("2026-12-08", [{ ejercicioId: "sentadilla", series: [{ reps: 5, peso: 200 }] }])], tipos, lunes, hoy).records).toBe(0);
  });

  it("su avance, texto y premio; tras una partida (sin datos del gym) no se mueven", () => {
    expect(avanceDe("horasSemana", contadoresVacios("2026-12-09", lunes), { ...extra, ejercicio: { minutos: 420, records: 0 } })).toEqual({ avance: META_MINUTOS_SEMANA, meta: 300 });
    expect(avanceDe("recordEjercicio", contadoresVacios("2026-12-09", lunes), { ...extra, ejercicio: { minutos: 0, records: 2 } })).toEqual({ avance: 1, meta: 1 });
    expect(avanceDe("horasSemana", contadoresVacios("2026-12-09", lunes), extra)).toEqual({ avance: 0, meta: 300 });
    expect(textoDe("horasSemana", { juegoNombre: "", umbral: 0 })).toBe("Acumula 5 horas de entrenamiento esta semana");
    expect(textoDe("recordEjercicio", { juegoNombre: "", umbral: 0 })).toBe("Haz un nuevo récord en cualquier ejercicio en tu entrenamiento");
    expect(PREMIOS.horasSemana).toEqual({ monedas: 2, vidas: 0 });
    expect(PREMIOS.recordEjercicio).toEqual({ monedas: 2, vidas: 0 });
  });
});

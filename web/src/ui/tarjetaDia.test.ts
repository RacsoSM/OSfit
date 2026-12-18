import { describe, expect, it } from "vitest";
import type { Asistencia, Cliente, Ejercicio } from "../datos";
import { botonEntrenar, diaDeHoy, tarjetaDia } from "./tarjetaDia";

/** 2026-09-15 es lunes; 2026-09-19 viernes; 2026-09-20 domingo. */
const LUNES = "2026-09-15";
const DOMINGO = "2026-09-20";

/** Semana distinta, para los tests de reinicio semanal: 2026-09-11 es viernes;
 *  2026-09-12, sábado. Las fechas las fija el brief; no reutilizar LUNES/DOMINGO de arriba
 *  porque son de otra semana y sus nombres mentirían. */
const VIERNES_RS = "2026-09-11";
const SABADO_RS = "2026-09-12";

function ejercicio(campos: Partial<Ejercicio> = {}): Ejercicio {
  return { nombre: "Press banca", series: 4, repeticiones: "10", pesoONota: "30 kg", ...campos };
}

/** Cliente con rutina de un solo día, anclado a `LUNES` para que ese día sea el índice 0. */
function cliente(ejercicios: Ejercicio[], campos: Partial<Cliente> = {}): Cliente {
  return {
    nombre: "Ana",
    activo: true,
    rutinaAsignada: {
      id: "r1",
      nombre: "Fuerza 3 días",
      dias: [{ nombreDia: "Pecho y espalda", ejercicios }],
    },
    ultimoDia: 0,
    ultimoDiaFecha: LUNES,
    ultimoDiaEsAncla: true,
    ...campos,
  };
}

describe("tarjetaDia", () => {
  it("el fin de semana se entrena como cualquier día: lista sus ejercicios", () => {
    const html = tarjetaDia(cliente([ejercicio({ nombre: "Press banca" })]), DOMINGO);
    expect(html).toContain("Hoy te toca");
    expect(html).toContain("Press banca");
    expect(html).not.toContain("Hoy toca descansar");
  });

  it("sin rutina asignada sigue mostrando la tarjeta de siembra", () => {
    const html = tarjetaDia(cliente([], { rutinaAsignada: null }), LUNES);
    expect(html).toContain("Todavía no tienes rutina");
    expect(html).toContain("🌱");
  });

  it("día sin ejercicios explica que el entrenador no los cargó", () => {
    const html = tarjetaDia(cliente([]), LUNES);
    expect(html).toContain("Pecho y espalda");
    expect(html).toContain("Tu entrenador todavía no cargó los ejercicios de este día.");
  });

  it("día con ejercicios los lista con series, repeticiones y nota", () => {
    const html = tarjetaDia(
      cliente([
        ejercicio({ nombre: "Press banca", series: 4, repeticiones: "10", pesoONota: "30 kg" }),
        ejercicio({ nombre: "Remo", series: 3, repeticiones: "12", pesoONota: "" }),
      ]),
      LUNES
    );
    expect(html).toContain("Press banca");
    expect(html).toContain("4");
    expect(html).toContain("10");
    expect(html).toContain("30 kg");
    expect(html).toContain("Remo");
    expect(html).not.toContain("todavía no cargó");
  });

  it("el texto del ejercicio se escapa", () => {
    const html = tarjetaDia(
      cliente([
        ejercicio({
          nombre: `<script>alert("x")</script>`,
          repeticiones: `<b>10</b>`,
          pesoONota: `bajarle, se "lastimó" <img>`,
        }),
      ]),
      LUNES
    );
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img>");
    expect(html).not.toContain("<b>10</b>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&quot;lastimó&quot;");
  });

  it("con variaciones lista la que le toca, no siempre la primera", () => {
    const base = cliente([]);
    const conVariaciones: Cliente = {
      ...base,
      rutinaAsignada: {
        id: "r1",
        nombre: "Fuerza",
        dias: [
          {
            nombreDia: "Pecho y espalda",
            ejercicios: [],
            variaciones: [
              { ejercicios: [ejercicio({ nombre: "Empieza por pecho" })] },
              { ejercicios: [ejercicio({ nombre: "Empieza por espalda" })] },
            ],
          },
        ],
      },
    };
    // La última vez hizo la A, así que hoy le toca la B.
    const asistencias: Asistencia[] = [
      { fecha: "2026-09-08", asistio: true, justificada: false, diaRutinaRealizado: 0, variacionRealizada: 0 },
    ];
    const html = tarjetaDia(conVariaciones, LUNES, "", asistencias);
    expect(html).toContain("Empieza por espalda");
    expect(html).not.toContain("Empieza por pecho");
  });

  it("sin asistencias en un día con variaciones muestra la primera", () => {
    const base = cliente([]);
    const conVariaciones: Cliente = {
      ...base,
      rutinaAsignada: {
        id: "r1",
        nombre: "Fuerza",
        dias: [
          {
            nombreDia: "Pecho y espalda",
            ejercicios: [],
            variaciones: [
              { ejercicios: [ejercicio({ nombre: "Empieza por pecho" })] },
              { ejercicios: [ejercicio({ nombre: "Empieza por espalda" })] },
            ],
          },
        ],
      },
    };
    const html = tarjetaDia(conVariaciones, LUNES, "", []);
    expect(html).toContain("Empieza por pecho");
    expect(html).not.toContain("Empieza por espalda");
  });

  it("una clienta en plantilla ve su peso propio, no el del grupo", () => {
    const base = cliente([ejercicio({ nombre: "Press banca", pesoONota: "30 kg" })]);
    const enPlantilla: Cliente = {
      ...base,
      plantillaOrigenId: "r1",
      pesoPorEjercicio: { "press banca": "40 kg" },
    };
    const html = tarjetaDia(enPlantilla, LUNES);
    expect(html).toContain("40 kg");
    expect(html).not.toContain("30 kg");
  });

  it("con rutina propia el mapa no se aplica", () => {
    // Su copia ya trae los pesos plegados; aplicarlos otra vez pisaría lo que el entrenador
    // acabe de escribirle en su editor.
    const base = cliente([ejercicio({ nombre: "Press banca", pesoONota: "30 kg" })]);
    const propia: Cliente = {
      ...base,
      plantillaOrigenId: "",
      pesoPorEjercicio: { "press banca": "40 kg" },
    };
    const html = tarjetaDia(propia, LUNES);
    expect(html).toContain("30 kg");
    expect(html).not.toContain("40 kg");
  });

  it("con reinicio semanal, el sábado le toca el día que le faltó de la semana", () => {
    const clienteConReinicio = cliente([], {
      nombre: "Elena",
      rutinaAsignada: {
        id: "r",
        nombre: "Mujeres básicos",
        reinicioSemanal: true,
        dias: [
          { nombreDia: "Pierna (cuádriceps)", ejercicios: [] },
          { nombreDia: "Espalda", ejercicios: [] },
          { nombreDia: "Pecho", ejercicios: [] },
          { nombreDia: "Hombro y brazo", ejercicios: [] },
          { nombreDia: "Pierna completa", ejercicios: [] },
        ],
      },
      // Hizo el día 4 el viernes: le faltó uno, así que no llegó al 5.
      ultimoDia: 3,
      ultimoDiaFecha: VIERNES_RS,
      ultimoDiaEsAncla: false,
    });

    const html = tarjetaDia(clienteConReinicio, SABADO_RS);

    // Hizo el día 4 el viernes: el sábado puede hacer el 5, que le faltaba.
    expect(html).toContain("Hoy te toca");
    expect(html).toContain("Pierna completa");
  });

  it("sin reinicio semanal, el sábado sigue el ciclo", () => {
    const clienteSinReinicio = cliente([], {
      nombre: "Jaime",
      rutinaAsignada: {
        id: "r",
        nombre: "Tres días",
        dias: [
          { nombreDia: "Pecho y espalda", ejercicios: [] },
          { nombreDia: "Hombro y brazo", ejercicios: [] },
          { nombreDia: "Pierna completa", ejercicios: [] },
        ],
      },
      ultimoDia: 2,
      ultimoDiaFecha: VIERNES_RS,
      ultimoDiaEsAncla: false,
    });

    const html = tarjetaDia(clienteSinReinicio, SABADO_RS);

    // Terminó el día 3 (el último) el viernes: el sábado vuelve al 1.
    expect(html).toContain("Hoy te toca");
    expect(html).toContain("Pecho y espalda");
  });
});

describe("ejercicios plegados", () => {
  const varios = (n: number) => Array.from({ length: n }, (_, i) => ejercicio({ nombre: `Ejercicio ${i + 1}` }));

  it("con más de 5 se ven los primeros 4 y \"Ver N ejercicios más\"", () => {
    const html = tarjetaDia(cliente(varios(7)), LUNES);
    expect(html.match(/class="dh-ejercicio"/g)).toHaveLength(4);
    expect(html).toContain("Ejercicio 4");
    expect(html).not.toContain("Ejercicio 5");
    expect(html).toMatch(/Ver 3 ejercicios más/);
    expect(html).toContain('aria-expanded="false"');
  });

  it("desplegado se ven todos y dice \"Ver menos\"", () => {
    const html = tarjetaDia(cliente(varios(7)), LUNES, "", [], "", null, {}, true);
    expect(html.match(/class="dh-ejercicio"/g)).toHaveLength(7);
    expect(html).toContain("Ver menos");
    expect(html).toContain('aria-expanded="true"');
  });

  it("con 5 o menos se ven todos, sin botón", () => {
    const html = tarjetaDia(cliente(varios(5)), LUNES);
    expect(html.match(/class="dh-ejercicio"/g)).toHaveLength(5);
    expect(html).not.toContain("dh-mas");
  });

  it("con 6 dice cuántos faltan", () => {
    expect(tarjetaDia(cliente(varios(6)), LUNES)).toMatch(/Ver 2 ejercicios más/);
  });
});

describe("diaDeHoy", () => {
  it("da el día que toca con sus ejercicios", () => {
    const r = diaDeHoy(cliente([ejercicio({ nombre: "Sentadilla" })]), LUNES);
    expect(r?.nombreDia).toBe("Pecho y espalda");
    expect(r?.ejercicios.map((e) => e.nombre)).toEqual(["Sentadilla"]);
  });

  it("el fin de semana hay día; sin rutina no", () => {
    expect(diaDeHoy(cliente([ejercicio()]), DOMINGO)?.nombreDia).toBe("Pecho y espalda");
    expect(diaDeHoy(cliente([], { rutinaAsignada: null }), LUNES)).toBeNull();
  });
});

describe("botonEntrenar", () => {
  const dia = { ejercicios: [{ nombre: "Sentadilla", series: 4, repeticiones: "10", pesoONota: "" }] };
  it("sale con ejercicios y continúa si ya hay uno abierto", () => {
    expect(botonEntrenar(dia, null)).toContain("Empezar entrenamiento guiado");
    expect(botonEntrenar(dia, "nuevo")).toContain("Continuar entrenamiento");
  });
  it("no sale sin día o sin ejercicios", () => {
    expect(botonEntrenar(null, null)).toBe("");
    expect(botonEntrenar({ ejercicios: [] }, null)).toBe("");
  });
  it("sin entrenar a distancia sale siempre como Iniciar entrenamiento", () => {
    expect(botonEntrenar(dia, null, false)).toContain("Iniciar entrenamiento");
    expect(botonEntrenar(null, null, false)).toContain("Iniciar entrenamiento");
    expect(botonEntrenar(dia, "nuevo", false)).toContain("Continuar entrenamiento");
  });
});

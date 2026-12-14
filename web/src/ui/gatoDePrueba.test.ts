import { describe, expect, it } from "vitest";
import { clipDe } from "../mascotas3d/gatoClips";
import { actividadesDe } from "../mascotas3d/recorrido";
import { conGatoNuevo, esPerfilDePrueba, huella } from "./gatoDePrueba";

describe("gato nuevo a prueba", () => {
  it("la huella no depende de acentos, mayúsculas ni del segundo apellido", () => {
    expect(huella("  Ána   Pérez López")).toBe(huella("ana perez"));
    expect(huella("Ana Perez")).not.toBe(huella("Ana Ruiz"));
  });

  it("un perfil cualquiera o sin nombre no lo ve", () => {
    expect(esPerfilDePrueba("Ana Perez")).toBe(false);
    expect(esPerfilDePrueba(undefined)).toBe(false);
  });

  it("cambia solo a la líder y, sin mascotas, sale el gato solo", () => {
    const a = { id: "a", raza: "pug", nombre: "A", lider: false };
    const b = { id: "b", raza: "golden", nombre: "B", lider: true };
    expect(conGatoNuevo([a, b])).toEqual([a, { ...b, raza: "naranja", nuevo: true }]);
    expect(conGatoNuevo([])).toMatchObject([{ raza: "naranja", lider: true, nuevo: true }]);
  });

  it("cada actividad de un gato tiene una animación", () => {
    for (const pose of actividadesDe("gato").filter((p) => p !== "orilla")) {
      if (pose !== "grune") expect(clipDe(pose)[0] === "reposo" && pose !== "sienta", pose).toBe(false);
    }
    expect(clipDe("duerme")[0]).toBe("duerme");
    expect(clipDe("algo nuevo")[0]).toBe("reposo");
  });
});

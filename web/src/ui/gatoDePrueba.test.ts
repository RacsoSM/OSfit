import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { clipSentado } from "../mascotas3d/gatoClips";
import { MODELOS } from "../mascotas3d/gatoModelos";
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
    const b = { id: "b", raza: "inventada", nombre: "B", lider: true };
    expect(conGatoNuevo([a, b])).toEqual([a, { ...b, raza: "naranja", nuevo: true }]);
    expect(conGatoNuevo([])).toMatchObject([{ raza: "naranja", lider: true, nuevo: true }]);
  });

  it("la líder conserva su raza si ya tiene modelo", () => {
    expect(conGatoNuevo([{ id: "b", raza: "golden", nombre: "B", lider: true }])).toMatchObject([{ raza: "golden", nuevo: true }]);
  });

  it("quieto va sentado y para moverse se pone de pie", () => {
    for (const pose of ["reposo", "sienta", "festeja", "caricia", "duerme"]) expect(clipSentado(pose), pose).not.toBeNull();
    for (const pose of ["camina", "corre", "olfatea", "persigue", "juega", "caza", "rasca", "estira", "sacude", "panza", "rueda", "grune"]) expect(clipSentado(pose), pose).toBeNull();
  });

  it("cada raza con modelo tiene sus dos archivos", () => {
    for (const m of Object.values(MODELOS)) for (const archivo of [m.sentado, m.pie]) {
      expect(existsSync(new URL(`../../public${archivo}`, import.meta.url)), archivo).toBe(true);
    }
  });
});

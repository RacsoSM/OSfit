import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { MASCOTAS_ARCADE } from "../mascotasArcade";
import { clipSentado } from "./gatoClips";
import { MODELOS } from "./gatoModelos";

const hay = (ruta: string): boolean => existsSync(new URL(`../../public${ruta}`, import.meta.url));

describe("modelos de las mascotas", () => {
  it("cada mascota de la tienda tiene su modelo, su miniatura y su silueta", () => {
    for (const { id } of MASCOTAS_ARCADE) {
      expect(MODELOS[id], id).toBeDefined();
      for (const archivo of [`/mascotas/${id}.webp`, `/mascotas/silueta/${id}.webp`]) expect(hay(archivo), archivo).toBe(true);
    }
  });

  it("quieto va sentado y para moverse se pone de pie", () => {
    for (const pose of ["reposo", "sienta", "festeja", "caricia", "duerme"]) expect(clipSentado(pose), pose).not.toBeNull();
    for (const pose of ["camina", "corre", "olfatea", "persigue", "juega", "caza", "rasca", "estira", "sacude", "panza", "rueda", "grune"]) expect(clipSentado(pose), pose).toBeNull();
  });

  it("cada raza con modelo tiene sus dos archivos", () => {
    for (const m of Object.values(MODELOS)) for (const archivo of [m.sentado, m.pie]) {
      expect(hay(archivo), archivo).toBe(true);
    }
  });
});

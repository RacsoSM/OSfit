import { describe, expect, it } from "vitest";
import { rachaDePoderes, type AsistenciaParaPoderes } from "./rachaPoderes";

const vino = (fecha: string): AsistenciaParaPoderes => ({ fecha, asistio: true, justificada: false });
const falto = (fecha: string): AsistenciaParaPoderes => ({ fecha, asistio: false, justificada: false });
const entrenador = (fecha: string): AsistenciaParaPoderes => ({ fecha, asistio: false, justificada: true });

// 2026-12-07 es lunes.
describe("rachaDePoderes", () => {
  it("cuenta las asistencias seguidas entre semana", () => {
    expect(rachaDePoderes([vino("2026-12-07"), vino("2026-12-08"), vino("2026-12-09")], "2026-12-09")).toBe(3);
  });
  it("hoy sin registro es día de gracia", () => {
    expect(rachaDePoderes([vino("2026-12-07"), vino("2026-12-08")], "2026-12-09")).toBe(2);
  });
  it("un día hábil sin registro (que no es hoy) rompe", () => {
    expect(rachaDePoderes([vino("2026-12-07"), vino("2026-12-09")], "2026-12-09")).toBe(1);
  });
  it("una falta rompe", () => {
    expect(rachaDePoderes([vino("2026-12-07"), falto("2026-12-08"), vino("2026-12-09")], "2026-12-09")).toBe(1);
  });
  it("la falta que justificó el entrenador ni suma ni rompe", () => {
    expect(rachaDePoderes([vino("2026-12-07"), entrenador("2026-12-08"), vino("2026-12-09")], "2026-12-09")).toBe(2);
  });
  it("el comodín del mes ni suma ni rompe", () => {
    expect(rachaDePoderes([vino("2026-12-07"), { ...entrenador("2026-12-08"), justificadaPorCliente: true }, vino("2026-12-09")], "2026-12-09")).toBe(2);
  });
  it("el comodín de la tienda ni suma ni rompe", () => {
    expect(rachaDePoderes([vino("2026-12-07"), { ...entrenador("2026-12-08"), comodinTienda: true }, vino("2026-12-09")], "2026-12-09")).toBe(2);
  });
  it("el premio de la ruleta ni suma ni rompe", () => {
    expect(rachaDePoderes([vino("2026-12-07"), { ...falto("2026-12-08"), ganadaEnRuleta: true }, vino("2026-12-09")], "2026-12-09")).toBe(2);
  });
  it("el fin de semana sin registro no rompe y si vino suma", () => {
    // Viernes 4, sábado 5 vino, domingo 6 nada, lunes 7.
    expect(rachaDePoderes([vino("2026-12-04"), vino("2026-12-05"), vino("2026-12-07")], "2026-12-07")).toBe(3);
  });
  it("una falta registrada en fin de semana sí rompe", () => {
    expect(rachaDePoderes([vino("2026-12-04"), falto("2026-12-05"), vino("2026-12-07")], "2026-12-07")).toBe(1);
  });
  it("si hay asistencia y falta el mismo día, cuenta la asistencia", () => {
    expect(rachaDePoderes([vino("2026-12-07"), falto("2026-12-08"), vino("2026-12-08")], "2026-12-08")).toBe(2);
  });
  it("sin registros es 0", () => {
    expect(rachaDePoderes([], "2026-12-09")).toBe(0);
  });
});

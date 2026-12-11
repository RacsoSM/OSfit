/**
 * El banco de jefes de Hit It (entrenador, 2026-12-10). Cada 10 niveles hay un banco de 8 jefes
 * que se comparte entre los dos jefes de esas decenas (niveles 5 y 10, 15 y 20, ...): cada vez que
 * se llega a un nivel de jefe sale uno al azar del banco. Cada jefe suelta su propio cuchillo la
 * primera vez que se le vence. Cada 10 niveles hay un banco (niveles 5 y 10, 15 y 20, ...); del 51 al 100 los bancos son de 4 jefes.
 *
 * GEMELO: los ids, nombres y bancos están en `functions/src/jefesHitIt.ts`.
 */

export type Patron = "constante" | "ola" | "sentido" | "frenazo" | "tictac";
/** Cómo se reparten los cuchillos y obstáculos clavados: parejo, en un grupo, en dos grupos opuestos o en tres. */
export type Distribucion = "parejo" | "grupo" | "opuestos" | "trio";

export interface Jefe {
  /** Es también la clave del dibujo del blanco (`ui/hitItEscena.ts`). */
  id: string;
  nombre: string;
  patron: Patron;
  /** Multiplica la velocidad de giro del nivel. */
  vel: number;
  /** Cuántos obstáculos clavados trae. */
  obst: number;
  distribucion: Distribucion;
}

const j = (id: string, nombre: string, patron: Patron, vel: number, obst: number, distribucion: Distribucion): Jefe => ({ id, nombre, patron, vel, obst, distribucion });

/** Diez bancos: los cinco primeros de 8 jefes (niveles 5 al 50) y los cinco últimos de 4 (niveles 55 al 100). */
export const BANCOS_JEFES: readonly (readonly Jefe[])[] = [
  [
    j("manzana", "Manzana", "constante", 1.0, 0, "parejo"),
    j("diana", "Diana", "ola", 1.0, 1, "parejo"),
    j("sandia", "Sandía", "constante", 1.0, 2, "grupo"),
    j("zombie", "Zombie", "sentido", 0.95, 1, "opuestos"),
    j("pizza", "Pizza", "constante", 1.1, 1, "parejo"),
    j("galleta", "Galleta", "frenazo", 0.95, 1, "grupo"),
    j("kiwi", "Kiwi", "ola", 1.0, 0, "opuestos"),
    j("huevo", "Huevo frito", "tictac", 0.9, 1, "parejo"),
  ],
  [
    j("reloj", "Reloj", "tictac", 1.0, 2, "parejo"),
    j("calabaza", "Calabaza", "ola", 1.05, 2, "grupo"),
    j("planeta", "Planeta", "sentido", 1.05, 2, "opuestos"),
    j("ojo", "Ojo gigante", "sentido", 1.1, 2, "trio"),
    j("naranja", "Naranja", "ola", 1.0, 3, "grupo"),
    j("dona", "Dona", "frenazo", 1.0, 2, "opuestos"),
    j("balon", "Balón", "sentido", 1.0, 3, "parejo"),
    j("queso", "Queso", "ola", 1.05, 3, "trio"),
  ],
  [
    j("tomate", "Tomate", "tictac", 1.05, 3, "parejo"),
    j("limon", "Limón", "frenazo", 1.1, 3, "grupo"),
    j("pomelo", "Pomelo", "sentido", 1.1, 3, "opuestos"),
    j("futbol", "Fútbol", "ola", 1.1, 3, "trio"),
    j("vinilo", "Vinilo", "ola", 1.0, 3, "parejo"),
    j("sol", "Sol", "sentido", 1.05, 3, "grupo"),
    j("tenis", "Tenis", "frenazo", 1.1, 3, "trio"),
    j("moneda", "Moneda", "tictac", 1.0, 3, "opuestos"),
  ],
  [
    j("sushi", "Sushi", "ola", 1.05, 3, "grupo"),
    j("pastel", "Pastel", "frenazo", 1.05, 3, "trio"),
    j("escudo", "Escudo", "sentido", 1.1, 3, "opuestos"),
    j("luna", "Luna", "ola", 1.1, 3, "parejo"),
    j("bola8", "Bola 8", "tictac", 1.05, 3, "grupo"),
    j("tierra", "Tierra", "sentido", 1.1, 3, "trio"),
    j("ruleta", "Ruleta", "frenazo", 1.1, 3, "opuestos"),
    j("radar", "Radar", "constante", 1.15, 3, "parejo"),
  ],
  [
    j("golf", "Pelota de golf", "constante", 1.1, 3, "trio"),
    j("espejos", "Bola disco", "sentido", 1.1, 3, "grupo"),
    j("boton", "Botón", "ola", 1.1, 3, "opuestos"),
    j("engranaje", "Engranaje", "tictac", 1.05, 3, "parejo"),
    j("neumatico", "Neumático", "frenazo", 1.1, 3, "trio"),
    j("playa", "Balón de playa", "sentido", 1.15, 3, "grupo"),
    j("piruleta", "Piruleta", "ola", 1.15, 3, "opuestos"),
    j("mandala", "Mandala", "sentido", 1.15, 3, "parejo"),
  ],
  [
    j("hamburguesa", "Hamburguesa", "constante", 1.0, 3, "opuestos"),
    j("brujula", "Brújula", "sentido", 1.0, 3, "parejo"),
    j("galaxia", "Galaxia", "ola", 1.0, 3, "trio"),
    j("panda", "Panda", "frenazo", 1.0, 3, "grupo"),
  ],
  [
    j("carita", "Carita feliz", "tictac", 1.0, 3, "trio"),
    j("burbuja", "Burbuja", "ola", 1.0, 3, "opuestos"),
    j("aguacate", "Aguacate", "sentido", 1.0, 3, "grupo"),
    j("copo", "Copo de nieve", "frenazo", 1.0, 3, "parejo"),
  ],
  [
    j("diamante", "Diamante", "sentido", 1.0, 3, "opuestos"),
    j("calavera", "Calavera", "tictac", 1.0, 3, "grupo"),
    j("mariquita", "Mariquita", "ola", 1.0, 3, "trio"),
    j("trebol", "Trébol", "constante", 1.05, 3, "parejo"),
  ],
  [
    j("rayo", "Rayo", "frenazo", 1.0, 3, "trio"),
    j("bomba", "Bomba", "tictac", 1.0, 3, "parejo"),
    j("ovni", "OVNI", "sentido", 1.0, 3, "opuestos"),
    j("medalla", "Medalla", "ola", 1.0, 3, "grupo"),
  ],
  [
    j("corona", "Corona", "sentido", 1.0, 3, "trio"),
    j("dragon", "Huevo de dragón", "frenazo", 1.0, 3, "opuestos"),
    j("reactor", "Reactor", "tictac", 1.0, 3, "grupo"),
    j("tornado", "Tornado", "ola", 1.0, 3, "parejo"),
  ],
];

export const JEFES: readonly Jefe[] = BANCOS_JEFES.flat();

/** Qué banco toca a un nivel de jefe (0 a 9). */
export const bancoDeNivel = (n: number): number => Math.min(BANCOS_JEFES.length - 1, Math.floor((Math.max(1, n) - 1) / 10));

export const jefeDe = (id: unknown): Jefe | undefined => (typeof id === "string" ? JEFES.find((x) => x.id === id) : undefined);

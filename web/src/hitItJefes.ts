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
  /** Jefe "de llenado": giro parejo y rápido, muchos cuchillos por lanzar y varios clavados; hay que buscar el hueco. Los demás (cerca de un tercio) tienen patrones raros. */
  llena: boolean;
}

const j = (id: string, nombre: string, patron: Patron, vel: number, obst: number, distribucion: Distribucion, llena: boolean): Jefe => ({ id, nombre, patron, vel, obst, distribucion, llena });

/** Diez bancos: los cinco primeros de 8 jefes (niveles 5 al 50) y los cinco últimos de 4 (niveles 55 al 100). */
export const BANCOS_JEFES: readonly (readonly Jefe[])[] = [
  [
    j("manzana", "Manzana", "constante", 1.1, 3, "parejo", true),
    j("diana", "Diana", "ola", 1.0, 1, "parejo", false),
    j("sandia", "Sandía", "constante", 1.1, 3, "grupo", true),
    j("zombie", "Zombie", "sentido", 0.95, 1, "opuestos", false),
    j("pizza", "Pizza", "constante", 1.2, 3, "parejo", true),
    j("galleta", "Galleta", "constante", 1.05, 3, "grupo", true),
    j("kiwi", "Kiwi", "constante", 1.1, 3, "opuestos", true),
    j("huevo", "Huevo frito", "tictac", 0.9, 1, "parejo", false),
  ],
  [
    j("reloj", "Reloj", "tictac", 1.0, 2, "parejo", false),
    j("calabaza", "Calabaza", "constante", 1.15, 3, "grupo", true),
    j("planeta", "Planeta", "sentido", 1.05, 2, "opuestos", false),
    j("ojo", "Ojo gigante", "constante", 1.2, 3, "trio", true),
    j("naranja", "Naranja", "constante", 1.1, 3, "grupo", true),
    j("dona", "Dona", "frenazo", 1.0, 2, "opuestos", false),
    j("balon", "Balón", "constante", 1.1, 3, "parejo", true),
    j("queso", "Queso", "constante", 1.15, 3, "trio", true),
  ],
  [
    j("tomate", "Tomate", "tictac", 1.05, 3, "parejo", false),
    j("limon", "Limón", "constante", 1.2, 3, "grupo", true),
    j("pomelo", "Pomelo", "sentido", 1.1, 3, "opuestos", false),
    j("futbol", "Fútbol", "constante", 1.2, 3, "trio", true),
    j("vinilo", "Vinilo", "constante", 1.1, 3, "parejo", true),
    j("sol", "Sol", "constante", 1.15, 3, "grupo", true),
    j("tenis", "Tenis", "frenazo", 1.1, 3, "trio", false),
    j("moneda", "Moneda", "constante", 1.1, 3, "opuestos", true),
  ],
  [
    j("sushi", "Sushi", "ola", 1.05, 3, "grupo", false),
    j("pastel", "Pastel", "constante", 1.15, 3, "trio", true),
    j("escudo", "Escudo", "sentido", 1.1, 3, "opuestos", false),
    j("luna", "Luna", "constante", 1.1, 3, "grupo", true),
    j("bola8", "Bola 8", "constante", 1.15, 3, "grupo", true),
    j("tierra", "Tierra", "constante", 1.2, 3, "trio", true),
    j("ruleta", "Ruleta", "frenazo", 1.1, 3, "opuestos", false),
    j("radar", "Radar", "constante", 1.25, 3, "parejo", true),
  ],
  [
    j("golf", "Pelota de golf", "constante", 1.2, 3, "trio", true),
    j("espejos", "Bola disco", "sentido", 1.1, 3, "grupo", false),
    j("boton", "Botón", "constante", 1.2, 3, "opuestos", true),
    j("engranaje", "Engranaje", "constante", 1.15, 3, "parejo", true),
    j("neumatico", "Neumático", "frenazo", 1.1, 3, "trio", false),
    j("playa", "Balón de playa", "constante", 1.25, 3, "grupo", true),
    j("piruleta", "Piruleta", "ola", 1.15, 3, "opuestos", false),
    j("mandala", "Mandala", "constante", 1.25, 3, "parejo", true),
  ],
  [
    j("hamburguesa", "Hamburguesa", "constante", 1.1, 3, "opuestos", true),
    j("brujula", "Brújula", "constante", 1.1, 3, "parejo", true),
    j("galaxia", "Galaxia", "ola", 1.0, 3, "trio", false),
    j("panda", "Panda", "constante", 1.1, 3, "grupo", true),
  ],
  [
    j("carita", "Carita feliz", "constante", 1.1, 3, "trio", true),
    j("burbuja", "Burbuja", "ola", 1.0, 3, "opuestos", false),
    j("aguacate", "Aguacate", "constante", 1.1, 3, "grupo", true),
    j("copo", "Copo de nieve", "constante", 1.1, 3, "parejo", true),
  ],
  [
    j("diamante", "Diamante", "sentido", 1.0, 3, "opuestos", false),
    j("calavera", "Calavera", "constante", 1.1, 3, "grupo", true),
    j("mariquita", "Mariquita", "constante", 1.1, 3, "trio", true),
    j("trebol", "Trébol", "constante", 1.15, 3, "parejo", true),
  ],
  [
    j("rayo", "Rayo", "constante", 1.1, 3, "trio", true),
    j("bomba", "Bomba", "tictac", 1.0, 3, "parejo", false),
    j("ovni", "OVNI", "constante", 1.1, 3, "opuestos", true),
    j("medalla", "Medalla", "constante", 1.1, 3, "grupo", true),
  ],
  [
    j("corona", "Corona", "constante", 1.1, 3, "trio", true),
    j("dragon", "Huevo de dragón", "constante", 1.1, 3, "opuestos", true),
    j("reactor", "Reactor", "constante", 1.1, 3, "grupo", true),
    j("tornado", "Tornado", "ola", 1.0, 3, "parejo", false),
  ],
];

export const JEFES: readonly Jefe[] = BANCOS_JEFES.flat();

/** Qué banco toca a un nivel de jefe (0 a 9). */
export const bancoDeNivel = (n: number): number => Math.min(BANCOS_JEFES.length - 1, Math.floor((Math.max(1, n) - 1) / 10));

export const jefeDe = (id: unknown): Jefe | undefined => (typeof id === "string" ? JEFES.find((x) => x.id === id) : undefined);

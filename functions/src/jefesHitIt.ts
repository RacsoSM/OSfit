/**
 * El banco de jefes de Hit It (ids, nombres y a qué banco pertenece cada uno): cada 10 niveles hay
 * un banco (8 jefes los primeros cinco, 4 los últimos cinco) y cada jefe suelta su propio cuchillo la primera vez que se le vence.
 * GEMELO: `BANCOS_JEFES` en `web/src/hitItJefes.ts` (aquí solo lo que el servidor necesita).
 */
export const BANCOS_JEFES: readonly (readonly { id: string; nombre: string }[])[] = [
  [
    { id: "manzana", nombre: "Manzana" },
    { id: "diana", nombre: "Diana" },
    { id: "sandia", nombre: "Sandía" },
    { id: "zombie", nombre: "Zombie" },
    { id: "pizza", nombre: "Pizza" },
    { id: "galleta", nombre: "Galleta" },
    { id: "kiwi", nombre: "Kiwi" },
    { id: "huevo", nombre: "Huevo frito" },
  ],
  [
    { id: "reloj", nombre: "Reloj" },
    { id: "calabaza", nombre: "Calabaza" },
    { id: "planeta", nombre: "Planeta" },
    { id: "ojo", nombre: "Ojo gigante" },
    { id: "naranja", nombre: "Naranja" },
    { id: "dona", nombre: "Dona" },
    { id: "balon", nombre: "Balón" },
    { id: "queso", nombre: "Queso" },
  ],
  [
    { id: "tomate", nombre: "Tomate" },
    { id: "limon", nombre: "Limón" },
    { id: "pomelo", nombre: "Pomelo" },
    { id: "futbol", nombre: "Fútbol" },
    { id: "vinilo", nombre: "Vinilo" },
    { id: "sol", nombre: "Sol" },
    { id: "tenis", nombre: "Tenis" },
    { id: "moneda", nombre: "Moneda" },
  ],
  [
    { id: "sushi", nombre: "Sushi" },
    { id: "pastel", nombre: "Pastel" },
    { id: "escudo", nombre: "Escudo" },
    { id: "luna", nombre: "Luna" },
    { id: "bola8", nombre: "Bola 8" },
    { id: "tierra", nombre: "Tierra" },
    { id: "ruleta", nombre: "Ruleta" },
    { id: "radar", nombre: "Radar" },
  ],
  [
    { id: "golf", nombre: "Pelota de golf" },
    { id: "espejos", nombre: "Bola disco" },
    { id: "boton", nombre: "Botón" },
    { id: "engranaje", nombre: "Engranaje" },
    { id: "neumatico", nombre: "Neumático" },
    { id: "playa", nombre: "Balón de playa" },
    { id: "piruleta", nombre: "Piruleta" },
    { id: "mandala", nombre: "Mandala" },
  ],
  [
    { id: "hamburguesa", nombre: "Hamburguesa" },
    { id: "brujula", nombre: "Brújula" },
    { id: "galaxia", nombre: "Galaxia" },
    { id: "panda", nombre: "Panda" },
  ],
  [
    { id: "carita", nombre: "Carita feliz" },
    { id: "burbuja", nombre: "Burbuja" },
    { id: "aguacate", nombre: "Aguacate" },
    { id: "copo", nombre: "Copo de nieve" },
  ],
  [
    { id: "diamante", nombre: "Diamante" },
    { id: "calavera", nombre: "Calavera" },
    { id: "mariquita", nombre: "Mariquita" },
    { id: "trebol", nombre: "Trébol" },
  ],
  [
    { id: "rayo", nombre: "Rayo" },
    { id: "bomba", nombre: "Bomba" },
    { id: "ovni", nombre: "OVNI" },
    { id: "medalla", nombre: "Medalla" },
  ],
  [
    { id: "corona", nombre: "Corona" },
    { id: "dragon", nombre: "Huevo de dragón" },
    { id: "reactor", nombre: "Reactor" },
    { id: "tornado", nombre: "Tornado" },
  ],
];

export const JEFES = BANCOS_JEFES.flat();

/** Qué banco toca a un nivel de jefe (0 a 9). */
export const bancoDeNivel = (n: number): number => Math.min(BANCOS_JEFES.length - 1, Math.floor((Math.max(1, n) - 1) / 10));

export const jefeDe = (id: unknown): { id: string; nombre: string } | undefined => (typeof id === "string" ? JEFES.find((x) => x.id === id) : undefined);

/** El id del cuchillo que suelta cada jefe: los 5 primeros diseños a mano tienen su propio id. */
export const CUCHILLO_ESPECIAL: Readonly<Record<string, string>> = {
  diana: "ch-dorado", calabaza: "ch-lava", kiwi: "ch-jade", zombie: "ch-pirata", planeta: "ch-cristal",
};
export const cuchilloDelJefe = (id: string): string => CUCHILLO_ESPECIAL[id] ?? `ch-${id}`;

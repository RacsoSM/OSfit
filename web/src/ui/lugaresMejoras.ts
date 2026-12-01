import type { LugarSecundario } from "./pradera";

/**
 * Las mejoras de cada lugar secundario (entrenador, 2026-12-01): se compran sueltas, en el orden
 * que se quiera, y cada una aparece en el mapa (`lugaresDibujo.ts`). Los precios que valen son
 * los del servidor (`MEJORAS_LUGARES` en functions/src/espacioTienda.ts); estos son los de
 * respaldo mientras llegan. `requiere`: otra mejora que tiene que estar antes.
 */
export interface Mejora { id: string; nombre: string; desc: string; precio: number; requiere?: string }

export const MEJORAS: Readonly<Record<LugarSecundario, readonly Mejora[]>> = {
  mansion: [
    { id: "avenida", nombre: "Avenida de cipreses", desc: "Con la reja de entrada", precio: 50 },
    { id: "fuente", nombre: "Fuente monumental", desc: "De tres pisos, en la rotonda", precio: 70 },
    { id: "rosas", nombre: "Jardín de rosas", desc: "Setos bajos y rosales", precio: 50 },
    { id: "laberinto", nombre: "Laberinto de setos", desc: "Con una figura al centro", precio: 60 },
    { id: "estanque", nombre: "Estanque y glorieta", desc: "Cisnes, nenúfares y una glorieta blanca", precio: 70 },
    { id: "topiarios", nombre: "Figuras de seto y faroles", desc: "Frente a la terraza", precio: 40 },
  ],
  zoologico: [
    { id: "sabana", nombre: "Sabana", desc: "Acacias, jirafas y cebras", precio: 60 },
    { id: "selva", nombre: "Selva", desc: "Palmeras y monos", precio: 60 },
    { id: "artico", nombre: "Ártico", desc: "Iceberg, pinos nevados y pingüinos", precio: 70 },
    { id: "flamencos", nombre: "Laguna de flamencos", desc: "Conectada al río", precio: 60 },
    { id: "plaza", nombre: "Plaza y senderos", desc: "Fuente, faroles y bancas", precio: 50 },
    { id: "arco", nombre: "Arco y jardines", desc: "La entrada ZOO y arbustos con flores", precio: 40 },
  ],
  muelle: [
    { id: "pasarela", nombre: "Pasarela de madera", desc: "De la playa al centro del lago", precio: 40 },
    { id: "luces", nombre: "Luces colgantes", desc: "Guirnaldas de colores en la pasarela", precio: 50, requiere: "pasarela" },
    { id: "velero", nombre: "Velero", desc: "Grande, con velas crema", precio: 80 },
    { id: "kayaks", nombre: "Kayaks", desc: "Dos, junto a la orilla", precio: 30 },
    { id: "playa", nombre: "Playa", desc: "Palmeras, sombrillas y camastros", precio: 70 },
    { id: "columpio", nombre: "Columpio y fogata", desc: "En la arena", precio: 40 },
  ],
  spa: [
    { id: "poza", nombre: "Poza grande", desc: "De piedra, con agua termal y vapor", precio: 60 },
    { id: "terrazas", nombre: "Pozas en terraza", desc: "Con cascadas y el arroyo del río", precio: 70, requiere: "poza" },
    { id: "deck", nombre: "Deck y camastros", desc: "Junto a la poza grande", precio: 40 },
    { id: "pergola", nombre: "Pérgola con farolitos", desc: "Sobre el deck", precio: 50, requiere: "deck" },
    { id: "jardin", nombre: "Jardín de rocas", desc: "Arena rastrillada y bambú", precio: 50 },
    { id: "cerezos", nombre: "Cerezos y faroles", desc: "Con el portón de las termas", precio: 40 },
  ],
};

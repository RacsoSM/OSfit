import { escapar } from "./tarjetaDia";

/**
 * Bot WhatsApp (entrenador, 2026-12-15): la sección del menú para ligar su WhatsApp y saber
 * cómo registrar sus series mandando audios. El bot vive en functions
 * (`registroVozFunciones.ts`); ver `docs/superpowers/specs/2026-12-15-registro-por-voz-design.md`.
 *
 * Ligar: la página pide un código de 6 números (`codigoWhatsapp`) y la clienta lo manda por
 * WhatsApp al bot. Con el número del bot configurado, un botón abre WhatsApp con el código ya
 * escrito. El estado vive en el módulo, como en Sugerencias: un repintado no lo borra.
 */

export interface EstadoWhatsapp { ligado: boolean; terminaEn: string | null; numeroBot: string | null; }
export interface CodigoWhatsapp { codigo: string; numeroBot: string | null; minutos: number; }

let estado: EstadoWhatsapp | null = null;
let cargando = false;
let codigo: CodigoWhatsapp | null = null;
let pidiendo = false;
let error: string | null = null;

/** Para los tests y al volver a entrar: se vuelve a preguntar si ya está ligado. */
export function reiniciarBotWhatsapp(): void {
  estado = null;
  cargando = false;
  codigo = null;
  pidiendo = false;
  error = null;
}

/** El enlace que abre WhatsApp con el código escrito, o null sin número del bot. */
export function enlaceWhatsapp(numeroBot: string | null, cod: string): string | null {
  const limpio = (numeroBot ?? "").replace(/\D/g, "");
  return limpio ? `https://wa.me/${limpio}?text=${encodeURIComponent(cod)}` : null;
}

/** "+52 669 123 4567" para leerlo; si no es de México, tal cual con su +. */
export function numeroLegible(numeroBot: string): string {
  const d = numeroBot.replace(/\D/g, "");
  const m = /^52(1?)(\d{3})(\d{3})(\d{4})$/.exec(d);
  return m ? `+52 ${m[2]} ${m[3]} ${m[4]}` : `+${d}`;
}

function bloqueEstado(): string {
  if (!estado) {
    return `<p class="bw-estado">${error ? escapar(error) : "Revisando si ya ligaste tu WhatsApp…"}</p>`;
  }
  if (estado.ligado) {
    const fin = estado.terminaEn ? ` que termina en <strong>${escapar(estado.terminaEn)}</strong>` : "";
    return `<p class="bw-estado bw-ligado">Tu WhatsApp ya está ligado: el número${fin}.</p>`;
  }
  return `<p class="bw-estado">Todavía no ligas tu WhatsApp.</p>`;
}

function bloqueCodigo(): string {
  if (codigo) {
    const enlace = enlaceWhatsapp(codigo.numeroBot, codigo.codigo);
    const destino = codigo.numeroBot ? ` al ${escapar(numeroLegible(codigo.numeroBot))}` : " al número del bot";
    return `
      <div class="bw-codigo-caja">
        <p class="bw-nota">Manda este código por WhatsApp${destino}:</p>
        <p class="bw-codigo">${escapar(codigo.codigo)}</p>
        <p class="bw-nota">Sirve ${codigo.minutos} minutos.</p>
        ${enlace ? `<a class="boton" id="bw-abrir" href="${escapar(enlace)}" target="_blank" rel="noopener">Abrir WhatsApp con el código</a>` : ""}
      </div>`;
  }
  const texto = estado?.ligado ? "Ligar otro número" : "Ligar mi WhatsApp";
  return `
    ${error && estado ? `<p class="aviso-error">${escapar(error)}</p>` : ""}
    <button type="button" class="boton${estado?.ligado ? " secundario" : ""}" id="bw-ligar" ${pidiendo ? "disabled" : ""}>
      ${pidiendo ? "Sacando tu código…" : texto}
    </button>`;
}

export function ventanaBotWhatsapp(): string {
  const bot = estado?.numeroBot ? `<p class="bw-nota">El número del bot es <strong>${escapar(numeroLegible(estado.numeroBot))}</strong>. Guárdalo en tus contactos como OSfit.</p>` : "";
  return `
    <div class="tarjeta bot-whatsapp">
      <p class="bw-intro">Registra tus series sin escribir: al terminar un ejercicio, mándale un audio al bot de OSfit por WhatsApp.</p>
      ${bloqueEstado()}
      ${bloqueCodigo()}
      ${bot}
    </div>
    <div class="tarjeta bot-whatsapp">
      <h2 class="bw-titulo">Cómo funciona</h2>
      <ol class="bw-pasos">
        <li>Al terminar un ejercicio, manda un audio con el nombre, el peso y las repeticiones de cada serie.</li>
        <li>El bot te contesta con lo que entendió.</li>
        <li>Toca <strong>Guardar</strong> y queda en tu historial. Si algo salió mal, toca <strong>Corregir</strong> y manda otro audio.</li>
      </ol>
      <p class="bw-ejemplo">"Press de banca, 60 kilos 10 repeticiones, 65 kilos 8 repeticiones y 70 kilos 6 repeticiones."</p>
    </div>
    <div class="tarjeta bot-whatsapp">
      <h2 class="bw-titulo">Consejos</h2>
      <ul class="bw-consejos">
        <li>Habla despacio y di la palabra "repeticiones": los audios muy cortos y rápidos se entienden mal con el ruido del gimnasio.</li>
        <li>Puedes decir kilos, libras o barras.</li>
        <li>Si te equivocas, corrígelo en el mismo audio: "60, no, 65".</li>
        <li>Si todas las series fueron iguales: "3 series de 15 kilos por 8".</li>
        <li>Puedes mandar varios ejercicios en un audio, pero uno por audio se entiende mejor.</li>
        <li>Todo lo del día se junta en un solo entrenamiento en tu historial.</li>
      </ul>
    </div>`;
}

/** El mensaje según por qué falló. */
export function mensajeDeError(e: unknown): string {
  const motivo = (e as { code?: unknown } | null)?.code;
  if (motivo === "functions/unauthenticated") return "Tu sesión venció. Vuelve a entrar con tu link de OSfit.";
  return "No se pudo conectar. Revisa tu internet e inténtalo otra vez.";
}

/**
 * Se cuelga en cada repintado. La primera vez pregunta si ya está ligado; `pedirCodigo` va al
 * tocar el botón.
 */
export function conectarBotWhatsapp(
  repintar: () => void,
  consultar: () => Promise<EstadoWhatsapp>,
  pedirCodigo: () => Promise<CodigoWhatsapp>,
): void {
  if (!estado && !cargando && !error) {
    cargando = true;
    consultar()
      .then((e) => { estado = e; })
      .catch((e) => { error = mensajeDeError(e); })
      .finally(() => { cargando = false; repintar(); });
  }
  document.querySelector("#bw-ligar")?.addEventListener("click", async () => {
    if (pidiendo) return;
    pidiendo = true;
    error = null;
    repintar();
    try {
      codigo = await pedirCodigo();
    } catch (e) {
      error = mensajeDeError(e);
    }
    pidiendo = false;
    repintar();
  });
}

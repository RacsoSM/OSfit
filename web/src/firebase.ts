import { initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  indexedDBLocalPersistence,
  initializeAuth,
  signInWithCustomToken,
  signOut,
} from "firebase/auth";
import { disableNetwork, enableNetwork, initializeFirestore, persistentLocalCache } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import {
  almacenesDelNavegador,
  lecturaDelStatus,
  memoriaToken,
  resolverSesion,
  URL_SESION,
} from "./sesion";
import type { ResultadoSesion } from "./sesion";
import { conPlazo } from "./senal";

const firebaseConfig = {
  apiKey: "AIzaSyD-VnmxHFK1ptLWFKgAd80caa7EkiD0PZA",
  authDomain: "osfit-cccfe.firebaseapp.com",
  projectId: "osfit-cccfe",
  storageBucket: "osfit-cccfe.firebasestorage.app",
  messagingSenderId: "754891137796",
  appId: "1:754891137796:web:79f6422b58e8217de82651",
};

export const app = initializeApp(firebaseConfig);
/**
 * Firestore con caché en IndexedDB en vez del caché en memoria por defecto.
 *
 * Es lo que hace que la segunda visita pinte de inmediato: `onSnapshot` entrega primero lo
 * que ya tiene guardado del viaje anterior y recién después lo que llega del servidor, así
 * que la clienta ve su página mientras la red todavía está negociando. De paso baja la
 * cuenta de lecturas, porque el SDK solo pide lo que cambió.
 *
 * `initializeFirestore` y no `getFirestore`: la configuración solo se acepta antes de que
 * exista la instancia, y este módulo es el único lugar donde se crea.
 *
 * Va sin gestor multipestaña a propósito: medido, cuesta 3.5 kB gzip más en un bundle que ya
 * está en el camino crítico, y solo serviría si la clienta abriera su página en dos pestañas
 * a la vez, que en un teléfono no pasa. Cuando pasa, el SDK cae solo al caché en memoria en
 * esa pestaña.
 *
 * Ese mismo respaldo cubre lo demás: si IndexedDB no está disponible —modo privado, cuota
 * llena, o el navegador interno de WhatsApp— avisa por consola y sigue en memoria. Se pierde
 * la ventaja, nunca la página.
 */
export const db = initializeFirestore(app, { localCache: persistentLocalCache() });

/**
 * Apaga o prende la red de Firestore, para el modo sin datos (`sinDatos.ts`). Apagada, los
 * listeners siguen vivos y entregan lo que hay en el caché del teléfono; al prenderla, el SDK
 * pide solo lo que cambió mientras tanto.
 */
export function redDeFirestore(activa: boolean): Promise<void> {
  return activa ? enableNetwork(db) : disableNetwork(db);
}

/**
 * La URL de descarga de un archivo de Storage.
 *
 * Storage se carga aparte, la primera vez que se pide algo: solo lo usan los videos, y metido
 * en el bundle principal retrasaba el arranque de todas las clientas, tengan videos o no. Si
 * esa carga falla, tira como cualquier otro `getDownloadURL` fallido.
 */
export async function urlDeDescarga(ruta: string): Promise<string> {
  const { getDownloadURL, getStorage, ref } = await import("firebase/storage");
  return getDownloadURL(ref(getStorage(app), ruta));
}

/**
 * La región tiene que ser la misma con la que se desplegaron las funciones (`REGION` en
 * `functions/src/comun.ts`). Si no coincide, el callable le pega a un endpoint que no existe
 * y el error que ve el cliente es un CORS incomprensible en vez de un fallo de la acción.
 */
export const functions = getFunctions(app, "us-west1");

/**
 * Sin `setPersistence`: `getAuth` ya deja la sesión guardada, y forzarla la empeoraba.
 *
 * El default de `getAuth` es la jerarquía `[IndexedDB, localStorage, sessionStorage]` —las
 * tres sobreviven a cerrar el navegador— y se queda con la primera que el navegador ofrezca.
 * O sea que el `setPersistence(auth, browserLocalPersistence)` que había acá no compraba la
 * persistencia: ya la teníamos. Lo único que hacía era *angostar* la jerarquía a
 * `localStorage`.
 *
 * Y eso cobraba caro. `setPersistence` migra: lee al usuario del almacén actual, **lo borra
 * de ahí** y recién entonces lo escribe en el nuevo. Como el SDK arranca cada carga eligiendo
 * IndexedDB y devolviéndolo a su lugar, cada visita hacía el viaje de ida y vuelta completo:
 * IndexedDB → borrar → localStorage, y a la siguiente al revés. Un borrado y una escritura
 * cruzando dos almacenes, en cada carga, sobre la única copia de la sesión. Si en Safari
 * falla la mitad de atrás de ese viaje —IndexedDB en WKWebView es de fallar sola— la sesión
 * se queda borrada de un lado sin haber llegado al otro, y la clienta despierta en `/mi` sin
 * sesión.
 *
 * Quitándolo, la sesión se queda quieta donde el SDK la puso.
 *
 * `initializeAuth` y no `getAuth`, con la misma jerarquía de arriba escrita a mano: lo único
 * que `getAuth` agrega es el soporte de inicio de sesión con ventana emergente o redirección
 * (Google, Facebook…), que esta página no usa —entra con custom token—. Y no salía gratis:
 * en teléfonos y en Safari, el SDK *espera* a cargar un script de apis.google.com y un iframe
 * de `authDomain` antes de restaurar la sesión, así que `authStateReady` y el canje del link
 * pagaban esos viajes en cada apertura. Además pesa unos 20 kB gzip del bundle.
 */
const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
});

/**
 * Mete a la clienta a su sesión y devuelve en qué quedó el intento.
 *
 * El orden en que se intenta y qué se olvida cuándo vive en `resolverSesion`, con sus
 * tests; acá solo se le enchufa el navegador y el SDK.
 *
 * `authStateReady` y no `currentUser` a secas: el SDK restaura la sesión guardada de forma
 * asíncrona, así que preguntar antes es leer `null` sin que eso signifique que no hay
 * sesión.
 */
export function iniciarSesion(): Promise<ResultadoSesion> {
  return resolverSesion({
    rutaActual: () => location.pathname,
    canjear,
    /**
     * La sesión guardada, pero solo si de verdad sirve.
     *
     * Devolver el uid a secas fue un agujero: una sesión guardada puede estar muerta —su
     * refresh token vencido o revocado— y el SDK no lo sabe hasta que alguien le pide un
     * token, momento en el que la cierra por su cuenta. La escalera la daba por buena, no
     * canjeaba nada, y los listeners salían a leer sin usuario: todo denegado, con el token
     * del link intacto en la dirección a un paso de distancia.
     *
     * Se veía solo en Safari, y con razón: en el navegador de WhatsApp no sobrevive nada, así
     * que ahí nunca hay sesión vieja que recoger y siempre se canjea de cero.
     *
     * Pedir el token acá cuesta un viaje que casi siempre está cacheado, y a cambio un
     * cadáver cae al escalón siguiente en vez de hundir la página. Se exige además el claim:
     * sin él, la sesión no puede leer nada aunque el token sea válido.
     */
    sesionGuardada: async () => {
      await auth.authStateReady();
      const usuario = auth.currentUser;
      if (!usuario) return null;
      try {
        // Con plazo: con señal dudosa la renovación no falla, se queda esperando, y la página
        // con ella (`senal.ts`). Vencido, cuenta como sin internet y entra con lo validado.
        const token = await conPlazo(usuario.getIdTokenResult(), PLAZO_TOKEN_ARRANQUE_MS);
        const valida = typeof token.claims.clienteId === "string";
        if (valida) recordarValidada(usuario.uid);
        return valida ? usuario.uid : null;
      } catch (error) {
        // Sin internet el token no se puede renovar (duran una hora), pero eso no dice nada
        // de la sesión: si este teléfono ya la validó antes, se entra con ella y la página
        // muestra lo que Firestore tiene guardado (backlog 2, punto 11). Con señal, el
        // siguiente pedido la renueva o, si el entrenador la revocó, cae al candado.
        return esFalloDeRed(error) && validadaAntes(usuario.uid) ? usuario.uid : null;
      }
    },
    /*
     * Ya no se esconde el token: la dirección se queda en `/c/<token>`.
     *
     * Esto sigue leyendo el `#` porque las clientas que entraron mientras el token se
     * escondía ahí pueden tener esa dirección guardada —en una pestaña, en la pantalla de
     * inicio— y esa también tiene que abrirles.
     */
    tokenEscondido: () => location.hash.replace(/^#/, "") || null,
    olvidarEscondido: () => history.replaceState(null, "", "/mi"),
    memoria: memoriaToken(almacenesDelNavegador()),
  });
}

/**
 * Espera a que la credencial exista antes de que nadie le pida datos a Firestore.
 *
 * `iniciarSesion` promete que la clienta entró, no que el cliente de Firestore ya se enteró:
 * la credencial le llega por el evento de cambio de token, que es asíncrono. Pedir datos en
 * ese hueco sale sin credencial y vuelve como `permission-denied` —visto en un iPhone,
 * denegando hasta el documento del cliente, que tiene la regla más simple de todas—.
 * `getIdToken` cierra el hueco: cuando resuelve, el token existe y ya se anunció.
 */
export async function credencialLista(): Promise<void> {
  await auth.authStateReady();
  if (auth.currentUser) await conPlazo(auth.currentUser.getIdToken(), PLAZO_TOKEN_MS);
}

/**
 * Lo que se espera a que se renueve la credencial antes de darla por sin internet. Con red se
 * renueva en menos de un segundo; con señal dudosa el SDK esperaría unos 30.
 */
const PLAZO_TOKEN_MS = 5000;
/**
 * Lo mismo, pero al abrir la página: la clienta está viendo la pantalla de carga. A los 2 s
 * se da por sin internet y entra con la sesión que este teléfono ya validó (como
 * `PLAZO_PRUEBA_MS` en `senal.ts`); la renovación se hace después, cuando la prueba de red
 * pase (`credencialLista`, con el plazo de arriba).
 */
const PLAZO_TOKEN_ARRANQUE_MS = 2000;
/**
 * Lo que se espera el canje del link. Más largo que el del token: `sesion` en frío tarda unos
 * segundos (medido: ~3.5 s) y sin él no hay con qué entrar, así que cortarlo antes de tiempo
 * cuesta más que esperarlo.
 */
const PLAZO_CANJE_MS = 15_000;

/**
 * Consigue una credencial nueva cuando la que hay ya no sirve.
 *
 * Dos escalones, del más barato al más caro. Primero forzar la renovación del token, que es
 * lo que arregla el caso normal: los tokens duran una hora, y una página que la clienta dejó
 * abierta —o un navegador que no pudo renovar solo— se queda con uno vencido. Si eso falla,
 * volver a canjear desde cero: el token del link sigue en la dirección, así que se puede
 * armar una sesión nueva sin que ella toque nada.
 *
 * Reintentar la lectura sin esto no sirve de nada: la misma credencial vencida da denegado
 * las veces que haga falta.
 *
 * Devuelve en qué quedó: `sin-acceso` es el acceso revocado —la renovación falló porque el
 * entrenador anuló la sesión, y el link ya no se puede canjear—, y quien llama deja de
 * insistir y muestra el candado.
 */
export async function renovarCredencial(): Promise<ResultadoSesion["estado"]> {
  try {
    if (auth.currentUser) {
      await auth.currentUser.getIdToken(true);
      return "lista";
    }
  } catch {
    /* Renovar falló: queda el canje de abajo, que no depende del token viejo. */
  }
  return (await iniciarSesion()).estado;
}

/**
 * Olvida todo lo que la dejaba entrar: la sesión del SDK y el token recordado. Para cuando
 * perdió el acceso; sin esto, la siguiente apertura intentaría entrar con lo de antes.
 */
export async function cerrarSesion(): Promise<void> {
  try {
    localStorage.removeItem(LLAVE_VALIDADA);
  } catch {
    /* Si no se puede borrar, el `signOut` de abajo igual quita la sesión con que entraría. */
  }
  try {
    memoriaToken(almacenesDelNavegador()).olvidar();
  } catch {
    /* El canje lo va a rechazar igual. */
  }
  try {
    await signOut(auth);
  } catch {
    /* Ídem: la sesión ya no se puede renovar. */
  }
}

/**
 * Qué trae la sesión en el momento en que Firestore dijo que no.
 *
 * Todas las reglas —Firestore y Storage— cuelgan de lo mismo: el claim `clienteId` del token
 * tiene que ser igual al id del documento. Denegado el documento del cliente, las tres
 * posibilidades son que no haya usuario, que el token no traiga el claim, o que el claim no
 * coincida con el uid, y se arreglan en lugares distintos: la primera acá, la segunda en la
 * función `sesion`, la tercera en las reglas.
 *
 * Los ids salen recortados a cuatro caracteres: alcanzan para comparar y no llenan la
 * pantalla de la clienta con identificadores.
 */
export async function huellaDeLaSesion(): Promise<string> {
  const usuario = auth.currentUser;
  if (!usuario) return "sin-usuario";
  try {
    const token = await usuario.getIdTokenResult();
    const claim = typeof token.claims.clienteId === "string" ? token.claims.clienteId : null;
    const minutos = Math.round((Date.parse(token.expirationTime) - Date.now()) / 60000);
    return `u:${usuario.uid.slice(0, 4)} c:${claim ? claim.slice(0, 4) : "sin-claim"} ${
      claim === usuario.uid ? "=" : "!="
    } exp:${minutos}m`;
  } catch (error) {
    return `huella:${(error as { code?: string }).code ?? "error"}`;
  }
}

/**
 * La última sesión que se validó con el servidor en este teléfono (su uid, que es el id de la
 * clienta). Es lo que deja entrar sin internet: una sesión que nunca se validó aquí no entra.
 */
const LLAVE_VALIDADA = "osfit:sesion-validada";

function recordarValidada(uid: string): void {
  try { localStorage.setItem(LLAVE_VALIDADA, uid); } catch { /* sin respaldo sin internet, nada más */ }
}

function validadaAntes(uid: string): boolean {
  try { return localStorage.getItem(LLAVE_VALIDADA) === uid; } catch { return false; }
}

/** Canjea un token por una sesión de Firebase. No tira: cada falla vuelve como un estado. */
async function canjear(token: string): Promise<ResultadoSesion> {
  let respuesta: Response;
  try {
    respuesta = await conPlazo(
      canjeAdelantado(token) ??
        fetch(URL_SESION, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        }),
      PLAZO_CANJE_MS
    );
  } catch {
    // `fetch` solo rechaza cuando la petición no llegó a ningún lado: sin señal, DNS caído,
    // la función sin desplegar, o se le acabó el plazo con señal dudosa. Nada de eso dice
    // nada sobre el token.
    return { estado: "sin-conexion" };
  }

  const lectura = lecturaDelStatus(respuesta.status);
  if (lectura !== "canjeado") return { estado: lectura };

  try {
    const { customToken } = await respuesta.json();
    const credencial = await signInWithCustomToken(auth, customToken);
    recordarValidada(credencial.user.uid);
    return { estado: "lista", clienteId: credencial.user.uid };
  } catch (error) {
    // El custom token ya salió bueno, así que lo único que puede fallar acá es el viaje a
    // Identity Toolkit. Si fue la red, se puede reintentar; si el token expiró en el camino
    // (duran una hora), un canje nuevo lo arregla y ese también pasa por acá.
    return { estado: esFalloDeRed(error) ? "sin-conexion" : "sin-acceso" };
  }
}

declare global {
  interface Window {
    osfitCanjeAdelantado?: { token: string; respuesta: Promise<Response> };
  }
}

/**
 * El canje que el script de `index.html` ya mandó, si es de este token.
 *
 * Al abrir `/c/<token>` el canje siempre ocurre (escalón 1 de `resolverSesion`), así que el
 * HTML lo lanza en cuanto llega, sin esperar al bundle: la descarga del JS y el viaje a
 * `sesion` —que en frío tarda segundos— van en paralelo en vez de uno tras otro. Se usa una
 * sola vez: un reintento o una renovación posterior pide un canje nuevo.
 */
function canjeAdelantado(token: string): Promise<Response> | null {
  const adelantado = window.osfitCanjeAdelantado;
  delete window.osfitCanjeAdelantado;
  return adelantado?.token === token ? adelantado.respuesta : null;
}

function esFalloDeRed(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "auth/network-request-failed"
  );
}

# Backlog 2

A diferencia de `docs/backlog.md`, este archivo **sí está versionado**. Por eso aquí no van
nombres de clientes reales: si una entrada necesita nombrar a alguien, va en `backlog.md`.

Misma convención que el otro backlog: las entradas se marcan (`— ✅ HECHO (fecha)`), no se
borran.

## 1. Notificaciones en iPhone: convertir la web en PWA — ✅ HECHO (2026-10-08)

> "agrega al backlog de este proyecto el activar las notificaciones haciendo la web una pwa para ios"

Objetivo: que la página del cliente pueda mandar notificaciones push en iPhone (por ejemplo,
el recordatorio de pago de `superpowers/specs/2026-10-07-recordatorio-pago-web-design.md`).

Lo que hay que saber antes de diseñarlo:

- **iOS solo permite push web desde iOS 16.4 y solo si la página está instalada** en la
  pantalla de inicio ("Compartir → Agregar a inicio"). En Safari normal o en el navegador
  que abre WhatsApp, no hay notificaciones. El cliente tiene que instalarla a mano; Apple no
  deja mostrar un aviso automático de instalación.
- **El permiso se pide con un toque del cliente** (un botón "Activar notificaciones"), no al
  cargar la página.
- **Falta todo lo de PWA:** `manifest.webmanifest` (nombre, íconos, `display: standalone`),
  un service worker y las etiquetas `apple-touch-icon` / `apple-mobile-web-app-*` en
  `web/index.html`. Hoy no existe nada de eso.
- **Ojo con la sesión:** la app instalada tiene un almacenamiento distinto al de Safari, así
  que no hereda la sesión. Además, el `start_url` del manifest es fijo y pierde el token del
  link. Hay que decidir cómo entra la clienta la primera vez en la versión instalada
  (por ejemplo, un `start_url` por cliente o que vuelva a canjear el link al instalar).
- **Backend:** guardar la suscripción del cliente con FCM Web Push (VAPID). Como la página
  no escribe en Firestore, eso pasa por una Cloud Function nueva en `acciones.ts`. Luego
  hace falta una función programada (cron en Mazatlán) que decida a quién avisar.
- Android/Chrome sale casi gratis con lo mismo; el caso difícil es iOS.

Spec: `superpowers/specs/2026-10-08-notificaciones-web-pwa-design.md`. Alcance definido:
avisos escritos a mano por el entrenador desde la app ("ya llegamos", "ya nos fuimos",
"llegaremos más tarde" o texto libre), solo a clientas habilitadas por él y que además
dieron permiso en su teléfono.

Plan: `superpowers/plans/2026-10-08-notificaciones-web-pwa.md`. La Task 1 es la puerta:
instalar en un iPhone real desde `/c/<token>` y comprobar que entra sin candado.

Estado (2026-10-08):

- Código de las Tasks 1–11 escrito, con los tests de `functions/`, `web/` y la app en verde.
  La clave VAPID y la región del trigger (Firestore en `nam5` → `us-central1`) ya están puestas.
- **Desplegado:** web (hosting), reglas de Firestore, `registrarDispositivo` (`us-west1`) y
  `enviarNotificacion` (`us-central1`). Para el trigger hubo que dar a mano tres roles a cuentas
  internas de Google: Creador de tokens de cuenta de servicio a
  `service-754891137796@gcp-sa-pubsub…`, e Invocador de Cloud Run y Receptor de eventos de
  Eventarc a `754891137796-compute@…`.
- **App con Avisos instalada** en el teléfono del entrenador.
- **Verificado en iPhone (2026-10-08):** una clienta instaló la página desde su link en
  Safari, la abrió desde el ícono y entró a su página sin candado, también al cerrarla y
  volver a abrirla. Era la puerta del plan (Task 1, Step 8). Modelo y versión de iOS sin
  anotar.
- **Verificado de punta a punta (2026-10-08):** un aviso mandado desde Avisos en la app le
  llegó como notificación al iPhone de la clienta.

El entrenador dio el punto por terminado. La lista de abajo era el orden de verificación; lo
que no está marcado arriba como verificado queda como comprobación pendiente:

1. **La puerta (Task 1, Step 8):** en un iPhone, abrir el link `/c/<token>` de una clienta de
   prueba en Safari → Compartir → Agregar a inicio → cerrar Safari → abrir desde el ícono.
   Tiene que entrar sin candado; cerrar, esperar un minuto y volver a abrir. Si abre en el
   candado, se para todo y se revisa la sesión antes de seguir.
2. **Un aviso de punta a punta (Task 12, Step 3):** prender "Notificaciones" en el apartado Web
   de la clienta → en el iPhone, "Activar notificaciones" y aceptar el permiso → la app dice
   "Activadas en 1 teléfono" → mandar "Ya llegamos" desde Avisos → llega con la página cerrada
   y la pantalla bloqueada, y el historial dice "Llegó a 1 teléfono".
3. **Que la llave del entrenador manda:** apagar el interruptor de esa clienta → mandar otro
   aviso → no le llega. Mandar `<b>hola</b>` → llega como texto, sin negritas.
4. **Android/Chrome (Task 12, Step 4):** abrir el link en Chrome → Ajustes → botón directo, sin
   pasos de instalación → activar → mandar un aviso → llega.
5. **Cerrar:** anotar en el plan qué se verificó y en qué modelos y versiones, y marcar este
   punto como hecho.

Cabos sueltos que salieron al desplegar:

- **`guardarEstilo`** está desplegada en Firebase (`us-west1`) pero no existe en el repo ni en
  su historial. Averiguar de dónde salió. Mientras tanto, desplegar funciones siempre por
  nombre (`--only functions:<nombre>`): un `--only functions` a secas intentaría borrarla.
- **Limpieza de imágenes en `us-central1`:** Firebase no pudo configurar la política que borra
  las imágenes viejas de las funciones. No afecta el funcionamiento; sin ella se acumulan unos
  centavos de almacenamiento al mes. Se arregla con `firebase functions:artifacts:setpolicy`.
- ~~Ícono provisional~~ — ✅ HECHO (2026-10-08): logo del entrenador (silueta blanca sobre
  `#7B1E3A`). iOS guarda el ícono al instalar y no lo actualiza: quien ya la instaló con el
  provisional tiene que borrarla, volver a agregarla desde su link y reactivar las
  notificaciones.

## 2. Recordatorio de pago en la web del cliente — ✅ HECHO (2026-10-08)

> "quiero que, desde mi app móvil tenga un botón nuevo en el apartado de Web de cada cliente, ese botón debe de ser "recordatorios de pago" y solamente debe de ser si o no, por defecto será no, ese botón lo que hará es que el que lo tenga activado, de recibirá un nuevo card en su inicio de la app, está card solo se activará cuando falten dos días o menos para que se termine su periodo de pago, y solamente dirá, Tu periodo de entrenamiento vence en x días, estando de verde si está vigente o rojo si ya venció, pero este card deberá aparecer solamente a los que yo seleccione desde la app, crea el spec"

Resumen:

- **App:** interruptor "Recordatorios de pago" (sí/no, apagado por defecto) en el apartado
  **Web** de cada cliente. Se guarda como `recordatorioPago` en `clientes/{id}`.
- **Web:** tarjeta hasta arriba de **Inicio**, solo para quien tenga el interruptor prendido
  y fecha de próximo pago, cuando falten 2 días o menos o ya haya vencido.
- **Texto y color:** verde "vence en 2 días / en 1 día / hoy"; rojo "venció hace N días"
  (singular con 1). Se queda en rojo hasta que se registre el pago.
- Sin cambios en `firestore.rules` ni en `functions/`.

Spec: `superpowers/specs/2026-10-07-recordatorio-pago-web-design.md`.

Decisiones confirmadas (2026-10-08): el día del pago va en verde ("vence hoy"); ya vencido
dice "Tu periodo de entrenamiento venció hace X días".

Plan: `superpowers/plans/2026-10-08-recordatorio-pago-web.md`. Implementado (web con tests;
app sin compilar todavía: la sesión donde se hizo no tenía Android SDK).

Verificado por el entrenador (2026-10-08).

## 3. GIF para cada ejercicio — ✅ HECHO dentro del punto 7 (2026-10-10), desplegado

> "agrega también el agregar gifs para cada ejercicio al backlog"

Idea: que cada ejercicio tenga un GIF que muestre cómo se hace, visible en la rutina de la
web del cliente (y posiblemente en la app).

A decidir en el spec:

- **Dónde se asocia el GIF.** `Ejercicio` vive copiado dentro de cada rutina y plantilla, así
  que poner el GIF ahí obliga a repetirlo en cada copia. Lo natural es un catálogo por nombre
  normalizado (como `pesoPorEjercicio`, ver `domain/PesosPropios.kt`), para subirlo una vez y
  que aparezca en todas las rutinas.
- **De dónde salen los GIF:** subidos por el entrenador desde la app a Storage, o una
  biblioteca externa. Si son de terceros, revisar licencia (ver `docs/licencias/`).
- **Peso y formato:** un GIF pesa mucho para datos móviles; considerar MP4/WebM corto en
  bucle, que pesa varias veces menos y se ve igual.
- **Acceso:** reglas de Storage para que cualquier clienta con sesión pueda leerlos (no son
  datos personales), y guardar la ruta, no la URL de descarga, como con canciones y videos.

Se resuelve dentro del punto 7 (banco de ejercicios con `gifRuta`): **GIFs vinculados (2026-10-10)**, ver allá.

## 4. Mapa muscular: ventana con el cuerpo coloreado por nivel — ✅ HECHO (vinculado en la pestaña Músculos del punto 7)

> "agrega al backlog también el agregar una ventana nueva donde aparezca el esqueleto de un hombre o mujer dependiendo el caso y colorear cada músculo según su nivel de fuerza o desarrollo como en algunas apps de gimnasios que rankean músculos"

Idea: una ventana nueva en la web del cliente con una figura de cuerpo (hombre o mujer, de
frente y de espalda) donde cada grupo muscular se pinta según su nivel, al estilo de las
apps que "rankean" músculos.

A decidir en el spec:

- **Hombre o mujer:** `Cliente` no tiene ese dato hoy. Hace falta un campo nuevo que el
  entrenador asigne desde la app (opcional, por la regla de siempre de Firestore).
- **De dónde sale el nivel de cada músculo.** Es la decisión grande. Hoy solo hay
  `RecordPersonal.marca` (texto libre) y `pesoONota` (texto libre), así que no hay números
  confiables. Opciones: que el entrenador asigne el nivel a mano por músculo; o calcularlo de
  récords con peso numérico, relativo al peso corporal (`Cliente.peso`).
- **Qué ejercicio entrena qué músculo:** un catálogo ejercicio → músculos, por nombre
  normalizado. Puede ser el mismo catálogo del punto 3 (GIFs).
- **Escala:** cuántos niveles (por ejemplo, 5 de gris a color fuerte) y que se lea bien en
  todos los estilos de la web (neón, cómic, pixel, sakura, minimalista).
- **Dibujo:** SVG con un `path` por músculo, para pintarlo con CSS desde una función pura
  en `ui/` (testeable como las demás). Si las figuras son de terceros, revisar licencia.
- **Registro:** entrada nueva en `ventanas.ts`.

**Referencia visual (2026-10-09).** El entrenador compartió una imagen libre de uso como
referencia "casi exacta" del estilo buscado: `docs/mapa-muscular/referencia.png`.

Dibujo calcado de esa imagen: `web/public/mapa-muscular-frente.svg` (hombre de frente). Se
genera con los scripts de `docs/mapa-muscular/` (ver su README). Cada músculo es un `path` con
`id` (`musculo-pecho-der`, `musculo-abdomen`…) y `data-musculo`, para pintarlo por nivel desde
CSS; las líneas internas y el contorno van aparte y no cambian de color.

- En la imagen el color identifica el grupo (hombro verde, pecho rojo, bíceps azul claro,
  antebrazo morado, abdomen amarillo, pierna azul, pantorrilla roja). En OSfit el color debe
  salir del **nivel**: el spec tiene que decidir si se respeta esa paleta o si solo se toma
  el dibujo y la escala la pone el nivel. El SVG trae la paleta de la foto como valor por
  defecto.
- Versión de mujer (2026-10-09): `web/public/mapa-muscular-frente-mujer.svg`, calcada de otra
  referencia del entrenador con los scripts de `docs/mapa-muscular/mujer/`. Mismos ids que el
  del hombre, salvo que no tiene trapecio (en esa referencia esa zona es gris).
- Vista de espalda del hombre (2026-10-09): `web/public/mapa-muscular-espalda.svg`, calcada de
  otra referencia con los scripts de `docs/mapa-muscular/espalda/`. Misma escala que la de
  frente. Músculos nuevos: trapecio, infraespinoso, tríceps, dorsal, lumbar, glúteo e
  isquiotibiales; los que también salen de frente (hombro, antebrazo, cuádriceps, pantorrilla)
  usan el mismo id, así que un nivel pinta las dos vistas.
- Vista de espalda de la mujer (2026-10-09): `web/public/mapa-muscular-espalda-mujer.svg`, con los
  scripts de `docs/mapa-muscular/espalda-mujer/`. Mismos ids que la espalda del hombre (sin
  lumbar). Con esto están las cuatro vistas: hombre y mujer, de frente y de espaldas.

**El mapa ya está hecho:** las cuatro vistas existen y se pueden pintar por `data-musculo`.
Lo que falta es **vincularlo**: mostrarlo en la web y que el color salga de los datos de la
clienta. Eso es la pestaña Músculos del punto 7.

## 5. Que la web cargue más rápido al abrirla — ✅ HECHO (2026-10-10)

> "agrega al backlog el hacer que la carga de la web no tarde tanto en cuanto abre"

Problema: la página del cliente tarda en mostrar algo útil al abrirla, sobre todo desde el
link de WhatsApp.

**Primer paso: medir antes de cambiar nada.** Abrirla desde el link de WhatsApp en un
teléfono real (iPhone y Android) y ver en qué se va el tiempo. Sin medición, cualquier
"optimización" es adivinar.

Sospechosos a revisar (sin confirmar):

- **Arranque en frío de la función `sesion`.** En el navegador que abre WhatsApp no
  sobrevive la sesión guardada, así que cada apertura vuelve a canjear el token llamando a
  `sesion` (`us-west1`, sin instancias mínimas). Si la función estaba dormida, eso puede
  sumar varios segundos. Opción: `minInstances: 1` (cuesta dinero al mes) o acortar lo que
  hace la función al arrancar.
- **Todo espera a la sesión.** Nada se pinta hasta que `iniciarSesion()` termina; se podría
  mostrar antes el esqueleto con lo que haya en caché.
- **Las cinco hojas de estilos alternativos** (pixel, neón, cómic, minimalista, sakura) se
  cargan siempre aunque la clienta use el clásico.
- **Tamaño del bundle:** Firebase completo (auth, firestore, functions, storage). Revisar
  qué pesa y cargar aparte lo que no se usa en Inicio (storage solo hace falta en Videos).
- **Los videos:** comprobar que pedir las URLs de descarga no retrase el primer pintado.

Relacionado con el punto 1 (PWA): una versión instalada con service worker abriría casi al
instante desde caché.

Hecho y desplegado a producción (2026-10-10), primera ronda:

- **Auth ya no carga el iframe de Google.** `getAuth` trae el soporte de inicio de sesión con
  ventana emergente (Google, Facebook…), que la página no usa. En teléfonos y Safari, el SDK
  *esperaba* a bajar un script de apis.google.com y un iframe de `authDomain` antes de
  restaurar la sesión, en cada apertura. Ahora es `initializeAuth` con la misma persistencia.
- **El canje del link arranca desde el HTML**, sin esperar al bundle: la descarga del JS y el
  viaje a `sesion` van a la vez. Más `preconnect` a Identity Toolkit y Firestore.
- **Bundle principal: 216 → 162 kB gzip (−25 %).** Fuera `re2js` (motor de regex que Firestore
  importa solo para consultas "pipeline", que no usamos; ver `web/src/re2jsVacio.ts`), el
  soporte de ventana emergente de Auth y Storage, que ahora se carga solo si hay videos.
- **La página instalada ya no canjea en cada apertura.** Abre siempre en `/c/<token>`, y antes
  eso obligaba a canjear aunque tuviera una sesión guardada viva. Ahora, si es el mismo token
  que ya entró y la sesión sirve, entra directo sin llamar a `sesion` (y sin su arranque en
  frío). Ojo: así, revocar el acceso no la saca hasta que pierda la sesión; cerrarlo es el
  punto 6.
- Medido en Chromium con user agent de iPhone, bajando el bundle en 1.5 s y `sesion` en 2 s:
  el canje empezaba a los 1,645 ms y ahora a los 40 ms; la página pasaba de 3,992 a 2,452 ms.

Verificado por el entrenador (2026-10-10): en su teléfono se siente más rápido. Medido contra
la `sesion` real: arranque en frío de ~3.5 s, ~0.8 s ya despierta.

Ideas que quedan, solo si vuelve a sentirse lento:

- **Arranque en frío de `sesion`:** pesa sobre todo al abrir desde WhatsApp, donde siempre se
  canjea. `minInstances: 1` lo quita (cuesta al mes). Además `sesion` espera a escribir el
  contador de entradas (`contarEntrada`) antes de responder: una escritura más en el camino.
- **Hojas de estilos alternativos:** las seis se cargan siempre (≈ 91 kB, 18 kB gzip, todo el
  CSS junto). Cargar solo la del estilo elegido ahorraría unos 10 kB gzip; poco premio.

## 6. Revocar el enlace de un cliente de verdad — ✅ HECHO (2026-10-10)

> "agrega al backlog el revocar el enlace de un cliente"

**Lo que ya existe:** la ficha del cliente tiene "Revocar acceso"
(`ClienteDetailScreen` → `AccesoWebRepository.revocarAcceso`). Borra el documento de
`accesosWeb` y apaga `tieneAccesoWeb`. Desde ese momento el link ya no se puede canjear, y
"Volver a compartir" genera uno nuevo.

**Lo que falta (sin verificar en dispositivo; sale de leer el código):**

- **Las sesiones ya abiertas siguen vivas.** Revocar solo impide canjear el link otra vez. Un
  teléfono que ya había entrado conserva su sesión de Firebase: el SDK la renueva sola cada
  hora, el claim `clienteId` sigue dentro, y las reglas (`esCliente`) solo miran ese claim.
  O sea que quien ya tenía la página abierta o guardada puede seguir viéndola indefinidamente.
- **Sin confirmación.** El botón revoca al primer toque; un toque accidental obliga a mandarle
  un link nuevo al cliente.
- **No dice a quién afecta.** No se ve cuándo fue el último acceso antes de revocar
  (`AccesoWeb.ultimoAcceso` ya existe y se podría mostrar).

Idea para cerrar la sesión de verdad (a decidir en el spec):

- Al borrar el acceso, un trigger (`onDocumentDeleted("accesosWeb/{token}")`) llama a
  `getAuth().revokeRefreshTokens(clienteId)`: la sesión deja de poder renovarse.
- Eso no corta el token que ya tiene en la mano, que dura hasta una hora. Para cortarlo al
  instante, guardar `accesoRevocadoEn` en `clientes/{id}` y que `esCliente` exija
  `request.auth.token.auth_time` posterior a esa fecha. Un link nuevo canjeado después sí
  pasa. Es un cambio en `firestore.rules` y `storage.rules`: leerlas completas antes.
- La web debería mostrar el candado ("Tu acceso ya no está activo") en vez de errores de
  permisos, y olvidar el token recordado.
- Si ya existe el punto 1 (notificaciones), borrar también sus `dispositivos` para que no le
  sigan llegando avisos.

Spec: `superpowers/specs/2026-10-10-revocar-acceso-design.md`, **aprobado (2026-10-10)**.
Urge más desde el punto 5: la página instalada ya entra con su sesión guardada sin volver a
canjear, así que revocar no la saca. Decidido: "Notificaciones" no se toca al revocar, la ficha
muestra "Acceso revocado el…", y el candado dice "Tu acceso ya no está activo. Pídele a tu
entrenador un link nuevo."

Plan: `superpowers/plans/2026-10-10-revocar-acceso.md`.

Implementado y desplegado (2026-10-10): funciones, reglas y web en producción; app instalada.
Verificado por el entrenador en su teléfono (2026-10-10).

## 7. Barra de abajo con Músculos y Registro, y Entrenar en Inicio — ✅ HECHO (marcado por el entrenador, 2026-10-20)

> "eso me agrada más, añadelo al backlog como urgente antes de proponer el spec"

Es de lo fuerte de la app, así que va **a la vista**, no escondido en el menú lateral: una
**barra de navegación fija abajo**, en toda la web del cliente, tipo WhatsApp/Instagram.

```
  🏠 Inicio      💪 Músculos      📝 Registro
```

> "que te parece si dejamos el botón de entrenar (el modo guiado) solo en el menú de inicio y abajo dejamos solamente Inicio Músculos y Registro"

Decidido (2026-10-10): **la barra lleva solo Inicio, Músculos y Registro.** Entrenar no va en
la barra: vive en Inicio, dentro de la tarjeta del día, que ya sabe qué día toca.

- **Músculos:** el mapa de frente y espalda según el sexo de la clienta (las cuatro vistas
  del punto 4), cada músculo pintado según su nivel de fuerza. Sin datos sale gris.
- **Registro:** su historial de sesiones y "+ Registrar": elige un ejercicio (primero los de
  su rutina; también puede buscar cualquiera del banco) y anota series, reps y peso.
- **Entrenar:** modo guiado a pantalla completa con **la rutina que le asignó el entrenador**
  (el día que le toca): un ejercicio a la vez, GIF grande, captura de peso y reps por serie y
  descanso con temporizador. **Se abre solo desde Inicio**, con un botón grande y del color
  del estilo en la tarjeta del día ("Hoy: Pierna · ▶️ Empezar"), lo primero que se ve.
- El menú lateral (☰) se queda con lo secundario: Ranking, Medallas, Logros, Videos, Ajustes.

Decisiones ya tomadas por el entrenador (2026-10-10):

- La fuerza se mide **contra estándares**: 1RM estimado (Epley) / peso corporal, comparado
  con una referencia por ejercicio y sexo → nivel 0–5.
- Registro y Entrenar guardan lo mismo (sesiones), y de ahí sale el mapa.
- GIFs sin preferencia de fuente: el banco los lleva como campo opcional y no bloquean nada.

Lo que hace falta (detalle en el borrador de spec): `Cliente.sexo`, un banco de ejercicios
(`ejercicios/`) con músculos y estándares, ligar `Ejercicio` de la rutina con el banco, y una
función `registrarSesion`, porque la página no escribe en Firestore.

Absorbe el punto 3 (GIFs) y la vinculación del punto 4: **el mapa muscular ya está dibujado**
(las cuatro vistas en `web/public/`), aquí solo falta conectarlo a la barra y a los datos.

Borrador de spec: `superpowers/specs/2026-10-10-mapa-fuerza-entrenamiento-design.md`
(**propuesta, sin aprobar todavía**). Abierto: quién llena los estándares por ejercicio, de
dónde salen los GIFs, y si avisar al entrenador cuando se registre un peso fuera de lo normal.

Hecho (2026-10-10), primera parte:

- **Barra de abajo** con Inicio, Músculos y Registro (`ui/barraInferior.ts`, `BARRA` en
  `ventanas.ts`). Registro dice "Muy pronto".
- **Músculos** muestra el cuerpo de frente según el sexo, con un botón para girarlo y ver
  la espalda, sin tarjeta alrededor, en gris "sin datos"
  (`ui/mapaMuscular.ts`). Los SVG se piden al entrar y se meten en línea con ids prefijados,
  listos para pintarse por nivel. Sin sexo, avisa que falta completar el perfil.
- **Tocar un músculo** lo agranda y muestra su rango y "más fuerte que el X %" contra la
  población (`fuerza.ts`). Hasta que exista el registro, dice "sin datos".
- **App:** `Cliente.sexo` ("H"/"M") y el selector "Sexo" en Editar cliente.

Hecho (2026-10-10), segunda parte — **GIFs vinculados a los ejercicios** (cierra el punto 3):

> "es el de gymvisual, no te preocupes por la licencia que yo estoy en contacto con ellos"

- **Fuente:** `hasaneyldrm/exercises-dataset` en GitHub (1,324 animaciones © Gym visual),
  fijado a un commit. La licencia de los medios la está viendo el entrenador con Gym visual
  (ver `docs/licencias/GymVisual.md`).
- **Banco semilla:** 108 ejercicios comunes (91 + jalón con triángulo, jalón supino, remo en T con apoyo de pecho, curl predicador en máquina, spider curl, curl inclinado, sentadilla sumo con mancuerna, prensa horizontal a una pierna, patada de glúteo con liga y 8 de antebrazo) en `functions/semilla/ejercicios.json`, con nombre
  y alias en español, músculos (claves de los SVG) y tipo. Sin `estandares` todavía.
- **Carga:** `functions/scripts/cargarBancoEjercicios.mjs` convierte cada GIF a WebP animado
  (~40 kB en vez de ~125 kB), lo sube a `ejercicios/<id>.webp` y escribe `ejercicios/{id}`.
- **Reglas:** cualquier sesión lee `ejercicios` (Firestore y Storage); solo escribe el entrenador.
- Los GIF se ligan a la rutina por nombre o alias (sin importar acentos) contra el banco.

Hecho (2026-10-10), tercera parte — **Registro**:

> "en la pantalla de inicio donde vienen las rutinas en el card no vendrán los gifs [...] registro es para agregar rutinas dichas por los coaches en presencial"

- Inicio queda como estaba, **sin GIF**.
- Registro: historial + "Agregar ejercicio" → grid con GIF y nombre (primero los del día,
  luego buscador del banco) → captura de peso y reps por serie → "Guardar entrenamiento".
- Función nueva `registrarSesion` (valida contra el banco) y `clientes/{id}/sesiones`.

Hecho (2026-10-10), cuarta parte — **grid agrupado por músculo**:

> "si al cliente le toca Pecho, hombro y tríceps, el grid de los gifs deberá aparecer primero como un título de Pecho: y n cantidad de ejercicios de pecho que yo debo de poder configurar en mi app de entrenador, luego ya que se acaben esos: Hombro y igual"

- Grupos leídos del nombre del día; luego los demás grupos; sin buscador.
- App: menú → **Ejercicios por grupo** (agregar, quitar, reordenar; una lista para todas).
- En "Ejercicios por grupo", cada ejercicio muestra su GIF; al tocarlo se ve en grande y se le
  puede **cambiar el nombre** (el viejo queda como alias; la carga del banco ya no lo pisa).
- Desplegado (2026-10-10): regla de `configEjercicios`, banco recargado con `grupo` y web.
  APK de la app entregado; falta instalarlo y verificarlo en el teléfono.

Hecho y desplegado (2026-10-10), quinta parte — **Registro por entrenamientos**:

> "quiero que en el apartado de registro, se guarde como por ciclos de entrenamiento, entonces debe haber un botón como de "iniciar entrenamiento" [...] el primero este en gris, señalando que está inhábil por qué ya se eligió [...] habrá un apartado para revisar ese historial"

- "Iniciar entrenamiento" → agregar ejercicios → "Terminar entrenamiento" (guarda hora de
  inicio y fin). Lo ya elegido sale en gris y deshabilitado. "Tu historial" es pantalla aparte.

Hecho (2026-10-10) — **video por ejercicio**: el banco acepta `videoRuta`
(`ejercicios/<id>.mp4`, lo sube `functions/scripts/subirVideoEjercicio.mjs`). Se reproduce mudo y
en bucle donde el ejercicio se ve en grande (Registro y la app); el resto sigue con el GIF.
Piloto: press de banca con el "camino 1" (las 2 poses del GIF escaladas con Real-ESRGAN y un
fundido, 720 px). Decidido (2026-10-10): los demás se hacen con el camino 1 → **punto 10**.

Plan: `superpowers/plans/2026-10-10-banco-ejercicios-gifs.md`.
**Desplegado (2026-10-10):** reglas, banco cargado (91 de 91), función `registrarSesion` y web.
Falta que el entrenador lo verifique en su teléfono.

Hecho (2026-10-14): **editar y eliminar** entrenamientos desde "Tu historial" (funciones
`editarSesion` y `borrarSesion`; editar conserva la fecha y las horas). Y el mapa toma
**primero los ejercicios directos** de cada músculo: los secundarios solo cuentan si no hay
ninguno directo.

**Modo guiado (2026-10-14):** "▶ Empezar entrenamiento" va arriba en la tarjeta del día y
abre la misma pantalla de captura de Registro (GIF grande, series, Anterior/Siguiente) con
los ejercicios que le recomienda la tarjeta ya cargados, en el orden de su rutina, con lo que
pide la rutina ("Tu rutina: 4 × 10-12 · 30 kg") y prellenados con la última vez. Marca la
asistencia como "Iniciar entrenamiento" y se guarda con `origen: "guiado"`. Los de la rutina
que no están en el banco se avisan y no se cargan. Con un entrenamiento abierto, el botón dice
"Continuar entrenamiento". Queda fuera, por ahora: temporizador de descanso y resumen final.

Pendiente: cálculo de fuerza y estándares por
ejercicio (para colorear el mapa), ver las sesiones desde la app, y `Ejercicio.ejercicioId`
con buscador en el editor de rutinas.

## 8. Avisos automáticos: racha perdida y recordatorio de pago — ✅ HECHO (2026-10-10)

> "el siguiente paso es poder automatizar algunas notificaciones, por ejemplo cuando x persona pierda su racha, quiero que le llegue una notificación automática, pero solo para las personas que yo decida [...] otra que tengo en mente es la de recordatorios de pago"

Spec: `superpowers/specs/2026-10-10-avisos-automaticos-design.md`. Una función programada
(9:00 am Mazatlán) encola los avisos en `notificaciones/` y los manda `enviarNotificacion`.
En la app, apartado Web de cada clienta: tarjeta "Avisos automáticos" con un interruptor por
tipo. Racha perdida: 3+ días, solo días hábiles, texto según vidas/ruleta. Pago: 2 días antes
y el día.


## 9. Últimas 5 entradas a la web, con hora y teléfono — ✅ HECHO (2026-10-10)

> "desde mi app de administrador, quiero además de poder ver la última vez que cada cliente abrió la web, quiero poder ver las últimas 5 y desde que dispositivo se hizo, es decir con que diga iPhone o android me basta, es eso posible? y la hora exacta"

En la ficha, las últimas 5 aperturas de su página con hora exacta (Mazatlán) e iPhone/Android.
La página avisa al abrirse a una callable nueva, `registrarEntrada`, que pasa a ser la única que
cuenta (antes contaba `sesion` al canjear, y desde el punto 5 la página instalada ya no canjea,
así que el contador contaba de menos). Decidido: no se distingue instalada de navegador.

Spec: `superpowers/specs/2026-10-10-ultimas-entradas-design.md`, **aprobado (2026-10-10)**.
Plan: `superpowers/plans/2026-10-10-ultimas-entradas.md`.

Implementado y desplegado (2026-10-10): funciones, web y `sesion` en producción, probado de
punta a punta con una clienta temporal; APK entregado. Verificado por el entrenador en su
teléfono (2026-10-10).


## 10. Videos HD de los ejercicios con el "camino 1" — ✅ HECHO (2026-10-11)

> "esto es lo que haremos, usaremos el camino 1 para la generación de los 80 videos"

**Seguir `docs/videos-ejercicios/SIGUIENTE-SESION.md`** (el traspaso paso a paso para la
sesión que lo ejecute) **y `docs/videos-ejercicios/camino1.md`**: ahí está todo (por qué, cómo se hizo el piloto,
instalación, el script, la revisión, qué se entrega y cómo está implementado en la web y la
app). No hace falta cambiar código: la web y la app ya reproducen el video de cualquier
ejercicio que tenga `videoRuta`.

Qué hay que hacer:

1. Instalar el entorno (sección 5 del documento).
2. Generar los videos: `venv/bin/python camino1.py --todos` en `docs/videos-ejercicios/`.
   Son los 102 ejercicios de 2 poses (~25 min). Los 6 de otro patrón (zancadas caminando, giros
   rusos, plancha, escaladores, burpees, caminata del granjero) se saltan solos y no se usan.
3. Revisar cada uno con la lista de la sección 6.2 (`salida/<id>-poses.png`).
4. Subir los buenos con `functions/scripts/subirVideoEjercicio.mjs` (sección 6.3).
5. Verificar en la web y en la app (sección 6.4).

Qué se entrega: por ejercicio, `ejercicios/<id>.mp4` en Storage y `videoRuta` en
`ejercicios/{id}`. El GIF no se borra (sigue en el grid y como póster).

Ya hecho en el piloto: press de banca subido a producción. Sentadilla y jalón al pecho, solo
generados.

**Hecho (2026-10-11):** generados los 102 ejercicios de 2 poses (se saltaron solos los 6
previstos) y **subidos los 102 a producción** con el OK del entrenador; **ninguno rechazado**.
Verificado: las 102 URLs públicas responden `200 video/mp4` y Firestore tiene `videoRuta` en
102 de 108 ejercicios (los 6 sin video son los saltados, se quedan con su GIF). En la revisión
se señalaron como dudosos los que cambian de ángulo entre pose A y B (buenos días, lagartijas,
los 4 peso muerto, sentadilla hack/salto/sumo/goblet, swing, saltar la cuerda, subidas al
cajón): a mitad del fundido se encima la figura, igual que en el GIF original; el entrenador
decidió subirlos todos. **Falta:** que el entrenador lo vea en su teléfono (web y app).

## 11. Que la web abra sin internet, aunque sea en las pestañas principales — ✅ HECHO (2026-10-14)

> "si los clientes no tienen internet, aún así pueden checar su app y viajar por ella? aunque sea por los tabs principales"

Hoy, si la clienta abre la página sin señal, el teléfono muestra su propia pantalla de "sin
conexión": la página no llega a cargar. Solo funciona sin red si ya estaba abierta: navega
entre pestañas y ve sus datos, porque Firestore guarda lo último en el teléfono
(`persistentLocalCache` en `web/src/firebase.ts`).

Por qué no abre:

- **La página no se guarda en el teléfono.** `web/public/sw.js` solo muestra los avisos y no
  guarda nada en caché a propósito, y el HTML se sirve con `no-cache` (`firebase.json`).
- **El arranque revisa la sesión contra el servidor.** `resolverSesion` (`web/src/sesion.ts`)
  pide el token de Firebase; dura una hora, y renovarlo necesita red. Si falla, sale
  "Sin conexión" (`mostrarSinConexion`).

Lo que haría falta:

1. **Guardar la página:** que el service worker guarde HTML, JS, CSS y los SVG del mapa
   muscular en la primera visita y los use cuando no haya red. Cuidado con las
   actualizaciones: al publicar una versión nueva, el teléfono no se puede quedar con la vieja
   (por eso hoy no guarda nada).
2. **Entrar sin red:** si no hay conexión y en el teléfono hay una sesión guardada de esa
   clienta, entrar con ella sin pedir el token al servidor y mostrar lo que Firestore tiene
   guardado.
3. **Opcional, más grande:** que "Guardar entrenamiento" sin red quede en cola y se mande al
   volver la señal. Hoy pasa por la función `registrarSesion`, así que necesita una cola
   propia.

Sin red siguen sin funcionar: la ruleta, revivir la racha y los GIF/videos que no haya visto
antes (salen de Storage).

> "quiero que la web abra sin internet, mínimamente para que puedan hacer el flujo de guardar sus entrenamientos en Registro, y que ya se mande a firebase cuando recuperen la conexión" (2026-10-14)

**Hecho (2026-10-14), lo mínimo que pidió el entrenador:**

1. **Guardar la página** (`web/public/sw.js`): el service worker guarda el HTML, el JS y el CSS
   del build (también los pedazos que se cargan después), los SVG del mapa y los íconos. El HTML
   va red primero (con 5 s de plazo), así que con señal siempre llega el del último deploy; los
   de `/assets/` llevan hash y van caché primero, y al llegar una versión nueva se borran los
   viejos. Ahora se registra en cada carga, no solo al activar los avisos.
2. **Entrar sin red** (`web/src/firebase.ts`): si el token no se puede renovar por falta de
   red y este teléfono ya validó esa sesión antes (`osfit:sesion-validada`), entra con ella y
   Firestore muestra lo guardado. `credencialLista` ya no tumba el arranque sin red.
3. **Cola de entrenamientos** (`web/src/cola.ts`): "Terminar entrenamiento" sin red (o si el
   envío falla por la red) lo guarda en el teléfono y avisa "¡Entrenamiento guardado en tu
   teléfono! 📱 Se enviará solo en cuanto tengas internet."; Registro muestra cuántos esperan.
   Se mandan al abrir, al volver la señal y cada minuto. Reenviar no duplica (el id es el del
   borrador).
4. **La fecha correcta** (`functions/src/registrarSesion.ts`): el envío lleva `fecha` y
   `terminadaEn` del teléfono, y si llega tarde (hasta 7 días) la sesión se guarda con ese día
   y esa hora, no con los de cuando llegó.

Probado en Chromium: recarga sin red servida desde el service worker, y el flujo de Registro sin
red → cola → envío al volver la red. **Falta probar en un teléfono** con una clienta real (modo
avión) la entrada sin red con la sesión guardada.

Sigue sin hacerse: editar o borrar entrenamientos sin red, y que "Tu semana" cuente los que
esperan internet (aparecen cuando llegan al servidor). La primera vez que una clienta abre la
página después del deploy necesita señal para que se guarde.

## 12. Que cada APK diga qué versión es — ✅ HECHO (marcado por el entrenador, 2026-10-20)

**Hecho (2026-10-17):** `versionName` = `AAMMDD.HHMM-commit` (hora de Mazatlán, como la web; con
`+` si se compiló con cambios sin commit) y `versionCode` = minutos desde 2024, que siempre sube
aunque el clon de la sesión sea parcial (`app/build.gradle.kts`). La versión sale al final del
menú ☰ de la app. Pendiente, lo opcional: guardar en Firestore qué versión usa cada teléfono.

> "si agrégalo al backlog"

El 2026-10-13 el papá del entrenador usó la app de entrenador con un APK más viejo y vio cómo
"cambiaban los días de todos". Revisado en Firestore: solo se escribió el "Asignar día" de una
clienta (7:47 am, un minuto después de iniciar sesión desde cero). El resto fue la pantalla de
Clientes recalculando cuando llegaron las asistencias del servidor después de lo que tenía
guardado en el teléfono. No hubo datos dañados.

El problema de fondo: todos los APK dicen `versionCode = 1` y `versionName = "1.0"`
(`app/build.gradle.kts`), así que no hay forma de saber qué versión tiene cada teléfono.

Lo que haría falta:

- Que `versionCode` suba solo en cada compilación (por ejemplo, el número de commits de git) y
  que `versionName` lleve la fecha y el commit corto.
- Mostrar la versión en la app (Ajustes o el menú) para verificarla de un vistazo.
- Opcional: guardar en Firestore qué versión usó cada teléfono al iniciar sesión, para saber
  si alguien sigue con una vieja. Hoy los teléfonos comparten la misma cuenta de entrenador.

## 13. El camino de la Fuerza (camino tipo Duolingo con sus próximos objetivos)

> "también agrega al backlog un camino tipo Duolingo con los siguientes objetivos, calculado con sus pesos máximos"

Idea: en la web de la clienta, un camino vertical de "paradas" como el de Duolingo: las que
ya cumplió, la actual resaltada y las siguientes bloqueadas. Cada parada es un objetivo
concreto ("Press de banca: 42.5 kg × 8") que sale de **sus pesos máximos** registrados.

Lo que ya existe y se puede reusar (`web/src/fuerza.ts`):

- `unoRm` (Epley con tope de 12 reps) estima el máximo de cada serie que guarda en Registro.
- `fuerzaPorMusculo` calcula el nivel de cada músculo con su mejor marca de las últimas 8
  semanas contra los estándares del banco.
- `siguienteRango` ya da **el siguiente objetivo** de un músculo: el peso que tendría que
  mover a sus mismas reps (redondeado a 0.5 kg) o las reps, para subir de rango. El camino
  sería encadenar varios de estos objetivos hacia adelante con `marcaPara`, no solo el próximo.

A decidir en el spec:

- **Qué es cada parada:** un objetivo por ejercicio, por músculo o por rango general. Y
  cuántos pasos entre rango y rango: un rango entero puede ser un salto grande, así que
  convendría partirlo en escalones (por ejemplo +2.5 kg o +1 rep).
- **Qué ejercicios entran:** los de su rutina, los que más registra o los que elija el
  entrenador.
- **Cuándo se cumple una parada:** al registrar en Registro una serie que la alcance. ¿Celebración
  (animación, medalla, aviso al entrenador)?
- **Dónde vive:** pestaña o tarjeta nueva, o dentro de Músculos al tocar un músculo.
- **Sin datos:** qué ve quien todavía no registra pesos (por ejemplo, una primera parada de
  "registra tu primer entrenamiento").
- Que se vea bien en todos los estilos de la web (neón, cómic, pixel, sakura, minimalista,
  halloween).

> "sí, eran los próximos objetivos de cada clienta en cuestión de fuerza, que se llame El camino de la Fuerza"

Nombre decidido (2026-10-14): **El camino de la Fuerza**. Los objetivos son los próximos de
cada clienta en fuerza, calculados con sus pesos máximos.

**Diseño definido (2026-10-15):** `docs/superpowers/specs/2026-10-15-camino-de-la-fuerza-design.md`.
Un camino por músculo con el ejercicio de su mejor marca, doble progresión (8–12 reps, luego
+2.5 kg), todo hasta Élite, tarjeta en Inicio con los músculos del día, celebración en el
resumen y al abrir el camino, y lo cumplido no se pierde (marcas de siempre en el servidor).

## 14. Rear delt en el banco de ejercicios — ✅ HECHO (2026-10-14)

> "me falta el rear dealt en el banco de ejercicios, agrégalo al backlog"

Lo que ya hay en el banco (`functions/semilla/ejercicios.json`, 108 ejercicios):

- **Pájaros** (`pajaros`), la versión con mancuernas, grupo hombro. Tiene los alias "deltoides
  posterior", "vuelos posteriores", "reverse fly"… pero **no** "rear delt", así que una rutina
  que diga "rear delt" no se liga con él.
- **Face pull** (`face-pull`), que también trabaja el deltoide posterior.

Lo que falta:

1. **Alias "rear delt"** (y "rear delts", "rear delt fly") en `pajaros`, o en el nuevo de máquina
   si el entrenador lo usa con ese nombre.
2. **Ejercicios nuevos**, si los usa en el gimnasio:
   - Rear delt en máquina (pec deck invertido / "reverse pec deck").
   - Rear delt en polea (cruce de poleas invertido).
3. Para cada nuevo: GIF/WebP del dataset de Gym visual (`cargarBancoEjercicios.mjs`), video con
   el "camino 1" (punto 10), músculos (`hombro` 1, `infraespinoso` y `trapecio` 0.5, como
   `pajaros`), grupo `hombro` y estándares de fuerza (`docs/estandares-fuerza/`).
4. Agregarlo en la app a **Ejercicios por grupo → Hombro** si debe salir en el grid de Registro.

Nota: el mapa muscular tiene un solo `hombro` (no separa deltoide anterior, lateral y
posterior), así que el rear delt pinta el hombro completo, igual que hoy los Pájaros.

Duda para el entrenador: ¿cuál de los dos le falta (máquina, polea o ambos) o basta con que
"rear delt" encuentre a los Pájaros?

**Hecho (2026-10-14):** el entrenador eligió la de máquina, GIF 0602 de Gym visual (*lever seated
reverse fly*). Quedó como `rear-delt-maquina`, con los alias "rear delt" (los Pájaros se quedan
como estaban), estándares = militar × 0.75, video HD del camino 1 y en Ejercicios por grupo →
Hombro después de los Pájaros. La de polea no hizo falta.

## 15. Lo que salió al estrenar Registro con clientas reales (2026-10-13) — ✅ HECHO (marcado por el entrenador, 2026-10-20)

Primer día de Registro (que cada clienta anote sus pesos) con clientas reales. Notas del
entrenador, tal cual:

> "seleccionar peso en el registro cuando se pique" · "indicador de bajar la barrita en músculos no sirve" · "rear delt no está en el banco" · "botón de descartar muy cerca del guardar" · "pantorrilla prensa" · "prensa máquina dos piernas no está" · "maquina patada" · "copa con cuerda de frente" · "tríceps fondos" · "metieron los ejercicios antes q el peso"

### Errores y cambios de la web

1. ✅ **HECHO (2026-10-14).** ~~**Al tocar el campo de peso, que se seleccione lo que ya tiene escrito.** Así se teclea el
   peso nuevo encima en vez de borrar a mano. Son los `<input>` de reps y peso de
   `ui/registro.ts` (~línea 334–341): seleccionar el contenido al enfocarlos. Probablemente
   también en reps. Ojo con iOS: `select()` en el `focus` a veces no pega y hay que hacerlo en
   el `pointerup` o con `setSelectionRange`.~~
   *Hecho:* un `focusin` en `conectarRegistro` selecciona peso y reps con `setSelectionRange`, y
   lo repite tras un `setTimeout` para que el toque de iOS no lo deshaga.
2. ✅ **HECHO (2026-10-14).** ~~**La barrita de la hoja de detalle en Músculos no hace nada.** Al tocar un músculo sube una
   hoja desde abajo con una barrita arriba (`.hoja-asa` en `ui/mapaMuscular.ts`, ~línea 223).
   Esa barrita invita a jalar la hoja hacia abajo para cerrarla, pero es solo de adorno: hoy
   solo cierra el ✕. Que deslizar hacia abajo la cierre, o quitar la barrita.~~
   *Hecho:* jalar la barrita hacia abajo cierra la hoja (`ui/deslizarHoja.ts`). La hoja sigue al
   dedo; al soltar se cierra si bajó 80 px o fue un tirón rápido, y si no regresa a su lugar. El
   gesto se toma solo en la zona de la barrita, para que desplazar el contenido de la hoja no la
   cierre. El ✕ sigue igual.
3. ✅ **HECHO (2026-10-14).** ~~**"Descartar entrenamiento" está muy pegado a "Terminar entrenamiento".** En
   `ui/registro.ts` (~línea 459–460) van uno debajo del otro. Separarlo bien (más espacio,
   otro lugar o menos peso visual) para que nadie lo toque sin querer. Ya pide confirmación
   si hay ejercicios anotados, pero el susto queda.~~
   *Hecho:* ahora dice **"Eliminar entrenamiento"** y va hasta abajo, después del crédito de Gym
   visual, con 40 px de separación (`.registro-eliminar`). La confirmación sigue igual.
4. **El mapa de Músculos no se pintó (aunque ya había registrado y puesto su peso).**

   > "primero anotó toda su rutina y después ingresó el apartado de su peso corporal en los músculos, por lo que el dibujo no se pintó"

   Revisado con los datos reales (2026-10-14): **el orden no es la causa.** El mapa se calcula
   cada vez con el peso actual y todas sus sesiones (`fuerzaDelCliente` en `ventanas.ts` →
   `fuerzaPorMusculo`), así que poner el peso después sí cuenta lo ya registrado. Con sus
   datos, el cálculo de la propia web da **solo tríceps** (nivel 4.6, Avanzado). Lo que pasó:
   - Su ejercicio principal fue **press de pecho en máquina** (`press-pecho-maquina`), que **no
     tiene estándares de fuerza** en el banco: no cuenta para nada, y pecho y hombro se quedan
     en gris.
   - El tríceps sí se pinta, pero **solo se ve de espalda**. De frente, que es como abre el
     mapa, no había nada de color.

   Qué hacer:
   - **Ponerles estándares** a los 3 ejercicios del banco que no tienen:
     `press-pecho-maquina`, `press-militar-maquina` y `dominadas-asistidas`
     (`docs/estandares-fuerza/`, `cargarEstandares.mjs`). Ese día los usaron 3 clientas.
     *Propuestos (2026-10-14) los de las dos máquinas:* press de pecho = banca × 0.90 y press
     militar = militar × 0.95 (en `proponer.py`). **Cargados a Firestore (2026-10-14).** Dominadas asistidas
     sigue sin estándar a propósito (más peso = más ayuda).
   - **Que se note que hay color del otro lado**: si de frente no hay nada pintado pero de
     espalda sí, abrir directo de espalda o mostrar una pista ("tu tríceps está pintado, gira
     el cuerpo").

   Además, en los datos de ese día se vio:
   - ❌ **NO SE HARÁ (decisión del entrenador, 2026-10-14).** ~~**Pesos que parecen libras** (22.7, 13.6, 31.8, 40.9 = 50, 30, 70, 90 lb) en máquinas y
     poleas. Revisar si las máquinas del gimnasio marcan en libras y si conviene un selector
     kg/lb (relacionado con "Barras | Kg" en Registro).~~
     Las máquinas del gimnasio traen los dos lados: libras a la izquierda (de 10 en 10) y kg a
     la derecha (de 4.5 en 4.5). Todo se queda en kg, sin selector; el entrenador les avisa a
     sus clientes que siempre anoten el lado de kg.
   - **Patada de glúteo con liga** es de tipo "corporal" (cuenta reps), pero le anotaron peso:
     ese peso se ignora. Si la hacen en máquina con peso, es el ejercicio nuevo de la tabla.
   - ✅ **HECHO (2026-10-14).** ~~**Reps que parecen error de dedo** (una serie de 86 reps). Avisar o pedir confirmación
     arriba de, por ejemplo, 50 reps.~~
     El entrenador lo bajó a **más de 20**. Al soltar el campo de reps (en cuanto pierde el
     foco) sale un aviso: "¿Estás seguro que hiciste 25 reps? No es que desconfíe de ti o algo,
     pero son muchas." con **"No, me equivoqué"** (regresa al campo con el número seleccionado)
     y **"Sí, continuar"** (no vuelve a preguntar por ese número en esa serie). No sale en los
     ejercicios de tiempo, donde el campo son segundos. `repsDudosas` en `web/src/registro.ts`
     y `avisoReps` en `web/src/ui/registro.ts`.

### Ejercicios que no encontraron en el banco

Revisado contra `functions/semilla/ejercicios.json` (108 ejercicios):

| Lo que buscaron | Qué hay hoy | Qué falta |
|---|---|---|
| Rear delt | `pajaros` (con mancuernas), sin el alias "rear delt" | ✅ **Dado de alta (2026-10-14)**: `rear-delt-maquina` (GIF 0602 de Gym visual, pec deck invertido; estándares = militar × 0.75), con los alias "rear delt". Con video HD (camino 1) y en Ejercicios por grupo → Hombro después de los Pájaros. Ver **punto 14**. |
| Pantorrilla en prensa | Solo `pantorrilla-de-pie` y `pantorrilla-sentado` | ✅ **Dado de alta (2026-10-14)**: `pantorrilla-prensa` (GIF 2289 de Gym visual; estándares = pantorrilla × 1.10). Con video HD (camino 1); sale en Pantorrilla porque ese grupo no está configurado en la app. |
| Prensa en máquina a dos piernas | `prensa` (45°/inclinada) y `prensa-horizontal-una-pierna` | ⏸️ **Pendiente, para después**: no hay una igual en Gym visual; hay que recrearla. Ver **punto 20**. |
| Patada en máquina | `patada-gluteo-polea` y `patada-gluteo-liga` | ✅ **Dado de alta (2026-10-14)**: `patada-gluteo-maquina` (GIF 2286 de Gym visual, estándares = abductor × 0.80), en Ejercicios por grupo → Glúteo después de la de liga. |
| Copa con cuerda de frente | `extension-triceps-trasnuca-polea` (sobre la cabeza con cuerda) y `extension-triceps-mancuerna` (alias "copa") | ✅ **Dado de alta (2026-10-14)**: era a un brazo, de pie, con la polea baja. `copa-polea-un-brazo` (GIF 1727 de Gym visual; estándares = tríceps × 0.40), alias "copa con cuerda de frente", "copa con cuerda" y "copa en polea". Con video HD (camino 1) y en Ejercicios por grupo → Tríceps después de la trasnuca en polea. |
| Tríceps fondos | `fondos-banco` (alias "fondos de triceps") y `fondos-pecho` | ✅ **Dado de alta (2026-10-14)**: era en paralelas. `fondos-triceps` (GIF 0814 de Gym visual, corporal; estándares = los de fondos para pecho), alias "triceps fondos" y "fondos triceps". "fondos de triceps" sigue en Fondos en banco para no cambiar rutinas que ya lo usan. Con video HD (camino 1) y al final de Ejercicios por grupo → Tríceps. |

Para cada ejercicio nuevo: GIF/WebP del dataset de Gym visual (`cargarBancoEjercicios.mjs`),
video con el "camino 1" (punto 10), músculos, grupo, estándares de fuerza
(`docs/estandares-fuerza/`) y agregarlo en la app a **Ejercicios por grupo** para que salga en
el grid de Registro.

~~Dudas para el entrenador: qué ejercicio es exactamente "copa con cuerda de frente" y "tríceps
fondos" (punto de la tabla).~~ Resueltas el 2026-10-14 con fotos del entrenador.

## 16. Fuerza ajustada por edad — ✅ HECHO (2026-10-14)

> "no es lo mismo alguien de 23 años que pese 87 kg que alguien de 52 como lo es Jaime que pese 87 kg" · "impleméntalo con año de nacimiento"

- **App:** "Edad" pasa a **"Año de nacimiento"** en Editar cliente (`Cliente.anioNacimiento`;
  muestra la edad calculada y valida el año). `edad` queda obsoleto: nunca se llenó.
- **Web:** `factorEdad` en `web/src/fuerza.ts` multiplica la marca antes de compararla con los
  estándares. Aproximado a los coeficientes de veteranos y juveniles del powerlifting: × 1 de
  23 a 40, × 1.13 a los 50, × 1.31 a los 60; × 1.13 a los 16. El "siguiente objetivo" también
  lo considera. **La página no menciona el ajuste por edad en ningún lado** (decisión del
  entrenador, 2026-10-14).
- Sin año de nacimiento no se ajusta nada. Falta capturarlo en la app para cada cliente.

## 17. Fuerza corregida por peso corporal — ✅ HECHO (2026-10-14)

> "si son gorditos, flaquitos o en forma sirve?"

Dividir el 1RM entre el peso castiga a los pesados: con el doble de peso se espera ~1.6 veces
la fuerza, no el doble (el área del músculo crece más lento que el volumen). `factorPeso` en
`web/src/fuerza.ts` multiplica `1RM ÷ peso` por `(peso ÷ referencia)^⅓`, la idea de
Wilks/DOTS. Referencia 75 kg ellos y 60 kg ellas (ahí no cambia nada); topes × 0.85 y × 1.25;
solo en los de peso, no en los corporales. Se combina con la edad (punto 16). Como la edad,
**no se menciona en la página**.

Pendiente relacionado: el peso real de cada máquina (cuánto pesa una barra, libras, poleas
con ventaja) distorsiona más que cualquier factor. Falta poder configurarlo por máquina en la app.

## 18. % de grasa corporal — ✅ HECHO (2026-10-14)

> "agrégalo a la app de entrenador como un dato más y agrega lo de multiplicarlo y ajustarlo"

- **App:** "% de grasa" en Editar cliente (`porcentajeGrasa`, 3 a 60) con la fecha de la
  medición (`grasaFecha`), que se pone sola al cambiar el porcentaje. Abajo dice cuándo se midió.
- **Web:** `pesoParaFuerza` en `web/src/fuerza.ts`. Con una medición, la fuerza se mide contra el peso que tendría con el % de grasa típico (20 % ellos, 28 % ellas) y
  su misma masa magra: a quien tiene mucha grasa se le compara con menos peso. Después se
  aplican la corrección por peso (punto 17) y la de edad (16). **No se menciona en la página.**
- **La medición no caduca** (decisión del entrenador, 2026-10-14): vale la última capturada.
- Ojo: con esto, bajar grasa sin ganar fuerza ya no sube el nivel (antes sí, porque pesaba
  menos). Medir siempre con el mismo aparato y en las mismas condiciones.

## 20. Prensa sentado a dos piernas: recrear la animación para cuádriceps — ✅ HECHO (marcado por el entrenador, 2026-10-20)

> "la prensa esa la dejaremos para después, déjala en el backlog" (2026-10-14)

Es la "prensa máquina dos piernas" del punto 15: la de placas, sentado, empujando con las dos
piernas (foto de referencia del entrenador: asiento con respaldo inclinado, plataforma vertical
y torre de placas atrás). En Gym visual no hay una igual:

- **1385** (*lever seated squat calf raise on leg press machine*) es la misma máquina y el mismo
  movimiento de rodilla, pero es para **pantorrilla**: en la pose A apoya solo la punta del pie
  con el talón al aire, y la pantorrilla está en rojo. El entrenador pidió usarla como base y
  recrearla para cuádriceps.
- 2287 (prensa de discos, alternando piernas) y 2611 (la horizontal a una pierna, que ya usamos)
  se descartaron.

Lo que se probó (2026-10-14), con las poses escaladas ×4 del camino 1:

- **Pasar la pantorrilla a gris** (solo el cuádriceps en rojo): **sale limpio**, con una máscara
  por pose sobre los píxeles rojos de la pierna de abajo.
- **Apoyar el pie completo en la pose A** girando la pierna desde la rodilla (~15°) y el pie desde
  el tobillo (~23°), rellenando el hueco con `cv2.inpaint`: **no sirve**, queda un corte en la
  rodilla y manchas en la máquina que en el video HD se notan. En la pose B el pie ya está casi
  plano.

Opciones para terminarla:

1. Editar las dos poses con IA (por ejemplo en Canva) pidiendo el pie completo en la
   plataforma. Ojo: es subir animaciones de Gym visual a un servicio externo con la licencia en
   trámite (`docs/licencias/GymVisual.md`), y la IA puede no dejar las dos poses iguales.
2. Usarla solo con la pantorrilla en gris (el pie sigue en punta).
3. Redibujar el pie y la pierna a mano, cuadro por cuadro.

Al darla de alta: id tipo `prensa-sentado`, grupo `cuadriceps`, músculos `cuadriceps` 1 y
`gluteo` 0.5, estándares = prensa × algo menos de 1, y pasarle los alias "prensa horizontal" y
"prensa sentado", que hoy apuntan a `prensa-horizontal-una-pierna`. Como la animación sería
nuestra y no del dataset, la carga del banco (`cargarBancoEjercicios.mjs`, que baja por
`gifOrigen`) necesitaría aceptar un GIF local.

## 21. Asistencia automática al iniciar un entrenamiento en Registro — ✅ HECHO (2026-10-14)

> "quiero que agregues que, cuando un cliente inicie un entrenamiento en Registro, automáticamente se marque su asistencia de ese día y se me refleje en mi app de entrenador" (2026-10-14)

Al tocar **"Iniciar entrenamiento"** (uno nuevo, no al editar uno pasado), la página llama a la
función `marcarAsistencia` (`functions/src/asistenciaWeb.ts`) sin hacer esperar a la clienta.
Escribe en `asistencias` lo mismo que la app al marcar: `asistio`, el día de la rutina que hizo
y su variación, así que el entrenador la ve en Tomar asistencia y la rutina avanza igual que si
la hubiera marcado él. También refresca en la ficha el trío que lee la web (`ultimoDia`…), como
`SincronizadorDiaWeb` en la app.

- **El día y la variación los calcula el servidor**, con las mismas reglas que la web
  (`interpretar` de `web/src/dia.ts` y `variacionQueToca` de `web/src/variacion.ts`, copiadas
  como gemelos): son los que la web le muestra como "Hoy te toca…".
- **Si el entrenador ya la marcó, no se toca.** Si estaba como falta, pasa a asistencia (como el
  cronómetro de la app). Su botón "Guardar" de Tomar asistencia solo marca "Faltó" a quien no
  tiene registro, así que no la pisa.
- **Sin internet:** la asistencia se marca cuando llega el entrenamiento (`registrarSesion`
  llama a la misma función con la fecha del entrenamiento). Uno mandado tarde de un día ya
  superado, o anterior a un día asignado a mano, se marca sin día para no mover la rutina.
- Fin de semana, sin rutina o descanso del ciclo: asistencia sin día de rutina.
- No inicia el cronómetro de la app (hora de llegada y salida).
- **Eliminar el entrenamiento no quita la asistencia:** ya estaba en el gimnasio.
- El documento lleva `marcadaDesde: "registro"`, para saber de dónde salió; la app lo ignora.


## 22. Estadísticas: progresión por músculo o por ejercicio — ✅ HECHO (2026-10-20)

**Hecho (2026-10-20):** ventana **Estadísticas** en el menú ☰. Spec:
`docs/superpowers/specs/2026-10-20-estadisticas-design.md`. El entrenador eligió entre cuatro
maquetas la "A" (tarjetas arriba) con el selector de tarjeta + hoja con buscador.

- **Todo el historial:** al abrir la ventana se escucha toda la colección de sesiones
  (`observarHistorial`); las demás pantallas siguen con las últimas 60. Las 8 semanas del rango
  de Músculos **no cambian** (decisión del entrenador).
- **Ejercicio:** tarjetas con 1RM estimado (y cuánto subió en 30 días), mejor serie, kg
  levantados en toda su historia, veces, reps totales y peso máximo (corporales y de tiempo con
  las suyas); gráfica con dos apartados, **1RM** y **Sesiones** (la serie más pesada de cada día,
  tal cual); y la lista de sus sesiones.
- **Músculo:** su rango actual y lo que le falta para el siguiente, la gráfica de su nivel con
  las franjas de cada rango y sus ejercicios.
- Tocar o arrastrar sobre la gráfica muestra la fecha y la serie de cada punto.


> "agregar un nuevo apartado de estadísticas en el menú de la derecha arriba, ahí debes poder escoger o un músculo o un ejercicio, y te debe de aparecer tu progresión en una gráfica, así como un par de cards y datos básicos de cada ejercicio que selecciones o músculo" (2026-10-19)

En la web de la clienta, una ventana nueva **Estadísticas** en el menú ☰ (arriba a la derecha),
junto a Ranking, Medallas y Logros personales (`VENTANAS` en `web/src/ventanas.ts`, grupo
`principal`).

Qué debe tener:

- **Un selector arriba:** elegir **un músculo** o **un ejercicio**. Los ejercicios, los que ya
  registró (no todo el banco), quizá agrupados por músculo y con buscador como en Registro.
- **Una gráfica de su progresión** en el tiempo con lo que guardó en Registro.
- **Un par de tarjetas con datos básicos** del músculo o ejercicio elegido.

Lo que ya existe y se puede reusar:

- Las sesiones de Registro (`clientes/{cid}/sesiones`), con sus series de peso y reps. Ojo: la
  web solo escucha las últimas **60** (`datos.ts`, unos tres meses). Para una progresión más
  larga habría que pedir más o guardar un resumen por ejercicio en el servidor (el camino de la
  Fuerza, punto 13, ya guarda marcas de siempre).
- `web/src/fuerza.ts`: `unoRm` (1RM estimado por Epley) para la línea de un ejercicio, y
  `fuerzaPorMusculo` / `nivelDe` / `rangoDe` para el nivel y el rango de un músculo.
- La unidad de cada ejercicio (barras o kg, `web/src/barras.ts`): la gráfica y las tarjetas
  deben mostrarla igual que Registro.

A decidir en el spec:

- **Qué se grafica.** Ejercicio: 1RM estimado, peso máximo por sesión o volumen
  (peso × reps). Músculo: su nivel de fuerza o el volumen semanal de todos sus ejercicios.
  Rango de tiempo (4 semanas, 3 meses, todo).
- **Qué tarjetas.** Ideas: mejor marca y fecha, 1RM estimado actual, cambio contra hace un mes
  (+x kg / +x %), veces que lo ha hecho, última vez, series y reps totales; para un músculo, su
  rango actual y cuánto falta para el siguiente (`siguienteRango`), y sus ejercicios más
  hechos.
- **Corporales y de tiempo** (lagartijas, plancha): graficar reps o segundos en vez de peso.
- **Sin datos:** qué ve quien todavía no registra ese ejercicio o músculo.
- **La gráfica:** dibujada a mano en SVG (como el mapa muscular) o con una librería; que se vea
  bien en todos los estilos de la web (neón, cómic, pixel, sakura, minimalista, halloween) y en
  el teléfono.
- Si también va en la app del entrenador para ver la de cada clienta (ya hay
  `EstadisticasScreen.kt`, que es de asistencia).

## 23. Modo sin datos en Ajustes — ✅ HECHO (marcado por el entrenador, 2026-10-20)

> "quiero que haya un botón para activar el modo offline desde los ajustes, para cuando eso este activo no se usen datos, cuando detecte internet de wifi, que sugiera cambiarlo de nuevo" (2026-10-20)

En la web de la clienta, **Ajustes → Datos móviles → Modo sin datos** (un interruptor). Se
guarda en el teléfono. Con el modo puesto la página se porta como sin señal (punto 11) y no
sale a internet:

- **Firestore con la red apagada** (`disableNetwork`): las pantallas muestran lo guardado en el
  teléfono. Al apagar el modo se renueva la credencial y Firestore pide solo lo que cambió.
- **Las funciones no se llaman** (`llamable` en `web/src/acciones.ts`): fallan al instante como
  sin red. Si fue un toque de la clienta (ruleta, ranking, Amigos, revivir, editar o borrar un
  entrenamiento, su peso) sale una franja "Esto necesita internet…" con **Desactivar**.
- **Registro:** "Terminar entrenamiento" lo deja en la cola del teléfono y se manda al apagar el
  modo. Los mensajes dicen "cuando desactives el modo sin datos". La tarjeta grande muestra el
  GIF, no el video. Al terminar (en Registro o en el modo guiado) sale además una ventana:
  "Tu entrenamiento quedó guardado en tu teléfono… Para mandarlo al servidor se necesita
  conexión a internet. Te recomendamos que, cuando tengas conexión, quites el modo sin datos en
  Ajustes", con **Entendido** y **Ya tengo internet: quitar el modo** (pedido del entrenador,
  2026-10-20).
- **El service worker** (`web/public/sw.js`) es la red de seguridad: con el modo no deja salir
  ningún pedido y contesta solo con lo guardado. Se entera por un caché (`osfit-ajustes`) y por
  mensaje, porque se apaga solo y pierde la memoria. Probado en Chromium: la página recarga
  desde el caché, Firestore, las funciones y `/version.json` quedan bloqueados (también después
  de reiniciar el service worker) y al apagarlo todo vuelve.
- Ni se pregunta por versión nueva ni se vuelve a registrar el service worker.
- **Pastilla "✈️ Sin datos"** junto al ☰ mientras está puesto (tocarla abre Ajustes), para que
  no parezca que la página se trabó.
- **Wi-Fi:** al detectar Wi-Fi sale la franja "📶 Estás en Wi-Fi. ¿Desactivar el modo sin
  datos?". Con "✕" no insiste hasta que vuelva a entrar a un Wi-Fi. **Solo funciona en
  Android/Chrome**: Safari y los navegadores de iPhone no dicen el tipo de conexión
  (`navigator.connection`), y Ajustes le avisa que ahí lo desactive ella.
- **Fuentes del estilo:** se guardan al verlas con señal (`osfit-medios-v1`), así el estilo se
  ve igual sin datos.
- **Todos los GIF al prenderlo** (entrenador, 2026-10-20): el service worker solo guardaba los GIF
  que se habían mostrado con internet, así que al cerrar y abrir la página sin datos faltaban los
  demás. Ahora, al prender el interruptor, primero se bajan los que falten (`guardarFaltantes`:
  121 GIF, 3.8 MB, ~10 s) con el avance en Ajustes ("Guardando los ejercicios… 80 de 121") y
  luego se corta la red. Si alguno falla, se avisa. Probado en producción: después de cerrar y
  abrir el navegador con el modo puesto, se ven los 121. **Arreglo (mismo día):** en el teléfono del entrenador
  fallaron 115 de 121. Esos GIF estaban en el caché HTTP del navegador desde antes de que el
  bucket tuviera CORS (sin `Access-Control-Allow-Origin` ni `Vary: Origin`, vigentes 30 días), y
  el navegador contestaba el pedido CORS con esa copia y lo bloqueaba. Ahora se piden con
  `cache: "reload"` (la descarga y el service worker cuando no tiene copia). Reproducido con un
  servidor que imita a Storage antes y después de CORS: falla como estaba y pasa con el arreglo.

Pendiente:

- ✅ **HECHO (2026-10-20).** ~~**GIF de los ejercicios sin datos.**~~ El bucket ya tiene CORS
  (`storage.cors.json` en la raíz: `GET`/`HEAD` desde `osfit-cccfe.web.app` y
  `osfit-cccfe.firebaseapp.com`), así que el service worker guarda cada GIF e imagen de Storage
  al verlos con señal y sin datos se ven los que ya vio. Antes no se podía: sin CORS habría que
  guardarlos opacos, que inflan la cuota del sitio y el navegador podría borrar el caché de
  Firestore. Para cambiarla, editar el archivo y aplicarlo con `gsutil cors set storage.cors.json
  gs://osfit-cccfe.firebasestorage.app` (o `setCorsConfiguration` de `@google-cloud/storage`). Si se
  agrega un dominio propio a la web, va también ahí.
- Probarlo en un teléfono Android con Wi-Fi y datos, y en un iPhone.

## 24. Cerrar solo un entrenamiento que lleva más de 3 horas abierto — ✅ HECHO (2026-10-20)

> "has algun trigger o algo que haga que cuando un entrenamiento este abierto por mas de 3 horas, automaticamente lo cierre y lo mande" (2026-10-20)

Un entrenamiento en curso vive **solo en el teléfono** (el borrador de Registro en
`localStorage`); el servidor no sabe que existe hasta que se termina, así que un trigger del
servidor no puede cerrarlo. Decisiones del entrenador:

- **Lo revisa el teléfono** (`revisarCierreAutomatico` en `main.ts`): al abrir la página, al
  volver a ella y cada minuto. Si la clienta no vuelve a abrir la página, se cierra la próxima
  vez que la abra.
- **A las 3 horas de iniciado** (`HORAS_CIERRE`), en Registro o en el modo guiado. Una corrección
  de un entrenamiento pasado no se cierra sola.
- **Termina a la hora de su última anotación** (el borrador guarda `anotado` al escribir una
  serie); si no anotó nada, a las 3 horas justas.
- **Se manda solo lo completo** (`soloCompletas`): las series y bajadas a medio llenar se
  descartan. Sin ninguna serie completa, el entrenamiento se descarta sin mandar nada.
- Va por la cola (`cola.ts`), así que sin internet o con el modo sin datos se manda después.
  Registro le avisa: "⏰ Tu entrenamiento llevaba más de 3 horas abierto: lo cerramos solo…".

## 25. Registrar cardio — ✅ HECHO (2026-10-20)

> "quiero agregar un apartado para que registren su cardio tambien, que aparezcan las opciones (en que hiciste cardio? y aparezca una caminadora, escaladora, eliptica, bicicleta" (2026-10-20)

Spec: `docs/superpowers/specs/2026-10-20-cardio-design.md`. Va **solo dentro de un
entrenamiento**: "🏃 Agregar cardio" → "¿En qué hiciste cardio?" (con flecha de atrás) con
caminadora, escaladora, elíptica y bicicleta → se agrega como un ejercicio más, cuya tarjeta pide
minutos (obligatorio), inclinación (caminadora y elíptica) y velocidad en vez de series. Primero se
hizo como botón aparte en Registro, con cardio guardado solo o pegado al entrenamiento del día; el
entrenador lo cambió el mismo día.

- Tipo nuevo `cardio` en el banco: una sola serie con `reps` = minutos, más `inclinacion` y
  `velocidad`. `registrarSesion` lo valida.
- "Tu semana" suma los minutos de cardio; Estadísticas muestra minutos totales, sesión más larga,
  velocidad máxima y los minutos por día.

## 26. Calendario de la app: contra los clientes de ese día y sin los de a distancia — ✅ HECHO (2026-10-21)

> "en mi app de entrenador, no se toma en cuenta cuanta gente habia a la hora de pintar el calendario, ademas, no se debe tomar en cuenta la gente que entrena a distancia para esa metrica" (2026-10-21)

El color de cada día era "fueron ÷ clientes activos de hoy", así que los días viejos salían en
rojo (había menos clientes entonces) y contaban los que entrenan a distancia. Ahora
(`domain/AsistenciaCalendario.kt`, con pruebas):

- **Contra los clientes que había ese día.** No se guarda la fecha de baja y la de ingreso solo
  la tienen 6 de 14, así que cada cliente cuenta desde su ingreso o su primera asistencia (lo que
  sea antes) y, si ya está inactivo, hasta su último registro. Uno activo sin nada cuenta desde hoy.
- **Sin los de a distancia** (`entrenaADistancia`), ni en el total ni en los que fueron.
- Los umbrales siguen igual (verde ≥ 65 %, amarillo ≥ 35 %).

Con los datos reales, 29 de 49 días cambian de color, todos hacia arriba (p. ej. 26 de agosto:
6/14 amarillo → 9/9 verde).

## 27. Juntar a los que entrenan a distancia en la lista de Clientes — ✅ HECHO (2026-10-21)

> "quiero poder juntar a los clientes que entrenan a distancia y poder como comprimirlos para que no me aparezcan en mi pestaña principal de entrenador" (2026-10-21)

En la pestaña Clientes de la app, los activos que entrenan a distancia (`entrenaADistancia`) van
en un renglón plegable **"🌐 A distancia · N"**, cerrado por defecto, después de los presenciales
y antes de los inactivos. Tocarlo los muestra u oculta. Un inactivo va con los inactivos aunque
sea a distancia. La separación vive en `domain/ListaClientes.kt`, con pruebas.

## 28. El entrenamiento guiado, solo para quien entrena a distancia — ✅ HECHO (2026-10-21)

> "quiero que el modo guiado, el botón para acceder a el, solo le aparezca a las personas que estén marcadas en la app de entrenador como \"Entrena a distancia\"" (2026-10-21)

En Inicio de la web, el botón "▶ Empezar entrenamiento guiado" (y "Continuar entrenamiento")
de la tarjeta del día solo sale si la clienta tiene `entrenaADistancia`. Las demás siguen
registrando en Registro, que también continúa un entrenamiento abierto. El interruptor de la
app lo explica: "ve el entrenamiento guiado" / "no ve el entrenamiento guiado".


## 29. Monedas del Arcade y "Mi espacio" (un lugar propio que se mejora y otros visitan)

> **Estado de Mi espacio (2026-12-08): inactivo.** Fue una idea que probablemente no se publique.
> El código se queda como está, apagado para las clientas: solo lo ve quien tiene `pruebasEspacio`
> en su perfil, y el servidor rechaza a las demás. No se le hacen arreglos (por ejemplo, el emoji de
> moneda que en iPhones viejos sale como cuadrito sigue ahí). Si se retoma, revisar eso primero.

> "crear un entorno, un apartado nuevo, donde tengas tu espacio, como tu gimnasio o tu casa. Que por llegar al primer lugar en cualquier juego del arcade te dé una moneda, y por mantener el primer lugar por 24 horas otra moneda, y por diferentes cosas. Con las monedas puedas comprar cosas para mejorar tu lugar, y que los demás miembros de la comunidad puedan visitar tu lugar. Lo primero, la acumulación de monedas." (2026-11-25)

Se hace por fases. Cada una se prueba y se publica sola.

**Orden decidido (2026-11-25):** primero la base de **Mi espacio** (fase 2), visible solo para la
cuenta del entrenador mientras se prueba; las **Monedas** (fase 1) quedan definidas abajo y se
implementan después.

| Fase | Qué agrega | Qué ve la clienta |
|---|---|---|
| 1. Monedas | Ganar monedas por el Arcade y por entrenar, pedirlas y regalarlas | Su saldo, su historial, cómo ganar más y avisos de "¡Ganaste monedas!" |
| 2. Mi espacio | Su lugar propio: un gimnasio sencillo, vacío al inicio | Una sección nueva con su espacio |
| 3. Tienda | Comprar objetos de Mi espacio, decoraciones del nombre y avatares de los juegos | Catálogo, precios, su espacio y su nombre mejorando |
| 4. Visitas | Ver los espacios de los demás | Entrar al espacio de otra persona desde el Ranking o el Arcade |
| 5. Más formas de ganar | Otras que se definan (logros, retos…) | Más maneras de juntar monedas |

### Decisión 2026-12-06: economía de las monedas del Arcade (reemplaza el reparto diario)

> "quiero que el arcade pese, pero quizá el doble que el gym [...] que los marcadores de los juegos
> se dividan en dos, el histórico [...] y uno semanal [...] que cada semana esos 3 primeros lugares
> les dé una recompensa" (2026-12-06)

- **Mi espacio queda en pausa:** no se toca ni cuenta para la economía. Las monedas son las de la
  cartera del Arcade (`tiendaArcade/{id}.monedas`).
- **Tabla semanal en cada juego**, además de los Récords de siempre. Se reinicia cada lunes a las
  00:00 de Mazatlán; cuenta tu mejor partida de la semana. Arranca el **lunes 2026-12-07**.
- **Premios por juego, cada semana:** 1º = 10, 2º = 6, 3º = 3 monedas; **4º y 5º = 1 vida extra**
  cada uno (2026-12-06). **Empate: el premio completo a todos
  los empatados.** Tope teórico de una persona: 4 juegos × 10 × 4 semanas = 160 al mes (el doble de
  lo que da el gym con asistencia perfecta, ~74-82).
- **El Arcade es para todos:** los premios no dependen de ir al gym.
- **Cofre:** al cerrar la semana, el premio (monedas y vidas) se entrega en un cofre la siguiente vez que abra el
  Arcade (animación de monedas), **sin fecha límite**. Aviso: "Quedaste 1º en X esta semana".
- **El gym:** 1 por entrenamiento, 3 por semana sin faltas y **20 por mes sin faltas** (bajó de 50,
  2026-12-06). Con asistencia perfecta da ~44-52 al mes.
- **Las faltas revividas protegen** (2026-12-06): una falta revivida con un comodín (el del mes o
  el de la tienda) o con la ruleta no rompe la racha de poderes de las mascotas ni la semana o el
  mes sin faltas. Ya está en `functions/src/rachaPoderes.ts`.
- **Comodines del mes: 1 para todos** (2026-12-06; antes 3, o 4 con la llama azul). Desde el
  lunes 2026-12-07, aunque ya se hayan gastado en diciembre. La llama azul (racha de 30) se queda
  como insignia pero ya no da comodín extra. La ruleta se queda igual (70%, y perderla quita el
  comodín del mes siguiente). Los demás se compran en la tienda. Toca `web/src/cupo.ts`,
  `functions/src/jugarRuleta.ts`, `CupoRevivesCalculator` en Kotlin (requiere publicar la app de
  Android) y el texto de `web/src/ui/avisoReviveExtra.ts`.
- **La tienda del Arcade se abre a todos** el lunes 2026-12-07 (Tienda, Robos, mascotas y tablas
  semanales), para que se puedan comprar comodines.
- **Precios:** banner 10, vida 3, comodín 10, mascota 50. Robo = mitad + 1: banner 6, vida 2,
  comodín 6, mascota 26.

### Fase 1 — Monedas (después de la base de Mi espacio)

> "prefiero que cada 24 horas, el 3er lugar de cualquier juego gane 1 moneda, el 2do lugar gane 2
> monedas y el 1er lugar gane 3 monedas cada 24h, el cronometro me agrada, debera poder ser
> seleccionable el contador de monedas [...] 1 entrenamiento completado dara 1 moneda, 1 semana
> completa sin ninguna falta [...] dara 3 monedas y 1 mes sin ninguna falta dara 50 monedas [...]
> añadelo a la idea, aun no la ejecutaremos" (2026-11-27)

Las reglas del 2026-11-25 (5 monedas al llegar al 1er lugar, 1 por cada 24 h como campeón y la
moneda de bienvenida) **quedan reemplazadas** por estas, decididas por el entrenador el
2026-11-27. Aún no se implementa.

#### Cómo se ganan

| Acción | Monedas |
|---|---|
| 1er lugar de cualquier juego del Arcade, cada 24 h | 3 |
| 2º lugar, cada 24 h | 2 |
| 3er lugar, cada 24 h | 1 |
| 1 entrenamiento completado | 1 |
| 1 semana completa sin ninguna falta | 3 |
| 1 mes completo sin ninguna falta | 50 |

- Cuenta **cada juego por separado**: quien es 1º en dos juegos gana 3 + 3 cada 24 h.
- **Las faltas justificadas también quitan** el bono de la semana y el del mes: el bono es solo
  para semanas y meses sin ninguna falta, de ningún tipo.
- **El cronómetro se queda:** en el inicio de cada juego, cuánto falta para el siguiente reparto
  de monedas de ese juego (y quiénes van 1º, 2º y 3º).
- **La cuenta del entrenador gana monedas** como cualquier jugador (de 2026-11-25, se mantiene).

#### El contador de monedas

Un contador con estética neón (en el Arcade y donde haga falta). **Se puede tocar** y abre una
hoja con:

- **La moneda:** qué es, para qué sirve (la tienda) y su saldo.
- **El historial** de lo que ganó, gastó, pidió y regaló.
- **Botón "Conseguir más":** explica qué acciones dan monedas y cuántas (la tabla de arriba).
- **Botón "$$$"** (da a entender que se pueden comprar): al tocarlo sale un aviso que dice
  "En esta aplicación no somos vendidos, si deseas más monedas, consíguelas por tus propios
  medios...". No se venden monedas: es una broma con mensaje.
- **Botón "Pedir monedas":** la mecánica de abajo.

#### Pedir y regalar monedas

> **HECHO (2026-12-08), en la cartera del Arcade** (`tiendaArcade/{id}`, no en `monedas/`, que
> es de Mi espacio e inactiva): historial real en la hoja de monedas (desde ese día; lo de antes
> no se guardó), pedir monedas con a quién y cuántas, aviso a la otra persona, dar todas, menos o
> ninguna, y "¡Gracias!". Cuidados aprobados: una solicitud pendiente a la vez por pareja, caduca
> a las 48 h y tope de 50. Comprar sin monedas suficientes abre "Pedir monedas" con lo que falta.
> Diseño: `docs/superpowers/specs/2026-12-08-historial-pedir-monedas-design.md`. Quedó fuera:
> regalar sin que te pidan y la opción de "no recibir solicitudes".

1. Quien pide elige **a quién** (un selector con los demás jugadores) y **cuántas** monedas pide.
2. A la otra persona le llega una notificación: "*nombrePersona* te está pidiendo monedas,
   ¿deseas echarle la mano?".
3. Esa persona decide **si le da o no**, y **cuántas** (puede dar menos de las que le pidieron).
4. El servidor hace el traspaso (revisa que tenga el saldo) y le avisa a quien pidió.

#### Cuidados (se mantienen)

- **Lo decide el servidor, nunca el teléfono**, igual que hoy se validan las partidas
  (`functions/src/juegoDiscos.ts`). Nadie puede darse monedas editando la app.
- **Sin duplicados:** cada movimiento lleva un id único (como los avisos de "te ha superado",
  `auto_<clave>_…`), así que si algo se repite no se paga doble.
- **Base de datos:** `monedas/{clienteId}` con el saldo y `monedas/{clienteId}/movimientos/{id}`
  con el historial ("+3 · 1er lugar en Correle pa", "+1 · Entrenamiento", "+50 · Mes sin faltas",
  "−5 · Le regalaste a Said"). Reglas: cada quien lee lo suyo; escribe solo el servidor.
- **Avisos** por el sistema de notificaciones que ya existe (`notificaciones/` y
  `enviarNotificacion`).
- **Pruebas** de todas las reglas: repartos de 1º/2º/3º, empates, entrenamientos, semanas y
  meses sin faltas (con faltas justificadas), pedir, regalar y saldo insuficiente.

#### Propuestas de Claude, por decidir (2026-11-27)

1. **Hora fija del reparto:** que las monedas del Arcade se repartan todos los días a la misma
   hora (por ejemplo, 9:00 p. m. de Mazatlán) en lugar de "24 h desde que llegó": más fácil de
   entender y el cronómetro es el mismo para todos.
2. **Empates:** quienes empatan en un lugar reciben lo de ese lugar (dos empatados en 1º, 3 cada
   uno) y el siguiente lugar sigue siendo el 2º.
3. **Para que pedir no se vuelva molesto:** una solicitud pendiente a la vez por persona, que
   caduque a las 48 h; un tope de cuánto se puede pedir por solicitud; y la opción de "no recibir
   solicitudes" en Ajustes.
4. **"Gracias":** al recibir monedas regaladas, un botón para mandarle un "¡Gracias!" a quien
   ayudó (otro aviso).
5. **Qué es "entrenamiento completado":** definirlo con lo que ya registra la app (asistencia
   marcada o sesión guardada en Registro), una vez por día, para que no se pueda repetir.
6. **Resumen del día:** un solo aviso con todo lo ganado ("Hoy ganaste 5 monedas: 3 por el 1er
   lugar en Fit Bird, 1 por entrenar…") en lugar de un aviso por moneda.
7. **Economía de la tienda:** entrenando 3 veces por semana sin faltar se juntan ~12 + 12 + 50 =
   ~74 monedas al mes; los precios conviene calcularlos con eso (objetos chicos de 5 a 15,
   avatares de 30 a 60, lo especial de 100 o más).

### Fase 2 — Mi espacio (va primero)

> "la pantalla principal será como un camino, donde podrás seleccionar tu casa o tu gimnasio, una escena en la pradera con las dos cosas, ambas seleccionables, y podremos comprar cosas en la tienda tanto para la pantalla principal como para el gimnasio o la casa" (2026-11-25)

- **Pantalla principal: la pradera**, con un camino que se parte hacia la **casa** y el
  **gimnasio** de cada quien. Tocar cualquiera de los dos entra a él; "← Pradera" regresa.
- **Adentro**, cada lugar es un cuarto visto un poco desde arriba. La casa empieza con un
  sillón, una alfombra, una mesita y una lámpara; el gimnasio, con un tapete.
- **La tienda (fase 3) vende para los tres lugares:** cosas para afuera (árboles, bancas, una
  fuente…), para la casa y para el gimnasio.
- Dibujado en canvas, como los juegos (`ui/espacio.ts`, `ui/pradera.ts`, `ui/iso.ts`).

Mientras se prueba, **solo lo ve la cuenta del entrenador**: un interruptor en su perfil de
Firestore (como `adminAmigos`, que se pone a mano). Sin el interruptor, la sección no aparece
en el menú ni se puede abrir.

### Fase 3 — Tienda

Objetos con precio en monedas para los tres lugares: la pradera, la casa y el gimnasio
(mancuernas, rack, caminadora, posters, luces de neón, plantas, árboles, bancas…). Al comprar (función del servidor que valida el saldo y descuenta), el objeto se
agrega a su espacio y lo puede acomodar.

Además (entrenador, 2026-11-27):

- **Decorar su nombre (nickname):** colores, efectos de neón, marcos o un emoji junto al nombre.
  Se ve donde aparece su nombre: el Ranking, los Records y los campeones del Arcade.
- **Avatares para los juegos:** cambiar el aspecto del personaje de cada juego. Por ejemplo, en
  Correle pa otros colores de visera y de cinta o trajes para la mancuerna ninja; en Fit Bird
  otras kettlebells; en Jumper otros personajes; en Torre de discos otros colores de discos.

Propuesta de Claude: que algunos objetos solo se puedan comprar si se cumple algo (por ejemplo,
un avatar dorado solo para quien haya sido 1º de ese juego), para que tenga más valor que solo
juntar monedas.

### Fase 4 — Visitas

Un botón "Visitar" en los nombres del Ranking o del Arcade para ver el espacio de otra
persona. Quizá con un 👍 o un contador de visitas.

### Fase 5 — Más formas de ganar monedas

Por entrenar, por rachas, por logros y otras que se definan.

### Ideas tomadas de Tsuki's Odyssey (para las fases 2 a 5)

> "me agrada, agrega las ideas al backlog" (2026-11-25), sobre la investigación de *Tsuki's Odyssey*
> (HyperBeard, 2021): un juego tranquilo e isométrico donde un personaje vive en su casa, en un pueblo
> que se va abriendo, y usa los muebles que compras.

Se toman las ideas y las mecánicas, no su arte ni sus personajes.

1. **Un habitante que vive tu espacio** (la más importante). Un personaje (la kettlebell con
   piernitas o un mini personaje de la clienta) camina por la pradera y entra a la casa y al
   gimnasio por su cuenta. **Ligado a OSfit:** si hoy entrenó de verdad (asistencia o sesión en
   Registro), su personaje entrena en su gimnasio; si faltó, está en el sillón de su casa. Eso
   ningún otro juego lo tiene.
2. **Que se vea usar lo que se compra.** Cada objeto de la tienda trae su animación: el personaje
   corre en la caminadora, levanta las mancuernas, se sienta en la banca. Comprar algo y verlo
   usarlo motiva más que solo verlo puesto.
3. **Un mundo que crece.** Empieza con la casa y el gimnasio; se desbloquean más lugares en la
   pradera (un parque, una alberca, una pista…) con monedas o con logros de entrenamiento (rachas,
   récords).
4. **Objetos de temporada.** Cosas que solo salen en Halloween, Navidad o en el reto del mes, para
   que siempre haya algo nuevo. Así se evita la queja principal de ese juego: "ya compré todo y no
   hay nada que hacer".
5. **Fotos de colección.** Tomarle fotos a su personaje en su espacio y compartirlas; encaja con
   las Visitas (fase 4).
6. **La hora real.** La luz de la pradera cambia con la hora de Mazatlán: atardecer, y de noche las
   ventanas y faroles prendidos.

Lo que se evita (las críticas a ese juego):

- **Ganar solo por esperar:** las monedas salen de cosas reales (Arcade, entrenar, rachas), no de
  esperar horas a que algo "se cosecha".
- **Anunciar lugares que no existen:** se muestra solo lo que ya funciona.
- **Contadores que fallan al volver a abrir la app:** los tiempos los calcula el servidor (como ya
  está planeado para las Monedas).

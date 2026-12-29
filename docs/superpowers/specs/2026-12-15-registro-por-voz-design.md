# Registrar series por audio de WhatsApp

Estado: servidor armado y probado con audios simulados; falta el número de WhatsApp. Rama aparte, sin merge ni deploy hasta que el entrenador lo apruebe.

## Qué

La clienta manda un audio a un número de WhatsApp de OSfit ("hice press banca, 60 kilos por 10,
65 por 8 y 70 por 6"). OSfit lo pasa a texto, lo convierte en series y le contesta con un resumen
y botones Guardar / Corregir. Nada se guarda sin que toque Guardar. Los botones no contestan
(una sola respuesta por audio): Corregir descarta el resumen y la clienta manda otro audio.

## Decisiones (15 dic 2026)

- **Canal:** WhatsApp Business Platform (Cloud API de Meta), directo, sin intermediario.
- **Una sola respuesta del bot por audio** (el resumen con botones). Lo que cobra Meta son las
  respuestas del bot pasadas las 1,000 gratis al mes por número (US$0.0085 en México desde el
  1 de octubre de 2026), así que una respuesta por audio deja el uso esperado (unas 7 clientas,
  un audio por ejercicio, ~840 al mes) dentro de lo gratis.
- **Voz a texto:** Whisper large-v3 propio (antes turbo; con audios reales del gimnasio
  large-v3 acertó 8 de 13 contra 5 de turbo, 2026-12-29) (gratis, en Cloud Run) con una *pista*: un texto
  corto con los ejercicios esperados que se le da antes de escuchar. Sin pista confundía nombres
  ("centella búlgara"); con pista los 9 audios de prueba salieron con nombres y números bien. La
  pista admite unos 224 tokens, así que se arma con la rutina del día más los ejercicios comunes
  del grupo, no con el banco entero.
- **Texto a series:** reglas primero (`functions/src/vozSeries.ts`), y Claude Haiku 5.5 solo
  cuando las reglas tienen dudas (`functions/src/vozSeriesIA.ts`). Si Haiku falla, el bot le
  pregunta a la clienta.

## Cómo funcionan las reglas

1. Normalizar: minúsculas, sin acentos, números con letra a cifras ("siete" pasa a "7").
2. Partir en tramos de palabras sin números. Un tramo que se parece a un nombre o apodo del banco
   abre un ejercicio; los demás ("kilos por", "luego hice") se quedan en el actual.
3. Las series salen de emparejar los números en orden: peso, repeticiones. Antes se quitan las
   correcciones ("60, no, 75") y se expanden "3 series de 15 por 8".
4. Dudas: ejercicio no reconocido, números que no se emparejan, series dichas que no coinciden,
   pesos o repeticiones increíbles. Con dudas se pasa a Haiku.

La rutina del día desempata nombres recortados o ambiguos, pero no le gana a un nombre distinto
dicho completo.

## La pista de cada día

Las listas están en `functions/src/pistaVoz.ts`, una por cada día común del gimnasio (nombres del
entrenador): Pecho, hombro y tríceps; Espalda y bíceps; Pecho y espalda; Hombro, bíceps y
tríceps; Pierna (Cuádriceps); Pierna (Glúteo); Pierna completa; Superior completo. Salen del
historial real de las clientas (338 sesiones, oct-dic 2026), no de las rutinas prehechas, y las
revisó el entrenador.

El día sale del que la clienta tiene asignado hoy en OSfit (decisión del entrenador): se
calcula como la tarjeta del día de la web, se buscan sus ejercicios en el banco y el tipo se
deduce de sus grupos musculares (`tipoDeDia`). La pista lleva primero los ejercicios de su
rutina de hoy y llena el resto con la lista del tipo; el servicio de Whisper recorta por tokens
desde el final. Sin rutina va lo más común de cada lista.

## Cómo está armado

- `whisper/`: servicio de Cloud Run (Python, faster-whisper large-v3 int8, modelo dentro
  de la imagen). `POST /transcribir` con `{audio (base64), cabecera, terminos, cierre}`. Tarda
  unos 11 s por un audio de 16 s en 4 CPU. En el gimnasio fallan los audios cortos y dichos
  rápido: a las clientas se les pide hablar despacio y decir "repeticiones" (decisión del
  entrenador, 2026-12-29).
- `functions/src/registroVozFunciones.ts`:
  - `whatsappWebhook` (HTTP): verificación de Meta, firma `X-Hub-Signature-256`, guarda cada
    mensaje en `whatsappEntrantes/{id}` con `create` (los reintentos de Meta no duplican).
  - `procesarWhatsapp` (trigger de `whatsappEntrantes`): audio, pista, Whisper, reglas y Haiku,
    resumen con botones. Lo entendido queda en `whatsappPendientes/{id}` 24 horas.
  - "Guardar" suma los ejercicios a la sesión `clientes/{cid}/sesiones/whatsapp-AAAA-MM-DD`
    (una por día, `via: "whatsapp"`), validada con `sesionValida`, y marca la asistencia.
  - `codigoWhatsapp` (callable de la web): código de 6 números, 15 minutos. La clienta lo manda
    por WhatsApp y su número queda en `whatsappNumeros/{numero}`. Un número por clienta.
- Lógica pura y probada en `registroVoz.ts` y `pistaVoz.ts`. Barras y libras a kg con
  `barrasKg.ts` (gemelo de `web/src/barras.ts`).
- Secretos: `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`,
  `ANTHROPIC_API_KEY`. Parámetros: `WHATSAPP_PHONE_ID`, `WHATSAPP_NUMERO_BOT`, `WHISPER_URL`.
  Ojo: con estas funciones en `index.ts`, desplegar functions pide los secretos.

## La sección de la web

"Bot WhatsApp" en el menú lateral (grupo Tu progreso), pedida por el entrenador:
`web/src/ui/botWhatsapp.ts`. Dice si ya ligó su número (`miWhatsapp`), saca el código
(`codigoWhatsapp`) con un botón que abre WhatsApp con el código escrito, y explica cómo
funciona. Mientras el bot no tenga número solo la ve el administrador (`soloCon` en
`ventanas.ts`); al lanzarlo se quita.

## Falta

- Lo del entrenador: chip, cuenta de Meta Business y número dado de alta; llave de Claude.
- Desplegar Whisper en Cloud Run y darle permiso de invocarlo a la cuenta de las functions.
- Ejercicios por tiempo y cardio (hoy quedan como duda).
- Prueba real con el número.

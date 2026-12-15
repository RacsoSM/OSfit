# Registrar series por audio de WhatsApp

Estado: en diseño. Rama aparte, sin merge ni deploy hasta que el entrenador lo apruebe.

## Qué

La clienta manda un audio a un número de WhatsApp de OSfit ("hice press banca, 60 kilos por 10,
65 por 8 y 70 por 6"). OSfit lo pasa a texto, lo convierte en series y le contesta con un resumen
y botones Guardar / Corregir / Cancelar. Nada se guarda sin que toque Guardar.

## Decisiones (15 dic 2026)

- **Canal:** WhatsApp Business Platform (Cloud API de Meta), directo, sin intermediario.
- **Una sola respuesta del bot por audio** (el resumen con botones). Lo que cobra Meta son las
  respuestas del bot pasadas las 1,000 gratis al mes por número (US$0.0085 en México desde el
  1 de octubre de 2026), así que una respuesta por audio deja el uso esperado (unas 7 clientas,
  un audio por ejercicio, ~840 al mes) dentro de lo gratis.
- **Voz a texto:** Whisper large-v3-turbo propio (gratis, en Cloud Run) con una *pista*: un texto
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

## Falta

- Webhook de WhatsApp (Cloud Function), ligar número y clienta con un código desde la web,
  borrador temporal y guardado al confirmar.
- Servicio de Whisper en Cloud Run.
- Lista de ejercicios comunes por grupo para la pista.
- Ejercicios corporales y por tiempo (hoy las reglas esperan peso y repeticiones).
- Llave de la API de Claude como secreto de Functions.

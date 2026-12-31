"""
Voz a texto para el registro por WhatsApp (spec: docs/superpowers/specs/2026-12-15-registro-por-voz-design.md).

Corre en Cloud Run. Recibe el audio de la clienta y la "pista" (los ejercicios de su día) y
devuelve el texto. La pista es lo que hace que Whisper escriba "sentadilla búlgara" y no
"centella búlgara": sin ella fallaban los nombres, con ella salieron bien los 9 audios de prueba.

Sin framework a propósito: una sola ruta, y así la imagen solo carga faster-whisper.
"""
import base64
import json
import os
import subprocess
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np
from faster_whisper import WhisperModel

# large-v3 completo y no turbo: con 13 audios grabados en el gimnasio (2026-12-29) sacó bien
# ejercicio y números en 8 contra 5 de turbo. Tarda el doble (~11 s por 16 s de audio).
MODELO = os.environ.get("MODELO", "large-v3")  # En la imagen: /modelo, ya convertido a int8 (ver Dockerfile).
# Whisper acepta unos 224 tokens de pista y corta los del principio si se pasa. Se arma
# nosotros con margen, para decidir qué ejercicios quedan fuera (los del final de la lista).
TOKENS_PISTA = 220
# Un audio de un ejercicio dura segundos; más de 3 minutos ya no es un registro.
MAX_SEGUNDOS = 180
MAX_BYTES = 5 * 1024 * 1024

modelo = WhisperModel(MODELO, device="cpu", compute_type="int8", cpu_threads=int(os.environ.get("HILOS", "4")))
tokenizer = modelo.hf_tokenizer


def tokens(texto: str) -> int:
    return len(tokenizer.encode(texto).ids)


def armar_pista(cabecera: str, terminos: list, cierre: str) -> str:
    """La cabecera, los términos que quepan en orden (los primeros importan más) y el cierre."""
    usados = []
    for t in terminos:
        if not isinstance(t, str) or not t.strip() or t in usados:
            continue
        prueba = f"{cabecera} {', '.join(usados + [t])}.{cierre}"
        if tokens(prueba) > TOKENS_PISTA:
            break
        usados.append(t)
    return f"{cabecera} {', '.join(usados)}.{cierre}" if usados else f"{cabecera}{cierre}"


def decodificar(audio: bytes) -> np.ndarray:
    """El .ogg (opus) de WhatsApp a 16 kHz mono, que es lo que come Whisper."""
    salida = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", "pipe:0", "-t", str(MAX_SEGUNDOS), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
        input=audio, capture_output=True, check=True,
    ).stdout
    return np.frombuffer(salida, np.int16).astype(np.float32) / 32768


def transcribir(datos: dict) -> dict:
    audio = base64.b64decode(datos["audio"])
    if not audio or len(audio) > MAX_BYTES:
        raise ValueError("audio_invalido")
    pista = armar_pista(str(datos.get("cabecera", "")), list(datos.get("terminos", [])), str(datos.get("cierre", "")))
    inicio = time.time()
    segmentos, info = modelo.transcribe(decodificar(audio), language="es", beam_size=int(os.environ.get("BEAM", "5")), initial_prompt=pista)
    texto = " ".join(s.text.strip() for s in segmentos).strip()
    return {"texto": texto, "pista": pista, "segundosAudio": round(info.duration, 1), "segundosProceso": round(time.time() - inicio, 1)}


class Manejador(BaseHTTPRequestHandler):
    def _responder(self, codigo: int, cuerpo: dict) -> None:
        datos = json.dumps(cuerpo, ensure_ascii=False).encode()
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def do_GET(self) -> None:
        self._responder(200, {"ok": True, "modelo": MODELO})

    def do_POST(self) -> None:
        if self.path != "/transcribir":
            self._responder(404, {"error": "no_existe"})
            return
        try:
            largo = int(self.headers.get("Content-Length", "0"))
            if largo <= 0 or largo > MAX_BYTES * 2:
                raise ValueError("cuerpo_invalido")
            self._responder(200, transcribir(json.loads(self.rfile.read(largo))))
        except (ValueError, KeyError, json.JSONDecodeError, subprocess.CalledProcessError) as e:
            self._responder(400, {"error": str(e) or "invalido"})


if __name__ == "__main__":
    ThreadingHTTPServer(("", int(os.environ.get("PORT", "8080"))), Manejador).serve_forever()

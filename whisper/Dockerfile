# Whisper para el registro por WhatsApp. Ver servidor.py.
#
# El modelo se convierte a int8 aquí, al construir, y no al arrancar: así la imagen pesa la
# mitad y Cloud Run arranca en ~7 s en vez de ~70 s (medido el 2026-12-31). Ver la spec
# docs/superpowers/specs/2026-12-15-registro-por-voz-design.md.
FROM python:3.12-slim AS convertir
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch \
 && pip install --no-cache-dir ctranslate2==4.9.5 transformers==4.57.6
RUN ct2-transformers-converter --model openai/whisper-large-v3 --output_dir /modelo \
    --quantization int8 --copy_files tokenizer.json preprocessor_config.json

FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir faster-whisper==1.2.1
COPY --from=convertir /modelo /modelo
WORKDIR /app
COPY servidor.py .
ENV PYTHONUNBUFFERED=1 MODELO=/modelo
CMD ["python", "servidor.py"]

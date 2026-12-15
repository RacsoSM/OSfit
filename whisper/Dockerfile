# Whisper para el registro por WhatsApp. Ver servidor.py.
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir faster-whisper==1.2.1
# El modelo va dentro de la imagen: bajarlo en cada arranque en frío tardaría más que el audio.
RUN python -c "from faster_whisper import WhisperModel; WhisperModel('large-v3-turbo', device='cpu', compute_type='int8')"
WORKDIR /app
COPY servidor.py .
ENV PYTHONUNBUFFERED=1
CMD ["python", "servidor.py"]

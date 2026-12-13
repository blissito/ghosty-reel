# Worker de RunPod Serverless para la granja de render de Blender (fase 5).
# Parte de la imagen del pod (Blender 5.3 + ffmpeg + libs) y sólo agrega el SDK de RunPod y el handler:
# las capas grandes ya están en GHCR y en la caché de RunPod, así que el push y el arranque son chicos.
FROM ghcr.io/blissito/blender-pod:5.3
RUN apt-get update && apt-get install -y --no-install-recommends python3-pip libdrm2 \
    && pip3 install --no-cache-dir --break-system-packages runpod==1.7.* requests \
    && rm -rf /var/lib/apt/lists/*
# Registro EGL de NVIDIA: sin él, libglvnd no encuentra el driver que inyecta RunPod y EEVEE
# dibuja con llvmpipe (procesador) aunque haya GPU — 8.3 s por cuadro en una PRO 6000 (11-dic-2026).
RUN mkdir -p /usr/share/glvnd/egl_vendor.d && printf '{"file_format_version":"1.0.0","ICD":{"library_path":"libEGL_nvidia.so.0"}}\n' > /usr/share/glvnd/egl_vendor.d/10_nvidia.json
ENV NVIDIA_DRIVER_CAPABILITIES=all
# Usuario sin privilegios para scene.py (handler.py: entorno limpio y otro uid, fase 0 de seguridad).
RUN useradd -m -u 1500 scene
COPY handler.py force_gpu.py /
CMD ["python3", "-u", "/handler.py"]

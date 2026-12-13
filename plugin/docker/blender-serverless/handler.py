"""
Handler de la granja: renderiza UN bloque de cuadros de un proyecto de Blender.

input:
  project_url   https del .tgz del proyecto (scene.blend o scene.py + assets)
  entry         "scene.blend" (se renderiza tal cual) o "scene.py" (blender -b -P)
  frame_start   primer cuadro del bloque (incluido)
  frame_end     último cuadro del bloque (incluido)
  upload_url    URL firmada (PUT) donde se sube el .tgz con los PNG del bloque. Sin ella (humo/pruebas)
                regresa sólo el primer cuadro en base64.
  block_id      id del bloque (para la bitácora)
  timeout_s     tope del render del bloque (default 900)

output: {block_id, frames, render_s, setup_s, bytes, gpu} o {error}.
Un solo dueño por bloque lo decide el orquestador; aquí sólo se cumple el bloque.
"""
import hashlib, os, re, subprocess, tarfile, time, shutil, glob, urllib.request
import runpod

CACHE = "/tmp/projects"


def sh(cmd, timeout=None):
    return subprocess.run(cmd, shell=isinstance(cmd, str), capture_output=True, text=True, timeout=timeout)


def safe_extract(tf, dest):
    # Python 3.11.2 de bookworm no trae filter="data": se valida a mano (sin rutas absolutas, .. ni links).
    root = os.path.realpath(dest)
    for m in tf.getmembers():
        if m.issym() or m.islnk() or m.isdev():
            raise ValueError(f"miembro no permitido: {m.name}")
        p = os.path.realpath(os.path.join(dest, m.name))
        if p != root and not p.startswith(root + os.sep):
            raise ValueError(f"ruta fuera del proyecto: {m.name}")
    tf.extractall(dest)


def fetch_project(url):
    # Sin caché: el .py de la escena lo escribe el agente de un cliente y un worker caliente
    # atiende a otros. Cada bloque baja su escena y wipe() la borra al terminar (regla de bliss).
    key = hashlib.sha256(url.split("?")[0].encode()).hexdigest()[:16]
    d = os.path.join(CACHE, key)
    t = time.time()
    tmp = d + ".part"
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp)
    tgz = os.path.join(CACHE, key + ".tgz")
    urllib.request.urlretrieve(url, tgz)
    with tarfile.open(tgz) as tf:
        safe_extract(tf, tmp)
    os.remove(tgz)
    os.rename(tmp, d)
    return d, time.time() - t


def wipe():
    # Nada de la escena ni de sus cuadros sobrevive al trabajo (pase lo que pase).
    for d in (CACHE, "/tmp/out", "/tmp/scene-home"):
        shutil.rmtree(d, ignore_errors=True)
    # Lo que haya dejado vivo scene.py (un proceso en segundo plano) muere con el trabajo.
    if os.geteuid() == 0 and shutil.which("pkill"):
        sh(["pkill", "-9", "-u", SCENE_USER])


# ── Aislamiento de scene.py (fase 0 de seguridad, 12-dic-2026) ─────────────────────────────────
# scene.py es Python arbitrario del agente de un cliente. Antes corría como root con todo os.environ
# del worker (llaves de RunPod, lo que inyecte la plataforma). Ahora: entorno mínimo, otro uid
# (`scene`, creado en el Dockerfile; así tampoco lee /proc/<handler>/environ) y, si el contenedor
# lo permite, sin red (unshare -n). El proyecto se baja y los cuadros se suben DESDE el handler.
SCENE_USER = "scene"
# Lista blanca (medida el 12-dic-2026: el entorno del worker traía RUNPOD_AI_API_KEY y RUNPOD_ENDPOINT_SECRET).
# OCIO/MaterialX/USD son de la imagen de Blender (color y materiales); nada de RUNPOD_*.
KEEP_ENV = ("PATH", "LD_LIBRARY_PATH", "NVIDIA_VISIBLE_DEVICES", "NVIDIA_DRIVER_CAPABILITIES", "NVIDIA_CTK_LIBCUDA_DIR",
            "CUDA_VISIBLE_DEVICES", "__EGL_VENDOR_LIBRARY_FILENAMES", "LANG", "LC_ALL", "LC_CTYPE", "OCIO",
            "MATERIALX_SEARCH_PATH", "PXR_MTLX_STDLIB_SEARCH_PATHS", "SSL_CERT_FILE", "SYCL_UR_USE_LEVEL_ZERO_V2")
_ISO = None


def scene_env(samples, home):
    env = {k: os.environ[k] for k in KEEP_ENV if k in os.environ}
    env.update({"HOME": home, "TMPDIR": home, "FARM_SAMPLES": str(int(samples))})
    env.setdefault("PATH", "/usr/local/bin:/usr/bin:/bin")
    return env


def isolation():
    """Qué se puede en ESTE contenedor (se prueba una vez): otro uid con GPU, y red apagada."""
    global _ISO
    if _ISO is not None:
        return _ISO
    iso = {"user": None, "netns": False}
    if os.geteuid() == 0:
        try:
            import pwd
            pwd.getpwnam(SCENE_USER)
            ok = subprocess.run(["nvidia-smi", "-L"], user=SCENE_USER, group=SCENE_USER, extra_groups=[],
                                capture_output=True, text=True, timeout=30, env=scene_env(8, "/tmp")).returncode == 0
            iso["user"] = SCENE_USER if ok else None
            iso["user_error"] = None if ok else "el uid scene no ve la GPU"
        except Exception as e:
            iso["user_error"] = str(e)[:200]
        iso["netns"] = bool(shutil.which("unshare")) and sh(["unshare", "-n", "true"]).returncode == 0
    _ISO = iso
    return iso


def handler(job):
    try:
        return run(job)
    finally:
        wipe()


# GPUs caras que el pool de RunPod a veces asigna aunque no se pidan: el bloque se rechaza en el
# primer segundo (sólo se paga ese segundo) y el orquestador lo reasigna. Regla de bliss: «evita las caras».
EXPENSIVE = re.compile(r"PRO 6000|H100|H200|A100|B200|L40S|6000 Ada|5090", re.I)


def run(job):
    i = job["input"]
    for k in ("project_url", "entry", "frame_start", "frame_end"):
        if k not in i:
            return {"error": f"falta {k}"}
    if not str(i["project_url"]).startswith("https://"):
        return {"error": "project_url debe ser https"}
    entry = i["entry"]
    if "/" in entry.strip("./") and ".." in entry:
        return {"error": "entry inválido"}
    fs, fe = int(i["frame_start"]), int(i["frame_end"])
    if fe < fs or fe - fs > 400:
        return {"error": "bloque inválido (máx. 400 cuadros)"}
    block = i.get("block_id", f"{fs}-{fe}")
    gpu = sh("nvidia-smi --query-gpu=name --format=csv,noheader").stdout.strip().splitlines()[:1]
    if gpu and EXPENSIVE.search(gpu[0]):
        return {"error": f"gpu cara rechazada: {gpu[0]}", "block_id": block, "gpu": gpu[0]}
    try:
        proj, setup_s = fetch_project(i["project_url"])
    except Exception as e:
        return {"error": f"no pude bajar el proyecto: {e}", "block_id": block}
    out = os.path.join("/tmp/out", block)
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    path = os.path.join(proj, entry)
    if not os.path.exists(path):
        return {"error": f"no existe {entry} en el proyecto", "block_id": block}
    # --python-exit-code: si el scene.py truena, Blender sale con 2 en vez de seguir sin cámara y
    # «terminar bien» sin cuadros (pasó con `action.fcurves`, que Blender 5 ya no tiene).
    iso = isolation()
    home = "/tmp/scene-home"
    shutil.rmtree(home, ignore_errors=True)
    os.makedirs(home)
    if iso["user"]:
        sh(["chown", "-R", f"{SCENE_USER}:{SCENE_USER}", proj, out, home])
    # --offline-mode: Blender no sale a buscar extensiones ni nada en línea.
    base = (["unshare", "-n"] if iso["netns"] else []) + ["blender", "-b", "--offline-mode", "--python-exit-code", "2"]
    if entry.endswith(".blend"):
        cmd = base + [path, "-P", "/force_gpu.py", "-o", os.path.join(out, "f_####"), "-F", "PNG", "-s", str(fs), "-e", str(fe), "-a"]
    else:
        # scene.py arma la escena; el rango y la salida se fijan después con -s/-e/-o.
        cmd = base + ["-P", path, "-P", "/force_gpu.py", "-o", os.path.join(out, "f_####"), "-F", "PNG", "-s", str(fs), "-e", str(fe), "-a"]
    t = time.time()
    try:
        extra = {"user": iso["user"], "group": iso["user"], "extra_groups": []} if iso["user"] else {}
        r = subprocess.run(cmd, cwd=proj, capture_output=True, text=True, timeout=int(i.get("timeout_s", 900)),
                           env=scene_env(i.get("samples", 48), home), **extra)
    except subprocess.TimeoutExpired:
        return {"error": "render del bloque pasó su tope", "block_id": block}
    render_s = time.time() - t
    if r.returncode == 2:
        tb = (r.stdout + r.stderr)
        k = tb.rfind("Traceback")
        return {"error": "SCENE_ERROR: el scene.py truena en Blender 5.3: " + (tb[k:] if k >= 0 else tb[-900:])[:1500],
                "block_id": block, "gpu": gpu[0] if gpu else None}
    renderer = (re.search(r"FORCE_GPU=(\S+)", r.stdout) or [None, "?"])[1]
    if renderer in ("?", "none"):
        return {"error": "Cycles no encontró GPU (CUDA/OptiX): no se renderiza con el procesador", "block_id": block,
                "gpu": gpu[0] if gpu else None, "log": (r.stdout + r.stderr)[-800:]}
    frames = sorted(glob.glob(os.path.join(out, "f_*.png")))
    # Tiempo por cuadro según Blender («Saved: … Time: 00:01.23»): separa el render real del
    # arranque (abrir Blender + armar la escena + compilar shaders) que se paga en cada bloque.
    per = [int(m) * 60 + float(s_) for m, s_ in re.findall(r"Saved:.*?Time: (\d+):(\d+\.\d+)", r.stdout, re.S)]
    timing = {"frame_s_median": round(sorted(per)[len(per) // 2], 2) if per else None,
              "frames_s_sum": round(sum(per), 1) if per else None,
              "first_frame_s": round(per[0], 2) if per else None,
              "overhead_s": round(render_s - sum(per), 1) if per else None}
    if r.returncode != 0 or not frames:
        return {"error": f"SCENE_ERROR: blender salió {r.returncode} sin cuadros (¿la escena tiene cámara?): " + (r.stdout + r.stderr)[-900:], "block_id": block}
    gpu_name = gpu[0] if gpu else None
    if not i.get("upload_url"):
        import base64
        with open(frames[0], "rb") as fh:
            first = base64.b64encode(fh.read()).decode()
        shutil.rmtree(out, ignore_errors=True)
        return {"block_id": block, "frames": len(frames), "render_s": round(render_s, 1),
                "setup_s": round(setup_s, 1), "gpu": gpu_name, "renderer": renderer, "first_png_b64": first, "isolation": iso, **timing}
    tgz = os.path.join("/tmp/out", f"{block}.tgz")
    with tarfile.open(tgz, "w:gz") as tf:
        for f in frames:
            tf.add(f, arcname=os.path.basename(f))
    size = os.path.getsize(tgz)
    with open(tgz, "rb") as fh:
        req = urllib.request.Request(i["upload_url"], data=fh, method="PUT",
                                     headers={"Content-Type": "application/gzip", "Content-Length": str(size)})
        urllib.request.urlopen(req, timeout=300).read()
    shutil.rmtree(out, ignore_errors=True)
    os.remove(tgz)
    return {"block_id": block, "frames": len(frames), "render_s": round(render_s, 1),
            "setup_s": round(setup_s, 1), "bytes": size, "gpu": gpu[0] if gpu else None, "renderer": renderer, "isolation": iso, **timing}


runpod.serverless.start({"handler": handler})

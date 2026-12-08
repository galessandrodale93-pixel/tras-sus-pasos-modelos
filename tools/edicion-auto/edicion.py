# -*- coding: utf-8 -*-
"""
Edición automática de las clases de Habitat CFM (corre solo en la PC de Habitat).

Ciclo de cada clase (una carpeta dentro de Entrada\\):
  1. preparar   -> sincroniza el audio del grabador con los videos, transcribe la clase y detecta
                   en qué momento aparece cada diapositiva en la tele. Deja analisis.json.
  2. (Claude)   -> una tarea programada de Claude lee el análisis y escribe decision.json
                   (qué se corta, dónde va cada diapositiva, en cuántas partes se divide).
  3. armar      -> arma el video con ffmpeg (diapositivas con fundido, H.264, partes de menos de 3 GB).
  4. subir      -> sube cada parte a Wix y avisa a la web, que le manda el mail de aprobación a Cris.

Uso:
  python edicion.py            # un pasada: hace lo que haya pendiente (lo llama la tarea de Windows)
  python edicion.py --estado   # muestra en qué está cada clase
  python edicion.py --reintentar "nombre de carpeta"
"""
import json, os, re, sys, glob, time, math, shutil, subprocess, unicodedata, datetime, traceback, uuid, threading, zipfile

BASE = os.path.dirname(os.path.abspath(__file__))
CFG = json.load(open(os.path.join(BASE, "config.json"), encoding="utf-8")) if os.path.exists(os.path.join(BASE, "config.json")) else {}
ENTRADA = CFG.get("entrada") or os.path.join(BASE, "Entrada")
TRABAJO = os.path.join(BASE, "Trabajo")
# los videos terminados se guardan acá (además de subirse a Wix). Nunca se borran.
TERMINADAS = CFG.get("terminadas") or os.path.join(BASE, "Terminadas")
# las diapositivas se buscan acá, por el título de la clase (una carpeta o un PDF/PowerPoint por presentación)
PRESENTACIONES = CFG.get("presentaciones") or os.path.join(os.path.dirname(ENTRADA), "Presentaciones")
HECHAS_P = os.path.join(TRABAJO, "_clases_hechas.json")  # clases ya editadas (sus originales quedan en su lugar)
LOG = os.path.join(BASE, "registro.log")
WEB = CFG.get("web", "https://www.habitat-cfm.org")
MAX_PARTE = float(CFG.get("max_gb_parte", 2.75)) * 1024 ** 3  # cada bloque pesa menos de 3 GB
VIDEO_EXT = (".mov", ".mp4", ".m4v", ".mkv", ".avi", ".mts")
AUDIO_EXT = (".mp3", ".m4a", ".wav", ".aac", ".mp4", ".ogg", ".flac")
IMG_EXT = (".png", ".jpg", ".jpeg")
DIAS = {2: "Liderazgo", 3: "Adoración"}  # miércoles y jueves
PROGRAMAS = ["Liderazgo", "Adoración", "Maranata"]
SR = 16000


# ---------------------------------------------------------------- utilidades
ULTIMO_AVANCE = [time.time()]


def log(*a):
    ULTIMO_AVANCE[0] = time.time()
    t = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = t + "  " + " ".join(str(x) for x in a)
    print(line, flush=True)
    try:
        if os.path.exists(LOG) and os.path.getsize(LOG) > 2 * 1024 ** 2:  # el registro no pasa de 2 MB
            with open(LOG, "rb") as f:
                f.seek(-1024 ** 2, 2)
                resto = f.read()
            with open(LOG, "wb") as f:
                f.write(resto[resto.find(b"\n") + 1:])
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass


def sin_acento(t):
    return "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn").lower()


def nat_key(s):
    return [int(x) if x.isdigit() else x.lower() for x in re.split(r"(\d+)", s)]


def run(cmd, **kw):
    kw.setdefault("stdout", subprocess.PIPE)
    kw.setdefault("stderr", subprocess.PIPE)
    r = subprocess.run(cmd, **kw)
    if r.returncode != 0:
        raise RuntimeError("Falló: " + " ".join(cmd[:6]) + " …\n" + (r.stderr or b"")[-1500:].decode("utf-8", "replace"))
    return r


def _buscar(exe):
    w = shutil.which(exe)
    if w:
        return w
    for patron in (os.path.join(os.path.expandvars("%LOCALAPPDATA%"), "Microsoft", "WinGet", "Packages", "Gyan.FFmpeg*", "**", "bin", exe + ".exe"),
                   os.path.join("C:" + os.sep, "ffmpeg", "**", "bin", exe + ".exe")):
        hits = glob.glob(patron, recursive=True)
        if hits:
            return hits[0]
    return exe


FFMPEG = _buscar("ffmpeg")
FFPROBE = _buscar("ffprobe")


def probe(path):
    r = run([FFPROBE, "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path])
    j = json.loads(r.stdout)
    v = [s for s in j.get("streams", []) if s.get("codec_type") == "video" and s.get("disposition", {}).get("attached_pic", 0) == 0]
    a = [s for s in j.get("streams", []) if s.get("codec_type") == "audio"]
    dur = float(j.get("format", {}).get("duration") or 0)
    info = {"dur": dur, "video": bool(v), "audio": bool(a)}
    if v:
        s = v[0]
        info.update(w=s.get("width"), h=s.get("height"), trc=s.get("color_transfer", ""), pix=s.get("pix_fmt", ""))
        # video "de verdad": más de 1 fps de frames (algunos audios traen una imagen fija)
        try:
            n, d = (s.get("avg_frame_rate") or "0/1").split("/")
            info["fps"] = float(n) / float(d) if float(d) else 0
        except Exception:
            info["fps"] = 0
        if info["fps"] < 2:
            info["video"] = False
    return info


def leer(path, defecto=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return defecto


def escribir(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def estado(clase_dir, **kw):
    p = os.path.join(clase_dir, "estado.json")
    e = leer(p, {}) or {}
    e.update(kw)
    e["actualizado"] = datetime.datetime.now().isoformat(timespec="seconds")
    escribir(p, e)
    return e


def api(op, **datos):
    import requests
    r = requests.post(WEB + "/api/edicion-auto", json=dict(op=op, **datos), headers={"x-edicion-key": CFG.get("clave", "")}, timeout=120)
    try:
        j = r.json()
    except Exception:
        j = {"error": r.text[:300]}
    if r.status_code >= 400 and op != "problema":
        raise RuntimeError("La web respondió %s: %s" % (r.status_code, j.get("error") or j))
    return j


def avisar_problema(clase, detalle):
    try:
        api("problema", asunto="Edición automática: hace falta algo en «%s»" % clase, detalle=detalle)
    except Exception as e:
        log("No pude avisar el problema por mail:", e)


# ---------------------------------------------------------------- 0. encontrar clases nuevas
MEDIA_EXT = tuple(set(VIDEO_EXT + AUDIO_EXT))
DOC_EXT = IMG_EXT + (".pdf", ".pptx", ".ppt")


def clave_suelto(f):
    """Archivos sueltos: 'Video - Bajo la superficie - Liderazgo - Parte 1.MOV' y
    'Audio I Bajo la superficie - Liderazgo.mp4' son de la misma clase."""
    n = sin_acento(os.path.splitext(f)[0])
    n = re.sub(r"^\s*(video|audio|presentacion|diapositivas?)\b\s*(-|\bi\b|\|)?\s*", "", n)
    n = re.sub(r"\bparte\s*\d+\b", " ", n)
    partes = [re.sub(r"\s+", " ", x).strip(" .,_") for x in re.split(r"\s-\s|-|\|", n)]
    return " - ".join(x for x in partes if x)


def nombre_suelto(f):
    """Nombre lindo de la clase a partir de un video suelto: 'Liderazgo - Bajo la superficie'."""
    n = os.path.splitext(f)[0]
    n = re.sub(r"^\s*(video|audio)\b\s*(-|\bI\b|\|)?\s*", "", n, flags=re.I)
    n = re.sub(r"\bparte\s*\d+\b", " ", n, flags=re.I)
    trozos = [re.sub(r"\s+", " ", x).strip(" .,_") for x in re.split(r"\s-\s|\|", n)]
    trozos = [x for x in trozos if x]
    prog = [x for x in trozos if sin_acento(x) in [sin_acento(p) for p in PROGRAMAS]]
    resto = [x for x in trozos if x not in prog]
    return " - ".join(prog[:1] + resto) or n.strip()


def entradas():
    """Cada clase que hay en "Para editar": {nombre: [archivos]}.
    Sirve una carpeta por clase o los archivos sueltos (se agrupan por el título)."""
    os.makedirs(ENTRADA, exist_ok=True)
    out, sueltos = {}, {}
    for d in sorted(os.listdir(ENTRADA)):
        full = os.path.join(ENTRADA, d)
        if d.startswith("_") or d.startswith("~"):
            continue
        if os.path.isdir(full):
            out[d] = [os.path.join(r, f) for r, _, fs in os.walk(full) for f in fs]
        elif d.lower().endswith(MEDIA_EXT + DOC_EXT):
            sueltos.setdefault(clave_suelto(d), []).append(full)
    # audio o diapositivas sin la carrera en el nombre: van con el video del mismo título
    progs = [sin_acento(p) for p in PROGRAMAS]
    titulo = lambda k: " - ".join(x for x in k.split(" - ") if x not in progs)
    con_video = [k for k, arch in sueltos.items() if any(a.lower().endswith(VIDEO_EXT) and "audio" not in sin_acento(os.path.basename(a)) for a in arch)]
    for k in [k for k in sueltos if k not in con_video]:
        par = [v for v in con_video if titulo(v) == titulo(k)]
        if len(par) == 1:
            sueltos[par[0]] += sueltos.pop(k)
    for clave, arch in sueltos.items():
        vids = [a for a in arch if a.lower().endswith(VIDEO_EXT) and "audio" not in sin_acento(os.path.basename(a))]
        if not vids:
            continue  # un audio o diapositivas solas esperan a que llegue el video
        vids.sort(key=lambda a: nat_key(os.path.basename(a)))
        out[nombre_suelto(os.path.basename(vids[0]))] = sorted(arch)
    return out


def clases_nuevas():
    """Clases de "Para editar" que ya terminaron de copiarse (tamaño quieto 10 minutos)."""
    vistos_p = os.path.join(TRABAJO, "_tamanos.json")
    vistos = leer(vistos_p, {}) or {}
    hechas = set(leer(HECHAS_P, []) or [])
    listas, nuevos = [], {}
    for d, arch in entradas().items():
        if d in hechas or os.path.exists(os.path.join(TRABAJO, d, "estado.json")):
            continue
        tam, ult = 0, 0
        for a in arch:
            st = os.stat(a)
            tam += st.st_size
            ult = max(ult, st.st_mtime, st.st_ctime)  # en Windows ctime es cuando se copió
        firma = "%d" % tam
        nuevos[d] = firma
        if vistos.get(d) == firma and time.time() - ult > 600 and tam > 0:
            listas.append(d)
    os.makedirs(TRABAJO, exist_ok=True)
    escribir(vistos_p, nuevos)
    return listas


def datos_de_nombre(nombre, archivos):
    """Programa y fecha a partir del nombre de la carpeta (o del día en que se grabó)."""
    n = sin_acento(nombre)
    prog = next((p for p in PROGRAMAS if sin_acento(p) in n), "")
    fecha = ""
    m = re.search(r"(20\d\d)[-_. ](\d{1,2})[-_. ](\d{1,2})", nombre)
    if m:
        fecha = "%s-%02d-%02d" % (m.group(1), int(m.group(2)), int(m.group(3)))
    else:
        m = re.search(r"\b(\d{1,2})[-_./](\d{1,2})(?:[-_./](20\d\d|\d\d))?\b", nombre)
        if m:
            y = m.group(3) or str(datetime.date.today().year)
            y = ("20" + y) if len(y) == 2 else y
            fecha = "%s-%02d-%02d" % (y, int(m.group(2)), int(m.group(1)))
    if not fecha and archivos:
        t = min(os.stat(a).st_mtime for a in archivos)
        # el video se termina de grabar a la noche: usamos la fecha local de ese momento
        fecha = datetime.datetime.fromtimestamp(t).strftime("%Y-%m-%d")
    if not prog and fecha:
        prog = DIAS.get(datetime.date.fromisoformat(fecha).weekday(), "")
    return prog, fecha


# ---------------------------------------------------------------- 1. preparar
VACIAS = set("de la el los las y en del al a un una con por para presentacion diapositivas diapos clase parte i".split())


def palabras(t):
    return {w for w in re.findall(r"[a-z0-9]+", sin_acento(t)) if len(w) > 1 and w not in VACIAS}


def buscar_presentacion(*titulos):
    """Diapositivas de la clase en la carpeta Presentaciones: la carpeta o el archivo cuyo nombre
    mejor coincide con el título (por ejemplo "Discernimiento Espiritual Presentación")."""
    if not os.path.isdir(PRESENTACIONES):
        return [], [], None
    mejor, puntaje = None, 0.0
    for d in os.listdir(PRESENTACIONES):
        full = os.path.join(PRESENTACIONES, d)
        if not (os.path.isdir(full) or d.lower().endswith((".pdf", ".pptx", ".ppt", ".zip"))):
            continue
        cand = palabras(os.path.splitext(d)[0] if os.path.isfile(full) else d)
        for t in titulos:
            tw = palabras(t)
            if not tw or not cand:
                continue
            sc = len(tw & cand) / len(tw) + 0.01 * len(tw & cand) / len(cand)
            if sc > puntaje:
                mejor, puntaje = full, sc
    if not mejor or puntaje < 0.6:
        return [], [], None
    if mejor.lower().endswith(".zip"):  # carpeta comprimida: se extrae a una carpeta temporal (el zip no se toca)
        dest = os.path.join(TRABAJO, "_zip", re.sub(r"[^\w.-]+", "_", os.path.basename(mejor)))
        shutil.rmtree(dest, ignore_errors=True)
        with zipfile.ZipFile(mejor) as z:
            for m in z.namelist():
                if m.lower().endswith(DOC_EXT) and not m.startswith("__MACOSX"):
                    z.extract(m, dest)
        arch = [os.path.join(r, f) for r, _, fs in os.walk(dest) for f in fs]
        imgs = sorted([a for a in arch if a.lower().endswith(IMG_EXT)], key=lambda a: nat_key(os.path.basename(a)))
        docs = [a for a in arch if a.lower().endswith((".pdf", ".pptx", ".ppt"))]
        return imgs, ([] if imgs else docs[:1]), mejor
    if os.path.isfile(mejor):
        return [], [mejor], mejor
    arch = [os.path.join(mejor, f) for f in os.listdir(mejor) if os.path.isfile(os.path.join(mejor, f))]
    if not any(a.lower().endswith(DOC_EXT) for a in arch):  # imágenes solo en subcarpetas
        arch = [os.path.join(r, f) for r, _, fs in os.walk(mejor) for f in fs]
    imgs = sorted([a for a in arch if a.lower().endswith(IMG_EXT)], key=lambda a: nat_key(os.path.basename(a)))
    docs = [a for a in arch if a.lower().endswith((".pdf", ".pptx", ".ppt"))]
    return imgs, ([] if imgs else docs[:1]), mejor


def clasificar(archivos):
    vids, auds, imgs, docs = [], [], [], []
    if True:
        for p in archivos:
            f = os.path.basename(p)
            ext = os.path.splitext(f)[1].lower()
            if ext in IMG_EXT:
                imgs.append(p)
            elif ext in (".pdf", ".pptx", ".ppt"):
                docs.append(p)
            elif ext in VIDEO_EXT or ext in AUDIO_EXT:
                try:
                    info = probe(p)
                except Exception:
                    continue
                if info["video"] and info["dur"] > 60 and "audio" not in sin_acento(f):
                    vids.append((p, info))
                elif info["audio"] and info["dur"] > 60:
                    auds.append((p, info))
    vids.sort(key=lambda x: nat_key(os.path.basename(x[0])))
    auds.sort(key=lambda x: -x[1]["dur"])
    imgs.sort(key=lambda p: nat_key(os.path.basename(p)))
    return vids, auds, imgs, docs


def diapositivas(imgs, docs, dest):
    """Deja las diapositivas como PNG 1920x1080 numeradas en dest. Devuelve la lista (sin las en blanco)."""
    import cv2
    import numpy as np
    os.makedirs(dest, exist_ok=True)
    fuentes = list(imgs)
    if not fuentes:
        for d in docs:
            if d.lower().endswith(".pdf"):
                import fitz  # PyMuPDF
                pdf = fitz.open(d)
                for i, pg in enumerate(pdf):
                    pix = pg.get_pixmap(matrix=fitz.Matrix(1920 / pg.rect.width, 1920 / pg.rect.width))
                    out = os.path.join(dest, "_pdf_%03d.png" % (i + 1))
                    pix.save(out)
                    fuentes.append(out)
                break
            if d.lower().endswith((".pptx", ".ppt")):
                try:
                    import win32com.client
                    pp = win32com.client.Dispatch("PowerPoint.Application")
                    pres = pp.Presentations.Open(os.path.abspath(d), WithWindow=False)
                    tmp = os.path.join(dest, "_ppt")
                    pres.Export(tmp, "PNG", 1920, 1080)
                    pres.Close()
                    fuentes = sorted(glob.glob(os.path.join(tmp, "*.png")) + glob.glob(os.path.join(tmp, "*.PNG")), key=nat_key)
                except Exception as e:
                    log("No pude exportar el PowerPoint:", e)
                break
    salida = []
    for p in fuentes:
        im = cv2.imdecode(np.fromfile(p, dtype=np.uint8), cv2.IMREAD_COLOR)
        if im is None:
            continue
        if float(im.std()) < 4:  # diapositiva en blanco
            continue
        h, w = im.shape[:2]
        k = min(1920 / w, 1080 / h)
        im2 = cv2.resize(im, (int(w * k), int(h * k)), interpolation=cv2.INTER_AREA)
        canvas = np.zeros((1080, 1920, 3), np.uint8)
        y0, x0 = (1080 - im2.shape[0]) // 2, (1920 - im2.shape[1]) // 2
        canvas[y0:y0 + im2.shape[0], x0:x0 + im2.shape[1]] = im2
        n = len(salida) + 1
        out = os.path.join(dest, "%02d.png" % n)
        cv2.imencode(".png", canvas)[1].tofile(out)
        salida.append({"n": n, "archivo": out, "original": os.path.basename(p)})
    # hoja de contacto para que Claude vea las diapositivas de un vistazo
    if salida:
        cols, tw, th = 4, 480, 270
        rows = math.ceil(len(salida) / cols)
        sheet = np.full((rows * (th + 30), cols * tw, 3), 255, np.uint8)
        for i, s in enumerate(salida):
            im = cv2.resize(cv2.imdecode(np.fromfile(s["archivo"], dtype=np.uint8), cv2.IMREAD_COLOR), (tw - 10, th - 10))
            r, c = divmod(i, cols)
            sheet[r * (th + 30) + 25:r * (th + 30) + 25 + th - 10, c * tw + 5:c * tw + tw - 5] = im
            cv2.putText(sheet, str(s["n"]), (c * tw + 8, r * (th + 30) + 20), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 0), 2)
        cv2.imencode(".jpg", sheet, [cv2.IMWRITE_JPEG_QUALITY, 80])[1].tofile(os.path.join(os.path.dirname(dest), "diapositivas.jpg"))
    return salida


def a_wav16(src, dst):
    run([FFMPEG, "-v", "error", "-y", "-i", src, "-vn", "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", dst])


def leer_wav(p):
    import numpy as np, wave
    w = wave.open(p)
    return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0


def envolvente(x):
    import numpy as np
    n = len(x) // 160  # 100 por segundo
    e = np.abs(x[:n * 160]).reshape(n, 160).mean(1)
    return np.log(e + 1e-4)


def sincronizar(cam_env, ext_env):
    """Sincronía cámara -> grabador: ext_t = cam_t + off + deriva*cam_t.
    Mide en ventanas de 2 minutos a lo largo del video y ajusta una recta (por si los relojes se corren)."""
    import numpy as np
    from scipy.signal import fftconvolve
    E = (ext_env - ext_env.mean()) / (ext_env.std() + 1e-9)
    L, win = len(cam_env), 12000
    if L < 3000:
        return None, 0.0, 0.0
    win = min(win, L)
    pts = []
    for a in range(0, max(1, L - win + 1), max(1, (L - win) // 8 or 1)):
        seg = cam_env[a:a + win]
        if seg.std() < 1e-6 or len(E) < len(seg):
            continue
        seg = (seg - seg.mean()) / seg.std()
        r = fftconvolve(E, seg[::-1], mode="valid") / len(seg)
        k = int(r.argmax())
        pts.append(((a + win / 2) / 100.0, (k - a) / 100.0, float(r.max())))
    if len(pts) < 2:
        return None, 0.0, 0.0
    offs = np.array([o for _, o, _ in pts])
    med = float(np.median(offs))
    ok = [(t, o, sc) for t, o, sc in pts if abs(o - med) < 1.5 and sc > 0.2]
    if len(ok) < 2:
        return None, 0.0, round(len(ok) / len(pts), 2)
    T = np.array([t for t, _, _ in ok]); O = np.array([o for _, o, _ in ok])
    b, a = np.polyfit(T, O, 1) if len(ok) >= 3 else (0.0, float(O.mean()))
    res = np.abs(O - (a + b * T))
    if res.max() > 0.15:  # sacamos los que no cierran y volvemos a ajustar
        keep = res < 0.15
        if keep.sum() >= 2:
            T, O = T[keep], O[keep]
            b, a = np.polyfit(T, O, 1) if len(T) >= 3 else (0.0, float(O.mean()))
    conf = round(len(T) / len(pts) * float(np.mean([sc for _, _, sc in ok])), 3)
    return float(a), float(b), conf


def tramos_con_sonido(x, umbral_db=-55, min_seg=2.0):
    """Tramos (s) donde el audio tiene señal (para saber dónde el grabador no grabó)."""
    import numpy as np
    n = len(x) // SR
    rms = np.sqrt((x[:n * SR].reshape(n, SR) ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(rms)
    ok = db > umbral_db
    out, i = [], 0
    while i < n:
        if ok[i]:
            j = i
            while j < n and (ok[j] or (j + 5 < n and ok[j:j + 5].any())):
                j += 1
            if j - i >= min_seg:
                out.append([float(i), float(j)])
            i = j
        else:
            i += 1
    return out


def transcribir(wav, idioma="es"):
    from faster_whisper import WhisperModel
    modelo = CFG.get("modelo_whisper", "small")
    try:
        m = WhisperModel(modelo, device="cuda", compute_type="float16")
        segs, _ = m.transcribe(leer_wav(wav), language=idioma, beam_size=1, vad_filter=True, word_timestamps=True)
        segs = list(segs)
    except Exception:
        m = WhisperModel(modelo, device="cpu", compute_type="int8")
        segs, _ = m.transcribe(leer_wav(wav), language=idioma, beam_size=1, vad_filter=True, word_timestamps=True)
        segs = list(segs)
    out = []
    for s in segs:
        out.append({"s": round(s.start, 2), "e": round(s.end, 2), "t": s.text.strip(),
                    "w": [[round(w.start, 2), round(w.end, 2), w.word.strip()] for w in (s.words or [])]})
    return out


def tele_razonable(H, shape):
    """La diapositiva proyectada tiene que verse como una tele: convexa, apaisada y de un tamaño lógico."""
    import cv2
    import numpy as np
    q = cv2.perspectiveTransform(np.float32([[0, 0], [640, 0], [640, 360], [0, 360]]).reshape(-1, 1, 2), H).reshape(4, 2)
    if not cv2.isContourConvex(q.astype(np.float32)):
        return False
    area = cv2.contourArea(q.astype(np.float32)) / float(shape[0] * shape[1])
    w = (np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2
    h = (np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2
    return 0.01 < area < 0.7 and h > 0 and 1.2 < w / h < 2.4


INCLINACION = {}  # video -> grados que está torcida la imagen (medido con los bordes de la tele)


def inclinacion_tele(quad):
    """Cuánto está girada la cámara, mirando los bordes de la tele: los de arriba y abajo tienen que ser
    horizontales y los de los costados verticales. Devuelve grados (positivo = torcida en sentido horario)."""
    import numpy as np
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = quad
    arriba = math.degrees(math.atan2(y1 - y0, x1 - x0))
    abajo = math.degrees(math.atan2(y2 - y3, x2 - x3))
    izq = math.degrees(math.atan2(x0 - x3, y3 - y0))   # vertical torcida hacia la derecha = sentido horario
    der = math.degrees(math.atan2(x1 - x2, y2 - y1))
    return float(np.median([arriba, abajo, izq, der]))


def detectar_diapos(vids, inicios, slides, dest, cada=2.0):
    """Para cada video, busca la tele (homografía con ORB) y después compara la tele con cada diapositiva."""
    import cv2
    import numpy as np
    if not slides:
        return []
    orb = cv2.ORB_create(nfeatures=4000)
    bf = cv2.BFMatcher(cv2.NORM_HAMMING)
    S = []
    for s in slides:
        im = cv2.imdecode(np.fromfile(s["archivo"], dtype=np.uint8), cv2.IMREAD_GRAYSCALE)
        small = cv2.resize(im, (640, 360))
        kp, de = orb.detectAndCompute(small, None)
        S.append((s["n"], small, kp, de, cv2.resize(im, (160, 90)).astype(np.float32)))
    det = []
    for (vp, info), t0 in zip(vids, inicios):
        tmp = os.path.join(dest, "_frames")
        shutil.rmtree(tmp, ignore_errors=True)
        os.makedirs(tmp)
        vf = "fps=%g,scale=1280:-2" % (1.0 / cada)
        if info.get("trc") in ("arib-std-b67", "smpte2084"):
            vf = "fps=%g,scale=1280:-2,format=gray" % (1.0 / cada)
        run([FFMPEG, "-v", "error", "-i", vp, "-vf", vf, "-q:v", "4", os.path.join(tmp, "%06d.jpg")])
        frames = sorted(glob.glob(os.path.join(tmp, "*.jpg")))
        # 1) ubicar la tele: probamos frames repartidos hasta juntar varias homografías buenas
        Hs = []
        for fp in frames[::max(1, len(frames) // 60)]:
            g = cv2.imread(fp, cv2.IMREAD_GRAYSCALE)
            kp, de = orb.detectAndCompute(g, None)
            if de is None or len(kp) < 20:
                continue
            mejor = None
            for n, small, skp, sde, _ in S:
                if sde is None:
                    continue
                ms = bf.knnMatch(sde, de, k=2)
                good = [m for m, *r in ms if r and m.distance < 0.75 * r[0].distance]
                if len(good) < 20:
                    continue
                src = np.float32([skp[m.queryIdx].pt for m in good]).reshape(-1, 1, 2)
                dst = np.float32([kp[m.trainIdx].pt for m in good]).reshape(-1, 1, 2)
                H, mask = cv2.findHomography(src, dst, cv2.RANSAC, 4.0)
                if H is None or mask.sum() < 25 or not tele_razonable(H, g.shape):
                    continue
                if mejor is None or mask.sum() > mejor[0]:
                    mejor = (int(mask.sum()), H)
            if mejor:
                Hs.append(mejor[1])
            if len(Hs) >= 8:
                break
        if not Hs:
            log("  No encontré la tele en", os.path.basename(vp), "(se ubican las diapositivas por lo que se dice)")
            shutil.rmtree(tmp, ignore_errors=True)
            continue
        corners = np.float32([[0, 0], [640, 0], [640, 360], [0, 360]]).reshape(-1, 1, 2)
        quads = np.array([cv2.perspectiveTransform(corners, H).reshape(4, 2) for H in Hs])
        quad = np.median(quads, axis=0).astype(np.float32)
        giro = inclinacion_tele(quad)
        if 0.6 <= abs(giro) <= 12:
            INCLINACION[vp] = round(giro, 2)
            log("  La imagen está torcida %.1f° en %s: la enderezo." % (giro, os.path.basename(vp)))
        M = cv2.getPerspectiveTransform(quad, np.float32([[0, 0], [160, 0], [160, 90], [0, 90]]))
        # 2) cada frame: recorte de la tele contra cada diapositiva (correlación normalizada)
        for i, fp in enumerate(frames):
            g = cv2.imread(fp, cv2.IMREAD_GRAYSCALE)
            tv = cv2.warpPerspective(g, M, (160, 90)).astype(np.float32)
            if tv.std() < 5:
                continue
            tvz = (tv - tv.mean()) / tv.std()
            sc = []
            for n, *_, ref in S:
                rz = (ref - ref.mean()) / (ref.std() + 1e-6)
                sc.append((float((tvz * rz).mean()), n))
            sc.sort(reverse=True)
            if sc[0][0] > 0.45 and (len(sc) == 1 or sc[0][0] - sc[1][0] > 0.05):
                det.append([round(t0 + i * cada, 1), sc[0][1], round(sc[0][0], 2)])
        shutil.rmtree(tmp, ignore_errors=True)
    # tramos: diapositiva estable al menos 3 muestras seguidas
    tramos = []
    for t, n, s in det:
        if tramos and tramos[-1]["diapo"] == n and t - tramos[-1]["hasta"] <= cada * 3:
            tramos[-1]["hasta"] = t
            tramos[-1]["muestras"] += 1
        else:
            tramos.append({"desde": t, "hasta": t, "diapo": n, "muestras": 1})
    return [x for x in tramos if x["muestras"] >= 3]


def texto_transcripcion(segs, cada=30):
    lines, cur, buf = [], None, []
    for s in segs:
        if cur is None:
            cur = s["s"]
        if s["s"] - cur >= cada and buf:
            lines.append("[%s] %s" % (hms(cur), " ".join(buf)))
            cur, buf = s["s"], []
        buf.append(s["t"])
    if buf:
        lines.append("[%s] %s" % (hms(cur), " ".join(buf)))
    return "\n".join(lines)


def hms(t):
    t = max(0, t)
    return "%d:%02d:%02d" % (t // 3600, t % 3600 // 60, t % 60)


def preparar(nombre):
    import numpy as np
    cd = os.path.join(TRABAJO, nombre)
    archivos = entradas().get(nombre)  # los originales se leen ahí mismo: nunca se mueven ni se borran
    if not archivos:
        raise RuntimeError("No encontré los archivos de la clase en " + ENTRADA)
    os.makedirs(cd, exist_ok=True)
    previo = leer(os.path.join(cd, "estado.json"), {}) or {}
    rehacer = bool(previo.get("salida"))
    # si la clase se vuelve a preparar, la decisión anterior ya no sirve (cambia la línea de tiempo)
    if os.path.exists(os.path.join(cd, "decision.json")):
        os.replace(os.path.join(cd, "decision.json"), os.path.join(cd, "decision_anterior.json"))
    if rehacer:
        guardar_version_anterior(previo)
    estado(cd, paso="preparando", nombre=nombre, salida=[], intentos=0)
    log("Preparando:", nombre)
    vids, auds, imgs, docs = clasificar(archivos)
    if not vids:
        raise RuntimeError("No encontré videos de la clase en la carpeta.")
    prog, fecha = datos_de_nombre(nombre, [v[0] for v in vids])
    clase = api("clase", programa=prog, fecha=fecha).get("clase")
    log("  Clase:", clase.get("programa"), clase.get("fecha"), clase.get("title"))
    if not imgs and not docs:
        imgs, docs, de = buscar_presentacion(clase.get("title", ""), nombre)
        log("  Diapositivas:", de or "no encontré la presentación en " + PRESENTACIONES)
    slides = diapositivas(imgs, docs, os.path.join(cd, "diapos"))
    tmpd = os.path.join(cd, "_tmp")
    os.makedirs(tmpd, exist_ok=True)
    ext = None
    if auds:
        ext_wav = os.path.join(tmpd, "ext.wav")
        a_wav16(auds[0][0], ext_wav)
        ext = leer_wav(ext_wav)
        ext_env = envolvente(ext)
        ext_ok = tramos_con_sonido(ext)
        # Para elegir el audio, los silencios cortos del grabador (pausas, oración en voz baja) siguen siendo
        # del grabador: pasar a la cámara un rato se nota. Solo se usa la cámara donde el grabador no grabó
        # (antes de arrancar, después de cortar, o un hueco de más de 60 s).
        ext_continuo = []
        for a, b in ext_ok:
            if ext_continuo and a - ext_continuo[-1][1] < 60:
                ext_continuo[-1][1] = b
            else:
                ext_continuo.append([a, b])
    # 1) sincronizar cada video con el grabador
    cams, syncs = [], []
    for i, (vp, info) in enumerate(vids):
        cw = os.path.join(tmpd, "cam%d.wav" % i)
        a_wav16(vp, cw)
        cam = leer_wav(cw)
        off, deriva, conf = (None, 0.0, 0.0)
        if ext is not None:
            off, deriva, conf = sincronizar(envolvente(cam), ext_env)
        cams.append(cam)
        syncs.append((off, deriva, conf))
    # 2) línea de tiempo. Si el grabador tiene la clase donde la cámara no grabó (antes, entre videos o
    #    después del último), esos tramos entran igual como "solo audio": se ven con la diapositiva del tema
    #    de fondo, así la clase se escucha completa.
    segmentos = []  # ("video", i) o ("audio", desde_grabador, hasta_grabador)
    if ext is not None and all(o is not None for o, _, _ in syncs):
        ext_dur = len(ext) / float(SR)
        orden = sorted(range(len(vids)), key=lambda k: syncs[k][0])
        cubierto = [(syncs[k][0], syncs[k][0] + vids[k][1]["dur"]) for k in orden]
        huecos, ini = [], 0.0
        for a, b in cubierto:
            if a - ini > 30:
                huecos.append((ini, a))
            ini = max(ini, b)
        if ext_dur - ini > 30:
            huecos.append((ini, ext_dur))
        con_sonido = lambda a, b: sum(max(0, min(b, y) - max(a, x)) for x, y in ext_ok)
        huecos = [(a, b) for a, b in huecos if con_sonido(a, b) > 20]
        eventos = [(syncs[k][0], ("video", k)) for k in orden] + [(a, ("audio", a, b)) for a, b in huecos]
        segmentos = [e for _, e in sorted(eventos, key=lambda x: x[0])]
    else:
        segmentos = [("video", k) for k in range(len(vids))]
    total = sum(vids[e[1]][1]["dur"] if e[0] == "video" else e[2] - e[1] for e in segmentos)
    master = np.zeros(int(total * SR) + SR, np.float32)
    partes, inicios_v, vids_ord, t0 = [], [], [], 0.0
    for e in segmentos:
        if e[0] == "audio":
            a, b = e[1], e[2]
            # misma regla que en los videos: tiempo del grabador = (t - inicio) + off
            f = {"desde": round(t0, 2), "hasta": round(t0 + (b - a), 2), "audio": "grabador", "off": round(a, 3)}
            seg = ext[int(a * SR):int(b * SR)]
            m0 = int(t0 * SR)
            master[m0:m0 + len(seg)] = seg[:len(master) - m0]
            partes.append({"archivo": None, "solo_audio": True, "inicio": round(t0, 3), "dur": round(b - a, 3),
                           "offset_grabador": round(a, 3), "audio_por_tramo": [f]})
            log("  Solo audio (sin cámara): %s a %s del grabador" % (hms(a), hms(b)))
            t0 += b - a
            continue
        i = e[1]
        vp, info = vids[i]
        cam = cams[i]
        off, deriva, conf = syncs[i]
        inicios_v.append(round(t0, 3))
        vids_ord.append((vp, info))
        fuente = []
        n = int(info["dur"])
        usa_ext = np.zeros(n, bool)
        if off is not None:
            for a, b in ext_continuo:
                lo, hi = max(0, int(math.ceil(a - off))), min(n, int(b - off))
                if hi > lo:
                    usa_ext[lo:hi] = True
        k = 0
        while k < n:
            j = k
            # tramos de hasta 2 minutos, cada uno con su sincronía (corrige la deriva de los relojes)
            while j < n and usa_ext[j] == usa_ext[k] and (not usa_ext[k] or j - k < 120):
                j += 1
            f = {"desde": round(t0 + k, 2), "hasta": round(t0 + (j if j < n else info["dur"]), 2), "audio": "grabador" if usa_ext[k] else "camara"}
            if usa_ext[k]:
                f["off"] = round(off + deriva * ((k + j) / 2.0), 3)
            fuente.append(f)
            k = j
        for f in fuente:
            a, b = int((f["desde"] - t0) * SR), int((f["hasta"] - t0) * SR)
            if f["audio"] == "grabador":
                ea, eb = a + int(f["off"] * SR), b + int(f["off"] * SR)
                seg = ext[max(0, ea):max(0, eb)]
            else:
                seg = cam[a:b]
            m0 = int(f["desde"] * SR)
            master[m0:m0 + len(seg)] = seg[:len(master) - m0]
        partes.append({"archivo": vp, "inicio": round(t0, 3), "dur": round(info["dur"], 3), "w": info.get("w"), "h": info.get("h"),
                       "hdr": info.get("trc") in ("arib-std-b67", "smpte2084"), "offset_grabador": off, "deriva": deriva, "confianza_sync": conf, "audio_por_tramo": fuente})
        log("  Video %d: %s · %s · sync %s (confianza %.2f)" % (i + 1, os.path.basename(vp), hms(info["dur"]), "%.2f s" % off if off is not None else "no", conf))
        t0 += info["dur"]
    import wave
    mw = os.path.join(tmpd, "master.wav")
    with wave.open(mw, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(master, -1, 1) * 32767).astype(np.int16).tobytes())
    log("  Transcribiendo…")
    segs = transcribir(mw)
    log("  Buscando las diapositivas en la tele…")
    det = detectar_diapos(vids_ord, inicios_v, slides, tmpd)
    for p in partes:
        if p.get("archivo") in INCLINACION:
            p["enderezar"] = INCLINACION[p["archivo"]]
    an = {"version": 1, "nombre": nombre, "clase": clase, "total": round(total, 2), "partes": partes,
          "grabador": {"archivo": auds[0][0], "dur": auds[0][1]["dur"], "tramos_con_sonido": ext_ok} if auds else None,
          "diapositivas": [{"n": s["n"], "archivo": s["archivo"], "original": s["original"]} for s in slides],
          "en_la_tele": det, "transcripcion": segs}
    escribir(os.path.join(cd, "analisis.json"), an)
    with open(os.path.join(cd, "transcripcion.txt"), "w", encoding="utf-8") as f:
        f.write(texto_transcripcion(segs))
    shutil.rmtree(tmpd, ignore_errors=True)
    estado(cd, paso="esperando-decision", clase=clase, total=round(total, 1))
    log("  Listo para decidir los cortes:", nombre)


# ---------------------------------------------------------------- 3. armar
def enderezar(p):
    """Si la cámara quedó torcida (se mide con la tele), gira la imagen y la agranda apenas para que no
    queden esquinas negras."""
    g = float(p.get("enderezar") or 0)
    if not g:
        return ""
    w, h = float(p.get("w") or 1920), float(p.get("h") or 1080)
    if w < h:
        w, h = h, w
    r = math.radians(abs(g))
    z = math.cos(r) + (w / h) * math.sin(r)
    return "rotate=%.6f:c=black,scale=iw*%.4f:ih*%.4f,crop=iw/%.4f:ih/%.4f," % (-math.radians(g), z, z, z, z)


def diapositiva_de_fondo(dec, diap, t):
    """Para los tramos sin cámara: la que diga decision.json en "fondo", si no la última diapositiva
    que se mostró antes de ese momento, y si no la de título."""
    for f in sorted(dec.get("fondo", []), key=lambda f: -float(f["desde"])):
        if float(f["desde"]) <= t + 0.05 and int(f["n"]) in diap:
            return diap[int(f["n"])]
    previas = [d for d in dec.get("diapositivas", []) if float(d["en"]) <= t + 0.05 and int(d["n"]) in diap]
    if previas:
        return diap[int(max(previas, key=lambda d: float(d["en"]))["n"])]
    return diap.get(1) or (diap[min(diap)] if diap else None)


def encoder():
    if CFG.get("encoder"):
        return CFG["encoder"]
    try:
        run([FFMPEG, "-v", "error", "-f", "lavfi", "-i", "color=black:s=256x144:d=0.2", "-c:v", "h264_nvenc", "-f", "null", "-"])
        return "h264_nvenc"
    except Exception:
        return "libx264"


def plan_partes(an, dec):
    """Lista de partes; cada una es una lista de piezas: video (con su fuente de audio) o imagen fija."""
    partes = an["partes"]
    tramos = dec.get("tramos") or [{"desde": 0, "hasta": an["total"]}]
    cortes_partes = sorted(float(x) for x in dec.get("nueva_parte_en", []))
    piezas = []
    for tr in tramos:
        if "imagen" in tr:
            piezas.append({"tipo": "imagen", "n": int(tr["imagen"]), "dur": float(tr.get("dur", 10)), "fundido": tr.get("fundido", True)})
            continue
        a, b = float(tr["desde"]), float(tr["hasta"])
        # partir por video y por cambio de fuente de audio
        for p in partes:
            for f in p["audio_por_tramo"]:
                lo, hi = max(a, f["desde"]), min(b, f["hasta"])
                if hi - lo > 0.04:
                    piezas.append({"tipo": "video", "parte": partes.index(p), "desde": lo, "hasta": hi, "audio": f["audio"], "off": f.get("off")})
    # dividir en partes de salida
    salida, cur = [], []
    for pz in piezas:
        if pz["tipo"] == "video":
            for c in cortes_partes:
                if pz["desde"] < c < pz["hasta"] - 0.04:
                    p1 = dict(pz, hasta=c)
                    cur.append(p1)
                    salida.append(cur)
                    cur = []
                    pz = dict(pz, desde=c)
                elif abs(pz["desde"] - c) < 0.04 and cur:
                    salida.append(cur)
                    cur = []
        cur.append(pz)
    if cur:
        salida.append(cur)
    return salida


def armar_parte(an, dec, piezas, out, enc, titulo=""):
    partes = an["partes"]
    diap = {d["n"]: d["archivo"] for d in an["diapositivas"]}
    inputs, filt, labels = [], [], []
    t_out = 0.0
    mapa = []  # (t_fuente_desde, t_fuente_hasta, t_salida_desde)
    norm_v = "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,setsar=1,format=yuv420p"
    tonemap = "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"
    # saltos: donde dos pedazos de video seguidos no son continuos (hubo un corte). Ahí la imagen hace un
    # fundido corto a negro y vuelve, y el sonido un fundido cortito, para que el corte no se vea de golpe.
    salto = [False] * (len(piezas) + 1)  # salto[k]: hay corte justo antes de la pieza k
    for k in range(1, len(piezas)):
        a, b = piezas[k - 1], piezas[k]
        if a["tipo"] == "video" and b["tipo"] == "video" and (a["parte"] != b["parte"] or abs(a["hasta"] - b["desde"]) > 0.05):
            salto[k] = True
    cortes_salida = []
    DIP = 0.3
    for k, pz in enumerate(piezas):
        if pz["tipo"] == "imagen":
            i = inputs.count("-i")
            inputs += ["-loop", "1", "-framerate", "30", "-t", "%.3f" % pz["dur"], "-i", diap[pz["n"]]]
            fo = ",fade=t=out:st=%.3f:d=1" % max(0, pz["dur"] - 1) if pz.get("fundido") else ""
            filt.append("[%d:v]%s%s[v%d]" % (i, norm_v, fo, k))
            filt.append("anullsrc=r=48000:cl=stereo,atrim=0:%.3f[a%d]" % (pz["dur"], k))
            labels.append("[v%d][a%d]" % (k, k))
            t_out += pz["dur"]
            continue
        p = partes[pz["parte"]]
        ss, du = pz["desde"] - p["inicio"], pz["hasta"] - pz["desde"]
        if p.get("solo_audio"):  # sin cámara: diapositiva del tema de fondo y el audio del grabador
            i = inputs.count("-i")
            fondo = diapositiva_de_fondo(dec, diap, pz["desde"])
            if fondo:
                inputs += ["-loop", "1", "-framerate", "30", "-t", "%.3f" % du, "-i", fondo]
                filt.append("[%d:v]%s[v%d]" % (i, norm_v, k))
            else:
                filt.append("color=c=black:s=1920x1080:r=30:d=%.3f,format=yuv420p,setsar=1[v%d]" % (du, k))
            inputs += ["-ss", "%.3f" % (ss + pz["off"]), "-t", "%.3f" % du, "-i", an["grabador"]["archivo"]]
            ai = inputs.count("-i") - 1
            filt.append("[%d:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:%.3f[a%d]" % (ai, du, k))
            labels.append("[v%d][a%d]" % (k, k))
            mapa.append((pz["desde"], pz["hasta"], t_out))
            t_out += du
            continue
        i = inputs.count("-i")
        inputs += ["-ss", "%.3f" % ss, "-t", "%.3f" % du, "-i", p["archivo"]]
        fx = ""
        if salto[k] and du > 2 * DIP:
            fx += ",fade=t=in:st=0:d=%.2f" % DIP
            cortes_salida.append(t_out)
        if salto[k + 1] and du > 2 * DIP:
            fx += ",fade=t=out:st=%.3f:d=%.2f" % (du - DIP, DIP)
        filt.append("[%d:v]%s%s%s%s[v%d]" % (i, tonemap if p.get("hdr") else "", enderezar(p), norm_v, fx, k))
        if pz["audio"] == "grabador" and an.get("grabador"):
            inputs += ["-ss", "%.3f" % (ss + pz["off"]), "-t", "%.3f" % du, "-i", an["grabador"]["archivo"]]
            ai = inputs.count("-i") - 1
            filt.append("[%d:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:%.3f[a%d]" % (ai, du, k))
        else:
            vi = i
            filt.append("[%d:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:%.3f[a%d]" % (vi, du, k))
        if (salto[k] or salto[k + 1]) and du > 1:
            af = []
            if salto[k]:
                af.append("afade=t=in:st=0:d=0.08")
            if salto[k + 1]:
                af.append("afade=t=out:st=%.3f:d=0.08" % (du - 0.08))
            filt[-1] = filt[-1].replace("[a%d]" % k, ",".join([""] + af) + "[a%d]" % k)
        labels.append("[v%d][a%d]" % (k, k))
        mapa.append((pz["desde"], pz["hasta"], t_out))
        t_out += du
    filt.append("%sconcat=n=%d:v=1:a=1[vb][ab]" % ("".join(labels), len(labels)))
    # diapositivas encima, con fundido de entrada y salida
    last = "vb"
    ov = 0
    fin_ultima = -99.0
    for d in dec.get("diapositivas", []):
        n, t_src, dur = int(d["n"]), float(d["en"]), float(d.get("dur", 8))
        t_o = None
        for a, b, o in mapa:
            if a - 0.05 <= t_src < b:
                t_o = o + (t_src - a)
                break
        if t_o is None or n not in diap:
            continue
        # si la diapositiva llega justo después de un corte, la adelantamos para que el corte quede tapado
        for c in cortes_salida:
            if c - 1.0 < t_o <= c + 4.0:
                nuevo = max(0.0, c - 1.3)
                if nuevo >= fin_ultima + 0.5:
                    dur += t_o - nuevo
                    t_o = nuevo
                break
        dur = min(dur, max(1.5, t_out - t_o))
        ii = inputs.count("-i")
        inputs += ["-loop", "1", "-framerate", "30", "-t", "%.3f" % dur, "-i", diap[n]]
        fi = d.get("fundido_entrada", True)
        fo = d.get("fundido_salida", True)
        fx = ("fade=t=in:st=0:d=1:alpha=1," if fi else "") + ("fade=t=out:st=%.3f:d=1:alpha=1," % max(0, dur - 1) if fo else "")
        filt.append("[%d:v]scale=1920:1080,format=rgba,%ssetpts=PTS-STARTPTS+%.3f/TB[o%d]" % (ii, fx, t_o, ov))
        filt.append("[%s][o%d]overlay=eof_action=pass:enable='between(t,%.3f,%.3f)'[c%d]" % (last, ov, t_o, t_o + dur, ov))
        last = "c%d" % ov
        fin_ultima = t_o + dur
        ov += 1
    # bitrate para no pasar los 3 GB
    br = min(float(CFG.get("mbps", 7.5)), (MAX_PARTE * 8 / max(60.0, t_out)) / 1e6 * 0.92 - 0.2)
    br = max(1.5, br)
    venc = (["-c:v", "h264_nvenc", "-preset", "p5", "-rc", "vbr", "-b:v", "%.2fM" % br, "-maxrate", "%.2fM" % (br * 1.3), "-bufsize", "%.2fM" % (br * 2)]
            if enc == "h264_nvenc" else
            ["-c:v", "libx264", "-preset", CFG.get("x264_preset", "veryfast"), "-b:v", "%.2fM" % br, "-maxrate", "%.2fM" % (br * 1.3), "-bufsize", "%.2fM" % (br * 2)])
    cmd = [FFMPEG, "-v", "error", "-y"] + inputs + ["-filter_complex", ";".join(filt), "-map", "[%s]" % last, "-map", "[ab]"] + venc + \
          ["-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-metadata", "title=" + (titulo or os.path.splitext(os.path.basename(out))[0]), "-movflags", "+faststart", out]
    script = out + ".filtro.txt"
    with open(script, "w", encoding="utf-8") as f:
        f.write(" ".join('"%s"' % c if " " in c else c for c in cmd))
    run(cmd)
    return t_out


def armar(nombre):
    cd = os.path.join(TRABAJO, nombre)
    an = leer(os.path.join(cd, "analisis.json"))
    dec = leer(os.path.join(cd, "decision.json"))
    previo = leer(os.path.join(cd, "estado.json"), {}) or {}
    if any(sv.get("guardado") for sv in previo.get("salida", [])):
        guardar_version_anterior(previo)
    estado(cd, paso="armando", salida=[])
    enc = encoder()
    log("Armando el video:", nombre, "con", enc)
    out_dir = os.path.join(cd, "salida")
    shutil.rmtree(out_dir, ignore_errors=True)
    os.makedirs(out_dir)
    planes = plan_partes(an, dec)
    titulos = dec.get("titulos") or []
    c = an["clase"]
    # sin la carrera en el nombre: hay clases que se comparten entre carreras, y el nombre del archivo es lo
    # que muestran los reproductores al empezar el video
    base = re.sub(r'[\\/:*?"<>|]+', "-", c.get("title") or "Clase")
    hechas = []
    for i, pzs in enumerate(planes):
        tit = titulos[i] if i < len(titulos) else ("Parte %d" % (i + 1) if len(planes) > 1 else "Clase completa")
        out = os.path.join(out_dir, "%s - %s.mp4" % (base, tit if len(planes) > 1 else "Clase"))
        try:
            dur = armar_parte(an, dec, pzs, out, enc, os.path.splitext(os.path.basename(out))[0])
        except Exception:
            shutil.rmtree(out_dir, ignore_errors=True)
            raise
        size = os.path.getsize(out)
        if size >= 3.0e9:
            raise RuntimeError("La %s salió de %.2f GB (más de 3 GB)." % (tit, size / 1e9))
        real = probe(out)["dur"]
        if abs(real - dur) > 2:
            raise RuntimeError("La %s salió de %s en vez de %s." % (tit, hms(real), hms(dur)))
        hechas.append({"archivo": out, "titulo": tit, "duracion": round(real, 1), "gb": round(size / 1024 ** 3, 2)})
        log("  %s: %s, %.2f GB" % (tit, hms(real), size / 1024 ** 3))
    estado(cd, paso="subiendo", salida=hechas)
    return hechas


# ---------------------------------------------------------------- 4. subir
def guardar_terminado(s):
    """El video terminado se guarda en "Clases COMPLETAS 2026" (no se borra nunca)."""
    if s.get("guardado") or not os.path.exists(s["archivo"]):
        return
    os.makedirs(TERMINADAS, exist_ok=True)
    final = os.path.join(TERMINADAS, os.path.basename(s["archivo"]))
    if os.path.exists(final):
        final = final[:-4] + " (%s).mp4" % datetime.datetime.now().strftime("%Y-%m-%d %H%M")
    shutil.move(s["archivo"], final)
    s["guardado"] = final
    log("  Guardado en", final)


def subir(nombre):
    import requests
    cd = os.path.join(TRABAJO, nombre)
    e = leer(os.path.join(cd, "estado.json"), {})
    an = leer(os.path.join(cd, "analisis.json"))
    dec = leer(os.path.join(cd, "decision.json"), {})
    c = an["clase"]
    partes = []
    for s in e.get("salida", []):
        if s.get("url"):
            guardar_terminado(s)
            partes.append({"url": s["url"], "titulo": s["titulo"], "duracion": s["duracion"], "archivo": s.get("guardado", "")})
            continue
        log("  Subiendo", os.path.basename(s["archivo"]), "(%.2f GB)…" % s["gb"])
        u = api("subir", clase=c["id"], nombre=os.path.basename(s["archivo"]))["uploadUrl"]
        url = u + ("&" if "?" in u else "?") + "filename=" + requests.utils.quote(os.path.basename(s["archivo"]))
        with open(s["archivo"], "rb") as f:
            r = requests.put(url, data=f, headers={"Content-Type": "video/mp4"}, timeout=6 * 3600)
        j = r.json()
        if not (j.get("file") or {}).get("url"):
            raise RuntimeError("Wix no devolvió el link del video: " + r.text[:300])
        s["url"] = j["file"]["url"]
        guardar_terminado(s)
        estado(cd, salida=e["salida"])
        partes.append({"url": s["url"], "titulo": s["titulo"], "duracion": s["duracion"], "archivo": s.get("guardado", "")})
    r = api("listo", clase=c["id"], partes=partes, informe=dec.get("informe", []))
    shutil.rmtree(os.path.join(cd, "salida"), ignore_errors=True)  # solo quedan temporales del armado
    estado(cd, paso="esperando-aprobacion", mail_a=r.get("a"), revisado=time.time())
    if r.get("enviados") == 0:
        log("  Subido, pero el mail de aviso NO salió (revisar el cupo de mails). Igual se puede aprobar desde habitat-cfm.org/edicion")
    else:
        log("  Subido y avisado a", r.get("a"))


# ---------------------------------------------------------------- 5. limpiar
def limpiar(nombre, motivo):
    """La clase ya está publicada: se borran solo los temporales de la edición
    (la carpeta Trabajo de la clase). Los originales y los videos terminados no se tocan."""
    cd = os.path.join(TRABAJO, nombre)
    liberado = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(cd) for f in fs)
    hechas = leer(HECHAS_P, []) or []
    if nombre not in hechas:
        escribir(HECHAS_P, hechas + [nombre])
    shutil.rmtree(cd, ignore_errors=True)
    if os.path.exists(cd):  # algún archivo quedó tomado: se reintenta en la próxima pasada
        raise RuntimeError("No pude borrar del todo la carpeta de trabajo (algún archivo está abierto).")
    log("Limpieza de temporales de %s (%s): se liberaron %.2f GB" % (nombre, motivo, liberado / 1024 ** 3))


def revisar_aprobacion(nombre):
    """Cada 2 horas pregunta a la web si Cris ya aprobó y publicó la clase."""
    cd = os.path.join(TRABAJO, nombre)
    e = leer(os.path.join(cd, "estado.json"), {}) or {}
    if time.time() - float(e.get("revisado", 0)) < 2 * 3600:
        return
    an = leer(os.path.join(cd, "analisis.json"), {}) or {}
    c = an.get("clase") or e.get("clase") or {}
    try:
        r = api("clase", programa=c.get("programa", ""), fecha=c.get("fecha", ""))
    except requests.exceptions.RequestException as ex:  # sin internet un rato: se vuelve a preguntar después
        log("  No pude consultar la web por", nombre, "(%s); pruebo más tarde." % type(ex).__name__)
        return
    if r.get("estado") == "Subida" or r.get("aprobado"):
        limpiar(nombre, "publicada en el Campus")
    else:
        estado(cd, revisado=time.time())


def limpiar_restos():
    """Por si un corte de luz dejó temporales sueltos."""
    for d in glob.glob(os.path.join(TRABAJO, "*", "_tmp")) + glob.glob(os.path.join(TRABAJO, "*", "_tmp", "_frames")):
        if time.time() - os.path.getmtime(d) > 12 * 3600:
            shutil.rmtree(d, ignore_errors=True)


# ---------------------------------------------------------------- ciclo
def guardar_version_anterior(previo):
    """Cuando una clase se vuelve a editar, los videos de la edición anterior quedan como "(versión anterior)"."""
    for sv in previo.get("salida", []):
        g = sv.get("guardado") or ""
        for cand in (g, os.path.join(os.path.dirname(g), sin_carrera(os.path.basename(g)))):
            if cand and os.path.exists(cand):
                nuevo = os.path.splitext(cand)[0] + " (versión anterior).mp4"
                if not os.path.exists(nuevo):
                    os.rename(cand, nuevo)
                    log("  Edición anterior guardada como", os.path.basename(nuevo))
                break


def sin_carrera(nombre_archivo):
    """'Adoración - Bajo la superficie - Parte 1.mp4' -> 'Bajo la superficie - Parte 1.mp4'"""
    for p in PROGRAMAS:
        for v in {p, sin_acento(p).capitalize()}:
            if nombre_archivo.startswith(v + " - "):
                return nombre_archivo[len(v) + 3:]
    return nombre_archivo


def renombrar_terminados():
    """Una sola vez: los videos ya terminados pierden la carrera del nombre (hay clases compartidas)."""
    if not os.path.isdir(TERMINADAS):
        return
    for f in os.listdir(TERMINADAS):
        nuevo = sin_carrera(f)
        if nuevo != f and f.lower().endswith(".mp4"):
            a, b = os.path.join(TERMINADAS, f), os.path.join(TERMINADAS, nuevo)
            if os.path.exists(b):
                continue
            try:
                os.rename(a, b)
            except OSError:
                continue  # abierto en algún reproductor: se intenta en la próxima pasada
            log("Renombrado sin la carrera:", nuevo)
            for est in glob.glob(os.path.join(TRABAJO, "*", "estado.json")):
                e = leer(est, {}) or {}
                cambio = False
                for sv in e.get("salida", []):
                    if sv.get("guardado") == a:
                        sv["guardado"] = b
                        cambio = True
                if cambio:
                    estado(os.path.dirname(est), salida=e["salida"])


def proceso_vivo(pid):
    """¿Sigue andando la pasada anterior? (si la compu se reinició o el programa se cerró, el candado no vale)."""
    try:
        if os.name == "nt":
            out = subprocess.run(["tasklist", "/FI", "PID eq %d" % int(pid), "/NH"], capture_output=True, text=True,
                                 creationflags=0x08000000).stdout
            return str(int(pid)) in out and "python" in out.lower()
        os.kill(int(pid), 0)
        return True
    except Exception:
        return False


def sumar_diapositivas(nombre):
    """Si la clase se preparó sin presentación y después la agregaron en Presentaciones, la suma
    (sin volver a transcribir). Solo mientras espera la decisión de los cortes."""
    cd = os.path.join(TRABAJO, nombre)
    an = leer(os.path.join(cd, "analisis.json"))
    if not an or an.get("diapositivas"):
        return
    imgs, docs, de = buscar_presentacion(an["clase"].get("title", ""), nombre)
    if not de:
        return
    log("Diapositivas nuevas para", nombre, ":", de)
    slides = diapositivas(imgs, docs, os.path.join(cd, "diapos"))
    an["diapositivas"] = [{"n": s["n"], "archivo": s["archivo"], "original": s["original"]} for s in slides]
    an["en_la_tele"] = []
    escribir(os.path.join(cd, "analisis.json"), an)


def sin_suspender():
    """Mientras el programa trabaja, Windows no suspende la compu."""
    if os.name == "nt":
        try:
            import ctypes
            ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)  # ES_CONTINUOUS | ES_SYSTEM_REQUIRED
        except Exception:
            pass


def vigilante(limite=4 * 3600):
    """Si el programa pasa 4 horas sin avanzar (se trabó), se cierra solo: la próxima revisión retoma la clase."""
    def mirar():
        while True:
            time.sleep(60)
            if time.time() - ULTIMO_AVANCE[0] > limite:
                log("Me trabé más de 4 horas sin avanzar: me cierro y la próxima revisión retoma.")
                os._exit(3)
    threading.Thread(target=mirar, daemon=True).start()


def una_pasada():
    sin_suspender()
    vigilante()
    os.makedirs(TRABAJO, exist_ok=True)
    lock = os.path.join(TRABAJO, "_corriendo.lock")
    if os.path.exists(lock) and time.time() - os.path.getmtime(lock) < 8 * 3600 and proceso_vivo(open(lock).read().strip()):
        return
    open(lock, "w").write(str(os.getpid()))
    try:
        for nombre in clases_nuevas():
            try:
                preparar(nombre)
            except Exception as ex:
                fallo(nombre, "preparar", ex)
        for cd in sorted(glob.glob(os.path.join(TRABAJO, "*", "estado.json"))):
            nombre = os.path.basename(os.path.dirname(cd))
            e = leer(cd, {}) or {}
            paso = e.get("paso")
            try:
                if paso == "preparando":  # la pasada anterior se cortó a mitad (se apagó o suspendió la compu)
                    n_prep = int(e.get("cortes_prep", 0)) + 1
                    if n_prep > 3:
                        estado(os.path.dirname(cd), paso="error", error="La preparación se cortó 3 veces sin terminar.", en="preparar")
                        avisar_problema(nombre, "La preparación de esta clase se cortó 3 veces sin terminar (¿la compu se apaga o se suspende?). Cuando esté resuelto, se reintenta con «reintentar.bat».")
                        continue
                    log("Retomo la preparación que se había cortado:", nombre)
                    shutil.rmtree(os.path.join(os.path.dirname(cd), "_tmp"), ignore_errors=True)
                    estado(os.path.dirname(cd), cortes_prep=n_prep)
                    preparar(nombre)
                elif paso == "esperando-decision" and not os.path.exists(os.path.join(os.path.dirname(cd), "decision.json")):
                    sumar_diapositivas(nombre)
                elif paso == "esperando-decision" and os.path.exists(os.path.join(os.path.dirname(cd), "decision.json")):
                    armar(nombre)
                    subir(nombre)
                elif paso == "armando":  # el armado se cortó a mitad: se vuelve a armar
                    log("Retomo el armado que se había cortado:", nombre)
                    armar(nombre)
                    subir(nombre)
                elif paso == "subiendo":
                    subir(nombre)
                elif paso == "esperando-aprobacion":
                    revisar_aprobacion(nombre)
            except Exception as ex:
                fallo(nombre, paso, ex)
        limpiar_restos()
        renombrar_terminados()
        shutil.rmtree(os.path.join(TRABAJO, "_zip"), ignore_errors=True)
    finally:
        try:
            os.remove(lock)
        except Exception:
            pass


def fallo(nombre, paso, ex):
    cd = os.path.join(TRABAJO, nombre)
    os.makedirs(cd, exist_ok=True)
    e = leer(os.path.join(cd, "estado.json"), {}) or {}
    intentos = int(e.get("intentos", 0)) + 1
    detalle = "%s: %s" % (type(ex).__name__, ex)
    log("ERROR en", nombre, "(" + str(paso) + "):", detalle)
    log(traceback.format_exc())
    if intentos >= 3 or isinstance(ex, RuntimeError) and "No encontré" in str(ex) or "clase cargada" in str(ex) or "más de una clase" in str(ex):
        estado(cd, paso="error", error=detalle, en=paso, intentos=intentos)
        avisar_problema(nombre, "No pude seguir con esta clase (%s).\n\n%s\n\nCuando esté resuelto, se reintenta con «reintentar.bat»." % (paso, detalle))
    else:
        estado(cd, intentos=intentos, ultimo_error=detalle)


def mostrar_estado():
    for cd in sorted(glob.glob(os.path.join(TRABAJO, "*", "estado.json"))):
        e = leer(cd, {})
        print("%-55s %-22s %s" % (os.path.basename(os.path.dirname(cd))[:55], e.get("paso"), e.get("error", "")))


if __name__ == "__main__":
    if "--estado" in sys.argv:
        mostrar_estado()
    elif "--reintentar" in sys.argv:
        n = sys.argv[sys.argv.index("--reintentar") + 1]
        cd = os.path.join(TRABAJO, n)
        e = leer(os.path.join(cd, "estado.json"), {}) or {}
        nuevo = "esperando-decision" if os.path.exists(os.path.join(cd, "analisis.json")) else None
        if e.get("en") == "subiendo":
            nuevo = "subiendo"
        if nuevo:
            estado(cd, paso=nuevo, intentos=0, error="")
        else:
            shutil.rmtree(cd, ignore_errors=True)  # solo temporales: los originales siguen en su carpeta
        print("Listo, se reintenta en la próxima pasada.")
    else:
        una_pasada()

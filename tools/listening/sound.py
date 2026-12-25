"""What the listening tools share: reading sound, one loudness for every file, and writing it out as MP3."""
import hashlib, json, pathlib, re, subprocess
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
WORK = HERE / ".work"
OUT = ROOT / "public" / "du-lieu" / "nghe"
DATA = ROOT / "src" / "content" / "audio"
RATE = 24000
"""how loud every file is, and the highest a peak may go"""
LUFS, PEAK = -17.0, 0.79


def ffmpeg(*args, data=None):
    done = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin" if data is None else "-y", *map(str, args)], input=data, capture_output=True)
    if done.returncode:
        raise SystemExit(done.stderr.decode("utf-8", "replace")[-2000:])
    return done


def read(path, start=None, end=None, rate=RATE):
    """The sound of a file, or of a part of it, as one channel of floats."""
    cut = [] if start is None else ["-ss", f"{start:.3f}", "-t", f"{end - start:.3f}"]
    raw = ffmpeg("-v", "error", *cut, "-i", path, "-ac", 1, "-ar", rate, "-f", "f32le", "-").stdout
    return np.frombuffer(raw, np.float32).copy()


def silence(seconds):
    return np.zeros(int(RATE * seconds), np.float32)


def fade(x, inward=0.03, outward=0.06):
    x = x.copy()
    a, b = int(RATE * inward), int(RATE * outward)
    x[:a] *= np.linspace(0, 1, a, dtype=np.float32)
    x[-b:] *= np.linspace(1, 0, b, dtype=np.float32)
    return x


def loudness(x):
    log = ffmpeg("-y", "-f", "f32le", "-ar", RATE, "-ac", 1, "-i", "-", "-af", "ebur128", "-f", "null", "-", data=x.tobytes()).stderr.decode("utf-8", "replace")
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


def level(x):
    """At the common loudness; what would then be too loud (a cough, a door) is held back."""
    for _ in range(3):
        x = x * 10 ** ((LUFS - loudness(x)) / 20)
        size = int(RATE * 0.01)
        peaks = np.abs(np.pad(x, (0, -len(x) % size))).reshape(-1, size).max(1)
        hold = np.minimum(1, PEAK / np.maximum(peaks, 1e-6))
        hold = np.minimum.reduce([hold, np.roll(hold, 1), np.roll(hold, -1)])
        x = x * np.interp(np.arange(len(x)), (np.arange(len(hold)) + 0.5) * size, hold).astype(np.float32)
    return np.clip(x, -0.95, 0.95)


def write(name, x):
    """The MP3 under a name that changes with what is in it, and its size. Older files of the same name go."""
    OUT.mkdir(parents=True, exist_ok=True)
    mp3 = ffmpeg("-y", "-f", "f32le", "-ar", RATE, "-ac", 1, "-i", "-", "-map_metadata", -1, "-fflags", "+bitexact", "-c:a", "libmp3lame", "-b:a", "48k", "-f", "mp3", "-", data=x.astype(np.float32).tobytes()).stdout
    file = f"{name}.{hashlib.sha256(mp3).hexdigest()[:8]}.mp3"
    for old in OUT.glob(f"{name}.*.mp3"):
        if old.name != file:
            old.unlink()
    (OUT / file).write_bytes(mp3)
    return f"/du-lieu/nghe/{file}", len(mp3)


def signature(lines):
    """A short mark of the words of a text: the site's tests compare it with the text the learner sees."""
    return hashlib.sha256("\n".join(lines).encode("utf-8")).hexdigest()[:8]


def save(name, rows):
    DATA.mkdir(parents=True, exist_ok=True)
    (DATA / name).write_text(json.dumps(rows, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")

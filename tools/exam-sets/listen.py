"""
What somebody else hears in the recordings: each is written down by faster-whisper and set beside its lines, and the
places where the two differ are printed, to be looked at (a number written another way is no fault).

    tools/listening/.work/venv/Scripts/python -X utf8 tools/exam-sets/listen.py [slug ...]
"""
import difflib, json, pathlib, re, subprocess, sys
import numpy
from faster_whisper import WhisperModel

WORK = pathlib.Path(__file__).resolve().parent / ".work"
model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=8)
plain = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())

for times in sorted((WORK / "times").glob("*.json")):
    slug = times.stem
    if sys.argv[1:] and not any(slug.startswith(x) for x in sys.argv[1:]):
        continue
    t = json.loads(times.read_text(encoding="utf8"))
    kept = WORK / "heard" / f"{slug}.json"
    if kept.exists() and json.loads(kept.read_text(encoding="utf8"))["key"] == t["key"]:
        words = json.loads(kept.read_text(encoding="utf8"))["words"]
    else:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(WORK / "cut" / f"{slug}.mp3"), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], check=True, capture_output=True).stdout
        sound = numpy.frombuffer(raw, dtype=numpy.int16).astype(numpy.float32) / 32768
        segments, _ = model.transcribe(sound, beam_size=5, vad_filter=False, condition_on_previous_text=False)
        words = [w for s in segments for w in s.text.split()]
        kept.parent.mkdir(exist_ok=True)
        kept.write_text(json.dumps({"key": t["key"], "words": words}), encoding="utf8")
    said = " ".join(t["said"]).replace("—", " ").split()
    a, b = [plain(w) for w in said], [plain(w) for w in words]
    match = difflib.SequenceMatcher(None, a, b, autojunk=False)
    far = [f"{' '.join(said[i1:i2]) or '-'} => {' '.join(words[j1:j2]) or '-'}" for op, i1, i2, j1, j2 in match.get_opcodes() if op != "equal" and "".join(a[i1:i2]) != "".join(b[j1:j2])]
    print(f"{slug}: {match.ratio():.3f}  " + " | ".join(far), flush=True)

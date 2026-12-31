"""
The stories of our own, said by the synthetic voice (Kokoro-82M), and when each paragraph begins.

    tools/listening/.work/venv/Scripts/python -X utf8 tools/stories/say.py [slug ...]

Reads .work/made/<slug>.json; writes .work/cut/<slug>.mp3 and .work/times/<slug>.json, for build.ts. One voice tells a
story whole, sentence by sentence, with a breath between two of them. How names are said: ../listening/voices.json and
say.json here. A story is said again only when its text, its voice or the pace has changed.
"""
import hashlib, json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
WORK = HERE / ".work"
sys.path.insert(0, str(HERE.parent / "listening"))
import numpy as np
from sound import RATE, ffmpeg, level, silence
import voice

voice.spec["say"].update(json.loads((HERE / "say.json").read_text(encoding="utf8")))
# longer names first: "Hoi An" before "An"
voice.spec["say"] = dict(sorted(voice.spec["say"].items(), key=lambda x: -len(x[0])))
TELLERS = ["bf_emma", "am_michael", "bm_george", "af_heart"]
"""the most words a minute inside the sentences, and the breath after a sentence and a paragraph"""
PACE = {"A1": 125, "A2": 142}
BREATH = {"A1": (0.45, 0.95), "A2": (0.35, 0.8)}
stories = json.loads((HERE / "list.json").read_text(encoding="utf8"))
own = [s for s, x in stories.items() if x.get("own")]


def sentences(text):
    """Cut where a sentence ends; what stands in quotation marks stays with its marks."""
    return [s for s in re.split(r'(?<=[.!?])\s+(?=["A-Z])|(?<=[.!?]")\s+(?=["A-Z])', re.sub(r"\b(Mr|Mrs)\.", r"\1", text)) if s.strip()]


def say(slug):
    level_, teller = stories[slug]["level"], TELLERS[own.index(slug) % len(TELLERS)]
    en = json.loads((WORK / "made" / f"{slug}.json").read_text(encoding="utf8"))["en"]
    paras = [sentences(p) for p in en]
    lang = "en-gb" if teller[0] == "b" else "en-us"
    script = [[voice.sounds(s.replace('"', ""), lang) for s in p] for p in paras]
    key = hashlib.sha256(json.dumps([script, teller, PACE[level_], BREATH[level_], 1]).encode()).hexdigest()[:16]
    times_file, target = WORK / "times" / f"{slug}.json", WORK / "cut" / f"{slug}.mp3"
    if times_file.exists() and target.exists() and json.loads(times_file.read_text(encoding="utf8")).get("key") == key:
        return print(f"{slug}: as before", flush=True)
    words = sum(len(s.split()) for p in paras for s in p)
    speed = voice.spec["speed"][teller] * (1 if level_ == "A1" else 1.1)
    for _ in range(3):
        parts, at, now, spoken = [silence(0.3)], [], 0.3, 0.0
        for p in script:
            at.append(round(max(0, now - 0.15), 1))
            for i, phonemes in enumerate(p):
                x, _rate = voice.speaker.create(phonemes, voice=teller, speed=max(0.62, speed), is_phonemes=True)
                gap = silence(BREATH[level_][i + 1 == len(p)])
                parts += [x.astype(np.float32), gap]
                now += (len(x) + len(gap)) / RATE
                spoken += len(x) / RATE
        pace = words / spoken * 60
        if pace <= PACE[level_] * 1.03 or speed <= 0.62:
            break
        speed *= PACE[level_] / pace
    sound = level(np.concatenate(parts))
    target.parent.mkdir(parents=True, exist_ok=True)
    times_file.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg("-y", "-f", "f32le", "-ar", RATE, "-ac", 1, "-i", "-", "-map_metadata", -1, "-fflags", "+bitexact", "-c:a", "libmp3lame", "-b:a", "40k", str(target), data=sound.tobytes())
    times_file.write_text(json.dumps({"seconds": round(len(sound) / RATE), "at": at, "key": key, "said": en}), encoding="utf8")
    print(f"{slug}: {teller}, {words} words, {len(sound) / RATE:.0f} s, {pace:.0f} words a minute", flush=True)


for slug in sys.argv[1:] or own:
    if (WORK / "made" / f"{slug}.json").exists():
        say(slug)
    else:
        print(f"{slug}: not written yet", flush=True)

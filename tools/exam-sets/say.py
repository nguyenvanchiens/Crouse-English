"""
The recordings of the exam practice, said by the synthetic voices (Kokoro-82M), and when each line begins.

    tools/listening/.work/venv/Scripts/python -X utf8 tools/exam-sets/say.py [slug ...]

Reads .work/made/<slug>.json; writes .work/cut/<slug>-<part>.mp3 and .work/times/<slug>-<part>.json, for build.ts. What
is said in a part is saidIn() of src/lib/exam-set-page.ts, in the same order. A part is said again only when its text,
its voices or the pace has changed.
"""
import hashlib, json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
WORK = HERE / ".work"
sys.path.insert(0, str(HERE.parent / "listening"))
import numpy as np
from sound import RATE, ffmpeg, level, silence
import voice

voice.spec["say"].update(json.loads((HERE.parent / "stories" / "say.json").read_text(encoding="utf8")))
voice.spec["say"].update(json.loads((HERE / "say.json").read_text(encoding="utf8")))
voice.spec["say"] = dict(sorted(voice.spec["say"].items(), key=lambda x: -len(x[0])))
"""words a minute inside the sentences"""
PACE = {"A2": 142, "B1": 152, "B2": 165, "C1": 175}
"""the breath after a sentence, after a line, between two who answer each other, between two recordings of their own"""
BREATH, LINE, TURN, APART = 0.3, 0.5, 0.35, 2.5
"""who asks the examiner's questions, and who gives the model talk"""
EXAMINER, SPEAKERS = "bm_george", ["bf_emma", "am_michael"]
"""how fast each set of voices had to speak for its pace: where the next part of theirs begins from"""
found = {}
sets = json.loads((HERE / "list.json").read_text(encoding="utf8"))


def sentences(text):
    return [s for s in re.split(r'(?<=[.!?])\s+(?=["A-Z0-9])|(?<=[.!?]")\s+(?=["A-Z])', re.sub(r"\b(Mr|Mrs|Dr)\.", r"\1", text)) if s.strip()]


def script_of(part, i):
    """[voice, text, silence after it] of every line."""
    if part["kind"] == "listen":
        lines = part["lines"]
        who = [x.get("who", "") for x in lines]
        # each of them speaks once and is over: recordings side by side, not a talk
        blocks = [w for k, w in enumerate(who) if k == 0 or w != who[k - 1]]
        apart = len(set(blocks)) == len(blocks)
        gap = lambda k: 0.3 if k + 1 == len(lines) else LINE if who[k] == who[k + 1] else APART if apart else TURN
        return [[x["voice"], x["en"], gap(k)] for k, x in enumerate(lines)]
    if part["kind"] == "talk":
        return [[SPEAKERS[i % 2], x, 0.7] for x in part["model"]] + [[EXAMINER, f["q"], 0.7] for f in part["follow"]]
    if part["kind"] == "discuss":
        return [[part["voice"], t["partner"], 0.7] for t in part["turns"]]
    return []


def say(slug, i, part):
    script = script_of(part, i)
    if not script:
        return
    most = PACE[sets[slug]["level"]]
    said = [text for _, text, _ in script]
    lines = [(v, [voice.sounds(s.replace('"', ""), "en-gb" if v[0] == "b" else "en-us") for s in sentences(text)], gap) for v, text, gap in script]
    key = hashlib.sha256(json.dumps([lines, most, BREATH, 1]).encode()).hexdigest()[:16]
    times_file, target = WORK / "times" / f"{slug}-{i + 1}.json", WORK / "cut" / f"{slug}-{i + 1}.mp3"
    if times_file.exists() and target.exists() and json.loads(times_file.read_text(encoding="utf8")).get("key") == key:
        return
    words = sum(len(t.split()) for t in said)
    who = (most, *sorted({v for v, _, _ in lines}))
    factor = found.get(who, most / 132)
    for _ in range(4):
        parts, at, now, spoken = [silence(0.3)], [], 0.3, 0.0
        for v, phonemes, gap in lines:
            at.append(round(max(0, now - 0.1), 2))
            for k, ph in enumerate(phonemes):
                x, _rate = voice.speaker.create(ph, voice=v, speed=min(1.1, max(0.62, voice.spec["speed"][v] * factor)), is_phonemes=True)
                rest = silence(gap if k + 1 == len(phonemes) else BREATH)
                parts += [x.astype(np.float32), rest]
                now += (len(x) + len(rest)) / RATE
                spoken += len(x) / RATE
        pace = words / spoken * 60
        if most * 0.95 <= pace <= most * 1.03:
            break
        factor *= most / pace
    found[who] = factor
    sound = level(np.concatenate(parts))
    target.parent.mkdir(parents=True, exist_ok=True)
    times_file.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg("-y", "-f", "f32le", "-ar", RATE, "-ac", 1, "-i", "-", "-map_metadata", -1, "-fflags", "+bitexact", "-c:a", "libmp3lame", "-b:a", "40k", str(target), data=sound.tobytes())
    times_file.write_text(json.dumps({"seconds": round(len(sound) / RATE, 1), "at": at, "key": key, "said": said}), encoding="utf8")
    print(f"{slug}-{i + 1}: {len(said)} lines, {words} words, {len(sound) / RATE:.0f} s, {pace:.0f} words a minute", flush=True)


for slug in sys.argv[1:] or sets:
    made = WORK / "made" / f"{slug}.json"
    if not made.exists():
        print(f"{slug}: not written yet", flush=True)
        continue
    for i, part in enumerate(json.loads(made.read_text(encoding="utf8"))["parts"]):
        say(slug, i, part)

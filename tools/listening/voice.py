"""
The synthetic voices (Kokoro-82M, Apache 2.0): what a line sounds like, and lines said one after another at a learner's
pace. Needs the package kokoro-onnx (Python 3.12), with kokoro-v1.0.onnx and voices-v1.0.bin of its releases in KOKORO
(default: .work/kokoro). Which voice says what, how fast each one speaks (`speed` in A1, `faster` for the courses after it), and
how names are said: voices.json.
"""
import hashlib, json, os, pathlib, re
import numpy as np
from kokoro_onnx import Kokoro
from sound import HERE, OUT, RATE, WORK, level, silence, write

PACE, SLOWEST = 132, 0.66
"""the most words a minute inside the lines in A1 (the real people of the passages say 120), and the least speed for that"""
home = pathlib.Path(os.environ.get("KOKORO", WORK / "kokoro"))
speaker = Kokoro(str(home / "kokoro-v1.0.onnx"), str(home / "voices-v1.0.bin"))
spec = json.loads((HERE / "voices.json").read_text(encoding="utf-8"))


def sounds(text, lang):
    """How a line is said: letters one by one, names as here in Vietnam."""
    text = re.sub(r"\b[A-Z](?:-[A-Z])+\b", lambda m: ", ".join(m[0].split("-")), text)
    out = []
    for part in re.split(r"\b((?:" + "|".join(spec["say"]) + r")(?:'s)?)\b", text):
        name = part.removesuffix("'s")
        if name in spec["say"]:
            out.append(spec["say"][name] + ("" if name == part else "s" if spec["say"][name][-1] in "ptkf" else "z"))
        elif part.strip():
            said = speaker.tokenizer.phonemize(part, lang)
            out.append(said if part[0] not in " " else " " + said.lstrip())
            if part[-1] == " ":
                out[-1] = out[-1].rstrip() + " "
        else:
            out.append(part)
    return re.sub(r" +", " ", "".join(out)).strip()


def one_after_another(file, key, lines, pause, faster=1):
    """
    `lines`: [voice, text]. All of them in one file, `pause` seconds apart, and when each is said. Said once, it is not
    said again until its text, its voices, their speed or `key` change. `faster`: than the lines of A1, times over.
    """
    most = PACE * faster
    script = [(voice, spec["speed"][voice] * faster, sounds(text, "en-gb" if voice[0] == "b" else "en-us")) for voice, text in lines]
    kept = WORK / "said" / f"{hashlib.sha256(json.dumps([key, pause, most, SLOWEST, script]).encode()).hexdigest()[:20]}.json"
    if kept.exists():
        row = json.loads(kept.read_text(encoding="utf-8"))
        if (OUT / pathlib.Path(row["src"]).name).exists():
            return row
    words = sum(len(text.split()) for _, text in lines)
    factor = 1.0
    for _ in range(3):
        parts, times, at, spoken = [silence(0.15)], [], 0.15, 0.0
        for i, (voice, speed, phonemes) in enumerate(script):
            x, rate = speaker.create(phonemes, voice=voice, speed=max(SLOWEST, speed * factor), is_phonemes=True)
            assert rate == RATE
            x = x.astype(np.float32)
            gap = silence(pause if i + 1 < len(script) else 0.3)
            times.append([round(at - 0.05, 2), round(at + len(x) / RATE + 0.1, 2)])
            parts += [x, gap]
            at += (len(x) + len(gap)) / RATE
            spoken += len(x) / RATE
        pace = words / spoken * 60
        if pace <= most * 1.03:
            break
        factor *= most / pace
    x = level(np.concatenate(parts))
    src, size = write(file, x)
    row = {"src": src, "seconds": round(len(x) / RATE, 2), "bytes": size, "lines": times}
    kept.parent.mkdir(parents=True, exist_ok=True)
    kept.write_text(json.dumps(row), encoding="utf-8")
    return row

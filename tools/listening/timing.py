"""When each line of a text is said in a sound, by speech recognition; and where what is said differs from the text."""
import difflib, functools, hashlib, json, os, re
import numpy as np
from sound import RATE, WORK

NAME = os.environ.get("WHISPER", "large-v3-turbo")
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split()


@functools.cache
def model():
    from faster_whisper import WhisperModel
    return WhisperModel(NAME, device="cpu", compute_type="int8", cpu_threads=int(os.environ.get("THREADS", "6")))


def listen(x):
    """[word, start, end, how sure] of everything said. The same sound is not listened to twice."""
    kept = WORK / "heard" / f"{hashlib.sha256(NAME.encode() + x.tobytes()).hexdigest()[:20]}.json"
    if not kept.exists():
        y = np.interp(np.arange(0, len(x), RATE / 16000), np.arange(len(x)), x).astype(np.float32)
        words = None
        # it fails on some sounds where it hears a stretch of nothing (an IndexError of its own); with a little silence before, not
        for quiet_first in (0, 0.5, 1):
            z = np.concatenate([np.zeros(int(quiet_first * 16000), np.float32), y])
            try:
                segments, _ = model().transcribe(z, language="en", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
                words = [[w.word.strip(), max(0.0, float(w.start) - quiet_first), float(w.end) - quiet_first, float(w.probability)] for s in segments for w in s.words or []]
                break
            except IndexError:
                continue
        if words is None:
            raise SystemExit("the recogniser fails on this sound")
        kept.parent.mkdir(parents=True, exist_ok=True)
        kept.write_text(json.dumps(words), encoding="utf-8")
    return json.loads(kept.read_text(encoding="utf-8"))


def spoken(n):
    n = int(n)
    if n < 20:
        return [ONES[n]]
    if n < 100:
        return [TENS[n // 10]] + ([ONES[n % 10]] if n % 10 else [])
    return [ONES[int(d)] for d in str(n)]


def tokens(text):
    """The words of a text, as they are said: no marks, no capitals, numbers in words, letters one by one."""
    text = text.lower().replace("’", "'").replace("o'clock", "oclock").replace("$", " ")
    text = re.sub(r"\b((?:[a-z][-.]){1,}[a-z])\b\.?", lambda m: " ".join(re.findall("[a-z]", m[1])), text)
    out = []
    for w in re.findall(r"[a-z']+|\d+", text):
        out += spoken(w) if w.isdigit() else [w.strip("'").replace("'", "")] if w.strip("'") else []
    return out


def quiet(x, a, b):
    """The quietest moment between a and b, in seconds."""
    i, j = int(max(a, 0) * RATE), min(int(b * RATE), len(x))
    step = int(RATE * 0.02)
    if j - i < 3 * step:
        return (a + b) / 2
    y = x[i:j][: (j - i) // step * step].reshape(-1, step)
    rms = np.convolve(np.sqrt((y**2).mean(1)), np.ones(3) / 3, "same")[1:-1]
    return (i + (int(np.argmin(rms)) + 1.5) * step) / RATE


def lines_at(x, heard, lines, given={}):
    """
    [start, end] of every line, and the places where what is heard is not what is written. `given`: the times of the lines
    measured by hand, by their place, for what is said too low to be recognised.
    """
    said = [(t, a, b) for w, a, b, _ in heard for t in tokens(w)]
    text = [(t, i) for i, line in enumerate(lines) for t in tokens(line)]
    match = difflib.SequenceMatcher(None, [t for t, _ in text], [t for t, *_ in said], autojunk=False)
    span, wrong = {}, []
    for tag, i1, i2, j1, j2 in match.get_opcodes():
        if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                line, (_, a, b) = text[i1 + k][1], said[j1 + k]
                span[line] = (min(span.get(line, (a, b))[0], a), max(span.get(line, (a, b))[1], b))
        if tag != "equal":
            wrong.append(f"line {text[min(i1, len(text) - 1)][1] + 1}: written '{' '.join(t for t, _ in text[i1:i2])}', heard '{' '.join(t for t, *_ in said[j1:j2])}'")
    span.update(given)
    missing = [i for i in range(len(lines)) if i not in span]
    if missing:
        raise SystemExit(f"no time for the lines {[lines[i] for i in missing]}; heard: {' '.join(w for w, *_ in heard)}")
    end = len(x) / RATE
    out = []
    for i in range(len(lines)):
        if i in given:
            out.append([round(float(t), 2) for t in given[i]])
            continue
        before = span[i - 1][1] if i else 0.0
        after = span[i + 1][0] if i + 1 < len(lines) else end
        a = quiet(x, max(before - 0.05, span[i][0] - 0.6), span[i][0] + 0.05) if span[i][0] - before > 0.1 or not i else (before + span[i][0]) / 2
        b = quiet(x, span[i][1] - 0.02, min(after + 0.05, span[i][1] + 0.7)) if after - span[i][1] > 0.1 else (after + span[i][1]) / 2
        out.append([round(float(a), 2), round(float(b), 2)])
        # a long pause: the end of one line and the start of the next were each put somewhere in it; both to its middle
        if i and i - 1 not in given and out[i][0] < out[i - 1][1] - 0.3:
            out[i][0] = out[i - 1][1] = round((out[i][0] + out[i - 1][1]) / 2, 2)
    return out, wrong

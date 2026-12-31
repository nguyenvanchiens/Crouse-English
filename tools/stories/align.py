"""
Where each paragraph of a story begins in its recording, and the recording cut to the story.

    tools/listening/.work/venv/Scripts/python -X utf8 tools/stories/align.py [slug ...]

Reads .work/texts/<slug>.json and .work/mp3/<slug>.mp3, has the recording written down by faster-whisper, and matches the
two word by word. Writes .work/cut/<slug>.mp3 and .work/times/<slug>.json, for build.ts. A paragraph whose words were
not found in the recording is printed: the text and the voice say different things there.
"""
import difflib, json, pathlib, re, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
WORK = HERE / ".work"
OUT = WORK / "cut"
STORIES = json.loads((HERE / "list.json").read_text(encoding="utf8"))
plain = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())


def heard(slug):
    """The words of the recording with their times, kept once they were found."""
    kept = WORK / "heard" / f"{slug}.json"
    if kept.exists():
        return json.loads(kept.read_text(encoding="utf8"))
    from faster_whisper import WhisperModel

    global MODEL
    MODEL = globals().get("MODEL") or WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=8)
    import numpy

    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(WORK / "mp3" / f"{slug}.mp3"), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], check=True, capture_output=True).stdout
    sound = numpy.frombuffer(raw, dtype=numpy.int16).astype(numpy.float32) / 32768
    segments, _ = MODEL.transcribe(sound, word_timestamps=True, beam_size=1, vad_filter=False, condition_on_previous_text=False)
    words = [[w.word.strip(), round(w.start, 2), round(w.end, 2)] for s in segments for w in s.words]
    kept.parent.mkdir(exist_ok=True)
    kept.write_text(json.dumps(words), encoding="utf8")
    return words


def align(slug):
    paras = json.loads((WORK / "texts" / f"{slug}.json").read_text(encoding="utf8"))
    said = [w for w in heard(slug) if plain(w[0])]
    # a sentence left out of the text (fixes.json) is cut out of the sound too
    out = STORIES[slug].get("without")
    if out:
        gap = out[1] - out[0]
        said = [w if w[1] < out[0] else [w[0], w[1] - gap, w[2] - gap] for w in said if not out[0] <= w[1] < out[1]]
    text = [(plain(w), i) for i, p in enumerate(paras) for w in p.split() if plain(w)]
    match = difflib.SequenceMatcher(None, [w for w, _ in text], [plain(w[0]) for w in said], autojunk=False)
    at = {}
    for block in match.get_matching_blocks():
        for k in range(block.size):
            at[block.a + k] = block.b + k
    first = [next(k for k, (_, i) in enumerate(text) if i == p) for p in range(len(paras))] + [len(text)]
    starts, bad = [], []
    for p in range(len(paras)):
        inside = [k for k in range(first[p], first[p + 1]) if k in at]
        share = len(inside) / (first[p + 1] - first[p])
        if share < 0.7:
            bad.append((p, round(share, 2), paras[p][:90]))
        # the first word that was found, moved back by the words before it
        starts.append(said[max(0, at[inside[0]] - (inside[0] - first[p]))][1] if inside else None)
    last = max(at)
    end = said[min(len(said) - 1, at[last] + len(text) - 1 - last)][2] + 0.6
    # a title inside the text is not read: it goes with what comes after it
    for p in reversed(range(len(starts) - 1)):
        if starts[p] is None or (starts[p + 1] is not None and starts[p] > starts[p + 1]):
            starts[p] = starts[p + 1]
    starts = [end if s is None else s for s in starts]
    begin = max(0, starts[0] - 0.4)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / f"{slug}.mp3"
    length = end - begin
    drop = f"aselect='not(between(t,{out[0] - begin:.2f},{out[1] - begin:.2f}))',asetpts=N/SR/TB," if out else ""
    read = length + (out[1] - out[0] if out else 0)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{begin:.2f}", "-t", f"{read:.2f}", "-i", str(WORK / "mp3" / f"{slug}.mp3"), "-af", f"{drop}loudnorm=I=-18:TP=-2:LRA=11,afade=t=out:st={length - 0.4:.2f}:d=0.4", "-ac", "1", "-ar", "24000", "-b:a", "32k", "-map_metadata", "-1", str(target)], check=True)
    times = {"seconds": round(length), "at": [round(max(0, s - begin - 0.15), 1) for s in starts]}
    (WORK / "times").mkdir(exist_ok=True)
    (WORK / "times" / f"{slug}.json").write_text(json.dumps(times), encoding="utf8")
    print(f"{slug:36} {length / 60:5.1f} min, {target.stat().st_size / 1e6:.1f} MB, begins {begin:.0f} s in, {len(bad)} paragraphs not as said", flush=True)
    for b in bad:
        print("     ", *b, flush=True)


for slug in sys.argv[1:] or [p.stem for p in sorted((WORK / "texts").glob("*.json"))]:
    align(slug)

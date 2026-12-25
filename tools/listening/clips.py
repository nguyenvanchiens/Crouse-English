"""The passages of real people: cut from the recordings, joined, at one loudness, with the time of every line.

    python tools/listening/clips.py                    every passage of clips.json
    python tools/listening/clips.py so-thich ...       only these lessons
    python tools/listening/clips.py --listen 1/4       only the slow part, for one passage in four: four of these at the
                                                       same time, then once without, is much faster

Needs ffmpeg, and faster-whisper with the model large-v3-turbo. The recordings are kept in .work/voa/NN.mp3 and fetched
when they are not there. The times go to src/content/audio/clips.json, the sound to public/du-lieu/nghe/.
"""
import json, sys, urllib.request
import numpy as np
from sound import DATA, HERE, RATE, WORK, fade, level, read, save, signature, silence, write
from timing import lines_at, listen

clips = json.loads((HERE / "clips.json").read_text(encoding="utf-8"))["clips"]
episodes = json.loads((HERE / "episodes.json").read_text(encoding="utf-8"))


def sound_of(clip):
    source = WORK / "voa" / f"{str(clip['episode']).zfill(2)}.mp3"
    if not source.exists():
        source.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(episodes[str(clip["episode"])]["mp3"], source)
    parts = []
    for i, (a, b) in enumerate(clip["cut"]):
        parts += ([silence(0.3)] if i else []) + [fade(read(source, a, b))]
    return level(np.concatenate([silence(0.15), *parts, silence(0.3)]))


if sys.argv[1:2] == ["--listen"]:
    part, of = map(int, sys.argv[2].split("/"))
    for clip in clips[part - 1 :: of]:
        listen(sound_of(clip))
    sys.exit()


def joined(clip, t):
    """Where a second of the episode is in the joined sound."""
    at = 0.15
    for a, b in clip["cut"]:
        if a <= t <= b:
            return round(at + t - a, 2)
        at += b - a + 0.3
    raise SystemExit(f"{clip['lesson']}: second {t} is not in it")


def joins(clip, times):
    """
    The lines, by their place, that come after a cut: the story jumps there. Such a line starts no later than its cut,
    and no line goes on over a cut: what is said before it and after it are two lines.
    """
    starts, at = [], 0.15
    for a, b in clip["cut"][:-1]:
        at += b - a + 0.3
        i = next(i for i, (_, end) in enumerate(times) if end > at + 0.3)
        if times[i][0] < at - 1:
            raise SystemExit(f"{clip['lesson']}: line {i + 1}, from {times[i][0]} to {times[i][1]}, goes on over the cut at {at:.2f}")
        # the recogniser may let its first word begin in the silence before the cut
        times[i][0] = max(times[i][0], round(at - 0.3, 2), times[i - 1][1])
        if times[i][0] > at + 0.3:
            times[i][0] = round(at - 0.05, 2)
        starts.append(i)
    assert 0 not in starts and len(set(starts)) == len(starts), (clip["lesson"], starts)
    return starts


want = set(sys.argv[1:])
kept = DATA / "clips.json"
done = json.loads(kept.read_text(encoding="utf-8")) if kept.exists() else {}
for clip in clips:
    name = clip["lesson"]
    if want and name not in want:
        continue
    x = sound_of(clip)
    words = listen(x)
    given = {int(line) - 1: [joined(clip, t) for t in span] for line, span in clip.get("said", {}).items()}
    times, wrong = lines_at(x, words, [t for _, t in clip["lines"]], given)
    src, size = write(f"voa-{name}", x)
    texts = [t for _, t in clip["lines"]]
    times = [list(t) for t in times]
    after = joins(clip, times)
    done[name] = {"src": src, "seconds": round(len(x) / RATE, 2), "bytes": size, "lines": times, "joins": after, "said": signature(texts)}
    print(f"{name:32} {len(x) / RATE:5.1f}s {size // 1024:4} KB  heard: {' '.join(w for w, *_ in words)}")
    for line in wrong:
        print("     ", line)

save("clips.json", {c["lesson"]: done[c["lesson"]] for c in clips if c["lesson"] in done})

"""What is heard on the pages of TOEIC and IELTS, by synthetic voices (voice.py), one file each: first tries.ts, then
python tools/listening/tries.py. Where each is goes to src/content/audio/tries.json."""
import json
from sound import WORK, save
from voice import one_after_another

done = {}
for key, lines in json.loads((WORK / "tries.json").read_text(encoding="utf-8")).items():
    x = one_after_another(f"thi-{key}", ["try", key], lines, 0.9 if key.startswith(("toeic-1", "toeic-2")) else 0.4, 1.28)
    done[key] = {"src": x["src"], "seconds": x["seconds"]}
    print(key, x["seconds"], "s", x["bytes"] // 1024, "KB")
save("tries.json", done)

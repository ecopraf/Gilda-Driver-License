import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent

def save(lesson):
    path = ROOT / "data" / "lessons" / f"{lesson['order']:02d}.json"
    path.write_text(json.dumps(lesson, ensure_ascii=False, indent=2) + "\n")

def mq(code, n=5):
    return [f"Q-{code}-{i:02d}" for i in range(1, n+1)]

import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
PATH = ROOT / "data" / "signs" / "signs.json"

def add_signs(items):
    if PATH.exists():
        data = json.loads(PATH.read_text())
    else:
        data = {"version": "1.0.0", "updatedAt": "2026-12-08", "categories": [], "signs": []}
    ids = {s["id"] for s in items}
    data["signs"] = [s for s in data["signs"] if s["id"] not in ids]
    data["signs"].extend(items)
    PATH.parent.mkdir(parents=True, exist_ok=True)
    PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(f"aggiunti {len(items)} segnali, totale {len(data['signs'])}")

import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
BANK = ROOT / "data" / "quizzes" / "bank.json"

def add_topic(topic, code, items):
    if BANK.exists():
        data = json.loads(BANK.read_text())
    else:
        data = {
            "title": "Banca dati didattica originale",
            "source": "original",
            "sourceVersion": "2026.1",
            "updatedAt": "2026-12-08",
            "notice": "Domande didattiche originali, non ministeriali. Servono a comprendere le regole; il listato ufficiale A/B è incluso separatamente in official.json.",
            "questions": []
        }
    data["questions"] = [q for q in data["questions"] if q.get("topic") != topic]
    for i, (question, answer, explanation, why, difficulty) in enumerate(items, 1):
        data["questions"].append({
            "id": f"Q-{code}-{i:02d}",
            "topic": topic,
            "difficulty": difficulty,
            "question": question,
            "image": None,
            "answer": answer,
            "explanation": explanation,
            "whyWrong": why,
            "source": "original",
            "sourceVersion": "2026.1",
            "tags": []
        })
    BANK.parent.mkdir(parents=True, exist_ok=True)
    BANK.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(f"{topic}: {len(items)} domande, totale {len(data['questions'])}")

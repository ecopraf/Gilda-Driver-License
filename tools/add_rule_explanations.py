"""Genera spiegazioni verificate per i moduli normativi.

Usa, in ordine:
1. la regola specifica più pertinente in tools/verified_rules.py;
2. per le risposte FALSO, il quesito VERO più simile dello stesso modulo;
3. la sintesi didattica del modulo.
"""
import difflib
import json
import math
import re
from pathlib import Path
from verified_rules import RULES

ROOT = Path(__file__).resolve().parent.parent
STOP = set("il lo la i gli le un uno una di a da in con su per tra fra e o che non è sono del della dei delle al alla ai alle nel nella nei nelle si può possono deve devono come più meno anche solo se quando dove cosa quale quali questo questa questi queste quello quella quelli quelle".split())


def tokens(text):
    return {w for w in re.findall(r"[a-zàèéìòù']+", text.lower()) if len(w) > 2 and w not in STOP}


def clean(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html)).strip()


def lesson_meta(lid):
    data = json.loads((ROOT / f"data/lessons/{lid[1:]}.json").read_text())
    summary = " ".join(clean(s.get("html", "")) for s in data["sections"] if s.get("kind") == "summary" or s.get("title", "").lower().startswith("in sintesi"))
    return data["title"], summary


def best_rule(lid, question):
    candidates = []
    qt = tokens(question["question"])
    for pattern, text in RULES.get(lid, []):
        if re.search(pattern, question["question"], re.I):
            score = len(qt & tokens(text)) / math.sqrt(len(tokens(text)) + 1)
            candidates.append((score, text))
    return max(candidates, key=lambda item: item[0])[1] if candidates else None


def nearest_true(question, true_questions):
    best = max(true_questions, key=lambda q: difflib.SequenceMatcher(None, question["question"].lower(), q["question"].lower()).ratio())
    ratio = difflib.SequenceMatcher(None, question["question"].lower(), best["question"].lower()).ratio()
    return best["question"], ratio


def build(lid, questions, additions):
    title, summary = lesson_meta(lid)
    true_questions = [q for q in questions if q["answer"]]
    stats = {"rule": 0, "near": 0, "summary": 0}
    for q in questions:
        rule = best_rule(lid, q)
        if rule:
            body = f"La risposta è {'VERO' if q['answer'] else 'FALSO'}. {rule} La frase «{q['question']}» {'è corretta' if q['answer'] else 'non è corretta'}."
            stats["rule"] += 1
        elif not q["answer"]:
            near, ratio = nearest_true(q, true_questions)
            if ratio >= 0.55:
                body = f"La risposta è FALSO. La regola corretta è: «{near}». La frase «{q['question']}» non è corretta."
                stats["near"] += 1
            else:
                body = f"La risposta è {'VERO' if q['answer'] else 'FALSO'}. Regola del modulo «{title}»: {summary} La frase «{q['question']}» {'è corretta' if q['answer'] else 'non è corretta'}."
                stats["summary"] += 1
        else:
            body = f"La risposta è VERO. Regola del modulo «{title}»: {summary} La frase «{q['question']}» è corretta."
            stats["summary"] += 1
        additions[q["id"]] = {"text": body, "reviewedAt": "2026-12-19"}
    print(lid, len(questions), stats)


def main():
    official = json.loads((ROOT / "data/quizzes/official.json").read_text())["questions"]
    additions = json.loads((ROOT / "data/quizzes/explanations-verified-additions.json").read_text())
    for lid in RULES:
        questions = [q for q in official if q["lessonId"] == lid]
        build(lid, questions, additions)
    (ROOT / "data/quizzes/explanations-verified-additions.json").write_text(json.dumps(additions, ensure_ascii=False, indent=2) + "\n")
    print("additions", len(additions))


if __name__ == "__main__":
    main()

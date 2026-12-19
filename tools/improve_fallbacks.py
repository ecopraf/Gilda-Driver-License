"""Sostituisce le spiegazioni generiche con regole specifiche."""
import json
import re
from pathlib import Path

from fallback_rules import EXTRA_RULES, GROUP_DESCRIPTIONS, SUMMARY_RULES

ROOT = Path(__file__).resolve().parent.parent
ADDITIONS = ROOT / "data/quizzes/explanations-verified-additions.json"
OFFICIAL = ROOT / "data/quizzes/official.json"


def first_rule(rules, text):
    for pattern, body in rules:
        if re.search(pattern, text, re.I):
            return body
    return None


def main():
    official = json.loads(OFFICIAL.read_text(encoding="utf-8"))["questions"]
    additions = json.loads(ADDITIONS.read_text(encoding="utf-8"))
    summary_left = []
    generic_left = []
    fixed_summary = 0
    fixed_generic = 0
    for q in official:
        qid = q["id"]
        item = additions.get(qid)
        if not item:
            continue
        text = item["text"]
        if "Regola del modulo" in text:
            rule = first_rule(EXTRA_RULES.get(q["lessonId"], []) + SUMMARY_RULES.get(q["lessonId"], []), q["question"])
            if rule:
                item["text"] = f"La risposta è {'VERO' if q['answer'] else 'FALSO'}. {rule} La frase «{q['question']}» {'è corretta' if q['answer'] else 'non è corretta'}."
                item["reviewedAt"] = "2026-12-20"
                fixed_summary += 1
            else:
                summary_left.append(qid)
        elif "non ha il significato indicato" in text:
            desc = GROUP_DESCRIPTIONS.get(q.get("image"))
            if desc:
                item["text"] = f"La risposta è {'VERO' if q['answer'] else 'FALSO'}. {desc} La frase «{q['question']}» {'è corretta' if q['answer'] else 'non è corretta'}."
                item["reviewedAt"] = "2026-12-20"
                fixed_generic += 1
            else:
                generic_left.append((qid, q.get("image")))
    ADDITIONS.write_text(json.dumps(additions, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Corrette: {fixed_summary} sintesi, {fixed_generic} segnaletica")
    print(f"Residui: {len(summary_left)} sintesi, {len(generic_left)} segnaletica")
    if summary_left:
        print("Sintesi residue:", " ".join(summary_left[:100]))
    if generic_left:
        print("Segnaletica residua:", generic_left[:20])


if __name__ == "__main__":
    main()

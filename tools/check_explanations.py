#!/usr/bin/env python3
"""Audit the editorial explanation layer against the official question bank."""

from __future__ import annotations

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OFFICIAL = ROOT / "data" / "quizzes" / "official.json"
EXPLANATIONS = ROOT / "data" / "quizzes" / "explanations.json"


def main() -> int:
    official = json.loads(OFFICIAL.read_text(encoding="utf-8"))["questions"]
    payload = json.loads(EXPLANATIONS.read_text(encoding="utf-8"))
    explanations = payload.get("explanations", {})

    official_by_id = {question["id"]: question for question in official}
    explanation_ids = set(explanations)
    official_ids = set(official_by_id)
    missing = sorted(official_ids - explanation_ids)
    orphan = sorted(explanation_ids - official_ids)

    statuses = Counter(entry.get("status") for entry in explanations.values())
    methods = Counter(entry.get("method") for entry in explanations.values())
    per_lesson = defaultdict(lambda: Counter())

    for qid, entry in explanations.items():
        lesson = official_by_id.get(qid, {}).get("lessonId", "?")
        per_lesson[lesson]["total"] += 1
        per_lesson[lesson][entry.get("status", "?")] += 1
        if entry.get("method"):
            per_lesson[lesson][entry["method"]] += 1

    print(f"Ufficiali: {len(official)} · spiegazioni: {len(explanations)}")
    print(f"Stati: {dict(statuses)}")
    print(f"Metodi: {dict(methods)}")
    print(f"Scoperte: {len(missing)} · orfane: {len(orphan)}")
    print("\nModulo  totale  verified  retrieval  module-link")
    for lesson in sorted(per_lesson):
        row = per_lesson[lesson]
        print(f"{lesson:>4}  {row['total']:>7}  {row['verified']:>8}  {row['retrieval']:>9}  {row['module-link']:>11}")

    errors = []
    if missing:
        errors.append(f"domande scoperte: {', '.join(missing[:10])}")
    if orphan:
        errors.append(f"spiegazioni orfane: {', '.join(orphan[:10])}")
    if len(explanations) != len(official):
        errors.append(f"conteggio diverso: {len(explanations)} != {len(official)}")
    if errors:
        print("\nERRORE: " + "; ".join(errors), file=sys.stderr)
        return 1
    print("\nOK: copertura completa, nessuna voce orfana.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""Generate the editorial explanation layer for the official question bank.

The 202 L14/L17 entries are hand-reviewed and stay ``verified``. Every other
official question gets a ``synthetic`` explanation grounded in true statements
from the official list, or a ``module-link`` guided review when no match is
strong enough. Synthetic entries are explicitly non-ministerial and can be
replaced module by module without touching the official answer.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OFFICIAL = ROOT / "data" / "quizzes" / "official.json"
EXPLANATIONS = ROOT / "data" / "quizzes" / "explanations.json"
EXPLANATIONS_META = ROOT / "data" / "quizzes" / "explanations-meta.json"
VERIFIED_ADDITIONS = ROOT / "data" / "quizzes" / "explanations-verified-additions.json"
LESSONS = ROOT / "data" / "lessons"


def normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()


STOPWORDS = set(
    "il lo la i gli le un uno una di a da in con su per tra fra e o non che del "
    "della dei delle al alla ai alle nel nella nei nelle è sono ha hanno si no "
    "come più meno molto poco quale quali questo questa questi queste quello "
    "quella quelli quelle suo sua loro anche solo sempre mai tutti tutte tutto "
    "tutta può devono deve bisogna quando dove perché segnale raffigurato figura "
    "deve può sono essere sul sulla dal dalla nel nella "
    "veicolo veicoli strada strade conducente conducenti circolazione marcia "
    "carreggiata corsia corsie norme precedenza passa passare transito velocità "
    "sicurezza obbligo divieto consente vieta necessario opportuno corretto "
    "errato caso casi parte parti prima dopo altri altro altre altra stesso "
    "stessa devono possono".split()
)


def tokens(text: str) -> set[str]:
    return {
        word
        for word in re.findall(r"[a-zàèéìòóù]+", text.lower())
        if len(word) > 2 and word not in STOPWORDS
    }


def jaccard(left: set[str], right: set[str]) -> float:
    union = left | right
    return len(left & right) / len(union) if union else 0.0


def lesson_references() -> dict[str, str]:
    refs = {}
    for path in sorted(LESSONS.glob("[0-9][0-9].json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        norme = [ref["label"] for ref in data.get("references", []) if ref.get("type") == "norma"]
        refs[data["id"]] = norme[0] if norme else "Codice della Strada"
    return refs


def similar_true(question: dict, pool: list[dict], same_image: bool) -> list[tuple[float, dict]]:
    candidates = []
    for other in pool:
        if other["id"] == question["id"] or not other["answer"]:
            continue
        if same_image and other.get("image") != question.get("image"):
            continue
        score = jaccard(question["_tokens"], other["_tokens"])
        if score:
            candidates.append((score, other))
    candidates.sort(key=lambda item: item[0], reverse=True)
    return candidates


def build() -> None:
    official = json.loads(OFFICIAL.read_text(encoding="utf-8"))
    previous = json.loads(EXPLANATIONS.read_text(encoding="utf-8")) if EXPLANATIONS.exists() else {}
    verified = {key: value for key, value in previous.get("explanations", {}).items() if value.get("status") == "verified"}
    additions = json.loads(VERIFIED_ADDITIONS.read_text(encoding="utf-8")) if VERIFIED_ADDITIONS.exists() else {}
    refs = lesson_references()
    explanations: dict[str, dict] = {}
    synthetic = 0
    kept = 0
    retrieved = 0

    for question in official["questions"]:
        question["_tokens"] = tokens(question["question"])

    by_lesson: dict[str, list[dict]] = {}
    for question in official["questions"]:
        by_lesson.setdefault(question.get("lessonId", ""), []).append(question)
    true_pool = [question for question in official["questions"] if question["answer"]]

    for question in official["questions"]:
        qid = question["id"]
        lesson = question.get("lessonId", "")
        if qid in additions:
            addition = additions[qid]
            explanations[qid] = {
                "text": addition["text"],
                "normRefs": [refs.get(lesson, "Codice della Strada")],
                "status": "verified",
                "source": "editorial",
                "reviewedAt": addition.get("reviewedAt", "2026-12-19"),
            }
            kept += 1
            continue

        if qid in verified:
            explanations[qid] = verified[qid]
            kept += 1
            continue

        answer = "VERO" if question["answer"] else "FALSO"
        candidates: list[tuple[float, dict]] = []
        scope = "same-lesson"
        if question.get("image"):
            candidates = similar_true(question, by_lesson.get(lesson, []), same_image=True)
            scope = "same-image"
        if not candidates or candidates[0][0] < 0.25:
            candidates = similar_true(question, by_lesson.get(lesson, []), same_image=False)
            scope = "same-lesson"
        if not candidates or candidates[0][0] < 0.20:
            candidates = similar_true(question, true_pool, same_image=False)
            scope = "global"

        method = "rule"
        if candidates and candidates[0][0] >= 0.20:
            method = "retrieval"
            picked = []
            seen = set()
            limit = 2
            floor = 0.10
            for score, other in candidates:
                if score < floor or len(picked) >= limit:
                    break
                if other["id"] in seen:
                    continue
                seen.add(other["id"])
                picked.append(other["question"].strip())
            quotes = "; ".join(f"«{text}»" for text in picked)
            where = {
                "same-image": "Nella stessa figura, il listato riporta anche",
                "same-lesson": "Nello stesso modulo, il listato riporta anche",
                "global": "In una domanda collegata del listato, si legge",
            }[scope]
            if question["answer"]:
                text = (
                    f"La frase è corretta. {where} queste affermazioni corrette: {quotes}. "
                    "La risposta ufficiale è VERO."
                )
            else:
                text = (
                    f"La frase è errata. {where} queste affermazioni corrette: {quotes}. "
                    "Confrontandole con la frase, si capisce perché la risposta ufficiale è FALSO."
                )
            retrieved += 1
        else:
            method = "module-link"
            text = (
                f"La frase è {'corretta' if question['answer'] else 'errata'}. "
                f"La risposta ufficiale è {answer}. Per questo quesito non è ancora disponibile "
                f"una spiegazione editoriale specifica: apri il modulo «{question.get('topicLabel', lesson)}» "
                "e confronta la frase con la regola della lezione."
            )

        explanations[qid] = {
            "text": text,
            "normRefs": [refs.get(lesson, "Codice della Strada")],
            "status": "synthetic",
            "method": method,
            "matchScope": scope if method == "retrieval" else "module",
            "matchScore": round(candidates[0][0], 2) if method == "retrieval" and candidates else None,
            "source": "editorial",
            "reviewedAt": None,
        }
        synthetic += 1

    scope = sorted({question.get("lessonId") for question in official["questions"] if question.get("lessonId")})
    payload = {
        "version": "2.0.0",
        "updatedAt": "2026-12-19",
        "scope": scope,
        "source": "editorial",
        "notice": (
            "Spiegazioni didattiche editoriali, non ministeriali. Le voci verified sono state "
            "riviste manualmente; le voci synthetic confrontano la frase con affermazioni corrette "
            "del listato. Il ripasso guidato resta solo come fallback tecnico. La risposta "
            "VERO/FALSO resta quella ufficiale."
        ),
        "coverage": {
            "official": len(official["questions"]),
            "explained": len(explanations),
            "verified": kept,
            "synthetic": synthetic,
            "retrieved": retrieved,
            "moduleLink": synthetic - retrieved,
        },
        "explanations": explanations,
    }
    EXPLANATIONS.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    meta = {key: value for key, value in payload.items() if key != "explanations"}
    EXPLANATIONS_META.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Spiegazioni: {len(explanations)} totali ({kept} verified, {synthetic} synthetic)")


if __name__ == "__main__":
    build()

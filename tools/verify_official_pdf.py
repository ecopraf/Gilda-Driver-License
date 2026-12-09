#!/usr/bin/env python3
"""Confronta data/quizzes/official.json con il PDF A/B del Portale dell'Automobilista.

Uso:
    python3 tools/verify_official_pdf.py /percorso/Conseguimento+A-B+italiano.pdf

Richiede pypdf (pip install pypdf). Non scarica nulla: il PDF va scaricato a mano
dalla pagina ufficiale dei listati, così la verifica resta un'operazione esplicita.
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

try:
    import pypdf
except ImportError:
    sys.exit("pypdf non installato: esegui 'python3 -m pip install pypdf'")


ROOT = Path(__file__).resolve().parent.parent
BANK = ROOT / "data/quizzes/official.json"


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = text.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    return re.sub(r"\s+", " ", text).strip()


def parse_pdf(pdf_path: Path, ids: set[int]) -> dict[int, dict]:
    reader = pypdf.PdfReader(str(pdf_path))
    records: dict[int, dict] = {}
    current: int | None = None

    for page in reader.pages:
        for line in (page.extract_text() or "").splitlines():
            match = re.match(r"^\s*(\d{3,6})\s+(.*)$", line)
            if match and int(match.group(1)) in ids:
                question_id = int(match.group(1))
                if question_id in records:
                    current = None
                    continue
                current = question_id
                records[current] = {"text": [], "answer": None}
                line = match.group(2)

            if current is None:
                continue

            answer = re.search(r"\b(VERO|FALSO)\s*$", line)
            if answer:
                body = line[: answer.start()].strip()
                if body:
                    records[current]["text"].append(body)
                records[current]["answer"] = answer.group(1) == "VERO"
                current = None
                continue

            stripped = line.strip()
            if stripped and not re.match(
                r"^(Quesito n°|Ministero delle|Numero$|domanda$|Testo domanda|Risposta Corretta|Immagine$)",
                stripped,
            ):
                records[current]["text"].append(stripped)

    return records


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2

    pdf_path = Path(sys.argv[1])
    if not pdf_path.is_file():
        print(f"PDF non trovato: {pdf_path}")
        return 2

    bank = json.loads(BANK.read_text(encoding="utf-8"))
    questions = {int(q["id"].split("-")[-1]): q for q in bank["questions"]}
    records = parse_pdf(pdf_path, set(questions))

    missing = sorted(set(questions) - set(records))
    text_mismatches = []
    answer_mismatches = []
    for question_id, question in questions.items():
        record = records.get(question_id)
        if record is None:
            continue
        if normalize(question["question"]) != normalize(" ".join(record["text"])):
            text_mismatches.append(question_id)
        if bool(question["answer"]) != record["answer"]:
            answer_mismatches.append(question_id)

    print(f"PDF: {pdf_path}")
    print(f"Domande nel JSON: {len(questions)}")
    print(f"Domande lette dal PDF: {len(records)}")
    print(f"Testi non coincidenti: {len(text_mismatches)}")
    print(f"Risposte non coincidenti: {len(answer_mismatches)}")
    print(f"Domande mancanti nel PDF: {len(missing)}")

    for label, ids in (
        ("Testo", text_mismatches),
        ("Risposta", answer_mismatches),
        ("Mancante", missing),
    ):
        if ids:
            print(f"{label}: {', '.join(str(i) for i in ids[:20])}")

    return 0 if not (missing or text_mismatches or answer_mismatches) else 1


if __name__ == "__main__":
    raise SystemExit(main())

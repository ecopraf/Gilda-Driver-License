#!/usr/bin/env python3
"""Genera data/assets/credits.json e data/assets/catalog.json dagli asset locali."""
from __future__ import annotations

import json
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "data" / "assets"
TODAY = date.today().isoformat()
COMMONS_CATEGORY = "https://commons.wikimedia.org/wiki/Category:SVG_road_signs_in_Italy"
QUIZ_PATENTE_REPO = "https://github.com/Ed0ardo/QuizPatenteB"
OFFICIAL_SOURCE = "https://www.portaleautomobilista.it/"

COMMONS_SPEED = {
    "limite-30": ("Italian traffic signs - limite di velocità 30.svg", "F l a n k e r"),
    "limite-50": ("Italian traffic signs - limite di velocità 50.svg", "F l a n k e r"),
    "limite-90": ("Italian traffic signs - limite di velocità 90.svg", "F l a n k e r"),
}


def read(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def commons_url(file_name: str) -> str:
    return "https://commons.wikimedia.org/wiki/File:" + file_name.replace(" ", "_")


def sign_asset(sign: dict, commons_map: dict, dashboard_map: dict) -> dict:
    image = sign.get("officialImage")
    base = {
        "id": f"sign-{sign['id']}",
        "name": sign["name"],
        "category": f"segnale-{sign['category']}",
        "path": image,
        "figureNumber": sign.get("code"),
        "acquiredAt": TODAY,
    }
    if image and image.startswith("assets/images/signs/"):
        sid = sign["id"]
        if sid in COMMONS_SPEED:
            file_name, author = COMMONS_SPEED[sid]
            base.update({
                "source": "Wikimedia Commons — serie Italian traffic signs",
                "author": author,
                "license": "Public domain",
                "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
                "sourceUrl": commons_url(file_name),
                "rightsStatus": "verified",
                "distribution": "public",
            })
        elif sid in commons_map:
            entry = commons_map[sid]
            base.update({
                "source": "Wikimedia Commons — serie Italian traffic signs",
                "author": entry["author"],
                "license": entry["license"],
                "licenseUrl": entry.get("licenseUrl") or commons_license_url(entry["license"]),
                "sourceUrl": entry["sourceUrl"],
                "rightsStatus": "verified",
                "distribution": "public",
            })
        else:
            base.update({
                "source": "Wikimedia Commons",
                "author": "F l a n k e r",
                "license": "Public domain",
                "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
                "sourceUrl": COMMONS_CATEGORY,
                "rightsStatus": "verified",
                "distribution": "public",
            })
    elif image and image.startswith("assets/images/spie-cruscotto/"):
        entry = dashboard_map[sign["id"]]
        base.update({
            "source": "Wikimedia Commons — Category:Dashboard_SVG_icons",
            "author": entry["author"],
            "license": entry["license"],
            "licenseUrl": entry["licenseUrl"],
            "sourceUrl": entry["sourceUrl"],
            "rightsStatus": "verified",
            "distribution": "public",
            "modification": entry.get("modification"),
        })
    elif image:
        base.update({
            "source": "Raccolta QuizPatenteB / listato ministeriale A/B",
            "author": "Autori della raccolta QuizPatenteB",
            "license": "MIT (raccolta QuizPatenteB)",
            "licenseUrl": "https://opensource.org/license/mit",
            "sourceUrl": QUIZ_PATENTE_REPO,
            "rightsStatus": "collection-license",
            "distribution": "public",
        })
    else:
        base.update({
            "source": "Illustrazione originale Gilda Drive License",
            "author": "Gilda Drive License",
            "license": "CC BY 4.0",
            "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
            "sourceUrl": None,
            "rightsStatus": "original",
            "distribution": "public",
        })
    if sign["id"] in commons_map:
        entry = commons_map[sign["id"]]
        base["commonsReference"] = {
            "file": entry["file"],
            "license": entry["license"],
            "author": entry["author"],
            "sourceUrl": entry["sourceUrl"],
            "used": bool(image and image.startswith("assets/images/signs/")),
        }
    elif sign["id"] in dashboard_map:
        entry = dashboard_map[sign["id"]]
        base["commonsReference"] = {
            "file": entry["sourceTitle"].removeprefix("File:"),
            "license": entry["license"],
            "author": entry["author"],
            "sourceUrl": entry["sourceUrl"],
            "used": bool(image and image.startswith("assets/images/spie-cruscotto/")),
        }
    return base


def commons_license_url(license_name: str) -> str | None:
    return {
        "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/",
        "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
        "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
        "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
    }.get(license_name)


def diagram_assets() -> list[dict]:
    out = []
    for path in sorted((ROOT / "assets" / "images" / "diagrams").glob("*.svg")):
        out.append({
            "id": f"diagram-{path.stem}",
            "name": path.stem.replace("-", " ").title(),
            "category": "schema-didattico",
            "path": f"assets/images/diagrams/{path.name}",
            "source": "Illustrazione originale Gilda Drive License",
            "author": "Gilda Drive License",
            "license": "CC0 1.0",
            "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
            "sourceUrl": None,
            "acquiredAt": TODAY,
            "figureNumber": None,
            "rightsStatus": "original",
            "distribution": "public",
        })
    return out


def question_assets(official: dict) -> list[dict]:
    by_image: dict[str, list[str]] = {}
    for question in official.get("questions", []):
        image = question.get("image")
        if image:
            by_image.setdefault(image, []).append(question["id"])
    out = []
    for image, ids in sorted(by_image.items()):
        file_name = Path(image).name
        out.append({
            "id": "figure-" + file_name.removeprefix("row-").removesuffix(".jpg"),
            "name": f"Figura del quesito ({len(ids)} domande)",
            "category": "figura-quesito",
            "path": image.lstrip("/"),
            "source": "Listato ministeriale A/B — DomandeB.pdf; figure dichiarate di pubblico dominio dal committente",
            "author": "Ministero delle Infrastrutture e dei Trasporti (fonte); dichiarazione di pubblico dominio del committente",
            "license": "Public domain",
            "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
            "sourceUrl": official.get("sourceUrl") or OFFICIAL_SOURCE,
            "acquiredAt": official.get("downloadedAt") or TODAY,
            "figureNumber": None,
            "sourceVersion": "A/B aggiornamento 17/09/2026",
            "rightsStatus": "public-domain",
            "distribution": "public",
            "questionCount": len(ids),
            "questionIds": ids,
        })
    return out


def main() -> None:
    signs_data = read(ROOT / "data" / "signs" / "signs.json")
    commons_data = read(ASSETS / "commons-signs.json")
    sign_map = read(ASSETS / "sign-map.json")
    dashboard_data = read(ASSETS / "dashboard-icons.json")
    official = read(ROOT / "data" / "quizzes" / "official.json")
    commons_map = {sid: entry for sid, entry in sign_map.items()}
    dashboard_map = {entry["id"]: entry for entry in dashboard_data["icons"]}

    sign_assets_list = [sign_asset(sign, commons_map, dashboard_map) for sign in signs_data["signs"]]
    diagrams = diagram_assets()
    figures = question_assets(official)
    assets = sign_assets_list + diagrams + figures

    license_counts = Counter(asset["license"] for asset in assets)
    distribution_counts = Counter(asset["distribution"] for asset in assets)
    rights_counts = Counter(asset["rightsStatus"] for asset in assets)

    credits = {
        "version": "1.0.0",
        "generatedAt": TODAY,
        "scope": "Asset locali dell'app Gilda Drive License / Patente B Academy",
        "sourceVersions": {
            "listato": "A/B aggiornamento 17/09/2026",
            "wikimediaSigns": "Wikimedia Commons / raccolta albertograva/italian_road_signs, consultazione 2026-12-08",
            "commons": "Wikimedia Commons, consultazione 2026-12-08",
            "dashboardIcons": "Wikimedia Commons / Category:Dashboard_SVG_icons, consultazione 2026-12-09",
            "quizPatenteB": "commit 512dd5d",
            "publicDomainDeclaration": "Dichiarazione del committente, 2026-12-08",
        },
        "notes": [
            "Le figure dei quesiti sono incluse in assets/images/official/ e sono dichiarate di pubblico dominio dal committente (8 dicembre 2026). La dichiarazione è riportata qui e in THIRD_PARTY_NOTICES.md.",
            "I segnali Wikimedia Commons mantengono la licenza indicata (in prevalenza CC BY-SA 3.0 e pubblico dominio); i segnali non sostituiti usano la raccolta QuizPatenteB (MIT) o uno schema originale. La licenza MIT copre la raccolta, non attribuisce diritti sul disegno normativo dei segnali.",
            "Le 28 icone delle spie del cruscotto provengono da Wikimedia Commons, Category:Dashboard_SVG_icons; fonti, autori, licenze e modifiche sono in data/assets/credits-dashboard-icons.json.",
            "Nessuna immagine è stata scaricata da applicazioni o siti terzi senza licenza o dichiarazione di pubblico dominio.",
        ],
        "summary": {
            "assets": len(assets),
            "signs": len(sign_assets_list),
            "diagrams": len(diagrams),
            "questionFigures": len(figures),
            "questionAssociations": sum(item["questionCount"] for item in figures),
            "dashboardIcons": len(dashboard_map),
            "byLicense": dict(license_counts),
            "byDistribution": dict(distribution_counts),
            "byRightsStatus": dict(rights_counts),
        },
        "assets": assets,
    }

    catalog = {
        "version": "1.0.0",
        "generatedAt": TODAY,
        "summary": credits["summary"],
        "signs": [
            {
                "id": sign["id"],
                "name": sign["name"],
                "category": sign["category"],
                "path": sign.get("officialImage"),
                "creditId": f"sign-{sign['id']}",
                "source": next(asset["source"] for asset in sign_assets_list if asset["id"] == f"sign-{sign['id']}"),
                "author": next(asset["author"] for asset in sign_assets_list if asset["id"] == f"sign-{sign['id']}"),
                "license": next(asset["license"] for asset in sign_assets_list if asset["id"] == f"sign-{sign['id']}"),
                "sourceUrl": next(asset["sourceUrl"] for asset in sign_assets_list if asset["id"] == f"sign-{sign['id']}"),
                "commons": sign_map.get(sign["id"]) or dashboard_map.get(sign["id"]),
            }
            for sign in signs_data["signs"]
        ],
        "diagrams": [
            {"id": item["id"], "name": item["name"], "path": item["path"], "creditId": item["id"]}
            for item in diagrams
        ],
        "questionFigures": {
            "enabled": True,
            "directory": "assets/images/official",
            "uniqueImages": len(figures),
            "associations": sum(item["questionCount"] for item in figures),
            "rightsStatus": "public-domain",
            "note": "Figure dichiarate di pubblico dominio dal committente; incluse nella banca dati pubblica.",
        },
        "commonsReferences": commons_data["entries"],
    }

    (ASSETS / "credits.json").write_text(json.dumps(credits, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (ASSETS / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(credits["summary"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

"""
Salience review: read a sample of rejected articles and see how often rejecting them was wrong.

Rejected articles never reach the database, so the ingestion results.json files are the only
place to look for soft-power articles the pipeline missed.

USAGE:
    # 1. Draw a sample. Open the CSV and put yes or no in should_keep for each row.
    python services/pipeline/diagnostics/salience_review.py sample results_2026-12-30.json --out review.csv

    # Files written before December 2026 don't hold the article text. Add the export it came from.
    python services/pipeline/diagnostics/salience_review.py sample old_results.json --csv export.csv --out review.csv

    # 2. Count the answers.
    python services/pipeline/diagnostics/salience_review.py score review.csv

The result is one reader's judgment on a sample. It says how many rejected articles should have
been kept, not what share of all soft-power articles the pipeline finds.
"""
import argparse
import csv
import math
import random
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

COLUMNS = ["doc_id", "should_keep", "title", "source", "date", "excerpt", "rejected_by", "model", "reason_given"]
YES, NO = {"yes", "y", "true", "1"}, {"no", "n", "false", "0"}


def is_rejected(entry) -> bool:
    return (isinstance(entry, dict) and "salience-bool" in entry
            and str(entry["salience-bool"]).strip().lower() != "true")


def rejected_rows(results: dict, articles: dict | None = None) -> list[dict]:
    """One row per rejected article. `articles` maps ids to AtomRecords, for files without text."""
    rows = []
    for doc_id, entry in results.items():
        if not is_rejected(entry):
            continue
        article = (articles or {}).get(doc_id)
        rows.append({
            "doc_id": doc_id,
            "should_keep": "",
            "title": entry.get("title") or (article.title if article else ""),
            "source": entry.get("source-name") or (article.source_name if article else "") or "",
            "date": entry.get("date") or (article.date if article else "") or "",
            "excerpt": entry.get("excerpt") or (article.body[:600] if article else ""),
            "rejected_by": entry.get("rejected-by", "not recorded"),
            "model": entry.get("rejected-model", "not recorded"),
            "reason_given": entry.get("salience-justification") or "",
        })
    return rows


def _cell(value) -> str:
    """Keep a spreadsheet from running article text as a formula."""
    text = str(value)
    return f"'{text}" if text[:1] in ("=", "+", "-", "@") else text


def write_sample(rows: list[dict], path: str, size: int, seed: int) -> int:
    # Order by id first, so the same files and seed always give the same sample.
    ordered = sorted(rows, key=lambda row: row["doc_id"])
    chosen = random.Random(seed).sample(ordered, min(size, len(ordered)))
    # "x" refuses to replace a file, which may hold someone's answers.
    with open(path, "x", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows({key: _cell(value) for key, value in row.items()} for row in chosen)
    return len(chosen)


def interval(hits: int, n: int, z: float = 1.96) -> tuple[float, float]:
    """95% Wilson interval, which stays sensible for small samples and for 0 hits."""
    share = hits / n
    centre = (share + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(share * (1 - share) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return max(0.0, centre - half), min(1.0, centre + half)


def score(path: str) -> dict:
    with open(path, newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    wrong, right, unclear = [], 0, 0
    for row in rows:
        answer = (row.get("should_keep") or "").strip().lower()
        if answer in YES:
            wrong.append(row)
        elif answer in NO:
            right += 1
        else:
            unclear += 1
    judged = len(wrong) + right
    return {"judged": judged, "unanswered": unclear, "wrong": wrong,
            "range": interval(len(wrong), judged) if judged else None}


def main() -> int:
    parser = argparse.ArgumentParser(description="Review a sample of rejected articles")
    commands = parser.add_subparsers(dest="command", required=True)
    draw = commands.add_parser("sample", help="Write a sample to read")
    draw.add_argument("results", nargs="+", help="results.json files from ingestion")
    draw.add_argument("--csv", nargs="*", default=[], help="ATOM exports, for files without article text")
    draw.add_argument("--out", default="salience_review.csv")
    draw.add_argument("--size", type=int, default=100)
    draw.add_argument("--seed", type=int, default=20261230)
    count = commands.add_parser("score", help="Count the answers in a filled-in sample")
    count.add_argument("review")
    args = parser.parse_args()

    if args.command == "score":
        result = score(args.review)
        if not result["judged"]:
            print("No answers yet. Put yes or no in the should_keep column.")
            return 1
        low, high = result["range"]
        wrong = result["wrong"]
        print(f"{len(wrong)} of {result['judged']} rejected articles should have been kept "
              f"({len(wrong) / result['judged']:.1%}; likely between {low:.1%} and {high:.1%}).")
        if result["unanswered"]:
            print(f"{result['unanswered']} rows have no yes or no and were left out.")
        for row in wrong:
            print(f"  {row['doc_id']}  {row['title'][:100]}")
        return 0

    from services.pipeline.ingestion.atom_pipeline import _load_results, load_atom_csv

    results: dict = {}
    for path in args.results:
        if not Path(path).exists():
            parser.error(f"{path} does not exist")
        results.update(_load_results(path))
    articles = {record.atom_id: record for path in args.csv for record in load_atom_csv(path)}
    rows = rejected_rows(results, articles)
    if not rows:
        print("No rejected articles in these files.")
        return 1
    readable = [row for row in rows if row["title"] or row["excerpt"]]
    if len(readable) < len(rows):
        print(f"{len(rows) - len(readable)} rejected articles have no text here. Add their export with --csv.")
    if not readable:
        return 1
    try:
        written = write_sample(readable, args.out, args.size, args.seed)
    except FileExistsError:
        parser.error(f"{args.out} already exists. Choose another name with --out.")
    print(f"Wrote {written} of {len(readable)} rejected articles to {args.out}")
    print("Rejected by: " + ", ".join(f"{name} {n}" for name, n in Counter(r["rejected_by"] for r in readable).items()))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

"""Rejected articles are kept, can be sampled for reading, and the answers can be counted."""
import csv
import json
import subprocess
import sys
from pathlib import Path

import pytest

from services.pipeline.diagnostics.salience_review import interval, rejected_rows, score, write_sample
from services.pipeline.ingestion.atom_pipeline import AtomRecord, process_atom_csv

pytestmark = pytest.mark.unit
ROOT = Path(__file__).resolve().parents[1]


def _rejects(n):
    return {f"D{i:03}": {"salience-bool": False, "title": f"Title {i}", "excerpt": "text"} for i in range(n)}


def test_only_rejected_articles_are_listed():
    results = {"kept": {"salience-bool": True}, "failed": {"error": "salience: x"},
               "gate": {"salience-bool": False, "title": "A", "rejected-by": "salience gate"},
               "text": {"salience-bool": "False", "title": "B", "salience-justification": "why"}}
    assert [(r["doc_id"], r["rejected_by"], r["reason_given"]) for r in rejected_rows(results)] == [
        ("gate", "salience gate", ""), ("text", "not recorded", "why")]


def test_older_files_take_their_text_from_the_export():
    article = AtomRecord(atom_id="old", title="From the export", body="Body", source_name=None, date=None,
                         collection_name=None)
    row = rejected_rows({"old": {"salience-bool": False}}, {"old": article})[0]
    assert (row["title"], row["excerpt"]) == ("From the export", "Body")


def test_sample_repeats_and_never_overwrites_answers(tmp_path):
    rows = rejected_rows(_rejects(50))
    first, second = tmp_path / "a.csv", tmp_path / "b.csv"
    assert write_sample(rows, str(first), 10, seed=1) == 10
    write_sample(list(reversed(rows)), str(second), 10, seed=1)
    assert first.read_text() == second.read_text()
    with pytest.raises(FileExistsError):
        write_sample(rows, str(first), 10, seed=1)


def test_article_text_cannot_become_a_formula(tmp_path):
    path = tmp_path / "a.csv"
    write_sample(rejected_rows({"D": {"salience-bool": False, "title": "=1+1"}}), str(path), 1, 1)
    assert next(csv.DictReader(path.open(encoding="utf-8-sig")))["title"] == "'=1+1"


def test_score_leaves_out_rows_without_an_answer(tmp_path):
    path = tmp_path / "a.csv"
    write_sample(rejected_rows(_rejects(4)), str(path), 4, 1)
    rows = list(csv.DictReader(path.open(encoding="utf-8-sig")))
    for row, answer in zip(rows, ["Yes", "no", "NO ", "not sure"]):
        row["should_keep"] = answer
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)
    result = score(str(path))
    assert (result["judged"], result["unanswered"], len(result["wrong"])) == (3, 1, 1)


def test_interval_matches_known_values():
    assert interval(0, 100) == pytest.approx((0.0, 0.0370), abs=1e-3)
    assert interval(5, 100) == pytest.approx((0.0215, 0.1118), abs=1e-3)


def test_extraction_rejections_keep_their_reason(monkeypatch, tmp_path):
    export = tmp_path / "export.csv"
    export.write_text("ATOM ID,Title,Body\nA1,A title,Some body\n")
    replies = [{"salience": True}, {"salience-bool": False, "salience-justification": "Only a passing mention"}]
    monkeypatch.setattr("services.pipeline.ingestion.atom_pipeline._llm_json", lambda *a: replies.pop(0))
    out = tmp_path / "r.json"
    process_atom_csv(str(export), results_path=str(out), dry_run=True)
    row = rejected_rows(json.loads(out.read_text()))[0]
    assert (row["rejected_by"], row["reason_given"], row["title"]) == ("extraction", "Only a passing mention", "A title")

    run = subprocess.run([sys.executable, str(ROOT / "services/pipeline/diagnostics/salience_review.py"),
                          "sample", str(out), "--out", str(tmp_path / "s.csv")], capture_output=True, text=True)
    assert run.returncode == 0, run.stderr
    assert "Wrote 1 of 1" in run.stdout


def test_failed_articles_are_tried_again(monkeypatch, tmp_path):
    export = tmp_path / "export.csv"
    export.write_text("ATOM ID,Title,Body\nA1,One,Body\nA2,Two,Body\n")
    out = tmp_path / "r.json"
    out.write_text(json.dumps({"A1": {"error": "salience: timeout"}, "A2": {"salience-bool": False}}))
    monkeypatch.setattr("services.pipeline.ingestion.atom_pipeline._llm_json", lambda *a: {"salience": False})
    summary = process_atom_csv(str(export), results_path=str(out), dry_run=True)
    assert (summary["non_salient"], summary["skipped_existing"]) == (1, 1)
    assert "error" not in json.loads(out.read_text())["A1"]

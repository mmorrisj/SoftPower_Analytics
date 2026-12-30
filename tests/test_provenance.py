"""Unit tests for shared/utils/provenance.py: own, third-party and unknown coverage."""
from pathlib import Path

import pytest
from sqlalchemy import column
from sqlalchemy.dialects import postgresql

from shared.utils.provenance import is_third_party, is_unknown, provenance_summary

pytestmark = pytest.mark.unit

ROOT = Path(__file__).resolve().parents[1]


def _sql(condition) -> str:
    return str(condition.compile(dialect=postgresql.dialect(), compile_kwargs={"literal_binds": True}))


def test_summary_accounts_for_every_document():
    s = provenance_summary(total=100, third_party=85, unknown=15)
    assert s["self_report_share"] == 0.0  # not 0.15: unknown is not the actor's own media
    assert s["unknown_share"] == 0.15
    s = provenance_summary(total=100, third_party=10, unknown=10)
    assert s["self_report_share"] == 0.8


def test_summary_without_documents():
    s = provenance_summary(0, 0, 0)
    assert (s["self_report_share"], s["unknown_share"]) == (0.0, 0.0)


def test_an_empty_focus_is_read_as_nothing_recorded():
    assert "nullif(trim(" in _sql(is_unknown(column("f"))).lower()
    assert _sql(is_unknown(column("f"))).endswith("IS NULL")


def test_third_party_does_not_fill_in_a_missing_focus():
    sql = _sql(is_third_party(column("f"), "Turkey"))
    assert "NOT ILIKE" in sql
    assert "coalesce" not in sql.lower()


@pytest.mark.parametrize("path", [
    "server/main.py",
    "server/report_generator.py",
    "agent/tools/provenance_stats.py",
    "agent/tools/activity_series.py",
    "docs/reports/_derived/build_theater.py",
])
def test_no_query_counts_a_missing_focus_as_third_party(path):
    text = (ROOT / path).read_text(encoding="utf-8")
    assert "coalesce(Document.source_geofocus" not in text
    assert "source_geofocus IS NULL\n" not in text

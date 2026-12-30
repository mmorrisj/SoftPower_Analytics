"""
Where a document's coverage comes from, relative to the actor it is about.

Every document falls in exactly one of three groups for a given actor:

- own:         the outlet's recorded focus names the actor
- third-party: the outlet has a recorded focus, and it does not name the actor
- unknown:     no focus is recorded for the outlet

Unknown is reported by itself. Coverage from an outlet nobody has identified is no evidence of
independence, so it is never counted as corroboration, and it is not the actor's own media either.

`source_geofocus` is nullable, and SQL's NOT NULL is NULL, so a plain NOT ILIKE silently drops the
unknown documents from both sides. Use these helpers instead of writing the test by hand.
"""
from typing import Any

from sqlalchemy import func


def recorded_focus(focus: Any) -> Any:
    """The outlet's focus, with an empty string read as nothing recorded."""
    return func.nullif(func.trim(focus), "")


def is_third_party(focus: Any, actor: Any) -> Any:
    """SQL condition: an identified outlet that is not the actor's own. Not true for unknown."""
    return recorded_focus(focus).notilike(func.concat("%", actor, "%"))


def is_unknown(focus: Any) -> Any:
    """SQL condition: no focus is recorded for the outlet."""
    return recorded_focus(focus).is_(None)


def provenance_summary(total: int, third_party: int, unknown: int) -> dict:
    """The split as the API returns it. What is neither third-party nor unknown is the actor's own."""
    own = max(total - third_party - unknown, 0)
    return {
        "total_documents": total,
        "corroborated_documents": third_party,
        "unknown_documents": unknown,
        "self_report_share": round(own / total, 3) if total else 0.0,
        "unknown_share": round(unknown / total, 3) if total else 0.0,
    }

"""
Provenance audit: what is behind the self-reported share, and how the corpus narrows.

USAGE (read-only):
    python services/pipeline/diagnostics/provenance_audit.py
    python services/pipeline/diagnostics/provenance_audit.py --start 2024-08-01 --end 2026-09-01

WHY:
    The insight reports count a document as third-party with
        FILTER (WHERE NOT (source_geofocus ILIKE '%actor%'))
    and publish self_report_share as 1 - third_party / raw. In SQL, NOT NULL is NULL, so a
    document with no source_geofocus is not third-party, and the subtraction then counts it as
    self-reported. Such documents belong to neither side and are to be reported as unknown. This
    script shows how many there are, and what the share is without them.

OUTPUT:
    1. Per actor: raw documents split into own outlets, no recorded focus (unknown), and third-party,
       with the share as the reports publish it beside the share from own outlets alone.
    2. Per actor: the outlets behind the "own" documents, largest first.
    3. How many documents are left at each stage, from the whole corpus to the reports' scope.
    4. Which model extracted how many documents, and over what dates.
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

ACTORS = ["China", "Iran", "Russia", "Turkey"]

# One row per (document, actor) in the reports' scope. Matches analytics.report_base in
# docs/reports/_derived/build_analytics.py.
SCOPE = """
    SELECT DISTINCT d.doc_id, ic.initiating_country AS actor, d.source_name, d.source_geofocus
    FROM documents d
    JOIN initiating_countries ic ON ic.doc_id = d.doc_id
    JOIN recipient_countries rc ON rc.doc_id = d.doc_id
    JOIN categories c ON c.doc_id = d.doc_id
    WHERE ic.initiating_country = ANY(:actors)
      AND rc.recipient_country = ANY(:recipients)
      AND ic.initiating_country <> rc.recipient_country
      AND c.category IN ('Economic', 'Social', 'Military', 'Diplomacy')
      AND d.date >= :start AND d.date < :end
"""

SPLIT = f"""
    WITH scope AS ({SCOPE})
    SELECT actor,
           count(*) AS raw,
           count(*) FILTER (WHERE source_geofocus ILIKE '%' || actor || '%') AS own,
           count(*) FILTER (WHERE NULLIF(btrim(source_geofocus), '') IS NULL) AS unknown,
           count(*) FILTER (WHERE NULLIF(btrim(source_geofocus), '') NOT ILIKE '%' || actor || '%') AS third_party,
           -- As the published reports counted it, where a blank focus passed as third-party.
           count(*) FILTER (WHERE source_geofocus NOT ILIKE '%' || actor || '%') AS third_published
    FROM scope GROUP BY actor ORDER BY raw DESC
"""

OUTLETS = f"""
    WITH scope AS ({SCOPE})
    SELECT source_name, source_geofocus, count(*) AS docs
    FROM scope
    WHERE actor = :actor AND source_geofocus ILIKE '%' || actor || '%'
    GROUP BY 1, 2 ORDER BY docs DESC LIMIT :top
"""

FUNNEL = f"""
    SELECT (SELECT count(*) FROM documents) AS "in the corpus",
           (SELECT count(*) FROM documents WHERE date >= :start AND date < :end) AS "in the window",
           (SELECT count(DISTINCT d.doc_id) FROM documents d
              JOIN initiating_countries ic ON ic.doc_id = d.doc_id
             WHERE d.date >= :start AND d.date < :end
               AND ic.initiating_country = ANY(:actors)) AS "and tagged with one of the four actors",
           (SELECT count(DISTINCT doc_id) FROM ({SCOPE}) s) AS "and in the reports' scope"
"""


MODELS = """
    SELECT coalesce(gai_engine, '(not recorded)') AS model, count(*) AS docs, min(date) AS first, max(date) AS last
    FROM documents GROUP BY 1 ORDER BY docs DESC
"""


def main() -> None:
    import yaml
    from sqlalchemy import text

    from shared.database.database import get_session

    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--start", default="2024-08-01")
    parser.add_argument("--end", default="2026-09-01", help="exclusive")
    parser.add_argument("--top", type=int, default=15, help="outlets to list per actor")
    args = parser.parse_args()

    config = yaml.safe_load((Path(__file__).resolve().parents[3] / "shared/config/config.yaml").read_text(encoding="utf-8"))
    scope = {"actors": ACTORS, "recipients": config["recipients"], "start": args.start, "end": args.end}

    with get_session() as session:
        print("\n1. What each actor's documents are made of")
        print(f"{'actor':<8} {'raw':>9} {'own':>9} {'unknown':>9} {'third':>9}   share as published / from own outlets")
        for r in session.execute(text(SPLIT), scope):
            print(f"{r.actor:<8} {r.raw:>9,} {r.own:>9,} {r.unknown:>9,} {r.third_party:>9,}   "
                  f"{1 - r.third_published / r.raw:.2f} / {r.own / r.raw:.2f}")

        print("\n2. Outlets counted as the actor's own")
        for actor in ACTORS:
            rows = session.execute(text(OUTLETS), {**scope, "actor": actor, "top": args.top}).all()
            print(f"\n  {actor}" + ("" if rows else ": none"))
            for r in rows:
                print(f"    {r.docs:>8,}  {r.source_name}  [{r.source_geofocus}]")

        print("\n3. Documents left at each stage")
        for stage, count in session.execute(text(FUNNEL), scope).mappings().one().items():
            print(f"    {count:>9,}  {stage}")

        print("\n4. Extraction model recorded on each document (dates are the articles' own)")
        for r in session.execute(text(MODELS)):
            print(f"    {r.docs:>9,}  {r.model}  {r.first} to {r.last}")


if __name__ == "__main__":
    main()

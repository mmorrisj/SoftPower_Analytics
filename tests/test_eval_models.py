"""The extraction probes must test the models ingestion uses, without giving the answer away."""
import json

import pytest

from evals.components import extraction
from services.pipeline.ingestion import atom_pipeline

pytestmark = pytest.mark.unit


def test_probes_use_the_ingestion_models(monkeypatch):
    calls = []

    def fake_gai(sys_prompt, user_prompt, model, **_):
        calls.append((model, user_prompt))
        return json.dumps({"salience": True, "salience-bool": True, "category": "Economic",
                           "initiating-country": "China", "recipient-country": "Egypt"})

    doc = {"doc_id": "D1", "title": "T", "distilled_text": "text"}
    monkeypatch.setattr("shared.utils.utils.gai", fake_gai)
    monkeypatch.setattr(extraction, "stratified_documents", lambda **_: [doc])
    monkeypatch.setattr(extraction, "doc_labels", lambda ids: {
        "D1": {"categories": {"Economic"}, "initiators": {"China"}, "recipients": {"Egypt"}}})
    monkeypatch.setattr(extraction, "_models_behind", lambda ids: {"gpt-5-nano": 1})

    result = extraction.extraction_reliability(llm=True)

    controls = len(extraction.NEGATIVE_CONTROLS) + len(extraction.POSITIVE_CONTROLS)
    assert [model for model, _ in calls] == [atom_pipeline.SALIENCE_MODEL] * controls + [atom_pipeline.EXTRACTION_MODEL]
    assert not any("neg_" in text or "pos_" in text for _, text in calls)
    assert result.metrics["salience_model_requested"] == atom_pipeline.SALIENCE_MODEL
    assert result.metrics["stored_labels_by_model"] == {"gpt-5-nano": 1}
    assert result.metrics["category_agreement"]["f1"] == 1.0

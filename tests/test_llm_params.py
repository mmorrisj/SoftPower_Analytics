"""Every model call must send settings that GPT-5 and the o-series accept (issue #175)."""
import ast
import importlib.util
import sys
import types
from pathlib import Path

import pytest

from shared.utils.llm_params import REASONING_HEADROOM, completion_params, is_reasoning_model

pytestmark = pytest.mark.unit
ROOT = Path(__file__).resolve().parents[1]

REASONING = ["gpt-5", "gpt-5-nano", "gpt-5-mini-2025-08-07", "openai/gpt-5", "azure/my-gpt5-nano",
             "GPT-5", "o3", "o4-mini", "openai/o3-mini"]
STANDARD = ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "gpt-4", "openai/gpt-4o", "claude-opus-4",
            "llama-3-70b", "prod-gpt-4o", "", None]


@pytest.mark.parametrize("model", REASONING)
def test_reasoning_models_get_only_what_they_accept(model):
    assert is_reasoning_model(model)
    assert completion_params(model, temperature=0.3, max_tokens=4000, top_p=0.9) == {
        "max_completion_tokens": 4000 + REASONING_HEADROOM}
    assert completion_params(model, temperature=0.3) == {}


@pytest.mark.parametrize("model", STANDARD)
def test_other_models_are_unchanged(model):
    assert not is_reasoning_model(model)
    assert completion_params(model, temperature=0.0, max_tokens=4000, top_p=0.9) == {
        "temperature": 0.0, "max_tokens": 4000, "top_p": 0.9}


def _load_standalone_proxy():
    spec = importlib.util.spec_from_file_location("llm_proxy_copy", ROOT / "scripts" / "llm_proxy.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_standalone_proxy_copy_agrees():
    proxy = _load_standalone_proxy()
    for model in REASONING + STANDARD:
        for args in [(0.3, 4000), (0.3, None), (None, 10), (None, None)]:
            assert proxy.completion_params(model, *args) == completion_params(model, *args), model


def _fake_openai(monkeypatch):
    sent = []

    class Client:
        def __init__(self, **_):
            def create(**kwargs):
                sent.append(kwargs)
                message = types.SimpleNamespace(content='{"ok": true}', tool_calls=None)
                return types.SimpleNamespace(
                    choices=[types.SimpleNamespace(message=message, finish_reason="stop")])
            self.chat = types.SimpleNamespace(completions=types.SimpleNamespace(create=create))

    fake = types.ModuleType("openai")
    fake.OpenAI = fake.AzureOpenAI = Client
    monkeypatch.setitem(sys.modules, "openai", fake)
    return sent, Client


def _assert_accepted(kwargs):
    assert not {"temperature", "max_tokens", "top_p", "frequency_penalty", "presence_penalty"} & set(kwargs)


@pytest.mark.parametrize("source", ["litellm", "azure", "openai"])
def test_gai_sends_gpt5_safe_requests(monkeypatch, source):
    import shared.utils.utils as utils
    sent, client = _fake_openai(monkeypatch)
    monkeypatch.setattr(utils.time, "sleep", lambda _: None)
    monkeypatch.setattr(utils, "initialize_client", lambda **_: client())
    monkeypatch.setenv("LITELLM_URL", "https://gateway.test/v1")
    monkeypatch.setenv("LITELLM_API_KEY", "x")
    monkeypatch.setenv("OPENAI_PROJ_API", "x")
    monkeypatch.delenv("LITELLM_MODEL", raising=False)
    monkeypatch.delenv("AZURE_OPENAI_DEPLOYMENT", raising=False)
    assert utils.gai("s", "u", model="gpt-5-nano", source=source, azure_use_env=True) == {"ok": True}
    assert sent[0]["model"] == "gpt-5-nano"
    _assert_accepted(sent[0])


def test_gateway_override_decides_the_settings(monkeypatch):
    """LITELLM_MODEL can swap the model, so the settings must follow the model really used."""
    import shared.utils.utils as utils
    sent, _ = _fake_openai(monkeypatch)
    monkeypatch.setattr(utils.time, "sleep", lambda _: None)
    monkeypatch.setenv("LITELLM_URL", "https://gateway.test/v1")
    monkeypatch.setenv("LITELLM_API_KEY", "x")
    monkeypatch.setenv("LITELLM_MODEL", "openai/gpt-5")
    utils.gai("s", "u", model="gpt-4o-mini", source="litellm")
    _assert_accepted(sent[0])


@pytest.mark.parametrize("route", ["litellm", "azure", "openai"])
def test_standalone_proxy_sends_gpt5_safe_requests(monkeypatch, route):
    proxy = _load_standalone_proxy()
    sent, _ = _fake_openai(monkeypatch)
    for name in ("LITELLM_URL", "LITELLM_API_KEY", "LITELLM_MODEL", "AZURE_OPENAI_DEPLOYMENT", "ENV"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("OPENAI_API_KEY", "x")
    if route == "litellm":
        monkeypatch.setenv("LITELLM_URL", "https://gateway.test/v1")
        monkeypatch.setenv("LITELLM_API_KEY", "x")
    if route == "azure":
        monkeypatch.setenv("ENV", "production")
        monkeypatch.setenv("AZURE_OPENAI_ENDPOINT", "https://azure.test")
        monkeypatch.setenv("AZURE_OPENAI_API_KEY", "x")
    proxy.proxy_query(proxy.QueryInput(prompt="u", model="gpt-5"))
    assert len(sent) == 1
    _assert_accepted(sent[0])


def test_agent_provider_sends_gpt5_safe_requests(monkeypatch):
    from agent.llm.openai_compat import OpenAICompatProvider
    from agent.llm.provider import LLMMessage
    sent, _ = _fake_openai(monkeypatch)
    monkeypatch.setenv("AGENT_LLM_SOURCE", "litellm")
    monkeypatch.setenv("LITELLM_URL", "https://gateway.test/v1")
    monkeypatch.setenv("LITELLM_API_KEY", "x")
    monkeypatch.setenv("AGENT_LLM_MODEL", "gpt-5")
    OpenAICompatProvider().complete([LLMMessage(role="user", content="hi")])
    _assert_accepted(sent[0])


def test_ingestion_defaults_match_the_models_in_use(monkeypatch):
    monkeypatch.delenv("ATOM_SALIENCE_MODEL", raising=False)
    monkeypatch.delenv("ATOM_EXTRACTION_MODEL", raising=False)
    path = ROOT / "services/pipeline/ingestion/atom_pipeline.py"
    spec = importlib.util.spec_from_file_location("atom_defaults", path)
    module = importlib.util.module_from_spec(spec)
    monkeypatch.setitem(sys.modules, "atom_defaults", module)
    spec.loader.exec_module(module)
    assert (module.SALIENCE_MODEL, module.EXTRACTION_MODEL) == ("gpt-5", "gpt-5-nano")


def _literal_settings(path):
    """Lines that hand a model request a fixed temperature or max_tokens."""
    for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
        if isinstance(node, ast.Call) and ast.unparse(node.func).endswith("completions.create"):
            for kw in node.keywords:
                if kw.arg in {"temperature", "max_tokens", "top_p"}:
                    yield node.lineno
        if isinstance(node, ast.Dict):
            keys = {k.value for k in node.keys if isinstance(k, ast.Constant)}
            if {"model", "messages"} <= keys and keys & {"temperature", "max_tokens"}:
                yield node.lineno


def test_no_model_call_bypasses_the_helper():
    found = [f"{path.relative_to(ROOT)}:{line}"
             for folder in ("server", "services", "shared", "agent", "scripts")
             for path in (ROOT / folder).rglob("*.py") for line in _literal_settings(path)]
    assert found == []
